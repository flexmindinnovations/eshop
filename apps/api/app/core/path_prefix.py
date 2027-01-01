"""Removes the API's public prefix, such as "/api", before a request reaches the routes."""

from starlette.types import ASGIApp, Receive, Scope, Send


class StripPathPrefix:
    """A request without the prefix, as the storefront's server sends, passes unchanged."""

    def __init__(self, app: ASGIApp, prefix: str) -> None:
        self.app = app
        self.prefix = prefix

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if self.prefix and scope["type"] == "http" and scope["path"].startswith(f"{self.prefix}/"):
            scope = {**scope, "path": scope["path"].removeprefix(self.prefix)}
        await self.app(scope, receive, send)
