
from pydantic import BaseModel, Field, ConfigDict


class ScriptScene(BaseModel):
    id: str = Field(min_length=1, max_length=100)
    order: int = Field(ge=1)

    title: str = Field(min_length=1, max_length=255)
    purpose: str = Field(default="", max_length=2000)

    narration: str = Field(default="")
    visual_direction: str = Field(default="")
    animation_direction: str = Field(default="")

    on_screen_text: list[str] = Field(default_factory=list)

    duration_seconds: int = Field(default=30, ge=1, le=3600)
    transition: str = Field(default="cut", max_length=100)


class VideoScript(BaseModel):
    title: str = Field(min_length=1, max_length=255)

    introduction: str = Field(default="")
    learning_objectives: list[str] = Field(default_factory=list)

    estimated_duration_minutes: int = Field(default=1, ge=1, le=60)

    scenes: list[ScriptScene] = Field(min_length=1, max_length=30)

    conclusion: str = Field(default="")
    references: list[dict] = Field(default_factory=list)

    model_config = ConfigDict(extra="ignore")


class ScriptUpdateRequest(BaseModel):
    script: VideoScript


class SceneRegenerationRequest(BaseModel):
    instructions: str | None = Field(
        default=None,
        max_length=3000,
    )


class ScriptResponse(BaseModel):
    project_id: int
    script: VideoScript
    script_version: int
    script_approved: bool
