import type React from "react";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { VideoShell } from "./shell";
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
  type TimelineData,
} from "./timeline";

// Scene lengths come from timelines/part1.json (scripts/make_voiceover.py): each scene
// ends on a beat of the background sound, so every cut hits the music.
export const GLOW_DURATION = TOTAL_FRAMES;

export type GlowProps = { readonly withMusic: boolean };

export const GlowVideo: React.FC<GlowProps> = ({ withMusic }) => {
  return (
    <VideoShell
      data={TIMELINE as TimelineData}
      bed="bed/part1.wav"
      withMusic={withMusic}
    >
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
    </VideoShell>
  );
};
