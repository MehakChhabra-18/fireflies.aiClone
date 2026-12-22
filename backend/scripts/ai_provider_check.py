"""Offline AI-provider routing tests.

These tests never call Gemini, Groq or VectorMind over the network. They verify
the provider order and error handling in `app.services.gemini.generate_json`:

1. Gemini success -> Gemini text is returned and the fallbacks are not called.
2. Gemini quota/error -> Groq is called and its text is returned.
3. Groq failure -> VectorMind is called and its text is returned.
4. All providers fail -> a fallback AIGenerationError is raised.
5. Missing Groq key -> a clear fallback error is raised.
6. Missing VectorMind key -> a clear fallback error is raised.
7. Missing Gemini key -> Groq is used.
8. Malformed Gemini/Groq JSON -> the next provider is used.

Run from backend/:
    .\\.venv\\Scripts\\python.exe scripts\\ai_provider_check.py
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services import gemini
from app.services.errors import AIGenerationError

passed = 0
failed = 0


def check(label: str, condition: bool, detail: str = "") -> None:
    global passed, failed
    if condition:
        passed += 1
        print(f"  PASS  {label}")
    else:
        failed += 1
        print(f"  FAIL  {label}" + (f" ({detail})" if detail else ""))


def gemini_ok(*_: object) -> str:
    gemini._remember_model(gemini.model_name())
    return '{"answer":"gemini"}'


def groq_ok(*_: object) -> str:
    gemini._remember_model(f"groq:{gemini.groq_model_name()}")
    return '{"answer":"groq"}'


def vectormind_ok(*_: object) -> str:
    gemini._remember_model(f"vectormind:{gemini.vectormind_model_name()}")
    return '{"answer":"vectormind"}'


def gemini_quota(*_: object) -> str:
    raise AIGenerationError("Gemini rate limit or quota exceeded.", 502, fallback=True)


def groq_failure(*_: object) -> str:
    raise AIGenerationError("Groq request failed.", 502, fallback=True)


def vectormind_failure(*_: object) -> str:
    raise AIGenerationError("VectorMind request failed.", 502, fallback=True)


def with_providers(gemini_fn, groq_fn, vectormind_fn=vectormind_failure) -> str:
    original_gemini = gemini._generate_gemini
    original_groq = gemini._generate_groq
    original_vectormind = gemini._generate_vectormind
    gemini._generate_gemini = gemini_fn
    gemini._generate_groq = groq_fn
    gemini._generate_vectormind = vectormind_fn
    try:
        return gemini.generate_json("system", "prompt", 0.1)
    finally:
        gemini._generate_gemini = original_gemini
        gemini._generate_groq = original_groq
        gemini._generate_vectormind = original_vectormind


print("== Gemini success ==")
groq_called = False
vectormind_called = False


def groq_must_not_run(*_: object) -> str:
    global groq_called
    groq_called = True
    return '{"answer":"groq"}'


def vectormind_must_not_run(*_: object) -> str:
    global vectormind_called
    vectormind_called = True
    return '{"answer":"vectormind"}'


out = with_providers(gemini_ok, groq_must_not_run, vectormind_must_not_run)
check("Gemini success returns Gemini JSON", out == '{"answer":"gemini"}', out)
check("Gemini success does not call Groq", groq_called is False)
check("Gemini success does not call VectorMind", vectormind_called is False)
check(
    "Gemini success records the Gemini model",
    gemini.last_model() == gemini.model_name(),
    str(gemini.last_model()),
)

print("== Gemini quota -> Groq fallback ==")
out = with_providers(gemini_quota, groq_ok, vectormind_must_not_run)
check("Groq is used after Gemini quota", out == '{"answer":"groq"}', out)
check(
    "Groq fallback records the Groq model",
    gemini.last_model() == f"groq:{gemini.groq_model_name()}",
    str(gemini.last_model()),
)
check("VectorMind is not called when Groq succeeds", vectormind_called is False)

print("== Groq failure -> VectorMind fallback ==")
out = with_providers(gemini_quota, groq_failure, vectormind_ok)
check("VectorMind is used after Gemini and Groq fail", out == '{"answer":"vectormind"}', out)
check(
    "VectorMind fallback records the VectorMind model",
    gemini.last_model() == f"vectormind:{gemini.vectormind_model_name()}",
    str(gemini.last_model()),
)

print("== All providers fail ==")
try:
    with_providers(gemini_quota, groq_failure, vectormind_failure)
    check("All providers failing raises", False)
except AIGenerationError as exc:
    check("All providers failing raises a fallback error", exc.fallback is True)
    check(
        "All-provider error names Gemini, Groq and VectorMind",
        "Gemini" in str(exc) and "Groq" in str(exc) and "VectorMind" in str(exc),
        str(exc)[:180],
    )

print("== Missing Groq key ==")
saved_groq = gemini.settings.groq_api_key
gemini.settings.groq_api_key = ""
try:
    gemini._generate_groq("system", "prompt", 0.1)
    check("Missing Groq key raises", False)
except AIGenerationError as exc:
    check("Missing Groq key raises a fallback error", exc.fallback is True)
    check(
        "Missing Groq key message names GROQ_API_KEY",
        "GROQ_API_KEY" in str(exc),
        str(exc)[:140],
    )
finally:
    gemini.settings.groq_api_key = saved_groq

print("== Missing VectorMind key ==")
saved_vectormind = gemini.settings.vectormind_api_key
gemini.settings.vectormind_api_key = ""
try:
    gemini._generate_vectormind("system", "prompt", 0.1)
    check("Missing VectorMind key raises", False)
except AIGenerationError as exc:
    check("Missing VectorMind key raises a fallback error", exc.fallback is True)
    check(
        "Missing VectorMind key message names VECTORMIND_API_KEY",
        "VECTORMIND_API_KEY" in str(exc),
        str(exc)[:140],
    )
finally:
    gemini.settings.vectormind_api_key = saved_vectormind

print("== Missing Gemini key -> Groq ==")
saved_gemini = gemini.settings.gemini_api_key
gemini.settings.gemini_api_key = ""
original_groq = gemini._generate_groq
gemini._generate_groq = groq_ok
try:
    out = gemini.generate_json("system", "prompt", 0.1)
    check("Missing Gemini key falls back to Groq", out == '{"answer":"groq"}', out)
except AIGenerationError as exc:
    check("Missing Gemini key falls back to Groq", False, str(exc)[:140])
finally:
    gemini._generate_groq = original_groq
    gemini.settings.gemini_api_key = saved_gemini

print("== Malformed Gemini JSON -> Groq ==")
out = with_providers(lambda *_: "not json", groq_ok)
check("Malformed Gemini JSON falls back to Groq", out == '{"answer":"groq"}', out)

print("== Malformed Groq JSON -> VectorMind ==")
out = with_providers(gemini_quota, lambda *_: "not json", vectormind_ok)
check("Malformed Groq JSON falls back to VectorMind", out == '{"answer":"vectormind"}', out)

print("== AI provider status ==")
from app.api.routes.health import get_ai_status  # noqa: E402 - import after path setup

status = get_ai_status()
providers = {provider["name"]: provider for provider in status["providers"]}  # type: ignore[index]
check(
    "AI status reports Gemini, Groq and VectorMind",
    set(providers) == {"gemini", "groq", "vectormind"},
    str(providers),
)
check(
    "AI status ends with the local fallback",
    status["fallbackOrder"][-1] == "local-extractive",  # type: ignore[index]
    str(status["fallbackOrder"]),
)
serialized = json.dumps(status)
configured_secrets = [
    secret
    for secret in (
        gemini.settings.gemini_api_key,
        gemini.settings.groq_api_key,
        gemini.settings.vectormind_api_key,
        gemini.settings.transcription_api_key,
    )
    if secret
]
check(
    "AI status never exposes key material",
    "sk-" not in serialized
    and '"apiKey":' not in serialized
    and '"api_key":' not in serialized
    and all(secret not in serialized for secret in configured_secrets),
    serialized[:160],
)

print()
print(f"{passed} passed, {failed} failed")
raise SystemExit(1 if failed else 0)
