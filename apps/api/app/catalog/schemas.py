import uuid
from enum import StrEnum
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints

from app.catalog.models import MediaKind

# The most units of one variant a shopper can order. Stock above this is not revealed.
MAX_QUANTITY_PER_LINE = 10

# PostgreSQL rejects the NUL character in text, so refuse it here with a clear 422.
QueryText = Annotated[str, StringConstraints(min_length=1, max_length=200, pattern=r"^[^\x00]+$")]
# An option name and value joined by a colon, for example "Colour:Navy".
OptionFilter = Annotated[
    str, StringConstraints(max_length=200, pattern=r"^[^\x00:]+:[^\x00]+$", strip_whitespace=True)
]
PricePaise = Annotated[int, Field(ge=0, le=10_000_000_000)]


class ProductSort(StrEnum):
    NEWEST = "newest"
    PRICE_ASC = "price_asc"
    PRICE_DESC = "price_desc"
    NAME = "name"


class ProductListQuery(BaseModel):
    """Query string of the product list. Values of one filter are alternatives (OR).

    Different filters must all match (AND), and they must match on the same variant.
    """

    q: QueryText | None = None
    # A category slug. Products in its subcategories are included.
    category: QueryText | None = None
    brand: list[QueryText] = Field(default=[], max_length=50)
    option: list[OptionFilter] = Field(default=[], max_length=50)
    min_price_paise: PricePaise | None = None
    max_price_paise: PricePaise | None = None
    in_stock: bool = False
    # Only products with a variant sold below its earlier price.
    on_sale: bool = False
    # Look up these products, for example a shopper's saved items.
    slug: list[QueryText] = Field(default=[], max_length=50)
    sort: ProductSort = ProductSort.NEWEST
    page: int = Field(default=1, ge=1, le=10_000)
    page_size: int = Field(default=12, ge=1, le=48)


class CategorySummary(BaseModel):
    slug: str
    name: str
    description: str
    # Null for a top-level category.
    parent_slug: str | None


class ProductMediaItem(BaseModel):
    id: uuid.UUID
    kind: MediaKind
    # Empty when nobody has described it yet.
    alt_text: str
    url: str
    # A small still picture. Null for a video without a poster.
    thumbnail_url: str | None


class ProductCard(BaseModel):
    slug: str
    name: str
    brand: str
    category_slug: str
    # The cheapest variant that matches the filters.
    price_paise: int
    compare_at_price_paise: int | None
    # True when other matching variants cost more, so the price reads "From ...".
    has_price_range: bool
    in_stock: bool
    # Every colour the product comes in. Those that match the filters are first.
    colours: list[str]
    # A small photo. Null when the product has none.
    image_url: str | None


class FacetValue(BaseModel):
    value: str
    # Products left if a shopper picks this value and keeps the other filters. Can be 0.
    count: int


class CategoryFacet(BaseModel):
    slug: str
    name: str
    parent_slug: str | None
    count: int


class OptionFacet(BaseModel):
    name: str
    values: list[FacetValue]


class PriceRange(BaseModel):
    min_paise: int
    max_paise: int


class ProductFacets(BaseModel):
    categories: list[CategoryFacet]
    brands: list[FacetValue]
    options: list[OptionFacet]
    # Of everything in the search and category. Null when there is nothing.
    price: PriceRange | None
    in_stock_count: int
    on_sale_count: int


class ProductListResponse(BaseModel):
    items: list[ProductCard]
    total: int
    page: int
    page_size: int
    facets: ProductFacets


class VariantDetail(BaseModel):
    id: uuid.UUID
    sku: str
    options: dict[str, str]
    price_paise: int
    compare_at_price_paise: int | None
    # Units a shopper can order now, from 0 to 10.
    available_quantity: int


class ProductDetail(BaseModel):
    slug: str
    name: str
    brand: str
    description: str
    category_slug: str
    category_name: str
    # In display order.
    media: list[ProductMediaItem]
    variants: list[VariantDetail]


class CartVariant(VariantDetail):
    """A variant with enough about its product to show a cart line."""

    product_slug: str
    product_name: str
    brand: str
    category_slug: str
    # A small photo of the product. Null when it has none.
    image_url: str | None
