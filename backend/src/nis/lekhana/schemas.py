from pydantic import BaseModel, Field


class LekhanaRequest(BaseModel):
    user_summary: str = Field(min_length=10, max_length=3000)


class RecallGapMap(BaseModel):
    remembered: list[str]
    missed: list[str]
    summary_feedback: str