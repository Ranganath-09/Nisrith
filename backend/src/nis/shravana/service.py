from fastapi import HTTPException

from src.sarvam.client import (
    SarvamAPIError,
    chat_complete,
    text_to_speech_b64,
)
from src.session import SessionState, save_session
from src.nis.shravana.schemas import ShravanaResponse


def create_brief(session: SessionState, language_code: str) -> ShravanaResponse:
    if not session.raw_text.strip():
        raise HTTPException(
            status_code=400,
            detail="Load chapter text with Pathana before starting Shravana.",
        )

    flagged = "\n".join(f"- {line}" for line in session.flagged_lines) or "None"
    try:
        brief_script = chat_complete(
            system_prompt=(
                "You are a clear, accurate active-recall reading companion. "
                "Create a crisp spoken brief that takes about 60 seconds to read aloud. "
                "Use plain prose only: no markdown, bullets, headings, or symbols. "
                "Stay faithful to the source and emphasize its central ideas."
            ),
            user_prompt=(
                f"Chapter text:\n{session.raw_text}\n\n"
                f"Reader-flagged lines to emphasize when relevant:\n{flagged}"
            ),
        )
        audio_base64 = text_to_speech_b64(brief_script, language_code=language_code)
    except SarvamAPIError as exc:
        raise HTTPException(
            status_code=502,
            detail="Sarvam could not generate the spoken brief.",
        ) from exc

    session.brief_script = brief_script
    session.current_stage = "lekhana"
    save_session(session)
    return ShravanaResponse(
        brief_script=brief_script,
        audio_base64=audio_base64,
        language_code=language_code,
    )