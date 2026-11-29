"""User plant care and indoor-air reminder entity model (Phase 10)."""
import uuid
from datetime import datetime, time, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, String, Text, Time
from sqlalchemy.orm import Mapped, mapped_column
from app.database.base import Base


class PlantReminderType(str):
    WATER = "water"
    WIPE_LEAVES = "wipe_leaves"
    FERTILIZE = "fertilize"
    VENTILATION_CHECK = "ventilation_check"


class PlantReminderModel(Base):
    __tablename__ = "plant_reminders"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    plant_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("indoor_plants.id", ondelete="SET NULL"), nullable=True, index=True
    )
    plant_name: Mapped[str] = mapped_column(String(120), nullable=False)
    is_custom: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    room_label: Mapped[str] = mapped_column(String(80), default="Living Room", nullable=False)
    reminder_type: Mapped[str] = mapped_column(String(30), default=PlantReminderType.WATER, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    interval_days: Mapped[int] = mapped_column(Integer, default=7, nullable=False)
    preferred_time: Mapped[time] = mapped_column(Time, default=time(9, 0), nullable=False)
    next_due_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    last_completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    __table_args__ = (Index("ix_plant_reminders_user_due", "user_id", "is_active", "next_due_at"),)
