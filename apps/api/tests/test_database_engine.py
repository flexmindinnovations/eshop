"""The database engine picks its connection settings from the address."""

from sqlalchemy.pool import NullPool

from app.core.database import build_engine


def test_supabase_pooler_uses_transaction_mode() -> None:
    engine = build_engine(
        "postgresql+asyncpg://user:secret@aws-0-ap-south-1.pooler.supabase.com:5432/postgres"
    )

    assert engine.url.port == 6543
    assert isinstance(engine.pool, NullPool)


def test_other_databases_keep_their_own_pool() -> None:
    engine = build_engine("postgresql+asyncpg://user:secret@localhost:5432/eshop")

    assert engine.url.port == 5432
    assert not isinstance(engine.pool, NullPool)
