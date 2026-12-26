from fastapi import APIRouter, File, Form, Request, UploadFile

from src.limiter import limiter
from src.nis.pravachana.schemas import PravachanaResponse
from src.nis.pravachana.service import teach_back

router = APIRouter(tags=["Pravachana"])


@router.post("/api/pravachana", response_model=PravachanaResponse)
@limiter.limit("8/minute")
def pravachana(
    request: Request,
    book_id: str = Form(...),
    topic: str = Form(...),
    file: UploadFile | None = File(None),
    user_text: str | None = Form(None),
) -> PravachanaResponse:
    file_bytes = file.file.read() if file else None
    return PravachanaResponse(**teach_back(
        book_id=book_id,
        topic=topic,
        filename=file.filename if file else None,
        file_bytes=file_bytes,
        user_text=user_text,
    ))
