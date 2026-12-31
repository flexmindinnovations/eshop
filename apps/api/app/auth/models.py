import uuid
from datetime import datetime
from enum import StrEnum

from sqlalchemy import DateTime, Enum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.base import Base, TimestampMixin
from app.users.models import User


class AuthClient(StrEnum):
    """The app somebody signs in to. A sign-in for one never opens the other."""

    STOREFRONT = "storefront"
    ADMIN = "admin"


class AuthSession(TimestampMixin, Base):
    """One signed-in browser. Deleting the row signs that browser out at once."""

    __tablename__ = "auth_sessions"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    client: Mapped[AuthClient] = mapped_column(
        Enum(
            AuthClient,
            name="client",
            native_enum=False,
            create_constraint=True,
            length=20,
            values_callable=lambda clients: [client.value for client in clients],
        )
    )
    # Only hashes are saved, so a copy of the database lets nobody in.
    secret_hash: Mapped[str] = mapped_column(String(64))
    # The secret changes with every refresh. The one before it keeps working for a moment, for
    # two tabs that refresh at the same time.
    previous_secret_hash: Mapped[str | None] = mapped_column(String(64))
    refreshed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    user: Mapped[User] = relationship(lazy="raise")


class AccountTokenPurpose(StrEnum):
    VERIFY_EMAIL = "VERIFY_EMAIL"
    RESET_PASSWORD = "RESET_PASSWORD"


class AccountToken(TimestampMixin, Base):
    """A link sent by email. It works once: using it deletes the row."""

    __tablename__ = "account_tokens"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    purpose: Mapped[AccountTokenPurpose] = mapped_column(
        Enum(
            AccountTokenPurpose,
            name="purpose",
            native_enum=False,
            create_constraint=True,
            length=20,
        )
    )
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
