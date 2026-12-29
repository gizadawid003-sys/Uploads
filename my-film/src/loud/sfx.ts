import { BATH, BIG, BURST, FISH, FLOOD, MIME, NAN, OH, PALM, RISE, SUNSET, WHAT } from "./timeline";
/* start, file, level (0..2) */
export const SFX_LIST: [number, string, number][] = [
  [0, "shock", 2], [1.0, "rattle", 0.6], [2.42, "rattle", 0.7], [4.2, "muffs", 2],
  [NAN + 0.02, "pop", 1.0], [NAN + 0.05, "nan1", 0.9], [WHAT, "what", 1.0], [WHAT + 0.72, "duck", 0.7],
  [MIME, "pop", 0.6], [MIME + 0.1, "tap", 0.9], [9.0, "swim", 1.1], [9.75, "nan2", 0.8], [FISH, "what", 0.6], [BIG + 0.02, "nan2", 1.0], [BIG + 0.15, "what", 0.7], [PALM + 0.1, "smack", 1.4],
  [SUNSET + 1.42, "pop", 1.2], [SUNSET + 1.0, "crickets", 0.9], [SUNSET + 1.62, "owl", 0.6], [BATH + 0.0, "inhale", 0.9], [15.70, "echo", 0.7],
  [OH - 0.1, "trickle", 1.0], [OH + 0.3, "what", 0.5], [18.1, "groan", 1.0], [18.28, "spurt", 1.1], [BURST - 0.02, "burst", 2], [BURST + 0.06, "whee", 0.9], [BURST + 0.2, "duck", 1.0], [FLOOD, "wave", 1.6], [FLOOD + 0.25, "whee", 0.7], [20.3, "splosh", 1.1], [RISE + 0.02, "cock", 0.6], [RISE + 0.36, "shock", 1.5],
];
