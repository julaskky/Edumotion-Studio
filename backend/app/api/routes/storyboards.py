import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.database.session import get_db
from app.models.project import Project
from app.models.user import User
from app.schemas.storyboard import (
    StoryboardResponse,
    StoryboardUpdateRequest,
    VideoStoryboard,
)
from app.services.ollama import OllamaError
from app.services.storyboard_service import (
    generate_storyboard,
)


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/storyboards",
    tags=["Stage 6 - Storyboarding"],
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

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found.",
        )

    return project


def _require_script_approved(
    project: Project,
) -> None:
    if not project.script:
        raise HTTPException(
            status_code=400,
            detail="A video script must be generated before creating a storyboard.",
        )

    if not project.script_approved:
        raise HTTPException(
            status_code=400,
            detail="The video script must be approved before creating a storyboard.",
        )


def _response(project: Project) -> StoryboardResponse:
    if not project.storyboard:
        raise HTTPException(
            status_code=404,
            detail="Storyboard not found.",
        )

    return StoryboardResponse(
        project_id=project.id,
        storyboard=project.storyboard,
        storyboard_version=project.storyboard_version,
        storyboard_approved=project.storyboard_approved,
    )


@router.post(
    "/projects/{project_id}/generate",
    response_model=StoryboardResponse,
)
async def generate_storyboard_route(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _get_owned_project(
        project_id,
        current_user,
        db,
    )

    _require_script_approved(project)

    logger.info(
        "Generating storyboard for project %s",
        project_id,
    )

    try:
        storyboard = await generate_storyboard(project)
    except OllamaError as exc:
        logger.exception(
            "Ollama storyboard generation failed for project %s",
            project_id,
        )
        raise HTTPException(
            status_code=503,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        logger.exception(
            "Storyboard generation failed for project %s",
            project_id,
        )
        raise HTTPException(
            status_code=500,
            detail=f"Unable to generate storyboard: {exc}",
        ) from exc

    project.storyboard = storyboard
    project.storyboard_version = (
        project.storyboard_version + 1
    )
    project.storyboard_approved = False

    db.commit()
    db.refresh(project)

    return _response(project)


@router.patch(
    "/projects/{project_id}",
    response_model=StoryboardResponse,
)
async def update_storyboard_route(
    project_id: int,
    payload: StoryboardUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _get_owned_project(
        project_id,
        current_user,
        db,
    )

    _require_script_approved(project)

    project.storyboard = payload.storyboard.model_dump(
        mode="json"
    )

    project.storyboard_version = (
        project.storyboard_version + 1
    )

    project.storyboard_approved = False

    db.commit()
    db.refresh(project)

    return _response(project)


@router.post(
    "/projects/{project_id}/approve",
    response_model=StoryboardResponse,
)
async def approve_storyboard_route(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _get_owned_project(
        project_id,
        current_user,
        db,
    )

    _require_script_approved(project)

    if not project.storyboard:
        raise HTTPException(
            status_code=400,
            detail="Generate a storyboard before approving it.",
        )

    try:
        storyboard = VideoStoryboard.model_validate(
            project.storyboard
        )
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Storyboard is invalid: {exc}",
        ) from exc

    if not storyboard.scenes:
        raise HTTPException(
            status_code=400,
            detail="Storyboard must contain at least one scene.",
        )

    for scene in storyboard.scenes:
        if not scene.shots:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Storyboard scene '{scene.title}' "
                    "must contain at least one shot."
                ),
            )

        for shot in scene.shots:
            if not shot.visual_prompt.strip():
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Storyboard shot {shot.shot_number} "
                        f"in '{scene.title}' needs a visual prompt."
                    ),
                )

    project.storyboard = storyboard.model_dump(
        mode="json"
    )
    project.storyboard_approved = True

    db.commit()
    db.refresh(project)

    return _response(project)