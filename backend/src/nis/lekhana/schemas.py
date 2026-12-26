from pydantic import BaseModel


class LekhanaRequest(BaseModel):
    book_id: str
    user_summary: str


class RecallResponse(BaseModel):
    remembered: list[str]
    missed: list[str]
    coverage_score: int
    summary_feedback: str
    covered_topics: list[str] = []
    missed_topics: list[str] = []
    engine: str = "sarvam-105b+bm25"


class DiscussRequest(BaseModel):
    book_id: str
    question: str
