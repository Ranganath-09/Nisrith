import json
import uuid
from pathlib import Path

from pydantic import BaseModel, Field, ValidationError

DATA_DIR = Path(__file__).resolve().parents[1] / "data" / "books"
DATA_DIR.mkdir(parents=True, exist_ok=True)


class BookSession(BaseModel):
    book_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str = ""
    raw_text: str = ""
    language_code: str = "en-IN"
    flagged_topics: list[str] = Field(default_factory=list)
    chunks: list[dict] = Field(default_factory=list)
    brief_script: str = ""
    recall_map: dict = Field(default_factory=dict)
    side_chat: list[dict] = Field(default_factory=list)
    quiz_questions: list[dict] = Field(default_factory=list)
    shaky_pins: list[str] = Field(default_factory=list)
    pravachana_history: list[dict] = Field(default_factory=list)
    current_stage: str = "pathana"


def _book_path(book_id: str) -> Path:
    safe_id = "".join(char for char in book_id if char.isalnum() or char in "-_")
    if not safe_id:
        raise ValueError("A valid book_id is required.")
    return DATA_DIR / f"{safe_id}.json"


def list_books() -> list[dict]:
    books: list[dict] = []
    for path in sorted(DATA_DIR.glob("*.json")):
        try:
            book = BookSession.model_validate_json(path.read_text(encoding="utf-8"))
            books.append({
                "book_id": book.book_id,
                "title": book.title,
                "current_stage": book.current_stage,
            })
        except (json.JSONDecodeError, ValidationError):
            continue
    return books


def load_book(book_id: str) -> BookSession | None:
    path = _book_path(book_id)
    if not path.exists():
        return None
    try:
        return BookSession.model_validate_json(path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, ValidationError) as exc:
        raise RuntimeError(f"Unable to load book {book_id}.") from exc


def save_book(session: BookSession) -> None:
    path = _book_path(session.book_id)
    path.write_text(session.model_dump_json(indent=2) + "\n", encoding="utf-8")


def delete_book(book_id: str) -> bool:
    path = _book_path(book_id)
    if not path.exists():
        return False
    path.unlink()
    return True