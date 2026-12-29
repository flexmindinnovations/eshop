import uuid
from datetime import datetime

from pydantic import BaseModel, Field

from app.catalog.schemas import QueryText
from app.orders.models import OrderStatus
from app.payments.models import PaymentStatus


class AdminOrderQuery(BaseModel):
    # An order number, or part of the customer's email address.
    q: QueryText | None = None
    status: OrderStatus | None = None
    page: int = Field(default=1, ge=1, le=10_000)
    page_size: int = Field(default=20, ge=1, le=100)


class AdminOrderRow(BaseModel):
    id: uuid.UUID
    order_number: int
    status: OrderStatus
    customer_email: str
    # Units, not lines.
    item_count: int
    total_paise: int
    created_at: datetime


class AdminOrderList(BaseModel):
    items: list[AdminOrderRow]
    total: int
    page: int
    page_size: int


class AdminOrderItem(BaseModel):
    id: uuid.UUID
    product_name: str
    variant_name: str
    sku: str
    unit_price_paise: int
    quantity: int
    line_total_paise: int


class AdminPayment(BaseModel):
    id: uuid.UUID
    status: PaymentStatus
    amount_paise: int
    # As reported by Razorpay, for example "upi" or "card".
    method: str | None
    razorpay_payment_id: str | None
    failure_reason: str | None
    created_at: datetime


class AdminOrder(BaseModel):
    id: uuid.UUID
    order_number: int
    status: OrderStatus
    customer_email: str
    customer_phone: str | None
    shipping_address: dict[str, str | None]
    subtotal_paise: int
    discount_paise: int
    shipping_paise: int
    # The GST already contained in the total.
    tax_paise: int
    total_paise: int
    created_at: datetime
    updated_at: datetime
    items: list[AdminOrderItem]
    payments: list[AdminPayment]
