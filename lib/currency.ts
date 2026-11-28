export type SupportedLocale = "ar" | "en";

const DZD_FORMATTER_CACHE = new Map<string, Intl.NumberFormat>();

/**
 * Global Algerian Dinar (DZD) currency formatter strictly backed by `Intl.NumberFormat`
 * locked to `currency: "DZD"`.
 *
 * Examples:
 * - `formatDzd(15000, "ar")` -> `"15,000 د.ج"`
 * - `formatDzd(15000, "en")` -> `"15,000 DZD"`
 */
export function formatDzd(
  amount: number,
  locale: SupportedLocale = "ar",
  options?: {
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
  }
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const minFrac = options?.minimumFractionDigits ?? 0;
  const maxFrac = options?.maximumFractionDigits ?? 0;

  // Cache Intl.NumberFormat instances locked to the Algerian Dinar (DZD)
  const intlLocale = locale === "ar" ? "ar-DZ-u-nu-latn" : "en-DZ";
  const cacheKey = `${intlLocale}:${minFrac}:${maxFrac}`;
  let formatter = DZD_FORMATTER_CACHE.get(cacheKey);
  if (!formatter) {
    formatter = new Intl.NumberFormat(intlLocale, {
      style: "currency",
      currency: "DZD",
      minimumFractionDigits: minFrac,
      maximumFractionDigits: maxFrac,
    });
    DZD_FORMATTER_CACHE.set(cacheKey, formatter);
  }

  let numericOnly = "";
  for (const part of formatter.formatToParts(safeAmount)) {
    if (
      part.type === "minusSign" ||
      part.type === "integer" ||
      part.type === "decimal" ||
      part.type === "fraction"
    ) {
      numericOnly += part.value;
    } else if (part.type === "group") {
      numericOnly += ",";
    }
  }

  return locale === "ar" ? `${numericOnly} د.ج` : `${numericOnly} DZD`;
}
