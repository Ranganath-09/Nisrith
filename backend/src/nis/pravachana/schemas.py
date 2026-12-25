from pydantic import BaseModel


class PravachanaResponse(BaseModel):
    status: str = "planned"
    stage: str = "pravachana"