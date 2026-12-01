
import asyncio

from fastapi import APIRouter
from sqlalchemy import text

from app.core.config import settings
from app.database.redis import check_redis
from app.database.session import engine

router = APIRouter(tags=["System"])


def check_postgres() -> bool:
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return True
    except Exception:
        return False


@router.get("/health")
async def health_check():
    postgres_ok, redis_ok = await asyncio.gather(
        asyncio.to_thread(check_postgres),
        check_redis(),
    )

    overall_status = (
        "healthy" if postgres_ok and redis_ok else "degraded"
    )

    return {
        "application": settings.APP_NAME,
        "status": overall_status,
        "services": {
            "api": "healthy",
            "postgresql": "healthy" if postgres_ok else "unavailable",
            "redis": "healthy" if redis_ok else "unavailable",
        },
    }
