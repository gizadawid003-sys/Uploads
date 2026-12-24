/* Townsfolk: full fruit characters for close-ups, and an instanced crowd (two levels of detail) for a chain of hundreds. */
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Pip, PipPose, defaultPose } from "../hop/Pip";
import { V3, hash } from "../kit";
import { S, blinkAt } from "../kit/actor";
import { BALL, BOX, CYL, std } from "../kit/room";

/* ---------------- a body placed by its centre ---------------- */
export type Bod = { c: V3; ry?: number; rz?: number; rx?: number; k?: number };
const E = (b: Bod) => new THREE.Euler(b.rx ?? 0, b.ry ?? 0, b.rz ?? 0, "ZYX");
export const K = 0.9; // everyone's size
/** body space -> world */
export const out = (p: V3, b: Bod): V3 => { const v = new THREE.Vector3(...p).multiplyScalar(S * (b.k ?? K)).applyEuler(E(b)); return [v.x + b.c[0], v.y + b.c[1], v.z + b.c[2]]; };
/** world -> body space */
export const into = (p: V3, b: Bod): V3 => { const q = new THREE.Quaternion().setFromEuler(E(b)).invert(); const v = new THREE.Vector3(p[0] - b.c[0], p[1] - b.c[1], p[2] - b.c[2]).applyQuaternion(q).divideScalar(S * (b.k ?? K)); return [v.x, v.y, v.z]; };
export const ANKLE: V3 = [0.24, -0.79, 0.05];
export const LINK = 1.76; // body units between two people in the chain
/** hands of the lower body that hold both ankles of the upper one */
export const hold = (lower: Bod, upper: Bod, w = 1, ank: V3 = ANKLE): Pick<PipPose, "handL" | "handR"> => {
  const l = into(out([-ank[0], ank[1], ank[2]], upper), lower), r = into(out(ank, upper), lower);
  return { handL: [l[0] - 0.02, l[1], l[2] + 0.05, w], handR: [r[0] + 0.02, r[1], r[2] + 0.05, w] };
};
export const PEEL: Record<string, string | undefined> = { pip: undefined, lemon: "#ffd23f", baker: "#e23b4e", post: "#7cc943", kid: "#8d4bb0", gran: "#ff9fb0", cop: "#3f8fd8", chef: "#ffb347" };
export const Fruit: React.FC<{ t: number; b: Bod; who?: string; color?: string; pose?: Partial<PipPose>; hat?: React.ReactNode; held?: React.ReactNode; blinks?: boolean }> = ({ t, b, who = "pip", color, pose, hat, held, blinks = true }) => {
  const c = color ?? PEEL[who];
  const p: PipPose = { ...defaultPose, squash: 1 + 0.012 * Math.sin(t * 3.1 + who.length), phase: t * 40, ...pose, spin: 0 };
  if (blinks) p.blink = Math.max(p.blink, blinkAt(t, who.length * 0.37));
  return (
    <group position={b.c} rotation={[b.rx ?? 0, b.ry ?? 0, b.rz ?? 0, "ZYX"]}>
      <Pip pose={p} scale={S * (b.k ?? K)} fx={c ? { xray: 0, stress: 0, crack: 0, bodyColor: c } : undefined} face={hat} held={held} />
    </group>
  );
};

/* ---------------- costumes (body space) ---------------- */
const WHITE = std("#fffaf0", 0.9), BLUE = std("#2456c9", 0.6), DARK = std("#15151d", 0.35), GOLD = std("#ffc940", 0.3, 0.6), RED = std("#e5342c", 0.6), GREY = std("#d9dbe6", 0.95), BROWN = std("#7a4a2a", 0.8), YEL = std("#ffd23f", 0.5), GRN = std("#2fae6b", 0.55);
export const Toque: React.FC = () => (
  <group position={[0, 0.42, -0.06]} rotation={[-0.2, 0, 0.12]} scale={0.8}>
    <mesh geometry={CYL} material={WHITE} position={[0, 0.08, 0]} scale={[0.27, 0.11, 0.27]} castShadow />
    {[[0, 0.3, 0, 0.24], [0.17, 0.25, 0.06, 0.17], [-0.17, 0.26, 0.05, 0.18], [0.02, 0.26, 0.17, 0.17], [0, 0.27, -0.16, 0.18], [0.1, 0.38, 0, 0.15]].map((q, i) => <mesh key={i} geometry={BALL} material={WHITE} position={[q[0], q[1], q[2]]} scale={q[3]} castShadow />)}
  </group>
);
export const Moustache: React.FC = () => <>{[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={DARK} position={[s * 0.075, -0.055, 0.475]} rotation={[0, s * 0.3, s * -0.35]} scale={[0.085, 0.03, 0.03]} />)}</>;
export const PostCap: React.FC = () => (
  <group position={[0, 0.41, 0.02]} rotation={[0.14, 0, -0.07]}>
    <mesh geometry={CYL} material={BLUE} position={[0, 0.05, 0]} scale={[0.3, 0.12, 0.3]} castShadow />
    <mesh geometry={CYL} material={BLUE} position={[0, 0.14, 0]} scale={[0.36, 0.06, 0.36]} castShadow />
    <mesh geometry={BALL} material={DARK} position={[0, 0.0, 0.25]} scale={[0.24, 0.02, 0.17]} castShadow />
    <mesh geometry={BALL} material={GOLD} position={[0, 0.07, 0.3]} scale={[0.05, 0.05, 0.02]} />
  </group>
);
export const Bag: React.FC = () => (
  <group>
    <mesh material={BROWN} rotation={[0.1, 0, 0.75]} scale={[1, 1, 1.02]}><torusGeometry args={[0.5, 0.022, 8, 48]} /></mesh>
    <mesh geometry={BOX} material={BROWN} position={[-0.42, -0.34, 0.18]} rotation={[0, -0.7, 0.1]} scale={[0.34, 0.26, 0.12]} castShadow />
    <mesh geometry={BOX} material={WHITE} position={[-0.42, -0.2, 0.2]} rotation={[0.1, -0.7, 0.25]} scale={[0.24, 0.16, 0.02]} />
  </group>
);
export const Propeller: React.FC<{ a: number }> = ({ a }) => (
  <group position={[0, 0.4, 0]} rotation={[0.05, 0, 0.08]}>
    <mesh material={RED} castShadow scale={[0.33, 0.2, 0.33]}><sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
    {[0, 1, 2].map((i) => <mesh key={i} material={i % 2 ? RED : YEL} rotation={[0, (i * Math.PI * 2) / 3, 0]} scale={[0.334, 0.205, 0.334]}><sphereGeometry args={[1, 10, 14, 0, Math.PI / 3, 0, Math.PI / 2]} /></mesh>)}
    <mesh geometry={BALL} material={RED} position={[0, 0.02, 0.27]} scale={[0.18, 0.02, 0.13]} />
    <mesh geometry={CYL} material={DARK} position={[0, 0.24, 0]} scale={[0.012, 0.09, 0.012]} />
    <group position={[0, 0.29, 0]} rotation={[0, a, 0]}>{[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={YEL} position={[s * 0.12, 0, 0]} rotation={[s * 0.4, 0, 0]} scale={[0.12, 0.012, 0.045]} castShadow />)}</group>
  </group>
);
export const Granny: React.FC = () => (
  <>
    {[[0, 0.47, -0.06, 0.2], [0.2, 0.4, 0, 0.14], [-0.2, 0.4, 0, 0.14], [0, 0.62, -0.06, 0.13], [0.11, 0.45, 0.14, 0.11], [-0.11, 0.45, 0.14, 0.11]].map((q, i) => <mesh key={i} geometry={BALL} material={GREY} position={[q[0], q[1], q[2]]} scale={q[3]} castShadow />)}
    {[-1, 1].map((s) => <mesh key={s} material={GOLD} position={[s * 0.16, 0.11, 0.5]} rotation={[0, s * 0.18, 0]}><torusGeometry args={[0.15, 0.012, 8, 32]} /></mesh>)}
  </>
);
export const Bowler: React.FC<{ m?: THREE.Material }> = ({ m = DARK }) => <group position={[0, 0.44, 0]} rotation={[-0.1, 0, -0.08]}><mesh geometry={CYL} material={m} scale={[0.36, 0.025, 0.36]} castShadow /><mesh geometry={BALL} material={m} position={[0, 0.06, 0]} scale={[0.24, 0.2, 0.24]} castShadow /></group>;
export const Straw: React.FC = () => <group position={[0, 0.42, 0]} rotation={[-0.12, 0, 0.1]}><mesh geometry={CYL} material={YEL} scale={[0.46, 0.022, 0.46]} castShadow /><mesh geometry={CYL} material={YEL} position={[0, 0.09, 0]} scale={[0.24, 0.16, 0.24]} castShadow /><mesh geometry={CYL} material={RED} position={[0, 0.05, 0]} scale={[0.246, 0.05, 0.246]} /></group>;
export const Pack: React.FC = () => <><mesh geometry={BALL} material={GRN} position={[0, -0.02, -0.5]} scale={[0.3, 0.32, 0.18]} castShadow />{[-1, 1].map((s) => <mesh key={s} material={GRN} position={[s * 0.27, 0.0, -0.01]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.375, 0.026, 8, 40]} /></mesh>)}</>;
export const HATS = { DARK, BLUE, RED, GRN, WHITE, YEL, GOLD, BROWN };

/* ---------------- the dog: hangs on by his teeth ---------------- */
const FUR = std("#c98645", 0.95), FUR2 = std("#7d4a22", 0.95), CREAM = std("#f6e3c3", 0.95);
/** origin = the mouth, body hanging below it */
export const Dog: React.FC<{ t: number; at: V3; rot?: V3; k?: number; wag?: number; kick?: number }> = ({ t, at, rot = [0, 0, 0], k = 0.75, wag = 1, kick = 1 }) => (
  <group position={at} rotation={rot} scale={k}>
    <group rotation={[-0.15, 0, 0]}>
      <mesh geometry={BALL} material={CREAM} position={[0, -0.09, 0.06]} scale={[0.13, 0.14, 0.12]} castShadow />
      <mesh geometry={BALL} material={DARK} position={[0, 0.0, 0.16]} scale={[0.055, 0.045, 0.045]} />
      <mesh geometry={BALL} material={FUR} position={[0, -0.27, -0.03]} scale={[0.25, 0.23, 0.22]} castShadow />
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={BALL} material={WHITE} position={[s * 0.1, -0.2, 0.15]} scale={[0.065, 0.08, 0.05]} />
          <mesh geometry={BALL} material={DARK} position={[s * 0.095, -0.185, 0.19]} scale={[0.036, 0.046, 0.026]} />
          <mesh geometry={BALL} material={HATS.WHITE} position={[s * 0.083, -0.168, 0.212]} scale={0.012} />
          <mesh geometry={BALL} material={FUR2} position={[s * 0.26, -0.36 + 0.03 * Math.sin(t * 9 + s), -0.02]} rotation={[0, 0, s * (0.35 + 0.18 * Math.sin(t * 8 + s))]} scale={[0.075, 0.2, 0.06]} castShadow />
        </group>
      ))}
    </group>
    <mesh material={RED} position={[0, -0.49, -0.06]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.17, 0.03, 10, 32]} /></mesh>
    <mesh geometry={BALL} material={GOLD} position={[0, -0.52, 0.13]} scale={0.045} />
    <group position={[0, -0.5, -0.06]} rotation={[0, 0, 0.12 * Math.sin(t * 7) * wag]}>
      <mesh geometry={BALL} material={FUR} position={[0, -0.36, 0]} scale={[0.22, 0.42, 0.2]} castShadow />
      <mesh geometry={BALL} material={CREAM} position={[0, -0.34, 0.08]} scale={[0.15, 0.34, 0.14]} />
      {[-1, 1].map((s) => <group key={s} position={[s * 0.15, -0.16, 0.08]} rotation={[0.5 * Math.sin(t * 15 + s * 1.6) * kick - 0.3, 0, s * 0.25]}><mesh geometry={BALL} material={FUR} position={[0, -0.12, 0]} scale={[0.065, 0.16, 0.065]} castShadow /><mesh geometry={BALL} material={CREAM} position={[0, -0.26, 0.02]} scale={[0.07, 0.055, 0.08]} castShadow /></group>)}
      {[-1, 1].map((s) => <group key={s} position={[s * 0.13, -0.68, 0]} rotation={[0.4 * Math.sin(t * 15 + s * 1.6 + 2) * kick, 0, s * 0.12]}><mesh geometry={BALL} material={FUR} position={[0, -0.14, 0]} scale={[0.075, 0.18, 0.075]} castShadow /><mesh geometry={BALL} material={CREAM} position={[0, -0.3, 0.03]} scale={[0.075, 0.06, 0.09]} castShadow /></group>)}
      <group position={[0, -0.7, -0.17]} rotation={[-0.5, 0, 0.9 * Math.sin(t * 21) * wag]}><mesh geometry={BALL} material={FUR2} position={[0, -0.02, -0.16]} rotation={[1.2, 0, 0]} scale={[0.045, 0.18, 0.045]} castShadow /></group>
    </group>
  </group>
);

/* ---------------- the crowd ---------------- */
const paint = (g: THREE.BufferGeometry, c: string) => {
  const q = g.index ? g.toNonIndexed() : g;
  const k = new THREE.Color(c), n = q.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3);
  q.setAttribute("color", new THREE.BufferAttribute(a, 3));
  q.deleteAttribute("uv");
  return q;
};
const ell = (p: V3, s: V3, w: number, h: number, ry = 0) => new THREE.SphereGeometry(1, w, h).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(...s)));
const tube = (a: V3, m: V3, b: V3, r: number, lo: boolean) => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(...m), new THREE.Vector3(...b)), lo ? 2 : 9, r, lo ? 3 : 6, false);
type Way = "hang" | "stand" | "point" | "haul" | "cheer";
const HANDS: Record<Way, [V3, V3, V3, V3]> = {
  hang: [[-0.5, 0.45, 0.02], [-0.25, 0.97, 0.1], [0.5, 0.45, 0.02], [0.25, 0.97, 0.1]],
  stand: [[-0.74, -0.08, 0.08], [-0.7, -0.42, 0.12], [0.74, -0.08, 0.08], [0.7, -0.42, 0.12]],
  point: [[-0.74, -0.08, 0.08], [-0.7, -0.42, 0.12], [0.62, 0.3, 0.1], [0.58, 0.8, 0.25]],
  haul: [[-0.6, 0.2, 0.2], [-0.14, 0.62, 0.42], [0.6, 0.0, 0.25], [0.1, 0.3, 0.55]],
  cheer: [[-0.66, 0.32, 0.05], [-0.6, 0.85, 0.08], [0.66, 0.32, 0.05], [0.6, 0.85, 0.08]],
};
const bits = (way: Way, lo: boolean) => {
  const h = HANDS[way], a = lo ? 7 : 16, b = lo ? 5 : 12;
  const g: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const m = s < 0 ? h[0] : h[2], e = s < 0 ? h[1] : h[3];
    g.push(paint(tube([s * 0.44, -0.02, 0], m, e, lo ? 0.045 : 0.034, lo), "#2b2026"), paint(tube([s * 0.2, -0.4, 0], [s * 0.25, -0.62, 0.02], [s * 0.24, -0.86, 0.04], lo ? 0.05 : 0.038, lo), "#2b2026"));
    g.push(paint(ell(e, [0.1, 0.11, 0.09], a, b), "#f4f1ea"), paint(ell([s * 0.24, -0.9, 0.11], [0.12, 0.085, 0.19], a, b), "#ff1838"));
    g.push(paint(ell([s * 0.15, 0.12, 0.37], [0.14, 0.17, 0.12], a, b, s * 0.18), "#fbfaf6"), paint(ell([s * 0.17, 0.15, 0.475], [0.066, 0.075, 0.035], a, b), "#2a1509"));
    if (!lo) g.push(paint(ell([s * 0.24, -0.945, 0.11], [0.125, 0.036, 0.195], a, b), "#f2efe8"), paint(ell([s * 0.19, 0.185, 0.505], [0.016, 0.018, 0.01], 8, 6), "#ffffff"));
  }
  g.push(paint(ell([0, -0.16, 0.445], [0.09, 0.055, 0.03], a, b), "#3a0c16"));
  if (!lo) g.push(paint(ell([0, 0.49, 0], [0.03, 0.06, 0.03], 8, 6), "#5a3a1e"), paint(ell([0.11, 0.54, 0], [0.15, 0.02, 0.07], 10, 6), "#3e9a3a"));
  return mergeGeometries(g)!;
};
const bodyG = (lo: boolean) => ell([0, 0, 0], [0.5, 0.46, 0.48], lo ? 10 : 24, lo ? 7 : 16);
const hatG = (i: number, lo: boolean) => {
  const n = lo ? 8 : 20;
  const cy = (r: number, r2: number, h: number, y: number) => new THREE.CylinderGeometry(r2, r, h, n).translate(0, y, 0);
  const l = [
    [cy(0.36, 0.36, 0.04, 0.44), ell([0, 0.5, 0], [0.24, 0.2, 0.24], n, 8)], // bowler
    [cy(0.3, 0.32, 0.12, 0.46), cy(0.36, 0.36, 0.06, 0.55), ell([0, 0.43, 0.25], [0.23, 0.025, 0.17], n, 6)], // cap
    [cy(0.27, 0.28, 0.16, 0.5), ell([0, 0.68, 0], [0.32, 0.17, 0.32], n, 8)], // chef
    [cy(0.24, 0.0, 0.42, 0.66)], // party
  ][i];
  return mergeGeometries(l.map((g) => paint(g, "#ffffff")))!;
};
const cache = new Map<string, THREE.BufferGeometry>();
const get = (k: string, f: () => THREE.BufferGeometry) => { let g = cache.get(k); if (!g) cache.set(k, (g = f())); return g; };
const SKIN = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4 });
const BITS = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.5 });
const FELT = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.8 });
export const SKINS = ["#ff7a1a", "#ffd23f", "#7cc943", "#8d4bb0", "#e23b4e", "#ff9fb0", "#ffb347", "#4f9fd8", "#c7e05a", "#ff5f7a", "#b5542f", "#fff0b8"];
const HATC = ["#1f2430", "#2456c9", "#fffaf0", "#ff4fa0", "#2fae6b", "#7a4a2a", "#e5342c", "#ffd23f"];
export type Folk = { b: Bod; i: number; far?: number };
/** `i` picks the colour and hat, so a person looks the same in every shot */
export const Crowd: React.FC<{ list: Folk[]; way?: Way; lo?: boolean; max?: number; shadow?: boolean }> = ({ list, way = "hang", lo = false, max = 200, shadow = true }) => {
  const a = useRef<THREE.InstancedMesh>(null), b = useRef<THREE.InstancedMesh>(null);
  const h = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)];
  const g = useMemo(() => ({ body: get(`b${lo}`, () => bodyG(lo)), bits: get(`${way}${lo}`, () => bits(way, lo)), hats: [0, 1, 2, 3].map((i) => get(`h${i}${lo}`, () => hatG(i, lo))) }), [way, lo]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), p = new THREE.Vector3(), s = new THREE.Vector3();
    const n = Math.min(max, list.length), hn = [0, 0, 0, 0];
    for (let i = 0; i < n; i++) {
      const f = list[i];
      q.setFromEuler(E(f.b));
      const k = S * (f.b.k ?? K);
      m.compose(p.set(...f.b.c), q, s.set(k, k * (1 + (f.far ?? 0)), k));
      a.current!.setMatrixAt(i, m); b.current!.setMatrixAt(i, m);
      a.current!.setColorAt(i, c.set(SKINS[Math.floor(hash(f.i * 7.3 + 1) * SKINS.length)]));
      const u = Math.floor(hash(f.i * 3.7 + 5) * 5);
      if (u < 4) { const r = h[u].current!; r.setMatrixAt(hn[u], m); r.setColorAt(hn[u], c.set(u === 2 ? "#fffaf0" : HATC[Math.floor(hash(f.i * 5.1) * HATC.length)])); hn[u]++; }
    }
    for (const r of [a.current!, b.current!]) { r.count = n; r.instanceMatrix.needsUpdate = true; }
    if (a.current!.instanceColor) a.current!.instanceColor.needsUpdate = true;
    h.forEach((r, i) => { r.current!.count = hn[i]; r.current!.instanceMatrix.needsUpdate = true; if (r.current!.instanceColor) r.current!.instanceColor.needsUpdate = true; });
  });
  return (
    <>
      <instancedMesh ref={a} args={[g.body, SKIN, max]} frustumCulled={false} castShadow={shadow} receiveShadow={shadow} />
      <instancedMesh ref={b} args={[g.bits, BITS, max]} frustumCulled={false} castShadow={shadow} />
      {h.map((r, i) => <instancedMesh key={i} ref={r} args={[g.hats[i], FELT, max]} frustumCulled={false} castShadow={shadow} />)}
    </>
  );
};
