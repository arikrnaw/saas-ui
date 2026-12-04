import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { DatabaseBackup } from 'lucide-react'
import { toast } from 'sonner'
import { backupsApi } from '@/services/api'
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
} from '@/components/glass/glass-overlays'
import { Label } from '@/components/ui/primitives'
import type { BackupAccepted } from '@/types/api'

export interface CreateBackupDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  clientId: string
  clientCode: string
  dbName?: string | null
  onCreated?: (result: BackupAccepted) => void
}

export function CreateBackupDialog({
  open,
  onOpenChange,
  clientId,
  clientCode,
  dbName,
  onCreated,
}: CreateBackupDialogProps) {
  const qc = useQueryClient()
  const { tx } = useI18n()
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!open) setNote('')
  }, [open])

  const createMut = useMutation({
    mutationFn: () => backupsApi.create(clientId, { note: note.trim() || undefined }),
    onSuccess: (res) => {
      toast.success(tx('Job backup masuk antrean worker', 'Backup job queued for the worker'), {
        description: res.file_name,
      })
      qc.invalidateQueries({ queryKey: ['backups'] })
      qc.invalidateQueries({ queryKey: ['client-backups', clientId] })
      qc.invalidateQueries({ queryKey: ['client', clientId] })
      qc.invalidateQueries({ queryKey: ['client-jobs', clientId] })
      onOpenChange(false)
      onCreated?.(res)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  return (
    <GlassDialog open={open} onOpenChange={onOpenChange}>
      <GlassDialogContent>
        <GlassDialogHeader>
          <GlassDialogTitle>
            {tx('Backup Database', 'Back Up Database')} ({clientCode})
          </GlassDialogTitle>
          <GlassDialogDescription>
            {tx(
              `pg_dump lengkap (schema + data) ${dbName || ''} lalu disimpan di Nextcloud. Aplikasi client tetap berjalan normal selama backup.`,
              `Full pg_dump (schema + data) of ${dbName || 'the database'}, stored in Nextcloud. The client app keeps running during the backup.`,
            )}
          </GlassDialogDescription>
        </GlassDialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            createMut.mutate()
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="backup-note">{tx('Catatan (opsional)', 'Note (optional)')}</Label>
            <GlassInput
              id="backup-note"
              maxLength={500}
              placeholder={tx('Sebelum pindah ke server baru...', 'Before moving to a new server...')}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <GlassDialogFooter>
            <GlassButton type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {tx('Batal', 'Cancel')}
            </GlassButton>
            <GlassButton type="submit" variant="primary" disabled={createMut.isPending}>
              <DatabaseBackup className="h-4 w-4" />
              {createMut.isPending ? tx('Memproses...', 'Processing...') : tx('Mulai Backup', 'Start Backup')}
            </GlassButton>
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  )
}
