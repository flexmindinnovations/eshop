"""What signed-in shoppers can see and change about their own account."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import selectinload

from app.auth import service as auth_service
from app.auth.dependencies import SessionDependency, require_customer
from app.auth.models import AuthSession
from app.auth.rate_limit import RateLimiter, get_rate_limiter, limit_key
from app.auth.schemas import AccountUser, ChangePasswordRequest
from app.checkout.schemas import DeliveryDetails
from app.orders.models import Order, OrderStatus
from app.payments.models import Payment
from app.users.schemas import (
    AccountOrder,
    AccountOrderItem,
    AccountOrderList,
    AccountOrderQuery,
    ProfileInput,
)

HOUR = 60 * 60

router = APIRouter(
    prefix="/account",
    tags=["account"],
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Not signed in"}},
)

Customer = Annotated[AuthSession, Depends(require_customer)]
LimiterDependency = Annotated[RateLimiter, Depends(get_rate_limiter)]


@router.get("", operation_id="getAccount")
async def get_account(customer: Customer) -> AccountUser:
    return AccountUser.from_user(customer.user)


@router.put("/profile", operation_id="updateProfile")
async def update_profile(
    body: ProfileInput, customer: Customer, session: SessionDependency
) -> AccountUser:
    customer.user.full_name = body.full_name
    customer.user.phone = body.phone
    await session.commit()
    return AccountUser.from_user(customer.user)


@router.post(
    "/password",
    operation_id="changePassword",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={status.HTTP_409_CONFLICT: {"description": "The current password is wrong"}},
)
async def change_password(
    body: ChangePasswordRequest,
    customer: Customer,
    session: SessionDependency,
    limiter: LimiterDependency,
) -> None:
    """Change the password. Signs out every other browser."""
    await limiter.count_attempt(limit_key("change-password", str(customer.user_id)), 10, HOUR)
    await auth_service.change_password(session, customer, body.current_password, body.new_password)


@router.post(
    "/email/verification",
    operation_id="resendVerificationEmail",
    status_code=status.HTTP_202_ACCEPTED,
)
async def resend_verification_email(
    customer: Customer, session: SessionDependency, limiter: LimiterDependency
) -> None:
    """Send the link that confirms the email address again."""
    await limiter.count_attempt(limit_key("verification", str(customer.user_id)), 5, HOUR)
    if customer.user.email_verified_at is None:
        auth_service.request_email_verification(session, customer.user)
        await session.commit()


@router.get("/orders", operation_id="listAccountOrders")
async def list_account_orders(
    query: Annotated[AccountOrderQuery, Query()], customer: Customer, session: SessionDependency
) -> AccountOrderList:
    """The shopper's own orders, newest first.

    Leaves out checkouts that were cancelled before anything was paid.
    """
    was_paid = (
        select(Payment.id)
        .where(Payment.order_id == Order.id, Payment.captured_at.is_not(None))
        .exists()
    )
    is_mine = and_(
        Order.user_id == customer.user_id, or_(Order.status != OrderStatus.CANCELLED, was_paid)
    )
    total = await session.scalar(select(func.count()).select_from(Order).where(is_mine))
    orders = await session.scalars(
        select(Order)
        .where(is_mine)
        .order_by(Order.created_at.desc(), Order.id)
        .limit(query.page_size)
        .offset((query.page - 1) * query.page_size)
        .options(selectinload(Order.items))
    )
    items = [
        AccountOrder(
            id=order.id,
            order_number=order.order_number,
            status=order.status,
            total_paise=order.total_paise,
            created_at=order.created_at,
            items=[
                AccountOrderItem(
                    id=item.id,
                    product_name=item.product_name,
                    variant_name=item.variant_name,
                    quantity=item.quantity,
                    line_total_paise=item.line_total_paise,
                )
                for item in order.items
            ],
        )
        for order in orders
    ]
    return AccountOrderList(
        items=items, total=total or 0, page=query.page, page_size=query.page_size
    )


@router.get("/delivery-details", operation_id="getLastDeliveryDetails")
async def get_last_delivery_details(
    customer: Customer, session: SessionDependency
) -> DeliveryDetails | None:
    """The phone and address of the shopper's newest order, to fill in the next checkout."""
    order = await session.scalar(
        select(Order)
        .where(Order.user_id == customer.user_id)
        .order_by(Order.created_at.desc(), Order.id)
        .limit(1)
    )
    if order is None:
        return None
    return DeliveryDetails.model_validate(
        {"phone": order.customer_phone, "shipping_address": order.shipping_address}
    )
