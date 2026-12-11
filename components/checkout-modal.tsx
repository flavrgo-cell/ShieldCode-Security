'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Lock,
  Mail,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useI18n } from '@/lib/i18n'
import { formatDzd } from '@/lib/currency'
import { STORE_MERCHANT } from '@/lib/store-products'
import { normalizeDigits } from '@/lib/edahabia'
import {
  BIO_API,
  BioIssue,
  bioFetch,
  issueText,
  useBioAction,
  useSecondsLeft,
  type CaptureSession,
  type OtpSession,
  type ScanResult,
  type Verification,
} from '@/lib/biometrics/client'
import { CaptureStep } from './biometric-capture-step'

type Product = { id: number; name: string; price: number; image: string }
type CardRail = 'edahabia' | 'cib'
type Phase =
  | { kind: 'choose' }
  | { kind: 'scan'; session: CaptureSession }
  | { kind: 'retry'; retryOf: string }
  | { kind: 'blocked' }
  | { kind: 'otp'; session: OtpSession }
  | { kind: 'verified'; receipt: Verification }

type InboxPayload = {
  demo: boolean
  code?: string
  emailMasked?: string
  provider?: string
  deliveryError?: string
}

const WILAYAS_AR = [
  '16 - الجزائر العاصمة',
  '31 - وهران',
  '25 - قسنطينة',
  '19 - سطيف',
  '09 - البليدة',
  '06 - بجاية',
  '15 - تيزي وزو',
  '23 - عنابة',
  '13 - تلمسان',
  '05 - باتنة',
] as const

const copy = {
  ar: {
    title: 'إتمام الطلب والدفع الإلكتروني',
    subtitle: 'متجر خارجي مستقل — أدخل بيانات التوصيل وبيانات بطاقة الدفع لإتمام الشراء.',
    customerName: 'الاسم الكامل للمستلم',
    customerPlaceholder: 'مثال: هشام بن شيخ',
    wilayaLabel: 'ولاية التوصيل',
    railLabel: 'نوع بطاقة الدفع',
    railEdahabia: 'البطاقة الذهبية (Edahabia)',
    railCib: 'البطاقة البنكية (CIB)',
    cardNumberLabel: 'رقم البطاقة (16 رقماً)',
    cardNumberPlaceholderEdahabia: '6280 0014 8821 4824',
    cardNumberPlaceholderCib: '5022 0014 8821 9042',
    cardNumberHint: 'لا يحفظ المتجر بيانات بطاقتك — يتم توجيهك آلياً لبوابة حماية المصرف (ShieldCode 3D-Secure).',
    cardNumberErr: 'أدخل رقم البطاقة كاملاً من 16 رقماً (يبدأ بـ 6280 للبطاقة الذهبية).',
    expiryLabel: 'تاريخ الانتهاء',
    cvvLabel: 'رمز CVV2',
    cardHolderLabel: 'اسم حامل البطاقة (اختياري)',
    cardHolderPlaceholder: 'كما هو مطبوع على البطاقة',
    payBtn: 'الدفع وتأكيد الطلب الآن',
    opening: 'جارٍ الاتصال ببوابة المصرف (ShieldCode 3D-Secure)…',
    notShieldedTitle: 'هذه البطاقة غير محصّنة بعد في درع ShieldCode',
    notShieldedDesc:
      'لم نعثر على بصمة وجه مسجّلة لبطاقة بهذه الأرقام. قم بتحصين بطاقتك أولاً في بوابة «درع البطاقة الذهبية» ثم أعد المحاولة.',
    setupCardBtn: 'تحصين البطاقة الذهبية الآن',
    shieldBanner:
      'تم رصد أن هذه البطاقة محصّنة بدرع ShieldCode — يلزم تأكيد هويتك بالوجه الحي (Face ID) لدى المصرف قبل إصدار أي رمز OTP.',
    retry: 'تعذّر تأكيد التطابق بسبب الإضاءة أو الحركة. يمكنك إعادة المسح مرة واحدة لإكمال طلبك.',
    rescan: 'إعادة المسح الآن',
    blockedTitle: 'تم إيقاف عملية الدفع — انتحال محتمل!',
    blocked:
      'بصمة الوجه الحي لا تطابق صاحب البطاقة المسجّل! لم يُصدر أو يُرسل أي رمز OTP، وتم إرسال تنبيه اختراق فوري لصاحب البطاقة.',
    code: 'أدخل رمز تأكيد الدفع المرسل لبريد صاحب البطاقة (6 أرقام)',
    next: 'تأكيد وإتمام الشراء',
    checking: 'جارٍ التحقق من الرمز…',
    expired: 'انتهت صلاحية الرمز. يمكنك إعادة محاولة الطلب.',
    sentDirect: 'تم إرسال رمز الدفع المختوم (OTP) إلى بريد صاحب البطاقة:',
    sentCheckInbox:
      'افتح تطبيق البريد الإلكتروني، تأكد من وجود ختم الأمان الشخصي، ثم أدخل الرمز المكوّن من 6 أرقام أدناه.',
    gatewayMissing: 'لم يتم ربط مزوّد إرسال البريد الحقيقي (Resend أو Gmail) بعد.',
    gatewayHint:
      'لإرسال رمز الـ OTP مباشرة إلى بريدك الحقيقي دون إظهاره هنا، اربط Resend (بمفتاح واحد) أو Gmail من صفحة الخزنة.',
    connectGmailBtn: 'ربط البريد الآن (Resend / Gmail)',
    sentDemo: 'أُصدر رمز التأكيد بعد نجاح مطابقة الوجه. تحقق من بريد صاحب البطاقة المسجّل وأدخل الرمز أدناه.',
    restart: 'تعديل بيانات الدفع',
    close: 'إغلاق',
    approved: 'تم تأكيد طلبك والدفع بنجاح!',
    receiptSub: 'تم توثيق عملية الدفع عبر بصمة الوجه الحي ورمز OTP المختوم. سيتم تجهيز طلبك للشحن.',
    ref: 'رقم الطلب / المرجع',
    recipient: 'المستلم',
    steps: ['بيانات البطاقة', 'درع الوجه', 'رمز OTP', 'تم الطلب'],
  },
  en: {
    title: 'Checkout & Card Payment',
    subtitle: 'Independent external merchant — enter your shipping and payment card details to complete your order.',
    customerName: 'Recipient full name',
    customerPlaceholder: 'e.g. Hichem Benchikh',
    wilayaLabel: 'Delivery wilaya',
    railLabel: 'Card Network',
    railEdahabia: 'Edahabia (Algérie Poste)',
    railCib: 'CIB (SATIM)',
    cardNumberLabel: 'Card Number (16 digits)',
    cardNumberPlaceholderEdahabia: '6280 0014 8821 4824',
    cardNumberPlaceholderCib: '5022 0014 8821 9042',
    cardNumberHint: 'This store never stores your card details — verified directly through ShieldCode 3D-Secure.',
    cardNumberErr: 'Enter a valid 16-digit card number (starting with 6280 for Edahabia).',
    expiryLabel: 'Expiry',
    cvvLabel: 'CVV2',
    cardHolderLabel: 'Name on Card (optional)',
    cardHolderPlaceholder: 'As printed on card',
    payBtn: 'Pay & Place Order',
    opening: 'Contacting card issuer (ShieldCode 3D-Secure)…',
    notShieldedTitle: 'Card not enrolled in ShieldCode Face Shield',
    notShieldedDesc:
      'No biometric face shield matches these card details yet. Shield your card first in the Edahabia Card Shield portal.',
    setupCardBtn: 'Shield Card Now',
    shieldBanner:
      'This card is protected by ShieldCode — live 3D Face ID verification is required by the card issuer before dispatching any OTP.',
    retry: 'Could not confirm the match due to light or movement. You have one retry for this order.',
    rescan: 'Scan again',
    blockedTitle: 'Payment Blocked — Cardholder Mismatch!',
    blocked:
      'Live face does not match the registered card owner! No OTP code was issued and an instant breach alert was sent to the cardholder.',
    code: 'Enter 6-digit payment OTP sent to cardholder email',
    next: 'Confirm & Place Order',
    checking: 'Verifying code…',
    expired: 'The code expired. Start a new checkout.',
    sentDirect: 'Stamped payment OTP sent directly to cardholder email:',
    sentCheckInbox: 'Open your email app, verify your personal Anti-Phishing stamp, and enter the 6-digit code below.',
    gatewayMissing: 'Real email delivery (Resend or Gmail) is not connected yet.',
    gatewayHint: 'Connect Resend (1 key) or Gmail once in Vault so OTP codes arrive straight in your real inbox.',
    connectGmailBtn: 'Connect Email Now (Resend / Gmail)',
    sentDemo: 'Payment code issued after live face match. Check the registered email and enter the code below.',
    restart: 'Back to payment details',
    close: 'Close',
    approved: 'Order Confirmed!',
    receiptSub: 'Payment verified via live face biometrics and stamped OTP. Your order is being prepared.',
    ref: 'Order reference',
    recipient: 'Recipient',
    steps: ['Card Details', 'Face Shield', 'OTP', 'Confirmed'],
  },
} as const

function formatSpaced16(raw: string): string {
  return normalizeDigits(raw)
    .slice(0, 16)
    .replace(/(.{4})/g, '$1 ')
    .trim()
}

function formatExpiry(raw: string): string {
  const d = normalizeDigits(raw).slice(0, 4)
  if (d.length <= 2) return d
  return `${d.slice(0, 2)}/${d.slice(2)}`
}

async function sha256Pan(digits: string): Promise<string | undefined> {
  if (!/^[0-9]{16}$/.test(digits) || typeof window === 'undefined' || !window.crypto?.subtle) return undefined
  const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(`shieldcode:pan:v1:${digits}`))
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function CheckoutModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const { locale, dir } = useI18n()
  const isAr = locale === 'ar'
  const t = isAr ? copy.ar : copy.en
  const action = useBioAction()

  // Blind merchant form state — store has ZERO access to user's saved bank cards!
  const [customerName, setCustomerName] = useState('')
  const [wilaya, setWilaya] = useState<string>(WILAYAS_AR[0])
  const [rail, setRail] = useState<CardRail>('edahabia')
  const [cardNumber, setCardNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvv, setCvv] = useState('')
  const [cardHolder, setCardHolder] = useState('')

  const [phase, setPhase] = useState<Phase>({ kind: 'choose' })
  const [pending, setPending] = useState(false)
  const [code, setCode] = useState('')
  const [inboxInfo, setInboxInfo] = useState<InboxPayload | null>(null)
  const [notShieldedLast4, setNotShieldedLast4] = useState<string | null>(null)

  const rawDigits = normalizeDigits(cardNumber)
  const validPan =
    rawDigits.length === 16 && (rail !== 'edahabia' || rawDigits.startsWith('6280'))
  const validExpiry = /^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)
  const validCvv = /^[0-9]{3}$/.test(cvv)
  const canPay = customerName.trim().length >= 2 && validPan && validExpiry && validCvv

  const ttl = useSecondsLeft(phase.kind === 'otp' ? phase.session.expiresAt : undefined)
  const activeStep =
    phase.kind === 'choose' ? 0 : phase.kind === 'otp' ? 2 : phase.kind === 'verified' ? 3 : 1
  const displayAmount =
    phase.kind === 'verified'
      ? phase.receipt.amountDzd
      : phase.kind === 'scan'
      ? phase.session.amountDzd ?? product.price
      : product.price

  function restart() {
    setPhase({ kind: 'choose' })
    action.clear()
    setPending(false)
    setCode('')
    setInboxInfo(null)
    setNotShieldedLast4(null)
  }

  function startCheckout(retryOf?: string) {
    if (!canPay) return
    setNotShieldedLast4(null)
    return action.run(async (signal) => {
      const last4 = rawDigits.slice(-4)
      const panHash = rawDigits.length === 16 ? await sha256Pan(rawDigits) : undefined
      try {
        const session = await bioFetch<CaptureSession>('/api/checkout', signal, {
          productId: product.id,
          rail,
          last4,
          ...(panHash ? { panHash } : {}),
          ...(retryOf ? { retryOf } : {}),
        })
        if (session.state !== 'capture') throw new BioIssue('UNAVAILABLE')
        setPending(false)
        setPhase({ kind: 'scan', session })
      } catch (err) {
        if (err instanceof BioIssue && err.code === 'ENROLLMENT_REQUIRED') {
          setNotShieldedLast4(last4)
          return
        }
        throw err
      }
    })
  }

  async function checkFace(frames?: number[][]) {
    if (phase.kind !== 'scan') return
    const { session } = phase
    if (session.demo !== Boolean(frames)) return
    return action.run(async (signal) => {
      setPending(false)
      const result = await bioFetch<ScanResult>(`${BIO_API}/verify`, signal, {
        token: session.token,
        ...(session.demo ? { frames } : {}),
      })
      if (result.state === 'pending') setPending(true)
      else if (result.state === 'retry') setPhase({ kind: 'retry', retryOf: result.retryOf })
      else if (result.state === 'biometric_failed') setPhase({ kind: 'blocked' })
      else if (result.state === 'otp_sent' && result.demo === session.demo) {
        setPhase({ kind: 'otp', session: result })
        if (result.demo) {
          try {
            const info = await bioFetch<InboxPayload>(`${BIO_API}/demo-inbox?id=${encodeURIComponent(result.id)}`, signal)
            if (info.demo) setInboxInfo(info)
          } catch {
            // Optional metadata fetch
          }
        }
      } else {
        throw new BioIssue('UNAVAILABLE')
      }
    })
  }

  function confirmOtp() {
    if (phase.kind !== 'otp' || !ttl || !/^[0-9]{6}$/.test(code)) return
    const { id } = phase.session
    return action.run(async (signal) => {
      const receipt = await bioFetch<Verification>('/api/v1/checkout/confirm-otp', signal, { id, otp: code })
      if (receipt.state !== 'verified' || receipt.paymentCaptured !== false) throw new BioIssue('UNAVAILABLE')
      setCode('')
      setInboxInfo(null)
      setPhase({ kind: 'verified', receipt })
    })
  }

  const isScanning = phase.kind === 'scan'

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isScanning) onClose()
      }}
    >
      <DialogContent
        dir={dir}
        showCloseButton={false}
        onInteractOutside={(e) => {
          if (isScanning) e.preventDefault()
        }}
        onPointerDownOutside={(e) => {
          if (isScanning) e.preventDefault()
        }}
        onEscapeKeyDown={(e) => {
          if (isScanning) e.preventDefault()
        }}
        className="max-h-[min(92dvh,56rem)] overflow-y-auto motion-reduce:animate-none"
      >
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <DialogTitle className="flex items-center gap-2 text-lg font-extrabold">
              <ShoppingBag className="size-5 shrink-0 text-primary" aria-hidden="true" />
              {t.title}
            </DialogTitle>
            <DialogDescription className="text-xs">{t.subtitle}</DialogDescription>
          </div>
          <DialogClose asChild>
            <Button type="button" size="icon" variant="ghost" aria-label={t.close}>
              <X className="size-4" />
            </Button>
          </DialogClose>
        </header>

        {/* Order Summary */}
        <div className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3">
          <img
            src={product.image}
            alt={product.name}
            className="size-12 shrink-0 rounded-lg object-cover border"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground" dir="ltr">
              {STORE_MERCHANT}
            </p>
            <p className="truncate text-sm font-bold">{product.name}</p>
          </div>
          <bdi dir="ltr" className="shrink-0 font-mono text-sm font-extrabold text-primary tabular-nums">
            {formatDzd(displayAmount, locale)}
          </bdi>
        </div>

        {/* 4-Step Progress Bar */}
        <ol className="grid grid-cols-4 gap-1 text-center text-[11px] sm:text-xs" aria-label={t.title}>
          {t.steps.map((name, i) => (
            <li
              key={name}
              aria-current={i === activeStep ? 'step' : undefined}
              className={`border-t-2 pt-2 ${
                i < activeStep
                  ? 'border-emerald-500 font-semibold text-emerald-600 dark:text-emerald-400'
                  : i === activeStep
                  ? 'border-primary font-bold text-foreground'
                  : 'border-border text-muted-foreground'
              }`}
            >
              {name}
            </li>
          ))}
        </ol>

        {/* STEP 1: Blind External Store Payment Form (Customer Types Card Info!) */}
        {phase.kind === 'choose' && (
          <form
            className="space-y-3.5"
            onSubmit={(event) => {
              event.preventDefault()
              void startCheckout()
            }}
          >
            {/* Delivery details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="grid gap-1 text-xs font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <User className="size-3.5 text-primary" aria-hidden="true" />
                  {t.customerName}
                </span>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t.customerPlaceholder}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-primary"
                />
              </label>

              <label className="grid gap-1 text-xs font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-primary" aria-hidden="true" />
                  {t.wilayaLabel}
                </span>
                <select
                  value={wilaya}
                  onChange={(e) => setWilaya(e.target.value)}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {WILAYAS_AR.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Card Network Selector */}
            <div className="space-y-1.5">
              <span className="block text-xs font-bold">{t.railLabel}</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRail('edahabia')
                    setNotShieldedLast4(null)
                    action.clear()
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-extrabold transition-all ${
                    rail === 'edahabia'
                      ? 'border-amber-500 bg-amber-500/12 text-foreground ring-1 ring-amber-500'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <CreditCard className="size-4 text-amber-500 shrink-0" />
                  <span className="truncate">{t.railEdahabia}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRail('cib')
                    setNotShieldedLast4(null)
                    action.clear()
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-extrabold transition-all ${
                    rail === 'cib'
                      ? 'border-sky-500 bg-sky-500/12 text-foreground ring-1 ring-sky-500'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <CreditCard className="size-4 text-sky-500 shrink-0" />
                  <span className="truncate">{t.railCib}</span>
                </button>
              </div>
            </div>

            {/* Card Number (Manual Entry — Blind Merchant!) */}
            <label className="grid gap-1 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="size-3.5 text-primary" aria-hidden="true" />
                {t.cardNumberLabel}
              </span>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                required
                autoComplete="cc-number"
                value={cardNumber}
                onChange={(e) => {
                  setCardNumber(formatSpaced16(e.target.value))
                  setNotShieldedLast4(null)
                  action.clear()
                }}
                placeholder={
                  rail === 'edahabia' ? t.cardNumberPlaceholderEdahabia : t.cardNumberPlaceholderCib
                }
                className="w-full rounded-lg border bg-background px-3 py-2.5 font-mono text-base sm:text-sm tracking-wider focus-visible:outline-2 focus-visible:outline-primary"
              />
              {cardNumber.length > 0 && !validPan && (
                <span className="text-[11px] font-semibold text-destructive">{t.cardNumberErr}</span>
              )}
            </label>

            {/* Expiry + CVV2 + Cardholder Name */}
            <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
              <label className="sm:col-span-4 grid gap-1 text-xs font-bold">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="size-3.5 text-primary" aria-hidden="true" />
                  {t.expiryLabel}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={5}
                  required
                  autoComplete="cc-exp"
                  value={expiry}
                  onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                  placeholder="09/28"
                  className="w-full rounded-lg border bg-background px-3 py-2 text-center font-mono text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-primary"
                />
              </label>

              <label className="sm:col-span-3 grid gap-1 text-xs font-bold">
                <span className="inline-flex items-center gap-1">
                  <Lock className="size-3.5 text-primary" aria-hidden="true" />
                  {t.cvvLabel}
                </span>
                <input
                  type="password"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={3}
                  required
                  autoComplete="cc-csc"
                  value={cvv}
                  onChange={(e) => setCvv(normalizeDigits(e.target.value).slice(0, 3))}
                  placeholder="•••"
                  className="w-full rounded-lg border bg-background px-3 py-2 text-center font-mono text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-primary"
                />
              </label>

              <label className="col-span-2 sm:col-span-5 grid gap-1 text-xs font-bold">
                <span>{t.cardHolderLabel}</span>
                <input
                  type="text"
                  autoComplete="cc-name"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  placeholder={t.cardHolderPlaceholder}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-primary"
                />
              </label>
            </div>

            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
              <span>{t.cardNumberHint}</span>
            </p>

            {/* Card Not Shielded Notice */}
            {notShieldedLast4 && (
              <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed">
                <p className="flex items-center gap-1.5 font-extrabold text-amber-800 dark:text-amber-300">
                  <ShieldAlert className="size-4 shrink-0" />
                  <span>
                    {t.notShieldedTitle} (•••• {notShieldedLast4})
                  </span>
                </p>
                <p className="text-foreground/80">{t.notShieldedDesc}</p>
                <Button asChild size="sm" variant="outline" className="w-full font-bold">
                  <Link href="/edahabia">{t.setupCardBtn}</Link>
                </Button>
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full min-h-12 font-extrabold gap-2"
              disabled={action.busy || !canPay}
            >
              <ShoppingBag className="size-4" aria-hidden="true" />
              {action.busy ? t.opening : `${t.payBtn} — ${formatDzd(product.price, locale)}`}
            </Button>
          </form>
        )}

        {/* STEP 2: Bank 3D-Secure Biometric Face Gate */}
        {phase.kind === 'scan' && (
          <div className="space-y-3">
            <div className="flex items-start gap-2.5 rounded-xl border border-primary/25 bg-primary/5 p-3 text-xs leading-relaxed text-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{t.shieldBanner}</span>
            </div>
            <CaptureStep
              key={phase.session.id}
              session={phase.session}
              isAr={isAr}
              busy={action.busy}
              pending={pending}
              onCheck={checkFace}
            />
          </div>
        )}

        {phase.kind === 'retry' && (
          <section className="space-y-3">
            <p role="alert" className="text-sm leading-relaxed text-amber-700 dark:text-amber-300">
              {t.retry}
            </p>
            <Button
              type="button"
              className="w-full"
              disabled={action.busy}
              onClick={() => void startCheckout(phase.retryOf)}
            >
              {action.busy ? t.opening : t.rescan}
            </Button>
          </section>
        )}

        {phase.kind === 'blocked' && (
          <section
            role="alert"
            className="space-y-2 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive"
          >
            <p className="flex items-center gap-2 text-sm font-extrabold">
              <ShieldAlert className="size-5 shrink-0" />
              {t.blockedTitle}
            </p>
            <p className="text-xs leading-relaxed">{t.blocked}</p>
          </section>
        )}

        {/* STEP 3: Real Email OTP Verification */}
        {phase.kind === 'otp' && (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              void confirmOtp()
            }}
          >
            {inboxInfo?.provider === 'not_configured' ? (
              <div className="space-y-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs leading-relaxed">
                <p role="alert" className="flex items-start gap-2 font-bold text-amber-800 dark:text-amber-300">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{t.gatewayMissing}</span>
                </p>
                <p className="text-foreground/80">{t.gatewayHint}</p>
                <Button asChild size="sm" className="w-full font-bold">
                  <Link href="/vault">
                    <ExternalLink className="me-1.5 size-3.5" />
                    {t.connectGmailBtn}
                  </Link>
                </Button>
              </div>
            ) : inboxInfo?.provider === 'delivery_failed' ? (
              <div className="space-y-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs leading-relaxed">
                <p role="alert" className="flex items-start gap-2 font-bold text-rose-700 dark:text-rose-300">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{inboxInfo.deliveryError || t.gatewayMissing}</span>
                </p>
                <Button asChild size="sm" variant="outline" className="w-full font-bold">
                  <Link href="/vault">
                    <ExternalLink className="me-1.5 size-3.5" />
                    {t.connectGmailBtn}
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs leading-relaxed">
                <p role="status" className="flex items-start gap-2 font-bold text-foreground">
                  <Mail className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span>
                    {!ttl
                      ? t.expired
                      : inboxInfo?.emailMasked
                      ? `${t.sentDirect} ${inboxInfo.emailMasked}`
                      : t.sentDemo}
                  </span>
                </p>
                {ttl > 0 && (
                  <p className="ps-6 text-[11px] leading-relaxed text-foreground/75">{t.sentCheckInbox}</p>
                )}
              </div>
            )}

            <label className="grid gap-2 text-sm font-semibold">
              {t.code}
              <input
                value={code}
                onChange={(event) => {
                  setCode(
                    event.target.value
                      .replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (c) =>
                        String(c.charCodeAt(0) - (c < '\u06f0' ? 0x660 : 0x6f0))
                      )
                      .replace(/\D/g, '')
                      .slice(0, 6)
                  )
                  action.clear()
                }}
                dir="ltr"
                name="one-time-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                disabled={!ttl || action.busy || action.issue === 'OTP_UNAVAILABLE'}
                className="w-full rounded-xl border bg-background p-3 text-center font-mono text-lg font-bold tracking-[0.35em] focus-visible:outline-2 focus-visible:outline-primary"
              />
            </label>

            <Button
              type="submit"
              size="lg"
              className="w-full min-h-12 font-bold"
              disabled={action.busy || !ttl || code.length !== 6 || action.issue === 'OTP_UNAVAILABLE'}
            >
              {action.busy ? t.checking : t.next}
            </Button>
          </form>
        )}

        {/* STEP 4: Order Confirmed Receipt */}
        {phase.kind === 'verified' && (
          <section
            role="status"
            className="space-y-3 rounded-xl border border-emerald-600/30 bg-emerald-500/10 p-4"
          >
            <p className="flex items-center gap-2 text-base font-extrabold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
              {t.approved}
            </p>
            <p className="text-xs leading-relaxed text-foreground/85">{t.receiptSub}</p>
            <div className="space-y-1 rounded-lg bg-background/70 p-3 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">{t.recipient}:</span>
                <span className="font-bold">
                  {customerName} ({wilaya})
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">{t.ref}:</span>
                <bdi dir="ltr" className="break-all font-mono font-bold">
                  {phase.receipt.receipt}
                </bdi>
              </div>
            </div>
            <Button type="button" className="w-full" onClick={onClose}>
              {t.close}
            </Button>
          </section>
        )}

        {action.issue && (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {issueText(action.issue, isAr)}
          </p>
        )}

        {phase.kind !== 'choose' && phase.kind !== 'verified' && (
          <Button
            variant="ghost"
            type="button"
            className="justify-self-start"
            disabled={action.busy}
            onClick={restart}
          >
            {t.restart}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  )
}
