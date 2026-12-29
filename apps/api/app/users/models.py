import uuid
from enum import StrEnum

from sqlalchemy import Enum, Index, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.base import Base, TimestampMixin


class UserRole(StrEnum):
    CUSTOMER = "CUSTOMER"
    STAFF = "STAFF"
    ADMIN = "ADMIN"


class User(TimestampMixin, Base):
    """A customer or staff account.

    There is no password or external login column yet. The choice between Clerk and our own
    OAuth2 + JWT login decides which one is needed.
    """

    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(320))
    full_name: Mapped[str] = mapped_column(String(200))
    phone: Mapped[str | None] = mapped_column(String(20))
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, name="role", native_enum=False, create_constraint=True, length=20),
        default=UserRole.CUSTOMER,
    )
    is_active: Mapped[bool] = mapped_column(default=True)


# Treats Asha@example.com and asha@example.com as the same account.
Index("uq_users_email_lower", func.lower(User.email), unique=True)
