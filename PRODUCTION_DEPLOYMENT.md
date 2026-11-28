# ShieldCode — Production Deployment Guide
# دليل النشر الإنتاجي لمنصة ShieldCode (Next.js 16 + Supabase / Sovereign VPS)

> **Executive Summary | الملخص التنفيذي**
> This guide provides a complete, step-by-step operational runbook for deploying **ShieldCode** (Next.js 16 App Router) to production on **Vercel** or a **sovereign Linux VPS**, migrating the PostgreSQL database in the exact required order, transitioning cleanly from **Sandbox** mode to **Live** Algerian payment/telecom integrations, and verifying live readiness through `/api/v1/health/db`.
>
> يقدّم هذا الدليل خطوات عملية واضحة لنشر منصة **ShieldCode** في بيئة الإنتاج على **Vercel** أو على **خادم VPS سيادي**، مع ترتيب تنفيذ ملفات ترحيل قاعدة البيانات (SQL)، والانتقال من الوضع التجريبي (Sandbox) إلى التشغيل الحي (Live) مع البوابة المصرفية الجزائرية وخدمات الرسائل القصيرة والبريد، ثم التحقق النهائي عبر نقطة الفحص `/api/v1/health/db`.

---

## 1. Pre-Deployment Security & Environment Checklist
## 1. قائمة التحقق من المتغيرات البيئية والأمان قبل النشر

Copy `.env.example` to `.env.local` for local testing, or enter every variable below in **Vercel -> Project Settings -> Environment Variables** (or `/etc/shieldcode/.env` on VPS). **Never commit `.env.local` or real secrets to Git.**

انسخ ملف `.env.example` إلى `.env.local` للاختبار المحلي، أو أضف المتغيرات في لوحة تحكم **Vercel** أو ملف البيئة على الخادم. **يُمنع منعاً باتاً رفع أي مفاتيح حقيقية إلى Git.**

### A. Required Production Variables | المتغيرات الإلزامية للإنتاج

| Variable | Scope | Purpose (EN / AR) | How to Obtain / Generate |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client + Server | Supabase PostgreSQL project HTTPS URL / رابط مشروع Supabase | Supabase Dashboard → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client + Server | Public anon/publishable key / المفتاح العام لـ Supabase | Supabase Dashboard → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only** | Elevated server API key (bypasses RLS strictly on backend routes) / مفتاح الخادم الخاص (سري للغاية) | Supabase Dashboard → Settings → API |
| `VAULT_MASTER_KEY_HEX` | **Server-Only** | 64-hex-char (256-bit) master key for HS256 JWT signing, OTP HMAC-SHA256, and AES-256-GCM vault encryption / المفتاح الرئيسي لتوقيع الجلسات وتشفير الكلمات السرية | `openssl rand -hex 32` |
| `EDAHABIA_HMAC_KEY` | **Server-Only** | 64-hex-char HMAC-SHA256 secret for zero-exposure Edahabia blind indexing / مفتاح الفهرسة العمياء لبطاقات الذهبية | `openssl rand -hex 32` |
| `NEXT_PUBLIC_APP_URL` | Client + Server | Canonical HTTPS origin (e.g. `https://shieldcode.dz`, no trailing slash) / الرابط الرسمي للتطبيق | Your custom domain |

### B. Optional Integration Variables | المتغيرات الاختيارية للتكاملات

| Variable | Scope | Purpose (EN / AR) |
|---|---|---|
| `RESEND_API_KEY` | **Server-Only** | Resend API key for 6-digit Email OTP & checkout verification emails / مفتاح Resend لإرسال رموز التحقق ورسائل الدفع |
| `RESEND_FROM_EMAIL` | **Server-Only** | Verified sender address, e.g. `ShieldCode Security <no-reply@your-domain.dz>` / بريد المرسل الموثّق في Resend |
| `NEXT_PUBLIC_SHIELD_API_BASE` | Client | External Rust/Axum Sovereign Vault base URL for `/go/:hash` (leave empty if reverse-proxied on same origin) / رابط خادم Vault الخارجي (يُترك فارغاً عند استخدام Reverse Proxy على نفس النطاق) |

### C. Sovereign Rust Vault Add-On (Optional — Algerian Law 18-07 VPS Only)

If you also run the Rust Vault binary (`Cargo.toml` / `src/config.rs`) on an Algerian sovereign VPS, set:
- `DATABASE_URL` (**must** be `localhost` / `127.0.0.1` / private LAN `10.x` / `172.16-31.x` / `192.168.x` — external cloud hosts such as `supabase.co` are intentionally blocked by `src/config.rs` under Law 18-07)
- `VAULT_BIND_ADDR`, `VAULT_MAX_DB_CONNECTIONS`, `VAULT_JWT_TTL_SECS`, `VAULT_GEOIP_MMDB_PATH`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`
- `SMS_GATEWAY_URL`, `SMS_GATEWAY_API_KEY`, `SMS_SENDER_ID`, `SMS_GATEWAY_TIMEOUT_SECS`
- `SECURE_LINK_BASE_URL`, `SECURE_LINK_TTL_HOURS`, `SECURE_LINK_MAX_RESOLUTIONS`

---

## 2. Exact SQL Migration Execution Order
## 2. الترتيب الدقيق لتنفيذ ملفات ترحيل قاعدة البيانات (SQL)

This repository contains three cleanly separated SQL tracks. Run **Track A** for the Next.js + Supabase production app; run **Track B** or **Track C** only if you deploy those companion services.

### Track A — Primary Next.js + Supabase PostgreSQL (REQUIRED for Live Web App)
Open **Supabase Dashboard → SQL Editor** (or connect via `psql`) and execute in this exact order:

1. **`scripts/001_create_tables.sql`**
   - Creates core tables: `payment_accounts`, `transactions`, `verification_logs`, core indexes, and initial RLS enablement.
2. **`scripts/002_algerian_institutions_and_accounts.sql`**
   - Idempotent production upgrade: ensures base tables exist, creates `algerian_institutions` (16 official Algerian banks & Algérie Poste), extends `payment_accounts` & `transactions` with RIB/RIP/CCP/institution columns, creates `protected_edahabia_cards` (zero raw PAN/CVV2) and `partner_api_keys` (SHA-256 fingerprints only), creates indexes, and seeds the 16 Algerian institutions.

> **Production Hardening Note | تنبيه أمني مهم للإنتاج:**
> Both `001` and `002` create permissive demo RLS policies (`FOR ALL USING (true)`) for rapid sandbox setup. Before onboarding real customer data in production:
> 1. Ensure `SUPABASE_SERVICE_ROLE_KEY` is configured on the server.
> 2. Replace permissive policies on `payment_accounts`, `transactions`, `protected_edahabia_cards`, `partner_api_keys`, and `verification_logs` with `service_role`-only write policies (allowing public `SELECT` only on `algerian_institutions`).
> 3. Remove or replace the seeded demo accounts in `payment_accounts` and `edhb_demo_4821` in `protected_edahabia_cards`.

### Track B — Optional Standalone B2B2C Portal Schema (`server.js`)
Only needed if deploying the legacy standalone B2B2C demo backend (`server.js`):
1. **`schema.sql`** — Creates `companies`, `api_keys`, `end_users`, `anti_phishing_codes`. *(In production, rotate/delete the seeded `sc_live_finanza_*` demo API key immediately.)*

### Track C — Optional Sovereign Rust Vault Migrations (`migrations/`)
Only needed when deploying the Rust/Axum Sovereign Vault (`Cargo.toml`) on local/sovereign PostgreSQL 15+. Execute strictly in timestamp order (or run `sqlx migrate run`):
1. **`migrations/20261118000001_init_vault_schema.sql`** — `institution_tenants`, `anti_phishing_vault_entries`, `vault_audit_logs`
2. **`migrations/20261118000002_saas_users_and_otp_verification.sql`** — Default Public SaaS tenant + `saas_users` (blind-indexed email/phone + HMAC OTP digests)
3. **`migrations/20261118000003_algerian_institutions_multi_tenant.sql`** — `institution_sector_type` enum + `institutions`
4. **`migrations/20261118000004_secure_interstitial_links.sql`** — `allowed_link_domains` + `secure_links` (SHA-256 token digests + resolution budgets)
5. **`migrations/20261118000005_b2b_api_keys_sha256.sql`** — SHA-256 `api_key_hash` indexing + `institutions` → `institution_tenants` sync

---

## 3. Deploying to Vercel (Recommended Fast Launch)
## 3. النشر على منصة Vercel (الخيار الأسرع)

`vercel.json` is preconfigured for Next.js 16 (`"framework": "nextjs"`, region `"cdg1"` Paris for lowest latency to Algeria, and 30s API function timeout).

1. **Connect Repository:** Import the repository in [Vercel Dashboard](https://vercel.com/new) (or run `vercel` CLI).
2. **Verify Build Settings:**
   - Framework Preset: `Next.js`
   - Build Command: `npm run build`
   - Node.js Version: `20.x` or `22.x`
3. **Configure Environment Variables:** Add all **Required** (and desired **Optional**) variables from Section 1 under *Production* (and *Preview* with staging credentials).
4. **Attach Custom Domain & HTTPS:** Add your domain (e.g., `shieldcode.dz`), configure DNS (`A` / `CNAME`), and ensure `NEXT_PUBLIC_APP_URL` matches the live HTTPS domain.
5. **Deploy & Verify:** Trigger production deployment and run the verification checks in Section 6.

---

## 4. Deploying to a Sovereign VPS (Node.js + Reverse Proxy)
## 4. النشر على خادم VPS سيادي (Node.js + Nginx / Caddy)

Recommended for **Algerian Law 18-07** sovereign hosting (e.g., Algérie Télécom / local Algerian data center running Ubuntu 22.04/24.04 LTS).

### Step 1: Server Preparation & Build
```bash
# Install Node.js 22 LTS (via NodeSource or nvm) and build tools
node -v   # >= 20.18 / 22.x recommended

# Clone & install dependencies cleanly
git clone <your-repo-url> /opt/shieldcode
cd /opt/shieldcode
npm ci

# Create production environment file (strict permissions)
cp .env.example .env.local
chmod 600 .env.local
nano .env.local   # Fill in production secrets & URLs

# Build for production
NODE_ENV=production npm run build
```

### Step 2: Run as a Managed systemd Service (or PM2)
Create `/etc/systemd/system/shieldcode.service`:
```ini
[Unit]
Description=ShieldCode Next.js 16 Production Server
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/shieldcode
Environment=NODE_ENV=production
Environment=PORT=3000
EnvironmentFile=/opt/shieldcode/.env.local
ExecStart=/usr/bin/npm run start -- -H 127.0.0.1 -p 3000
Restart=always
RestartSec=5
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
```
Enable and start:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now shieldcode
sudo systemctl status shieldcode
```

### Step 3: Reverse Proxy with TLS (Nginx Example)
Create `/etc/nginx/sites-available/shieldcode.conf`:
```nginx
server {
    listen 80;
    server_name shieldcode.dz www.shieldcode.dz;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name shieldcode.dz www.shieldcode.dz;

    ssl_certificate     /etc/letsencrypt/live/shieldcode.dz/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/shieldcode.dz/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;

    # Optional: If running the Sovereign Rust Vault on 127.0.0.1:8080,
    # proxy /api/v1/verify-link/ directly to the Rust Vault:
    # location /api/v1/verify-link/ {
    #     proxy_pass http://127.0.0.1:8080;
    #     proxy_set_header Host $host;
    #     proxy_set_header X-Real-IP $remote_addr;
    #     proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    #     proxy_set_header X-Forwarded-Proto $scheme;
    # }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
    }
}
```
Enable site & obtain Let's Encrypt certificate via `certbot --nginx -d shieldcode.dz`.

---

## 5. Switching from Sandbox Mode to Live Production
## 5. الانتقال من الوضع التجريبي (Sandbox) إلى التشغيل الحي (Live)

### 1. Database: Sandbox In-Memory → Live Supabase PostgreSQL
- Execute Track A SQL migrations (`scripts/001_create_tables.sql` → `scripts/002_algerian_institutions_and_accounts.sql`).
- Set real `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
- Restart/redeploy — `lib/supabase/api.ts` automatically detects valid credentials and switches from `sandbox` to `live` (`supabase`).
- Confirm `VAULT_MASTER_KEY_HEX` and `EDAHABIA_HMAC_KEY` are unique 64-char hex secrets (never the built-in dev fallback strings).

### 2. Email OTP & Verification: Sandbox Preview → Live Resend
- Verify your sending domain (SPF, DKIM, DMARC) in **Resend**.
- Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL`.
- Once verified, remove any sandbox OTP preview exposure in production onboarding APIs if your compliance policy prohibits returning preview codes outside staging.

### 3. Algerian Payment Rails: SATIM (CIB) / Algérie Poste (Edahabia / BaridiMob) / Chargily Pay
- **SATIM / CIB & Edahabia Direct:** Complete merchant certification with **SATIM** (e-Payment certification environment → production credentials + IP whitelisting + return/webhook HTTPS URLs). Store merchant credentials strictly server-side and verify webhook HMAC signatures before marking `transactions.status = 'approved'`.
- **Chargily Pay (Fastest DZ Aggregator for CIB & Edahabia):** Create a live merchant account on **Chargily Pay**, switch from `test` to `live` API key + webhook secret, and bind the webhook endpoint to verify `signature` headers over HTTPS.
- **BaridiMob / Algérie Poste Partner API:** Obtain institutional partner onboarding & mTLS / API key credentials from Algérie Poste for live RIP/CCP verification and official link wrapping.
- **Zero-Exposure Rule:** Never persist raw 16-digit PANs, CVV2, or PINs; always keep ShieldCode's masked PAN + `EDAHABIA_HMAC_KEY` blind-index architecture.

### 4. Algerian National SMS Gateway (Mobilis / Djezzy / Ooredoo)
- Contract a licensed Algerian SMS aggregator or direct SMPP/HTTP gateway supporting `+2135` (Ooredoo), `+2136` (Mobilis), and `+2137` (Djezzy) with registered Sender ID (e.g., `ShieldDZ`).
- Configure `SMS_GATEWAY_URL`, `SMS_GATEWAY_API_KEY`, and `SMS_SENDER_ID` (and whitelist your server egress IP with the SMS provider).
- Keep the built-in 60-second anti-SMS-bombing cooldown and 5-attempt OTP lock active.

---

## 6. Post-Deploy Verification via `/api/v1/health/db`
## 6. التحقق بعد النشر عبر نقطة الفحص `/api/v1/health/db`

Run the following checks immediately after deploying:

```bash
# 1. Inspect full JSON health status (must return HTTP 200)
curl -sS https://your-domain.dz/api/v1/health/db | jq .

# 2. Lightweight HEAD liveness probe (for uptime monitors / load balancers)
curl -I https://your-domain.dz/api/v1/health/db

# 3. Verify active Algerian institutions directory
curl -sS https://your-domain.dz/api/v1/institutions/active | jq '.source, (.institutions | length)'

# 4. Confirm security headers on root route
curl -sI https://your-domain.dz/ | grep -iE 'x-content-type-options|x-frame-options|permissions-policy|strict-transport-security'
```

### Expected Healthy Live Production Response (`GET /api/v1/health/db`)
```json
{
  "status": "ok",
  "service": "shieldcode-api",
  "timestamp": "2026-11-21T19:40:00.000Z",
  "environment": "production",
  "db_mode": "live",
  "latency_ms": 42,
  "checks": {
    "database": {
      "status": "pass",
      "mode": "live",
      "configured": true,
      "connected": true,
      "latency_ms": 42
    },
    "readiness": {
      "custom_secrets_configured": true,
      "service_role_configured": true,
      "email_configured": true
    }
  },
  "configured": true,
  "connected": true,
  "mode": "supabase",
  "tables": {
    "algerian_institutions": 16,
    "payment_accounts": 10,
    "protected_edahabia_cards": 1,
    "partner_api_keys": 0,
    "transactions": 0
  },
  "migration_file": "scripts/002_algerian_institutions_and_accounts.sql",
  "message_ar": "متصل بنجاح بقاعدة بيانات Supabase (PostgreSQL) الحية ✓",
  "message_en": "Connected live to Supabase (PostgreSQL) database ✓"
}
```

### Troubleshooting Healthcheck States | تشخيص حالات الفحص

| `status` | `db_mode` | `checks.database.status` | Meaning & Action |
|---|---|---|---|
| `"ok"` | `"live"` | `"pass"` | **Live & Healthy.** Confirm `checks.readiness.custom_secrets_configured` is `true` before opening public traffic. |
| `"ok"` | `"sandbox"` | `"warn"` | **Sandbox Fallback.** `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` are missing or still placeholders. Add real Supabase keys to go live. |
| `"degraded"` | `"sandbox"` | `"fail"` | **Configured but Unreachable/Unmigrated.** Supabase keys are set, but tables do not exist yet or network failed. Run `scripts/001_create_tables.sql` then `scripts/002_algerian_institutions_and_accounts.sql` in Supabase SQL Editor and re-check. |
