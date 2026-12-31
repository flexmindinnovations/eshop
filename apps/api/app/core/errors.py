"""Errors that services raise. main.py turns them into HTTP responses."""


class NotFoundError(Exception):
    """The requested record does not exist. Answered with 404."""


class FileTooLargeError(Exception):
    """An uploaded file is over the limit. Answered with 413. The message is shown."""


class UnsupportedFileError(Exception):
    """An uploaded file is damaged or of the wrong type. Answered with 415. The message is shown."""


class ConflictError(Exception):
    """The change does not fit the current data. Answered with 409. The message is shown."""


class NotSignedInError(Exception):
    """The sign-in failed or has ended. Answered with 401. The message is shown."""


class WeakPasswordError(Exception):
    """The chosen password is too easy to guess. Answered with 422. The message is shown."""


class TooManyAttemptsError(Exception):
    """Somebody tried too often. Answered with 429."""

    def __init__(self, retry_after_seconds: int) -> None:
        super().__init__("Too many attempts. Please wait a few minutes and try again")
        self.retry_after_seconds = retry_after_seconds
