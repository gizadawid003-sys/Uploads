/* STARS: the night sky, with the stars going out. */
import type { Mood } from "../list/outside";
import { NIGHT, mix } from "../loud/cast";
export const DARKSKY: Mood = { ...NIGHT, zen: "#010208", mid: "#03050f", hor: "#070c22", glow: "#0c1230", sky: "#070c22", fog: "#010208", col: "#1a2440", kI: 0.45, hI: 0.45, stars: 0 };
export const skyMood = (k: number): Mood => mix(NIGHT, DARKSKY, k);
