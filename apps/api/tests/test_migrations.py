from alembic import command
from alembic.config import Config


def test_migrations_match_models_and_can_be_reversed(alembic_config: Config) -> None:
    command.upgrade(alembic_config, "head")
    # Fails when a model changed without a migration. It does not notice changed CHECK constraints.
    command.check(alembic_config)

    command.downgrade(alembic_config, "base")
    command.upgrade(alembic_config, "head")
