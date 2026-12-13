// "What if nobody could lie?" — 60 s at 60 fps.
export const FPS = 60;

export type SectionId = "hook" | "count" | "talk" | "ads" | "court" | "stage" | "wrong" | "paper" | "horo" | "cta";
export const SECTIONS: { id: SectionId; from: number; to: number }[] = [
  { id: "hook", from: 0, to: 3 },
  { id: "count", from: 3, to: 9 },
  { id: "talk", from: 9, to: 16 },
  { id: "ads", from: 16, to: 23 },
  { id: "court", from: 23, to: 30 },
  { id: "stage", from: 30, to: 38 },
  { id: "wrong", from: 38, to: 44 },
  { id: "paper", from: 44, to: 52 },
  { id: "horo", from: 52, to: 56 },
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
export const ZIP_AT = 1.5; // Pip's "LOVE IT!" gets zipped
export const GIFT_OPEN = 13.5;
export const AD1_AT = 17.4; // burger billboard rewrites itself
export const AD2_AT = 20.4; // gym billboard rewrites itself
export const GAVEL_AT = 26.4;
export const NOTSURE_AT = 32.4;
export const POINT_AT = 38.5;
export const PAPER_OPEN = 45.0;
export const FLIP_AT = 52.4;

/** Lies told worldwide per day (≈8 billion people × 1–2 lies), counting down to zero. */
export const liesAt = (t: number) => {
  const k = smooth(win(t, 5.2, 8.2));
  return Math.round(12_000_000_000 * (1 - k) ** 1.6);
};

export type Line = { a: number; b: number; who: "pip" | "lime" | "lemon" | "plum"; text: string; strike?: boolean };
/** Speech bubbles (no voices: captions-only channel). */
export const LINES: Line[] = [
  { a: 0.3, b: 1.35, who: "lime", text: "NEW HAIRCUT!" },
  { a: 1.05, b: 2.9, who: "pip", text: "I LOVE I—", strike: true },
  { a: 9.25, b: 10.6, who: "lemon", text: "HOW ARE YOU?" },
  { a: 10.5, b: 12.4, who: "pip", text: "HONESTLY? TIRED. A BIT LONELY." },
  { a: 12.5, b: 13.4, who: "plum", text: "FOR YOU!" },
  { a: 13.9, b: 15.9, who: "pip", text: "I'LL NEVER WEAR THIS." },
  { a: 23.5, b: 24.9, who: "lemon", text: "DID YOU DO IT?" },
  { a: 25.0, b: 26.3, who: "plum", text: "…YES." },
  { a: 30.4, b: 32.3, who: "plum", text: "MY PLAN IS…" },
  { a: 32.4, b: 34.0, who: "plum", text: "…I'M NOT SURE." },
  { a: 34.4, b: 35.9, who: "lemon", text: "WILL YOU FIX EVERYTHING?" },
  { a: 36.0, b: 37.8, who: "plum", text: "PROBABLY NOT." },
  { a: 38.3, b: 40.6, who: "lemon", text: "STATION? THAT WAY! 100% SURE." },
];

export const CAPTIONS: { from: number; to: number; text: string; hook?: boolean }[] = [
  { from: 0, to: 3, text: "What if nobody could *lie?*", hook: true },
  { from: 3, to: 9, text: "Most people tell *1–2 lies* a day. Worldwide, that's billions. Now: *zero.*" },
  { from: 9, to: 12.5, text: "Small talk would get *awkward.*" },
  { from: 12.5, to: 16, text: "Gifts? *Brutal.*" },
  { from: 16, to: 19.5, text: "Ads would have to tell the *truth.*" },
  { from: 19.5, to: 23, text: "Every. Single. *One.*" },
  { from: 23, to: 26.5, text: "Trials would take *seconds.*" },
  { from: 26.5, to: 30, text: "No alibis. No bluffing. No surprise parties." },
  { from: 30, to: 34, text: "Campaign speeches would get *very* short." },
  { from: 34, to: 38, text: "Fewer promises. More *'I don't know.'*" },
  { from: 38, to: 41, text: "But no lies doesn't mean no *mistakes.*" },
  { from: 41, to: 44, text: "People could still be *honestly wrong.*" },
  { from: 44, to: 47, text: "And the morning news?" },
  { from: 47, to: 52, text: "Mostly *blank.* No spin, no rumours. Only what's actually known." },
  { from: 52, to: 56, text: "Horoscopes? *Gone.*" },
];
