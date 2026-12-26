import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / ".env")

SARVAM_API_KEY = os.getenv("SARVAM_API_KEY", "")


# Sarvam API models 
#   model is accurate and fast for chat, but not as good for TTS and STT
#   small chanege added conversational in TTS_SPEAKER
#   keep default speaker and multilanguge advantage in STT_MODEL
CHAT_MODEL = "sarvam-105b-conversations"
TTS_MODEL = "bulbul:v4-flash"
TTS_SPEAKER = os.getenv("TTS_SPEAKER", "simran_en_conversational")
STT_MODEL = "saaras:v4"
