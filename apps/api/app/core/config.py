"""Application settings, read from environment variables and the root .env file."""

import os
from pathlib import Path
from typing import Self

from pydantic import SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# apps/api/app/core/config.py -> repository root. A host that deploys only apps/api, such as
# Vercel, has fewer folders above this file, so the search stops at the top.
_FOLDERS_ABOVE = Path(__file__).resolve().parents
REPOSITORY_ROOT = _FOLDERS_ABOVE[min(4, len(_FOLDERS_ABOVE) - 1)]
RAZORPAY_API_URL = "https://api.razorpay.com/v1"

# On Vercel the shop, the admin portal and the API share one domain, and the API is under /api.
# These defaults apply there only. A variable of the same name still wins.
ON_VERCEL = os.getenv("VERCEL") == "1"
VERCEL_DOMAIN = os.getenv("VERCEL_PROJECT_PRODUCTION_URL")
VERCEL_DEPLOYMENT = os.getenv("VERCEL_URL")
VERCEL_ORIGINS = [f"https://{host}" for host in (VERCEL_DOMAIN, VERCEL_DEPLOYMENT) if host]


class Settings(BaseSettings):
    # The root .env is shared with the frontends and Docker Compose, so ignore keys not listed here.
    # Add a field below when the API starts using a variable.
    model_config = SettingsConfigDict(
        env_file=REPOSITORY_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # The default matches .env.example, so tests and scripts run without a .env file.
    database_url: str = "postgresql+asyncpg://eshop:eshop_local_password@localhost:5432/eshop"

    # Browser origins allowed to call the API. Set as a JSON list in the environment.
    api_cors_origins: list[str] = VERCEL_ORIGINS or [
        "http://localhost:3000",
        "http://localhost:4200",
    ]

    # The public path of the API, such as "/api", which the sign-in cookie needs. It is
    # removed from a request before the routes see it. Empty when the API has its own address.
    api_root_path: str = "/api" if ON_VERCEL else ""

    # The storefront's public address, for the links in account emails. When it starts with
    # https, the sign-in cookie is only sent over https.
    storefront_url: str = f"https://{VERCEL_DOMAIN}" if VERCEL_DOMAIN else "http://localhost:3000"

    # Signs the access tokens. When it is empty, the API makes one up each time it starts. Set it
    # before running more than one API process, or each would refuse the others' tokens.
    auth_jwt_secret: SecretStr = SecretStr("")

    @field_validator("auth_jwt_secret")
    @classmethod
    def check_auth_jwt_secret(cls, value: SecretStr) -> SecretStr:
        length = len(value.get_secret_value())
        if 0 < length < 32:
            raise ValueError("AUTH_JWT_SECRET must be empty or at least 32 characters")
        return value

    # Counts sign-in attempts, to slow down password guessing.
    redis_url: str = "redis://localhost:6379/0"

    # Checkout answers 503 until both keys are set.
    razorpay_key_id: str | None = None
    razorpay_key_secret: SecretStr | None = None
    # Webhooks are refused until this is set.
    razorpay_webhook_secret: SecretStr | None = None
    # Only changed on a developer's computer, to use tools/razorpay-simulator.mjs.
    razorpay_api_url: str = RAZORPAY_API_URL

    # How long an unpaid order holds its stock.
    checkout_expiry_minutes: int = 30

    # Uploaded product photos and videos. The database holds only their keys, so moving them to a
    # cloud store means copying this folder, changing MEDIA_URL and replacing app/core/storage.py.
    media_dir: Path = REPOSITORY_ROOT / "uploads"
    # The public address of that folder, as the shopper's browser sees it.
    media_url: str = "/api/media" if ON_VERCEL else "http://localhost:8000/media"

    # Vercel sets this for a project with a Blob store. Uploads then go there, not to media_dir.
    blob_read_write_token: SecretStr | None = None

    meili_url: str = "http://localhost:7700"
    meili_master_key: SecretStr = SecretStr("eshop_local_meili_master_key")

    smtp_host: str = "localhost"
    smtp_port: int = 1025
    smtp_from: str = "eShop <no-reply@eshop.local>"
    # Mailpit needs none of these three. A real mail provider usually needs all of them.
    smtp_username: str | None = None
    smtp_password: SecretStr | None = None
    smtp_starttls: bool = False

    @field_validator(
        "razorpay_key_id", "razorpay_key_secret", "razorpay_webhook_secret", mode="before"
    )
    @classmethod
    def ignore_placeholders(cls, value: object) -> object:
        """Treat the values in .env.example as missing.

        They are public. If "replace_me" worked as the webhook secret, anyone could sign a
        fake payment.
        """
        if value in ("", "replace_me", "rzp_test_replace_me"):
            return None
        return value

    @model_validator(mode="after")
    def keep_live_keys_at_razorpay(self) -> Self:
        """A shop that takes real money must never talk to the simulator."""
        is_live = self.razorpay_key_id is not None and self.razorpay_key_id.startswith("rzp_live_")
        if is_live and self.razorpay_api_url != RAZORPAY_API_URL:
            raise ValueError("RAZORPAY_API_URL cannot be changed when a live key is set")
        return self


settings = Settings()
