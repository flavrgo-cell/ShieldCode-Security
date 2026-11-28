"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";

/**
 * Auth-Gated Route Guard (`PrivateRoute`).
 * Redirects unauthenticated visitors to `/register` unless the user holds a verified
 * Supabase Email session (`email_verified === true`). Phone is never required.
 */
export function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { accessToken, user, isLoading } = useAuth();
  const { locale, dir } = useI18n();
  const router = useRouter();

  const isAuthorized = Boolean(accessToken && user?.email_verified);

  useEffect(() => {
    if (!isLoading && !isAuthorized) {
      router.replace("/register");
    }
  }, [isLoading, isAuthorized, router]);

  if (isLoading || !isAuthorized) {
    return (
      <div
        dir={dir}
        className="anti-banding-canvas flex min-h-screen flex-col items-center justify-center px-4 text-slate-900 dark:text-white"
      >
        <div className="flex flex-col items-center space-y-5 text-center">
          <div className="relative flex h-20 w-20 items-center justify-center">
            <div className="absolute inset-0 rounded-full border-4 border-teal-500/20 border-t-cyan-400 animate-spin" />
            <ShieldCheck className="h-8 w-8 text-teal-600 dark:text-teal-400" />
          </div>
          <div className="space-y-1">
            <p className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              {locale === "ar"
                ? isLoading
                  ? "جارٍ التحقق من الجلسة الآمنة..."
                  : "يتطلب الوصول تسجيل الدخول وتوثيق البريد الإلكتروني..."
                : isLoading
                ? "Verifying encrypted session..."
                : "Redirecting to email verification gate..."}
            </p>
            <p className="text-xs font-medium text-teal-700 dark:text-teal-300/80">
              {locale === "ar"
                ? "بوابة ShieldCode المحمية عبر Supabase Auth"
                : "ShieldCode Verified Email Auth Gate"}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
