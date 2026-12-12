"""Live tests for Notebook notes, tags, meeting links and sanitization."""

import os
import uuid
from datetime import datetime

import requests

BASE = os.environ.get("MEETLY_API", "http://127.0.0.1:8000/api")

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


def main() -> int:
    notes_created: list[str] = []
    tags_created: list[str] = []
    temp_meetings: list[str] = []
    baseline_tag_ids = {
        tag["id"] for tag in requests.get(f"{BASE}/tags", timeout=30).json()["items"]
    }
    try:
        meetings = requests.get(f"{BASE}/meetings", params={"limit": 10}, timeout=30).json()["items"]
        meeting = meetings[0]
        transcript = requests.get(
            f"{BASE}/meetings/{meeting['id']}/transcript", timeout=30
        ).json()
        segment = transcript["segments"][0] if transcript["segments"] else None
        unrelated = meetings[1]

        print("== create / retrieve ==")
        created = requests.post(
            f"{BASE}/notes",
            json={
                "title": "Notebook check note",
                "content": (
                    "<h2>Plan</h2><p><strong>Bold</strong> and <em>italic</em>.</p>"
                    "<script>alert(1)</script><img src=x onerror=alert(2)>"
                    '<a href="javascript:alert(3)">bad link</a>'
                ),
                "meetingId": meeting["id"],
                "tags": ["Planning", "planning", "Follow-up"],
                "source": "meeting",
            },
            timeout=30,
        )
        check("note creation returns 201", created.status_code == 201, str(created.status_code))
        note = created.json() if created.status_code == 201 else {}
        note_id = note.get("id")
        if note_id:
            notes_created.append(note_id)
        check("note is linked to the meeting", note.get("meetingId") == meeting["id"])
        check("linked note category is meeting", note.get("category") == "meeting")
        check("meeting summary is embedded", note.get("meeting", {}).get("id") == meeting["id"])
        check("tags are normalized and deduplicated", [t["name"] for t in note.get("tags", [])] == ["follow-up", "planning"])
        check("script tags are sanitized", "<script" not in note.get("content", ""))
        check("event-handler attributes are sanitized", "onerror" not in note.get("content", ""))
        check("javascript links are sanitized", "javascript:" not in note.get("content", ""))
        check("safe formatting survives sanitization", "<strong>Bold</strong>" in note.get("content", ""))
        check("meeting dates are returned", bool(note.get("meeting", {}).get("startsAt")))

        fetched = requests.get(f"{BASE}/notes/{note_id}", timeout=30)
        check("note retrieval returns 200", fetched.status_code == 200, str(fetched.status_code))
        check("note retrieval preserves the title", fetched.json().get("title") == "Notebook check note")

        print("== edit / pin / tags ==")
        pinned = requests.patch(f"{BASE}/notes/{note_id}", json={"isPinned": True}, timeout=30)
        check("pin returns 200", pinned.status_code == 200, str(pinned.status_code))
        check("pin flag is persisted", pinned.json().get("isPinned") is True)

        edited = requests.patch(
            f"{BASE}/notes/{note_id}",
            json={
                "title": "Notebook check note edited",
                "content": "<p>Updated <u>content</u>.</p>",
                "tags": ["checklist", "edited"],
            },
            timeout=30,
        )
        check("edit returns 200", edited.status_code == 200, str(edited.status_code))
        check("title edit persists", edited.json().get("title") == "Notebook check note edited")
        check("tags can be replaced", [t["name"] for t in edited.json().get("tags", [])] == ["checklist", "edited"])
        check("underlined formatting persists", "<u>content</u>" in edited.json().get("content", ""))

        print("== search, filters, sorting ==")
        personal = requests.post(
            f"{BASE}/notes",
            json={"title": "Zebra personal note", "content": "<p>Searchable lighthouse text</p>", "tags": ["personal-check"]},
            timeout=30,
        )
        personal_note = personal.json() if personal.status_code == 201 else {}
        if personal_note.get("id"):
            notes_created.append(personal_note["id"])
        check("personal note created", personal.status_code == 201 and personal_note.get("category") == "personal")
        check("personal note has no meeting", personal_note.get("meetingId") is None)

        by_search = requests.get(f"{BASE}/notes", params={"q": "lighthouse"}, timeout=30).json()
        check("search finds content", any(item["id"] == personal_note.get("id") for item in by_search["items"]))
        by_title = requests.get(f"{BASE}/notes", params={"q": "Zebra"}, timeout=30).json()
        check("search finds titles", any(item["id"] == personal_note.get("id") for item in by_title["items"]))
        by_category = requests.get(f"{BASE}/notes", params={"category": "personal"}, timeout=30).json()
        check("category filter returns personal notes", all(item["category"] == "personal" for item in by_category["items"]))
        by_pinned = requests.get(f"{BASE}/notes", params={"pinned": "true"}, timeout=30).json()
        check("pinned filter returns pinned notes", all(item["isPinned"] for item in by_pinned["items"]))
        by_tag = requests.get(f"{BASE}/notes", params={"tag": "checklist"}, timeout=30).json()
        check("tag filter returns tagged notes", {item["id"] for item in by_tag["items"]} == {note_id})
        by_name = requests.get(f"{BASE}/notes", params={"sort": "title"}, timeout=30).json()
        titles = [item["title"] for item in by_name["items"]]
        check("alphabetical sort is ordered", titles == sorted(titles, key=str.casefold), str(titles))

        print("== transcript / meeting links ==")
        if segment:
            from_segment = requests.post(
                f"{BASE}/notes",
                json={
                    "title": "Notebook transcript note",
                    "content": "<p>From a transcript segment.</p>",
                    "meetingId": meeting["id"],
                    "source": "transcript",
                    "sourceSegmentId": segment["id"],
                    "sourceStartSeconds": segment["startSeconds"],
                },
                timeout=30,
            )
            check("transcript note creation returns 201", from_segment.status_code == 201, str(from_segment.status_code))
            from_segment_body = from_segment.json() if from_segment.status_code == 201 else {}
            if from_segment_body.get("id"):
                notes_created.append(from_segment_body["id"])
            check("transcript note keeps the segment id", from_segment_body.get("sourceSegmentId") == segment["id"])
            check("transcript note keeps the timestamp", from_segment_body.get("sourceStartSeconds") == segment["startSeconds"])

        unlinked = requests.patch(f"{BASE}/notes/{note_id}", json={"meetingId": None}, timeout=30)
        check("meeting unlink returns 200", unlinked.status_code == 200, str(unlinked.status_code))
        check("unlink clears the meeting", unlinked.json().get("meetingId") is None)
        check("unlink changes category to personal", unlinked.json().get("category") == "personal")
        check("unlink clears the source segment", unlinked.json().get("sourceSegmentId") is None)
        check("unlink resets meeting provenance", unlinked.json().get("source") == "manual")

        print("== validation ==")
        bad_meeting = requests.post(
            f"{BASE}/notes",
            json={"title": "Bad meeting", "meetingId": "missing-meeting"},
            timeout=30,
        )
        check("unknown meeting returns 404", bad_meeting.status_code == 404, str(bad_meeting.status_code))
        bad_segment = requests.post(
            f"{BASE}/notes",
            json={
                "title": "Bad segment",
                "meetingId": meeting["id"],
                "sourceSegmentId": str(uuid.uuid4()),
            },
            timeout=30,
        )
        check("unknown segment returns 404", bad_segment.status_code == 404, str(bad_segment.status_code))
        other_segment = requests.get(
            f"{BASE}/meetings/{unrelated['id']}/transcript", timeout=30
        ).json()["segments"][0]
        wrong_segment = requests.post(
            f"{BASE}/notes",
            json={
                "title": "Wrong meeting segment",
                "meetingId": meeting["id"],
                "sourceSegmentId": other_segment["id"],
            },
            timeout=30,
        )
        check("segment from another meeting returns 404", wrong_segment.status_code == 404, str(wrong_segment.status_code))
        blank = requests.post(f"{BASE}/notes", json={"title": "   "}, timeout=30)
        check("blank title returns 422", blank.status_code == 422, str(blank.status_code))
        unknown = requests.get(f"{BASE}/notes/{uuid.uuid4()}", timeout=30)
        check("unknown note returns 404", unknown.status_code == 404, str(unknown.status_code))

        print("== tags API ==")
        tag_name = f"phase8-{uuid.uuid4().hex[:6]}"
        tag = requests.post(f"{BASE}/tags", json={"name": tag_name}, timeout=30)
        check("tag creation returns 201", tag.status_code == 201, str(tag.status_code))
        tag_id = tag.json().get("id")
        if tag_id:
            tags_created.append(tag_id)
        tags = requests.get(f"{BASE}/tags", timeout=30).json()
        check("tag list includes the new tag", any(item["id"] == tag_id for item in tags["items"]))
        duplicate = requests.post(f"{BASE}/tags", json={"name": tag_name.upper()}, timeout=30)
        check("tag creation is case-insensitive/idempotent", duplicate.status_code == 201 and duplicate.json().get("id") == tag_id)
        tag_deleted = requests.delete(f"{BASE}/tags/{tag_id}", timeout=30)
        check("tag deletion returns 204", tag_deleted.status_code == 204, str(tag_deleted.status_code))
        if tag_id in tags_created:
            tags_created.remove(tag_id)
        unknown_tag = requests.delete(f"{BASE}/tags/{uuid.uuid4()}", timeout=30)
        check("unknown tag deletion returns 404", unknown_tag.status_code == 404, str(unknown_tag.status_code))

        print("== cascade / meeting unlink ==")
        temp = requests.post(
            f"{BASE}/meetings",
            json={
                "title": "Notebook cascade check",
                "startsAt": "2026-12-12T23:45:00",
                "participants": [{"name": "Note Tester", "email": "note.tester@example.com"}],
            },
            timeout=30,
        ).json()
        temp_id = temp["id"]
        temp_meetings.append(temp_id)
        cascade_note = requests.post(
            f"{BASE}/notes",
            json={"title": "Cascade note", "content": "<p>Keep me</p>", "meetingId": temp_id},
            timeout=30,
        ).json()
        notes_created.append(cascade_note["id"])
        requests.delete(f"{BASE}/meetings/{temp_id}", timeout=30)
        temp_meetings.remove(temp_id)
        after_meeting_delete = requests.get(f"{BASE}/notes/{cascade_note['id']}", timeout=30)
        check("deleting a meeting keeps the note", after_meeting_delete.status_code == 200)
        check(
            "deleting a meeting unlinks the note",
            after_meeting_delete.json().get("meetingId") is None
            and after_meeting_delete.json().get("category") == "personal",
        )

        print("== delete notes ==")
        deleted = requests.delete(f"{BASE}/notes/{note_id}", timeout=30)
        check("note deletion returns 204", deleted.status_code == 204, str(deleted.status_code))
        if note_id in notes_created:
            notes_created.remove(note_id)
        missing = requests.get(f"{BASE}/notes/{note_id}", timeout=30)
        check("deleted note returns 404", missing.status_code == 404, str(missing.status_code))
    finally:
        for note_id in notes_created:
            requests.delete(f"{BASE}/notes/{note_id}", timeout=30)
        for tag_id in tags_created:
            requests.delete(f"{BASE}/tags/{tag_id}", timeout=30)
        for meeting_id in temp_meetings:
            requests.delete(f"{BASE}/meetings/{meeting_id}", timeout=30)
        # Remove tags owned by this run that no longer have notes; pre-existing
        # vocabulary entries are left alone.
        for tag in requests.get(f"{BASE}/tags", timeout=30).json()["items"]:
            if tag["noteCount"] == 0 and tag["id"] not in baseline_tag_ids:
                requests.delete(f"{BASE}/tags/{tag['id']}", timeout=30)

    print()
    print(f"{passed} passed, {failed} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
