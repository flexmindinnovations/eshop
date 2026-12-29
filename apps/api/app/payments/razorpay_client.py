"""The few Razorpay API calls we need. Reference: https://razorpay.com/docs/api/"""

from collections.abc import AsyncIterator
from typing import Any

import httpx2
from pydantic import BaseModel, SecretStr, ValidationError

from app.core.config import settings

API_URL = "https://api.razorpay.com/v1"
TIMEOUT_SECONDS = 10


class RazorpayError(Exception):
    """Razorpay refused a request, answered with something unexpected, or did not answer."""

    def __init__(self, message: str, status_code: int | None = None) -> None:
        super().__init__(message)
        # None when there was no answer.
        self.status_code = status_code


class RazorpayOrder(BaseModel):
    id: str
    amount: int
    currency: str


class RazorpayPayment(BaseModel):
    """A payment, as returned by the API and as sent in webhooks."""

    id: str
    # Null for payments made outside our checkout, for example through a payment link.
    order_id: str | None = None
    amount: int
    currency: str
    status: str
    method: str | None = None
    amount_refunded: int | None = None
    error_description: str | None = None


class RazorpayClient:
    def __init__(
        self, http: httpx2.AsyncClient, key_id: str | None, key_secret: SecretStr | None
    ) -> None:
        self.http = http
        self.key_id = key_id
        self.key_secret = key_secret

    @property
    def is_configured(self) -> bool:
        return self.key_id is not None and self.key_secret is not None

    async def request(
        self,
        method: str,
        path: str,
        *,
        params: dict[str, str] | None = None,
        json: dict[str, Any] | None = None,
        headers: dict[str, str] | None = None,
    ) -> dict[str, Any]:
        if self.key_id is None or self.key_secret is None:
            raise RazorpayError("RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are not set")

        try:
            response = await self.http.request(
                method,
                f"{API_URL}{path}",
                params=params,
                json=json,
                headers=headers,
                auth=(self.key_id, self.key_secret.get_secret_value()),
                timeout=TIMEOUT_SECONDS,
            )
        except httpx2.HTTPError as error:
            raise RazorpayError(f"No answer from Razorpay: {error!r}") from error

        if not response.is_success:
            raise RazorpayError(
                f"Razorpay answered {response.status_code}: {response.text[:500]}",
                response.status_code,
            )
        try:
            return response.json()
        except ValueError as error:
            raise RazorpayError("Razorpay did not answer with JSON") from error

    async def create_order(self, amount_paise: int, currency: str, receipt: str) -> RazorpayOrder:
        """Create an order, or return the one that already has this receipt.

        The receipt makes this safe to repeat. Razorpay refuses a second order with the same
        receipt, which happens when its first answer was lost or two requests ran together.
        """
        try:
            body = await self.request(
                "POST",
                "/orders",
                json={"amount": amount_paise, "currency": currency, "receipt": receipt},
            )
        except RazorpayError as error:
            if error.status_code != 400:
                raise
            existing = await self.find_order_by_receipt(receipt)
            if existing is None:
                raise
            return existing
        return parse_order(body)

    async def find_order_by_receipt(self, receipt: str) -> RazorpayOrder | None:
        body = await self.request("GET", "/orders", params={"receipt": receipt})
        for item in body.get("items", []):
            if item.get("receipt") == receipt:
                return parse_order(item)
        return None

    async def list_order_payments(self, razorpay_order_id: str) -> list[RazorpayPayment]:
        body = await self.request("GET", f"/orders/{razorpay_order_id}/payments")
        return [parse_payment(item) for item in body.get("items", [])]

    async def get_payment(self, razorpay_payment_id: str) -> RazorpayPayment:
        return parse_payment(await self.request("GET", f"/payments/{razorpay_payment_id}"))

    async def refund_payment(
        self, razorpay_payment_id: str, amount_paise: int, idempotency_key: str
    ) -> None:
        await self.request(
            "POST",
            f"/payments/{razorpay_payment_id}/refund",
            json={"amount": amount_paise},
            headers={"X-Refund-Idempotency": idempotency_key},
        )


def parse_order(body: dict[str, Any]) -> RazorpayOrder:
    try:
        return RazorpayOrder.model_validate(body)
    except ValidationError as error:
        raise RazorpayError(f"Unexpected order from Razorpay: {error}") from error


def parse_payment(body: dict[str, Any]) -> RazorpayPayment:
    try:
        return RazorpayPayment.model_validate(body)
    except ValidationError as error:
        raise RazorpayError(f"Unexpected payment from Razorpay: {error}") from error


async def get_razorpay_client() -> AsyncIterator[RazorpayClient]:
    """FastAPI dependency: a client for one request."""
    async with httpx2.AsyncClient() as http:
        yield RazorpayClient(http, settings.razorpay_key_id, settings.razorpay_key_secret)
