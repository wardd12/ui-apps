"""MockGraphClient — drop-in replacement for GraphClient when USE_MOCK_DATA=true.

Routes every Graph path the Applications reports use to static data, so the
service runs with no Microsoft 365 connection. Same get()/get_all() surface as
the real GraphClient, so reports are identical in both modes.
"""
from __future__ import annotations

import re
from typing import Any

from . import mock_data as _m


class MockGraphClient:
    # ── single-object GET ────────────────────────────────────────────────────
    async def get(self, path: str, params: dict | None = None, version: str | None = None) -> dict:
        clean = path.split("?")[0].rstrip("/")

        # Per-app install summary  /mobileApps/{id}/installSummary
        m = re.search(r"mobileApps/([^/]+)/installSummary", clean)
        if m:
            app_id = m.group(1)
            return _m.APP_INSTALL_SUMMARIES.get(
                app_id,
                {"id": app_id, "installedDeviceCount": 0, "failedDeviceCount": 0,
                 "notInstalledDeviceCount": 0, "pendingInstallDeviceCount": 0,
                 "notApplicableDeviceCount": 0})

        return {"value": self._collection(clean, params)}

    # ── paginated collection GET ─────────────────────────────────────────────
    async def get_all(self, path: str, params: dict | None = None,
                      version: str | None = None, max_items: int | None = None) -> list[dict]:
        items = self._collection(path.split("?")[0].rstrip("/"), params)
        return items[:max_items] if max_items else items

    # ── internal routing ─────────────────────────────────────────────────────
    def _collection(self, path: str, params: dict | None) -> list[dict]:
        # Entra groups — honour `$filter=id in ('a','b')` for name resolution.
        if re.search(r"/groups$", path):
            flt = (params or {}).get("$filter", "") if params else ""
            m = re.search(r"id\s+in\s+\((.*?)\)", flt, re.IGNORECASE)
            if m:
                wanted = set(re.findall(r"'([^']+)'", m.group(1)))
                return [g for g in _m.ENTRA_GROUPS if g["id"] in wanted]
            return list(_m.ENTRA_GROUPS)

        # Mobile apps
        if re.search(r"mobileApps$", path):
            return list(_m.MOBILE_APPS)

        # Detected apps
        if "detectedApps" in path:
            return list(_m.DETECTED_APPS)

        # App reliability (crashes / hangs)
        if "AppHealthApplicationPerformance" in path:
            return list(_m.APP_HEALTH)

        return []

    def __getattr__(self, name: str) -> Any:
        async def _noop(*a: Any, **kw: Any) -> list:
            return []
        return _noop
