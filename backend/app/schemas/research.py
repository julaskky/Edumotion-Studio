from pydantic import BaseModel, Field


class ResearchSource(BaseModel):
    id: str
    provider: str
    title: str
    authors: list[str] = Field(default_factory=list)
    publication_date: str | None = None
    journal: str | None = None
    doi: str | None = None
    url: str | None = None
    abstract: str | None = None
    source_type: str = "scholarly"
    relevance: str | None = None


class ResearchEvidence(BaseModel):
    id: str
    source_id: str
    evidence_type: str
    statement: str
    basis: str
    confidence: str


class DiscoverSourcesRequest(BaseModel):
    project_id: int
    query: str | None = Field(
        default=None,
        max_length=1000,
    )
    limit: int = Field(
        default=8,
        ge=3,
        le=15,
    )


class DiscoverSourcesResponse(BaseModel):
    sources: list[ResearchSource]


class SynthesizeResearchRequest(BaseModel):
    project_id: int
    source_ids: list[str] = Field(
        min_length=1,
        max_length=15,
    )


class ResearchSection(BaseModel):
    heading: str
    content: str
    source_ids: list[str] = Field(default_factory=list)


class ResearchReport(BaseModel):
    title: str
    executive_summary: str
    sections: list[ResearchSection]
    key_findings: list[str]
    evidence_gaps: list[str]
    limitations: list[str]
    references: list[str]


class SynthesizeResearchResponse(BaseModel):
    report: ResearchReport
    evidence: list[ResearchEvidence]