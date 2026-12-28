/* "What if you stopped time?" — V2 format, cut to the voiceover.
 * vo.json is written by scripts/make_freeze_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";

export const VO = raw as VoTrack;
export const DUR = VO.dur + 0.5;
const st = (id: string) => lineAt(VO, id).start;

export const BLIND0 = wordAt(VO, "hook", /^You/);
export const S_SNAP = st("snap") - 0.1;
export const SNAP = wordAt(VO, "snap", /^Snap/);
export const WORLD = wordAt(VO, "snap", /^world/);
export const S_FIRST = st("first") - 0.1;
export const THIS = wordAt(VO, "first", /^this/);
export const S_BUT = st("but") - 0.1;
export const S_BLIND = st("blind") - 0.1;
export const TOTAL = wordAt(VO, "blind", /^Total/);
export const S_AIR = st("air") - 0.1;
export const STEP = wordAt(VO, "air", /^step/);
export const S_BREATHE = st("breathe") - 0.1;
export const S_MOST = st("most") - 0.1;
export const YOUD = wordAt(VO, "most", /^You'd/);
export const S_BACK = st("back") - 0.1;
export const UNSNAP = wordAt(VO, "back", /^snap/);
export const CHOO = st("achoo");
export const S_TACHE = st("tache") - 0.25;

/** the freeze wave leaves Pip's fingers at SNAP and travels this fast (m/s) */
export const WAVE = 2.2;
export const PIP_AT: [number, number, number] = [-0.12, 0, 0.34];
/** when the wave reaches a point at distance d from Pip */
export const freezeAt = (d: number) => SNAP + 0.08 + d / WAVE;
/** an object's own clock: runs, stops when the wave reaches it, restarts on the snap back */
export const objTime = (t: number, d: number) => {
  const tf = freezeAt(d);
  const tu = UNSNAP + 0.05 + d / (WAVE * 2);
  if (t < S_SNAP) return tf; // the hook is the frozen moment (flash-forward)
  if (t < tf) return t;
  if (t < tu) return tf;
  return tf + (t - tu);
};
/** 1 while the world is frozen around this point */
export const frozenAt = (t: number, d: number) => (t < S_SNAP ? 1 : t >= freezeAt(d) && t < UNSNAP + 0.05 + d / (WAVE * 2) ? 1 : 0);

export type Shot = "hook" | "snap" | "first" | "but" | "blind" | "air" | "breathe" | "most" | "back" | "tache";
export const SHOTS: [Shot, number][] = [
  ["hook", 0],
  ["snap", S_SNAP],
  ["first", S_FIRST],
  ["but", S_BUT],
  ["blind", S_BLIND],
  ["air", S_AIR],
  ["breathe", S_BREATHE],
  ["most", S_MOST],
  ["back", S_BACK],
  ["tache", S_TACHE],
];
export const shotAt = (t: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][1]) i++;
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1][1] : DUR;
  return { id: SHOTS[i][0], from: SHOTS[i][1], to: end, k: (t - SHOTS[i][1]) / (end - SHOTS[i][1]), local: t - SHOTS[i][1] };
};
export const CUTS = SHOTS.slice(1).map((s) => s[1]);
