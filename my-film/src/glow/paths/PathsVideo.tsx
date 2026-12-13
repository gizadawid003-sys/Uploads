import type React from "react";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import {
  PATHS,
  PEasyScene,
  PEndScene,
  PForkScene,
  PHardScene,
  PHookScene,
  POutroScene,
} from "./scenes";

export const PATHS_DURATION = PATHS.totalFrames;
const T = () => (
  <TransitionSeries.Transition
    presentation={fade()}
    timing={linearTiming({ durationInFrames: PATHS.transition })}
  />
);

export const PathsVideo: React.FC<{ readonly withMusic: boolean }> = ({ withMusic }) => (
  <VideoShell data={PATHS.data as TimelineData} bed="bed/paths.wav" withMusic={withMusic}>
    <TransitionSeries name="Hard now, easy later scenes">
      <TransitionSeries.Sequence name="Hook: two paths" durationInFrames={PATHS.durations.hook}>
        <PHookScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Pick a path" durationInFrames={PATHS.durations.fork}>
        <PForkScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Easy path" durationInFrames={PATHS.durations.easy}>
        <PEasyScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Hard path" durationInFrames={PATHS.durations.hard}>
        <PHardScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Five years later" durationInFrames={PATHS.durations.end}>
        <PEndScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence name="Outro" durationInFrames={PATHS.durations.outro}>
        <POutroScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </VideoShell>
);
