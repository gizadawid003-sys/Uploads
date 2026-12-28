import { ANSWER, BLAT, BREACH, CALM, FACE, GS, LAST, LOW, NAVY, NIGHTS, NOTE, NOTHING, ODD, QUIET, SHARP, SORRY, TUBA, UP } from "./timeline";
export const SFX_LIST: [number, string, number][] = [
  [0, "lap", 0.5], [0.02, "eyeopen", 0.9], [0.32, "gasp", 0.7], [1.2, "rise", 0.5],
  [LOW, "plunge", 0.8], [LOW + 0.1, "bub", 0.5], [UP - 0.02, "zing", 0.6],
  [NAVY, "tape", 0.55], [NAVY + 0.02, "pens", 0.5], [ODD, "scratch", 0.9], [FACE - 0.03, "paper", 0.9], [SHARP - 0.02, "paper", 0.6], [GS, "ding", 0.6],
  [TUBA, "whoosh", 0.5], [TUBA + 0.1, "creak", 0.6], [BLAT - 0.42, "inhale", 0.8], [BLAT, "blat", 1.7], [BLAT + 0.12, "pop", 0.8], [BLAT + 0.75, "slosh", 0.6], [BLAT + 1.48, "plop", 1.0], [SORRY - 0.3, "blink", 0.4],
  [NIGHTS, "toot", 0.8], [NIGHTS + (NOTHING - NIGHTS) / 3, "toot2", 0.8], [NIGHTS + (NOTHING - NIGHTS) / 3, "rain", 0.6], [NIGHTS + ((NOTHING - NIGHTS) * 2) / 3, "toot3", 0.8], [NOTHING, "lap", 0.6], [NOTHING + 0.15, "sigh", 0.7],
  [LAST, "lap", 0.5], [NOTE - 0.6, "inhale", 0.7], [NOTE, "shimmer", 0.5], [QUIET, "lap", 0.7], [ANSWER + 0.05, "rattle", 0.7], [ANSWER + 0.25, "rise2", 0.9],
  [BREACH - 0.05, "burst", 1.8], [BREACH + 0.35, "pour", 0.9], [CALM - 0.42, "crash", 1.5], [CALM + 0.1, "drizzle", 0.5], [CALM + 0.5, "lap", 0.5],
];
