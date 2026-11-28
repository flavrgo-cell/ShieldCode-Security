import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  EMAIL_REGEX,
  JWT_TTL_SECS,
  OTP_SIX_DIGIT_REGEX,
  maskEmail,
  maskPhone,
  signVerifiedSessionJwt,
} from "@/lib/auth-jwt";
import { toAsciiDigits } from "@/lib/edahabia";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/api";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  Pragma: "no-cache",
};

/**
 * `POST /verify-otp` & `POST /api/v1/auth/verify-otp`
 * Verifies the real 6-digit Email OTP directly against Supabase Auth (`verifyOtp`).
 * Phone OTP is completely removed; phone remains optional/nullable.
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
    const emailOtp = toAsciiDigits(String(body?.email_otp ?? body?.token ?? ""))
      .replace(/[^0-9]/g, "")
      .trim();

    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        {
          error_code: "VALIDATION_ERROR",
          message: "يرجى إدخال عنوان بريد إلكتروني صحيح.",
          message_ar: "يرجى إدخال عنوان بريد إلكتروني صحيح.",
          message_en: "Please provide a valid email address.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (!OTP_SIX_DIGIT_REGEX.test(emailOtp)) {
      return NextResponse.json(
        {
          error_code: "INVALID_EMAIL_OTP",
          message: "يرجى إدخال رمز التحقق المكون من 6 أرقام كاملاً.",
          message_ar: "يرجى إدخال رمز التحقق المكون من 6 أرقام كاملاً.",
          message_en: "Please enter all 6 digits of the email verification code.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const supabase = await createClient();

    // Verify 6-digit Email OTP (tries unified 'email' type first, falls back to 'signup' if unconfirmed)
    let verifyRes = await supabase.auth.verifyOtp({
      email,
      token: emailOtp,
      type: "email",
    });

    if (verifyRes.error || !verifyRes.data.session) {
      const signupFallback = await supabase.auth.verifyOtp({
        email,
        token: emailOtp,
        type: "signup",
      });
      if (!signupFallback.error && signupFallback.data.session) {
        verifyRes = signupFallback;
      }
    }

    if (verifyRes.error || !verifyRes.data.session || !verifyRes.data.user) {
      return NextResponse.json(
        {
          error_code: "INVALID_OR_EXPIRED_OTP",
          message:
            "رمز التحقق غير صحيح أو منتهي الصلاحية. تأكد من إدخال أحدث رمز مكون من 6 أرقام وصلك على بريدك الإلكتروني.",
          message_ar:
            "رمز التحقق غير صحيح أو منتهي الصلاحية. تأكد من إدخال أحدث رمز مكون من 6 أرقام وصلك على بريدك الإلكتروني.",
          message_en:
            "Invalid or expired verification code. Please check your inbox for the latest 6-digit code.",
        },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const verifiedUser = verifyRes.data.user;
    const verifiedSession = verifyRes.data.session;
    const userEmail = verifiedUser.email || email;
    const userPhone = verifiedUser.phone || null;

    const shieldJwt = signVerifiedSessionJwt({
      userId: verifiedUser.id,
      email: userEmail,
      phoneNumber: userPhone,
      phoneVerified: Boolean(verifiedUser.phone_confirmed_at),
    });

    const response = NextResponse.json(
      {
        user_id: verifiedUser.id,
        access_token: verifiedSession.access_token,
        token_type: "Bearer",
        expires_in_secs: verifiedSession.expires_in ?? JWT_TTL_SECS,
        email_verified: true,
        phone_verified: Boolean(verifiedUser.phone_confirmed_at),
        email_masked: maskEmail(userEmail),
        phone_masked: maskPhone(userPhone),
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
        message: "تعذر التحقق من الرمز حالياً.",
        message_ar: "تعذر التحقق من الرمز حالياً.",
        message_en: "Unable to verify code right now.",
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
