"""Access tokens (short-lived JWTs) and random secrets."""

import hashlib
import secrets
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

import jwt

from app.auth.models import AuthClient
from app.core.config import settings
from app.core.errors import NotSignedInError

ALGORITHM = "HS256"
ISSUER = "eshop-api"
ACCESS_TOKEN_LIFETIME = timedelta(minutes=15)

signing_key = settings.auth_jwt_secret.get_secret_value()
if signing_key == "":
    signing_key = secrets.token_urlsafe(48)


@dataclass
class AccessToken:
    session_id: uuid.UUID
    client: AuthClient


def create_access_token(session_id: uuid.UUID, client: AuthClient) -> str:
    now = datetime.now(UTC)
    claims = {
        "iss": ISSUER,
        "aud": client.value,
        "sid": str(session_id),
        "iat": now,
        "exp": now + ACCESS_TOKEN_LIFETIME,
    }
    return jwt.encode(claims, signing_key, algorithm=ALGORITHM)


def read_access_token(token: str) -> AccessToken:
    """Check the signature, issuer and expiry. Raises NotSignedInError."""
    try:
        claims = jwt.decode(
            token,
            signing_key,
            algorithms=[ALGORITHM],
            issuer=ISSUER,
            audience=[client.value for client in AuthClient],
            options={"require": ["exp", "iss", "aud", "sid"]},
        )
        return AccessToken(uuid.UUID(claims["sid"]), AuthClient(claims["aud"]))
    except (jwt.InvalidTokenError, ValueError, TypeError) as error:
        raise NotSignedInError("Sign in to continue") from error


def create_secret() -> str:
    return secrets.token_urlsafe(32)


def hash_secret(secret: str) -> str:
    # A plain hash is enough here: 256 random bits cannot be guessed, unlike a password.
    return hashlib.sha256(secret.encode()).hexdigest()
