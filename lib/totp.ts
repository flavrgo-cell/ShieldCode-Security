import crypto from "crypto";
import type { NextRequest } from "next/server";
import { AUTH_COOKIE_NAME, verifyHs256Jwt } from "@/lib/auth-jwt";
import { toAsciiDigits } from "@/lib/edahabia";
import { getServerSupabase } from "@/lib/supabase/api";

export const TOTP_ISSUER = "ShieldCode DZ";
export const TOTP_PERIOD_SECONDS = 30;
export const TOTP_DIGITS = 6;

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface StoredTotpRecord {
  subjectKey: string;
  accountLabel: string;
  enabled: boolean;
  encryptedSecret: string | null;
  pendingEncryptedSecret: string | null;
  pendingAccountLabel: string | null;
  verifiedAt: string | null;
  backupCodeHashes: string[];
  lastUsedStep: number | null;
  updatedAt: string;
}

export interface VerifyTotpResult {
  valid: boolean;
  matchedStep: number | null;
  remainingSeconds: number;
  replayBlocked?: boolean;
}

const globalTotp = globalThis as unknown as {
  __shieldcodeTotpStore?: Map<string, StoredTotpRecord>;
};

function getTotpStore(): Map<string, StoredTotpRecord> {
  if (!globalTotp.__shieldcodeTotpStore) {
    globalTotp.__shieldcodeTotpStore = new Map<string, StoredTotpRecord>();
  }
  return globalTotp.__shieldcodeTotpStore;
}

function getMasterKey(): Buffer {
  const secret = process.env.VAULT_MASTER_KEY_HEX?.trim() || "shieldcode_vault_master_key_2026";
  return crypto.createHash("sha256").update(secret, "utf8").digest();
}

export function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

export function base32Decode(encoded: string): Buffer {
  const cleaned = encoded.toUpperCase().replace(/[\s\-=]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) {
      throw new Error("Invalid Base32 character in TOTP secret");
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

/** Generates a 160-bit CSPRNG secret encoded in RFC 4648 Base32 (32 characters). */
export function generateBase32Secret(byteLength = 20): string {
  return base32Encode(crypto.randomBytes(byteLength));
}

/** Groups Base32 secret in 4-char blocks for easy manual entry in Google Authenticator. */
export function formatSecretForManualEntry(secret: string): string {
  return secret.replace(/\s+/g, "").replace(/(.{4})/g, "$1 ").trim();
}

function computeTotpForCounter(
  key: Buffer,
  counter: number,
  digits = TOTP_DIGITS
): string {
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counter), 0);

  const hmac = crypto.createHmac("sha1", key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 10 ** digits;
  return otp.toString().padStart(digits, "0");
}

/** Generates a standard RFC 6238 TOTP code (HMAC-SHA1, 30s period, 6 digits). */
export function generateTotpCode(
  secretBase32: string,
  timestampMs = Date.now(),
  stepSeconds = TOTP_PERIOD_SECONDS,
  digits = TOTP_DIGITS
): string {
  const key = base32Decode(secretBase32);
  const counter = Math.floor(timestampMs / 1000 / stepSeconds);
  return computeTotpForCounter(key, counter, digits);
}

export function getTotpRemainingSeconds(
  timestampMs = Date.now(),
  stepSeconds = TOTP_PERIOD_SECONDS
): number {
  const epochSeconds = Math.floor(timestampMs / 1000);
  return stepSeconds - (epochSeconds % stepSeconds);
}

/**
 * Verifies a 6-digit RFC 6238 TOTP code with ±1 window tolerance and replay protection.
 */
export function verifyTotpCode(
  secretBase32: string,
  rawCode: string,
  opts?: {
    window?: number;
    timestampMs?: number;
    lastUsedStep?: number | null;
    stepSeconds?: number;
    digits?: number;
  }
): VerifyTotpResult {
  const stepSeconds = opts?.stepSeconds ?? TOTP_PERIOD_SECONDS;
  const digits = opts?.digits ?? TOTP_DIGITS;
  const timestampMs = opts?.timestampMs ?? Date.now();
  const window = opts?.window ?? 1;
  const remainingSeconds = getTotpRemainingSeconds(timestampMs, stepSeconds);

  const cleanCode = toAsciiDigits(String(rawCode || "")).replace(/[\s\-]/g, "");
  if (!/^[0-9]{6}$/.test(cleanCode)) {
    return { valid: false, matchedStep: null, remainingSeconds };
  }

  const key = base32Decode(secretBase32);
  const currentStep = Math.floor(timestampMs / 1000 / stepSeconds);
  const candidateBuf = Buffer.from(cleanCode, "utf8");
  let replayBlocked = false;

  for (let delta = -window; delta <= window; delta++) {
    const step = currentStep + delta;
    if (step < 0) continue;

    const expected = computeTotpForCounter(key, step, digits);
    const expectedBuf = Buffer.from(expected, "utf8");
    if (
      candidateBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(candidateBuf, expectedBuf)
    ) {
      if (
        opts?.lastUsedStep !== undefined &&
        opts.lastUsedStep !== null &&
        step <= opts.lastUsedStep
      ) {
        replayBlocked = true;
        continue;
      }
      return { valid: true, matchedStep: step, remainingSeconds };
    }
  }

  return {
    valid: false,
    matchedStep: null,
    remainingSeconds,
    replayBlocked,
  };
}

export function buildOtpAuthUri(
  accountLabel: string,
  secretBase32: string,
  issuer = TOTP_ISSUER
): string {
  const cleanLabel = accountLabel.trim() || "user@shieldcode.dz";
  const labelPart = `${encodeURIComponent(issuer)}:${encodeURIComponent(cleanLabel)}`;
  const params = new URLSearchParams({
    secret: secretBase32,
    issuer,
    algorithm: "SHA1",
    digits: String(TOTP_DIGITS),
    period: String(TOTP_PERIOD_SECONDS),
  });
  return `otpauth://totp/${labelPart}?${params.toString()}`;
}

export function encryptTotpSecret(secret: string): string {
  const key = getMasterKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${ciphertext.toString("hex")}`;
}

export function decryptTotpSecret(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 3) {
    throw new Error("Malformed encrypted TOTP payload");
  }
  const [ivHex, tagHex, cipherHex] = parts;
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getMasterKey(),
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const plain = Buffer.concat([
    decipher.update(Buffer.from(cipherHex, "hex")),
    decipher.final(),
  ]);
  return plain.toString("utf8");
}

export function generateRecoveryCodes(count = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    let raw = "";
    for (let j = 0; j < 8; j++) {
      raw += RECOVERY_ALPHABET[crypto.randomInt(0, RECOVERY_ALPHABET.length)];
    }
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4)}`);
  }
  return codes;
}

export function hashRecoveryCode(code: string): string {
  const normalized = toAsciiDigits(String(code || ""))
    .toUpperCase()
    .replace(/[\s\-]/g, "");
  return crypto
    .createHmac("sha256", getMasterKey())
    .update(`recovery:${normalized}`)
    .digest("hex");
}

export function verifyAndConsumeRecoveryCode(
  rawCode: string,
  hashes: string[]
): { matched: boolean; remainingHashes: string[] } {
  const normalized = toAsciiDigits(String(rawCode || ""))
    .toUpperCase()
    .replace(/[\s\-]/g, "");
  if (!/^[A-Z0-9]{8}$/.test(normalized) || hashes.length === 0) {
    return { matched: false, remainingHashes: hashes };
  }

  const candidateHex = hashRecoveryCode(normalized);
  const candidateBuf = Buffer.from(candidateHex, "hex");
  let matchedIdx = -1;

  for (let i = 0; i < hashes.length; i++) {
    const storedBuf = Buffer.from(hashes[i], "hex");
    if (
      storedBuf.length === candidateBuf.length &&
      crypto.timingSafeEqual(storedBuf, candidateBuf)
    ) {
      matchedIdx = i;
      break;
    }
  }

  if (matchedIdx === -1) {
    return { matched: false, remainingHashes: hashes };
  }

  return {
    matched: true,
    remainingHashes: hashes.filter((_, idx) => idx !== matchedIdx),
  };
}

export function resolveSecuritySubject(req: NextRequest): {
  subjectKey: string;
  defaultLabel: string;
  isAuthenticatedJwt: boolean;
} {
  const cookieToken = req.cookies.get(AUTH_COOKIE_NAME)?.value;
  const authHeader = req.headers.get("authorization") || "";
  const bearerToken = authHeader.replace(/^Bearer\s+/i, "").trim();
  const token = cookieToken || bearerToken || "";

  if (token) {
    const claims = verifyHs256Jwt(token);
    if (claims?.sub) {
      return {
        subjectKey: claims.sub,
        defaultLabel: claims.email_masked || claims.phone_masked || "user@shieldcode.dz",
        isAuthenticatedJwt: true,
      };
    }
  }

  return {
    subjectKey: "sandbox-demo-user",
    defaultLabel: "bachir@shieldcode.dz",
    isAuthenticatedJwt: false,
  };
}

export async function getTotpRecord(
  subjectKey: string,
  defaultLabel = "bachir@shieldcode.dz"
): Promise<StoredTotpRecord> {
  const store = getTotpStore();
  const cached = store.get(subjectKey);
  if (cached) {
    return cached;
  }

  if (UUID_REGEX.test(subjectKey)) {
    const supabase = getServerSupabase();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select(
            "totp_secret_encrypted, totp_enabled, totp_verified_at, totp_backup_codes_hash, totp_last_used_step, updated_at"
          )
          .eq("id", subjectKey)
          .maybeSingle();

        if (!error && data) {
          const synced: StoredTotpRecord = {
            subjectKey,
            accountLabel: defaultLabel,
            enabled: Boolean(data.totp_enabled && data.totp_secret_encrypted),
            encryptedSecret: data.totp_secret_encrypted ?? null,
            pendingEncryptedSecret: null,
            pendingAccountLabel: null,
            verifiedAt: data.totp_verified_at ?? null,
            backupCodeHashes: Array.isArray(data.totp_backup_codes_hash)
              ? data.totp_backup_codes_hash
              : [],
            lastUsedStep:
              typeof data.totp_last_used_step === "number"
                ? data.totp_last_used_step
                : null,
            updatedAt: data.updated_at || new Date().toISOString(),
          };
          store.set(subjectKey, synced);
          return synced;
        }
      } catch {
        // Migration 004 may not have run yet; continue safely with in-memory store
      }
    }
  }

  const fresh: StoredTotpRecord = {
    subjectKey,
    accountLabel: defaultLabel,
    enabled: false,
    encryptedSecret: null,
    pendingEncryptedSecret: null,
    pendingAccountLabel: null,
    verifiedAt: null,
    backupCodeHashes: [],
    lastUsedStep: null,
    updatedAt: new Date().toISOString(),
  };
  store.set(subjectKey, fresh);
  return fresh;
}

export async function saveTotpRecord(record: StoredTotpRecord): Promise<void> {
  record.updatedAt = new Date().toISOString();
  getTotpStore().set(record.subjectKey, record);

  if (UUID_REGEX.test(record.subjectKey)) {
    const supabase = getServerSupabase();
    if (supabase) {
      try {
        await supabase
          .from("profiles")
          .update({
            totp_secret_encrypted: record.encryptedSecret,
            totp_enabled: record.enabled,
            totp_verified_at: record.verifiedAt,
            totp_backup_codes_hash: record.backupCodeHashes,
            totp_last_used_step: record.lastUsedStep,
            updated_at: record.updatedAt,
          })
          .eq("id", record.subjectKey);
      } catch {
        // Non-fatal fallback when migration 004 has not yet been applied
      }
    }
  }
}
