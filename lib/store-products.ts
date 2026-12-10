// Server and storefront use the same price catalogue. The browser sends only the product ID.
export const STORE_MERCHANT = 'TechStore'
export const STORE_PRODUCTS = [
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

export function getStoreProduct(id: unknown) {
  return typeof id === 'number' && Number.isInteger(id) ? STORE_PRODUCTS.find(p => p.id === id) : undefined
}
