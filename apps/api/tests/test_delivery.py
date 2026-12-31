import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


@pytest.mark.parametrize(
    ("pincode", "min_days", "max_days"),
    [("560001", 2, 3), ("411001", 4, 6), ("781001", 7, 10)],
)
def test_serviceable_pincodes(pincode: str, min_days: int, max_days: int) -> None:
    response = client.get(f"/delivery/pincodes/{pincode}")

    assert response.json() == {
        "pincode": pincode,
        "is_serviceable": True,
        "min_days": min_days,
        "max_days": max_days,
        "shipping_paise": 0,
    }


def test_army_post_pincode_is_not_serviceable() -> None:
    assert client.get("/delivery/pincodes/900001").json()["is_serviceable"] is False


@pytest.mark.parametrize("pincode", ["012345", "56001", "5600011", "abcdef"])
def test_malformed_pincodes_are_rejected(pincode: str) -> None:
    assert client.get(f"/delivery/pincodes/{pincode}").status_code == 422
