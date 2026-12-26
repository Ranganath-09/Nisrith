import os
import tempfile

from fastapi import HTTPException

from src.nis import rag
from src.nis.lekhana.schemas import DiscussRequest, LekhanaRequest, RecallResponse
from src.sarvam.client import (
    SarvamAPIError,
    chat_complete,
    dictate_with_context,
    prism_evaluate,
)
from src.session import load_book, save_book


def _evaluate_recall(session, user_text: str) -> RecallResponse:
    result = rag.evaluate_coverage(session, user_text)
    try:
        prism = prism_evaluate(
            context=session.raw_text[:10000],
            user_input=user_text,
            rubric="Accuracy, completeness, and fidelity to the source. Avoid unsupported claims.",
        )
        prism_score = prism.get("score")
        if isinstance(prism_score, (int, float)):
            bm25_score = result["coverage_score"]
            combined = round((bm25_score + max(0, min(10, float(prism_score))) * 10) / 2)
            result["coverage_score"] = max(0, min(100, combined))
        result["prism"] = prism
    except SarvamAPIError:
        pass

    session.recall_map = result
    session.current_stage = "manana"
    save_book(session)
    return RecallResponse(**result)


def compare_recall(request: LekhanaRequest) -> RecallResponse:
    session = load_book(request.book_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Book not found.")
    if len(request.user_summary.strip()) < 10:
        raise HTTPException(status_code=400, detail="A recall summary must contain at least 10 characters.")
    try:
        return _evaluate_recall(session, request.user_summary)
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail="Sarvam could not evaluate the recall.") from exc


def dictate_recall(book_id: str, filename: str, file_bytes: bytes) -> RecallResponse:
    session = load_book(book_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Book not found.")
    suffix = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ".wav"
    path = None
    try:
        fd, path = tempfile.mkstemp(suffix=suffix)
        with os.fdopen(fd, "wb") as temp_file:
            temp_file.write(file_bytes)
        try:
            result = dictate_with_context(path, session.language_code, session.raw_text)
            transcript = result["text"] or result["transcript"]
        except SarvamAPIError as exc:
            raise HTTPException(status_code=502, detail="Sarvam Dictate could not transcribe the audio.") from exc
        if not transcript.strip():
            raise HTTPException(status_code=400, detail="No spoken recall was detected.")
        return _evaluate_recall(session, transcript)
    finally:
        if path:
            os.unlink(path)


def discuss(request: DiscussRequest) -> dict:
    session = load_book(request.book_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Book not found.")
    chunks = rag.retrieve(session, request.question, top_k=3)
    source = "\n".join(chunk["text"] for chunk in chunks)
    try:
        answer = chat_complete(
            "Explain one missed or difficult point concisely using only the source context. "
            "Use plain language and no markdown symbols.",
            f"User question:\n{request.question}\n\nSource chunks:\n{source}",
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail="Sarvam could not answer the discussion question.") from exc
    entry = {
        "question": request.question,
        "answer": answer,
        "source_chunks": [chunk["chunk_id"] for chunk in chunks],
    }
    session.side_chat.append(entry)
    save_book(session)
    return entry
