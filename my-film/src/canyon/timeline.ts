// "What if the Grand Canyon filled with water?" — 60 s, captions only.
export const FPS = 60;

export type SectionId = "hook" | "scale" | "dams" | "fill" | "volume" | "skywalk" | "dive" | "sonar" | "reveal" | "sturgeon" | "boop" | "cta";
export const SECTIONS: { id: SectionId; from: number; to: number }[] = [
  { id: "hook", from: 0, to: 3 },
  { id: "scale", from: 3, to: 8 },
  { id: "dams", from: 8, to: 12 },
  { id: "fill", from: 12, to: 18 },
  { id: "volume", from: 18, to: 22 },
  { id: "skywalk", from: 22, to: 26 },
  { id: "dive", from: 26, to: 32 },
  { id: "sonar", from: 32, to: 40 },
  { id: "reveal", from: 40, to: 44 },
  { id: "sturgeon", from: 44, to: 50 },
  { id: "boop", from: 50, to: 55 },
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

// key beats (seconds)
export const JUMP_AT = 24.1; // Pip leaps off the Skywalk
export const SPLASH_AT = 24.75; // ...and hits the water
export const BREACH_AT = 40.4; // snout breaks the surface
export const BOOP_AT = 52.4; // the nose-nudge

// geometry (metres)
export const RIM = 1800; // canyon depth used for the set
export const FULL = 1760; // "filled to the brim" water level
export const levelAt = (t: number) => {
  const s = sectionAt(t).id;
  if (s === "scale" || s === "dams") return 6; // the river
  if (s === "fill") {
    const k = win(t, 12.3, 17.6);
    return lerp(6, FULL, k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  }
  return FULL;
};
export const yearsAt = (t: number) => Math.round(225 * win(t, 12.3, 17.6));

export const CAPTIONS: { from: number; to: number; text: string; hook?: boolean }[] = [
  { from: 0, to: 3, text: "What if the Grand Canyon filled with *water*?", hook: true },
  { from: 3, to: 8, text: "*446 km* long. *1.8 km* deep. Two Burj Khalifas wouldn't reach the top." },
  { from: 8, to: 12, text: "First, plug both ends. The dam: *8×* taller than Hoover Dam." },
  { from: 12, to: 18, text: "At the river's natural flow, filling it takes *200+ years*." },
  { from: 22, to: 26, text: "The glass Skywalk? Now a *diving board*." },
  { from: 26, to: 29, text: "Below about 200 m, sunlight *fades*." },
  { from: 29, to: 32, text: "At the bottom: pitch black. *180×* the pressure." },
  { from: 32, to: 35.5, text: "Then the fish finder picks up *something*…" },
  { from: 35.5, to: 40, text: "The biggest freshwater fish alive: about *6 m*. This one is *12*." },
  { from: 40.6, to: 44, text: "Wait… is that a *fish*?" },
  { from: 44, to: 47, text: "A *sturgeon*. Some live over *100 years*." },
  { from: 47, to: 50, text: "Their family is *200 million* years old. Older than T. rex." },
  { from: 50, to: 55, text: "Relax. Sturgeons have *no teeth*." },
];
