// Timeline for part 2: "What if you shrank one inch every day?"
// Authored in seconds; the video runs at 60fps. All maths here is pure.

export const FPS = 60;
export const DURATION_S = 58;
export const TOTAL_FRAMES = DURATION_S * FPS;

export const START_M = 1.753; // 5'9" = 69 in -> zero on day 69
export const INCH = 0.0254;
export const COUNTER_M = 0.91; // UK kitchen worktop
export const TABLE_M = 0.75; // dining table top
export const UNDER_TABLE_M = 0.71; // clearance under the top
export const CAT_M = 0.3; // sitting house cat, to the ears
export const PHONE_M = 0.16; // typical smartphone
export const COIN_M = 0.0259; // UK 2p coin diameter

export const heightAt = (day: number) => Math.max(0.004, START_M - day * INCH);

/* ---------- sections (seconds) ---------- */
export type SectionId = "hook" | "counter" | "table" | "cat" | "phone" | "coin" | "twist" | "cta";
export const SECTIONS: { id: SectionId; from: number; to: number }[] = [
  { id: "hook", from: 0, to: 4 },
  { id: "counter", from: 4, to: 11 },
  { id: "table", from: 11, to: 18 },
  { id: "cat", from: 18, to: 25 },
  { id: "phone", from: 25, to: 31 },
  { id: "coin", from: 31, to: 40 },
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
    return (2 * s3 - 3 * s2 + 1) * keys[i][1] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * keys[i + 1][1] + (s3 - s2) * h * m[i + 1];
  };
};

const shrinkDay = monotone([
  [0, 0],
  [0.6, 0],
  [3.8, 6],
  [6.0, 33],
  [11.0, 36],
  [13.0, 45],
  [18.0, 47],
  [20.0, 57],
  [25.0, 58],
  [27.0, 63],
  [31.0, 64],
  [34.0, 68],
  [42.5, 68],
]);
const rewindDay = monotone([
  [42.5, 68],
  [45.6, 66],
  [54, 66],
]);
export const dayAt = (t: number) => (t < 42.5 ? shrinkDay(t) : t < 54 ? rewindDay(t) : 0);

export const figureHeight = (t: number) => (t >= 54 ? START_M : heightAt(dayAt(t)));

/* ---------- units ---------- */
export const fmtHeight = (m: number) => {
  const totalIn = Math.round(m / INCH);
  if (totalIn < 12) return `${totalIn}″`;
  return `${Math.floor(totalIn / 12)}′ ${totalIn % 12}″`;
};
export const cm = (m: number) => (m < 0.1 ? `${(m * 100).toFixed(1)} cm` : `${Math.round(m * 100)} cm`);

/* ---------- comparisons shown under the counter ---------- */
export const compareAt = (t: number): string => {
  const h = figureHeight(t);
  if (t >= 54) return "PART 3";
  if (t >= 40) return t < 45.6 ? "REWINDING…" : "HEIGHT ÷23 · HEAT LOSS ×23";
  if (h <= COIN_M * 1.02) return "THE SIZE OF A 2P COIN";
  if (h <= PHONE_M * 0.98) return "SHORTER THAN MOST PHONES";
  if (h <= CAT_M * 1.05) return "THE SIZE OF A HOUSE CAT";
  if (h <= 0.62) return "SMALL ENOUGH FOR UNDER THE TABLE";
  if (h <= COUNTER_M + 0.006) return "CAN'T SEE OVER THE COUNTER";
  if (h > START_M - 0.01) return "AVERAGE UK MAN’S HEIGHT";
  return "SHRINKING…";
};

/* ---------- captions (on-screen script) ---------- */
// *word* = italic accent.
export const CAPTIONS: { from: number; to: number; text: string; hook?: boolean }[] = [
  { from: 0, to: 2.3, text: "What if you *shrank* one inch every single day?", hook: true },
  { from: 2.3, to: 4, text: "And why you'd never reach *zero*.", hook: true },
  { from: 4, to: 7, text: "Day 33: *3 feet*." },
  { from: 7, to: 11, text: "You can't see over the *kitchen counter*." },
  { from: 11, to: 14.5, text: "Day 45: *2 feet*." },
  { from: 14.5, to: 18, text: "You can walk *under* the dining table." },
  { from: 18, to: 21.5, text: "Day 57: *one foot* tall." },
  { from: 21.5, to: 25, text: "Your cat is now *your size*. And it's curious." },
  { from: 25, to: 28, text: "Day 63: *6 inches*." },
  { from: 28, to: 31, text: "Shorter than most *phones*." },
  { from: 31, to: 34.5, text: "Day 68: *one inch*." },
  { from: 34.5, to: 37.3, text: "The size of a *2p coin*." },
  { from: 37.3, to: 40, text: "Tomorrow, you hit *zero*." },
  { from: 40, to: 42.5, text: "But you'd *never* get there." },
  { from: 42.5, to: 46.5, text: "At 3 inches, every gram of you loses heat *23× faster*." },
  { from: 46.5, to: 50, text: "To stay warm, you'd eat *over half your body weight*. Daily." },
  { from: 50, to: 54, text: "Skip a day of food, and you'd likely *freeze*." },
  { from: 54, to: 58, text: "Follow for part 3: what if you *aged backwards* one year a day?" },
];

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const win = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => {
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};
