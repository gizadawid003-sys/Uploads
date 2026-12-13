import type React from "react";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import {
  MActionScene,
  MDisciplineScene,
  MGapScene,
  MHookScene,
  MOT,
  MOutroScene,
  MSpikeScene,
} from "./scenes";

export const MOTIVATION_DURATION = MOT.totalFrames;
const T = () => (
  <TransitionSeries.Transition
    presentation={fade()}
    timing={linearTiming({ durationInFrames: MOT.transition })}
  />
);

/** Voice only: no background sound and no beat sync (scenes follow the narration). */
export const MotivationVideo: React.FC = () => (
  <VideoShell data={MOT.data as TimelineData} bed="" withMusic={false}>
    <TransitionSeries name="Motivation scenes">
      <TransitionSeries.Sequence name="Hook: loading" durationInFrames={MOT.durations.hook}>
        <MHookScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Motivation spikes" durationInFrames={MOT.durations.spike}>
        <MSpikeScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Discipline climbs" durationInFrames={MOT.durations.discipline}>
        <MDisciplineScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="The gap" durationInFrames={MOT.durations.gap}>
        <MGapScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Action first" durationInFrames={MOT.durations.action}>
        <MActionScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Outro" durationInFrames={MOT.durations.outro}>
        <MOutroScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </VideoShell>
);
