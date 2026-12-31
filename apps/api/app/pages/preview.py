"""Links that show the draft of a page to anyone who has one, for a short time.

The storefront does not know who is signed in to the admin portal, so the link itself carries
the permission.
"""

from datetime import UTC, datetime, timedelta

import jwt

from app.auth.tokens import ALGORITHM, ISSUER, signing_key
from app.core.config import settings
from app.core.errors import NotFoundError
from app.pages.models import PageKey
from app.pages.schemas import PreviewLink

# Differs from the audiences of access tokens, so neither can be used as the other.
PREVIEW_AUDIENCE = "page-preview"
PREVIEW_LIFETIME = timedelta(hours=2)


def create_preview_link(page: PageKey) -> PreviewLink:
    expires_at = datetime.now(UTC) + PREVIEW_LIFETIME
    claims = {"iss": ISSUER, "aud": PREVIEW_AUDIENCE, "page": page.value, "exp": expires_at}
    token = jwt.encode(claims, signing_key, algorithm=ALGORITHM)
    storefront_url = settings.storefront_url.rstrip("/")
    return PreviewLink(url=f"{storefront_url}/preview/{page}?token={token}", expires_at=expires_at)


def check_preview_token(token: str, page: PageKey) -> None:
    try:
        claims = jwt.decode(
            token,
            signing_key,
            algorithms=[ALGORITHM],
            issuer=ISSUER,
            audience=PREVIEW_AUDIENCE,
            options={"require": ["exp", "iss", "aud", "page"]},
        )
    except jwt.InvalidTokenError as error:
        raise NotFoundError("This preview has expired") from error
    if claims["page"] != page.value:
        raise NotFoundError("This preview is for another page")
