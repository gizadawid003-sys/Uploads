/* Every shot of the night Pip switched off the stars. All pure functions of t. */
import React from "react";
import { Exposure } from "../core/rig";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { Look } from "../kit/look";
import { add3, hit, ring, talk } from "../kit/motion";
import { AirPuffs, Light } from "../list/outside";
import { Clive } from "../list/cast";
import { Hero, Pose, St, mid, toB } from "../tall/pip";
import { Folk, Lemon, Nan } from "../words/cast";
import { PI, Rig, Shot, TAU, curve, g3, g4, hand, kf, on } from "../drag/lib";
import { Beard, Cord, DeadStar, Glow, Hill, Planet, Ray, SPACE, Sign, StarSky, Thud, Torch, hillY } from "./cast";
import { BACK, BLACK, CLIVE, CLUNK, CLUNK2, CORDX, CORDZ, DUR, FOUR, FULL, GRAB, JUMP, LAND, LAPSE, LINE, NOTH, OLD, PING, POP1, SKY, STARS, SWING, WAIT, WAY, YANK, beard, handle } from "./timeline";

const say = (t: number, ...ids: string[]) => Math.max(0, ...ids.map((id) => talk(t, LINE(id))));
const atMid = (c: V3, b: Omit<St, "p">): St => { const m = mid({ ...b, p: [0, 0, 0] }); return { ...b, p: [c[0] - m[0], c[1] - m[1], c[2] - m[2]] }; };
const M0 = 0.8166, Z = CORDZ + 0.02;
const SUNH = (t: number): V3 => [0.70 + 0.02 * Math.sin(t * 1.1), 2.35, -0.75];
const holding = (h: V3, b: St): Pose => ({ handL: g4(toB([h[0] - 0.05, h[1] - 0.03, h[2] + 0.07], b), 1), handR: g4(toB([h[0] + 0.05, h[1] - 0.15, h[2] + 0.07], b), 1) });
const Cords: React.FC<{ t: number; label?: boolean }> = ({ t, label }) => <><Cord t={t} h={handle(t)} label={label} /><Cord t={t} h={SUNH(t)} sun s={0.8} label={label} /></>;

/* ==================== I just switched off every star ==================== */
const hookShot = (t: number): Shot => {
  const h = handle(t), let_ = on(t, CLUNK + 0.40, 0.10), a = t - LAND, sw = t < CLUNK ? 0.30 * Math.sin(t * 7 + 0.5) * (1 - t / CLUNK * 0.6) : 0;
  const sq = 1 - 0.20 * hit(t - CLUNK, 0.3) + 0.10 * ring(a + 0.36, 3, 6), c: V3 = [lerp(h[0], CORDX, let_) + 0.10 * sw, lerp(h[1] - 0.92, M0 * sq, let_), Z + 0.10], b = atMid(c, { ry: -0.10 + 0.25 * Math.sin(t * 2) + 0.2 * let_, rz: sw * 0.8, sq }), kick = 1 - on(t, CLUNK - 0.05, 0.1), up = on(t, 1.25, 0.25);
  return { c: curve(t, [[-0.4, -0.95, 0.42, 2.55, -0.05, 1.55, -1, 57, 0.05], [0.4, -0.55, 0.50, 2.45, 0, 1.06, -1, 57, 0.01], [1.2, 0.05, 0.62, 2.70, 0.03, 1.22, -1, 57, -0.02], [2.3, 0.45, 0.70, 2.80, 0.05, 1.72, -1, 58, -0.01]]), sh: add3(hand(t, 0.008), [0, 0.05 * ring(t - CLUNK, 9, 9), 0]), body: (
    <Hill t={t}><Cords t={t} />
      <Hero t={t} b={b} pose={{ ...(let_ < 0.5 ? holding(h, b) : { handL: g3(t, [[1.0, [-0.8, 0.0, 0.3]], [1.35, [-0.95, 0.75, 0.2]], [1.8, [-0.95, 0.75, 0.2]], [2.15, [-0.7, -0.2, 0.3]]]), handR: g3(t, [[1.0, [0.8, 0.0, 0.3]], [1.35, [0.95, 0.75, 0.2]], [1.8, [0.95, 0.75, 0.2]], [2.15, [0.7, -0.2, 0.3]]]) }), footL: kick > 0.3 ? [-0.24 + 0.1 * Math.sin(t * 15), -1.0 + 0.10 * Math.sin(t * 17), 0.18 * Math.sin(t * 13)] : undefined, footR: kick > 0.3 ? [0.24 + 0.1 * Math.sin(t * 15 + 2), -0.95 + 0.12 * Math.sin(t * 17 + 2.4), 0.18 * Math.sin(t * 13 + 2)] : undefined, look: [kf(t, [0.9, 0], [1.9, 0], [2.1, -0.5]), kf(t, [0, 0.2], [CLUNK, 0.1], [1.7, 0.1], [2.05, 0.8])], smile: kf(t, [1.8, 0.95], [2.2, 0.1]), open: Math.max(say(t, "hook") * 0.85, 0.35 * up * (1 - on(t, 1.8, 0.2))), squint: 0.4 * hit(t - CLUNK, 0.35), brow: 0.6, wide: 0.3, leaf: 0.6 * ring(t - CLUNK, 5, 5), blinks: false }} />
      <Thud a={t - CLUNK} at={[0, 0, Z]} /><Thud a={t - 1.0} at={[0, 0, Z]} w={0.5} />
      <AirPuffs glow max={16} list={t > CLUNK && t < CLUNK + 0.4 ? Array.from({ length: 14 }).map((_, i) => { const u = (t - CLUNK) / 0.4, th = i * 0.45; return { p: [h[0] + 0.55 * u * Math.cos(th), h[1] + 0.55 * u * Math.sin(th), h[2] + 0.1] as V3, s: 0.07 * (1 - u) + 0.02, o: 1 - u, c: "#ffe27a" }; }) : []} />
    </Hill>
  ) };
};
/* ==================== Nothing happened. (yank yank yank) ==================== */
const nothShot = (t: number): Shot => {
  const h = handle(t), g = on(t, YANK - 0.26, 0.14), p = REST - h[1], c: V3 = [0.02 - 0.03 * g, lerp(M0, Math.min(M0, h[1] - 0.92), g) + 0.04 * g, Z + 0.12], b = atMid(c, { ry: 0.35 * Math.sin(t * 1.7) * (1 - g), rx: -0.42 * (1 - g) - 0.10, sq: 1 - 0.25 * p });
  const q = t * 2.2, hop = Math.abs(Math.sin(q * PI));
  return { c: curve(t, [[NOTH, 0.35, 4.6, 1.3, 0.02, 0.72, -0.10, 47, -0.05], [3.2, 0.22, 3.6, 1.65, 0.02, 0.78, -0.10, 48, 0.0], [OLD, 0.10, 2.6, 2.1, 0.0, 0.86, -0.15, 51, 0.03]]), sh: add3(hand(t, 0.006), [0, 0.05 * p, 0]), body: (
    <Hill t={t} size={3}><Cords t={t} />
      <Hero t={t} b={b} pose={{ ...(g > 0.4 ? holding(h, b) : { handL: [-0.72, -0.15, 0.35], handR: g3(t, [[2.5, [0.72, -0.15, 0.35]], [2.75, [0.45, 0.38, 0.62]], [3.05, [0.45, 0.38, 0.62]]]) }), look: [kf(t, [2.4, 0.4], [2.7, -0.4], [3.1, 0]), 0.75], open: Math.max(say(t, "noth") * 0.7, 0.4 * g), wide: 0.35, worry: 0.5, brow: 0.6, smile: lerp(-0.25, -0.7, g), squint: 0.6 * g * clamp01(p * 3), blink: hit(t - 2.42, 0.16), leaf: 0.5 * Math.sin(t * 20) * p }} />
      <group position={[0.75 - 0.42 * (t - NOTH), 0.04 + 0.16 * hop, 0.32]}><mesh scale={[0.05, 0.035, 0.03]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#8be04a" roughness={0.4} /></mesh></group>
    </Hill>
  ) };
};
const REST = 1.92;
/* ==================== up the cord, to the star ==================== */
const upShot = (t: number): Shot => {
  const a = (t - OLD) / 0.42, y = 1.6 + 26 * a * a;
  return { c: [0.35 * (1 - a), y, 1.4 - 2.2 * a, 0, y + 5, -2.4, 74 + 14 * a, 0.5 * a], sh: hand(t, 0.03, 1), body: (
    <Hill t={t} moon={false}><Cords t={t} />
      <AirPuffs max={60} list={Array.from({ length: 50 }).map((_, i) => { const yy = 6 + 26 * hash(i * 3), th = i * 2.4, r = 1.4 + 2.6 * hash(i); return { p: [r * Math.cos(th), yy, -2 + r * Math.sin(th)] as V3, s: 0.9 + 0.8 * hash(i * 7), o: 0.32, c: "#8fa6e8", r: i }; })} />
    </Hill>
  ) };
};
const Space: React.FC<{ t: number; at?: V3; children?: React.ReactNode }> = ({ t, at = [0, 0, 0], children }) => <><Light t={t} m={SPACE} lit={0} size={6} at={at} sky={false} /><StarSky t={t} space />{children}</>;
/** the road of light they run along */
const Road: React.FC<{ t: number; z?: number; from?: number; to?: number; v?: number }> = ({ t, z = 0, from = -9, to = 6, v = 5 }) => <AirPuffs glow max={150} list={Array.from({ length: 140 }).map((_, i) => { const x = from + (((hash(i) + (t * v) / (to - from)) % 1 + 1) % 1) * (to - from); return { p: [x, -0.02 + 0.05 * Math.sin(i), z + (hash(i * 3) - 0.5) * 0.9] as V3, s: 0.10 + 0.13 * hash(i * 7), o: 0.55, c: i % 3 ? "#ffd76a" : "#fff0b8" }; })} />;
const starShot = (t: number): Shot => {
  const a = t - OLD - 0.42;
  return { c: curve(t, [[4.6, 0.3, 1.9, 0.6, -0.2, 1.75, -4, 50, 0.10], [5.2, 0.9, 1.25, 3.6, 0.15, 1.15, -4, 52, 0.02], [WAY, 1.5, 1.0, 4.6, 0.75, 0.95, -4, 53, -0.03]]), sh: hand(t, 0.008), body: (
    <Space t={t} at={[0, 0, -1]}>
      <DeadStar t={t} at={[-0.35, 2.0, -5]} R={1.9} /><Glow at={[-0.35, 2.0, -5.6]} s={3.6 + 2.5 * a} o={0.5 * Math.exp(-a * 1.6)} />
      <Planet t={t} at={[3.6, 4.8, -14]} R={1.4} k={0} ring />
      {Array.from({ length: 7 }).map((_, i) => { const u = a * 0.42 + 0.98 - i * 0.17, x = lerp(-0.3, 2.9, u), z = lerp(-3.6, 1.7, u); return u < 0.02 || u > 1.25 ? null : <Ray key={i} t={t} i={i} at={[x, 0.06 + 0.25 * (1 - clamp01(u * 4)), z]} ry={0.58} s={0.62} hat={i % 3 === 1} look={[-0.1, 0]} />; })}
      <AirPuffs glow max={70} list={Array.from({ length: 64 }).map((_, i) => { const u = (hash(i) + t * 0.4) % 1; return { p: [lerp(-0.3, 3.2, u) + (hash(i * 3) - 0.5) * 0.5, 0.02, lerp(-3.6, 2.2, u)] as V3, s: 0.13, o: 0.5, c: "#ffd76a" }; })} />
    </Space>
  ) };
};
/* ==================== the last of it is still on its way ==================== */
const wayShot = (t: number): Shot => {
  const a = t - WAY, d = kf(t, [WAY, 0.6], [WAY + 0.9, -0.6], [WAY + 1.65, -5.0], [FOUR, -5.5]), sx = 5.5 - 4.6 * a, tr = 0.5 + 0.5 * Math.sin(t * 8);
  return { c: [d + 1.05, 0.95, 3.35, d - 0.05, 0.80, 0, 48, 0.03 * Math.sin(t * 2)], sh: hand(t, 0.012, 0.5), body: (
    <Space t={t} at={[d, 0, 0]}>
      <Road t={t} v={-5} from={-9} to={5} />
      {[0, 1, 2, 3].map((i) => <Ray key={i} t={t} i={i} at={[0.4 - 1.05 * i, 0, 0.1 * Math.sin(i * 2)]} ry={PI / 2 - 0.35} s={0.72} hat={i === 1} open={0.3 + 0.3 * Math.abs(Math.sin(t * 7 + i))} look={[-0.35, 0.05]} />)}
      <Ray t={t} i={5} at={[-5.35 + 0.12 * Math.sin(t * 3), 0, 0]} ry={PI / 2 - 0.55} s={0.80} open={0.35 + 0.45 * tr} look={[-0.4, 0.1]} />
      {[0, 1, 2].map((i) => { const u = (t * 1.6 + i / 3) % 1; return <mesh key={i} position={[-5.4 - 0.5 * u, 1.0 + 0.35 * u - 0.5 * u * u, 0.25]} scale={0.035 * (1 - u)}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#bfe6ff" roughness={0.1} /></mesh>; })}
      <Sign at={[sx - 4.2, 1.15, -1.7]} ry={0.12} s={0.85} />
      <Planet t={t} at={[4.5 - 1.6 * a, 3.6, -11]} R={1.7} k={1} /><Planet t={t} at={[-1.5 - 1.3 * a, 5.4, -16]} R={2.0} k={0} ring /><Planet t={t} at={[-7 - 1.7 * a, 3.2, -10]} R={0.9} k={2} />
    </Space>
  ) };
};
/* ==================== Four years later... pop. ==================== */
const sit = (x: number, z: number, ry: number, o: Omit<St, "p" | "ry"> = {}): St => atMid([x, 0.42, z], { ry, k: 0.98, ...o });
const LEGS: Pose = { footL: [-0.26, -0.36, 0.70], footR: [0.26, -0.36, 0.70] };
const fourShot = (t: number): Shot => {
  const w = on(t, POP1 + 0.12, 0.12), s = Math.sin(t * 2.6), b = sit(0.05, 0.05, lerp(0.1, 0.3, w), { rx: lerp(0.10 + 0.03 * s, -0.06, w), rz: lerp(0.10, 0, w), sq: 1 + 0.03 * s * (1 - w) }), sp = kf(t, [FOUR, 0], [FOUR + 0.85, 4]);
  return { c: curve(t, [[FOUR, 0.95, 0.72, 3.05, 0.05, 0.92, -1, 56, 0.04], [POP1, 0.42, 0.62, 2.75, 0.02, 0.98, -1, 56, 0.0], [SKY, 0.30, 0.60, 2.6, 0.02, 1.02, -1, 56, -0.02]]), sh: add3(hand(t, 0.006), [0, 0.012 * ring(t - POP1, 8, 8), 0]), body: (
    <Hill t={t} season={t < FOUR + 0.95 ? sp : 0.5}><Cords t={t} label={false} />
      <Hero t={t} b={b} hat={<Beard k={beard(t)} t={t} />} pose={{ ...LEGS, blink: 1 - w, blinks: false, handL: [-0.55, -0.32, 0.42], handR: [0.55, -0.32, 0.42], open: Math.max(0.14 * (1 + s) * (1 - w), 0.35 * w), look: [kf(t, [POP1 + 0.2, 0], [POP1 + 0.4, -0.6], [SKY - 0.12, 0]), 0.5 * w], wide: 0.9 * w, brow: 0.6 * w, smile: 0.1, leaf: 0.12 * s }} />
      <group position={[-1.05, 0, -0.75]} rotation={[0, 0.5, 0]}><Clive t={t} at={[0, 0, 0]} s={1.25} look={[0.2, 0.7 * w]} blink={1 - w} tache={1} /></group>
    </Hill>
  ) };
};
/* ==================== one by one, all of them ==================== */
type P = { i: number; x: number; z: number; ry: number };
const MOB: P[] = [{ i: 0, x: -1.55, z: -1.5, ry: 0.5 }, { i: 3, x: 1.45, z: -1.7, ry: -0.5 }, { i: 1, x: -0.75, z: -2.1, ry: 0.2 }, { i: 6, x: 0.75, z: -2.3, ry: -0.2 }, { i: 2, x: -2.1, z: -2.6, ry: 0.5 }, { i: 7, x: 2.0, z: -2.8, ry: -0.5 }];
const skyShot = (t: number): Shot => {
  const a = t - SKY, turn = on(t, 11.55, 0.22), b: St = { p: [0.02, 0, 0.0], ry: lerp(2.55, 0.05, turn) + 0.10 * Math.sin(t * 3), sq: 1 - 0.06 * hit(t - 11.75, 0.2) };
  return { c: curve(t, [[SKY, 0.25, 0.30, 2.3, 0.05, 1.75, -1, 62, -0.03], [11.0, 0.05, 0.34, 2.35, 0.0, 1.95, -1, 63, 0.01], [11.7, -0.05, 0.50, 2.05, 0.0, 1.22, -1, 57, 0.0], [BLACK, -0.08, 0.55, 1.90, 0.0, 1.08, -1, 56, 0.01]]), sh: hand(t, 0.006), body: (
    <Hill t={t}><Cords t={t} />
      <Hero t={t} b={b} hat={<Beard k={beard(t)} t={t} />} pose={{ look: [lerp(0.3 * Math.sin(t * 5), 0, turn), lerp(0.8, 0, turn)], up: 0, handL: turn < 0.5 ? [-0.75, 0.55, 0.2] : [-0.5, 0.0, 0.6], handR: turn < 0.5 ? [0.75, 0.55, 0.2] : [0.5, 0.0, 0.6], wide: 0.9, worry: 0.9, brow: 0.7, smile: -0.6, open: 0.25 + 0.1 * Math.sin(t * 12), blinks: false }} />
      {MOB.map((m, j) => { const u = clamp01((a - 0.25 - 0.16 * j) / 0.6), z = lerp(m.z - 2.4, m.z, u), yy = hillY(m.x, z); return u <= 0 ? null : <Folk key={j} t={t} i={m.i} at={[m.x, yy, z]} ry={m.ry} walk={u < 1 ? u * 2.4 : undefined} look={[0, 0.8 * (1 - turn)]} open={0.6 * (1 - turn)} bag={false} />; })}
    </Hill>
  ) };
};
/* ==================== Who did that? ==================== */
const CROWD: { p: V3; ry: number; i?: number; at: number }[] = [{ p: [-0.78, 0, 1.5], ry: 2.55, at: 12.12 }, { p: [0.82, 0, 1.4], ry: 3.7, i: 3, at: 12.28 }, { p: [-1.65, 0, 0.35], ry: 2.2, i: 0, at: 12.42 }, { p: [1.75, 0, 0.25], ry: 4.1, i: 6, at: 12.55 }, { p: [-1.7, 0, -1.1], ry: 1.2, i: 1, at: 12.66 }, { p: [1.65, 0, -1.3], ry: -1.0, i: 7, at: 12.76 }];
/** everybody's torch, all on one spot */
const Beams: React.FC<{ t: number; to: V3; droop?: number; near?: boolean }> = ({ t, to, droop = 0, near = true }) => <>{CROWD.map((c, j) => { if (!near && j < 2) return null; const f: V3 = [c.p[0] - Math.sign(c.p[0]) * 0.32, 0.85 - 0.25 * droop, c.p[2] - 0.12], T: V3 = [lerp(to[0], f[0] * 0.75, droop) + 0.03 * Math.sin(t * 5 + j), lerp(to[1], 0, droop), lerp(to[2], f[2] - 0.5 * Math.sign(c.p[2] + 0.3), droop)]; return <Torch key={j} from={f} to={T} k={t > c.at ? (t < c.at + 0.12 ? 0.5 + 0.5 * Math.sin((t - c.at) * 60) : 1) : 0} w={0.42} />; })}<pointLight position={[to[0], to[1] + 0.5, to[2] + 1.2]} color="#ffe9b8" intensity={2.3 * clamp01(CROWD.filter((c) => t > c.at).length / 6) * (1 - 0.7 * droop)} distance={3.4} decay={1.4} /></>;
const Mob: React.FC<{ t: number; look?: V3; open?: number; tip?: number; skip?: number[]; nan?: { open?: number; joy?: number; ry?: number; worry?: number } }> = ({ t, open = 0, tip = 0, skip = [], nan = {} }) => <>{CROWD.map((c, j) => { if (skip.includes(j)) return null; const y = hillY(c.p[0], c.p[2]), k = clamp01(tip * 1.6 - 0.10 * j), fall = k * k * 1.45; return <group key={j} position={[c.p[0], y, c.p[2]]} rotation={[0, c.ry, 0]}><group rotation={[-fall, 0, 0]}>{c.i === undefined ? <Nan t={t} at={[0, 0, 0]} s={0.92} ry={nan.ry ?? 0} open={nan.open ?? 0} joy={nan.joy ?? 0} worry={nan.worry ?? 0.5} /> : <Folk t={t} i={c.i} at={[0, 0, 0]} open={open} bag={false} />}</group></group>; })}</>;
const whoShot = (t: number): Shot => {
  const lit = on(t, 12.66, 0.1), b: St = { p: [0, 0, Z + 0.12], ry: 0.05, sq: 1 - 0.10 * hit(t - 12.7, 0.3) }, h = handle(t);
  return { c: curve(t, [[BLACK, 0.15, 1.75, 5.0, 0.0, 0.80, -0.3, 50, 0.02], [12.9, 0.06, 1.62, 4.6, 0.0, 0.78, -0.3, 49, 0], [CLIVE, 0.0, 1.5, 4.2, 0.0, 0.80, -0.3, 48, -0.01]]), sh: hand(t, 0.006), body: (
    <Hill t={t}><Cords t={t} /><Beams t={t} to={[0, 0.85, Z]} /><Mob t={t} open={0.1} nan={{ open: say(t, "who"), ry: 1.0 }} />
      <Hero t={t} b={b} hat={<Beard k={1} t={t} />} pose={{ ...holding(h, b), look: [lit ? kf(t, [12.75, 0], [12.95, -0.9], [13.2, 0.9], [13.42, 0]) : 0, lerp(0.5, 0.05, lit)], wide: lit, worry: 0.8, brow: 0.6, smile: -0.4, pup: 1 - 0.35 * lit, open: 0.12, blinks: false }} />
    </Hill>
  ) };
};
/* ==================== It was the penguin. ==================== */
const cliveShot = (t: number): Shot => {
  const s = on(t, SWING, 0.28), b: St = { p: [-0.15, 0, Z + 0.15], ry: 0.10 + 0.55 * s, rz: -0.05 * s }, cp: V3 = [0.86, 0, 0.0], to: V3 = [lerp(-0.1, cp[0], s), lerp(0.85, 0.5, s), lerp(Z, cp[2], s)];
  return { c: curve(t, [[CLIVE, 0.05, 0.95, 1.75, -0.10, 0.86, -0.3, 48, -0.02], [SWING, 0.20, 0.92, 1.80, -0.02, 0.84, -0.3, 48, 0], [SWING + 0.4, 0.45, 0.80, 2.45, 0.40, 0.62, -0.1, 50, 0.02], [14.7, 0.55, 0.74, 2.2, 0.50, 0.58, -0.1, 49, 0.01], [BACK, 0.80, 0.62, 1.55, 0.82, 0.50, -0.1, 45, 0.0]]), sh: hand(t, 0.005), body: (
    <Hill t={t}><Cords t={t} /><Beams t={t} to={to} near={false} /><Mob t={t} skip={[0, 1, 3]} />
      <Hero t={t} b={b} hat={<Beard k={1} t={t} />} pose={{ look: [lerp(0, 0.8, s), 0.05], handR: g3(t, [[13.55, [0.5, -0.1, 0.6]], [13.78, [0.98, 0.10, 0.52]]]), handL: [-0.42, -0.25, -0.45], open: say(t, "clive") * 0.8, smile: 0.35, brow: 0.7, browL: 0.4, worry: 0.3, blinks: false }} />
      <Clive t={t} at={cp} ry={-0.05} s={1.35} tache={1} look={[kf(t, [14.45, 0], [14.6, -0.7], [14.85, -0.7], [15.0, 0]), kf(t, [14.3, 0], [14.9, 0])]} brow={0.5 * s} blink={hit(t - 14.32, 0.2)} wide={0.4 * s} />
    </Hill>
  ) };
};
/* ==================== Fine. Back on. ==================== */
const backShot = (t: number): Shot => {
  const h = handle(t), g = on(t, 15.42, 0.16), let_ = on(t, CLUNK2 + 0.40, 0.12), k = g * (1 - let_), c: V3 = [0, lerp(M0, h[1] - 0.92, k), Z + 0.12], b = atMid(c, { ry: 0.05, rx: -0.16 * on(t, 16.4, 0.2), sq: 1 - 0.18 * hit(t - CLUNK2, 0.3) }), lk = on(t, CLUNK2 + 0.25, 0.25);
  return { c: curve(t, [[BACK, -0.45, 0.62, 2.55, 0.0, 1.10, -0.6, 54, 0.03], [CLUNK2, -0.15, 0.55, 2.45, 0.0, 1.12, -0.6, 55, 0], [16.4, 0.05, 0.42, 2.60, 0.02, 1.55, -1, 60, -0.01], [WAIT, 0.10, 0.40, 2.65, 0.02, 1.66, -1, 61, 0]]), sh: add3(hand(t, 0.006), [0, 0.05 * ring(t - CLUNK2, 9, 9), 0]), body: (
    <Hill t={t}><Cords t={t} /><Beams t={t} to={[0, lerp(0.85, 3.4, lk), Z - 0.8 * lk]} near={false} /><Mob t={t} skip={[0, 1]} open={0.4 * lk} />
      <Hero t={t} b={b} hat={<Beard k={1} t={t} />} pose={{ ...(k > 0.4 ? holding(h, b) : { handL: [-0.75, -0.1, 0.3], handR: [0.75, -0.1, 0.3] }), look: [0, lerp(0.0, 0.85, lk)], lidL: 0.35 * (1 - lk), lidR: 0.35 * (1 - lk), wide: 0.4 * lk, smile: lerp(-0.35, 0.3, lk), open: say(t, "back") * 0.7, brow: 0.5 * lk, blink: hit(t - 16.72, 0.16), blinks: false }} />
      <Thud a={t - CLUNK2} at={[0, 0, Z]} />
    </Hill>
  ) };
};
/* ==================== Give it four years. ==================== */
const waitShot = (t: number): Shot => {
  const fall = clamp01((t - 17.82) / 0.5), b: St = { p: [0, 0, Z + 0.12], ry: 0.06 };
  return { c: curve(t, [[WAIT, 0.15, 1.0, 1.75, 0.0, 0.88, -0.3, 48, 0.02], [17.7, 0.10, 1.15, 2.6, 0.0, 0.84, -0.3, 51, 0], [LAPSE, 0.05, 1.9, 4.6, 0.0, 0.70, -0.3, 53, -0.02]]), sh: add3(hand(t, 0.005), [0, 0.03 * ring(t - 18.02, 8, 8), 0]), body: (
    <Hill t={t}><Cords t={t} /><Beams t={t} to={[0, 0.85, Z]} droop={fall} near={t > 17.75} /><Mob t={t} tip={fall} skip={t < 17.7 ? [0, 1] : []} />
      <Hero t={t} b={b} hat={<Beard k={1} t={t} />} pose={{ look: [kf(t, [17.0, 0], [17.7, 0], [17.95, 0.6]), 0.0], handL: g3(t, [[17.0, [-0.75, -0.1, 0.3]], [17.2, [-0.86, 0.32, 0.4]], [17.9, [-0.86, 0.32, 0.4]]]), handR: g3(t, [[17.0, [0.75, -0.1, 0.3]], [17.2, [0.86, 0.32, 0.4]], [17.9, [0.86, 0.32, 0.4]]]), open: say(t, "wait") * 0.7, smile: 0.25, brow: 0.8, worry: 0.5, mw: 0.13 }} />
      <Clive t={t} at={[0.95, 0, -0.35]} ry={-0.3} s={1.2} tache={1} look={[-0.6, 0.1]} />
    </Hill>
  ) };
};
/* ==================== four more years. Then ping ==================== */
const lapseShot = (t: number): Shot => {
  const se = kf(t, [LAPSE, 0], [PING - 0.1, 4]), w = on(t, PING + 0.08, 0.12), sn = Math.max(0, 1 - Math.min(se % 1, 1 - (se % 1)) * 5), b = sit(-0.05, 0.0, 0.0, { rx: -0.05 - 0.10 * w, rz: 0.04 * Math.sin(t * 9) * (1 - w) }), nod = 0.05 * Math.sin(t * 11);
  return { c: curve(t, [[LAPSE, -0.75, 0.62, 2.75, 0.0, 0.95, -0.8, 55, 0.05], [PING, 0.10, 0.52, 2.45, 0.0, 1.18, -0.8, 58, 0.0], [20.1, 0.30, 0.42, 2.50, 0.0, 1.62, -0.8, 61, -0.02], [FULL, 0.25, 0.38, 2.65, 0.0, 1.95, -0.8, 63, 0.0]]), sh: hand(t, 0.006), body: (
    <Hill t={t} season={t < PING - 0.08 ? se : 0.5}><Cords t={t} label={false} />
      <Hero t={t} b={b} hat={<><Beard k={1} t={t} />{sn > 0.05 && [-0.2, 0, 0.2].map((x) => <mesh key={x} position={[x, 0.42 - 0.3 * x * x, 0.05]} scale={[0.17, 0.08 * sn, 0.17]}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#ffffff" /></mesh>)}</>} pose={{ ...LEGS, handL: [-0.55, -0.32, 0.42], handR: [0.55, -0.32, 0.42], look: [0, lerp(0.25, 0.8, w)], lidL: 0.55 * (1 - w), lidR: 0.55 * (1 - w), wide: 0.9 * w, brow: 0.7 * w, smile: lerp(-0.2, 0.7, w), open: 0.5 * w, blinks: false }} />
      <Clive t={t} at={[0.72, 0, 0.05]} ry={-0.2} s={1.15} tache={1} look={[-0.2, 0.7 * w]} blink={0.5 * (1 - w)} />
      <group position={[-0.95, -0.12, -0.25]} rotation={[0, 0.25, nod]}><Lemon t={t} at={[0, 0, 0]} look={[0.2, 0.7 * w]} shock={0.5 * w} pose={{ tuck: 0.6 }} /></group>
      {MOB.slice(0, 4).map((m, j) => <group key={j} rotation={[0, 0, 0.03 * Math.sin(t * 10 + j)]}><Folk t={t} i={m.i} at={[m.x * 1.05, hillY(m.x, m.z) - 0.05, m.z]} ry={m.ry * 0.5} look={[0, 0.8 * w]} open={0.6 * w} bag={false} /></group>)}
    </Hill>
  ) };
};
/* ==================== It worked! ...oh ==================== */
const workedShot = (t: number): Shot => {
  const h = handle(t), a = t - JUMP, up = on(t, JUMP - 0.12, 0.2), g = on(t, GRAB - 0.08, 0.08), hop = 0.30 * Math.abs(Math.sin((t - FULL) * 7.5)), f = clamp01((t - 21.32) / (GRAB - 21.32)), c: V3 = g > 0.5 ? [h[0], h[1] - 0.92, Z + 0.10] : [lerp(0, h[0], f), M0 + hop * (1 - f) + 0.42 * f, Z + 0.10], q = t - GRAB;
  const b = atMid(c, { ry: lerp(0.15 * Math.sin(t * 9), 0, g), rz: g > 0.5 ? 0.22 * Math.sin(q * 5) * (1 - 0.3 * on(t, 22.3, 0.3)) : 0.10 * Math.sin(t * 15) }), fl = Math.max(0, a + 0.02);
  return { c: curve(t, [[FULL, 0.30, 0.45, 3.0, 0.0, 1.75, -1, 60, 0.02], [JUMP + 0.3, -0.30, 0.42, 2.85, 0.0, 1.62, -1, 59, 0.0], [DUR + 0.02, -0.85, 0.42, 2.62, -0.05, 1.56, -1, 57, 0.04]]), sh: hand(t, 0.008), body: (
    <Hill t={t}><Cords t={t} />
      <Hero t={t} b={b} hat={t < JUMP ? <Beard k={1} t={t} /> : undefined} pose={{ ...(g > 0.5 ? holding(h, b) : { up, handL: [-0.66, 0.86 + 0.1 * Math.sin(t * 20), 0.12], handR: [0.66, 0.86 + 0.1 * Math.sin(t * 20 + 2), 0.12] }), ...(f > 0.2 || g > 0.5 ? { footL: [-0.24 + 0.1 * Math.sin(t * 15), -1.0, 0.18 * Math.sin(t * 13)] as V3, footR: [0.24, -0.95, 0.18 * Math.sin(t * 13 + 2)] as V3 } : {}), smile: 1, open: Math.max(0.6, say(t, "worked")), brow: 0.7, look: [0, kf(t, [22.0, 0.3], [22.3, 0.2])], wide: 0.3, blinks: false }} />
      {t >= JUMP && <group position={[0.1 + 1.3 * fl, 1.0 + 2.4 * fl - 3.4 * fl * fl, 0.25 + 0.5 * fl]} rotation={[fl * 5, 0, -fl * 7]} scale={0.833}><Beard k={1} at={[0, 0.3, 0]} /></group>}
      <Clive t={t} at={[0.98, 0.10 * Math.abs(Math.sin(t * 8)), -0.55]} ry={-0.2} s={1.2} tache={1} look={[-0.3, 0.6]} brow={0.7} open={0.6} />
      <group position={[-1.05, 0.12 * Math.abs(Math.sin(t * 7 + 1)), -0.7]}><Lemon t={t} at={[0, 0, 0]} look={[0.2, 0.7]} talk={0.6} pose={{ armsUp: 1 }} /></group>
      {MOB.map((m, j) => <Folk key={j} t={t} i={m.i} at={[m.x * 1.1, hillY(m.x, m.z), m.z - 0.3]} ry={m.ry * 0.5} look={[0, 0.7]} cheer={1} open={0.9} bag={false} />)}
      <AirPuffs glow max={50} list={Array.from({ length: 44 }).map((_, i) => { const u = (t * 0.9 + hash(i)) % 1; return { p: [(hash(i * 3) - 0.5) * 4.5, 3.6 - 3.4 * u, -0.2 - 2.4 * hash(i * 7)] as V3, s: 0.035 + 0.05 * hash(i * 5), o: 0.9 * Math.sin(PI * u), c: ["#fff0b8", "#ffb7d5", "#a8d8ff"][i % 3] }; })} />
    </Hill>
  ) };
};

const CUTS: [number, (t: number) => Shot][] = [[NOTH, hookShot], [OLD, nothShot], [OLD + 0.42, upShot], [WAY, starShot], [FOUR, wayShot], [SKY, fourShot], [BLACK, skyShot], [CLIVE, whoShot], [BACK, cliveShot], [WAIT, backShot], [LAPSE, waitShot], [FULL, lapseShot], [1e9, workedShot]];
export const Scenes: React.FC<{ t: number }> = ({ t }) => {
  const i = CUTS.findIndex(([end]) => t < end), s = CUTS[i][1](t);
  return <><Exposure value={s.ex ?? 1} /><Rig s={s} /><React.Fragment key={i}>{s.body}</React.Fragment><Look bloom={0.7} threshold={0.92} ao={0} /></>;
};
void smooth; void TAU; void STARS;
