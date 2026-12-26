from pydantic import BaseModel, Field


class MananaRequest(BaseModel):
    book_id: str


class QuizQuestion(BaseModel):
    question_id: str
    question: str
    concept: str
    ideal_answer: str


class MananaResponse(BaseModel):
    book_id: str
    questions: list[QuizQuestion]


class MananaEvaluateRequest(BaseModel):
    book_id: str
    question_id: str
    user_answer: str
    confidence: int = Field(ge=1, le=5)


class MananaEvaluateResponse(BaseModel):
    question_id: str
    score: float
    verdict: str
    calibrated: bool
    feedback: str
    shaky_pins: list[str]
    engine: str
