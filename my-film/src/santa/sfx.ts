import { ARRIVE, DROP, END, EYES, FLICK, FLOP, GIVE, HIDE, LAND, LID, LIFT, LIGHTS, NOPE, ONCE, OPEN, OVER, PASS1, REST, RUN, SACK, SIGN, TAG, TIP } from "./timeline";
export const SFX_LIST: [number, string, number][] = [
  [0, "shake", 1.1], [0.36, "shake", 1.0], [0.74, "shake", 0.9], [1.1, "shake", 0.8], [0.4, "moth", 0.8], [ONCE - 0.05, "aw", 0.5],
  [SIGN, "cloth", 0.5], [DROP + 0.15, "sign", 1.7], [DROP + 0.4, "yay", 0.7], [PASS1, "sleigh", 1.2], [PASS1 + 0.75, "aw", 0.9],
  [LIGHTS + 0.12, "needles", 0.4], [FLICK, "click", 1.6], [FLICK + 0.02, "zap", 1.1], [FLICK + 0.12, "hum", 0.7], [FLICK + 0.3, "down", 0.7], [FLICK + 0.5, "yay", 0.6], [FLICK + 0.72, "sleigh", 1.2],
  [RUN + 0.02, "click", 0.9], [RUN + 0.1, "sleigh", 0.7], [OVER - 0.55, "sleigh", 1.3], [OVER - 0.28, "over", 1.7], [OVER + 0.02, "gasp", 0.8],
  [NOPE, "snow", 1.5], [NOPE + 0.5, "blink", 0.6], [NOPE + 0.62, "plop", 1.3],
  [HIDE, "needles", 1.2], [HIDE + 0.08, "pop", 1.0], [HIDE + 0.5, "blink", 0.6], [HIDE + 0.98, "blink", 0.6],
  [ARRIVE, "grit", 1.3], [LAND - 0.12, "land", 1.9], [LAND + 0.04, "ow", 1.0], [LAND + 0.1, "gasp", 0.35], [LAND + 0.55, "boots", 1.0], [LAND + 0.85, "boots", 1.0], [LAND + 0.4, "needles", 0.5],
  [SACK, "cloth", 0.6], [TIP, "cloth", 1.1], [TIP + 0.35, "shake", 1.1], [TIP + 0.68, "shake", 1.0], [TIP + 0.55, "moth", 0.9], [EYES, "needles", 0.4], [EYES + 0.3, "sniff", 0.7],
  [REST + 0.1, "boots", 0.8], [REST + 0.32, "boots", 0.8], [FLOP, "sofa", 1.7], [FLOP + 0.25, "sigh", 0.9], [FLOP + 1.5, "snore", 0.6],
  [GIVE + 0.15, "step", 1.0], [GIVE + 0.43, "step", 1.0], [GIVE + 0.72, "step", 1.0], [GIVE + 0.2, "needles", 0.7], [TAG + 0.05, "ding", 0.9], [TAG + 0.35, "huh", 0.25],
  [OPEN + 0.3, "cloth", 0.7], [LID, "lid", 1.5], [LID + 0.06, "magic", 1.2], [LIFT + 0.12, "oh", 1.2], [LIFT + 0.35, "boop", 0.8], [LIFT + 1.15, "sniff", 1.0],
  [END, "crackle", 0.9], [END + 0.3, "cloth", 0.7], [END + 1.5, "snore", 0.7],
];
