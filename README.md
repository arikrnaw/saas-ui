# saas-ui — Logistics SaaS Control Plane

UI Control Plane untuk **saas-api** (`logistics-saas-api`) dengan sistem desain **Vitra — Liquid Glass Admin**.

## Menjalankan Lokal

```bash
npm install
npm run dev       # http://localhost:5176
npm run build     # tsc -b && vite build
```

Pastikan `saas-api` berjalan sesuai `.env` (default `http://localhost:9061/api/v1`).

## Modul
- **Auth**: Login JWT + auto-refresh (`/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/me`)
- **Dashboard**: Readiness (`PostgreSQL`, `RabbitMQ`, `Redis`), versi schema `logistics-api`, kapasitas PG Cluster, dan Live Provisioning Timeline
- **Clients & Tenant DBs**: Create/edit client, suspend/activate, DB Ops (`rotate-db-password`, `repair-permissions`, `backups`, `move`, `reveal-system-user`, `reset-system-user`, `deprovision`), histori Subscriptions (`/clients/:id/subscriptions`, `/subscriptions/:id`), Jobs, dan Audit Logs
- **PostgreSQL Clusters**: Registry cluster berbasis `admin_secret_ref`, konfigurasi pooler (`PgBouncer`), dan test connection via worker
- **Plans**: Paket langganan (`max_users`, `max_shipments_per_month`, `features` JSON, `price_monthly`, `is_default`)
- **Provisioning Jobs**: Live step inspector + Retry / Cleanup & Rerun / Cleanup Saja
- **Migrations**: Status versi schema `logistics-api` & rollout migrasi ke semua tenant aktif
- **Backups**: Backup lengkap DB tenant ke Nextcloud (`POST /clients/:id/backups`), daftar & detail backup (jumlah baris per tabel, lokasi Nextcloud, sha256, riwayat restore), restore ke cluster lain (`POST /backups/:id/restore`, superadmin; aplikasi baru pindah setelah DB baru lolos tes koneksi), dan hapus backup (`DELETE /backups/:id`). Juga tersedia sebagai tab **Backups** di detail client
- **Admin Users** (`superadmin`): CRUD admin & Reset Password
- **Settings**: Profil sesi admin & kustomisasi tampilan Vitra Liquid Glass (tema Light/Dark/System, wallpaper HD + upload foto kustom, Background Darkness, Glass Refraction, dan Table Density)
