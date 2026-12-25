from pydantic import BaseModel


class ShravanaRequest(BaseModel):
    language_code: str = "en-IN"


class ShravanaResponse(BaseModel):
    brief_script: str
    audio_base64: str
    language_code: str