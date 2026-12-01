
from __future__ import annotations

from typing import Any

import httpx

from app.services.ollama import ollama_service


CROSSREF_URL = "https://api.crossref.org/works"
OPENALEX_URL = "https://api.openalex.org/works"


def _clean(value: Any) -> str | None:
    if value is None:
        return None

    if isinstance(value, str):
        value = value.strip()
        return value or None

    return str(value)


def _authors_crossref(item: dict[str, Any]) -> list[str]:
    authors: list[str] = []

    for author in item.get("author", [])[:10]:
        given = _clean(author.get("given"))
        family = _clean(author.get("family"))

        name = " ".join(
            part for part in [given, family] if part
        )

        if name:
            authors.append(name)

    return authors


def _authors_openalex(item: dict[str, Any]) -> list[str]:
    authors: list[str] = []

    for authorship in item.get("authorships", [])[:10]:
        author = authorship.get("author") or {}
        name = _clean(author.get("display_name"))

        if name:
            authors.append(name)

    return authors


def _crossref_date(item: dict[str, Any]) -> str | None:
    for field in (
        "published-print",
        "published-online",
        "published",
        "issued",
    ):
        date = item.get(field)

        if not date:
            continue

        parts = date.get("date-parts")

        if parts and parts[0]:
            return "-".join(
                str(value) for value in parts[0]
            )

    return None


def _openalex_abstract(item: dict[str, Any]) -> str | None:
    inverted = item.get("abstract_inverted_index")

    if not inverted:
        return None

    words: list[tuple[int, str]] = []

    for word, positions in inverted.items():
        for position in positions:
            words.append((position, word))

    words.sort(key=lambda value: value[0])

    if not words:
        return None

    return " ".join(word for _, word in words)


def _source_relevance(
    title: str,
    abstract: str | None,
    query: str,
) -> str:
    text = f"{title} {abstract or ''}".lower()

    terms = [
        term.strip().lower()
        for term in query.split()
        if len(term.strip()) > 3
    ]

    if not terms:
        return "potentially relevant"

    matches = sum(
        1 for term in terms if term in text
    )

    if matches >= 4:
        return "high"

    if matches >= 2:
        return "medium"

    return "potentially relevant"


async def _crossref_search(
    query: str,
    limit: int,
) -> list[dict[str, Any]]:
    params = {
        "query.bibliographic": query,
        "rows": limit,
        "select": (
            "DOI,title,author,published,"
            "published-print,published-online,"
            "container-title,URL,type"
        ),
    }

    headers = {
        "User-Agent": (
            "EduMotionStudio/1.0 "
            "(educational-video-research)"
        )
    }

    async with httpx.AsyncClient(
        timeout=20.0,
        headers=headers,
    ) as client:
        response = await client.get(
            CROSSREF_URL,
            params=params,
        )

        response.raise_for_status()

        data = response.json()

    return data.get("message", {}).get("items", [])


async def _openalex_search(
    query: str,
    limit: int,
) -> list[dict[str, Any]]:
    params = {
        "search": query,
        "per-page": limit,
    }

    async with httpx.AsyncClient(
        timeout=20.0,
    ) as client:
        response = await client.get(
            OPENALEX_URL,
            params=params,
        )

        response.raise_for_status()

        data = response.json()

    return data.get("results", [])


async def discover_sources(
    query: str,
    limit: int = 8,
) -> list[dict[str, Any]]:
    per_provider = max(3, limit // 2)

    crossref_items: list[dict[str, Any]] = []
    openalex_items: list[dict[str, Any]] = []

    try:
        crossref_items = await _crossref_search(
            query,
            per_provider,
        )
    except Exception:
        crossref_items = []

    try:
        openalex_items = await _openalex_search(
            query,
            per_provider,
        )
    except Exception:
        openalex_items = []

    sources: list[dict[str, Any]] = []
    seen: set[str] = set()

    for index, item in enumerate(crossref_items):
        doi = _clean(item.get("DOI"))

        title_values = item.get("title") or []

        title = (
            _clean(title_values[0])
            if title_values
            else None
        )

        if not title:
            continue

        stable_key = (
            f"doi:{doi.lower()}"
            if doi
            else f"crossref:{index}:{title.lower()}"
        )

        if stable_key in seen:
            continue

        seen.add(stable_key)

        url = _clean(item.get("URL"))

        if not url and doi:
            url = f"https://doi.org/{doi}"

        sources.append(
            {
                "id": f"cr-{len(sources) + 1}",
                "provider": "Crossref",
                "title": title,
                "authors": _authors_crossref(item),
                "publication_date": _crossref_date(item),
                "journal": (
                    (item.get("container-title") or [None])[0]
                ),
                "doi": doi,
                "url": url,
                "abstract": None,
                "source_type": "scholarly",
                "relevance": _source_relevance(
                    title,
                    None,
                    query,
                ),
            }
        )

    for index, item in enumerate(openalex_items):
        title = _clean(item.get("display_name"))

        if not title:
            continue

        doi = None
        ids = item.get("ids") or {}
        doi_value = ids.get("doi")

        if doi_value:
            doi = doi_value.replace(
                "https://doi.org/",
                "",
            )

        stable_key = (
            f"doi:{doi.lower()}"
            if doi
            else f"openalex:{index}:{title.lower()}"
        )

        if stable_key in seen:
            continue

        seen.add(stable_key)

        abstract = _openalex_abstract(item)

        primary_location = (
            item.get("primary_location") or {}
        )

        landing_page = _clean(
            primary_location.get("landing_page_url")
        )

        url = landing_page

        if not url and doi:
            url = f"https://doi.org/{doi}"

        publication_date = _clean(
            item.get("publication_date")
        )

        source = (
            primary_location.get("source") or {}
        )

        journal = _clean(
            source.get("display_name")
        )

        sources.append(
            {
                "id": f"oa-{len(sources) + 1}",
                "provider": "OpenAlex",
                "title": title,
                "authors": _authors_openalex(item),
                "publication_date": publication_date,
                "journal": journal,
                "doi": doi,
                "url": url,
                "abstract": abstract,
                "source_type": "scholarly",
                "relevance": _source_relevance(
                    title,
                    abstract,
                    query,
                ),
            }
        )

    return sources[:limit]


def build_evidence(
    sources: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    evidence: list[dict[str, Any]] = []

    for source in sources:
        abstract = source.get("abstract")

        if not abstract:
            continue

        evidence.append(
            {
                "id": f"ev-{source['id']}",
                "source_id": source["id"],
                "evidence_type": "abstract",
                "statement": abstract[:5000],
                "basis": (
                    "Publisher/index metadata abstract "
                    "returned by the source provider."
                ),
                "confidence": "source-reported",
            }
        )

    return evidence


SYNTHESIS_SYSTEM_PROMPT = """
You are the research synthesis component of EduMotion Studio.

Your job is to prepare concise research material that will later support
an educational video.

IMPORTANT RULES:

1. Use ONLY the supplied source metadata and evidence.
2. Never invent a source.
3. Never invent an author.
4. Never invent a DOI.
5. Never invent statistics.
6. Never invent a URL.
7. Never claim that you read a full paper when only metadata or an abstract
   was supplied.
8. Every section that relies on a source must contain that source's exact ID.
9. If the available evidence is insufficient, explicitly report the gap.
10. Keep the result suitable for educational video production.
11. Prefer clear explanations over academic verbosity.

Return ONLY valid JSON with this structure:

{
  "title": "...",
  "executive_summary": "...",
  "sections": [
    {
      "heading": "...",
      "content": "...",
      "source_ids": ["..."]
    }
  ],
  "key_findings": ["..."],
  "evidence_gaps": ["..."],
  "limitations": ["..."],
  "references": ["source-id-1", "source-id-2"]
}
"""


async def synthesize_research(
    topic: str,
    analysis: dict,
    research_plan: dict,
    sources: list[dict[str, Any]],
    evidence: list[dict[str, Any]],
) -> dict[str, Any]:

    source_payload = [
        {
            "id": source["id"],
            "provider": source["provider"],
            "title": source["title"],
            "authors": source.get("authors", []),
            "publication_date": source.get("publication_date"),
            "journal": source.get("journal"),
            "doi": source.get("doi"),
            "url": source.get("url"),
            "abstract": source.get("abstract"),
        }
        for source in sources
    ]

    user_prompt = f"""
TOPIC:
{topic}

TOPIC ANALYSIS:
{analysis}

RESEARCH PLAN:
{research_plan}

AVAILABLE SOURCES:
{source_payload}

AVAILABLE EVIDENCE:
{evidence}

Prepare a concise evidence-grounded research brief that can later
support educational script generation.

Return the result using exactly the JSON structure specified
in the system instructions.
"""

    # Match the existing OllamaService.generate_json signature.
    # Temperature is already configured inside ollama.py.
    result = await ollama_service.generate_json(
        system_prompt=SYNTHESIS_SYSTEM_PROMPT,
        user_prompt=user_prompt,
    )

    allowed_ids = {
        source["id"]
        for source in sources
    }

    sections = result.get("sections", [])

    for section in sections:
        section["source_ids"] = [
            source_id
            for source_id in section.get("source_ids", [])
            if source_id in allowed_ids
        ]

    result["references"] = [
        source_id
        for source_id in result.get("references", [])
        if source_id in allowed_ids
    ]

    return result
