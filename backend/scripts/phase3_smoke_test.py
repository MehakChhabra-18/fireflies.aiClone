"""Phase 3 API smoke test. Requires the FastAPI server on http://127.0.0.1:8000.

Covers the AI generation error paths, topics/chapters, and action item
create / edit / complete / reopen. Creates a temporary meeting and deletes it
at the end; seeded meetings are only read, never modified.

Usage (from backend/):  .\\.venv\\Scripts\\python.exe scripts\\phase3_smoke_test.py
"""

import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

BASE = os.environ.get("MEETLY_API", "http://127.0.0.1:8000/api")
BACKEND_ROOT = Path(__file__).resolve().parents[1]

passed = 0
failed = 0


def check(label: str, condition: bool, detail: str = "") -> None:
    global passed, failed
    if condition:
        passed += 1
        print(f"  PASS  {label}")
    else:
        failed += 1
        print(f"  FAIL  {label} {detail}")


def call(method: str, path: str, body: object | None = None) -> tuple[int, object]:
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(
        f"{BASE}{path}",
        data=data,
        method=method,
        headers={"Content-Type": "application/json", "Accept": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            raw = response.read()
            return response.status, json.loads(raw) if raw else None
    except urllib.error.HTTPError as error:
        raw = error.read()
        try:
            return error.code, json.loads(raw)
        except json.JSONDecodeError:
            return error.code, raw.decode(errors="replace")


def gemini_key_configured() -> bool:
    if os.environ.get("GEMINI_API_KEY", "").strip():
        return True
    env_file = BACKEND_ROOT / ".env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            if line.startswith("GEMINI_API_KEY=") and line.split("=", 1)[1].strip():
                return True
    return False


print("== seeded library untouched ==")
status, listing = call("GET", "/meetings?limit=100")
check("library lists 8 seeded meetings", status == 200 and listing["total"] >= 8, str(listing))
seeded = listing["items"]
meeting_id = seeded[0]["id"]
seeded_ids = {meeting["id"] for meeting in seeded}
check("first listed seeded meeting has a title", bool(seeded[0]["title"]))

print("== AI generation error paths ==")
status, body = call("POST", "/meetings/does-not-exist/generate-summary")
check("unknown meeting returns 404", status == 404, f"({status})")

status, created = call(
    "POST",
    "/meetings",
    {
        "title": "Phase 3 empty transcript check",
        "startsAt": "2026-12-01T10:00:00",
        "participants": [{"name": "Smoke Tester", "email": "smoke.phase3@example.com"}],
    },
)
empty_id = created["id"]
status, body = call("POST", f"/meetings/{empty_id}/generate-summary")
check("meeting without transcript returns 422", status == 422, f"({status}) {body}")

if gemini_key_configured():
    # Generate against a throwaway imported meeting, never a seeded one: the
    # seeded summary must survive this suite (checked below).
    status, imported = call(
        "POST",
        "/meetings/import",
        {
            "title": "Phase 3 generation check",
            "startsAt": "2026-12-02T10:00:00",
            "content": (
                "Priya Nair: Let's confirm the invoice export scope for this sprint.\n"
                "Daniel Okafor: I will script the staging sandbox fixture restore.\n"
                "Priya Nair: Elena writes the acceptance criteria by Friday."
            ),
        },
    )
    generated_id = imported["meeting"]["id"] if status == 201 else None
    if generated_id is None:
        # Never fall back to a seeded meeting: that would rewrite demo data.
        print("  SKIP  generation skipped: throwaway import failed")
    else:
        status, body = call("POST", f"/meetings/{generated_id}/generate-summary")
        check(
            "with a key configured, generation either succeeds (200) or reports a Gemini error (502)",
            status in (200, 502),
            f"({status}) {body}",
        )
        call("DELETE", f"/meetings/{generated_id}")
else:
    status, body = call("POST", f"/meetings/{meeting_id}/generate-summary")
    check("missing GEMINI_API_KEY returns 503", status == 503, f"({status}) {body}")
    check(
        "missing key message names the variable",
        "GEMINI_API_KEY" in str(body.get("detail", "")) if isinstance(body, dict) else False,
    )

print("== topics / chapters ==")
status, topics = call("GET", f"/meetings/{meeting_id}/topics")
check("topics endpoint returns 200", status == 200, f"({status})")
check("topics response has items and total", isinstance(topics, dict) and "items" in topics and "total" in topics)
if isinstance(topics, dict) and topics["items"]:
    first = topics["items"][0]
    check(
        "topic items expose description/startSeconds/endSeconds",
        {"description", "startSeconds", "endSeconds"} <= set(first.keys()),
    )

print("== summary contract ==")
status, summary = call("GET", f"/meetings/{meeting_id}/summary")
check("seeded summary is served without Gemini", status == 200, f"({status})")
check("summary exposes generatedBy (null for seeded text)", isinstance(summary, dict) and "generatedBy" in summary)
check(
    "seeded summary was not regenerated by this suite",
    isinstance(summary, dict) and summary.get("generatedBy") is None,
    str(summary.get("generatedBy") if isinstance(summary, dict) else summary),
)

print("== action items: create / edit / complete / reopen ==")
status, empty_items = call("GET", f"/meetings/{empty_id}/action-items")
check("new meeting starts with no action items", status == 200 and empty_items["total"] == 0)

status, item = call(
    "POST",
    f"/meetings/{empty_id}/action-items",
    {"title": "Write smoke tests", "assigneeId": None, "dueDate": "2026-12-18"},
)
check("create action item returns 201-equivalent body", status == 201, f"({status}) {item}")
item_id = item["id"] if isinstance(item, dict) else ""
check("new item defaults to open", isinstance(item, dict) and item["status"] == "open")

status, done = call("PATCH", f"/action-items/{item_id}", {"status": "done"})
check("mark completed sets status done", status == 200 and done["status"] == "done", f"({status})")

status, reopened = call("PATCH", f"/action-items/{item_id}", {"status": "open"})
check("reopen sets status back to open", status == 200 and reopened["status"] == "open")

status, edited = call("PATCH", f"/action-items/{item_id}", {"title": "Write more smoke tests", "dueDate": None})
check(
    "edit changes title and clears due date",
    status == 200 and edited["title"] == "Write more smoke tests" and edited["dueDate"] is None,
)

status, _ = call("PATCH", f"/action-items/{item_id}", {"status": "blocked"})
check("invalid status is rejected with 422", status == 422, f"({status})")

status, _ = call("POST", f"/meetings/{empty_id}/action-items", {"title": "   "})
check("blank title is rejected with 422", status == 422, f"({status})")

status, _ = call(
    "POST",
    f"/meetings/{empty_id}/action-items",
    {"title": "Ghost assignee", "assigneeId": "00000000-0000-0000-0000-000000000000"},
)
check("assignee outside the meeting is rejected with 422", status == 422, f"({status})")

status, _ = call("PATCH", "/action-items/missing-item", {"status": "done"})
check("unknown action item returns 404", status == 404, f"({status})")

status, listed = call("GET", f"/meetings/{empty_id}/action-items")
check("created item appears in the meeting's list", status == 200 and listed["total"] == 1)

status, _ = call("DELETE", f"/action-items/{item_id}")
check("delete action item returns 204", status == 204, f"({status})")
status, after_delete = call("GET", f"/meetings/{empty_id}/action-items")
check(
    "deleted item is gone from the meeting",
    status == 200 and after_delete["total"] == 0,
    str(after_delete),
)
status, _ = call("DELETE", "/action-items/missing-item")
check("deleting an unknown action item returns 404", status == 404, f"({status})")

print("== cleanup ==")
status, _ = call("DELETE", f"/meetings/{empty_id}")
check("temporary meeting deleted", status == 204, f"({status})")
status, listing = call("GET", "/meetings?limit=100")
check("seeded meetings still present", seeded_ids <= {m["id"] for m in listing["items"]})

print()
print(f"{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
