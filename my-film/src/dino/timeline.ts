// "What if dinosaurs never went extinct?" (with Pip and Biscuit). Authored in seconds; renders at 60fps.

export const FPS = 60;
export const DURATION_S = 60;

export type SectionId = "hook" | "miss" | "tiny" | "sauropod" | "raptors" | "ptero" | "sign" | "timeline" | "stalk" | "twist" | "owner" | "pigeon" | "cta";
export const SECTIONS: { id: SectionId; from: number; to: number }[] = [
  { id: "hook", from: 0, to: 3 },
  { id: "miss", from: 3, to: 8 },
  { id: "tiny", from: 8, to: 14 },
  { id: "sauropod", from: 14, to: 16 },
  { id: "raptors", from: 16, to: 18 },
  { id: "ptero", from: 18, to: 20 },
  { id: "sign", from: 20, to: 22 },
  { id: "timeline", from: 22, to: 26 },
  { id: "stalk", from: 26, to: 38 },
  { id: "twist", from: 38, to: 44 },
  { id: "owner", from: 44, to: 50 },
  { id: "pigeon", from: 50, to: 56 },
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

/* ---------- Biscuit's footfalls during the stalk (shared by camera shake, puddles, alarms, audio) ---------- */
export const STEPS = [26.4, 27.5, 28.6, 29.7, 30.8, 31.9, 33.0, 34.1, 35.2, 36.3];
export const stepShake = (t: number) => Math.max(0, ...STEPS.map((s) => (t >= s ? Math.exp(-(t - s) * 7) : 0)));
export const SIT_AT = 46.4;
export const TREAT_AT = 47.3;
export const WAG_HIT = 48.7;
export const PIGEON_LAND = 51.2;
export const LICK_AT = 57.4;

/* ---------- captions ---------- */
export const CAPTIONS: { from: number; to: number; text: string; hook?: boolean }[] = [
  { from: 0, to: 3, text: "What if the dinosaurs *never* went extinct?", hook: true },
  { from: 3, to: 8, text: "66 million years ago, a *10 km* asteroid hit Mexico. This time, it misses." },
  { from: 8, to: 11, text: "Mammals probably *stay tiny*. Humans might never exist…" },
  { from: 11, to: 14, text: "…but let's pretend we made it *anyway*." },
  { from: 14, to: 16, text: "Rush hour: *70-tonne* sauropods have right of way." },
  { from: 16, to: 18, text: "Real velociraptors were *turkey-sized*. With feathers." },
  { from: 18, to: 20, text: "Pterosaurs *aren't* dinosaurs. Still rude." },
  { from: 20, to: 22, text: "New road signs." },
  { from: 26, to: 30, text: "Then one evening… *12 metres* long. 8 tonnes." },
  { from: 30, to: 34, text: "The strongest bite of any land animal *ever*." },
  { from: 34, to: 38, text: "And it's coming down *your* street." },
  { from: 38.6, to: 44, text: "Wait… is that a *collar*?" },
  { from: 44, to: 47, text: "Someone *owns* it." },
  { from: 47, to: 50, text: "One whole turkey per *snack*. Pip is *broke*." },
  { from: 50, to: 53, text: "Plot twist: dinosaurs *never fully* went extinct." },
  { from: 53, to: 56, text: "Birds ARE dinosaurs. About *11,000 species*, outside right now." },
];
