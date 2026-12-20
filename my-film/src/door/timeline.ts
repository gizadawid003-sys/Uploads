/* "What if you tried to open the plane door at 35,000 ft?" — V2 format, PLAYBOOK v4.
 * vo.json is written by scripts/make_door_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";

export const VO = raw as VoTrack;
export const DUR = VO.dur + 0.5;
const st = (id: string) => lineAt(VO, id).start;

export const S_GUESS = st("guess") - 0.1;
export const S_PULL = st("pull") - 0.1;
export const S_WHY = st("why") - 0.1;
export const BIGGER = wordAt(VO, "why", /^bigger/);
export const JAMS = wordAt(VO, "why", /^jams/);
export const S_FORCE = st("force") - 0.1;
export const NINE = wordAt(VO, "force", /^nine/);
export const SIX = wordAt(VO, "force", /^six/);
export const S_CROWD = st("crowd") - 0.1;
export const TWOH = wordAt(VO, "crowd", /^two/);
export const S_LADS = st("lads") - 0.1;
export const HEAVE = wordAt(VO, "lads", /^Heave/);
export const S_REAL = st("real") - 0.15;
export const YEAR = wordAt(VO, "real", /^2023/);
export const S_LOW = st("low") - 0.1;
export const METRES = wordAt(VO, "low", /^two/);
export const ARRESTED = wordAt(VO, "low", /^got/);
export const S_GATE = st("gate") - 0.15;
export const EASY = wordAt(VO, "gate", /^Easy/);
export const S_WEE = st("wee") - 0.35;
export const S_END = st("end") - 0.15;

export type Shot = "hook" | "guess" | "pull" | "why" | "force" | "crowd" | "lads" | "real" | "low" | "gate" | "wee" | "end";
export const SHOTS: [Shot, number][] = [
  ["hook", 0],
  ["guess", S_GUESS],
  ["pull", S_PULL],
  ["why", S_WHY],
  ["force", S_FORCE],
  ["crowd", S_CROWD],
  ["lads", S_LADS],
  ["real", S_REAL],
  ["low", S_LOW],
  ["gate", S_GATE],
  ["wee", S_WEE],
  ["end", S_END],
];
export const shotAt = (t: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][1]) i++;
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1][1] : DUR;
  return { id: SHOTS[i][0], from: SHOTS[i][1], to: end, k: (t - SHOTS[i][1]) / (end - SHOTS[i][1]), local: t - SHOTS[i][1] };
};
export const CUTS = SHOTS.slice(1).map((s) => s[1]);
