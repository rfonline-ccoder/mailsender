from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
from datetime import datetime
import uuid

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    password_hash: str
    name: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Email(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    from_email: EmailStr
    from_name: str
    to_email: EmailStr
    to_name: Optional[str] = None
    subject: str
    body: str
    folder: str = "inbox"  # inbox, sent, drafts, trash
    is_read: bool = False
    is_important: bool = False
    attachments: List[str] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)
    user_id: str

class EmailCreate(BaseModel):
    to_email: EmailStr
    to_name: Optional[str] = None
    subject: str
    body: str
    attachments: Optional[List[str]] = []

class EmailUpdate(BaseModel):
    is_read: Optional[bool] = None
    is_important: Optional[bool] = None
    folder: Optional[str] = None

class EmailResponse(BaseModel):
    id: str
    from_email: str
    from_name: str
    to_email: str
    to_name: Optional[str]
    subject: str
    body: str
    folder: str
    is_read: bool
    is_important: bool
    attachments: List[str]
    created_at: datetime

class FolderCount(BaseModel):
    folder: str
    count: int

class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class MailAccountCreate(BaseModel):
    email: EmailStr
    display_name: Optional[str] = None
    username: str
    password: str
    imap_host: Optional[str] = None
    imap_port: Optional[int] = None
    imap_ssl: Optional[bool] = True
    smtp_host: str
    smtp_port: int
    smtp_starttls: Optional[bool] = True


class MailAccountResponse(BaseModel):
    id: str
    email: EmailStr
    display_name: Optional[str]
    username: str
    imap_host: Optional[str]
    imap_port: Optional[int]
    imap_ssl: Optional[bool]
    smtp_host: str
    smtp_port: int
    smtp_starttls: Optional[bool]
    created_at: datetime