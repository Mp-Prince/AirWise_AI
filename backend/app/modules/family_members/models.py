"""Family member entity model (Phase 1 / Phase 8)."""
import uuid
from datetime import datetime
from sqlalchemy import ARRAY, Boolean, DateTime, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base import Base


class FamilyRole(str):
    OWNER = "owner"
    ADMIN = "admin"
    MEMBER = "member"


class FamilyMemberModel(Base):
    __tablename__ = "family_members"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    family_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("families.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    relation_type: Mapped[str] = mapped_column(String(50), nullable=False)
    role: Mapped[str] = mapped_column(String(20), default="member", nullable=False)
    share_impact: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    share_actions: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    date_of_birth: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    health_conditions: Mapped[list[str]] = mapped_column(ARRAY(String), default=list, nullable=False)
    sensitivities: Mapped[list[str]] = mapped_column(ARRAY(String), default=list, nullable=False)
    joined_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    family: Mapped["FamilyModel"] = relationship("FamilyModel", back_populates="members")

    __table_args__ = (
        Index("ix_family_members_family_user", "family_id", "user_id"),
    )