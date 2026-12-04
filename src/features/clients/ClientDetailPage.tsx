import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Activity,
  ArrowLeft,
  ArrowRightLeft,
  CreditCard,
  Database,
  DatabaseBackup,
  Eye,
  FileText,
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Wrench,
} from 'lucide-react'
import { toast } from 'sonner'
import { clientsApi, clustersApi, plansApi, subscriptionsApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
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
  GlassSelect,
  GlassSelectContent,
  GlassSelectItem,
  GlassSelectTrigger,
  GlassSelectValue,
  GlassTabs,
  GlassTabsContent,
  GlassTabsList,
  GlassTabsTrigger,
} from '@/components/glass/glass-overlays'
import { GlassBadge, GlassEmptyState, GlassSkeleton } from '@/components/glass/glass-data-display'
import { GlassConfirmDialog } from '@/components/glass/glass-confirm-dialog'
import { GlassCopyField } from '@/components/glass/glass-advanced-inputs'
import { Label } from '@/components/ui/primitives'
import { formatDate } from '@/lib/utils'
import type { SubscriptionItem, SubscriptionStatus } from '@/types/api'
import { ClientBackupsTab } from '@/features/backups/ClientBackupsTab'
import { CreateBackupDialog } from '@/features/backups/CreateBackupDialog'
import { BACKUP_CLIENT_STATUSES } from '@/features/backups/backup-utils'

export function ClientDetailPage() {
  const { id = '' } = useParams()
  const qc = useQueryClient()
  const currentUser = useAuthStore((s) => s.user)
  const isSuperadmin = currentUser?.role === 'superadmin'
  const canWrite = currentUser?.role !== 'viewer'
  const { tx } = useI18n()

  const [tab, setTab] = useState('database')
  const [backupOpen, setBackupOpen] = useState(false)

  const [moveOpen, setMoveOpen] = useState(false)
  const [targetClusterId, setTargetClusterId] = useState('')
  const [revealed, setRevealed] = useState<{
    client_code: string
    username: string
    password: string
  } | null>(null)
  const [deprovisionOpen, setDeprovisionOpen] = useState(false)
  const [deprovisioning, setDeprovisioning] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState({
    name: '',
    legal_name: '',
    email: '',
    phone: '',
    address: '',
    npwp: '',
  })

  // Subscription modals
  const [newSubOpen, setNewSubOpen] = useState(false)
  const [newSubForm, setNewSubForm] = useState({
    plan_code: '',
    status: 'active' as 'trial' | 'active',
    end_date: '',
    notes: '',
  })
  const [editSub, setEditSub] = useState<SubscriptionItem | null>(null)
  const [editSubForm, setEditSubForm] = useState({
    status: 'active' as SubscriptionStatus,
    end_date: '',
    notes: '',
  })

  const detailQ = useQuery({
    queryKey: ['client', id],
    queryFn: () => clientsApi.detail(id),
    enabled: Boolean(id),
  })
  const dbConfigQ = useQuery({
    queryKey: ['client-db-config', id],
    queryFn: () => clientsApi.dbConfig(id),
    enabled: Boolean(id),
  })
  const subsQ = useQuery({
    queryKey: ['client-subscriptions', id],
    queryFn: () => subscriptionsApi.listByClient(id),
    enabled: Boolean(id),
  })
  const jobsQ = useQuery({
    queryKey: ['client-jobs', id],
    queryFn: () => clientsApi.jobs(id, { page: 1, limit: 20 }),
    enabled: Boolean(id),
  })
  const auditsQ = useQuery({
    queryKey: ['client-audits', id],
    queryFn: () => clientsApi.auditLogs(id, { page: 1, limit: 20 }),
    enabled: Boolean(id),
  })
  const clustersQ = useQuery({ queryKey: ['clusters'], queryFn: () => clustersApi.list({}) })
  const plansQ = useQuery({ queryKey: ['plans'], queryFn: () => plansApi.list({}) })

  const client = detailQ.data
  const dbCfg = dbConfigQ.data ?? client?.db
  const subscriptions = subsQ.data || []
  const jobs = jobsQ.data?.data || []
  const audits = auditsQ.data?.data || []
  const clusters = clustersQ.data?.data || []
  const plans = plansQ.data?.data || []

  const moveMut = useMutation({
    mutationFn: () =>
      clientsApi.moveTenant(id, {
        target_cluster_id: targetClusterId,
        confirm_client_code: client!.client_code,
      }),
    onSuccess: () => {
      toast.success('Job move_tenant masuk antrean worker')
      qc.invalidateQueries({ queryKey: ['client', id] })
      qc.invalidateQueries({ queryKey: ['client-jobs', id] })
      setMoveOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const updateClientMut = useMutation({
    mutationFn: () =>
      clientsApi.update(id, {
        name: editForm.name,
        legal_name: editForm.legal_name || null,
        email: editForm.email || null,
        phone: editForm.phone || null,
        address: editForm.address || null,
        npwp: editForm.npwp || null,
      }),
    onSuccess: () => {
      toast.success('Profil client diperbarui')
      qc.invalidateQueries({ queryKey: ['client', id] })
      qc.invalidateQueries({ queryKey: ['clients'] })
      setEditOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const createSubMut = useMutation({
    mutationFn: () =>
      subscriptionsApi.create(id, {
        plan_code: newSubForm.plan_code || plans[0]?.code,
        status: newSubForm.status,
        end_date: newSubForm.end_date ? new Date(newSubForm.end_date).toISOString() : null,
        notes: newSubForm.notes || null,
      }),
    onSuccess: () => {
      toast.success('Paket langganan diperbarui')
      qc.invalidateQueries({ queryKey: ['client', id] })
      qc.invalidateQueries({ queryKey: ['client-subscriptions', id] })
      setNewSubOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const updateSubMut = useMutation({
    mutationFn: () =>
      subscriptionsApi.update(editSub!.id, {
        status: editSubForm.status,
        end_date: editSubForm.end_date ? new Date(editSubForm.end_date).toISOString() : null,
        notes: editSubForm.notes || null,
      }),
    onSuccess: () => {
      toast.success('Subscription diperbarui')
      qc.invalidateQueries({ queryKey: ['client', id] })
      qc.invalidateQueries({ queryKey: ['client-subscriptions', id] })
      setEditSub(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const runAction = async (label: string, fn: () => Promise<unknown>) => {
    try {
      await fn()
      toast.success(`${label} berhasil dijadwalkan`)
      qc.invalidateQueries({ queryKey: ['client', id] })
      qc.invalidateQueries({ queryKey: ['client-jobs', id] })
      qc.invalidateQueries({ queryKey: ['client-audits', id] })
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  if (detailQ.isLoading) {
    return (
      <div className="space-y-5">
        <GlassSkeleton className="h-24 w-full rounded-[24px]" />
        <GlassSkeleton className="h-64 w-full rounded-[24px]" />
      </div>
    )
  }

  if (!client) {
    return (
      <GlassCard padding="lg">
        <GlassEmptyState
          title="Client tidak ditemukan"
          description="Data client mungkin telah dihapus atau ID tidak valid."
          action={
            <GlassButton variant="glass" size="sm" asChild>
              <Link to="/clients">
                <ArrowLeft className="h-4 w-4" /> Kembali ke Clients
              </Link>
            </GlassButton>
          }
        />
      </GlassCard>
    )
  }

  const canToggleStatus = client.status === 'active' || client.status === 'suspended'
  const canBackup = canWrite && BACKUP_CLIENT_STATUSES.includes(client.status)

  return (
    <div className="space-y-6">
      <div>
        <GlassButton size="sm" variant="glass" asChild>
          <Link to="/clients">
            <ArrowLeft className="h-4 w-4" /> {tx('Kembali ke Daftar Klien', 'Back to Clients')}
          </Link>
        </GlassButton>
      </div>

      <PageHeader
        meta={`${tx('kode', 'code')}: ${client.client_code} • ${tx('dibuat', 'created')} ${formatDate(client.created_at)}`}
        title={client.name}
        badge={<StatusBadge status={client.status} />}
        description={
          client.email
            ? `${client.legal_name ? `${client.legal_name} • ` : ''}${client.email}`
            : client.legal_name || tx('Belum ada email kontak', 'No contact email yet')
        }
        actions={
          <>
            <GlassButton
              variant="glass"
              size="sm"
              onClick={() => {
                setEditForm({
                  name: client.name || '',
                  legal_name: client.legal_name || '',
                  email: client.email || '',
                  phone: client.phone || '',
                  address: client.address || '',
                  npwp: client.npwp || '',
                })
                setEditOpen(true)
              }}
            >
              <Pencil className="h-3.5 w-3.5" /> {tx('Edit Profil', 'Edit Profile')}
            </GlassButton>
            {canToggleStatus && (
              <GlassButton
                variant="glass"
                size="sm"
                onClick={() =>
                  runAction(
                    client.status === 'active'
                      ? tx('Suspend klien', 'Suspend client')
                      : tx('Aktifkan klien', 'Activate client'),
                    () =>
                      clientsApi.updateStatus(id, {
                        status: client.status === 'active' ? 'suspended' : 'active',
                      }),
                  )
                }
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                {client.status === 'active'
                  ? tx('Suspend Klien', 'Suspend Client')
                  : tx('Aktifkan Klien', 'Activate Client')}
              </GlassButton>
            )}
            <GlassButton
              variant="primary"
              size="sm"
              onClick={() => {
                setNewSubForm({
                  plan_code: client.subscription?.plan_code || plans[0]?.code || '',
                  status: 'active',
                  end_date: '',
                  notes: '',
                })
                setNewSubOpen(true)
              }}
            >
              <Plus className="h-4 w-4" /> {tx('Ganti Paket', 'Change Plan')}
            </GlassButton>
          </>
        }
      />

      <GlassTabs value={tab} onValueChange={setTab} className="w-full">
        <GlassTabsList aria-label={tx('Detail klien', 'Client detail')}>
          <GlassTabsTrigger value="database">
            <Database className="h-4 w-4" />
            {tx('Database & Operasional', 'Database & Operations')}
          </GlassTabsTrigger>
          <GlassTabsTrigger value="subscriptions">
            <CreditCard className="h-4 w-4" />
            {tx('Langganan', 'Subscriptions')} ({subscriptions.length})
          </GlassTabsTrigger>
          <GlassTabsTrigger value="backups">
            <DatabaseBackup className="h-4 w-4" />
            Backups
          </GlassTabsTrigger>
          <GlassTabsTrigger value="jobs">
            <Activity className="h-4 w-4" />
            Jobs ({jobs.length})
          </GlassTabsTrigger>
          <GlassTabsTrigger value="audit">
            <FileText className="h-4 w-4" />
            {tx('Audit Log', 'Audit Logs')} ({audits.length})
          </GlassTabsTrigger>
        </GlassTabsList>

        {/* Tab 1: Database & Operations */}
        <GlassTabsContent value="database">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <GlassCard padding="lg" className="space-y-5 lg:col-span-8">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="glass-medallion flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--primary)]">
                    <Database className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-semibold text-[var(--foreground)]">
                      Tenant PostgreSQL Database
                    </h2>
                    <p className="mt-0.5 font-mono text-xs text-[var(--muted-foreground)]">
                      DB:{' '}
                      <strong className="font-semibold text-[var(--foreground)]">
                        {dbCfg?.db_name || '—'}
                      </strong>{' '}
                      &bull; Cluster: {dbCfg?.cluster_name || '—'} (
                      {dbCfg?.host || dbCfg?.cluster_host || '—'})
                    </p>
                  </div>
                </div>
                <StatusBadge status={client.status} />
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--muted-foreground)]">Schema Version</div>
                  <div className="mt-0.5 truncate font-mono font-medium text-[var(--foreground)]">
                    {dbCfg?.schema_version || '—'}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--muted-foreground)]">Role Owner</div>
                  <div className="mt-0.5 truncate font-mono text-[var(--foreground)]">
                    {dbCfg?.db_owner_username || '—'}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--muted-foreground)]">Role App</div>
                  <div className="mt-0.5 truncate font-mono text-[var(--foreground)]">
                    {dbCfg?.db_app_username || '—'}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--muted-foreground)]">System User</div>
                  <div className="mt-0.5 truncate font-mono text-[var(--foreground)]">
                    {dbCfg?.system_user_username || '—'}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--muted-foreground)]">Pool Max</div>
                  <div className="mt-0.5 font-mono text-[var(--foreground)] tabular-nums">
                    {dbCfg?.pool_max ?? '—'}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--muted-foreground)]">Provisioned At</div>
                  <div className="mt-0.5 text-[var(--foreground)] tabular-nums">
                    {formatDate(dbCfg?.provisioned_at)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-4">
                <GlassButton
                  size="sm"
                  variant="glass"
                  onClick={() =>
                    runAction('Rotate DB Password', () => clientsApi.rotatePassword(id))
                  }
                >
                  <KeyRound className="h-3.5 w-3.5 text-[var(--warning)]" /> Rotate DB PW
                </GlassButton>
                <GlassButton
                  size="sm"
                  variant="glass"
                  onClick={() =>
                    runAction('Repair Permissions', () => clientsApi.repairPermissions(id))
                  }
                >
                  <Wrench className="h-3.5 w-3.5 text-[var(--info)]" /> Repair Permissions
                </GlassButton>
                {canBackup && (
                  <GlassButton size="sm" variant="glass" onClick={() => setBackupOpen(true)}>
                    <DatabaseBackup className="h-3.5 w-3.5 text-[var(--success)]" /> Backup DB
                  </GlassButton>
                )}
                {isSuperadmin && (
                  <GlassButton
                    size="sm"
                    variant="glass"
                    onClick={() => {
                      setTargetClusterId(
                        clusters.find((c) => c.id !== dbCfg?.cluster_id && c.status === 'active')
                          ?.id || '',
                      )
                      setMoveOpen(true)
                    }}
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5 text-[var(--primary)]" /> Move Cluster
                  </GlassButton>
                )}
                {isSuperadmin && (
                  <GlassButton
                    size="sm"
                    variant="glass"
                    onClick={async () => {
                      try {
                        const res = await clientsApi.revealSystemUser(id)
                        setRevealed(res)
                      } catch (err) {
                        toast.error(getErrorMessage(err))
                      }
                    }}
                  >
                    <Eye className="h-3.5 w-3.5 text-[var(--success)]" /> Reveal System User
                  </GlassButton>
                )}
                <GlassButton
                  size="sm"
                  variant="glass"
                  onClick={() =>
                    runAction('Reset System User', () => clientsApi.resetSystemUser(id))
                  }
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Reset System User
                </GlassButton>
                <GlassButton
                  size="sm"
                  variant="destructive"
                  onClick={() => setDeprovisionOpen(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Deprovision
                </GlassButton>
              </div>
            </GlassCard>

            {/* Right: Active Subscription & Last Job summary */}
            <div className="space-y-4 lg:col-span-4">
              <GlassCard padding="lg" className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold text-[var(--foreground)]">
                    Langganan Aktif
                  </h3>
                  {client.subscription && <StatusBadge status={client.subscription.status} />}
                </div>
                {client.subscription ? (
                  <div className="space-y-1.5 text-xs text-[var(--muted-foreground)]">
                    <div className="font-display text-base font-semibold text-[var(--foreground)]">
                      {client.subscription.plan_name}{' '}
                      <span className="font-mono text-xs font-normal text-[var(--primary)]">
                        ({client.subscription.plan_code})
                      </span>
                    </div>
                    <div>Mulai: {formatDate(client.subscription.start_date)}</div>
                    <div>
                      Berakhir:{' '}
                      {client.subscription.end_date
                        ? formatDate(client.subscription.end_date)
                        : 'Tanpa batas waktu'}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Belum ada langganan aktif.
                  </p>
                )}
              </GlassCard>

              <GlassCard padding="lg" className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold text-[var(--foreground)]">
                    Job Terakhir
                  </h3>
                  {client.last_job && <StatusBadge status={client.last_job.status} />}
                </div>
                {client.last_job ? (
                  <div className="space-y-2 text-xs text-[var(--muted-foreground)]">
                    <div className="font-mono font-semibold uppercase text-[var(--foreground)]">
                      {client.last_job.type}
                    </div>
                    <div>Queued: {formatDate(client.last_job.queued_at)}</div>
                    {client.last_job.error_message && (
                      <div className="rounded-lg border border-[var(--destructive-border)] bg-[var(--destructive-surface)] p-2 font-mono text-[11px] text-[var(--destructive)]">
                        {client.last_job.error_message}
                      </div>
                    )}
                    <GlassButton size="sm" variant="glass" asChild className="mt-1">
                      <Link to={`/provisioning-jobs?job=${client.last_job.id}`}>
                        Inspect Job Steps
                      </Link>
                    </GlassButton>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--muted-foreground)]">Belum ada riwayat job.</p>
                )}
              </GlassCard>
            </div>
          </div>
        </GlassTabsContent>

        {/* Tab 2: Subscriptions History */}
        <GlassTabsContent value="subscriptions">
          <GlassPanel className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
              <div>
                <h2 className="font-display text-sm font-semibold text-[var(--foreground)]">
                  Histori Langganan
                </h2>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Membuat langganan baru otomatis meng-cancel langganan yang sedang berjalan.
                </p>
              </div>
              <GlassButton
                size="sm"
                variant="primary"
                onClick={() => {
                  setNewSubForm({
                    plan_code: client.subscription?.plan_code || plans[0]?.code || '',
                    status: 'active',
                    end_date: '',
                    notes: '',
                  })
                  setNewSubOpen(true)
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Ganti / Tambah Paket
              </GlassButton>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--muted-foreground)]">
                    <th className="px-5 py-3">Plan</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Mulai</th>
                    <th className="px-4 py-3">Berakhir</th>
                    <th className="px-4 py-3">Catatan</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {subscriptions.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-6">
                        <GlassEmptyState
                          title="Belum ada langganan"
                          description="Tambahkan paket langganan untuk client ini."
                          icon={<CreditCard className="h-5 w-5" />}
                        />
                      </td>
                    </tr>
                  )}
                  {subscriptions.map((sub) => (
                    <tr key={sub.id} className="transition-colors hover:bg-[var(--surface-hover)]">
                      <td className="density-cell px-5 py-3">
                        <div className="font-semibold text-[var(--foreground)]">
                          {sub.plan_name}
                        </div>
                        <div className="font-mono text-xs text-[var(--muted-foreground)]">
                          {sub.plan_code}
                        </div>
                      </td>
                      <td className="density-cell px-4 py-3">
                        <StatusBadge status={sub.status} />
                      </td>
                      <td className="density-cell px-4 py-3 text-xs text-[var(--muted-foreground)] tabular-nums">
                        {formatDate(sub.start_date)}
                      </td>
                      <td className="density-cell px-4 py-3 text-xs text-[var(--muted-foreground)] tabular-nums">
                        {sub.end_date ? formatDate(sub.end_date) : 'Tanpa batas'}
                      </td>
                      <td className="density-cell px-4 py-3 text-xs text-[var(--muted-foreground)]">
                        {sub.notes || '—'}
                      </td>
                      <td className="density-cell px-5 py-3 text-right">
                        <GlassButton
                          size="sm"
                          variant="glass"
                          onClick={() => {
                            setEditSub(sub)
                            setEditSubForm({
                              status: sub.status,
                              end_date: sub.end_date ? sub.end_date.slice(0, 10) : '',
                              notes: sub.notes || '',
                            })
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" /> Ubah
                        </GlassButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassPanel>
        </GlassTabsContent>

        {/* Tab: Backups (Nextcloud) & restore ke cluster lain */}
        <GlassTabsContent value="backups">
          <ClientBackupsTab client={client} dbName={dbCfg?.db_name} />
        </GlassTabsContent>

        {/* Tab 3: Client Jobs */}
        <GlassTabsContent value="jobs">
          <GlassPanel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--muted-foreground)]">
                    <th className="px-5 py-3.5">Type</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Queued</th>
                    <th className="px-4 py-3.5">Finished</th>
                    <th className="px-5 py-3.5 text-right">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {jobs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-6">
                        <GlassEmptyState
                          title="Belum ada job"
                          description="Riwayat job provisioning & maintenance client ini akan tampil di sini."
                          icon={<Activity className="h-5 w-5" />}
                        />
                      </td>
                    </tr>
                  )}
                  {jobs.map((j) => (
                    <tr key={j.id} className="transition-colors hover:bg-[var(--surface-hover)]">
                      <td className="density-cell px-5 py-3 font-mono text-xs font-semibold uppercase text-[var(--foreground)]">
                        {j.type}
                      </td>
                      <td className="density-cell px-4 py-3">
                        <StatusBadge status={j.status} />
                      </td>
                      <td className="density-cell px-4 py-3 text-xs text-[var(--muted-foreground)] tabular-nums">
                        {formatDate(j.queued_at)}
                      </td>
                      <td className="density-cell px-4 py-3 text-xs text-[var(--muted-foreground)] tabular-nums">
                        {formatDate(j.finished_at)}
                      </td>
                      <td className="density-cell px-5 py-3 text-right">
                        <GlassButton size="sm" variant="glass" asChild>
                          <Link to={`/provisioning-jobs?job=${j.id}`}>Inspect</Link>
                        </GlassButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassPanel>
        </GlassTabsContent>

        {/* Tab 4: Audit Logs */}
        <GlassTabsContent value="audit">
          <GlassPanel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--muted-foreground)]">
                    <th className="px-5 py-3.5">Action</th>
                    <th className="px-4 py-3.5">Actor</th>
                    <th className="px-4 py-3.5">IP</th>
                    <th className="px-5 py-3.5 text-right">Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {audits.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-6">
                        <GlassEmptyState
                          title="Belum ada audit log"
                          description="Setiap perubahan admin & worker terhadap client ini akan tercatat di sini."
                          icon={<FileText className="h-5 w-5" />}
                        />
                      </td>
                    </tr>
                  )}
                  {audits.map((log) => (
                    <tr key={log.id} className="transition-colors hover:bg-[var(--surface-hover)]">
                      <td className="density-cell px-5 py-3 font-mono text-xs font-semibold text-[var(--foreground)]">
                        {log.action}
                      </td>
                      <td className="density-cell px-4 py-3">
                        <GlassBadge tone="neutral" showIcon={false} className="font-mono uppercase">
                          {log.actor_type}
                        </GlassBadge>
                      </td>
                      <td className="density-cell px-4 py-3 font-mono text-xs text-[var(--muted-foreground)]">
                        {log.ip_address || '—'}
                      </td>
                      <td className="density-cell px-5 py-3 text-right text-xs text-[var(--muted-foreground)] tabular-nums">
                        {formatDate(log.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassPanel>
        </GlassTabsContent>
      </GlassTabs>

      <CreateBackupDialog
        open={backupOpen}
        onOpenChange={setBackupOpen}
        clientId={id}
        clientCode={client.client_code}
        dbName={dbCfg?.db_name}
        onCreated={() => setTab('backups')}
      />

      {/* Move Cluster Modal */}
      <GlassDialog open={moveOpen} onOpenChange={setMoveOpen}>
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>Pindah Cluster ({client.client_code})</GlassDialogTitle>
            <GlassDialogDescription>
              Pilih PostgreSQL cluster tujuan. Client dibekukan sementara selama dump &amp; restore.
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!targetClusterId) {
                toast.error('Pilih cluster tujuan terlebih dahulu')
                return
              }
              moveMut.mutate()
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="move-cluster">Target Cluster</Label>
              <GlassSelect value={targetClusterId} onValueChange={setTargetClusterId}>
                <GlassSelectTrigger id="move-cluster">
                  <GlassSelectValue placeholder="Pilih cluster tujuan..." />
                </GlassSelectTrigger>
                <GlassSelectContent>
                  {clusters
                    .filter((c) => c.id !== dbCfg?.cluster_id && c.status === 'active')
                    .map((c) => (
                      <GlassSelectItem key={c.id} value={c.id}>
                        {c.name} ({c.host}:{c.port})
                      </GlassSelectItem>
                    ))}
                </GlassSelectContent>
              </GlassSelect>
            </div>

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setMoveOpen(false)}>
                Batal
              </GlassButton>
              <GlassButton
                type="submit"
                variant="primary"
                disabled={moveMut.isPending || !targetClusterId}
              >
                Mulai Pindah Cluster
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>

      {/* Edit Client Profile Modal */}
      <GlassDialog open={editOpen} onOpenChange={setEditOpen}>
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>Edit Client ({client.client_code})</GlassDialogTitle>
            <GlassDialogDescription>
              Perbarui informasi organisasi dan kontak client.
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              updateClientMut.mutate()
            }}
            className="space-y-3.5"
          >
            <div className="space-y-1.5">
              <Label htmlFor="ed-name">Nama Organisasi</Label>
              <GlassInput
                id="ed-name"
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-legal">Nama Legal (PT/CV)</Label>
              <GlassInput
                id="ed-legal"
                value={editForm.legal_name}
                onChange={(e) => setEditForm({ ...editForm, legal_name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ed-email">Email</Label>
                <GlassInput
                  id="ed-email"
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ed-phone">Telepon</Label>
                <GlassInput
                  id="ed-phone"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-npwp">NPWP</Label>
              <GlassInput
                id="ed-npwp"
                value={editForm.npwp}
                onChange={(e) => setEditForm({ ...editForm, npwp: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-addr">Alamat</Label>
              <GlassInput
                id="ed-addr"
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
              />
            </div>

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setEditOpen(false)}>
                Batal
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={updateClientMut.isPending}>
                Simpan Perubahan
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>

      {/* New / Change Subscription Modal */}
      <GlassDialog open={newSubOpen} onOpenChange={setNewSubOpen}>
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>Ganti Paket Langganan</GlassDialogTitle>
            <GlassDialogDescription>
              Langganan berjalan saat ini akan otomatis berstatus cancelled.
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              createSubMut.mutate()
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="sub-plan">Paket (Plan)</Label>
              <GlassSelect
                value={newSubForm.plan_code}
                onValueChange={(val) => setNewSubForm({ ...newSubForm, plan_code: val })}
              >
                <GlassSelectTrigger id="sub-plan">
                  <GlassSelectValue placeholder="Pilih plan..." />
                </GlassSelectTrigger>
                <GlassSelectContent>
                  {plans
                    .filter((p) => p.is_active)
                    .map((p) => (
                      <GlassSelectItem key={p.id} value={p.code}>
                        {p.name} ({p.code})
                      </GlassSelectItem>
                    ))}
                </GlassSelectContent>
              </GlassSelect>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sub-st">Status</Label>
                <GlassSelect
                  value={newSubForm.status}
                  onValueChange={(val) =>
                    setNewSubForm({ ...newSubForm, status: val as 'trial' | 'active' })
                  }
                >
                  <GlassSelectTrigger id="sub-st">
                    <GlassSelectValue />
                  </GlassSelectTrigger>
                  <GlassSelectContent>
                    <GlassSelectItem value="active">Active</GlassSelectItem>
                    <GlassSelectItem value="trial">Trial</GlassSelectItem>
                  </GlassSelectContent>
                </GlassSelect>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sub-end">Tanggal Berakhir (opsional)</Label>
                <GlassInput
                  id="sub-end"
                  type="date"
                  value={newSubForm.end_date}
                  onChange={(e) => setNewSubForm({ ...newSubForm, end_date: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sub-notes">Catatan</Label>
              <GlassInput
                id="sub-notes"
                placeholder="Upgrade paket / perpanjangan..."
                value={newSubForm.notes}
                onChange={(e) => setNewSubForm({ ...newSubForm, notes: e.target.value })}
              />
            </div>

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setNewSubOpen(false)}>
                Batal
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={createSubMut.isPending}>
                Simpan Langganan
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>

      {/* Edit Existing Subscription Modal */}
      <GlassDialog
        open={Boolean(editSub)}
        onOpenChange={(v) => {
          if (!v) setEditSub(null)
        }}
      >
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>Ubah Langganan ({editSub?.plan_code})</GlassDialogTitle>
            <GlassDialogDescription>
              Perbarui status, tanggal berakhir, atau catatan langganan.
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              updateSubMut.mutate()
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="esub-st">Status</Label>
                <GlassSelect
                  value={editSubForm.status}
                  onValueChange={(val) =>
                    setEditSubForm({ ...editSubForm, status: val as SubscriptionStatus })
                  }
                >
                  <GlassSelectTrigger id="esub-st">
                    <GlassSelectValue />
                  </GlassSelectTrigger>
                  <GlassSelectContent>
                    <GlassSelectItem value="active">Active</GlassSelectItem>
                    <GlassSelectItem value="trial">Trial</GlassSelectItem>
                    <GlassSelectItem value="past_due">Past Due</GlassSelectItem>
                    <GlassSelectItem value="expired">Expired</GlassSelectItem>
                    <GlassSelectItem value="cancelled">Cancelled</GlassSelectItem>
                  </GlassSelectContent>
                </GlassSelect>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="esub-end">Tanggal Berakhir</Label>
                <GlassInput
                  id="esub-end"
                  type="date"
                  value={editSubForm.end_date}
                  onChange={(e) => setEditSubForm({ ...editSubForm, end_date: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="esub-notes">Catatan</Label>
              <GlassInput
                id="esub-notes"
                value={editSubForm.notes}
                onChange={(e) => setEditSubForm({ ...editSubForm, notes: e.target.value })}
              />
            </div>

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setEditSub(null)}>
                Batal
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={updateSubMut.isPending}>
                Simpan Perubahan
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>

      {/* Revealed System User Modal */}
      <GlassDialog
        open={Boolean(revealed)}
        onOpenChange={(v) => {
          if (!v) setRevealed(null)
        }}
      >
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>System User ({revealed?.client_code || ''})</GlassDialogTitle>
            <GlassDialogDescription>Akses ini tercatat di audit_logs.</GlassDialogDescription>
          </GlassDialogHeader>

          {revealed && (
            <div className="space-y-3">
              <GlassCopyField
                label="Username"
                value={revealed.username}
                copyMessage="Username disalin ke clipboard"
              />
              <GlassCopyField
                label="Password"
                value={revealed.password}
                secret
                copyMessage="Password disalin ke clipboard"
              />
            </div>
          )}

          <GlassDialogFooter>
            <GlassButton type="button" variant="primary" onClick={() => setRevealed(null)}>
              Tutup
            </GlassButton>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      <GlassConfirmDialog
        open={deprovisionOpen}
        onOpenChange={(v) => {
          if (!v && !deprovisioning) setDeprovisionOpen(false)
        }}
        variant="destructive"
        title={`Deprovision DB ${dbCfg?.db_name || client.client_code}?`}
        description="Worker akan membuat backup pg_dump lalu menghapus database & role tenant secara permanen."
        requireConfirmText={client.client_code}
        confirmLabel="Deprovision & Hapus DB"
        loading={deprovisioning}
        onConfirm={async () => {
          setDeprovisioning(true)
          try {
            await runAction('Deprovision', () =>
              clientsApi.deprovision(id, {
                confirm_client_code: client.client_code,
                backup: true,
              }),
            )
            setDeprovisionOpen(false)
          } finally {
            setDeprovisioning(false)
          }
        }}
      />
    </div>
  )
}
