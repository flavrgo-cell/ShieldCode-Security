"use client";

import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Database,
  Landmark,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import {
  detectAlgerianInstitutionByRib,
  normalizeArabicSearchText,
  normalizeRibDigits,
  validateAlgerianRibOrRip,
  type AlgerianInstitutionDto,
  type AlgerianPaymentAccountDto,
} from "@/lib/algerian-banks";
import type { Provider } from "@/lib/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

interface DbHealthDto {
  configured: boolean;
  connected: boolean;
  mode: "supabase" | "sandbox";
  tables?: Record<string, number>;
  migration_file?: string;
  message_ar: string;
  message_en: string;
}

type OwnershipFilter = "all" | "Postal" | "Public" | "Private" | "Islamic";

export const AlgerianAccountsDirectory = React.memo(
  function AlgerianAccountsDirectory() {
    const { locale, dir } = useI18n();
    const isAr = locale === "ar";

    const [health, setHealth] = useState<DbHealthDto | null>(null);
    const [institutions, setInstitutions] = useState<AlgerianInstitutionDto[]>([]);
    const [accounts, setAccounts] = useState<AlgerianPaymentAccountDto[]>([]);
    const [loading, setLoading] = useState(true);
    const [hasLoadError, setHasLoadError] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>("all");
    const [selectedInstCode, setSelectedInstCode] = useState<string>("");
    const [searchQuery, setSearchQuery] = useState("");
    const deferredSearchQuery = useDeferredValue(searchQuery);
    const loadAbortRef = useRef<AbortController | null>(null);

    const loadError = hasLoadError
      ? isAr
        ? "تعذر تحميل بيانات البنوك والحسابات حالياً. تحقق من الاتصال وأعد المحاولة."
        : "Failed to load Algerian institutions and accounts. Check your connection and try again."
      : null;

    // Link new Algerian Bank / Postal account form
    const [provider, setProvider] = useState<Provider>("eccp");
    const [ribInput, setRibInput] = useState("00799999004123456790");
    const [ownerName, setOwnerName] = useState("");
    const [ownerEmail, setOwnerEmail] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("+213550123456");
    const [antiPhishingCode, setAntiPhishingCode] = useState("DZ-SAFE-2026");
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const loadAll = useCallback(
      async (externalSignal?: AbortSignal) => {
        loadAbortRef.current?.abort();
        const controller = new AbortController();
        loadAbortRef.current = controller;

        const onExternalAbort = () => controller.abort();
        if (externalSignal) {
          if (externalSignal.aborted) {
            controller.abort();
            return;
          }
          externalSignal.addEventListener("abort", onExternalAbort, { once: true });
        }

        setLoading(true);
        setHasLoadError(false);
        try {
          const [healthRes, instRes, accRes] = await Promise.all([
            fetch("/api/v1/health/db", { cache: "no-store", signal: controller.signal }),
            fetch("/api/v1/institutions/active", { cache: "no-store", signal: controller.signal }),
            fetch("/api/v1/accounts", { cache: "no-store", signal: controller.signal }),
          ]);

          if (!healthRes.ok || !instRes.ok || !accRes.ok) {
            throw new Error(`HTTP_${healthRes.status}_${instRes.status}_${accRes.status}`);
          }

          const [healthData, instData, accData] = await Promise.all([
            healthRes.json(),
            instRes.json(),
            accRes.json(),
          ]);

          if (!controller.signal.aborted) {
            setHealth(healthData);
            if (Array.isArray(instData.institutions)) {
              setInstitutions(instData.institutions);
            }
            if (Array.isArray(accData.accounts)) {
              setAccounts(accData.accounts);
            }
          }
        } catch (err) {
          if ((err as Error)?.name === "AbortError" || controller.signal.aborted) {
            return;
          }
          setHasLoadError(true);
        } finally {
          if (externalSignal) {
            externalSignal.removeEventListener("abort", onExternalAbort);
          }
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        }
      },
      []
    );

    useEffect(() => {
      const controller = new AbortController();
      loadAll(controller.signal);
      return () => {
        controller.abort();
        loadAbortRef.current?.abort();
      };
    }, [loadAll]);

    const detectedBank = useMemo(
      () => detectAlgerianInstitutionByRib(ribInput),
      [ribInput]
    );
    const ribValidation = useMemo(
      () => validateAlgerianRibOrRip(ribInput),
      [ribInput]
    );
    const normalizedRibCount = normalizeRibDigits(ribInput).length;

    const filteredInstitutions = useMemo(() => {
      if (ownershipFilter === "all") return institutions;
      return institutions.filter((inst) => inst.ownership === ownershipFilter);
    }, [institutions, ownershipFilter]);

    const filteredAccounts = useMemo(() => {
      const normalizedQuery = normalizeArabicSearchText(deferredSearchQuery);
      return accounts.filter((acc) => {
        if (selectedInstCode && acc.institution_code !== selectedInstCode) {
          return false;
        }
        if (normalizedQuery) {
          const haystack = [
            acc.account_id,
            acc.owner_name,
            acc.institution_name,
            acc.anti_phishing_code,
            acc.rib_or_rip || "",
          ]
            .map(normalizeArabicSearchText)
            .join(" ");
          return haystack.includes(normalizedQuery);
        }
        return true;
      });
    }, [accounts, selectedInstCode, deferredSearchQuery]);

    const handleSelectInstitution = (inst: AlgerianInstitutionDto) => {
      setSelectedInstCode((prev) => (prev === inst.code ? "" : inst.code));
      if (inst.code === "007") {
        setProvider("edahabia");
        setRibInput("00799999004123456790");
      } else {
        setProvider("eccp");
        setRibInput(`${inst.code}00105000012345678`);
      }
      setFormError(null);
    };

    const handleLinkAccount = async (e: React.FormEvent) => {
      e.preventDefault();
      if (submitting) return;
      setFormError(null);

      const ribCheck = validateAlgerianRibOrRip(ribInput);
      if (!ribCheck.valid) {
        setFormError(
          isAr
            ? ribCheck.errorAr ?? "يرجى إدخال رقم RIB/RIP جزائري صحيح مكوّن من 20 رقماً."
            : ribCheck.errorEn ?? "Please enter a valid 20-digit Algerian RIB/RIP."
        );
        return;
      }

      if (ownerName.trim().length < 2) {
        setFormError(
          isAr
            ? "يرجى إدخال اسم صاحب الحساب (حرفان على الأقل)."
            : "Please enter the account holder's name (at least 2 characters)."
        );
        return;
      }

      if (antiPhishingCode.trim().length < 3) {
        setFormError(
          isAr
            ? "رمز مكافحة التصيد يجب أن يتكون من 3 أحرف على الأقل."
            : "Anti-phishing code must be at least 3 characters."
        );
        return;
      }

      setSubmitting(true);

      try {
        const res = await fetch("/api/v1/accounts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            provider,
            rib_or_rip: ribCheck.digits,
            institution_code:
              ribCheck.institution?.code || detectedBank?.code || selectedInstCode || undefined,
            owner_name: ownerName.trim(),
            owner_email: ownerEmail.trim(),
            phone_number: phoneNumber.trim(),
            anti_phishing_code: antiPhishingCode.trim(),
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          setFormError(
            data.message ||
              (isAr ? "تعذر التحقق من بيانات الحساب." : "Validation failed")
          );
          return;
        }

        if (data.account) {
          setAccounts((prev) => [
            data.account,
            ...prev.filter((a) => a.id !== data.account.id),
          ]);
        }
        setOwnerName("");
        setOwnerEmail("");
        toast.success(
          data.message ||
            (isAr ? "تم ربط الحساب بنجاح" : "Account linked successfully")
        );
      } catch {
        setFormError(
          isAr ? "تعذر الاتصال بالخادم لحفظ الحساب." : "Failed to save account."
        );
      } finally {
        setSubmitting(false);
      }
    };

    const handleDeleteAccount = async (id: string) => {
      if (deletingId) return;
      setDeletingId(id);
      try {
        const res = await fetch(`/api/v1/accounts?id=${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          toast.error(
            data?.message ||
              (isAr ? "تعذر حذف الحساب من الخادم." : "Could not remove account.")
          );
          return;
        }
        setAccounts((prev) => prev.filter((a) => a.id !== id));
        toast.success(isAr ? "تم حذف الحساب من القائمة." : "Account removed.");
      } catch {
        toast.error(isAr ? "تعذر الاتصال بالخادم لحذف الحساب." : "Could not remove account.");
      } finally {
        setDeletingId(null);
      }
    };

    return (
      <section
        dir={dir}
        className="w-full py-12 px-4 sm:px-6 border-t border-teal-500/15 dark:border-white/10"
      >
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="rounded-3xl border border-[#cbe8e5] dark:border-[#133c48] bg-white/95 dark:bg-[#061820]/95 ring-1 ring-white/25 dark:ring-white/10 p-6 sm:p-8 shadow-retina-glass space-y-6">
            {/* Header + Live Supabase Status */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#cbe8e5] dark:border-[#133c48] pb-5">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 rounded-full bg-teal-100 dark:bg-teal-950/80 px-3 py-1 text-xs font-extrabold text-teal-800 dark:text-cyan-300">
                  <Landmark className="w-4 h-4 text-teal-600 dark:text-cyan-400" />
                  <span>
                    {isAr
                      ? "قاعدة بيانات البنوك والحسابات البريدية في الجزائر (Supabase PostgreSQL)"
                      : "Live Algerian Banks & Postal Accounts Database (Supabase PostgreSQL)"}
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0b1e23] dark:text-[#ecfeff]">
                  {isAr
                    ? "دليل المؤسسات البنكية وبريد الجزائر وربط الحسابات (RIB / RIP / CCP)"
                    : "Algerian Banking & Postal Directory + Live Account Linking"}
                </h2>
                <p className="text-xs sm:text-sm text-[#47656b] dark:text-[#94b8be] max-w-3xl">
                  {isAr
                    ? "استعرض جميع البنوك العمومية والخاصة والإسلامية وبريد الجزائر (007)، واربط حساباتك البنكية (RIB) أو البريدية (RIP/Edahabia) مع الكشف التلقائي لرمز البنك وختم مكافحة التصيد."
                    : "Browse all public, private, and Islamic Algerian banks plus Algérie Poste (007), and link RIB/RIP/Edahabia accounts with automatic bank-code detection."}
                </p>
              </div>

              <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
                <div
                  className={`inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-extrabold ${
                    health?.connected
                      ? "border-emerald-400/60 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300"
                      : "border-amber-400/60 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200"
                  }`}
                >
                  <Database className="w-4 h-4 shrink-0" />
                  <span>
                    {health?.connected
                      ? isAr
                        ? "متصل بـ Supabase الحية"
                        : "Connected Live to Supabase"
                      : isAr
                      ? "جاهز للربط بـ Supabase (.env.local)"
                      : "Ready for Supabase (.env.local)"}
                  </span>
                  {health?.connected && (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => loadAll()}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-cyan-300 hover:underline cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className={`inline-flex ${loading ? "animate-spin" : ""}`}>
                    <RefreshCw className="w-3.5 h-3.5" />
                  </span>
                  <span>{isAr ? "تحديث البيانات الحية" : "Refresh Live Data"}</span>
                </button>
              </div>
            </div>

            {loadError && (
              <Alert
                variant="destructive"
                className="rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="flex items-center gap-2 font-bold">
                  <AlertCircle className="size-4 shrink-0" />
                  <AlertDescription className="text-xs font-bold">{loadError}</AlertDescription>
                </div>
                <button
                  type="button"
                  onClick={() => loadAll()}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-red-700 hover:bg-red-800 px-3 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  <RefreshCw className="size-3.5" />
                  <span>{isAr ? "إعادة المحاولة" : "Retry"}</span>
                </button>
              </Alert>
            )}

            {/* Supabase Setup Hint Banner when .env.local not configured yet */}
            {health && !health.connected && (
              <div className="rounded-2xl border border-[#cbe8e5] dark:border-[#133c48] bg-[#f4fbfa] dark:bg-[#0b2630] p-4 text-xs text-[#0b1e23] dark:text-[#ecfeff] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1">
                  <p className="font-extrabold text-[#0d9488] dark:text-[#22d3ee]">
                    {isAr ? health.message_ar : health.message_en}
                  </p>
                  <p className="font-mono text-xs text-[#47656b] dark:text-[#94b8be]">
                    SQL Migration: <span className="font-bold text-[#0d9488] dark:text-[#22d3ee]">scripts/002_algerian_institutions_and_accounts.sql</span> • Template: <span className="font-bold">.env.example</span>
                  </p>
                </div>
                <span className="rounded-xl bg-white dark:bg-[#061820] border border-[#cbe8e5] dark:border-[#133c48] px-3 py-1.5 font-mono text-xs font-bold text-[#0d9488] dark:text-[#22d3ee] shrink-0">
                  {institutions.length} {isAr ? "مؤسسة جزائرية" : "DZ Institutions"} • {accounts.length} {isAr ? "حساب" : "Accounts"}
                </span>
              </div>
            )}

            {/* Filter Pills for Algerian Institutions */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#0b1e23] dark:text-[#ecfeff] flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#0d9488] dark:text-[#22d3ee]" />
                  <span>
                    {isAr
                      ? `المؤسسات البنكية والبريدية المعتمدة في الجزائر (${filteredInstitutions.length})`
                      : `Official Algerian Banking & Postal Institutions (${filteredInstitutions.length})`}
                  </span>
                </h3>
                <ToggleGroup
                  type="single"
                  value={ownershipFilter}
                  onValueChange={(v) => {
                    if (v) setOwnershipFilter(v as OwnershipFilter);
                  }}
                  className="flex flex-wrap gap-1.5"
                >
                  {(
                    [
                      { key: "all", ar: "الكل", en: "All" },
                      { key: "Postal", ar: "بريد الجزائر", en: "Postal" },
                      { key: "Public", ar: "بنوك عمومية", en: "Public Banks" },
                      { key: "Private", ar: "بنوك خاصة", en: "Private Banks" },
                      { key: "Islamic", ar: "بنوك إسلامية", en: "Islamic Banks" },
                    ] as { key: OwnershipFilter; ar: string; en: string }[]
                  ).map((tab) => (
                    <ToggleGroupItem
                      key={tab.key}
                      value={tab.key}
                      size="sm"
                      className={cn(
                        "min-h-[44px] sm:min-h-[36px] rounded-xl! px-3 py-1 text-xs font-bold transition-colors cursor-pointer",
                        ownershipFilter === tab.key
                          ? "anti-banding-teal text-white! shadow-xs border-0!"
                          : "bg-[#f4fbfa] dark:bg-[#0b2630] border border-[#cbe8e5] dark:border-[#133c48] text-[#47656b] dark:text-[#94b8be] hover:text-[#0b1e23] dark:hover:text-[#ecfeff]"
                      )}
                    >
                      {isAr ? tab.ar : tab.en}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>

              {/* Institutions Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {filteredInstitutions.map((inst) => {
                  const active = selectedInstCode === inst.code;
                  return (
                    <button
                      key={inst.code}
                      type="button"
                      onClick={() => handleSelectInstitution(inst)}
                      className={`text-start rounded-2xl border p-3.5 transition-colors cursor-pointer space-y-2 ${
                        active
                          ? "border-[#0d9488] dark:border-[#14b8a6] bg-[#e6f7f5]/80 dark:bg-[#0b2630] ring-2 ring-teal-500/20"
                          : "border-[#cbe8e5] dark:border-[#133c48] bg-white dark:bg-[#061820] hover:border-[#0d9488]/60 dark:hover:border-[#14b8a6]/60"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          dir="ltr"
                          className={`rounded-lg px-2 py-0.5 font-mono text-xs font-extrabold ${
                            inst.type === "Postal"
                              ? "bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300"
                              : "bg-[#e6f7f5] dark:bg-[#0b2630] text-[#0d9488] dark:text-[#22d3ee]"
                          }`}
                        >
                          CODE {inst.code}
                        </span>
                        <span dir="ltr" className="font-mono text-xs font-bold text-[#47656b] dark:text-[#94b8be]">
                          {inst.bic}
                        </span>
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-[#0b1e23] dark:text-[#ecfeff] line-clamp-1">
                          {isAr ? inst.name_ar : inst.name}
                        </p>
                        <p className="text-xs text-[#47656b] dark:text-[#94b8be] truncate">
                          {isAr ? inst.name : inst.name_ar}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {inst.rails.map((rail) => (
                          <span
                            key={rail}
                            className="rounded-md bg-[#f4fbfa] dark:bg-[#0b2630] border border-[#cbe8e5]/70 dark:border-[#133c48] px-1.5 py-0.5 text-xs font-bold text-[#47656b] dark:text-[#94b8be]"
                          >
                            {rail}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom 2-Column Layout: Link Account Form + Live Accounts List */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
              {/* Left: Link New Algerian Account Form */}
              <form
                onSubmit={handleLinkAccount}
                className="lg:col-span-5 rounded-2xl border border-[#cbe8e5] dark:border-[#133c48] bg-[#f4fbfa]/80 dark:bg-[#0b2630]/80 p-5 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#0b1e23] dark:text-[#ecfeff] flex items-center gap-1.5">
                    <PlusCircle className="w-4 h-4 text-[#0d9488] dark:text-[#22d3ee]" />
                    <span>
                      {isAr
                        ? "ربط حساب بنكي أو بريدي جزائري جديد"
                        : "Link New Algerian Bank / CCP Account"}
                    </span>
                  </h3>
                </div>

                {/* Provider Pills */}
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "edahabia", label: isAr ? "الذهبية" : "Edahabia" },
                      { id: "baridimob", label: "BaridiMob" },
                      { id: "eccp", label: isAr ? "بنكي RIB/CIB" : "Bank RIB/CIB" },
                    ] as { id: Provider; label: string }[]
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setProvider(p.id)}
                      className={`min-h-[44px] sm:min-h-[38px] rounded-xl py-1.5 px-2 text-xs font-bold transition-colors cursor-pointer ${
                        provider === p.id
                          ? "anti-banding-teal text-white"
                          : "bg-white dark:bg-[#061820] border border-[#cbe8e5] dark:border-[#133c48] text-[#47656b] dark:text-[#94b8be]"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {/* 20-Digit RIB / RIP Input with Auto Bank Detection */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="dz-rib-input" className="font-bold text-[#0b1e23] dark:text-[#ecfeff]">
                      {isAr ? "رقم RIB / RIP (20 رقماً):" : "20-Digit Algerian RIB / RIP:"}
                    </label>
                    <span className="font-mono text-xs font-bold text-[#0d9488] dark:text-[#22d3ee] tabular-nums">
                      {normalizedRibCount}/20
                    </span>
                  </div>
                  <input
                    id="dz-rib-input"
                    type="text"
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={24}
                    aria-invalid={Boolean(formError)}
                    value={ribInput}
                    onChange={(e) => {
                      setFormError(null);
                      setRibInput(normalizeRibDigits(e.target.value).slice(0, 20));
                    }}
                    placeholder="00799999004123456789"
                    className="w-full h-11 rounded-xl border border-[#cbe8e5] dark:border-[#133c48] bg-white dark:bg-[#020c12] px-3 font-mono text-sm font-bold text-[#0b1e23] dark:text-[#ecfeff] focus:outline-none focus:border-[#0d9488] dark:focus:border-[#22d3ee]"
                    required
                  />
                  {(detectedBank || normalizedRibCount === 20) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs font-bold min-w-0">
                      {detectedBank && (
                        <p className="flex items-center gap-1.5 text-[#0d9488] dark:text-[#22d3ee] min-w-0">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {isAr ? "تم التعرف تلقائياً: " : "Auto-detected: "}
                            {isAr ? detectedBank.name_ar : detectedBank.name} ({detectedBank.bic})
                          </span>
                        </p>
                      )}
                      {normalizedRibCount === 20 && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-extrabold tabular-nums shrink-0 ${
                            ribValidation.valid
                              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                          }`}
                        >
                          {ribValidation.valid
                            ? isAr
                              ? "صيغة RIB/RIP صحيحة ✓"
                              : "RIB/RIP Structure Valid ✓"
                            : isAr
                            ? "مفتاح المراقبة غير مطابق"
                            : "Key Checksum Mismatch"}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    id="dz-owner-name-input"
                    type="text"
                    maxLength={80}
                    aria-label={isAr ? "اسم صاحب الحساب" : "Account Holder Name"}
                    aria-invalid={Boolean(formError)}
                    value={ownerName}
                    onChange={(e) => {
                      setFormError(null);
                      setOwnerName(e.target.value);
                    }}
                    placeholder={isAr ? "اسم صاحب الحساب" : "Account Holder Name"}
                    className="h-10 rounded-xl border border-[#cbe8e5] dark:border-[#133c48] bg-white dark:bg-[#020c12] px-3 text-xs font-semibold text-[#0b1e23] dark:text-[#ecfeff] focus:outline-none focus:border-[#0d9488] dark:focus:border-[#22d3ee]"
                    required
                  />
                  <input
                    id="dz-owner-email-input"
                    type="email"
                    dir="ltr"
                    maxLength={120}
                    aria-label={isAr ? "البريد الإلكتروني لصاحب الحساب" : "Account Holder Email"}
                    value={ownerEmail}
                    onChange={(e) => {
                      setFormError(null);
                      setOwnerEmail(e.target.value);
                    }}
                    placeholder="owner@bank.dz"
                    className="h-10 rounded-xl border border-[#cbe8e5] dark:border-[#133c48] bg-white dark:bg-[#020c12] px-3 text-xs font-semibold text-[#0b1e23] dark:text-[#ecfeff] focus:outline-none focus:border-[#0d9488] dark:focus:border-[#22d3ee]"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    id="dz-phone-input"
                    type="tel"
                    dir="ltr"
                    maxLength={20}
                    aria-label={isAr ? "رقم الهاتف الجزائري" : "Algerian Mobile Number"}
                    value={phoneNumber}
                    onChange={(e) => {
                      setFormError(null);
                      setPhoneNumber(e.target.value);
                    }}
                    placeholder="+213550123456"
                    className="h-10 rounded-xl border border-[#cbe8e5] dark:border-[#133c48] bg-white dark:bg-[#020c12] px-3 font-mono text-xs font-bold text-[#0b1e23] dark:text-[#ecfeff] focus:outline-none focus:border-[#0d9488] dark:focus:border-[#22d3ee]"
                  />
                  <input
                    id="dz-anti-phishing-input"
                    type="text"
                    maxLength={20}
                    aria-label={isAr ? "رمز مكافحة التصيد" : "Anti-Phishing Code"}
                    aria-invalid={Boolean(formError)}
                    value={antiPhishingCode}
                    onChange={(e) => {
                      setFormError(null);
                      setAntiPhishingCode(e.target.value.slice(0, 20));
                    }}
                    placeholder={isAr ? "رمز مكافحة التصيد" : "Anti-Phishing Code"}
                    className="h-10 rounded-xl border border-[#cbe8e5] dark:border-[#133c48] bg-white dark:bg-[#020c12] px-3 font-mono text-xs font-bold text-[#0b1e23] dark:text-[#ecfeff] focus:outline-none focus:border-[#0d9488] dark:focus:border-[#22d3ee]"
                    required
                  />
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-950/50 p-2.5 text-xs font-bold text-red-700 dark:text-red-200"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span className="break-words min-w-0">{formError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-xl anti-banding-teal text-white font-extrabold text-xs shadow-retina-glow flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {submitting
                      ? isAr
                        ? "جارٍ الحفظ في قاعدة البيانات..."
                        : "Saving to database..."
                      : isAr
                      ? "حفظ وربط الحساب بقاعدة البيانات الحية"
                      : "Save & Link Account to Live Database"}
                  </span>
                </button>
              </form>

              {/* Right: Live Linked Algerian Accounts List */}
              <div className="lg:col-span-7 space-y-3 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#0b1e23] dark:text-[#ecfeff] flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-[#0d9488] dark:text-[#22d3ee]" />
                    <span>
                      {isAr
                        ? `الحسابات المسجلة والمحمية (${filteredAccounts.length})`
                        : `Registered & Protected Accounts (${filteredAccounts.length})`}
                    </span>
                  </h3>
                  <InputGroup className="w-full sm:w-64 h-9 rounded-xl border-[#cbe8e5] dark:border-[#133c48] bg-white dark:bg-[#061820]">
                    <InputGroupAddon>
                      <Search className="text-[#47656b] dark:text-[#94b8be]" />
                    </InputGroupAddon>
                    <InputGroupInput
                      id="dz-account-search"
                      type="text"
                      maxLength={60}
                      aria-label={isAr ? "بحث في الحسابات المسجلة بالبنك أو الاسم أو RIB" : "Search accounts by bank, owner name, or RIB"}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={isAr ? "بحث بالبنك، الاسم أو RIB..." : "Search bank, name, RIB..."}
                      className="text-xs font-medium text-[#0b1e23] dark:text-[#ecfeff]"
                    />
                  </InputGroup>
                </div>

                {loading && accounts.length === 0 ? (
                  <div className="rounded-2xl border border-[#cbe8e5] dark:border-[#133c48] bg-white/80 dark:bg-[#061820] p-6 text-center text-xs font-semibold text-[#47656b] dark:text-[#94b8be]">
                    {isAr ? "جارٍ تحميل الحسابات المحمية..." : "Loading protected accounts..."}
                  </div>
                ) : filteredAccounts.length === 0 ? (
                  <Empty className="rounded-2xl border border-[#cbe8e5] dark:border-[#133c48] bg-[#f4fbfa]/80 dark:bg-[#0b2630]/60 p-6">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <Building2 />
                      </EmptyMedia>
                      <EmptyTitle className="text-sm text-[#0b1e23] dark:text-[#ecfeff]">
                        {searchQuery.trim() || selectedInstCode
                          ? isAr
                            ? "لا توجد نتائج مطابقة"
                            : "No matching accounts"
                          : isAr
                          ? "لا توجد حسابات مسجلة"
                          : "No registered accounts"}
                      </EmptyTitle>
                      <EmptyDescription className="text-xs">
                        {searchQuery.trim() || selectedInstCode
                          ? isAr
                            ? "لا توجد حسابات مطابقة لعوامل البحث أو المؤسسة المحددة."
                            : "No accounts match your current search query or institution filter."
                          : isAr
                          ? "لا توجد حسابات مسجلة حالياً. أضف حسابك الأول باستخدام النموذج الجانبي."
                          : "No registered accounts yet. Link your first account using the form."}
                      </EmptyDescription>
                    </EmptyHeader>
                    {(searchQuery.trim() || selectedInstCode) && (
                      <EmptyContent>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery("");
                            setSelectedInstCode("");
                          }}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-teal-500/40 bg-white dark:bg-[#061820] px-3.5 py-1.5 text-xs font-bold text-teal-700 dark:text-cyan-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 transition-colors cursor-pointer"
                        >
                          <RotateCcw className="size-3.5" />
                          <span>
                            {isAr ? "إعادة ضبط البحث والتصفية" : "Reset Search & Filters"}
                          </span>
                        </button>
                      </EmptyContent>
                    )}
                  </Empty>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pe-1">
                    {filteredAccounts.map((acc) => (
                      <div
                        key={acc.id}
                        className="rounded-2xl border border-[#cbe8e5] dark:border-[#133c48] bg-white dark:bg-[#061820] p-3.5 flex flex-col justify-between gap-2 min-w-0"
                      >
                        <div className="flex items-start justify-between gap-2 min-w-0">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {acc.institution_code === "007" ? (
                                <Smartphone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                              ) : (
                                <Landmark className="w-3.5 h-3.5 text-[#0d9488] dark:text-[#22d3ee] shrink-0" />
                              )}
                              <p className="text-xs font-extrabold text-[#0b1e23] dark:text-[#ecfeff] truncate">
                                {acc.owner_name}
                              </p>
                            </div>
                            <p className="text-xs font-semibold text-[#0d9488] dark:text-[#22d3ee] truncate">
                              {acc.institution_name}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={deletingId === acc.id}
                            onClick={() => handleDeleteAccount(acc.id)}
                            aria-label={
                              isAr
                                ? `حذف حساب ${acc.owner_name}`
                                : `Delete account for ${acc.owner_name}`
                            }
                            className="shrink-0 flex h-8 w-8 items-center justify-center rounded-lg text-[#47656b] dark:text-[#94b8be] hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="space-y-1 text-xs min-w-0">
                          <div className="flex items-center justify-between gap-2 min-w-0">
                            <span
                              dir="ltr"
                              className="font-mono font-bold text-[#0b1e23] dark:text-[#ecfeff] truncate"
                            >
                              {acc.account_id}
                            </span>
                            <span className="shrink-0 max-w-[140px] truncate rounded-md bg-[#e6f7f5] dark:bg-[#0b2630] px-1.5 py-0.5 font-mono text-xs font-bold text-[#0d9488] dark:text-[#22d3ee]">
                              [{acc.anti_phishing_code}]
                            </span>
                          </div>
                          {acc.masked_rib_or_rip && (
                            <p
                              dir="ltr"
                              className="font-mono text-xs text-[#47656b] dark:text-[#94b8be] truncate"
                            >
                              RIB/RIP: {acc.masked_rib_or_rip}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }
);
