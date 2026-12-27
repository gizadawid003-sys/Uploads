/* "The sun went out. Everyone got one match." Shot by shot; every hand, foot and flame is placed in world space so that nothing slides across a cut. */
import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Exposure } from "../core/rig";
import { V3, clamp01, easeOut, hash, lerp, lerpV, smooth } from "../kit";
import { Look } from "../kit/look";
import { add3, dart, glide, handheld, hit, ring, spring01, windup, wobble } from "../kit/motion";
import type { Bod } from "../float/people";
import { Crowd, Folk, FOLK_SPEED, Halo, Hugger, Lemon, LemonHat, Match, Moth, cupAt, cupFlameAt, flameLight, folkFlame, huggerFlame, lemonFlame, lemonHatAt, matchTip, mothMouth } from "./cast";
import { Face, Hero, STAND, dusk, acting, eyesAt, into, lookAt, out } from "./hero";
import { BURNT, CAKE, CHOOSE, DAY, DOWN, DROPS, DUR, FIRE, GLOW, GO, GRAB, GUST, HID, HID2, HID3, INHALE, KID, LATE, LIGHT, MAN, OFFER, PATCH as SPREAD, PLAN, PUFF, RIVER, SNIFF, STRIKE, TICK, TOP, TOUCH, UPALL, WIDE, WINDOWS } from "./timeline";
import { BED1, Bedroom1, CELL, Canopy, Cell, Chalk, Country, Gust, Hill, Ladder, PATCH, Parachutes, SAFE1, SUN, Safe, Sky, Sun, Village, bulb, chalkTip, chuteAt, dayLevel, groundY, ladderAt } from "./world";

/* ---------------- tools ---------------- */
const k01 = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const lin = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const PI = Math.PI;
type CamK = { pos: V3; look: V3; fov: number; roll?: number };
/** smooth through every key, no dead stops */
const curve = (t: number, K: number[][]): number[] => {
  if (t <= K[0][0]) return K[0].slice(1); const n = K.length - 1; if (t >= K[n][0]) return K[n].slice(1);
  let i = 0; while (t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[Math.max(0, i - 1)], q = K[Math.min(n, i + 2)], h = b[0] - a[0], u = (t - a[0]) / h;
  return a.slice(1).map((_, j) => { const d = j + 1, m0 = ((b[d] - p[d]) / (b[0] - p[0] || 1)) * h, m1 = ((q[d] - a[d]) / (q[0] - a[0] || 1)) * h; const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[d] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * b[d] + (u3 - u2) * m1; });
};
/** camera keys: [t, x, y, z, look x, y, z, fov, roll] */
const camK = (t: number, K: number[][]): CamK => { const q = curve(t, K); return { pos: [q[0], q[1], q[2]], look: [q[3], q[4], q[5]], fov: q[6], roll: q[7] ?? 0 }; };
const Rig: React.FC<{ c: CamK; shake?: V3 }> = ({ c, shake: s = [0, 0, 0] }) => { const cam = useThree((x) => x.camera) as THREE.PerspectiveCamera; useLayoutEffect(() => { cam.position.set(c.pos[0] + s[0], c.pos[1] + s[1], c.pos[2] + s[2]); cam.up.set(0, 1, 0); cam.lookAt(c.look[0] + s[0] * 0.6, c.look[1] + s[1] * 0.6, c.look[2]); cam.rotateZ(c.roll ?? 0); cam.fov = c.fov; cam.near = 0.05; cam.far = 2400; cam.updateProjectionMatrix(); }); return null; };
/** one size of match for the whole film */
const MS = 1.3;
/** Euler that points the match (its own +y) along d */
const rotTo = (d: V3): V3 => { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize())); return [e.x, e.y, e.z]; };
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const mixV = lerpV;
/** the match whose tip has to be at `tip`, pointing along `dir` */
const byTip = (tip: V3, dir: V3, burn: number) => { const rot = rotTo(dir), at = sub(tip, matchTip([0, 0, 0], rot, burn, MS)); return { at, rot, tip }; };
/** the match held in a glove at `hand`; `palm` = which way the palm looks */
const byHand = (hand: V3, dir: V3, burn: number, palm: V3 = [0, 0, 1]) => { const rot = rotTo(dir), at = add3(hand, mul(palm, 0.068)); return { at, rot, tip: matchTip(at, rot, burn, MS) }; };
const FL: React.FC<{ t: number; at: V3; k: number; dist?: number; color?: string }> = ({ t, at, k, dist, color = "#ffa858" }) => { const f = flameLight(t, k); return k > 0.01 ? <pointLight position={at} color={color} intensity={f.intensity} distance={dist ?? f.distance} decay={f.decay} /> : null; };
/** sideways jump on a parabola between two points */
const hopV = (a: V3, b: V3, u: number, h: number): V3 => { const p = lerpV(a, b, u); return [p[0], p[1] + h * 4 * u * (1 - u), p[2]]; };

/* ================================================================ 1. THE SUN GOES OUT (0 to 2.6) ================================================================ */
const PARTY: V3 = [-1.28, 0, -2.75];
const Hook: React.FC<{ t: number }> = ({ t }) => {
  const tick = t - TICK, day = bulb(tick), gone = k01(t, 0.95, 1.12), up1 = k01(t, 1.12, 1.24), a = t - DROPS;
  // he basks; the gust pushes him; the light goes and he does not move a muscle; then it sinks in
  const gust = hit(Math.max(0, t - 0.02), 0.6) * k01(t, -0.1, 0.12), live = 1 - k01(t, 0.44, 0.5) + k01(t, 0.95, 1.1), catchA = t - GRAB, sq = 1 + 0.03 * Math.sin(t * 13) * (1 - k01(t, 0.4, 0.46)) - 0.06 * hit(Math.max(0, t - 0.97), 0.3) * k01(t, 0.95, 0.99) + (catchA > 0 ? -0.13 * ring(catchA, 3.4, 5) : 0.05 * k01(t, 1.5, 1.93)) + 0.1 * ring(t - 2.36, 3.2, 6);
  const idea = t > 2.36 ? 0.1 * Math.abs(ring(t - 2.36, 1.9, 5)) : 0;
  const ry = lerp(lerp(0.2, -0.02, gone), lerp(0.16, 0.05, k01(t, 1.95, 2.1)), up1), b: Bod = { c: [0.02 + 0.06 * gust, STAND * sq + idea - 0.03 * gone * (1 - up1), 0], k: 1, ry, rx: lerp(lerp(-0.2, 0.03, gone), lerp(-0.2, 0, k01(t, 1.96, 2.06)) - 0.14 * k01(t, 2.2, 2.3), up1), rz: -0.1 * gust + 0.015 * Math.sin(t * 2.2) * live };
  const chute = chuteAt(0, a), mAt: V3 = [chute[0], chute[1] - 0.55, chute[2]], drop = k01(t, GRAB + 0.02, GRAB + 0.16);
  const hold: V3 = [0.3, 0.6 + 0.02 * Math.sin(t * 5) + idea + 0.03 * k01(t, 2.36, 2.44), 0.56], hand = lerpV([mAt[0], mAt[1], mAt[2] - 0.05], hold, drop), reach = k01(t, 1.35, 1.9);
  const sky = (s: number): V3 => [s * 0.62 + 0.02 * Math.sin(t * 9 + s) * live, 1.36 + 0.05 * Math.sin(t * 11 + s) * live, 0.24], down = (s: number): V3 => [s * 0.56, 0.42, 0.18];
  const R = t < GRAB ? lerpV(lerpV(sky(1), down(1), easeOut(lin(t, 0.98, 1.2))), [mAt[0] + 0.03, mAt[1] - 0.12 - 0.35 * (1 - reach), mAt[2] - 0.04], reach) : hand, L = t < GRAB ? lerpV(lerpV(sky(-1), down(-1), easeOut(lin(t, 1.0, 1.24))), [mAt[0] - 0.17, mAt[1] - 0.14 - 0.35 * (1 - reach), mAt[2] - 0.02], reach) : lerpV([hand[0] - 0.17, hand[1] - 0.05, hand[2]], [-0.22, 0.58 + idea + 0.05 * k01(t, 2.36, 2.44), 0.5], k01(t, 2.0, 2.2));
  const m = byHand(R, [0.06 + 0.1 * (1 - drop), 1, 0.12], 0), eyeUp: [number, number] = [0.12, 1], toM = lookAt(t < GRAB ? mAt : m.tip, b, sq);
  const grin: Face = { smile: 1, open: 0.85, up: 0.55, low: 0.35, look: eyeUp, wide: 1.04 };
  const f = acting(t, [
    [0, grin], [0.5, { ...grin, low: 0, wide: 1.1, up: 0.9, pupil: 0.86 }, 0.08], [0.95, { smile: -0.15, open: 0.05, up: 0.75, worry: 0.55, look: [0, 0.95], wide: 1.12, pupil: 0.8 }, 0.17], [1.12, { smile: -0.3, open: 0.32, oh: 0.8, up: 1, worry: 0.6, look: [clamp01(toM[0]), 1], wide: 1.14, pupil: 0.86 }, 0.12],
    [1.5, { smile: 0.2, open: 0.3, oh: 0.35, up: 0.8, worry: 0.25, look: toM, wide: 1.1 }, 0.2], [GRAB + 0.02, { smile: 0.35, open: 0.12, up: 0.5, worry: 0.2, look: toM, wide: 1.06 }, 0.1], [2.2, { smile: 0.35, open: 0.1, up: 0.7, quirk: 0.7, look: [0, 1], wide: 1.06 }, 0.09], [2.36, { smile: 1, open: 0.62, up: 1, worry: -0.25, look: [0.1, 0.55], wide: 1.16, pupil: 1.16, low: 0.12 }, 0.08], [2.5, { smile: 1, open: 0.5, up: 0.7, worry: -0.5, look: [0, 0.05], wide: 1.08, pupil: 1.1, low: 0.3 }, 0.08],
  ]);
  const bk = Math.max(hit(Math.abs(t - 0.74) * 2, 0.13), hit(Math.abs(t - 0.87) * 2, 0.13), hit(Math.abs(t - 2.1) * 2, 0.12));
  const cam = camK(t, [
    [0, 0.2, 0.5, 2.78, 0.03, 1.0, 0, 50, 0.02], [0.45, 0.13, 0.55, 2.5, 0.02, 1.0, 0, 50, 0.005], [0.95, 0.05, 0.62, 2.12, 0.0, 0.99, 0, 50, -0.01], [1.42, -0.32, 0.42, 3.35, 0.05, 1.42, 0, 57, -0.04], [1.9, -0.12, 0.62, 3.0, 0.1, 1.3, 0, 54, -0.01], [2.25, 0.16, 0.86, 2.25, 0.05, 1.02, 0, 48, 0.01], [2.6, 0.2, 0.9, 1.72, 0.06, 0.98, 0, 48, 0.02],
  ]);
  const blew = t < 0.5, pm: V3 = [PARTY[0] + 0.62, 0.3, PARTY[2] + 0.36];
  return <>
    <Rig c={cam} shake={add3(handheld(t, 0.012), [0, 0.02 * ring(catchA, 7, 9), 0])} />
    <Village t={t} day={day} lit={1} tick={tick} sunK={1.2} sunUp={2.6} party={PARTY}>
      <Hero t={t} b={b} f={{ ...f, blink: bk }} squash={sq} L={L} R={R} fL={[-0.2, idea * 0.7, 0.04]} fR={[0.2, idea * 0.7, 0.04]} leaf={[0, -0.5 * gust + 0.25 * gone]} whip={gust * 1.2 + 0.1 * live} blinks={false} />
      {t >= GRAB && <><Match t={t} at={m.at} rot={m.rot} s={MS} /><Canopy at={add3(m.at, [0, -0.02 - 0.6 * k01(t, GRAB + 0.02, GRAB + 0.32), -0.05])} rot={[-1.9 * k01(t, GRAB, GRAB + 0.26), 0, 0.5 * k01(t, GRAB, GRAB + 0.3)]} s={mul([1 + 0.2 * k01(t, GRAB, GRAB + 0.1), 1 - 0.75 * k01(t, GRAB, GRAB + 0.25), 1], Math.max(0.001, 1 - k01(t, GRAB + 0.16, GRAB + 0.4)))} /></>}
      <Parachutes t={t} a={a} n={30} skip={t >= GRAB ? 0 : -1} />
      <Moth t={t} at={pm} ry={-2.0 + 0.9 * k01(t, 0.7, 0.95)} hold={0} smile={blew ? 0.7 : -0.2} awe={blew ? 0.3 : 1} look={blew ? [0, 0.1] : [0.2, 1]} up={blew ? 0.5 : 0} s={0.95} />
      <mesh position={[pm[0], 0.15, pm[2]]} castShadow><cylinderGeometry args={[0.14, 0.17, 0.3, 14]} /><meshStandardMaterial color="#e8a04a" roughness={0.8} /></mesh>
      <Gust t={t} a={t - GUST + 0.24} from={[-1.05, 0.62, -1.4]} to={[1.5, 1.95, 0.75]} w={0.7} k={0.9} day={day} n={150} />
    </Village>
    {day < 0.6 && <pointLight position={[0.35, 1.25, 1.9]} color="#a9bcff" intensity={1.5 * (1 - day)} distance={4} decay={1.5} />}
  </>;
};

/* ================================================================ 2. THE PLAN (2.6 to 4.6) ================================================================ */
const CQ = 0.56, chalkW = (k: number): V3 => { const p = chalkTip(k); return [p[0] * CQ - 0.16, p[1] * CQ + 0.06, p[2] * CQ]; };
const planK = (t: number) => curve(t, [[2.6, 0], [2.8, 0.07], [3.04, 0.17], [3.3, 0.3], [3.44, 0.46], [3.6, 0.67], [3.74, 0.75], [3.86, 0.76], [4.2, 0.87], [4.44, 0.965], [4.5, 1]])[0];
const Plan: React.FC<{ t: number }> = ({ t }) => {
  const k = clamp01(planK(t)), p = chalkW(k), turn = k01(t, 3.62, 3.86), tap = t - 4.5, jump = 0.28 * Math.sin(PI * lin(t, 4.18, 4.5)), sq = 1 - 0.1 * hit(Math.abs(t - 4.14) * 1.6, 0.14) - 0.14 * hit(Math.max(0, tap), 0.2) * (tap > 0 ? 1 : 0) + 0.02 * Math.sin(t * 21) * (1 - turn);
  const bx = lerp(clamp01((p[0] + 0.62) / 0.8) * 0.26 + 0.2, 0.5, turn), b: Bod = { c: [bx + 0.02 * Math.sin(t * 17) * (1 - turn), STAND * sq + jump, lerp(0.52, 0.56, turn)], k: 1, ry: lerp(-1.3, -0.26, turn) + 0.06 * Math.sin(t * 6), rx: lerp(0.08, -0.05, turn), rz: lerp(0.05, 0.1, turn) * Math.sin(t * 4 + 1) + 0.06 * turn };
  const done = k01(t, 4.44, 4.5), hand: V3 = add3(p, [0.045, -0.05, 0.07]), slap: V3 = [chalkW(0.8)[0] - 0.02, 1.56, 0.1 + 0.14 * Math.sin(PI * lin(t, 4.42, 4.5))], L = lerpV(hand, slap, done);
  const R: V3 = turn < 0.5 ? [bx + 0.18, 0.62, 0.98] : [bx + 0.42, 0.62 + 0.05 * Math.sin(t * 9), 0.72];
  const f = acting(t, [
    [0, { smile: 0.7, open: 0.2, side: 0.5, worry: -0.5, look: lookAt(p, b, sq), lids: 0.2 }], [3.62, { smile: 1, open: 0.45, up: 0.6, quirk: 0.9, look: [-0.1, 0.05], low: 0.3, wide: 1.05 }, 0.14], [4.16, { smile: 1, open: 0.7, up: 1, look: [-0.5, 0.8], wide: 1.12 }, 0.1], [4.5, { smile: 1, open: 0.95, up: 0.8, worry: -0.3, look: [0, 0], low: 0.45, wide: 1.06 }, 0.06],
  ]);
  const cam = camK(t, [[2.6, -0.42, 0.52, 1.25, -0.42, 0.46, 0, 50, 0.03], [3.0, -0.3, 0.7, 1.75, -0.24, 0.62, 0, 50, 0.02], [3.55, 0.05, 0.86, 3.15, 0.12, 0.84, 0, 50, -0.01], [4.1, 0.24, 0.9, 3.25, 0.17, 0.86, 0, 49, -0.02], [4.6, 0.12, 0.88, 2.95, 0.18, 0.9, 0, 50, 0.0]]);
  return <>
    <Rig c={cam} shake={add3(handheld(t, 0.012), [0, 0.03 * ring(tap, 8, 9), 0])} />
    <group position={[-0.16, 0.06, 0]} scale={CQ}><Chalk k={k} t={t} lights={false} /></group>
    <Night at={[0, 0.9, 0.3]} size={2.4} /><pointLight position={[0.9, 1.7, 2.0]} color="#b7c4ff" intensity={2.2} distance={6} decay={1.4} />
    <mesh rotation={[-PI / 2, 0, 0]} receiveShadow position={[0, 0, 1.4]}><planeGeometry args={[8, 6]} /><meshStandardMaterial color="#6f7a9c" roughness={0.95} /></mesh>
    <mesh position={add3(L, [-0.045, 0.045, -0.05])} rotation={[0.9, 0, 0.6]}><cylinderGeometry args={[0.018, 0.018, 0.12, 10]} /><meshStandardMaterial color="#f4f0e4" roughness={0.9} /></mesh>
    <Hero t={t} b={b} f={f} squash={sq} L={L} R={R} fL={[bx - 0.2, jump * 0.9, lerp(0.42, 0.55, turn)]} fR={[bx + 0.2, jump * 0.9, 0.62]} leaf={[0, 0.3 * ring(tap, 5, 6)]} whip={0.12} />
    <Match t={t} at={add3(R, [0, 0.0, 0.07])} rot={rotTo([0.2, 1, 0.25])} s={MS} />
  </>;
};
/** the moonlight of the sets, for places that have none of their own */
const Night: React.FC<{ at: V3; size?: number }> = ({ at, size = 4 }) => <><hemisphereLight args={["#7f92ff", "#6a4ac0", 1.5]} /><directionalLight position={[at[0] - 4, at[1] + 7, at[2] + 5]} color="#b4c4ff" intensity={1.9} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-size} shadow-camera-right={size} shadow-camera-top={size} shadow-camera-bottom={-size} shadow-bias={-0.0008} /><directionalLight position={[3, 5, -4]} color="#8a6cff" intensity={1.1} /></>;

/* ================================================================ 3. OFF HE GOES, WITH A LADDER (4.6 to 5.15) ================================================================ */
const Go: React.FC<{ t: number }> = ({ t }) => {
  const a = t - GO, u = a / 0.55, x = lerp(-1.15, 1.05, glide(a, 0, 0.55, 0.2)), z = lerp(-1.3, 0.75, u), st = a * 21, duck = k01(t, GO + 0.13, GO + 0.21) * (1 - k01(t, GO + 0.36, GO + 0.46)), yaw = lerp(0.35, 2.15, smooth(a / 0.5)), sq = 1 - 0.07 * Math.max(0, -Math.cos(2 * st));
  const b: Bod = { c: [x, STAND * sq + 0.07 * (0.5 + 0.5 * Math.cos(2 * st)), z], k: 1, ry: 0.55, rx: 0.2, rz: -0.06 }, sh = out([-0.02, 0.98, 0.02], b, sq);
  const f: Face = { smile: 1, open: 0.8, up: 0.5, worry: -0.6, look: [0.1, 0.35], low: 0.25, wide: 1.06 };
  const cam = camK(t, [[GO, -0.4, 0.95, 3.5, -0.55, 0.5, -0.6, 55, 0.05], [GO + 0.55, 0.3, 0.85, 3.3, 0.4, 0.55, 0, 57, -0.05]]);
  return <>
    <Rig c={cam} shake={handheld(t, 0.03, 0.4)} />
    <Village t={t} day={0} lit={0} sunK={1.2} sunUp={2.6} party={PARTY}>
      <Hero t={t} b={b} f={f} squash={sq} run={1} stride={st} L={out([-0.4, 0.84, 0.1], b, sq)} R={out([0.42, 0.84, 0.1], b, sq)} whip={0.8} />
      <group position={sh} rotation={[0.05 * Math.sin(st), yaw, 0]}><group rotation={[0, 0, 0.95]}><Ladder at={[0, 0, -1.75]} rx={PI / 2} open={0} /></group></group>
      <group position={[-0.35, 0, 0.95]} scale={[1 + 0.16 * duck, 1 - 0.42 * duck, 1 + 0.16 * duck]}><Folk t={t} i={6} at={[0, 0, 0]} ry={0.5} hold={0.5} lit={0} awe={k01(t, GO + 0.08, GO + 0.14)} look={[0.5, 0.6]} burn={0} smile={0} /></group>
    </Village>
  </>;
};

/* ================================================================ 4. EVERYONE ELSE HIDES THEIRS (5.15 to 7.35) ================================================================ */
const Hid1: React.FC<{ t: number }> = ({ t }) => {
  const a = t - HID, bounce = 0.16 * Math.abs(ring(a + 0.09, 2.4, 6)), nuz = k01(t, HID + 0.24, HID + 0.36);
  const cam = camK(t, [[HID, 0.12, 1.45, 1.85, 0.04, 1.08, -0.5, 45, 0.02], [HID + 0.6, 0.02, 1.35, 1.4, 0.03, 1.1, -0.5, 43, -0.01]]);
  return <><Rig c={cam} shake={handheld(t, 0.01)} />
    <Bedroom1 t={t} glint={null}><Hugger t={t} at={add3(BED1.seat, [0, bounce - 0.02, 0.05])} rz={0.1 * nuz + 0.06 * ring(a, 2.2, 5)} hug={1} wake={1 - 0.98 * k01(t, HID + 0.26, HID + 0.34)} look={[t < HID + 0.14 ? 0.7 : -0.7, 0.1]} smile={lerp(-0.2, 1, nuz)} s={1.08} /><pointLight position={[0.3, 1.7, 1.2]} color="#b9c6ff" intensity={1.7} distance={5} decay={1.4} /></Bedroom1></>;
};
const Hid2: React.FC<{ t: number }> = ({ t }) => {
  const door = 1 - 0.72 * k01(t, HID2 + 0.1, HID2 + 0.3) - 0.28 * easeOut(lin(t, HID2 + 0.3, HID2 + 0.44)), clunk = ring(t - HID2 - 0.45, 9, 11);
  const cam = camK(t, [[HID2, 0.2, 1.05, 2.35, 0.0, 0.88, 0, 46, -0.02], [HID2 + 0.65, 0.05, 1.12, 2.95, -0.02, 1.0, 0, 46, 0.01]]);
  return <><Rig c={cam} shake={add3(handheld(t, 0.01), [0.02 * clunk, 0.03 * clunk, 0])} />
    <Safe t={t} door={door} spin={-9 * lin(t, HID2 + 0.2, HID2 + 0.47)} glint={null}>
      <Folk t={t} i={5} at={add3(SAFE1.seat, [0, 0, 0.14])} s={1.5} hold={0.5} lit={0} burn={0} awe={0.4} look={[dart(t + 3, 2, 0.16)[0] > 0 ? 1 : -1, 0]} smile={-0.4} />
      <pointLight position={[0.35, 1.5, 1.5]} color="#b9c6ff" intensity={2.4} distance={5} decay={1.3} />
    </Safe></>;
};
const Hid3: React.FC<{ t: number }> = ({ t }) => {
  const a = t - HID3, eyes: [number, number] = a < 0.2 ? [-1, 0] : a < 0.4 ? [1, 0] : a < 0.56 ? [-1, 0.1] : a < 0.7 ? [0.9, 0.1] : [0, 0], jerk = ring(a - 0.3, 8, 8), cam = camK(t, [[HID3, 0.1, 1.05, 2.9, -0.02, 1.02, 0, 46, 0.02], [HID3 + 0.35, -0.02, 1.0, 2.35, -0.08, 0.94, 0, 45, 0], [HID3 + 0.95, -0.1, 0.96, 1.95, -0.1, 0.9, 0, 43, -0.015]]);
  return <><Rig c={cam} shake={add3(handheld(t, 0.01), [0.012 * jerk, 0.02 * jerk, 0])} />
    <Cell t={t} rattle={0.25 * hit(Math.max(0, a - 0.3), 0.4) * (a > 0.3 ? 1 : 0)} glint={null}>
      <Lemon t={t} at={add3(CELL.seat, [0.03, 0, 0.0])} ry={0.42} locks={7} hold={0.56} lit={0} burn={0} look={eyes} smile={a > 0.72 ? 0.9 : 0} shock={0.35 * hit(Math.max(0, a - 0.3), 0.3) * (a > 0.3 ? 1 : 0)} />
      <pointLight position={[0.3, 1.5, 1.6]} color="#b9c6ff" intensity={3.0} distance={5} decay={1.3} />
    </Cell></>;
};

/* ================================================================ the hilltop ================================================================ */
type TopP = { t: number; day?: number; sweep?: number; lit?: number; from?: V3; patch?: number; speck?: number; smoke?: number; windows?: number; river?: number; sway?: number; grass?: number; lights?: boolean; children?: React.ReactNode };
const Top: React.FC<TopP> = ({ t, day = 0, sweep, lit = 0, from, patch = 0, speck = 0, smoke = 0, windows = 0, river = 0, sway = 0, grass, lights, children }) => <>
  <Sky t={t} day={day} sweep={sweep} /><Sun t={t} lit={lit} from={from} patch={patch} speck={speck} smoke={smoke} />
  <Hill t={t} day={day} sweep={sweep} windows={windows} river={river} ladder={false} grass={grass} lights={lights}><Ladder rz={sway} />{children}</Hill>
</>;
/** how much of the match is gone. It never stops */
const burnAt = (t: number) => curve(t, [[STRIKE, 0], [TOUCH, 0.12], [SNIFF, 0.42], [KID, 0.55], [DOWN, 0.64], [LIGHT, 0.86], [BURNT, 1]])[0];
/** how big the burning spot on the sun is */
const patchAt = (t: number) => 0.62 * easeOut(lin(t, SPREAD, SPREAD + 1.5)) * k01(t, SPREAD - 0.05, SPREAD + 0.2) * (1 - k01(t, DOWN + 0.3, DOWN + 1.12));

/* ---------------- 5a. how small he is */
const Scale1: React.FC<{ t: number }> = ({ t }) => {
  const a = t - TOP, y = a < 0.24 ? 2.88 : a < 0.36 ? 2.88 + 0.36 * k01(a, 0.16, 0.24) : 3.24 + 0.36 * k01(a, 0.28, 0.38), y1 = a < 0.24 ? 2.88 + 0.36 * k01(a, 0.13, 0.24) : 3.24 + 0.36 * k01(a, 0.26, 0.36), on = k01(a, 0.26, 0.38), sway = 0.022 * Math.sin(a * 9) * Math.exp(-a * 1.2);
  const z = lerp(ladderAt(y1 / 3.6)[2] + 0.3, -0.6, on), b: Bod = { c: [0.5 - sway * 3.6, y1 + STAND, z], k: 1, ry: PI + 0.1, rx: lerp(0.1, -0.28, on), rz: 0.05 * Math.sin(a * 18) };
  const cam = camK(t, [[TOP, 0.9, 1.15, 9.2, 0.35, 5.0, -3, 66, 0.03], [TOP + 0.5, 0.75, 0.75, 8.6, 0.35, 5.6, -3, 66, 0.0]]);
  void y;
  return <><Rig c={cam} shake={handheld(t, 0.02)} /><Top t={t} sway={sway}>
    <Hero t={t} b={b} f={{ smile: 0.6 }} L={lerpV(out([-0.42, 0.66, 0.4], b), out([-0.55, 0.0, 0.2], b), on)} R={out([0.45, 0.72, 0.3], b)} fL={[0.64 - sway * 3.6, a < 0.24 ? 2.88 : y1, z - 0.02]} fR={[0.36 - sway * 3.6, y1, z - 0.02]} whip={0.4} />
    <Match t={t} at={out([0.45, 0.74, 0.38], b)} rot={rotTo([0, 1, -0.2])} s={MS} />
  </Top></>;
};

/* ---------------- 5b. at the top: he strikes it, presses it to the rock, and it works (7.8 to 12.75) */
/** the underside of the sun: height of the rock at x, z */
const rock = (x: number, z: number) => SUN[1] - Math.sqrt(Math.max(1, 169 - (x - SUN[0]) ** 2 - (z - SUN[2]) ** 2));
const topPip = (t: number) => {
  const joy = k01(t, 9.05, 9.3) * (1 - k01(t, SNIFF + 0.02, SNIFF + 0.2)), press = k01(t, TOUCH - 0.12, TOUCH + 0.04), away = k01(t, SNIFF + 0.34, SNIFF + 0.62), back = k01(t, 10.78, 10.98), kid = k01(t, CHOOSE + 0.3, CHOOSE + 0.45);
  const turn = away * (1 - 0.75 * back), sq = 1 + 0.05 * k01(t, TOUCH - 0.1, TOUCH + 0.1) + 0.035 * joy * Math.sin(t * 15) - 0.07 * hit(Math.max(0, t - SNIFF - 0.04), 0.4) * (t > SNIFF + 0.04 ? 1 : 0) - 0.05 * ring(t - STRIKE, 4, 6), hop = 0.05 * joy * Math.abs(Math.sin(t * 7.5));
  const b: Bod = { c: [0.5 - 0.04 * press, 3.6 + STAND * sq + hop, -0.62 - 0.05 * press], k: 1, ry: lerp(2.62, 3.0, k01(t, 9.3, 9.6)) + 0.95 * turn + 0.3 * kid, rx: 0.1 * press - 0.12 * joy, rz: 0.05 * Math.sin(t * 2.1) + 0.06 * joy * Math.sin(t * 7.5) };
  // the match: scraped along the rock, held up, pressed in
  const burn = clamp01(burnAt(t)), sc = lin(t, STRIKE - 0.17, STRIKE), sx = lerp(0.72, 0.42, sc), sz = lerp(-1.0, -1.18, sc), scrape: V3 = [sx, rock(sx, sz) - 0.012, sz], free: V3 = [0.42, 4.93, -1.24], on: V3 = [PATCH[0] + 0.02, PATCH[1] - 0.015, PATCH[2] + 0.02];
  const off = k01(t, 9.95, 10.2), low: V3 = t < CHOOSE - 0.01 ? [0.06, 4.2 - 0.04 * turn, -0.98] : [0.14, 4.33, -1.1]; // he takes it down when he hears it
  let tip = t < STRIKE ? scrape : lerpV(lerpV(scrape, free, easeOut(lin(t, STRIKE, STRIKE + 0.28))), on, k01(t, TOUCH - 0.16, TOUCH)); tip = lerpV(tip, low, off);
  const dir = lerpV(lerpV([-0.45, 0.72, -0.2], [-0.12, 1, -0.22], k01(t, STRIKE, STRIKE + 0.2)), [-0.05, 1, -0.05], off), m = byTip(tip, dir, burn), R = add3(m.at, [0.02, -0.01, 0.068]);
  return { b, sq, hop, burn, m, R, joy, turn };
};
const AtTop: React.FC<{ t: number }> = ({ t }) => {
  const { b, sq, hop, burn, m, R, joy, turn } = topPip(t), pk = patchAt(t), lit = t >= STRIKE ? 1 : 0, flare = hit(Math.max(0, t - STRIKE), 0.5) * lit, eyeP = lookAt([PATCH[0], PATCH[1] + 0.05, PATCH[2]], b, sq), eyeM = lookAt(m.tip, b, sq), gaze = 0.85;
  const L: V3 = out(lerpV(lerpV([-0.62, 0.1, 0.35], [-0.5, 0.78 + 0.08 * Math.sin(t * 15), 0.2], joy), [-0.42, -0.5, 0.36], k01(t, SNIFF + 0.05, SNIFF + 0.3)), b, sq);
  const f = acting(t, [
    [0, { smile: 0.25, open: 0.06, side: 0.4, worry: -0.75, lids: 0.45, look: eyeM }], [STRIKE, { smile: 0.4, open: 0.4, oh: 0.75, up: 1, wide: 1.16, pupil: 0.78, look: eyeM, fire: 1 }, 0.05], [STRIKE + 0.3, { smile: 0.8, open: 0.25, up: 0.7, wide: 1.1, pupil: 1.12, look: eyeM, fire: 1, low: 0.2 }, 0.16], [TOUCH - 0.12, { smile: 0.3, open: 0.05, worry: -0.6, up: 0.1, look: eyeP, fire: 0.8, lids: 0.15 }, 0.1],
    [SPREAD + 0.12, { smile: 0.5, open: 0.35, oh: 0.6, up: 1, wide: 1.16, look: eyeP, fire: 1, worry: 0.2 }, 0.12], [9.12, { smile: 1, open: 1, up: 0.9, wide: 1.1, pupil: 1.12, look: eyeP, fire: 1, low: 0.4 }, 0.14],
    [SNIFF + 0.04, { smile: 0.6, open: 0.5, up: 0.9, wide: 1.12, look: eyeP, fire: 1 }, 0.06], [SNIFF + 0.14, { smile: 0.25, open: 0.22, up: 0.7, worry: 0.4, wide: 1.1, look: [-1, -0.75], fire: 0.6 }, 0.07], [SNIFF + 0.45, { smile: -0.1, open: 0.12, up: 0.7, worry: 0.75, wide: 1.1, look: [-0.8, -0.9], fire: 0.35, wet: 0.3 }, 0.16], [10.78, { smile: -0.15, open: 0.04, up: 0.6, worry: 0.8, look: [clamp01(eyeP[0]) * gaze, 1], fire: 0.9, wet: 0.5, wide: 1.06 }, 0.12],
    [CHOOSE + 0.0, { smile: -0.2, open: 0.05, up: 0.6, worry: 0.8, look: [clamp01(eyeP[0]) * gaze, 1], fire: 1, wet: 0.7, wide: 1.06 }, 0.05], [CHOOSE + 0.15, { smile: -0.35, open: 0.03, up: 0.35, worry: 0.9, look: [0.75, -0.35], fire: 1, wet: 0.8, wide: 1.04 }, 0.05], [CHOOSE + 0.3, { smile: 0.1, open: 0.06, up: 0.55, worry: 0.65, look: [-0.95, -0.8], fire: 0.6, wet: 0.9, wide: 1.1, pupil: 1.15 }, 0.06],
  ]);
  const cam = t < TOUCH - 0.02
    ? camK(t, [[7.78, 1.62, 4.62, -1.95, 0.56, 4.82, -1.06, 40, -0.05], [STRIKE, 1.66, 4.6, -2.02, 0.54, 4.8, -1.04, 41, -0.03], [TOUCH, 1.72, 4.54, -2.2, 0.52, 4.7, -0.96, 44, 0.02]])
    : t < 9.42 ? camK(t, [[TOUCH, 2.15, 4.5, -2.35, 0.42, 4.74, -0.9, 43, 0.02], [9.45, 1.75, 4.32, -2.9, 0.4, 4.78, -0.85, 46, -0.02]])
    : t < 9.92 ? camK(t, [[9.42, 1.9, 1.1, 7.4, 0.35, 5.3, -2.6, 60, -0.03], [9.92, 1.1, 1.7, 6.2, 0.35, 5.2, -2.6, 58, 0.01]])
    : t < KID ? camK(t, [[9.92, 0.75, 4.36, -3.05, 0.44, 4.55, -0.7, 44, 0.03], [10.3, 0.6, 4.34, -2.95, 0.44, 4.52, -0.7, 43, 0.01], [KID, 0.34, 4.34, -2.45, 0.44, 4.5, -0.7, 42, -0.01]])
    : camK(t, [[CHOOSE, 0.28, 4.38, -2.4, 0.4, 4.45, -0.7, 37, 0.0], [DOWN, 0.22, 4.38, -2.25, 0.37, 4.44, -0.7, 37, 0.01]]);
  const lp = lerpV(add3(m.tip, [0.02, -0.12, -0.3]), [PATCH[0], PATCH[1] - 0.5, PATCH[2] - 0.35], 0.6 * clamp01(pk * 2)), far = t >= 9.42 && t < 9.92;
  return <><Rig c={cam} shake={add3(handheld(t, far ? 0.02 : 0.006), mul([0.012, 0.016, 0], flare * Math.sin(t * 60)))} />
    <Top t={t} patch={pk} grass={far ? 6000 : 2500}>
      <Hero t={t} b={b} f={f} squash={sq} L={L} R={R} fL={[0.65, 3.6 + hop, -0.62]} fR={[0.35, 3.6 + hop, -0.62]} leaf={[0, 0.12 * joy * Math.sin(t * 15)]} whip={0.12} />
      <Match t={t} at={m.at} rot={m.rot} s={MS} burn={burn} lit={lit} strike={t >= STRIKE ? t - STRIKE : undefined} wind={[0.1 * wobble(t, 3, 1), 0, 0]} />
      <FL t={t} at={lp} k={lit * (0.42 + 1.2 * flare + 0.42 * clamp01(pk * 1.6)) * (far ? 5 : 1)} dist={far ? 12 : 6} />
      {lit < 1 && <pointLight position={[1.5, 4.5, -2.0]} color="#ffd9b8" intensity={1.3} distance={4} decay={1.4} />}
      {lit > 0 && <Halo t={t} at={m.tip} k={0.7} sparks={12} r={0.7} />}
      {t < STRIKE && t > STRIKE - 0.17 && Array.from({ length: 9 }).map((_, i) => { const q = hash(i * 3 + Math.floor(t * 60)), r = 0.02 + 0.1 * hash(i * 7 + Math.floor(t * 60)); return <mesh key={i} position={[m.tip[0] + r * Math.cos(q * 6.28), m.tip[1] - 0.03 - 0.1 * hash(i + Math.floor(t * 60)), m.tip[2] + r * Math.sin(q * 6.28)]} scale={0.006}><sphereGeometry args={[1, 6, 5]} /><meshBasicMaterial color={[3, 1.3, 0.3]} toneMapped={false} /></mesh>; })}
      <Moth t={t} at={MO} ry={MRY} hold={0} sob={1} shiver={1} look={[0, -0.8]} s={MK} />
      {turn > 2 && null}
    </Top></>;
};

/* ================================================================ 6. THE KID ================================================================ */
/** where the moth sits, and where he kneels beside it */
const G = (x: number, z: number, y = 0): V3 => [x, groundY(x, z) + y, z];
const MO: V3 = G(-0.36, 1.72), MRY = 0, MK = 1.12, PK: V3 = G(0.36, 1.3);
const lookDownUp = (t: number): [number, number] => { const g = k01(t, 11.95, 12.08); return [0.1 * g, lerp(-0.9, 0.35, g)]; };
const Kid: React.FC<{ t: number }> = ({ t }) => {
  const cam = camK(t, [[KID, MO[0] + 0.5, 0.66, MO[2] + 1.62, MO[0] + 0.02, 0.22, MO[2], 40, 0.03], [CHOOSE, MO[0] + 0.3, 0.58, MO[2] + 1.3, MO[0] + 0.02, 0.2, MO[2], 40, 0.0]]);
  return <><Rig c={cam} shake={handheld(t, 0.006)} /><Top t={t} patch={patchAt(t)}>
    <Moth t={t} at={MO} ry={0.14} hold={0} sob={1} shiver={1} smile={-0.8} look={lookDownUp(t)} tilt={0.05} s={MK} cup={0} />
    <pointLight position={[MO[0] + 0.5, 0.95, MO[2] + 1.1]} color="#c3ceff" intensity={0.85} distance={3} decay={1.4} />
  </Top></>;
};

/* ---------------- one unbroken move down the ladder (12.75 to 14.88) */
const STEP: [number, V3][] = [[DOWN - 0.1, [0.5, 3.6, -0.55]], [DOWN + 0.2, [0.5, 2.88, -0.22]], [DOWN + 0.44, [0.5, 2.16, -0.04]], [DOWN + 0.68, [0.5, 1.44, 0.15]], [DOWN + 0.92, [0.5, 0.72, 0.33]], [DOWN + 1.14, G(0.52, 0.72)], [DOWN + 1.42, G(0.5, 0.95)], [DOWN + 1.66, G(0.44, 1.14)], [DOWN + 1.88, PK]];
const walkAt = (t: number, late = 0) => { const T = t - late; let i = 0; while (i < STEP.length - 2 && T >= STEP[i + 1][0]) i++; const [a, p] = STEP[i], [e, q] = STEP[i + 1], air = e - a, u = clamp01((T - a - air * 0.22) / (air * 0.78)); return { p: hopV(p, q, smooth(u) * 0.4 + u * 0.6, i < 5 ? 0.06 : 0.09), i, land: T - (i ? a : -9), u }; };
/** he is on the ground from here on: the same numbers for every shot */
const kneel = (t: number) => { const w = walkAt(t), dn = k01(t, DOWN + 1.8, DOWN + 2.05), arrive = t > STEP[8][0], ow = clamp01((t - BURNT) / 0.05) * (1 - k01(t, BURNT + 0.42, BURNT + 0.62)), offer = k01(t, OFFER + 0.25, OFFER + 0.55), sad = k01(t, OFFER + 0.95, OFFER + 1.15);
  const sq = (1 - 0.13 * hit(Math.max(0, w.land), 0.2) * (w.land > 0 ? 1 : 0)) * lerp(1, 0.9, dn) + 0.05 * ow * Math.sin(t * 40) + 0.015 * Math.sin(t * 2.6) * dn;
  const face = lerp(lerp(-0.12, -0.42, k01(t, DOWN + 1.2, DOWN + 1.6)), -0.72, dn), b: Bod = { c: [w.p[0] + 0.03 * dn, w.p[1] + STAND * sq - 0.17 * dn, w.p[2] + 0.02], k: 1, ry: lerp(face, -2.35, offer) + 0.9 * sad, rx: lerp(lerp(-0.05, 0.05, k01(t, DOWN + 1.1, DOWN + 1.4)), 0.16, dn) - 0.42 * offer + 0.3 * sad, rz: 0.03 * Math.sin(t * 2) + 0.05 * Math.sin(w.i * PI + 0.5) * (arrive ? 0 : 1) - 0.05 * ow };
  return { w, dn, sq, b, ow, offer, sad }; };
const wick = (hold = 0): V3 => { const c = cupFlameAt(MO, MRY + 0.1, MK, hold); return [c[0], c[1] - 0.03, c[2]]; };
const kneelMatch = (t: number, b: Bod, sq: number) => {
  const burn = clamp01(burnAt(t)), carry = out([0.36, -0.44 + 0.015 * Math.sin(t * 6), 0.5], b, sq), W = wick(), to = k01(t, LIGHT - 0.42, LIGHT - 0.02), after = k01(t, LIGHT + 0.12, LIGHT + 0.4);
  const d0: V3 = [-0.05, 1, 0.12], d1: V3 = [-0.92, 0.22, 0.12], dir = lerpV(d0, d1, to), c = byHand(carry, dir, burn, [0, 0, 1]), tipA = lerpV(c.tip, add3(W, [0.012, 0.008, 0.0]), to), tip = lerpV(tipA, add3(W, [0.26, 0.0, 0.05]), after), m = byTip(tip, lerpV(dir, [-0.35, 1, 0.1], after), burn), hand = add3(m.at, [0.03, -0.01, -0.06]);
  return { burn, m, hand };
};
const Down: React.FC<{ t: number }> = ({ t }) => {
  const { w, sq, b, dn } = kneel(t), { burn, m, hand } = kneelMatch(t, b, sq), fl = m.tip, fallW = t < STEP[5][0] ? 0.8 * Math.sin(PI * w.u) : 0.25, l = walkAt(t, 0.045);
  const cup = lerpV(add3(fl, [-0.19, -0.05, 0.02]), out([-0.55, -0.42, 0.42], b, sq), k01(t, LIGHT - 0.4, LIGHT - 0.1)), eyeF = lookAt(fl, b, sq), eyeK = lookAt([MO[0], 0.4, MO[2] + 0.1], b, sq);
  const soft: Face = { smile: 0.3, open: 0.05, up: 0.5, worry: 0.55, wet: 0.6, fire: 0.9, pupil: 1.12, wide: 1.05 };
  const f = acting(t, [[0, { ...soft, look: [-0.9, -0.8] }], [DOWN + 0.16, { ...soft, look: eyeF }, 0.1], [DOWN + 0.8, { ...soft, look: eyeK }, 0.1], [DOWN + 1.02, { ...soft, look: eyeF }, 0.1], [DOWN + 1.3, { ...soft, smile: 0.55, look: eyeK, worry: 0.45 }, 0.14]]);
  const cam = camK(t, [
    [DOWN, 0.62, 4.5, 1.5, 0.47, 4.4, -0.6, 48, 0.0], [DOWN + 0.45, 0.95, 3.35, 2.1, 0.47, 3.5, -0.4, 54, 0.02], [DOWN + 0.92, 0.72, 1.75, 2.9, 0.42, 2.0, -0.1, 56, 0.02], [DOWN + 1.32, -0.2, 0.92, 3.9, 0.26, 1.02, 0.7, 53, 0.0], [DOWN + 1.75, -0.94, 0.74, 4.3, 0.14, 0.52, 1.42, 45, -0.01], [LIGHT, -1.0, 0.7, 4.0, 0.12, 0.46, 1.5, 42, -0.01],
  ]);
  const near = k01(t, DOWN + 1.2, DOWN + 1.95), sob = lerp(1, 0.25, near);
  return <><Rig c={cam} shake={add3(handheld(t, 0.012), [0, -0.012 * hit(Math.max(0, w.land), 0.16) * (w.land > 0 ? 1 : 0), 0])} />
    <Top t={t} patch={patchAt(t)} smoke={k01(t, DOWN + 0.9, DOWN + 1.2)}>
      <Hero t={t} b={b} f={f} squash={sq} L={cup} R={hand} fL={[w.p[0] - 0.17, w.p[1], w.p[2] + 0.04]} fR={[l.p[0] + 0.17, l.p[1], l.p[2] + 0.02]} leaf={[0, 0.35 * ring(w.land, 5, 7)]} whip={0.12} />
      <Match t={t} at={m.at} rot={m.rot} s={MS} burn={burn} lit={1} flame={0.72} wind={[0.25 * wobble(t, 2, 4), fallW, 0.3]} />
      <Moth t={t} at={MO} ry={lerp(MRY, MRY + 0.1, near)} hold={0} sob={sob} shiver={1} smile={-0.7} look={[0.75 * near, lerp(-0.8, 0.5, near)]} awe={0.35 * near} glow={0.5 * near} glowAt={fl} s={MK} cup={0} />
      <FL t={t} at={add3(fl, [-0.1, 0.1, 0.5])} k={lerp(0.95, 0.75, dn)} dist={6} /><Halo t={t} at={fl} k={0.85} sparks={14} r={0.8} />
    </Top></>;
};

/* ---------------- the candle (14.88 to 18.4) */
const Candle: React.FC<{ t: number }> = ({ t }) => {
  const { sq, b, ow, offer, sad } = kneel(t), { burn, m, hand } = kneelMatch(t, b, sq), lit = k01(t, LIGHT, LIGHT + 0.16), pop = hit(Math.max(0, t - LIGHT - 0.05), 0.5) * lit, hold = k01(t, OFFER + 0.02, OFFER + 0.42) * (1 - 0.86 * k01(t, OFFER + 1.02, OFFER + 1.3)), gone = t >= BURNT, sp = k01(t, OFFER + 0.42, OFFER + 0.56) * (1 - k01(t, OFFER + 0.72, OFFER + 0.88));
  const mry = lerp(MRY + 0.1, 2.75, k01(t, OFFER + 0.3, OFFER + 0.55)) - 1.2 * sad * 0.8, cf = cupFlameAt(MO, mry, MK, hold), eyeK = lookAt([MO[0], 0.42, MO[2] + 0.1], b, sq), eyeH = lookAt(hand, b, sq), shake = ow * Math.exp(-(t - BURNT) * 1.6);
  const blow = gone ? k01(t, BURNT + 0.3, BURNT + 0.4) * (1 - k01(t, BURNT + 0.55, BURNT + 0.7)) : 0, rest = k01(t, BURNT + 0.55, BURNT + 0.85);
  const R = !gone ? hand : lerpV(add3(hand, [0.16 * k01(t, BURNT, BURNT + 0.06) + 0.1 * shake * Math.sin(t * 62), 0.12 * k01(t, BURNT, BURNT + 0.08) + 0.13 * shake * Math.sin(t * 55 + 1), 0.04]), out([0.3, -0.5, 0.4], b, sq), rest);
  const L = lerpV(out([-0.55, -0.42, 0.42], b, sq), lerpV(out([-0.3, -0.42, 0.5], b, sq), out([-0.5, 0.1, 0.4], b, sq), offer * (1 - sad)), rest);
  const warm: Face = { smile: 0.75, open: 0.08, up: 0.55, worry: 0.35, wet: 0.8, fire: 0.55, pupil: 1.18, low: 0.25 };
  const f = acting(t, [[0, { ...warm, smile: 0.45, look: eyeK }], [BURNT, { smile: -0.5, open: 0.55, oh: 0.6, up: 1, worry: 0.8, wide: 1.2, pupil: 0.7, look: eyeH }, 0.04], [BURNT + 0.3, { smile: 0, open: 0.1, oh: 1, up: 0.4, worry: 0.6, look: eyeH, lids: 0.3 }, 0.08], [BURNT + 0.6, { ...warm, look: eyeK }, 0.18], [OFFER + 0.3, { ...warm, open: 0.2, up: 0.9, look: [0.1, 1], wide: 1.08 }, 0.12], [OFFER + 0.98, { ...warm, smile: 0.1, worry: 0.9, look: [0, 0.5] }, 0.14], [OFFER + 1.15, { ...warm, smile: 0.4, worry: 0.7, look: eyeK }, 0.12]]);
  const cu = t < BURNT - 0.12, two = !cu && t < 16.24, cu2 = !cu && !two && t < OFFER + 0.36;
  const cam = cu ? camK(t, [[14.88, MO[0] + 0.42, 0.5, MO[2] + 1.42, MO[0] + 0.08, 0.36, MO[2] + 0.05, 36, 0.02], [BURNT, MO[0] + 0.28, 0.46, MO[2] + 1.16, MO[0] + 0.06, 0.36, MO[2] + 0.05, 36, -0.01]])
    : two ? camK(t, [[BURNT - 0.12, -0.95, 0.82, 4.05, 0.08, 0.46, 1.45, 42, 0.02], [16.24, -1.1, 0.74, 3.8, 0.06, 0.46, 1.45, 42, -0.01]])
    : cu2 ? camK(t, [[16.24, MO[0] - 0.12, 0.46, MO[2] + 1.22, MO[0] + 0.02, 0.4, MO[2], 37, -0.02], [OFFER, MO[0] + 0.02, 0.42, MO[2] + 1.0, MO[0] + 0.02, 0.4, MO[2], 37, 0.0], [OFFER + 0.36, MO[0] + 0.08, 0.36, MO[2] + 1.15, MO[0] + 0.0, 0.72, MO[2], 42, 0.02]])
    : camK(t, [[OFFER + 0.36, -0.05, 0.3, 4.75, 0.02, 1.8, 0.6, 57, 0.02], [WIDE, 0.0, 0.34, 4.45, 0.04, 1.5, 0.6, 57, -0.01]]);
  const smile = lerp(lerp(-0.6, 0.1, k01(t, 15.05, 15.3)), 1, k01(t, 16.36, 16.62)) - 1.1 * sad, awe = k01(t, 15.0, 15.18) * (1 - 0.75 * k01(t, 16.3, 16.6)), up = k01(t, 16.4, 16.5) * (1 - k01(t, OFFER - 0.02, OFFER + 0.1));
  const look: [number, number] = [lerp(lerp(0, 0.85, up), 0, k01(t, OFFER, OFFER + 0.1)), lerp(lerp(-0.62, 0.55, up), 1, k01(t, OFFER, OFFER + 0.12)) - 1.1 * sad];
  return <><Rig c={cam} shake={handheld(t, 0.007)} />
    <Top t={t} speck={sp} smoke={0.8 * k01(t, OFFER + 0.86, OFFER + 1.0)}>
      <Hero t={t} b={b} f={f} squash={sq} L={L} R={R} fL={[PK[0] - 0.17, PK[1], PK[2] + 0.04]} fR={[PK[0] + 0.17, PK[1], PK[2] + 0.02]} whip={0.05} />
      {!gone && <Match t={t} at={m.at} rot={m.rot} s={MS} burn={burn} lit={1} flame={0.5} />}
      {gone && t < BURNT + 0.62 && <Match t={t} at={add3(R, [0, 0.02, 0.06])} rot={rotTo([-0.3, 1, 0.2])} s={MS * (1 - k01(t, BURNT + 0.5, BURNT + 0.62))} burn={1} lit={0} out={t - BURNT} />}
      <Moth t={t} at={MO} ry={mry} hold={hold} sob={0.25 * (1 - k01(t, LIGHT, LIGHT + 0.25))} shiver={1 - k01(t, LIGHT + 0.2, LIGHT + 1.0)} smile={smile} awe={awe * (1 - sad)} open={0.25 * hit(Math.abs(t - 15.98), 0.25)} look={look} cup={lit * (1 + 0.25 * pop)} glow={lit * (0.95 + 0.5 * pop)} s={MK} tilt={0.06 * up} hop={0.015 * Math.abs(Math.sin(t * 6)) * k01(t, 16.5, 16.7) * (1 - k01(t, OFFER, OFFER + 0.1))} />
      <FL t={t} at={add3(cf, [0.12, 0.08, cu2 || cu ? 0.26 : 0.3])} k={lit * (cu || cu2 ? 0.34 : 0.75) + (gone ? 0 : cu ? 0.12 : 0.3)} dist={5} /><Halo t={t} at={cf} k={lit} ground={0} sparks={14} r={0.9} />
      {blow > 0 && null}
    </Top></>;
};

/* ================================================================ 7. ONE WAS NEVER ENOUGH ================================================================ */
const Wide: React.FC<{ t: number }> = ({ t }) => {
  const a = t - WIDE, u = 1 - Math.exp(-a * 2.7), z = lerp(38, 100, u) + 6.5 * a, y = lerp(5, 17.5, u) + 2.6 * a;
  return <><Rig c={{ pos: [lerp(1.5, -3, u) + 5.5 * a, y, z], look: [0, lerp(4.5, 6.2, u), 0], fov: 46, roll: 0.012 * Math.sin(a) }} shake={handheld(t, 0.05)} />
    <Sky t={t} day={0} /><Sun t={t} lit={0} /><Country t={t} day={0} dot={1} windows={0} /></>;
};

/* ================================================================ 8. EVERYBODY ELSE (20.55 to 24.35) ================================================================ */
const Man: React.FC<{ t: number }> = ({ t }) => {
  const at: V3 = add3(BED1.seat, [-0.12, 0, 0.05]), see = k01(t, MAN + 0.2, MAN + 0.36), own = k01(t, MAN + 0.42, MAN + 0.55), st = MAN + 0.68, lit = t >= st ? 1 : 0, hold = 0.55 * k01(t, MAN + 0.4, MAN + 0.58), fl = huggerFlame(at, lerp(0, 0.45, see) * (1 - own), 1 - own, hold, 1.05, 0.02), flare = hit(Math.max(0, t - st), 0.45) * lit;
  const cam = camK(t, [[MAN, -0.42, 1.5, 1.45, 0.12, 1.55, -0.6, 48, 0.02], [WINDOWS, -0.22, 1.4, 1.12, 0.06, 1.38, -0.6, 46, -0.01]]);
  return <><Rig c={cam} shake={handheld(t, 0.008)} /><Bedroom1 t={t} glint={null} dot={1}>
    <Hugger t={t} at={at} ry={lerp(0, 0.45, see) * (1 - own)} hug={1 - own} hold={hold} wake={k01(t, MAN - 0.1, MAN + 0.12)} look={[lerp(lerp(0, 0.95, k01(t, MAN + 0.12, MAN + 0.2)), 0.25, own), lerp(lerp(0, 0.9, k01(t, MAN + 0.12, MAN + 0.2)), lit ? 0 : -0.5, own)]} awe={Math.max(see * (1 - own), lit)} smile={lit ? 1 : 0} lit={lit} burn={lit ? 0.02 : 0} s={1.05} />
    <pointLight position={lit ? add3(fl, [0, 0.05, 0.28]) : [0.3, 1.7, 1.2]} color={lit ? "#ff9238" : "#b9c6ff"} intensity={lit ? 0.75 + 0.8 * flare : 1.6} distance={5} decay={1.5} />{lit > 0 && <Halo t={t} at={fl} k={0.55} sparks={18} r={0.9} />}
  </Bedroom1></>;
};
const windowsAt = (t: number) => curve(t, [[WINDOWS, 0.125], [WINDOWS + 0.09, 0.15], [WINDOWS + 0.15, 0.2], [WINDOWS + 0.25, 0.3], [WINDOWS + 0.38, 0.5], [WINDOWS + 0.5, 0.74], [RIVER, 0.95], [RIVER + 0.3, 1]])[0];
const Town: React.FC<{ t: number }> = ({ t }) => {
  const cam = camK(t, [[WINDOWS, -8.5, -6.6, 71, -5, -11.8, 46, 50, 0.02], [WINDOWS + 0.5, -7.2, -4.2, 79, -4, -10, 40, 52, 0.0]]);
  return <><Rig c={cam} shake={handheld(t, 0.05)} /><Sky t={t} day={0} /><Sun t={t} lit={0} /><Country t={t} day={0} dot={1} windows={windowsAt(t)} /></>;
};
const Break: React.FC<{ t: number }> = ({ t }) => {
  const a = t - WINDOWS - 0.47, cam = camK(t, [[WINDOWS + 0.47, 0.12, 0.95, 2.15, 0, 1.0, 0, 46, -0.03], [RIVER, -0.05, 1.0, 1.75, 0, 1.0, 0, 46, 0.03]]);
  return <><Rig c={cam} shake={handheld(t, 0.03, 0.8)} /><Cell t={t} rattle={1} locks={lerp(38, 18, clamp01(a / 0.4))} glint={null}><Lemon t={t} at={add3(CELL.seat, [0, 0, 0.02])} locks={7} frantic={1} hold={0} /><pointLight position={[0.3, 1.5, 1.6]} color="#ffb070" intensity={3.2} distance={5} decay={1.3} /></Cell></>;
};
const riverAt = (t: number) => curve(t, [[RIVER, 0.2], [RIVER + 0.8, 0.66], [23.8, 0.92], [UPALL, 1]])[0];
const River1: React.FC<{ t: number }> = ({ t }) => {
  const cam = camK(t, [[RIVER, -16, -5.5, 88, -3, -5, 40, 56, 0.09], [RIVER + 0.45, -9, 0.5, 78, 0, 0, 10, 56, 0.03], [RIVER + 0.85, -2, 6, 66, 0.5, 4, 0, 56, -0.04]]);
  return <><Rig c={cam} shake={handheld(t, 0.05)} /><Sky t={t} day={0} /><Sun t={t} lit={0} /><Country t={t} day={0} dot={1} windows={1} river={riverAt(t)} /></>;
};
const HIKE: [number, number, number, number][] = [[2, -0.55, 6.0, 0.98], [4, 0.52, 5.5, 1.0], [0, -0.02, 7.1, 1.0], [7, -1.15, 7.4, 1.05], [5, 0.95, 7.0, 1.1], [3, 0.4, 8.6, 1.0], [6, -0.6, 8.9, 1.0], [1, 1.35, 8.8, 1.0], [2, -1.6, 9.6, 1.0]];
const River2: React.FC<{ t: number }> = ({ t }) => {
  const a = t - RIVER - 0.85, cam = camK(t, [[RIVER + 0.85, 0.35, 1.25, 1.9, 0.0, -0.35, 8, 48, -0.02], [RIVER + 1.42, 0.12, 1.45, 1.35, 0.0, -0.45, 8, 48, 0.02]]), W = HIKE.map(([i, x, z, s]) => { const Z = z - a * FOLK_SPEED * 1.5; return { i, s, at: [x, groundY(x, Z) + 0.0, Z] as V3 }; });
  return <><Rig c={cam} shake={handheld(t, 0.02, 0.2)} /><Top t={t} windows={1} river={riverAt(t)} grass={3500}>
    {W.map((w, j) => <Folk key={j} t={t * 1.5 + j} i={w.i} at={w.at} ry={PI + 0.12 * (j % 2 ? 1 : -1)} walk={1} hold={0.62 + 0.3 * hash(j)} look={[0, 0.75]} smile={0.8} awe={0.25} s={w.s} />)}
    <FL t={t} at={add3(folkFlame(2, W[0].at, PI, 0.7), [0.45, 0.1, -0.5])} k={1.6} dist={7} />
  </Top></>;
};
/** the two of them on the hill once the others are coming */
const PAIR: V3 = G(0.38, 1.36);
const They: React.FC<{ t: number }> = ({ t }) => {
  const a = t - (RIVER + 1.42), cm = k01(a, 0.0, 0.5), b: Bod = { c: [PAIR[0], PAIR[1] + STAND * 0.97, PAIR[2]], k: 1, ry: lerp(-0.6, -0.22, k01(a, 0.06, 0.2)), rx: -0.04, rz: 0.03 * Math.sin(t * 2) };
  const f = acting(a, [[-1, { smile: 0.1, open: 0.06, worry: 0.7, up: 0.4, look: [-0.8, -0.5], wet: 0.5, fire: 0.4 }], [0.02, { smile: 0.1, open: 0.1, worry: 0.6, up: 0.8, look: [0.1, 0.05], wet: 0.7, fire: 0.6, wide: 1.1 }, 0.06], [0.2, { smile: 0.9, open: 0.35, worry: 0.75, up: 1, look: [0, 0.02], wet: 1, fire: 1, wide: 1.12, pupil: 1.2, low: 0.2 }, 0.2]]);
  const cam = camK(t, [[RIVER + 1.42, -1.0, 0.95, 4.3, 0.1, 0.62, 1.45, 42, -0.02], [UPALL, -0.95, 0.86, 3.75, 0.1, 0.6, 1.45, 41, 0.01]]), cf = cupFlameAt(MO, 0.15, MK, 0);
  return <><Rig c={cam} shake={handheld(t, 0.008)} /><Top t={t} windows={1} river={1}>
    <Hero t={t} b={b} f={f} L={out([-0.3, -0.3, 0.5], b)} R={out([0.3, -0.28, 0.5], b)} fL={[PAIR[0] - 0.18, PAIR[1], PAIR[2] + 0.03]} fR={[PAIR[0] + 0.18, PAIR[1], PAIR[2] + 0.03]} whip={0.06} />
    <Moth t={t} at={MO} ry={-0.15} hold={0} cup={1} glow={0.9} smile={lerp(0, 0.9, k01(a, 0.1, 0.3))} awe={0.9} look={[0.05, lerp(-0.4, 0.15, k01(a, 0, 0.08))]} s={MK} />
    <pointLight position={[-0.4, 1.5, 4.2]} color="#ff9a44" intensity={(0.7 + 3.6 * cm) * (0.95 + 0.05 * wobble(t, 9, 2))} distance={9} decay={1.1} /><Halo t={t} at={cf} k={1} ground={0} />
    <Folk t={t} i={3} at={[-1.5, groundY(-1.5, 0.2), 0.0]} ry={2.6} hold={1} look={[0, 1]} /><Folk t={t} i={7} at={[1.45, 0, 0.1]} ry={-2.6} hold={1} look={[0, 1]} />
  </Top></>;
};

/* ================================================================ 9. EVERYBODY, AND THE SUN (24.35 to 26.7) ================================================================ */
const LIFT: V3 = G(-0.62, 1.5);
/** the ones who came up last, standing in the lane behind him */
const LANE: [number, number, number, number][] = [[2, -1.72, 2.95, 1.02], [5, -0.02, 2.95, 1.12], [0, -2.5, 3.6, 1], [7, 0.72, 3.35, 1], [4, -1.3, 3.95, 1.02], [3, -0.4, 4.0, 1.02], [1, 1.45, 3.75, 1], [6, -2.1, 4.45, 1]];
const Lane: React.FC<{ t: number; up?: number; cheer?: number; lit?: number; n?: number }> = ({ t, up = 1, cheer = 0, lit = 1, n = 8 }) => <>{LANE.slice(0, n).map(([i, x, z, s], j) => { const u = smooth(clamp01(up * 1.5 - 0.5 * hash(j * 3))); return <Folk key={j} t={t + j * 0.13} i={i} at={G(x, z)} ry={PI + 0.25 * (hash(j) - 0.5)} hold={lerp(0.55, 1, u)} look={[0, lerp(0.3, 0.95, u)]} smile={0.9} awe={0.35 * (1 - cheer)} cheer={cheer} lit={lit} s={s} />; })}</>;
const Lifted: React.FC<{ t: number; up: number; cheer?: number; night: number; face?: Face; back?: boolean }> = ({ t, up, cheer = 0, night, face, back }) => {
  const sq = 1 - 0.1 * hit(Math.abs(t - UPALL - 0.06), 0.14) + 0.03 * cheer * Math.sin(t * 19), hop = cheer * 0.16 * Math.max(0, Math.sin(t * 9.5)), b: Bod = { c: [LIFT[0], LIFT[1] + STAND * sq + hop, LIFT[2]], k: 1, ry: PI + 0.12, rx: -0.16, rz: 0.04 * Math.sin(t * 5) * cheer }, y = LIFT[1] + lerp(0.62, 1.36, up) + hop, m: V3 = [LIFT[0] + 0.0, y, LIFT[2] - 0.12 + 0.02], hd = (s: number): V3 => [m[0] - s * 0.18, y + 0.1, m[2] - 0.02];
  return <><Hero t={t} b={b} f={face} squash={sq} L={hd(-1)} R={hd(1)} fL={[LIFT[0] + 0.18, LIFT[1] + hop * 0.9, LIFT[2]]} fR={[LIFT[0] - 0.18, LIFT[1] + hop * 0.9, LIFT[2]]} whip={0.1 + 0.3 * (1 - night)} elbow={0.5} /><Moth t={t} at={m} ry={PI + 0.05} hold={up} cup={1} glow={night} smile={0.9} awe={0.7 * night} look={[0, 0.9]} s={MK} flutter={0.7 * up} />{back && null}</>;
};
const UpAll: React.FC<{ t: number }> = ({ t }) => {
  const up = windup(t - UPALL - 0.02, 0.1, 0.1, 1.7, 0.6), cam = camK(t, [[UPALL, -1.15, 1.0, -1.0, -0.62, 0.92, 1.8, 54, 0.03], [FIRE, -0.98, 1.25, -1.12, -0.6, 1.28, 1.8, 57, -0.01]]);
  return <><Rig c={cam} shake={handheld(t, 0.012)} /><Top t={t} windows={1} river={1} grass={3500}>
    <Lifted t={t} up={clamp01(up)} night={1} face={{ smile: 1, open: 0.7, up: 0.9, worry: 0.3, look: [0, 0.8], fire: 1, wet: 0.7, wide: 1.08, low: 0.25 }} /><Crowd t={t} n={110} up={k01(t, UPALL - 0.05, UPALL + 0.45)} ground={groundY} face={[0, 3, -5]} /><Lane t={t} up={k01(t, UPALL - 0.05, UPALL + 0.4)} />
    <pointLight position={[-0.9, 1.9, -0.1]} color="#ff9a44" intensity={lerp(1.4, 2.6, clamp01(up))} distance={8} decay={1.2} />
  </Top></>;
};
const FROM: V3 = [-0.3, -0.78, 0.5];
const Fire: React.FC<{ t: number }> = ({ t }) => {
  const a = t - FIRE, L = curve(a, [[0, 0.03], [0.22, 0.13], [0.7, 0.36], [1.2, 0.68], [1.75, 1.02], [1.9, 1.02]])[0], sw = curve(a, [[0, 0], [0.3, 0.05], [0.8, 0.2], [1.3, 0.36], [1.75, 0.56]])[0], u = smooth(clamp01((a - 0.2) / 1.5)) * 0.93 + 0.07 * (a / 1.75);
  const pos: V3 = [lerp(-0.5, 0, u) + 5 * Math.sin(PI * u) * 0.35, lerp(0.95, 19.5, u ** 0.9), lerp(8.2, 110, u ** 1.35)], look: V3 = [lerp(-1.6, 0, u), lerp(5.4, 8.4, u), lerp(-3, 0, u)];
  return <><Rig c={{ pos, look, fov: lerp(70, 46, u), roll: 0.03 * Math.sin(a * 2.4) }} shake={add3(handheld(t, 0.03), [0, 0.05 * ring(a, 5, 4), 0])} />
    <Top t={t} day={0} sweep={sw} lit={L} from={FROM} windows={1} river={1}>
      <Lifted t={t} up={1} night={1} />{u < 0.6 && <Lane t={t} cheer={k01(a, 0.35, 0.7)} />}<Crowd t={t} n={110} up={1} cheer={k01(a, 0.35, 0.7)} day={dayLevel(0, sw)} ground={groundY} />
      <pointLight position={[-3.5, 5.5, 3]} color="#ffb050" intensity={26 * k01(a, 0, 0.5) * (1 - u)} distance={26} decay={1.3} />
    </Top></>;
};

/* ================================================================ 10. DAY (26.7 to 31.53) ================================================================ */
const confetti = (t: number, a: number) => <>{Array.from({ length: 46 }).map((_, i) => { const y = 5.4 - (a * (1.0 + 0.7 * hash(i)) + 5.2 * hash(i * 3)) % 5.4, c = ["#ff6f61", "#ffd45a", "#6fd0c0", "#b69cff", "#ff9fc0"][i % 5]; return <mesh key={i} position={[(hash(i * 7) - 0.5) * 6 + 0.2 * Math.sin(t * 2 + i), y, 4.8 - 6 * hash(i * 9)]} rotation={[t * 5 + i, t * 3 + i, i]} scale={0.055}><planeGeometry args={[0.8, 1.1]} /><meshStandardMaterial color={c} side={THREE.DoubleSide} roughness={0.7} /></mesh>; })}</>;
const LE: V3 = G(0.1, 5.1);
const Cheer: React.FC<{ t: number }> = ({ t }) => {
  const cam = camK(t, [[DAY, -1.35, 0.7, -0.95, -0.6, 1.2, 1.8, 58, 0.05], [LATE, -0.85, 1.0, -1.35, -0.6, 1.2, 1.8, 57, -0.03]]);
  return <><Rig c={cam} shake={handheld(t, 0.02, 0.2)} /><Top t={t} day={1} lit={1} windows={0} river={0}><directionalLight position={[-2, 9, -8]} color="#ffd9a0" intensity={1.5} /><Lifted t={t} up={1} cheer={1} night={0} face={{ smile: 1, open: 1, up: 0.8, look: [0, 0.6], low: 0.5 }} /><Lane t={t} cheer={1} /><Crowd t={t} n={110} up={1} cheer={1} day={1} ground={groundY} face={[0, 3, -5]} />{confetti(t, t - DAY + 1)}</Top></>;
};
const Late: React.FC<{ t: number }> = ({ t }) => {
  const a = t - LATE, u = easeOut(clamp01((a + 0.02) / 0.34)), x = lerp(1.75, LE[0], u), skid = hit(Math.max(0, a - 0.12), 0.4), hold = clamp01(windup(a - 0.36, 0.05, 0.07, 2.4, 0.5)), run = 1 - k01(a, 0.1, 0.26), out1 = a - 0.98, sad = k01(a, 0.98, 1.08), eyes: [number, number] = a < 0.5 ? [0, 0.1] : a < 0.72 ? [0, 0] : a < 0.84 ? [-1, 0] : a < 0.96 ? [1, 0] : [-0.35, 1];
  const at: V3 = [x, groundY(x, LE[2]), LE[2]], ry = lerp(-1.1, 0.02, k01(a, 0.16, 0.34)), cam = camK(t, [[LATE, 0.3, -0.1, 9.5, 0.15, 0.55, 5, 42, 0.03], [LATE + 0.4, 0.1, 0.0, 9.0, -0.05, 0.5, 5, 41, 0.0], [CAKE, -0.02, 0.05, 8.4, -0.06, 0.42, 5, 40, -0.01]]), fl = lemonFlame(at, ry, hold);
  return <><Rig c={cam} shake={add3(handheld(t, 0.01), [0.02 * ring(a - 0.14, 7, 8), 0, 0])} /><Top t={t} day={1} lit={1}>
    <Lifted t={t} up={1} cheer={0.8} night={0} /><Lane t={t} cheer={0.9} /><Crowd t={t} n={110} up={1} cheer={0.9} day={1} ground={groundY} />
    <group rotation={[0, 0, 0]} position={at}><group rotation={[0, 0, -0.34 * skid + 0.1 * ring(a - 0.3, 3.5, 6)]}><Lemon t={t} at={[0, 0, 0]} ry={ry} locks={1} run={run} hold={hold} lit={out1 < 0 ? 1 : 1 - k01(out1, 0, 0.06)} burn={0.45} look={eyes} smile={lerp(1, -0.2, sad)} swing={0.95 * Math.exp(-Math.max(0, a - 0.2) * 1.0) * Math.cos((a - 0.2) * 9)} /></group></group>
    {Array.from({ length: 10 }).map((_, i) => { const d = a - 0.05 - 0.02 * i, r = 0.05 + 0.13 * clamp01(d * 3); return d > 0 && d < 0.6 ? <mesh key={i} position={[x + 0.25 + 0.5 * hash(i) * (0.4 + d), LE[1] + 0.06 + 0.35 * d * hash(i * 3), LE[2] + 0.25 * (hash(i * 7) - 0.5)]} scale={r * (1 - d / 0.6)}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#e6d2a4" roughness={1} transparent opacity={0.8} /></mesh> : null; })}
    {confetti(t, a + 1.65)}
    <group>{out1 > 0 && <Puffs a={out1} at={fl} />}</group>
  </Top></>;
};
const Puffs: React.FC<{ a: number; at: V3 }> = ({ a, at }) => <>{[0, 1, 2, 3].map((i) => { const d = a - 0.05 * i; return d > 0 ? <mesh key={i} position={[at[0] + 0.03 * Math.sin(d * 9 + i), at[1] + 0.05 + 0.55 * d, at[2]]} scale={0.03 + 0.07 * d}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#b9b4c4" transparent opacity={0.6 * Math.max(0, 1 - d / 0.7)} roughness={1} depthWrite={false} /></mesh> : null; })}</>;

/* ---------------- the biggest birthday candle ever */
const MD: V3 = G(-0.32, 2.5), PD: V3 = G(0.5, 1.5), LD: V3 = G(-1.55, 0.9);
const Cake: React.FC<{ t: number }> = ({ t }) => {
  const q = lin(t, INHALE, 30.45), inh = clamp01(0.08 * k01(t, INHALE, INHALE + 0.12) + 0.92 * Math.pow(q, 1.35)), full = k01(t, 30.45, 30.6), puff = t - PUFF, gone = puff > 0 ? 1 : 0, blow = clamp01(puff / 0.32), suck = k01(t, INHALE + 0.1, INHALE + 1.0) * (1 - gone);
  const cu = t < INHALE - 0.02, up0 = k01(t, CAKE + 0.2, CAKE + 0.3), end = k01(t, PUFF + 0.3, PUFF + 0.62);
  // Pip: joy, a glance, a frown, understanding, no no no
  const lean = 0.22 * k01(t, 29.35, 29.8) * suck, blown = gone * spring01(puff, 1.6, 0.6) * (1 - end), nn = k01(t, 30.0, 30.1) * (1 - full * 0.75) * (1 - gone), freeze = 1 - full * (1 - gone), sq = 1 + 0.03 * Math.sin(t * 17) * (1 - k01(t, 29.2, 29.4)) - 0.09 * hit(Math.max(0, t - 29.98), 0.25) * (t > 29.98 ? 1 : 0) + 0.02 * Math.sin(t * 31) * nn, hop = 0.1 * Math.max(0, Math.sin(t * 9.5)) * (1 - k01(t, 29.15, 29.35));
  const b: Bod = { c: [PD[0] + 0.18 * blown, PD[1] + STAND * sq + hop, PD[2] + 0.3 * lean - 0.35 * blown], k: 1, ry: lerp(-0.4 + 0.15 * nn * Math.sin(t * 22), 0.2, end), rx: lean - 0.35 * blown - 0.2 * end, rz: 0.05 * Math.sin(t * 9) * (1 - lean) * freeze + 0.07 * nn * Math.sin(t * 22 + 1) }, eyeM = lookAt([MD[0], MD[1] + 0.55, MD[2]], b, sq);
  const f = acting(t, [[0, { smile: 1, open: 0.9, up: 0.7, look: [0.2, 0.8], low: 0.4 }], [29.2, { smile: 0.8, open: 0.4, up: 0.6, look: eyeM, low: 0.2 }, 0.08], [29.46, { smile: 0.35, open: 0.12, up: 0.5, quirk: 1, look: eyeM }, 0.12], [29.72, { smile: 0, open: 0.1, up: 0.9, worry: 0.3, look: [0.1, 1], wide: 1.1 }, 0.08], [29.94, { smile: -0.7, open: 0.6, oh: 0.35, up: 1, worry: 1, look: eyeM, wide: 1.24, pupil: 0.62 }, 0.07], [30.6, { smile: -0.9, open: 0.12, up: 1, worry: 1, look: eyeM, wide: 1.28, pupil: 0.5, wobble: 1 }, 0.05], [PUFF + 0.04, { smile: -0.6, open: 1, oh: 0.8, up: 1, worry: 1, look: [0, 1], wide: 1.3, pupil: 0.55 }, 0.06]]);
  const bk = Math.max(hit(Math.abs(t - 29.6) * 2, 0.12), hit(Math.abs(t - 29.7) * 2, 0.12));
  const no = (s: number): V3 => add3(out([s * 0.56, 0.36, 0.52], b, sq), [0.13 * Math.sin(t * 27 + s * 0.4) * nn, 0.03 * Math.sin(t * 54) * nn, 0]), joy = (s: number): V3 => out([s * 0.62, 0.72, 0.15], b, sq), rest = (s: number): V3 => out([s * 0.55, -0.1, 0.42], b, sq), sky = (s: number): V3 => [b.c[0] + s * 0.62, PD[1] + 1.36, b.c[2] + 0.24];
  const H = (s: number) => lerpV(lerpV(lerpV(joy(s), rest(s), k01(t, 29.2, 29.45)), no(s), k01(t, 29.94, 30.06)), sky(s), end);
  // Lemon's hat: strains, pops, whirls in and lands on top of the party hat
  const hatT = 29.85, off = clamp01((t - hatT) / 0.4), h0 = lemonHatAt(LD, 0.5), h1: V3 = [MD[0] + 0.03, MD[1] + 0.98 + 0.006 * Math.sin(t * 50), MD[2] - 0.06], arc = Math.sin(PI * off), hp: V3 = [lerp(h0[0], h1[0], off) - 0.3 * arc, lerp(h0[1], h1[1], off) + 0.5 * arc, lerp(h0[2], h1[2], off) + 0.4 * arc], hatP: V3 = gone ? add3(h1, [0.9 * puff, 4.4 * puff, -4.5 * puff]) : hp;
  const cam = cu ? camK(t, [[CAKE, MD[0] + 0.28, 0.36, MD[2] + 1.3, MD[0] + 0.02, 0.24, MD[2], 42, 0.03], [INHALE, MD[0] + 0.12, 0.18, MD[2] + 1.1, MD[0] + 0.02, 0.3, MD[2], 43, 0.0]])
    : !gone ? camK(t, [[INHALE, 0.0, 0.22, 4.55, 0.02, 0.52, 2.2, 54, 0.0], [29.9, 0.0, 0.26, 5.1, -0.06, 0.6, 2.2, 54, -0.03], [30.6, -0.1, 0.26, 5.3, -0.13, 0.62, 2.2, 54, 0.02], [PUFF, -0.1, 0.26, 5.2, -0.13, 0.62, 2.2, 54, 0.02]])
    : camK(t, [[PUFF, -0.1, 0.26, 5.2, -0.13, 0.62, 2.2, 54, 0.02], [PUFF + 0.12, 0.02, 0.27, 5.1, -0.04, 0.72, 2.0, 57, 0.0], [PUFF + 0.38, 0.45, 0.4, 4.9, 0.3, 3.4, -0.5, 58, 0.04], [DUR, PD[0] + 0.2, PD[1] + 0.5, PD[2] + 2.78, PD[0] + 0.03, PD[1] + 1.0, PD[2], 50, 0.02]]);
  const bits = suck * (1 - full), M = mothMouth(MD, 0, 1.2, inh);
  return <><Rig c={cam} shake={add3(handheld(t, 0.008), mul([Math.sin(t * 71), Math.sin(t * 83), 0], 0.005 * inh * (1 - gone) + 0.02 * hit(Math.max(0, puff), 0.3) * gone))} />
    <Top t={t} day={1} lit={1}>
      <Moth t={t} at={MD} ry={lerp(0.16, 0.06, k01(t, CAKE, INHALE))} hold={0} cup={gone ? 0 : 1} cupOut={gone ? puff : undefined} glow={0.7 * (1 - k01(t, INHALE, INHALE + 0.4))} glowAt={cu ? [MD[0] + 0.1, 0.55, MD[2] + 0.55] : undefined} smile={cu ? 0.4 : 0.6} awe={cu ? lerp(0.35, 1, up0) : 0} look={cu ? [0, lerp(-0.7, 1, up0)] : [0, 0.65]} tilt={0.05 * Math.sin(t * 3)} inhale={inh} blow={blow} s={1.2} wind={[0, 0, 0.05 * suck]} />
      <Hero t={t} b={b} f={{ ...f, blink: bk }} blinks={false} squash={sq} L={H(-1)} R={H(1)} fL={[PD[0] - 0.2, PD[1] + hop * 0.9, PD[2]]} fR={[PD[0] + 0.2, PD[1] + hop * 0.9, PD[2] + 0.04]} leaf={[0.9 * suck, 0.35 * suck - 0.9 * blown]} whip={0.7 * suck * freeze + (gone ? 1.2 : 0.1)} />
      <Lemon t={t} at={LD} ry={0.5} locks={1} hold={0} hat={t < 29.3 ? 1 : t < hatT ? 1 - 0.6 * k01(t, 29.3, hatT) : 0} look={[0.6, 0.2]} shock={k01(t, hatT, hatT + 0.08)} s={1} />
      {t >= hatT && <LemonHat at={hatP} rot={[6.283 * off, 0, 0.16 * off + (gone ? puff * 9 : 0) + 0.7 * arc]} s={1.05} />}
      <Crowd t={t} n={90} up={1} cheer={1 - k01(t, 29.3, 29.8)} day={1} ground={groundY} />
      {bits > 0.01 && Array.from({ length: 44 }).map((_, i) => { const z = (t * (0.9 + 0.8 * hash(i * 3)) + hash(i)) % 1, a = hash(i * 7) * 6.28, r = 2.5 * (1 - z) ** 1.5 + 0.02, c = ["#7fb84e", "#e8a040", "#a4c84e", "#ff8fb0", "#fff2dc", "#98c95a"][i % 6]; return <mesh key={i} position={[M[0] + r * Math.cos(a + 1.5 * z), Math.max(MD[1] + 0.05, M[1] + 0.02 + r * 0.55 * Math.sin(a + 1.5 * z)), M[2] + 0.12 + r * (0.25 + 0.5 * hash(i * 5))]} rotation={[t * 9 + i, t * 7, i]} scale={[0.03 * (1 - 0.5 * z), 0.06 * (1 + z), 1].map((x) => x * bits * Math.min(1, z * 6, (1 - z) * 9)) as V3}><planeGeometry /><meshStandardMaterial color={c} side={THREE.DoubleSide} /></mesh>; })}
      <Gust t={t} a={puff} from={add3(mothMouth(MD, 0, 1.2, 1), [0, 0.05, 0.05])} to={[0.4, 9.5, -3.2]} w={2.3} k={1} n={170} speed={1.5} day={1} />
      {confetti(t, t - LATE + 1.65)}
    </Top></>;
};

/* ================================================================ THE CUT ================================================================ */
const SHOTS: [number, React.FC<{ t: number }>][] = [[0, Hook], [PLAN, Plan], [GO, Go], [HID, Hid1], [HID2, Hid2], [HID3, Hid3], [TOP, Scale1], [STRIKE - 0.16, AtTop], [KID, Kid], [CHOOSE, AtTop], [DOWN, Down], [14.88, Candle], [WIDE, Wide], [MAN, Man], [WINDOWS, Town], [WINDOWS + 0.47, Break], [RIVER, River1], [RIVER + 0.85, River2], [RIVER + 1.42, They], [UPALL, UpAll], [FIRE, Fire], [DAY, Cheer], [LATE, Late], [CAKE, Cake]];
export const MatchScene: React.FC<{ t: number }> = ({ t }) => {
  let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1][0] - 1e-4) i++; const Shot = SHOTS[i][1];
  dusk(clamp01((t - TICK) / 0.4) * (1 - clamp01((t - FIRE - 0.4) / 1.2))); // blue light turns his orange red: lean the peel toward yellow at night
  return <><Shot key={i} t={t} /><Exposure value={1.05} /><Look bloom={0.5} threshold={1} ao={0} /></>;
};
void [GLOW, cupAt, eyesAt, into, mixV];
