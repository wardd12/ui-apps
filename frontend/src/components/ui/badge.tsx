import { cn } from '../../lib/utils'

type Variant = 'compliant' | 'noncompliant' | 'error' | 'warning' | 'default' | 'signal' | 'blue'

/**
 * Status readout: a colored dot and quiet mono text. Deliberately not a pill —
 * a table full of bordered chips reads as chrome; a dot reads as state.
 */
const DOT: Record<Variant, string> = {
  compliant:    'bg-green',
  noncompliant: 'bg-red',
  error:        'bg-amber',
  warning:      'bg-amber',
  default:      'bg-slate-600',
  signal:       'bg-signal',
  blue:         'bg-cyan',
}

const TEXT: Record<Variant, string> = {
  compliant:    'text-green-light',
  noncompliant: 'text-red-light',
  error:        'text-amber-light',
  warning:      'text-amber-light',
  default:      'text-slate-400',
  signal:       'text-signal-light',
  blue:         'text-cyan-light',
}

export function Badge({ variant = 'default', className, children }: {
  variant?: Variant; className?: string; children: React.ReactNode
}) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-mono whitespace-nowrap', className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full flex-shrink-0', DOT[variant])} />
      <span className={TEXT[variant]}>{children}</span>
    </span>
  )
}
