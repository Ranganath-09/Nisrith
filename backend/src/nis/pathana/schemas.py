from pydantic import BaseModel, Field


class PathanaRequest(BaseModel):
    raw_text: str = Field(min_length=20, max_length=6000)
    flagged_lines: list[str] = Field(default_factory=list)


class PathanaResponse(BaseModel):
    saved_chars: int
    flagged_count: int
    message: str