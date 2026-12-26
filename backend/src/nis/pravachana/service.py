import os
import tempfile

from fastapi import HTTPException

from src.nis import rag
from src.sarvam.client import (
    SarvamAPIError,
    dictate_with_context,
    prism_evaluate,
    text_to_speech_b64,
    translate_text,
)
from src.session import load_book, save_book


def teach_back(
    book_id: str,
    topic: str,
    filename: str | None,
    file_bytes: bytes | None,
    user_text: str | None,
) -> dict:
    session = load_book(book_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Book not found.")

    transcript = (user_text or "").strip()
    temp_path = None
    if file_bytes:
        if len(file_bytes) > 5 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="Audio upload exceeds 5 MB.")
        suffix = "." + (filename or "speech.wav").rsplit(".", 1)[-1].lower()
        try:
            fd, temp_path = tempfile.mkstemp(suffix=suffix)
            with os.fdopen(fd, "wb") as temp_file:
                temp_file.write(file_bytes)
            try:
                result = dictate_with_context(temp_path, session.language_code, session.raw_text)
                transcript = (result["text"] or result["transcript"]).strip()
            except SarvamAPIError as exc:
                raise HTTPException(status_code=502, detail="Sarvam could not transcribe the teach-back.") from exc
        finally:
            if temp_path:
                os.unlink(temp_path)
    if not transcript:
        raise HTTPException(status_code=400, detail="Provide user_text or upload an audio recording.")

    source_chunks = rag.retrieve(session, topic or transcript, top_k=4)
    source_truth = "\n".join(chunk["text"] for chunk in source_chunks)
    rubric = (
        "Judge clarity and factual accuracy for a teach-back response. "
        "Score 1-10. If score is below 8, gently reteach missing nuance "
        "and ask exactly one follow-up prompt."
    )
    try:
        result = prism_evaluate(source_truth, transcript, rubric)
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail="Sarvam could not evaluate the teach-back.") from exc

    try:
        score = max(1.0, min(10.0, float(result.get("score", 5))))
    except (TypeError, ValueError):
        score = 5.0
    score_passed = score >= 8
    verdict = str(result.get("verdict", "Needs another pass"))
    bot_reply = str(result.get("feedback", "Review the key idea and try once more."))
    next_prompt = str(result.get("next_prompt", "Explain the central idea in one sentence."))

    if score_passed:
        if topic in session.shaky_pins:
            session.shaky_pins.remove(topic)
    elif topic not in session.shaky_pins:
        session.shaky_pins.append(topic)

    language_code = session.language_code or "en-IN"
    if language_code != "en-IN":
        try:
            bot_reply = translate_text(bot_reply, language_code)
            next_prompt = translate_text(next_prompt, language_code)
        except SarvamAPIError:
            bot_reply = bot_reply
    try:
        reply_audio = text_to_speech_b64(
            f"{bot_reply} {next_prompt if not score_passed else ''}".strip(),
            language_code,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail="Sarvam could not speak the mentor reply.") from exc

    turn = {
        "topic": topic,
        "transcript": transcript,
        "score": score,
        "verdict": verdict,
        "bot_reply_text": bot_reply,
        "next_prompt": next_prompt,
        "loop_again": not score_passed,
        "engine": result.get("engine", "sarvam-105b-structured-prism-fallback"),
    }
    session.pravachana_history.append(turn)
    session.current_stage = "pravachana"
    save_book(session)
    return {
        "transcript": transcript,
        "score": score,
        "verdict": verdict,
        "bot_reply_text": bot_reply,
        "reply_audio_base64": reply_audio,
        "next_prompt": next_prompt,
        "loop_again": not score_passed,
        "shaky_pins": session.shaky_pins,
    }
