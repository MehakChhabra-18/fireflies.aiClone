"""The one LLM client used by every AI feature.

Primary provider: Gemini (`GEMINI_API_KEY` / `GEMINI_MODEL`).
Fallbacks, in order:
1. Groq (`GROQ_API_KEY` / `GROQ_MODEL` / `GROQ_BASE_URL`), an OpenAI-compatible
   chat-completions endpoint.
2. VectorMind (`VECTORMIND_API_KEY` / `VECTORMIND_MODEL` / `VECTORMIND_BASE_URL`),
   another OpenAI-compatible endpoint (invite-only early access).
3. A deterministic local extractive answer built by the calling service.

When Gemini is unavailable, times out, or its free-tier quota is exhausted, the
same JSON request is retried through Groq and then VectorMind.

The keys are read server-side only and are never returned to callers.
"""

import json
import logging
import re
import time
from contextvars import ContextVar

import requests
from google import genai
from google.genai import types

from app.core.config import settings
from app.services.errors import AIGenerationError

logger = logging.getLogger(__name__)

DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"
# If the configured model is retired or its free-tier quota is exhausted, retry
# the same request on this model before falling back to Groq. This keeps the
# deployed app working even when GEMINI_MODEL still points at an older model.
GEMINI_FALLBACK_MODEL = "gemini-3.5-flash-lite"
GROQ_DEFAULT_MODEL = "llama-3.3-70b-versatile"
GROQ_DEFAULT_BASE_URL = "https://api.groq.com/openai/v1"
VECTORMIND_DEFAULT_MODEL = "gpt-6-luna"
VECTORMIND_DEFAULT_BASE_URL = "https://api.vectormind-ai.tech/v1"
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


def vectormind_model_name() -> str:
    return (settings.vectormind_model or "").strip() or VECTORMIND_DEFAULT_MODEL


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


def _model_candidates() -> list[str]:
    """Configured Gemini model first, then the current lite fallback."""

    configured = model_name()
    candidates = [configured]
    if GEMINI_FALLBACK_MODEL not in candidates:
        candidates.append(GEMINI_FALLBACK_MODEL)
    return candidates


def _is_model_specific(exc: Exception) -> bool:
    """True when another model may succeed (retired model or exhausted quota)."""

    code = getattr(exc, "code", None)
    text = str(exc)
    return (
        code in (404, 429)
        or "RESOURCE_EXHAUSTED" in text
        or "no longer available" in text
    )


def _generate_gemini(system_instruction: str, prompt: str, temperature: float) -> str:
    """Send one Gemini request asking for JSON, with a bounded retry.

    If the configured model is retired or its quota is exhausted, the same
    request is tried once on `GEMINI_FALLBACK_MODEL` before Groq is used.
    """

    api_key = settings.gemini_api_key.strip()
    if not api_key:
        raise AIGenerationError(
            "Gemini API key is not configured. Set GEMINI_API_KEY in backend/.env and restart the server.",
            503,
            fallback=True,
        )

    models = _model_candidates()
    attempt_timeout = max(5, min(settings.gemini_timeout_seconds, ATTEMPT_TIMEOUT_SECONDS))
    last_error: Exception | None = None
    last_model = models[-1]

    for model in models:
        last_model = model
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
                if _is_model_specific(exc) or not retryable:
                    break

        if last_error is None:
            continue
        if isinstance(last_error, AIGenerationError):
            # Empty response: try the fallback model.
            continue
        if _is_model_specific(last_error) or _is_retryable(last_error):
            continue
        break

    assert last_error is not None
    logger.error(
        "Gemini request failed after trying %s (last model=%s)",
        ", ".join(models),
        last_model,
        exc_info=last_error,
    )
    if isinstance(last_error, AIGenerationError):
        raise last_error
    if _is_timeout(last_error):
        raise AIGenerationError(
            "Gemini timed out. Please try again.", TIMEOUT_STATUS, fallback=True
        ) from last_error
    raise _upstream_error(last_error, last_model) from last_error


def _generate_groq(system_instruction: str, prompt: str, temperature: float) -> str:
    """Send the same JSON request through Groq's OpenAI-compatible endpoint.

    Some Groq models reject strict JSON mode for complex prompts with HTTP 400
    (json_validate_failed). Retry once without `response_format`; the prompt
    still asks for JSON and the caller validates it. Rate limits and 5xx get one
    short retry as well.
    """

    api_key = (settings.groq_api_key or "").strip()
    if not api_key:
        raise AIGenerationError(
            "Groq API key is not configured. Set GROQ_API_KEY in backend/.env to enable the fallback.",
            503,
            fallback=True,
        )

    model = groq_model_name()
    base_url = (settings.groq_base_url or GROQ_DEFAULT_BASE_URL).rstrip("/")
    url = f"{base_url}/chat/completions"
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    timeout = max(5, settings.groq_timeout_seconds)
    last_detail = ""

    for json_mode in (True, False):
        for attempt in (1, 2):
            payload: dict[str, object] = {
                "model": model,
                "messages": [
                    {"role": "system", "content": system_instruction},
                    {"role": "user", "content": prompt},
                ],
                "temperature": temperature,
                # Groq's free tier enforces an output-tokens-per-minute cap
                # (1000 on qwen). Keep the budget below it so summaries and
                # AskFred answers are not rejected with HTTP 429.
                "max_tokens": 800,
            }
            if json_mode:
                payload["response_format"] = {"type": "json_object"}

            try:
                response = requests.post(url, json=payload, headers=headers, timeout=timeout)
            except requests.Timeout:
                last_detail = "timeout"
                logger.warning("Groq timed out (json_mode=%s, attempt=%d)", json_mode, attempt)
                break
            except Exception as exc:  # noqa: BLE001 - normalise every request failure
                last_detail = f"{type(exc).__name__}: {str(exc)[:200]}"
                logger.warning(
                    "Groq request error (json_mode=%s, attempt=%d): %s",
                    json_mode,
                    attempt,
                    last_detail,
                )
                break

            status = response.status_code
            body = (response.text or "")[:300]
            if status == 400 and json_mode:
                last_detail = f"HTTP 400: {body}"
                logger.warning("Groq JSON mode rejected; retrying without response_format: %s", body)
                break
            if status == 429 or status >= 500:
                last_detail = f"HTTP {status}: {body}"
                logger.warning(
                    "Groq transient failure (HTTP %s, json_mode=%s, attempt=%d)",
                    status,
                    json_mode,
                    attempt,
                )
                if attempt == 1:
                    time.sleep(2)
                    continue
                break
            if status >= 400:
                last_detail = f"HTTP {status}: {body}"
                logger.warning("Groq non-retryable failure (HTTP %s): %s", status, body)
                break

            try:
                data = response.json()
                text = data["choices"][0]["message"]["content"]
            except Exception as exc:  # noqa: BLE001 - malformed provider payload
                last_detail = f"unreadable response: {type(exc).__name__}"
                logger.warning("Groq response could not be parsed: %s", str(exc)[:200])
                break

            if isinstance(text, str) and text.strip():
                _remember_model(f"groq:{model}")
                return text
            last_detail = "empty response"
            break

    logger.warning("Groq request failed after JSON/plain attempts (model=%s): %s", model, last_detail[:500])
    if last_detail.startswith("HTTP 429"):
        raise AIGenerationError(
            "Groq rate limit exceeded. Wait a moment and try again.",
            UPSTREAM_STATUS,
            fallback=True,
        )
    raise AIGenerationError(
        "Groq request failed. Check GROQ_API_KEY and GROQ_MODEL, then try again.",
        UPSTREAM_STATUS,
        fallback=True,
    )


def _generate_vectormind(
    system_instruction: str, prompt: str, temperature: float
) -> str:
    """Send the same JSON request through VectorMind's OpenAI-compatible API.

    VectorMind is an invite-only early-access fallback. It queues requests and
    can return 429/502, so retry once with a short backoff before giving up.
    The prompt asks for JSON; the caller validates it, so `response_format` is
    deliberately not sent (it is not part of the documented request schema).
    """

    api_key = (settings.vectormind_api_key or "").strip()
    if not api_key:
        raise AIGenerationError(
            "VectorMind API key is not configured. Set VECTORMIND_API_KEY "
            "(or VM_API_KEY) in backend/.env to enable this fallback.",
            503,
            fallback=True,
        )

    model = vectormind_model_name()
    base_url = (settings.vectormind_base_url or VECTORMIND_DEFAULT_BASE_URL).rstrip("/")
    url = f"{base_url}/chat/completions"
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    timeout = max(5, settings.vectormind_timeout_seconds)
    payload: dict[str, object] = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_instruction},
            {"role": "user", "content": prompt},
        ],
        "temperature": temperature,
    }
    last_detail = ""

    for attempt in (1, 2):
        try:
            response = requests.post(
                url,
                json=payload,
                headers=headers,
                timeout=(10, timeout),
            )
        except requests.Timeout:
            last_detail = "timeout"
            logger.warning("VectorMind timed out (attempt=%d)", attempt)
            break
        except Exception as exc:  # noqa: BLE001 - normalise every request failure
            last_detail = f"{type(exc).__name__}: {str(exc)[:200]}"
            logger.warning(
                "VectorMind request error (attempt=%d): %s", attempt, last_detail
            )
            break

        status = response.status_code
        body = (response.text or "")[:300]
        if status == 429 or status >= 500:
            last_detail = f"HTTP {status}: {body}"
            logger.warning(
                "VectorMind transient failure (HTTP %s, attempt=%d)", status, attempt
            )
            if attempt == 1:
                time.sleep(2)
                continue
            break
        if status >= 400:
            last_detail = f"HTTP {status}: {body}"
            logger.warning("VectorMind non-retryable failure (HTTP %s): %s", status, body)
            break

        try:
            data = response.json()
            text = data["choices"][0]["message"]["content"]
        except Exception as exc:  # noqa: BLE001 - malformed provider payload
            last_detail = f"unreadable response: {type(exc).__name__}"
            logger.warning("VectorMind response could not be parsed: %s", str(exc)[:200])
            break

        if isinstance(text, str) and text.strip():
            _remember_model(f"vectormind:{model}")
            return text
        last_detail = "empty response"
        break

    logger.warning(
        "VectorMind request failed (model=%s): %s", model, last_detail[:500]
    )
    if last_detail.startswith("HTTP 401") or last_detail.startswith("HTTP 403"):
        raise AIGenerationError(
            "VectorMind rejected the API key. Check VECTORMIND_API_KEY.",
            UPSTREAM_STATUS,
            fallback=True,
        )
    if last_detail.startswith("HTTP 429"):
        raise AIGenerationError(
            "VectorMind rate limit exceeded. Wait a moment and try again.",
            UPSTREAM_STATUS,
            fallback=True,
        )
    if last_detail.startswith("HTTP 400"):
        raise AIGenerationError(
            "VectorMind rejected the request. The prompt may be too long "
            "(about 15,000 characters).",
            UPSTREAM_STATUS,
            fallback=True,
        )
    raise AIGenerationError(
        "VectorMind request failed. Check VECTORMIND_API_KEY and VECTORMIND_MODEL, "
        "then try again.",
        UPSTREAM_STATUS,
        fallback=True,
    )


def generate_json(system_instruction: str, prompt: str, temperature: float = 0.2) -> str:
    """Ask Gemini, then Groq, then VectorMind. Returns the raw JSON text."""

    errors: list[tuple[str, str]] = []

    try:
        text = _generate_gemini(system_instruction, prompt, temperature)
        if _json_ok(text):
            return text
        errors.append(("Gemini", "returned malformed JSON"))
        logger.warning("Gemini returned malformed JSON; trying Groq")
    except AIGenerationError as exc:
        if not exc.fallback:
            raise
        errors.append(("Gemini", str(exc)))
        logger.warning("Gemini unavailable; trying Groq (%s)", exc)

    try:
        text = _generate_groq(system_instruction, prompt, temperature)
        if _json_ok(text):
            return text
        errors.append(("Groq", "returned malformed JSON"))
        logger.warning("Groq returned malformed JSON; trying VectorMind")
    except AIGenerationError as exc:
        errors.append(("Groq", str(exc)))
        logger.warning("Groq unavailable; trying VectorMind (%s)", exc)

    try:
        text = _generate_vectormind(system_instruction, prompt, temperature)
        if _json_ok(text):
            return text
        errors.append(("VectorMind", "returned malformed JSON"))
        logger.warning("VectorMind returned malformed JSON")
    except AIGenerationError as exc:
        errors.append(("VectorMind", str(exc)))
        logger.warning("VectorMind unavailable (%s)", exc)

    detail = " ".join(f"{name}: {message}" for name, message in errors)
    raise AIGenerationError(
        f"All AI providers are unavailable. {detail}",
        UPSTREAM_STATUS,
        fallback=True,
    )
