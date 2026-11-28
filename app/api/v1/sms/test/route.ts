import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getTwilioStatus, sendTwilioSms } from "@/lib/twilio-sms";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

/**
 * `GET /api/v1/sms/test` — Returns masked Twilio connection readiness without exposing secrets.
 */
export async function GET() {
  const status = getTwilioStatus();
  return NextResponse.json(status, { status: 200, headers: NO_STORE_HEADERS });
}

/**
 * `POST /api/v1/sms/test` — Sends a real stamped anti-phishing SMS to the user's phone via Twilio.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawPhone = String(body?.phone ?? "").trim();
    const rawPhrase = String(body?.secretPhrase ?? "Bachir34").trim() || "Bachir34";
    const locale = body?.locale === "en" ? "en" : "ar";

    const safePhrase = rawPhrase.slice(0, 24);
    const otp = crypto.randomInt(100000, 999999).toString();

    const smsText =
      locale === "en"
        ? `[${safePhrase}] ShieldCode DZ: Live Twilio SMS verified! Test OTP: ${otp}. Always check your secret stamp.`
        : `[${safePhrase}] ShieldCode DZ: تم ربط Twilio بنجاح! رمز الاختبار: ${otp}. تأكد دائماً من وجود ختمك السري.`;

    const result = await sendTwilioSms({
      to: rawPhone,
      body: smsText,
    });

    return NextResponse.json(result, {
      status: result.ok ? 200 : result.errorCode === "TWILIO_NOT_CONFIGURED" ? 400 : 502,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        provider: "twilio",
        sid: null,
        status: "error",
        toE164: "",
        operator: null,
        errorCode: "INVALID_REQUEST",
        messageAr: "طلب غير صالح لإرسال الرسالة التجريبية.",
        messageEn: "Invalid SMS test request payload.",
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
}
