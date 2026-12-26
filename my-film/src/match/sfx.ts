import { BURNT, CAKE, CHOOSE, DAY, DOWN, FIRE, GLOW, GO, GRAB, HID, HID2, HID3, INHALE, KID, LATE, LIGHT, MAN, OFFER, PATCH, PLAN, PUFF, RIVER, SNIFF, STRIKE, TICK, TOP, TOUCH, UPALL, WIDE, WINDOWS } from "./timeline";

type S = [number, string, number];
/** printed by the script: the part of the first beat that the player's fade-in eats */
const M0 = 1.39;
/** a match: 0.17 s of scratch, so that the flare is what lands on the beat */
const SCRATCH = 0.17, FULL = 30.58;
/* [time, name, volume] */
export const SFX_LIST: S[] = [
  // frame 0: a sunny day, the end of the puff, and somebody pulls the plug
  [0, "m0", M0], [0, "gust", 1.5], [0, "birds0", 1.0], [TICK, "switch", 2.0], [TICK, "switch", 0.3], [TICK + 0.03, "unplug", 1.45], [0.95, "crickets", 1.0],
  [1.1, "chute1", 1.35], [1.38, "chute2", 1.5], [1.66, "chute3", 1.4], [GRAB, "grab", 1.8],
  // the plan, in chalk
  [PLAN, "chalkA", 1.5], [PLAN + 1.0, "chalkB", 2.0], [GO - 0.1, "chalktap", 2.0],
  // off he goes. Everybody else hides
  [GO + 0.02, "scamper", 1.3], [HID, "bed", 1.7], [HID2, "safe", 2.0], [HID3, "locks", 1.8], [HID3 + 0.3, "chains", 0.6],
  // the dead sun
  [TOP, "wind1", 0.5], [TOP + 0.06, "lean", 0.9], [TOP + 0.24, "rung", 0.5], [TOP + 0.36, "rung", 0.55],
  [STRIKE - SCRATCH, "strike", 1.5], [STRIKE, "flameP", 0.6], [TOUCH, "touch", 0.7], [PATCH, "patch", 0.8], [9.55, "fingers", 0.4],
  // somebody is crying
  [SNIFF, "sob", 0.55], [11.17, "sniffle", 0.35], [12.29, "sniffle", 0.35], [CHOOSE + 0.02, "look1", 0.3], [CHOOSE + 0.17, "look2", 0.3], [CHOOSE + 0.32, "look3", 0.3],
  // down the ladder: breath, wood, grass
  [DOWN, "shiver", 0.22], [DOWN + 0.02, "exhale", 0.25], ...[0.2, 0.44, 0.68, 0.92, 1.14].map((d, i): S => [DOWN + d, "rungsoft", 0.34 - 0.03 * i]), ...[1.42, 1.66, 1.88].map((d): S => [DOWN + d, "grass", 0.22]), [DOWN + 0.35, "sundie", 0.24], [DOWN + 1.0, "sniffle", 0.25],
  [LIGHT, "light", 0.5], [LIGHT, "flameC", 0.34], [BURNT, "burnt", 0.4], [GLOW + 0.12, "ohh", 0.22], [GLOW + 0.78, "coo", 0.2],
  [OFFER, "lift", 0.2], [OFFER + 0.42, "speck", 0.4], [OFFER + 0.85, "speckout", 0.35], [OFFER + 1.02, "oh", 0.22],
  // one light in a dark country
  [WIDE - 0.02, "wind2", 0.65],
  // everybody else
  [MAN + 0.1, "hm", 0.5], [MAN + 0.45, "bedcreak", 0.35], [WINDOWS - 0.152, "mini1", 0.55], [WINDOWS + 0.09, "mini2", 0.45], [WINDOWS + 0.14, "mini3", 0.45], [WINDOWS + 0.2, "mini4", 0.45], [WINDOWS + 0.42, "thirty", 0.8], [WINDOWS + 0.1, "unlock", 0.6],
  [RIVER, "river", 0.8], [UPALL, "holdup", 0.6],
  // the sun catches
  [FIRE, "whoomph", 1.1], [FIRE + 0.05, "sweep", 1.15], [FIRE + 0.3, "aah", 0.65], [FIRE, "hum", 0.45], [26.0, "birds1", 0.35], [DAY, "cheer", 1.1],
  // Lemon, too late
  [LATE - 0.12, "skid", 1.0], [LATE + 0.4, "tada", 0.6], [LATE + 0.2, "swingA", 0.6], [LATE + 0.55, "swingB", 0.5], [LATE + 0.86, "swingA", 0.4], [LATE + 0.98, "fzz", 0.7],
  // the biggest birthday candle ever
  [CAKE + 0.08, "wow", 0.5], [CAKE + 0.32, "look3", 0.6], [INHALE, "vacuum", 1.8], [29.85, "hat", 0.9], [29.5, "lean2", 0.5], [30.0, "cheeks", 0.6], [FULL + 0.06, "look2", 0.3], [PUFF, "puff", 1.8],
];
