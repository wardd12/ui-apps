/**
 * A page section: small-caps label on a hairline rule, content below.
 * No box, no background — structure comes from the rule, not a border.
 */
export function Section({ label, hint, children, className }: {
  label: React.ReactNode
  hint?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={className}>
      <div className="flex items-baseline justify-between gap-4 border-b border-border pb-2 mb-4">
        <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">{label}</h2>
        {hint && <span className="font-mono text-[11px] text-slate-600">{hint}</span>}
      </div>
      {children}
    </section>
  )
}
