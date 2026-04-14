# API Design — ChatOmni
## AI Omnichannel Sales & CS Platform
### Version 5.0

> Dokumen ini adalah referensi desain API untuk seluruh tim.
> Setiap endpoint harus mengikuti konvensi ini tanpa pengecualian.
> Sumber kebenaran: TECH_STACK_BIBLE_v4.md + PRODUCT_SPEC_V5.md

---

## PRINSIP API

```
1. REST-first — semua endpoint mengikuti REST conventions
2. Consistent response format — semua endpoint return format yang sama
3. Multi-tenant safe — setiap request wajib include tenantId (dari JWT)
4. Versioned — semua endpoint di-prefix dengan /v1/
5. Documented — OpenAPI 3.0 (Swagger) di-generate otomatis dari NestJS decorators
6. Paginated — semua list endpoint wajib support pagination
7. Type-safe — semua input/output di-validasi dengan Zod + class-validator
```

---

## BASE URL

```
Production : https://api.chatomni.com/v1
Staging    : https://api-staging.chatomni.com/v1
Local      : http://localhost:3000/v1
```

---

## AUTHENTICATION

### Header
```http
Authorization: Bearer <accessToken>
```

### Token Lifecycle
```
POST /v1/auth/login         → { accessToken (15m), refreshToken (7d, httpOnly cookie) }
POST /v1/auth/refresh       → { accessToken (15m) }
POST /v1/auth/logout        → clear refresh cookie
```

### Auth Endpoints

```http
POST   /v1/auth/register
POST   /v1/auth/login
POST   /v1/auth/logout
POST   /v1/auth/refresh
POST   /v1/auth/forgot-password
POST   /v1/auth/reset-password
POST   /v1/auth/verify-email
```

**Request: POST /v1/auth/login**
```json
{
  "email": "owner@toko.com",
  "password": "hashme"
}
```

**Response: 200**
```json
{
  "data": {
    "accessToken": "eyJ...",
    "user": {
      "id": "cuid",
      "email": "owner@toko.com",
      "name": "Budi",
      "role": "OWNER",
      "tenantId": "ten_xxx"
    }
  },
  "meta": { "requestId": "req_xxx" }
}
```

---

## RESPONSE FORMAT (WAJIB KONSISTEN)

### Success — Single Item
```json
{
  "data": { "...item" },
  "meta": { "requestId": "req_xxx" }
}
```

### Success — List (Paginated)
```json
{
  "data": ["...items"],
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 20,
    "totalPages": 5,
    "requestId": "req_xxx"
  }
}
```

### Error
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Nama tidak boleh kosong",
    "field": "name",
    "requestId": "req_xxx"
  }
}
```

### Error Codes
```
VALIDATION_ERROR       → 400 — input tidak valid
UNAUTHORIZED           → 401 — token tidak valid / expired
FORBIDDEN              → 403 — tidak ada permission
NOT_FOUND              → 404 — resource tidak ditemukan
CONFLICT               → 409 — duplikat data
RATE_LIMITED           → 429 — terlalu banyak request
INTEGRATION_ERROR      → 502 — integrasi eksternal error
INTERNAL_ERROR         → 500 — server error
CREDIT_INSUFFICIENT    → 402 — AI credit habis
TENANT_QUOTA_EXCEEDED  → 403 — quota paket terlampaui
```

---

## QUERY PARAMS STANDAR

```
?page=1            → halaman (default: 1)
?limit=20          → item per halaman (default: 20, max: 100)
?sort=createdAt    → field untuk sort
?order=desc        → asc | desc (default: desc)
?q=keyword         → full-text search
?status=open       → filter by status (tergantung resource)
?include=contact   → eager load relasi
?from=2026-01-01   → date range filter (from)
?to=2026-04-13     → date range filter (to)
```

---

## MODULE 1 — INBOX ENGINE

### Conversations

```http
GET    /v1/conversations                    → list semua percakapan (filtered)
GET    /v1/conversations/:id                → detail percakapan + pesan terakhir
GET    /v1/conversations/:id/messages       → list pesan (paginated, cursor-based)
POST   /v1/conversations/:id/messages       → kirim pesan
PATCH  /v1/conversations/:id               → update status/assignment
POST   /v1/conversations/:id/assign         → assign ke agent
POST   /v1/conversations/:id/resolve        → resolve percakapan
POST   /v1/conversations/:id/snooze         → snooze percakapan
POST   /v1/conversations/:id/reopen         → reopen percakapan
POST   /v1/conversations/:id/transfer       → transfer ke agent lain
GET    /v1/conversations/:id/notes          → internal notes
POST   /v1/conversations/:id/notes          → tambah internal note
```

**Query Params: GET /v1/conversations**
```
?status=open|bot|pending|resolved|snoozed|spam
?channelType=WHATSAPP|INSTAGRAM|FACEBOOK|TIKTOK|TELEGRAM|LIVECHAT
?channelId=ch_xxx
?agentId=usr_xxx
?priority=urgent|hot|normal|low
?label=hot-lead
?unreadOnly=true
?sort=lastMessageAt&order=desc
```

**Response: GET /v1/conversations/:id**
```json
{
  "data": {
    "id": "conv_xxx",
    "status": "OPEN",
    "priority": "HOT",
    "channel": {
      "id": "ch_xxx",
      "type": "WHATSAPP",
      "name": "WA Toko Utama"
    },
    "contact": {
      "id": "cnt_xxx",
      "name": "Budi Santoso",
      "phone": "+6281234567890",
      "avatarUrl": null,
      "segment": "LOYAL"
    },
    "assignedAgent": {
      "id": "usr_xxx",
      "name": "Sari",
      "avatarUrl": null
    },
    "labels": ["hot-lead", "vip"],
    "lastMessage": {
      "content": "Mau order dong",
      "type": "TEXT",
      "sentAt": "2026-04-13T10:00:00Z",
      "direction": "INBOUND"
    },
    "unreadCount": 3,
    "isWaWindowOpen": true,
    "waWindowExpiresAt": "2026-04-14T10:00:00Z",
    "aiHandling": false,
    "createdAt": "2026-04-13T09:00:00Z",
    "lastMessageAt": "2026-04-13T10:00:00Z"
  },
  "meta": { "requestId": "req_xxx" }
}
```

**Request: POST /v1/conversations/:id/messages**
```json
{
  "type": "TEXT",
  "content": "Halo kak, ada yang bisa dibantu?",
  "templateId": null
}
```

---

### Messages

```http
GET    /v1/messages/:id                     → detail pesan
POST   /v1/messages/:id/react               → react ke pesan
```

**Message Types**
```
TEXT | IMAGE | VIDEO | AUDIO | DOCUMENT | LOCATION | STICKER
TEMPLATE | INTERACTIVE_BUTTON | INTERACTIVE_LIST
PRODUCT_CARD | ORDER_CARD | PAYMENT_LINK
```

---

### Labels

```http
GET    /v1/labels                           → list semua label tenant
POST   /v1/labels                           → buat label baru
PATCH  /v1/labels/:id                       → update label
DELETE /v1/labels/:id                       → hapus label
POST   /v1/conversations/:id/labels         → attach label ke conversation
DELETE /v1/conversations/:id/labels/:labelId → detach label
```

---

## MODULE 2 — AI ENGINE

### AI Agents

```http
GET    /v1/ai-agents                        → list semua AI agent
POST   /v1/ai-agents                        → buat AI agent baru
GET    /v1/ai-agents/:id                    → detail AI agent
PATCH  /v1/ai-agents/:id                    → update AI agent
DELETE /v1/ai-agents/:id                    → hapus AI agent
PATCH  /v1/ai-agents/:id/toggle             → aktif/nonaktif AI agent
POST   /v1/ai-agents/:id/test               → test AI agent (simulasi chat)
```

**Request: POST /v1/ai-agents**
```json
{
  "name": "Sari",
  "description": "CS Agent untuk pertanyaan umum",
  "avatarUrl": null,
  "language": "id",
  "tone": "friendly",
  "emojiUsage": "sometimes",
  "guidelines": "Kalau customer tanya ukuran, tanya dulu berat dan tinggi badannya...",
  "knowledgeBaseIds": ["kb_xxx"],
  "enabledTools": ["check_stock", "check_order_status", "check_shipping_cost"],
  "assignedChannelIds": ["ch_xxx"],
  "activeHours": {
    "monday": { "from": "08:00", "to": "22:00" },
    "tuesday": { "from": "08:00", "to": "22:00" },
    "saturday": { "from": "09:00", "to": "21:00" },
    "sunday": null
  },
  "escalationConfig": {
    "onLowConfidence": true,
    "confidenceThreshold": 70,
    "onKeywords": ["komplain", "kecewa", "refund"],
    "onMessageCount": 15,
    "onOrderValueAbove": 1000000
  },
  "priority": 1
}
```

---

### AI Reply

```http
POST   /v1/ai/reply                         → trigger AI reply manual
POST   /v1/ai/suggest                       → AI Suggest Reply (pakai credit)
POST   /v1/ai/analyze-intent               → analisis intent pesan
POST   /v1/ai/analyze-sentiment            → analisis sentiment
```

**Request: POST /v1/ai/suggest**
```json
{
  "conversationId": "conv_xxx"
}
```

**Response: POST /v1/ai/suggest**
```json
{
  "data": {
    "suggestions": [
      "Halo kak! Kami ada promo diskon 20% sampai akhir April 😊",
      "Halo kak, boleh saya bantu cek stok dan harganya?",
      "Selamat datang kak! Ada yang bisa kami bantu hari ini?"
    ],
    "creditsUsed": 1,
    "creditsRemaining": 4999
  },
  "meta": { "requestId": "req_xxx" }
}
```

---

### Knowledge Base

```http
GET    /v1/knowledge-bases                  → list knowledge base
POST   /v1/knowledge-bases                  → buat knowledge base
GET    /v1/knowledge-bases/:id              → detail knowledge base
PATCH  /v1/knowledge-bases/:id              → update knowledge base
DELETE /v1/knowledge-bases/:id              → hapus knowledge base
POST   /v1/knowledge-bases/:id/documents    → upload dokumen (PDF, txt, link)
DELETE /v1/knowledge-bases/:id/documents/:docId → hapus dokumen
POST   /v1/knowledge-bases/:id/sync         → re-embed / sync knowledge base
GET    /v1/knowledge-bases/:id/qna          → list QnA
POST   /v1/knowledge-bases/:id/qna          → tambah QnA
PATCH  /v1/knowledge-bases/:id/qna/:qnaId   → update QnA
DELETE /v1/knowledge-bases/:id/qna/:qnaId   → hapus QnA
```

---

## MODULE 3 — COMMERCE ENGINE

### Catalog / Products

```http
GET    /v1/products                         → list produk (dengan filter, paginated)
POST   /v1/products                         → tambah produk
GET    /v1/products/:id                     → detail produk + varian
PATCH  /v1/products/:id                     → update produk
DELETE /v1/products/:id                     → soft delete produk
POST   /v1/products/import                  → import CSV
GET    /v1/products/export                  → export CSV
PATCH  /v1/products/:id/toggle              → aktif/nonaktif produk
```

**Request: POST /v1/products**
```json
{
  "name": "Kaos Polos Premium",
  "sku": "KP-001",
  "description": "Kaos 100% cotton combed 30s",
  "itemType": "product",
  "categoryId": "cat_xxx",
  "tags": ["casual", "premium", "bestseller"],
  "price": 120000,
  "memberPrice": 100000,
  "wholesalePrice": 85000,
  "wholesaleMinQty": 10,
  "weightGram": 200,
  "dimensionCm": { "length": 30, "width": 20, "height": 2 },
  "images": ["https://storage.chatomni.com/..."],
  "variants": [
    {
      "name": "S / Hitam",
      "sku": "KP-001-S-BLK",
      "price": null,
      "stock": 50,
      "attributes": { "size": "S", "color": "Hitam" }
    },
    {
      "name": "M / Hitam",
      "sku": "KP-001-M-BLK",
      "price": null,
      "stock": 30,
      "attributes": { "size": "M", "color": "Hitam" }
    }
  ],
  "lowStockThreshold": 5
}
```

---

### Promos

```http
GET    /v1/promos                           → list promo aktif + historis
POST   /v1/promos                           → buat promo baru
GET    /v1/promos/:id                       → detail promo
PATCH  /v1/promos/:id                       → update promo
DELETE /v1/promos/:id                       → hapus promo
PATCH  /v1/promos/:id/toggle                → aktif/nonaktif promo
GET    /v1/promos/active                    → promo yang sedang aktif (untuk AI)
```

**Request: POST /v1/promos**
```json
{
  "name": "Flash Sale April",
  "discountType": "PERCENTAGE",
  "discountValue": 20,
  "minOrderAmount": 0,
  "applicableProductIds": ["prod_xxx"],
  "applicableCategoryIds": [],
  "startDate": "2026-04-01T00:00:00Z",
  "endDate": "2026-04-30T23:59:59Z",
  "isActive": true
}
```

---

### Orders

```http
GET    /v1/orders                           → list order (paginated + filter)
POST   /v1/orders                           → buat draft order
GET    /v1/orders/:id                       → detail order
PATCH  /v1/orders/:id                       → update order
DELETE /v1/orders/:id                       → cancel order
POST   /v1/orders/:id/confirm               → konfirmasi order
POST   /v1/orders/:id/payment-link          → generate & kirim payment link
POST   /v1/orders/:id/ship                  → tandai sudah dikirim + input resi
POST   /v1/orders/:id/deliver               → tandai sudah diterima
POST   /v1/orders/:id/cancel                → cancel order
GET    /v1/orders/:id/invoice               → ambil invoice (redirect ke PDF)
POST   /v1/orders/:id/invoice/send          → kirim invoice ke customer
POST   /v1/orders/:id/notes                 → tambah catatan order
```

**Request: POST /v1/orders**
```json
{
  "conversationId": "conv_xxx",
  "contactId": "cnt_xxx",
  "items": [
    {
      "productId": "prod_xxx",
      "variantId": "var_xxx",
      "quantity": 2,
      "price": 120000
    }
  ],
  "shippingAddress": {
    "name": "Budi Santoso",
    "phone": "+6281234567890",
    "street": "Jl. Sudirman No. 1",
    "city": "Jakarta Selatan",
    "province": "DKI Jakarta",
    "postalCode": "12190"
  },
  "shipping": {
    "courier": "jne",
    "service": "REG",
    "cost": 15000,
    "estimatedDays": "3-4"
  },
  "discountCode": "APRIL20",
  "paymentMethod": "BCA_VA",
  "notes": "Mohon bungkus rapi",
  "invoiceTemplateId": "inv_tpl_xxx"
}
```

**Order Status Flow**
```
DRAFT → CONFIRMED → PAID → PROCESSING → SHIPPED → DELIVERED
                  ↘ EXPIRED (payment tidak masuk sebelum deadline)
               ↘ CANCELLED (di-cancel sebelum PAID)
```

---

### Shipping

```http
POST   /v1/shipping/check-cost              → cek ongkir via Biteship
POST   /v1/shipping/track                   → tracking resi via Binderbyte
```

**Request: POST /v1/shipping/check-cost**
```json
{
  "originCity": "Jakarta Selatan",
  "destinationCity": "Bandung",
  "weightGram": 500,
  "couriers": ["jne", "sicepat", "anteraja"]
}
```

---

## MODULE 4 — CRM ENGINE

### Contacts

```http
GET    /v1/contacts                         → list kontak (paginated + filter)
POST   /v1/contacts                         → tambah kontak manual
GET    /v1/contacts/:id                     → profil 360° kontak
PATCH  /v1/contacts/:id                     → update kontak
DELETE /v1/contacts/:id                     → soft delete kontak
POST   /v1/contacts/import                  → import CSV
GET    /v1/contacts/export                  → export CSV (dengan filter)
POST   /v1/contacts/merge                   → merge duplikat kontak
GET    /v1/contacts/:id/conversations       → riwayat percakapan
GET    /v1/contacts/:id/orders              → riwayat order
POST   /v1/contacts/:id/notes              → tambah notes
```

**Query Params: GET /v1/contacts**
```
?segment=NEW|REGULAR|LOYAL|VIP|AT_RISK|CHURNED|COLD_LEAD
?label=hot-lead
?minSpending=500000
?city=Jakarta
?q=budi
```

---

### Leads & Pipeline

```http
GET    /v1/pipelines                        → list pipeline
POST   /v1/pipelines                        → buat pipeline
GET    /v1/pipelines/:id                    → detail pipeline + stage + leads
PATCH  /v1/pipelines/:id                    → update pipeline
DELETE /v1/pipelines/:id                    → hapus pipeline
POST   /v1/pipelines/:id/stages             → tambah stage
PATCH  /v1/pipelines/:id/stages/:stageId    → update stage
DELETE /v1/pipelines/:id/stages/:stageId    → hapus stage

GET    /v1/leads                            → list leads (semua pipeline)
POST   /v1/leads                            → buat lead baru
GET    /v1/leads/:id                        → detail lead
PATCH  /v1/leads/:id                        → update lead
DELETE /v1/leads/:id                        → hapus lead
PATCH  /v1/leads/:id/stage                  → pindah stage (drag & drop)
POST   /v1/leads/:id/notes                  → tambah notes
```

---

## MODULE 5 — BROADCAST ENGINE

### Broadcasts / Campaigns

```http
GET    /v1/broadcasts                       → list campaign broadcast
POST   /v1/broadcasts                       → buat campaign baru
GET    /v1/broadcasts/:id                   → detail campaign + analytics
PATCH  /v1/broadcasts/:id                   → update campaign (sebelum kirim)
DELETE /v1/broadcasts/:id                   → hapus campaign
POST   /v1/broadcasts/:id/send              → kirim sekarang
POST   /v1/broadcasts/:id/schedule          → jadwalkan pengiriman
POST   /v1/broadcasts/:id/cancel            → batalkan pengiriman (jika scheduled)
GET    /v1/broadcasts/:id/analytics         → analytics detail (sent, read, reply, order)
```

**Request: POST /v1/broadcasts**
```json
{
  "name": "Campaign Lebaran 2026",
  "channelId": "ch_xxx",
  "templateId": "tpl_xxx",
  "audience": {
    "type": "SEGMENT",
    "segments": ["LOYAL", "VIP"],
    "labels": ["pernah-beli-baju"],
    "minSpending": 500000
  },
  "scheduledAt": "2026-04-20T08:00:00Z",
  "isAbTest": false
}
```

---

### Follow-up Automation (Workflow-based)

```http
GET    /v1/workflows                        → list semua workflow
POST   /v1/workflows                        → buat workflow baru
GET    /v1/workflows/:id                    → detail workflow
PATCH  /v1/workflows/:id                    → update workflow
DELETE /v1/workflows/:id                    → hapus workflow
PATCH  /v1/workflows/:id/toggle             → aktif/nonaktif workflow
GET    /v1/workflows/:id/logs               → execution logs
POST   /v1/workflows/templates              → list template workflow built-in
POST   /v1/workflows/from-template/:tplId   → buat dari template
```

---

## MODULE 6 — ANALYTICS ENGINE

```http
GET    /v1/analytics/dashboard             → data dashboard utama (real-time + periodik)
GET    /v1/analytics/revenue              → laporan revenue (breakdown channel/agent/produk)
GET    /v1/analytics/agents              → performa agent (response time, CSAT, closing)
GET    /v1/analytics/ai                  → AI usage (cost, credit, model distribution)
GET    /v1/analytics/conversations       → statistik percakapan
GET    /v1/analytics/campaigns           → performa campaign broadcast
GET    /v1/analytics/products            → produk terlaris, conversion
GET    /v1/analytics/customers           → segmentasi dan behavior customer
POST   /v1/analytics/export              → export laporan ke CSV/Excel
```

**Query Params: GET /v1/analytics/dashboard**
```
?period=today|week|month|custom
?from=2026-04-01
?to=2026-04-13
?branchId=br_xxx
```

---

## MODULE 8 — INTEGRATIONS HUB

### Channels

```http
GET    /v1/channels                         → list semua channel tenant
POST   /v1/channels                         → connect channel baru
GET    /v1/channels/:id                     → detail channel + status
PATCH  /v1/channels/:id                     → update konfigurasi channel
DELETE /v1/channels/:id                     → disconnect channel
POST   /v1/channels/:id/reconnect           → reconnect channel yang error
POST   /v1/channels/:id/test                → test kirim pesan
GET    /v1/channels/:id/logs                → log error/event channel
```

**Request: POST /v1/channels (WhatsApp)**
```json
{
  "type": "WHATSAPP",
  "name": "WA Toko Utama",
  "credentials": {
    "phoneNumberId": "123456789",
    "accessToken": "EAABxxx...",
    "verifyToken": "random_verify_token",
    "appSecret": "app_secret_xxx"
  }
}
```

---

### Integrations (Xendit, Google, Biteship, dll)

```http
GET    /v1/integrations                     → list semua integrasi + status
GET    /v1/integrations/:type               → detail integrasi tertentu
POST   /v1/integrations/xendit/connect      → mulai onboarding Xendit
POST   /v1/integrations/google/oauth        → OAuth flow Google
POST   /v1/integrations/biteship/connect    → koneksi Biteship dengan API key
DELETE /v1/integrations/:type               → disconnect integrasi
```

---

## MODULE 9 — SETTINGS ENGINE

### Tenant / Workspace

```http
GET    /v1/tenant                           → get tenant info + settings
PATCH  /v1/tenant                           → update tenant settings
GET    /v1/tenant/members                   → list semua member (agent + manager + dll)
POST   /v1/tenant/members/invite            → invite member baru via email
DELETE /v1/tenant/members/:userId           → remove member
```

### Branches

```http
GET    /v1/branches                         → list cabang
POST   /v1/branches                         → buat cabang baru
GET    /v1/branches/:id                     → detail cabang
PATCH  /v1/branches/:id                     → update cabang
DELETE /v1/branches/:id                     → hapus cabang
```

### Users & Roles

```http
GET    /v1/users/me                         → profil user yang login
PATCH  /v1/users/me                         → update profil
PATCH  /v1/users/me/password                → ganti password
PATCH  /v1/users/:id/role                   → update role member (OWNER only)
GET    /v1/roles                            → list role yang tersedia
```

---

## MODULE 10 — BILLING ENGINE

```http
GET    /v1/billing/subscription            → status subscription aktif
GET    /v1/billing/plans                   → list semua paket + harga
POST   /v1/billing/subscribe               → subscribe/upgrade paket
POST   /v1/billing/cancel                  → cancel subscription
GET    /v1/billing/invoices                → list invoice subscription
GET    /v1/billing/credits                 → status AI credit (sisa, usage history)
POST   /v1/billing/credits/topup           → top-up AI credit
GET    /v1/billing/usage                   → usage detail per fitur
```

**Response: GET /v1/billing/credits**
```json
{
  "data": {
    "balance": 4850,
    "totalAllocated": 5000,
    "usedThisMonth": 150,
    "resetDate": "2026-05-01T00:00:00Z",
    "autoTopup": {
      "enabled": true,
      "threshold": 500,
      "amount": 10000
    }
  },
  "meta": { "requestId": "req_xxx" }
}
```

---

## WEBHOOKS INCOMING

```http
POST   /v1/webhook/whatsapp/:channelId     → Meta Cloud API webhook
POST   /v1/webhook/instagram/:channelId    → Instagram webhook
POST   /v1/webhook/facebook/:channelId     → Facebook Messenger webhook
POST   /v1/webhook/tiktok/:channelId       → TikTok Business webhook
POST   /v1/webhook/telegram/:channelId     → Telegram webhook
POST   /v1/webhook/xendit/:tenantId        → Xendit payment webhook
POST   /v1/webhook/midtrans               → Midtrans subscription webhook
POST   /v1/webhook/external/:tenantId/:key → Custom external webhook (untuk Workflow trigger)
```

---

## WEBSOCKET EVENTS (Socket.io)

### Connection
```
ws://ws.chatomni.com
Auth: Bearer token di handshake query atau header
```

### Client → Server (emit)
```
join:tenant    → join room tenant (setelah auth)
join:conv      → join room conversation tertentu (untuk typing indicator)
leave:conv     → leave room conversation
typing:start   → sedang mengetik
typing:stop    → berhenti mengetik
```

### Server → Client (on)
```
message:new          → pesan baru masuk (di conversation manapun)
message:status       → status pesan berubah (delivered, read)
conversation:new     → percakapan baru masuk
conversation:update  → update status/assignment/label conversation
conversation:assigned → conversation di-assign ke agent ini
agent:typing         → agent lain sedang mengetik
queue:update         → update jumlah queue realtime
notification         → notif push (order baru, dll)
ai:reply:start       → AI mulai generate reply (untuk loading indicator)
ai:reply:done        → AI selesai, pesan sudah dikirim
credit:update        → AI credit balance berubah
```

---

## RATE LIMITING

```
Global           : 1000 req/menit per tenant
AI endpoints     : 100 req/menit per tenant
Broadcast send   : 10 req/menit per tenant
Webhook incoming : 500 req/menit per channel
Auth endpoints   : 10 req/menit per IP
```

---

## ADMIN INTERNAL API (admin.chatomni.com)

> PRIVATE — IP Whitelist + Basic Auth + SUPERADMIN JWT

```http
GET    /admin/v1/tenants                    → list semua tenant
GET    /admin/v1/tenants/:id                → detail tenant
PATCH  /admin/v1/tenants/:id/status         → suspend/aktifkan tenant
GET    /admin/v1/stats                      → platform-wide statistics
GET    /admin/v1/ai-costs                   → monitoring biaya AI per tenant
POST   /admin/v1/credits/grant              → grant extra credit ke tenant
GET    /admin/v1/audit-logs                 → audit log semua aksi admin
```

---

*Version: 5.0*
*April 2026*
*Platform: ChatOmni (app.chatomni.com)*

> Setiap perubahan API WAJIB didokumentasikan di sini sebelum implementasi.
> Breaking changes harus di-version (v2/).
> Lihat DATABASE_SCHEMA.md untuk struktur data, DEPLOYMENT.md untuk setup server.
