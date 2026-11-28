/**
 * ShieldCode DZ Mobile — Design System Tokens
 * Synchronized 1:1 with root `DESIGN.md` ("The Sovereign Telemetry Vault").
 *
 * Rules enforced:
 * - Edahabia Gold (`#d97706`) is reserved strictly for Algérie Poste Edahabia card surfaces & BIN `6280`.
 * - Secondary/muted ink uses hue-harmonized slate-teal (`#47656b` light / `#94b8be` dark), never neutral gray.
 */
export const TOKENS = {
  colors: {
    primary: "#0d9488",
    primaryBright: "#14b8a6",
    primaryDeep: "#0f766e",
    secondaryCyan: "#0891b2",
    secondaryAqua: "#22d3ee",
    edahabiaGold: "#d97706",
    danger: "#e11d48",
    success: "#059669",
    light: {
      canvas: "#f4fbfa",
      surface: "#ffffff",
      elevated: "#eef8f6",
      ink: "#0b1e23",
      muted: "#47656b",
      border: "#cbe8e5",
    },
    dark: {
      canvas: "#020c12",
      surface: "#061820",
      elevated: "#0b2630",
      ink: "#ecfeff",
      muted: "#94b8be",
      border: "#133c48",
    },
  },
  radius: {
    sm: 6,
    md: 10,
    lg: 16,
    card: 20,
    xl: 24,
    pill: 9999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
} as const;

export type ThemePalette = typeof TOKENS.colors.dark | typeof TOKENS.colors.light;
