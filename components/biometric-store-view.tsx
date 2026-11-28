"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import {
  ShoppingCart,
  ShieldCheck,
  Star,
  Copy,
  Check,
  CreditCard,
  Building2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";
import { formatDzd } from "@/lib/currency";

const CheckoutModal = dynamic(
  () => import("@/components/checkout-modal").then((mod) => mod.CheckoutModal),
  { ssr: false }
);

const preloadCheckoutModal = () => {
  void import("@/components/checkout-modal");
};

const STORE_PRODUCTS = [
  {
    id: 1,
    nameEn: "Premium Wireless Headphones",
    nameAr: "سماعات رأس لاسلكية احترافية",
    descEn: "High-fidelity spatial audio with active noise cancellation and 30h battery",
    descAr: "صوت نقي عالي الدقة مع عزل نشط للضوضاء وبطارية تدوم 30 ساعة",
    price: 42000,
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=400&fit=crop",
    rating: 4.8,
    reviews: 124,
    badgeEn: "Best Seller",
    badgeAr: "الأكثر مبيعاً",
  },
  {
    id: 2,
    nameEn: "Smart Watch Pro",
    nameAr: "ساعة ذكية احترافية Pro",
    descEn: "Precision biometric health tracking with bright sapphire AMOLED display",
    descAr: "متابعة دقيقة للمؤشرات الحيوية والنشاط الرياضي مع شاشة AMOLED",
    price: 63000,
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&h=400&fit=crop",
    rating: 4.9,
    reviews: 89,
    badgeEn: "Top Rated",
    badgeAr: "الأعلى تقييماً",
  },
  {
    id: 3,
    nameEn: "Mechanical Gaming Keyboard",
    nameAr: "لوحة مفاتيح ميكانيكية احترافية",
    descEn: "Tactile hot-swappable switches with bilingual AR/EN laser-etched keycaps",
    descAr: "مفاتيح ميكانيكية فائقة الاستجابة بدعم كامل للأحرف العربية والإنجليزية",
    price: 21500,
    image:
      "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=600&h=400&fit=crop",
    rating: 4.7,
    reviews: 67,
    badgeEn: "Verified Deal",
    badgeAr: "عرض موثّق",
  },
  {
    id: 4,
    nameEn: "Ultra-Slim USB-C Dock",
    nameAr: "موزّع USB-C متعدد المنافذ فائق النحافة",
    descEn: "4K HDMI output, 100W PD charging, and Gigabit Ethernet in anodized aluminum",
    descAr: "مخرج 4K HDMI وشحن سريع 100W ومنفذ شبكة جيجابت بهيكل ألمنيوم متين",
    price: 12900,
    image:
      "https://images.unsplash.com/photo-1625842268584-8f3296236761?w=600&h=400&fit=crop",
    rating: 4.6,
    reviews: 52,
    badgeEn: "In Stock",
    badgeAr: "متوفر فوراً",
  },
] as const;

const DEMO_ACCOUNTS = [
  {
    labelAr: "البطاقة الذهبية (بريد الجزائر)",
    labelEn: "Edahabia (Algérie Poste)",
    value: "00799999002481930501",
    isEdahabia: true,
  },
  {
    labelAr: "بطاقة بنكية CIB (بنك التنمية المحلية)",
    labelEn: "CIB Bank Card (BDL)",
    value: "00500123456789012345",
    isEdahabia: false,
  },
] as const;

const COPY = {
  ar: {
    heading: "المتجر الإلكتروني والدفع البيومتري الآمن",
    subtitle:
      "جرّب عملية الشراء الكاملة بالبطاقة الذهبية وCIB — كل دفعة تتطلب التحقق بالسيلفي وتطابق ختم الأمان الشخصي.",
    cartBtn: "السلة",
    addToCart: "أضف للسلة",
    buyNow: "شراء آمن",
    addedToast: "تمت الإضافة إلى السلة",
    reviews: "تقييم",
    demoHeading: "حسابات تجريبية للاختبار السريع (انقر للنسخ)",
    copiedToast: "تم نسخ رقم الحساب التجريبي",
  },
  en: {
    heading: "Biometric E-Commerce Store & Checkout",
    subtitle:
      "Test live Edahabia and CIB checkout end-to-end — every payment enforces biometric selfie confirmation and your personal anti-phishing phrase.",
    cartBtn: "Cart",
    addToCart: "Add to Cart",
    buyNow: "Secure Buy",
    addedToast: "Added to cart",
    reviews: "reviews",
    demoHeading: "Quick-Copy Algerian Test Accounts",
    copiedToast: "Test account copied",
  },
} as const;

export function BiometricStoreView() {
  const { locale, dir } = useI18n();
  const isAr = locale === "ar";
  const t = COPY[locale];

  const [cart, setCart] = useState<(typeof STORE_PRODUCTS)[number][]>([]);
  const [selectedProduct, setSelectedProduct] = useState<{
    id: number;
    name: string;
    price: number;
    image: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const openCheckout = (item: (typeof STORE_PRODUCTS)[number]) => {
    setSelectedProduct({
      id: item.id,
      name: isAr ? item.nameAr : item.nameEn,
      price: item.price,
      image: item.image,
    });
  };

  const handleAddToCart = (item: (typeof STORE_PRODUCTS)[number]) => {
    setCart((prev) => [...prev, item]);
    toast.success(`${t.addedToast}: ${isAr ? item.nameAr : item.nameEn}`);
  };

  const handleCopyAccount = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedId(val);
      toast.success(t.copiedToast);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  return (
    <div dir={dir} className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">
            {t.heading}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-muted-foreground leading-relaxed">
            {t.subtitle}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onMouseEnter={preloadCheckoutModal}
          onFocus={preloadCheckoutModal}
          onClick={() => openCheckout(cart[0] ?? STORE_PRODUCTS[0])}
          className="glass-panel min-h-[44px] gap-2 rounded-xl px-4"
        >
          <ShoppingCart className="size-4 text-primary" />
          <span>{t.cartBtn}</span>
          {cart.length > 0 && (
            <Badge className="bg-primary text-primary-foreground font-mono tabular-nums">
              {cart.length}
            </Badge>
          )}
        </Button>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {STORE_PRODUCTS.map((item) => (
          <article
            key={item.id}
            className="glass-panel rounded-2xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
          >
            <div>
              <div className="relative h-44 w-full overflow-hidden bg-muted/40">
                <img
                  src={item.image}
                  alt={isAr ? item.nameAr : item.nameEn}
                  loading="lazy"
                  className="size-full object-cover"
                />
                <Badge className="absolute top-3 start-3 bg-background/90 text-foreground border border-border/60 backdrop-blur-sm">
                  {isAr ? item.badgeAr : item.badgeEn}
                </Badge>
              </div>

              <div className="p-4 flex flex-col gap-2">
                <h2 className="text-base font-extrabold text-foreground line-clamp-1">
                  {isAr ? item.nameAr : item.nameEn}
                </h2>
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {isAr ? item.descAr : item.descEn}
                </p>

                <div className="flex items-center justify-between pt-2">
                  <span
                    dir="ltr"
                    className="text-lg font-extrabold text-primary dark:text-secondary-aqua font-mono tabular-nums"
                  >
                    {formatDzd(item.price, locale)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground tabular-nums">
                    <Star className="size-3.5 fill-tertiary-amber text-tertiary-amber" />
                    <span>{item.rating}</span>
                    <span>({item.reviews})</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 pt-0 flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleAddToCart(item)}
                className="flex-1 text-xs"
              >
                {t.addToCart}
              </Button>
              <Button
                type="button"
                size="sm"
                onMouseEnter={preloadCheckoutModal}
                onFocus={preloadCheckoutModal}
                onClick={() => openCheckout(item)}
                className="flex-1 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <ShieldCheck className="size-3.5 me-1" />
                {t.buyNow}
              </Button>
            </div>
          </article>
        ))}
      </div>

      {/* Quick Test Accounts Strip */}
      <section className="glass-panel rounded-2xl p-5 flex flex-col gap-3">
        <h2 className="text-sm font-extrabold text-foreground">{t.demoHeading}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.value}
              type="button"
              onClick={() => handleCopyAccount(acc.value)}
              className="flex items-center justify-between gap-3 rounded-xl border border-border/70 dark:border-white/10 bg-muted/30 dark:bg-white/[0.03] px-4 py-3 text-start transition-colors hover:border-primary/50 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                {acc.isEdahabia ? (
                  <CreditCard className="size-4 text-tertiary-amber shrink-0" />
                ) : (
                  <Building2 className="size-4 text-primary shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-foreground truncate">
                    {isAr ? acc.labelAr : acc.labelEn}
                  </p>
                  <p className="text-xs font-mono tabular-nums text-muted-foreground" dir="ltr">
                    {acc.value}
                  </p>
                </div>
              </div>
              {copiedId === acc.value ? (
                <Check className="size-4 text-success shrink-0" />
              ) : (
                <Copy className="size-4 text-muted-foreground shrink-0" />
              )}
            </button>
          ))}
        </div>
      </section>

      {selectedProduct && (
        <CheckoutModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
}
