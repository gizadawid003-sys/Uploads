import { BONK, BREATH, COMETS, CRASH, DOOR, DROOP, FACE, FALL, FLOWER, FOUR, GIVE, GONE, HANDS, HI, HOLD, HOLDUP, HUG, HUSH, LEAN, LOOK, LOVE, MILL, MUTE, NO, OH, OUTW, OW, PAT, PHEW, PLASTER, RAIN, SAY, SCREAM, SING, SLOTS, STOP, STREET, TEN, THINK, TOWN, TUG, VO, WRITE } from "./timeline";

type S = [number, string, number];
/** the player turns effects down while someone speaks; clunks on a spoken word are asked for louder so they still land */
const spoken = (t: number) => VO.lines.some((l) => t > l.start - 0.25 && t < l.end);
/** the counter drops to n: heavy wood plus a tiny bell, one step down the scale each time */
const clunk = (t: number, n: number, v = 0.95, sv = 2): S[] => [[t, `clunk${n}`, spoken(t) ? sv : v], [t, `tink${n}`, spoken(t) ? sv * 0.9 : v * 0.45]];

/* [time, name, volume] */
export const SFX_LIST: S[] = [
  // the 10, holding its breath (humend runs into humstart at the loop)
  [0, "humstart", 0.5], [0.5, "tink10", 1.1], [2.9, "mm", 1.6],
  // shower
  [MILL, "water", 0.65], [3.2, "shower1", 0.8], [MILL + 0.35, "whirrdown", 0.55], [5.92, "shower2", 1.3], [6.1, "clunk10", 0.7], [6.1, "tink10", 0.35],
  // the toe
  [6.53, "walk", 0.7], [OW - 0.07, "stub", 1.7], ...clunk(OW, 9), [7.62, "throb", 0.3], ...clunk(OH, 8), ...clunk(NO, 7), [PLASTER - 0.1, "plaster", 1.0],
  // the desk
  [WRITE + 0.05, "pencil", 0.8], [HOLDUP - 0.25, "nanwave", 0.4], [HOLDUP, "glass", 0.7], [HI - 0.31, "peel", 0.7], ...clunk(HI, 6), [DROOP + 0.02, "cardflop", 0.5],
  // the street
  [STREET, "chatter", 0.8], [STREET + 0.05, "ropecreak", 0.5], [FALL, "ropesnap", 1.1], [FALL + 0.05, "fallwind", 0.55], [LOOK - 0.26, "rip", 0.9], ...clunk(LOOK, 5, 1, 1.45), ...clunk(OUTW, 4, 1, 1.45),
  [CRASH, "crash", 1.35], [HUSH - 0.17, "keystuck", 0.6], [17.75, "plip", 0.6],
  // four left
  [FOUR + 0.02, "glow", 0.35], ...SLOTS.map((t): S => [t, "beadslot", 0.9]), [20.62, "trot", 0.6], [BONK, "bonk", 1.6],
  // it must not come out
  [HOLD, "cheeks", 0.75], [HOLD + 0.02, "rattle", 0.6], [HOLD, "kettle", 0.6], [SCREAM + 0.16, "pfff", 1.0], [SCREAM + 0.86, "steam", 0.5], [PHEW, "phew", 0.4], [PHEW + 0.45, "walk", 0.4],
  // rain
  [RAIN - 0.01, "rain", 0.72], [RAIN + 0.05, "legs", 2.0], [STOP - 0.3, "stop", 2.0], [STOP + 0.33, "sob", 0.3], [PAT, "pat", 0.6], [PAT + 0.6, "sob2", 0.3], [FACE, "bbbl", 0.6], [FACE + 0.95, "sob", 0.25], [THINK + 0.1, "tremble", 0.35], [THINK + 0.75, "window", 0.2],
  // You are not alone
  ...SAY.map((t, i): S => [t, `soft${3 - i}`, 1.7]), [GONE, "candle", 0.16],
  [LEAN, "lean", 0.13],
  // Nan
  [DOOR, "door", 0.5], [DOOR + 0.5, "nan", 0.22], [MUTE + 0.02, "breath", 0.35], [FLOWER - 0.05, "rustle", 0.2], [TUG, "tug", 0.35],
  [HANDS, "glow", 0.6], ...GIVE.map((t, i): S => [t, `up${i + 1}`, 0.85 + 0.08 * i]),
  ...LOVE.flatMap((t, i): S[] => [[t, `soft${3 - i}`, 2], [t, `tink${3 - i}`, 0.8]]), [HUG, "hug", 0.7], [HUG + 0.95, "giggle", 0.25],
  // everybody
  [TOWN - 0.04, "throw", 0.9], [TOWN + 0.25, "throws", 0.6], [TOWN + 0.5, "whirrup", 0.6], [COMETS, "choir", 1.25], [COMETS, "comets", 0.5], [COMETS + 0.1, "cheer", 0.4],
  // and then he sings
  [BREATH + 0.03, "inhale", 0.8], [SING, "sing", 1.5], [SING, "whirrsing", 0.3], [SING + 0.75, "groan", 0.4], [SING + 1.75, "howl", 0.3], [SING + 2.8, "cracked", 0.6],
  [TEN, "clap", 0.8], ...clunk(TEN, 10, 0.7), [TEN + 0.42, "gulp", 0.4], [61, "humend", 0.16],
];
