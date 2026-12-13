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

export const TRANSITION = 12;
// Scene lengths in frames at 30fps; total = sum - 5 * TRANSITION
export const SCENE_FRAMES = [195, 225, 225, 210, 210, 225];
export const GLOW_DURATION =
  SCENE_FRAMES.reduce((a, b) => a + b, 0) - (SCENE_FRAMES.length - 1) * TRANSITION;

export const GlowVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <TransitionSeries name="Scenes">
        <TransitionSeries.Sequence name="Hook" durationInFrames={195}>
          <HookScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />
        <TransitionSeries.Sequence name="Expectation vs reality" durationInFrames={225}>
          <GraphScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />
        <TransitionSeries.Sequence name="The maths" durationInFrames={225}>
          <MathsScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />
        <TransitionSeries.Sequence name="Priority list" durationInFrames={210}>
          <PriorityScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />
        <TransitionSeries.Sequence name="Calendar" durationInFrames={210}>
          <CalendarScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />
        <TransitionSeries.Sequence name="Outro" durationInFrames={225}>
          <OutroScene />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <Audio name="Music bed" src={staticFile("music.wav")} volume={0.55} durationInFrames={GLOW_DURATION} />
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
