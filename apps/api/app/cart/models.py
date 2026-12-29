import uuid
from enum import StrEnum

from sqlalchemy import CheckConstraint, Enum, ForeignKey, Index, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.catalog.models import ProductVariant
from app.core.base import Base, TimestampMixin


class CartStatus(StrEnum):
    ACTIVE = "ACTIVE"
    CONVERTED = "CONVERTED"
    ABANDONED = "ABANDONED"


class Cart(TimestampMixin, Base):
    __tablename__ = "carts"
    __table_args__ = (
        # A user can have many old carts but only one active cart.
        Index(
            "uq_carts_one_active_per_user",
            "user_id",
            unique=True,
            postgresql_where=text("status = 'ACTIVE'"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    # Null for a guest cart.
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    status: Mapped[CartStatus] = mapped_column(
        Enum(CartStatus, name="status", native_enum=False, create_constraint=True, length=20),
        default=CartStatus.ACTIVE,
    )

    items: Mapped[list["CartItem"]] = relationship(
        back_populates="cart", lazy="raise", cascade="all, delete-orphan", passive_deletes=True
    )


class CartItem(TimestampMixin, Base):
    """A variant in a cart. It holds no price, because the current variant price applies."""

    __tablename__ = "cart_items"
    __table_args__ = (
        UniqueConstraint("cart_id", "variant_id"),
        CheckConstraint("quantity > 0", name="quantity_positive"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    cart_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("carts.id", ondelete="CASCADE"))
    variant_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("product_variants.id", ondelete="CASCADE"), index=True
    )
    quantity: Mapped[int]

    cart: Mapped[Cart] = relationship(back_populates="items", lazy="raise")
    variant: Mapped[ProductVariant] = relationship(lazy="raise")
