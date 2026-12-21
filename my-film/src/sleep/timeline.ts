/* "What if you never slept again?" — V2 format, PLAYBOOK v5.
 * vo.json is written by scripts/make_sleep_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";

export const VO = raw as VoTrack;
export const DUR = VO.dur + 0.5;
const st = (id: string) => lineAt(VO, id).start;

export const REWIND = wordAt(VO, "hook", /^Here/);
export const S_H24 = st("h24") - 0.1;
export const BONK = wordAt(VO, "h24", /^drunk/) + 0.05;
export const S_H48 = st("h48") - 0.1;
export const ASLEEP = wordAt(VO, "h48", /^asleep/);
export const JOLT = wordAt(VO, "h48", /^don/) - 0.05;
export const S_D3 = st("d3") - 0.1;
export const S_LEM = st("lem") - 0.12;
export const S_REAL = st("real") - 0.15;
export const YEAR = wordAt(VO, "real", /^1964/);
export const DAYS = wordAt(VO, "real", /^eleven/);
export const S_SLEPT = st("slept") - 0.1;
export const S_GUIN = st("guin") - 0.1;
export const DANGER = wordAt(VO, "guin", /^Too/);
export const S_MORN = st("morn") - 0.15;
export const ALARM = S_MORN - 0.6;

export type Shot = "hook" | "h24" | "h48" | "d3" | "lem" | "real" | "slept" | "guin" | "alarm" | "morn";
export const SHOTS: [Shot, number][] = [
  ["hook", 0],
  ["h24", S_H24],
  ["h48", S_H48],
  ["d3", S_D3],
  ["lem", S_LEM],
  ["real", S_REAL],
  ["slept", S_SLEPT],
  ["guin", S_GUIN],
  ["alarm", ALARM],
  ["morn", S_MORN],
];
export const shotAt = (t: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][1]) i++;
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1][1] : DUR;
  return { id: SHOTS[i][0], from: SHOTS[i][1], to: end, k: (t - SHOTS[i][1]) / (end - SHOTS[i][1]), local: t - SHOTS[i][1] };
};
export const CUTS = SHOTS.slice(1).map((s) => s[1]);

const sm = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
/** the live counter: hours awake (or hours asleep once he crashes) */
export const hoursAt = (t: number): { label: string; h: number } => {
  if (t < REWIND) return { label: "AWAKE", h: 264 };
  if (t < S_H24) return { label: "AWAKE", h: Math.round(264 * (1 - sm((t - REWIND) / 0.6))) };
  if (t < S_H48) return { label: "AWAKE", h: Math.round(24 * sm((t - S_H24) / 0.8)) };
  if (t < S_D3) return { label: "AWAKE", h: Math.round(24 + 24 * sm((t - S_H48) / 0.6)) };
  if (t < YEAR) return { label: "AWAKE", h: Math.round(48 + 24 * sm((t - S_D3) / 0.6)) };
  if (t < S_SLEPT) return { label: "AWAKE", h: Math.round(72 + 192 * sm((t - YEAR) / (DAYS + 0.4 - YEAR))) };
  return { label: "ASLEEP", h: Math.round(14 * sm((t - S_SLEPT) / 1.8)) };
};
