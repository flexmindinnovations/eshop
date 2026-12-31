import uuid
from enum import StrEnum

from sqlalchemy import BigInteger, CheckConstraint, Enum, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.base import Base, TimestampMixin

# Relationships use lazy="raise": reading one that was not loaded gives a clear error.
# Load it in the query instead, for example with selectinload(Product.variants).


class ProductStatus(StrEnum):
    DRAFT = "DRAFT"
    ACTIVE = "ACTIVE"
    ARCHIVED = "ARCHIVED"


class MediaKind(StrEnum):
    IMAGE = "IMAGE"
    VIDEO = "VIDEO"


class Category(TimestampMixin, Base):
    __tablename__ = "categories"
    __table_args__ = (CheckConstraint("parent_id <> id", name="not_own_parent"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    # Null for a top-level category.
    parent_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("categories.id", ondelete="RESTRICT"), index=True
    )
    name: Mapped[str] = mapped_column(String(120))
    slug: Mapped[str] = mapped_column(String(140), unique=True)
    description: Mapped[str] = mapped_column(Text, default="")
    sort_order: Mapped[int] = mapped_column(default=0)
    is_active: Mapped[bool] = mapped_column(default=True)

    products: Mapped[list["Product"]] = relationship(
        back_populates="category", lazy="raise", passive_deletes="all"
    )


class Product(TimestampMixin, Base):
    """What a shopper browses. The price, SKU and stock belong to its variants."""

    __tablename__ = "products"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    category_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("categories.id", ondelete="RESTRICT"), index=True
    )
    name: Mapped[str] = mapped_column(String(200))
    slug: Mapped[str] = mapped_column(String(220), unique=True)
    brand: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(Text, default="")
    # Archive a product instead of deleting it, because past orders refer to its variants.
    status: Mapped[ProductStatus] = mapped_column(
        Enum(ProductStatus, name="status", native_enum=False, create_constraint=True, length=20),
        default=ProductStatus.DRAFT,
        index=True,
    )

    category: Mapped[Category] = relationship(back_populates="products", lazy="raise")
    variants: Mapped[list["ProductVariant"]] = relationship(
        back_populates="product",
        lazy="raise",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    # In display order. The first one with a picture stands for the product in lists.
    media: Mapped[list["ProductMedia"]] = relationship(
        back_populates="product",
        lazy="raise",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="ProductMedia.position",
    )


class ProductMedia(TimestampMixin, Base):
    """One photo or video of a product. The files themselves are in app/core/storage.py."""

    __tablename__ = "product_media"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    product_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("products.id", ondelete="CASCADE"), index=True
    )
    kind: Mapped[MediaKind] = mapped_column(
        Enum(MediaKind, name="kind", native_enum=False, create_constraint=True, length=20)
    )
    # Lowest first. Gaps are fine.
    position: Mapped[int]
    # Describes the picture to people who cannot see it. Empty until someone writes it.
    alt_text: Mapped[str] = mapped_column(String(300), default="")
    # Storage keys, not addresses, for example "products/<product id>/<random id>.webp".
    file_key: Mapped[str] = mapped_column(String(200))
    # A small still picture. Null for a video until its poster arrives.
    thumbnail_key: Mapped[str | None] = mapped_column(String(200))

    product: Mapped[Product] = relationship(back_populates="media", lazy="raise")


class ProductVariant(TimestampMixin, Base):
    """One sellable version of a product, such as a size and colour."""

    __tablename__ = "product_variants"
    __table_args__ = (
        CheckConstraint("price_paise > 0", name="price_positive"),
        CheckConstraint("compare_at_price_paise > price_paise", name="compare_at_above_price"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    product_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("products.id", ondelete="CASCADE"), index=True
    )
    sku: Mapped[str] = mapped_column(String(64), unique=True)
    name: Mapped[str] = mapped_column(String(200))
    # What sets this variant apart, for example {"Size": "M", "Colour": "Navy"}.
    options: Mapped[dict[str, str]] = mapped_column(JSONB, default=dict)
    # Money is stored in paise, the unit Razorpay uses, so there is no rounding.
    # Prices include GST, as MRP does in India.
    price_paise: Mapped[int] = mapped_column(BigInteger)
    # The earlier price to show struck through. Null when the variant is not on sale.
    compare_at_price_paise: Mapped[int | None] = mapped_column(BigInteger)
    is_active: Mapped[bool] = mapped_column(default=True)

    product: Mapped[Product] = relationship(back_populates="variants", lazy="raise")
    inventory_item: Mapped["InventoryItem"] = relationship(
        back_populates="variant",
        lazy="raise",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class InventoryItem(TimestampMixin, Base):
    """Stock for one variant. Available stock is quantity_on_hand - quantity_reserved.

    To prevent overselling, reserve stock in one conditional UPDATE and check that it changed a
    row, or lock the row first with SELECT ... FOR UPDATE. The constraints below are the last
    line of defence: the database rejects any change that would reserve more than exists.
    """

    __tablename__ = "inventory_items"
    __table_args__ = (
        CheckConstraint("quantity_reserved >= 0", name="reserved_not_negative"),
        CheckConstraint("quantity_reserved <= quantity_on_hand", name="reserved_within_on_hand"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    variant_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("product_variants.id", ondelete="CASCADE"), unique=True
    )
    # Units in the warehouse, including reserved ones.
    quantity_on_hand: Mapped[int] = mapped_column(default=0)
    # Units held for orders that have not shipped yet.
    quantity_reserved: Mapped[int] = mapped_column(default=0)

    variant: Mapped[ProductVariant] = relationship(back_populates="inventory_item", lazy="raise")
