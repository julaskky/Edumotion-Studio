from fastapi import APIRouter, Depends, HTTPException, status

from app.api.dependencies import get_current_user
from app.models.user import User
from app.schemas.ai import (
    ResearchPlanRequest,
    ResearchPlanResponse,
    TopicAnalysisRequest,
    TopicAnalysisResponse,
)
from app.services.ai_service import (
    analyze_topic,
    create_research_plan,
)
from app.services.ollama import OllamaError


router = APIRouter(
    prefix="/ai",
    tags=["AI"],
)


@router.post(
    "/analyze-topic",
    response_model=TopicAnalysisResponse,
)
async def analyze_topic_route(
    payload: TopicAnalysisRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        return await analyze_topic(payload)

    except OllamaError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Topic analysis failed: {exc}",
        ) from exc


@router.post(
    "/research-plan",
    response_model=ResearchPlanResponse,
)
async def research_plan_route(
    payload: ResearchPlanRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        return await create_research_plan(payload)

    except OllamaError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Research planning failed: {exc}",
        ) from exc