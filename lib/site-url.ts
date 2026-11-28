/** Resolves canonical public HTTPS URL for SEO metadata, sitemap.xml, and robots.txt. */
export function getPublicSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ];

  for (const raw of candidates) {
    const trimmed = raw?.trim();
    if (!trimmed || trimmed.includes("your-domain.dz") || trimmed.includes("placeholder")) {
      continue;
    }
    try {
      const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      const parsed = new URL(normalized);
      return parsed.origin;
    } catch {
      // try next candidate
    }
  }

  return "https://shieldcode.dz";
}
