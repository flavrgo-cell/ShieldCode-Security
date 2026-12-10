"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Smartphone,
  Mail,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  KeyRound,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useI18n } from "@/lib/i18n";
import { normalizeAndValidateDzPhone } from "@/lib/edahabia";

interface TwilioStatusPayload {
  configured: boolean;
  mode: "twilio_live" | "sandbox";
  accountSidMasked: string | null;
  senderMasked: string | null;
}

interface EmailStatusPayload {
  configured: boolean;
  provider: "gmail_smtp" | "custom_smtp" | "resend" | "cloud_test_smtp";
  senderMasked: string | null;
}

interface SmsOutcome {
  ok: boolean;
  sid: string | null;
  messageAr: string;
  messageEn: string;
}

interface EmailOutcome {
  ok: boolean;
  messageId: string | null;
  previewUrl?: string | null;
  provider: string;
  messageAr: string;
  messageEn: string;
}

const COPY = {
  ar: {
    heading: "بوابة إرسال رموز الـ OTP الحقيقية",
    subtitle:
      "اختر مزوّداً واحداً فقط (Resend أو Gmail) وفعّله في الخطوة 1، ثم اختبر وصول الرسالة في الخطوة 2 — بعدها سيصل كل رمز OTP في المتجر مباشرة إلى بريدك الحقيقي.",
    recheckBtn: "تحديث",
    channelEmail: "البريد الإلكتروني (OTP)",
    channelSms: "رسائل الهاتف (Twilio SMS)",
    emailLiveResend: "Resend مفعّل وجاهز",
    emailLiveGmail: "Gmail SMTP مفعّل وجاهز",
    emailLiveOther: "البريد الحقيقي مفعّل",
    emailPending: "غير مربوط بعد",
    smsLive: "Twilio متصل",
    smsPending: "SMS غير مربوط",
    step1Title: "الخطوة 1: اختر مزوّد الإرسال وفعّله (اختر واحداً فقط)",
    connectedNow: "المزوّد النشط حالياً:",
    resendTabTitle: "Resend API",
    resendTabSub: "مفتاح واحد فقط (re_...) — الأسهل",
    gmailTabTitle: "Gmail SMTP",
    gmailTabSub: "بريد Gmail + App Password (16 حرفاً)",
    resendKeyLabel: "مفتاح Resend API",
    resendGetLink: "إنشاء مفتاح من resend.com",
    resendHint:
      "ملاحظة مهمة: في الخطة المجانية لـ Resend (بدون دومين خاص) تصل الرسائل مباشرة إلى نفس الإيميل الذي فتحت به حسابك في Resend.",
    resendSaveBtn: "حفظ وتفعيل Resend الآن",
    gmailUserLabel: "بريد Gmail المرسل",
    gmailPassLabel: "كلمة مرور التطبيقات (16 حرفاً إنجليزياً فقط)",
    gmailGetLink: "استخراج App Password من Google",
    gmailHint:
      "تتطلب تفعيل التحقق بخطوتين في Google — وهي رمز مكوّن من 16 حرفاً إنجليزياً وليست كلمة مرور حسابك العادية.",
    gmailSaveBtn: "حفظ وتفعيل Gmail الآن",
    savingConfigBtn: "جارٍ التحقق والحفظ...",
    step2Title: "الخطوة 2: اختبر وصول إيميل OTP حقيقي الآن",
    step2NeedConfig: "أكمل الخطوة 1 أولاً لتفعيل اختبار الإرسال الحقيقي.",
    step2ReadyDesc:
      "أدخل بريدك المستلم واضغط إرسال للتأكد أن البريد المختوم يصل فعلاً إلى صندوق الوارد خلال ثانيتين.",
    emailInputLabel: "البريد الإلكتروني المستلم",
    emailPlaceholder: "yourname@gmail.com",
    phraseLabel: "عبارة الختم السري (Anti-Phishing)",
    phrasePlaceholder: "ShieldDZ",
    sendEmailBtn: "إرسال إيميل اختبار مختوم الآن",
    sendingEmailBtn: "جارٍ الإرسال...",
    msgIdLabel: "معرّف الرسالة:",
    phoneLabel: "رقم الهاتف الجزائري (+213)",
    phonePlaceholder: "0550123456",
    sendSmsBtn: "إرسال رسالة SMS عبر Twilio",
    sendingSmsBtn: "جارٍ الإرسال...",
    inlineSmsTitle: "ربط مفاتيح Twilio SMS",
    inlineSmsDesc: "الصق بيانات حسابك من console.twilio.com لتفعيل إرسال رسائل SMS:",
    sidInputLabel: "Account SID",
    tokenInputLabel: "Auth Token",
    fromInputLabel: "رقم الإرسال (From)",
    sidLabel: "معرّف Twilio:",
  },
  en: {
    heading: "Real OTP Email Delivery Gateway",
    subtitle:
      "Pick ONE email provider (Resend or Gmail) in Step 1, then send a live test email in Step 2 — all checkout OTPs will then arrive straight in your real inbox.",
    recheckBtn: "Refresh",
    channelEmail: "Email (OTP)",
    channelSms: "SMS (Twilio +213)",
    emailLiveResend: "Resend Active",
    emailLiveGmail: "Gmail SMTP Active",
    emailLiveOther: "Real Email Active",
    emailPending: "Not Connected Yet",
    smsLive: "Twilio Connected",
    smsPending: "SMS Not Connected",
    step1Title: "Step 1: Choose & Activate ONE Email Provider",
    connectedNow: "Active provider:",
    resendTabTitle: "Resend API",
    resendTabSub: "Single key (re_...) — Easiest",
    gmailTabTitle: "Gmail SMTP",
    gmailTabSub: "Gmail + 16-letter App Password",
    resendKeyLabel: "Resend API Key",
    resendGetLink: "Get key from resend.com",
    resendHint:
      "Note: On Resend's free tier (onboarding@resend.dev), emails deliver directly to the email address that owns your Resend account.",
    resendSaveBtn: "Save & Activate Resend",
    gmailUserLabel: "Sender Gmail Address",
    gmailPassLabel: "Google App Password (16 English letters)",
    gmailGetLink: "Get Google App Password",
    gmailHint:
      "Requires 2-Step Verification on Google — this is a 16-letter App Password, not your regular Gmail login password.",
    gmailSaveBtn: "Save & Activate Gmail",
    savingConfigBtn: "Verifying & Saving...",
    step2Title: "Step 2: Send a Live Test OTP Email Now",
    step2NeedConfig: "Complete Step 1 first to enable live email testing.",
    step2ReadyDesc:
      "Enter your email and click send to confirm stamped emails arrive in your inbox within seconds.",
    emailInputLabel: "Recipient Email",
    emailPlaceholder: "yourname@gmail.com",
    phraseLabel: "Anti-Phishing Stamp",
    phrasePlaceholder: "ShieldDZ",
    sendEmailBtn: "Send Stamped Test Email Now",
    sendingEmailBtn: "Sending...",
    msgIdLabel: "Message ID:",
    phoneLabel: "Algerian Mobile (+213)",
    phonePlaceholder: "0550123456",
    sendSmsBtn: "Send Live SMS via Twilio",
    sendingSmsBtn: "Sending...",
    inlineSmsTitle: "Connect Twilio Credentials",
    inlineSmsDesc: "Paste your console.twilio.com credentials to enable live SMS:",
    sidInputLabel: "Account SID",
    tokenInputLabel: "Auth Token",
    fromInputLabel: "Twilio From Number",
    sidLabel: "Twilio SID:",
  },
} as const;

export function TwilioLiveTester({
  embedded = false,
  onEmailStatusChange,
}: {
  embedded?: boolean;
  onEmailStatusChange?: (configured: boolean, provider?: string, sender?: string | null) => void;
}) {
  const { locale, dir } = useI18n();
  const isAr = locale === "ar";
  const t = COPY[locale];

  const [channel, setChannel] = useState<"email" | "sms">("email");
  const [providerMode, setProviderMode] = useState<"resend" | "gmail">("resend");
  const [smsStatus, setSmsStatus] = useState<TwilioStatusPayload | null>(null);
  const [emailStatus, setEmailStatus] = useState<EmailStatusPayload | null>(null);
  const [checking, setChecking] = useState(true);

  const [secretPhrase, setSecretPhrase] = useState("ShieldDZ");
  const [emailTo, setEmailTo] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailOutcome, setEmailOutcome] = useState<EmailOutcome | null>(null);

  const [gmailUser, setGmailUser] = useState("");
  const [gmailPass, setGmailPass] = useState("");
  const [resendKey, setResendKey] = useState("");
  const [savingEmailCfg, setSavingEmailCfg] = useState(false);
  const [emailCfgMsg, setEmailCfgMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [phone, setPhone] = useState("");
  const [sendingSms, setSendingSms] = useState(false);
  const [smsOutcome, setSmsOutcome] = useState<SmsOutcome | null>(null);

  const [twilioSid, setTwilioSid] = useState("");
  const [twilioToken, setTwilioToken] = useState("");
  const [twilioFrom, setTwilioFrom] = useState("");
  const [savingSmsCfg, setSavingSmsCfg] = useState(false);
  const [smsCfgMsg, setSmsCfgMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const dzCheck = normalizeAndValidateDzPhone(phone);

  const loadChannels = useCallback(async () => {
    setChecking(true);
    try {
      const [smsRes, emailRes] = await Promise.all([
        fetch("/api/v1/sms/test", { cache: "no-store" }),
        fetch("/api/v1/email/test", { cache: "no-store" }),
      ]);
      if (smsRes.ok) setSmsStatus((await smsRes.json()) as TwilioStatusPayload);
      if (emailRes.ok) {
        const es = (await emailRes.json()) as EmailStatusPayload;
        setEmailStatus(es);
        if (es.configured) {
          setProviderMode(es.provider === "gmail_smtp" ? "gmail" : "resend");
        }
        onEmailStatusChange?.(es.configured, es.provider, es.senderMasked);
      }
    } catch {
      // ignore transient network error
    } finally {
      setChecking(false);
    }
  }, [onEmailStatusChange]);

  useEffect(() => {
    void loadChannels();
  }, [loadChannels]);

  const handleSaveResend = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailCfgMsg(null);
    setSavingEmailCfg(true);
    try {
      const res = await fetch("/api/v1/gateway/configure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ RESEND_API_KEY: resendKey.trim() }),
      });
      const data = await res.json();
      if (data.emailStatus) {
        const es = data.emailStatus as EmailStatusPayload;
        setEmailStatus(es);
        onEmailStatusChange?.(es.configured, es.provider, es.senderMasked);
      }
      if (data.ok) setResendKey("");
      setEmailCfgMsg({
        ok: Boolean(data.ok),
        text: isAr ? data.messageAr : data.messageEn,
      });
    } catch {
      setEmailCfgMsg({
        ok: false,
        text: isAr ? "تعذر الاتصال بالخادم." : "Could not reach server.",
      });
    } finally {
      setSavingEmailCfg(false);
    }
  };

  const handleSaveGmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailCfgMsg(null);
    setSavingEmailCfg(true);
    try {
      const res = await fetch("/api/v1/gateway/configure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          GMAIL_USER: gmailUser.trim(),
          GMAIL_APP_PASSWORD: gmailPass.trim(),
        }),
      });
      const data = await res.json();
      if (data.emailStatus) {
        const es = data.emailStatus as EmailStatusPayload;
        setEmailStatus(es);
        onEmailStatusChange?.(es.configured, es.provider, es.senderMasked);
      }
      if (data.ok) {
        if (gmailUser.trim() && !emailTo.trim()) setEmailTo(gmailUser.trim());
        setGmailPass("");
      }
      setEmailCfgMsg({
        ok: Boolean(data.ok),
        text: isAr ? data.messageAr : data.messageEn,
      });
    } catch {
      setEmailCfgMsg({
        ok: false,
        text: isAr ? "تعذر الاتصال بالخادم." : "Could not reach server.",
      });
    } finally {
      setSavingEmailCfg(false);
    }
  };

  const handleSaveSmsConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSmsCfgMsg(null);
    setSavingSmsCfg(true);
    try {
      const payload: Record<string, string> = {};
      if (twilioSid.trim()) payload.TWILIO_ACCOUNT_SID = twilioSid.trim();
      if (twilioToken.trim()) payload.TWILIO_AUTH_TOKEN = twilioToken.trim();
      if (twilioFrom.trim()) payload.TWILIO_FROM_NUMBER = twilioFrom.trim();

      const res = await fetch("/api/v1/gateway/configure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.smsStatus) setSmsStatus(data.smsStatus);
      setSmsCfgMsg({
        ok: Boolean(data.ok),
        text: isAr ? data.messageAr : data.messageEn,
      });
    } catch {
      setSmsCfgMsg({
        ok: false,
        text: isAr ? "تعذر حفظ إعدادات Twilio." : "Could not save Twilio configuration.",
      });
    } finally {
      setSavingSmsCfg(false);
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailOutcome(null);
    setSendingEmail(true);
    try {
      const res = await fetch("/api/v1/email/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailTo.trim(),
          secretPhrase: secretPhrase.trim() || "ShieldDZ",
          locale,
        }),
      });
      const data = (await res.json()) as EmailOutcome;
      setEmailOutcome(data);
    } catch {
      setEmailOutcome({
        ok: false,
        messageId: null,
        provider: "error",
        messageAr: "تعذر الاتصال بالخادم لإرسال البريد الإلكتروني.",
        messageEn: "Could not reach server to send email.",
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const handleSendSms = async (e: React.FormEvent) => {
    e.preventDefault();
    setSmsOutcome(null);
    setSendingSms(true);
    try {
      const res = await fetch("/api/v1/sms/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, secretPhrase, locale }),
      });
      const data = (await res.json()) as SmsOutcome;
      setSmsOutcome(data);
    } catch {
      setSmsOutcome({
        ok: false,
        sid: null,
        messageAr: "تعذر الاتصال بالخادم لإرسال الرسالة النصية.",
        messageEn: "Could not reach server to dispatch SMS.",
      });
    } finally {
      setSendingSms(false);
    }
  };

  const emailBadgeText = emailStatus?.configured
    ? emailStatus.provider === "resend"
      ? t.emailLiveResend
      : emailStatus.provider === "gmail_smtp"
      ? t.emailLiveGmail
      : t.emailLiveOther
    : t.emailPending;

  const body = (
    <div dir={dir} className="glass-panel rounded-3xl p-5 sm:p-7 flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 dark:border-white/10 pb-4">
        <div className="flex items-start gap-3 max-w-2xl">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/15 border border-primary/25 text-primary dark:text-secondary-aqua">
            <Mail className="size-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-foreground">{t.heading}</h2>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {t.subtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Badge
            className={
              emailStatus?.configured
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                : "bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30"
            }
          >
            <Mail className="size-3.5 me-1.5" />
            {emailBadgeText}
          </Badge>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={loadChannels}
            disabled={checking}
            className="gap-1.5 text-xs h-8"
          >
            {checking ? <Spinner className="size-3.5" /> : <RefreshCw className="size-3.5" />}
            <span>{t.recheckBtn}</span>
          </Button>
        </div>
      </div>

      {/* Sub-Switch: Email (Primary) vs SMS (Secondary) */}
      <div className="inline-flex self-start rounded-xl border border-border bg-muted/40 p-1 gap-1">
        <button
          type="button"
          onClick={() => setChannel("email")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
            channel === "email"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Mail className="size-3.5 text-primary" />
          <span>{t.channelEmail}</span>
        </button>
        <button
          type="button"
          onClick={() => setChannel("sms")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
            channel === "sms"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Smartphone className="size-3.5 text-primary" />
          <span>{t.channelSms}</span>
        </button>
      </div>

      {/* EMAIL WORKSPACE: Crystal-Clear 2-Step Layout */}
      {channel === "email" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* STEP 1: Choose ONE Provider (Resend OR Gmail) */}
          <div className="lg:col-span-6 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <KeyRound className="size-4 text-primary shrink-0" />
              <h3 className="text-sm font-extrabold text-foreground">{t.step1Title}</h3>
            </div>

            {emailStatus?.configured && (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
                <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed break-words">
                  {t.connectedNow}{" "}
                  <bdi dir="ltr" className="font-mono">
                    {emailStatus.provider === "resend" ? "Resend API" : "Gmail SMTP"}
                    {emailStatus.senderMasked ? ` (${emailStatus.senderMasked})` : ""}
                  </bdi>
                </span>
              </div>
            )}

            {/* Clean 2-Card Provider Picker */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setProviderMode("resend");
                  setEmailCfgMsg(null);
                }}
                className={`rounded-xl border p-3 text-start transition-all ${
                  providerMode === "resend"
                    ? "border-primary bg-primary/10 ring-1 ring-primary"
                    : "border-border bg-background/70 hover:bg-background"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                  <Zap className="size-3.5 text-primary shrink-0" />
                  <span>{t.resendTabTitle}</span>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground leading-snug">
                  {t.resendTabSub}
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProviderMode("gmail");
                  setEmailCfgMsg(null);
                }}
                className={`rounded-xl border p-3 text-start transition-all ${
                  providerMode === "gmail"
                    ? "border-primary bg-primary/10 ring-1 ring-primary"
                    : "border-border bg-background/70 hover:bg-background"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                  <Mail className="size-3.5 text-primary shrink-0" />
                  <span>{t.gmailTabTitle}</span>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground leading-snug">
                  {t.gmailTabSub}
                </p>
              </button>
            </div>

            {/* Option A: RESEND ONLY (1 Field!) */}
            {providerMode === "resend" && (
              <form onSubmit={handleSaveResend} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="cfg-resend-key" className="text-xs font-bold text-foreground">
                      {t.resendKeyLabel}
                    </label>
                    <a
                      href="https://resend.com/api-keys"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                    >
                      <span>{t.resendGetLink}</span>
                      <ExternalLink className="size-3" />
                    </a>
                  </div>
                  <Input
                    id="cfg-resend-key"
                    type="password"
                    dir="ltr"
                    required
                    value={resendKey}
                    onChange={(e) => setResendKey(e.target.value)}
                    placeholder="re_xxxxxxxxxxxxxxxxxxxxxxxxx"
                    className="font-mono h-11"
                  />
                </div>

                <p className="text-[11px] text-muted-foreground leading-relaxed">{t.resendHint}</p>

                <Button
                  type="submit"
                  disabled={savingEmailCfg || !resendKey.trim()}
                  className="min-h-11 w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold"
                >
                  {savingEmailCfg ? t.savingConfigBtn : t.resendSaveBtn}
                </Button>
              </form>
            )}

            {/* Option B: GMAIL ONLY (2 Fields!) */}
            {providerMode === "gmail" && (
              <form onSubmit={handleSaveGmail} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="cfg-gmail-user" className="text-xs font-bold text-foreground">
                    {t.gmailUserLabel}
                  </label>
                  <Input
                    id="cfg-gmail-user"
                    type="email"
                    dir="ltr"
                    required
                    value={gmailUser}
                    onChange={(e) => setGmailUser(e.target.value)}
                    placeholder="yourname@gmail.com"
                    className="h-11"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="cfg-gmail-pass" className="text-xs font-bold text-foreground">
                      {t.gmailPassLabel}
                    </label>
                    <a
                      href="https://myaccount.google.com/apppasswords"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                    >
                      <span>{t.gmailGetLink}</span>
                      <ExternalLink className="size-3" />
                    </a>
                  </div>
                  <Input
                    id="cfg-gmail-pass"
                    type="password"
                    dir="ltr"
                    required
                    value={gmailPass}
                    onChange={(e) => setGmailPass(e.target.value)}
                    placeholder="xxxx xxxx xxxx xxxx"
                    className="font-mono h-11"
                  />
                </div>

                <p className="text-[11px] text-muted-foreground leading-relaxed">{t.gmailHint}</p>

                <Button
                  type="submit"
                  disabled={savingEmailCfg || !gmailUser.trim() || !gmailPass.trim()}
                  className="min-h-11 w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold"
                >
                  {savingEmailCfg ? t.savingConfigBtn : t.gmailSaveBtn}
                </Button>
              </form>
            )}

            {emailCfgMsg && (
              <p
                className={`text-xs font-bold leading-relaxed break-words ${
                  emailCfgMsg.ok ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
                }`}
              >
                {emailCfgMsg.text}
              </p>
            )}
          </div>

          {/* STEP 2: Test Real Stamped Email */}
          <form
            onSubmit={handleSendEmail}
            className="lg:col-span-6 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-4 sm:p-5 flex flex-col gap-3.5"
          >
            <div className="flex items-center gap-2">
              <Send className="size-4 text-primary shrink-0" />
              <h3 className="text-sm font-extrabold text-foreground">{t.step2Title}</h3>
            </div>

            {!emailStatus?.configured ? (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs font-bold text-amber-800 dark:text-amber-300 leading-relaxed">
                {t.step2NeedConfig}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground leading-relaxed">{t.step2ReadyDesc}</p>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="live-email-to" className="text-xs font-bold text-foreground">
                {t.emailInputLabel}
              </label>
              <Input
                id="live-email-to"
                type="email"
                dir="ltr"
                required
                disabled={!emailStatus?.configured}
                value={emailTo}
                onChange={(e) => setEmailTo(e.target.value)}
                placeholder={t.emailPlaceholder}
                className="h-11"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="live-email-phrase" className="text-xs font-bold text-foreground">
                {t.phraseLabel}
              </label>
              <Input
                id="live-email-phrase"
                type="text"
                maxLength={24}
                required
                disabled={!emailStatus?.configured}
                value={secretPhrase}
                onChange={(e) => setSecretPhrase(e.target.value)}
                placeholder={t.phrasePlaceholder}
                className="h-11"
              />
            </div>

            <Button
              type="submit"
              variant="outline"
              disabled={!emailStatus?.configured || sendingEmail || !emailTo.includes("@")}
              className="min-h-11 w-full gap-2 font-bold border-primary/40 text-primary hover:bg-primary/10"
            >
              {sendingEmail ? <Spinner className="size-4" /> : <Send className="size-4" />}
              <span>{sendingEmail ? t.sendingEmailBtn : t.sendEmailBtn}</span>
            </Button>

            {emailOutcome && (
              <div
                className={`rounded-xl border p-3.5 text-xs font-bold flex flex-col gap-2 break-words ${
                  emailOutcome.ok
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-destructive/40 bg-destructive/10 text-destructive"
                }`}
              >
                <div className="flex items-start gap-2">
                  {emailOutcome.ok ? (
                    <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                  )}
                  <span className="leading-relaxed break-words">
                    {isAr ? emailOutcome.messageAr : emailOutcome.messageEn}
                  </span>
                </div>

                {emailOutcome.messageId && (
                  <p className="font-mono text-[11px] text-foreground/75 break-all" dir="ltr">
                    {t.msgIdLabel} {emailOutcome.messageId}
                  </p>
                )}
              </div>
            )}
          </form>
        </div>
      )}

      {/* SMS WORKSPACE (Cleanly Separated) */}
      {channel === "sms" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveSmsConfig}
            className="lg:col-span-6 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-4 sm:p-5 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="size-4 text-primary shrink-0" />
                <h3 className="text-sm font-extrabold text-foreground">{t.inlineSmsTitle}</h3>
              </div>
              <Badge variant="outline" className="text-[11px]">
                {smsStatus?.configured ? t.smsLive : t.smsPending}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">{t.inlineSmsDesc}</p>

            <Input
              id="cfg-twilio-sid"
              type="text"
              dir="ltr"
              value={twilioSid}
              onChange={(e) => setTwilioSid(e.target.value)}
              placeholder={`${t.sidInputLabel} (AC...)`}
              className="font-mono h-10"
            />
            <Input
              id="cfg-twilio-token"
              type="password"
              dir="ltr"
              value={twilioToken}
              onChange={(e) => setTwilioToken(e.target.value)}
              placeholder={t.tokenInputLabel}
              className="font-mono h-10"
            />
            <Input
              id="cfg-twilio-from"
              type="text"
              dir="ltr"
              value={twilioFrom}
              onChange={(e) => setTwilioFrom(e.target.value)}
              placeholder={`${t.fromInputLabel} (+1...)`}
              className="font-mono h-10"
            />

            <Button
              type="submit"
              variant="outline"
              disabled={
                savingSmsCfg ||
                !twilioSid.trim() ||
                !twilioToken.trim() ||
                !twilioFrom.trim()
              }
              className="min-h-10 w-full font-bold"
            >
              {savingSmsCfg ? t.savingConfigBtn : t.gmailSaveBtn}
            </Button>

            {smsCfgMsg && (
              <p
                className={`text-xs font-bold break-words ${
                  smsCfgMsg.ok ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
                }`}
              >
                {smsCfgMsg.text}
              </p>
            )}
          </form>

          <form
            onSubmit={handleSendSms}
            className="lg:col-span-6 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-4 sm:p-5 flex flex-col gap-3.5"
          >
            <div className="flex flex-col gap-1.5">
              <label htmlFor="twilio-test-phone" className="text-xs font-bold text-foreground">
                {t.phoneLabel}
              </label>
              <Input
                id="twilio-test-phone"
                type="tel"
                dir="ltr"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t.phonePlaceholder}
                className="font-mono h-11"
              />
              {dzCheck.valid && (
                <p className="text-xs font-bold text-primary" dir="ltr">
                  {dzCheck.operator} • {dzCheck.normalized}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="twilio-test-phrase" className="text-xs font-bold text-foreground">
                {t.phraseLabel}
              </label>
              <Input
                id="twilio-test-phrase"
                type="text"
                maxLength={24}
                required
                value={secretPhrase}
                onChange={(e) => setSecretPhrase(e.target.value)}
                placeholder={t.phrasePlaceholder}
                className="h-11"
              />
            </div>

            <Button
              type="submit"
              disabled={sendingSms || phone.trim().length < 8}
              className="min-h-11 w-full bg-primary text-primary-foreground hover:bg-primary/90 gap-2 font-bold"
            >
              {sendingSms ? <Spinner className="size-4" /> : <Send className="size-4" />}
              <span>{sendingSms ? t.sendingSmsBtn : t.sendSmsBtn}</span>
            </Button>

            {smsOutcome && (
              <div
                className={`rounded-xl border p-3 text-xs font-bold flex flex-col gap-1 break-words ${
                  smsOutcome.ok
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-destructive/40 bg-destructive/10 text-destructive"
                }`}
              >
                <div className="flex items-start gap-2">
                  {smsOutcome.ok ? (
                    <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                  )}
                  <span>{isAr ? smsOutcome.messageAr : smsOutcome.messageEn}</span>
                </div>
                {smsOutcome.sid && (
                  <p className="font-mono text-[11px] text-foreground/75 ps-6 break-all" dir="ltr">
                    {t.sidLabel} {smsOutcome.sid}
                  </p>
                )}
              </div>
            )}
          </form>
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
