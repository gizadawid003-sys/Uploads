import { ASK, BURP, CASH, CHOMP, CREAK, EATEN, EATS, EIGHT, FOUR, HALF, KILLS, LEM, MATH, ONE, OPEN1, OPEN4, OUT, RULE, WHEN } from "./timeline";
export const SFX_LIST: [number, string, number][] = [
  [0, "thump", 1.3], [0.02, "growl", 0.8], [0.66, "thump", 1.1], ...Array.from({ length: 9 }).map((_, i): [number, string, number] => [CASH + 0.035 * (i + 1), "coin", 0.6]), [EATS, "slam", 1.6], [EATS + 0.02, "growl", 1.4],
  [RULE, "whoosh", 0.4], ...[0, 1, 2, 3].map((i): [number, string, number] => [RULE + i * 0.36, "coin", 0.9 + 0.15 * i]), [WHEN, "thump", 0.9], [WHEN + 0.5, "gulp", 0.8],
  [ONE, "whoosh", 0.4], [OPEN1 - 0.05, "door", 1.0], [OPEN1 + 0.08, "cash", 1.2], [FOUR, "whoosh", 0.4], [OPEN4 - 0.05, "door", 1.0], [OPEN4 + 0.08, "cash", 1.5], [OPEN4 + 0.15, "cheer", 0.7],
  [HALF, "whoosh", 0.4], ...[0, 1, 2, 3, 4].map((i): [number, string, number] => [EATEN + i * 0.12, "chomp", 1.2]), [MATH, "whoosh", 0.4], ...Array.from({ length: 9 }).map((_, i): [number, string, number] => [MATH + 0.17 + 0.075 * i, "coin", 0.35 + 0.05 * i]), [EIGHT + 0.25, "ding", 1.4],
  [KILLS, "whoosh", 0.4], ...Array.from({ length: 8 }).map((_, i): [number, string, number] => [KILLS + 0.35 + i * 0.085, "chomp", 1.1]), [OUT, "whoosh", 0.7], ...Array.from({ length: 6 }).map((_, i): [number, string, number] => [OUT + 0.04 + i * 0.147, "step", 0.8]),
  [LEM, "whoosh", 0.4], [LEM + 0.2, "thump", 0.8], [CREAK, "creak", 1.4], [CREAK + 0.25, "growl", 1.0], [CHOMP - 0.02, "chomp", 2], [CHOMP, "slam", 1.3], [CHOMP + 0.45, "shoe", 0.8], [BURP, "burp", 1.8], [ASK, "whoosh", 0.4], [ASK + 0.3, "thump", 0.9], [ASK + 0.96, "thump", 0.9], [ASK + 1.5, "growl", 0.7],
];
