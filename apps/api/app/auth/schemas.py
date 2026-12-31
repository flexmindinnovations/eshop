import uuid
from typing import Annotated

from pydantic import BaseModel, EmailStr, Field, StringConstraints

from app.auth.passwords import MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH
from app.core.fields import RequiredText
from app.users.models import User, UserRole

LowercaseEmail = Annotated[EmailStr, StringConstraints(to_lower=True, max_length=254)]
NewPassword = Annotated[str, Field(min_length=MIN_PASSWORD_LENGTH, max_length=MAX_PASSWORD_LENGTH)]
# No minimum, so that a short guess gets the same answer as any other wrong password.
CurrentPassword = Annotated[str, Field(max_length=MAX_PASSWORD_LENGTH)]
LinkToken = Annotated[str, Field(min_length=1, max_length=100)]


class StaffUser(BaseModel):
    """The signed-in person behind an admin request."""

    name: str
    role: UserRole


class AccountUser(BaseModel):
    """The signed-in person, as they see themselves."""

    id: uuid.UUID
    email: str
    full_name: str
    phone: str | None
    role: UserRole
    is_email_verified: bool

    @classmethod
    def from_user(cls, user: User) -> "AccountUser":
        return cls(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            phone=user.phone,
            role=user.role,
            is_email_verified=user.email_verified_at is not None,
        )


class RegisterRequest(BaseModel):
    full_name: RequiredText
    email: LowercaseEmail
    password: NewPassword


class LoginRequest(BaseModel):
    email: LowercaseEmail
    password: CurrentPassword


class SignedInResponse(BaseModel):
    """Send the token as `Authorization: Bearer <token>`. Keep it in memory only."""

    access_token: str
    expires_in_seconds: int
    user: AccountUser


class ForgotPasswordRequest(BaseModel):
    email: LowercaseEmail


class ResetPasswordRequest(BaseModel):
    token: LinkToken
    new_password: NewPassword


class VerifyEmailRequest(BaseModel):
    token: LinkToken


class ChangePasswordRequest(BaseModel):
    current_password: CurrentPassword
    new_password: NewPassword
