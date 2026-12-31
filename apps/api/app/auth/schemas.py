from pydantic import BaseModel

from app.users.models import UserRole


class StaffUser(BaseModel):
    """The signed-in person behind an admin request."""

    name: str
    role: UserRole
