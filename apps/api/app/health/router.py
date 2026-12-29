from fastapi import APIRouter

from app.health.schemas import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", operation_id="getHealth")
async def get_health() -> HealthResponse:
    """Report that the API process is running. It does not check the database or other services."""
    return HealthResponse(status="ok")
