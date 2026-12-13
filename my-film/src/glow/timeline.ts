import vo from "./voiceover.json";

export type SceneId = "hook" | "graph" | "maths" | "priority" | "calendar" | "outro";
export type VoiceLine = {
  scene: string;
  file: string;
  from: number;
  durationInFrames: number;
  text: string;
};

export const TIMELINE = vo;
export const TRANSITION = vo.transition;
export const SCENE_DURATIONS = vo.sceneDurations as Record<SceneId, number>;
export const TOTAL_FRAMES = vo.totalFrames;

/** Voice lines of a scene, in order. Visual beats are keyed off these. */
export const linesFor = (scene: SceneId): VoiceLine[] =>
  (vo.lines as VoiceLine[]).filter((l) => l.scene === scene);
