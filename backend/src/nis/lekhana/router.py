from fastapi import APIRouter, Depends, Request

from src.limiter import limiter
from src.nis.lekhana.schemas import LekhanaRequest, RecallGapMap
from src.nis.lekhana.service import compare_recall
from src.session import SessionState, get_session

router = APIRouter(tags=["Lekhana"])


@router.post("/api/lekhana", response_model=RecallGapMap)
@limiter.limit("5/minute")
def lekhana(
    request: Request,
    body: LekhanaRequest,
    session: SessionState = Depends(get_session),
) -> RecallGapMap:
    return compare_recall(body, session)