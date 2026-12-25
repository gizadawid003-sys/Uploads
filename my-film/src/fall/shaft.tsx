/* A doll's house without a bottom: round rooms stacked on top of each other, each with a floor that breaks. */
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V3, clamp01, hash, lerp } from "../kit";
import { BALL, BOX, CYL, rbox, std } from "../kit/room";

export const RAD = 5.25, FZ = 1.0, HOLE = 1.55; // room radius, where the front is cut away, size of the hole
const rb = (a: number) => HOLE * (1 + 0.075 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 11 + 2) + 0.03 * Math.sin(a * 17));
type P2 = [number, number];
const clipZ = (p: P2[]): P2[] => { const o: P2[] = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], ia = a[1] <= FZ, ib = b[1] <= FZ; if (ia) o.push(a); if (ia !== ib) { const k = (FZ - a[1]) / (b[1] - a[1]); o.push([a[0] + (b[0] - a[0]) * k, FZ]); } }); return o; };
const slabOf = (p: P2[], y: number, h: number, inset = 0): THREE.BufferGeometry => { const s = new THREE.Shape(); p.forEach((q, i) => (i ? s.lineTo(q[0], -q[1]) : s.moveTo(q[0], -q[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: inset > 0, bevelSize: inset, bevelThickness: inset, bevelSegments: 1, bevelOffset: -inset }); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
const LAY: [number, number][] = [[-0.1, 0.1], [-0.48, 0.38], [-0.6, 0.12]]; // top, filling, ceiling of the room below
const shaft = (() => {
  const out: P2[] = []; const a0 = Math.acos(FZ / RAD); for (let i = 0; i <= 60; i++) { const a = a0 + ((Math.PI * 2 - 2 * a0) * i) / 60; out.push([RAD * Math.sin(a), RAD * Math.cos(a)]); }
  let h0 = 0; for (let a = 0.2; a < 1.6; a += 0.002) if (rb(a) * Math.cos(a) <= FZ) { h0 = a; break; } let h1 = 6.2832; for (let a = 6.1; a > 4.5; a -= 0.002) if (rb(a) * Math.cos(a) <= FZ) { h1 = a; break; }
  const hole: P2[] = []; for (let i = 0; i <= 70; i++) { const a = h1 + ((h0 - h1) * i) / 70; hole.push([rb(a) * Math.sin(a), rb(a) * Math.cos(a)]); }
  return LAY.map(([y, h]) => slabOf([...out, ...hole], y, h));
})();
/** the broken bits: three rings of wedges */
const PIECES = (() => {
  const L: { c: P2; g: THREE.BufferGeometry[]; h: number }[] = []; const rings: [number, number, number][] = [[0, 0.5, 4], [0.5, 1.02, 7], [1.02, 2, 11]];
  rings.forEach(([r0, r1, n], k) => { for (let i = 0; i < n; i++) { const o = k * 0.4, A = o + (i / n) * 6.2832 + (k ? 0.12 * (hash(i + k * 9) - 0.5) : 0), Bq = o + ((i + 1) / n) * 6.2832 + (k ? 0.12 * (hash(((i + 1) % n) + k * 9) - 0.5) : 0), pts: P2[] = [], S = 5; const R = (a: number, r: number, outer: boolean) => (outer && k === 2 ? rb(a) : r * (1 + 0.08 * Math.sin(a * 7 + k)));
    for (let s = 0; s <= S; s++) { const a = lerp(A, Bq, s / S); pts.push([R(a, r1, true) * Math.sin(a), R(a, r1, true) * Math.cos(a)]); } if (r0 > 0) for (let s = S; s >= 0; s--) { const a = lerp(A, Bq, s / S); pts.push([R(a, r0, false) * Math.sin(a), R(a, r0, false) * Math.cos(a)]); } else pts.push([0, 0]);
    const p = clipZ(pts); if (p.length < 3) continue; const c: P2 = [p.reduce((q, v) => q + v[0], 0) / p.length, p.reduce((q, v) => q + v[1], 0) / p.length]; const loc = p.map((v) => [(v[0] - c[0]) * 0.985, (v[1] - c[1]) * 0.985] as P2); L.push({ c, h: hash(k * 31 + i * 7), g: LAY.map(([y, h]) => { const g = slabOf(loc, y + 0.3, h); return g; }) }); } });
  return L;
})();
export type Look3 = [THREE.Material, THREE.Material, THREE.Material];
/** a floor at height y (its top). a = seconds since it broke (negative = whole) */
export const Slab: React.FC<{ y: number; a: number; m: Look3; v?: number; bits?: boolean }> = ({ y, a, m, v = 4, bits = true }) => (
  <group position={[0, y, 0]}>
    {shaft.map((g, i) => <mesh key={i} geometry={g} material={m[i]} receiveShadow castShadow={i === 0} />)}
    {bits && <Guts />}
    {a < 1.15 && PIECES.map((p, i) => { const q = Math.max(0, a), k = 0.5 + p.h, d = Math.hypot(...p.c) + 0.2, fast = clamp01((v - 6.5) / 1.8), out = lerp(0.9, 5.5, fast) * k * q, front = p.c[1] > 0 ? 0.35 : 1; return <group key={i} position={[p.c[0] + ((p.c[0] || 0.1) / d) * out * (p.c[1] > 0 ? 1.5 : 1) + (p.c[1] > 0.2 ? Math.sign(p.c[0] || 1) * 1.9 * clamp01(q * 22) * fast : 0), -0.3 - (v * lerp(0.75 + 0.55 * p.h, 0.12 + 0.3 * p.h, fast) * q + 2.2 * q * q), p.c[1] + (p.c[1] / d) * out * front]} rotation={[q * (p.h - 0.5) * 9, q * (hash(i * 3) - 0.5) * 4, q * (hash(i * 5) - 0.5) * 9]}>{p.g.map((g, j) => <mesh key={j} geometry={g} material={m[j]} castShadow receiveShadow />)}</group>; })}
  </group>
);
/* what lives between the floors: pipes, wires, stones, a mouse with a lamp on */
const pipeM = std("#c9793f", 0.35, 0.7), wireM = std("#2f8f6a", 0.6), stoneM = std("#8d8579", 0.95), nookM = new THREE.MeshBasicMaterial({ color: [1.5, 1.0, 0.45] as never }), mouseM = std("#b7aeb4", 0.9), dark = std("#1c1418", 1), pinkM = std("#f3a6b0", 0.9);
const gutsG = (() => { const r = (g: THREE.BufferGeometry, p: V3, s: V3, rot: V3 = [0, 0, 0]) => { const q = g.clone().toNonIndexed(); q.scale(...s); q.rotateX(rot[0]); q.rotateY(rot[1]); q.rotateZ(rot[2]); q.translate(...p); return q; }; const pipes = [r(CYL, [-3.2, -0.2, FZ + 0.01], [0.055, 3.6, 0.055], [0, 0, Math.PI / 2]), r(CYL, [3.3, -0.36, FZ + 0.01], [0.05, 3.4, 0.05], [0, 0, Math.PI / 2])], st = Array.from({ length: 34 }).map((_, i) => { const s = i % 2 ? 1 : -1; return r(BALL, [s * (1.4 + 3.6 * hash(i * 3)), -0.17 - 0.26 * hash(i * 5), FZ], [0.05 + 0.05 * hash(i), 0.035 + 0.03 * hash(i * 7), 0.03]); }); return { pipes: mergeGeometries(pipes), st: mergeGeometries(st) }; })();
const Guts: React.FC = () => (
  <group>
    <mesh geometry={gutsG.pipes} material={pipeM} castShadow /><mesh geometry={gutsG.st} material={stoneM} />
    {[-0.29, -0.43].map((y, i) => <mesh key={y} geometry={CYL} material={i ? pinkM : wireM} position={[(i ? 1 : -1) * 3.1, y, FZ + 0.012]} rotation={[0, 0, Math.PI / 2]} scale={[0.014, 3.9, 0.014]} />)}
    <group position={[-1.95, -0.29, FZ + 0.004]}><mesh geometry={BOX} material={dark} scale={[0.5, 0.34, 0.01]} /><mesh geometry={BOX} material={nookM} position={[0, 0, 0.004]} scale={[0.44, 0.28, 0.01]} /><mesh geometry={BALL} material={mouseM} position={[-0.06, -0.07, 0.03]} scale={[0.07, 0.065, 0.05]} />{[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={mouseM} position={[-0.06 + s * 0.05, 0.0, 0.03]} scale={[0.032, 0.032, 0.012]} />)}<mesh geometry={BOX} material={pipeM} position={[0.13, -0.1, 0.03]} scale={[0.1, 0.07, 0.05]} /></group>
  </group>
);
/* the round wall, painted */
const TH = Math.acos(FZ / RAD), wallG = new THREE.CylinderGeometry(RAD, RAD, 1, 72, 1, true, TH, Math.PI * 2 - 2 * TH);
type X = CanvasRenderingContext2D;
const texs = new Map<string, THREE.Texture>();
/** paint is called with a 2400 x 700 sheet, left to right as seen from the front */
export const Wall: React.FC<{ id: string; y: number; h: number; paint: (x: X, W: number, H: number) => void; glow?: number }> = ({ id, y, h, paint, glow = 0 }) => {
  const m = useMemo(() => { let t = texs.get(id); if (!t) { const c = document.createElement("canvas"); c.width = 2400; c.height = 700; paint(c.getContext("2d")!, 2400, 700); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.anisotropy = 4; texs.set(id, t); } return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, side: THREE.BackSide, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: glow }); }, [id]); // eslint-disable-line
  return <mesh geometry={wallG} material={m} position={[0, y + h / 2, 0]} scale={[1, h, 1]} receiveShadow />;
};
/* ---------------- things that fly when a floor goes ---------------- */
const star = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = (i / 10) * 6.2832 + 1.57, r = i % 2 ? 0.45 : 1; if (i) s.lineTo(r * Math.cos(a), r * Math.sin(a)); else s.moveTo(r * Math.cos(a), r * Math.sin(a)); } const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }); g.center(); return g; })();
const cup = (() => { const a = new THREE.CylinderGeometry(1, 0.7, 1.2, 16, 1).toNonIndexed(), b = new THREE.TorusGeometry(0.45, 0.14, 6, 12).toNonIndexed(); b.translate(1.1, 0, 0); return mergeGeometries([a, b]); })();
const pop = (() => mergeGeometries([[0, 0, 0, 0.7], [0.6, 0.3, 0.1, 0.55], [-0.5, 0.35, 0.2, 0.55], [0.1, 0.6, -0.3, 0.5], [0, -0.1, 0.6, 0.45]].map(([x, y, z, s]) => { const g = new THREE.IcosahedronGeometry(s, 1); g.translate(x, y, z); return g; })))();
const G: Record<string, THREE.BufferGeometry> = { box: new THREE.BoxGeometry(1, 1, 1), ball: new THREE.IcosahedronGeometry(1, 2), chip: new THREE.BoxGeometry(1, 0.12, 0.8), leaf: (() => { const g = new THREE.IcosahedronGeometry(1, 1); g.scale(1, 0.08, 0.5); return g; })(), stick: new THREE.CapsuleGeometry(0.22, 1.5, 3, 8), shard: new THREE.ConeGeometry(0.5, 2, 4), star, cup, pop, page: new THREE.BoxGeometry(1, 0.03, 1.35), drop: new THREE.IcosahedronGeometry(1, 2) };
export type BurstKind = keyof typeof G;
/** a = seconds since it went off. Starts moving down with him, then gets left behind */
export const Burst: React.FC<{ a: number; at: V3; kind: string; colors: string[]; n?: number; s?: number; v?: number; spread?: number; up?: number; life?: number; seed?: number; shine?: number; g?: number }> = ({ a, at, kind, colors, n = 70, s = 0.09, v = 4, spread = 2.6, up = 2.4, life = 1.5, seed = 0, shine = 0, g = 3 }) => {
  const r = useRef<THREE.InstancedMesh>(null), on = a > 0 && a < life;
  const m = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#fff", roughness: shine ? 0.12 : 0.6, clearcoat: shine, transparent: shine > 0.8, opacity: shine > 0.8 ? 0.8 : 1 }), [shine]);
  useLayoutEffect(() => {
    if (!on || !r.current) return; const o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const h = (k: number) => hash(i * 3.7 + k * 13.1 + seed), q = h(1) * 6.2832, d = spread * (0.25 + 0.9 * h(2)), r0 = 1.3 * Math.sqrt(h(3)), e = 1 - Math.exp(-2.2 * a); let z = r0 * Math.cos(q) + d * Math.cos(q) * e, xx = r0 * Math.sin(q) + d * Math.sin(q) * e; if (z > 0.1) { const f = clamp01((z - 0.1) / 0.5); z = Math.min(z * 0.75, 1.25); xx = Math.sign(xx || 1) * lerp(Math.abs(xx), 0.95 + 0.9 * h(2) + 0.35 * Math.abs(xx), f); } o.position.set(at[0] + xx, at[1] + (up * (h(4) * 1.5 - 0.25) - v * (0.55 + 0.6 * h(5))) * a - g * a * a * 0.5, at[2] + z); o.rotation.set(h(6) * 6 + a * (h(7) - 0.5) * 14, h(8) * 6 + a * 5 * (h(9) - 0.5), a * (h(10) - 0.5) * 12); o.scale.setScalar(s * (0.55 + 0.95 * h(11)) * clamp01(a * 25) * clamp01((life - a) * 4)); o.updateMatrix(); r.current.setMatrixAt(i, o.matrix); r.current.setColorAt(i, c.set(colors[Math.floor(h(12) * colors.length) % colors.length])); }
    r.current.instanceMatrix.needsUpdate = true; if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
  });
  return on ? <instancedMesh ref={r} args={[G[kind], m, n]} frustumCulled={false} castShadow /> : null;
};
/** a ring of dust where he goes through */
export const Ring: React.FC<{ a: number; y: number; color?: string }> = ({ a, y, color = "#fff4dc" }) => { const u = clamp01(a / 0.4); return a <= 0 || u >= 1 ? null : <mesh position={[0, y + 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={1.1 + 4.6 * (1 - (1 - u) ** 3)}><ringGeometry args={[0.86, 1, 64, 1, -0.45, Math.PI + 0.9]} /><meshBasicMaterial color={color} transparent opacity={0.85 * (1 - u) ** 1.5} depthWrite={false} side={THREE.DoubleSide} /></mesh>; };
/** speed lines round the camera */
const lineG = new THREE.BoxGeometry(0.012, 1, 0.012);
export const Streaks: React.FC<{ t: number; y: number; k: number; v: number; color?: string }> = ({ t, y, k, v, color = "#ffffff" }) => {
  const r = useRef<THREE.InstancedMesh>(null), n = 60;
  useLayoutEffect(() => { if (!r.current) return; const o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const a = hash(i * 3) * 6.2832, d = 1.5 + 2.6 * hash(i * 7), yy = (((hash(i * 11) * 9 + t * v * (0.8 + 0.5 * hash(i))) % 9) + 9) % 9 - 4.5; o.position.set(d * Math.sin(a), y + yy, d * Math.cos(a) * 0.9 + 0.2); o.scale.set(1, (0.4 + 0.9 * hash(i * 5)) * (0.4 + k), 1); o.updateMatrix(); r.current.setMatrixAt(i, o.matrix); } r.current.instanceMatrix.needsUpdate = true; });
  return k <= 0.02 ? null : <instancedMesh ref={r} args={[lineG, undefined, n]} frustumCulled={false}><meshBasicMaterial color={color} transparent opacity={0.5 * k} depthWrite={false} /></instancedMesh>;
};
/** everything on a shelf or a table hops when the floor goes */
export const hop = (b: number, i: number, k = 1): number => { if (b <= 0) return 0; const v = (1.6 + 1.6 * hash(i * 3.3)) * k, T = v / 4.9; return b < T ? v * b - 4.9 * b * b : 0; };
export { BALL, BOX, CYL, rbox, std, stoneM };
