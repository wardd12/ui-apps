import { useMemo, useState } from 'react'
import {
  ChevronUp, ChevronDown, ChevronsUpDown, Search, Download,
  ChevronLeft, ChevronRight, FilterX,
} from 'lucide-react'
import { cn } from '../../lib/utils'

/* ────────────────────────────────────────────────────────────────────────────
 * DataTable — the console's workhorse grid.
 *
 * Every column is sortable and filterable by default: text columns get a
 * contains-filter, enum columns get a distinct-values dropdown. A global
 * search sweeps all columns at once. The grid pages client-side (2 000 rows
 * never hit the DOM at once) and exports the *filtered, sorted* set — what
 * you see is what you download — as CSV or JSON.
 * ──────────────────────────────────────────────────────────────────────────── */

type Primitive = string | number | boolean | null | undefined

export type Col<T> = {
  key: string
  header: string
  /** Raw value used for sorting, filtering and export. */
  accessor: (row: T) => Primitive
  /** Optional custom cell. Falls back to the raw value in mono-friendly text. */
  render?: (row: T) => React.ReactNode
  /** 'text' (default) = contains-filter · 'enum' = distinct-value dropdown · 'none' */
  filter?: 'text' | 'enum' | 'none'
  sortable?: boolean
  align?: 'right'
  className?: string
}

const PAGE_SIZES = [25, 50, 100, 250]

function compare(a: Primitive, b: Primitive): number {
  if (a == null && b == null) return 0
  if (a == null) return 1            // nulls sink to the bottom
  if (b == null) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b)
  return String(a).localeCompare(String(b), undefined, { numeric: true })
}

function csvEscape(v: Primitive): string {
  const s = v == null ? '' : String(v)
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function download(filename: string, mime: string, body: string) {
  const url = URL.createObjectURL(new Blob([body], { type: mime }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  a.click()
  URL.revokeObjectURL(url)
}

export function DataTable<T>({ columns, data, rowKey, exportName = 'report', initialSort, defaultPageSize = 25 }: {
  columns: Col<T>[]
  data: T[]
  rowKey: (row: T) => string
  exportName?: string
  initialSort?: { key: string; dir: 'asc' | 'desc' }
  defaultPageSize?: number
}) {
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(initialSort ?? null)
  const [pageSize, setPageSize] = useState(defaultPageSize)
  const [page, setPage] = useState(0)

  // Distinct values per enum column, from the full dataset.
  const enumValues = useMemo(() => {
    const out: Record<string, string[]> = {}
    for (const c of columns) {
      if (c.filter !== 'enum') continue
      out[c.key] = [...new Set(data.map(r => String(c.accessor(r) ?? '')))].sort()
    }
    return out
  }, [columns, data])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const active = columns.filter(c => (filters[c.key] ?? '') !== '')
    return data.filter(row => {
      for (const c of active) {
        const want = filters[c.key].toLowerCase()
        const have = String(c.accessor(row) ?? '').toLowerCase()
        if (c.filter === 'enum' ? have !== want : !have.includes(want)) return false
      }
      if (!q) return true
      return columns.some(c => String(c.accessor(row) ?? '').toLowerCase().includes(q))
    })
  }, [data, columns, filters, query])

  const sorted = useMemo(() => {
    if (!sort) return filtered
    const col = columns.find(c => c.key === sort.key)
    if (!col) return filtered
    const dir = sort.dir === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => dir * compare(col.accessor(a), col.accessor(b)))
  }, [filtered, sort, columns])

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize))
  const safePage = Math.min(page, pageCount - 1)
  const rows = sorted.slice(safePage * pageSize, (safePage + 1) * pageSize)

  const hasFilters = query !== '' || Object.values(filters).some(v => v !== '')

  const cycleSort = (key: string) =>
    setSort(s => (s?.key !== key ? { key, dir: 'asc' }
      : s.dir === 'asc' ? { key, dir: 'desc' } : null))

  const setFilter = (key: string, v: string) => {
    setFilters(f => ({ ...f, [key]: v }))
    setPage(0)
  }

  const exportCsv = () => {
    const head = columns.map(c => csvEscape(c.header)).join(',')
    const body = sorted.map(r => columns.map(c => csvEscape(c.accessor(r))).join(',')).join('\n')
    download(`${exportName}-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv', `${head}\n${body}\n`)
  }
  const exportJson = () => {
    const body = sorted.map(r => Object.fromEntries(columns.map(c => [c.key, c.accessor(r)])))
    download(`${exportName}-${new Date().toISOString().slice(0, 10)}.json`, 'application/json', JSON.stringify(body, null, 2))
  }

  return (
    <div>
      {/* ── Toolbar ─────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-border">
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={e => { setQuery(e.target.value); setPage(0) }}
            placeholder="search all fields…"
            className="bg-surface border border-border rounded-md pl-7 pr-3 py-1.5 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-signal/50 w-56"
          />
        </div>
        {hasFilters && (
          <button
            onClick={() => { setQuery(''); setFilters({}); setPage(0) }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-mono text-signal-light border border-signal/30 bg-signal/5 hover:bg-signal/10"
          >
            <FilterX size={12} /> clear
          </button>
        )}
        <p className="font-mono text-[11px] text-slate-500 ml-1">
          {hasFilters
            ? <><span className="text-signal-light">{sorted.length}</span> of {data.length} rows</>
            : <>{data.length} rows</>}
        </p>
        <div className="ml-auto flex items-center gap-1.5">
          <button onClick={exportCsv} title="Export filtered rows as CSV"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-mono text-slate-300 border border-border hover:border-border-hi hover:text-slate-100">
            <Download size={12} /> csv
          </button>
          <button onClick={exportJson} title="Export filtered rows as JSON"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-mono text-slate-300 border border-border hover:border-border-hi hover:text-slate-100">
            <Download size={12} /> json
          </button>
        </div>
      </div>

      {/* ── Grid ────────────────────────────────────────────────── */}
      <div className="w-full overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border">
            <tr>
              {columns.map(c => {
                const sortable = c.sortable !== false
                const active = sort?.key === c.key
                return (
                  <th key={c.key} className={cn('px-4 pt-3 pb-1 text-left text-xs font-semibold uppercase tracking-wider text-slate-500', c.align === 'right' && 'text-right')}>
                    {sortable ? (
                      <button onClick={() => cycleSort(c.key)}
                        className={cn('inline-flex items-center gap-1 hover:text-slate-200 transition-colors uppercase tracking-wider', active && 'text-signal-light')}>
                        {c.header}
                        {active
                          ? (sort!.dir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />)
                          : <ChevronsUpDown size={12} className="opacity-40" />}
                      </button>
                    ) : c.header}
                  </th>
                )
              })}
            </tr>
            {/* Filter row — every field, always visible */}
            <tr>
              {columns.map(c => (
                <th key={c.key} className="px-4 pb-2.5 pt-1">
                  {c.filter === 'enum' ? (
                    <select
                      value={filters[c.key] ?? ''}
                      onChange={e => setFilter(c.key, e.target.value)}
                      className={cn('w-full bg-surface border rounded px-1.5 py-1 text-[11px] font-mono focus:outline-none focus:border-signal/50',
                        (filters[c.key] ?? '') !== '' ? 'border-signal/40 text-signal-light' : 'border-border text-slate-400')}
                    >
                      <option value="">all</option>
                      {(enumValues[c.key] ?? []).map(v => <option key={v} value={v}>{v || '—'}</option>)}
                    </select>
                  ) : c.filter !== 'none' ? (
                    <input
                      value={filters[c.key] ?? ''}
                      onChange={e => setFilter(c.key, e.target.value)}
                      placeholder="·"
                      className={cn('w-full bg-surface border rounded px-1.5 py-1 text-[11px] font-mono placeholder:text-slate-700 focus:outline-none focus:border-signal/50',
                        (filters[c.key] ?? '') !== '' ? 'border-signal/40 text-signal-light' : 'border-border text-slate-300')}
                    />
                  ) : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-6">
                  <span className="flex items-center gap-3 text-sm text-slate-500">
                    <span className="led led-off" /> 0 rows match —{' '}
                    <button onClick={() => { setQuery(''); setFilters({}); setPage(0) }} className="text-signal-light hover:underline">clear filters</button>
                  </span>
                </td>
              </tr>
            ) : rows.map(row => (
              <tr key={rowKey(row)}
                className="transition-[background-color,box-shadow] hover:bg-white/[0.02] hover:shadow-[inset_2px_0_0_0_rgba(246,178,61,0.55)]">
                {columns.map(c => (
                  <td key={c.key} className={cn('px-4 py-3 text-slate-300', c.align === 'right' && 'text-right', c.className)}>
                    {c.render ? c.render(row) : <span className="text-xs">{String(c.accessor(row) ?? '—')}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Pager ───────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-2.5 border-t border-border font-mono text-[11px] text-slate-500">
        <div className="flex items-center gap-2">
          <span>rows/page</span>
          <select
            value={pageSize}
            onChange={e => { setPageSize(Number(e.target.value)); setPage(0) }}
            className="bg-surface border border-border rounded px-1.5 py-1 text-[11px] font-mono text-slate-300 focus:outline-none focus:border-signal/50"
          >
            {PAGE_SIZES.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-3">
          <span>page <span className="text-slate-300">{safePage + 1}</span> / {pageCount}</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={safePage === 0}
              className="p-1 rounded border border-border disabled:opacity-30 hover:border-border-hi">
              <ChevronLeft size={13} />
            </button>
            <button onClick={() => setPage(p => Math.min(pageCount - 1, p + 1))} disabled={safePage >= pageCount - 1}
              className="p-1 rounded border border-border disabled:opacity-30 hover:border-border-hi">
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
