/* 4.27 to 34.72 s: Monday, Tuesday, Wednesday, today, and up through the roof. One function per shot: a camera and what stands in front of it.
 * All of it is a pure function of t. Pip tells it to the lens. Heights in metres, Pip is 1.2 tall until 30.45. */
import React, { useLayoutEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Exposure } from "../core/rig";
import { peelBump } from "../hop/textures";
import { V3, clamp01, hash, lerp, lerpV, smooth } from "../kit";
import { Look } from "../kit/look";
import { add3, hit, ring, spring01, talk, wobble } from "../kit/motion";
import { S } from "../kit/actor";
import { BALL, DOT, skin } from "../tall/cast";
import { G4, Hero, St, mixG, toB, toW } from "../tall/pip";
import { Clive, Kitten, LemonDragged, NanL, Tache, Tie, Trainer } from "./cast";
import { Bath, CLIVE_SEAT, Debris, HOLE, Kitchen, penAt } from "./kitchen";
import { AirPuffs, Berg, BergFar, CatSea, CloudTop, Doorway, FrontDoor, LAMPPOST, Lane, RoofTop, ShoeMarch, bergTop } from "./outside";
import { BATH, BERG, BITE, BURST, CLOUDS, CROSS, DOOR, GROW0, HEADS, KNOCK, LEMFLY, LEMON, LINE, MEOW, MEW, MON, OPEN, REVEAL, ROOF, SHOES, TODAY, TUE, WED, rowsAt } from "./timeline";

const PI = Math.PI, TAU = PI * 2;
/* ---------------- time helpers ---------------- */
type K1 = [number, number];
/** a value through keys, easing into each one */
const kf = (t: number, ...k: K1[]) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) return lerp(k[i - 1][1], k[i][1], smooth((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return k[k.length - 1][1]; };
const on = (t: number, a: number, d: number) => smooth((t - a) / d);
/** any keys [t, ...values], a smooth curve through all of them, still moving at both ends */
const curve = (t: number, K: number[][]): number[] => {
  const n = K.length; let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], h = b[0] - a[0], u = clamp01((t - a[0]) / h), m = (j: number, c: number) => { const p = K[Math.max(0, j - 1)], q = K[Math.min(n - 1, j + 1)]; return (q[c] - p[c]) / (q[0] - p[0]); };
  const u2 = u * u, u3 = u2 * u; return a.slice(1).map((_, c) => (2 * u3 - 3 * u2 + 1) * a[c + 1] + (u3 - 2 * u2 + u) * h * m(i, c + 1) + (-2 * u3 + 3 * u2) * b[c + 1] + (u3 - u2) * h * m(i + 1, c + 1));
};
const g3 = (t: number, K: [number, G4 | V3][]): G4 => { if (t <= K[0][0]) return [K[0][1][0], K[0][1][1], K[0][1][2], 1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mixG(K[i - 1][1], K[i][1], smooth((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); const q = K[K.length - 1][1]; return [q[0], q[1], q[2], 1]; };
const g4 = (p: V3, w = 1): G4 => [p[0], p[1], p[2], w];
const hand = (t: number, size = 0.006, rough = 0): V3 => [size * (wobble(t, 1.1, 1) + rough * wobble(t, 11, 2)), size * (wobble(t, 1.3, 3) + rough * wobble(t, 13, 4)), 0];
type Shot = { c: number[]; sh?: V3; near?: number; ex?: number; body: React.ReactNode };
const Rig: React.FC<{ s: Shot }> = ({ s: { c: k, sh = [0, 0, 0], near = 0.05 } }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => { camera.position.set(k[0] + sh[0], k[1] + sh[1], k[2] + sh[2]); camera.up.set(0, 1, 0); camera.lookAt(k[3] + sh[0], k[4] + sh[1], k[5]); camera.rotateZ(k[7]); camera.fov = k[6]; camera.near = near; camera.far = 420; camera.updateProjectionMatrix(); });
  return null;
};
/** mouth of whoever says these lines */
const say = (t: number, ...ids: string[]) => Math.max(0, ...ids.map((id) => talk(t, LINE(id))));
const kOf = (t: number, id: string) => rowsAt(t).find((r) => r.id === id)?.k ?? 0;

/* ---------------- small things ---------------- */
const matte = (c: string, r = 0.7, fill = 0.08) => skin(c, { r, rim: 0.3, fill });
const CYL = new THREE.CylinderGeometry(1, 1, 1, 24), CONE = new THREE.ConeGeometry(1, 1, 14), BOXG = new THREE.BoxGeometry(1, 1, 1), ROCK = new THREE.IcosahedronGeometry(1, 0), TORUS = new THREE.TorusGeometry(1, 0.2, 10, 28), SHADE = new THREE.CylinderGeometry(0.075, 0.27, 0.17, 32, 1, true);
const creamM = matte("#e8e0d0", 0.45, 0.1), mugM = matte("#3f7fb8", 0.35), teaM = matte("#8a4a20", 0.2), crayM = matte("#e23a2e", 0.55), cray2M = matte("#f2b02c", 0.8), plastM = matte("#e6dcc6", 0.95, 0.14), plateM = skin("#dfe6ea", { r: 0.18, rim: 0.3, fill: 0.08, coat: 0.5 }), plateB = skin("#3f7fb8", { r: 0.25, rim: 0.3, fill: 0.08 });
const shadeM = skin("#2f8a7a", { r: 0.35, coat: 0.5, rim: 0.3, fill: 0.1, side: THREE.DoubleSide }), bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd890").multiplyScalar(1.25) }), cordM = matte("#2b2026", 0.6), boardW = matte("#caa36a", 0.8);
const dustM = new THREE.MeshBasicMaterial({ color: "#e6d8bc", transparent: true, opacity: 0.4, depthWrite: false }), streakM = new THREE.MeshBasicMaterial({ color: "#fff4e0", transparent: true, opacity: 0.35, depthWrite: false }), foamM = skin("#e6e7ea", { r: 0.3, rim: 0.5, fill: 0.16 }), dropM = skin("#bfe6ff", { r: 0.05, gloss: 1.2, rim: 0.8, fill: 0.3 });
/** a burst of dust that spreads along the ground */
const Dust: React.FC<{ a: number; at: V3; s: number; dir?: V3; n?: number }> = ({ a, at, s, dir = [0, 0, 0], n = 8 }) => a <= 0 || a > 0.55 ? null : <>{Array.from({ length: n }).map((_, i) => { const q = a / (0.34 + 0.2 * hash(i)); if (q >= 1) return null; const w = (i / n) * TAU, e = 1 - (1 - q) ** 2; return <mesh key={i} geometry={BALL} material={dustM} position={[at[0] + s * (Math.cos(w) + dir[0]) * e, at[1] + s * (0.3 + dir[1]) * e, at[2] + s * (Math.sin(w) * 0.7 + dir[2]) * e]} scale={s * 0.32 * Math.sin(PI * Math.min(1, q + 0.15))} />; })}</>;
/** speed lines along the way somebody goes (from a to b) */
const Streaks: React.FC<{ t: number; a: V3; b: V3; w: number; r: number; n?: number; v?: number }> = ({ t, a, b, w, r, n = 14, v = 1 }) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); return <>{Array.from({ length: n }).map((_, i) => { const u = (t * 2.4 * v + hash(i * 3.3)) % 1, an = i * 2.4, R = w * (0.75 + 0.5 * hash(i * 7)), p = A.clone().addScaledVector(d, u).add(new THREE.Vector3(Math.cos(an) * R, 0, Math.sin(an) * R).applyQuaternion(q)); return <mesh key={i} geometry={DOT} material={streakM} position={p} quaternion={q} scale={[r, L * (0.05 + 0.07 * hash(i)) * Math.sin(PI * u), r]} />; })}</>; };
/** the kitchen ceiling lamp: `at` = top of the shade */
const Lamp: React.FC<{ at: V3; rot?: V3; cord?: number; s?: number }> = ({ at, rot = [0, 0, 0], cord = 0, s = 1 }) => <group position={at} rotation={rot} scale={s}><mesh geometry={SHADE} material={shadeM} position={[0, -0.085, 0]} castShadow /><mesh geometry={TORUS} material={creamM} position={[0, -0.17, 0]} rotation={[PI / 2, 0, 0]} scale={[0.268, 0.268, 0.05]} /><mesh geometry={DOT} material={bulbM} position={[0, -0.12, 0]} scale={0.055} /><mesh geometry={CYL} material={cordM} position={[0, 0.015, 0]} scale={[0.03, 0.04, 0.03]} />{cord > 0 && <mesh geometry={CYL} material={cordM} position={[0, cord / 2, 0]} scale={[0.007, cord, 0.007]} />}</group>;
const Mug: React.FC<{ at: V3; rot?: V3 }> = ({ at, rot = [0, 0, 0] }) => <group position={at} rotation={rot}><mesh geometry={CYL} material={mugM} scale={[0.085, 0.17, 0.085]} castShadow /><mesh geometry={CYL} material={teaM} position={[0, 0.082, 0]} scale={[0.074, 0.01, 0.074]} /><mesh geometry={CYL} material={creamM} position={[0, 0.02, 0]} scale={[0.0865, 0.03, 0.0865]} /><mesh geometry={TORUS} material={mugM} position={[0.1, 0, 0]} scale={[0.05, 0.06, 0.06]} /></group>;
const Crayon: React.FC<{ at: V3; rot?: V3; s?: number }> = ({ at, rot = [0, 0, 0], s = 1 }) => <group position={at} rotation={rot} scale={s}><mesh geometry={CYL} material={crayM} scale={[0.03, 0.26, 0.03]} castShadow /><mesh geometry={CONE} material={crayM} position={[0, 0.165, 0]} scale={[0.024, 0.07, 0.024]} /><mesh geometry={CYL} material={cray2M} position={[0, -0.02, 0]} scale={[0.0315, 0.15, 0.0315]} /></group>;
const Plate: React.FC<{ at: V3; rot?: V3 }> = ({ at, rot = [0, 0, 0] }) => <group position={at} rotation={rot}><mesh geometry={CYL} material={plateM} scale={[0.15, 0.014, 0.15]} castShadow /><mesh geometry={TORUS} material={plateB} position={[0, 0.006, 0]} rotation={[PI / 2, 0, 0]} scale={[0.128, 0.128, 0.03]} /></group>;
const peel = peelBump(); peel.repeat.set(2, 2);
const cheekM = skin("#ff7000", { r: 0.46, bump: peel, bumpK: 1.6, coat: 0.45, sheen: "#ffb070", rim: 0.55, fill: 0.2, paint: "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.,.13,.08), .5*(1.-smoothstep(.1,.75,length(vO.xy))));" });
/** hamster cheeks for Hero's hat slot (body space) */
const Cheeks: React.FC<{ l: number; r: number }> = ({ l, r }) => <>{[-1, 1].map((d) => { const c = d < 0 ? l : r; return c <= 0.02 ? null : <mesh key={d} geometry={BALL} material={cheekM} position={[d * (0.24 + 0.09 * c), -0.12, 0.27 + 0.04 * c]} scale={[0.21 * c, 0.19 * c, 0.19 * c]} castShadow />; })}</>;
/** bits of ceiling stuck in his leaf */
const Plaster: React.FC<{ k: number }> = ({ k }) => k <= 0 ? null : <>{[[0.10, 0.50, 0.12, 0.07], [-0.13, 0.47, 0.10, 0.055], [0.24, 0.56, 0.03, 0.05], [0.02, 0.50, 0.2, 0.035], [-0.24, 0.42, 0.05, 0.04]].map(([x, y, z, s], i) => <mesh key={i} geometry={ROCK} material={plastM} position={[x, y, z]} rotation={[i, i * 2, i * 3]} scale={[s * k, s * 0.7 * k, s * k]} castShadow />)}<mesh geometry={BOXG} material={boardW} position={[-0.2, 0.5, -0.04]} rotation={[0.3, 0.7, 0.5]} scale={[0.26 * k, 0.018, 0.04]} castShadow /></>;

/* ---------------- socks. The striped ones of the Hero read as pink shoes from here, so every pair in this half is swapped for a baggy one with a cuff ---------------- */
const warp = (g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => V3) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, ...f(P.getX(i), P.getY(i), P.getZ(i))); g.computeVertexNormals(); return g; };
const SOCKF = warp(new THREE.SphereGeometry(1, 30, 20).rotateX(PI / 2), (x, y, z) => [x * (0.086 + 0.014 * z) * (z > 0.7 ? 1 - 0.9 * (z - 0.7) : 1), (y < 0 ? y * 0.046 : y * (0.082 - 0.030 * z)) + (z > 0.6 ? 0.05 * (z - 0.6) : 0), z * 0.155 + 0.03 + (z > 0.7 ? 0.16 * (z - 0.7) : 0)]);
const SOCKC = new THREE.LatheGeometry([[0.060, -0.07], [0.056, -0.02], [0.066, 0.005], [0.057, 0.03], [0.070, 0.05], [0.080, 0.062], [0.083, 0.082], [0.076, 0.100], [0.058, 0.104], [0.046, 0.090]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
const sockSkin = skin("#e8dcc8", { r: 0.95, rim: 0.35, fill: 0.12, sheen: "#ffffff", side: THREE.DoubleSide, paint: "float su = vO.z*1.0 - vO.y*1.0; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72,.03,.06), max(smoothstep(.475,.5,fract(su*13.+.30))*smoothstep(1.,.975,fract(su*13.+.30)), smoothstep(.128,.134,vO.z)));" });
const Socks: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const g = useRef<THREE.Group>(null);
  useLayoutEffect(() => { g.current?.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.geometry !== BALL) return; const q = m.scale; if (q.x === 0.07 && q.y === 0.05 && q.z === 0.125) { m.geometry = SOCKF; m.material = sockSkin; q.set(1, 1, 1); } else if (q.x === 0.052 && q.y === 0.07 && q.z === 0.052) { m.geometry = SOCKC; m.material = sockSkin; q.set(1, 1, 1); } }); });
  return <group ref={g}>{children}</group>;
};

/* ---------------- Nan's kitchen, as it stands in this half ---------------- */
const NS: V3 = [-0.62, 0.30, 0.42];
const Room: React.FC<{ t: number; drawing?: number; hole?: number; at?: V3; size?: number; children: React.ReactNode }> = ({ t, drawing = 0, hole = 0, at, size, children }) => <Kitchen t={t} rows={rowsAt(t)} pen={null} drawing={drawing} hole={hole} shadowAt={at} shadowSize={size} outside={t > TUE ? <BergFar t={t} x={0.5 + 0.09 * (t - 25)} at={[1.35, -0.4, -6]} /> : undefined}>{children}</Kitchen>;

/* ==================== MONDAY: Pip leans in from the side, the word over his head ==================== */
const monShot = (t: number): Shot => {
  const k = kOf(t, "shoes"), lift = on(t, 5.42, 0.1), pen: V3 = add3(penAt("shoes", k), [0.02 * lift, 0.01 * lift, 0.09 * lift]);
  const lean = spring01(t - 4.2, 2.4, 0.45), b: St = { p: [0.66 - 0.36 * lean, 0.08, 0.50], k: 0.93, ry: kf(t, [4.27, -0.6], [4.5, -0.12], [5.0, -0.2], [5.2, -0.55]), rz: 0.10 * lean + 0.03 * Math.sin(t * 5), sq: 1 + 0.04 * ring(t - 4.42, 3, 5) };
  return { c: curve(t, [[MON, 0.30, 0.96, 3.45, 0.02, 0.92, 0.04, 28, 0.04], [4.9, 0.22, 0.95, 3.22, 0.0, 0.91, 0.04, 28, 0.01], [SHOES, 0.10, 0.96, 2.95, -0.02, 0.93, 0.04, 28, -0.03]]), sh: hand(t, 0.005, 0.2), ex: 1.05, body: (
    <Room t={t} at={[0, 0.95, 0.3]} size={1.2}>
      <NanL t={t} at={NS} ry={2.2} handL={pen} holdPen="L" look={[0.1, 0.45]} hum={0.6} tiptoe={0.8} joy={0.3} bow={-0.1} />
      <Hero t={t} b={b} pose={{ blinks: false, blink: Math.max(hit(t - 4.36, 0.12), hit(t - 5.2, 0.12)), look: [kf(t, [4.3, -0.75], [4.4, 0.02], [4.95, 0.02], [5.05, -0.75]), kf(t, [4.3, 0.75], [4.4, 0.04], [4.95, 0.04], [5.05, 0.9])], open: say(t, "mon", "mon2"), smile: 0.75, brow: kf(t, [4.4, 0.4], [4.6, 0.95], [5.0, 0.5]), browL: kf(t, [4.5, 0], [4.7, 0.5], [5.1, 0]), squint: kf(t, [4.4, 0.3], [5.0, 0.05]), leaf: 0.25 * ring(t - 4.35, 4, 5), handR: [0.60, -0.30, 0.3, 1], handL: g3(t, [[4.27, [-0.6, -0.36, 0.3]], [4.40, [-0.6, -0.36, 0.3]], [4.62, [-0.60, 0.20, 0.42]], [4.95, [-0.60, 0.20, 0.42]], [5.15, [-0.50, 0.42, 0.34]]]) }} />
    </Room>
  ) };
};

/* ==================== every shoe in the street ==================== */
const shoeShot = (t: number): Shot => {
  const st = t * 23, z = curve(t, [[SHOES, -1.9], [6.1, -0.75], [6.55, 0.15], [6.75, 0.85], [LEMON, 1.75]])[0], hop = Math.abs(Math.cos(st)), leap = on(t, 6.64, 0.2), b: St = { p: [0.06 + 0.10 * Math.sin(t * 6), 0.05 * hop + 0.32 * leap, z], ry: 0.05 + 0.1 * Math.sin(t * 7), rx: 0.16 + 0.35 * leap, rz: 0.1 * Math.sin(st), sq: 1 + 0.06 * Math.cos(2 * st) }, thump = 0.012 * Math.abs(Math.sin(t * 25)) * on(t, 6.05, 0.4);
  return { c: curve(t, [[SHOES, -0.08, 0.10, 2.05, 0.04, 0.74, -1.3, 60, 0.05], [6.4, 0.0, 0.12, 2.0, 0.02, 0.80, -1.3, 62, 0.0], [LEMON, 0.05, 0.15, 1.95, 0.02, 0.90, -1.3, 66, -0.05]]), near: 0.02, sh: add3(hand(t, 0.008, 1.2), [0, thump, 0]), body: (
    <Lane t={t} at={[0, 0, -1]} shadow={6}>
      <ShoeMarch t={t} a={t - 4.0} />
      <Hero t={t} b={b} pose={{ socks: true, run: 1, stride: st, high: 0.6, blinks: false, look: [kf(t, [5.7, -0.6], [5.95, -0.6], [6.02, 0.5], [6.3, 0.5], [6.38, 0]), kf(t, [5.7, -0.7], [6.3, -0.7], [6.38, 0])], wide: 0.7, worry: 0.8, brow: 0.7, smile: -0.2, open: Math.max(0.35, say(t, "mon2"), on(t, 6.4, 0.1) * 0.9), handL: [-0.85, 0.30 + 0.35 * Math.sin(t * 17), 0.35, 1], handR: [0.85, 0.30 + 0.35 * Math.sin(t * 17 + 2), 0.35, 1], leaf: 0.3 * Math.sin(st * 2), wind: 0.5 }} />
    </Lane>
  ) };
};

/* ==================== Lemon was still in his ==================== */
const POPG = 8.35, GONE = 8.7;
const lemonShot = (t: number): Shot => {
  const pop = t - POPG, go = Math.max(0, t - GONE), jerk = Math.max(0, Math.sin((t - LEMON) * 11.5)) ** 4 * (t < GONE ? 1 : 0), slip = on(t, 7.3, 1.0), fl = go * go * 60 + go * 7;
  const swing = pop > 0 ? 0.42 * spring01(pop, 2.4, 0.5) : 0, sq = 1.14 + 0.10 * slip + 0.075 * jerk + (pop > 0 && go <= 0 ? 0.05 + 0.10 * hit(pop, 0.2) : 0) - 0.12 * on(t, GONE, 0.1);
  const b: St = { p: [-0.15 - 0.26 * swing - fl * 0.12, -0.02 + 0.02 * Math.sin(t * 23) + 0.25 * go, 0.72 + 0.10 * slip + 0.10 * jerk + 0.16 * swing + fl], ry: 0.10 + 0.02 * Math.sin(t * 31) - 0.35 * swing, rx: -0.72 - 0.05 * jerk - 0.2 * on(t, GONE, 0.15), rz: 0.05 * Math.sin(t * 27) - 0.10 * swing, sq, k: 0.96 };
  const gripL: V3 = [-0.52, 1.50, 0.07], gripR: V3 = [0.52, 1.42 - 0.05 * slip, 0.07];
  const flail: V3 = [0.86, 0.55 + 0.35 * Math.sin(t * 29), 0.35 + 0.3 * Math.sin(t * 23)], trail = (d: number): V3 => [d * (0.35 + 0.1 * Math.sin(t * 31 + d)), 1.0, -0.1];
  // his trainers want to be off: out in front of him, kicking, soles to us
  const run = (d: number) => { const a = t * 34 + (d > 0 ? 0 : PI), w: V3 = [b.p[0] + 0.12 + d * 0.17, 0.60 + 0.09 * Math.sin(a) + 0.05 * jerk, b.p[2] + 1.95 + 0.22 * slip + 0.10 * Math.cos(a) + 0.16 * jerk]; return { q: toB(w, b), pitch: 0.42 + 0.34 * Math.cos(a) }; };
  const fL = run(-1), fR = run(1), gone = t > GONE + 0.02;
  // Pip, with his tea
  const sip = on(t, 8.78, 0.1), pB: St = { p: [0.63, 0.02, 1.20], ry: kf(t, [7.0, -0.22], [8.36, -0.22], [8.5, -0.55], [8.68, -0.5], [8.78, 0.12], [8.9, -0.18]), rz: 0.03 * Math.sin(t * 2.2) - 0.05 * hit(t - GONE - 0.04, 0.3), sq: 1 + 0.03 * ring(t - POPG - 0.05, 4, 6) };
  const mug: V3 = lerpV([-0.36, -0.30, 0.56], [-0.13, -0.17, 0.62], sip);
  return { c: curve(t, [[LEMON, 0.26, 0.62, 5.25, 0.14, 0.90, 0.0, 43, 0.04], [7.8, 0.20, 0.66, 5.00, 0.15, 0.90, 0.0, 41, 0.0], [8.7, 0.16, 0.68, 4.85, 0.18, 0.89, 0.0, 40, -0.03], [TUE, 0.22, 0.72, 4.55, 0.34, 0.89, 0.0, 39, -0.03]]), sh: add3(hand(t, 0.006, 0.2), [0.03 * ring(t - GONE - 0.08, 7, 8), 0.02 * ring(t - POPG, 9, 9), 0]), body: (
    <FrontDoor t={t}>
      <NanL t={t} at={[0.10, 0, -2.6]} ry={0} joy={0.9} hum={0.6} socks look={[0, 0]} handR={[0.52, 1.22 + 0.06 * Math.sin(t * 13), -2.35]} handL={[-0.28, 0.42, -2.2]} />
      <Hero t={t} color="#ffd23f" b={b} pose={{ socks: true, blinks: false, open: 0.75 + 0.25 * Math.abs(Math.sin(t * 7.1)), round: 0.2, smile: -0.4, wide: 0.9, worry: 1, brow: 0.7, pup: 0.62, look: [pop > 0 ? 0.85 : kf(t, [7.4, 0], [7.5, -0.7], [7.75, -0.7], [7.85, 0.7], [8.1, 0.7], [8.2, 0.2]), pop > 0 ? 0.4 : 0.55], wet: 0.5, leaf: 0.5, wind: 1, handL: gone ? g4(trail(-1)) : g4(toB(gripL, b)), handR: gone ? g4(trail(1)) : pop > 0 ? mixG(toB(gripR, b), flail, on(pop, 0, 0.1)) : g4(toB(gripR, b)), footL: g4(fL.q), footR: g4(fR.q) }}
        hat={<>{[fL, fR].map((f, i) => <Trainer key={i} at={[f.q[0], f.q[1] - 0.085, f.q[2] + 0.055]} rot={[f.pitch, 0, 0]} s={1.35} />)}</>} />
      {[0, 1, 2, 3].map((i) => { const n = Math.floor(t / 0.16) - i, a = t - n * 0.16; return go > 0 || n * 0.16 < LEMON - 0.3 ? null : <Dust key={i} a={a} at={[b.p[0] + 0.12 + 0.16 * (n % 2 ? 1 : -1), 0.34, b.p[2] + 1.8]} s={0.16} dir={[0.2 * (n % 2), 0.2, -1.1]} n={5} />; })}
      <Dust a={t - POPG} at={[0.5, 1.45, 0.15]} s={0.16} n={7} /><Dust a={t - GONE} at={[-0.4, 0.15, 1.2]} s={0.5} dir={[0, 0.4, 0]} n={10} />
      {go > 0 && <Streaks t={t} a={[-0.2, 0.7, 0.3]} b={[-1.1, 0.9, 4.4]} w={0.3} r={0.008} n={12} v={2} />}
      <Hero t={t} b={pB} held={<Mug at={[0.07, 0.03, 0.07]} rot={[-0.3 * sip, 0, 0]} />} pose={{ socks: true, blinks: false, blink: Math.max(hit(t - 7.15, 0.12), hit(t - 8.12, 0.12), hit(t - 8.86, 0.1)), handL: g4(mug), handR: g3(t, [[7.0, [0.62, -0.36, 0.2]], [7.9, [0.62, -0.36, 0.2]], [8.15, [0.50, -0.02, 0.5]], [8.4, [0.50, -0.02, 0.5]], [8.6, [0.62, -0.36, 0.2]]]),
        look: [kf(t, [7.0, -0.8], [7.08, 0.12], [7.6, 0.12], [7.68, -0.85], [8.02, -0.85], [8.1, 0.1], [8.36, 0.1], [8.42, -0.9], [8.66, -0.9], [8.72, -0.3], [8.8, 0.15]), kf(t, [7.0, 0.1], [8.7, 0.05])], open: say(t, "lemon"), smile: kf(t, [7.0, 0.55], [8.36, 0.4], [8.5, -0.1], [8.8, 0.35]), brow: kf(t, [7.0, 0.3], [8.1, 0.95], [8.4, 0.6], [8.8, 0.4]), browL: kf(t, [7.9, 0], [8.05, 0.6], [8.4, 0]), squint: 0.12, leaf: 0.06 * Math.sin(t * 3) + 0.4 * ring(t - GONE - 0.06, 4, 4), wind: 0.1 + 0.9 * hit(t - GONE - 0.03, 0.35) }} />
    </FrontDoor>
  ) };
};

/* ==================== TUESDAY: along the glass, the pen comes at us ==================== */
const tueShot = (t: number): Shot => {
  const k = kOf(t, "defrost"), dn = t - 9.97, off = on(t, 9.98, 0.2), soft = [-0.06, -0.04, -0.02, 0, 0.02, 0.04, 0.06].map((d) => penAt("defrost", clamp01(k + d))).reduce((a, q) => add3(a, [q[0] / 7, q[1] / 7, q[2] / 7]), [0, 0, 0] as V3), pen: V3 = lerpV(soft, [-0.45, 0.98, 0.34], off), px = pen[0], pop = t < 10.0 ? 0 : spring01(t - 10.0, 3.2, 0.5);
  return { c: curve(t, [[TUE, 0.28, 1.33, 0.42, -0.25, 1.26, 0.03, 45, 0.10], [9.5, 0.36, 1.26, 0.43, -0.10, 1.255, 0.03, 46, 0.04], [9.88, 0.40, 1.21, 0.52, -0.06, 1.25, 0.03, 47, -0.03], [10.14, 0.50, 1.34, 2.35, 0.03, 0.90, 0.05, 36, -0.05], [BERG, 0.42, 1.34, 2.60, 0.05, 0.89, 0.05, 33.5, -0.01]]), near: 0.02, sh: add3(hand(t, 0.003, 0.5), [0, 0.003 * ring(dn, 9, 9), 0]), ex: 1.05, body: (
    <Room t={t} at={[t < 10 ? px : 0, t < 10 ? 1.2 : 1, 0.2]} size={t < 10 ? 0.7 : 1}>
      <NanL t={t} at={NS} ry={2.35} handL={pen} holdPen="L" look={[0.1, 0.25]} hum={0.6} tiptoe={0.35} joy={0.4} socks />
      {t > 9.98 && <Hero t={t} b={{ p: [0.13, -1.05 * (1 - pop), 0.32], ry: kf(t, [10.0, -0.3], [10.26, -0.25], [10.38, 0.16]), sq: 1 + 0.10 * ring(t - 10.05, 3, 5), rz: 0.05 }} pose={{ socks: true, blinks: false, blink: hit(t - 10.26, 0.11), look: [kf(t, [10.0, -0.45], [10.24, -0.3], [10.32, 0.1]), kf(t, [10.0, 0.95], [10.24, 0.95], [10.32, 0.05])], open: say(t, "tue2"), smile: 0.1, brow: kf(t, [10.0, 0.6], [10.36, 0.9]), browR: 0.5 * on(t, 10.28, 0.08), leaf: 0.6 * ring(t - 10.05, 4, 4) }} />}
    </Room>
  ) };
};

/* ==================== defrost WHAT, Nan? ==================== */
const bergK = (t: number) => clamp01((t - 10.7) / (12.85 - 10.7));
const bergShot = (t: number): Shot => {
  const k = bergK(t), off = clamp01((t - 12.93) / 0.24), look2 = t - 11.62, cold = on(t, 11.3, 0.3);
  const top = bergTop(k), land: V3 = [-0.12, 0, 0.72], cv: V3 = off <= 0 ? [0, 0, 0] : [lerp(0, land[0] - top[0], smooth(off)), lerp(0, -top[1], off * off) + 0.13 * Math.sin(PI * off), lerp(0, land[2] - top[2], smooth(off))], go = Math.max(0, t - 13.17) * 0.5;
  const ry = kf(t, [10.5, -0.05], [11.56, -0.05], [11.66, 0.1], [11.84, -2.3], [12.32, -2.2], [12.62, -1.05], [13.2, -0.85]), jump = 0.16 * Math.sin(PI * clamp01((t - 11.86) / 0.24));
  const b: St = { p: [kf(t, [11.0, 0.50], [11.6, 0.56], [11.8, 0.60], [12.3, 0.74]), jump, 0.02], ry, sq: 1 + 0.06 * on(t, 10.9, 0.15) * (1 - on(t, 11.9, 0.1)) + 0.09 * ring(look2 - 0.2, 4, 5) + 0.012 * cold * Math.sin(t * 47) * (1 - on(t, 12.6, 0.3)), rx: 0.05 + 0.16 * on(t, 12.35, 0.35), rz: 0.03 * Math.sin(t * 3) };
  const cup = on(t, 10.78, 0.16) * (1 - on(t, 11.6, 0.1));
  const c = curve(t, [[BERG, 0.06, 0.92, 3.35, 0.10, 1.46, -6, 48, 0.03], [11.0, 0.05, 0.88, 3.10, 0.12, 1.34, -6, 47, 0.01], [11.7, 0.03, 0.84, 3.05, 0.14, 1.12, -6, 49, 0], [12.25, 0.02, 0.72, 3.05, 0.18, 0.80, -3, 52, -0.01], [12.75, 0.02, 0.56, 2.95, 0.24, 0.54, 0, 45, 0.0], [BATH, 0.0, 0.48, 2.75, 0.22, 0.50, 0.2, 43, 0.02]]);
  return { c, sh: add3(hand(t, 0.006, 0.2), [0, 0.012 * wobble(t, 13, 2) * (1 - on(t, 12.2, 0.5)) + 0.006 * ring(t - 13.17, 9, 9), 0]), body: (
    <Lane t={t} flags={false} wet={0.3 * on(t, 10.9, 1)} at={[0, 0, -1.6]} shadow={5}>
      <Berg t={t} k={k} top={off < 1 ? <Clive t={t} at={cv} ry={0.1 - 0.25 * off} lean={0.05 * Math.sin(t * 2.1) * (1 - k)} brow={kf(t, [12.4, 0], [12.7, 0.5])} glare={0.3} look={[kf(t, [12.3, 0], [12.55, 0.55]), 0.05]} squash={1 + 0.05 * Math.sin(PI * off)} blink={hit(t - 12.7, 0.2)} /> : undefined} />
      {off >= 1 && <Clive t={t} at={[land[0] - 0.12 * go, 0, land[2] + go]} walk={go} ry={-0.15} glare={0.5} look={[0.5, 0.05]} squash={1 - 0.10 * ring(t - 13.17, 4, 7)} />}
      <Hero t={t} b={b} pose={{ socks: true, blinks: false, blink: Math.max(hit(t - 10.6, 0.12), hit(t - 11.6, 0.1), hit(t - 12.7, 0.12), hit(t - 12.98, 0.12)), look: [kf(t, [10.6, 0], [11.5, 0], [11.6, 0.7], [11.8, 0], [12.5, -0.3], [13.0, -0.25]), kf(t, [10.6, 0.1], [11.5, 0.1], [11.9, 0.5], [12.3, 0.0], [12.6, -0.75], [12.92, -0.6], [13.15, -0.2])], open: Math.max(say(t, "what"), 0.35 * on(t, 12.4, 0.2) * (1 - on(t, 12.95, 0.2))), brow: kf(t, [10.6, 0.2], [11.0, 0.75], [11.62, 1], [12.4, 0.9], [13.0, 0.5]), browL: kf(t, [12.7, 0], [12.95, 0.7]), worry: kf(t, [10.9, -0.2], [11.6, 0.8], [12.6, 0.4]), smile: kf(t, [10.9, 0.3], [11.6, -0.3]), wide: kf(t, [11.5, 0], [11.64, 0.9], [12.5, 0.6], [13.0, 0.1]), wind: 0.15 + 0.4 * cold * (1 - on(t, 12.3, 0.4)), leaf: 0.6 * ring(look2 - 0.2, 4, 4),
        handL: mixG([-0.66, -0.36, 0.2], [-0.24, -0.10, 0.60], cup), handR: cold > 0.5 ? mixG([0.66, -0.36, 0.2], [0.42, -0.12, 0.42], cold * (1 - on(t, 12.6, 0.3))) : mixG([0.66, -0.36, 0.2], [0.24, -0.10, 0.60], cup), up: 0 }} />
      {t > 11.2 && t < 12.6 && <AirPuffs max={24} list={Array.from({ length: 20 }).map((_, i) => { const u = (t * 1.1 + hash(i * 3)) % 1; return { p: [(hash(i) - 0.5) * 2.2 + 0.3 * u, 0.1 + 1.6 * hash(i * 5), -1.5 + 4 * u] as V3, s: 0.05 + 0.25 * u, o: 0.28 * Math.sin(PI * u) * on(t, 11.2, 0.3) * (1 - on(t, 12.3, 0.3)), c: "#e4f0f6", r: i }; })} />}
    </Lane>
  ) };
};

/* ==================== he's in our bath. He bites ==================== */
/** finds the rubber duck in the finished bathroom and moves it: Clive wants it */
const DuckIn: React.FC<{ p: V3; r: V3; s: V3; children: React.ReactNode }> = ({ p, r, s, children }) => {
  const g = useRef<THREE.Group>(null), d = useRef<THREE.Object3D | null>(null);
  useLayoutEffect(() => { if (!d.current) g.current?.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.position.x === 0.4 && o.position.z === 0.2) d.current = o; }); const o = d.current; if (o) { o.position.set(...p); o.rotation.set(...r); o.scale.set(...s); } });
  return <group ref={g}>{children}</group>;
};
const SPL = 13.35;
const bathShot = (t: number): Shot => {
  const a = t - SPL, fall = a < 0 ? 0.55 * -a / 0.05 * 0.6 + 0.1 : 0, bite = t - BITE, B = kf(t, [16.05, 0], [16.34, 1], [16.50, 1.02], [16.74, 0.12], [17, 0.1]), at: V3 = add3(CLIVE_SEAT, [0, fall - 0.05 * hit(a, 0.25) + 0.02 * ring(a, 3, 4) + 0.09 * B, 0.04 * B]);
  const scrub = on(t, 14.55, 0.12) * (1 - on(t, 15.95, 0.15)), chomp = bite > 0 ? 1 : 0, sqk = hit(bite, 0.22), lean = -0.80 * B, open = bite < 0 ? 0.9 * on(t, 16.16, 0.16) * 1 : 0.42 - 0.12 * sqk;
  // the duck: floats, then goes along in his beak
  const tipB: V3 = [0.02, 0.655, 0.335], y0 = -0.03, L = lean, bk: V3 = [at[0] + 0.62 * (tipB[0] * Math.cos(L) - tipB[1] * Math.sin(L)), at[1] + 0.62 * (tipB[0] * Math.sin(L) + tipB[1] * Math.cos(L) + y0), at[2] + 0.62 * tipB[2]];
  const float: V3 = [0.4 - 0.10 * B + 0.05 * hit(a, 0.8) * Math.sin(a * 9), 0.60 + 0.012 * Math.sin(t * 1.7) + 0.14 * hit(a - 0.05, 0.4), 0.2], dp: V3 = chomp ? add3(bk, [0, -0.055 + 0.02 * sqk, 0.02]) : float, dr: V3 = chomp ? [0.2, -0.5, 0.35 * sqk] : [0.06 * Math.sin(t * 1.6) + 0.5 * ring(a, 2, 3), -0.9 + 0.25 * Math.sin(t * 0.5), 0.08 * Math.sin(t * 2.1)], ds: V3 = [1.15 * (1 + 0.25 * sqk), 1.15 * (1 - 0.42 * sqk - (chomp ? 0.1 : 0)), 1.15 * (1 + 0.25 * sqk)];
  const close = t >= 14.6 && t < 16.0, close2 = t >= 16.0;
  const c = close2 ? curve(t, [[16.0, 0.10, 0.92, 1.95, 0.08, 0.78, 0, 38, 0.0], [16.36, 0.22, 0.82, 1.55, 0.21, 0.72, 0, 36, -0.03], [16.6, 0.14, 0.80, 1.42, 0.06, 0.73, 0, 36, 0.0], [WED, 0.0, 0.80, 1.22, -0.05, 0.74, 0, 36, 0.02]])
    : close ? curve(t, [[14.6, 0.56, 1.62, 3.22, -0.07, 0.09, 0, 33.5, -0.03], [16.0, 0.42, 1.58, 3.05, -0.08, 0.09, 0, 32.5, 0.02]])
    : curve(t, [[BATH, 0.12, 1.80, 3.65, -0.08, 0.44, 0, 38, 0.04], [13.62, 0.04, 1.72, 3.50, -0.12, 0.20, 0, 36, 0.0], [14.6, -0.06, 1.68, 3.32, -0.13, 0.16, 0, 35, -0.02]]);
  const pB: St = close2 ? { p: [-0.62 - 0.5 * on(t, 16.2, 0.18), -0.28, 0.74], ry: 0.5, rz: 0.12 } : close ? { p: [kf(t, [14.6, -0.36], [14.8, -0.27]), -0.32, 0.76], ry: kf(t, [14.6, 0.05], [15.4, 0.2], [15.52, 0.5], [15.74, 0.5], [15.86, 0.2]), rz: -0.08, sq: 1 + 0.03 * ring(t - 14.62, 3, 5) } : { p: [-0.31, -0.30, 0.76], ry: kf(t, [13.3, 2.3], [13.40, 2.2], [13.58, 0.12], [14.6, 0.12]), rz: 0.04, sq: 1 - 0.12 * hit(a - 0.03, 0.25) };
  return { c, sh: add3(hand(t, 0.004, 0.2), [0, 0.03 * ring(a, 8, 8) + 0.012 * ring(bite, 10, 10), 0]), ex: 1.05, body: (
    <DuckIn p={dp} r={dr} s={ds}><Bath t={t}>
      <Clive t={t + 1.6} at={at} sit scrub={scrub} lean={lean} open={open} glare={kf(t, [13.5, 0.2], [14.3, 0.8], [16.0, 1])} look={[kf(t, [13.6, -0.5], [14.0, -0.5], [14.12, 0.04], [17, 0.0]), kf(t, [13.6, 0.2], [14.1, 0.06])]} brow={kf(t, [13.9, 0], [14.2, 0.7], [14.6, 0], [15.3, 0], [15.45, 0.6], [15.9, 0])} blink={kf(t, [13.35, 1], [13.5, 1], [13.75, 0])} squash={1 - 0.22 * hit(a, 0.2) + 0.08 * ring(a - 0.1, 4, 5) + 0.03 * ring(bite, 6, 8)} />
      {a > 0 && a < 1.1 && Array.from({ length: 34 }).map((_, i) => { const w = i * 2.4, v = 0.5 + 1.1 * hash(i * 3), q = a, y = 0.6 + (1.7 + 1.5 * hash(i * 5)) * q - 4.9 * q * q; return y < 0.02 ? null : <mesh key={i} geometry={DOT} material={i % 3 ? foamM : dropM} position={[-0.08 + Math.cos(w) * (0.15 + v * q), y, 0.05 + Math.sin(w) * (0.1 + 0.8 * v * q) + 0.5 * q]} scale={(0.016 + 0.03 * hash(i * 7)) * (1 - 0.4 * q)} castShadow />; })}
      <Hero t={t} b={pB} hat={a > 0.32 && !close2 ? <group>{[[-0.14, 0.44, 0.08, 0.10], [-0.03, 0.46, 0.12, 0.07], [-0.24, 0.38, 0.12, 0.075], [-0.15, 0.52, 0.07, 0.065], [-0.16, 0.38, 0.22, 0.055], [0.05, 0.44, 0.14, 0.045]].map(([x, y, z, s], i) => <mesh key={i} geometry={BALL} material={foamM} position={[x + 0.01 * Math.sin(t * 3 + i), y - 0.02 * on(t, 14, 3), z]} scale={s * Math.max(0.1, spring01(a - 0.32 - i * 0.015, 4, 0.45))} castShadow />)}</group> : undefined} pose={{ socks: true, tuck: 1, blinks: false, blink: Math.max(kf(t, [13.3, 0], [13.36, 1], [13.6, 1], [13.7, 0]), hit(t - 14.62, 0.12), hit(t - 15.72, 0.12)), look: [kf(t, [13.3, 0.5], [13.7, 0.02], [14.05, 0.02], [14.1, 0.6], [14.4, 0.6], [14.5, 0.05], [15.45, 0.05], [15.52, 0.7], [15.7, 0.7], [15.78, 0.1]), kf(t, [13.3, 0.3], [13.7, 0.05])], open: say(t, "clive", "bath", "bites"), smile: kf(t, [13.6, 0.1], [14.5, 0.35], [15.6, -0.2]), brow: kf(t, [13.6, 0.2], [14.0, 0.7], [14.6, 0.4], [15.2, 0.8], [15.6, 0.3]), browR: kf(t, [14.0, 0], [14.2, 0.4], [14.6, 0]), worry: kf(t, [15.4, 0], [15.8, 0.7]), handL: [-0.66, -0.2, 0.3, 1], handR: g3(t, [[13.4, [0.60, -0.2, 0.35]], [13.75, [0.60, 0.0, 0.40]], [14.6, [0.60, 0.0, 0.35]], [14.75, [0.30, -0.12, 0.62]], [15.9, [0.30, -0.12, 0.62]]]), leaf: 2.55 + 0.4 * ring(a - 0.1, 4, 4) }} />
      {bite > 0 && bite < 0.3 && Array.from({ length: 7 }).map((_, i) => { const w = (i / 7) * TAU + 0.3, q = bite / 0.3; return <mesh key={i} geometry={DOT} material={dropM} position={[dp[0] + Math.cos(w) * (0.10 + 0.16 * q), dp[1] + 0.05 + Math.sin(w) * (0.10 + 0.16 * q), dp[2] + 0.05]} rotation={[0, 0, w]} scale={[0.035 * (1 - q), 0.006, 0.006]} />; })}
    </Bath></DuckIn>
  ) };
};

/* ==================== WEDNESDAY: from above, he watches it being written and then looks round at us ==================== */
const wedShot = (t: number): Shot => {
  const k = kOf(t, "cat"), lift = on(t, 18.38, 0.12), pen: V3 = add3(penAt("cat", k), [0.02 * lift, 0.0, 0.10 * lift]), turn = kf(t, [17.0, -1.00], [17.70, -1.12], [17.80, -1.25], [18.0, 0.1], [18.62, 0.0]);
  const b: St = { p: [0.19, 0, 0.72], ry: turn, rz: 0.10 * hit(t - 17.86, 0.3) - 0.03, rx: kf(t, [17.0, -0.12], [17.7, -0.12], [17.95, 0.0]), sq: 1 + 0.06 * ring(t - 18.0, 4, 5) - 0.04 * hit(t - 17.72, 0.2) };
  return { c: curve(t, [[WED, 0.62, 2.10, 3.45, 0.06, 0.72, 0.3, 33, -0.06], [17.8, 0.42, 2.02, 3.42, 0.05, 0.70, 0.3, 31.5, -0.01], [DOOR, 0.20, 1.92, 3.30, 0.04, 0.70, 0.3, 30, 0.04]]), sh: hand(t, 0.006, 0.2), ex: 1.05, body: (
    <Room t={t} at={[0, 1.0, 0.7]} size={1.35}>
      <NanL t={t} at={NS} ry={2.4} handL={pen} holdPen="L" look={[0.1, 0.1]} hum={0.7} joy={0.5} socks />
      <Hero t={t} b={b} pose={{ socks: true, blinks: false, blink: Math.max(hit(t - 17.80, 0.16), hit(t - 18.30, 0.11), hit(t - 18.42, 0.1)), look: [kf(t, [17.68, -0.8], [17.74, 0.9], [17.92, 0.6], [18.0, 0]), kf(t, [17.0, 0.7], [17.68, 0.7], [17.78, 0.3], [18.0, 0.5])], open: say(t, "wed", "wed2"), smile: kf(t, [17.9, 0.4], [18.3, 0.1], [18.5, -0.3]), brow: kf(t, [17.0, 0.7], [17.9, 0.5], [18.3, 0.6], [18.45, 1]), browL: 0.4 * on(t, 18.40, 0.1), leaf: 0.5 * ring(t - 17.95, 4, 5) + 0.3 * ring(t - 18.45, 4, 5), handL: [-0.62, -0.30, 0.28, 1], handR: g3(t, [[17.0, [0.62, -0.32, 0.26]], [18.0, [0.62, -0.30, 0.28]], [18.2, [0.66, 0.02, 0.42]]]) }} />
    </Room>
  ) };
};

/* ==================== we haven't GOT a cat ==================== */
/** somebody with ears, on the other side of the frosted glass. a 0..1 = how far up, turn = where the head tips */
const paneMs = [0, 1].map(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 0 }, uR: { value: 0 }, uX: { value: 0 } }, vertexShader: "varying vec2 q; void main(){ q=(uv-0.5)*vec2(0.24,0.65); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
  fragmentShader: `varying vec2 q; uniform float uA,uR,uX; void main(){ vec2 p=q-vec2(uX,mix(-0.52,0.115,uA)); float b=length((p-vec2(0.0,-0.24))*vec2(1.0,0.55))-0.088; p=mat2(cos(uR),-sin(uR),sin(uR),cos(uR))*p; float d=length(p*vec2(1.0,1.14))-0.070; vec2 e=vec2(abs(p.x)-0.043,p.y-0.045); d=min(d,max(abs(e.x)*1.75+e.y-0.062,-e.y-0.03)); d=min(d,b); gl_FragColor=vec4(vec3(0.012,0.030,0.045),0.80*smoothstep(0.009,-0.009,d)); }` }));
const PANE = new THREE.PlaneGeometry(0.24, 0.65);
const Pane: React.FC<{ i: number; a: number; turn: number; x: number }> = ({ i, a, turn, x }) => { useLayoutEffect(() => { const u = paneMs[i].uniforms; u.uA.value = a; u.uR.value = turn; u.uX.value = x; }); return a < 0.01 ? null : <mesh geometry={PANE} material={paneMs[i]} position={[i ? 0.23 : -0.23, 1.49, 0.136]} renderOrder={5} />; };
const KIT: V3 = [0.02, 0.055, -0.26];
const knockAt = (t: number) => Math.max(...KNOCK.map((k) => hit(t - k, 0.13)));
const openAt = (t: number) => { const a = t - OPEN; return a < 0 ? 0 : Math.max(0, spring01(a, 1.5, 0.62)); };
const hallShot = (t: number): Shot => {
  const kn = knockAt(t), shrug = on(t, 18.9, 0.18) * (1 - on(t, 20.18, 0.1)), o = openAt(t), side = on(t, 20.44, 0.32), startle = t - KNOCK[0];
  const ry = kf(t, [18.62, 0.0], [20.26, 0.0], [20.56, -2.7], [21.2, -2.5]), b: St = { p: [lerp(0.0, -0.66, side), 0.06 * Math.sin(PI * clamp01((startle - 0.02) / 0.16)), lerp(1.15, 0.74, side)], ry, sq: 1 + 0.035 * shrug + 0.09 * ring(startle - 0.03, 4, 5) - 0.03 * kn, rx: 0.14 * on(t, 20.95, 0.3), rz: 0.05 * shrug * Math.sin((t - 18.9) * 4.5) };
  const c = curve(t, [[DOOR, 0.10, 1.16, 4.05, 0.02, 1.00, 0.6, 42, -0.03], [19.6, 0.06, 1.18, 3.82, 0.01, 1.00, 0.6, 41, 0.0], [20.2, 0.05, 1.16, 3.60, 0.0, 0.99, 0.6, 41, 0.01], [20.6, 0.12, 0.84, 2.85, 0.0, 0.82, 0.0, 42, 0.0], [21.0, 0.16, 0.44, 1.35, 0.02, 0.36, -0.26, 42, 0.0], [21.55, 0.10, 0.24, 0.62, 0.02, 0.20, -0.26, 36, 0.02]]);
  return { c, near: 0.02, sh: add3(hand(t, 0.006, 0.2), [0, 0.010 * kn, 0]), ex: 1, body: (
    <Doorway t={t} open={o} knock={kn} out={t > OPEN - 0.02 ? <CatSea t={t} look={0} rise={1} /> : undefined}>
      <directionalLight position={[-1.2, 2.4, 4]} intensity={0.75 * (1 - 0.6 * on(t, OPEN, 0.3))} color="#ffd9a8" />
      <Hero t={t} b={b} pose={{ socks: true, blinks: false, blink: Math.max(hit(t - 18.95, 0.12), hit(t - 19.85, 0.12), hit(t - 20.27, 0.1)), look: [kf(t, [18.7, 0], [19.25, 0], [19.32, -0.6], [19.5, -0.6], [19.58, 0], [20.19, 0], [20.23, 0.9]), kf(t, [18.7, 0.05], [20.2, 0.05], [20.5, 0.0], [21, -0.4])], open: say(t, "cat"), smile: kf(t, [18.7, 0.2], [19.5, 0.55], [20.2, 0.0]), brow: kf(t, [18.7, 0.6], [19.0, 1], [19.5, 0.5], [19.62, 1], [20.2, 0.8], [20.24, 1]), worry: 0.45 * shrug, wide: kf(t, [20.18, 0], [20.24, 0.9], [20.7, 0.4]), leaf: 0.6 * ring(startle, 4, 4) + 0.12 * shrug * Math.sin(t * 5), handL: mixG([-0.66, -0.32, 0.2], [-0.84, 0.06 + 0.03 * Math.sin(t * 9), 0.32], shrug), handR: mixG([0.66, -0.32, 0.2], [0.84, 0.06 + 0.03 * Math.sin(t * 9 + 1), 0.32], shrug) }} />
      {t < 20.6 && <><Pane i={0} a={Math.max(0, spring01(t - 19.02, 2.0, 0.55)) * (1 - on(t, 20.20, 0.10))} turn={kf(t, [19.3, 0], [19.42, 0.28], [19.8, 0.28], [19.95, -0.25])} x={0.012} /><Pane i={1} a={Math.max(0, spring01(t - 19.50, 2.2, 0.55)) * (1 - on(t, 20.26, 0.10))} turn={kf(t, [19.75, 0], [19.86, 0.30], [20.05, 0.30], [20.15, 0])} x={-0.012} /></>}
      {o > 0.02 && <Kitten t={t} at={KIT} ry={0.1} look={[0.02, kf(t, [20.7, 0.9], [21.0, 0.35])]} open={Math.sin(PI * clamp01((t - MEW) / 0.38)) * 0.95} blink={hit(t - 20.98, 0.14)} paw={on(t, 21.02, 0.12) * (1 - on(t, 21.5, 0.15))} tilt={kf(t, [21.4, 0], [21.55, 0.22])} wide={0.5} />}
    </Doorway>
  ) };
};
/* from outside, over the kitten's ears: his face, his eyes going up, and up */
const ohShot = (t: number): Shot => {
  const up = kf(t, [21.62, 0], [21.72, 0.25], [21.84, 0.3], [21.9, 0.62], [22.0, 1]), b: St = { p: [0.02, 0, 0.56], ry: PI + 0.03, rx: kf(t, [21.55, 0.22], [21.7, 0.2], [21.95, -0.06], [22.3, -0.10]), sq: 1 + 0.05 * on(t, 21.9, 0.15) + 0.03 * ring(t - 21.98, 4, 5) };
  return { c: curve(t, [[21.55, -0.10, 0.40, -1.35, 0.02, 0.66, 0.4, 48, 0.02], [22.0, -0.06, 0.46, -1.28, 0.02, 0.74, 0.4, 46, 0.0], [22.32, -0.04, 0.50, -1.05, 0.02, 0.80, 0.4, 46, -0.02]]), near: 0.02, sh: hand(t, 0.005, 0.2), body: (
    <Doorway t={t} open={1.02}>
      <directionalLight position={[0.6, 2.2, -5]} intensity={1.9} color="#fff0d4" />
      <Hero t={t} b={b} pose={{ socks: true, blinks: false, blink: hit(t - 21.74, 0.13), look: [0, kf(t, [21.55, -0.75], [21.66, -0.75], [21.78, 0.1], [22.02, 1.0])], open: Math.max(say(t, "oh"), 0.16 + 0.2 * up), round: 0.6 * up, smile: kf(t, [21.55, 1], [21.72, 0.9], [21.95, -0.1]), brow: kf(t, [21.55, 0.5], [21.9, 1]), worry: kf(t, [21.55, 0.5], [21.9, 0.35]), wide: 0.95 * up, pup: 1 - 0.45 * up, leaf: 0.3 * up, handL: [-0.34, -0.22, 0.52, 1], handR: [0.34, -0.22, 0.52, 1] }} />
      <Kitten t={t} at={KIT} ry={0.1} look={[0, 0.7]} tilt={0.2} />
    </Doorway>
  ) };
};
/* up over the kitten: every cat there is. He has found the only place without one */
const PP: V3 = [LAMPPOST[0], LAMPPOST[1], LAMPPOST[2]];
const seaShot = (t: number): Shot => {
  const mw = on(t, MEOW, 0.07) * (1 - on(t, 24.80, 0.12)), blow = t > MEOW ? spring01(t - MEOW - 0.02, 2.6, 0.5) : 0, scr = Math.sin(t * 13), slide = 0.13 * on(t, 22.9, 1.3), y = PP[1] + 1.60 - slide + 0.03 * Math.abs(Math.sin(t * 9)) * on(t, 23.6, 0.3) * (1 - blow);
  const b: St = { p: [PP[0] - 0.50 - 0.06 * blow, y - 0.02 * blow, PP[2] + 0.26 + 0.55 * blow], ry: kf(t, [22.3, 0.7], [22.8, 0.6], [22.96, -0.06], [24.3, -0.04]), rz: 0.05 * scr * (1 - blow) + 0.10, rx: 0.22 * blow, sq: 1 + 0.03 * Math.sin(t * 5) + 0.16 * blow };
  const jl = clamp01((t - 22.42) / 0.38); if (jl < 1) { b.p = lerpV([1.55, -0.6, -4.9], b.p, smooth(jl)); b.p[1] += 1.0 * Math.sin(PI * jl); b.sq = 1 + 0.14 * Math.sin(PI * jl); b.rz = -0.35 * Math.sin(PI * jl); b.ry = lerp(2.4, 0.7, jl); }
  const fly = 1 - on(t, 22.72, 0.06);
  const poleL: V3 = [PP[0] - 0.05, y + 0.42, PP[2] + 0.10], poleR: V3 = [PP[0] - 0.02, y + 0.74 + 0.04 * scr, PP[2] + 0.07], flut = blow * Math.sin(t * 43);
  return { c: curve(t, [[22.32, 0.02, 0.36, -0.62, 0.02, 0.62, -4, 48, 0.03], [22.62, 0.35, 1.45, -0.75, 0.30, 1.75, -9, 50, 0.02], [22.92, 1.02, 2.55, -0.80, 1.05, 2.72, -9, 40, 0.0], [23.12, 1.15, 2.64, -0.85, 1.22, 2.74, -9, 31.5, -0.01], [24.0, 1.20, 2.62, -1.05, 1.24, 2.70, -9, 30, -0.015], [24.24, 1.20, 2.62, -1.05, 1.24, 2.70, -9, 30.5, -0.01], [24.40, 1.02, 2.72, -0.75, 1.02, 2.72, -9, 45, 0.02], [TODAY, 0.98, 2.74, -0.95, 1.0, 2.76, -9, 43, 0.03]]), near: 0.02, sh: add3(hand(t, 0.006, 0.2), [0.03 * mw * Math.sin(t * 71), 0.03 * mw * Math.sin(t * 59), 0]), body: (
    <Doorway t={t} open={1.02} out={<CatSea t={t} look={on(t, HEADS, 0.3)} mew={mw} big={1 + (t > MEOW ? 0.24 * spring01(t - MEOW, 2.2, 0.5) : 0)} bang={1} rise={1} />}>
      {t < 22.7 && <Kitten t={t} at={KIT} ry={0.1} look={[0, 0.9]} />}
      {t > 22.42 && <Hero t={t} b={b} pose={{ socks: true, blinks: false, blink: Math.max(hit(t - 22.96, 0.12), hit(t - 23.7, 0.12), kf(t, [24.3, 0], [24.36, 0.55], [24.8, 0.5], [24.88, 0.3])), look: [kf(t, [22.6, -0.7], [22.9, -0.7], [22.98, 0.05], [23.6, 0.05], [23.68, -0.8], [23.8, -0.8], [23.88, 0.0]), kf(t, [22.6, -0.4], [22.9, -0.4], [22.98, 0.0], [23.6, 0.0], [23.68, -0.6], [23.8, -0.6], [23.88, 0])], open: Math.max(say(t, "which"), (0.75 + 0.15 * Math.sin(t * 47)) * clamp01(blow)), smile: kf(t, [22.9, -0.2], [23.9, 0.1], [24.3, 0.0], [24.36, -0.8]), brow: kf(t, [22.8, 0.8], [23.8, 0.6], [23.95, 1]), worry: kf(t, [22.8, 0.8], [23.5, 0.5], [24.3, 0.5], [24.36, 1]), wide: 0.45, leaf: -0.4 + 1.1 * blow, leafZ: 0.4 * blow, wind: 0.2 + 0.8 * blow, handL: mixG(toB(poleL, b), [-0.6, 0.5, 0.3], fly), handR: mixG(toB(poleR, b), [0.7, 0.55, 0.3], fly), footR: fly > 0.5 ? [0.3, -0.75, 0.25, 1] : g4(toB([PP[0] - 0.04, y + 0.12 + 0.06 * scr, PP[2] + 0.12], b)), footL: fly > 0.5 ? [-0.3, -0.7, -0.3, 1] : blow > 0.05 ? [-0.36, -0.80 + 0.12 * flut, 0.1 + 0.2 * flut, 1] : g4(toB([PP[0] - 0.10, y + 0.02 - 0.05 * scr, PP[2] + 0.12], b)) }} />}
    </Doorway>
  ) };
};

/* ==================== today: Nan, the washing-up, a wall ==================== */
const todayShot = (t: number): Shot => {
  const stop = on(t, 25.42, 0.10), wipe = (1 - stop) * 0.05, NP: V3 = [0.30 - 0.04 * on(t, 24.9, 0.5), 0, 0.92], pl: V3 = add3(NP, [0.17, 0.22 - 0.03 * stop, 0.46]), cl: V3 = add3(pl, [-0.14 + wipe * Math.cos(t * 17), 0.05 + wipe * Math.sin(t * 17), 0.06]);
  const sn = kf(t, [24.88, 0.10], [25.46, -0.30]), st = t * 15, still = stop, dash = on(t, 25.60, 0.22), pB: St = { p: [sn - 1.1 * dash, 0.05 * Math.abs(Math.cos(st)) * (1 - still), 0.30], ry: kf(t, [24.9, -0.9], [25.40, -0.75], [25.48, 0.15], [25.58, 0.15], [25.68, -1.4]), rz: 0.08 * Math.sin(st) * (1 - still) + 0.2 * dash, sq: 1 + 0.05 * (1 - still) * Math.cos(2 * st) + 0.08 * ring(t - 25.47, 5, 5) };
  return { c: curve(t, [[TODAY, 0.10, 0.84, 3.75, 0.06, 0.72, 0.9, 37, 0.02], [25.4, 0.06, 0.82, 3.55, 0.05, 0.70, 0.9, 36, 0.0], [25.78, 0.05, 0.82, 3.42, 0.03, 0.70, 0.9, 35, -0.01], [REVEAL, -0.05, 0.84, 3.38, -0.75, 0.80, 0.9, 40, 0.04]]), sh: hand(t, 0.005, 0.2), ex: 1.05, body: (
    <Room t={t} drawing={1} at={[0, 0.7, 0.8]} size={1.6}>
      <NanL t={t} at={NP} ry={-0.05 - 0.45 * on(t, 25.58, 0.18)} handR={pl} handL={cl} hum={1 - stop} joy={0.7 * (1 - stop)} mouth={0.12 * (1 - stop) * Math.abs(Math.sin(t * 8))} look={[kf(t, [25.42, 0.1], [25.50, -0.95]), kf(t, [25.42, -0.25], [25.50, 0.1])]} shock={0.75 * on(t, 25.58, 0.14)} blink={Math.max(hit(t - 25.32, 0.12), hit(t - 25.56, 0.1))} socks />
      <Plate at={add3(pl, [-0.06, 0.03, 0.03])} rot={[0.95, 0, 0.2]} />
      <mesh geometry={BALL} material={cray2M} position={add3(cl, [0, 0, 0.0])} rotation={[0.3, 0, t * 6 * (1 - stop)]} scale={[0.07, 0.055, 0.03]} castShadow />
      <Hero t={t} b={pB} pose={{ socks: true, run: 0.7 * (1 - still) + dash, stride: st, high: 1, blinks: false, look: [kf(t, [24.9, 0.9], [25.40, 0.9], [25.47, 0.05], [25.6, -0.6]), 0.05], smile: 0.9, open: say(t, "today") * 0.8, squint: 0.2, wide: 0.7 * still, brow: 0.8, handL: [-0.44, 0.10, 0.44, 1], handR: [0.30, 0.18, 0.50, 1] }} heldR={<Crayon at={[0.02, 0.06, 0.08]} rot={[0.3, 0, 0.35]} s={1.2} />} />
    </Room>
  ) };
};
const wallShot = (t: number): Shot => {
  const e = t - 26.36, sl = e < 0 ? 0 : spring01(e, 2.3, 0.5), hide = on(t, 26.66, 0.12), st = t * 30, running = 1 - on(t, 26.52, 0.08), b: St = { p: [lerp(0.35, -1.42, sl), 0, 0.42], ry: kf(t, [26.36, -1.1], [26.52, -0.7], [26.62, 0.12], [27.35, 0.22]), rz: -0.22 * hit(e - 0.10, 0.25) + 0.03 * Math.sin(t * 3) * hide, sq: 1 - 0.08 * hit(e - 0.14, 0.2) + 0.05 * ring(t - 26.68, 4, 5) - 0.03 * hit(t - 26.9, 0.18) };
  return { c: curve(t, [[REVEAL, -1.35, 1.00, 2.05, -1.74, 1.04, -0.3, 49, 0.05], [26.10, -1.55, 1.04, 2.52, -1.76, 1.04, -0.3, 49, -0.02], [26.34, -1.52, 1.04, 2.62, -1.76, 1.03, -0.3, 49, -0.01], [26.6, -1.46, 1.03, 3.02, -1.70, 1.00, -0.3, 49, 0.0], [CROSS, -1.40, 1.00, 2.72, -1.60, 0.96, -0.3, 47, 0.02]]), sh: hand(t, 0.006, 0.3), ex: 1.05, body: (
    <Room t={t} drawing={1} at={[-1.5, 0.8, 0.2]} size={1.7}>
      <Hero t={t} b={b} heldR={<Crayon at={[0.0, 0.10, 0.0]} rot={[lerp(0.3, 0.1, hide), 0, lerp(0.35, 0.25, hide)]} s={1.45} />} pose={{ socks: true, run: running, stride: st, blinks: false, blink: Math.max(hit(t - 26.62, 0.11), hit(t - 27.0, 0.1), hit(t - 27.13, 0.1)), look: [kf(t, [26.5, -0.5], [26.58, 0], [26.84, 0], [26.90, 0.8], [27.02, 0.8], [27.09, 0]), kf(t, [26.5, 0.1], [26.84, 0.1], [26.9, 0.35], [27.02, 0.35], [27.09, 0.1])], open: say(t, "wall") * 0.85 * hide, smile: kf(t, [26.4, 0.2], [26.68, 1]), mw: kf(t, [26.6, 0.13], [26.76, 0.20]), brow: kf(t, [26.6, 0.4], [26.75, 1]), worry: kf(t, [26.6, 0.2], [26.8, 0.9]), wide: 0.5, handL: g3(t, [[26.55, [-0.66, 0.05, 0.3]], [26.75, [-0.62, -0.18, -0.2]]]), handR: g3(t, [[26.50, [0.62, 0.20, 0.40]], [26.62, [0.80, 0.26, 0.0]], [26.76, [0.36, 0.44, -0.46]]]), leaf: 0.4 * ring(e - 0.14, 4, 4) }} />
      <Dust a={e - 0.10} at={[-1.6, 0.04, 0.5]} s={0.22} dir={[-0.8, 0, 0]} n={8} />
      {/* what the artist has on him */}
      {[[0.23, 0.02, 0.38, "r"], [-0.30, -0.10, 0.33, "y"]].map(([x, y, z, c], i) => <mesh key={i} geometry={DOT} material={c === "r" ? crayM : cray2M} position={toW([x as number, y as number, (z as number) + 0.035], b)} rotation={[0, 0, 0.6 + i]} scale={[0.05, 0.010, 0.012]} />)}
    </Room>
  ) };
};
const crossShot = (t: number): Shot => {
  const m = say(t, "growup"), GR = LINE("growup").words, big = on(t, GR[1].s - 0.03, 0.1), stomp = hit(t - GR[1].s, 0.3) + hit(t - GR[2].s, 0.3), NP: V3 = [-0.25, 0, 1.1];
  const fist: V3 = add3(NP, [-0.40, 0.66 + 0.10 * Math.sin(t * 19) * big, 0.42]);
  return { c: curve(t, [[CROSS, 0.02, 0.52, 3.15, -0.20, 0.60, 1.1, 38, 0.02], [27.9, -0.06, 0.48, 2.92, -0.22, 0.60, 1.1, 38, 0.0], [28.3, -0.15, 0.46, 2.66, -0.24, 0.58, 1.1, 38, -0.03], [GROW0, -0.17, 0.46, 2.60, -0.24, 0.58, 1.1, 38, -0.035]]), sh: add3(hand(t, 0.005, 0.2 + 1.2 * m * big), [0, 0.012 * stomp, 0]), ex: 1.05, body: (
    <Room t={t} drawing={1} at={[-0.25, 0.7, 1.1]} size={1.3}>
      <NanL t={t} at={add3(NP, [0, 0.03 * Math.max(0, Math.sin((t - GR[1].s) * 16)) * big, 0])} ry={0.10 - 0.06 * big} handL={fist} handR={add3(NP, [0.36, 0.36, 0.40])} cross={kf(t, [CROSS - 0.1, 0.55], [27.5, 0.8], [27.95, 1])} mouth={m * (0.8 + 0.45 * big)} look={[0.05, 0.12]} blink={hit(t - 27.86, 0.1)} nod={-1.2 * big * m} bow={0.25 * big} socks />
      {/* the top of a very small artist, in the wind */}
      <Hero t={t} b={{ p: [0.10, -0.64 - 0.05 * big + 0.012 * Math.sin(t * 41), 1.70], ry: PI - 0.25, rx: -0.10 * big, sq: 1 - 0.08 * big, k: 0.78 }} pose={{ socks: true, leaf: 0.2 + 0.4 * big, leafZ: 0.3 * big, wind: 0.15 + 0.85 * m * big }} />
    </Room>
  ) };
};

/* ==================== don't WRITE it ==================== */
/** how big he is */
const growK = (t: number) => t < BURST ? 1 : kf(t, [30.50, 1], [30.57, 1.26], [30.63, 1.20], [30.71, 1.62], [30.77, 1.52], [30.95, 2.16], [31.05, 2.18], [31.25, 3.3]);
const growShot = (t: number): Shot => {
  const k = kOf(t, "grow"), pen0 = penAt("grow", k), lift = on(t, 30.36, 0.1), pen: V3 = add3(pen0, [0.02 * lift, 0, 0.12 * lift]), yank = 0.02 * Math.sin(t * 17) * (k < 1 ? 1 : 0);
  const arm: V3 = lerpV([-0.36, 0.80, 0.52], add3(pen, [-0.03, -0.05, 0.16]), 0.66);
  // before: a sack on her arm. After: flung off to the middle of the room
  const off = clamp01((t - 30.28) / 0.24), fl = smooth(off), K = growK(t), hitC = t - 30.95, HX = HOLE[0], HZ = HOLE[2];
  const wr = t - 28.6, swing = 0.22 * Math.sin(wr * 7.3), hang: V3 = [0.03 + 0.05 * Math.sin(wr * 7.3 + 0.4) + 0.08 * k, -0.30 + 0.05 * Math.abs(Math.sin(t * 9)) + yank, arm[2] + 0.36];
  const p: V3 = off <= 0 ? hang : [lerp(hang[0], HX, fl), lerp(hang[1], 0, fl) + 0.22 * Math.sin(PI * off), lerp(hang[2], HZ, fl)];
  const press = hitC > -0.03 ? hit(hitC + 0.03, 0.16) : 0, burst = on(t, 31.06, 0.14);
  const pulse = 0.05 * ring(t - 30.57, 5, 6) + 0.05 * ring(t - 30.71, 5, 6), sqT = 2.44 / (1.2 * K), sq = off <= 0 ? 1.03 + 0.04 * Math.sin(t * 9) : 1 + pulse - 0.1 * hit(t - 30.46, 0.12) - 0.24 * press, sqC = K > 1.6 && t < 31.06 ? Math.min(sq, sqT) : lerp(Math.min(sq, sqT), 1.12, burst);
  const b: St = { p: add3(p, [0, 0.5 * burst * burst, 0]), k: K, sq: sqC, ry: off <= 0 ? kf(t, [28.6, -0.7], [28.74, -0.25], [29.3, 0.05], [29.55, -0.3], [30.1, 0.0], [30.3, -0.4]) + 0.15 * swing : lerp(-0.6, 0.0, fl), rz: off <= 0 ? swing * 0.7 : -0.5 * Math.sin(PI * off) + 0.03 * Math.sin(t * 31) * on(t, 30.55, 0.1), rx: off <= 0 ? 0.05 : -0.15 * Math.sin(PI * off) + 0.05 * on(t, 30.6, 0.3) };
  // the ceiling lamp comes down on his forehead like a small hat
  const worn = on(t, 30.74, 0.10), up1 = 0.8167 * K * sqC, lampAt: V3 = lerpV([HX, 2.18, HZ], [HX + 0.05 * K, b.p[1] + up1 + 0.46 * S * K * 0.86 * sqC + 0.17, HZ + 0.48 * S * K * 0.52 / Math.sqrt(sqC) + 0.13], worn);
  const cl = Math.max(0, spring01(t - 30.42, 4.6, 0.4)), cr = Math.max(0, spring01(t - 30.53, 4.6, 0.4)), chk = 1 - on(t, 30.74, 0.2);
  const gL = toB(add3(arm, [-0.10, -0.02, 0.07]), b), gR = toB(add3(arm, [0.09, 0.03, 0.06]), b), w = 1 - on(t, 30.28, 0.08);
  const c = curve(t, [[GROW0, 0.36, 1.46, 3.25, -0.05, 0.42, 0.2, 43, 0.05], [29.3, 0.28, 1.42, 3.10, -0.05, 0.40, 0.2, 42, 0.0], [30.2, 0.20, 1.36, 3.02, -0.03, 0.42, 0.2, 43, -0.03], [30.42, 0.30, 1.04, 3.55, 0.36, 0.78, 1.0, 46, 0.0], [30.7, 0.18, 0.72, 4.02, 0.38, 1.02, 1.45, 58, 0.02], [30.95, 0.14, 0.52, 4.10, 0.42, 1.24, 1.45, 72, 0.02], [ROOF, 0.12, 0.44, 4.10, 0.42, 1.44, 1.45, 77, 0.05]]);
  return { c, sh: add3(hand(t, 0.006, 0.3 + 1.2 * on(t, 30.6, 0.3)), [0, 0.03 * ring(hitC, 9, 8) + 0.012 * hit(t - 30.52, 0.15) + 0.016 * hit(t - 30.64, 0.15) + 0.02 * hit(t - 30.78, 0.15), 0]), ex: 1.05, body: (
    <Room t={t} drawing={1} hole={on(t, 31.06, 0.05)} at={[0.1, 0.9, 0.9]} size={t < 30.4 ? 1.3 : 2.3}>
      <NanL t={t} at={NS} ry={2.42} handL={pen} holdPen="L" look={[0.1, 0.05]} cross={0.75 * (1 - on(t, 30.4, 0.2))} hum={on(t, 30.45, 0.2)} lean={0.10 + 0.05 * Math.sin((t - 28.6) * 7.3) * w} nod={0.5 * Math.sin(t * 17) * (k < 1 ? 1 : 0)} socks />
      <Lamp at={lampAt} rot={[0.50 * worn, 0, -0.16 * worn + 0.03 * Math.sin(t * 2) + 0.12 * ring(t - 30.84, 5, 5)]} cord={lerp(2.6 - 2.18, 0.16, worn)} s={1 + 0.5 * worn} />
      <Hero t={t} b={b} hat={<><Cheeks l={cl * chk} r={cr * chk} /><Plaster k={on(t, 31.06, 0.05)} /></>} pose={{ socks: true, blinks: false, blink: Math.max(hit(t - 29.02, 0.1), 0.95 * hit(hitC + 0.02, 0.13)), look: off <= 0 ? [kf(t, [28.7, -0.5], [29.10, -0.4], [29.18, 0.05], [29.5, 0.05], [29.58, -0.2], [29.95, 0.15], [30.02, 0.0]), kf(t, [28.7, 0.6], [29.10, 0.8], [29.18, 0.15], [29.5, 0.15], [29.58, 0.95], [29.95, 0.95], [30.02, 0.2])] : [kf(t, [30.4, -0.5], [30.46, 0], [30.56, 0.5], [30.62, 0], [30.7, 0]), kf(t, [30.4, 0.2], [30.46, -0.5], [30.62, -0.4], [30.72, 0.1], [30.86, 0.9], [31.0, 0.9], [31.1, 0.1])],
        open: Math.max(say(t, "write") * (t > 30.42 && t < 30.62 ? 0.2 : 1), 0), round: 0.5 * hit(t - 30.45, 0.3), smile: kf(t, [28.7, -0.5], [30.4, -0.4], [31.1, -0.3]), brow: kf(t, [28.7, 0.7], [30.4, 1]), worry: 1, wide: kf(t, [28.7, 0.5], [29.9, 0.6], [30.25, 1]), sad: 0.2 * w, wind: 0.15, leaf: 0.3 * Math.sin((t - 28.6) * 7.3) * w - 0.5 * on(t, 30.9, 0.05) * (1 - burst), kick: w, tuck: 0.25 * w,
        handL: off < 0.4 ? mixG(gL, [-0.8, 0.4, 0.3], 1 - w) : g3(t, [[30.4, [-0.8, 0.4, 0.3]], [30.55, [-0.82, -0.05, 0.35]], [30.8, [-0.86, 0.15, 0.3]], [30.98, [-0.70, 0.52, 0.2]], [31.1, [-0.62, 0.62, 0.1]]]), handR: off < 0.4 ? mixG(gR, [0.8, 0.5, 0.3], 1 - w) : g3(t, [[30.4, [0.8, 0.5, 0.3]], [30.55, [0.82, -0.05, 0.35]], [30.8, [0.86, 0.15, 0.3]], [30.98, [0.70, 0.52, 0.2]], [31.1, [0.62, 0.62, 0.1]]]) }} />
      <Dust a={t - 30.50} at={[HX, 0.03, HZ]} s={0.45} n={10} />
      <Debris a={t - 30.96} />
    </Room>
  ) };
};

/* ==================== out of the roof ==================== */
const roofShot = (t: number): Shot => {
  const a = t - ROOF, k = 2.7 + 1.5 * a, sq = 1.30 - 0.22 * on(a, 0.35, 0.5) + 0.04 * Math.sin(t * 17), top = 4.35 + 4.4 * a + 7.2 * a * a, p: V3 = [0.05 * Math.sin(t * 9), top - 1.2 * k * sq, 0], b: St = { p, k, sq, ry: -0.18 + 0.3 * a, rz: 0.05 * Math.sin(t * 7) };
  const fy = p[1] + 0.93 * k * sq, d = 4.5 + 1.5 * a, flap = Math.sin(t * 41), arms = on(a, 0.12, 0.2);
  return { c: curve(t, [[ROOF, -1.5, fy + 2.1, d + 0.6, 0.02, fy + 0.1, 0, 50, 0.08], [31.45, -1.0, fy + 1.5, d, 0.0, fy - 0.1, 0, 52, 0.03], [31.8, -0.2, fy + 1.5, d, 0.0, fy - 0.25, 0, 54, -0.04], [CLOUDS, 0.7, fy + 1.9, d + 0.2, 0.0, fy - 0.35, 0, 56, -0.10]]), sh: hand(t, 0.03, 1.6), body: (
    <RoofTop t={t} a={a + 0.03} r={1.12}>
      <Hero t={t} b={b} hat={<><Plaster k={1} /><group position={[0.02, 0.60, 0.02]} rotation={[0.05, 0, 0.16 + 0.05 * flap]}><Lamp at={[0, 0.06, 0]} s={0.42} cord={0.3} /></group></>} pose={{ socks: true, blinks: false, blink: hit(a - 0.42, 0.1), look: [kf(a, [0, 0], [0.3, -0.5], [0.4, -0.5], [0.5, 0.4], [0.7, 0]), kf(a, [0, 0.4], [0.28, 0.2], [0.36, -0.9], [0.62, -0.9], [0.74, 0.0])], open: kf(a, [0, 0.4], [0.1, 0.95], [0.9, 1]) * (0.9 + 0.1 * flap), round: 0.35, smile: -0.4, worry: 1, brow: 1, wide: 1, pup: 0.7, wet: 0.3, leaf: -0.55 + 0.12 * flap, wind: 1, handL: mixG([-0.62, 0.55, 0.1], [-0.95, 0.35 + 0.22 * Math.sin(t * 27), 0.15], arms), handR: mixG([0.62, 0.55, 0.1], [0.95, 0.35 + 0.22 * Math.sin(t * 27 + 2), 0.15], arms) }} />
      {a > 0.68 && <AirPuffs max={30} list={Array.from({ length: 26 }).map((_, i) => { const q = clamp01((a - 0.68) / 0.27), w = i * 2.4, u = 0.12 + 0.8 * hash(i * 3) + q * 0.35; return { p: [2.4 * Math.cos(w) * (0.5 + 0.5 * hash(i)), fy + 3.2 - 6 * u, 0.5 + 2.4 * hash(i * 7)] as V3, s: 0.8 + 1.0 * hash(i * 5), o: 0.62 * q * Math.sin(PI * clamp01(u / 1.4)), c: "#dfe8ee", r: i }; })} />}
    </RoofTop>
  ) };
};

/* ==================== above the clouds: he is a grown-up ==================== */
const cloudShot = (t: number): Shot => {
  const a = t - CLOUDS, rise = spring01(a + 0.05, 1.5, 0.5), k = 3.25, gu = on(t, 32.45, 0.4), tk = Math.max(0, spring01(t - 32.30, 2.6, 0.38)), tie = Math.max(0, spring01(t - 33.10, 2.2, 0.42)), wr = on(t, 33.16, 0.2) * (1 - on(t, 34.05, 0.25)), m = say(t, "ooh", "bin");
  const b: St = { p: [0, -0.80 - 0.8167 * k - 2.8 * (1 - rise) + 0.03 * Math.sin(t * 1.9), 0], k, sq: 1 + 0.10 * (1 - rise) + 0.03 * ring(t - 32.32, 4, 5) + 0.025 * ring(t - 33.12, 4, 5) - 0.02 * m, ry: kf(t, [32.15, 0.02], [32.6, 0.12], [33.3, 0.05], [33.9, 0.16], [34.7, 0.18]), rz: kf(t, [32.4, 0], [32.7, 0.06], [33.4, -0.04], [34.3, 0.03]) };
  const lf = (t - LEMFLY) / 0.74, lat: V3 = [lerp(-1.6, 5.4, lf), 0.02 + 0.40 * lf + 0.06 * Math.sin(t * 13), 1.75];
  return { c: curve(t, [[CLOUDS, 0.6, 2.9, 5.6, 0.0, -1.5, 0, 54, -0.08], [32.42, 1.5, 1.2, 6.0, 0.0, -1.10, 0, 51, 0.0], [33.1, 1.7, 0.1, 5.7, -0.04, -1.02, 0, 47, 0.03], [34.0, 0.5, -0.25, 5.5, -0.03, -1.00, 0, 46, 0.01], [34.72, -0.7, -0.35, 5.2, 0.0, -0.98, 0, 46, -0.02]]), sh: add3(hand(t, 0.02, 0.15), [0.05 * ring(t - 34.2, 6, 6), 0, 0]), body: (
    <CloudTop t={t} k={rise}>
      <directionalLight position={[2, 2, 6]} intensity={0.55} color="#ffe6cc" />
      <Hero t={t} b={b} hat={<><Tache k={tk} twitch={0.8 * ring(t - 32.55, 3, 2.5) + 0.25 * Math.sin(t * 9) * m} /><Tie t={t} k={tie} sway={0.3 * Math.sin(t * 2.2)} lift={0.5} /><Plaster k={1} /><Lamp at={[0.0, 0.66, 0.02]} rot={[0.05, 0, 0.16]} s={0.42} cord={0.25} /></>} pose={{ socks: true, blinks: false, blink: Math.max(hit(a - 0.05, 0.14), hit(t - 32.42, 0.12), hit(t - 33.06, 0.12), kf(t, [33.90, 0], [33.96, 1], [34.02, 0]), hit(t - 34.52, 0.13)), look: [kf(t, [32.2, 0], [32.36, 0], [33.0, 0.15], [33.2, -0.45], [33.62, -0.45], [33.72, 0.12], [34.04, 0.12], [34.1, -0.9], [34.42, 0.9], [34.56, 0.9], [34.64, 0.12]), kf(t, [32.2, 0.3], [32.36, -0.95], [32.62, -0.9], [32.78, 0.08], [33.06, 0.08], [33.12, -0.95], [33.62, -0.75], [33.72, 0.04])],
        open: m * 0.9, round: 0.6 * say(t, "ooh"), smile: kf(t, [32.2, -0.2], [32.5, 0.1], [32.9, 0.5], [33.3, 0.0]), brow: kf(t, [32.2, 0.8], [32.4, 1], [33.0, 0.4], [33.5, 0.15], [34.1, 0.15], [34.2, 0.75], [34.5, 0.3]), browR: kf(t, [32.7, 0], [32.85, 0.6], [33.1, 0], [34.1, 0], [34.2, 0.5]), wide: kf(t, [32.2, 0.8], [32.5, 0.5], [32.85, 0]), lidL: 0.36 * gu, lidR: 0.36 * gu, leaf: 0.1 * Math.sin(t * 2.4), wind: 0.12, handL: mixG([-0.74, -0.34, 0.3], [-0.40, -0.13, 0.66], wr), handR: mixG([0.76, -0.36, 0.25], [0.26, -0.02, 0.60], on(t, 32.62, 0.16) * (1 - on(t, 33.05, 0.15))) }} />
      {lf > -0.1 && lf < 1.15 && <LemonDragged t={t} at={lat} ry={PI / 2} roll={-1.25} fly tug={1} pitch={0.06 * Math.sin(t * 9)} s={1.0} />}
      {lf > 0 && lf < 1.1 && <Streaks t={t} a={add3(lat, [-3.4, 0, 0])} b={add3(lat, [-0.6, 0, 0])} w={0.42} r={0.012} n={10} v={1.4} />}
    </CloudTop>
  ) };
};

/* ==================== the edit ==================== */
const CUTS: [number, (t: number) => Shot][] = [[SHOES, monShot], [LEMON - 0.07, shoeShot], [TUE, lemonShot], [BERG, tueShot], [BATH, bergShot], [WED, bathShot], [DOOR, wedShot], [21.55, hallShot], [22.32, ohShot], [TODAY, seaShot], [REVEAL, todayShot], [CROSS, wallShot], [GROW0, crossShot], [ROOF, growShot], [CLOUDS, roofShot], [1e9, cloudShot]];
/** 4.27 to 34.72 s (Monday to the clouds). Director A */
export const SceneA: React.FC<{ t: number }> = ({ t }) => {
  const i = CUTS.findIndex(([end]) => t < end), s = CUTS[i][1](t);
  return <><Exposure value={s.ex ?? 1} /><Rig s={s} /><Socks key={i}>{s.body}</Socks><Look bloom={0.5} threshold={1} ao={0} /></>;
};
