"""Shared helpers: timestamps, percentages, response envelope, CSV export."""
from __future__ import annotations

import csv
import io
import json
from datetime import datetime, timezone
from typing import Any, Iterable

from fastapi import Query
from fastapi.responses import JSONResponse, StreamingResponse


def now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def pct(part: int | float, whole: int | float, digits: int = 1) -> float | None:
    """Percentage of ``part`` over ``whole``; None when ``whole`` is 0/None."""
    if not whole:
        return None
    return round((part / whole) * 100, digits)


def days_since(value: str | None) -> int | None:
    """Whole days between an ISO-8601 Graph timestamp and now (UTC)."""
    if not value:
        return None
    try:
        v = value.replace("Z", "+00:00")
        dt = datetime.fromisoformat(v)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
    except ValueError:
        return None
    return (datetime.now(timezone.utc) - dt).days


def envelope(value: list[dict], summary: dict | None = None, **extra: Any) -> dict:
    """Standard JSON envelope every report returns."""
    body = {"generatedDateTime": now_iso(), "count": len(value)}
    if summary is not None:
        body["summary"] = summary
    body.update(extra)
    body["value"] = value
    return body


def _flatten(row: dict) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for k, v in row.items():
        if isinstance(v, (dict, list)):
            out[k] = json.dumps(v, separators=(",", ":"))
        else:
            out[k] = v
    return out


def to_csv(rows: Iterable[dict]) -> str:
    rows = [_flatten(r) for r in rows]
    if not rows:
        return ""
    fields: list[str] = []
    for r in rows:
        for k in r:
            if k not in fields:
                fields.append(k)
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=fields, extrasaction="ignore")
    w.writeheader()
    w.writerows(rows)
    return buf.getvalue()


# FastAPI query-param dependency for choosing the output format.
FormatQuery = Query("json", pattern="^(json|csv)$", description="Response format")


def respond(payload: dict, fmt: str = "json", filename: str = "report"):
    """Return the report as JSON (default) or a CSV download of ``value``."""
    if fmt == "csv":
        text = to_csv(payload.get("value", []))
        return StreamingResponse(
            iter([text]),
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="{filename}.csv"'},
        )
    return JSONResponse(payload)
