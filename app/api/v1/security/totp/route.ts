import { NextRequest, NextResponse } from "next/server";
import {
  TOTP_ISSUER,
  TOTP_PERIOD_SECONDS,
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

export async function GET(req: NextRequest) {
  const { subjectKey, defaultLabel } = resolveSecuritySubject(req);
  const record = await getTotpRecord(subjectKey, defaultLabel);

  return NextResponse.json(
    {
      enabled: record.enabled,
      pendingSetup: Boolean(record.pendingEncryptedSecret),
      issuer: TOTP_ISSUER,
      accountLabel: record.accountLabel,
      verifiedAt: record.verifiedAt,
      backupCodesRemaining: record.backupCodeHashes.length,
      periodSeconds: TOTP_PERIOD_SECONDS,
      serverTimeMs: Date.now(),
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}

export async function DELETE(req: NextRequest) {
  const { subjectKey, defaultLabel, isAuthenticatedJwt } = resolveSecuritySubject(req);
  const record = await getTotpRecord(subjectKey, defaultLabel);
  const body = (await req.json().catch(() => ({}))) as {
    code?: string;
    confirmDisable?: boolean;
  };

  if (record.enabled && record.encryptedSecret) {
    const rawCode = String(body.code || "").trim();
    const allowSandboxBypass = !isAuthenticatedJwt && body.confirmDisable === true && !rawCode;

    if (!allowSandboxBypass) {
      if (!rawCode) {
        return NextResponse.json(
          {
            ok: false,
            messageAr: "أدخل رمز Google Authenticator المكون من 6 أرقام لتأكيد تعطيل الحماية.",
            messageEn: "Enter your 6-digit Google Authenticator code to confirm disabling 2FA.",
          },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const secret = decryptTotpSecret(record.encryptedSecret);
      const totpRes = verifyTotpCode(secret, rawCode, {
        lastUsedStep: record.lastUsedStep,
      });
      const recRes = totpRes.valid
        ? { matched: false, remainingHashes: record.backupCodeHashes }
        : verifyAndConsumeRecoveryCode(rawCode, record.backupCodeHashes);

      if (!totpRes.valid && !recRes.matched) {
        return NextResponse.json(
          {
            ok: false,
            messageAr: "الرمز المدخل غير صحيح لتعطيل Google Authenticator.",
            messageEn: "Invalid verification code for disabling Google Authenticator.",
          },
          { status: 403, headers: NO_STORE_HEADERS }
        );
      }
    }
  }

  record.enabled = false;
  record.encryptedSecret = null;
  record.pendingEncryptedSecret = null;
  record.pendingAccountLabel = null;
  record.verifiedAt = null;
  record.backupCodeHashes = [];
  record.lastUsedStep = null;

  await saveTotpRecord(record);

  return NextResponse.json(
    {
      ok: true,
      enabled: false,
      messageAr: "تم تعطيل Google Authenticator وإزالة المفتاح المشفر بنجاح.",
      messageEn: "Google Authenticator disabled and encrypted TOTP secret cleared.",
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
