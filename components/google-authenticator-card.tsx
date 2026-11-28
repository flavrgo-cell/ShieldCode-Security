"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ShieldCheck,
  QrCode,
  KeyRound,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Trash2,
  LockKeyhole,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useI18n } from "@/lib/i18n";

interface TotpStatusPayload {
  enabled: boolean;
  pendingSetup: boolean;
  issuer: string;
  accountLabel: string;
  verifiedAt: string | null;
  backupCodesRemaining: number;
  periodSeconds: number;
  serverTimeMs: number;
}

interface TotpSetupPayload {
  ok: boolean;
  qrDataUrl: string;
  manualSecret: string;
  formattedSecret: string;
  otpauthUri: string;
  issuer: string;
  accountLabel: string;
  periodSeconds: number;
}

interface VerifySetupPayload {
  ok: boolean;
  enabled?: boolean;
  verifiedAt?: string;
  recoveryCodes?: string[];
  backupCodesRemaining?: number;
  messageAr: string;
  messageEn: string;
}

interface ChallengePayload {
  ok: boolean;
  verified: boolean;
  method: "totp" | "recovery_code" | null;
  remainingRecoveryCodes: number;
  messageAr: string;
  messageEn: string;
}

const COPY = {
  ar: {
    heading: "المصادقة الثنائية عبر Google Authenticator (TOTP)",
    subtitle:
      "أضف طبقة حماية احترافية ضد التصيد الاحتيالي وتبديل الشرائح (SIM-Swap): امسح رمز QR بتطبيق Google Authenticator على هاتفك لتوليد رمز متجدد كل 30 ثانية.",
    statusActive: "مفعّل ومؤمّن (2FA)",
    statusIdle: "خيار أمان إضافي جاهز للتفعيل",
    accountLabelInput: "اسم الحساب في Google Authenticator",
    accountPlaceholder: "bachir@shieldcode.dz",
    generateQrBtn: "توليد رمز QR والربط مع Google Authenticator",
    generatingQrBtn: "جارٍ توليد المفتاح المشفر AES-256...",
    regenerateQrBtn: "توليد مفتاح QR جديد",
    scanTitle: "الخطوة 1: امسح رمز QR بتطبيق Google Authenticator",
    scanHint:
      "افتح تطبيق Google Authenticator على هاتفك > اضغط (+) > اختر «مسح رمز QR» (أو أدخل مفتاح الإعداد يدوياً أدناه).",
    issuerLabel: "المُصدر:",
    manualKeyLabel: "مفتاح الإعداد اليدوي (Base32):",
    copyKey: "نسخ المفتاح",
    copied: "تم النسخ",
    timerLabel: "يتجدد الرمز تلقائياً خلال:",
    secondsUnit: "ث",
    confirmTitle: "الخطوة 2: أدخل الرمز المكون من 6 أرقام لتفعيل الحماية",
    otpPlaceholder: "000000",
    verifyEnableBtn: "تأكيد وتفعيل Google Authenticator الآن",
    verifyingBtn: "جارٍ التحقق...",
    recoveryTitle: "رموز الاسترداد الاحتياطية لمرة واحدة (احفظها الآن)",
    recoveryDesc:
      "تظهر هذه الرموز لمرة واحدة فقط وتُحفظ مشفرة على الخادم. استخدم أحدها إذا فقدت هاتفك:",
    copyAllCodes: "نسخ جميع الرموز",
    remainingBackupLabel: "رموز الاسترداد المتبقية:",
    verifiedSinceLabel: "مفعّل منذ:",
    challengeTitle: "اختبار التحقق اللحظي للمعاملات الحساسة (Step-Up 2FA)",
    challengeDesc:
      "جرّب إدخال الرمز الحالي من تطبيق Google Authenticator (أو أحد رموز الاسترداد) للتحقق من جاهزية الحماية ضد التصيد:",
    challengeInputPlaceholder: "رمز 6 أرقام أو XXXX-XXXX",
    challengeBtn: "فحص الرمز الآن",
    checkingChallengeBtn: "جارٍ الفحص...",
    disableSectionTitle: "تعطيل Google Authenticator",
    disablePlaceholder: "أدخل رمز 6 أرقام للتأكيد",
    disableBtn: "تعطيل الحماية",
    disablingBtn: "جارٍ التعطيل...",
  },
  en: {
    heading: "Google Authenticator 2FA (RFC 6238 TOTP)",
    subtitle:
      "Add hardware-grade anti-phishing & SIM-swap defense: scan the QR code with Google Authenticator to generate an offline 6-digit code every 30 seconds.",
    statusActive: "Active & Protected (2FA)",
    statusIdle: "Optional Security Layer Ready",
    accountLabelInput: "Account Label in Google Authenticator",
    accountPlaceholder: "bachir@shieldcode.dz",
    generateQrBtn: "Generate QR Code & Link Google Authenticator",
    generatingQrBtn: "Generating AES-256 Encrypted Secret...",
    regenerateQrBtn: "Rotate New QR Key",
    scanTitle: "Step 1: Scan QR Code in Google Authenticator",
    scanHint:
      "Open Google Authenticator on your phone > tap (+) > Scan a QR code (or copy the manual Base32 setup key below).",
    issuerLabel: "Issuer:",
    manualKeyLabel: "Manual Setup Key (Base32):",
    copyKey: "Copy Key",
    copied: "Copied",
    timerLabel: "Current code refreshes in:",
    secondsUnit: "s",
    confirmTitle: "Step 2: Enter the 6-digit Code to Activate",
    otpPlaceholder: "000000",
    verifyEnableBtn: "Verify & Activate Google Authenticator",
    verifyingBtn: "Verifying...",
    recoveryTitle: "One-Time Backup Recovery Codes (Save Now)",
    recoveryDesc:
      "Shown once and hashed server-side. Use any code if you lose access to your phone:",
    copyAllCodes: "Copy All Codes",
    remainingBackupLabel: "Remaining Backup Codes:",
    verifiedSinceLabel: "Verified Since:",
    challengeTitle: "Live Step-Up Anti-Phishing Challenge Test",
    challengeDesc:
      "Enter the live 6-digit code shown in Google Authenticator (or a recovery code) to verify instant transaction protection:",
    challengeInputPlaceholder: "6-digit code or XXXX-XXXX",
    challengeBtn: "Verify Code Now",
    checkingChallengeBtn: "Verifying...",
    disableSectionTitle: "Disable Google Authenticator",
    disablePlaceholder: "Enter 6-digit code to disable",
    disableBtn: "Disable 2FA",
    disablingBtn: "Disabling...",
  },
} as const;

export function GoogleAuthenticatorCard() {
  const { locale, dir } = useI18n();
  const isAr = locale === "ar";
  const t = COPY[locale];

  const [status, setStatus] = useState<TotpStatusPayload | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const [accountLabel, setAccountLabel] = useState("bachir@shieldcode.dz");
  const [setupData, setSetupData] = useState<TotpSetupPayload | null>(null);
  const [generating, setGenerating] = useState(false);

  const [setupOtp, setSetupOtp] = useState("");
  const [verifyingSetup, setVerifyingSetup] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedRecovery, setCopiedRecovery] = useState(false);

  const [challengeCode, setChallengeCode] = useState("");
  const [checkingChallenge, setCheckingChallenge] = useState(false);
  const [challengeResult, setChallengeResult] = useState<ChallengePayload | null>(null);

  const [disableCode, setDisableCode] = useState("");
  const [disabling, setDisabling] = useState(false);
  const [disableError, setDisableError] = useState<string | null>(null);

  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    const epoch = Math.floor(Date.now() / 1000);
    return 30 - (epoch % 30);
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const epoch = Math.floor(Date.now() / 1000);
      setSecondsLeft(30 - (epoch % 30));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch("/api/v1/security/totp", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as TotpStatusPayload;
        setStatus(data);
        if (data.accountLabel) {
          setAccountLabel(data.accountLabel);
        }
      }
    } catch {
      // ignore transient error
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleStartSetup = async () => {
    setSetupError(null);
    setGenerating(true);
    try {
      const res = await fetch("/api/v1/security/totp/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountLabel }),
      });
      const data = (await res.json()) as TotpSetupPayload;
      if (res.ok && data.ok) {
        setSetupData(data);
        setSetupOtp("");
      } else {
        setSetupError(
          isAr ? "تعذر بدء إعداد Google Authenticator." : "Unable to start TOTP setup."
        );
      }
    } catch {
      setSetupError(
        isAr ? "تعذر الاتصال بالخادم لتوليد رمز QR." : "Network error generating QR setup."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleVerifyEnable = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError(null);
    setVerifyingSetup(true);
    try {
      const res = await fetch("/api/v1/security/totp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: setupOtp }),
      });
      const data = (await res.json()) as VerifySetupPayload;
      if (res.ok && data.ok) {
        setSetupData(null);
        setSetupOtp("");
        setRecoveryCodes(data.recoveryCodes ?? []);
        setChallengeResult(null);
        await loadStatus();
      } else {
        setSetupError(isAr ? data.messageAr : data.messageEn);
      }
    } catch {
      setSetupError(
        isAr ? "تعذر التحقق من الرمز الآن." : "Unable to verify setup code."
      );
    } finally {
      setVerifyingSetup(false);
    }
  };

  const handleChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    setChallengeResult(null);
    setCheckingChallenge(true);
    try {
      const res = await fetch("/api/v1/security/totp/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: challengeCode,
          actionLabel: isAr ? "تصديق معاملة حساسة" : "Sensitive Transaction Step-Up",
        }),
      });
      const data = (await res.json()) as ChallengePayload;
      setChallengeResult(data);
      if (data.ok && data.method === "recovery_code") {
        await loadStatus();
      }
    } catch {
      setChallengeResult({
        ok: false,
        verified: false,
        method: null,
        remainingRecoveryCodes: status?.backupCodesRemaining ?? 0,
        messageAr: "تعذر الاتصال بالخادم لفحص الرمز.",
        messageEn: "Could not reach server to check code.",
      });
    } finally {
      setCheckingChallenge(false);
    }
  };

  const handleDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    setDisableError(null);
    setDisabling(true);
    try {
      const res = await fetch("/api/v1/security/totp", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: disableCode }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setDisableCode("");
        setRecoveryCodes([]);
        setChallengeResult(null);
        await loadStatus();
      } else {
        setDisableError(isAr ? data.messageAr : data.messageEn);
      }
    } catch {
      setDisableError(
        isAr ? "تعذر تعطيل الحماية الآن." : "Unable to disable 2FA right now."
      );
    } finally {
      setDisabling(false);
    }
  };

  const copyText = async (val: string, kind: "secret" | "recovery") => {
    try {
      await navigator.clipboard.writeText(val);
      if (kind === "secret") {
        setCopiedSecret(true);
        setTimeout(() => setCopiedSecret(false), 1800);
      } else {
        setCopiedRecovery(true);
        setTimeout(() => setCopiedRecovery(false), 1800);
      }
    } catch {
      // clipboard fallback ignored
    }
  };

  const progressPct = Math.round((secondsLeft / 30) * 100);

  return (
    <section dir={dir} className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-2">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 dark:border-white/10 pb-5">
          <div className="flex items-start gap-3.5 max-w-2xl">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 border border-primary/30 text-primary dark:text-secondary-aqua">
              <QrCode className="size-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-foreground">
                {t.heading}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {t.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge
              className={
                status?.enabled
                  ? "bg-success/15 text-success border border-success/30"
                  : "bg-primary/10 text-primary dark:text-secondary-aqua border border-primary/25"
              }
            >
              <ShieldCheck className="size-3.5 me-1.5" />
              {loadingStatus
                ? "..."
                : status?.enabled
                ? t.statusActive
                : t.statusIdle}
            </Badge>
          </div>
        </div>

        {/* STATE 1: Not Enabled and Not Scanning Yet */}
        {!status?.enabled && !setupData && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
            <div className="md:col-span-5 flex flex-col gap-1.5">
              <label
                htmlFor="totp-account-label"
                className="text-xs font-bold text-foreground"
              >
                {t.accountLabelInput}
              </label>
              <Input
                id="totp-account-label"
                type="text"
                dir="ltr"
                value={accountLabel}
                onChange={(e) => setAccountLabel(e.target.value)}
                placeholder={t.accountPlaceholder}
              />
            </div>

            <div className="md:col-span-7">
              <Button
                type="button"
                onClick={handleStartSetup}
                disabled={generating}
                className="min-h-[46px] w-full bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
              >
                {generating ? (
                  <Spinner className="size-4" />
                ) : (
                  <QrCode className="size-4" />
                )}
                <span>{generating ? t.generatingQrBtn : t.generateQrBtn}</span>
              </Button>
            </div>

            {setupError && (
              <div className="md:col-span-12 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs font-bold text-destructive flex items-center gap-2">
                <AlertTriangle className="size-4 shrink-0" />
                <span>{setupError}</span>
              </div>
            )}
          </div>
        )}

        {/* STATE 2: QR Setup & 6-Digit Activation */}
        {!status?.enabled && setupData && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* QR & Manual Key */}
            <div className="lg:col-span-6 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-foreground">
                  {t.scanTitle}
                </h3>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleStartSetup}
                  disabled={generating}
                  className="text-xs gap-1"
                >
                  <RefreshCw className="size-3.5" />
                  <span>{t.regenerateQrBtn}</span>
                </Button>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {t.scanHint}
              </p>

              <div className="flex flex-col sm:flex-row items-center gap-5">
                <div className="rounded-2xl bg-white p-3 border border-border shadow-sm shrink-0">
                  <img
                    src={setupData.qrDataUrl}
                    alt="Google Authenticator QR Code"
                    width={180}
                    height={180}
                    className="block rounded-lg"
                  />
                </div>

                <div className="flex-1 w-full flex flex-col gap-3">
                  <div className="text-xs text-muted-foreground">
                    <span className="font-bold text-foreground me-1.5">
                      {t.issuerLabel}
                    </span>
                    <span dir="ltr" className="font-mono">
                      {setupData.issuer} ({setupData.accountLabel})
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-bold text-foreground">
                      {t.manualKeyLabel}
                    </span>
                    <div className="flex items-center gap-2">
                      <code
                        dir="ltr"
                        className="flex-1 rounded-xl border border-border bg-background/80 px-3 py-2 font-mono text-xs font-bold text-foreground tracking-wider break-all"
                      >
                        {setupData.formattedSecret}
                      </code>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => copyText(setupData.manualSecret, "secret")}
                        className="shrink-0 gap-1 text-xs"
                      >
                        {copiedSecret ? (
                          <Check className="size-3.5 text-success" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                        <span>{copiedSecret ? t.copied : t.copyKey}</span>
                      </Button>
                    </div>
                  </div>

                  {/* Live 30-Second TOTP Window Bar */}
                  <div className="flex flex-col gap-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 text-muted-foreground font-semibold">
                        <Clock className="size-3.5 text-primary" />
                        {t.timerLabel}
                      </span>
                      <span className="font-mono font-extrabold tabular-nums text-primary dark:text-secondary-aqua">
                        {secondsLeft}
                        {t.secondsUnit}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary transition-[width] duration-700 ease-linear"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Verify 6-Digit Form */}
            <form
              onSubmit={handleVerifyEnable}
              className="lg:col-span-6 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-5 flex flex-col gap-4"
            >
              <div className="flex items-center gap-2">
                <KeyRound className="size-4 text-primary shrink-0" />
                <h3 className="text-sm font-extrabold text-foreground">
                  {t.confirmTitle}
                </h3>
              </div>

              <Input
                type="text"
                inputMode="numeric"
                dir="ltr"
                maxLength={8}
                required
                value={setupOtp}
                onChange={(e) => setSetupOtp(e.target.value)}
                placeholder={t.otpPlaceholder}
                className="font-mono text-center text-lg tracking-[0.35em] font-extrabold h-12"
              />

              <Button
                type="submit"
                disabled={verifyingSetup || setupOtp.trim().length < 6}
                className="min-h-[46px] w-full bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
              >
                {verifyingSetup ? (
                  <Spinner className="size-4" />
                ) : (
                  <ShieldCheck className="size-4" />
                )}
                <span>{verifyingSetup ? t.verifyingBtn : t.verifyEnableBtn}</span>
              </Button>

              {setupError && (
                <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs font-bold text-destructive flex items-start gap-2">
                  <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                  <span>{setupError}</span>
                </div>
              )}
            </form>
          </div>
        )}

        {/* STATE 3: Active & Protected */}
        {status?.enabled && (
          <div className="flex flex-col gap-5">
            {/* One-Time Recovery Codes Banner (Right after activation) */}
            {recoveryCodes.length > 0 && (
              <div className="rounded-2xl border border-success/40 bg-success/10 p-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-success font-extrabold text-sm">
                    <CheckCircle2 className="size-4 shrink-0" />
                    <span>{t.recoveryTitle}</span>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => copyText(recoveryCodes.join("\n"), "recovery")}
                    className="gap-1.5 text-xs bg-background/80"
                  >
                    {copiedRecovery ? (
                      <Check className="size-3.5 text-success" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                    <span>{copiedRecovery ? t.copied : t.copyAllCodes}</span>
                  </Button>
                </div>
                <p className="text-xs text-foreground/80">{t.recoveryDesc}</p>
                <div
                  dir="ltr"
                  className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1"
                >
                  {recoveryCodes.map((rc) => (
                    <code
                      key={rc}
                      className="rounded-xl border border-success/30 bg-background/90 px-3 py-2 text-center font-mono text-xs font-extrabold text-foreground"
                    >
                      {rc}
                    </code>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Live Step-Up Verification Tester */}
              <form
                onSubmit={handleChallenge}
                className="lg:col-span-7 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-5 flex flex-col gap-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <LockKeyhole className="size-4 text-primary shrink-0" />
                    <h3 className="text-sm font-extrabold text-foreground">
                      {t.challengeTitle}
                    </h3>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums text-primary dark:text-secondary-aqua">
                    {secondsLeft}
                    {t.secondsUnit}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t.challengeDesc}
                </p>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Input
                    type="text"
                    dir="ltr"
                    maxLength={12}
                    required
                    value={challengeCode}
                    onChange={(e) => setChallengeCode(e.target.value)}
                    placeholder={t.challengeInputPlaceholder}
                    className="font-mono text-center text-base font-bold flex-1"
                  />
                  <Button
                    type="submit"
                    disabled={checkingChallenge || challengeCode.trim().length < 6}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 shrink-0"
                  >
                    {checkingChallenge ? (
                      <Spinner className="size-4" />
                    ) : (
                      <ShieldCheck className="size-4" />
                    )}
                    <span>
                      {checkingChallenge ? t.checkingChallengeBtn : t.challengeBtn}
                    </span>
                  </Button>
                </div>

                {challengeResult && (
                  <div
                    className={`rounded-xl border p-3 text-xs font-bold flex items-start gap-2 ${
                      challengeResult.ok
                        ? "border-success/40 bg-success/10 text-success"
                        : "border-destructive/40 bg-destructive/10 text-destructive"
                    }`}
                  >
                    {challengeResult.ok ? (
                      <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                    )}
                    <span>
                      {isAr ? challengeResult.messageAr : challengeResult.messageEn}
                    </span>
                  </div>
                )}
              </form>

              {/* Status Details & Safe Disable */}
              <form
                onSubmit={handleDisable}
                className="lg:col-span-5 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-5 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-muted-foreground">
                    {t.remainingBackupLabel}
                  </span>
                  <span className="font-mono font-extrabold text-foreground">
                    {status.backupCodesRemaining} / 8
                  </span>
                </div>

                {status.verifiedAt && (
                  <div className="flex items-center justify-between text-xs border-b border-border/60 dark:border-white/10 pb-3">
                    <span className="font-bold text-muted-foreground">
                      {t.verifiedSinceLabel}
                    </span>
                    <span className="font-mono text-foreground" dir="ltr">
                      {new Date(status.verifiedAt).toLocaleDateString()}
                    </span>
                  </div>
                )}

                <span className="text-xs font-bold text-foreground pt-1">
                  {t.disableSectionTitle}
                </span>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={9}
                    required
                    value={disableCode}
                    onChange={(e) => setDisableCode(e.target.value)}
                    placeholder={t.disablePlaceholder}
                    className="font-mono text-xs flex-1"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    disabled={disabling || disableCode.trim().length < 6}
                    className="border-destructive/40 text-destructive hover:bg-destructive/10 gap-1.5 shrink-0"
                  >
                    {disabling ? (
                      <Spinner className="size-3.5" />
                    ) : (
                      <Trash2 className="size-3.5" />
                    )}
                    <span>{disabling ? t.disablingBtn : t.disableBtn}</span>
                  </Button>
                </div>

                {disableError && (
                  <p className="text-xs font-bold text-destructive">{disableError}</p>
                )}
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
