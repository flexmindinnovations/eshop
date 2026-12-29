"""Admin endpoints for orders. app/admin.py adds the /admin prefix and the staff check."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.dependencies import require_admin
from app.core.database import get_session
from app.orders import admin_service
from app.orders.admin_schemas import AdminOrder, AdminOrderList, AdminOrderQuery

router = APIRouter(prefix="/orders")

SessionDependency = Annotated[AsyncSession, Depends(get_session)]

NOT_FOUND = {status.HTTP_404_NOT_FOUND: {"description": "Not found"}}
WRONG_STATUS = {status.HTTP_409_CONFLICT: {"description": "The order is not in the right status"}}


@router.get("", operation_id="adminListOrders")
async def list_orders(
    query: Annotated[AdminOrderQuery, Query()], session: SessionDependency
) -> AdminOrderList:
    """Orders, newest first."""
    return await admin_service.list_orders(session, query)


@router.get("/{order_id}", operation_id="adminGetOrder", responses=NOT_FOUND)
async def get_order(order_id: uuid.UUID, session: SessionDependency) -> AdminOrder:
    return await admin_service.get_order(session, order_id)


@router.post("/{order_id}/ship", operation_id="adminShipOrder", responses=NOT_FOUND | WRONG_STATUS)
async def ship_order(order_id: uuid.UUID, session: SessionDependency) -> AdminOrder:
    """Mark a paid order as shipped, and take its units out of stock."""
    return await admin_service.ship_order(session, order_id)


@router.post(
    "/{order_id}/deliver", operation_id="adminDeliverOrder", responses=NOT_FOUND | WRONG_STATUS
)
async def deliver_order(order_id: uuid.UUID, session: SessionDependency) -> AdminOrder:
    """Mark a shipped order as delivered."""
    return await admin_service.deliver_order(session, order_id)


@router.post(
    "/{order_id}/cancel",
    operation_id="adminCancelOrder",
    dependencies=[Depends(require_admin)],
    responses=NOT_FOUND | WRONG_STATUS,
)
async def cancel_order(order_id: uuid.UUID, session: SessionDependency) -> AdminOrder:
    """Cancel an order that has not shipped. A paid order is refunded in full."""
    return await admin_service.cancel_order(session, order_id)
