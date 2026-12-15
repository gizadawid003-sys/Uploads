/* "What if your 2.5 million ants came for you?" — V2 format, cut to the voiceover.
 * vo.json is written by scripts/make_ants_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";

export const VO = raw as VoTrack;
export const DUR = VO.dur + 0.6;
const st = (id: string) => lineAt(VO, id).start;

export const S_EACH = st("each") - 0.1;
export const S_WEIGH = st("weigh") - 0.1;
export const S_MATE = st("mate") - 0.12;
export const S_LIFT = st("lift") - 0.15;
export const S_CARRY = st("carry") - 0.1;
export const PIANO = wordAt(VO, "carry", /^piano/);
export const S_YOU = st("you") - 0.12;
export const S_NOT = st("not") - 0.12;
export const S_FARM = st("farm") - 0.15;
export const S_VANISH = st("vanish") - 0.1;
export const HUMAN_GONE = wordAt(VO, "vanish", /^vanished/);
export const S_TROUBLE = st("trouble") - 0.1;
export const ANT_GONE = wordAt(VO, "trouble", /^vanished/);
export const BIG = wordAt(VO, "trouble", /^big/);

export type Shot = "swarm" | "aerial" | "mountain" | "mate" | "macro" | "piano" | "you" | "not" | "farm" | "vanish" | "trouble";
export const SHOTS: [Shot, number][] = [
  ["swarm", 0],
  ["aerial", S_EACH],
  ["mountain", S_WEIGH],
  ["mate", S_MATE],
  ["macro", S_LIFT],
  ["piano", S_CARRY],
  ["you", S_YOU],
  ["not", S_NOT],
  ["farm", S_FARM],
  ["vanish", S_VANISH],
  ["trouble", S_TROUBLE],
];
export const shotAt = (t: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][1]) i++;
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1][1] : DUR;
  return { id: SHOTS[i][0], from: SHOTS[i][1], to: end, k: (t - SHOTS[i][1]) / (end - SHOTS[i][1]), local: t - SHOTS[i][1] };
};
export const CUTS = SHOTS.slice(1).map((s) => s[1]);
