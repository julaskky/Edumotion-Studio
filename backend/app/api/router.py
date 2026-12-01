
from fastapi import APIRouter

from app.api.routes.auth import router as auth_router
from app.api.routes.health import router as health_router
from app.api.routes.projects import router as projects_router
from app.api.routes.ai import router as ai_router
from app.api.routes.research import router as research_router
from app.api.routes.scripts import router as scripts_router
from app.api.routes.storyboards import router as storyboards_router
from app.api.routes.visuals import router as visuals_router



api_router = APIRouter()

api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(projects_router)
api_router.include_router(ai_router)
api_router.include_router(research_router)
api_router.include_router(scripts_router)
api_router.include_router(storyboards_router)
api_router.include_router(visuals_router)

