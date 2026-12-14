// "What if mirrors showed 5 seconds into the future? Twist: you see yourself looking behind you."
import type { CaptionDef, Line } from "../kit";

export const AHEAD = 5;
// story beats (in story seconds, which equal video seconds)
export const SQUIRT = 5.8; // toothpaste in the eye
export const SAVE_AT = 8.6; // Pip moves the cup (future updated)
export const KNOCK = 11.8; // ...where his elbow would have knocked it over
export const PLANT_A = 7.75; // the camera drifts: its reflection is in the mirror (hidden detail)
export const PLANT_B = 8.55;
export const LEMON_IN = 14.6; // Lemon creeps in
export const PLAN_AT = 13.2; // Pip decides to turn first (future updated)
export const BOO = 17.2;
export const DANCE = 26.5; // the dance he can't avoid
export const POKE = 26.25;
export const LOOK_SEEN = 33.2; // the mirror shows him looking behind
export const LOOK = 38.4; // ...and he does
export const POV_AT = 42.0; // cut to the mirror's view: the camera behind them
export const BACK_AT = 46.5; // back to the camera's view
export const DARK_AT = 54.6; // mirror shows story >= 59.6: nothing
export const END_AT = 56.1;

export const DECISIONS = [SAVE_AT, PLAN_AT];
export const COUNTDOWNS = [
  { from: 1.3, at: SQUIRT, label: "IN THE MIRROR'S FUTURE" },
  { from: 13.6, at: BOO, label: "LEMON ARRIVES IN" },
  { from: 22.4, at: DANCE, label: "THE DANCE HAPPENS IN" },
  { from: 33.6, at: LOOK, label: "YOU LOOK BEHIND YOU IN" },
];

export const CAPTIONS: CaptionDef[] = [
  { from: 0, to: 3.2, text: "What if mirrors showed *5 seconds* into the future?", hook: true },
  { from: 3.2, to: 6.3, text: "You'd see everything *coming.*" },
  { from: 6.6, to: 9.6, text: "Every accident, before it *happens.*" },
  { from: 9.6, to: 12.8, text: "Change the future… and the mirror *updates.*" },
  { from: 12.8, to: 16.4, text: "Nobody could ever *surprise* you again." },
  { from: 23.6, to: 26.4, text: "Try to fight the future…" },
  { from: 26.4, to: 29.8, text: "…and you'd *cause* it." },
  { from: 29.8, to: 33.2, text: "That's a *self-fulfilling prophecy.*" },
  { from: 33.2, to: 36.0, text: "Then the mirror shows you looking *behind* you." },
  { from: 36.0, to: 38.4, text: "Five seconds to wonder *what's there.*" },
  { from: POV_AT, to: BACK_AT, text: "Behind you… is *the camera.*" },
  { from: 50.8, to: DARK_AT, text: "And 5 seconds before the end…" },
  { from: DARK_AT, to: END_AT - 0.05, text: "…the mirror shows *nothing.*" },
];

export const LINES: Line[] = [
  { a: 1.4, b: 2.6, who: "pip", text: "?!" },
  { a: 6.0, b: 7.0, who: "pip", text: "OW." },
  { a: 8.9, b: 10.2, who: "pip", text: "NOT TODAY." },
  { a: 13.3, b: 14.5, who: "pip", text: "HEH." },
  { a: BOO, b: BOO + 0.9, who: "pip", text: "BOO!" },
  { a: BOO + 0.15, b: BOO + 1.1, who: "lemon", text: "AAAH!" },
  { a: 18.6, b: 19.9, who: "lemon", text: "HOW?!" },
  { a: 20.0, b: 21.2, who: "pip", text: "THE MIRROR." },
  { a: 21.4, b: 23.0, who: "lemon", text: "CAN YOU NOT DO IT?" },
  { a: 23.2, b: 24.4, who: "pip", text: "WATCH ME." },
  { a: 27.6, b: 28.9, who: "pip", text: "…NOT FUNNY." },
  { a: 34.0, b: 35.9, who: "pip", text: "WHY AM I LOOKING BACK?" },
  { a: 36.4, b: 37.6, who: "lemon", text: "DON'T LOOK." },
  { a: 39.3, b: 40.5, who: "pip", text: "…WHO ARE YOU?" },
  { a: 40.6, b: 41.9, who: "lemon", text: "WE'RE BEING FILMED?!" },
  { a: 47.0, b: 48.2, who: "pip", text: "…HI." },
  { a: 48.4, b: 50.0, who: "lemon", text: "SAY SOMETHING!" },
  { a: 50.2, b: 51.5, who: "pip", text: "…FOLLOW US?" },
  { a: 52.6, b: 54.0, who: "lemon", text: "WHY'S IT DARK?" },
];

export const CUTS = [3.2, 6.3, 12.8, 21.2, 33.2, LOOK, POV_AT, BACK_AT, END_AT];
