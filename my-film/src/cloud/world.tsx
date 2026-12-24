/* The rain cloud's world: a sunny street, one small room (day, on fire, burnt), rain that lands on things, embers, steam, a kettle. Metres. */
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Sun } from "../core/rig";
import { foliageGeo } from "../hop/props";
import { V3, clamp01, hash, lerp, lerpV, smooth } from "../kit";
import { Glow, RoomLight } from "../kit/fx";
import { Air } from "../kit/land";
import { BALL, BOX, CYL, rbox, std } from "../kit/room";

const canvas = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, rx = 1, ry = 1) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};

/* ---------- rain that comes out of a cloud and lands on things ---------- */
export type Ball3 = { c: V3; r: V3 };
const dropG = new THREE.SphereGeometry(1, 8, 6);
export const CloudRain: React.FC<{ t: number; from: (t: number) => V3; w: number; floor?: number; n?: number; amt?: number; fall?: number; fan?: number; hit?: Ball3[]; size?: number; color?: string; o?: number; bright?: number; since?: number; until?: number }> = ({ t, from, w, floor = 0, n = 150, amt = 1, fall = 0.34, fan = 0, hit = [], size = 1, color = "#a9dcff", o = 0.85, bright = 1, since = -9, until = 999 }) => {
  const a = useRef<THREE.InstancedMesh>(null), b = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const q = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
    const hide = (m: THREE.InstancedMesh, i: number) => { q.position.set(0, -99, 0); q.scale.setScalar(0); q.updateMatrix(); m.setMatrixAt(i, q.matrix); };
    for (let i = 0; i < n; i++) {
      const T = fall * 1.55, cyc = t / T + hash(i * 3.7), c = Math.floor(cyc), age = (cyc - c) * T, born = t - age;
      const on = hash(i * 9.1) < amt && born >= since && born <= until;
      const f = on ? from(born) : ([0, 0, 0] as V3);
      const th = hash(i * 5.3 + c * 1.1) * 6.2832, rr = Math.sqrt(hash(i * 7.9 + c * 2.3)), ox = Math.cos(th) * rr * w, oz = Math.sin(th) * rr * w * 0.75;
      const y0 = f[1], fx = fan * Math.cos(th) * (0.35 + rr), fz = fan * Math.sin(th) * (0.35 + rr);
      const pos = (k: number): V3 => [f[0] + ox + fx * k, y0 - (y0 - floor) * (0.3 * k + 0.7 * k * k) - 0.0, f[2] + oz + fz * k];
      // where does this drop stop?
      let kHit = 1, top = floor;
      for (const h of hit) for (let k = 0.05; k < kHit; k += 0.05) { const p = pos(k); const d = ((p[0] - h.c[0]) / h.r[0]) ** 2 + ((p[1] - h.c[1]) / h.r[1]) ** 2 + ((p[2] - h.c[2]) / h.r[2]) ** 2; if (d < 1) { kHit = k; top = p[1]; break; } }
      const k = age / fall;
      if (on && k < kHit) {
        const p = pos(k), p2 = pos(Math.min(kHit, k + 0.06)); v.set(p2[0] - p[0], p2[1] - p[1], p2[2] - p[2]).normalize();
        q.position.set(...p); q.quaternion.setFromUnitVectors(up, v.clone().negate()); const s = size * (0.75 + 0.5 * hash(i)); q.scale.set(0.0068 * s, (0.024 + 0.058 * k) * s, 0.0068 * s); q.updateMatrix(); a.current!.setMatrixAt(i, q.matrix);
      } else hide(a.current!, i);
      const sa = age - kHit * fall, hp = pos(kHit);
      for (let j = 0; j < 3; j++) {
        if (on && sa >= 0 && sa < 0.17) {
          const an = th + j * 2.1 + i, sp = 0.32 + 0.35 * hash(i + j * 3); q.position.set(hp[0] + Math.cos(an) * sp * sa * 1.2, Math.max(floor, top) + 0.012 + (1.0 + 0.7 * hash(i * 2 + j)) * sa - 7 * sa * sa, hp[2] + Math.sin(an) * sp * sa * 1.2 + 0.02);
          q.quaternion.identity(); q.scale.setScalar(0.0105 * size * (1 - sa / 0.17) * (0.6 + 0.7 * hash(i * 4 + j))); q.updateMatrix(); b.current!.setMatrixAt(i * 3 + j, q.matrix);
        } else hide(b.current!, i * 3 + j);
      }
    }
    a.current!.instanceMatrix.needsUpdate = true; b.current!.instanceMatrix.needsUpdate = true;
  });
  const col = useMemo(() => new THREE.Color(), []); col.set(color).multiplyScalar(bright);
  return (
    <>
      <instancedMesh ref={a} args={[dropG, undefined, n]} frustumCulled={false} renderOrder={6}><meshBasicMaterial color={col} transparent opacity={o} depthWrite={false} /></instancedMesh>
      <instancedMesh ref={b} args={[dropG, undefined, n * 3]} frustumCulled={false} renderOrder={6}><meshBasicMaterial color={col} transparent opacity={Math.min(1, o * 1.1)} depthWrite={false} /></instancedMesh>
    </>
  );
};
/** one fat drop from a to b, then a crown */
export const BigDrop: React.FC<{ a: number; from: V3; to: V3; fall: number; s?: number; glow?: number }> = ({ a, from, to, fall, s = 0.022, glow = 1 }) => {
  if (a < -0.3 || a > fall + 0.5) return null;
  const hang = a < 0 ? smooth(1 + a / 0.3) : 1, k = clamp01(a / fall), y = lerp(from[1], to[1], k * k), m = new THREE.Color("#a8dcff").multiplyScalar(glow);
  return a < fall ? <group position={[lerp(from[0], to[0], k), y - 0.02 * hang, lerp(from[2], to[2], k)]} scale={[s * hang, s * hang * (1.25 + 0.5 * k), s * hang]}><mesh geometry={BALL} renderOrder={9}><meshPhysicalMaterial color={m} roughness={0.03} clearcoat={1} transparent opacity={0.92} emissive="#4f9fe0" emissiveIntensity={0.25 * glow} /></mesh></group>
    : <>{Array.from({ length: 11 }).map((_, i) => { const e = a - fall, an = (i / 11) * 6.28 + 0.3, sp = 0.35 + 0.3 * hash(i); return <mesh key={i} geometry={BALL} position={[to[0] + Math.cos(an) * sp * e, to[1] + 0.01 + (0.9 + 0.5 * hash(i * 3)) * e - 4.9 * e * e, to[2] + Math.sin(an) * sp * e]} scale={s * 0.42 * Math.max(0, 1 - e / 0.45)} renderOrder={9}><meshBasicMaterial color={m} transparent opacity={0.9} /></mesh>; })}</>;
};

/* ---------- embers and soft steam ---------- */
export const Embers: React.FC<{ t: number; at: V3; w: number; h: number; d?: number; n?: number; k?: number; size?: number }> = ({ t, at, w, h, d = 1, n = 110, k = 1, size = 1 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const q = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const T = 1.5 + 1.5 * hash(i * 3), cy = t / T + hash(i * 7), u = cy % 1, m = Math.floor(cy);
      const x = at[0] + (hash(i * 5 + m) - 0.5) * w + 0.22 * Math.sin(t * (1.5 + hash(i)) + i * 2.1) * u, z = at[2] + (hash(i * 11 + m * 3) - 0.5) * d + 0.15 * Math.sin(t * 1.3 + i);
      q.position.set(x, at[1] + h * u * (0.7 + 0.5 * hash(i * 13)), z); const s = 0.0085 * size * (0.5 + hash(i * 17)) * Math.sin(Math.PI * Math.min(1, u * 1.05)) * k; q.scale.set(s, s * 1.5, s); q.rotation.set(0, 0, Math.sin(t * 3 + i)); q.updateMatrix(); ref.current!.setMatrixAt(i, q.matrix);
      const f = 0.7 + 0.6 * Math.abs(Math.sin(t * 9 + i * 3)); ref.current!.setColorAt(i, c.setRGB(4.6 * f, 1.5 * f, 0.22 * f));
    }
    ref.current!.instanceMatrix.needsUpdate = true; ref.current!.instanceColor!.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[dropG, undefined, n]} frustumCulled={false} renderOrder={7}><meshBasicMaterial toneMapped={false} transparent depthWrite={false} /></instancedMesh>;
};
const fluff = (() => { let t: THREE.Texture | null = null; return () => (t ??= canvas(256, 256, (x) => { for (let i = 0; i < 60; i++) { const a = hash(i) * 6.28, r = 78 * Math.sqrt(hash(i * 3)), px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r, s = 24 + 34 * hash(i * 7); const g = x.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, "rgba(255,255,255,0.13)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); } })); })();
export type Wisp = { p: V3; s: number; o: number; r: number };
export const Mist: React.FC<{ list: Wisp[]; color?: string }> = ({ list, color = "#ffffff" }) => <>{list.map((m, i) => m.o <= 0.005 ? null : <sprite key={i} position={m.p} scale={[m.s, m.s, 1]} renderOrder={7}><spriteMaterial map={fluff()} color={color} rotation={m.r} transparent opacity={Math.min(1, m.o)} depthWrite={false} /></sprite>)}</>;
/** steam rising from a point; bends towards `to` if given */
export const steam = (t: number, at: V3, o: { n?: number; h?: number; w?: number; k?: number; s?: number; rate?: number; seed?: number; to?: V3; pull?: number } = {}): Wisp[] => {
  const { n = 16, h = 1, w = 0.1, k = 1, s = 0.3, rate = 0.6, seed = 0, to, pull = 0 } = o;
  return Array.from({ length: n }).map((_, i) => {
    const u = (t * rate * (0.8 + 0.4 * hash(i + seed)) + hash(i * 3 + seed)) % 1; let p: V3 = [at[0] + (hash(i * 5 + seed) - 0.5) * w + 0.1 * u * Math.sin(t * 2.2 + i * 1.9 + u * 5), at[1] + h * u, at[2] + (hash(i * 9 + seed) - 0.5) * w];
    if (to) p = lerpV(p, [to[0] + 0.16 * Math.cos(i * 2.4 + t * 1.6), to[1] + 0.09 * Math.sin(i * 1.7 + t * 1.9), to[2]], smooth(u) * pull);
    return { p, s: s * (0.35 + 0.9 * u), o: k * Math.sin(Math.PI * Math.pow(u, 0.7)) * 0.75, r: i + t * 0.5 * (i % 2 ? 1 : -1) };
  });
};

/* ---------- water on the ground ---------- */
const pud = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 72; i++) { const a = (i / 72) * 6.2832, r = 1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5 + 2); if (i) s.lineTo(r * Math.cos(a), r * Math.sin(a)); else s.moveTo(r * Math.cos(a), r * Math.sin(a)); } return new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 40 }); })();
export const Puddle: React.FC<{ at: V3; r: number; color?: string; o?: number; env?: number }> = ({ at, r, color = "#8fc4e8", o = 0.6, env = 1.6 }) => r <= 0.012 ? null : <mesh geometry={pud} position={at} rotation={[-Math.PI / 2, 0, 0.6]} scale={[r, r * 0.8, Math.min(1, r * 2.6)]} receiveShadow><meshPhysicalMaterial color={color} roughness={0.03} transparent opacity={o} clearcoat={1} clearcoatRoughness={0.02} envMapIntensity={env} /></mesh>;
export const Ripples: React.FC<{ t: number; at: V3; r: number; n?: number; rate?: number; seed?: number; o?: number }> = ({ t, at, r, n = 9, rate = 2.2, seed = 0, o = 0.6 }) => <>{Array.from({ length: n }).map((_, i) => { const cy = t * rate + hash(i * 3 + seed), u = cy % 1, c = Math.floor(cy), a = hash(i * 5 + c + seed) * 6.28, q = r * 0.85 * Math.sqrt(hash(i * 7 + c)); return <mesh key={i} position={[at[0] + q * Math.cos(a), at[1] + 0.026, at[2] + 0.8 * q * Math.sin(a)]} rotation={[-Math.PI / 2, 0, 0]} scale={0.02 + 0.11 * u}><ringGeometry args={[0.86, 1, 28]} /><meshBasicMaterial color="#ffffff" transparent opacity={o * (1 - u)} depthWrite={false} /></mesh>; })}</>;

/* ---------- the street ---------- */
const C = { white: std("#fff8ec", 0.6), glass: new THREE.MeshPhysicalMaterial({ color: "#8fc6e6", roughness: 0.08, clearcoat: 1 }), pole: std("#2d6a6a", 0.4, 0.3), trunk: std("#7a5236", 0.9), leaf: [std("#5fb04a", 0.9), std("#7cc254", 0.9), std("#4a9c4f", 0.9)], kerb: std("#e6d8c0", 0.9), pot: std("#d8694a", 0.8), dark: std("#1c1c24", 0.35) };
const paveT = () => canvas(256, 256, (x) => { x.fillStyle = "#d9c3a0"; x.fillRect(0, 0, 256, 256); for (let r = 0; r < 4; r++) for (let q = -1; q < 3; q++) { const k = hash(r * 7 + q * 3 + 2); x.fillStyle = `hsl(${34 + 8 * k},${46 + 8 * k}%,${74 + 8 * k}%)`; x.beginPath(); x.roundRect(q * 128 + (r % 2) * 64 + 3, r * 64 + 3, 122, 58, 9); x.fill(); } }, 26, 90);
const awn = (c: string) => canvas(128, 32, (x) => { x.fillStyle = "#fffaf0"; x.fillRect(0, 0, 128, 32); x.fillStyle = c; for (let i = 0; i < 4; i++) x.fillRect(i * 32, 0, 16, 32); }, 2, 1);
const HG = { body: rbox(3.4, 4.2, 2.4, 0.12), awn: new THREE.CylinderGeometry(0.62, 0.62, 2.7, 24, 1, true, 0, Math.PI / 2), win: rbox(0.8, 1.05, 0.1, 0.04), door: rbox(0.85, 1.75, 0.1, 0.04), sill: rbox(1.0, 0.14, 0.28, 0.03) };
const roofG = (() => { const s = new THREE.Shape(); s.moveTo(-1.95, 0); s.lineTo(0, 1.45); s.lineTo(1.95, 0); s.lineTo(-1.95, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 2.7, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); g.translate(0, 0, -1.35); return g; })();
const Cottage: React.FC<{ at: V3; spin: number; wall: string; roof: string; awning: string; door: string; cast?: boolean }> = ({ at, spin, wall, roof, awning, door, cast = true }) => {
  const m = useMemo(() => ({ w: std(wall, 0.85), r: std(roof, 0.8), d: std(door, 0.5), a: new THREE.MeshStandardMaterial({ map: awn(awning), roughness: 0.8, side: THREE.DoubleSide }) }), [wall, roof, awning, door]);
  return (
    <group position={at} rotation={[0, spin, 0]}>
      <mesh geometry={HG.body} material={m.w} position={[0, 2.1, 0]} castShadow={cast} receiveShadow /><mesh geometry={roofG} material={m.r} position={[0, 4.15, 0]} castShadow={cast} />
      <mesh geometry={HG.door} material={m.d} position={[-0.85, 0.88, 1.2]} /><mesh geometry={BALL} material={C.white} position={[-0.56, 0.86, 1.28]} scale={0.045} />
      <mesh geometry={HG.awn} material={m.a} position={[0, 1.72, 1.18]} rotation={[0, 0, Math.PI / 2]} castShadow />
      {[[0.65, 0.98], [-0.85, 3.05], [0.75, 3.05]].map(([x, y], i) => <group key={i} position={[x, y, 1.2]}><mesh geometry={HG.win} material={C.white} scale={[1.18, 1.15, 1]} /><mesh geometry={HG.win} material={C.glass} position={[0, 0, 0.03]} /><mesh geometry={BOX} material={C.white} position={[0, 0, 0.09]} scale={[0.05, 1.05, 0.03]} />
        <mesh geometry={HG.sill} material={C.white} position={[0, -0.62, 0.14]} castShadow />{[-0.32, -0.1, 0.13, 0.34].map((f, j) => <mesh key={j} geometry={foliageGeo} material={C.leaf[j % 3]} position={[f, -0.47, 0.16]} scale={0.13} />)}{[-0.26, 0.04, 0.3].map((f, j) => <mesh key={`f${j}`} geometry={BALL} position={[f, -0.38, 0.26]} scale={0.055}><meshStandardMaterial color={["#ff5d8f", "#ffd23f", "#ffffff"][(i + j) % 3]} roughness={0.7} /></mesh>)}</group>)}
    </group>
  );
};
const HOUSES = [["#ffd1a8", "#c9573f", "#e8453c", "#2f8f8b"], ["#bfe3dc", "#d97b4a", "#2f8f8b", "#e8453c"], ["#ffe49a", "#8a5bb0", "#f08a24", "#3a72c4"], ["#f7bcc6", "#4f86a8", "#e0487a", "#fff3da"], ["#cfd8ff", "#c9573f", "#4a6fd6", "#f2a71b"], ["#d9efb6", "#a8553c", "#5aa845", "#c8413a"]] as const;
export const SUN: V3 = [0.62, 0.95, 0.5];
const Bunting: React.FC<{ t: number; z: number; y: number }> = ({ t, z, y }) => <>{Array.from({ length: 15 }).map((_, i) => { const u = i / 14, x = lerp(-3.4, 3.4, u); return <mesh key={i} position={[x, y - 0.75 * Math.sin(Math.PI * u) * 1.0, z]} rotation={[0.25 * Math.sin(t * 2.4 + i), 0, Math.PI]}><coneGeometry args={[0.17, 0.3, 3]} /><meshStandardMaterial color={["#ff5d5d", "#ffd23f", "#3fb8ff", "#ffffff", "#7ed957"][i % 5]} roughness={0.8} side={THREE.DoubleSide} /></mesh>; })}</>;
/** the camera looks down -z; everything here is dry and having a lovely day */
export const Street: React.FC<{ t: number; z?: number; cast?: boolean; children?: React.ReactNode }> = ({ t, z = 0, cast = true, children }) => {
  const pave = useMemo(() => new THREE.MeshStandardMaterial({ map: paveT(), roughness: 0.85 }), []);
  return (
    <>
      <Air sun={SUN} zenith="#2f8fe8" horizon="#cdeaff" glow="#fff0c8" cloud={0.55} t={t} env={0.42} puff="#ffffff" />
      <hemisphereLight args={["#dff0ff", "#d8b98a", 0.75]} />
      <Sun target={[0, 0.8, z - 1.5]} dir={SUN} size={8} dist={26} color="#fff0d0" intensity={2.7} />
      <mesh material={pave} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[14, 60]} /></mesh>
      {[-1, 1].flatMap((s) => [0, 1, 2, 3, 4].map((i) => { const h = HOUSES[(i * 2 + (s > 0 ? 1 : 0)) % 6]; return <Cottage key={`${s}${i}`} at={[s * 4.3, 0, -3.2 - i * 4.0]} spin={-s * Math.PI / 2} wall={h[0]} roof={h[1]} awning={h[2]} door={h[3]} cast={cast} />; }))}
      <Cottage at={[-1.1, 0, -23]} spin={0} wall="#fff0cf" roof="#c9573f" awning="#3a72c4" door="#e8453c" /><Cottage at={[2.6, 0, -23.6]} spin={0} wall="#cfe6ff" roof="#8a5bb0" awning="#e8453c" door="#2f8f8b" />
      {[[-2.25, -2.6, 0.9], [2.3, -5.2, 1], [-2.3, -9, 1.1], [2.35, -12, 1.05], [-2.2, -15.5, 1.1]].map(([x, zz, s], i) => <group key={i} position={[x, 0, zz]} scale={s}><mesh geometry={CYL} material={C.pot} position={[0, 0.2, 0]} scale={[0.3, 0.4, 0.3]} castShadow /><mesh geometry={CYL} material={C.trunk} position={[0, 0.9, 0]} scale={[0.055, 1.3, 0.055]} castShadow />{[[0, 1.85, 0, 0.55], [0.3, 1.65, 0.1, 0.36], [-0.3, 1.7, -0.05, 0.38], [0.05, 2.25, 0, 0.36]].map(([a, b, c, r], j) => <mesh key={j} geometry={foliageGeo} material={C.leaf[(i + j) % 3]} position={[a + 0.015 * Math.sin(t * 1.6 + j + i), b, c]} scale={r} castShadow receiveShadow />)}</group>)}
      <Bunting t={t} z={-4.4} y={4.3} /><Bunting t={t + 2} z={-9.5} y={4.4} />
      {children}
    </>
  );
};
export const Shades: React.FC = () => <group position={[0, 0.13, 0.47]}>{[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={C.dark} position={[s * 0.155, 0, 0]} rotation={[0, s * 0.25, 0]} scale={[0.145, 0.115, 0.035]} />)}<mesh geometry={BOX} material={C.dark} position={[0, 0.03, 0.02]} scale={[0.12, 0.025, 0.02]} /></group>;
export const IceCream: React.FC = () => <group position={[0, 0.08, 0.06]}><mesh position={[0, 0.02, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.075, 0.24, 18]} /><meshStandardMaterial color="#d99a4e" roughness={0.9} /></mesh><mesh geometry={BALL} position={[0, 0.18, 0]} scale={0.095}><meshStandardMaterial color="#ffb7cf" roughness={0.6} /></mesh><mesh geometry={BALL} position={[0.01, 0.29, 0]} scale={0.075}><meshStandardMaterial color="#fff3d8" roughness={0.6} /></mesh></group>;
/** a soaked patch that belongs to him alone */
const wetT = (() => { let t: THREE.Texture | null = null; return () => (t ??= canvas(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 20, 128, 128, 126); g.addColorStop(0, "rgba(120,84,50,0.75)"); g.addColorStop(0.72, "rgba(120,84,50,0.6)"); g.addColorStop(1, "rgba(120,84,50,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); })); })();
export const WetPatch: React.FC<{ at: V3; r: number; tail?: number }> = ({ at, r, tail = 0 }) => <>{Array.from({ length: tail ? 9 : 1 }).map((_, i) => <mesh key={i} position={[at[0], at[1] + 0.004 + i * 0.0004, at[2] - i * tail]} rotation={[-Math.PI / 2, 0, 0]} scale={[r * 2 * (1 - 0.02 * i), r * 1.7, 1]}><planeGeometry args={[1, 1]} /><meshStandardMaterial map={wetT()} transparent opacity={0.9 * (1 - i / 11)} roughness={0.12} depthWrite={false} /></mesh>)}</>;
export const Rainbow: React.FC<{ at: V3; r: number; k: number; spin?: number }> = ({ at, r, k, spin = 0 }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 1 } }, vertexShader: "varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: `uniform float k; varying vec2 p; void main(){ float d=length(p), u=(d-0.8)/0.2; if(u<0.0||u>1.0) discard; float h=0.78*(1.0-u); vec3 c=clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0,0.0,1.0); float a=smoothstep(0.0,0.25,u)*smoothstep(1.0,0.75,u)*smoothstep(-0.05,0.45,p.y); gl_FragColor=vec4(c*1.1+0.12,a*k); 
      #include <colorspace_fragment>
    }` }), []);
  m.uniforms.k.value = k;
  return k < 0.01 ? null : <mesh position={at} rotation={[0, spin, 0]} scale={r} material={m} renderOrder={3}><planeGeometry args={[2, 2]} /></mesh>;
};

/* ---------- the umbrella: handle at the origin, canopy above ---------- */
const canopy = (() => { const N = 8, seg = 64, rows = 12, pos: number[] = [], col: number[] = [], idx: number[] = [], a1 = new THREE.Color("#e8353a"), a2 = new THREE.Color("#fff3dc");
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) { const u = i / seg, v = j / rows, th = u * 6.2832, scal = Math.abs(Math.sin(th * N / 2)), phi = v * 1.28; const r = Math.sin(phi) * (1 - 0.05 * scal * v), y = Math.cos(phi) * 0.72 + 0.055 * (1 - scal) * v * -1; pos.push(r * Math.cos(th), y, r * Math.sin(th)); const c = Math.floor(u * N - 1e-6) % 2 ? a1 : a2; col.push(c.r, c.g, c.b); if (j < rows && i < seg) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
const canM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, clearcoat: 0.6, side: THREE.DoubleSide });
export const Umbrella: React.FC<{ open: number; r?: number; h?: number }> = ({ open, r = 0.62, h = 0.95 }) => {
  const o = clamp01(open), e = Math.max(0, open);
  return (
    <group>
      <mesh geometry={CYL} material={C.trunk} position={[0, h / 2 - 0.12, 0]} scale={[0.014, h, 0.014]} castShadow /><mesh position={[0.045, -0.12, 0]} rotation={[0, 0, Math.PI]} material={C.trunk}><torusGeometry args={[0.045, 0.016, 10, 20, Math.PI]} /></mesh>
      <mesh geometry={canopy} material={canM} position={[0, h - 0.12 - lerp(0.78, 0.44 * (r / 0.62), o), 0]} scale={[lerp(0.07, r * (0.4 + 0.6 * e), o), lerp(1.12, 0.62 * (r / 0.62), o), lerp(0.07, r * (0.4 + 0.6 * e), o)]} castShadow />
      <mesh geometry={CYL} material={C.trunk} position={[0, h - 0.06 + 0.02, 0]} scale={[0.012, 0.12, 0.012]} />
    </group>
  );
};

/* ---------- the room. Back wall at z = -1.6: door, stove with a kettle under the window, fireplace ---------- */
export const DOORX = -1.12, STX = 0.0, FPX = 1.22, WALLZ = -1.6, HOB = 0.6;
export const WINP: V3 = [STX, 1.86, WALLZ];
const paper = () => canvas(256, 256, (x) => { x.fillStyle = "#9fd0bd"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#93c6b2"; for (let i = 0; i < 4; i++) x.fillRect(i * 64, 0, 32, 256); x.fillStyle = "rgba(255,250,232,0.8)"; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const px = i * 64 + 16, py = j * 64 + (i % 2) * 32 + 16; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(px + 6 * Math.cos(k * 1.257), py + 6 * Math.sin(k * 1.257), 3.6, 0, 7); x.fill(); } } }, 1, 1);
const G = { doorG: rbox(0.86, 1.72, 0.08, 0.03), pan: rbox(0.3, 0.6, 0.03, 0.02), stove: rbox(0.66, 0.6, 0.56, 0.04), oven: rbox(0.46, 0.3, 0.04, 0.03), beam: rbox(5.4, 0.2, 0.22, 0.03), brick: rbox(0.255, 0.15, 0.5, 0.018) };
const R = { door: std("#e2673f", 0.5), doorD: std("#c9532f", 0.55), enam: new THREE.MeshPhysicalMaterial({ color: "#fff4dc", roughness: 0.3, clearcoat: 1 }), sooty: std("#6f6a72", 0.7), scorch: std("#8a5a46", 0.8), kettle: new THREE.MeshPhysicalMaterial({ color: "#e8263a", roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 }), iron: std("#2b2c34", 0.5, 0.5), brass: std("#e0ad45", 0.28, 0.9), mantel: std("#8a5a36", 0.6), char: std("#1d1a1c", 0.95), brick: [std("#b9604a", 0.9), std("#c97257", 0.9), std("#a85240", 0.9)], beam: std("#7d5233", 0.7), white: std("#fff8ec", 0.6), hole: new THREE.MeshBasicMaterial({ color: "#140d0c" }) };
const wm = [() => new THREE.MeshStandardMaterial({ roughness: 0.92 })];
export const Kettle: React.FC<{ at: V3; rot?: V3; lid?: number; s?: number }> = ({ at, rot = [0, 0, 0], lid = 0, s = 1 }) => (
  <group position={at} rotation={rot} scale={s}>
    <mesh geometry={BALL} material={R.kettle} position={[0, 0.115, 0]} scale={[0.165, 0.125, 0.165]} castShadow receiveShadow /><mesh geometry={CYL} material={R.kettle} position={[0, 0.03, 0]} scale={[0.145, 0.06, 0.145]} castShadow />
    {[0.6, 1.7, 2.6, 3.8, 5.2].map((a, i) => <mesh key={i} geometry={BALL} material={R.white} position={[0.158 * Math.sin(a), 0.12 + 0.03 * Math.sin(i * 3), 0.158 * Math.cos(a)]} rotation={[0, a, 0]} scale={[0.026, 0.026, 0.008]} />)}
    <mesh geometry={CYL} material={R.iron} position={[0, 0.226 + lid, 0]} scale={[0.075, 0.016, 0.075]} /><mesh geometry={BALL} material={R.brass} position={[0, 0.256 + lid, 0]} scale={0.022} />
    <mesh material={R.kettle} position={[0.185, 0.155, 0]} rotation={[0, 0, -0.75]} castShadow><cylinderGeometry args={[0.022, 0.046, 0.17, 18]} /></mesh><mesh material={R.iron} position={[0.243, 0.216, 0]} rotation={[0, 0, -0.75]}><cylinderGeometry args={[0.026, 0.026, 0.02, 18]} /></mesh>
    <mesh material={R.iron} position={[0, 0.215, 0]}><torusGeometry args={[0.13, 0.013, 10, 30, Math.PI]} /></mesh>
  </group>
);
/** where the kettle's spout is, for a kettle standing at `at` */
export const spout = (at: V3, s = 1): V3 => [at[0] + 0.255 * s, at[1] + 0.225 * s, at[2]];
export const KAT: V3 = [STX, HOB + 0.05, WALLZ + 0.42];
export type RoomProps = { t: number; day?: number; fire?: number; soot?: number; doorOpen?: number; win?: number; sky?: [string, string]; kettle?: boolean; gas?: number; stars?: number; moon?: number; children?: React.ReactNode };
export const Room: React.FC<RoomProps> = ({ t, day = 1, fire = 0, soot = 0, doorOpen = 0, win: open = 0, sky = ["#7cc8ff", "#e6f5ff"], kettle = true, gas = 0, stars = 0, children }) => {
  const w = useMemo(() => { const m = wm[0](); const tx = paper(); tx.repeat.set(1, 1); m.map = tx; return m; }, []);
  const fl = useMemo(() => std("#b57a48", 0.5), []), ceil = useMemo(() => std("#f3e4c8", 0.9), []);

  w.color.set("#ffffff").lerp(new THREE.Color("#3b3438"), soot * 0.86); fl.color.set("#b57a48").lerp(new THREE.Color("#3a2c28"), soot * 0.8); fl.roughness = lerp(0.5, 0.22, Math.max(fire * 0.8, soot * 0.6)); ceil.color.set("#f3e4c8").lerp(new THREE.Color("#241f22"), soot * 0.9);
  const skyT = useMemo(() => canvas(16, 128, (x) => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); x.fillStyle = g; x.fillRect(0, 0, 16, 128); }), [sky[0], sky[1]]);
  const WW = 0.94, WH = 0.98, y0 = WINP[1] - WH / 2, y1 = WINP[1] + WH / 2, uv = (px: number, py: number, sx: number, sy: number) => { const g = new THREE.PlaneGeometry(sx, sy); const a = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < 4; i++) a.setXY(i, (px + (a.getX(i) - 0.5) * sx) / 1.1, (py + (a.getY(i) - 0.5) * sy) / 1.1); return g; };
  const walls = useMemo(() => ([[-3 - WW / 2 + STX, 2, 6, 4], [3 + WW / 2 + STX, 2, 6, 4], [STX, y0 / 2, WW, y0], [STX, (y1 + 4) / 2, WW, 4 - y1]] as const).map(([x, y, a, b]) => ({ g: uv(x, y, a, b), p: [x, y, WALLZ] as V3 })), []);
  const char = soot > 0.5;
  return (
    <>
      <color attach="background" args={[day > 0.5 ? "#4a5a50" : "#0a0a18"]} />
      <RoomLight k={lerp(0.05, 0.3, day) + 0.05 * soot} />
      <hemisphereLight args={[day > 0.5 ? "#fff4e2" : "#5a78c8", day > 0.5 ? "#b07a4c" : "#3a2030", lerp(0.34, 0.95, day)]} />
      <Sun target={[0, 0.8, -0.2]} dir={[-0.5, 1.05, 1]} size={4} dist={14} color={day > 0.5 ? "#ffefd2" : "#7a9cff"} intensity={lerp(0.55, 2.2, day)} />
      {walls.map((q, i) => <mesh key={i} geometry={q.g} material={w} position={q.p} receiveShadow />)}
      <mesh geometry={BOX} material={char ? R.char : R.white} position={[0, 0.09, WALLZ + 0.02]} scale={[12, 0.18, 0.05]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={fl} receiveShadow><planeGeometry args={[12, 12]} /></mesh>
      {Array.from({ length: 19 }).map((_, i) => <mesh key={i} geometry={BOX} position={[-3.6 + i * 0.4, 0.002, 0]} scale={[0.012, 0.004, 12]}><meshStandardMaterial color={char ? "#1a1213" : "#8a5730"} /></mesh>)}
      <mesh position={[0, 3.62, 0]} rotation={[Math.PI / 2, 0, 0]} material={ceil}><planeGeometry args={[12, 8]} /></mesh>
      {[-1.2, -0.2, 0.8].map((z, i) => <mesh key={z} geometry={G.beam} material={char ? R.char : R.beam} position={[0, 3.42, z]} rotation={[0, 0, char && i === 1 ? 0.14 : 0]} castShadow />)}
      {/* rug */}
      {!char && <><mesh position={[0.05, 0.012, 0.25]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[1.15, 64]} /><meshStandardMaterial color="#e8604c" roughness={0.95} /></mesh><mesh position={[0.05, 0.016, 0.25]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><ringGeometry args={[0.88, 0.99, 64]} /><meshStandardMaterial color="#ffe8c4" roughness={0.95} /></mesh></>}
      {/* window: a real hole with two panes */}
      <mesh position={[WINP[0], WINP[1] + 0.1, WALLZ - 0.9]}><planeGeometry args={[4.4, 3.4]} /><meshBasicMaterial map={skyT} toneMapped={false} /></mesh>
      {stars > 0.01 && Array.from({ length: 26 }).map((_, i) => <mesh key={i} geometry={BALL} position={[WINP[0] - 0.8 + 1.6 * hash(i * 3), WINP[1] - 0.2 + 0.9 * hash(i * 7), WALLZ - 0.88]} scale={0.006 + 0.006 * hash(i)}><meshBasicMaterial color="#dfe9ff" toneMapped={false} transparent opacity={stars * (0.6 + 0.4 * Math.sin(t * 3 + i))} /></mesh>)}
      {[[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b], i) => <mesh key={i} geometry={BOX} material={char ? R.char : fire > 0.4 ? R.scorch : R.white} position={[WINP[0] + a * (WW / 2 + 0.03), WINP[1] + b * (WH / 2 + 0.03), WALLZ + 0.02]} scale={a ? [0.09, WH + 0.15, 0.16] : [WW + 0.15, 0.09, b < 0 ? 0.26 : 0.16]} castShadow />)}
      {[-1, 1].map((s) => <group key={s} position={[WINP[0] + s * WW / 2, WINP[1], WALLZ + 0.04]} rotation={[0, s * open * (s > 0 ? 1 : 0.9), 0]}><group position={[-s * WW / 4, 0, 0]}>{[[-1, 0], [1, 0], [0, -1], [0, 1], [0, 0.02]].map(([a, b], i) => <mesh key={i} geometry={BOX} material={char ? R.char : fire > 0.4 ? R.scorch : R.white} position={[a * (WW / 4 - 0.02), b * (WH / 2 - 0.02), 0]} scale={a ? [0.04, WH, 0.035] : [WW / 2, 0.04, 0.035]} castShadow />)}<mesh><planeGeometry args={[WW / 2, WH]} /><meshPhysicalMaterial color="#bfe2ff" transparent opacity={0.13} roughness={0.05} clearcoat={1} side={THREE.DoubleSide} depthWrite={false} /></mesh></group></group>)}
      {!char && [-1, 1].map((s) => <group key={`c${s}`} position={[WINP[0] + s * (WW / 2 + 0.14), WINP[1] + 0.03, WALLZ + 0.1]}>{[0, 1, 2].map((i) => <mesh key={i} geometry={CYL} position={[(i - 1) * 0.075, 0, 0.02 * Math.sin(i * 2 + t)]} scale={[0.05, 1.28, 0.045]} castShadow><meshStandardMaterial color="#ffcf4d" roughness={0.9} /></mesh>)}</group>)}
      {/* door */}
      <group position={[DOORX, 0, WALLZ]}>
        {[-1, 1].map((s) => <mesh key={s} geometry={BOX} material={char ? R.char : R.white} position={[s * 0.49, 0.93, 0.03]} scale={[0.1, 1.86, 0.14]} castShadow />)}<mesh geometry={BOX} material={char ? R.char : R.white} position={[0, 1.84, 0.03]} scale={[1.12, 0.12, 0.16]} castShadow />
        {doorOpen > 0.02 && <><mesh geometry={BOX} position={[0, 0.9, 0.01]} scale={[0.9, 1.78, 0.02]}><meshBasicMaterial color="#a9dcff" /></mesh><mesh geometry={BOX} position={[0, 0.3, 0.014]} scale={[0.9, 0.6, 0.02]}><meshBasicMaterial color="#efd9ae" /></mesh><mesh geometry={BALL} position={[0.24, 0.78, 0.02]} scale={[0.26, 0.3, 0.004]}><meshBasicMaterial color="#6cc24f" /></mesh></>}
        <group position={[-0.43, 0, 0.05]} rotation={[0, -doorOpen, 0]}><group position={[0.43, 0.88, 0]}><mesh geometry={G.doorG} material={char ? R.char : R.door} castShadow receiveShadow />{[[-0.19, 0.4], [0.19, 0.4], [-0.19, -0.35], [0.19, -0.35]].map(([x, y], i) => <mesh key={i} geometry={G.pan} material={char ? R.char : R.doorD} position={[x, y, 0.045]} />)}<mesh geometry={BALL} material={R.brass} position={[0.35, 0, 0.08]} scale={0.045} castShadow /></group></group>
      </group>
      {/* stove */}
      <group position={[STX, 0, WALLZ + 0.36]}>
        <mesh geometry={G.stove} material={char ? R.sooty : R.enam} position={[0, HOB / 2, 0]} castShadow receiveShadow /><mesh geometry={G.oven} material={R.iron} position={[0, 0.26, 0.275]} /><mesh geometry={CYL} material={R.brass} position={[0, 0.45, 0.33]} rotation={[0, 0, Math.PI / 2]} scale={[0.012, 0.44, 0.012]} />
        {[-0.2, -0.07, 0.07, 0.2].map((x) => <mesh key={x} geometry={CYL} material={R.iron} position={[x, 0.53, 0.285]} rotation={[Math.PI / 2, 0, 0]} scale={[0.026, 0.03, 0.026]} />)}
        <mesh geometry={BOX} material={R.iron} position={[0, HOB + 0.012, 0]} scale={[0.6, 0.02, 0.5]} />{[0, 1, 2, 3].map((i) => <mesh key={i} geometry={BOX} material={R.iron} position={[0.0, HOB + 0.036, 0.06]} rotation={[0, i * 0.785, 0]} scale={[0.34, 0.018, 0.018]} />)}
        {gas > 0.02 && <>{Array.from({ length: 14 }).map((_, i) => { const a = (i / 14) * 6.2832, h = 0.05 * gas * (0.85 + 0.25 * Math.sin(t * 19 + i * 2.3)); return <mesh key={i} position={[0.115 * Math.cos(a), HOB + 0.024 + h / 2, 0.06 + 0.115 * Math.sin(a)]}><coneGeometry args={[0.013, h, 8]} /><meshBasicMaterial color={new THREE.Color(0.35, 1.0, 3.2)} toneMapped={false} transparent opacity={0.9} /></mesh>; })}<pointLight position={[0, HOB + 0.1, 0.3]} color="#5aa0ff" intensity={0.7 * gas} distance={1.6} /></>}
      </group>
      {kettle && <Kettle at={KAT} />}
      {/* fireplace and chimney breast */}
      <group position={[FPX, 0, WALLZ + 0.16]}>
        <mesh geometry={BOX} position={[0, 1.9, -0.04]} scale={[1.08, 3.8, 0.3]} receiveShadow><meshStandardMaterial color={char ? "#1f1b1d" : "#7a6a60"} roughness={1} /></mesh>
        {Array.from({ length: 21 }).map((_, r) => Array.from({ length: 5 }).map((_, c) => { const x = (c - 2) * 0.265 + (r % 2 ? 0.066 : -0.066), y = 0.085 + r * 0.165; if ((Math.abs(x) < 0.32 && y < 0.8) || Math.abs(x) > 0.56) return null; return <mesh key={`${r}${c}`} geometry={G.brick} material={char ? R.char : R.brick[Math.floor(hash(r * 7 + c) * 3)]} position={[x, y, 0]} castShadow receiveShadow />; }))}
        <mesh geometry={BOX} material={R.hole} position={[0, 0.4, 0.19]} scale={[0.62, 0.8, 0.04]} />
        <mesh geometry={BOX} material={char ? R.char : R.mantel} position={[0, 0.98, 0.1]} scale={[1.36, 0.1, 0.56]} castShadow />
        {!char && [[-0.42, 0.16, "#ffd23f"], [0.36, 0.22, "#3fb8ff"], [0.12, 0.13, "#ff8fa3"]].map(([x, h, c], i) => <mesh key={i} geometry={BOX} position={[x as number, 1.03 + (h as number) / 2, 0.12]} rotation={[-0.08, 0.1 * (i - 1), 0]} scale={[(h as number) * 0.8, h as number, 0.03]} castShadow><meshStandardMaterial color={c as string} roughness={0.6} /></mesh>)}
      </group>
      {children}
    </>
  );
};

/* ---------- the fire ---------- */
export type Blaze = { x: number; z: number; w: number; h: number; s: number };
export const WALL: Blaze[] = [[-1.5, -1.12, 0.78, 2.1, 1], [-0.98, -1.2, 0.8, 2.45, 7], [-0.46, -1.25, 0.76, 2.1, 13], [0.08, -1.25, 0.8, 2.4, 19], [0.62, -1.2, 0.78, 2.15, 29], [1.16, -1.12, 0.8, 2.45, 37], [1.65, -1.05, 0.74, 2.1, 43]].map(([x, z, w, h, s]) => ({ x, z, w, h, s }));
/** `k` how alive each blaze is; `mirror` also draws the reflection under a wet floor */
/* flames: a noise shader on a card, several cards deep. Colours go far past 1 so the bloom catches them */
const flameM = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: 0 }, hot: { value: 1 } },
  vertexShader: "attribute vec4 fd; varying vec2 u; varying vec4 f; void main(){ u=uv; f=fd; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0); }",
  fragmentShader: `uniform float t,hot; varying vec2 u; varying vec4 f;
  float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n(vec2 p){ vec2 i=floor(p),g=fract(p); g=g*g*(3.0-2.0*g); return mix(mix(h(i),h(i+vec2(1.0,0.0)),g.x),mix(h(i+vec2(0.0,1.0)),h(i+vec2(1.0,1.0)),g.x),g.y); }
  float fb(vec2 p){ return 0.5*n(p)+0.27*n(p*2.1+7.0)+0.15*n(p*4.3+3.0)+0.08*n(p*8.7); }
  void main(){
    float T=t*f.y+f.x*17.0, y=u.y; vec2 q=vec2((u.x-0.5)*2.0,y);
    float a=fb(vec2(q.x*1.7+f.x*9.0,y*1.5-T*1.5)), b=fb(vec2(q.x*3.4-f.x*5.0,y*2.6-T*2.4));
    q.x+=(a-0.5)*1.5*y+0.10*sin(T*3.0+y*5.0)*y;
    float w=0.74*pow(max(0.0,1.0-y),0.62)*smoothstep(-0.03,0.13,y+0.05);
    float d=w-abs(q.x)-(b-0.42)*0.75*smoothstep(0.05,0.75,y)-(1.0-f.z)*0.9*y;
    float o=smoothstep(0.0,0.07,d)*smoothstep(1.0,0.86,y); if(o<0.004) discard;
    float c=clamp(d*1.75+(a-0.45)*0.7+0.22*(1.0-y),0.0,1.0);
    vec3 col=mix(vec3(0.95,0.06,0.01),vec3(1.75,0.30,0.02),smoothstep(0.05,0.36,c)); col=mix(col,vec3(2.1,0.72,0.05),smoothstep(0.36,0.72,c)); col=mix(col,vec3(2.6,1.45,0.26),smoothstep(0.82,1.2,c));
    o*=f.w; gl_FragColor=vec4(col*hot*o,o*0.9);
    #include <colorspace_fragment>
  }` });
const FLAT = new THREE.Matrix4().makeRotationX(Math.PI / 2);
export const FireWall: React.FC<{ t: number; list: Blaze[]; k: (b: Blaze, i: number) => number; mirror?: boolean; n?: number; hot?: number }> = ({ t, list, k, mirror = false, n = 4, hot = 0.85 }) => {
  const cards = Math.min(5, n), max = list.length * cards * (mirror ? 2 : 1);
  const { mesh, fd } = useMemo(() => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5, 0); const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute("fd", a); const m = new THREE.InstancedMesh(g, flameM(), max); m.frustumCulled = false; m.renderOrder = 2; return { mesh: m, fd: a }; }, [max]);
  const M = new THREE.Matrix4(); let c = 0;
  (mesh.material as THREE.ShaderMaterial).uniforms.t.value = t; (mesh.material as THREE.ShaderMaterial).uniforms.hot.value = hot;
  const rows = list.flatMap((b, i) => Array.from({ length: cards }).map((_, j) => ({ b, j, e: k(b, i) }))).sort((p, q) => p.b.z + 0.05 * p.j - q.b.z - 0.05 * q.j);
  for (const { b, j, e } of rows) for (const s of mirror ? [1, -1] : [1]) {
    const r = hash(b.s * 3 + j * 7), W = e < 0.02 ? 0 : b.w * (2.3 + 0.9 * r) * (0.5 + 0.5 * e), H = b.h * (0.82 + 0.5 * hash(b.s + j * 11)) * (0.15 + 0.85 * e) * 1.18;
    // the reflection is the same card laid flat on the wet floor, stretched towards the camera
    M.makeScale(W * (j % 2 ? 1 : -1), H * (s < 0 ? 0.95 : 1), 1); if (s < 0) M.premultiply(FLAT); M.setPosition(b.x + (r - 0.5) * b.w * 1.1 * (j ? 1 : 0), s < 0 ? 0.03 + 0.002 * j : 0.0, b.z - 0.1 + 0.05 * j);
    mesh.setMatrixAt(c, M); fd.setXYZW(c, hash(b.s * 1.7 + j * 3.1), 0.85 + 0.45 * hash(b.s + j), Math.min(1, 0.55 + 0.5 * e), s < 0 ? 0.13 : 1); c++;
  }
  mesh.count = c; mesh.instanceMatrix.needsUpdate = true; fd.needsUpdate = true;
  return <primitive object={mesh} />;
};
export const FireGlow: React.FC<{ t: number; at: V3; k: number; s?: number }> = ({ t, at, k, s = 1 }) => k < 0.02 ? null : (
  <>
    <pointLight position={at} color="#ff8a30" intensity={k * (9 + 1.3 * Math.sin(t * 13) + 0.9 * Math.sin(t * 23 + 1))} distance={6.5} decay={1.6} />
    <Glow at={[at[0], at[1], at[2] - 0.3]} s={4.2 * s} color="#ff7a24" k={k * (0.3 + 0.03 * Math.sin(t * 17))} />
  </>
);
export const smokeAt = (t: number, k: number, y = 2.75, z = -0.5): Wisp[] => Array.from({ length: 18 }).map((_, i) => ({ p: [-1.7 + 0.2 * i + 0.14 * Math.sin(t * 0.7 + i), y + 0.2 * Math.sin(t * 0.9 + i * 2) + 0.35 * hash(i * 7), z + 0.5 * hash(i)] as V3, s: 1.5 * (0.7 + 0.5 * hash(i * 3)), o: 0.9 * k, r: i + 0.12 * t * (i % 2 ? 1 : -1) }));
