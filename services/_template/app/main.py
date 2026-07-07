"""<SERVICE> microservice — template.

Copy this directory to services/<name>/, rename things, and implement your
reports. The platform only requires two things of every service:

  1. A GET /healthz that returns 200 (the gateway's liveness probe).
  2. Reports mounted under a stable path prefix (convention: /reports/<name>/...).

Everything else — auth mode, mock data, response shape — is yours to decide,
though matching the envelope helper keeps the frontend DataTable/exports working
for free.

Run:  uvicorn app.main:app --reload --port 8002
"""
from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

app = FastAPI(title="Template Service", version="0.1.0", description=__doc__)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:8080"],
    allow_methods=["*"], allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1024)


@app.get("/healthz", tags=["Meta"], summary="Liveness probe")
async def healthz():
    return {"status": "ok", "service": "template"}


@app.get("/reports/template/example", tags=["Template"], summary="Example report")
async def example():
    # Standard envelope keeps the frontend components happy.
    return {
        "generatedDateTime": "2026-01-01T00:00:00+00:00",
        "count": 2,
        "summary": {"total": 2},
        "value": [
            {"id": "row-1", "name": "First",  "value": 42},
            {"id": "row-2", "name": "Second", "value": 17},
        ],
    }
