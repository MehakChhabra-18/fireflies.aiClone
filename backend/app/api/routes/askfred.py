"""AskFred question-answering endpoint."""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.schemas.askfred import AskFredAnswer, AskFredRequest
from app.services import askfred_service

router = APIRouter(tags=["askfred"])

DBDep = Annotated[Session, Depends(get_db)]


@router.post("/askfred", response_model=AskFredAnswer)
def ask(payload: AskFredRequest, db: DBDep) -> AskFredAnswer:
    """Answer a question using one meeting's content, or all of them."""

    return askfred_service.answer_question(db, payload)
