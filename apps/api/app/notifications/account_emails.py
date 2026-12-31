"""The text of account emails.

The token comes after a #, which browsers never send to a server. So it cannot end up in access
logs or in the Referer header of another site.
"""

from app.core.config import settings
from app.users.models import User


def verify_email_email(user: User, token: str) -> tuple[str, str]:
    text = (
        f"Hello {user.full_name},\n\n"
        "Confirm that this is your email address by opening this link within 3 days:\n\n"
        f"{settings.storefront_url}/verify-email#token={token}\n\n"
        "If you did not create an eShop account, you can ignore this email."
    )
    return "Confirm your email address", text


def reset_password_email(user: User, token: str) -> tuple[str, str]:
    text = (
        f"Hello {user.full_name},\n\n"
        "Choose a new password by opening this link within 1 hour:\n\n"
        f"{settings.storefront_url}/reset-password#token={token}\n\n"
        "If you did not ask for this, you can ignore this email. Your password stays the same."
    )
    return "Reset your password", text


def password_changed_email(user: User) -> tuple[str, str]:
    text = (
        f"Hello {user.full_name},\n\n"
        "The password of your eShop account was changed.\n\n"
        "If this was not you, choose a new one now:\n\n"
        f"{settings.storefront_url}/forgot-password"
    )
    return "Your password was changed", text
