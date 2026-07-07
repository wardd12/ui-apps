import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { fmt } from '../../lib/utils'
import { PageHeader } from '../../components/layout/PageHeader'
import { ReportTile } from '../../components/layout/ReportTile'
import { AppWindow } from 'lucide-react'

export default function AppsHome() {
  const [apps, setApps]         = useState(0)
  const [available, setAvailable] = useState(0)
  const [assignApps, setAssignApps] = useState(0)
  const [failed, setFailed]     = useState(0)
  const [failedApps, setFailedApps] = useState(0)
  const [detected, setDetected] = useState(0)
  const [crashes, setCrashes]   = useState(0)
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    Promise.all([
      api.appInventory(),
      api.appAssignments(),
      api.requiredDeployments(),
      api.appFailureRanking(),
      api.detectedApps(),
      api.appReliability(),
    ]).then(([a, asg, d, f, det, h]) => {
      setApps(a.value.length)
      setAvailable((asg.summary as any)?.byIntent?.available ?? 0)
      setAssignApps((asg.summary as any)?.totalApps ?? 0)
      setFailed(d.value.reduce((acc: number, r: any) => acc + r.failed, 0))
      setFailedApps(f.value.length)
      setDetected(det.value.length)
      setCrashes((h.summary as any)?.totalCrashes ?? 0)
    }).catch(console.error).finally(() => setLoading(false))
  }, [])

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="applications"
        title="Applications"
        subtitle="Assignment, delivery, discovery, and reliability for the app estate. Every metric opens its full report."
        icon={AppWindow}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <ReportTile to="/apps/inventory" label="managed apps" value={apps}
          hint="in the Intune catalogue" tone="signal" loading={loading} delay={0} />
        <ReportTile to="/apps/assignments" label="available to users" value={available}
          hint={`${assignApps} apps assigned`} tone="signal" loading={loading} delay={40} />
        <ReportTile to="/apps/deployments" label="install failures" value={fmt(failed)}
          hint={`across ${failedApps} apps`} tone={failed ? 'red' : 'green'}
          status={failed ? 'red' : 'green'} loading={loading} delay={80} />
        <ReportTile to="/apps/detected" label="detected titles" value={detected}
          hint="software found on devices" tone="cyan" loading={loading} delay={120} />
        <ReportTile to="/apps/reliability" label="app crashes · 30d" value={fmt(crashes)}
          hint="fleet-wide crash count" tone={crashes ? 'amber' : 'green'}
          status={crashes ? 'amber' : 'green'} loading={loading} delay={160} />
      </div>
    </div>
  )
}
