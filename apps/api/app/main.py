"""FastAPI entry point. Each domain folder adds its own router here."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.catalog.router import router as catalog_router
from app.checkout.router import router as checkout_router
from app.core.config import settings
from app.delivery.router import router as delivery_router
from app.health.router import router as health_router
from app.payments.router import router as payments_router

app = FastAPI(title="eShop API", version="0.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.api_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(catalog_router)
app.include_router(delivery_router)
app.include_router(checkout_router)
app.include_router(payments_router)
