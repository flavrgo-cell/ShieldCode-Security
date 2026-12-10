import { createCipheriv, createDecipheriv, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'

export const CHALLENGE_MS = 90_000
export const RESULT_COOLDOWN_MS = 1_500
export const OTP_MS = 5 * 60_000
export const MAX_ATTEMPTS = 3
export const RATE_WINDOW_MS = 10 * 60_000
export const VECTOR_SIZE = 128
export const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
export const MODEL = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/
export const OTP = /^[0-9]{6}$/
export const STAMP = /^[\p{L}\p{N} _.-]{4,32}$/u
export type Purpose = 'enroll' | 'checkout'
export type Action = 'left' | 'right' | 'blink'
export type Keys = { challenge: Buffer; otp: Buffer; vault: Buffer }
export type Thresholds = { match: number; retry: number }

export class BioError extends Error {
  constructor(public readonly code: string, public readonly status = 400) { super(code) }
}

export function descriptor(input: unknown): number[] {
  if (!Array.isArray(input) || input.length !== VECTOR_SIZE || input.some(v => typeof v !== 'number' || !Number.isFinite(v) || Math.abs(v) > 4)) {
    throw new BioError('INVALID_DESCRIPTOR')
  }
  const norm = Math.hypot(...input)
  if (!(norm > 0.1 && norm <= 8)) throw new BioError('INVALID_DESCRIPTOR')
  return input.slice()
}

export function averageFrame(input: unknown): number[] {
  if (!Array.isArray(input) || input.length !== 3) throw new BioError('INVALID_DESCRIPTOR')
  const vectors: number[][] = []
  try {
    for (const frame of input) vectors.push(descriptor(frame))
    const mean = Array.from({ length: VECTOR_SIZE }, (_, i) => (vectors[0][i] + vectors[1][i] + vectors[2][i]) / 3)
    try { return descriptor(mean) } finally { mean.fill(0) }
  } finally { for (const v of vectors) v.fill(0) }
}

export function distance(a: readonly number[], b: readonly number[]): number {
  if (a.length !== VECTOR_SIZE || b.length !== VECTOR_SIZE) throw new BioError('INVALID_DESCRIPTOR')
  let squaredSum = 0
  for (let i = 0; i < VECTOR_SIZE; i++) squaredSum += (a[i] - b[i]) ** 2
  const result = Math.sqrt(squaredSum)
  if (!Number.isFinite(result)) throw new BioError('INVALID_DESCRIPTOR')
  return result
}

export function matchResult(value: number, limits: Thresholds): 'match' | 'retry' | 'mismatch' {
  if (!Number.isFinite(value) || value < 0) throw new BioError('INVALID_DESCRIPTOR')
  return value <= limits.match ? 'match' : value <= limits.retry ? 'retry' : 'mismatch'
}

export function chooseActions(): [Action, Action] {
  const turn = randomInt(2) === 0 ? 'left' : 'right'
  return randomInt(2) === 0 ? [turn, 'blink'] : ['blink', turn]
}

const HEADER = Buffer.from('{"alg":"HS256","typ":"shieldcode-biometric+jwt"}').toString('base64url')
export type ChallengeClaims = { id: string; sub: string; card: string; purpose: Purpose; nonce: string; exp: number }
export function signChallenge(key: Buffer, claims: ChallengeClaims): string {
  const p = Buffer.from(JSON.stringify({ aud: 'shieldcode-biometric', ...claims })).toString('base64url')
  return `${HEADER}.${p}.${createHmac('sha256', key).update(`${HEADER}.${p}`).digest('base64url')}`
}

export function verifyChallenge(key: Buffer, token: unknown, now: number): ChallengeClaims {
  const invalid = () => new BioError('INVALID_CHALLENGE', 403)
  if (typeof token !== 'string' || token.length > 1024) throw invalid()
  const parts = token.split('.')
  if (parts.length !== 3 || parts[0] !== HEADER || parts.slice(1).some(p => !/^[\w-]+$/.test(p))) throw invalid()
  const sig = Buffer.from(parts[2], 'base64url')
  const expected = createHmac('sha256', key).update(`${parts[0]}.${parts[1]}`).digest()
  if (sig.length !== expected.length || !timingSafeEqual(sig, expected)) throw invalid()
  let p: unknown
  try { p = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) } catch { throw invalid() }
  if (!p || typeof p !== 'object') throw invalid()
  const c = p as Record<string, unknown>
  if (c.aud !== 'shieldcode-biometric' || typeof c.id !== 'string' || !UUID.test(c.id) ||
    typeof c.sub !== 'string' || !UUID.test(c.sub) || typeof c.card !== 'string' || !UUID.test(c.card) ||
    (c.purpose !== 'enroll' && c.purpose !== 'checkout') || typeof c.nonce !== 'string' || !/^[\w-]{32}$/.test(c.nonce) ||
    typeof c.exp !== 'number' || !Number.isSafeInteger(c.exp) || c.exp * 1000 > now + CHALLENGE_MS + 2000) throw invalid()
  if (c.exp * 1000 <= now) throw new BioError('CHALLENGE_EXPIRED', 410)
  return { id: c.id, sub: c.sub, card: c.card, purpose: c.purpose, nonce: c.nonce, exp: c.exp }
}

export function encryptProfile(key: Buffer, aad: string, vector: number[], seal: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(Buffer.from(aad))
  const plain = Buffer.from(JSON.stringify({ vector, seal }), 'utf8')
  try {
    const encrypted = Buffer.concat([cipher.update(plain), cipher.final()])
    return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), encrypted.toString('base64url')].join(':')
  } finally { plain.fill(0) }
}

export function decryptProfile(key: Buffer, aad: string, record: string): { vector: number[]; seal: string } {
  const parts = record.split(':')
  if (parts.length !== 4 || parts[0] !== 'v1' || record.length > 8000) throw new BioError('VAULT_UNAVAILABLE', 503)
  const [iv, tag, body] = parts.slice(1).map(s => Buffer.from(s, 'base64url'))
  if (iv.length !== 12 || tag.length !== 16) throw new BioError('VAULT_UNAVAILABLE', 503)
  const decipher = createDecipheriv('aes-256-gcm', key, iv, { authTagLength: 16 })
  decipher.setAAD(Buffer.from(aad)); decipher.setAuthTag(tag)
  let raw: Buffer | undefined
  let decoded: unknown
  try {
    raw = decipher.update(body)
    decipher.final()
    decoded = JSON.parse(raw.toString('utf8'))
    const p = decoded as { vector?: unknown; seal?: unknown } | null
    if (!p || typeof p.seal !== 'string' || !STAMP.test(p.seal)) throw new Error('schema')
    return { vector: descriptor(p.vector), seal: p.seal }
  } catch { throw new BioError('VAULT_UNAVAILABLE', 503) }
  finally {
    raw?.fill(0)
    const v = (decoded as { vector?: unknown } | null)?.vector
    if (Array.isArray(v)) v.fill(0)
  }
}

export function generateOtp(): string { return randomInt(1_000_000).toString().padStart(6, '0') }
export function otpDigest(key: Buffer, binding: readonly (string | number)[], otp: string): string {
  return createHmac('sha256', key).update(JSON.stringify(['shieldcode-checkout-otp-v1', ...binding, otp])).digest('hex')
}
export function matchesOtp(mac: string, expected: string): boolean {
  if (!/^[\da-f]{64}$/.test(mac) || !/^[\da-f]{64}$/.test(expected)) return false
  return timingSafeEqual(Buffer.from(mac, 'hex'), Buffer.from(expected, 'hex'))
}
