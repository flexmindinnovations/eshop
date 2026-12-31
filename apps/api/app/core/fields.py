"""Text types shared by the request schemas of several domains."""

from typing import Annotated

from pydantic import StringConstraints

# No control characters. PostgreSQL rejects NUL, and line breaks do not belong in these fields.
NO_CONTROL_CHARACTERS = r"^[^\x00-\x1f\x7f]*$"
RequiredText = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, min_length=1, max_length=200, pattern=NO_CONTROL_CHARACTERS
    ),
]
OptionalText = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=200, pattern=NO_CONTROL_CHARACTERS)
]
# An Indian mobile number, with or without +91.
IndianMobile = Annotated[str, StringConstraints(pattern=r"^(\+91)?[6-9][0-9]{9}$")]
