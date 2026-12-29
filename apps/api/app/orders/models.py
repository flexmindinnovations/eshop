import uuid
from enum import StrEnum

from sqlalchemy import BigInteger, CheckConstraint, Enum, ForeignKey, Identity, Index, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.base import Base, TimestampMixin


class OrderStatus(StrEnum):
    PENDING_PAYMENT = "PENDING_PAYMENT"
    # Set only after the server has verified the Razorpay webhook signature.
    PAID = "PAID"
    SHIPPED = "SHIPPED"
    DELIVERED = "DELIVERED"
    CANCELLED = "CANCELLED"
    REFUNDED = "REFUNDED"


class Order(TimestampMixin, Base):
    __tablename__ = "orders"
    __table_args__ = (
        CheckConstraint(
            "subtotal_paise >= 0 AND discount_paise >= 0"
            " AND shipping_paise >= 0 AND tax_paise >= 0 AND total_paise >= 0",
            name="amounts_not_negative",
        ),
        CheckConstraint(
            "total_paise = subtotal_paise - discount_paise + shipping_paise",
            name="total_adds_up",
        ),
        Index(None, "user_id", "created_at"),
        Index(None, "status", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    # The short number customers see. The database assigns it.
    order_number: Mapped[int] = mapped_column(
        BigInteger, Identity(always=True, start=100001), unique=True
    )
    # Null for a guest order, or after the account was deleted.
    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    # Sent by the client at checkout, so that a retried request cannot create a second order.
    idempotency_key: Mapped[str] = mapped_column(String(128), unique=True)
    status: Mapped[OrderStatus] = mapped_column(
        Enum(OrderStatus, name="status", native_enum=False, create_constraint=True, length=20),
        default=OrderStatus.PENDING_PAYMENT,
    )

    # Contact details and address are copied, so later profile edits do not change the order.
    customer_email: Mapped[str] = mapped_column(String(320))
    customer_phone: Mapped[str | None] = mapped_column(String(20))
    shipping_address: Mapped[dict[str, str]] = mapped_column(JSONB)

    currency: Mapped[str] = mapped_column(String(3), default="INR")
    subtotal_paise: Mapped[int] = mapped_column(BigInteger)
    discount_paise: Mapped[int] = mapped_column(BigInteger, default=0)
    shipping_paise: Mapped[int] = mapped_column(BigInteger, default=0)
    # The GST already contained in the total. It is not added on top.
    tax_paise: Mapped[int] = mapped_column(BigInteger, default=0)
    total_paise: Mapped[int] = mapped_column(BigInteger)

    items: Mapped[list["OrderItem"]] = relationship(
        back_populates="order", lazy="raise", cascade="all, delete-orphan", passive_deletes=True
    )


class OrderItem(TimestampMixin, Base):
    """One order line. Names and prices are copied, so later catalogue edits do not change it."""

    __tablename__ = "order_items"
    __table_args__ = (
        CheckConstraint("quantity > 0", name="quantity_positive"),
        CheckConstraint("unit_price_paise >= 0", name="unit_price_not_negative"),
        CheckConstraint(
            "line_total_paise = unit_price_paise * quantity", name="line_total_correct"
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    order_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("orders.id", ondelete="CASCADE"), index=True
    )
    variant_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("product_variants.id", ondelete="RESTRICT"), index=True
    )
    product_name: Mapped[str] = mapped_column(String(200))
    variant_name: Mapped[str] = mapped_column(String(200))
    sku: Mapped[str] = mapped_column(String(64))
    unit_price_paise: Mapped[int] = mapped_column(BigInteger)
    quantity: Mapped[int]
    line_total_paise: Mapped[int] = mapped_column(BigInteger)

    order: Mapped[Order] = relationship(back_populates="items", lazy="raise")
