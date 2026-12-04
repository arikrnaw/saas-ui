import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Check,
  Laptop,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  Upload,
  UserCog,
} from 'lucide-react'
import { toast } from 'sonner'
import { authApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { useUIStore } from '@/stores/ui.store'
import { useI18n } from '@/i18n'
import {
  ACCENT_PRESETS,
  WALLPAPER_PRESETS,
  type DensityMode,
  type GlassIntensity,
  type Locale,
  type ThemeMode,
} from '@/constants/wallpapers'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { GlassButton, GlassCard } from '@/components/glass/glass-surfaces'
import { GlassAvatar, GlassBadge } from '@/components/glass/glass-data-display'
import {
  GlassTabs,
  GlassTabsContent,
  GlassTabsList,
  GlassTabsTrigger,
} from '@/components/glass/glass-overlays'
import { Label } from '@/components/ui/primitives'
import { cn, formatDate } from '@/lib/utils'

export function SettingsPage() {
  const { user, setUser } = useAuthStore()
  const theme = useUIStore((s) => s.theme)
  const setTheme = useUIStore((s) => s.setTheme)
  const ambientBackdrop = useUIStore((s) => s.ambientBackdrop)
  const backdropDimLight = useUIStore((s) => s.backdropDimLight)
  const backdropDimDark = useUIStore((s) => s.backdropDimDark)
  const accentColor = useUIStore((s) => s.accentColor)
  const customBackdropUrl = useUIStore((s) => s.customBackdropUrl)
  const glassIntensity = useUIStore((s) => s.glassIntensity)
  const density = useUIStore((s) => s.density)
  const updateAppearance = useUIStore((s) => s.updateAppearance)
  const { locale, setLocale, t, tx } = useI18n()

  const meQuery = useQuery({
    queryKey: ['auth-me'],
    queryFn: authApi.me,
  })

  useEffect(() => {
    if (meQuery.data) {
      setUser(meQuery.data)
    }
  }, [meQuery.data, setUser])

  const profile = meQuery.data ?? user

  const handleCustomWallpaper = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Pilih gambar JPG, PNG, atau WebP.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : ''
      if (result) {
        updateAppearance({
          ambientBackdrop: 'custom',
          customBackdropUrl: result,
        })
        toast.success('Wallpaper kustom diterapkan')
      }
    }
    reader.readAsDataURL(file)
    event.target.value = ''
  }

  const themeOptions: { value: ThemeMode; label: string; description: string; icon: typeof Sun }[] =
    [
      { value: 'light', label: t('theme.light'), description: t('theme.lightDesc'), icon: Sun },
      { value: 'dark', label: t('theme.dark'), description: t('theme.darkDesc'), icon: Moon },
      {
        value: 'system',
        label: t('theme.system'),
        description: t('theme.systemDesc'),
        icon: Laptop,
      },
    ]

  const glassOptions: { value: GlassIntensity; label: string; desc: string }[] = [
    {
      value: 'subtle',
      label: 'Clear Crystal',
      desc: tx(
        'Ultra-jernih dengan refraksi latar yang tajam',
        'Ultra-clear optical glass with crisp backdrop refraction',
      ),
    },
    {
      value: 'balanced',
      label: 'Liquid Glass',
      desc: tx(
        'Refraksi optik & kedalaman khas macOS Tahoe',
        'Authentic macOS Tahoe optical refraction & depth',
      ),
    },
    {
      value: 'frosted',
      label: 'Deep Frosted',
      desc: tx(
        'Difusi lebih pekat untuk keterbacaan tabel padat',
        'Stronger diffusion for dense table legibility',
      ),
    },
  ]

  const densityOptions: { value: DensityMode; label: string; desc: string }[] = [
    {
      value: 'comfortable',
      label: t('wallpaper.densityComfortable'),
      desc: t('wallpaper.densityComfortableDesc'),
    },
    {
      value: 'compact',
      label: t('wallpaper.densityCompact'),
      desc: t('wallpaper.densityCompactDesc'),
    },
  ]

  const languageOptions: { value: Locale; code: string; label: string; desc: string }[] = [
    {
      value: 'id',
      code: 'ID',
      label: 'Bahasa Indonesia',
      desc: tx('Tampilkan seluruh antarmuka dalam Bahasa Indonesia', 'Display interface in Bahasa Indonesia'),
    },
    {
      value: 'en',
      code: 'EN',
      label: 'English',
      desc: tx('Tampilkan seluruh antarmuka dalam bahasa Inggris', 'Display interface in English (US)'),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        meta={tx('Workspace & Tampilan', 'Workspace & Appearance')}
        title={t('nav.settings')}
        description={tx(
          'Lihat informasi sesi admin saas-api, atur bahasa, dan sesuaikan tampilan Vitra Liquid Glass.',
          'View saas-api admin session details, switch language, and customize Vitra Liquid Glass appearance.',
        )}
      />

      <GlassTabs defaultValue="appearance" className="w-full">
        <GlassTabsList aria-label={tx('Bagian pengaturan', 'Settings sections')}>
          <GlassTabsTrigger value="appearance">
            <Palette className="h-4 w-4" />
            {tx('Tampilan & Bahasa', 'Appearance & Language')}
          </GlassTabsTrigger>
          <GlassTabsTrigger value="account">
            <UserCog className="h-4 w-4" />
            {tx('Profil & Sesi Admin', 'Admin Profile & Session')}
          </GlassTabsTrigger>
        </GlassTabsList>

        {/* Appearance Tab — Full Vitra Liquid Glass Customization */}
        <GlassTabsContent value="appearance">
          <div className="max-w-3xl space-y-5">
            <GlassCard padding="lg" className="space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[var(--foreground)]">
                  {tx('Bahasa Antarmuka', 'Interface Language')}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  {tx(
                    'Ganti antara Bahasa Indonesia dan English secara instan di seluruh halaman.',
                    'Switch between Bahasa Indonesia and English instantaneously across all views.',
                  )}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {languageOptions.map((opt) => {
                  const active = locale === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setLocale(opt.value)
                        toast.success(
                          opt.value === 'id'
                            ? 'Bahasa diubah ke Bahasa Indonesia'
                            : 'Language switched to English',
                        )
                      }}
                      aria-pressed={active}
                      className={cn(
                        'flex items-start gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer',
                        active
                          ? 'glass-nav-active'
                          : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
                      )}
                    >
                      <span className="mt-0.5 inline-flex h-7 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-solid)] font-mono text-xs font-semibold text-[var(--foreground)] shadow-sm">
                        {opt.code}
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-sm font-semibold text-[var(--foreground)]">
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{opt.desc}</p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </GlassCard>

            <GlassCard padding="lg" className="space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[var(--foreground)]">
                  {t('theme.preference')}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  {t('theme.preferenceDesc')}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {themeOptions.map((opt) => {
                  const Icon = opt.icon
                  const active = theme === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setTheme(opt.value)
                        toast.success(t('theme.switched', { theme: opt.label }))
                      }}
                      className={cn(
                        'flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all cursor-pointer',
                        active
                          ? 'glass-nav-active'
                          : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
                      )}
                    >
                      <Icon className="h-4.5 w-4.5" />
                      <div>
                        <p className="font-display text-sm font-semibold text-[var(--foreground)]">
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                          {opt.description}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-[var(--foreground)]">
                      {t('wallpaper.brandAccent')}
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {t('wallpaper.brandAccentDesc')}
                    </p>
                  </div>
                  <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--foreground)]">
                    {ACCENT_PRESETS.find((a) => a.value === accentColor)?.label}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {ACCENT_PRESETS.map((accent) => {
                    const active = accentColor === accent.value
                    return (
                      <button
                        key={accent.value}
                        type="button"
                        onClick={() => {
                          updateAppearance({ accentColor: accent.value })
                          toast.success(t('wallpaper.accentSetTo', { name: accent.label }))
                        }}
                        aria-pressed={active}
                        className={cn(
                          'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer',
                          active
                            ? 'glass-nav-active'
                            : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
                        )}
                      >
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full shadow-sm"
                          style={{ backgroundColor: accent.swatch }}
                        >
                          {active && <Check className="h-3.5 w-3.5 text-white" />}
                        </span>
                        <span className="truncate text-xs font-semibold text-[var(--foreground)]">
                          {accent.label}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </GlassCard>

            <GlassCard padding="lg" className="space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[var(--foreground)]">
                  {t('wallpaper.sectionTitle')}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  {t('wallpaper.sectionDesc')}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {WALLPAPER_PRESETS.map((opt) => {
                  const active = ambientBackdrop === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        updateAppearance({ ambientBackdrop: opt.value })
                        toast.success(`Wallpaper diubah ke ${opt.label}`)
                      }}
                      className={cn(
                        'flex flex-col gap-2.5 rounded-2xl border p-3 text-left transition-all cursor-pointer',
                        active
                          ? 'glass-nav-active'
                          : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
                      )}
                    >
                      <div className="h-14 w-full overflow-hidden rounded-xl border border-white/40 shadow-inner">
                        {opt.image ? (
                          <img
                            src={opt.image}
                            alt={opt.label}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className={cn('h-full w-full', opt.swatch)} aria-hidden="true" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[var(--foreground)]">
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{opt.desc}</p>
                      </div>
                    </button>
                  )
                })}

                <label
                  className={cn(
                    'flex flex-col gap-2.5 rounded-2xl border p-3 text-left transition-all cursor-pointer',
                    ambientBackdrop === 'custom'
                      ? 'glass-nav-active'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
                  )}
                >
                  <div className="flex h-14 w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]">
                    {customBackdropUrl ? (
                      <img
                        src={customBackdropUrl}
                        alt="Custom wallpaper"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Upload className="h-4.5 w-4.5 text-[var(--muted-foreground)]" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">
                      {t('wallpaper.customPhoto')}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                      {t('wallpaper.customPhotoDesc')}
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCustomWallpaper}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="grid gap-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2">
                {/* Light Mode Darkness */}
                <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor="settings-backdrop-dim-light"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold"
                    >
                      <Sun className="h-3.5 w-3.5 text-[var(--warning)]" />
                      {t('wallpaper.lightDarkness')}
                    </Label>
                    <span className="rounded-full bg-[var(--surface-solid)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--foreground)] tabular-nums">
                      {backdropDimLight}%
                    </span>
                  </div>
                  <input
                    id="settings-backdrop-dim-light"
                    type="range"
                    min={0}
                    max={85}
                    step={1}
                    value={backdropDimLight}
                    onChange={(e) => updateAppearance({ backdropDimLight: Number(e.target.value) })}
                    className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[var(--border-strong)] accent-[var(--primary)]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[0, 10, 25, 45].map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => updateAppearance({ backdropDimLight: level })}
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-all cursor-pointer tabular-nums',
                          backdropDimLight === level
                            ? 'bg-[var(--surface-solid)] text-[var(--foreground)] shadow-sm'
                            : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                        )}
                      >
                        {level === 0 ? t('wallpaper.bright') : `${level}%`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dark Mode Darkness */}
                <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor="settings-backdrop-dim-dark"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold"
                    >
                      <Moon className="h-3.5 w-3.5 text-[var(--primary)]" />
                      {t('wallpaper.darkDarkness')}
                    </Label>
                    <span className="rounded-full bg-[var(--surface-solid)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--foreground)] tabular-nums">
                      {backdropDimDark}%
                    </span>
                  </div>
                  <input
                    id="settings-backdrop-dim-dark"
                    type="range"
                    min={0}
                    max={85}
                    step={1}
                    value={backdropDimDark}
                    onChange={(e) => updateAppearance({ backdropDimDark: Number(e.target.value) })}
                    className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[var(--border-strong)] accent-[var(--primary)]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[15, 35, 55, 75].map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => updateAppearance({ backdropDimDark: level })}
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-all cursor-pointer tabular-nums',
                          backdropDimDark === level
                            ? 'bg-[var(--surface-solid)] text-[var(--foreground)] shadow-sm'
                            : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                        )}
                      >
                        {level}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </GlassCard>

            <GlassCard padding="lg" className="space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[var(--foreground)]">
                  {t('wallpaper.glassTitle')}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                  {t('wallpaper.glassDesc')}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {glassOptions.map((opt) => {
                  const active = glassIntensity === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        updateAppearance({ glassIntensity: opt.value })
                        toast.success(t('wallpaper.glassSetTo', { name: opt.label }))
                      }}
                      className={cn(
                        'rounded-xl border p-3.5 text-left transition-all cursor-pointer',
                        active
                          ? 'glass-nav-active'
                          : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
                      )}
                    >
                      <p className="text-sm font-semibold text-[var(--foreground)]">{opt.label}</p>
                      <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{opt.desc}</p>
                    </button>
                  )
                })}
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-4">
                <p className="text-sm font-medium text-[var(--foreground)]">
                  {t('wallpaper.densityTitle')}
                </p>
                <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  {densityOptions.map((opt) => {
                    const active = density === opt.value
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          updateAppearance({ density: opt.value })
                          toast.success(t('wallpaper.densitySetTo', { name: opt.label }))
                        }}
                        className={cn(
                          'rounded-xl border p-3.5 text-left transition-all cursor-pointer',
                          active
                            ? 'glass-nav-active'
                            : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
                        )}
                      >
                        <p className="text-sm font-semibold text-[var(--foreground)]">
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{opt.desc}</p>
                      </button>
                    )
                  })}
                </div>
              </div>
            </GlassCard>
          </div>
        </GlassTabsContent>

        {/* Account Info Tab */}
        <GlassTabsContent value="account">
          <GlassCard padding="lg" className="max-w-2xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
              <div className="flex items-center gap-3.5">
                <GlassAvatar name={profile?.name || 'Admin'} size="lg" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[var(--foreground)]">
                    {profile?.name || 'Administrator'}
                  </h2>
                  <p className="text-xs text-[var(--muted-foreground)]">{profile?.email || '—'}</p>
                </div>
              </div>
              <GlassBadge tone="info" showIcon={false} className="font-mono uppercase">
                {profile?.role || 'admin'}
              </GlassBadge>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 text-xs sm:grid-cols-2">
              <div>
                <div className="text-[var(--muted-foreground)]">Status Akun</div>
                <div className="mt-1">
                  <StatusBadge status={profile?.is_active !== false ? 'active' : 'disabled'} />
                </div>
              </div>
              <div>
                <div className="text-[var(--muted-foreground)]">Login Terakhir</div>
                <div className="mt-1 font-medium text-[var(--foreground)] tabular-nums">
                  {formatDate(profile?.last_login_at)}
                </div>
              </div>
              <div>
                <div className="text-[var(--muted-foreground)]">Endpoint API</div>
                <div className="mt-1 font-mono text-[var(--foreground)]">
                  {import.meta.env.VITE_API_BASE_URL || 'http://localhost:9061/api/v1'}
                </div>
              </div>
              <div>
                <div className="text-[var(--muted-foreground)]">Dibuat</div>
                <div className="mt-1 font-medium text-[var(--foreground)] tabular-nums">
                  {formatDate(profile?.created_at)}
                </div>
              </div>
            </div>

            {profile?.role === 'superadmin' && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <p className="text-xs text-[var(--muted-foreground)]">
                  Perubahan profil dan reset password admin dikelola melalui halaman Admin Users.
                </p>
                <GlassButton variant="primary" size="sm" asChild>
                  <Link to="/admin-users">
                    <ShieldCheck className="h-4 w-4" /> Buka Admin Users
                  </Link>
                </GlassButton>
              </div>
            )}
          </GlassCard>
        </GlassTabsContent>
      </GlassTabs>
    </div>
  )
}
