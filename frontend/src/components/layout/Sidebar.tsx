import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, ChevronRight, Boxes } from 'lucide-react'
import { cn } from '../../lib/utils'
import { SERVICES } from '../../services/registry'

/**
 * Shell navigation. The Dashboard is fixed; everything below is generated from
 * the service registry, so the sidebar grows automatically as microservices are
 * added — no edits here.
 */
export default function Sidebar() {
  const { pathname } = useLocation()
  const [manual, setManual] = useState<Record<string, boolean>>({})

  return (
    <aside className="fixed inset-y-0 left-0 w-64 flex flex-col bg-surface/85 backdrop-blur-xl border-r border-border z-40">
      {/* Wordmark */}
      <div className="flex items-center gap-3 px-5 py-[18px] border-b border-border">
        <div className="w-9 h-9 rounded-md bg-gradient-signal flex items-center justify-center shadow-glow flex-shrink-0">
          <Boxes size={18} className="text-bg" strokeWidth={2.6} />
        </div>
        <div className="min-w-0 leading-tight">
          <p className="font-display text-[15px] font-bold text-slate-50 truncate">Fleet Platform</p>
          <p className="text-[10px] text-slate-500 font-mono truncate">contoso · console</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <NavLink to="/" end className={({ isActive }) => cn('nav-item', isActive && 'active')}>
          <LayoutDashboard size={17} className="flex-shrink-0" />
          Dashboard
        </NavLink>

        {SERVICES.map(svc => {
          const inGroup = pathname === svc.home || pathname.startsWith(svc.home + '/')
          const isOpen = manual[svc.key] ?? inGroup
          return (
            <div key={svc.key} className="pt-2">
              <div className={cn('flex items-center rounded-md transition-colors',
                pathname === svc.home ? 'bg-signal/[0.08]' : 'hover:bg-white/[0.02]')}>
                <NavLink to={svc.home} className="flex flex-1 items-center gap-2 px-3 py-1.5 min-w-0">
                  <svc.icon size={13} className={cn('flex-shrink-0 transition-colors', inGroup ? 'text-signal/70' : 'text-slate-600')} />
                  <span className={cn('eyebrow whitespace-nowrap transition-colors', inGroup && 'text-signal-light/80')}>
                    {svc.label}
                  </span>
                </NavLink>
                <button
                  onClick={() => setManual(m => ({ ...m, [svc.key]: !(m[svc.key] ?? inGroup) }))}
                  aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${svc.label}`}
                  className="px-2.5 py-1.5"
                >
                  <ChevronRight size={13} className={cn('flex-shrink-0 text-slate-600 transition-transform duration-200', isOpen && 'rotate-90')} />
                </button>
              </div>
              {isOpen && (
                <div className="space-y-0.5 animate-fade-in">
                  {svc.children.map(({ to, icon: Icon, label }) => (
                    <NavLink key={to} to={to} className={({ isActive }) => cn('nav-sub', isActive && 'active')}>
                      <Icon size={14} className="flex-shrink-0 opacity-70" />
                      {label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-border space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="led led-green" />
          <span className="text-xs text-slate-500 font-mono">mock feed · connected</span>
        </div>
        <p className="font-mono text-[10px] text-slate-700">
          fleet-platform v1.0 · {SERVICES.length} service{SERVICES.length === 1 ? '' : 's'}
        </p>
      </div>
    </aside>
  )
}
