/* "£1 million now, or 1p doubled every day?" — V2 format, PLAYBOOK v4.
 * vo.json is written by scripts/make_penny_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import { clamp01, smooth } from "../kit";
import raw from "./vo.json";

export const VO = raw as VoTrack;
export const DUR = VO.dur + 0.5;
const st = (id: string) => lineAt(VO, id).start;

export const S_PICK = st("pick") - 0.12;
export const PICK1 = wordAt(VO, "pick", /^Pick/);
export const S_LEM = st("lem") - 0.15;
export const S_D10 = st("d10") - 0.08;
export const S_LAUGH = st("laugh") - 0.1;
export const S_D20 = st("d20") - 0.1;
export const S_D25 = st("d25") - 0.1;
export const S_D27 = st("d27") - 0.1;
export const MILLION = wordAt(VO, "d27", /^million/);
export const S_WAIT = st("wait") - 0.12;
export const S_D28 = st("d28") - 0.1;
export const STATION = wordAt(VO, "d28", /^station/);
export const S_D30 = st("d30") - 0.12;
export const TENPT = wordAt(VO, "d30", /^Ten/);
export const S_SWITCH = st("switch") - 0.15;
export const S_NO = st("no") - 0.25;

/** the day counter, rolling up during each milestone shot */
const roll = (t: number, a: number, b: number, d0: number, d1: number) => d0 + (d1 - d0) * smooth(clamp01((t - a) / (b - a)));
export const dayAt = (t: number) => {
  if (t < S_D10) return 1;
  if (t < S_D20) return roll(t, S_D10 + 0.1, S_D10 + 1.0, 1, 10);
  if (t < S_D25) return roll(t, S_D20 + 0.05, S_D20 + 1.1, 10, 20);
  if (t < S_D27) return roll(t, S_D25 + 0.05, S_D25 + 1.2, 20, 25);
  if (t < S_D28) return roll(t, S_D27 + 0.05, MILLION - 0.05, 25, 27);
  if (t < S_D30) return roll(t, S_D28 + 0.05, STATION, 27, 28);
  return roll(t, S_D30 + 0.05, TENPT, 28, 30);
};
/** pennies you have in total after `day` days (1p, 2p, 4p, ...) */
export const pennies = (day: number) => Math.pow(2, day) - 1;
export const pounds = (day: number) => pennies(day) / 100;
/** stack height in metres (a UK 1p is 1.65 mm thick) */
export const stackM = (day: number) => pennies(day) * 0.00165;
export const OVERTAKE = Math.log2(1e8 + 1); // the day you pass £1,000,000

export type Shot = "hook" | "pick" | "lem" | "d10" | "laugh" | "d20" | "d25" | "d27" | "wait" | "d28" | "d30" | "switch" | "no";
export const SHOTS: [Shot, number][] = [
  ["hook", 0],
  ["pick", S_PICK],
  ["lem", S_LEM],
  ["d10", S_D10],
  ["laugh", S_LAUGH],
  ["d20", S_D20],
  ["d25", S_D25],
  ["d27", S_D27],
  ["wait", S_WAIT],
  ["d28", S_D28],
  ["d30", S_D30],
  ["switch", S_SWITCH],
  ["no", S_NO],
];
export const shotAt = (t: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][1]) i++;
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1][1] : DUR;
  return { id: SHOTS[i][0], from: SHOTS[i][1], to: end, k: (t - SHOTS[i][1]) / (end - SHOTS[i][1]), local: t - SHOTS[i][1] };
};
export const CUTS = SHOTS.slice(1).map((s) => s[1]);
