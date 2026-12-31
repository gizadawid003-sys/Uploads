/* Every shot of the night the stars went out. All pure functions of t. */
import React from "react";
import { Exposure } from "../core/rig";
import { V3, hash, lerp } from "../kit";
import { Look } from "../kit/look";
import { talk } from "../kit/motion";
import { AirPuffs, Lane } from "../list/outside";
import { Rig, Shot, curve, kf, on } from "../drag/lib";
import { Hero, St } from "../tall/pip";
import { Folk, Lemon } from "../words/cast";
import { skyMood } from "./cast";
import { DEAD, FACT, LINE, SEEN, darkK } from "./timeline";

const say = (t: number, ...ids: string[]) => Math.max(0, ...ids.map((id) => talk(t, LINE(id))));
const PX = 0.2, PZ = -1.6;
/** the star whose light we are watching. It goes out at DEAD, but its light goes on arriving */
const STAR: V3 = [-1.6, 6.8, -26];
const shake = (t: number, k: number): V3 => [0.006 * k * Math.sin(t * 61), 0.008 * k * Math.sin(t * 53 + 1), 0];
const World: React.FC<{ t: number; size?: number; children?: React.ReactNode }> = ({ t, size = 5, children }) => (
  <Lane t={t} wide flags={false} shadow={size} at={[0, 0, PZ]} m={skyMood(darkK(t))}>{children}</Lane>
);
/** the light, on its way: a stream of photons from the star to the lane */
const beam = (t: number, n: number) => Array.from({ length: n }).map((_, i) => {
  const u = (hash(i * 3.1) + (t - FACT) * 0.32) % 1, on0 = on(t, FACT, 0.5);
  return { p: [lerp(STAR[0], PX, u), lerp(STAR[1], 1.1, u), lerp(STAR[2], PZ, u)] as V3, s: 0.035 + 0.02 * hash(i), o: 0.9 * on0, c: "#ffe9b0", r: i };
});
/** the star itself: bright until it goes out, a faint memory after, then back for one blink */
const starO = (t: number) => (t < DEAD - 0.4 ? 1 : (1 - on(t, DEAD - 0.4, 0.8)) * 0.15 + 0.85 * on(t, SEEN + 0.3, 0.6) * (t < 21 ? 1 : 0));

/* ==================== The stars just went out. ==================== */
const hookShot = (t: number): Shot => {
  const b: St = { p: [PX, 0, PZ], ry: 0.35 + 0.05 * Math.sin(t * 2) };
  return { c: curve(t, [[0, 0.1, 0.8, 1.5, -0.6, 2.4, -5, 60, 0], [2.0, 0.1, 0.85, 1.4, -0.6, 2.5, -5, 60, 0]]), sh: shake(t, 0.4), body: (
    <World t={t} size={5}>
      <Hero t={t} b={b} pose={{ look: [0, 0.8], open: say(t, "hook") * 0.8, worry: 0.6, brow: 0.6, wide: 0.5, smile: -0.4, handL: [-0.5, 0.7, 0.2], handR: [0.5, 0.7, 0.2], blinks: false }} />
      <Lemon t={t} at={[1.0, 0, -2.3]} look={[-0.3, 0.6]} shock={0.5} talk={0} />
    </World>
  ) };
};
/* ==================== Every single one. I can't see my hand. ==================== */
const darkShot = (t: number): Shot => {
  const b: St = { p: [PX, 0, PZ], ry: 0.2 };
  return { c: curve(t, [[2.0, 0.6, 0.9, 1.2, -0.4, 1.3, -2.6, 56, 0.02], [6.2, 0.7, 0.9, 1.1, -0.4, 1.3, -2.6, 56, 0]]), sh: shake(t, 0.6), body: (
    <World t={t} size={4}>
      <Hero t={t} b={b} pose={{ look: [0.1, 0.2], handR: [0.25, 0.55, 0.9], handL: [-0.6, 0.2, 0.3], worry: 0.9, brow: 0.5, open: Math.max(say(t, "dark"), say(t, "look")) * 0.8, smile: -0.5, blinks: false }} />
      <Folk t={t} i={2} at={[-1.7, 0, -4.2]} look={[0, 0.9]} open={0.8} cheer={0} bag={false} />
      <Lemon t={t} at={[1.0, 0, -2.3]} look={[-0.6, 0.2]} shock={0.8} talk={say(t, "look")} />
    </World>
  ) };
};
/* ==================== Their light takes years to get here. ==================== */
const lightShot = (t: number): Shot => {
  const b: St = { p: [PX, 0, PZ], ry: 0.2 };
  return { c: curve(t, [[FACT, 0.2, 1.8, 3.4, 0.2, 2.6, -14, 60, 0], [DEAD, 0.2, 1.8, 3.4, 0.2, 2.6, -14, 60, 0]]), sh: shake(t, 0.2), body: (
    <World t={t} size={6}>
      <AirPuffs glow max={90} list={[...beam(t, 80), { p: STAR, s: 0.22 * starO(t), o: starO(t), c: "#fff4cc", r: 99 }]} />
      <Hero t={t} b={b} pose={{ look: [0, 0.8], open: say(t, "fact", "prox") * 0.8, smile: 0.2, brow: 0.2, wide: 0.2, handR: [0.35, 0.9, 0.3], blinks: false }} />
    </World>
  ) };
};
/* ==================== So some of them are already dead. ==================== */
const deadShot = (t: number): Shot => {
  const b: St = { p: [PX, 0, PZ], ry: 0.2 };
  return { c: curve(t, [[DEAD, 0.2, 1.8, 3.4, 0.2, 2.6, -14, 60, 0], [SEEN, 0.2, 1.8, 3.4, 0.2, 2.6, -14, 60, 0]]), sh: shake(t, 0.2), body: (
    <World t={t} size={6}>
      <AirPuffs glow max={90} list={[...beam(t, 80), { p: STAR, s: 0.22 * starO(t), o: starO(t), c: "#fff4cc", r: 99 }]} />
      <Hero t={t} b={b} pose={{ look: [0, 0.8], open: say(t, "dead") * 0.8, smile: -0.2, worry: 0.6, brow: 0.4, handR: [0.4, 1.2, 0.3], blinks: false }} />
    </World>
  ) };
};
/* ==================== And you're still seeing them. ==================== */
const seenShot = (t: number): Shot => {
  const b: St = { p: [PX, 0, PZ], ry: 0.2 + 0.2 * Math.sin(t * 0.8) };
  return { c: curve(t, [[SEEN, 0.2, 1.8, 3.4, 0.2, 2.6, -14, 60, 0], [21.6, 0.2, 1.8, 3.4, 0.2, 2.6, -14, 60, 0]]), sh: shake(t, 0.1), body: (
    <World t={t} size={6}>
      <AirPuffs glow max={90} list={[...beam(t, 80), { p: STAR, s: 0.22 * starO(t), o: starO(t), c: "#fff4cc", r: 99 }]} />
      <Hero t={t} b={b} pose={{ look: [0.1, 0.9], open: say(t, "seen") * 0.6, smile: kf(t, [SEEN, 0], [SEEN + 1, 0.9]), worry: 0, brow: 0.1, wide: 0.2, handR: [0.4, 1.0, 0.3], blinks: false }} />
    </World>
  ) };
};

const CUTS: [number, (t: number) => Shot][] = [[2.0, hookShot], [FACT, darkShot], [DEAD, lightShot], [SEEN, deadShot], [1e9, seenShot]];
export const Scenes: React.FC<{ t: number }> = ({ t }) => {
  const i = CUTS.findIndex(([end]) => t < end), s = CUTS[i][1](t);
  return <><Exposure value={1} /><Rig s={s} /><React.Fragment key={i}>{s.body}</React.Fragment><Look bloom={0.5} threshold={1} ao={0} /></>;
};
