from pydantic import BaseModel


class PravachanaResponse(BaseModel):
    transcript: str
    score: float
    verdict: str
    bot_reply_text: str
    reply_audio_base64: str
    next_prompt: str
    loop_again: bool
    shaky_pins: list[str]
