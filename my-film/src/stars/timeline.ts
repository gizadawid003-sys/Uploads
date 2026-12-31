/* STARS: the stars just went out. Their light takes years to arrive, so some of them are already gone. */
import vo from "./vo.json";
import { clamp01, smooth } from "../kit";
import type { VoTrack } from "../kit/v2";
export const VO = vo as unknown as VoTrack;
export const DUR = 21.6;
export const LINE = (id: string) => VO.lines.find((l) => l.id === id) as VoTrack["lines"][number];
export const FACT = 6.2, DEAD = 11.9, SEEN = 16.0;
/** 0 while the stars are on, 1 once they have gone out */
export const darkK = (t: number) => smooth((t - 0.5) / 1.5);
/** how far the light has come, 0..1 */
export const trip = (t: number) => clamp01((t - FACT) / (DEAD - FACT));
/** years of light so far, up to the 4.2 years to the nearest star */
export const years = (t: number) => 4.2 * trip(t);
