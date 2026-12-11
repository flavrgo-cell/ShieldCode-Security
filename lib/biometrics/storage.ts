import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { SupabaseClient } from '@supabase/supabase-js'
import { auditItem, type Actor, type Advance, type Attempt, type AuditItem, type Instrument, type Rail, type Reservation, type Store } from './flow'
import { BioError, CHALLENGE_MS, MAX_ATTEMPTS, RATE_WINDOW_MS, RESULT_COOLDOWN_MS, type Keys } from './policy'

const ATTEMPTS = 'checkout_biometric_otps'
const CARDS = 'shield_biometric_cards'
const PFE_CARDS = 'shield_pfe_biometric_cards'
const PFE_ATTEMPTS = 'shield_pfe_biometric_attempts'
const PFE_SHARED_OWNER = '00000000-0000-4000-8000-534849454c44'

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
  expiryHash?: string
}

export type CardLookupResult =
  | { status: 'matched'; card: Instrument }
  | { status: 'expiry_mismatch' }
  | { status: 'not_found' }

export interface ShowcaseStore extends Store {
  readonly backendKind: 'supabase' | 'local_file' | 'memory'
  getCardMeta(owner: string, cardId: string): Promise<CardMeta | undefined>
  getEmail(owner: string, cardId: string): Promise<string | undefined>
  setEmail(owner: string, cardId: string, email: string): Promise<void>
  updateCardProfile(owner: string, cardId: string, patch: { last4?: string; label?: string; meta?: CardMeta }): Promise<void>
  findShieldedCard(owner: string, rail: Rail, last4: string, panHash?: string, expiryHash?: string): Promise<CardLookupResult>
  unshieldCard(owner: string, cardId: string): Promise<boolean>
}

function hashesEqual(a: string | undefined, b: string | undefined): boolean {
  if (!a || !b || a.length !== b.length) return false
  return timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'))
}

function matchShieldedCandidate(
  candidates: Array<{ card: Instrument; meta?: CardMeta }>,
  panHash?: string,
  expiryHash?: string,
): CardLookupResult {
  if (candidates.length === 0) return { status: 'not_found' }
  let seenExpiryMismatch = false
  for (const { card, meta } of candidates) {
    if (meta?.panHash && !hashesEqual(meta.panHash, panHash)) continue
    if (meta?.expiryHash && !hashesEqual(meta.expiryHash, expiryHash)) {
      seenExpiryMismatch = true
      continue
    }
    return { status: 'matched', card }
  }
  return seenExpiryMismatch ? { status: 'expiry_mismatch' } : { status: 'not_found' }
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
const isSharedShowcaseEnv = () =>
  process.env.SHIELD_BIOMETRIC_DEMO_TUNNEL === '1' || process.env.SHIELD_BIOMETRIC_PFE_DEMO === '1'
const canPersistToDisk = () =>
  process.env.SHIELD_BIOMETRIC_DEMO_TUNNEL === '1' && !process.env.VERCEL

// State is isolated in-memory for unit tests & loopback dev, or persisted to disk in LAN demo mode.
export class DemoStore implements ShowcaseStore {
  readonly backendKind: 'local_file' | 'memory' = canPersistToDisk() ? 'local_file' : 'memory'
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

  initSharedVault(fallbackKeys: Keys): { ownerId: string; keys: Keys } {
    if (!isSharedShowcaseEnv()) return { ownerId: randomUUID(), keys: fallbackKeys }
    if (this.vaultOwnerId && this.persistedKeys) {
      return { ownerId: this.vaultOwnerId, keys: this.persistedKeys }
    }
    if (canPersistToDisk()) {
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
    }

    const ownerId = process.env.SHIELD_BIOMETRIC_PFE_DEMO === '1' ? PFE_SHARED_OWNER : randomUUID()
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
    if (!canPersistToDisk() || !this.vaultOwnerId || !this.persistedKeys) return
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
      for (const [k, v] of this.attempts) if (v.owner_id === id) this.attempts.delete(k)
      for (const [k, v] of this.inbox) if (v.owner === id) this.inbox.delete(k)
      for (const k of this.cardEmails.keys()) if (k.startsWith(`${id}:`)) this.cardEmails.delete(k)
      for (const k of this.cardMeta.keys()) if (k.startsWith(`${id}:`)) this.cardMeta.delete(k)
    }
    const ttlMs = isSharedShowcaseEnv() ? 12 * 60 * 60_000 : 30 * 60_000
    for (const [k, v] of this.instruments) if (v.seen + ttlMs < now) remove(k)
    for (const [k, v] of this.inbox) if (v.expiry <= now) this.inbox.delete(k)
    for (const [k, v] of this.attempts) if (Date.parse(v.created_at) + 60 * 60_000 <= now) this.attempts.delete(k)
    const current = this.instruments.get(owner)
    if (current) { current.seen = now; return }
    if (this.instruments.size >= 24) throw new BioError('ATTEMPTS_LIMIT', 429)
    const cards: Instrument[] = [{ id: randomUUID(), rail: 'edahabia', last4: '4821', label: 'البطاقة الذهبية · بريد الجزائر' },
      { id: randomUUID(), rail: 'cib', last4: '9042', label: 'البطاقة البنكية · CIB SATIM' }].map(c => ({ ...c, rail: c.rail as Instrument['rail'],
        owner_id: owner, active: true, model: null, face_ciphertext: null, enrolled_at: null, issuer_ref: 'local-demo-only' }))
    this.instruments.set(owner, { seen: now, cards })
  }
  async getCardMeta(owner: string, cardId: string) { return this.cardMeta?.get(`${owner}:${cardId}`) }
  async getEmail(owner: string, cardId: string) { return this.cardEmails?.get(`${owner}:${cardId}`) }
  async setEmail(owner: string, cardId: string, email: string) {
    this.cardEmails.set(`${owner}:${cardId}`, email)
    this.persistVault()
  }
  async updateCardProfile(owner: string, cardId: string, patch: { last4?: string; label?: string; meta?: CardMeta }) {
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
  async findShieldedCard(owner: string, rail: Rail, last4: string, panHash?: string, expiryHash?: string): Promise<CardLookupResult> {
    const cards = this.instruments.get(owner)?.cards ?? []
    const candidates = cards
      .filter(c => c.active && Boolean(c.face_ciphertext) && c.rail === rail && c.last4 === last4)
      .map(card => ({ card, meta: this.cardMeta?.get(`${owner}:${card.id}`) }))
    return matchShieldedCandidate(candidates, panHash, expiryHash)
  }
  async unshieldCard(owner: string, cardId: string): Promise<boolean> {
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
    const cap = isSharedShowcaseEnv() ? 50 : MAX_ATTEMPTS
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

type PfeCardRow = {
  id: string; owner_id: string; rail: Rail; last4: string; label: string; active: boolean;
  model: string | null; face_ciphertext: string | null; enrolled_at: string | null;
  pan_hash: string | null; expiry_hash: string | null; holder_name: string | null;
  phone_masked: string | null; operator: string | null; ccp_masked: string | null; owner_email: string | null;
}

function toInstrument(r: PfeCardRow): Instrument {
  return {
    id: r.id,
    owner_id: r.owner_id,
    rail: r.rail,
    last4: r.last4,
    label: r.label,
    issuer_ref: 'pfe-supabase-vault',
    active: r.active,
    model: r.model,
    face_ciphertext: r.face_ciphertext,
    enrolled_at: r.enrolled_at,
  }
}

function toCardMeta(r: PfeCardRow): CardMeta {
  return {
    ...(r.holder_name ? { holderName: r.holder_name } : {}),
    ...(r.phone_masked ? { phoneMasked: r.phone_masked } : {}),
    ...(r.operator ? { operator: r.operator } : {}),
    ...(r.ccp_masked ? { ccpMasked: r.ccp_masked } : {}),
    ...(r.pan_hash ? { panHash: r.pan_hash } : {}),
    ...(r.expiry_hash ? { expiryHash: r.expiry_hash } : {}),
  }
}

/**
 * Persistent cross-lambda Vercel store backed by Supabase (`scripts/007_biometric_pfe_vault.sql`).
 * Shares the enrolled biometric cards safely across browser refreshes and serverless cold starts.
 */
export class SupabasePfeVaultStore implements ShowcaseStore {
  readonly backendKind = 'supabase' as const
  private rowsCache = new Map<string, PfeCardRow[]>()

  constructor(private readonly db: SupabaseClient) {}

  private check(error: unknown) {
    if (error) throw new BioError('VAULT_UNAVAILABLE', 503)
  }

  private async loadRows(owner: string): Promise<PfeCardRow[]> {
    const { data, error } = await this.db
      .from(PFE_CARDS)
      .select('*')
      .eq('owner_id', owner)
      .eq('active', true)
      .order('rail', { ascending: false })
    this.check(error)
    let rows = (data ?? []) as PfeCardRow[]
    if (rows.length === 0) {
      await this.db.from(PFE_CARDS).upsert([
        { id: randomUUID(), owner_id: owner, rail: 'edahabia', last4: '4821', label: 'البطاقة الذهبية · بريد الجزائر' },
        { id: randomUUID(), owner_id: owner, rail: 'cib', last4: '9042', label: 'البطاقة البنكية · CIB SATIM' },
      ], { onConflict: 'owner_id,rail', ignoreDuplicates: true })
      const retry = await this.db.from(PFE_CARDS).select('*').eq('owner_id', owner).eq('active', true).order('rail', { ascending: false })
      this.check(retry.error)
      rows = (retry.data ?? []) as PfeCardRow[]
    }
    this.rowsCache.set(owner, rows)
    return rows
  }

  async cards(owner: string): Promise<Instrument[]> {
    return (await this.loadRows(owner)).map(toInstrument)
  }

  async card(owner: string, id: string): Promise<Instrument | null> {
    const { data, error } = await this.db
      .from(PFE_CARDS)
      .select('*')
      .eq('id', id)
      .eq('owner_id', owner)
      .eq('active', true)
      .maybeSingle()
    this.check(error)
    return data ? toInstrument(data as PfeCardRow) : null
  }

  async getCardMeta(owner: string, cardId: string): Promise<CardMeta | undefined> {
    const cached = this.rowsCache.get(owner)?.find(r => r.id === cardId)
    if (cached) return toCardMeta(cached)
    const { data, error } = await this.db.from(PFE_CARDS).select('*').eq('id', cardId).eq('owner_id', owner).maybeSingle()
    this.check(error)
    return data ? toCardMeta(data as PfeCardRow) : undefined
  }

  async getEmail(owner: string, cardId: string): Promise<string | undefined> {
    const cached = this.rowsCache.get(owner)?.find(r => r.id === cardId)
    if (cached?.owner_email) return cached.owner_email
    const { data, error } = await this.db.from(PFE_CARDS).select('owner_email').eq('id', cardId).eq('owner_id', owner).maybeSingle()
    this.check(error)
    return (data as { owner_email?: string | null } | null)?.owner_email ?? undefined
  }

  async setEmail(owner: string, cardId: string, email: string): Promise<void> {
    const { error } = await this.db
      .from(PFE_CARDS)
      .update({ owner_email: email, updated_at: new Date().toISOString() })
      .eq('id', cardId)
      .eq('owner_id', owner)
    this.check(error)
    this.rowsCache.delete(owner)
  }

  async updateCardProfile(owner: string, cardId: string, patch: { last4?: string; label?: string; meta?: CardMeta }): Promise<void> {
    const { error } = await this.db
      .from(PFE_CARDS)
      .update({
        ...(patch.last4 && /^[0-9]{4}$/.test(patch.last4) ? { last4: patch.last4 } : {}),
        ...(patch.label ? { label: patch.label } : {}),
        ...(patch.meta?.holderName ? { holder_name: patch.meta.holderName } : {}),
        ...(patch.meta?.phoneMasked ? { phone_masked: patch.meta.phoneMasked } : {}),
        ...(patch.meta?.operator ? { operator: patch.meta.operator } : {}),
        ...(patch.meta?.ccpMasked ? { ccp_masked: patch.meta.ccpMasked } : {}),
        ...(patch.meta?.panHash ? { pan_hash: patch.meta.panHash } : {}),
        ...(patch.meta?.expiryHash ? { expiry_hash: patch.meta.expiryHash } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', cardId)
      .eq('owner_id', owner)
    this.check(error)
    this.rowsCache.delete(owner)
  }

  async findShieldedCard(owner: string, rail: Rail, last4: string, panHash?: string, expiryHash?: string): Promise<CardLookupResult> {
    const rows = await this.loadRows(owner)
    const candidates = rows
      .filter(r => r.active && Boolean(r.face_ciphertext) && r.rail === rail && r.last4 === last4)
      .map(r => ({ card: toInstrument(r), meta: toCardMeta(r) }))
    return matchShieldedCandidate(candidates, panHash, expiryHash)
  }

  async unshieldCard(owner: string, cardId: string): Promise<boolean> {
    const target = await this.card(owner, cardId)
    if (!target) return false
    const { error } = await this.db
      .from(PFE_CARDS)
      .update({
        label: target.rail === 'edahabia' ? 'البطاقة الذهبية · بريد الجزائر' : 'البطاقة البنكية · CIB SATIM',
        last4: target.rail === 'edahabia' ? '4821' : '9042',
        model: null,
        face_ciphertext: null,
        enrolled_at: null,
        pan_hash: null,
        expiry_hash: null,
        holder_name: null,
        phone_masked: null,
        operator: null,
        ccp_masked: null,
        owner_email: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', cardId)
      .eq('owner_id', owner)
    this.check(error)
    this.rowsCache.delete(owner)
    return true
  }

  async reserve(input: Reservation, now: number): Promise<Attempt | null> {
    const card = await this.card(input.owner_id, input.card_id)
    if (!card || (input.purpose === 'checkout') !== Boolean(card.face_ciphertext)) return null
    const windowIso = new Date(now - RATE_WINDOW_MS).toISOString()
    const { count, error: countErr } = await this.db
      .from(PFE_ATTEMPTS)
      .select('id', { count: 'exact', head: true })
      .eq('owner_id', input.owner_id)
      .eq('purpose', input.purpose)
      .gt('created_at', windowIso)
    this.check(countErr)
    if ((count ?? 0) >= 50) return null

    if (input.retry_of) {
      const { data: prev, error: prevErr } = await this.db
        .from(PFE_ATTEMPTS)
        .select('*')
        .eq('id', input.retry_of)
        .eq('owner_id', input.owner_id)
        .eq('browser_session', input.browser_session)
        .eq('card_id', input.card_id)
        .eq('purpose', 'checkout')
        .eq('status', 'retry')
        .is('retry_of', null)
        .gt('expires_at', new Date(now).toISOString())
        .maybeSingle()
      this.check(prevErr)
      if (!prev) return null
    }

    const row: Attempt = {
      ...input,
      id: randomUUID(),
      created_at: new Date(now).toISOString(),
      expires_at: new Date(now + CHALLENGE_MS).toISOString(),
      vendor_id: null,
      last_check_at: null,
      profile_enrolled_at: card.enrolled_at,
      status: 'reserved',
      version: 0,
      attempts_count: 0,
      otp_hmac_sha256: null,
      receipt: null,
      liveness_verified: false,
      biometric_distance: null,
      verified_at: null,
    }
    const { error: insErr } = await this.db.from(PFE_ATTEMPTS).insert(row)
    if (insErr && (insErr as { code?: string }).code === '23505') return null
    this.check(insErr)
    return row
  }

  async read(actor: Actor, id: string): Promise<Attempt | null> {
    const { data, error } = await this.db
      .from(PFE_ATTEMPTS)
      .select('*')
      .eq('id', id)
      .eq('owner_id', actor.owner)
      .eq('browser_session', actor.session)
      .maybeSingle()
    this.check(error)
    return (data as Attempt | null) ?? null
  }

  async advance(old: Attempt, changes: Advance, now: number): Promise<Attempt | null> {
    const claim = old.status === 'capture' && changes.status === 'checking'
    if (claim && old.last_check_at && Date.parse(old.last_check_at) + RESULT_COOLDOWN_MS > now) return null
    const card = await this.card(old.owner_id, old.card_id)
    if (!card || card.enrolled_at !== old.profile_enrolled_at) return null

    const patch: Record<string, unknown> = {
      ...changes,
      version: old.version + 1,
      ...(claim ? { last_check_at: new Date(now).toISOString() } : {}),
    }
    const { data, error } = await this.db
      .from(PFE_ATTEMPTS)
      .update(patch)
      .eq('id', old.id)
      .eq('version', old.version)
      .eq('status', old.status)
      .gt('expires_at', new Date(now).toISOString())
      .select('*')
      .maybeSingle()
    this.check(error)
    return (data as Attempt | null) ?? null
  }

  async enroll(row: Attempt, model: string, encrypted: string, now: number): Promise<boolean> {
    const nowIso = new Date(now).toISOString()
    const { data: attData, error: attErr } = await this.db
      .from(PFE_ATTEMPTS)
      .update({ status: 'enrolled', liveness_verified: true, version: row.version + 1 })
      .eq('id', row.id)
      .eq('version', row.version)
      .eq('status', 'checking')
      .eq('purpose', 'enroll')
      .gt('expires_at', nowIso)
      .select('id')
      .maybeSingle()
    this.check(attErr)
    if (!attData) return false

    const { data: cardData, error: cardErr } = await this.db
      .from(PFE_CARDS)
      .update({ model, face_ciphertext: encrypted, enrolled_at: nowIso, updated_at: nowIso })
      .eq('id', row.card_id)
      .eq('owner_id', row.owner_id)
      .eq('active', true)
      .is('face_ciphertext', null)
      .select('id')
      .maybeSingle()
    this.check(cardErr)
    this.rowsCache.delete(row.owner_id)
    return Boolean(cardData)
  }

  async audit(owner: string): Promise<AuditItem[]> {
    const { data, error } = await this.db
      .from(PFE_ATTEMPTS)
      .select('id,status,card_id,product_id,amount_dzd,liveness_verified,attempts_count,created_at,expires_at')
      .eq('owner_id', owner)
      .eq('purpose', 'checkout')
      .order('created_at', { ascending: false })
      .limit(24)
    this.check(error)
    return (data ?? []) as AuditItem[]
  }
}
