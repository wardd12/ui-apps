import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { fmt } from '../lib/utils'
import { Skeleton } from '../components/ui/skeleton'
import { ArrowRight, AppWindow } from 'lucide-react'
import { SERVICES } from '../services/registry'

/** Platform landing: a status ribbon of application vitals, then a card per
 *  registered service so the shell scales with the registry. */
export default function Dashboard() {
  const [apps, setApps]         = useState(0)
  const [available, setAvail]   = useState(0)
  const [failed, setFailed]     = useState(0)
  const [crashes, setCrashes]   = useState(0)
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    Promise.all([api.appInventory(), api.appAssignments(), api.requiredDeployments(), api.appReliability()])
      .then(([inv, asg, dep, rel]) => {
        setApps(inv.value.length)
        setAvail((asg.summary as any)?.byIntent?.available ?? 0)
        setFailed(dep.value.reduce((a: number, r: any) => a + r.failed, 0))
        setCrashes((rel.summary as any)?.totalCrashes ?? 0)
      })
      .catch(console.error).finally(() => setLoading(false))
  }, [])

  const vitals: [string, string, 'green' | 'amber' | 'red' | 'signal'][] = [
    ['managed apps', fmt(apps), 'signal'],
    ['available to users', fmt(available), 'signal'],
    ['install failures', fmt(failed), failed ? 'red' : 'green'],
    ['app crashes · 30d', fmt(crashes), crashes ? 'amber' : 'green'],
  ]

  return (
    <div className="page-enter space-y-10">
      {/* Status ribbon */}
      <div className="relative overflow-hidden rounded-lg border border-border bg-card">
        <div className="pointer-events-none absolute inset-0 bg-hero-scan opacity-40" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-signal opacity-40" />
        <div className="ribbon-sweep" />
        <div className="relative px-7 pt-5">
          <p className="eyebrow">platform / overview</p>
          <h1 className="font-display text-2xl font-bold text-slate-50 mt-0.5">Fleet Platform</h1>
        </div>
        {loading ? (
          <div className="px-7 py-6"><Skeleton className="h-16" /></div>
        ) : (
          <div className="relative flex flex-wrap divide-x divide-border mt-3">
            {vitals.map(([label, value, tone]) => (
              <div key={label} className="flex-1 min-w-[10rem] px-6 py-5 first:pl-7">
                <div className="flex items-center gap-2 mb-2.5">
                  <span className={`led led-${tone}`} />
                  <span className="eyebrow-plain">{label}</span>
                </div>
                <p className="font-display text-[34px] font-bold leading-none text-slate-50 tabular-nums">{value}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Registered services */}
      <section>
        <div className="flex items-baseline justify-between gap-4 border-b border-border pb-2 mb-4">
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">registered services</h2>
          <span className="font-mono text-[11px] text-slate-600">{SERVICES.length} online</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {SERVICES.map(svc => (
            <Link key={svc.key} to={svc.home} className="group card-hover block p-5">
              <div className="flex items-center gap-3">
                <div className="icon-chip h-9 w-9 bg-signal/10 text-signal"><svc.icon size={17} /></div>
                <div>
                  <p className="font-display font-bold text-slate-100">{svc.label}</p>
                  <p className="text-[11px] font-mono text-slate-500">{svc.children.length} reports</p>
                </div>
                <ArrowRight size={15} className="ml-auto text-slate-600 transition-colors group-hover:text-signal-light" />
              </div>
            </Link>
          ))}
          {/* Placeholder that documents how the grid grows */}
          <div className="rounded-lg border border-dashed border-border p-5 flex items-center gap-3 opacity-60">
            <div className="icon-chip h-9 w-9 bg-elevated text-slate-500"><AppWindow size={17} /></div>
            <p className="text-[11px] font-mono text-slate-500 leading-relaxed">
              add a microservice →<br />register in <span className="text-slate-300">services/registry.tsx</span>
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
