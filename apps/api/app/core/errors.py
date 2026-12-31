"""Errors that services raise. main.py turns them into HTTP responses."""


class NotFoundError(Exception):
    """The requested record does not exist. Answered with 404."""


class FileTooLargeError(Exception):
    """An uploaded file is over the limit. Answered with 413. The message is shown."""


class UnsupportedFileError(Exception):
    """An uploaded file is damaged or of the wrong type. Answered with 415. The message is shown."""


class ConflictError(Exception):
    """The change does not fit the current data. Answered with 409. The message is shown."""
