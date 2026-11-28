"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  ShieldCheck,
  ShieldAlert,
  Smartphone,
  Lock,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  Sparkles,
  PlusCircle,
} from "lucide-react";
import { toast } from "sonner";
import { RealisticEdahabiaCard } from "@/components/realistic-edahabia-card";
import { useI18n } from "@/lib/i18n";
import {
  formatEdahabiaPreview,
  generateDemoEdahabiaNumber,
  normalizeAndValidateDzPhone,
  normalizeDigits,
  validateEdahabiaInput,
  type EdahabiaInputMode,
} from "@/lib/edahabia";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

export interface ProtectedEdahabiaCardDto {
  id: string;
  institution_name: string;
  card_label: string;
  holder_name: string;
  bin_prefix: string;
  last4: string;
  masked_pan: string;
  phone_masked: string;
  operator: string;
  secret_word: string;
  protect_sms_links: boolean;
  is_active: boolean;
  created_at: string;
}

export const EdahabiaCardShield = React.memo(function EdahabiaCardShield() {
  const { locale, dir } = useI18n();
  const isAr = locale === "ar";

  const [cards, setCards] = useState<ProtectedEdahabiaCardDto[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const loadAbortRef = useRef<AbortController | null>(null);

  const loadError = hasLoadError
    ? isAr
      ? "تعذر تحميل قائمة البطاقات المحمية. تحقق من الاتصال وأعد المحاولة."
      : "Could not load protected Edahabia cards. Check your connection and retry."
    : null;

  // Add Card Form State
  const [mode, setMode] = useState<EdahabiaInputMode>("last4");
  const [cardInput, setCardInput] = useState("4821");
  const [cardLabel, setCardLabel] = useState(
    isAr ? "بطاقتي الذهبية الشخصية" : "My Personal Edahabia"
  );
  const [holderName, setHolderName] = useState("البشير الإبراهيمي");
  const [phoneInput, setPhoneInput] = useState("+213550123456");
  const [secretWord, setSecretWord] = useState("Bachir34");
  const [protectSmsLinks, setProtectSmsLinks] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [sealPulseKey, setSealPulseKey] = useState(0);

  const loadCards = useCallback(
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

      setLoadingList(true);
      setHasLoadError(false);
      try {
        const res = await fetch("/api/v1/cards/edahabia", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`HTTP_${res.status}`);
        }
        const data = await res.json();
        if (!controller.signal.aborted && Array.isArray(data.cards)) {
          setCards(data.cards);
          setSelectedCardId((prev) => prev ?? data.cards[0]?.id ?? null);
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
          setLoadingList(false);
        }
      }
    },
    []
  );

  // Load initial cards from backend API
  useEffect(() => {
    const controller = new AbortController();
    loadCards(controller.signal);
    return () => {
      controller.abort();
      loadAbortRef.current?.abort();
    };
  }, [loadCards]);

  const selectedCard = useMemo(
    () => cards.find((c) => c.id === selectedCardId) ?? null,
    [cards, selectedCardId]
  );

  // Live preview falls back cleanly to what the user is typing in the form
  const liveValidation = useMemo(
    () => validateEdahabiaInput(mode, cardInput),
    [mode, cardInput]
  );
  const phoneValidation = useMemo(
    () => normalizeAndValidateDzPhone(phoneInput),
    [phoneInput]
  );

  const previewMaskedPan = useMemo(() => {
    if (cardInput.trim()) {
      return formatEdahabiaPreview(mode, cardInput);
    }
    return selectedCard?.masked_pan ?? "6280  ••••  ••••  4821";
  }, [cardInput, mode, selectedCard]);

  const previewLast4 = useMemo(() => {
    if (liveValidation.valid) return liveValidation.last4;
    const d = normalizeDigits(cardInput);
    if (mode === "last4" && d.length > 0) return d.slice(0, 4).padEnd(4, "•");
    if (mode === "full16" && d.length >= 13) return d.slice(12, 16).padEnd(4, "•");
    return selectedCard?.last4 ?? "4821";
  }, [liveValidation, cardInput, mode, selectedCard]);

  const previewWord =
    secretWord.trim() || selectedCard?.secret_word || "Bachir34";
  const previewPhone = phoneValidation.valid
    ? phoneValidation.masked
    : selectedCard?.phone_masked ?? "+213 550 •• •• 56";
  const previewHolder =
    holderName.trim().toUpperCase() ||
    selectedCard?.holder_name.toUpperCase() ||
    "البشير الإبراهيمي";

  const handleModeSwitch = (next: EdahabiaInputMode) => {
    setMode(next);
    setFormError(null);
    setCardInput(next === "last4" ? "4821" : "6280 0014 8821 4824");
  };

  const handleCardInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = normalizeDigits(e.target.value);
    setFormError(null);
    if (mode === "last4") {
      setCardInput(digits.slice(0, 4));
    } else {
      const capped = digits.slice(0, 16);
      setCardInput(capped.replace(/(.{4})/g, "$1 ").trim());
    }
  };

  const handleFillDemoFull16 = () => {
    setMode("full16");
    setFormError(null);
    setCardInput(generateDemoEdahabiaNumber());
  };

  const handleSubmitCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);

    if (!liveValidation.valid) {
      setFormError(isAr ? liveValidation.errorAr! : liveValidation.errorEn!);
      return;
    }
    if (!phoneValidation.valid) {
      setFormError(
        isAr ? phoneValidation.errorAr! : phoneValidation.errorEn!
      );
      return;
    }
    if (secretWord.trim().length < 3) {
      setFormError(
        isAr
          ? "يرجى إدخال كلمة سرية لا تقل عن 3 أحرف لحماية رسائل بطاقتك."
          : "Please enter a secret word of at least 3 characters."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/cards/edahabia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          card_input: normalizeDigits(cardInput),
          card_label: cardLabel.trim(),
          holder_name: holderName.trim(),
          phone_number: phoneValidation.normalized,
          secret_word: secretWord.trim(),
          protect_sms_links: protectSmsLinks,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.message || "Validation failed");
        return;
      }

      const saved: ProtectedEdahabiaCardDto = data.card;
      setCards((prev) => {
        const filtered = prev.filter((c) => c.id !== saved.id);
        return [saved, ...filtered];
      });
      setSelectedCardId(saved.id);
      setSealPulseKey((k) => k + 1);
      toast.success(
        isAr
          ? `تم ربط البطاقة الذهبية (•••• ${saved.last4}) وحمايتها بالرمز [${saved.secret_word}]`
          : `Edahabia card (•••• ${saved.last4}) protected with [${saved.secret_word}]`
      );
    } catch {
      setFormError(
        isAr
          ? "تعذر الاتصال بخادم الحماية حالياً."
          : "Unable to reach protection server."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCard = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/v1/cards/edahabia?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        toast.error(
          data?.message ||
            (isAr
              ? "تعذر فك ارتباط البطاقة من الخادم."
              : "Failed to unlink card from vault.")
        );
        return;
      }
      setCards((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (selectedCardId === id) {
          setSelectedCardId(next[0]?.id ?? null);
        }
        return next;
      });
      toast.info(
        isAr ? "تم فك ارتباط البطاقة من القائمة." : "Card unlinked from vault."
      );
    } catch {
      toast.error(
        isAr
          ? "تعذر الاتصال بالخادم لفك ارتباط البطاقة."
          : "Network error while unlinking card."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleSelectSavedCard = (card: ProtectedEdahabiaCardDto) => {
    setSelectedCardId(card.id);
    setMode("last4");
    setCardInput(card.last4);
    setSecretWord(card.secret_word);
    setHolderName(card.holder_name);
    setCardLabel(card.card_label);
    setProtectSmsLinks(card.protect_sms_links);
  };

  return (
    <section
      dir={dir}
      className="w-full py-12 px-4 sm:px-6 border-t border-teal-500/15 dark:border-white/10"
    >
      <div className="mx-auto max-w-6xl space-y-8">
        {/* ================================================================
            HEADER & FRAUD WARNING CALLOUT
        ================================================================ */}
        <div className="rounded-3xl border border-[#cbe8e5] dark:border-[#133c48] bg-white/95 dark:bg-[#061820]/95 ring-1 ring-white/25 dark:ring-white/10 p-6 sm:p-8 shadow-retina-glass">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-[#cbe8e5] dark:border-[#133c48]">
            <div className="space-y-2 max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-teal-100 dark:bg-teal-950/80 px-3.5 py-1 text-xs font-extrabold text-teal-800 dark:text-teal-200">
                <CreditCard className="w-4 h-4 text-teal-700 dark:text-cyan-400" />
                <span>
                  {isAr
                    ? "حماية البطاقة البريدية الذهبية • بريد الجزائر (Edahabia Shield)"
                    : "Algérie Poste Edahabia Card Anti-Phishing Shield"}
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0b1e23] dark:text-[#ecfeff]">
                {isAr
                  ? "أضف بطاقتك الذهبية واحمِها من رسائل النصب على الهاتف"
                  : "Protect Your Edahabia Postal Card Against SMS Phishing"}
              </h2>

              <p className="text-sm text-[#47656b] dark:text-[#94b8be] leading-relaxed">
                {isAr
                  ? "تُعد البطاقة البريدية الذهبية (Edahabia) الأكثر استهدافاً برسائل الاحتيال على الهواتف النقالة في الجزائر (مثل رسائل إيقاف البطاقة أو الروابط المزورة لبريدي موب). بربط بطاقتك هنا، تُختم كل رسالة رسمية من بريد الجزائر بكلمتك السرية وآخر 4 أرقام من بطاقتك لتكشف المحتالين فوراً."
                  : "Algérie Poste's Edahabia card is the #1 target for mobile SMS phishing scams. Linking your card ensures every authentic SMS carries your personal Secret Word and masked card tail so spoofed messages fail immediately."}
              </p>
            </div>

            {/* Zero-Exposure Privacy Guarantee */}
            <div className="shrink-0 rounded-2xl border border-teal-300/70 dark:border-teal-700/70 bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950/80 dark:to-[#09202b] p-4 max-w-xs space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-teal-800 dark:text-cyan-300">
                <Lock className="w-4 h-4 text-teal-700 dark:text-cyan-400 shrink-0" />
                <span>
                  {isAr
                    ? "خصوصية تامة: لا نطلب أسرار بطاقتك!"
                    : "Zero-PIN & Zero-CVV2 Policy"}
                </span>
              </div>
              <p className="text-xs text-teal-950 dark:text-teal-100 leading-relaxed font-medium">
                {isAr
                  ? "لا يُطلب أبداً إدخال رمز CVV2 أو الرقم السري PIN أو تاريخ الانتهاء. يكفي آخر 4 أرقام فقط أو إخفاء الرقم تلقائياً."
                  : "We NEVER ask for your CVV2, PIN, or expiry date. Last 4 digits alone are enough to verify your SMS."}
              </p>
            </div>
          </div>

          {/* ================================================================
              MAIN 2-COLUMN GRID
          ================================================================ */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 items-start">
            {/* LEFT COLUMN: Add Card Form + Saved Cards List */}
            <div className="lg:col-span-5 space-y-6">
              <form
                onSubmit={handleSubmitCard}
                className="rounded-3xl border border-[#cbe8e5] dark:border-[#133c48] bg-gradient-to-b from-[#f4fbfa] to-white dark:from-[#0b2630]/80 dark:to-[#061820] p-5 sm:p-6 space-y-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-[#0b1e23] dark:text-[#ecfeff] flex items-center gap-2">
                    <PlusCircle className="w-5 h-5 text-teal-600 dark:text-cyan-400" />
                    <span>
                      {isAr
                        ? "إضافة البطاقة البريدية الذهبية"
                        : "Add Edahabia Postal Card"}
                    </span>
                  </h3>
                  <span className="rounded-lg bg-amber-100 dark:bg-amber-950/60 border border-amber-300/70 dark:border-amber-500/40 px-2 py-0.5 font-mono text-xs font-bold text-amber-900 dark:text-amber-200">
                    BIN 6280
                  </span>
                </div>

                {/* Security Mode Toggle */}
                <ToggleGroup
                  type="single"
                  value={mode}
                  onValueChange={(v) => {
                    if (v === "last4" || v === "full16") {
                      handleModeSwitch(v);
                    }
                  }}
                  className="grid w-full grid-cols-2 gap-2 rounded-2xl bg-[#e6f7f5] dark:bg-[#020c12] p-1"
                >
                  <ToggleGroupItem
                    value="last4"
                    className={cn(
                      "rounded-xl! px-2.5 py-2 text-xs font-bold transition-colors duration-200 border-0!",
                      mode === "last4"
                        ? "anti-banding-teal text-white! shadow-sm"
                        : "text-[#47656b] dark:text-[#94b8be] hover:text-[#0b1e23] dark:hover:text-[#ecfeff]"
                    )}
                  >
                    {isAr
                      ? "آخر 4 أرقام فقط (موصى به)"
                      : "Last 4 Digits (Safest)"}
                  </ToggleGroupItem>
                  <ToggleGroupItem
                    value="full16"
                    className={cn(
                      "rounded-xl! px-2.5 py-2 text-xs font-bold transition-colors duration-200 border-0!",
                      mode === "full16"
                        ? "anti-banding-teal text-white! shadow-sm"
                        : "text-[#47656b] dark:text-[#94b8be] hover:text-[#0b1e23] dark:hover:text-[#ecfeff]"
                    )}
                  >
                    {isAr
                      ? "فحص الـ 16 رقم (6280...)"
                      : "Full 16-Digit Check"}
                  </ToggleGroupItem>
                </ToggleGroup>

                {/* Card Digits Input */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="edahabia-card-input"
                      className="text-xs font-bold text-[#0b1e23] dark:text-[#ecfeff]"
                    >
                      {mode === "last4"
                        ? isAr
                          ? "آخر 4 أرقام من البطاقة الذهبية"
                          : "Last 4 Digits of Edahabia"
                        : isAr
                        ? "رقم البطاقة الذهبية (يبدأ بـ 6280)"
                        : "Edahabia Card Number (starts with 6280)"}
                    </label>
                    {mode === "full16" && (
                      <button
                        type="button"
                        onClick={handleFillDemoFull16}
                        className="text-xs font-bold text-teal-700 dark:text-cyan-300 hover:text-teal-900 dark:hover:text-white underline flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" />
                        {isAr ? "توليد رقم تجريبي 6280" : "Demo 6280#"}
                      </button>
                    )}
                  </div>

                  <input
                    id="edahabia-card-input"
                    type="text"
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={24}
                    aria-invalid={Boolean(formError)}
                    value={cardInput}
                    onChange={handleCardInputChange}
                    placeholder={
                      mode === "last4" ? "4821" : "6280 0014 8821 4824"
                    }
                    className="h-12 w-full rounded-2xl border-2 border-[#cbe8e5] dark:border-[#133c48] bg-white dark:bg-[#020c12] px-4 font-mono text-base font-extrabold tracking-widest text-[#0b1e23] dark:text-[#ecfeff] focus:border-[#0d9488] dark:focus:border-[#22d3ee] focus:outline-none focus:ring-4 focus:ring-teal-500/20"
                  />

                  <p className="text-xs text-[#47656b] dark:text-[#94b8be]">
                    {mode === "last4"
                      ? isAr
                        ? "سيُحفظ الرقم بصيغة مقنّعة: 6280 •••• •••• " +
                          previewLast4
                        : `Stored masked as: 6280 •••• •••• ${previewLast4}`
                      : isAr
                      ? "تُخفى الأرقام الـ 8 الوسطى فوراً عند الحفظ ولا تُخزن كاملة أبداً."
                      : "Middle 8 digits are immediately discarded and masked on save."}
                  </p>
                </div>

                {/* Card Nickname & Holder */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="edahabia-label-input"
                      className="text-xs font-bold text-[#0b1e23] dark:text-[#ecfeff]"
                    >
                      {isAr ? "اسم وصفي للبطاقة" : "Card Nickname"}
                    </label>
                    <input
                      id="edahabia-label-input"
                      type="text"
                      maxLength={48}
                      value={cardLabel}
                      onChange={(e) => {
                        setFormError(null);
                        setCardLabel(e.target.value.slice(0, 48));
                      }}
                      placeholder={
                        isAr ? "بطاقتي الذهبية" : "My Edahabia Card"
                      }
                      className="h-11 w-full rounded-xl border border-[#cbe8e5] dark:border-[#133c48] bg-white dark:bg-[#020c12] px-3 text-xs font-bold text-[#0b1e23] dark:text-[#ecfeff] focus:border-[#0d9488] dark:focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="edahabia-holder-input"
                      className="text-xs font-bold text-[#0b1e23] dark:text-[#ecfeff]"
                    >
                      {isAr ? "اسم صاحب البطاقة" : "Cardholder Name"}
                    </label>
                    <input
                      id="edahabia-holder-input"
                      type="text"
                      maxLength={48}
                      value={holderName}
                      onChange={(e) => {
                        setFormError(null);
                        setHolderName(e.target.value.slice(0, 48));
                      }}
                      placeholder="البشير الإبراهيمي"
                      className="h-11 w-full rounded-xl border border-[#cbe8e5] dark:border-[#133c48] bg-white dark:bg-[#020c12] px-3 text-xs font-bold text-[#0b1e23] dark:text-[#ecfeff] focus:border-[#0d9488] dark:focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>
                </div>

                {/* Linked Algerian Mobile Number */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="edahabia-phone-input"
                      className="text-xs font-bold text-[#0b1e23] dark:text-[#ecfeff]"
                    >
                      {isAr
                        ? "رقم الهاتف المرتبط ببريدي موب (+213)"
                        : "Linked Algerian Mobile (+213)"}
                    </label>
                    {phoneValidation.operator && (
                      <span className="text-xs font-extrabold text-teal-700 dark:text-cyan-300 bg-teal-100 dark:bg-teal-950/80 px-2 py-0.5 rounded-full">
                        {phoneValidation.operator}
                      </span>
                    )}
                  </div>
                  <input
                    id="edahabia-phone-input"
                    type="tel"
                    dir="ltr"
                    maxLength={20}
                    aria-invalid={Boolean(formError)}
                    value={phoneInput}
                    onChange={(e) => {
                      setFormError(null);
                      setPhoneInput(e.target.value.slice(0, 20));
                    }}
                    placeholder="+213550123456"
                    className="h-11 w-full rounded-xl border border-[#cbe8e5] dark:border-[#133c48] bg-white dark:bg-[#020c12] px-3 font-mono text-sm font-bold text-[#0b1e23] dark:text-[#ecfeff] focus:border-[#0d9488] dark:focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>

                {/* Personal Secret Word for Edahabia */}
                <div className="space-y-1">
                  <label
                    htmlFor="edahabia-secret-input"
                    className="text-xs font-bold text-[#0b1e23] dark:text-[#ecfeff]"
                  >
                    {isAr
                      ? "الكلمة السرية المختومة في رسائل البطاقة الذهبية"
                      : "Edahabia SMS Secret Word"}
                  </label>
                  <input
                    id="edahabia-secret-input"
                    type="text"
                    maxLength={20}
                    aria-invalid={Boolean(formError)}
                    value={secretWord}
                    onChange={(e) => {
                      setFormError(null);
                      setSecretWord(e.target.value.slice(0, 20));
                    }}
                    placeholder={isAr ? "مثال: Bachir34" : "e.g. Bachir34"}
                    className="h-12 w-full rounded-xl border-2 border-[#cbe8e5] dark:border-[#133c48] bg-white dark:bg-[#020c12] px-3 font-mono text-base font-extrabold text-[#0d9488] dark:text-[#22d3ee] focus:border-[#0d9488] dark:focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>

                {/* Protect Links Toggle */}
                <label className="flex items-center justify-between gap-3 rounded-2xl border border-[#cbe8e5] dark:border-[#133c48] bg-[#e6f7f5]/80 dark:bg-[#0b2630] p-3 cursor-pointer">
                  <div className="space-y-0.5 min-w-0">
                    <span className="text-xs font-bold text-[#0b1e23] dark:text-[#ecfeff] block">
                      {isAr
                        ? "تغليف روابط بريد الجزائر بالوسيط الآمن (/go/:hash)"
                        : "Wrap Algérie Poste SMS Links via /go/:hash"}
                    </span>
                    <span className="text-xs text-[#47656b] dark:text-[#94b8be] block">
                      {isAr
                        ? "يعرض كلمتك السرية قبل فتح أي رابط دفع أو تفعيل"
                        : "Displays your secret word before redirecting"}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={protectSmsLinks}
                    onChange={(e) => setProtectSmsLinks(e.target.checked)}
                    className="h-5 w-5 accent-teal-600 rounded shrink-0"
                  />
                </label>

                {formError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 dark:border-red-500/40 bg-red-50 dark:bg-red-950/50 px-3 py-2 text-xs font-bold text-red-700 dark:text-red-200 break-words"
                  >
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl anti-banding-teal px-5 text-sm font-extrabold text-white shadow-retina-glow ring-1 ring-white/20 hover-lift-gpu focus:outline-none focus:ring-4 focus:ring-teal-500/30 disabled:opacity-60"
                >
                  <ShieldCheck className="w-5 h-5" />
                  <span>
                    {submitting
                      ? isAr
                        ? "جارٍ ربط البطاقة بأمان..."
                        : "Securing Edahabia Card..."
                      : isAr
                      ? "إضافة وحماية البطاقة الذهبية الآن"
                      : "Link & Protect Edahabia Card"}
                  </span>
                </button>
              </form>

              {/* Saved Protected Cards List */}
              <div className="rounded-2xl border border-[#cbe8e5] dark:border-[#133c48] bg-[#f4fbfa]/90 dark:bg-[#0b2630] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-extrabold text-[#0b1e23] dark:text-[#ecfeff]">
                    {isAr
                      ? `البطاقات الذهبية المحمية (${cards.length})`
                      : `Protected Edahabia Cards (${cards.length})`}
                  </h4>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0d9488] dark:text-[#22d3ee] shrink-0">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? "مقنّعة بالكامل" : "Fully Masked"}</span>
                  </span>
                </div>

                {loadingList ? (
                  <p className="text-xs text-[#47656b] dark:text-[#94b8be]">
                    {isAr ? "جارٍ تحميل البطاقات..." : "Loading cards..."}
                  </p>
                ) : loadError ? (
                  <Alert
                    variant="destructive"
                    className="rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <AlertDescription className="font-bold min-w-0 break-words">
                      {loadError}
                    </AlertDescription>
                    <button
                      type="button"
                      onClick={() => loadCards()}
                      className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg bg-red-700 hover:bg-red-800 px-2.5 py-1 text-xs font-bold text-white transition-colors cursor-pointer"
                    >
                      <RefreshCw className="size-3" />
                      <span>{isAr ? "إعادة المحاولة" : "Retry"}</span>
                    </button>
                  </Alert>
                ) : cards.length === 0 ? (
                  <Empty className="py-4 px-2">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <CreditCard />
                      </EmptyMedia>
                      <EmptyTitle className="text-sm">
                        {isAr ? "لا توجد بطاقات ذهبية مسجلة" : "No Edahabia cards added"}
                      </EmptyTitle>
                      <EmptyDescription className="text-xs">
                        {isAr
                          ? "لم تُضف أي بطاقة ذهبية بعد. استخدم النموذج أعلاه لإضافة بطاقتك."
                          : "Use the form above to protect your Edahabia card."}
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                ) : (
                  <div className="space-y-2">
                    {cards.map((card) => {
                      const isSelected = card.id === selectedCardId;
                      return (
                        <div
                          key={card.id}
                          role="button"
                          tabIndex={0}
                          aria-pressed={isSelected}
                          onClick={() => handleSelectSavedCard(card)}
                          onKeyDown={(ev) => {
                            if (ev.key === "Enter" || ev.key === " ") {
                              ev.preventDefault();
                              handleSelectSavedCard(card);
                            }
                          }}
                          className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                            isSelected
                              ? "border-[#0d9488] dark:border-[#14b8a6] bg-white dark:bg-[#020c12] shadow-sm ring-2 ring-teal-500/20"
                              : "border-[#cbe8e5] dark:border-[#133c48] bg-white/80 dark:bg-[#061820] hover:border-[#0d9488]/60 dark:hover:border-[#14b8a6]/60"
                          }`}
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-xs font-extrabold text-[#0b1e23] dark:text-[#ecfeff] truncate">
                                {card.card_label}
                              </span>
                              <span className="shrink-0 max-w-[160px] truncate align-bottom rounded bg-[#e6f7f5] dark:bg-[#0b2630] px-1.5 py-0.5 font-mono text-xs font-bold text-[#0d9488] dark:text-[#22d3ee]">
                                [{card.secret_word}]
                              </span>
                            </div>
                            <p
                              dir="ltr"
                              className="font-mono text-xs font-bold text-[#47656b] dark:text-[#94b8be] truncate"
                            >
                              {card.masked_pan} • {card.phone_masked}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={deletingId === card.id}
                            aria-label={
                              isAr
                                ? `إلغاء حماية ${card.card_label}`
                                : `Remove protected card ${card.card_label}`
                            }
                            onClick={(ev) => {
                              ev.stopPropagation();
                              handleDeleteCard(card.id);
                            }}
                            onKeyDown={(ev) => ev.stopPropagation()}
                            className="shrink-0 flex h-8 w-8 items-center justify-center rounded-lg text-[#47656b] dark:text-[#94b8be] hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Live Realistic Edahabia Card + SMS Fraud Defense Comparison */}
            <div className="lg:col-span-7 space-y-6 min-w-0">
              {/* 1. Realistic Physical Algérie Poste Edahabia Gold Classic Card Preview */}
              <RealisticEdahabiaCard
                maskedPan={previewMaskedPan}
                holderName={previewHolder}
                phoneMasked={previewPhone}
                secretWord={previewWord}
                last4={previewLast4}
                protectSmsLinks={protectSmsLinks}
                isAr={isAr}
                sealPulseKey={sealPulseKey}
              />

              {/* 2. Side-by-Side Real Algérie Poste SMS vs Phishing Attack */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* REAL PROTECTED SMS */}
                <div className="rounded-2xl border-2 border-[#14b8a6]/70 bg-[#020c12] p-4 text-[#ecfeff] shadow-lg space-y-3 min-w-0">
                  <div className="flex items-center justify-between gap-2 border-b border-[#133c48] pb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
                        <Smartphone className="w-4 h-4" />
                      </div>
                      <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#22d3ee] truncate">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {isAr
                            ? "رسالة بريد الجزائر الحقيقية"
                            : "Official Algérie Poste SMS"}
                        </span>
                      </span>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#0b2630] border border-[#133c48] px-2 py-0.5 text-xs font-bold text-[#22d3ee]">
                      {isAr ? "موثوق" : "Authentic"}
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#061820] p-3 text-xs leading-relaxed border border-[#133c48] space-y-2 min-w-0">
                    <p className="break-words">
                      {isAr
                        ? `بريد الجزائر: عملية على بطاقتك الذهبية (•••• ${previewLast4}) بمبلغ 8,500 د.ج. رمز التأكيد OTP: 619402. كلمتك السرية:`
                        : `Algérie Poste: Operation on Edahabia (•••• ${previewLast4}) for 8,500 DZD. OTP: 619402. Secret Word:`}{" "}
                      <span className="inline-block max-w-[160px] truncate align-bottom rounded-lg bg-teal-700 px-2 py-0.5 font-mono font-bold text-white">
                        [{previewWord}]
                      </span>
                    </p>

                    {protectSmsLinks && (
                      <Link
                        href={`/go/demoAppleSecureLink001?word=${encodeURIComponent(
                          previewWord
                        )}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#020c12] border border-[#133c48] px-2 py-1 text-xs font-mono text-[#22d3ee] hover:text-white underline max-w-full"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          https://shieldcode.dz/go/demo...
                        </span>
                      </Link>
                    )}
                  </div>

                  <p className="flex items-center gap-1.5 text-xs font-bold text-[#14b8a6] min-w-0">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span className="break-words min-w-0">
                      {isAr
                        ? `تحتوي على [${previewWord}] وآخر 4 أرقام (${previewLast4})`
                        : `Contains [${previewWord}] & last 4 digits (${previewLast4})`}
                    </span>
                  </p>
                </div>

                {/* FAKE PHISHING SMS EXPOSED */}
                <div className="rounded-2xl border-2 border-red-300 dark:border-red-500/40 bg-red-50/70 dark:bg-red-950/35 p-4 text-[#0b1e23] dark:text-[#ecfeff] shadow-sm space-y-3 min-w-0">
                  <div className="flex items-center justify-between gap-2 border-b border-red-200 dark:border-red-800/60 pb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
                        <ShieldAlert className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-extrabold text-red-700 dark:text-red-300 truncate">
                        {isAr
                          ? "رسالة احتيال (فخ سرقة الذهبية)"
                          : "Phishing Scam Exposed"}
                      </span>
                    </div>
                    <span className="shrink-0 rounded-full bg-red-100 dark:bg-red-950/80 px-2 py-0.5 text-xs font-bold text-red-700 dark:text-red-300">
                      {isAr ? "احتيال" : "Scam"}
                    </span>
                  </div>

                  <div className="rounded-xl bg-white dark:bg-[#091217] p-3 text-xs leading-relaxed border border-red-200 dark:border-red-900/60 text-slate-700 dark:text-slate-200 break-words">
                    {isAr
                      ? '"عاجل بريد الجزائر: تم تجميد بطاقتك الذهبية! لتفعيلها فوراً أدخل رقم البطاقة وCVV2 عبر: http://poste-dz-active.com"'
                      : '"URGENT Algérie Poste: Your Edahabia is suspended! Enter card & CVV2 at http://poste-dz-active.com"'}
                  </div>

                  <ul className="space-y-1 text-xs font-bold text-red-700 dark:text-red-300">
                    <li className="flex items-center gap-1.5 min-w-0">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span className="break-words min-w-0">
                        {isAr
                          ? `تفتقد لكلمتك السرية [${previewWord}] وآخر 4 أرقام (${previewLast4})`
                          : `Missing [${previewWord}] and card suffix (${previewLast4})`}
                      </span>
                    </li>
                    <li className="flex items-center gap-1.5 min-w-0">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span className="break-words min-w-0">
                        {isAr
                          ? "تطلب CVV2 عبر رابط غير محمي — احذفها فوراً!"
                          : "Asks for CVV2 via unverified link — Delete immediately!"}
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
