import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getEmailGatewayStatus, sendStampedEmail } from "@/lib/stamped-email";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

/**
 * `GET /api/v1/email/test` — Returns masked Email gateway readiness (Gmail SMTP / Custom SMTP / Resend).
 */
export async function GET() {
  return NextResponse.json(getEmailGatewayStatus(), {
    status: 200,
    headers: NO_STORE_HEADERS,
  });
}

/**
 * `POST /api/v1/email/test` — Dispatches a real anti-phishing stamped HTML email over the internet.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const to = String(body?.email ?? "").trim();
    const rawPhrase = String(body?.secretPhrase ?? "Bachir34").trim() || "Bachir34";
    const locale = body?.locale === "en" ? "en" : "ar";

    const gateway = getEmailGatewayStatus();
    if (!gateway.configured) {
      return NextResponse.json(
        {
          ok: false,
          provider: gateway.provider,
          messageId: null,
          previewUrl: null,
          to,
          errorCode: "EMAIL_NOT_CONFIGURED",
          messageAr:
            "لم يتم ربط Resend أو Gmail بعد. أكمل الخطوة 1 أولاً لتفعيل إرسال الإيميل الحقيقي.",
          messageEn:
            "Neither Resend nor Gmail is connected yet. Complete Step 1 first to enable real email delivery.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const safePhrase = rawPhrase.slice(0, 24);
    const otp = crypto.randomInt(100000, 999999).toString();

    const result = await sendStampedEmail({
      to,
      antiPhishingCode: safePhrase,
      locale,
      subject:
        locale === "en"
          ? "ShieldCode DZ: Verified Anti-Phishing Email Test"
          : "إشعار أمان حقيقي مختوم من ShieldCode DZ",
      heading:
        locale === "en"
          ? "Live Anti-Phishing Email Verification"
          : "اختبار البريد الإلكتروني الرسمي المختوم بكود التصيد",
      bodyLines:
        locale === "en"
          ? [
              "Your ShieldCode DZ email channel is live and stamping every official alert with your personal anti-phishing code above.",
              `Sample verification OTP: ${otp}`,
              "If any future email claims to be from your bank, Algérie Poste, or a store without showing your secret stamp above, close it immediately.",
            ]
          : [
              "تم تفعيل قناة البريد الإلكتروني الحقيقي في منصتك بنجاح، وكل إشعار رسمي سيحمل ختم الأمان الشخصي الظاهر في الأعلى.",
              `رمز التحقق التجريبي لهذه العملية: ${otp}`,
              "أي رسالة بريد مستقبلية تنتحل صفة البنك أو بريد الجزائر أو المتجر ولا تعرض ختمك السري أعلاه هي رسالة تصيد احتيالي.",
            ],
    });

    return NextResponse.json(result, {
      status: result.ok ? 200 : result.errorCode === "EMAIL_NOT_CONFIGURED" ? 400 : 502,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        provider: "sandbox",
        messageId: null,
        to: "",
        errorCode: "INVALID_REQUEST",
        messageAr: "طلب غير صالح لإرسال البريد التجريبي.",
        messageEn: "Invalid email test request.",
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
}
