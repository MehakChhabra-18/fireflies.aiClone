"""Phase 4 HTTP smoke test. Requires the FastAPI server on http://127.0.0.1:8000.

Covers transcript preview and import (TXT, VTT, JSON and their error cases), AskFred errors
and a grounded answer, and the import → Gemini summary flow.

Usage (from backend/):
    .\\.venv\\Scripts\\python.exe scripts\\phase4_smoke_test.py            # create + test
    .\\.venv\\Scripts\\python.exe scripts\\phase4_smoke_test.py --verify   # after a restart: find the import
    .\\.venv\\Scripts\\python.exe scripts\\phase4_smoke_test.py --cleanup  # delete the test meeting
"""

import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

BASE = os.environ.get("MEETLY_API", "http://127.0.0.1:8000/api")
IMPORT_TITLE = "Phase 4 smoke import"

TXT = """Priya Nair: Let's confirm the invoice export scope for this sprint.
Daniel Okafor: The export reuses the existing PDF renderer, so it is three points.
Elena Petrova: Agreed. Priya will write up the acceptance criteria by Friday.
Daniel Okafor: I will also check the billing queue backlog.
"""

VTT = """WEBVTT

00:00:00.000 --> 00:00:05.000
<v Priya Nair>Welcome, let's review failed payment recovery.

00:00:05.000 --> 00:00:12.500
<v Daniel Okafor>The retry queue is the main blocker.
"""

JSON_DOC = json.dumps(
    {
        "title": "JSON sample",
        "segments": [
            {"speaker": "Priya Nair", "text": "Opening remarks on billing.", "start": 0, "end": 8},
            {"speaker": "Elena Petrova", "text": "Support escalations doubled.", "start": 8, "end": 20},
        ],
    }
)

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


def provider_unavailable(body: object) -> bool:
    """True when a live AI call failed because every provider was unavailable."""

    detail = body.get("detail", "") if isinstance(body, dict) else str(body)
    text = str(detail).lower()
    return any(
        marker in text
        for marker in (
            "rate limit",
            "quota",
            "all ai providers",
            "unavailable",
            "timed out",
            "timeout",
        )
    )


def call(method: str, path: str, body: object | None = None, timeout: int = 180) -> tuple[int, object]:
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(
        f"{BASE}{path}",
        data=data,
        method=method,
        headers={"Content-Type": "application/json", "Accept": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            raw = response.read()
            return response.status, json.loads(raw) if raw else None
    except urllib.error.HTTPError as error:
        raw = error.read()
        try:
            return error.code, json.loads(raw)
        except json.JSONDecodeError:
            return error.code, raw.decode(errors="replace")


def find_import_meeting() -> dict | None:
    status, body = call("GET", f"/meetings?search={urllib.parse.quote(IMPORT_TITLE)}&limit=5")
    if status == 200 and isinstance(body, dict):
        for item in body["items"]:
            if item["title"] == IMPORT_TITLE:
                return item
    return None


def verify() -> int:
    meeting = find_import_meeting()
    check("imported meeting survives the restart", meeting is not None)
    if meeting is None:
        return 1
    status, transcript = call("GET", f"/meetings/{meeting['id']}/transcript")
    check("imported transcript segments are still stored", status == 200 and transcript["total"] == 4, str(status))
    if status == 200:
        check(
            "estimated timing flag survives the restart",
            all(segment["timestampsEstimated"] for segment in transcript["segments"]),
        )
    print(f"\n{passed} passed, {failed} failed")
    return 0 if failed == 0 else 1


def cleanup() -> int:
    meeting = find_import_meeting()
    if meeting is None:
        print("nothing to clean up")
        return 0
    status, _ = call("DELETE", f"/meetings/{meeting['id']}")
    print(f"deleted test meeting: {status}")
    return 0 if status == 204 else 1


def main() -> int:
    global passed, failed
    if "--verify" in sys.argv:
        return verify()
    if "--cleanup" in sys.argv:
        return cleanup()

    print("== transcript preview ==")
    status, body = call("POST", "/meetings/import/preview", {"format": "auto", "content": TXT})
    check("preview auto-detects plain text", status == 200 and body["format"] == "txt", str(body)[:200])
    check("preview reports speakers and estimated timing", status == 200 and body["timing"] == "estimated" and len(body["speakers"]) == 3)
    status, body = call("POST", "/meetings/import/preview", {"format": "auto", "content": VTT})
    check("preview auto-detects WebVTT", status == 200 and body["format"] == "vtt" and body["timing"] == "actual")
    status, body = call("POST", "/meetings/import/preview", {"format": "auto", "content": "   "})
    check("empty transcript returns 422", status == 422, f"({status})")
    status, body = call("POST", "/meetings/import/preview", {"format": "json", "content": '{"segments": [}'})
    check("malformed JSON returns 422 with a location", status == 422 and "Malformed JSON" in body["detail"], str(body))
    status, body = call("POST", "/meetings/import/preview", {"format": "vtt", "content": "not a vtt file"})
    check("VTT without the WEBVTT header returns 422", status == 422 and "WEBVTT" in body["detail"], str(body))

    print("== transcript import ==")
    status, body = call(
        "POST",
        "/meetings/import",
        {
            "title": "   ",
            "startsAt": "2026-12-14T10:00:00",
            "content": TXT,
        },
    )
    check("blank title returns 422", status == 422, f"({status})")

    status, body = call(
        "POST",
        "/meetings/import",
        {
            "startsAt": "2026-12-14T10:00:00",
            "content": TXT,
        },
    )
    check("missing title returns 422", status == 422, f"({status})")

    status, body = call(
        "POST",
        "/meetings/import",
        {
            "title": "Bad email",
            "startsAt": "2026-12-14T10:00:00",
            "participants": [{"name": "Someone", "email": "not-an-email"}],
            "content": TXT,
        },
    )
    check("invalid participant email returns 422", status == 422, f"({status})")

    meeting_id = None
    status, body = call(
        "POST",
        "/meetings/import",
        {
            "title": IMPORT_TITLE,
            "startsAt": "2026-12-14T10:00:00",
            "durationMinutes": 45,
            "participants": [
                {"name": "Priya Nair"},
                {"name": "priya nair"},
                {"name": "Client Lead", "email": "Client.Lead@Example.com"},
            ],
            "format": "txt",
            "content": TXT,
        },
    )
    check("TXT import returns 201", status == 201, f"({status}) {str(body)[:300]}")
    if status == 201:
        summary = body["importSummary"]
        check("duplicate participant reported as a warning", any("Duplicate" in w for w in summary["warnings"]))
        check("existing participant reused", summary["participantsReused"] >= 1)
        check("segment count matches the file", summary["segmentCount"] == 4, str(summary))
        check("imported meeting has the requested duration", body["meeting"]["durationMinutes"] == 45)
        meeting_id = body["meeting"]["id"]
        status_summary, _ = call("GET", f"/meetings/{meeting_id}/summary")
        check("no AI summary is created by import", status_summary == 404, f"({status_summary})")

    status, body = call(
        "POST",
        "/meetings/import",
        {"title": "VTT import check", "startsAt": "2026-12-14T11:00:00", "format": "auto", "content": VTT},
    )
    check("VTT import returns 201 with actual timing", status == 201 and body["importSummary"]["timing"] == "actual", f"({status})")
    if status == 201:
        call("DELETE", f"/meetings/{body['meeting']['id']}")

    status, body = call(
        "POST",
        "/meetings/import",
        {"title": "JSON import check", "startsAt": "2026-12-14T12:00:00", "format": "json", "content": JSON_DOC},
    )
    check("JSON import returns 201", status == 201, f"({status})")
    if status == 201:
        call("DELETE", f"/meetings/{body['meeting']['id']}")

    status, body = call(
        "POST",
        "/meetings/import",
        {"title": "Broken JSON", "startsAt": "2026-12-14T12:00:00", "format": "json", "content": '{"segments": [{"speaker": 1}]}'},
    )
    check("JSON with the wrong structure returns 422 with a field path", status == 422 and "segments.0" in body["detail"], str(body))

    print("== transcript and AskFred ==")
    meeting = find_import_meeting()
    if meeting is None:
        print("  FAIL  import meeting not found; skipping AskFred checks")
        failed += 1
    else:
        status, transcript = call("GET", f"/meetings/{meeting['id']}/transcript")
        check("imported transcript readable with estimated flags", status == 200 and transcript["total"] == 4 and transcript["segments"][0]["timestampsEstimated"] is True)

        status, body = call("POST", "/askfred", {"question": "   ", "meetingId": meeting["id"]})
        check("AskFred blank question returns 422", status == 422, f"({status})")
        status, body = call("POST", "/askfred", {"question": "What is discussed?", "meetingId": "missing-meeting"})
        check("AskFred unknown meeting returns 404", status == 404, f"({status})")

        status, body = call("POST", "/askfred", {"question": "What did Daniel say about the billing queue?", "meetingId": meeting["id"]}, timeout=180)
        check("AskFred answers a question about one meeting (live Gemini)", status == 200, f"({status}) {str(body)[:300]}")
        if status == 200:
            check("AskFred answer has text, basis and scope", bool(body["answer"].strip()) and body["basis"] in ("explicit", "inferred", "not_found") and body["scope"] == "meeting")
            check("AskFred returned at least one citation", len(body["references"]) >= 1, str(body)[:300])
            check("AskFred citations use the imported meeting", all(r["meetingId"] == meeting["id"] for r in body["references"]))
            check("AskFred citations carry the speaker when timed", all(r["speaker"] for r in body["references"] if r["startSeconds"] is not None))

        status, body = call("POST", "/askfred", {"question": "Summarise the whole workspace.", "meetingId": None}, timeout=180)
        check("AskFred across all meetings returns 200 (live Gemini)", status == 200 and body["scope"] == "all", f"({status})")

        print("== import then AI summary ==")
        status, body = call("POST", f"/meetings/{meeting['id']}/generate-summary", None, timeout=240)
        if status == 502 and provider_unavailable(body):
            print("  SKIP  live summary skipped: all AI providers unavailable")
        else:
            check("generate-summary works on an imported meeting (live AI)", status == 200, f"({status}) {str(body)[:300]}")
            if status == 200:
                check("summary saved with model id", body["summary"]["generatedBy"] is not None)
                first_items = len(body["actionItems"])
                status2, again = call("POST", f"/meetings/{meeting['id']}/generate-summary", None, timeout=240)
                if status2 == 502 and provider_unavailable(again):
                    # Free-tier quotas and transient provider outages can make a
                    # rapid second call fail; the first summary is preserved.
                    print("  SKIP  regeneration skipped: AI providers unavailable")
                else:
                    check("regeneration succeeds", status2 == 200, f"({status2})")
                    if status2 == 200:
                        titles = [item["title"].casefold() for item in again["actionItems"]]
                        check("regeneration does not duplicate action items", len(titles) == len(set(titles)), str(titles))
                        check("regeneration keeps the action item count stable", len(again["actionItems"]) >= first_items)

    # The live summary checks can fail when Gemini/Groq are unavailable. Always
    # remove the imported test meeting so it cannot pollute the seed/AMI checks.
    if meeting_id:
        call("DELETE", f"/meetings/{meeting_id}")

    print(f"\n{passed} passed, {failed} failed")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
