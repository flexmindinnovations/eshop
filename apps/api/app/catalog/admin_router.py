"""Admin endpoints for products and stock. app/admin.py adds the /admin prefix and staff check.

Staff can read everything and adjust stock. Only an admin can change products and prices.
"""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.dependencies import require_admin
from app.catalog import admin_service
from app.catalog.admin_schemas import (
    AdminCategory,
    AdminProduct,
    AdminProductList,
    AdminProductQuery,
    InventoryList,
    InventoryQuery,
    InventoryRow,
    ProductInput,
    StockAdjustment,
    VariantInput,
)
from app.core.database import get_session

router = APIRouter()

SessionDependency = Annotated[AsyncSession, Depends(get_session)]

NOT_FOUND = {status.HTTP_404_NOT_FOUND: {"description": "Not found"}}
CONFLICT = {status.HTTP_409_CONFLICT: {"description": "The change does not fit the current data"}}


@router.get("/categories", operation_id="adminListCategories")
async def list_categories(session: SessionDependency) -> list[AdminCategory]:
    return await admin_service.list_categories(session)


@router.get("/products", operation_id="adminListProducts")
async def list_products(
    query: Annotated[AdminProductQuery, Query()], session: SessionDependency
) -> AdminProductList:
    """Products in every status, most recently changed first."""
    return await admin_service.list_products(session, query)


@router.get("/products/{product_id}", operation_id="adminGetProduct", responses=NOT_FOUND)
async def get_product(product_id: uuid.UUID, session: SessionDependency) -> AdminProduct:
    return await admin_service.get_product(session, product_id)


@router.post(
    "/products",
    operation_id="adminCreateProduct",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
    responses=CONFLICT,
)
async def create_product(data: ProductInput, session: SessionDependency) -> AdminProduct:
    return await admin_service.create_product(session, data)


@router.put(
    "/products/{product_id}",
    operation_id="adminUpdateProduct",
    dependencies=[Depends(require_admin)],
    responses=NOT_FOUND | CONFLICT,
)
async def update_product(
    product_id: uuid.UUID, data: ProductInput, session: SessionDependency
) -> AdminProduct:
    """To take a product off sale, set its status to ARCHIVED. Products are never deleted."""
    return await admin_service.update_product(session, product_id, data)


@router.post(
    "/products/{product_id}/variants",
    operation_id="adminCreateVariant",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
    responses=NOT_FOUND | CONFLICT,
)
async def create_variant(
    product_id: uuid.UUID, data: VariantInput, session: SessionDependency
) -> AdminProduct:
    """Add a variant with no stock, and return its product."""
    return await admin_service.create_variant(session, product_id, data)


@router.put(
    "/variants/{variant_id}",
    operation_id="adminUpdateVariant",
    dependencies=[Depends(require_admin)],
    responses=NOT_FOUND | CONFLICT,
)
async def update_variant(
    variant_id: uuid.UUID, data: VariantInput, session: SessionDependency
) -> AdminProduct:
    """Change a variant, and return its product."""
    return await admin_service.update_variant(session, variant_id, data)


@router.get("/inventory", operation_id="adminListInventory")
async def list_inventory(
    query: Annotated[InventoryQuery, Query()], session: SessionDependency
) -> InventoryList:
    return await admin_service.list_inventory(session, query)


@router.post(
    "/inventory/{variant_id}/adjustments",
    operation_id="adminAdjustStock",
    responses=NOT_FOUND | CONFLICT,
)
async def adjust_stock(
    variant_id: uuid.UUID, data: StockAdjustment, session: SessionDependency
) -> InventoryRow:
    return await admin_service.adjust_stock(session, variant_id, data.change)
