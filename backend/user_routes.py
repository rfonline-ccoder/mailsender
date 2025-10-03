from fastapi import APIRouter, HTTPException, Depends
from datetime import timedelta
import os
from motor.motor_asyncio import AsyncIOMotorClient
from models import User, UserCreate, UserLogin, AuthResponse
from auth import hash_password, verify_password, create_access_token, get_current_user_id

# Get MongoDB connection from environment  
def get_db():
    from server import db
    return db

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register", response_model=AuthResponse)
async def register(user_data: UserCreate):
    """Register a new user."""
    
    # Check if user already exists
    db_conn = get_db()
    existing_user = await db_conn.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create new user
    user = User(
        email=user_data.email,
        password_hash=hash_password(user_data.password),
        name=user_data.name
    )
    
    # Save to database
    await db_conn.users.insert_one(user.dict())
    
    # Create access token
    access_token = create_access_token(data={"sub": user.id})
    
    return AuthResponse(
        access_token=access_token,
        user={
            "id": user.id,
            "email": user.email,
            "name": user.name
        }
    )

@router.post("/login", response_model=AuthResponse)
async def login(user_credentials: UserLogin):
    """Login user."""
    
    # Find user
    db_conn = get_db()
    user = await db_conn.users.find_one({"email": user_credentials.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Verify password
    if not verify_password(user_credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Create access token
    access_token = create_access_token(data={"sub": user["id"]})
    
    return AuthResponse(
        access_token=access_token,
        user={
            "id": user["id"],
            "email": user["email"],
            "name": user["name"]
        }
    )

@router.get("/me")
async def get_current_user(user_id: str = Depends(get_current_user_id)):
    """Get current user info."""
    
    db_conn = get_db()
    user = await db_conn.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "id": user["id"],
        "email": user["email"],
        "name": user["name"],
        "created_at": user["created_at"]
    }