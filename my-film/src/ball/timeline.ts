/* "My town is held up by ninety-nine balloons. And a hedgehog just moved in." Beats in seconds; voices are cut on to them in scripts/make_ball_audio.py */
import type { VoTrack } from "../kit/v2";
import { clamp01, hash } from "../kit";
import raw from "./vo.json";
export const VO = raw as unknown as VoTrack;
export const DUR = 41.4;
export const LINE = (id: string) => VO.lines.find((l) => l.id === id) as VoTrack["lines"][number];
export const GATE = 3.2; // CUT his face
export const POP1 = 5.62; // 99 becomes 98
export const TIPTOE = 7.0, CORKS = 9.45, AH = 11.75; // CUTs
export const CHOO = 14.3, UPSHOT = 14.62, SLIDE = 15.72; // corks everywhere; CUT up; CUT the square, sideways
export const LEAVE = 16.95; // CUT
export const BLOW = 18.65, BLOW2 = 20.4, BLOW3 = 21.3; // CUTs
export const GULP = 22.45, SPACE = 23.95; // CUTs
export const SHOUT = 26.55, THERE = 27.45; // CUTs
export const BOUNCE = 28.75, SINK = 30.35, DOWN = 31.75, THUD = 33.0; // the tune. CUTs
export const GROUND = 33.35, HUG = 35.75, MOLE = 37.65, DROP = 39.72, WIDE = 40.05; // CUTs, and the town drops a foot
/** Norman pops them to a tune: when each note falls */
export const TUNE: [number, number][] = [[0, 67], [1, 72], [2, 76], [3, 72], [4, 74], [5, 71], [6, 67], [8, 67], [9, 72], [10, 76], [11, 79], [12, 77], [13, 74], [14, 71], [16, 72], [17, 76], [18, 79], [19, 84], [20, 83], [21, 79], [22, 74], [24, 72]].map(([n, k]) => [BOUNCE + 0.42 + n * 0.145, k]);
export const CUTS = [GATE, TIPTOE, CORKS, AH, UPSHOT, SLIDE, LEAVE, BLOW, BLOW2, BLOW3, GULP, SPACE, SHOUT, THERE, BOUNCE, SINK, DOWN, GROUND, HUG, MOLE, WIDE];

/* ---- the balloons over the town: every slot has a birth and a death ---- */
export const MAXB = 400;
const rank = (() => { const o = Array.from({ length: 98 }, (_, i) => i).sort((a, b) => hash(a * 3.7 + 1) - hash(b * 3.7 + 1)), r = new Array<number>(98); o.forEach((x, k) => (r[x] = k)); return r; })();
/** the sneeze takes 67 of them in 1.2 seconds */
const deathA = (i: number) => (i >= 98 ? -1e3 : rank[i] < 31 ? 1e3 : CHOO + 0.14 + 1.15 * ((rank[i] - 31) / 67) ** 0.8);
/** then he blows up 369 more, faster and faster */
const order = (i: number) => (i < 98 ? (rank[i] < 31 ? -1 : rank[i] - 31) : i - 31);
const birthB = (i: number) => { const k = order(i); return k < 0 ? 1e3 : BLOW + 0.25 + (GULP - BLOW - 0.35) * ((k + 0.5) / 369) ** 0.42; };
const deathC = Array.from({ length: MAXB }, (_, i) => { const q = hash(i * 5.3 + 2) * TUNE.length; return TUNE[Math.floor(q)][0] + 0.03 * (q % 1); });
export const pops = (i: number): number[] => { const a = deathA(i); return a > 0 && a < 1e3 ? [a, deathC[i]] : [deathC[i]]; };
/** how big slot i is at t: 0 = not there */
export const alive = (i: number, t: number): number => {
  const a = deathA(i), b = birthB(i), c = deathC[i]; if (t >= c) return 0;
  if (a > 0 && t < a) return 1; if (t >= b) { const q = clamp01((t - b) / 0.3); return q < 1 ? 1 - Math.exp(-6 * q) * Math.cos(9 * q) : 1; } return 0;
};
const N0 = (t: number) => { let n = 0; for (let i = 0; i < MAXB; i++) { const a = deathA(i); if (t < deathC[i] && ((a > 0 && t < a) || t >= birthB(i))) n++; } return n; };
/** what the counter says */
export const count = (t: number) => N0(t) + (t < POP1 ? 1 : 0) + (t >= TUNE[TUNE.length - 1][0] ? 1 : 0);
/** how high the town hangs over the clouds, in metres */
export const height = (t: number): number => {
  const S = (a: number, b: number) => { const q = clamp01((t - a) / (b - a)); return q * q * (3 - 2 * q); }; let y = 15; const d = t - CHOO - 0.2;
  y -= 0.35 * (t > POP1 ? 1 - Math.exp(-(t - POP1) * 5) * Math.cos((t - POP1) * 11) : 0);
  if (d > 0) y -= 8.6 * (1 - Math.exp(-d * 1.7) * Math.cos(d * 2.6));
  y += 3.0 * S(BLOW + 0.8, BLOW3) + 9 * S(BLOW3 - 0.4, GULP + 0.4) + 34 * clamp01((t - GULP + 0.6) / 2.4) ** 1.8 + 1.0 * clamp01((t - SPACE) / 4);
  y -= 47 * clamp01((t - BOUNCE - 0.6) / (DOWN - BOUNCE - 0.3)) ** 1.5; return y;
};
/** 0 = day, 1 = the edge of space */
export const dark = (t: number): number => { const h = height(t); return clamp01((h - 22) / 24); };
