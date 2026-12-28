import { B1, B2, B3, CHOO, DAY, DUR, FINE, FIVE, LATE, N, NOSE, PEP, SIX, WAKE, YOU, nthBlink } from "./timeline";
export const SFX_LIST: [number, string, number][] = [
  [B1 - 0.12, "lid", 2], [B1 + 0.05, "tock", 0.9], [B1 + 0.2, "munch", 0.9], [B2 - 0.12, "lid", 2], [B2 + 0.02, "cheer", 0.8], [B3 - 0.12, "lid", 2], [B3 + 0.08, "deflate", 0.9],
  ...Array.from({ length: N }).flatMap((_, i): [number, string, number][] => [[nthBlink(i + 1) - 0.05, "tock", 0.6], [nthBlink(i + 1), "pop", 0.35]]),
  [FINE, "whoosh", 0.6], [FINE + 0.05, "tape", 1.1], [FINE + 0.25, "tape", 0.9], [DAY, "whoosh", 0.7], [DAY + 0.1, "pages", 0.9], [DAY + 1.3, "pages", 0.8], [SIX, "boom", 1.1],
  [PEP, "whoosh", 0.5], [PEP + 0.15, "grind", 0.9], [PEP + 0.8, "grind", 0.9], [NOSE - 0.2, "inhale", 1.3], [CHOO, "achoo", 2], [CHOO, "sneeze", 1.4], [WAKE - 0.1, "creak", 0.8], [WAKE + 0.5, "crow", 0.6],
  [LATE, "tock", 0.4], [YOU, "whoosh", 0.6], ...[0, 1, 2, 3, 4].map((i): [number, string, number] => [FIVE - 0.5 + i * 0.11, "pop", 0.7]), [DUR - 0.2, "lid", 1.8],
];
