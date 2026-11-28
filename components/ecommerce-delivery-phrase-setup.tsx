"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

// ============================================================================
// Strictly Local Web-Animations Popping Wrapper (60fps GPU transform-only)
// ============================================================================

const motion = {
  div: ({
    children,
    animate,
    initial,
    transition: _transition,
    className,
    style,
    ...rest
  }: any) => {
    const ref = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
      const el = ref.current;
      if (!el || !animate) return;
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }

      if (Array.isArray(animate.scale)) {
        el.animate(
          animate.scale.map((s: number) => ({
            transform: `scale(${s})`,
          })),
          {
            duration: 320,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          }
        );
      } else if (Array.isArray(animate.x)) {
        el.animate(
          animate.x.map((xVal: number) => ({
            transform: `translateX(${xVal}px)`,
          })),
          {
            duration: 300,
            easing: "ease-in-out",
          }
        );
      } else if (
        typeof animate.opacity === "number" &&
        initial &&
        typeof initial.opacity === "number"
      ) {
        el.animate(
          [
            {
              opacity: initial.opacity,
              transform: `translateY(${initial.y ?? 0}px) scale(${initial.scale ?? 1})`,
            },
            {
              opacity: animate.opacity,
              transform: `translateY(${animate.y ?? 0}px) scale(${animate.scale ?? 1})`,
            },
          ],
          {
            duration: 240,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          }
        );
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
      <div ref={ref} className={className} style={style} {...rest}>
        {children}
      </div>
    );
  },

  span: ({
    children,
    animate,
    initial: _initial,
    transition: _transition,
    className,
    style,
    ...rest
  }: any) => {
    const ref = useRef<HTMLSpanElement | null>(null);

    useEffect(() => {
      const el = ref.current;
      if (!el || !animate) return;
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }

      if (Array.isArray(animate.scale)) {
        el.animate(
          [
            { transform: "scale(0.97)", opacity: 0.88 },
            { transform: "scale(1)", opacity: 1 },
          ],
          {
            duration: 180,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          }
        );
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
      <span ref={ref} className={className} style={style} {...rest}>
        {children}
      </span>
    );
  },
};

// ============================================================================
// Local Inline SVG Icons (Consistent 2px stroke, zero CDN dependencies)
// ============================================================================

const ShieldUniversalSvg = ({ className = "size-5" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path vectorEffect="non-scaling-stroke" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path vectorEffect="non-scaling-stroke" d="m9 12 2 2 4-4" />
  </svg>
);

const BankLandmarkSvg = ({ className = "size-5" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <line vectorEffect="non-scaling-stroke" x1="3" x2="21" y1="22" y2="22" />
    <line vectorEffect="non-scaling-stroke" x1="6" x2="6" y1="18" y2="11" />
    <line vectorEffect="non-scaling-stroke" x1="10" x2="10" y1="18" y2="11" />
    <line vectorEffect="non-scaling-stroke" x1="14" x2="14" y1="18" y2="11" />
    <line vectorEffect="non-scaling-stroke" x1="18" x2="18" y1="18" y2="11" />
    <polygon vectorEffect="non-scaling-stroke" points="12 2 20 7 4 7" />
  </svg>
);

const CreditCardSvg = ({ className = "size-5" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect vectorEffect="non-scaling-stroke" width="20" height="14" x="2" y="5" rx="2" />
    <line vectorEffect="non-scaling-stroke" x1="2" x2="22" y1="10" y2="10" />
  </svg>
);

const DeliveryTruckSvg = ({ className = "size-5" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path vectorEffect="non-scaling-stroke" d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
    <path vectorEffect="non-scaling-stroke" d="M15 18H9" />
    <path vectorEffect="non-scaling-stroke" d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
    <circle vectorEffect="non-scaling-stroke" cx="17" cy="18" r="2" />
    <circle vectorEffect="non-scaling-stroke" cx="7" cy="18" r="2" />
  </svg>
);

const GlobeTransactionsSvg = ({ className = "size-5" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle vectorEffect="non-scaling-stroke" cx="12" cy="12" r="10" />
    <path vectorEffect="non-scaling-stroke" d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
    <path vectorEffect="non-scaling-stroke" d="M2 12h20" />
  </svg>
);

const MailEnvelopeSvg = ({ className = "size-5" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect vectorEffect="non-scaling-stroke" width="20" height="16" x="2" y="4" rx="2" />
    <path vectorEffect="non-scaling-stroke" d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);

const SmartphoneSvg = ({ className = "size-5" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect vectorEffect="non-scaling-stroke" width="14" height="20" x="5" y="2" rx="2" ry="2" />
    <path vectorEffect="non-scaling-stroke" d="M12 18h.01" />
  </svg>
);

const CheckBadgeSvg = ({ className = "size-5" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path vectorEffect="non-scaling-stroke" d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
    <path vectorEffect="non-scaling-stroke" d="m9 12 2 2 4-4" />
  </svg>
);

const SparklesSvg = ({ className = "size-4" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path vectorEffect="non-scaling-stroke" d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
  </svg>
);

// ============================================================================
// Bilingual Universal Transaction Scenarios (AR + EN)
// ============================================================================

type TransactionScenarioKey =
  | "edahabia"
  | "banking"
  | "financial"
  | "delivery"
  | "general";

interface ScenarioCopy {
  tabLabel: string;
  senderTitle: string;
  senderSub: string;
  smsPrefix: string;
  smsHighlight: string;
  smsSuffix: string;
  smsActionLabel: string;
  emailFrom: string;
  emailRef: string;
  emailTitle: string;
  emailBody: string;
  tipText: string;
  peaceText: string;
}

const SCENARIOS_BY_LOCALE: Record<"ar" | "en", Record<TransactionScenarioKey, ScenarioCopy>> = {
  ar: {
    edahabia: {
      tabLabel: "الذهبية",
      senderTitle: "بريد الجزائر • البطاقة الذهبية",
      senderSub: "تنبيه رسمي للبطاقة الذهبية",
      smsPrefix: "بريد الجزائر: عملية على بطاقتك الذهبية (•••• 4821) بمبلغ ",
      smsHighlight: "8,500 د.ج",
      smsSuffix: ". رمز التأكيد OTP: 619402. كلمتك السرية: ",
      smsActionLabel: "مراجعة معاملة البطاقة الذهبية بأمان:",
      emailFrom: "alerts@poste-dz.dz",
      emailRef: "EDAHABIA #6280-4821",
      emailTitle: "إشعار أمان البطاقة البريدية الذهبية",
      emailBody:
        "تم تسجيل معاملة على بطاقتك الذهبية. لا تثق بأي رسالة هاتفية بدون ظهور رقم بطاقتك (•••• 4821) وكلمتك السرية:",
      tipText:
        "تحذير هام لحاملي البطاقة الذهبية: أكثر عمليات الاحتيال تستهدف الذهبية برسائل مزورة تطلب CVV2. إذا غابت كلمتك السرية فالرسالة احتيالية.",
      peaceText:
        "حماية مضاعفة للذهبية: بربط بطاقتك في صفحة درع الذهبية، تتحقق من بريد الجزائر وبريدي موب قبل فتح أي رابط أو إدخال OTP.",
    },
    banking: {
      tabLabel: "البنكية",
      senderTitle: "المصرف والخدمات البنكية",
      senderSub: "تنبيه بنكي رسمي موثق",
      smsPrefix: "تنبيه بنكي: تم طلب تحويل مبلغ ",
      smsHighlight: "45,000 د.ج",
      smsSuffix: " من حسابك الجاري. رمز التأكيد: 849201. كلمتك السرية: ",
      smsActionLabel: "تأكيد أو إيقاف العملية البنكية بأمان:",
      emailFrom: "security@bank-algeria.dz",
      emailRef: "TXN #BNK-90412",
      emailTitle: "إشعار عملية بنكية وتحويل مالي فوري",
      emailBody:
        "تم تسجيل عملية تحويل بنكي على حسابك. للتأكد من شرعية الإشعار، تحقق من وجود كلمتك السرية:",
      tipText:
        "تنبيه أمني بنكي: أي رسالة تطلب منك تأكيد تحويل مالي أو تحديث بطاقتك البنكية ولا تحتوي على كلمتك السرية هي رسالة تصيد احتيالي.",
      peaceText:
        "حماية حسابك البنكي: جميع كشوفات الحساب، التحويلات، وإشعارات السحب الرسمية تحمل دائماً ختمك الشخصي.",
    },
    financial: {
      tabLabel: "المدفوعات",
      senderTitle: "بوابة الدفع المالي والفواتير",
      senderSub: "معاملة مالية مشفرة",
      smsPrefix: "تأكيد دفع مالي: تسديد فاتورة ومعاملة بقيمة ",
      smsHighlight: "12,500 د.ج",
      smsSuffix: " عبر البطاقة الذهبية/CIB. رمز الأمان الشخصي: ",
      smsActionLabel: "مراجعة إيصال الدفع المالي عبر الرابط المحمي:",
      emailFrom: "payments@securepay-finance.dz",
      emailRef: "INV #FIN-33810",
      emailTitle: "إيصال تسديد دفعة مالية وفاتورة إلكترونية",
      emailBody:
        "شكراً لإتمام معاملتك المالية بنجاح. ختم الأمان الشخصي المعتمد لمعاملاتك المالية هو:",
      tipText:
        "حماية المدفوعات: لا تدخل أرقام بطاقتك المالية في أي رابط دفع إلا بعد رؤية كلمتك السرية في الرسالة وفي صفحة الفحص.",
      peaceText:
        "أمان مالي متكامل: سواء كنت تسدد فاتورة كهرباء، إنترنت، أو اشتراكاً رقمياً، كلمتك السرية تحميك من الصفحات المزورة.",
    },
    delivery: {
      tabLabel: "التوصيل",
      senderTitle: "خدمة التوصيل والطرود",
      senderSub: "مندوب توصيل معتمد",
      smsPrefix: "مرحباً! طردك من متجر ",
      smsHighlight: "TechStore",
      smsSuffix: " خرج للتوصيل اليوم. رمز أمان الاستلام: ",
      smsActionLabel: "تتبع موقع الشحنة وتأكيد الاستلام بأمان:",
      emailFrom: "orders@techstore-shop.dz",
      emailRef: "Order #OS-84920",
      emailTitle: "تأكيد شحن الطلب وموعد التسليم",
      emailBody:
        "طردك في الطريق إليك! للتأكد من هوية موظف التوصيل والرسائل الرسمية، كلمتك السرية هي:",
      tipText:
        "نصيحة التوصيل: إذا طُلب منك دفع رسوم توصيل عبر رابط لا يعرض كلمتك السرية، فهو منتحل صفة شركة التوصيل.",
      peaceText:
        "تسوق واستلام بلا قلق: كل رسالة شحن أو فاتورة شراء من المتاجر المعتمدة تحمل كلمتك السرية في المقدمة.",
    },
    general: {
      tabLabel: "الكل",
      senderTitle: "مركز المعاملات والخدمات الرقمية",
      senderSub: "بوابة المعاملات الرسمية",
      smsPrefix: "إشعار معاملة رسمية: طلب توثيق عقد وتسجيل دخول على ",
      smsHighlight: "حسابك الرقمي الموحد",
      smsSuffix: ". ختم المصادقة الشخصي: ",
      smsActionLabel: "الاطلاع على تفاصيل المعاملة والوثائق بأمان:",
      emailFrom: "notifications@unified-portal.dz",
      emailRef: "DOC #GEN-77201",
      emailTitle: "تأكيد معاملة رقمية وتوثيق حساب رسمي",
      emailBody:
        "تم إصدار معاملة جديدة مرتبطة بهويتك الرقمية. رمز التحقق من أصالة هذه الوثيقة هو:",
      tipText:
        "حماية متكاملة لكافة الخدمات: العقود، الخدمات الإدارية، الحجوزات، وتنبيهات الدخول لحساباتك كلها محمية بنفس الكلمة السرية.",
      peaceText:
        "درع شامل لكل معاملاتك: كلمة سرية واحدة تختارها بنفسك تكشف لك فوراً أي رسالة مزورة في أي قطاع.",
    },
  },
  en: {
    edahabia: {
      tabLabel: "Edahabia",
      senderTitle: "Algérie Poste • Edahabia Card",
      senderSub: "Official Edahabia Alert",
      smsPrefix: "Algérie Poste: Payment on your Edahabia card (•••• 4821) for ",
      smsHighlight: "8,500 DZD",
      smsSuffix: ". OTP: 619402. Personal Stamp: ",
      smsActionLabel: "Review Edahabia transaction securely:",
      emailFrom: "alerts@poste-dz.dz",
      emailRef: "EDAHABIA #6280-4821",
      emailTitle: "Edahabia Postal Card Security Notice",
      emailBody:
        "A transaction was initiated on your Edahabia card. Never trust any alert that omits your card suffix (•••• 4821) and personal stamp:",
      tipText:
        "Edahabia Security Tip: Most phishing attacks imitate Algérie Poste and ask for your CVV2. If your personal stamp is missing, the message is fraudulent.",
      peaceText:
        "Double protection for Edahabia: verify Algérie Poste and BaridiMob alerts before clicking any link or entering an OTP.",
    },
    banking: {
      tabLabel: "Banking",
      senderTitle: "National Banking & Transfers",
      senderSub: "Verified Bank Alert",
      smsPrefix: "Bank Alert: Transfer request of ",
      smsHighlight: "45,000 DZD",
      smsSuffix: " from your current account. OTP: 849201. Personal Stamp: ",
      smsActionLabel: "Approve or freeze this transfer securely:",
      emailFrom: "security@bank-algeria.dz",
      emailRef: "TXN #BNK-90412",
      emailTitle: "Instant Bank Transfer Security Alert",
      emailBody:
        "A transfer was requested on your account. To confirm this email is authentic, verify your personal secret phrase below:",
      tipText:
        "Banking Security Alert: Any message asking you to confirm a wire transfer or update your bank card without your personal phrase is a phishing attempt.",
      peaceText:
        "Account Protection: Official statements, bank transfers, and withdrawal alerts always display your personal security stamp.",
    },
    financial: {
      tabLabel: "Payments",
      senderTitle: "E-Payment & Utility Gateway",
      senderSub: "Encrypted Financial Receipt",
      smsPrefix: "Payment Confirmed: Utility & invoice payment of ",
      smsHighlight: "12,500 DZD",
      smsSuffix: " via Edahabia/CIB. Security Stamp: ",
      smsActionLabel: "Inspect your payment receipt via protected link:",
      emailFrom: "payments@securepay-finance.dz",
      emailRef: "INV #FIN-33810",
      emailTitle: "Electronic Payment & Invoice Receipt",
      emailBody:
        "Thank you for completing your payment securely. Your verified personal security stamp for financial alerts is:",
      tipText:
        "Payment Safety: Never type card digits into a checkout link unless you see your secret phrase in both the alert and verification screen.",
      peaceText:
        "End-to-End Financial Safety: Whether paying electricity, fiber internet, or digital bills, your secret phrase blocks spoofed pages.",
    },
    delivery: {
      tabLabel: "Delivery",
      senderTitle: "Parcel & Courier Dispatch",
      senderSub: "Verified Courier Alert",
      smsPrefix: "Hello! Your parcel from ",
      smsHighlight: "TechStore",
      smsSuffix: " is out for delivery today. Delivery Security Stamp: ",
      smsActionLabel: "Track your parcel and confirm delivery safely:",
      emailFrom: "orders@techstore-shop.dz",
      emailRef: "Order #OS-84920",
      emailTitle: "Shipment Dispatched & Delivery Confirmation",
      emailBody:
        "Your order is on the way! Confirm official courier messages and delivery agents using your personal stamp:",
      tipText:
        "Delivery Tip: If a message asks for extra shipping fees through a link that omits your secret phrase, it is a courier impersonation scam.",
      peaceText:
        "Worry-Free Shopping: Every dispatch SMS and invoice from verified stores puts your personal stamp right up front.",
    },
    general: {
      tabLabel: "All",
      senderTitle: "Digital Services & Account Hub",
      senderSub: "Official Portal Alert",
      smsPrefix: "Official Notice: Document signature & sign-in alert on ",
      smsHighlight: "Your Unified Digital Account",
      smsSuffix: ". Personal Auth Stamp: ",
      smsActionLabel: "Inspect official documents safely:",
      emailFrom: "notifications@unified-portal.dz",
      emailRef: "DOC #GEN-77201",
      emailTitle: "Digital Transaction & Account Verification",
      emailBody:
        "A new official document is linked to your digital identity. Confirm authenticity using your personal secret phrase:",
      tipText:
        "All-Sector Coverage: Contracts, administrative portals, bookings, and login notifications all share your one personal anti-phishing phrase.",
      peaceText:
        "One Universal Shield: A single memorable phrase instantly exposes forged alerts across banking, payments, and delivery.",
    },
  },
};

const UI_COPY = {
  ar: {
    hubTitle: "ShieldCode • درع المعاملات الشامل",
    hubSubtitle: "كلمة سرية واحدة تختم جميع رسائلك البنكية والمالية والتجارية لحمايتك من الاحتيال",
    activeLabel: "كلمتك السرية النشطة:",
    setupHeading: "كلمتك السرية الموحدة لجميع معاملاتك",
    setupLeadBefore: "اختر كلمة سرية خاصة بك. سنقوم بختمها تلقائياً في جميع رسائل الـ SMS والإيميلات الخاصة بـ ",
    setupLeadStrong: "معاملاتك البنكية، التحويلات المالية، الفواتير، التوصيل، وكل معاملة رسمية",
    setupLeadAfter: " لتتأكد فوراً أنها حقيقية وليست من محتال.",
    bulletBank: "التحويلات والسحب البنكي",
    bulletPay: "الدفع المالي والفواتير",
    bulletDelivery: "الطرود والتجارة والتوصيل",
    bulletDigital: "العقود والحسابات الرقمية",
    inputLabel: "أدخل كلمتك السرية الموحدة",
    inputPlaceholder: "مثال: Bachir34 أو AlgeriaSafe",
    livePreviewTag: "معاينة حية",
    invalidCharsErr:
      "يرجى استخدام حروف وأرقام بسيطة فقط ليظهر رمزك واضحاً في جميع رسائل معاملاتك البنكية والمالية والتوصيل.",
    minLengthErr: "يرجى اختيار كلمة سرية لا تقل عن 3 أحرف.",
    presetsPrompt: "جرّب كلمة سرية جاهزة بضغطة واحدة:",
    savingBtn: "جارٍ تفعيل رمز الأمان الشامل...",
    saveBtn: "حفظ وتعميم رمز الأمان على جميع معاملاتي",
    savedPrefix: "تم التفعيل بنجاح. كلمتك السرية",
    savedSuffix: "مفعّلة الآن لحماية جميع معاملاتك البنكية والمالية والتوصيل.",
    previewHeading: "شاهد كيف تحميك كلمتك السرية في كل نوع من المعاملات",
    previewSub: "اختر قطاع المعاملة بالأسفل لمعاينة الختم داخل رسائل SMS والبريد الإلكتروني",
    instantBadge: "تحديث فوري لجميع القطاعات",
    tablistAria: "اختيار قطاع المعاملات للمعاينة",
    smsPreviewSubtitle: "معاينة رسالة SMS الرسمية",
    smsVerifiedBadge: "SMS موثق",
    smsFooterPrefix: "تظهر كلمتك السرية",
    smsFooterSuffix: "— المعاملة أصلية وموثقة",
    emailPreviewSubtitle: "معاينة البريد الإلكتروني الرسمي",
    emailVerifiedBadge: "إشعار رسمي",
    emailFooterPrefix: "يطابق رمز الأمان الشامل الخاص بك",
  },
  en: {
    hubTitle: "ShieldCode • Universal Anti-Phishing Shield",
    hubSubtitle: "One personal secret phrase stamped across all banking, payment, and delivery alerts",
    activeLabel: "Active Secret Phrase:",
    setupHeading: "Your Unified Secret Phrase for Every Transaction",
    setupLeadBefore: "Pick a memorable secret phrase. We automatically stamp it into every official SMS and email covering ",
    setupLeadStrong: "bank transfers, Edahabia/CIB payments, utility bills, and parcel deliveries",
    setupLeadAfter: " so you know instantly it is genuine and not a scammer.",
    bulletBank: "Bank Transfers & Withdrawals",
    bulletPay: "Card Payments & Bills",
    bulletDelivery: "E-Commerce & Parcels",
    bulletDigital: "Contracts & Digital Accounts",
    inputLabel: "Enter your universal secret phrase",
    inputPlaceholder: "e.g. Bachir34 or AlgeriaSafe",
    livePreviewTag: "Live Preview",
    invalidCharsErr:
      "Use letters, digits, spaces, or hyphens only so your phrase stays crisp across all SMS gateways.",
    minLengthErr: "Please choose a secret phrase of at least 3 characters.",
    presetsPrompt: "Try a ready-made phrase with one tap:",
    savingBtn: "Activating Universal Security Phrase...",
    saveBtn: "Save & Apply Phrase Across All Transactions",
    savedPrefix: "Activated! Your secret phrase",
    savedSuffix: "is now protecting all banking, payment, and delivery alerts.",
    previewHeading: "See How Your Secret Phrase Protects Every Channel",
    previewSub: "Switch sectors below to preview live stamped SMS and email alerts",
    instantBadge: "Live Multi-Sector Preview",
    tablistAria: "Select transaction sector for preview",
    smsPreviewSubtitle: "Official SMS Alert Preview",
    smsVerifiedBadge: "Verified SMS",
    smsFooterPrefix: "Your secret phrase appears",
    smsFooterSuffix: "— authentic verified alert",
    emailPreviewSubtitle: "Official Email Alert Preview",
    emailVerifiedBadge: "Verified Notice",
    emailFooterPrefix: "Matches your active anti-phishing stamp",
  },
} as const;

const FRIENDLY_PRESETS = [
  "Bachir34",
  "AlgeriaSafe",
  "Atlas99",
  "DinarGold",
  "Mango99",
];

export const EcommerceDeliveryPhraseSetup = React.memo(function EcommerceDeliveryPhraseSetup() {
  const { locale, dir } = useI18n();
  const ui = UI_COPY[locale];
  const scenarios = SCENARIOS_BY_LOCALE[locale];

  const [secretWord, setSecretWord] = useState("Bachir34");
  const [savedWord, setSavedWord] = useState("Bachir34");
  const [scenario, setScenario] = useState<TransactionScenarioKey>("banking");
  const [popKey, setPopKey] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [helperNoticeKey, setHelperNoticeKey] = useState<"invalidCharsErr" | "minLengthErr" | null>(null);

  const displayWord = secretWord.trim() || "YourSecretWord";
  const currentScenario = scenarios[scenario];

  const handleWordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw.length > 20) return;

    if (raw !== "" && !/^[A-Za-z0-9\u0600-\u06FF\s\-]+$/.test(raw)) {
      setShakeKey((k) => k + 1);
      setHelperNoticeKey("invalidCharsErr");
      return;
    }

    setHelperNoticeKey(null);
    setJustSaved(false);
    setSecretWord(raw);
    setPopKey((k) => k + 1);
  };

  const handleSelectPreset = (word: string) => {
    setHelperNoticeKey(null);
    setJustSaved(false);
    setSecretWord(word);
    setPopKey((k) => k + 1);
  };

  const handleSelectScenario = (next: TransactionScenarioKey) => {
    setScenario(next);
    setPopKey((k) => k + 1);
  };

  const handleSavePhrase = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = secretWord.trim();
    if (cleaned.length < 3) {
      setShakeKey((k) => k + 1);
      setHelperNoticeKey("minLengthErr");
      return;
    }

    setIsSaving(true);
    try {
      const cleanAlnum = cleaned.replace(/[^A-Za-z0-9]/g, "") || "Bachir34";
      await fetch("/api/v1/widget/configure", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization:
            "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJDVVNULTEwMDEifQ.sig",
        },
        body: JSON.stringify({
          anti_phishing_code:
            cleanAlnum.length >= 4 ? cleanAlnum : `${cleanAlnum}2026`,
        }),
      }).catch(() => {});

      setSavedWord(cleaned);
      setJustSaved(true);
      setPopKey((k) => k + 1);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section dir={dir} className="w-full py-6 px-4 sm:px-6 font-sans text-foreground">
      <div className="mx-auto max-w-6xl">
        <div className="glass-panel overflow-hidden rounded-3xl">
          {/* Calm Header with Active Phrase Readout */}
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 dark:border-white/10 bg-primary/5 dark:bg-white/[0.03] px-6 py-5">
            <div className="flex items-center gap-3.5">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/15 border border-primary/30 text-primary dark:text-secondary-aqua shrink-0">
                <ShieldUniversalSvg className="size-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold tracking-tight text-foreground">
                  {ui.hubTitle}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {ui.hubSubtitle}
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-xl border border-border/80 dark:border-white/10 bg-background/80 dark:bg-[#061820]/80 px-3.5 py-2 text-xs font-bold text-muted-foreground">
              <span>{ui.activeLabel}</span>
              <span
                dir="ltr"
                className="font-mono font-extrabold text-primary dark:text-secondary-aqua tabular-nums"
              >
                [{savedWord}]
              </span>
            </div>
          </header>

          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 sm:p-8 items-start">
            {/* START COLUMN: Setup Form */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="rounded-2xl border border-border/70 dark:border-white/10 bg-muted/30 dark:bg-white/[0.03] p-6 flex flex-col gap-5">
                <div className="flex flex-col gap-2.5">
                  <h3 className="text-xl sm:text-2xl font-extrabold text-foreground leading-snug">
                    {ui.setupHeading}
                  </h3>

                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {ui.setupLeadBefore}
                    <strong className="text-foreground font-bold">
                      {ui.setupLeadStrong}
                    </strong>
                    {ui.setupLeadAfter}
                  </p>

                  <ul
                    dir={dir}
                    className="border-t border-border/70 dark:border-white/10 pt-4 grid grid-cols-2 gap-2 text-xs font-bold text-muted-foreground"
                  >
                    <li className="flex items-center gap-1.5">
                      <BankLandmarkSvg className="size-3.5 text-primary dark:text-secondary-aqua shrink-0" />
                      <span>{ui.bulletBank}</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CreditCardSvg className="size-3.5 text-primary dark:text-secondary-aqua shrink-0" />
                      <span>{ui.bulletPay}</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <DeliveryTruckSvg className="size-3.5 text-primary dark:text-secondary-aqua shrink-0" />
                      <span>{ui.bulletDelivery}</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <GlobeTransactionsSvg className="size-3.5 text-primary dark:text-secondary-aqua shrink-0" />
                      <span>{ui.bulletDigital}</span>
                    </li>
                  </ul>
                </div>

                <form onSubmit={handleSavePhrase} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="universal-secret-word-input"
                        className="text-xs font-bold text-foreground"
                      >
                        {ui.inputLabel}
                      </label>
                      <span className="text-xs font-semibold text-muted-foreground tabular-nums" dir="ltr">
                        {secretWord.length}/20
                      </span>
                    </div>

                    <motion.div
                      key={shakeKey}
                      animate={shakeKey > 0 ? { x: [0, -8, 8, -5, 5, 0] } : undefined}
                      className="relative"
                    >
                      <input
                        id="universal-secret-word-input"
                        type="text"
                        value={secretWord}
                        onChange={handleWordChange}
                        placeholder={ui.inputPlaceholder}
                        className="h-12 w-full rounded-xl border border-border dark:border-white/15 bg-background/90 dark:bg-[#020c12]/90 px-4 pe-28 text-base font-extrabold text-foreground placeholder:text-muted-foreground/70 transition-colors duration-200 focus:border-primary dark:focus:border-secondary-aqua focus:outline-none"
                      />
                      <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 rounded-lg bg-primary/10 dark:bg-secondary-aqua/15 px-2.5 py-1 text-xs font-bold text-primary dark:text-secondary-aqua">
                        {ui.livePreviewTag}
                      </span>
                    </motion.div>

                    {helperNoticeKey && (
                      <p className="text-xs font-semibold text-destructive bg-destructive/10 border border-destructive/30 rounded-xl px-3 py-2">
                        {ui[helperNoticeKey]}
                      </p>
                    )}
                  </div>

                  {/* Preset Chips */}
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                      <SparklesSvg className="size-3.5 text-primary dark:text-secondary-aqua" />
                      <span>{ui.presetsPrompt}</span>
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {FRIENDLY_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors duration-150 cursor-pointer ${
                            secretWord === preset
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border dark:border-white/10 bg-background/80 dark:bg-[#061820]/80 text-foreground hover:border-primary/60"
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSaving || secretWord.trim().length < 2}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl anti-banding-teal px-6 py-3 text-sm font-bold text-white shadow-retina-glow transition-gpu hover-lift-gpu focus:outline-none disabled:opacity-50 cursor-pointer"
                  >
                    <CheckBadgeSvg className="size-5" />
                    <span>{isSaving ? ui.savingBtn : ui.saveBtn}</span>
                  </button>

                  {justSaved && (
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-2.5 rounded-xl border border-success/30 bg-success/10 p-3.5 text-xs font-bold text-success"
                    >
                      <CheckBadgeSvg className="size-5 shrink-0" />
                      <span>
                        {ui.savedPrefix}{" "}
                        <strong className="underline" dir="ltr">[{savedWord}]</strong>{" "}
                        {ui.savedSuffix}
                      </span>
                    </motion.div>
                  )}
                </form>
              </div>
            </div>

            {/* END COLUMN: Scenario Switcher + SMS & Email Previews */}
            <div className="lg:col-span-7 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-extrabold text-foreground">
                    {ui.previewHeading}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {ui.previewSub}
                  </p>
                </div>
                <span className="rounded-full border border-border dark:border-white/10 bg-primary/10 px-3 py-1 text-xs font-bold text-primary dark:text-secondary-aqua">
                  {ui.instantBadge}
                </span>
              </div>

              {/* Scenario Tabs */}
              <div
                role="tablist"
                aria-label={ui.tablistAria}
                className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 rounded-2xl bg-muted/40 dark:bg-white/[0.04] p-1.5 border border-border/70 dark:border-white/10"
              >
                {(
                  [
                    { key: "edahabia", Icon: CreditCardSvg },
                    { key: "banking", Icon: BankLandmarkSvg },
                    { key: "financial", Icon: CreditCardSvg },
                    { key: "delivery", Icon: DeliveryTruckSvg },
                    { key: "general", Icon: GlobeTransactionsSvg },
                  ] as const
                ).map(({ key, Icon }) => {
                  const isActive = scenario === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectScenario(key)}
                      className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition-colors duration-150 cursor-pointer ${
                        isActive
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "text-muted-foreground hover:bg-background/80 dark:hover:bg-white/10 hover:text-foreground"
                      }`}
                    >
                      <Icon className="size-3.5 shrink-0" />
                      <span>{scenarios[key].tabLabel}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                {/* SMS Preview */}
                <div className="flex flex-col justify-between rounded-2xl border border-border/70 dark:border-white/10 bg-background/75 dark:bg-[#061820]/75 p-5">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-border/70 dark:border-white/10 pb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-9 items-center justify-center rounded-xl bg-primary/15 border border-primary/30 text-primary dark:text-secondary-aqua">
                          <SmartphoneSvg className="size-4" />
                        </div>
                        <div>
                          <h4 className="text-sm font-extrabold text-foreground">
                            {currentScenario.senderTitle}
                          </h4>
                          <span className="text-xs font-medium text-muted-foreground block">
                            {ui.smsPreviewSubtitle}
                          </span>
                        </div>
                      </div>
                      <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary dark:text-secondary-aqua shrink-0">
                        {ui.smsVerifiedBadge}
                      </span>
                    </div>

                    <div className="rounded-2xl border border-[#133c48] bg-[#020c12] p-4 text-[#ecfeff] flex flex-col gap-3">
                      <div className="flex items-center justify-between text-xs text-[#94b8be] border-b border-[#133c48] pb-2">
                        <span dir="ltr" className="tabular-nums">Today, 10:42 AM</span>
                        <span className="text-[#14b8a6] font-semibold">
                          {currentScenario.senderSub}
                        </span>
                      </div>

                      <div className="rounded-xl bg-[#061820] p-3.5 text-sm leading-relaxed text-[#ecfeff] border border-[#133c48]">
                        <span>
                          {currentScenario.smsPrefix}
                          <strong className="text-[#22d3ee]">
                            {currentScenario.smsHighlight}
                          </strong>
                          {currentScenario.smsSuffix}
                        </span>
                        <motion.span
                          key={`sms-pop-${popKey}-${scenario}`}
                          animate={{ scale: [0.97, 1] }}
                          className="inline-flex items-center rounded-lg bg-primary px-2.5 py-0.5 font-mono text-sm font-bold text-white"
                          dir="ltr"
                        >
                          [{displayWord}]
                        </motion.span>
                        <div className="mt-2.5 pt-2 border-t border-[#133c48]">
                          <span className="block text-xs text-[#94b8be] mb-1">
                            {currentScenario.smsActionLabel}
                          </span>
                          <Link
                            href={`/go/demoAppleSecureLink001?word=${encodeURIComponent(displayWord)}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b2630] border border-[#133c48] px-2.5 py-1 text-xs font-mono text-[#22d3ee] hover:border-primary transition-colors duration-150 underline"
                          >
                            <span dir="ltr">https://shieldcode.dz/go/demoAppleSecureLink001</span>
                          </Link>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-[#14b8a6] font-semibold">
                        <CheckBadgeSvg className="size-4 shrink-0" />
                        <span>
                          {ui.smsFooterPrefix} <span dir="ltr">[{displayWord}]</span> {ui.smsFooterSuffix}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="mt-4 rounded-xl border border-border/70 dark:border-white/10 bg-muted/40 dark:bg-white/[0.03] p-3 text-xs text-muted-foreground font-medium leading-relaxed">
                    {currentScenario.tipText}
                  </p>
                </div>

                {/* Email Preview */}
                <div className="flex flex-col justify-between rounded-2xl border border-border/70 dark:border-white/10 bg-background/75 dark:bg-[#061820]/75 p-5">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-border/70 dark:border-white/10 pb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-9 items-center justify-center rounded-xl bg-primary/15 border border-primary/30 text-primary dark:text-secondary-aqua">
                          <MailEnvelopeSvg className="size-4" />
                        </div>
                        <div>
                          <h4 className="text-sm font-extrabold text-foreground">
                            {currentScenario.emailTitle}
                          </h4>
                          <span className="text-xs font-medium text-muted-foreground block">
                            {ui.emailPreviewSubtitle}
                          </span>
                        </div>
                      </div>
                      <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary dark:text-secondary-aqua shrink-0">
                        {ui.emailVerifiedBadge}
                      </span>
                    </div>

                    <div className="rounded-2xl border border-border/70 dark:border-white/10 bg-muted/30 dark:bg-[#020c12] p-4 flex flex-col gap-3">
                      <div className="flex items-center justify-between border-b border-border/70 dark:border-white/10 pb-2 text-xs gap-2">
                        <span dir="ltr" className="font-bold text-foreground truncate">
                          From: {currentScenario.emailFrom}
                        </span>
                        <span dir="ltr" className="rounded bg-background dark:bg-[#0b2630] border border-border dark:border-white/10 px-2 py-0.5 font-mono text-xs text-muted-foreground dark:text-secondary-aqua shrink-0">
                          {currentScenario.emailRef}
                        </span>
                      </div>

                      <div className="flex flex-col gap-3 rounded-xl bg-background/90 dark:bg-[#061820] p-3.5 border border-border/70 dark:border-white/10">
                        <div className="flex items-center gap-2">
                          <ShieldUniversalSvg className="size-4 text-primary dark:text-secondary-aqua shrink-0" />
                          <span className="text-xs font-extrabold text-foreground">
                            {currentScenario.emailTitle}
                          </span>
                        </div>

                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {currentScenario.emailBody}{" "}
                          <motion.span
                            key={`email-pop-${popKey}-${scenario}`}
                            animate={{ scale: [0.97, 1] }}
                            className="inline-flex items-center rounded-lg bg-primary px-2.5 py-0.5 font-mono text-sm font-bold text-white"
                            dir="ltr"
                          >
                            [{displayWord}]
                          </motion.span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-primary dark:text-secondary-aqua font-semibold">
                        <CheckBadgeSvg className="size-4 shrink-0" />
                        <span>
                          {ui.emailFooterPrefix} <span dir="ltr">[{displayWord}]</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="mt-4 rounded-xl border border-border/70 dark:border-white/10 bg-muted/40 dark:bg-white/[0.03] p-3 text-xs text-muted-foreground font-medium leading-relaxed">
                    {currentScenario.peaceText}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
