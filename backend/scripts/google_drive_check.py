"""Offline checks for the optional Google Drive integration.

No Google credentials are required. These tests verify that the integration
fails closed with actionable setup guidance and never leaks token fields.

Run from backend/:
    .\\.venv\\Scripts\\python.exe scripts\\google_drive_check.py
"""

import sys
from pathlib import Path

import requests

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

BASE = "http://127.0.0.1:8000"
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


def call(method: str, path: str, body: dict | None = None):
    response = requests.request(method, f"{BASE}{path}", json=body, timeout=30)
    try:
        payload = response.json()
    except ValueError:
        payload = response.text
    return response.status_code, payload


print("== status ==")
status, payload = call("GET", "/api/google/status")
check("GET /api/google/status returns 200", status == 200, f"({status})")
check("status reports configured=false without credentials", payload.get("configured") is False, str(payload)[:200])
check("status reports connected=false without credentials", payload.get("connected") is False, str(payload)[:200])
missing = payload.get("missing") or []
check("status names GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_ID" in missing, str(missing))
check("status names GOOGLE_CLIENT_SECRET", "GOOGLE_CLIENT_SECRET" in missing, str(missing))
check("status never returns access_token", "access_token" not in payload, str(payload)[:200])
check("status never returns refresh_token", "refresh_token" not in payload, str(payload)[:200])

print("== oauth start ==")
status, payload = call("GET", "/api/google/oauth/start")
check("unconfigured OAuth start returns 503", status == 503, f"({status})")
detail = payload.get("detail", "") if isinstance(payload, dict) else str(payload)
check("OAuth start explains the missing config", "GOOGLE_CLIENT_ID" in detail and "GOOGLE_CLIENT_SECRET" in detail, detail[:200])
check("OAuth start never returns a token", "access_token" not in str(payload), str(payload)[:200])

print("== recordings ==")
status, payload = call("GET", "/api/google/drive/recordings")
check("unconfigured recordings returns 503", status == 503, f"({status})")
detail = payload.get("detail", "") if isinstance(payload, dict) else str(payload)
check("recordings explains the missing config", "GOOGLE_CLIENT_ID" in detail, detail[:200])

print("== import ==")
status, payload = call(
    "POST",
    "/api/google/drive/import",
    {"file_id": "not-a-real-file", "title": "Audit import"},
)
check("unconfigured import returns 503", status == 503, f"({status})")
detail = payload.get("detail", "") if isinstance(payload, dict) else str(payload)
check("import explains the missing config", "GOOGLE_CLIENT_ID" in detail, detail[:200])

print("== disconnect is safe without credentials ==")
status, payload = call("POST", "/api/google/disconnect")
check("disconnect returns 200", status == 200, f"({status})")
check("disconnect returns connected=false", payload.get("connected") is False, str(payload)[:200])

print()
print(f"{passed} passed, {failed} failed")
raise SystemExit(1 if failed else 0)
