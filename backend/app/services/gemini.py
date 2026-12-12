"""The one Gemini client used by every AI feature (meeting summaries and AskFred).

Configuration comes from `backend/.env`: GEMINI_API_KEY, GEMINI_MODEL and
GEMINI_TIMEOUT_SECONDS. The key is only read here and is never returned to callers.
"""

import json
import logging
import re

from google import genai
from google.genai import types

from app.core.config import settings
from app.services.errors import AIGenerationError

logger = logging.getLogger(__name__)

DEFAULT_GEMINI_MODEL = "gemini-3.5-flash"
TIMEOUT_STATUS = 504
UPSTREAM_STATUS = 502
_CODE_FENCE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE)


def parse_json_object(raw: str) -> dict[str, object]:
    """Decode a model reply that should be one JSON object. Raises AIGenerationError otherwise."""

    cleaned = _CODE_FENCE.sub("", raw.strip()).strip()
    try:
        payload = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        logger.warning("Gemini reply was not valid JSON: %s", exc.msg)
        raise AIGenerationError("Gemini returned a malformed reply. Please try again.", UPSTREAM_STATUS) from exc
    if not isinstance(payload, dict):
        raise AIGenerationError("Gemini returned a reply that is not a JSON object. Please try again.", UPSTREAM_STATUS)
    return payload


def model_name() -> str:
    return settings.gemini_model.strip() or DEFAULT_GEMINI_MODEL


def _is_timeout(exc: Exception) -> bool:
    return isinstance(exc, TimeoutError) or "timeout" in type(exc).__name__.lower() or getattr(exc, "code", None) == TIMEOUT_STATUS


def _upstream_error(exc: Exception, model: str) -> AIGenerationError:
    """Turn an SDK exception into a client-safe message. Details stay in the server log."""

    code = getattr(exc, "code", None)
    text = str(exc)
    if code in (400, 401, 403) and "api key" in text.lower():
        return AIGenerationError(
            "Gemini rejected the API key. Check GEMINI_API_KEY in backend/.env and restart the server.",
            UPSTREAM_STATUS,
            fallback=True,
        )
    if code == 404:
        return AIGenerationError(
            f"Gemini model '{model}' is unavailable for this API key. Set GEMINI_MODEL to a model you can use.",
            UPSTREAM_STATUS,
            fallback=True,
        )
    if code == 429 or "RESOURCE_EXHAUSTED" in text:
        return AIGenerationError(
            "Gemini rate limit or quota exceeded. Wait a moment and try again.",
            UPSTREAM_STATUS,
            fallback=True,
        )
    return AIGenerationError(
        "Gemini request failed. Check the API key, quota and GEMINI_MODEL, then try again.",
        UPSTREAM_STATUS,
        fallback=True,
    )


def generate_json(system_instruction: str, prompt: str, temperature: float = 0.2) -> str:
    """Send one request asking for JSON and return the raw text of the reply."""

    api_key = settings.gemini_api_key.strip()
    if not api_key:
        raise AIGenerationError(
            "Gemini API key is not configured. Set GEMINI_API_KEY in backend/.env and restart the server.",
            503,
            fallback=True,
        )

    model = model_name()
    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(timeout=settings.gemini_timeout_seconds * 1000),
    )
    try:
        response = client.models.generate_content(
            model=model,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                temperature=temperature,
            ),
        )
        text = response.text
    except Exception as exc:
        logger.exception("Gemini request failed (model=%s, type=%s)", model, type(exc).__name__)
        if _is_timeout(exc):
            raise AIGenerationError(
                "Gemini timed out. Please try again.", TIMEOUT_STATUS, fallback=True
            ) from exc
        raise _upstream_error(exc, model) from exc

    if not text or not text.strip():
        raise AIGenerationError(
            "Gemini returned an empty response. Please try again.",
            UPSTREAM_STATUS,
            fallback=True,
        )
    return text
