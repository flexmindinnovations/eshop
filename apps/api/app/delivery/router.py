from typing import Annotated

from fastapi import APIRouter, Path

from app.delivery.schemas import PincodeDelivery
from app.delivery.service import estimate_delivery

router = APIRouter(prefix="/delivery", tags=["delivery"])


@router.get("/pincodes/{pincode}", operation_id="checkPincode")
async def check_pincode(
    pincode: Annotated[str, Path(pattern=r"^[1-9][0-9]{5}$")],
) -> PincodeDelivery:
    """Whether we deliver to an Indian pincode, and how long it takes."""
    return estimate_delivery(pincode)
