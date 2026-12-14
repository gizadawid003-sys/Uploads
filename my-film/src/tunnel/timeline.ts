/* "What if you jumped into a hole through the Earth?" — V2 format, cut to the voiceover.
 * vo.json is written by scripts/make_tunnel_audio.py. */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import raw from "./vo.json";

export const VO = raw as VoTrack;
export const DUR = VO.dur + 0.9;
const st = (id: string) => lineAt(VO, id).start;

export const S_FALL = st("fall") - 0.12;
export const S_SPEED = st("speed") - 0.15;
export const S_CUT1 = st("core") - 0.2; // cutaway: down to the core
export const S_HOT = wordAt(VO, "core", /^It's/) - 0.15; // inside the core
export const S_CENTRE = st("centre") - 0.15;
export const X35 = wordAt(VO, "centre", /35/);
export const GRAV0 = wordAt(VO, "centre", /gravity/);
export const S_SLOW = st("slow") - 0.15;
export const S_POP = st("out") - 0.15;
export const POP = wordAt(VO, "out", /^pop/); // breaks the surface
export const S_WIDE = wordAt(VO, "out", /^Jump/) - 0.12;
export const S_HANG = st("hang") - 0.15;
export const S_BACK = st("back") - 0.15;
export const S_LOOP = wordAt(VO, "back", /Forever/) - 0.12;
export const S_ASK = st("ask") - 0.15;

export type Shot = "jump" | "fall" | "speed" | "cut1" | "hot" | "centre" | "slow" | "pop" | "wide" | "hang" | "back" | "loop" | "ask";
export const SHOTS: [Shot, number][] = [
  ["jump", 0],
  ["fall", S_FALL],
  ["speed", S_SPEED],
  ["cut1", S_CUT1],
  ["hot", S_HOT],
  ["centre", S_CENTRE],
  ["slow", S_SLOW],
  ["pop", POP - 0.3],
  ["wide", S_WIDE],
  ["hang", S_HANG],
  ["back", S_BACK],
  ["loop", S_LOOP],
  ["ask", S_ASK],
];
export const shotAt = (t: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][1]) i++;
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1][1] : DUR;
  return { id: SHOTS[i][0], from: SHOTS[i][1], to: end, k: (t - SHOTS[i][1]) / (end - SHOTS[i][1]), local: t - SHOTS[i][1] };
};
export const CUTS = SHOTS.slice(1).map((s) => s[1]);

/** where Pip is in the tunnel, as a fraction of the way through (0 = jump, 1 = the other side),
 *  shown on the cutaways. Real trip: ~38 min; core boundary at ~13 min (u ~0.23), centre at u=0.5. */
export const tripU = (t: number) => {
  if (t < S_CUT1) return 0.1 * (t / S_CUT1);
  if (t < S_CENTRE) return 0.1 + 0.4 * ((t - S_CUT1) / (S_CENTRE - S_CUT1));
  if (t < S_POP) return 0.5 + 0.48 * Math.min(1, (t - S_CENTRE) / (S_POP - S_CENTRE));
  return 1;
};
