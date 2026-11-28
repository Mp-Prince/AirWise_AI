"""add_family_roles_invites_sharing_and_goals

Revision ID: a4b7d2e8f104
Revises: 9f42c8a1d703
Create Date: 2026-11-28 15:52:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a4b7d2e8f104"
down_revision: Union[str, Sequence[str], None] = "9f42c8a1d703"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add Phase 8 family invitation, role, opt-in sharing, and family_goals support."""
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    fam_cols = {c["name"] for c in inspector.get_columns("families")}
    if "invite_code_hash" not in fam_cols:
        op.add_column("families", sa.Column("invite_code_hash", sa.String(length=128), nullable=True))
    if "invite_expires_at" not in fam_cols:
        op.add_column("families", sa.Column("invite_expires_at", sa.DateTime(timezone=True), nullable=True))

    fm_cols = {c["name"] for c in inspector.get_columns("family_members")}
    if "role" not in fm_cols:
        op.add_column(
            "family_members",
            sa.Column("role", sa.String(length=20), server_default="member", nullable=False),
        )
    if "share_impact" not in fm_cols:
        op.add_column(
            "family_members",
            sa.Column("share_impact", sa.Boolean(), server_default=sa.false(), nullable=False),
        )
    if "share_actions" not in fm_cols:
        op.add_column(
            "family_members",
            sa.Column("share_actions", sa.Boolean(), server_default=sa.false(), nullable=False),
        )
    if "joined_at" not in fm_cols:
        op.add_column(
            "family_members",
            sa.Column("joined_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        )

    tables = set(inspector.get_table_names())
    if "family_goals" not in tables:
        op.create_table(
            "family_goals",
            sa.Column("id", sa.Uuid(), nullable=False),
            sa.Column("family_id", sa.Uuid(), nullable=False),
            sa.Column("created_by", sa.Uuid(), nullable=False),
            sa.Column("title", sa.String(length=160), nullable=False),
            sa.Column("description", sa.Text(), nullable=True),
            sa.Column("target_co2e_kg", sa.Numeric(precision=10, scale=4), nullable=False),
            sa.Column("target_actions", sa.Integer(), nullable=True),
            sa.Column("deadline", sa.Date(), nullable=True),
            sa.Column("status", sa.String(length=20), server_default="active", nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
            sa.ForeignKeyConstraint(["family_id"], ["families.id"], ondelete="CASCADE"),
            sa.ForeignKeyConstraint(["created_by"], ["users.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_family_goals_family_id", "family_goals", ["family_id"], unique=False)


def downgrade() -> None:
    """Revert Phase 8 family additions."""
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if "family_goals" in set(inspector.get_table_names()):
        op.drop_index("ix_family_goals_family_id", table_name="family_goals")
        op.drop_table("family_goals")

    fm_cols = {c["name"] for c in inspector.get_columns("family_members")}
    for col in ("joined_at", "share_actions", "share_impact", "role"):
        if col in fm_cols:
            op.drop_column("family_members", col)

    fam_cols = {c["name"] for c in inspector.get_columns("families")}
    for col in ("invite_expires_at", "invite_code_hash"):
        if col in fam_cols:
            op.drop_column("families", col)
