export type DzOperator = "Ooredoo Algeria" | "ATM Mobilis" | "Djezzy";

export interface DzPhoneValidation {
  valid: boolean;
  e164: string;
  operator: DzOperator | null;
  errorAr?: string;
}

export interface RipRibValidation {
  valid: boolean;
  cleaned: string;
  kind: "ALGÉRIE POSTE (RIP)" | "BANQUE CIB (RIB)" | null;
  expectedKey?: string;
  errorAr?: string;
}

export interface SmsInspectionVerdict {
  verdict: "authentic" | "phishing" | "unverified";
  score: number;
  headlineAr: string;
  reasonsAr: string[];
}

/** Converts Eastern Arabic (`٠-٩`) and Persian (`۰-۹`) digits into ASCII `0-9`. */
export function toAsciiDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/** Normalizes and validates Algerian mobile numbers (`+213 5/6/7 XXXXXXXX`). */
export function formatDzMobileE164(raw: string): DzPhoneValidation {
  let digits = toAsciiDigits(raw || "").replace(/[^0-9]/g, "");
  if (digits.startsWith("00213")) digits = digits.slice(5);
  else if (digits.startsWith("213")) digits = digits.slice(3);
  if (digits.startsWith("0")) digits = digits.slice(1);

  if (!/^[567][0-9]{8}$/.test(digits)) {
    return {
      valid: false,
      e164: "",
      operator: null,
      errorAr: "أدخل رقم هاتف جزائري صحيح يبدأ بـ 05 (أوريدو) أو 06 (موبيليس) أو 07 (جيزي).",
    };
  }

  const operator: DzOperator =
    digits[0] === "5"
      ? "Ooredoo Algeria"
      : digits[0] === "6"
        ? "ATM Mobilis"
        : "Djezzy";

  return {
    valid: true,
    e164: `+213${digits}`,
    operator,
  };
}

/** Modulo-97 checksum validator for 20-digit Algerian RIP (Algérie Poste `00799999...`) & RIB. */
export function validateAlgerianRipOrRib(raw: string): RipRibValidation {
  const cleaned = toAsciiDigits(raw || "").replace(/[^0-9]/g, "");
  if (cleaned.length !== 20) {
    return {
      valid: false,
      cleaned,
      kind: null,
      errorAr: `يجب أن يتكون رقم RIP/RIB من 20 رقماً بالضبط (أدخلت ${cleaned.length}).`,
    };
  }

  const base18 = cleaned.slice(0, 18);
  const key2 = cleaned.slice(18, 20);

  let remainder = 0;
  for (let i = 0; i < base18.length; i++) {
    remainder = (remainder * 10 + Number(base18[i])) % 97;
  }
  remainder = (remainder * 100) % 97;
  const computedKey = String(97 - remainder).padStart(2, "0");
  const isPoste = cleaned.startsWith("00799999");

  if (key2 !== computedKey) {
    return {
      valid: false,
      cleaned,
      kind: isPoste ? "ALGÉRIE POSTE (RIP)" : "BANQUE CIB (RIB)",
      expectedKey: computedKey,
      errorAr: `مفتاح التحقق Modulo-97 غير مطابق (المتوقع ${computedKey} بدلاً من ${key2}).`,
    };
  }

  return {
    valid: true,
    cleaned,
    kind: isPoste ? "ALGÉRIE POSTE (RIP)" : "BANQUE CIB (RIB)",
    expectedKey: computedKey,
  };
}

/** Analyzes an incoming SMS text against the citizen's personal anti-phishing stamp and knownDZ phishing vectors. */
export function inspectSmsForPhishing(
  smsText: string,
  personalStamp: string
): SmsInspectionVerdict {
  const normalized = smsText.trim();
  const stampClean = personalStamp.trim();
  const reasonsAr: string[] = [];

  const hasPersonalStamp =
    stampClean.length >= 4 && normalized.includes(stampClean);

  const suspiciousDomains =
    /(baridimob-[a-z0-9-]+\.|eccp-[a-z0-9-]+\.|poste-dz-verify|bit\.ly|tinyurl\.com|t\.me\/)/i.test(
      normalized
    );
  const asksSensitiveSecrets =
    /(cvv|pin|الرقم السري|كلمة السر|أرسل الرمز|تحديث بطاقتك فوراً)/i.test(normalized);

  if (suspiciousDomains) {
    reasonsAr.push("يحتوي النص على رابط خارجي مشبوه ينتحل صفة بريد الجزائر أو بريدي موب.");
  }
  if (asksSensitiveSecrets) {
    reasonsAr.push("يطلب معلومات سرية (CVV2 أو الرقم السري) لا تطلبها البنوك الجزائرية أبداً.");
  }
  if (!hasPersonalStamp) {
    reasonsAr.push(`يخلو من ختم الأمان الشخصي الخاص بك [${stampClean}].`);
  }

  if (suspiciousDomains || asksSensitiveSecrets) {
    return {
      verdict: "phishing",
      score: 96,
      headlineAr: "تحذير: رسالة تصيد احتيالي مرجّحة بشدة!",
      reasonsAr,
    };
  }

  if (hasPersonalStamp) {
    return {
      verdict: "authentic",
      score: 99,
      headlineAr: "رسالة موثّقة ومختومة بكود الأمان الشخصي",
      reasonsAr: [
        `تم التحقق من تطابق الختم السري [${stampClean}] بنجاح.`,
        "لا توجد روابط تصيد أو طلبات لبيانات البطاقة الحساسة.",
      ],
    };
  }

  return {
    verdict: "unverified",
    score: 55,
    headlineAr: "رسالة غير مختومة — تعامل بحذر",
    reasonsAr,
  };
}

export function formatDzd(amount: number): string {
  return `${new Intl.NumberFormat("fr-DZ", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)} د.ج`;
}
