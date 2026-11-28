"use client";

import React, { useState } from "react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import {
  ShieldCheck,
  ShieldAlert,
  Fingerprint,
  CreditCard,
  ScanSearch,
  UserCheck,
  Lock,
  Unlock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Smartphone,
  Terminal,
  Wifi,
  BatteryCharging,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n";
import { toAsciiDigits, normalizeAndValidateDzPhone } from "@/lib/edahabia";
import { cn } from "@/lib/utils";

type MobileTab = "shield" | "cards" | "sms" | "account";

interface DemoMobileTx {
  id: string;
  merchantAr: string;
  merchantEn: string;
  categoryAr: string;
  categoryEn: string;
  amountDzd: number;
  cardMasked: string;
  stampShown: string;
  stampMatches: boolean;
  timeAr: string;
  timeEn: string;
  status: "pending" | "approved" | "rejected";
}

const INITIAL_TXS: DemoMobileTx[] = [
  {
    id: "mob-tx-1",
    merchantAr: "اتصالات الجزائر — إيدوم فايبر",
    merchantEn: "Algérie Télécom — Idoom Fibre",
    categoryAr: "فاتورة رسمية • بوابة SATIM",
    categoryEn: "Official Utility • SATIM Gateway",
    amountDzd: 3600,
    cardMasked: "6280 •••• •••• 4829",
    stampShown: "صقر-الأوراس-29",
    stampMatches: true,
    timeAr: "منذ 18 ث",
    timeEn: "18s ago",
    status: "pending",
  },
  {
    id: "mob-tx-2",
    merchantAr: "متجر إلكتروني مجهول المصدر",
    merchantEn: "Unverified External Store",
    categoryAr: "طلب خصم بدون ختم مطابق",
    categoryEn: "Unstamped Debit Attempt",
    amountDzd: 48500,
    cardMasked: "6280 •••• •••• 4829",
    stampShown: "—",
    stampMatches: false,
    timeAr: "منذ 2 د",
    timeEn: "2m ago",
    status: "pending",
  },
];

function validateRipRibMod97(raw: string): { valid: boolean; key?: string; isPoste: boolean } {
  const cleaned = toAsciiDigits(raw || "").replace(/[^0-9]/g, "");
  const isPoste = cleaned.startsWith("00799999");
  if (cleaned.length !== 20) return { valid: false, isPoste };
  const base18 = cleaned.slice(0, 18);
  const key2 = cleaned.slice(18, 20);
  let rem = 0;
  for (let i = 0; i < base18.length; i++) {
    rem = (rem * 10 + Number(base18[i])) % 97;
  }
  rem = (rem * 100) % 97;
  const expected = String(97 - rem).padStart(2, "0");
  return { valid: key2 === expected, key: expected, isPoste };
}

function formatDzdAmount(amount: number): string {
  const [intPart, decPart] = amount.toFixed(2).split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${grouped}.${decPart} DZD`;
}

const COPY = {
  ar: {
    pageHeading: "تطبيق الهاتف النقال ShieldCode DZ",
    pageDesc:
      "مشروع مستقل مبني بـ Expo / React Native لأنظمة iOS و Android — يمكنك تفاعلياً تجربة شاشات التطبيق الحية أدناه أو تشغيله مباشرة من مجلد mobile-app.",
    tabShield: "الدرع",
    tabCards: "بطاقاتي",
    tabSms: "كاشف التصيد",
    tabAccount: "حسابي",
    shieldHeading: "درع التصديق الفوري",
    shieldSub: "تحقق من ختمك السري قبل تمرير أي خصم بالبصمة",
    activeStampLabel: "ختم الأمان الشخصي النشط",
    incomingLabel: "طلبات الدفع الواردة",
    stampMatched: "الختم مطابق",
    stampMissing: "تحذير: بدون ختمك السري — غالباً محاولة تصيد!",
    approveBio: "تأكيد بالبصمة",
    scanningBio: "جارٍ مسح البصمة...",
    rejectBlock: "رفض وحظر",
    approvedState: "تم التصديق البيومتري وتمرير الدفعة",
    rejectedState: "تم رفض العملية وحظر المصدر",
    cardFrozenWarn: "البطاقة مجمّدة حالياً — أعد تفعيلها من تبويب بطاقاتي",
    resetDemo: "إعادة ضبط العمليات التجريبية",
    cardsHeading: "الخزنة والبطاقة الذهبية",
    cardsSub: "فهرسة عمياء HMAC-SHA256 دون حفظ CVV2 أو الرقم السري",
    posteBrand: "بريد الجزائر",
    expiryLabel: "الصلاحية",
    holderLabel: "حامل البطاقة",
    freezeBtn: "تجميد فوري للبطاقة عبر الإنترنت",
    unfreezeBtn: "البطاقة مجمّدة — اضغط لإعادة التفعيل",
    ripHeading: "فاحص الحسابات (RIP / RIB — 20 رقماً)",
    ripValidPoste: "حساب بريدي جاري صحيح (Modulo-97 مطابق)",
    ripValidBank: "حساب بنكي CIB صحيح (Modulo-97 مطابق)",
    ripInvalid: "رقم RIP/RIB غير مكتمل أو مفتاح التحقق غير مطابق",
    smsHeading: "كاشف رسائل التصيد",
    smsSub: "افحص أي رسالة SMS واردة للتأكد من وجود ختمك السري وخلوها من الروابط المزيفة",
    presetLegit: "رسالة شرعية",
    presetPhish: "رسالة احتيال",
    verdictSafe: "رسالة موثّقة ومختومة بكود الأمان الشخصي",
    verdictPhish: "تحذير: رسالة تصيد احتيالي تنتحل صفة مؤسسة مالية!",
    verdictWarn: "رسالة غير مختومة — لا تضغط على أي رابط",
    accountHeading: "الهوية والختم السري",
    accountSub: "متوافق مع القانون الجزائري 18-07 (النمط الهجين)",
    phoneLabel: "رقم الهاتف الموثّق (+213)",
    stampEditLabel: "تدوير ختم الأمان الشخصي",
    saveStamp: "حفظ الختم الجديد",
    savedToast: "تم تحديث الختم السري في جميع الشاشات",
    projectPanelHeading: "بنية المشروع الثاني (mobile-app/)",
    projectPanelDesc:
      "كود مصدري أصيل جاهز للتشغيل على أجهزة Android و iOS عبر Expo Router وربط مباشر مع Supabase Auth وخادم Rust/Axum.",
    archItem1: "المصادقة: +213 (موبيليس 06، جيزي 07، أوريدو 05) مع تخزين الجلسة في Keychain / Keystore المشفر.",
    archItem2: "التصديق البيومتري: بصمة الوجه والإصبع عبر expo-local-authentication مع اهتزاز لمسي فوري.",
    archItem3: "الأمان المالي: فحص Modulo-97 محلي لـ 20 رقماً (RIP/RIB) وحجز اللون الذهبي للبطاقة الذهبية حصراً.",
    runCmdLabel: "أوامر التشغيل المحلي للمشروع الثاني",
  },
  en: {
    pageHeading: "ShieldCode DZ Native Mobile App",
    pageDesc:
      "Standalone Expo / React Native project for iOS & Android — interact with every live screen below or launch directly from the mobile-app directory.",
    tabShield: "Shield",
    tabCards: "Cards",
    tabSms: "SMS Guard",
    tabAccount: "Account",
    shieldHeading: "Instant Approval Shield",
    shieldSub: "Verify your personal stamp before biometric approval",
    activeStampLabel: "Active Personal Stamp",
    incomingLabel: "Incoming Requests",
    stampMatched: "Stamp Verified",
    stampMissing: "Warning: Missing personal stamp — likely phishing!",
    approveBio: "Biometric Approve",
    scanningBio: "Scanning FaceID...",
    rejectBlock: "Reject & Block",
    approvedState: "Biometrically verified & approved",
    rejectedState: "Transaction rejected & source blocked",
    cardFrozenWarn: "Card is currently frozen — unfreeze in Cards tab",
    resetDemo: "Reset Demo Requests",
    cardsHeading: "Edahabia & AEAD Vault",
    cardsSub: "Zero-knowledge HMAC-SHA256 blind indexing — no CVV2/PIN stored",
    posteBrand: "Algérie Poste",
    expiryLabel: "VALID THRU",
    holderLabel: "CARDHOLDER",
    freezeBtn: "Instant Online Card Freeze",
    unfreezeBtn: "Card Frozen — Tap to Unfreeze",
    ripHeading: "20-Digit RIP / RIB Validator",
    ripValidPoste: "Valid Algérie Poste RIP (Modulo-97 verified)",
    ripValidBank: "Valid CIB Bank RIB (Modulo-97 verified)",
    ripInvalid: "Incomplete 20-digit number or invalid Modulo-97 checksum",
    smsHeading: "SMS Phishing Scanner",
    smsSub: "Inspect any incoming SMS for your personal stamp and spoofed domains",
    presetLegit: "Legit SMS",
    presetPhish: "Phishing SMS",
    verdictSafe: "Verified SMS stamped with your secret code",
    verdictPhish: "Danger: Spoofed banking/postal phishing SMS detected!",
    verdictWarn: "Unstamped SMS — proceed with caution",
    accountHeading: "Identity & Secret Stamp",
    accountSub: "Compliant with Algerian Law 18-07 (Hybrid Architecture)",
    phoneLabel: "Verified Algerian Mobile (+213)",
    stampEditLabel: "Rotate Personal Anti-Phishing Stamp",
    saveStamp: "Save New Stamp",
    savedToast: "Personal stamp updated across all screens",
    projectPanelHeading: "Second Project Structure (mobile-app/)",
    projectPanelDesc:
      "Production-ready native codebase built with Expo Router, wired to Supabase +213 OTP and our sovereign Rust/Axum API.",
    archItem1: "Auth: +213 (Mobilis 06, Djezzy 07, Ooredoo 05) backed by hardware Keychain / Keystore.",
    archItem2: "Biometrics: Native FaceID / Fingerprint prompt via expo-local-authentication + haptics.",
    archItem3: "Financial Safety: Offline 20-digit RIP/RIB Modulo-97 check & strict Edahabia BIN 6280 gold isolation.",
    runCmdLabel: "Quick Start Commands (mobile-app/)",
  },
} as const;

export function MobileCompanionSimulator() {
  const { locale, dir } = useI18n();
  const t = COPY[locale];
  const isAr = locale === "ar";

  const [activeTab, setActiveTab] = useState<MobileTab>("shield");
  const [personalStamp, setPersonalStamp] = useState("صقر-الأوراس-29");
  const [draftStamp, setDraftStamp] = useState("صقر-الأوراس-29");
  const [stampSaved, setStampSaved] = useState(false);

  const [phoneInput, setPhoneInput] = useState("0550123456");
  const [cardFrozen, setCardFrozen] = useState(false);
  const [freezeAlert, setFreezeAlert] = useState(false);

  const [txs, setTxs] = useState<DemoMobileTx[]>(INITIAL_TXS);
  const [scanningId, setScanningId] = useState<string | null>(null);

  const [ripInput, setRipInput] = useState("00799999002481930501");
  const [smsText, setSmsText] = useState(
    "بريد الجزائر: رمز تأكيد الدفع هو 841920 لمبلغ 3600.00 د.ج. الختم السري: [صقر-الأوراس-29]"
  );

  const ripStatus = validateRipRibMod97(ripInput);
  const phoneCheck = normalizeAndValidateDzPhone(phoneInput);

  const hasPhishingLink =
    /(baridimob-[a-z0-9-]+\.|eccp-[a-z0-9-]+\.|poste-dz-verify|cvv|الرقم السري)/i.test(
      smsText
    );
  const hasStampInSms =
    personalStamp.trim().length >= 3 && smsText.includes(personalStamp.trim());

  const handleDecision = (id: string, decision: "approved" | "rejected") => {
    if (decision === "approved" && cardFrozen) {
      setFreezeAlert(true);
      setTimeout(() => setFreezeAlert(false), 3000);
      return;
    }

    if (decision === "approved") {
      setScanningId(id);
      setTimeout(() => {
        setTxs((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status: "approved" } : item))
        );
        setScanningId(null);
      }, 650);
    } else {
      setTxs((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: "rejected" } : item))
      );
    }
  };

  const handleSaveStamp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftStamp.trim();
    if (cleaned.length < 3) return;
    setPersonalStamp(cleaned);
    setTxs((prev) =>
      prev.map((tx) =>
        tx.stampMatches ? { ...tx, stampShown: cleaned } : tx
      )
    );
    setStampSaved(true);
    setTimeout(() => setStampSaved(false), 2500);
  };

  return (
    <LazyMotion features={domAnimation}>
      <div dir={dir} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">
            {t.pageHeading}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-muted-foreground max-w-3xl">
            {t.pageDesc}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive Mobile Device Frame */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-[392px] rounded-[36px] border-4 border-border dark:border-white/15 bg-card shadow-xl overflow-hidden flex flex-col min-h-[700px]">
              {/* Mobile Status Bar */}
              <div
                dir="ltr"
                className="flex items-center justify-between px-6 pt-3 pb-2 text-xs font-mono tabular-nums text-muted-foreground bg-muted/30"
              >
                <span className="font-bold text-foreground">09:41</span>
                <div className="h-4 w-24 rounded-full bg-foreground/10 dark:bg-white/10" />
                <div className="flex items-center gap-1.5">
                  <Wifi className="size-3.5" />
                  <BatteryCharging className="size-4 text-success" />
                </div>
              </div>

              {/* Active Screen Viewport */}
              <div className="flex-1 p-5 flex flex-col gap-4 overflow-y-auto">
                {activeTab === "shield" && (
                  <>
                    <div>
                      <h2 className="text-xl font-extrabold text-foreground">
                        {t.shieldHeading}
                      </h2>
                      <p className="text-xs text-muted-foreground mt-1">
                        {t.shieldSub}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-primary/25 bg-primary/10 p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ShieldCheck className="size-5 text-primary shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground">
                            {t.activeStampLabel}
                          </p>
                          <p className="text-sm font-extrabold text-primary truncate">
                            [{personalStamp}]
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" className="border-primary/30 text-primary font-mono text-xs" dir="ltr">
                        AEAD
                      </Badge>
                    </div>

                    {freezeAlert && (
                      <div className="rounded-xl bg-destructive/15 border border-destructive/30 p-3 text-xs font-bold text-destructive">
                        {t.cardFrozenWarn}
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-foreground">
                        {t.incomingLabel} ({txs.filter((x) => x.status === "pending").length})
                      </h3>
                      {txs.some((x) => x.status !== "pending") && (
                        <button
                          type="button"
                          onClick={() => setTxs(INITIAL_TXS)}
                          className="text-xs font-bold text-primary hover:underline"
                        >
                          {t.resetDemo}
                        </button>
                      )}
                    </div>

                    <div className="flex flex-col gap-3">
                      {txs.map((tx) => (
                        <div
                          key={tx.id}
                          className={cn(
                            "rounded-2xl border p-4 flex flex-col gap-2.5 bg-muted/25",
                            tx.stampMatches
                              ? "border-border"
                              : "border-destructive/50"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-extrabold text-foreground">
                              {isAr ? tx.merchantAr : tx.merchantEn}
                            </p>
                            <span className="text-xs text-muted-foreground shrink-0">
                              {isAr ? tx.timeAr : tx.timeEn}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {isAr ? tx.categoryAr : tx.categoryEn}
                          </p>

                          <div className="flex items-baseline justify-between pt-1">
                            <p className="text-xl font-extrabold text-foreground font-mono tabular-nums" dir="ltr">
                              {formatDzdAmount(tx.amountDzd)}
                            </p>
                            <span className="text-xs font-mono tabular-nums text-muted-foreground" dir="ltr">
                              {tx.cardMasked}
                            </span>
                          </div>

                          <div
                            className={cn(
                              "rounded-xl px-3 py-2 flex items-center gap-2 text-xs font-bold",
                              tx.stampMatches
                                ? "bg-success/12 text-success"
                                : "bg-destructive/12 text-destructive"
                            )}
                          >
                            {tx.stampMatches ? (
                              <ShieldCheck className="size-4 shrink-0" />
                            ) : (
                              <ShieldAlert className="size-4 shrink-0" />
                            )}
                            <span className="truncate">
                              {tx.stampMatches
                                ? `${t.stampMatched}: [${tx.stampShown}]`
                                : t.stampMissing}
                            </span>
                          </div>

                          {tx.status === "pending" ? (
                            <div className="flex gap-2 pt-1">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleDecision(tx.id, "rejected")}
                                disabled={scanningId === tx.id}
                                className="flex-1 border-destructive/40 text-destructive hover:bg-destructive/10"
                              >
                                <XCircle className="size-4 me-1" />
                                {t.rejectBlock}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => handleDecision(tx.id, "approved")}
                                disabled={scanningId === tx.id}
                                className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
                              >
                                <Fingerprint className="size-4 me-1" />
                                {scanningId === tx.id ? t.scanningBio : t.approveBio}
                              </Button>
                            </div>
                          ) : (
                            <div
                              className={cn(
                                "flex items-center gap-1.5 pt-1 text-xs font-bold",
                                tx.status === "approved"
                                  ? "text-success"
                                  : "text-destructive"
                              )}
                            >
                              {tx.status === "approved" ? (
                                <CheckCircle2 className="size-4 shrink-0" />
                              ) : (
                                <XCircle className="size-4 shrink-0" />
                              )}
                              <span>
                                {tx.status === "approved"
                                  ? t.approvedState
                                  : t.rejectedState}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {activeTab === "cards" && (
                  <>
                    <div>
                      <h2 className="text-xl font-extrabold text-foreground">
                        {t.cardsHeading}
                      </h2>
                      <p className="text-xs text-muted-foreground mt-1">
                        {t.cardsSub}
                      </p>
                    </div>

                    {/* Edahabia Card Surface — Gold strictly reserved for Edahabia per DESIGN.md */}
                    <div
                      className={cn(
                        "rounded-2xl p-5 border border-tertiary-amber/60 bg-[#17140a] text-white flex flex-col gap-5 transition-opacity",
                        cardFrozen && "opacity-60"
                      )}
                    >
                      <div className="flex items-center justify-between" dir="ltr">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-tertiary-amber/20 px-2.5 py-1 text-xs font-bold text-tertiary-amber font-mono tabular-nums">
                          <CreditCard className="size-3.5" />
                          BIN 6280
                        </span>
                        <span className="text-sm font-extrabold">{t.posteBrand}</span>
                      </div>

                      <p className="text-xl font-extrabold font-mono tabular-nums tracking-wider" dir="ltr">
                        6280 7419 •••• 4829
                      </p>

                      <div className="flex items-center justify-between text-xs" dir="ltr">
                        <div>
                          <p className="text-white/60">{t.expiryLabel}</p>
                          <p className="font-mono font-bold tabular-nums">09/28</p>
                        </div>
                        <div className="text-end">
                          <p className="text-white/60">{t.holderLabel}</p>
                          <p className="font-mono font-bold">BACHIR EL IBRAHIMI</p>
                        </div>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant={cardFrozen ? "default" : "outline"}
                      onClick={() => setCardFrozen((f) => !f)}
                      className="w-full"
                    >
                      {cardFrozen ? (
                        <Unlock className="size-4 me-2" />
                      ) : (
                        <Lock className="size-4 me-2 text-destructive" />
                      )}
                      {cardFrozen ? t.unfreezeBtn : t.freezeBtn}
                    </Button>

                    <div className="rounded-2xl border border-border bg-muted/25 p-4 flex flex-col gap-3">
                      <h3 className="text-sm font-extrabold text-foreground">
                        {t.ripHeading}
                      </h3>
                      <Input
                        dir="ltr"
                        maxLength={20}
                        value={ripInput}
                        onChange={(e) => setRipInput(e.target.value)}
                        className="font-mono tabular-nums"
                      />
                      <div
                        className={cn(
                          "flex items-center gap-2 text-xs font-bold",
                          ripStatus.valid ? "text-success" : "text-destructive"
                        )}
                      >
                        {ripStatus.valid ? (
                          <CheckCircle2 className="size-4 shrink-0" />
                        ) : (
                          <AlertTriangle className="size-4 shrink-0" />
                        )}
                        <span>
                          {ripStatus.valid
                            ? ripStatus.isPoste
                              ? t.ripValidPoste
                              : t.ripValidBank
                            : t.ripInvalid}
                        </span>
                      </div>
                    </div>
                  </>
                )}

                {activeTab === "sms" && (
                  <>
                    <div>
                      <h2 className="text-xl font-extrabold text-foreground">
                        {t.smsHeading}
                      </h2>
                      <p className="text-xs text-muted-foreground mt-1">
                        {t.smsSub}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1 text-xs"
                        onClick={() =>
                          setSmsText(
                            `بريد الجزائر: رمز تأكيد الدفع هو 841920 لمبلغ 3600.00 د.ج. الختم السري: [${personalStamp}]`
                          )
                        }
                      >
                        {t.presetLegit}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1 text-xs text-destructive border-destructive/30"
                        onClick={() =>
                          setSmsText(
                            "تنبيه عاجل: تم إيقاف بطاقتك الذهبية! أدخل الرقم السري CVV عبر https://baridimob-secure-dz.com"
                          )
                        }
                      >
                        {t.presetPhish}
                      </Button>
                    </div>

                    <Textarea
                      rows={4}
                      value={smsText}
                      onChange={(e) => setSmsText(e.target.value)}
                      className="text-sm"
                    />

                    <div
                      className={cn(
                        "rounded-2xl border p-4 flex items-start gap-2.5",
                        hasPhishingLink
                          ? "border-destructive/50 bg-destructive/10 text-destructive"
                          : hasStampInSms
                            ? "border-success/50 bg-success/10 text-success"
                            : "border-secondary-cyan/50 bg-secondary-cyan/10 text-secondary-cyan"
                      )}
                    >
                      {hasPhishingLink ? (
                        <ShieldAlert className="size-5 shrink-0 mt-0.5" />
                      ) : hasStampInSms ? (
                        <ShieldCheck className="size-5 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="size-5 shrink-0 mt-0.5" />
                      )}
                      <p className="text-xs font-extrabold leading-relaxed">
                        {hasPhishingLink
                          ? t.verdictPhish
                          : hasStampInSms
                            ? t.verdictSafe
                            : t.verdictWarn}
                      </p>
                    </div>
                  </>
                )}

                {activeTab === "account" && (
                  <>
                    <div>
                      <h2 className="text-xl font-extrabold text-foreground">
                        {t.accountHeading}
                      </h2>
                      <p className="text-xs text-muted-foreground mt-1">
                        {t.accountSub}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-border bg-muted/25 p-4 flex flex-col gap-2.5">
                      <label className="text-xs font-bold text-foreground">
                        {t.phoneLabel}
                      </label>
                      <Input
                        dir="ltr"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        className="font-mono tabular-nums"
                      />
                      {phoneCheck.valid && (
                        <p className="text-xs font-bold text-primary" dir="ltr">
                          {phoneCheck.operator} • {phoneCheck.normalized}
                        </p>
                      )}
                    </div>

                    <form
                      onSubmit={handleSaveStamp}
                      className="rounded-2xl border border-border bg-muted/25 p-4 flex flex-col gap-3"
                    >
                      <label className="text-xs font-bold text-foreground">
                        {t.stampEditLabel}
                      </label>
                      <Input
                        value={draftStamp}
                        onChange={(e) => setDraftStamp(e.target.value)}
                      />
                      <Button type="submit" size="sm" className="w-full">
                        {t.saveStamp}
                      </Button>
                      {stampSaved && (
                        <p className="text-xs font-bold text-success flex items-center gap-1.5">
                          <CheckCircle2 className="size-4 shrink-0" />
                          {t.savedToast}
                        </p>
                      )}
                    </form>
                  </>
                )}
              </div>

              {/* Native-Style Bottom Tab Bar */}
              <nav className="border-t border-border bg-card/95 px-2 py-2 grid grid-cols-4 gap-1">
                {(
                  [
                    { id: "shield", label: t.tabShield, icon: ShieldCheck },
                    { id: "cards", label: t.tabCards, icon: CreditCard },
                    { id: "sms", label: t.tabSms, icon: ScanSearch },
                    { id: "account", label: t.tabAccount, icon: UserCheck },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "relative flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold transition-colors",
                        active
                          ? "text-primary"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {active && (
                        <m.span
                          layoutId="mobile-bottom-tab"
                          transition={{ type: "spring", stiffness: 400, damping: 32 }}
                          className="pointer-events-none absolute inset-0 rounded-xl bg-primary/10"
                        />
                      )}
                      <Icon className="relative z-10 size-4" />
                      <span className="relative z-10 truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Companion Architecture & Quick-Start Panel */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            <div className="glass-panel rounded-2xl p-6 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
                  <Smartphone className="size-5" />
                </div>
                <h2 className="text-xl font-extrabold text-foreground">
                  {t.projectPanelHeading}
                </h2>
              </div>

              <p className="text-sm text-muted-foreground leading-relaxed">
                {t.projectPanelDesc}
              </p>

              <ul className="flex flex-col gap-3 text-sm text-foreground divide-y divide-border/60">
                <li className="pt-2 flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-success shrink-0 mt-1" />
                  <span>{t.archItem1}</span>
                </li>
                <li className="pt-3 flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-success shrink-0 mt-1" />
                  <span>{t.archItem2}</span>
                </li>
                <li className="pt-3 flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-success shrink-0 mt-1" />
                  <span>{t.archItem3}</span>
                </li>
              </ul>
            </div>

            <div className="glass-panel rounded-2xl p-6 flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <Terminal className="size-4 text-primary shrink-0" />
                <h3 className="text-base font-extrabold text-foreground">
                  {t.runCmdLabel}
                </h3>
              </div>

              <pre
                dir="ltr"
                className="rounded-xl bg-muted/60 border border-border p-4 text-xs font-mono overflow-x-auto text-foreground leading-relaxed"
              >
{`cd mobile-app
cp .env.example .env
npm install
npx expo start`}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </LazyMotion>
  );
}
