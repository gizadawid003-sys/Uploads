import type React from "react";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { VideoShell } from "../shell";
import type { TimelineData } from "../timeline";
import {
  P2,
  P2DeloadScene,
  P2FuelScene,
  P2HookScene,
  P2OutroScene,
  P2RepsScene,
  P2TrackScene,
} from "./scenes";

export const PART2_DURATION = P2.totalFrames;
const T = () => (
  <TransitionSeries.Transition
    presentation={fade()}
    timing={linearTiming({ durationInFrames: P2.transition })}
  />
);

export const Part2Video: React.FC<{ readonly withMusic: boolean }> = ({
  withMusic,
}) => (
  <VideoShell
    data={P2.data as TimelineData}
    bed="bed/part2.wav"
    withMusic={withMusic}
  >
    <TransitionSeries name="Part 2 scenes">
      <TransitionSeries.Sequence
        name="Hook: stuck"
        durationInFrames={P2.durations.hook}
      >
        <P2HookScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence
        name="Fix 1: track"
        durationInFrames={P2.durations.track}
      >
        <P2TrackScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence
        name="Fix 2: reps"
        durationInFrames={P2.durations.reps}
      >
        <P2RepsScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence
        name="Fix 3: fuel"
        durationInFrames={P2.durations.fuel}
      >
        <P2FuelScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence
        name="Fix 4: deload"
        durationInFrames={P2.durations.deload}
      >
        <P2DeloadScene />
      </TransitionSeries.Sequence>
      {T()}
      <TransitionSeries.Sequence
        name="Outro"
        durationInFrames={P2.durations.outro}
      >
        <P2OutroScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </VideoShell>
);
