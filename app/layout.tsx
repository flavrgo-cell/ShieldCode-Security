import React from "react";
import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { ThemeProvider } from "@/components/theme-provider";
import { I18nProvider } from "@/lib/i18n";
import { AuthProvider } from "@/lib/auth-context";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getPublicSiteUrl } from "@/lib/site-url";
import "./globals.css";

const SITE_URL = getPublicSiteUrl();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ShieldCode DZ — منصة مكافحة التصيد الاحتيالي وحماية البطاقة الذهبية",
    template: "%s | ShieldCode DZ",
  },
  description:
    "منصة ShieldCode DZ الجزائرية لحماية المعاملات المالية، ختم رسائل البريد وSMS بكود مكافحة التصيد، المصادقة الثنائية عبر Google Authenticator، وفحص الروابط المشبوهة لحاملي البطاقة الذهبية وبريدي موب و16 بنكاً جزائرياً.",
  keywords: [
    "ShieldCode DZ",
    "البطاقة الذهبية",
    "بريدي موب",
    "مكافحة التصيد الاحتيالي",
    "Google Authenticator الجزائر",
    "أمان الدفع الإلكتروني",
    "Edahabia",
    "BaridiMob",
    "Algerian Anti-Phishing",
    "Google Safe Browsing",
  ],
  authors: [{ name: "ShieldCode DZ Security Team" }],
  creator: "ShieldCode DZ",
  publisher: "ShieldCode DZ",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "ar_DZ",
    alternateLocale: ["en_US"],
    url: SITE_URL,
    siteName: "ShieldCode DZ",
    title: "ShieldCode DZ — درع مكافحة التصيد الاحتيالي وحماية البطاقة الذهبية",
    description:
      "أمان متكامل بالختم الشخصي، Google Authenticator 2FA، وفحص الروابط عبر Google Safe Browsing لحماية حساباتك الجزائرية وفق القانون 18-07.",
  },
  twitter: {
    card: "summary_large_image",
    title: "ShieldCode DZ — Anti-Phishing & Google Authenticator 2FA",
    description:
      "Sovereign Algerian anti-phishing security platform for Edahabia, BaridiMob, Gmail stamped alerts, and Google Authenticator TOTP.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  verification: {
    google: "w8g9_uZ0sQ-zken46ItsyPF8a1j6ENNABAbghUPP95M",
  },
  icons: {
    icon: [
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    shortcut: "/icon.svg",
  },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "ShieldCode DZ",
  url: SITE_URL,
  applicationCategory: "SecurityApplication",
  operatingSystem: "Web, iOS, Android",
  inLanguage: ["ar", "en"],
  description:
    "Algerian anti-phishing, Google Authenticator TOTP 2FA, stamped email & Twilio SMS protection, and Edahabia Card Shield platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var k='shieldcode_theme',s=localStorage.getItem(k),d=s==='dark'||(s!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches),r=document.documentElement;r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light';}catch(e){}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(STRUCTURED_DATA),
          }}
        />
      </head>
      <body className="min-h-screen font-sans font-medium antialiased tabular-nums">
        <ThemeProvider>
          <I18nProvider>
            <AuthProvider>
              <TooltipProvider>{children}</TooltipProvider>
            </AuthProvider>
          </I18nProvider>
        </ThemeProvider>
        {process.env.VERCEL === "1" ? <Analytics /> : null}
      </body>
    </html>
  );
}
