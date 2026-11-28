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

/**
 * `POST /api/v1/auth/onboarding`
 * Real Supabase Email Auth onboarding (no fake/sandbox OTP generation; phone_number is optional/nullable).
 */
export async function POST(req: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          error_code: "SUPABASE_NOT_CONFIGURED",
          message: "Supabase Auth is not configured.",
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const action = String(body?.action || "");
    const supabase = await createClient();

    if (action === "create_account") {
      const email = String(body?.email || "")
        .trim()
        .toLowerCase();
      const password = String(body?.password || "");
      const phone =
        typeof body?.phone_number === "string" && body.phone_number.trim().length > 0
          ? body.phone_number.trim()
          : null;

      if (!EMAIL_REGEX.test(email)) {
        return NextResponse.json(
          {
            error_code: "VALIDATION_ERROR",
            message: "Please enter a valid email address.",
          },
          { status: 400 }
        );
      }

      if (password.length < 8) {
        return NextResponse.json(
          {
            error_code: "VALIDATION_ERROR",
            message: "Password must be at least 8 characters long.",
          },
          { status: 400 }
        );
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { phone_number: phone },
        },
      });

      if (error) {
        return NextResponse.json(
          { error_code: "SUPABASE_AUTH_ERROR", message: error.message },
          { status: 400 }
        );
      }

      if (data.session) {
        await supabase.auth.signOut();
        await supabase.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false },
        });
      }

      return NextResponse.json(
        {
          user_id: data.user?.id ?? null,
          email,
          email_masked: maskEmail(email),
          phone_masked: maskPhone(phone),
          otp_expires_in_secs: 600,
          cooldown_secs: 60,
        },
        { status: 201 }
      );
    }

    if (action === "verify_email_otp") {
      const email = String(body?.email || "")
        .trim()
        .toLowerCase();
      const otpCode = toAsciiDigits(String(body?.otp_code || "")).replace(/[^0-9]/g, "");

      if (!EMAIL_REGEX.test(email) || !OTP_SIX_DIGIT_REGEX.test(otpCode)) {
        return NextResponse.json(
          {
            error_code: "INVALID_2FA_OTP",
            message: "OTP must be exactly 6 numeric digits.",
          },
          { status: 400 }
        );
      }

      let verifyRes = await supabase.auth.verifyOtp({
        email,
        token: otpCode,
        type: "email",
      });

      if (verifyRes.error || !verifyRes.data.session) {
        const signupFallback = await supabase.auth.verifyOtp({
          email,
          token: otpCode,
          type: "signup",
        });
        if (!signupFallback.error && signupFallback.data.session) {
          verifyRes = signupFallback;
        }
      }

      if (verifyRes.error || !verifyRes.data.session || !verifyRes.data.user) {
        return NextResponse.json(
          {
            error_code: "INVALID_2FA_OTP",
            message: "Invalid or expired 6-digit email verification code.",
          },
          { status: 403 }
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

      const response = NextResponse.json({
        user_id: verifiedUser.id,
        email_verified: true,
        phone_verified: Boolean(verifiedUser.phone_confirmed_at),
        email_masked: maskEmail(userEmail),
        phone_masked: maskPhone(userPhone),
        access_token: verifiedSession.access_token,
        token_type: "Bearer",
        expires_in_secs: verifiedSession.expires_in ?? JWT_TTL_SECS,
        next_step: "COMPLETED",
      });

      response.cookies.set(AUTH_COOKIE_NAME, shieldJwt, {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: JWT_TTL_SECS,
      });

      return response;
    }

    if (action === "resend_otp") {
      const email = String(body?.email || "")
        .trim()
        .toLowerCase();
      if (!EMAIL_REGEX.test(email)) {
        return NextResponse.json(
          { error_code: "VALIDATION_ERROR", message: "Valid email required." },
          { status: 400 }
        );
      }

      const resendRes = await supabase.auth.resend({ type: "signup", email });
      if (resendRes.error) {
        const otpFallback = await supabase.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false },
        });
        if (otpFallback.error) {
          return NextResponse.json(
            { error_code: "OTP_RESEND_FAILED", message: otpFallback.error.message },
            { status: 429 }
          );
        }
      }

      return NextResponse.json({
        channel: "email",
        cooldown_secs: 60,
        otp_expires_in_secs: 600,
      });
    }

    return NextResponse.json(
      { error_code: "UNKNOWN_ACTION", message: "Unsupported onboarding action." },
      { status: 400 }
    );
  } catch {
    return NextResponse.json(
      { error_code: "INTERNAL_ERROR", message: "Unable to process onboarding request." },
      { status: 500 }
    );
  }
}
