from fastapi import APIRouter, Depends, Request

from src.limiter import limiter
from src.nis.shravana.schemas import ShravanaRequest, ShravanaResponse
from src.nis.shravana.service import create_brief
from src.session import SessionState, get_session

router = APIRouter(tags=["Shravana"])


@router.post("/api/shravana", response_model=ShravanaResponse)
@limiter.limit("5/minute")
def shravana(
    request: Request,
    body: ShravanaRequest,
    session: SessionState = Depends(get_session),
) -> ShravanaResponse:
    return create_brief(session, body.language_code)