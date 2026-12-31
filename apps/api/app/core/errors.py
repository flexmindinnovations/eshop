"""Errors that services raise. main.py turns them into HTTP responses."""


class NotFoundError(Exception):
    """The requested record does not exist. Answered with 404."""


class ConflictError(Exception):
    """The change does not fit the current data. Answered with 409. The message is shown."""
