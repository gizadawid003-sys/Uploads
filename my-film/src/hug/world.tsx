/* The Last Hug: a snowman that can melt, the freezer he keeps pointing at, a snowy garden and a warm kitchen. Metres. */
import { useMemo } from "react";
import * as THREE from "three";
import { Sun } from "../core/rig";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { Glow, Puffs, RoomLight, flame } from "../kit/fx";
import { BALL, BOX, CYL, rbox, std } from "../kit/room";

const lumpy = (amp: number, seed: number) => {
  const g = new THREE.IcosahedronGeometry(1, 14);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 5 + seed) * Math.sin(v.y * 6 + seed * 2) * Math.sin(v.z * 5.5 + seed * 3) + 0.5 * Math.sin(v.x * 13 + seed) * Math.sin(v.y * 11) * Math.sin(v.z * 12 + seed);
    v.multiplyScalar(1 + amp * n);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  // the icosahedron is unindexed: point normals outwards so it shades smooth
  const no = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); no.setXYZ(i, v.x, v.y, v.z); }
  return g;
};
const LUMP = [lumpy(0.05, 1), lumpy(0.05, 2.3), lumpy(0.035, 4.1)];
const snowBump = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!;
  x.fillStyle = "#888"; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) { const g = Math.floor(90 + 130 * hash(i * 1.7)); x.fillStyle = `rgba(${g},${g},${g},0.5)`; x.beginPath(); x.arc(hash(i) * 256, hash(i * 3.3) * 256, 0.8 + 2.4 * hash(i * 5), 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t;
})();
const K = {
  coal: new THREE.MeshPhysicalMaterial({ color: "#14131a", roughness: 0.18, clearcoat: 1 }), spec: new THREE.MeshBasicMaterial({ color: "#fff", toneMapped: false }), peb: std("#25222b", 0.6),
  carrot: std("#ff7a1c", 0.55), twig: std("#6a4327", 0.9), hat: std("#17a398", 0.9), rib: std("#0f7d75", 0.95), pom: std("#fff4e0", 1), scarf: std("#e5383b", 0.9), scarf2: std("#ffe9d2", 0.95),
  blush: new THREE.MeshStandardMaterial({ color: "#ff8fa3", transparent: true, opacity: 0.55, depthWrite: false }),
};
const Rod: React.FC<{ a: V3; b: V3; r: number; m?: THREE.Material }> = ({ a, b, r, m = K.twig }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  return <mesh geometry={CYL} material={m} castShadow position={A.clone().add(B).multiplyScalar(0.5)} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())} scale={[r, d.length(), r]} />;
};
/** a twig arm; +x is outwards. `finger` 1 = one long finger out, the rest tucked */
const Twig: React.FC<{ l: number; r: number; finger?: number }> = ({ l, r, finger = 0 }) => (
  <group>
    <Rod a={[0, 0, 0]} b={[l * 0.55, 0.03 * l, 0]} r={r} /><Rod a={[l * 0.55, 0.03 * l, 0]} b={[l, 0, 0]} r={r * 0.86} />
    <Rod a={[l, 0, 0]} b={[l * (1.22 + 0.3 * finger), 0.02 * l, 0]} r={r * 0.62} />
    <Rod a={[l, 0, 0]} b={[l * (1.16 - 0.12 * finger), l * 0.2, 0]} r={r * 0.58} /><Rod a={[l, 0, 0]} b={[l * (1.14 - 0.12 * finger), -l * 0.17, 0]} r={r * 0.58} />
  </group>
);
export type SnowPose = { s: number; armL?: [number, number]; armR?: [number, number]; finger?: number; look?: [number, number]; worry?: number; smile?: number; blink?: number; open?: number; scarf?: number; squash?: number; tilt?: number; wet?: number };
/** sizes of the three balls when `s` of him is left: the head shrinks slowest, so he gets cuter as he goes */
export const parts = (s: number) => ({ b: 0.42 * s, m: 0.32 * s ** 0.96, h: 0.27 * s ** 0.74 });
export const faceY = (s: number) => { const p = parts(s); return p.b * 1.62 + p.m * 1.36 + p.h * 0.62; };
/** arms are [up, back] angles in radians: how far the twig points up, and how far it swings away from the camera */
export const Snowman: React.FC<{ t: number; at: V3; spin?: number; p: SnowPose; k?: number }> = ({ t, at, spin = 0, p, k = 1 }) => {
  const { s, armL = [0.3, 0], armR = [0.3, 0], finger = 1, look = [0, 0], worry = 0, smile = 1, blink = 0, open = 0, scarf = 0, squash = 1, tilt = 0, wet = 0.3 } = p;
  const m = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#eef5ff", roughness: 0.9, bumpMap: snowBump, bumpScale: 1.4, sheen: 0.5, sheenColor: new THREE.Color("#cfe4ff") }), []);
  m.roughness = lerp(0.92, 0.32, wet); m.clearcoat = wet * 0.6; m.clearcoatRoughness = 0.25;
  const q = parts(s);
  const yb = q.b * 0.84, ym = q.b * 1.62 + q.m * 0.6, yh = q.b * 1.62 + q.m * 1.36 + q.h * 0.62;
  const f = q.h / 0.27, eye = 0.27 * s ** 0.62;
  const al = 0.46 * s ** 0.62, ar = 0.017 * s ** 0.45;
  return (
    <group position={at} rotation={[0, spin, tilt]} scale={[k / Math.sqrt(squash), k * squash, k / Math.sqrt(squash)]}>
      <mesh geometry={LUMP[0]} material={m} position={[0, yb, 0]} scale={[q.b * (1 + 0.16 * wet), q.b * (1 - 0.06 * wet), q.b * (1 + 0.16 * wet)]} castShadow receiveShadow />
      <mesh geometry={LUMP[1]} material={m} position={[0, ym, 0]} scale={q.m} castShadow receiveShadow />
      <group position={[0, yh, 0]}>
        <mesh geometry={LUMP[2]} material={m} scale={[q.h, q.h * 0.95, q.h]} castShadow receiveShadow />
        {[-1, 1].map((i) => (
          <group key={i} position={[i * q.h * 0.36, q.h * 0.2, q.h * 0.86]} rotation={[-0.12, i * 0.36, 0]}>
            <mesh geometry={BALL} material={K.coal} scale={[eye * 0.17, eye * 0.21 * Math.max(0.08, 1 - blink), eye * 0.1]} />
            {blink < 0.5 && <><mesh geometry={BALL} material={K.spec} position={[eye * (0.045 + 0.05 * look[0]), eye * (0.075 + 0.05 * look[1]), eye * 0.09]} scale={eye * 0.048} /><mesh geometry={BALL} material={K.spec} position={[eye * (-0.04 + 0.05 * look[0]), eye * (-0.06 + 0.05 * look[1]), eye * 0.095]} scale={eye * 0.022} /></>}
            <group position={[0, eye * (0.33 + 0.05 * worry), eye * 0.02]} rotation={[0, 0, -i * 0.55 * worry]}><mesh geometry={CYL} material={K.twig} rotation={[0, 0, Math.PI / 2]} scale={[eye * 0.032, eye * 0.3, eye * 0.032]} /></group>
            <mesh geometry={BALL} material={K.blush} position={[i * eye * 0.12, -eye * 0.29, -eye * 0.02]} scale={[eye * 0.13, eye * 0.075, eye * 0.03]} />
          </group>
        ))}
        <mesh material={K.carrot} position={[0, -q.h * 0.06, q.h * 0.95 + eye * 0.26]} rotation={[Math.PI / 2 + 0.08, 0, 0]} castShadow><coneGeometry args={[eye * 0.13, eye * 0.62, 18]} /></mesh>
        {open > 0.05 ? <mesh geometry={BALL} material={K.coal} position={[0, -q.h * 0.46, q.h * 0.85]} scale={[eye * 0.13, eye * 0.17 * open, eye * 0.04]} /> : [-2, -1, 0, 1, 2].map((i) => { const x = i * q.h * 0.15, y = -q.h * 0.44 - smile * q.h * 0.05 * (2.4 - i * i); return <mesh key={i} geometry={BALL} material={K.peb} position={[x, y, Math.sqrt(Math.max(0.01, q.h * q.h * 0.99 - x * x - y * y * 1.1))]} scale={eye * 0.05} />; })}
        {/* bobble hat */}
        <group position={[0, q.h * 0.62, -q.h * 0.04]} rotation={[-0.12, 0, 0.1]} scale={f}>
          <mesh material={K.hat} castShadow position={[0, -0.01, 0]} scale={[1, 1.12, 1]}><sphereGeometry args={[0.235, 32, 16, 0, 6.2832, 0, Math.PI / 2]} /></mesh>
          <mesh material={K.rib} castShadow rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.222, 0.044, 12, 40]} /></mesh>
          {[0.09, 0.17].map((y, i) => <mesh key={y} material={K.pom} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.213 - i * 0.052, 0.013, 8, 40]} /></mesh>)}
          <mesh geometry={LUMP[0]} material={K.pom} position={[0, 0.29, 0]} scale={0.075} castShadow />
        </group>
      </group>
      {[-0.35, 0.25].map((y, i) => <mesh key={i} geometry={BALL} material={K.peb} position={[0, ym + y * q.m, q.m * Math.sqrt(1 - y * y) * 1.0]} scale={0.03 * s ** 0.6} />)}
      <group position={[-q.m * 0.82, ym + q.m * 0.22, 0]} rotation={[0, armL[1], -armL[0]]}><group scale={[-1, 1, 1]}><Twig l={al} r={ar} finger={finger} /></group></group>
      <group position={[q.m * 0.82, ym + q.m * 0.22, 0]} rotation={[0, armR[1], armR[0]]}><Twig l={al} r={ar} /></group>
      {scarf > 0.02 && (
        <group position={[0, ym + q.m * 0.78, 0]} scale={(q.m / 0.32) * 1.0}>
          {Array.from({ length: Math.ceil(26 * scarf) }).map((_, i) => { const a = (i / 26) * 6.2832 * 1.0 + 0.9; return <mesh key={i} material={i % 4 < 2 ? K.scarf : K.scarf2} position={[0.235 * Math.sin(a), 0.012 * Math.sin(i * 1.7), 0.235 * Math.cos(a)]} rotation={[0, a, Math.PI / 2]} castShadow><capsuleGeometry args={[0.072, 0.05, 6, 12]} /></mesh>; })}
          {scarf > 0.95 && Array.from({ length: 7 }).map((_, i) => <mesh key={`t${i}`} material={i % 2 ? K.scarf2 : K.scarf} position={[0.15 + 0.012 * i + 0.01 * Math.sin(t * 3 + i * 0.5), -0.07 - i * 0.062, 0.27 + 0.02 * Math.sin(i)]} rotation={[0.1, 0, 0.1]} castShadow><boxGeometry args={[0.13, 0.066, 0.045]} /></mesh>)}
        </group>
      )}
    </group>
  );
};
const water = new THREE.MeshPhysicalMaterial({ color: "#8fcdf2", roughness: 0.06, transparent: true, opacity: 0.72, clearcoat: 1, clearcoatRoughness: 0.03 });
export const waterM = water;
const pud = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * 6.2832, r = 1 + 0.11 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5 + 2); if (i) s.lineTo(r * Math.cos(a), r * Math.sin(a)); else s.moveTo(r * Math.cos(a), r * Math.sin(a)); } return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 40 }); })();
export const Puddle: React.FC<{ at: V3; r: number }> = ({ at, r }) => r <= 0.01 ? null : <mesh geometry={pud} material={water} position={at} rotation={[-Math.PI / 2, 0, 0]} scale={[r, r * 0.72, 1]} receiveShadow />;
/** water running off him: `rate` drops a second, falling from his sides to `floor` */
export const Drips: React.FC<{ t: number; at: V3; w: number; h: number; n?: number; floor?: number; rate?: number; size?: number }> = ({ t, at, w, h, n = 10, floor = 0, rate = 1.6, size = 0.02 }) => (
  <>{Array.from({ length: n }).map((_, i) => {
    const u = (t * rate * (0.7 + 0.5 * hash(i)) + hash(i * 3)) % 1, c = Math.floor(t * rate * (0.7 + 0.5 * hash(i)) + hash(i * 3)), a = hash(i * 7 + c) * 6.2832, y0 = at[1] + h * (0.25 + 0.6 * hash(i * 5 + c));
    const y = Math.max(floor, y0 - 0.02 - (y0 - floor) * u * u * 1.15);
    return <mesh key={i} geometry={BALL} material={water} position={[at[0] + w * Math.sin(a), y, at[2] + w * Math.cos(a)]} scale={[size, size * (1.3 + u), size]} />;
  })}</>
);

/* ---------- the freezer ---------- */
const FR = { side: rbox(0.07, 1.9, 0.72, 0.03), cap: rbox(0.86, 0.07, 0.72, 0.03), back: rbox(0.8, 1.86, 0.06, 0.02), top: rbox(0.86, 0.64, 0.09, 0.04), low: rbox(0.86, 1.16, 0.09, 0.04), han: rbox(0.05, 0.3, 0.05, 0.02) };
const enamel = new THREE.MeshPhysicalMaterial({ color: "#59c3e8", roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 });
const inner = std("#dff1ff", 0.5), chrome = std("#e4e9ee", 0.2, 0.9), frost = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1 });
export const FZ = { door: 1.56, floor: 1.29, mid: [0, 1.52, 0.2] as V3 };
const Flake: React.FC<{ s: number }> = ({ s }) => <group scale={s}>{[0, 1, 2].map((i) => <group key={i} rotation={[0, 0, (i * Math.PI) / 3]}><mesh geometry={BOX} material={inner} scale={[0.09, 1, 0.05]} castShadow />{[-1, 1].map((e) => <group key={e} position={[0, e * 0.3, 0]} rotation={[0, 0, e > 0 ? 0 : Math.PI]}>{[-1, 1].map((q) => <mesh key={q} geometry={BOX} material={inner} position={[q * 0.09, 0.09, 0]} rotation={[0, 0, -q * 0.8]} scale={[0.07, 0.26, 0.05]} />)}</group>)}</group>)}</group>;
/** the top door is the freezer. `open` in radians, hinge on the left */
export const Freezer: React.FC<{ at: V3; spin?: number; open?: number; glow?: number; children?: React.ReactNode }> = ({ at, spin = 0, open = 0, glow = 0, children }) => (
  <group position={at} rotation={[0, spin, 0]}>
    {[-1, 1].map((s) => <mesh key={s} geometry={FR.side} material={enamel} position={[s * 0.395, 0.99, 0]} castShadow receiveShadow />)}
    {[0.07, 1.23, 1.93].map((y) => <mesh key={y} geometry={FR.cap} material={enamel} position={[0, y, 0]} castShadow receiveShadow />)}
    <mesh geometry={FR.back} material={inner} position={[0, 0.99, -0.31]} receiveShadow />
    {open > 0.02 && <><mesh geometry={BOX} material={inner} position={[0, 1.275, 0.02]} scale={[0.72, 0.03, 0.62]} receiveShadow />{[-1, 1].map((s) => <mesh key={s} geometry={BOX} material={inner} position={[s * 0.352, 1.58, 0.02]} scale={[0.02, 0.62, 0.62]} />)}<mesh geometry={BOX} material={inner} position={[0, 1.89, 0.02]} scale={[0.72, 0.02, 0.62]} />
      {Array.from({ length: 34 }).map((_, i) => { const e = i % 3, u = hash(i * 3) - 0.5; return <mesh key={i} geometry={BALL} material={frost} position={e === 0 ? [u * 0.68, 1.29, -0.2 - 0.06 * hash(i)] : e === 1 ? [u * 0.68, 1.88, 0.24 - 0.4 * hash(i * 5)] : [(i % 2 ? 1 : -1) * 0.34, 1.3 + 0.55 * hash(i * 7), -0.24 + 0.3 * hash(i)]} scale={[0.05 + 0.05 * hash(i), 0.025 + 0.02 * hash(i * 2), 0.05]} />; })}
      <pointLight position={[0, 1.82, 0.22]} color="#c4ecff" intensity={0.8} distance={1.9} /></>}
    <group position={[-0.43, 1.58, 0.4]} rotation={[0, -open, 0]}>
      <group position={[0.43, 0, 0]}><mesh geometry={FR.top} material={enamel} castShadow receiveShadow /><mesh geometry={FR.han} material={chrome} position={[0.33, -0.08, 0.075]} castShadow /><group position={[-0.06, 0, 0.055]}><Flake s={0.4} /></group></group>
    </group>
    <mesh geometry={FR.low} material={enamel} position={[0, 0.65, 0.4]} castShadow receiveShadow /><mesh geometry={FR.han} material={chrome} position={[0.33, 0.95, 0.475]} castShadow />
    {[[-0.2, 0.86, "#ffd23f"], [0.02, 0.72, "#ff6b6b"], [-0.12, 0.5, "#8be08b"]].map(([x, y, c], i) => <mesh key={i} position={[x as number, y as number, 0.455]} rotation={[0, 0, 0.2 * (i - 1)]}><planeGeometry args={[0.17, 0.13]} /><meshStandardMaterial color={c as string} roughness={0.9} /></mesh>)}
    <Glow at={[-0.03, 1.58, 0.62]} s={2.6} color="#7fdcff" k={glow} />
    {children}
  </group>
);

/* ---------- garden ---------- */
const snowG = (() => { const g = new THREE.PlaneGeometry(60, 60, 150, 150); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const d = Math.hypot(x, y); p.setZ(i, 0.05 * Math.sin(x * 1.3) * Math.sin(y * 1.1 + 1) + smooth(d / 14 - 0.25) * (0.7 * Math.sin(x * 0.35 + 1) * Math.sin(y * 0.3) + 0.5)); } g.computeVertexNormals(); return g; })();
const snowM = new THREE.MeshStandardMaterial({ color: "#e6f0ff", roughness: 0.95, bumpMap: (() => { const t = snowBump.clone(); t.repeat.set(40, 40); return t; })(), bumpScale: 1.2 });
const wood = std("#c0504a", 0.75), woodD = std("#a33f3c", 0.8), white = std("#fff6e8", 0.6), warm = std("#ffd48a", 0.9);
const needles = std("#2f7d5b", 0.9);
const Pine: React.FC<{ at: V3; h: number }> = ({ at, h }) => <group position={at} scale={h}>{[0, 1, 2, 3].map((i) => <group key={i} position={[0, 0.28 + i * 0.19, 0]}><mesh material={needles} castShadow><coneGeometry args={[0.32 - i * 0.065, 0.34, 18]} /></mesh><mesh material={snowM} position={[0, 0.052, 0]}><coneGeometry args={[0.245 - i * 0.052, 0.255, 18]} /></mesh></group>)}<mesh geometry={CYL} material={K.twig} position={[0, 0.06, 0]} scale={[0.045, 0.14, 0.045]} /></group>;
export const DOOR_X = -0.62;
/** the freezer is always there, through the open door */
export const Garden: React.FC<{ t: number; glow?: number; children?: React.ReactNode }> = ({ glow, children }) => (
  <>
    <color attach="background" args={["#8fd0ff"]} />
    <RoomLight k={0.3} />
    <hemisphereLight args={["#cfe6ff", "#b9cdf0", 0.85]} />
    <Sun target={[0, 0.8, -0.4]} dir={[0.75, 0.85, 0.85]} size={4.6} dist={16} color="#ffe6b8" intensity={2.3} />
    <mesh geometry={snowG} material={snowM} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
    {([[2.6, -4.4, 3.4], [3.9, -6.6, 4.6], [1.9, -7.8, 4.0], [5.6, -9, 5], [-5.4, -6.5, 4.4]] as const).map(([x, z, h], i) => <Pine key={i} at={[x, 0, z]} h={h} />)}
    {/* cottage front, door open on the kitchen */}
    <group position={[0, 0, -2.1]}>
      <mesh geometry={BOX} material={wood} position={[DOOR_X - 0.62 - 1.5, 1.6, 0]} scale={[3, 3.2, 0.16]} castShadow receiveShadow /><mesh geometry={BOX} material={wood} position={[DOOR_X + 0.62 + 0.62, 1.6, 0]} scale={[1.24, 3.2, 0.16]} castShadow receiveShadow /><mesh geometry={BOX} material={wood} position={[DOOR_X, 2.75, 0]} scale={[1.3, 0.9, 0.16]} castShadow receiveShadow />
      {Array.from({ length: 13 }).map((_, i) => <mesh key={i} geometry={BOX} material={woodD} position={[(i < 9 ? DOOR_X - 1.86 - 0.62 : DOOR_X + 1.24), 0.24 * (i % 13) + 0.12, 0.082]} scale={[i < 9 ? 3.7 : 1.24, 0.014, 0.01]} />)}
      {Array.from({ length: 13 }).map((_, i) => <mesh key={`r${i}`} geometry={BOX} material={woodD} position={[DOOR_X + 1.24, 0.24 * i + 0.12, 0.082]} scale={[1.24, 0.014, 0.01]} />)}
      {[-1, 1].map((s) => <mesh key={s} geometry={BOX} material={white} position={[DOOR_X + s * 0.63, 1.15, 0.06]} scale={[0.11, 2.36, 0.2]} castShadow />)}<mesh geometry={BOX} material={white} position={[DOOR_X, 2.34, 0.06]} scale={[1.4, 0.12, 0.2]} castShadow />
      <mesh geometry={BOX} material={white} position={[DOOR_X, 0.05, 0.2]} scale={[1.3, 0.1, 0.5]} receiveShadow />
      {/* kitchen through the door */}
      <mesh geometry={BOX} material={warm} position={[DOOR_X, 1.4, -1.75]} scale={[3, 3, 0.1]} /><mesh geometry={BOX} material={std("#b9793f", 0.7)} position={[DOOR_X, 0.03, -0.9]} scale={[3, 0.06, 1.8]} receiveShadow />
      <pointLight position={[DOOR_X + 0.3, 2.1, -0.5]} color="#ffdca0" intensity={6} distance={5} />
      <Freezer at={[DOOR_X - 0.02, 0.06, -1.2]} glow={glow} />
      {/* snow on the roof, dripping */}
      <mesh geometry={BOX} material={snowM} position={[-0.6, 3.36, 0.3]} rotation={[0.35, 0, 0]} scale={[7, 0.34, 1.6]} castShadow />
      {Array.from({ length: 22 }).map((_, i) => { const x = -3.4 + i * 0.27, l = 0.14 + 0.24 * hash(i * 3); return <group key={i} position={[x, 2.93, 0.92]}><mesh material={water} rotation={[Math.PI, 0, 0]} position={[0, -l / 2, 0]}><coneGeometry args={[0.034, l, 10]} /></mesh></group>; })}
    </group>
    {children}
  </>
);

/* ---------- kitchen ---------- */
const brick = [std("#b5543c", 0.9), std("#c4654a", 0.9), std("#a34a36", 0.9)], floorM = std("#c78c50", 0.55), wallM = std("#f6dfa6", 0.95), rugM = std("#3f7fbf", 0.95), rug2 = std("#f7efe0", 0.95);
export const Fire: React.FC<{ t: number; at: V3 }> = ({ t, at }) => (
  <group position={at}>
    {Array.from({ length: 9 }).map((_, r) => Array.from({ length: 5 }).map((_, c) => { const x = (c - 2) * 0.27 + (r % 2 ? 0.07 : -0.07), y = 0.09 + r * 0.17; if (Math.abs(x) < 0.33 && y < 0.92) return null; return <mesh key={`${r}${c}`} geometry={BOX} material={brick[Math.floor(hash(r * 7 + c) * 3)]} position={[x, y, 0]} scale={[0.255, 0.155, 0.42]} castShadow receiveShadow />; }))}
    <mesh geometry={BOX} material={std("#8d8078", 1)} position={[0, 0.75, -0.03]} scale={[1.36, 1.5, 0.36]} /><mesh geometry={BOX} position={[0, 0.46, 0.17]} scale={[0.66, 0.9, 0.05]}><meshStandardMaterial color="#1d1210" roughness={1} /></mesh>
    <mesh geometry={BOX} material={K.twig} position={[0, 1.6, 0.05]} scale={[1.56, 0.1, 0.56]} castShadow />
    {[-0.12, 0.12].map((x) => <mesh key={x} geometry={CYL} material={K.twig} position={[x, 0.1, 0.32]} rotation={[0.2, 0.3 * x, Math.PI / 2 + x]} scale={[0.055, 0.5, 0.055]} castShadow />)}
    <Puffs t={t} max={40} list={flame(t, [0, 0.12, 0.34], 0.26, 0.62, 20, 3)} />
    <Glow at={[0, 0.5, 0.55]} s={2.2} color="#ff9a3c" k={0.42 + 0.05 * Math.sin(t * 13) + 0.04 * Math.sin(t * 21)} />
    <pointLight position={[0, 0.55, 0.85]} color="#ff9440" intensity={5.5 + 0.6 * Math.sin(t * 13) + 0.4 * Math.sin(t * 23)} distance={4.2} castShadow={false} />
  </group>
);
export const KZ: V3 = [-0.84, 0, -1.15];
export const Kitchen: React.FC<{ t: number; open?: number; glow?: number; dim?: number; fire?: boolean; freezer?: boolean; inside?: React.ReactNode; children?: React.ReactNode }> = ({ t, open = 0, glow = 0, dim = 1, fire = true, freezer = true, inside, children }) => (
  <>
    <color attach="background" args={["#3a2a20"]} />
    <RoomLight k={0.26 * dim} />
    <hemisphereLight args={["#fff1da", "#a8744a", 0.85 * dim]} />
    <Sun target={[0, 0.7, 0]} dir={[0.45, 1.1, 1]} size={4.2} dist={14} color="#ffe9c8" intensity={2.0 * dim} />
    <mesh position={[0, 1.9, -1.6]} material={wallM} receiveShadow><planeGeometry args={[11, 5]} /></mesh>
    <mesh geometry={BOX} material={white} position={[0, 0.09, -1.57]} scale={[11, 0.18, 0.05]} />
    {Array.from({ length: 9 }).map((_, i) => <mesh key={i} geometry={BOX} position={[-2.6 + i * 0.65, 1.9, -1.595]} scale={[0.3, 5, 0.006]}><meshStandardMaterial color="#f0d08c" roughness={0.95} /></mesh>)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={floorM} receiveShadow><planeGeometry args={[14, 12]} /></mesh>
    {Array.from({ length: 15 }).map((_, i) => <mesh key={i} geometry={BOX} position={[-4.2 + i * 0.6, 0.002, 0]} scale={[0.014, 0.004, 12]}><meshStandardMaterial color="#98622f" /></mesh>)}
    <mesh position={[0, 0.012, 0.35]} rotation={[-Math.PI / 2, 0, 0]} material={rugM} receiveShadow><circleGeometry args={[1.55, 64]} /></mesh><mesh position={[0, 0.016, 0.35]} rotation={[-Math.PI / 2, 0, 0]} material={rug2} receiveShadow><ringGeometry args={[1.24, 1.36, 64]} /></mesh>
    {freezer && <Freezer at={KZ} open={open} glow={glow}>{inside}</Freezer>}
    {fire && <Fire t={t} at={[1.0, 0, -1.32]} />}
    {/* window over the middle: a bright day */}
    <group position={[0.06, 1.95, -1.57]}><mesh geometry={BOX} material={white} scale={[0.86, 1.0, 0.08]} castShadow /><mesh position={[0, 0, 0.045]}><planeGeometry args={[0.74, 0.88]} /><meshBasicMaterial color="#8fd0ff" toneMapped={false} /></mesh><mesh position={[0, -0.32, 0.047]}><planeGeometry args={[0.74, 0.24]} /><meshBasicMaterial color="#f2f8ff" toneMapped={false} /></mesh><mesh geometry={BOX} material={white} position={[0, 0, 0.06]} scale={[0.04, 0.9, 0.03]} /><mesh geometry={BOX} material={white} position={[0, 0.04, 0.06]} scale={[0.78, 0.04, 0.03]} /></group>
    {children}
  </>
);
export const Stool: React.FC<{ at: V3; h?: number }> = ({ at, h = 0.42 }) => <group position={at}><mesh geometry={CYL} material={K.twig} position={[0, h - 0.03, 0]} scale={[0.27, 0.06, 0.27]} castShadow receiveShadow />{[0, 1, 2].map((i) => <mesh key={i} geometry={CYL} material={K.twig} position={[0.17 * Math.cos(i * 2.09), h / 2 - 0.03, 0.17 * Math.sin(i * 2.09)]} scale={[0.026, h - 0.05, 0.026]} castShadow />)}</group>;
const mugM = std("#ffd23f", 0.35);
/** hot chocolate: the worst possible present */
export const Mug: React.FC<{ at: V3; tilt?: number; t: number }> = ({ at, tilt = 0, t }) => <group position={at} rotation={[0, 0, -tilt]}><mesh material={mugM} castShadow><cylinderGeometry args={[0.085, 0.07, 0.16, 28]} /></mesh><mesh material={mugM} position={[-0.1, 0, 0]}><torusGeometry args={[0.045, 0.014, 10, 20]} /></mesh><mesh position={[0, 0.078, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.076, 24]} /><meshStandardMaterial color="#5a2f1a" roughness={0.3} /></mesh>{[0, 1, 2].map((i) => <mesh key={i} geometry={BOX} material={frost} position={[0.03 * Math.cos(i * 2.1), 0.088, 0.03 * Math.sin(i * 2.1)]} rotation={[0, i, 0]} scale={0.032} />)}<Steam t={t} at={[0, 0.1, 0]} k={0.8} n={5} /></group>;
/** steam curling off something that should not be warm */
export const Steam: React.FC<{ t: number; at: V3; k?: number; n?: number }> = ({ t, at, k = 1, n = 7 }) => <>{Array.from({ length: n }).map((_, i) => { const u = (t * 0.55 + hash(i)) % 1; return <mesh key={i} geometry={BALL} position={[at[0] + 0.2 * (hash(i * 3) - 0.5) + 0.08 * Math.sin(t * 2 + i * 2 + u * 4), at[1] + 0.75 * u, at[2] + 0.05]} scale={(0.04 + 0.11 * u) * clamp01(k)}><meshBasicMaterial color="#ffffff" transparent opacity={0.28 * k * Math.sin(Math.PI * u)} depthWrite={false} /></mesh>; })}</>;
/* ---------- what lives in a freezer ---------- */
const peas = std("#4caf3f", 0.45), bag = new THREE.MeshPhysicalMaterial({ color: "#2f9e44", roughness: 0.35, clearcoat: 0.8 });
const peaTex = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t; const c = document.createElement("canvas"); c.width = 256; c.height = 200; const x = c.getContext("2d")!; x.fillStyle = "#ffffff"; x.beginPath(); x.ellipse(128, 100, 118, 78, 0, 0, 7); x.fill(); x.fillStyle = "#1c7a30"; x.font = "800 92px Inter, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("PEAS", 128, 106); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }; })();
export const Peas: React.FC<{ at: V3; spin?: number; s?: number }> = ({ at, spin = 0, s = 1 }) => <group position={at} rotation={[-0.16, spin, 0.05]} scale={s}><mesh geometry={LUMP[1]} material={bag} position={[0, 0.17, 0]} scale={[0.16, 0.18, 0.07]} castShadow receiveShadow /><mesh geometry={BOX} material={bag} position={[0, 0.355, 0]} scale={[0.2, 0.05, 0.016]} /><mesh position={[0, 0.175, 0.076]}><planeGeometry args={[0.225, 0.175]} /><meshBasicMaterial map={peaTex()} transparent /></mesh>{[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} geometry={BALL} material={peas} position={[-0.12 + 0.05 * i, 0.015, 0.12 + 0.03 * Math.sin(i * 3)]} scale={0.016} castShadow />)}</group>;
export const Cubes: React.FC<{ at: V3 }> = ({ at }) => <group position={at}>{Array.from({ length: 7 }).map((_, i) => <mesh key={i} material={water} position={[0.07 * (i % 3) - 0.07, 0.03 + 0.06 * Math.floor(i / 3), 0.04 * (i % 2)]} rotation={[0, i, 0]} castShadow><boxGeometry args={[0.058, 0.058, 0.058]} /></mesh>)}</group>;
