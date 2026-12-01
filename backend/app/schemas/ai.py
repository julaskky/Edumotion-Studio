from pydantic import BaseModel, Field


class TopicAnalysisRequest(BaseModel):
    topic: str = Field(min_length=3, max_length=2000)
    subject: str | None = Field(default=None, max_length=150)
    target_audience: str | None = Field(default=None, max_length=150)
    target_duration_minutes: int = Field(default=10, ge=1, le=60)
    video_style: str = Field(default="documentary", max_length=50)


class TopicAnalysisResponse(BaseModel):
    title: str
    subject: str
    subtopic: str
    educational_level: str
    target_audience: str
    complexity: str

    key_concepts: list[str]
    learning_objectives: list[str]

    suggested_structure: list[str]
    research_questions: list[str]

    scope: str
    notes: list[str]


class ResearchPlanRequest(BaseModel):
    topic: str = Field(min_length=3, max_length=2000)
    subject: str | None = Field(default=None, max_length=150)
    target_audience: str | None = Field(default=None, max_length=150)
    educational_level: str | None = Field(default=None, max_length=150)
    target_duration_minutes: int = Field(default=10, ge=1, le=60)


class ResearchPlanResponse(BaseModel):
    topic: str
    research_questions: list[str]
    methodology: list[str]
    data_requirements: list[str]
    analysis_strategy: list[str]
    validation_strategy: list[str]
    expected_outputs: list[str]
    risks_and_limitations: list[str]