/* LOUD: space filled with air, so now we can hear the Sun. About 100 dB, all day, every day (estimate by C. DeForest). */
import vo from "./vo.json";
import { clamp01, lerp, smooth } from "../kit";
import type { VoTrack } from "../kit/v2";
export const VO = vo as unknown as VoTrack;
export const LINE = (id: string) => VO.lines.find((l) => l.id === id) as VoTrack["lines"][number];
export const DUR = 21.8;
export const CROWD = 2.4, NAN = 4.98, WHAT = 7.2, MIME = 8.24, FISH = 10.32, BIG = 11.36, WHALE = 11.94, PALM = 12.76, SUNSET = 13.34, BATH = 15.42, OH = 17.24, BURST = 18.86, FLOOD = 19.36, RISE = 20.5;
export const PZ = -1.42, PX = -1.34;
/** where the Sun is: 1 = up, 0 = gone behind the hill */
export const up = (t: number) => (t < SUNSET ? 1 : t < RISE ? 1 - smooth((t - SUNSET - 0.1) / 1.45) : smooth((t - RISE - 0.05) / 0.62));
/** how loud it is, 0..1 */
export const loud = (t: number) => (t < SUNSET ? 1 : t < RISE ? 1 - clamp01((t - SUNSET - 0.35) / 1.2) : clamp01((t - RISE - 0.35) / 0.35));
export const dB = (t: number) => Math.round(lerp(18, 100, loud(t)) + (loud(t) > 0.95 ? 1.4 * Math.sin(t * 13) : 0));
/** the bath, 0..1 of the window */
export const water = (t: number) => (t < OH ? lerp(0.12, 0.90, clamp01((t - 2) / (OH - 2)) ** 0.9) : 1 - 0.95 * smooth((t - BURST) / 0.5));
