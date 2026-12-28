/* v8 motion kit. Everything is a pure function of time, so any frame can render on its own.
 * Why: the older videos eased every camera to a dead stop at each cut and shook it with fast sines,
 * which reads as stop-start and buzzing. These keep things moving through the cut and settle with weight. */
import type { Cam } from "../core/rig";
import { V3, clamp01, hash, lerpCam } from ".";

/** damped spring from 0 to 1 starting at t = 0. `f` = bounces per second, `d` = damping (1 = no overshoot) */
export const spring01 = (t: number, f = 2.2, d = 0.42) => {
  if (t <= 0) return 0;
  const w = 2 * Math.PI * f;
  if (d >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - d * d);
  return 1 - Math.exp(-d * w * t) * (Math.cos(wd * t) + ((d * w) / wd) * Math.sin(wd * t));
};
/** a small pull the wrong way, then the spring: anticipation before every big move */
export const windup = (t: number, back = 0.12, dur = 0.14, f = 2.4, d = 0.5) => (t < dur ? -back * Math.sin(clamp01(t / dur) * Math.PI * 0.5) : -back + (1 + back) * spring01(t - dur, f, d));
/** an impulse that rings and dies: use for hits, landings, brakes */
export const ring = (t: number, f = 6, decay = 5) => (t <= 0 ? 0 : Math.exp(-t * decay) * Math.sin(2 * Math.PI * f * t));
/** hit = 1 at t = 0, gone smoothly after `len` */
export const hit = (t: number, len = 0.4) => (t < 0 || t > len ? 0 : (1 - t / len) ** 2);

const vn = (x: number, s: number) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * f * (f * (f * 6 - 15) + 10);
  return (hash(i + s * 57.3) * (1 - u) + hash(i + 1 + s * 57.3) * u) * 2 - 1;
};
/** smooth noise -1..1 */
export const wobble = (t: number, rate: number, seed = 0) => vn(t * rate, seed) * 0.68 + vn(t * rate * 2.1 + 9, seed + 1) * 0.32;
/** a camera operator, not a vibrating phone: slow breathing plus a rougher layer that scales with `rough` */
export const handheld = (t: number, size: number, rough = 0): V3 => [
  size * (wobble(t, 1.1, 1) + rough * wobble(t, 9, 2)),
  size * (wobble(t, 1.3, 3) + rough * wobble(t, 10, 4)),
  0,
];
export const add3 = (...v: V3[]): V3 => v.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]] as V3, [0, 0, 0] as V3);
/** travel from a to b with speed at both ends (never a dead stop at the cut). `bias` > 0 front-loads the move */
export const glide = (t: number, t0: number, t1: number, bias = 0.35) => {
  const k = clamp01((t - t0) / (t1 - t0));
  return k + bias * k * (1 - k) * (1 - k) * 2.2;
};
export const travel = (t: number, t0: number, t1: number, a: Cam, b: Cam, bias = 0.35) => lerpCam(a, b, glide(t, t0, t1, bias));
/** mouth from the voice: open on the vowels of whoever is talking, closed in the gaps */
export const talk = (t: number, l: { start: number; end: number; words: { s: number; e: number }[] }) => {
  const w = l.words.find((x) => t >= x.s - 0.03 && t <= x.e + 0.03);
  if (!w) return 0;
  const k = clamp01((t - w.s + 0.03) / Math.max(0.08, w.e - w.s + 0.06));
  return (0.35 + 0.55 * Math.sin(Math.PI * k)) * (0.75 + 0.25 * Math.sin(t * 34));
};
/** quick eye darts that land and hold, instead of eyes drifting on a sine */
export const dart = (t: number, seed = 0, every = 0.7): [number, number] => {
  const n = Math.floor(t / every);
  const k = clamp01(((t / every) % 1) * 9);
  const p = (i: number): [number, number] => [(hash(i * 3.1 + seed) - 0.5) * 1.6, (hash(i * 5.7 + seed) - 0.5) * 0.9];
  const a = p(n - 1);
  const b = p(n);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
};
