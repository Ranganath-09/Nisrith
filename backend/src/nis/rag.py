import json
import re

from rank_bm25 import BM25Okapi

from src.sarvam.client import chat_complete
from src.session import BookSession


def _tokens(text: str) -> list[str]:
    return re.findall(r"[A-Za-z0-9]+(?:'[A-Za-z0-9]+)?", text.lower())


def build_chunks(raw_text: str, flagged_topics: list[str]) -> list[dict]:
    paragraphs = [part.strip() for part in re.split(r"\n{2,}", raw_text) if part.strip()]
    if not paragraphs:
        paragraphs = [raw_text.strip()] if raw_text.strip() else []

    chunks: list[dict] = []
    for paragraph in paragraphs:
        sentences = [part.strip() for part in re.split(r"(?<=[.!?])\s+", paragraph) if part.strip()]
        cursor = 0
        while cursor < len(sentences):
            text = " ".join(sentences[cursor:cursor + 2]).strip()
            lowered = text.lower()
            matches = [topic for topic in flagged_topics if topic.lower() in lowered]
            chunks.append({
                "chunk_id": f"chunk-{len(chunks) + 1}",
                "topic": matches[0] if matches else f"Key idea {len(chunks) + 1}",
                "text": text,
                "flagged": bool(matches),
                "audio_b64": None,
            })
            cursor += 2
    return chunks


def retrieve(session: BookSession, query: str, top_k: int = 3) -> list[dict]:
    if not session.chunks:
        return []
    corpus = [_tokens(str(chunk.get("text", ""))) for chunk in session.chunks]
    if not corpus or not corpus[0]:
        return []
    bm25 = BM25Okapi(corpus)
    scores = bm25.get_scores(_tokens(query))
    ranked = sorted(zip(session.chunks, scores), key=lambda item: item[1], reverse=True)[:top_k]
    return [{**chunk, "score": round(float(score), 6)} for chunk, score in ranked]


def evaluate_coverage(session: BookSession, user_text: str) -> dict:
    covered: list[str] = []
    missed: list[str] = []
    if session.chunks:
        corpus = [_tokens(str(chunk.get("text", ""))) for chunk in session.chunks]
        bm25 = BM25Okapi(corpus)
        answer_tokens = set(_tokens(user_text))
        for topic in session.flagged_topics:
            topic_tokens = set(_tokens(topic))
            overlap = len(topic_tokens & answer_tokens)
            bm25_scores = bm25.get_scores(_tokens(topic))
            if overlap or max(bm25_scores, default=0.0) > 0.5:
                covered.append(topic)
            else:
                missed.append(topic)

    system_prompt = (
        "Compare a reader's closed-book recall against the source. "
        "Return strict JSON with remembered, missed, coverage_score (0-100), "
        "and summary_feedback. Do not include markdown."
    )
    source_context = "\n".join(chunk["text"] for chunk in retrieve(session, user_text, top_k=5))
    user_prompt = (
        f"Key topics: {session.flagged_topics}\n"
        f"Objective covered: {covered}\nObjective missed: {missed}\n"
        f"Source context:\n{source_context}\nReader recall:\n{user_text}"
    )
    llm_text = chat_complete(system_prompt, user_prompt)
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", llm_text.strip(), flags=re.I)
    try:
        parsed = json.loads(cleaned)
        score = parsed.get("coverage_score")
        if not isinstance(score, (int, float)):
            score = round(100 * len(covered) / max(1, len(session.flagged_topics)))
        return {
            "remembered": parsed.get("remembered", covered),
            "missed": parsed.get("missed", missed),
            "coverage_score": max(0, min(100, int(score))),
            "summary_feedback": parsed.get("summary_feedback", "Keep recalling the key ideas."),
            "covered_topics": covered,
            "missed_topics": missed,
            "engine": "sarvam-105b+bm25",
        }
    except (json.JSONDecodeError, TypeError):
        score = round(100 * len(covered) / max(1, len(session.flagged_topics)))
        return {
            "remembered": covered,
            "missed": missed,
            "coverage_score": score,
            "summary_feedback": llm_text,
            "covered_topics": covered,
            "missed_topics": missed,
            "engine": "sarvam-105b+bm25",
        }


def attach_topic_audio(session: BookSession, topic: str, audio_b64: str) -> bool:
    matches = retrieve(session, topic, top_k=len(session.chunks) or 1)
    for match in matches:
        is_match = (
            topic.lower() in str(match.get("topic", "")).lower()
            or topic.lower() in str(match.get("text", "")).lower()
        )
        if is_match:
            for saved in session.chunks:
                if saved.get("chunk_id") == match.get("chunk_id"):
                    saved["audio_b64"] = audio_b64
                    return True
    return False
