"""Global search and topic directory endpoints."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.schemas.search import SearchResponse, TopicDirectoryResponse
from app.services import search_service

router = APIRouter(tags=["search"])

DBDep = Annotated[Session, Depends(get_db)]


@router.get("/search", response_model=SearchResponse)
def search(
    db: DBDep,
    q: Annotated[str, Query(min_length=1, max_length=200)],
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
) -> SearchResponse:
    """Search titles, participants, transcripts, summaries and topics in SQL."""

    return search_service.search_meetings(db, q, limit=limit)


@router.get("/topics", response_model=TopicDirectoryResponse)
def topic_directory(db: DBDep) -> TopicDirectoryResponse:
    """Every topic used by the signed-in user's meetings, with meeting counts."""

    return search_service.topic_directory(db)
