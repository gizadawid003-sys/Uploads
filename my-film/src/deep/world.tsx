import { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { foliageGeo } from "../hop/props";
import { V3, clamp01, hash, lerp } from "../kit";
import { RoomLight } from "../kit/fx";
import { BALL, BOX, CYL, rbox, std } from "../kit/room";

export const W = 2.3, H = 2.5, D = 1.7;
const M = { frame: std("#e5a92c", 0.35, 0.55), dark: std("#33302f", 0.55, 0.4), panel: std("#6a4632", 0.45), panel2: std("#7f5640", 0.42), floor: std("#2f3a4a", 0.6), steel: std("#c9d0da", 0.25, 1), red: std("#e5261f", 0.35), white: std("#fbf6ec", 0.5), green: std("#1f8a5f", 0.3), wood: std("#8a5a32", 0.8), rail: std("#aab2bd", 0.3, 0.9), tile: std("#fdf6e6", 0.18) };
const btn = rbox(0.3, 0.3, 0.1, 0.05);
const arrow = (() => { const g = new THREE.ConeGeometry(0.075, 0.13, 3); g.rotateX(Math.PI / 2); g.rotateZ(0); return g; })();
/** one button. it points down. */
export const Panel: React.FC<{ at: V3; spin?: number; press: number; hot?: number; s?: number }> = ({ at, spin = 0, press, hot = 0, s = 1 }) => (
  <group position={at} rotation={[0, spin, 0]} scale={s}>
    <mesh geometry={BOX} material={M.steel} position={[0, -0.1, 0]} scale={[0.44, 0.44, 0.05]} castShadow receiveShadow />
    <mesh geometry={btn} position={[0, -0.1, 0.05 - 0.045 * press]} castShadow><meshPhysicalMaterial color="#e5261f" roughness={0.25} clearcoat={0.8} emissive="#ff2a10" emissiveIntensity={0.25 + 1.1 * press + 0.6 * hot} /></mesh>
    <mesh position={[0, -0.1, 0.108 - 0.045 * press]} rotation={[0, 0, Math.PI]}><circleGeometry args={[0.095, 3, Math.PI / 2]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
  </group>
);
/** open-fronted lift: the camera always looks in through the doorway */
export const Lift: React.FC<{ door?: number; hot?: number; press?: number; narrow?: number; children?: React.ReactNode }> = ({ door = 1, hot = 0, press = 0, narrow = 1, children }) => {
  const w = W * narrow, h = w / 2;
  const glow = new THREE.Color("#ffe9c0").lerp(new THREE.Color("#ff8a4a"), hot);
  return (
    <group>
      <mesh geometry={BOX} material={M.panel} position={[0, 0.3, -D / 2]} scale={[w, 0.6, 0.06]} receiveShadow />
      {[-0.33, 0, 0.33].map((x) => <mesh key={x} geometry={BOX} material={M.panel2} position={[x * w, 0.3, -D / 2 + 0.04]} scale={[0.27 * w, 0.42, 0.03]} receiveShadow />)}
      {[0.62, H - 0.06].map((y) => <mesh key={y} geometry={BOX} material={M.frame} position={[0, y, -D / 2]} scale={[w, 0.08, 0.09]} castShadow />)}
      {[-0.5, -0.17, 0.17, 0.5].map((x) => <mesh key={`p${x}`} geometry={BOX} material={M.frame} position={[x * w, H / 2 + 0.25, -D / 2]} scale={[0.06, H - 0.6, 0.06]} castShadow />)}
      {[-1, 1].map((s) => <group key={s}><mesh geometry={BOX} material={M.panel} position={[s * h, H / 2, 0]} scale={[0.06, H, D]} receiveShadow /><mesh geometry={CYL} material={M.steel} position={[s * (h - 0.08), 0.92, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.025, D * 0.86, 0.025]} castShadow /><mesh geometry={BOX} material={M.frame} position={[s * (h + 0.05), H / 2, D / 2]} scale={[0.16, H + 0.16, 0.12]} castShadow /></group>)}
      <mesh geometry={BOX} material={M.floor} position={[0, -0.04, 0]} scale={[w, 0.08, D]} receiveShadow />
      <mesh geometry={BOX} material={M.dark} position={[0, H + 0.03, 0]} scale={[w, 0.06, D]} />
      <mesh geometry={BOX} position={[0, H - 0.02, 0]} scale={[w * 0.6, 0.03, 0.5]}><meshBasicMaterial color={glow} toneMapped={false} /></mesh>
      <mesh geometry={BOX} material={M.frame} position={[0, H + 0.12, D / 2]} scale={[w + 0.34, 0.26, 0.14]} castShadow />
      <mesh geometry={BOX} material={M.frame} position={[0, -0.12, D / 2]} scale={[w + 0.34, 0.2, 0.14]} castShadow />
      <pointLight position={[0, H - 0.35, 0.25]} color={glow} intensity={5.5} distance={5} />
      {[-1, 1].map((s) => <mesh key={`d${s}`} geometry={BOX} material={M.steel} position={[s * (h / 2 + door * h * 0.98), H / 2, D / 2 - 0.02]} scale={[h, H, 0.03]} visible={door < 0.97} castShadow />)}
      {children}
    </group>
  );
};
/** strata: clay, chalk, stone, dark basement rock, then rock that glows */
const LAYERS: [number, string, string][] = [[0, "#8a5a36", "#a9764a"], [30, "#b98d5c", "#8f6a45"], [120, "#d9cfb4", "#b9ab8b"], [900, "#8b8f97", "#6b7079"], [2600, "#5b4c4a", "#43383a"], [6500, "#5a2f28", "#3c2222"], [11000, "#8c3218", "#4b1c14"], [30000, "#ff6a1a", "#b52a08"]];
export const rockAt = (m: number, j = 0) => { let i = LAYERS.findIndex((l) => m < l[0]); if (i < 0) i = LAYERS.length; const a = LAYERS[Math.max(0, i - 1)], b = LAYERS[Math.min(LAYERS.length - 1, i)]; const k = clamp01((Math.log(m + 20) - Math.log(a[0] + 20)) / Math.max(0.01, Math.log(b[0] + 20) - Math.log(a[0] + 20))); return new THREE.Color(a[1 + j]).lerp(new THREE.Color(b[1 + j]), k * 0.85); };
const stones = (() => { const c = new Map<string, THREE.BufferGeometry>(); return (seed: number, inner: number) => { const key = `${seed}-${inner}`; if (c.has(key)) return c.get(key)!; const l: THREE.BufferGeometry[] = []; for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1; const g = foliageGeo.clone(); const x = inner + 0.35 + 2.0 * hash(i * 3 + seed); const z = 0.95 - 1.2 * hash(i * 5 + seed); const r = 0.26 + 0.3 * hash(i * 7 + seed); g.rotateX(i); g.rotateY(i * 2.1); g.scale(r * 1.2, r * 0.75, r); g.translate(s * x, 6 * hash(i * 11 + seed) - 3, z - 0.35 * (x - inner)); l.push(g); } const m = mergeGeometries(l.map((g) => g.toNonIndexed ? (g.index ? g.toNonIndexed() : g) : g))!; c.set(key, m); return m; }; })();
const face = (() => { let m: THREE.BufferGeometry | null = null; return () => { if (m) return m; const l: THREE.BufferGeometry[] = []; for (let i = 0; i < 80; i++) { const g = foliageGeo.clone(); const r = 0.3 + 0.32 * hash(i * 7); g.rotateX(i * 1.3); g.rotateY(i * 2.1); g.scale(r * 1.3, r * 0.7, 0.34); g.translate(4.2 * (hash(i * 3) - 0.5), 6 * hash(i * 11) - 3, 0.25 * hash(i * 5)); l.push(g.index ? g.toNonIndexed() : g); } m = mergeGeometries(l)!; return m; }; })();
/** the rock on both sides of the lift, scrolling up as you drop. `blur` stretches it */
export const Shaft: React.FC<{ y: number; m: number; blur?: number; inner?: number; seams?: "gold" | "lava" | null }> = ({ y, m, blur = 0, inner = 1.28, seams }) => {
  const a = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.95 }), []);
  const back = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 1 }), []);
  a.color.copy(rockAt(m)); back.color.copy(rockAt(m, 1));
  const hot = clamp01((m - 9000) / 14000);
  a.emissive.set("#ff3a08"); a.emissiveIntensity = 0.55 * hot; back.emissive.set("#ff3a08"); back.emissiveIntensity = 0.35 * hot;
  const off = ((y % 6) + 6) % 6;
  return (
    <group>
      <mesh geometry={BOX} material={back} position={[0, 1, -2.3]} scale={[12, 16, 0.3]} receiveShadow />
      {[-1, 0, 1].map((i) => <mesh key={`w${i}`} geometry={face()} material={a} position={[0, i * 6 + off + 1, -2.0]} scale={[1, 1 + 0.9 * blur, 1]} receiveShadow />)}
      {Array.from({ length: 5 }).map((_, i) => { const yy = (((i * 2.4 + y) % 12) + 12) % 12 - 4.5; return <group key={`l${i}`} position={[i % 2 ? 0.95 : -0.95, yy, -1.55]}><mesh geometry={BALL} scale={[0.09, 0.09 + 0.5 * blur, 0.07]}><meshBasicMaterial color={hot > 0.3 ? "#ffb050" : "#ffe9a8"} toneMapped={false} /></mesh></group>; })}
      {[-1, 0, 1].map((i) => <group key={i} position={[0, i * 6 + off + 1 - 0, 0]} scale={[1, 1 + 0.9 * blur, 1]}><mesh geometry={stones(3, inner)} material={a} castShadow receiveShadow /></group>)}
      {seams && Array.from({ length: 34 }).map((_, i) => { const s = i % 2 ? 1 : -1; return <mesh key={i} geometry={foliageGeo} position={[s * (inner + 0.28 + 0.9 * hash(i * 3)), ((6 * hash(i * 7) + off) % 6) - 1.6, 1.02 - 0.3 * hash(i)]} rotation={[i, i, i]} scale={[0.07 + 0.07 * hash(i * 9), 0.05, 0.05]}>{seams === "gold" ? <meshStandardMaterial color="#ffce3a" metalness={1} roughness={0.22} emissive="#a86a00" emissiveIntensity={0.5} /> : <meshBasicMaterial color="#ffa030" toneMapped={false} />}</mesh>; })}
      {[-1, 1].map((s) => <mesh key={s} geometry={BOX} material={M.rail} position={[s * (inner + 0.02), 1, 0.7]} scale={[0.05, 16, 0.07]} />)}
      {Array.from({ length: 7 }).map((_, i) => <mesh key={i} geometry={BOX} material={M.dark} position={[0, ((i * 1.6 + y) % 11.2 + 11.2) % 11.2 - 4.4, -1.28]} scale={[2 * inner + 0.5, 0.12, 0.1]} />)}
    </group>
  );
};
export const Lights: React.FC<{ warm: number; k?: number }> = ({ warm, k = 1 }) => (
  <>
    <RoomLight k={0.2 * k} />
    <hemisphereLight args={[new THREE.Color("#dfe8ff").lerp(new THREE.Color("#ffb27a"), warm), new THREE.Color("#5a4a42").lerp(new THREE.Color("#b03a10"), warm), 0.75 * k]} />
    <directionalLight position={[1.6, 3.6, 5]} color={new THREE.Color("#fff3e0").lerp(new THREE.Color("#ff9a58"), warm)} intensity={1.9 * k} />
  </>
);
/** a deep station platform seen over the lift's shoulder: tiled tunnel, train sliding in */
export const Station: React.FC<{ t: number; train: number }> = ({ t, train }) => (
  <group>
    <mesh position={[0, 0.9, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[2.5, 2.5, 26, 48, 1, true, Math.PI * 0.5, Math.PI]} /><meshStandardMaterial color="#fdf3dc" roughness={0.3} side={THREE.DoubleSide} /></mesh>
    {Array.from({ length: 19 }).map((_, i) => <mesh key={i} position={[-9 + i, 0.9, 0]} rotation={[Math.PI / 2, Math.PI / 2, 0]}><torusGeometry args={[2.47, 0.03, 6, 40, Math.PI]} /><meshStandardMaterial color={i % 4 ? "#e8dcc0" : "#b02a30"} roughness={0.4} /></mesh>)}
    <mesh geometry={BOX} position={[0, -0.6, 1.3]} scale={[26, 1.2, 2.6]} receiveShadow><meshStandardMaterial color="#8a8d94" roughness={0.75} /></mesh>
    <mesh geometry={BOX} position={[0, 0.006, 0.22]} scale={[26, 0.02, 0.12]}><meshStandardMaterial color="#ffd23f" /></mesh>
    <group position={[lerp(-15, 0, train), 0.62, -1.15]}>
      <mesh geometry={trainG} castShadow><meshPhysicalMaterial color="#d8323a" roughness={0.3} clearcoat={0.6} /></mesh>
      <mesh geometry={BOX} position={[0, -0.55, 0.02]} scale={[11.8, 0.3, 1.55]} material={M.floor} />
      {Array.from({ length: 7 }).map((_, i) => <group key={i} position={[-4.8 + i * 1.6, 0.18, 0.79]}><mesh geometry={BOX} scale={[i % 2 ? 0.95 : 0.7, i % 2 ? 0.62 : 1.15, 0.03]} position={[0, i % 2 ? 0.05 : -0.2, 0]}><meshStandardMaterial color={i % 2 ? "#9fd0f2" : "#f0e6d2"} emissive="#fff0c0" emissiveIntensity={i % 2 ? 0.25 : 0} roughness={0.25} /></mesh>{!(i % 2) && <mesh geometry={BOX} position={[0, 0.05, 0.02]} scale={[0.5, 0.5, 0.02]}><meshStandardMaterial color="#cfe6ff" emissive="#fff0c0" emissiveIntensity={0.5} /></mesh>}</group>)}
    </group>
    {[-3, 0, 3].map((x) => <mesh key={x} geometry={BOX} position={[x, 3.1, 0.5]} scale={[1.5, 0.05, 0.12]}><meshBasicMaterial color="#fffbe8" toneMapped={false} /></mesh>)}
    {void t}
  </group>
);
const trainG = rbox(12, 1.7, 1.55, 0.35);
/** the deepest mine: timber, gold, a very sweaty working day */
export const Mine: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {Array.from({ length: 74 }).map((_, i) => { const a = Math.PI * hash(i * 3), z = -0.2 - 6.5 * hash(i * 5); return <mesh key={i} geometry={foliageGeo} position={[2.35 * Math.cos(a), 0.1 + 2.7 * Math.sin(a), z]} rotation={[i, i * 2, 0]} scale={0.55 + 0.4 * hash(i * 7)} receiveShadow><meshStandardMaterial color={["#6a5148", "#594540", "#745a4c"][i % 3]} roughness={0.95} /></mesh>; })}
    {Array.from({ length: 30 }).map((_, i) => { const a = Math.PI * (0.06 + 0.88 * hash(i * 3 + 1)), z = 0.1 - 4.5 * hash(i * 5 + 2); return <mesh key={i} geometry={foliageGeo} position={[1.84 * Math.cos(a), 0.12 + 2.2 * Math.sin(a), z]} rotation={[i, i * 2, 0]} scale={0.07 + 0.09 * hash(i * 9)}><meshStandardMaterial color="#ffd040" metalness={1} roughness={0.2} emissive="#b87400" emissiveIntensity={0.55} /></mesh>; })}
    {[-0.6, -2.4, -4.2].map((z) => <group key={z} position={[0, 0, z]}>{[-1, 1].map((s) => <mesh key={s} geometry={CYL} material={M.wood} position={[s * 1.55, 1.15, 0]} rotation={[0, 0, s * 0.06]} scale={[0.1, 2.3, 0.1]} castShadow />)}<mesh geometry={BOX} material={M.wood} position={[0, 2.32, 0]} scale={[3.5, 0.2, 0.2]} castShadow /><mesh geometry={BALL} position={[0, 2.08, 0.05]} scale={0.075}><meshBasicMaterial color="#ffdf90" toneMapped={false} /></mesh><pointLight position={[0, 1.95, 0.3]} color="#ffb060" intensity={5 + 0.4 * Math.sin(t * 7 + z)} distance={5} /></group>)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} receiveShadow><planeGeometry args={[8, 14]} /><meshStandardMaterial color="#6b5548" roughness={1} /></mesh>
    {[-0.32, 0.32].map((x) => <mesh key={x} geometry={BOX} material={M.rail} position={[x, 0.03, -2.4]} scale={[0.05, 0.05, 9]} />)}
    {Array.from({ length: 12 }).map((_, i) => <mesh key={i} geometry={BOX} material={M.wood} position={[0, 0.012, 0.9 - i * 0.62]} scale={[0.95, 0.03, 0.14]} />)}
  </group>
);
export const Helmet: React.FC<{ c?: string }> = ({ c = "#ffcf2e" }) => (
  <group position={[0, 0.3, 0.02]} rotation={[-0.1, 0, 0]}><mesh castShadow><sphereGeometry args={[0.41, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial color={c} roughness={0.35} clearcoat={0.6} side={THREE.DoubleSide} /></mesh><mesh position={[0, 0.01, 0.06]} scale={[1, 0.05, 1.12]} geometry={BALL}><meshBasicMaterial visible={false} /></mesh><mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.415, 0.035, 10, 40]} /><meshPhysicalMaterial color={c} roughness={0.35} /></mesh><mesh geometry={CYL} position={[0, 0.2, 0.36]} rotation={[1.2, 0, 0]} scale={[0.075, 0.07, 0.075]} material={M.dark} /><mesh geometry={BALL} position={[0, 0.215, 0.4]} scale={0.055}><meshBasicMaterial color="#fffbd6" toneMapped={false} /></mesh></group>
);
/** sweat, steam */
export const Sweat: React.FC<{ t: number; at: V3; n?: number; seed?: number }> = ({ t, at, n = 7, seed = 0 }) => <>{Array.from({ length: n }).map((_, i) => { const u = (t * 1.1 + hash(i + seed)) % 1, a = (hash(i * 3 + seed) - 0.5) * 2.3; return <mesh key={i} geometry={BALL} position={[at[0] + Math.sin(a) * (0.42 + 0.22 * u), at[1] + 0.35 + 0.25 * u - 0.9 * u * u, at[2] + Math.cos(a) * 0.4]} scale={[0.022, 0.033, 0.022]}><meshPhysicalMaterial color="#aee4ff" roughness={0.05} clearcoat={1} /></mesh>; })}</>;
export const Cap: React.FC = () => (
  <group position={[0, 0.44, 0]} rotation={[-0.12, 0, 0.08]}><mesh geometry={CYL} position={[0, 0.07, 0]} scale={[0.27, 0.17, 0.27]} castShadow><meshStandardMaterial color="#5a0d12" roughness={0.6} /></mesh><mesh geometry={CYL} position={[0, 0.0, 0]} scale={[0.275, 0.05, 0.275]} material={M.frame} /><mesh position={[0, -0.005, 0.24]} rotation={[0.2, 0, 0]} geometry={BALL} scale={[0.22, 0.022, 0.15]}><meshStandardMaterial color="#1a0a0c" roughness={0.3} /></mesh>{[-1, 1].map((s) => <mesh key={s} position={[s * 0.33, 0.05, 0]} rotation={[0, 0, -s * 0.45]} castShadow><coneGeometry args={[0.07, 0.27, 16]} /><meshStandardMaterial color="#fff0d8" roughness={0.4} /></mesh>)}</group>
);
export { M as DM };
void arrow;
