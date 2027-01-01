import uuid
from datetime import datetime
from enum import StrEnum
from typing import Annotated, Self

from pydantic import BaseModel, Field, StringConstraints, model_validator

from app.catalog.models import ProductStatus
from app.catalog.schemas import ProductMediaItem, QueryText

# PostgreSQL rejects the NUL character in text, so every free text field refuses it.
NO_NUL = r"^[^\x00]*$"

MAX_STOCK_CHANGE = 100_000


def text_type(max_length: int) -> type[str]:
    """Required text, trimmed, up to the length of its database column."""
    return Annotated[
        str,
        StringConstraints(
            strip_whitespace=True, min_length=1, max_length=max_length, pattern=NO_NUL
        ),
    ]


ProductName = text_type(200)
Brand = text_type(120)
Sku = text_type(64)
OptionText = text_type(60)
Description = Annotated[str, StringConstraints(max_length=10_000, pattern=NO_NUL)]
AltText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=300, pattern=NO_NUL)]
Slug = Annotated[str, StringConstraints(max_length=220, pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$")]
PositivePaise = Annotated[int, Field(gt=0, le=10_000_000_000)]


class StockLevel(StrEnum):
    LOW = "low"
    OUT = "out"


class AdminCategory(BaseModel):
    id: uuid.UUID
    slug: str
    # Includes the parents, for example "Clothing / Shirts".
    path: str
    is_active: bool


class AdminProductQuery(BaseModel):
    # Matches the name, brand or a SKU.
    q: QueryText | None = None
    status: ProductStatus | None = None
    page: int = Field(default=1, ge=1, le=10_000)
    page_size: int = Field(default=20, ge=1, le=100)


class AdminProductRow(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    brand: str
    category_name: str
    status: ProductStatus
    variant_count: int
    # Null when the product has no variants yet.
    min_price_paise: int | None
    max_price_paise: int | None
    available_quantity: int
    image_url: str | None
    updated_at: datetime


class AdminProductList(BaseModel):
    items: list[AdminProductRow]
    total: int
    page: int
    page_size: int


class ProductInput(BaseModel):
    category_id: uuid.UUID
    name: ProductName
    slug: Slug
    brand: Brand
    description: Description
    status: ProductStatus


class VariantInput(BaseModel):
    sku: Sku
    # What sets the variant apart, for example {"Size": "M"}. Empty for a one-variant product.
    options: dict[OptionText, OptionText] = Field(max_length=5)
    price_paise: PositivePaise
    compare_at_price_paise: PositivePaise | None
    is_active: bool

    @model_validator(mode="after")
    def check_compare_at_price(self) -> Self:
        if (
            self.compare_at_price_paise is not None
            and self.compare_at_price_paise <= self.price_paise
        ):
            raise ValueError("The earlier price must be higher than the current price")
        return self


class AdminVariant(BaseModel):
    id: uuid.UUID
    sku: str
    name: str
    options: dict[str, str]
    price_paise: int
    compare_at_price_paise: int | None
    is_active: bool
    quantity_on_hand: int
    quantity_reserved: int


class AdminProduct(BaseModel):
    id: uuid.UUID
    category_id: uuid.UUID
    name: str
    slug: str
    brand: str
    description: str
    status: ProductStatus
    created_at: datetime
    updated_at: datetime
    variants: list[AdminVariant]
    media: list[ProductMediaItem]


class MediaInput(BaseModel):
    alt_text: AltText


class UploadRequest(BaseModel):
    content_type: str = Field(max_length=100)


class UploadTicket(BaseModel):
    """Where to send a file. Both are null when it goes to the images or videos endpoint."""

    pathname: str | None
    token: str | None


class FinishUpload(BaseModel):
    pathname: str = Field(max_length=200)


class MediaOrder(BaseModel):
    """Every photo and video of the product, in the new order."""

    ids: list[uuid.UUID] = Field(max_length=100)


class InventoryQuery(BaseModel):
    # Matches the product name or SKU.
    q: QueryText | None = None
    # Leave out to list every variant.
    level: StockLevel | None = None
    page: int = Field(default=1, ge=1, le=10_000)
    page_size: int = Field(default=20, ge=1, le=100)


class InventoryRow(BaseModel):
    variant_id: uuid.UUID
    product_id: uuid.UUID
    product_name: str
    variant_name: str
    sku: str
    # Units in the warehouse, including reserved ones.
    quantity_on_hand: int
    # Units held for orders that have not shipped yet.
    quantity_reserved: int
    available_quantity: int
    # Null when there is enough stock.
    level: StockLevel | None


class InventoryList(BaseModel):
    items: list[InventoryRow]
    total: int
    page: int
    page_size: int


class StockAdjustment(BaseModel):
    """Units to add, or to remove when negative.

    A change, not a new total, so that a sale or a colleague's edit in between is not lost.
    """

    change: int = Field(ge=-MAX_STOCK_CHANGE, le=MAX_STOCK_CHANGE)

    @model_validator(mode="after")
    def check_not_zero(self) -> Self:
        if self.change == 0:
            raise ValueError("The change cannot be zero")
        return self
