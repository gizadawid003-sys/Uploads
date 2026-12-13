import type React from "react";
import { Audio } from "@remotion/media";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import {
  AbsoluteFill,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { fontFamily } from "./primitives";
import {
  CalendarScene,
  GraphScene,
  HookScene,
  MathsScene,
  OutroScene,
  PriorityScene,
} from "./scenes";
import {
  SCENE_DURATIONS,
  TIMELINE,
  TOTAL_FRAMES,
  TRANSITION,
} from "./timeline";

// Scene lengths come from voiceover.json (scripts/make_voiceover.py): each scene
// ends on a beat of the background sound, so every cut hits the music.
export const GLOW_DURATION = TOTAL_FRAMES;
const BEATS: number[] = TIMELINE.beats;
const CUTS: number[] = TIMELINE.sceneOrder
  .slice(1)
  .map((s) => (TIMELINE.sceneStarts as Record<string, number>)[s]);

export type GlowProps = { readonly withMusic: boolean };

/** Small zoom punch on every beat, bigger on every 4th. */
const BeatPunch: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  let idx = -1;
  for (let i = 0; i < BEATS.length && BEATS[i] <= frame; i++) idx = i;
  const since = idx < 0 ? 999 : frame - BEATS[idx];
  const amp = idx % 4 === 0 ? 0.03 : 0.014;
  return (
    <AbsoluteFill style={{ scale: 1 + amp * Math.exp(-since / 3.2) }}>
      {children}
    </AbsoluteFill>
  );
};

/** White flash right on each scene cut. */
const CutFlash: React.FC = () => {
  const frame = useCurrentFrame();
  const since = Math.min(...CUTS.map((c) => (frame >= c ? frame - c : 999)));
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#fff",
        opacity: since < 10 ? 0.3 * Math.exp(-since / 2.5) : 0,
        pointerEvents: "none",
      }}
    />
  );
};

/** Handle watermark: bottom-right on 16:9; top-centre on 9:16 (clear of TikTok's buttons). */
const Watermark: React.FC = () => {
  const { width, height } = useVideoConfig();
  const vertical = height > width;
  return (
    <div
      style={{
        position: "absolute",
        ...(vertical
          ? { top: 236, left: 0, right: 0, textAlign: "center" as const }
          : { right: 60, bottom: 44 }),
        fontFamily,
        fontWeight: 700,
        fontSize: vertical ? 22 : 18,
        letterSpacing: "0.2em",
        color: "rgba(255,255,255,0.4)",
      }}
    >
      @SHOWUPANYWAY
    </div>
  );
};

export const GlowVideo: React.FC<GlowProps> = ({ withMusic }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <BeatPunch>
        <TransitionSeries name="Scenes">
          <TransitionSeries.Sequence
            name="Hook"
            durationInFrames={SCENE_DURATIONS.hook}
          >
            <HookScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition
            presentation={fade()}
            timing={linearTiming({ durationInFrames: TRANSITION })}
          />
          <TransitionSeries.Sequence
            name="Expectation vs reality"
            durationInFrames={SCENE_DURATIONS.graph}
          >
            <GraphScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition
            presentation={fade()}
            timing={linearTiming({ durationInFrames: TRANSITION })}
          />
          <TransitionSeries.Sequence
            name="The maths"
            durationInFrames={SCENE_DURATIONS.maths}
          >
            <MathsScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition
            presentation={fade()}
            timing={linearTiming({ durationInFrames: TRANSITION })}
          />
          <TransitionSeries.Sequence
            name="Priority list"
            durationInFrames={SCENE_DURATIONS.priority}
          >
            <PriorityScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition
            presentation={fade()}
            timing={linearTiming({ durationInFrames: TRANSITION })}
          />
          <TransitionSeries.Sequence
            name="Calendar"
            durationInFrames={SCENE_DURATIONS.calendar}
          >
            <CalendarScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition
            presentation={fade()}
            timing={linearTiming({ durationInFrames: TRANSITION })}
          />
          <TransitionSeries.Sequence
            name="Outro"
            durationInFrames={SCENE_DURATIONS.outro}
          >
            <OutroScene />
          </TransitionSeries.Sequence>
        </TransitionSeries>
      </BeatPunch>
      <CutFlash />
      {CUTS.map((c) => (
        <Sequence key={c} name="Cut whoosh" from={c - 9} layout="none">
          <Audio src={staticFile("whoosh.wav")} volume={0.3} />
        </Sequence>
      ))}
      {/* Default sound (public/sound/default-sound.wav), pre-ducked by scripts/make_bed.py */}
      {withMusic ? (
        <Audio
          name="Sound"
          src={staticFile("bed.wav")}
          volume={0.85}
          durationInFrames={GLOW_DURATION}
        />
      ) : null}
      <Watermark />
    </AbsoluteFill>
  );
};
