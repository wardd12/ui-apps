import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'

/**
 * Compact page header: breadcrumb eyebrow, title, subtitle — no banner, no
 * icon chip, no background. A single rule separates it from the page.
 */
export function PageHeader({ eyebrow, title, subtitle, icon: Icon, actions }: {
  eyebrow?: string
  title: string
  subtitle?: string
  icon?: LucideIcon
  actions?: React.ReactNode
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-border pb-5 mb-8">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="font-display text-[26px] font-bold text-slate-50 leading-tight mt-1">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-400 max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex-shrink-0">{actions}</div>}
    </header>
  )
}

type Tone = 'signal' | 'green' | 'amber' | 'red' | 'cyan' | 'slate'

const NUM: Record<Tone, string> = {
  signal: 'text-slate-50',
  green:  'text-slate-50',
  amber:  'text-amber-light',
  red:    'text-red-light',
  cyan:   'text-slate-50',
  slate:  'text-slate-100',
}

/**
 * One instrument in a stat strip. Render inside `<div className="stat-strip">`
 * — a single hairline-ruled row, not a grid of boxes.
 */
export function Kpi({ label, value, icon: Icon, tone = 'signal', status, hint, delay = 0 }: {
  label: string
  value: React.ReactNode
  icon?: LucideIcon
  tone?: Tone
  status?: 'green' | 'amber' | 'red'
  hint?: React.ReactNode
  delay?: number
}) {
  const led = status ? `led-${status}` : tone === 'slate' ? 'led-off' : `led-${tone === 'cyan' ? 'signal' : tone}`
  return (
    <div className="flex-1 min-w-[10rem] px-5 py-4 first:pl-1 animate-fade-in" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center gap-2">
        <span className={cn('led', led)} />
        <p className="eyebrow-plain">{label}</p>
        {Icon && <Icon size={12} className="text-slate-600 ml-auto" />}
      </div>
      <p className={cn('font-display text-[28px] font-bold tracking-tight tabular-nums leading-none mt-2.5', NUM[tone])}>{value}</p>
      {hint && <p className="mt-1.5 text-[11px] font-mono text-slate-500">{hint}</p>}
    </div>
  )
}
