import json
import re

from fastapi import HTTPException

from src.nis import rag
from src.nis.pathana.schemas import PathanaRequest, PathanaResponse
from src.sarvam.client import SarvamAPIError, chat_complete, extract_document_text
from src.session import BookSession, load_book, save_book


def _extract_topics(raw_text: str, existing_flags: list[str]) -> list[str]:
    system_prompt = (
        "Identify the 5 to 8 most important, distinct key topics in the source chapter. "
        "Return strict JSON as an array of short topic strings only. "
        "Do not include explanations or markdown."
    )
    response = chat_complete(system_prompt, f"Source chapter:\n{raw_text}")
    clean = re.sub(r"^```(?:json)?\s*|\s*```$", "", response.strip(), flags=re.I)
    try:
        topics = json.loads(clean)
        if isinstance(topics, list):
            result = [str(topic).strip() for topic in topics if str(topic).strip()]
            if result:
                return result[:8]
    except json.JSONDecodeError:
        pass
    if existing_flags:
        return existing_flags[:8]
    return [sentence[:80].strip() for sentence in re.split(r"[.!?]", raw_text) if sentence.strip()][:8]


def save_chapter(request: PathanaRequest) -> PathanaResponse:
    if len(request.raw_text) < 20:
        raise HTTPException(status_code=400, detail="Chapter text must contain at least 20 characters.")
    try:
        topics = _extract_topics(request.raw_text, request.flagged_lines)
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail="Sarvam could not identify chapter topics.") from exc

    session = load_book(request.book_id) if request.book_id else None
    if session is None:
        session = BookSession()
    session.title = request.title
    session.raw_text = request.raw_text
    session.language_code = request.language_code
    session.flagged_topics = topics
    session.chunks = rag.build_chunks(request.raw_text, topics)
    session.current_stage = "shravana"
    save_book(session)
    return PathanaResponse(
        book_id=session.book_id,
        title=session.title,
        chunk_count=len(session.chunks),
        flagged_topics=session.flagged_topics,
        chunks=session.chunks,
    )


def upload_document(title: str, language_code: str, book_id: str | None, filename: str, file_bytes: bytes) -> PathanaResponse:
    if len(file_bytes) > 20 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Uploaded document exceeds 20 MB.")
    allowed = {".pdf", ".png", ".jpg", ".jpeg"}
    suffix = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if suffix not in allowed:
        raise HTTPException(status_code=400, detail="Upload a PDF, PNG, JPG, or JPEG file.")
    try:
        raw_text = extract_document_text(file_bytes, filename)
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail="Sarvam Document AI could not extract text.") from exc
    if len(raw_text.strip()) < 20:
        raise HTTPException(status_code=400, detail="The document did not contain enough readable text.")
    raw_text = raw_text[:15000]
    return save_chapter(PathanaRequest(
        title=title,
        raw_text=raw_text,
        book_id=book_id,
        language_code=language_code,
    ))
