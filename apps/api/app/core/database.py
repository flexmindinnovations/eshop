"""Async database engine and sessions."""

from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

# Loads every model, so foreign keys and relationships between domains always resolve.
import app.models  # noqa: F401
from app.core.config import settings

# Creating the engine does not connect. The first query does.
# pool_pre_ping replaces connections that were dropped, for example by a database restart.
engine = create_async_engine(settings.database_url, pool_pre_ping=True)

# expire_on_commit=False keeps loaded values readable after a commit. Reloading them would
# need a query, which async code cannot run implicitly.
SessionFactory = async_sessionmaker(engine, expire_on_commit=False)


async def get_session() -> AsyncIterator[AsyncSession]:
    """FastAPI dependency: one session per request. The caller commits.

    Anything not committed is rolled back when the request ends.
    """
    async with SessionFactory() as session:
        yield session
