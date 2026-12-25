from pydantic import BaseModel


class MananaResponse(BaseModel):
    status: str = "planned"
    stage: str = "manana"