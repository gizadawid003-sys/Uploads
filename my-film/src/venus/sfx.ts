import { BLOW, CRUSH, EAST, LAPSE, NAN, OUT, PROB, SQ1, SQ2, SQ3, SUCK, THUMP } from "./timeline";
/* start, file, level (0..2) */
export const SFX_LIST: [number, string, number][] = [
  [0, "wind", 1.0], [0.1, "sizzle", 0.6], [OUT, "whistle", 0.6], [THUMP - 0.02, "thump", 2], [THUMP + 0.36, "clatter", 1.1], [3.66, "shades", 1.0],
  [PROB + 0.15, "goo", 1.1], [7.25, "squelch", 1.0], [7.7, "sizzle", 0.6], [8.3, "squelch", 1.0], [8.98, "goo", 1.0], [9.4, "squelch", 1.0],
  [CRUSH + 0.2, "can", 1.5], [10.08, "can", 1.4], [10.32, "implode", 1.7], [SQ1, "squash", 2], [SQ1 + 0.02, "oof", 0.9], [10.75, "can", 1.2], [SQ2, "squash", 2], [SQ2 + 0.02, "oof", 0.9], [SQ3, "squash", 2], [SQ3 + 0.02, "oof", 0.8], [14.12, "gulp", 0.7],
  [LAPSE + 0.08, "unpop", 1.6], ...[14.78, 15.14, 15.5, 15.84, 16.18, 16.5].map((a): [number, string, number] => [a, "hop", 1.1]), [EAST - 0.05, "shades", 0.6],
  ...[18.5, 18.78, 19.06, 19.34, 19.62, 19.9].map((a, i): [number, string, number] => [a, "step", 0.5 + 0.12 * i]), [19.74, "gulp", 1.0], [NAN, "thump", 0.8], [20.95, "vroom", 1.3], [SUCK + 0.02, "slurp", 0.8], [21.35, "slurp", 1.0], [21.55, "yelp", 0.9], [21.95, "slurp", 1.5], [BLOW - 0.02, "bang", 2], [BLOW + 0.08, "wahey", 0.9], [BLOW + 0.1, "wind", 0.8],
];
