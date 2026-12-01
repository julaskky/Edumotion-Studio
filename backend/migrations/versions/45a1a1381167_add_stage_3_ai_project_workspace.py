
"""add stage 3 ai project workspace

Revision ID: 45a1a1381167
Revises: a6a21d7b1597
Create Date: 2026-11-30 05:44:06.125939
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "45a1a1381167"
down_revision: Union[str, None] = "a6a21d7b1597"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add AI-generated workspace data.
    op.add_column(
        "projects",
        sa.Column("ai_analysis", sa.JSON(), nullable=True),
    )

    op.add_column(
        "projects",
        sa.Column("research_plan", sa.JSON(), nullable=True),
    )

    # Existing projects receive False automatically.
    op.add_column(
        "projects",
        sa.Column(
            "ai_analysis_approved",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )

    op.add_column(
        "projects",
        sa.Column(
            "research_plan_approved",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )

    # Synchronize existing project column definitions.
    op.alter_column(
        "projects",
        "title",
        existing_type=sa.VARCHAR(length=250),
        type_=sa.String(length=255),
        existing_nullable=False,
    )

    op.alter_column(
        "projects",
        "subject",
        existing_type=sa.VARCHAR(length=100),
        type_=sa.String(length=150),
        existing_nullable=True,
    )

    op.alter_column(
        "projects",
        "target_audience",
        existing_type=sa.VARCHAR(length=100),
        type_=sa.String(length=150),
        existing_nullable=True,
    )

    op.alter_column(
        "projects",
        "video_style",
        existing_type=sa.VARCHAR(length=80),
        type_=sa.String(length=50),
        existing_nullable=False,
    )

    op.alter_column(
        "projects",
        "status",
        existing_type=sa.VARCHAR(length=40),
        type_=sa.String(length=50),
        existing_nullable=False,
    )

    op.alter_column(
        "projects",
        "created_at",
        existing_type=postgresql.TIMESTAMP(timezone=True),
        type_=sa.DateTime(),
        existing_nullable=False,
    )

    op.alter_column(
        "projects",
        "updated_at",
        existing_type=postgresql.TIMESTAMP(timezone=True),
        type_=sa.DateTime(),
        existing_nullable=False,
    )

    op.create_index(
        op.f("ix_projects_status"),
        "projects",
        ["status"],
        unique=False,
    )


def downgrade() -> None:
    # Remove the index.
    op.drop_index(
        op.f("ix_projects_status"),
        table_name="projects",
    )

    # Restore original project column definitions.
    op.alter_column(
        "projects",
        "updated_at",
        existing_type=sa.DateTime(),
        type_=postgresql.TIMESTAMP(timezone=True),
        existing_nullable=False,
    )

    op.alter_column(
        "projects",
        "created_at",
        existing_type=sa.DateTime(),
        type_=postgresql.TIMESTAMP(timezone=True),
        existing_nullable=False,
    )

    op.alter_column(
        "projects",
        "status",
        existing_type=sa.String(length=50),
        type_=sa.VARCHAR(length=40),
        existing_nullable=False,
    )

    op.alter_column(
        "projects",
        "video_style",
        existing_type=sa.String(length=50),
        type_=sa.VARCHAR(length=80),
        existing_nullable=False,
    )

    op.alter_column(
        "projects",
        "target_audience",
        existing_type=sa.String(length=150),
        type_=sa.VARCHAR(length=100),
        existing_nullable=True,
    )

    op.alter_column(
        "projects",
        "subject",
        existing_type=sa.String(length=150),
        type_=sa.VARCHAR(length=100),
        existing_nullable=True,
    )

    op.alter_column(
        "projects",
        "title",
        existing_type=sa.String(length=255),
        type_=sa.VARCHAR(length=250),
        existing_nullable=False,
    )

    # Remove Stage 3 AI workspace columns.
    op.drop_column("projects", "research_plan_approved")
    op.drop_column("projects", "ai_analysis_approved")
    op.drop_column("projects", "research_plan")
    op.drop_column("projects", "ai_analysis")
