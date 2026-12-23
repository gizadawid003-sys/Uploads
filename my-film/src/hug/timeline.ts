/* "Every hug makes Pip's best friend smaller." - PLAYBOOK v10, story 1. vo.json comes from scripts/make_hug_audio.py. */
import { clamp01, lerp, smooth, win } from "../kit";
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";
export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const SQ = [wordAt(VO, "hook", /^hug/) - 0.02, wordAt(VO, "hook", /^best/), wordAt(VO, "hook", /^smaller/)]; // the squeezes
export const SCARF = st("scarf") - 0.12;
export const WRAP = wordAt(VO, "scarf", /^wraps/) - 0.1;
export const WORSE = wordAt(VO, "scarf", /^Worse/) - 0.04;
export const FIRE = st("fire") - 0.12;
export const MUCH = wordAt(VO, "fire", /^Much/) - 0.02;
export const WAVE = st("wave") - 0.12;
export const BACK = wordAt(VO, "wave", /^So/) - 0.05;
export const PLEAD = st("plead") - 0.32;
export const NEVER = st("never") - 0.12;
export const REP = NEVER + 0.46; // the replays
export const POINT = st("point") - 0.14;
export const REPN = (POINT - REP) / 3;
export const LAND = wordAt(VO, "point", /^pointing/) - 0.02;
export const GO = st("go") - 0.12;
export const OPEN = GO + 0.5;
export const SLAM = en("go") + 0.42;
export const PEAS = st("peas") - 0.14;
export const END = st("end") - 0.1;
export const ASKS = wordAt(VO, "end", /^asks/) - 0.05;
export const CUTS = [SCARF, FIRE, WAVE, PLEAD, NEVER, REP, REP + REPN, REP + 2 * REPN, POINT, GO, PEAS];
const drop = (t: number, at: number, from: number, to: number, d = 0.4) => lerp(from, to, smooth(win(t, at, at + d)));
/** how much of him is left, 1 = 160 cm */
export const sizeAt = (t: number) => {
  if (t < SCARF) return 1 - [0.1, 0.13, 0.17].reduce((a, d, i) => a + d * smooth(win(t, SQ[i], SQ[i] + 0.28)), 0);
  if (t < FIRE) return drop(t, WORSE, lerp(0.6, 0.55, win(t, WRAP, WORSE)), 0.4);
  if (t < WAVE) return drop(t, MUCH, lerp(0.4, 0.36, win(t, FIRE, MUCH)), 0.24);
  if (t < PLEAD) return lerp(0.24, 0.17, win(t, WAVE, PLEAD));
  if (t < PEAS) return lerp(0.12, 0.09, clamp01((t - PLEAD) / 4));
  return 0.26;
};
export const cm = (t: number) => Math.round(160 * sizeAt(t));
