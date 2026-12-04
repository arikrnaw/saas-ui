import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowRight, Building2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { clientsApi, clustersApi, plansApi } from '@/services/api'
import { useI18n } from '@/i18n'
import { getErrorMessage } from '@/lib/axios'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { GlassButton, GlassInput, GlassPanel } from '@/components/glass/glass-surfaces'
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
import {
  GlassAvatar,
  GlassBadge,
  GlassEmptyState,
  GlassSearch,
  GlassSkeleton,
} from '@/components/glass/glass-data-display'
import { Label } from '@/components/ui/primitives'
import { formatDate } from '@/lib/utils'

const DEFAULT_VALUE = '__default__'

const EMPTY_FORM = {
  client_code: '',
  name: '',
  legal_name: '',
  email: '',
  phone: '',
  npwp: '',
  plan_code: '',
  cluster_id: '',
  sub_status: '',
}

export function ClientsPage() {
  const qc = useQueryClient()
  const { tx } = useI18n()
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)

  const clientsQ = useQuery({
    queryKey: ['clients', search],
    queryFn: () => clientsApi.list({ page: 1, limit: 50, search: search || undefined }),
  })
  const plansQ = useQuery({ queryKey: ['plans'], queryFn: () => plansApi.list({}) })
  const clustersQ = useQuery({ queryKey: ['clusters'], queryFn: () => clustersApi.list({}) })

  const clients = clientsQ.data?.data || []
  const plans = plansQ.data?.data || []
  const clusters = clustersQ.data?.data || []

  const createMut = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {
        client_code: form.client_code.toLowerCase().trim(),
        name: form.name.trim(),
        legal_name: form.legal_name.trim() || null,
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        npwp: form.npwp.trim() || null,
        plan_code: form.plan_code || null,
        cluster_id: form.cluster_id || null,
      }
      if (form.sub_status) {
        payload.subscription = { status: form.sub_status }
      }
      return clientsApi.create(payload)
    },
    onSuccess: (res) => {
      toast.success(`Client dibuat & provisioning dimulai (job ${res.job_id.slice(0, 8)}…)`)
      qc.invalidateQueries({ queryKey: ['clients'] })
      setOpen(false)
      setForm(EMPTY_FORM)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  return (
    <div className="space-y-6">
      <PageHeader
        meta={tx('Multi-Tenant Logistik', 'Logistics Multi-Tenant')}
        title={tx('Klien & Database Tenant', 'Clients & Tenant Databases')}
        description={tx(
          'Kelola perusahaan pelanggan, paket langganan, dan database PostgreSQL (lg_<code>) milik masing-masing klien.',
          'Manage client organizations, subscriptions, and isolated PostgreSQL databases (lg_<code>).',
        )}
        actions={
          <GlassButton variant="primary" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> {tx('Klien Baru', 'New Client')}
          </GlassButton>
        }
      />

      <GlassPanel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <GlassSearch
            placeholder={tx('Cari kode, nama, atau email klien...', 'Search client code, name, or email...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
            className="w-full sm:w-72"
          />
          <span className="text-xs font-medium text-[var(--muted-foreground)] tabular-nums">
            {tx(`${clients.length} klien ditampilkan`, `${clients.length} clients shown`)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--muted-foreground)]">
                <th className="px-5 py-3.5">Client</th>
                <th className="px-4 py-3.5">Database &amp; Schema</th>
                <th className="px-4 py-3.5">Plan / Langganan</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Dibuat</th>
                <th className="px-5 py-3.5 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {clientsQ.isLoading && (
                <tr>
                  <td colSpan={6} className="p-5">
                    <div className="space-y-2.5">
                      <GlassSkeleton className="h-12 w-full" />
                      <GlassSkeleton className="h-12 w-full" />
                    </div>
                  </td>
                </tr>
              )}

              {!clientsQ.isLoading && clients.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6">
                    <GlassEmptyState
                      title="Belum ada client"
                      description={
                        search
                          ? `Tidak ditemukan client yang cocok dengan "${search}".`
                          : 'Buat organisasi client baru untuk otomatis memprovision database tenant.'
                      }
                      icon={<Building2 className="h-5 w-5" />}
                      action={
                        !search ? (
                          <GlassButton size="sm" variant="primary" onClick={() => setOpen(true)}>
                            <Plus className="h-4 w-4" /> Client Baru
                          </GlassButton>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              )}

              {clients.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-[var(--surface-hover)]">
                  <td className="density-cell px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <GlassAvatar name={c.name} size="sm" />
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--foreground)]">{c.name}</div>
                        <div className="font-mono text-xs text-[var(--muted-foreground)]">
                          {c.client_code} {c.email ? `• ${c.email}` : ''}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="density-cell px-4 py-3.5">
                    <div className="font-mono text-xs font-semibold text-[var(--foreground)]">
                      {c.db_name || '—'}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--muted-foreground)]">
                      {c.schema_version || 'unversioned'}
                    </div>
                  </td>
                  <td className="density-cell px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {c.plan_code ? (
                        <GlassBadge tone="info" showIcon={false} className="font-mono uppercase">
                          {c.plan_code}
                        </GlassBadge>
                      ) : (
                        <span className="text-xs text-[var(--muted-foreground)]">—</span>
                      )}
                      {c.subscription_status && <StatusBadge status={c.subscription_status} />}
                    </div>
                  </td>
                  <td className="density-cell px-4 py-3.5">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="density-cell px-4 py-3.5 text-xs text-[var(--muted-foreground)] tabular-nums">
                    {formatDate(c.created_at)}
                  </td>
                  <td className="density-cell px-5 py-3.5 text-right">
                    <GlassButton size="sm" variant="glass" asChild>
                      <Link to={`/clients/${c.id}`}>
                        Kelola <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </GlassButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassPanel>

      <GlassDialog open={open} onOpenChange={setOpen}>
        <GlassDialogContent className="max-w-xl">
          <GlassDialogHeader>
            <GlassDialogTitle>Buat Client Baru</GlassDialogTitle>
            <GlassDialogDescription>
              Membuat client, subscription, config DB (<code className="font-mono">lg_&lt;code&gt;</code>), dan
              job provisioning otomatis dalam satu transaksi.
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              createMut.mutate()
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cli-code">Client Code (3–30 huruf kecil/angka/-)</Label>
                <GlassInput
                  id="cli-code"
                  required
                  minLength={3}
                  maxLength={30}
                  placeholder="ogo"
                  value={form.client_code}
                  onChange={(e) => setForm({ ...form, client_code: e.target.value.toLowerCase() })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cli-name">Nama Perusahaan</Label>
                <GlassInput
                  id="cli-name"
                  required
                  placeholder="OGO Logistics"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cli-legal">Nama Legal (opsional)</Label>
                <GlassInput
                  id="cli-legal"
                  placeholder="PT OGO Logistik Nusantara"
                  value={form.legal_name}
                  onChange={(e) => setForm({ ...form, legal_name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cli-email">Email Kontak</Label>
                <GlassInput
                  id="cli-email"
                  type="email"
                  placeholder="ops@ogo.co.id"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cli-phone">Telepon</Label>
                <GlassInput
                  id="cli-phone"
                  placeholder="021-..."
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cli-npwp">NPWP</Label>
                <GlassInput
                  id="cli-npwp"
                  placeholder="opsional"
                  value={form.npwp}
                  onChange={(e) => setForm({ ...form, npwp: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="cli-plan">Plan</Label>
                <GlassSelect
                  value={form.plan_code || DEFAULT_VALUE}
                  onValueChange={(val) =>
                    setForm({ ...form, plan_code: val === DEFAULT_VALUE ? '' : val })
                  }
                >
                  <GlassSelectTrigger id="cli-plan">
                    <GlassSelectValue placeholder="Default Plan" />
                  </GlassSelectTrigger>
                  <GlassSelectContent>
                    <GlassSelectItem value={DEFAULT_VALUE}>Default Plan</GlassSelectItem>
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

              <div className="space-y-1.5">
                <Label htmlFor="cli-cluster">PG Cluster</Label>
                <GlassSelect
                  value={form.cluster_id || DEFAULT_VALUE}
                  onValueChange={(val) =>
                    setForm({ ...form, cluster_id: val === DEFAULT_VALUE ? '' : val })
                  }
                >
                  <GlassSelectTrigger id="cli-cluster">
                    <GlassSelectValue placeholder="Auto / Default" />
                  </GlassSelectTrigger>
                  <GlassSelectContent>
                    <GlassSelectItem value={DEFAULT_VALUE}>Auto / Default</GlassSelectItem>
                    {clusters
                      .filter((c) => c.status === 'active')
                      .map((c) => (
                        <GlassSelectItem key={c.id} value={c.id}>
                          {c.name} ({c.tenant_count}/{c.max_tenants})
                        </GlassSelectItem>
                      ))}
                  </GlassSelectContent>
                </GlassSelect>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cli-sub">Status Langganan</Label>
                <GlassSelect
                  value={form.sub_status || DEFAULT_VALUE}
                  onValueChange={(val) =>
                    setForm({ ...form, sub_status: val === DEFAULT_VALUE ? '' : val })
                  }
                >
                  <GlassSelectTrigger id="cli-sub">
                    <GlassSelectValue placeholder="Otomatis" />
                  </GlassSelectTrigger>
                  <GlassSelectContent>
                    <GlassSelectItem value={DEFAULT_VALUE}>Otomatis</GlassSelectItem>
                    <GlassSelectItem value="active">Active</GlassSelectItem>
                    <GlassSelectItem value="trial">Trial</GlassSelectItem>
                  </GlassSelectContent>
                </GlassSelect>
              </div>
            </div>

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setOpen(false)}>
                Batal
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={createMut.isPending}>
                {createMut.isPending ? 'Memproses...' : 'Buat & Provision'}
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  )
}
