'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  History,
  KeyRound,
  Lock,
  Mail,
  ScanFace,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { RealisticEdahabiaCard } from '@/components/realistic-edahabia-card'
import { useI18n } from '@/lib/i18n'
import { formatDzd } from '@/lib/currency'
import { STORE_MERCHANT } from '@/lib/store-products'
import {
  formatEdahabiaPreview,
  generateDemoEdahabiaNumber,
  normalizeAndValidateDzPhone,
  normalizeDigits,
  validateEdahabiaInput,
  type EdahabiaInputMode,
} from '@/lib/edahabia'
import {
  BIO_API,
  BioIssue,
  bioFetch,
  hashCardExpiry,
  hashCardPan,
  issueText,
  useBioAction,
  useCards,
  type Card,
  type CaptureSession,
  type HistoryResult,
  type ScanResult,
} from '@/lib/biometrics/client'
import { CaptureStep } from './biometric-capture-step'

const copy = {
  ar: {
    badge: 'بريد الجزائر • الذهبية & CIB SATIM',
    title: 'درع البطاقة الذهبية و CIB بالتحقق البيومتري',
    intro:
      'تحقق من ملكية بطاقتك بنفس معايير بريد الجزائر (BaridiMob / ECCP) ثم اربطها ببصمة وجهك الحية (Face ID) لمنع إصدار أي رمز OTP لأي شخص غيرك.',
    active: 'محصّنة ودائمة (Face ID)',
    unshieldBtn: 'إلغاء التحصين',
    unshielding: 'جارٍ الإلغاء…',
    inactive: 'غير محصّنة بعد',
    loading: 'جارٍ تحميل بطاقاتك…',
    empty: 'لا توجد بطاقات متاحة حالياً.',
    signIn: 'تسجيل الدخول',
    update: 'تحديث القائمة',
    openStore: 'تجربة الدفع في المتجر',
    setup: 'تحصين هذه البطاقة',
    setupSelected: 'قيد التحصين',
    step1: '1. بيانات البطاقة والهوية',
    step2: '2. مسح الوجه الحي (Face ID)',
    step3: '3. البطاقة محصّنة',
    holderLabel: 'الاسم الكامل لحامل البطاقة (كما هو مطبوع على البطاقة)',
    holderPlaceholder: 'مثال: هشام بن شيخ',
    modeFull: 'رقم البطاقة الكامل (16 رقماً)',
    modeLast4: 'آخر 4 أرقام فقط',
    panFullLabel: 'رقم البطاقة (16 رقماً — يبدأ بـ 6280 للذهبية)',
    panLast4Label: 'آخر 4 أرقام من البطاقة',
    genDemoBtn: 'رقم تجريبي صالح',
    expiryLabel: 'تاريخ انتهاء الصلاحية (MM/YY)',
    expiryPlaceholder: '09/28',
    ccpLabel: 'رقم الحساب البريدي الجاري (CCP)',
    ccpKeyLabel: 'المفتاح',
    ribLabel: 'رقم الحساب البنكي (آخر 8 أرقام)',
    phoneLabel: 'رقم الهاتف الجزائري المرتبط بالبطاقة (+213)',
    phonePlaceholder: '0661234567 أو +213661234567',
    emailLabel: 'البريد الإلكتروني الرسمي (لاستلام رموز OTP وتنبيهات الحماية)',
    emailPlaceholder: 'yourname@gmail.com',
    sealLabel: 'ختم الأمان الشخصي لمكافحة التصيد (Anti-Phishing)',
    sealPlaceholder: 'مثال: ShieldDZ أو Algeria34',
    sealHint: 'عبارة سرية من 4 إلى 32 حرفاً تظهر في كل إيميل OTP حقيقي لتتأكد أنه غير مزوّر.',
    pciNotice:
      'معيار الأمان PCI-DSS Zero-Exposure: يتم التحقق من رقم البطاقة وتاريخ الصلاحية محلياً فقط، ولا يُحفظ أبداً الرقم الكامل ولا CVV2 ولا PIN — يُحفظ فقط آخر 4 أرقام + متجه الوجه المشفر AES-256.',
    consent:
      'أوافق وفق القانون 18-07 على تشفير بصمة وجهي (متجه رياضي مشفر دون حفظ صور) لربطها ببطاقتي ومنع إصدار أي رمز OTP إلا بعد مطابقة وجهي الحي.',
    begin: 'المتابعة لتسجيل بصمة الوجه (Face ID)',
    busy: 'جارٍ تجهيز بوابة التحقق البيومتري…',
    faceStepTitle: 'الخطوة 2: تسجيل بصمة الوجه الحي (Face ID)',
    faceStepSub: 'بعد إكمال المسح الحي ثلاثي الأبعاد سيتم قفل البطاقة وربطها حصراً بوجهك وبريدك.',
    backToForm: 'العودة لتعديل بيانات البطاقة',
    success: 'تم تحصين البطاقة بنجاح وربطها ببصمة وجهك الحية وبريدك الإلكتروني!',
    denied: 'لم ينجح التحقق الحي للوجه. لم يتم حفظ أي بصمة، يمكنك المحاولة مجدداً.',
    audit: 'سجل التحقق البيومتري للمعاملات',
    emptyAudit: 'لا توجد محاولات تحقق حديثة بعد.',
    verifiedLife: 'اجتاز فحص الحيوية',
    luhnOk: 'رقم ذهبية صحيح (BIN 6280 + Luhn)',
    cibOk: 'صيغة بطاقة CIB صحيحة (16 رقماً)',
    expiryErr: 'أدخل تاريخ صلاحية صحيحاً بصيغة MM/YY (مثال: 09/28).',
  },
  en: {
    badge: 'Algérie Poste • Edahabia & CIB SATIM',
    title: 'Biometric Card Shield (Edahabia & CIB)',
    intro:
      'Verify card ownership with Algérie Poste (BaridiMob / ECCP) standards, then lock your card with live 3D Face ID so no payment OTP can ever be issued without your face.',
    active: 'Shielded & Persisted (Face ID)',
    unshieldBtn: 'Remove Shield',
    unshielding: 'Removing…',
    inactive: 'Shield Not Active',
    loading: 'Loading your cards…',
    empty: 'No cards available.',
    signIn: 'Sign in',
    update: 'Refresh cards',
    openStore: 'Test Payment in Store',
    setup: 'Shield This Card',
    setupSelected: 'Configuring',
    step1: '1. Card & Owner Identity',
    step2: '2. Live 3D Face ID',
    step3: '3. Card Shielded',
    holderLabel: 'Cardholder Full Name (as printed on card)',
    holderPlaceholder: 'e.g. Hichem Benchikh',
    modeFull: 'Full 16-Digit Card Number',
    modeLast4: 'Last 4 Digits Only',
    panFullLabel: 'Card Number (16 digits — starts with 6280 for Edahabia)',
    panLast4Label: 'Last 4 Card Digits',
    genDemoBtn: 'Valid Sample',
    expiryLabel: 'Expiry Date (MM/YY)',
    expiryPlaceholder: '09/28',
    ccpLabel: 'Algérie Poste CCP Account',
    ccpKeyLabel: 'Key',
    ribLabel: 'Bank Account Ref (last 8 digits)',
    phoneLabel: 'Linked Algerian Mobile (+213)',
    phonePlaceholder: '0661234567 or +213661234567',
    emailLabel: 'Official Email (for OTP codes & breach alerts)',
    emailPlaceholder: 'yourname@gmail.com',
    sealLabel: 'Personal Anti-Phishing Seal',
    sealPlaceholder: 'e.g. ShieldDZ',
    sealHint: '4 to 32 characters stamped inside every genuine OTP email so you spot phishing immediately.',
    pciNotice:
      'PCI-DSS Zero-Exposure: Full card number and expiry are validated locally in your browser and NEVER transmitted or stored. Only masked last 4 digits and AES-256 face vectors are kept.',
    consent:
      'I consent to encrypted biometric vector processing (no photos stored) to bind this card to my live face and gate all future OTP codes.',
    begin: 'Continue to Live Face ID Scan',
    busy: 'Preparing biometric scanner…',
    faceStepTitle: 'Step 2: Live 3D Face ID Enrollment',
    faceStepSub: 'Complete the live face scan to lock this card exclusively to your biometric profile.',
    backToForm: 'Edit Card Details',
    success: 'Card successfully shielded with your live Face ID profile and official email!',
    denied: 'Live face verification did not pass. No biometric profile was saved.',
    audit: 'Biometric Verification Audit Log',
    emptyAudit: 'No recent verification attempts yet.',
    verifiedLife: 'Liveness passed',
    luhnOk: 'Valid Edahabia card (BIN 6280 + Luhn)',
    cibOk: 'Valid 16-digit CIB format',
    expiryErr: 'Enter a valid future expiry as MM/YY (e.g. 09/28).',
  },
} as const

const auditLabels = {
  reserved: ['قيد تجهيز الجلسة', 'Starting'],
  capture: ['في انتظار المسح', 'Waiting for scan'],
  checking: ['قيد التحقق', 'Checking'],
  biometric_failed: ['رُفضت — وجه غير مطابق', 'Declined — mismatch'],
  retry: ['يتطلب إعادة المسح', 'Rescan requested'],
  enrolled: ['تم تسجيل الوجه', 'Face enrolled'],
  delivery_pending: ['جارٍ إرسال الرمز', 'Sending OTP'],
  otp_sent: ['أُرسل رمز OTP', 'OTP dispatched'],
  otp_checking: ['جارٍ التحقق من الرمز', 'Checking OTP'],
  verified: ['معاملة معتمدة', 'Verified'],
  locked: ['مقفلة أمنياً', 'Locked'],
  unavailable: ['غير متاحة', 'Unavailable'],
  expired: ['منتهية الصلاحية', 'Expired'],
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

function isValidExpiry(exp: string): boolean {
  const m = exp.match(/^(\d{2})\/(\d{2})$/)
  if (!m) return false
  const month = Number(m[1])
  const year = 2000 + Number(m[2])
  if (month < 1 || month > 12) return false
  return year >= 2026 && year <= 2036
}

function maskCcp(acct: string, key: string): string | undefined {
  const a = normalizeDigits(acct)
  const k = normalizeDigits(key)
  if (a.length < 4) return undefined
  const head = a.slice(0, 3)
  const tail = a.slice(-2)
  return k ? `${head}••••${tail} / ${k}` : `${head}••••${tail}`
}

function Enrollment({
  card,
  isAr,
  demo,
  onDone,
}: {
  card: Card
  isAr: boolean
  demo: boolean
  onDone: () => void
}) {
  const t = isAr ? copy.ar : copy.en
  const action = useBioAction()
  const isEdahabia = card.rail === 'edahabia'

  const [holderName, setHolderName] = useState('')
  const [panMode, setPanMode] = useState<EdahabiaInputMode>('full16')
  const [panInput, setPanInput] = useState('')
  const [expiry, setExpiry] = useState('')
  const [ccpNumber, setCcpNumber] = useState('')
  const [ccpKey, setCcpKey] = useState('')
  const [phoneInput, setPhoneInput] = useState('')
  const [ownerEmail, setOwnerEmail] = useState('')
  const [seal, setSeal] = useState('')
  const [consent, setConsent] = useState(false)

  const [session, setSession] = useState<CaptureSession | null>(null)
  const [pending, setPending] = useState(false)
  const [denied, setDenied] = useState(false)
  const [pulseKey, setPulseKey] = useState(0)

  // Real-time banking validations
  const cleanHolder = holderName.trim()
  const validHolder = cleanHolder.length >= 3

  const rawPanDigits = normalizeDigits(panInput)
  const edahabiaCheck = isEdahabia
    ? validateEdahabiaInput(panMode, panInput)
    : panMode === 'last4'
    ? {
        valid: rawPanDigits.length === 4,
        last4: rawPanDigits.slice(-4),
        maskedPan: `5022 •••• •••• ${rawPanDigits.padEnd(4, '•')}`,
        luhnValid: null,
        errorAr: 'أدخل آخر 4 أرقام من بطاقة CIB.',
        errorEn: 'Enter the last 4 digits of your CIB card.',
      }
    : {
        valid: rawPanDigits.length === 16,
        last4: rawPanDigits.slice(-4),
        maskedPan: `${rawPanDigits.slice(0, 4).padEnd(4, '•')} •••• •••• ${rawPanDigits.slice(12).padEnd(4, '•')}`,
        luhnValid: true,
        errorAr: 'رقم بطاقة CIB يتكون من 16 رقماً.',
        errorEn: 'CIB card number must be 16 digits.',
      }

  const validExpiry = isValidExpiry(expiry)
  const ccpDigits = normalizeDigits(ccpNumber)
  const ccpKeyDigits = normalizeDigits(ccpKey)
  const validCcp = isEdahabia
    ? ccpDigits.length >= 6 && ccpDigits.length <= 10 && ccpKeyDigits.length === 2
    : ccpDigits.length >= 6 && ccpDigits.length <= 12

  const dzPhone = normalizeAndValidateDzPhone(phoneInput)
  const trimmedEmail = ownerEmail.trim()
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)
  const validSeal = /^[\p{L}\p{N} _.-]{4,32}$/u.test(seal.trim())

  const canContinue =
    validHolder &&
    edahabiaCheck.valid &&
    validExpiry &&
    validCcp &&
    dzPhone.valid &&
    validEmail &&
    validSeal &&
    consent

  const previewMaskedPan = isEdahabia
    ? formatEdahabiaPreview(panMode, panInput)
    : edahabiaCheck.maskedPan

  function startFaceStep() {
    if (!canContinue) return
    return action.run(async (signal) => {
      let targetCardId = card.id
      try {
        const started = await bioFetch<CaptureSession>(`${BIO_API}/challenge`, signal, {
          cardId: targetCardId,
          consent: true,
        })
        if (started.state !== 'capture' || started.demo !== demo) throw new BioIssue('UNAVAILABLE')
        setSession(started)
        setDenied(false)
        setPending(false)
        return
      } catch (err) {
        if (!(err instanceof BioIssue && err.code === 'CARD_NOT_AVAILABLE')) throw err
      }

      // Session rotated while filling the form: silently refresh cards & bind matching rail without losing typed fields
      const fresh = await bioFetch<{ cards: Card[]; demo: boolean }>(`${BIO_API}/cards`, signal)
      const replacement =
        fresh.cards.find((c) => c.rail === card.rail && !c.enrolledAt) ??
        fresh.cards.find((c) => !c.enrolledAt)
      if (!replacement) throw new BioIssue('CARD_NOT_AVAILABLE')
      targetCardId = replacement.id

      const started = await bioFetch<CaptureSession>(`${BIO_API}/challenge`, signal, {
        cardId: targetCardId,
        consent: true,
      })
      if (started.state !== 'capture' || started.demo !== demo) throw new BioIssue('UNAVAILABLE')
      setSession(started)
      setDenied(false)
      setPending(false)
    })
  }

  async function finishFaceStep(frames?: number[][]) {
    if (!session || session.demo !== Boolean(frames)) return
    return action.run(async (signal) => {
      setPending(false)
      const ccpMasked = maskCcp(ccpNumber, ccpKey)
      const [panHash, expiryHash] = await Promise.all([
        panMode === 'full16' ? hashCardPan(rawPanDigits) : Promise.resolve(undefined),
        hashCardExpiry(card.rail, edahabiaCheck.last4, expiry),
      ])
      const result = await bioFetch<ScanResult>(`${BIO_API}/enroll`, signal, {
        token: session.token,
        seal: seal.trim(),
        ...(demo
          ? {
              frames,
              email: trimmedEmail,
              holderName: cleanHolder,
              last4: edahabiaCheck.last4,
              phoneMasked: dzPhone.masked,
              ...(dzPhone.operator ? { operator: dzPhone.operator } : {}),
              ...(ccpMasked ? { ccpMasked } : {}),
              ...(panHash ? { panHash } : {}),
              ...(expiryHash ? { expiryHash } : {}),
            }
          : {}),
      })
      if (result.state === 'pending') setPending(true)
      else if (result.state === 'biometric_failed') {
        setDenied(true)
        setSession(null)
      } else if (result.state === 'enrolled') {
        setPulseKey((k) => k + 1)
        onDone()
      } else {
        throw new BioIssue('UNAVAILABLE')
      }
    })
  }

  return (
    <section className="glass-panel rounded-3xl p-4 sm:p-6 space-y-6">
      {/* 3-Step Visual Progress */}
      <ol className="grid grid-cols-3 gap-2 text-center text-[11px] sm:text-xs">
        {[t.step1, t.step2, t.step3].map((stepLabel, idx) => {
          const activeIdx = session ? 1 : 0
          return (
            <li
              key={stepLabel}
              className={`border-t-2 pt-2 font-bold ${
                idx < activeIdx
                  ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                  : idx === activeIdx
                  ? 'border-primary text-foreground'
                  : 'border-border text-muted-foreground'
              }`}
            >
              {stepLabel}
            </li>
          )
        })}
      </ol>

      {denied && (
        <p
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-bold text-destructive"
        >
          {t.denied}
        </p>
      )}

      {session ? (
        <div className="space-y-4">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <ScanFace className="size-5 text-primary" aria-hidden="true" />
              {t.faceStepTitle}
            </h2>
            <p className="text-xs text-muted-foreground">{t.faceStepSub}</p>
          </div>
          <CaptureStep
            key={session.id}
            session={session}
            isAr={isAr}
            busy={action.busy}
            pending={pending}
            onCheck={finishFaceStep}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={action.busy}
            onClick={() => {
              action.clear()
              setPending(false)
              setSession(null)
            }}
          >
            {t.backToForm}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Live Realistic Algérie Poste Card Visual */}
          <div className="lg:col-span-5 lg:sticky lg:top-20 flex flex-col items-center gap-3">
            <RealisticEdahabiaCard
              maskedPan={previewMaskedPan}
              holderName={cleanHolder || (isAr ? 'حامل البطاقة' : 'CARDHOLDER')}
              phoneMasked={dzPhone.valid ? dzPhone.masked : '+213 ••• •• ••'}
              secretWord={seal.trim() || 'ShieldDZ'}
              last4={edahabiaCheck.last4 || '••••'}
              protectSmsLinks={true}
              isAr={isAr}
              sealPulseKey={pulseKey}
            />

            <div className="w-full max-w-[445px] rounded-2xl border border-emerald-500/25 bg-emerald-500/8 p-3.5 text-[11px] leading-relaxed text-foreground/85 flex items-start gap-2.5">
              <Lock className="size-4 shrink-0 text-emerald-600 mt-0.5" aria-hidden="true" />
              <span>{t.pciNotice}</span>
            </div>
          </div>

          {/* Real Algérie Poste / SATIM Verification Form */}
          <form
            className="lg:col-span-7 space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              void startFaceStep()
            }}
          >
            {/* 1. Cardholder Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="bio-holder-name"
                className="flex items-center gap-1.5 text-xs font-bold text-foreground"
              >
                <User className="size-3.5 text-primary" />
                <span>{t.holderLabel}</span>
              </label>
              <Input
                id="bio-holder-name"
                type="text"
                required
                value={holderName}
                onChange={(e) => {
                  setHolderName(e.target.value)
                  action.clear()
                }}
                placeholder={t.holderPlaceholder}
                className="h-11"
              />
            </div>

            {/* 2. PAN Mode Toggle + Card Number */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="bio-card-pan"
                  className="flex items-center gap-1.5 text-xs font-bold text-foreground"
                >
                  <CreditCard className="size-3.5 text-primary" />
                  <span>{panMode === 'full16' ? t.panFullLabel : t.panLast4Label}</span>
                </label>

                <div className="inline-flex rounded-lg border bg-muted/50 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setPanMode('full16')
                      setPanInput('')
                    }}
                    className={`rounded-md px-2.5 py-1 transition-colors ${
                      panMode === 'full16'
                        ? 'bg-background text-primary shadow-xs'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {t.modeFull}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPanMode('last4')
                      setPanInput('')
                    }}
                    className={`rounded-md px-2.5 py-1 transition-colors ${
                      panMode === 'last4'
                        ? 'bg-background text-primary shadow-xs'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {t.modeLast4}
                  </button>
                </div>
              </div>

              <div className="flex gap-2">
                <Input
                  id="bio-card-pan"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  required
                  value={panInput}
                  onChange={(e) => {
                    const next =
                      panMode === 'full16'
                        ? formatSpaced16(e.target.value)
                        : normalizeDigits(e.target.value).slice(0, 4)
                    setPanInput(next)
                    action.clear()
                  }}
                  placeholder={
                    panMode === 'full16'
                      ? isEdahabia
                        ? '6280 0014 8821 4824'
                        : '5022 0014 8821 9042'
                      : '4824'
                  }
                  className="h-11 font-mono text-sm tracking-wider flex-1"
                />
                {isEdahabia && panMode === 'full16' && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPanInput(generateDemoEdahabiaNumber())
                      if (!expiry) setExpiry('09/28')
                      action.clear()
                    }}
                    className="h-11 shrink-0 gap-1.5 text-xs font-bold"
                  >
                    <Sparkles className="size-3.5 text-primary" />
                    <span className="hidden sm:inline">{t.genDemoBtn}</span>
                  </Button>
                )}
              </div>

              {panInput.length > 0 && (
                <p
                  className={`text-[11px] font-bold ${
                    edahabiaCheck.valid
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-destructive'
                  }`}
                >
                  {edahabiaCheck.valid
                    ? isEdahabia
                      ? t.luhnOk
                      : t.cibOk
                    : isAr
                    ? edahabiaCheck.errorAr
                    : edahabiaCheck.errorEn}
                </p>
              )}
            </div>

            {/* 3. Expiry Date + CCP / Bank Account Row */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4 space-y-1.5">
                <label
                  htmlFor="bio-expiry"
                  className="flex items-center gap-1.5 text-xs font-bold text-foreground"
                >
                  <Calendar className="size-3.5 text-primary" />
                  <span>{t.expiryLabel}</span>
                </label>
                <Input
                  id="bio-expiry"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={5}
                  required
                  value={expiry}
                  onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                  placeholder={t.expiryPlaceholder}
                  className="h-11 font-mono text-center"
                />
              </div>

              {isEdahabia ? (
                <>
                  <div className="sm:col-span-5 space-y-1.5">
                    <label
                      htmlFor="bio-ccp"
                      className="flex items-center gap-1.5 text-xs font-bold text-foreground"
                    >
                      <Building2 className="size-3.5 text-primary" />
                      <span>{t.ccpLabel}</span>
                    </label>
                    <Input
                      id="bio-ccp"
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      maxLength={10}
                      required
                      value={ccpNumber}
                      onChange={(e) => setCcpNumber(normalizeDigits(e.target.value).slice(0, 10))}
                      placeholder="0024581920"
                      className="h-11 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-3 space-y-1.5">
                    <label htmlFor="bio-ccp-key" className="block text-xs font-bold text-foreground">
                      {t.ccpKeyLabel}
                    </label>
                    <Input
                      id="bio-ccp-key"
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      maxLength={2}
                      required
                      value={ccpKey}
                      onChange={(e) => setCcpKey(normalizeDigits(e.target.value).slice(0, 2))}
                      placeholder="45"
                      className="h-11 font-mono text-center"
                    />
                  </div>
                </>
              ) : (
                <div className="sm:col-span-8 space-y-1.5">
                  <label
                    htmlFor="bio-rib"
                    className="flex items-center gap-1.5 text-xs font-bold text-foreground"
                  >
                    <Building2 className="size-3.5 text-primary" />
                    <span>{t.ribLabel}</span>
                  </label>
                  <Input
                    id="bio-rib"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={12}
                    required
                    value={ccpNumber}
                    onChange={(e) => setCcpNumber(normalizeDigits(e.target.value).slice(0, 12))}
                    placeholder="0019283746"
                    className="h-11 font-mono"
                  />
                </div>
              )}
            </div>
            {expiry.length === 5 && !validExpiry && (
              <p className="text-[11px] font-bold text-destructive">{t.expiryErr}</p>
            )}

            {/* 4. Algerian Mobile (+213) + Official Email Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="bio-phone"
                  className="flex items-center gap-1.5 text-xs font-bold text-foreground"
                >
                  <Smartphone className="size-3.5 text-primary" />
                  <span>{t.phoneLabel}</span>
                </label>
                <Input
                  id="bio-phone"
                  type="tel"
                  dir="ltr"
                  required
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder={t.phonePlaceholder}
                  className="h-11 font-mono"
                />
                {phoneInput.trim().length > 0 && (
                  <p
                    dir="ltr"
                    className={`text-[11px] font-bold ${
                      dzPhone.valid ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'
                    }`}
                  >
                    {dzPhone.valid
                      ? `${dzPhone.operator} • ${dzPhone.normalized}`
                      : isAr
                      ? dzPhone.errorAr
                      : dzPhone.errorEn}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="bio-email"
                  className="flex items-center gap-1.5 text-xs font-bold text-foreground"
                >
                  <Mail className="size-3.5 text-primary" />
                  <span>{t.emailLabel}</span>
                </label>
                <Input
                  id="bio-email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  required
                  value={ownerEmail}
                  onChange={(e) => {
                    setOwnerEmail(e.target.value)
                    action.clear()
                  }}
                  placeholder={t.emailPlaceholder}
                  className="h-11"
                />
              </div>
            </div>

            {/* 5. Personal Anti-Phishing Seal */}
            <div className="space-y-1.5">
              <label
                htmlFor="bio-seal"
                className="flex items-center gap-1.5 text-xs font-bold text-foreground"
              >
                <KeyRound className="size-3.5 text-primary" />
                <span>{t.sealLabel}</span>
              </label>
              <Input
                id="bio-seal"
                type="text"
                autoComplete="off"
                required
                maxLength={32}
                value={seal}
                onChange={(e) => {
                  setSeal(e.target.value)
                  action.clear()
                }}
                placeholder={t.sealPlaceholder}
                className="h-11 font-mono"
              />
              <p className="text-[11px] text-muted-foreground">{t.sealHint}</p>
              {seal.length > 0 && !validSeal && (
                <p className="text-[11px] font-bold text-destructive">
                  {issueText('INVALID_STAMP', isAr)}
                </p>
              )}
            </div>

            {/* 6. Legal Consent */}
            <label className="flex items-start gap-2.5 rounded-xl border bg-muted/30 p-3 text-xs leading-relaxed cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                disabled={action.busy}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-primary"
              />
              <span>{t.consent}</span>
            </label>

            {/* Primary CTA */}
            <Button
              type="submit"
              size="lg"
              disabled={action.busy || !canContinue}
              className="w-full min-h-12 font-extrabold gap-2"
            >
              <ScanFace className="size-5" aria-hidden="true" />
              <span>{action.busy ? t.busy : t.begin}</span>
            </Button>
          </form>
        </div>
      )}

      {action.issue && (
        <p role="alert" className="text-sm font-bold text-destructive">
          {issueText(action.issue, isAr)}
        </p>
      )}
    </section>
  )
}

export function EdahabiaCardShield() {
  const { locale, dir } = useI18n()
  const isAr = locale === 'ar'
  const t = isAr ? copy.ar : copy.en
  const cards = useCards()
  const audit = useBioAction()
  const [picked, setPicked] = useState('')
  const [done, setDone] = useState(false)
  const [unshieldId, setUnshieldId] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryResult['history']>()

  const handleUnshield = async (cardId: string) => {
    setUnshieldId(cardId)
    try {
      const res = await fetch(`${BIO_API}/cards`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ cardId }),
      })
      if (res.ok) {
        setDone(false)
        setPicked(cardId)
        cards.refresh()
      }
    } finally {
      setUnshieldId(null)
    }
  }

  // Auto-select the first unshielded card so the Algérie Poste verification form is ready immediately
  useEffect(() => {
    if (!picked && cards.data?.cards.length) {
      const firstUnenrolled = cards.data.cards.find((c) => !c.enrolledAt)
      if (firstUnenrolled) setPicked(firstUnenrolled.id)
    }
  }, [cards.data, picked])

  const toEnroll = cards.data?.cards.find((card) => card.id === picked && !card.enrolledAt)

  const showHistory = () =>
    audit.run(async (signal) => {
      const result = await bioFetch<HistoryResult>(`${BIO_API}/audit`, signal)
      if (!Array.isArray(result.history)) throw new BioIssue('UNAVAILABLE')
      setHistory(result.history)
    })

  return (
    <div dir={dir} className="mx-auto max-w-5xl space-y-6 p-4 sm:p-7">
      {/* Clean Banking Header */}
      <header className="space-y-2">
        <p className="inline-flex items-center gap-2 text-xs font-extrabold text-primary">
          <ShieldCheck className="size-4" aria-hidden="true" />
          <span>{t.badge}</span>
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="max-w-2xl text-xs sm:text-sm leading-relaxed text-muted-foreground">
          {t.intro}
        </p>
        {cards.data?.persistentBackend && (
          <p className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/8 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            {cards.data.persistentBackend === 'supabase'
              ? isAr
                ? 'حفظ سحابي دائم عبر Supabase PostgreSQL (يعمل عبر جميع الأجهزة)'
                : 'Persistent Cloud Vault via Supabase PostgreSQL'
              : cards.data.persistentBackend === 'local_file'
              ? isAr
                ? 'خزنة محلية مشفّرة دائمة عبر الأجهزة'
                : 'Encrypted Local Persistent Vault'
              : isAr
              ? 'وضع الذاكرة — طبّق scripts/007_biometric_pfe_vault.sql في Supabase لحفظ دائم عبر إعادة التشغيل'
              : 'In-memory vault — run scripts/007_biometric_pfe_vault.sql in Supabase for full persistence'}
          </p>
        )}
      </header>

      {done && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" />
            {t.success}
          </span>
          <Button asChild size="sm" className="gap-1.5 font-bold">
            <Link href="/store">
              <ShoppingBag className="size-3.5" />
              {t.openStore}
            </Link>
          </Button>
        </div>
      )}

      {cards.loading ? (
        <p role="status" className="text-sm text-muted-foreground">
          {t.loading}
        </p>
      ) : cards.issue ? (
        <div className="space-y-3">
          <p role="alert" className="text-sm font-bold text-destructive">
            {issueText(cards.issue, isAr)}
          </p>
          {cards.issue === 'SIGN_IN_REQUIRED' ? (
            <Button asChild>
              <Link href="/login">{t.signIn}</Link>
            </Button>
          ) : (
            <Button type="button" variant="outline" onClick={cards.refresh}>
              {t.update}
            </Button>
          )}
        </div>
      ) : (
        cards.data && (
          <>
            {cards.data.cards.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t.empty}</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {cards.data.cards.map((card) => {
                  const isSelected = toEnroll?.id === card.id
                  const isGold = card.rail === 'edahabia'
                  return (
                    <li
                      key={card.id}
                      className={`glass-panel flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl p-4 transition-all ${
                        isSelected ? 'ring-2 ring-primary border-primary/50' : ''
                      }`}
                    >
                      <div className="min-w-0 space-y-1.5">
                        <p className="flex items-center gap-2 text-sm font-extrabold">
                          <CreditCard
                            className={`size-4 shrink-0 ${isGold ? 'text-amber-500' : 'text-sky-500'}`}
                            aria-hidden="true"
                          />
                          <bdi className="truncate">{card.label}</bdi>
                        </p>

                        <p className="font-mono text-xs text-muted-foreground" dir="ltr">
                          {isGold ? `6280 •••• •••• ${card.last4}` : `CIB •••• •••• ${card.last4}`}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                          {card.ccpMasked && (
                            <span dir="ltr" className="font-mono">
                              CCP: {card.ccpMasked}
                            </span>
                          )}
                          {card.phoneMasked && (
                            <span dir="ltr" className="font-mono">
                              {card.phoneMasked}
                            </span>
                          )}
                          {card.emailMasked && (
                            <span className="inline-flex items-center gap-1" dir="ltr">
                              <Mail className="size-3 text-primary" />
                              {card.emailMasked}
                            </span>
                          )}
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                            card.enrolledAt
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : 'border-border text-muted-foreground'
                          }`}
                        >
                          {card.enrolledAt && <CheckCircle2 className="size-3" aria-hidden="true" />}
                          {card.enrolledAt ? t.active : t.inactive}
                        </span>
                      </div>

                      {card.enrolledAt ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <Button asChild variant="outline" size="sm" className="font-bold gap-1.5">
                            <Link href="/store">
                              <ShoppingBag className="size-3.5" />
                              {t.openStore}
                            </Link>
                          </Button>
                          {cards.data?.demo && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={unshieldId === card.id}
                              onClick={() => void handleUnshield(card.id)}
                              className="text-xs font-bold text-muted-foreground hover:text-destructive gap-1"
                            >
                              <Trash2 className="size-3.5" />
                              <span>{unshieldId === card.id ? t.unshielding : t.unshieldBtn}</span>
                            </Button>
                          )}
                        </div>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant={isSelected ? 'secondary' : 'default'}
                          className="font-bold"
                          onClick={() => {
                            setDone(false)
                            setPicked(card.id)
                          }}
                        >
                          {isSelected ? t.setupSelected : t.setup}
                        </Button>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}

            {toEnroll && (
              <Enrollment
                key={toEnroll.id}
                card={toEnroll}
                isAr={isAr}
                demo={cards.data.demo}
                onDone={() => {
                  setPicked('')
                  setDone(true)
                  cards.refresh()
                }}
              />
            )}

            {/* Verification Audit Log */}
            <section className="space-y-3 rounded-2xl border p-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={audit.busy}
                onClick={() => void showHistory()}
                className="gap-2 font-bold"
              >
                <History className="size-4" aria-hidden="true" />
                {audit.busy ? t.busy : t.audit}
              </Button>
              {audit.issue && (
                <p role="alert" className="text-sm text-destructive">
                  {issueText(audit.issue, isAr)}
                </p>
              )}
              {history &&
                (history.length === 0 ? (
                  <p role="status" className="text-xs text-muted-foreground">
                    {t.emptyAudit}
                  </p>
                ) : (
                  <ul className="divide-y">
                    {history.map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-wrap justify-between gap-2 py-2.5 text-xs sm:text-sm"
                      >
                        <div>
                          <p className="font-bold">
                            {auditLabels[item.status]?.[isAr ? 0 : 1]}
                          </p>
                          {item.liveness_verified && (
                            <p className="text-xs text-emerald-600 dark:text-emerald-400">
                              {t.verifiedLife}
                            </p>
                          )}
                        </div>
                        <div className="text-muted-foreground text-end">
                          <bdi>
                            {STORE_MERCHANT}
                            {item.amount_dzd != null
                              ? ` · ${formatDzd(item.amount_dzd, locale)}`
                              : ''}
                          </bdi>
                          <p className="text-xs">
                            <time dateTime={item.created_at}>
                              {new Date(item.created_at).toLocaleString(isAr ? 'ar-DZ' : 'en')}
                            </time>
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ))}
            </section>
          </>
        )
      )}
    </div>
  )
}
