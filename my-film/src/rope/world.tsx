/* The Rope: a planet small enough to walk round, and one rope that does. Metres. Angles run clockwise from the top. */
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { BODY_Y, S } from "../kit/actor";
import { V3, hash, lerp } from "../kit";
import { BALL, BOX, CYL, std } from "../kit/room";

export const R = 2.5;
export const onRing = (a: number, h = 0, z = 0): V3 => [(R + h) * Math.sin(a), (R + h) * Math.cos(a) - R, z];

/* ---------- where a point on Pip's body is ---------- */
export type Stand = { spin: number; lean?: number; hop?: number; scale: number; x?: number };
export const bodyW = (p: V3, s: Stand): V3 => {
  const k = s.scale * S, c = Math.cos(s.spin), n = Math.sin(s.spin);
  const x = k * (p[0] * c + p[2] * n), y = s.scale * BODY_Y + k * p[1], z = k * (-p[0] * n + p[2] * c);
  const l = s.lean ?? 0;
  return [(s.x ?? 0) + x * Math.cos(l) - y * Math.sin(l), x * Math.sin(l) + y * Math.cos(l) + (s.hop ?? 0), z];
};

/* ---------- rope ---------- */
const twist = (() => {
  const c = document.createElement("canvas"); c.width = 64; c.height = 64; const x = c.getContext("2d")!;
  x.fillStyle = "#ffe9b8"; x.fillRect(0, 0, 64, 64); x.strokeStyle = "#c07f2c"; x.lineWidth = 9;
  for (let i = -2; i < 4; i++) { x.beginPath(); x.moveTo(i * 32, 64); x.lineTo(i * 32 + 32, 0); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const RR = 0.042;
/** from a free end to the ground, clockwise round the planet, and up to the other end.
 *  ka / kb: 1 = bar-tight (leaves the ground at the horizon), 0 = lying slack at his feet */
export const ropePath = (a: V3, b: V3, ka: number, kb: number): V3[] => {
  const th = (p: V3) => Math.atan2(p[0], p[1] + R);
  const ht = (p: V3) => Math.hypot(p[0], p[1] + R) - R;
  const tan = (p: V3) => Math.acos(Math.min(1, (R + RR) / (R + Math.max(RR + 0.001, ht(p)))));
  const A = th(a), Bb = th(b);
  const a1 = A + lerp(0.2, tan(a), ka), b1 = Bb - lerp(0.2, tan(b), kb);
  const end = b1 + Math.PI * 2;
  const pts: V3[] = [a];
  const ga = onRing(a1, RR), gb = onRing(end, RR);
  const n = 7;
  for (let i = 1; i < n; i++) { const u = i / n, sag = (1 - ka) * 0.3 * ht(a) * Math.sin(Math.PI * u) * (1 - u * 0.4); pts.push([lerp(a[0], ga[0], u), Math.max(onRing(lerp(A, a1, u), RR)[1], lerp(a[1], ga[1], u) - sag), lerp(a[2], 0, u)]); }
  const N = 90;
  for (let i = 0; i <= N; i++) { const q = lerp(a1, end, i / N); pts.push(onRing(q, RR, 0.05 * Math.sin(q * 5) * (1 - Math.max(ka, kb)))); }
  for (let i = n - 1; i >= 1; i--) { const u = i / n, sag = (1 - kb) * 0.3 * ht(b) * Math.sin(Math.PI * u) * (1 - u * 0.4); pts.push([lerp(b[0], gb[0], u), Math.max(onRing(lerp(Bb, b1, u), RR)[1], lerp(b[1], gb[1], u) - sag), lerp(b[2], 0, u)]); }
  pts.push(b);
  return pts;
};
const glowM = new THREE.MeshBasicMaterial({ color: "#fff06a", toneMapped: false });
export const Rope: React.FC<{ pts: V3[]; slide?: number; r?: number; glow?: number }> = ({ pts, slide = 0, r = RR, glow = 0 }) => {
  const key = pts.map((p) => p.map((x) => x.toFixed(4)).join()).join();
  const { g, len } = useMemo(() => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal"); return { g: new THREE.TubeGeometry(c, Math.max(40, pts.length * 4), r, 10, false), len: c.getLength() }; }, [key, r]); // eslint-disable-line
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: twist.clone(), roughness: 0.85 }), []);
  m.map!.repeat.set(len * 7, 2); m.map!.offset.set(slide * 7, 0);
  useEffect(() => () => g.dispose(), [g]);
  useEffect(() => () => m.dispose(), [m]);
  if (glow > 0) return <mesh geometry={g} material={glowM} />;
  return <mesh geometry={g} material={m} castShadow receiveShadow />;
};
const ropeM = new THREE.MeshStandardMaterial({ map: (() => { const t = twist.clone(); t.repeat.set(26, 2); return t; })(), roughness: 0.85 });
/** the bow sits on the hip nearest the camera, so it is there to be found from the first frame */
const KNOTA = 0.72;
export const KNOT: V3 = [-0.53 * Math.sin(KNOTA), -0.13, -0.53 * Math.cos(KNOTA)];
/** round his middle, tied in a bow at the back. Worn with Actor's `face` */
export const Belt: React.FC<{ wag?: number }> = ({ wag = 0 }) => (
  <group position={[0, -0.13, 0]}>
    <mesh material={ropeM} rotation={[Math.PI / 2, 0, 0]} scale={[1.02, 0.98, 1]} castShadow><torusGeometry args={[0.488, 0.04, 12, 64]} /></mesh>
    <group position={[KNOT[0], 0, KNOT[2]]} rotation={[0, KNOTA, 0]} scale={1.35}>
      <mesh geometry={BALL} material={ropeM} scale={0.075} castShadow />
      {[-1, 1].map((s) => <group key={s}><mesh material={ropeM} position={[s * 0.13, 0.05, -0.02]} rotation={[0.2, s * 0.3, s * 0.45]} scale={[1, 0.62, 1]} castShadow><torusGeometry args={[0.105, 0.032, 10, 28]} /></mesh><mesh geometry={CYL} material={ropeM} position={[s * 0.07, -0.13, -0.02]} rotation={[0, 0, s * (0.4 + wag)]} scale={[0.03, 0.2, 0.03]} castShadow /></group>)}
    </group>
  </group>
);
/** what the cactus left behind */
export const Spines: React.FC<{ n?: number }> = ({ n = 34 }) => <>{Array.from({ length: n }).map((_, i) => { const y = -0.7 + 1.5 * hash(i * 3), a = Math.PI + (hash(i * 7) - 0.5) * 4.2, q = Math.sqrt(1 - y * y); const p = new THREE.Vector3(q * Math.sin(a) * 0.5, y * 0.46, q * Math.cos(a) * 0.48); const d = p.clone().normalize(); return <mesh key={i} position={p.addScaledVector(d, 0.05)} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)}><coneGeometry args={[0.011, 0.15, 6]} /><meshStandardMaterial color="#fff7d6" /></mesh>; })}</>;
const cac = std("#1fae8f", 0.7), cacD = std("#178a72", 0.75), flower = std("#ff5fa2", 0.5), sp = std("#fff7d6", 0.6);
const Lobe: React.FC<{ r: number; h: number }> = ({ r, h }) => <group><mesh material={cac} position={[0, h / 2, 0]} castShadow receiveShadow><capsuleGeometry args={[r, Math.max(0.01, h - r), 10, 22]} /></mesh>{Array.from({ length: 8 }).map((_, i) => <mesh key={i} material={cacD} position={[r * 0.95 * Math.sin(i * 0.785), h / 2, r * 0.95 * Math.cos(i * 0.785)]} rotation={[0, i * 0.785, 0]}><capsuleGeometry args={[r * 0.13, Math.max(0.01, h - r * 1.1), 4, 6]} /></mesh>)}{Array.from({ length: 22 }).map((_, i) => { const a = i * 2.4; return <mesh key={`s${i}`} geometry={BOX} material={sp} position={[r * 1.12 * Math.sin(a), 0.1 * h + (0.85 * h * i) / 22, r * 1.12 * Math.cos(a)]} rotation={[0, a, 0]} scale={[0.008, 0.008, 0.06]} />; })}</group>;
export const Cactus: React.FC<{ bend?: number; broken?: boolean }> = ({ bend = 0, broken }) => (
  <group rotation={[0, 0, bend]}>
    <Lobe r={0.17} h={1.3} />
    <group position={[0.15, 0.55, 0]}><mesh material={cac} position={[0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><capsuleGeometry args={[0.085, 0.2, 8, 16]} /></mesh>{!broken && <group position={[0.27, 0, 0]}><Lobe r={0.09} h={0.44} /></group>}</group>
    <group position={[-0.15, 0.78, 0]}><mesh material={cac} position={[-0.1, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><capsuleGeometry args={[0.075, 0.16, 8, 16]} /></mesh><group position={[-0.22, 0, 0]}><Lobe r={0.08} h={0.34} /></group></group>
    <mesh geometry={BALL} material={flower} position={[0, 1.42, 0.03]} scale={[0.1, 0.06, 0.1]} castShadow />
  </group>
);
/** the arm that snapped off, worn as a hat */
export const CactusHat: React.FC = () => <group position={[-0.12, 0.4, 0.06]} rotation={[0.1, 0, 0.42]} scale={0.95}><Lobe r={0.085} h={0.38} /><mesh geometry={BALL} material={flower} position={[0, 0.41, 0.02]} scale={[0.07, 0.045, 0.07]} /></group>;

/* ---------- planet ---------- */
const CR: [number, number, number][] = Array.from({ length: 26 }).map((_, i) => { const a = hash(i * 3) * 6.283, z = (i % 2 ? 1 : -1) * (0.36 + 0.6 * hash(i * 5)); return [a, z, 0.14 + 0.2 * hash(i * 7)]; });
const ball = (() => {
  const g = new THREE.SphereGeometry(1, 300, 200);
  g.rotateX(Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3);
  const v = new THREE.Vector3(), c = new THREE.Color();
  const A = new THREE.Color("#b184f0"), B = new THREE.Color("#e79be8"), C = new THREE.Color("#7f5bd0");
  const cen = CR.map(([a, z]) => new THREE.Vector3(Math.sin(a) * Math.sqrt(1 - z * z), Math.cos(a) * Math.sqrt(1 - z * z), z));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let h = 0.012 * Math.sin(v.x * 9 + 1) * Math.sin(v.y * 8) * Math.sin(v.z * 10 + 2) + 0.006 * Math.sin(v.x * 23) * Math.sin(v.y * 21 + 1);
    h *= Math.min(1, Math.abs(v.z) * 3); // the track the rope runs on stays level
    let k = 0.5 + 0.5 * Math.sin(v.x * 6 + 2 * Math.sin(v.y * 5) + v.z * 7), dark = 0;
    cen.forEach((q, j) => { const d = Math.acos(Math.min(1, v.dot(q))) / CR[j][2]; if (d < 1.35) { const rim = Math.exp(-((d - 1) ** 2) * 30); h += d < 1 ? -0.035 * (1 - d * d) * (CR[j][2] / 0.24) : 0; h += 0.012 * rim; dark = Math.max(dark, 0.75 * Math.min(1, Math.max(0, (1.04 - d) / 0.3))); k = Math.max(k, rim); } });
    c.copy(A).lerp(B, k * 0.8).lerp(C, dark);
    col.set([c.r, c.g, c.b], i * 3);
    v.multiplyScalar(R * (1 + h)); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
})();
const ballM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
const rock = std("#6a4bb5", 0.9), mint = std("#7af0c4", 0.7);
export const At: React.FC<{ a: number; h?: number; z?: number; children: React.ReactNode }> = ({ a, h = 0, z = 0, children }) => <group rotation={[0, 0, -a]}><group position={[0, Math.sqrt(Math.max(0, R * R - z * z)) + h, z]} rotation={[Math.asin(z / R), 0, 0]}>{children}</group></group>;
export const Planet: React.FC<{ phi: number; children?: React.ReactNode }> = ({ phi, children }) => (
  <group position={[0, -R, 0]} rotation={[0, 0, phi]}>
    <mesh geometry={ball} material={ballM} receiveShadow castShadow />
    {Array.from({ length: 30 }).map((_, i) => { const z = (i % 3 ? -1 : 1) * (0.62 + 0.9 * hash(i * 5)); return <At key={i} a={i * 0.2094 + 0.1 * hash(i)} z={z} h={0.02}><mesh material={rock} rotation={[hash(i) * 3, hash(i * 2) * 3, 0]} scale={0.05 + 0.11 * hash(i * 9)} castShadow><dodecahedronGeometry args={[1, 0]} /></mesh></At>; })}
    {Array.from({ length: 34 }).map((_, i) => { const z = (i % 2 ? -1 : 1) * (0.5 + 0.9 * hash(i * 11)); return <At key={`t${i}`} a={i * 0.185 + 0.12 * hash(i * 4)} z={z}>{[-1, 0, 1].map((k) => <mesh key={k} material={mint} position={[k * 0.03, 0.06, 0]} rotation={[0, 0, -k * 0.35]} castShadow><coneGeometry args={[0.018, 0.17 + 0.04 * (1 - Math.abs(k)), 6]} /></mesh>)}</At>; })}
    {children}
  </group>
);
/** drag marks on the ground between two angles */
export const Skid: React.FC<{ a: number; b: number }> = ({ a, b }) => Math.abs(b - a) < 0.02 ? null : <>{[0.1, 0.3].map((z) => <mesh key={z} position={[0, 0, z]} rotation={[0, 0, Math.PI / 2 - Math.max(a, b)]}><torusGeometry args={[Math.sqrt(R * R - z * z) - 0.01, 0.036, 6, 60, Math.abs(b - a)]} /><meshStandardMaterial color="#6d49bd" roughness={1} /></mesh>)}</>;

const skyT = (() => { const c = document.createElement("canvas"); c.width = 64; c.height = 1024; const x = c.getContext("2d")!; const g = x.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, "#0e1240"); g.addColorStop(0.45, "#27348f"); g.addColorStop(0.72, "#3f6fd0"); g.addColorStop(1, "#58b7e6"); x.fillStyle = g; x.fillRect(0, 0, 64, 1024); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
export const Space: React.FC<{ t: number; phi: number; far?: number }> = ({ t, phi, far = 26 }) => (
  <>
    <mesh position={[0, 0, -far - 6]}><planeGeometry args={[80, 60]} /><meshBasicMaterial map={skyT} toneMapped={false} /></mesh>
    <group position={[0, -R, -far]} rotation={[0, 0, phi * 0.55]}>
      {Array.from({ length: 260 }).map((_, i) => { const a = hash(i * 3) * 6.283, r = 3 + 22 * Math.sqrt(hash(i * 7)); return <mesh key={i} geometry={BALL} position={[r * Math.sin(a), r * Math.cos(a), 0]} scale={(0.03 + 0.07 * hash(i * 11) ** 3) * (0.8 + 0.3 * Math.sin(t * 3 + i))}><meshBasicMaterial color={i % 5 ? "#ffffff" : "#ffe39a"} toneMapped={false} /></mesh>; })}
      {([[0.42, 11.6, 1.5, "#ffb35c", true], [3.0, 13, 1.1, "#7ce3d4", false], [5.2, 12.4, 0.8, "#ff8fb5", false], [1.9, 14, 0.6, "#ffe08a", false]] as const).map(([a, r, s, c, ringed], i) => <group key={i} position={[r * Math.sin(a), r * Math.cos(a), 1]} rotation={[0.45, 0, -0.4]}><mesh geometry={BALL} scale={s}><meshStandardMaterial color={c} roughness={0.9} /></mesh>{ringed && <mesh rotation={[1.35, 0, 0]}><torusGeometry args={[s * 1.7, s * 0.16, 2, 64]} /><meshStandardMaterial color="#ffe0b0" roughness={0.9} /></mesh>}</group>)}
    </group>
  </>
);
