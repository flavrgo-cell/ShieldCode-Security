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
  Smartphone,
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
  messageAr?: string;
  messageEn?: string;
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

const normalizeDigits = (val: string) =>
  val.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (c) =>
    String(c.charCodeAt(0) - (c < "\u06f0" ? 0x660 : 0x6f0))
  );

const COPY = {
  ar: {
    heading: "المصادقة الثنائية عبر Google Authenticator (2FA)",
    subtitle:
      "اربط حسابك بتطبيق Google Authenticator لتوليد رمز أمان متجدد كل 30 ثانية بدون إنترنت (RFC 6238).",
    statusActive: "مفعّل ومؤمّن",
    statusIdle: "غير مفعّل بعد",
    accountLabelInput: "اسم الحساب الظاهر داخل التطبيق",
    accountPlaceholder: "hichem@shieldcode.dz",
    generateQrBtn: "بدء الربط وتوليد رمز QR",
    generatingQrBtn: "جارٍ توليد المفتاح المشفر...",
    regenerateQrBtn: "مفتاح جديد",
    cancelSetupBtn: "إلغاء",
    scanTitle: "الخطوة 1: أضف الحساب في Google Authenticator",
    scanHint:
      "امسح رمز QR من هاتف آخر، أو اضغط الزر أدناه لفتحه مباشرة في التطبيق على نفس الهاتف، أو انسخ المفتاح اليدوي:",
    openAppDirect: "فتح مباشر في Google Authenticator",
    manualKeyLabel: "مفتاح الإعداد اليدوي (Base32):",
    copyKey: "نسخ",
    copied: "تم النسخ",
    timerLabel: "يتجدد الرمز خلال:",
    secondsUnit: "ث",
    confirmTitle: "الخطوة 2: أدخل الرمز ذو الـ 6 أرقام من التطبيق",
    otpPlaceholder: "000000",
    verifyEnableBtn: "تأكيد وتفعيل Google 2FA",
    verifyingBtn: "جارٍ التحقق...",
    recoveryTitle: "رموز الاسترداد الاحتياطية (احفظها الآن — تظهر مرة واحدة)",
    recoveryDesc:
      "استخدم أحد هذه الرموز إذا فقدت هاتفك. كل رمز صالح لمرة واحدة فقط:",
    copyAllCodes: "نسخ الرموز",
    remainingBackupLabel: "رموز الاسترداد المتبقية",
    verifiedSinceLabel: "مفعّل منذ",
    challengeTitle: "اختبار التحقق اللحظي (Step-Up 2FA)",
    challengeDesc:
      "أدخل الرمز الحالي من Google Authenticator (أو رمز استرداد) للتأكد من أن الحماية تعمل بنجاح:",
    challengeInputPlaceholder: "6 أرقام أو XXXX-XXXX",
    challengeBtn: "تحقق من الرمز",
    checkingChallengeBtn: "جارٍ الفحص...",
    disableSectionTitle: "تعطيل Google Authenticator",
    disablePlaceholder: "أدخل رمز 6 أرقام للتأكيد",
    disableBtn: "تعطيل",
    disablingBtn: "جارٍ التعطيل...",
  },
  en: {
    heading: "Google Authenticator 2FA (RFC 6238 TOTP)",
    subtitle:
      "Link Google Authenticator to generate an offline 6-digit security code every 30 seconds against phishing & SIM-swap.",
    statusActive: "Active & Protected",
    statusIdle: "Not Enabled Yet",
    accountLabelInput: "Account Label in Authenticator",
    accountPlaceholder: "hichem@shieldcode.dz",
    generateQrBtn: "Start Setup & Generate QR Code",
    generatingQrBtn: "Generating AES-256 Secret...",
    regenerateQrBtn: "Rotate Key",
    cancelSetupBtn: "Cancel",
    scanTitle: "Step 1: Add Account to Google Authenticator",
    scanHint:
      "Scan the QR code from another device, tap below to open directly on this phone, or copy the manual setup key:",
    openAppDirect: "Open Directly in Google Authenticator",
    manualKeyLabel: "Manual Setup Key (Base32):",
    copyKey: "Copy",
    copied: "Copied",
    timerLabel: "Code refreshes in:",
    secondsUnit: "s",
    confirmTitle: "Step 2: Enter the 6-Digit Code from the App",
    otpPlaceholder: "000000",
    verifyEnableBtn: "Verify & Activate Google 2FA",
    verifyingBtn: "Verifying...",
    recoveryTitle: "One-Time Recovery Codes (Save Now — Shown Once)",
    recoveryDesc:
      "Use any code below if you lose access to your phone. Each code works once:",
    copyAllCodes: "Copy All",
    remainingBackupLabel: "Backup Codes Remaining",
    verifiedSinceLabel: "Verified Since",
    challengeTitle: "Live Step-Up Verification Test",
    challengeDesc:
      "Enter the current 6-digit code from Google Authenticator (or a recovery code) to test protection:",
    challengeInputPlaceholder: "6 digits or XXXX-XXXX",
    challengeBtn: "Verify Code",
    checkingChallengeBtn: "Checking...",
    disableSectionTitle: "Disable Google Authenticator",
    disablePlaceholder: "Enter 6-digit code",
    disableBtn: "Disable",
    disablingBtn: "Disabling...",
  },
} as const;

export function GoogleAuthenticatorCard({
  embedded = false,
  onStatusChange,
}: {
  embedded?: boolean;
  onStatusChange?: (enabled: boolean) => void;
}) {
  const { locale, dir } = useI18n();
  const isAr = locale === "ar";
  const t = COPY[locale];

  const [status, setStatus] = useState<TotpStatusPayload | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const [accountLabel, setAccountLabel] = useState("hichem@shieldcode.dz");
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

  // Hydration-safe 30s countdown (never computes Date.now() during SSR)
  const [secondsLeft, setSecondsLeft] = useState<number>(30);

  useEffect(() => {
    const syncClock = () => {
      const epoch = Math.floor(Date.now() / 1000);
      setSecondsLeft(30 - (epoch % 30));
    };
    syncClock();
    const timer = window.setInterval(syncClock, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch("/api/v1/security/totp", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as TotpStatusPayload;
        setStatus(data);
        onStatusChange?.(data.enabled);
        if (data.accountLabel && data.accountLabel !== "bachir@shieldcode.dz") {
          setAccountLabel(data.accountLabel);
        }
      }
    } catch {
      // ignore transient error
    } finally {
      setLoadingStatus(false);
    }
  }, [onStatusChange]);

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
        body: JSON.stringify({ accountLabel: accountLabel.trim() || "hichem@shieldcode.dz" }),
      });
      const data = (await res.json()) as TotpSetupPayload;
      if (res.ok && data.ok) {
        setSetupData(data);
        setSetupOtp("");
      } else {
        setSetupError(
          (isAr ? data.messageAr : data.messageEn) ||
            (isAr ? "تعذر بدء إعداد Google Authenticator." : "Unable to start TOTP setup.")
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
        body: JSON.stringify({ code: normalizeDigits(setupOtp).replace(/\D/g, "") }),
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
          code: normalizeDigits(challengeCode).trim(),
          actionLabel: isAr ? "تصديق معاملة حساسة" : "Sensitive Transaction Step-Up",
        }),
      });
      const data = (await res.json()) as ChallengePayload;
      setChallengeResult(data);
      if (data.ok) {
        setChallengeCode("");
        if (data.method === "recovery_code") {
          await loadStatus();
        }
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
        body: JSON.stringify({ code: normalizeDigits(disableCode).trim() }),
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

  const body = (
    <div dir={dir} className="glass-panel rounded-3xl p-5 sm:p-7 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 dark:border-white/10 pb-4">
        <div className="flex items-start gap-3 max-w-2xl">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/15 border border-primary/25 text-primary dark:text-secondary-aqua">
            <QrCode className="size-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-foreground">
              {t.heading}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {t.subtitle}
            </p>
          </div>
        </div>

        <Badge
          className={
            status?.enabled
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
              : "bg-muted text-muted-foreground border border-border"
          }
        >
          <ShieldCheck className="size-3.5 me-1.5" />
          {loadingStatus ? "..." : status?.enabled ? t.statusActive : t.statusIdle}
        </Badge>
      </div>

      {/* STATE 1: Not Enabled & Not Scanning Yet */}
      {!status?.enabled && !setupData && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-6 flex flex-col gap-1.5">
            <label htmlFor="totp-account-label" className="text-xs font-bold text-foreground">
              {t.accountLabelInput}
            </label>
            <Input
              id="totp-account-label"
              type="text"
              dir="ltr"
              value={accountLabel}
              onChange={(e) => setAccountLabel(e.target.value)}
              placeholder={t.accountPlaceholder}
              className="h-11"
            />
          </div>

          <div className="md:col-span-6">
            <Button
              type="button"
              onClick={handleStartSetup}
              disabled={generating}
              className="min-h-11 w-full bg-primary text-primary-foreground hover:bg-primary/90 gap-2 font-bold"
            >
              {generating ? <Spinner className="size-4" /> : <QrCode className="size-4" />}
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

      {/* STATE 2: Clean 2-Step QR + Mobile Direct Open + 6-Digit Activation */}
      {!status?.enabled && setupData && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Step 1: QR / Direct Phone Link / Manual Key */}
          <div className="lg:col-span-7 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-foreground">{t.scanTitle}</h3>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleStartSetup}
                  disabled={generating}
                  className="text-xs gap-1 h-8"
                >
                  <RefreshCw className="size-3.5" />
                  <span>{t.regenerateQrBtn}</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSetupData(null);
                    setSetupOtp("");
                    setSetupError(null);
                  }}
                  className="text-xs text-muted-foreground h-8"
                >
                  {t.cancelSetupBtn}
                </Button>
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">{t.scanHint}</p>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="rounded-2xl bg-white p-2.5 border border-border shadow-sm shrink-0">
                <img
                  src={setupData.qrDataUrl}
                  alt="Google Authenticator QR Code"
                  width={168}
                  height={168}
                  className="block rounded-lg"
                />
              </div>

              <div className="flex-1 w-full flex flex-col gap-3">
                {/* 1-Tap Direct Mobile Deep Link */}
                <Button
                  asChild
                  type="button"
                  variant="outline"
                  className="w-full justify-center gap-2 border-primary/40 text-primary hover:bg-primary/10 font-bold text-xs min-h-10"
                >
                  <a href={setupData.otpauthUri}>
                    <Smartphone className="size-4 shrink-0" />
                    <span>{t.openAppDirect}</span>
                  </a>
                </Button>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-foreground">{t.manualKeyLabel}</span>
                  <div className="flex items-center gap-2">
                    <code
                      dir="ltr"
                      className="flex-1 rounded-xl border border-border bg-background/80 px-3 py-2 font-mono text-[11px] font-bold text-foreground tracking-wider break-all"
                    >
                      {setupData.formattedSecret}
                    </code>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => copyText(setupData.manualSecret, "secret")}
                      className="shrink-0 gap-1 text-xs h-9"
                    >
                      {copiedSecret ? (
                        <Check className="size-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                      <span>{copiedSecret ? t.copied : t.copyKey}</span>
                    </Button>
                  </div>
                </div>

                {/* Live 30s Countdown Bar */}
                <div className="flex flex-col gap-1">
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

          {/* Step 2: 6-Digit Activation Form */}
          <form
            onSubmit={handleVerifyEnable}
            className="lg:col-span-5 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-4 sm:p-5 flex flex-col gap-4"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="size-4 text-primary shrink-0" />
              <h3 className="text-sm font-extrabold text-foreground">{t.confirmTitle}</h3>
            </div>

            <Input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              dir="ltr"
              maxLength={6}
              required
              value={setupOtp}
              onChange={(e) =>
                setSetupOtp(normalizeDigits(e.target.value).replace(/\D/g, "").slice(0, 6))
              }
              placeholder={t.otpPlaceholder}
              className="font-mono text-center text-xl tracking-[0.35em] font-extrabold h-12"
            />

            <Button
              type="submit"
              disabled={verifyingSetup || setupOtp.length !== 6}
              className="min-h-11 w-full bg-primary text-primary-foreground hover:bg-primary/90 gap-2 font-bold"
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
          {recoveryCodes.length > 0 && (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-extrabold text-sm">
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
                    <Check className="size-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  <span>{copiedRecovery ? t.copied : t.copyAllCodes}</span>
                </Button>
              </div>
              <p className="text-xs text-foreground/80">{t.recoveryDesc}</p>
              <div dir="ltr" className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {recoveryCodes.map((rc) => (
                  <code
                    key={rc}
                    className="rounded-xl border border-emerald-500/30 bg-background/90 px-3 py-2 text-center font-mono text-xs font-extrabold text-foreground"
                  >
                    {rc}
                  </code>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Live Step-Up Test */}
            <form
              onSubmit={handleChallenge}
              className="lg:col-span-7 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-4 sm:p-5 flex flex-col gap-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <LockKeyhole className="size-4 text-primary shrink-0" />
                  <h3 className="text-sm font-extrabold text-foreground">{t.challengeTitle}</h3>
                </div>
                <span className="font-mono text-xs font-bold tabular-nums text-primary dark:text-secondary-aqua">
                  {secondsLeft}
                  {t.secondsUnit}
                </span>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">{t.challengeDesc}</p>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <Input
                  type="text"
                  dir="ltr"
                  maxLength={12}
                  required
                  value={challengeCode}
                  onChange={(e) => setChallengeCode(normalizeDigits(e.target.value))}
                  placeholder={t.challengeInputPlaceholder}
                  className="font-mono text-center text-base font-bold flex-1 h-11"
                />
                <Button
                  type="submit"
                  disabled={checkingChallenge || challengeCode.trim().length < 6}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 shrink-0 min-h-11 font-bold"
                >
                  {checkingChallenge ? (
                    <Spinner className="size-4" />
                  ) : (
                    <ShieldCheck className="size-4" />
                  )}
                  <span>{checkingChallenge ? t.checkingChallengeBtn : t.challengeBtn}</span>
                </Button>
              </div>

              {challengeResult && (
                <div
                  className={`rounded-xl border p-3 text-xs font-bold flex items-start gap-2 ${
                    challengeResult.ok
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border-destructive/40 bg-destructive/10 text-destructive"
                  }`}
                >
                  {challengeResult.ok ? (
                    <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                  )}
                  <span>{isAr ? challengeResult.messageAr : challengeResult.messageEn}</span>
                </div>
              )}
            </form>

            {/* Summary & Disable */}
            <form
              onSubmit={handleDisable}
              className="lg:col-span-5 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-4 sm:p-5 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-muted-foreground">{t.remainingBackupLabel}</span>
                <span className="font-mono font-extrabold text-foreground">
                  {status.backupCodesRemaining} / 8
                </span>
              </div>

              {status.verifiedAt && (
                <div className="flex items-center justify-between text-xs border-b border-border/60 dark:border-white/10 pb-3">
                  <span className="font-bold text-muted-foreground">{t.verifiedSinceLabel}</span>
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
                  onChange={(e) => setDisableCode(normalizeDigits(e.target.value))}
                  placeholder={t.disablePlaceholder}
                  className="font-mono text-xs flex-1 h-10"
                />
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  disabled={disabling || disableCode.trim().length < 6}
                  className="border-destructive/40 text-destructive hover:bg-destructive/10 gap-1.5 shrink-0 h-10"
                >
                  {disabling ? <Spinner className="size-3.5" /> : <Trash2 className="size-3.5" />}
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
  );

  if (embedded) return body;
  return (
    <section dir={dir} className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-2">
      {body}
    </section>
  );
}
