/* STARS: "I just switched off every star." Nothing happens, because the light is old. The nearest star goes out about four years later. */
import raw from "./vo.json";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { ring } from "../kit/motion";
import type { VoTrack } from "../kit/v2";
export const VO = raw as unknown as VoTrack;
export const DUR = 22.6;
export const LINE = (id: string) => VO.lines.find((l) => l.id === id) as VoTrack["lines"][number];
/** the beats */
export const CLUNK = 0.42, LAND = 0.95, NOTH = 2.3, YANK = 3.42, OLD = 4.18, WAY = 6.1, FOUR = 8.4, POP1 = 9.62, SKY = 10.2, BLACK = 12.0, CLIVE = 13.5, SWING = 13.95, BACK = 15.25, CLUNK2 = 15.95, WAIT = 16.95, LAPSE = 18.15, PING = 19.45, FULL = 20.7, JUMP = 21.0, GRAB = 21.62;
/** 30 stars you can point at. 0 is the nearest one. d = where in the sky (-z is ahead), s = size, off / back = when we see it go and return */
export type Star = { d: V3; s: number; off: number; back: number; c: V3 };
const XY: [number, number][] = [[0, 33], [-9, 44], [10, 41], [-15, 31], [15, 29], [-5, 53], [6, 57], [-13, 60], [14, 52], [-19, 48], [20, 42], [1, 64], [-8, 24], [9, 21], [-22, 38], [23, 55], [-3, 41], [4, 47], [-12, 52], [17, 62], [-17, 69], [8, 70], [-25, 26], [25, 24], [-2, 74], [12, 34], [-7, 36], [-20, 57], [3, 27], [18, 71]];
export const STARS: Star[] = XY.map(([a, e], i) => { const A = (a * Math.PI) / 180, E = (e * Math.PI) / 180, u = i / 29; return { d: [Math.sin(A) * Math.cos(E), Math.sin(E), -Math.cos(A) * Math.cos(E)], s: i === 0 ? 1.7 : 0.75 + 0.6 * hash(i * 3.3), off: i === 0 ? POP1 : SKY + 0.1 + (BLACK - SKY - 0.35) * (1 - (1 - u) ** 1.6), back: i === 0 ? PING : PING + 0.45 + 0.85 * u, c: i % 4 === 1 ? [1, 0.72, 0.5] : i % 4 === 3 ? [0.62, 0.78, 1] : [1, 0.95, 0.8] }; });
/** the thousands of others: how many are still showing */
export const rest = (t: number) => (t < BACK ? 1 - clamp01((t - SKY - 0.35) / (BLACK - SKY - 0.45)) : smooth((t - PING - 0.6) / 0.8));
const run = (t: number, K: [number, number][]) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), a = K[i - 1][1], b = K[i][1]; return b > 40 ? Math.exp(lerp(Math.log(Math.max(1, a)), Math.log(b), u)) : lerp(a, b, u); } return K[K.length - 1][1]; };
/** years since the cord was pulled. Alpha Centauri 4, Sirius 8, the far ones thousands */
export const years = (t: number) => (t < BACK ? run(t, [[FOUR, 0], [FOUR + 0.75, 4], [SKY, 4], [SKY + 0.35, 8], [BLACK - 0.2, 2600]]) : run(t, [[LAPSE, 0], [PING, 4], [PING + 0.35, 4], [FULL, 2600]]));
export const beard = (t: number) => (t < BACK ? 0.22 * smooth((t - FOUR) / 0.7) + 0.78 * clamp01((t - SKY) / (BLACK - SKY)) : t < JUMP ? 1 : 0);
/** where the handle of the star cord is */
export const REST = 1.92;
export const CORDX = 0.0, CORDZ = -0.35;
const pull = (t: number, at: number, d = 0.52): number => { const a = t - at; return a < -0.32 ? 0 : a < 0 ? -d * smooth((a + 0.32) / 0.32) ** 2 : a < 0.42 ? -d : 0.42 * ring(a - 0.42, 2.6, 4) - d * Math.exp(-(a - 0.42) * 16); };
export const handle = (t: number): V3 => {
  let y = 0;
  if (t < NOTH) y = pull(t, CLUNK);
  else if (t < OLD) y = [0, 0.27, 0.54].reduce((s, o) => s - 0.42 * Math.max(0, Math.sin(Math.PI * clamp01((t - YANK - o + 0.04) / 0.22))), 0);
  else if (t > BACK && t < WAIT + 0.3) y = pull(t, CLUNK2);
  else if (t > JUMP) y = t < GRAB ? 0 : -0.10 * smooth((t - GRAB) / 0.12);
  const sw = t < NOTH ? 0.10 * Math.sin(t * 5 + 0.6) * Math.exp(-t * 0.9) : t > GRAB ? 0.20 * Math.sin((t - GRAB) * 5) : 0.02 * Math.sin(t * 1.3);
  return [CORDX + sw, REST + y, CORDZ];
};
