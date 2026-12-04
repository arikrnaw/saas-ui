import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { GitBranch, Play, RotateCcw, Server } from 'lucide-react'
import { toast } from 'sonner'
import { migrationsApi } from '@/services/api'
import { useI18n } from '@/i18n'
import { getErrorMessage } from '@/lib/axios'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import {
  GlassButton,
  GlassCard,
  GlassInput,
  GlassPanel,
} from '@/components/glass/glass-surfaces'
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogHeader,
  GlassDialogTitle,
} from '@/components/glass/glass-overlays'
import { GlassBadge, GlassEmptyState, GlassSkeleton } from '@/components/glass/glass-data-display'
import { Label } from '@/components/ui/primitives'
import { formatDate } from '@/lib/utils'

export function MigrationsPage() {
  const qc = useQueryClient()
  const { tx } = useI18n()
  const [open, setOpen] = useState(false)
  const [target, setTarget] = useState('latest')

  const statusQ = useQuery({
    queryKey: ['migrations-status'],
    queryFn: () => migrationsApi.status(),
  })
  const rolloutsQ = useQuery({
    queryKey: ['migrations-rollouts'],
    queryFn: () => migrationsApi.rollouts(),
  })

  const status = statusQ.data
  const rollouts = rolloutsQ.data?.data || []
  const latestVersion =
    status?.logistics_api?.latest_version ||
    status?.logistics_api?.latest ||
    status?.logistics_api?.schema_version

  const rolloutMut = useMutation({
    mutationFn: () =>
      migrationsApi.rollout({
        target: target.trim() || 'latest',
      }),
    onSuccess: () => {
      toast.success('Rollout migrasi dimulai untuk seluruh tenant aktif')
      qc.invalidateQueries({ queryKey: ['migrations-rollouts'] })
      qc.invalidateQueries({ queryKey: ['migrations-status'] })
      setOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const retryMut = useMutation({
    mutationFn: (id: string) => migrationsApi.retryFailed(id),
    onSuccess: () => {
      toast.success('Retry tenant yang gagal dimulai')
      qc.invalidateQueries({ queryKey: ['migrations-rollouts'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  return (
    <div className="space-y-6">
      <PageHeader
        meta={tx('Siklus Schema Database', 'Database Schema Lifecycle')}
        title={tx('Migrasi Schema & Rollout', 'Schema Migrations & Rollouts')}
        description={tx(
          'Pantau versi migrasi terbaru di logistics-api dan jalankan rollout migrasi ke semua tenant aktif.',
          'Monitor latest logistics-api migration versions and roll out schema migrations across all active tenants.',
        )}
        actions={
          <GlassButton variant="primary" onClick={() => setOpen(true)}>
            <Play className="h-4 w-4" /> {tx('Jalankan Rollout', 'Start Rollout')}
          </GlassButton>
        }
      />

      {statusQ.isLoading ? (
        <GlassSkeleton className="h-36 w-full rounded-[24px]" />
      ) : (
        <GlassCard padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="glass-medallion flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--primary)]">
                <Server className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-[var(--foreground)]">
                  logistics-api Schema Status
                </h2>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Distribusi versi schema pada seluruh tenant aktif &amp; suspended
                </p>
              </div>
            </div>
            <GlassBadge
              tone={latestVersion ? 'info' : 'warning'}
              showIcon={false}
              className="font-mono"
            >
              latest: {latestVersion || 'unreachable'}
            </GlassBadge>
          </div>

          <div className="space-y-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 text-xs text-[var(--muted-foreground)]">
            {(status?.tenants_by_schema_version || []).length === 0 ? (
              <div>Belum ada tenant aktif.</div>
            ) : (
              (status?.tenants_by_schema_version || []).map((v) => (
                <div
                  key={String(v.schema_version)}
                  className="flex items-center justify-between gap-2 py-1"
                >
                  <span className="font-mono text-[var(--foreground)]">
                    {v.schema_version || 'unversioned'}
                  </span>
                  <strong className="font-semibold text-[var(--foreground)] tabular-nums">
                    {v.tenants} DB
                  </strong>
                </div>
              ))
            )}
          </div>
        </GlassCard>
      )}

      <GlassPanel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--muted-foreground)]">
                <th className="px-5 py-3.5">Target Version</th>
                <th className="px-4 py-3.5">Progress</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Waktu Mulai</th>
                <th className="px-4 py-3.5">Selesai</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {rolloutsQ.isLoading && (
                <tr>
                  <td colSpan={6} className="p-5">
                    <GlassSkeleton className="h-12 w-full" />
                  </td>
                </tr>
              )}

              {!rolloutsQ.isLoading && rollouts.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6">
                    <GlassEmptyState
                      title="Belum ada riwayat rollout"
                      description="Jalankan rollout migrasi untuk memperbarui schema database seluruh tenant aktif."
                      icon={<GitBranch className="h-5 w-5" />}
                      action={
                        <GlassButton size="sm" variant="primary" onClick={() => setOpen(true)}>
                          <Play className="h-3.5 w-3.5" /> Jalankan Rollout
                        </GlassButton>
                      }
                    />
                  </td>
                </tr>
              )}

              {rollouts.map((r) => (
                <tr key={r.id} className="transition-colors hover:bg-[var(--surface-hover)]">
                  <td className="density-cell px-5 py-3.5 font-mono text-xs font-semibold text-[var(--primary)]">
                    {r.target_version}
                  </td>
                  <td className="density-cell px-4 py-3.5 text-xs text-[var(--muted-foreground)] tabular-nums">
                    <span className="font-semibold text-[var(--success)]">{r.success_count} ok</span>{' '}
                    /{' '}
                    <span
                      className={
                        r.failed_count > 0 ? 'font-semibold text-[var(--destructive)]' : ''
                      }
                    >
                      {r.failed_count} fail
                    </span>{' '}
                    / {r.total_tenants} total
                  </td>
                  <td className="density-cell px-4 py-3.5">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="density-cell px-4 py-3.5 text-xs text-[var(--muted-foreground)] tabular-nums">
                    {formatDate(r.created_at)}
                  </td>
                  <td className="density-cell px-4 py-3.5 text-xs text-[var(--muted-foreground)] tabular-nums">
                    {formatDate(r.finished_at)}
                  </td>
                  <td className="density-cell px-5 py-3.5 text-right">
                    {r.failed_count > 0 && (
                      <GlassButton
                        size="sm"
                        variant="glass"
                        disabled={retryMut.isPending}
                        onClick={() => retryMut.mutate(r.id)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Retry Failed
                      </GlassButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassPanel>

      <GlassDialog open={open} onOpenChange={setOpen}>
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>Rollout Migrasi ke Semua Tenant Aktif</GlassDialogTitle>
            <GlassDialogDescription>
              Membuat 1 job <code className="font-mono">migrate</code> per tenant aktif. Tenant yang
              sedang memiliki job berjalan akan dilewati secara aman.
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              rolloutMut.mutate()
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="mig-target">Target Version</Label>
              <GlassInput
                id="mig-target"
                required
                placeholder="latest"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              />
            </div>

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setOpen(false)}>
                Batal
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={rolloutMut.isPending}>
                Mulai Rollout
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  )
}
