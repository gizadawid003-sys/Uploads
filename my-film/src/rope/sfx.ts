import { CAR, DUR, FOLLOW, FREE, GOCAR, GRAB, HARD, HIM, HITC, LET, OOH, OUCH, PCAC, PCAR, ROUND, WAIT, Y1, Y2, Y3 } from "./timeline";
export const SFX_LIST: [number, string, number][] = [
  [0, "yoink", 0.7], [0.4, "thud", 1.2], [0.42, "slide", 0.6], [1.0, "strain", 0.7], [Y1, "yoink", 1.0], [Y1 + 0.52, "thud", 1.3], [Y1 + 0.54, "slide", 0.7],
  [HARD, "whoosh", 0.4], [HARD + 0.15, "strain2", 0.8], [Y2, "yoink", 1.2], [HITC, "cactus", 1.5], [Y2 + 0.84, "thud", 1.4], [Y2 + 0.86, "slide", 0.7],
  [CAR, "whoosh", 0.4], [CAR + 0.05, "idle", 0.6], [GOCAR, "engine", 1.0], [Y3, "yoink", 1.3], [Y3 + 0.08, "aah", 1.1], [Y3 + 0.45, "whoosh", 0.6], [Y3 + 1.0, "thud", 1.4], [Y3 + 1.06, "honk", 0.8],
  [FOLLOW, "whoosh", 0.4], ...Array.from({ length: 11 }).map((_, i): [number, string, number] => [FOLLOW + 0.12 + i * 0.17, "step", 0.6]), [PCAR + 0.05, "whoosh", 0.4], [OUCH, "cactus", 1.1], [OUCH + 0.03, "aah", 0.8], [PCAC + 0.4, "run", 0.4], [WAIT - 0.05, "skid", 1.0], [WAIT + 0.75, "pop", 0.8],
  [ROUND - 0.05, "whoosh", 0.8], [HIM - 0.12, "whoosh", 0.9], [HIM + 0.18, "thud", 1.0], [HIM + 0.6, "ding", 0.6],
  [LET, "whoosh", 0.4], [LET + 0.66, "drop", 1.0], [FREE + 0.12, "pop", 0.6], [FREE + 0.55, "step", 0.6], [OOH + 0.5, "drop", 0.5], [GRAB - 0.02, "strain", 0.8], [DUR - 0.12, "yoink", 0.7],
];
