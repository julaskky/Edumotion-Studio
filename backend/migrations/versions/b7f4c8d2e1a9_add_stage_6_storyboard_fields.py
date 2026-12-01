"""Add Stage 6 storyboard fields.

Revision ID: b7f4c8d2e1a9
Revises: 9d6e3f2a81c5
"""

from alembic import op
import sqlalchemy as sa


revision = "b7f4c8d2e1a9"
down_revision = "9d6e3f2a81c5"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "projects",
        sa.Column(
            "storyboard",
            sa.JSON(),
            nullable=True,
        ),
    )

    op.add_column(
        "projects",
        sa.Column(
            "storyboard_approved",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )

    op.add_column(
        "projects",
        sa.Column(
            "storyboard_version",
            sa.Integer(),
            nullable=False,
            server_default="0",
        ),
    )


def downgrade() -> None:
    op.drop_column("projects", "storyboard_version")
    op.drop_column("projects", "storyboard_approved")
    op.drop_column("projects", "storyboard")