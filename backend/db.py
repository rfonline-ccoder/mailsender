from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker, declarative_base
import os

# SQLAlchemy base for ORM models
Base = declarative_base()


def _build_mysql_url_from_env() -> str:
    url = os.getenv("MYSQL_URL")
    if url:
        # Ensure DSN uses aiomysql
        if url.startswith("mysql+asyncmy://"):
            url = url.replace("mysql+asyncmy://", "mysql+aiomysql://", 1)
        return url
    user = os.getenv("MYSQL_USER", "root")
    password = os.getenv("MYSQL_PASSWORD", "")
    host = os.getenv("MYSQL_HOST", "localhost")
    port = os.getenv("MYSQL_PORT", "3306")
    db_name = os.getenv("MYSQL_DB", os.getenv("DB_NAME", "mailsender"))
    # Use aiomysql driver (pure Python, works on Windows without MSVC)
    return f"mysql+aiomysql://{user}:{password}@{host}:{port}/{db_name}"


# Create async engine and session factory
DATABASE_URL = _build_mysql_url_from_env()
engine = create_async_engine(DATABASE_URL, future=True, pool_pre_ping=True)
AsyncSessionLocal = sessionmaker(
    bind=engine,
    expire_on_commit=False,
    class_=AsyncSession,
)


async def get_session() -> AsyncSession:
    session = AsyncSessionLocal()
    try:
        yield session
    finally:
        await session.close()


