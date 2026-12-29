"""Application settings, read from environment variables and the root .env file."""

from pathlib import Path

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

    # Browser origins allowed to call the API. Set as a JSON list in the environment.
    api_cors_origins: list[str] = ["http://localhost:3000", "http://localhost:4200"]


settings = Settings()
