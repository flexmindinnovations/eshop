"""Application settings, read from environment variables and the root .env file."""

from pathlib import Path

from pydantic import SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# apps/api/app/core/config.py -> repository root
REPOSITORY_ROOT = Path(__file__).resolve().parents[4]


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
    api_cors_origins: list[str] = ["http://localhost:3000", "http://localhost:4200"]

    # Opens the admin endpoints for local development, until a login provider is chosen.
    # Empty means closed. Never set it on a public server.
    admin_dev_token: SecretStr = SecretStr("")

    @field_validator("admin_dev_token")
    @classmethod
    def check_admin_dev_token(cls, value: SecretStr) -> SecretStr:
        length = len(value.get_secret_value())
        if 0 < length < 32:
            raise ValueError("ADMIN_DEV_TOKEN must be empty or at least 32 characters")
        return value

    # Checkout answers 503 until both keys are set.
    razorpay_key_id: str | None = None
    razorpay_key_secret: SecretStr | None = None
    # Webhooks are refused until this is set.
    razorpay_webhook_secret: SecretStr | None = None

    # How long an unpaid order holds its stock.
    checkout_expiry_minutes: int = 30

    # Uploaded product photos and videos. The database holds only their keys, so moving them to a
    # cloud store means copying this folder, changing MEDIA_URL and replacing app/core/storage.py.
    media_dir: Path = REPOSITORY_ROOT / "uploads"
    # The public address of that folder, as the shopper's browser sees it.
    media_url: str = "http://localhost:8000/media"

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


settings = Settings()
