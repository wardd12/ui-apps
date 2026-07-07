import { useEffect, useState } from 'react'
import { api, type DeployRow } from '../../lib/api'
import { fmt } from '../../lib/utils'
import { Section } from '../../components/layout/Section'
import { PageHeader, Kpi } from '../../components/layout/PageHeader'
import { Badge } from '../../components/ui/badge'
import { Progress } from '../../components/ui/progress'
import { Skeleton } from '../../components/ui/skeleton'
import { Table, Thead, Th, Tbody, Tr, Td } from '../../components/ui/table'
import { PackageCheck, CheckCircle, XCircle } from 'lucide-react'

function installColor(pct: number): 'green' | 'amber' | 'red' {
  if (pct >= 90) return 'green'
  if (pct >= 70) return 'amber'
  return 'red'
}

export default function AppDeployments() {
  const [deploy, setDeploy]     = useState<DeployRow[]>([])
  const [failures, setFailures] = useState<DeployRow[]>([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    Promise.all([api.requiredDeployments(), api.appFailureRanking()])
      .then(([d, f]) => { setDeploy(d.value); setFailures(f.value) })
      .catch(console.error).finally(() => setLoading(false))
  }, [])

  const totalFailed = deploy.reduce((a, d) => a + d.failed, 0)
  const healthy = deploy.filter(d => d.installedPercent >= 90).length

  return (
    <div className="page-enter space-y-10">
      <PageHeader
        eyebrow="applications / deployments"
        title="Deployment health"
        subtitle="Install coverage for required assignments, and the apps failing most often."
        icon={PackageCheck}
      />

      <div className="stat-strip">
        <Kpi label="required deploys" value={deploy.length} tone="signal" hint="assignments tracked" />
        <Kpi label="healthy · ≥90%" value={healthy} tone="green" status="green" hint="installing cleanly" />
        <Kpi label="install failures" value={fmt(totalFailed)}
             tone={totalFailed ? 'red' : 'green'} status={totalFailed ? 'red' : 'green'}
             hint={`${failures.length} apps affected`} />
      </div>

      <Section label="install coverage" hint="required assignments">
        {loading ? <Skeleton className="h-48" /> : (
          <div className="space-y-4 max-w-4xl">
            {deploy.map(d => {
              const p = d.installedPercent
              const color = installColor(p)
              return (
                <div key={d.appId}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="min-w-0">
                      <span className="text-sm font-medium text-slate-200 truncate block">{d.displayName}</span>
                      <span className="text-xs text-slate-500">{d.publisher}</span>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0 ml-4 font-mono">
                      <span className="text-xs text-green flex items-center gap-1"><CheckCircle size={11} />{fmt(d.installed)}</span>
                      {d.failed > 0 && <span className="text-xs text-red flex items-center gap-1"><XCircle size={11} />{fmt(d.failed)}</span>}
                      <span className={`text-xs font-bold tabular-nums ${color === 'green' ? 'text-green' : color === 'amber' ? 'text-amber' : 'text-red'}`}>{p.toFixed(0)}%</span>
                    </div>
                  </div>
                  <Progress value={p} color={color} />
                </div>
              )
            })}
          </div>
        )}
      </Section>

      <Section label="top install failures" hint={`${failures.length} apps`}>
        {loading ? <Skeleton className="h-40" /> : failures.length === 0 ? (
          <p className="text-sm text-slate-500">No install failures</p>
        ) : (
          <Table>
            <Thead><tr><Th>Application</Th><Th>Failed</Th><Th>Installed</Th><Th>Applicable</Th><Th>Fail %</Th></tr></Thead>
            <Tbody>
              {failures.map(f => (
                <Tr key={f.appId}>
                  <Td className="text-xs"><p className="text-slate-200 font-medium">{f.displayName}</p><p className="text-slate-500">{f.publisher}</p></Td>
                  <Td className="text-xs font-mono font-bold tabular-nums text-red-light">{fmt(f.failed)}</Td>
                  <Td className="text-xs font-mono tabular-nums text-slate-300">{fmt(f.installed)}</Td>
                  <Td className="text-xs font-mono tabular-nums text-slate-400">{fmt(f.applicableDevices)}</Td>
                  <Td><Badge variant={f.failedPercent >= 10 ? 'noncompliant' : 'warning'}>{f.failedPercent?.toFixed(1)}%</Badge></Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        )}
      </Section>
    </div>
  )
}
