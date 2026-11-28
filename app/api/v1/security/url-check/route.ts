import { NextRequest, NextResponse } from "next/server";
import {
  checkUrlPhishingSafety,
  getGoogleSafeBrowsingStatus,
} from "@/lib/google-safe-browsing";
import { resolveSecuritySubject } from "@/lib/totp";
import { getServerSupabase } from "@/lib/supabase/api";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  return NextResponse.json(getGoogleSafeBrowsingStatus(), {
    status: 200,
    headers: NO_STORE_HEADERS,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { url?: string };
    const url = String(body.url || "").trim();

    if (!url) {
      return NextResponse.json(
        {
          ok: false,
          messageAr: "يرجى إدخال رابط لفحصه ضد التصيد الاحتيالي.",
          messageEn: "Please enter a URL to scan for phishing threats.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const result = await checkUrlPhishingSafety(url);

    // Optional audit log in Supabase if authenticated UUID user exists (non-fatal)
    const { subjectKey } = resolveSecuritySubject(req);
    if (result.ok && UUID_REGEX.test(subjectKey)) {
      const supabase = getServerSupabase();
      if (supabase) {
        try {
          await supabase.from("security_url_checks").insert({
            user_id: subjectKey,
            url_sha256: result.urlSha256,
            hostname: result.hostname,
            verdict: result.verdict,
            provider: result.provider,
            signals: result.signalsEn,
          });
        } catch {
          // Non-fatal when migration 004 has not been executed yet
        }
      }
    }

    return NextResponse.json(result, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        messageAr: "تعذر فحص الرابط حالياً.",
        messageEn: "Unable to scan URL right now.",
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
