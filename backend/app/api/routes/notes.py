"""Notebook notes and tag endpoints."""

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.schemas.note import (
    NoteCreate,
    NoteListResponse,
    NoteOut,
    NoteSort,
    NoteUpdate,
    TagCreate,
    TagListResponse,
    TagOut,
)
from app.services import note_service

router = APIRouter(tags=["notebook"])

DBDep = Annotated[Session, Depends(get_db)]


@router.get("/notes", response_model=NoteListResponse)
def list_notes(
    db: DBDep,
    q: Annotated[str | None, Query(max_length=200)] = None,
    category: Annotated[Literal["personal", "meeting"] | None, Query()] = None,
    pinned: Annotated[bool | None, Query()] = None,
    tag: Annotated[str | None, Query(max_length=40)] = None,
    meeting_id: Annotated[str | None, Query(max_length=36)] = None,
    sort: Annotated[NoteSort, Query()] = "updated",
    page: Annotated[int, Query(ge=1)] = 1,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
) -> NoteListResponse:
    """List notes with search, filters, tag filtering and sorting."""

    return note_service.list_notes(
        db,
        query=q,
        category=category,
        pinned=pinned,
        tag=tag,
        meeting_id=meeting_id,
        sort=sort,
        page=page,
        limit=limit,
    )


@router.post("/notes", response_model=NoteOut, status_code=status.HTTP_201_CREATED)
def create_note(payload: NoteCreate, db: DBDep) -> NoteOut:
    """Create a note, optionally associated with a meeting/segment and tags."""

    return note_service.create_note(db, payload)


@router.get("/notes/{note_id}", response_model=NoteOut)
def get_note(note_id: str, db: DBDep) -> NoteOut:
    return note_service.get_note(db, note_id)


@router.patch("/notes/{note_id}", response_model=NoteOut)
def update_note(note_id: str, payload: NoteUpdate, db: DBDep) -> NoteOut:
    """Edit a note, pin it, change tags or link/unlink a meeting."""

    return note_service.update_note(db, note_id, payload)


@router.delete(
    "/notes/{note_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
def delete_note(note_id: str, db: DBDep) -> Response:
    note_service.delete_note(db, note_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/tags", response_model=TagListResponse)
def list_tags(db: DBDep) -> TagListResponse:
    return note_service.list_tags(db)


@router.post("/tags", response_model=TagOut, status_code=status.HTTP_201_CREATED)
def create_tag(payload: TagCreate, db: DBDep) -> TagOut:
    return note_service.create_tag(db, payload.name)


@router.delete(
    "/tags/{tag_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
def delete_tag(tag_id: str, db: DBDep) -> Response:
    note_service.delete_tag(db, tag_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
