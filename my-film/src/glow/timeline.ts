import part1 from "./timelines/part1.json";

export type VoiceLine = {
  scene: string;
  file: string;
  from: number;
  durationInFrames: number;
  text: string;
};

export type TimelineData = {
  fps: number;
  transition: number;
  sceneOrder: string[];
  sceneDurations: Record<string, number>;
  sceneStarts: Record<string, number>;
  totalFrames: number;
  beats: number[];
  lines: VoiceLine[];
};

/** Typed accessors for a video's timeline (written by scripts/make_voiceover.py). */
export const createTimeline = <S extends string>(data: TimelineData) => ({
  data,
  transition: data.transition,
  durations: data.sceneDurations as Record<S, number>,
  totalFrames: data.totalFrames,
  /** Voice lines of a scene, in order. Visual beats are keyed off these. */
  linesFor: (scene: S): VoiceLine[] =>
    data.lines.filter((l) => l.scene === scene),
  /** Start, length and end frame of each voice line in a scene. */
  beats: (scene: S) =>
    data.lines
      .filter((l) => l.scene === scene)
      .map((l) => ({
        s: l.from,
        d: l.durationInFrames,
        e: l.from + l.durationInFrames,
      })),
});
export type Timeline = ReturnType<typeof createTimeline>;

/* Part 1 bindings (kept for the existing scenes) */
export type SceneId =
  | "hook"
  | "graph"
  | "maths"
  | "priority"
  | "calendar"
  | "outro";
const P1 = createTimeline<SceneId>(part1 as TimelineData);
export const TIMELINE = part1;
export const TRANSITION = P1.transition;
export const SCENE_DURATIONS = P1.durations;
export const TOTAL_FRAMES = P1.totalFrames;
export const linesFor = P1.linesFor;
export const PART1 = P1;
