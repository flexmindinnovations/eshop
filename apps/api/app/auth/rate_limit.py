"""Limits how often somebody can try to sign in, sign up or ask for an email."""

import hashlib
import logging

from redis.asyncio import Redis
from redis.exceptions import RedisError

from app.core.config import settings
from app.core.errors import TooManyAttemptsError

logger = logging.getLogger(__name__)

# Creating the client does not connect. The first command does.
redis = Redis.from_url(settings.redis_url, socket_timeout=1, socket_connect_timeout=1)


def limit_key(action: str, *parts: str) -> str:
    # Hashed, so that Redis holds no email addresses.
    digest = hashlib.sha256("\n".join(parts).encode()).hexdigest()
    return f"limit:{action}:{digest}"


class RateLimiter:
    async def count_attempt(self, key: str, limit: int, window_seconds: int) -> None:
        """Raises TooManyAttemptsError after `limit` attempts within the window."""
        try:
            async with redis.pipeline(transaction=True) as pipeline:
                pipeline.incr(key)
                # nx: the window starts with the first attempt and does not move.
                pipeline.expire(key, window_seconds, nx=True)
                pipeline.ttl(key)
                attempts, _, seconds_left = await pipeline.execute()
        except RedisError:
            # Without Redis, people can still sign in. Slow password hashing is then the only brake.
            logger.exception("Could not count an attempt, because Redis does not answer")
            return
        if attempts > limit:
            raise TooManyAttemptsError(max(seconds_left, 1))

    async def forget_attempts(self, key: str) -> None:
        try:
            await redis.delete(key)
        except RedisError:
            logger.exception("Could not reset a limit, because Redis does not answer")


def get_rate_limiter() -> RateLimiter:
    """FastAPI dependency. Tests replace it."""
    return RateLimiter()
