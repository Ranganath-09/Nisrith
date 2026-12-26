import json
import re
import uuid

from fastapi import HTTPException

from src.nis import rag
from src.nis.manana.schemas import (
    MananaEvaluateRequest,
    MananaEvaluateResponse,
    MananaRequest,
    MananaResponse,
)
from src.sarvam.client import SarvamAPIError, prism_evaluate
from src.session import load_book, save_book


def generate_questions(request: MananaRequest) -> MananaResponse:
    session = load_book(request.book_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Book not found.")
    missed = session.recall_map.get("missed", []) or session.recall_map.get("missed_topics", [])
    topics = missed or session.flagged_topics
    source = "\n".join(chunk["text"] for chunk in rag.retrieve(session, " ".join(topics), top_k=8))
    try:
        raw = prism_evaluate(
            context=source,
            user_input=f"Generate 3 to 4 Socratic quiz questions for these missed topics: {topics}",
            rubric="Create targeted questions, include a stable question_id, concept, question, and ideal_answer.",
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail="Sarvam could not generate quiz questions.") from exc

    data = raw if isinstance(raw, dict) else {}
    questions_data = data.get("questions")
    if not isinstance(questions_data, list):
        text_response = raw.get("feedback", "") if isinstance(raw, dict) else ""
        clean = re.sub(r"^```(?:json)?\s*|\s*```$", "", str(text_response).strip(), flags=re.I)
        try:
            parsed = json.loads(clean)
            questions_data = parsed if isinstance(parsed, list) else parsed.get("questions")
        except json.JSONDecodeError:
            questions_data = None
    if not isinstance(questions_data, list) or not questions_data:
        questions_data = [
            {
                "question": f"How would you explain {topic} in your own words?",
                "concept": topic,
                "ideal_answer": f"A clear explanation of {topic} using the source context.",
            }
            for topic in topics[:4]
        ]

    questions = []
    for index, item in enumerate(questions_data[:4]):
        if not isinstance(item, dict):
            continue
        questions.append({
            "question_id": str(item.get("question_id") or f"{request.book_id[:8]}-{index + 1}-{uuid.uuid4().hex[:6]}"),
            "question": str(item.get("question", "")).strip(),
            "concept": str(item.get("concept", topics[index] if index < len(topics) else "")).strip(),
            "ideal_answer": str(item.get("ideal_answer", "")).strip(),
        })
    if not questions:
        raise HTTPException(status_code=502, detail="Sarvam returned no usable quiz questions.")
    session.quiz_questions = questions
    session.current_stage = "pravachana"
    save_book(session)
    return MananaResponse(book_id=session.book_id, questions=questions)


def evaluate_answer(request: MananaEvaluateRequest) -> MananaEvaluateResponse:
    session = load_book(request.book_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Book not found.")
    question = next(
        (item for item in session.quiz_questions if item.get("question_id") == request.question_id),
        None,
    )
    if question is None:
        raise HTTPException(status_code=404, detail="Quiz question not found.")
    rubric = (
        "Grade factual accuracy and completeness from 1 to 10. "
        f"Confidence is {request.confidence}/5. "
        "Calibrate whether stated confidence matched actual accuracy."
    )
    try:
        result = prism_evaluate(
            context=question.get("ideal_answer", ""),
            user_input=request.user_answer,
            rubric=rubric,
        )
    except SarvamAPIError as exc:
        raise HTTPException(status_code=502, detail="Sarvam could not grade the answer.") from exc

    score_raw = result.get("score", 5)
    score = max(1.0, min(10.0, float(score_raw)))
    accuracy_high = score >= 7
    confidence_high = request.confidence >= 4
    calibrated = accuracy_high == confidence_high
    verdict = str(result.get("verdict", "Needs another pass"))
    feedback = str(result.get("feedback", "Review the ideal answer and try again."))
    concept = str(question.get("concept", ""))
    if not accuracy_high:
        if concept not in session.shaky_pins:
            session.shaky_pins.append(concept)
    elif concept in session.shaky_pins:
        session.shaky_pins.remove(concept)
    save_book(session)
    return MananaEvaluateResponse(
        question_id=request.question_id,
        score=score,
        verdict=verdict,
        calibrated=calibrated,
        feedback=feedback,
        shaky_pins=session.shaky_pins,
        engine=str(result.get("engine", "sarvam-105b-structured-prism-fallback")),
    )
