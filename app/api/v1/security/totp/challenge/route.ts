import { NextRequest, NextResponse } from "next/server";
import {
  decryptTotpSecret,
  getTotpRecord,
  resolveSecuritySubject,
  saveTotpRecord,
  verifyAndConsumeRecoveryCode,
  verifyTotpCode,
} from "@/lib/totp";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

export async function POST(req: NextRequest) {
  try {
    const { subjectKey, defaultLabel } = resolveSecuritySubject(req);
    const body = (await req.json().catch(() => ({}))) as {
      code?: string;
      actionLabel?: string;
    };
    const code = String(body.code || "").trim();

    const record = await getTotpRecord(subjectKey, defaultLabel);
    if (!record.enabled || !record.encryptedSecret) {
      return NextResponse.json(
        {
          ok: false,
          verified: false,
          method: null,
          remainingRecoveryCodes: 0,
          messageAr: "حماية Google Authenticator غير مفعّلة بعد على هذا الحساب.",
          messageEn: "Google Authenticator 2FA is not enabled yet for this account.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const secret = decryptTotpSecret(record.encryptedSecret);
    const totpRes = verifyTotpCode(secret, code, {
      lastUsedStep: record.lastUsedStep,
    });

    if (totpRes.valid) {
      record.lastUsedStep = totpRes.matchedStep;
      await saveTotpRecord(record);

      return NextResponse.json(
        {
          ok: true,
          verified: true,
          method: "totp" as const,
          remainingRecoveryCodes: record.backupCodeHashes.length,
          messageAr: body.actionLabel
            ? `تم تصديق العملية (${body.actionLabel}) بنجاح عبر Google Authenticator!`
            : "تم التحقق من رمز Google Authenticator بنجاح! العملية آمنة ومعتمدة.",
          messageEn: body.actionLabel
            ? `Action (${body.actionLabel}) verified via Google Authenticator!`
            : "Google Authenticator code verified! Step-up authentication succeeded.",
        },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    if (totpRes.replayBlocked) {
      return NextResponse.json(
        {
          ok: false,
          verified: false,
          method: null,
          remainingRecoveryCodes: record.backupCodeHashes.length,
          messageAr:
            "تم استخدام هذا الرمز بالفعل لحمايتك من هجمات إعادة الإرسال — انتظر الرمز التالي خلال 30 ثانية.",
          messageEn:
            "Replay protection: this code was already used — wait for the next 30-second code.",
        },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const recoveryRes = verifyAndConsumeRecoveryCode(code, record.backupCodeHashes);
    if (recoveryRes.matched) {
      record.backupCodeHashes = recoveryRes.remainingHashes;
      await saveTotpRecord(record);

      return NextResponse.json(
        {
          ok: true,
          verified: true,
          method: "recovery_code" as const,
          remainingRecoveryCodes: recoveryRes.remainingHashes.length,
          messageAr: `تم التحقق بنجاح باستخدام رمز الاسترداد الاحتياطي (المتبقي: ${recoveryRes.remainingHashes.length}).`,
          messageEn: `Verified via one-time recovery code (${recoveryRes.remainingHashes.length} remaining).`,
        },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        verified: false,
        method: null,
        remainingRecoveryCodes: record.backupCodeHashes.length,
        messageAr: "الرمز غير صحيح. أدخل رمزاً حديثاً من تطبيق Google Authenticator أو رمز استرداد صالحاً.",
        messageEn: "Invalid code. Enter a fresh Google Authenticator code or valid recovery code.",
      },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        verified: false,
        method: null,
        remainingRecoveryCodes: 0,
        messageAr: "تعذر فحص الرمز على الخادم.",
        messageEn: "Unable to verify challenge code.",
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
