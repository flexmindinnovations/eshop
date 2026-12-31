"""Turns an access token into a staff user.

THIS IS WHERE THE LOGIN PROVIDER PLUGS IN. Clerk or our own OAuth2 + JWT login replaces the
body of authenticate_staff: verify the token's signature, issuer and expiry, find the user, and
return their name and role. Nothing else in the API needs to change.

Until then the only way in is ADMIN_DEV_TOKEN, meant for local development. It is empty by
default, and then every token is refused.
"""

import hmac

from app.auth.schemas import StaffUser
from app.core.config import settings
from app.users.models import UserRole


async def authenticate_staff(token: str) -> StaffUser | None:
    """The staff user this token belongs to, or None when the token is not valid."""
    expected_token = settings.admin_dev_token.get_secret_value()
    if expected_token == "":
        return None

    # compare_digest takes the same time for every wrong token, so timing reveals nothing.
    if not hmac.compare_digest(token.encode(), expected_token.encode()):
        return None

    return StaffUser(name="Local developer", role=UserRole.ADMIN)
