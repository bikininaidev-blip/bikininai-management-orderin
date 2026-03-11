# Management Orderin - Secure Cloud Run Deploy

This project serves the frontend (`dist`) and a backend proxy (`/api-proxy/**`) for Gemini API calls.

## Project Structure

- `backend/` = Express backend + Gemini proxy.
- Root app = frontend (Vite + React).

## Local Development

Install dependencies:

```powershell
npm install
npm --prefix ./backend install
```

Run frontend only:

```powershell
npm run dev:frontend
```

Run backend only:

```powershell
npm run dev:backend
```

Backend defaults to `http://localhost:3001` in local development.

Run both together:

```powershell
npm run dev:all
```

Security model:
- Browser bundle contains only public `VITE_*` values.
- `GEMINI_API_KEY` is injected at runtime from Secret Manager.
- Frontend AI import now calls `/api-proxy` (no browser-side API key).

## Prerequisites

- [Google Cloud SDK / gcloud CLI](https://cloud.google.com/sdk/docs/install)
- Access to your GCP project with permissions for:
  - Cloud Run
  - Cloud Build
  - Artifact Registry
  - Secret Manager
- IAM policy binding

## Demo Data Seeder

Untuk mengisi data demo otomatis (katalog, paket, grup opsi, kategori, layout meja, staff, jadwal shift, order):

```powershell
npm run seed:demo
```

Jika akun Anda butuh login Supabase (anon key + RLS), jalankan dengan credential:

```powershell
npm run seed:demo -- --email your@email.com --password "your-password" --businessId BIZ-XXX
```

Opsional target spesifik:

```powershell
npm run seed:demo -- --businessId BIZ-XXX --outletId OUT-XXX
```

Untuk multiple outlet sekaligus:

```powershell
npm run seed:demo -- --businessId BIZ-XXX --outletIds OUT-001,OUT-002,OUT-003
```

Lihat daftar business yang terlihat oleh credential saat ini:

```powershell
npm run seed:demo -- --list-businesses --email your@email.com --password "your-password"
```

```powershell
npm run seed:demo -- --email your@email.com --password "your-password" --businessId BIZ-XXX --outletIds OUT-001
```

## Daily Demo Order Cron (Cloud Scheduler)

Endpoint ini akan membuat demo order harian (random 10-20 default) untuk semua baris aktif di tabel target.

### 1) Buat tabel target + log

Jalankan SQL ini di Supabase SQL Editor:

- `docs/sql/20260307_demo_order_scheduler.sql`

### 2) Isi target business/outlet yang ingin dijalankan

Contoh:

```sql
insert into public.demo_order_seed_targets
  (business_id, outlet_id, min_orders_per_day, max_orders_per_day, is_active, notes)
values
  ('YOUR-BUSINESS-ID', 'YOUR-OUTLET-ID', 10, 20, true, 'Daily demo orders');
```

Semua item aktif di tabel ini akan dieksekusi pada cron harian.

### 3) Deploy runtime env + secret baru

Tambahkan nilai ini ke `.env.deploy`:

- `SUPABASE_SERVICE_ROLE_KEY`
- `CRON_SHARED_SECRET`
- `DEMO_ORDER_SEED_TIMEZONE=Asia/Jakarta`

Lalu deploy ulang:

```powershell
npm run deploy:cloudrun:secure
```

### 4) Cloud Scheduler setup (06:00 GMT+7 setiap hari)

Endpoint cron:

- `POST /internal/cron/demo-order-seed`
- Header wajib: `x-cron-secret: <CRON_SHARED_SECRET>`

Contoh membuat job:

```powershell
gcloud scheduler jobs create http orderin-demo-order-seed `
  --project <PROJECT_ID> `
  --location asia-southeast1 `
  --schedule "0 6 * * *" `
  --time-zone "Asia/Jakarta" `
  --uri "https://<CLOUD_RUN_URL>/internal/cron/demo-order-seed" `
  --http-method POST `
  --headers "x-cron-secret=<CRON_SHARED_SECRET>,Content-Type=application/json" `
  --message-body "{}"
```

Manual trigger:

```powershell
gcloud scheduler jobs run orderin-demo-order-seed --location asia-southeast1 --project <PROJECT_ID>
```

Log hasil bisa dicek di:

- `public.demo_order_seed_logs`

## Xendit Disbursement (Cloud Scheduler + Webhook)

Flow ini membuat ringkasan payout per outlet dari order Xendit yang belum disburse, membuat payout ke Xendit, lalu mengunci status final via webhook.

### 1) Buat tabel disbursement + seed bank channel

Jalankan SQL ini di Supabase SQL Editor:

- `docs/sql/20260307_xendit_disbursement.sql`

### 2) Setup pengaturan rekening dari UI

Masuk ke:

- `/app/disbursement/pengaturan` untuk set bank channel + nomor rekening + nama pemilik.
- `/app/disbursement/riwayat` untuk lihat log/status.

### 3) Tambahkan secret/env runtime

Tambahkan di `.env.deploy`:

- `XENDIT_SECRET_KEY`
- `JUALIN_FORWARD_SHARED_SECRET`
- `DISBURSEMENT_TIMEZONE=Asia/Jakarta`
- `XENDIT_BASE_URL=https://api.xendit.co`

Deploy ulang setelah update env:

```powershell
npm run deploy:cloudrun:secure
```

### 4) Cloud Scheduler setup (23:55 GMT+7 setiap hari)

Endpoint cron:

- `POST /internal/cron/disbursement-run`
- Header wajib: `x-cron-secret: <CRON_SHARED_SECRET>`

Contoh membuat job:

```powershell
gcloud scheduler jobs create http orderin-disbursement-run `
  --project <PROJECT_ID> `
  --location asia-southeast1 `
  --schedule "55 23 * * *" `
  --time-zone "Asia/Jakarta" `
  --uri "https://<CLOUD_RUN_URL>/internal/cron/disbursement-run" `
  --http-method POST `
  --headers "x-cron-secret=<CRON_SHARED_SECRET>,Content-Type=application/json" `
  --message-body "{}"
```

Manual trigger:

```powershell
gcloud scheduler jobs run orderin-disbursement-run --location asia-southeast1 --project <PROJECT_ID>
```

### 5) Webhook forward dari Jualin ke Orderin

Orderin menerima webhook di:

- `POST /webhooks/xendit/payouts`

Header wajib untuk forwarding:

- `x-jualin-secret: <JUALIN_FORWARD_SHARED_SECRET>`

Panduan forwarding lengkap ada di:

- `docs/payment/jualin-webhook-forwarding.md`

## Secure Deploy (Recommended)

This repo includes:
- `scripts/deploy-cloudrun-secure.ps1`
- `.env.deploy.example`

### 1) Prepare deployment env file

```powershell
Copy-Item .env.deploy.example .env.deploy
```

Fill `.env.deploy` with your real values.

### 2) Deploy

```powershell
npm run deploy:cloudrun:secure
```

Or with explicit parameters:

```powershell
npm run deploy:cloudrun:secure -- -ProjectId gen-lang-client-0945033694 -Region asia-southeast1 -Repository bikinin-repo -ServiceName management-orderin
```

### 3) Optional: Require authenticated access

```powershell
npm run deploy:cloudrun:secure -- -RequireAuth
```

## What the secure script does

1. Enables required Google APIs.
2. Ensures Artifact Registry repository exists.
3. Ensures Cloud Run runtime service account exists.
4. Grants runtime service account `roles/secretmanager.secretAccessor`.
5. Writes runtime secrets (`OR_GEMINI_API_KEY`, `OR_SUPABASE_SERVICE_ROLE_KEY`, `CRON_SHARED_SECRET`, `OR_XENDIT_SECRET_KEY`, `OR_JUALIN_FORWARD_SHARED_SECRET`) to Secret Manager.
6. Builds image with Cloud Build using only public build args.
7. Deploys Cloud Run with runtime env (`SUPABASE_URL`, timezone) and required secrets.

## Important Notes

- `.env*` files are excluded from Docker and Cloud Build upload via `.dockerignore` and `.gcloudignore`.
- Keep `VITE_*` values only for data that is safe to be public in frontend code.
- Rotate any API keys that were previously exposed in old scripts or committed files.
