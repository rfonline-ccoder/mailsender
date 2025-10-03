from fastapi import APIRouter, HTTPException, Depends
from datetime import timedelta
import os
from models import User, UserCreate, UserLogin, AuthResponse
from auth import hash_password, verify_password, create_access_token, get_current_user_id
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from backend.db import get_session
from backend.orm_models import UserORM

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register", response_model=AuthResponse)
async def register(user_data: UserCreate, session: AsyncSession = Depends(get_session)):
    """Register a new user."""
    
    # Check if user already exists
    existing_user = (await session.execute(select(UserORM).where(UserORM.email == user_data.email))).scalar_one_or_none()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create new user
    user = User(
        email=user_data.email,
        password_hash=hash_password(user_data.password),
        name=user_data.name
    )
    
    # Save to database
    db_user = UserORM(id=user.id, email=user.email, password_hash=user.password_hash, name=user.name)
    session.add(db_user)
    await session.commit()
    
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
async def login(user_credentials: UserLogin, session: AsyncSession = Depends(get_session)):
    """Login user."""
    
    # Find user
    result = await session.execute(select(UserORM).where(UserORM.email == user_credentials.email))
    user_row = result.scalar_one_or_none()
    if not user_row:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Verify password
    if not verify_password(user_credentials.password, user_row.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Create access token
    access_token = create_access_token(data={"sub": user_row.id})
    
    return AuthResponse(
        access_token=access_token,
        user={"id": user_row.id, "email": user_row.email, "name": user_row.name}
    )

@router.get("/me")
async def get_current_user(user_id: str = Depends(get_current_user_id), session: AsyncSession = Depends(get_session)):
    """Get current user info."""
    
    result = await session.execute(select(UserORM).where(UserORM.id == user_id))
    user_row = result.scalar_one_or_none()
    if not user_row:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "id": user_row.id,
        "email": user_row.email,
        "name": user_row.name,
        "created_at": user_row.created_at
    }