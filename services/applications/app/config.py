"""Runtime configuration, loaded from environment variables.

Authentication is auto-detected:
  * App-only (client credentials) when MSGRAPH_CLIENT_SECRET + MSGRAPH_TENANT_ID
    + MSGRAPH_CLIENT_ID are present. Recommended for unattended reporting.
  * Delegated device-code flow otherwise (interactive, good for local testing).
"""
from __future__ import annotations

import os
from dataclasses import dataclass


@dataclass
class Settings:
    tenant_id: str | None = os.getenv("MSGRAPH_TENANT_ID")
    client_id: str | None = os.getenv("MSGRAPH_CLIENT_ID")
    client_secret: str | None = os.getenv("MSGRAPH_CLIENT_SECRET")

    # Default Graph API version. Much Intune reporting is richer on beta; the
    # per-report code pins the version it was validated against.
    default_version: str = os.getenv("MSGRAPH_API_VERSION", "beta")

    # Page size used when following @odata.nextLink. 999 is the Graph max for
    # most collections and minimises round-trips on large tenants.
    page_size: int = int(os.getenv("REPORTS_PAGE_SIZE", "999"))

    # Safety cap so a runaway report cannot page a huge tenant forever.
    # None / 0 means "no cap".
    max_items: int | None = int(os.getenv("REPORTS_MAX_ITEMS", "0")) or None

    graph_scope: str = "https://graph.microsoft.com/.default"

    # Seconds a Graph collection response is reused before re-fetching. One
    # dashboard load fires several reports that all scan the same fleet; the
    # cache collapses those into a single Graph round-trip. 0 disables.
    cache_ttl: float = float(os.getenv("REPORTS_CACHE_TTL", "60"))

    # Set USE_MOCK_DATA=true to serve realistic static data without a 365 tenant.
    use_mock_data: bool = os.getenv("USE_MOCK_DATA", "false").lower() in {"1", "true", "yes"}

    @property
    def app_only(self) -> bool:
        return bool(self.tenant_id and self.client_id and self.client_secret)


settings = Settings()
