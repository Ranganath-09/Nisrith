from fastapi import APIRouter

from src.nis.manana.schemas import MananaResponse
from src.nis.manana.service import get_planned_status

router = APIRouter(tags=["Manana"])


@router.post("/api/manana", response_model=MananaResponse)
def manana() -> MananaResponse:
    return get_planned_status()