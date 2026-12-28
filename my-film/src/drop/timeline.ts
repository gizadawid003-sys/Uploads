/* "What if you dropped your phone while skydiving?" — V2 format, PLAYBOOK v4.
 * vo.json is written by scripts/make_drop_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";

export const VO = raw as VoTrack;
export const DUR = VO.dur + 0.5;
const st = (id: string) => lineAt(VO, id).start;

export const SLIP = wordAt(VO, "hook", /^slipped/);
export const S_UP = st("up") - 0.1;
export const S_WHY = st("why") - 0.1;
export const EIGHTY = wordAt(VO, "why", /^Eighty/);
export const TWOH = wordAt(VO, "why", /^two/);
export const S_AIR = st("air") - 0.1;
export const FASTER = wordAt(VO, "air", /^faster/);
export const S_FLOOR = st("floor") - 0.1;
export const TWENTIETH = wordAt(VO, "floor", /^twentieth/);
export const S_DEAD = st("dead") - 0.15;
export const S_CHUTE = st("chute") - 0.15;
export const CHUTE = wordAt(VO, "chute", /^Parachute/);
export const S_BUSH = st("bush") - 0.1;
export const LAND = wordAt(VO, "bush", /^bush/);
export const S_REAL = st("real") - 0.15;
export const YEAR = wordAt(VO, "real", /^2024/);
export const S_ROAD = wordAt(VO, "real", /^Still/) - 0.6;
export const WORKED = wordAt(VO, "real", /^Still/);
export const S_TEXT = st("text") - 0.15;
export const S_LEMON = st("lemon") - 0.25;

export type Shot = "hook" | "up" | "why" | "air" | "floor" | "dead" | "chute" | "bush" | "real" | "road" | "text" | "lemon";
export const SHOTS: [Shot, number][] = [
  ["hook", 0],
  ["up", S_UP],
  ["why", S_WHY],
  ["air", S_AIR],
  ["floor", S_FLOOR],
  ["dead", S_DEAD],
  ["chute", S_CHUTE],
  ["bush", S_BUSH],
  ["real", S_REAL],
  ["road", S_ROAD],
  ["text", S_TEXT],
  ["lemon", S_LEMON],
];
export const shotAt = (t: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][1]) i++;
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1][1] : DUR;
  return { id: SHOTS[i][0], from: SHOTS[i][1], to: end, k: (t - SHOTS[i][1]) / (end - SHOTS[i][1]), local: t - SHOTS[i][1] };
};
export const CUTS = SHOTS.slice(1).map((s) => s[1]);
