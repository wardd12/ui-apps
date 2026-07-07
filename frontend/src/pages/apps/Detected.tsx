import { useEffect, useState } from 'react'
import { api, type DetectedApp } from '../../lib/api'
import { fmt } from '../../lib/utils'
import { Section } from '../../components/layout/Section'
import { PageHeader } from '../../components/layout/PageHeader'
import { Skeleton } from '../../components/ui/skeleton'
import { DataTable, type Col } from '../../components/ui/data-table'
import { ScanLine } from 'lucide-react'

const COLUMNS: Col<DetectedApp>[] = [
  {
    key: 'displayName', header: 'Application',
    accessor: a => a.displayName,
    render: a => <span className="font-medium text-slate-200">{a.displayName}</span>,
  },
  {
    key: 'version', header: 'Version',
    accessor: a => a.version,
    render: a => <span className="text-xs font-mono text-slate-400">{a.version}</span>,
  },
  {
    key: 'publisher', header: 'Publisher',
    accessor: a => a.publisher,
    render: a => <span className="text-xs text-slate-400">{a.publisher}</span>,
    filter: 'enum',
  },
  {
    key: 'deviceCount', header: 'Devices',
    accessor: a => a.deviceCount,
    render: a => <span className="font-mono tabular-nums text-xs text-slate-300">{fmt(a.deviceCount)}</span>,
    filter: 'none',
    align: 'right',
  },
]

export default function AppDetected() {
  const [apps, setApps]       = useState<DetectedApp[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.detectedApps().then(r => setApps(r.value)).catch(console.error).finally(() => setLoading(false))
  }, [])

  return (
    <div className="page-enter space-y-10">
      <PageHeader
        eyebrow="applications / detected"
        title="Detected software"
        subtitle="Every application discovered on managed devices, whether or not Intune deployed it — the shadow-IT view."
        icon={ScanLine}
      />
      <Section label="discovered titles" hint={`${apps.length} distinct apps`}>
        {loading ? <Skeleton className="h-48" /> : (
          <DataTable
            columns={COLUMNS}
            data={apps}
            rowKey={a => a.id}
            exportName="detected-software"
            initialSort={{ key: 'deviceCount', dir: 'desc' }}
          />
        )}
      </Section>
    </div>
  )
}
