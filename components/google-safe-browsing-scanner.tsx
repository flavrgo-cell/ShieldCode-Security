"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Globe,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Search,
  KeyRound,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useI18n } from "@/lib/i18n";

interface SafeBrowsingStatus {
  configured: boolean;
  provider: "google_safe_browsing_v4" | "local_heuristic_shield";
}

interface UrlScanResult {
  ok: boolean;
  url: string;
  hostname: string;
  verdict: "safe" | "suspicious" | "dangerous";
  provider: "google_safe_browsing_v4" | "local_heuristic_shield";
  googleChecked: boolean;
  isOfficialAlgerianDomain: boolean;
  signalsAr: string[];
  signalsEn: string[];
  summaryAr: string;
  summaryEn: string;
}

const COPY = {
  ar: {
    heading: "فاحص الروابط المشبوهة (Google Safe Browsing v4 + الدرع الجزائري)",
    subtitle:
      "افحص أي رابط يصلك عبر البريد أو SMS قبل فتحه للتأكد من عدم انتحاله لبريد الجزائر (الذهبية / بريدي موب) أو إدراجه في قوائم Google للتصيد الاحتيالي.",
    providerGoogle: "Google Safe Browsing v4 مفعّل",
    providerLocal: "الدرع الجزائري الفوري نشط",
    urlLabel: "ألصق الرابط المراد فحصه",
    urlPlaceholder: "https://eccp.poste.dz",
    scanBtn: "فحص الرابط الآن",
    scanningBtn: "جارٍ الفحص...",
    demoSafe: "اختبار رابط رسمي (eccp.poste.dz)",
    demoPhish: "اختبار رابط تصيد مزيف (.xyz)",
    verdictSafe: "آمن وموثوق",
    verdictSuspicious: "مريب — احذر",
    verdictDangerous: "خطير — رابط تصيد احتمالي!",
    toggleKeyBtn: "إضافة مفتاح Google Safe Browsing API (اختياري)",
    keyLabel: "مفتاح Google Safe Browsing v4 API Key",
    keyPlaceholder: "AIzaSy...",
    saveKeyBtn: "حفظ وتفعيل API Google",
    savingKeyBtn: "جارٍ الحفظ...",
  },
  en: {
    heading: "Anti-Phishing URL Scanner (Google Safe Browsing v4 + DZ Shield)",
    subtitle:
      "Inspect any SMS or email link before opening to catch fake Algérie Poste / BaridiMob impersonators and Google Safe Browsing threats.",
    providerGoogle: "Google Safe Browsing v4 Active",
    providerLocal: "Local DZ Phishing Shield Active",
    urlLabel: "Paste URL to Inspect",
    urlPlaceholder: "https://eccp.poste.dz",
    scanBtn: "Scan URL Now",
    scanningBtn: "Scanning...",
    demoSafe: "Test Official (eccp.poste.dz)",
    demoPhish: "Test Fake Phishing (.xyz)",
    verdictSafe: "Safe & Verified",
    verdictSuspicious: "Suspicious — Caution",
    verdictDangerous: "Dangerous — Likely Phishing!",
    toggleKeyBtn: "Add Optional Google Safe Browsing API Key",
    keyLabel: "Google Safe Browsing v4 API Key",
    keyPlaceholder: "AIzaSy...",
    saveKeyBtn: "Save & Activate Google API",
    savingKeyBtn: "Saving...",
  },
} as const;

export function GoogleSafeBrowsingScanner({ embedded = false }: { embedded?: boolean }) {
  const { locale, dir } = useI18n();
  const isAr = locale === "ar";
  const t = COPY[locale];

  const [status, setStatus] = useState<SafeBrowsingStatus | null>(null);
  const [urlInput, setUrlInput] = useState("https://eccp.poste.dz");
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<UrlScanResult | null>(null);

  const [showKeyForm, setShowKeyForm] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [savingKey, setSavingKey] = useState(false);
  const [keyMsg, setKeyMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/security/url-check", { cache: "no-store" });
      if (res.ok) {
        setStatus((await res.json()) as SafeBrowsingStatus);
      }
    } catch {
      // ignore transient status error
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const runScan = async (targetUrl: string) => {
    if (!targetUrl.trim()) return;
    setScanning(true);
    setScanResult(null);
    try {
      const res = await fetch("/api/v1/security/url-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl.trim() }),
      });
      const data = (await res.json()) as UrlScanResult;
      if (data && data.verdict) {
        setScanResult(data);
      }
    } catch {
      // fallback message not required for transient error
    } finally {
      setScanning(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runScan(urlInput);
  };

  const handleSaveApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setKeyMsg(null);
    setSavingKey(true);
    try {
      const res = await fetch("/api/v1/gateway/configure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ GOOGLE_SAFE_BROWSING_API_KEY: apiKeyInput.trim() }),
      });
      const data = await res.json();
      if (data.safeBrowsingStatus) {
        setStatus(data.safeBrowsingStatus);
      }
      setKeyMsg({
        ok: Boolean(data.ok),
        text: isAr ? data.messageAr : data.messageEn,
      });
      if (data.ok) setApiKeyInput("");
    } catch {
      setKeyMsg({
        ok: false,
        text: isAr ? "تعذر حفظ المفتاح." : "Could not save API key.",
      });
    } finally {
      setSavingKey(false);
    }
  };

  const card = (
      <div dir={dir} className="glass-panel rounded-3xl p-5 sm:p-7 flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 dark:border-white/10 pb-5">
          <div className="flex items-start gap-3.5 max-w-2xl">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 border border-primary/30 text-primary dark:text-secondary-aqua">
              <Globe className="size-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-foreground">
                {t.heading}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {t.subtitle}
              </p>
            </div>
          </div>

          <Badge
            className={
              status?.configured
                ? "bg-success/15 text-success border border-success/30"
                : "bg-primary/10 text-primary dark:text-secondary-aqua border border-primary/25"
            }
          >
            <ShieldCheck className="size-3.5 me-1.5" />
            {status?.configured ? t.providerGoogle : t.providerLocal}
          </Badge>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="safe-browsing-url" className="text-xs font-bold text-foreground">
              {t.urlLabel}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs h-7"
                onClick={() => {
                  const u = "https://eccp.poste.dz";
                  setUrlInput(u);
                  void runScan(u);
                }}
              >
                {t.demoSafe}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs h-7 border-destructive/40 text-destructive hover:bg-destructive/10"
                onClick={() => {
                  const u = "http://baridimob-edahabia-secure-login.xyz/verify";
                  setUrlInput(u);
                  void runScan(u);
                }}
              >
                {t.demoPhish}
              </Button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              id="safe-browsing-url"
              type="text"
              dir="ltr"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder={t.urlPlaceholder}
              className="font-mono text-sm flex-1"
            />
            <Button
              type="submit"
              disabled={scanning || !urlInput.trim()}
              className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 shrink-0 min-h-[42px]"
            >
              {scanning ? <Spinner className="size-4" /> : <Search className="size-4" />}
              <span>{scanning ? t.scanningBtn : t.scanBtn}</span>
            </Button>
          </div>
        </form>

        {scanResult && (
          <div
            className={`rounded-2xl border p-4 flex flex-col gap-2.5 text-xs ${
              scanResult.verdict === "safe"
                ? "border-success/40 bg-success/10 text-success"
                : scanResult.verdict === "suspicious"
                ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                : "border-destructive/40 bg-destructive/10 text-destructive"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-extrabold text-sm">
                {scanResult.verdict === "safe" ? (
                  <ShieldCheck className="size-4 shrink-0" />
                ) : scanResult.verdict === "suspicious" ? (
                  <AlertTriangle className="size-4 shrink-0" />
                ) : (
                  <ShieldAlert className="size-4 shrink-0" />
                )}
                <span>
                  {scanResult.verdict === "safe"
                    ? t.verdictSafe
                    : scanResult.verdict === "suspicious"
                    ? t.verdictSuspicious
                    : t.verdictDangerous}
                </span>
              </div>
              <span className="font-mono text-xs text-foreground/80" dir="ltr">
                {scanResult.hostname}
              </span>
            </div>

            <p className="font-bold text-foreground">
              {isAr ? scanResult.summaryAr : scanResult.summaryEn}
            </p>

            <ul className="list-disc ps-5 space-y-1 text-foreground/90">
              {(isAr ? scanResult.signalsAr : scanResult.signalsEn).map((sig, i) => (
                <li key={i}>{sig}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Collapsible Google Safe Browsing API Key Setup */}
        <div className="border-t border-border/60 dark:border-white/10 pt-3">
          <button
            type="button"
            onClick={() => setShowKeyForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary dark:text-secondary-aqua hover:underline cursor-pointer"
          >
            <KeyRound className="size-3.5" />
            <span>{t.toggleKeyBtn}</span>
            {showKeyForm ? (
              <ChevronUp className="size-3.5" />
            ) : (
              <ChevronDown className="size-3.5" />
            )}
          </button>

          {showKeyForm && (
            <form
              onSubmit={handleSaveApiKey}
              className="mt-3 rounded-2xl border border-border/70 dark:border-white/10 bg-muted/25 dark:bg-white/[0.03] p-4 flex flex-col sm:flex-row gap-3 items-end"
            >
              <div className="flex-1 w-full flex flex-col gap-1">
                <label htmlFor="cfg-gsb-key" className="text-xs font-bold text-foreground">
                  {t.keyLabel}
                </label>
                <Input
                  id="cfg-gsb-key"
                  type="password"
                  dir="ltr"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder={t.keyPlaceholder}
                  className="font-mono"
                />
              </div>
              <Button
                type="submit"
                variant="outline"
                disabled={savingKey || !apiKeyInput.trim()}
                className="shrink-0"
              >
                {savingKey ? t.savingKeyBtn : t.saveKeyBtn}
              </Button>
            </form>
          )}

          {keyMsg && (
            <p
              className={`mt-2 text-xs font-bold ${
                keyMsg.ok ? "text-success" : "text-destructive"
              }`}
            >
              {keyMsg.text}
            </p>
          )}
        </div>
      </div>
  );
  if (embedded) return card;
  return (
    <section dir={dir} className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-2">
      {card}
    </section>
  );
}
