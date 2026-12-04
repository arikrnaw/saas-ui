import axios from 'axios'
import { apiClient } from '@/lib/axios'
import type {
  AdminUser,
  ApiEnvelope,
  AuditLogItem,
  BackupAccepted,
  ClientDbSummary,
  ClientItem,
  DbCluster,
  HealthReadiness,
  LoginResponse,
  MigrationRollout,
  MigrationStatusResponse,
  Plan,
  ProvisioningJob,
  RestoreAccepted,
  SubscriptionItem,
  TenantBackup,
  TenantBackupDetail,
} from '@/types/api'

const ROOT_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:9061/api/v1')
  .replace(/\/+$/, '')
  .replace(/\/api\/v1$/, '')

export const healthApi = {
  ready: async (): Promise<HealthReadiness> => {
    const res = await axios.get<ApiEnvelope<HealthReadiness>>(`${ROOT_URL}/health/ready`, {
      timeout: 5000,
      validateStatus: () => true,
    })
    return res.data?.data ?? {
      status: 'degraded',
      postgres: 'down',
      rabbitmq: 'down',
      redis: 'down',
      uptime_seconds: 0,
    }
  },
}

export const authApi = {
  login: async (body: { email: string; password: string }) => {
    const { data } = await apiClient.post<ApiEnvelope<LoginResponse>>('/auth/login', body)
    return data.data
  },
  logout: async (refreshToken: string) => {
    await apiClient.post('/auth/logout', { refresh_token: refreshToken })
  },
  me: async () => {
    const { data } = await apiClient.get<ApiEnvelope<AdminUser>>('/auth/me')
    return data.data
  },
}

export const clustersApi = {
  list: async (body: Record<string, unknown> = {}) => {
    const { data } = await apiClient.post<ApiEnvelope<DbCluster[]>>('/clusters/list', body)
    return data
  },
  create: async (body: Record<string, unknown>) => {
    const { data } = await apiClient.post<ApiEnvelope<DbCluster>>('/clusters', body)
    return data.data
  },
  update: async (id: string, body: Record<string, unknown>) => {
    const { data } = await apiClient.patch<ApiEnvelope<DbCluster>>(`/clusters/${id}`, body)
    return data.data
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(
      `/clusters/${id}`,
    )
    return data.data
  },
  testConnection: async (id: string) => {
    const { data } = await apiClient.post<
      ApiEnvelope<{ ok?: boolean; connected?: boolean; latency_ms?: number; message?: string; error?: string }>
    >(`/clusters/${id}/test-connection`)
    return data.data
  },
}

export const plansApi = {
  list: async (body: Record<string, unknown> = {}) => {
    const { data } = await apiClient.post<ApiEnvelope<Plan[]>>('/plans/list', body)
    return data
  },
  create: async (body: Record<string, unknown>) => {
    const { data } = await apiClient.post<ApiEnvelope<Plan>>('/plans', body)
    return data.data
  },
  update: async (id: string, body: Record<string, unknown>) => {
    const { data } = await apiClient.patch<ApiEnvelope<Plan>>(`/plans/${id}`, body)
    return data.data
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(
      `/plans/${id}`,
    )
    return data.data
  },
}

export const clientsApi = {
  list: async (body: Record<string, unknown> = { page: 1, limit: 50 }) => {
    const { data } = await apiClient.post<ApiEnvelope<ClientItem[]>>('/clients/list', body)
    return data
  },
  detail: async (id: string) => {
    const { data } = await apiClient.get<ApiEnvelope<ClientItem>>(`/clients/${id}`)
    return data.data
  },
  dbConfig: async (id: string) => {
    const { data } = await apiClient.get<ApiEnvelope<ClientDbSummary>>(`/clients/${id}/db-config`)
    return data.data
  },
  create: async (body: Record<string, unknown>) => {
    const { data } = await apiClient.post<
      ApiEnvelope<{ client: ClientItem; job_id: string; job_status: string }>
    >('/clients', body)
    return data.data
  },
  update: async (id: string, body: Record<string, unknown>) => {
    const { data } = await apiClient.patch<ApiEnvelope<ClientItem>>(`/clients/${id}`, body)
    return data.data
  },
  updateStatus: async (id: string, body: { status: 'active' | 'suspended'; reason?: string }) => {
    const { data } = await apiClient.patch<ApiEnvelope<ClientItem>>(`/clients/${id}/status`, body)
    return data.data
  },
  rotatePassword: async (id: string) => {
    const { data } = await apiClient.post(`/clients/${id}/rotate-db-password`)
    return data.data
  },
  repairPermissions: async (id: string) => {
    const { data } = await apiClient.post(`/clients/${id}/repair-permissions`)
    return data.data
  },
  moveTenant: async (
    id: string,
    body: { target_cluster_id: string; confirm_client_code: string },
  ) => {
    const { data } = await apiClient.post(`/clients/${id}/move`, body)
    return data.data
  },
  revealSystemUser: async (id: string) => {
    const { data } = await apiClient.post<
      ApiEnvelope<{ client_code: string; username: string; password: string }>
    >(`/clients/${id}/reveal-system-user`)
    return data.data
  },
  resetSystemUser: async (id: string) => {
    const { data } = await apiClient.post(`/clients/${id}/reset-system-user`)
    return data.data
  },
  deprovision: async (id: string, body: { confirm_client_code: string; backup: boolean }) => {
    const { data } = await apiClient.post(`/clients/${id}/deprovision`, body)
    return data.data
  },
  jobs: async (id: string, body: Record<string, unknown> = { page: 1, limit: 20 }) => {
    const { data } = await apiClient.post<ApiEnvelope<ProvisioningJob[]>>(
      `/clients/${id}/jobs`,
      body,
    )
    return data
  },
  auditLogs: async (id: string, body: Record<string, unknown> = { page: 1, limit: 20 }) => {
    const { data } = await apiClient.post<ApiEnvelope<AuditLogItem[]>>(
      `/clients/${id}/audit-logs`,
      body,
    )
    return data
  },
}

export const subscriptionsApi = {
  listByClient: async (clientId: string) => {
    const { data } = await apiClient.get<ApiEnvelope<SubscriptionItem[]>>(
      `/clients/${clientId}/subscriptions`,
    )
    return data.data
  },
  create: async (clientId: string, body: Record<string, unknown>) => {
    const { data } = await apiClient.post<ApiEnvelope<SubscriptionItem>>(
      `/clients/${clientId}/subscriptions`,
      body,
    )
    return data.data
  },
  update: async (id: string, body: Record<string, unknown>) => {
    const { data } = await apiClient.patch<ApiEnvelope<SubscriptionItem>>(
      `/subscriptions/${id}`,
      body,
    )
    return data.data
  },
}

export const provisioningApi = {
  list: async (body: Record<string, unknown> = { page: 1, limit: 40 }) => {
    const { data } = await apiClient.post<ApiEnvelope<ProvisioningJob[]>>(
      '/provisioning-jobs/list',
      body,
    )
    return data
  },
  detail: async (id: string) => {
    const { data } = await apiClient.get<ApiEnvelope<ProvisioningJob>>(
      `/provisioning-jobs/${id}`,
    )
    return data.data
  },
  retry: async (id: string) => {
    const { data } = await apiClient.post(`/provisioning-jobs/${id}/retry`)
    return data.data
  },
  cleanupAndRerun: async (id: string) => {
    const { data } = await apiClient.post(`/provisioning-jobs/${id}/cleanup-and-rerun`)
    return data.data
  },
  cleanup: async (id: string) => {
    const { data } = await apiClient.post(`/provisioning-jobs/${id}/cleanup`)
    return data.data
  },
}

export const migrationsApi = {
  status: async () => {
    const { data } = await apiClient.get<ApiEnvelope<MigrationStatusResponse>>(
      '/migrations/status',
    )
    return data.data
  },
  rollouts: async (body: Record<string, unknown> = { page: 1, limit: 20 }) => {
    const { data } = await apiClient.post<ApiEnvelope<MigrationRollout[]>>(
      '/migrations/rollouts',
      body,
    )
    return data
  },
  rollout: async (body: { client_ids?: string[]; target?: string }) => {
    const { data } = await apiClient.post('/migrations/rollout', body)
    return data.data
  },
  retryFailed: async (id: string) => {
    const { data } = await apiClient.post(`/migrations/rollouts/${id}/retry-failed`)
    return data.data
  },
}

export const backupsApi = {
  /** Backup lengkap DB client ke Nextcloud (job `backup`). Aplikasi client tetap berjalan. */
  create: async (clientId: string, body: { note?: string } = {}) => {
    const { data } = await apiClient.post<ApiEnvelope<BackupAccepted>>(
      `/clients/${clientId}/backups`,
      body,
    )
    return data.data
  },
  listByClient: async (clientId: string, body: Record<string, unknown> = { page: 1, limit: 20 }) => {
    const { data } = await apiClient.post<ApiEnvelope<TenantBackup[]>>(
      `/clients/${clientId}/backups/list`,
      body,
    )
    return data
  },
  list: async (body: Record<string, unknown> = { page: 1, limit: 20 }) => {
    const { data } = await apiClient.post<ApiEnvelope<TenantBackup[]>>('/backups/list', body)
    return data
  },
  detail: async (id: string) => {
    const { data } = await apiClient.get<ApiEnvelope<TenantBackupDetail>>(`/backups/${id}`)
    return data.data
  },
  /** Pulihkan ke cluster lain (job `restore_backup`); pindah ke DB baru hanya bila tes koneksi lolos */
  restore: async (id: string, body: { target_cluster_id: string; confirm_client_code: string }) => {
    const { data } = await apiClient.post<ApiEnvelope<RestoreAccepted>>(
      `/backups/${id}/restore`,
      body,
    )
    return data.data
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete<
      ApiEnvelope<{ id: string; deleted: boolean; file?: { deleted?: boolean; remote_path?: string } | null }>
    >(`/backups/${id}`, { timeout: 70000 })
    return data.data
  },
}

export const adminUsersApi = {
  list: async (body: Record<string, unknown> = { page: 1, limit: 50 }) => {
    const { data } = await apiClient.post<ApiEnvelope<AdminUser[]>>('/admin-users/list', body)
    return data
  },
  create: async (body: { email: string; name: string; password: string; role: string }) => {
    const { data } = await apiClient.post<ApiEnvelope<AdminUser>>('/admin-users', body)
    return data.data
  },
  update: async (id: string, body: Record<string, unknown>) => {
    const { data } = await apiClient.patch<ApiEnvelope<AdminUser>>(`/admin-users/${id}`, body)
    return data.data
  },
  resetPassword: async (id: string, password: string) => {
    const { data } = await apiClient.post(`/admin-users/${id}/reset-password`, { password })
    return data.data
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(
      `/admin-users/${id}`,
    )
    return data.data
  },
}
