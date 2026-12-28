// "What if you were invisible?" — 60 s at 60 fps.
export const FPS = 60;

export type SectionId = "hook" | "clothes" | "naked" | "thought" | "blind" | "thermal" | "twist" | "talk" | "camera" | "outro" | "cta";
export const SECTIONS: { id: SectionId; from: number; to: number }[] = [
  { id: "hook", from: 0, to: 3 },
  { id: "clothes", from: 3, to: 8 },
  { id: "naked", from: 8, to: 11 },
  { id: "thought", from: 11, to: 16 },
  { id: "blind", from: 16, to: 23 },
  { id: "thermal", from: 23, to: 31 },
  { id: "twist", from: 31, to: 38 },
  { id: "talk", from: 38, to: 46 },
  { id: "camera", from: 46, to: 54 },
  { id: "outro", from: 54, to: 56 },
  { id: "cta", from: 56, to: 60 },
];
export const sectionAt = (t: number) => SECTIONS.find((s) => t >= s.from && t < s.to) ?? SECTIONS[SECTIONS.length - 1];

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const win = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => {
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};
export const bump = (t: number, a: number, b: number, fadeIn = 0.3, fadeOut = 0.3) => smooth((t - a) / fadeIn) * (1 - smooth((t - (b - fadeOut)) / fadeOut));

// key beats
export const VANISH_AT = 0.75; // Pip pops out of sight, gloves + shoes stay
export const SCREAM_AT = 4.9; // Lemon sees the floating shoes
export const DROP_IC = 5.3; // ...and drops the ice cream
export const STRIP_AT = 8.2; // gloves + shoes come off
export const CENSOR_AT = 13.8; // the thought gets cut
export const BONK_AT = 20.6;
export const REVEAL_AT = 26.0; // thermal pan finds a second body
export const LOCK_AT = 27.0;
export const REWIND_AT = 34.5;
export const REWIND_END = 36.5;
export const CAM_ON = 47.2; // Lemon's thermal camera
export const CAM_OFF = 51.2;
export const BARS_AT = 47.6;
export const DRESS_AT = 54.0;
/** the moment shown in the rewind: the cup in the background of the hook */
export const EGG_T = 2.3;

export type Who = "pip" | "lemon" | "other";
export const LINES: { a: number; b: number; who: Who; text: string }[] = [
  { a: 1.2, b: 2.9, who: "pip", text: "TA-DA!" },
  { a: SCREAM_AT, b: 6.7, who: "lemon", text: "FLOATING SHOES?!" },
  { a: 8.9, b: 10.95, who: "pip", text: "WAIT… I'VE BEEN NAKED THIS WHOLE TIME?!" },
  { a: 21.1, b: 22.6, who: "pip", text: "OW." },
  { a: 27.4, b: 29.2, who: "pip", text: "?!" },
  { a: 38.4, b: 40.0, who: "other", text: "YOU'RE INVISIBLE TOO?!" },
  { a: 40.1, b: 41.0, who: "pip", text: "YEP." },
  { a: 41.2, b: 42.8, who: "other", text: "WAIT… ARE YOU NAKED?" },
  { a: 42.9, b: 44.2, who: "pip", text: "…ARE YOU?" },
  { a: 44.6, b: 45.8, who: "other", text: "…" },
  { a: 51.3, b: 53.6, who: "lemon", text: "…I'M NOT EVEN GONNA ASK." },
];

export const CAPTIONS: { from: number; to: number; text: string; hook?: boolean }[] = [
  { from: 0, to: 3, text: "What if you were *invisible?*", hook: true },
  { from: 3, to: 8, text: "Problem #1: your clothes *don't* vanish." },
  { from: 8, to: 11, text: "To be truly invisible… you'd have to be *naked.*" },
  { from: 14.4, to: 16, text: "Okay. Keeping it *PG.*" },
  { from: 16, to: 19.5, text: "Problem #2: you'd be *blind.*" },
  { from: 19.5, to: 23, text: "Which makes walking around… *tricky.*" },
  { from: 23, to: 26.5, text: "Problem #3: thermal cameras still see you. You're *37°C.*" },
  { from: 26.5, to: 31, text: "…wait. Who's *that?*" },
  { from: 31, to: REWIND_AT, text: "Someone else is invisible *too.*" },
  { from: REWIND_AT, to: 38, text: "They were there from the start. *Look.*" },
  { from: 38, to: 42, text: "Two invisible people." },
  { from: 42, to: 46, text: "Both naked. Both blind. Both *very* awkward." },
  { from: 46, to: 50, text: "Then someone walks past with a thermal camera…" },
  { from: 50, to: 54, text: "Invisible? Sure. *Private?* Never." },
  { from: 54, to: 56, text: "Still want to be invisible?" },
];

/** "PROBLEM n/3" pill */
export const problemAt = (t: number) => (t >= 3 && t < 16 ? 1 : t >= 16 && t < 23 ? 2 : t >= 23 && t < 31 ? 3 : 0);
