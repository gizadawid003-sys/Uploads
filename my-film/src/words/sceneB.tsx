/* Director B: the hook (0 to 3.17) and everything from the rain (26.55) to the end (62.25). The last frame is the first frame. */
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { CameraRig, Cam, Exposure } from "../core/rig";
import { V3, bump, cam as kcam, clamp01, hash, lerp, lerpV as mix, smooth, win } from "../kit";
import { S as US } from "../kit/actor";
import { Look } from "../kit/look";
import { add3, glide, handheld, hit, ring, spring01, wobble } from "../kit/motion";
import { BALL } from "../kit/room";
import { Bod, Fruit, into, out } from "../float/people";
import type { PipPose } from "../hop/Pip";
import { Blueberry, Comets, Counter, FOLK_H, Folk, Lemon, Nan, Slots, Sparks, WordBead, cup, keep, lap, nanHand } from "./cast";
import { Flower, Porch, Puff, Puffs, Street, townSpot } from "./world";
import { BREATH, COMETS, DOOR, DUR, FACE, FLOWER, GIVE, GONE, HANDS, HUG, LEAN, LOVE, MILL, MUTE, PAT, PEEK, RAIN, SAY, SING, STOP, TEN, THINK, TOWN, TUG, left } from "./timeline";

const PI = Math.PI, TAU = PI * 2;
const k01 = (t: number, a: number, b: number) => smooth(win(t, a, b));
type Shot = { c: Cam; shake?: V3; expo?: number; bloom?: number; body: React.ReactNode };
const near = (c: Cam, far = 420): Cam => ({ ...c, near: 0.05, far });
const PY = 0.817, CY = 0.98; // Pip's middle when he stands; how far over it his number floats
const pip = (x: number, y: number, z: number, o: Partial<Bod> = {}): Bod => ({ c: [x, y, z], k: 1, ...o });
const H = (b: Bod, p: V3, w = 1): [number, number, number, number] => { const q = into(p, b); return [q[0], q[1], q[2], w]; };
const arc = (a: V3, b: V3, u: number, h: number): V3 => { const p = mix(a, b, u); return [p[0], p[1] + h * 4 * u * (1 - u), p[2]]; };
const face2 = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const WORDS4 = ["You", "are", "not", "alone"], SAVED = ["I", "LOVE", "YOU", "NAN"], LOVEW = ["I", "love", "you", "Nan"];
const NAN_N = 3068, BERRY_N = 999412;

/* ------------------------------------------------------------------ small things of our own */
const O3 = new THREE.Object3D();
const Inst: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; n: number; set: (i: number, o: THREE.Object3D) => boolean | void; noMirror?: boolean }> = ({ g, m, n, set, noMirror }) => {
  const im = useMemo(() => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; return q; }, [g, m, n]);
  im.userData.noMirror = noMirror;
  useLayoutEffect(() => { for (let i = 0; i < n; i++) { O3.position.set(0, 0, 0); O3.rotation.set(0, 0, 0); O3.scale.set(1, 1, 1); if (set(i, O3) === false) O3.scale.set(0, 0, 0); O3.updateMatrix(); im.setMatrixAt(i, O3.matrix); } im.instanceMatrix.needsUpdate = true; });
  return <primitive object={im} />;
};
const DROP_G = new THREE.SphereGeometry(1, 8, 6);
const waterM = new THREE.MeshStandardMaterial({ color: "#d6e6ff", roughness: 0.08, emissive: "#7f97d8", emissiveIntensity: 0.35, transparent: true, opacity: 0.7 });
/** a boot goes into a puddle */
const Splash: React.FC<{ a: number; at: V3; s?: number; n?: number; seed?: number }> = ({ a, at, s = 1, n = 22, seed = 0 }) => a <= 0 || a > 0.62 ? null : (
  <group position={at} scale={s}><Inst g={DROP_G} m={waterM} n={n} set={(i, o) => { const h = (k: number) => hash(seed * 5.1 + i * 2.31 + k), an = h(1) * TAU, sp = 0.55 + 0.75 * h(2), v = 1.3 + 1.5 * h(3), y = v * a - 4.9 * a * a; if (y < 0) return false; o.position.set(Math.cos(an) * sp * a, y, Math.sin(an) * sp * a * 0.8); const r = 0.005 + 0.009 * h(4); o.scale.set(r, r * (1 + 0.5 * Math.abs(v - 9.8 * a)), r); o.rotation.z = -Math.cos(an) * 0.4; }} /></group>
);
const streakM = new THREE.MeshBasicMaterial({ color: "#ffe9c4", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
/** air rushing into (k < 0) or out of a mouth */
const Wind: React.FC<{ t: number; at: V3; k: number; n?: number; dir?: 1 | -1 }> = ({ t, at, k, n = 46, dir = -1 }) => k <= 0.01 ? null : (
  <group position={at}><Inst g={DROP_G} m={streakM} n={n} set={(i, o) => {
    const h = (q: number) => hash(i * 3.3 + q), f = (t * (2.3 + 1.4 * h(1)) + h(2)) % 1, u = dir < 0 ? 1 - f : f, r = 0.15 + 2.1 * u * u, an = h(3) * TAU, el = 0.1 + 0.8 * h(4), d = new THREE.Vector3(Math.cos(an) * Math.sin(el * 1.5), Math.sin(an) * Math.sin(el * 1.5) * 1.1, Math.cos(el * 1.5));
    o.position.copy(d).multiplyScalar(r); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); const w = k * Math.sin(PI * f) * 0.0065; o.scale.set(w, w, (0.06 + 0.22 * u) * k);
  }} /></group>
);
const petalM = [new THREE.MeshStandardMaterial({ color: "#f0708a", roughness: 0.8, side: THREE.DoubleSide }), new THREE.MeshStandardMaterial({ color: "#5f9a48", roughness: 0.8, side: THREE.DoubleSide })];
const petalG = new THREE.SphereGeometry(1, 8, 5);
/** rose petals and leaves: pulled into the breath, then blown out by the song */
const Petals: React.FC<{ a: number; to: V3; blow: number; n?: number }> = ({ a, to, blow, n = 26 }) => a <= 0 ? null : <>{[0, 1].map((m) => <Inst key={m} g={petalG} m={petalM[m]} n={n / 2} set={(i, o) => {
  const h = (q: number) => hash(i * 4.7 + q + m * 31), s: V3 = [(h(1) - 0.5) * 2.9, 0.5 + 1.9 * h(2), -0.3 + 2.1 * h(3)], u = clamp01((a - 0.3 * h(4)) / 0.75), p = mix(s, to, u * u); if (blow <= 0 && u >= 0.99) return false;
  const b = Math.max(0, blow), d: V3 = [(h(5) - 0.5) * 2.6, (h(6) - 0.35) * 1.8, 2.4 + 2 * h(7)], e = 1 - Math.exp(-2.1 * b), q: V3 = b > 0 ? [to[0] + d[0] * e, to[1] + d[1] * e - 0.42 * b * b, to[2] + d[2] * e] : p; if (q[1] < 0.02) q[1] = 0.02;
  o.position.set(q[0] + 0.05 * Math.sin(a * 9 + i), q[1], q[2]); o.rotation.set(a * 7 * (h(8) + 0.3), i, a * 9 * h(9)); o.scale.set(0.036, 0.007, 0.026);
}} />)}</>;
const shaftG = (() => { const g = new THREE.PlaneGeometry(1, 1, 10, 8), P = g.attributes.uv, c = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), k = Math.sin(PI * x) ** 2 * smooth(y * 2.2) * (0.35 + 0.65 * y); c.set([k, k * 0.8, k * 0.5], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g; })();
/** light finding a gap in the clouds */
const Shafts: React.FC<{ t: number; k: number; at?: V3 }> = ({ t, k, at = [0, 0, -1.3] }) => {
  const ms = useMemo(() => [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })), []);
  if (k <= 0.01) return null;
  return <group position={at}>{[[-0.75, 0.75, 0.95], [-0.1, 0.95, 1.15], [0.55, 0.6, 0.9], [1.1, 0.5, 0.7]].map(([x, w, o], i) => { ms[i].opacity = 0.2 * k * o * (1 + 0.18 * Math.sin(t * 0.8 + i * 2)); return <mesh key={i} geometry={shaftG} material={ms[i]} position={[x + 0.75, 1.9, -0.15 * i]} rotation={[0, 0, -0.42]} scale={[w, 5.6, 1]} renderOrder={57} />; })}</group>;
};

/* ------------------------------------------------------------------ his face: brows, real eyelids, a mouth that shuts, a mouth that yells (same kit as the first half) */
const BROWM = new THREE.MeshStandardMaterial({ color: "#3a1d0e", roughness: 0.6 }), LASHM = new THREE.MeshStandardMaterial({ color: "#2b1410", roughness: 0.7 });
const Brows: React.FC<{ r?: number; a?: number }> = ({ r = 0, a = 0 }) => <>{[-1, 1].map((q) => <mesh key={q} geometry={BALL} material={BROWM} position={[q * 0.152, 0.302 + r, 0.392 - 0.35 * Math.max(0, r)]} rotation={[-0.35, q * 0.22, -q * 0.45 * a]} scale={[0.082, 0.02, 0.022]} />)}</>;
const caps: { g: THREE.BufferGeometry; e: THREE.BufferGeometry }[] = [];
const capAt = (k: number) => { const i = Math.round(clamp01(k) * 24); if (!caps[i]) { const a = lerp(0.12, 2.86, (i / 24) ** 0.8), e = new THREE.TorusGeometry(Math.sin(a), 0.036, 6, 36); e.rotateX(PI / 2); e.translate(0, Math.cos(a), 0); caps[i] = { g: new THREE.SphereGeometry(1, 30, 14, 0, TAU, 0, a), e }; } return caps[i]; };
const joyG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }).map((_, i) => { const f = -0.95 + (1.9 * i) / 8, e = 0.1 - 0.62 * f * f; return new THREE.Vector3(1.012 * Math.sin(f) * Math.cos(e), 1.012 * Math.sin(e), 1.012 * Math.cos(f) * Math.cos(e)); })), 40, 0.062, 7);
const lidM = new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#ff7000").multiplyScalar(0.9), roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 });
const Lids: React.FC<{ k: number; joy?: boolean }> = ({ k, joy }) => { if (k <= 0.02 && !joy) return null; const c = capAt(joy ? 1 : k); return <>{[-1, 1].map((q) => <group key={q} position={[q * 0.15, 0.12, 0.37]} rotation={[0, q * 0.18, 0]} scale={[0.152, 0.182, 0.158]}><group rotation={[joy ? 0.5 : 0.5 * smooth(k * 2), 0, 0]}><mesh geometry={c.g} material={lidM} />{!joy && <mesh geometry={c.e} material={LASHM} />}</group>{joy && <mesh geometry={joyG} material={LASHM} />}</group>)}</>; };
const skinZ = (x: number, y: number) => 0.48 * Math.sqrt(Math.max(0.02, 1 - (x / 0.5) ** 2 - (y / 0.46) ** 2));
const Patch: React.FC<{ y: number; w: number; h: number; lift?: number; e?: number; m: THREE.Material }> = ({ y: cy, w, h, lift = 0.03, e = 8, m }) => {
  const R = 6, A = 32, g = useMemo(() => { const q = new THREE.BufferGeometry(), ix: number[] = []; q.setAttribute("position", new THREE.BufferAttribute(new Float32Array((1 + R * A) * 3), 3)); for (let j = 0; j < A; j++) { const n = (j + 1) % A; ix.push(0, 1 + j, 1 + n); for (let k = 0; k < R - 1; k++) { const a = 1 + k * A + j, b = 1 + k * A + n; ix.push(a, a + A, b + A, a, b + A, b); } } q.setIndex(ix); return q; }, []);
  useLayoutEffect(() => { const Q = g.attributes.position as THREE.BufferAttribute, put = (i: number, k: number, a: number) => { const x = w * k * Math.cos(a), y = cy + h * k * Math.sin(a); Q.setXYZ(i, x, y, skinZ(x, y) + lift * (1 - k ** e)); }; put(0, 0, 0); for (let k = 1; k <= R; k++) for (let j = 0; j < A; j++) put(1 + (k - 1) * A + j, k / R, (j / A) * TAU); Q.needsUpdate = true; g.computeVertexNormals(); });
  return <mesh geometry={g} material={m} frustumCulled={false} />;
};
const mawM = new THREE.MeshStandardMaterial({ color: "#3a0c16", roughness: 0.7 }), teethM = new THREE.MeshStandardMaterial({ color: "#f3eee0", roughness: 0.35 }), rimM = new THREE.MeshStandardMaterial({ color: "#c9500c", roughness: 0.55 }), pinkM = new THREE.MeshPhysicalMaterial({ color: "#ee6f8a", roughness: 0.35, clearcoat: 0.6 });
const Yell: React.FC<{ k: number; w?: number }> = ({ k, w = 1 }) => { if (k <= 0.03) return null; const W = (0.1 + 0.1 * k) * w, h = 0.03 + 0.15 * k, y = -0.15 - 0.055 * k; return <><Patch y={y} w={W + 0.016} h={h + 0.016} lift={0.034} e={5} m={rimM} /><Patch y={y} w={W} h={h} lift={0.04} m={mawM} /><Patch y={y - h * 0.52} w={W * 0.62} h={h * 0.4} lift={0.05} e={3} m={pinkM} /><Patch y={y + h * 0.76} w={W * 0.56} h={h * 0.13} lift={0.047} m={teethM} /></>; };
/** a mouth that is really shut: just a line on the peel. -1 = a small smile, 0 = flat, 1 = sad. (NOMOUTH folds the usual grin away to nothing) */
const NOMOUTH = -0.5556;
const lipG = [-1, 0, 1].map((d) => { const w = d < 0 ? 0.092 : 0.07; return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 11 }, (_, i) => { const u = i / 5 - 1, y = -0.15 + d * 0.03 * (0.5 - u * u); return new THREE.Vector3(u * w, y, skinZ(u * w, y) + 0.003); })), 22, 0.0098, 8); });
const Lips: React.FC<{ k: number; mood: number }> = ({ k, mood }) => k <= 0.02 ? null : <mesh geometry={lipG[mood + 1]} material={LASHM} scale={[0.6 + 0.4 * k, 1, 1]} />;

/* ------------------------------------------------------------------ Pip, his flower and his number */
type PipP = { t: number; b: Bod; pose?: Partial<PipPose>; flower?: number; frot?: V3; n?: ((t: number) => number) | number; out?: number; cat?: V3; cs?: number; tone?: number; rattle?: number; face?: React.ReactNode; glow?: number; tears?: number; cry?: number; mood?: -1 | 0 | 1; joy?: boolean; num?: boolean };
const wetM = new THREE.MeshPhysicalMaterial({ color: "#e4f4ff", roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.8, emissive: "#9fc8ff", emissiveIntensity: 0.25 });
const Tears: React.FC<{ k: number; t: number }> = ({ k, t }) => <>{[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={wetM} position={[s * 0.155, -0.012 + 0.004 * Math.sin(t * 9), 0.478]} scale={[0.082 * k, 0.026 * k, 0.022]} />)}</>;
/** the mouth shuts by itself when pose.mouth goes under 0.12; pose.blink moves the eyelids */
const P: React.FC<PipP> = ({ t, b, pose, flower, frot = [0, 0, 0], n = left, out: o = 0, cat, cs = 1, tone, rattle = 0, cry = 0, face, glow = 1, tears = 0, mood = 0, joy = false, num = true }) => {
  const m = pose?.mouth ?? 0, none = m < 0 || (pose?.cover ?? 0) > 0.6, mv = none || m < 0.03 ? NOMOUTH : m < 0.12 ? lerp(NOMOUTH, 0.12, m / 0.12) : m;
  return (
    <>
      <Fruit t={t} b={b} color={t > RAIN && t < COMETS ? "#ff8a1e" : undefined} blinks={false} pose={{ ...pose, mouth: mv, fear: mv < 0 ? Math.min(0.49, pose?.fear ?? 0) : pose?.fear, blink: 0 }} hat={<>{(pose?.fear ?? 0) <= 0.01 && <Brows r={0.03 * Math.max(0, pose?.lookY ?? 0)} />}<Lids k={pose?.blink ?? 0} joy={joy} />{!none && <Lips k={1 - m / 0.03} mood={mood} />}{tears > 0.03 && <Tears k={tears} t={t} />}{face}</>} held={flower === undefined ? undefined : <group scale={1 / US} rotation={frot}><Flower t={t} at={[0, 0.02, 0.075]} droop={flower} /></group>} />
      {num && <Counter t={t} at={cat ?? [b.c[0], b.c[1] + CY, b.c[2]]} n={n} out={o} s={cs} tone={tone} rattle={rattle} glow={glow} ry={cry} />}
    </>
  );
};
const Key: React.FC<{ p: V3; i?: number; c?: string; d?: number }> = ({ p, i = 3, c = "#ffe6b4", d = 5 }) => <pointLight position={p} color={c} intensity={i} distance={d} decay={1.6} />;

/* a face to make a stone laugh: eyes on stalks rolling against each other, balloon cheeks, a tongue like a flag */
const sMat = { w: new THREE.MeshPhysicalMaterial({ color: "#f6f3ec", roughness: 0.18, clearcoat: 1 }), i: new THREE.MeshStandardMaterial({ color: "#6b4524", roughness: 0.35 }), p: new THREE.MeshStandardMaterial({ color: "#0c0708", roughness: 0.2 }), h: new THREE.MeshBasicMaterial({ color: "#ffffff" }), peel: new THREE.MeshPhysicalMaterial({ color: "#ff7a0c", roughness: 0.42, clearcoat: 0.4 }), blush: new THREE.MeshStandardMaterial({ color: "#ff5a52", roughness: 0.6, transparent: true, opacity: 0.5 }), tongue: new THREE.MeshPhysicalMaterial({ color: "#f0607e", roughness: 0.25, clearcoat: 0.8 }), line: new THREE.MeshStandardMaterial({ color: "#c43d5e", roughness: 0.5 }), dark: new THREE.MeshStandardMaterial({ color: "#3a0c16", roughness: 0.7 }) };
const Silly: React.FC<{ t: number; k: number; buzz: number }> = ({ t, k, buzz }) => {
  if (k <= 0.02) return null;
  const roll = t * 13;
  return (
    <>
      {[-1, 1].map((s) => { const big = s < 0 ? 1.32 : 0.98, a = s < 0 ? roll : -roll * 0.8 + 1.4; return (
        <group key={s} position={[s * 0.165, 0.14 + (s < 0 ? 0.03 : 0), 0.38 + 0.07 * k]} scale={[big * lerp(0.9, 1.06, k), big * lerp(0.9, 1.06, k), 0.6 + 0.6 * k]}>
          <mesh geometry={BALL} material={sMat.w} scale={[0.155, 0.18, 0.14]} castShadow />
          <group position={[0.072 * Math.cos(a) * k, 0.085 * Math.sin(a) * k, 0.118]}><mesh geometry={BALL} material={sMat.i} scale={[0.056, 0.062, 0.026]} /><mesh geometry={BALL} material={sMat.p} position={[0, 0, 0.012]} scale={[0.031, 0.035, 0.022]} /><mesh geometry={BALL} material={sMat.h} position={[0.016, 0.022, 0.026]} scale={0.01} /></group>
        </group>); })}
      {[-1, 1].map((s) => { const r = 0.15 * k * (1 + 0.1 * buzz * Math.sin(t * 170 + s)); return <group key={s} position={[s * 0.26, -0.1, 0.35]}><mesh geometry={BALL} material={sMat.peel} scale={[r, r * 0.95, r * 0.9]} castShadow /><mesh geometry={BALL} material={sMat.blush} position={[s * 0.02, 0.01, r * 0.62]} scale={[r * 0.55, r * 0.42, r * 0.36]} /></group>; })}
      <mesh geometry={BALL} material={sMat.dark} position={[0, -0.13, 0.465]} scale={[0.11 * k, 0.045 * k, 0.02]} />
      {Array.from({ length: 11 }, (_, i) => { const u = i / 10, fl = buzz * 0.075 * u * Math.sin(t * 95 - u * 4.4) + 0.03 * u * Math.sin(t * 8); return <group key={i} position={[fl * 0.5, -0.145 - 0.2 * u * k, 0.47 + (0.13 * Math.sin(u * 2.2) + fl) * k]}><mesh geometry={BALL} material={sMat.tongue} scale={[(0.078 + 0.014 * u) * k * (u > 0.95 ? 0.86 : 1), 0.046 * k, 0.034 * k]} castShadow />{i > 1 && i < 9 && <mesh geometry={BALL} material={sMat.line} position={[0, 0, 0.034 * k]} scale={[0.009 * k, 0.04 * k, 0.005]} />}</group>; })}
    </>
  );
};
const spitM = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.1, transparent: true, opacity: 0.75 });

/* ------------------------------------------------------------------ BREATH to the end, and straight on into the hook. u = 0 is the first and the last frame */
const EP: V3 = [0.2, PY, 0.75];
const SONG = ["LA", "la", "laaa", "LALA", "la", "ooooh", "la", "LAAA", "la", "yeah"];
const FOOT_NAN: V3 = [0.98, 0, -0.12], FOOT_BERRY: V3 = [-0.44, 0, 0.72], FOOT_LEMON: V3 = [-0.82, 0, 0.2];
/** the number during the song: a whirl down, then 13, 12, 11 one by one, so everybody sees it coming */
const songN = (t: number) => { const e = 59.7; if (t < SING) return left(t); if (t < e) return Math.round(14 + 8190 * Math.pow(1 - (t - SING) / (e - SING), 2.2)); return t < 59.88 ? 13 : t < 60.08 ? 12 : t < TEN ? 11 : 10; };
const Tilt: React.FC<{ at: V3; rz?: number; rx?: number; children: React.ReactNode }> = ({ at, rz = 0, rx = 0, children }) => <group position={at} rotation={[rx, 0, rz]}>{children}</group>;
const Song: React.FC<{ t: number; a: number; from: V3; wide?: number; toward?: V3; size?: number }> = ({ t, a, from, wide = 1, toward = [0, 0.1, 1.9], size = 1 }) => {
  const step = 0.15, L = 1.25, out_: React.ReactNode[] = [];
  for (let i = Math.max(0, Math.ceil((a - L) / step)); i * step <= a && i * step < TEN - SING - 0.02; i++) {
    const q = a - i * step, u = q / L, h = (k: number) => hash(i * 3.7 + k), sx = (i % 2 ? 1 : -1) * (0.62 + 0.5 * h(1)) * wide, sy = (h(2) - 0.56) * 1.25, e = 1 - (1 - u) ** 2.6;
    out_.push(<WordBead key={i} t={t} text={SONG[i % SONG.length]} lite seed={i} at={[from[0] + sx * e + 0.09 * Math.sin(q * 9 + i), from[1] + sy * e + 0.1 * Math.sin(q * 7 + i * 2), from[2] + toward[2] * e]} s={size * (0.35 + 0.8 * smooth(q / 0.35)) * (0.8 + 0.5 * h(3))} rot={[0, 0, 0.35 * Math.sin(q * 6 + i * 1.7)]} k={1 - smooth((u - 0.72) / 0.28)} halo={0.55} />);
  }
  return <>{out_}</>;
};
const finale = (t: number): Shot => {
  const u = t < MILL ? t : t - DUR, tt = u + 60, T = TEN - DUR, SG = SING - DUR, a = t - SING, up = u >= 0;
  const n = (x: number) => { const v = x - 60; return v >= 0 ? 10 : songN(v + DUR); };
  const breath = k01(u, BREATH - DUR + 0.02, SG - 0.06), blast = u >= SG ? hit(u - SG, 0.5) : 0, singing = u >= SG && u < T, sing = singing ? 1 : 0;
  /* -------- the singing, seen from three sides */
  const beat = Math.sin(a * 9.2), mouthO = singing ? 0.78 + 0.22 * Math.sin(a * 21) : 0;
  const infl = u < SG ? 0.2 * breath : 0.2 * Math.max(0, 1 - (u - SG) / 0.35) * (1 - 0.3 * Math.sin(40 * (u - SG)));
  const lean = u < SG ? breath : -1.15 * hit(u - SG, 0.75);
  const crowd = (full: boolean) => (
    <>
      <Tilt at={FOOT_NAN} rz={0.2 * lean}><Nan t={tt} at={[0, 0, 0]} ry={-0.42} joy={u < SG ? 0.4 : 1} arms={u < SG ? 0 : 0.35 + 0.3 * Math.sin(a * 9.2)} lean={0.25 * beat * sing} look={[-0.5, 0.2]} nod={0.3 * sing * Math.max(0, beat)} open={0.4 * sing} blink={u > T ? 0 : undefined} worry={k01(u, T, T + 0.2) * 0.5}><FlowerBun t={tt} /></Nan></Tilt>
      <Tilt at={FOOT_BERRY} rz={-0.16 * lean}><Blueberry t={tt} at={[0, 0, 0]} ry={0.35} joy={u < T ? 0.9 : 0.1} look={[0.35, 0.75]} tears={0.15} open={0.35 * sing} blink={u > T ? 0 : undefined} /></Tilt>
      {full && <>
        <Tilt at={FOOT_LEMON} rz={-0.2 * lean}><Lemon t={tt} at={[0, 0, 0]} ry={0.5} ears={k01(u, SG + 0.1, SG + 0.3)} pianoKey={1} look={[0.6, 0]} /></Tilt>
        {([[3, [-1.38, 0, 0.72], 0.8], [1, [1.42, 0, 0.55], -0.8], [7, [-1.62, 0, -0.15], 0.8], [0, [1.72, 0, -0.35], -0.7]] as [number, V3, number][]).map(([i, p, r], j) => <Tilt key={i} at={p} rz={(p[0] < 0 ? -0.2 : 0.2) * lean}><Folk t={tt} i={i} at={[0, 0, 0]} ry={r} ears={k01(u, SG + 0.06 + 0.07 * j, SG + 0.24 + 0.07 * j)} open={u < SG ? 0.1 : 0.35} look={[p[0] < 0 ? 0.8 : -0.8, 0.1]} /></Tilt>)}
      </>}
    </>
  );
  // shaking his head at us: "no words"
  const sh = u > 1.16 && u < 1.95 ? Math.sin((u - 1.16) * 3 * TAU / 0.79 * 0.86) * Math.sin(PI * (u - 1.16) / 0.79) ** 0.7 : 0;
  const flinch = up ? hit(u - 0.4, 0.36) * smooth((u - 0.35) / 0.05) : 0, clap = u - T, gulp = bump(u, T + 0.42, T + 0.74, 0.1, 0.16), hum = bump(u, 2.86, 3.3, 0.06, 0.1);
  const cover = u < T ? 0 : spring01(u - T + 0.045, 5, 0.6), high = singing && u > T - 0.62;
  // where he looks: up at the number, at us, up again
  const ey = u < T ? (u > T - 0.42 ? lerp(0, 1.4, k01(u, T - 0.4, T - 0.3)) : 0) : u < -0.9 ? lerp(1.4, 0.0, k01(u, -1.5, -1.4)) : u < 0.78 ? lerp(0, 1.5, k01(u, -0.22, -0.02)) : lerp(1.5, 0.02, k01(u, 0.78, 0.88));
  const ex = u < T ? 0 : -0.7 * bump(u, -1.36, -1.05, 0.05, 0.06) + 0.65 * bump(u, -0.98, -0.62, 0.05, 0.06) - 0.34 * bump(u, 0.06, 0.2, 0.04, 0.04) + 0.3 * bump(u, 0.2, 0.33, 0.04, 0.04) - 0.8 * sh + 0.85 * bump(u, 2.2, 2.68, 0.06, 0.08);
  const bl = u < T ? (high ? 0.72 * (1 - k01(u, T - 0.42, T - 0.36)) : singing ? 0.62 + 0.3 * Math.sin(a * 4.6) : 0) : Math.max(0.85 * hit(clap - 0.02, 0.22), bump(u, -1.44, -1.28, 0.04, 0.06), bump(u, -0.62, -0.48, 0.04, 0.06), 0.9 * bump(u, 0.37, 0.5, 0.03, 0.06), bump(u, 0.76, 0.9, 0.04, 0.05), bump(u, 1.98, 2.12, 0.04, 0.06));
  const sq = u < SG ? 1 + 0.1 * breath + 0.05 * bump(u, BREATH - DUR, BREATH - DUR + 0.2, 0.05, 0.1) : 1 + (u < T ? 0.045 * Math.abs(beat) - 0.02 + 0.07 * blast * Math.sin(u * 60) : 0.1 * ring(clap, 4.5, 6) - 0.05 * gulp) - 0.09 * flinch + 0.045 * hum + 0.008 * Math.sin(tt * 3.4);
  const kk = 1 + infl, tremb = u > T ? 0.004 * Math.sin(tt * 47) : 0;
  const b = pip(EP[0] + tremb + 0.02 * beat * sing, PY * kk * sq + 0.07 * Math.abs(beat) * sing * (high ? 0.2 : 1), EP[2], { k: kk, ry: 0.27 * sh + 0.16 * Math.sin(a * 4.6) * sing + 0.05 * wobble(tt, 0.7, 3), rz: 0.1 * Math.sin(a * 4.6) * sing + 0.02 * Math.sin(tt * 1.3) + 0.05 * flinch, rx: u < SG ? -0.24 * breath : singing ? -0.14 + 0.2 * blast : 0.03 * flinch });
  const cw = clamp01(cover), pose: Partial<PipPose> = {
    mouth: -1, cover, fear: u < T ? k01(u, T - 0.4, T - 0.3) * 0.45 : 0.42 + 0.58 * Math.max(bump(u, T, T + 0.6, 0.05, 0.3), k01(u, -0.24, 0.0) * (1 - k01(u, 0.8, 0.95))) + 0.3 * hum, lookX: ex, lookY: ey, blink: bl, squash: sq, flutter: singing ? 1 : 0.15,
    handL: u < T ? (singing ? [-0.82 - 0.06 * beat, 0.35 + 0.22 * Math.sin(a * 4.6), 0.3, 1 - cover] : [-0.6 - 0.1 * breath, lerp(-0.4, 0.1, breath), 0.15 - 0.25 * breath, 1]) : [-0.068, -0.118, lerp(0.8, 0.585, cw), cw],
    handR: u < T ? (singing ? [0.82 + 0.06 * beat, 0.35 - 0.22 * Math.sin(a * 4.6), 0.3, 1 - cover] : [0.6 + 0.1 * breath, lerp(-0.4, 0.1, breath), 0.15 - 0.25 * breath, 1]) : [0.066, -0.142, lerp(0.8, 0.6, cw), cw],
  };
  const mouth: V3 = out([0, -0.14, 0.5], b), esc = up ? smooth((u - 2.12) / 0.3) * (1 - smooth((u - 2.62) / 0.1)) : 0; // a word tries to get out between his fingers; he shoves it back
  const rat = up ? bump(u, 0.35, 0.86, 0.03, 0.2) + 0.7 * hum : 0.8 * bump(u, T, T + 0.35, 0.02, 0.25);
  const cs = u < T - 0.62 ? 1 : 0.86, cOff = u < T - 0.62 ? CY + 0.12 * infl * 5 : 0.7;
  const num: V3 = [EP[0] + 0.01 * Math.sin(tt * 1.7), PY + cOff + 0.022 * Math.sin(tt * 2.6) - 0.035 * flinch, EP[2] + (u < T - 0.62 ? 0 : 0.06)];
  const pipEl = <P t={tt} b={b} pose={pose} n={n} cat={num} cs={cs} tone={u < T - 0.62 ? 0 : 1.72 * k01(u, T - 0.6, T - 0.2)} joy={singing && !high && Math.sin(a * 4.6) > -0.55} face={u < T ? <Yell k={u < SG ? 0.3 + 0.35 * breath : 0.55 + 0.42 * mouthO * (0.75 + 0.25 * beat)} w={u < SG ? lerp(1, 0.72, breath) : 1.12} /> : undefined} rattle={rat} glow={1} />;
  const lights = <Key p={[EP[0] - 0.7, 1.5, EP[2] + 1.9]} i={4.2} />;
  const air = <><Wind t={tt} at={mouth} k={u < SG ? breath : 0} /><Petals a={u - (BREATH - DUR)} to={mouth} blow={u - SG} /></>;
  /* a: the whole street leans into the breath, then gets the song in the face */
  if (u < 58.0 - DUR) {
    const kick = u >= SG ? spring01(u - SG, 1.6, 0.6) : 0, z = lerp(3.45, 2.85, breath) + 0.95 * kick;
    return { c: near(kcam([EP[0] - 0.05, 1.05 + 0.12 * kick, EP[2] + z], [EP[0], lerp(1.02, 0.98, kick), EP[2] - 0.2], 52)), shake: add3(handheld(tt, 0.008, 0.2), [0.03 * blast * Math.sin(u * 83), 0.035 * blast * Math.sin(u * 71) + 0.006 * sing * beat, 0]), expo: 1.02,
      body: <Porch t={tt} open={1} frame={false} gate={false}>{lights}{crowd(true)}{pipEl}{air}<Song t={tt} a={a} from={mouth} /></Porch> };
  }
  /* b: the neighbours */
  if (u < 58.86 - DUR) {
    const q = t - 58.0;
    return { c: near(kcam(mix([-0.05, 0.94, 3.15], [-0.2, 0.92, 2.75], glide(t, 58.0, 58.86, 0.5)), mix([-1.04, 0.88, 0.25], [-1.0, 0.9, 0.25], q), 46)), shake: add3(handheld(tt, 0.012, 0.5), [0, 0.008 * beat, 0]), expo: 1.02,
      body: <Porch t={tt} open={1} frame={false} gate={false}><Key p={[-0.5, 1.6, 2.4]} i={3.6} />{crowd(true)}<Song t={tt} a={a} from={[0.35, 0.9, 1.35]} wide={0.5} toward={[-1.6, 0, -0.4]} />{[0, 1, 2, 3].map((i) => { const w = (q * 1.5 + i * 0.27) % 1; return <WordBead key={i} t={tt} seed={i} lite text={SONG[(i * 3 + 2) % 10]} at={[lerp(0.75, -2.1, w), 1.0 + 0.26 * Math.sin(i * 2.3) + 0.1 * Math.sin(w * 7 + i), 1.35 - 0.5 * w + 0.1 * i]} s={1.15} rot={[0, 0, 0.3 * Math.sin(w * 9 + i)]} k={1 - smooth((w - 0.8) / 0.2)} halo={0.5} />; })}</Porch> };
  }
  /* c: and Nan, who has never heard anything so beautiful */
  if (u < T - 0.62) {
    const q = t - 58.86;
    return { c: near(kcam(mix([0.2, 0.76, 1.85], [0.32, 0.76, 1.5], glide(t, 58.86, TEN - 0.62, 0.5)), [0.95, 0.72, -0.12], 44)), shake: add3(handheld(tt, 0.008, 0.3), [0, 0.006 * beat, 0]), expo: 1.04,
      body: <Porch t={tt} open={1} frame={false} gate={false}><Key p={[0.5, 1.5, 1.6]} i={3.4} /><Nan t={tt} at={FOOT_NAN} ry={-0.5} joy={1} arms={0.45 + 0.3 * Math.sin(a * 9.2)} lean={0.45 * Math.sin(a * 4.6)} look={[-0.35, 0.25]} open={0.55 + 0.2 * beat} tears={0.5} blink={bump(q, 0.3, 0.62, 0.08, 0.1) * 0.8}><FlowerBun t={tt} /></Nan>
        {[0, 1, 2, 3].map((i) => { const w = (q * 0.95 + i * 0.26) % 1; return <WordBead key={i} t={tt} seed={i} lite text={SONG[(i * 3 + 1) % 10]} at={[lerp(0.1, 1.9, w), 1.12 + 0.25 * Math.sin(i * 2.1) + 0.08 * Math.sin(w * 8 + i), 0.5 - 0.5 * w]} s={0.8} rot={[0, 0, 0.3 * Math.sin(w * 9 + i)]} k={1 - smooth((w - 0.8) / 0.2)} halo={0.5} />; })}</Porch> };
  }
  /* d: the last long note, thirteen, twelve, eleven... and round to the first frame, and on */
  const eye = spring01(u - 1.08, 3.4, 0.62) * (1 - spring01(u - 2.0, 2.6, 0.5)), wide = spring01(u - 2.0, 2.6, 0.5), inn = u > 2.45 ? smooth((u - 2.45) / 1.2) * 0.42 : 0, dz = u < 0 ? lerp(3.02, 2.62, smooth((u - T + 0.62) / 2.57) * 0.72 + 0.28 * win(u, T - 0.62, 0)) : 2.62 - 0.045 * u;
  const cz = dz - 0.72 * inn - 0.98 * eye + 0.2 * wide;
  return { c: near(kcam([EP[0] - 0.02 + 0.03 * Math.sin(u * 0.9) + 0.03 * eye, 1.0 - 0.02 * inn - 0.12 * eye, EP[2] + cz], [EP[0] + 0.03 * eye, 0.985 - 0.06 * inn - 0.06 * eye, EP[2]], 44)), shake: add3(handheld(tt, 0.005, 0.1), [0, 0.02 * ring(clap, 7, 7) + 0.006 * ring(u - 0.38, 9, 8), 0]), expo: 1.04,
    body: <Porch t={tt} open={1} frame={false} gate={false}>{lights}{crowd(false)}{pipEl}{singing && <Song t={tt} a={a} from={mouth} wide={0.78} toward={[0, 0, 0.75]} size={0.62} />}<Sparks a={u - 0.38} at={add3(num, [0, 0, 0.1])} n={16} seed={3} />{esc > 0.02 && <WordBead t={tt} text="hi" at={out([0.1 + 0.32 * esc, -0.12 + 0.2 * esc, 0.58 + 0.12 * esc], b)} s={1.15 * Math.min(1, esc * 1.6)} rot={[0, 0.2, -0.35 + 0.5 * esc + 0.12 * Math.sin(u * 40) * esc]} />}</Porch> };
};
/** her flower, worn in the bun from the moment the town turns up */
const FlowerBun: React.FC<{ t: number }> = ({ t }) => <Flower t={t} at={[-0.13, 0.62, 0.06]} rot={[0.35, 0, 0.45]} s={0.8} droop={0.2} />;

/* ------------------------------------------------------------------ the rain */
const BR: V3 = [0.33, 0.42, -0.84], BP: V3 = [-0.3, 0.8, -0.74]; // the berry's seat; Pip's middle when he sits
const HOME: React.ReactNode = <Nan t={3} at={[0, 0, 0]} />;
type Walk = { i: number; d: 1 | -1; z: number; at: number; v: number; n: number };
const WALK: Walk[] = [
  { i: 3, d: 1, z: 0.2, at: 26.72, v: 1.7, n: 48210 }, { i: 1, d: -1, z: -0.15, at: 26.95, v: 1.7, n: 312886 }, { i: 0, d: 1, z: 0.35, at: 27.38, v: 1.75, n: 5902 }, { i: 6, d: -1, z: 0.05, at: 27.55, v: 1.8, n: 77340 },
  { i: 2, d: 1, z: 1.75, at: 27.92, v: 2.1, n: 121007 }, { i: 7, d: -1, z: 0.5, at: 28.05, v: 2.0, n: 9430 }, { i: 5, d: -1, z: -0.2, at: 28.24, v: 1.9, n: 640118 }, { i: 4, d: 1, z: 0.2, at: 28.42, v: 2.0, n: 861504 },
];
/** four resting places in its lap */
const landAt = (i: number): V3 => { const p = lap(BR, 0.0); return [p[0] + [-0.045, 0.05, -0.02, 0.02][i], p[1] + [0.02, 0.022, 0.062, 0.09][i], p[2] + [0.03, 0.035, 0.01, 0.02][i]]; };
const slotAt = (i: number, b: Bod): V3 => [b.c[0] + [-0.66, -0.36, 0.08, 0.52][i] * 0.62, b.c[1] + 0.665, b.c[2] + 0.14];
/** the spoken words: out of the slot, down, into its lap, and held */
const DROP = 0.62;
/** pops out of the slot, sails over to the berry and settles like a leaf */
const dropAt = (a: number, from: V3, to: V3): V3 => { const u = clamp01(a / DROP), e = 1 - (1 - u ** 2.3) ** 1.7, x = 1 - (1 - u) ** 2.4; return [lerp(from[0], to[0], x), lerp(from[1], to[1], e) + 0.07 * Math.sin(PI * Math.min(1, u * 2.6)) * (1 - e) + (a > DROP ? 0.022 * Math.abs(Math.sin((a - DROP) * 11)) * Math.exp(-(a - DROP) * 6) : 0), lerp(from[2], to[2], e) + 0.34 * Math.sin(PI * u ** 0.8)]; };
const Fallen: React.FC<{ t: number; b: Bod; only?: number }> = ({ t, b, only }) => { const gone = k01(t, SAY[1] + 0.72, SAY[1] + 0.95); return <>{SAY.map((s, i) => {
  const a = t - s; if (a < 0 || (only !== undefined && only !== i) || (i < 2 && gone >= 1)) return null; const from = slotAt(i, b), to = landAt(i), u = clamp01(a / DROP), sz = a < 0.12 ? lerp(0.55, 1.2, spring01(a, 4, 0.5)) : lerp(1.2, 0.5, smooth((u - 0.4) / 0.6));
  return <WordBead key={i} t={t} text={WORDS4[i]} seed={i} at={dropAt(a, from, to)} rot={[-0.35 * smooth((u - 0.7) / 0.3), 0.3 * Math.sin(u * PI), (0.22 * Math.sin(u * PI * 2) + 0.08 * (i % 2 ? 1 : -1)) * 1]} s={sz * (1 - 0.7 * (i < 2 ? gone : 0))} hit={a < 0.4 ? a : a > DROP ? a - DROP : undefined} halo={0.8} />;
})}</>; };
const landed = (t: number) => SAY.filter((s) => t > s + DROP).length;
const slotsFill = (t: number) => SAY.map((s) => 1 - clamp01((t - s) / 0.12));
/** the berry on the bench, all the way through */
const BenchBerry: React.FC<{ t: number; num?: boolean; o?: Partial<React.ComponentProps<typeof Blueberry>> }> = ({ t, num = true, o }) => {
  const L0 = SAY[0] + 0.72, calm = k01(t, L0, L0 + 0.7), up = k01(t, PEEK - 0.02, PEEK + 0.32), grab = k01(t, SAY[1] + 0.6, SAY[1] + 0.92), pk = k01(t, SAY[0] + 0.7, SAY[0] + 0.95);
  const deep = k01(t, PAT + 0.42, PAT + 0.66), jolt = 0.05 * hit(t - PAT, 0.18) + 0.05 * hit(t - PAT - 0.2, 0.18);
  return (
    <>
      <Blueberry t={t} at={[BR[0] + 0.03 * deep - 0.08 * k01(t, LEAN, LEAN + 0.5), BR[1], BR[2] + 0.03 * k01(t, LEAN, LEAN + 0.5)]} ry={0.1 + 0.22 * deep * (1 - calm) - 0.35 * up} sit={1} hide={lerp(lerp(0.86, 1, deep), 0.3, grab) * (1 - up)} peek={0.4 * pk * (1 - up)} sob={(0.85 + 0.15 * deep) * (1 - calm)} tears={lerp(1, 0.7, up)} hands={0.25 * grab} tuck={0.25 * deep * (1 - calm)} lean={-1.05 * clamp01(spring01(t - LEAN, 1.1, 0.75)) + 0.25 * deep * (1 - calm)} look={[lerp(0, -0.55, up), lerp(-0.5, 0.6, up)]} open={0.3 * bump(t, PEEK + 0.1, LEAN + 0.1, 0.2, 0.3)} s={1 - jolt} blink={t > PEEK - 0.1 ? Math.max(bump(t, PEEK + 0.3, PEEK + 0.44, 0.05, 0.06), 0.86 * k01(t, LEAN + 0.55, LEAN + 1.0)) : undefined} {...o} />
      {num && <Counter t={t} at={[BR[0] + 0.02, BR[1] + 0.56, BR[2]]} n={BERRY_N} lite s={0.27} maxW={1.7} glow={0.6} seed={4} />}
    </>
  );
};
const rainShot = (t: number): Shot => {
  const dusk = 0.86;
  /* 1. a puddle full of upside-down people; then up, between the boots, to the smallest one */
  if (t < PAT) {
    const dn = smooth(win(t, RAIN + 0.75, RAIN + 1.95)), cl = smooth(win(t, 28.1, PAT + 0.3)), a = t - STOP;
    const g0 = win(t, RAIN, RAIN + 1.4), pos = mix(mix([0.0, 0.36, 4.5 - 0.25 * g0], [0.14, 0.22, 3.1], dn), [0.2, 0.2, 2.52], cl), look = mix(mix([0.03, -0.3, 2.45 - 0.25 * g0], [0.22, 0.44, -0.9], dn), [0.24, 0.5, -0.9], cl);
    // two red shoes: in from the left, stop, and turn
    const v = 1.75, x1 = 0.2, x = a < 0 ? x1 + v * a : x1 + 0.05 * ring(a, 3.5, 7), turnK = spring01(a - 0.1, 2.7, 0.7), wk = a < 0 ? 1 : 1 - k01(a, 0, 0.12), b = pip(x, PY + 0.02 * Math.abs(Math.sin(a * 8)) * wk - 0.03 * hit(a, 0.2), 1.02, { ry: lerp(PI / 2, PI - 0.05, turnK), rz: -0.06 * wk });
    return { c: near(kcam(pos, look, lerp(lerp(50, 45, dn), 42, cl))), shake: add3(handheld(t, 0.006, 0.3), [0, 0.007 * WALK.reduce((s, w) => s + Math.abs(ring(t - w.at, 9, 9)), 0), 0]), expo: 1.06,
      body: (
        <Street t={t} wet={1} dusk={dusk} bench rain={1} nan={HOME}>
          <Key p={[0.3, 1.0, 0.5]} i={1.4 * (1 - 0.6 * cl)} d={3} /><pointLight position={[0.5, 0.9, 2.9]} color="#ffe6b4" intensity={1.7 * cl} distance={4} decay={1.4} />
          <BenchBerry t={t} />
          {WALK.map((w) => { const q = t - w.at, X = w.d * w.v * q; if (Math.abs(X) > 2.1) return null; return <group key={w.i}><Folk t={t} i={w.i} at={[X, 0, w.z]} ry={w.d * PI / 2} walk={w.v * (t - RAIN) + w.i} look={[0, 0]} open={0.3 + 0.3 * Math.sin(t * 17 + w.i)} /><Counter t={t} at={[X - w.d * 0.05, FOLK_H[w.i] + 0.02, w.z]} n={w.n - Math.floor(t * 3 + w.i)} hit={((t * 3 + w.i) % 1) / 3} lite s={0.95} maxW={1.15} glow={1.7} /></group>; })}
          {WALK.flatMap((w) => [-1, 0, 1].map((j) => { const ti = w.at + j * 0.27 + 0.05; return <Splash key={w.i * 10 + j} a={t - ti} at={[w.d * (w.v * (ti - w.at) + 0.12), 0.01, w.z + (j % 2 ? 0.12 : -0.1)]} seed={w.i * 7 + j} s={0.85} />; }))}
          {t > 27.9 && <P t={t} b={b} flower={0.3} pose={{ run: 0.85 * wk, stride: 5.2 * v * a + 1.2, handL: [-0.62, -0.2, 0.4, 0.9], lookY: -0.4 }} />}
          <Splash a={a + 0.3} at={[x1 - 0.42, 0.01, 1.05]} seed={3} s={0.9} /><Splash a={a} at={[x1 + 0.1, 0.01, 1.1]} seed={5} n={22} s={1.15} />
        </Street>
      ) };
  }
  const sit = (o: Partial<Bod> = {}, d: V3 = [0, 0, 0]) => pip(BP[0] + d[0], BP[1] + 0.006 * Math.sin(t * 2.4) + d[1], BP[2] + d[2], o);
  const legs = { tuck: 0.92, pedal: 0.0 };
  /* 2. a pat. It goes deeper */
  if (t < FACE) {
    const a = t - PAT, pat = Math.abs(Math.sin(clamp01(a / 0.4) * TAU / 1.0 + PI / 2)) * (a < 0.4 ? 1 : 1), h = a < 0.4 ? 0.13 * (1 - Math.abs(Math.cos((a / 0.2) * PI))) : 0.02 + 0.2 * k01(a, 0.46, 0.7), oops = k01(a, 0.5, 0.72), b = sit({ ry: lerp(0.55, 0.42, oops), rz: lerp(-0.13, 0.05, oops), rx: 0.05 });
    void pat;
    return { c: near(kcam(mix([0.02, 0.78, 2.35], [0.06, 0.74, 2.05], glide(t, PAT, FACE, 0.5)), [-0.08, 0.92, -0.8], 45)), shake: handheld(t, 0.006, 0.1), expo: 1.08,
      body: <Street t={t} wet={1} dusk={dusk} bench nan={HOME}><Key p={[-0.1, 1.3, 1.2]} i={3.2} d={4} /><BenchBerry t={t} />
        <P t={t} b={b} flower={0.25} pose={{ ...legs, lookX: 0.8, lookY: lerp(-0.55, -0.4, oops), fear: lerp(0.1, 0.62, oops), mouth: lerp(0.14, 0.0, oops), blink: bump(a, 0.78, 0.94, 0.05, 0.06), handR: H(b, [BR[0] - 0.02 - 0.1 * oops, 0.83 + h, BR[2] + 0.1]), handL: [-0.52, -0.36, 0.42, 1] }} /></Street> };
  }
  /* 3. the best face he has */
  if (t < THINK) {
    const a = t - FACE, on = spring01(a + 0.1, 3.2, 0.5) * (1 - k01(a, 0.98, 1.12)), buzz = bump(a, -0.1, 0.47, 0.02, 0.05) + 0.6 * bump(a, 0.62, 0.9, 0.05, 0.06), sad = k01(a, 1.0, 1.2), wig = Math.sin(a * 34), b = sit({ ry: lerp(0.62, 0.55, sad), rz: lerp(-0.2, -0.04, sad) + 0.03 * Math.sin(a * 16) * on, rx: 0.06 }, [0.03, -0.02 - 0.03 * sad, 0.1]);
    return { c: near(kcam(mix([0.86, 0.74, 1.75], [0.74, 0.76, 1.5], glide(t, FACE, THINK, 0.6)), [-0.13, 0.78, -0.72], 48)), shake: add3(handheld(t, 0.006, 0.1), [0.004 * buzz * Math.sin(t * 90), 0, 0]), expo: 1.08,
      body: <Street t={t} wet={1} dusk={dusk} bench nan={HOME}><Key p={[0.6, 1.2, 1.1]} i={3.2} d={4} /><BenchBerry t={t} num={false} o={{ sob: 0.5 + 0.5 * k01(a, 0.9, 1.0) }} />
        <P t={t} b={b} rattle={0.5 * buzz} pose={{ ...legs, lookX: 0.7, lookY: -0.45, blink: bump(a, 1.02, 1.2, 0.04, 0.06), fear: 0.65 * sad, mouth: on > 0.2 ? -1 : 0, flutter: on, handR: [lerp(0.52, 0.45, sad) + 0.03 * wig * on, lerp(-0.2, 0.36, on) + 0.03 * wig * on, lerp(0.35, 0.2, on), 1], handL: [lerp(-0.52, -0.45, sad) - 0.03 * wig * on, lerp(-0.3, 0.36, on) - 0.03 * wig * on, lerp(0.35, 0.2, on), 1] }} mood={1} face={<Silly t={t} k={clamp01(on * 1.0)} buzz={buzz} />} />
        <Flower t={t} at={[-0.66, 0.47, -0.66]} rot={[-1.2, 0.3, 1.2]} droop={0.3} />
        {buzz > 0.05 && <Inst g={DROP_G} m={spitM} n={12} set={(i, o) => { const f = (t * 3.1 + hash(i)) % 1, p = out([0, -0.2, 0.62], b), d = turnY([(hash(i * 3) - 0.5) * 0.6, 0.15 - 0.5 * f, 0.75], 0.62); o.position.set(p[0] + d[0] * f * 0.7, p[1] + d[1] * f * 0.7, p[2] + d[2] * f * 0.7); o.scale.setScalar(0.009 * (1 - f)); }} />}</Street> };
  }
  const slots = (b: Bod, o = 1) => <Slots t={t} at={[b.c[0], b.c[1] + 0.665, b.c[2] + 0.12]} words={SAVED} fill={slotsFill(t).map((x) => x * o)} s={0.62} maxW={1.55} tone={0.1} />;
  /* 4. four words. A window up on the hill */
  if (t < SAY[0] - 0.05) {
    const a = t - THINK, w = k01(a, 0.52, 0.78), e4 = 1 - k01(a, 0.5, 0.6), back = 0, b = sit({ ry: lerp(0.12, 2.3, w), rz: -0.04 + 0.04 * w, rx: -0.14 * w }), nd = k01(a, 0.55, 0.95);
    return { c: near(kcam(mix([0.02, 0.66, 2.05], [0.1, 0.5, 1.72], glide(t, THINK, SAY[0], 0.5)), mix([-0.17, 1.12, -0.8], [0.1, 1.33, -0.8], nd), lerp(52, 39, nd))), shake: handheld(t, 0.005, 0.05), expo: 1.08,
      body: <Street t={t} wet={1} dusk={dusk} bench nan={<Nan t={t} at={[0, 0, 0]} wave={0} />}><Key p={[0.3, 1.4, 1.1]} i={3} d={4} /><BenchBerry t={t} num={false} />
        <P t={t} b={b} flower={0.3} rattle={0.9 * bump(a, 0.08, 0.5, 0.05, 0.12)} pose={{ ...legs, lookX: lerp(lerp(0, 0.7, k01(a, 0.42, 0.52)), 0.7, back), lookY: lerp(lerp(0.75, 0.95, e4), -0.5, back), fear: lerp(0.45, 0.25, w), mouth: 0, blink: Math.max(bump(a, 0.4, 0.54, 0.04, 0.05), bump(a, 1.04, 1.2, 0.05, 0.06)), handL: [-0.4, -0.28, 0.5, 1], handR: [0.4, -0.36, 0.44, 1] }} />{slots(b)}
        <Puffs glow max={2} list={[{ p: [1.5, 6.35, -12.4], s: 1.5 + 0.35 * w, o: 0.35 + 0.35 * w, c: "#ffb060" }]} /></Street> };
  }
  /* 5. you. are. not. alone. */
  const say = (i: number) => { const a = t - SAY[i]; return a < -0.05 ? 0 : [bump(a, 0, 0.55, 0.06, 0.22) * 0.75, bump(a, 0, 0.42, 0.06, 0.2) * 0.8, bump(a, 0, 0.42, 0.06, 0.12) * 0.62, bump(a, 0, 0.18, 0.05, 0.08) * 0.8 + bump(a, 0.16, 0.56, 0.08, 0.2) * 0.45][i]; };
  const mouth = Math.max(...[0, 1, 2, 3].map(say)), lit = landed(t), glowAt: Puff[] = lit ? [{ p: add3(lap(BR), [0, 0.03, 0.05]), s: 0.2 + 0.04 * lit, o: 0.25 + 0.08 * lit, c: "#ffb347" }] : [];
  const nodB = SAY.reduce((s, x) => s + hit(t - x, 0.35), 0);
  if (t < GONE + 0.6) {
    const i = t < SAY[1] - 0.05 ? 0 : t < SAY[2] - 0.05 ? 1 : t < SAY[3] - 0.06 ? 2 : 3, t0 = SAY[i] - 0.05, t1 = i < 3 ? SAY[i + 1] - 0.05 : GONE + 0.6, g = glide(t, t0, t1, 0.4), a = t - SAY[i];
    const follow = smooth(a / 0.16) * (1 - k01(a, 0.75, 0.95));
    const b = sit({ ry: [0.55, 0.62, 0.5, 0.42][i], rz: -0.1 - 0.02 * nodB, rx: 0.05 + 0.05 * nodB });
    const eyes = i === 0 ? { lookX: 0.75, lookY: -0.4 } : i === 1 ? { lookX: 0.75, lookY: -0.45 } : i === 2 ? { lookX: lerp(0.3, 0.7, k01(a, -0.05, 0.05)) , lookY: lerp(lerp(-0.42, 0.6, k01(a, 0.5, 0.58)), -0.4, k01(a, 0.86, 0.94)) } : { lookX: lerp(0.7, 0.1, k01(a, 0.72, 0.82)), lookY: lerp(-0.42, 0.9, k01(a, 0.72, 0.82)) };
    const tiltUp = i === 3 ? k01(t, 37.3, GONE + 0.02) : 0;
    const C: [V3, V3, V3, V3, number][] = [
      [[0.08, 0.86, 2.6], [0.06, 0.86, 2.35], [0.0, 1.06, -0.8], [0.0, 1.05, -0.8], 47],
      [[0.36, 0.86, 2.2], [0.3, 0.84, 2.0], [-0.04, 1.04, -0.78], [-0.02, 1.02, -0.78], 46],
      [[0.22, 0.96, 1.72], [0.17, 0.96, 1.55], [-0.2, 0.99, -0.74], [-0.2, 0.98, -0.74], 45],
      [[0.14, 0.86, 0.78], [0.12, 0.88, 0.66], [-0.21, 0.78, -0.6], [-0.21, 0.78, -0.6], 45],
    ];
    const [p0, p1, l0, l1, f] = C[i];
    return { c: near(kcam(add3(mix(p0, p1, g), [0, 0.1 * tiltUp, 0.35 * tiltUp]), add3(mix(l0, l1, g), [0, -0.05 * follow * (i < 2 ? 1 : 0) + 0.88 * tiltUp, 0]), f)), shake: handheld(t, 0.004, 0.02), expo: 1.08, bloom: 0.55,
      body: <Street t={t} wet={1} dusk={dusk} bench rain={lerp(1, 0.6, k01(t, SAY[2], GONE))} nan={i < 2 ? undefined : HOME}><Key p={[0.35, 1.25, 0.95]} i={2.8} d={4} /><BenchBerry t={t} num={false} /><Puffs glow max={2} list={glowAt} />
        <P t={t} b={b} flower={0.3} n={left} out={clamp01((t - GONE) / 1.05)} pose={{ ...legs, ...eyes, mouth: Math.max(0.0, mouth), fear: lerp(0.32, 0.12, k01(t, SAY[0], SAY[1])), blink: i === 3 ? bump(a, 0.6, 0.78, 0.05, 0.06) : bump(a, 0.62, 0.78, 0.05, 0.06), handR: H(b, [BR[0] - 0.16, 0.62, BR[2] - 0.05], 0.8), handL: [-0.45, -0.34, 0.46, 1] }} />
        {t < SAY[3] + 0.5 && slots(b)}<Fallen t={t} b={b} only={i > 1 ? i : undefined} /></Street> };
  }
  /* 6. it looks up */
  // its hands are shut over them: only a little light gets out
  if (t < LEAN - 0.02) {
    const a = t - PEEK, b = sit({ ry: 0.75, rz: -0.12, rx: 0.12 }, [-0.2, 0, 0.0]);
    return { c: near(kcam(mix([0.36, 0.84, 0.5], [0.33, 0.78, 0.26], glide(t, PEEK, LEAN, 0.5)), [0.28, 0.58, -0.8], 36)), shake: handheld(t, 0.004, 0.02), expo: 1.1, bloom: 0.55,
      body: <Street t={t} wet={1} dusk={dusk} bench rain={0.5}><Key p={[0.15, 1.2, 0.5]} i={2.4} d={3} /><BenchBerry t={t} num={false} /><Puffs glow max={2} list={[{ p: add3(cup(BR, 0, 1, 1), [0, 0.03, 0.03]), s: 0.15 + 0.01 * Math.sin(t * 4), o: 0.42, c: "#ffb347" }]} />
        <P t={t} b={b} flower={0.3} n={0} out={1} pose={{ ...legs, lookX: 0.7, lookY: -0.7, mouth: 0, blink: bump(a, 0.6, 0.75, 0.05, 0.06), handR: H(b, [BR[0] - 0.2, 0.52, BR[2] - 0.02]), handL: [-0.45, -0.34, 0.46, 1] }} /></Street> };
  }
  /* 7. and leans on him. Nothing else happens. The rain gets tired */
  const a = t - LEAN, br = 0.014 * Math.sin(a * 2.6), arm = spring01(a - 0.45, 1.1, 0.8), b = sit({ ry: lerp(0.55, 0.3, arm), rz: lerp(-0.1, -0.13, arm) - 0.02 * hit(a - 0.18, 0.3), rx: 0.03 }), sun = k01(a, 0.35, 2.1);
  return { c: near(kcam(mix([0.02, 0.8, 1.75], [0.1, 0.98, 2.95], glide(t, LEAN, DOOR, 0.15)), mix([0.0, 0.8, -0.8], [0.04, 1.08, -0.8], glide(t, LEAN, DOOR, 0.15)), 45)), shake: handheld(t, 0.004, 0.0), expo: 1.08 + 0.05 * sun, bloom: 0.6,
    body: <Street t={t} wet={1} dusk={lerp(dusk, 0.78, sun)} bench rain={lerp(0.42, 0.05, k01(a, 0.1, 1.9))} nan={HOME}><Key p={[-0.5, 1.7, 0.9]} i={2.6 + 1.6 * sun} c="#ffdf9e" d={4.5} /><BenchBerry t={t} /><Puffs glow max={2} list={[{ p: add3(cup(BR, 0, 1, 1), [0, 0.03, 0.03]), s: 0.13, o: 0.4, c: "#ffb347" }]} /><Shafts t={t} k={sun} />
      <P t={t} b={b} flower={0.2} n={0} out={1} mood={-1} joy={a > 1.6} pose={{ ...legs, lookX: lerp(0.7, 0.15, k01(a, 1.0, 1.15)), lookY: lerp(-0.6, 0.35, k01(a, 1.0, 1.15)), mouth: 0, squash: 1 + br, blink: Math.max(bump(a, 0.86, 1.04, 0.06, 0.08), k01(a, 1.35, 1.6)), handR: H(b, [BR[0] + 0.12, 0.6 + br, BR[2] + 0.13], arm), handL: [-0.45, -0.34, 0.46, 1] }} />
</Street> };
};
const turnY = (p: V3, a: number): V3 => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];

/* ------------------------------------------------------------------ Nan's door */
const NA: V3 = [0.42, 0, -0.3];
/** the three of them round the open hands */
const doorShot = (t: number): Shot => {
  /* 1. the door */
  if (t < MUTE - 0.05) {
    const a = t - DOOR, op = spring01(a - 0.05, 1.5, 0.62), arms = spring01(a - 0.42, 2.0, 0.55), b = pip(-0.5, PY + 0.03 * hit(a - 0.4, 0.3), 0.72, { ry: 2.72, rz: 0.02 }), step = k01(a, 0.15, 0.5);
    return { c: near(kcam(mix([-0.5, 0.9, 3.75], [-0.26, 0.95, 3.2], glide(t, DOOR, MUTE, 0.5)), mix([0.0, 0.98, -0.3], [0.05, 0.9, -0.3], a / 1.5), 47)), shake: handheld(t, 0.006, 0.05), expo: lerp(0.98, 1.05, clamp01(op)),
      body: <Porch t={t} open={clamp01(op)} rain={0.12} gate={false}><Key p={[-0.6, 1.5, 2.4]} i={1.8} /><Nan t={t} at={[NA[0], 0, lerp(-1.0, NA[2], step)]} ry={-0.32} arms={clamp01(arms)} joy={k01(a, 0.25, 0.5)} open={0.6 * bump(a, 0.5, 1.4, 0.1, 0.3)} look={[-0.2, 0.15]} lean={0.08 * Math.sin(a * 5)} />
        <Counter t={t} at={[NA[0], 1.52, lerp(-1.0, NA[2], step)]} n={NAN_N} lite s={0.55} glow={0.75} seed={2} />
        <Blueberry t={t} at={[0.02, 0, 1.02]} ry={2.75} hands={0.25} />
        <P t={t} b={b} flower={0.15} n={0} out={1} pose={{ handL: [-0.2, -0.16, -0.6, 1], handR: [0.62, -0.42, 0.05, 1] }} frot={[0.5, 0, 0.25]} /></Porch> };
  }
  const rev = (z: number, x: number, k: number): Cam => near(kcam(mix([0.2, 1.0, -1.95], [0.14, 0.95, -1.62], k), [x, lerp(0.92, 0.86, k), z], 45));
  const PR: V3 = [-0.12, PY, 0.45], ryR = face2(PR, [0.16, 0, -1.6]) + 0.0;
  /* 2. nothing comes out */
  if (t < FLOWER + 0.5) {
    const a = t - MUTE, try1 = bump(a, 0.06, 0.42, 0.08, 0.1), try2 = bump(a, 0.56, 1.06, 0.07, 0.12), panic = k01(a, 0.42, 0.6) * (1 - k01(a, 1.16, 1.34)), fl = spring01(t - FLOWER + 0.02, 2.4, 0.55), sm = k01(a, 1.24, 1.42);
    const b = pip(PR[0], PR[1] + 0.02 * try1 + 0.03 * try2, PR[2], { ry: ryR, rx: -0.05 * try1 - 0.09 * try2 + 0.06 * sm, rz: 0.05 * sm });
    return { c: rev(PR[2], PR[0], glide(t, MUTE, FLOWER + 0.5, 0.4)), shake: handheld(t, 0.005, 0.1 * panic), expo: 1.12,
      body: <Porch t={t} view="back" frame={false} rain={0.1}><Key p={[0.5, 1.35, -1.2]} i={3.0} c="#ffd9a0" />
        <P t={t} b={b} flower={0.2} frot={[0, 0, 0.1]} n={0} out={1} cry={PI} cs={0.9} cat={[PR[0], PR[1] + 0.71, PR[2]]} pose={{ mouth: 0.6 * try1 + 0.95 * try2, fear: 0.15 + 0.85 * panic, lookX: lerp(0, 0, sm) + 0.7 * bump(a, 0.44, 0.56, 0.03, 0.04) - 0.6 * bump(a, 1.0, 1.16, 0.04, 0.05), lookY: lerp(0, -0.75, bump(a, 1.16, 1.36, 0.05, 0.08)) + 0.1 * sm, blink: Math.max(bump(a, 0.4, 0.5, 0.03, 0.04), bump(a, 1.12, 1.26, 0.04, 0.06)), squash: 1 + 0.03 * try1 + 0.05 * try2 - 0.05 * bump(a, 0.44, 0.58, 0.04, 0.05), tilt: 0,
          handL: [lerp(-0.6, -0.2, fl), lerp(-0.44, -0.3, fl), lerp(0.1, 0.62, fl), 1], handR: [lerp(0.62, 0.3, Math.max(try2, 0)), lerp(-0.42, -0.2, try2), lerp(0.05, 0.5, try2), 1] }} tears={0.5 * k01(a, 0.9, 1.4)} mood={sm > 0.5 ? -1 : 0} /></Porch> };
  }
  /* 3. her face */
  if (t < TUG) {
    const a = t - FLOWER - 0.5, w = k01(a, 0.1, 0.32), n0: V3 = [0.42, 0, -0.25], hd = nanHand(n0, -0.45, -1);
    return { c: near(kcam(mix([-0.22, 0.84, 1.3], [-0.16, 0.82, 1.08], glide(t, FLOWER + 0.5, TUG, 0.5)), [0.36, 0.72, -0.25], 42)), shake: handheld(t, 0.004, 0.02), expo: 1.05,
      body: <Porch t={t} open={1} rain={0.1} gate={false}><Key p={[-0.2, 1.3, 1.0]} i={2.4} d={3.5} /><Nan t={t} at={n0} ry={-0.45} joy={0.8 * (1 - w)} worry={0.75 * w} look={[lerp(-0.25, -0.3, w), lerp(0, 0.75, w)]} open={0.18 * w} tears={0.9 * w} blink={bump(a, 0.02, 0.14, 0.04, 0.05)} nod={-0.15 * w} /><Flower t={t} at={add3(hd, [0.0, 0.0, 0.05])} rot={[0.25, 0, 0.75]} s={0.72} droop={0.25} /></Porch> };
  }
  const PF: V3 = [-0.44, 0.74, 0.38], BF: V3 = [0.02, 0, 1.0], NF: V3 = [0.5, 0, 0.2];
  /* 4. a very small hand */
  if (t < HANDS - 0.04) {
    const a = t - TUG, tug = hit(a, 0.18) + hit(a - 0.2, 0.18) + 0.5 * hit(a - 0.38, 0.16), dn = k01(a, 0.26, 0.5), b = pip(-0.3, PY - 0.03 * tug, 0.5, { ry: lerp(1.7, 0.75, dn), rz: -0.05 * tug - 0.14 * dn, rx: 0.12 * dn }), grip: V3 = add3([0.12, 0.5, 0.92], [0.02 * tug, -0.045 * tug, 0.03 * tug]);
    return { c: near(kcam(mix([0.78, 0.42, 2.45], [0.68, 0.42, 2.25], glide(t, TUG, HANDS, 0.4)), mix([0.08, 0.42, 0.7], [0.06, 0.52, 0.7], dn), 45)), shake: handheld(t, 0.005, 0.05), expo: 1.06,
      body: <Porch t={t} open={1} rain={0.08} gate={false}><Key p={[0.6, 1.2, 2.2]} i={2.6} d={4} /><Blueberry t={t} at={[0.3, 0, 1.06]} ry={-0.75} hands={0} reach={1} reachTo={add3(grip, [0.05, -0.06, 0.02])} look={[-0.35, 0.75]} tears={0.3} joy={0.15} open={0.3 * bump(a, 0.36, 0.7, 0.08, 0.1)} lean={0.12 * tug} blink={bump(a, 0.55, 0.68, 0.04, 0.05)} />
        <P t={t} b={b} n={0} out={1} pose={{ handR: H(b, grip), handL: [-0.6, -0.42, 0.1, 1], lookX: lerp(0.2, 0.55, dn), lookY: lerp(0, -0.8, k01(a, 0.2, 0.3)), fear: 0.5 * (1 - dn), mouth: 0.3 * k01(a, 0.42, 0.6), blink: bump(a, 0.14, 0.26, 0.04, 0.05) }} /></Porch> };
  }
  /* 5. it kept them. One move: the hands, the faces, the number */
  if (t < LOVE[0] - 0.17) {
    const a = t - HANDS, op = spring01(a - 0.02, 1.7, 0.7), back = smooth(win(t, HANDS + 0.62, HANDS + 1.62)), lift = smooth(win(t, GIVE[0] - 0.42, GIVE[1] + 0.05)), got = GIVE.filter((g) => t >= g).length, wow = k01(a, 0.75, 1.0), up = k01(t, GIVE[0] - 0.36, GIVE[0] - 0.1);
    const b = pip(PF[0], PF[1] + 0.05 * up + 0.05 * GIVE.reduce((s, g) => s + hit(t - g, 0.16), 0), PF[2], { ry: lerp(0.45, 0.2, up), rx: lerp(0.24, -0.12, up), rz: lerp(-0.1, 0, up) }), num: V3 = [PF[0] + 0.04, 1.72, PF[2] + 0.06], ber = { at: BF, ry: -0.12, s: 1 };
    const cu = cup(BF, ber.ry);
    const pos = mix(mix([0.03, 0.5, 2.05], [0.05, 0.6, 3.45], back), [0.07, 0.9, 3.75], lift), look = mix(mix([cu[0], cu[1] + 0.05, cu[2]], [0.02, 0.36, 0.6], back), [0.0, 0.8, 0.5], lift);
    return { c: near(kcam(pos, look, lerp(34, 45, back))), shake: handheld(t, 0.004, 0.02), expo: 1.05, bloom: 0.6,
      body: <Porch t={t} open={1} rain={0.05} gate={false}><Key p={[-1.0, 1.25, 2.3]} i={2.6} d={3.6} />
        <pointLight position={[cu[0], cu[1] + 0.2, cu[2] + 0.28]} color="#ffb84a" intensity={0.22 * clamp01(op) * (1 - 0.8 * k01(t, GIVE[0] - 0.3, GIVE[3]))} distance={2.6} decay={1.3} />
        <Blueberry t={t} {...ber} hands={lerp(0.25, 1, clamp01(op))} look={[lerp(0, -0.35, wow), lerp(-0.45, 0.7, k01(a, 0.42, 0.6))]} joy={got === 4 ? 0.9 : 0.25 * wow} open={0.35 * wow} tears={0.25} blink={bump(a, 0.16, 0.28, 0.04, 0.05)} />
        {WORDS4.map((w, i) => { const kp = keep(i, BF, ber.ry), T1 = GIVE[i], q = clamp01((t - T1 + 0.4) / 0.4); if (t >= T1) return null; const e = q * q * (3 - 2 * q), at = q > 0 ? add3(arc(kp.at, num, e, 0.12), [(0.5 - 0.12 * i) * Math.sin(PI * e), 0, 0.3 * Math.sin(PI * e)]) : add3(kp.at, [0, -0.05 * (1 - clamp01(op)) + 0.006 * Math.sin(t * 5 + i), 0]); return <WordBead key={i} t={t} text={w} seed={i} at={at} rot={q > 0 ? [0, 0, kp.rot[2] + 0.5 * Math.sin(e * PI * 2) * (i % 2 ? 1 : -1)] : kp.rot} s={lerp(kp.s * lerp(0.6, 1, clamp01(op)), 1.0, Math.sin(PI * Math.min(0.5, e * 0.62)))} halo={0.9} />; })}
        <Puffs glow max={3} list={[{ p: add3(cu, [0, 0.09, 0.05]), s: 0.26 * clamp01(op), o: 0.26 * (1 - got / 4), c: "#ffb347" }]} />
        {GIVE.map((g, i) => <Sparks key={i} a={t - g} at={add3(num, [0, 0, 0.12])} n={18} seed={i} />)}
        <Nan t={t} at={NF} ry={-0.42} joy={lerp(0.1, 1, up)} worry={0.35 * (1 - wow)} look={[lerp(-0.45, -0.5, up), lerp(-0.7, 0.45, up)]} open={0.4 * wow} nod={lerp(0.9, 0, up)} tears={0.6} arms={0.35 * k01(t, GIVE[1], GIVE[3])} blink={bump(t, 47.2, 47.34, 0.04, 0.05)} />
        <P t={t} b={b} n={left} out={t < GIVE[0] ? 1 : 0} cat={num} tone={0.35} pose={{ tuck: 0.12, lookX: lerp(0.5, 0.15, up), lookY: lerp(-0.85, 0.95, up), mouth: lerp(0.0, 0.75, wow * 0.6 + 0.4 * up), fear: 0, blink: bump(a, 0.9, 1.04, 0.04, 0.05), handL: [-0.5, lerp(-0.3, 0.05, up), 0.4, 1], handR: [0.42, lerp(-0.28, 0.0, up), 0.42, 1] }} tears={0.4 * wow} />
      </Porch> };
  }
  /* 6. the same picture as when nothing came out. Now it does */
  if (t < HUG - 0.08) {
    const a = t - LOVE[0], m = LOVE.reduce((s, l, i) => Math.max(s, bump(t, l, l + [0.16, 0.2, 0.18, 0.36][i], 0.05, 0.08)), 0), b = pip(PR[0], PR[1] + 0.02 * m, PR[2], { ry: ryR, rx: -0.03 + 0.05 * m, rz: 0.05 });
    const mo = out([0, -0.14, 0.52], b);
    return { c: rev(PR[2], PR[0], 0.55 + 0.45 * glide(t, LOVE[0] - 0.17, HUG, 0.4)), shake: handheld(t, 0.004, 0.02), expo: 1.12, bloom: 0.6,
      body: <Porch t={t} view="back" frame={false}><Key p={[0.5, 1.35, -1.2]} i={3.2} c="#ffd9a0" />
        <P t={t} b={b} n={left} tone={0.35} cry={PI} cs={0.9} cat={[PR[0], PR[1] + 0.71, PR[2]]} pose={{ mouth: lerp(0.25, 0.85, m), lookX: 0, lookY: 0.02, blink: bump(a, -0.13, 0.0, 0.03, 0.04), handL: [-0.24, -0.36, 0.52, 1], handR: [0.24, -0.36, 0.52, 1] }} tears={0.9} />
        {LOVE.map((l, i) => { const q = t - l; if (q < 0 || q > 0.95) return null; const u = q / 0.95; return <WordBead key={i} t={t} text={LOVEW[i]} seed={i} at={[mo[0] + [0.46, -0.44, 0.5, -0.4][i] * (1 - (1 - u) ** 2), mo[1] + [0.62, 0.7, 0.3, 0.42][i] * u ** 1.3 - 0.06 * Math.sin(PI * u), mo[2] - 0.1 - 0.45 * u]} s={lerp(0.16, 0.46, smooth(q / 0.32))} rot={[0, PI, 0.12 * Math.sin(q * 5 + i)]} k={1 - smooth((u - 0.7) / 0.3)} />; })}</Porch> };
  }
  /* 7. */
  const a = t - HUG, hg = spring01(a + 0.08, 1.9, 0.62), sway = 0.05 * Math.sin(a * 3.4) * k01(a, 0.3, 0.7), jn = k01(a, 0.72, 1.0);
  const px = lerp(-0.62, -0.26, clamp01(hg)), n0: V3 = [px + 0.7, 0, 0.36], b = pip(px + 0.02 * ring(a - 0.12, 3, 5), PY - 0.07 * clamp01(hg), 0.42, { ry: 0.85, rz: -0.17 * clamp01(hg) - sway });
  return { c: near(kcam(mix([-0.02, 0.8, 3.45], [0.12, 0.8, 2.95], glide(t, HUG, TOWN, 0.25)), [0.08, lerp(0.86, 0.78, a / 1.9), 0.3], 45)), shake: handheld(t, 0.005, 0.05), expo: 1.06, bloom: 0.6,
    body: <Porch t={t} open={1} gate={false}><Key p={[0.1, 1.5, 2.4]} i={3.0} c="#ffdca0" /><Nan t={t} at={n0} ry={-0.72} arms={0.8 * clamp01(hg)} hug={0.25 * clamp01(hg)} joy={1} blink={0.95 * k01(a, 0.15, 0.35)} tears={0.7} lean={0.35 * clamp01(hg) - sway * 2} look={[0, 0.1]} />
      <Blueberry t={t} at={[lerp(0.6, 0.1, jn), 0, lerp(1.6, 0.98, jn)]} ry={lerp(3.6, 0.2, k01(a, 0.95, 1.2))} walk={a < 1.02 ? 0.7 * jn : undefined} joy={k01(a, 1.0, 1.2) * 0.9} look={[0, 0.5]} tears={0.15} />
      <P t={t} b={b} n={0} out={k01(a, 0.1, 1.5)} cat={[b.c[0], PY + CY, b.c[2]]} pose={{ tuck: 0.16, blink: k01(a, 0.1, 0.24), mouth: 0.4, handR: H(b, add3(n0, [0.05, 0.66, -0.34]), clamp01(hg)), handL: H(b, add3(n0, [-0.12, 0.36, 0.44]), clamp01(hg)), squash: 1 + 0.04 * ring(a - 0.1, 3, 5) }} tears={a < 0.24 ? 0.5 : 0} joy={a > 0.24} /></Porch> };
};

/* ------------------------------------------------------------------ the whole town */
const MANY: V3[] = Array.from({ length: 26 }, (_, i) => townSpot(i));
const townShot = (t: number): Shot => {
  /* 1. Lemon takes one of her own and throws it */
  if (t < COMETS) {
    const a = t - TOWN + 0.02, L: V3 = [0.1, 0, 2.95], grab = k01(a, -0.1, 0.02), rel = 0.16, go = clamp01((a - rel) / 0.5), num: V3 = [0.1, 1.72, 2.95], hand = (q: number): V3 => q < 0.4 ? mix([0.42, 1.55, 2.7], [0.5, 1.3, 3.1], smooth(q / 0.4)) : mix([0.5, 1.3, 3.1], [0.3, 1.5, 2.35], smooth((q - 0.4) / 0.6) ** 0.6), q = clamp01((a + 0.1) / 0.3), h = hand(q), lb = pip(L[0], PY * 0.96, L[2], { ry: PI, k: 0.96 }), loc = into(h, lb), fl: V3 = go <= 0 ? h : [lerp(0.3, -0.12, go), 1.5 + 0.45 * go - 0.35 * go * go, lerp(2.35, -0.6, go)];
    return { c: near(kcam(mix([-0.12, 1.02, 0.35], [-0.18, 1.06, 0.05], glide(t, TOWN, COMETS, 0.6)), [0.06, 1.12, 3.0], 48)), shake: add3(handheld(t, 0.008, 0.2), [0, 0.015 * hit(a - rel, 0.2), 0]), expo: 1.12,
      body: <Porch t={t} view="back" frame={false}><Key p={[-0.4, 1.6, 0.9]} i={3.6} c="#ffe0ae" />
        <Lemon t={t} at={L} ry={PI + 0.1} pianoKey={1} look={[0, 0.2]} talk={0.5} pose={{ handR: undefined, handL: [loc[0], loc[1], loc[2], grab], mouth: 0.6, tilt: 0.12 * k01(a, 0.1, 0.25), squash: 1 + 0.06 * ring(a - rel, 4, 5) }} />
        <Counter t={t} at={num} n={a < 0 ? 611940 : 611939} hit={Math.max(0, a)} ry={PI} lite s={0.72} maxW={1.5} />
        {([[3, -0.95, 3.3, 0.3], [0, 0.98, 3.5, 0.38], [7, 1.5, 3.9, 0.46], [1, -1.55, 3.9, 0.52], [6, -0.5, 4.3, 0.42]] as [number, number, number, number][]).map(([i, x, z, s]) => { const th = clamp01((a - s + 0.15) / 0.42), g = (a - s + 0.15 - 0.23) / 0.55, y = z > 3.8 ? -0.12 : 0; return <group key={i}><Folk t={t} i={i} at={[x, y, z]} ry={PI} throw={th > 0 ? th : undefined} open={0.5} look={[0, 0.6]} />{g > 0 && g < 1 && <WordBead t={t} seed={i} lite text={["hello", "yes", "friend", "home", "hi"][i % 5]} at={[lerp(x, -0.1, g), 1.3 + 1.6 * g - 0.7 * g * g, lerp(z - 0.3, -0.4, g)]} s={0.85} rot={[0, PI, 0.3 * Math.sin(g * 5 + i)]} />}</group>; })}
        {a > -0.1 && go < 1 && <WordBead t={t} text="hey" at={add3(fl, [0, 0.12 * (1 - go), 0])} s={lerp(0.9, 1.1, go)} rot={[0, PI, 0.5 * Math.sin(go * 6)]} />}</Porch> };
  }
  /* 2. the poster */
  if (t < 55.4) {
    const g = glide(t, COMETS, 55.4, 0.1), a = t - COMETS + 1.05, num: V3 = [0.02, 1.86 + 0.03 * Math.sin(t * 3), 0.95], b = pip(0.02, PY + 0.04 * Math.abs(Math.sin(t * 5)), 0.95, { ry: 0.1 * Math.sin(t * 2) });
    return { c: near(kcam(mix([-0.12, 0.6, -1.7], [0.16, 3.0, -3.7], smooth(g) * 0.65 + 0.35 * g), mix([0.05, 1.7, 5], [0.0, 1.35, 6], g), 52)), shake: handheld(t, 0.006, 0.05), expo: 1.08, bloom: 0.7,
      body: <Porch t={t} view="back" open={1} frame={false}><Key p={[0, 2.4, 2.6]} i={5} c="#ffbf52" d={5} />
        <Comets t={t} a={a} from={MANY} to={num} n={230} spread={[3.6, 2, 4]} high={9} dur={1.9} over={2.4} s={4.2} />
        <Comets t={t} a={a + 0.4} from={[[-1.4, 1.2, 3.6], [1.4, 1.2, 3.6], [0.2, 1.3, 4.2], [3, 0.5, 9], [-3, 0.5, 9]]} to={num} n={90} spread={[0.8, 0.4, 0.7]} high={1.9} dur={1.35} over={3.0} s={1.9} />
        <Nan t={t} at={[0.74, 0, 0.9]} ry={-0.15} arms={0.7} joy={1} lean={0.1 * Math.sin(t * 3)}><FlowerBun t={t} /></Nan><Blueberry t={t} at={[-0.6, 0, 0.98]} ry={0.1} joy={0.9} />
        {([[3, -1.15, 2.7], [0, 1.2, 2.75]] as [number, number, number][]).map(([i, x, z]) => <Folk key={i} t={t} i={i} at={[x, 0, z]} ry={PI + (x < 0 ? -0.2 : 0.2)} cheer={1} look={[0, 0.8]} />)}<Lemon t={t} at={[0.18, 0, 3.0]} ry={PI} pianoKey={1} talk={0.7} pose={{ armsUp: 0.9 }} />
        <Fruit t={t} b={b} color="#ff9430" blinks={false} pose={{ mouth: 0.8, armsUp: 0.75 + 0.1 * Math.sin(t * 6), lookY: 0.8 }} /><Counter t={t} at={num} n={left} ry={PI} tone={0} s={1.05} glow={1.15} /></Porch> };
  }
  /* 3. eight thousand two hundred and four */
  const a = t - 55.4, up = 1 - k01(a, 0.62, 0.74), pop = hit(t - 55.9, 0.3), b = pip(EP[0], PY + 0.12 * Math.max(0, Math.sin(clamp01((t - 55.9) / 0.26) * PI)), EP[2], { ry: 0.05, rx: -0.1 * up }), num: V3 = [EP[0], PY + CY, EP[2]];
  return { c: near(kcam(mix([0.0, 0.72, 3.1], [0.14, 0.98, 4.15], glide(t, 55.4, BREATH, 0.5)), mix([0.2, 1.22, 0.6], [0.2, 1.05, 0.6], a / 0.8), 50)), shake: add3(handheld(t, 0.006, 0.1), [0, 0.02 * pop, 0]), expo: 1.05, bloom: 0.65,
    body: <Porch t={t} open={1} frame={false} gate={false}><Key p={[0.1, 2.0, 2.9]} i={5} c="#ffca66" /><Comets t={t} a={a + 2.0} from={[[-1.6, 3.2, 5], [2.0, 3.2, 5], [0.2, 4, 6]]} to={num} n={150} spread={[0.9, 0.6, 1]} high={0.8} dur={1.0} over={2.1} s={1.2} />
      <Nan t={t} at={FOOT_NAN} ry={-0.42} joy={1} arms={0.5} look={[-0.5, 0.7]} open={0.4}><FlowerBun t={t} /></Nan><Blueberry t={t} at={FOOT_BERRY} ry={0.35} joy={1} look={[0.3, 0.8]} open={0.5} tears={0.15} /><Lemon t={t} at={FOOT_LEMON} ry={0.5} pianoKey={1} look={[0.5, 0.6]} talk={0.6} />
      {([[3, [-1.42, 0, -0.1], 0.75], [1, [1.42, 0, 0.55], -0.8]] as [number, V3, number][]).map(([i, p, r]) => <Folk key={i} t={t} i={i} at={p} ry={r} cheer={1} />)}
      <P t={t} b={b} cat={num} tone={0} glow={1.15 + 0.4 * pop} pose={{ mouth: lerp(0.8, 0.5, 1 - up), lookY: 0.95 * up, lookX: 0, blink: bump(a, 0.6, 0.74, 0.04, 0.05), handL: [-0.55, 0.1, 0.4, 1], handR: [0.55, 0.1, 0.4, 1], squash: 1 + 0.06 * ring(t - 56.16, 4, 6) }} /><Sparks a={t - 55.9} at={add3(num, [0, 0, 0.1])} n={36} w={1} v={2.4} seed={9} /></Porch> };
};

const shot = (t: number): Shot => (t < MILL || t >= BREATH ? finale(t) : t < DOOR ? rainShot(t) : t < TOWN - 0.04 ? doorShot(t) : townShot(t));
export const SceneB: React.FC<{ t: number }> = ({ t }) => {
  const s = shot(t);
  return <><CameraRig c={s.c} shake={s.shake} /><Exposure value={s.expo ?? 1.05} />{s.body}<Look bloom={s.bloom ?? 0.5} threshold={1} ao={0} /></>;
};
