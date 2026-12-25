import json
import re

from fastapi import HTTPException
from pydantic import ValidationError

from src.nis.lekhana.schemas import LekhanaRequest, RecallGapMap
from src.sarvam.client import SarvamAPIError, chat_complete
from src.session import SessionState, save_session


def _parse_recall_gap_map(response: str) -> RecallGapMap:
    content = response.strip()
    fenced = re.fullmatch(r"```(?:json)?\s*(.*?)\s*```", content, flags=re.DOTALL | re.IGNORECASE)
    if fenced:
        content = fenced.group(1).strip()

    try:
        return RecallGapMap.model_validate(json.loads(content))
    except (json.JSONDecodeError, ValidationError, TypeError) as exc:
        raise HTTPException(
            status_code=502,
            detail="Sarvam returned an invalid recall-gap response.",
        ) from exc


def compare_recall(
    request: LekhanaRequest,
    session: SessionState,
) -> RecallGapMap:
    if not session.raw_text.strip():
        raise HTTPException(
            status_code=400,
            detail="Load chapter text with Pathana before submitting a summary.",
        )

    try:
        response = chat_complete(
            system_prompt=(
                "Compare the reader's summary with the source chapter. Return only a "
                "strict JSON object with exactly these keys: remembered (array of strings), "
                "missed (array of strings), and summary_feedback (string). "
                "Remembered items must be supported by the reader's summary. Missed items "
                "should capture important source ideas absent or materially inaccurate in "
                "the summary. Do not include markdown or extra keys."
            ),
            user_prompt=(
                f"Source chapter:\n{session.raw_text}\n\n"
                f"Reader's summary:\n{request.user_summary}"
            ),
        )
    except SarvamAPIError as exc:
        raise HTTPException(
            status_code=502,
            detail="Sarvam could not compare the chapter and summary.",
        ) from exc

    recall_gap = _parse_recall_gap_map(response)
    session.remembered = recall_gap.remembered
    session.missed = recall_gap.missed
    session.current_stage = "manana"
    save_session(session)
    return recall_gap