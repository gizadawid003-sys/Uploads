/* v9 set: one cosy room that can be any hour of any day. Used by the blink and shadow stories. */
import { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Sun } from "../core/rig";
import { foliageGeo } from "../hop/props";
import { V3, hash, lerp, smooth, win } from ".";
import { RoomLight } from "./fx";

export const std = (c: string, r = 0.6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const CYL = new THREE.CylinderGeometry(1, 1, 1, 40);
export const BALL = new THREE.SphereGeometry(1, 28, 20);
export const rbox = (w: number, h: number, d: number, r = 0.03) => new RoundedBoxGeometry(w, h, d, 3, r);
const M = { wood: std("#9c6236", 0.5), dark: std("#5d3a22", 0.55), white: std("#fbf6ec", 0.5), brass: std("#d8a540", 0.28, 0.9), red: std("#e2483a", 0.5), teal: std("#2f8f8b", 0.5), black: std("#1b1a22", 0.4), leaf: std("#4d9a3f", 0.8), dust: std("#cfc6b4", 0.95), pot: std("#c8653a", 0.8) };
export const RM = M;
const seat = rbox(0.62, 0.1, 0.56, 0.04), back = rbox(0.62, 0.7, 0.09, 0.04), top = rbox(1.7, 0.09, 0.86, 0.04);

const paper = (a: string, b: string) => {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = a; x.fillRect(0, 0, 256, 256);
  x.fillStyle = b;
  for (let i = 0; i < 4; i++) x.fillRect(i * 64, 0, 30, 256);
  x.fillStyle = "rgba(255,255,255,0.14)";
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 64 + 47, j * 64 + (i % 2) * 32 + 16, 6, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 2.4); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const KEYS: [number, string][] = [[0, "#1b2a5e"], [5, "#2b3a78"], [6.6, "#ff9e72"], [8.5, "#8fd2ff"], [16, "#74c4ff"], [18.6, "#ffb05c"], [20, "#4a3f8c"], [22, "#1b2a5e"], [24, "#1b2a5e"]];
export const skyAt = (h: number) => {
  const x = ((h % 24) + 24) % 24;
  const i = KEYS.findIndex((k, j) => x >= k[0] && x <= (KEYS[j + 1]?.[0] ?? 24));
  const a = KEYS[Math.max(0, i)], b = KEYS[Math.min(KEYS.length - 1, Math.max(0, i) + 1)];
  return new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), (x - a[0]) / Math.max(0.01, b[0] - a[0]));
};
export const dayAt = (h: number) => { const x = ((h % 24) + 24) % 24; return smooth(win(x, 5.2, 8)) * (1 - smooth(win(x, 17.6, 20.6))); };

export const Clock: React.FC<{ h: number; at: V3; s?: number }> = ({ h, at, s = 1 }) => (
  <group position={at} scale={s}>
    <mesh geometry={CYL} material={M.brass} rotation={[Math.PI / 2, 0, 0]} scale={[0.46, 0.08, 0.46]} castShadow />
    <mesh position={[0, 0, 0.045]}><circleGeometry args={[0.4, 40]} /><meshStandardMaterial color="#fffaf0" roughness={0.6} /></mesh>
    {Array.from({ length: 12 }).map((_, i) => { const a = (i / 12) * Math.PI * 2; return <mesh key={i} geometry={BOX} material={M.black} position={[0.33 * Math.sin(a), 0.33 * Math.cos(a), 0.05]} rotation={[0, 0, -a]} scale={[i % 3 ? 0.016 : 0.032, i % 3 ? 0.05 : 0.08, 0.008]} />; })}
    {([[h / 12, 0.19, 0.042], [h, 0.29, 0.027]] as const).map(([u, l, w], i) => <group key={i} rotation={[0, 0, -u * Math.PI * 2]}><mesh geometry={BOX} material={i ? M.red : M.black} position={[0, l / 2, 0.062 + 0.008 * i]} scale={[w, l, 0.01]} /></group>)}
    <mesh geometry={BALL} material={M.black} position={[0, 0, 0.07]} scale={0.028} />
  </group>
);
/** a pot plant that keeps growing. k 0..1 = tidy, up to 3 = jungle */
export const Plant: React.FC<{ at: V3; k?: number; c?: string }> = ({ at, k = 0.5, c = "#4d9a3f" }) => {
  const m = useMemo(() => std(c, 0.85), [c]);
  return (
    <group position={at}>
      <mesh geometry={CYL} material={M.pot} position={[0, 0.16, 0]} scale={[0.19, 0.32, 0.19]} castShadow receiveShadow />
      {Array.from({ length: 5 }).map((_, i) => <mesh key={i} geometry={foliageGeo} material={m} position={[0.13 * k * Math.sin(i * 2.4), 0.42 + 0.3 * k * (0.4 + 0.5 * hash(i)), 0.12 * k * Math.cos(i * 2.4)]} scale={0.14 + 0.15 * k * (0.6 + 0.4 * hash(i * 3))} rotation={[i, i * 2, 0]} castShadow />)}
    </group>
  );
};
export const Chair: React.FC<{ at: V3; spin?: number; m?: THREE.Material }> = ({ at, spin = 0, m = M.red }) => (
  <group position={at} rotation={[0, spin, 0]}>
    <mesh geometry={seat} material={m} position={[0, 0.36, 0]} castShadow receiveShadow /><mesh geometry={back} material={m} position={[0, 0.78, -0.26]} castShadow />
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => <mesh key={`${x}${z}`} geometry={CYL} material={M.dark} position={[x * 0.25, 0.16, z * 0.22]} scale={[0.026, 0.33, 0.026]} castShadow />)}
  </group>
);
/** knee-high so it never hides a face */
export const Table: React.FC<{ at: V3; h?: number }> = ({ at, h = 0.5 }) => (
  <group position={at}>
    <mesh geometry={top} material={M.wood} position={[0, h - 0.045, 0]} castShadow receiveShadow />
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => <mesh key={`${x}${z}`} geometry={CYL} material={M.dark} position={[x * 0.72, (h - 0.08) / 2, z * 0.32]} scale={[0.035, h - 0.08, 0.035]} castShadow />)}
  </group>
);
const web = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t; const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!; x.strokeStyle = "rgba(255,255,255,0.85)"; x.lineWidth = 2; for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(250 * Math.cos(a), 250 * Math.sin(a)); x.stroke(); } for (let r = 1; r < 7; r++) { x.beginPath(); for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2, q = r * 38 * (i % 2 ? 0.92 : 1); if (i) x.lineTo(q * Math.cos(a), q * Math.sin(a)); else x.moveTo(q, 0); } x.stroke(); } t = new THREE.CanvasTexture(c); return t; }; })();
export const Web: React.FC<{ at: V3; s: number; flip?: boolean; o?: number }> = ({ at, s, flip, o = 0.8 }) => <mesh position={at} scale={[flip ? -s : s, s, 1]}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={web()} transparent opacity={o} side={THREE.DoubleSide} depthWrite={false} /></mesh>;

/** @param h hour of the day (keeps counting past 24)  @param ruin 0..1 dust, webs and jungle  @param season window hills colour */
export const Room: React.FC<{ h: number; ruin?: number; a?: string; b?: string; hills?: string; dim?: number; window?: boolean; clock?: boolean; lampOn?: number; children?: React.ReactNode }> = ({ h, ruin = 0, a = "#f2b659", b = "#eda944", hills = "#5fae4c", dim = 1, window: win_ = true, clock = true, lampOn, children }) => {
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ map: paper(a, b), roughness: 0.9 }), [a, b]);
  const d = dayAt(h);
  const lamp = lampOn ?? 1 - d;
  wall.color.set("#ffffff").lerp(new THREE.Color("#8d8f78"), ruin * 0.8);
  const x = ((h % 24) + 24) % 24;
  const sx = lerp(-1.3, 1.3, win(x, 5, 20));
  return (
    <>
      <color attach="background" args={["#1a1420"]} />
      <RoomLight k={lerp(0.14, 0.32, d) * dim} />
      <hemisphereLight args={[d > 0.5 ? "#fff3e0" : "#dcd6ff", "#a8744a", lerp(0.62, 0.95, d) * dim]} />
      <Sun target={[0, 0.7, 0]} dir={[sx * 0.7, 1.05, 1]} size={4.4} dist={14} color={d > 0.4 ? "#ffefd2" : "#efe0f2"} intensity={lerp(0.9, 2.5, d) * dim} />
      {lamp > 0.02 && <pointLight position={[1.9, 2.0, 0.5]} color="#ffbf70" intensity={11 * lamp * dim} distance={8} />}
      <mesh position={[0, 1.9, -1.9]} material={wall} receiveShadow><planeGeometry args={[11, 5]} /></mesh>
      <mesh geometry={BOX} material={M.white} position={[0, 0.09, -1.87]} scale={[11, 0.18, 0.05]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[14, 12]} /><meshStandardMaterial color={ruin > 0.5 ? "#8a7a5c" : "#b9793f"} roughness={0.55} /></mesh>
      {Array.from({ length: 15 }).map((_, i) => <mesh key={i} geometry={BOX} position={[-4.2 + i * 0.6, 0.002, 0]} scale={[0.014, 0.004, 12]}><meshStandardMaterial color="#8e5629" /></mesh>)}
      <mesh position={[0, 0.012, 0.35]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[1.75, 64]} /><meshStandardMaterial color={ruin > 0.5 ? "#7d8f6a" : "#cf4c3f"} roughness={0.95} /></mesh>
      <mesh position={[0, 0.016, 0.35]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><ringGeometry args={[1.42, 1.55, 64]} /><meshStandardMaterial color="#ffe3b0" roughness={0.95} /></mesh>
      {win_ && (
        <group position={[-0.95, 2.15, -1.86]}>
          <mesh geometry={BOX} material={M.white} scale={[1.5, 1.5, 0.1]} castShadow />
          <mesh position={[0, 0, 0.055]}><planeGeometry args={[1.32, 1.32]} /><meshBasicMaterial color={skyAt(h)} toneMapped={false} /></mesh>
          <mesh position={[lerp(-0.72, 0.72, win(x, 6, 19.5)), -0.3 + 0.75 * Math.sin(Math.PI * win(x, 6, 19.5)), 0.058]} visible={x > 6.2 && x < 19.2 && Math.abs(lerp(-0.72, 0.72, win(x, 6, 19.5))) < 0.56}><circleGeometry args={[0.1, 32]} /><meshBasicMaterial color="#fff3b0" toneMapped={false} /></mesh>
          {d < 0.5 && <mesh position={[0.3, 0.32, 0.058]}><circleGeometry args={[0.09, 32]} /><meshBasicMaterial color="#f4f1ff" toneMapped={false} /></mesh>}
          {[[-0.35, 0.5], [0.3, 0.62], [0.02, 0.36]].map(([p, r], i) => <mesh key={i} position={[p, -0.66 + (i === 2 ? 0 : 0), 0.06 + i * 0.002]} scale={[r, r * 0.62, 1]}><circleGeometry args={[0.6, 32, 0, Math.PI]} /><meshBasicMaterial color={new THREE.Color(hills).multiplyScalar((0.35 + 0.65 * d) * (0.85 + 0.12 * i))} toneMapped={false} /></mesh>)}
          <mesh geometry={BOX} material={M.white} position={[0, 0, 0.075]} scale={[0.05, 1.4, 0.05]} /><mesh geometry={BOX} material={M.white} position={[0, 0.05, 0.075]} scale={[1.4, 0.05, 0.05]} />
          <mesh geometry={BOX} material={M.white} position={[0, -0.78, 0.12]} scale={[1.7, 0.07, 0.26]} castShadow />
          {[-1, 1].map((s) => <group key={s} position={[s * 0.88, 0.05, 0.13]}>{[0, 1, 2, 3].map((i) => <mesh key={i} geometry={CYL} material={ruin > 0.5 ? M.dust : M.teal} position={[(i - 1.5) * 0.085, 0, 0.02 * Math.sin(i * 2)]} scale={[0.055, 1.75, 0.05]} castShadow />)}</group>)}
        </group>
      )}
      {clock && <Clock h={h} at={[0.95, 2.3, -1.85]} s={1.12} />}
      {/* floor lamp */}
      <group position={[1.95, 0, -1.2]}>
        <mesh geometry={CYL} material={M.brass} position={[0, 0.85, 0]} scale={[0.022, 1.7, 0.022]} castShadow /><mesh geometry={CYL} material={M.brass} position={[0, 0.02, 0]} scale={[0.2, 0.04, 0.2]} />
        <mesh position={[0, 1.78, 0]}><cylinderGeometry args={[0.16, 0.3, 0.36, 28, 1, true]} /><meshStandardMaterial color="#ffe2b0" emissive="#ffb347" emissiveIntensity={0.1 + 1.1 * lamp * dim} side={THREE.DoubleSide} /></mesh>
      </group>
      <Plant at={[-1.95, 0, -1.25]} k={0.7 + 1.9 * ruin} />
      {ruin > 0.05 && (
        <>
          <Web at={[-1.35, 2.7, -1.6]} s={1.0 * ruin} /><Web at={[1.55, 2.45, -1.5]} s={0.9 * ruin} flip />
          {Array.from({ length: 26 }).map((_, i) => { const u = hash(i * 3 + 1), side = i % 2 ? 1 : -1; return <mesh key={i} geometry={foliageGeo} material={M.leaf} position={[side * (1.18 + 1.0 * hash(i)) - (side < 0 ? 0.55 : 0), lerp(0.05, 3.3, u), -1.74]} scale={[0.22 * ruin, 0.17 * ruin, 0.08]} rotation={[0, 0, i]} />; })}
          {Array.from({ length: 12 }).map((_, i) => <mesh key={`g${i}`} geometry={foliageGeo} material={M.leaf} position={[(i % 2 ? 1 : -1) * (0.9 + 1.1 * hash(i * 7)), 0.03, -1.3 + 1.7 * hash(i * 5)]} scale={[0.17 * ruin, 0.13 * ruin, 0.17 * ruin]} />)}
        </>
      )}
      {children}
    </>
  );
};

/* ---------- things you can stick on a face (use as Actor's `face`) ---------- */
const beard = new THREE.MeshStandardMaterial({ color: "#f3f1ec", roughness: 1 });
export const Beard: React.FC<{ k: number }> = ({ k }) => k <= 0.02 ? null : (
  <group position={[0, -0.27, 0.36]}>
    {Array.from({ length: 17 }).map((_, i) => { const r = Math.floor(i / 5), c = (i % 5) - 2; return <mesh key={i} geometry={foliageGeo} material={beard} position={[c * 0.085 * (1 - 0.17 * r), -0.12 * r * k, 0.07 - 0.02 * Math.abs(c)]} scale={[0.085, 0.1 + 0.05 * k, 0.07]} rotation={[i, i * 2, 0]} castShadow />; })}
    {[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={beard} position={[s * 0.085, 0.155, 0.11]} rotation={[0, 0, -s * 0.35]} scale={[0.1, 0.03, 0.035]} />)}
    {[-1, 1].map((s) => <mesh key={`b${s}`} geometry={foliageGeo} material={beard} position={[s * 0.16, 0.6, 0.05]} scale={[0.1, 0.035, 0.05]} />)}
  </group>
);
/** sticky tape holding both eyelids up */
export const EyeTape: React.FC<{ k?: number; loose?: number }> = ({ k = 1, loose = 0 }) => k <= 0.02 ? null : (
  <>{[-1, 1].map((s) => (
    <group key={s} position={[s * 0.16, 0.285, 0.41]} rotation={[-0.62 + 1.5 * loose, s * 0.24, s * (0.12 + 0.5 * loose)]} scale={k}>
      {[-0.045, 0.045].map((x) => <mesh key={x} geometry={BOX} position={[x, 0.035, 0.012]} rotation={[0, 0, x * 3]} scale={[0.05, 0.2, 0.008]} castShadow><meshStandardMaterial color="#9fd4ff" roughness={0.3} /></mesh>)}
    </group>
  ))}</>
);
export const PartyHat: React.FC<{ c?: string }> = ({ c = "#4fc3ff" }) => (
  <group position={[-0.06, 0.6, 0.06]} rotation={[0.08, 0, 0.18]}><mesh castShadow><coneGeometry args={[0.15, 0.36, 28]} /><meshStandardMaterial color={c} roughness={0.5} /></mesh>{[0, 1, 2].map((i) => <mesh key={i} position={[0, -0.12 + i * 0.09, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.128 - i * 0.037, 0.012, 8, 28]} /><meshStandardMaterial color="#ffe14f" /></mesh>)}<mesh geometry={BALL} position={[0, 0.2, 0]} scale={0.045}><meshStandardMaterial color="#fff" roughness={1} /></mesh></group>
);
