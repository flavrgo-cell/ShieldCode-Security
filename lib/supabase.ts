import { createBrowserClient } from "@supabase/ssr";
import type { Session, SupabaseClient, User } from "@supabase/supabase-js";
import { normalizeAndValidateDzPhone, toAsciiDigits } from "@/lib/edahabia";

const PLACEHOLDER_URL = "https://placeholder.supabase.co";
const PLACEHOLDER_KEY = "placeholder-anon-key";

/** Strips `/rest/v1` or trailing slashes if a user pastes a REST endpoint URL instead of project root. */
export function normalizeSupabaseUrl(raw: string | undefined): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  return trimmed.replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
}

const RAW_SUPABASE_URL = normalizeSupabaseUrl(
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL
);

const RAW_SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
  process.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  "";

export function isSupabaseClientConfigured(): boolean {
  if (!RAW_SUPABASE_URL || !RAW_SUPABASE_ANON_KEY) return false;
  if (
    RAW_SUPABASE_URL.includes("placeholder.supabase.co") ||
    RAW_SUPABASE_URL.includes("your-project-id") ||
    RAW_SUPABASE_ANON_KEY.includes("your-supabase-anon-key") ||
    RAW_SUPABASE_ANON_KEY === PLACEHOLDER_KEY
  ) {
    return false;
  }
  return (
    RAW_SUPABASE_URL.startsWith("https://") ||
    RAW_SUPABASE_URL.startsWith("http://")
  );
}

/** Creates a browser/SSR-cookie-aware Supabase client instance. */
export function createClient(): SupabaseClient {
  const url = RAW_SUPABASE_URL || PLACEHOLDER_URL;
  const anonKey = RAW_SUPABASE_ANON_KEY || PLACEHOLDER_KEY;
  return createBrowserClient(url, anonKey);
}

/** Shared central Supabase client for React components and Phone OTP authentication. */
export const supabase: SupabaseClient = createClient();

export interface FormattedPhoneResult {
  valid: boolean;
  e164: string;
  isAlgerian: boolean;
  operator: "Ooredoo Algeria" | "ATM Mobilis" | "Djezzy" | null;
  errorAr?: string;
  errorEn?: string;
}

export interface SendPhoneOtpResult {
  ok: boolean;
  phoneE164: string;
  operator: "Ooredoo Algeria" | "ATM Mobilis" | "Djezzy" | null;
  error: string | null;
  messageAr: string;
  messageEn: string;
}

export interface VerifyPhoneOtpResult {
  ok: boolean;
  session: Session | null;
  user: User | null;
  accessToken: string | null;
  phoneE164: string;
  error: string | null;
  messageAr: string;
  messageEn: string;
}

export interface UserProfileRecord {
  id: string;
  phone_number: string | null;
  full_name: string | null;
  is_phone_verified: boolean;
  verification_status: string;
  anti_phishing_code: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Normalizes phone numbers to strict E.164 format (`+213XXXXXXXXX` or international `+[code][number]`).
 * Supports local Algerian prefixes (`05`, `06`, `07`, `00213`, `213`) and Arabic-Indic numerals (`٠-٩`, `۰-۹`).
 */
export function formatAlgerianPhoneE164(rawPhone: string): FormattedPhoneResult {
  const dzResult = normalizeAndValidateDzPhone(rawPhone);
  if (dzResult.valid) {
    return {
      valid: true,
      e164: dzResult.normalized,
      isAlgerian: true,
      operator: dzResult.operator,
    };
  }

  let normalized = toAsciiDigits(String(rawPhone || ""))
    .trim()
    .replace(/[\s\-().]/g, "");

  if (normalized.startsWith("00")) {
    normalized = `+${normalized.slice(2)}`;
  }

  if (/^\+[1-9][0-9]{7,14}$/.test(normalized)) {
    return {
      valid: true,
      e164: normalized,
      isAlgerian: normalized.startsWith("+213"),
      operator: null,
    };
  }

  return {
    valid: false,
    e164: "",
    isAlgerian: false,
    operator: null,
    errorAr:
      dzResult.errorAr ||
      "يرجى إدخال رقم هاتف دولي صحيح بصيغة E.164 (مثال للجزائر: +213550123456 أو 0550123456).",
    errorEn:
      dzResult.errorEn ||
      "Enter a valid international phone number in E.164 format (e.g. +213550123456).",
  };
}

function mapSupabasePhoneAuthError(
  rawMsg: string | undefined,
  fallbackAr: string,
  fallbackEn: string
): { error: string; messageAr: string; messageEn: string } {
  const msg = rawMsg?.trim() || "UNKNOWN_ERROR";
  const lower = msg.toLowerCase();

  if (lower.includes("rate limit") || lower.includes("over_sms") || lower.includes("429")) {
    return {
      error: "RATE_LIMITED",
      messageAr: "تم تجاوز حد إرسال رسائل التحقق مؤقتاً. يرجى الانتظار 60 ثانية ثم إعادة المحاولة.",
      messageEn: "SMS rate limit reached. Please wait 60 seconds before trying again.",
    };
  }
  if (lower.includes("expired") || lower.includes("invalid") || lower.includes("token")) {
    return {
      error: "INVALID_OR_EXPIRED_OTP",
      messageAr: "رمز التحقق غير صحيح أو انتهت صلاحيته. اطلب رمزاً جديداً وتحقق من الأرقام الستة.",
      messageEn: "OTP code is invalid or expired. Please request a fresh code.",
    };
  }
  if (lower.includes("phone") && lower.includes("provider")) {
    return {
      error: "SMS_PROVIDER_UNCONFIGURED",
      messageAr: "مزود إرسال رسائل SMS غير مفعّل في لوحة تحكم Supabase -> Authentication -> Providers -> Phone.",
      messageEn: "Phone SMS provider is not enabled in Supabase Authentication settings.",
    };
  }

  return {
    error: msg,
    messageAr: `${fallbackAr} (${msg})`,
    messageEn: `${fallbackEn} (${msg})`,
  };
}

const OTP_COOLDOWN_MS = 60_000;
const OTP_LAST_SENT_BY_PHONE = new Map<string, number>();

/** Returns remaining seconds before another OTP may be dispatched to this E.164 number. */
export function getOtpCooldownRemainingSecs(phoneE164: string): number {
  const last = OTP_LAST_SENT_BY_PHONE.get(phoneE164);
  if (!last) return 0;
  const remainingMs = OTP_COOLDOWN_MS - (Date.now() - last);
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
}

/**
 * Dispatches a 6-digit SMS/WhatsApp OTP using `supabase.auth.signInWithOtp` after
 * formatting the number to E.164 (`+213...`), enforcing Algerian prefix validation,
 * client-side 60s anti-drain cooldown, optional Turnstile CAPTCHA token, and Law 18-07
 * Hybrid data minimization (omits PII metadata from Supabase Cloud by default).
 */
export async function sendPhoneOtp(
  rawPhone: string,
  options?: {
    fullName?: string;
    channel?: "sms" | "whatsapp";
    captchaToken?: string;
    strictAlgerianOnly?: boolean;
    includeCloudMetadata?: boolean;
  }
): Promise<SendPhoneOtpResult> {
  const formatted = formatAlgerianPhoneE164(rawPhone);
  const strictDz = options?.strictAlgerianOnly ?? true;
  if (!formatted.valid || (strictDz && !formatted.isAlgerian)) {
    return {
      ok: false,
      phoneE164: "",
      operator: null,
      error: "INVALID_PHONE_FORMAT",
      messageAr:
        formatted.errorAr ||
        "يرجى إدخال رقم هاتف جزائري صحيح يبدأ بـ 05 (أوريدو) أو 06 (موبيليس) أو 07 (جيزي).",
      messageEn:
        formatted.errorEn ||
        "Enter a valid Algerian mobile number (+213 5/6/7 followed by 8 digits).",
    };
  }

  const cooldownSecs = getOtpCooldownRemainingSecs(formatted.e164);
  if (cooldownSecs > 0) {
    return {
      ok: false,
      phoneE164: formatted.e164,
      operator: formatted.operator,
      error: "COOLDOWN_ACTIVE",
      messageAr: `يرجى الانتظار ${cooldownSecs} ثانية قبل إعادة طلب رمز تحقق جديد.`,
      messageEn: `Please wait ${cooldownSecs}s before requesting another verification code.`,
    };
  }

  if (!isSupabaseClientConfigured()) {
    return {
      ok: false,
      phoneE164: formatted.e164,
      operator: formatted.operator,
      error: "SUPABASE_NOT_CONFIGURED",
      messageAr:
        "يرجى إضافة NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_ANON_KEY الحقيقيين في ملف .env.local قبل إرسال OTP.",
      messageEn:
        "Please configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local before sending OTP.",
    };
  }

  try {
    const cleanName = options?.includeCloudMetadata ? options?.fullName?.trim() : undefined;
    const { error } = await supabase.auth.signInWithOtp({
      phone: formatted.e164,
      options: {
        channel: options?.channel ?? "sms",
        ...(options?.captchaToken ? { captchaToken: options.captchaToken } : {}),
        ...(cleanName ? { data: { full_name: cleanName } } : {}),
      },
    });

    if (error) {
      const mapped = mapSupabasePhoneAuthError(
        error.message,
        "تعذر إرسال رمز التحقق عبر الهاتف",
        "Failed to dispatch phone OTP"
      );
      return {
        ok: false,
        phoneE164: formatted.e164,
        operator: formatted.operator,
        ...mapped,
      };
    }

    OTP_LAST_SENT_BY_PHONE.set(formatted.e164, Date.now());

    return {
      ok: true,
      phoneE164: formatted.e164,
      operator: formatted.operator,
      error: null,
      messageAr: `تم إرسال رمز التحقق المكوّن من 6 أرقام إلى ${formatted.e164}.`,
      messageEn: `Sent a 6-digit verification code to ${formatted.e164}.`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network request failed";
    return {
      ok: false,
      phoneE164: formatted.e164,
      operator: formatted.operator,
      error: msg,
      messageAr: "تعذر الاتصال بخدمة المصادقة في Supabase. تحقق من الاتصال أو المفاتيح.",
      messageEn: "Unable to reach Supabase Auth service. Check your network and keys.",
    };
  }
}

/**
 * Verifies a 6-digit SMS OTP via `supabase.auth.verifyOtp` and returns the Supabase session & JWT.
 */
export async function verifyPhoneOtp(
  rawPhone: string,
  otpCode: string
): Promise<VerifyPhoneOtpResult> {
  const formatted = formatAlgerianPhoneE164(rawPhone);
  if (!formatted.valid) {
    return {
      ok: false,
      session: null,
      user: null,
      accessToken: null,
      phoneE164: "",
      error: "INVALID_PHONE_FORMAT",
      messageAr: formatted.errorAr!,
      messageEn: formatted.errorEn!,
    };
  }

  const cleanOtp = toAsciiDigits(String(otpCode || "")).replace(/\D/g, "");
  if (!/^[0-9]{6}$/.test(cleanOtp)) {
    return {
      ok: false,
      session: null,
      user: null,
      accessToken: null,
      phoneE164: formatted.e164,
      error: "INVALID_OTP_FORMAT",
      messageAr: "يجب أن يتكون رمز التحقق SMS من 6 أرقام بالضبط.",
      messageEn: "Verification code must be exactly 6 numeric digits.",
    };
  }

  if (!isSupabaseClientConfigured()) {
    return {
      ok: false,
      session: null,
      user: null,
      accessToken: null,
      phoneE164: formatted.e164,
      error: "SUPABASE_NOT_CONFIGURED",
      messageAr:
        "يرجى إضافة NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_ANON_KEY في .env.local لإتمام التحقق.",
      messageEn:
        "Please configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.",
    };
  }

  try {
    const { data, error } = await supabase.auth.verifyOtp({
      phone: formatted.e164,
      token: cleanOtp,
      type: "sms",
    });

    if (error || !data.session) {
      const mapped = mapSupabasePhoneAuthError(
        error?.message || "Verification session was not returned",
        "فشل التحقق من رمز SMS",
        "Phone OTP verification failed"
      );
      return {
        ok: false,
        session: null,
        user: data?.user ?? null,
        accessToken: null,
        phoneE164: formatted.e164,
        ...mapped,
      };
    }

    return {
      ok: true,
      session: data.session,
      user: data.user,
      accessToken: data.session.access_token,
      phoneE164: formatted.e164,
      error: null,
      messageAr: "تم توثيق رقم الهاتف بنجاح وتفعيل جلستك الآمنة.",
      messageEn: "Phone number verified and secure session established.",
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network request failed";
    return {
      ok: false,
      session: null,
      user: null,
      accessToken: null,
      phoneE164: formatted.e164,
      error: msg,
      messageAr: "تعذر الاتصال بخادم Supabase أثناء التحقق من الرمز.",
      messageEn: "Could not reach Supabase Auth while verifying OTP.",
    };
  }
}

/** Fetches the authenticated user's profile row from `public.profiles` (protected by RLS). */
export async function getCurrentUserProfile(): Promise<{
  profile: UserProfileRecord | null;
  error: string | null;
}> {
  if (!isSupabaseClientConfigured()) {
    return { profile: null, error: "SUPABASE_NOT_CONFIGURED" };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { profile: null, error: authError?.message || "NOT_AUTHENTICATED" };
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    return { profile: null, error: error.message };
  }

  return { profile: (data as UserProfileRecord | null) ?? null, error: null };
}

/** Signs the active user out of their Supabase Auth session. */
export async function signOutSupabase(): Promise<{ error: string | null }> {
  if (!isSupabaseClientConfigured()) {
    return { error: null };
  }
  const { error } = await supabase.auth.signOut();
  return { error: error?.message ?? null };
}

export interface GoogleOAuthResult {
  ok: boolean;
  configured: boolean;
  error: string | null;
}

/**
 * Initiates official Google OAuth sign-in through Supabase Auth PKCE flow.
 * Requires Google Provider to be enabled in Supabase Dashboard -> Authentication -> Providers.
 */
export async function signInWithGoogleOAuth(
  nextPath = "/"
): Promise<GoogleOAuthResult> {
  if (!isSupabaseClientConfigured()) {
    return {
      ok: false,
      configured: false,
      error: "SUPABASE_NOT_CONFIGURED",
    };
  }

  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const redirectTo = origin
    ? `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`
    : undefined;

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      queryParams: {
        access_type: "offline",
        prompt: "consent",
      },
    },
  });

  if (error) {
    return {
      ok: false,
      configured: true,
      error: error.message,
    };
  }

  return {
    ok: true,
    configured: true,
    error: null,
  };
}
