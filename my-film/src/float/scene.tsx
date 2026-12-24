import { CameraRig, Cam, Exposure } from "../core/rig";
import type { PipPose } from "../hop/Pip";
import { V3, bump, cam as kcam, clamp01, easeIn, easeOut, hash, lerp, lerpV, smooth, win } from "../kit";
import { S } from "../kit/actor";
import { Chunks, Glow } from "../kit/fx";
import { Look, LookProps } from "../kit/look";
import { add3, dart, glide, handheld, hit, ring, spring01, talk } from "../kit/motion";
import { BALL, BOX, CYL, std } from "../kit/room";
import { lineAt } from "../kit/v2";
import { Bag, Bod, Bowler, Crowd, Dog, Folk, Fruit, Granny, HATS, K, LINK, Moustache, Pack, PostCap, Propeller, Toque, hold, into, out } from "./people";
import { C1, C2, C3, CATCH, DIVE, DOWN, DUR, FINAL, G1, G2, G3, GOT, HAUL, HOME, LEAVE, LETGO, NOBODY, NOPE, OPEN, POLE, POPS, RISE, S1, S2, S3, SLIP, TIGHT, TOWN, VO } from "./timeline";
import { BRASS, Can, CloudSea, Clouds, Cord, GREEN, GUT, KNOT, Motes, POT, Pf, Pigeon, SHUT, SILL, STONE, SUNOF, Sash, TILE, TOP, TRIM, TRUNK, TownSet, WATER, Wall, World, heap, layer } from "./world";

const L = (id: string) => lineAt(VO, id);
const near = (c: Cam, n = 0.08, far = 30000): Cam => ({ ...c, near: n, far });
const M = S * K; // body units -> metres
const LK = LINK * M; // metres from one person to the next
type Shot = { c: Cam; shake?: V3; body: React.ReactNode; look?: LookProps; expo?: number };
type P = Partial<PipPose>;
const rot2 = (v: V3, a: number): V3 => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
const under = (u: Bod, a: number, o: Partial<Bod> = {}, len = LINK): Bod => ({ c: add3(u.c, rot2([0, -len * S * (((u.k ?? K) + (o.k ?? K)) / 2), 0], a)), rz: a, ...o });
const BakerHat = <><Toque /><Moustache /></>;
const PostHat = <><PostCap /><Bag /></>;

/* people standing in the square, looking up at him */
const LOOKERS: { p: V3; ry: number; i: number; way: "stand" | "point" }[] = Array.from({ length: 46 }).map((_, i) => {
  const a = -Math.PI / 2 + (hash(i * 3) - 0.5) * 3.6, r = 3.4 + 12 * Math.sqrt(hash(i * 5 + 1));
  const x = Math.cos(a) * r, z = Math.sin(a) * r;
  return { p: [x, 0.98 * M + 0.03, z], ry: Math.atan2(-x, -z) + (hash(i) - 0.5) * 0.5, i: i + 900, way: hash(i * 7) > 0.68 ? "point" : "stand" };
});
const Lookers: React.FC<{ t: number; up?: number; jump?: number; max?: number }> = ({ t, up = 0.42, jump = 0, max = 46 }) => (
  <>{(["stand", "point"] as const).map((w) => <Crowd key={w} way={jump ? (w === "stand" ? "cheer" : "point") : w} max={60} list={LOOKERS.slice(0, max).filter((q) => q.way === w).map((q): Folk => ({ i: q.i, b: { c: [q.p[0], q.p[1] + jump * 0.28 * Math.max(0, Math.sin(t * 9 + q.i * 1.7)), q.p[2]], ry: q.ry + 0.06 * Math.sin(t * 1.3 + q.i), rx: -up, rz: 0.03 * Math.sin(t * 2 + q.i) } }))} />)}</>
);

/* ================= A. the last finger ================= */
const Fingers: React.FC<{ t: number; off: number[] }> = ({ t, off }) => (
  <>{[0, 1, 2, 3].map((i) => {
    const a = t - off[i], k = a > 0 ? spring01(a, 5, 0.35) : 0, pre = 0.12 * Math.sin(t * 40 + i) * bump(t, off[i] - 0.3, off[i], 0.2, 0.02);
    return <group key={i} position={[-0.06 + i * 0.04, 0.06, 0.035]} rotation={[lerp(0.32, -1.5 - 0.25 * i, k) + pre, 0, (i - 1.5) * lerp(-0.05, -0.28, k)]}><mesh material={HATS.WHITE} position={[0, 0.075, 0]} castShadow><capsuleGeometry args={[0.024, 0.1, 6, 12]} /></mesh></group>;
  })}</>
);
const hook = (t: number): Shot => {
  const n = POPS.reduce((a, p, i) => a + (t > p ? spring01(t - p, 4, 0.4) * [0.07, 0.035, 0.035, 0.04, 0.06][i] : 0), 0);
  const go = Math.max(0, t - SLIP), fly = 0.5 * 15 * go * go;
  const sway = 0.11 * Math.sin(t * 5.2 + 0.6) + 0.1 * ring(t - POPS[0], 3, 3);
  const b: Bod = { c: [0.07 + 0.3 * Math.sin(sway) + 0.03, TOP + 0.15 + 0.86 * M + n * 0.8 + fly, 0.1], rz: Math.PI + sway - 0.5 * go, ry: 0.12 * Math.sin(t * 3.1), rx: 0.1, k: K * 1.04 };
  const gripL = into([0.05, TOP + 0.125 + 0.03 * Math.min(1, n * 6), 0.07], b);
  const off = smooth(win(t, POPS[0], POPS[0] + 0.1));
  const gr = into([-0.07, TOP + 0.13, 0.06], b);
  const fl: V3 = [0.62 + 0.14 * Math.sin(t * 17), 0.62 + 0.2 * Math.sin(t * 21 + 1), 0.42];
  const free = smooth(win(go, 0, 0.1));
  const toCam = smooth(win(t, POPS[2], POPS[2] + 0.12)) * (1 - smooth(win(t, POPS[4] - 0.1, POPS[4])));
  const pose: P = {
    fear: 1, mouth: clamp01(0.72 + 0.35 * hit(t - POPS[0], 0.5) + 0.35 * Math.abs(Math.sin(t * 11)) * 0.6 + 0.6 * free), lookX: lerp(-0.25, 0.1, toCam), lookY: lerp(0.95, -0.05, toCam), flutter: 1, phase: t * 60, pedal: 1, tuck: 0.25,
    squash: 1 + 0.05 * Math.sin(t * 23) * 0.4 + 0.3 * n + 0.1 * free,
    handL: free > 0.5 ? [-0.28, 0.98, 0.25, 1] : [gripL[0], gripL[1], gripL[2], 1], handR: [lerp(gr[0], fl[0], off), lerp(gr[1], fl[1], off), lerp(gr[2], fl[2], off), 1],
  };
  const k = win(t, 0, SLIP), up = 0.9 * fly;
  const c = kcam(lerpV([0.6, 6.5, 2.95], [0.28, 6.4, 2.5], k), [0.1, lerp(5.04, 4.97, k) + up, 0], 45);
  return {
    c: near(c), shake: add3(handheld(t, 0.02, 0.35), [0, POPS.reduce((a, p) => a + 0.022 * ring(t - p, 8, 9), 0), 0]),
    look: { focus: [0.1, 5.35 + fly, 0.35], range: 2.6, blur: 2.4, bloom: 0.5 },
    body: (
      <World t={t} mood="noon" at={[0, 3, -3]} size={13}>
        <TownSet t={t} mood="noon" />
        <Lookers t={t} />
        <Fruit t={t} b={{ c: [-1.25, 0.98 * M + 0.03, -1.7], ry: 0.6, rx: -0.55, rz: 0 }} who="lemon" pose={{ mouth: 0.3, lookY: 1, wave: 0 }} />
        <Fruit t={t} b={b} pose={pose} blinks={false} held={free < 0.5 ? <Fingers t={t} off={[POPS[1], POPS[2], POPS[3], SLIP]} /> : undefined} hat={null} />
        <Motes t={t} at={[0, 5.5, 0]} />
      </World>
    ),
  };
};

/* ================= B. straight past the neighbours ================= */
const rise = (t: number): Shot => {
  const a = t - RISE, D = GOT - RISE;
  const y = 1.7 + 3.0 * a + 0.35 * a * a;
  const turn = smooth(win(a, -0.25, 0.95));
  const pass = win(y, SILL - 0.4, SILL + 2.4);
  const see = bump(a, 0.28, 1.0, 0.12, 0.2);
  const b: Bod = { c: [-0.36 + 0.05 * Math.sin(a * 5), y, 0.7], rz: lerp(Math.PI * 1.02, Math.PI * 2 + 0.12, turn) + 0.1 * Math.sin(a * 6), ry: 0.32 * see };
  const cy = y - 0.12 - 0.15 * win(a, 0, D);
  const g: Bod = { c: [0.66, SILL + 0.52, 0.02], ry: -0.18 - 0.25 * see, rz: 0.05 * Math.sin(t * 2), k: 0.72 };
  const gy = clamp01((y - (SILL + 0.6)) / 1.4 + 0.5) * 2 - 1;
  return {
    c: near(kcam([0.16, cy + 0.15, 4.75], [0.06, cy, 0], 45)), shake: handheld(t, 0.02, 0.4),
    look: { focus: [-0.2, y, 0.8], range: 2.4, blur: 1.6, bloom: 0.4 },
    body: (
      <World t={t} mood="noon" at={[0, y, 0]} size={4.6} land={false}>
        <Wall t={t}>
          <Pigeon at={[0.72, GUT + 0.02, 0.12]} look={lerp(-0.7, -0.5, win(a, 1, 1.5))} tilt={0.45 * smooth(win(a, 1.15, 1.25)) - 0.8 * smooth(win(a, 1.42, 1.5))} up={0.9 * clamp01((y - GUT) / 1.5)} />
          <Fruit t={t + 1.3} b={g} who="gran" hat={<Granny />} pose={{ mouth: 0.12, lookX: -0.95, lookY: gy, blink: Math.max(0.25, bump(a, 0.95, 1.1, 0.05, 0.05)), handL: [-0.42, -0.02, 0.72, 1], handR: [0.4, -0.25, 0.5, 1] }} held={<group position={[-0.08, 0.0, 0.05]} scale={1.35}><Can t={t} pour={1} /></group>} />
        </Wall>
        <Fruit t={t} b={b} pose={{ fear: 1 - 0.55 * bump(a, 0.55, 0.95, 0.1, 0.1), mouth: lerp(0.95, 0.3, see), flail: 1 - see, armsUp: 0.75, phase: t * 60, pedal: 1, flutter: 1, lookX: 0.95 * see, lookY: lerp(0, -0.35, pass) * see, wave: 0, ...(see > 0.05 ? { handR: [0.66, 0.5 + 0.16 * Math.sin(t * 20), 0.42, see] as [number, number, number, number] } : {}) }} blinks={false} />
        <Motes t={t} at={[0, y, 1.2]} n={50} />
      </World>
    ),
  };
};

/* ================= C. got you ================= */
const RUNNERS = [0.0];
const got = (t: number): Shot => {
  const a = t - GOT, h = t - CATCH;
  const ease = h < 0 ? 0 : h;
  const y = 7.55 + 1.0 * Math.min(a, CATCH - GOT) - 0.42 * ring(ease, 1.7, 3.2) * 1.4 + 1.15 * Math.max(0, h - 0.35) ** 1.5;
  const p: Bod = { c: [-0.12 + 0.05 * Math.sin(t * 2), y + 0.55, 0.55], rz: 0.1 * Math.sin(t * 3) + 0.12 * ring(h, 2, 3), ry: 0.12 };
  const hang = under(p, 0.1 * ring(h, 1.6, 2.2) - 0.03);
  const J = CATCH - 0.42;
  const g0 = GUT + 0.26 + 0.98 * M;
  const j = win(t, J, CATCH);
  const from: V3 = [0.95, g0, 0.25];
  const lem: Bod = h > 0 ? hang : t < J ? { c: [lerp(2.9, 0.95, win(t, GOT - 0.25, J)), g0 + 0.07 * Math.abs(Math.sin(t * 17)) - 0.12 * smooth(win(t, J - 0.12, J)), lerp(-0.1, 0.25, win(t, GOT, J))], ry: -1.1, rz: 0.12 } : { c: [lerp(from[0], hang.c[0], j), lerp(from[1], hang.c[1], easeOut(j) * 0.35 + j * 0.65), lerp(from[2], hang.c[2], j)], ry: -1.1 * (1 - smooth(j)), rz: lerp(0.35, 0, j) };
  const gw = smooth(win(t, J + 0.2, CATCH - 0.02));
  const oh = smooth(win(t, NOPE - 0.1, NOPE + 0.05));
  const run = t < J ? 1 : 0;
  const k = glide(t, GOT, G1);
  const fy = 7.55 + 1.0 * Math.min(a, CATCH - GOT) + 1.15 * Math.max(0, h - 0.35) ** 1.5; // where he is without the bounce
  return {
    c: near(kcam([lerp(0.7, 0.4, k), fy + 0.75, lerp(5.7, 5.1, k)], [0.02, fy - lerp(0.35, 0.42, k), 0], 45)), shake: add3(handheld(t, 0.016, 0.2), [0, 0.05 * ring(h, 6, 6), 0]),
    look: { focus: [0, y, 0.6], range: 3, blur: 1.6, bloom: 0.45 },
    body: (
      <World t={t} mood="noon" at={[0, 7.4, 0]} size={5} land={false}>
        <Wall t={t}><Pigeon at={[1.35, GUT + 0.02, 0.12]} look={-0.9} tilt={0.3 * Math.sin(t * 2)} up={0.6} /></Wall>
        <Fruit t={t} b={p} pose={{ fear: h > 0.05 ? 0 : 1, mouth: h > 0.05 ? lerp(0.7, 0.25, oh) : 0.8, armsUp: h > 0 ? lerp(0.9, 0.1, win(h, 0.5, 0.9)) : 0.5, flail: h > 0 ? 0 : 1, spread: 0.3, lookX: 0.4 * (1 - gw), lookY: -0.95, flutter: 1, phase: t * 55, squash: 1 + 0.12 * ring(h, 3.2, 5) }} />
        <Fruit t={t} b={lem} who="lemon" pose={{ run, stride: t * 21, mouth: Math.max(talk(t, L("got")), h > 0 && !oh ? 0.55 : 0.12), fear: 0.75 * oh, lookX: oh * -0.05, lookY: lerp(0.8, 0, oh), blink: bump(t, NOPE + 0.28, NOPE + 0.42, 0.05, 0.05), pedal: h > 0.25 ? 0.5 : 0, phase: t * (h > 0.25 ? 26 : 50), armsUp: run ? 0 : 0.9, squash: 1 + 0.16 * ring(h, 3, 4.5), ...(gw > 0 ? hold(lem, p, gw) : {}) }} />
        <Chunks a={t - J < 0.7 ? t - J : -1} at={[1.0, GUT + 0.3, 0.3]} n={12} v={1.3} up={1.6} size={0.055} color="#cf5f3c" seed={3} />
        <Motes t={t} at={[0, 8.5, 1.2]} n={60} />
        <Clouds t={t} lit="#fffdf6" shade="#b9cdea" list={SKYP} light={[-0.5, 0.8]} max={60} />
      </World>
    ),
  };
};
const SKYP: Pf[] = [...heap([-9, 13, -24], 6, 4, 10), ...heap([12, 9, -30], 7, 40, 10), ...heap([2, 21, -34], 7, 77, 10)];

const SKYP2: Pf[] = [...heap([-14, 26, -52], 9, 4, 10), ...heap([13, 33, -60], 10, 40, 10), ...heap([-2, 44, -70], 11, 77, 10), ...heap([24, 21, -66], 8, 15, 10), ...heap([-30, 40, -70], 10, 55, 10)];

/* ================= D. grab, grab, grab ================= */
const Letters: React.FC<{ a: number; at: V3 }> = ({ a, at }) => a < 0 ? null : <>{Array.from({ length: 16 }).map((_, i) => { const th = hash(i * 3) * 6.28, v = 0.6 + 1.3 * hash(i * 5); return <mesh key={i} geometry={BOX} material={i % 4 ? TRIM : ENV} position={[at[0] + Math.cos(th) * v * easeOut(a * 0.9), at[1] + 1.5 * hash(i * 7) * a - 1.0 * a * a, at[2] + Math.sin(th) * v * 0.7 * easeOut(a * 0.9) + 0.25]} rotation={[a * 5 * hash(i), a * 6 * hash(i + 4), a * 4 + i]} scale={[0.17, 0.115, 0.008]} castShadow />; })}</>;
const ENV = std("#ffd9d2", 0.8);
const WHO = ["pip", "lemon", "baker", "post"] as const;
const HAT = [null, null, BakerHat, PostHat];
const grab = (t: number, j: number, g: number, c: number, end: number): Shot => {
  const h = t - c, d = Math.max(0, h);
  const base = 3 + j * 3.2 + 0.9 * (t - g) + 0.7 * d * d;
  const bounce = -0.16 * ring(h, 2.4, 3.6);
  const sw = (i: number) => 0.055 * Math.sin(t * 2.6 - i * 0.7) + 0.07 * ring(h - i * 0.03, 1.8, 2.5) * (j % 2 ? 1 : -1);
  const list: Bod[] = [];
  let up: Bod = { c: [0.0, base + LK * (j - 0.5) + bounce, 0], rz: sw(0) };
  list.push(up);
  for (let i = 1; i <= Math.min(3, j); i++) { up = under(up, sw(i), {}, i === 2 ? 1.9 : LINK); list.push(up); }
  const q = win(t, g - 0.02, c);
  const side = j % 2 ? 1 : -1;
  const arc = (to: V3): V3 => [to[0] + side * 1.1 * (1 - q) ** 1.2, to[1] - 2.5 * (1 - easeOut(q)) + 0.1 * Math.sin(Math.PI * q), to[2] + 0.5 * (1 - q)];
  const post = list[list.length - 1];
  const jy = j === 4 ? list[3].c[1] : 0;
  const mid = j === 4 ? jy : (list[j - 1].c[1] + list[j].c[1]) / 2;
  const k = win(t, g, end);
  const cy = mid - bounce * 0.7 - (j === 4 ? 0.72 : 0.13);
  const alarm = (i: number) => i === j - 1 ? smooth(win(h, -0.02, 0.06)) * (1 - 0.6 * smooth(win(h, 0.4, 0.6))) : 0;
  const low = j === 3;
  return {
    c: near(low ? kcam([side * lerp(1.5, 1.1, k), cy - lerp(1.5, 1.15, k), lerp(4.1, 3.7, k)], [0.04 * side, cy + 0.02, 0], 45) : kcam([side * lerp(1.15, 0.7, k), cy + lerp(1.15, 0.75, k), lerp(4.45, 4.05, k)], [0.04 * side, cy, 0], 45)), shake: add3(handheld(t, 0.018, 0.25), [0, 0.06 * ring(h, 7, 7), 0]),
    look: { focus: [0, cy + 0.2, 0.3], range: 2.4, blur: 2.2, bloom: 0.45 },
    body: (
      <World t={t} mood="noon" at={[0, cy, -2]} size={9}>
        <group position={[side * -2.5, 0, -7]}><TownSet t={t} mood="noon" /><Lookers t={t} /></group>
        {list.map((b, i) => {
          const me = i === j && j < 4;
          const bb: Bod = me && h < 0 ? { ...b, c: arc(b.c), rz: side * -0.35 * (1 - q) } : b;
          const w = me ? smooth(win(t, c - 0.12, c)) : 1;
          return <Fruit key={i} t={t} b={bb} who={WHO[i]} hat={HAT[i]} pose={{ mouth: i === j ? 0.6 : lerp(0.25, 0.85, alarm(i)), fear: alarm(i) > 0.5 ? 1 : i === 0 ? 0.6 : 0, lookY: i === j ? 0.9 : lerp(0.2, -1, Math.max(alarm(i), i === 0 ? 1 : 0)), lookX: 0.3 * Math.sin(t * 2 + i), armsUp: 1, pedal: i === j ? 0.8 : 0.0, phase: t * 30 + i * 9, flutter: 0.7, squash: 1 + 0.13 * ring(h - (j - i) * 0.03, 3, 4), tuck: me ? 0.5 * (1 - q) : 0, ...(i > 0 ? hold(bb, list[i - 1], w) : { armsUp: 0.3, spread: 0.6 }) }} />;
        })}
        {j === 4 && (() => { const mouth = out([-0.24, -0.93, 0.22], post); const at = h < 0 ? arc(mouth) : mouth; return <Dog t={t} at={at} k={0.82} rot={[0.05, 0.12, (h < 0 ? 0.9 * (1 - q) : 0) + 0.3 * ring(h, 1.6, 1.8)]} />; })()}
        {j === 2 && h > 0 && h < 1 && <Clouds t={t} lit="#fffaf0" shade="#e6cdb4" max={26} near={[0.2, 1]} list={Array.from({ length: 22 }).map((_, i) => { const th = hash(i * 3) * 6.28, e = 1 - Math.exp(-h * 5), v = 0.35 + 0.75 * hash(i * 5); return { p: [Math.cos(th) * v * e, base - 0.35 + 0.35 * e * hash(i * 9) - 0.25 * h, 0.35 + Math.sin(th) * v * 0.5 * e] as V3, r: 0.1 + 0.26 * e * (0.5 + hash(i * 7)), o: 0.8 * (1 - h) ** 1.5, s: hash(i * 11) }; })} />}
        {j === 3 && <Letters a={h} at={[-0.3, base, 0.2]} />}
        <Clouds t={t} lit="#ffffff" shade="#a9c4ea" list={SKYP2} light={[-0.5, 0.8]} max={60} />
        <Motes t={t} at={[0, cy, 1]} n={60} />
      </World>
    ),
  };
};

/* ================= the long chain ================= */
const TOPH = 1030; // how high he ends up
export const COUNT = Math.floor(TOPH / LK);
const X0 = 0.95; // the chain comes down just beside the lamp post
const chainAt = (y: number, H: number, t: number): [number, number] => { const u = clamp01(y / H), e = Math.sin(Math.PI * u), k = Math.min(1, H / 300); return [X0 + k * e * (15 * Math.sin(u * 5.2 + 0.5 * t) + 4 * Math.sin(u * 19 - t)), k * e * (11 * Math.sin(u * 4.1 + 0.45 * t + 1))]; };
const link = (i: number, H: number, t: number): Bod => {
  const y = H - i * LK, a = chainAt(y - 0.6, H, t), b = chainAt(y + 0.6, H, t);
  return { c: [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2], rz: -Math.atan2(b[0] - a[0], 1.2) + 0.07 * Math.sin(t * 2.3 + i * 1.3), ry: i < 5 ? 0 : (hash(i * 3) - 0.5) * 1.6 };
};
const Chain: React.FC<{ t: number; H: number; cam: V3; from?: number; to?: number; smear?: number; rx?: (i: number) => number }> = ({ t, H, cam, from = 5, to, smear = 0, rx }) => {
  const n = to ?? Math.floor(H / LK);
  const a: Folk[] = [], b: Folk[] = [];
  for (let i = from; i < n; i++) {
    const q = link(i, H, t); if (rx) q.rx = rx(i);
    const d = Math.hypot(q.c[0] - cam[0], q.c[1] - cam[1], q.c[2] - cam[2]);
    (d < 24 ? a : b).push({ b: d > 90 ? { ...q, k: K * Math.min(3.4, d / 90) } : q, i, far: smear * clamp01(1.6 - d / 50) });
  }
  return <><Crowd list={a} max={60} /><Crowd list={b} lo max={900} shadow={false} /></>;
};
const LAYER = [...layer(455, 640, 46, 3, 9, 46), ...layer(735, 900, 20, 9, 40, 70)];
const PASS = [...heap([7, 300, -5], 6, 21, 8), ...heap([-9, 210, 4], 6, 61, 8), ...heap([-6, 600, -3], 5, 91, 8), ...heap([9, 860, 5], 5, 121, 8)];
const ALLC = [...LAYER, ...PASS];

/* ================= E. the whole town ================= */
export const heightAt = (t: number) => { const s = win(t, TOWN - 0.1, LETGO + 0.1); return 30 * Math.exp(Math.log(TOPH / 30) * (0.25 * s + 0.75 * smooth(s))); };
const town = (t: number): Shot => {
  const H = heightAt(t), a = t - TOWN;
  const p: Bod = { ...link(0, H, t), rx: -0.82, ry: 0.15 };
  const c = add3(p.c, [0.7 - 0.12 * a, 3.35, 1.35]);
  const tgt: V3 = add3(p.c, [-0.36, -6.35, -0.86]);
  const up = smooth(win(t, TOWN + 1.25, TOWN + 1.6));
  const sp = clamp01((H - 250) / 750);
  const bods = [p, ...[1, 2, 3].map((i) => ({ ...link(i, H, t), rx: [0, -0.42, -0.15, 0][i] }))];
  // the first few follow the lean of his body
  for (let i = 1; i < 4; i++) { const u = bods[i - 1], m = out([0, -LINK / 2, 0], u), r = bods[i].rx!; bods[i] = { ...bods[i], c: add3(m, [0, -Math.cos(r) * LINK * M * 0.5, -Math.sin(r) * LINK * M * 0.5]) }; }
  const last = bods[3].c, l3 = link(3, H, t).c;
  return {
    c: near(kcam(c, tgt, 50), 0.15), shake: handheld(t, 0.03, 0.4),
    look: { ao: 0, bloom: 0.5 },
    body: (
      <World t={t} mood="dusk" at={add3(p.c, [0, -4, 0])} size={H < 60 ? 24 : 9} space={0.55 * sp} lift={H}>
        <TownSet t={t} mood="dusk" lit={0.9} near={H < 260} shadow={H < 120} />
        {H < 150 && <Lookers t={t} />}
        <Fruit t={t} b={p} pose={{ fear: 0.9, mouth: 0.6, spread: 0.8, lookY: lerp(0.4, -0.9, up), lookX: 0.4 * Math.sin(t * 3), flutter: 1, phase: t * 50 }} />
        {[1, 2, 3].map((i) => <Fruit key={i} t={t} b={bods[i]} who={WHO[i]} hat={HAT[i]} pose={{ mouth: 0.4, lookY: 0.8, pedal: 0.3, phase: t * 30 + i * 9, ...hold(bods[i], bods[i - 1]) }} />)}
        <Dog t={t} at={out([-0.24, -0.93, 0.2], bods[3])} k={0.82} rot={[0, 0, 0]} />
        <group position={[(last[0] - l3[0]) * 0.6, 0, (last[2] - l3[2]) * 0.6]}><Chain t={t} H={H} cam={c} from={5}  /></group>
        <Clouds t={t} list={ALLC} lit="#ffd9b8" shade="#a86f9a" light={[-0.7, 0.5]} max={300} />
      </World>
    ),
  };
};

/* ================= F. let go! ================= */
const HighSky: React.FC<{ t: number; H: number; children?: React.ReactNode; at: V3 }> = ({ t, H, children, at }) => (
  <World t={t} mood="high" at={at} size={6} space={0.86} lift={H} dim={1}>
    <SeaTop t={t} H={H} />
    <Clouds t={t} list={SEA} lit="#ffb79c" shade="#5a4a9c" light={[0.6, 0.45]} max={120} near={[3, 26]} />
    {children}
    <Motes t={t} at={at} n={70} color="#cfe0ff" size={0.012} rise={-0.5} />
  </World>
);
const SEAY = TOPH - 42;
const SEA = layer(SEAY + 1, 420, 34, 5, 16, 5);
const SeaTop: React.FC<{ t: number; H: number; o?: number }> = ({ t, H, o = 1 }) => <CloudSea t={t} y={SEAY} at={chainAt(SEAY, H, t)} lit="#ffb08a" mid="#9a6fc0" shade="#3a3a94" sun={SUNOF("high")} hole={7} o={o} />;
const Tears: React.FC<{ t: number; b: Bod; k: number }> = ({ t, b, k }) => k <= 0 ? null : <>{Array.from({ length: 8 }).map((_, i) => { const s = i % 2 ? 1 : -1, u = (t * 0.75 + i / 8) % 1; const e = out([s * 0.2, 0.0, 0.5], b); return <mesh key={i} geometry={BALL} material={WATER} position={[e[0] + s * 0.12 * u * u + 0.02 * Math.sin(t * 5 + i), e[1] + 0.75 * u * u + 0.08 * u, e[2] + 0.05]} scale={[0.026 * k * (1 - u * 0.4), 0.033 * k * (1 - u * 0.4), 0.026 * k]} />; })}{[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={WATER} position={out([s * 0.18, -0.025, 0.475], b)} scale={[0.045 * k, 0.018 * k, 0.018]} />)}</>;
const letgo = (t: number): Shot => {
  const H = TOPH + 0.5 * (t - LETGO);
  const p: Bod = { ...link(0, H, t), rx: -0.12, rz: 0.06 * Math.sin(t * 2.2), ry: 0.1 };
  const bods: Bod[] = [p];
  for (let i = 1; i < 4; i++) bods.push(under(bods[i - 1], 0.05 * Math.sin(t * 2 - i * 0.6)));
  const k = glide(t, LETGO, NOBODY);
  const v = talk(t, L("let"));
  const c = add3(p.c, lerpV([0.95, 1.55, 3.0], [0.62, 1.2, 2.45], k));
  const see = smooth(win(t, LETGO + 0.02, LETGO + 0.18));
  return {
    c: near(kcam(c, add3(p.c, [0.04, -0.42, 0]), 45)), shake: handheld(t, 0.02, 0.3),
    look: { focus: add3(p.c, [0, 0, 0.3]), range: 2.6, blur: 1.6, bloom: 0.7, threshold: 0.95 },
    body: (
      <HighSky t={t} H={H} at={p.c}>
        <Fruit t={t} b={p} blinks={false} pose={{ fear: 1, mouth: Math.max(0.2, v * 1.25), lookY: -1 * see, lookX: 0.15, flutter: 1, phase: t * 50, squash: 1 + 0.05 * v, handL: [-0.62 - 0.1 * v, -0.38 + 0.12 * Math.sin(t * 13), 0.5, 1], handR: [0.66 + 0.1 * v, -0.36 + 0.12 * Math.sin(t * 12 + 2), 0.5, 1] }} />
        <Tears t={t} b={p} k={0.6 * smooth(win(t, LETGO + 0.5, LETGO + 1))} />
        {[1, 2, 3].map((i) => <Fruit key={i} t={t} b={bods[i]} who={WHO[i]} hat={HAT[i]} pose={{ mouth: 0.05, fear: 0.45, lookY: 1, pedal: 0.15, phase: t * 20 + i * 9, ...hold(bods[i], bods[i - 1]) }} />)}
        <group position={[bods[3].c[0] - link(3, H, t).c[0], 0, bods[3].c[2] - link(3, H, t).c[2]]}><Chain t={t} H={H} cam={c} from={4} /></group>
      </HighSky>
    ),
  };
};

/* ================= G/H. nobody let go: his friend's face, then all the way down ================= */
const KB = (t: number): Bod => { // the very last one, reaching for the post
  const g = t - POLE;
  const pull = g > 0 ? 0.1 * ring(g, 3.2, 4) : 0;
  return { c: [X0 - 0.12 * smooth(win(t, POLE - 0.7, POLE)) + pull * 0.5, 1.02 + 0.05 * Math.sin(t * 5) * (g < 0 ? 1 : 0.2) + 0.06 * smooth(win(g, 0, 0.1)) + pull, 0.1], rz: lerp(0.12, 0.3, smooth(win(t, POLE - 0.5, POLE))), ry: -0.12, k: 0.66 };
};
const Y1 = 1.55, VMAX = 17; // the camera's last height; and how fast people may stream past before they stop being people
const YTOP = TOPH + 0.7 - 1.2 + 1.05;
const DS = (t: number) => win(t, DIVE - 0.15, POLE - 0.12);
const yAt = (t: number) => { const s = DS(t), e = lerp(s * s, 1 - Math.pow(1 - s, 1.6), s ** 1.4); return Math.exp(lerp(Math.log(YTOP), Math.log(Y1), e)); };
/** how far the people still have to slide past the lens before the end */
const PHI = (() => { const n = 400, a = DIVE - 0.15, b = POLE - 0.12, h = (b - a) / n, out = new Array(n + 1).fill(0); for (let i = n - 1; i >= 0; i--) out[i] = out[i + 1] + Math.min(VMAX * h, yAt(a + i * h) - yAt(a + (i + 1) * h)); return (t: number) => { const u = clamp01((t - a) / (b - a)) * n, i = Math.min(n - 1, Math.floor(u)); return lerp(out[i], out[i + 1], u - i); }; })();
const nm = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dive = (t: number): Shot => {
  const H = TOPH + 0.7;
  const p: Bod = { ...link(0, H, t), rx: -0.3 };
  const bods: Bod[] = [p];
  for (let i = 1; i < 4; i++) { const u = bods[i - 1], r = lerp(-0.42, 0.05, i / 3), m = out([0, -LINK / 2, 0], { ...u, rx: i === 1 ? -0.4 : u.rx }); bods.push({ c: add3(m, [0, -Math.cos(r) * LINK * M * 0.5, -Math.sin(r) * LINK * M * 0.5]), rx: r, rz: 0.03 * Math.sin(t * 2 + i) }); }
  const lem = bods[1];
  const a = t - NOBODY;
  const s = DS(t), yy = yAt(t);
  const low = smooth(win(s, 0.74, 1));
  const l3 = link(3, H, t).c, off: V3 = [bods[3].c[0] - l3[0], 0, bods[3].c[2] - l3[2]];
  /** where the line of people is at any height */
  const lineC = (y: number): V3 => { const c = chainAt(y, H, t), k = Math.exp(-Math.max(0, bods[3].c[1] - y) / 25); return [c[0] + off[0] * k, y, c[1] + off[2] * k]; };
  const lo = smooth(clamp01(s * 5));
  const near0 = lineC(yy), top0 = lineC(YTOP);
  const start: V3 = add3(lem.c, [0.4 - 0.15 * a, YTOP - lem.c[1], 2.2 - 0.35 * a]); // over his friend's face
  const away = lerpV(sub(start, top0), [lerp(0.55, 0.05, low), 0, lerp(2.5, 4.0, low)], Math.max(lo, 0.999 * smooth(clamp01(s * 26))));
  const cp: V3 = [near0[0] + away[0], yy, near0[2] + away[2]];
  const dir0 = nm(sub(add3(lem.c, [0.0, -0.22 - 0.5 * a, 0.12]), start));
  const tgD: V3 = lineC(Math.max(0.2, yy - 11));
  const dirA = nm(lerpV(dir0, nm(sub(tgD, cp)), lo)), dirB = nm(sub([0.42, 1.28, 0], cp));
  const dir = nm(lerpV(dirA, dirB, low));
  const high = yy > SEAY;
  const sp = 0.86 * smooth(clamp01((yy / H - 0.28) / 0.6));
  const vel = Math.sin(Math.PI * s);
  const white = bump(yy, SEAY - 230, SEAY + 26, 150, 34);
  const kb = KB(t), g = t - POLE;
  const grip = smooth(win(t, POLE - 0.07, POLE));
  const gran: Bod = { c: [kb.c[0] + 0.02, kb.c[1] + LINK * S * 0.78, 0.02], rz: 0.05 * Math.sin(t * 3) };
  // everyone between them, streaming past at a speed you can still read faces at
  const nearL: Folk[] = [], farL: Folk[] = [];
  const slide = yy - Y1 - PHI(t), n0 = Math.ceil((yy + 9 - gran.c[1] - slide) / LK);
  for (let q = n0; q > -9999; q--) {
    const y = gran.c[1] + slide + q * LK;
    if (y < gran.c[1] + 0.9 * LK) break;
    if (y > bods[3].c[1] - 0.95 * LK) continue;
    const u = lineC(y - 0.6), v = lineC(y + 0.6), c: V3 = [(u[0] + v[0]) / 2, y, (u[2] + v[2]) / 2], d = Math.hypot(c[0] - cp[0], y - yy, c[2] - cp[2]);
    const id = ((q % 9973) + 9973) % 9973;
    const b: Bod = { c, rz: -Math.atan2(v[0] - u[0], 1.2) + 0.09 * Math.sin(t * 5 + id * 1.3), rx: lerp(-0.42, 0, low), ry: (hash(id * 3) - 0.5) * 1.1, k: d > 90 ? K * Math.min(3.4, d / 90) : K };
    (d < 20 ? nearL : farL).push({ b, i: id });
  }
  const determ = smooth(win(a, 0.1, 0.35));
  const reach: V3 = lerpV([0.34 + 0.06 * Math.sin(t * 14), 1.12, 0.3], [0.085, 1.18, 0.05], grip);
  const rl = into(reach, kb), rr = into(out([0.0, -0.8, 0.06], gran), kb);
  return {
    c: near({ ...kcam(cp, add3(cp, [dir[0] * 5, dir[1] * 5, dir[2] * 5]), lerp(45, 56, smooth(vel))) }, 0.12), shake: add3(handheld(t, 0.016 + 0.03 * vel, 0.3 + 0.5 * vel), [0, 0.07 * ring(g, 7, 6), 0]),
    look: s < 0.02 ? { focus: add3(lem.c, [0, 0.1, 0.3]), range: 2, blur: 1.8, bloom: 0.7, threshold: 0.95 } : { ao: 0, bloom: 0.6, threshold: 0.95 },
    body: (
      <World t={t} mood={high ? "high" : "dusk"} at={yy < 40 ? [0, 2, 0] : [near0[0], yy - 4, near0[2]]} size={yy < 40 ? 14 : 9} space={high ? sp : sp * 0.6} lift={yy}>
        <TownSet t={t} mood={high ? "high" : "dusk"} lit={1} near={yy < 260} shadow={yy < 40} />
        {yy > 700 && <>
          <Fruit t={t} b={p} pose={{ fear: 1, mouth: 0.3, lookY: -1 }} />
          <Fruit t={t} b={lem} who="lemon" pose={{ mouth: 0.1, fear: 0.35 * (1 - determ), blink: lerp(0.05, 0.3, determ), lookX: 0, lookY: 0.85, tilt: 0, squash: 1 + 0.03 * determ, ...hold(lem, p) }} />
          {[2, 3].map((i) => <Fruit key={i} t={t} b={bods[i]} who={WHO[i]} hat={HAT[i]} pose={{ mouth: 0.1, blink: 0.25, lookY: 0.9, ...hold(bods[i], bods[i - 1]) }} />)}
          <Dog t={t} at={out([-0.24, -0.93, 0.2], bods[3])} k={0.82} rot={[-0.2, 0, 0]} />
        </>}
        <Crowd list={nearL} max={40} /><Crowd list={farL} lo max={900} shadow={false} />
        {yy < 300 && <>
          <Fruit t={t} b={gran} who="gran" hat={<Granny />} pose={{ mouth: 0.4, lookY: -0.9, fear: 0.4, handL: [-0.25, 0.97, 0.1, 1], handR: [0.25, 0.97, 0.1, 1], squash: 1 + 0.1 * ring(g - 0.03, 3, 4) }} />
          <Fruit t={t} b={kb} who="kid" hat={<Propeller a={t * 9} />} pose={{ mouth: g < 0 ? 0.35 : 0.7 * hit(g, 0.5) + 0.12, fear: 0.0, blink: g < 0 ? 0.35 : lerp(0.75, 0.2, smooth(win(g, 0.2, 0.4))), lookX: -0.9, lookY: 0.2, pedal: g < 0 ? 0.9 : 0.1, phase: t * 45, flutter: 1, squash: 1 + 0.1 * smooth(win(t, POLE - 0.4, POLE)) + 0.12 * ring(g, 3.5, 4), handL: [rl[0], rl[1], rl[2], 1], handR: [rr[0], rr[1], rr[2], 1] }} />
          <Chunks a={g < 0.6 ? g : -1} at={[0.05, 1.2, 0.12]} n={22} v={1.7} up={1.5} g={4} size={0.013} color="#ffe9a8" seed={6} glow={1.4} />
          <Motes t={t} at={[0.3, 1.6, 1]} n={80} />
        </>}
        <Clouds t={t} list={high ? [...SEA, ...PASS] : ALLC} lit={high ? "#ffb79c" : "#ffd9b8"} shade={high ? "#4f4a96" : "#a86f9a"} light={high ? [0.6, 0.45] : [-0.7, 0.5]} max={330} near={high ? [3, 26] : [1, 14]} />
        {yy > SEAY - 4 && <SeaTop t={t} H={H} />}
        {white > 0.01 && <Clouds t={t} lit="#ffe6d2" shade="#e8a9b4" light={[-0.5, 0.6]} max={14} near={[0.1, 0.4]} list={Array.from({ length: 12 }).map((_, i) => ({ p: [cp[0] + dir[0] * 1.3 + (hash(i * 3) - 0.5) * 1.5, cp[1] + dir[1] * 1.3 + ((t * 7 + i * 0.41) % 1 - 0.5) * 0.8, cp[2] + dir[2] * 1.3 + (hash(i * 7) - 0.5) * 1.9] as V3, r: 0.7, o: 0.3 * white, s: i * 0.13 }))} />}
      </World>
    ),
  };
};

/* ================= J. it holds ================= */
const tight = (t: number): Shot => {
  const a = t - TIGHT, h = a - 0.1;
  const H = TOPH + 1.2 + (h < 0 ? 1.4 * (h + 0.1) : 0.14 - 0.3 * ring(h, 2.6, 4) - 0.7 * Math.max(0, h - 0.3) ** 2);
  const p: Bod = { ...link(0, H, t), rx: -0.12, rz: 0.05 * Math.sin(t * 2.2) + 0.08 * ring(h, 3, 4), ry: 0.1 };
  const lem = under(p, 0.02);
  const base = link(0, TOPH + 1.3, t).c;
  const soft = smooth(win(h, 0.18, 0.42));
  const c = add3(base, lerpV([0.45, -0.75, 2.75], [0.3, -0.6, 2.35], win(a, 0, 0.72)));
  return {
    c: near(kcam(c, add3(base, [0.03, -0.12, 0]), 45)), shake: add3(handheld(t, 0.016, 0.2), [0, 0.07 * ring(h, 8, 7), 0]),
    look: { focus: add3(p.c, [0, 0, 0.3]), range: 2.4, blur: 1.6, bloom: 0.7, threshold: 0.95 },
    body: (
      <HighSky t={t} H={H} at={p.c}>
        <Fruit t={t} b={p} blinks={false} pose={{ fear: 1 - soft, mouth: lerp(0.85, 0.2, soft), lookY: lerp(-0.2, -1, smooth(win(h, 0.08, 0.2))), lookX: 0.1, blink: bump(h, 0.2, 0.34, 0.05, 0.06), squash: 1 + 0.2 * ring(h, 3, 4.5), spread: 0.5 * (1 - soft), handL: [-0.5, -0.3, 0.42, soft], handR: [0.5, -0.3, 0.42, soft], flutter: 0.6, phase: t * 40 }} />
        <Tears t={t} b={p} k={0.5 + 0.5 * soft} />
        <Fruit t={t} b={lem} who="lemon" pose={{ mouth: 0.6, lookY: 1, squash: 1 + 0.14 * ring(h, 3, 4.5), ...hold(lem, p) }} />
        <Chain t={t} H={H} cam={c} from={2} />
      </HighSky>
    ),
  };
};

/* ================= K. hand over hand ================= */
const HC: Pf[] = [...heap([0, 34, -3], 6, 8, 10), ...heap([-9, 30, -22], 7, 28, 10), ...heap([11, 26, -30], 7, 48, 10), ...heap([-14, 17, -44], 7, 68, 10)];
const heave = (a: number) => { const u = a / 0.38, n = Math.floor(u), f = u - n; return n + smooth(clamp01(f / 0.55)); };
const haul = (t: number): Shot => {
  const a = t - HAUL + 0.1, hv = heave(a), f = (a / 0.38) % 1, str = Math.sin(Math.PI * clamp01(f / 0.55));
  const D = hv * LK * 1.0;
  const crew: { who: string; c: V3; ry: number; hat: React.ReactNode; k?: number; ph: number }[] = [
    { who: "cop", c: [-0.62, 0, 0.35], ry: 1.0, hat: <Bowler />, ph: 0 },
    { who: "gran", c: [0.7, 0, 0.3], ry: -1.05, hat: <Granny />, ph: 0.5 },
  ];
  const k = glide(t, HAUL, DOWN);
  const c: V3 = lerpV([0.6, 0.62, 4.7], [0.2, 0.7, 4.1], k);
  const list: Folk[] = Array.from({ length: 34 }).map((_, i) => { const y = 1.35 + ((i * LK - D) % (34 * LK) + 34 * LK) % (34 * LK); return { i: 200 + i, b: { c: [0.05 * Math.sin(y * 0.8 + t * 3), y, 0.02 * y], ry: (hash(i) - 0.5) * 0.9, rz: 0.05 * Math.sin(t * 4 + i) } }; });
  return {
    c: near(kcam(c, [0, 1.9, 0], 58)), shake: add3(handheld(t, 0.018, 0.25), [0, -0.035 * str, 0]),
    look: { bloom: 0.6, ao: 1.4 },
    body: (
      <World t={t} mood="gold" at={[0, 1.5, 0]} size={7}>
        <group position={[0, 0, -4]}><TownSet t={t} mood="gold" lit={0.8} /></group>
        <group position={[0, 0, -1.2]}><Crowd way="haul" max={40} list={LOOKERS.slice(0, 30).map((q) => ({ i: q.i, b: { c: [q.p[0] * 0.8, q.p[1] - 0.06 * str * (0.5 + hash(q.i)), q.p[2] * 0.72], ry: q.ry, rx: -0.16 + 0.24 * str } }))} /></group>
        <Crowd list={list} max={40} />
        <Clouds t={t} lit="#fff0d6" shade="#d99a9a" light={[0.6, 0.5]} max={60} list={HC} />
        {crew.map((m, i) => {
          const kk = m.k ?? K, b: Bod = { c: [m.c[0], 0.98 * S * kk * (1 - 0.1 * str) + 0.03, m.c[2]], ry: m.ry, rx: lerp(-0.1, 0.16, str), rz: (m.c[0] < 0 ? 1 : -1) * lerp(-0.02, 0.12, str), k: kk };
          const cyc = (off: number) => { const q = (a / 0.38 + off) % 1; return q < 0.55 ? lerp(1.95, 1.15, smooth(q / 0.55)) : lerp(1.15, 1.95, smooth((q - 0.55) / 0.45)); };
          const tgt = (s: number): V3 => m.k ? [0.55 + 0.1 * s, 0.9 + 0.35 * (cyc(s ? 0 : 0.5) - 1.5), 0.55] : i === 2 ? [-0.85 + 0.1 * s, 0.75 + 0.2 * (cyc(s ? 0 : 0.5) - 1.5), 0.6] : [0.12 * (m.c[0] < 0 ? -1 : 1), cyc(s ? 0 : 0.5), 0.34];
          const l = into(tgt(0), b), r = into(tgt(1), b);
          return <Fruit key={i} t={t + i} b={b} who={m.who} hat={m.hat} pose={{ mouth: 0.25 + 0.5 * str, blink: 0.7 * str, squash: 1 - 0.1 * str, lookY: 0.7, handL: [l[0], l[1], l[2], 1], handR: [r[0], r[1], r[2], 1] }} />;
        })}
        <Dog t={t} at={[0.62, 0.62, 1.2]} k={0.6} rot={[0.9, -0.7, 0]} wag={1.2} kick={0.2} />
        <Motes t={t} at={[0, 2, 1.5]} n={110} />
      </World>
    ),
  };
};

/* ================= L. coming down ================= */
const DC: Pf[] = Array.from({ length: 26 }).flatMap((_, i) => heap([(hash(i * 3) - 0.5) * 13 + (hash(i * 3) > 0.5 ? 2.4 : -2.4), i * 2.6, -3 - 9 * hash(i * 7)], 1.7 + 1.6 * hash(i * 9), i * 31, 5, 0.9));
const down = (t: number): Shot => {
  const a = t - DOWN, D = HOME - DOWN;
  const fall = 14 * a + 5 * a * a;
  const p: Bod = { c: [0.05 * Math.sin(t * 2), 0.03 * Math.sin(t * 7), 0], rz: 0.07 * Math.sin(t * 2.4), rx: -0.05 };
  const lem = under(p, 0.04 * Math.sin(t * 2.4 - 0.5));
  const smile = smooth(win(a, 0.15, 0.55));
  const k = win(a, 0, D);
  return {
    c: near(kcam(lerpV([0.35, 0.42, 2.75], [0.12, 0.25, 2.2], k), [0.02, -0.24, 0], 45)), shake: handheld(t, 0.02, 0.3),
    look: { focus: [0, 0, 0.3], range: 2.2, blur: 2, bloom: 0.75, threshold: 0.95 },
    body: (
      <World t={t} mood="gold" at={[0, 0, 0]} size={4} land={false}>
        <Clouds t={t} list={DC.map((q) => ({ ...q, p: [q.p[0], q.p[1] - 46 + fall, q.p[2]] as V3 }))} lit="#fff0d0" shade="#e08f6a" light={[0.6, 0.5]} max={200} />
        <Clouds t={t} list={[0, 1, 2].map((i) => ({ p: [(i - 1) * 2.0 + 0.5, -4.5 - i * 5.0 + fall * 1.25, 0.95], r: 1.1, o: 0.55, s: i * 0.37 }))} lit="#fff3da" shade="#ffc48a" light={[0.6, 0.5]} max={6} near={[0.4, 2.2]} />
        <Fruit t={t} b={p} blinks={false} pose={{ fear: 0, mouth: 0.18 + 0.42 * smile + 0.05 * Math.sin(t * 22) * (1 - smile), lookY: lerp(-0.95, -0.5, smile), lookX: 0.2 * Math.sin(t * 2), blink: Math.max(0.28 * smile, bump(a, 0.3, 0.46, 0.06, 0.06)), flutter: 1, phase: t * 60, handL: [-0.5, -0.12, 0.5, 1], handR: [0.5, -0.12, 0.5, 1] }} />
        <Tears t={t} b={p} k={1} />
        <Fruit t={t} b={lem} who="lemon" pose={{ mouth: 0.8, lookY: 0.9, ...hold(lem, p) }} />
        <Glow at={[2.3, 1.6, -6]} s={7} color="#ffb35c" k={0.75} />
        <Motes t={t} at={[0, fall % 5, 0.8]} n={90} rise={9} />
      </World>
    ),
  };
};

/* ================= M. home ================= */
const home = (t: number): Shot => {
  const a = t - HOME, D = S1 - HOME;
  const land = 0.34, h = a - land;
  const sq = h > 0 ? 1 - 0.09 * smooth(win(h, 0, 0.18)) + 0.06 * ring(h, 2.4, 3) + 0.012 * Math.sin(t * 9) : 1;
  const y = h < 0 ? lerp(3.4, 1.22, easeIn(win(a, -0.1, land)) * 0.6 + 0.4 * win(a, -0.1, land)) : 1.22 - 0.1 * ring(h, 2.2, 3.5) + 0.03 * Math.sin(t * 3.2);
  const p: Bod = { c: [0, y, 0.12], rz: 0.06 * Math.sin(t * 2.4) };
  const hug = smooth(win(a, land - 0.12, land + 0.16));
  const rock = 0.05 * Math.sin(t * 2.4);
  const G = 0.98 * M + 0.03;
  const cr: { who: string; c: V3; ry: number; rz: number; hat: React.ReactNode; k?: number; l: V3; r: V3; m: number }[] = [
    { who: "lemon", c: [-0.68, G + 0.14, 0.32], ry: 0.5, rz: -0.2, hat: null, l: [-0.36, y - 0.22, 0.46], r: [-0.1, y - 0.3, 0.55], m: 0.5 },
    { who: "baker", c: [0.72, G + 0.1, 0.24], ry: -0.55, rz: 0.2, hat: BakerHat, l: [0.1, y - 0.28, 0.55], r: [0.4, y - 0.1, 0.42], m: 0.6 },
    { who: "post", c: [-0.56, G + 0.5, -0.55], ry: 0.25, rz: -0.18, hat: PostHat, l: [-0.44, y + 0.14, 0.1], r: [-0.2, y + 0.33, 0.12], m: 0.7 },
    { who: "gran", c: [0.56, G + 0.5, -0.55], ry: -0.25, rz: 0.18, hat: <Granny />, l: [0.2, y + 0.33, 0.12], r: [0.44, y + 0.14, 0.1], m: 0.5 },
  ];
  const k = smooth(win(a, 0, D));
  return {
    c: near(kcam(lerpV([0.4, 1.55, 4.6], [0.08, 1.36, 3.45], 0.35 * win(a, 0, D) + 0.65 * k), [0, 1.0, 0], 45)), shake: add3(handheld(t, 0.012, 0.1), [0, 0.05 * ring(h, 6, 6), 0]),
    look: { focus: [0, 1.1, 0.4], range: 2.6, blur: 1.8, bloom: 0.75, threshold: 0.95, ao: 1.8 },
    body: (
      <World t={t} mood="gold" at={[0, 1.2, 0]} size={5.5}>
        <group position={[0, 0, -4.5]}><TownSet t={t} mood="gold" lit={1} /></group>
        <group position={[0, 0, -0.6]}><Lookers t={t} jump={1} up={0.08} /></group>
        <Fruit t={t} b={p} blinks={false} pose={{ fear: h < -0.05 ? 0.4 : 0, mouth: h < 0 ? 0.7 : 0.42 + 0.06 * Math.sin(t * 8), blink: hug * 0.92, squash: sq, armsUp: 0.6 * (1 - hug), handL: [-0.62, -0.12, 0.42, hug], handR: [0.64, -0.12, 0.38, hug], tuck: 0.15, flutter: 0.4, phase: t * 30 }} />
        <Tears t={t} b={p} k={0.95} />
        {cr.map((m, i) => {
          const b: Bod = { c: [m.c[0] * lerp(1.3, 1, hug), m.c[1] - 0.04 * hug + 0.02 * Math.sin(t * 5 + i), m.c[2]], ry: m.ry, rz: m.rz * hug + rock, k: m.k };
          const up: V3 = [m.c[0] * 0.35, 1.9, 0.3];
          const l = into(lerpV(up, m.l, hug), b), r = into(lerpV(add3(up, [0.2, 0, 0]), m.r, hug), b);
          return <Fruit key={i} t={t + i} b={b} who={m.who} hat={m.hat} pose={{ mouth: lerp(0.7, m.m, hug), blink: hug * (i === 1 || i === 2 ? 0.95 : i === 3 ? 0.9 : 0.0), lookX: i ? 0 : 0.6, lookY: 0.7, squash: 1 - 0.05 * hug + 0.04 * ring(h, 2.4, 3), handL: [l[0], l[1], l[2], 1], handR: [r[0], r[1], r[2], 1] }} />;
        })}
        {(() => { const b: Bod = { c: [0.36, 0.98 * S * 0.54 + 0.03, 0.86], ry: -0.5, rz: 0.16 * hug, k: 0.54 }; const l = into([0.0, y - 0.5, 0.42], b), r = into([0.2, y - 0.52, 0.36], b); return <Fruit t={t} b={b} who="kid" hat={<Propeller a={t * 10} />} pose={{ mouth: 0.6, blink: 0.9 * hug, handL: [l[0], l[1], l[2], 1], handR: [r[0], r[1], r[2], 1], squash: 1 - 0.04 * hug }} />; })()}
        <Dog t={t} at={[-0.4, 0.56 + 0.13 * Math.abs(Math.sin(t * 7)), 1.0]} k={0.55} rot={[0.35, 0.45, 0]} wag={1.4} kick={0.5} />
        <pointLight position={[0.2, 1.7, 2.7]} intensity={3.2} distance={5} color="#ffe9d2" />
        {Array.from({ length: 60 }).map((_, i) => { const u = a * 0.55 + hash(i * 3); const yy = 3.6 - (u % 1) * 3.4; return <mesh key={i} geometry={BOX} material={CONF[i % 5]} position={[(hash(i * 5) - 0.5) * 5 + 0.15 * Math.sin(t * 3 + i), yy, -2.4 + 4.2 * hash(i * 7)]} rotation={[t * 3 + i, t * 2.4 + i, i]} scale={[0.05, 0.035, 0.005]} />; })}
        <Motes t={t} at={[0, 1.6, 1.3]} n={120} />
      </World>
    ),
  };
};
const CONF = ["#ff5148", "#ffd23f", "#33b679", "#3f8fff", "#ff8ac4"].map((c) => std(c, 0.6));

/* a soft string from a hand up to the bow on his belt */
const line = (a: V3, b: V3, t: number, sag = 0.12, w = 0.03): V3[] => Array.from({ length: 9 }).map((_, i) => { const u = i / 8; return [lerp(a[0], b[0], u) + sag * Math.sin(Math.PI * u) + w * Math.sin(u * 7 + t * 4) * Math.sin(Math.PI * u), lerp(a[1], b[1], u) - 0.1 * sag * Math.sin(Math.PI * u), lerp(a[2], b[2], u) + w * Math.cos(u * 6 + t * 3) * Math.sin(Math.PI * u)]; });

/* ================= N. walked to school ================= */
const school = (t: number): Shot => {
  const a = t - S1, x = -0.9 + 1.25 * a, st = a * 11.5;
  const kb: Bod = { c: [x, 0.98 * S * 0.68 + 0.05 + 0.045 * Math.abs(Math.sin(st)), 5.2], ry: 0.62, rz: -0.06, k: 0.68 };
  const p: Bod = { c: [x - 0.36 + 0.06 * Math.sin(t * 2.2), 1.98 + 0.07 * Math.sin(t * 3.1), 5.0], ry: 0.5, rz: 0.13 + 0.05 * Math.sin(t * 3), rx: 0.18 };
  const h: V3 = out([0.5, 0.56, 0.3], kb);
  const g = into(h, kb);
  return {
    c: near(kcam([x * 0.82 + 0.2, 1.2, 8.9], [x * 0.82 + 0.05, 1.02, 5], 45)), shake: handheld(t, 0.012, 0.1),
    look: { focus: [x, 1.5, 5.3], range: 2.4, blur: 2.2, bloom: 0.55 },
    body: (
      <World t={t} mood="noon" at={[x, 1, 5]} size={5}>
        <TownSet t={t} mood="noon" />
        <Lookers t={t} up={0} max={14} />
        <Fruit t={t} b={kb} who="kid" hat={<><Propeller a={t * 12} /><Pack /></>} pose={{ run: 0.75, stride: st, mouth: 0.6, lookX: 0.2, lookY: 0.55, handR: [g[0], g[1], g[2], 1] }} />
        <Fruit t={t} b={p} hat={<><Sash /><Pack /></>} pose={{ run: 0.55, stride: st * 0.8, mouth: 0.6, lookX: 0.35, lookY: -0.55, flutter: 0.6, phase: t * 40, handL: [-0.66, 0.34 + 0.15 * Math.sin(t * 15), 0.3, 1] }} />
        <Cord pts={line(h, out(KNOT, p), t, -0.1)} />
        <Motes t={t} at={[x, 1.6, 6.5]} n={60} />
      </World>
    ),
  };
};

/* ================= O. tied to the bakery ================= */
const LOAF = std("#d98f45", 0.75), CRUST = std("#f1c27d", 0.8), REDW = std("#e5342c", 0.7);
const Bread: React.FC<{ at: V3; r?: number; s?: number }> = ({ at, r = 0, s = 1 }) => <group position={at} rotation={[0, 0, r]} scale={s}><mesh material={LOAF} rotation={[0, 0, Math.PI / 2]} castShadow><capsuleGeometry args={[0.075, 0.6, 8, 20]} /></mesh>{[-0.2, -0.07, 0.07, 0.2].map((x) => <mesh key={x} geometry={BALL} material={CRUST} position={[x, 0.055, 0.03]} rotation={[0, 0, 0.6]} scale={[0.05, 0.018, 0.045]} />)}</group>;
const shop = (t: number): Shot => {
  const a = t - S2, tug = ring(a - 0.22, 2.6, 4);
  const p: Bod = { c: [0.1 + 0.05 * Math.sin(t * 2.3), 2.42 + 0.04 * Math.sin(t * 3) - 0.08 * tug, 1.35], rz: 0.08 * Math.sin(t * 2.4) + 0.1 * tug, ry: -0.05, rx: 0.12 };
  const rail: V3 = [0.42, 0.98, 1.42];
  const b: Bod = { c: [-0.42, 0.98 * M, 1.35], ry: 0.55, rz: -0.06 - 0.06 * tug, k: K };
  const l = into(add3(rail, [-0.08, 0.02, 0.05]), b), r = into(add3(rail, [0.02, 0.12 + 0.1 * tug, 0.06]), b);
  const k = glide(t, S2, S3);
  return {
    c: near(kcam([lerp(0.45, 0.25, k), 1.8, lerp(5.95, 5.6, k)], [0.04, 1.4, 1.2], 45)), shake: handheld(t, 0.012, 0.1),
    look: { focus: [0.05, 2, 1.6], range: 2.4, blur: 1.8, bloom: 0.55 },
    body: (
      <World t={t} mood="noon" at={[0, 1.4, 1]} size={4.6} land={false}>
        <group position={[0, 1.4, 0]}><Wall t={t} /></group>
        <mesh geometry={BOX} material={STONE} position={[0, -0.05, 2]} scale={[12, 0.1, 6]} receiveShadow />
        <mesh geometry={BOX} material={SHUT} position={[0, 1.0, -0.02]} scale={[4.2, 2.1, 0.14]} receiveShadow castShadow />
        <mesh geometry={BOX} material={GLOWW} position={[0.1, 1.25, 0.06]} scale={[3.1, 1.15, 0.05]} />
        {Array.from({ length: 11 }).map((_, i) => <mesh key={i} geometry={BOX} material={i % 2 ? TRIM : REDW} position={[(i - 5) * 0.4, 2.08, 0.42]} rotation={[0.5, 0, 0]} scale={[0.4, 0.05, 1.05]} castShadow receiveShadow />)}
        {Array.from({ length: 11 }).map((_, i) => <mesh key={i} geometry={BALL} material={i % 2 ? TRIM : REDW} position={[(i - 5) * 0.4, 1.8, 0.88]} scale={[0.2, 0.13, 0.03]} castShadow />)}
        <mesh geometry={BOX} material={TRUNK} position={[0.7, 0.42, 1.0]} scale={[2.5, 0.84, 0.6]} castShadow receiveShadow />
        {Array.from({ length: 6 }).map((_, i) => <Bread key={i} at={[-0.2 + i * 0.36, 0.93 + 0.0 * i, 1.0]} r={0.15 * (i % 2 ? 1 : -1)} s={0.75} />)}
        <mesh geometry={CYL} material={BRASS} position={[0.7, 0.98, 1.42]} rotation={[0, 0, Math.PI / 2]} scale={[0.03, 2.5, 0.03]} castShadow />
        {[-0.45, 1.85].map((x) => <mesh key={x} geometry={CYL} material={BRASS} position={[x, 0.92, 1.36]} scale={[0.025, 0.14, 0.025]} />)}
        <Fruit t={t} b={b} who="baker" hat={BakerHat} pose={{ mouth: 0.45, lookX: 0.5, lookY: lerp(-0.4, 0.8, smooth(win(a, 0.3, 0.45))), handL: [l[0], l[1], l[2], 1], handR: [r[0], r[1], r[2], 1], squash: 1 - 0.05 * tug }} />
        <Fruit t={t} b={p} hat={<><Sash /><Toque /></>} pose={{ mouth: 0.75, lookX: -0.1, lookY: -0.3, handL: [-0.36, -0.36, 0.44, 1], handR: [0.4, -0.26, 0.44, 1], pedal: 0.3, phase: t * 14, flutter: 0.4 }} />
        <group position={out([0.02, -0.31, 0.5], p)} rotation={[0, 0, 0.14 + 0.08 * Math.sin(t * 2.4)]}><Bread at={[0, 0, 0]} s={1.15} /></group>
        <Cord pts={line(rail, out(KNOT, p), t, 0.1)} />
        <mesh material={REDC} position={rail} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.045, 0.02, 8, 20]} /></mesh>
        <Motes t={t} at={[0, 1.6, 2.4]} n={50} />
      </World>
    ),
  };
};
const GLOWW = std("#ffd58a", 0.4); GLOWW.emissive.set("#ffb545"); GLOWW.emissiveIntensity = 0.7;
const REDC = std("#ff2f3f", 0.6);

/* ================= P. asleep ================= */
const WL = std("#5a6fb8", 0.95), WL2 = std("#6d82cc", 0.95), QU = std("#ff8a5c", 0.95), QU2 = std("#ffd9a0", 0.95), PIL = std("#f4f1ff", 0.95), FLOORM = std("#7a5a4a", 0.8), MOONM = std("#fff6d8", 0.9), PANE = std("#1c2c74", 0.9);
MOONM.emissive.set("#fff1c0"); MOONM.emissiveIntensity = 1.6; PANE.emissive.set("#2a45b0"); PANE.emissiveIntensity = 0.55;
const asleep = (t: number): Shot => {
  const a = t - S3, br = Math.sin(t * 2.1);
  const p: Bod = { c: [0.18 + 0.05 * Math.sin(t * 1.1), 2.12 + 0.035 * br, 0.1], rz: 0.16 + 0.04 * Math.sin(t * 1.4), rx: 0.15, ry: -0.1 };
  const lem: Bod = { c: [-0.42, 0.92 + 0.012 * br, 0.05], rz: 0.62, rx: -0.45, k: K * 0.98 };
  const wrist: V3 = [0.42, 0.95 + 0.012 * br, 0.62];
  const g = into(wrist, lem);
  const k = glide(t, S3, FINAL);
  return {
    c: near(kcam(lerpV([0.55, 1.75, 4.5], [0.4, 1.72, 4.15], k), [0.06, 1.42, 0], 45)), shake: handheld(t, 0.008),
    look: { focus: [0, 1.5, 0.3], range: 2.2, blur: 1.6, bloom: 0.85, threshold: 0.8, ao: 2 },
    expo: 1.15,
    body: (
      <World t={t} mood="night" at={[0, 1.2, 0]} size={4} land={false}>
        <pointLight position={[-1.6, 1.6, 0.9]} intensity={9} distance={6} color="#ffb35c" />
        <pointLight position={[0.9, 2.3, 2.2]} intensity={5} distance={5} color="#ffd9b0" />
        <mesh geometry={BOX} material={WL} position={[0, 1.7, -1.6]} scale={[8, 4.4, 0.2]} receiveShadow />
        {Array.from({ length: 13 }).map((_, i) => <mesh key={i} geometry={BOX} material={WL2} position={[-3 + i * 0.5, 1.7, -1.495]} scale={[0.12, 4.4, 0.02]} receiveShadow />)}
        <mesh geometry={BOX} material={FLOORM} position={[0, -0.05, 0]} scale={[8, 0.1, 6]} receiveShadow />
        <group position={[-0.95, 2.35, -1.45]}><mesh geometry={BOX} material={TRIM} scale={[1.1, 1.3, 0.08]} castShadow /><mesh geometry={BOX} material={PANE} position={[0, 0, 0.03]} scale={[0.94, 1.14, 0.06]} /><mesh geometry={BALL} material={MOONM} position={[0.2, 0.2, 0.06]} scale={[0.2, 0.2, 0.02]} />{Array.from({ length: 9 }).map((_, i) => <mesh key={i} geometry={BALL} material={MOONM} position={[(hash(i) - 0.5) * 0.85, (hash(i + 20) - 0.5) * 1.0, 0.062]} scale={0.007 + 0.006 * hash(i + 9)} />)}<mesh geometry={BOX} material={TRIM} position={[0, 0, 0.08]} scale={[0.04, 1.14, 0.03]} /><mesh geometry={BOX} material={TRIM} position={[0, 0, 0.08]} scale={[0.94, 0.04, 0.03]} /></group>
        <mesh geometry={BOX} material={TRUNK} position={[0, 0.3, -0.05]} scale={[2.9, 0.3, 1.5]} castShadow receiveShadow />
        <mesh geometry={BOX} material={TRUNK} position={[-1.45, 0.75, -0.05]} scale={[0.12, 1.3, 1.55]} castShadow receiveShadow />
        <mesh material={PIL} position={[0, 0.5, -0.05]} castShadow receiveShadow><capsuleGeometry args={[0.01, 0.01, 2, 6]} /></mesh>
        <mesh geometry={BOX} material={PIL} position={[0.02, 0.52, -0.05]} scale={[2.78, 0.16, 1.42]} castShadow receiveShadow />
        <mesh geometry={BALL} material={PIL} position={[-0.95, 0.72, -0.1]} rotation={[0, 0, -0.5]} scale={[0.42, 0.16, 0.5]} castShadow receiveShadow />
        <Fruit t={t} b={lem} who="lemon" blinks={false} pose={{ blink: 1, mouth: 0.22 + 0.1 * br, squash: 1 + 0.02 * br, handR: [g[0], g[1], g[2], 1], handL: [-0.55, -0.2, 0.42, 1], tuck: 0.6 }} />
        <mesh geometry={BALL} material={QU} position={[0.42, 0.66, -0.02]} scale={[1.08, 0.36 + 0.012 * br, 0.78]} castShadow receiveShadow />
        {Array.from({ length: 5 }).map((_, i) => <mesh key={i} geometry={BALL} material={QU2} position={[0.0 + i * 0.27, 0.86 - 0.02 * (i - 2) ** 2, 0.45 - 0.02 * i]} scale={[0.07, 0.05, 0.07]} castShadow />)}
        <Fruit t={t} b={p} blinks={false} hat={<><Sash /><group position={[0.02, 0.42, 0]} rotation={[0, 0, -0.35]}><mesh material={QU} position={[0, 0.17, 0]} castShadow><coneGeometry args={[0.27, 0.5, 28]} /></mesh><mesh geometry={CYL} material={PIL} position={[0, -0.05, 0]} scale={[0.3, 0.09, 0.3]} castShadow /><mesh geometry={BALL} material={PIL} position={[0.0, 0.44, 0]} scale={0.075} castShadow /></group></>} pose={{ blink: 1, mouth: 0.18 + 0.1 * Math.sin(t * 2.1 + 1), squash: 1 + 0.02 * Math.sin(t * 2.1 + 1), tuck: 0.35, handL: [-0.62, -0.26, 0.3, 1], handR: [0.62, -0.26, 0.3, 1] }} />
        <Cord pts={line(wrist, out(KNOT, p), t, 0.22, 0.02)} />
        <mesh material={REDC} position={add3(wrist, [0.0, 0.0, 0])} rotation={[Math.PI / 2, 0.3, 0]}><torusGeometry args={[0.075, 0.014, 8, 24]} /></mesh>
        <group position={[-1.75, 0, 0.35]}><mesh geometry={BOX} material={TRUNK} position={[0, 0.45, 0]} scale={[0.5, 0.9, 0.5]} castShadow receiveShadow /><mesh geometry={CYL} material={BRASS} position={[0, 1.02, 0]} scale={[0.03, 0.25, 0.03]} /><mesh material={GLOWW} position={[0, 1.28, 0]}><coneGeometry args={[0.24, 0.3, 24, 1, true]} /></mesh><Glow at={[0, 1.2, 0.1]} s={1.5} color="#ff9f45" k={0.6} /></group>
        <Motes t={t} at={[0, 1.7, 1]} n={50} color="#cfdcff" rise={0.08} />
        <group visible={a >= 0} />
      </World>
    ),
  };
};

/* ================= Q. your turn ================= */
const unproj = (px: number, py: number, d: number, c: Cam): V3 => {
  const f: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]]; const l = Math.hypot(...f); const n: V3 = [f[0] / l, f[1] / l, f[2] / l];
  const r0: V3 = [-n[2], 0, n[0]], rl = Math.hypot(...r0), r: V3 = [r0[0] / rl, 0, r0[2] / rl];
  const u: V3 = [r[1] * n[2] - r[2] * n[1], r[2] * n[0] - r[0] * n[2], r[0] * n[1] - r[1] * n[0]];
  const hh = Math.tan((c.fov * Math.PI) / 360) * d, x = ((px / 540 - 1) * hh * 1080) / 1920, y = (1 - py / 960) * hh;
  return [c.pos[0] + n[0] * d + r[0] * x + u[0] * y, c.pos[1] + n[1] * d + r[1] * x + u[1] * y, c.pos[2] + n[2] * d + r[2] * x + u[2] * y];
};
const final = (t: number): Shot => {
  const a = t - FINAL, o = t - OPEN, lv = Math.max(0, t - LEAVE);
  const k = glide(t, FINAL, DUR);
  const c = near(kcam(lerpV([0.1, 1.3, 7.75], [0.02, 1.42, 7.3], k), [0.0, 2.02, 4.4], 45));
  const up = 2.4 * lv * lv;
  const p: Bod = { c: [-0.16 + 0.06 * Math.sin(t * 1.7), 2.5 + 0.05 * Math.sin(t * 2.6) + 0.1 * smooth(win(o, 0, 0.6)) + up, 4.55], rx: 0.3, rz: 0.07 * Math.sin(t * 1.9) + 0.05, ry: 0.06 };
  const hand = unproj(300, 1230, 2.0, c);
  const swing = spring01(o, 0.62, 0.72);
  const goal = unproj(880 + 24 * Math.sin(o * 3.2) * Math.exp(-o * 0.5), 1030 + 16 * Math.sin(o * 4.1) - 900 * lv * lv, lerp(1.9, 1.45, smooth(win(o, 0.1, 1.2))), c);
  const end = o < 0 ? hand : lerpV(hand, goal, clamp01(swing) < 1 ? swing : swing);
  const arcY = o > 0 ? -0.12 * Math.sin(Math.PI * clamp01(o / 0.5)) : 0;
  const e: V3 = [end[0], end[1] + arcY, end[2]];
  const op = smooth(win(o, -0.04, 0.14));
  const kn = out(KNOT, p);
  const pts: V3[] = Array.from({ length: 13 }).map((_, i) => { const u = i / 12, s = Math.sin(Math.PI * u), w = 0.05 * s * (0.4 + clamp01(o)); return [lerp(e[0], kn[0], u) + w * Math.sin(u * 8 - t * 4) - 0.09 * s * clamp01(o), lerp(e[1], kn[1], u ** 0.9), lerp(e[2], kn[2], u) + w * Math.cos(u * 7 - t * 3)]; });
  const wow = smooth(win(lv, 0.1, 0.3));
  const tail = unproj(0, 0, 1, c); void tail;
  return {
    c, shake: handheld(t, 0.01, 0.05),
    look: { focus: o > 0.25 ? e : p.c, range: 2.4, blur: 1.4, bloom: 0.8, threshold: 0.92 },
    body: (
      <World t={t} mood="gold" at={[0, 2, 4]} size={5.5}>
        <TownSet t={t} mood="gold" lit={1} />
        <Fruit t={t} b={p} hat={<Sash />} blinks={false} pose={{ blink: Math.max(bump(a, 0.4, 0.55, 0.06, 0.06), bump(o, 1.0, 1.15, 0.06, 0.06)), mouth: lerp(0.55 + 0.05 * Math.sin(t * 3), 0.9, wow), fear: wow, lookX: lerp(0.0, 0.5, bump(o, 0.12, 0.9, 0.12, 0.15)), lookY: -0.6, handL: [-0.6, lerp(-0.1, 0.42, wow) + 0.05 * Math.sin(t * 2), 0.42, 1], handR: [0.6, lerp(-0.08, 0.42, wow) + 0.05 * Math.sin(t * 2 + 1), 0.42, 1], pedal: 0.25, phase: t * 12, flutter: 0.5 }} />
        <Cord pts={pts} r={0.013} />
        {/* the end is tied in a loop you could hook a finger through */}
        <group position={e} rotation={[0.2, 0.5 * Math.sin(t * 2.4), 0.25 * Math.sin(t * 3)]} visible={o > 0}><mesh material={REDC} position={[0, -0.055, 0]} scale={[0.8, 1.15, 1]} castShadow><torusGeometry args={[0.045, 0.011, 10, 32]} /></mesh><mesh geometry={BALL} material={REDC} scale={0.02} /></group>
        {/* a friend's hand, close to us */}
        <group position={add3(hand, [-0.02 - 0.05 * op, -0.03 - 0.45 * smooth(win(o, 0.5, 1.1)), 0])} rotation={[0, 0.25, -0.25 - 0.25 * op]} scale={0.82}>
          <mesh geometry={BALL} material={HATS.WHITE} scale={[0.095, 0.105, 0.085]} castShadow />
          <mesh material={ARM} position={[-0.16, -0.32, 0.03]} rotation={[0, 0, -0.45]} castShadow><capsuleGeometry args={[0.034, 0.6, 6, 16]} /></mesh>
          <mesh geometry={CYL} material={HATS.WHITE} position={[-0.035, -0.09, 0]} rotation={[0, 0, -0.4]} scale={[0.07, 0.035, 0.07]} />
          {[0, 1, 2, 3].map((i) => <group key={i} position={[0.05, 0.06 - i * 0.042, 0.03]} rotation={[0.1, lerp(-0.4, 0.5, op), lerp(-0.1, 1.15 - i * 0.3, op)]}><mesh material={HATS.WHITE} position={[lerp(0.02, 0.07, op), 0, lerp(0.05, 0.0, op)]} rotation={[lerp(1.57, 0, op), 0, lerp(0, 1.57, op)]} castShadow><capsuleGeometry args={[0.024, 0.08, 6, 12]} /></mesh></group>)}
          <mesh material={HATS.WHITE} position={[0.02, 0.11, 0.05]} rotation={[0.5, 0, lerp(-0.9, 0.3, op)]} castShadow><capsuleGeometry args={[0.027, 0.07, 6, 12]} /></mesh>
        </group>
        <Glow at={[2.4, 4.0, -9]} s={9} color="#ffb35c" k={0.6} />
        <Motes t={t} at={[0, 2.2, 0.6]} n={130} />
        <group visible={a >= 0} />
      </World>
    ),
  };
};
const ARM = std("#2b2026", 0.55);

export const shot = (t: number): Shot => {
  if (t < RISE) return hook(t);
  if (t < GOT) return rise(t);
  if (t < G1) return got(t);
  if (t < G2) return grab(t, 2, G1, C1, G2);
  if (t < G3) return grab(t, 3, G2, C2, G3);
  if (t < TOWN) return grab(t, 4, G3, C3, TOWN);
  if (t < LETGO) return town(t);
  if (t < NOBODY) return letgo(t);
  if (t < TIGHT) return dive(t);
  if (t < HAUL) return tight(t);
  if (t < DOWN) return haul(t);
  if (t < HOME) return down(t);
  if (t < S1) return home(t);
  if (t < S2) return school(t);
  if (t < S3) return shop(t);
  if (t < FINAL) return asleep(t);
  return final(t);
};
export const FloatScene: React.FC<{ t: number }> = ({ t }) => {
  const v = shot(t);
  const l = v.look ?? {};
  return <><Exposure value={v.expo ?? 0.95} /><CameraRig c={v.c} shake={v.shake ?? [0, 0, 0]} />{v.body}<Look key={`${l.focus ? 1 : 0}${l.ao === 0 ? 0 : 1}`} {...l} /></>;
};
void RUNNERS; void dart; void GREEN; void POT; void TILE; void hit;
