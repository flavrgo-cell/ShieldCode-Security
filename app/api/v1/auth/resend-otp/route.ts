import { NextRequest, NextResponse } from "next/server";
import { EMAIL_REGEX, maskEmail } from "@/lib/auth-jwt";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/api";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  Pragma: "no-cache",
};

/**
 * `POST /api/v1/auth/resend-otp`
 * Sends or resends a real 6-digit Email OTP via Supabase Auth.
 */
export async function POST(req: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          error_code: "SUPABASE_NOT_CONFIGURED",
          message: "خدمة المصادقة Supabase غير مضبوطة.",
          message_ar: "خدمة المصادقة Supabase غير مضبوطة.",
          message_en: "Supabase Auth is not configured.",
        },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    const body = await req.json();
    const email = String(body?.email ?? "")
      .trim()
      .toLowerCase();
    const mode = body?.mode === "login_otp" ? "login_otp" : "signup";

    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        {
          error_code: "VALIDATION_ERROR",
          message: "يرجى إدخال عنوان بريد إلكتروني صحيح.",
          message_ar: "يرجى إدخال عنوان بريد إلكتروني صحيح.",
          message_en: "Please enter a valid email address.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const supabase = await createClient();

    if (mode === "login_otp") {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false },
      });

      if (error) {
        const lower = error.message.toLowerCase();
        const isNotFound = lower.includes("signups not allowed") || lower.includes("user not found");
        const isRateLimit = lower.includes("rate limit") || lower.includes("security purposes");
        return NextResponse.json(
          {
            error_code: isRateLimit ? "EMAIL_RATE_LIMIT" : "OTP_SEND_FAILED",
            message: isNotFound
              ? "لا يوجد حساب مسجل بهذا البريد الإلكتروني — يرجى إنشاء حساب أولاً."
              : isRateLimit
              ? "يرجى الانتظار 60 ثانية قبل طلب رمز جديد."
              : error.message,
            message_ar: isNotFound
              ? "لا يوجد حساب مسجل بهذا البريد الإلكتروني — يرجى إنشاء حساب أولاً."
              : isRateLimit
              ? "يرجى الانتظار 60 ثانية قبل طلب رمز جديد."
              : `تعذر إرسال الرمز: ${error.message}`,
            message_en: isNotFound
              ? "No account found for this email — please create an account first."
              : isRateLimit
              ? "Please wait 60 seconds before requesting another code."
              : error.message,
          },
          { status: isRateLimit ? 429 : 400, headers: NO_STORE_HEADERS }
        );
      }

      return NextResponse.json(
        {
          status: "EMAIL_OTP_SENT",
          email,
          email_masked: maskEmail(email),
          message_ar: "تم إرسال رمز الدخول المكون من 6 أرقام إلى بريدك الإلكتروني.",
          message_en: "A 6-digit login code has been sent to your email.",
        },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    // Resend signup verification OTP, falling back to signInWithOtp if already confirmed
    const resendRes = await supabase.auth.resend({
      type: "signup",
      email,
    });

    if (resendRes.error) {
      const otpFallback = await supabase.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false },
      });
      if (otpFallback.error) {
        const isRateLimit =
          otpFallback.error.message.toLowerCase().includes("rate limit") ||
          otpFallback.error.message.toLowerCase().includes("security purposes");
        return NextResponse.json(
          {
            error_code: isRateLimit ? "EMAIL_RATE_LIMIT" : "OTP_RESEND_FAILED",
            message: isRateLimit
              ? "يرجى الانتظار 60 ثانية قبل إعادة إرسال الرمز."
              : otpFallback.error.message,
            message_ar: isRateLimit
              ? "يرجى الانتظار 60 ثانية قبل إعادة إرسال الرمز."
              : `تعذر إعادة إرسال الرمز: ${otpFallback.error.message}`,
            message_en: isRateLimit
              ? "Please wait 60 seconds before requesting another code."
              : otpFallback.error.message,
          },
          { status: isRateLimit ? 429 : 400, headers: NO_STORE_HEADERS }
        );
      }
    }

    return NextResponse.json(
      {
        status: "EMAIL_OTP_SENT",
        email,
        email_masked: maskEmail(email),
        message_ar: "تمت إعادة إرسال رمز التحقق (6 أرقام) إلى بريدك الإلكتروني.",
        message_en: "A fresh 6-digit verification code has been sent to your email.",
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      {
        error_code: "INTERNAL_ERROR",
        message: "تعذر إرسال رمز التحقق حالياً.",
        message_ar: "تعذر إرسال رمز التحقق حالياً.",
        message_en: "Unable to send verification code right now.",
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
