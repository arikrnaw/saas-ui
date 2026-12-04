export interface ApiMeta {
  request_id?: string
  page?: number
  limit?: number
  total?: number
  total_pages?: number
}

export interface ApiEnvelope<T> {
  success: boolean
  data: T
  meta?: ApiMeta
}

export interface AdminUser {
  id: string
  email: string
  name: string
  role: 'superadmin' | 'operator' | 'viewer'
  is_active: boolean
  last_login_at?: string | null
  created_at?: string
  updated_at?: string
}

export interface LoginResponse {
  token_type: string
  access_token: string
  expires_in: number
  refresh_token: string
  refresh_expires_in: number
  admin: Pick<AdminUser, 'id' | 'email' | 'name' | 'role'>
}

export interface HealthReadiness {
  status: 'ok' | 'degraded'
  postgres: 'up' | 'down'
  rabbitmq: 'up' | 'down'
  redis: 'up' | 'down'
  uptime_seconds: number
}

export interface DbCluster {
  id: string
  name: string
  host: string
  port: number
  pooler_host?: string | null
  pooler_port?: number | null
  admin_secret_ref: string
  max_tenants: number
  tenant_count: number
  free_slots?: number
  usage_percent?: number
  status: 'active' | 'full' | 'maintenance' | 'disabled'
  is_default: boolean
  created_at: string
  updated_at?: string
}

export interface Plan {
  id: string
  code: string
  name: string
  max_users?: number | null
  max_shipments_per_month?: number | null
  features: Record<string, unknown>
  price_monthly: string | number
  is_active: boolean
  is_default: boolean
  created_at: string
  updated_at?: string
}

export type SubscriptionStatus = 'trial' | 'active' | 'past_due' | 'expired' | 'cancelled'

export interface SubscriptionItem {
  id: string
  client_id?: string
  plan_id: string
  plan_code: string
  plan_name: string
  status: SubscriptionStatus
  start_date: string
  end_date?: string | null
  trial_end_date?: string | null
  auto_renew: boolean
  notes?: string | null
  created_at?: string
}

export interface ClientDbSummary {
  id?: string
  client_id?: string
  cluster_id: string
  cluster_name: string
  cluster_host?: string
  host?: string
  port?: number
  pooler_host?: string | null
  pooler_port?: number | null
  db_name: string
  db_owner_username: string
  db_app_username: string
  system_user_username?: string
  schema_version?: string | null
  pool_max: number
  provisioned_at?: string | null
  password_rotated_at?: string | null
  dropped_at?: string | null
}

export type ClientStatus =
  | 'provisioning'
  | 'provisioning_failed'
  | 'active'
  | 'suspended'
  | 'migrating'
  | 'deprovisioning'
  | 'deleted'

export interface ClientItem {
  id: string
  client_code: string
  name: string
  legal_name?: string | null
  email?: string | null
  phone?: string | null
  address?: string | null
  npwp?: string | null
  status: ClientStatus
  status_reason?: string | null
  settings: Record<string, unknown>
  // Joined summary fields on POST /clients/list
  cluster_id?: string | null
  db_name?: string | null
  schema_version?: string | null
  provisioned_at?: string | null
  subscription_status?: SubscriptionStatus | null
  subscription_end_date?: string | null
  plan_code?: string | null
  // Nested detail fields on GET /clients/:id
  subscription?: SubscriptionItem | null
  db?: ClientDbSummary | null
  last_job?: ProvisioningJob | null
  created_at: string
  updated_at?: string
}

export interface ProvisioningStep {
  id: string
  job_id: string
  step_order: number
  step_name: string
  executor: string
  status: string
  attempt: number
  message?: string | null
  error_message?: string | null
  error_detail?: unknown
  http_status?: number | null
  response_body?: unknown
  started_at?: string | null
  finished_at?: string | null
}

export interface ProvisioningJob {
  id: string
  client_id: string
  client_code?: string
  client_name?: string
  client?: { id: string; client_code: string; name: string; status: string }
  rollout_id?: string | null
  parent_job_id?: string | null
  type: string
  status: string
  mode?: string
  failed_step?: string | null
  error_message?: string | null
  error_detail?: unknown
  worker_id?: string | null
  attempt?: number
  queued_at: string
  started_at?: string | null
  finished_at?: string | null
  steps?: ProvisioningStep[]
}

export interface AuditLogItem {
  id: string
  actor_type: string
  actor_id?: string | null
  action: string
  target_type?: string | null
  target_id?: string | null
  ip_address?: string | null
  before?: unknown
  after?: unknown
  created_at: string
}

export interface MigrationStatusResponse {
  logistics_api?: {
    latest_version?: string
    latest?: string
    schema_version?: string
    error?: unknown
  }
  tenants_by_schema_version: Array<{
    schema_version: string | null
    tenants: number
  }>
}

export interface MigrationRollout {
  id: string
  target_version: string
  total_tenants: number
  success_count: number
  failed_count: number
  status: string
  created_at: string
  finished_at?: string | null
}

export type BackupStatus = 'pending' | 'running' | 'ready' | 'failed'

/** Backup lengkap DB tenant (pg_dump) yang disimpan saas-worker di Nextcloud */
export interface TenantBackup {
  id: string
  client_id: string
  client_code: string
  client_name: string
  job_id?: string | null
  /** Server asal saat backup dibuat (bisa beda dengan cluster client saat ini) */
  cluster_id?: string | null
  cluster_name?: string | null
  cluster_host?: string | null
  db_name: string
  status: BackupStatus
  storage: string
  remote_path?: string | null
  file_name: string
  size_bytes?: number | null
  sha256?: string | null
  format: string
  schema_version?: string | null
  server_version?: string | null
  pg_dump_version?: string | null
  total_rows?: number | null
  note?: string | null
  error_message?: string | null
  started_at?: string | null
  finished_at?: string | null
  last_restored_at?: string | null
  created_at: string
  created_by?: string | null
  updated_at?: string
}

export interface BackupRestoreHistoryItem {
  job_id: string
  status: string
  source_cluster_id?: string | null
  target_cluster_id?: string | null
  failed_step?: string | null
  error_message?: string | null
  requested_by?: string | null
  queued_at: string
  finished_at?: string | null
}

export interface TenantBackupDetail extends TenantBackup {
  /** Jumlah baris per tabel dari snapshot yang sama dengan pg_dump */
  table_counts?: Record<string, number> | null
  backup_job?: {
    id: string
    status: string
    failed_step?: string | null
    error_message?: string | null
    queued_at: string
    finished_at?: string | null
  } | null
  restores: BackupRestoreHistoryItem[]
}

export interface BackupAccepted {
  client_id: string
  backup_id: string
  file_name: string
  job_id: string
  job_type: 'backup'
  job_status: string
}

export interface RestoreAccepted {
  client_id: string
  job_id: string
  job_type: 'restore_backup'
  job_status: string
  backup_id: string
  backup_created_at: string
  source_cluster_id: string
  target_cluster: { id: string; name: string }
  warning?: string
}
