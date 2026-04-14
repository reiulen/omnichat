# ChatOmni v5

AI Omnichannel Sales & Customer Service Operating System.

## Documentation
- [Product Spec](docs/PRODUCT_SPEC_V5.md)
- [Tech Stack Bible](docs/TECH_STACK_BIBLE_v4.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [API Design](docs/API_DESIGN.md)

## Tech Stack
- **Monorepo**: Turborepo + npm workspaces
- **API**: NestJS 10, Fastify, Prisma, Swagger
- **Worker**: NestJS, BullMQ, Redis
- **Frontend**: Next.js 14, React 18, Tailwind CSS, Zustand
- **Database**: PostgreSQL 16
- **Caching & Queue**: Redis 7
- **Storage**: MinIO

## Local Setup

### 1. Prerequisites
- Node.js 22.x (use `nvm use`)
- npm 10.x
- Docker & Docker Compose

### 2. Environment Variables
Copy template:
```bash
cp apps/api/.env.example apps/api/.env
```
Generate random secrets (if needed, see `.env.example`). 

### 3. Install Dependencies
```bash
# Install packages (root folder)
npm install
```

### 4. Start Infrastructure
```bash
# Start Postgres, Redis, MinIO lokal
docker compose -f docker/docker-compose.dev.yml up -d
```

### 5. Database Setup
```bash
# Generate Prisma Client
npm run db:generate

# Push schema ke database lokal
npm run db:migrate

# Seed data awal (contoh subscription & akun admin)
npm run db:seed
```

### 6. Start Development
```bash
# Menjalankan all services sekaligus (API, Worker, Web)
npm run dev
```

- API Server: http://localhost:3000
- API Docs (Swagger): http://localhost:3000/docs
- Web Dashboard: http://localhost:3001
- MinIO Console: http://localhost:9001 (user: minioadmin / pass: minioadmin123)

## Scripts

- `npm run dev` — Start all services in dev mode.
- `npm run build` — Build all services.
- `npm run lint` — Lint all packages.
- `npm run type-check` — Type-check TypeScript.
- `npm run db:studio` — Open Prisma Studio.

See [Deployment Guide](docs/DEPLOYMENT.md) for Production & Staging rollout instructions.
