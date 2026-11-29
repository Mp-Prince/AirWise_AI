"""add_indoor_plants_and_reminders

Revision ID: b8c3e1f4a205
Revises: a4b7d2e8f104
Create Date: 2026-11-29 12:15:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "b8c3e1f4a205"
down_revision: Union[str, Sequence[str], None] = "a4b7d2e8f104"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create indoor_plants and plant_reminders tables for Phase 10."""
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if "indoor_plants" not in tables:
        op.create_table(
            "indoor_plants",
            sa.Column("id", sa.Uuid(), nullable=False),
            sa.Column("slug", sa.String(length=80), nullable=False),
            sa.Column("common_name", sa.String(length=120), nullable=False),
            sa.Column("scientific_name", sa.String(length=160), nullable=False),
            sa.Column("light_level", sa.String(length=30), nullable=False),
            sa.Column("humidity_preference", sa.String(length=30), server_default="moderate", nullable=False),
            sa.Column("water_interval_days", sa.Integer(), server_default="7", nullable=False),
            sa.Column("leaf_care_interval_days", sa.Integer(), server_default="14", nullable=False),
            sa.Column("pet_safe", sa.Boolean(), server_default=sa.true(), nullable=False),
            sa.Column("child_safe_note", sa.String(length=240), nullable=False),
            sa.Column("care_difficulty", sa.String(length=20), server_default="easy", nullable=False),
            sa.Column("target_benefits", sa.ARRAY(sa.String()), server_default="{}", nullable=False),
            sa.Column("limitations_note", sa.Text(), nullable=False),
            sa.Column("is_active", sa.Boolean(), server_default=sa.true(), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("slug"),
        )
        op.create_index("ix_indoor_plants_slug", "indoor_plants", ["slug"], unique=True)
        op.create_index("ix_indoor_plants_light_level", "indoor_plants", ["light_level"], unique=False)
        op.create_index("ix_indoor_plants_pet_safe", "indoor_plants", ["pet_safe"], unique=False)
        op.create_index("ix_indoor_plants_light_pet_safe", "indoor_plants", ["light_level", "pet_safe"], unique=False)

    if "plant_reminders" not in tables:
        op.create_table(
            "plant_reminders",
            sa.Column("id", sa.Uuid(), nullable=False),
            sa.Column("user_id", sa.Uuid(), nullable=False),
            sa.Column("plant_id", sa.Uuid(), nullable=True),
            sa.Column("plant_name", sa.String(length=120), nullable=False),
            sa.Column("is_custom", sa.Boolean(), server_default=sa.false(), nullable=False),
            sa.Column("room_label", sa.String(length=80), server_default="Living Room", nullable=False),
            sa.Column("reminder_type", sa.String(length=30), server_default="water", nullable=False),
            sa.Column("interval_days", sa.Integer(), server_default="7", nullable=False),
            sa.Column("preferred_time", sa.Time(), server_default="09:00:00", nullable=False),
            sa.Column("next_due_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("last_completed_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column("is_active", sa.Boolean(), server_default=sa.true(), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
            sa.ForeignKeyConstraint(["plant_id"], ["indoor_plants.id"], ondelete="SET NULL"),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_plant_reminders_user_id", "plant_reminders", ["user_id"], unique=False)
        op.create_index("ix_plant_reminders_plant_id", "plant_reminders", ["plant_id"], unique=False)
        op.create_index("ix_plant_reminders_next_due_at", "plant_reminders", ["next_due_at"], unique=False)
        op.create_index(
            "ix_plant_reminders_user_due",
            "plant_reminders",
            ["user_id", "is_active", "next_due_at"],
            unique=False,
        )


def downgrade() -> None:
    """Drop Phase 10 indoor plant tables."""
    op.drop_index("ix_plant_reminders_user_due", table_name="plant_reminders")
    op.drop_index("ix_plant_reminders_next_due_at", table_name="plant_reminders")
    op.drop_index("ix_plant_reminders_plant_id", table_name="plant_reminders")
    op.drop_index("ix_plant_reminders_user_id", table_name="plant_reminders")
    op.drop_table("plant_reminders")

    op.drop_index("ix_indoor_plants_light_pet_safe", table_name="indoor_plants")
    op.drop_index("ix_indoor_plants_pet_safe", table_name="indoor_plants")
    op.drop_index("ix_indoor_plants_light_level", table_name="indoor_plants")
    op.drop_index("ix_indoor_plants_slug", table_name="indoor_plants")
    op.drop_table("indoor_plants")
