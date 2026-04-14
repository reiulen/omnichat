# Product Specification — AI Omnichannel Sales & CS Platform
## "Sales & CS Command Center untuk Bisnis Indonesia"
### Version 4.0 — FINAL

> Visi: Mengurangi cost CS, mempercepat closing, meningkatkan revenue,
> tanpa kehilangan satu pun customer yang chat.
>
> Nama Platform: **ChatOmni** (app.chatomni.com)

---

## ANALISIS KOMPETITOR

| | ChatOmni | Cekat AI | Mekari Qontak | HaloAI |
|---|---|---|---|---|
| Model pricing | Flat/workspace + AI Credit | 3 produk terpisah | Per-agent/bulan | Custom/enterprise |
| Harga entry | Rp 199K/bulan | Rp 1.499K/bulan | Rp 400K/agent | Contact sales |
| Transparansi harga | ✅ Publik + kalkulator | Partial | Per agent | ❌ |
| Channel bebas | ✅ Unlimited per paket | Limited | Limited | WA only |
| Commerce in chat | ✅ Native | Partial | ❌ | Partial |
| Multi-cabang | ✅ Native | ❌ | Terbatas | ❌ |
| Invoice native | ✅ | ❌ | ❌ | ❌ |
| Workflow builder | ✅ Visual no-code | ❌ | Partial | ❌ |
| Xendit self-setup | ✅ User daftar sendiri | ❌ | ❌ | ❌ |
| Custom AI Agent | ✅ Multi-agent + guidelines | Basic | Basic | Basic |
| Follow-up custom | ✅ Fully configurable | Basic | Basic | Basic |

---

## ARSITEKTUR MODUL

```
┌──────────────────────────────────────────────────────────────────┐
│  1. INBOX ENGINE        → Semua chat, semua channel, 1 tempat   │
│  2. AI ENGINE           → Multi-agent, deteksi, routing         │
│  3. COMMERCE ENGINE     → Order, ongkir, invoice, payment       │
│  4. CRM ENGINE          → Kontak, leads, pipeline kanban        │
│  5. BROADCAST ENGINE    → Campaign, follow-up configurable      │
│  6. ANALYTICS ENGINE    → Revenue, performa, insight            │
│  7. WORKFLOW ENGINE     → Automation visual no-code             │
│  8. INTEGRATIONS HUB   → Modular on/off per tenant             │
│  9. SETTINGS ENGINE     → Konfigurasi semua modul               │
│ 10. BILLING ENGINE      → Subscription + AI Credit + top-up    │
└──────────────────────────────────────────────────────────────────┘
```

---

# MODUL 1 — INBOX ENGINE

## 1.1 Multi-Channel Connection

### Filosofi Channel
```
Setiap tenant bisa hubungkan BERAPAPUN channel yang mereka mau.
Tidak ada batasan jumlah channel per akun dalam satu paket
(kecuali paket Starter yang dibatasi untuk menjaga performa).
Setiap channel = integrasi terpisah yang bisa connect/disconnect kapanpun.
```

### Channel yang Didukung

**Messaging:**
- WhatsApp Business API (Meta Cloud API — tenant hubungkan nomor WA mereka sendiri, bisa multiple nomor)
- Instagram Direct Message (tenant connect akun IG mereka)
- Facebook Messenger (tenant connect Facebook Page mereka)
- TikTok Business Chat (tenant connect TikTok Business mereka)
- Live Chat Widget (embed di website — generate script 1 baris)
- Telegram Bot (tenant buat bot sendiri, input token)

**Marketplace Chat** *(Roadmap Phase 2):*
- Tokopedia Chat (Open Platform API)
- Shopee Chat (Open Platform API)
- Lazada Chat (Open Platform API)
- TikTok Shop Chat (sudah merger dengan Tokopedia)

### Koneksi Channel
```
Per channel:
├── Status: Connected / Disconnected / Error
├── Reconnect 1 klik
├── Test kirim pesan setelah connect
├── Log error kalau ada masalah koneksi
└── Setiap channel independen — error 1 tidak affect yang lain
```

---

## 1.2 Unified Inbox

### Tampilan
- Semua channel dalam 1 list, dibedakan ikon channel
- Filter: Semua / Belum Dibalas / Milik Saya / Bot / Urgent / Selesai
- Sort: Terbaru / Terlama / Prioritas / Belum Dibalas Terlama
- Search: nama, nomor, keyword pesan, label
- Panel kanan: profil customer + riwayat order + notes

### Status Percakapan
```
OPEN     → aktif, perlu dihandle
BOT      → ditangani AI
PENDING  → menunggu balasan customer
RESOLVED → selesai (bisa dibuka kembali)
SNOOZED  → ditunda, muncul lagi di waktu ditentukan
SPAM     → tidak masuk inbox utama
```

### Smart Priority (AI)
```
🔴 URGENT  → marah/komplain, tunggu > 2 jam
🟡 HOT     → intent beli kuat, belum diproses
🟢 NORMAL  → pertanyaan umum
⚪ LOW     → browsing, tidak ada sinyal
```

### WhatsApp 24-Jam Window
```
< 24 jam → bebas kirim pesan apapun
> 24 jam → switch ke template mode otomatis
  → Header chat: "🔒 Window tutup — gunakan template"
  → Agent pilih dari template tersedia untuk re-engage
  → Template bisa dikustomisasi per tenant

Default template re-engage:
  "Halo kak {{nama}}, ada yang bisa kami bantu? 😊"
  "Hei kak, update order kamu: {{status_order}}"
  "Kak, produk yang kamu tanya sudah restok nih!"
```

---

## 1.3 Auto-Assign System

### Mode
1. **Round Robin** — giliran ke semua agent aktif
2. **Load Balanced** — ke agent paling sedikit chat aktif
3. **Skill-based** — berdasarkan tag keahlian agent
4. **Channel-based** — agent A handle WA, B handle IG, dll
5. **Cabang-based** — customer pilih cabang → agent cabang itu
6. **Manual** — manager assign sendiri

### Rule Builder (Visual, No Code)
```
Buat rule dengan IF → THEN:

Contoh:
IF channel = "TikTok" → assign ke tim "Marketplace"
IF label contains "VIP" → assign ke "Senior CS"
IF keyword = "komplain" | "kecewa" | "rusak" → assign ke "Tim Resolusi"
IF jam antara 22:00-08:00 → kirim auto-reply + tandai untuk besok
IF semua agent offline → masuk queue + auto-reply "Kami segera hubungi"
IF customer = VIP → skip queue, langsung ke Senior CS
```

### Queue Management
- Jumlah chat dalam queue real-time
- Estimasi waktu tunggu customer (berdasarkan rata-rata handle time)
- Alert manager kalau queue > X chat (X configurable)
- Supervisor redistribute dengan drag & drop
- Max chat per agent bisa dikonfigurasi

---

## 1.4 Response Tools

### Quick Reply (Snippet)
- Shortcut: ketik `/` → muncul daftar snippet
- `/harga` → expand template harga, `/ongkir` → info pengiriman, dll
- Snippet bisa: teks, gambar, kombinasi, product card
- Global (semua agent) dan snippet pribadi per agent
- Search snippet saat mengetik

### AI Suggest Reply
- AI kasih 3 saran jawaban berdasarkan konteks chat
- Pilih langsung atau edit sebelum kirim
- Pakai 1 AI credit per saran (opsional, bisa dinonaktifkan)
- Agent bisa rate saran (thumbs up/down) → data improvement

### Collaboration
- @mention agent lain dalam internal note
- Supervisor whisper ke agent (customer tidak lihat)
- Live monitor: siapa handle apa, response time, queue
- Takeover 1 klik + log siapa pernah handle chat ini

---

# MODUL 2 — AI ENGINE

## 2.1 Model Strategy (Hemat + Pintar)

```
Claude Haiku 4.5 → 80% percakapan
  Kegunaan: FAQ, info produk, greeting, cek stok, routing sederhana
  Cache hit aktif → hemat 90% biaya untuk konteks berulang

Claude Sonnet 4.6 → 20% percakapan
  Kegunaan: Komplain kompleks, negosiasi, konteks panjang > 10 pesan,
            closing dengan custom reasoning, order value besar

Auto-routing berdasarkan:
  - Complexity score percakapan
  - Sentiment negatif → langsung Sonnet
  - Panjang percakapan > 10 pesan → eskalasi ke Sonnet
  - Order value > Rp 1 juta → Sonnet
```

**Estimasi biaya per AI response: ~Rp 20-25** (dengan caching aktif)

### Anti-Hallucination Rules (Built-in, Tidak Bisa Diubah)
```
1. AI hanya menjawab berdasarkan knowledge base yang ada
2. Kalau tidak tahu → akui dan tawarkan eskalasi ke CS
3. Tidak boleh janji hal yang tidak ada di knowledge base
4. Untuk info harga/stok → WAJIB cek dari database, bukan asumsi
5. Confidence < 70% → otomatis saran eskalasi ke human
6. Memory percakapan: simpan summary setiap 20 pesan
   → AI selalu "ingat" konteks tanpa perlu kirim full history
```

---

## 2.2 Multi AI Agent System

### Filosofi
```
Satu workspace bisa punya BANYAK AI agent dengan kepribadian,
keahlian, dan batasan berbeda. Setiap agent bisa diaktif/nonaktifkan.

Contoh setup satu toko fashion:
  - "Sari" — CS General, ramah, handle semua pertanyaan umum
  - "Dino" — Sales Agent, fokus closing, lebih persuasif
  - "Mira" — After Sales, khusus komplain dan retur
```

### Buat AI Agent

**Step 1 — Identitas (Wajib)**
```
Nama agent     : [Sari]
Avatar         : upload foto / pilih avatar
Deskripsi      : "Agent CS umum untuk pertanyaan produk dan pesanan"
Bahasa         : Indonesia / English / Bilingual
Tone           : Formal / Casual / Friendly
Emoji          : Sering / Kadang / Tidak pernah
```

**Step 2 — Keahlian (Wajib)**
```
Agent ini handle chat dari channel:
  ☑ WhatsApp (semua nomor) | ☑ Instagram | ☐ TikTok
  
Agent ini aktif di jam:
  Senin - Jumat: 08:00 - 22:00
  Sabtu: 09:00 - 21:00
  
Di luar jam → [Kirim pesan tutup ▼] [Eskalasi ke agent lain ▼]
```

**Step 3 — Guidelines (Natural Language, Opsional)**
```
Tulis instruksi untuk agent ini dalam bahasa Indonesia biasa.
Tidak perlu format khusus, tidak perlu coding.

Contoh:
  "Kalau customer tanya ukuran, tanyakan dulu berat dan tinggi
   badannya sebelum rekomendasikan ukuran"

  "Untuk order grosir (>10pcs), jangan langsung kasih harga.
   Tanyakan dulu kebutuhan dan arahkan ke WA khusus grosir kami"

  "Jangan pernah sebut nama kompetitor dalam percakapan"

  "Kalau ada komplain pengiriman, minta nomor order dulu sebelum
   beri respon apapun"
```

**Step 4 — Tools yang Aktif (Opsional)**
```
☑ Cek ongkir realtime
☑ Cek stok dari katalog
☑ Cek status order
☐ Booking jadwal (butuh integrasi Google Calendar)
☐ Buat order otomatis
```

**Step 5 — Kondisi Eskalasi (Opsional)**
```
Eskalasi ke manusia jika:
  ☑ Confidence AI < 70%
  ☑ Keyword: "komplain", "kecewa", "refund", "minta uang kembali"
  ☑ Sudah meminta berbicara dengan manusia
  ☑ Nilai order > Rp [1.000.000]
  ☑ Percakapan > [15] pesan tanpa closing
```

### Manage Agents
```
Daftar semua AI agent:
  [Sari - CS General]  [Aktif ●]   [Edit] [Test] [Nonaktifkan]
  [Dino - Sales]       [Aktif ●]   [Edit] [Test] [Nonaktifkan]
  [Mira - After Sales] [Nonaktif ○] [Edit] [Test] [Aktifkan]
  
  [+ Buat Agent Baru]
  
Toggle aktif/nonaktif langsung dari daftar.
Nonaktif = tidak handle chat, tapi konfigurasi tersimpan.
```

### Test Mode
```
Simulasi percakapan tanpa pakai AI credit.
Lihat "reasoning AI": kenapa AI jawab begitu.
Flag jawaban salah → langsung update guidelines.
```

---

## 2.3 AI Tools (Function Calling)

Setiap tool bisa aktif/nonaktif per tenant, per agent.

### Tool List

**Gratis, tidak pakai AI credit:**
```
check_stock          → Cek stok produk dari database real-time
check_order_status   → Cek status order berdasarkan nomor/WA
track_shipment       → Tracking resi (JNE, SiCepat, J&T, AnterAja, dll)
check_shipping_cost  → Cek ongkir via Biteship (bisa multiple kurir)
get_product_info     → Ambil detail produk dari katalog
```

**Pakai AI credit (1 credit per eksekusi):**
```
create_order          → Buat draft order dari chat
send_payment_link     → Generate dan kirim link pembayaran
create_booking        → Buat booking di Google Calendar (jika integrasi aktif)
check_calendar        → Cek jadwal tersedia (jika integrasi aktif)
```

### Caching Tool Results
```
Hasil tool di-cache untuk efisiensi:
  check_shipping_cost  → 30 menit (harga ongkir stabil)
  track_shipment       → 5 menit (update sering)
  check_order_status   → 2 menit
  check_stock          → 1 menit (bisa berubah cepat)
```

---

## 2.4 AI Memory & Context

```
Short-term  : 10 pesan terakhir (Redis, fast access)
Medium-term : Summary percakapan setiap 20 pesan (PostgreSQL)
Long-term   : Profil customer dari CRM (persisten)
              - Riwayat beli
              - Preferensi yang terdeteksi  
              - Total spending
              - Label/segmen

AI "ingat" semua ini tanpa perlu kirim full history = hemat token = hemat biaya
```

---

# MODUL 3 — COMMERCE ENGINE

## 3.1 Flow Closing di Chat (Commerce in Conversation)

```
Intent terdeteksi oleh AI atau agent melihat peluang beli
          ↓
Tombol [🛒 Proses Order] muncul di panel agent
          ↓
Order Form Panel terbuka (sidebar, tidak tutup chat):
  ├── Cari/pilih produk dari katalog (search)
  ├── Pilih varian (ukuran, warna, dll)
  ├── Set qty
  ├── Data customer (auto-fill dari CRM kalau sudah ada)
  ├── Input/pilih alamat pengiriman
  ├── [Cek Ongkir] → pilih kurir (semua pilihan dari Biteship)
  ├── Kode diskon / voucher
  ├── Pilih metode pembayaran:
  │     VA BCA / VA Mandiri / VA BNI / VA BRI
  │     QRIS / GoPay / OVO / DANA / ShopeePay
  │     COD / Transfer manual / DP (bayar sebagian)
  └── Pilih template invoice
          ↓
Preview total → [Generate & Kirim ke Customer]
          ↓
Sistem kirim ke WA/channel customer:
  - Detail order rapi
  - Instruksi bayar (nomor VA / link QRIS / dll)
  - Batas waktu bayar
  - Link lihat invoice PDF
          ↓
Customer bayar → Xendit webhook detect
          ↓
Otomatis:
  - Status → PAID
  - Stok berkurang
  - Konfirmasi + invoice PDF → customer
  - Notif → seller/agent
  - Masuk list transaksi
```

## 3.2 Metode Pembayaran

Semua payment diproses lewat akun Xendit **milik tenant** (bukan ChatOmni).

```
Virtual Account  : BCA, Mandiri, BNI, BRI, Permata, CIMB
QRIS             : semua dompet digital (scan 1 QR)
E-wallet         : GoPay, OVO, DANA, ShopeePay, LinkAja
COD              : konfirmasi manual oleh agent/kurir
Transfer manual  : agent input konfirmasi setelah verifikasi
DP / Cicilan     : bayar sebagian, sisa tercatat di sistem
```

## 3.3 Invoice System

### Template Builder
```
Kustomisasi:
  Logo toko | Nama & alamat | Warna brand
  Format nomor invoice (INV/2026/04/0001 atau custom)
  Field header custom
  Detail produk (nama, qty, harga satuan, subtotal)
  Ongkir | Diskon | Total
  Footer: rekening, kebijakan, sosmed, ucapan terima kasih
  QR code order (opsional)

Format output:
  PDF    → download atau kirim via WA/email
  Teks   → format rapi di WA (tidak perlu buka file)
  Print  → termal 58mm & 80mm
```

### Multi-Template
- Template reguler
- Template formal (dengan cap/stempel digital)
- Template ringkas (untuk WA)
- Template B2B/corporate
- Duplikasi template dengan 1 klik

## 3.4 Payment Reminder & Follow-up

Semua bisa dikonfigurasi (lihat Modul 5 — Broadcast Engine).

```
Default payment reminder workflow:
  Invoice dikirim → tidak bayar 1 jam → reminder 1
  Masih belum bayar 3 jam kemudian → reminder 2 (lebih urgent)
  Masih belum bayar → expired → notif seller

Semua: waktu, pesan, jumlah reminder — bisa diubah di workflow builder.
```

## 3.5 Cek Ongkir & Tracking

```
Cek Ongkir:
  Provider: Biteship API
  Kurir: JNE, SiCepat, AnterAja, J&T, Pos, Tiki, Gosend, Grab Express
  Tampilkan: harga, estimasi hari, layanan (REG/YES/OKE/dll)
  Cache: 30 menit per kombinasi (asal, tujuan, berat, kurir)

Tracking Resi:
  Provider: Binderbyte API
  Kurir: semua kurir utama Indonesia
  Cache: 5 menit per resi
  Customer bisa tanya status lewat chat → AI auto-reply
```

## 3.6 Catalog & Inventory

```
Per produk:
  Nama, SKU, deskripsi, foto (multiple)
  Harga normal / harga member / harga grosir
  Varian (ukuran × warna = matrix stok)
  Berat & dimensi (untuk kalkulasi ongkir otomatis)
  Kategori & tags
  Status: aktif / nonaktif / habis

Inventory:
  Stok per varian, real-time
  Alert stok menipis (threshold per produk)
  AI auto-jawab "habis" saat stok = 0
  History perubahan stok
  Import/export CSV

Catalog sharing di chat:
  Agent kirim katalog → customer terima product cards
  Customer tap produk → langsung masuk ke order form
```

---

# MODUL 4 — CRM ENGINE

## 4.1 Contact Management

### Profil 360°
```
Identitas    : Nama, WA (primary + alternatif), email, alamat, kota
               Tanggal lahir, jenis kelamin, foto

History      : Semua percakapan dari semua channel (timeline)
               Semua order + total spending lifetime
               Rata-rata AOV, frekuensi beli/bulan
               Produk yang pernah dibeli vs pernah ditanya

Segmen AI    : New / Regular / Loyal / VIP / At Risk / Churned / Cold Lead
               (otomatis, berdasarkan behavior)

CRM Data     : Label/tags custom (dinamis, owner yang buat)
               Notes timestamped (siapa yang nulis)
               Assigned to (agent PIC)
               Source (WA, IG, referral, ads, dll)
               Custom field (owner tambah field sendiri)
```

### Dynamic Labels
```
Filosofi: Label sepenuhnya dibuat dan dikelola oleh tenant.
Tidak ada label yang hardcoded di sistem (kecuali sistem label
  seperti "New" yang tidak bisa dihapus).

Buat label:
  Nama     : [Hot Lead]
  Warna    : [pilih dari color picker]
  Emoji    : [🔥 opsional]
  Kategori : [Conversation ▼] / Contact / Order / Lead
  
Satu conversation/contact/lead bisa punya banyak label.
Label bisa di-archive (hide dari picker, data tetap ada).

UI: drag & drop untuk reorder label.
```

### Operations
- Import dari CSV/Excel
- Export dengan filter ke CSV/Excel
- Merge kontak duplikat (deteksi otomatis by WA)
- Soft delete (data tetap ada, tidak tampil)
- GDPR: customer bisa minta data dihapus

---

## 4.2 Leads Management & Kanban Pipeline

### Pipeline — Fully Dynamic
```
Filosofi: Tenant bisa buat pipeline sendiri dengan kolom sesuka mereka.
Bukan hanya Sales — bisa untuk: CS tickets, after-sales, follow-up, dll.

Default pipeline yang di-buat otomatis saat onboarding:
  [New Lead] → [Contacted] → [Qualified] → [Proposal] → [Won] / [Lost]

Tenant bisa:
  ✅ Rename kolom
  ✅ Tambah kolom baru di mana saja
  ✅ Hapus kolom (card pindah ke kolom tetangga)
  ✅ Reorder kolom dengan drag & drop
  ✅ Set warna per kolom
  ✅ Tandai kolom sebagai Won / Lost
  ✅ Set otomasi saat card masuk kolom (via Workflow Engine)
  ✅ Buat multiple pipeline (Sales, CS Tickets, dll)
```

### Kanban UI
```
Tampilan Kanban:
  - Card = Lead
  - Drag & drop untuk pindah stage
  - Card summary: nama, nilai deal, label, agent, terakhir update
  - Click card → detail full + activity log
  
Filter di atas Kanban:
  [Semua Agent ▼] [Semua Label ▼] [Nilai Deal ▼] [Tanggal ▼]
  
Toggle: [Kanban] vs [List View] (sesuai preferensi user)

Compact mode: lebih banyak card terlihat di 1 layar
```

### Lead Scoring (AI)
```
Skor 0-100, dihitung otomatis:
  Frekuensi chat (+)
  Pertanyaan spesifik tentang produk/harga (+++)
  Tanya ongkir / COD (++)
  Balas cepat (+)
  Riwayat beli sebelumnya (+++)
  
80-100 = 🔥 Hot   → prioritas follow up sekarang
50-79  = 🌤 Warm  → follow up aktif
20-49  = ❄ Cold  → nurture pelan
0-19   = ⚫ Dead  → low priority
```

---

# MODUL 5 — BROADCAST ENGINE

## 5.1 Notification & Follow-up — Fully Configurable

### Filosofi
```
Semua notification dan follow-up behavior bisa dikonfigurasi oleh tenant.
Tidak ada yang hardcoded. Default values yang masuk akal sudah disediakan
tapi semua bisa diubah. Setiap workflow notification bisa aktif/nonaktif.
```

### Follow-up Automation (Contoh Default — Semua Bisa Diubah)

```
FOLLOW-UP CHAT TIDAK DIBALAS:
  ┌─────────────────────────────────────────────────────┐
  │ Nama     : Follow-up Chat Tidak Dibalas             │
  │ Status   : [Aktif ●] ← bisa toggle kapanpun        │
  │                                                      │
  │ Trigger  : Customer tidak balas selama:             │
  │            [  3  ] [jam ▼]  (bisa menit/jam/hari)  │
  │                                                      │
  │ Berlaku untuk:                                       │
  │ ☑ Hot Lead | ☑ Warm Lead | ☐ Cold Lead              │
  │                                                      │
  │ Kirim follow-up:                                     │
  │ ┌──────────────────────────────────────────┐       │
  │ │ Halo Kak {{nama}}! 😊 Ada yang bisa     │       │
  │ │ kami bantu? Jangan ragu bertanya ya~    │       │
  │ └──────────────────────────────────────────┘       │
  │ [+ Tambah Pesan Follow-up Berikutnya]              │
  │                                                      │
  │ Jeda antar follow-up : [6] jam                      │
  │ Maksimum follow-up   : [2] kali                     │
  │ Kirim hanya jam      : 08:00 - 21:00               │
  │                                                      │
  │ Hentikan jika:                                       │
  │ ☑ Customer sudah balas                              │
  │ ☑ Customer sudah order                              │
  │ ☑ Customer kirim "STOP"                             │
  └─────────────────────────────────────────────────────┘
```

### Format Pesan WA — Sesuai Fitur WhatsApp

```
Tipe pesan yang bisa dikonfigurasi di follow-up & notification:

1. TEXT BIASA
   Mendukung bold (*text*), italic (_text_), strikethrough (~text~),
   monospace (```text```)

2. TEMPLATE DENGAN HEADER
   Header: Text / Gambar / Video / Dokumen
   Body: teks dengan variable {{nama}}, {{produk}}, dll
   Footer: teks kecil di bawah
   
3. INTERACTIVE BUTTONS (Quick Reply)
   Maksimal 3 tombol
   Contoh: [Mau Order] [Lihat Katalog] [Tanya CS]
   
4. INTERACTIVE LIST
   Menu pilihan (sampai 10 item)
   Cocok untuk: pilih cabang, pilih produk, pilih kurir
   
5. MEDIA
   Gambar JPG/PNG (maks 5MB)
   Video MP4 (maks 16MB)
   PDF/Dokumen

Setiap template follow-up bisa pakai tipe di atas.
Preview tampilan sebelum simpan.
```

### Jenis Follow-up yang Bisa Dibuat

```
BUILT-IN (bisa aktif/nonaktif, bisa edit):
  ✦ Follow-up chat tidak dibalas (configurable delay)
  ✦ Reminder invoice belum dibayar (configurable delay + jumlah)
  ✦ Konfirmasi order setelah payment
  ✦ Notif update status pengiriman
  ✦ Post-purchase feedback request
  ✦ Re-engagement customer tidak aktif

CUSTOM (buat sendiri via Workflow Builder):
  Bebas buat trigger, kondisi, dan pesan apapun
```

---

## 5.2 Campaign Broadcast

### Segmentasi Audience
```
By label       : Hot Lead, VIP, Regular, Pelanggan Lama
By segmen AI   : New, Loyal, At Risk, Churned
By aktivitas   : beli antara X-Y hari lalu
By spending    : total > Rp X
By lokasi      : kota/provinsi
By produk      : pernah beli produk tertentu
Kombinasi      : AND / OR logic
Preview        : "Pesan akan dikirim ke X kontak"
```

### A/B Testing
```
Split audience 50/50 → kirim 2 versi pesan berbeda
Tunggu X jam → pilih pemenang otomatis (by reply rate / order rate)
atau pilih manual
```

### Analytics Campaign
```
Sent → Delivered → Read → Reply → Click (CTA) → Order → Revenue
Unsubscribe rate
Bandingkan antar campaign
Best time to send (hari & jam terbaik berdasarkan data historis)
```

---

# MODUL 6 — ANALYTICS ENGINE

## 6.1 Dashboard Bisnis (Owner)

```
REAL-TIME:
  Revenue hari ini | Order hari ini | Chat aktif | Queue

PERIODIK (pilih: hari/minggu/bulan/custom):
  Total revenue | Order count | AOV
  Conversion rate (chat → order)
  Revenue by: channel / agent / produk / cabang / campaign
```

## 6.2 Agent Performance

```
Per agent:
  Chat handled | Response time rata-rata
  Resolution rate | CSAT score
  Order closing count | Revenue closed
  Online hours

Leaderboard + badge motivasi:
  🏆 Top Closer | ⚡ Fastest Response | ⭐ Highest CSAT
```

## 6.3 Revenue Attribution

```
Setiap closing tercatat:
  Full AI     → AI closing tanpa human
  Agent [X]   → agent yang closing
  Campaign [X] → dari broadcast mana
  
Dashboard: "AI closing Rp 45jt vs CS closing Rp 23jt bulan ini"
→ Owner tahu persis ROI AI vs biaya gaji CS
```

## 6.4 AI Weekly Insight (via WA)

```
Setiap Senin jam 07:00 otomatis dikirim ke WA owner:

📊 Weekly Insight - ChatOmni
━━━━━━━━━━━━━━━━━━━━━━━
📈 Revenue: Rp 12.450.000 (+8% vs minggu lalu)
🛒 47 order | AOV Rp 264.893
💬 234 chat | Konversi 20.1%

⚡ Insight Minggu Ini:
• Peak chat jam 20-22 tapi agent sering offline
  → Aktifkan AI penuh di jam tersebut
• "Kaos Hitam" +45% pertanyaan
  → Pastikan stok cukup
• 23 customer tidak jadi beli karena ongkir mahal
  → Coba free ongkir > Rp 200K
```

---

# MODUL 7 — WORKFLOW ENGINE

## 7.1 Visual Builder

```
Interface: Canvas drag & drop
Komponen: [Trigger] → [Condition?] → [Action] → [Action] → ...

Contoh workflow visual:
  ┌─────────────┐    ┌──────────────────┐    ┌──────────────┐
  │ 🔔 Trigger  │───▶│ ❓ Condition     │───▶│ ⚡ Action    │
  │ Payment     │    │ Order value      │    │ Send WA msg  │
  │ expired     │    │ > Rp 500.000?    │    │ (template A) │
  └─────────────┘    └──────────────────┘    └──────────────┘
                              │ NO
                              ▼
                      ┌──────────────┐
                      │ ⚡ Action    │
                      │ Send WA msg  │
                      │ (template B) │
                      └──────────────┘
```

## 7.2 Triggers (20+)

```
CHAT:
  message.received          → pesan masuk (filter channel, keyword)
  conversation.created      → percakapan baru (contact baru)
  conversation.resolved     → percakapan diselesaikan
  media.received            → customer kirim gambar/file/audio
  keyword.matched           → keyword tertentu dalam pesan
  inactivity.threshold      → customer tidak balas > X jam/menit
  wa_window.expiring        → WA window hampir expired (< 2 jam)
  assigned.to_agent         → chat di-assign ke agent tertentu

ORDER:
  order.created
  order.paid
  order.shipped
  order.delivered
  payment.expired
  stock.low                 → stok < X unit

CRM:
  contact.created
  lead.stage_changed
  contact.birthday          → D-7, D-3, D-1, D-0
  contact.anniversary       → anniversary jadi pelanggan

SCHEDULE:
  schedule.cron             → cron expression (setiap hari/minggu/bulan)
  schedule.date             → tanggal spesifik

EXTERNAL:
  webhook.received          → dari sistem eksternal
```

## 7.3 Actions (20+)

```
KOMUNIKASI:
  send_message              → pesan teks ke customer
  send_wa_template          → WA template (pilih dari daftar)
  send_wa_interactive       → WA dengan tombol / list menu
  send_agent_notification   → notif ke agent/supervisor
  send_email                → kirim email (jika integrasi aktif)

CHAT MANAGEMENT:
  assign_agent              → assign ke agent/tim/cabang tertentu
  add_label / remove_label
  snooze_conversation       → tunda X jam
  resolve_conversation
  escalate_to_human
  escalate_to_ai

CRM:
  update_lead_stage         → pindah stage di pipeline
  add_crm_note
  update_contact_field
  add_to_segment

ORDER:
  create_order_draft
  send_payment_link
  update_order_status

INTEGRASI (jika aktif):
  create_google_calendar_event
  add_row_to_google_sheet
  send_to_webhook           → trigger sistem eksternal
```

## 7.4 Template Workflow

```
Built-in templates (aktifkan dengan 1 klik, bisa edit):
  
  "Payment Reminder 3x"
    → Invoice dikirim → 1 jam → reminder 1
    → 4 jam kemudian → reminder 2 (lebih urgent)
    → 8 jam kemudian → reminder final + expired warning
  
  "Post-Purchase Follow-up"
    → Order delivered → 1 hari → minta review/feedback
    → 7 hari → tawarkan produk terkait (upsell)
  
  "Re-engagement Customer Tidak Aktif"
    → 30 hari tidak ada interaksi → kirim pesan re-engage
    → Tidak balas 7 hari → pindah ke segment "Churned"
  
  "Birthday Greeting"
    → D-1 birthday → kirim greeting + promo khusus
  
  "Stok Habis Waitlist"
    → Customer tanya produk yang habis → auto add to waitlist
    → Produk restok → kirim notif ke semua yang di waitlist
```

## 7.5 Workflow Management

```
Daftar semua workflow:
  [Payment Reminder 3x]        [Aktif ●] [Edit] [Duplikasi] [Hapus]
  [Post-Purchase Follow-up]    [Aktif ●] [Edit] [Duplikasi] [Hapus]
  [Re-engagement 30 Hari]      [Nonaktif ○] [Aktifkan]
  
Toggle aktif/nonaktif langsung dari daftar.
Stats: berapa kali jalan bulan ini, success rate.
Log: history eksekusi per workflow (untuk debugging).
```

---

# MODUL 8 — INTEGRATIONS HUB

## 8.1 Filosofi

```
Setiap integrasi adalah modul independen:
  - Bisa connect/disconnect kapanpun
  - Error satu integrasi TIDAK break platform
  - Credentials tenant-owned, dienkripsi AES-256
  - On/off per agent (misal: hanya agent tertentu bisa akses Calendar)
```

## 8.2 Xendit — Setup Khusus (Tenant-Owned)

### Filosofi
```
ChatOmni TIDAK mengelola uang tenant.
Setiap tenant punya akun Xendit sendiri.
Dana dari pembeli langsung masuk ke rekening tenant.
ChatOmni hanya generate payment request + baca status.
```

### Flow Setup Xendit di ChatOmni

```
STEP 1 — Mulai Setup dari Dashboard ChatOmni:
  Settings → Payment → [Setup Xendit] klik

STEP 2 — Input Email:
  "Masukkan email untuk akun Xendit Anda"
  [email@bisnis.com]
  Sistem kirim OTP ke email

STEP 3 — Verifikasi OTP:
  [_ _ _ _ _ _] input OTP
  → ChatOmni daftarkan akun Xendit via Xendit API
  → Xendit kirim email verifikasi ke tenant

STEP 4 — Verifikasi Identitas (di sisi Xendit):
  ChatOmni redirect atau buka modal Xendit KYB
  Tenant upload dokumen (KTP, NPWP, rekening)
  Xendit proses verifikasi (1-3 hari kerja)

STEP 5 — Connected:
  Status di ChatOmni: "✅ Xendit Connected"
  Semua metode pembayaran yang diaktifkan Xendit otomatis tampil
  
TRACKED di ChatOmni:
  Status akun Xendit (verified/pending/suspended)
  Metode pembayaran yang aktif (VA mana saja, e-wallet mana)
  Balance (opsional, read-only via API)
```

### Dashboard Payment di ChatOmni
```
Hanya menampilkan:
  ✅ Metode pembayaran yang aktif
  ✅ List transaksi (dengan link ke Xendit dashboard untuk detail)
  ✅ Status payment per order
  
TIDAK menampilkan:
  ❌ Balance rekening (sensitif, tenant akses langsung di Xendit)
  ❌ Kemampuan withdraw/transfer
  
Untuk pengaturan rekening, limit, dll → tenant buka Xendit dashboard langsung.
```

## 8.3 Integrasi Lainnya

### Messaging Channels
```
WhatsApp Business API
  Setup: input Phone Number ID + Access Token dari Meta Business
  Multi-nomor: bisa connect banyak nomor WA sekaligus
  
Instagram DM
  Setup: OAuth connect dengan akun Instagram Business
  
Facebook Messenger
  Setup: OAuth connect dengan Facebook Page
  
TikTok Business Chat
  Setup: input App ID + App Secret dari TikTok for Business
  
Telegram Bot
  Setup: input Bot Token dari @BotFather
  
Live Chat Widget
  Setup: copy-paste 1 baris script ke website
  Kustomisasi: warna, posisi, pesan pembuka, avatar
```

### Logistik
```
Biteship (cek ongkir + booking kurir)
  Setup: input API key dari akun Biteship tenant
  Jika tidak setup: pakai API key ChatOmni (shared, ada rate limit)
  
Binderbyte (tracking resi)
  Built-in, tidak perlu setup tenant
```

### Google Workspace
```
Google Calendar
  Setup: OAuth connect akun Google tenant
  Fungsi: AI bisa cek jadwal + buat booking dari chat
  
Gmail
  Setup: OAuth connect akun Google / G Suite
  Fungsi: email masuk ke inbox unified sebagai tiket
  
Google Sheets
  Setup: OAuth connect akun Google
  Fungsi: export data otomatis via workflow
  
Google Drive
  Setup: OAuth connect akun Google
  Fungsi: attach file dari Drive langsung di chat
```

### Roadmap Integrasi (Belum Ada, Planned)
```
Phase 2:
  Marketplace: Tokopedia, Shopee, Lazada
  Shopify (sinkronisasi produk & order)
  
Phase 3:
  Slack / Discord (notif internal)
  Zapier / Make (no-code integration platform)
  Accounting: Jurnal, Accurate, Zahir
  ERP: custom via webhook
```

---

# MODUL 9 — SETTINGS ENGINE

## 9.1 Multi-Cabang

```
Setup cabang:
  Nama | Alamat | PIC | Jam operasional
  Channel yang terhubung ke cabang ini
  Agent yang bertugas
  Produk/stok yang tersedia (jika beda per cabang)

Routing ke cabang:
  Customer chat → AI tampilkan menu interaktif:
  
  "Halo! 😊 Pilih cabang kami:"
  [1. Jakarta Selatan] [2. Bandung] [3. Surabaya] [4. CS Pusat]
  
  Customer pilih → terhubung ke inbox cabang tersebut
  Atau: deteksi lokasi → sarankan cabang terdekat

Cross-cabang:
  Owner lihat semua cabang
  Manager cabang hanya lihat cabangnya
  Transfer chat antar cabang
  Laporan per cabang vs konsolidasi
```

## 9.2 User & Permission

```
Default roles:
  OWNER      → Full access semua fitur
  MANAGER    → Full operasional, tidak bisa billing & hapus data
  SUPERVISOR → Lihat semua chat, assign, whisper, laporan tim
  AGENT/CS   → Hanya chat yang di-assign ke mereka
  MARKETING  → Broadcast + CRM read
  FINANCE    → Laporan keuangan + transaksi

Custom roles juga bisa dibuat.
Permission granular per fitur.
```

## 9.3 Notification Settings

```
Per user, bisa toggle per jenis:
  Chat baru | Chat di-assign | Customer balas
  Order baru | Payment masuk | Payment expired
  Stok menipis | Chat tidak dibalas > X menit
  Lead score tinggi | Escalation
  AI credit < X% tersisa | Workflow error | Integrasi error

Via: Push (browser/app) / WA / Email / Semua / Tidak
```

---

# MODUL 10 — BILLING ENGINE

## 10.1 Model Pricing

### Prinsip Pricing
```
1. Flat per workspace — bukan per agent
   Tambah agent tidak naikkan harga subscription
   
2. AI Credit terpisah — transparan
   User tahu persis berapa AI yang mereka konsumsi
   
3. Channel bebas dalam paket
   Tidak ada biaya per channel tambahan
   (kecuali ada API cost dari pihak ketiga, misal WA per conversation)
   
4. Tidak ada hidden fee
   Biaya WA API dari Meta langsung diinfokan ke user (bukan dipungut ChatOmni)
```

### Paket Langganan

```
FREE TRIAL — 14 hari, semua fitur, no credit card

STARTER — Rp 199.000/bulan
  Siapa     : Solo seller, UMKM baru
  Agent     : Maks 3 human agent
  Channel   : Maks 3 channel (WA + 2 lainnya)
  AI Credit : 5.000 credit/bulan (termasuk)
  Kontak    : Maks 2.000 di CRM
  Broadcast : 1.000 pesan/bulan
  Cabang    : 1 (pusat saja)
  Storage   : 2 GB
  Support   : Email (response 24 jam kerja)

GROWTH — Rp 499.000/bulan  ← PALING POPULER
  Siapa     : Toko berkembang, tim CS kecil
  Agent     : Maks 10 human agent
  Channel   : Maks 8 channel (semua channel utama)
  AI Credit : 20.000 credit/bulan (termasuk)
  Kontak    : Maks 15.000 di CRM
  Broadcast : 5.000 pesan/bulan
  Cabang    : Maks 3 cabang
  Storage   : 10 GB
  Support   : Email + WA (response 12 jam kerja)
  Bonus     : Workflow Builder + Google Workspace

SCALE — Rp 999.000/bulan
  Siapa     : Brand besar, multi-outlet
  Agent     : Maks 25 human agent
  Channel   : Unlimited channel
  AI Credit : 75.000 credit/bulan (termasuk)
  Kontak    : Maks 100.000 di CRM
  Broadcast : Unlimited
  Cabang    : Maks 10 cabang
  Storage   : 50 GB
  Support   : Priority WA (response 4 jam)
  Bonus     : Custom AI persona + AI Weekly Insight WA + SLA management

ENTERPRISE — Custom
  Siapa     : Korporat, franchise, multi-brand
  Agent     : Unlimited
  Channel   : Unlimited
  AI Credit : Custom quota
  Kontak    : Unlimited
  Cabang    : Unlimited
  Storage   : Custom
  Support   : Dedicated account manager + SLA tertulis
  Bonus     : White-label option + custom integration
```

### Diskon Durasi
```
Bulanan   : harga normal
3 Bulan   : -5%
6 Bulan   : -10%
Tahunan   : -20% (hemat 2.4 bulan)
```

### Batasan Channel — Pertimbangan Harga
```
Kenapa ada batasan channel per paket:
  Setiap channel connect = resource server (WebSocket, queue processor)
  Starter 3 channel = cukup untuk solo seller (WA + IG + 1 lagi)
  Growth 8 channel = cukup untuk semua channel utama
  Scale unlimited = untuk brand besar yang pakai semua channel

Catatan: Batasan adalah jumlah channel yang terhubung sekaligus,
bukan jumlah channel berbeda yang pernah dicoba.
Bisa disconnect satu dan connect yang lain kapanpun.
```

---

## 10.2 AI Credit System

### Yang Pakai Credit
```
AI auto-reply ke customer         = 1 credit per balasan AI
AI Suggest Reply (opsional)       = 1 credit per saran yang diminta
Sentiment analysis per pesan      = 0.5 credit
Intent detection per pesan        = 0.5 credit
AI Weekly Business Insight        = 10 credit per laporan
Summarize percakapan panjang      = 2 credit per summary
```

### Yang Gratis (Tidak Pakai Credit)
```
Cek ongkir (Biteship)             ✓ GRATIS
Tracking resi                     ✓ GRATIS
Cek stok dari database            ✓ GRATIS
Cek status order                  ✓ GRATIS
Generate invoice PDF              ✓ GRATIS
Payment link generation           ✓ GRATIS
Notifikasi payment                ✓ GRATIS
Auto-assign chat ke agent         ✓ GRATIS
Broadcast kirim                   ✓ GRATIS (biaya WA API Meta terpisah)
Workflow automation run           ✓ GRATIS
Google Calendar / Sheets          ✓ GRATIS (butuh integrasi aktif)
```

### Top-Up AI Credit
```
10.000  → Rp 50.000   (Rp 5/credit)
25.000  → Rp 112.500  (Rp 4.5/credit)
75.000  → Rp 300.000  (Rp 4/credit)
200.000 → Rp 700.000  (Rp 3.5/credit)
500.000 → Rp 1.500.000 (Rp 3/credit)

Alert saat credit < 20% tersisa
Alert critical saat < 5%
Auto top-up opsional (set threshold & jumlah)
Credit rollover max 2 bulan (tidak hangus langsung)
```

### Kalkulator Publik (di halaman pricing)
```
Input:
  Berapa pesan masuk per hari: [___]
  Berapa % ingin dihandle AI: [70%] ←slider

Output:
  Estimasi AI responses/bulan: X responses
  Credit dibutuhkan: X credit
  Paket yang cocok: [GROWTH ✓]
  Perbandingan: biaya AI credit vs biaya gaji CS
```

---

## 10.3 Subscription via Midtrans (Platform Billing)

```
Semua pembayaran subscription ChatOmni diproses via Midtrans.
(Ini berbeda dari Xendit yang dipakai tenant untuk bisnis mereka.)

Metode bayar subscription:
  Virtual Account: BCA, Mandiri, BNI, BRI
  Kartu kredit/debit: Visa, Mastercard, JCB
  GoPay, OVO, DANA
  Alfamart/Indomaret

Recurring billing:
  Otomatis charge di tanggal yang sama setiap bulan
  Invoice subscription dikirim via email
  Grace period 3 hari kalau gagal bayar
  Akun downgrade ke read-only setelah grace period
  Data tersimpan 30 hari setelah downgrade
```

---

# STORAGE — storage.chatomni.com

```
Engine  : MinIO self-hosted, S3-compatible
Domain  : storage.chatomni.com
CDN     : Cloudflare proxy → SSL + caching + DDoS

Yang disimpan:
  Gambar produk    → public, di-cache Cloudflare
  Foto profil      → public
  Invoice PDF      → private, pre-signed URL (15 menit TTL)
  Chat attachment  → private, pre-signed URL
  Knowledge base   → private
  Export data      → private, pre-signed URL

Lifecycle rules:
  exports/    → auto-delete 7 hari
  chat-media/ → auto-delete 90 hari
  
Quota per paket:
  Starter  : 2 GB
  Growth   : 10 GB
  Scale    : 50 GB
  Enterprise: Custom
```

---

# FITUR TAMBAHAN YANG DISARANKAN (Belum di Spec Sebelumnya)

## A. CSAT — Customer Satisfaction Score
```
Setelah percakapan resolved → kirim otomatis:
  "Bagaimana pelayanan kami? 😊"
  [⭐] [⭐⭐] [⭐⭐⭐] [⭐⭐⭐⭐] [⭐⭐⭐⭐⭐]

Data masuk ke:
  Dashboard agent performance
  Trend CSAT per periode
  Alert kalau ada yang kasih bintang 1-2
```

## B. SAVED REPLIES dengan Shortcut
```
Ketik / di kolom reply → muncul dropdown snippet
Cari dengan keyword
Snippet bisa: teks / gambar / kombinasi / product card
Kategori snippet bisa dibuat sendiri
```

## C. CATALOG SHARING INTERAKTIF
```
Agent klik "Kirim Katalog" → pilih produk
Customer terima product cards di WA
Customer tap produk → langsung ke order form
Tidak perlu screenshot pricelist
```

## D. AFFILIATE/REFERRAL TRACKING
```
Buat link referral per reseller
Track order dari setiap link
Dashboard komisi per affiliate
Auto-notif ke affiliate saat ada order
Export komisi untuk disbursement
Komisi: flat (Rp X/order) atau persentase
```

## E. ABANDONED INTENT RECOVERY
```
AI detect: tanya harga + ongkir tapi tidak jadi order
→ 2-3 jam kemudian auto follow-up via workflow:
  "Kak, masih tertarik dengan [produk]?
   Stok tinggal X nih 😊"
Terbukti naikkan konversi 15-30%
```

## F. ORDER TRACKING VIA CHAT
```
Customer WA: "orderan gw udah di mana?"
AI auto-reply dengan status terkini dari Binderbyte
Tidak perlu buka website tracking terpisah
```

## G. STOCK ALERT OTOMATIS
```
Stok produk tinggal X unit (threshold per produk) →
  Notif WA ke owner/manager
  AI otomatis jawab "stock terbatas" atau "habis"
  Kalau habis → tawaran waitlist otomatis
```

---

# COMPETITIVE ADVANTAGE FINAL

```
vs CEKAT AI (Rp 1.499K/bulan entry):
  ✅ 7x lebih murah (Rp 199K)
  ✅ Workflow builder yang lebih powerful
  ✅ Commerce native (invoice + payment)
  ✅ Multi-cabang native
  ✅ Custom AI multi-agent

vs MEKARI QONTAK (Rp 400K/agent):
  ✅ Flat pricing per workspace (bukan per agent)
  ✅ Setup 10 menit, tidak enterprise-heavy
  ✅ Xendit self-setup yang simpel
  ✅ Pricing transparan + kalkulator publik

vs HALOAI (custom pricing, WA only):
  ✅ Pricing transparan
  ✅ Multi-channel (bukan hanya WA)
  ✅ Commerce in chat lengkap
  ✅ Multi-cabang + routing

FITUR EKSKLUSIF (tidak ada di kompetitor manapun):
  1. Multi AI Agent — banyak agent berbeda, aktif/nonaktif
  2. Commerce in Conversation — close deal dalam 1 chat
  3. Custom Follow-up — semua waktu, pesan, kondisi bisa diatur
  4. Xendit self-onboarding — tenant daftar sendiri, dana langsung masuk
  5. Visual Workflow Builder — trigger 20+ dan action 20+
  6. Revenue Attribution AI vs Human — tahu ROI AI
  7. AI Weekly Insight — dikirim ke WA owner tiap Senin
  8. Kanban pipeline dinamis — kolom custom, multiple pipeline
  9. Dynamic labels — tenant buat sendiri
  10. Multi-cabang native + routing interaktif
```

---

*Version: 4.0 — FINAL*
*April 2026*
*Platform: ChatOmni (app.chatomni.com)*
