"use client";

import React from "react";
import Link from "next/link";
import {
  CreditCard,
  ShoppingBag,
  LockKeyhole,
  Building2,
  Smartphone,
  Code2,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { EcommerceDeliveryPhraseSetup } from "@/components/ecommerce-delivery-phrase-setup";
import { useI18n } from "@/lib/i18n";

const HUB_PAGES = [
  {
    href: "/edahabia",
    titleAr: "درع البطاقة الذهبية",
    titleEn: "Edahabia Card Shield",
    descAr: "ربط وفحص بطاقة بريد الجزائر 6280 دون حفظ CVV2",
    descEn: "Link and shield your Algérie Poste 6280 card without storing CVV2",
    icon: CreditCard,
    isEdahabia: true,
  },
  {
    href: "/store",
    titleAr: "المتجر والدفع البيومتري",
    titleEn: "Biometric Store & Pay",
    descAr: "تجربة دفع حية بالبطاقة الذهبية وCIB وتصديق السيلفي",
    descEn: "Live Edahabia & CIB checkout with biometric selfie verification",
    icon: ShoppingBag,
    isEdahabia: false,
  },
  {
    href: "/vault",
    titleAr: "الخزنة والمصادقة الثنائية (2FA)",
    titleEn: "Vault, Google 2FA & Safe URL",
    descAr: "Google Authenticator + فاحص الروابط المشبوهة + البريد وSMS المشفر",
    descEn: "Google Authenticator TOTP + Safe Browsing scanner + stamped email & SMS",
    icon: LockKeyhole,
    isEdahabia: false,
  },
  {
    href: "/accounts",
    titleAr: "دليل البنوك الجزائرية",
    titleEn: "Algerian Banks Directory",
    descAr: "فحص حسابات RIP/RIB لـ 16 مؤسسة مالية وبريدية معتمدة",
    descEn: "Verify 20-digit RIP/RIB across 16 active Algerian institutions",
    icon: Building2,
    isEdahabia: false,
  },
  {
    href: "/mobile",
    titleAr: "تطبيق الهاتف النقال",
    titleEn: "Mobile Companion App",
    descAr: "مشروع Expo / React Native الأصيل ومحاكي البصمة الفوري",
    descEn: "Native Expo / React Native app with instant biometric approval",
    icon: Smartphone,
    isEdahabia: false,
  },
  {
    href: "/developer",
    titleAr: "بوابة المطورين والـ API",
    titleEn: "Developer API Portal",
    descAr: "توليد مفاتيح الربط SHA-256 وتحليلات المعاملات للمؤسسات",
    descEn: "Provision SHA-256 API keys and monitor institutional analytics",
    icon: Code2,
    isEdahabia: false,
  },
] as const;

const COPY = {
  ar: {
    heading: "مركز السيادة والأمان المالي الجزائري",
    subtitle:
      "كل وحدة أصبحت في صفحة مستقلة وفائقة السرعة — تنقّل بسلاسة عبر القائمة الزجاجية أو البطاقات السريعة أدناه، وفعّل كلمتك السرية الموحدة فوراً.",
    openPage: "فتح الصفحة",
  },
  en: {
    heading: "Algerian Sovereign Security & Payment Hub",
    subtitle:
      "Every module now lives on its own blazing-fast dedicated route — jump seamlessly via the glass sidebar or quick cards below, and configure your universal phrase right away.",
    openPage: "Open Page",
  },
} as const;

export function HomeHubView() {
  const { locale, dir } = useI18n();
  const isAr = locale === "ar";
  const t = COPY[locale];
  const DirArrow = dir === "rtl" ? ArrowLeft : ArrowRight;

  return (
    <div dir={dir} className="pb-12">
      {/* Compact Multi-Page Hub Header & Quick Launch Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-4">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            {t.heading}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-muted-foreground max-w-3xl leading-relaxed">
            {t.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {HUB_PAGES.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                className="glass-panel group rounded-2xl p-5 flex flex-col justify-between gap-4 transition-transform duration-200 ease-out hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl border ${
                      item.isEdahabia
                        ? "border-tertiary-amber/40 bg-tertiary-amber/12 text-tertiary-amber"
                        : "border-primary/30 bg-primary/10 text-primary dark:text-secondary-aqua"
                    }`}
                  >
                    <Icon className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-extrabold text-foreground group-hover:text-primary dark:group-hover:text-secondary-aqua transition-colors">
                      {isAr ? item.titleAr : item.titleEn}
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                      {isAr ? item.descAr : item.descEn}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5 text-xs font-bold text-primary dark:text-secondary-aqua">
                  <span>{t.openPage}</span>
                  <DirArrow className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Primary Interactive Universal Phrase Hub (100% Bilingual AR/EN) */}
      <EcommerceDeliveryPhraseSetup />
    </div>
  );
}
