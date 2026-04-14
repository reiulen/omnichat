import { createCipheriv, createDecipheriv, randomBytes } from 'crypto'

const ALGORITHM = 'aes-256-gcm'

/**
 * Enkripsi string sensitif dengan AES-256-GCM.
 * Dipakai untuk: channel credentials, Xendit keys, Google OAuth tokens.
 * Key harus 64 hex chars (32 bytes) dari ENCRYPTION_KEY env var.
 */
export function encrypt(text: string, key: string): string {
  const iv = randomBytes(16)
  const cipher = createCipheriv(ALGORITHM, Buffer.from(key, 'hex'), iv)
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()
  return [
    iv.toString('hex'),
    authTag.toString('hex'),
    encrypted.toString('hex'),
  ].join(':')
}

/**
 * Dekripsi string yang sudah dienkripsi dengan encrypt().
 */
export function decrypt(encryptedText: string, key: string): string {
  const parts = encryptedText.split(':')
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted text format')
  }
  const [ivHex, authTagHex, encryptedHex] = parts as [string, string, string]
  const decipher = createDecipheriv(ALGORITHM, Buffer.from(key, 'hex'), Buffer.from(ivHex, 'hex'))
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'))
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, 'hex')),
    decipher.final(),
  ]).toString('utf8')
}

/**
 * Encrypt JSON object
 */
export function encryptJson<T>(data: T, key: string): string {
  return encrypt(JSON.stringify(data), key)
}

/**
 * Decrypt JSON object
 */
export function decryptJson<T>(encryptedText: string, key: string): T {
  return JSON.parse(decrypt(encryptedText, key)) as T
}
