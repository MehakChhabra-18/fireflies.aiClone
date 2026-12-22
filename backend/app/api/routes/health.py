"""Health-check endpoints."""

from datetime import datetime, timezone

from fastapi import APIRouter

from app.core.config import settings
from app.schemas.health import HealthResponse
from app.services import transcription_service
from app.services.gemini import groq_model_name, model_name, vectormind_model_name

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def get_health() -> HealthResponse:
    """Lightweight liveness probe used by the frontend and by Phase 1 QA."""

    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.environment,
        timestamp=datetime.now(timezone.utc),
    )


@router.get("/ai/status")
def get_ai_status() -> dict[str, object]:
    """Report which AI providers are configured, never the secrets themselves."""

    providers = [
        {
            "name": "gemini",
            "configured": bool(settings.gemini_api_key.strip()),
            "model": model_name(),
        },
        {
            "name": "groq",
            "configured": bool((settings.groq_api_key or "").strip()),
            "model": groq_model_name(),
        },
        {
            "name": "vectormind",
            "configured": bool((settings.vectormind_api_key or "").strip()),
            "model": vectormind_model_name(),
        },
    ]
    return {
        "primary": "gemini",
        "fallbackOrder": ["gemini", "groq", "vectormind", "local-extractive"],
        "providers": providers,
        "localFallback": "local-extractive",
        "transcription": transcription_service.provider_status(),
    }
