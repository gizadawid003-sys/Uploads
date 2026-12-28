import { ASKS, BACK, DUR, END, FIRE, GO, LAND, MUCH, NEVER, OPEN, PEAS, PLEAD, POINT, REP, REPN, SCARF, SLAM, SQ, WAVE, WORSE, WRAP } from "./timeline";
export const SFX_LIST: [number, string, number][] = [
  ...SQ.flatMap((q): [number, string, number][] => [[q - 0.1, "squish", 1.0], [q + 0.12, "melt", 0.4]]), [SCARF - 0.2, "drip", 0.6], [SCARF, "whoosh", 0.4],
  [WRAP, "cloth", 0.9], [WRAP + 0.35, "cloth", 0.8], [WORSE, "squish", 1.1], [WORSE + 0.15, "melt", 0.7], [FIRE, "whoosh", 0.4], [FIRE, "fire", 0.5], [MUCH, "squish", 1.1], [MUCH + 0.12, "melt", 0.8],
  [WAVE, "whoosh", 0.35], ...Array.from({ length: 5 }).map((_, i): [number, string, number] => [WAVE + 0.15 + i * 0.57, "wag", 0.4]), [BACK + 0.1, "wag", 0.4],
  [PLEAD + 0.05, "sniff", 0.5], [PLEAD + 1.45, "drip", 0.8], [PLEAD + 1.75, "drip", 0.6],
  [NEVER, "whoosh", 0.3], ...[0, 1, 2].flatMap((i): [number, string, number][] => [[REP + i * REPN, "click", 1.4], [REP + i * REPN + 0.16, "pop", 0.7]]), [POINT, "whoosh", 0.5], [LAND, "ding", 1.0], [LAND, "hum", 0.5],
  ...Array.from({ length: 5 }).map((_, i): [number, string, number] => [GO + 0.03 + i * 0.12, "step", 0.8]), [OPEN, "open", 1.1], [SLAM - 0.45, "squish", 0.7], [SLAM, "slam", 1.6],
  [PEAS - 0.02, "open", 0.8], [PEAS, "hum", 0.45], [PEAS + 0.1, "pop", 0.9], [PEAS + 0.4, "ding", 0.35], [END, "step", 0.5], [ASKS + 0.4, "aww", 0.9], [DUR - 0.3, "squish", 0.7],
];
