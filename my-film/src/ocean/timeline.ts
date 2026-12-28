// "What if the ocean drained overnight?" (with Pip). Authored in seconds; renders at 60fps.

export const FPS = 60;
export const DURATION_S = 60;

export type SectionId = "hook" | "scale" | "harbour" | "walk" | "edge" | "deep" | "rim" | "diagram" | "space" | "desert" | "mars" | "cta";
export const SECTIONS: { id: SectionId; from: number; to: number }[] = [
  { id: "hook", from: 0, to: 3 },
  { id: "scale", from: 3, to: 8 },
  { id: "harbour", from: 8, to: 13 },
  { id: "walk", from: 13, to: 20 },
  { id: "edge", from: 20, to: 26 },
  { id: "deep", from: 26, to: 33 },
  { id: "rim", from: 33, to: 35.5 },
  { id: "diagram", from: 35.5, to: 40 },
  { id: "space", from: 40, to: 45 },
  { id: "desert", from: 45, to: 53 },
  { id: "mars", from: 53, to: 57 },
  { id: "cta", from: 57, to: 60 },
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

/* ---------- monotone cubic through keyframes ---------- */
type K = [number, number];
const monotone = (keys: K[]) => {
  const n = keys.length;
  const d: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]));
  m.push(d[0]);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const tau = 3 / Math.sqrt(s);
      m[i] = tau * a * d[i];
      m[i + 1] = tau * b * d[i];
    }
  }
  return (t: number) => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0;
    while (t > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0];
    const s = (t - keys[i][0]) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * keys[i][1] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * keys[i + 1][1] + (s3 - s2) * h * m[i + 1];
  };
};

// The drain runs at a constant rate (1.335 billion km³ in 8 hours), so the shallow shelves
// empty in minutes and the deep basins take all night. Clock = minutes after 10 PM.
const clockKeys = monotone([
  [0, 0],
  [3, 0],
  [8, 1],
  [13, 3],
  [16.5, 7],
  [20, 15],
  [26, 25],
  [29.5, 120],
  [33, 420],
  [40, 478],
  [41, 480],
]);
const depthKeys = monotone([
  [0, 0],
  [3, 0],
  [8, 8],
  [13, 20],
  [16.5, 50],
  [20, 120],
  [26, 200],
  [29.5, 1000],
  [33, 3800],
  [40, 10935],
]);
export const clockAt = (t: number) => clockKeys(Math.min(t, 41));
export const depthAt = (t: number) => depthKeys(Math.min(t, 40));
export const fmtClock = (min: number) => {
  const total = 22 * 60 + Math.floor(min);
  const h24 = Math.floor(total / 60) % 24;
  const m = total % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${h24 >= 12 ? "PM" : "AM"}`;
};
export const compareAt = (t: number) => {
  const s = sectionAt(t).id;
  const d = depthAt(t);
  if (s === "hook") return "NORMAL";
  if (s === "scale") return "DROPPING 8 M A MINUTE";
  if (s === "harbour") return "EVERY HARBOUR: DRY";
  if (s === "walk") return t < 16.5 ? "BERING STRAIT: WALKABLE" : "ENGLISH CHANNEL: WALKABLE";
  if (s === "edge") return "EDGE OF THE CONTINENTAL SHELF";
  if (s === "deep") return d < 3700 ? "THE DEEP OCEAN" : "TITANIC DEPTH";
  if (s === "rim" || s === "diagram") return d < 10900 ? "MARIANA TRENCH" : "CHALLENGER DEEP";
  return "OCEAN: GONE";
};

/* ---------- captions ---------- */
export const CAPTIONS: { from: number; to: number; text: string; hook?: boolean }[] = [
  { from: 0, to: 3, text: "What if the ocean drained *overnight*?", hook: true },
  { from: 3, to: 8, text: "To empty it by sunrise, it'd drain faster than *200 million Amazon Rivers*." },
  { from: 8, to: 13, text: "10:01 PM. Every harbour on Earth is *dry*." },
  { from: 13, to: 16.5, text: "10:07 PM. You can walk from *Russia to Alaska*." },
  { from: 16.5, to: 20, text: "10:15 PM. *England to France*, on foot. Just like the last Ice Age." },
  { from: 20, to: 26, text: "10:25 PM. The continental shelf *ends*. The floor drops for kilometres." },
  { from: 26, to: 29.5, text: "Midnight: −1,000 m. By 5 AM, the *Titanic* sees the sky again." },
  { from: 29.5, to: 33, text: "So do about *3 million* other shipwrecks." },
  { from: 33, to: 36.5, text: "Average depth: *3.7 km*. But the trench keeps going." },
  { from: 36.5, to: 40, text: "Drop Everest in, and its peak is still *2 km* below old sea level." },
  { from: 40, to: 45, text: "6:00 AM. *71%* of Earth's surface, bone dry." },
  { from: 45, to: 48, text: "The ocean makes about *half* the oxygen you breathe." },
  { from: 48, to: 50.6, text: "And most rain starts as seawater. No ocean, almost *no rain*." },
  { from: 50.6, to: 53, text: "Bad news if you're *87% water*." },
  { from: 53, to: 55.2, text: "Sound impossible? Scientists think Mars had an *ocean* once." },
  { from: 55.2, to: 57, text: "Now look at it." },
];
