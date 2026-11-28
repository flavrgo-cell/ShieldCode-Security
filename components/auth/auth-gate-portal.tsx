"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import { toAsciiDigits } from "@/lib/edahabia";
import { signInWithGoogleOAuth } from "@/lib/supabase/client";

type GateStep = "register" | "verify-otp";
type AuthMode = "signup" | "login";

interface PendingVerificationMeta {
  email: string;
  emailMasked: string;
  mode: "signup" | "login_otp";
}

const COPY = {
  ar: {
    badge: "منصة محمية بتوثيق البريد الإلكتروني (Supabase Auth)",
    step1LabelSignup: "الخطوة 1 من 2: بيانات الحساب",
    step1LabelLogin: "الخطوة 1 من 2: تسجيل الدخول",
    step2Label: "الخطوة 2 من 2: تأكيد رمز البريد الإلكتروني",
    timeEstimate: "~30 ثانية",
    ahaValueProp:
      "وثّق بريدك الإلكتروني لتفعيل كلمتك السرية الموحدة لحماية البطاقة الذهبية وبريدي موب و16 بنكاً جزائرياً.",
    titleRegister: "إنشاء حساب جديد",
    titleLogin: "تسجيل الدخول",
    titleOtp: "تأكيد رمز البريد الإلكتروني",
    subtitleOtp:
      "أدخل الرمز الفعلي المكون من 6 أرقام المرسل إلى بريدك الإلكتروني لإكمال التحقق.",
    nameLabel: "الاسم الكامل",
    namePlaceholder: "مثال: البشير الإبراهيمي",
    emailLabel: "البريد الإلكتروني",
    emailPlaceholder: "name@example.com",
    passwordLabel: "كلمة المرور",
    passwordPlaceholder: "8 أحرف أو أكثر",
    forgotPassword: "نسيت كلمة المرور؟",
    sendEmailOtpLogin: "أو أرسل رمز دخول (6 أرقام) إلى بريدي الإلكتروني",
    sendingEmailOtpLogin: "جارٍ إرسال الرمز إلى بريدك...",
    submitRegister: "إنشاء الحساب وإرسال رمز التحقق",
    submitLogin: "تسجيل الدخول",
    submittingRegister: "جارٍ إرسال رمز التحقق إلى بريدك...",
    submittingLogin: "جارٍ التحقق من بيانات الدخول...",
    emailOtpLabel: "رمز التحقق عبر البريد الإلكتروني (6 أرقام)",
    sentTo: "أُرسل إلى:",
    resendBtn: "إعادة إرسال الرمز إلى البريد",
    resendingBtn: "جارٍ إعادة الإرسال...",
    resendCooldown: "إعادة الإرسال متاحة بعد",
    secondsShort: "ث",
    submitOtp: "تأكيد الرمز ودخول المنصة",
    submittingOtp: "جارٍ التحقق وفتح الجلسة الآمنة...",
    backToRegister: "تعديل عنوان البريد الإلكتروني",
    agreementText:
      "بالتسجيل، أنت توافق على شروط الخدمة وسياسة الخصوصية وحماية البيانات الجزائري (القانون 18-07)",
    invalidNameErr: "يرجى إدخال الاسم الكامل بشكل صحيح.",
    invalidEmailErr: "يرجى إدخال عنوان بريد إلكتروني صحيح.",
    invalidPasswordErr: "كلمة المرور يجب أن تحتوي على 8 أحرف على الأقل.",
    incompleteOtpErr: "يرجى إدخال جميع الأرقام الستة لرمز التحقق المرسل إلى بريدك.",
    successToast: "تم توثيق بريدك الإلكتروني بنجاح! مرحباً بك في ShieldCode DZ.",
    loginSuccessToast: "تم تسجيل الدخول بنجاح! مرحباً بعودتك.",
    otpDispatchedToast: "تم إرسال رمز التحقق المكون من 6 أرقام إلى بريدك الإلكتروني.",
    showPwdAria: "إظهار كلمة المرور",
    hidePwdAria: "إخفاء كلمة المرور",
    alreadyHaveAccount: "لديك حساب بالفعل؟",
    noAccountYet: "ليس لديك حساب بعد؟",
    switchToLogin: "تسجيل الدخول",
    switchToSignup: "إنشاء حساب جديد",
    orSignInWith: "أو المتابعة عبر",
  },
  en: {
    badge: "Verified Email Authentication • Supabase Auth",
    step1LabelSignup: "Step 1 of 2: Account Details",
    step1LabelLogin: "Step 1 of 2: Sign In",
    step2Label: "Step 2 of 2: Email OTP Verification",
    timeEstimate: "~30 sec",
    ahaValueProp:
      "Verify your email address to activate your personal anti-phishing stamp across Edahabia, BaridiMob & 16 Algerian banks.",
    titleRegister: "Create Account",
    titleLogin: "Sign In",
    titleOtp: "Verify Email Code",
    subtitleOtp:
      "Enter the real 6-digit verification code sent to your email inbox.",
    nameLabel: "Full Name",
    namePlaceholder: "e.g. Bachir El Ibrahimi",
    emailLabel: "Email Address",
    emailPlaceholder: "name@example.com",
    passwordLabel: "Password",
    passwordPlaceholder: "8+ characters",
    forgotPassword: "Forgot Password?",
    sendEmailOtpLogin: "Or send a 6-digit login code to my email",
    sendingEmailOtpLogin: "Sending code to your email...",
    submitRegister: "Create Account & Send Code",
    submitLogin: "Sign In",
    submittingRegister: "Sending 6-digit code to your email...",
    submittingLogin: "Authenticating account...",
    emailOtpLabel: "Email Verification Code (6 digits)",
    sentTo: "Sent to:",
    resendBtn: "Resend verification code",
    resendingBtn: "Resending...",
    resendCooldown: "Resend available in",
    secondsShort: "s",
    submitOtp: "Verify Code & Enter Platform",
    submittingOtp: "Verifying & opening session...",
    backToRegister: "Change email address",
    agreementText:
      "By signing up, you agree to Terms of Service & Algerian Data Privacy (Law 18-07)",
    invalidNameErr: "Please enter your full name.",
    invalidEmailErr: "Please enter a valid email address.",
    invalidPasswordErr: "Password must be at least 8 characters long.",
    incompleteOtpErr: "Please enter all 6 digits of the verification code sent to your email.",
    successToast: "Email verified! Welcome to ShieldCode DZ.",
    loginSuccessToast: "Signed in! Welcome back to ShieldCode DZ.",
    otpDispatchedToast: "A 6-digit verification code has been sent to your email.",
    showPwdAria: "Show password",
    hidePwdAria: "Hide password",
    alreadyHaveAccount: "Already have an account?",
    noAccountYet: "Don't have an account?",
    switchToLogin: "Sign In",
    switchToSignup: "Sign Up",
    orSignInWith: "Or continue with",
  },
} as const;

interface SixDigitOtpGridProps {
  idPrefix: string;
  label: string;
  sentToText: string;
  maskedTarget: string;
  icon: React.ReactNode;
  digits: string[];
  onChange: (next: string[]) => void;
}

function SixDigitOtpGrid({
  idPrefix,
  label,
  sentToText,
  maskedTarget,
  icon,
  digits,
  onChange,
}: SixDigitOtpGridProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const handleDigitChange = (idx: number, raw: string) => {
    const clean = toAsciiDigits(raw).replace(/[^0-9]/g, "");
    if (!clean) {
      const next = [...digits];
      next[idx] = "";
      onChange(next);
      return;
    }

    if (clean.length > 1) {
      const next = [...digits];
      for (let i = 0; i < 6 && idx + i < 6; i++) {
        next[idx + i] = clean[i] ?? "";
      }
      onChange(next);
      const focusIdx = Math.min(5, idx + clean.length);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[idx] = clean[0];
    onChange(next);

    if (idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === "ArrowLeft" && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === "ArrowRight" && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = toAsciiDigits(e.clipboardData.getData("text"))
      .replace(/[^0-9]/g, "")
      .slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = Array.from({ length: 6 }, (_, i) => pasted[i] ?? "");
    onChange(next);
    inputRefs.current[Math.min(5, pasted.length - 1)]?.focus();
  };

  return (
    <div className="rounded-2xl border border-teal-200 dark:border-teal-500/30 bg-teal-50/60 dark:bg-[#071d27]/90 p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="flex items-center gap-1.5 text-xs font-extrabold text-teal-800 dark:text-cyan-300">
          {icon}
          <span>{label}</span>
        </span>
        <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
          {sentToText}{" "}
          <strong dir="ltr" className="font-mono text-teal-700 dark:text-teal-300">
            {maskedTarget}
          </strong>
        </span>
      </div>

      <div dir="ltr" className="flex items-center justify-between gap-1.5">
        {digits.map((digit, idx) => (
          <input
            key={`${idPrefix}-${idx}`}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={1}
            value={digit}
            onChange={(e) => handleDigitChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onPaste={handlePaste}
            aria-label={`${label} digit ${idx + 1}`}
            className="h-12 w-full max-w-[46px] rounded-xl border-2 border-teal-200 dark:border-teal-500/30 bg-white dark:bg-[#031017] text-center font-mono text-xl font-extrabold tabular-nums text-teal-900 dark:text-cyan-200 shadow-sm transition focus:border-teal-600 dark:focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        ))}
      </div>
    </div>
  );
}

export interface AuthGatePortalProps {
  initialMode?: AuthMode;
}

export function AuthGatePortal({ initialMode = "signup" }: AuthGatePortalProps) {
  const { locale, dir } = useI18n();
  const t = COPY[locale];
  const isAr = locale === "ar";
  const router = useRouter();
  const { accessToken, user, setAuthenticatedSession } = useAuth();

  const [step, setStep] = useState<GateStep>("register");
  const [authMode, setAuthMode] = useState<AuthMode>(initialMode);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [meta, setMeta] = useState<PendingVerificationMeta | null>(null);
  const [emailOtp, setEmailOtp] = useState<string[]>(["", "", "", "", "", ""]);

  const [submitting, setSubmitting] = useState(false);
  const [sendingOtpLogin, setSendingOtpLogin] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldownSecs, setCooldownSecs] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (accessToken && user?.email_verified) {
      router.replace("/");
    }
  }, [accessToken, user, router]);

  useEffect(() => {
    if (cooldownSecs <= 0) return;
    const timer = setInterval(() => {
      setCooldownSecs((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSecs]);

  const pickLocalizedMessage = (
    payload: { message?: string; message_ar?: string; message_en?: string },
    fallbackAr: string,
    fallbackEn: string
  ): string => {
    if (isAr && payload.message_ar) return payload.message_ar;
    if (!isAr && payload.message_en) return payload.message_en;
    if (payload.message) return payload.message;
    return isAr ? fallbackAr : fallbackEn;
  };

  const handlePrimarySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || sendingOtpLogin) return;
    setErrorMsg(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,24}$/.test(normalizedEmail)) {
      setErrorMsg(t.invalidEmailErr);
      return;
    }

    if (authMode === "signup" && fullName.trim().length < 2) {
      setErrorMsg(t.invalidNameErr);
      return;
    }

    if (password.length < 8) {
      setErrorMsg(t.invalidPasswordErr);
      return;
    }

    setSubmitting(true);
    try {
      if (authMode === "signup") {
        const res = await fetch("/api/v1/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            name: fullName.trim(),
            email: normalizedEmail,
            password,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(
            pickLocalizedMessage(data, "فشل إنشاء الحساب.", "Registration failed.")
          );
          return;
        }

        setMeta({
          email: normalizedEmail,
          emailMasked: data.email_masked || normalizedEmail,
          mode: "signup",
        });
        setEmailOtp(["", "", "", "", "", ""]);
        setCooldownSecs(60);
        setStep("verify-otp");
        toast.success(t.otpDispatchedToast);
        return;
      }

      // Sign In mode (Email + Password)
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: normalizedEmail,
          password,
        }),
      });

      const data = await res.json();
      if (res.status === 202 && data?.status === "EMAIL_OTP_REQUIRED") {
        setMeta({
          email: normalizedEmail,
          emailMasked: data.email_masked || normalizedEmail,
          mode: "signup",
        });
        setEmailOtp(["", "", "", "", "", ""]);
        setCooldownSecs(60);
        setStep("verify-otp");
        toast.info(
          pickLocalizedMessage(
            data,
            t.otpDispatchedToast,
            t.otpDispatchedToast
          )
        );
        return;
      }

      if (!res.ok) {
        setErrorMsg(
          pickLocalizedMessage(data, "تعذر تسجيل الدخول.", "Sign in failed.")
        );
        return;
      }

      setAuthenticatedSession(data.access_token, {
        user_id: data.user_id,
        email_masked: data.email_masked,
        phone_masked: data.phone_masked ?? null,
        email_verified: true,
        phone_verified: Boolean(data.phone_verified),
      });

      toast.success(t.loginSuccessToast);
      router.replace("/");
    } catch {
      setErrorMsg(
        isAr
          ? "تعذر الاتصال بخادم المصادقة."
          : "Could not reach authentication server."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestEmailOtpLogin = async () => {
    if (submitting || sendingOtpLogin) return;
    setErrorMsg(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,24}$/.test(normalizedEmail)) {
      setErrorMsg(t.invalidEmailErr);
      return;
    }

    setSendingOtpLogin(true);
    try {
      const res = await fetch("/api/v1/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: normalizedEmail,
          mode: "login_otp",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          pickLocalizedMessage(data, "تعذر إرسال رمز الدخول.", "Unable to send login code.")
        );
        return;
      }

      setMeta({
        email: normalizedEmail,
        emailMasked: data.email_masked || normalizedEmail,
        mode: "login_otp",
      });
      setEmailOtp(["", "", "", "", "", ""]);
      setCooldownSecs(60);
      setStep("verify-otp");
      toast.success(t.otpDispatchedToast);
    } catch {
      setErrorMsg(
        isAr
          ? "تعذر الاتصال بخادم المصادقة."
          : "Could not reach authentication server."
      );
    } finally {
      setSendingOtpLogin(false);
    }
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !meta) return;
    setErrorMsg(null);

    const emailCode = emailOtp.join("");
    if (emailCode.length !== 6) {
      setErrorMsg(t.incompleteOtpErr);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: meta.email,
          email_otp: emailCode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          pickLocalizedMessage(data, "فشل التحقق من الرمز.", "Code verification failed.")
        );
        return;
      }

      setAuthenticatedSession(data.access_token, {
        user_id: data.user_id,
        email_masked: data.email_masked,
        phone_masked: data.phone_masked ?? null,
        email_verified: true,
        phone_verified: Boolean(data.phone_verified),
      });

      try {
        window.localStorage.setItem(`onboarding-completed:v1:${data.user_id}`, "true");
      } catch {
        // Ignore private mode storage restriction
      }

      toast.success(t.successToast);
      router.replace("/");
    } catch {
      setErrorMsg(
        isAr
          ? "تعذر الاتصال بخادم التحقق."
          : "Could not reach verification server."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    if (!meta || resending || cooldownSecs > 0) return;
    setErrorMsg(null);
    setResending(true);
    try {
      const res = await fetch("/api/v1/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: meta.email,
          mode: meta.mode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          pickLocalizedMessage(data, "تعذر إعادة إرسال الرمز.", "Could not resend code.")
        );
        return;
      }

      setCooldownSecs(60);
      toast.success(
        pickLocalizedMessage(data, t.otpDispatchedToast, t.otpDispatchedToast)
      );
    } catch {
      setErrorMsg(
        isAr
          ? "تعذر إعادة إرسال الرمز حالياً."
          : "Unable to resend verification code right now."
      );
    } finally {
      setResending(false);
    }
  };

  const busy = submitting || sendingOtpLogin || resending;
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  return (
    <main
      dir={dir}
      className="grid-wrapper relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 text-slate-900 dark:text-slate-100"
    >
      <div className="grid-background" aria-hidden="true" />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -start-24 h-96 w-96 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(20, 184, 166, 0.16) 0%, transparent 70%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -end-24 h-96 w-96 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(6, 182, 212, 0.16) 0%, transparent 70%)",
        }}
      />

      <div className="relative z-10 w-full max-w-[400px]">
        {/* Top Brand + Theme & Language Toggles */}
        <div className="flex items-center justify-between gap-3 px-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl anti-banding-teal text-white shadow-retina-glow ring-1 ring-white/25">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
                ShieldCode DZ
              </p>
              <p className="hidden sm:block text-xs font-medium text-teal-700 dark:text-teal-300 mt-0.5 truncate">
                {t.badge}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </div>

        {/* Auth Portal Card */}
        <div className="auth-container">
          {/* 2-Step Progress Indicator */}
          <div className="mb-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-teal-800 dark:text-cyan-300">
                {step === "verify-otp" && (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0d9488] dark:text-[#22d3ee]" />
                )}
                <span>
                  {step === "register"
                    ? authMode === "signup"
                      ? t.step1LabelSignup
                      : t.step1LabelLogin
                    : t.step2Label}
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-teal-100/80 dark:bg-teal-950/80 px-2 py-0.5 font-mono text-xs font-bold text-teal-800 dark:text-teal-200">
                <Clock className="h-3 w-3 shrink-0" />
                <span>{t.timeEstimate}</span>
              </span>
            </div>
            <div
              className="grid grid-cols-2 gap-1.5"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={2}
              aria-valuenow={step === "register" ? 1 : 2}
            >
              <div className="h-1.5 rounded-full bg-teal-600 dark:bg-cyan-400" />
              <div
                className={`h-1.5 rounded-full transition-colors duration-200 ${
                  step === "verify-otp"
                    ? "bg-teal-600 dark:bg-cyan-400"
                    : "bg-teal-200/70 dark:bg-slate-800"
                }`}
              />
            </div>
          </div>

          {step === "register" ? (
            <div
              key="step-register"
              className="animate-in fade-in slide-in-from-bottom-2 duration-200"
            >
              <div className="heading">
                {authMode === "signup" ? t.titleRegister : t.titleLogin}
              </div>

              <p className="mt-1.5 text-center text-xs leading-relaxed text-[#47656b] dark:text-[#94b8be]">
                {t.ahaValueProp}
              </p>

              <form onSubmit={handlePrimarySubmit} className="form space-y-3 mt-4">
                {authMode === "signup" && (
                  <div className="space-y-1">
                    <label
                      htmlFor="auth-fullname-input"
                      className="block text-xs font-bold text-[#0b1e23] dark:text-[#ecfeff]"
                    >
                      {t.nameLabel}
                    </label>
                    <input
                      id="auth-fullname-input"
                      type="text"
                      name="fullName"
                      maxLength={80}
                      placeholder={t.namePlaceholder}
                      value={fullName}
                      onChange={(e) => {
                        setErrorMsg(null);
                        setFullName(e.target.value);
                      }}
                      required
                      className="input !mt-0"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label
                    htmlFor="auth-email-input"
                    className="block text-xs font-bold text-[#0b1e23] dark:text-[#ecfeff]"
                  >
                    {t.emailLabel}
                  </label>
                  <input
                    id="auth-email-input"
                    type="email"
                    name="email"
                    dir="ltr"
                    maxLength={120}
                    placeholder={t.emailPlaceholder}
                    value={email}
                    onChange={(e) => {
                      setErrorMsg(null);
                      setEmail(e.target.value);
                    }}
                    required
                    className="input !mt-0 text-start"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="auth-password-input"
                    className="block text-xs font-bold text-[#0b1e23] dark:text-[#ecfeff]"
                  >
                    {t.passwordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password-input"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      dir="ltr"
                      minLength={8}
                      maxLength={128}
                      placeholder={t.passwordPlaceholder}
                      value={password}
                      onChange={(e) => {
                        setErrorMsg(null);
                        setPassword(e.target.value);
                      }}
                      required
                      className="input !mt-0 text-start pe-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? t.hidePwdAria : t.showPwdAria}
                      className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-teal-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {authMode === "login" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleRequestEmailOtpLogin}
                      className="text-xs font-bold text-teal-700 dark:text-cyan-300 hover:underline cursor-pointer disabled:opacity-60"
                    >
                      {sendingOtpLogin ? t.sendingEmailOtpLogin : t.sendEmailOtpLogin}
                    </button>
                  </div>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="mt-2 flex items-center gap-2 rounded-2xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-950/50 px-3.5 py-2 text-xs font-bold text-red-800 dark:text-red-200"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                    <span className="break-words min-w-0">{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="login-button"
                >
                  {submitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>
                        {authMode === "signup"
                          ? t.submittingRegister
                          : t.submittingLogin}
                      </span>
                    </span>
                  ) : (
                    <span>
                      {authMode === "signup"
                        ? t.submitRegister
                        : t.submitLogin}
                    </span>
                  )}
                </button>
              </form>

              {/* Switcher between Register and Login */}
              <div className="flex items-center justify-center gap-2 mt-3 text-xs">
                <span className="text-slate-500 dark:text-slate-400 font-medium">
                  {authMode === "signup" ? t.alreadyHaveAccount : t.noAccountYet}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setAuthMode(authMode === "signup" ? "login" : "signup");
                  }}
                  className="font-bold text-teal-600 dark:text-cyan-400 hover:underline cursor-pointer"
                >
                  {authMode === "signup" ? t.switchToLogin : t.switchToSignup}
                </button>
              </div>

              {/* Official Google OAuth Section */}
              <div className="social-account-container">
                <span className="title">{t.orSignInWith}</span>
                <div className="social-accounts">
                  <button
                    type="button"
                    className="social-button"
                    title="Google"
                    aria-label="Google"
                    onClick={async () => {
                      const res = await signInWithGoogleOAuth("/");
                      if (!res.configured) {
                        toast.info(
                          isAr
                            ? "يرجى تفعيل مزود Google من لوحة Supabase Auth -> Providers."
                            : "Enable Google Provider under Supabase Auth -> Providers."
                        );
                        return;
                      }
                      if (!res.ok) {
                        toast.error(
                          isAr
                            ? `تعذر بدء مصادقة Google: ${res.error || "خطأ غير معروف"}`
                            : `Unable to start Google OAuth: ${res.error || "Unknown error"}`
                        );
                      }
                    }}
                  >
                    <svg className="svg h-4 w-4" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.053 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              <span className="agreement">
                <a
                  href="#terms"
                  onClick={(e) => {
                    e.preventDefault();
                    toast.info(
                      isAr
                        ? "شروط الاستخدام متوافقة مع متطلبات بنك الجزائر وقانون 18-07"
                        : "Terms compliant with Bank of Algeria & Law 18-07"
                    );
                  }}
                >
                  {t.agreementText}
                </a>
              </span>
            </div>
          ) : (
            /* Step 2: Single Real 6-Digit Email OTP Verification */
            <div
              key="step-verify-otp"
              className="animate-in fade-in slide-in-from-bottom-2 duration-200"
            >
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setStep("register");
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-300 hover:text-slate-900 dark:hover:text-white mb-2 cursor-pointer"
              >
                <BackIcon className="h-3.5 w-3.5" />
                <span>{t.backToRegister}</span>
              </button>

              <div className="heading !text-2xl">{t.titleOtp}</div>
              <p className="text-xs text-center font-medium leading-relaxed text-slate-600 dark:text-slate-400 mt-1">
                {t.subtitleOtp}
              </p>

              <form onSubmit={handleVerifyOtpSubmit} className="form space-y-3.5 mt-4">
                <SixDigitOtpGrid
                  idPrefix="email-otp"
                  label={t.emailOtpLabel}
                  sentToText={t.sentTo}
                  maskedTarget={meta?.emailMasked || "***"}
                  icon={
                    <Mail className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  }
                  digits={emailOtp}
                  onChange={(next) => {
                    setErrorMsg(null);
                    setEmailOtp(next);
                  }}
                />

                <div className="flex items-center justify-center">
                  <button
                    type="button"
                    disabled={resending || cooldownSecs > 0}
                    onClick={handleResendCode}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-cyan-300 hover:underline cursor-pointer disabled:opacity-50 disabled:no-underline"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
                    <span>
                      {resending
                        ? t.resendingBtn
                        : cooldownSecs > 0
                        ? `${t.resendCooldown} ${cooldownSecs}${t.secondsShort}`
                        : t.resendBtn}
                    </span>
                  </button>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-2xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-950/50 px-3.5 py-2 text-xs font-bold text-red-800 dark:text-red-200"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                    <span className="break-words min-w-0">{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="login-button"
                >
                  {submitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{t.submittingOtp}</span>
                    </span>
                  ) : (
                    <span>{t.submitOtp}</span>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
