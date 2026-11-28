import { NextRequest, NextResponse } from "next/server";
import {
  decryptTotpSecret,
  generateRecoveryCodes,
  getTotpRecord,
  hashRecoveryCode,
  resolveSecuritySubject,
  saveTotpRecord,
  verifyTotpCode,
} from "@/lib/totp";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

export async function POST(req: NextRequest) {
  try {
    const { subjectKey, defaultLabel } = resolveSecuritySubject(req);
    const body = (await req.json().catch(() => ({}))) as { code?: string };
    const code = String(body.code || "").trim();

    const record = await getTotpRecord(subjectKey, defaultLabel);
    if (!record.pendingEncryptedSecret) {
      return NextResponse.json(
        {
          ok: false,
          errorCode: "NO_PENDING_SETUP",
          messageAr: "يرجى أولاً توليد رمز QR ثم إدخال الرمز المكون من 6 أرقام.",
          messageEn: "Please generate a QR setup key first before verifying a code.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const secret = decryptTotpSecret(record.pendingEncryptedSecret);
    const verifyRes = verifyTotpCode(secret, code);

    if (!verifyRes.valid) {
      return NextResponse.json(
        {
          ok: false,
          errorCode: "INVALID_TOTP_CODE",
          messageAr:
            "الرمز المكون من 6 أرقام غير صحيح أو منتهي الصلاحية. تأكد من ضبط وقت الهاتف وتجربة أحدث رمز في Google Authenticator.",
          messageEn:
            "Invalid or expired 6-digit code. Ensure device time is synced and enter the latest Google Authenticator code.",
        },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const recoveryCodes = generateRecoveryCodes(8);
    record.encryptedSecret = record.pendingEncryptedSecret;
    record.pendingEncryptedSecret = null;
    record.accountLabel = record.pendingAccountLabel || record.accountLabel;
    record.pendingAccountLabel = null;
    record.enabled = true;
    record.verifiedAt = new Date().toISOString();
    record.lastUsedStep = verifyRes.matchedStep;
    record.backupCodeHashes = recoveryCodes.map(hashRecoveryCode);

    await saveTotpRecord(record);

    return NextResponse.json(
      {
        ok: true,
        enabled: true,
        verifiedAt: record.verifiedAt,
        recoveryCodes,
        backupCodesRemaining: recoveryCodes.length,
        messageAr:
          "تم ربط وتفعيل Google Authenticator بنجاح! احتفظ برموز الاسترداد الاحتياطية في مكان آمن.",
        messageEn:
          "Google Authenticator linked and activated! Save your one-time recovery codes in a safe place.",
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        errorCode: "INTERNAL_ERROR",
        messageAr: "حدث خطأ غير متوقع أثناء تفعيل Google Authenticator.",
        messageEn: "Unexpected error while verifying Google Authenticator setup.",
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
