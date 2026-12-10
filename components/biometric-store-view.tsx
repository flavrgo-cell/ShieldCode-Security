"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import {
  ShoppingBag,
  ShoppingCart,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";
import { formatDzd } from "@/lib/currency";
import { STORE_PRODUCTS } from "@/lib/store-products";

const CheckoutModal = dynamic(
  () => import("@/components/checkout-modal").then((mod) => mod.CheckoutModal),
  { ssr: false }
);

const preloadCheckoutModal = () => {
  void import("@/components/checkout-modal");
};

const COPY = {
  ar: {
    heading: "متجر TechStore الإلكتروني",
    subtitle:
      "تسوّق أحدث الأجهزة الإلكترونية مع توصيل سريع لـ 58 ولاية ودفع إلكتروني آمن بالبطاقة الذهبية وCIB.",
    cartBtn: "السلة",
    addToCart: "أضف للسلة",
    buyNow: "شراء الآن",
    addedToast: "تمت الإضافة إلى السلة",
    deliveryNote: "توصيل سريع 58 ولاية",
  },
  en: {
    heading: "TechStore Online Shop",
    subtitle:
      "Shop curated electronics with fast 58-wilaya delivery and secure Edahabia & CIB online checkout.",
    cartBtn: "Cart",
    addToCart: "Add to Cart",
    buyNow: "Buy Now",
    addedToast: "Added to cart",
    deliveryNote: "58-Wilaya Delivery",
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
                <ShoppingBag className="size-3.5 me-1" />
                {t.buyNow}
              </Button>
            </div>
          </article>
        ))}
      </div>

      {selectedProduct && (
        <CheckoutModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
}
