import { randomBytes, randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { SupabaseClient } from '@supabase/supabase-js'
import { auditItem, type Actor, type Advance, type Attempt, type AuditItem, type Instrument, type Rail, type Reservation, type Store } from './flow'
import { BioError, CHALLENGE_MS, MAX_ATTEMPTS, RATE_WINDOW_MS, RESULT_COOLDOWN_MS, type Keys } from './policy'

const ATTEMPTS = 'checkout_biometric_otps'
const CARDS = 'shield_biometric_cards'
export class SupabaseBiometricStore implements Store {
  constructor(private readonly db: SupabaseClient) {}
  private check(error: unknown) { if (error) throw new BioError('VAULT_UNAVAILABLE', 503) }
  async cards(owner: string): Promise<Instrument[]> {
    const { data, error } = await this.db.from(CARDS).select('id,owner_id,rail,last4,label,enrolled_at')
      .eq('owner_id', owner).eq('active', true).order('label').limit(50)
    this.check(error)
    // Listing needs only the public projection, not the encrypted profile or issuer reference.
    return (data ?? []).map(row => ({ ...row, active: true, model: null, issuer_ref: '', face_ciphertext: null })) as Instrument[]
  }
  async card(owner: string, id: string): Promise<Instrument | null> {
    const { data, error } = await this.db.from(CARDS).select('*').eq('id', id).eq('owner_id', owner).eq('active', true).maybeSingle()
    this.check(error); return data as Instrument | null
  }
  async reserve(a: Reservation): Promise<Attempt | null> {
    const { data, error } = await this.db.rpc('shield_reserve_biometric', { p_owner: a.owner_id, p_session: a.browser_session,
      p_card: a.card_id, p_purpose: a.purpose, p_nonce: a.nonce, p_actions: a.actions,
      p_product: a.product_id, p_amount: a.amount_dzd, p_retry_of: a.retry_of })
    this.check(error); return (data?.[0] ?? null) as Attempt | null
  }
  async read(actor: Actor, id: string): Promise<Attempt | null> {
    const { data, error } = await this.db.from(ATTEMPTS).select('*').eq('owner_id', actor.owner)
      .eq('browser_session', actor.session).eq('id', id).maybeSingle()
    this.check(error); return data as Attempt | null
  }
  async advance(old: Attempt, changes: Advance): Promise<Attempt | null> {
    const { data, error } = await this.db.rpc('shield_advance_biometric', { p_id: old.id, p_owner: old.owner_id,
      p_session: old.browser_session, p_card: old.card_id, p_version: old.version, p_status: old.status, p_patch: changes })
    this.check(error); return (data?.[0] ?? null) as Attempt | null
  }
  async enroll(row: Attempt, model: string, encrypted: string): Promise<boolean> {
    const { data, error } = await this.db.rpc('shield_enroll_biometric', { p_id: row.id, p_owner: row.owner_id,
      p_session: row.browser_session, p_card: row.card_id, p_version: row.version, p_model: model, p_ciphertext: encrypted })
    this.check(error); return data === true
  }
  async audit(owner: string): Promise<AuditItem[]> {
    const { data, error } = await this.db.from(ATTEMPTS)
      .select('id,status,card_id,product_id,amount_dzd,liveness_verified,attempts_count,created_at,expires_at')
      .eq('owner_id', owner).eq('purpose', 'checkout').order('created_at', { ascending: false }).limit(24)
    this.check(error); return (data ?? []) as AuditItem[]
  }
}

export type CardMeta = {
  holderName?: string
  phoneMasked?: string
  operator?: string
  ccpMasked?: string
  panHash?: string
}

type PersistedVaultFile = {
  version: 1
  vaultOwnerId: string
  keys: { challenge: string; otp: string; vault: string }
  cards: Instrument[]
  emails: Record<string, string>
  meta: Record<string, CardMeta>
}

const VAULT_FILE = () => path.join(process.cwd(), '.shieldcode-biometric-vault.json')
const isPersistentDemo = () => process.env.SHIELD_BIOMETRIC_DEMO_TUNNEL === '1'

// State is deliberately process-local and available only in the explicit loopback development mode.
export class DemoStore implements Store {
  private readonly instruments = new Map<string, { seen: number; cards: Instrument[] }>()
  private readonly attempts = new Map<string, Attempt>()
  readonly cardEmails = new Map<string, string>()
  readonly cardMeta = new Map<string, CardMeta>()
  readonly inbox = new Map<string, {
    code: string; owner: string; session: string; expiry: number;
    emailMasked?: string; provider?: string; previewUrl?: string | null; deliveryError?: string
  }>()
  vaultOwnerId?: string
  private persistedKeys?: Keys

  initPersistentVault(fallbackKeys: Keys): { ownerId: string; keys: Keys } {
    if (!isPersistentDemo()) return { ownerId: randomUUID(), keys: fallbackKeys }
    if (this.vaultOwnerId && this.persistedKeys) {
      return { ownerId: this.vaultOwnerId, keys: this.persistedKeys }
    }
    try {
      const filePath = VAULT_FILE()
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as PersistedVaultFile
        if (
          parsed?.version === 1 &&
          typeof parsed.vaultOwnerId === 'string' &&
          parsed.keys?.challenge && parsed.keys?.otp && parsed.keys?.vault &&
          Array.isArray(parsed.cards) && parsed.cards.length > 0
        ) {
          const loadedKeys: Keys = {
            challenge: Buffer.from(parsed.keys.challenge, 'hex'),
            otp: Buffer.from(parsed.keys.otp, 'hex'),
            vault: Buffer.from(parsed.keys.vault, 'hex'),
          }
          if (loadedKeys.challenge.length === 32 && loadedKeys.otp.length === 32 && loadedKeys.vault.length === 32) {
            this.vaultOwnerId = parsed.vaultOwnerId
            this.persistedKeys = loadedKeys
            this.instruments.set(parsed.vaultOwnerId, { seen: Date.now(), cards: parsed.cards })
            for (const [k, v] of Object.entries(parsed.emails ?? {})) this.cardEmails.set(k, v)
            for (const [k, v] of Object.entries(parsed.meta ?? {})) this.cardMeta.set(k, v)
            return { ownerId: parsed.vaultOwnerId, keys: loadedKeys }
          }
        }
      }
    } catch {
      // Ignore corrupted vault file and start fresh cleanly
    }

    const ownerId = randomUUID()
    const keys: Keys = {
      challenge: fallbackKeys.challenge.length === 32 ? fallbackKeys.challenge : randomBytes(32),
      otp: fallbackKeys.otp.length === 32 ? fallbackKeys.otp : randomBytes(32),
      vault: fallbackKeys.vault.length === 32 ? fallbackKeys.vault : randomBytes(32),
    }
    this.vaultOwnerId = ownerId
    this.persistedKeys = keys
    this.touch(ownerId)
    this.persistVault()
    return { ownerId, keys }
  }

  persistVault() {
    if (!isPersistentDemo() || !this.vaultOwnerId || !this.persistedKeys) return
    const owner = this.vaultOwnerId
    const cards = this.instruments.get(owner)?.cards ?? []
    const emails: Record<string, string> = {}
    const meta: Record<string, CardMeta> = {}
    for (const [k, v] of this.cardEmails) if (k.startsWith(`${owner}:`)) emails[k] = v
    for (const [k, v] of this.cardMeta) if (k.startsWith(`${owner}:`)) meta[k] = v
    const payload: PersistedVaultFile = {
      version: 1,
      vaultOwnerId: owner,
      keys: {
        challenge: this.persistedKeys.challenge.toString('hex'),
        otp: this.persistedKeys.otp.toString('hex'),
        vault: this.persistedKeys.vault.toString('hex'),
      },
      cards,
      emails,
      meta,
    }
    try {
      const target = VAULT_FILE()
      const tmp = `${target}.tmp`
      fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), 'utf8')
      fs.renameSync(tmp, target)
    } catch {
      // Non-fatal in dev mode
    }
  }

  touch(owner: string, now = Date.now()) {
    const remove = (id: string) => {
      if (this.vaultOwnerId && id === this.vaultOwnerId) return
      this.instruments.delete(id)
      for (const [k,v] of this.attempts) if (v.owner_id === id) this.attempts.delete(k)
      for (const [k,v] of this.inbox) if (v.owner === id) this.inbox.delete(k)
      for (const k of this.cardEmails.keys()) if (k.startsWith(`${id}:`)) this.cardEmails.delete(k)
      for (const k of this.cardMeta.keys()) if (k.startsWith(`${id}:`)) this.cardMeta.delete(k)
    }
    const ttlMs = isPersistentDemo() ? 12 * 60 * 60_000 : 30 * 60_000
    for (const [k,v] of this.instruments) if (v.seen + ttlMs < now) remove(k)
    for (const [k,v] of this.inbox) if (v.expiry <= now) this.inbox.delete(k)
    for (const [k,v] of this.attempts) if (Date.parse(v.created_at) + 60 * 60_000 <= now) this.attempts.delete(k)
    const current = this.instruments.get(owner)
    if (current) { current.seen = now; return }
    if (this.instruments.size >= 24) throw new BioError('ATTEMPTS_LIMIT', 429)
    const cards: Instrument[] = [{ id: randomUUID(), rail: 'edahabia', last4: '4821', label: 'البطاقة الذهبية · بريد الجزائر' },
      { id: randomUUID(), rail: 'cib', last4: '9042', label: 'البطاقة البنكية · CIB SATIM' }].map(c => ({ ...c, rail: c.rail as Instrument['rail'],
        owner_id: owner, active: true, model: null, face_ciphertext: null, enrolled_at: null, issuer_ref: 'local-demo-only' }))
    this.instruments.set(owner, { seen: now, cards })
  }
  updateCardProfile(owner: string, cardId: string, patch: { last4?: string; label?: string; meta?: CardMeta }) {
    const cards = this.instruments.get(owner)?.cards
    const idx = cards?.findIndex(c => c.id === cardId && c.active) ?? -1
    if (!cards || idx < 0) return
    cards[idx] = {
      ...cards[idx],
      ...(patch.last4 && /^[0-9]{4}$/.test(patch.last4) ? { last4: patch.last4 } : {}),
      ...(patch.label ? { label: patch.label } : {}),
    }
    if (patch.meta) {
      if (!this.cardMeta) (this as { cardMeta: Map<string, CardMeta> }).cardMeta = new Map()
      this.cardMeta.set(`${owner}:${cardId}`, patch.meta)
    }
    this.persistVault()
  }
  findShieldedCard(owner: string, rail: Rail, last4: string, panHash?: string): Instrument | null {
    const cards = this.instruments.get(owner)?.cards ?? []
    const candidates = cards.filter(c => c.active && Boolean(c.face_ciphertext) && c.rail === rail && c.last4 === last4)
    if (candidates.length === 0) return null
    for (const c of candidates) {
      const storedHash = this.cardMeta?.get(`${owner}:${c.id}`)?.panHash
      if (storedHash) {
        if (panHash && storedHash === panHash) return c
        continue
      }
      return c
    }
    return null
  }
  unshieldCard(owner: string, cardId: string): boolean {
    const cards = this.instruments.get(owner)?.cards
    const idx = cards?.findIndex(c => c.id === cardId && c.active) ?? -1
    if (!cards || idx < 0) return false
    const c = cards[idx]
    cards[idx] = {
      ...c,
      label: c.rail === 'edahabia' ? 'البطاقة الذهبية · بريد الجزائر' : 'البطاقة البنكية · CIB SATIM',
      last4: c.rail === 'edahabia' ? '4821' : '9042',
      model: null,
      face_ciphertext: null,
      enrolled_at: null,
    }
    this.cardEmails.delete(`${owner}:${cardId}`)
    this.cardMeta.delete(`${owner}:${cardId}`)
    this.persistVault()
    return true
  }
  async cards(owner: string) { return this.instruments.get(owner)?.cards.slice() ?? [] }
  async card(owner: string, id: string) { return this.instruments.get(owner)?.cards.find(c => c.active && c.id === id) ?? null }
  async reserve(input: Reservation, now: number) {
    const card = this.instruments.get(input.owner_id)?.cards.find(c => c.active && c.id === input.card_id)
    if (!card || (input.purpose === 'checkout') !== Boolean(card.face_ciphertext)) return null
    const all = [...this.attempts.values()]
    const cap = process.env.SHIELD_BIOMETRIC_DEMO_TUNNEL === '1' ? 50 : MAX_ATTEMPTS
    if (all.filter(a => a.owner_id === input.owner_id && a.purpose === input.purpose && Date.parse(a.created_at) > now - RATE_WINDOW_MS).length >= cap) return null
    if (input.retry_of) {
      const p = this.attempts.get(input.retry_of)
      if (!p || p.owner_id !== input.owner_id || p.browser_session !== input.browser_session || p.card_id !== input.card_id ||
        p.product_id !== input.product_id || p.purpose !== 'checkout' || p.status !== 'retry' || p.retry_of || Date.parse(p.expires_at) <= now || all.some(a => a.retry_of === p.id)) return null
    }
    const row: Attempt = { ...input, id: randomUUID(), created_at: new Date(now).toISOString(), expires_at: new Date(now + CHALLENGE_MS).toISOString(),
      vendor_id: null, last_check_at: null, profile_enrolled_at: card.enrolled_at, status: 'reserved', version: 0, attempts_count: 0, otp_hmac_sha256: null, receipt: null,
      liveness_verified: false, biometric_distance: null, verified_at: null }
    this.attempts.set(row.id, row); return row
  }
  async read(actor: Actor, id: string) {
    const r = this.attempts.get(id)
    return r && r.owner_id === actor.owner && r.browser_session === actor.session ? r : null
  }
  async advance(old: Attempt, changes: Advance, now: number) {
    const current = this.attempts.get(old.id)
    const card = current && this.instruments.get(current.owner_id)?.cards.find(c => c.active && c.id === current.card_id)
    if (!current || current.version !== old.version || current.status !== old.status || Date.parse(current.expires_at) <= now ||
      !card || card.enrolled_at !== current.profile_enrolled_at) return null
    const claim = current.status === 'capture' && changes.status === 'checking'
    if (claim && current.last_check_at && Date.parse(current.last_check_at) + RESULT_COOLDOWN_MS > now) return null
    const row = { ...current, ...changes, version: current.version + 1,
      last_check_at: claim ? new Date(now).toISOString() : current.last_check_at }
    this.attempts.set(row.id, row)
    if (['verified', 'locked', 'unavailable'].includes(row.status)) this.inbox.delete(row.id)
    return row
  }
  async enroll(row: Attempt, model: string, encrypted: string, now: number) {
    const old = this.attempts.get(row.id)
    const cards = this.instruments.get(row.owner_id)?.cards
    const i = cards?.findIndex(c => c.id === row.card_id && c.active && !c.face_ciphertext) ?? -1
    if (!cards || i < 0 || !old || old.version !== row.version || old.status !== 'checking' || old.purpose !== 'enroll' ||
        Date.parse(old.expires_at) <= now) return false
    this.attempts.set(row.id, { ...old, status: 'enrolled', liveness_verified: true, version: old.version + 1 })
    cards[i] = { ...cards[i], model, face_ciphertext: encrypted, enrolled_at: new Date(now).toISOString() }
    this.persistVault()
    return true
  }
  async audit(owner: string) {
    return [...this.attempts.values()].filter(r => r.owner_id === owner && r.purpose === 'checkout').reverse().slice(0, 24).map(auditItem)
  }
}
