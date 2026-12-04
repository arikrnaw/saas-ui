import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { backupsApi } from '@/services/api'
import { useI18n } from '@/i18n'
import { PageHeader } from '@/components/shared/page-header'
import { GlassButton } from '@/components/glass/glass-surfaces'
import {
  GlassSelect,
  GlassSelectContent,
  GlassSelectItem,
  GlassSelectTrigger,
  GlassSelectValue,
} from '@/components/glass/glass-overlays'
import { GlassSearch } from '@/components/glass/glass-data-display'
import type { BackupStatus } from '@/types/api'
import { isBusyBackup } from './backup-utils'
import { BackupsTable } from './BackupsTable'
import { BackupDetailDrawer } from './BackupDetailDrawer'

const LIMIT = 20
const ALL = 'all'

/** Semua backup dari semua client. Backup baru dibuat dari halaman detail client (tab Backups). */
export function BackupsPage() {
  const { tx } = useI18n()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [status, setStatus] = useState<BackupStatus | typeof ALL>(ALL)
  const [page, setPage] = useState(1)
  const selectedId = params.get('backup')

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(search.trim()), 300)
    return () => window.clearTimeout(t)
  }, [search])

  useEffect(() => setPage(1), [debounced, status])

  const backupsQ = useQuery({
    queryKey: ['backups', { page, search: debounced, status }],
    queryFn: () =>
      backupsApi.list({
        page,
        limit: LIMIT,
        search: debounced || undefined,
        status: status === ALL ? undefined : status,
      }),
    placeholderData: (prev) => prev,
    refetchInterval: (q) => (q.state.data?.data.some((b) => isBusyBackup(b.status)) ? 3000 : false),
  })

  const rows = backupsQ.data?.data || []
  const meta = backupsQ.data?.meta
  const totalPages = Math.max(1, meta?.total_pages || 1)

  const select = (id: string | null) => {
    if (id) params.set('backup', id)
    else params.delete('backup')
    setParams(params, { replace: true })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        meta={tx('Cadangan & Pemulihan Database', 'Database Backup & Recovery')}
        title={tx('Backup Tenant', 'Tenant Backups')}
        description={tx(
          'Backup lengkap database tenant (pg_dump schema + data) di Nextcloud. Pulihkan ke cluster lain; aplikasi baru dipindah setelah database baru lolos tes koneksi.',
          'Full tenant database backups (pg_dump schema + data) in Nextcloud. Restore to another cluster; the app only switches after the new database passes the connection test.',
        )}
      />

      <BackupsTable
        rows={rows}
        loading={backupsQ.isLoading}
        showClient
        onSelect={(b) => select(b.id)}
        header={
          <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <GlassSearch
              className="w-full sm:max-w-xs"
              placeholder={tx('Cari client atau nama file...', 'Search client or file name...')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
            />
            <div className="w-full sm:w-44">
              <GlassSelect value={status} onValueChange={(v) => setStatus(v as BackupStatus | typeof ALL)}>
                <GlassSelectTrigger aria-label="Status">
                  <GlassSelectValue />
                </GlassSelectTrigger>
                <GlassSelectContent>
                  <GlassSelectItem value={ALL}>{tx('Semua status', 'All statuses')}</GlassSelectItem>
                  <GlassSelectItem value="ready">Ready</GlassSelectItem>
                  <GlassSelectItem value="running">Running</GlassSelectItem>
                  <GlassSelectItem value="pending">Pending</GlassSelectItem>
                  <GlassSelectItem value="failed">Failed</GlassSelectItem>
                </GlassSelectContent>
              </GlassSelect>
            </div>
          </div>
        }
        footer={
          meta && meta.total ? (
            <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-5 py-3 text-xs text-[var(--muted-foreground)]">
              <span className="tabular-nums">
                {tx('Halaman', 'Page')} {page} / {totalPages} • {meta.total} backup
              </span>
              <div className="flex items-center gap-2">
                <GlassButton
                  size="icon-sm"
                  variant="glass"
                  aria-label={tx('Halaman sebelumnya', 'Previous page')}
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </GlassButton>
                <GlassButton
                  size="icon-sm"
                  variant="glass"
                  aria-label={tx('Halaman berikutnya', 'Next page')}
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <ChevronRight className="h-4 w-4" />
                </GlassButton>
              </div>
            </div>
          ) : null
        }
      />

      <BackupDetailDrawer backupId={selectedId} onClose={() => select(null)} />
    </div>
  )
}
