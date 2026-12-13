"""Public landing-page assistant endpoint."""

from fastapi import APIRouter

from app.schemas.site_assistant import SiteAssistantAnswer, SiteAssistantRequest
from app.services import site_assistant_service

router = APIRouter(tags=["site-assistant"])


@router.post("/site-assistant", response_model=SiteAssistantAnswer)
def ask(payload: SiteAssistantRequest) -> SiteAssistantAnswer:
    """Answer a visitor's question about the site and its features."""

    return site_assistant_service.answer_question(payload)
