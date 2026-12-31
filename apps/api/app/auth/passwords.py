"""Password rules and hashing."""

import asyncio

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from app.core.errors import WeakPasswordError

MIN_PASSWORD_LENGTH = 10
MAX_PASSWORD_LENGTH = 128

# The library's defaults: Argon2id with 64 MiB of memory, which makes guessing slow.
hasher = PasswordHasher()

# The first guesses of every attacker that are long enough to pass the length rule.
COMMON_PASSWORDS = {
    "1234567890",
    "0123456789",
    "0987654321",
    "9876543210",
    "12345678910",
    "123456789a",
    "1q2w3e4r5t",
    "1qaz2wsx3edc",
    "iloveyou123",
    "password12",
    "password123",
    "password1234",
    "password@123",
    "passw0rd123",
    "qwerty1234",
    "qwerty12345",
    "qwertyuiop",
    "welcome123",
    "welcome@123",
    "admin12345",
    "administrator",
    "india@1234",
}


def check_password_strength(password: str, email: str) -> None:
    lowered = password.lower()
    if lowered in COMMON_PASSWORDS or len(set(lowered)) < 4:
        raise WeakPasswordError("This password is too easy to guess. Choose another one")
    if lowered in (email.lower(), email.lower().partition("@")[0]):
        raise WeakPasswordError("The password cannot be your email address")


async def hash_password(password: str) -> str:
    # Hashing takes a while on purpose, so it runs in a thread.
    return await asyncio.to_thread(hasher.hash, password)


# Checked when an account does not exist, so that the answer takes as long as for a real one.
UNUSED_HASH = hasher.hash("no account has this password")


def verify_blocking(password_hash: str, password: str) -> bool:
    try:
        return hasher.verify(password_hash, password)
    except (VerificationError, InvalidHashError):
        return False


async def verify_password(password_hash: str | None, password: str) -> bool:
    is_right = await asyncio.to_thread(verify_blocking, password_hash or UNUSED_HASH, password)
    return is_right and password_hash is not None
