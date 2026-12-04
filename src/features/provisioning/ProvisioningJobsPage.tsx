import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Activity, CheckCircle2, Clock, RotateCcw, Trash2, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { provisioningApi } from '@/services/api'
import { useI18n } from '@/i18n'
import { getErrorMessage } from '@/lib/axios'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { GlassButton, GlassPanel } from '@/components/glass/glass-surfaces'
import {
  GlassDrawer,
  GlassDrawerBody,
  GlassDrawerContent,
  GlassDrawerDescription,
  GlassDrawerFooter,
  GlassDrawerHeader,
  GlassDrawerTitle,
} from '@/components/glass/glass-drawer'
import { GlassConfirmDialog } from '@/components/glass/glass-confirm-dialog'
import { GlassEmptyState, GlassSkeleton } from '@/components/glass/glass-data-display'
import { GlassCopyField } from '@/components/glass/glass-advanced-inputs'
import { formatDate } from '@/lib/utils'
import type { ProvisioningStep } from '@/types/api'

const hasContent = (v: unknown) =>
  v !== null && v !== undefined && !(typeof v === 'object' && Object.keys(v as object).length === 0)

/** SQL pembersihan database lama dari hasil move_finalize / restore_finalize */
const cleanupSqlOf = (step: ProvisioningStep): string | null => {
  const body = step.response_body as { cleanup_sql_on_source?: unknown } | null | undefined
  const sql = body?.cleanup_sql_on_source
  return Array.isArray(sql) && sql.length ? sql.join(' ') : null
}

/** Detail teknis step: error_detail (mis. hasil tiap pengecekan restore_test_connection) & response_body */
function StepDetail({ step }: { step: ProvisioningStep }) {
  const { tx } = useI18n()
  const cleanupSql = cleanupSqlOf(step)
  const showError = step.status === 'failed' && hasContent(step.error_detail)
  const showBody = hasContent(step.response_body)
  if (!cleanupSql && !showError && !showBody) return null
  return (
    <div className="space-y-2 pl-6">
      {cleanupSql && (
        <div className="space-y-1">
          <p className="text-[11px] text-[var(--muted-foreground)]">
            {tx(
              'Database lama dibiarkan sebagai cadangan. Jalankan SQL ini di server lama bila sudah yakin:',
              'The old database is kept as a fallback. Run this SQL on the old server once you are sure:',
            )}
          </p>
          <GlassCopyField value={cleanupSql} copyMessage={tx('SQL disalin', 'SQL copied')} />
        </div>
      )}
      {(showError || showBody) && (
        <details className="group">
          <summary className="cursor-pointer text-[11px] font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
            {tx('Detail teknis', 'Technical details')}
          </summary>
          <pre className="mt-1.5 max-h-60 overflow-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-2.5 font-mono text-[10.5px] leading-relaxed text-[var(--foreground)]">
            {JSON.stringify(showError ? step.error_detail : step.response_body, null, 2)}
          </pre>
        </details>
      )}
    </div>
  )
}

export function ProvisioningJobsPage() {
  const qc = useQueryClient()
  const { tx } = useI18n()
  const [params, setParams] = useSearchParams()
  const [selectedId, setSelectedId] = useState<string | null>(params.get('job'))
  const [cleanupConfirmId, setCleanupConfirmId] = useState<string | null>(null)

  const jobsQ = useQuery({
    queryKey: ['provisioning-jobs'],
    queryFn: () => provisioningApi.list({ page: 1, limit: 40 }),
    refetchInterval: 5000,
  })

  const detailQ = useQuery({
    queryKey: ['provisioning-job', selectedId],
    queryFn: () => provisioningApi.detail(selectedId!),
    enabled: Boolean(selectedId),
    refetchInterval: (q) => {
      const st = q.state.data?.status
      return st && ['queued', 'running', 'rolling_back'].includes(st) ? 2500 : false
    },
  })

  const retryMut = useMutation({
    mutationFn: (id: string) => provisioningApi.retry(id),
    onSuccess: () => {
      toast.success('Job retry masuk antrean')
      qc.invalidateQueries({ queryKey: ['provisioning-jobs'] })
      setSelectedId(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const cleanupRerunMut = useMutation({
    mutationFn: (id: string) => provisioningApi.cleanupAndRerun(id),
    onSuccess: () => {
      toast.success('Cleanup & Rerun masuk antrean worker')
      qc.invalidateQueries({ queryKey: ['provisioning-jobs'] })
      setSelectedId(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const cleanupMut = useMutation({
    mutationFn: (id: string) => provisioningApi.cleanup(id),
    onSuccess: () => {
      toast.success('Job cleanup masuk antrean worker')
      qc.invalidateQueries({ queryKey: ['provisioning-jobs'] })
      setCleanupConfirmId(null)
      setSelectedId(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const jobs = jobsQ.data?.data || []
  const activeJob = detailQ.data

  const closeDetail = () => {
    setSelectedId(null)
    if (params.has('job')) {
      params.delete('job')
      setParams(params, { replace: true })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        meta={tx('Monitor Pipeline Worker', 'Worker Pipeline Monitor')}
        title={tx('Job Provisioning & Pemeliharaan', 'Provisioning & Maintenance Jobs')}
        description={tx(
          'Pantau eksekusi saas-worker langkah demi langkah secara live (auto-refresh setiap 5 detik).',
          'Monitor step-by-step saas-worker execution live (auto-refreshes every 5 seconds).',
        )}
      />

      <GlassPanel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--muted-foreground)]">
                <th className="px-5 py-3.5">Type</th>
                <th className="px-4 py-3.5">Client</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Queued At</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {jobsQ.isLoading && (
                <tr>
                  <td colSpan={5} className="p-5">
                    <div className="space-y-2.5">
                      <GlassSkeleton className="h-12 w-full" />
                      <GlassSkeleton className="h-12 w-full" />
                    </div>
                  </td>
                </tr>
              )}

              {!jobsQ.isLoading && jobs.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6">
                    <GlassEmptyState
                      title="Belum ada job provisioning"
                      description="Job provisioning, migrasi, pemindahan cluster, dan deprovision akan tercatat di sini secara real-time."
                      icon={<Activity className="h-5 w-5" />}
                    />
                  </td>
                </tr>
              )}

              {jobs.map((j) => (
                <tr key={j.id} className="transition-colors hover:bg-[var(--surface-hover)]">
                  <td className="density-cell px-5 py-3.5 font-mono text-xs font-semibold uppercase text-[var(--foreground)]">
                    {j.type}
                  </td>
                  <td className="density-cell px-4 py-3.5">
                    <div className="font-mono text-xs font-semibold text-[var(--primary)]">
                      {j.client_code || j.client_id}
                    </div>
                    {j.client_name && (
                      <div className="text-[11px] text-[var(--muted-foreground)]">
                        {j.client_name}
                      </div>
                    )}
                  </td>
                  <td className="density-cell px-4 py-3.5">
                    <StatusBadge status={j.status} />
                  </td>
                  <td className="density-cell px-4 py-3.5 text-xs text-[var(--muted-foreground)] tabular-nums">
                    {formatDate(j.queued_at)}
                  </td>
                  <td className="density-cell px-5 py-3.5 text-right">
                    <GlassButton size="sm" variant="glass" onClick={() => setSelectedId(j.id)}>
                      {tx('Periksa Langkah', 'Inspect Steps')}
                    </GlassButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassPanel>

      <GlassDrawer
        open={Boolean(selectedId)}
        onOpenChange={(v) => {
          if (!v) closeDetail()
        }}
      >
        <GlassDrawerContent size="xl">
          <GlassDrawerHeader>
            <GlassDrawerTitle>
              {activeJob
                ? `${activeJob.type.toUpperCase()} — ${activeJob.client?.client_code || activeJob.client_code || ''}`
                : 'Job Detail'}
            </GlassDrawerTitle>
            <GlassDrawerDescription>
              Rincian eksekusi tiap langkah worker beserta status dan respons logistics-api.
            </GlassDrawerDescription>
          </GlassDrawerHeader>

          <GlassDrawerBody className="space-y-4">
            {detailQ.isLoading && <GlassSkeleton className="h-44 w-full" />}

            {activeJob && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge status={activeJob.status} />
                  <div className="flex flex-wrap items-center gap-2">
                    {['failed', 'rolled_back'].includes(activeJob.status) && (
                      <GlassButton
                        size="sm"
                        variant="primary"
                        disabled={retryMut.isPending}
                        onClick={() => retryMut.mutate(activeJob.id)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Retry Job
                      </GlassButton>
                    )}
                    {activeJob.status === 'rollback_failed' && (
                      <>
                        <GlassButton
                          size="sm"
                          variant="primary"
                          disabled={cleanupRerunMut.isPending}
                          onClick={() => cleanupRerunMut.mutate(activeJob.id)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Cleanup &amp; Rerun
                        </GlassButton>
                        <GlassButton
                          size="sm"
                          variant="destructive"
                          disabled={cleanupMut.isPending}
                          onClick={() => setCleanupConfirmId(activeJob.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Cleanup Saja
                        </GlassButton>
                      </>
                    )}
                  </div>
                </div>

                {activeJob.error_message && (
                  <div className="rounded-xl border border-[var(--destructive-border)] bg-[var(--destructive-surface)] p-3 font-mono text-xs text-[var(--destructive)]">
                    {activeJob.error_message}
                  </div>
                )}

                <div className="space-y-2.5">
                  {(activeJob.steps || []).map((step) => (
                    <div
                      key={step.id}
                      className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
                          {step.status === 'success' && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--success)]" />
                          )}
                          {step.status === 'failed' && (
                            <XCircle className="h-4 w-4 shrink-0 text-[var(--destructive)]" />
                          )}
                          {!['success', 'failed'].includes(step.status) && (
                            <Clock className="h-4 w-4 shrink-0 text-[var(--warning)]" />
                          )}
                          <span>
                            {step.step_order}. {step.step_name}
                          </span>
                          <span className="font-mono text-[10px] font-normal text-[var(--muted-foreground)]">
                            ({step.executor})
                          </span>
                        </div>
                        <StatusBadge status={step.status} />
                      </div>
                      {step.message && (
                        <div className="pl-6 text-[var(--muted-foreground)]">{step.message}</div>
                      )}
                      {step.error_message && (
                        <div className="pl-6 font-mono text-[var(--destructive)]">
                          {step.error_message}
                        </div>
                      )}
                      <StepDetail step={step} />
                    </div>
                  ))}
                </div>
              </>
            )}
          </GlassDrawerBody>

          <GlassDrawerFooter>
            <GlassButton variant="glass" onClick={closeDetail}>
              Tutup
            </GlassButton>
          </GlassDrawerFooter>
        </GlassDrawerContent>
      </GlassDrawer>

      <GlassConfirmDialog
        open={Boolean(cleanupConfirmId)}
        onOpenChange={(v) => {
          if (!v) setCleanupConfirmId(null)
        }}
        variant="destructive"
        title="Cleanup DB & Role Tanpa Rerun?"
        description="Worker akan menghapus database tenant dan role PostgreSQL yang tersisa tanpa melakukan provisioning ulang."
        confirmLabel="Ya, Jalankan Cleanup"
        loading={cleanupMut.isPending}
        onConfirm={() => {
          if (cleanupConfirmId) cleanupMut.mutate(cleanupConfirmId)
        }}
      />
    </div>
  )
}
