import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { DatabaseBackup } from 'lucide-react'
import { backupsApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { useI18n } from '@/i18n'
import { GlassButton } from '@/components/glass/glass-surfaces'
import type { ClientItem } from '@/types/api'
import { BACKUP_CLIENT_STATUSES, isBusyBackup } from './backup-utils'
import { BackupsTable } from './BackupsTable'
import { BackupDetailDrawer } from './BackupDetailDrawer'
import { CreateBackupDialog } from './CreateBackupDialog'

/** Tab "Backups" di halaman detail client */
export function ClientBackupsTab({ client, dbName }: { client: ClientItem; dbName?: string | null }) {
  const { tx } = useI18n()
  const canWrite = useAuthStore((s) => s.user?.role !== 'viewer')
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const backupsQ = useQuery({
    queryKey: ['client-backups', client.id],
    queryFn: () => backupsApi.listByClient(client.id, { page: 1, limit: 50 }),
    refetchInterval: (q) => (q.state.data?.data.some((b) => isBusyBackup(b.status)) ? 3000 : false),
  })
  const backups = backupsQ.data?.data || []
  const canBackup = canWrite && BACKUP_CLIENT_STATUSES.includes(client.status)

  const createButton = canBackup ? (
    <GlassButton size="sm" variant="primary" onClick={() => setCreateOpen(true)}>
      <DatabaseBackup className="h-3.5 w-3.5" /> {tx('Backup Sekarang', 'Back Up Now')}
    </GlassButton>
  ) : null

  return (
    <>
      <BackupsTable
        rows={backups}
        loading={backupsQ.isLoading}
        onSelect={(b) => setSelectedId(b.id)}
        emptyAction={createButton}
        header={
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-[var(--foreground)]">
                {tx('Backup Database', 'Database Backups')}
              </h2>
              <p className="text-xs text-[var(--muted-foreground)]">
                {tx(
                  'Backup lengkap disimpan di Nextcloud dan bisa dipulihkan ke cluster lain kapan saja.',
                  'Full backups are stored in Nextcloud and can be restored to another cluster at any time.',
                )}
              </p>
            </div>
            {createButton}
          </div>
        }
      />

      <CreateBackupDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        clientId={client.id}
        clientCode={client.client_code}
        dbName={dbName}
        onCreated={(res) => setSelectedId(res.backup_id)}
      />
      <BackupDetailDrawer backupId={selectedId} onClose={() => setSelectedId(null)} />
    </>
  )
}
