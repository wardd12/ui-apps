import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Skeleton } from '../ui/skeleton'

const NUM: Record<string, string> = {
  signal: 'text-slate-50',
  green:  'text-slate-50',
  amber:  'text-amber-light',
  red:    'text-red-light',
  cyan:   'text-slate-50',
  slate:  'text-slate-100',
}

/**
 * A landing-page metric that opens its full report. The box is earned here:
 * the whole tile is a link, and interactive objects get borders.
 */
export function ReportTile({ to, label, value, hint, tone = 'signal', status, loading, delay = 0 }: {
  to: string
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  tone?: keyof typeof NUM
  status?: 'green' | 'amber' | 'red'
  loading?: boolean
  delay?: number
}) {
  const led = status ? `led-${status}` : tone === 'slate' ? 'led-off' : `led-${tone === 'cyan' || tone === 'green' ? 'signal' : tone}`
  return (
    <Link
      to={to}
      className="group card-hover block p-5 animate-slide-up focus-visible:border-signal/60"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center gap-2">
        <span className={cn('led', status ? `led-${status}` : led)} />
        <p className="eyebrow-plain">{label}</p>
      </div>
      {loading
        ? <Skeleton className="h-9 w-20 mt-3" />
        : <p className={cn('font-display text-[30px] font-bold tracking-tight tabular-nums leading-none mt-3', NUM[tone])}>{value}</p>}
      <div className="flex items-center justify-between mt-2.5">
        {hint ? <p className="text-[11px] font-mono text-slate-500 truncate">{hint}</p> : <span />}
        <span className="flex items-center gap-1 font-mono text-[11px] text-slate-600 transition-colors group-hover:text-signal-light flex-shrink-0">
          report <ArrowRight size={11} className="transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  )
}
