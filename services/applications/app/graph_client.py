"""Thin async Microsoft Graph client.

Auth + transport are built on the official Microsoft Graph SDK stack:
  * azure-identity  -> credential / token acquisition
  * msgraph-core    -> GraphClientFactory, which returns an httpx.AsyncClient
                       pre-wired with Graph's retry / redirect / throttling
                       (429 Retry-After) middleware.

The client deliberately returns plain ``dict`` / ``list`` JSON rather than typed
SDK models: reporting endpoints want raw fields, arbitrary ``$select`` shapes and
beta resources, and JSON serialises straight to the API response.

All report code depends only on the small surface below (``get`` / ``get_all``),
which is what the test-suite fakes.
"""
from __future__ import annotations

import time
from typing import Any

import httpx

from .config import settings

GRAPH_HOST = "https://graph.microsoft.com"


class GraphClient:
    def __init__(
        self,
        credential: Any | None = None,
        version: str | None = None,
        page_size: int | None = None,
        max_items: int | None = None,
        client: httpx.AsyncClient | None = None,
    ) -> None:
        self._credential = credential
        self._version = version or settings.default_version
        self._page_size = page_size or settings.page_size
        self._max_items = max_items if max_items is not None else settings.max_items
        self._client = client
        self._token: str | None = None
        self._token_exp: float = 0.0
        # (path, params, version, cap) -> (fetched_at, rows). Collapses the
        # repeated full-fleet scans a single page load triggers into one call.
        self._cache: dict[tuple, tuple[float, list[dict]]] = {}

    # -- transport -----------------------------------------------------------
    def _http(self) -> httpx.AsyncClient:
        if self._client is None:
            # Import here so unit tests never need msgraph-core installed.
            from msgraph_core import APIVersion, GraphClientFactory

            api = APIVersion.beta if self._version == "beta" else APIVersion.v1
            self._client = GraphClientFactory.create_with_default_middleware(api_version=api)
        return self._client

    def _credential_obj(self) -> Any:
        if self._credential is not None:
            return self._credential
        # Lazy import keeps azure-identity optional at test time.
        if settings.app_only:
            from azure.identity import ClientSecretCredential

            self._credential = ClientSecretCredential(
                tenant_id=settings.tenant_id,
                client_id=settings.client_id,
                client_secret=settings.client_secret,
            )
        else:
            from azure.identity import DeviceCodeCredential

            self._credential = DeviceCodeCredential(
                client_id=settings.client_id or "14d82eec-204b-4c2f-b7e8-296a70dab67e",
                tenant_id=settings.tenant_id or "organizations",
            )
        return self._credential

    def _bearer(self) -> str:
        if self._token and time.time() < self._token_exp - 60:
            return self._token
        tok = self._credential_obj().get_token(settings.graph_scope)
        self._token = tok.token
        self._token_exp = float(getattr(tok, "expires_on", time.time() + 3000))
        return self._token

    # -- core requests -------------------------------------------------------
    def _url(self, path: str, version: str | None) -> str:
        if path.startswith("http"):
            return path
        ver = version or self._version
        return f"{GRAPH_HOST}/{ver}{path}"

    async def get(
        self, path: str, params: dict | None = None, version: str | None = None
    ) -> dict:
        """Single Graph GET. Returns the parsed JSON body as a dict."""
        headers = {"Authorization": f"Bearer {self._bearer()}"}
        # ConsistencyLevel is required for advanced query ($count/$search/$filter
        # with ne/not/endsWith) on directory objects; harmless elsewhere.
        headers["ConsistencyLevel"] = "eventual"
        resp = await self._http().get(
            self._url(path, version), params=params or None, headers=headers
        )
        resp.raise_for_status()
        return resp.json()

    async def get_all(
        self,
        path: str,
        params: dict | None = None,
        version: str | None = None,
        max_items: int | None = None,
    ) -> list[dict]:
        """GET a collection, transparently following @odata.nextLink.

        Returns the concatenated ``value`` arrays. Honours a max-item safety cap.
        Responses are reused for ``settings.cache_ttl`` seconds; rows are
        shallow-copied on every hit so reports can annotate them freely.
        """
        cap = max_items if max_items is not None else self._max_items
        params = dict(params or {})
        params.setdefault("$top", self._page_size)

        key = (path, tuple(sorted(params.items())), version, cap)
        ttl = settings.cache_ttl
        if ttl:
            hit = self._cache.get(key)
            if hit and time.time() - hit[0] < ttl:
                return [dict(r) for r in hit[1]]

        items: list[dict] = []
        body = await self.get(path, params=params, version=version)
        while True:
            items.extend(body.get("value", []))
            if cap and len(items) >= cap:
                items = items[:cap]
                break
            nxt = body.get("@odata.nextLink")
            if not nxt:
                break
            # nextLink is an absolute URL that already carries the query string.
            body = await self.get(nxt, version=version)

        if ttl:
            self._cache[key] = (time.time(), items)
        return [dict(r) for r in items]
