import { BLINK, BOLT, CALM, CHECK, CLOSE, COLD, DUR, GIFT, HOUR, LAY, LOCK, MONTH, NEAR, OFF, OPEN, PAT, PAW, POP, ROOF, RUN, SPLASH, SURF, TEAR, TELL, WOB } from "./timeline";

/* [time, name, volume]. Nothing plays between CURL and CLOSE: that is the music's moment. */
export const SFX_LIST: [number, string, number][] = [
  // the hatch
  [BLINK, "blink", 1.3], [BLINK + 0.28, "crack", 0.5], [POP - 0.28, "crack", 0.9], [POP, "burst", 1.3], [POP + 0.12, "squeal", 0.6],
  // the run
  [RUN - 0.18, "uhoh", 0.8], [RUN, "feet", 0.55], [PAW, "stomp", 1.1], [PAW + 0.68, "stomp", 0.8],
  // the door, then the roof
  [LOCK + 0.02, "slam", 0.8], [BOLT, "bolt", 1.0], [BOLT + 0.12, "phew", 0.55],
  [ROOF, "roof", 1.3], [ROOF + 0.14, "aah", 0.9], [ROOF + 0.55, "coo", 1.0], [TELL - 0.14, "hey", 0.75],
  // the lip, the tear
  [WOB + 0.02, "whimper", 1.0], [TEAR - 0.4, "wail", 0.9], [TEAR, "drip", 0.8],
  // the flood
  [SPLASH, "splash", 1.6], [SPLASH + 0.1, "rush", 0.7], [SURF, "surf", 1.0], [SURF + 0.06, "whoa", 0.9], [SURF + 0.7, "surf", 0.8], [SURF + 0.8, "aah", 0.8], [SURF + 1.4, "surf", 0.9],
  // only an hour old
  [HOUR, "lap", 0.45], [HOUR + 0.12, "shiver", 0.45], [NEAR - 0.02, "shiver", 0.5], [NEAR + 0.12, "aww", 0.8], [OFF, "cloth", 0.8], [LAY - 0.25, "cloth", 0.4], [LAY, "land", 0.9],
  [CALM, "sigh", 0.8], [CALM + 0.14, "purr", 0.6],
  // the shell shuts
  [CLOSE - 0.1, "shut", 0.8],
  // the cold roof
  [COLD, "wind", 0.3], [COLD + 0.08, "teeth", 0.7], [GIFT, "paw", 0.8], [PAT - 0.22, "puff", 0.8], [PAT, "pats", 1.1], [PAT + 0.55, "giggle", 0.45],
  // once a month
  ...[0, 1, 2].map((i): [number, string, number] => [MONTH + i * 0.36, "tick", 0.7]), [OPEN, "open", 0.8], [CHECK + 0.5, "happy", 0.6], [CHECK + 1.95, "hic", 1.2], [CHECK + 1.98, "stomp", 0.5], [Math.min(DUR - 0.8, CHECK + 2.35), "heehee", 0.8], [CHECK + 2.5, "giggle", 0.6],
];
