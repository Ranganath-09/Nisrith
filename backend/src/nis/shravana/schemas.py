from pydantic import BaseModel


class ShravanaRequest(BaseModel):
    book_id: str
    topic: str | None = None
    language_code: str | None = None


class ShravanaResponse(BaseModel):
    book_id: str
    topic: str | None
    script: str
    audio_base64: str
    language_code: str
    cached: bool
