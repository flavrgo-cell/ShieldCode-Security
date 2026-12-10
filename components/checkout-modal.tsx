'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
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
import {
  BIO_API,
  BioIssue,
  bioFetch,
  issueText,
  useBioAction,
  useCards,
  useSecondsLeft,
  type CaptureSession,
  type OtpSession,
  type ScanResult,
  type Verification,
} from '@/lib/biometrics/client'
import { CaptureStep } from './biometric-capture-step'

type Product = { id: number; name: string; price: number; image: string }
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
    title: 'إتمام الطلب والدفع',
    subtitle: 'أدخل بيانات الاستلام واختر بطاقة الدفع لإتمام عملية الشراء بأمان.',
    customerName: 'الاسم الكامل للمستلم',
    customerPlaceholder: 'مثال: هشام بن شيخ',
    wilayaLabel: 'ولاية التوصيل',
    method: 'بطاقة الدفع الإلكتروني (الذهبية / CIB)',
    loading: 'جارٍ تحميل بطاقاتك المحفوظة…',
    noCards: 'بطاقتك غير محصّنة بعد في درع البطاقة الذهبية. قم بتسجيلها وتحصينها بالوجه أولاً لإتمام الدفع.',
    setup: 'تحصين البطاقة الذهبية الآن',
    signIn: 'تسجيل الدخول',
    refresh: 'إعادة تحميل البطاقات',
    payBtn: 'تأكيد الطلب والدفع الآن',
    opening: 'جارٍ تحويلك لبوابة حماية البطاقة…',
    shieldBanner: 'لحماية بطاقتك من الاستخدام غير المصرّح به، يتطلب تأكيد هويتك بالوجه الحي قبل إرسال رمز الدفع (OTP).',
    retry: 'تعذّر تأكيد التطابق بسبب الإضاءة أو الحركة. يمكنك إعادة المسح مرة واحدة لإكمال طلبك.',
    rescan: 'إعادة المسح الآن',
    blockedTitle: 'تم إيقاف عملية الدفع لحماية بطاقتك',
    blocked: 'لم تتطابق البصمة البيومترية مع صاحب البطاقة المسجّل؛ لذلك لم يُصدر أو يُرسل أي رمز OTP، وتم إرسال تنبيه أمني لصاحب البطاقة.',
    code: 'أدخل رمز تأكيد الدفع (6 أرقام)',
    next: 'تأكيد وإتمام الشراء',
    checking: 'جارٍ التحقق من الرمز…',
    expired: 'انتهت صلاحية الرمز. يمكنك إعادة محاولة الطلب.',
    sentDirect: 'تم إرسال رمز الدفع المختوم (OTP) إلى بريد صاحب البطاقة:',
    sentCheckInbox: 'افتح تطبيق البريد الإلكتروني على هاتفك، تأكد من وجود ختم الأمان الشخصي، ثم أدخل الرمز المكوّن من 6 أرقام أدناه.',
    gatewayMissing: 'لم يتم ربط مزوّد إرسال البريد الحقيقي (Resend أو Gmail) بعد.',
    gatewayHint: 'لإرسال رمز الـ OTP مباشرة إلى بريدك الحقيقي دون إظهاره في صفحة الشراء، اربط Resend (بمفتاح واحد) أو Gmail لمرة واحدة من الخزنة.',
    connectGmailBtn: 'ربط البريد الآن (Resend / Gmail)',
    sentDemo: 'أُصدر رمز التأكيد بعد نجاح مطابقة الوجه. تحقق من بريدك الإلكتروني المسجّل وأدخل الرمز أدناه.',
    restart: 'تعديل بيانات الطلب',
    close: 'إغلاق',
    approved: 'تم تأكيد طلبك بنجاح!',
    receiptSub: 'تم توثيق عملية الدفع عبر بصمة الوجه الحي ورمز OTP المختوم. سيتم تجهيز طلبك للشحن.',
    ref: 'رقم الطلب / المرجع',
    recipient: 'المستلم',
    steps: ['الطلب والدفع', 'حماية البطاقة', 'رمز OTP', 'تم الطلب'],
  },
  en: {
    title: 'Complete Order & Payment',
    subtitle: 'Enter delivery details and choose your payment card to complete checkout safely.',
    customerName: 'Recipient full name',
    customerPlaceholder: 'e.g. Hichem Benchikh',
    wilayaLabel: 'Delivery wilaya',
    method: 'Payment Card (Edahabia / CIB)',
    loading: 'Loading your saved cards…',
    noCards: 'No face-shielded card is linked yet. Shield your Edahabia or CIB card first to pay securely.',
    setup: 'Shield card now',
    signIn: 'Sign in',
    refresh: 'Reload cards',
    payBtn: 'Confirm & Pay Now',
    opening: 'Connecting to card shield…',
    shieldBanner: 'To protect your card against unauthorized use, live biometric verification is required before dispatching the payment OTP.',
    retry: 'Could not confirm the match due to light or movement. You have one retry for this order.',
    rescan: 'Scan again',
    blockedTitle: 'Payment blocked to protect your card',
    blocked: 'Live face did not match the cardholder. No OTP code was issued and a security alert was dispatched to the card owner.',
    code: 'Enter payment confirmation code (6 digits)',
    next: 'Confirm & Place Order',
    checking: 'Verifying code…',
    expired: 'The code expired. Start a new checkout.',
    sentDirect: 'Stamped payment OTP sent directly to the cardholder email:',
    sentCheckInbox: 'Open your email app, verify your personal Anti-Phishing stamp, and enter the 6-digit code below.',
    gatewayMissing: 'Real email delivery (Resend or Gmail) is not connected yet.',
    gatewayHint: 'To deliver OTP codes straight to your real email inbox without displaying them here, connect Resend (1 key) or Gmail once in Vault.',
    connectGmailBtn: 'Connect Email Now (Resend / Gmail)',
    sentDemo: 'Payment code issued after live face match. Check your registered email and enter the code below.',
    restart: 'Back to order details',
    close: 'Close',
    approved: 'Order Confirmed!',
    receiptSub: 'Payment verified via live face biometrics and stamped OTP. Your order is being prepared.',
    ref: 'Order reference',
    recipient: 'Recipient',
    steps: ['Order', 'Face Shield', 'OTP', 'Confirmed'],
  },
} as const

export function CheckoutModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const { locale, dir } = useI18n()
  const isAr = locale === 'ar'
  const t = isAr ? copy.ar : copy.en
  const cards = useCards()
  const action = useBioAction()

  const [customerName, setCustomerName] = useState(isAr ? 'هشام بن شيخ' : 'Hichem Benchikh')
  const [wilaya, setWilaya] = useState<string>(WILAYAS_AR[0])
  const [picked, setPicked] = useState('')
  const [phase, setPhase] = useState<Phase>({ kind: 'choose' })
  const [pending, setPending] = useState(false)
  const [code, setCode] = useState('')
  const [inboxInfo, setInboxInfo] = useState<InboxPayload | null>(null)

  const enrolled = cards.data?.cards.filter((c) => c.enrolledAt) ?? []
  const card = enrolled.find((c) => c.id === picked) ?? enrolled[0]
  const ttl = useSecondsLeft(phase.kind === 'otp' ? phase.session.expiresAt : undefined)
  const activeStep = phase.kind === 'choose' ? 0 : phase.kind === 'otp' ? 2 : phase.kind === 'verified' ? 3 : 1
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
  }

  function startCheckout(retryOf?: string) {
    if (!card) return
    return action.run(async (signal) => {
      const session = await bioFetch<CaptureSession>('/api/checkout', signal, {
        productId: product.id,
        cardId: card.id,
        ...(retryOf ? { retryOf } : {}),
      })
      if (session.state !== 'capture' || session.demo !== cards.data?.demo) throw new BioIssue('UNAVAILABLE')
      setPending(false)
      setPhase({ kind: 'scan', session })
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
        // Pre-fetch local inbox metadata (email delivery status & preview link) in demo mode
        if (result.demo) {
          try {
            const info = await bioFetch<InboxPayload>(`${BIO_API}/demo-inbox?id=${encodeURIComponent(result.id)}`, signal)
            if (info.demo) setInboxInfo(info)
          } catch {
            // Optional prefetch; user can still click Show Code button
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
        className="max-h-[min(92dvh,54rem)] overflow-y-auto motion-reduce:animate-none"
      >
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <DialogTitle className="flex items-center gap-2 text-lg font-extrabold">
              <ShoppingBag className="size-5 shrink-0 text-primary" aria-hidden="true" />
              {t.title}
            </DialogTitle>
            <DialogDescription>{t.subtitle}</DialogDescription>
          </div>
          <DialogClose asChild>
            <Button type="button" size="icon" variant="ghost" aria-label={t.close}>
              <X className="size-4" />
            </Button>
          </DialogClose>
        </header>

        {/* Order Item Summary */}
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

        {/* Clean 4-Step Progress Bar */}
        <ol className="grid grid-cols-4 gap-1 text-center text-xs" aria-label={t.title}>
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

        {/* STEP 1: Natural Store Checkout Form */}
        {phase.kind === 'choose' && (
          <section className="space-y-4">
            {cards.loading ? (
              <p role="status" className="text-sm text-muted-foreground">
                {t.loading}
              </p>
            ) : cards.issue ? (
              <div className="space-y-3">
                <p role="alert" className="text-sm text-destructive">
                  {issueText(cards.issue, isAr)}
                </p>
                {cards.issue === 'SIGN_IN_REQUIRED' ? (
                  <Button asChild>
                    <Link href="/login">{t.signIn}</Link>
                  </Button>
                ) : (
                  <Button type="button" onClick={cards.refresh} variant="outline">
                    {t.refresh}
                  </Button>
                )}
              </div>
            ) : !card ? (
              <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                <p className="text-sm leading-relaxed">{t.noCards}</p>
                <Button asChild>
                  <Link href="/edahabia">{t.setup}</Link>
                </Button>
              </div>
            ) : (
              <form
                className="space-y-3.5"
                onSubmit={(e) => {
                  e.preventDefault()
                  void startCheckout()
                }}
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="size-3.5 text-primary" />
                      {t.customerName}
                    </span>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder={t.customerPlaceholder}
                      className="w-full rounded-lg border bg-background px-3 py-2 text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-primary"
                    />
                  </label>

                  <label className="grid gap-1.5 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5 text-primary" />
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

                <label className="grid gap-1.5 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <CreditCard className="size-3.5 text-primary" aria-hidden="true" />
                    {t.method}
                  </span>
                  <select
                    value={card.id}
                    disabled={action.busy}
                    onChange={(event) => {
                      setPicked(event.target.value)
                      action.clear()
                    }}
                    className="block w-full min-w-0 rounded-lg border bg-background p-2.5 text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {enrolled.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label} · {item.rail === 'edahabia' ? '6280 ••••' : '••••'} {item.last4}
                        {item.emailMasked ? ` (${item.emailMasked})` : ''}
                      </option>
                    ))}
                  </select>
                </label>

                <Button
                  type="submit"
                  size="lg"
                  disabled={action.busy}
                  className="w-full min-h-12 text-sm font-bold"
                >
                  <ShoppingBag className="size-4 me-2" />
                  {action.busy
                    ? t.opening
                    : `${t.payBtn} — ${formatDzd(displayAmount, locale)}`}
                </Button>
              </form>
            )}
          </section>
        )}

        {/* STEP 2: Automatic Biometric Card Protection Gate */}
        {phase.kind === 'scan' && (
          <div className="space-y-3">
            <p className="flex items-start gap-2 rounded-xl border border-teal-500/30 bg-teal-500/10 p-3 text-xs leading-relaxed text-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-teal-600" />
              <span>{t.shieldBanner}</span>
            </p>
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

        {/* Retry Gray Zone */}
        {phase.kind === 'retry' && (
          <section className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
            <p role="status" className="text-sm leading-relaxed">
              {t.retry}
            </p>
            <Button type="button" disabled={action.busy} onClick={() => void startCheckout(phase.retryOf)}>
              {action.busy ? t.opening : t.rescan}
            </Button>
          </section>
        )}

        {/* Blocked / Face Mismatch */}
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

        {/* STEP 3: Email OTP Verification */}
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
                      : inboxInfo?.emailMasked || card?.emailMasked
                      ? `${t.sentDirect} ${inboxInfo?.emailMasked || card?.emailMasked}`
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
