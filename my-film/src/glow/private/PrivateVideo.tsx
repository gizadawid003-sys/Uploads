import type React from "react";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import {
  PRIV,
  VAnswerScene,
  VGrindScene,
  VHookScene,
  VOutroScene,
  VRevealScene,
  VStackScene,
} from "./scenes";

export const PRIVATE_DURATION = PRIV.totalFrames;
const T = () => (
  <TransitionSeries.Transition
    presentation={fade()}
    timing={linearTiming({ durationInFrames: PRIV.transition })}
  />
);

/** Voice + sound effects only (no music). */
export const PrivateVideo: React.FC = () => (
  <VideoShell data={PRIV.data as TimelineData} bed="" withMusic={false}>
    <TransitionSeries name="Private shows in public scenes">
      <TransitionSeries.Sequence name="Hook: 6am" durationInFrames={PRIV.durations.hook}>
        <VHookScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="The grind" durationInFrames={PRIV.durations.grind}>
        <VGrindScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="It stacks up" durationInFrames={PRIV.durations.stack}>
        <VStackScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="The lights come on" durationInFrames={PRIV.durations.reveal}>
        <VRevealScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="No secret" durationInFrames={PRIV.durations.answer}>
        <VAnswerScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Outro" durationInFrames={PRIV.durations.outro}>
        <VOutroScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </VideoShell>
);
