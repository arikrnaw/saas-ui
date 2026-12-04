import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Package, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { plansApi } from '@/services/api'
import { useI18n } from '@/i18n'
import type { Plan } from '@/types/api'
import { getErrorMessage } from '@/lib/axios'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import {
  GlassButton,
  GlassCard,
  GlassInput,
  GlassTextarea,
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
import { GlassConfirmDialog } from '@/components/glass/glass-confirm-dialog'
import { Checkbox, Label } from '@/components/ui/primitives'
import { formatIDR } from '@/lib/utils'

const EMPTY_FORM = {
  code: '',
  name: '',
  max_users: '' as string | number,
  max_shipments_per_month: '' as string | number,
  price_monthly: 0,
  featuresJson: '{\n  "tracking": true,\n  "reports": true\n}',
  is_active: true,
  is_default: false,
}

export function PlansPage() {
  const qc = useQueryClient()
  const { t, tx } = useI18n()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Plan | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Plan | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)

  const plansQ = useQuery({ queryKey: ['plans'], queryFn: () => plansApi.list({}) })
  const plans = plansQ.data?.data || []

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setOpen(true)
  }

  const openEdit = (p: Plan) => {
    setEditing(p)
    setForm({
      code: p.code,
      name: p.name,
      max_users: p.max_users ?? '',
      max_shipments_per_month: p.max_shipments_per_month ?? '',
      price_monthly: Number(p.price_monthly) || 0,
      featuresJson: JSON.stringify(p.features || {}, null, 2),
      is_active: Boolean(p.is_active),
      is_default: Boolean(p.is_default),
    })
    setOpen(true)
  }

  const saveMut = useMutation({
    mutationFn: () => {
      let parsedFeatures: Record<string, unknown> = {}
      if (form.featuresJson.trim()) {
        try {
          parsedFeatures = JSON.parse(form.featuresJson)
        } catch {
          throw new Error('Format JSON features tidak valid')
        }
      }
      const payload = {
        name: form.name.trim(),
        max_users: form.max_users === '' ? null : Number(form.max_users),
        max_shipments_per_month:
          form.max_shipments_per_month === '' ? null : Number(form.max_shipments_per_month),
        price_monthly: Number(form.price_monthly) || 0,
        features: parsedFeatures,
        is_active: form.is_active,
        is_default: form.is_default,
      }
      if (editing) {
        return plansApi.update(editing.id, payload)
      }
      return plansApi.create({
        code: form.code.toLowerCase().trim(),
        ...payload,
      })
    },
    onSuccess: () => {
      toast.success(editing ? 'Plan diperbarui' : 'Plan berhasil dibuat')
      qc.invalidateQueries({ queryKey: ['plans'] })
      setOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => plansApi.remove(id),
    onSuccess: () => {
      toast.success('Plan dihapus')
      qc.invalidateQueries({ queryKey: ['plans'] })
      setDeleteTarget(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  return (
    <div className="space-y-6">
      <PageHeader
        meta={tx('Langganan & Kuota', 'Subscriptions & Entitlements')}
        title={t('nav.plans')}
        description={tx(
          'Paket langganan logistics-api: batas user, batas shipment bulanan, harga, dan feature flag.',
          'logistics-api subscription plans: user limits, monthly shipment quotas, pricing, and feature flags.',
        )}
        actions={
          <GlassButton variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> {tx('Buat Paket', 'Create Plan')}
          </GlassButton>
        }
      />

      {plansQ.isLoading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <GlassSkeleton className="h-48 w-full rounded-[24px]" />
          <GlassSkeleton className="h-48 w-full rounded-[24px]" />
          <GlassSkeleton className="h-48 w-full rounded-[24px]" />
        </div>
      )}

      {!plansQ.isLoading && plans.length === 0 && (
        <GlassCard padding="lg">
          <GlassEmptyState
            title="Belum ada plan"
            description="Buat paket langganan untuk mengatur limit user, limit shipment, dan feature flag tenant."
            icon={<Package className="h-5 w-5" />}
            action={
              <GlassButton size="sm" variant="primary" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Buat Plan
              </GlassButton>
            }
          />
        </GlassCard>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {plans.map((p) => (
          <GlassCard key={p.id} interactive className="flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-display text-base font-semibold text-[var(--foreground)]">
                    <span>{p.name}</span>
                    {p.is_default && (
                      <GlassBadge tone="info" showIcon={false}>
                        default
                      </GlassBadge>
                    )}
                  </div>
                  <div className="font-mono text-xs text-[var(--muted-foreground)]">{p.code}</div>
                </div>
                <StatusBadge status={p.is_active ? 'active' : 'disabled'} />
              </div>

              <div className="font-display text-xl font-semibold tracking-tight text-[var(--foreground)] tabular-nums">
                {formatIDR(p.price_monthly)}
                {Number(p.price_monthly) > 0 && (
                  <span className="text-xs font-normal text-[var(--muted-foreground)]"> /bln</span>
                )}
              </div>

              <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs text-[var(--muted-foreground)]">
                <div className="flex justify-between gap-2">
                  <span>Max Users</span>
                  <strong className="font-semibold text-[var(--foreground)] tabular-nums">
                    {p.max_users ?? 'Unlimited'}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Max Shipments / Bln</span>
                  <strong className="font-semibold text-[var(--foreground)] tabular-nums">
                    {p.max_shipments_per_month ?? 'Unlimited'}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Features</span>
                  <span className="truncate font-mono text-[var(--foreground)]">
                    {Object.keys(p.features || {}).join(', ') || '—'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
              <GlassButton size="sm" variant="glass" onClick={() => openEdit(p)}>
                <Pencil className="h-3.5 w-3.5" /> Edit
              </GlassButton>
              <GlassButton
                size="icon-sm"
                variant="destructive"
                aria-label={`Hapus plan ${p.code}`}
                onClick={() => setDeleteTarget(p)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </GlassButton>
            </div>
          </GlassCard>
        ))}
      </div>

      <GlassDialog open={open} onOpenChange={setOpen}>
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>
              {editing ? `Edit Plan (${editing.code})` : 'Buat Plan Baru'}
            </GlassDialogTitle>
            <GlassDialogDescription>
              Perubahan limit atau fitur otomatis menginvalidasi cache semua tenant pada plan ini.
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveMut.mutate()
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {!editing && (
                <div className="space-y-1.5">
                  <Label htmlFor="pl-code">Plan Code</Label>
                  <GlassInput
                    id="pl-code"
                    required
                    placeholder="pro"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toLowerCase() })}
                  />
                </div>
              )}
              <div className={editing ? 'space-y-1.5 sm:col-span-2' : 'space-y-1.5'}>
                <Label htmlFor="pl-name">Nama Plan</Label>
                <GlassInput
                  id="pl-name"
                  required
                  placeholder="Pro"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="pl-max-u">Max Users</Label>
                <GlassInput
                  id="pl-max-u"
                  type="number"
                  min={0}
                  placeholder="Unlimited"
                  value={form.max_users}
                  onChange={(e) => setForm({ ...form, max_users: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pl-max-s">Max Shipments/Bln</Label>
                <GlassInput
                  id="pl-max-s"
                  type="number"
                  min={0}
                  placeholder="Unlimited"
                  value={form.max_shipments_per_month}
                  onChange={(e) => setForm({ ...form, max_shipments_per_month: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pl-price">Harga Bulanan</Label>
                <GlassInput
                  id="pl-price"
                  type="number"
                  min={0}
                  value={form.price_monthly}
                  onChange={(e) => setForm({ ...form, price_monthly: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pl-feat">Features (JSON)</Label>
              <GlassTextarea
                id="pl-feat"
                className="font-mono text-xs"
                value={form.featuresJson}
                onChange={(e) => setForm({ ...form, featuresJson: e.target.value })}
              />
            </div>

            <div className="flex flex-wrap items-center gap-5 text-sm text-[var(--muted-foreground)]">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={form.is_active}
                  onCheckedChange={(checked) => setForm({ ...form, is_active: checked === true })}
                />
                <span>Aktif</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={form.is_default}
                  onCheckedChange={(checked) => setForm({ ...form, is_default: checked === true })}
                />
                <span>Jadikan default plan</span>
              </label>
            </div>

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setOpen(false)}>
                Batal
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={saveMut.isPending}>
                {editing ? 'Simpan Perubahan' : 'Simpan Plan'}
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>

      <GlassConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => {
          if (!v && !deleteMut.isPending) setDeleteTarget(null)
        }}
        variant="destructive"
        title={`Hapus plan ${deleteTarget?.code || ''}?`}
        description={`Paket "${deleteTarget?.name || ''}" akan dihapus dari daftar paket langganan.`}
        confirmLabel="Hapus Plan"
        loading={deleteMut.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMut.mutate(deleteTarget.id)
        }}
      />
    </div>
  )
}
