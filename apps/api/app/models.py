"""Imports every model, so that Base.metadata knows all tables. Add new models here."""

from app.auth.models import AccountToken, AuthSession
from app.cart.models import Cart, CartItem
from app.catalog.models import Category, InventoryItem, Product, ProductMedia, ProductVariant
from app.core.base import Base
from app.orders.models import Order, OrderItem
from app.outbox.models import OutboxEvent
from app.pages.models import PageDraft, PageVersion
from app.payments.models import Payment
from app.users.models import User
from app.wishlist.models import WishlistItem

__all__ = [
    "AccountToken",
    "AuthSession",
    "Base",
    "Cart",
    "CartItem",
    "Category",
    "InventoryItem",
    "Order",
    "OrderItem",
    "OutboxEvent",
    "PageDraft",
    "PageVersion",
    "Payment",
    "Product",
    "ProductMedia",
    "ProductVariant",
    "User",
    "WishlistItem",
]
