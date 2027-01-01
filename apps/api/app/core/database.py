"""Async database engine and sessions."""

from collections.abc import AsyncIterator
from typing import Any
from uuid import uuid4

from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.pool import NullPool

# Loads every model, so foreign keys and relationships between domains always resolve.
import app.models  # noqa: F401
from app.core.config import settings

# Supabase's pooler has two ports. On 5432 a client keeps a server connection until it
# disconnects, and only 15 can at once, which a few serverless instances use up. On 6543 a
# server connection is shared and held only for the length of a transaction.
SUPABASE_POOLER_SUFFIX = ".pooler.supabase.com"
SUPABASE_TRANSACTION_PORT = 6543


def build_engine(database_url: str) -> AsyncEngine:
    """Creating the engine does not connect. The first query does."""
    url = make_url(database_url)
    if not (url.host or "").endswith(SUPABASE_POOLER_SUFFIX):
        # pool_pre_ping replaces connections that were dropped, for example by a restart.
        return create_async_engine(url, pool_pre_ping=True)

    # The pooler does the pooling. A prepared statement may not exist on the server
    # connection the next transaction gets, so none are cached and each has its own name.
    connect_args: dict[str, Any] = {
        "statement_cache_size": 0,
        "prepared_statement_cache_size": 0,
        "prepared_statement_name_func": lambda: f"__asyncpg_{uuid4()}__",
    }
    return create_async_engine(
        url.set(port=SUPABASE_TRANSACTION_PORT), poolclass=NullPool, connect_args=connect_args
    )


engine = build_engine(settings.database_url)

# expire_on_commit=False keeps loaded values readable after a commit. Reloading them would
# need a query, which async code cannot run implicitly.
SessionFactory = async_sessionmaker(engine, expire_on_commit=False)


async def get_session() -> AsyncIterator[AsyncSession]:
    """FastAPI dependency: one session per request. The caller commits.

    Anything not committed is rolled back when the request ends.
    """
    async with SessionFactory() as session:
        yield session
