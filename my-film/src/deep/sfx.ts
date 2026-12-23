import { A1, A2, DONT, FALL1, FALL2, HELL, HOLE, MINE, PCT, PLATE, PRESS, PUSH, ROCK, TUBE, WIDE } from "./timeline";
const press = (at: number): [number, string, number][] => [[at, "button", 1.8]];
export const SFX_LIST: [number, string, number][] = [
  [0, "fall", 1.2], ...press(0.12), ...press(PRESS + 0.42), ...press(PRESS + 0.86), ...press(PRESS + 1.3), [TUBE - 0.1, "stop", 1.4], [TUBE + 0.05, "ding", 1.0], [TUBE + 0.1, "train", 1.1],
  [A1, "whoosh", 0.5], ...press(A1 + 0.34), ...press(A1 + 0.6), ...press(A1 + 0.82), [FALL1, "fall", 1.4], [MINE, "stop", 1.6], [MINE + 0.05, "ding", 0.9], [MINE + 0.5, "pick", 0.8], [MINE + 1.33, "pick", 0.8],
  [ROCK, "whoosh", 0.4], [ROCK + 0.15, "sizzle", 1.2], [A2, "whoosh", 0.5], ...press(A2 + 0.34), ...press(A2 + 0.6), ...press(A2 + 0.82), [FALL2, "fall", 1.6], [HOLE + 0.85, "stop", 1.6], [HOLE + 0.95, "ding", 0.8],
  [HOLE + 1.1, "squeeze", 1.2], [WIDE + 0.1, "sizzle", 0.9], [PLATE, "whoosh", 0.5], [PLATE + 0.42, "plate", 1.5], [PCT, "zoom", 1.2], [PCT + 0.1, "boom", 0.9],
  [DONT, "whoosh", 0.4], ...press(PUSH), [PUSH + 0.05, "fall", 2], [PUSH + 0.1, "boom", 1.3], [HELL, "stop", 1.7], [HELL + 0.1, "ding", 1.0], [HELL + 0.1, "fire", 0.45],
];
