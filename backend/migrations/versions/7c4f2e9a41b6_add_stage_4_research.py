"""add stage 4 research fields

Revision ID: 7c4f2e9a41b6
Revises: 45a1a1381167
Create Date: 2026-11-30
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "7c4f2e9a41b6"
down_revision: Union[str, Sequence[str], None] = "45a1a1381167"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "projects",
        sa.Column(
            "research_sources",
            sa.JSON(),
            nullable=True,
        ),
    )

    op.add_column(
        "projects",
        sa.Column(
            "research_evidence",
            sa.JSON(),
            nullable=True,
        ),
    )

    op.add_column(
        "projects",
        sa.Column(
            "research_report",
            sa.JSON(),
            nullable=True,
        ),
    )

    op.add_column(
        "projects",
        sa.Column(
            "research_approved",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )


def downgrade() -> None:
    op.drop_column("projects", "research_approved")
    op.drop_column("projects", "research_report")
    op.drop_column("projects", "research_evidence")
    op.drop_column("projects", "research_sources")