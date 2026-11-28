import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  JWT_TTL_SECS,
  signVerifiedSessionJwt,
} from "@/lib/auth-jwt";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/api";

function sanitizeRedirectPath(raw: string | null): string {
  if (!raw) return "/";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/";
  }
  return trimmed;
}

/**
 * Official Supabase Auth PKCE OAuth Callback (`GET /auth/callback`).
 * Exchanges Google OAuth `code` for an encrypted Supabase session cookie.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextPath = sanitizeRedirectPath(searchParams.get("next"));

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/login?error=supabase_not_configured`);
  }

  if (code) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error && data.user) {
        const response = NextResponse.redirect(`${origin}${nextPath}`);
        if (data.user.email) {
          const shieldJwt = signVerifiedSessionJwt({
            userId: data.user.id,
            email: data.user.email,
            phoneNumber: data.user.phone || null,
            phoneVerified: Boolean(data.user.phone_confirmed_at),
          });
          response.cookies.set(AUTH_COOKIE_NAME, shieldJwt, {
            httpOnly: true,
            sameSite: "strict",
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: JWT_TTL_SECS,
          });
        }
        return response;
      }
    } catch {
      // Fall through to error redirect below
    }
  }

  return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
}
