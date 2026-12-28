import { BUK, DIAL, END, EYE, FIRE, FLY, HOOKFIRE, INHALE, LAND, LASTFIRE, MUM, NOTKEITH, PECK, REPLAY, REVEAL, ROAR, RUN, SHADOW, SOOT, THUMP, TUE, TUEFIRE, WED, WEDFIRE, CLUNK } from "./timeline";
/* [time, name, volume] */
export const SFX_LIST: [number, string, number][] = [
  [0, "loopin", 2], [0, "jethook", 0.8], [HOOKFIRE[1], "jetoff", 0.7], [1.46, "popout", 1.1], [1.9, "birds", 0.35],
  [TUE + 0.1, "flap", 0.35], [5.33, "click", 0.9], [TUEFIRE[0], "jet", 0.95], [5.78, "candles", 0.8], [CLUNK - 0.05, "clunk", 1.1], [6.5, "sooty", 0.5],
  [FLY, "windup", 0.7], [FLY + 0.15, "flap", 0.4], [REVEAL, "feet", 0.8], [REVEAL, "reel", 0.6],
  ...PECK.flatMap((p): [number, string, number][] => [[p, "peck", 1.0], [p + 0.24, "gulp", 1.1]]), [11.95, "blink2", 0.4],
  [WED, "birds", 0.3], [12.53, "click", 0.9], [WEDFIRE[0], "jet", 0.95], [13.1, "sizzle", 0.5],
  [SHADOW, "dark", 0.9], [14.85, "wings", 1.3], [15.25, "wings", 0.9], [LAND, "wings", 1.0], [THUMP, "slam", 1.3], [ROAR[0], "roar", 1.3],
  [RUN, "yells", 0.9], [RUN, "stampede", 1.1], [NOTKEITH - 0.05, "lonely", 0.55], [19.55, "claw", 0.5],
  [22.25, "claw", 0.5], [22.3, "dbreath", 0.4],
  [BUK + 0.05, "dbreath", 0.8], [25.85, "sniff", 0.8], [26.95, "deadclick", 1.1], [27.15, "deadclick", 1.1], [27.32, "deadclick", 1.1], [INHALE, "inhale", 0.9],
  [FIRE[0], "bigfire", 1.5], [SOOT, "silence", 0.6], [29.95, "blink2", 0.9], [30.35, "cough", 1.0],
  [31.72, "claw", 0.3], [DIAL, "swishhit", 0.6], [32.62, "tap", 1.0], [32.86, "tap", 1.0],
  ...[REPLAY[0], REPLAY[1]].flatMap((r): [number, string, number][] => [[r - 0.04, "swishhit", 1.0], [r + 0.1, "scribble", 0.7]]),
  [MUM + 0.05, "dbreath", 0.7], [36.42, "flap", 0.5], [37.3, "purrbig", 0.7], [37.35, "hearts", 0.6],
  [END, "birds", 0.25], [EYE, "eye", 1.1], [EYE + 0.3, "gulp2", 0.9], [40.33, "inhale", 0.5], [LASTFIRE, "jethook", 0.9],
];
