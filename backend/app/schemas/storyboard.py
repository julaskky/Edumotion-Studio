from pydantic import BaseModel, ConfigDict, Field


class StoryboardShot(BaseModel):
    id: str = Field(min_length=1, max_length=100)
    shot_number: int = Field(ge=1)

    visual_prompt: str = Field(default="")
    composition: str = Field(default="")
    camera_direction: str = Field(default="")
    animation_direction: str = Field(default="")

    on_screen_text: list[str] = Field(
        default_factory=list,
    )

    narration_focus: str = Field(default="")
    duration_seconds: int = Field(
        default=10,
        ge=1,
        le=3600,
    )

    assets: list[str] = Field(
        default_factory=list,
    )

    model_config = ConfigDict(extra="ignore")


class StoryboardScene(BaseModel):
    id: str = Field(min_length=1, max_length=100)
    script_scene_id: str = Field(min_length=1, max_length=100)

    order: int = Field(ge=1)
    title: str = Field(min_length=1, max_length=255)

    purpose: str = Field(default="")

    narration_summary: str = Field(default="")

    visual_style: str = Field(default="")

    shots: list[StoryboardShot] = Field(
        min_length=1,
        max_length=8,
    )

    transition: str = Field(
        default="cut",
        max_length=100,
    )

    total_duration_seconds: int = Field(
        default=10,
        ge=1,
        le=3600,
    )

    model_config = ConfigDict(extra="ignore")


class VideoStoryboard(BaseModel):
    title: str = Field(
        min_length=1,
        max_length=255,
    )

    visual_direction: str = Field(default="")

    global_style: str = Field(default="")

    color_and_lighting: str = Field(default="")

    typography: str = Field(default="")

    scenes: list[StoryboardScene] = Field(
        min_length=1,
        max_length=30,
    )

    estimated_duration_minutes: int = Field(
        default=1,
        ge=1,
        le=60,
    )

    model_config = ConfigDict(extra="ignore")


class StoryboardUpdateRequest(BaseModel):
    storyboard: VideoStoryboard


class StoryboardResponse(BaseModel):
    project_id: int
    storyboard: VideoStoryboard
    storyboard_version: int
    storyboard_approved: bool