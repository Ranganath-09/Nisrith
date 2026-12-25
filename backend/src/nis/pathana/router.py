from fastapi import APIRouter, Depends

from src.nis.pathana.schemas import PathanaRequest, PathanaResponse
from src.nis.pathana.service import save_chapter
from src.session import SessionState, get_session

router = APIRouter(tags=["Pathana"])


@router.post("/api/pathana", response_model=PathanaResponse)
def pathana(
    request: PathanaRequest,
    session: SessionState = Depends(get_session),
) -> PathanaResponse:
    return save_chapter(request, session)