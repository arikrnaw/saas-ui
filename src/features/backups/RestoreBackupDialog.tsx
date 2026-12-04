import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ArchiveRestore, CheckCircle2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { backupsApi, clientsApi, clustersApi } from '@/services/api'
import { useI18n } from '@/i18n'
import { getErrorMessage } from '@/lib/axios'
import { GlassButton, GlassInput } from '@/components/glass/glass-surfaces'
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogHeader,
  GlassDialogTitle,
  GlassSelect,
  GlassSelectContent,
  GlassSelectItem,
  GlassSelectTrigger,
  GlassSelectValue,
} from '@/components/glass/glass-overlays'
import { GlassSkeleton } from '@/components/glass/glass-data-display'
import { Label } from '@/components/ui/primitives'
import { formatDate } from '@/lib/utils'
import type { TenantBackup } from '@/types/api'
import { formatNumber, restoreTargets } from './backup-utils'

export interface RestoreBackupDialogProps {
  backup: TenantBackup | null
  onOpenChange: (open: boolean) => void
}

export function RestoreBackupDialog({ backup, onOpenChange }: RestoreBackupDialogProps) {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const { tx } = useI18n()
  const open = Boolean(backup)
  const [targetClusterId, setTargetClusterId] = useState('')
  const [typed, setTyped] = useState('')

  // Cluster yang SEDANG dipakai client (bisa beda dengan server asal backup)
  const dbConfigQ = useQuery({
    queryKey: ['client-db-config', backup?.client_id],
    queryFn: () => clientsApi.dbConfig(backup!.client_id),
    enabled: open,
  })
  const clustersQ = useQuery({
    queryKey: ['clusters'],
    queryFn: () => clustersApi.list({}),
    enabled: open,
  })

  const currentClusterId = dbConfigQ.data?.cluster_id
  const currentClusterName = dbConfigQ.data?.cluster_name
  const targets = useMemo(
    () => restoreTargets(clustersQ.data?.data || [], currentClusterId),
    [clustersQ.data, currentClusterId],
  )

  useEffect(() => {
    if (!open) {
      setTargetClusterId('')
      setTyped('')
    }
  }, [open])

  useEffect(() => {
    if (open && !targetClusterId && targets.length > 0) setTargetClusterId(targets[0].id)
  }, [open, targetClusterId, targets])

  const restoreMut = useMutation({
    mutationFn: () =>
      backupsApi.restore(backup!.id, {
        target_cluster_id: targetClusterId,
        confirm_client_code: typed.trim(),
      }),
    onSuccess: (res) => {
      toast.success(
        tx(
          `Job restore ke ${res.target_cluster.name} masuk antrean`,
          `Restore job to ${res.target_cluster.name} queued`,
        ),
        {
          description: tx(
            'Aplikasi tetap di database lama sampai tes koneksi database baru lolos.',
            'The app stays on the old database until the new database passes the connection test.',
          ),
          action: {
            label: tx('Pantau Job', 'Watch Job'),
            onClick: () => navigate(`/provisioning-jobs?job=${res.job_id}`),
          },
        },
      )
      qc.invalidateQueries({ queryKey: ['backups'] })
      qc.invalidateQueries({ queryKey: ['backup', backup!.id] })
      qc.invalidateQueries({ queryKey: ['client-backups', backup!.client_id] })
      qc.invalidateQueries({ queryKey: ['client', backup!.client_id] })
      qc.invalidateQueries({ queryKey: ['client-jobs', backup!.client_id] })
      qc.invalidateQueries({ queryKey: ['provisioning-jobs'] })
      onOpenChange(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const loading = dbConfigQ.isLoading || clustersQ.isLoading
  const canSubmit =
    Boolean(targetClusterId) && typed.trim() === backup?.client_code && !restoreMut.isPending

  return (
    <GlassDialog open={open} onOpenChange={onOpenChange}>
      <GlassDialogContent className="max-w-lg">
        <GlassDialogHeader>
          <GlassDialogTitle>
            {tx('Restore Backup ke Cluster Lain', 'Restore Backup to Another Cluster')}
          </GlassDialogTitle>
          <GlassDialogDescription>
            <span className="font-mono">{backup?.file_name}</span>
          </GlassDialogDescription>
        </GlassDialogHeader>

        {backup && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (canSubmit) restoreMut.mutate()
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 text-xs">
              <div>
                <div className="text-[11px] text-[var(--muted-foreground)]">Client</div>
                <div className="font-mono font-semibold text-[var(--foreground)]">
                  {backup.client_code}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--muted-foreground)]">
                  {tx('Waktu backup', 'Backup time')}
                </div>
                <div className="text-[var(--foreground)] tabular-nums">
                  {formatDate(backup.created_at)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--muted-foreground)]">
                  {tx('Cluster saat ini', 'Current cluster')}
                </div>
                <div className="text-[var(--foreground)]">{currentClusterName || '—'}</div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--muted-foreground)]">
                  {tx('Isi backup', 'Backup content')}
                </div>
                <div className="text-[var(--foreground)] tabular-nums">
                  {formatNumber(backup.total_rows)} {tx('baris', 'rows')}
                </div>
              </div>
            </div>

            <div className="flex gap-2.5 rounded-xl border border-[var(--warning-border)] bg-[var(--warning-surface)] p-3 text-xs text-[var(--foreground)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" />
              <div>
                {tx(
                  `Data yang ditulis setelah ${formatDate(backup.created_at)} tidak ikut dipulihkan. Database lama tidak dihapus (CONNECT role app dicabut) dan tetap bisa dipakai sebagai cadangan.`,
                  `Data written after ${formatDate(backup.created_at)} is not restored. The old database is kept (app role CONNECT revoked) as a fallback.`,
                )}
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-[var(--muted-foreground)]">
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                <span>
                  {tx(
                    'Download dari Nextcloud (sha256 dicek) → restore ke cluster tujuan → jumlah baris dicocokkan → tes koneksi database baru (role app langsung & lewat pooler, hak DML semua tabel, role owner).',
                    'Download from Nextcloud (sha256 checked) → restore to the target cluster → row counts compared → new database connection test (app role direct & via pooler, DML on every table, owner role).',
                  )}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                <span>
                  {tx(
                    'Tes lolos → aplikasi berhenti sebentar (503 maintenance) lalu pindah ke database baru. Tes gagal → database baru dihapus, aplikasi tetap di database lama.',
                    'Test passes → the app pauses briefly (503 maintenance) and switches to the new database. Test fails → the new database is dropped and the app stays on the old one.',
                  )}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="restore-cluster">{tx('Cluster tujuan', 'Target cluster')}</Label>
              {loading ? (
                <GlassSkeleton className="h-9.5 w-full" />
              ) : targets.length === 0 ? (
                <div className="rounded-xl border border-[var(--destructive-border)] bg-[var(--destructive-surface)] p-3 text-xs text-[var(--destructive)]">
                  {tx(
                    'Tidak ada cluster lain yang aktif dan masih punya kapasitas. Daftarkan cluster baru di menu Cluster PG.',
                    'No other active cluster with free capacity. Register a new cluster under PG Clusters.',
                  )}
                </div>
              ) : (
                <GlassSelect value={targetClusterId} onValueChange={setTargetClusterId}>
                  <GlassSelectTrigger id="restore-cluster">
                    <GlassSelectValue placeholder={tx('Pilih cluster tujuan...', 'Select target cluster...')} />
                  </GlassSelectTrigger>
                  <GlassSelectContent>
                    {targets.map((c) => (
                      <GlassSelectItem key={c.id} value={c.id}>
                        {c.name} ({c.host}:{c.port}) — {c.tenant_count}/{c.max_tenants}
                      </GlassSelectItem>
                    ))}
                  </GlassSelectContent>
                </GlassSelect>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="restore-confirm" className="text-xs text-[var(--muted-foreground)]">
                {tx('Ketik', 'Type')}{' '}
                <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono font-semibold text-[var(--foreground)]">
                  {backup.client_code}
                </span>{' '}
                {tx('untuk konfirmasi', 'to confirm')}
              </Label>
              <GlassInput
                id="restore-confirm"
                autoComplete="off"
                value={typed}
                placeholder={backup.client_code}
                onChange={(e) => setTyped(e.target.value)}
              />
            </div>

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                {tx('Batal', 'Cancel')}
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={!canSubmit}>
                <ArchiveRestore className="h-4 w-4" />
                {restoreMut.isPending ? tx('Memproses...', 'Processing...') : tx('Mulai Restore', 'Start Restore')}
              </GlassButton>
            </GlassDialogFooter>
          </form>
        )}
      </GlassDialogContent>
    </GlassDialog>
  )
}
