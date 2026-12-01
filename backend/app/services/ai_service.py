from app.schemas.ai import (
    ResearchPlanRequest,
    ResearchPlanResponse,
    TopicAnalysisRequest,
    TopicAnalysisResponse,
)
from app.services.ollama import OllamaError, ollama_service


TOPIC_ANALYSIS_SYSTEM_PROMPT = """
You are the Topic Intelligence engine for EduMotion Studio.

EduMotion Studio creates high-quality educational videos for learners.

Analyze the supplied topic carefully and return ONLY valid JSON.

Do not invent citations or claim that you performed external web research.

Your task is to identify:
- the most appropriate academic or professional subject
- the specific subtopic
- educational level
- target audience
- complexity
- important concepts
- measurable learning objectives
- logical video structure
- research questions
- appropriate scope

Learning objectives should describe what the learner should understand or be able
to explain after watching the video.

The suggested structure should contain logical sections for an educational video.

Return exactly these JSON keys:

{
  "title": "string",
  "subject": "string",
  "subtopic": "string",
  "educational_level": "string",
  "target_audience": "string",
  "complexity": "beginner|intermediate|advanced",
  "key_concepts": ["string"],
  "learning_objectives": ["string"],
  "suggested_structure": ["string"],
  "research_questions": ["string"],
  "scope": "string",
  "notes": ["string"]
}
"""


RESEARCH_PLAN_SYSTEM_PROMPT = """
You are the Research Planning engine for EduMotion Studio.

Create a rigorous research plan for an educational video.

Do NOT pretend that external research has already been performed.

This is a research PLAN, not the final research evidence.

Return ONLY valid JSON.

The plan must include:
- research questions
- methodology
- data requirements
- analysis strategy
- validation strategy
- expected outputs
- risks and limitations

The methodology should explain how reliable information should eventually
be gathered and evaluated.

For scientific, technical, medical, engineering, mathematical, historical,
or other evidence-sensitive topics, emphasize authoritative sources,
peer-reviewed literature where appropriate, textbooks, official datasets,
standards, and primary sources.

Return exactly:

{
  "topic": "string",
  "research_questions": ["string"],
  "methodology": ["string"],
  "data_requirements": ["string"],
  "analysis_strategy": ["string"],
  "validation_strategy": ["string"],
  "expected_outputs": ["string"],
  "risks_and_limitations": ["string"]
}
"""


async def analyze_topic(
    request: TopicAnalysisRequest,
) -> TopicAnalysisResponse:
    user_prompt = f"""
Analyze this educational video topic.

Topic:
{request.topic}

Subject supplied by user:
{request.subject or "Not specified"}

Target audience supplied by user:
{request.target_audience or "Not specified"}

Target duration:
{request.target_duration_minutes} minutes

Visual style:
{request.video_style}

Return the requested JSON structure.
"""

    result = await ollama_service.generate_json(
        TOPIC_ANALYSIS_SYSTEM_PROMPT,
        user_prompt,
    )

    return TopicAnalysisResponse.model_validate(result)


async def create_research_plan(
    request: ResearchPlanRequest,
) -> ResearchPlanResponse:
    user_prompt = f"""
Create a research plan for this educational video.

Topic:
{request.topic}

Subject:
{request.subject or "Not specified"}

Educational level:
{request.educational_level or "Not specified"}

Target audience:
{request.target_audience or "Not specified"}

Target duration:
{request.target_duration_minutes} minutes

Return the requested JSON structure.
"""

    result = await ollama_service.generate_json(
        RESEARCH_PLAN_SYSTEM_PROMPT,
        user_prompt,
    )

    return ResearchPlanResponse.model_validate(result)