import {
  Activity,
  Building2,
  Database,
  DatabaseBackup,
  GitBranch,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import type { TranslationKey } from '@/i18n'

export interface NavItem {
  label: string
  labelKey: TranslationKey
  path: string
  icon: LucideIcon
  description: string
  descriptionKey: TranslationKey
  superadminOnly?: boolean
}

export interface NavGroup {
  title: string
  titleKey: TranslationKey
  items: NavItem[]
}

export const NAVIGATION_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    titleKey: 'nav.group.overview',
    items: [
      {
        label: 'Dashboard',
        labelKey: 'nav.dashboard',
        path: '/',
        icon: LayoutDashboard,
        description: 'Ringkasan kesehatan sistem, tenant logistik, cluster, dan antrean provisioning',
        descriptionKey: 'nav.dashboard.saasDesc',
      },
    ],
  },
  {
    title: 'Control Plane',
    titleKey: 'nav.group.controlPlane',
    items: [
      {
        label: 'Clients & DBs',
        labelKey: 'nav.clients',
        path: '/clients',
        icon: Building2,
        description: 'Organisasi client, langganan, dan database tenant PostgreSQL',
        descriptionKey: 'nav.clients.saasDesc',
      },
      {
        label: 'PG Clusters',
        labelKey: 'nav.clusters',
        path: '/clusters',
        icon: Database,
        description: 'Server PostgreSQL cluster dan kapasitas tenant',
        descriptionKey: 'nav.clusters.desc',
      },
      {
        label: 'Plans',
        labelKey: 'nav.plans',
        path: '/plans',
        icon: Package,
        description: 'Paket langganan, limit user/shipment, dan feature flag',
        descriptionKey: 'nav.plans.saasDesc',
      },
    ],
  },
  {
    title: 'Operations',
    titleKey: 'nav.group.operations',
    items: [
      {
        label: 'Provisioning',
        labelKey: 'nav.provisioning',
        path: '/provisioning-jobs',
        icon: Activity,
        description: 'Monitor job provisioning, move tenant, dan maintenance secara live',
        descriptionKey: 'nav.provisioning.desc',
      },
      {
        label: 'Migrations',
        labelKey: 'nav.migrations',
        path: '/migrations',
        icon: GitBranch,
        description: 'Versi schema logistics-api dan rollout migrasi database',
        descriptionKey: 'nav.migrations.desc',
      },
      {
        label: 'Backups',
        labelKey: 'nav.backups',
        path: '/backups',
        icon: DatabaseBackup,
        description: 'Backup lengkap database tenant di Nextcloud dan restore ke cluster lain',
        descriptionKey: 'nav.backups.desc',
      },
    ],
  },
  {
    title: 'Administration',
    titleKey: 'nav.group.administration',
    items: [
      {
        label: 'Admin Users',
        labelKey: 'nav.adminUsers',
        path: '/admin-users',
        icon: ShieldCheck,
        description: 'Manajemen superadmin, operator, dan viewer control plane',
        descriptionKey: 'nav.adminUsers.desc',
        superadminOnly: true,
      },
      {
        label: 'Settings',
        labelKey: 'nav.settings',
        path: '/settings',
        icon: Settings,
        description: 'Profil admin dan pengaturan tampilan Vitra Liquid Glass',
        descriptionKey: 'nav.settings.desc',
      },
    ],
  },
]

export const ALL_NAV_ITEMS: NavItem[] = NAVIGATION_GROUPS.flatMap((group) => group.items)

export const ROUTE_BREADCRUMBS: Record<
  string,
  { groupKey: TranslationKey; labelKey: TranslationKey }
> = {
  '/': { groupKey: 'nav.group.overview', labelKey: 'nav.dashboard' },
  '/clients': { groupKey: 'nav.group.controlPlane', labelKey: 'nav.clients' },
  '/clusters': { groupKey: 'nav.group.controlPlane', labelKey: 'nav.clusters' },
  '/plans': { groupKey: 'nav.group.controlPlane', labelKey: 'nav.plans' },
  '/provisioning-jobs': { groupKey: 'nav.group.operations', labelKey: 'nav.provisioning' },
  '/migrations': { groupKey: 'nav.group.operations', labelKey: 'nav.migrations' },
  '/backups': { groupKey: 'nav.group.operations', labelKey: 'nav.backups' },
  '/admin-users': { groupKey: 'nav.group.administration', labelKey: 'nav.adminUsers' },
  '/settings': { groupKey: 'nav.group.administration', labelKey: 'nav.settings' },
}

export function resolveBreadcrumb(
  pathname: string,
): { groupKey: TranslationKey; labelKey: TranslationKey } {
  if (ROUTE_BREADCRUMBS[pathname]) return ROUTE_BREADCRUMBS[pathname]
  if (pathname.startsWith('/clients/')) {
    return { groupKey: 'nav.group.controlPlane', labelKey: 'nav.clientDetail' }
  }
  return { groupKey: 'nav.group.overview', labelKey: 'nav.dashboard' }
}
