import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Laptop,
  Layers,
  Lock,
  Mail,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react'
import { toast } from 'sonner'
import { authApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { useUIStore } from '@/stores/ui.store'
import { useI18n } from '@/i18n'
import { type ThemeMode } from '@/constants/wallpapers'
import { getErrorMessage } from '@/lib/axios'
import { TahoeBackdrop } from '@/components/layout/tahoe-backdrop'
import { WallpaperSwitcher } from '@/components/layout/wallpaper-switcher'
import { LanguageSwitcher } from '@/components/layout/language-switcher'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassBadge } from '@/components/glass/glass-data-display'
import {
  GlassDropdown,
  GlassDropdownContent,
  GlassDropdownItem,
  GlassDropdownLabel,
  GlassDropdownTrigger,
} from '@/components/glass/glass-overlays'
import { Label } from '@/components/ui/primitives'

export function LoginPage() {
  const navigate = useNavigate()
  const setSession = useAuthStore((s) => s.setSession)
  const theme = useUIStore((s) => s.theme)
  const resolvedTheme = useUIStore((s) => s.resolvedTheme)
  const setTheme = useUIStore((s) => s.setTheme)
  const { t, tx } = useI18n()

  const [email, setEmail] = useState('admin@msi.local')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleThemeSelect = (next: ThemeMode) => {
    setTheme(next)
    const label =
      next === 'light' ? t('theme.light') : next === 'dark' ? t('theme.dark') : t('theme.system')
    toast.success(t('theme.switched', { theme: label }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const data = await authApi.login({ email, password })
      setSession({
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        user: {
          ...data.admin,
          is_active: true,
        },
      })
      toast.success(`Selamat datang, ${data.admin.name}`)
      navigate('/', { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err, 'Login gagal. Periksa email & password.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="liquid-canvas relative flex min-h-screen flex-col items-center justify-center p-4 text-[var(--foreground)]">
      <TahoeBackdrop />

      {/* Top-Right Appearance Controls */}
      <div className="fixed right-4 top-4 z-20 flex items-center gap-2">
        <LanguageSwitcher />
        <WallpaperSwitcher />
        <GlassDropdown>
          <GlassDropdownTrigger asChild>
            <GlassButton variant="glass" size="icon" aria-label={t('theme.appearance')}>
              {resolvedTheme === 'dark' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </GlassButton>
          </GlassDropdownTrigger>
          <GlassDropdownContent align="end">
            <GlassDropdownLabel>{t('theme.appearance')}</GlassDropdownLabel>
            <GlassDropdownItem onClick={() => handleThemeSelect('light')}>
              <Sun className="h-4 w-4 text-[var(--muted-foreground)]" />
              <span className="flex-1">{t('theme.light')}</span>
              {theme === 'light' && (
                <span className="text-xs font-medium text-[var(--primary)]">
                  {t('common.active')}
                </span>
              )}
            </GlassDropdownItem>
            <GlassDropdownItem onClick={() => handleThemeSelect('dark')}>
              <Moon className="h-4 w-4 text-[var(--muted-foreground)]" />
              <span className="flex-1">{t('theme.dark')}</span>
              {theme === 'dark' && (
                <span className="text-xs font-medium text-[var(--primary)]">
                  {t('common.active')}
                </span>
              )}
            </GlassDropdownItem>
            <GlassDropdownItem onClick={() => handleThemeSelect('system')}>
              <Laptop className="h-4 w-4 text-[var(--muted-foreground)]" />
              <span className="flex-1">{t('theme.system')}</span>
              {theme === 'system' && (
                <span className="text-xs font-medium text-[var(--primary)]">
                  {t('common.active')}
                </span>
              )}
            </GlassDropdownItem>
          </GlassDropdownContent>
        </GlassDropdown>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        <GlassCard padding="lg" className="space-y-6 rounded-[28px]">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2a93ff] to-[#005ecb] text-white shadow-[0_8px_22px_rgba(0,113,227,0.38),inset_0_1px_0_rgba(255,255,255,0.45)]">
              <Layers className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-semibold tracking-tight text-[var(--foreground)]">
                  saas-api
                </h1>
                <GlassBadge tone="info" showIcon={false}>
                  Control Plane
                </GlassBadge>
              </div>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                {tx(
                  'Orkestrator Multi-Tenant SaaS Logistik',
                  'Logistics SaaS Multi-Tenant Orchestrator',
                )}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">{tx('Email Admin', 'Admin Email')}</Label>
              <GlassInput
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@msi.local"
                leadingIcon={<Mail className="h-4 w-4" />}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <GlassInput
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                leadingIcon={<Lock className="h-4 w-4" />}
              />
            </div>

            <GlassButton
              type="submit"
              variant="primary"
              size="lg"
              className="mt-2 w-full"
              disabled={loading}
            >
              {loading
                ? tx('Memverifikasi...', 'Verifying...')
                : tx('Masuk ke Control Plane', 'Sign In to Control Plane')}
              <ArrowRight className="h-4 w-4" />
            </GlassButton>
          </form>

          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--muted-foreground)]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" /> Vitra Liquid Glass
            </span>
            <span className="max-w-[200px] truncate font-mono text-[11px]">
              {import.meta.env.VITE_API_BASE_URL || 'localhost:9061'}
            </span>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  )
}
