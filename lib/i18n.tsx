"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { SupportedLocale } from "@/lib/currency";
import { DirectionProvider } from "@/components/ui/direction";

/**
 * Strict Algerian Market Localization:
 * ONLY Arabic ('ar') and English ('en') are permitted.
 */
export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ["ar", "en"] as const;
export const DEFAULT_LOCALE: SupportedLocale = "ar";
const STORAGE_KEY = "shieldcode_locale";

export type TextDirection = "rtl" | "ltr";

interface TranslationDictionary {
  brandSubtitle: string;
  navDeliveryPhrase: string;
  navEdahabia: string;
  navStore: string;
  navOnboarding: string;
  navVault: string;
  navDeveloper: string;
  verifiedBadge: string;
  secureCheckout: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  ctaOnboarding: string;
  ctaVault: string;
  featuredProducts: string;
  addToCart: string;
  buyNow: string;
  reviewsLabel: string;
  howItWorksTitle: string;
  testAccountsTitle: string;
  activeInstitutionsTitle: string;
  footerTitle: string;
  footerSubtitle: string;
}

const TRANSLATIONS: Record<SupportedLocale, TranslationDictionary> = {
  ar: {
    brandSubtitle: "محمي بواسطة SecurePay • المنصة الجزائرية الموحدة لكافة المعاملات",
    navDeliveryPhrase: "رمز الأمان الشامل",
    navEdahabia: "درع البطاقة الذهبية",
    navStore: "المتجر والدفع البيومتري",
    navOnboarding: "التوثيق (5 خطوات)",
    navVault: "محاكي الهاتف الفوري",
    navDeveloper: "بوابة المطورين والـ API",
    verifiedBadge: "البريد والهاتف موثقان",
    secureCheckout: "معاملات آمنة",
    heroBadge: "حماية شاملة ضد التصيد والاحتيال",
    heroTitle: "حماية شاملة لمعاملاتك البنكية والدفع الإلكتروني وتوصيل الطرود",
    heroSubtitle:
      "كافة تحويلاتك البنكية، مدفوعات البطاقة الذهبية، وطلبات التوصيل محمية بالتحقق البيومتري المباشر وكلمة الأمان السرية الخاصة بك.",
    ctaOnboarding: "توثيق البريد والهاتف (5 خطوات)",
    ctaVault: "إعداد رمز الأمان (Vault)",
    featuredProducts: "المنتجات المميزة",
    addToCart: "أضف إلى السلة",
    buyNow: "شراء آمن",
    reviewsLabel: "تقييم",
    howItWorksTitle: "كيف يحميك نظام SecurePay؟",
    testAccountsTitle: "حسابات تجريبية (الجزائر)",
    activeInstitutionsTitle:
      "المؤسسات المالية والبريدية الجزائرية المعتمدة",
    footerTitle:
      "محمي بواسطة SecurePay Gateway وخزنة ShieldCode الجزائرية",
    footerSubtitle:
      "جميع المعاملات تتطلب موافقة صاحب الحساب وتخضع للقانون 18-07",
  },
  en: {
    brandSubtitle: "Protected by SecurePay • Unified Platform for All Transactions",
    navDeliveryPhrase: "Universal Security Phrase",
    navEdahabia: "Edahabia Card Shield",
    navStore: "Store & Biometric Pay",
    navOnboarding: "Onboarding (5 Steps)",
    navVault: "Live Phone Simulator",
    navDeveloper: "Developer API Portal",
    verifiedBadge: "Email & Phone Verified",
    secureCheckout: "Secure Transactions",
    heroBadge: "Universal Anti-Phishing Protection Active",
    heroTitle: "Complete Protection for Banking, Card Payments, and Parcel Delivery",
    heroSubtitle:
      "Every bank transfer, Edahabia payment, and delivery confirmation is verified with a live selfie check and your personal anti-phishing phrase.",
    ctaOnboarding: "Email & Phone Verification (5-Step Onboarding)",
    ctaVault: "Configure Security Code (Vault)",
    featuredProducts: "Featured Products",
    addToCart: "Add to Cart",
    buyNow: "Secure Buy",
    reviewsLabel: "reviews",
    howItWorksTitle: "How SecurePay Protects You",
    testAccountsTitle: "Test Accounts (Algeria)",
    activeInstitutionsTitle:
      "Active Algerian Financial & Postal Institutions",
    footerTitle:
      "Protected by SecurePay Gateway & ShieldCode Security Vault",
    footerSubtitle:
      "All transactions require account owner approval under Law 18-07",
  },
};

interface I18nContextValue {
  locale: SupportedLocale;
  dir: TextDirection;
  isRtl: boolean;
  setLocale: (next: SupportedLocale) => void;
  toggleLocale: () => void;
  t: (key: keyof TranslationDictionary) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<SupportedLocale>(DEFAULT_LOCALE);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "ar" || saved === "en") {
        setLocaleState(saved);
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }, []);

  const dir: TextDirection = locale === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.lang = locale;
    root.dir = dir;
  }, [locale, dir]);

  const setLocale = useCallback((next: SupportedLocale) => {
    if (next === "ar" || next === "en") {
      setLocaleState(next);
      if (typeof document !== "undefined") {
        document.documentElement.lang = next;
        document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
      }
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const next: SupportedLocale = prev === "ar" ? "en" : "ar";
      if (typeof document !== "undefined") {
        document.documentElement.lang = next;
        document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
      }
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  const t = useCallback(
    (key: keyof TranslationDictionary) => TRANSLATIONS[locale][key],
    [locale]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      dir,
      isRtl: dir === "rtl",
      setLocale,
      toggleLocale,
      t,
    }),
    [locale, dir, setLocale, toggleLocale, t]
  );

  return (
    <I18nContext.Provider value={value}>
      <DirectionProvider dir={dir}>{children}</DirectionProvider>
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      locale: DEFAULT_LOCALE,
      dir: "rtl",
      isRtl: true,
      setLocale: () => {},
      toggleLocale: () => {},
      t: (key) => TRANSLATIONS[DEFAULT_LOCALE][key],
    };
  }
  return ctx;
}
