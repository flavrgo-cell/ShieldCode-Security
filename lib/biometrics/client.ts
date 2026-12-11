'use client'

import { useEffect, useRef, useState } from 'react'
import type { AuditItem } from './flow'
import type { Action } from './policy'

export const BIO_API = '/api/v1/biometrics'
export type Card = {
  id: string
  label: string
  rail: 'edahabia' | 'cib'
  last4: string
  enrolledAt: string | null
  emailMasked?: string
  holderName?: string
  phoneMasked?: string
  operator?: string
  ccpMasked?: string
}
export type CardResult = { cards: Card[]; demo: boolean; persistentBackend?: 'supabase' | 'local_file' | 'memory' }
export type HistoryResult = { history: AuditItem[]; demo: boolean }
export type CaptureSession = { state: 'capture'; id: string; token: string; actions: [Action, Action]; expiresAt: string;
  demo: boolean; captureUrl: string | null; amountDzd: number | null }
export type OtpSession = { state: 'otp_sent'; id: string; expiresAt: string; demo: boolean }
export type ScanResult = { state: 'pending' | 'biometric_failed' } | { state: 'enrolled'; id: string } |
  { state: 'retry'; retryOf: string } | OtpSession
export type Verification = { state: 'verified'; receipt: string; merchant: string; amountDzd: number; verifiedAt: string;
  demo: boolean; paymentCaptured: false }

export class BioIssue extends Error {
  constructor(readonly code: string) { super(code) }
}

export async function bioFetch<T>(path: string, signal: AbortSignal, body?: object): Promise<T> {
  const res = await fetch(path, { method: body ? 'POST' : 'GET', cache: 'no-store', credentials: 'same-origin',
    redirect: 'error', referrerPolicy: 'no-referrer', signal,
    ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) })
  let data: unknown
  try { data = await res.json() } catch { throw new BioIssue('UNAVAILABLE') }
  signal.throwIfAborted()
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new BioIssue('UNAVAILABLE')
  if (!res.ok) throw new BioIssue('error' in data && typeof data.error === 'string' ? data.error : 'UNAVAILABLE')
  return data as T
}

const messages: Record<string, readonly [string, string]> = {
  SIGN_IN_REQUIRED: ['سجّل الدخول بحساب موثّق البريد الإلكتروني.', 'Sign in with a verified email address.'],
  BIOMETRICS_NOT_CONFIGURED: ['التحقق البيومتري غير مفعّل على هذا النطاق.', 'Biometric verification is not configured for this site.'],
  VAULT_UNAVAILABLE: ['خزنة البطاقات غير متاحة مؤقتًا.', 'The card vault is temporarily unavailable.'],
  DELIVERY_UNAVAILABLE: ['لم يتم تأكيد تسليم طلب الإرسال. لا يوجد رمز صالح لهذه المحاولة.', 'The send request was not confirmed. No valid code is available for this attempt.'],
  VERIFIER_UNAVAILABLE: ['خدمة التحقق غير متاحة. لم تُعتمد هذه المحاولة.', 'The verifier is unavailable. This attempt was not approved.'],
  CARD_NOT_AVAILABLE: ['هذه البطاقة غير متاحة لهذا الحساب.', 'This card is not available for this account.'],
  ENROLLMENT_REQUIRED: ['سجّل وجهك لهذه البطاقة قبل متابعة التحقق.', 'Enroll your face for this card before continuing.'],
  CARD_DETAILS_MISMATCH: ['بيانات البطاقة غير مطابقة: تأكد من رقم البطاقة وتاريخ انتهاء الصلاحية (MM/YY) كما سُجّلا عند التحصين.', 'Card details mismatch: verify card number and expiry date (MM/YY) match your shielded card.'],
  ALREADY_ENROLLED: ['الوجه مسجّل لهذه البطاقة بالفعل. حدّث قائمة البطاقات.', 'A face is already enrolled. Refresh the card list.'],
  CONSENT_REQUIRED: ['تستلزم المتابعة موافقتك على معالجة بيانات الوجه.', 'Your consent to process face data is required.'],
  INVALID_STAMP: ['استخدم عبارة فريدة من 4 إلى 32 حرفًا أو رقمًا أو مسافة أو . أو - أو _.', 'Use 4 to 32 letters, digits, spaces, dots, hyphens or underscores.'],
  ATTEMPTS_LIMIT: ['تعذّر بدء محاولة جديدة. الحد الأقصى ثلاث محاولات خلال عشر دقائق.', 'Cannot start a new session. Up to three attempts are allowed in ten minutes.'],
  INVALID_CHALLENGE: ['جلسة التحقق غير صالحة. ابدأ من جديد.', 'This verification session is invalid. Start again.'],
  CHALLENGE_EXPIRED: ['انتهت مهلة الجلسة. ابدأ محاولة جديدة.', 'This session expired. Start a new attempt.'],
  CHALLENGE_STALE: ['انتهت الجلسة أو تغيّرت حالتها. أعد المحاولة إن كانت مهلة الرمز سارية.', 'This session expired or its state changed. Retry only if the code is still within its time limit.'],
  MODEL_CHANGED: ['يتطلب تحديث نموذج التحقق إعادة التسجيل عبر الدعم.', 'The verifier model changed. Contact support to re-enroll.'],
  INVALID_OTP: ['الرمز غير صحيح. تحقّق من الرسالة وأعد المحاولة.', 'Incorrect code. Check the message and try again.'],
  OTP_BUSY: ['رمز هذه المعاملة قيد التحقق. انتظر قليلًا قبل إعادة المحاولة.', 'The code is already being checked. Wait before trying again.'],
  OTP_UNAVAILABLE: ['الرمز منتهٍ أو مقفل أو مستخدم بالفعل. ابدأ من جديد.', 'The code expired, is locked or was already used. Start again.'],
  UNAVAILABLE: ['تعذّرت متابعة التحقق. لم تُعتمد العملية.', 'Verification could not continue. No approval was issued.'],
}
export function issueText(issue: string, isAr: boolean) { return (messages[issue] ?? messages.UNAVAILABLE)[isAr ? 0 : 1] }
const issueCode = (error: unknown) => error instanceof BioIssue ? error.code : 'UNAVAILABLE'

export function useCards() {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ data?: CardResult; error?: string; revision: number }>()
  useEffect(() => {
    const ctrl = new AbortController()
    void bioFetch<CardResult>(`${BIO_API}/cards`, ctrl.signal).then(data => {
      if (!Array.isArray(data.cards) || typeof data.demo !== 'boolean') throw new BioIssue('UNAVAILABLE')
      if (!ctrl.signal.aborted) setResult({ data, revision })
    }).catch(error => { if (!ctrl.signal.aborted) setResult({ error: issueCode(error), revision }) })
    return () => ctrl.abort()
  }, [revision])
  const current = result?.revision === revision ? result : undefined
  return { data: current?.data, issue: current?.error, loading: !current, refresh: () => setRevision(n => n + 1) }
}

export function useBioAction() {
  const active = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false)
  const [issue, setIssue] = useState<string | null>(null)
  useEffect(() => () => { active.current?.abort(); active.current = null }, [])
  function clear() { setIssue(null) }
  async function run(task: (signal: AbortSignal) => Promise<void>) {
    if (active.current) return
    const operation = new AbortController()
    active.current = operation
    setIssue(null); setBusy(true)
    try { await task(operation.signal) }
    catch (e) { if (!operation.signal.aborted) setIssue(issueCode(e)) }
    finally {
      if (active.current === operation) { active.current = null; setBusy(false) }
    }
  }
  return { run, busy, issue, clear }
}

export function useSecondsLeft(expiresAt: string | undefined) {
  const [clock, setClock] = useState(() => Date.now())
  useEffect(() => {
    if (!expiresAt) return
    const timer = window.setInterval(() => setClock(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [expiresAt])
  return expiresAt ? Math.max(0, Math.ceil((Date.parse(expiresAt) - Math.max(clock, Date.now())) / 1000)) || 0 : 0
}

async function sha256Client(input: string): Promise<string | undefined> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) return undefined
  const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/** One-way zero-exposure hash of a full 16-digit PAN (never leaves the browser in plaintext). */
export function hashCardPan(digits16: string): Promise<string | undefined> {
  if (!/^[0-9]{16}$/.test(digits16)) return Promise.resolve(undefined)
  return sha256Client(`shieldcode:pan:v1:${digits16}`)
}

/** One-way zero-exposure hash binding card rail + last4 + expiry MM/YY consistently across Enrollment and Checkout. */
export function hashCardExpiry(rail: 'edahabia' | 'cib', last4: string, expiryMmYy: string): Promise<string | undefined> {
  const cleanExp = expiryMmYy.trim()
  if (!/^[0-9]{4}$/.test(last4) || !/^(0[1-9]|1[0-2])\/\d{2}$/.test(cleanExp)) return Promise.resolve(undefined)
  return sha256Client(`shieldcode:exp:v1:${rail}:${last4}:${cleanExp}`)
}
