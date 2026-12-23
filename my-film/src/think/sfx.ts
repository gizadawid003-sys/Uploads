import { BEAR, COO, COUNT, DEAD, HARD, HAT, HAT2, KEY, LEM, MORE, NIL, NIL2, NUM, OOPS, PHEW, PIG, POP, YOU, ZERO } from "./timeline";
const th = (at: number, v = 1.1): [number, string, number] => [at, "thought", v];
export const SFX_LIST: [number, string, number][] = [
  [0, "hum", 0.6], [0.02, "ding", 0.9], [0.5, "gulp", 0.8], [HAT, "whoosh", 0.4], th(HAT + 0.04), th(HAT2, 1.5), [PIG, "whoosh", 0.4], th(DEAD, 1.5), [DEAD + 0.45, "coo", 0.5],
  [LEM, "whoosh", 0.4], [LEM + 0.02, "creak", 0.3], [NIL, "whoosh", 0.4], th(NIL + 0.1, 0.8), th(NIL2, 0.8), th(KEY, 1.6), [KEY + 0.6, "eyes", 0.9], ...[0.95, 1.08, 1.21, 1.34, 1.47].map((d): [number, string, number] => [KEY + d, "step", 0.9]), [KEY + 0.95, "whoosh", 0.8],
  [HARD, "whoosh", 0.4], [HARD + 0.05, "strain", 0.45], th(HARD + 0.1), th(HARD + 0.45), th(HARD + 0.8), th(HARD + 1.1),
  [BEAR, "whoosh", 0.4], th(BEAR + 0.35, 0.9), [POP - 0.02, "boom", 1.4], [POP + 0.1, "growl", 1.3], [MORE + 0.1, "growl", 0.8],
  [COUNT, "whoosh", 0.4], ...NUM.map((n): [number, string, number] => [n, "tock", 1.2]), [ZERO, "ding", 1.5], [ZERO + 0.05, "sigh", 1.1],
  [PHEW, "whoosh", 0.3], [OOPS + 0.3, "scratch", 1.4], [COO + 0.05, "flap", 0.4], [YOU - 0.42, "coo", 0.7], [YOU, "whoosh", 0.4], th(YOU + 0.1, 1.2), [YOU + 0.75, "tock", 0.7], [YOU + 1.1, "tock", 0.7], [YOU + 1.45, "tock", 0.7],
];
