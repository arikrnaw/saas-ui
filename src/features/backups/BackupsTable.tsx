import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { DatabaseBackup } from 'lucide-react'
import { useI18n } from '@/i18n'
import { StatusBadge } from '@/components/shared/status-badge'
import { GlassButton, GlassPanel } from '@/components/glass/glass-surfaces'
import { GlassEmptyState, GlassSkeleton } from '@/components/glass/glass-data-display'
import { formatDate } from '@/lib/utils'
import type { TenantBackup } from '@/types/api'
import { formatBytes, formatNumber } from './backup-utils'

export interface BackupsTableProps {
  rows: TenantBackup[]
  loading?: boolean
  /** Tampilkan kolom client (halaman Backups global) */
  showClient?: boolean
  onSelect: (backup: TenantBackup) => void
  emptyAction?: ReactNode
  header?: ReactNode
  footer?: ReactNode
}

export function BackupsTable({
  rows,
  loading = false,
  showClient = false,
  onSelect,
  emptyAction,
  header,
  footer,
}: BackupsTableProps) {
  const { tx } = useI18n()
  const colSpan = showClient ? 7 : 6

  return (
    <GlassPanel className="overflow-hidden">
      {header}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--muted-foreground)]">
              <th className="px-5 py-3.5">{tx('File Backup', 'Backup File')}</th>
              {showClient && <th className="px-4 py-3.5">Client</th>}
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">{tx('Ukuran / Baris', 'Size / Rows')}</th>
              <th className="px-4 py-3.5">{tx('Server Asal', 'Source Server')}</th>
              <th className="px-4 py-3.5">{tx('Dibuat', 'Created')}</th>
              <th className="px-5 py-3.5 text-right">{tx('Aksi', 'Actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {loading && (
              <tr>
                <td colSpan={colSpan} className="p-5">
                  <div className="space-y-2.5">
                    <GlassSkeleton className="h-12 w-full" />
                    <GlassSkeleton className="h-12 w-full" />
                  </div>
                </td>
              </tr>
            )}

            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={colSpan} className="p-6">
                  <GlassEmptyState
                    title={tx('Belum ada backup', 'No backups yet')}
                    description={tx(
                      'Backup lengkap database tenant (schema + data) disimpan di Nextcloud dan bisa dipulihkan ke cluster lain.',
                      'Full tenant database backups (schema + data) are stored in Nextcloud and can be restored to another cluster.',
                    )}
                    icon={<DatabaseBackup className="h-5 w-5" />}
                    action={emptyAction}
                  />
                </td>
              </tr>
            )}

            {!loading &&
              rows.map((b) => (
                <tr key={b.id} className="transition-colors hover:bg-[var(--surface-hover)]">
                  <td className="density-cell max-w-[320px] px-5 py-3">
                    <div className="truncate font-mono text-xs font-semibold text-[var(--foreground)]">
                      {b.file_name}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[var(--muted-foreground)]">
                      {b.note || (b.schema_version ? `schema ${b.schema_version}` : b.db_name)}
                    </div>
                  </td>
                  {showClient && (
                    <td className="density-cell px-4 py-3">
                      <Link
                        to={`/clients/${b.client_id}`}
                        className="font-mono text-xs font-semibold text-[var(--primary)] hover:underline"
                      >
                        {b.client_code}
                      </Link>
                      <div className="text-[11px] text-[var(--muted-foreground)]">{b.client_name}</div>
                    </td>
                  )}
                  <td className="density-cell px-4 py-3">
                    <StatusBadge status={b.status} />
                    {b.last_restored_at && (
                      <div className="mt-1 text-[10px] text-[var(--muted-foreground)]">
                        {tx('di-restore', 'restored')} {formatDate(b.last_restored_at)}
                      </div>
                    )}
                  </td>
                  <td className="density-cell px-4 py-3 text-xs tabular-nums text-[var(--muted-foreground)]">
                    <div className="text-[var(--foreground)]">{formatBytes(b.size_bytes)}</div>
                    <div>
                      {formatNumber(b.total_rows)} {tx('baris', 'rows')}
                    </div>
                  </td>
                  <td className="density-cell px-4 py-3 text-xs text-[var(--muted-foreground)]">
                    <div className="text-[var(--foreground)]">{b.cluster_name || '—'}</div>
                    <div className="font-mono text-[11px]">{b.cluster_host || ''}</div>
                  </td>
                  <td className="density-cell px-4 py-3 text-xs tabular-nums text-[var(--muted-foreground)]">
                    {formatDate(b.created_at)}
                  </td>
                  <td className="density-cell px-5 py-3 text-right">
                    <GlassButton size="sm" variant="glass" onClick={() => onSelect(b)}>
                      {tx('Detail', 'Details')}
                    </GlassButton>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      {footer}
    </GlassPanel>
  )
}
