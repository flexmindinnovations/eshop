import uuid
from datetime import datetime
from enum import StrEnum
from typing import Annotated

from pydantic import BaseModel, EmailStr, Field, StringConstraints, field_validator

from app.catalog.schemas import MAX_QUANTITY_PER_LINE
from app.orders.models import OrderStatus

# No control characters. PostgreSQL rejects NUL, and line breaks do not belong in these fields.
NO_CONTROL_CHARACTERS = r"^[^\x00-\x1f\x7f]*$"
RequiredText = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, min_length=1, max_length=200, pattern=NO_CONTROL_CHARACTERS
    ),
]
OptionalText = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=200, pattern=NO_CONTROL_CHARACTERS)
]


class CheckoutItem(BaseModel):
    variant_id: uuid.UUID
    quantity: int = Field(ge=1, le=MAX_QUANTITY_PER_LINE)


class ShippingAddress(BaseModel):
    full_name: RequiredText
    line1: RequiredText
    line2: OptionalText = ""
    city: RequiredText
    state: RequiredText
    pincode: Annotated[str, StringConstraints(pattern=r"^[1-9][0-9]{5}$")]


class CheckoutRequest(BaseModel):
    items: list[CheckoutItem] = Field(min_length=1, max_length=50)
    email: EmailStr
    # An Indian mobile number, with or without +91.
    phone: Annotated[str, StringConstraints(pattern=r"^(\+91)?[6-9][0-9]{9}$")]
    shipping_address: ShippingAddress
    # The total the shopper saw. Checkout stops if prices changed since then.
    expected_total_paise: int = Field(gt=0)

    @field_validator("items")
    @classmethod
    def each_variant_once(cls, items: list[CheckoutItem]) -> list[CheckoutItem]:
        if len({item.variant_id for item in items}) != len(items):
            raise ValueError("List each variant once and use its quantity")
        return items


class CheckoutResponse(BaseModel):
    """What the browser needs to open Razorpay Checkout."""

    order_id: uuid.UUID
    order_number: int
    # PAID when a repeated request finds that the order was paid in the meantime.
    status: OrderStatus
    razorpay_key_id: str
    razorpay_order_id: str
    amount_paise: int
    currency: str
    # Unpaid orders are cancelled after this. Close Razorpay Checkout by then.
    expires_at: datetime


class CheckoutProblemCode(StrEnum):
    OUT_OF_STOCK = "OUT_OF_STOCK"
    NOT_ON_SALE = "NOT_ON_SALE"
    TOTAL_CHANGED = "TOTAL_CHANGED"
    NOT_DELIVERABLE = "NOT_DELIVERABLE"
    # The order was cancelled. Start again with a new idempotency key.
    CHECKOUT_EXPIRED = "CHECKOUT_EXPIRED"
    # The key was used before for a different cart, address or contact.
    IDEMPOTENCY_KEY_REUSED = "IDEMPOTENCY_KEY_REUSED"


class CheckoutProblem(BaseModel):
    code: CheckoutProblemCode
    message: str
    # The cart lines that caused the problem, if it is about certain lines.
    variant_ids: list[uuid.UUID] = []


class CheckoutProblemResponse(BaseModel):
    detail: CheckoutProblem


class OrderPaymentStatus(BaseModel):
    order_number: int
    status: OrderStatus
    total_paise: int
    currency: str
