import nodemailer from "nodemailer";

export type EmailProviderMode =
  | "gmail_smtp"
  | "custom_smtp"
  | "resend"
  | "cloud_test_smtp";

export interface EmailGatewayStatus {
  configured: boolean;
  provider: EmailProviderMode;
  senderMasked: string | null;
  missingHintAr: string;
  missingHintEn: string;
}

export interface StampedEmailPayload {
  to: string;
  subject: string;
  antiPhishingCode?: string;
  heading: string;
  bodyLines: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  secondaryCtaLabel?: string;
  secondaryCtaUrl?: string;
  locale?: "ar" | "en";
}

export interface SendStampedEmailResult {
  ok: boolean;
  provider: EmailProviderMode;
  messageId: string | null;
  previewUrl: string | null;
  to: string;
  errorCode?: string;
  messageAr: string;
  messageEn: string;
}

interface EtherealCachedAccount {
  user: string;
  pass: string;
  smtpHost: string;
  smtpPort: number;
  secure: boolean;
}

const globalEmailCache = globalThis as unknown as {
  __shieldcodeEtherealAccount?: EtherealCachedAccount;
};

const EMAIL_SIMPLE_REGEX = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,24}$/;

function isPlaceholder(val: string | undefined): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  if (!trimmed) return true;
  return (
    trimmed.includes("your_") ||
    trimmed.includes("your-") ||
    trimmed.includes("replace-with") ||
    trimmed === "re_your_resend_api_key" ||
    trimmed === "yourname@gmail.com" ||
    trimmed === "xxxx xxxx xxxx xxxx"
  );
}

function maskEmailAddress(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  return `${local.slice(0, 2)}•••@${domain}`;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getEmailGatewayStatus(): EmailGatewayStatus {
  const preferred = process.env.EMAIL_PROVIDER?.trim().toLowerCase();

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const hasResend = !isPlaceholder(resendKey) && Boolean(resendKey?.startsWith("re_"));
  const resendFrom =
    !isPlaceholder(process.env.RESEND_FROM_EMAIL) && process.env.RESEND_FROM_EMAIL?.trim()
      ? process.env.RESEND_FROM_EMAIL.trim()
      : "onboarding@resend.dev";

  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPassRaw = process.env.GMAIL_APP_PASSWORD?.trim();
  const gmailPassClean = gmailPassRaw?.replace(/\s+/g, "") ?? "";
  const hasGmail =
    !isPlaceholder(gmailUser) &&
    !isPlaceholder(gmailPassRaw) &&
    /^[a-zA-Z]{16}$/.test(gmailPassClean);

  if (preferred === "resend" && hasResend) {
    return {
      configured: true,
      provider: "resend",
      senderMasked: resendFrom,
      missingHintAr: "",
      missingHintEn: "",
    };
  }

  if (preferred === "gmail" && hasGmail) {
    return {
      configured: true,
      provider: "gmail_smtp",
      senderMasked: maskEmailAddress(gmailUser!),
      missingHintAr: "",
      missingHintEn: "",
    };
  }

  if (hasResend) {
    return {
      configured: true,
      provider: "resend",
      senderMasked: resendFrom,
      missingHintAr: "",
      missingHintEn: "",
    };
  }

  if (hasGmail) {
    return {
      configured: true,
      provider: "gmail_smtp",
      senderMasked: maskEmailAddress(gmailUser!),
      missingHintAr: "",
      missingHintEn: "",
    };
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USERNAME?.trim() || process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASSWORD?.trim();
  if (!isPlaceholder(smtpHost) && !isPlaceholder(smtpUser) && !isPlaceholder(smtpPass)) {
    return {
      configured: true,
      provider: "custom_smtp",
      senderMasked: maskEmailAddress(smtpUser!),
      missingHintAr: "",
      missingHintEn: "",
    };
  }

  return {
    configured: false,
    provider: "cloud_test_smtp",
    senderMasked: null,
    missingHintAr:
      "لم يتم ربط مزوّد إرسال بريد بعد — اختر Resend (بمفتاح واحد re_...) أو Gmail SMTP من الخطوة 1.",
    missingHintEn:
      "No real email provider connected yet — choose Resend (single re_... key) or Gmail SMTP in Step 1.",
  };
}

export function isEmailGatewayConfigured(): boolean {
  return getEmailGatewayStatus().configured;
}

async function getOrCreateCloudTestAccount(): Promise<EtherealCachedAccount> {
  if (globalEmailCache.__shieldcodeEtherealAccount) {
    return globalEmailCache.__shieldcodeEtherealAccount;
  }
  const testAccount = await nodemailer.createTestAccount();
  const cached: EtherealCachedAccount = {
    user: testAccount.user,
    pass: testAccount.pass,
    smtpHost: testAccount.smtp.host,
    smtpPort: testAccount.smtp.port,
    secure: testAccount.smtp.secure,
  };
  globalEmailCache.__shieldcodeEtherealAccount = cached;
  return cached;
}

function buildStampedHtml(payload: StampedEmailPayload): { html: string; text: string } {
  const isAr = (payload.locale ?? "ar") === "ar";
  const dir = isAr ? "rtl" : "ltr";
  const align = isAr ? "right" : "left";
  const code = payload.antiPhishingCode?.trim();

  const stampBlockHtml = code
    ? `
      <div style="margin:20px 0;padding:16px 20px;border-radius:14px;background:#ecfdf5;border:2px solid #0d9488;text-align:center;">
        <div style="font-size:12px;font-weight:700;color:#0f766e;margin-bottom:6px;">
          ${isAr ? "ختم الأمان الشخصي لمكافحة التصيد (Anti-Phishing Code)" : "Your Personal Anti-Phishing Security Stamp"}
        </div>
        <div dir="ltr" style="display:inline-block;padding:6px 16px;border-radius:10px;background:#0d9488;color:#ffffff;font-family:monospace;font-size:20px;font-weight:800;letter-spacing:1px;">
          [${escapeHtml(code)}]
        </div>
        <div style="font-size:11px;color:#47656b;margin-top:8px;">
          ${
            isAr
              ? "تحقق دائماً من تطابق هذا الرمز مع كلمتك السرية المسجلة قبل الضغط على أي زر."
              : "Always verify this code matches your registered secret phrase before clicking any link."
          }
        </div>
      </div>`
    : "";

  const paragraphsHtml = payload.bodyLines
    .map(
      (line) =>
        `<p style="margin:0 0 12px;font-size:15px;line-height:1.7;color:#0b1e23;">${escapeHtml(
          line
        )}</p>`
    )
    .join("");

  const ctasHtml =
    payload.ctaUrl && payload.ctaLabel
      ? `<div style="margin-top:22px;text-align:center;">
          <a href="${escapeHtml(
            payload.ctaUrl
          )}" style="display:inline-block;padding:12px 24px;border-radius:12px;background:#0d9488;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;margin:4px;">
            ${escapeHtml(payload.ctaLabel)}
          </a>
          ${
            payload.secondaryCtaUrl && payload.secondaryCtaLabel
              ? `<a href="${escapeHtml(
                  payload.secondaryCtaUrl
                )}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:#fff1f2;color:#e11d48;border:1px solid #fecdd3;text-decoration:none;font-weight:700;font-size:14px;margin:4px;">
                  ${escapeHtml(payload.secondaryCtaLabel)}
                </a>`
              : ""
          }
        </div>`
      : "";

  const html = `<!DOCTYPE html>
<html lang="${isAr ? "ar" : "en"}" dir="${dir}">
  <body style="margin:0;padding:24px;background:#f4fbfa;font-family:Segoe UI,Tahoma,Arial,sans-serif;direction:${dir};text-align:${align};">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #cbe8e5;border-radius:20px;overflow:hidden;">
      <div style="padding:18px 24px;background:#061820;color:#ecfeff;font-weight:800;font-size:16px;">
        ShieldCode DZ • ${isAr ? "بوابة الحماية الموثقة" : "Verified Security Gateway"}
      </div>
      <div style="padding:24px;">
        <h2 style="margin:0 0 14px;font-size:20px;color:#0b1e23;">${escapeHtml(
          payload.heading
        )}</h2>
        ${stampBlockHtml}
        ${paragraphsHtml}
        ${ctasHtml}
      </div>
      <div style="padding:14px 24px;background:#f4fbfa;border-top:1px solid #cbe8e5;font-size:12px;color:#47656b;text-align:center;">
        ${
          isAr
            ? "محمي بواسطة درع ShieldCode DZ وفق القانون الجزائري 18-07"
            : "Protected by ShieldCode DZ under Algerian Data Protection Law 18-07"
        }
      </div>
    </div>
  </body>
</html>`;

  const textParts = [
    `ShieldCode DZ — ${payload.heading}`,
    ...(code ? [`[Anti-Phishing Stamp: ${code}]`] : []),
    "",
    ...payload.bodyLines,
    ...(payload.ctaUrl ? [`${payload.ctaLabel || "Link"}: ${payload.ctaUrl}`] : []),
    ...(payload.secondaryCtaUrl
      ? [`${payload.secondaryCtaLabel || "Reject"}: ${payload.secondaryCtaUrl}`]
      : []),
  ];

  return { html, text: textParts.join("\r\n") };
}

/**
 * Dispatches a real stamped HTML + Text email over the internet:
 * - Uses Gmail SMTP, Custom SMTP, or Resend when configured.
 * - Automatically falls back to an instant live Cloud SMTP Inbox (`Ethereal Email`)
 *   when no keys are set yet, returning a clickable `previewUrl` so testing NEVER blocks!
 */
export async function sendStampedEmail(
  payload: StampedEmailPayload
): Promise<SendStampedEmailResult> {
  const cleanTo = payload.to.trim().toLowerCase();
  if (!EMAIL_SIMPLE_REGEX.test(cleanTo)) {
    return {
      ok: false,
      provider: "cloud_test_smtp",
      messageId: null,
      previewUrl: null,
      to: cleanTo,
      errorCode: "INVALID_EMAIL",
      messageAr: "يرجى إدخال عنوان بريد إلكتروني صحيح.",
      messageEn: "Please enter a valid recipient email address.",
    };
  }

  const gateway = getEmailGatewayStatus();
  const { html, text } = buildStampedHtml(payload);
  const stampedSubject = payload.antiPhishingCode
    ? `[${payload.antiPhishingCode.trim()}] ${payload.subject}`
    : payload.subject;

  try {
    // 1. Gmail App Password SMTP -> lands directly in recipient's real inbox
    if (gateway.provider === "gmail_smtp") {
      const user = process.env.GMAIL_USER!.trim();
      const pass = process.env.GMAIL_APP_PASSWORD!.trim().replace(/\s+/g, "");
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user, pass },
      });

      const info = await transporter.sendMail({
        from: `"ShieldCode DZ Security" <${user}>`,
        to: cleanTo,
        subject: stampedSubject,
        text,
        html,
      });

      return {
        ok: true,
        provider: "gmail_smtp",
        messageId: info.messageId || null,
        previewUrl: null,
        to: cleanTo,
        messageAr: `تم إرسال البريد الحقيقي المختوم مباشرة إلى صندوق بريد ${cleanTo} عبر Gmail!`,
        messageEn: `Real stamped email delivered directly to ${cleanTo} via Gmail!`,
      };
    }

    // 2. Custom SMTP Relay
    if (gateway.provider === "custom_smtp") {
      const host = process.env.SMTP_HOST!.trim();
      const port = Number(process.env.SMTP_PORT || "587");
      const user = (process.env.SMTP_USERNAME || process.env.SMTP_USER)!.trim();
      const pass = process.env.SMTP_PASSWORD!.trim();
      const fromAddr = process.env.SMTP_FROM_EMAIL?.trim() || `"ShieldCode DZ" <${user}>`;

      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });

      const info = await transporter.sendMail({
        from: fromAddr,
        to: cleanTo,
        subject: stampedSubject,
        text,
        html,
      });

      return {
        ok: true,
        provider: "custom_smtp",
        messageId: info.messageId || null,
        previewUrl: null,
        to: cleanTo,
        messageAr: `تم إرسال البريد المختوم بنجاح إلى ${cleanTo} عبر خادم SMTP!`,
        messageEn: `Stamped email delivered to ${cleanTo} via SMTP!`,
      };
    }

    // 3. Resend HTTPS API
    if (gateway.provider === "resend") {
      const resendKey = process.env.RESEND_API_KEY!.trim();
      const fromEmail =
        !isPlaceholder(process.env.RESEND_FROM_EMAIL) && process.env.RESEND_FROM_EMAIL
          ? process.env.RESEND_FROM_EMAIL.trim()
          : "ShieldCode DZ <onboarding@resend.dev>";

      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [cleanTo],
          subject: stampedSubject,
          html,
          text,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        id?: string;
        message?: string;
      };

      if (!res.ok) {
        const msg = data.message || res.statusText || "Rejected";
        const isTestingRestriction = /only send testing emails to your own email/i.test(msg);
        return {
          ok: false,
          provider: "resend",
          messageId: null,
          previewUrl: null,
          to: cleanTo,
          errorCode: "RESEND_REJECTED",
          messageAr: isTestingRestriction
            ? "في الخطة المجانية لـ Resend (بدون دومين موثّق) يسمح بالإرسال فقط إلى نفس الإيميل المسجّل به حسابك في Resend. استخدم نفس إيميل حسابك في Resend كمستلم."
            : `رفضت Resend الإرسال: ${msg}`,
          messageEn: isTestingRestriction
            ? "Resend free tier (onboarding@resend.dev) can only send to the email address that owns your Resend account. Use that same email as the recipient."
            : `Resend rejected delivery: ${msg}`,
        };
      }

      return {
        ok: true,
        provider: "resend",
        messageId: data.id ?? null,
        previewUrl: null,
        to: cleanTo,
        messageAr: `تم إرسال البريد المختوم بنجاح إلى ${cleanTo} عبر Resend!`,
        messageEn: `Stamped email delivered to ${cleanTo} via Resend!`,
      };
    }

    // 4. Zero-Config Cloud Test SMTP (Ethereal) — works immediately over the internet with 0 keys!
    const cloudAcc = await getOrCreateCloudTestAccount();
    const transporter = nodemailer.createTransport({
      host: cloudAcc.smtpHost,
      port: cloudAcc.smtpPort,
      secure: cloudAcc.secure,
      auth: {
        user: cloudAcc.user,
        pass: cloudAcc.pass,
      },
    });

    const info = await transporter.sendMail({
      from: `"ShieldCode DZ Security" <${cloudAcc.user}>`,
      to: cleanTo,
      subject: stampedSubject,
      text,
      html,
    });

    const previewRaw = nodemailer.getTestMessageUrl(info);
    const previewUrl = typeof previewRaw === "string" ? previewRaw : null;

    return {
      ok: true,
      provider: "cloud_test_smtp",
      messageId: info.messageId || null,
      previewUrl,
      to: cleanTo,
      messageAr:
        "تم إرسال الإيميل المختوم عبر السحابة التجريبية بنجاح! اضغط «فتح الرسالة في صندوق البريد السحابي» أدناه لمشاهدتها، أو اربط Gmail ليصل مباشرة لتطبيق بريدك الشخصي.",
      messageEn:
        "Stamped email sent via instant Cloud SMTP! Click 'Open Delivered Email in Cloud Inbox' below to view it, or connect Gmail below to deliver to real personal inboxes.",
    };
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Email transport error";
    const isBadCreds = /535|BadCredentials|Invalid login|Username and Password not accepted/i.test(raw);
    return {
      ok: false,
      provider: gateway.provider,
      messageId: null,
      previewUrl: null,
      to: cleanTo,
      errorCode: isBadCreds ? "GMAIL_BAD_CREDENTIALS" : "EMAIL_TRANSPORT_FAILED",
      messageAr: isBadCreds
        ? "رفض خادم Gmail بيانات الدخول (535). تأكد من استخدام «كلمة مرور التطبيقات» المكونة من 16 حرفاً إنجليزياً من Google App Passwords وليس كلمة مرور حسابك العادية."
        : "تعذر الاتصال بخادم البريد الإلكتروني. تحقق من اتصال الإنترنت أو إعدادات البريد.",
      messageEn: isBadCreds
        ? "Gmail rejected login (535). Use a 16-letter Google App Password from myaccount.google.com/apppasswords, not your regular password."
        : "Email delivery failed. Verify your internet connection or SMTP credentials.",
    };
  }
}
