// Timeline for "What if you grew one inch every day?"
// Authored in seconds; the video runs at 60fps. All maths here is pure.

export const FPS = 60;
export const DURATION_S = 58;
export const TOTAL_FRAMES = DURATION_S * FPS;

export const START_M = 1.753; // 5'9"
export const INCH = 0.0254;
export const WADLOW_M = 2.72; // 8'11.1"
export const DOOR_M = 2.03; // 6'8" UK door
export const BUS_M = 4.4; // UK double-decker
export const GIRAFFE_M = 5.5; // tallest giraffes
export const BUILDING_M = 10.2; // three storeys

export const heightAt = (day: number) => START_M + day * INCH;

/* ---------- sections (seconds) ---------- */
export type SectionId = "hook" | "door" | "wadlow" | "bus" | "giraffe" | "building" | "twist" | "cta";
export const SECTIONS: { id: SectionId; from: number; to: number }[] = [
  { id: "hook", from: 0, to: 4 },
  { id: "door", from: 4, to: 11 },
  { id: "wadlow", from: 11, to: 21 },
  { id: "bus", from: 21, to: 25 },
  { id: "giraffe", from: 25, to: 31 },
  { id: "building", from: 31, to: 40 },
  { id: "twist", from: 40, to: 54 },
  { id: "cta", from: 54, to: 58 },
];
export const sectionAt = (t: number) => SECTIONS.find((s) => t >= s.from && t < s.to) ?? SECTIONS[SECTIONS.length - 1];

/* ---------- day counter: monotone cubic through keyframes (no overshoot) ---------- */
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
    return (
      (2 * s3 - 3 * s2 + 1) * keys[i][1] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * keys[i + 1][1] + (s3 - s2) * h * m[i + 1]
    );
  };
};

// Growth phase (0-42.5 s) then the rewind to day 70.
const growDay = monotone([
  [0, 0],
  [0.6, 0],
  [3.8, 12],
  [6.0, 30],
  [11.0, 34],
  [13.2, 39],
  [16.0, 41.5],
  [21.0, 46],
  [22.8, 105],
  [25.0, 108],
  [27.0, 150],
  [31.0, 156],
  [35.0, 365],
  [42.5, 365],
]);
const rewindDay = monotone([
  [42.5, 365],
  [45.6, 70],
  [54, 70],
]);
export const dayAt = (t: number) => (t < 42.5 ? growDay(t) : t < 54 ? rewindDay(t) : 0);

// CTA: the figure shrinks from 5'9" toward 3 ft.
export const ctaHeight = (t: number) => {
  const k = Math.min(1, Math.max(0, (t - 54.4) / 3.2));
  return START_M - k * k * (3 - 2 * k) * 0.85;
};

export const figureHeight = (t: number) => (t >= 54 ? ctaHeight(t) : heightAt(dayAt(t)));

/* ---------- units ---------- */
export const feetInches = (m: number) => {
  const totalIn = Math.round(m / INCH);
  return `${Math.floor(totalIn / 12)}′ ${totalIn % 12}″`;
};
export const cm = (m: number) => `${Math.round(m * 100).toLocaleString("en-GB")} cm`;

/* ---------- comparisons shown under the counter ---------- */
export const compareAt = (t: number): string => {
  const h = figureHeight(t);
  if (t >= 54) return "PART 2";
  if (t >= 40) return t < 45.6 ? "REWINDING…" : "HEIGHT ×2 · WEIGHT ×8 · BONES ×4";
  if (h >= BUILDING_M) return "TALLER THAN A 3-STOREY BUILDING";
  if (h >= GIRAFFE_M) return "LEVEL WITH THE TALLEST GIRAFFES";
  if (h >= BUS_M) return "TALLER THAN A DOUBLE-DECKER";
  if (h >= WADLOW_M) return "TALLER THAN ANY HUMAN, EVER";
  if (h >= DOOR_M) return "TALLER THAN A DOORWAY";
  return "AVERAGE UK MAN’S HEIGHT";
};

/* ---------- captions (the voiceover script) ---------- */
// *word* = italic accent.
export const CAPTIONS: { from: number; to: number; text: string; hook?: boolean }[] = [
  { from: 0, to: 2.3, text: "What if you grew *one inch* every single day?", hook: true },
  { from: 2.3, to: 4, text: "And why you'd never *survive* to see the end.", hook: true },
  { from: 4, to: 7, text: "Day 30: *8 foot 3*." },
  { from: 7, to: 11, text: "Every doorway is now your *enemy*." },
  { from: 11, to: 14.5, text: "Day 39, you pass Robert Wadlow, *8 foot 11*," },
  { from: 14.5, to: 17.5, text: "the *tallest human* ever recorded." },
  { from: 17.5, to: 21, text: "Nobody has ever been where *you're* going." },
  { from: 21, to: 25, text: "Day 105: taller than a *double-decker bus*." },
  { from: 25, to: 31, text: "Day 150: level with the *tallest giraffes* on Earth." },
  { from: 31, to: 35.5, text: "One full year: *36 feet*." },
  { from: 35.5, to: 40, text: "Taller than a *three-storey building*." },
  { from: 40, to: 42.5, text: "But you'd *never* make it." },
  { from: 42.5, to: 46.5, text: "Grow in every direction, and double height means *8× the weight*…" },
  { from: 46.5, to: 49.5, text: "…but bones only *4× stronger*." },
  { from: 49.5, to: 51.8, text: "Wadlow needed *leg braces* at 8 foot 11." },
  { from: 51.8, to: 54, text: "By day 70, your legs would likely *give out*." },
  { from: 54, to: 58, text: "Follow for part 2: what if you *shrank* one inch a day?" },
];

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const win = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => {
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};
