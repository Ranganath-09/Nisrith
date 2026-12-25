# Nisrit

An AI-powered active-recall book companion built for the **Resolution: Read More Books** track at the Sarvam AI Year-End Hackathon.

## The Problem
Most people read a chapter, close the book, and forget the majority of it within two days. Instead of generating another passive PDF summary, Nisrit turns reading into an active-recall loop so the concepts actually stick.

## The 5-Stage Vedic Learning Loop
Orchestrated by the **NIS Agent** (`src/nis/`), each chapter moves through five stages:

1. **Shravana (Listen):** Generates a crisp 60-second audio brief of the chapter (`Sarvam-105B` + `Bulbul V4 Flash`, optional `Mayura` for EN/TE/HI code-mix).
2. **Pathana (Read):** Accepts pasted chapter text (or optional page scan via `Sarvam Vision 2.1`) and lets you flag confusing lines.
3. **Lekhana (Write):** Closed-book recall dump evaluated against the source text into a remembered vs. missed gap map (`Sarvam-105B`).
4. **Manana (Reflect):** Targeted Socratic quiz on your flagged lines and missed gaps with confidence scoring (`Sarvam-105B` + `Sarvam Prism`).
5. **Pravachana (Explain):** Short voice teach-back transcribed in code-mix (`Saaras V4`) that pins shaky concepts for review.

## Architecture
- **Backend (`backend/`):** FastAPI with modular domain-driven layout:
  - `src/sarvam/` — Thin wrapper layer around the `sarvamai` SDK (`config.py`, `client.py`).
  - `src/nis/` — Agent orchestration (`orchestrator.py`) and the 5 stage modules (`router.py`, `schemas.py`, `service.py`).
  - `src/session.py` — Lightweight local state persisted in `session.json` via Pydantic.
  - `src/limiter.py` — In-memory per-IP rate limiting via `slowapi` (`5/minute` on LLM/TTS/STT endpoints).
- **Frontend (`frontend/`):** React + Vite with a minimal calm dawn-glow UI, custom inline SVGs (`ChakraSvg`, `NisAgentBot`), and a 5-stage stepper talking directly to the FastAPI backend.

## Sarvam AI Stack
- **Sarvam-105B:** Chapter briefs, recall gap analysis, Socratic quizzes, and grading.
- **Bulbul V4 Flash:** Spoken audio briefs (base64 WAV).
- **Saaras V4:** Voice teach-back transcription (`mode="codemix"`).
- **Mayura / Sarvam Vision 2.1 / Sarvam Prism:** Planned/incremental integrations for code-mixed translation, page OCR, and confidence scoring.

