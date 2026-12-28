/* BALL: the town that hangs from balloons, its sky, and the meadow it never knew about.
 * Town metres: the square is y = 0, radius 6.9, the gate looks to +z at z = 6.2. Y = how high it hangs over the clouds. */
import React from "react";
import * as THREE from "three";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { ring, wobble } from "../kit/motion";
import { AirPuffs, BEAD, BUSH, BUSHLET, Baked, CLOUDS, CUBE, FLOWERS, Fill, LOG, Light, Many, Mood, NOA, ORB, ROOFS, SHUT, SKYDAY, STONE, TUBE, Toy, Toys, WALLS, bev, cloudM, grid, house, icoG, lampPost, mold, once, rgb, tf, tree, tuft, villageG, birdG } from "../list/outside";
import { skin } from "../tall/cast";
import { MAXB, alive, pops } from "./timeline";

const PI = Math.PI, TAU = PI * 2;
export const GATE_Z = 6.2;
/* ================================================================== the sky, from noon to the edge of space */
const mixC = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const HIGH: Mood = { ...SKYDAY, zen: "#02040f", mid: "#0a1c52", hor: "#4f8fe0", glow: "#ffe6b0", stars: 1, col: "#dfe8ff", kI: 2.3, sky: "#7f9ee8", gnd: "#8fb4e8", hI: 0.8, fog: "#3a6cc0", fd: 0.004, rim: "#6a8ad0", ca: "#101a40", cb: "#0a1230" };
const DAYS: Mood = { ...SKYDAY, fd: 0.0036, fog: "#8fc0ea" };
const mood = (k: number): Mood => { if (k <= 0) return DAYS; const A = DAYS, B = HIGH, C = (q: "zen" | "mid" | "hor" | "glow" | "col" | "sky" | "gnd" | "fog" | "rim" | "ca" | "cb") => mixC(A[q], B[q], k), n = (q: "stars" | "kI" | "hI" | "fd") => lerp(A[q], B[q], q === "stars" ? smooth(clamp01(k * 1.6 - 0.6)) : k); return { ...A, zen: C("zen"), mid: C("mid"), hor: C("hor"), glow: C("glow"), col: C("col"), sky: C("sky"), gnd: C("gnd"), fog: C("fog"), rim: C("rim"), ca: C("ca"), cb: C("cb"), stars: n("stars"), kI: n("kI"), hI: n("hI"), fd: n("fd") }; };
/** loose clouds that the town passes on its way up and down */
const LOOSE = Array.from({ length: 34 }).map((_, i) => { const a = i * 2.4 + hash(i), r = 13 + 26 * hash(i * 3 + 1), y = 1 + 52 * hash(i * 5 + 2); return Array.from({ length: 5 }).map((__, j) => ({ p: [r * Math.sin(a) + (j - 2) * 1.7, y + 0.6 * hash(i + j * 3) - 0.35 * Math.abs(j - 2), r * Math.cos(a) + 1.4 * (hash(j + i * 7) - 0.5)] as V3, s: 1.7 - 0.35 * Math.abs(j - 2) + 0.5 * hash(i * 3 + j) })); }).flat().filter((c) => !(c.p[2] > 3 && Math.abs(c.p[0]) < 13));
const Heaven: React.FC<{ t: number; Y: number; k: number; size: number; at: V3 }> = ({ t, Y, k, size, at }) => {
  const L = CLOUDS(), lay = (lod: number): Fill => (set) => { L.forEach((c, i) => { const r = Math.hypot(c.p[0], c.p[2]), l = r < 5 ? 0 : r < 22 ? 1 : 2; if (l === lod) set(tf([c.p[0] + (r > 7 ? 0.05 * t : 0), c.p[1] + 0.02 * Math.sin(t * 0.8 + i), c.p[2]], c.s, [0, c.r + 0.02 * t, 0]), NOA, NOA); }); if (lod === 1) LOOSE.forEach((c, i) => set(tf([c.p[0] + 0.12 * t, c.p[1], c.p[2]], [c.s, c.s * 0.72, c.s], [0, i, 0]), NOA, NOA)); };
  return <><Light t={t} m={mood(k)} lit={k > 0.3 ? 1 : 0} size={size} at={[at[0], at[1] + Y, at[2]]} /><Baked g={villageG} two cast={false} />{[0, 1, 2].map((l) => <Many key={l} g={icoG[l]} mat={cloudM()} max={1100} cast={false} fill={lay(l)} />)}
    <Toys g={birdG()} max={14} cast={false} fill={(set) => { if (k > 0.25) return; for (let i = 0; i < 13; i++) { const s = i ? (i % 2 ? 1 : -1) : 0, j = Math.ceil(i / 2); set(tf([-10 + t * 1.1 + s * j * 0.75, 11.5 + 0.08 * Math.sin(t * 3 + i), -16 + j * 0.6], 2.6, [0, 2.4, 0]), [0, t * 7 + i * 0.6, 1, 0], NOA); } }} /></>;
};

/* ================================================================== the town */
const R0 = 6.9, RING = Array.from({ length: 7 }).map((_, j) => { const a = ((-111 + 37 * j) * PI) / 180, r = 5.35; return { a, x: r * Math.sin(a), z: -r * Math.cos(a), ry: -a, seed: 41 + j * 3, fl: [1, 2, 2, 3, 2, 2, 1][j] }; });
const rimR = (a: number) => R0 * (1 + 0.035 * Math.sin(a * 5 + 1) + 0.025 * Math.sin(a * 11));
const ROOT: V3[] = Array.from({ length: 12 }).map((_, i) => { const a = i * 2.4; return [Math.sin(a), hash(i), Math.cos(a)]; });
const townG = mold((m) => {
  m.at(tf()); // the slab: cobbles, a grass rim, earth and rock underneath
  m.add(grid(72, 12, (u, v) => { const a = -u * TAU, r = v * 4.35; return [r * Math.sin(a), 0.004, r * Math.cos(a)]; }, true), tf(), "#c9b091", 14);
  m.add(grid(90, 6, (u, v) => { const a = -u * TAU, r = lerp(4.3, rimR(a), v); return [r * Math.sin(a), 0.03 * Math.sin(PI * v) - 0.10 * v ** 6, r * Math.cos(a)]; }, true), tf(), "#6fa045", 3);
  m.add(grid(2, 10, (u, v) => [(u - 0.5) * 1.7, 0.036, lerp(4.0, 6.75, v)], true), tf(), "#c9b091", 14);
  const under = (a: number, v: number): V3 => { const n = 0.5 * Math.sin(a * 7 + v * 5) + 0.35 * Math.sin(a * 13 - v * 9) + 0.3 * Math.sin(a * 3 + v * 13), r = rimR(a) * (1 - v ** 1.5) ** 0.72 * (1 + 0.10 * n * Math.min(1, v * 5)); return [r * Math.sin(a), -0.10 - 4.6 * v + 0.35 * n * v, r * Math.cos(a)]; };
  m.add(grid(90, 5, (u, v) => under(u * TAU, v * 0.13), true), tf(), "#8a5a38", 15, 3); m.add(grid(90, 22, (u, v) => under(u * TAU, 0.13 + v * 0.87), true), tf(), "#a08470", 15, 5);
  for (let i = 0; i < 70; i++) { const a = i * 2.4, p = under(a, 0.015); tuft(m, [p[0] * 0.995, p[1] + 0.03, p[2] * 0.995], 0.12, 7, i, 0.15); }
  m.add(BEAD, tf([0, -4.62, 0], [0.55, 0.42, 0.55]), "#8e7462", 15, 5);
  ROOT.forEach(([x, h, z], i) => { const a = i * 2.4, p = under(a, 0.10), q: V3 = [p[0] * 1.02, p[1] - 0.5 - 0.7 * h, p[2] * 1.02]; m.bar(p, q, 0.05, "#6b4630"); m.bar(q, [q[0] * 0.98 + 0.12 * x, q[1] - 0.5, q[2] * 0.98 + 0.1 * z], 0.03, "#6b4630"); });
  RING.forEach((h, j) => house(m, { x: h.x, z: h.z, ry: h.ry, w: 2.35, d: 1.9, fl: h.fl, wall: WALLS[(j * 3 + 1) % 10], roof: ROOFS[j % 5], shut: SHUT[j % 6], timber: j % 2 === 0, front: j % 3 === 1, seed: h.seed, lod: 1, lights: 0.8 })); m.at(tf());
  lampPost(m, -2.9, 1.6, 0, 2.3); lampPost(m, 2.9, 1.6, 0, 2.3); m.at(tf());
  // the fence round the open side and the gate with its sign
  const post = (a: number): V3 => [6.35 * Math.sin(a), 0, 6.35 * Math.cos(a)];
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = s * (0.24 + i * 0.105), p = post(a), q = post(a + s * 0.105); m.add(bev(0.09, 0.62, 0.05, 0.02), tf([p[0], 0.33, p[2]], 1, [0, a, 0]), "#efe4cf"); if (i < 8) for (const y of [0.24, 0.46]) m.bar([p[0], y, p[2]], [q[0], y, q[2]], 0.022, "#e2d2b4"); }
  for (const s of [-1, 1]) { m.add(bev(0.22, 2.3, 0.22, 0.03), tf([s * 1.15, 1.15, GATE_Z]), STONE, 5, 3); m.add(ORB, tf([s * 1.15, 2.38, GATE_Z], [0.15, 0.15, 0.15]), "#d8a23c"); }
  // a little well in the middle of nothing, flower beds
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const a = s * (0.32 + 0.95 * hash(i * 3 + s)), r = 4.6 + 1.4 * hash(i * 7), p: V3 = [r * Math.sin(a), 0, r * Math.cos(a)]; tuft(m, [p[0], 0.05, p[2]], 0.1, 6, i, 0.14); m.add(BEAD, tf([p[0], 0.19 + 0.06 * hash(i), p[2]], 0.05), FLOWERS[i % 5]); }
  for (const [x, z, s] of [[-4.6, 3.3, 0.72], [4.7, 3.2, 0.78]]) tree(m, x, 0, z, s, x + 9);
  m.at(tf()); // rope hooks
  RING.forEach((h, j) => { const y = topY(j); m.bar([h.x, y - 0.5, h.z], [h.x, y + 0.12, h.z], 0.05, "#4a3226"); });
});
const topY = (j: number) => 1.9 + ([1, 2, 2, 3, 2, 2, 1][j] - 1) * 1.55 + 1.35 + 0.05;
const HOOKS: V3[] = [...RING.map((h, j) => [h.x, topY(j) + 0.1, h.z] as V3), [-1.15, 2.5, GATE_Z], [1.15, 2.5, GATE_Z], [-2.9, 2.35, 1.6], [2.9, 2.35, 1.6]];
const signT = once(() => { const c = document.createElement("canvas"); c.width = 1024; c.height = 256; const g = c.getContext("2d")!; g.fillStyle = "#f6ecd6"; g.fillRect(0, 0, 1024, 256); g.strokeStyle = "#c8262c"; g.lineWidth = 16; g.strokeRect(14, 14, 996, 228); g.fillStyle = "#3a1c14"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 104px Inter, sans-serif"; g.fillText("LOFTY · POP. 99", 512, 134); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
const signM = once(() => skin("#ffffff", { map: signT(), r: 0.8, fill: 0.16 })), PLANE = new THREE.PlaneGeometry(1, 1), PLANK = new THREE.BoxGeometry(2.3, 0.62, 0.12), beamM = skin("#8a5a38", { r: 0.7 });

/* ---- balloons: a cloud of them, each on its own string ---- */
const COLS = ["#f0263a", "#ffb020", "#2f8fff", "#ff5fa0", "#30c060", "#a050e8", "#ff7a1a", "#ffe04a"];
const oneG = once(() => { const T = new Toy(), p: THREE.Vector2[] = []; for (let i = 0; i <= 18; i++) { const a = (i / 18) * PI, y = -Math.cos(a); p.push(new THREE.Vector2(Math.max(0.001, Math.sin(a) * (1 + 0.12 * y)), y < 0 ? y * 1.28 : y * 1.02)); } return T.add(new THREE.LatheGeometry(p, 22), tf([0, 1.3, 0]), "#ffffff", [1, 0, 0.95, 0]).add(new THREE.ConeGeometry(0.12, 0.16, 10), tf([0, 0.0, 0]), "#ffffff", [1, 0, 0.6, 0]).geo(); });
const stringG = once(() => new Toy().add(LOG, tf([0, 0.5, 0], [1, 1, 1]), "#f4ecd8", [0, 0, 0.1, 0]).geo()), scrapG = once(() => new Toy().add(grid(3, 3, (u, v) => [(u - 0.5) * (1 - 0.4 * v), v - 0.5, 0.25 * Math.sin(u * 5) * v]), tf(), "#ffffff", [1, 0, 0.7, 0]).geo());
const BR = 0.92;
/** where balloon i hangs (its knot), in town metres */
export const slot = (i: number, t: number): V3 => { const g = (i + 0.5) / 99, k = Math.cbrt(g), y = 1 - 2 * ((i * 0.4142136 + 0.31) % 1), a = i * 2.39996, q = Math.sqrt(1 - y * y), w = 0.10; return [5.0 * k * q * Math.cos(a) + w * wobble(t, 0.7, i), 11.9 + 3.9 * k * y + (k > 1 ? 1.6 * (k - 1) : 0) + 0.5 * w * wobble(t, 0.6, i + 500), -0.4 + 4.5 * k * q * Math.sin(a) + w * wobble(t, 0.65, i + 900)]; };
const up = new THREE.Vector3(0, 1, 0);
export const Balloons: React.FC<{ t: number; jolt?: number; at?: (i: number, t: number) => number }> = ({ t, jolt = 0, at = alive }) => {
  const list = Array.from({ length: MAXB }).map((_, i) => ({ i, k: at(i, t), p: slot(i, t) }));
  return <>
    <Toys g={oneG()} max={MAXB} fill={(set) => { for (const { i, k, p } of list) if (k > 0.01) set(tf([p[0], p[1] - 0.25 * jolt, p[2]], [BR * k, BR * k * (1 + 0.06 * jolt), BR * k], [0.10 * wobble(t, 0.8, i + 50), i, 0.10 * wobble(t, 0.7, i + 70)]), NOA, rgb(COLS[(i * 5 + (i >> 3)) % 8])); }} />
    <Toys g={stringG()} max={MAXB} cast={false} fill={(set) => { const M = new THREE.Matrix4(), q = new THREE.Quaternion(); for (const { i, k, p } of list) if (k > 0.3 && i < 220) { const h = HOOKS[(i * 7) % HOOKS.length], d = new THREE.Vector3(p[0] - h[0], p[1] - 0.25 * jolt - h[1], p[2] - h[2]), L = d.length(); M.compose(new THREE.Vector3(...h), q.setFromUnitVectors(up, d.divideScalar(L)), new THREE.Vector3(0.011, L, 0.011)); set(M, NOA, NOA); } }} />
    <Toys g={scrapG()} max={900} cast={false} fill={(set) => { for (const { i, p } of list) for (const d of pops(i)) { const a = t - d; if (a < 0 || a > 0.75) continue; const n = i % 2 ? 7 : 5; for (let j = 0; j < n; j++) { const th = j * 2.4 + i, el = hash(i * 3 + j) * 2 - 0.8, v = 1 - Math.exp(-a * 9), R = BR * (0.9 + 1.7 * v * (0.6 + 0.6 * hash(j + i * 7))), s = 0.55 * (1 - smooth((a - 0.35) / 0.4)); set(tf([p[0] + R * Math.cos(th), p[1] + 1.2 + R * el * 0.8 - 4.5 * a * a, p[2] + R * Math.sin(th)], s, [a * 9 + j, th, a * 7 + i]), NOA, rgb(COLS[(i * 5 + (i >> 3)) % 8])); } } }} />
    <AirPuffs max={60} list={list.flatMap(({ i, p }) => pops(i).filter((d) => t >= d && t < d + 0.22).slice(0, 1).map((d) => { const u = (t - d) / 0.22; return { p: [p[0], p[1] + 1.2, p[2]] as V3, s: BR * (0.7 + 0.8 * u), o: 0.55 * (1 - u), c: "#fff6e8", r: i }; })).slice(0, 60)} />
  </>;
};

/* ================================================================== the ground */
const hillY = (x: number, z: number) => { const r = Math.hypot(x, z), k = smooth((r - 15) / 40); return -0.14 + 0.05 * Math.sin(x * 0.9) * Math.sin(z * 0.8) * smooth((r - 7) / 4) + k * (2.6 + 2.6 * Math.sin(x * 0.07 + 1) * Math.sin(z * 0.06 + 2) + 1.2 * Math.sin(x * 0.15 + z * 0.1)); };
const BLADE = new THREE.ConeGeometry(1, 1, 4);
const meadow = (hole: boolean) => mold((m) => {
  m.at(tf());
  if (hole) { // the shape of the town, pressed into the field
    const rr = (a: number) => rimR(a) * 1.02; m.add(grid(140, 60, (u, v) => { const a = -u * TAU, r = lerp(rr(a), 120, v ** 2.2), x = r * Math.sin(a), z = r * Math.cos(a); return [x, hillY(x, z), z]; }, true), tf(), "#77ad48", 3);
    m.add(grid(140, 6, (u, v) => { const a = -u * TAU, r = rr(a) * (1 - 0.02 * v); return [r * Math.sin(a), lerp(hillY(r * Math.sin(a), r * Math.cos(a)), -3, v), r * Math.cos(a)]; }), tf(), "#8a5a38", 15, 3);
    for (let i = 0; i < 120; i++) { const a = i * 2.4, q = rr(a) + 0.10 + 0.25 * hash(i); m.add(BEAD, tf([q * Math.sin(a), -0.08, q * Math.cos(a)], 0.025 + 0.045 * hash(i * 3)), "#7a4e30"); }
  } else m.add(grid(110, 110, (u, v) => { const x = 95 * (u * 2 - 1) * Math.abs(u * 2 - 1) ** 0.6, z = -95 * (v * 2 - 1) * Math.abs(v * 2 - 1) ** 0.6; return [x, hillY(x, z), z]; }), tf(), "#77ad48", 3);
  for (let i = 0; i < 90; i++) { const a = i * 2.4, r = 13 + 55 * hash(i * 3), x = r * Math.sin(a), z = r * Math.cos(a); if (z > 5 && Math.abs(x) < 7) continue; tree(m, x, hillY(x, z), z, 1.3 + 1.1 * hash(i), i, i % 4 === 0, r > 26); } m.at(tf());
  for (let i = 0; i < 1500; i++) { const x = 20 * (hash(i * 3.1) - 0.5), z = 6.8 + 9 * hash(i * 5.7) ** 1.3, y = hillY(x, z); for (let j = 0; j < 4; j++) { const a = j * 1.7 + i, h = 0.09 + 0.12 * hash(i * 3 + j); m.add(BLADE, tf([x + 0.03 * Math.cos(a), y + h / 2, z + 0.03 * Math.sin(a)], [0.013, h, 0.006], [0.35 * Math.sin(a), a, 0.35 * Math.cos(a)]), ["#6fae3c", "#83c04a", "#5c9a36"][(i + j) % 3]); } }
  for (let i = 0; i < 420; i++) { const x = 18 * (hash(i * 3.7 + 1) - 0.5), z = 6.95 + 9 * hash(i * 5.1 + 2) ** 1.2, y = hillY(x, z); if (i % 2) { const h = 0.16 + 0.16 * hash(i * 9); m.bar([x, y, z], [x + 0.02, y + h, z], 0.007, "#4f8a3c"); const c = FLOWERS[i % 5]; for (let j = 0; j < 5; j++) m.add(BEAD, tf([x + 0.02 + 0.035 * Math.cos(j * 1.257), y + h, z + 0.035 * Math.sin(j * 1.257)], [0.026, 0.014, 0.026]), c); m.add(BEAD, tf([x + 0.02, y + h + 0.01, z], 0.02), "#ffd84a"); } }
  for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 9 + 9 * hash(i), x = r * Math.sin(a), z = r * Math.cos(a); if (z > 6 && Math.abs(x) < 4.5) continue; m.add(BUSH[i % 3], tf([x, hillY(x, z) + 0.2, z], 0.3 + 0.35 * hash(i * 3)), "#5b9446", 7, 0, 0.9); }
  void BUSHLET; void TUBE; void CUBE;
}), meadowG = meadow(false), holeG = meadow(true);
const DAYLOW: Mood = { ...SKYDAY, fog: "#cfe6ee", fd: 0.007, gnd: "#9ac46a", cover: 0.25 };
export type TownP = { t: number; Y: number; dark?: number; ground?: boolean; hole?: boolean; size?: number; at?: V3; tilt?: V3; jolt?: number; bal?: boolean; sign?: boolean; children?: React.ReactNode; world?: React.ReactNode };
export const Town: React.FC<TownP> = ({ t, Y, dark = 0, ground, hole, size = 9, at = [0, 1, 1], tilt = [0, 0, 0], jolt = 0, bal = true, sign = true, children, world }) => <>
  {ground ? <><Light t={t} m={DAYLOW} lit={0} size={size} at={[at[0], at[1] + Math.min(Y, 2), at[2]]} /><Baked g={hole ? holeG : meadowG} two cast={false} /></> : <Heaven t={t} Y={Y} k={dark} size={size} at={at} />}
  <group position={[0, Y, 0]} rotation={tilt}><Baked g={townG} two />{sign && <><mesh geometry={PLANK} material={beamM} position={[0, 2.14, GATE_Z]} castShadow /><mesh geometry={PLANE} material={signM()} position={[0, 2.14, GATE_Z + 0.09]} scale={[2.2, 0.55, 1]} /><mesh geometry={PLANE} material={signM()} position={[0, 2.14, GATE_Z - 0.09]} rotation={[0, PI, 0]} scale={[2.2, 0.55, 1]} /></>}{bal && <Balloons t={t} jolt={jolt} />}{children}</group>{world}
</>;
void ring;
