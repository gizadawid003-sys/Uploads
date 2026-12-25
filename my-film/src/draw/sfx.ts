import { BACK, CANT, CRASH, DIVE, DOG, DRAWL, FALL, GO, HEAP, HIDE, HOUSE, HPOP, LAND, LEG, LEGPOP, LEGS, LEMON, LOOK, LPOP, OUT, REV, RUB, SEES, SNAP, SUN, SUNPOP, TIP, TRIP, TUCK, WIPE } from "./timeline";
export const SFX_LIST: [number, string, number][] = [
  [0, "lick", 1.2], [0.26, "lick", 1.0], [OUT, "pop", 1.6], [OUT + 0.02, "boing", 0.9], [OUT + 0.18, "bark1", 0.8], [OUT + 0.62, "zoom", 0.4], [OUT + 0.76, "thud", 1.4], [OUT + 0.95, "bark2", 0.8], [OUT + 1.12, "bark3", 0.7],
  [CANT + 0.05, "claws", 0.6], [CANT + 0.16, "squeak", 0.7], [CANT + 0.6, "splat", 1.6],
  [LEGS + 0.02, "claws", 0.6], [REV, "whirr", 1.3], [GO, "zoom", 1.5], [GO + 0.02, "bark2", 0.8], [CRASH, "boing", 1.1], [CRASH + 0.06, "whoop", 0.8], [CRASH + 0.2, "crayons", 1.6], [CRASH + 0.62, "thud", 1.4],
  [SUN, "scrib", 1.4], [SUNPOP, "pop", 1.6], [SUNPOP + 0.05, "shine", 0.9], [SUNPOP + 0.02, "boing", 0.5],
  [HOUSE, "scrib", 0.7], [HPOP, "pop", 1.6], [HPOP + 0.05, "boing", 1.0], [HPOP + 0.32, "ta", 0.7], [TIP, "creak", 1.5], [TIP + 0.36, "fall", 1.0], [FALL, "crash", 2.0], [FALL + 0.2, "blink", 0.8], [FALL + 0.55, "oh", 0.4],
  [LEMON, "scrib", 0.6], [LPOP, "pop", 1.6], [LPOP + 0.06, "boing", 0.7], [LPOP + 0.45, "chatter", 0.8], [LEMON + 1.32, "boing", 0.7], [LEMON + 1.45, "lem", 0.9],
  [RUB + 0.05, "up", 1.2], [RUB + 0.2, "shine", 0.6], [WIPE - 0.02, "rub", 1.9], [WIPE + 0.3, "rub", 1.2],
  [HIDE + 0.05, "chatter", 0.7], [DIVE, "up", 0.9], [DIVE + 0.14, "flat", 1.7], [DIVE + 0.4, "flat", 1.4], [DIVE + 0.76, "blink", 0.8],
  [DOG + 0.02, "claws", 1.1], [DOG + 0.55, "claws", 0.9], [DOG + 0.4, "pant", 0.7], [DOG + 1.42, "drop", 1.4], [DOG + 1.3, "bark2", 0.8], [SEES + 0.02, "gulp", 1.0], [SEES + 0.3, "whine", 0.5],
  [TUCK - 0.04, "squeak", 0.8], [TUCK + 0.34, "blink", 0.8], [TUCK + 0.85, "chatter", 0.6], [TUCK + 1.05, "whimper", 0.8], [LEG + 0.1, "gulp", 0.3],
  [LOOK + 0.35, "sniff", 0.7], [SNAP - 0.34, "strain", 1.1], [SNAP, "snap", 2.0], [SNAP + 0.25, "drop", 0.7], [SNAP + 0.32, "drop", 0.5],
  [DRAWL + 0.14, "scriblong", 1.6], [LEGPOP, "pop", 1.8], [LEGPOP + 0.02, "boing", 1.1], [LEGPOP + 0.05, "magic", 0.9], [LEGPOP + 0.34, "ta", 0.8], [BACK, "pop", 0.9], [BACK + 0.02, "boing", 0.6], [BACK + 0.15, "bark2", 0.9], [BACK + 0.36, "bark1", 0.9], [BACK + 0.58, "bark3", 0.8], [LAND - 0.5, "zoom", 0.8], [LAND - 0.3, "whoop", 0.8], [LAND - 0.1, "pop", 1.5], [LAND, "shine", 0.8],
  [LAND, "steps", 0.8], [LAND + 0.85, "steps", 0.7], [LAND + 0.2, "pant", 0.6], [LAND + 0.05, "bark2", 0.6], [TRIP, "boing", 1.2], [TRIP + 0.05, "whoop", 0.7], [HEAP, "splat", 1.8], [HEAP + 0.25, "ha", 0.9],
  ...[0, 1, 2, 3].map((i): [number, string, number] => [HEAP + 0.62 + i * 0.6283, "lick", 1.0 - 0.1 * i]), [HEAP + 1.0, "ha", 0.6],
];
