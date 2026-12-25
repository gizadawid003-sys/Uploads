/* One long fall. Everything is placed relative to him, and the camera falls with him. */
import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Exposure } from "../core/rig";
import { V3, bump, clamp01, hash, lerp, lerpV, smooth } from "../kit";
import { Glow } from "../kit/fx";
import { Look } from "../kit/look";
import { add3, handheld, hit, ring, spring01, wobble } from "../kit/motion";
import { Bod, Fruit, into } from "../float/people";
import { Clouds, Pf, heap } from "../float/world";
import { Umbrella } from "../cloud/world";
import { AWAY, B, BED, CARE, CATCH, CREAK, DIVE, FACE, FWOOMP, GRAB, HOOK, JELLY, LETGO, MEET, RIP, ROOMS, Room, SAFE, SHUT, SKY, SKYY, SLAB, k01, pipY } from "./path";
import { Bed, BEDTOP, Bowl, FishPose } from "./fish";
import { Bedroom, DEF, Storey } from "./rooms";
import { BALL, BOX, Burst, Ring, Slab, Streaks, Wall } from "./shaft";

const PK = 1.12, BR = 0.4;
type Shot = { cam: CamK; shake: V3; body: React.ReactNode };
type G4 = [number, number, number, number];
/* ---------------- keyframes: smooth through every key, no dead stops ---------------- */
const curve = (t: number, K: number[][]): number[] => {
  if (t <= K[0][0]) return K[0].slice(1); const n = K.length - 1; if (t >= K[n][0]) return K[n].slice(1);
  let i = 0; while (t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[Math.max(0, i - 1)], q = K[Math.min(n, i + 2)], h = b[0] - a[0], u = (t - a[0]) / h;
  return a.slice(1).map((_, j) => { const d = j + 1, m0 = ((b[d] - p[d]) / (b[0] - p[0] || 1)) * h * (i ? 1 : 0.5), m1 = ((q[d] - a[d]) / (q[0] - a[0] || 1)) * h; const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[d] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * b[d] + (u3 - u2) * m1; });
};
type CamK = { pos: V3; look: V3; fov: number; roll: number };
const Rig: React.FC<{ c: CamK; shake: V3 }> = ({ c, shake: s }) => { const cam = useThree((x) => x.camera) as THREE.PerspectiveCamera; useLayoutEffect(() => { cam.position.set(c.pos[0] + s[0], c.pos[1] + s[1], c.pos[2]); cam.up.set(0, 1, 0); cam.lookAt(c.look[0] + s[0], c.look[1] + s[1], c.look[2]); cam.rotateZ(c.roll); cam.fov = c.fov; cam.near = 0.08; cam.far = 900; cam.updateProjectionMatrix(); }); return null; };
const envs = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
const Env: React.FC<{ k: number }> = ({ k }) => { const { gl, scene } = useThree(); useLayoutEffect(() => { let e = envs.get(gl); if (!e) { const p = new THREE.PMREMGenerator(gl); e = p.fromScene(new RoomEnvironment(), 0.04).texture; p.dispose(); envs.set(gl, e); } scene.environment = e; scene.environmentIntensity = k; }); return null; };
const Key: React.FC<{ at: V3; dir: V3; color: string; k: number; size?: number }> = ({ at, dir, color, k, size = 5.4 }) => {
  const l = useMemo(() => { const q = new THREE.DirectionalLight(); q.castShadow = true; q.shadow.mapSize.set(2048, 2048); return q; }, []);
  useLayoutEffect(() => { const d = new THREE.Vector3(...dir).normalize().multiplyScalar(18), y = Math.round(at[1] * 40) / 40; l.color.set(color); l.intensity = k; l.position.set(at[0] + d.x, y + d.y, at[2] + d.z); l.target.position.set(at[0], y, at[2]); l.target.updateMatrixWorld(); const c = l.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 1; c.far = 40; c.updateProjectionMatrix(); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; });
  return <><primitive object={l} /><primitive object={l.target} /></>;
};
const mixC = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k)).getHexString()}`;

/* ==================== the building ==================== */
const HITS = [...ROOMS.map((r) => r.t1), JELLY];
const since = (t: number, L = HITS) => { let b = -9; for (const h of L) if (h <= t && h > b) b = h; return t - b; };
const kick = (t: number, k = 1, L = HITS): V3 => { const s = since(t, L); return s > 0.6 ? [0, 0, 0] : [k * 0.05 * ring(s, 9, 9), k * 0.16 * ring(s, 6.5, 8), 0]; };
const PB = ROOMS[6], pb = (u: number) => lerp(PB.t0, PB.t1, u);
/** where he is sideways, and how he tumbles */
const PX = [[0, 0], [1.2, -0.05], [2.34, 0], [2.9, -0.15], [3.6, 0.1], [4.4, 0], [5.0, 0.2], [5.6, 0.15], [6.1, 0], [6.8, -0.1], [7.9, 0], [JELLY, 0], [9.3, -0.2], [9.84, 0], [10.6, 0.15], [11.2, 0], [pb(0.375), 1.05], [pb(0.5625), -1.05], [pb(0.75), 1.05], [pb(0.9), -0.75], [pb(1.02), 0], [12.7, 0.12], [13.13, 0], [15.47, 0]];
const px = (t: number) => curve(t, PX)[0];
const flip = (t: number, a: number, b: number) => 2 * Math.PI * smooth(clamp01((t - a) / (b - a)));
const spinOf = (t: number): Partial<Bod> => ({
  rx: -flip(t, 4.72, 5.5) + flip(t, JELLY + 0.08, JELLY + 0.72) + 0.12 * Math.sin(t * 3.1),
  ry: 0.22 * Math.sin(t * 2.3 + 0.4),
  rz: 0.16 * Math.sin(t * 4.1 + 0.3) + flip(t, pb(0.375), pb(0.5625)) - flip(t, pb(0.58), pb(0.75)) + flip(t, 12.3, 12.95),
});
const pipB = (t: number): Bod => ({ c: [px(t), pipY(t), 0], k: PK, ...spinOf(t) });
/** the bowl, relative to him. Three times he has her */
const HELD: [number, number][] = [[3.2, 4.33], [6.75, 8.02], [10.1, 11.3]];
const BP = [[0, 0.78, 0.42, 0.5], [0.7, 0.95, 0.05, 0.45], [1.5, 0.82, 0.3, 0.5], [2.34, 0.7, -0.15, 0.4], [2.62, 0.75, 0.75, 0.4], [3.0, 0.5, 0.35, 0.6], [3.2, 0.08, -0.4, 0.72], [4.33, 0.08, -0.4, 0.72], [4.6, -0.35, 1.05, 0.5], [5.0, -1.0, 0.55, 0.35], [5.5, -1.05, 0.05, 0.35], [6.09, -0.75, 0.75, 0.3], [6.5, -0.6, 0.25, 0.55], [6.75, 0.05, -0.4, 0.72], [8.02, 0.05, -0.4, 0.72], [8.3, 0.5, 0.95, 0.5], [JELLY, 0.95, 0.75, 0.3], [9.2, 0.95, -0.35, 0.4], [9.84, 0.75, 0.55, 0.4], [10.1, 0.05, -0.4, 0.72], [11.3, 0.05, -0.4, 0.72], [11.42, 0.1, 0.55, 0.6], [pb(0.375), -1.75, 0.35, 0.3], [pb(0.5625), 1.75, 0.45, 0.3], [pb(0.75), -1.75, 0.35, 0.3], [pb(0.9), 1.5, 0.5, 0.3], [12.35, -0.7, 0.55, 0.45], [12.85, -0.4, 0.95, 0.4], [13.35, 0.42, 0.95, 0.4], [13.82, -0.42, 0.95, 0.4], [14.3, 0.42, 0.95, 0.4], [14.7, 0.85, 0.5, 0.4], [15.0, 0.7, 0.8, 0.35], [15.47, 0.8, 0.95, 0.3]];
const held = (t: number) => Math.max(...HELD.map(([a, b]) => k01(t, a - 0.05, a + 0.02) * (1 - k01(t, b, b + 0.06))));
const bowlAt = (t: number): V3 => { const q = curve(t, BP); return [px(t) + q[0], pipY(t) + q[1], q[2]]; };
const bowlRot = (t: number, h: number): V3 => [(1 - h) * 0.5 * Math.sin(t * 5.2), 0, (1 - h) * (0.45 * Math.sin(t * 4.4 + 0.6)) + 0.1 * h * Math.sin(t * 9)];
/** arms: both round the bowl, or the near one stretching for it */
const arms = (b: Bod, w: V3, h: number, R = BR): { handL?: G4; handR?: G4 } => {
  const l = into([w[0] - R * 0.98, w[1] - 0.06, w[2] + 0.12], b), r = into([w[0] + R * 0.98, w[1] - 0.06, w[2] + 0.12], b); if (h > 0.5) return { handL: [...l, 1], handR: [...r, 1] };
  const c = into(w, b), d = new THREE.Vector3(...c), n = d.length(), m = d.clone().multiplyScalar(Math.min(1.02, n - 0.42) / n); return c[0] > 0 ? { handR: [m.x, m.y, m.z, 1] } : { handL: [m.x, m.y, m.z, 1] };
};
const CK = [
  // t, x, y, z, look x, y, z, fov, roll
  [0, 0.3, -0.12, 2.75, 0.32, 0.12, 0, 60, 0.03], [0.9, -0.5, 0.35, 3.3, 0.3, 0.0, 0, 66, -0.02], [1.8, -0.95, 1.25, 3.6, 0.15, -0.55, 0, 73, -0.07],
  [2.55, 0.1, 2.3, 3.1, 0.05, -1.1, -0.2, 78, 0.06], [3.2, 0.35, 0.35, 2.75, 0.05, -0.05, 0, 60, 0.03], [3.9, 0.8, 0.45, 3.1, 0, -0.1, 0, 70, 0.07], [4.25, 0.5, 0.75, 3.2, 0, -0.2, 0, 73, 0.04],
  [4.72, -0.5, -1.35, 3.2, -0.2, 0.45, 0, 76, -0.08], [5.3, -1.1, 0.2, 3.5, -0.4, 0.15, 0, 70, 0.04], [6.0, 0.3, 1.6, 3.6, -0.2, -0.6, -0.3, 76, 0.07],
  [6.55, 0.9, 0.3, 3.7, -0.1, 0.2, -0.2, 70, -0.04], [7.0, 0.4, 0.05, 2.6, 0.05, -0.12, 0, 60, 0.02], [7.75, -0.9, 1.5, 3.5, 0, -0.65, -0.2, 76, -0.07],
  [8.35, 0.3, -1.2, 3.4, 0.2, 0.3, 0, 72, 0.06], [JELLY + 0.06, 0.1, 0.35, 3.1, 0.15, -0.2, 0, 68, 0], [9.4, -0.8, 0.6, 3.6, 0.15, 0, 0, 72, -0.09],
  [10.1, 0.2, 0.15, 2.7, 0.05, -0.1, 0, 60, 0.03], [10.75, 1.1, 1.0, 3.3, 0, -0.35, 0, 72, 0.08], [11.35, 0.2, 0.5, 4.2, 0, 0, 0, 72, 0],
  [12.0, -0.2, 0.0, 4.2, 0, 0, 0, 72, -0.03], [12.65, 0.1, 0.1, 3.5, 0.34, 0.05, -0.6, 73, 0.05], [13.35, 0.0, 0.2, 3.5, -0.34, 0.05, -0.6, 75, -0.05], [13.82, -0.1, 0.2, 3.5, 0.34, 0.05, -0.6, 75, 0.05], [14.3, 0.1, 0.2, 3.5, -0.34, 0.05, -0.6, 75, -0.05], [14.8, -0.5, 0.5, 3.5, 0.1, 0, -0.5, 74, 0.05], [15.3, 0.2, 0.35, 3.6, 0.1, 0.05, -0.4, 76, 0], [15.5, 0.25, 0.3, 3.6, 0.1, 0.1, 0, 78, 0],
  [15.85, 0.4, -2.2, 3.5, 0.1, 0.45, 0, 80, 0.05], [16.4, -0.5, -0.3, 3.7, -0.1, 0.15, 0, 66, 0], [FWOOMP, -0.35, 0.1, 3.7, -0.1, 0.35, 0, 64, 0.02], [FWOOMP + 0.3, -0.2, -0.6, 4.2, 0, 0.55, 0, 66, 0], [CATCH, 0.2, 0.25, 3.7, 0.15, 0.3, 0, 63, 0], [RIP - 0.05, 0.45, 0.2, 3.3, 0.15, 0.3, 0, 62, 0], [RIP + 0.32, 0.7, 0.2, 3.45, -0.05, 0.42, 0.1, 66, 0.07], [RIP + 0.85, 0.2, 0.18, 3.5, -0.02, 0.38, 0.1, 66, -0.06], [RIP + 1.25, 0.5, 0.15, 3.5, 0.25, 0.1, 0, 58, 0],
  [FACE, 0.42, 0.1, 3.55, 0.34, -0.02, 0, 52, 0], [HOOK - 0.1, 0.4, 0.08, 3.1, 0.36, -0.04, 0, 52, 0], [HOOK + 0.5, 0.1, -0.1, 4.0, -0.05, -0.15, 0, 58, 0], [LETGO, 0.25, 0.05, 3.7, -0.08, -0.4, 0, 56, 0],
];
const camAt = (t: number, base: V3): CamK => { const q = curve(t, CK), x = 0.55 * base[0]; return { pos: [q[0] + x, q[1] + base[1], q[2]], look: [q[3] + x, q[4] + base[1], q[5]], fov: q[6], roll: q[7] }; };

const Ballroom: React.FC<{ t: number }> = ({ t }) => {
  const b = pipB(t), w = bowlAt(t), h = held(t), s = since(t), i = Math.max(0, ROOMS.findIndex((r) => t < r.t1)), out = t >= SKY, r = out ? ROOMS[ROOMS.length - 1] : ROOMS[i], prev = ROOMS[i - 1], v = (pipY(t - 0.01) - pipY(t + 0.01)) / 0.02;
  const kc = clamp01((t - r.t0) / 0.1), L = DEF[r.name], P = prev ? DEF[prev.name] : DEF.bed, light = mixC(P.light, L.light, kc), sky = mixC(P.sky, L.sky, kc), dark = r.name === "disco" || r.name === "pinball" || r.name === "moon";
  const jel = hit(t - JELLY + 0.02, 0.5) * (t > JELLY - 0.02 ? 1 : 0), sq = clamp01((JELLY + 0.12 - t) / 0.12) * (t > JELLY ? 1 : 0) + 0.35 * ring(t - JELLY, 5, 4), d = Math.sign(w[0] - b.c[0]), pre = Math.min(...ROOMS.map((q) => (q.t1 > t ? q.t1 - t : 9))), brace = clamp01(1 - pre / 0.12);
  const fish: FishPose = { fear: 1 - h, joy: h, open: (1 - h) * (0.55 + 0.45 * Math.sin(t * 13)), look: h > 0.5 ? [0, 0.6] : [-0.8 * d, 0], wag: 1.2, shades: t > ROOMS[1].t0 + 0.25 && t < ROOMS[1].t1 + 0.05 };
  return (
    <>
      <hemisphereLight args={[sky, "#c79a80", dark ? 0.8 : 0.62]} /><Key at={[0, b.c[1], -0.8]} dir={[-0.55, 0.62, 1]} color={light} k={dark ? 1.7 : 1.75} /><directionalLight position={[4, b.c[1] - 6, 6]} color={sky} intensity={0.5} />
      {t < 2.2 && <group position={[0, 0, 0]}><Wall id="bed" y={0} h={6.4} paint={DEF.bed.paint} glow={0.06} /><Bedroom t={t} b={t + 0.12} /><Slab y={0} a={t + 0.13} m={DEF.bed.floor} v={3.2} /><Burst a={t + 0.12} at={[0, 0.1, 0]} kind="chip" colors={["#c98a52", "#a86c3c", "#e0a86c"]} s={0.13} n={70} v={3} /><Burst a={t + 0.12} at={[0, 0.3, 0]} kind="page" colors={["#fff3e2", "#ff6a5f", "#ffcf3f", "#2f6fe0"]} s={0.12} n={22} v={2.4} seed={9} /></group>}
      {t > SKY - 0.6 && <><group position={[0, skyO(SKY), 0]}><Dome z="#2374e0" h="#bfe4ff" n="#4f9be6" /></group><Clouds t={t} list={CL} lit="#ffffff" shade="#a9c8f0" light={[-0.4, 0.8]} max={420} near={[1.2, 6]} /></>}
      {ROOMS.filter((q) => b.c[1] > q.y - 9.5 && b.c[1] < q.top + 8.5).map((q: Room) => <Storey key={q.i} r={q} t={t} pip={b.c} v={v} sq={q.name === "candy" ? sq : 0} />)}
      {ROOMS.map((q) => <Ring key={q.i} a={t - q.t1} y={q.y} color={DEF[q.name].ring} />)}
      <Fruit t={t} b={b} blinks={false} pose={{ squash: 1 + 0.05 * Math.sin(t * 17) * (1 - h) + (t < SKY ? 0.3 * ring(s, 5, 7) : 0) - 0.22 * jel - 0.12 * brace, mouth: h > 0.5 ? 0.75 + 0.2 * Math.sin(t * 8) : 0.7 + 0.3 * Math.sin(t * 6.3), fear: (1 - h) * 0.75, lookX: 0.75 * d * (1 - h), lookY: h > 0.5 ? -0.55 : clamp01((w[1] - b.c[1]) * 1.1) - 0.2, blink: 0.95 * hit(s, 0.1) * (t < SKY ? 1 : 0), pedal: 0.95 * (1 - 0.5 * h), flail: h > 0.5 ? 0 : 1, spread: 0.75 * (1 - h), phase: t * 60, flutter: 1, tuck: 0.3 * brace, ...arms(b, w, h) }} />
      <Bowl t={t} at={w} rot={bowlRot(t, h)} R={BR} blobs={(1 - h) * (0.35 + 0.35 * Math.abs(Math.sin(t * 2.7)))} slosh={0.12 + 0.25 * hit(s, 0.4)} fish={{ ...fish, rot: [0, lerp(-0.45 * d, 0, h), 0], at: [0, h > 0.5 ? 0.02 : 0.06 * Math.sin(t * 9), 0.12] }} />
      <Burst a={t - 3.2} at={add3(w, [0, 0.35, 0])} kind="star" colors={["#ffe23f", "#ffffff"]} s={0.07} n={16} v={1.5} life={0.5} up={1.5} spread={1.4} /><Burst a={t - 6.75} at={add3(w, [0, 0.35, 0])} kind="star" colors={["#ffe23f", "#ffffff"]} s={0.07} n={16} v={1.5} life={0.5} up={1.5} spread={1.4} /><Burst a={t - 10.1} at={add3(w, [0, 0.35, 0])} kind="star" colors={["#ffe23f", "#ffffff"]} s={0.07} n={20} v={1.5} life={0.5} up={1.5} spread={1.4} />
      <Streaks t={t} y={b.c[1]} k={clamp01((v - 3.5) / 9)} v={v * 0.9} />
    </>
  );
};

/* ==================== the open sky ==================== */
/* speed table: hard fall, umbrella, too heavy, then only the fish */
const N = 240, T0 = SKY, YT: number[] = [SKYY + SLAB]; const vel = (t: number) => (t < FWOOMP ? 15 : t < SHUT + 0.02 ? 14 * Math.exp(-(t - FWOOMP) / 0.075) + 0.9 + 4.6 * k01(t, RIP, RIP + 0.7) * (1 - k01(t, LETGO, LETGO + 0.3)) - 0.4 * k01(t, LETGO, LETGO + 0.5) : 0.2);
for (let i = 1; i < (DIVE + 1 - T0) * N; i++) YT.push(YT[i - 1] - vel(T0 + i / N) / N);
const skyO = (t: number) => { const q = Math.max(0, (t - T0) * N), i = Math.min(YT.length - 2, Math.floor(q)); return lerp(YT[i], YT[i + 1], q - i); };
const HAND: V3 = [-0.34, 0.86, 0.22], US = 1.7;
const YB = skyO(LETGO); // where the quiet happens
const CL: Pf[] = [...Array.from({ length: 26 }).flatMap((_, i) => { const a = 1.9 + 2.5 * hash(i * 3) + (i % 4 === 0 ? 3.14 : 0), R = 9 + 26 * hash(i * 7); return heap([R * Math.sin(a), SKYY - 2 - 40 * hash(i * 5), R * Math.cos(a) - 3], 2.2 + 0.13 * R, i * 9, 7, 0.95); }), ...Array.from({ length: 40 }).flatMap((_, i) => { const a = i * 2.4, R = 3 + 60 * Math.sqrt((i + 0.5) / 40); return heap([R * Math.sin(a), YB - 26 - 0.04 * R + 5 * hash(i), R * Math.cos(a)], 8 + 0.12 * R, i * 13 + 400, 4, 0.95); })];
const domeM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { z: { value: new THREE.Color() }, h: { value: new THREE.Color() }, n: { value: new THREE.Color() } }, vertexShader: "varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }", fragmentShader: "uniform vec3 z,h,n; varying vec3 v; void main(){ float y=normalize(v).y; vec3 c=y>0.0?mix(h,z,pow(y,0.62)):mix(h,n,pow(min(1.0,-y*1.15),0.7)); gl_FragColor=vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
const domeG = new THREE.SphereGeometry(600, 32, 24);
const Dome: React.FC<{ z: string; h: string; n: string }> = ({ z, h, n }) => { useLayoutEffect(() => { domeM.uniforms.z.value.set(z); domeM.uniforms.h.value.set(h); domeM.uniforms.n.value.set(n); }); return <mesh geometry={domeG} material={domeM} frustumCulled={false} renderOrder={-5} />; };
const SkySet: React.FC<{ t: number; at: V3; list?: Pf[]; gold?: number }> = ({ t, at, list = CL, gold = 0 }) => (
  <>
    <group position={at}><Dome z={mixC("#2374e0", "#3b63cf", gold)} h={mixC("#bfe4ff", "#ffc79c", gold)} n={mixC("#4f9be6", "#b07cc0", gold)} /><Glow at={[-70, 95, -310]} s={240} color="#ffe6b8" k={0.55} /></group>
    <Clouds t={t} list={list} lit={mixC("#ffffff", "#fff0dc", gold)} shade={mixC("#a9c8f0", "#d8a4c4", gold)} light={[-0.4, 0.8]} max={420} near={[1.2, 6]} />
    <hemisphereLight args={["#cfe6ff", mixC("#ffffff", "#ffc9a8", gold), 0.8]} /><Key at={at} dir={[-0.5, 0.75, 0.75]} color={mixC("#fff6e6", "#ffe0b0", gold)} k={2.1} /><directionalLight position={[at[0] + 5, at[1] + 2, at[2] - 6]} color="#ffe6c4" intensity={1.3} />
  </>
);
const GustM = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55 });
/** the umbrella with ribs that give up one by one */
const Brolly: React.FC<{ t: number; at: V3; open: number; hurt: number; rz?: number }> = ({ t, at, open, hurt, rz = 0 }) => { const o = clamp01(open * (1 - 0.3 * hurt * Math.abs(Math.sin((t - RIP) * 9.6)))), eR = 0.93 * lerp(0.07, 0.62 * (0.4 + 0.6 * o), o), eY = 0.83 - lerp(0.78, 0.44, o) + 0.165 * lerp(1.12, 0.62, o); return (
  <group position={at} rotation={[0.05 * Math.sin(t * 31) * hurt, 0.3, rz + 0.05 * Math.sin(t * 27) * hurt]} scale={US}><Umbrella open={open * (1 - 0.3 * hurt * Math.abs(Math.sin((t - RIP) * 9.6)))} />{hurt > 0 && [[0.5, 0.1], [2.1, 0.32], [4.3, 0.52], [5.6, 0.72], [1.3, 0.9]].map(([a, d], i) => { const p = clamp01(spring01(t - RIP - d, 3.4, 0.25)) * Math.min(1, hurt * 3); return p < 0.02 ? null : <group key={i} rotation={[0, a, 0]}><group position={[0, eY, eR]} rotation={[lerp(2.3, 0.75, p), 0, 0]}><mesh material={ribM} position={[0, 0.09, 0]}><cylinderGeometry args={[0.011, 0.011, 0.26, 8]} /></mesh><mesh geometry={BALL} material={ribM} position={[0, 0.23, 0]} scale={0.026} /></group></group>; })}</group>
); };
const ribM = new THREE.MeshStandardMaterial({ color: "#d8dde8", metalness: 0.9, roughness: 0.3 });
/** how the rim hangs in the crook of the handle: bowl centre for a tilt */
const hung = (u: V3, z: number): V3 => { const j: V3 = [u[0] + 0.045 * US, u[1] - 0.158 * US, u[2]], rx = -0.659 * BR, ry = 0.752 * BR; return [j[0] - (rx * Math.cos(z) - ry * Math.sin(z)), j[1] - (rx * Math.sin(z) + ry * Math.cos(z)), j[2]]; };

const openShot = (t: number): Shot => {
  const O = skyO(t), W = (p: V3): V3 => [p[0], p[1] + O, p[2]], open = t < FWOOMP ? 0 : t < SHUT ? Math.min(1.25, spring01(t - FWOOMP, 3.2, 0.32)) : Math.max(0, 1 - (t - SHUT) / 0.09), hurt = k01(t, RIP, RIP + 0.35) * (1 - k01(t, LETGO + 0.05, LETGO + 0.4));
  const g = k01(t, GRAB - 0.16, GRAB), hk = k01(t, HOOK - 0.12, HOOK + 0.12), sw = 0.24 + 0.09 * Math.sin((t - HOOK) * 2.6) * Math.exp(-(t - HOOK) * 0.5) + 0.03 * Math.sin(t * 1.7), jerk = 0.42 * ring(t - FWOOMP, 1.9, 3.6);
  const u: V3 = lerpV(lerpV([-1.7, -1.3 + 1.5 * k01(t, SKY, GRAB), 0.3], [-0.75, 0.2, 0.55], g), HAND, k01(t, GRAB + 0.12, FWOOMP - 0.02)), uz = lerp(lerp(2.4 + 3 * (t - SKY), 0.5, g), 0.05 * Math.sin(t * 2.1), k01(t, GRAB + 0.1, FWOOMP));
  // the bowl: out of sight above him, thunk into his arm, lifted onto the handle
  const inArm: V3 = [0.84, -0.24, 0.32], cd = CATCH - t, fall = Math.max(0, cd), loose: V3 = t < FWOOMP ? [0.8 + 0.1 * Math.sin(t * 5), 0.95 + 3.6 * k01(t, SKY + 0.2, FWOOMP), 0.3] : [0.84, Math.min(4.5, -0.24 + 11 * fall), 0.32];
  const dip = -0.16 * Math.exp(-(t - CATCH) * 7) * Math.sin((t - CATCH) * 16) * (t > CATCH ? 1 : 0), hang = hung(u, sw), lift: V3 = [0.42, 0.42, 0.55], bw: V3 = t < CATCH ? loose : hk <= 0 ? add3(inArm, [0, dip, 0]) : hk < 1 ? (hk < 0.5 ? lerpV(inArm, lift, hk * 2) : lerpV(lift, hang, hk * 2 - 1)) : hang;
  const gone = Math.max(0, t - LETGO), slip = k01(t, HOOK + 0.02, HOOK + 0.42), under: V3 = [hang[0] + 0.02, hang[1] - BR - 0.93, hang[2] - 0.12], pc: V3 = lerpV([0, jerk + dip * 0.5, 0], under, slip), drop = 0.5 * 7 * gone * gone + 0.6 * gone, pw = W([pc[0] * (1 - 0.3 * clamp01(gone)), pc[1] - drop, pc[2]]);
  const b: Bod = { c: pw, k: PK, rz: t < FWOOMP ? 0.35 * Math.sin((t - SKY) * 5) * (1 - g) : 0.1 * Math.sin((t - FWOOMP) * 3.6) * Math.exp(-(t - FWOOMP) * 0.6), rx: -1.15 * k01(gone, 0.05, 0.45), ry: t < FACE ? 0 : 0.35 * k01(t, FACE - 0.1, FACE + 0.15) * (1 - slip) };
  const bowlW = W(bw), handW = W([u[0], u[1] + 0.05, u[2]]), hl = into(handW, b), under2 = into([bowlW[0], bowlW[1] - BR * 0.75, bowlW[2] + BR * 0.62], b), gripL = into([bowlW[0] - 0.24, bowlW[1] - BR * 0.72, bowlW[2] + 0.2], b), gripR = into([bowlW[0] + 0.24, bowlW[1] - BR * 0.72, bowlW[2] + 0.2], b);
  const wv = Math.sin(gone * 15) * 0.22, hands: { handL?: G4; handR?: G4 } = gone > 0 ? { handR: [0.62 + wv, 0.72, 0.35, 1], handL: [-0.72, 0.25, 0.2, 1] } : t < GRAB - 0.16 ? { handL: [-0.85, 0.15, 0.4, 1] } : { handL: slip > 0.05 ? [...lerpV(hl, gripL, slip), 1] : [...hl, 1], ...(t > CATCH - 0.04 ? { handR: [...lerpV(under2, gripR, slip), 1] as G4 } : t > FWOOMP ? { handR: [0.62, 0.1 + 0.05 * Math.sin(t * 9), 0.55, k01(t, FWOOMP + 0.25, FWOOMP + 0.5)] as G4 } : {}) };
  const talkE = k01(t, FACE - 0.05, FACE + 0.15), soft = k01(t, HOOK - 0.3, HOOK), after = k01(t, SAFE, SAFE + 0.4), care = t > CARE - 0.1, press = k01(t, LETGO - 0.05, LETGO + 0.12) * (1 - k01(t, CARE + 0.45, CARE + 0.65)), brave = k01(t, CARE + 0.62, CARE + 0.78), leap = bump(t, SHUT - 0.2, SHUT + 0.16, 0.12, 0.14);
  const lurch = [0.1, 0.32, 0.52, 0.72, 0.9].reduce((q, d) => q + 0.1 * ring(t - RIP - d, 4, 9), 0);
  const search = t > FWOOMP + 0.2 && t < CATCH ? Math.sin((t - FWOOMP - 0.2) * 13) : 0;
  const fp: FishPose & { at: V3; rot: V3 } = { at: [press * 0.06, lerp(0, -0.2, press) + 2.0 * leap, 0.1 + 0.24 * press], rot: [0.27 * press - 0.7 * leap, talkE * (1 - slip) * -0.95 + 0.12 * Math.sin(t * 1.4) * after, 0], fear: t < CATCH ? 1 : (0.55 * talkE + 0.45 * k01(t, HOOK, HOOK + 0.2)) * (1 - brave), joy: t > CATCH && t < RIP ? 1 : 0, open: gone > 0 && gone < 0.9 ? 0.7 + 0.3 * Math.sin(t * 14) : 0.1, look: press > 0.3 ? [0, -1.05] : talkE > 0.5 && slip < 0.5 ? [-0.6, 0.3] : [0, 0.2], brave, wag: gone > 0 && !care ? 0.45 : 1, blink: bump(t, CARE + 0.5, CARE + 0.68, 0.06, 0.07) };
  // the camera
  const cq = camAt(Math.min(t, LETGO), [0, O, 0]), kA = k01(t, LETGO - 0.1, LETGO + 0.42), topC: CamK = { pos: [hang[0] + 0.78, O + hang[1] + 1.12, hang[2] + 1.75], look: [hang[0] + 0.06, O + hang[1] - 1.15 - 0.35 * clamp01(gone), hang[2] - 0.2], fov: 68, roll: 0.05 };
  const s0 = k01(t, SAFE - 0.05, SAFE + 0.02), p2 = (t - SAFE) / 1.4, wide: CamK = { pos: [0.5 - 0.35 * p2, O + 0.45, 5.9 - 1.15 * p2], look: [0.02, O + 0.68 + 0.1 * p2, 0], fov: 46, roll: 0 }, p3 = t - CARE, close: CamK = { pos: [hang[0] + 0.12 - 0.05 * p3, O + hang[1] + 0.02, 2.05 - 0.16 * p3], look: [hang[0] + 0.02, O + hang[1] + 0.03 + 0.22 * leap, 0.2], fov: 46, roll: 0 };
  const mx = (a: CamK, c: CamK, k: number): CamK => ({ pos: lerpV(a.pos, c.pos, k), look: lerpV(a.look, c.look, k), fov: lerp(a.fov, c.fov, k), roll: lerp(a.roll, c.roll, k) }), fold: CamK = { pos: [0.12, O + 0.62, 5.6], look: [-0.05, O + 0.72, 0], fov: 46, roll: 0 }, cam = t < LETGO - 0.1 ? cq : s0 < 1 && t < SAFE ? mx(cq, topC, kA) : t < CARE ? wide : mx(close, fold, k01(t, SHUT - 0.16, SHUT + 0.02));
  const v = vel(t), jolt = add3([0, 0.2 * ring(t - FWOOMP, 7, 8), 0], [0, -0.1 * ring(t - CATCH, 8, 9), 0], [0.02 * hurt * wobble(t, 14, 3), 0.03 * hurt * wobble(t, 13, 5), 0], [0, lurch, 0], handheld(t, 0.012, 0.05));
  return { cam, shake: jolt, body: (
    <>
      <SkySet t={t} at={[0, O, 0]} gold={k01(t, FACE, SAFE)} />
      {t < SKY + 2 && ROOMS.slice(-3).map((q) => <Storey key={q.i} r={q} t={t} pip={pw} v={15} />)}
      <Ring a={t - SKY} y={SKYY + SLAB} />
      {gone < 2.2 && <Fruit t={t} b={b} blinks={t > CATCH} pose={{ squash: 1 + (t < FWOOMP ? 0.05 * Math.sin(t * 15) : 0.3 * ring(t - FWOOMP, 3, 4)) - 0.16 * ring(t - CATCH, 6, 7) + 0.07 * slip * (gone > 0 ? 0 : 1), mouth: t < GRAB ? 0.95 : t < CATCH ? 0.35 : t < RIP ? 0.75 : t < FACE ? 0.4 : gone > 0 ? 0.55 : lerp(0.12, 0.5, soft), fear: t < GRAB ? 0.9 : t > RIP && t < HOOK - 0.3 ? 0.75 : 0, lookX: t < GRAB ? -0.8 : search ? search * 0.9 : t < RIP ? 0.55 : t < FACE - 0.05 ? -0.4 : lerp(0.72, 0, slip), lookY: t < FWOOMP ? 0.1 : search ? 0.55 : t < RIP ? -0.1 : t < FACE - 0.05 ? 0.95 : lerp(0.02, 0.95, slip), armsUp: 0, spread: gone > 0 ? 0.4 : 0, pedal: t < FWOOMP ? 0.9 : gone > 0 ? 0.35 : 0.22, flail: t < GRAB ? 1 : 0, phase: t < FWOOMP ? t * 60 : t * 26, flutter: clamp01(v / 6 + (gone > 0 ? 1 : 0)), ...hands }} />}
      <Bowl t={t} at={bowlW} R={BR} rot={[0, 0, hk >= 1 ? sw : t < CATCH ? 0.5 * Math.sin(t * 5) : 0.06 * Math.sin(t * 5) + 0.12 * ring(t - CATCH, 4, 4)]} blobs={t < CATCH ? 0.6 : 0.8 * hit(t - CATCH, 0.5) + 0.5 * leap} slosh={0.06 + 0.25 * hit(t - CATCH, 0.8)} fish={fp} />
      <Brolly t={t} at={W(u)} open={open} hurt={hurt} rz={uz + (hk >= 1 ? 0.03 * Math.sin(t * 1.7) : 0)} />
      <Burst a={t - FWOOMP} at={W([-0.3, 2.0, 0.1])} kind="ball" colors={["#ffffff"]} s={0.05} n={26} v={-1} up={0.6} spread={3} life={0.5} g={0} />
      <Burst a={t - CATCH} at={W([0.92, 0.15, 0.34])} kind="drop" colors={["#8fdcff", "#d8f6ff"]} s={0.05} n={26} v={0} up={2.6} spread={1.1} life={0.8} g={9} shine={1} />
      <Burst a={t - SHUT + 0.12} at={W([hang[0], hang[1] + 0.3, hang[2]])} kind="drop" colors={["#8fdcff", "#d8f6ff"]} s={0.045} n={24} v={0} up={2.4} spread={0.9} life={0.7} g={8} shine={1} />
      <Streaks t={t} y={O} k={clamp01((v - 2) / 9)} v={v} />{hurt > 0.1 && Array.from({ length: 12 }).map((_, i) => { const q = (t * 2.2 + hash(i)) % 1; return <mesh key={i} geometry={BALL} material={GustM} position={W([2.6 * (hash(i * 3) - 0.5), -2 + 4.5 * q, -0.8 + hash(i * 5)])} scale={[0.008, 0.25, 0.008]} />; })}
    </>) };
};

/* ==================== down again: her turn ==================== */
const DN = [["paint", 6.6], ["farm", 6.6], ["clocks", 6.6], ["toys", 6.6]] as const, BEDH = 6.6, STEP = (MEET - DIVE - 0.3) / 4;
const D2: Room[] = (() => { const top = BEDH + SLAB + 4 * (6.6 + SLAB); return DN.map(([name], i) => { const roof = top - i * (6.6 + SLAB); return { name, i: 20 + i, t0: DIVE + 0.3 + i * STEP, t1: DIVE + 0.3 + (i + 1) * STEP, top: roof - SLAB + 0, y: roof - (6.6 + SLAB) } as Room; }); })();
const TOP = D2[0].top + SLAB, HIT2 = [DIVE + 0.3, ...D2.map((r) => r.t1)];
/** Pip on the way down through the second house: steady, he has stopped fighting it */
const pip2 = (t: number) => { const s = (6.6 + SLAB) / STEP; if (t < MEET) return TOP + 0.45 - s * (t - DIVE - 0.3); const u = clamp01((t - MEET) / (BED - MEET)), a = BEDH + 0.45 + 0.0, z = BEDTOP + 0.56, m0 = -s * (BED - MEET) * 0.12; return (2 * u ** 3 - 3 * u * u + 1) * a + (u ** 3 - 2 * u * u + u) * m0 + (3 * u * u - 2 * u ** 3) * z + (u ** 3 - u * u) * -9.5; };
const CL2: Pf[] = Array.from({ length: 26 }).flatMap((_, i) => { const a = i * 2.4, R = 9 + 30 * hash(i * 7); return heap([R * Math.sin(a), i % 2 ? TOP - 3 - 5 * hash(i * 5) : TOP + 1 + 22 * hash(i * 5), R * Math.cos(a)], 3 + 0.14 * R, i * 9, 5, 0.95); });
const Dive = (t: number): Shot => {
  const y = pip2(t), g = t < MEET ? 4.9 * (1 - smooth(clamp01((t - DIVE) / (MEET - DIVE - 0.02)))) ** 0.9 : 0, mt = k01(t, MEET - 0.12, MEET), land = t - BED, sit = k01(t, BED - 0.12, BED + 0.1), bnc = land > 0 ? 0.34 * Math.abs(Math.sin(land * 5.2)) * Math.exp(-land * 3.4) : 0, cr = t - CREAK, sag = cr > 0 ? 0.05 + 0.12 * k01(cr, 0, 0.4) : 0;
  const pc: V3 = [lerp(0.1 * Math.sin(t * 5), 0, sit), y + bnc - sag, lerp(0, 0.28, sit)], turn = t > MEET ? 0.5 * Math.sin((t - MEET) * 3) * (1 - sit) : 0, b: Bod = { c: pc, k: PK, rx: lerp(lerp(-1.15, -0.25, mt), 0, sit), rz: turn * 0.4, ry: turn };
  const hold: V3 = [pc[0] + 0.05, pc[1] - 0.34 - 0.17 * sit + 0.1 * bump(t, MEET, BED, 0.2, 0.2), pc[2] + 0.74], far: V3 = [0.35 * Math.sin(t * 2) * clamp01(g), y + g + 0.2, 0.25], bw = lerpV(far, hold, mt), w2 = clamp01(1 - g / 2.4);
  const hs = arms(b, bw, mt > 0.6 ? 1 : 0), reach: { handL: G4; handR: G4 } = { handL: [-0.45, 0.45 + 0.25 * w2, 0.75, 1], handR: [0.45, 0.45 + 0.25 * w2, 0.75, 1] }, light = t < DIVE + 0.3 ? "#fff6e6" : t < MEET ? DEF[(D2.find((r) => t < r.t1) ?? D2[3]).name].light : DEF.bed.light;
  const u1 = (t - DIVE) / (MEET - DIVE), dc: CamK = { pos: [lerp(0.55, -0.5, u1), lerp(y + g, y, 0.12) + lerp(1.75, 1.5, u1), lerp(3.6, 3.1, u1)], look: [0.05, lerp(y + g, y, 0.5) - 0.25 * (1 - u1), 0], fov: 77, roll: 0.09 * Math.sin((t - DIVE) * 5) };
  const o = (t - MEET) * 0.55 - 0.35, mc: CamK = { pos: [2.7 * Math.sin(o), y + 0.35, 2.7 * Math.cos(o) + 0.35], look: [0.03, y - 0.06, 0.2], fov: 54, roll: 0.05 * Math.sin(t * 3) }, e = clamp01(land / (CREAK - BED)), pb2 = k01(t, CREAK, CREAK + 0.22), bc: CamK = { pos: [lerp(0.55, 0.3, e), lerp(1.65 - 0.42 * e, 1.75, pb2), lerp(lerp(4.3, 3.3, smooth(e)), 4.5, pb2)], look: [lerp(0, 0.12, e), lerp(1.16, 0.85, pb2), 0.1], fov: lerp(56, 60, pb2), roll: 0.04 * pb2 };
  const kM = k01(t, MEET - 0.08, MEET + 0.22), kB = k01(t, BED - 0.2, BED + 0.12), mx = (a: CamK, c: CamK, k: number): CamK => ({ pos: lerpV(a.pos, c.pos, k), look: lerpV(a.look, c.look, k), fov: lerp(a.fov, c.fov, k), roll: lerp(a.roll, c.roll, k) }), cam = mx(mx(dc, mc, kM), bc, kB);
  const crk = clamp01(cr / 0.12);
  return { cam, shake: add3(kick(t, 0.8, [...HIT2, BED]), [0.03 * crk * wobble(t, 16, 2), 0.04 * crk * wobble(t, 15, 7), 0], handheld(t, 0.01, 0.05)), body: (
    <>
      {t < DIVE + 0.75 ? <SkySet t={t} at={[0, y + g, 0]} list={CL2} gold={0.6} /> : <><hemisphereLight args={[light, "#c79a80", 0.62]} /><Key at={[0, pc[1], -0.6]} dir={[-0.5, 0.62, 1]} color={light} k={1.75} /><directionalLight position={[4, y - 5, 6]} color="#ffd9c0" intensity={0.5} /></>}
      {t < DIVE + 1.1 && <><Slab y={TOP} a={t - HIT2[0]} m={ROOF} v={14} /><group position={[2.7, TOP + 0.5, -2.2]}><mesh geometry={BOX} material={ROOF[1]} scale={[0.8, 1.6, 0.8]} castShadow /><mesh geometry={BOX} material={ROOF[2]} position={[0, 0.85, 0]} scale={[1, 0.18, 1]} castShadow />{[0, 1, 2, 3].map((i) => <mesh key={i} geometry={BALL} material={ROOF[2]} position={[0.2 * i + 0.1 * Math.sin(t * 4 + i), 1.3 + 0.55 * i, 0]} scale={0.25 + 0.1 * i} />)}</group><Burst a={t - HIT2[0]} at={[0, TOP, 0]} kind="box" colors={["#e2543f", "#c23f30", "#ffb08a"]} s={0.19} n={90} v={14} /></>}
      {D2.filter((r) => t > r.t0 - 0.75 && t < r.t1 + 1.0).map((r) => <Storey key={r.i} r={r} t={t} pip={pc} v={14} />)}
      {HIT2.map((h, i) => <Ring key={i} a={t - h} y={i ? D2[i - 1].y : TOP} />)}
      {t > MEET - 0.7 && <group><Wall id="bed" y={0} h={BEDH} paint={DEF.bed.paint} glow={0.06} /><Bedroom t={t} b={land > 0 ? land : -1}><Bed at={[0, -sag, -0.35]} dent={land > 0 ? clamp01(1 + 0.8 * ring(land, 3, 3)) * 0.85 : 0} /></Bedroom><Slab y={0} a={cr > 0.42 ? cr - 0.42 : -1} m={DEF.bed.floor} v={2} />{cr > 0 && <Cracks k={clamp01(cr / 0.35)} />}</group>}{t > CREAK - 0.1 && <Storey r={{ ...ROOMS[0], t0: 98, t1: 99 }} t={t} pip={pc} v={3} />}
      <Burst a={t - BED} at={[0, 0.9, -0.2]} kind="leaf" colors={["#ffffff", "#fff3e2"]} s={0.09} n={70} v={-0.6} up={2.2} spread={2.0} life={1.7} g={1.4} />
      <Fruit t={t} b={b} blinks={t > BED} pose={{ squash: 1 - 0.2 * hit(land, 0.25) + 0.08 * ring(land, 3, 4) - 0.1 * hit(t - MEET, 0.2), mouth: t < MEET ? 0.5 + 0.45 * w2 : cr > 0.05 ? 0.35 : 0.65, fear: cr > 0.05 ? 0.8 : 0, lookX: cr > 0.05 ? 0 : 0.1, lookY: t < MEET ? 0.5 : cr > 0.05 ? -0.95 : lerp(-0.4, -0.6, sit), tuck: 0.75 * sit, pedal: t < MEET ? 0.5 : 0.25 * (1 - sit), phase: t * 40, flutter: 1 - sit, spread: 0.2 * (1 - mt), blink: 0.95 * bump(t, MEET + 0.22, BED - 0.2, 0.1, 0.1) + 0.9 * bump(t, BED + 0.5, BED + 1.0, 0.1, 0.1), ...(mt > 0.6 ? hs : reach) }} />
      <Bowl t={t} at={bw} R={BR} rot={[0.25 * (1 - mt), 0, 0.12 * Math.sin(t * 9) * (1 - sit) + turn * 0.4]} blobs={t < MEET ? 0.5 : 0.7 * hit(land, 0.7) * (land > 0 ? 1 : 0)} slosh={0.1 + 0.3 * hit(land, 0.8)} fish={{ at: [0, 0, 0.14], rot: [lerp(0.35, -0.1, mt), 0, 0], brave: t < MEET - 0.1 ? 1 : 0, joy: t > MEET - 0.1 && cr < 0.05 ? 1 : 0, fear: cr > 0.05 ? 0.9 : 0, open: cr > 0.05 ? 0.7 : 0, look: cr > 0.05 ? [0, -0.8] : t < MEET ? [0, -0.6] : [0, 0.6], wag: 1.1 }} />
      {t < MEET + 0.5 && <group position={add3(bw, [0.02 + 1.5 * k01(t, MEET - 0.05, MEET + 0.5), 0.5 + 2.6 * k01(t, MEET - 0.05, MEET + 0.5), -0.1])} rotation={[0, 0.3, 0.06 * Math.sin(t * 20) - 4 * k01(t, MEET - 0.05, MEET + 0.5)]} scale={US}><Umbrella open={0} /></group>}
      {t < MEET && <Streaks t={t} y={y + g * 0.6} k={0.9} v={17} />}
      {t > MEET && t < BED && <Glow at={[pc[0], pc[1], pc[2] - 0.7]} s={4.2} color="#ffe2a8" k={0.4 * bump(t, MEET, BED, 0.2, 0.3)} />}
    </>) };
};
const tileT = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!; x.fillStyle = "#a8301f"; x.fillRect(0, 0, 128, 128); for (let j = 0; j < 3; j++) for (let i = -1; i < 3; i++) { x.fillStyle = ["#e2543f", "#ee6a4e", "#d1452f"][(i + j + 3) % 3]; x.beginPath(); x.roundRect(i * 64 + (j % 2 ? 32 : 0) + 2, j * 64 - 24, 60, 82, 26); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.9, 0.9); return t; })();
const ROOF: [THREE.Material, THREE.Material, THREE.Material] = [new THREE.MeshStandardMaterial({ map: tileT, roughness: 0.7 }), new THREE.MeshStandardMaterial({ color: "#a86c3c", roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: "#f4f4f8", roughness: 0.9 })];
const crackM = new THREE.MeshBasicMaterial({ color: "#2a1408" });
const Cracks: React.FC<{ k: number }> = ({ k }) => <group>{Array.from({ length: 9 }).map((_, i) => { const a = -1.5 + i * 0.38; let x = 1.0 * Math.sin(a), z = 0.3 + 0.62 * Math.cos(a) * 0.9, d = a; return <group key={i}>{[0, 1, 2, 3].map((j) => { const l = 0.32 * clamp01(k * 4 - j); d += 0.9 * (hash(i * 7 + j) - 0.5); const mx = x + (l / 2) * Math.sin(d), mz = z + (l / 2) * Math.cos(d); x += l * Math.sin(d); z += l * Math.cos(d); return l > 0.01 && mz < 0.98 ? <mesh key={j} material={crackM} position={[mx, 0.02, mz]} rotation={[0, d, 0]} scale={[0.035 * (1 - 0.2 * j), 0.012, l]}><boxGeometry args={[1, 1, 1]} /></mesh> : null; })}</group>; })}</group>;

export const FLOORS = [0, ...ROOMS.slice(0, -1).map((r) => r.t1)];
export const FallScene: React.FC<{ t: number }> = ({ t }) => {
  const s: Shot = t < SKY ? { cam: camAt(t, [px(t), pipY(t), 0]), shake: add3(kick(t), handheld(t, 0.015, 0.25)), body: <Ballroom t={t} /> } : t < DIVE ? openShot(t) : Dive(t);
  return <><Rig c={s.cam} shake={s.shake} /><Exposure value={1.05} /><Env k={0.3} />{s.body}<Look bloom={0.55} threshold={1} ao={0} /></>;
};
void [AWAY, B];
