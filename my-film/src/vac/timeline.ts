/* "What if you went into space with no suit?" — V2 format, PLAYBOOK v5.
 * vo.json is written by scripts/make_vac_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";

export const VO = raw as VoTrack;
export const DUR = VO.dur + 0.4;
const st = (id: string) => lineAt(VO, id).start;

export const SHUT = 0.12; // the hatch slams behind Pip
export const S_MYTH = st("myth") - 0.1;
export const MOVIES = wordAt(VO, "myth", /^Movies/);
export const S_BREATH = st("breath") - 0.1;
export const EXHALE = wordAt(VO, "breath", /^Breathe/) + 0.05;
export const HOLD = wordAt(VO, "breath", /^Hold/);
export const S_BOIL = st("boil") - 0.1;
export const BOIL = wordAt(VO, "boil", /^boil/);
export const S_SWELL = st("swell") - 0.1;
export const PUFF = wordAt(VO, "swell", /^puffs/);
export const S_BLACK = st("black") - 0.1;
export const LIGHTS = wordAt(VO, "black", /^Lights/);
export const S_LEM = st("lem") - 0.25;
export const S_SAVE = st("save") - 0.1;
export const NINETY = wordAt(VO, "save", /^ninety/);
export const IN_AT = wordAt(VO, "save", /^and/); // through the hatch
export const S_REAL = st("real") - 0.1;
export const OUTCOLD = wordAt(VO, "real", /^Out/);
export const LIVED = wordAt(VO, "real", /^lived/);
export const S_END = st("end") - 0.15;
export const WEAR = wordAt(VO, "end", /^wear/);

export type Shot = "hook" | "myth" | "breath" | "boil" | "swell" | "black" | "lem" | "save" | "real" | "end";
export const SHOTS: [Shot, number][] = [
  ["hook", 0],
  ["myth", S_MYTH],
  ["breath", S_BREATH],
  ["boil", S_BOIL],
  ["swell", S_SWELL],
  ["black", S_BLACK],
  ["lem", S_LEM],
  ["save", S_SAVE],
  ["real", S_REAL],
  ["end", S_END],
];
export const shotAt = (t: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][1]) i++;
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1][1] : DUR;
  return { id: SHOTS[i][0], from: SHOTS[i][1], to: end, k: (t - SHOTS[i][1]) / (end - SHOTS[i][1]), local: t - SHOTS[i][1] };
};
export const CUTS = SHOTS.slice(1).map((s) => s[1]);

/** the live counter: seconds without air (compressed: 15 s lands on "Lights out", rescue lands at 62 s) */
export const secsAt = (t: number) => {
  if (t < 0.3) return 0;
  if (t < LIGHTS) return Math.floor((15 * (t - 0.3)) / (LIGHTS - 0.3));
  if (t < IN_AT) return Math.floor(15 + (47 * (t - LIGHTS)) / (IN_AT - LIGHTS));
  return 62;
};
