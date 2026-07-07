"""FastAPI dependencies.

When USE_MOCK_DATA=true the singleton is a MockGraphClient that serves
realistic static data without touching Microsoft 365 at all.
"""
from __future__ import annotations

from .config import settings
from .graph_client import GraphClient

_client: GraphClient | None = None


def get_graph() -> GraphClient:
    global _client
    if _client is None:
        if settings.use_mock_data:
            from .mock_graph import MockGraphClient
            _client = MockGraphClient()  # type: ignore[assignment]
        else:
            _client = GraphClient()
    return _client
