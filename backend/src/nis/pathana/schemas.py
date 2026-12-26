from pydantic import BaseModel, Field


class PathanaRequest(BaseModel):
    title: str = "Untitled book"
    raw_text: str = Field(max_length=15000)
    flagged_lines: list[str] = Field(default_factory=list)
    book_id: str | None = None
    language_code: str = "en-IN"


class PathanaResponse(BaseModel):
    book_id: str
    title: str
    chunk_count: int
    flagged_topics: list[str]
    chunks: list[dict]
