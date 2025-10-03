from fastapi import APIRouter, Depends, HTTPException
from typing import List, Optional
from motor.motor_asyncio import AsyncIOMotorClient
from models import Email, EmailCreate, EmailResponse
from auth import get_current_user_id
import os

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

router = APIRouter(prefix="/api/drafts", tags=["drafts"])

@router.post("/", response_model=EmailResponse)
async def save_draft(
    email_data: EmailCreate,
    user_id: str = Depends(get_current_user_id)
):
    """Save email as draft."""
    
    # Get current user info
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Create draft email document
    draft = Email(
        from_email=user["email"],
        from_name=user["name"],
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
    result = await db.emails.insert_one(draft.dict())
    
    return EmailResponse(**draft.dict())

@router.put("/{draft_id}", response_model=EmailResponse)
async def update_draft(
    draft_id: str,
    email_data: EmailCreate,
    user_id: str = Depends(get_current_user_id)
):
    """Update existing draft."""
    
    # Check draft exists and belongs to user
    draft = await db.emails.find_one({
        "id": draft_id, 
        "user_id": user_id, 
        "folder": "drafts"
    })
    if not draft:
        raise HTTPException(status_code=404, detail="Draft not found")
    
    # Update draft
    update_data = {
        "to_email": email_data.to_email or draft["to_email"],
        "to_name": email_data.to_name or draft["to_name"],
        "subject": email_data.subject or draft["subject"],
        "body": email_data.body or draft["body"],
        "attachments": email_data.attachments if email_data.attachments is not None else draft["attachments"]
    }
    
    await db.emails.update_one(
        {"id": draft_id, "user_id": user_id},
        {"$set": update_data}
    )
    
    # Get updated draft
    updated_draft = await db.emails.find_one({"id": draft_id, "user_id": user_id})
    return EmailResponse(**updated_draft)

@router.post("/{draft_id}/send", response_model=EmailResponse)
async def send_draft(
    draft_id: str,
    user_id: str = Depends(get_current_user_id)
):
    """Send a draft (move to sent folder)."""
    
    # Check draft exists and belongs to user
    draft = await db.emails.find_one({
        "id": draft_id, 
        "user_id": user_id, 
        "folder": "drafts"
    })
    if not draft:
        raise HTTPException(status_code=404, detail="Draft not found")
    
    # Validate required fields
    if not draft["to_email"] or draft["to_email"] == "draft@placeholder.com":
        raise HTTPException(status_code=400, detail="Recipient email is required")
    if not draft["subject"] or draft["subject"] == "Draft":
        raise HTTPException(status_code=400, detail="Subject is required")
    if not draft["body"]:
        raise HTTPException(status_code=400, detail="Message body is required")
    
    # Move to sent folder
    await db.emails.update_one(
        {"id": draft_id, "user_id": user_id},
        {"$set": {"folder": "sent", "is_read": True}}
    )
    
    # Get updated email
    sent_email = await db.emails.find_one({"id": draft_id, "user_id": user_id})
    return EmailResponse(**sent_email)