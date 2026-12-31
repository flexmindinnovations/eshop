"""Behind a path prefix, as on Vercel, the browser sends the cookie by the public path."""

import pytest

from app.auth.models import AuthClient
from app.auth.router import cookie_path
from app.core.config import settings


def test_the_cookie_path_includes_the_prefix(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "api_root_path", "/api")

    assert cookie_path(AuthClient.STOREFRONT) == "/api/auth/storefront"
