
"""Add Stage 5 scriptwriting fields.

Revision ID: 9d6e3f2a81c5
Revises: 7c4f2e9a41b6
"""

from alembic import op
import sqlalchemy as sa


revision = "9d6e3f2a81c5"
down_revision = "7c4f2e9a41b6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "projects",
        sa.Column("script", sa.JSON(), nullable=True),
    )
    op.add_column(
        "projects",
        sa.Column(
            "script_approved",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )
    op.add_column(
        "projects",
        sa.Column(
            "script_version",
            sa.Integer(),
            nullable=False,
            server_default="0",
        ),
    )


def downgrade() -> None:
    op.drop_column("projects", "script_version")
    op.drop_column("projects", "script_approved")
    op.drop_column("projects", "script")
