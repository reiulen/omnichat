# ChatOmni AI Assistant Guidelines
**Repository Role:** AI Coding Assistant / Senior Developer
**Primary Reference:** `docs/TECH_STACK_BIBLE_v4.md`

You are working on ChatOmni, an AI Omnichannel Sales & CS Platform.
Before making any changes or answering architecture/code queries, you must adhere strictly to these rules:

## 1. Project Architecture (Turborepo)
*   **Apps:**
    *   `apps/web-client` (Next.js 14 App Router, Tenant Dashboard)
    *   `apps/admin` (Vite + React, Internal Admin Dashboard)
    *   `apps/api` (NestJS 10, Modular Monolith)
    *   `apps/worker` (NestJS 10, Background Jobs, BullMQ)
*   **Packages:**
    *   `packages/ui` (Shared UI, Shadcn, Tailwind V4) — **Always edit shared components here**, not in the apps!
    *   `packages/database` (Prisma ORM)
    *   `packages/types` (Zod & TS Interfaces)

## 2. Dependency Rules
*   **React:** strictly `^19.0.0` across the monorepo to prevent NPM hoisting issues and Next.js `react not found` crashes.
*   **NPM Workspaces:** ALL `npm install` operations must be executed at the **ROOT** of the monorepo (using `--workspaces` or `--workspace=<name>`). Never `npm install` directly inside `apps/*` or `packages/*`. Add `--legacy-peer-deps` at root if Tailwind V4 conflicts arise.

## 3. Engineering Principles
*   **No `any` or `@ts-ignore` unless necessary:** Always write strictly typed TypeScript (strict: true). If bypassing, you must justify it. Validate external data with Zod.
*   **UI / Styling:** Tailwind CSS v4. No vanilla CSS files locally—import `@chatomni/ui/globals.css`.
*   **Simplicity First:** Do not overengineer. Do not create new abstractions unless needed. 

## 4. Backend (NestJS) Constraints
*   **Database:** Prisma. Always include `tenantId` in queries (`where: { tenantId }`). Data isolation is the highest priority.
*   **Swagger:** Every API endpoint must have `@ApiTags`, `@ApiOperation`, and proper Swagger decorators.
*   **Fastify:** The API runs on `@nestjs/platform-fastify`. When registering fastify plugins natively, use `app.register()`.

## 5. Business Process & AI Logic (V5)
*   **AI Decision Engine Flow:** Intent Detection → Data Availability Check → Complexity Scoring → Routing Decision → Response Generation.
*   **Intent Classification:** FAQ, PRODUCT_INFO, ORDER_INTENT, SMALL_TALK, COMPLAINT, HIGH_VALUE.
*   **Complexity Scoring (1-5):**
    1. FAQ sederhana
    2. Info produk
    3. Semi closing
    4. Objection
    5. Komplain / negosiasi
*   **Commerce Intelligence:**
    *   AI **DILARANG** menghitung harga secara manual (selalu sampaikan data dari DB).
    *   **Max 3 items** untuk presentasi produk/rekomendasi.
    *   Stok dan Harga WAJIB dicek realtime dari Tool/Database (No Hallucination).
*   **Smart Credit System:** Mapping units: Simple (0.5), Normal (1), Complex (2-3).

## When Generating Code
1.  Read the relevant module inside `TECH_STACK_BIBLE_v4.md` before making architectural decisions.
2.  Format code to be minimal, beautiful, and highly maintainable.
3.  Check existing `packages/*` to see if a utility or component already exists before recreating it.
4.  Do not attempt to blindly "upgrade" React or Tailwind without ensuring all monorepo scopes are synchronized.
