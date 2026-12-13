// "What if the Earth was flat?" — 60 s at 60 fps.
export const FPS = 60;

export type SectionId = "hook" | "shape" | "gravity" | "oceans" | "sun" | "trek" | "edge" | "pebble" | "cta";
export const SECTIONS: { id: SectionId; from: number; to: number }[] = [
  { id: "hook", from: 0, to: 3 },
  { id: "shape", from: 3, to: 9 },
  { id: "gravity", from: 9, to: 16 },
  { id: "oceans", from: 16, to: 23 },
  { id: "sun", from: 23, to: 29 },
  { id: "trek", from: 29, to: 40 },
  { id: "edge", from: 40, to: 50 },
  { id: "pebble", from: 50, to: 55 },
  { id: "cta", from: 55, to: 60 },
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
export const LIT_AT = 24.6; // the Sun lights the whole disc at once
export const TOP_AT = 41.0; // Pip hauls up onto the ledge
export const REVEAL_AT = 44.0; // reverse angle: Pip sees the railing
export const COIN_AT = 47.6; // coin into the viewer
export const THROW_AT = 50.9; // pebble thrown outward
export const BONK_AT = 52.7; // ...and it comes back
export const COLLAPSE_AT = 55.4; // the disc pulls itself into a ball

/** Globe -> disc morph (1 = flat). */
export const flatAt = (t: number) => {
  if (t < 3) return 1;
  if (t < 9) return smooth(win(t, 3.6, 6.4));
  if (t < 55) return 1;
  return 1 - smooth(win(t, COLLAPSE_AT, 57.4));
};
/** How steep the ground feels on the walk to the edge (degrees). */
export const slopeAt = (t: number) => lerp(6, 88, Math.pow(smooth(win(t, 29.3, 39.6)), 1.25));
/** Air left near the rim (for the readout). */
export const airAt = (t: number) => Math.round(lerp(100, 4, smooth(win(t, 29.5, 39.5))));

export const CAPTIONS: { from: number; to: number; text: string; hook?: boolean }[] = [
  { from: 0, to: 3, text: "What if the Earth was *flat?*", hook: true },
  { from: 3, to: 9, text: "Same area, flattened out: a disc *12,700 km* from centre to edge." },
  { from: 9, to: 12.5, text: "Gravity would pull toward the *middle*, not straight down." },
  { from: 12.5, to: 16, text: "The further out you go, the more 'down' *tilts*." },
  { from: 16, to: 19.5, text: "The oceans would slide into the middle. One giant *water dome*." },
  { from: 19.5, to: 23, text: "Same with the air. The edge would be *dry*, with barely any air." },
  { from: 23, to: 29, text: "One Sun would light *everyone* at once. Goodbye, time zones." },
  { from: 29, to: 34, text: "Walking to the edge? Like climbing a hill that keeps getting *steeper*." },
  { from: 34, to: 40, text: "Near the rim, it's basically a *wall*." },
  { from: 40, to: 44, text: "And at the very edge…" },
  { from: 44, to: 50, text: "…someone got here *first*." },
  { from: 50, to: 55, text: "Throw something off? Gravity pulls it right *back*." },
  { from: 55, to: 57.6, text: "Luckily, anything this big pulls itself into a *ball*. That's why planets are round." },
];
