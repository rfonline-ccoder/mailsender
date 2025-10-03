from fastapi import APIRouter, Depends, HTTPException
from typing import List, Optional
from models import Email, EmailCreate, EmailResponse
from auth import get_current_user_id
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from backend.db import get_session
from backend.orm_models import EmailORM, UserORM

router = APIRouter(prefix="/api/drafts", tags=["drafts"])

@router.post("/", response_model=EmailResponse)
async def save_draft(
    email_data: EmailCreate,
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session)
):
    """Save email as draft."""
    
    # Get current user info
    user_row = (await session.execute(select(UserORM).where(UserORM.id == user_id))).scalar_one_or_none()
    if not user_row:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Create draft email document
    draft = Email(
        from_email=user_row.email,
        from_name=user_row.name,
        to_email=email_data.to_email or "draft@placeholder.com",
        to_name=email_data.to_name,
        subject=email_data.subject or "Draft",
        body=email_data.body or "",
        folder="drafts",
        is_read=False,
        attachments=email_data.attachments or [],
        user_id=user_id
    )
    
    # Save to database
    import json
    db_email = EmailORM(
        id=draft.id,
        from_email=draft.from_email,
        from_name=draft.from_name,
        to_email=draft.to_email,
        to_name=draft.to_name,
        subject=draft.subject,
        body=draft.body,
        folder=draft.folder,
        is_read=draft.is_read,
        is_important=draft.is_important,
        attachments=json.dumps(draft.attachments or []),
        user_id=draft.user_id,
    )
    session.add(db_email)
    await session.commit()
    return EmailResponse(**draft.dict())


@router.post("/upsert", response_model=EmailResponse)
async def upsert_draft(
    draft_id: Optional[str],
    email_data: EmailCreate,
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session)
):
    from sqlalchemy import insert
    import json
    if draft_id:
        # update existing
        await session.execute(
            update(EmailORM)
            .where(EmailORM.id == draft_id, EmailORM.user_id == user_id, EmailORM.folder == "drafts")
            .values(
                to_email=email_data.to_email,
                to_name=email_data.to_name,
                subject=email_data.subject,
                body=email_data.body,
            )
        )
        await session.commit()
        updated = (
            await session.execute(select(EmailORM).where(EmailORM.id == draft_id, EmailORM.user_id == user_id))
        ).scalar_one()
        return EmailResponse(
            id=updated.id,
            from_email=updated.from_email,
            from_name=updated.from_name,
            to_email=updated.to_email,
            to_name=updated.to_name,
            subject=updated.subject,
            body=updated.body,
            folder=updated.folder,
            is_read=updated.is_read,
            is_important=updated.is_important,
            attachments=[],
            created_at=updated.created_at,
        )
    # create new draft
    user_row = (
        await session.execute(select(UserORM).where(UserORM.id == user_id))
    ).scalar_one()
    draft = Email(
        from_email=user_row.email,
        from_name=user_row.name,
        to_email=email_data.to_email or "draft@placeholder.com",
        to_name=email_data.to_name,
        subject=email_data.subject or "Draft",
        body=email_data.body or "",
        folder="drafts",
        is_read=False,
        attachments=email_data.attachments or [],
        user_id=user_id,
    )
    db_email = EmailORM(
        id=draft.id,
        from_email=draft.from_email,
        from_name=draft.from_name,
        to_email=draft.to_email,
        to_name=draft.to_name,
        subject=draft.subject,
        body=draft.body,
        folder=draft.folder,
        is_read=draft.is_read,
        is_important=draft.is_important,
        attachments=json.dumps(draft.attachments or []),
        user_id=draft.user_id,
    )
    session.add(db_email)
    await session.commit()
    return EmailResponse(**draft.dict())

@router.put("/{draft_id}", response_model=EmailResponse)
async def update_draft(
    draft_id: str,
    email_data: EmailCreate,
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session)
):
    """Update existing draft."""
    
    draft = (await session.execute(select(EmailORM).where(EmailORM.id == draft_id, EmailORM.user_id == user_id, EmailORM.folder == "drafts"))).scalar_one_or_none()
    if not draft:
        raise HTTPException(status_code=404, detail="Draft not found")
    
    # Update draft
    update_data = {
        "to_email": email_data.to_email or draft.to_email,
        "to_name": email_data.to_name or draft.to_name,
        "subject": email_data.subject or draft.subject,
        "body": email_data.body or draft.body,
    }
    await session.execute(
        update(EmailORM).where(EmailORM.id == draft_id, EmailORM.user_id == user_id).values(**update_data)
    )
    await session.commit()
    updated = (await session.execute(select(EmailORM).where(EmailORM.id == draft_id, EmailORM.user_id == user_id))).scalar_one()
    return EmailResponse(
        id=updated.id,
        from_email=updated.from_email,
        from_name=updated.from_name,
        to_email=updated.to_email,
        to_name=updated.to_name,
        subject=updated.subject,
        body=updated.body,
        folder=updated.folder,
        is_read=updated.is_read,
        is_important=updated.is_important,
        attachments=[],
        created_at=updated.created_at,
    )

@router.post("/{draft_id}/send", response_model=EmailResponse)
async def send_draft(
    draft_id: str,
    user_id: str = Depends(get_current_user_id),
    session: AsyncSession = Depends(get_session)
):
    """Send a draft (move to sent folder)."""
    
    draft = (await session.execute(select(EmailORM).where(EmailORM.id == draft_id, EmailORM.user_id == user_id, EmailORM.folder == "drafts"))).scalar_one_or_none()
    if not draft:
        raise HTTPException(status_code=404, detail="Draft not found")
    
    # Validate required fields
    if not draft.to_email or draft.to_email == "draft@placeholder.com":
        raise HTTPException(status_code=400, detail="Recipient email is required")
    if not draft.subject or draft.subject == "Draft":
        raise HTTPException(status_code=400, detail="Subject is required")
    if not draft.body:
        raise HTTPException(status_code=400, detail="Message body is required")
    
    # Move to sent folder
    await session.execute(
        update(EmailORM).where(EmailORM.id == draft_id, EmailORM.user_id == user_id).values(folder="sent", is_read=True)
    )
    await session.commit()
    sent = (await session.execute(select(EmailORM).where(EmailORM.id == draft_id, EmailORM.user_id == user_id))).scalar_one()
    return EmailResponse(
        id=sent.id,
        from_email=sent.from_email,
        from_name=sent.from_name,
        to_email=sent.to_email,
        to_name=sent.to_name,
        subject=sent.subject,
        body=sent.body,
        folder=sent.folder,
        is_read=sent.is_read,
        is_important=sent.is_important,
        attachments=[],
        created_at=sent.created_at,
    )