// "What if you could rewind 10 seconds? Twist: you rewind once too many." 60 s at 60 fps.
import type { CaptionDef, Line } from "../kit";
import { lerp, smooth, win } from "../kit";

// Rewinds inside the story (video time). During each, the scene plays backwards.
export type Rw = { t0: number; t1: number; label?: string };
export const RWS: Rw[] = [
  { t0: 1.45, t1: 2.15 }, // the ice cream
  { t0: 11.6, t1: 12.2 }, // rock paper scissors
  ...[0, 1, 2, 3, 4].map((i) => ({ t0: 14.8 + i * 0.68 + 0.5, t1: 14.8 + i * 0.68 + 0.68 })), // the winning streak
  { t0: 23.4, t1: 24.0 }, // the pigeon
  { t0: 28.5, t1: 29.1 }, // ...again
  { t0: 34.0, t1: 34.25 }, // sneeze
  { t0: 35.2, t1: 35.45 }, // bad joke
  { t0: 36.4, t1: 36.65 }, // trip
  { t0: 37.6, t1: 37.85 }, // blink in the photo
];
export const SPIN_FROM = 37.85; // the counter spins to 999
export const SPIN_TO = 39.0;
export const PRESS_AT = 44.45; // "one more"
export const SCRUB_FROM = 45.0; // uncontrolled rewind of the whole video
export const SCRUB_TO = 50.0;
export const LAND = 0.9; // where the scrub lands (video 0:00.9)
export const STUCK_TO = 50.6;
export const TURN_AT = 53.6; // the looped Pip turns to camera
export const END_AT = 56.1;
export const LOOP_AT = 59.72; // last frames match frame 0
export const inRewind = (t: number) => RWS.some((r) => t >= r.t0 && t < r.t1);

/** Scene clock: the video time whose scene is shown at video time t. */
export const sceneClock = (t: number) => {
  if (t < SCRUB_FROM) return t;
  if (t < SCRUB_TO) {
    const k = win(t, SCRUB_FROM, SCRUB_TO);
    return lerp(44.4, LAND, smooth(k));
  }
  if (t < STUCK_TO) return LAND;
  if (t < LOOP_AT) return 0.2 + (t - STUCK_TO);
  return 0;
};

// Counter on the remote's HUD.
export const rewindCount = (t: number) => {
  let n = RWS.filter((r) => t >= r.t0).length;
  // the winning streak racks up far more rewinds than we show
  const streak = [3, 7, 15, 31, 47];
  const si = [0, 1, 2, 3, 4].filter((i) => t >= 14.8 + i * 0.68 + 0.5).length;
  if (si > 0) n = 2 + streak[si - 1] + RWS.filter((r) => t >= r.t0 && r.t0 > 20).length;
  if (t >= SPIN_FROM) n = Math.round(lerp(n, 999, smooth(win(t, SPIN_FROM, SPIN_TO))));
  return n;
};
export const battery = (t: number) => Math.max(1, Math.round(100 - 99 * smooth(win(t, 1.4, SPIN_TO))));

export const CAPTIONS: CaptionDef[] = [
  { from: 0, to: 3.0, text: "What if you could *rewind* 10 seconds?", hook: true },
  { from: 3.0, to: 6.0, text: "One button. *Ten seconds* back." },
  { from: 6.0, to: 9.0, text: "And you're the *only* one who remembers." },
  { from: 11.6, to: 14.8, text: "Lose? Just *rewind.*" },
  { from: 14.8, to: 18.2, text: "You'd never lose *anything* again." },
  { from: 18.2, to: 21.0, text: "Problem: winning *every* time looks suspicious." },
  { from: 21.0, to: 23.4, text: "Some rewinds are *heroic.*" },
  { from: 23.4, to: 25.0, text: "Save a friend? *Rewind.*" },
  { from: 28.5, to: 33.0, text: "Rewind *again*… and nobody gets hit." },
  { from: 33.0, to: 36.6, text: "But every rewind, *you* still live those 10 seconds." },
  { from: 36.6, to: 40.4, text: "999 rewinds = almost *3 extra hours* only you lived." },
  { from: 40.4, to: 44.0, text: "Overuse it and you'd *age* faster than everyone." },
  { from: STUCK_TO, to: TURN_AT, text: "Rewind once too many… and you're *stuck* at the start." },
  { from: TURN_AT, to: END_AT - 0.1, text: "He's been there since *0:01.*" },
];

export const MONTAGE = [0, 1, 2, 3, 4].map((i) => 14.8 + i * 0.68);
const HANDS = ["✊", "✋", "✌️"];
// Pip always wins in the montage: lemon plays h, pip plays the beater
const beats = (h: number) => (h + 1) % 3;
const MONTAGE_LEMON = [0, 2, 1, 0, 2];

export const LINES: Line[] = [
  { a: 9.05, b: 10.75, who: "lemon", text: "ROCK, PAPER, SCISSORS!" },
  { a: 10.85, b: 11.6, who: "lemon", text: "✊" },
  { a: 10.85, b: 11.6, who: "pip", text: "✌️" },
  { a: 12.25, b: 12.95, who: "lemon", text: "ROCK, PAPER…" },
  { a: 13.05, b: 14.4, who: "lemon", text: "✊" },
  { a: 13.05, b: 14.4, who: "pip", text: "✋" },
  ...MONTAGE.flatMap((m, i) => [
    { a: m + 0.02, b: m + 0.5, who: "lemon", text: HANDS[MONTAGE_LEMON[i]] },
    { a: m + 0.02, b: m + 0.5, who: "pip", text: HANDS[beats(MONTAGE_LEMON[i])] },
  ]),
  { a: 18.3, b: 19.85, who: "lemon", text: "…YOU'RE CHEATING." },
  { a: 19.95, b: 21.0, who: "pip", text: "WHAT? NO." },
  { a: 22.75, b: 23.4, who: "lemon", text: "…" },
  { a: 25.15, b: 26.5, who: "lemon", text: "MY HERO!" },
  { a: 26.7, b: 28.45, who: "pip", text: "…FIRST TRY." },
  { a: 30.45, b: 31.6, who: "pip", text: "EASY." },
  { a: 31.75, b: 33.0, who: "lemon", text: "HOW'D YOU KNOW?!" },
  { a: 34.6, b: 35.2, who: "pip", text: "KNOCK KNOCK—" },
  { a: 41.0, b: 42.6, who: "lemon", text: "DUDE… YOU LOOK OLD." },
  { a: 42.75, b: 43.9, who: "pip", text: "LONG DAY." },
  { a: 44.0, b: 44.9, who: "pip", text: "ONE MORE." },
  { a: 54.0, b: 55.9, who: "loop", text: "…NOT AGAIN." },
];

export const STAMPS = [
  { a: 33.0, b: 34.25, text: "SNEEZE" },
  { a: 34.25, b: 35.45, text: "BAD JOKE" },
  { a: 35.45, b: 36.65, text: "TRIPPED" },
  { a: 36.65, b: 37.85, text: "BLINKED IN PHOTO" },
];

export const CUTS = [3, 9, 21, 33, 34.25, 35.45, 36.65, 39.0, SCRUB_FROM, SCRUB_TO, STUCK_TO, END_AT];
