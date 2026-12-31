from pydantic import BaseModel


class PincodeDelivery(BaseModel):
    pincode: str
    is_serviceable: bool
    # Working days until delivery. Null when the pincode is not serviceable.
    min_days: int | None
    max_days: int | None
