import crypto from "crypto";

export const AUTH_COOKIE_NAME = "shieldcode_access_token";
export const EMAIL_REGEX = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,24}$/;
export const OTP_SIX_DIGIT_REGEX = /^[0-9]{6}$/;

export const JWT_TTL_SECS = 3600;
const DEFAULT_TENANT_ID = "00000000-0000-0000-0000-000000000001";

export interface VerifiedJwtClaims {
  sub: string;
  tid: string;
  email_masked: string;
  phone_masked: string | null;
  email_verified: boolean;
  phone_verified: boolean;
  iat: number;
  exp: number;
  jti: string;
}

export class AuthGateError extends Error {
  status: number;
  errorCode: string;

  constructor(status: number, errorCode: string, message: string) {
    super(message);
    this.status = status;
    this.errorCode = errorCode;
  }
}

function getSigningSecret(): string {
  return process.env.VAULT_MASTER_KEY_HEX || "shieldcode_vault_master_key_2026";
}

export function maskEmail(email: string): string {
  const [local, domain] = email.trim().split("@");
  if (!local || !domain) return "***";
  if (local.length <= 2) return `${local[0]}***@${domain}`;
  return `${local.slice(0, 2)}***@${domain}`;
}

export function maskPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const clean = phone.trim();
  if (!clean) return null;
  if (clean.length < 8) return "+***";
  return `${clean.slice(0, 5)}*****${clean.slice(-3)}`;
}

/**
 * Signs an HS256 ShieldCode session JWT for a user verified via real Supabase Email Auth.
 * `phoneNumber` is strictly optional/nullable.
 */
export function signVerifiedSessionJwt(params: {
  userId: string;
  email: string;
  phoneNumber?: string | null;
  phoneVerified?: boolean;
}): string {
  const header = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" })
  ).toString("base64url");

  const now = Math.floor(Date.now() / 1000);
  const claims: VerifiedJwtClaims = {
    sub: params.userId,
    tid: DEFAULT_TENANT_ID,
    email_masked: maskEmail(params.email),
    phone_masked: maskPhone(params.phoneNumber ?? null),
    email_verified: true,
    phone_verified: Boolean(params.phoneVerified),
    iat: now,
    exp: now + JWT_TTL_SECS,
    jti: crypto.randomUUID(),
  };

  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`${header}.${payload}`)
    .digest("base64url");

  return `${header}.${payload}.${signature}`;
}

/**
 * Verifies an HS256 JWT signature, expiry (`exp`), and email verification claim.
 * Phone number is optional/nullable and never required for session validity.
 */
export function verifyHs256Jwt(token: string): VerifiedJwtClaims | null {
  try {
    const parts = token.trim().split(".");
    if (parts.length !== 3) return null;

    const [headerB64, payloadB64, sigB64] = parts;
    const expectedSig = crypto
      .createHmac("sha256", getSigningSecret())
      .update(`${headerB64}.${payloadB64}`)
      .digest("base64url");

    const sigBuf = Buffer.from(sigB64, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as VerifiedJwtClaims;

    const now = Math.floor(Date.now() / 1000);
    if (
      !decoded ||
      typeof decoded.sub !== "string" ||
      typeof decoded.exp !== "number" ||
      decoded.exp <= now ||
      decoded.email_verified !== true
    ) {
      return null;
    }

    return {
      ...decoded,
      phone_masked: decoded.phone_masked ?? null,
      phone_verified: Boolean(decoded.phone_verified),
    };
  } catch {
    return null;
  }
}
