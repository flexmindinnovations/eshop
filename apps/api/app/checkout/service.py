"""Checkout in three steps.

1. In one transaction, save the order and reserve its stock.
2. Create the Razorpay order. No transaction is open, so a slow answer blocks nobody.
3. Save the Razorpay order id.

The client sends an idempotency key. A repeated request finds the saved order and continues
where the first one stopped, so it never creates a second order or a second payment.
"""

import uuid

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.catalog.inventory import reserve_stock
from app.catalog.models import Product, ProductVariant
from app.catalog.service import visible_to_shoppers
from app.checkout.schemas import (
    CheckoutCancellation,
    CheckoutProblemCode,
    CheckoutRequest,
    CheckoutResponse,
)
from app.delivery.service import estimate_delivery
from app.orders.expiry import money_has_arrived, order_expires_at
from app.orders.models import Order, OrderItem, OrderStatus
from app.orders.service import cancel_unpaid_order, lock_order
from app.payments.models import Payment
from app.payments.razorpay_client import RazorpayClient, RazorpayError


class CheckoutError(Exception):
    """Checkout cannot go on, for a reason the shopper can act on."""

    def __init__(
        self,
        code: CheckoutProblemCode,
        message: str,
        variant_ids: list[uuid.UUID] | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.variant_ids = variant_ids or []


async def find_order_by_key(session: AsyncSession, idempotency_key: str) -> Order | None:
    return await session.scalar(
        select(Order)
        .where(Order.idempotency_key == idempotency_key)
        .options(selectinload(Order.items))
    )


def is_same_request(order: Order, request: CheckoutRequest) -> bool:
    ordered = {item.variant_id: item.quantity for item in order.items}
    requested = {item.variant_id: item.quantity for item in request.items}
    return (
        ordered == requested
        and order.customer_email == request.email
        and order.customer_phone == request.phone
        and order.shipping_address == request.shipping_address.model_dump()
        and order.total_paise == request.expected_total_paise
    )


async def load_variants(
    session: AsyncSession, request: CheckoutRequest
) -> dict[uuid.UUID, ProductVariant]:
    variant_ids = [item.variant_id for item in request.items]
    variants = await session.scalars(
        select(ProductVariant)
        .join(ProductVariant.product)
        .join(Product.category)
        .where(ProductVariant.id.in_(variant_ids), *visible_to_shoppers())
        .options(selectinload(ProductVariant.product))
    )
    variants_by_id = {variant.id: variant for variant in variants}

    missing = [variant_id for variant_id in variant_ids if variant_id not in variants_by_id]
    if missing:
        raise CheckoutError(
            CheckoutProblemCode.NOT_ON_SALE, "Some items are no longer on sale", missing
        )
    return variants_by_id


def build_order(
    idempotency_key: str,
    request: CheckoutRequest,
    variants: dict[uuid.UUID, ProductVariant],
    user_id: uuid.UUID | None,
    shipping_paise: int,
) -> Order:
    items = []
    for requested in request.items:
        variant = variants[requested.variant_id]
        items.append(
            OrderItem(
                variant_id=variant.id,
                product_name=variant.product.name,
                variant_name=variant.name,
                sku=variant.sku,
                unit_price_paise=variant.price_paise,
                quantity=requested.quantity,
                line_total_paise=variant.price_paise * requested.quantity,
            )
        )

    subtotal_paise = sum(item.line_total_paise for item in items)
    return Order(
        user_id=user_id,
        idempotency_key=idempotency_key,
        customer_email=request.email,
        customer_phone=request.phone,
        shipping_address=request.shipping_address.model_dump(),
        subtotal_paise=subtotal_paise,
        shipping_paise=shipping_paise,
        # tax_paise stays 0 until products have a GST rate. The total already includes GST.
        total_paise=subtotal_paise + shipping_paise,
        items=items,
    )


async def reserve_order_stock(session: AsyncSession, order: Order) -> None:
    sold_out = []
    for item in sorted(order.items, key=lambda item: item.variant_id):
        if not await reserve_stock(session, item.variant_id, item.quantity):
            sold_out.append(item.variant_id)
    if sold_out:
        # The caller does not commit, so nothing stays reserved.
        raise CheckoutError(
            CheckoutProblemCode.OUT_OF_STOCK, "Some items do not have enough stock", sold_out
        )


async def place_order(
    session: AsyncSession,
    idempotency_key: str,
    request: CheckoutRequest,
    user_id: uuid.UUID | None,
) -> Order:
    """Step 1: save the order with its stock reserved, or return the one this key made before."""
    order = await find_order_by_key(session, idempotency_key)

    if order is None:
        delivery = estimate_delivery(request.shipping_address.pincode)
        if delivery.shipping_paise is None:
            raise CheckoutError(
                CheckoutProblemCode.NOT_DELIVERABLE, "We do not deliver to this pincode"
            )
        variants = await load_variants(session, request)
        order = build_order(idempotency_key, request, variants, user_id, delivery.shipping_paise)
        if order.total_paise != request.expected_total_paise:
            raise CheckoutError(
                CheckoutProblemCode.TOTAL_CHANGED, "Prices changed. Review the cart and try again"
            )

        session.add(order)
        try:
            # Insert the order before touching stock. A second request with the same key waits
            # here until the first one commits, and then fails on the unique key.
            await session.flush()
        except IntegrityError as error:
            await session.rollback()
            order = await find_order_by_key(session, idempotency_key)
            if order is None:
                raise error
        else:
            await reserve_order_stock(session, order)
            session.add(
                Payment(
                    order_id=order.id,
                    idempotency_key=idempotency_key,
                    amount_paise=order.total_paise,
                    currency=order.currency,
                )
            )
            await session.commit()
            return order

    if not is_same_request(order, request):
        raise CheckoutError(
            CheckoutProblemCode.IDEMPOTENCY_KEY_REUSED,
            "This idempotency key belongs to a different checkout",
        )
    return order


async def save_razorpay_order_id(
    session: AsyncSession, order_id: uuid.UUID, razorpay_order_id: str
) -> tuple[Order, Payment]:
    """Step 3. If a parallel request was faster, its Razorpay order wins and is returned."""
    order = await lock_order(session, order_id)
    payment = await session.scalar(
        select(Payment)
        .where(Payment.order_id == order_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if order is None or payment is None:
        raise LookupError(f"Order {order_id} or its payment does not exist")
    if payment.razorpay_order_id is None:
        payment.razorpay_order_id = razorpay_order_id
    await session.commit()
    return order, payment


async def start_checkout(
    session: AsyncSession,
    razorpay: RazorpayClient,
    idempotency_key: str,
    request: CheckoutRequest,
    user_id: uuid.UUID | None = None,
) -> CheckoutResponse:
    order = await place_order(session, idempotency_key, request, user_id)
    payment = await session.scalar(select(Payment).where(Payment.order_id == order.id))
    if payment is None:
        raise LookupError(f"Order {order.id} has no payment")
    # End the read transaction, so none is open while waiting for Razorpay.
    await session.commit()

    if payment.razorpay_order_id is None and order.status == OrderStatus.PENDING_PAYMENT:
        # The order id is unique across databases. Order numbers restart in a new database.
        razorpay_order = await razorpay.create_order(
            payment.amount_paise, payment.currency, receipt=str(order.id)
        )
        if razorpay_order.amount != payment.amount_paise:
            raise RazorpayError(f"Razorpay order {razorpay_order.id} has the wrong amount")
        order, payment = await save_razorpay_order_id(session, order.id, razorpay_order.id)

    if (
        order.status in (OrderStatus.CANCELLED, OrderStatus.REFUNDED)
        or payment.razorpay_order_id is None
    ):
        raise CheckoutError(
            CheckoutProblemCode.CHECKOUT_EXPIRED, "This checkout has ended. Start a new one"
        )

    return CheckoutResponse(
        order_id=order.id,
        order_number=order.order_number,
        status=order.status,
        razorpay_key_id=razorpay.key_id,
        razorpay_order_id=payment.razorpay_order_id,
        amount_paise=payment.amount_paise,
        currency=payment.currency,
        expires_at=order_expires_at(order),
    )


async def cancel_checkout(
    session: AsyncSession, razorpay: RazorpayClient, idempotency_key: str
) -> CheckoutCancellation | None:
    """Cancel the unpaid order of an abandoned checkout, so that its stock is free at once.

    Returns None when the key made no order. An order that has money on the way is not
    cancelled, and keeps the status that is returned.
    """
    order = await find_order_by_key(session, idempotency_key)
    if order is None:
        return None
    razorpay_order_id = await session.scalar(
        select(Payment.razorpay_order_id).where(Payment.order_id == order.id)
    )
    # End the read transaction, so none is open while waiting for Razorpay.
    await session.commit()

    if order.status == OrderStatus.PENDING_PAYMENT and (
        razorpay_order_id is None or not await money_has_arrived(razorpay, razorpay_order_id)
    ):
        order = await lock_order(session, order.id)
        if order is None:
            return None
        # The webhook may have marked the order as paid in the meantime.
        if order.status == OrderStatus.PENDING_PAYMENT:
            await cancel_unpaid_order(session, order)
        await session.commit()

    return CheckoutCancellation(order_id=order.id, status=order.status)
