import logging
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.dependencies import find_customer
from app.checkout import service
from app.checkout.schemas import (
    CheckoutCancellation,
    CheckoutProblem,
    CheckoutProblemResponse,
    CheckoutRequest,
    CheckoutResponse,
    OrderPaymentStatus,
)
from app.core.database import get_session
from app.orders.models import Order
from app.payments.razorpay_client import RazorpayClient, RazorpayError, get_razorpay_client
from app.users.models import User

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/checkout", tags=["checkout"])

SessionDependency = Annotated[AsyncSession, Depends(get_session)]
# A new random value for each checkout. Send the same one again when repeating a request.
IdempotencyKey = Annotated[str, Header(min_length=16, max_length=128, pattern=r"^[A-Za-z0-9_-]+$")]


@router.post(
    "",
    operation_id="startCheckout",
    responses={
        status.HTTP_409_CONFLICT: {"model": CheckoutProblemResponse},
        status.HTTP_502_BAD_GATEWAY: {
            "description": "Razorpay did not answer. Repeat with the same Idempotency-Key"
        },
        status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "Razorpay keys are not configured"},
    },
)
async def start_checkout(
    body: CheckoutRequest,
    idempotency_key: IdempotencyKey,
    session: SessionDependency,
    razorpay: Annotated[RazorpayClient, Depends(get_razorpay_client)],
    customer: Annotated[User | None, Depends(find_customer)],
) -> CheckoutResponse:
    """Create an unpaid order, reserve its stock, and create the matching Razorpay order.

    Guests can check out too. With an access token, the order appears in that person's account.
    """
    # Check this first, so that no stock is held for an order nobody can pay.
    if not razorpay.is_configured:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Payments are not configured")

    try:
        user_id = None if customer is None else customer.id
        return await service.start_checkout(session, razorpay, idempotency_key, body, user_id)
    except service.CheckoutError as error:
        problem = CheckoutProblem(
            code=error.code, message=error.message, variant_ids=error.variant_ids
        )
        raise HTTPException(status.HTTP_409_CONFLICT, problem.model_dump(mode="json")) from error
    except RazorpayError as error:
        logger.error("Could not create a Razorpay order: %s", error)
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY, "The payment provider did not answer. Try again"
        ) from error


@router.post(
    "/cancel",
    operation_id="cancelCheckout",
    responses={
        status.HTTP_502_BAD_GATEWAY: {"description": "Razorpay did not answer. Nothing changed"}
    },
)
async def cancel_checkout(
    idempotency_key: IdempotencyKey,
    session: SessionDependency,
    razorpay: Annotated[RazorpayClient, Depends(get_razorpay_client)],
) -> CheckoutCancellation | None:
    """Release the stock of a checkout that the shopper left without paying.

    Only the browser that started the checkout knows its key. The answer is null when the key
    made no order, and safe to repeat.
    """
    try:
        return await service.cancel_checkout(session, razorpay, idempotency_key)
    except RazorpayError as error:
        logger.error("Could not check the payments of a checkout: %s", error)
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY, "The payment provider did not answer. Try again"
        ) from error


@router.get(
    "/orders/{order_id}",
    operation_id="getOrderPaymentStatus",
    responses={status.HTTP_404_NOT_FOUND: {"description": "No order has this id"}},
)
async def get_order_payment_status(
    order_id: uuid.UUID, session: SessionDependency
) -> OrderPaymentStatus:
    """Poll this after Razorpay Checkout closes, until the webhook has marked the order as PAID.

    Guests can check out, so there is no login here. The order id is random and cannot be
    guessed, and the answer holds no personal details.
    """
    order = await session.get(Order, order_id)
    if order is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Order not found")
    return OrderPaymentStatus(
        order_number=order.order_number,
        status=order.status,
        total_paise=order.total_paise,
        currency=order.currency,
    )
