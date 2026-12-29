import uuid
from datetime import datetime
from enum import StrEnum
from typing import Any

from sqlalchemy import CheckConstraint, DateTime, Enum, Index, String, Text, func, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.base import Base, TimestampMixin


class OutboxStatus(StrEnum):
    PENDING = "PENDING"
    PROCESSED = "PROCESSED"
    # Gave up after too many attempts. Needs a person to look at it.
    FAILED = "FAILED"


class OutboxEvent(TimestampMixin, Base):
    """Work to do after a change, such as sending an email or updating the search index.

    Add the event in the same transaction as the change, so that both are saved or neither is.
    Workers should claim events with SELECT ... FOR UPDATE SKIP LOCKED.
    An event can be delivered more than once, so handlers must be safe to repeat.
    """

    __tablename__ = "outbox_events"
    __table_args__ = (
        CheckConstraint("attempts >= 0", name="attempts_not_negative"),
        # Covers only pending events, so polling stays fast as processed events pile up.
        Index(
            "ix_outbox_events_pending",
            "available_at",
            postgresql_where=text("status = 'PENDING'"),
        ),
        Index(None, "aggregate_type", "aggregate_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    # For example "order.paid".
    event_type: Mapped[str] = mapped_column(String(100))
    # What the event is about, for example "order" and that order's id.
    aggregate_type: Mapped[str] = mapped_column(String(50))
    aggregate_id: Mapped[uuid.UUID]
    payload: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict)
    status: Mapped[OutboxStatus] = mapped_column(
        Enum(OutboxStatus, name="status", native_enum=False, create_constraint=True, length=20),
        default=OutboxStatus.PENDING,
    )
    attempts: Mapped[int] = mapped_column(default=0)
    # Moved into the future to delay a retry.
    available_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    processed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_error: Mapped[str | None] = mapped_column(Text)
