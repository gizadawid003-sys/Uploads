import { ALL, BACK, CLICK, DARK, DOES, IDEA, JOKES, LEM, LIFE, MORN, PEEL, TURN, UP, WORSE } from "./timeline";
export const SFX_LIST: [number, string, number][] = [
  [0, "swish", 0.5], [0.24, "swish", 0.5], [0.48, "swish", 0.5], [TURN - 0.05, "whoosh", 0.6], [BACK, "whoosh", 0.5], [BACK + 0.14, "eyes", 1.2],
  [UP, "whoosh", 0.4], [PEEL - 0.1, "peel", 1.5], [PEEL + 0.4, "step", 0.9], [PEEL + 0.62, "step", 0.8],
  [LIFE, "whoosh", 0.6], [LIFE + 0.12, "thud", 0.9], [JOKES, "whoosh", 0.5], [JOKES + 0.35, "laugh", 0.9], [LEM, "whoosh", 0.4], [LEM + 0.4, "thud", 0.6], [WORSE, "whoosh", 0.4], [WORSE + 0.1, "drain", 1.0], [WORSE + 0.2, "laugh", 0.35],
  [IDEA, "whoosh", 0.5], [CLICK - 0.72, "eyes", 0.7], [CLICK, "click", 2], [CLICK + 0.02, "down", 1.3],
  ...[0.3, 0.5, 0.7].map((d): [number, string, number] => [DARK + d, "eyes", 0.9]), ...Array.from({ length: 9 }).map((_, i): [number, string, number] => [DARK + 1.0 + i * 0.11, "eyes", 0.5]), [ALL, "boom", 1.5], [ALL + 0.1, "breath", 0.9],
  [MORN, "bird", 0.7], [DOES, "swish", 0.6], [DOES + 0.24, "swish", 0.6], [DOES + 0.48, "swish", 0.6], [DOES + 0.72, "swish", 0.5],
];
