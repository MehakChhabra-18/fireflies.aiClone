"""Compare live API payloads against the TypeScript type contract.

The frontend types are hand-written, so this catches drift (renamed or
missing fields) that a compile pass cannot see at runtime.
"""

import json
import urllib.request

BASE = "http://127.0.0.1:8000"

# Mirror of frontend/src/types/meeting.ts (top-level keys only).
EXPECTED = {
    "MeetingListResponse": {"items", "total", "page", "limit", "pages"},
    "Meeting": {
        "id", "ownerId", "title", "description", "startsAt", "durationMinutes",
        "status", "participantCount", "participants", "topics", "hasAudio",
        "audioOriginalName", "audioSizeBytes", "createdAt", "updatedAt",
    },
    "Participant": {"id", "name", "email", "title", "role"},
    "TranscriptSegment": {
        "id", "sequence", "speakerName", "participantId", "startSeconds", "endSeconds", "text",
        "timestampsEstimated",
    },
    "TranscriptResponse": {"meetingId", "meetingTitle", "total", "segments"},
    "Summary": {
        "id", "meetingId", "content", "decisions", "nextSteps", "generatedBy", "createdAt", "updatedAt",
    },
    "ActionItem": {
        "id", "meetingId", "title", "description", "assigneeId", "assignee", "dueDate",
        "status", "position", "createdAt", "updatedAt",
    },
    "ActionItemListResponse": {"meetingId", "total", "items"},
}


def get(path: str):
    with urllib.request.urlopen(f"{BASE}{path}", timeout=15) as response:
        return json.loads(response.read().decode("utf-8"))


def check(label: str, keys: set[str], expected: set[str]) -> bool:
    missing = expected - keys
    extra = keys - expected
    status = "OK  " if not missing and not extra else "FAIL"
    if missing:
        print(f"  {status} {label}: missing {sorted(missing)}")
    if extra:
        print(f"  {status} {label}: unexpected {sorted(extra)}")
    if not missing and not extra:
        print(f"  {status} {label}: {len(keys)} keys match")
    return not missing and not extra


def main() -> int:
    ok = True

    listing = get("/api/meetings?limit=100")
    ok &= check("MeetingListResponse", set(listing), EXPECTED["MeetingListResponse"])

    meeting = listing["items"][0]
    ok &= check("Meeting", set(meeting), EXPECTED["Meeting"])
    ok &= check(
        "Participant",
        set(meeting["participants"][0]),
        EXPECTED["Participant"],
    )
    print(f"  -- status value: {meeting['status']!r}")
    if meeting["status"] not in ("processing", "processed", "failed"):
        ok = False

    transcript = get(f"/api/meetings/{meeting['id']}/transcript")
    ok &= check("TranscriptResponse", set(transcript), EXPECTED["TranscriptResponse"])
    ok &= check(
        "TranscriptSegment",
        set(transcript["segments"][0]),
        EXPECTED["TranscriptSegment"],
    )

    summary = get(f"/api/meetings/{meeting['id']}/summary")
    ok &= check("Summary", set(summary), EXPECTED["Summary"])

    actions = get(f"/api/meetings/{meeting['id']}/action-items")
    ok &= check("ActionItemListResponse", set(actions), EXPECTED["ActionItemListResponse"])
    ok &= check("ActionItem", set(actions["items"][0]), EXPECTED["ActionItem"])

    people = get("/api/participants")
    print(f"  -- /api/participants returns {len(people)} people, list endpoint: OK")
    if not people:
        ok = False

    # A create round-trip also exercises the write path end to end.
    payload = {
        "title": "Contract check meeting",
        "startsAt": "2026-12-10T09:00:00",
        "durationMinutes": 30,
        "participants": [{"name": "Contract Bot", "email": "contract.bot@example.com"}],
    }
    request = urllib.request.Request(
        f"{BASE}/api/meetings",
        data=json.dumps(payload).encode("utf-8"),
        method="POST",
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=15) as response:
        created = json.loads(response.read().decode("utf-8"))
    ok &= check("created Meeting", set(created), EXPECTED["Meeting"])

    delete = urllib.request.Request(f"{BASE}/api/meetings/{created['id']}", method="DELETE")
    with urllib.request.urlopen(delete, timeout=15) as response:
        print(f"  -- cleanup DELETE {response.status}")

    # Confirm the library is back to the seeded 8.
    after = get("/api/meetings?limit=100")
    print(f"  -- library total after cleanup: {after['total']}")
    if after["total"] != 8:
        ok = False

    print("\nRESULT:", "type contract matches the API" if ok else "CONTRACT DRIFT")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
