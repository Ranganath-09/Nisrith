from src.session import BookSession

STAGE_ORDER = ("pathana", "shravana", "lekhana", "manana", "pravachana")


def get_session_status(session: BookSession) -> dict[str, object]:
    completed: list[str] = []
    if session.raw_text.strip():
        completed.append("pathana")
    if session.brief_script.strip():
        completed.append("shravana")
    if session.recall_map:
        completed.append("lekhana")
    if session.quiz_questions:
        completed.append("manana")
    if session.pravachana_history:
        completed.append("pravachana")

    next_stage = next((stage for stage in STAGE_ORDER if stage not in completed), "complete")
    return {
        "completed_stages": completed,
        "next_recommended_stage": next_stage,
        "current_stage": session.current_stage,
        "book_id": session.book_id,
    }