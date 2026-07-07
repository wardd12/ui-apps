import { useEffect, useState } from 'react'
import { api, type AppRow } from '../../lib/api'
import { relativeDate } from '../../lib/utils'
import { Section } from '../../components/layout/Section'
import { PageHeader } from '../../components/layout/PageHeader'
import { Badge } from '../../components/ui/badge'
import { Skeleton } from '../../components/ui/skeleton'
import { DataTable, type Col } from '../../components/ui/data-table'
import { AppWindow } from 'lucide-react'

function appTypeShort(type: string) {
  return type
    .replace('#microsoft.graph.', '')
    .replace('App', '')
    .replace('win32Lob', 'Win32')
    .replace('officeS', 'M365')
    .replace('microsoftStoreForBusiness', 'MS Store')
}

const COLUMNS: Col<AppRow>[] = [
  {
    key: 'displayName', header: 'Name',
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
    key: 'isAssigned', header: 'Assigned',
    accessor: a => (a.isAssigned ? 'yes' : 'no'),
    render: a => <Badge variant={a.isAssigned ? 'compliant' : 'default'}>{a.isAssigned ? 'yes' : 'no'}</Badge>,
    filter: 'enum',
  },
  {
    key: 'publishingState', header: 'State',
    accessor: a => a.publishingState,
    render: a => <Badge variant={a.publishingState === 'published' ? 'compliant' : 'warning'}>{a.publishingState}</Badge>,
    filter: 'enum',
  },
  {
    key: 'lastModified', header: 'Modified',
    accessor: a => a.lastModifiedDateTime,
    render: a => <span className="text-xs font-mono text-slate-400">{relativeDate(a.lastModifiedDateTime)}</span>,
    filter: 'none',
  },
]

export default function AppInventory() {
  const [apps, setApps]       = useState<AppRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.appInventory().then(r => setApps(r.value)).catch(console.error).finally(() => setLoading(false))
  }, [])

  return (
    <div className="page-enter space-y-10">
      <PageHeader
        eyebrow="applications / inventory"
        title="App inventory"
        subtitle={`${apps.length} applications in the Intune catalogue — filter, sort, export.`}
        icon={AppWindow}
      />
      <Section label="catalogue" hint={`${apps.length} apps`}>
        {loading ? <Skeleton className="h-40" /> : (
          <DataTable
            columns={COLUMNS}
            data={apps}
            rowKey={a => a.id}
            exportName="app-inventory"
            initialSort={{ key: 'displayName', dir: 'asc' }}
          />
        )}
      </Section>
    </div>
  )
}
