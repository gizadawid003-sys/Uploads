/* Director A: the comedy. From the shower (MILL) to the first drop of rain (RAIN).
 * One function per shot; each returns camera, exposure and what stands in front of it. Nothing keeps state. */
import { useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Exposure } from "../core/rig";
import { Pip, PipPose, defaultPose } from "../hop/Pip";
import { V3, clamp01, hash, lerp, lerpV, smooth } from "../kit";
import { S, blinkAt } from "../kit/actor";
import { Look } from "../kit/look";
import { add3, hit, ring, spring01, wobble } from "../kit/motion";
import { BALL, BOX, CYL, std } from "../kit/room";
import { Counter, Lemon, Mouthful, Nan, Plaster, Slots, Sparks, WordBead, fallRot, flush } from "./cast";
import { BONK, CRASH, DROOP, FALL, FOUR, HI, HOLD, HOLDUP, HUSH, LOOK, MILL, NO, OH, OUTW, OW, PLASTER, SCREAM, SLOTS, STREET, TOE, WRITE, left } from "./timeline";
import { Cushion, Den, Flower, Leg, Piano, Puff, Puffs, Shower, Street, Wall, pianoAt } from "./world";

const PI = Math.PI, TAU = PI * 2;

/* ---------------- time helpers ---------------- */
/** a value through keys, easing into each one */
const kf = (t: number, ...k: [number, number][]) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) return lerp(k[i - 1][1], k[i][1], smooth((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return k[k.length - 1][1]; };
const kfV = (t: number, ...k: [number, V3][]): V3 => [0, 1, 2].map((c) => kf(t, ...k.map(([a, v]) => [a, v[c]] as [number, number]))) as V3;
const on = (t: number, a: number, d: number) => smooth((t - a) / d);
/** camera keys: t, position, look, fov, roll. A smooth curve through all of them, still moving at both ends */
type CK = [number, number, number, number, number, number, number, number, number];
const curve = (t: number, K: CK[]): number[] => {
  const n = K.length; let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], h = b[0] - a[0], u = clamp01((t - a[0]) / h), m = (j: number, c: number) => { const p = K[Math.max(0, j - 1)], q = K[Math.min(n - 1, j + 1)]; return (q[c] - p[c]) / (q[0] - p[0]); };
  const u2 = u * u, u3 = u2 * u; return a.slice(1).map((_, c) => (2 * u3 - 3 * u2 + 1) * a[c + 1] + (u3 - 2 * u2 + u) * h * m(i, c + 1) + (-2 * u3 + 3 * u2) * b[c + 1] + (u3 - u2) * h * m(i + 1, c + 1));
};
/** a key that puts `at` 69% down the frame, clear of the captions. h = metres of picture height there, az/el = where the camera stands */
const K = (t: number, at: V3, h: number, fov: number, az = 0, el = 0, roll = 0, drop = 0.19): CK => { const d = h / (2 * Math.tan((fov * PI) / 360)), l: V3 = [at[0], at[1] + drop * h, at[2]]; return [t, l[0] + d * Math.sin(az) * Math.cos(el), l[1] + d * Math.sin(el), l[2] + d * Math.cos(az) * Math.cos(el), l[0], l[1], l[2], fov, roll]; };
type Shot = { k: number[]; shake?: V3; expo?: number; body: React.ReactNode };
/** a person holding the camera; rough = how much the moment shakes them */
const hand = (t: number, size = 0.006, rough = 0): V3 => [size * (wobble(t, 1.1, 1) + rough * wobble(t, 11, 2)), size * (wobble(t, 1.3, 3) + rough * wobble(t, 13, 4)), 0];
const Rig: React.FC<{ k: number[]; shake: V3 }> = ({ k, shake }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(k[0] + shake[0], k[1] + shake[1], k[2] + shake[2]); camera.up.set(0, 1, 0); camera.lookAt(k[3] + shake[0], k[4] + shake[1], k[5]); camera.rotateZ(k[7]);
    camera.fov = k[6]; camera.near = 0.04; camera.far = 400; camera.updateProjectionMatrix();
  });
  return null;
};

/* ---------------- Pip, stood on his feet ---------------- */
/** p = the ground between his feet; ry turn, rz lean sideways, rx lean forward, sq stretch */
type St = { p: V3; ry?: number; rz?: number; rx?: number; sq?: number; k?: number };
const UP = 0.98 * S;
const rotOf = (b: St) => new THREE.Euler(b.rx ?? 0, b.ry ?? 0, b.rz ?? 0, "ZYX");
const mid = (b: St): V3 => { const v = new THREE.Vector3(0, UP * (b.sq ?? 1) * (b.k ?? 1), 0).applyEuler(rotOf(b)); return [b.p[0] + v.x, b.p[1] + v.y, b.p[2] + v.z]; };
/** a point on his body (body units) in the world, and back */
const toW = (q: V3, b: St): V3 => { const s = b.sq ?? 1, k = S * (b.k ?? 1), x = 1 / Math.sqrt(s), c = mid(b), v = new THREE.Vector3(q[0] * x * k, q[1] * s * k, q[2] * x * k).applyEuler(rotOf(b)); return [c[0] + v.x, c[1] + v.y, c[2] + v.z]; };
const toB = (w: V3, b: St): V3 => { const s = b.sq ?? 1, k = S * (b.k ?? 1), x = 1 / Math.sqrt(s), c = mid(b), v = new THREE.Vector3(w[0] - c[0], w[1] - c[1], w[2] - c[2]).applyQuaternion(new THREE.Quaternion().setFromEuler(rotOf(b)).invert()); return [v.x / x / k, v.y / s / k, v.z / x / k]; };
type G4 = [number, number, number, number];
const grab = (w: V3, b: St, k = 1): G4 => [...toB(w, b), k];
const mixG = (a: V3, b: V3, k: number): G4 => [...lerpV(a, b, k), 1];

const BROWM = new THREE.MeshStandardMaterial({ color: "#3a1d0e", roughness: 0.6 }), LASHM = new THREE.MeshStandardMaterial({ color: "#2b1410", roughness: 0.7 });
/** brows he can move one by one. r = how high (left, right on screen), a = worried 1 .. cross -1 */
type Brow = { r?: [number, number]; a?: number };
const Brows: React.FC<Brow> = ({ r = [0, 0], a = 0 }) => <>{[-1, 1].map((s, i) => <mesh key={s} geometry={BALL} material={BROWM} position={[s * 0.152, 0.302 + r[i], 0.392 - 0.35 * Math.max(0, r[i])]} rotation={[-0.35, s * 0.22, -s * 0.45 * a]} scale={[0.082, 0.02, 0.022]} />)}</>;
/* eyelids that cover the whole eye from above, with a dark edge; and two ways to keep them shut */
const caps: { g: THREE.BufferGeometry; e: THREE.BufferGeometry }[] = [];
const capAt = (k: number) => { const i = Math.round(clamp01(k) * 24); if (!caps[i]) { const a = lerp(0.25, 2.1, i / 24), e = new THREE.TorusGeometry(Math.sin(a), 0.036, 6, 36); e.rotateX(PI / 2); e.translate(0, Math.cos(a), 0); caps[i] = { g: new THREE.SphereGeometry(1, 30, 14, 0, TAU, 0, a), e }; } return caps[i]; };
const onEye = (p: [number, number][]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(([f, e]) => new THREE.Vector3(1.012 * Math.sin(f) * Math.cos(e), 1.012 * Math.sin(e), 1.012 * Math.cos(f) * Math.cos(e)))), 40, 0.062, 7);
const joyG = onEye(Array.from({ length: 9 }).map((_, i) => { const f = -0.95 + (1.9 * i) / 8; return [f, 0.1 - 0.62 * f * f] as [number, number]; }));
const tightG = [-1, 1].map((s) => onEye([[0.85, 0.46], [0.5, 0.31], [0.1, 0.14], [-0.32, -0.02], [-0.36, -0.06], [-0.32, -0.1], [0.1, -0.26], [0.5, -0.42], [0.85, -0.56]].map(([f, e]) => [s * f, e] as [number, number])));
type Shutter = "joy" | "tight" | undefined;
const Lids: React.FC<{ k: number; shut?: Shutter; tint: string }> = ({ k, shut, tint }) => {
  const m = useMemo(() => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(tint).multiplyScalar(0.9), roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 }), [tint]); if (k <= 0.02 && !shut) return null; const c = capAt(shut ? 1 : k);
  return <>{[-1, 1].map((s, i) => <group key={s} position={[s * 0.15, 0.12, 0.37]} rotation={[0, s * 0.18, 0]} scale={[0.152, 0.182, 0.158]}><group rotation={[0.2, 0, 0]}><mesh geometry={c.g} material={m} />{!shut && <mesh geometry={c.e} material={LASHM} />}</group>{shut && <mesh geometry={shut === "joy" ? joyG : tightG[i]} material={LASHM} />}</group>)}</>;
};
/* a patch of paint that lies on his round face, lifted a little in the middle */
const skinZ = (x: number, y: number) => 0.48 * Math.sqrt(Math.max(0.02, 1 - (x / 0.5) ** 2 - (y / 0.46) ** 2));
const Patch: React.FC<{ c: [number, number]; w: number; h: number; lift?: number; e?: number; top?: number; soft?: boolean; m: THREE.Material }> = ({ c, w, h, lift = 0.03, e = 8, top = 1, soft: sf, m }) => {
  const R = 6, A = 32, g = useMemo(() => { const q = new THREE.BufferGeometry(), ix: number[] = []; q.setAttribute("position", new THREE.BufferAttribute(new Float32Array((1 + R * A) * 3), 3)); for (let j = 0; j < A; j++) { const n = (j + 1) % A; ix.push(0, 1 + j, 1 + n); for (let r = 0; r < R - 1; r++) { const a = 1 + r * A + j, b = 1 + r * A + n; ix.push(a, a + A, b + A, a, b + A, b); } } q.setIndex(ix); return q; }, []);
  useLayoutEffect(() => { const P = g.attributes.position as THREE.BufferAttribute, put = (i: number, r: number, a: number) => { const x = c[0] + w * r * Math.cos(a), sy = Math.sin(a), y = c[1] + h * r * sy * (sy > 0 ? top : 1); P.setXYZ(i, x, y, skinZ(x, y) + lift * (sf ? 1 - smooth((r - 0.4) / 0.6) : 1 - r ** e)); }; put(0, 0, 0); for (let r = 1; r <= R; r++) for (let j = 0; j < A; j++) put(1 + (r - 1) * A + j, r / R, (j / A) * TAU); P.needsUpdate = true; g.computeVertexNormals(); });
  return <mesh geometry={g} material={m} frustumCulled={false} />;
};
const skins = new Map<string, THREE.Material>();
/** the peel of whoever it is, to paint out the smile that is built into the body */
const skinM = (c: string) => { let m = skins.get(c); if (!m) { m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.4, sheenColor: new THREE.Color("#ffb070"), sheenRoughness: 0.6 }); skins.set(c, m); } return m; };
const NoSmile: React.FC<{ c: string }> = ({ c }) => <Patch c={[0, -0.145]} w={0.37} h={0.23} top={0.5} lift={0.031} soft m={skinM(c)} />;
const MAW = std("#3a0c16", 0.7), TEETH = std("#f3eee0", 0.35), LIP = std("#c9500c", 0.55);
/** a real shout: k 0..1 how far open, w wide */
const LIPY = std("#d8a01c", 0.55);
const Yell: React.FC<{ k: number; w?: number; lip?: THREE.Material; skin?: string }> = ({ k, w = 1, lip = LIP, skin = "#ff7000" }) => { if (k <= 0.03) return null; const W = (0.1 + 0.1 * k) * w, H = 0.03 + 0.15 * k, y = -0.15 - 0.055 * k; return <><NoSmile c={skin} /><Patch c={[0, y]} w={W + 0.016} h={H + 0.016} lift={0.036} e={5} m={lip} /><Patch c={[0, y]} w={W} h={H} lift={0.042} m={MAW} /><Patch c={[0, y - H * 0.52]} w={W * 0.62} h={H * 0.4} lift={0.052} e={3} m={PINK} /><Patch c={[0, y + H * 0.76]} w={W * 0.56} h={H * 0.13} lift={0.049} m={TEETH} /></>; };
const PINK = new THREE.MeshPhysicalMaterial({ color: "#ee6f8a", roughness: 0.35, clearcoat: 0.6 });
/** the tip of his tongue, stuck out from under the plaster */
const Tongue: React.FC<{ t: number }> = ({ t }) => { const w = 0.03 * Math.sin(t * 9) + 0.02 * Math.sin(t * 15.3); return <group position={[0.075 + w, -0.232, 0.418]} rotation={[0.55, 0.15, 0.25 + 4 * w]}><mesh geometry={BALL} material={PINK} position={[0, -0.03, 0.03]} scale={[0.047, 0.062, 0.02]} /><mesh geometry={BALL} material={LASHM} position={[0, -0.028, 0.0485]} scale={[0.004, 0.04, 0.003]} /></group>; };
/** a mouth that is really shut: skin over the grin and a small flat line. d = how far the corners hang */
const shutG = [0, 1].map((d) => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.07, -d * 0.022, -0.012), new THREE.Vector3(0, d * 0.026, 0.012), new THREE.Vector3(0.07, -d * 0.022, -0.012)), 14, 0.0095, 8));
const Shut: React.FC<{ k: number; color: string; sad?: boolean }> = ({ k, color, sad }) => (k <= 0.01 ? null : <><NoSmile c={color} /><mesh geometry={shutG[sad ? 1 : 0]} material={LASHM} position={[0, -0.15, 0.4865]} rotation={[0.06, 0, 0]} scale={[k, 1, 0.6]} /></>);
/** the sore toe: a lump that throbs. Body units, on his +x foot */
const RED = new THREE.MeshPhysicalMaterial({ color: "#ff3b46", roughness: 0.3, clearcoat: 0.8, emissive: "#ff1b30", emissiveIntensity: 0.25 });

type MeP = { t: number; b: St; pose?: Partial<PipPose>; tint?: string; face?: React.ReactNode; held?: React.ReactNode; blinks?: boolean; brow?: Brow; shut?: Shutter };
/** pose.blink drives the eyelids above (0..1); shut keeps them closed with joy or pain */
const Me: React.FC<MeP> = ({ t, b, pose, tint, face, held, blinks = true, brow, shut }) => {
  const p: PipPose = { ...defaultPose, phase: t * 40, ...pose, squash: b.sq ?? 1, spin: 0 }, lid = Math.max(p.blink, blinks ? blinkAt(t) : 0), h = (p.fear ?? 0) > 0.01; p.blink = 0;
  return <group position={mid(b)} rotation={[b.rx ?? 0, b.ry ?? 0, b.rz ?? 0, "ZYX"]}><Pip pose={p} scale={S * (b.k ?? 1)} fx={tint ? { xray: 0, stress: 0, crack: 0, bodyColor: tint } : undefined} held={held} face={<>{!h && <Brows {...brow} />}<Lids k={lid} shut={shut} tint={tint ?? "#ff7000"} />{face}</>} /></group>;
};
/** the same flower, in his glove (body space) */
const Held: React.FC<{ t: number; droop?: number; rot?: V3 }> = ({ t, droop = 0.12, rot = [0.1, 0, 0.12] }) => <group scale={1 / S} position={[0, 0.02, 0.05]}><Flower t={t} droop={droop} rot={rot} /></group>;

/* ---------------- the number trails after him on a soft spring ---------------- */
const soft = (f: (t: number) => V3, t: number, t0: number, fr = 1.9, d = 0.42): V3 => {
  const w = TAU * fr, wd = w * Math.sqrt(1 - d * d), n = 26, dt = 0.62 / n, o: V3 = [0, 0, 0]; let s = 0;
  for (let i = 0; i < n; i++) { const u = (i + 0.5) * dt, h = Math.exp(-d * w * u) * Math.sin(wd * u), p = f(Math.max(t0, t - u)); s += h; o[0] += h * p[0]; o[1] += h * p[1]; o[2] += h * p[2]; }
  return [o[0] / s, o[1] / s, o[2] / s];
};
type NumP = { t: number; t0: number; f: (t: number) => St; n?: (t: number) => number; up?: number } & Partial<React.ComponentProps<typeof Counter>>;
const numAt = (t: number, t0: number, f: (t: number) => St, up = 0.98): V3 => { const p = soft((u) => mid(f(u)), t, t0); return [p[0], p[1] + up, p[2]]; };
const Num: React.FC<NumP> = ({ t, t0, f, n = left, up = 0.98, rz = 0, ...o }) => { const p = numAt(t, t0, f, up), q = mid(f(t)), dx = clamp01(Math.abs(q[0] - p[0]) * 1.2) * Math.sign(q[0] - p[0]); return <Counter {...o} t={t} at={p} n={n} rz={rz + 0.45 * dx * (Math.abs(o.ry ?? 0) > 1.6 ? -1 : 1)} />; };
/** a word jumps out of his mouth, hits the number and drops dead */
const Say: React.FC<{ t: number; at: number; text: string; from: V3; num: V3; ry?: number; floor?: number; seed?: number; s?: number; tone?: number }> = ({ t, at, text, from, num, ry = 0, floor = 0.05, seed = 1, s = 1.15, tone = 0.4 }) => {
  const a = t - at + 0.03, T = 0.11; if (a <= 0 || a > 1.3) return null;
  const c = Math.cos(-ry), q = Math.sin(-ry), d: V3 = [from[0] - num[0], from[1] - num[1], from[2] - num[2]], l: V3 = [d[0] * c + d[2] * q, d[1], -d[0] * q + d[2] * c], H: V3 = [0, -0.2, 0.17]; let p: V3, k = 1, r: V3 = [0, 0, 0], z = s;
  if (a < T) { const u = a / T; p = lerpV([l[0], l[1], l[2] + 0.12], H, u); p[2] += 0.12 * Math.sin(PI * u); z = s * lerp(0.45, 1, u); } else { const e = a - T, sd = hash(seed * 2.3) > 0.5 ? 1 : -1, F = floor - num[1], y0 = H[1] - 0.25 * e - 4.4 * e * e, tf = (-0.25 + Math.sqrt(0.0625 + 17.6 * (H[1] - F))) / 8.8, b = e - tf; p = [sd * (0.2 * smooth(e / 0.12) + 0.55 * Math.min(e, tf + 0.4)), b < 0 ? y0 : F + Math.max(0, 1.5 * b - 4.4 * b * b), H[2] + 0.45 * Math.min(e, tf)]; r = fallRot(e, seed); k = 1 - smooth((e - 0.4) / 0.55); }
  return <group position={num} rotation={[0, ry, 0]}><WordBead t={t} text={text} at={p} rot={r} s={z} k={k} tone={tone} hit={a - T > 0 ? a - T : undefined} seed={seed} /></group>;
};
/** many of one thing */
const Inst: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; n: number; f: (i: number, o: THREE.Object3D) => void }> = ({ g, m, n, f }) => { const ref = useRef<THREE.InstancedMesh>(null); useLayoutEffect(() => { const o = new THREE.Object3D(); for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); f(i, o); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); } ref.current!.instanceMatrix.needsUpdate = true; }); return <instancedMesh ref={ref} args={[g, m, n]} castShadow frustumCulled={false} />; };
/** spinning stars and a burst where something hits */
const starG = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + PI / 2, r = i % 2 ? 0.42 : 1; if (i) s.lineTo(r * Math.cos(a), r * Math.sin(a)); else s.moveTo(r * Math.cos(a), r * Math.sin(a)); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 }); })();
const STARM = new THREE.MeshStandardMaterial({ color: "#ffd23f", emissive: "#ffb020", emissiveIntensity: 0.7, roughness: 0.4 });
const Stars: React.FC<{ a: number; at: V3; n?: number; r?: number; s?: number; life?: number }> = ({ a, at, n = 7, r = 0.45, s = 0.045, life = 0.55 }) => (a <= 0 || a > life ? null : <Inst g={starG} m={STARM} n={n} f={(i, o) => { const u = a / life, e = 1 - (1 - u) ** 3, q = (i / n) * TAU + 0.4; const R = r * (0.3 + 0.7 * e); o.position.set(at[0] + R * Math.cos(q), at[1] + R * Math.sin(q) * 0.8 + 0.05 * e, at[2] + 0.05); o.rotation.set(0, 0, a * 7 + i); o.scale.setScalar(s * (1 - u) * (1.2 - 0.4 * hash(i))); }} />);

/* ================= 1. THE SHOWER ================= */
const MU = (5.93 - 3.2) / 15, TUNE: [number, number][] = [[0, 1], [1, 1], [2, 2], [4, 1], [5, 1], [6, 2], [8, 2], [10, 1], [11, 1], [12, 1], [13, 1], [14, 1], [15, 3.1]];
/** how wide his mouth is for the note he is on, and how long he has been on it */
const sing = (t: number) => { const u = (t - 3.2) / MU; for (const [a, d] of TUNE) if (u >= a - 0.12 && u < a + d - 0.12) { const e = clamp01((u - a + 0.12) / 0.25), f = 1 - smooth((u - a - d + 0.42) / 0.3), big = d > 2.5 ? 1 : d > 1 ? 0.6 : 0; return { open: (0.35 + (0.45 + 0.75 * big) * e * f) * (1 + 0.05 * Math.sin(t * 38) * big), big: big * e * f, on: u - a }; } return { open: 0.35, big: 0, on: 0 }; };
const brushG = (() => { const h = new THREE.CapsuleGeometry(0.026, 0.4, 4, 12); h.translate(0, 0.02, 0); const c = new THREE.SphereGeometry(1, 20, 14); c.scale(0.085, 0.125, 0.04); c.translate(0, 0.32, -0.02); return mergeGeometries([h, c])!; })();
const brisG = new THREE.CylinderGeometry(0.0065, 0.008, 0.075, 5), BRW = new THREE.MeshPhysicalMaterial({ color: "#c98343", roughness: 0.35, clearcoat: 0.6 }), BRI = std("#e9dcc0", 0.85), SUDM = new THREE.MeshPhysicalMaterial({ color: "#d9e6ea", roughness: 0.35, clearcoat: 0.8, sheen: 1, sheenColor: new THREE.Color("#cfe6ff") });
const Brush: React.FC = () => <group rotation={[-0.12, 0.25, -0.22]} position={[0, 0.02, 0.05]}><mesh geometry={brushG} material={BRW} castShadow /><Inst g={brisG} m={BRI} n={42} f={(i, o) => { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 42); o.position.set(0.07 * r * Math.cos(a), 0.32 + 0.108 * r * Math.sin(a), 0.045); o.rotation.set(PI / 2 + 0.25 * r * Math.sin(a), 0, -0.25 * r * Math.cos(a)); }} /></group>;
/** a mountain of foam for hair */
const Foam: React.FC<{ t: number }> = ({ t }) => <Inst g={BALL} m={SUDM} n={26} f={(i, o) => { const a = i * 2.4, r = 0.27 * Math.sqrt((i % 18) / 18), top = i >= 18, j = i - 18; if (!top) o.position.set(r * Math.cos(a), 0.45 - 0.9 * r * r + 0.03 * hash(i), r * Math.sin(a) + 0.02); else o.position.set(-0.03 + 0.018 * j * Math.sin(j) + 0.02 * j * Math.sin(t * 8.6), 0.53 + 0.036 * j, 0.02); o.scale.setScalar((top ? 0.1 - 0.008 * j : 0.085 + 0.04 * hash(i * 3)) * (1 + 0.04 * Math.sin(t * 9 + i))); }} />;
const SX = -0.15;
const pShower = (t: number): St => { const u = (t - 3.2) / MU, w = Math.sin((u * PI) / 2), n = sing(t), end = on(t, 5.88, 0.12), after = on(t, 6.1, 0.12); return { p: [SX + 0.075 * w * (1 - end), 0.03 * Math.abs(Math.cos((u * PI) / 2)) * (1 - end), 0], rz: -0.11 * w * (1 - end) + 0.02 * Math.sin(t * 50) * n.big * end, ry: 0.16 * Math.sin((u * PI) / 4) * (1 - end), rx: -0.05 - 0.2 * end * (1 - after) - 0.05 * n.big, sq: 1 + 0.045 * Math.cos(u * PI) * (1 - end) + 0.07 * n.big + 0.02 * end * Math.sin(t * 36) - 0.1 * ring(t - 6.1, 4, 6) }; };
const LAS = ["la", "la", "LAAA", "la", "la", "oh", "LAAA", "la", "la", "la"];
const TILE = new THREE.MeshBasicMaterial({ color: "#a8d8ca" });
const shower = (t: number): Shot => {
  const b = pShower(t), n = sing(t), peek = on(t, 6.14, 0.08), low = t >= 4.72 && t < 5.5, big = Math.max(n.big * 0.9, on(t, 5.88, 0.12)) * (1 - peek), u = (t - 3.2) / MU, M: V3 = [SX, 0.55, 0.35], calm = (q: number): St => { const z = pShower(q); return { ...z, p: [SX + 0.3 * (z.p[0] - SX), z.p[1], 0], rz: 0.2 * (z.rz ?? 0) }; };
  const k = t < 4.72 ? curve(t, [K(MILL, [0.0, 0.55, 0.3], 3.1, 46, 0.12, 0.16, 0.1), K(3.3, [-0.05, 0.55, 0.3], 2.8, 46, 0.1, 0.13, 0.07), K(3.5, M, 1.9, 48, 0.03, 0.03, -0.05), K(3.64, M, 2.0, 48, 0.02, 0.03, -0.01), K(4.12, M, 1.95, 48, -0.17, -0.02, 0.06), K(4.72, M, 1.82, 48, 0.12, -0.05, -0.07)])
    : low ? curve(t, [K(4.72, M, 1.95, 62, 0.22, -0.42, 0.17), K(5.1, M, 1.85, 62, 0.08, -0.44, 0.02), K(5.5, M, 1.65, 64, -0.12, -0.42, -0.12)])
    : curve(t, [K(5.5, M, 1.9, 48, -0.2, 0.02, -0.07), K(5.86, M, 1.8, 48, -0.08, 0.02, 0.03), K(6.06, M, 1.95, 50, 0, 0.0, -0.03), K(6.18, M, 2.15, 50, 0.02, 0.0, 0.0), K(6.34, M, 2.1, 50, 0.03, 0.0, 0), [TOE, 0.15, 0.8, 2.3, 0.1, -0.6, 0.4, 56, -0.14]]);
  const arm = Math.max(big, 0.35 + 0.35 * Math.sin((u * PI) / 2 + 0.6)), mouth = toW([0, -0.2, 0.55], b), wide = on(t, 6.04, 0.1);
  return {
    k, shake: add3(hand(t, 0.006, 0.3 + 1.5 * on(t, 5.9, 0.1) * (1 - peek)), [0, 0.012 * hit(t - 6.1, 0.2), 0]), expo: 1,
    body: (
      <Shower t={t} k={1}>
        <mesh geometry={BOX} material={TILE} position={[0.4, 2.9, 0.4]} scale={[3, 0.1, 3]} />
        <Me t={t} b={b} blinks={false} held={<Brush />} brow={{ r: [0.04 + 0.05 * n.big + 0.03 * peek, 0.04 + 0.05 * n.big + 0.06 * peek], a: 0.6 * n.big * (1 - peek) }} shut={peek < 0.5 ? "joy" : undefined} pose={{ mouth: peek > 0.5 ? 0.12 : 0, lookY: peek, handL: [-0.21 - 0.06 * peek, -0.58 - 0.04 * peek, 0.6, 1], handR: mixG([0.72, -0.08, 0.4], [0.86, 0.72, 0.12], arm), flutter: 0.6 }} face={<><Yell k={n.open * (1 - peek)} w={1 - 0.12 * n.big} /><Foam t={t} /></>} />
        <Num t={t} t0={MILL} f={calm} n={(q) => left(Math.max(MILL, q))} up={lerp(0.92, 0.98, wide)} maxW={lerp(0.84, 1.1, wide)} />
        {Array.from({ length: 17 }).map((_, i) => { const t0 = 3.24 + i * 0.165, a = t - t0; if (a <= 0 || a > 1.0) return null; const s = i % 2 ? 1 : -1, vx = s * (0.5 + 0.35 * hash(i)), vy = 1.0 + 0.6 * hash(i + 4), vz = 0.25 + 0.3 * hash(i + 9), L = LAS[i % LAS.length]; return <WordBead key={i} t={t} lite text={L} at={[mouth[0] + s * 0.12 + vx * a, mouth[1] + vy * a - 2.3 * a * a, mouth[2] + vz * a]} rot={[0, 0, s * (0.2 - 0.9 * a)]} s={(L.length > 2 ? 0.75 : 0.62) * smooth(a / 0.12)} k={1 - smooth((a - 0.55) / 0.45)} halo={0.5} seed={i} />; })}
      </Shower>
    ),
  };
};

/* ================= 2. HIS ROOM ================= */
const WALLC = "#5b9d91", backM = std(WALLC, 0.95), CREAM = std("#ded2b8", 0.8), WOODM = std("#a8683c", 0.6), WOODD = std("#7d4a2a", 0.7), TOWEL = std("#ee8a6a", 0.95), WARM = new THREE.MeshBasicMaterial({ color: "#a5d6c8" }), WARM2 = new THREE.MeshBasicMaterial({ color: "#e8836a" }), WARM3 = new THREE.MeshBasicMaterial({ color: "#5bb3a7" }), CURT = new THREE.MeshBasicMaterial({ color: "#eeb550" }), CURT2 = new THREE.MeshBasicMaterial({ color: "#d99a38" }), BRASS = std("#d9a24a", 0.3, 0.7);
const Bx: React.FC<{ p: V3; s: V3; m: THREE.Material; r?: V3 }> = ({ p, s, m, r }) => <mesh geometry={BOX} material={m} position={p} scale={s} rotation={r} castShadow receiveShadow />;
/** the side of his room behind the camera of the other shots: the bathroom door he just came out of, a coat rack, his bookshelf */
const Back: React.FC<{ t: number }> = ({ t }) => (
  <group position={[0, 0, 2.7]}>
    <Bx p={[-1.42, 1.3, 0.06]} s={[1.5, 2.7, 0.1]} m={backM} /><Bx p={[1.32, 1.3, 0.06]} s={[1.72, 2.7, 0.1]} m={backM} /><Bx p={[-0.1, 2.35, 0.06]} s={[1.2, 0.6, 0.1]} m={backM} />
    <Bx p={[-1.42, 0.3, 0.0]} s={[1.5, 0.6, 0.05]} m={CREAM} /><Bx p={[1.32, 0.3, 0.0]} s={[1.72, 0.6, 0.05]} m={CREAM} /><Bx p={[-1.42, 0.62, -0.02]} s={[1.5, 0.06, 0.07]} m={CREAM} /><Bx p={[1.32, 0.62, -0.02]} s={[1.72, 0.06, 0.07]} m={CREAM} />
    {/* the bathroom behind the open door: his own shower, still steaming */}
    <mesh geometry={BOX} material={WARM} position={[-0.1, 1.2, 0.9]} scale={[2.4, 2.8, 0.02]} /><mesh geometry={BOX} material={WARM2} position={[-0.1, 1.0, 0.88]} scale={[2.4, 0.16, 0.02]} /><mesh geometry={BOX} material={WARM3} position={[-0.1, 0.4, 0.885]} scale={[2.4, 1.1, 0.02]} />{Array.from({ length: 6 }).map((_, i) => <mesh key={i} geometry={CYL} material={i % 2 ? CURT : CURT2} position={[-0.62 + i * 0.075, 1.15, 0.6]} scale={[0.042, 1.7, 0.042]} />)}<Bx p={[-0.68, 1.02, -0.01]} s={[0.1, 2.08, 0.14]} m={WOODM} /><Bx p={[0.48, 1.02, -0.01]} s={[0.1, 2.08, 0.14]} m={WOODM} /><Bx p={[-0.1, 2.08, -0.01]} s={[1.28, 0.12, 0.16]} m={WOODM} />
    <group position={[0.42, 0, -0.04]} rotation={[0, 0.95 + 0.04 * Math.sin(t * 1.7), 0]}><group position={[0.5, 1.0, 0]}><Bx p={[0, 0, 0]} s={[0.98, 1.98, 0.06]} m={WOODD} />{[-0.52, 0.42].map((y) => <Bx key={y} p={[0, y, -0.035]} s={[0.7, 0.72, 0.02]} m={WOODM} />)}<mesh geometry={BALL} material={BRASS} position={[0.4, -0.05, -0.07]} scale={0.045} /></group></group>
    <Bx p={[-1.45, 1.52, -0.03]} s={[0.95, 0.09, 0.05]} m={WOODM} />{[-1.8, -1.45, -1.1].map((x) => <mesh key={x} geometry={BALL} material={BRASS} position={[x, 1.52, -0.09]} scale={0.032} />)}
    <mesh geometry={BALL} material={TOWEL} position={[-1.45, 1.2, -0.08]} scale={[0.17, 0.36, 0.06]} castShadow /><mesh geometry={CYL} material={std("#e8b84a", 0.7)} position={[-1.8, 1.3, -0.1]} rotation={[0, 0, 0.05]} scale={[0.15, 0.36, 0.08]} castShadow /><mesh geometry={BALL} material={std("#e8b84a", 0.7)} position={[-1.8, 1.5, -0.1]} scale={[0.13, 0.12, 0.09]} />
    <Puffs max={10} list={Array.from({ length: 9 }).map((_, i) => { const u = (t * 0.22 + hash(i * 2.1)) % 1; return { p: [-0.35 + 0.5 * hash(i), 0.25 + 1.5 * u, 2.6 - 0.5 * u] as V3, s: 0.2 + 0.35 * u, o: 0.4 * Math.sin(PI * u), c: "#fff1dc", r: i }; })} />
  </group>
);
const X0 = 0.587, STUB = 6.965, PXD = 0.05;
const pDen = (t: number): St => {
  if (t < STUB) { const a = STUB - t, ph = -PI / 2 + ((t - STUB) * PI) / 0.2; return { p: [X0 + 0.05 * Math.sin(ph), 0.1 * (0.5 + 0.5 * Math.cos(2 * ph)), 0.395 + 2.3 * a], ry: PI + 0.25 * Math.sin(ph), rz: 0.16 * Math.sin(ph), rx: -0.08, sq: 1 + 0.07 * Math.cos(2 * ph) }; }
  const a = t - STUB, up = hit(a - 0.03, 0.5), hop = t > 7.22 && t < 7.45 ? Math.abs(Math.sin(((t - 7.22) / 0.23) * PI)) : 0, sit = on(t, 7.18, 0.12) * (1 - on(t, 7.86, 0.16));
  return { p: [kf(t, [7.15, X0], [7.55, 0.4], [7.9, PXD]), 0.16 * Math.sin(PI * clamp01(a / 0.26)) + 0.09 * hop, 0.395 + 0.2 * spring01(a, 2.4, 0.6)], ry: PI, rz: 0.035 * Math.sin(t * 90) * up + 0.05 * Math.sin(t * 9) * sit,
    rx: -0.2 * up + 0.1 * sit - 0.13 * on(t, 7.95, 0.14) * (1 - on(t, 8.38, 0.12)) - 0.1 * on(t, 9.42, 0.16),
    sq: 1 + 0.46 * up * (1 + 0.06 * Math.sin(t * 100)) - 0.1 * sit + 0.03 * hop - 0.12 * ring(t - 7.9, 4, 6) + 0.05 * on(t, 7.95, 0.14) * (1 - on(t, 8.38, 0.1)) - 0.1 * ring(t - 8.74, 5, 7) - 0.12 * ring(t - PLASTER, 5, 7) + 0.05 * on(t, 9.42, 0.14) };
};
const lump = (t: number) => 0.55 + 0.45 * Math.max(Math.sin(PI * clamp01((t - 7.62) / 0.24)), Math.sin(PI * clamp01((t - 7.94) / 0.24)));
const Lump: React.FC<{ t: number; b: St; k: number }> = ({ t, b, k }) => k <= 0.01 ? null : <group position={toW([0.28, -0.6, 0.45], b)}><mesh geometry={BALL} material={RED} scale={[0.062 * k * (0.6 + 0.6 * lump(t)), 0.07 * k * (0.6 + 0.6 * lump(t)), 0.062 * k * (0.6 + 0.6 * lump(t))]} castShadow /></group>;
const den = (t: number): Shot => {
  const b = pDen(t), at = numAt(t, TOE, pDen), mouth = toW([0, -0.12, 0.5], b), cam = (k: CK[]) => curve(t, k);
  const num = <Num t={t} t0={TOE} f={pDen} ry={PI} />;
  if (t < OW) {
    // under the desk, by the leg that is waiting for him
    const ph = -PI / 2 + ((Math.min(t, STUB) - STUB) * PI) / 0.2;
    return { k: cam([[TOE, 0.2, 0.1, -0.78, 0.5, 0.55, 1.2, 64, 0.06], [6.75, 0.24, 0.09, -0.74, 0.5, 0.36, 0.9, 64, 0.02], [OW, 0.27, 0.09, -0.66, 0.46, 0.19, 0.3, 60, -0.04]]), shake: add3(hand(t, 0.004), [0.02 * ring(t - STUB, 14, 12), 0.02 * hit(t - STUB, 0.1), 0]), expo: 1.0,
      body: <Den t={t}><Back t={t} /><Me t={t} b={b} pose={{ mouth: 0.8, run: 1, stride: ph + PI, handL: [-0.8, 0.4 + 0.25 * Math.sin(ph), 0.2, 1], handR: [0.8, 0.4 - 0.25 * Math.sin(ph), 0.2, 1] }} />{num}<Stars a={t - STUB} at={[0.42, 0.1, -0.14]} n={8} r={0.25} s={0.035} /><Sparks a={t - STUB} at={[0.42, 0.08, -0.14]} n={12} /></Den> };
  }
  if (t < 7.55) {
    // everything stretches
    const up = hit(t - 6.99, 0.5), hold = on(t, 7.2, 0.12);
    return { k: cam([[OW, 0.36, 1.0, -1.36, 0.52, 1.14, 0.5, 58, 0.05], [7.1, 0.36, 0.95, -1.5, 0.52, 1.24, 0.5, 63, -0.03], [7.28, 0.34, 1.0, -1.46, 0.5, 1.08, 0.5, 60, 0.02], [7.55, 0.32, 1.02, -1.3, 0.44, 1.0, 0.5, 58, 0.0]]), shake: add3(hand(t, 0.006, 1), [0, 0.05 * ring(t - OW, 11, 8), 0]), expo: 0.95,
      body: <Den t={t} bar={false}><Back t={t} /><Me t={t} b={b} blinks={false} shut={t > 7.2 ? "tight" : undefined} face={<Yell k={Math.max(1.15 * up, 0.3 * hold * (1 + 0.3 * Math.sin(t * 34)))} />} pose={{ mouth: 0, fear: 0.8, liftR: Math.max(0.6 * up, hold), handL: mixG([-0.95, 0.75, 0.15], [0.12, -0.52, 0.42], hold), handR: mixG([0.98, 0.7, 0.1], [0.36, -0.52, 0.36], hold), flutter: 1 }} />{num}<Say t={t} at={OW} text="Ow!" from={mouth} num={at} ry={PI} floor={0.66} seed={2} s={1.5} /><Lump t={t} b={b} k={hold} /></Den> };
  }
  if (t < 7.88) {
    // the toe
    const f = toW([0.28, -0.62, 0.4], b);
    return { k: cam([[7.55, f[0] - 0.42, 0.34, f[2] - 0.62, f[0] + 0.02, f[1] - 0.05, f[2] + 0.05, 46, 0.1], [7.88, f[0] - 0.33, 0.31, f[2] - 0.46, f[0] + 0.02, f[1] - 0.03, f[2] + 0.05, 44, 0.0]]), shake: hand(t, 0.004, 0.6), expo: 0.95,
      body: <Den t={t} bar={false}><Back t={t} /><Me t={t} b={b} blinks={false} pose={{ mouth: 0.3, fear: 0.8, blink: 0.2, liftR: 1, lookY: -1, handL: [0.04, -0.52, 0.24, 1], handR: [0.5, -0.52, 0.2, 1] }} /><Lump t={t} b={b} k={0.72} />
        <Puffs glow max={3} list={[{ p: add3(f, [0, 0.02, -0.06]), s: 0.16 + 0.14 * (lump(t) - 0.55), o: 0.35 * lump(t), c: "#ff4a3a" }]} />
        <Inst g={starG} m={STARM} n={5} f={(i, o) => { const q = t * 7 + (i / 5) * TAU; o.position.set(f[0] + 0.15 * Math.cos(q), f[1] + 0.1 + 0.02 * Math.sin(q * 2), f[2] + 0.07 * Math.sin(q)); o.rotation.set(0, PI + 0.4 * Math.sin(q), t * 5 + i); o.scale.setScalar(0.02); }} /></Den> };
  }
  // he looks up at it, and understands
  const slap = on(t, 8.66, 0.08) * (1 - on(t, 8.94, 0.1)), get = on(t, 8.88, 0.1), pk = on(t, PLASTER - 0.07, 0.07), off = on(t, 9.2, 0.16), see = on(t, 9.42, 0.1), seen = t > PLASTER - 0.02;
  const o1 = t < OH + 0.3 ? 0.75 * hit(t - OH + 0.02, 0.4) : 0, o2 = 1.0 * hit(t - NO + 0.02, 0.35);
  const rest: V3 = [0.72, -0.3, 0.3], back: V3 = [0.7, -0.35, -0.1], face: V3 = [0.02, -0.14, 0.62], rh = t < 8.94 ? lerpV(rest, [0.1, -0.12, 0.6], slap) : lerpV(lerpV([0.1, -0.12, 0.6], back, get), lerpV(face, rest, off), pk);
  return {
    k: cam([K(7.88, [PXD, 0.6, 0.2], 1.62, 55, PI + 0.1, 0.0, 0), K(8.1, [PXD, 0.64, 0.2], 1.84, 56, PI + 0.06, -0.02, 0.01), K(8.45, [PXD, 0.63, 0.2], 1.78, 56, PI + 0.02, 0.0, 0), K(8.72, [PXD, 0.63, 0.2], 1.46, 54, PI, 0.02, -0.03), K(9.05, [PXD, 0.62, 0.2], 1.3, 52, PI - 0.05, 0.02, 0.02), K(9.4, [PXD, 0.62, 0.2], 1.4, 52, PI - 0.08, 0.0, 0), K(WRITE, [PXD, 0.66, 0.2], 1.15, 52, PI - 0.1, 0.0, 0.03)]),
    shake: add3(hand(t, 0.005, 0.2), [0, 0.03 * ring(t - NO - 0.1, 9, 9) + 0.035 * ring(t - PLASTER, 10, 9), 0]), expo: 0.95,
    body: (
      <Den t={t} bar={false}><Back t={t} />
        <Me t={t} b={b} blinks={false} pose={{ mouth: 0.05, fear: kf(t, [8.05, 0.55], [8.36, 0.55], [8.45, 1], [9.35, 0.9], [9.46, 0.02]), lookX: kf(t, [7.9, 0.2], [8.0, 0], [9.36, 0], [9.44, 0.15]), lookY: kf(t, [7.92, -0.6], [8.02, 1], [8.38, 1], [8.46, 0], [8.98, 0.1], [9.38, -0.1], [9.45, 0.75]), blink: Math.max(hit(t - 9.24, 0.1), hit(t - 9.36, 0.09), 0.9 * hit(t - PLASTER, 0.12), 0.7 * hit(t - 8.7, 0.1)), handL: [...lerpV([-0.72, -0.3, 0.3], [-0.1, -0.12, 0.58], slap + (t > 8.9 ? 0.0 : 0)), 1], handR: [...rh, 1], flutter: see }} brow={{ r: [0.06, 0.06], a: 0.2 }} face={<><Yell k={seen ? 0 : Math.max(0.62 * o1, 0.7 * o2) * (1 - slap)} w={0.8} />{seen && <Plaster k={spring01(t - PLASTER + 0.02, 5, 0.4)} bulge={0.8 * hit(t - 9.3, 0.2)} />}</>} />
        <Num t={t} t0={7.6} f={pDen} ry={PI} />
        <Say t={t} at={OH} text="Oh" from={mouth} num={at} ry={PI} floor={0.68} seed={5} /><Say t={t} at={NO} text="no" from={mouth} num={at} ry={PI} floor={0.68} seed={8} />
        <Lump t={t} b={b} k={0.8 * (1 - on(t, 8.5, 0.5))} /><Stars a={t - PLASTER} at={add3(toW([0, -0.14, 0.62], b), [0, 0, -0.1])} n={8} r={0.35} s={0.035} life={0.4} />
      </Den>
    ),
  };
};

/* ================= 3. "HI" ================= */
const cardT = (() => { let v: THREE.Material[] | null = null; return () => { if (v) return v; v = [0, 1].map((ghost) => { const c = document.createElement("canvas"); c.width = 768; c.height = 512; const x = c.getContext("2d")!; x.fillStyle = "#e9e0cc"; x.fillRect(0, 0, 768, 512); x.strokeStyle = "#e07a3f"; x.lineWidth = 12; x.setLineDash([34, 20]); x.strokeRect(24, 24, 720, 464); x.setLineDash([]); x.fillStyle = "#d9485a"; for (const [X, Y, q] of [[88, 96, 1], [680, 420, 1.2], [684, 92, 0.7]]) { x.beginPath(); x.moveTo(X, Y + 26 * q); x.bezierCurveTo(X - 44 * q, Y - 4 * q, X - 22 * q, Y - 36 * q, X, Y - 12 * q); x.bezierCurveTo(X + 22 * q, Y - 36 * q, X + 44 * q, Y - 4 * q, X, Y + 26 * q); x.fill(); }
  x.font = "900 330px Inter, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; if (ghost) { x.fillStyle = "rgba(120,100,80,0.10)"; x.fillText("HI", 384, 268); x.setLineDash([12, 12]); x.lineWidth = 5; x.strokeStyle = "rgba(120,100,80,0.55)"; x.strokeText("HI", 384, 268); } else { x.lineWidth = 16; x.strokeStyle = "#8a2f14"; x.lineJoin = "round"; x.strokeText("HI", 384, 268); x.fillStyle = "#f08a1e"; x.fillText("HI", 384, 268); } const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: q, roughness: 0.85, side: THREE.DoubleSide }); }); return v; }; })();
/** the card, 0.5 wide. droop 0..1 folds its top half over */
const Card: React.FC<{ at: V3; rot?: V3; droop?: number; ghost?: boolean; s?: number }> = ({ at, rot = [0, 0, 0], droop = 0, ghost, s = 1 }) => {
  const g = useMemo(() => new THREE.PlaneGeometry(0.5, 0.333, 6, 14), []);
  useLayoutEffect(() => { const P = g.attributes.position as THREE.BufferAttribute; let y = -0.1667, z = 0; const n = 14, h = 0.333 / n, row: [number, number][] = [[y, z]]; let a = 0; for (let i = 1; i <= n; i++) { a += i > 4 ? (droop * 2.5) / 10 : 0; y += h * Math.cos(a); z += h * Math.sin(a); row.push([y, z]); } for (let j = 0; j <= n; j++) for (let i = 0; i <= 6; i++) { const r = row[n - j]; P.setY(j * 7 + i, r[0]); P.setZ(j * 7 + i, r[1] + 0.012 * (i / 3 - 1) ** 2 * droop); } P.needsUpdate = true; g.computeVertexNormals(); }, [g, droop]);
  return <mesh geometry={g} material={cardT()[ghost ? 1 : 0]} position={at} rotation={rot} scale={s} castShadow />;
};
const pencilG = (() => { const a = new THREE.CylinderGeometry(0.014, 0.014, 0.24, 6), b = new THREE.ConeGeometry(0.014, 0.04, 6); b.rotateX(PI); b.translate(0, -0.14, 0); return mergeGeometries([a, b])!; })(), PENC = std("#e8b23c", 0.5);
const glassM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 } }, vertexShader: "varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }", fragmentShader: "varying vec2 q; uniform float uK; void main(){ float d=q.x*0.7+q.y; float a=smoothstep(0.02,0.0,abs(d-1.18)-0.05)+0.7*smoothstep(0.02,0.0,abs(d-1.34)-0.02)+0.5*smoothstep(0.03,0.0,abs(d-0.55)-0.03); gl_FragColor=vec4(vec3(0.8,0.92,1.0)*(0.018+0.05*a)*(1.0+uK),1.0); }" });
/** flowers in a box under his window, seen from the garden */
const GRN = std("#4f8a45", 0.8), FLW = ["#e85a70", "#f0c25a", "#e8e0d0"].map((c) => std(c, 0.7)), OAKM = std("#7d4a2a", 0.8);
const Planter: React.FC<{ t: number }> = ({ t }) => <><Bx p={[0.1, 0.56, -1.96]} s={[1.9, 0.22, 0.26]} m={OAKM} /><Inst g={featG} m={GRN} n={150} f={(i, o) => { o.position.set(-0.85 + 1.9 * hash(i * 1.7), 0.7 + 0.13 * hash(i * 2.3), -1.96 - 0.16 * hash(i * 3.1)); o.rotation.set(-0.5 + 0.9 * (hash(i + 5) - 0.5), PI + 1.4 * (hash(i + 7) - 0.5), 1.8 * (hash(i + 9) - 0.5) + 0.05 * Math.sin(t * 1.6 + i)); o.scale.setScalar(0.13 + 0.06 * hash(i + 2)); }} />{FLW.map((m, j) => <Inst key={j} g={BALL} m={m} n={9} f={(i, o) => { const q = i * 3 + j; o.position.set(-0.85 + 1.9 * hash(q * 2.9), 0.76 + 0.12 * hash(q * 4.1) + 0.006 * Math.sin(t * 1.6 + q), -2.05 - 0.08 * hash(q)); o.scale.set(0.034, 0.03, 0.026); }} />)}</>;
const pWrite = (t: number): St => { const up = on(t, 11.56, 0.13), dr = on(t, DROOP + 0.02, 0.5); return { p: [0.1, lerp(0.31, 0.36, up) - 0.12 * hit(t - 11.5, 0.12) - 0.3 * dr - 0.1 * on(t, 14.0, 0.3), lerp(-0.86, -1.0, up)], ry: PI + 0.06 * Math.sin(t * 3) * (1 - up), rx: lerp(0.2, 0.07, up), rz: 0.05 * Math.sin(t * 2.3) * (1 - up) + 0.1 * dr, sq: 1 + 0.02 * Math.sin(t * 12) * (1 - up) + 0.1 * ring(t - HOLDUP, 5, 6) + 0.05 * hit(t - HI, 0.3) - 0.13 * dr }; };
const write = (t: number): Shot => {
  const b = pWrite(t), at = numAt(t, WRITE, pWrite, 0.9), scr: V3 = [0.02 * Math.sin(t * 31), 0.012 * Math.sin(t * 47), 0.012 * Math.sin(t * 23)], tip = add3([-0.02, 0.85, -1.36], [0.09 * Math.sin(t * 5.2), 0, 0.02 * Math.sin(t * 9)], scr);
  const nan = <Nan t={t} at={[0, 0, 0]} wave={1} joy={1} />;
  if (t < 10.62) {
    // over his shoulder: Nan, waving from the hill
    const hR: V3 = add3([-0.3, 1.02, -1.28], scr, [0.05 * Math.sin(t * 5.2), 0, 0]);
    return { k: curve(t, [[WRITE, -0.72, 1.32, 1.25, -0.16, 1.44, -1.65, 44, -0.06], [9.95, -0.68, 1.38, 1.05, -0.28, 1.54, -1.65, 34, 0], [10.62, -0.64, 1.42, 0.9, -0.32, 1.6, -1.65, 27, 0.01]]), shake: hand(t, 0.004), expo: 0.95,
      body: <Den t={t} wave={0.2} nan={nan}><Me t={t} b={b} pose={{ lookY: -0.8, handR: grab(hR, b), handL: [-0.5, -0.1, 0.55, 1] }} face={<Plaster k={1} />} /><mesh geometry={pencilG} material={PENC} position={add3(hR, [-0.03, 0.05, -0.03])} rotation={[0.5, 0, 0.35 + 3 * scr[0]]} castShadow /></Den> };
  }
  const up = on(t, 11.52, 0.16), slam = t - HOLDUP, dr = on(t, DROOP, 0.3), cz = kf(t, [11.52, -1.36], [HOLDUP, -1.625]), sl = 0.26 * on(t, DROOP + 0.1, 0.6);
  const cardAt: V3 = [0.1, kf(t, [11.5, 0.835], [11.62, 1.12], [HOLDUP, 1.06]) - sl, cz], cr: V3 = [kf(t, [11.5, -1.62], [HOLDUP, 0]), PI, 0.05 * ring(slam, 6, 7) - 0.1 * dr], pe = clamp01((t - 12.03) / (HI - 12.03));
  const lookY = kf(t, [10.6, -0.95], [11.5, -0.95], [11.6, 0.1], [12.1, 0.1], [12.2, -0.6], [12.3, 0.95], [12.72, 0.95], [12.8, -0.95], [13.08, -0.95], [13.16, 0.95], [13.42, 0.95], [13.52, 0.05], [13.9, -0.5]);
  const word: V3 = pe < 1 ? [lerp(0.1, at[0], smooth(pe)) + 0.12 * Math.sin(PI * pe), lerp(1.06, at[1] - 0.2, smooth(pe)), lerp(-1.64, -1.7, pe) + (at[2] - 0.2 + 1.7) * smooth((pe - 0.6) / 0.4) - 0.28 * Math.sin(PI * Math.min(1, pe * 1.1))] : [0, 0, 0];
  const hands = (s: 1 | -1): G4 => { const w: V3 = s > 0 ? [cardAt[0] - 0.235, cardAt[1] - 0.05, cardAt[2] + 0.05] : [cardAt[0] + 0.235, cardAt[1] - 0.05, cardAt[2] + 0.05], wr: V3 = s > 0 ? add3(tip, [0, 0.1, 0.05]) : [0.34, 0.93, -1.33]; return grab(lerpV(wr, w, up), b); };
  glassM.uniforms.uK.value = 2.5 * hit(slam, 0.25);
  return {
    k: curve(t, [K(10.62, [0.1, 0.85, -1.35], 1.5, 42, PI - 0.2, 0.2, 0.06), K(11.1, [0.1, 0.85, -1.35], 1.36, 42, PI - 0.06, 0.16, 0.02), K(11.46, [0.1, 0.85, -1.35], 1.26, 42, PI + 0.06, 0.13, -0.03), K(11.72, [0.1, 0.88, -1.35], 2.1, 42, PI, 0.03, 0.03), K(12.05, [0.1, 0.89, -1.35], 2.1, 42, PI, 0.02, 0), K(12.4, [0.1, 0.92, -1.35], 2.05, 42, PI + 0.04, -0.02, -0.02), K(12.9, [0.1, 0.9, -1.35], 2.0, 42, PI + 0.02, 0.0, 0), K(13.5, [0.1, 0.88, -1.35], 1.95, 42, PI, 0.02, 0.01), K(STREET, [0.1, 0.8, -1.35], 1.7, 42, PI - 0.03, 0.05, 0.05)]),
    shake: add3(hand(t, 0.005), [0, 0.03 * ring(slam, 12, 9), 0]), expo: 0.82,
    body: (
      <Den t={t} bar={false}><Back t={t} />
        <Me t={t} b={b} blinks={false} pose={{ lookY, lookX: t < 11.5 ? 0.4 * Math.sin(t * 5.2) : 0, blink: Math.max(hit(t - 11.05, 0.14), 0.45 * dr, hit(t - 12.66, 0.12), hit(t - 13.44, 0.12)), handR: hands(1), handL: hands(-1), flutter: hit(slam, 0.4) }} brow={{ r: [kf(t, [11.55, -0.02], [11.7, 0.07], [12.3, 0.02], [13.5, 0.0]), kf(t, [11.55, 0.02], [11.7, 0.07], [12.3, 0.02], [13.5, 0.0])], a: kf(t, [11.5, -0.6], [11.7, 0.1], [12.3, 0.3], [13.5, 1]) }} face={<><Plaster k={1} bulge={0.5 * on(t, 11.6, 0.1) * (1 - dr)} />{t < 11.56 && <Tongue t={t} />}</>} />
        <Num t={t} t0={WRITE} f={pWrite} ry={PI} up={0.9} s={0.92} />
        <Card at={cardAt} rot={cr} droop={spring01(t - DROOP, 1.7, 0.35) * 0.9} ghost={t > 12.04} />
        {up < 0.5 && <mesh geometry={pencilG} material={PENC} position={add3(tip, [-0.02, 0.13, 0.02])} rotation={[0.4, 0, 0.35 + 3 * scr[0]]} castShadow />}
        {t > 12.03 && t < HI && <WordBead t={t} text="HI" at={word} rot={[-0.9 * Math.sin(PI * pe), PI, 0.35 * Math.sin(PI * pe * 1.3)]} s={lerp(1.05, 1.2, pe)} seed={4} tone={0.2} />}
        {t >= HI && <Say t={t} at={HI - 0.08} text="HI" from={at} num={at} ry={PI} floor={0.7} seed={11} s={1.2} tone={0.2} />}
        <mesh material={glassM} position={[0.1, 1.48, -1.66]} rotation={[0, PI, 0]} scale={[1.74, 1.36, 1]} renderOrder={56}><planeGeometry args={[1, 1]} /></mesh>
        <Planter t={t} />
        <Stars a={slam} at={[0.1, 1.06, -1.72]} n={9} r={0.42} s={0.03} life={0.35} />
      </Den>
    ),
  };
};

/* ================= 4. THE PIANO ================= */
const lemN = (t: number) => 612408 - Math.floor((Math.min(t, HUSH) - STREET + 0.5) / 0.105);
const yak = (t: number) => (t < HUSH ? 0.18 + 0.82 * Math.abs(Math.sin(t * 19)) * (0.55 + 0.45 * Math.sin(t * 5.3)) : 0);
const L0: V3 = [0.6, 0, 0.52], L1: V3 = [0.12, 0, 1.32], GO = 16.52, LS = 0.96;
const lemU = (t: number) => smooth((t - GO) / 0.3);
const pLem = (t: number): St => { const u = lemU(t), j = hit(t - CRASH, 0.3); return { p: [...add3(lerpV(L0, L1, u), [0.03 * Math.sin(t * 3.1), 0.14 * Math.sin(PI * u) + 0.1 * Math.sin(PI * clamp01((t - CRASH - 0.02) / 0.22)), 0])] as V3, ry: lerp(0.15 + 0.35 * Math.sin(t * 2.4), 0.5, u), k: LS, sq: 1 + 0.02 * Math.sin(t * 13) - 0.1 * j }; };
type LemO = Partial<React.ComponentProps<typeof Lemon>>;
const Lem: React.FC<{ t: number; o?: LemO; rx?: number; nry?: number; w?: number; lid?: number; mouth?: number; shut?: number }> = ({ t, o = {}, rx = 0, nry = 0, w = 1.05, lid, mouth, shut = 0 }) => {
  const b = pLem(t), q = numAt(t, STREET, pLem, 0.94), pt = on(t, GO + 0.1, 0.16), m = mouth ?? yak(t);
  return <><Lemon t={t} at={b.p} ry={b.ry} s={LS} talk={0} step={lemU(t) * 0.92} hands={1 - pt} look={[0.4 * Math.sin(t * 2.1), 0.15]} blinks={false} pianoKey={clamp01((t - 17.38) / 0.5)} {...o} pose={{ squash: 1 + 0.03 * m * Math.sin(t * 13) - 0.08 * hit(t - CRASH, 0.3), ...(t < GO + 0.32 && t > GO ? {} : { run: 0 }), ...(pt > 0 ? { handR: [...lerpV([0.7, 0.2, 0.42], [0.92, 0.42 + 0.04 * Math.sin(t * 11), 0.35], pt), 1] as G4, handL: [-0.6, -0.12 + 0.05 * Math.sin(t * 9), 0.4, 1] as G4 } : {}), ...o.pose }}
    extra={<>{(o.pose?.fear ?? 0) < 0.01 && <Brows r={[0.05 * Math.sin(t * 5.1), 0.05 * Math.sin(t * 4.3 + 1)]} a={0.2 * Math.sin(t * 3)} />}<Lids k={lid ?? blinkAt(t * 1.7)} tint="#ffd23f" /><Yell k={0.62 * m} w={0.95} lip={LIPY} skin="#ffd23f" /><Shut k={shut} color="#ffd23f" /></>} /><Counter t={t} at={q} n={lemN} rx={rx} ry={nry} maxW={w} seed={5} /></>;
};
const PX: V3 = [-1.0, 0, 0.42];
const pLook = (t: number): St => { const c = t - CRASH, j = hit(c, 0.7) * (c > 0 ? 1 : 0), w = on(t, OUTW - 0.06, 0.1); return { p: [PX[0] - 0.14 * on(t, CRASH, 0.12) + 0.05 * w, 0.12 * Math.sin(PI * clamp01(c / 0.24)), PX[2]], ry: kf(t, [15.6, 0.3], [15.75, 0.5], [16.2, 0.55], [16.4, 0.8], [17.3, 0.8], [17.75, 0.9]), rx: 0.05 + 0.16 * w * (1 - on(t, CRASH, 0.1)) - 0.12 * on(t, CRASH, 0.1) * (1 - on(t, 17.45, 0.2)), sq: 1 - 0.13 * ring(t - LOOK + 0.06, 4, 6) + 0.1 * hit(t - OUTW + 0.02, 0.3) - 0.24 * j * (1 - on(t, 17.35, 0.25)) - 0.05 * ring(t - 17.76, 5, 7) }; };
const HANDF: V3 = [-0.45, 0.95, 0.35];
/** the flower: in the air, then in his glove for good */
const Bloom: React.FC<{ t: number }> = ({ t }) => (t < 17.75 ? null : <Flower t={t} at={HANDF} rot={[0, 0, 0.12 * ring(t - 17.75, 4, 5)]} />);
/** big keys that come hopping at the lens */
const KG = new THREE.BoxGeometry(0.05, 0.05, 0.28), IVO = std("#e6dcc6", 0.3), EBO = std("#1b1720", 0.3);
const Keys: React.FC<{ a: number }> = ({ a }) => (a <= 0 || a > 1.5 ? null : <>{[0, 1].map((m) => <Inst key={m} g={KG} m={m ? EBO : IVO} n={m ? 8 : 14} f={(i, o) => { const h = (q: number) => hash(i * 7.3 + m * 40 + q), L = i % 2, vx = L ? -(1.1 + 1.9 * h(1)) : 0.5 + 1.6 * h(1), vz = 3.0 + 4.2 * h(2), T = 0.4 + 0.26 * h(3), vy = 4.9 * T + 1.0, x0 = L ? -0.15 + 0.3 * h(5) : 0.85 + 0.4 * h(5); let b = a, y: number; const T0 = (vy + Math.sqrt(vy * vy + 9.8)) / 9.8; if (b < T0) y = 0.5 + vy * b - 4.9 * b * b; else { b -= T0; const T1 = 0.4 * (0.7 + 0.5 * h(6)), c = b % T1; y = 0.03 + 4.4 * c * (T1 - c); } o.position.set(x0 + vx * a, Math.max(0.03, y), 0.5 + vz * a * (1 - 0.15 * a)); o.rotation.set(a * (9 + 6 * h(7)), i, a * (7 - 12 * h(8))); o.scale.setScalar(1.05 + 0.4 * h(9)); }} />)}</>);
/** the rope close up: three twisted strands. One bursts and curls away, then the next */
const ROPEM = std("#d0a366", 0.95), HAIR = std("#e3c48e", 0.95), hairG = new THREE.CylinderGeometry(0.0022, 0.0022, 0.07, 4);
const Rope: React.FC<{ t: number; fall: number }> = ({ t, fall }) => {
  const g = useMemo(() => { const y0 = 4.28, y1 = 5.36, yb = 4.86, out: THREE.BufferGeometry[] = [], stretch = 0.04 * spring01(fall, 4.5, 0.32); [0.02, 0.17, 9].forEach((tb, i) => { const a = fall - tb, k = a > 0 ? spring01(a, 3.6, 0.3) : 0, pre = 0.004 * Math.sin(t * 70 + i) * smooth(1 + a / 0.1), th = i * 2.094 + 0.7; const at = (y: number, up: number) => { const s = clamp01(Math.abs(y - yb) / 0.24), c = k * (1 - s) ** 1.6, w = (y * TAU) / 0.17 + th, dir = th + up * 0.9; return new THREE.Vector3(0.56 + 0.021 * Math.cos(w) * (1 + 0.3 * k) + 0.13 * c * Math.cos(dir) + pre, y - stretch * (up < 0 ? 1 : 0) + up * 0.13 * c + up * 0.05 * k * Math.sin(c * 5), 0.021 * Math.sin(w) * (1 + 0.3 * k) + 0.13 * c * Math.sin(dir) + 0.02); }; const seg = (a0: number, b0: number, up: number) => { const p: THREE.Vector3[] = []; for (let q = 0; q <= 34; q++) p.push(at(lerp(a0, b0, q / 34), up)); const C = new THREE.CatmullRomCurve3(p), G = new THREE.TubeGeometry(C, 90, 0.0205 - (i === 2 ? 0.003 * smooth(fall / 0.2) : 0), 7); if (up) { const P = G.attributes.position; for (let r = 0; r <= 90; r++) { const c0 = C.getPointAt(r / 90), q = clamp01(Math.abs(c0.y - yb) / 0.3), z = lerp(1, lerp(0.22, 1, q ** 0.7), Math.min(1, k)); for (let v = 0; v <= 7; v++) { const x = r * 8 + v; P.setXYZ(x, c0.x + (P.getX(x) - c0.x) * z, c0.y + (P.getY(x) - c0.y) * z, c0.z + (P.getZ(x) - c0.z) * z); } } } out.push(G); }; if (a > 0) { seg(y0, yb - 0.004, -1); seg(yb + 0.004, y1, 1); } else seg(y0, y1, 0); }); return mergeGeometries(out)!; }, [t, fall]);
  useLayoutEffect(() => () => g.dispose(), [g]);
  return <><mesh geometry={g} material={ROPEM} castShadow frustumCulled={false} /><Inst g={hairG} m={HAIR} n={60} f={(i, o) => { const h = (q: number) => hash(i * 3.3 + q), tb = i % 2 ? 0.02 : 0.17, a = Math.max(0, fall - tb), q = h(1) * TAU, D = 1 - Math.exp(-a * 9), stay = i < 22; o.position.set(0.56 + (stay ? 0.03 : 0.04 + 0.4 * h(2) * D) * Math.cos(q), 4.86 + (h(3) - 0.5) * (stay ? 0.12 : 0.3 * D) + (stay ? 0 : 0.35 * a - 2.2 * a * a), (stay ? 0.03 : 0.04 + 0.4 * h(2) * D) * Math.sin(q) + 0.02); o.rotation.set(h(4) * 3 + 14 * a * (stay ? 0 : 1), h(5) * 6, h(6) * 3 + 9 * a * (stay ? 0 : 1)); o.scale.setScalar(a > 0 ? 1 : 0.001); }} /></>;
};
const flyG = (() => { const g = new THREE.PlaneGeometry(0.36, 0.13, 12, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, 0.05 * Math.cos(P.getX(i) * 11)); g.computeVertexNormals(); return g; })(), FLYM = std("#e9b98c", 0.8); FLYM.side = THREE.DoubleSide;
const street = (t: number): Shot => {
  const fall = t - FALL;
  if (t < 14.95) {
    // from the piano's height: how small she is
    return { k: curve(t, [[STREET, 1.5, 5.15, 1.5, 0.5, 2.4, 0.05, 58, -0.12], [14.6, 1.2, 5.0, 1.75, 0.46, 1.9, 0.15, 56, -0.04], [14.95, 0.95, 4.6, 1.9, 0.5, 1.0, 0.35, 50, 0.03]]), shake: hand(t, 0.008), expo: 1,
      body: <Street t={t}><Piano t={t} fall={fall} /><Lem t={t} rx={-0.95} nry={0.2} /></Street> };
  }
  if (t < FALL) {
    // the mouth
    const b = pLem(t), m = toW([0, -0.14, 0.5], b);
    const c = pLem(FALL - 0.2), q = toW([0, -0.14, 0.5], c), l = lerpV(q, m, 0.75);
    return { k: curve(t, [K(14.95, l, 1.0, 42, 0.3, 0.04, 0.09, 0.02), K(15.07, l, 0.6, 40, 0.16, -0.04, 0.02, 0.0), K(FALL, l, 0.42, 40, 0.0, -0.1, -0.06, 0.0)]), shake: hand(t, 0.006, 0.4), expo: 1,
      body: <Street t={t}><Lem t={t} /><>{Array.from({ length: 9 }).map((_, i) => { const a = t - 14.8 - i * 0.075; if (a <= 0 || a > 0.42) return null; const s = i % 2 ? 1 : -1; return <WordBead key={i} t={t} lite text={["bla", "bla", "and", "so", "bla", "then", "bla", "I", "bla"][i]} at={[m[0] + s * (0.1 + 0.55 * a) + 0.1 * a, m[1] + 0.08 + (hash(i) - 0.35) * 0.9 * a - 0.7 * a * a, m[2] + 1.0 * a]} rot={[0, 0.2, s * -0.5 * a]} s={0.42 * smooth(a / 0.1)} k={1 - smooth((a - 0.26) / 0.16)} halo={0.5} seed={i} />; })}</></Street> };
  }
  if (t < 15.64) {
    // the rope
    return { k: curve(t, [[FALL, 1.16, 5.3, 0.78, 0.56, 4.72, 0, 44, 0.12], [15.44, 1.1, 5.22, 0.74, 0.57, 4.74, 0, 42, 0.03], [15.64, 0.98, 5.2, 0.6, 0.57, 4.62, 0, 42, -0.05]]), shake: add3(hand(t, 0.004, 0.6), [0, 0.03 * ring(fall, 9, 8), 0]), expo: 1,
      body: <Street t={t}><Piano t={t} fall={fall} rope={false} /><Rope t={t} fall={fall} /><Lem t={t} rx={-1.0} nry={0.3} /></Street> };
  }
  if (t < 16.44) {
    // "Look out!"
    const b = pLook(t), at = numAt(t, 15.6, pLook), mouth = toW([0, -0.12, 0.5], b), rip = clamp01((t - LOOK + 0.25) / 0.22), o1 = hit(t - LOOK + 0.03, 0.34), o2 = hit(t - OUTW + 0.03, 0.42);
    const g: V3 = rip < 1 ? lerpV([-0.3, -0.14, 0.52], [0.34, -0.1, 0.78], rip) : kfV(t, [LOOK - 0.03, [0.34, -0.1, 0.78]], [LOOK + 0.04, [0.45, -0.5, 0.62]], [LOOK + 0.13, [-0.4, -0.62, 0.5]]), w = t - LOOK + 0.03;
    const E: V3 = [-0.84, 0.94, 0.7], Q: V3 = [-0.86, 0.5, 0.72], cup = on(t, OUTW - 0.12, 0.1);
    return { k: curve(t, [K(15.64, E, 0.74, 34, 0.42, 0.0, 0.08, 0), K(15.76, E, 0.8, 34, 0.4, 0.0, 0.04, 0.03), K(15.94, Q, 1.95, 54, 0.2, -0.08, -0.05), K(16.12, Q, 1.9, 54, 0.18, -0.08, -0.02), K(16.26, Q, 1.72, 56, 0.22, -0.1, 0.05), K(16.44, Q, 2.0, 56, 0.28, -0.12, 0.02)]), shake: add3(hand(t, 0.006, 0.8), [0, 0.03 * ring(t - LOOK, 10, 9) + 0.035 * ring(t - OUTW, 10, 9), 0]), expo: 1.02,
      body: <Street t={t}><Me t={t} b={b} blinks={false} pose={{ fear: kf(t, [15.64, 0.3], [15.72, 1]), lookX: kf(t, [15.62, 0.2], [15.7, 0.85]), lookY: kf(t, [15.62, 0], [15.7, 0.95], [16.1, 0.9], [16.2, 0.3]), mouth: 0.05, handL: [...lerpV(g, [-0.33, -0.2, 0.56], cup), 1], handR: mixG([0.74, 0.1, 0.35], [0.35, -0.2, 0.54], cup), flutter: 1 }} face={<><Yell k={rip < 0.6 ? 0 : Math.max(1.0 * o1, 1.15 * o2, 0.14)} /><Plaster k={1} rip={rip} /></>} /><Num t={t} t0={15.6} f={pLook} ry={0.12} />
        {w > 0 && w < 0.5 && <mesh geometry={flyG} material={FLYM} position={add3(toW([0.3, -0.05, 0.75], b), [0.5 * w, 0.5 * w - 1.2 * w * w, 1.7 * w])} rotation={[w * 9, 0.4 + w * 6, w * 13]} castShadow />}
        <Say t={t} at={LOOK} text="Look" from={mouth} num={at} ry={0.12} seed={6} s={1.15} tone={0.8} /><Say t={t} at={OUTW} text="out!" from={mouth} num={at} ry={0.12} seed={9} s={1.3} tone={1.2} /></Street> };
  }
  if (t < 17.45) {
    // one small step for Lemon
    const b = pLook(t), a = t - CRASH, du = on(t, CRASH, 0.08) * (1 - on(t, 17.35, 0.2)), py = pianoAt(fall)[1];
    return { k: curve(t, [[16.44, 0.12, 0.5, 5.3, -0.05, 1.9, 0.2, 54, -0.05], [16.7, 0.1, 0.5, 5.2, 0, 1.75, 0.2, 54, -0.02], [16.96, 0.06, 0.52, 5.0, 0.02, 1.05, 0.2, 54, 0.02], [17.1, 0.02, 0.56, 5.25, 0.0, 1.08, 0.2, 54, -0.03], [17.45, -0.02, 0.7, 4.6, -0.04, 1.12, 0.3, 52, 0.0]]), shake: add3(hand(t, 0.006, 0.4), [0.03 * ring(a, 13, 6), 0.09 * ring(a, 10, 6), 0]), expo: 1,
      body: <Street t={t}><Piano t={t} fall={fall} /><Lem t={t} o={{ look: [0.7, 0.4] }} w={0.84} /><Me t={t} b={b} blinks={false} shut={du > 0.4 && t < 17.22 ? "tight" : undefined} pose={{ fear: 1, lookX: 0.8, lookY: a < 0 ? clamp01(py / 2) : 0.2, mouth: a < 0 ? 0.9 : 0.5, handL: [...lerpV([-0.2, 0.25, 0.95], lerpV([-0.18, 0.1, 0.62], toB(HANDF, b), on(t, 17.25, 0.2)), Math.max(du, on(t, 17.25, 0.2))), 1], handR: mixG([0.85, 0.5, 0.45], [0.2, 0.12, 0.6], du), flutter: 1 }} /><Num t={t} t0={15.7} f={pLook} /><Keys a={a} /><Stars a={a} at={[0.55, 0.5, 0.7]} n={12} r={1.1} s={0.08} life={0.5} /></Street> };
  }
  // the hush
  const b = pLook(t), look = on(t, 17.6, 0.05), turn = on(t, 17.64, 0.13) * (1 - on(t, 17.93, 0.13)), sh = on(t, 18.06, 0.09), lem = pLem(t), ry = lerp(lem.ry!, 1.0, turn) - 0.45 * on(t, 17.93, 0.13), got = on(t, 17.74, 0.05);
  return {
    k: curve(t, [[17.45, -0.1, 1.0, 4.5, -0.34, 1.34, 0.7, 54, 0.04], [17.74, -0.06, 1.0, 4.3, -0.3, 1.08, 0.7, 52, 0.0], [17.95, 0.06, 0.98, 3.9, 0.02, 1.08, 1.1, 47, -0.01], [18.1, 0.1, 0.96, 3.6, 0.12, 1.08, 1.32, 45, 0], [FOUR, 0.12, 0.95, 3.35, 0.13, 1.06, 1.32, 43, 0]]), shake: hand(t, 0.004), expo: 1,
    body: (
      <Street t={t}><Piano t={t} fall={fall} />
        <Lem t={t} w={0.8} mouth={t < HUSH ? yak(t) : lerp(0.6, 0, sh)} shut={sh} lid={Math.max(hit(t - 18.12, 0.1), hit(t - 18.24, 0.1))} o={{ ry, hands: 0, look: [kf(t, [17.5, 0.6], [17.6, 1], [17.93, 1], [18.02, 0]), kf(t, [17.6, 0.3], [17.7, -0.2], [18.0, 0])], pose: { squash: 1 - 0.06 * ring(t - 17.4, 6, 6) - 0.05 * sh, handR: [...lerpV([0.92, 0.42, 0.35], [0.62, -0.32, 0.3], on(t, 17.62, 0.25)), 1], handL: [-0.6, -0.2, 0.35, 1], fear: 0.42 * look } }} />
        <Me t={t} b={b} blinks={false} pose={{ fear: lerp(1, 0.02, on(t, 17.8, 0.1)), mouth: 0.2, lookX: -0.2, lookY: kf(t, [17.45, 0.9], [17.72, 0.3], [17.8, 0.1]), blink: hit(t - 17.8, 0.12), handL: grab(HANDF, b), handR: [0.7, -0.25, 0.3, 1] }} face={<Shut k={got} color="#ff7000" />} />
        <Num t={t} t0={15.7} f={pLook} />
        <Bloom t={t} />
      </Street>
    ),
  };
};

/* ================= 5. FOUR LEFT ================= */
const pFour = (t: number): St => ({ p: [-0.95, 0, 0.45], ry: kf(t, [FOUR, 0.1], [19.0, 0.12], [20.3, 0.06], [20.55, 0.35]), rz: 0.025 * Math.sin(t * 2.2), rx: -0.06 * on(t, 18.7, 0.2) + 0.05 * hit(t - 18.42, 0.3), sq: 1 + 0.012 * Math.sin(t * 3.4) + 0.045 * SLOTS.reduce((q, s) => q + ring(t - s, 3.2, 6), 0) + 0.04 * on(t, 20.35, 0.2) });
const SAYS = ["I", "LOVE", "YOU", "NAN"];
const four = (t: number): Shot => {
  const b = pFour(t), a = SLOTS.map((s) => t - s), say = Math.max(...a.map((q, i) => (q > -0.05 && q < 0.34 ? Math.sin(PI * clamp01((q + 0.05) / 0.38)) * [0.55, 0.75, 0.5, 0.95][i] : 0))), i = SLOTS.filter((s) => t >= s - 0.08).length, row = spring01(t - 18.95, 2.4, 0.5);
  const near: V3 = lerpV([-0.5, -0.16, 0.6], [-0.56, 0.02, 0.5], on(t, 18.62, 0.25));
  return {
    k: ((q: number[]) => [...q.slice(0, 6), q[6] - 1.0 * SLOTS.reduce((z, m) => z + spring01(t - m, 3, 0.5), 0) * (1 - on(t, 20.4, 0.15)), q[7]])(curve(t, [K(FOUR, [-1.0, 0.64, 0.8], 1.5, 42, 0.14, 0.03, 0.04), K(18.6, [-0.99, 0.64, 0.8], 1.6, 42, 0.1, 0.0, 0.02), K(18.95, [-1.0, 0.61, 0.8], 2.12, 46, 0.04, -0.03, 0.0), K(19.6, [-1.0, 0.61, 0.8], 2.1, 46, 0.01, -0.04, -0.01), K(20.25, [-0.98, 0.61, 0.8], 2.02, 46, -0.04, -0.06, -0.02), K(20.55, [-0.92, 0.61, 0.8], 2.2, 46, -0.1, -0.09, -0.03)])), shake: hand(t, 0.004), expo: 1.02,
    body: (
      <Street t={t} nan={<Nan t={t} at={[0, 0, 0]} wave={0.6} />}><Piano t={t} fall={t - FALL} flower={false} />
        <Me t={t} b={b} blinks={false} held={<Held t={t} rot={[0.1, 0, 0.15 + 0.05 * Math.sin(t * 2.6)]} />} pose={{ mouth: Math.max(say, 0.1 + 0.25 * on(t, 20.4, 0.15)), lookX: t < 18.55 ? -0.55 : [0, -0.6, -0.2, 0.25, 0.6][i] * (1 - on(t, 20.42, 0.1)) + 0.5 * on(t, 20.42, 0.1), lookY: kf(t, [FOUR, -0.3], [18.55, -0.2], [18.65, 0.95], [20.4, 0.8], [20.5, 0.9]), blink: Math.max(hit(t - 18.5, 0.13), hit(t - 19.02, 0.12), hit(t - 20.3, 0.11)), handL: [...near, 1], handR: mixG([0.66, -0.36, 0.25], [0.13, -0.38, 0.47], on(t, 19.0, 0.2)), flutter: 0.15 }} brow={{ r: [0.03 + 0.05 * say, 0.03 + 0.05 * say], a: 0.35 }} />
        <Num t={t} t0={FOUR - 0.4} f={pFour} up={1.06} />
        {row > 0.01 && <Slots t={t} at={[-0.99, 1.4 + 0.02 * (1 - row), 0.62]} words={SAYS} fill={a.map((q) => clamp01(spring01(q, 3.2, 0.7)))} s={row} maxW={1.06} tone={0.1} />}
        <Puffs glow max={6} list={a.map((q, j) => ({ p: [-1.44 + 0.3 * j, 1.38, 0.62] as V3, s: 0.3, o: 0.45 * hit(q, 0.5) * (q > 0 ? 1 : 0), c: "#ffb040" }))} />
      </Street>
    ),
  };
};

/* ================= 6. THE SCREAM HE SWALLOWS ================= */
const LEGF: V3 = [-0.72, 1.72, -1.5];
const pTrot = (t: number): St => { const u = clamp01((t - 20.5) / (BONK - 20.5)), ph = ((t - 20.62) * PI) / 0.17, st = 1 - on(t, BONK - 0.02, 0.06); return { p: [lerp(-0.98, -0.2, u), 0.07 * Math.abs(Math.sin(ph)) * st, lerp(0.42, 0.95, u)], ry: lerp(0.95, 0.35, on(t, BONK - 0.1, 0.1)), rz: 0.09 * Math.sin(ph) * st, rx: 0.05 * st - 0.06, sq: 1 + 0.05 * Math.cos(2 * ph) * st - 0.2 * hit(t - BONK, 0.12) + 0.3 * hit(t - BONK - 0.08, 0.3) }; };
const HB: V3 = [-0.1, 0, 1.0];
const press = (t: number) => Math.min(1, 0.45 * spring01(t - HOLD, 4, 0.4) + 0.3 * spring01(t - 22.12, 4, 0.4) + 0.27 * spring01(t - 22.62, 4, 0.4));
const pHold = (t: number): St => { const k = press(t); return { p: [HB[0] + 0.006 * k * Math.sin(t * 67), 0, HB[2]], ry: 0.12 + 0.1 * Math.sin(t * 1.4), rz: 0.02 * k * Math.sin(t * 59) + 0.05 * on(t, 22.6, 0.2), sq: 1 + 0.03 * Math.sin(t * 45) * k - 0.07 * ring(t - HOLD, 5, 6) - 0.05 * ring(t - 22.12, 5, 6) - 0.05 * ring(t - 22.62, 5, 6) + 0.09 * k }; };
const TIP = 22.92, IN = 23.8, HX = 3.25, HZ = -0.95;
/** the way behind the wall and back: x, z at a few times */
const WAY: [number, number, number][] = [[TIP, 0.55, 1.45], [23.2, 1.32, 1.2], [23.45, 1.84, 0.7], [23.62, 2.1, -0.15], [IN, 3.05, HZ + 0.05], [SCREAM, HX, HZ], [24.95, HX, HZ], [25.26, 2.9, -0.45], [25.36, 2.0, -0.2], [25.52, 1.78, 1.0], [25.95, 1.72, 1.3], [26.2, 1.4, 1.9], [26.55, 0.75, 3.1]];
const way = (t: number): [number, number] => { let i = 0; while (i < WAY.length - 2 && t > WAY[i + 1][0]) i++; const a = WAY[i], b = WAY[i + 1], p = WAY[Math.max(0, i - 1)], q = WAY[Math.min(WAY.length - 1, i + 2)], u = clamp01((t - a[0]) / (b[0] - a[0])), f = (c: 1 | 2) => { const h = b[0] - a[0], m0 = ((b[c] - p[c]) / Math.max(1e-6, b[0] - p[0])) * h, m1 = ((q[c] - a[c]) / Math.max(1e-6, q[0] - a[0])) * h, k = Math.abs(b[c] - a[c]) < 1e-4 ? 0 : 1, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * m0 * k + (-2 * u3 + 3 * u2) * b[c] + (u3 - u2) * m1 * k; }; return [f(1), f(2)]; };
const yell = (t: number) => on(t, SCREAM + 0.02, 0.08) * (1 - on(t, 24.95, 0.3));
const pHide = (t: number): St => {
  const [x, z] = way(t), [x2, z2] = way(t + 0.03), [x1, z1] = way(t - 0.03), hid = on(t, IN - 0.04, 0.1) * (1 - on(t, 25.2, 0.1)), y = yell(t), v = Math.hypot(x2 - x1, z2 - z1) / 0.06, dir = v > 0.15 ? Math.atan2(x2 - x1, z2 - z1) : 0, stop = on(t, 25.46, 0.12) * (1 - on(t, 25.98, 0.12)), lift = 0.55 * on(t, 24.5, 0.2) * (1 - on(t, 24.98, 0.2)), step = t > 25.9 ? 0.03 * Math.abs(Math.sin((t * PI) / 0.2)) : t < IN ? 0.03 * Math.abs(Math.sin(t * 60)) : 0;
  return { p: [x + 0.012 * y * Math.sin(t * 73), step + lift, z], ry: lerp(lerp(t < IN ? Math.min(1.25, dir) : dir, 0, hid), 0.05, stop), rx: 0.13 * hid * on(t, SCREAM - 0.05, 0.05) - 0.03, rz: (t < IN ? 0.05 * Math.sin(t * 30) : 0.03 * Math.sin((t * PI) / 0.2) * (t > 25.95 ? 1 : 0)) + 0.03 * y * Math.sin(t * 61), sq: (t < IN ? 1.12 : 1) + 0.05 * y * Math.sin(t * 57) - 0.16 * hit(t - SCREAM, 0.2) - 0.06 * ring(t - 25.5, 3, 5) + 0.05 * hit(t - 25.72, 0.3) };
};
const pig = (() => { const lo = new THREE.SphereGeometry(1, 14, 10), P = (p: V3, s: V3, c: string, r: V3 = [0, 0, 0]) => { const g = lo.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s))), n = g.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; };
  const body = mergeGeometries([P([0, 0.12, 0], [0.105, 0.1, 0.15], "#8d99ad", [-0.25, 0, 0]), P([0, 0.12, 0.05], [0.09, 0.085, 0.1], "#a9b3c4"), P([0, 0.12, -0.18], [0.05, 0.014, 0.11], "#5c677c", [0.25, 0, 0]), ...[-1, 1].flatMap((s) => [P([s * 0.035, 0.015, 0.02], [0.02, 0.012, 0.035], "#e0705a"), P([s * 0.035, 0.05, 0.0], [0.009, 0.04, 0.009], "#e0705a")])])!;
  const head = mergeGeometries([P([0, -0.03, -0.01], [0.055, 0.075, 0.055], "#5f9a83"), P([0, 0.05, 0.015], [0.062, 0.06, 0.062], "#55738a"), P([0, 0.04, 0.085], [0.015, 0.012, 0.035], "#e6a13c"), P([0, 0.056, 0.072], [0.019, 0.012, 0.013], "#efe7d6"), ...[-1, 1].flatMap((s) => [P([s * 0.036, 0.07, 0.05], [0.026, 0.03, 0.022], "#fbf7ec"), P([s * 0.04, 0.07, 0.069], [0.012, 0.015, 0.008], "#15101a")])])!;
  const wing = mergeGeometries([P([0, 0, -0.03], [0.022, 0.07, 0.13], "#77839a"), P([0.006, -0.01, -0.09], [0.018, 0.045, 0.1], "#5c677c")])!; return { body, head, wing, m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }) }; })();
/** a pigeon on its feet. turn = head, flap 0..1 = wings out, fluff = puffed up */
const Pigeon: React.FC<{ t: number; at: V3; ry?: number; turn?: number; nod?: number; flap?: number; fluff?: number; s?: number }> = ({ t, at, ry = 0, turn = 0, nod = 0, flap = 0, fluff = 0, s = 1 }) => <group position={at} rotation={[0, ry, 0]} scale={[s * (1 + 0.3 * fluff), s * (1 + 0.12 * fluff), s * (1 + 0.2 * fluff)]}><mesh geometry={pig.body} material={pig.m} castShadow /><group position={[0, 0.22, 0.1]} rotation={[nod, turn, 0]}><mesh geometry={pig.head} material={pig.m} castShadow /></group>{[-1, 1].map((d) => <group key={d} position={[d * 0.095, 0.15, 0.02]} rotation={[0, 0, d * flap * (1.1 + 0.6 * Math.sin(t * 55))]}><mesh geometry={pig.wing} material={pig.m} castShadow /></group>)}</group>;
const featG = (() => { const g = new THREE.PlaneGeometry(1, 1, 4, 8), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) + 0.5; P.setXYZ(i, x * 0.4 * Math.sin(PI * Math.min(1, 0.06 + y * 0.92)) ** 0.7, y - 0.5, 0.22 * Math.sin(y * PI) - 0.25 * x * x); } g.computeVertexNormals(); return g; })(), FEATM = new THREE.MeshStandardMaterial({ color: "#e9e2d4", roughness: 0.9, side: THREE.DoubleSide });
/** the cushion lets go: feathers shoot up and rock slowly down */
const Feathers: React.FC<{ t: number; a: number; at: V3; n?: number; v?: number; s?: number }> = ({ t, a, at, n = 46, v = 1, s = 0.1 }) => (a <= 0 ? null : <Inst g={featG} m={FEATM} n={n} f={(i, o) => { const h = (q: number) => hash(i * 5.7 + q), q = h(1) * TAU, D = 1 - Math.exp(-a * (3.2 + 2 * h(2))), R = v * (0.25 + 1.25 * h(3)), sw = Math.sin(t * (2 + h(4)) + i) * smooth(a / 0.6), y = at[1] + v * (0.6 + 1.5 * h(5)) * D - 0.42 * (0.7 + 0.6 * h(6)) * Math.max(0, a - 0.12); o.position.set(at[0] + R * Math.cos(q) * D + 0.14 * sw, Math.max(0.03, y), at[2] + 0.7 * R * Math.sin(q) * D + 0.25 * D); o.rotation.set(1.1 + 0.6 * sw + 6 * (1 - D), q + 0.4 * sw, 0.7 * sw + 5 * (1 - D)); o.scale.setScalar(s * (0.6 + 0.8 * h(7)) * smooth(a / 0.05)); }} />);
const puffsUp = (t: number, k: number, at: V3, n: number, h: number): Puff[] => k <= 0.01 ? [] : Array.from({ length: n }).map((_, i) => { const u = (t * 2.1 + i / n) % 1, s = i % 2 ? 1 : -1; return { p: [at[0] + s * (0.06 + 0.42 * u * k) + 0.04 * Math.sin(i * 3 + t * 8), at[1] + h * u * (0.75 + 0.4 * hash(i)), at[2] + 0.06 * Math.sin(i * 2)] as V3, s: (0.06 + 0.24 * u) * (0.6 + 0.4 * k), o: 0.8 * k * (1 - u) ** 1.3, c: "#f1ebe4", r: i + u * 2 }; });
const scream = (t: number): Shot => {
  const wreck = <Piano t={t} fall={t - FALL} flower={false} />;
  if (t < 21.3) {
    // off he goes; something up there is not finished falling
    const b = pTrot(t), ph = ((t - 20.62) * PI) / 0.17, c = mid(b);
    return { k: curve(t, [[20.55, 0.25, 0.5, 3.35, -0.75, 1.3, 0.2, 48, 0.05], [20.85, 0.12, 0.5, 3.5, -0.66, 1.32, 0.2, 48, 0.02], [21.15, 0.1, 0.5, 3.35, -0.45, 1.1, 0.4, 48, -0.02], [21.3, 0.12, 0.42, 3.0, -0.3, 0.7, 0.7, 46, -0.05]]), shake: hand(t, 0.006), expo: 1,
      body: <Street t={t}>{wreck}<Leg t={t} a={t - BONK} from={LEGF} to={toW([0.24, -0.76, 0.22], pTrot(BONK))} /><Me t={t} b={b} blinks={false} held={<Held t={t} droop={0.15 + 0.15 * Math.sin(ph)} />} pose={{ mouth: 0.75, run: 0.85, stride: ph + PI / 2, handL: [-0.62, 0.2 + 0.08 * Math.sin(ph), 0.42, 1], handR: [0.74, -0.05 + 0.2 * Math.sin(ph), 0.1 - 0.25 * Math.sin(ph), 1] }} brow={{ r: [0.06, 0.06], a: 0.3 }} shut={t > 20.7 ? "joy" : undefined} /><Num t={t} t0={20.3} f={pTrot} ry={Math.atan2(0.12 - c[0], 3.3 - c[2])} /></Street> };
  }
  if (t < 21.58) {
    // the foot
    const b = pTrot(t), f = toW([0.24, -0.88, 0.2], pTrot(BONK)), a = t - BONK, bump = clamp01(spring01(a - 0.08, 4, 0.4));
    return { k: curve(t, [[21.3, f[0] + 0.42, 0.3, f[2] + 1.0, f[0], 0.28, f[2], 48, 0.08], [BONK, f[0] + 0.38, 0.27, f[2] + 0.92, f[0], 0.2, f[2], 46, 0.04], [21.58, f[0] + 0.26, 0.24, f[2] + 0.72, f[0] + 0.02, 0.15, f[2] + 0.05, 42, -0.04]]), shake: [0.012 * ring(a, 15, 8), 0.05 * ring(a, 12, 8), 0], expo: 1.02,
      body: <Street t={t}>{wreck}<Leg t={t} a={a} from={LEGF} to={toW([0.24, -0.76, 0.22], pTrot(BONK))} /><Me t={t} b={b} blinks={false} held={<Held t={t} />} pose={{ mouth: 0.1, fear: a > 0 ? 1 : 0, run: 0.4 * (1 - on(t, BONK - 0.03, 0.05)) }} />{a > 0.05 && <mesh geometry={BALL} material={RED} position={toW([0.235, -0.85, 0.25], b)} scale={[0.05 * bump, 0.062 * bump * (1 + 0.15 * Math.sin(t * 40)), 0.05 * bump]} />}<Stars a={a} at={[f[0], 0.16, f[2] + 0.15]} n={10} r={0.42} s={0.05} life={0.35} /><Puffs max={14} list={a > 0 ? Array.from({ length: 12 }).map((_, i) => { const u = clamp01(a / 0.4), q = (i / 12) * TAU; return { p: [f[0] + (0.1 + 0.45 * u) * Math.cos(q), 0.05 + 0.08 * u, f[2] - 0.05 + 0.25 * u * Math.sin(q)] as V3, s: 0.04 + 0.08 * u, o: 0.4 * (1 - u), c: "#d9c3a2" }; }) : []} /></Street> };
  }
  if (t < TIP) {
    // it wants out. It is not coming out
    const b = pHold(t), k = press(t), pu = kf(t, [21.66, 0], [22.1, 0.34], [22.6, 0.62], [22.88, 0.97]), esc = Math.max(0.6 * Math.sin(PI * clamp01((t - 22.26) / 0.26)), Math.sin(PI * clamp01((t - 22.64) / 0.27))), st = kf(t, [22.1, 0], [22.3, 0.35], [22.62, 0.5], [22.86, 1]), eye = Math.max(0.2 * k, hit(t - 21.86, 0.1), hit(t - 22.32, 0.1));
    const Q: V3 = [-0.1, 0.62, 1.36]; return { k: curve(t, [K(21.58, Q, 1.35, 46, 0.0, 0.04, -0.06), K(21.72, Q, 1.86, 48, 0.02, 0.0, 0.02), K(22.12, Q, 1.78, 48, 0.06, -0.02, -0.03), K(22.6, Q, 1.66, 48, 0.0, -0.04, 0.04), K(TIP, Q, 1.4, 50, 0.06, -0.05, -0.07)]), shake: hand(t, 0.005 + 0.004 * k, 0.3 + 2.2 * k), expo: 1,
      body: <Street t={t}>{wreck}<Me t={t} b={b} blinks={false} tint={flush(pu)} held={<Held t={t} droop={0.05 + 0.1 * Math.sin(t * 44) * k} rot={[0.1, 0, 0.12 + 0.12 * k * Math.sin(t * 53)]} />} pose={{ mouth: 0, fear: 0.35 + 0.4 * k, lookX: kf(t, [21.7, 0], [22.3, 0], [22.36, 0.5], [22.7, 0.5], [22.78, -0.5]), lookY: kf(t, [21.62, -0.9], [21.8, 0], [21.95, 0.95], [22.28, 0.95], [22.34, 0.1]), blink: eye, liftR: 0.55 + 0.1 * Math.sin(t * 21), handL: [...lerpV([-0.72, 0.02, 0.42], [-0.5, -0.4 + 0.03 * Math.sin(t * 57) * k, 0.5], on(t, 21.7, 0.2)), 1], handR: [...lerpV([0.74, 0.02, 0.36], [0.44, -0.42 + 0.03 * Math.sin(t * 63) * k, 0.52], on(t, 21.7, 0.2)), 1], flutter: k }} face={<Mouthful t={t} k={k} purple={pu} steam={st} />} /><Num t={t} t0={21.4} f={pHold} up={0.9} rattle={clamp01(0.1 + 0.5 * k + 0.7 * esc)} />{esc > 0.02 && <WordBead t={t} text="A" at={toW([0.01 * Math.sin(t * 60), -0.16, 0.47 + 0.14 * esc], b)} s={0.3 + 0.55 * esc} rot={[0, 0.12, 0.2 * Math.sin(t * 47)]} tone={1.6} halo={0.8} />}
        <Puffs glow max={3} list={[{ p: add3(toW([0, -0.15, 0.5], b), [0, 0, 0.04]), s: 0.16 + 0.05 * Math.sin(t * 30), o: 0.35 * k * (0.6 + 0.4 * Math.sin(t * 37)), c: "#ff8a30" }]} /></Street> };
  }
  // one move: along the street on tiptoe, over the wall, into the cushion, and back
  const b = pHide(t), y = yell(t), out = t > 25.15, pu = out ? 0 : t < 24.3 ? 1 : kf(t, [24.5, 1], [25.0, 0]), k = out ? 0 : t < SCREAM ? 1 : 1 - on(t, SCREAM, 0.06), sqz = on(t, SCREAM - 0.06, 0.08) * (1 - on(t, 24.9, 0.2)), hid = on(t, IN - 0.1, 0.12) * (1 - on(t, 25.15, 0.08)), jig = 0.013 * y, W: V3 = [4.6 + jig * Math.sin(t * 79), 0.02 * y * Math.abs(Math.sin(t * 43)), 0.55 + jig * Math.sin(t * 67)];
  const cu0: V3 = [2.02, 0.36, 1.02], got = on(t, 23.3, 0.12), cuB = toW([0.03, -0.17, 0.66], b), cu = lerpV(cu0, cuB, got), leaf = on(t, 25.58, 0.1) * (1 - on(t, 25.86, 0.12)), dull = on(t, 26.0, 0.55), walk = on(t, 25.95, 0.1), ph = (t * PI) / 0.2, pop = t - 24.56;
  const top: V3 = [HX, 1.35 + b.p[1], HZ];
  return {
    k: curve(t, [[TIP, 1.0, 0.6, 4.7, 0.8, 1.05, 1.3, 46, 0.05], [23.2, 1.75, 0.66, 4.55, 1.55, 1.06, 1.1, 46, -0.03], [23.5, 2.5, 1.5, 4.1, 2.25, 1.05, 0.4, 47, 0.03], [23.72, 3.0, 3.0, 2.5, 2.85, 1.0, -0.4, 47, 0.04], [23.9, 3.2, 3.5, 0.5, 3.22, 0.8, -0.85, 46, 0.03], [24.4, 3.32, 3.2, 0.16, 3.25, 0.86, -0.82, 43, -0.05], [24.6, 3.15, 2.5, 3.0, 3.15, 1.5, -0.1, 47, -0.02], [24.78, 2.95, 1.35, 5.1, 2.92, 1.5, 0.3, 46, 0.02], [25.25, 2.6, 1.15, 5.15, 2.5, 1.3, 0.4, 46, 0], [25.5, 2.02, 1.0, 4.5, 1.92, 1.2, 0.9, 46, -0.01], [25.95, 1.74, 0.95, 4.3, 1.68, 1.16, 1.2, 46, 0], [26.55, 1.72, 0.8, 4.5, 1.55, 0.95, 1.2, 46, 0.02]]),
    shake: add3(hand(t, 0.005, 0.3), [0.02 * y * Math.sin(t * 87), 0.028 * y * Math.sin(t * 71), 0]), expo: 1 - 0.16 * dull,
    body: (
      <Street t={t} shadowAt={[2.4, 0, 0]} dusk={0.16 * dull} rain={0.5 * on(t, 26.15, 0.35)}>{t < 23.75 && wreck}
        <group position={W} rotation={[0.012 * y * Math.sin(t * 61), 0, 0.01 * y * Math.sin(t * 53)]} scale={[-1, 1, 1]}><Wall /></group>
        <Me t={t} b={b} blinks={false} tint={flush(pu)} held={<Held t={t} droop={out ? 0.12 : 0.1 + 0.15 * y * Math.sin(t * 50)} rot={[0.1, -0.8 * b.ry! * (t < IN ? 1 : 0), 0.12]} />} pose={{ mouth: out ? 0.12 : 0, fear: out ? 0 : 0.6, lookX: out ? kf(t, [25.4, 0], [25.6, -0.5], [25.8, 0.5], [25.95, 0]) : 0.8 * (1 - hid), lookY: out ? kf(t, [25.5, 0.1], [25.6, 0.5], [25.9, 0]) : 0, blink: out ? hit(t - 25.5, 0.16) : 0.12, pedal: t < IN ? 0.55 : 0, phase: t * 95, run: walk * 0.8, stride: ph,
          handL: out ? [-0.6, -0.12 + 0.05 * Math.sin(ph) * walk, 0.38, 1] : mixG([-0.72, 0.05, 0.4], toB(add3(cu, [-0.2, -0.02, 0]), b), hid), handR: out ? mixG([0.7, -0.32, 0.25], [0.24 + 0.05 * Math.sin((t - 25.58) * 24), 0.62, 0.12], leaf) : mixG([0.74, 0.0, 0.36], toB(add3(cu, [0.2 * hid + 0.1 * (1 - hid), -0.02, 0]), b), on(t, 23.16, 0.12)), flutter: leaf + y }} brow={{ r: [0.05 * leaf, 0.09 * leaf] }} shut={!out && hid > 0.4 ? "tight" : undefined} face={out ? undefined : <><Mouthful t={t} k={k} purple={pu} steam={t < IN ? 0.6 : 0.8 * y} /></>} />
        <Num t={t} t0={TIP} f={pHide} rattle={out ? 0 : 0.5 + 0.5 * y} ry={0} rx={-0.95 * on(t, 23.55, 0.25) * (1 - on(t, 24.45, 0.2))} />
        {!out && <Cushion at={cu} rot={[0.1 * (1 - got) - 0.1, lerp(0, PI + b.ry!, got), 0.5 * (1 - got)]} squash={sqz * (0.8 + 0.2 * Math.sin(t * 57))} s={1.18} />}{sqz > 0.02 && t < 24.5 && <Puffs glow max={3} list={[{ p: add3(cu, [0, 0.12, 0.06]), s: 0.34 + 0.05 * Math.sin(t * 41), o: 0.5 * sqz * (0.7 + 0.3 * Math.sin(t * 53)), c: "#ff7a30" }]} />}{t > 24.02 && t < 24.6 && <Feathers t={t} a={t - 24.02} at={add3(cu, [0, 0.1, 0])} n={9} v={0.5} s={0.09} />}
        {[[2.72, 0.35, 0], [3.95, -0.5, 1], [4.3, 0.2, 2]].map(([x, r, i]) => { const a = t - 24.56 - 0.03 * i, j = Math.sin(PI * clamp01(a / 0.34)); return <Pigeon key={i} t={t + i} at={[x + 0.02 * y * Math.sin(t * 83 + i * 2), 1.86 + 0.03 * y * Math.abs(Math.sin(t * 37 + i)) + 0.38 * j, 0.38]} ry={r + 0.1 * Math.sin(t * 60 + i) * y} s={1.12} fluff={0.9 * y + 0.5 * on(t, 24.6, 0.1) * (1 - on(t, 25.6, 0.4))} flap={j > 0.02 ? 1 : 0.12 * y} turn={kf(t, [23.6, 0], [23.75, i === 0 ? 0.5 : -0.7], [25.2, i === 0 ? 0.5 : -0.7], [25.32, i === 0 ? 1.2 : -1.3 + 0.0 * i], [25.55, i === 0 ? 1.2 : -1.3], [25.7, i === 0 ? -0.7 : -0.9])} nod={0.35 * on(t, 23.7, 0.1) * (1 - on(t, 24.5, 0.1))} />; })}
        {t < 25.4 && <Puffs max={44} list={[...puffsUp(t, on(t, 24.62, 0.12) * (1 - on(t, 25.12, 0.2)), top, 26, 1.25), ...(t < IN ? puffsUp(t, 0.5, add3(mid(b), [0, 0.45, 0]), 12, 0.5) : [])]} />}
        <Feathers t={t} a={pop} at={[HX, 1.3, HZ + 0.4]} n={60} v={1.15} s={0.13} />
        {t > 25.52 && (() => { const a = t - 25.52, q = toW([0, -0.16, 0.55], pHide(25.56)); return <mesh geometry={featG} material={FEATM} position={[q[0] - 0.75 * (1 - Math.exp(-a * 2.6)), q[1] + 0.12 * Math.sin(a * 3) - 0.1 * a, q[2] + 0.3 * (1 - Math.exp(-a * 4))]} rotation={[0.5, 0.3, 1.2 + 0.7 * Math.sin(a * 5)]} scale={0.12 * smooth(a / 0.08)} />; })()}
      </Street>
    ),
  };
};

export const SceneA: React.FC<{ t: number }> = ({ t }) => {
  const s = t < TOE ? shower(t) : t < WRITE ? den(t) : t < STREET ? write(t) : t < FOUR ? street(t) : t < 20.55 ? four(t) : scream(t);
  return <><Rig k={s.k} shake={s.shake ?? [0, 0, 0]} /><Exposure value={s.expo ?? 1} />{s.body}<Look bloom={0.5} threshold={1} ao={0} /></>;
};
