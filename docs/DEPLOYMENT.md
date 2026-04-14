# Deployment Guide — ChatOmni
## AI Omnichannel Sales & CS Platform
### Version 5.0

> Dokumen ini adalah panduan deployment lengkap dari lokal development hingga production.
> Referensi: TECH_STACK_BIBLE_v4.md — Infrastructure section.
> Semua keputusan infrastruktur harus mengacu ke dokumen ini.

---

## DOMAIN MAP

```
app.chatomni.com        → Next.js Dashboard (tenant)
admin.chatomni.com      → Next.js Admin Internal (PRIVATE — IP whitelist)
api.chatomni.com        → NestJS API
storage.chatomni.com    → MinIO Object Storage (via Cloudflare proxy)
ws.chatomni.com         → WebSocket Gateway (Socket.io)
```

---

## MONOREPO STRUCTURE

```
chatomni/
├── apps/
│   ├── web/                  ← Next.js 14 — Dashboard tenant
│   ├── admin/                ← Next.js 14 — Admin internal (PRIVATE)
│   ├── api/                  ← NestJS 10 — Main API
│   └── worker/               ← NestJS 10 — Background jobs (BullMQ)
│
├── packages/
│   ├── database/             ← Prisma schema, client, seed, migrations
│   ├── types/                ← Shared TypeScript types + Zod schemas
│   ├── ui/                   ← Shared React components (shadcn base)
│   ├── utils/                ← Shared utilities
│   ├── config/               ← Shared config (eslint, tsconfig, prettier)
│   ├── ai/                   ← AI engine (routing, prompts, tools, cache)
│   └── integrations/         ← Integration adapters
│
├── docker/
│   ├── docker-compose.dev.yml
│   ├── docker-compose.prod.yml
│   └── traefik/
│       └── traefik.yml
│
├── docs/
│   ├── TECH_STACK_BIBLE_v4.md
│   ├── PRODUCT_SPEC_V5.md
│   ├── API_DESIGN.md
│   ├── DATABASE_SCHEMA.md
│   └── DEPLOYMENT.md         ← file ini
│
├── .nvmrc                    ← Node version lock (20.x)
├── turbo.json
├── package.json              ← root (workspaces)
└── pnpm-workspace.yaml
```

---

## PHASE 1: LOCAL DEVELOPMENT

### Prerequisites

```bash
# Tools yang dibutuhkan
node --version   # harus 22.x (sesuai .nvmrc)
npm --version    # sudah include dengan Node.js
docker --version # untuk services lokal
git --version
```

### Setup Node (via nvm)

```bash
# Install nvm jika belum ada
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash

# Install dan use Node versi dari .nvmrc
nvm install
nvm use

# npm sudah include otomatis — cek versi
npm --version
```

### Clone & Install

```bash
git clone https://github.com/chatomni/chatomni.git
cd chatomni

# Install semua dependencies (npm workspaces + turborepo)
npm install
```

### Setup Environment Variables

```bash
# Copy template env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
cp apps/admin/.env.example apps/admin/.env.local
cp apps/worker/.env.example apps/worker/.env
```

### Start Local Services (Docker)

```bash
# Start PostgreSQL, Redis, MinIO
docker compose -f docker/docker-compose.dev.yml up -d

# Cek status services
docker compose -f docker/docker-compose.dev.yml ps
```

**docker/docker-compose.dev.yml:**
```yaml
version: "3.9"

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: chatomni
      POSTGRES_PASSWORD: chatomni_dev
      POSTGRES_DB: chatomni
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    command: redis-server --requirepass redis_dev_pass
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  minio:
    image: minio/minio:latest
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin123
    ports:
      - "9000:9000"
      - "9001:9001"
    volumes:
      - minio_data:/data

volumes:
  postgres_data:
  redis_data:
  minio_data:
```

### Database Setup

```bash
# Run migration Prisma
npm run db:migrate

# Seed data awal (optional, untuk dev)
npm run db:seed

# Prisma Studio (GUI database, optional)
npm run db:studio
```

### Start Development Servers

```bash
# Start semua apps sekaligus (turborepo paralel)
npm run dev

# Atau start satu per satu:
npm run dev --workspace=apps/api          # NestJS API → http://localhost:3000
npm run dev --workspace=apps/worker       # NestJS Worker
npm run dev --workspace=apps/web          # Next.js Dashboard → http://localhost:3001
npm run dev --workspace=apps/admin        # Next.js Admin → http://localhost:3002

# API Swagger docs tersedia di:
# http://localhost:3000/docs
```

### MinIO Setup (pertama kali)

```bash
# Buka MinIO console: http://localhost:9001
# Login: minioadmin / minioadmin123
# Buat bucket: chatomni-dev
# Set policy bucket: public (untuk dev, production berbeda)
```

---

## PHASE 2: ENVIRONMENT VARIABLES

### apps/api/.env

```bash
# ─── APP ────────────────────────────────────────────────────────────
NODE_ENV=development
PORT=3000
APP_URL=http://localhost:3001
API_URL=http://localhost:3000
ADMIN_URL=http://localhost:3002

# ─── DATABASE ───────────────────────────────────────────────────────
DATABASE_URL=postgresql://chatomni:chatomni_dev@localhost:5432/chatomni
DIRECT_DATABASE_URL=postgresql://chatomni:chatomni_dev@localhost:5432/chatomni
REDIS_URL=redis://:redis_dev_pass@localhost:6379

# ─── AUTH ───────────────────────────────────────────────────────────
JWT_SECRET=change_me_to_64_chars_random_string_for_development_only
JWT_REFRESH_SECRET=change_me_different_64_chars_for_refresh_token_dev
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# ─── ADMIN ──────────────────────────────────────────────────────────
ADMIN_BASIC_AUTH_USER=admin
ADMIN_BASIC_AUTH_PASS=admin_dev_pass
ADMIN_IP_WHITELIST=127.0.0.1,::1

# ─── ENCRYPTION ─────────────────────────────────────────────────────
# WAJIB: exactly 64 hex chars (32 bytes untuk AES-256)
# Generate: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
ENCRYPTION_KEY=0000000000000000000000000000000000000000000000000000000000000000

# ─── AI ─────────────────────────────────────────────────────────────
ANTHROPIC_API_KEY=sk-ant-xxx

# ─── STORAGE (MinIO) ────────────────────────────────────────────────
MINIO_ENDPOINT=localhost
MINIO_PORT=9000
MINIO_USE_SSL=false
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin123
MINIO_BUCKET_NAME=chatomni-dev

# ─── EMAIL ──────────────────────────────────────────────────────────
RESEND_API_KEY=re_xxx
RESEND_FROM_EMAIL=noreply@chatomni.com

# ─── PAYMENT (Platform Billing) ─────────────────────────────────────
MIDTRANS_SERVER_KEY=SB-Mid-server-xxx
MIDTRANS_CLIENT_KEY=SB-Mid-client-xxx
MIDTRANS_IS_PRODUCTION=false

# ─── LOGISTICS ──────────────────────────────────────────────────────
BITESHIP_API_KEY=biteship_test_xxx
BINDERBYTE_API_KEY=binderbyte_xxx

# ─── GOOGLE OAUTH ───────────────────────────────────────────────────
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxx
GOOGLE_REDIRECT_URI=http://localhost:3000/integrations/google/callback

# ─── XENDIT (PLATFORM) ──────────────────────────────────────────────
XENDIT_PLATFORM_SECRET_KEY=xnd_development_xxx

# ─── MONITORING ─────────────────────────────────────────────────────
TELEGRAM_BOT_TOKEN=           # opsional untuk dev
TELEGRAM_CHAT_ID=
SENTRY_DSN=                   # opsional untuk dev
```

### apps/web/.env.local

```bash
NEXT_PUBLIC_API_URL=http://localhost:3000/v1
NEXT_PUBLIC_WS_URL=ws://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3001
NEXT_PUBLIC_STORAGE_URL=http://localhost:9000/chatomni-dev
NEXT_PUBLIC_SENTRY_DSN=
NEXT_PUBLIC_ENV=development
```

---

## PHASE 3: CI/CD (GitHub Actions)

### Workflow: `.github/workflows/ci.yml`

```yaml
name: CI

on:
  push:
    branches: ['*']
  pull_request:
    branches: [main]

jobs:
  lint-typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version-file: '.nvmrc'

      - uses: pnpm/action-setup@v3
        with:
          version: 9

      - name: Get pnpm store directory
        id: pnpm-cache
        run: echo "STORE_PATH=$(pnpm store path)" >> $GITHUB_OUTPUT

      - uses: actions/cache@v4
        with:
          path: ${{ steps.pnpm-cache.outputs.STORE_PATH }}
          key: ${{ runner.os }}-pnpm-${{ hashFiles('**/pnpm-lock.yaml') }}
          restore-keys: ${{ runner.os }}-pnpm-

      - run: pnpm install --frozen-lockfile

      - name: Lint
        run: pnpm lint

      - name: Type check
        run: pnpm type-check

      - name: Unit tests
        run: pnpm test
```

### Workflow: `.github/workflows/deploy.yml`

```yaml
name: Deploy

on:
  push:
    tags:
      - 'v*.*.*'

jobs:
  build-and-push:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write

    strategy:
      matrix:
        app: [api, web, admin, worker]

    steps:
      - uses: actions/checkout@v4

      - name: Login to GHCR
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build and push ${{ matrix.app }}
        uses: docker/build-push-action@v5
        with:
          context: .
          file: apps/${{ matrix.app }}/Dockerfile
          push: true
          tags: |
            ghcr.io/chatomni/chatomni-${{ matrix.app }}:${{ github.ref_name }}
            ghcr.io/chatomni/chatomni-${{ matrix.app }}:latest

  deploy:
    needs: build-and-push
    runs-on: ubuntu-latest
    steps:
      - name: Deploy via Coolify webhook
        run: |
          curl -X POST ${{ secrets.COOLIFY_WEBHOOK_URL }} \
            -H "Authorization: Bearer ${{ secrets.COOLIFY_TOKEN }}"
```

---

## PHASE 4: SERVER SETUP (PRODUCTION)

### Server Specs (Phase 1 — 0-100 tenant)

```
Provider  : Hetzner Cloud
Location  : Singapore (SGP1) — < 20ms ke Indonesia
Plan      : CPX31 (4 vCPU, 8GB RAM, 160GB SSD)
OS        : Ubuntu 22.04 LTS
Cost      : ~€15/bulan = ~Rp 260K/bulan
```

### Initial Server Setup

```bash
# Login sebagai root, buat user deploy
adduser deploy
usermod -aG sudo deploy
usermod -aG docker deploy

# Setup SSH key untuk user deploy
mkdir -p /home/deploy/.ssh
echo "YOUR_PUBLIC_KEY" >> /home/deploy/.ssh/authorized_keys
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys
chown -R deploy:deploy /home/deploy/.ssh

# Disable password auth
sed -i 's/#PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config
systemctl restart ssh

# Firewall setup (ufw)
ufw default deny incoming
ufw default allow outgoing
ufw allow ssh
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
```

### Install Docker

```bash
# Install Docker Engine
curl -fsSL https://get.docker.com | sh

# Install Docker Compose (sudah include di Docker modern)
docker compose version

# Test
docker run hello-world
```

### Install Coolify (Self-hosted PaaS)

```bash
# Install Coolify
curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash

# Coolify UI tersedia di: http://SERVER_IP:8000
# Setup di browser, lalu konfigurasi domain + SSL
```

### DNS Setup (Cloudflare)

```
A    app.chatomni.com        → SERVER_IP   (proxy ON)
A    api.chatomni.com        → SERVER_IP   (proxy ON)
A    ws.chatomni.com         → SERVER_IP   (proxy ON — note: WebSocket di Cloudflare)
A    storage.chatomni.com    → SERVER_IP   (proxy ON — MinIO via Cloudflare)
A    admin.chatomni.com      → SERVER_IP   (proxy OFF — tidak di-expose ke publik)
```

> ⚠️ `admin.chatomni.com` — jangan ada di public DNS!
> Gunakan private DNS atau akses langsung via IP + VPN.

---

## PHASE 5: PRODUCTION DOCKER COMPOSE

### docker/docker-compose.prod.yml

```yaml
version: "3.9"

services:
  # ─── API ────────────────────────────────────────────────────────────
  api:
    image: ghcr.io/chatomni/chatomni-api:latest
    restart: unless-stopped
    env_file: .env.api
    depends_on:
      - postgres
      - pgbouncer
      - redis
    labels:
      - traefik.enable=true
      - traefik.http.routers.api.rule=Host(`api.chatomni.com`)
      - traefik.http.routers.api.tls=true
      - traefik.http.routers.api.tls.certresolver=le
      - traefik.http.services.api.loadbalancer.server.port=3000
      # WebSocket support
      - traefik.http.middlewares.ws-headers.headers.customRequestHeaders.Connection=Upgrade
      - traefik.http.middlewares.ws-headers.headers.customRequestHeaders.Upgrade=websocket
    networks:
      - internal
      - web

  # ─── WORKER ─────────────────────────────────────────────────────────
  worker:
    image: ghcr.io/chatomni/chatomni-worker:latest
    restart: unless-stopped
    env_file: .env.api
    depends_on:
      - redis
      - postgres
    networks:
      - internal

  # ─── WEB (DASHBOARD) ────────────────────────────────────────────────
  web:
    image: ghcr.io/chatomni/chatomni-web:latest
    restart: unless-stopped
    env_file: .env.web
    labels:
      - traefik.enable=true
      - traefik.http.routers.web.rule=Host(`app.chatomni.com`)
      - traefik.http.routers.web.tls=true
      - traefik.http.routers.web.tls.certresolver=le
      - traefik.http.services.web.loadbalancer.server.port=3001
    networks:
      - internal
      - web

  # ─── ADMIN ──────────────────────────────────────────────────────────
  admin:
    image: ghcr.io/chatomni/chatomni-admin:latest
    restart: unless-stopped
    env_file: .env.admin
    labels:
      - traefik.enable=true
      # PRIVATE: hanya dari IP whitelist
      - traefik.http.routers.admin.rule=Host(`admin.chatomni.com`)
      - traefik.http.routers.admin.tls=true
      - traefik.http.routers.admin.middlewares=admin-ip-whitelist,admin-basicauth
      - traefik.http.middlewares.admin-ip-whitelist.ipwhitelist.sourcerange=YOUR_OFFICE_IP/32
      - traefik.http.middlewares.admin-basicauth.basicauth.users=admin:$$apr1$$...
      - traefik.http.services.admin.loadbalancer.server.port=3002
    networks:
      - internal
      - web

  # ─── POSTGRESQL ─────────────────────────────────────────────────────
  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER_FILE: /run/secrets/db_user
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
      POSTGRES_DB: chatomni
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./docker/postgres/init.sql:/docker-entrypoint-initdb.d/init.sql
    networks:
      - internal
    secrets:
      - db_user
      - db_password

  # ─── PGBOUNCER (Connection Pooling) ─────────────────────────────────
  pgbouncer:
    image: edoburu/pgbouncer:latest
    restart: unless-stopped
    environment:
      DB_HOST: postgres
      DB_NAME: chatomni
      POOL_MODE: transaction
      MAX_CLIENT_CONN: 200
      DEFAULT_POOL_SIZE: 25
    env_file: .env.pgbouncer
    depends_on:
      - postgres
    networks:
      - internal

  # ─── REDIS ──────────────────────────────────────────────────────────
  redis:
    image: redis:7-alpine
    restart: unless-stopped
    command: redis-server --requirepass ${REDIS_PASSWORD} --maxmemory 512mb --maxmemory-policy allkeys-lru
    volumes:
      - redis_data:/data
    networks:
      - internal

  # ─── MINIO (Object Storage) ─────────────────────────────────────────
  minio:
    image: minio/minio:latest
    restart: unless-stopped
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER_FILE: /run/secrets/minio_user
      MINIO_ROOT_PASSWORD_FILE: /run/secrets/minio_password
    volumes:
      - minio_data:/data
    labels:
      - traefik.enable=true
      # API endpoint
      - traefik.http.routers.minio.rule=Host(`storage.chatomni.com`)
      - traefik.http.routers.minio.tls=true
      - traefik.http.routers.minio.tls.certresolver=le
      - traefik.http.services.minio.loadbalancer.server.port=9000
    networks:
      - internal
      - web
    secrets:
      - minio_user
      - minio_password

  # ─── TRAEFIK (Reverse Proxy + SSL) ──────────────────────────────────
  traefik:
    image: traefik:v3
    restart: unless-stopped
    command:
      - --api.dashboard=false
      - --providers.docker=true
      - --providers.docker.exposedbydefault=false
      - --entrypoints.web.address=:80
      - --entrypoints.websecure.address=:443
      - --entrypoints.web.http.redirections.entrypoint.to=websecure
      - --entrypoints.web.http.redirections.entrypoint.scheme=https
      - --certificatesresolvers.le.acme.email=ops@chatomni.com
      - --certificatesresolvers.le.acme.storage=/letsencrypt/acme.json
      - --certificatesresolvers.le.acme.tlschallenge=true
      - --log.level=WARN
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
      - traefik_letsencrypt:/letsencrypt
    networks:
      - web

networks:
  internal:
    internal: true
  web:

volumes:
  postgres_data:
  redis_data:
  minio_data:
  traefik_letsencrypt:

secrets:
  db_user:
    file: ./secrets/db_user.txt
  db_password:
    file: ./secrets/db_password.txt
  minio_user:
    file: ./secrets/minio_user.txt
  minio_password:
    file: ./secrets/minio_password.txt
```

---

## PHASE 6: FIRST DEPLOY

### Checklist Sebelum Deploy

```bash
# ✅ Semua env vars sudah diisi di .env files
# ✅ Docker secrets sudah dibuat
# ✅ DNS records sudah pointing ke server
# ✅ Cloudflare sudah konfigurasi untuk domain
# ✅ GitHub repository sudah private
# ✅ GHCR credentials sudah dikonfigurasi di server
```

### Login ke GHCR di Server

```bash
echo $GITHUB_TOKEN | docker login ghcr.io -u USERNAME --password-stdin
```

### Run Migrations (Pertama Kali)

```bash
# Jalankan migration database sekali sebelum start services
docker run --rm \
  --env-file .env.api \
  --network chatomni_internal \
  ghcr.io/chatomni/chatomni-api:latest \
  pnpm --filter database prisma migrate deploy
```

### Start Production

```bash
# Pull images terbaru
docker compose -f docker/docker-compose.prod.yml pull

# Start semua services
docker compose -f docker/docker-compose.prod.yml up -d

# Cek status
docker compose -f docker/docker-compose.prod.yml ps

# Cek logs
docker compose -f docker/docker-compose.prod.yml logs -f api
```

### Verifikasi Health

```bash
# API health check
curl https://api.chatomni.com/health

# Expected response:
# { "status": "ok", "database": "connected", "redis": "connected" }
```

---

## PHASE 7: MONITORING

### Uptime Kuma Setup

```bash
# Install Uptime Kuma via Docker
docker run -d \
  --name uptime-kuma \
  -p 3010:3001 \
  -v uptime-kuma:/app/data \
  --restart unless-stopped \
  louislam/uptime-kuma:latest
```

**Monitors yang wajib dibuat di Uptime Kuma:**
```
https://api.chatomni.com/health        → API health
https://app.chatomni.com              → Web dashboard
https://storage.chatomni.com/minio/health/ready → MinIO
PostgreSQL connection                  → DB check
Redis connection                       → Cache check
```

### Telegram Alert Setup

```bash
# Di .env.api, pastikan sudah ada:
TELEGRAM_BOT_TOKEN=bot_token_dari_botfather
TELEGRAM_CHAT_ID=chat_id_founder

# Alert akan dikirim otomatis untuk:
# - CPU > 80% selama 5 menit
# - RAM > 85%
# - Disk > 80%
# - API error rate > 5%
# - Redis down
# - Queue backlog > 1000 jobs
# - Admin login dari IP baru
# - Integration error rate > 10%
```

### Sentry Setup

```bash
# Create Sentry project di https://sentry.io
# Tambahkan DSN ke semua env files:
SENTRY_DSN=https://xxx@sentry.io/xxx

# Di API (NestJS), Sentry sudah terintegrasi via:
# @sentry/nestjs + SentryInterceptor
```

---

## PHASE 8: BACKUP STRATEGY

### PostgreSQL Backup (Automated)

**Buat script `/home/deploy/backup-db.sh`:**
```bash
#!/bin/bash

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/home/deploy/backups/postgres"
CONTAINER="chatomni-postgres-1"  # sesuaikan dengan nama container

mkdir -p $BACKUP_DIR

# Dump database
docker exec $CONTAINER pg_dump \
  -U chatomni \
  chatomni | gzip > $BACKUP_DIR/chatomni_$TIMESTAMP.sql.gz

# Hapus backup lebih dari 7 hari
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete

echo "Backup selesai: chatomni_$TIMESTAMP.sql.gz"
```

```bash
chmod +x /home/deploy/backup-db.sh

# Schedule via cron (setiap hari jam 02:00)
crontab -e
# Tambahkan:
# 0 2 * * * /home/deploy/backup-db.sh >> /var/log/chatomni-backup.log 2>&1
```

### MinIO Backup

```bash
# Install mc (MinIO client)
curl https://dl.min.io/client/mc/release/linux-amd64/mc -o /usr/local/bin/mc
chmod +x /usr/local/bin/mc

# Setup mc alias
mc alias set chatomni https://storage.chatomni.com MINIO_USER MINIO_PASS

# Mirror ke bucket backup (bisa di Hetzner Object Storage atau B2)
mc mirror chatomni/chatomni-prod your-backup-target/chatomni-backup
```

---

## PHASE 9: SCALING (Phase 2 — 100-300 tenant)

```
Upgrade plan:
  Server 1 (CPX41 — 8 vCPU, 16GB):
    → NestJS API (beberapa instance dengan load balancer)
    → NestJS Worker

  Server 2 (CPX31 — 4 vCPU, 8GB):
    → PostgreSQL 16 + PgBouncer
    → Redis 7

  Cloudflare:
    → Cache static assets
    → DDoS protection
    → WebSocket proxy

Estimasi cost: ~€44/bulan = ~Rp 760K/bulan
```

### Horizontal Scaling API (Traefik Load Balancer)

```yaml
# Tambahkan ke docker-compose.prod.yml
api:
  deploy:
    replicas: 3             # 3 instance API
    update_config:
      parallelism: 1
      delay: 10s
      order: start-first    # start baru dulu, baru kill lama (zero-downtime)
```

---

## PHASE 10: ROLLBACK PROCEDURE

### Rollback via Coolify

```
1. Buka Coolify dashboard
2. Pilih service yang mau di-rollback
3. Klik "Deployments"
4. Pilih deployment yang sehat
5. Klik "Redeploy" → zero-downtime rollback otomatis
```

### Manual Rollback via Docker

```bash
# Tag sebelumnya masih tersimpan di GHCR
docker compose -f docker/docker-compose.prod.yml pull \
  ghcr.io/chatomni/chatomni-api:v1.2.3  # versi sebelumnya

# Update image tag dan restart
docker compose -f docker/docker-compose.prod.yml up -d api
```

### Database Rollback

```bash
# Rollback satu migration
npx prisma migrate dev --rollback

# Atau restore dari backup jika diperlukan
gunzip -c /home/deploy/backups/postgres/chatomni_TIMESTAMP.sql.gz | \
  docker exec -i chatomni-postgres-1 psql -U chatomni chatomni
```

---

## QUICK REFERENCE

### Commands yang Sering Dipakai

```bash
# Restart service tertentu
docker compose -f docker/docker-compose.prod.yml restart api

# Lihat logs realtime
docker compose -f docker/docker-compose.prod.yml logs -f api worker

# Check resource usage
docker stats

# Masuk ke container untuk debugging
docker exec -it chatomni-api-1 sh

# Run migration di production
docker exec chatomni-api-1 npm run db:migrate:prod
# Atau langsung:
docker exec chatomni-api-1 npx prisma migrate deploy

# Cek status queue BullMQ
docker exec chatomni-api-1 node -e "const Redis = require('ioredis'); ..."
```

### Alert Response Runbook

```
🔴 CPU > 80%:
   1. Check: docker stats
   2. Check queue backlog di BullMQ dashboard
   3. Check if ada loop/leak di worker
   4. Scale worker jika AI load tinggi

🔴 RAM > 85%:
   1. Cek memory per container: docker stats
   2. Restart worker jika ada leak
   3. Pertimbangkan upgrade server

🔴 Disk > 80%:
   1. Cek: df -h
   2. Cleanup docker: docker system prune
   3. Cek MinIO logs jika MinIO usage besar
   4. Tambah disk atau pindah ke dedicated storage

🔴 API Error Rate > 5%:
   1. Cek Sentry untuk error terbaru
   2. Cek logs: docker logs chatomni-api-1 --tail 100
   3. Cek database connection
   4. Cek Redis connection

🔴 Redis Down:
   1. docker compose -f docker/docker-compose.prod.yml restart redis
   2. Cek disk space (Redis AOF bisa penuh)
   3. AI replies akan failed — komunikasikan ke users

🔴 Admin Login dari IP Baru:
   1. CHECK apakah ini legitimate (founder/tim baru)
   2. Jika TIDAK: langsung revoke semua sessions
   3. Update IP whitelist di Traefik
   4. Investigasi apakah ada breach
```

---

## SECURITY CHECKLIST

```
✅ SSH password auth disabled
✅ UFW firewall aktif (hanya port 22, 80, 443 terbuka)
✅ admin.chatomni.com tidak ada di public DNS
✅ IP whitelist aktif untuk admin route
✅ Basic auth aktif untuk admin route
✅ Semua secrets disimpan di Docker secrets, bukan env file
✅ JWT secret minimal 64 karakter random
✅ Encryption key exactly 64 hex chars
✅ HTTPS everywhere (Traefik + Let's Encrypt auto-renew)
✅ Cloudflare proxy aktif untuk semua public domain
✅ MinIO tidak ada public access, hanya via Cloudflare proxy
✅ Backup database berjalan setiap malam
✅ Sentry aktif untuk error tracking
✅ Uptime Kuma + Telegram alert aktif
```

---

## VERSION HISTORY

| Version | Tanggal    | Perubahan |
|---------|------------|-----------|
| 5.0     | April 2026 | Initial deployment guide — sesuai TECH_STACK_BIBLE_v4.md |
|         |            | Phase 1: Hetzner CPX31 Singapore |
|         |            | CI/CD: GitHub Actions + Coolify |
|         |            | Monitoring: Uptime Kuma + Sentry + Telegram |

---

*Version: 5.0*
*April 2026*
*Platform: ChatOmni (app.chatomni.com)*

> Lihat TECH_STACK_BIBLE_v4.md untuk stack decisions.
> Lihat API_DESIGN.md untuk endpoint documentation.
> Lihat DATABASE_SCHEMA.md untuk schema database.
