import { createHmac, randomBytes, randomUUID } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { getServerSupabase, normalizeSupabaseProjectUrl } from '@/lib/supabase/api'
import { createClient } from '@/lib/supabase/server'
import { BiometricFlow, identifier, safeCard, type Actor, type Postman, type Store } from './flow'
import { BioError, MODEL, UUID, type Keys } from './policy'
import { BrokerCapture, demoCapture, EMAIL, getMailer, httpsUrl, limitedJson } from './provider'
import { DemoStore, SupabaseBiometricStore, SupabasePfeVaultStore, type ShowcaseStore } from './storage'
import { isInteractiveBiometricsAllowed, isLocalBiometricDemo } from './demo-mode'
import { getEmailGatewayStatus, sendStampedEmail } from '../stamped-email'
import { getStoreProduct, STORE_MERCHANT } from '../store-products'

function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!local || !domain) return email
  return `${local.slice(0, 2)}•••@${domain}`
}

function deriveDeterministicKeys(): Keys {
  const seed =
    process.env.VAULT_MASTER_KEY_HEX?.trim() ||
    process.env.SHIELD_BIO_VAULT_KEY_HEX?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    'shieldcode-dz-pfe-vercel-biometric-v1'
  const derive = (purpose: string) =>
    createHmac('sha256', seed).update(`shieldcode:biometric:${purpose}`).digest()
  return {
    challenge: derive('challenge'),
    otp: derive('otp'),
    vault: derive('vault'),
  }
}

const COOKIE = 'shieldcode_bio_local'
const NO_STORE = { 'Cache-Control': 'private, no-store, max-age=0', 'Referrer-Policy': 'no-referrer' }
const demoGlobal = globalThis as typeof globalThis & {
  __shieldBioDemoV1?: { store: DemoStore; keys: Keys }
  __shieldPfeTableOk?: { ok: boolean; checkedAt: number }
}
type Context = {
  actor: Actor
  flow: BiometricFlow
  store: Store
  showcase: ShowcaseStore | null
  demoMem: DemoStore | null
  setDemoCookie: boolean
}
type Operation = 'cards' | 'unshield' | 'audit' | 'challenge' | 'checkout' | 'verify' | 'enroll' | 'confirm' | 'inbox'

async function resolveShowcaseStore(bag: { store: DemoStore; keys: Keys }, sessionId: string) {
  const isPfeVercel = process.env.SHIELD_BIOMETRIC_PFE_DEMO === '1'
  const isLanTunnel = process.env.SHIELD_BIOMETRIC_DEMO_TUNNEL === '1'

  if (isPfeVercel) {
    const derivedKeys = deriveDeterministicKeys()
    const cached = demoGlobal.__shieldPfeTableOk
    const freshCheck = cached && Date.now() - cached.checkedAt < 60_000
    const admin = freshCheck && !cached.ok ? null : getServerSupabase()
    if (admin) {
      let tableReady = freshCheck ? cached.ok : false
      if (!freshCheck) {
        const probe = await admin.from('shield_pfe_biometric_cards').select('id').limit(1)
        tableReady = !probe.error
        demoGlobal.__shieldPfeTableOk = { ok: tableReady, checkedAt: Date.now() }
      }
      if (tableReady) {
        return {
          ownerId: '00000000-0000-4000-8000-534849454c44',
          keys: derivedKeys,
          showcase: new SupabasePfeVaultStore(admin) as ShowcaseStore,
          demoMem: bag.store,
        }
      }
    }
    const vault = bag.store.initSharedVault(derivedKeys)
    return { ownerId: vault.ownerId, keys: vault.keys, showcase: bag.store as ShowcaseStore, demoMem: bag.store }
  }

  if (isLanTunnel) {
    const vault = bag.store.initSharedVault(bag.keys)
    bag.keys = vault.keys
    return { ownerId: vault.ownerId, keys: vault.keys, showcase: bag.store as ShowcaseStore, demoMem: bag.store }
  }

  bag.store.touch(sessionId)
  return { ownerId: sessionId, keys: bag.keys, showcase: bag.store as ShowcaseStore, demoMem: bag.store }
}

async function demoContext(req: NextRequest): Promise<Context> {
  const old = req.cookies.get(COOKIE)?.value
  const validCookie = Boolean(old && UUID.test(old))
  const sessionId = validCookie ? old! : randomUUID()
  const bag = (demoGlobal.__shieldBioDemoV1 ??= {
    store: new DemoStore(),
    keys: { challenge: randomBytes(32), otp: randomBytes(32), vault: randomBytes(32) },
  })
  if (Object.getPrototypeOf(bag.store) !== DemoStore.prototype) Object.setPrototypeOf(bag.store, DemoStore.prototype)
  if (!bag.store.cardEmails) (bag.store as { cardEmails: Map<string, string> }).cardEmails = new Map()
  if (!bag.store.cardMeta) (bag.store as { cardMeta: Map<string, unknown> }).cardMeta = new Map()

  const { ownerId, keys, showcase, demoMem } = await resolveShowcaseStore(bag, sessionId)
  const actor = { owner: ownerId, session: sessionId, email: '' }
  const isDeployedProd = Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production')

  const postman: Postman = {
    async otp(a, row, card, stamp, code) {
      const targetEmail = await showcase.getEmail(a.owner, card.id)
      let provider: string = isDeployedProd ? 'not_configured' : 'local_inbox'
      let deliveryError: string | undefined
      const emailMasked = targetEmail ? maskEmail(targetEmail) : undefined

      if (targetEmail && EMAIL.test(targetEmail)) {
        const gw = getEmailGatewayStatus()
        if (!gw.configured) {
          provider = 'not_configured'
        } else {
          try {
            const prodName = getStoreProduct(row.product_id)?.nameAr ?? 'طلب متجر إلكتروني'
            const sent = await sendStampedEmail({
              to: targetEmail,
              antiPhishingCode: stamp,
              locale: 'ar',
              subject: `رمز تأكيد الدفع (${code}) — ${STORE_MERCHANT}`,
              heading: `رمز التحقق لتأكيد عملية الشراء من ${STORE_MERCHANT}`,
              bodyLines: [
                `المنتج: ${prodName} — المبلغ: ${row.amount_dzd ?? 0} د.ج`,
                `البطاقة: ${card.label} (•••• ${card.last4}) — اجتازت فحص الوجه الحي بنجاح.`,
                `رمز التأكيد السري (صالح لـ 5 دقائق): ${code}`,
                'أدخل الرمز في صفحة الشراء التي فتحتها بنفسك فقط ولا تشاركه مع أي متصل هاتفياً.',
              ],
            })
            if (sent.ok) {
              provider = sent.provider
            } else {
              provider = 'delivery_failed'
              deliveryError = sent.messageAr
            }
          } catch {
            provider = 'delivery_failed'
            deliveryError = 'تعذر الاتصال بخادم البريد. تأكد من إعدادات Resend أو Gmail في /vault.'
          }
        }
      }

      demoMem.inbox.set(row.id, {
        code: provider === 'local_inbox' ? code : '',
        owner: a.owner,
        session: a.session,
        expiry: Date.parse(row.expires_at),
        emailMasked,
        provider,
        previewUrl: null,
        deliveryError,
      })
      return true
    },
    async alert(a, row, card, stamp) {
      const targetEmail = await showcase.getEmail(a.owner, card.id)
      if (targetEmail && EMAIL.test(targetEmail) && getEmailGatewayStatus().configured) {
        try {
          const prodName = getStoreProduct(row.product_id)?.nameAr ?? 'طلب متجر إلكتروني'
          await sendStampedEmail({
            to: targetEmail,
            antiPhishingCode: stamp,
            locale: 'ar',
            subject: `تنبيه أمني: إحباط محاولة دفع غير مطابقة على بطاقتك •••• ${card.last4}`,
            heading: 'تم إيقاف محاولة استخدام بطاقتك تلقائياً',
            bodyLines: [
              `رصد درع ShieldCode محاولة شراء (${prodName} بقيمة ${row.amount_dzd ?? 0} د.ج) على بطاقتك •••• ${card.last4}.`,
              'فشل التحقق البيومتري من الوجه الحي، لذلك لم يُصدر أو يُرسل أي رمز OTP وتم رفض المعاملة فوراً.',
            ],
          })
        } catch {
          // Alert delivery failure never changes rejection verdict
        }
      }
    },
  }

  return {
    actor,
    showcase,
    demoMem,
    store: showcase,
    setDemoCookie: !validCookie,
    flow: new BiometricFlow({
      capture: demoCapture,
      store: showcase,
      demo: true,
      postman,
      keys,
      limits: { match: 0.48, retry: 0.56 },
      now: Date.now,
    }),
  }
}

function envKey(name: string): Buffer {
  const value = process.env[name]?.trim() ?? ''
  if (!/^[\da-f]{64}$/i.test(value) || /^([\da-f])\1+$/i.test(value)) throw new BioError('BIOMETRICS_NOT_CONFIGURED', 503)
  return Buffer.from(value, 'hex')
}
function threshold(name: string): number {
  const s = process.env[name]?.trim() ?? ''
  if (!/^\d{1,2}(?:\.\d{1,8})?$/.test(s)) throw new BioError('BIOMETRICS_NOT_CONFIGURED', 503)
  return Number(s)
}

async function liveContext(): Promise<Context> {
  if (process.env.SHIELD_BIOMETRIC_LIVE !== '1') throw new BioError('BIOMETRICS_NOT_CONFIGURED', 503)
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? ''
  if (!service || /placeholder|your-supabase/i.test(service)) throw new BioError('VAULT_UNAVAILABLE', 503)
  httpsUrl(normalizeSupabaseProjectUrl(process.env.NEXT_PUBLIC_SUPABASE_URL), true)
  const admin = getServerSupabase()
  if (!admin) throw new BioError('VAULT_UNAVAILABLE', 503)
  const webAuth = await createClient()
  // Read only the access token from the cookie session. Never trust its user object.
  const { data: sessionData } = await webAuth.auth.getSession()
  const token = sessionData.session?.access_token
  if (!token || token.length > 12_288) throw new BioError('SIGN_IN_REQUIRED', 401)
  const { data: { user }, error } = await webAuth.auth.getUser(token)
  if (error || !user?.email_confirmed_at || !user.email || !EMAIL.test(user.email) || !UUID.test(user.id)) {
    throw new BioError('SIGN_IN_REQUIRED', 401)
  }
  let claims: { session_id?: unknown; sub?: unknown }
  try { claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')) }
  catch { throw new BioError('SIGN_IN_REQUIRED', 401) }
  if (!claims || claims.sub !== user.id || typeof claims.session_id !== 'string' || !UUID.test(claims.session_id)) {
    throw new BioError('SIGN_IN_REQUIRED', 401)
  }
  const keys = { challenge: envKey('SHIELD_BIO_CHALLENGE_KEY_HEX'), otp: envKey('SHIELD_BIO_OTP_KEY_HEX'), vault: envKey('SHIELD_BIO_VAULT_KEY_HEX') }
  if (keys.challenge.equals(keys.otp) || keys.challenge.equals(keys.vault) || keys.otp.equals(keys.vault)) throw new BioError('BIOMETRICS_NOT_CONFIGURED', 503)
  const api = httpsUrl(process.env.SHIELD_BIO_VERIFIER_URL)
  const captureOrigin = httpsUrl(process.env.SHIELD_BIO_CAPTURE_ORIGIN, true).origin
  const verifierKey = process.env.SHIELD_BIO_VERIFIER_KEY?.trim() ?? ''
  const model = process.env.SHIELD_BIO_VERIFIER_MODEL?.trim() ?? ''
  if (!/^[A-Za-z0-9._~+\/-]{24,500}={0,2}$/.test(verifierKey) || !MODEL.test(model) || model.startsWith('face-api-demo')) throw new BioError('BIOMETRICS_NOT_CONFIGURED', 503)
  const limits = { match: threshold('SHIELD_BIO_MATCH_DISTANCE'), retry: threshold('SHIELD_BIO_RETRY_DISTANCE') }
  if (!(limits.match > 0 && limits.match < limits.retry && limits.retry < 16)) throw new BioError('BIOMETRICS_NOT_CONFIGURED', 503)
  const capture = new BrokerCapture(api, verifierKey, captureOrigin, model)
  const store = new SupabaseBiometricStore(admin)
  return { actor: { owner: user.id, session: claims.session_id, email: user.email }, store, setDemoCookie: false, showcase: null, demoMem: null,
    flow: new BiometricFlow({ keys, limits, store, capture, postman: getMailer(), demo: false, now: Date.now }) }
}

function requestProto(request: NextRequest): string {
  const fwd = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase()
  if (fwd === 'https' || fwd === 'http') return `${fwd}:`
  return request.nextUrl.protocol || 'http:'
}
function effectiveDemoHost(request: NextRequest): string {
  if (process.env.SHIELD_BIOMETRIC_DEMO_TUNNEL === '1' || process.env.SHIELD_BIOMETRIC_PFE_DEMO === '1') {
    const fwdHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
    if (fwdHost) return fwdHost
  }
  return request.headers.get('host') || request.nextUrl.host
}
function guardOrigin(request: NextRequest, showcase: boolean) {
  const hostHeader = effectiveDemoHost(request)
  const proto = requestProto(request)
  const expected = showcase
    ? `${proto}//${hostHeader}`
    : httpsUrl(process.env.SHIELD_BIO_APP_ORIGIN, true).origin
  const supplied = request.headers.get('origin')
  if ((!showcase && request.nextUrl.origin !== expected) || ['cross-site', 'same-site'].includes(request.headers.get('sec-fetch-site') ?? '') ||
    supplied && supplied !== expected || (request.method !== 'GET' && supplied !== expected)) {
    throw new BioError('INVALID_ORIGIN', 403)
  }
}
function errorResponse(e: unknown) {
  const failure = e instanceof BioError ? e : new BioError('BIOMETRICS_UNAVAILABLE', 503)
  return NextResponse.json({ error: failure.code }, { status: failure.status,
    headers: failure.status === 429 ? { ...NO_STORE, 'Retry-After': '600' } : NO_STORE })
}
function requireKeys(input: Record<string, unknown>, allowed: string[]) {
  if (Object.keys(input).some(k => !allowed.includes(k))) throw new BioError('INVALID_INPUT')
}

export async function biometricRequest(req: NextRequest, op: Operation) {
  try {
    const resolvedHost = effectiveDemoHost(req)
    const strictLocal = isLocalBiometricDemo(req.nextUrl.host) && isLocalBiometricDemo(resolvedHost)
    const showcase = strictLocal || isInteractiveBiometricsAllowed(resolvedHost)
    if (op === 'inbox' && !showcase) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404, headers: NO_STORE })
    guardOrigin(req, showcase)
    const ctx = showcase ? await demoContext(req) : await liveContext()
    const { actor, store, flow } = ctx
    let answer: object
    if (op === 'cards') {
      const list = await store.cards(actor.owner)
      const enriched = await Promise.all(list.map(async (c) => {
        const base = safeCard(c)
        if (!ctx.showcase) return base
        const [savedEmail, meta] = await Promise.all([
          ctx.showcase.getEmail(actor.owner, c.id),
          ctx.showcase.getCardMeta(actor.owner, c.id),
        ])
        return {
          ...base,
          ...(savedEmail ? { emailMasked: maskEmail(savedEmail) } : {}),
          ...(meta?.holderName ? { holderName: meta.holderName } : {}),
          ...(meta?.phoneMasked ? { phoneMasked: meta.phoneMasked } : {}),
          ...(meta?.operator ? { operator: meta.operator } : {}),
          ...(meta?.ccpMasked ? { ccpMasked: meta.ccpMasked } : {}),
        }
      }))
      answer = {
        demo: showcase,
        ...(ctx.showcase ? { persistentBackend: ctx.showcase.backendKind } : {}),
        cards: enriched,
      }
    } else if (op === 'audit') {
      answer = { demo: showcase, history: await store.audit(actor.owner) }
    } else if (op === 'inbox') {
      const id = identifier(req.nextUrl.searchParams.get('id'))
      const row = await store.read(actor, id)
      const letter = ctx.demoMem?.inbox.get(id)
      const isDeployedProd = Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production')
      if (row?.status !== 'otp_sent') {
        throw new BioError('NOT_FOUND', 404)
      }
      if (letter && letter.owner === actor.owner && letter.session === actor.session && letter.expiry > Date.now()) {
        answer = {
          demo: true,
          ...(!isDeployedProd && letter.provider === 'local_inbox' && letter.code ? { code: letter.code } : {}),
          ...(letter.emailMasked ? { emailMasked: letter.emailMasked } : {}),
          ...(letter.provider ? { provider: letter.provider } : {}),
          ...(letter.deliveryError ? { deliveryError: letter.deliveryError } : {}),
        }
      } else if (!strictLocal || process.env.SHIELD_BIOMETRIC_PFE_DEMO === '1') {
        // Cross-lambda Vercel lookup when OTP metadata isn't in this worker's memory: never exposes code
        const savedEmail = ctx.showcase ? await ctx.showcase.getEmail(actor.owner, row.card_id) : undefined
        const gw = getEmailGatewayStatus()
        answer = {
          demo: true,
          ...(savedEmail ? { emailMasked: maskEmail(savedEmail) } : {}),
          provider: savedEmail && gw.configured ? gw.provider : 'not_configured',
        }
      } else {
        throw new BioError('NOT_FOUND', 404)
      }
    } else {
      if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') throw new BioError('INVALID_INPUT', 415)
      const parsed = await limitedJson(req, showcase ? 16_384 : 4096)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new BioError('INVALID_INPUT')
      const body = parsed as Record<string, unknown>
      if (op === 'unshield') {
        if (!showcase || !ctx.showcase) throw new BioError('NOT_FOUND', 404)
        requireKeys(body, ['cardId'])
        const cardId = identifier(body.cardId)
        if (!await ctx.showcase.unshieldCard(actor.owner, cardId)) throw new BioError('CARD_NOT_AVAILABLE', 404)
        answer = { ok: true, id: cardId }
      } else if (op === 'challenge') {
        requireKeys(body, ['cardId', 'consent'])
        answer = await flow.start(actor, { purpose: 'enroll', cardId: body.cardId, consent: body.consent })
      } else if (op === 'checkout') {
        if (!('cardId' in body) && ('last4' in body || 'rail' in body)) {
          requireKeys(body, ['productId', 'rail', 'last4', 'panHash', 'expiryHash', 'retryOf'])
          const rail = body.rail === 'edahabia' || body.rail === 'cib' ? body.rail : null
          const last4 = typeof body.last4 === 'string' && /^[0-9]{4}$/.test(body.last4.trim()) ? body.last4.trim() : null
          const panHash = typeof body.panHash === 'string' && /^[a-f0-9]{64}$/i.test(body.panHash.trim())
            ? body.panHash.trim().toLowerCase()
            : undefined
          const expiryHash = typeof body.expiryHash === 'string' && /^[a-f0-9]{64}$/i.test(body.expiryHash.trim())
            ? body.expiryHash.trim().toLowerCase()
            : undefined
          if (!rail || !last4) throw new BioError('INVALID_INPUT')
          if (ctx.showcase) {
            const lookup = await ctx.showcase.findShieldedCard(actor.owner, rail, last4, panHash, expiryHash)
            if (lookup.status === 'expiry_mismatch') throw new BioError('CARD_DETAILS_MISMATCH', 400)
            if (lookup.status !== 'matched') throw new BioError('ENROLLMENT_REQUIRED', 412)
            answer = await flow.start(actor, { purpose: 'checkout', cardId: lookup.card.id, productId: body.productId, retryOf: body.retryOf })
          } else {
            const matched = (await store.cards(actor.owner)).find(c => c.active && Boolean(c.enrolled_at) && c.rail === rail && c.last4 === last4) ?? null
            if (!matched) throw new BioError('ENROLLMENT_REQUIRED', 412)
            answer = await flow.start(actor, { purpose: 'checkout', cardId: matched.id, productId: body.productId, retryOf: body.retryOf })
          }
        } else {
          requireKeys(body, ['cardId', 'productId', 'retryOf'])
          answer = await flow.start(actor, { purpose: 'checkout', cardId: body.cardId, productId: body.productId, retryOf: body.retryOf })
        }
      } else if (op === 'confirm') {
        requireKeys(body, ['id', 'otp'])
        answer = await flow.confirm(actor, { id: body.id, otp: body.otp })
      } else {
        requireKeys(body, [
          'token',
          ...(op === 'enroll'
            ? ['seal', ...(showcase ? ['email', 'holderName', 'last4', 'phoneMasked', 'operator', 'ccpMasked', 'panHash', 'expiryHash'] : [])]
            : []),
          ...(showcase ? ['frames'] : []),
        ])
        try {
          answer = await flow.complete(actor, { purpose: op === 'enroll' ? 'enroll' : 'checkout', token: body.token, seal: body.seal, frames: body.frames })
          if (showcase && op === 'enroll' && ctx.showcase && 'state' in answer && answer.state === 'enrolled' && 'id' in answer && typeof answer.id === 'string') {
            const row = await store.read(actor, answer.id)
            if (row) {
              if (typeof body.email === 'string') {
                const cleaned = body.email.trim().toLowerCase()
                if (cleaned && EMAIL.test(cleaned)) await ctx.showcase.setEmail(actor.owner, row.card_id, cleaned)
              }
              const holderName = typeof body.holderName === 'string' ? body.holderName.trim().slice(0, 64) : undefined
              const last4 = typeof body.last4 === 'string' && /^[0-9]{4}$/.test(body.last4.trim()) ? body.last4.trim() : undefined
              const phoneMasked = typeof body.phoneMasked === 'string' ? body.phoneMasked.trim().slice(0, 32) : undefined
              const operator = typeof body.operator === 'string' ? body.operator.trim().slice(0, 32) : undefined
              const ccpMasked = typeof body.ccpMasked === 'string' ? body.ccpMasked.trim().slice(0, 32) : undefined
              const panHash = typeof body.panHash === 'string' && /^[a-f0-9]{64}$/i.test(body.panHash.trim())
                ? body.panHash.trim().toLowerCase()
                : undefined
              const expiryHash = typeof body.expiryHash === 'string' && /^[a-f0-9]{64}$/i.test(body.expiryHash.trim())
                ? body.expiryHash.trim().toLowerCase()
                : undefined
              const cardObj = await store.card(actor.owner, row.card_id)
              const railPrefix = cardObj?.rail === 'cib' ? 'بطاقة CIB' : 'البطاقة الذهبية'
              await ctx.showcase.updateCardProfile(actor.owner, row.card_id, {
                last4,
                label: holderName ? `${railPrefix} · ${holderName}` : undefined,
                meta: { holderName, phoneMasked, operator, ccpMasked, panHash, expiryHash },
              })
            }
          }
        } finally {
          if (Array.isArray(body.frames)) for (const f of body.frames) if (Array.isArray(f)) f.fill(0)
        }
      }
    }
    const response = NextResponse.json(answer, { status: 'state' in answer && answer.state === 'pending' ? 202 : 200, headers: NO_STORE })
    const longSession = process.env.SHIELD_BIOMETRIC_DEMO_TUNNEL === '1' || process.env.SHIELD_BIOMETRIC_PFE_DEMO === '1'
    if (ctx.setDemoCookie || (showcase && longSession)) {
      response.cookies.set(COOKIE, ctx.actor.session, {
        httpOnly: true,
        sameSite: 'strict',
        path: '/',
        maxAge: longSession ? 43_200 : 1800,
        secure: requestProto(req) === 'https:',
      })
    }
    return response
  } catch (e) { return errorResponse(e) }
}
