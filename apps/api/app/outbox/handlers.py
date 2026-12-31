"""What the worker does for each event type.

An event can be delivered more than once, for example when the worker stops after sending an
email but before saving that it did. Refunds and indexing are safe to repeat. A repeated email
is a small nuisance that we accept.
"""

import uuid
from collections.abc import Awaitable, Callable
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.auth.models import AccountTokenPurpose
from app.auth.service import create_account_token
from app.catalog.search_index import SearchClient, index_product
from app.core.storage import storage
from app.notifications.account_emails import (
    password_changed_email,
    reset_password_email,
    verify_email_email,
)
from app.notifications.mailer import Mailer
from app.notifications.order_emails import (
    order_delivered_email,
    order_paid_email,
    order_shipped_email,
)
from app.orders.models import Order
from app.outbox.models import OutboxEvent
from app.payments.razorpay_client import RazorpayClient
from app.payments.service import refund_in_full
from app.users.models import User


@dataclass
class WorkerServices:
    """The outside systems that handlers use."""

    mailer: Mailer
    razorpay: RazorpayClient
    search: SearchClient


Handler = Callable[[AsyncSession, WorkerServices, OutboxEvent], Awaitable[None]]


async def load_order(session: AsyncSession, order_id: uuid.UUID) -> Order:
    result = await session.scalars(
        select(Order).where(Order.id == order_id).options(selectinload(Order.items))
    )
    return result.one()


async def on_order_paid(
    session: AsyncSession, services: WorkerServices, event: OutboxEvent
) -> None:
    order = await load_order(session, event.aggregate_id)
    subject, text = order_paid_email(order)
    await services.mailer.send(order.customer_email, subject, text)


async def on_order_shipped(
    session: AsyncSession, services: WorkerServices, event: OutboxEvent
) -> None:
    order = await load_order(session, event.aggregate_id)
    subject, text = order_shipped_email(order)
    await services.mailer.send(order.customer_email, subject, text)


async def on_order_delivered(
    session: AsyncSession, services: WorkerServices, event: OutboxEvent
) -> None:
    order = await load_order(session, event.aggregate_id)
    subject, text = order_delivered_email(order)
    await services.mailer.send(order.customer_email, subject, text)


async def on_refund_requested(
    session: AsyncSession, services: WorkerServices, event: OutboxEvent
) -> None:
    await refund_in_full(session, services.razorpay, event.aggregate_id)


async def on_product_changed(
    session: AsyncSession, services: WorkerServices, event: OutboxEvent
) -> None:
    await index_product(session, services.search, event.aggregate_id)


async def on_media_deleted(
    session: AsyncSession, services: WorkerServices, event: OutboxEvent
) -> None:
    for key in event.payload["keys"]:
        await storage.delete(key)


async def on_email_verification_requested(
    session: AsyncSession, services: WorkerServices, event: OutboxEvent
) -> None:
    # The token is created here, so that the outbox never holds one that works.
    user = await session.get_one(User, event.aggregate_id)
    if user.email_verified_at is not None:
        return
    token = await create_account_token(session, user, AccountTokenPurpose.VERIFY_EMAIL)
    subject, text = verify_email_email(user, token)
    await services.mailer.send(user.email, subject, text)


async def on_password_reset_requested(
    session: AsyncSession, services: WorkerServices, event: OutboxEvent
) -> None:
    user = await session.get_one(User, event.aggregate_id)
    token = await create_account_token(session, user, AccountTokenPurpose.RESET_PASSWORD)
    subject, text = reset_password_email(user, token)
    await services.mailer.send(user.email, subject, text)


async def on_password_changed(
    session: AsyncSession, services: WorkerServices, event: OutboxEvent
) -> None:
    user = await session.get_one(User, event.aggregate_id)
    subject, text = password_changed_email(user)
    await services.mailer.send(user.email, subject, text)


HANDLERS: dict[str, Handler] = {
    "order.paid": on_order_paid,
    "order.shipped": on_order_shipped,
    "order.delivered": on_order_delivered,
    "payment.refund_requested": on_refund_requested,
    "product.changed": on_product_changed,
    "media.deleted": on_media_deleted,
    "user.email_verification_requested": on_email_verification_requested,
    "user.password_reset_requested": on_password_reset_requested,
    "user.password_changed": on_password_changed,
}
