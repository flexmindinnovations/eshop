"""Delivery estimates by pincode.

PLACEHOLDER RULES. They are guesses for local development, not a courier's real coverage.
Replace estimate_delivery with the courier's serviceability API before launch.
"""

from app.delivery.schemas import PincodeDelivery

# Delhi, Mumbai, Bengaluru, Chennai, Hyderabad, Kolkata.
METRO_PREFIXES = ("110", "400", "560", "600", "500", "700")
# Jammu, Kashmir and Ladakh, the North East, and the Andaman and Nicobar Islands.
REMOTE_PREFIXES = ("18", "19", "78", "79", "744")
# Army Post Office addresses, which private couriers do not reach.
ARMY_POST_PREFIX = "9"
# PLACEHOLDER: delivery is free until the shop decides its delivery charges.
SHIPPING_PAISE = 0


def estimate_delivery(pincode: str) -> PincodeDelivery:
    if pincode.startswith(ARMY_POST_PREFIX):
        return PincodeDelivery(
            pincode=pincode,
            is_serviceable=False,
            min_days=None,
            max_days=None,
            shipping_paise=None,
        )

    if pincode.startswith(METRO_PREFIXES):
        min_days, max_days = 2, 3
    elif pincode.startswith(REMOTE_PREFIXES):
        min_days, max_days = 7, 10
    else:
        min_days, max_days = 4, 6

    return PincodeDelivery(
        pincode=pincode,
        is_serviceable=True,
        min_days=min_days,
        max_days=max_days,
        shipping_paise=SHIPPING_PAISE,
    )
