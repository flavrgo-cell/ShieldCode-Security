import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  EMAIL_REGEX,
  JWT_TTL_SECS,
  maskEmail,
  maskPhone,
  signVerifiedSessionJwt,
} from "@/lib/auth-jwt";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/api";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  Pragma: "no-cache",
};

/**
 * `POST /login` & `POST /api/v1/auth/login`
 * Authenticates existing Email + Password users directly against Supabase Auth.
 * If the email has not yet been confirmed, dispatches a fresh 6-digit Email OTP.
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
    const password = String(body?.password ?? "");

    if (!EMAIL_REGEX.test(email) || password.length < 8) {
      return NextResponse.json(
        {
          error_code: "VALIDATION_ERROR",
          message: "يرجى إدخال بريد إلكتروني صحيح وكلمة مرور لا تقل عن 8 أحرف.",
          message_ar: "يرجى إدخال بريد إلكتروني صحيح وكلمة مرور لا تقل عن 8 أحرف.",
          message_en: "Please enter a valid email and a password of at least 8 characters.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes("email not confirmed")) {
        await supabase.auth.resend({ type: "signup", email });
        return NextResponse.json(
          {
            status: "EMAIL_OTP_REQUIRED",
            email,
            email_masked: maskEmail(email),
            phone_masked: null,
            message_ar: "لم يتم تأكيد البريد الإلكتروني بعد — أرسلنا رمز تحقق جديداً من 6 أرقام إلى بريدك.",
            message_en: "Email not confirmed yet — a fresh 6-digit verification code was sent to your inbox.",
          },
          { status: 202, headers: NO_STORE_HEADERS }
        );
      }

      return NextResponse.json(
        {
          error_code: "INVALID_CREDENTIALS",
          message: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
          message_ar: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
          message_en: "Invalid email address or password.",
        },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    if (!data.session || !data.user) {
      return NextResponse.json(
        {
          error_code: "AUTH_FAILED",
          message: "تعذر فتح الجلسة الآمنة.",
          message_ar: "تعذر فتح الجلسة الآمنة.",
          message_en: "Could not establish authenticated session.",
        },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const userEmail = data.user.email || email;
    const userPhone = data.user.phone || null;
    const shieldJwt = signVerifiedSessionJwt({
      userId: data.user.id,
      email: userEmail,
      phoneNumber: userPhone,
      phoneVerified: Boolean(data.user.phone_confirmed_at),
    });

    const response = NextResponse.json(
      {
        status: "AUTHENTICATED",
        authenticated: true,
        user_id: data.user.id,
        access_token: data.session.access_token,
        token_type: "Bearer",
        expires_in_secs: data.session.expires_in ?? JWT_TTL_SECS,
        email_masked: maskEmail(userEmail),
        phone_masked: maskPhone(userPhone),
        email_verified: true,
        phone_verified: Boolean(data.user.phone_confirmed_at),
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );

    response.cookies.set(AUTH_COOKIE_NAME, shieldJwt, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: JWT_TTL_SECS,
    });

    return response;
  } catch {
    return NextResponse.json(
      {
        error_code: "INTERNAL_ERROR",
        message: "تعذر تسجيل الدخول حالياً.",
        message_ar: "تعذر تسجيل الدخول حالياً.",
        message_en: "Unable to sign in right now.",
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
