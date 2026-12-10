"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Smartphone,
  Sparkles,
  Wifi,
  BatteryCharging,
  Signal,
  CheckCircle2,
  KeyRound,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
  Landmark,
  CreditCard,
  Truck,
  Globe,
  type LucideIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

type PhoneTxCategory = "edahabia" | "banking" | "financial" | "delivery" | "all";

interface ScenarioOption {
  id: PhoneTxCategory;
  icon: LucideIcon;
  ar: string;
  en: string;
  smsAr: (code: string) => string;
  smsEn: (code: string) => string;
}

const SCENARIO_OPTIONS: readonly ScenarioOption[] = [
  {
    id: "edahabia",
    icon: CreditCard,
    ar: "البطاقة الذهبية",
    en: "Edahabia",
    smsAr: (code) =>
      `بريد الجزائر (الذهبية •••• 4821) مختومة بالرمز [${code}]: عملية دفع بمبلغ 8,500 د.ج. رمز التحقق OTP: 619402.`,
    smsEn: (code) =>
      `Algérie Poste Edahabia (•••• 4821) stamped with [${code}]: 8,500 DZD payment. Auth OTP: 619402.`,
  },
  {
    id: "banking",
    icon: Landmark,
    ar: "بنكية وتحويلات",
    en: "Banking",
    smsAr: (code) =>
      `معاملة بنكية مختومة بالرمز [${code}]: تحويل مبلغ 45,000 د.ج. رمز التحقق OTP: 849201.`,
    smsEn: (code) =>
      `Banking transfer stamped with [${code}]: 45,000 DZD transfer initiated. Auth OTP: 849201.`,
  },
  {
    id: "financial",
    icon: CreditCard,
    ar: "مالية وفواتير",
    en: "Finance",
    smsAr: (code) =>
      `معاملة مالية ودفع فاتورة مختومة بالرمز [${code}]: تسديد 12,500 د.ج. كود التأكيد: 849201.`,
    smsEn: (code) =>
      `Financial payment stamped with [${code}]: 12,500 DZD bill settlement. Auth OTP: 849201.`,
  },
  {
    id: "delivery",
    icon: Truck,
    ar: "توصيل وتسوق",
    en: "Delivery",
    smsAr: (code) =>
      `إشعار توصيل وطلب مختوم بالرمز [${code}]: شحنتك في الطريق للاستلام. كود التسليم: 849201.`,
    smsEn: (code) =>
      `Delivery & order update stamped with [${code}]: Package out for delivery. Code: 849201.`,
  },
  {
    id: "all",
    icon: Globe,
    ar: "كافة المعاملات",
    en: "All",
    smsAr: (code) =>
      `معاملة رسمية شاملة مختومة بالرمز [${code}]: توثيق حسابك ومعاملاتك. رمز التحقق: 849201.`,
    smsEn: (code) =>
      `Official transaction stamped with [${code}]: Universal account verification OTP: 849201.`,
  },
];

const SAMPLE_CODES = ["Algeria34", "Safe77", "Atlas99", "Baridi88", "Dinar55"] as const;

export const AntiPhishingSetup = React.memo(function AntiPhishingSetup({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const { locale } = useI18n();
  const [code, setCode] = useState("Bachir34");
  const [category, setCategory] = useState<PhoneTxCategory>("edahabia");
  const [secureLinkEnabled, setSecureLinkEnabled] = useState(true);
  const [pulseKey, setPulseKey] = useState(0);
  const badgeRef = useRef<HTMLSpanElement | null>(null);

  const isAr = locale === "ar";
  const displayCode = code.trim() || (isAr ? "رمزك_هنا" : "YourCode");
  const activeScenario =
    SCENARIO_OPTIONS.find((item) => item.id === category) ?? SCENARIO_OPTIONS[0];
  const smsMessageText = isAr
    ? activeScenario.smsAr(displayCode)
    : activeScenario.smsEn(displayCode);
  const secureTestHref = `/go/demoAppleSecureLink001?word=${encodeURIComponent(displayCode)}`;

  useEffect(() => {
    const el = badgeRef.current;
    if (!el) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    el.animate(
      [{ transform: "scale(0.95)" }, { transform: "scale(1)" }],
      {
        duration: 200,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      }
    );
  }, [pulseKey, category]);

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCode(e.target.value.slice(0, 20));
    setPulseKey((k) => k + 1);
  };

  const handleRandomCode = () => {
    const pick = SAMPLE_CODES[Math.floor(Math.random() * SAMPLE_CODES.length)];
    setCode(pick);
    setPulseKey((k) => k + 1);
  };

  const content = (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* 1. Control Panel */}
          <div className="md:col-span-6 rounded-3xl border border-[#cbe8e5] dark:border-[#133c48] bg-white/95 dark:bg-[#061820]/95 p-6 shadow-retina-card space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="live-phone-sim-input"
                  className="flex items-center gap-2 text-base font-bold text-[#0b1e23] dark:text-[#ecfeff]"
                >
                  <KeyRound className="h-4 w-4 shrink-0 text-[#0d9488] dark:text-[#14b8a6]" />
                  <span>
                    {isAr
                      ? "محاكي رمز الأمان في رسائل SMS"
                      : "Live SMS Security Code Simulator"}
                  </span>
                </label>
                <p className="text-xs text-[#47656b] dark:text-[#94b8be]">
                  {isAr
                    ? "اكتب كلمتك السرية واختر نوع المعاملة لمعاينة ختم الحماية والرابط الآمن مباشرة."
                    : "Type your secret code and pick a transaction type to preview the live SMS stamp and secure link."}
                </p>
              </div>
              <span className="shrink-0 font-mono text-xs font-bold text-[#0d9488] dark:text-[#14b8a6]">
                {code.length}/20
              </span>
            </div>

            <div className="relative">
              <Input
                id="live-phone-sim-input"
                type="text"
                value={code}
                onChange={handleCodeChange}
                placeholder={isAr ? "اكتب رمزك هنا..." : "Type your code here..."}
                className="h-12 rounded-xl border border-[#cbe8e5] dark:border-[#133c48] bg-[#f4fbfa] dark:bg-[#020c12] px-4 pe-24 font-mono text-base font-bold text-[#0d9488] dark:text-[#22d3ee] placeholder:text-[#47656b]/60 dark:placeholder:text-[#94b8be]/50 focus-visible:border-[#0d9488] dark:focus-visible:border-[#14b8a6]"
              />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={handleRandomCode}
                className="absolute end-1.5 top-1/2 -translate-y-1/2 min-h-[36px] rounded-lg bg-[#e6f7f5] dark:bg-[#0b2630] px-3 text-xs font-bold text-[#0d9488] dark:text-[#22d3ee] hover:bg-[#cbe8e5] dark:hover:bg-[#133c48]"
              >
                <Sparkles className="h-3.5 w-3.5 me-1" />
                {isAr ? "تلقائي" : "Auto"}
              </Button>
            </div>

            {/* Uniform 5-Pill Scenario Strip */}
            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#47656b] dark:text-[#94b8be]">
                {isAr ? "نوع المعاملة:" : "Transaction scenario:"}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SCENARIO_OPTIONS.map((item) => {
                  const Icon = item.icon;
                  const active = category === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCategory(item.id)}
                      className={`inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors duration-200 ${
                        active
                          ? "bg-[#e6f7f5] dark:bg-[#0b2630] border-[#0d9488] dark:border-[#14b8a6] text-[#0b1e23] dark:text-[#ecfeff]"
                          : "bg-[#f4fbfa] dark:bg-[#020c12] border-[#cbe8e5] dark:border-[#133c48] text-[#47656b] dark:text-[#94b8be] hover:text-[#0b1e23] dark:hover:text-[#ecfeff]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 text-[#0d9488] dark:text-[#14b8a6]" />
                      <span>{isAr ? item.ar : item.en}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Distilled Secure Link Action Row */}
            <div className="pt-4 border-t border-[#cbe8e5] dark:border-[#133c48] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                aria-pressed={secureLinkEnabled}
                onClick={() => setSecureLinkEnabled((v) => !v)}
                className={`inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors duration-200 ${
                  secureLinkEnabled
                    ? "bg-[#e6f7f5] dark:bg-[#0b2630] border-[#0d9488] dark:border-[#14b8a6] text-[#0b1e23] dark:text-[#ecfeff]"
                    : "bg-[#f4fbfa] dark:bg-[#020c12] border-[#cbe8e5] dark:border-[#133c48] text-[#47656b] dark:text-[#94b8be]"
                }`}
              >
                {secureLinkEnabled ? (
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0d9488] dark:text-[#14b8a6]" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#47656b] dark:text-[#94b8be]" />
                )}
                <span>
                  {isAr
                    ? secureLinkEnabled
                      ? "حماية الروابط: مفعّل"
                      : "حماية الروابط: معطّل"
                    : secureLinkEnabled
                      ? "Link Guard: On"
                      : "Link Guard: Off"}
                </span>
              </button>

              {secureLinkEnabled && (
                <Link
                  href={secureTestHref}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-600 px-4 py-2 text-xs font-bold text-white transition-colors duration-200"
                >
                  <span>
                    {isAr ? `اختبار /go بكلمة [${displayCode}]` : `Test /go with [${displayCode}]`}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </Link>
              )}
            </div>
          </div>

          {/* 2. Mobile Phone Screen Preview */}
          <div className="md:col-span-6 flex justify-center">
            <div
              dir="ltr"
              className="w-full max-w-[320px] rounded-3xl border-2 border-[#133c48] bg-[#020c12] p-4 shadow-retina-glass text-[#ecfeff]"
            >
              {/* Status Bar */}
              <div className="flex items-center justify-between px-3 pt-1 pb-3 text-xs font-semibold text-[#94b8be]">
                <span>9:41</span>
                <div className="h-4 w-24 rounded-full bg-[#061820] border border-[#133c48]" />
                <div className="flex items-center gap-1.5">
                  <Signal className="h-3 w-3" />
                  <Wifi className="h-3 w-3" />
                  <BatteryCharging className="h-3.5 w-3.5 text-[#14b8a6]" />
                </div>
              </div>

              {/* SMS Sender Header */}
              <div className="flex items-center gap-2.5 border-b border-[#133c48] pb-3 px-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0b2630] border border-[#133c48] text-[#22d3ee]">
                  <Smartphone className="h-4 w-4" />
                </div>
                <div className="text-left min-w-0">
                  <p className="text-xs font-bold text-[#ecfeff] truncate">
                    ShieldCode Universal SMS
                  </p>
                  <p className="text-xs text-[#94b8be] truncate">
                    Banking • Finance • Delivery
                  </p>
                </div>
              </div>

              {/* SMS Conversation Body */}
              <div className="py-5 px-2 space-y-3 min-h-[210px] flex flex-col justify-center">
                <div className="text-center text-xs text-[#94b8be]">
                  Today • 9:41 AM
                </div>

                <div className="rounded-2xl rounded-tl-sm border border-[#133c48] bg-[#061820] p-4 text-left text-xs leading-relaxed text-[#ecfeff]">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#14b8a6]">
                      {isAr ? "رمز الأمان:" : "Security Code:"}
                    </span>
                    <span
                      ref={badgeRef}
                      className="inline-flex items-center rounded-lg bg-teal-700 px-2.5 py-0.5 font-mono text-xs font-bold text-white"
                    >
                      [{displayCode}]
                    </span>
                  </div>

                  <p className="text-[#ecfeff]/90">{smsMessageText}</p>

                  {secureLinkEnabled && (
                    <div className="mt-2.5 pt-2.5 border-t border-[#133c48]">
                      <Link
                        href={secureTestHref}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#020c12] border border-[#133c48] px-2.5 py-1.5 text-xs font-mono text-[#22d3ee] hover:border-[#14b8a6] hover:text-[#ecfeff] transition-colors duration-200 max-w-full"
                        title={
                          isAr
                            ? "اضغط لتجربة صفحة التحقق الآمنة /go/:hash"
                            : "Click to test /go/:hash interstitial verification"
                        }
                      >
                        <ExternalLink className="h-3 w-3 shrink-0 text-[#14b8a6]" />
                        <span className="truncate">
                          https://shieldcode.dz/go/demoAppleSecureLink001
                        </span>
                      </Link>
                    </div>
                  )}

                  <div className="mt-2.5 flex items-center gap-1.5 text-xs font-bold text-[#14b8a6]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {isAr
                        ? "مختوم برمز الأمان الشامل"
                        : "Verified with your universal security code"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Home Indicator Bar */}
              <div className="mx-auto mt-2 h-1 w-28 rounded-full bg-[#133c48]" />
            </div>
          </div>
        </div>
  );

  if (embedded) {
    return (
      <div className="glass-panel rounded-3xl p-5 sm:p-7 text-[#0b1e23] dark:text-[#ecfeff]">
        {content}
      </div>
    );
  }

  return (
    <section className="w-full py-10 px-4 sm:px-6 text-[#0b1e23] dark:text-[#ecfeff]">
      <div className="mx-auto max-w-4xl">{content}</div>
    </section>
  );
});
