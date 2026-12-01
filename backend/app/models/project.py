
from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    owner_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    title: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    topic: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    subject: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True,
    )

    target_audience: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True,
    )

    video_style: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="documentary",
    )

    target_duration_minutes: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=10,
    )

    status: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="draft",
        index=True,
    )

    # ------------------------------------------------------------------
    # Stage 3: AI Topic Understanding
    # ------------------------------------------------------------------

    ai_analysis: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True,
    )

    research_plan: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True,
    )

    ai_analysis_approved: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    research_plan_approved: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    # ------------------------------------------------------------------
    # Stage 4: Research
    # ------------------------------------------------------------------

    research_sources: Mapped[list | None] = mapped_column(
        JSON,
        nullable=True,
    )

    research_evidence: Mapped[list | None] = mapped_column(
        JSON,
        nullable=True,
    )

    research_report: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True,
    )

    research_approved: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    # ------------------------------------------------------------------
    # Stage 5: Scriptwriting
    # ------------------------------------------------------------------

    script: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True,
    )

    script_approved: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    script_version: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    # ------------------------------------------------------------------
    # Stage 6: Storyboarding
    # ------------------------------------------------------------------

    storyboard: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True,
    )

    storyboard_approved: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    storyboard_version: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    # ------------------------------------------------------------------
    # Stage 7: Visual Production
    # ------------------------------------------------------------------

    visuals_approved: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    visuals_version: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    # ------------------------------------------------------------------
    # Project timestamps
    # ------------------------------------------------------------------

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        default=datetime.utcnow,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------

    owner = relationship(
        "User",
        back_populates="projects",
    )

    jobs = relationship(
        "ProductionJob",
        back_populates="project",
        cascade="all, delete-orphan",
    )

    assets = relationship(
        "GeneratedAsset",
        back_populates="project",
        cascade="all, delete-orphan",
    )
