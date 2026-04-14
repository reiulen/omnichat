# TECH STACK BIBLE v4.0
## ChatOmni — AI Omnichannel Sales & CS Platform
### For: AI Coding Agent / Senior Developer / Tech Lead / CTO

> Dokumen ini adalah sumber kebenaran tunggal (single source of truth).
> Setiap baris kode harus mengacu ke sini.
> Tidak boleh ada improvisasi stack tanpa alasan yang sangat kuat.
> Kalau mau deviate → diskusi dulu → update dokumen ini → baru implementasi.

---

## PRINSIP ENGINEERING

```
1. SIMPLICITY FIRST
   Solusi paling sederhana yang benar adalah yang terbaik.
   Jangan over-engineer. Jangan tambah abstraksi tanpa alasan nyata.

2. CONSISTENCY
   Satu cara untuk satu hal. Tidak ada 2 pattern berbeda untuk hal sama.
   Kalau sudah ada utility, pakai — jangan buat ulang.

3. MAINTAINABILITY
   Kode ditulis untuk dibaca manusia, bukan mesin.
   Nama variable/function/file harus self-explanatory tanpa komentar.

4. PERFORMANCE BY DEFAULT
   Cache yang bisa di-cache. Paginate yang perlu di-paginate.
   Jangan fetch data yang tidak diperlukan (gunakan `select`).

5. TYPE SAFETY EVERYWHERE
   Tidak ada `any`. Semua API response di-type dengan Zod schema.
   TypeScript strict: true — tidak boleh dimatikan.

6. ERROR HANDLING FIRST
   Setiap async operation wajib punya error handling yang meaningful.
   Setiap API endpoint return error yang machine-readable + human-readable.

7. SECURITY BY DEFAULT
   Semua input di-validate. Secret di env var, tidak di code.
   Auth di semua endpoint kecuali yang memang public.

8. MULTI-TENANT SAFETY
   Setiap query WAJIB include tenantId.
   Data tidak boleh bocor antar tenant — ini prioritas tertinggi.

9. INTEGRATION MODULARITY
   Setiap integrasi eksternal adalah modul independen.
   Platform tidak boleh break jika satu integrasi down.
   Gunakan try-catch + fallback untuk setiap external call.
```

---

## DOMAIN & SERVICE MAP

```
app.chatomni.com          → Next.js Dashboard (tenant/customer)
admin.chatomni.com        → Next.js Admin Internal (PRIVATE, IP whitelist)
api.chatomni.com          → NestJS API
storage.chatomni.com      → MinIO Object Storage (via Cloudflare proxy)
ws.chatomni.com           → WebSocket Gateway (Socket.io)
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
│   ├── utils/                ← Shared utilities (format, encrypt, date, phone)
│   ├── config/               ← Shared config (eslint, tsconfig, prettier)
│   ├── ai/                   ← AI engine (routing, prompts, tools, cache)
│   └── integrations/         ← Integration adapters (1 file per platform)
│
├── docker/
│   ├── docker-compose.dev.yml
│   ├── docker-compose.prod.yml
│   └── traefik/
│       └── traefik.yml
│
├── docs/
│   ├── TECH_STACK_BIBLE.md   ← file ini
│   ├── PRODUCT_SPEC.md
│   ├── API_DESIGN.md
│   ├── DATABASE_SCHEMA.md
│   └── DEPLOYMENT.md
│
├── .nvmrc                    ← Node version lock (22.x)
├── turbo.json
└── package.json              ← root (npm workspaces)
```

---

## LANGUAGE & RUNTIME

```
Language    : TypeScript 5.x
Runtime     : Node.js 20 LTS (atau 22 LTS)
Package Mgr : npm 10.x (WAJIB — konsisten di semua dev & CI)
.nvmrc      : 22.x (commit ke repo)
```

### Swagger / OpenAPI Rules
```
Semua API endpoint di NestJS WAJIB punya Swagger documentation.
Library    : @nestjs/swagger (auto-generate dari decorators)
URL docs   : https://api.chatomni.com/docs (production off | staging on)
Local      : http://localhost:3000/docs

Decorators yang WAJIB dipakai di setiap endpoint:
  @ApiTags('module-name')         → di Controller class
  @ApiOperation({ summary: '' })  → di setiap method
  @ApiResponse({ ... })           → untuk setiap possible response
  @ApiBearerAuth()                → di endpoint yang butuh auth
  @ApiBody({ type: DtoClass })    → untuk POST/PATCH
  @ApiParam({ ... })              → untuk path params
  @ApiQuery({ ... })              → untuk query params

DTO class harus pakai @ApiProperty() di setiap field.
Zod schema tetap dipakai untuk runtime validation, Swagger dari class-validator DTO.
```

### TypeScript Rules
```typescript
// tsconfig.json — WAJIB di semua package
{
  "compilerOptions": {
    "strict": true,              // TIDAK BOLEH FALSE
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true
  }
}

// ❌ DILARANG
const x: any = something
// @ts-ignore
const y = data as SomeType   // type assertion tanpa validasi

// ✅ WAJIB
const schema = z.object({ name: z.string() })
const result = schema.parse(data)  // runtime validation + type inference

// ✅ Union type, bukan enum
type Status = 'OPEN' | 'RESOLVED' | 'PENDING'

// ✅ type untuk data shapes
type ConversationStatus = 'OPEN' | 'BOT' | 'PENDING' | 'RESOLVED' | 'SNOOZED' | 'SPAM'

// ✅ interface untuk contracts/class shapes
interface IConversationService {
  findById(id: string, tenantId: string): Promise<Conversation | null>
}
```

---

## FRONTEND — apps/web + apps/admin

### Core Framework
```
Framework       : Next.js 14 (App Router)
Styling         : Tailwind CSS 3.x + shadcn/ui
Icons           : Lucide React (SATU-SATUNYA icon library)
Fonts           : Geist (via next/font)
```

### App Router Rules
```
Server Components → default
"use client"      → hanya kalau butuh: hooks, event handlers, browser API
Data fetching     → di Server Component (tidak di useEffect)
loading.tsx       → Suspense boundary wajib di semua dynamic routes
error.tsx         → Error boundary wajib di semua dynamic routes
not-found.tsx     → Halaman 404 per segment

Folder structure:
app/
├── (auth)/              ← route group, tidak masuk URL
│   ├── login/
│   └── register/
├── (dashboard)/         ← route group setelah login
│   ├── layout.tsx       ← dashboard shell (sidebar, topbar)
│   ├── inbox/
│   ├── crm/
│   ├── broadcast/
│   ├── analytics/
│   └── settings/
└── api/                 ← Next.js Route Handlers (hanya untuk proxy/edge)
```

### State Management
```
Server state    : TanStack Query v5 (React Query)
Client state    : Zustand v4
Form state      : React Hook Form v7 + Zod resolver
URL state       : nuqs (type-safe URL search params — filter, pagination)
Real-time       : Socket.io client v4
```

### State Rules
```typescript
// ✅ Server data → React Query
const { data, isLoading } = useQuery({
  queryKey: ['conversations', filters],
  queryFn: () => api.conversations.list(filters),
  staleTime: 30_000,
})

// ✅ Global UI state → Zustand
const useAppStore = create<AppState>()((set) => ({
  sidebarOpen: true,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
}))

// ✅ Form → React Hook Form
const form = useForm<CreateOrderDto>({
  resolver: zodResolver(createOrderSchema),
})

// ✅ Filter/pagination → URL (shareable)
const [page, setPage] = useQueryState('page', parseAsInteger.withDefault(1))

// ❌ DILARANG — useEffect untuk fetch data
useEffect(() => { fetch('/api/conversations').then(...) }, [])

// ❌ DILARANG — accessToken di localStorage
localStorage.setItem('token', accessToken)
```

### Auth Token Storage
```
accessToken  → Zustand store (memory only, reset saat refresh halaman)
refreshToken → httpOnly cookie (tidak bisa diakses JS)
Silent refresh → interceptor di api client, panggil /auth/refresh otomatis
```

### API Client Pattern
```typescript
// packages/utils/src/api-client.ts
// Satu API client, dipakai di semua komponen

const apiClient = {
  conversations: {
    list: (filters: ConversationFilters) =>
      get<PaginatedResponse<Conversation>>('/conversations', { params: filters }),
    findById: (id: string) =>
      get<Conversation>(`/conversations/${id}`),
  },
  orders: {
    create: (data: CreateOrderDto) =>
      post<Order>('/orders', data),
  },
}
```

### Drag & Drop
```
Library     : @hello-pangea/dnd
Use case    : Kanban pipeline, workflow builder, label reorder
Reason      : Maintained fork dari react-beautiful-dnd, stabil
```

---

## BACKEND — apps/api

### Core
```
Framework   : NestJS 10.x
Pattern     : Modular monolith (BUKAN microservice untuk sekarang)
```

### Module Structure
```
apps/api/src/
├── main.ts
├── app.module.ts
├── modules/
│   ├── auth/          ← JWT, refresh token, guards, strategies
│   ├── user/          ← user profile, preferences
│   ├── tenant/        ← workspace, onboarding wizard
│   ├── channel/       ← channel connections (WA, IG, dll — multi per tenant)
│   ├── inbox/         ← unified inbox management
│   ├── conversation/  ← percakapan, pesan, assignment
│   ├── contact/       ← CRM contacts, segmentasi
│   ├── lead/          ← leads, pipeline kanban
│   ├── order/         ← order lifecycle
│   ├── payment/       ← payment (Xendit per tenant + Midtrans untuk subscription)
│   ├── broadcast/     ← campaign, WA template management
│   ├── ai/            ← AI engine (reply, intent, sentiment, tools)
│   ├── agent/         ← AI agent management (multi-agent per tenant)
│   ├── catalog/       ← produk, varian, inventory
│   ├── analytics/     ← reporting, metrics, insight generation
│   ├── workflow/      ← workflow engine
│   ├── integration/   ← integration hub + adapter registry
│   ├── webhook/       ← incoming webhooks (WA, Xendit, TikTok, dll)
│   ├── notification/  ← push, WA, email notifications
│   ├── billing/       ← subscription, AI credit, top-up
│   ├── branch/        ← multi-cabang
│   ├── label/         ← dynamic labels
│   └── storage/       ← MinIO interface
│
├── common/
│   ├── decorators/    ← @CurrentTenant, @RequirePermission, @ApiPagination
│   ├── filters/       ← GlobalExceptionFilter
│   ├── guards/        ← JwtAuthGuard, PermissionGuard, TenantGuard
│   ├── interceptors/  ← LoggingInterceptor, TransformInterceptor
│   ├── pipes/         ← ZodValidationPipe, ParseUUIDPipe
│   └── middleware/    ← TenantMiddleware (inject tenantId ke request)
│
└── config/            ← ConfigModule, env validation dengan Zod
```

### Module File Structure (Wajib Konsisten)
```
modules/conversation/
├── conversation.module.ts
├── conversation.controller.ts   ← hanya routing + DTO handling
├── conversation.service.ts      ← business logic
├── conversation.repository.ts   ← database queries
├── dto/
│   ├── create-conversation.dto.ts
│   ├── update-conversation.dto.ts
│   └── conversation-filters.dto.ts
├── entities/
│   └── conversation.entity.ts   ← response type (bukan Prisma model)
└── conversation.spec.ts         ← unit tests
```

### NestJS Patterns
```typescript
// Controller — hanya routing
@Controller('conversations')
@UseGuards(JwtAuthGuard)
export class ConversationController {
  constructor(private readonly conversationService: ConversationService) {}

  @Get()
  @RequirePermission('inbox:read')
  async list(
    @CurrentTenant() tenantId: string,
    @Query() filters: ConversationFiltersDto,
  ) {
    return this.conversationService.findAll(tenantId, filters)
  }
}

// Service — business logic
@Injectable()
export class ConversationService {
  constructor(
    private readonly conversationRepo: ConversationRepository,
    private readonly aiService: AiService,
  ) {}

  async findAll(tenantId: string, filters: ConversationFilters) {
    // business logic di sini
    return this.conversationRepo.findMany(tenantId, filters)
  }
}

// Repository — database queries
@Injectable()
export class ConversationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findMany(tenantId: string, filters: ConversationFilters) {
    return this.prisma.conversation.findMany({
      where: {
        tenantId,    // WAJIB SELALU ADA
        ...buildWhereClause(filters),
        deletedAt: null,  // soft delete
      },
      select: {       // SELALU gunakan select, tidak boleh ambil semua field
        id: true,
        status: true,
        channel: true,
        contact: { select: { id: true, name: true, phone: true } },
        assignedAgent: { select: { id: true, name: true } },
        lastMessageAt: true,
        createdAt: true,
      },
      orderBy: { lastMessageAt: 'desc' },
      skip: filters.page * filters.limit,
      take: filters.limit,
    })
  }
}
```

### Validation
```typescript
// DTO dengan class-validator
export class CreateOrderDto {
  @IsUUID()
  productId: string

  @IsInt()
  @Min(1)
  @Max(100)
  quantity: number

  @IsPhoneNumber('ID')
  customerPhone: string

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  shippingAddress: string

  @IsEnum(['BCA_VA', 'MANDIRI_VA', 'QRIS', 'GOPAY', 'COD'])
  paymentMethod: PaymentMethod
}

// Zod untuk external data (AI responses, webhook payloads)
const xenditWebhookSchema = z.object({
  id: z.string(),
  status: z.enum(['PAID', 'EXPIRED', 'FAILED']),
  amount: z.number().positive(),
  externalId: z.string(),
})
```

---

## CHANNEL MANAGEMENT — modules/channel

### Filosofi
```
Setiap tenant bisa connect BANYAK channel.
Setiap channel adalah entitas terpisah di database.
Tidak ada konfigurasi channel di environment variable API —
  semua credential channel disimpan di database (encrypted AES-256).

BERBEDA dari env variable yang hanya untuk:
  - Platform-level credentials (AI API, storage, email, dll)
  - Infrastructure config (DB URL, Redis URL, dll)
```

### Channel Types
```typescript
type ChannelType =
  | 'WHATSAPP'      // Meta Cloud API — per nomor WA
  | 'INSTAGRAM'     // Instagram Graph API — per akun IG
  | 'FACEBOOK'      // Facebook Messenger — per Facebook Page
  | 'TIKTOK'        // TikTok Business — per akun TikTok
  | 'TELEGRAM'      // Telegram Bot — per bot token
  | 'LIVECHAT'      // Widget — per domain website
  | 'TOKOPEDIA'     // Roadmap Phase 2
  | 'SHOPEE'        // Roadmap Phase 2
  | 'LAZADA'        // Roadmap Phase 2
```

### Channel Data Model
```typescript
// Disimpan di DB, bukan env var
interface Channel {
  id: string
  tenantId: string
  type: ChannelType
  name: string              // label yang tenant buat: "WA Toko Utama"
  isActive: boolean
  credentials: string       // AES-256 encrypted JSON
  webhookUrl: string        // URL webhook untuk channel ini (generated)
  status: 'CONNECTED' | 'DISCONNECTED' | 'ERROR'
  lastError?: string
  metadata: Record<string, unknown>  // phone number, username, dll
  createdAt: Date
  updatedAt: Date
}

// Decrypted credentials shape per channel type:
type WhatsAppCredentials = {
  phoneNumberId: string
  accessToken: string
  verifyToken: string
  appSecret: string
}

type TelegramCredentials = {
  botToken: string
  botUsername: string
}
```

---

## XENDIT INTEGRATION — modules/payment

### Filosofi Penting
```
ChatOmni TIDAK punya merchant account Xendit platform-wide.
Setiap tenant punya akun Xendit sendiri.
ChatOmni hanya:
  1. Membantu onboarding akun Xendit (via Xendit SubAccount API)
  2. Generate payment request pakai credential tenant
  3. Menerima dan memforward webhook ke tenant
  4. Menampilkan status payment
```

### Xendit SubAccount Onboarding Flow
```typescript
// Flow: tenant daftar Xendit dari dalam ChatOmni

// Step 1: Input email
// Step 2: ChatOmni buat SubAccount via Xendit API
POST https://api.xendit.co/sub-accounts
Body: {
  email: tenantEmail,
  type: "OWNED",
  public_profile: { business_name: tenantStoreName }
}
// Xendit return: subAccountId + API keys untuk subaccount ini

// Step 3: Simpan ke DB (encrypted)
await db.tenantPaymentConfig.create({
  tenantId,
  provider: 'XENDIT',
  subAccountId: xenditSubAccountId,
  secretKey: encrypt(xenditApiKey),       // AES-256
  publicKey: encrypt(xenditPublicKey),
  verificationStatus: 'PENDING',
  activePaymentMethods: [],
})

// Step 4: Tenant verifikasi KYB di Xendit (redirect / modal)
// Step 5: Xendit webhook → update verificationStatus → 'VERIFIED'
// Step 6: Fetch active payment methods dari Xendit API
//         Simpan ke activePaymentMethods di DB
```

### Generate Payment (Pakai Credential Tenant)
```typescript
// Setiap kali generate invoice/VA/QRIS:
// Ambil credential tenant dari DB, decrypt, pakai untuk API call

async createPaymentLink(tenantId: string, orderData: OrderData) {
  const config = await this.getDecryptedPaymentConfig(tenantId)

  const xendit = new Xendit({ secretKey: config.secretKey })

  return xendit.Invoice.createInvoice({
    externalId: `${tenantId}-${orderData.orderId}`,
    amount: orderData.total,
    payerEmail: orderData.customerEmail,
    description: `Order ${orderData.orderId} - ${config.storeName}`,
    invoiceDuration: 86400, // 24 jam
    successRedirectUrl: `${config.storeUrl}/order/${orderData.orderId}/success`,
  })
}
```

### Xendit Webhook Routing
```typescript
// Satu webhook endpoint, routing ke tenant yang tepat
// Xendit kirim ke: api.chatomni.com/webhook/xendit/{tenantId}

@Post('xendit/:tenantId')
async handleXenditWebhook(
  @Param('tenantId') tenantId: string,
  @Body() payload: unknown,
  @Headers('x-callback-token') token: string,
) {
  // Verifikasi token dengan callback token milik tenant (bukan platform)
  const config = await this.getPaymentConfig(tenantId)
  if (!verifyXenditToken(token, config.webhookToken)) throw new UnauthorizedException()

  const parsed = xenditWebhookSchema.parse(payload)
  await this.paymentService.processWebhook(tenantId, parsed)
}
```

---

## MIDTRANS — PLATFORM BILLING ONLY

```
Midtrans digunakan HANYA untuk billing subscription ChatOmni.
(Bukan untuk payment tenant — itu pakai Xendit masing-masing.)

Credential Midtrans disimpan di environment variable (platform-level).

Flow subscription:
  Tenant pilih paket → Midtrans Snap payment page
  → Bayar → webhook → update subscription status di DB

Recurring billing:
  Midtrans Subscription API untuk auto-charge bulanan
```

---

## AI ENGINE — packages/ai

### Model Routing
```typescript
type AIModel = 'claude-haiku-4-5-20251001' | 'claude-sonnet-4-6'

function selectModel(ctx: ConversationContext): AIModel {
  const score = calculateComplexityScore(ctx)
  if (score >= 7) return 'claude-sonnet-4-6'
  return 'claude-haiku-4-5-20251001'
}

function calculateComplexityScore(ctx: ConversationContext): number {
  let score = 0
  if (ctx.sentimentScore < -0.5) score += 4   // negatif/marah
  if (ctx.messageCount > 10) score += 2        // percakapan panjang
  if (ctx.hasComplaintKeyword) score += 3      // keyword komplain
  if (ctx.orderValue > 1_000_000) score += 2  // order besar
  if (ctx.isEscalated) score += 5             // sudah eskalasi
  return score
}
```

### Multi AI Agent System
```typescript
// Setiap tenant bisa punya banyak AIAgent dengan config berbeda
interface AIAgent {
  id: string
  tenantId: string
  name: string                    // "Sari", "Dino", dll
  avatarUrl?: string
  description: string
  isActive: boolean
  
  // Behavior config
  language: 'id' | 'en' | 'bilingual'
  tone: 'formal' | 'casual' | 'friendly'
  emojiUsage: 'frequent' | 'sometimes' | 'never'
  
  // Guidelines — natural language, bukan JSON/YAML
  guidelines: string              // instruksi bebas dari owner
  
  // Knowledge base IDs yang dipakai agent ini
  knowledgeBaseIds: string[]
  
  // Tools yang aktif untuk agent ini
  enabledTools: AIToolType[]
  
  // Channel assignment
  assignedChannels: string[]      // channel IDs
  
  // Jam aktif
  activeHours: WorkingHours
  
  // Eskalasi
  escalationConfig: EscalationConfig
  
  // Routing
  priority: number                // kalau ada multiple agent, mana yang diprioritaskan
}

// Build system prompt untuk setiap agent
function buildSystemPrompt(agent: AIAgent, context: RuntimeContext): string {
  return `
Kamu adalah ${agent.name}, AI customer service dari toko "${context.storeName}".
${getToneInstruction(agent.tone)}
${getLanguageInstruction(agent.language)}

INFORMASI TOKO:
${context.storeInfo}

PRODUK DAN KATALOG:
${context.catalogSummary}

PENGETAHUAN DAN FAQ:
${context.knowledgeBase}

INSTRUKSI KHUSUS DARI PEMILIK TOKO:
${agent.guidelines}

ATURAN YANG TIDAK BISA DILANGGAR:
- Hanya jawab berdasarkan informasi yang ada di atas
- Kalau tidak tahu, akui dan tawarkan eskalasi ke CS manusia
- Jangan buat janji yang tidak ada di knowledge base
- Untuk info harga dan stok, WAJIB cek dari database (jangan asumsi)
- Kalau confidence rendah, sarankan eskalasi

KONTEKS CUSTOMER:
${context.customerContext}

RIWAYAT PERCAKAPAN TERAKHIR:
${context.recentMessages}
`.trim()
}
```

### Prompt Caching (Wajib Aktif)
```typescript
// System prompt panjang (knowledge base, katalog, guidelines) di-cache
// Cache write: bayar 1x. Cache hit: hemat 90% biaya.
// Cache key: hash dari content (refresh saat update)

// Implementasi dengan Anthropic prompt caching:
const response = await anthropic.messages.create({
  model: selectedModel,
  max_tokens: 1024,
  system: [
    {
      type: 'text',
      text: systemPrompt,
      cache_control: { type: 'ephemeral' }, // AKTIFKAN SELALU
    }
  ],
  messages: recentMessages,
})
```

### AI Tool Registry
```typescript
// Registry semua tools yang tersedia
// Tools bisa on/off per tenant, per agent

const AI_TOOLS: Record<AIToolType, AIToolDefinition> = {
  check_stock: {
    name: 'check_stock',
    description: 'Cek stok produk dari database secara realtime',
    useCredits: false,
    requiresIntegration: null,
    handler: async (params, ctx) => {
      const stock = await catalogService.checkStock(ctx.tenantId, params.productName, params.variant)
      return { available: stock > 0, quantity: stock }
    },
    cacheSeconds: 60,
    inputSchema: z.object({
      productName: z.string(),
      variant: z.string().optional(),
    }),
  },

  check_shipping_cost: {
    name: 'check_shipping_cost',
    description: 'Cek ongkos kirim ke tujuan tertentu',
    useCredits: false,
    requiresIntegration: 'BITESHIP',
    handler: async (params, ctx) => {
      return biteshipService.getCost(ctx.tenantId, params)
    },
    cacheSeconds: 1800, // 30 menit
    inputSchema: z.object({
      destinationCity: z.string(),
      weightGram: z.number().positive(),
      couriers: z.array(z.string()).optional(),
    }),
  },

  track_shipment: {
    name: 'track_shipment',
    description: 'Cek status pengiriman berdasarkan nomor resi',
    useCredits: false,
    requiresIntegration: null,
    handler: async (params, ctx) => {
      return binderbyte.track(params.trackingNumber, params.courier)
    },
    cacheSeconds: 300, // 5 menit
    inputSchema: z.object({
      trackingNumber: z.string(),
      courier: z.string().optional(),
    }),
  },

  check_order_status: {
    name: 'check_order_status',
    description: 'Cek status order customer',
    useCredits: false,
    requiresIntegration: null,
    handler: async (params, ctx) => {
      return orderService.getStatus(ctx.tenantId, params)
    },
    cacheSeconds: 120,
    inputSchema: z.object({
      orderId: z.string().optional(),
      customerPhone: z.string().optional(),
    }),
  },

  create_booking: {
    name: 'create_booking',
    description: 'Buat booking/janji temu di kalender',
    useCredits: true,
    requiresIntegration: 'GOOGLE_CALENDAR',
    handler: async (params, ctx) => {
      return googleCalendarService.createEvent(ctx.tenantId, params)
    },
    cacheSeconds: 0,
    inputSchema: z.object({
      title: z.string(),
      dateTime: z.string(),
      durationMinutes: z.number(),
      customerName: z.string(),
      customerPhone: z.string(),
    }),
  },
}

// Tool execution dengan caching
async function executeTool(
  toolName: AIToolType,
  params: unknown,
  ctx: AIToolContext,
): Promise<unknown> {
  const tool = AI_TOOLS[toolName]

  // Cek apakah integrasi yang dibutuhkan aktif
  if (tool.requiresIntegration) {
    const isActive = await integrationService.isActive(ctx.tenantId, tool.requiresIntegration)
    if (!isActive) return { error: `Integrasi ${tool.requiresIntegration} belum aktif` }
  }

  // Cek cache
  const cacheKey = `tool:${toolName}:${ctx.tenantId}:${hashParams(params)}`
  if (tool.cacheSeconds > 0) {
    const cached = await redis.get(cacheKey)
    if (cached) return JSON.parse(cached)
  }

  // Eksekusi
  const result = await tool.handler(tool.inputSchema.parse(params), ctx)

  // Simpan ke cache
  if (tool.cacheSeconds > 0) {
    await redis.setex(cacheKey, tool.cacheSeconds, JSON.stringify(result))
  }

  // Deduct credit jika perlu
  if (tool.useCredits) {
    await billingService.deductCredit(ctx.tenantId, 1)
  }

  return result
}
```

### Memory & Context Management
```typescript
interface ConversationMemory {
  // Short-term: pesan 10 terakhir (Redis, TTL 24 jam)
  recentMessages: Message[]

  // Medium-term: summary (generated + disimpan di DB)
  // Di-generate setiap 20 pesan oleh Haiku (murah)
  conversationSummary?: string

  // Long-term: dari CRM (persisten)
  customerProfile: {
    name: string
    totalOrders: number
    totalSpending: number
    lastOrderDate?: Date
    preferredProducts: string[]
    isVIP: boolean
    notes?: string
  }
}

// Jangan kirim full history — kirim memory yang sudah di-distil
function buildMessageHistory(memory: ConversationMemory): Message[] {
  const messages: Message[] = []

  if (memory.conversationSummary) {
    messages.push({
      role: 'user',
      content: `[Ringkasan percakapan sebelumnya: ${memory.conversationSummary}]`,
    })
    messages.push({ role: 'assistant', content: '[Baik, saya paham konteks sebelumnya]' })
  }

  messages.push(...memory.recentMessages)
  return messages
}
```

---

## WORKFLOW ENGINE — modules/workflow

### Prinsip
```
Workflow adalah KONFIGURASI DATA (JSON di DB), bukan kode.
WorkflowProcessor membaca konfigurasi dan eksekusi di runtime.
Tenant bisa ubah workflow tanpa perlu deploy ulang.
```

### Data Model
```typescript
interface Workflow {
  id: string
  tenantId: string
  name: string
  description?: string
  isActive: boolean
  priority: number
  trigger: WorkflowTrigger
  conditions: WorkflowCondition[]    // semua harus terpenuhi (AND)
  actions: WorkflowAction[]          // dieksekusi berurutan
  stats: { totalRuns: number; successRuns: number; lastRunAt?: Date }
  createdBy: string
  createdAt: Date
}

interface WorkflowAction {
  id: string
  type: ActionType
  params: Record<string, unknown>
  delaySeconds?: number              // delay sebelum action ini (untuk follow-up)
  continueOnError: boolean           // kalau false, stop workflow saat action ini gagal
}
```

### Workflow Processor (di Worker)
```typescript
@Processor(QUEUES.WORKFLOW)
export class WorkflowProcessor {
  async process(job: Job<WorkflowJobData>) {
    const { tenantId, triggerType, triggerData } = job.data

    // Ambil semua workflow aktif yang match trigger
    const workflows = await this.workflowRepo.findByTrigger(tenantId, triggerType)

    for (const workflow of workflows) {
      // Evaluasi conditions
      if (!this.evaluateConditions(workflow.conditions, triggerData)) continue

      // Eksekusi actions
      for (const action of workflow.actions) {
        if (action.delaySeconds && action.delaySeconds > 0) {
          // Schedule delayed action
          await this.workflowQueue.add(
            JOBS.EXECUTE_ACTION,
            { tenantId, actionId: action.id, context: triggerData },
            { delay: action.delaySeconds * 1000 },
          )
        } else {
          await this.executeAction(tenantId, action, triggerData)
        }
      }

      // Update stats
      await this.workflowRepo.incrementStats(workflow.id)
    }
  }
}
```

---

## INTEGRATION ADAPTER PATTERN — packages/integrations

### Interface
```typescript
// Semua integrasi implement interface yang sama
interface IntegrationAdapter<TCredentials, TConfig> {
  type: IntegrationType
  name: string

  // Validasi credentials sebelum disimpan
  validateCredentials(credentials: TCredentials): Promise<boolean>

  // Test koneksi
  testConnection(credentials: TCredentials): Promise<{ success: boolean; message: string }>

  // Health check (dipanggil periodik)
  healthCheck(credentials: TCredentials): Promise<boolean>
}

// Error isolation — WAJIB wrap semua external call
async function withIntegrationSafety<T>(
  tenantId: string,
  integrationName: string,
  fn: () => Promise<T>,
  fallback?: T,
): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    // Log error tapi JANGAN throw — jangan break platform
    logger.error({ tenantId, integrationName, error }, 'Integration error')
    await integrationService.recordError(tenantId, integrationName, error)
    if (fallback !== undefined) return fallback
    throw new IntegrationError(integrationName, error)
  }
}
```

---

## DATABASE

### Primary
```
Engine      : PostgreSQL 16
ORM         : Prisma 5.x
Pooling     : PgBouncer (production)
Connection  : Pool via PgBouncer URL, Direct URL untuk migrations
```

### Prisma Rules
```typescript
// WAJIB: setiap tabel punya kolom ini
model Conversation {
  id        String    @id @default(cuid())
  tenantId  String    // WAJIB, index
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  deletedAt DateTime? // soft delete

  @@index([tenantId])
  @@index([tenantId, status])    // composite untuk query umum
  @@index([tenantId, createdAt]) // untuk sort
}

// WAJIB: soft delete — jangan pernah hard delete
// Prisma middleware untuk filter deletedAt IS NULL secara global
// Kecuali ketika perlu akses data yang sudah di-delete (audit log)

// WAJIB: gunakan select, jangan ambil semua field
// SALAH:
prisma.contact.findMany({ where: { tenantId } })
// BENAR:
prisma.contact.findMany({
  where: { tenantId, deletedAt: null },
  select: { id: true, name: true, phone: true },
})
```

### Cache
```
Engine  : Redis 7.x
Client  : ioredis

Key convention:
  {namespace}:{tenantId}:{identifier}
  
Contoh:
  inbox:ten123:unread_count       → TTL 30 detik
  ai:cache:ten123:{promptHash}    → TTL 1 jam
  tool:check_stock:ten123:{hash}  → TTL 60 detik
  session:usr456:refresh          → TTL 7 hari
  rate:ten123:wa_api              → TTL 60 detik
```

### Object Storage
```
Engine  : MinIO (self-hosted)
Domain  : storage.chatomni.com
CDN     : Cloudflare proxy

Bucket lifecycle:
  */exports/     → auto-delete 7 hari
  */chat-media/  → auto-delete 90 hari

URL types:
  Public (gambar produk, avatar) → direct URL via Cloudflare
  Private (invoice, export)      → pre-signed URL, TTL 15 menit
```

---

## QUEUE — apps/worker

```
Engine  : BullMQ 5.x
Backed  : Redis

Queue names:
  ai-reply          → proses AI response (priority queue)
  broadcast         → kirim broadcast WA (rate limited)
  follow-up         → follow-up automation
  notification      → push/WA/email notifications
  webhook-process   → proses incoming webhook
  report-generate   → generate laporan berat
  order-tracking    → cek status resi periodik
  workflow          → eksekusi workflow

Rules:
  Semua job harus idempotent (aman kalau dijalankan ulang)
  Retry: 3x dengan exponential backoff
  Dead letter: job yang selalu gagal → DLQ → alert admin
  Priority: ai-reply paling tinggi (user menunggu)
```

---

## SECURITY

### Auth Flow
```
Login → POST /auth/login
      → { accessToken (15m), refreshToken (7d) }

accessToken  → Zustand (memory) — reset saat page refresh
refreshToken → httpOnly cookie — tidak bisa diakses JS

Setiap request → Bearer token di Authorization header
Token expired → silent refresh via /auth/refresh
Refresh gagal → redirect ke login + clear store
```

### Admin Security (WAJIB — tidak boleh dikompromikan)
```
Domain      : admin.chatomni.com
DNS         : Tidak di public DNS (private only atau VPN)
Layer 1     : IP Whitelist via Traefik (whitelist IP founder/tim)
Layer 2     : Basic Auth (username + password di env)
Layer 3     : JWT login dengan role SUPERADMIN
Audit       : Semua aksi dicatat (user, action, target, IP, timestamp)
Alert       : Telegram notif realtime untuk login attempt dari IP asing
```

### Encryption
```typescript
// AES-256-GCM untuk semua sensitive data di DB:
// - Channel credentials (WA token, IG token, dll)
// - Xendit API keys per tenant
// - Google OAuth tokens per tenant
// - Midtrans keys (platform level)

// packages/utils/src/encryption.ts
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto'

const ALGORITHM = 'aes-256-gcm'

export function encrypt(text: string, key: string): string {
  const iv = randomBytes(16)
  const cipher = createCipheriv(ALGORITHM, Buffer.from(key, 'hex'), iv)
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()
  return [iv.toString('hex'), authTag.toString('hex'), encrypted.toString('hex')].join(':')
}

export function decrypt(encryptedText: string, key: string): string {
  const [ivHex, authTagHex, encryptedHex] = encryptedText.split(':')
  const decipher = createDecipheriv(ALGORITHM, Buffer.from(key, 'hex'), Buffer.from(ivHex, 'hex'))
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'))
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, 'hex')),
    decipher.final(),
  ]).toString('utf8')
}
```

### Checklist Security
```
✅ Rate limiting per endpoint (nestjs-throttler + Redis)
✅ Input validation (class-validator + Zod)
✅ SQL injection prevention (Prisma parameterized queries)
✅ XSS prevention (helmet.js + DOMPurify di frontend)
✅ CORS whitelist (hanya domain yang diizinkan)
✅ Webhook signature verification (WA, Xendit, TikTok, dll)
✅ Sensitive data encryption AES-256-GCM
✅ Audit log untuk aksi penting
✅ Multi-tenant isolation (tenantId di setiap query)
✅ Admin IP whitelist + basic auth + JWT SUPERADMIN
✅ HTTPS everywhere (Traefik + Let's Encrypt)
✅ Integration credentials encrypted di DB
✅ OAuth tokens encrypted
✅ Pre-signed URL untuk private assets (TTL 15 menit)
✅ Channel credentials encrypted per tenant di DB
✅ Tidak ada WA/IG/TikTok credential di env var
```

---

## ENVIRONMENT VARIABLES

```bash
# ─── PLATFORM (bukan tenant) ───────────────────────────────────

# App
NODE_ENV=production
PORT=3000
APP_URL=https://app.chatomni.com
API_URL=https://api.chatomni.com
ADMIN_URL=https://admin.chatomni.com

# Database
DATABASE_URL=postgresql://user:pass@pgbouncer:5432/chatomni
DIRECT_DATABASE_URL=postgresql://user:pass@postgres:5432/chatomni
REDIS_URL=redis://:password@redis:6379

# Auth
JWT_SECRET=                    # min 64 chars random
JWT_REFRESH_SECRET=            # min 64 chars, BEDA dari JWT_SECRET
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Admin
ADMIN_BASIC_AUTH_USER=
ADMIN_BASIC_AUTH_PASS=
ADMIN_IP_WHITELIST=            # comma-separated IPs

# Encryption (untuk data sensitif di DB)
ENCRYPTION_KEY=                # exactly 64 hex chars (32 bytes = AES-256)

# ─── PLATFORM-LEVEL SERVICES ────────────────────────────────────

# AI (platform owns API key, usage ditagihkan ke tenant via AI Credit)
ANTHROPIC_API_KEY=

# Storage (self-hosted MinIO)
MINIO_ENDPOINT=storage.chatomni.com
MINIO_PORT=443
MINIO_USE_SSL=true
MINIO_ACCESS_KEY=
MINIO_SECRET_KEY=
MINIO_BUCKET_NAME=chatomni-prod

# Email (platform — untuk system email: invoice, alert, dll)
RESEND_API_KEY=
RESEND_FROM_EMAIL=noreply@chatomni.com

# Platform subscription billing (Midtrans — bukan Xendit)
MIDTRANS_SERVER_KEY=
MIDTRANS_CLIENT_KEY=
MIDTRANS_IS_PRODUCTION=true

# Logistics (shared API key — tenant bisa override dengan key sendiri)
BITESHIP_API_KEY=
BINDERBYTE_API_KEY=

# Google OAuth (platform-level — untuk OAuth flow connect Google Workspace)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=https://api.chatomni.com/integrations/google/callback

# Xendit SubAccount (untuk onboarding tenant baru)
XENDIT_PLATFORM_SECRET_KEY=    # platform key untuk buat sub-account

# Monitoring
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
SENTRY_DSN=

# ─── CATATAN PENTING ────────────────────────────────────────────
# Credential channel (WA, IG, TikTok, dll) → TIDAK di sini
# → Disimpan di database table `channels` (encrypted AES-256)
# → Setiap tenant punya credential sendiri
#
# Credential Xendit per tenant → TIDAK di sini
# → Disimpan di database table `tenant_payment_configs` (encrypted)
#
# Google OAuth tokens per tenant → TIDAK di sini
# → Disimpan di database table `tenant_integrations` (encrypted)
```

---

## INFRASTRUCTURE

### Server Phases
```
Phase 1 (0-100 tenant):
  1x Hetzner CPX31: 4 vCPU, 8GB — semua service
  Singapura DC (< 20ms ke Indonesia)
  ~€15/bulan = Rp 260K

Phase 2 (100-300 tenant):
  1x CPX41: 8 vCPU, 16GB — API + Worker
  1x CPX31: 4 vCPU, 8GB — DB + Redis
  ~€44/bulan = Rp 760K

Phase 3 (300+ tenant):
  Horizontal scaling
  Managed DB (Neon atau Supabase)
  Dedicated Redis
```

### Docker Services
```yaml
services:
  api:         # NestJS API (port 3000)
  worker:      # NestJS Worker (no port exposed)
  web:         # Next.js Dashboard (port 3001)
  admin:       # Next.js Admin (port 3002, private network only)
  postgres:    # PostgreSQL 16
  pgbouncer:   # Connection pooler
  redis:       # Redis 7
  minio:       # MinIO (port 9000 API, 9001 Console)
  traefik:     # Reverse proxy + SSL + IP whitelist
```

### CI/CD
```
GitHub Actions:
  Push ke branch  → lint + type-check + unit tests
  Merge ke main   → build Docker image → push ke GHCR
  Tag v*.*.* 	  → production deploy via Coolify

Coolify:
  Auto-pull dari GHCR saat ada image baru
  Zero-downtime deploy
  Rollback 1 klik
```

### Monitoring & Alerts
```
Uptime Kuma   → health check semua services
Telegram Bot  → alert realtime ke founder
Pino          → structured JSON logs
Sentry        → error tracking + performance

Alert triggers:
  CPU > 80% selama 5 menit     → Warning
  RAM > 85%                     → Warning
  Disk > 80%                    → Critical (action segera)
  API error rate > 5%           → Critical
  Redis down                    → Critical
  Queue backlog > 1000 jobs     → Warning
  MinIO storage > 80%           → Critical
  Integration error rate > 10%  → Warning (per integration)
  Admin login dari IP baru      → Critical (notif langsung)
```

---

## API DESIGN STANDARDS

### REST Conventions
```
GET    /resource              → list (paginated)
GET    /resource/:id          → single item
POST   /resource              → create
PATCH  /resource/:id          → partial update
DELETE /resource/:id          → soft delete

Query params:
  ?page=1&limit=20
  ?sort=createdAt&order=desc
  ?q=keyword (full-text search)
  ?status=open&agentId=xxx (filters)
  ?include=contact,agent (eager load)
```

### Response Format (Konsisten Semua Endpoint)
```typescript
// Success — single item
{ "data": { ...item }, "meta": { "requestId": "xxx" } }

// Success — list
{
  "data": [ ...items ],
  "meta": { "total": 100, "page": 1, "limit": 20, "totalPages": 5, "requestId": "xxx" }
}

// Error
{
  "error": {
    "code": "VALIDATION_ERROR",       // machine-readable
    "message": "Nama tidak boleh kosong",  // human-readable (Bahasa Indonesia)
    "field": "name",                  // untuk form error highlighting
    "requestId": "xxx"
  }
}
```

---

## DEPENDENCY VERSIONS

```json
{
  "frontend": {
    "next": "14.x",
    "react": "18.x",
    "tailwindcss": "3.x",
    "@tanstack/react-query": "5.x",
    "zustand": "4.x",
    "react-hook-form": "7.x",
    "zod": "3.x",
    "socket.io-client": "4.x",
    "lucide-react": "latest",
    "nuqs": "latest",
    "@hello-pangea/dnd": "latest"
  },
  "backend": {
    "@nestjs/core": "10.x",
    "prisma": "5.x",
    "bullmq": "5.x",
    "class-validator": "0.14.x",
    "class-transformer": "0.5.x",
    "socket.io": "4.x",
    "pino": "9.x",
    "@anthropic-ai/sdk": "latest",
    "xendit-node": "6.x",
    "midtrans-client": "latest",
    "ioredis": "5.x",
    "googleapis": "latest",
    "resend": "latest",
    "minio": "latest",
    "helmet": "latest",
    "node-cron": "3.x",
    "casl": "6.x"
  },
  "infrastructure": {
    "postgresql": "16.x",
    "redis": "7.x",
    "minio": "latest stable",
    "traefik": "3.x"
  }
}
```

---

## QUICK REFERENCE — Architecture Decisions

| Keputusan | Pilihan | Alasan |
|---|---|---|
| Channel credentials | Di DB (encrypted), bukan env var | Multi-tenant, setiap tenant beda credential |
| Xendit | SubAccount per tenant | Tenant punya akun sendiri, dana langsung masuk ke mereka |
| Platform billing | Midtrans | Untuk subscription ChatOmni, terpisah dari payment tenant |
| AI model | Claude Haiku + Sonnet dual model | Hemat + pintar, auto-routing berdasarkan complexity |
| Workflow | Data-driven (JSON config) | Tenant bisa ubah tanpa deploy ulang |
| Integration | Adapter pattern + error isolation | Satu integrasi down tidak break platform |
| Storage | MinIO self-hosted | Data sovereignty, predictable cost, S3-compatible |
| CDN storage | Cloudflare proxy | Free, DDoS protection, SSL otomatis |
| Drag & drop | @hello-pangea/dnd | Maintained fork dari react-beautiful-dnd |
| Monorepo | Turborepo | Nx terlalu kompleks untuk solo dev |
| Package mgr | pnpm | Lebih cepat dan efisien dari npm |
| Backend | NestJS | Express terlalu barebone, structured DI |
| ORM | Prisma | Type safety terbaik, migration smooth |
| Queue | BullMQ | Redis-backed, battle-tested |
| Auth | JWT custom | NextAuth opinionated, Clerk mahal |

---

*Version: 4.0.0 — FINAL*
*April 2026*
*Platform: ChatOmni*

> INGAT: Dokumen ini adalah hukum untuk coding agent.
> Channel credential = di DB bukan env var.
> Xendit = per tenant, bukan platform.
> Midtrans = platform billing only.
> Setiap query WAJIB include tenantId.
