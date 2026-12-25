from fastapi import APIRouter

from src.nis.pravachana.schemas import PravachanaResponse
from src.nis.pravachana.service import get_planned_status

router = APIRouter(tags=["Pravachana"])


@router.post("/api/pravachana", response_model=PravachanaResponse)
def pravachana() -> PravachanaResponse:
    return get_planned_status()