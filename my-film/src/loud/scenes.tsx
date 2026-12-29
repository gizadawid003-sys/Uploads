/* Every shot of the day the Sun turned out to be a singer. All pure functions of t. */
import React from "react";
import { Exposure } from "../core/rig";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { Look } from "../kit/look";
import { add3, hit, ring, talk } from "../kit/motion";
import { AirPuffs, Lane, laneX, landY } from "../list/outside";
import { NanL } from "../list/cast";
import { Hero, Pose, St, toB } from "../tall/pip";
import { Folk, Lemon } from "../words/cast";
import { PI, Rig, Shot, curve, g3, g4, kf, on, v3 } from "../drag/lib";
import { Blown, Duck, Flood, Front, GOLD, Jet, Muffs, Puddle, Sun, Tub, moodAt } from "./cast";
import { BATH, BIG, BURST, CROWD, DUR, FISH, FLOOD, LINE, MIME, NAN, OH, PALM, PX, PZ, RISE, SUNSET, WHALE, WHAT, loud, up, water } from "./timeline";

const say = (t: number, ...ids: string[]) => Math.max(0, ...ids.map((id) => talk(t, LINE(id))));
const HOUSE: V3 = [-2.86, 0, -1.92];
/** the lane with Pip's house on the left of it. The window is always telling you the ending */
const World: React.FC<{ t: number; size?: number; at?: V3; sun?: boolean; crowd?: number; children?: React.ReactNode }> = ({ t, size = 5, at = [0, 0, PZ], sun = true, crowd = 0, children }) => {
  const u = up(t), L = loud(t), night = 1 - smooth((u - 0.15) / 0.5), drip = clamp01((t - 7) / 6) * 0.7 + 0.3 * on(t, OH, 0.4);
  return <Lane t={t} wide flags={false} shadow={size} at={at} m={u >= 1 ? GOLD : moodAt(u)} lit={night}>
    {sun && <Sun t={t} u={u} open={kf(t, [SUNSET, 1], [SUNSET + 0.7, 0.45], [SUNSET + 1.0, 0], [RISE + 0.36, 0], [RISE + 0.5, 1])} lid={kf(t, [SUNSET + 0.6, 0], [SUNSET + 0.9, 1], [RISE + 0.25, 1], [RISE + 0.36, 0])} ring={L} look={t > RISE ? 0 : 0.6 * Math.sin(t * 0.9)} />}
    <Front t={t} at={HOUSE} k={water(t)} night={night} drip={drip} shake={on(t, OH + 0.75, 0.5) * (t < BURST ? 1 : 0)} />
    <Puddle at={[-2.28, 0.018, HOUSE[2] + 0.70]} r={0.75 * clamp01((t - 6.5) / 9)} />
    {crowd > 0 && <Town t={t} ears={crowd} />}
    {sun && <Blown t={t} k={L > 0.9 ? 1 : 0} />}
    {children}
  </Lane>;
};
/** townsfolk up the lane. They hold their ears while it is loud */
const SPOT: [number, number, number][] = [[0, -0.95, -4.6], [1, 1.05, -5.4], [3, -0.35, -7.6], [6, 0.95, -9.4], [2, -1.0, -11.5], [4, 0.3, -14], [7, 1.1, -17.5], [0, -0.8, -20]];
const Town: React.FC<{ t: number; ears: number }> = ({ t }) => <>{SPOT.map(([i, x, z], j) => { const fl = on(t, FLOOD - 0.1, 0.3) * (j < 7 ? 1 : 0), X = laneX(z) + lerp(x, Math.sign(x) * 1.72, fl), off = SUNSET + 1.15 + 0.08 * j, e = t < SUNSET ? 1 : t < RISE ? 1 - on(t, off, 0.2) : on(t, RISE + 0.36, 0.12), L = loud(t); return <group key={j} rotation={[0.05 * L * Math.sin(t * 31 + j), 0, 0.04 * L * Math.sin(t * 27 + j * 2)]} position={[X, landY(X, z) + 0.12 * fl, z]}><Folk t={t} i={i} at={[0, 0, 0]} ry={0.25 * Math.sin(j * 3)} ears={e} cheer={fl * (1 - e)} open={Math.max(0.7 * e, 0.7 * fl)} bag={false} /></group>; })}</>;
const EARS: Pose = { handL: [-0.55, 0.14, 0.12], handR: [0.55, 0.14, 0.12] };
const shake = (t: number, k: number): V3 => [0.008 * k * Math.sin(t * 61), 0.010 * k * Math.sin(t * 53 + 1), 0];
/** rings of dust running down the lane with every wave of it */
const Dust: React.FC<{ t: number; k?: number }> = ({ t, k = 1 }) => <AirPuffs max={70} list={Array.from({ length: 64 }).map((_, i) => { const row = i % 4, u = (t * 1.1 + row / 4) % 1, x = (Math.floor(i / 4) / 15 - 0.5) * 3.0, z = -11 + 13.5 * u; return { p: [laneX(z) + x, landY(0, z) + 0.07 + 0.10 * hash(i), z] as V3, s: 0.10 + 0.12 * u, o: 0.34 * k * Math.sin(PI * u), c: "#fff0cf", r: i }; })} />;

/* ==================== Now we can hear the Sun ==================== */
const hookShot = (t: number): Shot => {
  const a = t, lean = 0.16 + 0.05 * Math.sin(t * 33), b: St = { p: [-0.10 + 0.05 * t, 0, 0.0], ry: kf(t, [1.35, -0.12], [1.6, -0.12]) + 0.10 * Math.sin(t * 2), rx: lean, rz: 0.05 * Math.sin(t * 27), sq: 1 + 0.03 * Math.sin(t * 44) };
  return { c: curve(t, [[-0.3, 0.10, 0.60, 3.05, 0.04, 1.62, -1.5, 58, -0.02], [1.2, 0.12, 0.63, 2.85, 0.05, 1.58, -1.5, 57, 0.01], [2.5, 0.16, 0.68, 2.60, 0.06, 1.50, -1.5, 56, 0.03]]), sh: shake(t, 1.2), body: (
    <World t={t} size={5} at={[0, 0, -1]} crowd={1}>
      <Dust t={t} />
      <Hero t={t} b={b} pose={{ ...EARS, look: [0.05, 0.15], squint: 0.35, wide: 0.5, worry: 0.7, brow: -0.2, smile: -0.7, open: Math.max(0.55 + 0.12 * Math.sin(t * 40), say(t, "hook")), wind: 1, leaf: 0.9 + 0.3 * Math.sin(t * 36), blinks: false }} />
      <group position={[1.0, 0, -2.2]} rotation={[0.18, -0.2, 0.05 * Math.sin(t * 29)]}><Lemon t={t} at={[0, 0, 0]} ears={1} shock={0.6} talk={0.5} look={[-0.2, 0.2]} /></group>
    </World>
  ) };
  void a;
};
/* ==================== As loud as a rock concert. It never stops ==================== */
const crowdShot = (t: number): Shot => {
  const put = on(t, 4.04, 0.2), rock = kf(t, [CROWD, 1], [3.75, 1], [3.8, 0]), b: St = { p: [-0.30, 0, -0.35], ry: 0.10, rx: 0.10 * (1 - put), rz: 0.04 * Math.sin(t * 27) * (1 - put), sq: 1 - 0.10 * hit(t - 4.2, 0.2) };
  const beat = Math.abs(Math.sin(t * 9.2));
  return { c: curve(t, [[CROWD, 0.40, 0.76, 2.35, 0.18, 1.40, -2.4, 55, 0.05], [3.75, 0.05, 0.78, 2.2, 0.02, 1.36, -2.4, 54, 0.0], [4.1, -0.10, 0.80, 1.95, -0.26, 0.98, -0.6, 48, -0.01], [NAN, -0.18, 0.80, 1.75, -0.30, 0.96, -0.6, 47, 0.01]]), sh: shake(t, 1), body: (
    <World t={t} size={5} at={[0, 0, -1]} crowd={1}>
      <Dust t={t} />
      <Hero t={t} b={b} hat={put > 0.02 ? <Muffs k={put} /> : undefined} pose={{ ...(t < 4.0 ? EARS : { handL: g3(t, [[4.0, [-0.60, 0.16, 0.1]], [4.12, [-0.78, 0.7, 0.1]], [4.3, [-0.74, 0.12, 0.16]], [4.55, [-0.72, -0.35, 0.2]]]), handR: g3(t, [[4.0, [0.60, 0.16, 0.1]], [4.12, [0.78, 0.7, 0.1]], [4.3, [0.74, 0.12, 0.16]], [4.55, [0.72, -0.35, 0.2]]]) }), look: [kf(t, [CROWD, 0.3], [3.9, 0.5], [4.4, 0]), 0], lidL: 0.42 * on(t, 4.45, 0.2), lidR: 0.42 * on(t, 4.45, 0.2), worry: 0.7 * (1 - put), brow: -0.1, smile: lerp(-0.6, -0.15, put), open: Math.max(say(t, "db", "off") * 0.8, 0.2 * (1 - put)), wind: 0.8, leaf: 0.7 + 0.3 * Math.sin(t * 36), blinks: false }} />
      <group position={[0.62, 0, -1.55]} rotation={[0.30 * beat * rock, -0.25, 0]}><Folk t={t} i={5} at={[0, 0, 0]} cheer={1} open={0.9} bag={false} /></group>
      <group position={[1.2, 0, -2.6]} rotation={[0.05, -0.3, 0.05 * Math.sin(t * 29)]}><Lemon t={t} at={[0, 0, 0]} ears={1} shock={0.4} talk={0.3} look={[-0.6, 0.0]} /></group>
    </World>
  ) };
};
/* ==================== Nan, over the road ==================== */
const NX = 2.62, NZ = PZ, NY = 0.52;
const face: V3 = [NX - 0.36, NY + 0.56, NZ];
/** what her hands are doing at t, in world space */
const nanArms = (t: number): { L?: V3; R?: V3; ry?: number; lean?: number } => {
  const cupL: V3 = [NX - 0.44, NY + 0.48, NZ - 0.22], cupR: V3 = [NX - 0.44, NY + 0.48, NZ + 0.22], q = (y: number, z: number, x = -0.55): V3 => [NX + x, NY + y, NZ + z];
  if (t < WHAT || (t > SUNSET && t < BURST)) return { L: cupL, R: cupR };
  if (t < 8.98) { const a = t * 11; return { L: q(0.42, -0.20), R: q(0.70 + 0.10 * Math.sin(a), 0.30 + 0.10 * Math.cos(a)) }; } // turning a tap
  if (t < 9.72) { const a = t * 10; return { L: q(0.62 + 0.24 * Math.sin(a), -0.42 - 0.12 * Math.cos(a)), R: q(0.62 + 0.24 * Math.sin(a + PI), 0.42 + 0.12 * Math.cos(a)) }; } // swimming
  if (t < FISH) { const s = 0.05 * Math.sin(t * 26); return { L: q(0.60, -0.40 + s, -0.30), R: q(0.60, 0.40 + s, -0.30) }; } // flapping
  if (t < WHALE) { const k = on(t, 11.52, 0.2), w = 0.06 * Math.sin(t * 20); return { L: q(lerp(0.5, 0.92, k) + w, lerp(-0.15, -0.78, k), -0.25), R: q(lerp(0.5, 0.92, k) + w, lerp(0.15, 0.78, k), -0.25) }; } // THIS much water
  return { L: q(0.20, -0.42, -0.2), R: [face[0] - 0.02, face[1] + 0.04, face[2] + 0.03] }; // hopeless
};
const NanNow: React.FC<{ t: number; mouth?: number; cross?: number; shock?: number; nod?: number; blink?: number; ry?: number }> = ({ t, mouth = 0, cross = 0, shock = 0, nod = 0, blink, ry = 0 }) => { const h = nanArms(t); return <NanL t={t} at={[NX, NY, NZ]} ry={-PI / 2 + ry} handL={h.L} handR={h.R} mouth={mouth} cross={cross} shock={shock} nod={nod} blink={blink} look={[0, 0]} />; };
const yell = (t: number) => 0.55 + 0.45 * Math.abs(Math.sin(t * 8.5));
const nanShot = (t: number): Shot => {
  const b: St = { p: [PX, 0, PZ + 0.62], ry: PI / 2 + 0.1 };
  return { c: curve(t, [[NAN, -0.75, 1.22, PZ + 0.22, 2.6, 1.20, PZ + 0.02, 46, 0.02], [WHAT, -0.10, 1.18, PZ + 0.16, 2.6, 1.14, PZ + 0.02, 45, -0.01]]), sh: shake(t, 0.8), body: (
    <World t={t} size={4} at={[1.6, 0, PZ]} sun={false}>
      <Dust t={t} k={0.7} /><Hero t={t} b={b} hat={<Muffs />} />
      <NanNow t={t} mouth={yell(t)} cross={0.7} nod={0.5 * Math.sin(t * 17)} />
    </World>
  ) };
};
const mimeShot = (t: number): Shot => ({ c: curve(t, [[MIME, -0.35, 1.2, PZ - 0.35, 2.6, 1.14, PZ, 50, -0.02], [FISH, -0.15, 1.18, PZ - 0.1, 2.6, 1.14, PZ, 49, 0.02], [BIG, -0.55, 1.18, PZ + 0.1, 2.6, 1.16, PZ, 53, 0.01], [WHALE, -0.65, 1.18, PZ + 0.1, 2.6, 1.16, PZ, 53, -0.01], [PALM, 0.10, 1.2, PZ + 0.12, 2.6, 1.10, PZ, 45, 0], [SUNSET, 0.25, 1.2, PZ + 0.12, 2.6, 1.08, PZ, 44, 0.01]]), sh: shake(t, 0.7), body: (
  <World t={t} size={4} at={[1.6, 0, PZ]} sun={false}>
    <Dust t={t} k={0.6} />
    <NanNow t={t} mouth={t > PALM ? 0.1 : t > BIG ? yell(t) : 0.25 + 0.2 * Math.sin(t * 9)} cross={t > PALM ? 0.4 : t > BIG ? 0.8 : 0.1} nod={t > PALM ? 0.5 : 0.7 * Math.sin(t * 11)} ry={t > BIG && t < 11.6 ? 0.45 * Math.sin((t - BIG) * 26) : 0} blink={t > PALM ? 1 : undefined} />
  </World>
) });
/* ==================== Pip, and the window behind him ==================== */
const pipBody = (t: number, o: Partial<St> = {}): St => ({ p: [PX, 0, PZ], ry: PI / 2, ...o });
const pipShot = (t: number): Shot => {
  const what = t < MIME, fish = t >= FISH && t < BIG, whale = t >= WHALE, b = pipBody(t, { rx: what ? 0.24 * on(t, WHAT + 0.05, 0.12) : 0.06, rz: fish ? 0.16 * on(t, FISH + 0.1, 0.2) : whale ? -0.14 * on(t, WHALE + 0.05, 0.2) : 0, ry: PI / 2 - 0.06 });
  const a = t - (what ? WHAT : fish ? FISH : WHALE);
  return { c: [lerp(1.48, 1.36, a), 1.04, PZ - 0.04, -2.2, 1.12, PZ - 0.30, 51, what ? -0.03 : 0.02], sh: shake(t, 0.8), body: (
    <World t={t} size={4} at={[-1.6, 0, PZ]} sun={false}>
      <Hero t={t} b={b} hat={<Muffs />} pose={{ look: [0.05, 0.05], ...(what ? { handR: g4([0.62, 0.42, 0.42], 1), brow: -0.3, squint: 0.35, open: Math.max(0.2, say(t, "what")), smile: -0.4 } : fish ? { handR: g4([0.22, -0.12, 0.62], 1), browL: 0.8, squint: 0.15, open: say(t, "fish") * 0.8, smile: -0.1 } : { handL: [-0.95, 0.35, 0.3], handR: [0.95, 0.35, 0.3], brow: 0.8, wide: 0.5, open: say(t, "whale") * 0.8, smile: 0.4 }), leaf: 0.3 * Math.sin(t * 30) }} />
      <Dust t={t} k={0.5} />
    </World>
  ) };
};
/* ==================== But at night, it goes quiet ==================== */
const setShot = (t: number): Shot => {
  const off = on(t, SUNSET + 1.42, 0.2), b: St = { p: [-0.42, 0, -0.10], ry: lerp(2.75, 0.35, on(t, SUNSET + 1.15, 0.35)), sq: 1 - 0.05 * on(t, SUNSET + 1.6, 0.4) };
  return { c: curve(t, [[SUNSET, 0.14, 0.72, 2.8, 0.06, 1.60, -1.5, 57, 0.01], [SUNSET + 0.9, 0.08, 0.76, 2.6, 0.03, 1.50, -1.5, 55, 0], [BATH, 0.0, 0.84, 2.0, -0.20, 1.22, -1.2, 51, -0.01]]), sh: shake(t, loud(t)), body: (
    <World t={t} size={5} at={[0, 0, -1]} crowd={1}>
      <Dust t={t} k={loud(t)} />
      <Hero t={t} b={b} hat={<Muffs k={1 - 0.85 * off} />} pose={{ handL: g3(t, [[SUNSET + 1.2, [-0.78, -0.4, 0.14]], [SUNSET + 1.4, [-0.72, 0.2, 0.12]], [SUNSET + 1.62, [-0.76, 1.0, 0.12]]]), handR: g3(t, [[SUNSET + 1.2, [0.78, -0.4, 0.14]], [SUNSET + 1.4, [0.72, 0.2, 0.12]], [SUNSET + 1.62, [0.76, 1.0, 0.12]]]), blink: on(t, SUNSET + 1.55, 0.2), smile: 0.8 * off, open: say(t, "night") * 0.6, worry: 0.3, leaf: -0.2 }} />
      <Fireflies t={t} k={1 - loud(t)} />
    </World>
  ) };
};
const Fireflies: React.FC<{ t: number; k: number }> = ({ t, k }) => (k < 0.3 ? null : <AirPuffs glow max={24} list={Array.from({ length: 20 }).map((_, i) => ({ p: [(hash(i) - 0.5) * 4 + 0.3 * Math.sin(t * 0.9 + i), 0.4 + 1.7 * hash(i * 3) + 0.15 * Math.sin(t * 1.3 + i * 2), -4.5 * hash(i * 7) - 0.3] as V3, s: 0.05 + 0.04 * hash(i * 5), o: 0.9 * (k - 0.3) * (0.5 + 0.5 * Math.sin(t * 3 + i * 2)), c: "#ffe27a" }))} />);
const bathShot = (t: number): Shot => {
  const inh = kf(t, [BATH, 0], [15.62, 1], [15.7, 0]), y = say(t, "bath");
  return { c: curve(t, [[BATH, 0.10, 1.22, PZ + 0.12, 2.6, 1.16, PZ, 45, 0], [15.68, 0.0, 1.2, PZ + 0.1, 2.6, 1.16, PZ, 46, 0], [OH, 0.35, 1.18, PZ + 0.05, 2.6, 1.12, PZ, 45, 0.02]]), sh: shake(t, 0.9 * y), body: (
    <World t={t} size={4} at={[1.6, 0, PZ]} sun={false}>
      <NanNow t={t} mouth={Math.max(0.35 * inh, y)} cross={0.75} shock={0.5 * inh} nod={-0.8 * inh + 0.6 * y} />
      <Fireflies t={t} k={1} />
    </World>
  ) };
};
/* ==================== Oh. ==================== */
const ohShot = (t: number): Shot => {
  const tn = kf(t, [17.32, 0], [17.56, 1], [17.80, 1], [18.02, 0]), b = pipBody(t, { ry: PI / 2 - 2.35 * tn, rz: 0.03 * Math.sin(t * 30) * on(t, 18.0, 0.4) });
  return { c: curve(t, [[OH, 1.48, 1.04, PZ - 0.04, -2.2, 1.12, PZ - 0.32, 50, 0.0], [18.0, 1.35, 1.03, PZ - 0.08, -2.2, 1.10, PZ - 0.38, 47, 0.01], [BURST, 1.2, 1.02, PZ - 0.08, -2.2, 1.06, PZ - 0.34, 47, -0.02]]), sh: shake(t, 1.1 * on(t, 18.1, 0.6)), body: (
    <World t={t} size={4} at={[-1.6, 0, PZ]} sun={false}>
      <Hero t={t} b={b} pose={{ look: [kf(t, [OH, 0], [17.45, 0.9], [17.9, 0.2], [18.5, 0], [18.72, 0]), kf(t, [17.9, 0], [18.05, 0.35], [18.6, 0])], wide: 0.4 + 0.6 * on(t, 17.95, 0.2), worry: 0.8 * on(t, 17.6, 0.3), brow: 0.5, smile: -0.2, mw: 0.055, round: on(t, 17.95, 0.1), open: Math.max(say(t, "oh") * 0.7, 0.25 * on(t, 18.55, 0.1)), blinks: false, pup: 0.8 }} />
    </World>
  ) };
};
const burstShot = (t: number): Shot => {
  const a = t - BURST, u = Math.max(0, a), x = PX + 2.1 * Math.max(0, u - 0.05), y = 0.35 + 2.0 * u - 2.2 * u * u, b: St = { p: [x, y, PZ + 0.15], ry: PI / 2 - 0.2, rx: 0.5 + 0.8 * u, rz: 0.5 * Math.sin(u * 9) };
  return { near: 0.06, c: [1.85, 1.1, PZ - 0.05, -2.2, 1.0, PZ - 0.1, 60, 0.04], sh: add3(shake(t, 1.5), [0.05 * ring(a, 9, 7), 0, 0]), body: (
    <World t={t} size={5} at={[-1, 0, PZ]} sun={false}>
      <Jet a={a} at={[-2.6, 0.9, HOUSE[2] + 0.68]} n={110} />
      <Hero t={t} b={b} pose={{ up: 1, handL: [-0.9, 0.5 + 0.2 * Math.sin(t * 30), 0.2], handR: [0.9, 0.5 - 0.2 * Math.sin(t * 30), 0.2], wide: 1, open: 1, smile: 0.1, worry: 0.8, brow: 0.8, blinks: false, footL: [-0.4, -0.8, 0.3], footR: [0.4, -0.75, 0.4] }} />
      <Duck at={[lerp(-2.4, 1.5, u * 1.9), 1.5 + 1.2 * u - 2 * u * u, PZ - 0.42]} ry={PI / 2 + u * 9} rz={u * 6} s={1.5} />
      <AirPuffs max={50} list={Array.from({ length: 46 }).map((_, i) => { const q = clamp01((u - 0.2 * hash(i)) / 0.35), th = i * 2.4; return { p: [-2.5 + 3.2 * q, 0.7 + (0.2 + 0.7 * q) * Math.sin(th), HOUSE[2] + 0.68 + (0.2 + 0.8 * q) * Math.cos(th)] as V3, s: 0.12 + 0.35 * q, o: q > 0 ? 0.6 * (1 - q) : 0, c: "#ffffff", r: i }; })} />
    </World>
  ) };
};
/* ==================== down the lane in the bath, into tomorrow ==================== */
const floodShot = (t: number): Shot => {
  const a = t - FLOOD, z = lerp(-9.5, -0.15, 1 - (1 - clamp01(a / 1.45)) ** 1.7), sl = 1 - clamp01(a / 1.45), wv = kf(t, [RISE - 0.35, 1], [RISE + 0.1, 0]), sunny = on(t, RISE + 0.36, 0.1), X = laneX(z), Y = landY(X, z), b: St = { p: [-0.10, 0.10, 0], ry: PI / 2 * 0 + 0.0, k: 0.92, rx: 0.10 * sunny };
  const tub: V3 = [X * 0.9, Y + 0.16 + 0.05 * Math.sin(t * 9) * (0.3 + sl), z];
  return { c: curve(t, [[FLOOD, 0.35, 1.25, 2.8, 0.05, 1.3, -4, 55, 0.04], [RISE, 0.12, 0.85, 3.05, 0.04, 1.55, -1.5, 57, 0], [DUR, 0.10, 0.62, 3.05, 0.04, 1.62, -1.5, 58, -0.02]]), sh: add3(shake(t, 0.9 * sl + 1.3 * loud(t) * sunny), [0, 0, 0]), body: (
    <World t={t} size={6} at={[0, 0, -2]} crowd={1}>
      <Flood t={t} front={Math.min(1.1, z + 1.25)} back={Math.min(-6, z - 5)} h={0.34 * (0.35 + 0.65 * sl)} w={1.32} />
      <Tub t={t} at={tub} ry={0.05 * Math.sin(t * 5)} rz={0.09 * Math.sin(t * 7) * (0.3 + sl)} rx={0.04}>
        <Duck at={[-0.62, 0.56, 0.12]} ry={0.4} s={1.1} />
      </Tub>
      <Hero t={t} b={{ ...b, p: [tub[0] + 0.06, tub[1] + 0.20, tub[2]] }} pose={{ look: [0, 0.05], ...(sunny > 0.3 ? { ...EARS, open: 0.6, smile: -0.7, squint: 0.35, worry: 0.7, brow: -0.2, wind: 1, leaf: 0.9 } : { handL: [-0.8, 0.4 + 0.2 * Math.sin(t * 14) * wv, 0.25], handR: [0.8, 0.4 - 0.2 * Math.sin(t * 14) * wv, 0.25], open: lerp(0.15, 0.9, wv), smile: lerp(0.35, 0.7, wv), wide: 0.6 * wv, brow: 0.6 }), blinks: false }} />
      <NanL t={t} at={[1.58, 0.09, -3.1]} ry={-0.45} cross={0.9} mouth={0} nod={0.2} look={[-0.4, 0]} />
      <Dust t={t} k={sunny} />
    </World>
  ) };
};

const CUTS: [number, (t: number) => Shot][] = [[CROWD, hookShot], [NAN, crowdShot], [WHAT, nanShot], [MIME, pipShot], [FISH, mimeShot], [BIG, pipShot], [WHALE, mimeShot], [PALM, pipShot], [SUNSET, mimeShot], [BATH, setShot], [OH, bathShot], [BURST, ohShot], [FLOOD, burstShot], [1e9, floodShot]];
export const Scenes: React.FC<{ t: number }> = ({ t }) => {
  const i = CUTS.findIndex(([end]) => t < end), s = CUTS[i][1](t);
  return <><Exposure value={s.ex ?? 1} /><Rig s={s} /><React.Fragment key={i}>{s.body}</React.Fragment><Look bloom={0.5} threshold={1} ao={0} /></>;
};
void toB; void v3;
