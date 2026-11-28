import crypto from "crypto";

export interface GoogleSafeBrowsingStatus {
  configured: boolean;
  provider: "google_safe_browsing_v4" | "local_heuristic_shield";
}

export interface GoogleThreatMatch {
  threatType: string;
  platformType: string;
  threatEntryType: string;
}

export interface UrlPhishingScanResult {
  ok: boolean;
  url: string;
  urlSha256: string;
  hostname: string;
  verdict: "safe" | "suspicious" | "dangerous";
  provider: "google_safe_browsing_v4" | "local_heuristic_shield";
  googleChecked: boolean;
  googleMatches: GoogleThreatMatch[];
  isOfficialAlgerianDomain: boolean;
  signalsAr: string[];
  signalsEn: string[];
  summaryAr: string;
  summaryEn: string;
}

const OFFICIAL_DZ_DOMAINS = [
  "poste.dz",
  "baridimob.dz",
  "satim.dz",
  "cib.dz",
  "bna.dz",
  "bdl.dz",
  "cpa-bank.dz",
  "badrbank.dz",
  "bea.dz",
  "albaraka-bank.dz",
  "agb.dz",
  "natixis.dz",
  "societegenerale.dz",
  "trustbank.dz",
  "alsalamalgeria.com",
  "creditagricole.dz",
  "bank-of-algeria.dz",
  "djezzy.dz",
  "mobilis.dz",
  "ooredoo.dz",
  "shieldcode.dz",
] as const;

const INSTITUTION_BRAND_TOKENS = [
  "poste",
  "algerieposte",
  "baridimob",
  "baridi",
  "edahabia",
  "dhahabia",
  "eccp",
  "satim",
  "cib",
  "bna",
  "bdl",
  "cpa",
  "badr",
  "agb",
] as const;

const SUSPICIOUS_TLDS = [
  ".xyz",
  ".top",
  ".click",
  ".tk",
  ".ml",
  ".ga",
  ".cf",
  ".gq",
  ".buzz",
  ".pw",
  ".work",
  ".loan",
  ".kim",
  ".men",
];

const PHISHING_ACTION_KEYWORDS = [
  "login",
  "signin",
  "verify",
  "verification",
  "update",
  "secure",
  "wallet",
  "otp",
  "pin",
  "cvv",
  "unlock",
  "confirm",
  "recharge",
];

function isPlaceholderKey(val: string | undefined): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  if (!trimmed) return true;
  return (
    trimmed.includes("your_") ||
    trimmed.includes("your-") ||
    trimmed.includes("replace-with") ||
    trimmed === "AIza_your_key"
  );
}

export function getGoogleSafeBrowsingStatus(): GoogleSafeBrowsingStatus {
  const key = process.env.GOOGLE_SAFE_BROWSING_API_KEY?.trim();
  if (!isPlaceholderKey(key)) {
    return {
      configured: true,
      provider: "google_safe_browsing_v4",
    };
  }
  return {
    configured: false,
    provider: "local_heuristic_shield",
  };
}

function isOfficialDomain(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return OFFICIAL_DZ_DOMAINS.some(
    (domain) => host === domain || host.endsWith(`.${domain}`)
  );
}

export async function checkUrlPhishingSafety(
  rawInput: string
): Promise<UrlPhishingScanResult> {
  const trimmed = String(rawInput || "").trim();
  const lowered = trimmed.toLowerCase();

  if (
    !trimmed ||
    lowered.startsWith("javascript:") ||
    lowered.startsWith("data:") ||
    lowered.startsWith("vbscript:")
  ) {
    const hash = crypto.createHash("sha256").update(trimmed || "empty").digest("hex");
    return {
      ok: false,
      url: trimmed,
      urlSha256: hash,
      hostname: "invalid-scheme",
      verdict: "dangerous",
      provider: getGoogleSafeBrowsingStatus().provider,
      googleChecked: false,
      googleMatches: [],
      isOfficialAlgerianDomain: false,
      signalsAr: ["تم رصد مخطط رابط برمجي خطير (javascript: أو data:) يستخدم لتنفيذ هجمات XSS/التصيد."],
      signalsEn: ["Dangerous non-HTTP scheme detected (javascript:/data:), commonly used in phishing attacks."],
      summaryAr: "تحذير خطير: هذا الرابط غير صالح ويشكّل تهديداً أمنياً مباشراً.",
      summaryEn: "Danger: Unsafe scheme detected — do not open this link.",
    };
  }

  const candidateUrl = /^[a-zA-Z][a-zA-Z0-9+.\-]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidateUrl);
  } catch {
    const hash = crypto.createHash("sha256").update(trimmed).digest("hex");
    return {
      ok: false,
      url: trimmed,
      urlSha256: hash,
      hostname: "invalid-url",
      verdict: "dangerous",
      provider: getGoogleSafeBrowsingStatus().provider,
      googleChecked: false,
      googleMatches: [],
      isOfficialAlgerianDomain: false,
      signalsAr: ["تنسيق الرابط غير صالح ولا يطابق عناوين الويب القياسية."],
      signalsEn: ["Invalid URL syntax that does not match standard HTTP/HTTPS addresses."],
      summaryAr: "الرابط غير صالح للفحص. تأكد من كتابة عنوان ويب صحيح يبدأ بـ https://",
      summaryEn: "Invalid URL format. Please enter a valid https:// address.",
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    const hash = crypto.createHash("sha256").update(parsed.toString()).digest("hex");
    return {
      ok: false,
      url: parsed.toString(),
      urlSha256: hash,
      hostname: parsed.hostname || "unsupported",
      verdict: "dangerous",
      provider: getGoogleSafeBrowsingStatus().provider,
      googleChecked: false,
      googleMatches: [],
      isOfficialAlgerianDomain: false,
      signalsAr: [`البروتوكول (${parsed.protocol}) غير مدعوم للروابط البنكية الآمنة.`],
      signalsEn: [`Unsupported protocol (${parsed.protocol}) for safe payment navigation.`],
      summaryAr: "تحذير: هذا البروتوكول غير آمن للعمليات المالية.",
      summaryEn: "Warning: Unsupported protocol for secure financial navigation.",
    };
  }

  const hostname = parsed.hostname.toLowerCase();
  const normalizedUrl = parsed.toString();
  const urlSha256 = crypto.createHash("sha256").update(normalizedUrl).digest("hex");
  const officialDz = isOfficialDomain(hostname);

  const signalsAr: string[] = [];
  const signalsEn: string[] = [];
  let dangerScore = 0;
  let suspectScore = 0;

  // 1. Credential embedding trick (`https://eccp.poste.dz@evil.com`)
  if (parsed.username || parsed.password || normalizedUrl.includes("@")) {
    dangerScore += 2;
    signalsAr.push("وجود رمز @ في الرابط لإخفاء النطاق الحقيقي وخداع المستخدم.");
    signalsEn.push("Embedded @ credentials detected — classic technique to mask the true destination host.");
  }

  // 2. Raw IP address instead of verified domain
  const isIpv4 = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname);
  const isIpv6 = hostname.startsWith("[") || hostname.includes(":");
  if ((isIpv4 || isIpv6) && hostname !== "127.0.0.1") {
    dangerScore += 2;
    signalsAr.push("الرابط يشير مباشرة إلى عنوان IP رقمي بدلاً من نطاق رسمي موثق.");
    signalsEn.push("Raw IP host used instead of an official domain name.");
  }

  // 3. Punycode / IDN homograph attack
  if (hostname.includes("xn--")) {
    dangerScore += 1;
    suspectScore += 2;
    signalsAr.push("استخدام ترميز Punycode (xn--) الذي قد يُستغل لتقليد حروف النطاقات الرسمية.");
    signalsEn.push("Punycode (xn--) domain detected — often used in homograph lookalike attacks.");
  }

  // 4. Plain HTTP without TLS encryption
  if (parsed.protocol === "http:" && hostname !== "localhost" && hostname !== "127.0.0.1") {
    suspectScore += 1;
    signalsAr.push("الرابط غير مشفر (HTTP بدون HTTPS) ولا يصلح لإدخال بيانات البطاقات أو الحسابات.");
    signalsEn.push("Unencrypted HTTP connection (no TLS/HTTPS) — unsafe for credentials or payment data.");
  }

  // 5. Algerian bank / Edahabia / BaridiMob impersonation outside official domains
  const matchedBrand = INSTITUTION_BRAND_TOKENS.find((token) => hostname.includes(token));
  if (matchedBrand && !officialDz) {
    dangerScore += 2;
    signalsAr.push(
      `انتحال واضح لاسم مؤسسة جزائرية (${matchedBrand}) خارج النطاق الرسمي المعتمد (.dz).`
    );
    signalsEn.push(
      `Algerian institution impersonation detected (${matchedBrand}) outside official .dz allowlist.`
    );
  }

  // 6. High-risk phishing TLDs
  if (SUSPICIOUS_TLDS.some((tld) => hostname.endsWith(tld))) {
    suspectScore += 2;
    signalsAr.push("امتداد النطاق يُستخدم بكثرة في حملات التصيد الاحتيالي السريعة.");
    signalsEn.push("High-risk TLD commonly abused by short-lived phishing campaigns.");
  }

  // 7. Excessive subdomains
  const hostLabels = hostname.split(".").filter(Boolean);
  if (hostLabels.length >= 4 && !officialDz) {
    suspectScore += 1;
    signalsAr.push("تعدد النطاقات الفرعية بشكل مريب لإخفاء النطاق الأصلي في نهاية الرابط.");
    signalsEn.push("Excessive subdomain depth used to obscure the true root domain.");
  }

  // 8. Phishing action keywords in unverified host/path
  const fullPathLower = `${hostname}${parsed.pathname}`.toLowerCase();
  const hasActionKeyword = PHISHING_ACTION_KEYWORDS.some((kw) => fullPathLower.includes(kw));
  if (hasActionKeyword && !officialDz) {
    suspectScore += 1;
    if (matchedBrand || parsed.protocol === "http:") {
      dangerScore += 1;
    }
    signalsAr.push("يحتوي الرابط على كلمات استدراج (تسجيل دخول / تحقق / تحديث بيانات) في نطاق غير رسمي.");
    signalsEn.push("Contains credential/verification lure keywords on an unverified domain.");
  }

  // 9. Query Google Safe Browsing API v4 if API key is configured
  const status = getGoogleSafeBrowsingStatus();
  let googleChecked = false;
  let googleMatches: GoogleThreatMatch[] = [];

  if (status.configured) {
    const apiKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY!.trim();
    try {
      const resp = await fetch(
        `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            client: {
              clientId: "shieldcode-dz",
              clientVersion: "1.0.0",
            },
            threatInfo: {
              threatTypes: [
                "MALWARE",
                "SOCIAL_ENGINEERING",
                "UNWANTED_SOFTWARE",
                "POTENTIALLY_HARMFUL_APPLICATION",
              ],
              platformTypes: ["ANY_PLATFORM"],
              threatEntryTypes: ["URL"],
              threatEntries: [{ url: normalizedUrl }],
            },
          }),
        }
      );

      if (resp.ok) {
        googleChecked = true;
        const payload = (await resp.json().catch(() => ({}))) as {
          matches?: Array<{
            threatType?: string;
            platformType?: string;
            threatEntryType?: string;
          }>;
        };

        if (Array.isArray(payload.matches) && payload.matches.length > 0) {
          googleMatches = payload.matches.map((m) => ({
            threatType: m.threatType || "SOCIAL_ENGINEERING",
            platformType: m.platformType || "ANY_PLATFORM",
            threatEntryType: m.threatEntryType || "URL",
          }));
          dangerScore += 3;
          signalsAr.unshift(
            `أبلغت قاعدة بيانات Google Safe Browsing v4 عن تهديد مباشر: ${googleMatches
              .map((m) => m.threatType)
              .join(", ")}.`
          );
          signalsEn.unshift(
            `Google Safe Browsing v4 flagged this URL for active threat: ${googleMatches
              .map((m) => m.threatType)
              .join(", ")}.`
          );
        }
      }
    } catch {
      // Non-fatal network timeout: keep local heuristic analysis active
    }
  }

  let verdict: UrlPhishingScanResult["verdict"] = "safe";
  if (googleMatches.length > 0 || dangerScore >= 2) {
    verdict = "dangerous";
  } else if (dangerScore === 1 || suspectScore >= 2) {
    verdict = "suspicious";
  }

  if (officialDz && googleMatches.length === 0 && parsed.protocol === "https:") {
    verdict = "safe";
    signalsAr.length = 0;
    signalsEn.length = 0;
    signalsAr.push(`نطاق جزائري رسمي موثق ومشفر HTTPS (${hostname}).`);
    signalsEn.push(`Verified official Algerian institutional HTTPS domain (${hostname}).`);
  } else if (verdict === "safe" && signalsEn.length === 0) {
    signalsAr.push(
      googleChecked
        ? "لم يتم العثور على أي تهديدات في Google Safe Browsing أو قواعد مكافحة التصيد الجزائرية."
        : "الرابط يستخدم HTTPS ولم يتم رصد مؤشرات تصيد احتيالي عليه."
    );
    signalsEn.push(
      googleChecked
        ? "No threats found in Google Safe Browsing v4 or Algerian anti-phishing rules."
        : "HTTPS link passed Algerian anti-phishing heuristic checks."
    );
  }

  const summaryAr =
    verdict === "dangerous"
      ? "تحذير خطير: تم رصد مؤشرات تصيد احتيالي أو تهديد أمني — لا تدخل بياناتك في هذا الرابط!"
      : verdict === "suspicious"
      ? "تنبيه: الرابط يحتوي على مؤشرات مريبة — تأكد من مطابقته للنطاق الرسمي قبل المتابعة."
      : "آمن نسبياً: اجتاز الرابط الفحص الأمني بنجاح.";

  const summaryEn =
    verdict === "dangerous"
      ? "Danger: Strong phishing or threat indicators detected — do not submit credentials here!"
      : verdict === "suspicious"
      ? "Suspicious: Potentially risky signals detected — verify the official domain carefully."
      : "Safe: URL passed phishing and security verification checks.";

  return {
    ok: true,
    url: normalizedUrl,
    urlSha256,
    hostname,
    verdict,
    provider: googleChecked ? "google_safe_browsing_v4" : "local_heuristic_shield",
    googleChecked,
    googleMatches,
    isOfficialAlgerianDomain: officialDz,
    signalsAr,
    signalsEn,
    summaryAr,
    summaryEn,
  };
}
