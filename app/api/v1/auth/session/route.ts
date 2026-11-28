import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  maskEmail,
  maskPhone,
  verifyHs256Jwt,
} from "@/lib/auth-jwt";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/api";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  Pragma: "no-cache",
};

/**
 * `GET /api/v1/auth/session`
 * Resolves the active session from Supabase Auth SSR cookies (primary) or the
 * `HttpOnly` ShieldCode JWT cookie (`phone_masked` is nullable).
 */
export async function GET(req: NextRequest) {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        const emailAddr = user.email || "";
        return NextResponse.json(
          {
            authenticated: true,
            access_token: session?.access_token || "supabase-ssr-session",
            user: {
              user_id: user.id,
              email_masked: emailAddr ? maskEmail(emailAddr) : "***",
              phone_masked: maskPhone(user.phone || null),
              email_verified: true,
              phone_verified: Boolean(user.phone_confirmed_at),
            },
          },
          { status: 200, headers: NO_STORE_HEADERS }
        );
      }
    } catch {
      // Fall back to verified JWT cookie check below
    }
  }

  const cookieToken = req.cookies.get(AUTH_COOKIE_NAME)?.value;
  const authHeader = req.headers.get("authorization") || "";
  const bearerToken = authHeader.replace(/^Bearer\s+/i, "").trim();
  const token = cookieToken || bearerToken || "";

  if (!token) {
    return NextResponse.json(
      { authenticated: false },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const claims = verifyHs256Jwt(token);
  if (!claims) {
    return NextResponse.json(
      { authenticated: false },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      access_token: token,
      user: {
        user_id: claims.sub,
        email_masked: claims.email_masked,
        phone_masked: claims.phone_masked,
        email_verified: claims.email_verified,
        phone_verified: claims.phone_verified,
      },
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}

/**
 * `DELETE /api/v1/auth/session`
 * Signs out of Supabase Auth SSR and clears the `HttpOnly` JWT session cookie.
 */
export async function DELETE() {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore signout network error while clearing cookie
    }
  }

  const response = NextResponse.json(
    { authenticated: false },
    { status: 200, headers: NO_STORE_HEADERS }
  );

  response.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}
