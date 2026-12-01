
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger

from app.api.router import api_router
from app.core.config import settings
from app.core.logging import configure_logging
from app.database.redis import close_redis
from app.database.session import engine


@asynccontextmanager
async def lifespan(app: FastAPI):
    configure_logging()
    logger.info("{} starting...", settings.APP_NAME)

    yield

    await close_redis()
    engine.dispose()
    logger.info("{} stopped.", settings.APP_NAME)


app = FastAPI(
    title=settings.APP_NAME,
    description=(
        "AI-powered educational video production and animation platform."
    ),
    version="1.0.0",
    debug=settings.DEBUG,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["System"])
async def root():
    return {
        "application": settings.APP_NAME,
        "message": "Welcome to EduMotion Studio API",
        "documentation": "/docs",
        "health": f"{settings.API_V1_PREFIX}/health",
    }


app.include_router(
    api_router,
    prefix=settings.API_V1_PREFIX,
)
