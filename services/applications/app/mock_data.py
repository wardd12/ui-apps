"""Realistic mock data for the Applications microservice.

Served when USE_MOCK_DATA=true so the service runs with zero Microsoft 365
connection. Every dataset mirrors the real Graph resource shape it stands in for,
so swapping to a live GraphClient needs no report changes. Fictional tenant:
"Contoso Technologies".
"""
from __future__ import annotations

import random
from datetime import datetime, timezone, timedelta

_rng = random.Random(42)


def _dt(days_ago: float = 0, hours_ago: float = 0) -> str:
    d = datetime.now(timezone.utc) - timedelta(days=days_ago, hours=hours_ago)
    return d.isoformat(timespec="seconds")


# ── Entra ID groups (directory) ───────────────────────────────────────────────
# Assignment targets reference groups by GUID only, so name resolution is a real
# lookup against /groups — which is exactly what the assignments report performs.
def _guid(seed: str) -> str:
    h = f"{abs(hash(seed)):032x}"[:32]
    return f"{h[:8]}-{h[8:12]}-{h[12:16]}-{h[16:20]}-{h[20:32]}"

_GROUP_SEED = [
    ("Engineering PCs",     "Developer workstations, auto-populated by device category"),
    ("Finance & Legal",     "Finance and Legal department members"),
    ("Contractors",         "External contractors and temporary staff"),
    ("Executive Devices",   "Leadership laptops"),
    ("Kiosk Devices",       "Shared single-purpose devices"),
    ("All Corporate Users", "Dynamic: all licensed employees"),
]
ENTRA_GROUPS: list[dict] = []
_GROUP_ID: dict[str, str] = {}
for _i, (_name, _desc) in enumerate(_GROUP_SEED):
    _gid = _guid(_name)
    _GROUP_ID[_name] = _gid
    ENTRA_GROUPS.append({
        "id": _gid,
        "displayName": _name,
        "description": _desc,
        "securityEnabled": True,
        "mailEnabled": False,
        "groupTypes": ["DynamicMembership"] if "Dynamic" in _desc or _name == "Engineering PCs" else [],
    })


# ── Mobile apps (deviceAppManagement/mobileApps) ──────────────────────────────
MOBILE_APPS: list[dict] = [
    {"id": "app-001", "displayName": "Microsoft 365 Apps",  "publisher": "Microsoft",         "@odata.type": "#microsoft.graph.officeSuiteApp",              "publishingState": "published", "isFeatured": True,  "createdDateTime": _dt(days_ago=400), "lastModifiedDateTime": _dt(days_ago=5)},
    {"id": "app-002", "displayName": "Microsoft Teams",      "publisher": "Microsoft",         "@odata.type": "#microsoft.graph.win32LobApp",                 "publishingState": "published", "isFeatured": True,  "createdDateTime": _dt(days_ago=380), "lastModifiedDateTime": _dt(days_ago=3)},
    {"id": "app-003", "displayName": "Visual Studio Code",   "publisher": "Microsoft",         "@odata.type": "#microsoft.graph.win32LobApp",                 "publishingState": "published", "isFeatured": False, "createdDateTime": _dt(days_ago=300), "lastModifiedDateTime": _dt(days_ago=10)},
    {"id": "app-004", "displayName": "7-Zip",                "publisher": "Igor Pavlov",       "@odata.type": "#microsoft.graph.win32LobApp",                 "publishingState": "published", "isFeatured": False, "createdDateTime": _dt(days_ago=250), "lastModifiedDateTime": _dt(days_ago=30)},
    {"id": "app-005", "displayName": "Zoom",                 "publisher": "Zoom Video Comm.",  "@odata.type": "#microsoft.graph.win32LobApp",                 "publishingState": "published", "isFeatured": False, "createdDateTime": _dt(days_ago=200), "lastModifiedDateTime": _dt(days_ago=15)},
    {"id": "app-006", "displayName": "Slack",                "publisher": "Slack Technologies","@odata.type": "#microsoft.graph.win32LobApp",                 "publishingState": "published", "isFeatured": False, "createdDateTime": _dt(days_ago=180), "lastModifiedDateTime": _dt(days_ago=20)},
    {"id": "app-007", "displayName": "Adobe Acrobat",        "publisher": "Adobe Inc.",        "@odata.type": "#microsoft.graph.win32LobApp",                 "publishingState": "published", "isFeatured": False, "createdDateTime": _dt(days_ago=150), "lastModifiedDateTime": _dt(days_ago=8)},
    {"id": "app-008", "displayName": "Google Chrome",        "publisher": "Google LLC",        "@odata.type": "#microsoft.graph.win32LobApp",                 "publishingState": "published", "isFeatured": False, "createdDateTime": _dt(days_ago=120), "lastModifiedDateTime": _dt(days_ago=25)},
    {"id": "app-012", "displayName": "Company Portal",       "publisher": "Microsoft",         "@odata.type": "#microsoft.graph.microsoftStoreForBusinessApp","publishingState": "published", "isFeatured": True,  "createdDateTime": _dt(days_ago=500), "lastModifiedDateTime": _dt(days_ago=1)},
]


# Attach mobileAppAssignment records: intent + typed target. Group targets carry
# only groupId (as real Graph), so the report must resolve names via /groups.
def _target(kind: str, group: str | None = None) -> dict:
    types = {
        "allDevices": "#microsoft.graph.allDevicesAssignmentTarget",
        "allUsers":   "#microsoft.graph.allLicensedUsersAssignmentTarget",
        "group":      "#microsoft.graph.groupAssignmentTarget",
        "exclude":    "#microsoft.graph.exclusionGroupAssignmentTarget",
    }
    t: dict = {"@odata.type": types[kind]}
    if group is not None:
        t["groupId"] = _GROUP_ID[group]
    return t

def _asg(intent: str, kind: str, group: str | None = None) -> dict:
    return {"id": f"asg-{abs(hash((intent, kind, group))) % 1000000:06d}",
            "intent": intent, "target": _target(kind, group)}

_APP_ASSIGNMENTS: dict[str, list[dict]] = {
    "app-001": [_asg("required", "allDevices")],
    "app-002": [_asg("required", "allDevices")],
    "app-003": [_asg("required", "group", "Engineering PCs"), _asg("available", "allUsers")],
    "app-004": [_asg("required", "allDevices")],
    "app-005": [_asg("available", "allUsers")],
    "app-006": [_asg("available", "allUsers"), _asg("uninstall", "group", "Contractors")],
    "app-007": [_asg("required", "group", "Finance & Legal"), _asg("available", "allUsers")],
    "app-008": [_asg("uninstall", "allDevices")],           # Chrome being retired
    "app-012": [_asg("required", "group", "Executive Devices")],
}
for _app in MOBILE_APPS:
    _app["assignments"] = _APP_ASSIGNMENTS.get(_app["id"], [])
    _app["isAssigned"] = bool(_app["assignments"])


# Per-app install rollups (mobileAppInstallSummary).
APP_INSTALL_SUMMARIES: dict[str, dict] = {
    "app-001": {"id": "app-001", "installedDeviceCount": 50, "failedDeviceCount": 2, "notInstalledDeviceCount": 0,  "pendingInstallDeviceCount": 0, "notApplicableDeviceCount": 8},
    "app-002": {"id": "app-002", "installedDeviceCount": 48, "failedDeviceCount": 3, "notInstalledDeviceCount": 1,  "pendingInstallDeviceCount": 0, "notApplicableDeviceCount": 8},
    "app-003": {"id": "app-003", "installedDeviceCount": 35, "failedDeviceCount": 7, "notInstalledDeviceCount": 10, "pendingInstallDeviceCount": 0, "notApplicableDeviceCount": 8},
    "app-004": {"id": "app-004", "installedDeviceCount": 51, "failedDeviceCount": 1, "notInstalledDeviceCount": 0,  "pendingInstallDeviceCount": 0, "notApplicableDeviceCount": 8},
    "app-005": {"id": "app-005", "installedDeviceCount": 40, "failedDeviceCount": 5, "notInstalledDeviceCount": 7,  "pendingInstallDeviceCount": 0, "notApplicableDeviceCount": 8},
    "app-006": {"id": "app-006", "installedDeviceCount": 22, "failedDeviceCount": 0, "notInstalledDeviceCount": 30, "pendingInstallDeviceCount": 0, "notApplicableDeviceCount": 8},
    "app-007": {"id": "app-007", "installedDeviceCount": 45, "failedDeviceCount": 4, "notInstalledDeviceCount": 3,  "pendingInstallDeviceCount": 0, "notApplicableDeviceCount": 8},
    "app-008": {"id": "app-008", "installedDeviceCount": 12, "failedDeviceCount": 0, "notInstalledDeviceCount": 40, "pendingInstallDeviceCount": 0, "notApplicableDeviceCount": 8},
    "app-012": {"id": "app-012", "installedDeviceCount": 60, "failedDeviceCount": 0, "notInstalledDeviceCount": 0,  "pendingInstallDeviceCount": 0, "notApplicableDeviceCount": 0},
}


# Detected software across managed devices (deviceManagement/detectedApps).
DETECTED_APPS: list[dict] = [
    {"id": "da-001", "displayName": "Microsoft 365 Apps for Enterprise", "version": "16.0.17531",   "publisher": "Microsoft Corporation",     "platform": "windows", "deviceCount": 52, "sizeInByte": 4831838208},
    {"id": "da-002", "displayName": "Microsoft Teams",                   "version": "24169.101",    "publisher": "Microsoft Corporation",     "platform": "windows", "deviceCount": 50, "sizeInByte": 312378880},
    {"id": "da-003", "displayName": "Google Chrome",                     "version": "126.0.6478.62","publisher": "Google LLC",                "platform": "windows", "deviceCount": 48, "sizeInByte": 245760000},
    {"id": "da-004", "displayName": "Zoom",                              "version": "6.1.6.27897",  "publisher": "Zoom Video Communications", "platform": "windows", "deviceCount": 41, "sizeInByte": 189530112},
    {"id": "da-005", "displayName": "Adobe Acrobat DC",                  "version": "24.2.20965",   "publisher": "Adobe Inc.",                "platform": "windows", "deviceCount": 38, "sizeInByte": 774144000},
    {"id": "da-006", "displayName": "7-Zip",                             "version": "24.06",        "publisher": "Igor Pavlov",               "platform": "windows", "deviceCount": 52, "sizeInByte": 5242880},
    {"id": "da-007", "displayName": "Slack",                             "version": "4.39.95",      "publisher": "Slack Technologies",        "platform": "windows", "deviceCount": 22, "sizeInByte": 261120000},
    {"id": "da-008", "displayName": "WinRAR",                            "version": "7.00",         "publisher": "win.rar GmbH",              "platform": "windows", "deviceCount": 14, "sizeInByte": 3145728},
    {"id": "da-009", "displayName": "TeamViewer",                        "version": "15.54.3",      "publisher": "TeamViewer Germany GmbH",   "platform": "windows", "deviceCount": 6,  "sizeInByte": 53477376},
    {"id": "da-010", "displayName": "Notepad++",                         "version": "8.6.7",        "publisher": "Notepad++ Team",            "platform": "windows", "deviceCount": 18, "sizeInByte": 4718592},
    {"id": "da-011", "displayName": "VLC media player",                  "version": "3.0.21",       "publisher": "VideoLAN",                  "platform": "windows", "deviceCount": 9,  "sizeInByte": 42991616},
    {"id": "da-012", "displayName": "Malwarebytes",                      "version": "4.6.13",       "publisher": "Malwarebytes Inc",          "platform": "windows", "deviceCount": 3,  "sizeInByte": 201326592},
    {"id": "da-015", "displayName": "Python 3.12",                       "version": "3.12.4",       "publisher": "Python Software Foundation","platform": "windows", "deviceCount": 12, "sizeInByte": 26214400},
]


# App reliability (userExperienceAnalyticsAppHealthApplicationPerformance).
_APP_HEALTH_SEED = [
    ("Microsoft Outlook",  "outlook.exe",  "Microsoft Corporation", 52, 31, 12, 88),
    ("Microsoft Teams",    "ms-teams.exe", "Microsoft Corporation", 50, 58, 20, 71),
    ("Google Chrome",      "chrome.exe",   "Google LLC",            48, 44,  9, 79),
    ("Microsoft Excel",    "excel.exe",    "Microsoft Corporation", 47, 18,  6, 92),
    ("Adobe Acrobat",      "acrobat.exe",  "Adobe Inc.",            38, 73,  4, 58),
    ("Zoom",               "zoom.exe",     "Zoom Video Comm.",      41, 29, 15, 74),
    ("Slack",              "slack.exe",    "Slack Technologies",    22, 12,  3, 85),
    ("Visual Studio Code", "code.exe",     "Microsoft Corporation", 35,  9,  2, 94),
    ("Microsoft Word",     "winword.exe",  "Microsoft Corporation", 47, 21,  7, 90),
    ("Microsoft Edge",     "msedge.exe",   "Microsoft Corporation", 52, 15,  5, 91),
]
APP_HEALTH: list[dict] = []
for _i, (_name, _proc, _pub, _dev, _crash, _hang, _score) in enumerate(_APP_HEALTH_SEED):
    _usage_min = _rng.randint(1200, 9000)
    APP_HEALTH.append({
        "id": f"apphealth-{_i+1:03d}",
        "appDisplayName": _name,
        "appName": _proc,
        "appPublisher": _pub,
        "activeDeviceCount": _dev,
        "appCrashCount": _crash,
        "appHangCount": _hang,
        "appUsageDuration": _usage_min,
        "meanTimeToFailureInMinutes": round(_usage_min / max(_crash, 1), 1),
        "appHealthScore": _score,
    })
APP_HEALTH.sort(key=lambda a: a["appHealthScore"])
