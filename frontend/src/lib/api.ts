// All calls go through the gateway: /api/<service>/<rest>. The applications
// service key is baked into BASE, so adding another service later is just
// another module with its own BASE — no shared plumbing to change.
const BASE = '/api/applications'

async function get<T = unknown>(path: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(BASE + path, window.location.origin)
  if (params) Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v))
  const res = await fetch(url.toString())
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return res.json() as Promise<T>
}

export type Envelope<T> = {
  generatedDateTime: string
  count: number
  summary: Record<string, unknown>
  value: T[]
}

export const api = {
  health:              () => get('/healthz'),
  appInventory:        () => get<Envelope<AppRow>>('/reports/applications/inventory'),
  appAssignments:      () => get<Envelope<AssignmentRow>>('/reports/applications/assignments'),
  requiredDeployments: () => get<Envelope<DeployRow>>('/reports/applications/required-deployments'),
  appFailureRanking:   () => get<Envelope<DeployRow>>('/reports/applications/failure-ranking'),
  detectedApps:        () => get<Envelope<DetectedApp>>('/reports/applications/detected'),
  appReliability:      () => get<Envelope<AppHealthRow>>('/reports/applications/reliability'),
}

// ── Types ────────────────────────────────────────────────────────────────────

export interface AppRow {
  id: string
  displayName: string
  publisher: string
  appType: string
  publishingState: string
  isAssigned: boolean
  isFeatured: boolean
  lastModifiedDateTime: string
}

export interface AssignmentRow {
  appId: string
  displayName: string
  publisher: string
  appType: string
  intent: string
  target: string
  targetType: string
}

export interface DeployRow {
  appId: string
  displayName: string
  publisher: string
  appType?: string
  installed: number
  failed: number
  notInstalled: number
  applicableDevices: number
  installedPercent: number
  failedPercent: number
}

export interface DetectedApp {
  id: string
  displayName: string
  version: string
  publisher: string
  platform: string
  deviceCount: number
}

export interface AppHealthRow {
  id: string
  appDisplayName: string
  appPublisher: string
  activeDeviceCount: number
  appCrashCount: number
  appHangCount: number
  meanTimeToFailureInMinutes: number
  appHealthScore: number
}
