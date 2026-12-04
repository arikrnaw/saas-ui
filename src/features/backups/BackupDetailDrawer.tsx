import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArchiveRestore, ExternalLink, History, Table2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { backupsApi, clustersApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { useI18n } from '@/i18n'
import { getErrorMessage } from '@/lib/axios'
import { StatusBadge } from '@/components/shared/status-badge'
import { GlassButton } from '@/components/glass/glass-surfaces'
import {
  GlassDrawer,
  GlassDrawerBody,
  GlassDrawerContent,
  GlassDrawerDescription,
  GlassDrawerFooter,
  GlassDrawerHeader,
  GlassDrawerTitle,
} from '@/components/glass/glass-drawer'
import { GlassSkeleton } from '@/components/glass/glass-data-display'
import { GlassConfirmDialog } from '@/components/glass/glass-confirm-dialog'
import { GlassCopyField } from '@/components/glass/glass-advanced-inputs'
import { formatDate } from '@/lib/utils'
import type { TenantBackup } from '@/types/api'
import { ACTIVE_JOB_STATUSES, formatBytes, formatNumber, isBusyBackup } from './backup-utils'
import { RestoreBackupDialog } from './RestoreBackupDialog'

export interface BackupDetailDrawerProps {
  backupId: string | null
  onClose: () => void
}

function Field({ label, children, mono = false }: { label: string; children: ReactNode; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] text-[var(--muted-foreground)]">{label}</div>
      <div className={`mt-0.5 truncate text-[var(--foreground)] ${mono ? 'font-mono' : ''}`}>{children}</div>
    </div>
  )
}

export function BackupDetailDrawer({ backupId, onClose }: BackupDetailDrawerProps) {
  const qc = useQueryClient()
  const { tx } = useI18n()
  const isSuperadmin = useAuthStore((s) => s.user?.role === 'superadmin')
  const [restoreTarget, setRestoreTarget] = useState<TenantBackup | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const detailQ = useQuery({
    queryKey: ['backup', backupId],
    queryFn: () => backupsApi.detail(backupId!),
    enabled: Boolean(backupId),
    // Polling selama backup dibuat atau ada restore yang berjalan
    refetchInterval: (q) => {
      const d = q.state.data
      if (!d) return false
      const restoring = d.restores?.some((r) => ACTIVE_JOB_STATUSES.includes(r.status))
      return isBusyBackup(d.status) || restoring ? 3000 : false
    },
  })
  const clustersQ = useQuery({
    queryKey: ['clusters'],
    queryFn: () => clustersApi.list({}),
    enabled: Boolean(backupId),
  })
  const clusterName = useMemo(() => {
    const map = new Map((clustersQ.data?.data || []).map((c) => [c.id, c.name]))
    return (id?: string | null) => (id ? map.get(id) || id.slice(0, 8) : '—')
  }, [clustersQ.data])

  const deleteMut = useMutation({
    mutationFn: () => backupsApi.remove(backupId!),
    onSuccess: () => {
      toast.success(tx('Backup dihapus (file di Nextcloud ikut dihapus)', 'Backup deleted (Nextcloud file removed)'))
      qc.invalidateQueries({ queryKey: ['backups'] })
      if (detailQ.data) qc.invalidateQueries({ queryKey: ['client-backups', detailQ.data.client_id] })
      setDeleteOpen(false)
      onClose()
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const b = detailQ.data
  const tableCounts = useMemo(
    () => Object.entries(b?.table_counts || {}).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])),
    [b?.table_counts],
  )
  const restoreRunning = b?.restores?.some((r) => ACTIVE_JOB_STATUSES.includes(r.status))
  const canRestore = isSuperadmin && b?.status === 'ready' && !restoreRunning
  const canDelete = isSuperadmin && b && !isBusyBackup(b.status) && !restoreRunning

  return (
    <>
      <GlassDrawer
        open={Boolean(backupId)}
        onOpenChange={(v) => {
          if (!v) onClose()
        }}
      >
        <GlassDrawerContent size="xl">
          <GlassDrawerHeader>
            <GlassDrawerTitle className="truncate font-mono text-base">
              {b?.file_name || tx('Detail Backup', 'Backup Detail')}
            </GlassDrawerTitle>
            <GlassDrawerDescription>
              {tx(
                'Backup lengkap database tenant (pg_dump schema + data) yang disimpan di Nextcloud.',
                'Full tenant database backup (pg_dump schema + data) stored in Nextcloud.',
              )}
            </GlassDrawerDescription>
          </GlassDrawerHeader>

          <GlassDrawerBody className="space-y-5">
            {detailQ.isLoading && <GlassSkeleton className="h-52 w-full" />}

            {b && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={b.status} />
                    {restoreRunning && (
                      <StatusBadge status="running" label={tx('restore berjalan', 'restore running')} />
                    )}
                  </div>
                  {b.job_id && (
                    <GlassButton size="sm" variant="glass" asChild>
                      <Link to={`/provisioning-jobs?job=${b.job_id}`}>
                        <ExternalLink className="h-3.5 w-3.5" /> {tx('Job Backup', 'Backup Job')}
                      </Link>
                    </GlassButton>
                  )}
                </div>

                {isBusyBackup(b.status) && (
                  <div className="rounded-xl border border-[var(--info-border)] bg-[var(--info-surface)] p-3 text-xs text-[var(--foreground)]">
                    {tx(
                      'Worker sedang membuat dump dan meng-upload ke Nextcloud. Halaman ini diperbarui otomatis.',
                      'The worker is creating the dump and uploading it to Nextcloud. This view refreshes automatically.',
                    )}
                  </div>
                )}

                {b.error_message && (
                  <div className="rounded-xl border border-[var(--destructive-border)] bg-[var(--destructive-surface)] p-3 font-mono text-xs text-[var(--destructive)]">
                    {b.error_message}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 text-xs sm:grid-cols-3">
                  <Field label="Client">
                    <Link to={`/clients/${b.client_id}`} className="font-mono font-semibold text-[var(--primary)] hover:underline">
                      {b.client_code}
                    </Link>{' '}
                    <span className="text-[var(--muted-foreground)]">{b.client_name}</span>
                  </Field>
                  <Field label="Database" mono>{b.db_name}</Field>
                  <Field label={tx('Server asal', 'Source server')}>
                    {b.cluster_name || '—'} <span className="font-mono text-[var(--muted-foreground)]">{b.cluster_host}</span>
                  </Field>
                  <Field label={tx('Ukuran', 'Size')}>{formatBytes(b.size_bytes)}</Field>
                  <Field label={tx('Total baris', 'Total rows')}>{formatNumber(b.total_rows)}</Field>
                  <Field label="Schema version" mono>{b.schema_version || '—'}</Field>
                  <Field label="PostgreSQL">{b.server_version || '—'}</Field>
                  <Field label="pg_dump" mono>{b.pg_dump_version?.replace('pg_dump (PostgreSQL) ', '') || '—'}</Field>
                  <Field label={tx('Dibuat', 'Created')}>{formatDate(b.created_at)}</Field>
                  <Field label={tx('Selesai', 'Finished')}>{formatDate(b.finished_at)}</Field>
                  <Field label={tx('Terakhir di-restore', 'Last restored')}>{formatDate(b.last_restored_at)}</Field>
                  <Field label={tx('Catatan', 'Note')}>{b.note || '—'}</Field>
                </div>

                {b.remote_path && (
                  <div className="space-y-2">
                    <GlassCopyField label={tx('Lokasi di Nextcloud', 'Nextcloud location')} value={b.remote_path} />
                    {b.sha256 && <GlassCopyField label="sha256" value={b.sha256} />}
                  </div>
                )}

                {tableCounts.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-[var(--foreground)]">
                      <Table2 className="h-4 w-4 text-[var(--primary)]" />
                      {tx('Jumlah baris per tabel', 'Rows per table')} ({tableCounts.length})
                    </h3>
                    <p className="text-[11px] text-[var(--muted-foreground)]">
                      {tx(
                        'Dihitung dari snapshot yang sama dengan pg_dump; restore wajib menghasilkan angka yang sama persis.',
                        'Counted from the same snapshot as pg_dump; a restore must produce exactly the same numbers.',
                      )}
                    </p>
                    <div className="max-h-64 overflow-y-auto rounded-xl border border-[var(--border-subtle)]">
                      <table className="w-full text-left text-xs">
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                          {tableCounts.map(([table, rows]) => (
                            <tr key={table}>
                              <td className="px-3.5 py-1.5 font-mono text-[var(--foreground)]">{table}</td>
                              <td className="px-3.5 py-1.5 text-right tabular-nums text-[var(--muted-foreground)]">
                                {formatNumber(rows)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-[var(--foreground)]">
                    <History className="h-4 w-4 text-[var(--primary)]" />
                    {tx('Riwayat restore', 'Restore history')} ({b.restores.length})
                  </h3>
                  {b.restores.length === 0 ? (
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {tx('Backup ini belum pernah dipulihkan.', 'This backup has never been restored.')}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {b.restores.map((r) => (
                        <div
                          key={r.job_id}
                          className="space-y-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-[var(--foreground)]">
                              {clusterName(r.source_cluster_id)} → <strong>{clusterName(r.target_cluster_id)}</strong>
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={r.status} />
                              <GlassButton size="sm" variant="ghost" asChild>
                                <Link to={`/provisioning-jobs?job=${r.job_id}`}>{tx('Langkah', 'Steps')}</Link>
                              </GlassButton>
                            </div>
                          </div>
                          <div className="text-[var(--muted-foreground)] tabular-nums">
                            {formatDate(r.queued_at)}
                            {r.finished_at ? ` → ${formatDate(r.finished_at)}` : ''}
                          </div>
                          {r.error_message && (
                            <div className="font-mono text-[var(--destructive)]">
                              {r.failed_step ? `${r.failed_step}: ` : ''}
                              {r.error_message}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </GlassDrawerBody>

          <GlassDrawerFooter>
            <GlassButton variant="glass" onClick={onClose}>
              {tx('Tutup', 'Close')}
            </GlassButton>
            {canDelete && (
              <GlassButton variant="destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-4 w-4" /> {tx('Hapus Backup', 'Delete Backup')}
              </GlassButton>
            )}
            {isSuperadmin && b && (
              <GlassButton variant="primary" disabled={!canRestore} onClick={() => setRestoreTarget(b)}>
                <ArchiveRestore className="h-4 w-4" /> {tx('Restore ke Cluster Lain', 'Restore to Another Cluster')}
              </GlassButton>
            )}
          </GlassDrawerFooter>
        </GlassDrawerContent>
      </GlassDrawer>

      <RestoreBackupDialog backup={restoreTarget} onOpenChange={(v) => !v && setRestoreTarget(null)} />

      <GlassConfirmDialog
        open={deleteOpen}
        onOpenChange={(v) => {
          if (!v && !deleteMut.isPending) setDeleteOpen(false)
        }}
        variant="destructive"
        title={tx('Hapus backup ini?', 'Delete this backup?')}
        description={tx(
          `File ${b?.file_name || ''} di Nextcloud akan dihapus permanen dan backup tidak bisa dipakai restore lagi.`,
          `The file ${b?.file_name || ''} in Nextcloud will be permanently deleted and can no longer be restored.`,
        )}
        requireConfirmText={b?.client_code}
        confirmLabel={tx('Hapus Backup', 'Delete Backup')}
        loading={deleteMut.isPending}
        onConfirm={() => deleteMut.mutate()}
      />
    </>
  )
}
