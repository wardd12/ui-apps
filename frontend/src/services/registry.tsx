import {
  AppWindow, PackageCheck, ScanLine, AlertOctagon, Send,
  type LucideIcon,
} from 'lucide-react'

/**
 * Frontend service registry — the UI mirror of the gateway's services.yaml.
 *
 * Each entry is one microservice's navigation tree. The sidebar renders this
 * array, so adding a service's UI is: (1) add its pages, (2) add its routes in
 * App.tsx, (3) add one object here. Nothing else in the shell changes.
 */
export type NavLeaf = { to: string; icon: LucideIcon; label: string }
export type ServiceNav = {
  key: string
  label: string
  home: string
  icon: LucideIcon
  children: NavLeaf[]
}

export const SERVICES: ServiceNav[] = [
  {
    key: 'applications',
    label: 'Applications',
    home: '/apps',
    icon: AppWindow,
    children: [
      { to: '/apps/inventory',   icon: AppWindow,    label: 'App Inventory' },
      { to: '/apps/assignments', icon: Send,         label: 'Assignments'   },
      { to: '/apps/deployments', icon: PackageCheck, label: 'Deployments'   },
      { to: '/apps/detected',    icon: ScanLine,     label: 'Detected'      },
      { to: '/apps/reliability', icon: AlertOctagon, label: 'Reliability'   },
    ],
  },
  // Attach another microservice's UI by adding its nav here, e.g.:
  // { key: 'devices', label: 'Devices', home: '/devices', icon: Monitor, children: [...] },
]
