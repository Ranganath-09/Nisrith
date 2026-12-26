import json
import re
import time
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
    pass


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
        if not response.audios:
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
        return response.transcript.strip()
    except Exception as exc:
        raise SarvamAPIError("Sarvam speech-to-text request failed.") from exc


def dictate_with_context(
    audio_path: str,
    language_code: str = "en-IN",
    reference_text: str = "",
) -> dict:
    try:
        with Path(audio_path).open("rb") as audio_file:
            response = client.dictate.transcribe(
                file=audio_file,
                language_code=language_code,
                mode="clean",
                style={"preset": "clean"},
                context={"text": reference_text[:12000], "reference": reference_text[:12000]},
                model="dictate:v2",
            )
        raw = getattr(response, "transcript", "") or ""
        cleaned = getattr(response, "text", "") or getattr(response, "output", None)
        if hasattr(cleaned, "text"):
            cleaned = cleaned.text
        cleaned = cleaned if isinstance(cleaned, str) and cleaned.strip() else raw
        return {"text": cleaned.strip(), "transcript": raw.strip()}
    except Exception:
        transcript = speech_to_text_codemix(audio_path)
        return {"text": transcript, "transcript": transcript}


def translate_text(text: str, target_language_code: str) -> str:
    if target_language_code == "en-IN":
        return text
    try:
        response = client.text.translate(
            input=text,
            source_language_code="auto",
            target_language_code=target_language_code,
            model="mayura:v1",
        )
        translated = getattr(response, "translated_text", "")
        return translated.strip() if isinstance(translated, str) and translated.strip() else text
    except Exception as exc:
        raise SarvamAPIError("Mayura translation request failed.") from exc


def extract_document_text(file_bytes: bytes, filename: str) -> str:
    try:
        response = client.doc_ai.parse(
            file=[(filename, file_bytes)],
            language="en-IN",
            output_format="md",
            model="sarvam-vision-2.1",
            auto_orient=True,
        )
        job_id = getattr(response, "job_id", None)
        if not job_id:
            raise SarvamAPIError("Document AI did not return a job ID.")
        for _ in range(30):
            status = client.doc_ai.get_status(job_id)
            state = str(getattr(status, "job_state", getattr(status, "state", ""))).lower()
            if state in {"completed", "complete", "succeeded"}:
                break
            if state in {"failed", "error"}:
                raise SarvamAPIError("Document AI extraction failed.")
            time.sleep(1)
        else:
            raise SarvamAPIError("Document AI extraction timed out.")

        result = client.doc_ai.get_results(job_id, format="md")
        for attr in ("text", "markdown", "content"):
            value = getattr(result, attr, None)
            if isinstance(value, str) and value.strip():
                return value.strip()
        model_dump = getattr(result, "model_dump", None)
        if callable(model_dump):
            dumped = model_dump()
            if isinstance(dumped, dict):
                text = json.dumps(dumped, ensure_ascii=False)
                if text and text != "{}":
                    return text
        raise SarvamAPIError("Document AI returned no extracted text.")
    except SarvamAPIError:
        raise
    except Exception as exc:
        raise SarvamAPIError("Sarvam Document AI request failed.") from exc


def prism_evaluate(context: str, user_input: str, rubric: str) -> dict:
    system_prompt = (
        "Act as a fair structured evaluation engine. "
        "Return strict JSON with score (numeric), verdict (string), "
        "feedback (string), strengths (array), weaknesses (array), "
        "and next_prompt (string)."
    )
    user_prompt = (
        f"Context/source truth:\n{context}\n\n"
        f"Rubric:\n{rubric}\n\n"
        f"User input:\n{user_input}"
    )
    response = chat_complete(system_prompt, user_prompt)
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", response.strip(), flags=re.I)
    try:
        parsed = json.loads(cleaned)
        parsed["engine"] = "sarvam-105b-structured-prism-fallback"
        return parsed
    except (json.JSONDecodeError, TypeError):
        return {
            "score": 5,
            "verdict": "Needs more development",
            "feedback": response,
            "strengths": [],
            "weaknesses": ["Could not be parsed into the structured scoring contract."],
            "next_prompt": "What is one key idea you would add?",
            "engine": "sarvam-105b-structured-prism-fallback",
        }
