import json
from pathlib import Path
from typing import Annotated

from fastapi import Depends
from pydantic import BaseModel, Field, ValidationError

SESSION_FILE = Path(__file__).resolve().parents[1] / "session.json"


class SessionState(BaseModel):
    raw_text: str = ""
    flagged_lines: list[str] = Field(default_factory=list)
    brief_script: str = ""
    remembered: list[str] = Field(default_factory=list)
    missed: list[str] = Field(default_factory=list)
    shaky_pins: list[str] = Field(default_factory=list)
    current_stage: str = "pathana"


def load_session() -> SessionState:
    if not SESSION_FILE.exists():
        return SessionState()

    try:
        return SessionState.model_validate_json(SESSION_FILE.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, ValidationError) as exc:
        raise RuntimeError(f"Unable to load session state from {SESSION_FILE}.") from exc


def save_session(state: SessionState) -> None:
    SESSION_FILE.write_text(state.model_dump_json(indent=2) + "\n", encoding="utf-8")


def get_session() -> SessionState:
    return load_session()


SessionDependency = Annotated[SessionState, Depends(get_session)]