from src.nis.pathana.schemas import PathanaRequest, PathanaResponse
from src.session import SessionState, save_session


def save_chapter(request: PathanaRequest, session: SessionState) -> PathanaResponse:
    session.raw_text = request.raw_text
    session.flagged_lines = request.flagged_lines
    session.brief_script = ""
    session.remembered = []
    session.missed = []
    session.shaky_pins = []
    session.current_stage = "shravana"
    save_session(session)

    return PathanaResponse(
        saved_chars=len(request.raw_text),
        flagged_count=len(request.flagged_lines),
        message="Chapter text saved. Continue with Shravana to hear a spoken brief.",
    )