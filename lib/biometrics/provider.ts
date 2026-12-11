import { getStoreProduct, STORE_MERCHANT } from '../store-products'
import type { Actor, Attempt, Capture, Instrument, Postman, Proof } from './flow'
import { BioError, MODEL } from './policy'

export async function limitedJson(message: Request | Response, maximumBytes: number): Promise<unknown> {
  const length = message.headers.get('content-length')
  if ((length && (!/^\d+$/.test(length) || Number(length) > maximumBytes)) || !message.body) throw new BioError('INVALID_INPUT', 413)
  const reader = message.body.getReader()
  const chunks: Uint8Array[] = []
  let lengthRead = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      lengthRead += value.length
      if (lengthRead > maximumBytes) { await reader.cancel(); throw new BioError('INVALID_INPUT', 413) }
      chunks.push(value)
    }
    const bytes = Buffer.concat(chunks, lengthRead)
    try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) }
    finally { bytes.fill(0) }
  } catch (e) {
    if (e instanceof BioError) throw e
    throw new BioError('INVALID_INPUT')
  } finally { for (const chunk of chunks) chunk.fill(0); reader.releaseLock() }
}

const SESSION = /^[A-Za-z0-9._-]{8,128}$/
export const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}$/
export function httpsUrl(raw: string | undefined, originOnly = false): URL {
  try {
    const u = new URL(raw ?? '')
    if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash ||
      (originOnly && u.pathname !== '/')) throw new Error('address')
    return u
  } catch { throw new BioError('BIOMETRICS_NOT_CONFIGURED', 503) }
}

export class BrokerCapture implements Capture {
  constructor(private readonly service: URL, private readonly key: string, private readonly allowedOrigin: string,
    private readonly model: string) {}
  private async request(path: string, body?: object): Promise<Record<string, unknown>> {
    try {
      const url = new URL(this.service.href.replace(/\/$/, '') + path)
      const res = await fetch(url, { method: body ? 'POST' : 'GET', redirect: 'error', cache: 'no-store',
        signal: AbortSignal.timeout(6000), headers: { authorization: `Bearer ${this.key}`, 'content-type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {}) })
      if (!res.ok) throw new Error('provider status')
      const data = await limitedJson(res, 24 * 1024)
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('provider schema')
      return data as Record<string, unknown>
    } catch { throw new BioError('VERIFIER_UNAVAILABLE', 503) }
  }
  async begin(row: Attempt, card: Instrument) {
    const data = await this.request('/v1/sessions', {
      nonce: row.nonce, actions: row.actions, purpose: row.purpose, expiresAt: row.expires_at,
      ...(row.purpose === 'enroll' ? { issuerSubjectRef: card.issuer_ref } : {}),
    })
    if (typeof data.id !== 'string' || !SESSION.test(data.id) || typeof data.captureUrl !== 'string' || data.captureUrl.length > 2000) {
      throw new BioError('VERIFIER_UNAVAILABLE', 503)
    }
    let url: URL
    try { url = new URL(data.captureUrl) } catch { throw new BioError('VERIFIER_UNAVAILABLE', 503) }
    if (url.protocol !== 'https:' || url.origin !== this.allowedOrigin || url.username || url.password) throw new BioError('VERIFIER_UNAVAILABLE', 503)
    return { id: data.id, url: url.href }
  }
  async result(row: Attempt, card: Instrument): Promise<Proof> {
    if (!row.vendor_id || !SESSION.test(row.vendor_id)) throw new BioError('VERIFIER_UNAVAILABLE', 503)
    const d = await this.request(`/v1/sessions/${encodeURIComponent(row.vendor_id)}`)
    if (d.id !== row.vendor_id || d.nonce !== row.nonce || d.purpose !== row.purpose) throw new BioError('VERIFIER_UNAVAILABLE', 503)
    if (d.state === 'pending') return { state: 'pending' }
    if (d.state === 'failed') return { state: 'failed' }
    const completion = typeof d.completedAt === 'string' ? Date.parse(d.completedAt) : NaN
    if (d.state !== 'passed' || !Number.isFinite(completion) || completion < Date.parse(row.created_at) ||
      completion > Math.min(Date.parse(row.expires_at), Date.now() + 2000) ||
      typeof d.model !== 'string' || !MODEL.test(d.model) || d.model !== this.model) throw new BioError('VERIFIER_UNAVAILABLE', 503)
    if (d.padVerified !== true || !Array.isArray(d.actions) || d.actions.length !== row.actions.length ||
      !row.actions.every((a, i) => a === (d.actions as unknown[])[i]) ||
      (row.purpose === 'enroll' && (d.holderVerified !== true || d.issuerSubjectRef !== card.issuer_ref))) {
      return { state: 'failed' }
    }
    return { state: 'passed', model: d.model, frames: d.frames }
  }
}

export const demoCapture: Capture = {
  async begin() { return { id: null, url: null } },
  async result(_row, _card, frames) {
    if (frames === undefined) throw new BioError('DEMO_SCAN_REQUIRED')
    return { state: 'passed', model: 'face-api-demo-1.7.15', frames }
  },
}

type MailConfig = { mode: 'resend'; apiKey: string; from: string } | { mode: 'gmail'; user: string; password: string }
export function getMailer(): Postman {
  const env = process.env
  const resendKey = env.SHIELD_CHECKOUT_RESEND_KEY?.trim() || env.RESEND_API_KEY?.trim() || ''
  const from = env.SHIELD_CHECKOUT_FROM?.trim() || env.RESEND_FROM_EMAIL?.trim() || 'onboarding@resend.dev'
  const user = env.SHIELD_CHECKOUT_GMAIL_USER?.trim() || env.GMAIL_USER?.trim() || ''
  const password = (env.SHIELD_CHECKOUT_GMAIL_APP_PASSWORD || env.GMAIL_APP_PASSWORD || '').replace(/\s/g, '')
  let conf: MailConfig
  if (/^re_[A-Za-z0-9_-]{16,}$/.test(resendKey) && EMAIL.test(from)) conf = { mode: 'resend', apiKey: resendKey, from }
  else if (EMAIL.test(user) && /^[a-z0-9]{16}$/i.test(password)) conf = { mode: 'gmail', user, password }
  else throw new BioError('DELIVERY_UNAVAILABLE', 503)
  async function send(to: string, subject: string, text: string, eventId: string): Promise<boolean> {
    if (!EMAIL.test(to)) return false
    if (conf.mode === 'resend') {
      const out = await fetch('https://api.resend.com/emails', { method: 'POST', redirect: 'error', cache: 'no-store',
        signal: AbortSignal.timeout(6500), headers: { authorization: `Bearer ${conf.apiKey}`,
          'content-type': 'application/json', 'idempotency-key': eventId }, body: JSON.stringify({
          from: `ShieldCode <${conf.from}>`, to: [to], subject, text,
        }) })
      if (!out.ok) { await out.body?.cancel(); return false }
      const accepted = await limitedJson(out, 4096) as { id?: unknown }
      return typeof accepted?.id === 'string' && accepted.id.length > 0
    }
    const { default: nodemailer } = await import('nodemailer')
    const mail = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true,
      connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 6500, auth: { user: conf.user, pass: conf.password } })
    try {
      const info = await mail.sendMail({ from: `ShieldCode <${conf.user}>`, to, subject, text })
      return Array.isArray(info.accepted) && info.accepted.some((recipient: unknown) => typeof recipient === 'string' && recipient.toLowerCase() === to.toLowerCase())
    } finally { mail.close() }
  }
  const context = (row: Attempt, card: Instrument) => [
    `${STORE_MERCHANT} · ${getStoreProduct(row.product_id)?.nameAr ?? ''}`,
    `${row.amount_dzd ?? 0} DZD · ${card.rail.toUpperCase()} •••• ${card.last4}`,
    `مرجع التحقق: ${row.id}`,
  ]
  return {
    async otp(actor: Actor, row: Attempt, card: Instrument, seal: string, code: string) {
      return send(actor.email, 'ShieldCode — رمز تحقق للمعاملة', [
        ...context(row, card), `ختمك الشخصي: ${seal}`, `رمز التحقق: ${code}`,
        'أدخل الرمز فقط في صفحة المعاملة التي فتحتها بنفسك. لا تشاركه عبر الهاتف أو الرسائل. تنتهي صلاحيته خلال خمس دقائق.',
      ].join('\n'), `checkout-otp-${row.id}`)
    },
    async alert(actor: Actor, row: Attempt, card: Instrument, seal: string) {
      await send(actor.email, 'ShieldCode — لم يتم اعتماد التحقق', [
        ...context(row, card), `ختمك الشخصي: ${seal}`,
        'لم ينجح التحقق من المعاملة. لم يُصدر لها رمز تأكيد. إذا لم تبدأ الطلب فراجِع حسابك من العنوان المعتاد.',
      ].join('\n'), `checkout-alert-${row.id}`)
    },
  }
}
