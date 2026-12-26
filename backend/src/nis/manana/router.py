from fastapi import APIRouter, Request

from src.limiter import limiter
from src.nis.manana.schemas import (
    MananaEvaluateRequest,
    MananaEvaluateResponse,
    MananaRequest,
    MananaResponse,
)
from src.nis.manana.service import evaluate_answer, generate_questions

router = APIRouter(tags=["Manana"])


@router.post("/api/manana", response_model=MananaResponse)
@limiter.limit("8/minute")
def manana(request: Request, body: MananaRequest) -> MananaResponse:
    return generate_questions(body)


@router.post("/api/manana/evaluate", response_model=MananaEvaluateResponse)
@limiter.limit("8/minute")
def manana_evaluate(request: Request, body: MananaEvaluateRequest) -> MananaEvaluateResponse:
    return evaluate_answer(body)
