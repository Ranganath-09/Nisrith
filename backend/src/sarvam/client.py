
import base64
from pathlib import Path

from sarvamai import SarvamAI

from src.sarvam.config import (
    CHAT_MODEL,
    SARVAM_API_KEY,
    STT_MODEL,
    TTS_MODEL,
    TTS_SPEAKER,
)


class SarvamAPIError(RuntimeError):
    """Raised when a Sarvam request fails or returns an unusable response."""


client = SarvamAI(api_subscription_key=SARVAM_API_KEY)


def chat_complete(
    system_prompt: str,
    user_prompt: str,
    temperature: float = 0.3,
) -> str:
    try:
        response = client.chat.completions(
            model=CHAT_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=temperature,
            reasoning_effort=None,
        )
        content = response.choices[0].message.content
        if not isinstance(content, str) or not content.strip():
            raise SarvamAPIError("Sarvam chat returned an empty response.")
        return content.strip()
    except SarvamAPIError:
        raise
    except Exception as exc:
        raise SarvamAPIError("Sarvam chat request failed.") from exc


def text_to_speech_b64(text: str, language_code: str = "en-IN") -> str:
    try:
        response = client.text_to_speech.convert(
            text=text,
            language_code=language_code,
            model=TTS_MODEL,
            speaker=TTS_SPEAKER,
        )
        if not response.audios or not response.audios[0]:
            raise SarvamAPIError("Sarvam text-to-speech returned no audio.")
        return response.audios[0]
    except SarvamAPIError:
        raise
    except Exception as exc:
        raise SarvamAPIError("Sarvam text-to-speech request failed.") from exc


def speech_to_text_codemix(audio_path: str) -> str:
    try:
        with Path(audio_path).open("rb") as audio_file:
            response = client.speech_to_text.transcribe(
                file=audio_file,
                model=STT_MODEL,
                mode="codemix",
            )
        return response.transcript
    except SarvamAPIError:
        raise
    except Exception as exc:
        raise SarvamAPIError("Sarvam speech-to-text request failed.") from exc


# @TO-DO: Add Mayura translation helpers when a stage requires them.
# @TO-DO: Add Sarvam Vision 2.1 helpers for image and page understanding.
# @TO-DO: Add Sarvam Prism helpers for document processing.
