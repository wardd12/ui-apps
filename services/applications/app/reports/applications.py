"""Application reports over Microsoft Graph / Intune.

Each report returns the standard envelope (generatedDateTime, count, summary,
value) and reads only through the small GraphClient surface (get / get_all), so
the mock and live clients are interchangeable.
"""
from __future__ import annotations

from collections import Counter

from ..graph_client import GraphClient
from ..utils import envelope, pct


def _app_type(app: dict) -> str:
    return (app.get("@odata.type") or "").split(".")[-1] or "unknown"


def compute_install(summary: dict) -> dict:
    """Device-based install rollup from a mobileAppInstallSummary object.

    'Applicable' excludes notApplicable devices, matching the Intune console.
    """
    installed = summary.get("installedDeviceCount", 0) or 0
    failed = summary.get("failedDeviceCount", 0) or 0
    not_installed = summary.get("notInstalledDeviceCount", 0) or 0
    pending = summary.get("pendingInstallDeviceCount", 0) or 0
    not_applicable = summary.get("notApplicableDeviceCount", 0) or 0
    applicable = installed + failed + not_installed + pending
    return {
        "installed": installed, "failed": failed, "notInstalled": not_installed,
        "pendingInstall": pending, "notApplicable": not_applicable,
        "applicableDevices": applicable,
        "installedPercent": pct(installed, applicable),
        "failedPercent": pct(failed, applicable),
    }


def _target_label(target: dict, group_names: dict[str, str] | None = None) -> tuple[str, str]:
    """(human label, targetType) for a mobileAppAssignmentTarget.

    Group targets carry only a groupId; ``group_names`` maps id -> displayName
    (resolved via /groups). Falls back to the raw id if it can't be resolved.
    """
    names = group_names or {}
    odata = (target.get("@odata.type") or "").split(".")[-1]
    if odata == "allDevicesAssignmentTarget":
        return "All devices", "allDevices"
    if odata == "allLicensedUsersAssignmentTarget":
        return "All users", "allUsers"
    gid = target.get("groupId")
    if odata == "exclusionGroupAssignmentTarget":
        return f"Exclude: {names.get(gid, gid or 'group')}", "exclusion"
    if odata == "groupAssignmentTarget":
        return names.get(gid) or gid or "group", "group"
    return "—", "unknown"


async def _resolve_group_names(graph: GraphClient, group_ids: set[str]) -> dict[str, str]:
    """Resolve Entra group ids to display names via /groups, batched by `id in (...)`."""
    ids = [g for g in group_ids if g]
    names: dict[str, str] = {}
    for i in range(0, len(ids), 15):
        chunk = ids[i:i + 15]
        id_list = ",".join(f"'{g}'" for g in chunk)
        groups = await graph.get_all(
            "/groups",
            params={"$filter": f"id in ({id_list})", "$select": "id,displayName"},
            version="v1.0")
        for g in groups:
            if g.get("id"):
                names[g["id"]] = g.get("displayName") or g["id"]
    return names


async def app_inventory(graph: GraphClient) -> dict:
    select = "id,displayName,publisher,createdDateTime,lastModifiedDateTime,publishingState,isAssigned,isFeatured"
    apps = await graph.get_all("/deviceAppManagement/mobileApps", params={"$select": select})
    value = [{**a, "appType": _app_type(a)} for a in apps]
    by_type = Counter(v["appType"] for v in value)
    assigned = sum(1 for v in value if v.get("isAssigned"))
    return envelope(value, summary={"totalApps": len(value), "assignedApps": assigned,
                                    "byType": dict(by_type)})


async def app_assignments(graph: GraphClient) -> dict:
    """Every app assignment, one row per (app, assignment).

    Apps with no assignment appear once with intent 'unassigned'. Group targets
    are resolved to display names in one batched /groups pass.
    """
    apps = await graph.get_all(
        "/deviceAppManagement/mobileApps",
        params={"$expand": "assignments($select=intent,target)",
                "$select": "id,displayName,publisher,publishingState"})

    group_ids = {
        (asg.get("target") or {}).get("groupId")
        for a in apps for asg in (a.get("assignments") or [])
        if (asg.get("target") or {}).get("groupId")
    }
    group_names = await _resolve_group_names(graph, group_ids)

    value: list[dict] = []
    for a in apps:
        base = {"appId": a["id"], "displayName": a.get("displayName"),
                "publisher": a.get("publisher"), "appType": _app_type(a)}
        assignments = a.get("assignments") or []
        if not assignments:
            value.append({**base, "intent": "unassigned", "target": "—", "targetType": "none"})
            continue
        for asg in assignments:
            label, ttype = _target_label(asg.get("target") or {}, group_names)
            value.append({**base, "intent": (asg.get("intent") or "unknown").lower(),
                          "target": label, "targetType": ttype})

    by_intent = Counter(r["intent"] for r in value)
    order = {"available": 0, "required": 1, "uninstall": 2, "unassigned": 3}
    value.sort(key=lambda r: (order.get(r["intent"], 9), r["displayName"] or ""))
    return envelope(value, summary={
        "totalApps": len({r["appId"] for r in value}),
        "totalAssignments": sum(1 for r in value if r["intent"] != "unassigned"),
        "byIntent": dict(by_intent),
        "appsWithAvailable": len({r["appId"] for r in value if r["intent"] == "available"}),
        "unassignedApps": len({r["appId"] for r in value if r["intent"] == "unassigned"}),
    })


async def required_app_deployments(graph: GraphClient) -> dict:
    """Apps with a REQUIRED assignment, each with its install %, plus an aggregate."""
    apps = await graph.get_all(
        "/deviceAppManagement/mobileApps",
        params={"$expand": "assignments($select=intent,target)",
                "$select": "id,displayName,publisher,publishingState"})

    value = []
    tot_installed = tot_applicable = tot_failed = 0
    for a in apps:
        req = [asg for asg in (a.get("assignments") or [])
               if (asg.get("intent") or "").lower() == "required"]
        if not req:
            continue
        summary = await graph.get(f"/deviceAppManagement/mobileApps/{a['id']}/installSummary")
        stats = compute_install(summary)
        tot_installed += stats["installed"]
        tot_failed += stats["failed"]
        tot_applicable += stats["applicableDevices"]
        value.append({"appId": a["id"], "displayName": a.get("displayName"),
                      "publisher": a.get("publisher"), "appType": _app_type(a),
                      "requiredAssignments": len(req), **stats})

    value.sort(key=lambda r: (r["installedPercent"] is None,
                              r["installedPercent"] if r["installedPercent"] is not None else 0))
    return envelope(value, summary={
        "requiredApps": len(value), "totalApplicableDevices": tot_applicable,
        "totalInstalled": tot_installed, "totalFailed": tot_failed,
        "overallInstalledPercent": pct(tot_installed, tot_applicable),
        "overallFailedPercent": pct(tot_failed, tot_applicable),
    })


async def app_failure_ranking(graph: GraphClient, min_failures: int = 1) -> dict:
    """Every assigned app ranked by failed install count (worst first)."""
    apps = await graph.get_all(
        "/deviceAppManagement/mobileApps",
        params={"$select": "id,displayName,publisher,isAssigned,@odata.type"})

    value = []
    tot_failed = tot_applicable = 0
    for a in apps:
        if not a.get("isAssigned"):
            continue
        summary = await graph.get(f"/deviceAppManagement/mobileApps/{a['id']}/installSummary")
        stats = compute_install(summary)
        if stats["failed"] < min_failures:
            continue
        tot_failed += stats["failed"]
        tot_applicable += stats["applicableDevices"]
        value.append({"appId": a["id"], "displayName": a.get("displayName"),
                      "publisher": a.get("publisher"), "appType": _app_type(a), **stats})

    value.sort(key=lambda r: (-r["failed"], -(r["failedPercent"] or 0)))
    return envelope(value, summary={
        "appsWithFailures": len(value), "totalFailedInstalls": tot_failed,
        "totalApplicableDevices": tot_applicable,
        "overallFailedPercent": pct(tot_failed, tot_applicable), "minFailures": min_failures,
    })


async def detected_apps(graph: GraphClient, min_device_count: int = 1) -> dict:
    """Software discovered on managed devices (incl. unmanaged installs)."""
    select = "id,displayName,version,publisher,platform,deviceCount,sizeInByte"
    apps = await graph.get_all("/deviceManagement/detectedApps", params={"$select": select})
    value = [a for a in apps if (a.get("deviceCount") or 0) >= min_device_count]
    value.sort(key=lambda a: -(a.get("deviceCount") or 0))
    return envelope(value, summary={"distinctApps": len(value), "minDeviceCount": min_device_count})


async def app_reliability(graph: GraphClient) -> dict:
    """Endpoint Analytics application health: crash & hang counts per app."""
    rows = await graph.get_all(
        "/deviceManagement/userExperienceAnalyticsAppHealthApplicationPerformance")
    rows = sorted(rows, key=lambda r: -(r.get("appCrashCount") or 0))
    return envelope(rows, summary={
        "appsTracked": len(rows),
        "totalCrashes": sum(r.get("appCrashCount") or 0 for r in rows),
        "totalHangs": sum(r.get("appHangCount") or 0 for r in rows),
        "mostCrashingApp": rows[0]["appDisplayName"] if rows else None,
    })
