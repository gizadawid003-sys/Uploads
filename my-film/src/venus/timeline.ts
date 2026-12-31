/* VENUS: "I said I'd tidy up tomorrow. So I moved to Venus." One day there is 117 of ours, it is 465 C, the air presses 90 times harder, and the Sun rises in the west (NASA). */
import raw from "./vo.json";
import { clamp01, lerp, smooth } from "../kit";
import type { VoTrack } from "../kit/v2";
export const VO = raw as unknown as VoTrack;
export const DUR = 23.0;
export const LINE = (id: string) => VO.lines.find((l) => l.id === id) as VoTrack["lines"][number];
export const OUT = 1.75, THUMP = 2.72, SMUG = 3.35, PROB = 6.3, MELT = 7.35, CRUSH = 9.75, SQ1 = 10.55, SQ2 = 11.15, SQ3 = 11.85, STILL = 12.75, LAPSE = 14.4, EAST = 16.8, RISE = 17.9, NAN = 20.05, SUCK = 21.15, BLOW = 22.25;
/** days until tomorrow */
export const days = (t: number) => (t < LAPSE ? 117 - Math.floor(clamp01((t - PROB) / (LAPSE - PROB)) * 3) : Math.max(0, Math.round(lerp(114, 1, clamp01((t - LAPSE) / (EAST - LAPSE - 0.15))) - (t > NAN - 0.25 ? 1 : 0))));
/** daylight, 1 day 0 night. In the lapse the long afternoon turns into the long night */
export const light = (t: number) => (t < LAPSE ? 1 : t < RISE ? 1 - smooth((t - LAPSE - 0.5) / 1.2) : smooth((t - RISE) / 1.9));
/** how squashed he is */
export const squash = (t: number) => { const s = (a: number) => smooth((t - a) / 0.07); return t < LAPSE + 0.12 ? 1 - 0.24 * s(SQ1) - 0.22 * s(SQ2) - 0.20 * s(SQ3) : lerp(0.34, 1, smooth((t - LAPSE - 0.12) / 0.12)); };
