import { cn } from '../../lib/utils'

export function Progress({ value, className, color = 'signal' }: {
  value: number; className?: string; color?: 'signal' | 'green' | 'red' | 'amber' | 'cyan'
}) {
  const track: Record<string, string> = {
    signal: 'bg-signal',
    green:  'bg-green',
    red:    'bg-red',
    amber:  'bg-amber',
    cyan:   'bg-cyan',
  }
  return (
    <div className={cn('h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden', className)}>
      <div
        className={cn('h-full rounded-full transition-all duration-700', track[color] ?? track.signal)}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  )
}
