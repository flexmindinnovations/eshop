"""Background worker. Run it next to the API: uv run python -m app.outbox.worker

It handles outbox events and cancels unpaid orders. You can run several at once, and stop one
at any time: an unfinished event is rolled back and picked up again.
"""

import asyncio
import logging
import time
from datetime import UTC, datetime, timedelta

import httpx2
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.catalog.search_index import SearchClient
from app.core.config import settings
from app.core.database import SessionFactory, engine
from app.notifications.mailer import Mailer
from app.orders.expiry import expire_unpaid_orders
from app.outbox.handlers import HANDLERS, WorkerServices
from app.outbox.models import OutboxEvent, OutboxStatus
from app.payments.razorpay_client import RazorpayClient

logger = logging.getLogger(__name__)

POLL_SECONDS = 1
EXPIRY_CHECK_SECONDS = 60
# With the delays below, an event is retried for about three hours before it is FAILED.
MAX_ATTEMPTS = 10
FIRST_RETRY_SECONDS = 30
LONGEST_RETRY_SECONDS = 3600


def retry_delay(attempts: int) -> timedelta:
    """30 seconds after the first failure, then twice as long each time, up to an hour."""
    seconds = FIRST_RETRY_SECONDS * 2 ** (attempts - 1)
    return timedelta(seconds=min(seconds, LONGEST_RETRY_SECONDS))


async def run_handler(session: AsyncSession, services: WorkerServices, event: OutboxEvent) -> None:
    handler = HANDLERS.get(event.event_type)
    if handler is None:
        raise LookupError(f"No handler for event type {event.event_type}")
    # A savepoint: if the handler fails, its database changes are undone but ours are kept.
    async with session.begin_nested():
        await handler(session, services, event)


async def process_next_event(
    session_factory: async_sessionmaker[AsyncSession], services: WorkerServices
) -> bool:
    """Handle the oldest event that is due. Returns False when there is none."""
    async with session_factory() as session:
        # The lock lasts until the commit. SKIP LOCKED makes other workers take other events.
        event = await session.scalar(
            select(OutboxEvent)
            .where(
                OutboxEvent.status == OutboxStatus.PENDING,
                OutboxEvent.available_at <= func.now(),
            )
            .order_by(OutboxEvent.available_at)
            .limit(1)
            .with_for_update(skip_locked=True)
        )
        if event is None:
            return False

        event.attempts += 1
        try:
            await run_handler(session, services, event)
        except Exception as error:
            event.last_error = repr(error)[:2000]
            if event.attempts >= MAX_ATTEMPTS:
                event.status = OutboxStatus.FAILED
                logger.exception("Gave up on event %s (%s)", event.id, event.event_type)
            else:
                event.available_at = datetime.now(UTC) + retry_delay(event.attempts)
                logger.warning(
                    "Event %s (%s) failed, attempt %s: %r",
                    event.id,
                    event.event_type,
                    event.attempts,
                    error,
                )
        else:
            event.status = OutboxStatus.PROCESSED
            event.processed_at = datetime.now(UTC)
            event.last_error = None
            logger.info("Handled event %s (%s)", event.id, event.event_type)

        await session.commit()
        return True


async def run_forever(
    session_factory: async_sessionmaker[AsyncSession], services: WorkerServices
) -> None:
    next_expiry_check = time.monotonic()
    while True:
        try:
            if time.monotonic() >= next_expiry_check:
                next_expiry_check = time.monotonic() + EXPIRY_CHECK_SECONDS
                await expire_unpaid_orders(session_factory, services.razorpay)
            found_event = await process_next_event(session_factory, services)
        except Exception:
            # For example, the database is restarting. Keep the worker alive and try again.
            logger.exception("The worker hit an error and will try again")
            found_event = False

        if not found_event:
            await asyncio.sleep(POLL_SECONDS)


async def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    # The HTTP client logs every request at INFO, which hides our own messages.
    logging.getLogger("httpx2").setLevel(logging.WARNING)
    async with httpx2.AsyncClient() as http:
        services = WorkerServices(
            mailer=Mailer(),
            razorpay=RazorpayClient(http, settings.razorpay_key_id, settings.razorpay_key_secret),
            search=SearchClient(http, settings.meili_url, settings.meili_master_key),
        )
        logger.info("Worker started")
        try:
            await run_forever(SessionFactory, services)
        finally:
            await engine.dispose()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
