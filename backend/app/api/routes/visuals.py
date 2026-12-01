
from __future__ import annotations

from pathlib import Path
from typing import Any

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
    status,
)
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.config import settings
from app.database.session import get_db
from app.models.generated_asset import GeneratedAsset
from app.models.project import Project
from app.models.user import User
from app.services.image_providers import image_provider, ImageProviderError
from app.services.visual_service import (
    VisualProductionError,
    extract_storyboard_shots,
    get_project_shot,
    get_visual_assets,
    save_visual_asset,
    save_graphic_asset,
    select_visual_asset,
)


router = APIRouter(prefix="/visuals", tags=["Stage 7 - Visual Production"])


def get_owned_project(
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
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )

    return project


def require_approved_storyboard(project: Project) -> None:
    if not project.storyboard or not project.storyboard_approved:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Approve the storyboard before starting visual production.",
        )


def asset_to_dict(asset: GeneratedAsset) -> dict[str, Any]:
    metadata = dict(asset.metadata_json or {})

    return {
        "id": asset.id,
        "project_id": asset.project_id,
        "asset_type": asset.asset_type,
        "filename": asset.filename,
        "mime_type": asset.mime_type,
        "file_size": asset.file_size,
        "created_at": asset.created_at.isoformat() if asset.created_at else None,
        "shot_id": metadata.get("shot_id"),
        "shot_number": metadata.get("shot_number"),
        "scene_id": metadata.get("scene_id"),
        "provider": metadata.get("provider"),
        "source": metadata.get("source"),
        "prompt": metadata.get("prompt"),
        "width": metadata.get("width"),
        "height": metadata.get("height"),
        "selected": bool(metadata.get("selected", False)),
        "url": f"/api/v1/visuals/assets/{asset.id}/file",
    }


def build_prompt(shot: dict[str, Any]) -> str:
    parts = [
        "Create a high-quality educational video frame.",
        "The image must clearly communicate the visual idea.",
        "Use professional educational documentary cinematography.",
        "Use coherent composition, realistic lighting, and clear visual hierarchy.",
        "Do not include watermarks, logos, subtitles, or random text.",
        f"Visual description: {shot['visual_prompt']}",
    ]

    for key, label in (
        ("composition", "Composition"),
        ("camera_direction", "Camera direction"),
        ("animation_direction", "Animation direction"),
        ("on_screen_text", "On-screen text"),
        ("narration_focus", "Narration context"),
    ):
        value = shot.get(key)
        if value:
            parts.append(f"{label}: {value}")

    return "\n".join(parts)


async def generate_shot_asset(
    db: Session,
    project: Project,
    shot: dict[str, Any],
) -> GeneratedAsset:
    """
    Use an external image provider when configured.
    Otherwise, generate a local SVG graphic automatically.
    """

    provider_status = image_provider.provider_status()

    if provider_status.get("available"):
        prompt = build_prompt(shot)

        try:
            content, mime_type, provider = await image_provider.generate(
                prompt=prompt,
                width=1024,
                height=1024,
            )

            return save_visual_asset(
                db=db,
                project=project,
                shot=shot,
                content=content,
                provider=provider,
                prompt=prompt,
                source="generated",
            )

        except ImageProviderError:
            # Keep the production workflow usable without the external API.
            pass

    return save_graphic_asset(
        db=db,
        project=project,
        shot=shot,
    )


@router.get("/providers")
def get_provider_status(
    current_user: User = Depends(get_current_user),
):
    return image_provider.provider_status()


@router.get("/projects/{project_id}")
def get_visual_workspace(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = get_owned_project(project_id, current_user, db)
    shots = extract_storyboard_shots(project.storyboard)
    assets = get_visual_assets(db, project.id)

    selected_by_shot: dict[str, int] = {}

    for asset in assets:
        metadata = asset.metadata_json or {}

        if metadata.get("selected"):
            selected_by_shot[str(metadata.get("shot_id"))] = asset.id

    shot_results = []

    for shot in shots:
        shot_assets = [
            asset_to_dict(asset)
            for asset in assets
            if str((asset.metadata_json or {}).get("shot_id"))
            == shot["shot_id"]
        ]

        shot_results.append({
            **shot,
            "selected_asset_id": selected_by_shot.get(shot["shot_id"]),
            "assets": shot_assets,
        })

    selected_count = len(selected_by_shot)

    return {
        "project_id": project.id,
        "storyboard_approved": bool(project.storyboard_approved),
        "visuals_approved": bool(project.visuals_approved),
        "visuals_version": project.visuals_version,
        "total_shots": len(shots),
        "completed_shots": selected_count,

        # Approval is possible even when no visual assets exist.
        "ready_for_approval": bool(shots),

        "provider": image_provider.provider_status(),
        "shots": shot_results,
    }


@router.post("/projects/{project_id}/generate")
async def generate_all_visuals(
    project_id: int,
    force: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = get_owned_project(project_id, current_user, db)
    require_approved_storyboard(project)

    shots = extract_storyboard_shots(project.storyboard)

    if not shots:
        raise HTTPException(
            status_code=400,
            detail="The approved storyboard contains no usable shots.",
        )

    existing_assets = get_visual_assets(db, project.id)

    selected_shots = {
        str((asset.metadata_json or {}).get("shot_id"))
        for asset in existing_assets
        if (asset.metadata_json or {}).get("selected")
    }

    results = []

    for shot in shots:
        if not force and shot["shot_id"] in selected_shots:
            results.append({
                "shot_id": shot["shot_id"],
                "status": "skipped",
                "reason": "A selected visual already exists.",
            })
            continue

        try:
            asset = await generate_shot_asset(db, project, shot)

            results.append({
                "shot_id": shot["shot_id"],
                "status": "generated",
                "asset": asset_to_dict(asset),
            })

        except Exception as exc:
            db.rollback()

            results.append({
                "shot_id": shot["shot_id"],
                "status": "failed",
                "error": str(exc),
            })

    project.visuals_approved = False
    db.commit()

    return {
        "project_id": project.id,
        "total_shots": len(shots),
        "generated": sum(item["status"] == "generated" for item in results),
        "skipped": sum(item["status"] == "skipped" for item in results),
        "failed": sum(item["status"] == "failed" for item in results),
        "results": results,
    }


@router.post("/projects/{project_id}/shots/{shot_id}/generate")
async def regenerate_shot_visual(
    project_id: int,
    shot_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = get_owned_project(project_id, current_user, db)
    require_approved_storyboard(project)

    try:
        shot = get_project_shot(project, shot_id)
        asset = await generate_shot_asset(db, project, shot)

        project.visuals_approved = False
        db.commit()

        return asset_to_dict(asset)

    except (ImageProviderError, VisualProductionError) as exc:
        db.rollback()
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/projects/{project_id}/shots/{shot_id}/upload")
async def upload_shot_visual(
    project_id: int,
    shot_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = get_owned_project(project_id, current_user, db)
    require_approved_storyboard(project)

    try:
        shot = get_project_shot(project, shot_id)
    except VisualProductionError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    allowed_types = {"image/png", "image/jpeg", "image/webp"}

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Upload a PNG, JPEG, or WebP image.",
        )

    max_bytes = settings.IMAGE_MAX_UPLOAD_MB * 1024 * 1024
    content = await file.read(max_bytes + 1)

    if len(content) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Image exceeds the {settings.IMAGE_MAX_UPLOAD_MB} MB upload limit.",
        )

    try:
        asset = save_visual_asset(
            db=db,
            project=project,
            shot=shot,
            content=content,
            provider="upload",
            prompt=shot["visual_prompt"],
            source="uploaded",
        )

        project.visuals_approved = False
        db.commit()

        return asset_to_dict(asset)

    except VisualProductionError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/projects/{project_id}/assets/{asset_id}/select")
def select_asset(
    project_id: int,
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = get_owned_project(project_id, current_user, db)
    require_approved_storyboard(project)

    asset = (
        db.query(GeneratedAsset)
        .filter(
            GeneratedAsset.id == asset_id,
            GeneratedAsset.project_id == project.id,
            GeneratedAsset.asset_type == "visual",
        )
        .first()
    )

    if not asset:
        raise HTTPException(status_code=404, detail="Visual asset not found.")

    try:
        select_visual_asset(db, project, asset)
        db.refresh(asset)
        return asset_to_dict(asset)

    except VisualProductionError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/projects/{project_id}/approve")
def approve_visual_production(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = get_owned_project(project_id, current_user, db)
    require_approved_storyboard(project)

    shots = extract_storyboard_shots(project.storyboard)

    if not shots:
        raise HTTPException(
            status_code=400,
            detail="There are no storyboard shots.",
        )

    # Visual assets are optional. The next production stage can use
    # text, shapes, diagrams, and motion graphics instead.
    project.visuals_approved = True
    project.visuals_version = (project.visuals_version or 0) + 1

    db.commit()
    db.refresh(project)

    return {
        "message": "Visual production approved.",
        "visuals_approved": True,
        "visuals_version": project.visuals_version,
        "completed_shots": len(shots),
        "selected_visuals": sum(
            1
            for asset in get_visual_assets(db, project.id)
            if (asset.metadata_json or {}).get("selected")
        ),
        "visuals_required": False,
    }


@router.get("/assets/{asset_id}/file")
def get_visual_file(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    asset = (
        db.query(GeneratedAsset)
        .join(Project, Project.id == GeneratedAsset.project_id)
        .filter(
            GeneratedAsset.id == asset_id,
            GeneratedAsset.asset_type == "visual",
            Project.owner_id == current_user.id,
        )
        .first()
    )

    if not asset:
        raise HTTPException(status_code=404, detail="Visual asset not found.")

    path = Path(asset.storage_path).resolve()

    if not path.is_file():
        raise HTTPException(status_code=404, detail="Visual file is missing.")

    return FileResponse(
        path=str(path),
        media_type=asset.mime_type or "application/octet-stream",
        filename=asset.filename,
    )
