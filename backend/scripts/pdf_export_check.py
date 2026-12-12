"""Live PDF export checks: short, complete, long and empty-section meetings."""

import io
import os
import sys
from datetime import datetime

import requests
from pypdf import PdfReader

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


def pdf_text(content: bytes) -> tuple[int, str]:
    reader = PdfReader(io.BytesIO(content))
    text = "\n".join(page.extract_text() or "" for page in reader.pages)
    return len(reader.pages), text.replace("\u00a0", " ")


def main() -> int:
    created: list[str] = []
    base_total = requests.get(f"{BASE}/meetings?limit=100", timeout=30).json()["total"]

    try:
        print("== complete meeting PDF ==")
        listing = requests.get(
            f"{BASE}/meetings", params={"search": "Sprint Planning", "limit": 10}, timeout=30
        ).json()
        meeting = next(
            item for item in listing["items"] if "Sprint Planning" in item["title"]
        )
        response = requests.get(f"{BASE}/meetings/{meeting['id']}/export/pdf", timeout=120)
        check("complete PDF returns 200", response.status_code == 200, str(response.status_code))
        check(
            "complete PDF is served as application/pdf",
            response.headers.get("content-type", "").startswith("application/pdf"),
            response.headers.get("content-type", ""),
        )
        disposition = response.headers.get("content-disposition", "")
        check("complete PDF is an attachment", "attachment" in disposition)
        check("complete PDF has a .pdf filename", ".pdf" in disposition, disposition)
        check("complete PDF starts with the PDF signature", response.content.startswith(b"%PDF"))
        check("complete PDF has a valid EOF marker", b"%%EOF" in response.content[-2048:])

        pages, text = pdf_text(response.content)
        check("complete PDF has at least one page", pages >= 1, str(pages))
        check("complete PDF includes the meeting title", "Sprint Planning" in text)
        check("complete PDF includes meeting metadata", "Participants:" in text)
        check("complete PDF includes the overview section", "Meeting overview" in text)
        check("complete PDF includes key decisions", "Key decisions" in text)
        check("complete PDF includes action items", "Action items" in text)
        check("complete PDF includes topics/chapters", "Topics and chapters" in text)
        check("complete PDF includes the transcript", "Transcript" in text)
        check("complete PDF includes a page number", "Page 1" in text)
        check("complete PDF includes speaker labels", "Nina Kowalski" in text or "Priya Nair" in text)

        print("== long transcript page breaks ==")
        lines = []
        speakers = ["Priya Nair", "Daniel Okafor"]
        for index in range(120):
            speaker = speakers[index % 2]
            lines.append(
                f"{speaker}: Turn {index + 1}. We reviewed the rollout checklist, the migration "
                "window, the incident follow-up and the remaining acceptance criteria before moving on."
            )
        lines.append("Daniel Okafor: FINAL-TRANSCRIPT-MARKER completed the long transcript.")
        long_import = requests.post(
            f"{BASE}/meetings/import",
            json={
                "title": "Long PDF export check",
                "startsAt": datetime(2026, 12, 12, 14, 0).isoformat(),
                "format": "txt",
                "content": "\n".join(lines),
            },
            timeout=60,
        )
        long_import.raise_for_status()
        long_id = long_import.json()["meeting"]["id"]
        created.append(long_id)
        long_pdf = requests.get(f"{BASE}/meetings/{long_id}/export/pdf", timeout=120)
        check("long PDF returns 200", long_pdf.status_code == 200, str(long_pdf.status_code))
        long_pages, long_text = pdf_text(long_pdf.content)
        check("long PDF spans multiple pages", long_pages >= 3, str(long_pages))
        check("long PDF numbers subsequent pages", "Page 2" in long_text)
        check("long PDF contains the final transcript turn", "FINAL-TRANSCRIPT-MARKER" in long_text)
        check(
            "long PDF handles a missing summary gracefully",
            "No summary has been saved" in long_text,
        )
        check("long PDF handles missing tasks gracefully", "No action items were recorded" in long_text)

        print("== empty sections and latest saved data ==")
        empty = requests.post(
            f"{BASE}/meetings",
            json={
                "title": "PDF empty section check",
                "startsAt": "2026-12-12T15:00:00",
                "durationMinutes": 15,
                "participants": [{"name": "PDF Tester", "email": "pdf.tester@example.com"}],
            },
            timeout=30,
        )
        empty.raise_for_status()
        empty_id = empty.json()["id"]
        created.append(empty_id)
        empty_pdf = requests.get(f"{BASE}/meetings/{empty_id}/export/pdf", timeout=120)
        check("empty-section PDF returns 200", empty_pdf.status_code == 200, str(empty_pdf.status_code))
        empty_pages, empty_text = pdf_text(empty_pdf.content)
        check("empty-section PDF still has a page", empty_pages >= 1)
        check("empty-section PDF notes the missing summary", "No summary has been saved" in empty_text)
        check("empty-section PDF notes the missing transcript", "No transcript is available" in empty_text)
        check("empty-section PDF notes missing topics", "No topics were recorded" in empty_text)
        check("empty-section PDF notes missing action items", "No action items were recorded" in empty_text)

        update = requests.patch(
            f"{BASE}/meetings/{empty_id}",
            json={"title": "PDF empty section check (updated)"},
            timeout=30,
        )
        check("meeting title update succeeds", update.status_code == 200, str(update.status_code))
        updated_pdf = requests.get(f"{BASE}/meetings/{empty_id}/export/pdf", timeout=120)
        _, updated_text = pdf_text(updated_pdf.content)
        check(
            "PDF reflects the latest saved title",
            "PDF empty section check (updated)" in updated_text,
        )

        print("== error handling ==")
        missing = requests.get(f"{BASE}/meetings/does-not-exist/export/pdf", timeout=30)
        check("unknown meeting PDF returns 404", missing.status_code == 404, str(missing.status_code))
    finally:
        for meeting_id in created:
            requests.delete(f"{BASE}/meetings/{meeting_id}", timeout=30)
        remaining = requests.get(f"{BASE}/meetings?limit=100", timeout=30).json()["total"]
        check("library is back to its starting count", remaining == base_total, str(remaining))

    print()
    print(f"{passed} passed, {failed} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
