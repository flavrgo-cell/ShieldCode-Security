import { NextResponse } from "next/server";
import { getDbHealthStatus } from "@/lib/supabase/db";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
  "X-Content-Type-Options": "nosniff",
};

function isNonDefaultSecret(
  value: string | undefined,
  knownDefault: string
): boolean {
  const trimmed = value?.trim();
  if (!trimmed) return false;
  if (trimmed === knownDefault) return false;
  if (
    trimmed.includes("replace-with") ||
    trimmed.includes("your-") ||
    trimmed.includes("placeholder")
  ) {
    return false;
  }
  return trimmed.length >= 16;
}

function isResendConfigured(): boolean {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return false;
  if (key.includes("your_resend") || key.includes("replace-with")) return false;
  return true;
}

function isServiceRoleConfigured(): boolean {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key) return false;
  if (key.includes("your-supabase") || key.includes("placeholder")) return false;
  return true;
}

/**
 * GET /api/v1/health/db
 * Production healthcheck endpoint reporting database connectivity, live vs sandbox mode,
 * check latency, and non-sensitive readiness indicators without exposing any secrets.
 */
export async function GET() {
  const startedAt = Date.now();
  const timestamp = new Date().toISOString();
  const environment = process.env.NODE_ENV || "development";

  try {
    const dbStatus = await getDbHealthStatus();
    const latencyMs = Math.max(0, Date.now() - startedAt);

    const dbMode: "live" | "sandbox" =
      dbStatus.mode === "supabase" && dbStatus.connected ? "live" : "sandbox";

    const isDegraded = dbStatus.configured && !dbStatus.connected;
    const overallStatus: "ok" | "degraded" = isDegraded ? "degraded" : "ok";
    const dbCheckStatus: "pass" | "warn" | "fail" =
      dbMode === "live" ? "pass" : isDegraded ? "fail" : "warn";

    const customSecretsConfigured =
      isNonDefaultSecret(
        process.env.VAULT_MASTER_KEY_HEX,
        "shieldcode_vault_master_key_2026"
      ) &&
      isNonDefaultSecret(
        process.env.EDAHABIA_HMAC_KEY,
        "shieldcode_edahabia_dz_salt_2026"
      );

    return NextResponse.json(
      {
        status: overallStatus,
        service: "shieldcode-api",
        timestamp,
        environment,
        db_mode: dbMode,
        latency_ms: latencyMs,
        checks: {
          database: {
            status: dbCheckStatus,
            mode: dbMode,
            configured: dbStatus.configured,
            connected: dbStatus.connected,
            latency_ms: latencyMs,
          },
          readiness: {
            custom_secrets_configured: customSecretsConfigured,
            service_role_configured: isServiceRoleConfigured(),
            email_configured: isResendConfigured(),
          },
        },
        // Backward-compatible fields consumed by UI dashboards (never leak raw DB/network error strings)
        configured: dbStatus.configured,
        connected: dbStatus.connected,
        mode: dbStatus.mode,
        ...("tables" in dbStatus && dbStatus.tables
          ? { tables: dbStatus.tables }
          : {}),
        ...(isDegraded
          ? { error_code: "DATABASE_UNREACHABLE_OR_UNMIGRATED" }
          : {}),
        migration_file: dbStatus.migration_file,
        message_ar: dbStatus.message_ar,
        message_en: dbStatus.message_en,
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      }
    );
  } catch {
    const latencyMs = Math.max(0, Date.now() - startedAt);

    return NextResponse.json(
      {
        status: "degraded",
        service: "shieldcode-api",
        timestamp,
        environment,
        db_mode: "sandbox",
        latency_ms: latencyMs,
        checks: {
          database: {
            status: "fail",
            mode: "sandbox",
            configured: false,
            connected: false,
            latency_ms: latencyMs,
          },
        },
        configured: false,
        connected: false,
        mode: "sandbox",
        error_code: "HEALTHCHECK_FALLBACK",
        migration_file: "scripts/002_algerian_institutions_and_accounts.sql",
        message_ar:
          "تعذر فحص قاعدة البيانات حالياً — الخادم يعمل بالوضع الاحتياطي الآمن.",
        message_en:
          "Database health probe encountered an unexpected error — running in safe sandbox fallback.",
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      }
    );
  }
}

/**
 * HEAD /api/v1/health/db
 * Lightweight liveness probe for external uptime monitors and load balancers.
 */
export async function HEAD() {
  return new NextResponse(null, {
    status: 200,
    headers: NO_STORE_HEADERS,
  });
}
