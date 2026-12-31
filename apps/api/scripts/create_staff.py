"""Create a staff account, or give an existing account a staff role and a new password.

Run it from the repository root: pnpm staff:create
"""

import argparse
import asyncio
import getpass
import sys

from pydantic import BaseModel, ValidationError
from sqlalchemy import delete

from app.auth.models import AuthSession
from app.auth.passwords import check_password_strength, hash_password
from app.auth.schemas import LowercaseEmail, NewPassword
from app.auth.service import find_user
from app.core.database import SessionFactory, engine
from app.core.errors import WeakPasswordError
from app.core.fields import RequiredText
from app.users.models import User, UserRole


class StaffInput(BaseModel):
    email: LowercaseEmail
    full_name: RequiredText
    password: NewPassword


async def save_staff(staff: StaffInput, role: UserRole) -> bool:
    """Returns True for a new account, False for a changed one."""
    password_hash = await hash_password(staff.password)
    async with SessionFactory() as session:
        user = await find_user(session, staff.email)
        is_new = user is None
        if user is None:
            user = User(email=staff.email)
            session.add(user)
        else:
            await session.execute(delete(AuthSession).where(AuthSession.user_id == user.id))
        user.full_name = staff.full_name
        user.password_hash = password_hash
        user.role = role
        user.is_active = True
        await session.commit()
    await engine.dispose()
    return is_new


def main() -> None:
    parser = argparse.ArgumentParser(description="Create an account for the admin portal.")
    parser.add_argument(
        "--role",
        choices=[UserRole.ADMIN.value, UserRole.STAFF.value],
        default=UserRole.ADMIN.value,
        help="ADMIN can do everything. STAFF can adjust stock and ship orders.",
    )
    role = UserRole(parser.parse_args().role)

    email = input("Email address: ")
    full_name = input("Full name: ")
    # Not shown while typing.
    password = getpass.getpass("Password (at least 10 characters): ")
    if getpass.getpass("Password again: ") != password:
        sys.exit("The passwords are not the same. Nothing was saved.")

    try:
        staff = StaffInput(email=email.strip(), full_name=full_name, password=password)
        check_password_strength(password, staff.email)
    except ValidationError as error:
        for problem in error.errors(include_input=False):
            print(f"{problem['loc'][0]}: {problem['msg']}", file=sys.stderr)
        sys.exit("Nothing was saved.")
    except WeakPasswordError as error:
        sys.exit(f"{error}. Nothing was saved.")

    is_new = asyncio.run(save_staff(staff, role))
    print(f"{'Created' if is_new else 'Updated'} the {role.value} account {staff.email}")


if __name__ == "__main__":
    main()
