import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { KeyRound, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { adminUsersApi } from '@/services/api'
import { useI18n } from '@/i18n'
import type { AdminUser } from '@/types/api'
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
  GlassSkeleton,
} from '@/components/glass/glass-data-display'
import { GlassConfirmDialog } from '@/components/glass/glass-confirm-dialog'
import { Checkbox, Label } from '@/components/ui/primitives'
import { formatDate } from '@/lib/utils'

export function AdminUsersPage() {
  const qc = useQueryClient()
  const { tx } = useI18n()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<AdminUser | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null)
  const [resetTarget, setResetTarget] = useState<AdminUser | null>(null)
  const [resetPasswordVal, setResetPasswordVal] = useState('')
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'operator',
    is_active: true,
  })

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => adminUsersApi.list(),
  })
  const admins = data?.data || []

  const openCreate = () => {
    setEditing(null)
    setForm({ name: '', email: '', password: '', role: 'operator', is_active: true })
    setOpen(true)
  }

  const openEdit = (a: AdminUser) => {
    setEditing(a)
    setForm({ name: a.name, email: a.email, password: '', role: a.role, is_active: a.is_active })
    setOpen(true)
  }

  const saveMut = useMutation({
    mutationFn: () => {
      if (editing) {
        return adminUsersApi.update(editing.id, {
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role,
          is_active: form.is_active,
        })
      }
      return adminUsersApi.create({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      })
    },
    onSuccess: () => {
      toast.success(editing ? 'Admin diperbarui' : 'Admin baru ditambahkan')
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      setOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const resetPwMut = useMutation({
    mutationFn: () => adminUsersApi.resetPassword(resetTarget!.id, resetPasswordVal),
    onSuccess: () => {
      toast.success('Password admin direset & seluruh sesi aktifnya dicabut')
      setResetTarget(null)
      setResetPasswordVal('')
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => adminUsersApi.remove(id),
    onSuccess: () => {
      toast.success('Admin dihapus')
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      setDeleteTarget(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  return (
    <div className="space-y-6">
      <PageHeader
        meta={tx('Kontrol Akses Berbasis Peran', 'Role-Based Access Control')}
        title="Admin Users"
        description={tx(
          'Manajemen akses superadmin, operator, dan viewer control plane saas-api.',
          'Manage superadmin, operator, and viewer access across the saas-api control plane.',
        )}
        actions={
          <GlassButton variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> {tx('Tambah Admin', 'Add Admin')}
          </GlassButton>
        }
      />

      <GlassPanel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--muted-foreground)]">
                <th className="px-5 py-3.5">Nama &amp; Email</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Last Login</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {isLoading && (
                <tr>
                  <td colSpan={5} className="p-5">
                    <div className="space-y-2.5">
                      <GlassSkeleton className="h-12 w-full" />
                      <GlassSkeleton className="h-12 w-full" />
                    </div>
                  </td>
                </tr>
              )}

              {!isLoading && admins.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6">
                    <GlassEmptyState
                      title="Belum ada admin terdaftar"
                      description="Tambahkan administrator untuk membantu mengelola tenant dan cluster."
                      icon={<ShieldCheck className="h-5 w-5" />}
                    />
                  </td>
                </tr>
              )}

              {admins.map((a) => (
                <tr key={a.id} className="transition-colors hover:bg-[var(--surface-hover)]">
                  <td className="density-cell px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <GlassAvatar name={a.name} size="sm" />
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--foreground)]">{a.name}</div>
                        <div className="text-xs text-[var(--muted-foreground)]">{a.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="density-cell px-4 py-3.5">
                    <GlassBadge
                      tone={a.role === 'superadmin' ? 'info' : 'neutral'}
                      showIcon={false}
                      className="font-mono uppercase"
                    >
                      {a.role}
                    </GlassBadge>
                  </td>
                  <td className="density-cell px-4 py-3.5">
                    <StatusBadge status={a.is_active ? 'active' : 'disabled'} />
                  </td>
                  <td className="density-cell px-4 py-3.5 text-xs text-[var(--muted-foreground)] tabular-nums">
                    {formatDate(a.last_login_at)}
                  </td>
                  <td className="density-cell px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <GlassButton size="sm" variant="glass" onClick={() => openEdit(a)}>
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </GlassButton>
                      <GlassButton
                        size="sm"
                        variant="glass"
                        onClick={() => {
                          setResetTarget(a)
                          setResetPasswordVal('')
                        }}
                      >
                        <KeyRound className="h-3.5 w-3.5 text-[var(--warning)]" /> Reset PW
                      </GlassButton>
                      <GlassButton
                        size="icon-sm"
                        variant="destructive"
                        aria-label={`Hapus admin ${a.email}`}
                        onClick={() => setDeleteTarget(a)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </GlassButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassPanel>

      {/* Create / Edit Admin Modal */}
      <GlassDialog open={open} onOpenChange={setOpen}>
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>
              {editing ? `Edit Admin (${editing.email})` : 'Tambah Admin Control Plane'}
            </GlassDialogTitle>
            <GlassDialogDescription>
              Tetapkan role akses dan status aktif untuk administrator ini.
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveMut.mutate()
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="adm-name">Nama</Label>
              <GlassInput
                id="adm-name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="adm-email">Email</Label>
              <GlassInput
                id="adm-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            {!editing && (
              <div className="space-y-1.5">
                <Label htmlFor="adm-pass">Password (minimal 10 karakter)</Label>
                <GlassInput
                  id="adm-pass"
                  type="password"
                  required
                  minLength={10}
                  placeholder="Min 10 karakter"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="adm-role">Role</Label>
              <GlassSelect
                value={form.role}
                onValueChange={(val) => setForm({ ...form, role: val })}
              >
                <GlassSelectTrigger id="adm-role">
                  <GlassSelectValue />
                </GlassSelectTrigger>
                <GlassSelectContent>
                  <GlassSelectItem value="operator">Operator</GlassSelectItem>
                  <GlassSelectItem value="viewer">Viewer</GlassSelectItem>
                  <GlassSelectItem value="superadmin">Superadmin</GlassSelectItem>
                </GlassSelectContent>
              </GlassSelect>
            </div>

            {editing && (
              <label className="flex items-center gap-2.5 text-sm text-[var(--muted-foreground)] cursor-pointer">
                <Checkbox
                  checked={form.is_active}
                  onCheckedChange={(checked) => setForm({ ...form, is_active: checked === true })}
                />
                <span>Akun Aktif (menonaktifkan akan mencabut seluruh sesi)</span>
              </label>
            )}

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setOpen(false)}>
                Batal
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={saveMut.isPending}>
                {editing ? 'Simpan Perubahan' : 'Simpan Admin'}
              </GlassButton>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>

      {/* Reset Password Modal */}
      <GlassDialog
        open={Boolean(resetTarget)}
        onOpenChange={(v) => {
          if (!v) setResetTarget(null)
        }}
      >
        <GlassDialogContent>
          <GlassDialogHeader>
            <GlassDialogTitle>Reset Password ({resetTarget?.email})</GlassDialogTitle>
            <GlassDialogDescription>
              Setelah password direset, seluruh refresh token aktif akun ini akan langsung dicabut.
            </GlassDialogDescription>
          </GlassDialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              resetPwMut.mutate()
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="reset-pw">Password Baru (minimal 10 karakter)</Label>
              <GlassInput
                id="reset-pw"
                type="password"
                required
                minLength={10}
                placeholder="Minimal 10 karakter"
                value={resetPasswordVal}
                onChange={(e) => setResetPasswordVal(e.target.value)}
              />
            </div>

            <GlassDialogFooter>
              <GlassButton type="button" variant="ghost" onClick={() => setResetTarget(null)}>
                Batal
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={resetPwMut.isPending}>
                {resetPwMut.isPending ? 'Memproses...' : 'Reset Password'}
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
        title={`Hapus admin ${deleteTarget?.email || ''}?`}
        description={`Akses control plane untuk ${deleteTarget?.name || ''} (${deleteTarget?.role || ''}) akan dicabut permanen.`}
        confirmLabel="Hapus Admin"
        loading={deleteMut.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMut.mutate(deleteTarget.id)
        }}
      />
    </div>
  )
}
