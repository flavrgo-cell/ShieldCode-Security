import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import {
  TOTP_ISSUER,
  TOTP_PERIOD_SECONDS,
  buildOtpAuthUri,
  encryptTotpSecret,
  formatSecretForManualEntry,
  generateBase32Secret,
  getTotpRecord,
  resolveSecuritySubject,
  saveTotpRecord,
} from "@/lib/totp";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

export async function POST(req: NextRequest) {
  try {
    const { subjectKey, defaultLabel } = resolveSecuritySubject(req);
    const body = (await req.json().catch(() => ({}))) as { accountLabel?: string };
    const requestedLabel =
      typeof body.accountLabel === "string" && body.accountLabel.trim().length > 0
        ? body.accountLabel.trim().slice(0, 80)
        : defaultLabel;

    const secret = generateBase32Secret(20);
    const otpauthUri = buildOtpAuthUri(requestedLabel, secret, TOTP_ISSUER);

    // Generated strictly server-side so the TOTP secret is never sent to a 3rd-party QR service
    const qrDataUrl = await QRCode.toDataURL(otpauthUri, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 240,
      color: {
        dark: "#061820",
        light: "#ffffff",
      },
    });

    const record = await getTotpRecord(subjectKey, defaultLabel);
    record.pendingEncryptedSecret = encryptTotpSecret(secret);
    record.pendingAccountLabel = requestedLabel;
    await saveTotpRecord(record);

    return NextResponse.json(
      {
        ok: true,
        qrDataUrl,
        manualSecret: secret,
        formattedSecret: formatSecretForManualEntry(secret),
        otpauthUri,
        issuer: TOTP_ISSUER,
        accountLabel: requestedLabel,
        periodSeconds: TOTP_PERIOD_SECONDS,
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        messageAr: "تعذر توليد رمز QR الخاص بـ Google Authenticator.",
        messageEn: "Unable to generate Google Authenticator QR setup.",
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
