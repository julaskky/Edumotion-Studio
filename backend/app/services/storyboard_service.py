
from __future__ import annotations

import json
import uuid
from typing import Any

from app.models.project import Project
from app.services.ollama import OllamaError, ollama_service


def _text(value: Any) -> str:
    if value is None:
        return ""

    if isinstance(value, str):
        return value.strip()

    return str(value).strip()


def _limited_text(value: Any, limit: int) -> str:
    return _text(value)[:limit]


def _string_list(value: Any) -> list[str]:
    if not isinstance(value, list):
        return []

    result: list[str] = []

    for item in value:
        item_text = _text(item)

        if item_text:
            result.append(item_text)

    return result


def _compact_script(project: Project) -> dict[str, Any]:
    script = project.script

    if not isinstance(script, dict):
        raise ValueError(
            "Project does not contain a valid video script."
        )

    scenes = script.get("scenes")

    if not isinstance(scenes, list) or not scenes:
        raise ValueError(
            "The approved script does not contain any scenes."
        )

    compact_scenes: list[dict[str, Any]] = []

    for scene in scenes[:20]:
        if not isinstance(scene, dict):
            continue

        compact_scenes.append(
            {
                "id": _limited_text(scene.get("id"), 100),
                "order": scene.get("order"),
                "title": _limited_text(scene.get("title"), 200),
                "purpose": _limited_text(scene.get("purpose"), 400),
                "narration": _limited_text(
                    scene.get("narration"), 1800
                ),
                "visual_direction": _limited_text(
                    scene.get("visual_direction"), 600
                ),
                "animation_direction": _limited_text(
                    scene.get("animation_direction"), 400
                ),
                "on_screen_text": _string_list(
                    scene.get("on_screen_text")
                )[:5],
                "duration_seconds": scene.get(
                    "duration_seconds", 30
                ),
                "transition": _limited_text(
                    scene.get("transition"), 100
                ),
            }
        )

    if not compact_scenes:
        raise ValueError(
            "The approved script contains no valid scenes."
        )

    return {
        "title": _limited_text(script.get("title"), 255),
        "introduction": _limited_text(
            script.get("introduction"), 1000
        ),
        "learning_objectives": _string_list(
            script.get("learning_objectives")
        )[:8],
        "scenes": compact_scenes,
        "conclusion": _limited_text(
            script.get("conclusion"), 1000
        ),
    }


def _normalize_shot(
    raw: Any,
    shot_number: int = 1,
) -> dict[str, Any]:
    if not isinstance(raw, dict):
        raw = {}

    try:
        duration = int(
            raw.get("duration_seconds", 10) or 10
        )
    except (TypeError, ValueError):
        duration = 10

    return {
        "id": (
            _text(raw.get("id"))
            or f"shot-{uuid.uuid4().hex[:8]}"
        ),
        "shot_number": shot_number,
        "visual_prompt": _text(
            raw.get("visual_prompt")
        ),
        "composition": _text(
            raw.get("composition")
        ),
        "camera_direction": _text(
            raw.get("camera_direction")
        ),
        "animation_direction": _text(
            raw.get("animation_direction")
        ),
        "on_screen_text": _string_list(
            raw.get("on_screen_text")
        ),
        "narration_focus": _text(
            raw.get("narration_focus")
        ),
        "duration_seconds": max(
            1,
            min(duration, 3600),
        ),
        "assets": _string_list(
            raw.get("assets")
        ),
    }


def _normalize_scene(
    raw: Any,
    fallback_scene: dict[str, Any],
    scene_index: int,
) -> dict[str, Any]:
    if not isinstance(raw, dict):
        raw = {}

    script_scene_id = (
        _text(fallback_scene.get("id"))
        or f"script-scene-{scene_index}"
    )

    raw_shots = raw.get("shots")

    if not isinstance(raw_shots, list):
        raw_shots = []

    shots = [
        _normalize_shot(shot, index + 1)
        for index, shot in enumerate(raw_shots[:3])
    ]

    if not shots:
        shots = [
            _normalize_shot(
                {
                    "visual_prompt": _text(
                        fallback_scene.get("visual_direction")
                    ),
                    "composition": (
                        "Clear educational composition "
                        "with the main subject prominently visible."
                    ),
                    "camera_direction": "Static medium shot",
                    "animation_direction": _text(
                        fallback_scene.get("animation_direction")
                    ),
                    "on_screen_text": _string_list(
                        fallback_scene.get("on_screen_text")
                    ),
                    "narration_focus": _text(
                        fallback_scene.get("narration")
                    ),
                    "duration_seconds": fallback_scene.get(
                        "duration_seconds", 10
                    ),
                },
                1,
            )
        ]

    for shot in shots:
        if not shot["visual_prompt"]:
            shot["visual_prompt"] = _text(
                fallback_scene.get("visual_direction")
            )

        if not shot["narration_focus"]:
            shot["narration_focus"] = _text(
                fallback_scene.get("narration")
            )

        if not shot["animation_direction"]:
            shot["animation_direction"] = _text(
                fallback_scene.get("animation_direction")
            )

        if not shot["on_screen_text"]:
            shot["on_screen_text"] = _string_list(
                fallback_scene.get("on_screen_text")
            )

    total_duration = sum(
        shot["duration_seconds"]
        for shot in shots
    )

    return {
        "id": (
            _text(raw.get("id"))
            or f"storyboard-scene-{uuid.uuid4().hex[:8]}"
        ),
        "script_scene_id": script_scene_id,
        "order": scene_index,
        "title": (
            _text(raw.get("title"))
            or _text(fallback_scene.get("title"))
            or f"Scene {scene_index}"
        ),
        "purpose": (
            _text(raw.get("purpose"))
            or _text(fallback_scene.get("purpose"))
        ),
        "narration_summary": (
            _text(raw.get("narration_summary"))
            or _text(fallback_scene.get("narration"))
        ),
        "visual_style": _text(
            raw.get("visual_style")
        ),
        "shots": shots,
        "transition": (
            _text(raw.get("transition"))
            or _text(fallback_scene.get("transition"))
            or "cut"
        ),
        "total_duration_seconds": total_duration,
    }


async def _generate_single_scene(
    script_scene: dict[str, Any],
    scene_index: int,
    total_scenes: int,
) -> dict[str, Any]:
    """
    Generate one storyboard scene from one approved script scene.
    """

    system_prompt = """
You are an expert educational video storyboard director.

Your task is to convert ONE approved educational script scene
into ONE production-ready storyboard scene.

Rules:
- Preserve the meaning of the supplied script.
- Do not introduce unrelated concepts.
- Produce exactly one shot.
- Make the visual prompt specific enough for an image-generation model.
- Describe composition and camera direction.
- Describe a simple animation where appropriate.
- Keep all descriptions concise.
- Preserve important terminology and teaching points.
- Return one valid JSON object only.
- Do not use markdown fences or explanations.
"""

    user_prompt = f"""
Convert this approved script scene into a storyboard scene.

SCRIPT SCENE:
{json.dumps(script_scene, ensure_ascii=False, separators=(",", ":"))}

This is scene {scene_index} of {total_scenes}.

Return exactly this JSON structure:

{{
  "title": "Short scene title",
  "purpose": "Teaching purpose",
  "narration_summary": "Short narration summary",
  "visual_style": "Visual style for this scene",
  "visual_prompt": "Detailed but concise visual generation prompt",
  "composition": "Subject placement and visual composition",
  "camera_direction": "Camera direction",
  "animation_direction": "Animation direction",
  "on_screen_text": [],
  "narration_focus": "Relevant narration",
  "duration_seconds": 10,
  "assets": [],
  "transition": "cut"
}}

Requirements:
- Generate exactly one visual shot.
- Use the supplied scene duration where possible.
- The visual must directly illustrate the narration.
- Keep each description to one or two sentences.
- Do not add another scene.
- Return valid JSON only.
"""

    try:
        result = await ollama_service.generate_json(
            system_prompt,
            user_prompt,
            num_predict=650,
            num_ctx=4096,
        )

    except OllamaError as exc:
        raise OllamaError(
            f"Storyboard generation failed for script scene "
            f"{scene_index} of {total_scenes}: {exc}"
        ) from exc

    if not isinstance(result, dict):
        raise OllamaError(
            f"Ollama returned an invalid result for scene {scene_index}."
        )

    # Convert the single-shot response into the structure
    # expected by the existing storyboard normalizer.
    shot = {
        "id": f"shot-{uuid.uuid4().hex[:8]}",
        "shot_number": 1,
        "visual_prompt": result.get("visual_prompt", ""),
        "composition": result.get("composition", ""),
        "camera_direction": result.get("camera_direction", ""),
        "animation_direction": result.get(
            "animation_direction", ""
        ),
        "on_screen_text": result.get("on_screen_text", []),
        "narration_focus": result.get("narration_focus", ""),
        "duration_seconds": result.get(
            "duration_seconds",
            script_scene.get("duration_seconds", 10),
        ),
        "assets": result.get("assets", []),
    }

    return {
        "id": f"storyboard-scene-{uuid.uuid4().hex[:8]}",
        "script_scene_id": script_scene.get("id"),
        "order": scene_index,
        "title": result.get("title", ""),
        "purpose": result.get("purpose", ""),
        "narration_summary": result.get(
            "narration_summary", ""
        ),
        "visual_style": result.get("visual_style", ""),
        "shots": [shot],
        "transition": result.get(
            "transition",
            script_scene.get("transition", "cut"),
        ),
    }


def _assemble_storyboard(
    generated_scenes: list[dict[str, Any]],
    script: dict[str, Any],
) -> dict[str, Any]:
    normalized_scenes: list[dict[str, Any]] = []

    for index, script_scene in enumerate(
        script["scenes"],
        start=1,
    ):
        generated_scene = (
            generated_scenes[index - 1]
            if index - 1 < len(generated_scenes)
            else {}
        )

        normalized_scenes.append(
            _normalize_scene(
                generated_scene,
                script_scene,
                index,
            )
        )

    total_seconds = sum(
        scene["total_duration_seconds"]
        for scene in normalized_scenes
    )

    return {
        "title": (
            script.get("title")
            or "Educational Video Storyboard"
        ),
        "visual_direction": (
            "Create a clear, engaging educational video. "
            "Use consistent visual storytelling, readable "
            "educational graphics, and purposeful transitions."
        ),
        "global_style": (
            "Modern educational motion graphics with clean "
            "illustrations, clear visual hierarchy, and "
            "consistent styling."
        ),
        "color_and_lighting": (
            "Use a balanced, high-contrast educational color "
            "palette with clear subject separation and consistent "
            "lighting."
        ),
        "typography": (
            "Use clean, readable sans-serif typography. "
            "Keep on-screen text brief and legible."
        ),
        "scenes": normalized_scenes,
        "estimated_duration_minutes": max(
            1,
            round(total_seconds / 60),
        ),
    }


async def generate_storyboard(
    project: Project,
) -> dict[str, Any]:
    """
    Generate a complete storyboard by processing script scenes
    individually and assembling the results.
    """

    if not project.script:
        raise ValueError(
            "An approved video script is required before generating a storyboard."
        )

    script = _compact_script(project)
    script_scenes = script["scenes"]

    generated_scenes: list[dict[str, Any]] = []

    total_scenes = len(script_scenes)

    for index, script_scene in enumerate(
        script_scenes,
        start=1,
    ):
        generated_scene = await _generate_single_scene(
            script_scene=script_scene,
            scene_index=index,
            total_scenes=total_scenes,
        )

        generated_scenes.append(generated_scene)

    return _assemble_storyboard(
        generated_scenes,
        script,
    )
