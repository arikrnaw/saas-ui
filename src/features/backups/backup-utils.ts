import type { BackupStatus, DbCluster } from '@/types/api'

/** Status backup yang masih dikerjakan worker (perlu polling) */
export const BUSY_BACKUP_STATUSES: BackupStatus[] = ['pending', 'running']
/** Status job yang masih berjalan */
export const ACTIVE_JOB_STATUSES = ['queued', 'running', 'rolling_back']

/** Client yang boleh di-backup / di-restore (database sedang dipakai) */
export const BACKUP_CLIENT_STATUSES = ['active', 'suspended']

export const isBusyBackup = (status?: string | null) =>
  Boolean(status && (BUSY_BACKUP_STATUSES as string[]).includes(status))

export function formatBytes(bytes?: number | null): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes)) return '—'
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let i = 0
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024
    i += 1
  }
  return `${value.toFixed(value >= 100 ? 0 : 1)} ${units[i]}`
}

export function formatNumber(value?: number | null): string {
  if (value === null || value === undefined) return '—'
  return new Intl.NumberFormat('id-ID').format(value)
}

/** Cluster yang bisa menjadi tujuan restore: aktif, ada kapasitas, bukan cluster client saat ini */
export function restoreTargets(clusters: DbCluster[], currentClusterId?: string | null) {
  return clusters.filter(
    (c) => c.id !== currentClusterId && c.status === 'active' && c.tenant_count < c.max_tenants,
  )
}
