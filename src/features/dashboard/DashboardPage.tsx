import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowUpRight,
  Building2,
  Database,
  GitBranch,
  HeartPulse,
  Package,
  Plus,
  Server,
} from 'lucide-react'
import {
  clientsApi,
  clustersApi,
  healthApi,
  migrationsApi,
  plansApi,
  provisioningApi,
} from '@/services/api'
import { useI18n } from '@/i18n'
import { PageHeader } from '@/components/shared/page-header'
import { StatusBadge } from '@/components/shared/status-badge'
import { GlassButton, GlassCard } from '@/components/glass/glass-surfaces'
import {
  GlassBadge,
  GlassEmptyState,
  GlassSkeleton,
  GlassStatCard,
} from '@/components/glass/glass-data-display'
import { formatDate } from '@/lib/utils'

export function DashboardPage() {
  const { tx } = useI18n()
  const healthQ = useQuery({
    queryKey: ['health-ready'],
    queryFn: healthApi.ready,
    refetchInterval: 15000,
  })
  const clientsQ = useQuery({
    queryKey: ['clients', 'summary'],
    queryFn: () => clientsApi.list({ page: 1, limit: 10 }),
  })
  const plansQ = useQuery({
    queryKey: ['plans'],
    queryFn: () => plansApi.list({}),
  })
  const clustersQ = useQuery({
    queryKey: ['clusters'],
    queryFn: () => clustersApi.list({}),
  })
  const migStatusQ = useQuery({
    queryKey: ['migrations-status'],
    queryFn: () => migrationsApi.status(),
  })
  const jobsQ = useQuery({
    queryKey: ['jobs', 'recent'],
    queryFn: () => provisioningApi.list({ page: 1, limit: 6 }),
    refetchInterval: 8000,
  })

  const health = healthQ.data
  const clientsTotal = clientsQ.data?.meta?.total ?? clientsQ.data?.data?.length ?? 0
  const plans = plansQ.data?.data || []
  const clusters = clustersQ.data?.data || []
  const jobs = jobsQ.data?.data || []
  const migStatus = migStatusQ.data

  const totalTenantDbs = clusters.reduce((acc, c) => acc + (c.tenant_count || 0), 0)
  const activeJobs = jobs.filter((j) =>
    ['queued', 'running', 'rolling_back'].includes(j.status),
  ).length
  const latestSchema =
    migStatus?.logistics_api?.latest_version ||
    migStatus?.logistics_api?.latest ||
    migStatus?.logistics_api?.schema_version

  return (
    <div className="space-y-6">
      <PageHeader
        meta={tx('Control Plane SaaS Logistik', 'Logistics SaaS Control Plane')}
        title={tx('Ringkasan Control Plane', 'Control Plane Overview')}
        description={tx(
          'Pantau kesehatan saas-api, tenant database logistics-api, kapasitas cluster PostgreSQL, dan antrean provisioning secara live.',
          'Monitor saas-api health, logistics-api tenant databases, PostgreSQL cluster capacity, and live provisioning queues.',
        )}
        actions={
          <>
            <GlassButton variant="glass" size="sm" asChild>
              <Link to="/migrations">
                <GitBranch className="h-3.5 w-3.5" />
                {tx('Migrasi', 'Migrations')}
              </Link>
            </GlassButton>
            <GlassButton variant="primary" size="sm" asChild>
              <Link to="/clients">
                <Plus className="h-3.5 w-3.5" />
                {tx('Klien Baru', 'New Client')}
              </Link>
            </GlassButton>
          </>
        }
      />

      {/* Row 1: 4 Vitra KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassStatCard
          title={tx('Total Klien', 'Total Clients')}
          value={clientsTotal}
          subtitle={tx('Organisasi tenant logistics-api', 'logistics-api tenant organizations')}
          badge={<StatusBadge status="active" label="Multi-Tenant" />}
          icon={<Building2 className="h-5 w-5" />}
          sparkline={[4, 6, 8, 9, 11, Math.max(clientsTotal, 1)]}
          sparklineId="clients"
          accent="blue"
          footer={
            <div className="flex items-center justify-between text-xs">
              <Link
                to="/clients"
                className="inline-flex items-center gap-1 font-medium text-[var(--primary)] hover:underline"
              >
                {tx('Kelola Klien', 'Manage Clients')} <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/provisioning-jobs"
                className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              >
                Jobs
              </Link>
            </div>
          }
        />

        <GlassStatCard
          title={tx('Database Tenant', 'Tenant Databases')}
          value={totalTenantDbs}
          subtitle={tx(
            `Tersebar di ${clusters.length} cluster PG`,
            `Distributed across ${clusters.length} PG cluster${clusters.length === 1 ? '' : 's'}`,
          )}
          badge={
            <StatusBadge
              status="info"
              label={`${clusters.length} Cluster${clusters.length === 1 ? '' : 's'}`}
            />
          }
          icon={<Database className="h-5 w-5" />}
          sparkline={[5, 7, 8, 12, 14, Math.max(totalTenantDbs, 1)]}
          sparklineId="dbs"
          accent="indigo"
          footer={
            <div className="flex items-center justify-between text-xs">
              <Link
                to="/clusters"
                className="inline-flex items-center gap-1 font-medium text-[var(--primary)] hover:underline"
              >
                {tx('Cluster PG', 'PG Clusters')} <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/migrations"
                className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              >
                Rollout
              </Link>
            </div>
          }
        />

        <GlassStatCard
          title={tx('Paket Langganan', 'Subscription Plans')}
          value={plans.length}
          subtitle={tx(
            `${plans.filter((p) => p.is_active).length} paket aktif`,
            `${plans.filter((p) => p.is_active).length} active plans`,
          )}
          badge={<StatusBadge status="active" label={tx('Aktif', 'Active')} />}
          icon={<Package className="h-5 w-5" />}
          sparkline={[1, 2, 3, 3, 4, Math.max(plans.length, 1)]}
          sparklineId="plans"
          accent="emerald"
          footer={
            <div className="flex items-center justify-between text-xs">
              <Link
                to="/plans"
                className="inline-flex items-center gap-1 font-medium text-[var(--primary)] hover:underline"
              >
                Kelola Plans <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <span className="font-mono text-[11px] text-[var(--muted-foreground)]">
                {plans.find((p) => p.is_default)?.code || '—'}
              </span>
            </div>
          }
        />

        <GlassStatCard
          title="Provisioning Queue"
          value={activeJobs}
          subtitle="Auto-refresh setiap 8 detik"
          badge={
            <StatusBadge
              status={activeJobs > 0 ? 'running' : 'active'}
              label={activeJobs > 0 ? 'Running' : 'Idle'}
            />
          }
          icon={<Activity className="h-5 w-5" />}
          sparkline={[3, 2, 4, 1, 2, Math.max(activeJobs, 1)]}
          sparklineId="jobs"
          accent="amber"
          footer={
            <div className="flex items-center justify-between text-xs">
              <Link
                to="/provisioning-jobs"
                className="inline-flex items-center gap-1 font-medium text-[var(--primary)] hover:underline"
              >
                Live Log <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <span className="font-mono text-[11px] text-[var(--muted-foreground)]">
                {jobs.length} terbaru
              </span>
            </div>
          }
        />
      </div>

      {/* Row 2: Bento Grid — System Readiness & Schema Status (7 cols) + Live Timeline (5 cols) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <GlassCard padding="lg" className="space-y-5 xl:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold tracking-tight text-[var(--foreground)]">
                System Readiness &amp; Logistics API
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                Status koneksi saas-api ke PostgreSQL, RabbitMQ, Redis, dan versi schema tenant
              </p>
            </div>
            {health && <StatusBadge status={health.status} />}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { name: 'PostgreSQL', status: health?.postgres ?? 'pending', role: 'saas_core' },
              { name: 'RabbitMQ', status: health?.rabbitmq ?? 'pending', role: 'Job broker' },
              { name: 'Redis', status: health?.redis ?? 'pending', role: 'Tenant cache' },
            ].map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="glass-medallion flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--primary)]">
                    <HeartPulse className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                      {item.name}
                    </p>
                    <p className="truncate text-[11px] text-[var(--muted-foreground)]">
                      {item.role}
                    </p>
                  </div>
                </div>
                <StatusBadge status={item.status} />
              </div>
            ))}
          </div>

          <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Server className="h-4 w-4 text-[var(--primary)]" />
                <span className="font-display text-sm font-semibold text-[var(--foreground)]">
                  logistics-api Schema Versions
                </span>
              </div>
              <div className="flex items-center gap-2">
                <GlassBadge
                  tone={latestSchema ? 'info' : 'warning'}
                  showIcon={false}
                  className="font-mono"
                >
                  latest: {latestSchema || 'unreachable'}
                </GlassBadge>
                <Link
                  to="/migrations"
                  className="text-xs font-semibold text-[var(--primary)] hover:underline"
                >
                  Rollout &rarr;
                </Link>
              </div>
            </div>

            {migStatusQ.isLoading ? (
              <GlassSkeleton className="h-12 w-full" />
            ) : (migStatus?.tenants_by_schema_version || []).length === 0 ? (
              <p className="text-xs text-[var(--muted-foreground)]">
                Belum ada database tenant aktif yang tercatat versinya.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {(migStatus?.tenants_by_schema_version || []).map((v) => (
                  <div
                    key={String(v.schema_version)}
                    className="flex items-center justify-between py-2 text-xs first:pt-0 last:pb-0"
                  >
                    <span className="font-mono text-[var(--foreground)]">
                      {v.schema_version || 'unversioned'}
                    </span>
                    <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-solid)] px-2.5 py-0.5 font-mono font-semibold text-[var(--foreground)] tabular-nums">
                      {v.tenants} DB
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </GlassCard>

        <GlassCard padding="lg" className="space-y-4 xl:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold tracking-tight text-[var(--foreground)]">
                Live Provisioning Timeline
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                Auto-refresh tiap 8 detik
              </p>
            </div>
            <Link
              to="/provisioning-jobs"
              className="shrink-0 text-xs font-semibold text-[var(--primary)] hover:underline"
            >
              Semua job &rarr;
            </Link>
          </div>

          <div className="space-y-2.5">
            {jobsQ.isLoading && (
              <>
                <GlassSkeleton className="h-16 w-full" />
                <GlassSkeleton className="h-16 w-full" />
              </>
            )}

            {!jobsQ.isLoading && jobs.length === 0 && (
              <GlassEmptyState
                title="Antrean bersih"
                description="Belum ada job provisioning atau maintenance yang berjalan."
                icon={<Activity className="h-5 w-5" />}
              />
            )}

            {jobs.map((job) => (
              <Link
                key={job.id}
                to={`/provisioning-jobs?job=${job.id}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--foreground)]">
                    <span className="uppercase tracking-wide">{job.type}</span>
                    <span className="text-[var(--subtle-foreground)]">&bull;</span>
                    <span className="truncate font-mono text-[var(--primary)]">
                      {job.client_code || job.client_id}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                    {formatDate(job.queued_at)}
                  </div>
                </div>
                <StatusBadge status={job.status} />
              </Link>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Row 3: PostgreSQL Cluster Infrastructure */}
      <GlassCard padding="lg" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold tracking-tight text-[var(--foreground)]">
              PostgreSQL Cluster Capacity
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Distribusi database tenant lintas server cluster
            </p>
          </div>
          <Link
            to="/clusters"
            className="shrink-0 text-xs font-semibold text-[var(--primary)] hover:underline"
          >
            Kelola cluster &rarr;
          </Link>
        </div>

        {clustersQ.isLoading && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <GlassSkeleton className="h-28 w-full" />
            <GlassSkeleton className="h-28 w-full" />
            <GlassSkeleton className="h-28 w-full" />
          </div>
        )}

        {!clustersQ.isLoading && clusters.length === 0 && (
          <GlassEmptyState
            title="Belum ada PostgreSQL cluster"
            description="Tambahkan minimal satu server PostgreSQL untuk menampung database tenant."
            icon={<Database className="h-5 w-5" />}
            action={
              <GlassButton size="sm" variant="primary" asChild>
                <Link to="/clusters">Tambah Cluster</Link>
              </GlassButton>
            }
          />
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {clusters.map((c) => {
            const pct =
              c.usage_percent ??
              (c.max_tenants > 0 ? Math.min(100, Math.round((c.tenant_count / c.max_tenants) * 100)) : 0)
            return (
              <div
                key={c.id}
                className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="glass-medallion flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--primary)]">
                      <Database className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[var(--foreground)]">
                        {c.name}
                      </div>
                      <div className="truncate font-mono text-[11px] text-[var(--muted-foreground)]">
                        {c.host}:{c.port}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={c.status} />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium text-[var(--muted-foreground)] tabular-nums">
                    <span>
                      {c.tenant_count} / {c.max_tenants} tenants
                    </span>
                    <span className="font-mono text-[var(--foreground)]">{pct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--border-subtle)]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(pct, 2)}%` }}
                      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-[#0071e3] via-[#38bdf8] to-[#10b981]"
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </GlassCard>
    </div>
  )
}
