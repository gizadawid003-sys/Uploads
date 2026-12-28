import { C1, C2, C3, CATCH, DIVE, DOWN, FINAL, G1, G2, G3, GOT, HAUL, HOME, LEAVE, LETGO, NOPE, OPEN, POLE, POPS, RISE, S1, S2, S3, SLIP, TIGHT, TOWN } from "./timeline";
/* one sound per contact: [time, file, volume] */
export const SFX_LIST: [number, string, number][] = [
  // the last finger
  [0.02, "strain", 0.13], [POPS[0], "squeak", 0.2], [POPS[0] + 0.02, "pop", 0.26],
  ...POPS.slice(1).flatMap((p, i): [number, string, number][] => [[p - 0.1, "squeak", 0.13 + 0.015 * i], [p, "pop", 0.34]]),
  [1.0, "strain", 0.12], [SLIP, "pop", 1.2], [SLIP + 0.01, "clang", 0.45], [SLIP, "up", 0.45], [SLIP + 0.03, "aah", 0.25],
  // past the neighbours
  [RISE - 0.04, "whoosh", 0.28], [RISE + 0.1, "pour", 0.2], [RISE + 1.2, "coo", 0.7],
  // got you
  ...[0.02, 0.16, 0.3].map((d): [number, string, number] => [GOT + d, "step", 0.6]), [CATCH - 0.4, "whoosh", 0.6], [CATCH, "grab", 1.2], [CATCH + 0.03, "boing", 0.7], [NOPE + 0.3, "squeak", 0.3], [NOPE + 0.35, "up", 0.35],
  // grab, grab, grab
  [G1, "whoosh", 0.6], [C1, "grab", 1.1], [C1, "poof", 0.9], [C1 + 0.02, "boing", 0.45],
  [G2, "whoosh", 0.6], [C2, "grab", 1.1], [C2 + 0.02, "paper", 0.8], [C2 + 0.02, "boing", 0.5],
  [G3, "bark", 0.7], [C3, "chomp", 1], [C3 + 0.02, "grab", 0.7], [C3 + 0.02, "boing", 0.55],
  // the whole town
  ...Array.from({ length: 13 }).map((_, i): [number, string, number] => [TOWN + 0.1 + 2.1 * (1 - Math.pow(1 - i / 13, 1.5)), "grab", 0.32 + 0.02 * i]), [TOWN, "up", 0.6],
  // the edge of the sky
  [LETGO - 0.05, "wind", 0.75], [LETGO + 0.3, "strain", 0.4],
  // all the way down
  [DIVE - 0.05, "dive", 0.95], [DIVE + 0.35, "whoosh", 0.8], [DIVE + 0.85, "whoosh", 0.5], [DIVE + 1.3, "whoosh", 0.5], [POLE - 0.35, "strain", 0.5],
  [POLE, "twang", 1.3], [POLE + 0.02, "clang", 0.8], [POLE + 0.12, "rope", 0.6],
  // it holds
  [TIGHT + 0.1, "rope", 0.9], [TIGHT + 0.1, "grab", 0.8], [TIGHT + 0.12, "gasp", 0.4], [TIGHT + 0.15, "wind", 0.35], [TIGHT + 0.5, "sniff", 0.5],
  // hand over hand
  ...[0, 1, 2].flatMap((i): [number, string, number][] => [[HAUL - 0.1 + i * 0.38, "heave", 0.6], [HAUL - 0.08 + i * 0.38, "rope", 0.7], [HAUL + 0.06 + i * 0.38, "step", 0.6]]),
  [DOWN, "whoosh", 0.7], [DOWN + 0.05, "wind", 0.5], [DOWN + 0.35, "sniff", 0.5], [HOME - 0.35, "whoosh", 0.6],
  [HOME + 0.34, "hug", 1.2], [HOME + 0.36, "cheer", 0.7], [HOME + 0.5, "bark", 0.3], [HOME + 1.2, "sniff", 0.4],
  // a different hand every day
  [S1, "bell", 0.4], ...[0.1, 0.37, 0.64, 0.91, 1.18].map((d): [number, string, number] => [S1 + d, "step", 0.6]),
  [S2, "whoosh", 0.4], [S2 + 0.02, "bell", 0.35], [S2 + 0.2, "tie", 0.9], [S3 + 0.02, "snore", 0.55], [S3 + 0.02, "tie", 0.3],
  // your turn
  [FINAL, "whoosh", 0.35], [OPEN - 0.02, "tie", 0.55], [OPEN + 0.08, "swish", 0.7], [OPEN + 0.95, "swish", 0.35], [LEAVE - 0.05, "swish", 0.8], [LEAVE + 0.12, "gasp", 0.45], [LEAVE + 0.1, "up", 0.5],
];
