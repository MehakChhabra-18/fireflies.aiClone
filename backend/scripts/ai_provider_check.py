"""Offline AI-provider routing tests.

These tests never call Gemini or Groq over the network. They verify the
provider order and error handling in `app.services.gemini.generate_json`:

1. Gemini success -> Gemini text is returned and Groq is not called.
2. Gemini quota/error -> Groq is called and its text is returned.
3. Both providers fail -> a fallback AIGenerationError is raised.
4. Missing Groq key -> a clear fallback error is raised.
5. Missing Gemini key -> Groq is used.
6. Malformed Gemini JSON -> Groq is used.

Run from backend/:
    .\\.venv\\Scripts\\python.exe scripts\\ai_provider_check.py
"""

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


def gemini_quota(*_: object) -> str:
    raise AIGenerationError("Gemini rate limit or quota exceeded.", 502, fallback=True)


def groq_failure(*_: object) -> str:
    raise AIGenerationError("Groq request failed.", 502, fallback=True)


def with_providers(gemini_fn, groq_fn) -> str:
    original_gemini = gemini._generate_gemini
    original_groq = gemini._generate_groq
    gemini._generate_gemini = gemini_fn
    gemini._generate_groq = groq_fn
    try:
        return gemini.generate_json("system", "prompt", 0.1)
    finally:
        gemini._generate_gemini = original_gemini
        gemini._generate_groq = original_groq


print("== Gemini success ==")
groq_called = False


def groq_must_not_run(*_: object) -> str:
    global groq_called
    groq_called = True
    return '{"answer":"groq"}'


out = with_providers(gemini_ok, groq_must_not_run)
check("Gemini success returns Gemini JSON", out == '{"answer":"gemini"}', out)
check("Gemini success does not call Groq", groq_called is False)
check(
    "Gemini success records the Gemini model",
    gemini.last_model() == gemini.model_name(),
    str(gemini.last_model()),
)

print("== Gemini quota -> Groq fallback ==")
out = with_providers(gemini_quota, groq_ok)
check("Groq is used after Gemini quota", out == '{"answer":"groq"}', out)
check(
    "Groq fallback records the Groq model",
    gemini.last_model() == f"groq:{gemini.groq_model_name()}",
    str(gemini.last_model()),
)

print("== Both providers fail ==")
try:
    with_providers(gemini_quota, groq_failure)
    check("Both providers failing raises", False)
except AIGenerationError as exc:
    check("Both providers failing raises a fallback error", exc.fallback is True)
    check(
        "Both-provider error names Gemini and Groq",
        "Gemini" in str(exc) and "Groq" in str(exc),
        str(exc)[:140],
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

print()
print(f"{passed} passed, {failed} failed")
raise SystemExit(1 if failed else 0)
