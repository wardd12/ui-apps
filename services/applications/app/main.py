"""Applications microservice — a read-only reporting API over Microsoft Graph /
Intune for the application estate (inventory, assignments, deployment health,
detected software, reliability).

Standalone: runs behind the platform gateway or directly. Every endpoint returns
a JSON envelope (generatedDateTime, count, summary, value) and supports
``?format=csv``.

Run:  uvicorn app.main:app --reload --port 8001
Docs: http://127.0.0.1:8001/docs
"""
from __future__ import annotations

import httpx
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse

from .config import settings
from .routers import applications

app = FastAPI(title="Applications Service", version="1.0.0", description=__doc__)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:8080"],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1024)

app.include_router(applications.router)


@app.exception_handler(httpx.HTTPStatusError)
async def graph_error_handler(request: Request, exc: httpx.HTTPStatusError):
    status = exc.response.status_code if exc.response is not None else 502
    try:
        detail = exc.response.json().get("error", {})
    except Exception:  # noqa: BLE001
        detail = {"message": str(exc)}
    hint = {
        401: "Token invalid/expired — re-authenticate.",
        403: "Insufficient permissions — grant DeviceManagementApps.Read.All + Group.Read.All.",
        404: "Resource not found — check the id / path.",
        429: "Throttled by Graph — retry after the Retry-After interval.",
    }.get(status)
    return JSONResponse(status_code=status,
                        content={"error": detail, "hint": hint, "path": str(request.url)})


@app.get("/healthz", tags=["Meta"], summary="Liveness probe")
async def healthz():
    return {"status": "ok", "service": "applications",
            "authMode": "mock" if settings.use_mock_data else ("app-only" if settings.app_only else "delegated"),
            "mockData": settings.use_mock_data}


@app.get("/", tags=["Meta"], summary="Report catalog")
async def catalog():
    reports = [{"path": r.path, "summary": getattr(r, "summary", None)}
               for r in app.routes
               if getattr(r, "path", "").startswith("/reports/") and "GET" in getattr(r, "methods", set())]
    return {"service": "applications", "reportCount": len(reports), "reports": reports}
