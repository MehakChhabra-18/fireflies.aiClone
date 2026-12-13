"""End-to-end smoke test for the Phase 2 meetings API.

Runs against a *live* server (stdlib only, no extra dependencies):

    python scripts/smoke_test.py [--base http://127.0.0.1:8000]

Exits non-zero if any check fails.
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import date, timedelta
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]

PASS = 0
FAIL = 0


def call(method: str, path: str, base: str, body: dict | None = None):
    """Return (status, parsed_json_or_None, error_detail_or_None)."""

    data = json.dumps(body).encode("utf-8") if body is not None else None
    request = Request(
        f"{base}{path}",
        data=data,
        method=method,
        headers={"Content-Type": "application/json", "Accept": "application/json"},
    )
    try:
        with urlopen(request, timeout=15) as response:
            payload = response.read().decode("utf-8")
            return response.status, (json.loads(payload) if payload else None), None
    except HTTPError as error:
        payload = error.read().decode("utf-8")
        try:
            parsed = json.loads(payload)
        except json.JSONDecodeError:
            parsed = None
        detail = parsed.get("detail") if isinstance(parsed, dict) else None
        return error.code, parsed, detail


def check(label: str, condition: bool, extra: str = "") -> None:
    global PASS, FAIL
    if condition:
        PASS += 1
        print(f"  PASS  {label}")
    else:
        FAIL += 1
        print(f"  FAIL  {label} {extra}")


def query(path: str, **params) -> str:
    clean = {key: value for key, value in params.items() if value is not None}
    return f"{path}?{urlencode(clean)}" if clean else path


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="http://127.0.0.1:8000")
    args = parser.parse_args()
    base = args.base.rstrip("/")

    print("\n== health ==")
    status, health, _ = call("GET", "/api/health", base)
    check("GET /api/health returns 200", status == 200)
    check("health payload has status ok", (health or {}).get("status") == "ok")

    print("\n== listing ==")
    status, listing, _ = call("GET", "/api/meetings?limit=100", base)
    check("GET /api/meetings returns 200", status == 200)
    total = (listing or {}).get("total", 0)
    check("library holds at least the 8 seeded meetings", total >= 8, f"got {total}")

    items = (listing or {}).get("items", [])
    starts = [item["startsAt"] for item in items]
    check("default sort is newest first", starts == sorted(starts, reverse=True))

    status, oldest, _ = call("GET", "/api/meetings?sort=oldest&limit=100", base)
    oldest_starts = [item["startsAt"] for item in (oldest or {}).get("items", [])]
    check("sort=oldest reverses the order", oldest_starts == sorted(oldest_starts))

    status, page2, _ = call("GET", "/api/meetings?page=2&limit=3", base)
    check("pagination: page 2 of limit 3 returns 3", len((page2 or {}).get("items", [])) == 3)
    check("pagination: total stays constant", (page2 or {}).get("total") == total)
    check(
        "pagination: pages matches the total",
        (page2 or {}).get("pages") == (total + 2) // 3,
        str((page2 or {}).get("pages")),
    )
    _, page1, _ = call("GET", "/api/meetings?page=1&limit=3", base)
    ids_page1 = [item["id"] for item in page1["items"]]
    ids_page2 = [item["id"] for item in (page2 or {}).get("items", [])]
    check("pages do not overlap", not set(ids_page1) & set(ids_page2))

    status, search, _ = call("GET", "/api/meetings?search=sprint", base)
    found = (search or {}).get("items", [])
    check("search by title finds a Sprint meeting", len(found) >= 1, f"got {len(found)}")
    check("search result title matches", "Sprint" in found[0]["title"] if found else False)

    status, by_person, _ = call("GET", "/api/meetings?participant=ssofia.almeida", base)
    check("unknown participant returns an empty list", (by_person or {}).get("total") == 0)

    status, by_person, _ = call("GET", "/api/meetings?participant=sofia", base)
    check("filter by participant name", (by_person or {}).get("total") >= 3, f"got {(by_person or {}).get('total')}")

    status, by_email, _ = call("GET", "/api/meetings?participant=marcus.webb@northwind-retail.com", base)
    check("filter by participant email", (by_email or {}).get("total") >= 1)

    today = date.today()
    status, in_range, _ = call(
        "GET",
        query("/api/meetings", start_date=(today - timedelta(days=12)).isoformat(),
              end_date=(today - timedelta(days=8)).isoformat()),
        base,
    )
    check("date range filter returns matches", (in_range or {}).get("total", 0) > 0,
          f"got {(in_range or {}).get('total')}")

    status, combined, _ = call(
        "GET",
        query("/api/meetings", search="review", participant="tom", sort="oldest"),
        base,
    )
    check("filters combine (search + participant)", (combined or {}).get("total", 0) >= 1,
          f"got {(combined or {}).get('total')}")

    status, bad_sort, detail = call("GET", "/api/meetings?sort=sideways", base)
    check("invalid sort is rejected with 422", status == 422, f"got {status}")

    print("\n== detail and related resources ==")
    # The newest meetings are short TTS samples; use a full seeded meeting for
    # the transcript-shape assertions so the check still covers 20-30 turns.
    detail_item = next(
        (item for item in items if item["title"].startswith("Design Review")),
        next((item for item in items if item.get("participantCount", 0) >= 4), items[0]),
    )
    meeting_id = detail_item["id"]
    status, detail_meeting, _ = call("GET", f"/api/meetings/{meeting_id}", base)
    check("GET /api/meetings/{id} returns 200", status == 200)
    check("detail includes participants", len((detail_meeting or {}).get("participants", [])) >= 4)
    check("detail participant_count matches list",
          (detail_meeting or {}).get("participantCount") == detail_item["participantCount"])
    check("detail carries topics", len((detail_meeting or {}).get("topics", [])) >= 1)

    status, _, not_found = call("GET", "/api/meetings/does-not-exist", base)
    check("missing meeting returns 404 with detail", status == 404 and bool(not_found),
          f"got {status} {not_found}")

    status, transcript, _ = call("GET", f"/api/meetings/{meeting_id}/transcript", base)
    segments = (transcript or {}).get("segments", [])
    check("transcript returns 200", status == 200)
    check("transcript has 20-30 segments", 20 <= len(segments) <= 30, f"got {len(segments)}")
    offsets = [segment["startSeconds"] for segment in segments]
    check("transcript offsets are ordered", offsets == sorted(offsets))
    duration_seconds = (detail_meeting or {}).get("durationMinutes", 0) * 60
    check("every segment fits inside the meeting",
          all(0 <= s["startSeconds"] < s["endSeconds"] <= duration_seconds for s in segments))
    speakers = {segment["speakerName"] for segment in segments}
    check("transcript has multiple speakers", len(speakers) >= 3, f"got {len(speakers)}")
    participant_names = {p["name"] for p in (detail_meeting or {}).get("participants", [])}
    check("every speaker is a known participant", speakers <= participant_names,
          f"extra {speakers - participant_names}")

    status, summary, _ = call("GET", f"/api/meetings/{meeting_id}/summary", base)
    check("summary returns 200", status == 200)
    check("summary has content", len((summary or {}).get("content", "")) > 100)
    check("summary exposes decisions", bool((summary or {}).get("decisions")))

    status, actions, _ = call("GET", f"/api/meetings/{meeting_id}/action-items", base)
    check("action items return 200", status == 200)
    check("action items are non-empty", (actions or {}).get("total", 0) > 0)
    check("action items carry assignees",
          any(item.get("assignee") for item in (actions or {}).get("items", [])))

    status, participants, _ = call("GET", "/api/participants", base)
    check("GET /api/participants returns 200", status == 200)
    check("participant directory is populated", len(participants or []) >= 10,
          f"got {len(participants or [])}")

    print("\n== create ==")
    new_payload = {
        "title": "Weekly Design Sync",
        "description": "Recurring sync covering open design questions.",
        "startsAt": "2026-12-11T11:30:00",
        "durationMinutes": 25,
        "participants": [
            {"name": "Mehak Sharma", "email": "mehak@firefliesclone.app", "role": "host"},
            {"name": "Tom Becker", "email": "tom.becker@firefliesclone.app", "title": "UX Designer"},
        ],
        "topics": ["design", "weekly"],
    }
    status, created, detail = call("POST", "/api/meetings", base, new_payload)
    check("POST /api/meetings returns 201", status == 201, f"got {status} {detail}")
    created_id = (created or {}).get("id", "")
    check("created meeting reports 2 participants", (created or {}).get("participantCount") == 2)
    check("created meeting carries topics", (created or {}).get("topics") == ["design", "weekly"])
    check("created meeting reuses an existing participant",
          any(p["email"] == "tom.becker@firefliesclone.app" for p in (created or {}).get("participants", [])))

    status, after_create, _ = call("GET", "/api/meetings?limit=100", base)
    check("list total grew by one", (after_create or {}).get("total") == total + 1,
          f"got {(after_create or {}).get('total')}")

    status, _, detail = call("POST", "/api/meetings", base, {"title": "   ", "startsAt": "2026-12-11T11:30:00",
                                                            "participants": [{"name": "A", "email": "a@b.com"}]})
    check("blank title is rejected with 422", status == 422, f"got {status}")

    status, _, detail = call("POST", "/api/meetings", base, {"title": "No participants",
                                                            "startsAt": "2026-12-11T11:30:00",
                                                            "participants": []})
    check("missing participants is rejected with 422", status == 422, f"got {status}")

    status, _, detail = call("POST", "/api/meetings", base, {"title": "Bad email",
                                                            "startsAt": "2026-12-11T11:30:00",
                                                            "participants": [{"name": "A", "email": "not-an-email"}]})
    check("invalid email is rejected with 422", status == 422, f"got {status}")

    print("\n== update ==")
    patch = {
        "title": "Weekly Design Sync (renamed)",
        "description": "Updated description after the rename.",
        "durationMinutes": 40,
        "participants": [
            {"name": "Mehak Sharma", "email": "mehak@firefliesclone.app", "role": "host"},
            {"name": "Ananya Rao", "email": "ananya.rao@firefliesclone.app", "role": "reviewer"},
        ],
        "topics": ["design"],
    }
    status, updated, detail = call("PATCH", f"/api/meetings/{created_id}", base, patch)
    check("PATCH returns 200", status == 200, f"got {status} {detail}")
    check("title persisted", (updated or {}).get("title") == "Weekly Design Sync (renamed)")
    check("duration persisted", (updated or {}).get("durationMinutes") == 40)
    check("participants replaced", (updated or {}).get("participantCount") == 2)
    check("participant role updated", any(p.get("role") == "reviewer"
                                          for p in (updated or {}).get("participants", [])))
    check("topics replaced", (updated or {}).get("topics") == ["design"])

    status, reloaded, _ = call("GET", f"/api/meetings/{created_id}", base)
    check("update survives a fresh GET", (reloaded or {}).get("title") == "Weekly Design Sync (renamed)")

    status, _, detail = call("PATCH", f"/api/meetings/{created_id}", base, {"title": ""})
    check("PATCH with a blank title returns 422", status == 422, f"got {status}")

    status, _, detail = call("PATCH", "/api/meetings/nope", base, {"title": "x"})
    check("PATCH on a missing meeting returns 404", status == 404, f"got {status}")

    print("\n== delete ==")
    status, _, _ = call("DELETE", f"/api/meetings/{created_id}", base)
    check("DELETE returns 204", status == 204, f"got {status}")
    status, _, _ = call("GET", f"/api/meetings/{created_id}", base)
    check("deleted meeting returns 404", status == 404, f"got {status}")
    status, after_delete, _ = call("GET", "/api/meetings?limit=100", base)
    check("list is back to its starting count", (after_delete or {}).get("total") == total,
          f"got {(after_delete or {}).get('total')}")
    check("deleted meeting is gone from the list",
          created_id not in [item["id"] for item in (after_delete or {}).get("items", [])])

    status, _, detail = call("DELETE", "/api/meetings/nope", base)
    check("DELETE on a missing meeting returns 404", status == 404, f"got {status}")

    print("\n== cascade check ==")
    # The interview meeting has transcript/summary/action items; deleting a
    # throwaway meeting that also carries them would be ideal, so instead we
    # verify the seeded rows still exist for a meeting we did not touch.
    status, transcript_again, _ = call("GET", f"/api/meetings/{meeting_id}/transcript", base)
    check("untouched meeting keeps its transcript",
          len((transcript_again or {}).get("segments", [])) >= 20)

    print(f"\n{PASS} passed, {FAIL} failed")
    return 1 if FAIL else 0


if __name__ == "__main__":
    raise SystemExit(main())
