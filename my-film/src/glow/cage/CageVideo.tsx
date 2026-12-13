import type React from "react";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import {
  CAGE,
  CGrowScene,
  CHookScene,
  CMonthsScene,
  COutroScene,
  COutsideScene,
  CSkipScene,
} from "./scenes";

export const CAGE_DURATION = CAGE.totalFrames;
const T = () => (
  <TransitionSeries.Transition
    presentation={fade()}
    timing={linearTiming({ durationInFrames: CAGE.transition })}
  />
);

export const CageVideo: React.FC<{ readonly withMusic: boolean }> = ({ withMusic }) => (
  <VideoShell data={CAGE.data as TimelineData} bed="bed/cage.wav" withMusic={withMusic}>
    <TransitionSeries name="Comfort zone scenes">
      <TransitionSeries.Sequence name="Hook: the cage" durationInFrames={CAGE.durations.hook}>
        <CHookScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Skip one hard thing" durationInFrames={CAGE.durations.skip}>
        <CSkipScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Month after month" durationInFrames={CAGE.durations.months}>
        <CMonthsScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Everything you want is outside" durationInFrames={CAGE.durations.outside}>
        <COutsideScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="The walls move out" durationInFrames={CAGE.durations.grow}>
        <CGrowScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Outro" durationInFrames={CAGE.durations.outro}>
        <COutroScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </VideoShell>
);
