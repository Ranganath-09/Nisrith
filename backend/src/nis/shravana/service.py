from fastapi import HTTPException

from src.nis import rag
from src.nis.shravana.schemas import ShravanaRequest, ShravanaResponse
from src.sarvam.client import (
    SarvamAPIError,
    chat_complete,
    text_to_speech_b64,
    translate_text,
)
from src.session import load_book, save_book


def create_brief(request: ShravanaRequest) -> ShravanaResponse:
    session = load_book(request.book_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Book not found.")
    if not session.raw_text.strip():
        raise HTTPException(status_code=400, detail="Load chapter text with Pathana first.")

    language_code = request.language_code or session.language_code or "en-IN"
    if request.topic:
        chunks = rag.retrieve(session, request.topic, top_k=3)
        source = "\n".join(chunk["text"] for chunk in chunks)
        prompt = f"Explain this topic clearly in a 20-second spoken explanation:\n{request.topic}\nSource:\n{source}"
    else:
        key_chunks = [chunk["text"] for chunk in session.chunks if chunk.get("flagged")][:8]
        source = "\n".join(key_chunks or [chunk["text"] for chunk in session.chunks[:8]])
        prompt = f"Create a crisp 60-second spoken summary from these key chapter ideas:\n{source}"

    try:
        script = chat_complete(
            "You are a clear active-recall reading companion. "
            "Use plain prose only. No markdown symbols, headings, bullets, or lists.",
            prompt,
        )
        if language_code != "en-IN":
            script = translate_text(script, language_code)
        audio = text_to_speech_b64(script, language_code)
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail="Sarvam could not create the spoken brief.") from exc

    cached = False
    if request.topic:
        cached = rag.attach_topic_audio(session, request.topic, audio)
    session.brief_script = script
    session.language_code = language_code
    session.current_stage = "lekhana"
    save_book(session)
    return ShravanaResponse(
        book_id=session.book_id,
        topic=request.topic,
        script=script,
        audio_base64=audio,
        language_code=language_code,
        cached=cached,
    )
