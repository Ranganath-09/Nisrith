from fastapi import APIRouter, Request

from src.limiter import limiter
from src.nis.shravana.schemas import ShravanaRequest, ShravanaResponse
from src.nis.shravana.service import create_brief

router = APIRouter(tags=["Shravana"])


@router.post("/api/shravana", response_model=ShravanaResponse)
@limiter.limit("8/minute")
def shravana(request: Request, body: ShravanaRequest) -> ShravanaResponse:
    return create_brief(body)
