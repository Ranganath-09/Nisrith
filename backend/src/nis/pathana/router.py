from fastapi import APIRouter, File, Form, Request, UploadFile

from src.limiter import limiter
from src.nis.pathana.schemas import PathanaRequest, PathanaResponse
from src.nis.pathana.service import save_chapter, upload_document

router = APIRouter(tags=["Pathana"])


@router.post("/api/pathana", response_model=PathanaResponse)
@limiter.limit("8/minute")
def pathana(request: Request, body: PathanaRequest) -> PathanaResponse:
    return save_chapter(body)


@router.post("/api/pathana/upload", response_model=PathanaResponse)
@limiter.limit("8/minute")
def pathana_upload(
    request: Request,
    file: UploadFile = File(...),
    title: str = Form("Uploaded book"),
    language_code: str = Form("en-IN"),
    book_id: str | None = Form(None),
) -> PathanaResponse:
    file_bytes = file.file.read()
    return upload_document(
        title=title,
        language_code=language_code,
        book_id=book_id,
        filename=file.filename or "document",
        file_bytes=file_bytes,
    )
