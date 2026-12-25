import { AGAIN, BONG, CAKE, CRACK, DING, GO, GOT, HUG, JUMP, KNOCK, LAST, LOOP, PIGEON, PUSH, QUIT, ROPE, SEE, SEE2, SNAP, TICK, TON, Y1, Y3, Y5 } from "./timeline";

/* [time, name, volume]. SNAP to BONG is left to the creak and the fall: that is the silence. */
export const SFX_LIST: [number, string, number][] = [
  // the friend, the stone town
  [KNOCK, "knock", 1.3], [PIGEON, "pigeon", 1.1],
  // the big bell
  [ROPE, "rope", 0.9], [ROPE + 0.2, "hnngh", 0.6], [DING, "ringmid", 1.3], [DING, "rush", 0.8], [DING + 0.18, "hicut", 1.2],
  [CRACK, "crack", 1.6], [CRACK + 0.55, "hang", 0.55],
  // the duck weighs a ton
  [TON, "slip", 0.9], [PUSH + 0.15, "push", 0.5], [TICK, "tinyscrape", 0.9], [TICK + 0.12, "sparkle", 0.7], [TICK + 0.45, "tally", 0.8],
  // the years
  ...[Y1, Y3, Y5, LAST].flatMap((y): [number, string, number][] => [[y + 0.05, "push", 0.8], [y + 0.47, "push", 0.65]]),
  [Y1, "rain", 0.6], [Y3, "leaves", 0.7], [Y5, "snow", 0.6], [Y5 + 0.3, "scarf", 0.8], [CAKE + 0.1, "cake", 0.75],
  [QUIT, "huff", 0.8], [QUIT + 0.25, "away", 0.8], [QUIT + 0.95, "comeback", 0.8], [LAST, "birds", 0.45],
  // the fall, the flood of colour
  [SNAP, "snap", 1.3], [BONG, "bong", 2.0], [BONG + 0.03, "whooshout", 0.9], [BONG + 0.15, "town", 0.8],
  [GO, "shake", 0.9], [GO + 0.28, "quacks", 1.2], [GO + 0.75, "waddle", 0.8], [GO + 0.3, "crowd", 0.3],
  // the grey comes back
  [AGAIN, "creep", 0.9], [GOT, "freeze", 1.3], [GOT + 0.35, "worried", 1.1], [GOT + 0.55, "fray", 0.8],
  // one blink later
  [JUMP, "gasp", 1.1], [SEE + 0.4, "pant", 0.8], [SEE2 + 0.06, "cane", 0.8], [SEE2 + 0.42, "oldquack", 1.3],
  [HUG, "hug", 1.1], [LOOP + 0.45, "hi", 1.4],
];
