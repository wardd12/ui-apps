"""Gateway configuration — the service registry.

Services are declared in ``services.yaml`` (or via the SERVICES_JSON env var for
container overrides). Each entry maps a URL key to the base URL of a backend
microservice. Adding a service is a one-line change here — no gateway code edits.
"""
from __future__ import annotations

import json
import os
from pathlib import Path

_REGISTRY_FILE = Path(os.getenv("SERVICES_FILE", Path(__file__).parent.parent / "services.yaml"))


def _parse_simple_yaml(text: str) -> dict[str, str]:
    """Tiny `key: value` parser so the gateway has zero extra dependencies.

    Supports comments (`#`), blank lines, and `key: "value"` / `key: value`.
    """
    out: dict[str, str] = {}
    for raw in text.splitlines():
        line = raw.split("#", 1)[0].strip()
        if not line or ":" not in line:
            continue
        key, _, value = line.partition(":")
        out[key.strip()] = value.strip().strip('"').strip("'")
    return out


def load_services() -> dict[str, str]:
    """Return {service_key: base_url}. Env SERVICES_JSON wins over the file."""
    env = os.getenv("SERVICES_JSON")
    if env:
        return dict(json.loads(env))
    if _REGISTRY_FILE.exists():
        return _parse_simple_yaml(_REGISTRY_FILE.read_text())
    return {}


ALLOW_ORIGINS = os.getenv("GATEWAY_ALLOW_ORIGINS", "http://localhost:5173").split(",")
REQUEST_TIMEOUT = float(os.getenv("GATEWAY_TIMEOUT", "30"))
