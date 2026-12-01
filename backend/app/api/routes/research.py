
import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.database.session import get_db
from app.models.project import Project
from app.models.user import User
from app.schemas.research import (
    DiscoverSourcesRequest,
    DiscoverSourcesResponse,
    ResearchSource,
    SynthesizeResearchRequest,
    SynthesizeResearchResponse,
    ResearchEvidence,
    ResearchReport,
)
from app.services.ollama import OllamaError
from app.services.research_service import (
    build_evidence,
    discover_sources,
    synthesize_research,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/research",
    tags=["Research"],
)


def _get_owned_project(
    project_id: int,
    current_user: User,
    db: Session,
) -> Project:
    project = (
        db.query(Project)
        .filter(
            Project.id == project_id,
            Project.owner_id == current_user.id,
        )
        .first()
    )

    if project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found.",
        )

    return project


def _require_stage_3(project: Project) -> None:
    if not project.ai_analysis_approved:
        raise HTTPException(
            status_code=409,
            detail="Approve the topic analysis before starting research.",
        )

    if not project.research_plan_approved:
        raise HTTPException(
            status_code=409,
            detail="Approve the research plan before starting research.",
        )


@router.post(
    "/discover-sources",
    response_model=DiscoverSourcesResponse,
)
async def discover_sources_route(
    payload: DiscoverSourcesRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _get_owned_project(
        payload.project_id,
        current_user,
        db,
    )

    _require_stage_3(project)

    query = (
        payload.query.strip()
        if payload.query
        else project.topic
    )

    if not query:
        raise HTTPException(
            status_code=422,
            detail="A research query is required.",
        )

    try:
        sources = await discover_sources(
            query,
            payload.limit,
        )

        validated_sources = [
            ResearchSource.model_validate(source)
            for source in sources
        ]

        return DiscoverSourcesResponse(
            sources=validated_sources
        )

    except HTTPException:
        raise

    except Exception as exc:
        logger.exception("Research source discovery failed")

        raise HTTPException(
            status_code=502,
            detail=f"Source discovery failed: {exc}",
        ) from exc


@router.post(
    "/synthesize",
    response_model=SynthesizeResearchResponse,
)
async def synthesize_route(
    payload: SynthesizeResearchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _get_owned_project(
        payload.project_id,
        current_user,
        db,
    )

    _require_stage_3(project)

    sources = project.research_sources or []

    if not sources:
        raise HTTPException(
            status_code=409,
            detail="Discover and save research sources first.",
        )

    source_ids = set(payload.source_ids)

    selected_sources = [
        source
        for source in sources
        if source.get("id") in source_ids
    ]

    if not selected_sources:
        raise HTTPException(
            status_code=422,
            detail="Select at least one research source.",
        )

    try:
        logger.info(
            "Starting research synthesis for project %s with %s sources",
            project.id,
            len(selected_sources),
        )

        evidence = build_evidence(selected_sources)

        logger.info(
            "Built %s evidence records for project %s",
            len(evidence),
            project.id,
        )

        report = await synthesize_research(
            topic=project.topic,
            analysis=project.ai_analysis or {},
            research_plan=project.research_plan or {},
            sources=selected_sources,
            evidence=evidence,
        )

        validated_report = ResearchReport.model_validate(report)

        validated_evidence = [
            ResearchEvidence.model_validate(item)
            for item in evidence
        ]

        logger.info(
            "Research synthesis completed successfully for project %s",
            project.id,
        )

        return SynthesizeResearchResponse(
            report=validated_report,
            evidence=validated_evidence,
        )

    except OllamaError as exc:
        logger.exception(
            "Ollama research synthesis failed for project %s",
            project.id,
        )

        raise HTTPException(
            status_code=503,
            detail=f"AI research synthesis failed: {exc}",
        ) from exc

    except Exception as exc:
        logger.exception(
            "Unexpected research synthesis failure for project %s",
            project.id,
        )

        raise HTTPException(
            status_code=500,
            detail=f"Research synthesis failed: {exc}",
        ) from exc
