from fastapi import APIRouter, File, Form, Request, UploadFile

from src.limiter import limiter
from src.nis.lekhana.schemas import DiscussRequest, LekhanaRequest, RecallResponse
from src.nis.lekhana.service import compare_recall, dictate_recall, discuss

router = APIRouter(tags=["Lekhana"])


@router.post("/api/lekhana", response_model=RecallResponse)
@limiter.limit("8/minute")
def lekhana(request: Request, body: LekhanaRequest) -> RecallResponse:
    return compare_recall(body)


@router.post("/api/lekhana/dictate", response_model=RecallResponse)
@limiter.limit("8/minute")
def lekhana_dictate(
    request: Request,
    book_id: str = Form(...),
    file: UploadFile = File(...),
) -> RecallResponse:
    return dictate_recall(book_id, file.filename or "recall.wav", file.file.read())


@router.post("/api/lekhana/discuss")
@limiter.limit("8/minute")
def lekhana_discuss(request: Request, body: DiscussRequest) -> dict:
    return discuss(body)
