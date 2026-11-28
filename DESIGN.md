---
name: ShieldCode & SecurePay
description: Algerian Sovereign Anti-Phishing, Edahabia Card Shield, and Biometric Payment Verification System
colors:
  primary: "#0d9488"
  primary-bright: "#14b8a6"
  primary-deep: "#0f766e"
  secondary-cyan: "#0891b2"
  secondary-aqua: "#22d3ee"
  tertiary-amber: "#d97706"
  neutral-canvas-light: "#f4fbfa"
  neutral-surface-light: "#ffffff"
  neutral-ink-light: "#0b1e23"
  neutral-muted-light: "#47656b"
  neutral-border-light: "#cbe8e5"
  neutral-canvas-dark: "#020c12"
  neutral-surface-dark: "#061820"
  neutral-elevated-dark: "#0b2630"
  neutral-ink-dark: "#ecfeff"
  neutral-muted-dark: "#94b8be"
  neutral-border-dark: "#133c48"
  semantic-danger: "#e11d48"
  semantic-success: "#059669"
typography:
  display:
    fontFamily: "Cairo, Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Cairo, Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Cairo, Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Cairo, Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.65
  body-sm:
    fontFamily: "Cairo, Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.5
  caption:
    fontFamily: "Cairo, Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.4
  label:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    fontSize: "0.8125rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "0.02em"
rounded:
  sm: "6px"
  md: "10px"
  lg: "16px"
  card: "20px"
  xl: "24px"
  2xl: "32px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.neutral-surface-light}"
    rounded: "{rounded.lg}"
    padding: "12px 24px"
  button-primary-hover:
    backgroundColor: "{colors.primary-deep}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.neutral-ink-light}"
    rounded: "{rounded.lg}"
    padding: "10px 18px"
  card-surface:
    backgroundColor: "{colors.neutral-surface-light}"
    textColor: "{colors.neutral-ink-light}"
    rounded: "{rounded.xl}"
    padding: "24px"
  sidebar-rail:
    backgroundColor: "{colors.neutral-surface-dark}"
    textColor: "{colors.neutral-ink-dark}"
    rounded: "{rounded.xl}"
    padding: "20px"
    width: "288px"
---

# Design System: ShieldCode & SecurePay

## Overview

**Creative North Star: "The Sovereign Telemetry Vault"**

ShieldCode & SecurePay is an Algerian financial security and anti-phishing command platform built for dual-direction (native Arabic RTL and English LTR) operation. Its visual language rejects generic consumer SaaS tropes in favor of high-trust banking instrumentation: crisp optical borders, frosted obsidian-teal glass rails, tabular cryptographic numerals, and deliberate hierarchical contrast that lets cardholders verify an anti-phishing phrase or complete a biometric selfie check in seconds.

The interface is organized around a two-zone spatial architecture: a **Glassmorphic Command Sidebar** that anchors identity, session verification status, and module switching, paired with an **Interactive Content Workspace** that dedicates full breathing room to active operations (Universal Security Phrase, Edahabia Gold Card Shield, Live Algerian Banking Directory, Protected TechStore Checkout, and the Real-Time Phone Vault Simulator).

**Key Characteristics:**
- **Bilingual Native Architecture:** Seamless Arabic (`dir="rtl"`, `Cairo`) and English (`dir="ltr"`, `Plus Jakarta Sans`) switching with embedded LTR islands for RIB/RIP numbers, masked phone identifiers, and cryptographic hashes.
- **Glassmorphic Command Rail + Fluid Stage:** A persistent frosted glass sidebar (`288px` on desktop) separates navigation and trust telemetry from the interactive workspace canvas.
- **Zero-Decoration Authority:** Solid high-contrast headings (no gradient text, no decorative eyebrow kickers, no emoji substitutes for vector icons) paired with purposeful 2-layer structural elevation.
- **Hardware-Synthesized Motion:** Transform and opacity transitions (`180ms–220ms cubic-bezier(0.16, 1, 0.3, 1)`) and purposeful vault confirmations that respect `prefers-reduced-motion`.

## Colors

The palette pairs deep sovereign teal and Algerian postal amber-gold accents against high-contrast mineral slate and obsidian-teal surfaces.

### Primary
- **Sovereign Teal** (`#0d9488`): Primary action fills, active sidebar rail indicators, and verified cryptographic state badges in light mode.
- **Luminous Mint Teal** (`#14b8a6`): Primary interactive accent and focus ring highlight in dark mode (`#020c12` canvas).
- **Deep Vault Teal** (`#0f766e`): Hover and active pressed state for primary controls.

### Secondary
- **Telemetry Cyan** (`#0891b2`): Secondary interactive accents, interbank CIB indicators, and secure link verification highlights.
- **Signal Aqua** (`#22d3ee`): High-contrast dark-mode code readouts, focus outlines, and active telemetry pulses.

### Tertiary
- **Edahabia Postal Gold** (`#d97706`): Dedicated exclusively to Algérie Poste Edahabia card identification (BIN `6280`), postal RIP badges, and gold metallic card chrome.

### Neutral
- **Mineral Alabaster Canvas** (`#f4fbfa`): Root light-mode background with subtle teal warmth that prevents stark white glare.
- **Pure Vault Sheet** (`#ffffff`): Light-mode card and modal surfaces.
- **Deep Harbor Ink** (`#0b1e23`): Primary body and heading typography in light mode (`>14:1` contrast against `#ffffff`).
- **Muted Slate Teal** (`#47656b`): Secondary descriptions and metadata in light mode (`>5.5:1` contrast).
- **Soft Mineral Border** (`#cbe8e5`): Hairline (`1px`) structural dividers in light mode.
- **Obsidian Harbor Canvas** (`#020c12`): Root dark-mode background engineered for OLED contrast.
- **Abyssal Vault Surface** (`#061820`): Primary card, sidebar, and modal container background in dark mode.
- **Elevated Harbor Slate** (`#0b2630`): Secondary control fills, hover states, and chip backgrounds in dark mode.
- **Ice Cyan Ink** (`#ecfeff`): Primary dark-mode foreground typography (`>15:1` contrast against `#061820`).
- **Mist Teal Muted** (`#94b8be`): Secondary copy and supporting labels in dark mode (`>6.2:1` contrast).
- **Submerged Teal Border** (`#133c48`): Structural `1px` borders in dark mode.

### Named Rules
**The Edahabia Gold Reservation Rule.** Tertiary amber-gold (`#d97706`) is reserved strictly for Algérie Poste Edahabia card surfaces, BIN `6280` badges, and star ratings. Never dilute it as a generic warning or decorative background.

**The Tinted Secondary Ink Rule.** Secondary and muted text on teal-tinted surfaces always uses hue-harmonized slate-teal (`#47656b` in light mode, `#94b8be` in dark mode)—never neutral gray—preserving at least `4.5:1` contrast.

## Typography

**Display Font:** Cairo (Arabic RTL) / Plus Jakarta Sans (English LTR) (`ui-sans-serif, system-ui, sans-serif` fallback)
**Body Font:** Cairo (Arabic RTL) / Plus Jakarta Sans (English LTR)
**Label/Mono Font:** System Monospace (`ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`)

**Character:** Punchy, geometric, and authoritative. Body copy defaults to medium weight (`500`) for crisp legibility across dense Arabic vowel marks and banking tables, while headings use extra-bold (`800`) weight with tight negative tracking (`-0.025em`) instead of decorative color gradients.

### Hierarchy
- **Display** (`800` weight, `2.75rem`, `1.15` line-height, `-0.025em` tracking): Workspace hero headline and primary security state titles.
- **Headline** (`800` weight, `1.875rem`, `1.2` line-height, `-0.02em` tracking): Module section headers and financial KPI readouts.
- **Title** (`700` weight, `1.25rem`, `1.35` line-height, `-0.01em` tracking): Card titles, modal headers, and bank institution names.
- **Body** (`500` weight, `1rem`, `1.65` line-height, max measure `68ch`): Explanatory copy, transaction alerts, and security guidance.
- **Label** (`700` weight, `0.8125rem`, `1.4` line-height, `0.02em` tracking, `tabular-nums`): RIB/RIP 20-digit identifiers, masked card numbers (`6280••••4821`), DZD prices, and OTP codes.

### Named Rules
**The Self-Sufficient Heading Rule.** Headings never carry an uppercase kicker or eyebrow label above them. The heading states the section's purpose directly in solid high-contrast ink.

**The Tabular Financial Numerals Rule.** Every price in Algerian Dinars (`د.ج` / `DZD`), 20-digit RIP/RIB number, OTP code, and timestamp enforces `font-variant-numeric: tabular-nums` so digits align vertically across rows.

## Layout

The platform uses a **Two-Zone Command Architecture** (`min-h-screen` flex/grid shell above the animated `.grid-background` layer):

1. **Glassmorphic Command Sidebar (`288px` fixed/sticky width on `lg:` viewports and up):**
   - Docked to the reading start edge (`inline-start`, right side in Arabic RTL, left side in English LTR).
   - Houses the brand mark, verified session badge (`+213` and email status), interactive module switcher (All Modules vs. focused single-module workspace), quick security portal links (`/developer`, `/go/:hash`, `/verify`, `/admin`), and global environment controls (Theme, Language, Cart).
   - Collapses on `<1024px` viewports into a frosted sticky top bar with a horizontally scrollable module switcher strip featuring `44px` minimum touch targets.
2. **Interactive Content Workspace (`flex-1 min-w-0`):**
   - Top workspace status bar displaying the active workspace view mode, live encryption status, and quick filter pills allowing instant switching between **Unified View (العرض الشامل)** and **Focused Workspace View (تركيز القسم)** without page reloads.
   - Main stage container (`max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8`) with a consistent `24px` (`1.5rem`) card grid gap and `48px` (`3rem`) vertical module rhythm.

## Elevation & Depth

Depth is communicated through **translucent glass layering and two-layer directional shadows** rather than heavy drop-shadow halos. Every elevated surface combines a `1px` structural border (`#cbe8e5` in light mode, `#133c48` in dark mode) with an offset ambient shadow.

### Shadow Vocabulary
- **Retina Card** (`box-shadow: 0 1px 2px rgba(2, 12, 18, 0.06), 0 8px 20px -6px rgba(13, 148, 136, 0.14)`): Standard resting elevation for product cards, bank directory rows, and workspace panels.
- **Retina Glass** (`box-shadow: 0 2px 6px rgba(2, 12, 18, 0.07), 0 14px 30px -10px rgba(13, 148, 136, 0.16)`): Applied to the Glassmorphic Command Sidebar and sticky workspace header bar.
- **Retina Glow** (`box-shadow: 0 2px 6px rgba(2, 12, 18, 0.14), 0 10px 22px -6px rgba(20, 184, 166, 0.34)`): Reserved for primary CTA buttons and active security shield emblems.

### Named Rules
**The Offset-Only Depth Rule.** Every shadow carries a vertical offset (`y >= 1px`). Zero-offset neon halos are prohibited; focus states use a crisp `2px` solid ring (`#14b8a6` / `#22d3ee`) with a `2px` offset.

## Shapes

The form language balances approachable geometric precision with banking durability:
- **Workspace Panels & Modals:** `24px` (`1.5rem`) outer radius with `1px` full perimeter borders.
- **Interactive Controls & Sidebar Items:** `12px` to `16px` radius for buttons, inputs, and navigation rail items.
- **Status Pills & Cryptographic Chips:** Full capsule radius (`9999px`) for live status indicators and `10px` radius for copyable account chips.
- **Full-Perimeter Borders Only:** Containers use complete `1px` borders around all four edges; single-sided accent bars on rounded containers are prohibited.

## Components

### Buttons
- **Shape:** Rounded rectangle (`12px` to `16px` radius) with a minimum touch height of `44px` (`2.75rem`).
- **Primary:** Multi-stop sovereign teal fill (`#0f766e` to `#0891b2`) or solid `#0d9488`, `#ffffff` bold (`700`) text, `12px 24px` padding, and `shadow-retina-glow`.
- **Hover / Focus:** Translates `2px` upward on GPU (`transform: translate3d(0, -2px, 0)`), scales to `0.98` on active press, and shows a `2px` `#14b8a6` focus-visible ring.
- **Secondary / Ghost:** Transparent or subtle surface tint (`#e6f7f5` light / `#0b2630` dark) with a `1px` border (`#cbe8e5` / `#133c48`).

### Chips
- **Style:** Compact rounded-lg (`10px` radius) or capsule (`9999px`) containers with `1px` border and tabular monospace text.
- **State:** Copyable test-account chips swap their trailing `Copy` vector icon for an emerald `Check` icon for `2000ms` on activation.

### Cards / Containers
- **Corner Style:** `20px` to `24px` border radius.
- **Background:** Frosted pure white (`rgba(255, 255, 255, 0.92)`) in light mode; abyssal vault teal (`rgba(6, 24, 32, 0.88)`) in dark mode with `backdrop-filter: blur(12px)`.
- **Shadow Strategy:** `Retina Card` at rest, elevating smoothly on interactive product cards.
- **Border:** `1px solid` full perimeter (`#cbe8e5` light / `#133c48` dark).
- **Internal Padding:** `24px` (`1.5rem`) standard; `32px` (`2rem`) on hero and checkout modal containers.

### Inputs / Fields
- **Style:** `48px` height, `16px` radius, `1px` to `2px` border (`#cbe8e5` light / `#133c48` dark), high-contrast background (`#ffffff` light / `#031017` dark).
- **Focus:** Border shifts to `#0d9488` (light) or `#22d3ee` (dark) with an ambient offset shadow.

### Navigation (Glassmorphic Command Sidebar)
- **Style:** `288px` sticky frosted glass vertical rail (`backdrop-filter: blur(16px)`) with grouped navigation sections: Workspace Modules, Live Portals, and Session Telemetry.
- **States:** Inactive items use muted slate-teal ink (`#47656b` / `#94b8be`); active module items receive a tinted teal surface (`rgba(13, 148, 136, 0.14)`), `#0f766e` / `#ecfeff` bold ink, and a glowing `1px` teal perimeter ring.
- **Mobile Treatment:** Sticky glass top header + horizontal touch-friendly module pill bar (`min-h-[44px]` buttons).

### Signature Component: Biometric Checkout & Anti-Phishing Modal
- **Character:** A self-contained 3-step verification vault (Payment Method Selection -> Live WebRTC Selfie Capture -> Secret Anti-Phishing Phrase Confirmation) rendered on a `24px`-radius frosted card with vector provider badges for Edahabia, BaridiMob, CIB/ECCP, and RedotPay.

## Do's and Don'ts

### Do:
- **Do** keep all navigation and workspace module switching anchored in the Glassmorphic Command Sidebar so the main stage remains uncluttered.
- **Do** enforce `dir="ltr"` and `tabular-nums` on every Algerian RIP/RIB account number, masked card number (`6280••••4821`), and phone number (`+213`).
- **Do** maintain at least `44px × 44px` hit areas on all interactive buttons, sidebar links, and copyable account chips.
- **Do** theme browser chrome surfaces (`::selection`, custom scrollbars, `caret-color`, and `:focus-visible` outlines) with `#0d9488` / `#14b8a6`.
- **Do** keep `Permissions-Policy: camera=(self)` active so the WebRTC biometric selfie modal works reliably.

### Don't:
- **Don't** place uppercase eyebrow/kicker labels above section headings; let the `800`-weight heading speak directly.
- **Don't** use `bg-clip-text text-transparent` gradient fills on headings; use solid high-contrast foreground ink (`#0b1e23` light / `#ecfeff` dark).
- **Don't** use raw emoji glyphs (`📸`, `📮`, `🏦`) as UI icons in navigation, buttons, or modals; use consistent `2px`-stroke Lucide/SVG vector icons.
- **Don't** nest cards inside cards with competing borders and shadows; group sub-items with subtle background tints or `1px` dividers.
- **Don't** use single-sided accent borders (`border-l-4` / `border-s-4`) on rounded boxes.
