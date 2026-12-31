/* VENUS: one day on Venus lasts 117 Earth days, longer than its year (225). It spins backwards, so the sun rises in the west. */
import vo from "./vo.json";
import { clamp01, smooth } from "../kit";
import type { VoTrack } from "../kit/v2";
export const VO = vo as unknown as VoTrack;
export const DUR = 21.5;
export const LINE = (id: string) => VO.lines.find((l) => l.id === id) as VoTrack["lines"][number];
export const SET0 = 7.9, SET1 = 11.6, NIGHT1 = 13.9, RISE1 = 17.8, WEST = 13.9;
/** how high the sun is, 1 = noon, 0 = below the hill */
export const up = (t: number) => (t < SET0 ? 1 : t < SET1 ? 1 - smooth((t - SET0) / (SET1 - SET0)) : t < NIGHT1 ? 0 : smooth((t - NIGHT1) / (RISE1 - NIGHT1)));
/** the sun crawls: day count on the clock, 1 to 117 */
export const days = (t: number) => Math.round(1 + 116 * smooth(clamp01(t / SET1)));
/** sun's sideways place: it sets to the left (east side on Venus is the other way round) and rises on the right, the west */
export const sunX = (t: number) => (t < SET1 ? lerp0(0, -1.6, clamp01((t - SET0) / (SET1 - SET0))) : lerp0(1.4, 0, clamp01((t - NIGHT1) / (RISE1 - NIGHT1))));
const lerp0 = (a: number, b: number, k: number) => a + (b - a) * k;
