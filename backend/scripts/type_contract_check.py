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
        "audioOriginalName", "audioContentType", "audioSizeBytes", "audioUpdatedAt",
        "audioDurationSeconds", "transcriptionStatus", "transcriptionProvider",
        "transcriptionLanguage", "transcriptionError", "summaryStatus", "summaryError",
        "processingErrorStage", "processingStage", "processingAttempts",
        "processingStartedAt", "processingCompletedAt", "createdAt", "updatedAt",
    },
    "Participant": {"id", "name", "email", "title", "role"},
    "TranscriptSegment": {
        "id", "sequence", "speakerName", "participantId", "startSeconds", "endSeconds", "text",
        "timestampsEstimated",
    },
    "TranscriptResponse": {"meetingId", "meetingTitle", "total", "segments"},
    "Summary": {
        "id", "meetingId", "content", "keyPoints", "decisions", "nextSteps", "generatedBy",
        "createdAt", "updatedAt",
    },
    "ActionItem": {
        "id", "meetingId", "title", "description", "assigneeId", "assignee", "dueDate",
        "status", "position", "createdAt", "updatedAt",
    },
    "ActionItemListResponse": {"meetingId", "total", "items"},
    "AnnotationSegment": {
        "id", "sequence", "speakerName", "startSeconds", "endSeconds", "text",
        "timestampsEstimated",
    },
    "Annotation": {
        "id", "meetingId", "segmentId", "userId", "isHighlighted", "comment", "segment",
        "createdAt", "updatedAt",
    },
    "AnnotationListResponse": {"meetingId", "total", "items"},
    "Note": {
        "id", "userId", "meetingId", "title", "content", "category", "isPinned",
        "source", "sourceSegmentId", "sourceStartSeconds", "meeting", "tags",
        "createdAt", "updatedAt",
    },
    "NoteMeeting": {"id", "title", "startsAt"},
    "NoteTag": {"id", "name"},
    "NoteListResponse": {"items", "total", "page", "limit", "pages"},
    "NoteTagCount": {"id", "name", "noteCount"},
    "NoteTagListResponse": {"items", "total"},
}


def get(path: str):
    with urllib.request.urlopen(f"{BASE}{path}", timeout=15) as response:
        return json.loads(response.read().decode("utf-8"))


def send(method: str, path: str, payload: dict | None = None):
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    request = urllib.request.Request(
        f"{BASE}{path}",
        data=data,
        method=method,
        headers={"Content-Type": "application/json"} if data else {},
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        body = response.read().decode("utf-8")
        return response.status, (json.loads(body) if body else None)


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
    baseline_total = listing["total"]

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

    # Annotation round-trip on a throwaway imported transcript.
    status, imported = send(
        "POST",
        "/api/meetings/import",
        {
            "title": "Contract annotation meeting",
            "startsAt": "2026-12-10T10:00:00",
            "format": "txt",
            "content": "Contract Bot: This turn exists only to verify annotation contracts.",
        },
    )
    annotation_meeting = imported["meeting"]
    segment = get(f"/api/meetings/{annotation_meeting['id']}/transcript")["segments"][0]
    status, annotation = send(
        "POST",
        f"/api/meetings/{annotation_meeting['id']}/annotations",
        {
            "segmentId": segment["id"],
            "isHighlighted": True,
            "comment": "Contract annotation",
        },
    )
    ok &= check("created Annotation", set(annotation), EXPECTED["Annotation"])
    ok &= check(
        "AnnotationSegment",
        set(annotation["segment"]),
        EXPECTED["AnnotationSegment"],
    )
    status, annotation_list = send(
        "GET", f"/api/meetings/{annotation_meeting['id']}/annotations"
    )
    ok &= check(
        "AnnotationListResponse",
        set(annotation_list),
        EXPECTED["AnnotationListResponse"],
    )
    send("DELETE", f"/api/annotations/{annotation['id']}")
    send("DELETE", f"/api/meetings/{annotation_meeting['id']}")
    print("  -- annotation create/list/delete round-trip: OK")

    # Notebook round-trip: note + meeting link + normalized tag + read view.
    status, note = send(
        "POST",
        "/api/notes",
        {
            "title": "Contract notebook note",
            "content": "<h2>Heading</h2><p><strong>Bold</strong></p>",
            "meetingId": meeting["id"],
            "tags": ["Contract", "contract", "Follow-up"],
            "source": "meeting",
        },
    )
    ok &= check("created Note", set(note), EXPECTED["Note"])
    ok &= check("NoteMeeting", set(note["meeting"]), EXPECTED["NoteMeeting"])
    ok &= check("NoteTag", set(note["tags"][0]), EXPECTED["NoteTag"])
    ok &= check(
        "NoteListResponse",
        set(get("/api/notes?limit=5")),
        EXPECTED["NoteListResponse"],
    )
    tags = get("/api/tags")
    ok &= check("NoteTagListResponse", set(tags), EXPECTED["NoteTagListResponse"])
    ok &= check("NoteTagCount", set(tags["items"][0]), EXPECTED["NoteTagCount"])
    status, updated = send("PATCH", f"/api/notes/{note['id']}", {"meetingId": None, "isPinned": True})
    ok &= check("updated Note", set(updated), EXPECTED["Note"])
    if updated["category"] != "personal" or updated["meetingId"] is not None:
        print("  FAIL unlinked Note did not become personal")
        ok = False
    send("DELETE", f"/api/notes/{note['id']}")
    for tag in get("/api/tags")["items"]:
        if tag["noteCount"] == 0:
            send("DELETE", f"/api/tags/{tag['id']}")
    print("  -- note create/list/update/delete round-trip: OK")

    # Confirm the library is back to its starting count.
    after = get("/api/meetings?limit=100")
    print(f"  -- library total after cleanup: {after['total']}")
    if after["total"] != baseline_total:
        ok = False

    print("\nRESULT:", "type contract matches the API" if ok else "CONTRACT DRIFT")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
