'use client'

import { useSearchParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle, XCircle, AlertTriangle, Clock, Shield } from 'lucide-react'
import { VectorUserAvatar } from '@/components/vector-graphics'
import { Spinner } from '@/components/ui/spinner'
import { LanguageSwitcher } from '@/components/language-switcher'
import { ThemeToggle } from '@/components/theme-toggle'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'

interface TransactionDetails {
  id: string
  amount: number
  currency: string
  merchant_name: string
  account_id: string
  selfie_url: string
  status: string
  expires_at: string
  anti_phishing_code: string
  owner_name: string
}

type VerifyStatus = 'loading' | 'confirm' | 'approved' | 'rejected' | 'expired' | 'error' | 'already_processed'

const COPY = {
  ar: {
    brand: 'بوابة SecurePay الآمنة',
    invalidLink: 'رابط التحقق غير صالح',
    loadFailed: 'تعذر تحميل تفاصيل المعاملة',
    verifyFailed: 'فشلت عملية التحقق',
    loadingText: 'جارٍ تحميل تفاصيل المعاملة...',
    errorTitle: 'خطأ في التحقق',
    returnHome: 'العودة إلى الرئيسية',
    expiredTitle: 'انتهت صلاحية الرابط',
    expiredDesc: 'انتهت صلاحية رابط التحقق هذا. لأسباب أمنية، تبقى روابط التحقق صالحة لمدة 15 دقيقة فقط.',
    alreadyApprovedTitle: 'تمت الموافقة مسبقاً',
    alreadyRejectedTitle: 'تم الرفض مسبقاً',
    alreadyApprovedDesc: 'تمت الموافقة على هذه المعاملة مسبقاً.',
    alreadyRejectedDesc: 'تم رفض هذه المعاملة مسبقاً.',
    approvedTitle: 'تمت الموافقة على الدفع',
    approvedDesc: 'لقد وافقت على هذه العملية بنجاح. سيتم الآن تنفيذ المعاملة.',
    rejectedTitle: 'تم رفض الدفع',
    rejectedDesc: 'لقد رفضت طلب الدفع هذا. تم إلغاء المعاملة وإشعار مقدم الطلب.',
    verifyTitle: 'تأكيد عملية الدفع',
    verifyDesc: 'راجع التفاصيل أدناه ثم قم بالموافقة على الدفع أو رفضه',
    merchant: 'التاجر / المتجر',
    account: 'الحساب',
    antiPhishingLabel: 'رمز الحماية الشخصي الخاص بك (Anti-Phishing)',
    antiPhishingHint: 'تأكد من مطابقة هذا الرمز للرمز المسجل لديك',
    requesterPhoto: 'صورة مقدم الطلب:',
    requesterAlt: 'صورة مقدم الطلب',
    processing: 'جارٍ التنفيذ...',
    reject: 'رفض العملية',
    approve: 'موافقة وتأكيد',
    footerWarning: 'إذا لم تقم بطلب هذه العملية أو لم تتعرف على الشخص في الصورة، اضغط على «رفض العملية».',
  },
  en: {
    brand: 'SecurePay Gateway',
    invalidLink: 'Invalid verification link',
    loadFailed: 'Failed to load transaction',
    verifyFailed: 'Verification failed',
    loadingText: 'Loading transaction details...',
    errorTitle: 'Verification Error',
    returnHome: 'Return to Home',
    expiredTitle: 'Link Expired',
    expiredDesc: 'This verification link has expired. For security, verification links are only valid for 15 minutes.',
    alreadyApprovedTitle: 'Already Approved',
    alreadyRejectedTitle: 'Already Rejected',
    alreadyApprovedDesc: 'This transaction has already been approved.',
    alreadyRejectedDesc: 'This transaction has already been rejected.',
    approvedTitle: 'Payment Approved',
    approvedDesc: 'You have successfully approved this payment. The transaction will now be processed.',
    rejectedTitle: 'Payment Rejected',
    rejectedDesc: 'You have rejected this payment request. The transaction has been cancelled and the requester has been notified.',
    verifyTitle: 'Verify Payment',
    verifyDesc: 'Review the details below and confirm or reject this payment',
    merchant: 'Merchant',
    account: 'Account',
    antiPhishingLabel: 'Your Anti-Phishing Code',
    antiPhishingHint: 'Verify this matches your registered code',
    requesterPhoto: 'Photo of requester:',
    requesterAlt: 'Requester photo',
    processing: 'Processing...',
    reject: 'Reject',
    approve: 'Approve',
    footerWarning: "If you did not initiate this payment or don't recognize the person in the photo, click Reject.",
  },
} as const

function VerifyTopBar({ brand }: { brand: string }) {
  return (
    <header className="w-full border-b bg-card/80 backdrop-blur-sm">
      <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-primary/10">
            <Shield className="size-5 text-primary" />
          </div>
          <span className="font-semibold text-sm text-foreground">{brand}</span>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}

export function VerifyContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const token = searchParams.get('token')
  const { locale, dir } = useI18n()
  const t = COPY[locale]

  const [status, setStatus] = useState<VerifyStatus>('loading')
  const [transaction, setTransaction] = useState<TransactionDetails | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  useEffect(() => {
    if (!token) {
      setError(t.invalidLink)
      setStatus('error')
      return
    }

    const controller = new AbortController()

    const fetchTransaction = async () => {
      try {
        const response = await fetch(`/api/verify?token=${encodeURIComponent(token)}`, {
          signal: controller.signal,
        })
        const data = await response.json()
        if (controller.signal.aborted) return

        if (!response.ok) {
          if (data.status === 'expired') {
            setStatus('expired')
          } else if (data.status === 'approved' || data.status === 'rejected') {
            setStatus('already_processed')
            setTransaction(data.transaction)
          } else {
            setError(data.error || t.loadFailed)
            setStatus('error')
          }
          return
        }

        setTransaction(data.transaction)
        setStatus('confirm')
      } catch (err) {
        if ((err as Error)?.name === 'AbortError' || controller.signal.aborted) {
          return
        }
        setError(t.loadFailed)
        setStatus('error')
      }
    }

    fetchTransaction()

    return () => controller.abort()
  }, [token, t.invalidLink, t.loadFailed])

  const handleVerify = async (verifyAction: 'approve' | 'reject') => {
    if (!token) return

    setIsProcessing(true)
    try {
      const response = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, action: verifyAction })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || t.verifyFailed)
      }

      setStatus(verifyAction === 'approve' ? 'approved' : 'rejected')
    } catch (err) {
      setError(err instanceof Error ? err.message : t.verifyFailed)
      setStatus('error')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div dir={dir} className="min-h-screen flex flex-col bg-gradient-to-b from-background to-muted/30">
      <VerifyTopBar brand={t.brand} />

      <main className="flex-1 flex items-center justify-center p-4">
        {status === 'loading' && (
          <Card className="w-full max-w-md">
            <CardContent className="flex flex-col items-center gap-4 py-12">
              <Spinner className="size-8 text-primary" />
              <p className="text-muted-foreground">{t.loadingText}</p>
            </CardContent>
          </Card>
        )}

        {status === 'error' && (
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="mx-auto size-16 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="size-8 text-destructive" />
              </div>
              <CardTitle>{t.errorTitle}</CardTitle>
              <CardDescription>{error}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => router.push('/')} className="w-full">
                {t.returnHome}
              </Button>
            </CardContent>
          </Card>
        )}

        {status === 'expired' && (
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="mx-auto size-16 bg-tertiary-amber/15 rounded-full flex items-center justify-center mb-4">
                <Clock className="size-8 text-tertiary-amber" />
              </div>
              <CardTitle>{t.expiredTitle}</CardTitle>
              <CardDescription>{t.expiredDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => router.push('/')} className="w-full">
                {t.returnHome}
              </Button>
            </CardContent>
          </Card>
        )}

        {status === 'already_processed' && (
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div
                className={cn(
                  'mx-auto size-16 rounded-full flex items-center justify-center mb-4',
                  transaction?.status === 'approved' ? 'bg-success/15' : 'bg-destructive/15'
                )}
              >
                {transaction?.status === 'approved' ? (
                  <CheckCircle className="size-8 text-success" />
                ) : (
                  <XCircle className="size-8 text-destructive" />
                )}
              </div>
              <CardTitle>
                {transaction?.status === 'approved' ? t.alreadyApprovedTitle : t.alreadyRejectedTitle}
              </CardTitle>
              <CardDescription>
                {transaction?.status === 'approved' ? t.alreadyApprovedDesc : t.alreadyRejectedDesc}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => router.push('/')} className="w-full">
                {t.returnHome}
              </Button>
            </CardContent>
          </Card>
        )}

        {status === 'approved' && (
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="mx-auto size-16 bg-success/15 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="size-8 text-success" />
              </div>
              <CardTitle className="text-success">{t.approvedTitle}</CardTitle>
              <CardDescription>{t.approvedDesc}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {transaction && (
                <div className="bg-muted p-4 rounded-lg text-center">
                  <p className="text-2xl font-bold tabular-nums">
                    {transaction.amount.toFixed(2)} {transaction.currency}
                  </p>
                  <p className="text-sm text-muted-foreground">{transaction.merchant_name}</p>
                </div>
              )}
              <Button onClick={() => router.push('/')} className="w-full">
                {t.returnHome}
              </Button>
            </CardContent>
          </Card>
        )}

        {status === 'rejected' && (
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="mx-auto size-16 bg-destructive/15 rounded-full flex items-center justify-center mb-4">
                <XCircle className="size-8 text-destructive" />
              </div>
              <CardTitle className="text-destructive">{t.rejectedTitle}</CardTitle>
              <CardDescription>{t.rejectedDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => router.push('/')} className="w-full">
                {t.returnHome}
              </Button>
            </CardContent>
          </Card>
        )}

        {status === 'confirm' && (
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="mx-auto size-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                <Shield className="size-8 text-primary" />
              </div>
              <CardTitle>{t.verifyTitle}</CardTitle>
              <CardDescription>{t.verifyDesc}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {transaction && (
                <>
                  <div className="bg-muted p-4 rounded-lg text-center">
                    <p className="text-3xl font-bold tabular-nums">{transaction.amount.toFixed(2)}</p>
                    <p className="text-sm text-muted-foreground">{transaction.currency}</p>
                  </div>

                  <div className="flex flex-col gap-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{t.merchant}</span>
                      <span className="font-medium">{transaction.merchant_name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{t.account}</span>
                      <span className="font-mono" dir="ltr">{transaction.account_id}</span>
                    </div>
                  </div>

                  <div className="bg-success/10 border-2 border-success/30 p-4 rounded-lg text-center">
                    <p className="text-xs text-muted-foreground mb-1">{t.antiPhishingLabel}</p>
                    <p className="font-mono text-xl font-bold text-success">{transaction.anti_phishing_code}</p>
                    <p className="text-xs text-muted-foreground mt-2">{t.antiPhishingHint}</p>
                  </div>

                  <div className="flex flex-col gap-2">
                    <p className="text-sm text-muted-foreground text-center">{t.requesterPhoto}</p>
                    <div className="flex justify-center">
                      {transaction.selfie_url ? (
                        <img
                          src={transaction.selfie_url}
                          alt={t.requesterAlt}
                          className="size-32 object-cover rounded-xl border-2 border-primary/30 shadow-retina-card"
                        />
                      ) : (
                        <VectorUserAvatar className="size-32 rounded-xl ring-1 ring-primary/20 dark:ring-white/10 shadow-retina-card" />
                      )}
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <Button
                      variant="outline"
                      className="flex-1 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive bg-transparent"
                      onClick={() => handleVerify('reject')}
                      disabled={isProcessing}
                    >
                      {isProcessing ? t.processing : t.reject}
                    </Button>
                    <Button
                      className="flex-1 bg-success text-white hover:bg-success/90"
                      onClick={() => handleVerify('approve')}
                      disabled={isProcessing}
                    >
                      {isProcessing ? t.processing : t.approve}
                    </Button>
                  </div>

                  <p className="text-xs text-center text-muted-foreground">{t.footerWarning}</p>
                </>
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
