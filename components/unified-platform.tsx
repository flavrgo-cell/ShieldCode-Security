"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
  useReducedMotion,
} from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ShoppingCart,
  Shield,
  ShieldCheck,
  Camera,
  Mail,
  CheckCircle,
  Lock,
  Star,
  KeyRound,
  Layers,
  Building2,
  ExternalLink,
  CreditCard,
  Code2,
  LogOut,
  Copy,
  Check,
  LayoutGrid,
  SlidersHorizontal,
  Menu,
  X,
} from "lucide-react";
import { Toaster, toast } from "sonner";
import { EcommerceDeliveryPhraseSetup } from "@/components/ecommerce-delivery-phrase-setup";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShieldCodeBrandLogo } from "@/components/vector-graphics";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import { formatDzd } from "@/lib/currency";

const CheckoutModal = dynamic(
  () => import("@/components/checkout-modal").then((m) => m.CheckoutModal),
  { ssr: false }
);

const EdahabiaCardShield = dynamic(
  () =>
    import("@/components/edahabia-card-shield").then(
      (m) => m.EdahabiaCardShield
    ),
  {
    loading: () => (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-96 rounded-3xl bg-slate-200/50 dark:bg-slate-800/40" />
      </div>
    ),
  }
);

const AntiPhishingSetup = dynamic(
  () =>
    import("@/components/anti-phishing-setup").then((m) => m.AntiPhishingSetup),
  {
    loading: () => <div className="h-80 w-full bg-slate-950/90" />,
  }
);

const AlgerianAccountsDirectory = dynamic(
  () =>
    import("@/components/algerian-accounts-directory").then(
      (m) => m.AlgerianAccountsDirectory
    ),
  {
    loading: () => (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-96 rounded-3xl bg-slate-200/50 dark:bg-slate-800/40" />
      </div>
    ),
  }
);

const products = [
  {
    id: 1,
    name: "Premium Wireless Headphones",
    nameAr: "سماعات رأس لاسلكية احترافية",
    description: "High-quality sound with active noise cancellation",
    descriptionAr: "صوت نقي عالي الدقة مع عزل نشط للضوضاء وبطارية تدوم 30 ساعة",
    price: 42000,
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop",
    rating: 4.8,
    reviews: 124,
    badge: "Best Seller",
    badgeAr: "الأكثر مبيعاً",
  },
  {
    id: 2,
    name: "Smart Watch Pro",
    nameAr: "ساعة ذكية احترافية Pro",
    description: "Track your fitness and stay connected",
    descriptionAr: "متابعة دقيقة للمؤشرات الحيوية والنشاط الرياضي مع شاشة AMOLED",
    price: 63000,
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=300&fit=crop",
    rating: 4.9,
    reviews: 89,
    badge: "New",
    badgeAr: "جديد",
  },
  {
    id: 3,
    name: "Portable Power Bank",
    nameAr: "شاحن متنقل سريع 20000mAh",
    description: "20000mAh fast charging for all devices",
    descriptionAr: "شحن فائق السرعة بقدرة 65W لجميع الهواتف والأجهزة اللوحية",
    price: 11500,
    image:
      "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=400&h=300&fit=crop",
    rating: 4.7,
    reviews: 256,
  },
  {
    id: 4,
    name: "Wireless Earbuds",
    nameAr: "سماعات أذن لاسلكية عازلة للصوت",
    description: "Crystal clear audio with 24h battery life",
    descriptionAr: "مكالمات واضحة بتقنية عزل الرياح مع علبة شحن تدوم 24 ساعة",
    price: 21000,
    image:
      "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=400&h=300&fit=crop",
    rating: 4.6,
    reviews: 198,
  },
];

const securityFeatures = [
  {
    icon: Camera,
    titleAr: "المصادقة البيومترية بالسيلفي",
    titleEn: "Selfie Verification",
    descAr: "تتطلب كل عملية دفع صورة حية عبر الكاميرا للتحقق من هوية حامل البطاقة",
    descEn: "Every payment requires a real-time photo to verify identity",
  },
  {
    icon: Mail,
    titleAr: "إشعار فوري موثق",
    titleEn: "Email Confirmation",
    descAr: "يتلقى صاحب الحساب إشعاراً فورياً يتضمن رمز الأمان الشخصي لمكافحة التصيد",
    descEn:
      "Account owner receives instant notification with your anti-phishing code",
  },
  {
    icon: Shield,
    titleAr: "رمز الأمان ضد التصيد",
    titleEn: "Anti-Phishing Code",
    descAr: "كلمتك السرية الشخصية تؤكد أن نافذة الدفع والإشعار أصليان 100%",
    descEn: "Your personal secret code confirms the email is legitimate",
  },
  {
    icon: CheckCircle,
    titleAr: "اعتماد صاحب الحساب",
    titleEn: "Owner Approval",
    descAr: "لا يكتمل الخصم المالي إلا بعد مطابقة الهوية واعتماد صاحب الحساب",
    descEn: "Transactions only complete after account owner approval",
  },
];

const preloadCheckoutModal = () => {
  if (typeof window !== "undefined") {
    void import("@/components/checkout-modal");
  }
};

const VERIFICATION_PIPELINE_STEPS = [
  {
    titleAr: "اختيار وسيلة الدفع",
    titleEn: "Select Payment Method",
    descAr:
      "اختر البطاقة الذهبية (بريد الجزائر)، تطبيق بريدي موب، أو بطاقة CIB البنكية.",
    descEn: "Choose Edahabia card, BaridiMob, or CIB bank card.",
    icon: CreditCard,
  },
  {
    titleAr: "التحقق الحي بالسيلفي",
    titleEn: "Selfie Biometric Check",
    descAr:
      "التقاط صورة ذاتية حية بالكاميرا للتأكد من وجود حامل البطاقة الفعلي.",
    descEn: "Capture real-time live selfie ensuring cardholder presence.",
    icon: Camera,
  },
  {
    titleAr: "مطابقة كود الأمان",
    titleEn: "Secret Phrase Match",
    descAr:
      "ظهور كلمتك السرية الخاصة لتتأكد أن صفحة الدفع أصلية وليست صفحة تصيد.",
    descEn: "Your secret code appears proving the checkout page is authentic.",
    icon: ShieldCheck,
  },
  {
    titleAr: "التسوية المالية المؤمنة",
    titleEn: "Approved Settlement",
    descAr:
      "إتمام المعاملة فور مطابقة المعايير وإصدار إيصال الدفع المشفر بنجاح.",
    descEn: "Transaction completes and encrypted receipt is issued.",
    icon: CheckCircle,
  },
] as const;

const SANDBOX_TEST_ACCOUNTS = [
  {
    num: "6280••••4821",
    raw: "6280482100000000",
    labelAr: "البطاقة الذهبية",
    labelEn: "Edahabia",
    subAr: "بريد الجزائر (BIN 6280)",
    subEn: "Algérie Poste",
    border: "border-amber-500/50 dark:border-amber-500/40",
    badgeBg: "bg-amber-500/15 text-amber-900 dark:text-amber-300",
  },
  {
    num: "BARI-12345",
    raw: "BARI-12345",
    labelAr: "بريدي موب",
    labelEn: "BaridiMob",
    subAr: "الدفع الفوري النقال",
    subEn: "Instant Mobile",
    border: "border-teal-500/50 dark:border-teal-500/40",
    badgeBg: "bg-teal-500/15 text-teal-900 dark:text-teal-300",
  },
  {
    num: "ECCP-11111",
    raw: "ECCP-11111",
    labelAr: "بطاقة بنكية CIB",
    labelEn: "CIB ECCP",
    subAr: "البنوك الجزائرية",
    subEn: "Algerian Banks",
    border: "border-cyan-500/50 dark:border-cyan-500/40",
    badgeBg: "bg-cyan-500/15 text-cyan-900 dark:text-cyan-300",
  },
  {
    num: "RDPAY-67890",
    raw: "RDPAY-67890",
    labelAr: "RedotPay فيزا",
    labelEn: "RedotPay Visa",
    subAr: "بطاقة دولية",
    subEn: "International Card",
    border: "border-rose-500/50 dark:border-rose-500/40",
    badgeBg: "bg-rose-500/15 text-rose-900 dark:text-rose-300",
  },
] as const;

export type InitialSection = "all" | "b2b" | "store" | "onboarding" | "vault";
type WorkspaceModuleKey =
  | "all"
  | "phrase"
  | "edahabia"
  | "banks"
  | "store"
  | "vault";

export function UnifiedPlatform({
  initialSection = "all",
}: {
  initialSection?: InitialSection;
}) {
  const { locale, dir, t } = useI18n();
  const isAr = locale === "ar";
  const prefersReduced = useReducedMotion();
  const { accessToken, user, signOut } = useAuth();
  const router = useRouter();
  const [checkoutProduct, setCheckoutProduct] = useState<
    (typeof products)[0] | null
  >(null);
  const [cart, setCart] = useState<typeof products>([]);
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);
  const [activeModule, setActiveModule] = useState<WorkspaceModuleKey>("all");
  const [focusMode, setFocusMode] = useState<boolean>(false);
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    };
  }, []);

  const copyToClipboard = useCallback(
    (text: string, label: string) => {
      if (typeof window !== "undefined" && navigator.clipboard) {
        navigator.clipboard.writeText(text);
        setCopiedAccount(text);
        toast.success(
          isAr
            ? `تم نسخ ${label} (${text}) إلى الحافظة`
            : `Copied ${label} (${text}) to clipboard`
        );
        if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
        copyTimeoutRef.current = setTimeout(() => setCopiedAccount(null), 2000);
      }
    },
    [isAr]
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (initialSection === "b2b") {
        document
          .getElementById("shieldcode-b2b2c-section")
          ?.scrollIntoView({ behavior: "smooth" });
      } else if (initialSection === "onboarding") {
        document
          .getElementById("saas-onboarding-section")
          ?.scrollIntoView({ behavior: "smooth" });
      } else if (initialSection === "vault") {
        setActiveModule("vault");
        document
          .getElementById("anti-phishing-vault-section")
          ?.scrollIntoView({ behavior: "smooth" });
      } else if (initialSection === "store") {
        setActiveModule("store");
        document
          .getElementById("techstore-section")
          ?.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [initialSection]);

  const addToCart = useCallback(
    (product: (typeof products)[0]) => {
      setCart((prev) => [...prev, product]);
      const displayName = isAr ? product.nameAr : product.name;
      toast.success(
        isAr
          ? `تمت إضافة "${displayName}" إلى السلة`
          : `Added "${displayName}" to cart`
      );
    },
    [isAr]
  );

  const buyNow = useCallback(
    (product: (typeof products)[0]) => {
      setCheckoutProduct({
        ...product,
        name: isAr ? product.nameAr : product.name,
      });
    },
    [isAr]
  );

  const handleSignOut = useCallback(async () => {
    await signOut();
    router.replace("/register");
  }, [signOut, router]);

  const scrollToSection = useCallback(
    (id: string, moduleKey?: WorkspaceModuleKey) => {
      const scrollBehavior: ScrollBehavior = prefersReduced ? "auto" : "smooth";
      if (moduleKey) {
        setActiveModule(moduleKey);
      }
      if (focusMode && moduleKey && moduleKey !== "all") {
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: scrollBehavior });
        }
        return;
      }
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = setTimeout(() => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: scrollBehavior });
        }
      }, 40);
    },
    [focusMode, prefersReduced]
  );

  const workspaceModules = useMemo<
    {
      key: WorkspaceModuleKey;
      sectionId: string;
      labelAr: string;
      labelEn: string;
      subAr: string;
      subEn: string;
      icon: React.ElementType;
      accentClass: string;
    }[]
  >(
    () => [
      {
        key: "all",
        sectionId: "workspace-top",
        labelAr: "المساحة الشاملة الموحدة",
        labelEn: "Unified Command View",
        subAr: "عرض جميع وحدات الحماية والدفع",
        subEn: "All security & payment modules",
        icon: LayoutGrid,
        accentClass: "text-teal-700 dark:text-teal-300",
      },
      {
        key: "phrase",
        sectionId: "ecommerce-delivery-phrase-section",
        labelAr: t("navDeliveryPhrase"),
        labelEn: t("navDeliveryPhrase"),
        subAr: "كلمة الأمان السرية ضد التصيد",
        subEn: "Anti-phishing secret phrase",
        icon: ShieldCheck,
        accentClass: "text-teal-700 dark:text-teal-300",
      },
      {
        key: "edahabia",
        sectionId: "edahabia-shield-section",
        labelAr: t("navEdahabia"),
        labelEn: t("navEdahabia"),
        subAr: "بريد الجزائر • BIN 6280",
        subEn: "Algérie Poste • BIN 6280",
        icon: CreditCard,
        accentClass: "text-amber-700 dark:text-amber-400",
      },
      {
        key: "banks",
        sectionId: "algerian-accounts-section",
        labelAr: isAr ? "البنوك والحسابات (DZ)" : "DZ Banks & Accounts",
        labelEn: "DZ Banks & Accounts",
        subAr: "16 مؤسسة مالية • فحص RIP/RIB",
        subEn: "16 institutions • RIP/RIB check",
        icon: Building2,
        accentClass: "text-emerald-700 dark:text-emerald-400",
      },
      {
        key: "store",
        sectionId: "techstore-section",
        labelAr: t("navStore"),
        labelEn: t("navStore"),
        subAr: "متجر محمي • دفع بالسيلفي",
        subEn: "Protected store • Selfie pay",
        icon: Layers,
        accentClass: "text-cyan-700 dark:text-cyan-300",
      },
      {
        key: "vault",
        sectionId: "anti-phishing-vault-section",
        labelAr: t("navVault"),
        labelEn: t("navVault"),
        subAr: "محاكاة إشعارات الهاتف الفورية",
        subEn: "Live mobile SMS & OTP vault",
        icon: KeyRound,
        accentClass: "text-teal-700 dark:text-teal-300",
      },
    ],
    [isAr, t]
  );

  const isModuleVisible = (key: WorkspaceModuleKey) => {
    if (!focusMode || activeModule === "all") return true;
    return activeModule === key;
  };

  return (
    <LazyMotion features={domAnimation}>
    <MotionConfig reducedMotion="user">
    <div id="workspace-top" dir={dir} className="min-h-screen grid-wrapper">
      <div className="grid-background" aria-hidden="true" />
      <Toaster position="top-right" richColors />

      {/* ====================================================================
          TWO-ZONE SPATIAL ARCHITECTURE:
          1. Glassmorphic Command Sidebar (aside.glass-sidebar)
          2. Interactive Content Workspace (main)
      ==================================================================== */}
      <div className="relative z-10 flex min-h-screen flex-col lg:flex-row">
        {/* ==================================================================
            ZONE 1: GLASSMORPHIC COMMAND SIDEBAR (Desktop 2-Col Matrix + Adaptive Header)
        ================================================================== */}
        <aside
          aria-label={isAr ? "الشريط الجانبي للتحكم والأمان" : "Security Command Sidebar"}
          className="sc-sb-v1 glass-sidebar no-print sticky top-0 md:static lg:sticky lg:top-0 z-40 w-full border-b lg:h-screen lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-e pt-[env(safe-area-inset-top)] lg:pt-0"
        >
          <div className="sc-v1-inner flex h-full flex-col justify-between">
            <div className="space-y-4">
              {/* Compact Brand Header + Mobile Drawer Controls + Verified Status Pill */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 anti-banding-teal rounded-2xl flex items-center justify-center shadow-retina-glow ring-1 ring-white/25 shrink-0">
                      <ShieldCodeBrandLogo className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <h1 className="font-extrabold text-base leading-tight text-slate-900 dark:text-[#ecfeff] truncate">
                        ShieldCode &amp; TechStore
                      </h1>
                      {accessToken && user ? (
                        <p className="text-xs font-mono font-bold text-[#0d9488] dark:text-[#22d3ee] truncate tabular-nums">
                          {user.email_masked || user.phone_masked} • {t("verifiedBadge")}
                        </p>
                      ) : (
                        <p className="text-xs text-[#47656b] dark:text-[#94b8be] truncate">
                          {t("brandSubtitle")}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Mobile & Tablet Compact Controls */}
                  <div className="flex items-center gap-1.5 lg:hidden shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-[44px] min-w-[44px] gap-1.5 bg-transparent cursor-pointer"
                      onMouseEnter={preloadCheckoutModal}
                      onFocus={preloadCheckoutModal}
                      onClick={() => {
                        if (cart.length > 0) {
                          buyNow(cart[0]);
                        } else {
                          scrollToSection("techstore-section", "store");
                          setMobileNavOpen(false);
                        }
                      }}
                      aria-label={isAr ? "سلة المشتريات" : "Shopping Cart"}
                    >
                      <ShoppingCart className="w-4 h-4" />
                      {cart.length > 0 && (
                        <m.span
                          key={cart.length}
                          initial={{ opacity: 0, scale: prefersReduced ? 1 : 0.78 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                          className="bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold tabular-nums"
                        >
                          {cart.length}
                        </m.span>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-expanded={mobileNavOpen}
                      aria-controls="mobile-command-drawer"
                      aria-label={isAr ? "قائمة المنصة والأدوات" : "Platform Menu"}
                      onClick={() => setMobileNavOpen((prev) => !prev)}
                      className="md:hidden min-h-[44px] min-w-[44px] bg-transparent cursor-pointer"
                    >
                      {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>

                {/* Collapsible on phones <768px, always visible on >=768px */}
                <div
                  id="mobile-command-drawer"
                  className={`${mobileNavOpen ? "block space-y-4 max-h-[75dvh] overflow-y-auto pt-1" : "hidden"} md:block md:space-y-4`}
                >
                  {/* Inline Stream / Focused Segmented Control */}
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#cbe8e5] dark:border-[#133c48] bg-[#e6f7f5]/60 dark:bg-[#0b2630]/70 p-1">
                    <button
                      id="workspace-mode-stream"
                      type="button"
                      aria-pressed={!focusMode}
                      onClick={() => {
                        setFocusMode(false);
                        setActiveModule("all");
                        setMobileNavOpen(false);
                      }}
                      className={`min-h-[40px] sm:min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        !focusMode
                          ? "bg-teal-700 text-white shadow-xs"
                          : "text-[#47656b] dark:text-[#94b8be] hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      {isAr ? "عرض شامل" : "Stream All"}
                    </button>
                    <button
                      id="workspace-mode-focused"
                      type="button"
                      aria-pressed={focusMode}
                      onClick={() => {
                        setFocusMode(true);
                        if (activeModule === "all") setActiveModule("store");
                        setMobileNavOpen(false);
                      }}
                      className={`min-h-[40px] sm:min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        focusMode
                          ? "bg-teal-700 text-white shadow-xs"
                          : "text-[#47656b] dark:text-[#94b8be] hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      {isAr ? "وضع التركيز" : "Focused View"}
                    </button>
                  </div>

                  {/* 2-Column Scannable Icon-First Matrix */}
                  <nav
                    aria-label={isAr ? "وحدات المنصة التفاعلية" : "Interactive Workspace Modules"}
                    className="sc-v1-grid"
                  >
                    {workspaceModules.map((mod) => {
                      const Icon = mod.icon;
                      const isActive = activeModule === mod.key;
                      return (
                        <button
                          id={`sidebar-module-${mod.key}`}
                          key={mod.key}
                          type="button"
                          aria-current={isActive ? "page" : undefined}
                          onClick={() => {
                            setMobileNavOpen(false);
                            if (mod.key === "all") {
                              setFocusMode(false);
                              setActiveModule("all");
                              if (typeof window !== "undefined") {
                                window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
                              }
                            } else {
                              scrollToSection(mod.sectionId, mod.key);
                            }
                          }}
                          className={`sc-v1-tile flex min-h-[48px] flex-col items-center justify-center gap-2 rounded-2xl border text-center transition-colors duration-180 motion-reduce:transition-none cursor-pointer ${
                            isActive
                              ? "border-teal-600/60 dark:border-teal-400/60 bg-teal-500/15 dark:bg-teal-500/20 text-slate-900 dark:text-[#ecfeff] shadow-xs"
                              : "border-[#cbe8e5]/70 dark:border-[#133c48] bg-white/55 dark:bg-[#0b2630]/45 hover:border-teal-600/40 text-slate-800 dark:text-[#ecfeff]"
                          }`}
                        >
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                              isActive
                                ? "border-teal-500/40 bg-teal-600 text-white shadow-xs"
                                : "border-[#cbe8e5] dark:border-[#133c48] bg-[#e6f7f5]/80 dark:bg-[#061820] " + mod.accentClass
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="text-xs font-bold leading-snug line-clamp-2">
                            {isAr ? mod.labelAr : mod.labelEn}
                          </span>
                        </button>
                      );
                    })}
                  </nav>

                  {/* Side-by-Side Portal Links */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#cbe8e5] dark:border-[#133c48]">
                    <Button
                      asChild
                      variant="outline"
                      className="min-h-[44px] justify-center gap-1.5 rounded-xl text-xs border-cyan-500/40 text-cyan-800 dark:text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 font-bold px-2"
                    >
                      <Link href="/go/demoAppleSecureLink001" onClick={() => setMobileNavOpen(false)}>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">/go/:hash</span>
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      className="min-h-[44px] justify-center gap-1.5 rounded-xl text-xs border-teal-500/40 text-teal-900 dark:text-teal-200 bg-teal-500/10 hover:bg-teal-500/20 font-bold px-2"
                    >
                      <Link href="/developer" onClick={() => setMobileNavOpen(false)}>
                        <Code2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{isAr ? "المطورين" : "API Docs"}</span>
                      </Link>
                    </Button>
                  </div>

                  {/* Mobile-drawer Global Controls + Sign Out (<768px only; on >=768px shown in footer below) */}
                  <div className="flex md:hidden items-center justify-between gap-2 pt-2 border-t border-[#cbe8e5] dark:border-[#133c48]">
                    <div className="flex items-center gap-2">
                      <ThemeToggle />
                      <LanguageSwitcher />
                    </div>
                    {accessToken && user && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleSignOut}
                        className="min-h-[44px] gap-1.5 rounded-xl text-xs border-[#cbe8e5] dark:border-[#133c48] text-slate-800 dark:text-[#ecfeff]"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>{isAr ? "خروج" : "Sign Out"}</span>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Global Utilities Dock (>=768px Tablet & Desktop) */}
            <div className="hidden md:flex items-center justify-between gap-2 pt-3 border-t border-[#cbe8e5] dark:border-[#133c48]">
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <LanguageSwitcher />
              </div>
              {accessToken && user && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSignOut}
                  className="min-h-[44px] gap-1.5 rounded-xl text-xs border-[#cbe8e5] dark:border-[#133c48] text-slate-800 dark:text-[#ecfeff]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{isAr ? "خروج" : "Sign Out"}</span>
                </Button>
              )}
            </div>
          </div>
        </aside>

        {/* ==================================================================
            ZONE 2: INTERACTIVE CONTENT WORKSPACE (Main Fluid Stage)
        ================================================================== */}
        <main className="flex-1 min-w-0 flex flex-col justify-between pb-24 md:pb-0">
          {/* Interactive Workspace Top Command Bar */}
          <div className="glass-workspace-bar no-print lg:sticky lg:top-0 z-30 border-b px-4 sm:px-6 lg:px-8 py-3">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
              {/* Active Workspace Status & Quick Mode Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className="min-h-[34px] px-3 gap-1.5 rounded-full border-teal-600/30 bg-teal-500/10 text-teal-900 dark:text-teal-200 font-bold"
                >
                  <span className="w-2 h-2 rounded-full bg-teal-500" />
                  <span>{t("secureCheckout")}</span>
                </Badge>

                <span className="text-xs text-[#47656b] dark:text-[#94b8be] hidden sm:inline">
                  {focusMode
                    ? isAr
                      ? "وضع التركيز التفاعلي نشط — اعرض قسماً محدداً أو انتقل للعرض الشامل"
                      : "Focused Workspace Active — viewing isolated module"
                    : isAr
                    ? "المساحة التفاعلية الموحدة — جميع وحدات الحماية والدفع متاحة"
                    : "Unified Interactive Workspace — all security modules active"}
                </span>
              </div>

              {/* Right Workspace Actions: Focus Toggle, Portals (Mobile), and Shopping Cart */}
              <div className="flex items-center gap-2">
                {focusMode && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFocusMode(false);
                      setActiveModule("all");
                    }}
                    className="min-h-[44px] rounded-xl text-xs font-bold border-teal-500/40 text-teal-900 dark:text-teal-200"
                  >
                    <LayoutGrid className="w-3.5 h-3.5 me-1.5" />
                    {isAr ? "إظهار جميع الأقسام" : "Show All Modules"}
                  </Button>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-[44px] gap-2 rounded-xl border-[#cbe8e5] dark:border-[#133c48] bg-white/70 dark:bg-[#061820]/80 cursor-pointer px-3.5"
                  onMouseEnter={preloadCheckoutModal}
                  onFocus={preloadCheckoutModal}
                  onClick={() => {
                    if (cart.length > 0) {
                      buyNow(cart[0]);
                    } else {
                      scrollToSection("techstore-section", "store");
                    }
                  }}
                  title={isAr ? "سلة المشتريات" : "Shopping Cart"}
                >
                  <ShoppingCart className="w-4 h-4 text-teal-700 dark:text-teal-300" />
                  <span className="text-xs font-bold">
                    {isAr ? "السلة" : "Cart"}
                  </span>
                  {cart.length > 0 && (
                    <m.span
                      key={cart.length}
                      initial={{ opacity: 0, scale: prefersReduced ? 1 : 0.78 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                      className="bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold tabular-nums"
                    >
                      {cart.length}
                    </m.span>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Interactive Workspace Canvas */}
          <div id="workspace-stage" className="flex-1">
            <div
              key={focusMode && activeModule !== "all" ? activeModule : "stream"}
              className={
                focusMode && activeModule !== "all"
                  ? "workspace-stage-enter"
                  : undefined
              }
            >
            {/* ================================================================
                MODULE 1: FRIENDLY UNIVERSAL SECURITY PHRASE HUB
            ================================================================ */}
            {isModuleVisible("phrase") && (
              <div
                id="ecommerce-delivery-phrase-section"
                className="scroll-mt-20"
              >
                <EcommerceDeliveryPhraseSetup />
              </div>
            )}

            {/* ================================================================
                MODULE 2: EDAHABIA POSTAL CARD ANTI-PHISHING SHIELD (البطاقة الذهبية)
            ================================================================ */}
            {isModuleVisible("edahabia") && (
              <div
                id="edahabia-shield-section"
                className="scroll-mt-20 cv-auto"
              >
                <EdahabiaCardShield />
              </div>
            )}

            {/* ================================================================
                MODULE 3: LIVE ALGERIAN BANKING & POSTAL ACCOUNTS DIRECTORY
            ================================================================ */}
            {isModuleVisible("banks") && (
              <div
                id="algerian-accounts-section"
                className="scroll-mt-20 cv-auto"
              >
                <AlgerianAccountsDirectory />
              </div>
            )}

            {/* ================================================================
                MODULE 4: PROTECTED TECHSTORE & BIOMETRIC CHECKOUT WORKSPACE
            ================================================================ */}
            {isModuleVisible("store") && (
              <div id="techstore-section" className="scroll-mt-20 cv-auto">
                {/* Workspace Hero & Integrated Security Telemetry Ledger */}
                <section className="relative overflow-hidden py-14 sm:py-16 border-b border-[#cbe8e5] dark:border-[#133c48]">
                  <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="rounded-3xl border border-[#cbe8e5] dark:border-[#133c48] bg-white/90 dark:bg-[#061820]/90 backdrop-blur-md p-6 sm:p-10 shadow-retina-card">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                        {/* Column 1: Primary Editorial & Focused CTA Hierarchy */}
                        <div className="lg:col-span-7">
                          <h2 className="text-2xl sm:text-4xl font-extrabold mb-4 text-balance tracking-tight leading-tight text-[#0b1e23] dark:text-[#ecfeff]">
                            {t("heroTitle")}
                          </h2>
                          <p className="max-w-[62ch] text-base sm:text-lg text-[#47656b] dark:text-[#94b8be] text-pretty mb-8 leading-relaxed">
                            {t("heroSubtitle")}
                          </p>

                          <div className="flex flex-wrap items-center gap-3">
                            <Button
                              size="lg"
                              onClick={() =>
                                scrollToSection("techstore-products-grid", "store")
                              }
                              className="min-h-[48px] px-6 rounded-2xl gap-2.5 text-sm font-bold anti-banding-teal text-white shadow-retina-glow hover-lift-gpu cursor-pointer"
                            >
                              <ShoppingCart className="w-4 h-4 shrink-0" />
                              <span>
                                {isAr
                                  ? "استعراض المنتجات والشراء الآمن"
                                  : "Explore Products & Buy Safely"}
                              </span>
                            </Button>
                            <Button
                              size="lg"
                              variant="outline"
                              onClick={() =>
                                scrollToSection(
                                  "ecommerce-delivery-phrase-section",
                                  "phrase"
                                )
                              }
                              className="min-h-[48px] px-5 rounded-2xl gap-2 text-sm font-bold border-[#cbe8e5] dark:border-[#133c48] bg-[#e6f7f5]/60 dark:bg-[#0b2630]/60 text-[#0b1e23] dark:text-[#ecfeff] hover:border-teal-600 cursor-pointer"
                            >
                              <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0" />
                              <span>
                                {isAr
                                  ? "إعداد رمز الأمان الشخصي"
                                  : "Setup Secret Phrase"}
                              </span>
                            </Button>
                          </div>
                        </div>

                        {/* Column 2: High-Contrast Abyssal Vault Telemetry Console */}
                        <div className="lg:col-span-5 rounded-3xl border border-[#133c48] bg-[#061820] p-6 text-[#ecfeff] shadow-retina-glass space-y-4">
                          {/* Instrument Header */}
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-xl anti-banding-teal flex items-center justify-center text-white shadow-retina-glow shrink-0">
                                <ShieldCodeBrandLogo className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-extrabold text-[#ecfeff] truncate">
                                  {isAr
                                    ? "خزنة تفويض المعاملات الحية"
                                    : "Live Transaction Authorization"}
                                </p>
                                <p className="text-xs text-[#94b8be] truncate">
                                  {isAr
                                    ? "بريد الجزائر • الشبكة البيبنكية CIB"
                                    : "Algérie Poste • CIB Interbank"}
                                </p>
                              </div>
                            </div>
                            <span className="shrink-0 rounded-full bg-[#0b2630] border border-[#133c48] px-2.5 py-1 text-xs font-bold text-[#22d3ee]">
                              {isAr ? "نشط" : "LIVE"}
                            </span>
                          </div>

                          {/* Card & Amount Readout */}
                          <div className="rounded-2xl border border-[#133c48] bg-[#0b2630]/80 p-4 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                dir="ltr"
                                className="text-xs font-bold text-[#d97706] tabular-nums"
                              >
                                BIN 6280 • EDAHABIA
                              </span>
                              <span
                                dir="ltr"
                                className="font-mono text-xs font-bold text-[#ecfeff] tabular-nums"
                              >
                                6280 •••• 4821
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="text-xs text-[#94b8be]">
                                {isAr
                                  ? "قيمة المعاملة المحمية:"
                                  : "Protected Amount:"}
                              </span>
                              <span className="text-xl font-extrabold text-[#22d3ee] tabular-nums">
                                {formatDzd(products[0].price, locale)}
                              </span>
                            </div>
                          </div>

                          {/* Cryptographic Stamp & Biometric Readiness */}
                          <div className="rounded-2xl border border-[#133c48] bg-[#020c12] p-3.5 flex items-center justify-between gap-2">
                            <span className="text-xs text-[#94b8be]">
                              {isAr
                                ? "ختم مكافحة التصيد:"
                                : "Anti-Phishing Stamp:"}
                            </span>
                            <span
                              dir="ltr"
                              className="font-mono text-xs font-bold text-[#14b8a6] tabular-nums"
                            >
                              SHIELD-DZ-2026
                            </span>
                          </div>

                          {/* Interactive Hero Trigger Button */}
                          <Button
                            type="button"
                            onMouseEnter={preloadCheckoutModal}
                            onFocus={preloadCheckoutModal}
                            onClick={() => buyNow(products[0])}
                            className="w-full min-h-[48px] rounded-2xl anti-banding-teal text-white font-bold text-xs sm:text-sm gap-2 shadow-retina-glow hover-lift-gpu cursor-pointer"
                          >
                            <Camera className="w-4 h-4 shrink-0" />
                            <span>
                              {isAr
                                ? "تجربة التفويض البيومتري المباشر الآن"
                                : "Launch Live Biometric Authorization"}
                            </span>
                          </Button>
                        </div>
                      </div>

                      {/* Integrated 4-Pillar Security Architecture Ledger (Single cohesive surface with 1px dividers) */}
                      <dl className="mt-10 pt-8 border-t border-[#cbe8e5] dark:border-[#133c48] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {securityFeatures.map((feature, index) => {
                          const Icon = feature.icon;
                          return (
                            <div
                              key={index}
                              className="flex items-start gap-3.5"
                            >
                              <div className="w-10 h-10 rounded-xl bg-teal-500/12 dark:bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0 mt-0.5">
                                <Icon className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <dt className="font-bold text-sm text-[#0b1e23] dark:text-[#ecfeff] mb-1">
                                  {isAr ? feature.titleAr : feature.titleEn}
                                </dt>
                                <dd className="text-xs text-[#47656b] dark:text-[#94b8be] leading-relaxed">
                                  {isAr ? feature.descAr : feature.descEn}
                                </dd>
                              </div>
                            </div>
                          );
                        })}
                      </dl>
                    </div>
                  </div>
                </section>

                {/* Products Showcase Grid */}
                <section
                  id="techstore-products-grid"
                  className="py-14 scroll-mt-24"
                >
                  <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                      <div>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0b1e23] dark:text-[#ecfeff]">
                          {t("featuredProducts")}
                        </h2>
                        <p className="text-xs sm:text-sm text-[#47656b] dark:text-[#94b8be] mt-1.5">
                          {isAr
                            ? "اختر أي منتج واضغط 'شراء آمن' لتجربة الدفع بالتحقق البيومتري وكود الأمان"
                            : "Select any product and click 'Secure Buy' to experience the secure checkout flow with secret phrase & selfie"}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className="min-h-[34px] gap-1.5 py-1.5 px-3.5 rounded-full border-teal-600/30 bg-teal-500/10 text-teal-900 dark:text-teal-200 font-bold"
                      >
                        <Lock className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" />
                        <span>
                          {isAr
                            ? "مدفوعات مؤمنة بالكامل"
                            : "End-to-End Encrypted"}
                        </span>
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                      {products.map((product) => {
                        const displayName = isAr ? product.nameAr : product.name;
                        const displayDesc = isAr
                          ? product.descriptionAr
                          : product.description;
                        const displayBadge = isAr
                          ? product.badgeAr
                          : product.badge;
                        return (
                        <div
                          key={product.id}
                          className="hover-card-trigger group h-full"
                        >
                        <Card
                          className="hover-card-surface h-full overflow-hidden rounded-3xl border-[#cbe8e5] dark:border-[#133c48] bg-white/95 dark:bg-[#061820]/90 backdrop-blur-sm shadow-retina-card hover:border-teal-600/50 dark:hover:border-teal-400/50 flex flex-col justify-between"
                        >
                          <div className="relative aspect-square overflow-hidden bg-slate-100 dark:bg-[#0b2630]">
                            <img
                              src={product.image}
                              alt={displayName}
                              width={400}
                              height={400}
                              loading="lazy"
                              decoding="async"
                              className="object-cover w-full h-full motion-safe:group-hover:scale-105 transition-transform duration-300 ease-out"
                            />
                            {displayBadge && (
                              <Badge className="absolute top-3 start-3 rounded-full px-3 py-1 anti-banding-teal text-white border-0 shadow-sm font-bold">
                                {displayBadge}
                              </Badge>
                            )}
                          </div>
                          <div>
                            <CardHeader className="pb-2 pt-4">
                              <CardTitle className="text-base sm:text-lg font-extrabold line-clamp-1 text-[#0b1e23] dark:text-[#ecfeff]">
                                {displayName}
                              </CardTitle>
                              <CardDescription className="line-clamp-2 text-xs text-[#47656b] dark:text-[#94b8be]">
                                {displayDesc}
                              </CardDescription>
                            </CardHeader>
                            <CardContent className="pb-3">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="flex items-center gap-1">
                                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                                  <span className="text-xs font-bold tabular-nums text-[#0b1e23] dark:text-[#ecfeff]">
                                    {product.rating}
                                  </span>
                                </div>
                                <span className="text-xs text-[#47656b] dark:text-[#94b8be] tabular-nums">
                                  ({product.reviews} {t("reviewsLabel")})
                                </span>
                              </div>
                              <p className="text-2xl font-extrabold tabular-nums text-teal-800 dark:text-[#22d3ee] tracking-tight">
                                {formatDzd(product.price, locale)}
                              </p>
                            </CardContent>
                          </div>
                          <CardFooter className="gap-2 pt-0 pb-4">
                            <Button
                              variant="outline"
                              size="sm"
                              className="min-h-[44px] flex-1 rounded-xl text-xs font-bold border-[#cbe8e5] dark:border-[#133c48] text-[#0b1e23] dark:text-[#ecfeff] hover:bg-[#e6f7f5] dark:hover:bg-[#0b2630] cursor-pointer"
                              onClick={() => addToCart(product)}
                            >
                              <ShoppingCart className="w-3.5 h-3.5 me-1 shrink-0" />
                              <span>{t("addToCart")}</span>
                            </Button>
                            <Button
                              size="sm"
                              className="min-h-[44px] flex-1 rounded-xl text-xs gap-1.5 font-bold anti-banding-teal text-white shadow-retina-glow active:scale-95 transition-transform cursor-pointer"
                              onMouseEnter={preloadCheckoutModal}
                              onFocus={preloadCheckoutModal}
                              onClick={() => buyNow(product)}
                            >
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                              <span>{t("buyNow")}</span>
                            </Button>
                          </CardFooter>
                        </Card>
                        </div>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* Verification Pipeline & Quick-Copy Sandbox Accounts Panel */}
                <section className="py-12 border-t border-[#cbe8e5] dark:border-[#133c48]">
                  <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                    {/* Verification Sequence Ledger */}
                    <div className="rounded-3xl border border-[#cbe8e5] dark:border-[#133c48] bg-white/85 dark:bg-[#061820]/85 backdrop-blur-sm p-6 sm:p-8 shadow-retina-card">
                      <div className="max-w-2xl mb-6">
                        <h2 className="text-xl sm:text-2xl font-extrabold text-[#0b1e23] dark:text-[#ecfeff] mb-1.5">
                          {isAr
                            ? "مسار التحقق الرباعي عند الدفع"
                            : "How SecurePay Protects Every Checkout"}
                        </h2>
                        <p className="text-xs sm:text-sm text-[#47656b] dark:text-[#94b8be]">
                          {isAr
                            ? "مراحل متسلسلة تضمن مطابقة هوية حامل البطاقة وكود الأمان السري الشخصي قبل إتمام أي خصم"
                            : "Sequential verification steps ensuring cardholder identity and anti-phishing match"}
                        </p>
                      </div>

                      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {VERIFICATION_PIPELINE_STEPS.map((item, idx) => {
                          const StepIcon = item.icon;
                          return (
                            <li
                              key={idx}
                              className="flex flex-col justify-between rounded-2xl border border-[#cbe8e5] dark:border-[#133c48] bg-[#f4fbfa] dark:bg-[#0b2630]/60 p-4"
                            >
                              <div className="flex items-center justify-between gap-2 mb-3">
                                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-teal-700 text-white font-bold text-xs tabular-nums">
                                  {idx + 1}
                                </span>
                                <StepIcon className="w-4 h-4 text-teal-700 dark:text-teal-300" />
                              </div>
                              <div>
                                <h3 className="font-bold text-sm text-[#0b1e23] dark:text-[#ecfeff] mb-1">
                                  {isAr ? item.titleAr : item.titleEn}
                                </h3>
                                <p className="text-xs text-[#47656b] dark:text-[#94b8be] leading-relaxed">
                                  {isAr ? item.descAr : item.descEn}
                                </p>
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    </div>

                    {/* Test Accounts Quick-Copy Chip Cards (Minimum 44px touch targets) */}
                    <div className="rounded-3xl border border-[#cbe8e5] dark:border-[#133c48] bg-white/85 dark:bg-[#061820]/85 backdrop-blur-sm p-6 sm:p-8 shadow-retina-card">
                      <div className="mb-5">
                        <h3 className="text-lg font-extrabold text-[#0b1e23] dark:text-[#ecfeff]">
                          {isAr
                            ? "حسابات تجريبية للاختبار السريع (Sandbox)"
                            : "Test Accounts for Instant Testing"}
                        </h3>
                        <p className="text-xs text-[#47656b] dark:text-[#94b8be] mt-1">
                          {isAr
                            ? "انقر على أي بطاقة لنسخ رقم الحساب فوراً واستخدامه في نافذة الدفع"
                            : "Click any card to copy account number instantly for checkout"}
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-sm">
                        {SANDBOX_TEST_ACCOUNTS.map((acc) => {
                          const isCopied =
                            copiedAccount === acc.num ||
                            copiedAccount === acc.raw;
                          return (
                            <button
                              key={acc.num}
                              type="button"
                              onClick={() =>
                                copyToClipboard(
                                  acc.num,
                                  isAr ? acc.labelAr : acc.labelEn
                                )
                              }
                              className={`min-h-[84px] p-4 rounded-2xl border ${acc.border} bg-[#f4fbfa] dark:bg-[#0b2630]/70 text-start hover:shadow-md transition-all flex flex-col justify-between group cursor-pointer active:scale-98`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <span
                                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${acc.badgeBg}`}
                                >
                                  {isAr ? acc.labelAr : acc.labelEn}
                                </span>
                                {isCopied ? (
                                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                ) : (
                                  <Copy className="w-4 h-4 text-[#47656b] dark:text-[#94b8be] group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors shrink-0" />
                                )}
                              </div>
                              <p
                                dir="ltr"
                                className="font-mono font-bold text-sm tracking-wide text-[#0b1e23] dark:text-[#ecfeff] tabular-nums text-start"
                              >
                                {acc.num}
                              </p>
                              <p className="text-xs text-[#47656b] dark:text-[#94b8be] mt-0.5">
                                {isAr ? acc.subAr : acc.subEn}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* ================================================================
                MODULE 5: LIVE MOBILE PHONE SCREEN & CODE INPUT SIMULATOR
            ================================================================ */}
            {isModuleVisible("vault") && (
              <section
                id="anti-phishing-vault-section"
                className="scroll-mt-20 border-t border-[#cbe8e5] dark:border-[#133c48] cv-auto"
              >
                <AntiPhishingSetup />
              </section>
            )}
            </div>
          </div>

          {/* Workspace Footer */}
          <footer className="border-t border-[#cbe8e5] dark:border-[#133c48] py-8 bg-white/80 dark:bg-[#061820]/80 backdrop-blur-sm">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs sm:text-sm text-[#47656b] dark:text-[#94b8be]">
              <div className="flex items-center justify-center gap-2 mb-1.5 font-bold text-[#0b1e23] dark:text-[#ecfeff]">
                <Shield className="w-4 h-4 text-teal-700 dark:text-teal-300" />
                <span>{t("footerTitle")}</span>
              </div>
              <p>{t("footerSubtitle")}</p>
            </div>
          </footer>
        </main>
      </div>

      {/* Thumb-First Mobile Bottom Dock (<768px phones only, notch safe-area aware) */}
      <nav
        aria-label={isAr ? "شريط الوصول السريع للجوال" : "Mobile Thumb Navigation"}
        className="md:hidden no-print fixed bottom-0 inset-x-0 z-40 glass-navbar border-t border-[#cbe8e5] dark:border-[#133c48] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-4 gap-1.5">
          {[
            {
              key: "all" as WorkspaceModuleKey,
              icon: LayoutGrid,
              label: isAr ? "الكل" : "All",
              onClick: () => {
                setFocusMode(false);
                setActiveModule("all");
                setMobileNavOpen(false);
                if (typeof window !== "undefined") {
                  window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
                }
              },
            },
            {
              key: "edahabia" as WorkspaceModuleKey,
              icon: CreditCard,
              label: isAr ? "الذهبية" : "Edahabia",
              onClick: () => {
                setMobileNavOpen(false);
                scrollToSection("edahabia-shield-section", "edahabia");
              },
            },
            {
              key: "banks" as WorkspaceModuleKey,
              icon: Building2,
              label: isAr ? "البنوك" : "Banks",
              onClick: () => {
                setMobileNavOpen(false);
                scrollToSection("algerian-accounts-section", "banks");
              },
            },
            {
              key: "store" as WorkspaceModuleKey,
              icon: Layers,
              label: isAr ? "المتجر" : "Store",
              onClick: () => {
                setMobileNavOpen(false);
                scrollToSection("techstore-section", "store");
              },
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={item.onClick}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? "bg-teal-700 text-white shadow-xs"
                    : "text-[#47656b] dark:text-[#94b8be] hover:text-[#0b1e23] dark:hover:text-[#ecfeff]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate max-w-full">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Checkout Modal */}
      <AnimatePresence>
        {checkoutProduct && (
          <CheckoutModal
            key={checkoutProduct.id}
            product={checkoutProduct}
            onClose={() => setCheckoutProduct(null)}
          />
        )}
      </AnimatePresence>
    </div>
    </MotionConfig>
    </LazyMotion>
  );
}
