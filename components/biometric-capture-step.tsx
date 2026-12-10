'use client'

import { ArrowUpRight, Camera, Timer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { type CaptureSession, useSecondsLeft } from '@/lib/biometrics/client'
import { BiometricFaceScanner } from './biometric-face-scanner'

export function CaptureStep({ session, isAr, busy, pending, onCheck }: {
  session: CaptureSession; isAr: boolean; busy: boolean; pending: boolean; onCheck: (frames?: number[][]) => Promise<void>
}) {
  const seconds = useSecondsLeft(session.expiresAt)
  const expired = seconds === 0
  let remote: URL | undefined
  if (!session.demo && session.captureUrl) {
    try { const u = new URL(session.captureUrl); if (u.protocol === 'https:' && !u.username && !u.password) remote = u }
    catch { /* Do not navigate to a malformed response. */ }
  }
  return <section className="space-y-3" aria-label={isAr ? 'التحقق بالوجه' : 'Face check'}>
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="inline-flex items-center gap-2 font-semibold"><Camera className="size-4 text-primary" aria-hidden="true" />
        {isAr ? 'التحقق بالوجه الحي' : 'Live face check'}</span>
      {!expired && <span className="inline-flex items-center gap-1 text-muted-foreground" aria-label={isAr ? 'الوقت المتبقي' : 'Time remaining'}>
        <Timer className="size-4" aria-hidden="true" /><bdi className="font-mono tabular-nums" dir="ltr">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</bdi>
      </span>}
    </div>
    {expired ? <p role="status" className="text-sm text-muted-foreground">{isAr ? 'انتهت المهلة. ابدأ محاولة جديدة.' : 'The session expired. Start a new attempt.'}</p>
      : session.demo ? <BiometricFaceScanner isAr={isAr} actions={session.actions} expiresAt={session.expiresAt}
          disabled={busy} onFrames={onCheck} />
      : remote ? <>
        <p className="text-sm leading-relaxed text-muted-foreground">{isAr
          ? 'افتح صفحة مزوّد التحقق وأكمل الفحص هناك. يعالج المزوّد لقطات الكاميرا على موقعه. اقرأ سياسة الخصوصية لديه قبل المتابعة، ثم عُد إلى هنا للتحقق من النتيجة.'
          : 'Open the verifier and complete the face check there. The verifier processes camera captures on its site. Read its privacy notice first, then return here to check the result.'}</p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><a href={remote.href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
            {isAr ? 'فتح صفحة التحقق' : 'Open verifier'} <ArrowUpRight className="size-4" aria-hidden="true" />
          </a></Button>
          <Button type="button" disabled={busy} onClick={() => void onCheck()}>
            {busy ? (isAr ? 'جارٍ التحقق…' : 'Checking…') : (isAr ? 'تحقّق من النتيجة' : 'Check result')}
          </Button>
        </div>
        <p className="break-all font-mono text-xs text-muted-foreground" dir="ltr">{remote.hostname}</p>
        {pending && <p role="status" className="text-sm text-muted-foreground">{isAr ? 'النتيجة غير جاهزة بعد. أكمل الفحص ثم أعد التحقق.' : 'The result is not ready. Finish the check, then try again.'}</p>}
      </> : <p role="alert" className="text-sm text-destructive">{isAr ? 'صفحة مزوّد التحقق غير متاحة.' : 'The verifier page is unavailable.'}</p>}
  </section>
}
