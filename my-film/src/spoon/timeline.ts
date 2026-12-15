/* "What if you had a teaspoon of neutron star?" — V2 format, cut to the voiceover.
 * vo.json is written by scripts/make_spoon_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";

export const VO = raw as VoTrack;
export const DUR = VO.dur + 0.5;
const st = (id: string) => lineAt(VO, id).start;

export const S_STAR = st("what") - 0.08;
export const DEAD = wordAt(VO, "what", /^dead/);
export const S_WEIGH = st("weigh") - 0.1;
export const COMBINED = wordAt(VO, "weigh", /Combined/);
export const S_BET = st("bet") - 0.12;
export const S_LIFT = st("nobody") - 0.25;
export const SLICE = wordAt(VO, "nobody", /^slices/);
export const S_SLICE = SLICE - 0.1;
export const FLOOR = wordAt(VO, "nobody", /^floor/);
export const S_SINK = st("sink") - 0.1;
export const S_WRONG = st("wrong") - 0.1;
export const WRONG = wordAt(VO, "wrong", /^wrong/);
export const S_OUT = st("boom") - 0.1;
export const EXPL = wordAt(VO, "boom", /^explodes/);
export const S_DINO = st("dino") - 0.25;
export const S_DOUBLE = st("double") - 0.3;
export const S_CATCH = st("catch") - 0.1;
export const THROW = wordAt(VO, "catch", /Catch/);

export type Shot = "smash" | "star" | "weigh" | "bet" | "lift" | "slice" | "sink" | "wrong" | "out" | "blast" | "dino" | "double" | "catch";
export const SHOTS: [Shot, number][] = [
  ["smash", 0],
  ["star", S_STAR],
  ["weigh", S_WEIGH],
  ["bet", S_BET],
  ["lift", S_LIFT],
  ["slice", S_SLICE],
  ["sink", S_SINK],
  ["wrong", S_WRONG],
  ["out", S_OUT],
  ["blast", EXPL - 0.05],
  ["dino", S_DINO],
  ["double", S_DOUBLE],
  ["catch", S_CATCH],
];
export const shotAt = (t: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][1]) i++;
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1][1] : DUR;
  return { id: SHOTS[i][0], from: SHOTS[i][1], to: end, k: (t - SHOTS[i][1]) / (end - SHOTS[i][1]), local: t - SHOTS[i][1] };
};
export const CUTS = SHOTS.slice(1).map((s) => s[1]);
