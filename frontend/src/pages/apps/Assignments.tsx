import { useEffect, useState } from 'react'
import { api, type AssignmentRow } from '../../lib/api'
import { Section } from '../../components/layout/Section'
import { PageHeader, Kpi } from '../../components/layout/PageHeader'
import { Badge } from '../../components/ui/badge'
import { Skeleton } from '../../components/ui/skeleton'
import { DataTable, type Col } from '../../components/ui/data-table'
import { Send } from 'lucide-react'

function appTypeShort(type: string) {
  return type
    .replace('#microsoft.graph.', '')
    .replace('App', '')
    .replace('win32Lob', 'Win32')
    .replace('officeSuite', 'M365')
    .replace('officeS', 'M365')
    .replace('microsoftStoreForBusiness', 'MS Store')
}

function intentBadge(intent: string) {
  if (intent === 'available')  return <Badge variant="signal">available</Badge>
  if (intent === 'required')   return <Badge variant="compliant">required</Badge>
  if (intent === 'uninstall')  return <Badge variant="noncompliant">uninstall</Badge>
  return <Badge variant="default">{intent}</Badge>
}

const COLUMNS: Col<AssignmentRow>[] = [
  {
    key: 'displayName', header: 'Application',
    accessor: a => a.displayName,
    render: a => <span className="font-medium text-slate-200">{a.displayName}</span>,
  },
  {
    key: 'publisher', header: 'Publisher',
    accessor: a => a.publisher,
    render: a => <span className="text-xs text-slate-400">{a.publisher}</span>,
  },
  {
    key: 'appType', header: 'Type',
    accessor: a => appTypeShort(a.appType),
    render: a => <Badge variant="signal">{appTypeShort(a.appType)}</Badge>,
    filter: 'enum',
  },
  {
    key: 'intent', header: 'Intent',
    accessor: a => a.intent,
    render: a => intentBadge(a.intent),
    filter: 'enum',
  },
  {
    key: 'target', header: 'Assigned to',
    accessor: a => a.target,
    render: a => <span className="text-xs font-mono text-slate-300">{a.target}</span>,
    filter: 'enum',
  },
]

export default function AppAssignments() {
  const [rows, setRows]       = useState<AssignmentRow[]>([])
  const [summary, setSummary] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.appAssignments()
      .then(r => { setRows(r.value); setSummary(r.summary) })
      .catch(console.error).finally(() => setLoading(false))
  }, [])

  const byIntent = summary.byIntent ?? {}

  return (
    <div className="page-enter space-y-10">
      <PageHeader
        eyebrow="applications / assignments"
        title="App assignments"
        subtitle="Every application and how it reaches the fleet — required, available for self-service, or set to uninstall — with its target."
        icon={Send}
      />

      <div className="stat-strip">
        <Kpi label="apps assigned" value={summary.totalApps ?? 0} tone="signal"
             hint={`${summary.totalAssignments ?? 0} assignments`} />
        <Kpi label="available" value={byIntent.available ?? 0} tone="signal"
             hint="self-service via Company Portal" />
        <Kpi label="required" value={byIntent.required ?? 0} tone="green" status="green"
             hint="pushed automatically" />
        <Kpi label="uninstall" value={byIntent.uninstall ?? 0}
             tone={byIntent.uninstall ? 'red' : 'green'} status={byIntent.uninstall ? 'amber' : 'green'}
             hint="being removed" />
      </div>

      <Section label="assignment grid" hint={`${rows.length} assignments · filter by intent or target`}>
        {loading ? <Skeleton className="h-56" /> : (
          <DataTable
            columns={COLUMNS}
            data={rows}
            rowKey={(a) => `${a.appId}-${a.intent}-${a.target}`}
            exportName="app-assignments"
            initialSort={{ key: 'displayName', dir: 'asc' }}
          />
        )}
      </Section>
    </div>
  )
}
