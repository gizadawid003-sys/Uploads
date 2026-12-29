/* SLIP: the ice cream truck (Clive at the hatch), Nan's cottage on the move, everything else that lets go of the hill, a chair, laces, shoes. */
import React from "react";
import * as THREE from "three";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { NOA, Toy, Toys, Baked, bev, mold, house, tf, once, rgb, grid, CUBE, TUBE, ORB, BEAD, BUSHLET, ROOFS, SHUT, FLOWERS, tuft } from "../list/outside";
import { Clive } from "../list/cast";
import { MID, Sweep, skin } from "../tall/cast";
import { Folk, Nan } from "../words/cast";
import { eul } from "../drag/cast";
import { DUR, houseZ, onLane, slope, truckZ } from "./timeline";
const PI = Math.PI, TAU = PI * 2;
const G1: [number, number, number, number] = [0, 0, 0.9, 0], G0: [number, number, number, number] = [0, 0, 0.35, 0];

/* ================================================================== the truck. Local: front = +z, hatch on -x, ground at 0 */
const signT = once(() => { const c = document.createElement("canvas"); c.width = 1024; c.height = 256; const g = c.getContext("2d")!; g.fillStyle = "#fff4de"; g.fillRect(0, 0, 1024, 256); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 150px Inter, sans-serif"; g.lineJoin = "round"; g.lineWidth = 26; g.strokeStyle = "#ffffff"; g.strokeText("MR SLIPPY", 512, 134); g.fillStyle = "#e8265e"; g.fillText("MR SLIPPY", 512, 134); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
const signM = once(() => skin("#ffffff", { map: signT(), r: 0.6, fill: 0.2 })), PLANE = new THREE.PlaneGeometry(1, 1), CONEG = new THREE.ConeGeometry(1, 1, 22), lampM = skin("#fff0b0", { r: 0.2, fill: 0.9, coat: 1 });
const truckG = once(() => {
  const T = new Toy(), P = "#ff5f94", C = "#fff1d6", M = "#36c9b0", D = "#27303f";
  T.add(bev(1.56, 0.62, 3.0, 0.12), tf([0, 0.58, 0]), P, G1); T.add(bev(1.52, 1.16, 2.12, 0.12), tf([0, 1.42, -0.42]), C, G1); T.add(bev(1.6, 0.10, 3.04, 0.04), tf([0, 0.87, 0]), M, G1); T.add(bev(1.62, 0.12, 2.26, 0.05), tf([0, 2.02, -0.42]), P, G1);
  T.add(bev(1.44, 0.98, 0.86, 0.16), tf([0, 1.30, 0.86], 1, [-0.10, 0, 0]), C, G1); T.add(bev(1.24, 0.56, 0.06, 0.03), tf([0, 1.42, 1.29], 1, [-0.14, 0, 0]), D, [0, 0, 1.4, 0]); for (const s of [-1, 1]) T.add(bev(0.05, 0.5, 0.5, 0.02), tf([s * 0.725, 1.42, 0.86]), D, [0, 0, 1.4, 0]);
  T.add(bev(1.62, 0.16, 0.12, 0.05), tf([0, 0.36, 1.53]), "#e9edf2", G1); T.add(bev(0.62, 0.2, 0.05, 0.02), tf([0, 0.62, 1.51]), D, G0); for (let i = 0; i < 4; i++) T.add(bev(0.58, 0.02, 0.02, 0.006), tf([0, 0.555 + i * 0.045, 1.54]), "#e9edf2", G1);
  for (const x of [-1, 1]) for (const z of [-0.98, 0.98]) { T.add(TUBE, tf([x * 0.74, 0.31, z], [0.31, 0.2, 0.31], [0, 0, PI / 2]), "#1c1c24", G0); T.add(TUBE, tf([x * 0.80, 0.31, z], [0.18, 0.12, 0.18], [0, 0, PI / 2]), "#e9edf2", G1); T.add(ORB, tf([x * 0.87, 0.31, z], 0.06), P, G1); T.add(new THREE.TorusGeometry(0.36, 0.05, 8, 20, PI), tf([x * 0.78, 0.31, z], 1, [0, PI / 2, 0]), C, G1); }
  // the hatch: a dark hole with a warm light, a shelf, a striped awning
  T.add(bev(0.08, 0.74, 1.12, 0.03), tf([-0.735, 1.44, -0.42]), "#5a2a3a", G0); T.add(bev(0.10, 0.06, 1.24, 0.02), tf([-0.74, 1.82, -0.42]), M, G1); T.add(bev(0.26, 0.05, 1.24, 0.02), tf([-0.86, 1.06, -0.42]), M, G1);
  for (let i = 0; i < 9; i++) { const z = -1.02 + i * 0.15; T.add(grid(4, 2, (u, v) => [-0.76 - 0.42 * u, 1.90 - 0.20 * u - 0.04 * Math.sin(PI * u), z + (v - 0.5) * 0.15]), tf(), i % 2 ? "#ffffff" : "#ff5f94", G0); T.add(BEAD, tf([-1.18, 1.69, z], [0.012, 0.05, 0.074]), i % 2 ? "#ffffff" : "#ff5f94", G0); }
  for (const s of [-1, 1]) T.bar([-0.76, 1.55, -0.42 + s * 0.62], [-1.16, 1.70, -0.42 + s * 0.62], 0.012, "#e9edf2", G1);
  T.add(bev(1.64, 0.44, 1.70, 0.05), tf([0, 2.17, -0.42]), "#e8265e", G1);
  // spots of sprinkles, and lollies painted on the far side
  for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1; T.add(BEAD, tf([s * 0.783, 0.42 + 0.36 * hash(i * 3), -1.35 + 2.7 * hash(i * 7)], [0.012, 0.05, 0.02], [hash(i) * 3, 0, 0]), ["#ffe04a", "#ffffff", "#36c9b0", "#2f8fff"][i % 4], G0); }
  // the giant cone on the roof
  T.add(CONEG, tf([0, 2.52, -0.5], [0.34, 0.95, 0.34], [PI, 0, 0]), "#d9963e", G0); for (let i = 0; i < 9; i++) for (const q of [-1, 1]) { const a = (i / 9) * TAU; T.bar([0.34 * Math.cos(a), 2.98, -0.5 + 0.34 * Math.sin(a)], [0.13 * Math.cos(a + q * 0.9), 2.42, -0.5 + 0.13 * Math.sin(a + q * 0.9)], 0.014, "#a9661e", G0); }
  T.add(new THREE.TorusGeometry(0.34, 0.06, 10, 28), tf([0, 2.99, -0.5], 1, [PI / 2, 0, 0]), "#ffd9e6", G1); T.add(ORB, tf([0, 3.16, -0.5], [0.40, 0.34, 0.40]), "#ff8fb8", G1); T.add(ORB, tf([0.03, 3.52, -0.5], [0.32, 0.29, 0.32]), "#fff4e0", G1); T.add(ORB, tf([0, 3.84, -0.48], 0.09), "#e0122e", [0, 0, 1.4, 0]); T.bar([0, 3.9, -0.48], [0.06, 4.08, -0.46], 0.012, "#3a6a2a", G0);
  for (let i = 0; i < 46; i++) { const a = i * 2.4, y = hash(i * 3), top = i % 2, R = top ? 0.32 : 0.40, q = Math.sqrt(1 - y * y); T.add(BEAD, tf([(top ? 0.03 : 0) + R * q * Math.cos(a), (top ? 3.52 + 0.29 * y : 3.16 + 0.34 * y), -0.5 + R * q * Math.sin(a)], [0.012, 0.034, 0.012], [a, 0, i]), ["#2f8fff", "#ffe04a", "#36c9b0", "#e8265e"][i % 4], G1); }
  return T.geo();
});
export const Truck: React.FC<{ t: number; at: V3; ry?: number; rx?: number; sq?: number }> = ({ t, at, ry = 0, rx = 0, sq = 1 }) => (
  <group position={at} rotation={[rx, 0, 0]}><group rotation={[0, ry, 0]} scale={[1, sq, 1]}>
    <Toys g={truckG()} max={1} fill={(set) => set(tf(), NOA, NOA)} />
    {[-1, 1].map((s) => <React.Fragment key={s}><mesh geometry={MID} material={lampM} position={[s * 0.54, 0.62, 1.50]} scale={[0.15, 0.15, 0.07]} /><mesh geometry={PLANE} material={signM()} position={[s * 0.835, 2.17, -0.42]} rotation={[0, (s * PI) / 2, 0]} scale={[1.62, 0.40, 1]} /></React.Fragment>)}
    <mesh geometry={PLANE} material={signM()} position={[0, 1.86, 1.10]} rotation={[-0.1, 0, 0]} scale={[1.1, 0.24, 1]} />
    <group position={[-0.80, 0.98, -0.42]} rotation={[0, -PI / 2, 0]}><Clive t={t} at={[0, 0.02, -0.02]} s={1.0} look={[0.1, 0.05]} brow={0.4} blink={0} /><group position={[0.24, 0.42, 0.18]} rotation={[0, 0, -0.1]} scale={0.34}><mesh geometry={CONEG} material={waffleM} rotation={[PI, 0, 0]} position={[0, 0, 0]} scale={[0.17, 0.5, 0.17]} /><mesh geometry={MID} material={pinkM} position={[0, 0.33, 0]} scale={[0.21, 0.19, 0.21]} /></group></group>
  </group></group>
);
const waffleM = skin("#d9963e", { r: 0.8, fill: 0.12 }), pinkM = skin("#ff8fb8", { r: 0.35, coat: 0.6, fill: 0.15 });
/** the truck where the story has it at time t: it turns slowly and arrives sideways */
export const TruckNow: React.FC<{ t: number; ry?: number }> = ({ t, ry }) => { const z = truckZ(t); return <Truck t={t} at={onLane(0, z)} rx={slope(z)} ry={ry ?? lerp(-4.5, PI / 2, smooth(clamp01((t - 4.2) / 11.8)))} />; };

/* ================================================================== the cottage that overtakes him */
const cotMk = (wall: string, roof: string, shut: string, seed: number) => mold((m) => {
  house(m, { x: 0, z: 0, y: 0.16, w: 1.86, d: 2.1, fl: 1, rise: 1.2, wall, roof, shut, dormer: true, seed, lod: 0, lights: 0.1 }); m.at(tf());
  m.add(bev(2.02, 0.2, 2.5, 0.06), tf([0, 0.1, -0.95]), "#7a4e30", 15, 3); m.add(bev(2.0, 0.05, 0.5, 0.02), tf([0, 0.19, 0.24]), "#6fa045", 3);
  for (let i = 0; i < 12; i++) { const x = -0.92 + 1.84 * hash(i * 3 + 1), z = 0.12 + 0.3 * hash(i * 5); tuft(m, [x, 0.24, z], 0.07, 6, i, 0.12); m.add(BEAD, tf([x, 0.37 + 0.05 * hash(i), z], 0.04), FLOWERS[i % 5]); }
  for (let i = 0; i < 10; i++) m.bar([-0.9 + 0.2 * i, 0.06, 0.3 - 2.5 * (i % 2)], [-0.95 + 0.2 * i, -0.02, 0.42 - 2.75 * (i % 2)], 0.02, "#5a3a22");
});
const cotG = cotMk("#f6dfa8", ROOFS[1], SHUT[2], 7), cotB = cotMk("#a9d8e6", ROOFS[3], SHUT[0], 11);
export const Cottage: React.FC<{ t: number; at: V3; ry?: number; rx?: number; wave?: number; two?: boolean }> = ({ t, at, ry = 0, rx = 0, wave = 1, two }) => <group position={at} rotation={[rx, 0, 0]}><group rotation={[0, ry, 0]}><Baked g={two ? cotB : cotG} two />{!two && <Nan t={t} at={[-0.30, 0.22, 0.30]} s={0.62} wave={wave} open={0.55} joy={0.9} look={[-0.6, 0]} />}</group></group>;
export const CottageNow: React.FC<{ t: number; lt: number; two?: boolean }> = ({ t, lt, two }) => { const z = houseZ(lt); return <Cottage t={t} two={two} at={onLane(two ? 0.92 : 1.04, z)} rx={slope(z)} ry={0.10 * Math.sin(lt * 2.4 + 0.6)} />; };

/* ================================================================== the hill lets go of everything. Same picture every DUR seconds, so the loop has no seam */
const sheepG = once(() => { const T = new Toy(), F: [number, number, number, number] = [0, 0, 0, 2]; T.add(BUSHLET[0], tf([0, 0.30, 0], [0.27, 0.25, 0.36]), "#f6f0e4", F); T.add(BEAD, tf([0, 0.36, 0.38], [0.11, 0.13, 0.15]), "#33292e"); for (const s of [-1, 1]) { T.add(BEAD, tf([s * 0.12, 0.42, 0.34], [0.07, 0.03, 0.04], [0, 0, s * -0.4]), "#33292e"); T.add(BEAD, tf([s * 0.055, 0.41, 0.49], [0.035, 0.042, 0.022]), "#ffffff", G1); T.add(BEAD, tf([s * 0.055, 0.41, 0.508], [0.016, 0.02, 0.012]), "#120c10", G1); for (const z of [-0.18, 0.18]) T.bar([s * 0.13, 0.12, z], [s * 0.15, -0.10, z * 1.2], 0.032, "#33292e"); } T.add(BUSHLET[1], tf([0, 0.52, 0.32], [0.12, 0.08, 0.11]), "#f6f0e4", F); return T.geo(); });
const chairG = once(() => { const T = new Toy(), W = "#b0763c"; T.add(bev(0.4, 0.05, 0.4, 0.015), tf([0, 0.42, 0]), W, G0); for (const x of [-1, 1]) { for (const z of [-1, 1]) T.bar([x * 0.16, 0, z * 0.16], [x * 0.16, z < 0 ? 0.86 : 0.42, z * 0.16], 0.022, W, G0); } for (const y of [0.58, 0.76]) T.add(bev(0.36, 0.09, 0.03, 0.01), tf([0, y, -0.16]), W, G0); return T.geo(); });
const appleG = once(() => new Toy().add(ORB, tf([0, 0.09, 0], [0.09, 0.085, 0.09]), "#ffffff", [1, 0, 1, 0]).bar([0, 0.16, 0], [0.015, 0.21, 0], 0.008, "#4a2a14").geo());
const potG = once(() => new Toy().add(TUBE, tf([0, 0.11, 0], [0.11, 0.22, 0.11]), "#c8603a", G0).add(TUBE, tf([0, 0.21, 0], [0.125, 0.05, 0.125]), "#d9744a", G0).add(BUSHLET[0], tf([0, 0.36, 0], [0.17, 0.17, 0.17]), "#5b9446").add(BEAD, tf([0.06, 0.48, 0.08], 0.045), "#e8485a").add(BEAD, tf([-0.08, 0.44, 0.10], 0.045), "#ffe04a").geo());
const LEN = 64, V = (LEN * 2) / DUR;
/** z and x of loose thing i at time t; keeps clear of whoever sits in the middle */
const flow = (i: number, t: number): { z: number; x: number; a: number } => { const q = (((V * t) / LEN + hash(i * 3.71 + 1)) % 1 + 1) % 1, z = -58 + LEN * q, e = (hash(i * 7.3 + 2) - 0.5) * 3.4, k = smooth((z + 9) / 5); return { z, x: lerp(e, Math.sign(e || 1) * (1.45 + 0.35 * hash(i * 1.9)), k), a: (hash(i * 5.1) < 0.5 ? 1 : -1) * ((TAU * (1 + Math.floor(3 * hash(i * 2.7)))) / DUR) * 2 * t + i }; };
export const Loose: React.FC<{ t: number; folk?: boolean; near?: boolean; n?: number }> = ({ t, folk = true, near = true, n = 1 }) => {
  const at = (i: number, up = 0, s = 1, rx = 0) => { const f = flow(i, t), p = onLane(f.x, f.z); return near || f.z < -4.5 ? tf([p[0], p[1] + up, p[2]], s, [rx + slope(f.z), f.a, 0]) : null; };
  return <>
    <Toys g={sheepG()} max={16} fill={(set) => { for (let i = 0; i < 12 * n; i++) { const up = i % 3 === 0, m = at(i, up ? 0.56 : 0.10, 1, up ? PI : 0); if (m) set(m, NOA, NOA); } }} />
    <Toys g={chairG()} max={12} fill={(set) => { for (let i = 0; i < 7; i++) { const m = at(100 + i); if (m) set(m, NOA, NOA); } }} />
    <Toys g={potG()} max={12} fill={(set) => { for (let i = 0; i < 9; i++) { const m = at(200 + i); if (m) set(m, NOA, NOA); } }} />
    <Toys g={appleG()} max={90} fill={(set) => { for (let i = 0; i < 80; i++) { const m = at(300 + i); if (m) set(m, NOA, rgb(["#e0202e", "#f2a03c", "#8cc63f"][i % 3])); } }} />
    {folk && [0, 1, 3, 5, 6].map((i) => { const f = flow(400 + i * 13, t), p = onLane(f.x * 0.9, f.z); return !near && f.z > -4.5 ? null : <group key={i} position={p} rotation={[slope(f.z), f.a, 0]}><Folk t={t} i={i} at={[0, 0, 0]} cheer={1} open={0.9} bag={false} /></group>; })}
  </>;
};
/** Clive, on his belly, having the best day of his life */
export const Belly: React.FC<{ t: number; at: V3; ry: number }> = ({ t, at, ry }) => <group position={at} rotation={[0, ry, 0]}><group position={[0, 0.17, -0.34]} rotation={[1.42, 0, 0]}><Clive t={t} at={[0, 0, 0]} look={[0, 0.9]} brow={0.6} wide={0.15} blink={0.35} /></group></group>;

/* ================================================================== a chair whose screws have just let go. a = seconds since */
const boltG = once(() => new Toy().add(TUBE, tf([0, 0, 0], [0.012, 0.09, 0.012]), "#c9ced8", G1).add(TUBE, tf([0, 0.05, 0], [0.028, 0.02, 0.028]), "#e9edf2", G1).geo());
const PLK: { p: V3; s: V3 }[] = [{ p: [0, 0.42, 0], s: [0.52, 0.05, 0.48] }, ...[-1, 1].flatMap((x) => [-1, 1].map((z) => ({ p: [x * 0.21, z < 0 ? 0.45 : 0.20, z * 0.19] as V3, s: [0.05, z < 0 ? 0.9 : 0.4, 0.05] as V3 }))), { p: [0, 0.62, -0.2], s: [0.46, 0.10, 0.035] }, { p: [0, 0.80, -0.2], s: [0.46, 0.10, 0.035] }], woodM = skin("#c07f3e", { r: 0.7, fill: 0.08 });
export const Chair: React.FC<{ a: number; at: V3; ry?: number }> = ({ a, at, ry = 0 }) => <group position={at} rotation={[0, ry, 0]}>{PLK.map((q, i) => { const k = clamp01(a / 0.38), th = i * 2.4, vx = i ? 0.9 * Math.cos(th) : 0, vz = i ? 0.55 * Math.sin(th) : 0, d = Math.max(0, a), y = Math.max(0.03 + 0.01 * i, q.p[1] - 5.2 * d * d); return <mesh key={i} geometry={CUBE} material={woodM} castShadow receiveShadow position={[q.p[0] + vx * d, y, q.p[2] + vz * d]} rotation={[i ? (PI / 2) * smooth(k) * (i % 2 ? 1 : -1) : 0, 1.6 * d * (hash(i) - 0.5) * 3, i > 4 ? 0 : 0]} scale={q.s} />; })}
  <Toys g={boltG()} max={16} fill={(set) => { for (let i = 0; i < 12; i++) { const o = PLK[1 + (i % 6)], w = clamp01((a + 0.75) / 0.7), d = Math.max(0, a), th = i * 2.4, vy = 2.0 + 1.3 * hash(i), y = o.p[1] + 0.1 + 0.07 * w + vy * d - 4.4 * d * d; set(tf([o.p[0] + (i % 2 ? 0.06 : -0.06) + 0.9 * d * Math.cos(th), Math.max(0.03, y), o.p[2] + 0.05 + 0.05 * w + 0.9 * d * Math.sin(th)], 1, [d * 14 + 1.2 * (i % 2), w * 16 * (1 - Math.min(1, d * 9)), d * 9]), NOA, NOA); } }} /></group>;

/* ================================================================== one red shoe, big, whose bow undoes itself: k 0..1 */
const redM = skin("#ff1838", { r: 0.34, coat: 0.9, rim: 0.4, fill: 0.1 }), soleM = skin("#f2eadb", { r: 0.8, fill: 0.12 }), laceM = skin("#fff8ea", { r: 0.8, fill: 0.2 }), tongueM = skin("#c80f2a", { r: 0.6, fill: 0.08 }), legM = skin("#2b2026", { r: 0.5, rim: 0.5 }), eyeletM = skin("#e9edf2", { r: 0.2, coat: 1.2 });
export const LaceShoe: React.FC<{ k: number; at: V3; ry?: number; s?: number; t: number }> = ({ k, at, ry = 0, s = 0.3, t }) => {
  const u = smooth(k), y = 0.60, w = 0.03 * Math.sin(t * 13) * (k > 0 && k < 1 ? 1 : 0), L = (d: number, a: V3, b: V3): V3 => [d * lerp(a[0], b[0], u), lerp(a[1], b[1], u) + w, lerp(a[2], b[2], u)];
  return <group position={at} rotation={[0, ry, 0]} scale={s}>
    <mesh geometry={MID} material={redM} position={[0, 0.27, 0.32]} scale={[0.40, 0.29, 0.52]} castShadow /><mesh geometry={MID} material={redM} position={[0, 0.36, -0.28]} scale={[0.36, 0.40, 0.40]} castShadow /><mesh geometry={MID} material={soleM} position={[0, 0.09, 0.06]} scale={[0.44, 0.13, 0.82]} castShadow /><mesh geometry={MID} material={soleM} position={[0, 0.20, 0.74]} scale={[0.25, 0.14, 0.16]} />
    <mesh geometry={MID} material={tongueM} position={[0, 0.62 + 0.03 * u, 0.02]} rotation={[-0.5, 0, 0]} scale={[0.20, 0.24, 0.06]} /><mesh geometry={TUBE} material={legM} position={[0, 1.2, -0.28]} scale={[0.115, 1.5, 0.115]} />
    {[0, 1, 2].map((i) => { const z = 0.42 - i * 0.16, yy = 0.555 + i * 0.045, lo = 0.05 * u * (1 + i); return <React.Fragment key={i}>{[-1, 1].map((d) => <mesh key={d} geometry={MID} material={eyeletM} position={[d * 0.19, yy - 0.05, z]} scale={0.032} />)}<Sweep pts={[[-0.19, yy - 0.04, z], [0, yy + 0.025 + lo, z - 0.05], [0.19, yy - 0.04, z - 0.12]]} r={0.026} m={laceM} seg={12} /><Sweep pts={[[0.19, yy - 0.04, z], [0, yy + 0.035 + lo, z - 0.07], [-0.19, yy - 0.04, z - 0.12]]} r={0.026} m={laceM} seg={12} /></React.Fragment>; })}
    {[-1, 1].map((d) => <React.Fragment key={d}><Sweep pts={[[0, y + 0.08 * (1 - u), 0.06], L(d, [0.20, y + 0.22, 0.10], [0.24, 0.50, 0.12]), L(d, [0.38, y + 0.16, 0.12], [0.42, 0.24, 0.18]), L(d, [0.30, y + 0.02, 0.13], [0.62, 0.05, 0.30]), L(d, [0.02, y + 0.08, 0.10], [0.95, 0.03, 0.22 + 0.2 * d])]} r={0.028} m={laceM} seg={30} />
      <Sweep pts={[[0, y + 0.08 * (1 - u), 0.09], L(d, [0.12, y + 0.02, 0.22], [0.16, 0.48, 0.30]), L(d, [0.24, y - 0.16, 0.32], [0.40, 0.16, 0.44]), L(d, [0.30, y - 0.26, 0.30], [0.70, 0.03, 0.56])]} r={0.028} m={laceM} seg={22} /></React.Fragment>)}
    {u < 0.7 && <mesh geometry={MID} material={laceM} position={[0, y + 0.09, 0.09]} scale={[0.065 * (1 - u), 0.055 * (1 - u), 0.055 * (1 - u)]} />}
  </group>;
};
/** one of his shoes in the air */
export const Shoe: React.FC<{ at: V3; r: V3; s?: number }> = ({ at, r, s = 0.83 }) => <group position={at} rotation={eul(r)} scale={s}><mesh geometry={MID} material={redM} scale={[0.115, 0.08, 0.18]} castShadow /><mesh geometry={MID} material={soleM} position={[0, -0.045, 0]} scale={[0.122, 0.035, 0.188]} castShadow /><mesh geometry={MID} material={soleM} position={[0, 0, 0.14]} scale={[0.07, 0.04, 0.05]} /></group>;
