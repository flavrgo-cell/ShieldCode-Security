// Exact Design Tokens from DESIGN.md ("The Sovereign Telemetry Vault")
export const COLORS = {
  bg: "#020C12",           // Obsidian Harbor Canvas
  surface: "#061820",      // Abyssal Vault Surface
  surfaceGlass: "rgba(6, 24, 32, 0.84)",
  elevated: "#0B2630",     // Elevated Harbor Slate
  elevatedGlass: "rgba(11, 38, 48, 0.88)",
  border: "#133C48",       // Submerged Teal Border
  borderBright: "#1A5363",
  teal: "#14B8A6",         // Luminous Mint Teal
  tealDeep: "#0D9488",     // Sovereign Teal
  cyan: "#0891B2",         // Telemetry Cyan
  aqua: "#22D3EE",         // Signal Aqua
  gold: "#D97706",         // Edahabia Postal Gold (STRICTLY for Edahabia BIN 6280)
  goldSoft: "#F59E0B",
  ink: "#ECFEFF",          // Ice Cyan Ink
  muted: "#94B8BE",        // Mist Teal Muted
  dim: "#648990",
  danger: "#E11D48",
  dangerBg: "rgba(31, 10, 18, 0.90)",
  success: "#10B981",
  successBg: "rgba(5, 34, 29, 0.90)",
  white: "#FFFFFF",
} as const;

export const FONT_AR = "'Cairo', 'Segoe UI', 'Tahoma', sans-serif";
export const FONT_MONO = "'Consolas', 'Menlo', ui-monospace, monospace";

export const FPS = 60;
export const WIDTH = 1920;
export const HEIGHT = 1080;

// 12 scenes x 6.0s each (360 frames), with 15-frame (0.25s) smooth transitions between them
// Total duration = 12 * 360 - 11 * 15 = 4320 - 165 = 4155 frames = 69.25 seconds!
export const SCENE_DURATION = 360; // 6 seconds per scene at 60fps
export const TRANSITION_FRAMES = 15; // 0.25s crisp transition
export const TOTAL_SCENES = 12;
export const TOTAL_FRAMES = TOTAL_SCENES * SCENE_DURATION - (TOTAL_SCENES - 1) * TRANSITION_FRAMES;
