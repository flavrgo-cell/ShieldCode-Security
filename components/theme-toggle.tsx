"use client";

import React from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";
import { type Theme, useTheme } from "@/components/theme-provider";
import { useI18n } from "@/lib/i18n";

/**
 * Lightweight Theme Toggle powered by the native View Transitions API.
 * Uses `document.startViewTransition` for a GPU-composited 300ms circular clip-path wipe.
 */
export function triggerViewTransitionTheme(
  currentTheme: Theme,
  setTheme: (next: Theme) => void,
  triggerElement?: HTMLElement | null
) {
  const newTheme: Theme = currentTheme === "dark" ? "light" : "dark";

  const canUseViewTransition =
    typeof document !== "undefined" &&
    typeof document.startViewTransition === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!canUseViewTransition) {
    setTheme(newTheme);
    return;
  }

  const root = document.documentElement;
  if (triggerElement) {
    const rect = triggerElement.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    root.style.setProperty("--vt-x", `${x}px`);
    root.style.setProperty("--vt-y", `${y}px`);
    root.style.setProperty("--vt-r", `${endRadius}px`);
  } else {
    root.style.setProperty("--vt-x", "50%");
    root.style.setProperty("--vt-y", "50%");
    root.style.setProperty("--vt-r", "150vmax");
  }

  document.startViewTransition(() => {
    flushSync(() => {
      setTheme(newTheme);
    });
  });
}

export const ThemeToggle = React.memo(function ThemeToggle({
  className = "",
}: {
  className?: string;
}) {
  const { theme, isDark, setTheme } = useTheme();
  const { locale } = useI18n();

  const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    triggerViewTransitionTheme(theme, setTheme, event.currentTarget);
  };

  const label =
    locale === "ar"
      ? isDark
        ? "الوضع الليلي"
        : "الوضع النهاري"
      : isDark
      ? "Dark"
      : "Light";

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={
        locale === "ar"
          ? isDark
            ? "التبديل إلى الوضع النهاري"
            : "التبديل إلى الوضع الليلي"
          : isDark
          ? "Switch to Light Mode"
          : "Switch to Dark Mode"
      }
      aria-pressed={isDark}
      className={`group relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 overflow-hidden rounded-xl border border-[#cbe8e5] bg-white/85 px-2.5 sm:px-3.5 text-xs font-bold tracking-tight text-[#0b1e23] shadow-xs active:scale-95 hover:border-teal-600/60 hover:bg-[#e6f7f5] dark:border-[#133c48] dark:bg-[#0b2630]/85 dark:text-[#ecfeff] dark:hover:border-cyan-400/50 dark:hover:bg-[#0b2630] transition-colors duration-150 cursor-pointer ${className}`}
    >
      <span className="relative flex h-4 w-4 items-center justify-center shrink-0">
        {isDark ? (
          <span className="flex items-center justify-center text-cyan-300">
            <Moon className="h-4 w-4" strokeWidth={2.2} />
          </span>
        ) : (
          <span className="flex items-center justify-center text-teal-600">
            <Sun className="h-4 w-4" strokeWidth={2.2} />
          </span>
        )}
      </span>

      <span className="hidden sm:inline" data-theme={theme}>
        {label}
      </span>
    </button>
  );
});
