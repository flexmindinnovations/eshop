"""Shared fixtures. Database tests use their own database, <name>_test, never the real one."""

import asyncio
import os
from collections.abc import AsyncIterator, Iterator
from pathlib import Path

import asyncpg
import pytest
from alembic import command
from alembic.config import Config
from httpx2 import ASGITransport, AsyncClient
from pydantic import SecretStr
from sqlalchemy import URL, make_url, text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app.auth.rate_limit import get_rate_limiter
from app.core.config import settings
from app.core.database import get_session
from app.core.errors import TooManyAttemptsError
from app.main import app
from app.models import Base
from app.payments.razorpay_client import get_razorpay_client
from tests.shop import WEBHOOK_SECRET, FakeRazorpay

ALEMBIC_INI = Path(__file__).resolve().parents[1] / "alembic.ini"


async def recreate_database(server_url: URL, database_name: str) -> None:
    connection = await asyncpg.connect(
        host=server_url.host,
        port=server_url.port,
        user=server_url.username,
        password=server_url.password,
        database=server_url.database,
        timeout=3,
    )
    try:
        await connection.execute(f'DROP DATABASE IF EXISTS "{database_name}" WITH (FORCE)')
        await connection.execute(f'CREATE DATABASE "{database_name}"')
    finally:
        await connection.close()


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture(scope="session")
def alembic_config() -> Iterator[Config]:
    """An empty test database, and the Alembic settings that point to it."""
    server_url = make_url(settings.database_url)
    test_url = server_url.set(database=f"{server_url.database}_test")

    try:
        asyncio.run(recreate_database(server_url, test_url.database))
    except (OSError, TimeoutError) as error:
        # In CI a missing database must fail the run, not hide the tests.
        if os.environ.get("CI"):
            raise
        pytest.skip(f"PostgreSQL is not running, start it with `pnpm infra:up` ({error})")

    config = Config(ALEMBIC_INI)
    config.attributes["database_url"] = test_url.render_as_string(hide_password=False)
    yield config


@pytest.fixture(scope="session")
def migrated_database_url(alembic_config: Config) -> str:
    command.upgrade(alembic_config, "head")
    return alembic_config.attributes["database_url"]


@pytest.fixture
async def session(migrated_database_url: str) -> AsyncIterator[AsyncSession]:
    """A session whose changes are all rolled back after the test, even committed ones."""
    engine = create_async_engine(migrated_database_url, poolclass=NullPool)
    async with engine.connect() as connection:
        transaction = await connection.begin()
        async with AsyncSession(
            connection, expire_on_commit=False, join_transaction_mode="create_savepoint"
        ) as test_session:
            yield test_session
        await transaction.rollback()
    await engine.dispose()


@pytest.fixture
async def session_factory(
    migrated_database_url: str,
) -> AsyncIterator[async_sessionmaker[AsyncSession]]:
    """Separate sessions with real commits, for tests about locks and parallel requests.

    All tables are emptied after the test.
    """
    engine = create_async_engine(migrated_database_url, poolclass=NullPool)
    yield async_sessionmaker(engine, expire_on_commit=False)
    table_names = ", ".join(table.name for table in Base.metadata.sorted_tables)
    async with engine.begin() as connection:
        await connection.execute(text(f"TRUNCATE {table_names}"))
    await engine.dispose()


class FakeRateLimiter:
    """Counts attempts in memory, so the tests need no Redis."""

    def __init__(self) -> None:
        self.attempts: dict[str, int] = {}

    async def count_attempt(self, key: str, limit: int, window_seconds: int) -> None:
        self.attempts[key] = self.attempts.get(key, 0) + 1
        if self.attempts[key] > limit:
            raise TooManyAttemptsError(window_seconds)

    async def forget_attempts(self, key: str) -> None:
        self.attempts.pop(key, None)


@pytest.fixture
def razorpay() -> FakeRazorpay:
    return FakeRazorpay()


@pytest.fixture
async def shop_client(
    session_factory: async_sessionmaker[AsyncSession],
    razorpay: FakeRazorpay,
    monkeypatch: pytest.MonkeyPatch,
) -> AsyncIterator[AsyncClient]:
    """A client for the API with the fake Razorpay. Each request has its own session."""

    async def new_session() -> AsyncIterator[AsyncSession]:
        async with session_factory() as session:
            yield session

    monkeypatch.setattr(settings, "razorpay_webhook_secret", SecretStr(WEBHOOK_SECRET))
    app.dependency_overrides[get_session] = new_session
    app.dependency_overrides[get_razorpay_client] = razorpay.client
    limiter = FakeRateLimiter()
    app.dependency_overrides[get_rate_limiter] = lambda: limiter
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client
    app.dependency_overrides.clear()
