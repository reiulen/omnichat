# Database Schema — ChatOmni
## AI Omnichannel Sales & CS Platform
### Version 5.0

> Dokumen ini adalah referensi schema database tunggal.
> ORM: Prisma 5.x | Engine: PostgreSQL 16
> SETIAP perubahan schema WAJIB diupdate di dokumen ini + migration file.
> Multi-tenant: setiap tabel (kecuali platform-level) WAJIB punya kolom `tenantId`.
> Soft delete: gunakan `deletedAt` — jangan hard delete data produksi.

---

## PRISMA RULES (WAJIB)

```typescript
// Kolom WAJIB ada di setiap tabel
model AnyTable {
  id        String    @id @default(cuid())
  tenantId  String    // WAJIB, selalu di-index
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  deletedAt DateTime? // soft delete — nullable

  @@index([tenantId])
}

// Index WAJIB yang harus ada
@@index([tenantId])
@@index([tenantId, status])    // untuk filter status
@@index([tenantId, createdAt]) // untuk sort by date
@@index([tenantId, deletedAt]) // untuk filter soft-delete
```

---

## ATURAN UMUM

```
1. ID           : cuid() — tidak pakai autoincrement
2. Encrypted    : Tandai kolom sensitif dengan @comment("encrypted AES-256-GCM")
3. Soft delete  : Semua tabel utama pakai deletedAt (nullable DateTime)
4. Timestamps   : createdAt + updatedAt di semua tabel
5. Enum         : Definisi sebagai Prisma enum, bukan string
6. Index        : Setiap kolom yang sering di-WHERE atau JOIN wajib di-index
7. Composite    : Kolom kombinasi yang sering dipakai → composite index
```

---

## MODULE: AUTH & TENANT

### Table: `tenants`

```prisma
model Tenant {
  id              String    @id @default(cuid())
  name            String
  slug            String    @unique        // untuk URL: app.chatomni.com/t/slug
  email           String    @unique        // email owner (primary)
  phone           String?
  logoUrl         String?
  timezone        String    @default("Asia/Jakarta")
  locale          String    @default("id")
  status          TenantStatus @default(TRIAL)
  trialEndsAt     DateTime?
  currentPlanId   String?
  planExpiresAt   DateTime?
  aiCreditBalance Int       @default(0)
  storeName       String?
  storeUrl        String?
  storeAddress    String?
  
  // Relations
  users           User[]
  channels        Channel[]
  conversations   Conversation[]
  contacts        Contact[]
  orders          Order[]
  products        Product[]
  aiAgents        AIAgent[]
  workflows       Workflow[]
  broadcasts      Broadcast[]
  branches        Branch[]
  labels          Label[]
  knowledgeBases  KnowledgeBase[]
  paymentConfig   TenantPaymentConfig?
  subscription    Subscription?
  integrations    TenantIntegration[]

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  deletedAt       DateTime?

  @@index([status])
  @@index([slug])
}

enum TenantStatus {
  TRIAL
  ACTIVE
  SUSPENDED
  CANCELLED
  EXPIRED
}
```

---

### Table: `users`

```prisma
model User {
  id              String    @id @default(cuid())
  tenantId        String
  email           String
  passwordHash    String
  name            String
  avatarUrl       String?
  phone           String?
  role            UserRole  @default(AGENT)
  isActive        Boolean   @default(true)
  lastLoginAt     DateTime?
  emailVerifiedAt DateTime?
  notificationSettings Json   @default("{}")
  
  // Relations
  tenant          Tenant    @relation(fields: [tenantId], references: [id])
  assignedConversations Conversation[] @relation("AssignedAgent")
  messages        Message[]
  internalNotes   InternalNote[]
  auditLogs       AuditLog[]

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  deletedAt       DateTime?

  @@unique([tenantId, email])
  @@index([tenantId])
  @@index([tenantId, role])
  @@index([tenantId, isActive])
}

enum UserRole {
  OWNER
  MANAGER
  SUPERVISOR
  AGENT
  MARKETING
  FINANCE
}
```

---

### Table: `refresh_tokens`

```prisma
model RefreshToken {
  id          String    @id @default(cuid())
  userId      String
  token       String    @unique
  expiresAt   DateTime
  revokedAt   DateTime?
  deviceInfo  String?
  ipAddress   String?
  
  user        User      @relation(fields: [userId], references: [id])

  createdAt   DateTime  @default(now())

  @@index([userId])
  @@index([token])
}
```

---

## MODULE: CHANNELS

### Table: `channels`

```prisma
model Channel {
  id              String        @id @default(cuid())
  tenantId        String
  type            ChannelType
  name            String
  isActive        Boolean       @default(true)
  status          ChannelStatus @default(DISCONNECTED)
  credentials     String        /// @encrypted AES-256-GCM
  webhookUrl      String?
  webhookSecret   String?
  lastError       String?
  lastErrorAt     DateTime?
  metadata        Json          @default("{}")
  
  // Relations
  tenant          Tenant        @relation(fields: [tenantId], references: [id])
  conversations   Conversation[]
  broadcasts      Broadcast[]
  aiAgents        AIAgentChannel[]

  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt
  deletedAt       DateTime?

  @@index([tenantId])
  @@index([tenantId, type])
  @@index([tenantId, isActive])
}

enum ChannelType {
  WHATSAPP
  INSTAGRAM
  FACEBOOK
  TIKTOK
  TELEGRAM
  LIVECHAT
  TOKOPEDIA   // Roadmap Phase 2
  SHOPEE      // Roadmap Phase 2
  LAZADA      // Roadmap Phase 2
}

enum ChannelStatus {
  CONNECTED
  DISCONNECTED
  ERROR
  CONNECTING
}
```

---

## MODULE: INBOX ENGINE

### Table: `conversations`

```prisma
model Conversation {
  id                  String              @id @default(cuid())
  tenantId            String
  channelId           String
  contactId           String
  assignedAgentId     String?
  branchId            String?
  status              ConversationStatus  @default(OPEN)
  priority            ConversationPriority @default(NORMAL)
  aiHandling          Boolean             @default(false)
  aiAgentId           String?
  unreadCount         Int                 @default(0)
  lastMessageAt       DateTime?
  resolvedAt          DateTime?
  snoozedUntil        DateTime?
  
  // WhatsApp window
  isWaWindowOpen      Boolean             @default(false)
  waWindowExpiresAt   DateTime?
  
  // Context for AI (stored summary)
  conversationSummary String?             // summary per 20 pesan
  
  // Relations
  tenant              Tenant              @relation(fields: [tenantId], references: [id])
  channel             Channel             @relation(fields: [channelId], references: [id])
  contact             Contact             @relation(fields: [contactId], references: [id])
  assignedAgent       User?               @relation("AssignedAgent", fields: [assignedAgentId], references: [id])
  branch              Branch?             @relation(fields: [branchId], references: [id])
  aiAgent             AIAgent?            @relation(fields: [aiAgentId], references: [id])
  messages            Message[]
  labels              ConversationLabel[]
  internalNotes       InternalNote[]
  orders              Order[]
  lead                Lead?
  csatScore           CsatScore?

  createdAt           DateTime            @default(now())
  updatedAt           DateTime            @updatedAt
  deletedAt           DateTime?

  @@index([tenantId])
  @@index([tenantId, status])
  @@index([tenantId, status, priority])
  @@index([tenantId, channelId])
  @@index([tenantId, contactId])
  @@index([tenantId, assignedAgentId])
  @@index([tenantId, lastMessageAt])
  @@index([tenantId, aiHandling])
}

enum ConversationStatus {
  OPEN
  BOT
  PENDING
  RESOLVED
  SNOOZED
  SPAM
}

enum ConversationPriority {
  URGENT
  HOT
  NORMAL
  LOW
}
```

---

### Table: `messages`

```prisma
model Message {
  id              String          @id @default(cuid())
  tenantId        String
  conversationId  String
  senderId        String?         // userId jika dari agent, null jika dari AI atau customer
  senderType      MessageSender
  direction       MessageDirection
  type            MessageType
  content         String?
  mediaUrl        String?
  mediaType       String?
  mediaSizeBytes  Int?
  templateId      String?
  templateData    Json?
  externalId      String?         // ID dari platform (WA message ID, dll)
  status          MessageStatus   @default(SENT)
  deliveredAt     DateTime?
  readAt          DateTime?
  failureReason   String?
  
  // AI metadata (jika pesan dari AI)
  aiModel         String?         // model yang digunakan
  aiCreditsUsed   Float?
  aiIntent        String?         // intent yang terdeteksi
  aiSentiment     String?
  aiConfidence    Float?
  
  // Relations
  tenant          Tenant          @relation(fields: [tenantId], references: [id])
  conversation    Conversation    @relation(fields: [conversationId], references: [id])
  sender          User?           @relation(fields: [senderId], references: [id])
  reactions       MessageReaction[]

  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  @@index([tenantId])
  @@index([conversationId])
  @@index([conversationId, createdAt])
  @@index([tenantId, createdAt])
  @@index([externalId])
}

enum MessageSender {
  CUSTOMER
  AGENT
  AI
  SYSTEM
}

enum MessageDirection {
  INBOUND
  OUTBOUND
}

enum MessageType {
  TEXT
  IMAGE
  VIDEO
  AUDIO
  DOCUMENT
  LOCATION
  STICKER
  TEMPLATE
  INTERACTIVE_BUTTON
  INTERACTIVE_LIST
  PRODUCT_CARD
  ORDER_CARD
  PAYMENT_LINK
  SYSTEM_NOTE
}

enum MessageStatus {
  PENDING
  SENT
  DELIVERED
  READ
  FAILED
}
```

---

### Table: `internal_notes`

```prisma
model InternalNote {
  id              String    @id @default(cuid())
  tenantId        String
  conversationId  String
  authorId        String
  content         String
  mentionedUserIds String[] // @mention agent lain
  
  conversation    Conversation @relation(fields: [conversationId], references: [id])
  author          User         @relation(fields: [authorId], references: [id])

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  @@index([tenantId])
  @@index([conversationId])
}
```

---

### Table: `labels`

```prisma
model Label {
  id              String    @id @default(cuid())
  tenantId        String
  name            String
  color           String    @default("#3B82F6")
  emoji           String?
  category        LabelCategory @default(CONVERSATION)
  isSystem        Boolean   @default(false) // label sistem tidak bisa dihapus
  isArchived      Boolean   @default(false)
  sortOrder       Int       @default(0)
  
  tenant          Tenant    @relation(fields: [tenantId], references: [id])
  conversations   ConversationLabel[]
  contacts        ContactLabel[]

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  @@unique([tenantId, name])
  @@index([tenantId])
}

model ConversationLabel {
  conversationId String
  labelId        String
  addedById      String?
  
  conversation   Conversation @relation(fields: [conversationId], references: [id])
  label          Label        @relation(fields: [labelId], references: [id])
  
  createdAt      DateTime @default(now())

  @@id([conversationId, labelId])
}

enum LabelCategory {
  CONVERSATION
  CONTACT
  ORDER
  LEAD
}
```

---

## MODULE: AI ENGINE (V5)

### Table: `ai_agents`

```prisma
model AIAgent {
  id                  String          @id @default(cuid())
  tenantId            String
  name                String
  description         String?
  avatarUrl           String?
  isActive            Boolean         @default(true)
  language            AILanguage      @default(ID)
  tone                AITone          @default(FRIENDLY)
  emojiUsage          AIEmojiUsage    @default(SOMETIMES)
  guidelines          String?         // natural language instructions
  priority            Int             @default(0)
  
  // Style System (V5)
  styleConfig         Json            @default("{}") // brand style override
  
  // Tools
  enabledTools        String[]        // AIToolType[]
  
  // Escalation config
  escalationConfig    Json            @default("{}")
  
  // Active hours
  activeHours         Json            @default("{}")
  
  // Relations
  tenant              Tenant          @relation(fields: [tenantId], references: [id])
  channels            AIAgentChannel[]
  knowledgeBases      AIAgentKnowledgeBase[]
  conversations       Conversation[]

  createdAt          DateTime         @default(now())
  updatedAt          DateTime         @updatedAt
  deletedAt          DateTime?

  @@index([tenantId])
  @@index([tenantId, isActive])
}

model AIAgentChannel {
  agentId     String
  channelId   String
  
  agent       AIAgent  @relation(fields: [agentId], references: [id])
  channel     Channel  @relation(fields: [channelId], references: [id])

  @@id([agentId, channelId])
}

enum AILanguage {
  ID
  EN
  BILINGUAL
}

enum AITone {
  FORMAL
  CASUAL
  FRIENDLY
  PREMIUM
}

enum AIEmojiUsage {
  FREQUENT
  SOMETIMES
  NEVER
}
```

---

### Table: `ai_usage_logs` (V5 — Cost Control)

```prisma
model AIUsageLog {
  id              String    @id @default(cuid())
  tenantId        String
  conversationId  String?
  messageId       String?
  agentId         String?
  model           String    // claude-haiku-4-5 | claude-sonnet-4-6
  inputTokens     Int
  outputTokens    Int
  cacheHit        Boolean   @default(false)
  creditsUsed     Float
  costUsd         Float
  intent          String?
  complexityScore Int?
  routingReason   String?   // kenapa dipilih model ini
  
  createdAt       DateTime  @default(now())

  @@index([tenantId])
  @@index([tenantId, createdAt])
  @@index([tenantId, model])
}
```

---

### Table: `winning_patterns` (V5 — Learning Engine)

```prisma
model WinningPattern {
  id              String    @id @default(cuid())
  tenantId        String
  intent          String
  responsePattern String
  tone            String?
  closingRate     Float     @default(0)
  totalSamples    Int       @default(0)
  tags            String[]
  isActive        Boolean   @default(true)
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  @@index([tenantId])
  @@index([tenantId, intent])
  @@index([tenantId, closingRate])
}
```

---

### Table: `knowledge_bases`

```prisma
model KnowledgeBase {
  id              String    @id @default(cuid())
  tenantId        String
  name            String
  description     String?
  isDefault       Boolean   @default(false)
  
  tenant          Tenant    @relation(fields: [tenantId], references: [id])
  documents       KBDocument[]
  qnas            KBQnA[]
  aiAgents        AIAgentKnowledgeBase[]

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  deletedAt       DateTime?

  @@index([tenantId])
}

model KBDocument {
  id              String        @id @default(cuid())
  tenantId        String
  knowledgeBaseId String
  name            String
  type            KBDocumentType
  source          String        // URL atau path file
  content         String?       // extracted text
  status          KBDocumentStatus @default(PENDING)
  errorMessage    String?
  tags            String[]
  
  knowledgeBase   KnowledgeBase @relation(fields: [knowledgeBaseId], references: [id])

  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  @@index([knowledgeBaseId])
  @@index([tenantId])
}

model KBQnA {
  id              String    @id @default(cuid())
  tenantId        String
  knowledgeBaseId String
  question        String
  answer          String
  tags            String[]
  
  knowledgeBase   KnowledgeBase @relation(fields: [knowledgeBaseId], references: [id])

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  @@index([knowledgeBaseId])
  @@index([tenantId])
}

model AIAgentKnowledgeBase {
  agentId         String
  knowledgeBaseId String
  
  agent           AIAgent       @relation(fields: [agentId], references: [id])
  knowledgeBase   KnowledgeBase @relation(fields: [knowledgeBaseId], references: [id])

  @@id([agentId, knowledgeBaseId])
}

enum KBDocumentType {
  PDF
  TEXT
  URL
  QNA
}

enum KBDocumentStatus {
  PENDING
  PROCESSING
  READY
  ERROR
}
```

---

## MODULE: COMMERCE ENGINE

### Table: `products`

```prisma
model Product {
  id                  String        @id @default(cuid())
  tenantId            String
  categoryId          String?
  name                String
  sku                 String?
  description         String?
  itemType            ProductItemType @default(PRODUCT)
  tags                String[]
  images              String[]      // array URL from MinIO
  price               Int           // dalam Rupiah
  memberPrice         Int?
  wholesalePrice      Int?
  wholesaleMinQty     Int?
  weightGram          Int?
  dimensionCm         Json?         // { length, width, height }
  isActive            Boolean       @default(true)
  lowStockThreshold   Int           @default(5)
  
  // Best Seller Engine (V5)
  totalOrders         Int           @default(0)
  totalRevenue        BigInt        @default(0)
  conversionRate      Float         @default(0)
  last7DaysOrders     Int           @default(0)
  
  // Relations
  tenant              Tenant        @relation(fields: [tenantId], references: [id])
  category            ProductCategory? @relation(fields: [categoryId], references: [id])
  variants            ProductVariant[]
  orderItems          OrderItem[]
  promos              ProductPromo[]
  waitlists           StockWaitlist[]

  createdAt           DateTime      @default(now())
  updatedAt           DateTime      @updatedAt
  deletedAt           DateTime?

  @@index([tenantId])
  @@index([tenantId, isActive])
  @@index([tenantId, categoryId])
  @@index([tenantId, totalOrders])
  @@index([tenantId, last7DaysOrders])
}

model ProductVariant {
  id              String    @id @default(cuid())
  tenantId        String
  productId       String
  name            String
  sku             String?
  attributes      Json      @default("{}") // { size: "M", color: "Hitam" }
  price           Int?      // null = pakai harga produk
  stock           Int       @default(0)
  isActive        Boolean   @default(true)
  
  product         Product   @relation(fields: [productId], references: [id])
  orderItems      OrderItem[]
  stockLogs       StockLog[]

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  @@index([productId])
  @@index([tenantId])
  @@index([tenantId, stock])
}

model ProductCategory {
  id              String    @id @default(cuid())
  tenantId        String
  name            String
  parentId        String?   // untuk nested category
  sortOrder       Int       @default(0)
  
  products        Product[]
  parent          ProductCategory? @relation("CategoryParent", fields: [parentId], references: [id])
  children        ProductCategory[] @relation("CategoryParent")

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  @@index([tenantId])
}

model StockLog {
  id              String    @id @default(cuid())
  tenantId        String
  variantId       String
  changeAmount    Int       // + tambah, - kurang
  reason          StockChangeReason
  referenceId     String?   // orderId jika karena order
  note            String?
  
  variant         ProductVariant @relation(fields: [variantId], references: [id])

  createdAt       DateTime  @default(now())

  @@index([variantId])
  @@index([tenantId, createdAt])
}

model StockWaitlist {
  id              String    @id @default(cuid())
  tenantId        String
  productId       String
  contactId       String
  notifiedAt      DateTime?
  
  product         Product   @relation(fields: [productId], references: [id])
  contact         Contact   @relation(fields: [contactId], references: [id])

  createdAt       DateTime  @default(now())

  @@index([productId])
  @@index([tenantId])
}

enum ProductItemType {
  PRODUCT
  PACKAGE
  SERVICE
  MENU
}

enum StockChangeReason {
  ORDER
  MANUAL_ADD
  MANUAL_REDUCE
  RETURN
  IMPORT
}
```

---

### Table: `promos`

```prisma
model Promo {
  id                    String        @id @default(cuid())
  tenantId              String
  name                  String
  discountType          DiscountType
  discountValue         Float         // persentase atau nominal Rupiah
  minOrderAmount        Int           @default(0)
  maxDiscountAmount     Int?          // cap diskon (untuk percentage)
  startDate             DateTime
  endDate               DateTime
  isActive              Boolean       @default(true)
  usageCount            Int           @default(0)
  maxUsage              Int?          // null = unlimited
  
  applicableProductIds  String[]      // empty = semua produk
  applicableCategoryIds String[]      // empty = semua kategori
  
  tenant                Tenant        @relation(fields: [tenantId], references: [id])
  products              ProductPromo[]
  orders                Order[]

  createdAt             DateTime      @default(now())
  updatedAt             DateTime      @updatedAt
  deletedAt             DateTime?

  @@index([tenantId])
  @@index([tenantId, isActive])
  @@index([tenantId, startDate, endDate])
}

model ProductPromo {
  productId   String
  promoId     String
  
  product     Product @relation(fields: [productId], references: [id])
  promo       Promo   @relation(fields: [promoId], references: [id])

  @@id([productId, promoId])
}

enum DiscountType {
  PERCENTAGE
  FIXED_AMOUNT
  BUY_X_GET_Y
}
```

---

### Table: `orders`

```prisma
model Order {
  id                  String      @id @default(cuid())
  tenantId            String
  orderNumber         String      // human-readable: ORD/2026/04/0001
  conversationId      String?
  contactId           String
  branchId            String?
  assignedAgentId     String?
  
  status              OrderStatus @default(DRAFT)
  
  // Commerce Intelligence (V5)
  closedByAI          Boolean     @default(false)
  closedByAgentId     String?
  campaignId          String?     // dari broadcast mana
  
  // Items & Pricing
  subtotal            Int
  discountAmount      Int         @default(0)
  promoId             String?
  shippingCost        Int         @default(0)
  total               Int
  
  // Shipping
  shippingAddress     Json        // { name, phone, street, city, province, postalCode }
  shippingCourier     String?
  shippingService     String?
  shippingTrackingNumber String?
  shippingEstDays     String?
  
  // Payment
  paymentMethod       String?
  paymentStatus       PaymentStatus @default(UNPAID)
  paymentDueAt        DateTime?
  paidAt              DateTime?
  paymentGatewayId    String?     // Xendit invoice ID
  paymentUrl          String?
  
  // Fulfillment
  shippedAt           DateTime?
  deliveredAt         DateTime?
  cancelledAt         DateTime?
  cancellationReason  String?
  
  notes               String?
  invoiceTemplateId   String?
  invoiceUrl          String?     // URL PDF invoice di MinIO
  
  // Relations
  tenant              Tenant      @relation(fields: [tenantId], references: [id])
  conversation        Conversation? @relation(fields: [conversationId], references: [id])
  contact             Contact     @relation(fields: [contactId], references: [id])
  promo               Promo?      @relation(fields: [promoId], references: [id])
  items               OrderItem[]
  notes_list          OrderNote[]

  createdAt           DateTime    @default(now())
  updatedAt           DateTime    @updatedAt
  deletedAt           DateTime?

  @@index([tenantId])
  @@index([tenantId, status])
  @@index([tenantId, paymentStatus])
  @@index([tenantId, contactId])
  @@index([tenantId, conversationId])
  @@index([tenantId, createdAt])
  @@index([orderNumber])
}

model OrderItem {
  id          String  @id @default(cuid())
  tenantId    String
  orderId     String
  productId   String
  variantId   String?
  name        String  // snapshot nama produk
  sku         String?
  quantity    Int
  price       Int     // snapshot harga saat order
  subtotal    Int

  order       Order   @relation(fields: [orderId], references: [id])
  product     Product @relation(fields: [productId], references: [id])
  variant     ProductVariant? @relation(fields: [variantId], references: [id])

  @@index([orderId])
  @@index([tenantId])
}

model OrderNote {
  id       String @id @default(cuid())
  orderId  String
  authorId String?
  content  String

  order    Order  @relation(fields: [orderId], references: [id])

  createdAt DateTime @default(now())

  @@index([orderId])
}

enum OrderStatus {
  DRAFT
  CONFIRMED
  PAID
  PROCESSING
  SHIPPED
  DELIVERED
  CANCELLED
  EXPIRED
}

enum PaymentStatus {
  UNPAID
  PENDING
  PAID
  FAILED
  REFUNDED
  EXPIRED
}
```

---

## MODULE: CRM ENGINE

### Table: `contacts`

```prisma
model Contact {
  id              String          @id @default(cuid())
  tenantId        String
  name            String
  phone           String?         // primary phone (WA)
  altPhone        String?
  email           String?
  avatarUrl       String?
  birthDate       DateTime?
  gender          String?
  city            String?
  province        String?
  address         String?
  
  // CRM segments (AI-computed)
  segment         ContactSegment  @default(NEW)
  leadScore       Int             @default(0)
  
  // Metrics (computed/cached)
  totalOrders     Int             @default(0)
  totalSpending   BigInt          @default(0)
  avgOrderValue   Int             @default(0)
  lastOrderAt     DateTime?
  lastChatAt      DateTime?
  
  // Source
  source          String?         // WA, IG, REFERRAL, ADS, etc.
  referralCode    String?
  
  // Custom fields (owner-defined)
  customFields    Json            @default("{}")
  
  // Relations
  tenant          Tenant          @relation(fields: [tenantId], references: [id])
  conversations   Conversation[]
  orders          Order[]
  leads           Lead[]
  labels          ContactLabel[]
  notes           ContactNote[]
  preferredProducts String[]
  waitlists       StockWaitlist[]

  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt
  deletedAt       DateTime?

  @@index([tenantId])
  @@index([tenantId, phone])
  @@index([tenantId, segment])
  @@index([tenantId, leadScore])
  @@index([tenantId, lastChatAt])
  @@index([tenantId, totalSpending])
}

model ContactLabel {
  contactId String
  labelId   String
  
  contact   Contact @relation(fields: [contactId], references: [id])
  label     Label   @relation(fields: [labelId], references: [id])

  @@id([contactId, labelId])
}

model ContactNote {
  id          String  @id @default(cuid())
  tenantId    String
  contactId   String
  authorId    String?
  content     String

  contact     Contact @relation(fields: [contactId], references: [id])

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([contactId])
  @@index([tenantId])
}

enum ContactSegment {
  NEW
  REGULAR
  LOYAL
  VIP
  AT_RISK
  CHURNED
  COLD_LEAD
}
```

---

### Table: `pipelines` & `leads`

```prisma
model Pipeline {
  id              String          @id @default(cuid())
  tenantId        String
  name            String
  description     String?
  isDefault       Boolean         @default(false)
  
  stages          PipelineStage[]
  leads           Lead[]

  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt
  deletedAt       DateTime?

  @@index([tenantId])
}

model PipelineStage {
  id              String    @id @default(cuid())
  pipelineId      String
  name            String
  color           String    @default("#3B82F6")
  sortOrder       Int
  isWon           Boolean   @default(false)
  isLost          Boolean   @default(false)
  workflowId      String?   // otomasi saat lead masuk stage ini
  
  pipeline        Pipeline  @relation(fields: [pipelineId], references: [id])
  leads           Lead[]

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  @@index([pipelineId])
}

model Lead {
  id              String        @id @default(cuid())
  tenantId        String
  pipelineId      String
  stageId         String
  contactId       String
  conversationId  String?
  assignedAgentId String?
  title           String?
  dealValue       Int?
  score           Int           @default(0)
  notes           LeadNote[]
  stageChangedAt  DateTime      @default(now())
  
  pipeline        Pipeline      @relation(fields: [pipelineId], references: [id])
  stage           PipelineStage @relation(fields: [stageId], references: [id])
  contact         Contact       @relation(fields: [contactId], references: [id])
  conversation    Conversation? @relation(fields: [conversationId], references: [id])

  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt
  deletedAt       DateTime?

  @@index([tenantId])
  @@index([tenantId, pipelineId])
  @@index([tenantId, stageId])
  @@index([tenantId, contactId])
}

model LeadNote {
  id       String @id @default(cuid())
  leadId   String
  authorId String?
  content  String

  lead     Lead   @relation(fields: [leadId], references: [id])

  createdAt DateTime @default(now())

  @@index([leadId])
}
```

---

## MODULE: BROADCAST ENGINE

### Table: `broadcasts`

```prisma
model Broadcast {
  id              String            @id @default(cuid())
  tenantId        String
  channelId       String
  name            String
  status          BroadcastStatus   @default(DRAFT)
  audience        Json              // { type, segments, labels, filters }
  templateId      String?
  content         Json              // pesan content (text, template params, dll)
  isAbTest        Boolean           @default(false)
  abTestVariants  Json?
  scheduledAt     DateTime?
  startedAt       DateTime?
  completedAt     DateTime?
  
  // Analytics (computed)
  totalRecipients Int               @default(0)
  sentCount       Int               @default(0)
  deliveredCount  Int               @default(0)
  readCount       Int               @default(0)
  replyCount      Int               @default(0)
  orderCount      Int               @default(0)
  revenue         BigInt            @default(0)
  
  tenant          Tenant            @relation(fields: [tenantId], references: [id])
  channel         Channel           @relation(fields: [channelId], references: [id])
  logs            BroadcastLog[]

  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt
  deletedAt       DateTime?

  @@index([tenantId])
  @@index([tenantId, status])
  @@index([tenantId, scheduledAt])
}

model BroadcastLog {
  id            String    @id @default(cuid())
  broadcastId   String
  contactId     String
  status        String
  sentAt        DateTime?
  deliveredAt   DateTime?
  readAt        DateTime?
  repliedAt     DateTime?
  orderedAt     DateTime?
  
  broadcast     Broadcast @relation(fields: [broadcastId], references: [id])

  @@index([broadcastId])
  @@index([broadcastId, status])
}

enum BroadcastStatus {
  DRAFT
  SCHEDULED
  RUNNING
  COMPLETED
  CANCELLED
  FAILED
}
```

---

## MODULE: WORKFLOW ENGINE

### Table: `workflows`

```prisma
model Workflow {
  id              String          @id @default(cuid())
  tenantId        String
  name            String
  description     String?
  isActive        Boolean         @default(true)
  priority        Int             @default(0)
  trigger         Json            // WorkflowTrigger
  conditions      Json            @default("[]") // WorkflowCondition[]
  actions         Json            @default("[]") // WorkflowAction[]
  
  // Stats
  totalRuns       Int             @default(0)
  successRuns     Int             @default(0)
  lastRunAt       DateTime?
  
  // Source
  fromTemplateId  String?
  createdById     String
  
  tenant          Tenant          @relation(fields: [tenantId], references: [id])
  logs            WorkflowLog[]

  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt
  deletedAt       DateTime?

  @@index([tenantId])
  @@index([tenantId, isActive])
}

model WorkflowLog {
  id            String    @id @default(cuid())
  workflowId    String
  tenantId      String
  triggerType   String
  triggerData   Json
  status        String    // SUCCESS | FAILED | PARTIAL
  errorMessage  String?
  actionsRun    Int       @default(0)
  
  workflow      Workflow  @relation(fields: [workflowId], references: [id])

  createdAt     DateTime  @default(now())

  @@index([workflowId])
  @@index([tenantId, createdAt])
}
```

---

## MODULE: BILLING ENGINE

### Table: `subscriptions`

```prisma
model Subscription {
  id              String              @id @default(cuid())
  tenantId        String              @unique
  planId          String
  status          SubscriptionStatus  @default(ACTIVE)
  billingCycle    BillingCycle        @default(MONTHLY)
  currentPeriodStart DateTime
  currentPeriodEnd   DateTime
  gracePeriodEnd  DateTime?
  
  // Midtrans subscription data
  midtransSubId   String?
  
  tenant          Tenant              @relation(fields: [tenantId], references: [id])
  plan            SubscriptionPlan    @relation(fields: [planId], references: [id])
  invoices        SubscriptionInvoice[]

  createdAt       DateTime            @default(now())
  updatedAt       DateTime            @updatedAt
}

model SubscriptionPlan {
  id              String    @id @default(cuid())
  code            String    @unique // FREE_TRIAL | STARTER | GROWTH | SCALE | ENTERPRISE
  name            String
  priceMonthly    Int
  priceYearly     Int?
  maxAgents       Int?      // null = unlimited
  maxChannels     Int?
  maxContacts     Int?
  maxBroadcast    Int?      // per bulan
  maxBranches     Int?
  storageGb       Int?
  aiCreditMonthly Int
  features        String[]
  isActive        Boolean   @default(true)
  
  subscriptions   Subscription[]

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
}

model SubscriptionInvoice {
  id              String    @id @default(cuid())
  subscriptionId  String
  amount          Int
  status          PaymentStatus @default(UNPAID)
  paidAt          DateTime?
  midtransOrderId String?
  periodStart     DateTime
  periodEnd       DateTime
  
  subscription    Subscription @relation(fields: [subscriptionId], references: [id])

  createdAt       DateTime  @default(now())
}

model AICredit {
  id              String    @id @default(cuid())
  tenantId        String    @unique
  balance         Int       @default(0)
  totalAllocated  Int       @default(0)
  totalUsed       Int       @default(0)
  resetAt         DateTime? // kapan credit subscription di-reset
  autoTopup       Json      @default("{}")
  
  logs            AICreditLog[]

  updatedAt       DateTime  @updatedAt
}

model AICreditLog {
  id          String    @id @default(cuid())
  tenantId    String
  creditId    String
  amount      Float     // positif = top-up, negatif = usage
  type        String    // MONTHLY_GRANT | TOPUP | USAGE
  referenceId String?
  note        String?
  
  credit      AICredit  @relation(fields: [creditId], references: [id])

  createdAt   DateTime  @default(now())

  @@index([tenantId, createdAt])
}

enum SubscriptionStatus {
  ACTIVE
  PAST_DUE
  SUSPENDED
  CANCELLED
  TRIAL
}

enum BillingCycle {
  MONTHLY
  QUARTERLY
  SEMI_ANNUAL
  ANNUAL
}
```

---

## MODULE: PAYMENT INTEGRATION

### Table: `tenant_payment_configs`

```prisma
model TenantPaymentConfig {
  id                    String    @id @default(cuid())
  tenantId              String    @unique
  provider              String    @default("XENDIT")
  subAccountId          String?
  secretKey             String    /// @encrypted AES-256-GCM
  publicKey             String?   /// @encrypted AES-256-GCM
  webhookToken          String?   /// @encrypted AES-256-GCM
  verificationStatus    String    @default("PENDING") // PENDING | VERIFIED | FAILED
  activePaymentMethods  String[]
  
  tenant                Tenant    @relation(fields: [tenantId], references: [id])

  createdAt             DateTime  @default(now())
  updatedAt             DateTime  @updatedAt
}
```

---

## MODULE: INTEGRATIONS HUB

### Table: `tenant_integrations`

```prisma
model TenantIntegration {
  id              String            @id @default(cuid())
  tenantId        String
  type            IntegrationType
  name            String?
  isActive        Boolean           @default(true)
  credentials     String?           /// @encrypted AES-256-GCM
  config          Json              @default("{}")
  status          String            @default("CONNECTED")
  lastError       String?
  lastErrorAt     DateTime?
  
  tenant          Tenant            @relation(fields: [tenantId], references: [id])

  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt

  @@unique([tenantId, type])
  @@index([tenantId])
}

enum IntegrationType {
  XENDIT
  BITESHIP
  BINDERBYTE
  GOOGLE_CALENDAR
  GOOGLE_SHEETS
  GOOGLE_DRIVE
  GMAIL
  MIDTRANS
  TOKOPEDIA
  SHOPEE
  LAZADA
}
```

---

## MODULE: SETTINGS ENGINE

### Table: `branches`

```prisma
model Branch {
  id              String    @id @default(cuid())
  tenantId        String
  name            String
  address         String?
  city            String?
  picUserId       String?
  operatingHours  Json      @default("{}")
  isActive        Boolean   @default(true)
  
  tenant          Tenant    @relation(fields: [tenantId], references: [id])
  conversations   Conversation[]
  orders          Order[]

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  deletedAt       DateTime?

  @@index([tenantId])
}
```

---

## PLATFORM-LEVEL (Non-Tenant)

### Table: `audit_logs`

```prisma
model AuditLog {
  id          String    @id @default(cuid())
  tenantId    String?   // null untuk aksi superadmin
  userId      String?
  action      String    // CREATE_ORDER, DELETE_CONTACT, LOGIN, dll
  resourceType String?
  resourceId  String?
  oldData     Json?
  newData     Json?
  ipAddress   String?
  userAgent   String?
  
  user        User?     @relation(fields: [userId], references: [id])

  createdAt   DateTime  @default(now())

  @@index([tenantId, createdAt])
  @@index([userId])
  @@index([action])
}
```

### Table: `waMessageTemplates`

```prisma
model WAMessageTemplate {
  id          String    @id @default(cuid())
  tenantId    String
  channelId   String
  name        String
  language    String    @default("id")
  category    String    // MARKETING | UTILITY | AUTHENTICATION
  components  Json      // header, body, footer, buttons
  status      String    // APPROVED | PENDING | REJECTED
  externalId  String?   // ID dari Meta

  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  @@index([tenantId])
  @@index([channelId])
}
```

### Table: `csat_scores`

```prisma
model CsatScore {
  id              String    @id @default(cuid())
  tenantId        String
  conversationId  String    @unique
  contactId       String
  agentId         String?
  score           Int       // 1-5
  feedback        String?

  createdAt       DateTime  @default(now())

  @@index([tenantId])
  @@index([tenantId, score])
  @@index([agentId])
}
```

---

## INDEXES RINGKASAN

```sql
-- Indexes penting yang WAJIB ada:

-- conversations: filter paling sering
CREATE INDEX idx_conv_tenant_status ON conversations(tenant_id, status);
CREATE INDEX idx_conv_tenant_status_priority ON conversations(tenant_id, status, priority);
CREATE INDEX idx_conv_tenant_last_msg ON conversations(tenant_id, last_message_at DESC);
CREATE INDEX idx_conv_tenant_contact ON conversations(tenant_id, contact_id);
CREATE INDEX idx_conv_tenant_agent ON conversations(tenant_id, assigned_agent_id);

-- messages: load chat history
CREATE INDEX idx_msg_conv_created ON messages(conversation_id, created_at DESC);

-- contacts: CRM filtering
CREATE INDEX idx_contact_tenant_segment ON contacts(tenant_id, segment);
CREATE INDEX idx_contact_tenant_phone ON contacts(tenant_id, phone);
CREATE INDEX idx_contact_tenant_spending ON contacts(tenant_id, total_spending DESC);

-- orders: revenue & status tracking
CREATE INDEX idx_order_tenant_status ON orders(tenant_id, status);
CREATE INDEX idx_order_tenant_payment ON orders(tenant_id, payment_status);
CREATE INDEX idx_order_tenant_created ON orders(tenant_id, created_at DESC);
CREATE INDEX idx_order_tenant_contact ON orders(tenant_id, contact_id);

-- products: catalog & best seller
CREATE INDEX idx_product_tenant_active ON products(tenant_id, is_active);
CREATE INDEX idx_product_tenant_orders ON products(tenant_id, total_orders DESC);
CREATE INDEX idx_product_tenant_7days ON products(tenant_id, last_7_days_orders DESC);

-- ai_usage_logs: cost monitoring
CREATE INDEX idx_ai_log_tenant_date ON ai_usage_logs(tenant_id, created_at DESC);
```

---

## CHANGELOG

| Version | Tanggal    | Perubahan |
|---------|------------|-----------|
| 5.0     | April 2026 | Initial schema — sesuai PRODUCT_SPEC_V5.md + TECH_STACK_BIBLE_v4.md |
|         |            | + `winning_patterns` (Learning Engine V5) |
|         |            | + `ai_usage_logs` dengan `complexityScore` + `routingReason` (AI Decision Engine V5) |
|         |            | + Product `itemType` field (product/package/service/menu) |
|         |            | + Product `tags` array (untuk Recommendation Engine V5) |
|         |            | + Promo engine tables |
|         |            | + Best seller metrics di produk (totalOrders, conversionRate, last7DaysOrders) |

> ⚠️ PENTING: Setiap kali ada penambahan atau perubahan table/kolom,
> WAJIB update tabel changelog ini di atas + buat file migration Prisma yang sesuai.
> Format migration: `YYYYMMDDHHMMSS_description.sql`

---

*Version: 5.0*
*April 2026*
*Platform: ChatOmni (app.chatomni.com)*

> Lihat TECH_STACK_BIBLE_v4.md untuk aturan Prisma.
> Lihat API_DESIGN.md untuk endpoint yang menggunakan schema ini.
> Lihat DEPLOYMENT.md untuk cara setup database di server.
