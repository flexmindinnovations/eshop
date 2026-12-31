import uuid
from datetime import datetime

from pydantic import BaseModel, Field

from app.core.fields import IndianMobile, RequiredText
from app.orders.models import OrderStatus


class ProfileInput(BaseModel):
    full_name: RequiredText
    phone: IndianMobile | None


class AccountOrderQuery(BaseModel):
    page: int = Field(default=1, ge=1, le=10_000)
    page_size: int = Field(default=10, ge=1, le=50)


class AccountOrderItem(BaseModel):
    id: uuid.UUID
    product_name: str
    variant_name: str
    quantity: int
    line_total_paise: int


class AccountOrder(BaseModel):
    id: uuid.UUID
    order_number: int
    status: OrderStatus
    total_paise: int
    created_at: datetime
    items: list[AccountOrderItem]


class AccountOrderList(BaseModel):
    items: list[AccountOrder]
    total: int
    page: int
    page_size: int
