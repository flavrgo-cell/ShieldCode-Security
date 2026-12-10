import { randomBytes, randomUUID } from 'node:crypto'
import { getStoreProduct, STORE_MERCHANT } from '../store-products'
import {
  averageFrame, BioError, CHALLENGE_MS, chooseActions, decryptProfile, distance,
  encryptProfile, generateOtp, matchResult, matchesOtp, MAX_ATTEMPTS, MODEL, OTP,
  otpDigest, OTP_MS, RESULT_COOLDOWN_MS, signChallenge, STAMP, UUID, verifyChallenge,
  type Action, type Keys, type Purpose, type Thresholds,
} from './policy'

export type Rail = 'edahabia' | 'cib'
export type Actor = { owner: string; session: string; email: string }
export type Instrument = {
  id: string; owner_id: string; rail: Rail; last4: string; label: string
  issuer_ref: string; active: boolean; model: string | null
  face_ciphertext: string | null; enrolled_at: string | null
}
export type Phase = 'reserved' | 'capture' | 'checking' | 'biometric_failed' | 'retry' |
  'enrolled' | 'delivery_pending' | 'otp_sent' | 'otp_checking' | 'verified' | 'locked' | 'unavailable' | 'expired'
export type Attempt = {
  id: string; owner_id: string; browser_session: string; card_id: string; purpose: Purpose;
  nonce: string; actions: [Action, Action]; created_at: string; expires_at: string;
  product_id: number | null; amount_dzd: number | null; retry_of: string | null;
  vendor_id: string | null; last_check_at: string | null; profile_enrolled_at: string | null; status: Phase; version: number; attempts_count: number;
  liveness_verified: boolean; biometric_distance: number | null; otp_hmac_sha256: string | null;
  receipt: string | null; verified_at: string | null;
}
export type Reservation = Pick<Attempt, 'owner_id' | 'browser_session' | 'card_id' | 'purpose' |
  'nonce' | 'actions' | 'product_id' | 'amount_dzd' | 'retry_of'>
export type Advance = Partial<Pick<Attempt, 'status' | 'vendor_id' | 'expires_at' | 'biometric_distance' |
  'liveness_verified' | 'attempts_count' | 'otp_hmac_sha256' | 'receipt' | 'verified_at'>>
export type AuditItem = Pick<Attempt, 'id' | 'status' | 'card_id' | 'product_id' | 'amount_dzd' |
  'liveness_verified' | 'attempts_count' | 'created_at' | 'expires_at'>
export interface Store {
  cards(owner: string): Promise<Instrument[]>
  card(owner: string, id: string): Promise<Instrument | null>
  reserve(input: Reservation, now: number): Promise<Attempt | null>
  read(actor: Actor, id: string): Promise<Attempt | null>
  advance(old: Attempt, changes: Advance, now: number): Promise<Attempt | null>
  enroll(row: Attempt, model: string, encrypted: string, now: number): Promise<boolean>
  audit(owner: string): Promise<AuditItem[]>
}
export type Proof = { state: 'pending' } | { state: 'failed' } |
  { state: 'passed'; model: string; frames: unknown }
export interface Capture {
  begin(row: Attempt, card: Instrument): Promise<{ id: string | null; url: string | null }>
  result(row: Attempt, card: Instrument, localFrames: unknown): Promise<Proof>
}
export interface Postman {
  otp(actor: Actor, row: Attempt, card: Instrument, seal: string, code: string): Promise<boolean>
  alert(actor: Actor, row: Attempt, card: Instrument, seal: string): Promise<void>
}
export type Dependencies = {
  store: Store; capture: Capture; postman: Postman; keys: Keys; limits: Thresholds;
  now: () => number; demo: boolean;
}

const ms = (value: string) => Date.parse(value)
const iso = (value: number) => new Date(value).toISOString()
const aad = (card: Instrument, model: string) => `shieldcode/profile/v1:${card.owner_id}:${card.id}:${model}`
const binding = (a: Attempt, email: string, expiry: string) => [a.id, a.owner_id, a.browser_session, a.card_id,
  a.product_id!, a.amount_dzd!, STORE_MERCHANT, email, expiry]
const bad = (code: string, status = 400) => { throw new BioError(code, status) }
export function identifier(input: unknown): string {
  if (typeof input !== 'string' || !UUID.test(input)) throw new BioError('INVALID_INPUT')
  return input.toLowerCase()
}

export function auditItem(a: Attempt): AuditItem {
  const { id, status, card_id, product_id, amount_dzd, liveness_verified, attempts_count, created_at, expires_at } = a
  return { id, status, card_id, product_id, amount_dzd, liveness_verified, attempts_count, created_at, expires_at }
}
export function safeCard(card: Instrument) {
  return { id: card.id, label: card.label, rail: card.rail, last4: card.last4, enrolledAt: card.enrolled_at }
}

export class BiometricFlow {
  constructor(private readonly d: Dependencies) {}

  async start(actor: Actor, input: { cardId: unknown; purpose: Purpose; productId?: unknown; consent?: unknown; retryOf?: unknown }) {
    const card = await this.d.store.card(actor.owner, identifier(input.cardId))
    if (!card || !card.active) throw new BioError('CARD_NOT_AVAILABLE', 404)
    const product = input.purpose === 'checkout' ? getStoreProduct(input.productId) : undefined
    if (input.purpose === 'checkout' && !product) bad('INVALID_PRODUCT')
    if (input.purpose === 'checkout' && !card.face_ciphertext) bad('ENROLLMENT_REQUIRED', 412)
    if (input.purpose === 'enroll' && (input.consent !== true || card.face_ciphertext)) bad(card.face_ciphertext ? 'ALREADY_ENROLLED' : 'CONSENT_REQUIRED', 409)
    const retry = input.retryOf == null ? null : identifier(input.retryOf)
    if (retry && !product) bad('INVALID_INPUT')
    const row = await this.d.store.reserve({
      owner_id: actor.owner, browser_session: actor.session, card_id: card.id, purpose: input.purpose,
      nonce: randomBytes(24).toString('base64url'), actions: chooseActions(),
      product_id: product?.id ?? null, amount_dzd: product?.price ?? null, retry_of: retry,
    }, this.d.now())
    if (!row) throw new BioError('ATTEMPTS_LIMIT', 429)
    try {
      const capture = await this.d.capture.begin(row, card)
      const ready = await this.advance(row, { status: 'capture', vendor_id: capture.id })
      return {
        state: 'capture' as const, id: ready.id, demo: this.d.demo, actions: ready.actions,
        captureUrl: capture.url, expiresAt: ready.expires_at, amountDzd: ready.amount_dzd,
        token: signChallenge(this.d.keys.challenge, { id: ready.id, sub: ready.owner_id,
          card: ready.card_id, purpose: ready.purpose, nonce: ready.nonce, exp: Math.floor(ms(ready.expires_at) / 1000) }),
      }
    } catch (e) {
      await this.d.store.advance(row, { status: 'unavailable' }, this.d.now())
      throw e
    }
  }

  private async advance(row: Attempt, changes: Advance): Promise<Attempt> {
    const next = await this.d.store.advance(row, changes, this.d.now())
    if (!next) throw new BioError('CHALLENGE_STALE', 409)
    return next
  }

  async complete(actor: Actor, input: { purpose: Purpose; token: unknown; frames?: unknown; seal?: unknown }) {
    const { keys, demo, store } = this.d
    const claim = verifyChallenge(keys.challenge, input.token, this.d.now())
    if (claim.sub !== actor.owner || claim.purpose !== input.purpose) bad('INVALID_CHALLENGE', 403)
    const row = await store.read(actor, claim.id)
    if (!row || row.nonce !== claim.nonce || row.card_id !== claim.card ||
      row.purpose !== claim.purpose || Math.floor(ms(row.expires_at) / 1000) !== claim.exp) throw new BioError('CHALLENGE_STALE', 409)
    if (row.status === 'checking') return { state: 'pending' as const }
    if (row.status !== 'capture') throw new BioError('CHALLENGE_STALE', 409)
    const card = await store.card(actor.owner, row.card_id)
    if (!card || !card.active) throw new BioError('CARD_NOT_AVAILABLE', 404)
    const seal = typeof input.seal === 'string' ? input.seal.trim() : ''
    if (row.purpose === 'enroll' && !STAMP.test(seal)) bad('INVALID_STAMP')
    if (!demo && input.frames !== undefined) bad('INVALID_INPUT')
    if (row.last_check_at && ms(row.last_check_at) + RESULT_COOLDOWN_MS > this.d.now()) return { state: 'pending' as const }
    let claimed: Attempt | undefined
    let proof: Proof | undefined
    let live: number[] | undefined
    let reference: number[] | undefined
    try {
      // Claim before contacting the broker. Only a pending result can reopen the check.
      claimed = await this.advance(row, { status: 'checking' })
      proof = await this.d.capture.result(claimed, card, input.frames)
      if (proof.state === 'pending') {
        await this.advance(claimed, { status: 'capture' })
        return { state: 'pending' as const }
      }
      if (proof.state === 'failed') {
        await this.advance(claimed, { status: 'biometric_failed' })
        return { state: 'biometric_failed' as const }
      }
      if (!MODEL.test(proof.model)) bad('VERIFIER_UNAVAILABLE', 503)
      live = averageFrame(proof.frames)
      if (row.purpose === 'enroll') {
        if (card.face_ciphertext) bad('ALREADY_ENROLLED', 409)
        const encrypted = encryptProfile(keys.vault, aad(card, proof.model), live, seal)
        if (!await store.enroll(claimed, proof.model, encrypted, this.d.now())) bad('CHALLENGE_STALE', 409)
        return { state: 'enrolled' as const, id: row.id }
      }
      if (!card.face_ciphertext || !card.model) throw new BioError('ENROLLMENT_REQUIRED', 412)
      if (card.model !== proof.model) bad('MODEL_CHANGED', 412)
      const profile = decryptProfile(keys.vault, aad(card, card.model), card.face_ciphertext)
      reference = profile.vector
      const value = distance(reference, live)
      const result = matchResult(value, this.d.limits)
      const verdict = { biometric_distance: value, liveness_verified: true }
      if (result === 'retry' && !row.retry_of) {
        await this.advance(claimed, { ...verdict, status: 'retry', expires_at: iso(this.d.now() + CHALLENGE_MS) })
        return { state: 'retry' as const, retryOf: row.id }
      }
      if (result !== 'match') {
        const denied = await this.advance(claimed, { ...verdict, status: 'biometric_failed' })
        if (result === 'mismatch') {
          try { await this.d.postman.alert(actor, denied, card, profile.seal) } catch { /* Denial survives mail errors. */ }
        }
        return { state: 'biometric_failed' as const }
      }
      // The email destination is from the verified account, never the browser body.
      const code = generateOtp()
      const expiresAt = iso(this.d.now() + OTP_MS)
      claimed = await this.advance(claimed, { ...verdict, status: 'delivery_pending', expires_at: expiresAt,
        otp_hmac_sha256: otpDigest(keys.otp, binding(row, actor.email, expiresAt), code) })
      let accepted = false
      try { accepted = await this.d.postman.otp(actor, claimed, card, profile.seal, code) } catch { /* Fail closed. */ }
      if (!accepted) bad('DELIVERY_UNAVAILABLE', 503)
      const sent = await this.advance(claimed, { status: 'otp_sent' })
      return { state: 'otp_sent' as const, id: sent.id, expiresAt: sent.expires_at, demo: this.d.demo }
    } catch (e) {
      if (claimed) await store.advance(claimed, { status: 'unavailable', otp_hmac_sha256: null }, this.d.now())
      throw e
    } finally {
      live?.fill(0); reference?.fill(0)
      if (proof?.state === 'passed' && Array.isArray(proof.frames)) {
        for (const frame of proof.frames) if (Array.isArray(frame)) frame.fill(0)
      }
    }
  }

  async confirm(actor: Actor, input: { id: unknown; otp: unknown }) {
    const id = identifier(input.id)
    const otp = input.otp
    if (typeof otp !== 'string' || !OTP.test(otp)) throw new BioError('INVALID_OTP', 400)
    const { store, now, keys } = this.d
    const row = await store.read(actor, id)
    if (row?.status === 'otp_checking' && ms(row.expires_at) > now()) throw new BioError('OTP_BUSY', 409)
    if (!row || row.purpose !== 'checkout' || row.status !== 'otp_sent' || !row.otp_hmac_sha256 ||
      !row.liveness_verified || row.attempts_count >= MAX_ATTEMPTS || ms(row.expires_at) <= now()) {
      throw new BioError('OTP_UNAVAILABLE', 403)
    }
    // Reserve one of the three guesses atomically before doing any comparison.
    const claimed = await this.advance(row, { status: 'otp_checking', attempts_count: row.attempts_count + 1 })
    const matches = matchesOtp(row.otp_hmac_sha256, otpDigest(keys.otp, binding(row, actor.email, row.expires_at), otp))
    if (!matches) {
      const locked = claimed.attempts_count >= MAX_ATTEMPTS
      await this.advance(claimed, locked ? { status: 'locked', otp_hmac_sha256: null } : { status: 'otp_sent' })
      throw new BioError(locked ? 'OTP_UNAVAILABLE' : 'INVALID_OTP', locked ? 403 : 400)
    }
    const verified = await this.advance(claimed, { status: 'verified', receipt: randomUUID(),
      verified_at: iso(now()), otp_hmac_sha256: null })
    return { state: 'verified' as const, receipt: verified.receipt!, amountDzd: verified.amount_dzd!,
      merchant: STORE_MERCHANT, verifiedAt: verified.verified_at!, demo: this.d.demo, paymentCaptured: false as const }
  }
}
