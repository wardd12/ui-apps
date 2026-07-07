"""Application report routes. Mounted at /reports/applications.

Scope required in live mode: DeviceManagementApps.Read.All (apps, assignments,
install status), plus Group.Read.All (resolve assignment target group names).
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, Query

from ..deps import get_graph
from ..graph_client import GraphClient
from ..reports import applications as apps
from ..utils import FormatQuery, respond

router = APIRouter(prefix="/reports/applications", tags=["Applications"])


@router.get("/inventory", summary="All apps in Intune by type & assignment")
async def inventory(format: str = FormatQuery, graph: GraphClient = Depends(get_graph)):
    return respond(await apps.app_inventory(graph), format, "app_inventory")


@router.get("/assignments", summary="All app assignments by intent & target")
async def assignments(format: str = FormatQuery, graph: GraphClient = Depends(get_graph)):
    return respond(await apps.app_assignments(graph), format, "app_assignments")


@router.get("/required-deployments", summary="Required-assignment install health")
async def required_deployments(format: str = FormatQuery, graph: GraphClient = Depends(get_graph)):
    return respond(await apps.required_app_deployments(graph), format, "required_deployments")


@router.get("/failure-ranking", summary="Apps ranked by install failures")
async def failure_ranking(min_failures: int = Query(1, ge=1), format: str = FormatQuery,
                          graph: GraphClient = Depends(get_graph)):
    return respond(await apps.app_failure_ranking(graph, min_failures), format, "app_failures")


@router.get("/detected", summary="Software discovered across managed devices")
async def detected(min_device_count: int = Query(1, ge=1), format: str = FormatQuery,
                   graph: GraphClient = Depends(get_graph)):
    return respond(await apps.detected_apps(graph, min_device_count), format, "detected_apps")


@router.get("/reliability", summary="App crash & hang counts (Endpoint Analytics)")
async def reliability(format: str = FormatQuery, graph: GraphClient = Depends(get_graph)):
    return respond(await apps.app_reliability(graph), format, "app_reliability")
