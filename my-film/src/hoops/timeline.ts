/* "What if a basketballer had infinite IQ?" — V2 format, cut to the voiceover.
 * vo.json is written by scripts/make_hoops_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import { clamp01 } from "../kit";
import raw from "./vo.json";

export const VO = raw as VoTrack;
export const DUR = VO.dur + 0.5;
const st = (id: string) => lineAt(VO, id).start;

export const FULL = wordAt(VO, "hook", /^Full/);
export const S_IQ = st("iq") - 0.12;
export const INFINITE = wordAt(VO, "iq", /^infinite/);
export const S_MATE = st("mate") - 0.15;
export const S_SLOW = st("slow") - 0.1;
export const STOPS = wordAt(VO, "slow", /^stops/);
export const S_DIST = st("dist") - 0.1;
export const S_ANGLE = st("angle") - 0.1;
export const WRONG = wordAt(VO, "angle", /^Wrong/);
export const FORTY = wordAt(VO, "angle", /^forty\.?$/);
export const S_SPEED = st("speed") - 0.1;
export const S_SPIN = st("spin") - 0.1;
export const REL = wordAt(VO, "release", /^Release/);
export const S_REL = REL - 0.55;
export const BUZZ = wordAt(VO, "buzzer", /^Buzzer/) - 0.05;
export const S_NOTIN = st("notin") - 0.1;
export const SWISH = wordAt(VO, "swish", /^Swish/) - 0.12;
export const S_SWISH = SWISH - 0.9;
export const S_HOW = st("how") - 0.3;
export const S_REMATCH = st("rematch") - 0.15;

/** shot clock: 0.8 at the start, frozen while he thinks, runs out between release and buzzer */
export const shotClock = (t: number) => {
  if (t < S_IQ) return Math.max(0.8 - t * 0.05, 0.7); // ticks a hair in the hook... then he freezes it
  if (t < REL - 0.3) return 0.7;
  return Math.max(0, 0.7 * (1 - (t - (REL - 0.3)) / (BUZZ - (REL - 0.3))));
};

/** ball flight progress 0..1: real speed, then slow motion into the rim */
export const FLY0 = REL + 0.05;
export const flight = (t: number) => {
  if (t < FLY0) return 0;
  const a = t - FLY0;
  const fast = 2.0; // seconds of real-time flight covering 0..0.82
  if (a < fast) return 0.82 * (a / fast);
  return Math.min(1, 0.82 + 0.18 * clamp01((a - fast) / (SWISH - FLY0 - fast)));
};

export type Shot = "hook" | "iq" | "mate" | "slow" | "dist" | "angle" | "speed" | "spin" | "release" | "fly" | "notin" | "swish" | "how" | "rematch";
export const SHOTS: [Shot, number][] = [
  ["hook", 0],
  ["iq", S_IQ],
  ["mate", S_MATE],
  ["slow", S_SLOW],
  ["dist", S_DIST],
  ["angle", S_ANGLE],
  ["speed", S_SPEED],
  ["spin", S_SPIN],
  ["release", S_REL],
  ["fly", BUZZ - 0.1],
  ["notin", S_NOTIN],
  ["swish", S_SWISH],
  ["how", S_HOW],
  ["rematch", S_REMATCH],
];
export const shotAt = (t: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][1]) i++;
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1][1] : DUR;
  return { id: SHOTS[i][0], from: SHOTS[i][1], to: end, k: (t - SHOTS[i][1]) / (end - SHOTS[i][1]), local: t - SHOTS[i][1] };
};
export const CUTS = SHOTS.slice(1).map((s) => s[1]);
