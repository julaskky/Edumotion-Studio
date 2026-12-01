
import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.database.session import get_db
from app.models.project import Project
from app.models.user import User
from app.schemas.script import (
    SceneRegenerationRequest,
    ScriptResponse,
    ScriptUpdateRequest,
)
from app.services.ollama import OllamaError
from app.services.script_service import (
    generate_script,
    regenerate_script_scene,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/scripts",
    tags=["Stage 5 - Scriptwriting"],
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


def _require_previous_stages(project: Project) -> None:
    if not project.ai_analysis_approved:
        raise HTTPException(
            status_code=409,
            detail="Approve the AI topic analysis before generating a script.",
        )

    if not project.research_plan_approved:
        raise HTTPException(
            status_code=409,
            detail="Approve the research plan before generating a script.",
        )

    if not project.research_approved:
        raise HTTPException(
            status_code=409,
            detail="Approve the research report before generating a script.",
        )

    if not project.research_report:
        raise HTTPException(
            status_code=409,
            detail="A completed research report is required for scriptwriting.",
        )


def _response(project: Project) -> ScriptResponse:
    if not project.script:
        raise HTTPException(
            status_code=404,
            detail="No script has been generated for this project.",
        )

    return ScriptResponse(
        project_id=project.id,
        script=project.script,
        script_version=project.script_version,
        script_approved=project.script_approved,
    )


def _save_script(
    project: Project,
    script: dict,
    db: Session,
) -> None:
    project.script = script
    project.script_version = (project.script_version or 0) + 1
    project.script_approved = False

    try:
        db.commit()
        db.refresh(project)
    except Exception:
        db.rollback()
        logger.exception(
            "Failed to save script for project %s",
            project.id,
        )
        raise HTTPException(
            status_code=500,
            detail="The script could not be saved. Please try again.",
        )


@router.post(
    "/projects/{project_id}/generate",
    response_model=ScriptResponse,
)
async def generate_script_route(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _get_owned_project(
        project_id,
        current_user,
        db,
    )

    _require_previous_stages(project)

    try:
        logger.info(
            "Generating video script for project %s",
            project.id,
        )

        script = await generate_script(project)

        _save_script(
            project,
            script,
            db,
        )

        logger.info(
            "Script generated and saved for project %s, version %s",
            project.id,
            project.script_version,
        )

        return _response(project)

    except HTTPException:
        raise

    except OllamaError as exc:
        logger.exception(
            "Ollama script generation failed for project %s",
            project.id,
        )

        raise HTTPException(
            status_code=503,
            detail=f"AI script generation failed: {exc}",
        ) from exc

    except Exception as exc:
        logger.exception(
            "Unexpected script generation failure for project %s",
            project.id,
        )

        raise HTTPException(
            status_code=500,
            detail="Script generation failed. Please try again.",
        ) from exc


@router.patch(
    "/projects/{project_id}",
    response_model=ScriptResponse,
)
def update_script_route(
    project_id: int,
    payload: ScriptUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _get_owned_project(
        project_id,
        current_user,
        db,
    )

    _require_previous_stages(project)

    script = payload.script.model_dump()

    if not script.get("scenes"):
        raise HTTPException(
            status_code=422,
            detail="The script must contain at least one scene.",
        )

    _save_script(
        project,
        script,
        db,
    )

    logger.info(
        "Script updated for project %s, version %s",
        project.id,
        project.script_version,
    )

    return _response(project)


@router.post(
    "/projects/{project_id}/scenes/{scene_id}/regenerate",
    response_model=ScriptResponse,
)
async def regenerate_scene_route(
    project_id: int,
    scene_id: str,
    payload: SceneRegenerationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _get_owned_project(
        project_id,
        current_user,
        db,
    )

    _require_previous_stages(project)

    if not project.script:
        raise HTTPException(
            status_code=409,
            detail="Generate a video script before regenerating a scene.",
        )

    scenes = project.script.get("scenes", [])

    if not isinstance(scenes, list):
        raise HTTPException(
            status_code=500,
            detail="The saved script has an invalid scene structure.",
        )

    scene_index = next(
        (
            index
            for index, scene in enumerate(scenes)
            if isinstance(scene, dict)
            and str(scene.get("id")) == scene_id
        ),
        None,
    )

    if scene_index is None:
        raise HTTPException(
            status_code=404,
            detail="The requested scene was not found.",
        )

    current_scene = scenes[scene_index]

    try:
        logger.info(
            "Regenerating scene %s for project %s",
            scene_id,
            project.id,
        )

        regenerated_scene = await regenerate_script_scene(
            project=project,
            scene=current_scene,
            instructions=payload.instructions,
        )

        updated_script = dict(project.script)
        updated_scenes = list(scenes)

        updated_scenes[scene_index] = regenerated_scene
        updated_script["scenes"] = updated_scenes

        _save_script(
            project,
            updated_script,
            db,
        )

        logger.info(
            "Scene %s regenerated for project %s",
            scene_id,
            project.id,
        )

        return _response(project)

    except HTTPException:
        raise

    except OllamaError as exc:
        logger.exception(
            "Ollama scene regeneration failed for project %s",
            project.id,
        )

        raise HTTPException(
            status_code=503,
            detail=f"AI scene regeneration failed: {exc}",
        ) from exc

    except Exception as exc:
        logger.exception(
            "Unexpected scene regeneration failure for project %s",
            project.id,
        )

        raise HTTPException(
            status_code=500,
            detail="Scene regeneration failed. Please try again.",
        ) from exc


@router.post(
    "/projects/{project_id}/approve",
    response_model=ScriptResponse,
)
def approve_script_route(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _get_owned_project(
        project_id,
        current_user,
        db,
    )

    _require_previous_stages(project)

    if not project.script:
        raise HTTPException(
            status_code=409,
            detail="Generate and save a script before approving it.",
        )

    scenes = project.script.get("scenes", [])

    if not isinstance(scenes, list) or not scenes:
        raise HTTPException(
            status_code=422,
            detail="The script must contain at least one scene.",
        )

    for index, scene in enumerate(scenes, start=1):
        if not isinstance(scene, dict):
            raise HTTPException(
                status_code=422,
                detail=f"Scene {index} has an invalid structure.",
            )

        if not str(scene.get("narration", "")).strip():
            raise HTTPException(
                status_code=422,
                detail=f"Scene {index} is missing its narration.",
            )

        if not str(scene.get("visual_direction", "")).strip():
            raise HTTPException(
                status_code=422,
                detail=f"Scene {index} is missing its visual direction.",
            )

    project.script_approved = True

    try:
        db.commit()
        db.refresh(project)
    except Exception as exc:
        db.rollback()

        logger.exception(
            "Failed to approve script for project %s",
            project.id,
        )

        raise HTTPException(
            status_code=500,
            detail="The script could not be approved. Please try again.",
        ) from exc

    logger.info(
        "Script approved for project %s",
        project.id,
    )

    return _response(project)
