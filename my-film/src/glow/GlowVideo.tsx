import { Audio } from "@remotion/media";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, staticFile } from "remotion";
import { fontFamily } from "./primitives";
import {
  CalendarScene,
  GraphScene,
  HookScene,
  MathsScene,
  OutroScene,
  PriorityScene,
} from "./scenes";
import { SCENE_DURATIONS, TOTAL_FRAMES, TRANSITION } from "./timeline";

// Scene lengths come from voiceover.json (written by scripts/make_voiceover.py),
// so each scene is as long as its narration plus a short tail.
export const GLOW_DURATION = TOTAL_FRAMES;

export const GlowVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <TransitionSeries name="Scenes">
        <TransitionSeries.Sequence name="Hook" durationInFrames={SCENE_DURATIONS.hook}>
          <HookScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />
        <TransitionSeries.Sequence name="Expectation vs reality" durationInFrames={SCENE_DURATIONS.graph}>
          <GraphScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />
        <TransitionSeries.Sequence name="The maths" durationInFrames={SCENE_DURATIONS.maths}>
          <MathsScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />
        <TransitionSeries.Sequence name="Priority list" durationInFrames={SCENE_DURATIONS.priority}>
          <PriorityScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />
        <TransitionSeries.Sequence name="Calendar" durationInFrames={SCENE_DURATIONS.calendar}>
          <CalendarScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />
        <TransitionSeries.Sequence name="Outro" durationInFrames={SCENE_DURATIONS.outro}>
          <OutroScene />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      {/* Theme is pre-ducked under the narrator by scripts/make_theme.py */}
      <Audio name="Theme" src={staticFile("theme.wav")} volume={0.6} durationInFrames={GLOW_DURATION} />
      <div
        style={{
          position: "absolute",
          right: 60,
          bottom: 44,
          fontFamily,
          fontWeight: 700,
          fontSize: 18,
          letterSpacing: "0.2em",
          color: "rgba(255,255,255,0.4)",
        }}
      >
        @YOURHANDLE
      </div>
    </AbsoluteFill>
  );
};
