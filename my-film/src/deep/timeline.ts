/* "This lift only goes down" - PLAYBOOK v9, weird rule 2. vo.json comes from scripts/make_deep_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import { clamp01, smooth } from "../kit";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const PRESS = wordAt(VO, "hook", /^And/) - 0.05;
export const TUBE = st("tube") - 0.3;
export const A1 = st("again") - 0.1;
export const FALL1 = en("again") + 0.02;
export const MINE = st("mine") - 0.1;
export const ROCK = lineAt(VO, "mine").words.filter((w) => /^The/.test(w.w))[1].s - 0.06;
export const A2 = st("again2") - 0.08;
export const FALL2 = en("again2") + 0.02;
export const HOLE = st("hole") - 0.12;
export const WIDE = st("wide") - 0.06;
export const PLATE = wordAt(VO, "wide", /^as/) - 0.06;
export const PCT = st("pct") - 0.12;
export const DONT = st("dont") - 0.14;
export const PUSH = en("dont") + 0.28;
export const HELL = st("up") - 0.42;
export const CUTS = [TUBE, A1, MINE, ROCK, A2, HOLE, WIDE, PLATE, PCT, DONT, HELL];
const go = (t: number, a: number, b: number) => smooth(clamp01((t - a) / (b - a)));
/** metres below the street */
export const depthAt = (t: number) => {
  if (t < TUBE) return 58 * go(t, -0.6, TUBE);
  if (t < FALL1) return 58;
  if (t < MINE + 0.35) return 58 + 3942 * go(t, FALL1, MINE + 0.35);
  if (t < FALL2) return 4000;
  if (t < HOLE + 0.9) return 4000 + 8262 * go(t, FALL2, HOLE + 0.9);
  if (t < PUSH) return 12262;
  return 12262 + 6358738 * go(t, PUSH, HELL + 0.1);
};
export const tempAt = (t: number) => {
  if (t < FALL1) return 18;
  if (t < FALL2) return 18 + 48 * go(t, FALL1, MINE + 0.35);
  if (t < PUSH) return 66 + 114 * go(t, FALL2, HOLE + 0.9);
  return 180 + 5000 * go(t, PUSH, HELL + 0.1);
};
