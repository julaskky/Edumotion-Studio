
import json
import uuid
from typing import Any

from app.models.project import Project
from app.services.ollama import ollama_service, OllamaError


def _text(value: Any, default: str = "") -> str:
    if value is None:
        return default

    if isinstance(value, str):
        return value.strip()

    return str(value).strip()


def _string_list(value: Any) -> list[str]:
    if isinstance(value, str):
        return [value.strip()] if value.strip() else []

    if not isinstance(value, list):
        return []

    return [
        str(item).strip()
        for item in value
        if item is not None and str(item).strip()
    ]


def _compact_sources(project: Project) -> list[dict]:
    result = []

    for source in (project.research_sources or [])[:8]:
        if not isinstance(source, dict):
            continue

        result.append(
            {
                "title": source.get("title", ""),
                "authors": source.get("authors", []),
                "year": source.get("year"),
                "doi": source.get("doi"),
                "url": source.get("url"),
            }
        )

    return result


def _compact_evidence(project: Project) -> list[dict]:
    result = []

    for item in (project.research_evidence or [])[:6]:
        if not isinstance(item, dict):
            continue

        result.append(
            {
                "source_title": item.get("source_title", ""),
                "claim": item.get("claim", ""),
                "evidence": _text(
                    item.get("evidence")
                    or item.get("excerpt")
                    or item.get("text")
                )[:1200],
            }
        )

    return result


def _project_context(project: Project) -> dict:
    report = project.research_report or {}

    context = {
        "project": {
            "title": project.title,
            "topic": project.topic,
            "description": project.description,
            "subject": project.subject,
            "target_audience": project.target_audience,
            "video_style": project.video_style,
            "target_duration_minutes": project.target_duration_minutes,
        },
        "topic_analysis": project.ai_analysis or {},
        "research_plan": project.research_plan or {},
        "research_report": report,
        "research_evidence": _compact_evidence(project),
        "research_sources": _compact_sources(project),
    }

    # Keep the prompt manageable for the local model.
    serialized = json.dumps(context, ensure_ascii=False, default=str)

    if len(serialized) > 18000:
        context["research_report"] = {
            "summary": _text(
                report.get("summary")
                or report.get("executive_summary")
            )[:5000],
            "key_findings": report.get("key_findings", [])[:8]
            if isinstance(report.get("key_findings"), list)
            else [],
            "recommendations": report.get("recommendations", [])[:5]
            if isinstance(report.get("recommendations"), list)
            else [],
        }

    return context


def _normalize_scene(
    raw: dict,
    order: int,
    existing_id: str | None = None,
) -> dict:
    if not isinstance(raw, dict):
        raw = {}

    duration = raw.get("duration_seconds", 45)

    try:
        duration = int(duration)
    except (TypeError, ValueError):
        duration = 45

    duration = max(1, min(duration, 3600))

    return {
        "id": existing_id or _text(raw.get("id")) or str(uuid.uuid4()),
        "order": order,
        "title": _text(raw.get("title"), f"Scene {order}"),
        "purpose": _text(raw.get("purpose")),
        "narration": _text(raw.get("narration")),
        "visual_direction": _text(raw.get("visual_direction")),
        "animation_direction": _text(raw.get("animation_direction")),
        "on_screen_text": _string_list(raw.get("on_screen_text")),
        "duration_seconds": duration,
        "transition": _text(raw.get("transition"), "cut") or "cut",
    }


def _normalize_script(raw: dict, project: Project) -> dict:
    if not isinstance(raw, dict):
        raise OllamaError("The AI returned an invalid script object.")

    raw_scenes = raw.get("scenes", [])

    if not isinstance(raw_scenes, list) or not raw_scenes:
        raise OllamaError(
            "The AI did not generate any script scenes. Please try again."
        )

    scenes = [
        _normalize_scene(scene, index + 1)
        for index, scene in enumerate(raw_scenes[:30])
    ]

    total_seconds = sum(
        scene["duration_seconds"] for scene in scenes
    )

    try:
        estimated_duration = int(
            raw.get("estimated_duration_minutes")
            or round(total_seconds / 60)
            or project.target_duration_minutes
        )
    except (TypeError, ValueError):
        estimated_duration = project.target_duration_minutes

    estimated_duration = max(1, min(estimated_duration, 60))

    references = raw.get("references", [])

    if not isinstance(references, list):
        references = []

    if not references:
        references = _compact_sources(project)

    objectives = _string_list(raw.get("learning_objectives"))

    if not objectives:
        objectives = [
            "Understand the main concepts presented in the video.",
            "Explain the key findings and their practical significance.",
        ]

    return {
        "title": _text(raw.get("title"), project.title),
        "introduction": _text(raw.get("introduction")),
        "learning_objectives": objectives,
        "estimated_duration_minutes": estimated_duration,
        "scenes": scenes,
        "conclusion": _text(raw.get("conclusion")),
        "references": references,
    }


async def generate_script(project: Project) -> dict:
    context = _project_context(project)

    system_prompt = """
You are an expert educational video scriptwriter and instructional designer.

Create accurate, engaging, evidence-grounded educational video scripts.

Use the supplied research report, research evidence and sources.
Do not invent research findings, statistics, quotations or references.
Do not introduce unsupported factual claims.

Write for the specified target audience and subject.
Follow the requested video style and duration.

Return ONLY a valid JSON object. Do not use Markdown or code fences.

The JSON must have exactly this structure:
{
  "title": "Video title",
  "introduction": "Opening narration",
  "learning_objectives": ["Objective 1", "Objective 2"],
  "estimated_duration_minutes": 10,
  "scenes": [
    {
      "id": "scene-1",
      "order": 1,
      "title": "Scene title",
      "purpose": "What this scene teaches",
      "narration": "Complete spoken narration",
      "visual_direction": "What viewers should see",
      "animation_direction": "How the visuals should move",
      "on_screen_text": ["Short text overlay"],
      "duration_seconds": 60,
      "transition": "fade"
    }
  ],
  "conclusion": "Closing narration",
  "references": [
    {
      "title": "Source title",
      "authors": [],
      "year": null,
      "doi": null,
      "url": null
    }
  ]
}

Requirements:
- Create 5 to 12 meaningful scenes where appropriate.
- Give every scene a distinct educational purpose.
- Write natural, coherent narration suitable for spoken delivery.
- Include specific visual directions for every scene.
- Include practical animation directions, not generic placeholders.
- Keep on-screen text concise.
- Make scene durations add up approximately to the requested video duration.
- Include an introduction, logical progression and conclusion.
- Use the supplied references only.
- Ensure the output is valid JSON.
"""

    user_prompt = (
        "Generate the complete educational video script using this project "
        "and approved research context:\n\n"
        + json.dumps(context, ensure_ascii=False, default=str)
    )

    result = await ollama_service.generate_json(
        system_prompt,
        user_prompt,
    )

    return _normalize_script(result, project)


async def regenerate_script_scene(
    project: Project,
    scene: dict,
    instructions: str | None = None,
) -> dict:
    context = {
        "project": {
            "title": project.title,
            "topic": project.topic,
            "target_audience": project.target_audience,
            "video_style": project.video_style,
        },
        "research_report": project.research_report or {},
        "current_scene": scene,
        "additional_instructions": instructions or (
            "Improve this scene while preserving its educational purpose "
            "and consistency with the rest of the script."
        ),
    }

    system_prompt = """
You are an expert educational video script editor.

Regenerate ONLY the supplied scene.
Preserve its core educational purpose and factual accuracy.
Use the supplied research context.
Do not invent facts, statistics or references.

Return ONLY a valid JSON object with these fields:
{
  "title": "Scene title",
  "purpose": "Educational purpose",
  "narration": "Complete spoken narration",
  "visual_direction": "Specific visual direction",
  "animation_direction": "Specific animation direction",
  "on_screen_text": ["Short overlay"],
  "duration_seconds": 60,
  "transition": "fade"
}

Do not return the complete video script.
Do not use Markdown or code fences.
"""

    user_prompt = json.dumps(
        context,
        ensure_ascii=False,
        default=str,
    )

    result = await ollama_service.generate_json(
        system_prompt,
        user_prompt,
    )

    if isinstance(result.get("scene"), dict):
        result = result["scene"]

    normalized = _normalize_scene(
        result,
        int(scene.get("order", 1)),
        existing_id=str(scene.get("id", "")),
    )

    return normalized
