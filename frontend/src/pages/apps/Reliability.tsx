import { useEffect, useState } from 'react'
import { api, type AppHealthRow } from '../../lib/api'
import { fmt } from '../../lib/utils'
import { Section } from '../../components/layout/Section'
import { PageHeader, Kpi } from '../../components/layout/PageHeader'
import { Skeleton } from '../../components/ui/skeleton'
import { Table, Thead, Th, Tbody, Tr, Td } from '../../components/ui/table'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { AlertOctagon } from 'lucide-react'

const CrashTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null
  const p = payload[0].payload as AppHealthRow
  return (
    <div className="card px-3 py-2 text-xs space-y-0.5 font-mono">
      <p className="text-slate-200 font-semibold">{p.appDisplayName}</p>
      <p className="text-red-light">{p.appCrashCount} crashes · {p.appHangCount} hangs</p>
      <p className="text-slate-400">health {p.appHealthScore}</p>
    </div>
  )
}

export default function AppReliability() {
  const [health, setHealth]   = useState<AppHealthRow[]>([])
  const [summary, setSummary] = useState<Record<string, unknown>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.appReliability()
      .then(r => { setHealth(r.value); setSummary(r.summary) })
      .catch(console.error).finally(() => setLoading(false))
  }, [])

  const crashes = (summary.totalCrashes as number) ?? 0
  const worst = health[0]
  const chart = health.slice(0, 8).map(h => ({ ...h, name: h.appDisplayName }))

  return (
    <div className="page-enter space-y-10">
      <PageHeader
        eyebrow="applications / reliability"
        title="App reliability"
        subtitle="Crash and hang counts from endpoint analytics — which applications are hurting users most."
        icon={AlertOctagon}
      />

      <div className="stat-strip">
        <Kpi label="crashes · 30d" value={fmt(crashes)} tone={crashes ? 'red' : 'green'} status={crashes ? 'amber' : 'green'} hint="fleet-wide" />
        <Kpi label="apps tracked" value={health.length} tone="slate" hint="with usage telemetry" />
        <Kpi label="worst offender" value={worst?.appDisplayName ?? '—'} tone="amber" hint={worst ? `${worst.appCrashCount} crashes` : undefined} />
      </div>

      <Section label="crashes by application" hint="top 8">
        {loading ? <Skeleton className="h-56" /> : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={chart} layout="vertical" margin={{ left: 20, right: 16 }}>
              <XAxis type="number" stroke="#5c6b82" fontSize={11} />
              <YAxis type="category" dataKey="name" stroke="#7d8ba3" fontSize={11} width={130} />
              <Tooltip content={<CrashTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
              <Bar dataKey="appCrashCount" radius={[0, 3, 3, 0]}>
                {chart.map((d, i) => (
                  <Cell key={i} fill={d.appHealthScore >= 80 ? '#34d399' : d.appHealthScore >= 65 ? '#ff9a3d' : '#f2555f'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </Section>

      <Section label="per-app detail" hint={`${health.length} apps`}>
        {loading ? <Skeleton className="h-48" /> : (
          <Table>
            <Thead><tr><Th>Application</Th><Th>Publisher</Th><Th>Devices</Th><Th>Crashes</Th><Th>Hangs</Th><Th>MTTF</Th><Th>Health</Th></tr></Thead>
            <Tbody>
              {health.map(h => (
                <Tr key={h.id}>
                  <Td className="text-sm font-medium text-slate-200">{h.appDisplayName}</Td>
                  <Td className="text-xs text-slate-500">{h.appPublisher}</Td>
                  <Td className="text-xs font-mono tabular-nums text-slate-300">{h.activeDeviceCount}</Td>
                  <Td className={`text-xs font-mono tabular-nums ${h.appCrashCount ? 'text-red-light' : 'text-slate-500'}`}>{h.appCrashCount}</Td>
                  <Td className="text-xs font-mono tabular-nums text-slate-400">{h.appHangCount}</Td>
                  <Td className="text-xs font-mono tabular-nums text-slate-400">{Math.round(h.meanTimeToFailureInMinutes / 60)}h</Td>
                  <Td className={`text-xs font-mono font-bold tabular-nums ${h.appHealthScore >= 80 ? 'text-green-light' : h.appHealthScore >= 65 ? 'text-amber-light' : 'text-red-light'}`}>{h.appHealthScore}</Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        )}
      </Section>
    </div>
  )
}
