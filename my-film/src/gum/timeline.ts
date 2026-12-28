/* "This bubble doubles every second" — PLAYBOOK v7. vo.json comes from scripts/make_gum_audio.py (maths in its header). */
import type { VoTrack } from "../kit/v2";
import { lineAt, wordAt } from "../kit/v2";
import { smooth } from "../kit";
import raw from "./vo.json";

export const VO = raw as VoTrack;
export const DUR = Math.round(VO.dur * 60) / 60;
export const POP = lineAt(VO, "dont").end + 0.3;
export const MORE = lineAt(VO, "more").start;
export const SPACE_LINE = wordAt(VO, "space", /^Space/);
/** the clock is real time; each second the bubble pumps: a fast swell, then a short hold */
export const steps = (t: number) => {
  const s = Math.max(0, Math.min(t, 20.4));
  const n = Math.floor(s);
  const f = s - n;
  return n + 0.35 * f + 0.65 * smooth(f / 0.62);
};
export const diam = (t: number) => 0.1 * Math.pow(2, steps(t));
// shots
export const RIDE1 = 4.72; // on the bubble, rooftops drop away
export const CITY1 = 6.85; // the whole street
export const RIDE2 = 9.15; // over the city, the gum goes see-through
export const CITY2 = 11.5; // towers, then the tallest tower
export const PLANET = 15.6; // Everest, then countries
export const ORBIT = 18.3; // on the bubble again, sky goes black
export const PIN = 20.55; // Lemon on the ground with a pin
export const FALLOUT = POP + 0.45; // the street, covered
export const CUTS = [RIDE1, CITY1, RIDE2, CITY2, PLANET, ORBIT, PIN, FALLOUT];
