import { useMemo } from "react";
import * as THREE from "three";
import { Sun } from "../core/rig";
import { V3, clamp01, hash, lerp } from "../kit";
import { RoomLight } from "../kit/fx";
import { BALL, BOX, CYL, rbox, std } from "../kit/room";
const COL = ["#ff5a4d", "#ff9a2e", "#ffd23f", "#8fd94a", "#2fbf71", "#24c3c9", "#3f8cff", "#7a5cff", "#d14fe0", "#ff5fa2"];
const M = { wall: std("#3b3170", 0.8), wall2: std("#4a3f8a", 0.7), frame: std("#fff4dc", 0.45), brass: std("#e2ad3c", 0.25, 0.95), dark: std("#0b0714", 0.9), floor: std("#2a2152", 0.35), cash: std("#7fcf83", 0.75), cash2: std("#4d9e59", 0.8), band: std("#fff4dc", 0.7), gum: new THREE.MeshPhysicalMaterial({ color: "#b3213f", roughness: 0.3, clearcoat: 0.8, side: THREE.DoubleSide }), tooth: new THREE.MeshPhysicalMaterial({ color: "#fffbe9", roughness: 0.2, clearcoat: 1 }), tongue: new THREE.MeshPhysicalMaterial({ color: "#ff6f91", roughness: 0.25, clearcoat: 0.9 }), eye: new THREE.MeshPhysicalMaterial({ color: "#fdf6b0", roughness: 0.12, clearcoat: 1, emissive: "#ffe14f", emissiveIntensity: 0.45 }), pup: std("#120710", 0.2), skin: std("#5a2a8c", 0.6) };
export const DM = M;
const slab = rbox(0.92, 1.9, 0.09, 0.04), inset = rbox(0.66, 0.72, 0.04, 0.03), note = new THREE.BoxGeometry(0.2, 0.012, 0.1), cone = new THREE.ConeGeometry(1, 1, 14);
export const COINS = true;
const num = new Map<number, THREE.CanvasTexture>();
export const numTex = (n: number) => { if (num.has(n)) return num.get(n)!; const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!; x.fillStyle = "#fff8e6"; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.lineWidth = 8; x.strokeStyle = "#1a1330"; x.stroke(); x.fillStyle = "#1a1330"; x.font = `800 ${n > 9 ? 70 : 84}px Inter, Arial, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(String(n), 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; num.set(n, t); return t; };
/** one numbered door. `open` 0..1, `bulge` pushes the slab outwards, `inside` sits in the doorway */
export const Door: React.FC<{ n: number; at: V3; spin?: number; open?: number; bulge?: number; s?: number; glow?: string; inside?: React.ReactNode }> = ({ n, at, spin = 0, open = 0, bulge = 0, s = 1, glow = "#0b0714", inside }) => {
  const m = useMemo(() => new THREE.MeshPhysicalMaterial({ color: COL[n - 1], roughness: 0.38, clearcoat: 0.45 }), [n]);
  const m2 = useMemo(() => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(COL[n - 1]).multiplyScalar(0.82), roughness: 0.4, clearcoat: 0.4 }), [n]);
  return (
    <group position={at} rotation={[0, spin, 0]} scale={s}>
      <mesh position={[0, 0.98, -0.1]}><planeGeometry args={[1.0, 1.96]} /><meshBasicMaterial color={glow} toneMapped={false} /></mesh>
      {[-1, 1].map((q) => <mesh key={q} geometry={BOX} material={M.frame} position={[q * 0.53, 1.0, 0.02]} scale={[0.12, 2.06, 0.2]} castShadow receiveShadow />)}
      <mesh geometry={BOX} material={M.frame} position={[0, 2.02, 0.02]} scale={[1.18, 0.14, 0.2]} castShadow />
      <group position={[-0.46, 0, 0.03]} rotation={[0, -1.95 * open, 0]}>
        <group position={[0.46, 0.97, 0]} scale={[1 + 0.03 * bulge, 1 + 0.02 * bulge, 1]} rotation={[0.03 * bulge, 0, 0.02 * bulge * Math.sin(n * 7)]}>
          <mesh geometry={slab} material={m} position={[0, 0, 0.05 * bulge]} castShadow receiveShadow />
          {bulge > 0.01 && <mesh geometry={BALL} material={m} position={[0, 0, 0.02]} scale={[0.44, 0.85, 0.03 + 0.24 * bulge]} castShadow />}
          {bulge <= 0.3 && [-0.45, 0.42].map((y) => <mesh key={y} geometry={inset} material={m2} position={[0, y, 0.05]} />)}
          <mesh position={[0, 0.52, 0.09 + 0.18 * bulge]}><circleGeometry args={[0.19, 40]} /><meshBasicMaterial map={numTex(n)} toneMapped={false} /></mesh>
          <mesh geometry={BALL} material={M.brass} position={[0.36, -0.05, 0.1 + 0.06 * bulge]} scale={0.055} castShadow />
        </group>
      </group>
      {open > 0.02 && inside}
    </group>
  );
};
export const Hall: React.FC<{ dark?: number; z?: number; children?: React.ReactNode }> = ({ dark = 0, z = -1.2, children }) => (
  <>
    <color attach="background" args={["#1c1640"]} />
    <RoomLight k={lerp(0.3, 0.08, dark)} />
    <hemisphereLight args={["#efe6ff", "#5a4a9c", lerp(0.85, 0.25, dark)]} />
    <Sun target={[0, 0.8, 0]} dir={[0.5, 1.1, 1.2]} size={5.5} dist={14} color="#fff0dc" intensity={lerp(2.3, 0.35, dark)} />
    <mesh geometry={BOX} material={M.wall} position={[0, 2.2, z - 0.2]} scale={[26, 6, 0.1]} receiveShadow />
    {Array.from({ length: 23 }).map((_, i) => <mesh key={i} geometry={BOX} material={M.wall2} position={[-11 + i, 2.2, z - 0.14]} scale={[0.5, 6, 0.04]} receiveShadow />)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 16]} /><meshStandardMaterial color="#3a2f78" roughness={0.42} /></mesh>
    <mesh position={[0, 0.006, 0.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 2.2]} /><meshStandardMaterial color="#d8344a" roughness={0.95} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} position={[0, 0.009, 0.6 + s * 1.0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[30, 0.08]} /><meshStandardMaterial color="#ffd23f" roughness={0.9} /></mesh>)}
    {children}
  </>
);
const NoteAt: React.FC<{ p: V3; r: V3; i: number; s?: number }> = ({ p, r, i, s = 1 }) => <group position={p} rotation={r} scale={s}><mesh geometry={note} material={i % 3 ? M.cash : M.cash2} castShadow /><mesh position={[0, 0.0075, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.03, 16]} /><meshBasicMaterial color="#e9ffe4" /></mesh></group>;
/** notes blown out of a doorway. a = seconds since */
export const CashBurst: React.FC<{ a: number; at: V3; n: number; v?: number; seed?: number; floor?: number }> = ({ a, at, n, v = 1, seed = 0, floor = 0.02 }) => a <= 0 ? null : (
  <>{Array.from({ length: n }).map((_, i) => {
    const h = (k: number) => hash(i * k + seed), t0 = 0.5 * h(3), u = a - t0;
    if (u <= 0) return null;
    const th = (h(5) - 0.5) * 2.2, sp = (0.7 + 1.3 * h(7)) * v, up = (1.3 + 1.8 * h(11)) * v;
    const e = 1 - Math.exp(-1.5 * u);
    const y = at[1] + (h(13) - 0.3) * 0.9 + up * e - 0.9 * u * u;
    const land = y <= floor;
    return <NoteAt key={i} i={i} p={[at[0] + Math.sin(th) * sp * e, Math.max(floor + 0.012 * h(17), y), at[2] + Math.cos(th) * sp * e]} r={land ? [0, h(19) * 6, 0] : [u * (3 + 4 * h(23)) + i, u * 2 + i, u * 3 * h(29)]} s={1.25} />;
  })}</>
);
/** a pile of banded stacks */
export const Pile: React.FC<{ at: V3; n: number; s?: number; spread?: number }> = ({ at, n, s = 1, spread = 1 }) => (
  <group position={at} scale={s}>{Array.from({ length: n }).map((_, i) => { const l = Math.floor(Math.sqrt(i * 0.9)), r = 0.34 * spread * Math.sqrt(hash(i * 3 + 1)) * (1.4 - 0.08 * l); const a = hash(i * 7) * 6.28; return <group key={i} position={[r * Math.cos(a), 0.05 + Math.floor(i / 7) * 0.085, r * Math.sin(a) * 0.7]} rotation={[0, hash(i * 11) * 3, 0]}><mesh geometry={BOX} material={i % 2 ? M.cash : M.cash2} scale={[0.27, 0.085, 0.14]} castShadow receiveShadow /><mesh geometry={BOX} material={M.band} scale={[0.075, 0.089, 0.144]} /></group>; })}</group>
);
/** the one behind the wrong door. gape 0 shut .. 1 wide, lick 0..1 */
export const Monster: React.FC<{ t: number; at: V3; s?: number; gape: number; lick?: number; look?: [number, number]; happy?: number }> = ({ t, at, s = 1, gape, lick = 0, look = [0, 0], happy = 0 }) => {
  const g = clamp01(gape);
  return (
    <group position={at} scale={s}>
      <mesh geometry={BALL} material={M.skin} position={[0, 0.95, -0.35]} scale={[0.56, 0.98, 0.42]} castShadow />
      {Array.from({ length: 26 }).map((_, i) => <mesh key={i} geometry={cone} material={M.skin} position={[0.5 * Math.cos(i * 0.483) * 0.98, 0.95 + 0.92 * Math.sin(i * 0.483), -0.28]} rotation={[0, 0, i * 0.483 - Math.PI / 2]} scale={[0.07, 0.17, 0.07]} />)}
      {[[-0.2, 1.58, 0.13], [0.2, 1.55, 0.15], [0, 1.74, 0.09]].map(([x, y, r], i) => <group key={i} position={[x, y, 0.0]}><mesh geometry={BALL} material={M.eye} scale={r} /><mesh geometry={BALL} material={M.pup} position={[r * 0.35 * look[0], r * 0.35 * look[1], r * 0.86]} scale={[r * 0.24, r * 0.5, r * 0.2]} /><group rotation={[lerp(-1.1, 0.25, happy), 0, 0]}><mesh material={M.skin} scale={r * 1.07}><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh></group></group>)}
      <group position={[0, 0.86, 0.02]}>
        <mesh material={M.gum} scale={[0.42, 0.03 + 0.5 * g, 1]}><circleGeometry args={[1, 48]} /></mesh>
        <mesh position={[0, -0.02, 0.004]} scale={[0.34, 0.41 * g + 0.001, 1]}><circleGeometry args={[1, 40]} /><meshBasicMaterial color="#1c0410" /></mesh>
        <mesh geometry={BALL} material={M.tongue} position={[0, -0.3 * g - 0.05 * lick, 0.03 + 0.16 * lick]} scale={[0.19, 0.07 + 0.05 * g, 0.1 + 0.34 * lick]} rotation={[0.35 * lick + 0.06 * Math.sin(t * 7), 0, 0]} />
        {[-1, 1].map((q) => Array.from({ length: 8 }).map((_, i) => { const u = (i + 0.5) / 8 * 2 - 1, y = q * (0.03 + 0.5 * g) * Math.sqrt(Math.max(0, 1 - u * u * 0.9)); return <mesh key={`${q}${i}`} geometry={cone} material={M.tooth} position={[u * 0.39, y - q * 0.055, 0.03]} rotation={[0, 0, q > 0 ? Math.PI : 0]} scale={[0.047, 0.13 + 0.05 * hash(i * 3 + q), 0.047]} castShadow />; }))}
      </group>
    </group>
  );
};
export const Bag: React.FC<{ s?: number }> = ({ s = 1 }) => <group scale={s}><mesh geometry={BALL} position={[0, -0.24, 0]} scale={[0.27, 0.28, 0.24]} castShadow><meshStandardMaterial color="#c99a5b" roughness={0.9} /></mesh><mesh geometry={CYL} position={[0, 0.03, 0]} scale={[0.075, 0.07, 0.075]}><meshStandardMaterial color="#e2483a" /></mesh><mesh position={[0, -0.24, 0.245]}><circleGeometry args={[0.11, 24]} /><meshBasicMaterial color="#7fcf83" /></mesh></group>;
