# Fleet Platform

A microservice platform for Microsoft Intune / Graph reporting, with a
console-style React frontend. Ships with the **Applications** service (app
inventory, assignments, deployment health, detected software, reliability) and a
config-driven gateway designed so you can bolt on more services without touching
the shell.

Extracted from the IntuneReports monolith — same design language, now portable
and independently deployable.

```
                     ┌──────────────┐
   browser ───/api──►│   gateway    │──► applications  (:8001)
   (frontend :5173)  │   (:8080)    │──► devices       (add your own)
                     └──────────────┘──► identity      (add your own)
```

The browser only ever talks to the **frontend**, which proxies everything under
`/api` to the **gateway**. The gateway routes `/api/<service>/<rest>` to the
matching backend using its registry (`gateway/services.yaml`). Services never
talk to the browser directly and don't need public ports.

---

## Repository layout

```
fleet-apps-platform/
├── docker-compose.yml         # runs the whole stack
├── gateway/                   # config-driven reverse proxy (FastAPI + httpx)
│   ├── app/main.py            #   /api/<service>/<path> → service
│   ├── app/config.py          #   registry loader (yaml or SERVICES_JSON)
│   └── services.yaml          #   ← the routing table
├── services/
│   ├── applications/          # the Applications microservice (FastAPI)
│   │   └── app/
│   │       ├── main.py        #   healthz + report catalog
│   │       ├── routers/       #   /reports/applications/*
│   │       ├── reports/       #   business logic over Graph
│   │       ├── graph_client.py#   async Graph client (+ TTL cache)
│   │       ├── mock_graph.py  #   in-memory Graph for USE_MOCK_DATA=true
│   │       └── mock_data.py   #   realistic fixtures
│   └── _template/             # copy this to add a service
└── frontend/                  # Vite + React + Tailwind console
    └── src/
        ├── services/registry.tsx   # ← UI mirror of the routing table
        ├── components/             # design system (ported as-is)
        └── pages/apps/             # the Applications tree
```

---

## Run it

### Option A — Docker (one command)

```bash
docker compose up --build
```

- Frontend: <http://localhost:5173>
- Gateway API + docs: <http://localhost:8080/docs>
- Gateway service health: <http://localhost:8080/api/_services>

The applications service runs with `USE_MOCK_DATA=true`, so there is **no
Microsoft 365 dependency** — it serves realistic fixtures out of the box.

### Option B — Local dev (no Docker)

Three terminals. Python 3.12+ and Node 20+.

**1 — Applications service**
```bash
cd services/applications
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
USE_MOCK_DATA=true uvicorn app.main:app --reload --port 8001
```

**2 — Gateway** (point the registry at localhost, since there's no Docker DNS)
```bash
cd gateway
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
SERVICES_JSON='{"applications":"http://localhost:8001"}' \
  uvicorn app.main:app --reload --port 8080
```

**3 — Frontend**
```bash
cd frontend
npm install
npm run dev            # proxies /api → http://localhost:8080
```

Open <http://localhost:5173>.

---

## Going live against Microsoft Graph

Mock mode is the default. To hit a real tenant, set these on the
**applications** service (env vars) and drop `USE_MOCK_DATA`:

| Variable | Purpose |
| --- | --- |
| `MSGRAPH_TENANT_ID` | Entra tenant id |
| `MSGRAPH_CLIENT_ID` | App registration (client) id |
| `MSGRAPH_CLIENT_SECRET` | Client secret → app-only auth |
| `REPORTS_CACHE_TTL` | Seconds to cache Graph collections (default 60) |

Then uncomment `azure-identity` / `msgraph-core` in
`services/applications/requirements.txt`. Required Graph scopes:
`DeviceManagementApps.Read.All` and `Group.Read.All` (assignment target group
names). The code path is identical to mock mode — only the client swaps.

---

## Add a microservice

The platform is built for this. Example: a `devices` service.

1. **Scaffold** — `cp -r services/_template services/devices`, implement reports
   under `/reports/devices/...`, keep `GET /healthz`.
2. **Register in the gateway** — one line in `gateway/services.yaml`:
   ```yaml
   applications: http://applications:8001
   devices: http://devices:8002        # ← added
   ```
3. **Compose** — add a block in `docker-compose.yml` (copy `applications`, give
   it a unique internal port and `expose`).
4. **Frontend nav** — add the service's tree to
   `frontend/src/services/registry.tsx`; the sidebar and dashboard pick it up
   automatically. Add its page routes in `frontend/src/App.tsx`.

Restart the gateway (registry is read at startup) and the new service is live at
`/api/devices/...`. No gateway code changes, ever.

### The contract every service honours

- `GET /healthz` → `200` (liveness).
- Reports under a stable prefix (`/reports/<service>/...`).
- Return the standard **envelope** so the frontend components work unchanged:
  ```json
  { "generatedDateTime": "...", "count": 12, "summary": { }, "value": [ ] }
  ```
  Every report also supports `?format=csv`.

---

## Design system

The frontend is the "Fleet Operations Console" look — cool-slate base, amber
"signal" accent, Space Grotesk display + JetBrains Mono data, hairline-ruled
sections (no boxy cards), dot-status badges, and the `DataTable`
(per-column filters, sort, CSV/JSON export, pagination). All of it is in
`frontend/src/components` and `frontend/src/index.css` + `tailwind.config.ts`,
carried over intact so any new service's pages inherit the same feel.

## Production notes

- The frontend image runs the Vite dev server for convenience. For production,
  `npm run build` and serve `dist/` behind nginx, proxying `/api` to the
  gateway.
- Put the gateway behind TLS and set `GATEWAY_ALLOW_ORIGINS` to your real
  frontend origin.
- Services scale horizontally; the gateway is stateless. Point a registry entry
  at a load balancer if you run multiple replicas of a service.
