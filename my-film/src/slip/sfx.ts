import { BONK, CHAIR, CRAWL, FLING, FLOP, FRIC, GARDEN, LACE, LEMON, LOOP, SHOE1, SHOE2, STOP } from "./timeline";
/* start, file, level (0..2) */
const every = (a: number, step: number, n: number, name: string, v: number): [number, string, number][] => Array.from({ length: n }, (_, i) => [a + i * step, name, v]);
export const SFX_LIST: [number, string, number][] = [
  [0, "house0", 2], [0, "yell", 0.9], [0.45, "doorbell", 0.5], [0.95, "baa", 0.8],
  [FRIC, "scrab", 1.1], [FRIC, "slipby", 0.6], [FLOP + 0.16, "flop", 1.8],
  [LACE + 0.1, "untie", 1.0], [CHAIR - 0.55, "screws", 0.8], [CHAIR, "planks", 1.8], [CHAIR + 0.05, "screws", 0.8],
  [5.25, "zoom", 1.0], [5.9, "baa2", 0.5], [6.52, "scrab", 1.1], [CRAWL + 0.08, "flop", 1.4], ...every(CRAWL + 0.2, 0.24, 4, "swimp", 0.9),
  [9.42, "swimp", 0.7], [9.9, "gulp", 1.0], [10.1, "bell", 0.6], [10.58, "shoeoff", 1.3],
  [SHOE1 - 0.03, "throw", 1.7], [SHOE1 + 0.42, "clonk", 0.8], [SHOE2 - 0.03, "throw", 1.6], [SHOE2 + 0.42, "clonk", 0.8], [11.6, "glide", 0.5],
  [13.32, "swimp", 0.7], [13.0, "engine", 0.8], [LEMON + 0.25, "gulp", 0.9], [15.3, "swimp", 0.7],
  [FLING - 0.02, "fling", 1.9], [FLING + 0.06, "lemfly", 1.0], [16.0, "pass", 2],
  [GARDEN + 0.1, "yay", 0.5], [GARDEN, "birds", 0.6], [BONK, "boing", 1.8], [STOP, "glide", 0.7], [19.45, "grump", 1.0], [LOOP - 0.2, "house", 1.6], [20.6, "doorbell", 0.3], [21.0, "baa2", 0.6],
];
