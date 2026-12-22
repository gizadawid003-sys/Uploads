/* "Gravity doubles every second" — PLAYBOOK v7. vo.json comes from scripts/make_grav_audio.py (maths in its header). */
import type { VoTrack } from "../kit/v2";
import { lineAt } from "../kit/v2";
import { clamp01, lerp, smooth } from "../kit";
import raw from "./vo.json";

export const VO = raw as VoTrack;
const st = (id: string) => lineAt(VO, id).start;
const en = (id: string) => lineAt(VO, id).end;
export const DUR = Math.round(VO.dur * 60) / 60;
export const T0 = 1.0; // the clock starts
export const OFF = en("off") + 0.25; // gravity comes back to normal
export const RIP = T0 + 1.45; // the trampoline gives way
export const SLAM = RIP + 0.12;
export const FACE = SLAM + 0.5; // cut: down on the grass
export const CARS = st("stapp") - 0.12; // cut: the street
export const CITY = st("city") - 0.05; // cut: the skyline
export const SKY = st("sky") - 0.12; // cut: above the rooftops, the sky comes down
export const HOUSE = T0 + 12; // the house folds
export const PINNED = HOUSE + 0.72; // cut: nose to nose while the top of the air comes down past them
export const ANKLE = st("ankle") - 0.35; // cut: Pip, in vacuum from the ankles up
export const ZAPS = [17.42, 17.66, 18.02];
export const zap = (t: number) => Math.max(...ZAPS.map((z) => (t > z ? Math.exp(-(t - z) * 11) : 0)));
export const THIN = st("thin") - 0.15; // cut: afterwards
export const CUTS = [FACE, CARS, CITY, SKY, PINNED, ANKLE, THIN];
export const sec = (t: number) => Math.max(0, Math.min(t, OFF) - T0);
/** the dial steps once a second, with a short climb */
export const gOf = (t: number) => {
  if (t > OFF) return Math.max(1, Math.pow(2, 18 * (1 - clamp01((t - OFF) / 0.35))));
  const s = sec(t);
  return Math.pow(2, s);
};
export const airH = (t: number) => 8500 / gOf(t); // the scale height of the air, metres
/** how squashed a fruit is */
const SQ = [1, 0.9, 0.8, 0.66, 0.58, 0.52, 0.47, 0.43, 0.4, 0.38, 0.36, 0.345, 0.335, 0.325, 0.315, 0.31, 0.305, 0.3, 0.3, 0.3];
export const squash = (t: number) => {
  if (t > OFF) return lerp(0.3, 1, clamp01((t - OFF) / 0.12));
  const s = sec(t);
  const i = Math.min(18, Math.floor(s));
  return lerp(SQ[i], SQ[i + 1], smooth(clamp01((s - i) / 0.25)));
};
export const beat = (t: number) => (t > T0 + 1 && t < OFF ? Math.exp(-((t - T0) % 1) * 8) : 0);
