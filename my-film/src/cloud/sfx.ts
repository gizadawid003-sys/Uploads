import { BURST, CHIM, CU, DOOR, DRIP, DROP, DUR, EVER, FORM, GAME, GLARE, HISS, HURT, IDEA, KET, LAST, LEAVE, MADE, NIGHT, NOSE, OVER, POOF, POPIN, POPU, REACH, RUN, SCOOP, SHOUT, SLAM, SQZ, UMB, WAKE, WHIST, WINC, WOW } from "./timeline";
type S = [number, string, number];
const steps = (from: number, to: number, gap: number, v: number, name = "splat"): S[] => Array.from({ length: Math.max(0, Math.floor((to - from) / gap)) }).map((_, i) => [from + i * gap, name, v * (i % 2 ? 0.85 : 1)]);
export const SFX_LIST: S[] = [
  [0, "rainA", 0.5], ...steps(0.02, GLARE - 0.1, 0.299, 0.8), [GLARE - 0.05, "skid", 0.8], [GLARE + 0.45, "happy", 0.5],
  [UMB, "rainB", 0.36], [UMB + 0.1, "whoosh", 0.35], [POPU - 0.03, "click", 0.8], [POPU, "umbrella", 0.85], [POPU + 0.08, "tap", 0.4], [POPU + 0.32, "ask", 0.45], [SQZ - 0.08, "whoosh", 0.5], [SQZ + 0.14, "squish", 0.55], [SQZ + 0.3, "rainC", 0.36], [SQZ + 0.42, "happy", 0.42],
  [RUN, "rainD", 0.24], ...steps(RUN + 0.02, DOOR - 0.05, 0.165, 0.4), [GAME - 0.2, "whoosh", 0.35], [GAME + 0.36, "wee", 0.4],
  [DOOR, "whoosh", 0.5], [SLAM - 0.02, "slam", 1.3], [SLAM + 0.14, "lock", 0.7], [SLAM + 0.36, "phew", 0.7], [CHIM - 0.05, "whoosh", 0.8], [CHIM + 0.02, "rattle", 0.6], [POOF, "poof", 1.1], [POOF + 0.15, "shake", 0.7], [POOF + 0.42, "whoosh", 0.45], [POOF + 0.5, "happy", 0.6], [OVER - 0.05, "rainE", 0.4],
  [SHOUT + 0.02, "skid", 0.5], [SHOUT + 0.2, "whoosh", 0.45], [HURT + 0.2, "sad", 0.75], [HURT + 0.62, "blip", 0.35], [LEAVE + 0.3, "bye", 0.42], [LEAVE + 1.02, "blip", 0.55],
  [NIGHT, "blaze", 0.75], [NIGHT + 0.34, "cough", 0.6], [NIGHT + 1.0, "crash", 0.6], [NIGHT + 1.2, "cough", 0.45],
  [WINC + 0.06, "ask", 0.6], [WINC + 0.42, "creak", 0.5], [POPIN - 0.04, "fling", 1.0], [POPIN + 0.08, "brave", 0.75],
  [WOW, "blaze2", 0.7], [WOW + 0.02, "inhale", 0.8], [BURST, "burst", 1.2], [BURST, "pour", 0.75], [BURST + 0.12, "sizzle", 0.45], [BURST + 0.25, "effort", 0.42], [CU + 0.36, "tiny", 0.6], [REACH + 0.14, "whoosh", 0.25],
  [LAST, "ember", 0.5], [LAST + 0.12, "tiny", 0.5], [DRIP - 0.02, "blip", 0.7], [HISS, "hiss", 0.85], [HISS + 0.1, "roomtone", 0.5],
  [MADE + 0.38, "drop", 0.7], [IDEA, "ding", 0.6], [SCOOP + 0.04, "clank", 0.6], [SCOOP + 0.16, "scoop", 0.7],
  [KET + 0.02, "clank", 0.5], [KET + 0.08, "gas", 0.6], [KET + 0.12, "simmer", 0.45], [WHIST - 0.1, "whistle", 0.34], [FORM, "steam", 0.4], [WAKE - 0.02, "twinkle", 0.6], [WAKE + 0.16, "hello", 0.8], [DROP, "blip", 0.6], [NOSE, "drop", 0.9], [NOSE + 0.2, "laugh", 0.55], [NOSE + 0.34, "giggle", 0.6],
  [EVER, "rainF", 0.27], ...steps(EVER + 0.05, DUR - 0.05, 0.299, 0.42), [EVER + 0.9, "happy", 0.32], [DUR - 0.75, "giggle", 0.35],
];
