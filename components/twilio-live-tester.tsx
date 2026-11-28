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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
    heading: "مركز الإرسال الحقيقي المختوم (البريد الإلكتروني + رسائل الهاتف)",
    subtitle:
      "أرسل رسائل بريد إلكتروني مختومة بكود التصيد فوراً (تعمل جاهزة عبر السحابة أو مباشرة إلى Gmail الخاص بك دون فتح ملفات الكود).",
    recheckBtn: "فحص القنوات",
    tabEmail: "البريد الإلكتروني الحقيقي (Email)",
    tabSms: "رسائل الهاتف (Twilio +213)",
    emailLive: "بريد شخصي مفعّل",
    emailCloudReady: "بريد سحابي جاهز فوراً",
    smsLive: "Twilio متصل",
    awaitingKeys: "إعداد سريع متاح",
    phraseLabel: "ختم الأمان الشخصي المضمّن في الرسالة",
    phrasePlaceholder: "Bachir34",
    emailInputLabel: "البريد الإلكتروني للمستلم",
    emailPlaceholder: "yourname@gmail.com",
    sendEmailBtn: "إرسال إيميل مختوم عبر الإنترنت الآن",
    sendingEmailBtn: "جارٍ إرسال البريد المختوم...",
    openCloudInboxBtn: "فتح الرسالة المرسلة في صندوق البريد السحابي",
    instantMailtoBtn: "أو فتح الرسالة جاهزة في تطبيق البريد بجهازك",
    msgIdLabel: "معرّف الرسالة:",
    inlineEmailTitle: "ربط Gmail (أو Resend) مباشرة من هنا بدون فتح .env.local",
    inlineEmailDesc:
      "أدخل بريدك وكلمة مرور التطبيقات (16 حرفاً) ليتم حفظها وتفعيل الإرسال المباشر إلى بريدك الحقيقي فوراً:",
    gmailUserLabel: "بريدك Gmail المرسل",
    gmailPassLabel: "كلمة مرور التطبيقات (Google App Password)",
    getAppPassLink: "استخراج App Password من Google",
    resendKeyLabel: "أو مفتاح Resend API (اختياري)",
    saveConfigBtn: "حفظ وتفعيل الإرسال المباشر فوراً",
    savingConfigBtn: "جارٍ الحفظ والتفعيل...",
    phoneLabel: "رقم هاتف المستلم (+213)",
    phonePlaceholder: "0550123456 أو +213550123456",
    sendSmsBtn: "إرسال رسالة SMS حقيقية لهاتفي عبر Twilio",
    sendingSmsBtn: "جارٍ الإرسال عبر Twilio...",
    inlineSmsTitle: "ربط مفاتيح Twilio مباشرة من المتصفح",
    inlineSmsDesc:
      "الصق مفاتيحك من console.twilio.com هنا لتفعيل الإرسال الفوري للهواتف الجزائرية (+213):",
    sidInputLabel: "Account SID (يبدأ بـ AC)",
    tokenInputLabel: "Auth Token",
    fromInputLabel: "رقم الإرسال Twilio From Number",
    sidLabel: "معرّف الرسالة في Twilio:",
  },
  en: {
    heading: "Live Stamped Dispatch Center (Email + Twilio SMS)",
    subtitle:
      "Send real anti-phishing stamped emails right away (works out-of-the-box via Cloud SMTP, or connect your Gmail right here with zero manual file edits).",
    recheckBtn: "Check Channels",
    tabEmail: "Real Stamped Email",
    tabSms: "Twilio SMS (+213)",
    emailLive: "Direct Email Active",
    emailCloudReady: "Cloud SMTP Ready",
    smsLive: "Twilio Connected",
    awaitingKeys: "Quick Setup Available",
    phraseLabel: "Personal Anti-Phishing Stamp to Embed",
    phrasePlaceholder: "Bachir34",
    emailInputLabel: "Recipient Email Address",
    emailPlaceholder: "yourname@gmail.com",
    sendEmailBtn: "Send Stamped Email Over Internet Now",
    sendingEmailBtn: "Sending Stamped Email...",
    openCloudInboxBtn: "Open Delivered Email in Live Cloud Inbox",
    instantMailtoBtn: "Or Open Pre-Stamped Email in Device Mail App",
    msgIdLabel: "Message ID:",
    inlineEmailTitle: "Connect Gmail (or Resend) Directly Here — No File Edits",
    inlineEmailDesc:
      "Enter your Gmail and 16-char App Password below to save and activate direct inbox delivery immediately:",
    gmailUserLabel: "Sender Gmail Address",
    gmailPassLabel: "16-Char Google App Password",
    getAppPassLink: "Get Google App Password",
    resendKeyLabel: "Or Resend API Key (optional)",
    saveConfigBtn: "Save & Activate Direct Delivery",
    savingConfigBtn: "Saving & Activating...",
    phoneLabel: "Recipient Mobile (+213)",
    phonePlaceholder: "0550123456 or +213550123456",
    sendSmsBtn: "Send Real SMS to My Phone via Twilio",
    sendingSmsBtn: "Dispatching via Twilio...",
    inlineSmsTitle: "Connect Twilio Credentials Directly Here",
    inlineSmsDesc:
      "Paste your keys from console.twilio.com to activate real +213 SMS delivery immediately:",
    sidInputLabel: "Account SID (starts with AC)",
    tokenInputLabel: "Auth Token",
    fromInputLabel: "Twilio From Number (+1...)",
    sidLabel: "Twilio Message SID:",
  },
} as const;

export function TwilioLiveTester() {
  const { locale, dir } = useI18n();
  const isAr = locale === "ar";
  const t = COPY[locale];

  const [smsStatus, setSmsStatus] = useState<TwilioStatusPayload | null>(null);
  const [emailStatus, setEmailStatus] = useState<EmailStatusPayload | null>(null);
  const [checking, setChecking] = useState(true);

  const [secretPhrase, setSecretPhrase] = useState("Bachir34");

  const [emailTo, setEmailTo] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailOutcome, setEmailOutcome] = useState<EmailOutcome | null>(null);

  // Inline Email Config State
  const [gmailUser, setGmailUser] = useState("");
  const [gmailPass, setGmailPass] = useState("");
  const [resendKey, setResendKey] = useState("");
  const [savingEmailCfg, setSavingEmailCfg] = useState(false);
  const [emailCfgMsg, setEmailCfgMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // SMS Send & Inline Twilio Config State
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
      if (emailRes.ok) setEmailStatus((await emailRes.json()) as EmailStatusPayload);
    } catch {
      // ignore transient network check error
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void loadChannels();
  }, [loadChannels]);

  const handleSaveEmailConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailCfgMsg(null);
    setSavingEmailCfg(true);
    try {
      const payload: Record<string, string> = {};
      if (gmailUser.trim()) payload.GMAIL_USER = gmailUser.trim();
      if (gmailPass.trim()) payload.GMAIL_APP_PASSWORD = gmailPass.trim();
      if (resendKey.trim()) payload.RESEND_API_KEY = resendKey.trim();

      const res = await fetch("/api/v1/gateway/configure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.emailStatus) setEmailStatus(data.emailStatus);
      setEmailCfgMsg({
        ok: Boolean(data.ok),
        text: isAr ? data.messageAr : data.messageEn,
      });
    } catch {
      setEmailCfgMsg({
        ok: false,
        text: isAr ? "تعذر حفظ الإعدادات." : "Could not save configuration.",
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
          email: emailTo,
          secretPhrase,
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
        messageEn: "Could not reach server to dispatch email.",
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
        body: JSON.stringify({
          phone,
          secretPhrase,
          locale,
        }),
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

  const mailtoHref = `mailto:${encodeURIComponent(emailTo.trim())}?subject=${encodeURIComponent(
    `[${secretPhrase.trim() || "Bachir34"}] ${
      isAr
        ? "إشعار أمان موثق من ShieldCode DZ"
        : "ShieldCode DZ Verified Security Notice"
    }`
  )}&body=${encodeURIComponent(
    isAr
      ? `ختم الأمان الشخصي لمكافحة التصيد: [${
          secretPhrase.trim() || "Bachir34"
        }]\n\nهذه رسالة موثقة صادرة من منصة ShieldCode DZ. تحقق دائماً من وجود ختمك السري أعلاه قبل الضغط على أي رابط.`
      : `Personal Anti-Phishing Security Stamp: [${
          secretPhrase.trim() || "Bachir34"
        }]\n\nThis is a verified notice from ShieldCode DZ. Always confirm your personal stamp above before clicking any link.`
  )}`;

  return (
    <section dir={dir} className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-2">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col gap-6">
        {/* Header & Live Channel Badges */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 dark:border-white/10 pb-5">
          <div className="flex items-start gap-3.5 max-w-2xl">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 border border-primary/30 text-primary dark:text-secondary-aqua">
              <Mail className="size-5" />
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

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Badge className="bg-success/15 text-success border border-success/30">
              <Mail className="size-3.5 me-1.5" />
              {emailStatus?.configured
                ? `${t.emailLive} (${emailStatus.provider})`
                : t.emailCloudReady}
            </Badge>

            <Badge
              variant={smsStatus?.configured ? "default" : "outline"}
              className={
                smsStatus?.configured
                  ? "bg-success/15 text-success border border-success/30"
                  : "border-primary/30 text-primary dark:text-secondary-aqua"
              }
            >
              <Smartphone className="size-3.5 me-1.5" />
              {smsStatus?.configured ? t.smsLive : `SMS: ${t.awaitingKeys}`}
            </Badge>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadChannels}
              disabled={checking}
              className="gap-1.5 text-xs"
            >
              {checking ? <Spinner className="size-3.5" /> : <RefreshCw className="size-3.5" />}
              <span>{t.recheckBtn}</span>
            </Button>
          </div>
        </div>

        {/* Dual Channel Tabs */}
        <Tabs defaultValue="email" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="email" className="gap-1.5">
              <Mail className="size-4" />
              <span>{t.tabEmail}</span>
            </TabsTrigger>
            <TabsTrigger value="sms" className="gap-1.5">
              <Smartphone className="size-4" />
              <span>{t.tabSms}</span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: REAL STAMPED EMAIL DISPATCH + INLINE GMAIL SETUP */}
          <TabsContent value="email" className="mt-0">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleSendEmail}
                className="lg:col-span-7 flex flex-col gap-4 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="live-email-to" className="text-xs font-bold text-foreground">
                      {t.emailInputLabel}
                    </label>
                    <Input
                      id="live-email-to"
                      type="email"
                      dir="ltr"
                      required
                      value={emailTo}
                      onChange={(e) => setEmailTo(e.target.value)}
                      placeholder={t.emailPlaceholder}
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
                      value={secretPhrase}
                      onChange={(e) => setSecretPhrase(e.target.value)}
                      placeholder={t.phrasePlaceholder}
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={sendingEmail || !emailTo.includes("@")}
                  className="min-h-[46px] w-full bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
                >
                  {sendingEmail ? <Spinner className="size-4" /> : <Send className="size-4" />}
                  <span>{sendingEmail ? t.sendingEmailBtn : t.sendEmailBtn}</span>
                </Button>

                <Button
                  asChild
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full gap-1.5 text-xs"
                >
                  <a href={mailtoHref}>
                    <ExternalLink className="size-3.5" />
                    <span>{t.instantMailtoBtn}</span>
                  </a>
                </Button>

                {emailOutcome && (
                  <div
                    className={`rounded-xl border p-4 text-xs font-bold flex flex-col gap-2.5 ${
                      emailOutcome.ok
                        ? "border-success/40 bg-success/10 text-success"
                        : "border-destructive/40 bg-destructive/10 text-destructive"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {emailOutcome.ok ? (
                        <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                      )}
                      <span className="leading-relaxed">
                        {isAr ? emailOutcome.messageAr : emailOutcome.messageEn}
                      </span>
                    </div>

                    {emailOutcome.previewUrl && (
                      <Button
                        asChild
                        size="sm"
                        className="w-full bg-success text-white hover:bg-success/90 gap-1.5"
                      >
                        <a
                          href={emailOutcome.previewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="size-3.5" />
                          <span>{t.openCloudInboxBtn}</span>
                        </a>
                      </Button>
                    )}

                    {emailOutcome.messageId && (
                      <p className="font-mono tabular-nums text-foreground" dir="ltr">
                        {t.msgIdLabel} {emailOutcome.messageId}
                      </p>
                    )}
                  </div>
                )}
              </form>

              {/* Inline Browser Setup for Real Gmail / Resend (Zero File Editing!) */}
              <form
                onSubmit={handleSaveEmailConfig}
                className="lg:col-span-5 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-5 flex flex-col gap-3"
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="size-4 text-primary shrink-0" />
                  <h3 className="text-sm font-extrabold text-foreground">
                    {t.inlineEmailTitle}
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t.inlineEmailDesc}
                </p>

                <div className="flex flex-col gap-1">
                  <label htmlFor="cfg-gmail-user" className="text-xs font-bold text-foreground">
                    {t.gmailUserLabel}
                  </label>
                  <Input
                    id="cfg-gmail-user"
                    type="email"
                    dir="ltr"
                    value={gmailUser}
                    onChange={(e) => setGmailUser(e.target.value)}
                    placeholder="yourname@gmail.com"
                  />
                </div>

                <div className="flex flex-col gap-1">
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
                      <span>{t.getAppPassLink}</span>
                      <ExternalLink className="size-3" />
                    </a>
                  </div>
                  <Input
                    id="cfg-gmail-pass"
                    type="password"
                    dir="ltr"
                    value={gmailPass}
                    onChange={(e) => setGmailPass(e.target.value)}
                    placeholder="xxxx xxxx xxxx xxxx"
                    className="font-mono"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="cfg-resend-key" className="text-xs font-bold text-muted-foreground">
                    {t.resendKeyLabel}
                  </label>
                  <Input
                    id="cfg-resend-key"
                    type="password"
                    dir="ltr"
                    value={resendKey}
                    onChange={(e) => setResendKey(e.target.value)}
                    placeholder="re_..."
                    className="font-mono"
                  />
                </div>

                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  disabled={
                    savingEmailCfg ||
                    ((!gmailUser.trim() || !gmailPass.trim()) && !resendKey.trim())
                  }
                  className="w-full mt-1"
                >
                  {savingEmailCfg ? t.savingConfigBtn : t.saveConfigBtn}
                </Button>

                {emailCfgMsg && (
                  <p
                    className={`text-xs font-bold ${
                      emailCfgMsg.ok ? "text-success" : "text-destructive"
                    }`}
                  >
                    {emailCfgMsg.text}
                  </p>
                )}
              </form>
            </div>
          </TabsContent>

          {/* TAB 2: TWILIO +213 LIVE SMS DISPATCH + INLINE TWILIO SETUP */}
          <TabsContent value="sms" className="mt-0">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleSendSms}
                className="lg:col-span-7 flex flex-col gap-4 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                      className="font-mono tabular-nums"
                    />
                    {dzCheck.valid && (
                      <p className="text-xs font-bold text-primary dark:text-secondary-aqua" dir="ltr">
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
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={sendingSms || phone.trim().length < 8}
                  className="min-h-[46px] w-full bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
                >
                  {sendingSms ? <Spinner className="size-4" /> : <Send className="size-4" />}
                  <span>{sendingSms ? t.sendingSmsBtn : t.sendSmsBtn}</span>
                </Button>

                {smsOutcome && (
                  <div
                    className={`rounded-xl border p-3.5 text-xs font-bold flex flex-col gap-1.5 ${
                      smsOutcome.ok
                        ? "border-success/40 bg-success/10 text-success"
                        : "border-destructive/40 bg-destructive/10 text-destructive"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {smsOutcome.ok ? (
                        <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                      )}
                      <span className="leading-relaxed">
                        {isAr ? smsOutcome.messageAr : smsOutcome.messageEn}
                      </span>
                    </div>
                    {smsOutcome.sid && (
                      <p className="font-mono tabular-nums text-foreground ps-6" dir="ltr">
                        {t.sidLabel} {smsOutcome.sid}
                      </p>
                    )}
                  </div>
                )}
              </form>

              <form
                onSubmit={handleSaveSmsConfig}
                className="lg:col-span-5 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-5 flex flex-col gap-3"
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="size-4 text-primary shrink-0" />
                  <h3 className="text-sm font-extrabold text-foreground">
                    {t.inlineSmsTitle}
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t.inlineSmsDesc}
                </p>

                <div className="flex flex-col gap-1">
                  <label htmlFor="cfg-twilio-sid" className="text-xs font-bold text-foreground">
                    {t.sidInputLabel}
                  </label>
                  <Input
                    id="cfg-twilio-sid"
                    type="text"
                    dir="ltr"
                    value={twilioSid}
                    onChange={(e) => setTwilioSid(e.target.value)}
                    placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    className="font-mono"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="cfg-twilio-token" className="text-xs font-bold text-foreground">
                    {t.tokenInputLabel}
                  </label>
                  <Input
                    id="cfg-twilio-token"
                    type="password"
                    dir="ltr"
                    value={twilioToken}
                    onChange={(e) => setTwilioToken(e.target.value)}
                    placeholder="Auth Token"
                    className="font-mono"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="cfg-twilio-from" className="text-xs font-bold text-foreground">
                    {t.fromInputLabel}
                  </label>
                  <Input
                    id="cfg-twilio-from"
                    type="text"
                    dir="ltr"
                    value={twilioFrom}
                    onChange={(e) => setTwilioFrom(e.target.value)}
                    placeholder="+15017122661"
                    className="font-mono"
                  />
                </div>

                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  disabled={
                    savingSmsCfg ||
                    !twilioSid.trim() ||
                    !twilioToken.trim() ||
                    !twilioFrom.trim()
                  }
                  className="w-full mt-1"
                >
                  {savingSmsCfg ? t.savingConfigBtn : t.saveConfigBtn}
                </Button>

                {smsCfgMsg && (
                  <p
                    className={`text-xs font-bold ${
                      smsCfgMsg.ok ? "text-success" : "text-destructive"
                    }`}
                  >
                    {smsCfgMsg.text}
                  </p>
                )}
              </form>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}
