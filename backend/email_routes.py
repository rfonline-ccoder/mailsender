from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Optional
from datetime import datetime
import os
from motor.motor_asyncio import AsyncIOMotorClient
from models import Email, EmailCreate, EmailUpdate, EmailResponse, FolderCount
from auth import get_current_user_id

# Get MongoDB connection from environment
def get_db():
    from server import db
    return db

router = APIRouter(prefix="/api/emails", tags=["emails"])

@router.get("/", response_model=List[EmailResponse])
async def get_emails(
    folder: str = Query("inbox", description="Folder to filter by"),
    search: Optional[str] = Query(None, description="Search query"),
    limit: int = Query(50, le=100),
    skip: int = Query(0, ge=0),
    user_id: str = Depends(get_current_user_id)
):
    """Get emails for current user."""
    
    # Build query
    query = {"user_id": user_id, "folder": folder}
    
    if search:
        query["$or"] = [
            {"subject": {"$regex": search, "$options": "i"}},
            {"from_name": {"$regex": search, "$options": "i"}},
            {"body": {"$regex": search, "$options": "i"}}
        ]
    
    # Get emails with sorting
    db_conn = get_db()
    emails_cursor = db_conn.emails.find(query).sort("created_at", -1).skip(skip).limit(limit)
    emails = await emails_cursor.to_list(length=limit)
    
    return [EmailResponse(**email) for email in emails]

@router.get("/{email_id}", response_model=EmailResponse)
async def get_email(
    email_id: str,
    user_id: str = Depends(get_current_user_id)
):
    """Get a specific email."""
    
    db_conn = get_db()
    email = await db_conn.emails.find_one({"id": email_id, "user_id": user_id})
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")
    
    return EmailResponse(**email)

@router.post("/", response_model=EmailResponse)
async def create_email(
    email_data: EmailCreate,
    user_id: str = Depends(get_current_user_id)
):
    """Create/send a new email."""
    
    # Get current user info
    db_conn = get_db()
    user = await db_conn.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Create email document
    email = Email(
        from_email=user["email"],
        from_name=user["name"],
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
    result = await db_conn.emails.insert_one(email.dict())
    
    return EmailResponse(**email.dict())

@router.patch("/{email_id}", response_model=EmailResponse)
async def update_email(
    email_id: str,
    email_update: EmailUpdate,
    user_id: str = Depends(get_current_user_id)
):
    """Update email (mark as read/unread, move folders, etc.)."""
    
    # Check email exists and belongs to user
    db_conn = get_db()
    email = await db_conn.emails.find_one({"id": email_id, "user_id": user_id})
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")
    
    # Update fields
    update_data = {k: v for k, v in email_update.dict().items() if v is not None}
    
    if update_data:
        await db_conn.emails.update_one(
            {"id": email_id, "user_id": user_id},
            {"$set": update_data}
        )
    
    # Get updated email
    updated_email = await db_conn.emails.find_one({"id": email_id, "user_id": user_id})
    return EmailResponse(**updated_email)

@router.delete("/{email_id}")
async def delete_email(
    email_id: str,
    user_id: str = Depends(get_current_user_id)
):
    """Delete an email (move to trash or permanently delete)."""
    
    db_conn = get_db()
    email = await db_conn.emails.find_one({"id": email_id, "user_id": user_id})
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")
    
    if email["folder"] == "trash":
        # Permanently delete if already in trash
        await db_conn.emails.delete_one({"id": email_id, "user_id": user_id})
        return {"message": "Email permanently deleted"}
    else:
        # Move to trash
        await db_conn.emails.update_one(
            {"id": email_id, "user_id": user_id},
            {"$set": {"folder": "trash"}}
        )
        return {"message": "Email moved to trash"}

@router.get("/folders/counts", response_model=List[FolderCount])
async def get_folder_counts(user_id: str = Depends(get_current_user_id)):
    """Get email counts for each folder."""
    
    db_conn = get_db()
    pipeline = [
        {"$match": {"user_id": user_id}},
        {"$group": {"_id": "$folder", "count": {"$sum": 1}}}
    ]
    
    result = await db_conn.emails.aggregate(pipeline).to_list(length=None)
    
    # Ensure all folders are represented
    folders = ["inbox", "sent", "drafts", "trash"]
    folder_counts = []
    
    for folder in folders:
        count = next((item["count"] for item in result if item["_id"] == folder), 0)
        folder_counts.append(FolderCount(folder=folder, count=count))
    
    return folder_counts

@router.post("/{email_id}/reply", response_model=EmailResponse)
async def reply_to_email(
    email_id: str,
    reply_data: EmailCreate,
    user_id: str = Depends(get_current_user_id)
):
    """Reply to an email."""
    
    # Get original email
    db_conn = get_db()
    original_email = await db_conn.emails.find_one({"id": email_id, "user_id": user_id})
    if not original_email:
        raise HTTPException(status_code=404, detail="Original email not found")
    
    # Get current user info
    user = await db_conn.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Create reply email
    reply_email = Email(
        from_email=user["email"],
        from_name=user["name"],
        to_email=original_email["from_email"],
        to_name=original_email["from_name"],
        subject=f"Re: {original_email['subject']}" if not original_email['subject'].startswith('Re:') else original_email['subject'],
        body=reply_data.body,
        folder="sent",
        is_read=True,
        attachments=reply_data.attachments or [],
        user_id=user_id
    )
    
    # Save to database
    await db_conn.emails.insert_one(reply_email.dict())
    
    return EmailResponse(**reply_email.dict())

@router.post("/{email_id}/forward", response_model=EmailResponse)
async def forward_email(
    email_id: str,
    forward_data: EmailCreate,
    user_id: str = Depends(get_current_user_id)
):
    """Forward an email."""
    
    # Get original email
    db_conn = get_db()
    original_email = await db_conn.emails.find_one({"id": email_id, "user_id": user_id})
    if not original_email:
        raise HTTPException(status_code=404, detail="Original email not found")
    
    # Get current user info
    user = await db_conn.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Create forwarded email with original content
    forwarded_body = f"{forward_data.body}\n\n--- Forwarded Message ---\nFrom: {original_email['from_name']} <{original_email['from_email']}>\nDate: {original_email['created_at']}\nSubject: {original_email['subject']}\n\n{original_email['body']}"
    
    forward_email = Email(
        from_email=user["email"],
        from_name=user["name"],
        to_email=forward_data.to_email,
        to_name=forward_data.to_name,
        subject=f"Fwd: {original_email['subject']}" if not original_email['subject'].startswith('Fwd:') else original_email['subject'],
        body=forwarded_body,
        folder="sent",
        is_read=True,
        attachments=forward_data.attachments or [],
        user_id=user_id
    )
    
    # Save to database
    await db_conn.emails.insert_one(forward_email.dict())
    
    return EmailResponse(**forward_email.dict())