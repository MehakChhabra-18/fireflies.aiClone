"""Live checks for transcript highlights and comments."""

import os
import sqlite3
import sys
from datetime import datetime
from pathlib import Path
from uuid import uuid4

import requests

BASE = os.environ.get("MEETLY_API", "http://127.0.0.1:8000/api")
DB_PATH = Path(__file__).resolve().parents[1] / "meetly.db"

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


def import_meeting(title: str, marker: str) -> dict:
    content = f"""WEBVTT

1
00:00:00.000 --> 00:00:08.000
<v Priya Nair>{marker} first decision worth highlighting.

2
00:00:08.000 --> 00:00:16.000
<v Daniel Okafor>Second turn for comments and navigation.

3
00:00:16.000 --> 00:00:24.000
<v Priya Nair>Third turn keeps the annotation order visible.
"""
    response = requests.post(
        f"{BASE}/meetings/import",
        json={
            "title": title,
            "startsAt": datetime(2026, 12, 12, 16, 0).isoformat(),
            "format": "vtt",
            "content": content,
        },
        timeout=30,
    )
    response.raise_for_status()
    return response.json()["meeting"]


def main() -> int:
    created: list[str] = []
    try:
        print("== annotation CRUD ==")
        meeting = import_meeting("Annotation feature check", "ANNOTATION-MARKER")
        created.append(meeting["id"])
        meeting_id = meeting["id"]
        segments = requests.get(
            f"{BASE}/meetings/{meeting_id}/transcript", timeout=30
        ).json()["segments"]
        check("temporary transcript has three turns", len(segments) == 3, str(len(segments)))

        listing = requests.get(f"{BASE}/meetings/{meeting_id}/annotations", timeout=30)
        check("annotations list returns 200", listing.status_code == 200, str(listing.status_code))
        check("new meeting has no annotations", listing.json()["total"] == 0)

        created_annotation = requests.post(
            f"{BASE}/meetings/{meeting_id}/annotations",
            json={"segmentId": segments[0]["id"], "isHighlighted": True},
            timeout=30,
        )
        check("highlight create returns 201", created_annotation.status_code == 201, str(created_annotation.status_code))
        first = created_annotation.json()
        check("highlight is enabled", first["isHighlighted"] is True)
        check("highlight has no comment yet", first["comment"] is None)
        check("annotation includes its segment", first["segment"]["id"] == segments[0]["id"])
        check("annotation includes a timestamp", first["segment"]["startSeconds"] == 0)
        check("annotation includes the speaker", first["segment"]["speakerName"] == "Priya Nair")

        upsert = requests.post(
            f"{BASE}/meetings/{meeting_id}/annotations",
            json={
                "segmentId": segments[0]["id"],
                "isHighlighted": True,
                "comment": "Keep this decision in the follow-up.",
            },
            timeout=30,
        )
        check("comment upsert returns 201", upsert.status_code == 201, str(upsert.status_code))
        first = upsert.json()
        check("upsert updates the existing annotation", first["id"] == created_annotation.json()["id"])
        check("upsert stores the comment", first["comment"] == "Keep this decision in the follow-up.")

        listing = requests.get(f"{BASE}/meetings/{meeting_id}/annotations", timeout=30).json()
        check("upsert does not duplicate the segment annotation", listing["total"] == 1, str(listing["total"]))

        edit = requests.patch(
            f"{BASE}/annotations/{first['id']}",
            json={"comment": "Edited comment for the checkpoint."},
            timeout=30,
        )
        check("comment edit returns 200", edit.status_code == 200, str(edit.status_code))
        check("comment edit is persisted", edit.json()["comment"] == "Edited comment for the checkpoint.")

        unhighlight = requests.patch(
            f"{BASE}/annotations/{first['id']}",
            json={"isHighlighted": False},
            timeout=30,
        )
        check("highlight removal returns 200", unhighlight.status_code == 200, str(unhighlight.status_code))
        check("highlight is removed", unhighlight.json()["isHighlighted"] is False)
        check("comment survives highlight removal", unhighlight.json()["comment"] is not None)

        invalid_empty = requests.patch(
            f"{BASE}/annotations/{first['id']}",
            json={"isHighlighted": False, "comment": None},
            timeout=30,
        )
        check("empty annotation update is rejected with 422", invalid_empty.status_code == 422, str(invalid_empty.status_code))

        restore = requests.patch(
            f"{BASE}/annotations/{first['id']}",
            json={"isHighlighted": True},
            timeout=30,
        )
        check("highlight can be restored", restore.status_code == 200 and restore.json()["isHighlighted"] is True)

        comment_only = requests.post(
            f"{BASE}/meetings/{meeting_id}/annotations",
            json={
                "segmentId": segments[1]["id"],
                "isHighlighted": False,
                "comment": "Comment-only annotation.",
            },
            timeout=30,
        )
        check("comment-only annotation returns 201", comment_only.status_code == 201, str(comment_only.status_code))
        second = comment_only.json()
        check("comment-only annotation is not highlighted", second["isHighlighted"] is False)

        ordered = requests.get(f"{BASE}/meetings/{meeting_id}/annotations", timeout=30).json()
        check("two annotations are listed", ordered["total"] == 2, str(ordered["total"]))
        check(
            "annotations follow transcript order",
            [item["segment"]["sequence"] for item in ordered["items"]] == [1, 2],
            str([item["segment"]["sequence"] for item in ordered["items"]]),
        )

        print("== validation and missing resources ==")
        blank = requests.post(
            f"{BASE}/meetings/{meeting_id}/annotations",
            json={"segmentId": segments[2]["id"], "isHighlighted": False, "comment": "   "},
            timeout=30,
        )
        check("blank comment with no highlight is rejected with 422", blank.status_code == 422, str(blank.status_code))

        missing_segment = requests.post(
            f"{BASE}/meetings/{meeting_id}/annotations",
            json={"segmentId": str(uuid4()), "isHighlighted": True},
            timeout=30,
        )
        check("unknown segment returns 404", missing_segment.status_code == 404, str(missing_segment.status_code))

        other = import_meeting("Annotation isolation check", "ISOLATION-MARKER")
        created.append(other["id"])
        other_segment = requests.get(
            f"{BASE}/meetings/{other['id']}/transcript", timeout=30
        ).json()["segments"][0]
        wrong_meeting = requests.post(
            f"{BASE}/meetings/{meeting_id}/annotations",
            json={"segmentId": other_segment["id"], "isHighlighted": True},
            timeout=30,
        )
        check("segment from another meeting returns 404", wrong_meeting.status_code == 404, str(wrong_meeting.status_code))

        unknown_meeting = requests.get(
            f"{BASE}/meetings/{uuid4()}/annotations", timeout=30
        )
        check("unknown meeting list returns 404", unknown_meeting.status_code == 404, str(unknown_meeting.status_code))

        unknown_patch = requests.patch(
            f"{BASE}/annotations/{uuid4()}", json={"comment": "nope"}, timeout=30
        )
        check("unknown annotation edit returns 404", unknown_patch.status_code == 404, str(unknown_patch.status_code))
        unknown_delete = requests.delete(f"{BASE}/annotations/{uuid4()}", timeout=30)
        check("unknown annotation delete returns 404", unknown_delete.status_code == 404, str(unknown_delete.status_code))

        print("== delete and cascade ==")
        deleted = requests.delete(f"{BASE}/annotations/{first['id']}", timeout=30)
        check("annotation delete returns 204", deleted.status_code == 204, str(deleted.status_code))
        deleted_again = requests.delete(f"{BASE}/annotations/{first['id']}", timeout=30)
        check("deleting the same annotation again returns 404", deleted_again.status_code == 404, str(deleted_again.status_code))
        remaining = requests.get(f"{BASE}/meetings/{meeting_id}/annotations", timeout=30).json()
        check("one annotation remains after delete", remaining["total"] == 1, str(remaining["total"]))

        # A fresh highlight on the first turn is cascaded away with the meeting.
        cascade = requests.post(
            f"{BASE}/meetings/{meeting_id}/annotations",
            json={"segmentId": segments[0]["id"], "isHighlighted": True},
            timeout=30,
        )
        check("cascade annotation created", cascade.status_code == 201, str(cascade.status_code))
        requests.delete(f"{BASE}/meetings/{meeting_id}", timeout=30)
        created.remove(meeting_id)
        with sqlite3.connect(DB_PATH) as connection:
            count = connection.execute(
                "SELECT COUNT(*) FROM transcript_annotations WHERE meeting_id = ?",
                (meeting_id,),
            ).fetchone()[0]
        check("deleting the meeting cascades its annotations", count == 0, str(count))
    finally:
        for meeting_id in created:
            requests.delete(f"{BASE}/meetings/{meeting_id}", timeout=30)

    print()
    print(f"{passed} passed, {failed} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
