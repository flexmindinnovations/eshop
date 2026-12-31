import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.catalog import service
from app.catalog.schemas import (
    CartVariant,
    CategorySummary,
    ProductCard,
    ProductDetail,
    ProductListQuery,
    ProductListResponse,
)
from app.core.database import get_session

router = APIRouter(prefix="/catalog", tags=["catalog"])

SessionDependency = Annotated[AsyncSession, Depends(get_session)]


@router.get("/categories", operation_id="listCategories")
async def list_categories(session: SessionDependency) -> list[CategorySummary]:
    """All active categories, in display order."""
    return await service.list_categories(session)


@router.get("/products", operation_id="listProducts")
async def list_products(
    query: Annotated[ProductListQuery, Query()], session: SessionDependency
) -> ProductListResponse:
    """One page of products, with the filters that can narrow it further."""
    return await service.list_products(session, query)


@router.get("/product-cards", operation_id="listProductCards")
async def list_product_cards(
    query: Annotated[ProductListQuery, Query()], session: SessionDependency
) -> list[ProductCard]:
    """The same products as /products, without the total and the filters.

    Much quicker, because counting the filters takes most of the time. For rows of products,
    saved products and search suggestions.
    """
    return await service.list_product_cards(session, query)


@router.get(
    "/products/{slug}",
    operation_id="getProduct",
    responses={status.HTTP_404_NOT_FOUND: {"description": "No product on sale has this slug"}},
)
async def get_product(
    slug: Annotated[str, Path(max_length=220, pattern=r"^[a-z0-9-]+$")],
    session: SessionDependency,
) -> ProductDetail:
    product = await service.find_product(session, slug)
    if product is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
    return product


@router.get("/variants", operation_id="listCartVariants")
async def list_cart_variants(
    id: Annotated[list[uuid.UUID], Query(min_length=1, max_length=50)],
    session: SessionDependency,
) -> list[CartVariant]:
    """Current price and stock for cart lines. Variants no longer on sale are left out."""
    return await service.find_cart_variants(session, id)
