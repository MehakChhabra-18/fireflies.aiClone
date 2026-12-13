"""The one LLM client used by every AI feature.

Primary provider: Gemini (`GEMINI_API_KEY` / `GEMINI_MODEL`).
Fallback provider: Groq (`GROQ_API_KEY` / `GROQ_MODEL` / `GROQ_BASE_URL`), an
OpenAI-compatible chat-completions endpoint. When Gemini is unavailable, times
out, or its free-tier quota is exhausted, the same JSON request is retried
through Groq.

The keys are read server-side only and are never returned to callers.
"""

import json
import logging
import re
from contextvars import ContextVar

import requests
from google import genai
from google.genai import types

from app.core.config import settings
from app.services.errors import AIGenerationError

logger = logging.getLogger(__name__)

DEFAULT_GEMINI_MODEL = "gemini-3.5-flash"
GROQ_DEFAULT_MODEL = "llama-3.3-70b-versatile"
GROQ_DEFAULT_BASE_URL = "https://api.groq.com/openai/v1"
TIMEOUT_STATUS = 504
UPSTREAM_STATUS = 502
# The upstream model occasionally stalls for 25-30 s and then answers in a few
# seconds on the next call. Cap each attempt so a stall cannot hold the request
# for the full configured timeout, and retry transient 5xx/timeout failures once.
ATTEMPT_TIMEOUT_SECONDS = 20
MAX_ATTEMPTS = 2
RETRYABLE_STATUS = frozenset({500, 502, 503, 504})
_CODE_FENCE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE)

# The provider/model that answered the most recent call in this request context.
# Services read it to label answers honestly (Gemini vs Groq vs local fallback).
_LAST_MODEL: ContextVar[str | None] = ContextVar("last_ai_model", default=None)


def last_model() -> str | None:
    return _LAST_MODEL.get()


def _remember_model(name: str) -> None:
    _LAST_MODEL.set(name)


def model_name() -> str:
    return settings.gemini_model.strip() or DEFAULT_GEMINI_MODEL


def groq_model_name() -> str:
    return (settings.groq_model or "").strip() or GROQ_DEFAULT_MODEL


def parse_json_object(raw: str) -> dict[str, object]:
    """Decode a model reply that should be one JSON object. Raises AIGenerationError otherwise."""

    cleaned = _CODE_FENCE.sub("", raw.strip()).strip()
    try:
        payload = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        logger.warning("Model reply was not valid JSON: %s", exc.msg)
        raise AIGenerationError("The model returned a malformed reply. Please try again.", UPSTREAM_STATUS) from exc
    if not isinstance(payload, dict):
        raise AIGenerationError("The model returned a reply that is not a JSON object. Please try again.", UPSTREAM_STATUS)
    return payload


def _is_timeout(exc: Exception) -> bool:
    return isinstance(exc, TimeoutError) or "timeout" in type(exc).__name__.lower() or getattr(exc, "code", None) == TIMEOUT_STATUS


def _is_retryable(exc: Exception) -> bool:
    if _is_timeout(exc):
        return True
    code = getattr(exc, "code", None)
    return isinstance(code, int) and code in RETRYABLE_STATUS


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


def _json_ok(text: str) -> bool:
    try:
        json.loads(_CODE_FENCE.sub("", text.strip()).strip())
        return True
    except (json.JSONDecodeError, TypeError):
        return False


def _generate_gemini(system_instruction: str, prompt: str, temperature: float) -> str:
    """Send one Gemini request asking for JSON, with a bounded retry."""

    api_key = settings.gemini_api_key.strip()
    if not api_key:
        raise AIGenerationError(
            "Gemini API key is not configured. Set GEMINI_API_KEY in backend/.env and restart the server.",
            503,
            fallback=True,
        )

    model = model_name()
    attempt_timeout = max(5, min(settings.gemini_timeout_seconds, ATTEMPT_TIMEOUT_SECONDS))
    last_error: Exception | None = None

    for attempt in range(1, MAX_ATTEMPTS + 1):
        client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(timeout=attempt_timeout * 1000),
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
            if text and text.strip():
                _remember_model(model)
                return text
            last_error = AIGenerationError(
                "Gemini returned an empty response. Please try again.",
                UPSTREAM_STATUS,
                fallback=True,
            )
            logger.warning(
                "Gemini returned an empty response on attempt %d/%d (model=%s)",
                attempt,
                MAX_ATTEMPTS,
                model,
            )
        except Exception as exc:  # noqa: BLE001 - normalise every SDK failure
            last_error = exc
            retryable = _is_retryable(exc)
            logger.warning(
                "Gemini attempt %d/%d failed (model=%s, type=%s, retryable=%s): %s",
                attempt,
                MAX_ATTEMPTS,
                model,
                type(exc).__name__,
                retryable,
                str(exc)[:200],
            )
            if not retryable:
                break

    assert last_error is not None
    logger.error(
        "Gemini request failed after %d attempt(s) (model=%s)",
        MAX_ATTEMPTS,
        model,
        exc_info=last_error,
    )
    if isinstance(last_error, AIGenerationError):
        raise last_error
    if _is_timeout(last_error):
        raise AIGenerationError(
            "Gemini timed out. Please try again.", TIMEOUT_STATUS, fallback=True
        ) from last_error
    raise _upstream_error(last_error, model) from last_error


def _generate_groq(system_instruction: str, prompt: str, temperature: float) -> str:
    """Send the same JSON request through Groq's OpenAI-compatible endpoint."""

    api_key = (settings.groq_api_key or "").strip()
    if not api_key:
        raise AIGenerationError(
            "Groq API key is not configured. Set GROQ_API_KEY in backend/.env to enable the fallback.",
            503,
            fallback=True,
        )

    model = groq_model_name()
    base_url = (settings.groq_base_url or GROQ_DEFAULT_BASE_URL).rstrip("/")
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_instruction},
            {"role": "user", "content": prompt},
        ],
        "temperature": temperature,
        "response_format": {"type": "json_object"},
    }
    try:
        response = requests.post(
            f"{base_url}/chat/completions",
            json=payload,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            timeout=max(5, settings.groq_timeout_seconds),
        )
        response.raise_for_status()
        data = response.json()
        text = data["choices"][0]["message"]["content"]
    except requests.Timeout as exc:
        raise AIGenerationError("Groq timed out. Please try again.", TIMEOUT_STATUS, fallback=True) from exc
    except requests.HTTPError as exc:
        status = exc.response.status_code if exc.response is not None else None
        logger.warning("Groq request failed with HTTP %s: %s", status, str(exc)[:200])
        if status == 429:
            raise AIGenerationError(
                "Groq rate limit exceeded. Wait a moment and try again.",
                UPSTREAM_STATUS,
                fallback=True,
            ) from exc
        raise AIGenerationError(
            "Groq request failed. Check GROQ_API_KEY and GROQ_MODEL, then try again.",
            UPSTREAM_STATUS,
            fallback=True,
        ) from exc
    except Exception as exc:  # noqa: BLE001 - normalise every request failure
        logger.warning("Groq request failed (%s): %s", type(exc).__name__, str(exc)[:200])
        raise AIGenerationError(
            "Groq request failed. Check GROQ_API_KEY and GROQ_MODEL, then try again.",
            UPSTREAM_STATUS,
            fallback=True,
        ) from exc

    if not isinstance(text, str) or not text.strip():
        raise AIGenerationError("Groq returned an empty response. Please try again.", UPSTREAM_STATUS, fallback=True)
    _remember_model(f"groq:{model}")
    return text


def generate_json(system_instruction: str, prompt: str, temperature: float = 0.2) -> str:
    """Ask Gemini first, then Groq. Returns the raw JSON text of the reply."""

    gemini_error: AIGenerationError | None = None
    try:
        text = _generate_gemini(system_instruction, prompt, temperature)
        if _json_ok(text):
            return text
        gemini_error = AIGenerationError(
            "Gemini returned malformed JSON.", UPSTREAM_STATUS, fallback=True
        )
        logger.warning("Gemini returned malformed JSON; trying Groq")
    except AIGenerationError as exc:
        gemini_error = exc
        if not exc.fallback:
            raise
        logger.warning("Gemini unavailable; trying Groq (%s)", exc)

    try:
        text = _generate_groq(system_instruction, prompt, temperature)
        if _json_ok(text):
            return text
        raise AIGenerationError("Groq returned malformed JSON.", UPSTREAM_STATUS, fallback=True)
    except AIGenerationError as exc:
        logger.warning("Groq unavailable too (%s)", exc)
        raise AIGenerationError(
            f"Both AI providers are unavailable. Gemini: {gemini_error}. Groq: {exc}",
            UPSTREAM_STATUS,
            fallback=True,
        ) from exc
