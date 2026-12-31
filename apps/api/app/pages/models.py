import uuid
from enum import StrEnum
from typing import Any

from sqlalchemy import Enum, String, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.base import Base, TimestampMixin


class PageKey(StrEnum):
    """The storefront pages that staff can arrange."""

    HOME = "home"


# The whole list is saved in one value, so a page is always published in one step.
# The shape of a section is in schemas.py.
SectionData = list[dict[str, Any]]


def page_key_type() -> Enum:
    return Enum(
        PageKey,
        name="page",
        native_enum=False,
        create_constraint=True,
        length=20,
        values_callable=lambda keys: [key.value for key in keys],
    )


class PageDraft(TimestampMixin, Base):
    """The sections that staff are working on. Shoppers never see this row."""

    __tablename__ = "page_drafts"

    page: Mapped[PageKey] = mapped_column(page_key_type(), primary_key=True)
    sections: Mapped[SectionData] = mapped_column(JSONB)
    # Goes up with every save, so that two people cannot overwrite each other's work.
    revision: Mapped[int]
    updated_by: Mapped[str] = mapped_column(String(200))


class PageVersion(TimestampMixin, Base):
    """What was published, and when. The highest number is live. Rows are never changed."""

    __tablename__ = "page_versions"
    __table_args__ = (UniqueConstraint("page", "number"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    page: Mapped[PageKey] = mapped_column(page_key_type())
    number: Mapped[int]
    sections: Mapped[SectionData] = mapped_column(JSONB)
    # A name, not an account: the history must survive when the account goes.
    published_by: Mapped[str] = mapped_column(String(200))
