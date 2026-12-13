import type React from "react";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import {
  SCALE,
  SChooseScene,
  SDiscScene,
  SHookScene,
  SOutroScene,
  SRegretScene,
  STwoScene,
  SWeighScene,
} from "./scenes";

export const SCALE_DURATION = SCALE.totalFrames;
const T = () => (
  <TransitionSeries.Transition
    presentation={fade()}
    timing={linearTiming({ durationInFrames: SCALE.transition })}
  />
);

/** Voice + sound effects only (no music, no beat sync). */
export const ScaleVideo: React.FC = () => (
  <VideoShell data={SCALE.data as TimelineData} bed="" withMusic={false}>
    <TransitionSeries name="Discipline vs regret scenes">
      <TransitionSeries.Sequence name="Hook: you suffer" durationInFrames={SCALE.durations.hook}>
        <SHookScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Two pains" durationInFrames={SCALE.durations.two}>
        <STwoScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Discipline weights" durationInFrames={SCALE.durations.disc}>
        <SDiscScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Regret weights" durationInFrames={SCALE.durations.regret}>
        <SRegretScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Ounces vs tons" durationInFrames={SCALE.durations.weigh}>
        <SWeighScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="The choice" durationInFrames={SCALE.durations.choose}>
        <SChooseScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Outro" durationInFrames={SCALE.durations.outro}>
        <SOutroScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </VideoShell>
);
