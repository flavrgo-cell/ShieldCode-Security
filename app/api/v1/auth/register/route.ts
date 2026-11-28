import { NextRequest, NextResponse } from "next/server";
import { EMAIL_REGEX, maskEmail, maskPhone } from "@/lib/auth-jwt";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/api";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  Pragma: "no-cache",
};

function mapSupabaseRegisterError(rawMessage: string): {
  status: number;
  errorCode: string;
  messageAr: string;
  messageEn: string;
} {
  const lower = rawMessage.toLowerCase();
  if (lower.includes("already registered") || lower.includes("already exists")) {
    return {
      status: 409,
      errorCode: "EMAIL_ALREADY_REGISTERED",
      messageAr: "هذا البريد الإلكتروني مسجل بالفعل — يرجى التبديل إلى تسجيل الدخول.",
      messageEn: "This email is already registered — please switch to Sign In.",
    };
  }
  if (lower.includes("rate limit") || lower.includes("security purposes")) {
    return {
      status: 429,
      errorCode: "EMAIL_RATE_LIMIT",
      messageAr: "تم إرسال رمز التحقق مؤخراً. يرجى الانتظار دقيقة واحدة قبل طلب رمز جديد.",
      messageEn: "A verification code was recently sent. Please wait 60 seconds before retrying.",
    };
  }
  return {
    status: 400,
    errorCode: "SUPABASE_REGISTER_ERROR",
    messageAr: `تعذر إنشاء الحساب: ${rawMessage}`,
    messageEn: `Could not create account: ${rawMessage}`,
  };
}

/**
 * `POST /register` & `POST /api/v1/auth/register`
 * Real Supabase Auth Email-only registration (`phone_number` is strictly optional/nullable).
 * Dispatches a real 6-digit verification code via Supabase Auth — zero fake/sandbox OTPs.
 */
export async function POST(req: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          error_code: "SUPABASE_NOT_CONFIGURED",
          message:
            "خدمة المصادقة Supabase غير مضبوطة. يرجى التحقق من NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_ANON_KEY.",
          message_ar:
            "خدمة المصادقة Supabase غير مضبوطة في متغيرات البيئة.",
          message_en:
            "Supabase Auth is not configured in environment variables.",
        },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    const body = await req.json();
    const email = String(body?.email ?? "")
      .trim()
      .toLowerCase();
    const password = String(body?.password ?? "");
    const fullName =
      typeof body?.name === "string" && body.name.trim().length > 0
        ? body.name.trim()
        : null;
    const rawPhone =
      typeof body?.phone_number === "string" && body.phone_number.trim().length > 0
        ? body.phone_number.trim()
        : null;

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

    if (password.length < 8 || password.length > 128) {
      return NextResponse.json(
        {
          error_code: "VALIDATION_ERROR",
          message: "كلمة المرور يجب أن تحتوي على 8 أحرف على الأقل.",
          message_ar: "كلمة المرور يجب أن تحتوي على 8 أحرف على الأقل.",
          message_en: "Password must be between 8 and 128 characters.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone_number: rawPhone,
        },
      },
    });

    if (error) {
      const mapped = mapSupabaseRegisterError(error.message);
      return NextResponse.json(
        {
          error_code: mapped.errorCode,
          message: mapped.messageAr,
          message_ar: mapped.messageAr,
          message_en: mapped.messageEn,
        },
        { status: mapped.status, headers: NO_STORE_HEADERS }
      );
    }

    // Obfuscated existing account response when Confirm Email is active in Supabase
    if (
      data?.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return NextResponse.json(
        {
          error_code: "EMAIL_ALREADY_REGISTERED",
          message: "هذا البريد الإلكتروني مسجل بالفعل — يرجى التبديل إلى تسجيل الدخول.",
          message_ar: "هذا البريد الإلكتروني مسجل بالفعل — يرجى التبديل إلى تسجيل الدخول.",
          message_en: "This email is already registered — please switch to Sign In.",
        },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }

    // If auto-confirm happens to be active on the project, enforce real 6-digit Email OTP verification
    if (data?.session) {
      await supabase.auth.signOut();
      const otpRes = await supabase.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false },
      });
      if (otpRes.error) {
        const mapped = mapSupabaseRegisterError(otpRes.error.message);
        return NextResponse.json(
          {
            error_code: mapped.errorCode,
            message: mapped.messageAr,
            message_ar: mapped.messageAr,
            message_en: mapped.messageEn,
          },
          { status: mapped.status, headers: NO_STORE_HEADERS }
        );
      }
    }

    return NextResponse.json(
      {
        status: "EMAIL_OTP_SENT",
        user_id: data.user?.id ?? null,
        email,
        email_masked: maskEmail(email),
        phone_masked: maskPhone(rawPhone),
        email_verified: false,
        phone_verified: false,
      },
      { status: 202, headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      {
        error_code: "INTERNAL_ERROR",
        message: "تعذر إنشاء الحساب حالياً.",
        message_ar: "تعذر إنشاء الحساب حالياً.",
        message_en: "Unable to create account right now.",
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
