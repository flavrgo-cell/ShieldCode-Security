"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Globe,
  KeyRound,
  Mail,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { TwilioLiveTester } from "@/components/twilio-live-tester";
import { GoogleAuthenticatorCard } from "@/components/google-authenticator-card";
import { GoogleSafeBrowsingScanner } from "@/components/google-safe-browsing-scanner";
import { AntiPhishingSetup } from "@/components/anti-phishing-setup";

type VaultTab = "email" | "totp" | "scanner" | "stamp";

const COPY = {
  ar: {
    eyebrow: "مركز التحكم الأمني",
    title: "الخزنة والمصادقة الثنائية (Vault & 2FA)",
    subtitle:
      "أدر بوابة إرسال رموز الـ OTP الحقيقية عبر Gmail، والمصادقة الثنائية Google Authenticator، وفاحص الروابط في مكان واحد منظم.",
    statusEmailOn: "البريد الحقيقي مفعّل",
    statusEmailOff: "البريد غير مربوط بعد",
    statusTotpOn: "Google 2FA مفعّل",
    statusTotpOff: "Google 2FA غير مفعّل",
    goEdahabia: "درع البطاقة الذهبية",
    goStore: "العودة للمتجر",
    tabs: [
      { id: "email" as const, label: "البريد والـ OTP", icon: Mail },
      { id: "totp" as const, label: "Google 2FA", icon: QrCode },
      { id: "scanner" as const, label: "فاحص الروابط", icon: Globe },
      { id: "stamp" as const, label: "ختم الرسائل", icon: KeyRound },
    ],
  },
  en: {
    eyebrow: "Security Control Center",
    title: "Security Vault & Google 2FA",
    subtitle:
      "Manage your live Gmail OTP delivery gateway, Google Authenticator 2FA, and phishing URL scanner in one clean workspace.",
    statusEmailOn: "Real Email Active",
    statusEmailOff: "Email Not Connected",
    statusTotpOn: "Google 2FA Active",
    statusTotpOff: "Google 2FA Off",
    goEdahabia: "Edahabia Shield",
    goStore: "Back to Store",
    tabs: [
      { id: "email" as const, label: "Email & OTP", icon: Mail },
      { id: "totp" as const, label: "Google 2FA", icon: QrCode },
      { id: "scanner" as const, label: "URL Scanner", icon: Globe },
      { id: "stamp" as const, label: "SMS Stamp", icon: KeyRound },
    ],
  },
} as const;

export function VaultHub() {
  const { locale, dir } = useI18n();
  const t = COPY[locale];

  const [activeTab, setActiveTab] = useState<VaultTab>("email");
  const [emailReady, setEmailReady] = useState<boolean | null>(null);
  const [emailProvider, setEmailProvider] = useState<string | null>(null);
  const [totpReady, setTotpReady] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    void Promise.all([
      fetch("/api/v1/email/test", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch("/api/v1/security/totp", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ]).then(([emailData, totpData]) => {
      if (!alive) return;
      if (emailData && typeof emailData.configured === "boolean") {
        setEmailReady(emailData.configured);
        setEmailProvider(typeof emailData.provider === "string" ? emailData.provider : null);
      }
      if (totpData && typeof totpData.enabled === "boolean") {
        setTotpReady(totpData.enabled);
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div dir={dir} className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Compact Unified Header */}
      <header className="flex flex-col gap-4 rounded-3xl border border-border/70 bg-card/80 backdrop-blur-md p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-primary">
              <ShieldCheck className="size-4" />
              <span>{t.eyebrow}</span>
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
              {t.title}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {t.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs font-bold">
              <Link href="/edahabia">
                <CreditCard className="size-3.5" />
                <span>{t.goEdahabia}</span>
              </Link>
            </Button>
            <Button asChild size="sm" className="gap-1.5 text-xs font-bold">
              <Link href="/store">
                <ShoppingBag className="size-3.5" />
                <span>{t.goStore}</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Live Health Status Strip */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setActiveTab("email")}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
              emailReady
                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300"
            }`}
          >
            <span
              className={`size-2 rounded-full ${
                emailReady ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            <span>
              {emailReady
                ? `${t.statusEmailOn}${emailProvider === "resend" ? " (Resend)" : emailProvider === "gmail_smtp" ? " (Gmail)" : ""}`
                : t.statusEmailOff}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("totp")}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
              totpReady
                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-border bg-muted/60 text-muted-foreground"
            }`}
          >
            <span
              className={`size-2 rounded-full ${
                totpReady ? "bg-emerald-500" : "bg-muted-foreground/50"
              }`}
            />
            <span>{totpReady ? t.statusTotpOn : t.statusTotpOff}</span>
          </button>
        </div>
      </header>

      {/* Clean 4-Tab Segmented Bar (Scrollable on narrow phones, grid on desktop) */}
      <nav
        aria-label={t.title}
        className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-2xl border border-border/70 bg-muted/40 p-1.5"
      >
        {t.tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs sm:text-sm font-extrabold transition-all ${
                active
                  ? "bg-background text-primary shadow-sm ring-1 ring-border"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50"
              }`}
            >
              <Icon className="size-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Focused Single Active Workspace */}
      <div>
        {activeTab === "email" && (
          <TwilioLiveTester
            embedded
            onEmailStatusChange={(configured, provider) => {
              setEmailReady(configured);
              if (provider) setEmailProvider(provider);
            }}
          />
        )}
        {activeTab === "totp" && (
          <GoogleAuthenticatorCard
            embedded
            onStatusChange={(enabled) => setTotpReady(enabled)}
          />
        )}
        {activeTab === "scanner" && <GoogleSafeBrowsingScanner embedded />}
        {activeTab === "stamp" && <AntiPhishingSetup embedded />}
      </div>
    </div>
  );
}
