import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import {
  SCENE_DURATION,
  TOTAL_FRAMES,
  TRANSITION_FRAMES,
} from "./theme";
import { AnimatedVaultBackground, VideoProgressChrome } from "./components/VaultChrome";
import {
  Scene01Cover,
  Scene02Problem,
  Scene03Solution,
  Scene04Flow,
  Scene05Glassmorphism,
  Scene06Architecture,
} from "./scenes/ScenesPart1";
import {
  Scene07Security,
  Scene08RoutesBanks,
  Scene09UseCases,
  Scene10KPIs,
  Scene11Business,
  Scene12Roadmap,
} from "./scenes/ScenesPart2";

const SCENES = [
  Scene01Cover,
  Scene02Problem,
  Scene03Solution,
  Scene04Flow,
  Scene05Glassmorphism,
  Scene06Architecture,
  Scene07Security,
  Scene08RoutesBanks,
  Scene09UseCases,
  Scene10KPIs,
  Scene11Business,
  Scene12Roadmap,
];

export const PitchVideo: React.FC = () => {
  const globalFrame = useCurrentFrame();

  return (
    <AbsoluteFill>
      {/* Load Cairo Arabic font cleanly with fallback to Segoe UI */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@500;600;700;800&display=swap');
        * { box-sizing: border-box; }
      `}</style>

      {/* Continuous slowly-moving vault grid & ambient teal glow */}
      <AnimatedVaultBackground />

      {/* 12 Animated Scenes with smooth cross-fade transitions */}
      <TransitionSeries>
        {SCENES.map((SceneComponent, idx) => (
          <React.Fragment key={idx}>
            <TransitionSeries.Sequence durationInFrames={SCENE_DURATION}>
              <SceneComponent />
            </TransitionSeries.Sequence>
            {idx < SCENES.length - 1 && (
              <TransitionSeries.Transition
                presentation={fade()}
                timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
              />
            )}
          </React.Fragment>
        ))}
      </TransitionSeries>

      {/* Persistent sleek bottom progress bar + slide counter */}
      <VideoProgressChrome
        globalFrame={globalFrame}
        totalFrames={TOTAL_FRAMES}
        sceneDuration={SCENE_DURATION}
        transitionFrames={TRANSITION_FRAMES}
      />
    </AbsoluteFill>
  );
};
