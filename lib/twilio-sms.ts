import { normalizeAndValidateDzPhone, toAsciiDigits } from "@/lib/edahabia";

export interface TwilioStatusReport {
  configured: boolean;
  mode: "twilio_live" | "sandbox";
  accountSidMasked: string | null;
  senderMasked: string | null;
  usingMessagingService: boolean;
  missingVars: string[];
}

export interface SendTwilioSmsOptions {
  to: string;
  body: string;
  bypassCooldown?: boolean;
}

export interface SendTwilioSmsResult {
  ok: boolean;
  provider: "twilio" | "sandbox";
  sid: string | null;
  status: string;
  toE164: string;
  operator: string | null;
  errorCode?: string;
  messageAr: string;
  messageEn: string;
}

const COOLDOWN_MS = 30_000;
const HOURLY_WINDOW_MS = 60 * 60 * 1000;
const MAX_SMS_PER_HOUR = 6;

interface PhoneSendLedger {
  lastSentAt: number;
  windowStartedAt: number;
  countInWindow: number;
}

const globalTwilioLedger = globalThis as unknown as {
  __shieldcodeTwilioLedger?: Map<string, PhoneSendLedger>;
};

function getLedger(): Map<string, PhoneSendLedger> {
  if (!globalTwilioLedger.__shieldcodeTwilioLedger) {
    globalTwilioLedger.__shieldcodeTwilioLedger = new Map<string, PhoneSendLedger>();
  }
  return globalTwilioLedger.__shieldcodeTwilioLedger;
}

function isPlaceholder(val: string | undefined): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  if (!trimmed) return true;
  return (
    trimmed.includes("your_") ||
    trimmed.includes("your-") ||
    trimmed.includes("replace-with") ||
    trimmed === "ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" ||
    trimmed === "+1xxxxxxxxxx"
  );
}

export function getTwilioStatus(): TwilioStatusReport {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const fromNumber = process.env.TWILIO_FROM_NUMBER?.trim();
  const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID?.trim();

  const missingVars: string[] = [];
  if (isPlaceholder(accountSid) || !accountSid?.startsWith("AC")) {
    missingVars.push("TWILIO_ACCOUNT_SID");
  }
  if (isPlaceholder(authToken)) {
    missingVars.push("TWILIO_AUTH_TOKEN");
  }
  const hasMessagingService =
    !isPlaceholder(messagingServiceSid) && Boolean(messagingServiceSid?.startsWith("MG"));
  const hasFromNumber = !isPlaceholder(fromNumber);

  if (!hasMessagingService && !hasFromNumber) {
    missingVars.push("TWILIO_FROM_NUMBER (or TWILIO_MESSAGING_SERVICE_SID)");
  }

  const configured = missingVars.length === 0;
  const accountSidMasked =
    accountSid && accountSid.length >= 10 && !isPlaceholder(accountSid)
      ? `${accountSid.slice(0, 6)}••••••${accountSid.slice(-4)}`
      : null;

  const activeSender = hasMessagingService ? messagingServiceSid! : hasFromNumber ? fromNumber! : null;
  const senderMasked =
    activeSender && activeSender.length >= 6
      ? `${activeSender.slice(0, 5)}••••${activeSender.slice(-3)}`
      : activeSender;

  return {
    configured,
    mode: configured ? "twilio_live" : "sandbox",
    accountSidMasked,
    senderMasked,
    usingMessagingService: hasMessagingService,
    missingVars,
  };
}

export function isTwilioConfigured(): boolean {
  return getTwilioStatus().configured;
}

function normalizeRecipientE164(rawTo: string): {
  valid: boolean;
  e164: string;
  operator: string | null;
  errorAr?: string;
  errorEn?: string;
} {
  const dz = normalizeAndValidateDzPhone(rawTo);
  if (dz.valid) {
    return {
      valid: true,
      e164: dz.normalized,
      operator: dz.operator,
    };
  }

  let cleaned = toAsciiDigits(rawTo || "")
    .trim()
    .replace(/[\s\-().]/g, "");
  if (cleaned.startsWith("00")) {
    cleaned = `+${cleaned.slice(2)}`;
  }
  if (/^\+[1-9][0-9]{7,14}$/.test(cleaned)) {
    return { valid: true, e164: cleaned, operator: null };
  }

  return {
    valid: false,
    e164: "",
    operator: null,
    errorAr: "يرجى إدخال رقم هاتف جزائري صحيح بصيغة +213550123456 أو 0550123456.",
    errorEn: "Enter a valid Algerian mobile number (e.g. +213550123456 or 0550123456).",
  };
}

function mapTwilioApiError(code: number | undefined, rawMessage: string): {
  errorCode: string;
  messageAr: string;
  messageEn: string;
} {
  switch (code) {
    case 20003:
      return {
        errorCode: "TWILIO_AUTH_INVALID",
        messageAr:
          "فشل التوثيق مع Twilio (20003): تأكد من صحة TWILIO_ACCOUNT_SID و TWILIO_AUTH_TOKEN في ملف .env.local.",
        messageEn:
          "Twilio authentication failed (20003): verify TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in .env.local.",
      };
    case 21608:
      return {
        errorCode: "TWILIO_TRIAL_UNVERIFIED_NUMBER",
        messageAr:
          "حساب Twilio التجريبي (Trial) يتطلب توثيق رقم هاتفك الجزائري أولاً داخل لوحة Twilio -> Phone Numbers -> Verified Caller IDs.",
        messageEn:
          "Twilio Trial account (21608): add and verify your +213 number in Twilio Console -> Verified Caller IDs first.",
      };
    case 21408:
      return {
        errorCode: "TWILIO_GEO_PERMISSION_DZ",
        messageAr:
          "إرسال الرسائل إلى الجزائر (+213) غير مفعّل في حسابك: فعّل Algeria من Twilio Console -> Messaging -> Settings -> Geo permissions.",
        messageEn:
          "SMS Geo-Permission for Algeria (+213) is disabled (21408): enable Algeria in Twilio Console -> Messaging -> Geo permissions.",
      };
    case 21211:
      return {
        errorCode: "TWILIO_INVALID_TO_NUMBER",
        messageAr: "رقم المستلم غير صالح لدى Twilio (21211). تأكد من الصيغة الدولية +213.",
        messageEn: "Invalid recipient phone number (21211). Check E.164 +213 format.",
      };
    case 21606:
    case 21659:
      return {
        errorCode: "TWILIO_INVALID_SENDER",
        messageAr:
          "رقم الإرسال TWILIO_FROM_NUMBER غير صالح أو غير مملوك لحساب Twilio الخاص بك.",
        messageEn:
          "TWILIO_FROM_NUMBER is not a valid SMS-capable Twilio number on your account.",
      };
    default:
      return {
        errorCode: code ? `TWILIO_${code}` : "TWILIO_API_ERROR",
        messageAr: `رفضت منصة Twilio الإرسال: ${rawMessage}`,
        messageEn: `Twilio rejected SMS dispatch: ${rawMessage}`,
      };
  }
}

/**
 * Sends a real SMS message via Twilio Programmable Messaging REST API (`Messages.json`)
 * over HTTPS with Basic Auth and built-in anti-balance-drain rate limiting.
 */
export async function sendTwilioSms(
  options: SendTwilioSmsOptions
): Promise<SendTwilioSmsResult> {
  const recipient = normalizeRecipientE164(options.to);
  if (!recipient.valid) {
    return {
      ok: false,
      provider: "twilio",
      sid: null,
      status: "failed",
      toE164: "",
      operator: null,
      errorCode: "INVALID_PHONE_NUMBER",
      messageAr: recipient.errorAr!,
      messageEn: recipient.errorEn!,
    };
  }

  const twilioStatus = getTwilioStatus();
  if (!twilioStatus.configured) {
    return {
      ok: false,
      provider: "sandbox",
      sid: null,
      status: "unconfigured",
      toE164: recipient.e164,
      operator: recipient.operator,
      errorCode: "TWILIO_NOT_CONFIGURED",
      messageAr: `مفاتيح Twilio غير مكتملة في .env.local (${twilioStatus.missingVars.join(", ")}).`,
      messageEn: `Twilio credentials missing in .env.local (${twilioStatus.missingVars.join(", ")}).`,
    };
  }

  // Server-side anti-drain rate-limit check
  const ledger = getLedger();
  const now = Date.now();
  const entry = ledger.get(recipient.e164);

  if (entry && !options.bypassCooldown) {
    const sinceLast = now - entry.lastSentAt;
    if (sinceLast < COOLDOWN_MS) {
      const waitSecs = Math.ceil((COOLDOWN_MS - sinceLast) / 1000);
      return {
        ok: false,
        provider: "twilio",
        sid: null,
        status: "rate_limited",
        toE164: recipient.e164,
        operator: recipient.operator,
        errorCode: "COOLDOWN_ACTIVE",
        messageAr: `حماية الرصيد مفعّلة: انتظر ${waitSecs} ثانية قبل إرسال رسالة جديدة لنفس الرقم.`,
        messageEn: `Balance protection active: wait ${waitSecs}s before sending another SMS to this number.`,
      };
    }

    if (now - entry.windowStartedAt < HOURLY_WINDOW_MS && entry.countInWindow >= MAX_SMS_PER_HOUR) {
      return {
        ok: false,
        provider: "twilio",
        sid: null,
        status: "rate_limited",
        toE164: recipient.e164,
        operator: recipient.operator,
        errorCode: "HOURLY_QUOTA_REACHED",
        messageAr: "تم بلوغ الحد الأقصى للرسائل في الساعة لهذا الرقم لحماية رصيد Twilio.",
        messageEn: "Hourly SMS cap reached for this phone number to protect your Twilio balance.",
      };
    }
  }

  const accountSid = process.env.TWILIO_ACCOUNT_SID!.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN!.trim();
  const fromNumber = process.env.TWILIO_FROM_NUMBER?.trim();
  const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID?.trim();

  const params = new URLSearchParams();
  params.set("To", recipient.e164);
  params.set("Body", options.body);
  if (twilioStatus.usingMessagingService && messagingServiceSid) {
    params.set("MessagingServiceSid", messagingServiceSid);
  } else if (fromNumber) {
    params.set("From", fromNumber);
  }

  const basicAuth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
    accountSid
  )}/Messages.json`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        Accept: "application/json",
      },
      body: params.toString(),
      cache: "no-store",
    });

    const data = (await res.json().catch(() => ({}))) as {
      sid?: string;
      status?: string;
      code?: number;
      message?: string;
    };

    if (!res.ok) {
      const mapped = mapTwilioApiError(
        data.code,
        data.message || `HTTP ${res.status}`
      );
      return {
        ok: false,
        provider: "twilio",
        sid: null,
        status: "failed",
        toE164: recipient.e164,
        operator: recipient.operator,
        ...mapped,
      };
    }

    // Record successful send in anti-drain ledger
    const resetWindow = !entry || now - entry.windowStartedAt >= HOURLY_WINDOW_MS;
    ledger.set(recipient.e164, {
      lastSentAt: now,
      windowStartedAt: resetWindow ? now : entry.windowStartedAt,
      countInWindow: resetWindow ? 1 : entry.countInWindow + 1,
    });

    return {
      ok: true,
      provider: "twilio",
      sid: data.sid ?? null,
      status: data.status ?? "queued",
      toE164: recipient.e164,
      operator: recipient.operator,
      messageAr: `تم إرسال الرسالة النصية الحقيقية بنجاح إلى ${recipient.e164} عبر Twilio!`,
      messageEn: `Real SMS dispatched to ${recipient.e164} via Twilio!`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error";
    return {
      ok: false,
      provider: "twilio",
      sid: null,
      status: "network_error",
      toE164: recipient.e164,
      operator: recipient.operator,
      errorCode: "TWILIO_NETWORK_ERROR",
      messageAr: `تعذر الاتصال بخدمة Twilio عبر الشبكة (${msg}).`,
      messageEn: `Could not reach Twilio API (${msg}).`,
    };
  }
}
