from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_returns_ok() -> None:
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_cors_allows_storefront_and_rejects_unknown_origin() -> None:
    allowed = client.get("/health", headers={"Origin": "http://localhost:3000"})
    unknown = client.get("/health", headers={"Origin": "http://unknown.example"})

    assert allowed.headers["access-control-allow-origin"] == "http://localhost:3000"
    assert "access-control-allow-origin" not in unknown.headers
