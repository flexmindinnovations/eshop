"""Behind a path prefix, as on Vercel, the browser sends the cookie by the public path."""

import pytest
from fastapi.testclient import TestClient

from app.auth.models import AuthClient
from app.auth.router import cookie_path
from app.core.config import settings
from app.core.path_prefix import StripPathPrefix
from app.main import app


def test_the_cookie_path_includes_the_prefix(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "api_root_path", "/api")

    assert cookie_path(AuthClient.STOREFRONT) == "/api/auth/storefront"


@pytest.mark.parametrize("path", ["/api/health", "/health"])
def test_requests_are_answered_with_and_without_the_prefix(path: str) -> None:
    client = TestClient(StripPathPrefix(app, "/api"))

    assert client.get(path).status_code == 200
