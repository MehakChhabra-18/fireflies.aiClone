"""Google Drive OAuth and recording import routes."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.session import get_db
from app.schemas.google_drive import (
    GoogleImportRequest,
    GoogleImportResponse,
    GoogleRecordingList,
    GoogleStatus,
)
from app.services import google_drive_service
from app.services.google_drive_service import GoogleDriveError

router = APIRouter(tags=["google-drive"])

DBDep = Annotated[Session, Depends(get_db)]


def _http_error(exc: GoogleDriveError) -> HTTPException:
    return HTTPException(status_code=exc.status_code, detail=exc.message)


def _require_configured() -> None:
    if google_drive_service.missing_config():
        raise HTTPException(
            status_code=503,
            detail=(
                "Google Drive is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET "
                "in backend/.env, add GOOGLE_REDIRECT_URI to the Google Cloud OAuth client, "
                "and enable the Google Drive API."
            ),
        )


@router.get("/google/status", response_model=GoogleStatus)
def get_status(db: DBDep) -> GoogleStatus:
    return google_drive_service.status(db, google_drive_service.owner(db))


@router.get("/google/oauth/start")
def oauth_start() -> RedirectResponse:
    if google_drive_service.missing_config():
        raise HTTPException(
            status_code=503,
            detail=(
                "Google Drive is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET "
                "in backend/.env, add GOOGLE_REDIRECT_URI to the Google Cloud OAuth client, "
                "and enable the Google Drive API."
            ),
        )
    state = google_drive_service.issue_state()
    return RedirectResponse(google_drive_service.auth_url(state), status_code=303)


@router.get("/google/oauth/callback")
def oauth_callback(
    db: DBDep,
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
) -> RedirectResponse:
    frontend = settings.frontend_url.rstrip("/")
    if error or not code or not state or not google_drive_service.consume_state(state):
        return RedirectResponse(f"{frontend}/meetings?google=error", status_code=303)
    try:
        google_drive_service.exchange_code(db, google_drive_service.owner(db), code)
    except GoogleDriveError:
        return RedirectResponse(f"{frontend}/meetings?google=error", status_code=303)
    return RedirectResponse(f"{frontend}/meetings?google=connected", status_code=303)


@router.get("/google/drive/recordings", response_model=GoogleRecordingList)
def list_recordings(db: DBDep) -> GoogleRecordingList:
    _require_configured()
    try:
        recordings = google_drive_service.list_recordings(db, google_drive_service.owner(db))
        return GoogleRecordingList(recordings=recordings)
    except GoogleDriveError as exc:
        raise _http_error(exc) from exc


@router.post("/google/drive/import", response_model=GoogleImportResponse)
def import_recording(payload: GoogleImportRequest, db: DBDep) -> GoogleImportResponse:
    _require_configured()
    try:
        return google_drive_service.import_recording(
            db, google_drive_service.owner(db), payload
        )
    except GoogleDriveError as exc:
        raise _http_error(exc) from exc


@router.post("/google/disconnect")
def disconnect(db: DBDep) -> dict[str, bool]:
    google_drive_service.disconnect(db, google_drive_service.owner(db))
    return {"connected": False}
