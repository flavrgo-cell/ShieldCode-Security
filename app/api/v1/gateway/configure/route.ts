import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import nodemailer from "nodemailer";
import { getEmailGatewayStatus } from "@/lib/stamped-email";
import { getGoogleSafeBrowsingStatus } from "@/lib/google-safe-browsing";
import { getTwilioStatus } from "@/lib/twilio-sms";

const ALLOWED_KEYS = [
  "EMAIL_PROVIDER",
  "GMAIL_USER",
  "GMAIL_APP_PASSWORD",
  "RESEND_API_KEY",
  "RESEND_FROM_EMAIL",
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
        }
      }
    }

    // Validate Resend API key cleanly before saving
    if (updates.RESEND_API_KEY) {
      const key = updates.RESEND_API_KEY.trim();
      if (!/^re_[A-Za-z0-9_]{16,120}$/.test(key)) {
        return NextResponse.json(
          {
            ok: false,
            emailStatus: getEmailGatewayStatus(),
            messageAr:
              "مفتاح Resend API غير صالح — يجب أن يبدأ بـ re_ (انسخه كاملاً من resend.com/api-keys).",
            messageEn:
              "Invalid Resend API key — it must start with re_ (copy it from resend.com/api-keys).",
          },
          { status: 400 }
        );
      }

      try {
        const probe = await fetch("https://api.resend.com/domains", {
          headers: { Authorization: `Bearer ${key}` },
        });
        if (probe.status === 401) {
          const errData = (await probe.json().catch(() => ({}))) as { name?: string };
          if (errData.name !== "restricted_api_key") {
            return NextResponse.json(
              {
                ok: false,
                emailStatus: getEmailGatewayStatus(),
                messageAr:
                  "رفضت منصة Resend هذا المفتاح (غير صحيح أو ملغى). أنشئ مفتاحاً جديداً من resend.com/api-keys.",
                messageEn:
                  "Resend rejected this API key (invalid or revoked). Create a new key at resend.com/api-keys.",
              },
              { status: 400 }
            );
          }
        }
      } catch {
        // Network timeout shouldn't block local save if format is valid
      }

      updates.RESEND_API_KEY = key;
      updates.EMAIL_PROVIDER = "resend";
    }

    // Validate & live-verify Gmail App Password BEFORE saving so broken credentials never get stored
    if (updates.GMAIL_USER || updates.GMAIL_APP_PASSWORD) {
      const user = (updates.GMAIL_USER || process.env.GMAIL_USER || "").trim();
      const rawPass = (updates.GMAIL_APP_PASSWORD || process.env.GMAIL_APP_PASSWORD || "").trim();
      const cleanPass = rawPass.replace(/\s+/g, "");

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user)) {
        return NextResponse.json(
          {
            ok: false,
            emailStatus: getEmailGatewayStatus(),
            messageAr: "يرجى إدخال عنوان بريد Gmail صحيح.",
            messageEn: "Please enter a valid Gmail address.",
          },
          { status: 400 }
        );
      }

      if (!/^[a-zA-Z]{16}$/.test(cleanPass)) {
        return NextResponse.json(
          {
            ok: false,
            emailStatus: getEmailGatewayStatus(),
            messageAr: `كلمة مرور التطبيقات في Google يجب أن تتكون من 16 حرفاً إنجليزياً فقط (أدخلت حالياً ${cleanPass.length} حرفاً). استخرجها من myaccount.google.com/apppasswords (وليست مفتاح Google Authenticator ولا كلمة مرور Gmail العادية).`,
            messageEn: `Google App Password must be exactly 16 English letters (you entered ${cleanPass.length} characters). Generate one at myaccount.google.com/apppasswords.`,
          },
          { status: 400 }
        );
      }

      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: { user, pass: cleanPass },
        });
        await transporter.verify();
      } catch {
        return NextResponse.json(
          {
            ok: false,
            emailStatus: getEmailGatewayStatus(),
            messageAr:
              "رفض خادم Gmail هذه البيانات (535). تأكد أن البريد مطابق للحساب الذي أنشأت منه كلمة مرور التطبيقات (16 حرفاً) وأن التحقق بخطوتين مفعّل.",
            messageEn:
              "Gmail rejected these credentials (535). Make sure the 16-letter App Password belongs to this exact Gmail account.",
          },
          { status: 400 }
        );
      }

      updates.GMAIL_USER = user;
      updates.GMAIL_APP_PASSWORD = cleanPass;
      updates.EMAIL_PROVIDER = "gmail";
    }

    for (const [key, val] of Object.entries(updates)) {
      if (val !== undefined) process.env[key] = val;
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
