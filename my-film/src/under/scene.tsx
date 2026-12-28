import * as THREE from "three";
import { CameraRig, Cam, Exposure } from "../core/rig";
import { V3, bump, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { Actor, BODY_Y, S } from "../kit/actor";
import { Chunks, Glow } from "../kit/fx";
import { Look } from "../kit/look";
import { add3, glide, handheld, hit, ring, spring01 } from "../kit/motion";
import { BALL, BOX } from "../kit/room";
import type { PipPose } from "../hop/Pip";
import { AWAY, BOW, CAMERA, CLOSE, COLD, DUR, FOUND, GRAB, HANG, HELP, LOWER, NEVER, NG, OFF, PAY, RIBBON, SNAP, TAPE, TAPEON, TORCH, TOUCH, TRAP, TUG2, WIDE } from "./timeline";
import { Beast, Hand, HandPose } from "./monster";
import { BareLeg, Bedroom, PipLids, FOOT, HW, Leg, Mood, PIP, PZ, Quilt, QuiltMesh, SmallBlanket, TOP, Tape, Teddy, Torch, Trap, quiltAt } from "./world";

const P = 0.92, K = P * S;
const k01 = (t: number, a: number, b: number) => smooth(win(t, a, b));
const mix3 = lerpV;
/** Pip's body space -> world, for the given body centre and pose angles */
const W = (c: V3, p: V3, pitch = 0, spin = 0, tilt = 0): V3 => { const v = new THREE.Vector3(...p).multiplyScalar(K).applyEuler(new THREE.Euler(pitch, spin, tilt)); return [c[0] + v.x, c[1] + v.y, c[2] + v.z]; };
/** world -> Pip's body space (what handL / handR want) */
const B = (c: V3, p: V3, pitch = 0, spin = 0, tilt = 0): V3 => { const v = new THREE.Vector3(p[0] - c[0], p[1] - c[1], p[2] - c[2]).applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, spin, tilt)).invert()).divideScalar(K); return [v.x, v.y, v.z]; };

const FT: V3 = [0.1, TOP + 0.09, FOOT + 0.24]; // the ankle of the foot that sticks out
const IN: V3 = [0.17, TOP + 0.05, FOOT - 0.42]; // tucked in
const L0: Leg = { side: -1, ankle: [-0.17, TOP + 0.05, FOOT - 0.42], curl: 0.2, pitch: 0.35 };
const REST = -0.2; // how far back he leans on the pillow

const Sleeper: React.FC<{ t: number; pose: Partial<PipPose>; off?: V3; spin?: number; foot: Leg; q: Quilt; hold?: number; children?: React.ReactNode; blinks?: boolean; face?: React.ReactNode; quilt?: boolean }> = ({ t, pose, off = [0, 0, 0], spin = 0, foot, q, hold = 1, children, face, quilt = true }) => {
  const c = add3(PIP, off), pitch = pose.pitch ?? REST;
  // both gloves hang on to the top hem of the quilt
  const grip = (s: number): V3 => { const w = quiltAt(s, 0.03, q, t); return B(c, [w[0], w[1] + 0.03, w[2] + 0.02], pitch, spin, pose.tilt ?? 0); };
  const gl = grip(-0.2), gr = grip(0.22);
  return (
    <>
      <Actor t={t} a={{ who: "pip", at: [c[0], c[1] - P * BODY_Y * (pose.squash ?? 1), c[2]], spin, scale: P, blinks: false, face, pose: { ...pose, pitch, handL: pose.handL ?? [gl[0], gl[1], gl[2], hold], handR: pose.handR ?? [gr[0], gr[1], gr[2], hold] } }} />
      <BareLeg l={L0} />
      <BareLeg l={foot} />
      {quilt && <QuiltMesh t={t} q={q} />}
      {children}
    </>
  );
};
const HookHand = (o: Partial<HandPose> & { foot: V3 }): HandPose => ({ at: [o.foot[0] + 0.13, o.foot[1] - 0.1, o.foot[2] + 0.15], up: [-0.93, 0.36, 0.05], face: [0.05, 0.12, -1], curl: 0.55, s: 0.92, elbow: [0.42, -0.1, FOOT + 0.4], bow: [0.2, 0.0, 0.05], ...o });

/** the giant hand under Pip's glove: `loc` is where the glove sits in the hand (x toward the thumb, y toward the fingertips, z out of the palm) */
const HELD: V3 = [0.03, 0.17, 0.115];
const holding = (g: V3, loc: V3, curl: [number, number, number], thumb: number): HandPose => {
  const up = new THREE.Vector3(-0.05, 1, 0.12).normalize(), z = new THREE.Vector3(0.74, 0.02, 0.67); z.addScaledVector(up, -z.dot(up)).normalize();
  const x = new THREE.Vector3().crossVectors(up, z);
  const q = new THREE.Vector3(...g).addScaledVector(x, loc[0]).addScaledVector(up, -loc[1]).addScaledVector(z, -loc[2]); // flipped hand: thumb on -x
  return { at: [q.x, q.y, q.z], up: [up.x, up.y, up.z], face: [z.x, z.y, z.z], curl, thumb, spread: 0.3, flip: true, elbow: [0.5, 0.0, -0.42], bow: [0.1, -0.12, -0.04] };
};
type Shot = { c: Cam; shake?: V3; mood: Mood; key2?: V3; body: React.ReactNode; expo: number; focus?: V3; blur?: number; range?: number; bloom?: number; motes?: number; bare?: boolean };
const NIGHT: Mood = { moon: 1, day: 0, lamp: 0, face: 1.15 };
const near = (c: Cam): Cam => ({ ...c, near: 0.05, far: 60 });

const shot = (t: number): Shot => {
  /* ---------------- 1. it has his foot ---------------- */
  if (t < TRAP) {
    const a = t - GRAB, b = t - TUG2;
    const shut = smooth(win(t, -0.1, 0.3));
    const tug = 0.17 * (spring01(a + 0.02, 3.2, 0.55) * (1 - 0.55 * k01(a, 0.32, 0.62))) + 0.24 * k01(b, 0.0, 0.16) - 0.05 * ring(b, 5, 5) + 0.09 * k01(t, TRAP - 0.3, TRAP);
    const foot: V3 = add3(FT, [0.03 * Math.sin(t * 25) * 0.25 * (1 - shut), 0.02 * ring(a, 6, 5) - 0.1 * tug, tug * 0.62]);
    const q: Quilt = { tug: tug * 0.55, tuck: 0, down: 0.05 };
    const look = t < 0.3 ? -0.9 : a < 0 ? -0.95 : -1;
    const push = glide(t, 0, TRAP, 0.5);
    return {
      c: near(kcam(mix3([0.13, 1.56, 1.98], [0.1, 1.5, 1.72], push), [0.03, lerp(1.08, 1.06, push), -0.3], 50)),
      shake: add3(handheld(t, 0.02, 0.4), [0, 0.03 * ring(a, 8, 6) + 0.035 * ring(b, 8, 6), 0]), mood: NIGHT, key2: [-0.35, 1.75, 0.55], expo: 1.25,
      body: (
        <Sleeper t={t} off={[0.02 * tug, 0.045 - 0.05 * tug, 0.42 * tug]} q={q} foot={{ side: 1, ankle: foot, curl: 0.75 * shut + 0.2 * Math.sin(t * 31) * shut, pitch: -0.12, knee: 0.02 }}
          pose={{ fear: 1, mouth: lerp(0.45, 1, Math.max(k01(a, -0.05, 0.1) * (1 - 0.4 * k01(a, 0.3, 0.6)), k01(b, 0, 0.12))), lookX: 0.12, lookY: look, tilt: 0.05 * Math.sin(t * 3) - 0.1 * tug, squash: 1 + 0.02 * Math.sin(t * 37) + 0.08 * ring(a, 4, 6) + 0.08 * ring(b, 4, 6), pitch: REST + 0.28 * tug, flutter: 0.5, phase: t * 60 }}>
          <Hand t={t} p={HookHand({ foot, at: add3(foot, mix3([0.2, -0.13, 0.2], [0.13, -0.1, 0.15], shut)), curl: [lerp(0.1, 0.62, shut), lerp(0.14, 0.66, shut), lerp(0.2, 0.7, shut)], thumb: lerp(0.1, 0.55, shut), spread: lerp(0.8, 0.25, shut) })} />
        </Sleeper>
      ),
    };
  }
  /* ---------------- 2. the trap ---------------- */
  if (t < TORCH) {
    const day = t >= BOW;
    const T0: V3 = [-0.02, TOP + 0.2, 0.3];
    if (!day) {
      const a = t - SNAP, reach = k01(t, TRAP + 0.55, SNAP - 0.04), gone = k01(a, 0.16, 0.5);
      const tip: V3 = mix3([-0.2, 0.72, 1.0], [-0.05, 1.2, 0.52], reach);
      const lift: V3 = [0, 0.05 * Math.abs(ring(a, 5, 5)) - 0.1 * gone, 0.62 * gone];
      const leave = k01(t, TRAP + 0.1, TRAP + 0.55); // his glove lets go of the trap and creeps back
      const c = add3(PIP, [0, 0.02, 0.22 * (1 - leave)]);
      const gloveW = mix3([-0.2, T0[1] + 0.05, T0[2] - 0.06], [-0.2, 1.24, -0.32], leave);
      return {
        c: near(kcam(mix3([0.0, 1.72, 1.86], [0.03, 1.6, 1.62], glide(t, TRAP, BOW)), [0.05, 1.12, -0.16], 48)), shake: add3(handheld(t, 0.014), [0, 0.035 * ring(a, 9, 7), 0]), mood: NIGHT, key2: [-0.3, 1.8, 0.7], expo: 1.25,
        body: (
          <Sleeper t={t} face={<PipLids k={0.34 * (1 - k01(a, 0.08, 0.16))} tilt={0.12} />} off={add3([0, 0.02, 0.22 * (1 - leave)])} q={{ tuck: 0 }} foot={{ side: 1, ankle: add3([0.29, FT[1], FT[2] - 0.1]), curl: 0.3 * (0.5 + 0.5 * Math.sin(t * 9)) }}
            pose={{ fear: k01(a, 0.12, 0.22), mouth: a > 0.12 ? 0.5 : 0.75, lookX: -0.05, lookY: -0.75, blink: 0, tilt: 0.05, pitch: REST + 0.2 * (1 - leave), squash: 1 + 0.05 * ring(a, 4, 6), handL: [...B(c, gloveW, REST + 0.2 * (1 - leave)), 1] as [number, number, number, number] }}>
            <Trap at={add3(T0, lift, [0, 0.05 * hit(a, 0.25), 0])} rot={[0.12 + 0.5 * gone, Math.PI / 2 + 0.5, 0.06 * ring(a, 9, 6)]} arm={a < 0 ? 0 : smooth(clamp01(a / 0.045))} s={1.25} />
            <Hand t={t} p={{ at: add3(tip, lift, [-0.12, 0.03 - 0.03 * hit(a, 0.2), 0.2]), up: [0.24, 0.16, -0.95], face: [0, -0.94, -0.3], curl: [0.08, 0.95, 1.05], thumb: 0.75, spread: 0.1, s: 0.78, flip: true, elbow: [-0.42, -0.1, FOOT + 0.35], bow: [-0.12, 0.05, 0.28] }} />
            <Chunks a={a} at={[0, T0[1] + 0.05, T0[2]]} n={16} v={0.8} up={1.2} g={6} size={0.012} color="#ffcf4a" seed={4} floor={TOP} />
          </Sleeper>
        ),
      };
    }
    const a = t - BOW, r = t - RIBBON;
    return {
      c: near(kcam(mix3([0.0, 1.7, 1.84], [0.02, 1.58, 1.5], glide(t, BOW, TORCH, 0.6)), [0.0, 1.15, -0.16], 48)), shake: handheld(t, 0.01), mood: { moon: 0, day: 1, lamp: 0, face: 0.6 }, key2: [0.3, 1.9, 0.9], expo: 0.8, focus: undefined,
      body: (
        <Sleeper t={t} face={<PipLids k={Math.max(bump(t, BOW + 0.22, BOW + 0.38, 0.06, 0.06), bump(t, RIBBON + 0.5, RIBBON + 0.62, 0.05, 0.05), bump(t, RIBBON + 0.72, RIBBON + 0.84, 0.05, 0.05))} />} off={[0, 0.05, 0.1 * k01(r, -0.1, 0.4)]} q={{ tuck: 1 }} foot={{ side: 1, ankle: IN, pitch: 0.35 }}
          pose={{ fear: 0.62 * (1 - k01(r, 0.2, 0.5)), mouth: r > 0.15 ? 0.1 : 0.5, lookX: a < 0.35 ? 0.4 : lerp(-0.05, 0.05, k01(r, 0.7, 0.8)), lookY: a < 0.35 ? 0.3 : r > 0.75 ? 0.15 : -0.85, blink: 0, tilt: 0.16 * k01(r, 0.1, 0.4), pitch: REST + 0.12 * k01(r, 0, 0.4) }}>
          <Trap at={[-0.02, TOP + 0.32 + 0.06 * Math.max(0, 1 - spring01(a, 3, 0.5)), 0.42]} rot={[0.95, -0.12 + 0.05 * Math.sin(t * 2), 0.05 + 0.05 * ring(r, 5, 5)]} arm={1} bow={spring01(r + 0.04, 3.6, 0.42)} s={1.2} />
          <Teddy at={[0.44, TOP + 0.06, -0.6]} rot={[-0.2, -0.3, -0.1]} s={1.05} />
        </Sleeper>
      ),
    };
  }
  /* ---------------- 3. the torch ---------------- */
  if (t < TAPE) {
    if (t < FOUND) {
      // from inside the dark: his face drops into the gap, upside down
      const a = t - TORCH, d = spring01(a - 0.02, 2.4, 0.55);
      const c: V3 = [1.14, lerp(1.25, 0.4, d), -0.05];
      const sw = Math.sin((t - TORCH) * 5.2) * (1 - k01(t, FOUND - 0.35, FOUND - 0.05));
      const tq: V3 = [0.93, 0.3 + (c[1] - 0.44), 0.2];
      const to: V3 = [-0.3, 0.2 + 0.05 * sw, 0.35 * sw];
      const pitch = Math.PI, spin = Math.PI / 2 + 0.05 * Math.sin(t * 4) + Math.PI;
      const h = B(c, add3(tq, [0.0, 0.02, 0.03]), pitch, spin);
      return {
        c: near(kcam(mix3([-0.5, 0.2, 0.02], [-0.36, 0.22, 0.0], glide(t, TORCH, FOUND)), [1, 0.4, -0.02], 56)), shake: handheld(t, 0.012), mood: { ...NIGHT, face: 0.55 }, key2: [0.72, 0.12, -0.3], expo: 1.0, motes: 0.5,
        body: (
          <>
            <QuiltMesh t={t} q={{ slide: -0.13, tuck: 0, breathe: 0 }} />
            {[-0.14, 0.06, 0.26, 0.46].map((x) => <mesh key={x} geometry={BOX} material={slat} position={[x, 0.575, -0.4]} scale={[0.09, 0.05, 1.7]} castShadow receiveShadow />)}
            <Actor t={t} a={{ who: "pip", at: [c[0], c[1] - P * BODY_Y, c[2]], spin, scale: P, blinks: false, pose: { pitch, fear: k01(t, FOUND - 0.3, FOUND - 0.1), mouth: 0.4 + 0.3 * k01(t, FOUND - 0.3, FOUND), lookX: -0.5 * sw, lookY: 0.2, tilt: 0.1 * sw, flutter: 0.3, phase: t * 60, handL: [h[0], h[1], h[2], 1], handR: [0.62, -0.1, 0.2, 1] } }} />
            <Torch at={tq} to={to} k={1} beam={0.07} />
            <pointLight position={[0.0, 0.25, 0.35 * sw]} color="#ffe0a0" intensity={0.1} distance={2} />
            <Glow at={[0.85, tq[1] - 0.03, 0.2 + 0.05 * sw]} s={0.34 + 0.2 * (1 - Math.abs(sw))} color="#ffe2a6" k={0.75} />
          </>
        ),
      };
    }
    // two eyes
    const a = t - FOUND, w = t - AWAY;
    const turn = k01(w, 0.0, 0.42), shy = k01(w, 0.05, 0.4), peek = bump(t, AWAY + 0.95, TAPE + 0.2, 0.14, 0.1);
    const bl = Math.max(bump(t, FOUND + 0.3, FOUND + 0.46, 0.05, 0.07), bump(t, FOUND + 0.56, FOUND + 0.7, 0.05, 0.06), 0.45 * hit(a, 0.35));
    const on = smooth(clamp01(a / 0.05));
    return {
      c: near(kcam(mix3([1.62, 0.36, -0.22], [1.28, 0.33, -0.22], glide(t, FOUND, TAPE, 0.7)), [0, 0.31, -0.22], 44)), shake: add3(handheld(t, 0.013, 0.3), [0, 0.02 * ring(a, 8, 7), 0]), mood: { moon: 0.55, day: 0, lamp: 0 }, expo: 1.15, motes: 0.4, bloom: 0.8,
      body: (
        <>
          <QuiltMesh t={t} q={{ slide: 0.1, tuck: 0 }} />
          <spotLight ref={(l) => { if (l) { l.target.position.set(-0.1, 0.28, -0.24); l.target.updateMatrixWorld(); } }} position={[1.5, 0.42, 0.05]} color="#ffe2ac" intensity={5.5 * on} angle={0.22} penumbra={0.55} distance={4} decay={1.6} castShadow />
          <Beast t={t} at={[-0.12, 0.27, -0.24]} spin={Math.PI / 2 - 0.1 + 0.26 * turn - 0.12 * peek} tilt={0.05 * Math.sin(t * 1.4) + 0.08 * shy} look={[lerp(0, 0.92, turn) - 1.2 * peek, lerp(0.05, 0.42, shy) - 0.35 * peek]} blink={bl} wide={1} shy={shy * 0.7} smile={0} glow={0.35} dark />
          <Hand t={t} p={{ at: mix3([0.32, -0.25, -0.66], [0.2, 0.0, -0.5], k01(w, 0.15, 0.55)), up: [-0.1, 0.8, 0.55], face: [-1, 0, 0.1], curl: [0.35, 0.4, 0.45], thumb: 0.5, elbow: [0.1, 0.02, -1.0], s: 0.85, flip: true }} />
        </>
      ),
    };
  }
  /* ---------------- 4. tape ---------------- */
  if (t < CAMERA) {
    const q: Quilt = { tuck: 0 };
    const h = t - HELP, up = k01(h, 0, 0.36), touch = k01(h, 0.36, 0.5), pull = spring01(h - 0.55, 3, 0.6);
    const foot: V3 = add3([0.12, FT[1], FT[2] - 0.02], [0, 0.03 * touch - 0.03 * pull, 0.14 * pull]);
    const k = (i: number) => k01(t, TAPE + 0.04 + i * 0.36, TAPE + 0.36 + i * 0.36), slap = [0, 1, 2, 3].reduce((n, i) => n + ring(t - (TAPE + 0.34 + i * 0.36), 8, 8), 0);
    const deny = k01(h, 0.7, 0.85);
    const face = [0, 1].map((i) => <mesh key={i} rotation={[i ? 0.12 : -0.5, 0, i ? 0.5 : -0.12]} position={[0, i ? 0.0 : 0.05, 0]} visible={k(i) > 0.2}><cylinderGeometry args={[0.478, 0.478, 0.075, 40, 1, true, -1.7 + (i ? 0.95 : 0), (i ? 1.0 : 3.4)]} /><meshPhysicalMaterial color="#c3c8d0" metalness={0.35} roughness={0.35} side={THREE.DoubleSide} /></mesh>);
    return {
      c: near(kcam(mix3([0.5, 1.78, 1.86], [0.32, 1.6, 1.58], glide(t, TAPE, CAMERA, 0.5)), [0.05, 1.08, -0.16], 48)), shake: add3(handheld(t, 0.012), [0, 0.02 * ring(h - 0.55, 7, 6) + 0.012 * slap, 0]), mood: NIGHT, key2: [0.35, 1.8, 0.6], expo: 1.25,
      body: (
        <Sleeper t={t} q={q} off={[0, -0.02, 0.05 * pull]} foot={{ side: 1, ankle: foot, curl: 0.15 + 0.6 * bump(t, HELP + 0.36, HELP + 0.75, 0.08, 0.2), pitch: -0.1 }} hold={1} face={<>{face}<PipLids k={Math.max(0.3 + 0.1 * deny, bump(t, HELP + 0.62, HELP + 0.78, 0.06, 0.07))} tilt={0.1 * (1 - deny)} /></>}
          pose={{ fear: 0, mouth: lerp(0.55, 0.03, k01(h, 0.2, 0.4)), lookX: deny > 0.5 ? 0.05 : 0.15, lookY: deny > 0.5 ? 0.12 : h > 0 ? -0.85 : 0.0, blink: 0, tilt: -0.04, squash: 1 + 0.03 * ring(h - 0.55, 4, 5) - 0.035 * slap }}>
          {[[0.2, 0.34], [0.5, 0.36], [0.62, 0.76]].map(([a, b], i) => <Tape key={i} t={t} q={q} v0={a} v1={b} k={k(i + 1)} w={0.13} />)}
          <Hand t={t} p={HookHand({ foot, at: add3(foot, mix3([0.24, -0.55, 0.24], [0.13, -0.1, 0.15], up)), curl: [lerp(0.12, 0.62, touch), lerp(0.5, 0.66, touch), lerp(0.6, 0.7, touch)], thumb: lerp(0.15, 0.55, touch), spread: lerp(0.6, 0.25, touch) })} />
        </Sleeper>
      ),
    };
  }
  /* ---------------- 5. he sets up a camera (this is what it sees) ---------------- */
  if (t < TAPEON) {
    const a = t - CAMERA, tap = t - (CAMERA + 0.62);
    const inn = spring01(a + 0.12, 2, 0.6), go = k01(t, TAPEON - 0.3, TAPEON + 0.06);
    const c: V3 = [lerp(0.62, 0.5, inn) - 0.35 * go, 1.3 - 0.02 * go, lerp(0.7, 1.1, inn) - 0.55 * go];
    const eye: V3 = [0.9, 1.4, 2.56];
    return {
      c: near(kcam(eye, [0.45, 1.15, 0.9], 50)), shake: [0.012 * ring(tap, 11, 7), 0.02 * ring(tap, 9, 6), 0], mood: { ...NIGHT, face: 1.3 }, key2: [0.75, 1.55, 2.1], expo: 1.2,
      body: (
        <>
          <QuiltMesh t={t} q={{ tuck: 0, down: 0.25 }} />
          <Actor t={t} a={{ who: "pip", at: [c[0], c[1] - P * BODY_Y, c[2]], spin: 0.32 - 0.9 * go, scale: P, blinks: false, pose: { lookX: 0.1, lookY: lerp(-0.2, 0.18, k01(a, 0.3, 0.5)), mouth: 0.12, blink: 0, tilt: -0.12 + 0.2 * k01(a, 0.25, 0.6), pitch: 0.12 * (1 - go), handR: [...B(c, mix3([1.02, 1.0, 1.8], [1.0, 1.34, 2.16], bump(t, CAMERA + 0.46, CAMERA + 0.82, 0.16, 0.18)), 0.12, 0.32), 1] as [number, number, number, number], handL: [-0.55, -0.3, 0.3, 0.8] }, face: <PipLids k={Math.max(0.3 * (1 - go), bump(t, CAMERA + 0.36, CAMERA + 0.5, 0.05, 0.05))} tilt={0.14} /> }} />
        </>
      ),
    };
  }
  /* ---------------- 6. 3:12 AM ---------------- */
  if (t < NEVER) {
    const f = t - TAPEON;
    const fall = smooth(win(f, 0.12, 1.0)), back = smooth(win(f, 2.72, 3.45));
    const slide = -1.28 * fall * (1 - back);
    const cold = k01(f, 0.7, 1.05) * (1 - k01(f, 3.2, 3.7));
    const q: Quilt = { slide, tuck: smooth(win(f, 3.62, 3.98)) };
    const shiver = cold * Math.sin(t * 52);
    const tk = smooth(win(f, 3.55, 3.98));
    const foot = add3(mix3([0.2, FT[1], FT[2] - 0.06], IN, tk), [0.006 * shiver, 0.07 * Math.sin(Math.PI * tk), 0]);
    // the big hand: out, up, over him... then the hem, the foot, two pats
    const hem = quiltAt(0.9, 0.42, q, t), hemG: V3 = [hem[0] + 0.02, hem[1] + 0.09, hem[2]];
    const over: V3 = [0.42, 1.72, -0.18];
    const pats = f > 4.02 ? 0.09 * Math.abs(Math.sin((f - 4.02) * Math.PI / 0.27)) * (f < 4.56 ? 1 : 0) : 0;
    const footG = add3(foot, [0.1, 0.12, 0.13]);
    const P0: V3 = [0.95, 0.1, 0.35];
    let at: V3 = mix3(P0, [0.95, 1.0, 0.45], k01(f, 1.45, 1.95));
    at = mix3(at, over, k01(f, 1.85, 2.3));
    at = mix3(at, hemG, k01(f, 2.4, 2.74));
    at = mix3(at, footG, k01(f, 3.3, 3.58));
    at = mix3(at, [0.2, TOP + 0.4 + pats, 0.22], k01(f, 3.9, 4.05));
    at = mix3(at, [0.98, 0.45, 0.5], k01(f, 4.6, 5.1));
    const hang = k01(f, 2.35, 2.7);
    const teddyK = k01(f, 4.05, 4.62), let2 = k01(f, 4.62, 4.8);
    const ted: V3 = mix3(mix3([0.98, 0.0, 0.02], [0.92, 1.15, -0.35], k01(f, 3.75, 4.15)), [0.43, TOP + 0.02, -0.5], k01(f, 4.12, 4.6));
    const drop = smooth(win(f, 0.45, 0.85));
    const tedAt: V3 = f < 3.7 ? [lerp(0.5, 0.98, drop), lerp(TOP, 0.0, drop ** 2), lerp(-0.4, 0.02, drop)] : ted;
    const c = add3(PIP, [0.004 * shiver, 0, 0]);
    return {
      c: near(kcam([1.3, 1.92, 2.3], [0.17, 0.86, -0.15], 47)), mood: { moon: 1.25, day: 0, lamp: 0 }, expo: 1.7, motes: 1.4, bloom: 0.9, key2: [0.9, 1.9, 1.0],
      body: (
        <>
          <Actor t={t} a={{ who: "pip", at: [c[0], c[1] - P * BODY_Y, c[2]], spin: 0.14 + 0.1 * cold, scale: P, blinks: false, pose: { blink: 0, mouth: lerp(0.12, 0.3, cold), fear: 0, tilt: 0.16 - 0.1 * cold + 0.006 * shiver, pitch: REST - 0.06, squash: 1 + 0.02 * Math.sin(t * 2.4) - 0.05 * cold + 0.006 * shiver, handL: [lerp(-0.5, -0.16, cold), lerp(-0.25, -0.24, cold), lerp(0.34, 0.5, cold), 1], handR: [lerp(0.5, 0.18, cold), lerp(-0.25, -0.2, cold), lerp(0.36, 0.52, cold), 1] }, face: <PipLids k={1} /> }} />
          <BareLeg l={{ ...L0, curl: 0.8 * cold, knee: 0.1 * cold, ankle: add3(L0.ankle, [0.06 * cold + 0.006 * shiver, 0, -0.05 * cold]) }} />
          <BareLeg l={{ side: 1, ankle: foot, curl: 0.2 + 0.7 * cold, pitch: 0.35 * tk }} />
          <QuiltMesh t={t} q={q} />
          <Teddy at={tedAt} rot={[f < 3.7 ? -1.45 * drop : lerp(-0.4, -0.12, teddyK), lerp(0.4, 0.55, teddyK), f < 3.7 ? 0.5 * drop : 0]} />
          {f > 1.1 && <Beast t={t} at={[0.42, 0.2, -0.38]} spin={0.5} dark s={0.95} glow={1.5 * k01(f, 1.1, 1.25)} blink={Math.max(1 - k01(f, 1.12, 1.3), bump(f, 1.52, 1.68, 0.06, 0.06), bump(f, 4.7, 4.9, 0.07, 0.08))} look={[0.2, lerp(0.1, 0.8, k01(f, 1.7, 2.0))]} />}
          {f > 1.4 && <Hand t={t} p={{ at, up: add3(mix3(mix3([-0.1, 1, 0], [-0.75, 0.25, -0.5], k01(f, 1.9, 2.3)), [-0.92, -0.35, -0.12], hang)), face: mix3([-1, 0, -0.1], [-0.35, -0.92, 0], Math.max(k01(f, 1.95, 2.3), hang)), curl: lerp(lerp(0.12, 0.5, k01(f, 2.66, 2.8)), 0.25, k01(f, 3.3, 3.45)) + 0.2 * k01(f, 3.5, 3.62) * (1 - k01(f, 3.92, 4.0)), thumb: 0.4, spread: lerp(1.0, 0.35, k01(f, 2.4, 2.8)), elbow: [0.75, 0.12, 0.3], bow: [0.4, 0.5, 0.16] }} />}
          {f > 3.6 && <Hand t={t} p={{ at: add3(ted, [0.14, 0.26, 0.02], [0.12 * let2, 0.1 * let2, 0]), up: [-0.8, -0.5, 0.1], face: [-0.5, -0.8, 0], curl: 0.42 - 0.3 * let2, thumb: 0.45 - 0.3 * let2, elbow: [0.72, 0.1, -0.35], bow: [0.4, 0.4, 0], s: 0.95, flip: true }} />}
          {cold > 0.3 && [0, 1, 2].map((i) => { const u = (t * 0.9 + i / 3) % 1; return <Glow key={i} at={add3(W(c, [0, -0.12, 0.5], REST, 0.2), [0.12 * u, 0.12 * u, 0.3 * u])} s={0.1 + 0.3 * u} color="#cfe0ff" k={0.4 * cold * (1 - u)} />; })}
        </>
      ),
    };
  }
  /* ---------------- 7. every night ---------------- */
  if (t < COLD) {
    const n = Math.min(2, Math.floor((t - NEVER) / NG)), a = t - NEVER - n * NG;
    const tk = smooth(win(a, 0.02, 0.36)), q: Quilt = { tuck: smooth(win(a, 0.12, 0.38)) };
    const foot = add3(mix3([0.17, FT[1] + 0.03, FT[2] - 0.08], IN, tk), [0, 0.07 * Math.sin(Math.PI * tk), 0]);
    const pat = a > 0.38 ? 0.07 * Math.abs(Math.sin((a - 0.38) * Math.PI / 0.24)) : 0;
    const at = mix3(add3(foot, [0.1, 0.1, 0.13]), [0.19, TOP + 0.41 + pat, 0.22], k01(a, 0.28, 0.4));
    const cams: [V3, V3][] = [[[1.25, 1.8, 1.72], [0.1, 1.2, -0.12]], [[-0.95, 1.95, 1.8], [0.04, 1.2, -0.12]], [[0.75, 1.75, 1.95], [0.08, 1.2, -0.16]]];
    return {
      c: near(kcam(mix3(cams[n][0], add3(cams[n][0], [-0.06, -0.03, -0.08]), a / NG), cams[n][1], 46)), mood: { moon: 1.25, day: 0, lamp: 0 }, expo: 1.7, bloom: 0.9, key2: [0.7, 1.8, 0.8],
      body: (
        <Sleeper t={t} q={q} foot={{ side: 1, ankle: foot, curl: 0.4 * (1 - tk), pitch: 0.35 * tk }} hold={1} face={<PipLids k={1} />}
          pose={{ blink: 0, mouth: 0.14 + 0.05 * tk, tilt: [0.14, -0.12, 0.08][n], squash: 1 + 0.02 * Math.sin(t * 2.4), pitch: REST - 0.05 }}>
          <Hand t={t} p={{ at, up: [-0.88, -0.2, -0.3], face: [-0.2, -0.95, -0.12], curl: 0.3, thumb: 0.4, spread: 0.35, elbow: [0.8, 0.1, 0.55], bow: [0.45, 0.4, 0.1] }} />
          {n === 0 && <Trap at={[-0.12, TOP + 0.16, 0.16]} rot={[0.5, 0.2, 0]} arm={1} bow={1} s={1.1} />}
          {n === 1 && <Torch at={[-0.22, TOP + 0.13, 0.1]} to={[-0.4, TOP + 0.13, 0.6]} k={0} />}
          {n === 2 && [[0.2, 0.3], [0.44, 0.36]].map(([v0, v1], i) => <Tape key={i} t={t} q={q} v0={v0} v1={v1} k={1} w={0.1} />)}
          <Teddy at={[0.44, TOP + 0.02, -0.52]} rot={[-0.15, 0.4, 0]} />
        </Sleeper>
      ),
    };
  }
  /* ---------------- 8. he watches it back ---------------- */
  if (t < PAY) {
    const a = t - COLD, soft = k01(a, 0.25, 0.75), down = k01(t, PAY - 0.55, PAY - 0.35);
    const c: V3 = add3(PIP, [0, 0.02, 0.02]);
    const bk = bump(t, COLD + 0.95, COLD + 1.12, 0.06, 0.08);
    const scr = 0.85 + 0.15 * Math.sin(t * 19) * Math.sin(t * 7);
    const hold = (s: number): [number, number, number, number] => [s * 0.18 - 0.17, -0.41, 0.6, 1];
    const sc = W(c, [-0.17, -0.37, 0.62], REST);
    return {
      c: near(kcam(mix3([0.12, 1.42, 0.98], [0.06, 1.4, 0.76], glide(t, COLD, PAY, 0.5)), [0.01, 1.23, -0.5], 46)), shake: handheld(t, 0.006), mood: { moon: 0.75, day: 0, lamp: 0 }, expo: 1.25, focus: [0, 1.36, -0.4], range: 0.5, blur: 2.4, bloom: 0.8,
      body: (
        <>
          <Actor t={t} a={{ who: "pip", at: [c[0], c[1] - P * BODY_Y, c[2]], spin: 0.03, scale: P, blinks: false, pose: { fear: lerp(0.85, 0.42, soft), mouth: lerp(0.35, 0.02 + 0.03 * Math.sin(t * 21) * soft, soft), lookX: lerp(0.06 * Math.sin(t * 9), 0.85, down), lookY: lerp(-0.7, -0.75, down), blink: 0, tilt: 0.1 * soft, squash: 1 + 0.03 * bump(t, COLD + 0.5, COLD + 1.3, 0.35, 0.4), handL: hold(-1), handR: hold(1) },
            face: <><PipLids k={bk} /><Tears t={t} k={k01(a, 0.35, 0.8) * (1 - bk)} /></> }} />
          <QuiltMesh t={t} q={{ legs: 0, down: 0.4 }} />
          <group position={sc} rotation={[-0.35, 0.3, 0.08]} scale={0.85}><mesh castShadow><boxGeometry args={[0.26, 0.17, 0.05]} /><meshStandardMaterial color="#d9cdb4" roughness={0.6} /></mesh><mesh position={[-0.03, -0.005, 0.05]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.058, 0.064, 0.07, 32]} /><meshStandardMaterial color="#4a4e5e" roughness={0.5} /></mesh><mesh position={[-0.03, -0.005, 0.0865]}><circleGeometry args={[0.042, 32]} /><meshStandardMaterial color="#0c1830" roughness={0.35} emissive="#1b3f7a" emissiveIntensity={0.5} /></mesh><mesh position={[0, 0, -0.027]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.23, 0.14]} /><meshBasicMaterial color={new THREE.Color(1.2 * scr, 1.6 * scr, 1.35 * scr)} /></mesh><mesh position={[0.09, 0.055, 0.027]}><circleGeometry args={[0.007, 12]} /><meshBasicMaterial color={new THREE.Color(2.4, 0.15, 0.12)} /></mesh></group>
          <pointLight position={[sc[0], sc[1] + 0.2, sc[2] - 0.02]} color="#bfffe0" intensity={0.17 * scr} distance={1.6} decay={1.5} />
        </>
      ),
    };
  }
  /* ---------------- 9. tonight ---------------- */
  const lampOn = t < OFF ? 1 : 0.0;
  const mood: Mood = { moon: 0.55 + 0.45 * (1 - lampOn), day: 0, lamp: lampOn, face: 0.55 };
  const spin = 0.98, pc = add3(PIP, [0.2, 0, 0.12]);
  if (t < CLOSE) {
    const a = t - PAY, low = smooth(win(t, LOWER, LOWER + 0.75)), let1 = k01(t, LOWER + 0.72, LOWER + 0.86), pull = k01(t, LOWER + 0.8, LOWER + 1.2);
    const hang = k01(t, HANG - 0.05, HANG + 0.5);
    const G0: V3 = [0.87, 1.14, -0.3], G1: V3 = [0.89, 0.88, -0.24], G2: V3 = [0.88, 1.02, -0.26], G3: V3 = [0.93, 0.76, -0.24];
    let g = mix3(G0, G1, low); g = mix3(g, G2, k01(t, LOWER + 0.85, LOWER + 1.1)); g = mix3(g, G3, hang);
    g = add3(g, [0.004 * Math.sin(t * 30) * hang, 0, 0.006 * Math.sin(t * 23) * hang]);
    const bl: V3 = mix3(mix3(add3(g, [0.02, -0.05, 0]), [0.9, 0.62, -0.24], let1), [0.42, 0.18, -0.24], pull);
    const pitch = -0.1 + 0.1 * low, h = B(pc, g, pitch, spin, -0.12);
    const scared = lerp(0.35, 0.55, hang);
    return {
      c: near(kcam(mix3([2.42, 1.36, 0.82], [2.2, 1.2, 0.62], glide(t, PAY, CLOSE, 0.5)), [0.36, 0.92, -0.44], 45)), shake: handheld(t, 0.008), mood, expo: 1.05, bloom: 0.75, key2: [1.35, 1.6, 0.45],
      body: (
        <>
          <Actor t={t} a={{ who: "pip", at: [pc[0], pc[1] - P * BODY_Y, pc[2]], spin, scale: P, blinks: false, pose: { pitch, tilt: -0.12, fear: scared, mouth: lerp(0.12, 0.05, hang), lookX: lerp(0.35, -0.55, bump(t, HANG + 0.3, CLOSE + 1, 0.14, 0.1)), lookY: lerp(-0.85, 0.1, bump(t, HANG + 0.3, CLOSE + 1, 0.14, 0.1)), blink: 0, handR: [h[0], h[1], h[2], 1], handL: [-0.4, -0.3, 0.42, 1] }, face: <PipLids k={Math.max(bump(a, 0.3, 0.44, 0.05, 0.05), bump(t, HANG + 0.25, HANG + 0.4, 0.05, 0.06))} /> }} />
          <QuiltMesh t={t} q={{ tuck: 1, slide: 0.0, down: 0.12 }} />
          {pull < 0.98 && <SmallBlanket t={t} top={bl} bunch={0.6 - 0.2 * low} swing={0.5 * Math.sin(t * 3) - 3 * pull} h={0.52 * (1 - 0.55 * pull)} w={0.5 * (1 - 0.3 * pull)} />}
          {t > LOWER + 0.5 && <Hand t={t} lit p={{ at: mix3(mix3([0.55, 0.12, -0.2], [0.92, 0.2, -0.2], k01(t, LOWER + 0.5, LOWER + 0.8)), [0.35, 0.12, -0.24], pull), up: [0.5, 0.75, 0], face: [-0.6, 0.3, -0.5], curl: 0.2 + 0.4 * k01(t, LOWER + 0.72, LOWER + 0.85), elbow: [0.1, 0.1, -0.3], s: 0.9 }} />}
          <Teddy at={[-0.36, TOP + 0.03, -0.45]} rot={[-0.1, 0.7, 0]} />
        </>
      ),
    };
  }
  if (t < WIDE) {
    /* the finger */
    const a = t - TOUCH, rise = smooth(win(t, CLOSE - 0.15, TOUCH - 0.3)), shy = bump(t, TOUCH - 0.42, TOUCH - 0.02, 0.14, 0.16), touch = k01(t, TOUCH - 0.14, TOUCH + 0.04);
    // the other fingers open first, then his glove sinks into the palm, then they close, slowly
    const open = smooth(win(t, TOUCH + 0.12, TOUCH + 0.46)), wrap = smooth(win(t, TOUCH + 0.34, TOUCH + 0.86)), shut = smooth(win(t, TOUCH + 0.68, TOUCH + 1.16));
    const fin = (held: number, end: number) => lerp(lerp(held, 0.0, open), end, shut);
    const g: V3 = add3([0.93, 0.76, -0.24], [0.004 * Math.sin(t * 30) * (1 - touch), 0.035 * hit(a, 0.35) - 0.03 * wrap + 0.004 * Math.sin(t * 2.4), 0]);
    const h = B(pc, g, 0, spin, -0.12);
    const loc = mix3(mix3([0.1, 0.78, 0.02], [0.1, 0.47 + 0.05 * shy, 0.015], rise), [0.09, 0.41, 0.02], touch);
    return {
      c: near(kcam(mix3([2.3, 1.06, 0.66], [2.06, 1.0, 0.48], glide(t, CLOSE, WIDE, 0.4)), [0.76, 0.9, -0.29], 37)), shake: handheld(t, 0.004), mood, expo: 1.05, focus: [0.95, 0.72, -0.2], range: 0.34, blur: 3.4, bloom: 0.8, motes: 1.4, key2: [1.6, 1.1, 0.55],
      body: (
        <>
          <Actor t={t} a={{ who: "pip", at: [pc[0], pc[1] - P * BODY_Y, pc[2]], spin, scale: P, blinks: false, pose: { tilt: -0.12, fear: 0.45 * (1 - k01(t, TOUCH + 0.25, TOUCH + 0.6)), mouth: 0.05 + 0.3 * wrap, lookX: 0.35, lookY: -0.85, blink: 0, handR: [h[0], h[1], h[2], 1], handL: [-0.4, -0.3, 0.42, 1] }, face: <PipLids k={bump(t, TOUCH + 0.62, TOUCH + 0.8, 0.07, 0.09)} /> }} />
          <QuiltMesh t={t} q={{ tuck: 1, down: 0.12 }} />
          <Hand t={t} lit p={holding(g, mix3(loc, HELD, wrap), [fin(0.03, 0.5), fin(0.72, 0.4), fin(0.85, 0.46)], lerp(lerp(0.5, 0.1, open), 0.42, shut))} />
        </>
      ),
    };
  }
  /* ---------------- 10. hold ---------------- */
  const zz = k01(t, WIDE + 0.2, WIDE + 1.1), br = Math.sin(t * 2.3);
  const g: V3 = [0.93, 0.73 + 0.006 * br, -0.24], h = B(pc, g, -0.06, spin, -0.2);
  return {
    c: near(kcam(mix3([3.0, 1.08, 0.98], [2.78, 1.02, 0.86], glide(t, WIDE, DUR, 0.3)), [0.36, 0.76, -0.24], 44)), shake: handheld(t, 0.006), mood, expo: 1.08, bloom: 0.8, motes: 1.6, key2: [1.6, 1.3, 0.7],
    body: (
      <>
        <Actor t={t} a={{ who: "pip", at: [pc[0], pc[1] - P * BODY_Y, pc[2]], spin, scale: P, blinks: false, pose: { pitch: -0.06, tilt: -0.2, mouth: 0.42, lookX: 0.2, lookY: -0.6 + 0.3 * zz, blink: 0, squash: 1 + 0.018 * br, handR: [h[0], h[1], h[2], 1], handL: [-0.36, -0.28, 0.44, 1] }, face: <PipLids k={zz} /> }} />
        <QuiltMesh t={t} q={{ tuck: 1, down: 0.12 }} />
        <Teddy at={[-0.36, TOP + 0.03, -0.45]} rot={[-0.1, 0.7, 0]} />
        <Beast t={t} s={0.95} at={[0.52, 0.255 + 0.006 * Math.sin(t * 2.3 + 1), 0.04]} spin={1.05} tilt={-0.08} shawl={1} smile={1} shy={0.35} look={[lerp(0.55, 0.2, k01(t, WIDE + 0.6, WIDE + 0.85)), lerp(0.75, 0.15, k01(t, WIDE + 0.6, WIDE + 0.85))]} blink={Math.max(bump(t, WIDE + 0.55, WIDE + 0.75, 0.07, 0.08), 0.92 * k01(t, WIDE + 1.2, WIDE + 1.7) * (t < OFF ? 1 : 1))} glow={0.05} />
        <pointLight position={[1.45, 0.4, 0.5]} color="#ffb878" intensity={1.0 * lampOn} distance={2.2} decay={1.4} />
        <Hand t={t} lit p={holding(g, HELD, [0.5, 0.4, 0.46], 0.42)} />
      </>
    ),
  };
};
/** wet eyes: a rim of tears that catches the light, then one that lets go */
const Tears: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const u = clamp01((t - (COLD + 0.9)) / 0.7), y = 0.02 - 0.3 * u * u, x = 0.24;
  return (
    <>
      {[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={shine} position={[s * 0.15 - 0.045, 0.165, 0.487 - 0.004 * s]} scale={[0.02 * k + 0.0001, 0.026 * k + 0.0001, 0.006]} />)}
      {u > 0 && <mesh geometry={BALL} material={wet} position={[x, y, Math.sqrt(Math.max(0.01, 1 - (x / 0.5) ** 2 - (y / 0.46) ** 2)) * 0.485]} scale={[0.02, 0.03 * Math.min(1, u * 5) + 0.001, 0.016]} />}
    </>
  );
};
const shine = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 });
const slat = new THREE.MeshStandardMaterial({ color: "#4a2a18", roughness: 0.9 });
const wet = new THREE.MeshPhysicalMaterial({ color: "#dff3ff", roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.72, emissive: "#9fd8ff", emissiveIntensity: 0.25 });

export const footage = (t: number) => t >= TAPEON && t < COLD;
export const UnderScene: React.FC<{ t: number }> = ({ t }) => {
  const s = shot(t);
  return (
    <>
      <CameraRig c={s.c} shake={s.shake} />
      <Exposure value={s.expo} />
      <Bedroom t={t} m={s.mood} motes={s.motes ?? 1} key2={s.key2}>{s.body}</Bedroom>
      <Look bloom={s.bloom ?? 0.6} threshold={0.95} ao={1.3} aoRadius={0.35} focus={s.focus} range={s.range} blur={s.blur} />
    </>
  );
};
void [hash, HW, PZ];
