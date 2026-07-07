"""API Gateway — a thin, config-driven reverse proxy in front of the platform's
microservices.

Routing contract
----------------
    GET /api/<service>/<rest...>   ->   <service base url>/<rest...>

`<service>` is looked up in the registry (``services.yaml``). Everything after it
is forwarded verbatim, including query string. So the frontend only ever talks to
the gateway, and the browser never needs to know how many services exist or where
they live.

Attaching a new microservice is two steps and no code:
  1. Run the service somewhere the gateway can reach it.
  2. Add one line to ``services.yaml``:  billing: http://billing:8002

Run:  uvicorn app.main:app --reload --port 8080
"""
from __future__ import annotations

import httpx
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import ALLOW_ORIGINS, REQUEST_TIMEOUT, load_services

app = FastAPI(title="Fleet Platform Gateway", version="1.0.0", description=__doc__)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOW_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registry is read once at startup; restart the gateway to pick up new services.
SERVICES: dict[str, str] = load_services()

# One shared async client — connection pooling across all proxied calls.
_client: httpx.AsyncClient | None = None


@app.on_event("startup")
async def _startup() -> None:
    global _client
    _client = httpx.AsyncClient(timeout=REQUEST_TIMEOUT)


@app.on_event("shutdown")
async def _shutdown() -> None:
    if _client is not None:
        await _client.aclose()


@app.get("/api/_services", tags=["Gateway"], summary="List registered services + health")
async def list_services():
    """Registry contents plus a live liveness probe of each service."""
    out = []
    for key, base in SERVICES.items():
        status = "unknown"
        try:
            r = await _client.get(f"{base.rstrip('/')}/healthz")  # type: ignore[union-attr]
            status = "up" if r.status_code == 200 else f"http {r.status_code}"
        except Exception as exc:  # noqa: BLE001
            status = f"down ({type(exc).__name__})"
        out.append({"service": key, "baseUrl": base, "status": status})
    return {"gateway": "ok", "services": out}


@app.api_route(
    "/api/{service}/{path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    tags=["Gateway"],
    summary="Proxy to a registered service",
)
async def proxy(service: str, path: str, request: Request):
    base = SERVICES.get(service)
    if base is None:
        return JSONResponse(
            status_code=404,
            content={"error": f"unknown service '{service}'",
                     "known": sorted(SERVICES.keys())},
        )
    url = f"{base.rstrip('/')}/{path}"
    # Forward method, query params, body and content-type; strip hop-by-hop headers.
    fwd_headers = {k: v for k, v in request.headers.items()
                   if k.lower() not in {"host", "content-length", "connection"}}
    try:
        upstream = await _client.request(  # type: ignore[union-attr]
            request.method, url,
            params=request.query_params,
            content=await request.body(),
            headers=fwd_headers,
        )
    except httpx.RequestError as exc:
        return JSONResponse(status_code=502,
                            content={"error": "bad gateway",
                                     "service": service, "detail": str(exc)})
    # Pass response straight through (drop hop-by-hop / re-encoded headers).
    passthru = {k: v for k, v in upstream.headers.items()
                if k.lower() not in {"content-encoding", "content-length",
                                     "transfer-encoding", "connection"}}
    return Response(content=upstream.content, status_code=upstream.status_code,
                    headers=passthru, media_type=upstream.headers.get("content-type"))
