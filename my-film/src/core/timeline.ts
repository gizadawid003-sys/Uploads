// "What if Earth's core went cold?" — 60 s at 60 fps.
export const FPS = 60;

export type SectionId = "hook" | "core" | "field" | "cool" | "compass" | "aurora" | "grid" | "mars" | "birds" | "pigeon" | "cta";
export const SECTIONS: { id: SectionId; from: number; to: number }[] = [
  { id: "hook", from: 0, to: 3 },
  { id: "core", from: 3, to: 8 },
  { id: "field", from: 8, to: 13 },
  { id: "cool", from: 13, to: 19 },
  { id: "compass", from: 19, to: 24 },
  { id: "aurora", from: 24, to: 31 },
  { id: "grid", from: 31, to: 37 },
  { id: "mars", from: 37, to: 42 },
  { id: "birds", from: 42, to: 51 },
  { id: "pigeon", from: 51, to: 56 },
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
export const UTURN_AT = 1.3; // hook: the V of geese turns around
export const CHAOS_AT = 45.2; // the migrating flock loses its bearings
export const LAND_AT = 52.3; // pigeon lands on Pip's head
export const MAP_AT = 53.4; // Pip offers the map

/** Core heat 1 = 5,200 °C glowing, 0 = cold and dead. */
export const heatAt = (t: number) => (t < 13.3 ? 1 : 1 - smooth(win(t, 13.3, 15.7)));
/** Magnetic field strength (follows the core, slightly behind). */
export const fieldAt = (t: number) => (t < 14.4 ? 1 : 1 - smooth(win(t, 14.4, 18.2)));
/** Core temperature readout. */
export const tempAt = (t: number) => Math.round((lerp(400, 5200, heatAt(t)) / 100)) * 100;

export const CAPTIONS: { from: number; to: number; text: string; hook?: boolean }[] = [
  { from: 0, to: 3, text: "What if Earth's core went *cold?*", hook: true },
  { from: 3, to: 8, text: "Earth's inner core is about *5,200 °C*. As hot as the Sun's surface." },
  { from: 8, to: 13, text: "That heat churns molten iron, and that makes Earth's *magnetic field*." },
  { from: 13, to: 16, text: "Fast-forward *billions* of years. The core cools…" },
  { from: 16, to: 19, text: "…and the shield *switches off*." },
  { from: 19, to: 24, text: "First: compasses stop pointing *north*." },
  { from: 24, to: 31, text: "With no shield, the solar wind hits the air. Auroras could glow *anywhere*. Even the tropics." },
  { from: 31, to: 37, text: "Solar storms would hit harder. Satellites and *power grids* fail." },
  { from: 37, to: 42, text: "Mars lost its field *4 billion* years ago. Its air slowly leaked into space." },
  { from: 42, to: 45.2, text: "But some of the first to notice? *Birds.*" },
  { from: 45.2, to: 51, text: "Many birds, sea turtles and salmon steer by magnetism. Their compass would just… *stop*." },
  { from: 51, to: 56, text: "Luckily, birds can also steer by the *sun* and *stars*." },
];
