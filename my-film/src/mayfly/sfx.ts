import { ALREADY, BDAY, BEAT, BURP, CAKE, CANT, CLOCK, DANCE, DUR, FLY, HATON, HB, LAKE, LAND, MAY, MORN, MOUTHS, ONE, PIPE, SAW, SEA, SEE, TEAR, WIDE, ZERO } from "./timeline";
type S = [number, string, number];
const B1 = CANT + 0.12, B2 = CANT + 0.42, NB = 6, step = (BURP - PIPE - 0.02) / NB;
const many = (n: number, f: (i: number) => S[]) => Array.from({ length: n }).flatMap((_, i) => f(i));
export const SFX_LIST: S[] = [
  // hook: she buzzes on his nose
  [0, "wings", 0.42], [0.02, "happy", 0.45], [0.56, "boop", 0.7], [ONE, "ask", 0.45], [ONE + 0.62, "happy", 0.5], [CAKE - 0.55, "wings", 0.4],
  // a birthday every hour
  ...many(3, (i): S[] => [[CAKE + i * HB - 0.02, "cake", 1.0], [CAKE + i * HB, "popper", 0.7], [CAKE + i * HB + 0.04, "horn", [0.4, 0.45, 0.5][i]], [CAKE + i * HB + 0.12, "wings", 0.26]]),
  // no mouth
  [B1 - 0.3, "whoosh", 0.25], [B1, "squish", 1.1], [B2, "squish", 1.2], [MAY - 0.02, "whoosh", 0.35], [MAY + 0.36, "tap", 0.5], [MAY + 0.58, "tap", 0.5], [MOUTHS - 0.1, "boing", 0.7],
  // twenty-four cakes
  ...many(NB, (i): S[] => [[PIPE + i * step + 0.02, "whoosh", 0.3], [PIPE + (i + 0.6) * step, "chomp", 1.0], [PIPE + (i + 0.6) * step + 0.07, "clink", 0.42]]), [BURP, "burp", 1.05], [BURP + 0.06, "whoosh", 0.4],
  // the sea
  [SEA, "gull", 0.4], [SEE, "whoosh", 0.45], [SEE + 0.12, "splash", 0.85], [SEE + 0.1, "happy", 0.55], [SEE + 0.3, "wings", 0.36], [SEE + 0.7, "happy", 0.6], [SEE + 0.85, "gull", 0.35],
  // the paper plane
  [FLY - 0.05, "whoosh", 0.8], [FLY, "wind", 0.45], [FLY + 0.75, "whoosh", 0.45], [FLY + 1.35, "happy", 0.55],
  // first dance
  [DANCE, "popper", 0.4], ...many(4, (i): S[] => [[DANCE + i * BEAT, i % 2 ? "boop" : "pop", 0.45]]), [DANCE + 2 * BEAT, "wings", 0.55], [DANCE + 2.2 * BEAT, "happy", 0.6],
  // then he saw the clock
  [CLOCK - 0.02, "stop", 0.9], ...many(7, (i): S[] => [[CLOCK + 0.02 + i * 0.42, i % 2 ? "tock" : "tick", 0.75 + (i < 5 ? 0.1 * i : 0.2)]]), [SAW + 1.2, "ask", 0.35],
  [TEAR + 0.1, "sniff", 0.6], [TEAR + 0.3, "drip", 0.8], [TEAR + 0.44, "wipe", 0.6], [TEAR + 0.95, "coo", 0.55], [TEAR + 1.15, "hug", 0.6],
  [LAKE + 0.35, "ask", 0.35], [LAKE + 0.6, "wings", 0.35], [ZERO - 0.12, "shimmer", 1.1], [ZERO + 0.48, "pat", 0.8], [WIDE - 0.5, "swarm", 0.7], [WIDE + 1.0, "swarm", 0.5],
  // a new one
  [MORN - 0.1, "birds", 0.4], [MORN + 0.3, "sniff", 0.4], [LAND - 0.76, "arrive", 0.8], [LAND, "boop", 0.8], [LAND + 0.24, "pop", 0.8], [LAND + 0.42, "ask", 0.6], [HATON, "pat", 1.1], [HATON + 0.08, "ding", 0.55], [HATON + 0.28, "spin", 0.6], [HATON + 0.3, "happy", 0.7], [HATON + 0.45, "wings", 0.45], [DUR - 0.75, "wings", 0.5],
];
void ALREADY; void BDAY;
