/* Santa, the tree suit, the sleigh, the living room and the snowy roof. */
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { Glow, Puffs, RoomLight, flame } from "../kit/fx";
import { BALL, BOX, CYL, rbox, std } from "../kit/room";
import { Sun } from "../core/rig";
import { Bod, Fruit } from "../float/people";
import type { PipPose } from "../hop/Pip";

const FUR = std("#fffaf2", 1), RED = std("#d5202e", 0.75), DARK = std("#1a1518", 0.45), GOLD = std("#ffc53a", 0.28, 0.65), BARK = std("#6d4327", 0.9), WHITE = std("#fff6e8", 0.7);
const glowM = (c: string, k = 2.4) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.4 });
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/* ---------------- Santa: a big red apple with a beard (body space) ---------------- */
const TUFT = Array.from({ length: 58 }).map((_, i) => {
  const r = Math.floor(i / 13), n = 13 - r * 2.2, u = ((i % 13) / 12) * 2 - 1, a = u * (1.12 - 0.17 * r);
  void n;
  return { p: [0.5 * Math.sin(a), -0.17 - 0.095 * r - 0.03 * hash(i), 0.47 * Math.cos(a) + 0.02 + 0.02 * r] as V3, s: 0.088 + 0.025 * hash(i * 3) };
}).filter((q) => !(Math.abs(q.p[0]) < 0.13 && q.p[1] > -0.24));
export const HatKit: React.FC<{ droop?: number }> = ({ droop = 0 }) => (
  <group position={[0, 0.4, -0.03]} rotation={[-0.12, 0, 0.05]}>
      {Array.from({ length: 16 }).map((_, i) => { const a = (i / 16) * 6.2832; return <mesh key={i} geometry={BALL} material={FUR} position={[0.33 * Math.cos(a), 0.0, 0.33 * Math.sin(a)]} scale={[0.1, 0.08, 0.1]} castShadow />; })}
      {Array.from({ length: 9 }).map((_, i) => { const u = i / 8, b = droop * u * u; return <mesh key={i} geometry={BALL} material={RED} position={[0.42 * u * u + 0.12 * b, 0.05 + 0.44 * u - 0.4 * u * u * (0.35 + droop), 0.02]} scale={lerp(0.315, 0.075, u ** 0.8)} castShadow />; })}
      <mesh geometry={BALL} material={FUR} position={[0.49 + 0.12 * droop, -0.02 - 0.3 * droop, 0.04]} scale={0.1} castShadow />
    </group>
);
const lashG = new THREE.TorusGeometry(0.1, 0.011, 8, 26, Math.PI * 0.86);
export const SantaKit: React.FC<{ droop?: number; soot?: number; hat?: boolean; brow?: number; shut?: number }> = ({ droop = 0, soot = 0, hat = true, brow = 0, shut = 0 }) => (
  <group>
    {TUFT.map((q, i) => <mesh key={i} geometry={BALL} material={FUR} position={q.p} scale={[q.s, q.s * 1.12, q.s]} castShadow />)}
    {[-1, 1].map((s) => <group key={s}>
      <mesh geometry={BALL} material={FUR} position={[s * 0.1, -0.045, 0.5]} rotation={[0, s * 0.35, s * -0.42]} scale={[0.12, 0.043, 0.05]} castShadow />
      <mesh geometry={BALL} material={FUR} position={[s * 0.165, 0.315 - 0.02 * brow, 0.415]} rotation={[-0.3, s * 0.2, s * (-0.28 * brow - 0.05)]} scale={[0.115, 0.038, 0.04]} />
      <mesh geometry={BALL} position={[s * 0.31, 0.0, 0.385]} rotation={[0, s * 0.6, 0]} scale={[0.065, 0.045, 0.012]}><meshStandardMaterial color="#ff8b86" roughness={0.9} /></mesh>
    </group>)}
    <mesh geometry={BALL} position={[0, 0.03, 0.51]} scale={[0.052, 0.046, 0.048]}><meshStandardMaterial color="#ff6a5e" roughness={0.45} /></mesh>
    {shut > 0.75 && [-1, 1].map((s) => <mesh key={`l${s}`} geometry={lashG} material={DARK} position={[s * 0.157, 0.125, 0.512]} rotation={[-0.12, s * 0.28, Math.PI * 1.07]} scale={[1, 0.72, 1]} />)}
    {hat && <HatKit droop={droop} />}
    {soot > 0.02 && Array.from({ length: 9 }).map((_, i) => { const a = (hash(i * 3) - 0.5) * 2.2, y = 0.35 - 0.6 * hash(i * 7), q = Math.sqrt(Math.max(0, 1 - (y / 0.5) ** 2)); return <mesh key={i} geometry={BALL} position={[0.52 * q * Math.sin(a), y, 0.505 * q * Math.cos(a)]} rotation={[0, a, 0]} scale={[0.05 + 0.05 * hash(i), 0.035, 0.012]}><meshStandardMaterial color="#2b2224" transparent opacity={0.55 * soot} roughness={1} depthWrite={false} /></mesh>; })}
  </group>
);
export const Santa: React.FC<{ t: number; b: Bod; pose?: Partial<PipPose>; droop?: number; soot?: number; brow?: number; blinks?: boolean }> = ({ t, b, pose, droop, soot, brow, blinks }) => <Fruit t={t} b={b} who="santa" color="#cf1f2c" pose={pose} blinks={blinks} hat={<SantaKit droop={droop} soot={soot} brow={brow} shut={pose?.blink ?? 0} />} />;

/* ---------------- needles: the real tree, and the suit with a hole for a face ---------------- */
const needleG = (() => { const g = new THREE.ConeGeometry(0.052, 0.27, 5); g.translate(0, 0.12, 0); return g; })();
const needleM = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 });
const prof = (u: number) => (0.8 * (1 - u) + 0.05) * (0.84 + 0.2 * (1 - ((u * 5.2) % 1))); // tiers
const BULB = ["#ff4a4a", "#ffd23f", "#4fd1ff", "#7be06a", "#ff7ad1"].map((c) => glowM(c, 2.6));
const BULBOFF = ["#a83a3a", "#a88a35", "#3a86a0", "#568f4a", "#9a5080"].map((c) => std(c, 0.3));
const starG = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = (i / 10) * 6.2832 + Math.PI / 2, r = i % 2 ? 0.45 : 1; if (i) s.lineTo(r * Math.cos(a), r * Math.sin(a)); else s.moveTo(r * Math.cos(a), r * Math.sin(a)); } const g = new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 3 }); g.center(); return g; })();
const starM = glowM("#ffd24a", 1.5);
/** y runs from y0 to y1 in the parent's space; `hole` leaves room for Pip's face and arms */
export const Tree: React.FC<{ t: number; hole?: boolean; on?: number; star?: boolean; sway?: number }> = ({ t, hole = false, on = 1, star = true, sway = 0 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = 900, y0 = hole ? -0.62 : -0.62, y1 = hole ? 1.12 : 1.5;
  const spots = useMemo(() => {
    const L: { y: number; a: number; r: number; i: number }[] = [];
    for (let i = 0; i < N; i++) { const u = 1 - Math.sqrt(1 - (i + 0.5) / N), a = i * 2.39996, y = lerp(y0, y1, u), r = prof(u); const f = Math.atan2(Math.sin(a), Math.cos(a)); if (hole && Math.abs(f) < 0.86 && y > -0.3 && y < 0.36) continue; L.push({ y, a, r, i }); }
    return L;
  }, [hole, y0, y1]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
    spots.forEach((q, k) => {
      const r = q.r * (0.72 + 0.2 * hash(q.i)) ;
      o.position.set(r * Math.sin(q.a) + sway * (q.y - y0) * 0.1, q.y, r * Math.cos(q.a));
      d.set(Math.sin(q.a + 0.5 * (hash(q.i * 3) - 0.5)), -0.18 + 0.3 * hash(q.i * 5), Math.cos(q.a + 0.5 * (hash(q.i * 3) - 0.5))).normalize();
      o.quaternion.setFromUnitVectors(up, d); o.scale.setScalar(0.75 + 0.5 * hash(q.i * 7)); o.updateMatrix(); ref.current!.setMatrixAt(k, o.matrix);
      ref.current!.setColorAt(k, c.set("#1d6b3f").lerp(new THREE.Color("#49a45a"), hash(q.i * 11) ** 1.5));
    });
    ref.current!.count = spots.length; ref.current!.instanceMatrix.needsUpdate = true; if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  });
  return (
    <group>
      <mesh material={std("#174d30", 1)} position={[0, (y0 + y1) / 2 - 0.02, hole ? -0.2 : 0]}><coneGeometry args={[hole ? 0.55 : 0.62, y1 - y0, 24]} /></mesh>
      <instancedMesh ref={ref} args={[needleG, needleM, N]} castShadow receiveShadow frustumCulled={false} />
      {spots.filter((q) => q.i % 17 === 5 && Math.cos(q.a) > -0.3).map((q) => { const lit = on > 0.5 && (Math.sin(t * 3.1 + q.i) > -0.55); return <mesh key={q.i} geometry={BALL} material={(lit ? BULB : BULBOFF)[q.i % 5]} position={[q.r * 1.06 * Math.sin(q.a), q.y + 0.02, q.r * 1.06 * Math.cos(q.a)]} scale={0.036} />; })}
      {star && <><mesh geometry={starG} material={starM} position={[0, y1 + 0.1, 0]} rotation={[0, 0.3 * Math.sin(t * 1.5), 0]} scale={0.15} castShadow /><Glow at={[0, y1 + 0.1, 0.1]} s={0.8} color="#ffcf5a" k={0.4 * on} /></>}
    </group>
  );
};

/* ---------------- presents, stocking, sack, slippers ---------------- */
const bowG = new THREE.TorusGeometry(0.5, 0.17, 10, 24);
export const Gift: React.FC<{ at: V3; s?: V3; c?: string; r?: string; rot?: V3; open?: number; tag?: boolean; glow?: number }> = ({ at, s = [0.3, 0.26, 0.3], c = "#ffb92e", r = "#d5202e", rot = [0, 0, 0], open = 0, tag, glow = 0 }) => {
  const m = useMemo(() => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, clearcoat: 0.6 }), [c]), rm = useMemo(() => new THREE.MeshPhysicalMaterial({ color: r, roughness: 0.3, clearcoat: 0.8 }), [r]);
  return (
    <group position={at} rotation={rot}>
      <mesh geometry={BOX} material={m} position={[0, s[1] * 0.4, 0]} scale={[s[0], s[1] * 0.8, s[2]]} castShadow receiveShadow />
      <mesh geometry={BOX} material={rm} position={[0, s[1] * 0.4, 0]} scale={[s[0] * 0.18, s[1] * 0.805, s[2] * 1.015]} />
      <group position={[-open * 1.25, s[1] * 0.88 + 2.5 * open - 2.7 * open * open, -open * 0.1]} rotation={[-open * 0.6, 0, open * 3.4]}>
        <mesh geometry={BOX} material={m} scale={[s[0] * 1.07, s[1] * 0.2, s[2] * 1.07]} castShadow /><mesh geometry={BOX} material={rm} scale={[s[0] * 0.18, s[1] * 0.206, s[2] * 1.085]} /><mesh geometry={BOX} material={rm} scale={[s[0] * 1.085, s[1] * 0.206, s[2] * 0.18]} />
        {[-1, 1].map((q) => <mesh key={q} geometry={bowG} material={rm} position={[q * s[0] * 0.2, s[1] * 0.26, 0]} rotation={[0, q * 0.4, q * 0.5]} scale={[s[0] * 0.4, s[0] * 0.27, s[0] * 0.5]} castShadow />)}<mesh geometry={BALL} material={rm} position={[0, s[1] * 0.18, 0]} scale={s[0] * 0.12} />
      </group>
      {glow > 0 && <><Glow at={[0, s[1], 0.05]} s={1.5} color="#ffd98a" k={glow} /><pointLight position={[0, s[1] + 0.1, 0.4]} color="#ffcf7a" intensity={3.2 * glow} distance={2.2} /></>}
      {tag && <Label at={[s[0] * 0.12, s[1] * 0.36, s[2] * 0.56]} />}
    </group>
  );
};
let tagT: THREE.Texture | null = null;
const Label: React.FC<{ at: V3 }> = ({ at }) => { tagT ??= canvasTex(512, 300, (x) => { x.fillStyle = "#fffaf0"; x.fillRect(0, 0, 512, 300); x.strokeStyle = "#d5202e"; x.lineWidth = 14; x.strokeRect(14, 14, 484, 272); x.fillStyle = "#23171a"; x.font = "800 96px Inter, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("TO:", 256, 92); x.fillStyle = "#d5202e"; x.fillText("SANTA", 256, 198); }); return <mesh position={at} rotation={[0, 0, -0.08]} castShadow><planeGeometry args={[0.3, 0.176]} /><meshStandardMaterial map={tagT} roughness={0.8} side={THREE.DoubleSide} /></mesh>; };

const sockG = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 1); s.lineTo(0.5, 1); s.lineTo(0.46, -0.35); s.quadraticCurveTo(1.35, -0.3, 1.35, -0.85); s.quadraticCurveTo(1.3, -1.25, 0.6, -1.22); s.lineTo(-0.1, -1.2); s.quadraticCurveTo(-0.6, -1.1, -0.52, -0.5); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.14, bevelSegments: 4, curveSegments: 16 }); })();
let pipT: THREE.Texture | null = null;
/** origin = top of the cuff, hanging down */
export const Stocking: React.FC<{ at: V3; rot?: V3; s?: number }> = ({ at, rot = [0, 0, 0], s = 0.16 }) => {
  pipT ??= canvasTex(512, 200, (x) => { x.fillStyle = "#fffaf2"; x.fillRect(0, 0, 512, 200); x.fillStyle = "#e8650f"; x.font = "800 150px Inter, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("PIP", 256, 108); });
  return <group position={at} rotation={rot} scale={s}><group position={[0, -1.2, -0.1]}><mesh geometry={sockG} material={RED} castShadow /><mesh geometry={BALL} material={FUR} position={[1.12, -0.82, 0.1]} scale={[0.34, 0.42, 0.3]} /><mesh geometry={BALL} material={FUR} position={[-0.3, -0.92, 0.1]} scale={[0.34, 0.34, 0.29]} /></group>
    <mesh geometry={rbox(1.36, 0.52, 0.62, 0.2)} material={FUR} position={[0, -0.18, 0]} castShadow /><mesh position={[0, -0.18, 0.325]}><planeGeometry args={[1.0, 0.4]} /><meshStandardMaterial map={pipT} roughness={1} /></mesh></group>;
};
const sackM = std("#a8743f", 0.95);
/** empty: a limp flat bag held by its mouth */
export const Sack: React.FC<{ at: V3; rot?: V3; full?: number; s?: number; t: number }> = ({ at, rot = [0, 0, 0], full = 0, s = 0.6, t }) => {
  const g = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 30, 18, true), []);
  useLayoutEffect(() => {
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j <= 18; j++) for (let i = 0; i <= 30; i++) { const a = (i / 30) * 6.2832, v = j / 18, w = lerp(0.2, lerp(0.34, 0.62, full), smooth(v * 1.5)) * (v > 0.93 ? 1 - (v - 0.93) * 11 : 1), fl = 0.045 * Math.sin(a * 6 + v * 3) * (1 - full * 0.6); p.setXYZ(j * 31 + i, (w + fl) * Math.cos(a) + 0.05 * Math.sin(t * 9 + v * 4) * v * (1 - full), -v * 1.15, (w * lerp(0.34, 0.95, full) + fl) * Math.sin(a)); }
    p.needsUpdate = true; g.computeVertexNormals();
  });
  return <group position={at} rotation={rot} scale={s}><mesh geometry={g} castShadow receiveShadow frustumCulled={false}><meshStandardMaterial color="#a8743f" roughness={0.95} side={THREE.DoubleSide} /></mesh><mesh geometry={BOX} material={sackM} position={[0.12, -0.62, lerp(0.17, 0.6, full)]} rotation={[0, 0, 0.12]} scale={[0.2, 0.2, 0.02]}><meshStandardMaterial color="#d5202e" roughness={0.9} /></mesh></group>;
};
const peelM = new THREE.MeshPhysicalMaterial({ color: "#ff7a14", roughness: 0.95, sheen: 1, sheenColor: new THREE.Color("#ffc58a"), sheenRoughness: 0.5 }), leafM = std("#3f9b3f", 0.6), eyeM = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.15, clearcoat: 1 }), pupM = std("#2a1608", 0.15);
/** a fluffy slipper that looks like Pip. Faces +z, sole at y=0 */
export const Slipper: React.FC<{ at: V3; rot?: V3; s?: number; look?: number }> = ({ at, rot = [0, 0, 0], s = 1, look = 0 }) => (
  <group position={at} rotation={rot} scale={s}>
    <mesh geometry={BALL} material={peelM} position={[0, 0.1, 0]} scale={[0.135, 0.12, 0.17]} castShadow />
    {Array.from({ length: 26 }).map((_, i) => { const a = i * 2.4, y = 1 - (i + 0.5) / 26 * 1.3, q = Math.sqrt(Math.max(0, 1 - y * y)); return <mesh key={i} geometry={BALL} material={peelM} position={[0.125 * q * Math.sin(a), 0.1 + 0.11 * y, 0.155 * q * Math.cos(a)]} scale={0.036} />; })}
    <mesh geometry={BALL} material={FUR} position={[0, 0.02, -0.01]} scale={[0.15, 0.035, 0.185]} castShadow />
    {[-1, 1].map((e) => <group key={e} position={[e * 0.05, 0.15, 0.145]}><mesh geometry={BALL} material={eyeM} scale={[0.042, 0.05, 0.026]} /><mesh geometry={BALL} material={pupM} position={[0.008 * look, 0, 0.021]} scale={[0.02, 0.025, 0.012]} /></group>)}
    <mesh material={pupM} position={[0, 0.088, 0.168]} rotation={[-0.35, 0, Math.PI]}><torusGeometry args={[0.022, 0.005, 6, 16, Math.PI]} /></mesh>
    <mesh geometry={CYL} material={BARK} position={[0, 0.235, 0]} scale={[0.012, 0.035, 0.012]} /><mesh geometry={BALL} material={leafM} position={[0.045, 0.25, 0]} rotation={[0, 0, 0.35]} scale={[0.05, 0.008, 0.024]} />
  </group>
);
/** something small and embarrassing that lived in the stocking */
export const Moth: React.FC<{ t: number; at: V3; s?: number }> = ({ t, at, s = 1 }) => <group position={at} scale={s} rotation={[0.4, 0.5 * Math.sin(t * 3), 0]}><mesh geometry={BALL} material={std("#8c7b6b", 1)} scale={[0.016, 0.016, 0.045]} />{[-1, 1].map((e) => <group key={e} rotation={[0, 0, e * (0.3 + 0.8 * Math.sin(t * 46))]}><mesh geometry={BALL} material={std("#d9c9ae", 1)} position={[e * 0.055, 0, -0.005]} scale={[0.055, 0.004, 0.042]} /></group>)}</group>;

/* ---------------- snow in the air ---------------- */
const flakeM = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9, depthWrite: false });
export const Snow: React.FC<{ t: number; at: V3; box: V3; n?: number; s?: number; v?: number; wind?: number }> = ({ t, at, box, n = 260, s = 0.016, v = 0.5, wind = 0.12 }) => {
  const r = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => { const m = new THREE.Matrix4(), md = (x: number) => ((x % 1) + 1) % 1 - 0.5; for (let i = 0; i < n; i++) { const z = s * (0.5 + hash(i * 7)); m.makeScale(z, z, z).setPosition(at[0] + box[0] * md(hash(i) + (t * wind) / box[0]) + 0.06 * Math.sin(t * 1.4 + i), at[1] + box[1] * md(hash(i * 3) - (t * v * (0.7 + 0.6 * hash(i * 5))) / box[1]), at[2] + box[2] * md(hash(i * 11))); r.current!.setMatrixAt(i, m); } r.current!.instanceMatrix.needsUpdate = true; });
  return <instancedMesh ref={r} args={[BALL, flakeM, n]} frustumCulled={false} />;
};

/* ---------------- the living room ---------------- */
const brick = [std("#a94b38", 0.9), std("#bd5f47", 0.9), std("#94402f", 0.9)], floorM = std("#a86b3c", 0.5), plank = std("#7d4a26", 0.8), rugM = std("#b8323c", 0.95), rug2 = std("#f7e6cf", 0.95), frame = std("#fff3e0", 0.6), stone = std("#6f625c", 1), soot = std("#1a1110", 1);
const wallTex = () => canvasTex(512, 512, (x) => { x.fillStyle = "#2f6b63"; x.fillRect(0, 0, 512, 512); x.fillStyle = "#377a70"; for (let i = 0; i < 4; i++) x.fillRect(i * 128, 0, 64, 512); x.fillStyle = "rgba(255,226,160,.5)"; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(i * 128 + 96, j * 128 + (i % 2 ? 32 : 96), 7, 0, 7); x.fill(); } });
export const FP: V3 = [-0.55, 0, -1.4]; // fireplace
export const WIN: V3 = [0.72, 1.86, -1.7];
export type RoomMood = { day: number; fire: number; warm: number };
export const Living: React.FC<{ t: number; m: RoomMood; outside?: React.ReactNode; clock?: number; sock?: boolean; sockSwing?: number; children?: React.ReactNode }> = ({ t, m, outside, sock = true, sockSwing = 0, children }) => {
  const wall = useMemo(() => { const q = wallTex(); const w = new THREE.MeshStandardMaterial({ map: q, roughness: 0.95 }); q.wrapS = q.wrapT = THREE.RepeatWrapping; return w; }, []);
  const d = m.day, [wx, wy] = WIN, ww = 0.5, wh = 0.56;
  const seg = (x0: number, x1: number, y0: number, y1: number, k: number) => { const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < 4; i++) uv.setXY(i, lerp(x0, x1, uv.getX(i)) / 1.3, lerp(y0, y1, uv.getY(i)) / 1.3); return <mesh key={k} geometry={g} material={wall} position={[(x0 + x1) / 2, (y0 + y1) / 2, -1.7]} receiveShadow />; };
  const walls = useMemo(() => [seg(-5, wx - ww, 0, 4.5, 0), seg(wx + ww, 5, 0, 4.5, 1), seg(wx - ww, wx + ww, 0, wy - wh, 2), seg(wx - ww, wx + ww, wy + wh, 4.5, 3)], [wall]); // eslint-disable-line
  return (
    <>
      <color attach="background" args={[d > 0.5 ? "#a9d8ff" : "#0d1a3d"]} />
      <RoomLight k={lerp(0.12, 0.34, d) + 0.06 * m.warm} />
      <hemisphereLight args={[d > 0.5 ? "#fff3dd" : "#6d86d8", d > 0.5 ? "#a8744a" : "#4a2c2a", lerp(0.42, 0.85, d) + 0.25 * m.warm]} />
      <Sun target={[0, 0.7, -0.2]} dir={d > 0.5 ? [-0.5, 1.1, 1] : [-0.55, 0.9, 1.0]} size={3.4} dist={12} color={d > 0.5 ? "#ffeccb" : m.warm > 0.5 ? "#ffc894" : "#8fa8ff"} intensity={lerp(0.75 + 0.75 * m.warm, 2.2, d)} />
      {walls}
      <mesh geometry={BOX} material={frame} position={[0, 0.09, -1.67]} scale={[11, 0.18, 0.05]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={floorM} receiveShadow><planeGeometry args={[14, 12]} /></mesh>
      {Array.from({ length: 15 }).map((_, i) => <mesh key={i} geometry={BOX} material={plank} position={[-4.2 + i * 0.6, 0.002, 0]} scale={[0.014, 0.004, 12]} />)}
      <mesh position={[0, 0.012, 0.35]} rotation={[-Math.PI / 2, 0, 0]} material={rugM} receiveShadow><circleGeometry args={[1.5, 64]} /></mesh><mesh position={[0, 0.016, 0.35]} rotation={[-Math.PI / 2, 0, 0]} material={rug2} receiveShadow><ringGeometry args={[1.2, 1.3, 64]} /></mesh>
      {/* window */}
      <group position={[wx, wy, -1.68]}>{[[-ww, 0, 0.07, wh * 2 + 0.07], [ww, 0, 0.07, wh * 2 + 0.07], [0, wh, ww * 2, 0.07], [0, -wh, ww * 2 + 0.16, 0.09], [0, 0, 0.035, wh * 2], [0, 0.06, ww * 2, 0.035]].map((q, i) => <mesh key={i} geometry={BOX} material={frame} position={[q[0], q[1], 0.02]} scale={[q[2], q[3], 0.09]} castShadow />)}
        {Array.from({ length: 9 }).map((_, i) => <mesh key={`s${i}`} geometry={BALL} material={FUR} position={[-ww + 0.06 + i * 0.112, -wh + 0.06, 0.0]} scale={[0.08, 0.05 + 0.03 * hash(i), 0.05]} />)}</group>
      <mesh position={[wx, 0.7, -3.4]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[14, 3.2]} /><meshStandardMaterial color="#e8f1ff" roughness={1} /></mesh>
      {d < 0.5 && Array.from({ length: 24 }).map((_, i) => <mesh key={`st${i}`} geometry={BALL} position={[wx - 1.6 + 3.2 * hash(i * 3), 1.9 + 1.5 * hash(i * 5), -6]} scale={0.012 + 0.01 * hash(i)}><meshBasicMaterial color="#dfe8ff" toneMapped={false} /></mesh>)}
      <Snow t={t} at={[wx, 1.9, -2.6]} box={[2.6, 2.4, 1.2]} n={130} s={0.02} />
      {outside}
      {/* fireplace */}
      <group position={FP}>
        {Array.from({ length: 9 }).map((_, r) => Array.from({ length: 6 }).map((_, c) => { const x = (c - 2.5) * 0.27 + (r % 2 ? 0.07 : -0.07), y = 0.09 + r * 0.17; if (Math.abs(x) < 0.46 && y < 1.02) return null; return <mesh key={`${r}${c}`} geometry={BOX} material={brick[Math.floor(hash(r * 7 + c) * 3)]} position={[x, y, 0]} scale={[0.255, 0.155, 0.42]} castShadow receiveShadow />; }))}
        {[-1, 1].map((s) => <mesh key={s} geometry={BOX} material={stone} position={[s * 0.64, 0.75, -0.03]} scale={[0.36, 1.5, 0.36]} />)}<mesh geometry={BOX} material={stone} position={[0, 1.28, -0.03]} scale={[1.6, 0.46, 0.36]} />
        <mesh geometry={BOX} material={soot} position={[0, 0.55, -0.24]} scale={[1.0, 1.15, 0.05]} />
        <mesh geometry={BOX} material={BARK} position={[0, 1.6, 0.05]} scale={[1.86, 0.1, 0.56]} castShadow />
        {Array.from({ length: 12 }).map((_, i) => <mesh key={`g${i}`} geometry={BALL} material={[leafM, std("#2f7d4b", 0.9)][i % 2]} position={[-0.86 + i * 0.156, 1.67 + 0.02 * Math.sin(i * 2), 0.2]} scale={[0.11, 0.05, 0.09]} castShadow />)}
        {[-0.62, -0.2, 0.32, 0.72].map((x, i) => <mesh key={`b${i}`} geometry={BALL} material={(m.day > 0.5 ? BULBOFF : BULB)[i]} position={[x, 1.7, 0.29]} scale={0.032} />)}
        {[-0.13, 0.13].map((x) => <mesh key={x} geometry={CYL} material={BARK} position={[x, 0.09, 0.08]} rotation={[0.2, 0.3 * x, Math.PI / 2 + x]} scale={[0.05, 0.42, 0.05]} castShadow />)}
        {m.fire > 0.05 && <><Puffs t={t} max={40} list={flame(t, [0, 0.12, 0.08], 0.24 * m.fire, 0.62 * m.fire, 20, 3)} /><Glow at={[0, 0.45, 0.35]} s={2.4} color="#ff9a3c" k={(0.38 + 0.05 * Math.sin(t * 13)) * m.fire} /></>}
        <pointLight position={[0, 0.5, 0.6]} color="#ff8a3a" intensity={(m.fire > 0.05 ? 7 * m.fire : 0.12) + 0.35 * Math.sin(t * 13) * m.fire} distance={4.6} />
        {sock && <Stocking at={[0.36, 1.57, 0.36]} rot={[0, 0, sockSwing]} s={0.15} />}
      </group>
      {children}
    </>
  );
};
/* sofa: faces +z, seat top at SEAT */
export const SEAT = 0.5;
const cloth = new THREE.MeshPhysicalMaterial({ color: "#2f6fb8", roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color("#a7cdf5") }), clothD = new THREE.MeshPhysicalMaterial({ color: "#275f9f", roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color("#a7cdf5") });
const SF = { seat: rbox(0.8, 0.24, 0.8, 0.09), back: rbox(0.82, 0.72, 0.26, 0.11), arm: rbox(0.26, 0.74, 0.92, 0.11), base: rbox(1.9, 0.26, 0.84, 0.05) };
export const Sofa: React.FC<{ at: V3; spin?: number; dip?: number }> = ({ at, spin = 0, dip = 0 }) => (
  <group position={at} rotation={[0, spin, 0]}>
    <mesh geometry={SF.base} material={clothD} position={[0, 0.23, 0]} castShadow receiveShadow />
    {[-1, 1].map((s) => <group key={s}><mesh geometry={SF.seat} material={cloth} position={[s * 0.41, SEAT - 0.12 - (s < 0 ? dip : dip * 0.35), 0.02]} castShadow receiveShadow /><mesh geometry={SF.back} material={cloth} position={[s * 0.41, SEAT + 0.32, -0.34]} rotation={[-0.14, 0, 0]} castShadow receiveShadow /><mesh geometry={SF.arm} material={clothD} position={[s * 0.98, 0.41, 0]} castShadow receiveShadow />{[-1, 1].map((q) => <mesh key={q} geometry={CYL} material={BARK} position={[s * 0.92, 0.05, q * 0.34]} scale={[0.04, 0.1, 0.04]} />)}</group>)}
  </group>
);
/** the shared blanket: over two bellies, across the laps, down the front */
export const Blanket: React.FC<{ t: number; bodies: { c: V3; r: number }[]; top: number; z1: number; k?: number }> = ({ t, bodies, top, z1 }) => {
  const g = useMemo(() => new THREE.PlaneGeometry(1, 1, 60, 48), []);
  const tex = useMemo(() => { const q = canvasTex(512, 512, (x) => { const c = ["#ffcf4a", "#f7f0e0", "#e4533f", "#f7f0e0", "#3f9b6b", "#f7f0e0"]; for (let i = 0; i < 6; i++) { x.fillStyle = c[i]; x.fillRect(0, i * 85.4, 512, 86); } x.strokeStyle = "rgba(80,40,30,.25)"; x.lineWidth = 3; for (let i = 0; i < 40; i++) { x.beginPath(); x.moveTo(i * 13, 0); x.lineTo(i * 13, 512); x.stroke(); } }); return q; }, []);
  useLayoutEffect(() => {
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j <= 48; j++) for (let i = 0; i <= 60; i++) {
      const x = -0.93 + (1.86 * i) / 60, v = j / 48;
      const breathe = 0.012 * Math.sin(t * 2.1);
      const a = clamp01(v / 0.45), b = clamp01((v - 0.45) / 0.3), c = clamp01((v - 0.75) / 0.25);
      const y = lerp(top + 0.03 * Math.sin(x * 5), SEAT + 0.16, smooth(a) * 0.6 + a * 0.4);
      let z = -0.05;
      for (const o of bodies) { const q = (o.r + 0.045 + breathe) ** 2 - (x - o.c[0]) ** 2 - (y - o.c[1]) ** 2; const s = q > 0 ? o.c[2] + Math.sqrt(q) : -0.1; z = Math.max(z, s) ; }
      z = Math.max(z, lerp(0.05, 0.4, a));
      const zl = lerp(z, z1, smooth(b));
      p.setXYZ(j * 61 + i, x, y + 0.05 * b * Math.cos(x * 8) * (1 - c) - 0.36 * c, zl + 0.03 * Math.sin(x * 14 + 1) * (0.3 + c) + 0.04 * c);
    }
    p.needsUpdate = true; g.computeVertexNormals();
  });
  return <mesh geometry={g} castShadow receiveShadow frustumCulled={false}><meshStandardMaterial map={tex} roughness={1} side={THREE.DoubleSide} /></mesh>;
};

/* ---------------- outside: the house, the town, the moon ---------------- */
const snowM = new THREE.MeshStandardMaterial({ color: "#dfe9ff", roughness: 0.95 }), hw = std("#c9564a", 0.8), roofM = std("#5b3346", 0.85), nightWin = glowM("#ffc861", 1.7), offWin = std("#1d2747", 0.4);
const GROUND = (() => { const g = new THREE.PlaneGeometry(80, 80, 160, 160), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), d = Math.hypot(x, y * 0.7); p.setZ(i, 0.04 * Math.sin(x * 1.7) * Math.sin(y * 1.3) + smooth(d / 20 - 0.3) * (1.1 * Math.sin(x * 0.25 + 1) * Math.sin(y * 0.22) + 0.6)); } g.computeVertexNormals(); return g; })();
export const MOON: V3 = [2.4, 7.6, -22];
export const Night: React.FC<{ t: number; town?: number; moon?: V3; moonR?: number; snow?: V3; children?: React.ReactNode }> = ({ t, town = 1, moon = MOON, moonR = 2.5, snow = [0, 2.4, 1], children }) => (
  <>
    <color attach="background" args={["#0a1238"]} />
    <RoomLight k={0.16} />
    <hemisphereLight args={["#7f97ea", "#3a4684", 0.75]} />
    <Sun target={[0, 1.4, 0]} dir={[-0.5, 0.9, 1]} size={5} dist={16} color="#a9bcff" intensity={1.25} />
    <mesh position={[0, 6, -40]}><planeGeometry args={[120, 60]} /><meshBasicMaterial map={useMemo(() => canvasTex(16, 512, (x) => { const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "#0a1238"); g.addColorStop(0.5, "#1d2f78"); g.addColorStop(0.72, "#5a57b0"); g.addColorStop(1, "#8a6fc0"); x.fillStyle = g; x.fillRect(0, 0, 16, 512); }), [])} toneMapped={false} fog={false} /></mesh>
    {Array.from({ length: 90 }).map((_, i) => <mesh key={i} geometry={BALL} position={[-18 + 36 * hash(i * 3), 3 + 20 * hash(i * 7), -38]} scale={(0.03 + 0.05 * hash(i * 5)) * (0.8 + 0.3 * Math.sin(t * 2 + i))}><meshBasicMaterial color="#eaf0ff" toneMapped={false} /></mesh>)}
    <mesh position={moon}><circleGeometry args={[moonR, 64]} /><meshBasicMaterial color={[1.25, 1.16, 0.94] as never} toneMapped={false} /></mesh><Glow at={[moon[0], moon[1], moon[2] + 0.2]} s={moonR * 5.5} color="#ffe6b0" k={0.4} />
    <mesh geometry={GROUND} material={snowM} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
    {Array.from({ length: 13 }).map((_, i) => { const x = -10.5 + i * 1.75 + 0.5 * hash(i), z = -9 - 4 * hash(i * 3), h = 1.5 + 1.3 * hash(i * 5); if (Math.abs(x) < 0.2) return null; return <group key={i} position={[x, 0.2, z]}><mesh geometry={BOX} material={[std("#4d5fa8", 0.9), std("#5b4d98", 0.9), std("#3f6a9e", 0.9)][i % 3]} position={[0, h / 2, 0]} scale={[1.35, h, 1.2]} /><mesh material={snowM} position={[0, h + 0.36, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[1.12, 0.8, 4]} /></mesh>{[[-0.32, 0.42], [0.32, 0.42], [-0.32, 1.02], [0.32, 1.02]].map(([a, b], j) => b < h - 0.2 && <mesh key={j} geometry={BOX} material={town > hash(i * 7 + j) ? nightWin : offWin} position={[a, b, 0.61]} scale={[0.26, 0.34, 0.03]} />)}</group>; })}
    <Snow t={t} at={snow} box={[8, 6, 6]} n={420} s={0.02} v={0.7} wind={0.25} />
    {children}
  </>
);
export const RIDGE = 2.62;
/** Pip's house, front on. lit 0..1 = the far too many lights */
export const House: React.FC<{ t: number; lit?: number; bulbs?: boolean }> = ({ t, lit = 0, bulbs }) => {
  const pts = useMemo(() => { const L: V3[] = []; for (let r = 0; r < 7; r++) for (let i = 0; i < 26; i++) L.push([-1.72 + i * 0.1376, lerp(1.62, RIDGE - 0.02, r / 6), lerp(1.12, 0.03, r / 6) + 0.05]); for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) if (Math.abs(-1.45 + i * 0.116) > 0.34 || j > 2) L.push([-1.45 + i * 0.116, 0.25 + j * 0.4, 0.86]); return L; }, []);
  return (
    <group>
      <mesh geometry={BOX} material={hw} position={[0, 0.85, 0]} scale={[3, 1.7, 1.66]} castShadow receiveShadow />
      {[-1, 1].map((s) => <group key={s}><mesh geometry={BOX} material={roofM} position={[0, (1.52 + RIDGE) / 2, s * 0.58]} rotation={[s * 0.745, 0, 0]} scale={[3.5, 0.09, 1.62]} castShadow receiveShadow /></group>)}
      <mesh geometry={BOX} material={snowM} position={[0, (1.62 + RIDGE) / 2 + 0.02, 0.56]} rotation={[0.745, 0, 0]} scale={[3.42, 0.07, 1.5]} castShadow receiveShadow />
      <mesh geometry={CYL} material={snowM} position={[0, RIDGE, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.1, 3.46, 0.1]} />
      <group position={[1.15, RIDGE + 0.2, -0.1]}><mesh geometry={BOX} material={brick[0]} scale={[0.46, 0.95, 0.42]} castShadow receiveShadow /><mesh geometry={BOX} material={snowM} position={[0, 0.51, 0]} scale={[0.56, 0.12, 0.52]} castShadow /></group>
      <mesh geometry={BOX} material={std("#2f7d5b", 0.6)} position={[0, 0.62, 0.84]} scale={[0.56, 1.2, 0.05]} /><mesh geometry={BALL} material={GOLD} position={[0.2, 0.6, 0.88]} scale={0.035} /><mesh material={leafM} position={[0, 0.88, 0.88]}><torusGeometry args={[0.13, 0.045, 10, 26]} /></mesh>
      {[-0.95, 0.95].map((x) => <group key={x} position={[x, 0.85, 0.84]}><mesh geometry={BOX} material={frame} scale={[0.66, 0.66, 0.04]} /><mesh geometry={BOX} material={nightWin} position={[0, 0, 0.02]} scale={[0.54, 0.54, 0.03]} /><mesh geometry={BOX} material={frame} position={[0, 0, 0.045]} scale={[0.04, 0.56, 0.02]} /><mesh geometry={BOX} material={frame} position={[0, 0, 0.045]} scale={[0.56, 0.04, 0.02]} /></group>)}
      {bulbs && pts.map((p, i) => <mesh key={i} geometry={BALL} material={(lit > 0.5 ? BULB : BULBOFF)[(i * 7 + Math.floor(t * 4 + i * 0.4)) % 5]} position={p} scale={0.034} />)}
      {lit > 0 && <><pointLight position={[0, 2.2, 2.0]} color="#ffd6a0" intensity={6 * lit} distance={8} /><Glow at={[0, 1.7, 1.6]} s={7} color="#ffb980" k={0.12 * lit} /></>}
    </group>
  );
};
let sgT: THREE.Texture | null = null;
export const Sign: React.FC<{ at: V3; rot?: V3; s?: number }> = ({ at, rot = [0, 0, 0], s = 1 }) => {
  sgT ??= canvasTex(1024, 620, (x) => { x.fillStyle = "#fff6e2"; x.fillRect(0, 0, 1024, 620); x.strokeStyle = "#d5202e"; x.lineWidth = 34; x.strokeRect(24, 24, 976, 572); x.fillStyle = "#d5202e"; x.font = "800 190px Inter, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("SANTA", 512, 160); x.fillStyle = "#23315f"; x.font = "800 128px Inter, sans-serif"; x.fillText("STOP HERE", 512, 330); x.beginPath(); x.moveTo(430, 420); x.lineTo(594, 420); x.lineTo(594, 480); x.lineTo(660, 480); x.lineTo(512, 575); x.lineTo(364, 480); x.lineTo(430, 480); x.closePath(); x.fillStyle = "#d5202e"; x.fill(); });
  return <group position={at} rotation={rot} scale={s}>{[-0.5, 0.5].map((x) => <mesh key={x} geometry={BOX} material={BARK} position={[x, 0.25, -0.05]} scale={[0.07, 0.75, 0.05]} castShadow />)}<mesh geometry={BOX} material={WHITE} position={[0, 0.9, -0.03]} scale={[1.56, 0.95, 0.05]} castShadow /><mesh position={[0, 0.9, 0.001]}><planeGeometry args={[1.56, 0.945]} /><meshStandardMaterial map={sgT} roughness={0.8} /></mesh></group>;
};

/* ---------------- the sleigh: flies toward -x..+x along its own +z ---------------- */
const deerM = std("#8a5a34", 0.85), nose = glowM("#ff2b2b", 3);
const Deer: React.FC<{ t: number; at: V3; i: number }> = ({ t, at, i }) => <group position={[at[0], at[1] + 0.05 * Math.sin(t * 9 + i * 2), at[2]]} rotation={[0.12 * Math.sin(t * 9 + i * 2), 0, 0]}><mesh geometry={BALL} material={deerM} scale={[0.17, 0.19, 0.34]} castShadow /><mesh geometry={BALL} material={deerM} position={[0, 0.27, 0.33]} scale={[0.12, 0.13, 0.17]} castShadow /><mesh geometry={BALL} material={i === 0 ? nose : DARK} position={[0, 0.27, 0.5]} scale={i === 0 ? 0.055 : 0.035} />{i === 0 && <Glow at={[0, 0.27, 0.55]} s={0.7} color="#ff4a3a" k={0.7} />}{[-1, 1].map((s) => <group key={s}>{[0, 1].map((q) => <mesh key={q} geometry={CYL} material={deerM} position={[s * 0.09, -0.24, (q ? 0.2 : -0.2) + 0.1 * Math.sin(t * 9 + q * 3 + i * 2)]} rotation={[(q ? -1 : 1) * 0.6 * Math.sin(t * 9 + i * 2), 0, 0]} scale={[0.03, 0.3, 0.03]} />)}<mesh geometry={CYL} material={BARK} position={[s * 0.1, 0.46, 0.27]} rotation={[0, 0, -s * 0.5]} scale={[0.018, 0.22, 0.018]} /><mesh geometry={CYL} material={BARK} position={[s * 0.18, 0.5, 0.27]} rotation={[0, 0, -s * 1.3]} scale={[0.015, 0.12, 0.015]} /></group>)}<mesh material={RED} position={[0, 0.06, 0.16]} rotation={[0.3, 0, 0]}><torusGeometry args={[0.185, 0.025, 8, 24]} /></mesh></group>;
export const Sleigh: React.FC<{ t: number; at: V3; rot?: V3; s?: number }> = ({ t, at, rot = [0, 0, 0], s = 1 }) => (
  <group position={at} rotation={rot} scale={s}>
    <mesh geometry={rbox(0.86, 0.5, 1.15, 0.16)} material={RED} position={[0, 0.0, 0]} castShadow /><mesh geometry={rbox(0.92, 0.12, 1.22, 0.05)} material={GOLD} position={[0, 0.24, 0]} /><mesh geometry={rbox(0.86, 0.6, 0.18, 0.08)} material={RED} position={[0, 0.45, -0.52]} rotation={[-0.2, 0, 0]} castShadow />
    {[-1, 1].map((e) => <group key={e}><mesh geometry={CYL} material={GOLD} position={[e * 0.38, -0.42, 0.05]} rotation={[Math.PI / 2, 0, 0]} scale={[0.03, 1.5, 0.03]} /><mesh material={GOLD} position={[e * 0.38, -0.2, 0.8]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.22, 0.03, 8, 24, 4]} /></mesh></group>)}
    <mesh geometry={BALL} material={sackM} position={[0, 0.5, -0.3]} scale={[0.42, 0.42, 0.34]} castShadow />
    <Santa t={t} b={{ c: [0, 0.55, 0.14], k: 0.85 }} pose={{ mouth: 0.4, wave: 0 }} />
    {[[-0.24, 0.15, 1.6], [0.24, 0.15, 1.6], [-0.24, 0.25, 2.45], [0.24, 0.25, 2.45], [0, 0.35, 3.3]].map((p, i) => <Deer key={i} t={t} at={p as V3} i={i === 4 ? 0 : i + 1} />)}
    {Array.from({ length: 34 }).map((_, i) => { const u = (hash(i * 3) + t * 0.9) % 1; return <mesh key={i} geometry={BALL} position={[(hash(i * 5) - 0.5) * (0.6 + 1.2 * u), -0.3 + (hash(i * 7) - 0.5) * 0.8 - 0.5 * u, -0.9 - 5 * u]} scale={0.045 * (1 - u) + 0.008}><meshBasicMaterial color={[2.6, 1.9, 0.7] as never} toneMapped={false} /></mesh>; })}
  </group>
);
export const Pile: React.FC<{ t: number }> = ({ t }) => <>{Array.from({ length: 34 }).map((_, i) => { const r = Math.floor(i / 9), x = -0.95 + (i % 9) * 0.24 + 0.1 * hash(i) + r * 0.06; return <Gift key={i} at={[x, 0.72 + r * 0.24 + 0.008 * Math.sin(t * 6 + i), -2.6 - 0.35 * hash(i * 3) + r * 0.05]} s={[0.24 + 0.08 * hash(i * 5), 0.23, 0.24]} c={["#ff5f7a", "#ffd23f", "#4fc3ff", "#7be06a", "#b57bff", "#ff8a2b"][i % 6]} r={["#ffffff", "#d5202e", "#ffe14f"][i % 3]} rot={[0, hash(i * 7) - 0.5, 0]} />; })}</>;
