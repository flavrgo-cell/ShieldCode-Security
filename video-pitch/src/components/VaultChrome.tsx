import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT_AR, FONT_MONO, TOTAL_SCENES } from "../theme";

// Slowly drifting animated geometric vault grid + breathing ambient teal glows
export const AnimatedVaultBackground: React.FC = () => {
  const frame = useCurrentFrame();
  const driftX = (frame * 0.35) % 64;
  const driftY = (frame * 0.22) % 64;
  const glowPulse = 0.14 + Math.sin(frame * 0.025) * 0.04;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, overflow: "hidden" }}>
      {/* Slowly moving precision grid */}
      <div
        style={{
          position: "absolute",
          inset: -64,
          backgroundImage: `
            linear-gradient(to right, rgba(19, 60, 72, 0.24) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(19, 60, 72, 0.24) 1px, transparent 1px)
          `,
          backgroundSize: "64px 64px",
          transform: `translate3d(${driftX}px, ${driftY}px, 0)`,
        }}
      />
      {/* Vertical fade mask */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(2,12,18,0.05) 0%, rgba(2,12,18,0.55) 65%, rgba(2,12,18,0.92) 100%)",
        }}
      />
      {/* Ambient Sovereign Teal glow top-right */}
      <div
        style={{
          position: "absolute",
          top: -180,
          right: -120,
          width: 920,
          height: 920,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(13, 148, 136, ${glowPulse}) 0%, rgba(2,12,18,0) 70%)`,
        }}
      />
      {/* Ambient Telemetry Cyan glow bottom-left */}
      <div
        style={{
          position: "absolute",
          bottom: -220,
          left: -140,
          width: 860,
          height: 860,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(8, 145, 178, ${glowPulse * 0.9}) 0%, rgba(2,12,18,0) 70%)`,
        }}
      />
    </AbsoluteFill>
  );
};

// Reusable smooth Fade + Slide entrance wrapper (GPU translate3d + opacity only)
export const FadeSlide: React.FC<{
  delay?: number;
  direction?: "up" | "right" | "left" | "none";
  distance?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ delay = 0, direction = "up", distance = 28, style, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: { damping: 18, stiffness: 120, mass: 0.8 },
  });

  const opacity = interpolate(progress, [0, 1], [0, 1]);
  const offset = interpolate(progress, [0, 1], [distance, 0]);

  let transform = "none";
  if (direction === "up") transform = `translate3d(0, ${offset}px, 0)`;
  else if (direction === "right") transform = `translate3d(${offset}px, 0, 0)`;
  else if (direction === "left") transform = `translate3d(${-offset}px, 0, 0)`;

  return (
    <div style={{ opacity, transform, ...style }}>
      {children}
    </div>
  );
};

// Glassmorphic Card adhering to DESIGN.md (full 1px perimeter border, no accent stripes)
export const GlassCard: React.FC<{
  borderColor?: string;
  bg?: string;
  padding?: string | number;
  radius?: number;
  glow?: boolean;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({
  borderColor = COLORS.border,
  bg = COLORS.surfaceGlass,
  padding = 26,
  radius = 22,
  glow = false,
  style,
  children,
}) => (
  <div
    style={{
      background: bg,
      border: `1.5px solid ${borderColor}`,
      borderRadius: radius,
      padding,
      boxShadow: glow
        ? `0 6px 28px rgba(2, 12, 18, 0.55), 0 0 28px rgba(20, 184, 166, 0.22)`
        : `0 8px 24px rgba(2, 12, 18, 0.48)`,
      backdropFilter: "blur(14px)",
      boxSizing: "border-box",
      ...style,
    }}
  >
    {children}
  </div>
);

// Circular Icon Badge (consistent visual motif)
export const IconBadge: React.FC<{
  color?: string;
  bg?: string;
  size?: number;
  children: React.ReactNode;
}> = ({ color = COLORS.teal, bg = COLORS.elevated, size = 60, children }) => (
  <div
    style={{
      width: size,
      height: size,
      minWidth: size,
      borderRadius: "50%",
      backgroundColor: bg,
      border: `2px solid ${color}`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color,
      boxShadow: `0 4px 16px rgba(2, 12, 18, 0.45)`,
    }}
  >
    {children}
  </div>
);

// Isolated LTR Token inside RTL Arabic prose (rtl-saas-architect rule!)
export const Ltr: React.FC<{
  mono?: boolean;
  color?: string;
  bold?: boolean;
  children: React.ReactNode;
}> = ({ mono = false, color, bold, children }) => (
  <span
    dir="ltr"
    style={{
      display: "inline-block",
      unicodeBidi: "isolate",
      fontFamily: mono ? FONT_MONO : FONT_AR,
      fontVariantNumeric: "tabular-nums",
      color,
      fontWeight: bold ? 700 : undefined,
    }}
  >
    {children}
  </span>
);

// Animated Numeric Counter (tabular-nums)
export const AnimatedCounter: React.FC<{
  target: number;
  delay?: number;
  durationFrames?: number;
  prefix?: string;
  suffix?: string;
  color?: string;
  fontSize?: number;
}> = ({
  target,
  delay = 18,
  durationFrames = 65,
  prefix = "",
  suffix = "",
  color = COLORS.teal,
  fontSize = 76,
}) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [delay, delay + durationFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // Ease out cubic
  const eased = 1 - Math.pow(1 - progress, 3);
  const current = Math.round(eased * target);

  return (
    <span
      dir="ltr"
      style={{
        display: "inline-block",
        fontSize,
        fontWeight: 800,
        color,
        fontVariantNumeric: "tabular-nums",
        lineHeight: 1.05,
        letterSpacing: "-0.02em",
      }}
    >
      {prefix}
      {current}
      {suffix}
    </span>
  );
};

// Consistent RTL Slide Header (Self-Sufficient Heading Rule from DESIGN.md)
export const SlideHeader: React.FC<{
  title: React.ReactNode;
  subtitle: React.ReactNode;
}> = ({ title, subtitle }) => (
  <FadeSlide delay={0} direction="up" distance={20} style={{ marginBottom: 34 }}>
    <h1
      style={{
        margin: 0,
        fontSize: 44,
        fontWeight: 800,
        color: COLORS.ink,
        lineHeight: 1.2,
        letterSpacing: "-0.015em",
      }}
    >
      {title}
    </h1>
    <p
      style={{
        margin: "10px 0 0 0",
        fontSize: 22,
        fontWeight: 500,
        color: COLORS.muted,
        lineHeight: 1.45,
      }}
    >
      {subtitle}
    </p>
  </FadeSlide>
);

// Sleek Persistent Bottom Progress Bar + Slide Number Overlay
export const VideoProgressChrome: React.FC<{
  globalFrame: number;
  totalFrames: number;
  sceneDuration: number;
  transitionFrames: number;
}> = ({ globalFrame, totalFrames, sceneDuration, transitionFrames }) => {
  const step = sceneDuration - transitionFrames;
  const currentSlide = Math.min(TOTAL_SCENES, Math.max(1, Math.floor(globalFrame / step) + 1));
  const pct = Math.min(100, Math.max(0, (globalFrame / totalFrames) * 100));

  return (
    <div
      dir="rtl"
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        padding: "0 76px 26px 76px",
        fontFamily: FONT_AR,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 12,
        }}
      >
        <div style={{ fontSize: 16, fontWeight: 600, color: COLORS.dim }}>
          <Ltr color={COLORS.teal} bold>ShieldCode &amp; SecurePay</Ltr>
          <span style={{ margin: "0 10px", opacity: 0.5 }}>|</span>
          <span>الدرع السيادي للاتصالات والمدفوعات المالية في الجزائر</span>
        </div>

        <div
          dir="ltr"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontFamily: FONT_MONO,
            fontSize: 17,
            fontWeight: 700,
            color: COLORS.aqua,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <span>{String(currentSlide).padStart(2, "0")}</span>
          <span style={{ color: COLORS.dim }}>/</span>
          <span style={{ color: COLORS.muted }}>{String(TOTAL_SCENES).padStart(2, "0")}</span>
        </div>
      </div>

      {/* Sleek Progress Track */}
      <div
        style={{
          width: "100%",
          height: 5,
          backgroundColor: "rgba(19, 60, 72, 0.65)",
          borderRadius: 999,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background: `linear-gradient(90deg, ${COLORS.tealDeep} 0%, ${COLORS.teal} 60%, ${COLORS.aqua} 100%)`,
            borderRadius: 999,
            boxShadow: "0 0 12px rgba(34, 211, 238, 0.55)",
          }}
        />
      </div>
    </div>
  );
};

// Standard RTL Scene Container
export const SceneShell: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => (
  <AbsoluteFill
    dir="rtl"
    style={{
      fontFamily: FONT_AR,
      color: COLORS.ink,
      padding: "56px 76px 96px 76px",
      boxSizing: "border-box",
    }}
  >
    {children}
  </AbsoluteFill>
);
