import type { CaptionDef, Line } from "../kit";

export const JUMP = 1.9; // Pip pushes off the ship
export const SPLIT_AT = 2.6; // screen splits: Lemon's view / Pip's view
export const PHOTON_AT = 9.5; // Pip reaches the photon sphere
export const SELF_AT = 12.6; // Pip notices the back of their own head
export const HORIZON_AT = 16.5; // the event-horizon beat
export const CROSS_AT = 19.4; // Pip crosses it
export const FREEZE_AT = 19.5; // Lemon sees Pip freeze at the edge
export const SPAG_AT = 22.5; // spaghettification
export const SING_AT = 33.0; // the singularity
export const CRASH_AT = 35.3; // physics.exe has stopped responding
export const TRIP_END = 38.0; // Pip's clock stops
export const MERGE_AT = 45.0; // back to one screen
export const TELE_AT = 48.8; // telescope push along the edge
export const COUNT_AT = 52.6; // "...he's not the first"
export const END_AT = 56.1;
export const LOOP_AT = 59.72;

export const isSplit = (t: number) => t >= SPLIT_AT && t < MERGE_AT;

export const CUTS = [SPLIT_AT, PHOTON_AT, HORIZON_AT, SPAG_AT, MERGE_AT, TELE_AT];

/** Pip's own clock (proper time), seconds */
export const pipClock = (t: number) => Math.max(0, Math.min(t, TRIP_END) - JUMP);

/** what Lemon's clock reads, in seconds: log-interpolated keyframes */
const LEMON_KEYS: [number, number][] = [
  [JUMP, 0.001],
  [6.0, 4.1],
  [8.0, 6.3],
  [12.0, 300],
  [16.0, 7200],
  [19.0, 2.6e5],
  [24.0, 3.2e7],
  [29.0, 6.3e8],
  [34.0, 1.9e9],
  [38.5, 2.84e9],
  [45, 2.9e9],
];
export const lemonClock = (t: number) => {
  if (t <= JUMP) return 0;
  if (t < 6.0) return t - JUMP;
  for (let i = 1; i < LEMON_KEYS.length; i++) {
    const [t1, v1] = LEMON_KEYS[i];
    if (t <= t1) {
      const [t0, v0] = LEMON_KEYS[i - 1];
      const k = (t - t0) / (t1 - t0);
      return Math.exp(Math.log(v0) + (Math.log(v1) - Math.log(v0)) * k);
    }
  }
  return LEMON_KEYS[LEMON_KEYS.length - 1][1];
};
export const YEAR = 3.156e7;
export const fmtClock = (s: number) => {
  if (s < 60) return `0:${String(Math.floor(s)).padStart(2, "0")}`;
  if (s < 3600) return `${Math.floor(s / 60)} MIN`;
  if (s < 86400) return `${Math.floor(s / 3600)} HOUR${s >= 7200 ? "S" : ""}`;
  if (s < 30 * 86400) return `${Math.floor(s / 86400)} DAY${s >= 2 * 86400 ? "S" : ""}`;
  if (s < YEAR) return `${Math.floor(s / (30.4 * 86400))} MONTH${s >= 2 * 30.4 * 86400 ? "S" : ""}`;
  return `${Math.floor(s / YEAR).toLocaleString("en-US")} YEAR${s >= 2 * YEAR ? "S" : ""}`;
};
/** Lemon's age: 19 + however long they've waited */
export const lemonAge = (t: number) => 19 + Math.floor(lemonClock(t) / YEAR);
/** 0..1 how old Lemon looks */
export const oldAt = (t: number) => Math.min(1, Math.max(0, Math.log10(Math.max(1, lemonClock(t) / YEAR)) / Math.log10(90)));

/** Lemon's view: how far Pip has got along the fall (0 = ship, 1 = the edge) */
export const fallU = (t: number) => (t <= JUMP ? 0 : easeFall(Math.min(1, (t - JUMP) / (FREEZE_AT - JUMP))));
const easeFall = (x: number) => x * x * (3 - 2 * x) * 0.6 + x * x * 0.4;
/** Lemon's view: Pip's own animation time, slowing to a stop (time dilation) */
export const seenTime = (t: number) => {
  if (t <= 8) return t;
  // dτ/dt falls from 1 to ~0 by the freeze
  const k = Math.min(1, (t - 8) / (FREEZE_AT - 8));
  const T = FREEZE_AT - 8;
  // integral of (1-k)^2 dt
  return 8 + (T * (1 - Math.pow(1 - k, 3))) / 3;
};
/** Lemon's view: redshift 0..1 */
export const redAt = (t: number) => Math.min(1, Math.max(0, (t - 13.2) / (FREEZE_AT - 13.2)));

export const CAPTIONS: CaptionDef[] = [
  { from: 0, to: 2.55, text: "What if you fell into a *black hole?*", hook: true },
  { from: 2.7, to: 5.6, text: "Lemon stays on the ship. Pip *jumps.*", top: 880 },
  { from: 5.7, to: 9.3, text: "Gravity *slows time.* Watch both clocks.", top: 880 },
  { from: 9.5, to: 12.5, text: "Here, light *orbits* the hole. Look straight ahead…", top: 880 },
  { from: 12.6, to: 16.3, text: "…that's the *back of your own head.*", top: 880 },
  { from: 16.5, to: 19.3, text: "To Lemon, Pip *slows down*… and turns *red*…", top: 880 },
  { from: 19.4, to: 22.4, text: "…and *freezes* at the edge. But Pip feels *nothing.*", top: 880 },
  { from: 22.5, to: 27.4, text: "Inside, gravity pulls your feet *way* harder than your head…", top: 880 },
  { from: 27.5, to: 32.9, text: "…so you get *spaghettified.* (That's the real word.)", top: 880 },
  { from: 33.0, to: 37.9, text: "And the centre? *Nobody knows.* Physics breaks.", top: 880 },
  { from: 38.1, to: 41.4, text: "Pip's whole trip: *36 seconds.*", top: 880 },
  { from: 41.5, to: 44.9, text: "Lemon waited *90 years*… and Pip *never* landed.", top: 880 },
  { from: 45.1, to: 48.7, text: "From outside, you *never* finish falling." },
  { from: 48.8, to: 52.5, text: "Pip's still up there. Red. Frozen. *Waving.*" },
  { from: 52.6, to: 56.0, text: "…and Pip is *not the first.*" },
];

export const LINES: Line[] = [
  { a: 0.9, b: 2.4, who: "pip", text: "BRB! 👋" },
  { a: 3.3, b: 5.2, who: "pipB", text: "WHEEEE!" },
  { a: 4.4, b: 6.4, who: "lemon", text: "Be careful!!" },
  { a: 13.3, b: 15.0, who: "pipB", text: "…is that ME?" },
  { a: 15.0, b: 16.4, who: "pipB", text: "nice leaf 😎" },
  { a: 20.0, b: 22.3, who: "pipB", text: "…that's it?" },
  { a: 23.0, b: 24.8, who: "lemon", text: "Pip…?" },
  { a: 24.6, b: 26.6, who: "pipB", text: "my feet feel… far away" },
  { a: 27.4, b: 29.3, who: "lemon", text: "any minute now…" },
  { a: 31.0, b: 32.9, who: "lemon", text: "it's been 30 YEARS, Pip" },
  { a: 36.0, b: 37.8, who: "lemon", text: "…still waving 🥲" },
  { a: 53.0, b: 55.9, who: "lemonW", text: "wait… how many times has he DONE this?" },
];
/** the noodle line is drawn stretched by the overlay, not as a normal bubble */
export const NOODLE = { a: 28.4, b: 31.2, text: "I'M A NOODLE!" };
