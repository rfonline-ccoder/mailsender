from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Optional
from datetime import datetime
import os
from models import Email, EmailCreate, EmailUpdate, EmailResponse, FolderCount
from auth import get_current_user_id
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete
from sqlalchemy.orm import load_only
from backend.db import get_session
from backend.orm_models import EmailORM, UserORM, MailAccountORM
from slowapi import Limiter
from slowapi.util import get_remote_address

router = APIRouter(prefix="/api/emails", tags=["emails"])

@router.get("/", response_model=List[EmailResponse])
async def get_emails(
    folder: str = Query("inbox", description="Folder to filter by"),
    search: Optional[str] = Query(None, description="Search query"),
    limit: int = Query(50, le=100),
    skip: int = Query(0, ge=0),
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session)
):
    """Get emails for current user."""
    
    stmt = select(EmailORM).where(EmailORM.user_id == user_id, EmailORM.folder == folder)
    if search:
        like = f"%{search}%"
        stmt = stmt.where(
            (EmailORM.subject.ilike(like)) | (EmailORM.from_name.ilike(like)) | (EmailORM.body.ilike(like))
        )
    stmt = stmt.order_by(EmailORM.created_at.desc()).offset(skip).limit(limit)
    result = await session.execute(stmt)
    rows = result.scalars().all()
    return [
        EmailResponse(
            id=r.id,
            from_email=r.from_email,
            from_name=r.from_name,
            to_email=r.to_email,
            to_name=r.to_name,
            subject=r.subject,
            body=r.body,
            folder=r.folder,
            is_read=r.is_read,
            is_important=r.is_important,
            attachments=[] if r.attachments == "[]" else []
            if r.attachments is None
            else __import__("json").loads(r.attachments),
            created_at=r.created_at or datetime.utcnow(),
        ) for r in rows
    ]


@router.post("/bulk/move")
async def bulk_move(
    ids: List[str],
    target_folder: str = Query(..., pattern="^(inbox|sent|drafts|trash)$"),
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session)
):
    if not ids:
        return {"updated": 0}
    await session.execute(
        update(EmailORM).where(EmailORM.user_id == user_id, EmailORM.id.in_(ids)).values(folder=target_folder)
    )
    await session.commit()
    return {"updated": len(ids)}


@router.post("/bulk/delete")
async def bulk_delete(
    ids: List[str],
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session)
):
    if not ids:
        return {"deleted": 0}
    await session.execute(delete(EmailORM).where(EmailORM.user_id == user_id, EmailORM.id.in_(ids)))
    await session.commit()
    return {"deleted": len(ids)}

@router.get("/{email_id}", response_model=EmailResponse)
async def get_email(
    email_id: str,
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session)
):
    """Get a specific email."""
    
    result = await session.execute(select(EmailORM).where(EmailORM.id == email_id, EmailORM.user_id == user_id))
    r = result.scalar_one_or_none()
    if not r:
        raise HTTPException(status_code=404, detail="Email not found")
    return EmailResponse(
        id=r.id,
        from_email=r.from_email,
        from_name=r.from_name,
        to_email=r.to_email,
        to_name=r.to_name,
        subject=r.subject,
        body=r.body,
        folder=r.folder,
        is_read=r.is_read,
        is_important=r.is_important,
        attachments=[] if r.attachments == "[]" else __import__("json").loads(r.attachments or "[]"),
        created_at=r.created_at or datetime.utcnow(),
    )

@router.post("/", response_model=EmailResponse)
async def create_email(
    email_data: EmailCreate,
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session)
):
    """Create/send a new email."""
    
    # Get current user info
    user_row = (await session.execute(select(UserORM).where(UserORM.id == user_id))).scalar_one_or_none()
    if not user_row:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Create email document
    email = Email(
        from_email=user_row.email,
        from_name=user_row.name,
        to_email=email_data.to_email,
        to_name=email_data.to_name,
        subject=email_data.subject,
        body=email_data.body,
        folder="sent",
        is_read=True,
        attachments=email_data.attachments or [],
        user_id=user_id
    )
    
    # Save to database
    import json
    db_email = EmailORM(
        id=email.id,
        from_email=email.from_email,
        from_name=email.from_name,
        to_email=email.to_email,
        to_name=email.to_name,
        subject=email.subject,
        body=email.body,
        folder=email.folder,
        is_read=email.is_read,
        is_important=email.is_important,
        attachments=json.dumps(email.attachments or []),
        user_id=email.user_id,
    )
    session.add(db_email)
    await session.commit()
    return EmailResponse(**email.dict())

@router.patch("/{email_id}", response_model=EmailResponse)
async def update_email(
    email_id: str,
    email_update: EmailUpdate,
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session)
):
    """Update email (mark as read/unread, move folders, etc.)."""
    
    # Check email exists and belongs to user
    r = (await session.execute(select(EmailORM).where(EmailORM.id == email_id, EmailORM.user_id == user_id))).scalar_one_or_none()
    if not r:
        raise HTTPException(status_code=404, detail="Email not found")
    
    # Update fields
    update_data = {k: v for k, v in email_update.dict().items() if v is not None}
    if update_data:
        await session.execute(
            update(EmailORM).where(EmailORM.id == email_id, EmailORM.user_id == user_id).values(**update_data)
        )
        await session.commit()
    r2 = (await session.execute(select(EmailORM).where(EmailORM.id == email_id, EmailORM.user_id == user_id))).scalar_one()
    return EmailResponse(
        id=r2.id,
        from_email=r2.from_email,
        from_name=r2.from_name,
        to_email=r2.to_email,
        to_name=r2.to_name,
        subject=r2.subject,
        body=r2.body,
        folder=r2.folder,
        is_read=r2.is_read,
        is_important=r2.is_important,
        attachments=[] if r2.attachments == "[]" else __import__("json").loads(r2.attachments or "[]"),
        created_at=r2.created_at or datetime.utcnow(),
    )

@router.delete("/{email_id}")
async def delete_email(
    email_id: str,
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session)
):
    """Delete an email (move to trash or permanently delete)."""
    
    r = (await session.execute(select(EmailORM).where(EmailORM.id == email_id, EmailORM.user_id == user_id))).scalar_one_or_none()
    if not r:
        raise HTTPException(status_code=404, detail="Email not found")
    
    if r.folder == "trash":
        await session.execute(delete(EmailORM).where(EmailORM.id == email_id, EmailORM.user_id == user_id))
        await session.commit()
        return {"message": "Email permanently deleted"}
    else:
        await session.execute(update(EmailORM).where(EmailORM.id == email_id, EmailORM.user_id == user_id).values(folder="trash"))
        await session.commit()
        return {"message": "Email moved to trash"}

@router.get("/folders/counts", response_model=List[FolderCount])
async def get_folder_counts(user_id: str = Depends(get_current_user_id), session: AsyncSession = Depends(get_session)):
    """Get email counts for each folder."""
    
    from sqlalchemy import func
    from sqlalchemy import select as sql_select
    folders = ["inbox", "sent", "drafts", "trash"]
    result = await session.execute(
        sql_select(EmailORM.folder, func.count(EmailORM.id)).where(EmailORM.user_id == user_id).group_by(EmailORM.folder)
    )
    rows = result.all()
    counts_map = {folder: 0 for folder in folders}
    for folder_value, count_value in rows:
        counts_map[folder_value] = count_value
    return [FolderCount(folder=f, count=counts_map.get(f, 0)) for f in folders]

@router.post("/{email_id}/reply", response_model=EmailResponse)
async def reply_to_email(
    email_id: str,
    reply_data: EmailCreate,
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session)
):
    """Reply to an email."""
    
    # Get original email
    original = (await session.execute(select(EmailORM).where(EmailORM.id == email_id, EmailORM.user_id == user_id))).scalar_one_or_none()
    if not original:
        raise HTTPException(status_code=404, detail="Original email not found")
    
    # Get current user info
    user_row = (await session.execute(select(UserORM).where(UserORM.id == user_id))).scalar_one_or_none()
    if not user_row:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Create reply email
    reply_email = Email(
        from_email=user_row.email,
        from_name=user_row.name,
        to_email=original.from_email,
        to_name=original.from_name,
        subject=f"Re: {original.subject}" if not original.subject.startswith("Re:") else original.subject,
        body=reply_data.body,
        folder="sent",
        is_read=True,
        attachments=reply_data.attachments or [],
        user_id=user_id
    )
    
    # Save to database
    import json
    db_email = EmailORM(
        id=reply_email.id,
        from_email=reply_email.from_email,
        from_name=reply_email.from_name,
        to_email=reply_email.to_email,
        to_name=reply_email.to_name,
        subject=reply_email.subject,
        body=reply_email.body,
        folder=reply_email.folder,
        is_read=reply_email.is_read,
        is_important=reply_email.is_important,
        attachments=json.dumps(reply_email.attachments or []),
        user_id=reply_email.user_id,
    )
    session.add(db_email)
    await session.commit()
    return EmailResponse(**reply_email.dict())

@router.post("/{email_id}/forward", response_model=EmailResponse)
async def forward_email(
    email_id: str,
    forward_data: EmailCreate,
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session)
):
    """Forward an email."""
    
    # Get original email
    original = (await session.execute(select(EmailORM).where(EmailORM.id == email_id, EmailORM.user_id == user_id))).scalar_one_or_none()
    if not original:
        raise HTTPException(status_code=404, detail="Original email not found")
    
    # Get current user info
    user_row = (await session.execute(select(UserORM).where(UserORM.id == user_id))).scalar_one_or_none()
    if not user_row:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Create forwarded email with original content
    forwarded_body = (
        f"{forward_data.body}\n\n--- Forwarded Message ---\n"
        f"From: {original.from_name} <{original.from_email}>\n"
        f"Date: {original.created_at}\n"
        f"Subject: {original.subject}\n\n{original.body}"
    )
    
    forward_email = Email(
        from_email=user_row.email,
        from_name=user_row.name,
        to_email=forward_data.to_email,
        to_name=forward_data.to_name,
        subject=f"Fwd: {original.subject}" if not original.subject.startswith("Fwd:") else original.subject,
        body=forwarded_body,
        folder="sent",
        is_read=True,
        attachments=forward_data.attachments or [],
        user_id=user_id
    )
    
    # Save to database
    import json
    db_email = EmailORM(
        id=forward_email.id,
        from_email=forward_email.from_email,
        from_name=forward_email.from_name,
        to_email=forward_email.to_email,
        to_name=forward_email.to_name,
        subject=forward_email.subject,
        body=forward_email.body,
        folder=forward_email.folder,
        is_read=forward_email.is_read,
        is_important=forward_email.is_important,
        attachments=json.dumps(forward_email.attachments or []),
        user_id=forward_email.user_id,
    )
    session.add(db_email)
    await session.commit()
    return EmailResponse(**forward_email.dict())