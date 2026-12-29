import logging
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from pydantic import BaseModel, ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_session
from app.payments import service
from app.payments.razorpay_client import RazorpayPayment

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/payments", tags=["payments"])


class WebhookEvent(BaseModel):
    event: str
    payload: dict[str, Any]


def read_payment(event: WebhookEvent) -> RazorpayPayment:
    try:
        return RazorpayPayment.model_validate(event.payload["payment"]["entity"])
    except (KeyError, TypeError, ValidationError) as error:
        logger.error("Razorpay event %s has no readable payment: %r", event.event, error)
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Unreadable payment") from error


@router.post(
    "/razorpay/webhook",
    operation_id="receiveRazorpayWebhook",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={
        status.HTTP_400_BAD_REQUEST: {"description": "Wrong signature or unreadable body"},
        status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "No webhook secret is configured"},
    },
)
async def receive_razorpay_webhook(
    request: Request,
    session: Annotated[AsyncSession, Depends(get_session)],
    x_razorpay_signature: Annotated[str, Header()] = "",
) -> None:
    """Called by Razorpay, not by our frontends.

    It must answer within 5 seconds, so it only updates the database. Emails and refunds go
    through the outbox. Razorpay repeats every request that does not get a 2xx answer.
    """
    if settings.razorpay_webhook_secret is None:
        logger.error("Refused a Razorpay webhook, because RAZORPAY_WEBHOOK_SECRET is not set")
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Webhooks are not configured")

    # The signature covers the exact bytes, so check it before parsing anything.
    body = await request.body()
    secret = settings.razorpay_webhook_secret.get_secret_value()
    if not service.is_valid_signature(body, x_razorpay_signature, secret):
        logger.warning("Refused a Razorpay webhook with a wrong signature")
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Wrong signature")

    try:
        event = WebhookEvent.model_validate_json(body)
    except ValidationError as error:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Unreadable event") from error

    if event.event in ("payment.captured", "order.paid"):
        await service.record_captured(session, read_payment(event))
    elif event.event == "payment.authorized":
        await service.record_authorized(session, read_payment(event))
    elif event.event == "payment.failed":
        await service.record_failed(session, read_payment(event))
    elif event.event == "refund.processed":
        await service.record_refunded(session, read_payment(event))
    elif event.event == "refund.failed":
        logger.error("Razorpay could not refund payment %s", read_payment(event).id)
    else:
        logger.info("Ignored Razorpay event %s", event.event)

    await session.commit()
