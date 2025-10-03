from fastapi import FastAPI, APIRouter, Depends
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List
import uuid
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.middleware import SlowAPIMiddleware

# Import new routes (relative imports for package context)
from .email_routes import router as email_router
from .user_routes import router as user_router
from .file_routes import router as file_router
from .drafts_routes import router as drafts_router
from .mail_routes import router as mail_router
from .outlook_routes import router as outlook_router
from .db import engine, get_session
from .orm_models import Base, StatusCheckORM

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# No MongoDB. Using MySQL via SQLAlchemy.

# Create the main app without a prefix
app = FastAPI(title="Email Client API", version="1.0.0")

# Create a router with the /api prefix for legacy routes
api_router = APIRouter(prefix="/api")

# Define Models (Pydantic) for legacy route responses
class StatusCheck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class StatusCheckCreate(BaseModel):
    client_name: str

# Add legacy routes
@api_router.get("/")
async def root():
    return {"message": "Email Client API v1.0"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate, session: AsyncSession = Depends(get_session)):
    status_obj = StatusCheck(**input.dict())
    db_row = StatusCheckORM(id=status_obj.id, client_name=status_obj.client_name)
    session.add(db_row)
    await session.commit()
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks(session: AsyncSession = Depends(get_session)):
    result = await session.execute(select(StatusCheckORM))
    rows = result.scalars().all()
    return [StatusCheck(id=row.id, client_name=row.client_name, timestamp=row.timestamp or datetime.utcnow()) for row in rows]

# Include all routers
app.include_router(api_router)
app.include_router(email_router)
app.include_router(user_router)
app.include_router(file_router)
app.include_router(drafts_router)
app.include_router(mail_router)
app.include_router(outlook_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Rate limiting
limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_middleware(SlowAPIMiddleware)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def on_startup():
    # Create tables if they do not exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

