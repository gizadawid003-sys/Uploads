/* Every shot of the day that lasts longer than its year. All pure functions of t. */
import React from "react";
import { Exposure } from "../core/rig";
import { V3 } from "../kit";
import { Look } from "../kit/look";
import { talk } from "../kit/motion";
import { Lane } from "../list/outside";
import { Rig, Shot, curve, kf } from "../drag/lib";
import { Hero, St } from "../tall/pip";
import { Folk, Lemon } from "../words/cast";
import { Sun, skyAt } from "./cast";
import { LINE, NIGHT1, RISE1, SET0, SET1, WEST, sunX, up } from "./timeline";

const say = (t: number, ...ids: string[]) => Math.max(0, ...ids.map((id) => talk(t, LINE(id))));
const PZ = -1.6;
const shake = (t: number, k: number): V3 => [0.006 * k * Math.sin(t * 61), 0.008 * k * Math.sin(t * 53 + 1), 0];
const World: React.FC<{ t: number; size?: number; children?: React.ReactNode }> = ({ t, size = 5, children }) => {
  const u = up(t);
  return <Lane t={t} wide flags={false} shadow={size} at={[0, 0, PZ]} m={skyAt(u)}>
    <Sun t={t} u={u} open={0.5} lid={0} ring={0} look={0} R={24} at={[sunX(t), 58, -150]} />
    {children}
  </Lane>;
};

/* ==================== One day on Venus lasts a hundred and seventeen Earth days. ==================== */
const hookShot = (t: number): Shot => {
  const b: St = { p: [0.2, 0, PZ], ry: 0.35 };
  return { c: curve(t, [[0, 0.2, 1.5, 3.4, 0.0, 2.2, -6, 62, 0], [5.2, 0.2, 1.5, 3.4, 0.0, 2.3, -6, 62, 0]]), sh: shake(t, 0.2), body: (
    <World t={t}>
      <Hero t={t} b={b} pose={{ look: [0, 0.4], open: say(t, "hook") * 0.6, squint: 0.4, smile: 0.3, wide: 0.2, handR: [0.35, 0.7, 0.4], blinks: false }} />
    </World>
  ) };
};
/* ==================== So far, it's still morning. ==================== */
const waitShot = (t: number): Shot => {
  const b: St = { p: [0.2, 0, PZ], ry: 0.3 + 0.1 * Math.sin(t) };
  return { c: curve(t, [[5.2, 0.5, 1.5, 3.2, 0.0, 1.6, -2.0, 60, 0], [7.9, 0.5, 1.5, 3.2, 0.0, 1.6, -2.0, 60, 0]]), sh: shake(t, 0.1), body: (
    <World t={t}>
      <Hero t={t} b={b} pose={{ look: [0.2, 0.2], open: say(t, "wait") * 0.7, smile: -0.3, worry: 0.5, brow: 0.5, wide: 0.2, handR: [0.5, 0.2, 0.2], handL: [-0.5, 0.2, 0.2], blinks: false }} />
      <Lemon t={t} at={[0.8, 0, -1.8]} look={[-0.2, 0.3]} shock={0} talk={0} />
    </World>
  ) };
};
/* ==================== Is it bedtime yet? ==================== */
const bedShot = (t: number): Shot => {
  const b: St = { p: [0.2, 0, PZ], ry: 0.3 };
  return { c: curve(t, [[SET0, 0.4, 1.5, 3.4, 0.2, 1.6, -2.6, 60, 0], [SET1, 0.4, 1.5, 3.4, 0.2, 1.6, -2.6, 60, 0]]), sh: shake(t, 0.1), body: (
    <World t={t}>
      <Hero t={t} b={b} pose={{ look: [0.2, 0.2], open: say(t, "bed") * 0.5, smile: -0.2, worry: 0.2, brow: 0.2, wide: 0.1, blinks: false }} />
      <Lemon t={t} at={[0.8, 0, -1.8]} look={[-0.2, 0.2]} shock={0} talk={say(t, "bed")} pose={{ mouth: 0.6 }} />
    </World>
  ) };
};
/* ==================== Venus spins backwards. ==================== */
const spinShot = (t: number): Shot => {
  const b: St = { p: [0.2, 0, PZ], ry: kf(t, [SET1, 0.3], [NIGHT1, -0.6]) };
  return { c: curve(t, [[SET1, 0.2, 1.5, 3.4, 0.0, 1.6, -2.6, 60, 0], [NIGHT1, 0.2, 1.5, 3.4, 0.0, 1.6, -2.6, 60, 0]]), sh: shake(t, 0.1), body: (
    <World t={t}>
      <Hero t={t} b={b} pose={{ look: [-0.3, 0.2], open: say(t, "spin") * 0.7, smile: -0.1, brow: 0.5, wide: 0.1, handR: [0.7, 0.9, -0.2], blinks: false }} />
      <Folk t={t} i={4} at={[0.9, 0, -2.6]} look={[-0.4, 0.2]} open={0.4} cheer={0} bag={false} />
    </World>
  ) };
};
/* ==================== So the sun comes up in the west. ==================== */
const westShot = (t: number): Shot => {
  const b: St = { p: [0.2, 0, PZ], ry: -0.6 + 0.8 * kf(t, [WEST, 0], [WEST + 2, 1]) };
  return { c: curve(t, [[WEST, 0.2, 1.5, 3.4, 0.6, 1.8, -2.8, 60, 0], [RISE1, 0.2, 1.5, 3.4, 0.6, 1.8, -2.8, 60, 0]]), sh: shake(t, 0.1), body: (
    <World t={t}>
      <Hero t={t} b={b} pose={{ look: [0.6, 0.3], open: say(t, "west") * 0.8, smile: 0.2, brow: 0.6, wide: 0.5, handR: [0.9, 0.9, 0.2], blinks: false }} />
    </World>
  ) };
};
/* ==================== Oh. Wait for it. ==================== */
const ohShot = (t: number): Shot => {
  const b: St = { p: [0.2, 0, PZ], ry: -0.4 };
  return { c: curve(t, [[RISE1, 0.2, 1.5, 3.4, 0.6, 2.0, -2.8, 60, 0], [21.5, 0.2, 1.5, 3.4, 0.0, 2.2, -6, 62, 0]]), sh: shake(t, 0.1), body: (
    <World t={t}>
      <Hero t={t} b={b} pose={{ look: [0.5, 0.5], open: say(t, "oh") * 0.7, smile: 0.5, brow: 0.3, wide: 0.3, blinks: false }} />
      <Folk t={t} i={1} at={[0.9, 0, -2.6]} look={[-0.4, 0.5]} open={0.7} cheer={0.6} bag={false} />
    </World>
  ) };
};

const CUTS: [number, (t: number) => Shot][] = [[5.2, hookShot], [SET0, waitShot], [SET1, bedShot], [NIGHT1, spinShot], [RISE1, westShot], [1e9, ohShot]];
export const Scenes: React.FC<{ t: number }> = ({ t }) => {
  const i = CUTS.findIndex(([end]) => t < end), s = CUTS[i][1](t);
  return <><Exposure value={1} /><Rig s={s} /><React.Fragment key={i}>{s.body}</React.Fragment><Look bloom={0.5} threshold={1} ao={0} /></>;
};
