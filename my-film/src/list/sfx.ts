import { AGAIN, BACK_C, BATH, BERG, BITE, BURST, CLICK, CLOTH, CLOUDS, CRANE, CROSS, DOOR, GHOST, GONE_C, GROW0, HAND, HAPPENS, HEADS, HUGS, INK, KNOCK, LEMFLY, LEMON, MARCH_IN, MEFACE, MEOW, MEW, MON, NOTYET, OPEN, POOF, POP, POP2, RAIN, REVEAL, REWRITE, ROOF, SHOES, SMEAR0, SMEAR1, SNAILFACE, SPECS, STOPS, TACHEOFF, THUMB, TODAY, TOP, TOUCH, TUE, WED, WIPE_D, WIPE_S } from "./timeline";

type S = [number, string, number];
const BEAT = (LEMON - SHOES) / 4; // the shoes march on the music's beat

/* [time, name, volume]. The player turns an effect down while someone speaks, so the ones on a spoken word are asked for louder. */
export const SFX_LIST: S[] = [
  // the loop: "loopin" is the exact piece of music that the player's fade-in takes away at 0 s; the kitchen hum runs from the last frame into the first
  [0, "loopin", 2], [0, "roomstart", 0.6],
  // hook
  [0.1, "penhook", 0.5], [MARCH_IN, "waddle", 1.5], [HAPPENS, "dot", 0.9], [HAPPENS + 0.02, "jump", 1.5],
  // Monday
  [MON, "penmon", 1.4], [5.42, "cap", 1.0], [SHOES, "stampede", 1.6], [SHOES + 0.57, "stampede2", 1.15],
  [SHOES + BEAT, "s_heel", 0.9], [SHOES + 1.5 * BEAT, "s_welly", 1.1], [6.4, "s_boot", 1.1], [6.49, "s_clog", 0.8], [6.58, "s_flip", 0.8], [6.7, "s_baby", 0.45], [6.8, "s_welly", 0.7],
  [LEMON, "frame", 0.8], [LEMON, "trainers", 0.8], [LEMON + 0.03, "lemyell", 0.55], [8.35, "glovepop", 1.8], [8.715, "lemgone", 1.2],
  // Tuesday
  [TUE, "pentue", 1.3], [9.96, "frost", 1.2], [BERG, "glacier", 1.5], [BERG + 0.35, "melt", 0.6], [12.85, "cube", 0.9], [12.98, "pats", 0.4],
  [BATH + 0.05, "bathplop", 1.5], [BATH + 0.05, "foam", 0.45], [14.6, "scrub", 1.3], [BITE - 0.03, "chomp", 0.7], [BITE, "ducksq", 1.0], [16.84, "ducksq2", 1.1],
  // Wednesday
  [WED, "penwed", 1.2], [DOOR + 0.28, "tick", 0.5], [DOOR + 0.5, "shrug", 0.5], [DOOR + 1.28, "tock", 0.5],
  ...KNOCK.map((t, i): S => [i ? t : t + 0.02, `knock${i + 1}`, 1.1]), [OPEN, "latch", 0.8], [MEW, "mew", 0.55],
  [CRANE, "purr", 0.35], [CRANE + 0.1, "catcrowd", 0.6], [HEADS, "heads", 1.6], [MEOW, "meowall", 1.5], [MEOW + 0.188, "meowall2", 1.05], [MEOW + 0.05, "bunting", 0.7],
  // today
  [TODAY + 0.02, "dishes", 0.6], [TODAY + 0.02, "nanhum", 1.1], [25.82, "plate", 0.8], [REVEAL - 0.04, "turn", 1.0], [26.3, "crayon", 0.8],
  [CROSS - 0.08, "turn", 0.6], [GROW0 + 0.02, "cap", 1.0], [GROW0 + 0.1, "pengrow", 1.6], [28.9, "tug", 0.7],
  [BURST, "swell", 1.3], [30.95, "ceiling", 2], [ROOF, "roof", 1.0], [31.52, "tile", 0.5], [31.82, "tile", 0.4],
  [CLOUDS, "sky", 0.55], [32.25, "tache", 0.9], [33.04, "tie", 0.5], [CLOUDS + 0.15, "binlorry", 0.07], [LEMFLY - 0.35, "lemfly", 0.8],
  // snail
  [HAND, "glove", 1.0], [35.0, "pensmall", 1.0], [SMEAR0, "smear", 1.9], [SMEAR1 + 0.02, "lift", 0.9], [39.62, "blink", 0.5],
  [POP, "snailpop", 1.3], [40.47, "blink", 0.8], [40.6, "fridge", 0.12],
  // the cloth
  [CLOTH, "wring", 0.9], [CLOTH + 0.05, "nanhum", 1.0], [42.35, "slime1", 0.7], [42.95, "slime2", 0.7], [WIPE_D[0], "wipe1", 1.2],
  [GONE_C, "scrubcut", 0.7], [GONE_C, "drip", 0.4], [POOF, "poof", 1.1], [POOF + 0.1, "brush", 0.8], [POOF + 0.26, "towelflop", 0.9], [SNAILFACE + 0.07, "blink", 0.7],
  [WIPE_S[0], "wipe2", 0.38], [RAIN, "shoerain", 1.0], [RAIN + 0.36, "lemland", 1.2], [47.25, "lastshoe", 1.2],
  [TOP, "wave", 0.9], [TOP + 0.03, "slime3", 0.45], [48.88, "slime1", 0.45], [50.06, "slime2", 0.45], [50.75, "slime3", 0.4], [51.62, "slime1", 0.3],
  [TOUCH, "drag", 0.5], [GHOST[0], "ghost", 0.45], [MEFACE + 1.0, "fridge", 0.1],
  // silence: a fridge, a clock, one drip, a pair of glasses
  [STOPS - 0.05, "fridge", 0.13], [55.3, "tick", 0.16], [SPECS[0], "specslide", 0.3], [SPECS[1], "specs", 0.42], [56.3, "tock", 0.16], [56.62, "drip", 0.22], [57.3, "tick", 0.16], [57.42, "breath", 0.16], [CLICK, "cap", 0.45],
  // she inks it in: every letter squeaks its own note
  [INK[0], "penink", 0.36], [THUMB[0], "thumb", 0.5], [POP2, "poppip", 1.3], [NOTYET[0], "pennotyet", 0.6], [TACHEOFF - 0.06, "tacheoff", 0.6], [62.85, "tacheflop", 1.0], [HUGS, "hug", 0.35],
  // again
  [AGAIN, "roomend", 0.25], [AGAIN + 0.05, "specsup", 1.4], [REWRITE[0], "penagain", 1.2], [BACK_C, "thud", 2], [BACK_C + 0.15, "settle", 0.8], [66.6, "towelup", 0.6], [66.66, "honk", 1.15], [66.94, "feet", 1.8], [67.9, "wink", 0.16],
];
