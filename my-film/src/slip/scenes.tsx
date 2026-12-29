/* Every shot of the day the ground stopped working. All pure functions of t. */
import React from "react";
import * as THREE from "three";
import { Exposure } from "../core/rig";
import { V3, clamp01, hash, lerp } from "../kit";
import { Look } from "../kit/look";
import { add3, hit, ring, talk } from "../kit/motion";
import { AirPuffs, Lane, landY, laneX } from "../list/outside";
import { DOT, skin } from "../tall/cast";
import { Hero, Pose, St, mid, toB } from "../tall/pip";
import { Folk, Lemon } from "../words/cast";
import { PI, Rig, Shot, curve, g3, g4, hand, kf, on, v3 } from "../drag/lib";
import { Belly, Chair, CottageNow, LaceShoe, Loose, Shoe, TruckNow } from "./cast";
import { BONK, CHAIR, CRAWL, DUR, FLING, FLOP, FRIC, GARDEN, HOW, LACE, LEMON, LIGHT, LINE, LOOP, PASS, PZ, RUN, SHOE1, SHOE2, SORRY, STOP, THROW, TRUCK, loopT, truckZ } from "./timeline";

const say = (t: number, ...ids: string[]) => Math.max(0, ...ids.map((id) => talk(t, LINE(id))));
/** stand him so that the middle of his body is at c */
const atMid = (c: V3, b: Omit<St, "p">): St => { const m = mid({ ...b, p: [0, 0, 0] }); return { ...b, p: [c[0] - m[0], c[1] - m[1], c[2] - m[2]] }; };
/** on his bottom, legs out in front */
const sit = (x: number, ry: number, o: Omit<St, "p" | "ry"> = {}, z = PZ, y = 0.39): St => atMid([x, y, z], { ry, k: 0.96, ...o });
const legs = (t: number, w = 0.05): Pose => ({ footL: [-0.26, -0.34 + w * Math.sin(t * 7), 0.72], footR: [0.26, -0.34 + w * Math.sin(t * 7 + 2), 0.72] });
const sweatM = skin("#bfe6ff", { r: 0.05, coat: 1.4, rim: 0.8, fill: 0.35, opacity: 0.8 });
const Sweat: React.FC<{ t: number; at: V3; n?: number; r?: number }> = ({ t, at, n = 4, r = 0.42 }) => <>{Array.from({ length: n }).map((_, i) => { const u = (t * 1.5 + i / n) % 1, a = i % 2 ? 0.35 + 0.2 * i : PI - 0.35 - 0.2 * i, k = 1 - u; return <mesh key={i} geometry={DOT} material={sweatM} position={[at[0] + (r + 0.28 * u) * Math.cos(a), at[1] + 0.32 + 0.30 * u - 0.55 * u * u, at[2] + (r * 0.6 + 0.2 * u) * Math.abs(Math.sin(a))]} scale={0.032 * k} />; })}</>;
/** the lane, with everything sliding down it */
const World: React.FC<{ t: number; near?: boolean; folk?: boolean; loose?: boolean; size?: number; at?: V3; bunt?: boolean; children?: React.ReactNode }> = ({ t, near = false, folk = true, loose = true, size = 5, at = [0, 0, PZ], bunt = true, children }) => <Lane t={t} bunt={bunt} wide shadow={size} at={at} flags={false}>{loose && <Loose t={t} near={near} folk={folk} />}{children}</Lane>;

/* ==================== the hook, and the end that runs into it: one shot. lt = seconds from frame 0 ==================== */
const px = (lt: number) => -1.13 + 0.33 * lt;
const loopShot = (t: number): Shot => {
  const lt = loopT(t), ry = -0.30 + 1.0 * lt, b = sit(px(lt), ry, { rz: 0.10 * Math.sin(lt * 2.1), rx: -0.10 }), yell = Math.max(say(t, "stop") * 0.7, 0.85 * kf(lt, [-0.45, 0], [-0.1, 1], [0.7, 1], [1.1, 0.3])), pass = hit(lt - 0.95, 0.5);
  return { near: 0.08, c: curve(lt, [[-1.6, 0.20, 1.30, 3.6, -0.55, 0.75, -2.6, 54, 0.02], [-0.7, -0.35, 0.95, 2.6, -0.62, 0.74, -2.2, 55, 0.0], [0, -0.74, 0.62, 1.95, -0.80, 0.66, -1.9, 57, -0.03], [0.75, -0.78, 0.56, 1.80, -0.66, 0.70, -1.8, 57, 0.02], [1.45, -0.92, 0.60, 1.35, -0.76, 0.56, -1.6, 52, 0.03]]), sh: add3(hand(t, 0.008, 0.6), [0, 0.03 * pass * Math.sin(t * 60), 0]), body: (
    <World t={t} near size={6} at={[0, 0, -2]}>
      <CottageNow t={t} lt={lt} /><CottageNow t={t + 3} lt={lt - 0.86} two />
      {lt > -0.6 && <group position={[0.30, 0, -10.1 + 8.6 * lt]} rotation={[0, 0.5 + 2.2 * lt, 0.1 * Math.sin(t * 9)]}><Folk t={t} i={3} at={[0, 0, 0]} cheer={1} open={1} bag={false} /></group>}
      <Hero t={t} b={b} pose={{ ...legs(t, 0.1), look: [kf(lt, [-0.4, 0], [0.1, 0.1], [0.8, 0.5]), 0.05], wide: 1, pup: 0.75, worry: 0.9, brow: 0.9, smile: -0.35, open: yell, blinks: false, handL: [-0.80, 0.36 + 0.18 * Math.sin(t * 15), 0.15 + 0.1 * Math.cos(t * 15)], handR: [0.80, 0.36 + 0.18 * Math.sin(t * 15 + 2), 0.15 + 0.1 * Math.cos(t * 13)], leaf: -0.5, wind: 0.6 }} />
      <AirPuffs max={30} list={Array.from({ length: 26 }).map((_, i) => { const u = (lt * 2.2 + hash(i)) % 1, z = -6.4 + 8.6 * lt; return { p: [i % 2 ? 0.0 : 2.05, 0.1 + 0.3 * u, z - 0.4 - 1.8 * hash(i * 3) - u] as V3, s: 0.10 + 0.25 * u, o: 0.35 * (1 - u), c: "#e8d6bc", r: i }; })} />
    </World>
  ) };
};
/* ==================== No friction. Nothing grips. ==================== */
const fricShot = (t: number): Shot => {
  const f = on(t, FLOP - 0.05, 0.26), a = t - FLOP, st = t * 34, slip = 0.10 * Math.sin(t * 21), b0: Omit<St, "p"> = { ry: -0.30, rx: lerp(0.16 + 0.10 * Math.sin(t * 17), 0.66, f), rz: lerp(0.14 * Math.sin(t * 11), 0, f), sq: 1 + 0.05 * Math.sin(t * 30) * (1 - f) - 0.22 * hit(a - 0.18, 0.25), k: 0.96 }, c: V3 = [0.02 + slip * (1 - f), lerp(0.80, 0.40, f) + 0.12 * Math.max(0, ring(a - 0.18, 2.6, 6)), PZ + 0.35 * f];
  return { c: curve(t, [[FRIC, 0.75, 0.42, 1.85, 0.05, 0.60, PZ, 50, 0.05], [2.3, 0.45, 0.46, 1.75, 0.02, 0.58, PZ, 50, 0], [LACE, 0.30, 0.50, 1.95, 0, 0.44, PZ, 49, -0.03]]), sh: add3(hand(t, 0.007), [0, 0.04 * ring(a - 0.18, 9, 9), 0]), body: (
    <World t={t} size={3.6}>
      <Hero t={t} b={atMid(c, b0)} pose={{ run: 1 - f, stride: st, high: 0.9, look: [0.2, lerp(-0.45, 0.25, f)], wide: 0.7, worry: 0.6, brow: 0.6, smile: lerp(-0.2, -0.6, f), open: Math.max(0.25 * (1 - f), say(t, "fric") * 0.8), leaf: 0.4 * Math.sin(t * 20), wind: 0.8 * (1 - f), ...(f > 0.4 ? { handL: [-0.74, 0.10, 0.42] as V3, handR: [0.74, 0.10, 0.42] as V3, footL: [-0.34, -0.55, -0.62] as V3, footR: [0.34, -0.55, -0.62] as V3 } : {}), blink: hit(a - 0.16, 0.2) }} />
      <Belly t={t} at={[kf(t, [FRIC, 2.0], [LACE, -1.35]), 0, lerp(-3.1, -2.5, (t - FRIC) / 1.6)]} ry={-1.75 + 0.9 * (t - FRIC)} />
      <AirPuffs max={26} list={f < 0.6 ? Array.from({ length: 22 }).map((_, i) => { const u = (t * 3.1 + i / 22) % 1; return { p: [0.02 + (hash(i) - 0.5) * 0.7, 0.05 + 0.25 * u, PZ - 0.2 - 1.0 * u] as V3, s: 0.05 + 0.16 * u, o: 0.4 * (1 - u) * (1 - f), c: "#efe2cc", r: i }; }) : Array.from({ length: 16 }).map((_, i) => { const u = clamp01((a - 0.18) / 0.5), th = i * 2.4; return { p: [0.75 * u * Math.cos(th), 0.08 + 0.1 * u, PZ + 0.35 + 0.6 * u * Math.sin(th)] as V3, s: 0.08 + 0.16 * u, o: 0.45 * (1 - u), c: "#efe2cc", r: i }; })} />
    </World>
  ) };
};
/* ==================== Laces let go. So do screws. ==================== */
const laceShot = (t: number): Shot => {
  const k = clamp01((t - 3.08) / 0.8), a = t - CHAIR, d = Math.max(0, a), drop = Math.min(1, (d / 0.26) ** 2), land = d - 0.26, x = 0.52 + 0.34 * Math.max(0, land), sl = Math.max(0, land);
  return { near: 0.03, c: curve(t, [[LACE, -0.06, 0.34, 0.55, -0.26, 0.17, -0.9, 46, 0.03], [3.85, -0.02, 0.36, 0.75, -0.10, 0.27, -0.9, 47, 0], [4.15, 0.10, 0.42, 0.95, 0.18, 0.46, -1.4, 48, -0.01], [TRUCK, 0.14, 0.44, 0.90, 0.26, 0.42, -1.6, 47, -0.02]]), sh: add3(hand(t, 0.004), [0, 0.03 * ring(land, 10, 9), 0]), body: (
    <World t={t} size={3.2} at={[0, 0, -1.4]}>
      <LaceShoe t={t} k={k} at={[-0.34, 0, -0.62]} ry={0.62} s={0.36} />
      <Chair a={a} at={[0.52, 0, -2.35]} ry={-0.25} />
      <group position={[x, lerp(0.36, -0.10, drop) + 0.10 * Math.max(0, ring(land, 2.4, 6)), -2.30]} rotation={[0, -0.25 - 0.9 * sl, 0]}><Lemon t={t} at={[0, 0, 0]} look={[-0.2, kf(t, [3.6, -0.1], [3.9, -0.7], [4.3, 0.1])]} shock={on(t, CHAIR - 0.12, 0.1)} talk={0.6 * hit(land, 0.5)} pose={{ tuck: 0.75, squash: 1 - 0.28 * hit(land, 0.22), armsUp: 0.8 * on(t, CHAIR, 0.1) * (1 - on(t, 4.5, 0.2)) }} /></group>
      <AirPuffs max={16} list={land > 0 ? Array.from({ length: 14 }).map((_, i) => { const u = clamp01(land / 0.45), th = i * 2.4; return { p: [0.55 + 0.6 * u * Math.cos(th), 0.08, -2.2 + 0.5 * u * Math.sin(th)] as V3, s: 0.07 + 0.14 * u, o: 0.45 * (1 - u), c: "#efe2cc", r: i }; }) : []} />
    </World>
  ) };
};
/* ==================== And here comes a truck ==================== */
const truckShot = (t: number): Shot => {
  const z = truckZ(t), turn = on(t, 4.95, 0.3), zoom = on(t, 5.35, 0.75), b = sit(-0.42, lerp(0.7, 2.75, turn), {}, PZ);
  return { near: 0.08, c: [lerp(0.35, 0.25, zoom), lerp(1.05, 1.35, zoom), 1.55, lerp(0.2, laneX(z), zoom), lerp(1.6, landY(laneX(z), z) + 1.0, zoom), lerp(-8, z, zoom), lerp(52, 10, zoom), 0.02], sh: hand(t, 0.006 + 0.004 * zoom), body: (
    <World t={t} size={4} folk={false} bunt={false}>
      <TruckNow t={t} />
      <Hero t={t} b={b} pose={{ ...legs(t), look: [0.2, 0.3], wide: 1, handL: [-0.6, -0.25, 0.3], handR: [0.6, -0.25, 0.3], open: 0.4, smile: -0.4, leaf: 0.5 * ring(t - 5.3, 4, 4) }} />
    </World>
  ) };
};
/* ==================== You can't run. You can't crawl. ==================== */
const runShot = (t: number): Shot => {
  const cr = on(t, CRAWL - 0.12, 0.26), st = t * 36, ph = (t - CRAWL) * 13, land = t - CRAWL - 0.1, c: V3 = [0.05 * Math.sin(t * 19) * (1 - cr), lerp(0.82, 0.40, cr) + 0.10 * Math.max(0, ring(land, 2.6, 7)), lerp(PZ, PZ + 0.25, cr)], b = atMid(c, { ry: 0.02 + 0.12 * Math.sin(ph) * cr, rx: lerp(0.20, 0.58, cr), rz: lerp(0.10 * Math.sin(t * 18), 0.10 * Math.sin(ph), cr), sq: 1 + 0.05 * Math.sin(st) * (1 - cr) - 0.15 * hit(land, 0.2), k: 0.96 });
  const arm = (o: number): V3 => { const s = Math.sin(ph + o), q = Math.cos(ph + o); return [0.62, 0.30 + 0.34 * q, 0.42 + 0.34 * s]; }, L = arm(0), R = arm(PI);
  return { c: curve(t, [[RUN, 0, 0.72, 2.15, 0, 1.00, PZ, 50, 0.02], [CRAWL - 0.1, 0, 0.74, 1.95, 0, 1.02, PZ, 50, -0.01], [CRAWL + 0.3, 0.04, 0.78, 2.05, 0, 0.66, PZ, 51, 0], [HOW, 0.05, 0.74, 1.85, 0, 0.62, PZ, 51, 0.02]]), sh: add3(hand(t, 0.008, 0.5), [0, 0.03 * ring(land, 9, 9), 0]), body: (
    <World t={t} size={3.4} folk={false}>
      <TruckNow t={t} />
      <Hero t={t} b={b} pose={{ run: 1 - cr, stride: st, high: 1, look: [0, lerp(0.05, 0.4, cr)], wide: 0.5, worry: 0.9, brow: 0.6, smile: -0.5, open: Math.max(say(t, "run") * 0.8, 0.2), wind: 0.7, leaf: 0.3 * Math.sin(t * 22), ...(cr > 0.3 ? { handL: [-L[0], L[1], L[2]] as V3, handR: R, footL: [-0.30, -0.55 + 0.14 * Math.sin(t * 30), -0.62] as V3, footR: [0.30, -0.55 - 0.14 * Math.sin(t * 30), -0.62] as V3 } : {}) }} />
      <Sweat t={t} at={[c[0], c[1] + 0.1, c[2] + 0.1]} />
      <AirPuffs max={24} list={Array.from({ length: 20 }).map((_, i) => { const u = (t * 3.3 + i / 20) % 1; return { p: [(hash(i) - 0.5) * 0.9, 0.05 + 0.2 * u, PZ - 0.1 - 0.7 * u] as V3, s: 0.05 + 0.15 * u, o: 0.35 * (1 - u), c: "#efe2cc", r: i }; })} />
    </World>
  ) };
};
/* ==================== So how do you move? ==================== */
const howShot = (t: number): Shot => {
  const back = on(t, 9.42, 0.16) * (1 - on(t, 9.86, 0.14)), b = sit(-0.02, -0.06 + 0.95 * back, { rz: 0.05 * Math.sin(t * 1.6), rx: 0.04 });
  return { c: curve(t, [[HOW, 0.10, 0.80, 1.05, -0.02, 0.56, PZ, 46, 0.03], [THROW, 0.04, 0.72, 0.62, -0.01, 0.46, PZ, 46, -0.01]]), sh: hand(t, 0.005), body: (
    <World t={t} size={2.6} folk={false}>
      <TruckNow t={t} />
      <Hero t={t} b={b} pose={{ ...legs(t), look: [0.4 * back, lerp(0.0, 0.25, back)], browL: 0.6, brow: 0.3, worry: 0.5, smile: -0.15, open: say(t, "how") * 0.9, wide: 0.25 + 0.75 * back, handL: g3(t, [[8.35, [-0.62, -0.3, 0.3]], [8.7, [-0.78, 0.10, 0.36]], [9.3, [-0.78, 0.10, 0.36]], [9.6, [-0.6, -0.2, 0.4]]]), handR: g3(t, [[8.35, [0.62, -0.3, 0.3]], [8.7, [0.78, 0.10, 0.36]], [9.3, [0.78, 0.10, 0.36]], [9.6, [0.6, -0.2, 0.4]]]), leaf: 0.3 * back }} />
      <Sweat t={t} at={[-0.02, 0.45, PZ + 0.15]} n={3} />
    </World>
  ) };
};
/* ==================== Throw something! It goes one way, you go the other ==================== */
const drift = (t: number) => -0.16 * Math.max(0, t - SHOE1) - 0.14 * Math.max(0, t - SHOE2);
const throwShot = (t: number): Shot => {
  const x = 0.30 + drift(t), T: [number, number][] = [[SHOE1, 0], [SHOE2, 1]], w = Math.max(...T.map(([a]) => kf(t, [a - 0.34, 0], [a - 0.10, 1], [a + 0.02, 0]))), fl = Math.max(...T.map(([a]) => hit(t - a, 0.35))), b = sit(x, 0.42 - 0.5 * w + 0.35 * fl, { rz: 0.12 * w - 0.20 * fl, sq: 1 - 0.05 * w });
  const hx: V3 = [x + lerp(0.52, -0.05, w) + 0.45 * fl, 0.50 + 0.50 * w + 0.16 * fl, PZ + 0.35], got = t > 10.55;
  return { c: curve(t, [[THROW, 0.10, 0.86, 2.25, 0.16, 0.60, PZ, 50, 0.01], [SHOE1, 0.10, 0.84, 2.25, 0.16, 0.60, PZ, 50, 0], [LIGHT, 0.02, 0.82, 2.15, 0.06, 0.60, PZ, 50, -0.01]]), sh: hand(t, 0.005), body: (
    <World t={t} size={3.4} folk={false}>
      <TruckNow t={t} />
      <Hero t={t} b={b} pose={{ footL: [-0.26, lerp(-0.34, -0.1, on(t, 10.35, 0.2) * (1 - on(t, 10.7, 0.15))), 0.72], footR: [0.26, -0.34, 0.72], socks: t > 10.62, look: [kf(t, [10.2, 0], [10.4, -0.2], [10.7, 0.5], [11.7, 0.6], [12.0, 0.1]), kf(t, [10.2, 0.1], [10.4, -0.6], [10.75, 0.2])], wide: 0.3, brow: 0.5, smile: kf(t, [10.3, 0.1], [10.9, 0.7]), open: say(t, "throw", "ways") * 0.85, squint: 0.3 * w, handR: g4(toB(got || t > 10.3 ? hx : [x + 0.5, 0.3, PZ + 0.5], b), 1), handL: g3(t, [[10.2, [-0.6, -0.25, 0.3]], [10.4, [-0.25, -0.40, 0.66]], [10.65, [-0.6, -0.1, 0.35]]]), leaf: 0.4 * fl }} />
      {T.map(([a, i]) => { const u = t - a; if (u > 1.6) return null; const h: V3 = i === 0 ? hx : [x - 0.2 + 0.7 * on(t, SHOE2 - 0.5, 0.1), 0.6, PZ + 0.4]; if (u < 0 && i === 1 && t < SHOE2 - 0.42) return null; if (u < 0 && t < 10.62) return null; const p: V3 = u < 0 ? (i === 0 ? h : hx) : [x + 1.0 + 5.2 * u, 0.62 + 1.4 * u - 3 * u * u, PZ + 0.35]; return <Shoe key={i} at={p} r={[0.3, 1.2, -9 * Math.max(0, u)]} />; })}
      {[0, 1, 2, 3, 4].map((i) => { const a = t - SHOE1 - 0.1 - i * 0.05; return a > 0 && a < 0.4 ? <AirPuffs key={i} max={1} list={[{ p: [x + 1.1 + i * 0.32, 0.72 + 0.05 * i, PZ + 0.35], s: 0.10 * (1 - a), o: 0.4 * (1 - a / 0.4), c: "#ffffff", r: i }]} /> : null; })}
    </World>
  ) };
};
/* ==================== Too light. Something... heavier ==================== */
const lightShot = (t: number): Shot => {
  const x = drift(t) * 0.5 + 0.12, back = on(t, 13.32, 0.14) * (1 - on(t, 13.72, 0.14)), sly = on(t, 14.02, 0.22), b = sit(x, 0.05 + 0.9 * back + 0.42 * sly, { rx: 0.02 });
  return { c: curve(t, [[LIGHT, 0.20, 0.78, 1.15, -0.05, 0.56, PZ, 47, -0.02], [13.6, 0.12, 0.74, 0.90, -0.04, 0.54, PZ, 46, 0], [LEMON, 0.10, 0.70, 0.66, 0.00, 0.46, PZ, 46, 0.02]]), sh: hand(t, 0.005 + 0.004 * back, 1), body: (
    <World t={t} size={2.6} folk={false}>
      <TruckNow t={t} />
      <Hero t={t} b={b} pose={{ footL: [-0.26, -0.34, 0.72], footR: [0.26, -0.34, 0.72], socks: true, look: [lerp(0.0, 0.85, sly), lerp(lerp(-0.45, 0.2, on(t, 13.2, 0.15)), 0.0, sly)], browR: 0.7 * sly, brow: 0.2, worry: 0.7 * (1 - sly), smile: lerp(-0.4, 0.75, sly), mx: 0.03 * sly, open: say(t, "light", "heavy") * 0.8, wide: 0.9 * back, squint: 0.45 * sly, handL: [-0.6, -0.25, 0.35], handR: [0.6, -0.25, 0.35], leaf: 0.3 * back }} />
    </World>
  ) };
};
/* ==================== No. ==================== */
const lemonShot = (t: number): Shot => {
  const f = on(t, 14.82, 0.14), c: V3 = [0.86, 0.52, PZ + 0.1];
  return { c: curve(t, [[LEMON, 0.55, 0.60, 0.40, 0.80, 0.60, PZ, 46, -0.02], [SORRY, 0.62, 0.58, 0.10, 0.82, 0.58, PZ, 44, 0.02]]), sh: hand(t, 0.005), body: (
    <World t={t} size={2.6} folk={false}>
      <TruckNow t={t} />
      <group position={[c[0], -0.10, c[2]]} rotation={[0, lerp(-0.1, -0.5, f), 0]}><Lemon t={t} at={[0, 0, 0]} look={[lerp(0, -0.8, f), 0]} shock={0.75 * f} talk={Math.max(say(t, "no"), 0)} pose={{ tuck: 0.75, tilt: 0.12 * Math.sin(t * 26) * say(t, "no") }} /></group>
      <group visible={f > 0.5}><Hero t={t} b={sit(c[0] - 1.35 + 0.42 * on(t, 14.98, 0.35), 1.2)} pose={{ socks: true, footL: [-0.26, -0.34, 0.72], footR: [0.26, -0.34, 0.72], handL: [-0.35, 0.1, 0.85], handR: [0.35, 0.1, 0.85], smile: 0.6 }} /></group>
    </World>
  ) };
};
/* ==================== Sorry! ==================== */
const flingShot = (t: number): Shot => {
  const a = t - FLING, u = Math.max(0, a), sl = u < 0.12 ? u : 0.12 + (u - 0.12) * 0.75, x = 0.05 - 5.0 * sl, wind = kf(t, [SORRY, 0.5], [FLING - 0.14, 1], [FLING + 0.02, 0]), go = on(t, FLING - 0.02, 0.08), b = sit(x, lerp(0.05, 0.35, go), { rz: 0.20 * wind + 0.16 * go, sq: 1 - 0.08 * wind + 0.06 * go }, PZ, 0.40 + 0.03 * go);
  const up: V3 = [x - 0.30 * wind, 1.16 + 0.10 * wind, PZ], L: V3 = a < 0 ? up : [x + 0.45 + 11 * sl, 1.05 + 1.2 * sl - 1.6 * sl * sl, PZ + 0.2], near = on(t, 16.0, 0.4);
  return { near: 0.1, c: curve(t, [[SORRY, 0.02, 0.92, 2.60, 0.0, 0.92, PZ, 52, 0], [FLING, 0.0, 0.88, 2.55, 0.0, 0.92, PZ, 53, 0], [16.2, -0.42, 0.80, 2.75, -0.55, 0.80, PZ, 56, 0.05], [GARDEN, -0.70, 0.80, 2.95, -0.9, 0.80, PZ, 56, 0.03]]), sh: add3(hand(t, 0.008, 1), [0.03 * near * Math.sin(t * 71), 0.05 * near * Math.sin(t * 57), 0]), body: (
    <World t={t} size={4} folk={false} loose={false}>
      <TruckNow t={t} />
      <Hero t={t} b={b} pose={{ socks: true, ...legs(t, 0.02), look: a < 0 ? [0.1, 0.55] : [0.5, 0.2], wide: 0.9, worry: 1, brow: 0.9, smile: lerp(-0.5, -0.2, go), open: Math.max(say(t, "sorry") * 0.9, 0.7 * go), blinks: false, handL: a < 0 ? g4(toB(add3(up, [-0.24, -0.12, 0.12]), b), 1) : [-0.75, 0.45, 0.25], handR: a < 0 ? g4(toB(add3(up, [0.24, -0.12, 0.12]), b), 1) : [0.85, 0.30, 0.25], leaf: -0.6 * go }} />
      <group position={L} rotation={[0, 0.1, lerp(1.45, 1.45 - 7 * u, go)]}><group position={[0, -0.82, 0]}><Lemon t={t} at={[0, 0, 0]} look={[0, 0.2]} shock={1} talk={0.9} pose={{ tuck: 0.5, armsUp: 0.8, flail: 1, phase: t * 60, pedal: 1 }} /></group></group>
      <AirPuffs max={30} list={a > 0 ? Array.from({ length: 26 }).map((_, i) => { const q = clamp01((u - 0.02 * i) / 0.4); return { p: [0.05 - 5 * 0.02 * i, 0.10 + 0.15 * q, PZ + 0.3 * (hash(i) - 0.5)] as V3, s: 0.08 + 0.2 * q, o: q > 0 ? 0.4 * (1 - q) : 0, c: "#ffffff", r: i }; }) : []} />
    </World>
  ) };
};
/* ==================== It worked! (a garden wall is a wall) ==================== */
const gardenShot = (t: number): Shot => {
  const a = t - BONK, x = a < 0 ? lerp(-2.42, -2.92, clamp01((t - GARDEN) / (BONK - GARDEN))) : -2.92 + 0.55 * a, bk = hit(a, 0.2), joy = 1 - on(t, BONK, 0.08), b = sit(x, PI / 2, { rx: -0.08 - 0.16 * bk, sq: 1 - 0.0 * bk, k: 0.96 });
  return { c: curve(t, [[GARDEN, -0.10, 0.92, PZ + 0.62, -2.6, 0.48, PZ, 49, 0.02], [BONK, -0.40, 0.82, PZ + 0.50, -2.7, 0.48, PZ, 48, 0], [STOP, -0.35, 0.84, PZ + 0.46, -2.6, 0.48, PZ, 48, -0.01]]), sh: add3(hand(t, 0.005), [0, 0.05 * ring(a, 8, 8), 0]), body: (
    <World t={t} size={3} at={[-2.4, 0, PZ]} folk={false} loose={false}>
      <Hero t={t} b={b} pose={{ socks: true, ...legs(t, 0.03), look: [0, lerp(0.05, 0.1, joy)], smile: lerp(-0.25, 1, joy), open: Math.max(say(t, "worked") * 0.8, 0.45 * joy, 0.5 * bk), wide: 0.8 * (1 - joy), brow: 0.6, worry: 0.8 * (1 - joy), up: 0, handL: g3(t, [[BONK, [-0.60, 0.82, 0.2]], [BONK + 0.15, [-0.7, -0.1, 0.4]]]), handR: g3(t, [[BONK, [0.60, 0.82, 0.2]], [BONK + 0.15, [0.7, -0.1, 0.4]]]), blink: hit(a, 0.18), leaf: 0.6 * ring(a, 5, 5) }} />
      <AirPuffs glow max={12} list={a > 0 && a < 0.5 ? Array.from({ length: 10 }).map((_, i) => { const th = i * 0.63, u = a / 0.5; return { p: [-3.1, 0.6 + (0.4 + 0.4 * u) * Math.sin(th), PZ + (0.4 + 0.5 * u) * Math.cos(th)] as V3, s: 0.09 * (1 - u), o: 1 - u, c: "#ffd84a" }; }) : []} />
    </World>
  ) };
};
/* ==================== Except now... ==================== */
const stopShot = (t: number): Shot => {
  const u = (t - STOP) / (LOOP - STOP), b = sit(lerp(-1.95, -1.25, u), 0.25 + 0.5 * u, {}), lx = lerp(1.15, -0.72, u), see = on(t, 18.95, 0.2);
  return { c: curve(t, [[STOP, -1.05, 0.92, 1.95, -1.30, 0.58, PZ, 50, 0.01], [LOOP, -0.62, 0.95, 2.75, -0.70, 0.56, PZ, 50, -0.01]]), sh: hand(t, 0.005), body: (
    <World t={t} size={3.6} folk={false}>
      <Hero t={t} b={b} pose={{ socks: true, ...legs(t, 0.03), look: [lerp(0.2, 0.75, see) - 0.5 * on(t, 19.6, 0.2), 0.0], smile: lerp(-0.2, 0.25, see) - 0.6 * on(t, 19.55, 0.2), worry: 1, brow: 0.7, wide: 0.5, mw: 0.12, open: say(t, "stop") * 0.7, handL: [-0.62, -0.2, 0.35], handR: g3(t, [[19.0, [0.62, -0.2, 0.35]], [19.25, [0.72, 0.42, 0.35]], [19.6, [0.72, 0.42, 0.35]], [19.8, [0.62, -0.1, 0.35]]]) }} />
      <group position={[lx, -0.10, PZ + 0.55]} rotation={[0, -0.95 - 0.2 * u, 0.02 * Math.sin(t * 3)]}><Lemon t={t} at={[0, 0, 0]} look={[-0.65, 0]} blinks={false} pose={{ tuck: 0.75, clasp: 1, blink: 0.42, fear: 0 }} /></group>
    </World>
  ) };
};

const CUTS: [number, (t: number) => Shot][] = [[FRIC, loopShot], [LACE, fricShot], [TRUCK, laceShot], [RUN, truckShot], [HOW, runShot], [THROW, howShot], [LIGHT, throwShot], [LEMON, lightShot], [SORRY, lemonShot], [GARDEN, flingShot], [STOP, gardenShot], [LOOP, stopShot], [1e9, loopShot]];
export const Scenes: React.FC<{ t: number }> = ({ t }) => {
  const i = CUTS.findIndex(([end]) => t < end), s = CUTS[i][1](t);
  return <><Exposure value={s.ex ?? 1} /><Rig s={s} /><React.Fragment key={i}>{s.body}</React.Fragment><Look bloom={0.5} threshold={1} ao={0} /></>;
};
void THREE; void PASS; void DUR; void v3;
