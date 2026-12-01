
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


VideoStyle = Literal[
    "documentary",
    "cinematic",
    "animated",
    "whiteboard",
    "3d",
    "minimalist",
]


class ProjectCreate(BaseModel):
    title: str = Field(min_length=3, max_length=255)
    topic: str = Field(min_length=3, max_length=5000)
    description: str | None = Field(default=None, max_length=10000)
    subject: str | None = Field(default=None, max_length=150)
    target_audience: str | None = Field(default=None, max_length=150)
    video_style: VideoStyle = "documentary"
    target_duration_minutes: int = Field(default=10, ge=1, le=60)


class ProjectUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=255)
    topic: str | None = Field(default=None, min_length=3, max_length=5000)
    description: str | None = Field(default=None, max_length=10000)
    subject: str | None = Field(default=None, max_length=150)
    target_audience: str | None = Field(default=None, max_length=150)
    video_style: VideoStyle | None = None

    target_duration_minutes: int | None = Field(
        default=None,
        ge=1,
        le=60,
    )

    # Stage 3
    ai_analysis: dict | None = None
    research_plan: dict | None = None
    ai_analysis_approved: bool | None = None
    research_plan_approved: bool | None = None

    # Stage 4
    research_sources: list[dict] | None = None
    research_evidence: list[dict] | None = None
    research_report: dict | None = None
    research_approved: bool | None = None


class ProjectResponse(BaseModel):
    id: int
    owner_id: int

    title: str
    topic: str
    description: str | None

    subject: str | None
    target_audience: str | None

    video_style: str
    target_duration_minutes: int
    status: str

    # Stage 3
    ai_analysis: dict | None
    research_plan: dict | None
    ai_analysis_approved: bool
    research_plan_approved: bool

    # Stage 4
    research_sources: list[dict] | None
    research_evidence: list[dict] | None
    research_report: dict | None
    research_approved: bool

    # Stage 5
    script: dict | None
    script_approved: bool
    script_version: int

    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True,
    }
