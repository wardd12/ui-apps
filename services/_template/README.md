# Service template

A minimal FastAPI microservice you can copy to stand up a new capability on the
platform. See the repo root **README → "Add a microservice"** for the full
checklist. In short:

```bash
cp -r services/_template services/devices
```

Then:

1. Rename the service in `app/main.py` (title, healthz payload) and mount your
   reports under `/reports/devices/...`.
2. Add it to the gateway registry — `gateway/services.yaml`:
   ```yaml
   devices: http://devices:8002
   ```
3. Add a Compose block (`docker-compose.yml`) mirroring the `applications`
   service, with a unique internal port.
4. Add its nav tree to the frontend registry —
   `frontend/src/services/registry.tsx` — and its routes in
   `frontend/src/App.tsx`.

The only hard contract: expose `GET /healthz` returning 200, and keep reports
behind a stable prefix. Returning the standard envelope
(`generatedDateTime / count / summary / value`) lets the frontend's DataTable,
filters, and CSV/JSON export work with no extra code.
