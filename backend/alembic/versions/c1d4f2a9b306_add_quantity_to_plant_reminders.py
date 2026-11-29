"""add_quantity_to_plant_reminders

Revision ID: c1d4f2a9b306
Revises: b8c3e1f4a205
Create Date: 2026-11-29 12:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c1d4f2a9b306"
down_revision: Union[str, Sequence[str], None] = "b8c3e1f4a205"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add quantity column to plant_reminders for Plant Care household counts."""
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    cols = {c["name"] for c in inspector.get_columns("plant_reminders")}
    if "quantity" not in cols:
        op.add_column(
            "plant_reminders",
            sa.Column("quantity", sa.Integer(), server_default="1", nullable=False),
        )


def downgrade() -> None:
    """Remove quantity column from plant_reminders."""
    op.drop_column("plant_reminders", "quantity")
