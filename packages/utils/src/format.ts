/**
 * Format angka ke format Rupiah
 * @example formatRupiah(120000) → "Rp 120.000"
 */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

/**
 * Format nomor telepon Indonesia ke format standar +62
 * @example formatPhone('08123456789') → '+6281234567890' (ambil 8 pertama)
 */
export function formatPhone(phone: string): string {
  const clean = phone.replace(/\D/g, '')
  if (clean.startsWith('0')) {
    return '+62' + clean.slice(1)
  }
  if (clean.startsWith('62')) {
    return '+' + clean
  }
  return '+' + clean
}

/**
 * Truncate string dengan ellipsis
 * @example truncate('Hello World', 5) → 'Hello...'
 */
export function truncate(str: string, length: number): string {
  if (str.length <= length) return str
  return str.slice(0, length) + '...'
}

/**
 * Generate order number format: ORD/YYYY/MM/NNNN
 */
export function generateOrderNumber(sequential: number): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const num = String(sequential).padStart(4, '0')
  return `ORD/${year}/${month}/${num}`
}

/**
 * Calculate pagination skip
 */
export function getSkip(page: number, limit: number): number {
  return (page - 1) * limit
}

/**
 * Parse boolean dari string env var
 */
export function parseBool(value: string | undefined, defaultValue = false): boolean {
  if (value === undefined) return defaultValue
  return value === 'true' || value === '1'
}

/**
 * Sleep utility untuk retry dengan delay
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Safe JSON parse — return null kalau gagal
 */
export function safeJsonParse<T>(str: string): T | null {
  try {
    return JSON.parse(str) as T
  } catch {
    return null
  }
}

/**
 * Hash string sederhana (untuk cache keys)
 */
export function hashString(str: string): string {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash
  }
  return Math.abs(hash).toString(36)
}
