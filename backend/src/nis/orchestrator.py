from src.session import SessionState

STAGE_ORDER = ("pathana", "shravana", "lekhana", "manana", "pravachana")


def get_session_status(session: SessionState) -> dict[str, object]:
    completed: list[str] = []
    if session.raw_text.strip():
        completed.append("pathana")
    if session.brief_script.strip():
        completed.append("shravana")
    if (
        session.remembered
        or session.missed
        or session.current_stage in ("manana", "pravachana")
    ):
        completed.append("lekhana")

    next_stage = next(
        (stage for stage in STAGE_ORDER if stage not in completed),
        "complete",
    )
    return {
        "completed_stages": completed,
        "next_recommended_stage": next_stage,
        "current_stage": session.current_stage,
    }