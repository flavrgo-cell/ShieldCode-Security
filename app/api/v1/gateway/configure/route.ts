import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { getEmailGatewayStatus } from "@/lib/stamped-email";
import { getGoogleSafeBrowsingStatus } from "@/lib/google-safe-browsing";
import { getTwilioStatus } from "@/lib/twilio-sms";

const ALLOWED_KEYS = [
  "GMAIL_USER",
  "GMAIL_APP_PASSWORD",
  "RESEND_API_KEY",
  "GOOGLE_SAFE_BROWSING_API_KEY",
  "TWILIO_ACCOUNT_SID",
  "TWILIO_AUTH_TOKEN",
  "TWILIO_FROM_NUMBER",
  "TWILIO_MESSAGING_SERVICE_SID",
] as const;

type AllowedEnvKey = (typeof ALLOWED_KEYS)[number];

function upsertEnvContent(existing: string, updates: Partial<Record<AllowedEnvKey, string>>): string {
  const lines = existing.split(/\r?\n/);
  const seen = new Set<string>();

  const updatedLines = lines.map((line) => {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!match) return line;
    const key = match[1] as AllowedEnvKey;
    if (key in updates && updates[key] !== undefined) {
      seen.add(key);
      return `${key}=${updates[key]}`;
    }
    return line;
  });

  for (const [k, v] of Object.entries(updates)) {
    if (v !== undefined && !seen.has(k)) {
      updatedLines.push(`${k}=${v}`);
    }
  }

  return updatedLines.join("\n");
}

/**
 * `POST /api/v1/gateway/configure` (Local Development Only)
 * Lets the developer paste Gmail App Password / Resend / Twilio keys right inside `/vault` UI,
 * activating them immediately in `process.env` memory AND saving them to `.env.local` without manual file edits!
 */
export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      {
        ok: false,
        messageAr: "تعديل متغيرات البيئة من المتصفح متاح في وضع التطوير المحلي فقط.",
        messageEn: "Browser env configuration is restricted to local development mode.",
      },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const updates: Partial<Record<AllowedEnvKey, string>> = {};

    for (const key of ALLOWED_KEYS) {
      const rawVal = body[key];
      if (typeof rawVal === "string") {
        const cleaned = rawVal.trim().replace(/[\r\n]/g, "");
        if (cleaned.length > 0) {
          updates[key] = cleaned;
          process.env[key] = cleaned;
        }
      }
    }

    const envLocalPath = path.join(process.cwd(), ".env.local");
    let existing = "";
    try {
      existing = await fs.readFile(envLocalPath, "utf8");
    } catch {
      existing = "";
    }

    const nextContent = upsertEnvContent(existing, updates);
    await fs.writeFile(envLocalPath, nextContent, "utf8");

    return NextResponse.json({
      ok: true,
      emailStatus: getEmailGatewayStatus(),
      smsStatus: getTwilioStatus(),
      safeBrowsingStatus: getGoogleSafeBrowsingStatus(),
      messageAr: "تم حفظ المفاتيح في .env.local وتفعيل الإرسال المباشر فوراً دون إعادة تشغيل الخادم!",
      messageEn: "Credentials saved to .env.local and activated immediately in memory!",
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        messageAr: "تعذر حفظ الإعدادات في ملف .env.local.",
        messageEn: "Failed to persist credentials to .env.local.",
      },
      { status: 500 }
    );
  }
}
