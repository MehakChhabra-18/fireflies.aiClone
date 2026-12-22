"""Google OAuth + Drive recording import.

The flow is deliberately server-side:

1. ``/api/google/oauth/start`` redirects to Google with the Drive read-only scope.
2. ``/api/google/oauth/callback`` exchanges the code and stores the tokens in
   the local ``google_credentials`` table. Tokens are never returned by an API.
3. ``/api/google/drive/recordings`` lists audio/video files in the user's Drive.
4. ``/api/google/drive/import`` downloads one file, stores it in the audio
   directory and creates a meeting. A transcript is optional because Google
   Meet recordings do not always ship with one.

Without ``GOOGLE_CLIENT_ID`` / ``GOOGLE_CLIENT_SECRET`` every live step returns
a clear setup message; the rest of the app keeps working.
"""

from __future__ import annotations

import logging
import secrets
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlencode
from uuid import uuid4

import requests
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import GoogleCredential, Meeting, User
from app.models.types import utcnow
from app.schemas.google_drive import (
    GoogleImportRequest,
    GoogleImportResponse,
    GoogleRecording,
    GoogleStatus,
)
from app.schemas.transcript import TranscriptImportIn
from app.services import audio_service, processing_pipeline
from app.services.meeting_service import get_meeting, get_or_create_owner
from app.services.transcript_import_service import import_transcript

logger = logging.getLogger(__name__)

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
DRIVE_API = "https://www.googleapis.com/drive/v3"
STATE_TTL_SECONDS = 600

# MIME -> stored extension. MP4/WebM audio is playable in the browser's audio
# element; the player shows the actual duration from the file.
ALLOWED_MIME = {
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/mp4": ".m4a",
    "video/mp4": ".mp4",
    "audio/webm": ".webm",
    "video/webm": ".webm",
    "audio/ogg": ".ogg",
}

_states: dict[str, float] = {}


class GoogleDriveError(Exception):
    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _configured() -> bool:
    return bool(settings.google_client_id.strip() and settings.google_client_secret.strip())


def missing_config() -> list[str]:
    missing: list[str] = []
    if not settings.google_client_id.strip():
        missing.append("GOOGLE_CLIENT_ID")
    if not settings.google_client_secret.strip():
        missing.append("GOOGLE_CLIENT_SECRET")
    return missing


def _scopes() -> list[str]:
    scopes = [item.strip() for item in settings.google_drive_scopes.split() if item.strip()]
    return scopes or ["https://www.googleapis.com/auth/drive.readonly"]


def _credentials(db: Session, user: User) -> GoogleCredential | None:
    return db.scalar(select(GoogleCredential).where(GoogleCredential.user_id == user.id))


def status(db: Session, user: User) -> GoogleStatus:
    configured = _configured()
    return GoogleStatus(
        configured=configured,
        connected=_credentials(db, user) is not None,
        redirect_uri=settings.google_redirect_uri if configured else None,
        scopes=_scopes() if configured else [],
        missing=missing_config(),
    )


def issue_state() -> str:
    state = secrets.token_urlsafe(24)
    now = time.time()
    for key, expiry in list(_states.items()):
        if expiry < now:
            _states.pop(key, None)
    _states[state] = now + STATE_TTL_SECONDS
    return state


def consume_state(state: str) -> bool:
    expiry = _states.pop(state, None)
    return expiry is not None and expiry >= time.time()


def auth_url(state: str) -> str:
    query = urlencode(
        {
            "client_id": settings.google_client_id.strip(),
            "redirect_uri": settings.google_redirect_uri,
            "response_type": "code",
            "scope": " ".join(_scopes()),
            "access_type": "offline",
            "include_granted_scopes": "true",
            "prompt": "consent",
            "state": state,
        }
    )
    return f"{GOOGLE_AUTH_URL}?{query}"


def _save_tokens(db: Session, user: User, payload: dict) -> None:
    expires_in = int(payload.get("expires_in") or 3600)
    expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(seconds=expires_in)
    credential = _credentials(db, user)
    if credential is None:
        credential = GoogleCredential(
            user_id=user.id,
            access_token=payload["access_token"],
            refresh_token=payload.get("refresh_token"),
            expires_at=expires_at,
            scope=payload.get("scope"),
        )
        db.add(credential)
    else:
        credential.access_token = payload["access_token"]
        if payload.get("refresh_token"):
            credential.refresh_token = payload["refresh_token"]
        credential.expires_at = expires_at
        credential.scope = payload.get("scope") or credential.scope
    db.commit()


def exchange_code(db: Session, user: User, code: str) -> None:
    try:
        response = requests.post(
            GOOGLE_TOKEN_URL,
            data={
                "client_id": settings.google_client_id.strip(),
                "client_secret": settings.google_client_secret.strip(),
                "redirect_uri": settings.google_redirect_uri,
                "code": code,
                "grant_type": "authorization_code",
            },
            timeout=30,
        )
    except requests.RequestException as exc:
        logger.warning("Google token exchange failed: %s", type(exc).__name__)
        raise GoogleDriveError("Google could not be reached. Try connecting again.", 502) from exc
    if response.status_code != 200:
        logger.warning("Google token exchange rejected with HTTP %s", response.status_code)
        raise GoogleDriveError("Google rejected the authorization. Try connecting again.", 400)
    _save_tokens(db, user, response.json())


def _access_token(db: Session, user: User) -> str:
    credential = _credentials(db, user)
    if credential is None:
        raise GoogleDriveError(
            "Google Drive is not connected. Open /api/google/oauth/start and authorize the app.",
            409,
        )
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    if credential.expires_at and credential.expires_at <= now + timedelta(seconds=60):
        if not credential.refresh_token:
            raise GoogleDriveError("Google authorization expired. Reconnect Google Drive.", 409)
        try:
            response = requests.post(
                GOOGLE_TOKEN_URL,
                data={
                    "client_id": settings.google_client_id.strip(),
                    "client_secret": settings.google_client_secret.strip(),
                    "refresh_token": credential.refresh_token,
                    "grant_type": "refresh_token",
                },
                timeout=30,
            )
        except requests.RequestException as exc:
            raise GoogleDriveError("Google could not be reached. Try again.", 502) from exc
        if response.status_code != 200:
            logger.warning("Google token refresh rejected with HTTP %s", response.status_code)
            raise GoogleDriveError("Google authorization expired. Reconnect Google Drive.", 409)
        payload = response.json()
        credential.access_token = payload["access_token"]
        credential.expires_at = now + timedelta(seconds=int(payload.get("expires_in") or 3600))
        db.commit()
    return credential.access_token


def list_recordings(db: Session, user: User) -> list[GoogleRecording]:
    token = _access_token(db, user)
    try:
        response = requests.get(
            f"{DRIVE_API}/files",
            headers={"Authorization": f"Bearer {token}"},
            params={
                "q": "(mimeType contains 'audio/' or mimeType contains 'video/') and trashed = false",
                "fields": "files(id,name,mimeType,size,modifiedTime,webViewLink)",
                "pageSize": 50,
                "orderBy": "modifiedTime desc",
            },
            timeout=30,
        )
    except requests.RequestException as exc:
        raise GoogleDriveError("Google Drive could not be reached. Try again.", 502) from exc
    if response.status_code == 401:
        raise GoogleDriveError("Google authorization expired. Reconnect Google Drive.", 409)
    if response.status_code != 200:
        logger.warning("Google Drive list failed with HTTP %s", response.status_code)
        raise GoogleDriveError("Google Drive could not be read. Try again.", 502)
    files = response.json().get("files", [])
    return [
        GoogleRecording(
            id=item["id"],
            name=item.get("name") or "Untitled recording",
            mime_type=item.get("mimeType") or "",
            size=int(item["size"]) if item.get("size") else None,
            modified_time=item.get("modifiedTime"),
            web_view_link=item.get("webViewLink"),
        )
        for item in files
    ]


def _download(db: Session, user: User, file_id: str) -> tuple[dict, bytes]:
    token = _access_token(db, user)
    try:
        meta = requests.get(
            f"{DRIVE_API}/files/{file_id}",
            headers={"Authorization": f"Bearer {token}"},
            params={"fields": "id,name,mimeType,size,modifiedTime"},
            timeout=30,
        )
    except requests.RequestException as exc:
        raise GoogleDriveError("Google Drive could not be reached. Try again.", 502) from exc
    if meta.status_code != 200:
        raise GoogleDriveError("The selected recording could not be found in Google Drive.", 404)
    info = meta.json()
    mime = info.get("mimeType") or ""
    if mime not in ALLOWED_MIME:
        raise GoogleDriveError(
            "The selected Drive file is not a supported audio or video recording.", 422
        )
    limit = settings.max_audio_upload_mb * 1024 * 1024
    size = int(info.get("size") or 0)
    if size and size > limit:
        raise GoogleDriveError(
            f"The recording is larger than the {settings.max_audio_upload_mb} MB limit.", 413
        )
    try:
        media = requests.get(
            f"{DRIVE_API}/files/{file_id}",
            headers={"Authorization": f"Bearer {token}"},
            params={"alt": "media"},
            timeout=120,
        )
    except requests.RequestException as exc:
        raise GoogleDriveError("The recording download failed. Try again.", 502) from exc
    if media.status_code != 200:
        raise GoogleDriveError("The recording download failed. Try again.", 502)
    content = media.content
    if len(content) > limit:
        raise GoogleDriveError(
            f"The recording is larger than the {settings.max_audio_upload_mb} MB limit.", 413
        )
    return info, content


def _attach_audio(meeting: Meeting, info: dict, filename: str, content_type: str, size: int) -> None:
    meeting.audio_filename = filename
    meeting.audio_original_name = info.get("name") or filename
    meeting.audio_content_type = content_type
    meeting.audio_size_bytes = size
    meeting.audio_updated_at = utcnow()
    meeting.audio_duration_seconds = None


def import_recording(
    db: Session, user: User, payload: GoogleImportRequest
) -> GoogleImportResponse:
    info, content = _download(db, user, payload.file_id)
    mime = info.get("mimeType") or ""
    extension = ALLOWED_MIME.get(mime, ".bin")
    filename = f"google-{uuid4().hex}{extension}"
    (audio_service.storage_dir() / filename).write_bytes(content)

    title = (payload.title or Path(info.get("name") or "").stem or "Google Drive recording").strip()
    title = title[:255] or "Google Drive recording"
    starts_at = payload.starts_at or datetime.now()
    duration = payload.duration_minutes or 30

    if payload.transcript and payload.transcript.strip():
        imported = import_transcript(
            db,
            TranscriptImportIn(
                title=title,
                starts_at=starts_at,
                duration_minutes=duration,
                participants=[],
                format="auto",
                content=payload.transcript,
            ),
        )
        meeting = db.get(Meeting, imported.meeting.id)
        if meeting is None:
            raise GoogleDriveError("The imported meeting could not be loaded.", 500)
        _attach_audio(meeting, info, filename, mime, len(content))
        meeting.description = (
            "Imported from Google Drive. A transcript was supplied with the recording."
        )
        db.commit()
        return GoogleImportResponse(meeting=get_meeting(db, meeting.id), transcript_imported=True)

    meeting = Meeting(
        owner_id=user.id,
        title=title,
        description=(
            "Imported from Google Drive. No transcript was supplied, so the recording is "
            "transcribed automatically before its AI summary is generated."
        ),
        starts_at=starts_at,
        duration_minutes=duration,
        status="processed",
    )
    db.add(meeting)
    db.flush()
    _attach_audio(meeting, info, filename, mime, len(content))
    db.commit()
    processing_pipeline.enqueue_meeting_pipeline(db, meeting, auto_transcribe=True)
    return GoogleImportResponse(meeting=get_meeting(db, meeting.id), transcript_imported=False)


def disconnect(db: Session, user: User) -> None:
    db.execute(delete(GoogleCredential).where(GoogleCredential.user_id == user.id))
    db.commit()


def owner(db: Session) -> User:
    return get_or_create_owner(db)
