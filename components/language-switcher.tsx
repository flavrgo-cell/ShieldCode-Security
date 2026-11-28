"use client";

import React from "react";
import { useI18n } from "@/lib/i18n";

/**
 * Minimalist Navbar Language Switcher strictly locked to Arabic (`AR`) and English (`EN`).
 * Smoothly updates `document.documentElement.dir` (`rtl` <-> `ltr`) without reloading the page.
 */
export const LanguageSwitcher = React.memo(function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();

  return (
    <div
      role="group"
      aria-label={
        locale === "ar"
          ? "تبديل اللغة (العربية / الإنجليزية)"
          : "Language switcher (Arabic / English)"
      }
      className="inline-flex min-h-[44px] items-center rounded-xl border border-[#cbe8e5] dark:border-[#133c48] bg-white/85 dark:bg-[#0b2630]/85 p-1 shadow-xs"
    >
      <button
        type="button"
        onClick={() => setLocale("ar")}
        aria-pressed={locale === "ar"}
        className={`min-h-[34px] min-w-[36px] rounded-lg px-2.5 py-1 text-xs font-extrabold transition-colors duration-150 cursor-pointer ${
          locale === "ar"
            ? "anti-banding-teal text-white shadow-xs"
            : "text-teal-800 dark:text-slate-300 hover:bg-teal-100/70 dark:hover:bg-slate-800/60"
        }`}
      >
        AR
      </button>

      <span
        aria-hidden="true"
        className="px-0.5 text-xs text-[#47656b] dark:text-[#94b8be] select-none"
      >
        /
      </span>

      <button
        type="button"
        onClick={() => setLocale("en")}
        aria-pressed={locale === "en"}
        className={`min-h-[34px] min-w-[36px] rounded-lg px-2.5 py-1 text-xs font-extrabold transition-colors duration-150 cursor-pointer ${
          locale === "en"
            ? "anti-banding-teal text-white shadow-xs"
            : "text-teal-800 dark:text-slate-300 hover:bg-teal-100/70 dark:hover:bg-slate-800/60"
        }`}
      >
        EN
      </button>
    </div>
  );
});
