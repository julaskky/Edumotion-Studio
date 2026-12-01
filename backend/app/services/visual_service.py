
from __future__ import annotations

import html
import uuid
from io import BytesIO
from pathlib import Path
from typing import Any

from PIL import Image
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.generated_asset import GeneratedAsset
from app.models.project import Project


class VisualProductionError(Exception):
    pass


def extract_storyboard_shots(storyboard: Any) -> list[dict[str, Any]]:
    if not storyboard:
        return []

    if hasattr(storyboard, "model_dump"):
        storyboard = storyboard.model_dump()
    elif hasattr(storyboard, "dict"):
        storyboard = storyboard.dict()

    if not isinstance(storyboard, (dict, list)):
        return []

    results: list[dict[str, Any]] = []

    def visit(value: Any, scene_id: str | None = None) -> None:
        if isinstance(value, list):
            for item in value:
                visit(item, scene_id)
            return

        if not isinstance(value, dict):
            return

        current_scene = value.get("scene_id") or value.get("id") or scene_id

        if value.get("visual_prompt") and (
            value.get("shot_number") is not None
            or value.get("id") is not None
            or value.get("shot_id") is not None
        ):
            shot_id = value.get("shot_id") or value.get("id")

            results.append({
                "shot_id": str(shot_id),
                "shot_number": value.get("shot_number"),
                "scene_id": str(current_scene) if current_scene else None,
                "visual_prompt": str(value["visual_prompt"]),
                "composition": value.get("composition"),
                "camera_direction": value.get("camera_direction"),
                "animation_direction": value.get("animation_direction"),
                "on_screen_text": value.get("on_screen_text"),
                "narration_focus": value.get("narration_focus"),
                "duration_seconds": value.get("duration_seconds"),
            })
            return

        for item in value.values():
            if isinstance(item, (dict, list)):
                visit(item, current_scene)

    visit(storyboard)

    unique: dict[str, dict[str, Any]] = {}

    for shot in results:
        unique[shot["shot_id"]] = shot

    shots = list(unique.values())

    # Ensure every shot has a usable sequential number.
    for index, shot in enumerate(shots, start=1):
        if not shot.get("shot_number"):
            shot["shot_number"] = index

    return shots


def project_visual_directory(project_id: int) -> Path:
    root = Path(settings.STORAGE_DIR).resolve()
    directory = (root / "projects" / str(project_id) / "visuals").resolve()

    if root not in directory.parents:
        raise VisualProductionError("Invalid project storage directory.")

    directory.mkdir(parents=True, exist_ok=True)
    return directory


def validate_image(content: bytes) -> tuple[str, int, int]:
    try:
        image = Image.open(BytesIO(content))
        image.verify()

        image = Image.open(BytesIO(content))
        width, height = image.size
        image_format = (image.format or "").upper()

        mime_types = {
            "PNG": ("image/png", ".png"),
            "JPEG": ("image/jpeg", ".jpg"),
            "WEBP": ("image/webp", ".webp"),
        }

        if image_format not in mime_types:
            raise VisualProductionError(
                "Only PNG, JPEG, and WebP images are supported."
            )

        mime, _ = mime_types[image_format]
        return mime, width, height

    except VisualProductionError:
        raise
    except Exception as exc:
        raise VisualProductionError(
            "The uploaded or generated file is not a valid image."
        ) from exc


def save_visual_asset(
    db: Session,
    project: Project,
    shot: dict[str, Any],
    content: bytes,
    provider: str,
    prompt: str,
    source: str = "generated",
) -> GeneratedAsset:
    mime_type, width, height = validate_image(content)

    extension = {
        "image/png": ".png",
        "image/jpeg": ".jpg",
        "image/webp": ".webp",
    }[mime_type]

    filename = f"shot_{uuid.uuid4().hex[:16]}{extension}"
    destination = project_visual_directory(project.id) / filename
    destination.write_bytes(content)

    metadata = {
        "shot_id": str(shot["shot_id"]),
        "shot_number": shot.get("shot_number"),
        "scene_id": shot.get("scene_id"),
        "provider": provider,
        "source": source,
        "prompt": prompt,
        "width": width,
        "height": height,
        "selected": False,
    }

    asset = GeneratedAsset(
        project_id=project.id,
        asset_type="visual",
        filename=filename,
        storage_path=str(destination),
        mime_type=mime_type,
        file_size=len(content),
        metadata_json=metadata,
    )

    db.add(asset)
    db.commit()
    db.refresh(asset)
    return asset


def save_graphic_asset(
    db: Session,
    project: Project,
    shot: dict[str, Any],
) -> GeneratedAsset:
    """
    Create a self-contained educational SVG graphic.
    This requires no image API, model download, or manual upload.
    """

    prompt = str(shot.get("visual_prompt") or "Educational visual")

    title = prompt.strip()
    if len(title) > 100:
        title = title[:97].rsplit(" ", 1)[0] + "..."

    subtitle = str(
        shot.get("narration_focus")
        or shot.get("on_screen_text")
        or "Explore the key concept"
    )

    title = html.escape(title)
    subtitle = html.escape(subtitle[:150])

    shot_number = html.escape(str(shot.get("shot_number") or ""))

    labels = [
        str(shot.get("on_screen_text") or "Key concept"),
        str(shot.get("composition") or "Visual explanation"),
        str(shot.get("animation_direction") or "Motion and interaction"),
    ]

    labels = [html.escape(label[:55]) for label in labels]

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg"
    width="1280" height="720" viewBox="0 0 1280 720">
    <defs>
      <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#10172e"/>
        <stop offset="100%" stop-color="#25204b"/>
      </linearGradient>
      <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#8b5cf6"/>
        <stop offset="100%" stop-color="#22d3ee"/>
      </linearGradient>
      <filter id="glow">
        <feGaussianBlur stdDeviation="14"/>
      </filter>
    </defs>

    <rect width="1280" height="720" fill="url(#background)"/>
    <circle cx="1040" cy="180" r="160" fill="#8b5cf6"
            opacity=".12" filter="url(#glow)"/>
    <circle cx="190" cy="590" r="170" fill="#22d3ee"
            opacity=".09" filter="url(#glow)"/>

    <rect x="65" y="65" width="1150" height="590" rx="30"
          fill="#ffffff" opacity=".035"
          stroke="#ffffff" stroke-opacity=".12"/>

    <text x="105" y="125" fill="#a78bfa"
          font-family="Arial,sans-serif" font-size="22"
          font-weight="bold">EDUMOTION STUDIO</text>

    <text x="105" y="175" fill="#94a3b8"
          font-family="Arial,sans-serif" font-size="16">
      EDUCATIONAL VISUAL • SHOT {shot_number}
    </text>

    <text x="105" y="265" fill="#ffffff"
          font-family="Arial,sans-serif" font-size="37"
          font-weight="bold">{title}</text>

    <text x="105" y="320" fill="#cbd5e1"
          font-family="Arial,sans-serif" font-size="21">
      {subtitle}
    </text>

    <path d="M105 375 H1175" stroke="url(#accent)"
          stroke-width="3" opacity=".8"/>

    <circle cx="230" cy="490" r="65" fill="#8b5cf6" opacity=".2"/>
    <circle cx="230" cy="490" r="43" fill="none"
            stroke="#a78bfa" stroke-width="3"/>
    <circle cx="230" cy="490" r="13" fill="#c4b5fd"/>

    <circle cx="640" cy="490" r="65" fill="#22d3ee" opacity=".15"/>
    <circle cx="640" cy="490" r="43" fill="none"
            stroke="#67e8f9" stroke-width="3"/>
    <circle cx="640" cy="490" r="13" fill="#67e8f9"/>

    <circle cx="1050" cy="490" r="65" fill="#8b5cf6" opacity=".2"/>
    <circle cx="1050" cy="490" r="43" fill="none"
            stroke="#a78bfa" stroke-width="3"/>
    <circle cx="1050" cy="490" r="13" fill="#c4b5fd"/>

    <path d="M275 490 H595 M685 490 H1005"
          stroke="url(#accent)" stroke-width="4"
          stroke-linecap="round" stroke-dasharray="10 12"/>

    <text x="230" y="590" text-anchor="middle"
          fill="#e2e8f0" font-family="Arial,sans-serif"
          font-size="17">{labels[0]}</text>

    <text x="640" y="590" text-anchor="middle"
          fill="#e2e8f0" font-family="Arial,sans-serif"
          font-size="17">{labels[1]}</text>

    <text x="1050" y="590" text-anchor="middle"
          fill="#e2e8f0" font-family="Arial,sans-serif"
          font-size="17">{labels[2]}</text>

    <text x="105" y="625" fill="#64748b"
          font-family="Arial,sans-serif" font-size="13">
      Automatically generated vector graphic
    </text>
    </svg>
    """

    content = svg.encode("utf-8")
    filename = f"graphic_{uuid.uuid4().hex[:16]}.svg"
    destination = project_visual_directory(project.id) / filename
    destination.write_bytes(content)

    metadata = {
        "shot_id": str(shot["shot_id"]),
        "shot_number": shot.get("shot_number"),
        "scene_id": shot.get("scene_id"),
        "provider": "local_svg",
        "source": "generated_graphic",
        "prompt": prompt,
        "width": 1280,
        "height": 720,
        "selected": True,
    }

    # Automatically select the new graphic for this shot.
    existing_assets = get_visual_assets(db, project.id)

    for existing in existing_assets:
        existing_metadata = dict(existing.metadata_json or {})
        if str(existing_metadata.get("shot_id", "")) == str(shot["shot_id"]):
            existing_metadata["selected"] = False
            existing.metadata_json = existing_metadata

    asset = GeneratedAsset(
        project_id=project.id,
        asset_type="visual",
        filename=filename,
        storage_path=str(destination),
        mime_type="image/svg+xml",
        file_size=len(content),
        metadata_json=metadata,
    )

    db.add(asset)
    db.commit()
    db.refresh(asset)

    return asset


def get_project_shot(project: Project, shot_id: str) -> dict[str, Any]:
    shots = extract_storyboard_shots(project.storyboard)

    for shot in shots:
        if shot["shot_id"] == str(shot_id):
            return shot

    raise VisualProductionError(
        f"Storyboard shot '{shot_id}' was not found."
    )


def get_visual_assets(
    db: Session,
    project_id: int,
) -> list[GeneratedAsset]:
    return (
        db.query(GeneratedAsset)
        .filter(
            GeneratedAsset.project_id == project_id,
            GeneratedAsset.asset_type == "visual",
        )
        .order_by(GeneratedAsset.created_at.desc())
        .all()
    )


def select_visual_asset(
    db: Session,
    project: Project,
    asset: GeneratedAsset,
) -> None:
    metadata = dict(asset.metadata_json or {})
    shot_id = str(metadata.get("shot_id", ""))

    if not shot_id:
        raise VisualProductionError(
            "This asset is not linked to a storyboard shot."
        )

    get_project_shot(project, shot_id)

    assets = get_visual_assets(db, project.id)

    for item in assets:
        item_metadata = dict(item.metadata_json or {})

        if str(item_metadata.get("shot_id", "")) == shot_id:
            item_metadata["selected"] = item.id == asset.id
            item.metadata_json = item_metadata

    project.visuals_approved = False
    db.commit()
