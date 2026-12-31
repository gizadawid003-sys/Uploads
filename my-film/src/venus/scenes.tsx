/* Every shot of Pip's first day on Venus. All pure functions of t. */
import React from "react";
import { Exposure } from "../core/rig";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { Look } from "../kit/look";
import { add3, hit, ring, talk } from "../kit/motion";
import { AirPuffs, Light } from "../list/outside";
import { NanL } from "../list/cast";
import { Sun } from "../loud/cast";
import { Hero, Pose, St, mid } from "../tall/pip";
import { PI, Rig, Shot, curve, g3, hand, kf, on } from "../drag/lib";
import { Blob, Bowl, Castle, East, Hoover, Lolly, MESS, Shades, Sheet, Thing, VCLOUD, Venus, venusY } from "./cast";
import { BLOW, CRUSH, DUR, EAST, LAPSE, LINE, MELT, NAN, OUT, PROB, RISE, SMUG, SQ1, SQ2, SQ3, STILL, SUCK, THUMP, light, squash } from "./timeline";

const say = (t: number, ...ids: string[]) => Math.max(0, ...ids.map((id) => talk(t, LINE(id))));
const atMid = (c: V3, b: Omit<St, "p">): St => { const m = mid({ ...b, p: [0, 0, 0] }); return { ...b, p: [c[0] - m[0], c[1] - m[1], c[2] - m[2]] }; };
const CH: V3 = [0, 0, -0.35];
/** sitting in the armchair: feet out over the edge */
const seat = (o: Omit<St, "p"> = {}, y = 1.02, z = -0.22): St => atMid([0, y, z], { ry: 0, k: 0.98, ...o });
const FEET = (t: number, w = 0.06): Pose => ({ footL: [-0.24, -0.42 + w * Math.sin(t * 6), 0.74], footR: [0.24, -0.42 + w * Math.sin(t * 6 + 2), 0.74] });
const Chair: React.FC<{ sag?: number; at?: V3; r?: V3; s?: number }> = ({ sag = 0, at = CH, r = [0, 0, 0], s = 1 }) => <><Thing k="chair" at={[at[0], at[1] + 0.06 - 0.10 * sag, at[2]]} r={[r[0] + 0.05 * sag, r[1], r[2] + 0.10 * sag]} s={s} melt={0.18 * sag} />{[[-0.38, 0.28], [0.38, 0.28], [-0.38, -0.3], [0.38, -0.3]].map(([x, z], i) => <Thing key={i} k="leg" at={[at[0] + x * s, at[1] - 0.02, at[2] + z * s]} s={s} melt={sag * (i % 2 ? 1 : 0.8)} />)}</>;
/** all his stuff lying about. n = how much of it, crush / melt per thing */
const Mess: React.FC<{ t: number; flat?: (i: number) => number; melt?: (i: number) => number; skip?: number[]; from?: number }> = ({ t, flat, melt, skip = [], from }) => <>{MESS.map((m, i) => { if (skip.includes(i)) return null; const a = from === undefined ? 9 : t - from - 0.05 * i, T = 0.32, u = clamp01(a / T), y = 5 * (1 - u * u), b = 0.16 * Math.max(0, ring(a - T, 2.4, 5)); return a < 0 ? null : <Thing key={i} k={m.k} at={[m.at[0], m.at[1] + y + b, m.at[2]]} r={[m.r[0] + (1 - u) * 5, m.r[1], m.r[2] + (1 - u) * 4]} s={m.s} tint={m.tint} flat={flat ? flat(i) : 0} melt={melt ? melt(i) : 0} />; })}</>;
const Dust: React.FC<{ a: number; w?: number; n?: number; at?: V3 }> = ({ a, w = 2, n = 40, at = [0, 0, -0.2] }) => (a <= 0 || a > 0.9 ? null : <AirPuffs max={n} list={Array.from({ length: n }).map((_, i) => { const u = 1 - (1 - a / 0.9) ** 2, th = i * 2.4, r = 0.4 + w * u * (0.6 + 0.6 * hash(i)); return { p: [at[0] + r * Math.cos(th), at[1] + 0.12 + 0.7 * u * hash(i * 3), at[2] + r * Math.sin(th)] as V3, s: 0.20 + 0.45 * u, o: (Math.sin(th) > 0.3 ? 0.18 : 0.5) * (1 - a / 0.9), c: i % 2 ? "#ffcf8a" : "#e08a4a", r: i }; })} />);
const Steam: React.FC<{ t: number; at: V3; k?: number; n?: number; w?: number }> = ({ t, at, k = 1, n = 10, w = 0.35 }) => <AirPuffs max={n} list={Array.from({ length: n }).map((_, i) => { const u = (t * 0.9 + i / n) % 1; return { p: [at[0] + (hash(i) - 0.5) * 2 * w + 0.08 * Math.sin(t * 4 + i), at[1] + 0.9 * u, at[2] + (hash(i * 3) - 0.5) * w] as V3, s: 0.06 + 0.16 * u, o: 0.5 * k * Math.sin(PI * u), c: "#fff4dc", r: i }; })} />;

/* ==================== I said I'd tidy up tomorrow. (falling, in an armchair) ==================== */
const RUSH = (t: number, n: number, v: number, near = 1): React.ReactNode => <AirPuffs max={n} list={Array.from({ length: n }).map((_, i) => { const u = (t * v * (0.7 + 0.5 * hash(i)) + hash(i * 3)) % 1, th = i * 2.4, r = near * (1.5 + 3.6 * hash(i * 7)); return { p: [r * Math.cos(th), -7 + 15 * u, -1.5 + r * Math.sin(th) * (Math.sin(th) > 0 ? 0.45 : 1.6)] as V3, s: 0.7 + 1.3 * hash(i * 5), o: (Math.sin(th) > -0.1 ? (Math.abs(Math.cos(th)) * r > 1.7 ? 0.28 : 0) : 0.6) * Math.sin(PI * u), c: ["#fff2c4", "#ffdf90", "#ffc85a"][i % 3], r: i }; })} />;
/** the armchair and everything flying round it, turned about its middle */
const Tumble: React.FC<{ t: number; r: V3; at?: V3; wide?: number; pose: Pose; sheet?: number; b?: St }> = ({ t, r, at = [0, 0, 0], wide = 1, pose, sheet, b = seat({ sq: 1 + 0.03 * Math.sin(t * 21) }) }) => <group position={at}><group rotation={r}><group position={[0, -0.85, 0]}>
  <Chair /><Hero t={t} b={b} hat={<Shades t={t} up={1} />} pose={pose} />
  {sheet !== undefined && <Sheet t={t} at={[0, 2.45, -0.35]} h={sheet} to={[[-0.56, 0.95, 0.1], [0.56, 0.95, 0.1], [-0.5, 1.2, -0.75], [0.5, 1.2, -0.75]]} />}</group></group>
  {MESS.map((m, i) => { const th = i * 2.4 + t * 0.9, R = wide * (1.15 + 0.55 * hash(i * 3)), y = (hash(i * 5) - 0.42) * 3.0 + 0.25 * Math.sin(t * 5 + i); return <Thing key={i} k={m.k} at={[R * Math.cos(th) * 0.85, y, -0.4 + R * Math.sin(th) * 0.8]} r={[t * (3 + 3 * hash(i)) + i, t * 2.5 + i, t * (2 + 2 * hash(i * 7))]} s={m.s * 0.95} tint={m.tint} />; })}</group>;
const fallShot = (t: number): Shot => ({ c: curve(t, [[-0.4, -0.5, -0.5, 3.4, 0, 0.38, 0, 58, 0.16], [0.6, 0.15, -0.35, 3.05, 0, 0.36, 0, 58, 0.02], [OUT, 0.75, -0.15, 2.85, 0.02, 0.30, 0, 58, -0.12]]), sh: hand(t, 0.03, 1), body: (
  <><Light t={t * 14} m={VCLOUD} lit={0} size={4} at={[0, 0, 0]} />{RUSH(t, 60, 2.2)}
    <Tumble t={t} r={[0.12 * Math.sin(t * 5), -0.12 + 0.18 * Math.sin(t * 3.1), 0.20 * Math.sin(t * 4.2 + 0.6)]} sheet={0.16 + 0.32 * smooth(t / 1.7)} pose={{ ...FEET(t * 3, 0.12), handL: [-0.72, 0.10 + 0.04 * Math.sin(t * 31), 0.30], handR: [0.72, 0.10 + 0.04 * Math.sin(t * 29), 0.30], wind: 1, leaf: 0.8, smile: 0.6, open: Math.max(0.25, say(t, "hook") * 0.9), brow: 0.6, wide: 0.45, look: [0.05, kf(t, [1.3, 0], [1.5, 0.7])], blinks: false }} />
    <AirPuffs glow max={60} list={Array.from({ length: 56 }).map((_, i) => { const u = (t * 2.6 + hash(i)) % 1; return { p: [(hash(i * 3) - 0.5) * 4.4, -3 + 7 * u, (hash(i * 7) - 0.5) * 3] as V3, s: 0.045, o: 0.9, c: "#c8ff3a" }; })} /></>
) });
/* ==================== So I moved to Venus. (thump) ==================== */
const landShot = (t: number): Shot => {
  const u = clamp01((t - OUT) / (THUMP - OUT)), y = 17 * (1 - u ** 1.35), a = t - THUMP, dn = u >= 1, sq = 1 - 0.34 * hit(a, 0.22) + 0.10 * ring(a - 0.1, 3, 6), hop = 0.42 * Math.max(0, Math.sin(clamp01((a - 0.05) / 0.36) * PI));
  return { c: curve(t, [[OUT, 1.1, 0.35, 4.6, 0.1, 7.4, -1, 68, 0.10], [2.3, 0.75, 0.42, 4.3, 0.05, 4.6, -0.8, 66, 0.05], [THUMP, 0.35, 0.60, 3.75, 0.0, 1.10, -0.5, 54, 0.0], [SMUG, 0.15, 0.80, 3.3, 0, 0.95, -0.4, 52, -0.02]]), sh: add3(hand(t, 0.01), [0.05 * ring(a, 11, 8), 0.12 * ring(a, 9, 7), 0]), body: (
    <Venus t={t} at={[0, 0, -0.4]}>
      {!dn ? <Tumble t={t} at={[0, y + 0.85, -0.2]} r={[0.25 * Math.sin(t * 6), 0.2, 0.35 * Math.sin(t * 5)]} wide={1.2} pose={{ ...FEET(t * 3, 0.14), handL: [-0.8, 0.75, 0.2], handR: [0.8, 0.75, 0.2], wind: 1, open: 0.9, smile: 0.2, wide: 0.9, brow: 0.8, blinks: false }} />
        : <><Chair sag={0} /><Hero t={t} b={seat({ sq }, 1.02 + hop)} hat={<Shades t={t} up={1 + 0.5 * hop} />} pose={{ ...FEET(t), handL: [-0.72, 0.05 + 0.7 * hop, 0.3], handR: [0.72, 0.05 + 0.7 * hop, 0.3], look: [0, 0.2], squint: 0.5 * hit(a, 0.3), smile: 0.3, open: Math.max(0.3 * hit(a, 0.4), say(t, "moved")), wide: 0.4, leaf: 0.6 * ring(a, 5, 5) }} /><Mess t={t} from={THUMP + 0.04} /></>}
      <Dust a={a} w={2.6} n={56} />{!dn && <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.06, -0.3]} scale={0.3 + 0.9 * u}><circleGeometry args={[1, 30]} /><meshBasicMaterial color="#3a1408" transparent opacity={0.45 * u} depthWrite={false} /></mesh>}
    </Venus>
  ) };
};
/* ==================== One day here lasts a hundred and seventeen of ours. ==================== */
const smugShot = (t: number): Shot => {
  const p = on(t, 3.62, 0.16), b = seat({ rx: -0.10, rz: 0.04 * Math.sin(t * 2.2) });
  return { c: curve(t, [[SMUG, -0.95, 0.95, 2.75, 0.02, 0.92, -0.4, 52, 0.05], [4.8, 0.0, 0.92, 2.55, 0.0, 0.90, -0.4, 51, 0], [PROB, 0.85, 0.92, 2.45, 0.0, 0.92, -0.4, 50, -0.04]]), sh: hand(t, 0.008), body: (
    <Venus t={t}><Chair /><Mess t={t} />
      <Hero t={t} b={b} hat={<Shades t={t} up={1 - p} />} heldR={<Lolly m={0.12 * on(t, 5, 1.3)} />} pose={{ footL: [-0.16, -0.30 + 0.05 * Math.sin(t * 5), 0.78], footR: [0.10, -0.20 + 0.07 * Math.sin(t * 5 + 1), 0.80], handL: g3(t, [[3.4, [-0.6, 0.2, 0.4]], [3.58, [-0.42, 0.34, 0.55]], [3.85, [-0.42, 0.34, 0.55]], [4.1, [-0.62, 0.52, -0.28]]]), handR: g3(t, [[4.0, [0.70, 0.12, 0.46]], [5.0, [0.70, 0.20 + 0.03 * Math.sin(t * 7), 0.46]], [6.0, [0.45, 0.02, 0.62]], [6.2, [0.45, 0.02, 0.62]]]), smile: 0.85, mx: 0.02, open: say(t, "day") * 0.85, brow: 0.3 + 0.5 * hit(t - 4.9, 0.5), browR: 0.5 * on(t, 5.2, 0.2), look: [0, 0] }} />
      <Steam t={t} at={[0.55, 1.35, 0.1]} k={0.5 * on(t, 5, 0.5)} n={8} w={0.1} />
    </Venus>
  ) };
};
/* ==================== Slight problem. ==================== */
const probShot = (t: number): Shot => {
  const m = on(t, PROB + 0.1, 0.85), l = on(t, PROB + 0.15, 0.75), b = seat({ rx: -0.04, sq: 1 - 0.03 * m });
  return { c: curve(t, [[PROB, 0.42, 1.08, 1.95, 0.05, 0.92, -0.2, 47, -0.03], [MELT, 0.20, 1.05, 1.65, 0.03, 0.88, -0.2, 46, 0.02]]), sh: hand(t, 0.006), body: (
    <Venus t={t} size={3}><Chair sag={0.12 * m} /><Mess t={t} />
      <Hero t={t} b={b} hat={<Shades t={t} m={m} />} heldR={<Lolly m={l} />} pose={{ ...FEET(t), handL: [-0.72, 0.0, 0.35], handR: [0.54, 0.02, 0.62], look: [kf(t, [6.45, 0], [6.65, 0.75], [7.1, 0.75], [7.25, 0]), kf(t, [6.45, 0], [6.65, -0.35], [7.1, -0.3], [7.25, 0])], smile: lerp(0.5, -0.25, m), open: say(t, "prob") * 0.7, browL: 0.6 * m, worry: 0.6 * m, blinks: false, leaf: -0.4 * m }} />
      <Steam t={t} at={[0, 1.4, 0]} k={m} w={0.4} /><Steam t={t + 3} at={[0.48, 1.05, 0.35]} k={l} n={8} w={0.08} />
    </Venus>
  ) };
};
/* ==================== hot enough to melt lead (goodbye, soldier) ==================== */
const meltShot = (t: number): Shot => {
  const a = t - MELT, m = clamp01((a - 0.35) / 1.0) ** 1.3;
  return { c: curve(t, [[MELT, 1.05, 0.42, 2.45, 0.58, 0.30, 0.80, 45, 0.04], [8.9, 0.35, 0.55, 2.55, 0.56, 0.20, 0.70, 47, -0.03]]), near: 0.03, sh: hand(t, 0.004), body: (
    <Venus t={t} size={2.4} at={[0.4, 0, 0.6]}><Chair sag={0.2 + 0.3 * m} /><Mess t={t} skip={[6]} melt={(i) => (MESS[i].k === "duck" ? m : MESS[i].k === "can" ? 0.2 * m : 0)} />
      {[0, 1, 2].map((i) => { const mm = clamp01(m * 1.35 - 0.16 * i); return <React.Fragment key={i}><Thing k="soldier" at={[0.60 + (i === 1 ? 0.24 : i === 2 ? -0.24 : 0), 0.02, 0.86 - 0.14 * (i ? 1 : 0)]} r={[0.25 * mm * (i - 1), -0.1, 0.4 * mm * (1 - mm) * (i ? 1 : -1) * 2]} s={0.95} melt={mm} /><Blob at={[0.60 + (i === 1 ? 0.24 : i === 2 ? -0.24 : 0), 0.03, 0.88 - 0.14 * (i ? 1 : 0)]} r={0.21 * mm} c={1} /></React.Fragment>; })}
      <Blob at={[-1.12, 0.03, 0.2]} r={0.34 * m} c={2} />
      <Hero t={t} b={seat({ rx: 0.26, rz: -0.14 }, 1.0, -0.12)} pose={{ ...FEET(t), handL: [-0.6, -0.2, 0.5], handR: [0.55, -0.1, 0.6], look: [0.5, -0.8], worry: 0.8, brow: 0.6, wide: 0.5, smile: -0.4, open: say(t, "hot") * 0.75 }} />
      <Steam t={t} at={[0.6, 0.12, 0.85]} k={m} n={12} w={0.3} />
    </Venus>
  ) };
};
const sagShot = (t: number): Shot => {
  const s = 0.5 + 0.5 * on(t, 8.95, 0.5), dr = 0.30 * on(t, 9.0, 0.45), wob = 0.05 * ring(t - 9.42, 4, 6);
  return { c: curve(t, [[8.9, -0.55, 0.62, 2.85, 0.0, 0.82, -0.4, 52, 0.04], [CRUSH, -0.25, 0.58, 2.65, 0.0, 0.72, -0.4, 51, 0]]), sh: hand(t, 0.006), body: (
    <Venus t={t}><Chair sag={s * 1.5} /><Mess t={t} skip={[6]} melt={(i) => (MESS[i].k === "duck" ? 1 : MESS[i].k === "lamp" ? 0.45 * s : MESS[i].k === "can" ? 0.2 : 0)} /><Blob at={[-1.12, 0.03, 0.2]} r={0.34} c={2} /><Blob at={[0.62, 0.03, 0.82]} r={0.36} c={1} />
      {[[-0.4, 0], [0.42, 0.02], [0, -0.5]].map(([x, z], i) => <Blob key={i} at={[x, 0.025, z]} r={0.20 * s} c={0} />)}
      <Hero t={t} b={seat({ rz: -0.10 * s, sq: 1 - wob }, 1.02 - dr + wob, -0.15)} pose={{ ...FEET(t, 0.02), handL: [-0.78, 0.28, 0.3], handR: [0.78, 0.28, 0.3], look: [0, kf(t, [9.0, -0.5], [9.5, 0])], lidL: 0.4 * on(t, 9.45, 0.12), lidR: 0.4 * on(t, 9.45, 0.12), smile: -0.45, worry: 0.3, brow: 0.2, blinks: false }} />
      <Steam t={t} at={[0, 0.6, 0.2]} k={1} n={14} w={0.8} />
    </Venus>
  ) };
};
/* ==================== the air is trying to crush me ==================== */
const POPS: Record<number, number> = { 3: 9.95, 4: 10.08, 5: 10.18, 0: 10.32, 1: 10.75, 2: 10.9, 8: 11.3, 9: 11.4 };
const flatAt = (t: number) => (i: number) => (POPS[i] ? smooth((t - POPS[i]) / 0.06) * (1 + 0.15 * ring(t - POPS[i] - 0.06, 6, 9)) : 0);
const crushShot = (t: number): Shot => {
  const q = squash(t), k = [SQ1, SQ2, SQ3].reduce((m, a) => Math.max(m, hit(t - a, 0.3)), 0), rg = [SQ1, SQ2, SQ3].reduce((m, a) => m + ring(t - a, 10, 9), 0), z: V3 = [0, 0, 0.42];
  return { c: curve(t, [[CRUSH, 0.75, 0.80, 2.55, 0.05, 0.62, 0, 52, -0.04], [SQ1, 0.35, 0.78, 2.35, 0.0, 0.62, 0.1, 51, 0], [SQ2, 0.10, 0.75, 2.9, 0.0, 0.44, 0.2, 50, 0.02], [STILL, -0.15, 0.66, 3.25, 0.0, 0.26, 0.3, 48, 0]]), sh: add3(hand(t, 0.006), [0.03 * rg, 0.07 * rg, 0]), body: (
    <Venus t={t}><Chair sag={1.5} /><Mess t={t} skip={[6]} flat={flatAt(t)} melt={(i) => (MESS[i].k === "duck" ? 1 : MESS[i].k === "lamp" ? 0.45 : 0)} /><Blob at={[-1.12, 0.03, 0.2]} r={0.34} c={2} />
      <Hero t={t} b={{ p: z, ry: 0.12 * Math.sin(t * 3) * q, sq: q * (1 + 0.10 * rg), rz: 0.05 * Math.sin(t * 40) * k }} pose={{ handL: [-0.86, lerp(0.9, 0.5, 1 - q) + 0.05 * Math.sin(t * 38), 0.1], handR: [0.86, lerp(0.9, 0.5, 1 - q) + 0.05 * Math.sin(t * 35), 0.1], look: [kf(t, [9.9, 0], [10.0, 0.8], [10.2, 0.8], [10.36, -0.9], [10.5, 0]), 0.35], wide: 0.7 + 0.3 * k, worry: 0.9, brow: 0.7, smile: -0.7, open: Math.max(say(t, "crush") * 0.8, 0.8 * k, 0.15), squint: 0.4 * k, leaf: 0.6 * rg, blinks: false }} />
      {[SQ1, SQ2, SQ3, POPS[0], POPS[3], POPS[1]].map((a, i) => <Dust key={i} a={(t - a) * 1.6} w={0.9} n={18} at={i < 3 ? z : i === 3 ? [-1.25, 0, -0.7] : i === 4 ? [0.8, 0, 0.5] : [1.1, 0, -0.85]} />)}
      <AirPuffs max={30} list={[SQ1, SQ2, SQ3].flatMap((a) => { const u = (t - a + 0.16) / 0.16; return u < 0 || u > 1 ? [] : Array.from({ length: 10 }).map((_, i) => { const th = i * 0.63, r = 1.7 * (1 - u) + 0.55; return { p: [r * Math.cos(th), 0.55 + r * Math.sin(th) * 0.9, 0.7] as V3, s: 0.12, o: 0.5 * u, c: "#fff2cc", r: i }; }); })} />
    </Venus>
  ) };
};
/* ==================== Still better than hoovering. ==================== */
const stillShot = (t: number): Shot => ({ c: curve(t, [[STILL, 0.35, 0.52, 3.65, 0.0, 0.12, 0.4, 42, 0.03], [LAPSE, 0.08, 0.48, 3.30, 0.0, 0.11, 0.4, 42, -0.01]]), sh: hand(t, 0.004), body: (
  <Venus t={t} size={2.4} at={[0, 0, 0.3]}><Chair sag={1.5} /><Mess t={t} skip={[6]} flat={flatAt(t)} melt={(i) => (MESS[i].k === "duck" ? 1 : MESS[i].k === "lamp" ? 0.45 : 0)} />
    <Hero t={t} b={{ p: [0, 0, 0.42], sq: squash(t) * (1 + 0.03 * Math.sin(t * 5)) }} pose={{ handL: [-0.95, 0.0, 0.35], handR: [0.95, 0.0, 0.35], look: [kf(t, [12.8, 0], [12.95, 0]), 0.05], lidL: 0.3, lidR: 0.3, smile: 0.75, open: say(t, "still") * 0.8, brow: 0.2, browL: 0.5 * on(t, 14.0, 0.15), blink: hit(t - 14.12, 0.16), blinks: false }} />
    <Steam t={t} at={[0, 0.35, 0.4]} k={0.9} n={12} w={0.6} />
  </Venus>
) });
/* ==================== 114 days of doing nothing ==================== */
const JOBS = [LAPSE, 14.78, 15.14, 15.5, 15.84, 16.18, 16.5];
const lapseShot = (t: number): Shot => {
  let i = 0; while (i < JOBS.length - 1 && t >= JOBS[i + 1]) i++; const a = t - JOBS[i], pop = 0.22 * ring(a + 0.03, 3.4, 8), L = light(t), sq = squash(t) + (i ? pop : 0.3 * ring(t - LAPSE - 0.2, 3.5, 7)), z = Math.sin(t * 14);
  const B: { b: St; p: Pose }[] = [
    { b: { p: [0, 0, 0.42], sq }, p: { up: on(t, LAPSE + 0.14, 0.1), wide: 0.9, open: 0.5, smile: 0.6, blinks: false } },
    { b: { p: [-0.35, 0, 0.55], ry: 0.7, rx: 0.30, sq }, p: { look: [0.3, -0.6], handL: [-0.1, -0.35 + 0.12 * z, 0.75], handR: [0.4, -0.35 - 0.12 * z, 0.75], smile: 0.6, brow: 0.3 } },
    { b: { p: [0.1, 0.10 * Math.abs(z), 0.45], ry: 0.4 * z, rz: 0.14 * z, sq }, p: { up: 0.5 + 0.5 * z, smile: 1, open: 0.7, brow: 0.7 } },
    { b: atMid([0.05, 0.40, 0.45], { ry: 0.2, rx: -1.2, sq: 1 + 0.05 * Math.sin(t * 9) }), p: { blink: 1, open: 0.25 + 0.2 * Math.sin(t * 9), handL: [-0.75, 0.2, 0.2], handR: [0.75, 0.2, 0.2], footL: [-0.25, -0.85, 0.1], footR: [0.25, -0.85, 0.1] } },
    { b: { p: [0.05, 0, 0.5], ry: -0.3, sq }, p: { handL: [-0.35, 0.5 + 0.25 * z, 0.6], handR: [0.35, 0.5 - 0.25 * z, 0.6], look: [0, 0.8 * z], smile: 0.7, open: 0.3 } },
    { b: { p: [-0.3, 0, 0.6], ry: 0.15, sq, rz: -0.08 }, p: { handR: [0.2, 0.05, 0.75], handL: [-0.6, -0.1, 0.3], look: [0.2, -0.5], smile: 0.2, brow: 0.5 } },
    { b: seat({ sq: 1 + pop }, 0.80), p: { ...FEET(t), handL: [-0.62, 0.52, -0.28], handR: [0.62, 0.52, -0.28], smile: 0.9, brow: 0.3 } }];
  return { c: curve(t, [[LAPSE, 0.70, 0.80, 3.35, 0.0, 0.62, 0, 53, -0.05], [15.6, 0.0, 0.90, 3.4, 0.0, 0.66, 0, 53, 0.0], [EAST, -0.55, 0.92, 3.2, 0.0, 0.72, -0.1, 52, 0.03]]), sh: hand(t, 0.006), body: (
    <Venus t={t * 2} k={L}><Chair sag={0.9} /><Mess t={t} skip={[6]} />
      {MESS.map((m, j) => { const at = LAPSE + 0.2 + 0.13 * j, u = clamp01((t - at) / 0.18); return u <= 0 ? null : <Thing key={j} k={MESS[(j * 5 + 3) % 14].k} at={[-m.at[0] * 0.98 + 0.1, 0.10 + 1.6 * (1 - u) ** 2 + 0.05 * (j % 3), m.at[2] * 0.9 - 0.30]} r={[m.r[2] + 0.4, j, m.r[0] * 0.6 + 0.3]} s={m.s} tint={["#ff7a2a", "#36c9b0", "#e8265e", "#ffd21a"][j % 4]} />; })}
      <Castle at={[0.12, 0, 0.98]} k={smooth((t - JOBS[1]) / 0.3) * (1 - smooth((t - JOBS[3]) / 0.1))} />
      {i === 4 && [0, 1, 2].map((j) => { const w = (t * 2.2 + j / 3) % 1; return <Thing key={j} k="sock" at={[0.08 + 0.40 * Math.cos(w * PI * 2), 1.45 + 0.45 * Math.sin(w * PI * 2), 0.85]} r={[t * 9, 0, t * 7 + j]} s={1.2} tint={["#ff4a8a", "#2f8fff", "#36c9b0"][j]} />; })}
      {i === 5 && <Thing k="pizza" at={[0.18, 0.72, 1.08]} r={[0.3, 0.2, 0]} s={0.7} />}
      <Hero t={t} b={B[i].b} hat={i === 6 ? <Shades t={t} /> : undefined} pose={B[i].p} /><Dust a={(a + 0.02) * 2.4} w={0.7} n={14} at={[B[i].b.p[0], 0, 0.45]} />
    </Venus>
  ) };
};
/* ==================== But Venus spins backwards ==================== */
const nanX = (z: number) => 0.28 + (2.6 - z) * 0.185;
const nanZ = (t: number) => kf(t, [18.2, -11.5], [19.0, -6.4], [19.5, -3.6], [NAN, -1.75]);
const eastShot = (t: number): Shot => {
  const L = light(t), see = on(t, 19.72, 0.14), mun = (0.5 - 0.5 * Math.cos((t - EAST) * 7.2)) * (1 - see), z = nanZ(t), nx = nanX(z), w = t * 11, b = seat({ rx: -0.06, rz: 0.03 * Math.sin(t * 2) }, 0.98);
  return { c: curve(t, [[EAST, -0.50, 0.92, 2.65, -0.04, 1.02, -0.4, 51, 0.03], [18.3, 0.05, 0.86, 2.75, 0.08, 1.12, -0.4, 53, 0], [NAN, 0.12, 0.80, 2.65, 0.16, 1.10, -0.4, 55, -0.02]]), sh: hand(t, 0.006), body: (
    <Venus t={t} k={L}><Sun t={t} u={smooth((t - RISE) / 1.9)} open={0} lid={0} ring={0} look={0} R={34} at={[2, 40, -150]} />
      <Chair sag={0.3} /><Mess t={t} skip={[6]} />{Array.from({ length: 9 }).map((_, i) => { const u = (t * 1.15 + i / 9) % 1, k = 1 - 0.2 * see; return <mesh key={i} position={[lerp(-0.25, 0.03, u) + 0.06 * Math.sin(i * 5), 0.93 + 0.17 * Math.sin(PI * u) * k + 0.04 * Math.sin(i * 3), 0.42 - 0.05 * u]} scale={(0.030 + 0.010 * hash(i)) * (1 - see)}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color={i % 3 ? "#fff6dc" : "#ffe08a"} roughness={0.9} /></mesh>; })}<East at={[-0.98, 0, 0.45]} ry={0.25} />
      <group visible={t > 18.15}><NanL t={t} at={[nx, venusY(nx, z) + 0.05 * Math.abs(Math.sin(w)), z]} s={1.3} ry={-0.16} cross={0.95} look={[0, 0]} handR={[nx + 0.48, venusY(nx, z) + 1.12, z + 0.15]} handL={[nx - 0.35, venusY(nx, z) + 0.45, z + 0.30]} /><Bowl at={[nx, venusY(nx, z) + 0.88 + 0.05 * Math.abs(Math.sin(w)), z]} r={0.72} /><Hoover t={t} at={[nx + 0.48, venusY(nx, z), z + 0.52]} s={0.95} fat={0.1} /></group>
      <Hero t={t} b={b} hat={<Shades t={t} up={see} />} held={<Thing k="can" at={[0, 0.10, 0.04]} s={1.55} />} pose={{ footL: [-0.16, -0.30 + 0.05 * Math.sin(t * 5), 0.78], footR: [0.10, -0.20 + 0.07 * Math.sin(t * 5 + 1), 0.80], handL: [-0.40, -0.26, 0.56], handR: [lerp(-0.12, 0.10, mun) + 0.5 * see, lerp(-0.02, -0.04, mun) + 0.2 * see, lerp(0.66, 0.60, mun)], smile: lerp(0.8, -0.4, see), open: Math.max(say(t, "back", "sneak") * 0.8 * (1 - see), 0.1 * see), brow: 0.3 + 0.4 * see, worry: 0.9 * see, wide: 0.9 * see, look: [kf(t, [19.8, 0], [19.95, 0.95]), 0], pup: 1 - 0.3 * see, blinks: false }} />
    </Venus>
  ) };
};
/* ==================== It's tomorrow! ==================== */
const nanShot = (t: number): Shot => {
  const y = say(t, "nan"), on1 = on(t, 20.95, 0.06);
  return { c: curve(t, [[NAN, 0.35, 0.40, 2.35, 0.15, 0.92, -1.6, 50, -0.05], [SUCK, 0.15, 0.40, 1.80, 0.15, 0.94, -1.6, 50, 0.03]]), near: 0.03, sh: add3(hand(t, 0.006), [0, 0.02 * y * Math.sin(t * 50) + 0.02 * on1 * Math.sin(t * 90), 0]), body: (
    <Venus t={t} k={1} at={[0, 0, -1.6]}><Sun t={t} u={1} open={0} ring={0} R={34} at={[2, 62, -150]} />
      <NanL t={t} at={[-0.05, 0, -1.75]} s={1.6} ry={0.02} mouth={y} cross={0.9} nod={0.5 * y} look={[0, -0.1]} handR={[0.60, 1.20, -1.42]} handL={g3(t, [[20.2, [-0.45, 0.5, -1.4]], [20.4, [-0.62, 1.12, -1.05]], [21, [-0.62, 1.12, -1.05]]]).slice(0, 3) as V3} />
      <Bowl at={[-0.05, 1.08, -1.75]} r={0.88} /><Hoover t={t} at={[0.60, 0, -0.98]} on={on1} fat={0.1 + 0.08 * on1} s={1.02} /><Dust a={(t - 20.95) * 1.4} w={0.9} at={[0.6, 0, -0.5]} n={20} />
    </Venus>
  ) };
};
/* ==================== VROOM ==================== */
const NOZ: V3 = [0.50, 0.14, 0.42];
const suckShot = (t: number): Shot => {
  const a = t - SUCK, fat = clamp01(a / 1.05), pip = clamp01((a - 0.52) / 0.46), e = pip * pip, px = lerp(-0.55, NOZ[0], e), pz = lerp(-0.45, NOZ[2] - 0.12, e), bl = fat > 0.92 ? 0.12 * Math.sin(t * 60) : 0;
  return { c: curve(t, [[SUCK, 0.05, 0.70, 3.65, 0.18, 0.72, -0.1, 53, 0.05], [21.75, 0.20, 0.66, 3.5, 0.26, 0.70, -0.1, 53, -0.03], [BLOW, 0.35, 0.62, 3.3, 0.45, 0.72, 0, 53, 0.04]]), sh: hand(t, 0.02 + 0.02 * fat, 1), body: (
    <Venus t={t} k={1}><Sun t={t} u={1} open={0} ring={0} R={34} at={[2, 56, -150]} />
      <NanL t={t} at={[1.18, 0, -0.80]} s={1.35} ry={-0.45} cross={0.7} joy={0.4} handR={[1.30, 1.22, -0.05]} handL={[0.95, 1.15, -0.12]} /><Bowl at={[1.18, 0.92, -0.80]} r={0.75} />
      <Hoover t={t} at={[NOZ[0] + 0.36, 0, NOZ[2] - 0.15]} ry={-1.18} on={1} fat={fat + bl} s={1.05} />
      {MESS.map((m, i) => { const u = clamp01((a - 0.04 * i) / 0.42), q = u * u; return q >= 1 || i === 6 ? null : <Thing key={i} k={m.k} at={[lerp(m.at[0], NOZ[0] - 0.12, q), lerp(m.at[1], 0.14, q) + 0.7 * Math.sin(PI * u) * (0.4 + 0.6 * hash(i)), lerp(m.at[2], NOZ[2], q)]} r={[m.r[0] + 6 * u, m.r[1] + 5 * u, m.r[2] + 7 * u]} s={m.s * (1 - 0.85 * q)} tint={m.tint} />; })}
      {a < 0.62 && <Thing k="chair" at={[lerp(0, NOZ[0] - 0.1, clamp01((a - 0.2) / 0.4) ** 2), 0.06 + 0.5 * Math.sin(PI * clamp01((a - 0.2) / 0.4)), lerp(-0.35, NOZ[2], clamp01((a - 0.2) / 0.4) ** 2)]} r={[clamp01((a - 0.2) / 0.4) * 3, 0, clamp01((a - 0.2) / 0.4) * -3]} s={1 - 0.85 * clamp01((a - 0.2) / 0.4) ** 2} />}
      <East at={[-0.95, 0, -0.35]} ry={0.3} />
      {pip < 1 && <Hero t={t} b={{ p: [px, 0.12 * Math.sin(PI * pip), pz], ry: lerp(0.2, 0.8, e), rz: lerp(-0.30 * clamp01(a * 5), -1.3, e), sq: lerp(1, 1.9, e), k: lerp(1, 0.25, e) }} pose={{ handL: pip > 0.05 ? [-0.8, 0.7, 0.2] : [-0.62, 0.18, 0.18], handR: pip > 0.05 ? [0.5, 0.9, 0.2] : [-0.38, 0.32, 0.42], open: 0.9, smile: -0.5, wide: 1, worry: 1, brow: 0.8, wind: 1, leaf: -1.2, look: [0.7, -0.2], blinks: false, run: 0.6 * (1 - pip), stride: t * 32 }} />}
      <AirPuffs max={50} list={Array.from({ length: 46 }).map((_, i) => { const u = (t * 2.4 + hash(i)) % 1, th = 2.2 + 2.6 * hash(i * 3), r = 2.6 * (1 - u); return { p: [NOZ[0] + r * Math.cos(th), 0.14 + 0.7 * hash(i * 7) * (1 - u), NOZ[2] + 0.6 * r * Math.sin(th)] as V3, s: 0.05 + 0.12 * (1 - u), o: 0.45 * u, c: "#ffe2b0", r: i }; })} />
    </Venus>
  ) };
};
const blowShot = (t: number): Shot => {
  const a = t - BLOW, y = 0.8 + 26 * a + 8 * a * a, cy = 0.6 + 24.5 * Math.max(0, a - 0.06) + 9 * a * a, c = clamp01((a - 0.38) / 0.3);
  return { c: [0.35 - 0.5 * a, cy, 3.6 - 0.3 * a, 0.02, lerp(cy + 0.75, y + 0.2, 0.55), 0, 59, 0.10 * Math.sin(a * 5) + 0.12], sh: add3(hand(t, 0.03, 1), [0, 0.12 * ring(a, 10, 7), 0]), body: (
    <><Venus t={t} k={1}><NanL t={t} at={[1.02, 0, -0.75]} s={1.35} ry={-0.4} shock={1} /><Dust a={a * 1.3} w={2.4} n={50} at={[0.6, 0.4, 0.3]} /></Venus>
      <group position={[0, cy, 0]}>{c > 0 && <AirPuffs max={70} list={Array.from({ length: 64 }).map((_, i) => { const u = (1 - ((t * 2.0 * (0.7 + 0.5 * hash(i)) + hash(i * 3)) % 1)), th = i * 2.4, r = 1.6 + 3.4 * hash(i * 7); return { p: [r * Math.cos(th), -7 + 15 * u, -1.5 + r * Math.sin(th) * (Math.sin(th) > 0 ? 0.45 : 1.6)] as V3, s: 0.9 + 1.5 * hash(i * 5), o: 0.8 * c * Math.sin(PI * u), c: ["#fff2c4", "#ffdf90", "#ffc85a"][i % 3], r: i }; })} />}</group>
      <Tumble t={t} at={[0, y, 0]} r={[0.5 * Math.sin(a * 9), 0.3, 0.9 - 1.1 * a]} wide={0.7 + 0.5 * clamp01(a * 2)} pose={{ ...FEET(t * 3, 0.14), handL: [-0.8, 0.8, 0.2], handR: [0.8, 0.8, 0.2], wind: 1, open: 0.95, smile: 0.1, wide: 1, brow: 0.8, blinks: false }} /></>
  ) };
};

const CUTS: [number, (t: number) => Shot][] = [[OUT, fallShot], [SMUG, landShot], [PROB, smugShot], [MELT, probShot], [8.9, meltShot], [CRUSH, sagShot], [STILL, crushShot], [LAPSE, stillShot], [EAST, lapseShot], [NAN, eastShot], [SUCK, nanShot], [BLOW, suckShot], [1e9, blowShot]];
export const Scenes: React.FC<{ t: number }> = ({ t }) => {
  const i = CUTS.findIndex(([end]) => t < end), s = CUTS[i][1](t);
  return <><Exposure value={s.ex ?? 1} /><Rig s={s} /><React.Fragment key={i}>{s.body}</React.Fragment><Look bloom={0.6} threshold={0.95} ao={0} /></>;
};
void DUR;
