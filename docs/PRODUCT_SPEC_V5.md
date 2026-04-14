# Product Specification — AI Omnichannel Sales & CS Platform

## "Sales & CS Command Center untuk Bisnis Indonesia"

### Version 5.0 — AI SALES SYSTEM UPGRADE

> Visi:
> Mengurangi cost CS, meningkatkan closing, meningkatkan revenue,
> dan membuat AI yang belajar seperti top sales — tanpa kehilangan satu pun customer yang chat.

> Nama Platform: **ChatOmni** (app.chatomni.com)

---

# 🔥 EVOLUSI PRODUK (V5)

```
V4:
→ Omnichannel + AI Assistant

V5:
→ AI Sales & Customer Service Operating System
```

---

# 🧠 ARSITEKTUR BARU (V5)

Tambahan layer baru di atas sistem existing:

```
┌──────────────────────────────────────────────────────────────────┐
│  AI DECISION ENGINE     → Routing + cost control                │
│  CONTEXT BUILDER        → Gabung semua data                     │
│  LEARNING ENGINE        → AI belajar dari closing               │
│  COMMERCE INTELLIGENCE  → Product, promo, recommendation        │
└──────────────────────────────────────────────────────────────────┘
```

---

# MODUL 2 — AI ENGINE (UPGRADE BESAR)

---

## 2.1 AI Decision Engine (NEW)

### Flow Utama

```
Incoming Message
   ↓
Intent Detection
   ↓
Data Availability Check
   ↓
Complexity Scoring
   ↓
Routing Decision
   ↓
Response Generation
```

---

## 2.2 Intent Classification

```
FAQ
PRODUCT_INFO
ORDER_INTENT
SMALL_TALK
COMPLAINT
HIGH_VALUE
```

---

## 2.3 Complexity Score

```
1 → FAQ sederhana
2 → Info produk
3 → Semi closing
4 → Objection
5 → Komplain / negosiasi
```

---

## 2.4 Routing Rules (Cost-Aware)

```
IF data tersedia + simple
→ Tool + AI ringan

IF normal conversation
→ AI ringan

IF complex / komplain / closing besar
→ AI advanced

IF low intent + panjang
→ mode hemat (short response)
```

---

## 2.5 Cost Control System

```
Per tenant:
- Track AI cost
- Track revenue
- Hitung margin

Target:
AI cost ≤ 30% revenue
```

---

## 2.6 Auto Optimization

```
Jika cost tinggi:
→ kurangi model mahal
→ pendekkan jawaban
→ gunakan data & cache
```

---

# 2.7 Smart Response Composer (NEW)

```
Response =

Product Data
+ Promo Data
+ Knowledge Base
+ Customer Context
+ Winning Pattern
+ Style Agent

→ Output natural & sales-oriented
```

---

# 2.8 Style System (UPDATED)

### Hierarki

```
Brand Style (global)
↓
Agent Style (override)
↓
Guidelines
```

---

## Contoh Style:

* Santai
* Friendly
* Premium
* Formal
* Custom bebas

---

# 2.9 Learning Engine (NEW — CORE MOAT)

---

## Data yang dikumpulkan

```
Intent
Response
Outcome (closing / tidak)
```

---

## Winning Pattern System

```
AI belajar:
- jawaban mana yang closing
- gaya mana yang convert tinggi
```

---

## Dampak

```
AI makin lama:
→ makin pintar jualan
→ makin personal
```

---

# KNOWLEDGE SYSTEM (UPGRADE)

---

## 3 Layer Knowledge

---

### Layer 1 — Static Knowledge

* PDF
* Link
* Text
* QnA

---

### Layer 2 — Structured Data (PRIORITAS)

* Produk
* Harga
* Stok
* Promo

⚠️ Tidak boleh halusinasi

---

### Layer 3 — Learned Behavior

* Chat history
* Pattern sukses

---

## Knowledge Tagging

```
PRODUCT
POLICY
FAQ
SALES
```

---

# MODUL 3 — COMMERCE ENGINE (UPGRADE)

---

## 3.6 Catalog & Product Intelligence (UPDATED)

### Tambahan Field

```
Item Type:
  product / package / service / menu

Tags:
  gym, casual, premium, hemat, dll
```

---

## Flexible Naming

AI menyesuaikan konteks:

* Produk → toko
* Paket → bundling
* Menu → F&B
* Layanan → jasa

---

# 🎯 PROMO ENGINE (NEW)

---

## Struktur

```
discount_type
discount_value
start_date
end_date
status
```

---

## Rule

```
Promo aktif jika:
NOW dalam periode
AND status aktif
```

---

## AI Role

```
❌ Tidak menghitung harga
✅ Menyampaikan + jualan
```

---

## Output

```
Harga normal Rp120.000
Diskon 20% sampai 20 April
Sekarang Rp96.000
```

---

# 🧠 RECOMMENDATION ENGINE (NEW)

---

## 3 Jenis

---

### 1. Best Seller

```
Berdasarkan:
- jumlah order
- conversion rate
- trend terbaru
```

---

### 2. Contextual Recommendation

```
Berdasarkan:
- intent user
- tags produk
```

---

### 3. Bundle Recommendation

```
Berdasarkan:
- kombinasi produk
- harga hemat
```

---

## Matching Logic

```
User Intent Tags ∩ Product Tags
→ ranking
```

---

## Output Rule

```
Max 3 item
Jelaskan kenapa cocok
Tambahkan CTA
```

---

# 📊 BEST SELLER ENGINE (NEW)

---

## Data

```
total_orders
conversion_rate
last_7_days_orders
```

---

## Context-aware

```
Best seller global ≠ best seller per kategori
```

---

# 🧠 PERSONALIZATION ENGINE (UPGRADE)

---

## Data

* Nama
* Riwayat beli
* Preferensi

---

## Output

```
"Yang kemarin kakak ambil size M ya..."
```

---

# 🖼️ PRODUCT PRESENTATION (NEW)

---

## Format

```
Gambar
Nama
Harga / Promo
Deskripsi singkat
```

---

## Rule

```
Max 3 item
Visual + teks
```

---

# MODUL 10 — BILLING ENGINE (UPDATE BESAR)

---

## Credit System (UPDATED)

```
1 credit = unit komputasi AI
```

---

## Mapping

```
Simple → 0.5 credit
Normal → 1 credit
Complex → 2–3 credit
```

---

## Prinsip

```
Subscription = profit
Credit = kontrol cost
```

---

## Positioning

```
❌ Fokus credit
✅ Fokus outcome
```

---

## UI Example

```
"AI handle hingga ±3000–5000 chat/bulan"
```

---

# 🛡️ ANTI BONCOS SYSTEM (NEW)

---

## Monitoring

```
Revenue
AI Cost
Margin
```

---

## Auto Control

```
Jika margin turun:
→ reduce AI mahal
→ optimize response
```

---

# 🔄 MULTI MODEL STRATEGY

---

## Model Router

```
Model ringan → default
Model advanced → kompleks
```

---

## Prinsip

```
Model bisa diganti kapanpun
Logic tetap
```

---

# 🔥 FINAL EXPERIENCE FLOW

---

## User: "ada apa aja?"

```
1. Tampilkan best seller
2. Tampilkan rekomendasi
3. Tampilkan bundle
```

---

## User: "yang cocok buat gym?"

```
1. Filter berdasarkan tag
2. Tampilkan produk
3. Jelaskan kenapa cocok
4. Upsell bundle
```

---

# 🚀 FINAL POSITIONING

```
Bukan chatbot
Bukan CRM

→ AI Sales Operating System
```

---

# 💎 COMPETITIVE ADVANTAGE V5

```
1. AI Decision Engine (cost-aware)
2. Learning Engine (self-improving)
3. Commerce Intelligence (jualan, bukan jawab)
4. Promo-aware AI (real-time)
5. Recommendation Engine (context + behavior)
6. Multi-agent AI system
7. Smart credit system (fair + scalable)
```

---

*Version: 5.0 — FINAL*
*April 2026*
*Platform: ChatOmni (app.chatomni.com)*
