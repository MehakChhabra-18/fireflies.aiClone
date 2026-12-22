"""FireFlies AI Clone API entry point.

Run with:

    uvicorn app.main:app --reload --port 8000
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import (
    annotations,
    askfred,
    audio,
    exports,
    google_drive,
    health,
    meetings,
    notes,
    search,
    site_assistant,
)
from app.core.config import settings
from app.database.migrations import apply_migrations
from app.database.seed import seed_database
from app.database.session import init_db
from app.services import InvalidInputError, NotFoundError
from app.services.audio_service import FileTooLargeError
from app.services.errors import AIGenerationError
from app.services.export_service import ExportConflictError
from app.services.processing_pipeline import (
    PipelineConflictError,
    start_processing_worker,
    stop_processing_worker,
)
from app.services.transcript_import_service import TranscriptImportError


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Create tables, apply additive migrations, load the demo library once."""

    init_db()
    apply_migrations()
    seed_database()
    start_processing_worker()
    try:
        yield
    finally:
        stop_processing_worker()


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    # The demo is deployed with the frontend on Vercel and the API on Render.
    # Keep those production origins working even when ALLOWED_ORIGINS is not
    # configured exactly, while still rejecting arbitrary websites.
    allow_origin_regex=r"https://([a-z0-9-]+\.)*(vercel\.app|onrender\.com)",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    """Baseline hardening for API and audio responses."""

    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    return response

app.include_router(health.router, prefix="/api", tags=["api"])
app.include_router(meetings.router, prefix="/api")
app.include_router(notes.router, prefix="/api")
app.include_router(annotations.router, prefix="/api")
app.include_router(audio.router, prefix="/api")
app.include_router(exports.router, prefix="/api")
app.include_router(search.router, prefix="/api")
app.include_router(askfred.router, prefix="/api")
app.include_router(site_assistant.router, prefix="/api")
app.include_router(google_drive.router, prefix="/api")


@app.exception_handler(NotFoundError)
async def handle_not_found(_: Request, exc: NotFoundError) -> JSONResponse:
    """Turn domain-level misses into a consistent 404 envelope."""

    return JSONResponse(status_code=404, content={"detail": str(exc)})


@app.exception_handler(InvalidInputError)
async def handle_invalid_input(_: Request, exc: InvalidInputError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"detail": str(exc)})


@app.exception_handler(TranscriptImportError)
async def handle_import_error(_: Request, exc: TranscriptImportError) -> JSONResponse:
    return JSONResponse(status_code=500, content={"detail": exc.message})


@app.exception_handler(FileTooLargeError)
async def handle_file_too_large(_: Request, exc: FileTooLargeError) -> JSONResponse:
    return JSONResponse(status_code=413, content={"detail": exc.message})


@app.exception_handler(ExportConflictError)
async def handle_export_conflict(_: Request, exc: ExportConflictError) -> JSONResponse:
    return JSONResponse(status_code=409, content={"detail": exc.message})


@app.exception_handler(PipelineConflictError)
async def handle_pipeline_conflict(_: Request, exc: PipelineConflictError) -> JSONResponse:
    return JSONResponse(status_code=409, content={"detail": exc.message})


@app.exception_handler(AIGenerationError)
async def handle_ai_error(_: Request, exc: AIGenerationError) -> JSONResponse:
    """AI-provider problems map to a stable status code and message; data is untouched."""

    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})


@app.get("/", include_in_schema=False)
def read_root() -> dict[str, str]:
    return {"service": settings.app_name, "docs": "/docs"}


@app.get("/health", include_in_schema=False)
def health_probe() -> dict[str, str]:
    """Root liveness alias used by simple container/monitor probes."""

    return {"status": "ok", "service": settings.app_name, "version": settings.app_version}
