
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, or_
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.database.session import get_db
from app.models.project import Project
from app.models.user import User
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectResponse


router = APIRouter(prefix="/projects", tags=["Projects"])


NULLABLE_FIELDS = {
    "description",
    "subject",
    "target_audience",
    "ai_analysis",
    "research_plan",
    "research_sources",
    "research_evidence",
    "research_report",
}


def get_owned_project(project_id: int, user_id: int, db: Session) -> Project:
    project = (
        db.query(Project)
        .filter(
            Project.id == project_id,
            Project.owner_id == user_id,
        )
        .first()
    )

    if project is None or project.status == "archived":
        raise HTTPException(status_code=404, detail="Project not found.")

    return project


def invalidate_stage5(project: Project) -> None:
    project.script = None
    project.script_approved = False
    project.script_version = 0


@router.post(
    "",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = Project(owner_id=current_user.id, **payload.model_dump())
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.get("", response_model=list[ProjectResponse])
def list_projects(
    search: str | None = Query(default=None, max_length=200),
    project_status: str | None = Query(default=None, alias="status"),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Project).filter(
        Project.owner_id == current_user.id,
        Project.status != "archived",
    )

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Project.title.ilike(term),
                Project.topic.ilike(term),
            )
        )

    if project_status:
        query = query.filter(Project.status == project_status)

    return (
        query.order_by(desc(Project.updated_at))
        .offset(skip)
        .limit(limit)
        .all()
    )


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_owned_project(project_id, current_user.id, db)


@router.patch("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = get_owned_project(project_id, current_user.id, db)
    updates = payload.model_dump(exclude_unset=True)

    for field, value in updates.items():
        if value is None and field not in NULLABLE_FIELDS:
            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null.",
            )

    topic_changed = (
        "topic" in updates and updates["topic"] != project.topic
    )
    analysis_changed = (
        "ai_analysis" in updates
        and updates["ai_analysis"] != project.ai_analysis
    )
    research_plan_changed = (
        "research_plan" in updates
        and updates["research_plan"] != project.research_plan
    )

    # A topic change invalidates all downstream work.
    if topic_changed:
        updates.update({
            "ai_analysis": None,
            "research_plan": None,
            "ai_analysis_approved": False,
            "research_plan_approved": False,
            "research_sources": None,
            "research_evidence": None,
            "research_report": None,
            "research_approved": False,
            "script": None,
            "script_approved": False,
            "script_version": 0,
        })

    elif analysis_changed:
        updates.update({
            "research_plan": None,
            "ai_analysis_approved": False,
            "research_plan_approved": False,
            "research_sources": None,
            "research_evidence": None,
            "research_report": None,
            "research_approved": False,
            "script": None,
            "script_approved": False,
            "script_version": 0,
        })

    elif research_plan_changed:
        updates.update({
            "research_plan_approved": False,
            "research_sources": None,
            "research_evidence": None,
            "research_report": None,
            "research_approved": False,
            "script": None,
            "script_approved": False,
            "script_version": 0,
        })

    # Stage 3 approval validation.
    if updates.get("ai_analysis_approved") is True:
        analysis = updates.get("ai_analysis", project.ai_analysis)
        if not analysis:
            raise HTTPException(
                status_code=400,
                detail="Generate and save topic analysis before approving it.",
            )

    if updates.get("research_plan_approved") is True:
        analysis_approved = updates.get(
            "ai_analysis_approved", project.ai_analysis_approved
        )
        research_plan = updates.get("research_plan", project.research_plan)

        if not analysis_approved:
            raise HTTPException(
                status_code=400,
                detail="Approve topic analysis before approving the research plan.",
            )
        if not research_plan:
            raise HTTPException(
                status_code=400,
                detail="Generate and save a research plan before approving it.",
            )

    # Stage 4 changes invalidate Stage 4 approval and Stage 5 work.
    stage4_fields = {
        "research_sources",
        "research_evidence",
        "research_report",
    }

    stage4_changed = any(
        field in updates and updates[field] != getattr(project, field)
        for field in stage4_fields
    )

    if stage4_changed:
        updates["research_approved"] = False
        updates["script"] = None
        updates["script_approved"] = False
        updates["script_version"] = 0

    if updates.get("research_approved") is True:
        analysis_approved = updates.get(
            "ai_analysis_approved", project.ai_analysis_approved
        )
        plan_approved = updates.get(
            "research_plan_approved", project.research_plan_approved
        )
        research_report = updates.get(
            "research_report", project.research_report
        )

        if not analysis_approved or not plan_approved or not research_report:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Approve topic analysis and research plan, and save "
                    "the research report before approving research."
                ),
            )

    for field, value in updates.items():
        # Script fields are managed only through the Stage 5 API.
        if field in {"script", "script_approved", "script_version"}:
            continue
        setattr(project, field, value)

    try:
        db.commit()
        db.refresh(project)
    except Exception:
        db.rollback()
        raise

    return project


@router.delete("/{project_id}")
def archive_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = get_owned_project(project_id, current_user.id, db)
    project.status = "archived"
    db.commit()

    return {
        "message": "Project archived successfully.",
        "project_id": project.id,
    }
