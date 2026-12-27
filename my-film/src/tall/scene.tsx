/* "Every time Pip helps someone, he shrinks." One function per shot; each returns a camera and what stands in front of it.
 * All of it is a pure function of t. Heights come from SIZES. The puddle and the leaf are drawn 25 times life size. */
import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Exposure } from "../core/rig";
import { V3, clamp01, hash, lerp, lerpV, smooth } from "../kit";
import { S } from "../kit/actor";
import { Look } from "../kit/look";
import { add3, hit, ring, spring01, wobble } from "../kit/motion";
import { ANT_HANDS, Ant, Apple, BALL, Balloon, Crumb, DOT, Eye, Glass, GLASS_LENS, KID_HANDS, Kid, Ladybug, Leaf, Pear, Pop, RideMan, SNAIL_SEAT, Shoes, Snail, Sweep, Ticket, balloonAt, leafOn, skin, toLocal, toWorld } from "./cast";
import { G4, Hero, Pose, St, mixG, toB, toW } from "./pip";
import { AGAIN, ANT, BACK, CATCH, DING, DRIP, DUR, FOUND, HOOKED, LANDS, NOBODY, POP1, POP2, POP3, POP4, POP5, PUSH, RETURN, RIDE, SEARCH, SIGN, SIZES, SMILE, SNAIL, SPLASH, TIDY, UPS } from "./timeline";
import { Car, Coaster, DROP_TIME, Fair, PramWheel, Puddle, RIDE_LEN, SEATS, onTrack, rideSpeed, shoreY, waterY } from "./world";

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
const c3 = (t: number, K: number[][]) => curve(t, K) as V3;
const g3 = (t: number, K: [number, G4 | V3][]): G4 => { if (t <= K[0][0]) return [K[0][1][0], K[0][1][1], K[0][1][2], 1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mixG(K[i - 1][1], K[i][1], smooth((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); const q = K[K.length - 1][1]; return [q[0], q[1], q[2], 1]; };
const g4 = (p: V3, w = 1): G4 => [p[0], p[1], p[2], w];
const hand = (t: number, size = 0.006, rough = 0): V3 => [size * (wobble(t, 1.1, 1) + rough * wobble(t, 11, 2)), size * (wobble(t, 1.3, 3) + rough * wobble(t, 13, 4)), 0];
type Shot = { c: number[]; sh?: V3; near?: number; ex?: number; body: React.ReactNode };
const Rig: React.FC<{ s: Shot }> = ({ s: { c: k, sh = [0, 0, 0], near = 0.05 } }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => { camera.position.set(k[0] + sh[0], k[1] + sh[1], k[2] + sh[2]); camera.up.set(0, 1, 0); camera.lookAt(k[3] + sh[0], k[4] + sh[1], k[5]); camera.rotateZ(k[7]); camera.fov = k[6]; camera.near = near; camera.far = 420; camera.updateProjectionMatrix(); });
  return null;
};
/** his height in metres: springs in log space so a pop overshoots and settles at any size */
const idx = (t: number) => { let i = 0; while (i < SIZES.length - 1 && t >= SIZES[i + 1][0]) i++; return i; };
const hAt = (t: number) => { const i = idx(t), [t0, h] = SIZES[i]; if (!i) return h; const p = SIZES[i - 1][1]; return Math.exp(lerp(Math.log(p), Math.log(h), spring01(t - t0, 4.4, 0.4))); };
const sqAt = (t: number) => { const i = idx(t); if (!i) return 1; const [t0, h] = SIZES[i], d = Math.min(1, Math.abs(Math.log(h / SIZES[i - 1][1])) * 1.6); return 1 + (h < SIZES[i - 1][1] ? 0.30 : -0.24) * d * ring(t - t0 + 0.03, 4.4, 5.5); };
const kAt = (t: number) => hAt(t) / 1.2;
const BUZZ = (t: number) => 0.55 + 0.45 * Math.sign(Math.sin(t * 23) + 0.5 * Math.sin(t * 9.1));
const bulbsAt = (t: number) => (t < POP1 ? 5 : t < POP2 + 0.26 ? 5 - on(t, POP1 + 0.26, 0.09) : t < POP3 + 0.24 ? 4 - on(t, POP2 + 0.22, 0.08) : t < POP4 + 0.24 ? 3 - on(t, POP3 + 0.2, 0.08) : t < DING ? 2 - on(t, POP4 + 0.2, 0.08) : t < DING + 0.02 ? 1 : 5);

/* ---------------- small things ---------------- */
const smokeM = new THREE.MeshBasicMaterial({ color: "#e8d6e6", transparent: true, opacity: 0.32, depthWrite: false });
/** little puffs rising from a place */
const Smoke: React.FC<{ a: number; at: V3; s: number; n?: number; len?: number; up?: number }> = ({ a, at, s, n = 7, len = 1.1, up = 1 }) => a <= 0 ? null : <>{Array.from({ length: n }).map((_, i) => { const q = (a - i * 0.07) / (len * (0.7 + 0.5 * hash(i * 3))); if (q <= 0 || q >= 1) return null; const r = s * (0.25 + 0.75 * Math.sqrt(q)) * Math.sin(Math.PI * Math.min(1, q * 1.05)) * 0.55; return <mesh key={i} geometry={BALL} material={smokeM} position={[at[0] + s * ((hash(i * 7) - 0.5) * 1.6 + 0.35 * Math.sin(q * 6 + i)), at[1] + s * up * (0.2 + 3.2 * q), at[2] + s * (hash(i * 5) - 0.5) * 0.9]} scale={r} />; })}</>;
/** a burst of dust sideways, for skids and landings */
const Dust: React.FC<{ a: number; at: V3; s: number; dir?: number }> = ({ a, at, s, dir = 0 }) => a <= 0 || a > 0.5 ? null : <>{Array.from({ length: 8 }).map((_, i) => { const q = a / (0.32 + 0.18 * hash(i)); if (q >= 1) return null; const w = (i / 8) * TAU, e = 1 - (1 - q) ** 2; return <mesh key={i} geometry={BALL} material={smokeM} position={[at[0] + s * (Math.cos(w) * e + dir * e), at[1] + s * 0.25 * e, at[2] + s * Math.sin(w) * e * 0.7]} scale={s * 0.30 * Math.sin(Math.PI * Math.min(1, q + 0.15))} />; })}</>;
const streakM = new THREE.MeshBasicMaterial({ color: "#fff0d8", transparent: true, opacity: 0.42, depthWrite: false });
/** speed lines along x */
const Lines: React.FC<{ t: number; at: V3; w: number; h: number; s: number; v?: number }> = ({ t, at, w, h, s, v = 1 }) => <>{Array.from({ length: 12 }).map((_, i) => { const u = (t * 2.6 * v + hash(i * 3.3)) % 1; return <mesh key={i} geometry={DOT} material={streakM} position={[at[0] + w * (0.5 - u), at[1] + h * (hash(i * 7.7) - 0.2), at[2] - 0.15 * w - 0.4 * w * hash(i * 5)]} scale={[s * (6 + 8 * hash(i)) * Math.sin(PI * u), s * 0.22, s * 0.22]} />; })}</>;
const gumM = skin("#ff6fae", { r: 0.25, coat: 1, rim: 0.5, fill: 0.15 }), boxMs = ["#ff4d7a", "#2f9be0", "#ffb02e", "#8a5cf0", "#22b39a"].map((c) => skin(c, { r: 0.6, rim: 0.4, fill: 0.08 })), creamM = skin("#fff0d8", { r: 0.7, rim: 0.4, fill: 0.08 });
const BOXG = new THREE.BoxGeometry(1, 1, 1), BUCKET = new THREE.CylinderGeometry(1, 0.74, 1, 24, 1, false);
const dotM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff8a1f").multiplyScalar(1.6), toneMapped: false }), glintM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe6a0").multiplyScalar(1.5), transparent: true, depthWrite: false, toneMapped: false });
/** a four-pointed glint that turns */
const Glint: React.FC<{ at: V3; s: number; t: number }> = ({ at, s, t }) => s <= 0 ? null : <group position={at} rotation={[0, 0, 0.6 * Math.sin(t * 2.4)]}>{[0, 1].map((i) => <mesh key={i} geometry={DOT} material={glintM} rotation={[0, 0, (i * PI) / 2]} scale={[s, s * 0.07, s * 0.02]} />)}<mesh geometry={DOT} material={glintM} scale={s * 0.17} /></group>;

/* ==================== the sign: the first and the last picture (lt = seconds from frame 0) ==================== */
const PS: V3 = [0.14, 0, 0.24];
const PEARA: V3 = [-0.64, 0, -0.42], PEARR = -0.42;
const CATCHP: V3 = [-0.42, 0.84, 0.74], BACKP: V3 = [-0.47, 0.80, 0.10];
const AP = [[-0.46, -0.50, 0.42, 0.05], [-0.23, -0.50, 0.95, 0.30], [0, -0.44, 1.05, 0.55], [0.15, -0.42, 1.0, 0.67], [CATCH, ...CATCHP]];
const CS = [
  [-2.80, -0.12, 1.02, 2.62, 0.22, 0.95, 0, 45, -0.03], [-2.0, 0.04, 0.98, 2.66, 0.22, 0.95, 0, 45, 0], [-1.2, 0.08, 0.90, 2.78, 0.12, 0.96, 0, 45, 0.01], [-0.6, 0.05, 0.82, 3.05, 0.06, 0.95, 0, 46, 0.01], [0, 0.03, 0.76, 3.42, 0.06, 0.93, 0, 47, 0],
  [CATCH, -0.02, 0.77, 3.24, 0.05, 0.92, 0, 46, -0.012], [RETURN, -0.09, 0.78, 3.0, 0.03, 0.91, 0, 45, -0.02], [POP1, 0.0, 0.72, 2.86, 0.09, 0.90, 0, 45, 0], [1.44, 0.04, 0.48, 2.7, 0.13, 0.78, 0, 47, 0.006], [1.85, 0.09, 0.40, 2.55, 0.16, 0.84, 0, 50, 0.015], [2.5, 0.16, 0.36, 2.45, 0.19, 0.90, 0, 52, 0.03],
];
const signShot = (lt: number, t: number): Shot => {
  const T = lt < 0 ? t : t + DUR, k = lt < 0 ? 1 : kAt(t), pt = lt - POP1;
  const lean = kf(lt, [-0.3, 0], [0, -0.05], [0.22, -0.16], [CATCH + 0.1, -0.1], [0.55, 0], [RETURN - 0.05, -0.2], [1.0, 0.0]), turn = kf(lt, [-0.5, 0.0], [0, -0.16], [0.25, -0.3], [0.5, 0.05], [0.72, -0.42], [0.9, -0.38], [1.08, 0.05]);
  const hop = lt > -2.75 && lt < -1.4 ? 0.05 * Math.abs(Math.sin((lt + 2.75) * 7.5)) * (1 - on(lt, -1.75, 0.3)) : 0;
  const b: St = { p: [PS[0], hop, PS[2]], ry: turn, rz: -lean * 0.8, k, sq: (lt > 0 ? sqAt(t) : 1) * (1 - 0.07 * hit(lt - CATCH, 0.2) + 0.045 * (on(lt, 0.98, 0.12) - on(lt, POP1, 0.1)) + 0.03 * ring(lt - 1.0, 3, 5)) };
  // the apple: out of the bag, into his glove, back to her
  const dip = 0.07 * Math.sin(clamp01((lt - CATCH) / 0.22) * PI), pearHandL = toWorld([-0.30, 0.70, 0.30], PEARA, PEARR);
  const apple: V3 = lt <= CATCH ? c3(Math.max(-0.46, lt), AP) : lt < RETURN ? add3(c3(lt, [[CATCH, ...CATCHP], [0.56, -0.22, 0.86, 0.86], [RETURN, ...BACKP]]), [0, -dip, 0]) : lerpV(BACKP, pearHandL, on(lt, RETURN, 0.3)), aRot: V3 = lt < CATCH ? [lt * 7, 0.4, 0.3 + lt * 5] : [CATCH * 7, 0.4, 0.3 + CATCH * 5];
  const under: V3 = add3(apple, [0.01, -0.075, -0.01]), hipL: V3 = [-0.60, -0.30, 0.20], hipR: V3 = [0.60, -0.30, 0.20], openL: V3 = [-0.74, -0.05, 0.42];
  const handL: G4 = lt < CATCH ? mixG(lt < -0.45 ? hipL : openL, toB(lerpV(add3(c3(CATCH, AP), [0.03, -0.07, -0.02]), under, on(lt, 0.05, 0.25)), b), lt < 0 ? 0.55 * on(lt, -0.35, 0.35) : 0.55 + 0.45 * on(lt, 0, 0.26)) : lt < RETURN + 0.02 ? g4(toB(under, b)) : pt < 0 ? g3(lt, [[RETURN + 0.02, toB(add3(BACKP, [0.02, -0.07, 0]), b)], [1.08, hipL]]) : g3(pt, [[0.5, hipL], [0.95, [-0.72, -0.36, 0.16]]]);
  const show = on(lt, -2.62, 0.2) * (1 - on(lt, -1.0, 0.3)), away = on(lt, -1.0, 0.35);
  const handR: G4 = lt < 0 ? mixG(mixG(hipR, [0.29, -0.38 + 0.03 * Math.sin(lt * 9), 0.68], show), [0.42, -0.24, -0.42], away * (1 - on(lt, -0.42, 0.36))) : pt < 0 ? g3(lt, [[0, hipR], [0.2, [0.76, -0.12, 0.2]], [0.5, [0.76, -0.12, 0.2]], [0.75, [0.44, -0.26, -0.42]], [0.95, [0.44, -0.26, -0.42]], [1.08, hipR]]) : g3(pt, [[0.5, hipR], [0.95, [0.72, -0.36, 0.16]]]);
  const face: Pose = lt < 0 ? {
    look: [kf(lt, [-2.4, 0.5], [-2.2, 0.0], [-1.6, 0.0], [-0.86, 0.0], [-0.80, -0.75], [-0.62, -0.75], [-0.56, -0.95], [-0.36, -0.95], [-0.30, 0.0], [-0.12, 0.0], [-0.03, -0.75]), kf(lt, [-2.4, 0.55], [-2.2, 0.05], [-0.86, 0.05], [-0.80, 0.0], [-0.56, -0.25], [-0.36, -0.25], [-0.30, 0.03], [-0.12, 0.03], [-0.03, 0.28])],
    smile: kf(lt, [-0.9, 1], [-0.75, 0.35], [-0.35, 0.2], [-0.2, 0.3], [-0.02, 1]), open: kf(lt, [-2.7, 0.75], [-2.0, 0.55], [-1.5, 0.12], [-1.2, 0.5], [-0.9, 0.35], [-0.78, 0.0], [-0.16, 0], [-0.01, 0.92]), squint: kf(lt, [-2.7, 0.3], [-1.9, 0.1], [-1.55, 0.7], [-1.2, 0.6], [-0.95, 0.1], [-0.3, 0]), brow: kf(lt, [-2.7, 0.8], [-1.5, 0.35], [-0.86, 0.3], [-0.78, 0.75], [-0.32, 0.9], [-0.15, 0.15], [0, 1.0]), browL: kf(lt, [-0.3, 0], [-0.22, 0.5], [-0.1, 0]), worry: kf(lt, [-0.9, 0], [-0.75, 0.4], [-0.25, 0.1], [0, 0.15]), wide: kf(lt, [-0.86, 0], [-0.78, 0.4], [-0.3, 0.1], [0, 0.6]), blink: Math.max(hit(lt + 1.95, 0.13), hit(lt + 1.02, 0.12), hit(lt + 0.21, 0.12)), blinks: false, leaf: 0.2 * Math.abs(Math.sin(lt * 7.5)) * (1 - on(lt, -1.75, 0.3)), wind: 0.15,
  } : {
    look: [kf(lt, [0, -0.75], [CATCH, -0.75], [0.42, 0.0], [0.58, 0.0], [0.64, -0.8], [0.92, -0.75], [1.0, 0.05], [1.5, 0.0], [1.6, 0.1]), kf(lt, [0, 0.28], [CATCH, -0.05], [0.42, 0.05], [0.64, 0.05], [1.0, 0.05], [1.46, 0.0], [1.62, 0.55], [1.86, 0.95], [2.5, 1.0])],
    smile: kf(lt, [1.62, 1], [1.9, 0.0], [2.15, -0.7]), open: kf(lt, [0, 0.92], [0.24, 0.8], [0.36, 0.45], [0.5, 0.7], [0.75, 0.35], [0.95, 0.12], [1.12, 0.3], [1.64, 0.28], [1.9, 0.12], [2.08, 0.08], [2.18, 0.22], [2.4, 0.12]), round: kf(lt, [1.95, 0], [2.15, 0.7]), squint: kf(lt, [0.2, 0], [0.45, 0.35], [0.9, 0.2], [1.05, 0.8], [1.42, 0.75], [1.56, 0]), brow: kf(lt, [0, 1.0], [0.4, 0.5], [0.95, 0.4], [1.08, 0.9], [1.44, 0.9], [1.6, 0.6], [1.9, 1.0]), worry: kf(lt, [0, 0.15], [1.6, 0.0], [1.95, 1.0]), wide: kf(lt, [0, 0.6], [0.4, 0], [1.24, 0], [1.3, 0], [1.62, 0.2], [1.9, 0.75]), pup: kf(lt, [1.6, 1], [1.9, 0.75]), blink: Math.max(hit(lt - 0.44, 0.12), hit(lt - 1.01, 0.1), hit(lt - 1.53, 0.14), hit(lt - 2.3, 0.1)), blinks: false, leaf: 0.5 * ring(lt - CATCH, 4, 5) - 0.7 * ring(pt, 4, 4) * (pt > 0 ? 1 : 0), wind: 0.12 + 0.5 * hit(pt, 0.3),
  };
  const jerk = 0.02 * ring(pt, 9, 9);
  return { c: curve(lt, CS), sh: add3(hand(T, 0.008, 0.2), [0, jerk, 0]), body: (
    <Fair t={T} bulbs={lt < 0 ? 5 : bulbsAt(t)} focus={[0, 0.6, 0.1]} span={1.7} ding={lt < -2 ? t - AGAIN + 0.5 : undefined}>
      <Pear t={T} at={PEARA} ry={PEARR} split={lt > -1.3 ? lt + 0.5 : undefined} look={lt < -0.5 ? [0.5, 0.15] : lt < 0.5 ? [0.75, lt < 0.1 ? 0.5 : 0.1] : lt < 1.32 ? [0.9, 0.1] : [0.85, -0.35]} worry={kf(lt, [-0.62, 0], [-0.45, 1], [0.5, 1], [0.85, 0], [1.4, 0], [1.6, 0.7])} joy={kf(lt, [0.75, 0], [0.95, 0.8], [1.3, 0.6], [1.45, 0])} open={kf(lt, [-0.5, 0], [-0.4, 0.8], [0.3, 0.6], [0.6, 0.2], [0.95, 0.5], [1.35, 0.4], [1.5, 0.7], [2.2, 0.3])}
        arms={{ l: lt > 0.35 ? lerpV([-0.37, 0.55, 0.25], toLocal(add3(lt < RETURN ? BACKP : apple, [-0.05, -0.05, 0.02]), PEARA, PEARR), on(lt, 0.42, 0.3)) : lt > -0.5 ? lerpV([-0.37, 0.55, 0.25], [-0.42, 0.92, 0.22], on(lt, -0.48, 0.14) * (1 - on(lt, 0.2, 0.15))) : undefined }} />
      <Hero t={T} b={b} pose={{ ...face, handL, handR }} heldR={lt < -0.36 ? <Ticket at={[0.02, 0.12, 0.10]} rot={[-0.1, -0.15, 0.06 + 0.05 * Math.sin(lt * 9)]} s={0.52} /> : undefined} />
      {lt > -0.46 && <Apple at={apple} rot={aRot} s={0.072} />}
      <Pop a={pt} at={[PS[0], 0.68, 0.5]} s={1.2} />
    </Fair>
  ) };
};

/* ==================== not tall enough ==================== */
const tallShot = (t: number): Shot => {
  const reach = on(t, 2.92, 0.16) * (1 - on(t, 3.40, 0.12)), trem = reach * 0.006 * Math.sin(t * 62), fluff = on(t, 2.6, 0.1) * (1 - on(t, 2.86, 0.08)), tidy = on(t, TIDY - 0.2, 0.18) * (1 - on(t, 4.1, 0.25)), plug = on(t, 4.38, 0.14);
  const b: St = { p: [PS[0], 0, PS[2]], k: kAt(t), sq: sqAt(t) * (1 + 0.085 * reach + trem - 0.05 * on(t, 3.4, 0.14) * (1 - on(t, 3.62, 0.08)) + 0.06 * ring(t - TIDY - 0.12, 5, 5)), rz: 0.035 * Math.sin(t * 13) * reach, ry: kf(t, [2.5, -0.1], [3.4, -0.1], [3.6, -0.18], [4.25, -0.1], [4.4, 0]) };
  const pearAt: V3 = [-0.60, 0, 0.06], pr = 0.8, tip = add3(PS, [0.07, leafOn(hAt(t))[1] + 0.03, 0]), pet: V3 = add3(tip, [-0.04 + 0.03 * Math.sin(t * 17) * tidy, 0.03 + 0.03 * Math.abs(Math.sin(t * 11)) * tidy, 0.03]);
  const c = curve(t, [[2.5, -0.46, 0.34, 2.30, 0.14, 0.92, 0, 50, -0.05], [3.0, -0.36, 0.38, 2.25, 0.14, 0.94, 0, 49, -0.03], [3.45, -0.2, 0.55, 2.15, 0.06, 0.90, 0, 47, -0.01], [3.9, 0.0, 0.70, 1.95, 0.03, 0.84, 0, 45, 0.0], [4.6, 0.12, 0.66, 1.72, 0.12, 0.72, 0, 44, 0.02]]);
  const pose: Pose = { blinks: false, blink: Math.max(hit(t - 2.98, 0.1), kf(t, [3.44, 0], [3.5, 1], [3.66, 1], [3.72, 0]), hit(t - 4.2, 0.12), on(t, 4.44, 0.08)),
    look: [kf(t, [2.55, 0.1], [3.7, 0.1], [3.76, -0.8], [4.05, -0.7], [4.14, 0.1]), kf(t, [2.55, 0.9], [3.4, 1.0], [3.5, -0.3], [3.7, 0], [3.76, 0.35], [4.05, 0.3], [4.14, 0.95], [4.24, 0.95], [4.32, 0])],
    brow: kf(t, [2.6, 0.7], [2.95, 0.2], [3.4, 0.9], [3.5, 0.3], [3.76, 0.9], [4.2, 0.6], [4.4, 0]), worry: kf(t, [2.6, 0.5], [2.95, -0.5], [3.38, 0.2], [3.5, 0.9], [4.1, 0.6], [4.38, -0.9]), smile: kf(t, [2.6, 0.2], [2.95, -0.2], [3.4, -0.3], [3.55, -0.6], [3.8, 0.7], [4.05, 0.4], [4.25, -0.2], [4.4, -0.45]), open: kf(t, [2.6, 0.05], [3.0, 0.25], [3.36, 0.3], [3.45, 0.1], [3.7, 0], [3.8, 0.22], [4.05, 0], [4.45, 0.0]), wide: kf(t, [2.6, 0.3], [3.4, 0.4], [3.5, 0]), squint: kf(t, [2.9, 0], [3.0, 0.3], [3.4, 0]), mx: kf(t, [3.7, 0], [3.8, 0.02], [4.1, 0]),
    up: reach, handR: fluff > 0 && reach < 0.05 ? mixG([0.74, -0.38, 0.16], [0.30, 0.60 + 0.04 * Math.sin(t * 40), 0.16], fluff) : plug > 0 ? mixG([0.72, -0.36, 0.16], [0.545, 0.13, 0.1], plug) : undefined, handL: plug > 0 ? mixG([-0.72, -0.36, 0.16], [-0.545, 0.13, 0.1], plug) : undefined,
    leaf: 0.55 * on(t, 2.66, 0.1) * (1 - on(t, 3.38, 0.1)) - 0.45 * on(t, 3.4, 0.12) * (1 - on(t, 3.6, 0.08)) + 0.3 * on(t, 3.62, 0.08) + 0.25 * ring(t - 3.66, 5, 5) + 0.1 * fluff * Math.sin(t * 40), wind: 0.1 };
  return { c, sh: hand(t, 0.007, 0.3 * reach), body: (
    <Fair t={t} bulbs={bulbsAt(t)} focus={[0, 0.6, 0.1]} span={1.6} ding={t - TIDY - 0.12} dingK={0.55}>
      <Hero t={t} b={b} pose={pose} />
      <Pear t={t} at={pearAt} ry={pr} bag={0} bend={0.10 + 0.12 * tidy} look={t < 3.3 ? [0.2, 0.1] : [0.35, 0.05]} joy={0.45 * tidy} open={0.15 + 0.2 * tidy} arms={{ r: lerpV([0.33, 0.52, 0.2], toLocal(pet, pearAt, pr), tidy), l: undefined }} />
      <RideMan t={t} at={[1.35, 0, -0.75]} ry={-0.5} look={[-0.6, -0.2]} />
    </Fair>
  ) };
};

/* ==================== he helps nobody ==================== */
const STEP = 0.23125, VM = 1.44, MX = -0.35;
const marchZ = (t: number) => -1.45 + VM * (Math.min(t, HOOKED) - NOBODY);
const P2: V3 = [MX, 0, marchZ(HOOKED)];
const Tower: React.FC<{ t: number; at: V3 }> = ({ t, at }) => <group position={at}>{[0, 1, 2, 3, 4].map((i) => { const a = 0.05 * (i + 1) * Math.sin(t * 5.2) + 0.03 * i; return <mesh key={i} geometry={BOXG} material={i % 2 ? creamM : boxMs[i % 5]} position={[a * i * 0.28, 0.1 + i * 0.19, 0]} rotation={[0, i * 0.5, a * 0.9]} scale={[0.30 - 0.025 * i, 0.18, 0.28 - 0.02 * i]} castShadow />; })}</group>;
const marchShot = (t: number): Shot => {
  const st = ((t - NOBODY) / STEP) * PI + PI / 2, z = marchZ(t), beat = Math.abs(Math.sin(st)), la = 0.5 + 0.5 * Math.sin(((t - NOBODY) / STEP) * TAU);
  const b: St = { p: [MX, 0.03 * Math.abs(Math.cos(st)), z], k: kAt(t), rz: 0.085 * Math.sin(st), ry: 0.12 * Math.sin(st), rx: -0.05, sq: 1 + 0.05 * Math.abs(Math.cos(st)) - 0.035 * beat };
  const u = (t - NOBODY) / (HOOKED - NOBODY), c = curve(t, [[NOBODY, MX + 0.42, 0.50, z + 2.05, MX + 0.02, 0.60, z, 50, 0.04], [5.2, MX + 0.12, 0.42, z + 2.35, MX + 0.02, 0.62, z, 52, 0.0], [5.9, MX - 0.28, 0.40, z + 2.45, MX - 0.04, 0.62, z, 52, -0.03], [HOOKED, MX - 0.42, 0.36, z + 2.5, MX - 0.08, 0.58, z, 52, -0.05]]);
  const plum: V3 = [MX - 0.78, 0, -0.72], lime: V3 = [MX + 0.80, 0.42 + 0.16 * u, -0.18], lem: V3 = [MX - 0.80 + 0.12 * Math.sin(t * 5), 0, 0.72];
  const pB: St = { p: [plum[0] + 0.05 * Math.sin(t * 5.2), 0, plum[2]], k: 0.8, rz: 0.12 * Math.sin(t * 5.2), ry: 0.4 }, lB: St = { p: lime, k: 0.72, rz: 0.12 * Math.sin(t * 3), ry: -0.4 }, mB: St = { p: lem, k: 0.76, ry: 0.5 + 0.4 * Math.sin(t * 6), rz: 0.08 * Math.sin(t * 12) };
  return { c, sh: add3(hand(t, 0.008, 0.2), [0, 0.012 * (beat - 0.5), 0]), body: (
    <Fair t={t} bulbs={bulbsAt(t)} focus={[MX, 0.5, z]} span={1.7}>
      <Hero t={t} b={b} pose={{ blinks: false, blink: 1, run: 0.62, stride: st, high: 0.7, handL: [-0.545, 0.13, 0.1, 1], handR: [0.545, 0.13, 0.1, 1], worry: -0.9, brow: -0.25 + 0.2 * la, smile: -0.2, round: 0.35, open: 0.12 + 0.62 * la, leaf: 0.2 * Math.sin(st * 2) }} />
      {/* people who could all do with a hand */}
      {t < 5.95 && <><Hero t={t + 3} b={pB} color="#8d4bb0" pose={{ shoe: "#ffb02e", worry: 1, brow: 0.6, wide: 0.6, open: 0.5, smile: -0.6, look: [0.5, 0.4], handL: [-0.32, -0.05, 0.5, 1], handR: [0.32, -0.05, 0.5, 1], leaf: 0.2 }} /><Tower t={t} at={toW([0, -0.02, 0.60], pB)} /></>}
      {t > 4.9 && <><Hero t={t + 5} b={lB} color="#7cc943" pose={{ shoe: "#ff6fae", worry: 1, brow: 0.8, wide: 1, open: 0.7, round: 0.6, smile: -0.4, look: [-0.7, -0.3], up: 1, kick: 1, tuck: 0.2, handL: [-0.12, 0.86, 0.1, 1], handR: [0.12, 0.92, 0.1, 1] }} />{[[-0.2, 0.62], [0.16, 0.7], [0.0, 0.92], [0.3, 0.98]].map((q, i) => { const h = toW([0, 0.9, 0.1], lB); return <Balloon key={i} t={t + i} knot={add3(h, [q[0], q[1] * 0.8, -0.05 * i])} end={h} s={0.16} taut={1} />; })}</>}
      {t > 5.3 && <><Hero t={t + 7} b={mB} color="#ffd23f" pose={{ shoe: "#2f9be0", run: 0.4, stride: t * 12, handL: [-0.85, 0.12 + 0.1 * Math.sin(t * 11), 0.35, 1], handR: [0.85, 0.05 + 0.1 * Math.sin(t * 13), 0.35, 1], open: 0.5, smile: -0.7, noLeaf: true, worry: 1 }} /><group position={toW([0, 0.36, 0.02], mB)} rotation={[0.1, 0, 0.08 * Math.sin(t * 9)]}><mesh geometry={BUCKET} material={boxMs[0]} rotation={[PI, 0, 0]} scale={[0.37, 0.42, 0.37]} castShadow />{Array.from({ length: 8 }).map((_, i) => { const a = (i / 8) * TAU; return <mesh key={i} geometry={BOXG} material={creamM} position={[0.325 * Math.sin(a), 0, 0.325 * Math.cos(a)]} rotation={[0.23, a, 0, "YXZ"]} scale={[0.11, 0.41, 0.02]} />; })}</group></>}
    </Fair>
  ) };
};

/* ==================== the balloon ==================== */
const KP: V3 = [-1.06, 0, 1.52], KR = 1.05;
const mitt = toWorld([0.285, 0.40, 0.13], KP, KR);
const hookShot = (t: number): Shot => {
  const a = t - HOOKED, slam = ring(a, 3.2, 4.5), eye = on(t, 6.66, 0.07), eye2 = on(t, 6.98, 0.09), close2 = t >= 6.87 && t < 7.2, close = t >= 7.2 && t < 7.53;
  const b: St = { p: P2, k: kAt(t), rx: 0.20 * slam - 0.03, rz: 0.10 * ring(a, 2.4, 3), ry: kf(t, [HOOKED, 0], [6.8, -0.12], [7.2, -0.12], [7.5, -0.05], [7.56, -0.28]), sq: 1 - 0.08 * hit(a, 0.25) };
  const give = on(t, 7.44, 0.15), foot: V3 = toW([-0.25, -0.62 + 0.14 * on(t, 7.0, 0.15) * -1, 0.44 - 0.3 * on(t, 7.0, 0.15)], b), hl: V3 = lerpV(toW([-0.52, 0.02, 0.62], b), add3(mitt, [0.05, 0.03, 0.02]), give);
  const slip = on(t, HOOKED + 0.04, 0.4), knotK = balloonAt(t, mitt), knotP: V3 = add3([-0.62, 1.12, 1.42], [0.12 * Math.sin(a * 7) * Math.exp(-a * 1.8), 0.05 * Math.sin(a * 9) * Math.exp(-a * 2), 0]), knot = lerpV(knotK, knotP, slip), held = t > 7.05;
  const c = close2 ? curve(t, [[6.87, KP[0] + 0.78, 0.40, KP[2] + 0.62, KP[0] - 0.01, 0.43, KP[2], 41, 0.03], [7.2, KP[0] + 0.70, 0.42, KP[2] + 0.55, KP[0], 0.43, KP[2], 38, 0.0]]) : close ? curve(t, [[7.2, MX - 0.08, 0.74, P2[2] + 1.75, MX, 0.60, P2[2], 45, 0], [7.53, MX - 0.02, 0.76, P2[2] + 1.5, MX, 0.62, P2[2], 44, 0]]) : curve(t, [[HOOKED, MX - 0.42, 0.36, P2[2] + 2.5, MX - 0.08, 0.58, P2[2], 52, -0.05], [6.62, -0.66, 0.42, 3.95, -0.58, 0.55, 1.2, 48, 0.02], [6.87, -0.66, 0.46, 3.8, -0.62, 0.56, 1.3, 46, 0.0]]);
  const cry = on(t, 6.7, 0.25);
  return { c, sh: hand(t, 0.007, 0.8 * hit(a, 0.4)), body: (
    <Fair t={t} bulbs={bulbsAt(t)} focus={[-0.65, 0.5, 1.3]} span={1.4}>
      {!close2 && <Hero t={t} b={b} pose={{ blinks: false, lidL: 1 - eye, lidR: 1 - eye2, blink: hit(t - 7.37, 0.14), look: [kf(t, [6.7, -0.9], [7.27, -0.85], [7.32, 0.02], [7.48, 0.02], [7.53, -0.8]), kf(t, [6.7, -0.1], [7.0, -0.35], [7.27, -0.35], [7.32, 0.05], [7.53, -0.3])], smile: kf(t, [6.5, -0.3], [7.0, -0.55], [7.3, -0.3], [7.5, -0.1]), open: kf(t, [HOOKED, 0.6], [6.6, 0.05], [7.2, 0]), round: 0.2, worry: kf(t, [6.5, -0.9], [6.72, 0.2], [7.0, 0.8], [7.3, 0.9]), browL: kf(t, [6.62, 0], [6.7, 1.1], [7.0, 0.5]), brow: kf(t, [6.5, -0.2], [7.0, 0.3], [7.3, 0.8], [7.44, 0.2]), sad: kf(t, [7.1, 0], [7.3, 0.55]),
        footL: g4([-0.25, -0.62 - 0.22 * on(t, 7.0, 0.15), 0.44 - 0.38 * on(t, 7.0, 0.15)]), handL: held ? g4(toB(hl, b)) : g3(t, [[HOOKED, [-0.545, 0.13, 0.1]], [6.55, [-0.95, 0.35, 0.25]], [6.8, [-0.86, 0.05, 0.3]]]), handR: g3(t, [[HOOKED, [0.545, 0.13, 0.1]], [6.55, [0.95, 0.45, 0.1]], [6.85, [0.62, 0.0, 0.3]], [7.2, [0.72, -0.34, 0.18]]]), leaf: -0.25 * on(t, 6.7, 0.2) + 0.5 * slam }} />}
      <Kid t={t} at={KP} ry={KR} worry={cry} open={0.12 + 0.35 * cry * (0.6 + 0.4 * Math.sin(t * 31))} look={close2 ? [kf(t, [6.87, 0.35], [7.02, 0.35], [7.08, 0.12]), kf(t, [6.87, 0.75], [7.02, 0.75], [7.08, 0.38])] : [0.25, 0.4]} hands={{ r: lerpV([0.285, 0.40, 0.13], add3([0.285, 0.40, 0.13], [0.03 * Math.sin(t * 9), 0.10 * give + 0.05 * on(t, 6.5, 0.2), 0.05]), 1) }} blink={hit(t - 7.05, 0.1)} />
      <Balloon t={t} knot={knot} hand={slip < 0.4 ? mitt : held ? hl : undefined} end={held ? add3(hl, [0.05, -0.34, 0.06]) : foot} taut={1 - on(t, 7.05, 0.1)} />
    </Fair>
  ) };
};
const pop2Shot = (t: number): Shot => {
  const a = t - POP2, before = a < 0, h = hAt(t), k = h / 1.2, go = Math.max(0, t - 8.42), fz = P2[2] + 0.02 + 0.10 * on(t, 8.0, 0.2) + 1.5 * go * go;
  const b: St = { p: [MX, before ? 0 : 0.10 * Math.abs(Math.sin(clamp01((t - 8.0) / 0.2) * PI)), before ? P2[2] : fz], k, sq: sqAt(t), ry: kf(t, [POP2, -0.28], [7.72, 0]), rx: -0.12 * on(t, 8.28, 0.1) + 0.32 * on(t, 8.44, 0.1), rz: 0.03 * Math.sin(t * 40) * on(t, 8.26, 0.05) * (1 - on(t, 8.44, 0.05)) };
  const s0 = Math.max(0, t - 7.98), kp = c3(s0, [[0, ...KP], [0.18, -0.95, 0, 1.15], [0.45, -0.25, 0, 0.55], [0.8, 0.85, 0, -0.25], [1.2, 1.9, 0, -1.6]]), kq = c3(s0 + 0.02, [[0, ...KP], [0.18, -0.95, 0, 1.15], [0.45, -0.25, 0, 0.55], [0.8, 0.85, 0, -0.25], [1.2, 1.9, 0, -1.6]]);
  const kr = s0 > 0 ? lerp(KR, Math.atan2(kq[0] - kp[0], kq[2] - kp[2]), on(s0, 0, 0.1)) : KR;
  const c = curve(t, [[7.53, -0.66, 0.60, 4.3, -0.66, 0.56, 1.35, 44, 0], [POP2, -0.64, 0.56, 4.15, -0.62, 0.52, 1.35, 44, 0], [7.8, -0.48, 0.30, 3.3, -0.46, 0.32, 1.3, 43, 0.01], [8.1, -0.40, 0.21, 2.72, -0.36, 0.30, 1.25, 44, 0.015], [8.4, -0.36, 0.19, 2.55, -0.34, 0.27, 1.25, 45, 0], [8.65, -0.32, 0.18, 2.62, -0.33, 0.24, 1.4, 48, -0.02]]);
  const hl = add3(mitt, [0.05, 0.03, 0.02]);
  return { c, near: 0.03, sh: add3(hand(t, 0.006, 0.3), [0, 0.02 * ring(a, 8, 8) + 0.008 * ring(t - 8.2, 9, 10) + 0.008 * ring(t - 8.44, 9, 10), 0]), body: (
    <Fair t={t} bulbs={bulbsAt(t)} focus={[-0.6, 0.35, 1.3]} span={1.2}>
      <Hero t={t} b={b} pose={{ socks: !before, blinks: false, blink: Math.max(hit(t - 7.95, 0.12), hit(t - 8.24, 0.1)), look: [kf(t, [POP2, -0.8], [7.66, 0], [7.80, 0], [7.85, -0.8], [7.97, -0.8], [8.02, -0.3], [8.2, 0.75], [8.28, 0]), kf(t, [POP2, -0.3], [7.66, 0.1], [7.80, 0.1], [7.85, -0.1], [8.02, 0.9], [8.2, 0.7], [8.28, 0])], wide: kf(t, [POP2, 0], [7.64, 1], [7.9, 0.5], [8.25, 0]), smile: kf(t, [7.56, -0.1], [7.64, -0.6], [8.2, -0.4], [8.3, -0.7]), open: kf(t, [7.6, 0], [7.66, 0.5], [7.95, 0.12], [8.22, 0.05], [8.30, 0.75], [8.5, 0.35], [8.65, 0.7]), round: kf(t, [7.6, 0], [7.66, 0.8], [8.0, 0.4], [8.28, 0]), brow: kf(t, [7.6, 0.2], [7.68, 1], [8.2, 0.8], [8.3, -0.3]), worry: kf(t, [7.6, 0.9], [8.2, 0.5], [8.29, -1]),
        run: on(t, 8.42, 0.08), stride: t * 27, handL: before ? g4(toB(hl, b)) : g3(t, [[POP2, [-0.9, 0.7, 0.1]], [7.9, [-0.8, 0.0, 0.3]], [8.22, [-0.7, -0.2, 0.3]], [8.29, [-0.55, -0.05, 0.5]], [8.42, [-0.55, -0.05, 0.5]], [8.43, [-0.55, -0.05, 0.5, 0]]]).map((q, i) => (i === 3 && t > 8.42 ? 0 : q)) as G4, handR: g3(t, [[POP2, before ? [0.72, -0.34, 0.18] : [0.9, 0.7, 0.1]], [7.9, [0.8, 0.0, 0.3]], [8.22, [0.7, -0.2, 0.3]], [8.29, [0.55, -0.05, 0.5]]]).map((q, i) => (i === 3 && t > 8.42 ? 0 : q)) as G4, leaf: -0.6 * ring(a, 4, 4) + 0.3 * on(t, 8.28, 0.06), wind: 0.1 + 0.6 * hit(a, 0.3) }} />
      {!before && <Shoes at={P2} s={0.97 / 1.2} t={t} wobble={0.9 * hit(a, 0.45)} />}
      {[-1, 1].map((d) => <Smoke key={d} a={a - 0.12} at={[P2[0] + d * 0.162, 0.14, P2[2] + 0.02]} s={0.055} n={8} len={1.3} />)}
      <Kid t={t} at={kp} ry={kr} balloon={before ? 0 : 1} joy={before ? 0 : (1 - on(t, 7.98, 0.1)) * on(t, POP2, 0.12)} skip={on(t, 7.98, 0.12)} phase={s0 * 13.5} worry={before ? 0.5 : 0} look={before ? [0.2, 0.3] : [0.1, 0.3]} hands={before ? { r: toLocal(add3(mitt, [0, 0.05, 0]), KP, KR) } : undefined} open={before ? 0.1 : undefined} drag={-on(t, 8.0, 0.2)} />
      {before && <Balloon t={t} knot={add3([-0.66, 1.08, 1.45], [0.02 * Math.sin(t * 5), 0, 0])} hand={hl} end={add3(hl, [0.05, -0.34, 0.06])} />}
      <Pop a={a} at={[MX, 0.5, P2[2] + 0.35]} s={0.97} />
      <Dust a={t - 8.44} at={[MX, 0.02, P2[2] + 0.1]} s={0.16} />
    </Fair>
  ) };
};

/* ==================== nobody: a snail ==================== */
const SN: V3 = [-0.92, 0, 2.2];
const pramX = (t: number) => SN[0] + (9.66 - t) * 3.4;
const Walker: React.FC<{ t: number; at: V3; ry: number; color: string; shoe: string; k?: number; ph?: number }> = ({ t, at, ry, color, shoe, k = 1.15, ph = 0 }) => <Hero t={t + ph} b={{ p: at, ry, k }} color={color} pose={{ shoe, run: 0.75, stride: t * 8.5 + ph, noLeaf: true }} />;
const runShot = (t: number): Shot => {
  const a = t - SNAIL, z = 0.9 + 1.9 * a, st = t * 28, b: St = { p: [-0.9 + 0.06 * Math.sin(t * 9), 0, z], k: kAt(t), rx: 0.26, rz: 0.08 * Math.sin(st), sq: 1 - 0.05 * Math.cos(2 * st) };
  return { c: curve(t, [[SNAIL, -0.98, 0.15, z + 0.98, -0.89, 0.22, z, 55, 0.05], [9.05, -0.78, 0.20, z + 0.84, -0.89, 0.22, z, 57, -0.05]]), near: 0.02, sh: hand(t, 0.012, 1.2), body: (
    <Fair t={t} bulbs={bulbsAt(t)} focus={[-0.9, 0.3, z]} span={0.9}>
      <Hero t={t} b={b} pose={{ socks: true, run: 1, stride: st, worry: -1, brow: -0.25, smile: -0.6, open: 0.5 + 0.3 * Math.sin(t * 31), look: [kf(t, [8.8, 0], [8.86, 0.7], [8.98, 0.7]), 0.05], wind: 0.9, leaf: 0.35 }} />
      <Walker t={t} at={[-0.20 - 1.1 * a, 0, z - 0.42 - 1.9 * a + 0.6]} ry={-PI / 2} color="#7cc943" shoe="#ff6fae" /><Walker t={t} at={[-1.52 + 1.0 * a, 0, 0.55]} ry={PI / 2} color="#8d4bb0" shoe="#ffb02e" ph={2} />
      <Walker t={t} at={[-0.52, 0, 1.78 + 0.5 * a]} ry={0.15} color="#e0304a" shoe="#3f7fd6" ph={1} k={1.3} />
    </Fair>
  ) };
};
const shoveShot = (t: number): Shot => {
  const px = pramX(t), hitT = POP3 - 0.24, sl = 1 - (1 - clamp01((t - hitT) / 0.34)) ** 2.4, sn: V3 = lerpV(SN, [SN[0] - 0.34, 0, SN[2] + 0.42], sl), run = clamp01((t - 9.05) / (hitT - 9.05)), after = clamp01((t - hitT) / 0.24);
  const p: V3 = t < hitT ? lerpV([-0.42, 0, 1.35], [SN[0] + 0.14, 0, SN[2] - 0.20], run) : lerpV([SN[0] + 0.14, 0, SN[2] - 0.20], [SN[0] + 0.02, 0, SN[2] + 0.02], after), b: St = { p, k: kAt(t), ry: -0.72, rx: 0.3 + 0.25 * after, sq: sqAt(t) }, fear = on(t, 9.12, 0.08);
  return { c: curve(t, [[9.05, -1.62, 0.13, 3.02, -0.30, 0.34, 2.0, 60, -0.06], [9.36, -1.56, 0.15, 3.12, -0.55, 0.30, 2.05, 58, -0.02], [9.66, -1.40, 0.13, 3.16, -0.92, 0.17, 2.2, 54, 0.05]]), near: 0.02, sh: add3(hand(t, 0.01, 1.4), [0, 0.012 * ring(t - hitT, 10, 9), 0]), body: (
    <Fair t={t} bulbs={bulbsAt(t)} focus={[-0.8, 0.25, 2.2]} span={0.95}>
      <PramWheel t={t} x={px} z={SN[2]} v={-3.4} />
      <Snail t={t} at={[sn[0], 0.05 * Math.sin(clamp01((t - hitT) / 0.2) * PI), sn[2]]} ry={-0.75 - 1.4 * sl} rz={-0.35 * Math.sin(clamp01((t - hitT) / 0.3) * PI)} fear={fear} stalks={[1 + 0.35 * fear, 1 + 0.35 * fear]} hide={on(t, 9.26, 0.1) * 0.85} look={[kf(t, [9.05, 0], [9.12, 0.9]), 0.4]} open={0.6 * fear} go={0.3} />
      <Hero t={t} b={b} pose={{ socks: true, run: t < hitT ? 1 : 0.5, stride: t * 28, worry: -1, brow: -0.2, smile: -0.6, open: 0.6, look: [0, 0], wind: 0.8, leaf: 0.3, handL: [-0.22, 0.05, 0.62, on(t, 9.24, 0.08)], handR: [0.22, 0.05, 0.62, on(t, 9.24, 0.08)] }} />
      <Dust a={t - hitT} at={[SN[0] - 0.05, 0.03, SN[2]]} s={0.22} dir={-0.6} />
      <Pop a={t - POP3} at={add3(p, [-0.05, 0.2, 0.15])} s={0.42} />
    </Fair>
  ) };
};
const P3: V3 = [SN[0] + 0.02, 0, SN[2] + 0.02];
const nob3Shot = (t: number): Shot => {
  const go = Math.max(0, t - 10.06), duck = 1 - on(t, 9.80, 0.1), mad = on(t, 9.86, 0.05), sn: V3 = [SN[0] - 0.34, 0, SN[2] + 0.42], v: V3 = [0.75, 0, -0.42], b: St = { p: [P3[0] + v[0] * go * go * 3.2, 0.02 * Math.abs(Math.sin(t * 26)) * mad * (go > 0 ? 0 : 1), P3[2] + v[2] * go * go * 3.2], k: kAt(t), ry: 1.85 - 0.0 * go, rx: 0.1 * duck + 0.3 * on(t, 10.06, 0.08), sq: sqAt(t) * (1 - 0.24 * duck * on(t, 9.6, 0.08) + 0.06 * ring(t - 9.82, 5, 5)), rz: 0.05 * Math.sin(t * 50) * mad * (go > 0 ? 0 : 1) };
  return { c: curve(t, [[9.66, -0.52, 0.12, 1.92, -0.95, 0.12, 2.26, 54, 0.05], [9.9, -0.60, 0.075, 1.99, -0.94, 0.095, 2.24, 52, 0.02], [10.35, -0.56, 0.065, 1.93, -0.90, 0.085, 2.24, 56, -0.04]]), near: 0.008, sh: add3(hand(t, 0.003, 1), [0, 0.004 * ring(t - 9.98, 9, 9), 0]), body: (
    <Fair t={t} bulbs={bulbsAt(t)} focus={[-1.0, 0.1, 2.3]} span={0.5}>
      {t < 10.2 && <PramWheel t={t} x={pramX(t)} z={SN[2]} v={-3.4} />}
      <Snail t={t} at={sn} ry={1.9 + 0.2 * Math.sin(t * 6)} joy={on(t, 9.85, 0.12)} hide={0.85 * (1 - on(t, 9.74, 0.12))} look={[0, 0]} rz={0.1 * ring(t - 9.66, 3, 4)} />
      <Hero t={t} b={b} pose={{ socks: true, blinks: false, blink: Math.max(kf(t, [9.6, 0.9], [9.76, 0.9], [9.82, 0]), 0), look: [kf(t, [9.82, -0.5], [9.94, -0.5], [9.98, 0]), kf(t, [9.82, 0.8], [9.94, 0.7], [9.98, 0])], wide: 0.6 * duck, run: on(t, 10.06, 0.05), stride: t * 34, handL: mixG([-0.28, 0.44, 0.22], [-0.70, 0.30 + 0.25 * Math.sin(t * 27), 0.45], 1 - duck).map((q, i) => (i === 3 && go > 0 ? 0 : q)) as G4, handR: mixG([0.28, 0.44, 0.22], [0.70, 0.30 - 0.25 * Math.sin(t * 27), 0.45], 1 - duck).map((q, i) => (i === 3 && go > 0 ? 0 : q)) as G4, worry: lerp(0.9, -1, mad), brow: lerp(0.6, -0.2, mad), smile: -0.6, open: kf(t, [9.8, 0.1], [9.89, 0.85], [10.0, 0.35], [10.08, 0.8], [10.3, 0.5]), wind: 0.3 + 0.7 * on(t, 10.06, 0.05), leaf: 0.3 * mad }} />
      <Dust a={t - 10.08} at={[P3[0], 0.01, P3[2]]} s={0.07} />
    </Fair>
  ) };
};

/* ==================== nobody: an ant ==================== */
const CRA: V3 = [-0.965, 0.030, 0.92];
const antShot = (t: number): Shot => {
  const shoveT = POP4 - 0.19, x = kf(t, [10.35, -1.26], [10.72, -0.915]), back = on(t, 10.98, 0.13), p: V3 = t < 10.98 ? [t < 10.72 ? lerp(-1.24, -0.915, clamp01((t - 10.35) / 0.37)) : x, 0, 0.862] : [lerp(-0.915, -1.045, back), 0, lerp(0.862, 0.885, back)];
  const lunge = on(t, shoveT - 0.06, 0.08), moving = (t < 10.72 ? 1 : 0) + (t > 10.98 && t < 11.08 ? 1 : 0), b: St = { p: [p[0] + 0.030 * lunge, 0, p[2]], k: kAt(t), ry: t < 10.74 ? PI / 2 : t < 10.98 ? lerp(PI / 2, 0.1, on(t, 10.76, 0.1)) : lerp(0.1, PI / 2 - 0.1, on(t, 10.98, 0.07)), rx: (t < 10.72 ? 0.25 : 0) - 0.22 * hit(t - 10.72, 0.18) + 0.42 * on(t, 11.0, 0.1), sq: sqAt(t) * (1 - 0.06 * on(t, 10.8, 0.1) * (1 - on(t, 10.95, 0.05))) };
  const free = clamp01((t - shoveT) / 0.3), cr: V3 = [CRA[0] + 0.075 * (1 - (1 - free) ** 2), CRA[1] + 0.045 * Math.sin(free * PI), CRA[2] + 0.02 * free], push = t < shoveT ? 1 : 0, heave = Math.max(hit(t - 10.59, 0.22), hit(t - 10.89, 0.2));
  return { c: curve(t, [[ANT, -1.08, 0.052, 1.27, -1.03, 0.066, 0.9, 52, 0.04], [10.75, -0.97, 0.050, 1.25, -0.975, 0.074, 0.9, 50, 0], [11.0, -0.97, 0.052, 1.22, -0.98, 0.074, 0.9, 48, -0.02], [11.3, -0.955, 0.042, 1.15, -0.965, 0.050, 0.9, 50, 0.03]]), near: 0.006, sh: add3(hand(t, 0.0018, 1), [0, 0.002 * ring(t - shoveT, 9, 8) + 0.003 * ring(t - 10.69, 9, 9), 0]), body: (
    <Fair t={t} bulbs={bulbsAt(t)} focus={[-1.0, 0.04, 0.9]} span={0.24}>
      <mesh geometry={BALL} material={gumM} position={[CRA[0], 0.002, CRA[2]]} scale={[0.034, 0.008, 0.028]} receiveShadow />
      {t < shoveT + 0.16 && [0, 1, 2].map((i) => <Sweep key={i} pts={[[CRA[0] - 0.014 + 0.014 * i, 0.004, CRA[2] + 0.006 * i], lerpV([CRA[0], 0.004, CRA[2]], cr, 0.55), [cr[0] - 0.008 + 0.008 * i, cr[1] - 0.018, cr[2]]]} r={0.0034 * (1 - 0.7 * free)} m={gumM} seg={8} n={6} />)}
      <Crumb at={cr} rot={[0.4, 0.5, -0.15 * heave - 4 * free]} s={0.027} />
      <Ant t={t} at={[CRA[0] - 0.062 + 0.05 * on(t, shoveT, 0.12), 0, CRA[2] + 0.004]} ry={PI / 2} push={push} worry={push * 0.6} walk={push * 0.4} phase={t * 24} rz={-0.05 * heave} rx={0.5 * hit(t - shoveT, 0.3)} open={push * (0.1 + 0.5 * heave)} look={t < shoveT ? [kf(t, [10.55, 0.2], [10.62, -0.8], [10.82, -0.8], [10.9, 0.2]), 0.4] : [0, 0]} />
      <Hero t={t} b={b} pose={{ socks: true, blinks: false, blink: Math.max(hit(t - 10.86, 0.14), 0), run: moving, stride: t * 36, worry: kf(t, [10.72, -1], [10.84, 0.6], [10.97, -0.8]), brow: kf(t, [10.72, -0.2], [10.84, 0.7], [10.97, -0.1]), smile: -0.6, look: [kf(t, [10.45, 0], [10.5, 0.5], [10.6, 0], [10.78, -0.7], [10.88, -0.7], [10.92, 0], [10.98, 0]), kf(t, [10.78, -0.3], [10.88, 0.1], [10.92, 0.05])], open: kf(t, [10.35, 0.5], [10.75, 0.1], [10.86, 0], [10.97, 0.3], [11.05, 0.8]), sad: 0.4 * on(t, 10.78, 0.08) * (1 - on(t, 10.97, 0.05)), handL: [-0.2, 0.05, 0.6, on(t, 11.0, 0.08)], handR: [0.2, 0.05, 0.6, on(t, 11.0, 0.08)], wind: 0.7 * moving, leaf: 0.3 * moving - 0.2 * on(t, 10.75, 0.1) * (1 - on(t, 10.97, 0.05)) }} />
      <Dust a={t - 10.70} at={[-0.915, 0.004, 0.87]} s={0.05} dir={0.7} /><Dust a={t - shoveT} at={[CRA[0], 0.01, CRA[2]]} s={0.05} dir={0.5} />
      <Pop a={t - POP4} at={add3(b.p, [0.02, 0.06, 0.05])} s={0.16} />
    </Fair>
  ) };
};
const P4: V3 = [-1.0, 0, 0.93];
const antWinShot = (t: number): Shot => {
  const thud = t - 11.62, fly = Math.max(0, thud), ax = lerp(-0.905, -1.12, clamp01((t - 11.44) / 0.62)), lift = on(t, 11.34, 0.12), y = fly > 0 ? 0.62 * fly - 0.4 * fly * fly : 0;
  const b: St = { p: [P4[0], y, P4[2]], k: kAt(t), ry: 0.1, rz: fly * 9, rx: -fly * 5, sq: sqAt(t) * (1 - 0.1 * hit(thud, 0.1)) };
  const shoeY = Math.max(0, 0.9 * (11.62 - t) * 2.4) + 0.012 * Math.max(0, ring(thud, 6, 9));
  return { c: curve(t, [[POP4, -0.985, 0.034, 1.085, -0.985, 0.036, 0.93, 52, 0.03], [11.55, -0.975, 0.021, 1.07, -0.99, 0.036, 0.93, 56, 0.0], [11.7, -0.975, 0.020, 1.075, -0.992, 0.055, 0.93, 58, -0.03], [12.0, -0.975, 0.022, 1.08, -0.995, 0.135, 0.93, 62, -0.1]]), near: 0.003, sh: add3(hand(t, 0.0009, 1), [0, 0.0045 * ring(thud, 8, 7), 0]), body: (
    <Fair t={t} bulbs={bulbsAt(t)} focus={[-1.0, 0.04, 0.92]} span={0.2}>
      <Ant t={t} at={[ax, 0, 0.895]} ry={t < 11.42 ? PI / 2 - 0.9 : -PI / 2 + 0.35} crumb={1} lift={lift} joy={0.9} walk={on(t, 11.42, 0.06)} phase={((ax + 0.905) / (0.52 * 0.085)) * -TAU} look={[0, 0.2]} />
      <Hero t={t} b={b} pose={{ socks: true, blinks: false, blink: hit(t - 11.42, 0.12), look: [kf(t, [11.36, 0], [11.42, 0.7], [11.56, -0.4]), kf(t, [11.36, 0], [11.42, 0.9], [11.56, 0.95])], wide: 0.8, worry: 0.8, brow: 1, open: fly > 0 ? 0.8 : 0.2, round: 0.7, smile: -0.5, handL: fly > 0 ? [-0.9, 0.6, 0.1, 1] : [-0.72, -0.3, 0.2, 1], handR: fly > 0 ? [0.9, 0.6, 0.1, 1] : [0.72, -0.3, 0.2, 1], kick: fly > 0 ? 1 : 0, wind: fly > 0 ? 1 : 0.1 }} />
      {t > 11.3 && <Hero t={t} b={{ p: [-0.79, shoeY, 0.62], ry: 0.25, k: 1.35 }} color="#8d4bb0" pose={{ shoe: "#ffb02e", noLeaf: true }} />}
      <Dust a={thud} at={[-1.0, 0.006, 0.80]} s={0.12} />
    </Fair>
  ) };
};

/* ==================== the puddle (25 times life size) ==================== */
const RAFT0: V3 = [0.42, 0, -0.35], RAFT1: V3 = [3.55, 0, 0.55];
const raftK = (t: number) => 0.44 * smooth((t - PUSH - 0.28) / 0.8) + 0.56 * smooth((t - 15.98) / 0.95);
const raftAt = (t: number): V3 => lerpV(RAFT0, RAFT1, raftK(t));
const splashAt = (t: number) => (t >= SPLASH ? t - SPLASH : -1);
const dripAt = (t: number) => 0.62 + 0.10 * on(t, 12.2, 0.5) + 0.10 * on(t, 13.35, 0.4) + 0.12 * on(t, 15.3, 0.5) + 0.06 * on(t, 16.0, 0.4);
const World: React.FC<{ t: number; children?: React.ReactNode; petal?: boolean }> = ({ t, children, petal = true }) => <Puddle t={t} drip={dripAt(t)} fall={t >= SPLASH - DROP_TIME && t < SPLASH ? t - SPLASH + DROP_TIME : -1} splash={splashAt(t)} raft={raftAt(t)} raftRy={0.25 + 0.5 * raftK(t)} petal={petal}>{children}</Puddle>;
const Baby: React.FC<{ t: number; look: [number, number]; fear: number; joy?: number; ry?: number; open?: number; blink?: number }> = ({ t, look, fear, joy = 0, ry = 0, open, blink }) => { const r = raftAt(t); return <Ladybug t={t} at={[r[0], waterY(r[0], r[2], t, splashAt(t)) + 0.07, r[2]]} ry={ry} sit={1} fear={fear} joy={joy} look={look} s={1.05} open={open} blink={blink} />; };
const PK = 0.94;
const SH: V3 = [-1.95, 0, 3.35];
const posterShot = (t: number): Shot => {
  const a = t - DRIP, land = clamp01(a / 0.2), y = shoreY(SH[0], SH[2]) + 1.6 * (1 - land) * (1 - land * 0.4), im = Math.max(0, a - 0.2);
  const b: St = { p: [SH[0], y, SH[2]], k: PK, ry: lerp(0.5, 1.05, on(t, 12.35, 0.3)), rz: 0.9 * (1 - land), rx: -0.06 * on(t, 12.5, 0.4), sq: 1 - 0.34 * hit(im, 0.22) * (a > 0.2 ? 1 : 0) + 0.12 * ring(im, 4, 5) };
  return { c: curve(t, [[DRIP, -1.55, 1.0, 7.1, -1.45, 1.0, 1.5, 50, -0.05], [12.3, -1.35, 1.05, 7.6, -1.0, 1.45, 0.5, 50, -0.02], [12.9, -0.72, 1.45, 9.6, -0.1, 3.0, -0.5, 46, 0.0], [13.4, -0.5, 1.62, 10.3, 0.0, 3.15, -0.5, 45, 0.0]]), ex: 1, sh: add3(hand(t, 0.03, 0.2), [0, 0.1 * ring(im, 8, 8), 0]), body: (
    <World t={t}><Baby t={t} look={[0.0, 0.9]} fear={1} />
      <Hero t={t} b={b} pose={{ socks: true, blinks: false, blink: Math.max(1 - on(t, 12.24, 0.08), hit(t - 12.42, 0.12)), look: [kf(t, [12.4, 0], [12.5, 0.5]), kf(t, [12.4, 0], [12.55, 0.9])], wide: 0.7 * on(t, 12.45, 0.1), brow: on(t, 12.45, 0.12), worry: 0.8, open: 0.15 + 0.3 * on(t, 12.5, 0.12), round: 0.8, smile: -0.2, handL: g3(t, [[12.0, [-0.9, 0.5, 0.2]], [12.2, [-0.8, -0.1, 0.3]], [12.45, [-0.74, -0.34, 0.2]]]), handR: g3(t, [[12.0, [0.9, 0.5, 0.2]], [12.2, [0.8, -0.1, 0.3]], [12.45, [0.74, -0.34, 0.2]]]), wind: 0.6 * (1 - land), leaf: -0.4 * ring(im, 4, 4) }} />
      <Dust a={a - 0.2} at={[SH[0], y + 0.05, SH[2]]} s={0.7} />
    </World>
  ) };
};
const babyShot = (t: number): Shot => { const r = raftAt(t); return { c: curve(t, [[12.95, r[0] - 0.7, 0.62, r[2] + 3.15, r[0], 1.05, r[2], 40, 0.03], [13.7, r[0] - 0.35, 0.46, r[2] + 2.65, r[0] + 0.02, 1.35, r[2], 50, -0.02]]), sh: hand(t, 0.012, 0.3), body: <World t={t}><Baby t={t} look={[kf(t, [12.95, -0.1], [13.3, 0.05]), kf(t, [13.18, 0.05], [13.26, 0.95])]} fear={1} blink={hit(t - 13.14, 0.12)} open={0.12 + 0.1 * Math.sin(t * 27)} /></World> }; };
/** life size again, from where he stands: the sign over the rim of the puddle, one bulb left */
const backShot = (t: number): Shot => {
  const p: V3 = [-1.62, 0.004, 0.92], b: St = { p, k: 0.045 / 1.2, ry: 2.35 + 0.0 * t, sq: 1 - 0.03 * on(t, 14.1, 0.25) };
  return { c: curve(t, [[13.92, -1.695, 0.030, 1.055, -1.35, 0.33, 0, 62, 0.02], [14.4, -1.70, 0.028, 1.065, -1.33, 0.36, 0, 58, 0.0]]), near: 0.004, sh: hand(t, 0.0008, 0.2), body: <Fair t={t} bulbs={0.25 + 0.75 * (t < 14.12 ? BUZZ(t * 1.6) : 1)} focus={[-1.6, 0.04, 0.9]} span={0.25}><Hero t={t} b={b} pose={{ socks: true, look: [0, 0.8], leaf: -0.25 }} /></Fair> };
};
const faceShot = (t: number): Shot => {
  const first = t < 13.92, y = shoreY(SH[0], SH[2]), turn = first ? kf(t, [13.7, 0.75], [13.76, 0.75], [13.9, -0.9]) : kf(t, [14.4, -0.5], [14.46, -0.5], [14.62, 0.42], [SMILE, 0.42], [15.2, 0.38]);
  const s = on(t, SMILE - 0.02, 0.42), breath = on(t, 14.72, 0.16) * (1 - on(t, SMILE, 0.3)), b: St = { p: [SH[0], y, SH[2]], k: PK, ry: turn, rz: -0.03 * s, rx: 0.02 - 0.04 * breath, sq: 1 + 0.03 * breath - 0.02 * s };
  return { c: first ? curve(t, [[13.7, -1.60, 0.98, 5.75, -1.90, 0.80, 3.3, 43, 0.02], [13.95, -1.75, 0.96, 5.55, -1.92, 0.82, 3.3, 43, 0.0]]) : curve(t, [[14.4, -1.55, 0.86, 5.5, -1.90, 0.75, 3.3, 42, -0.02], [SMILE, -1.62, 0.85, 5.18, -1.92, 0.74, 3.35, 41, 0], [PUSH + 0.05, -1.70, 0.84, 4.98, -1.93, 0.74, 3.35, 40, 0.01]]), sh: hand(t, 0.008, 0.2), body: (
    <World t={t}><Baby t={t} look={[-0.6, 0.1]} fear={1} />
      <Hero t={t} b={b} pose={{ socks: true, blinks: false,
        look: first ? [kf(t, [13.7, 0.7], [13.74, -0.7], [13.9, -0.5]), 0.35] : [kf(t, [14.4, -0.6], [14.48, -0.6], [14.54, 0.75], [14.78, 0.7], [PUSH, 0.62]), kf(t, [14.4, 0.4], [14.54, 0.0], [14.8, 0.02], [14.86, -0.35], [SMILE + 0.04, -0.3], [15.06, 0.0])],
        blink: first ? hit(t - 13.76, 0.12) : Math.max(hit(t - 14.46, 0.12), kf(t, [14.78, 0], [14.85, 1], [14.93, 1], [15.04, 0.12], [PUSH, 0.05])), squint: 0.85 * s, sad: 0.75 * (1 - 0.45 * s), wide: first ? 0.3 : 0.15 * (1 - s), wet: first ? 0.3 : lerp(0.65, 1, s), pup: 1.12, tear: 0,
        brow: first ? 0.6 : lerp(0.45, 0.85, s) + 0.25 * breath, worry: first ? 0.7 : lerp(1.0, 0.72, s), smile: first ? -0.35 : lerp(-0.5, 0.95, s), open: first ? 0.08 : 0.04 * breath, mw: first ? 0.1 : lerp(0.085, 0.135, s), mx: 0.012 * s, leaf: -0.2 + 0.25 * s, handL: g3(t, [[14.4, [-0.72, -0.36, 0.18]], [PUSH - 0.05, [-0.70, -0.30, 0.26]]]), handR: g3(t, [[14.4, [0.72, -0.36, 0.18]], [PUSH - 0.05, [0.70, -0.30, 0.26]]]) }} />
    </World>
  ) };
};
const LEAFP = [[POP5, 0.55, 1.05, 0.05], [16.62, 0.50, 1.7, 0.2], [SPLASH, 0.35, 1.85, 0.6], [17.08, -0.1, 3.4, 1.2], [17.3, -0.55, 4.0, 1.9], [17.6, -0.62, 3.55, 2.6], [17.95, -1.5, 2.85, 3.2], [LANDS, -1.18, 2.12, 3.72]];
const ANTP: V3 = [-1.2, 0, 3.62], ANTS = 2.125;
const antH = (x: number, z: number) => Math.max(shoreY(x, z), -0.1);
const pushShot = (t: number): Shot => {
  const r = raftAt(t), run = clamp01((t - PUSH) / 0.28), wade: V3 = [r[0] - 1.22, 0, r[2] + 0.42], p0: V3 = t < PUSH + 0.28 ? lerpV(SH, [RAFT0[0] - 1.22, 0, RAFT0[2] + 0.42], run) : wade, stop: V3 = [0.42, 0, 0.12], q = on(t, 15.98, 0.18), px = t < 15.98 ? p0 : lerpV(p0, stop, q), p: V3 = [Math.min(px[0], 0.55), shoreY(px[0], px[2]) + 0.42 * Math.sin(run * PI) * (run < 1 ? 1 : 0), px[2]];
  const strain = on(t, 15.52, 0.1) * (1 - on(t, 16.02, 0.1)), free = on(t, 16.04, 0.14), b: St = { p, k: kAt(Math.min(t, POP4 + 1)) * 25, ry: lerp(1.25, 0.55, free), rx: 0.35 * strain + 0.2 * run * (1 - free), sq: 1 - 0.05 * strain * Math.abs(Math.sin(t * 13)) + 0.06 * free, rz: 0 }, gone = t >= POP5, gk = gone ? Math.max(0.001, 1 - (t - POP5) / 0.09) : 1;
  const hL = toB([r[0] - 0.80, 0.22, r[2] + 0.52], b), hR = toB([r[0] - 0.62, 0.22, r[2] + 0.12], b), st = t * 15;
  const c = t < POP5 ? curve(t, [[PUSH, -1.5, 0.85, 7.6, -0.6, 1.0, 0, 50, -0.03], [15.6, -0.4, 0.62, 6.1, 0.1, 1.05, 0, 48, 0], [16.0, 0.55, 0.60, 5.9, 0.9, 1.25, 0, 49, 0.02], [POP5, 0.75, 0.72, 6.9, 0.9, 1.9, 0, 52, 0.0]]) : curve(t, [[POP5, 0.75, 0.72, 6.9, 0.9, 1.9, 0, 52, 0.0], [SPLASH, 0.72, 0.95, 7.9, 0.75, 2.1, 0, 52, 0.01], [17.3, 0.2, 1.7, 8.5, 0.15, 2.3, 0.5, 50, 0], [17.7, -0.6, 2.4, 8.4, -0.6, 2.5, 2.5, 44, -0.01], [18.05, -1.05, 2.1, 8.1, -1.05, 2.05, 3.3, 40, 0], [LANDS, -1.1, 1.75, 7.9, -1.12, 1.45, 3.6, 40, 0.0]]);
  const lp = c3(Math.min(t, LANDS), LEAFP), rock = Math.sin((t - 17.3) * 7.2) * on(t, 17.2, 0.3), ax = lerp(-3.6, ANTP[0], clamp01((t - 17.55) / (LANDS - 17.55)));
  return { c, sh: add3(hand(t, 0.02, 0.4 * strain), [0, 0.16 * ring(t - SPLASH, 7, 6), 0]), body: (
    <World t={t}>
      <Baby t={t} ry={lerp(0, -0.7, on(t, 15.55, 0.2))} look={t < 15.6 ? [-0.5, 0.2] : t < POP5 + 0.1 ? [-0.55, 0.05] : t < 17.2 ? [-0.5, 0.35] : [-0.4, 0.5]} fear={t < POP5 ? lerp(1, 0.35, on(t, 15.75, 0.4)) : lerp(0.35, 0.8, on(t, POP5, 0.1))} open={t > 15.7 && t < POP5 ? 0.12 : 0.3} />
      {gk > 0.002 && <Hero t={t} b={{ ...b, k: (b.k ?? 1) * gk }} pose={{ socks: true, blinks: false, noLeaf: gone, run: t < PUSH + 0.28 ? 1 : 0.55 * (1 - free), stride: t < PUSH + 0.28 ? t * 26 : st, handL: mixG(g4(hL), [-0.70, -0.28, 0.24], free), handR: mixG(g4(hR), [0.72, -0.2, 0.3], free), look: [kf(t, [16.04, 0.2], [16.1, 0.85], [16.2, 0.8], [16.26, 0.1]), kf(t, [16.04, 0], [16.2, 0.05], [16.27, 0.95])], blink: Math.max(0.75 * strain * (0.8 + 0.2 * Math.sin(t * 19)), on(t, 16.31, 0.06)), squint: lerp(0.3, 0.7, free), worry: lerp(-0.9, 0.5, free), brow: lerp(-0.1, 0.7, free), smile: lerp(-0.6, 0.95, free), open: strain * (0.35 + 0.15 * Math.sin(t * 21)), wet: free, leaf: 0.2, wind: 0.2 }} />}
      <Pop a={t - POP5} at={[0.5, 0.65, 0.6]} s={1.15} />
      {t > POP5 && t < LANDS && <Leaf at={lp} rot={[0.35 + 0.3 * rock, 0.3 + (t - POP5) * 1.1, -0.55 * rock + 0.2]} s={1.75} />}
      {t > 17.5 && <Ant t={t} at={[ax, antH(ax, ANTP[2]), ANTP[2]]} ry={0.95} s={ANTS} crumb={1} walk={1} phase={((ax - ANTP[0]) / (0.52 * ANTS)) * TAU} look={[0.1, 0.1]} joy={0.2} />}
    </World>
  ) };
};
const antLeafShot = (t: number): Shot => {
  const a = t - LANDS, y = antH(ANTP[0], ANTP[2]), at: V3 = [ANTP[0], y, ANTP[2]], drop = on(t, 18.92, 0.12), take = on(t, 18.98, 0.16), show = on(t, 19.14, 0.1), run = Math.max(0, t - 19.36), p: V3 = [at[0] + 4.5 * run * run * 3, y, at[2] + 1.0 * run * run * 3], ry = lerp(kf(t, [LANDS, 0.75], [18.45, 0.35]), 1.35, on(t, 19.34, 0.1));
  const head = toWorld([0.02, 0.985, 0.12], p, ry, ANTS), front: V3 = toWorld([0.10, 0.60, 0.36], p, ry, ANTS), high: V3 = toWorld([0.2, 1.06, 0.12], p, ry, ANTS), lp = lerpV(lerpV(head, front, take), high, on(t, 19.32, 0.12)), lr: V3 = [lerp(0.15, 1.25, take) - 0.5 * on(t, 19.32, 0.1), lerp(0.5, 0.2, take), lerp(-0.12 + 0.35 * ring(a, 5, 5), 0.25, take)];
  const gasp = on(t, 19.16, 0.07), cry: V3 = add3(toWorld([0, 1.165, 0.1], at, ry, ANTS), [0.9 * drop, 0, 0.5 * drop]), cf = Math.max(0, t - 18.95);
  return { c: curve(t, [[LANDS, -0.95, 1.45, 7.3, -1.1, 1.38, 3.6, 38, 0.02], [18.9, -0.85, 1.35, 6.7, -1.12, 1.30, 3.6, 38, 0], [19.2, -0.82, 1.28, 6.2, -1.08, 1.22, 3.6, 38, 0], [19.4, -0.7, 1.2, 6.5, -0.9, 1.2, 3.6, 42, 0.02], [SEARCH, 0.0, 1.0, 7.2, 0.6, 1.1, 3.6, 48, 0.05]]), sh: hand(t, 0.012, 0.3 + 0.8 * on(t, 19.36, 0.1)), body: (
    <World t={t}><Baby t={t} ry={-0.6} look={[-0.6, 0.2]} fear={0.6} />
      <Ant t={t} at={p} ry={ry} s={ANTS} crumb={drop > 0 ? 0 : 1} lift={(1 - drop)} stop={on(t, LANDS, 0.06) * (1 - on(t, 18.5, 0.14)) + 0.9 * gasp * (1 - on(t, 19.36, 0.08))} walk={run > 0 ? 1 : 0} phase={t * 30} squash={1 - 0.09 * hit(a, 0.22) + 0.04 * ring(a, 5, 5)} look={[kf(t, [18.44, 0], [18.62, 0], [18.68, 0.85], [18.80, 0.85], [18.86, -0.85], [18.96, -0.8], [19.04, 0.15]), kf(t, [18.40, 0], [18.46, 0.95], [18.62, 0.95], [18.68, 0.1], [19.04, -0.35], [19.18, -0.35], [19.24, 0.1])]} worry={gasp} open={gasp * 0.85 + run} blink={Math.max(hit(t - 18.4, 0.1), hit(t - 19.1, 0.1))} hands={drop > 0 ? { r: toLocal(add3(lp, [-0.12, -0.10, 0.02]), p, ry, ANTS), l: show > 0 && run <= 0 ? [-0.2, 0.62, 0.3] : undefined } : undefined} />
      <Leaf at={lp} rot={[lr[0], ry + lr[1], lr[2]]} s={1.75} />
      {drop > 0 && run < 0.4 && <Crumb at={[cry[0], Math.max(y + 0.3, cry[1] - 7 * cf * cf), cry[2]]} rot={[cf * 6, 0.6, cf * 4]} s={0.36} />}
    </World>
  ) };
};

/* ==================== everyone looks for him ==================== */
const pearLidM = skin("#c3b23f", { r: 0.5, rim: 0.2, fill: 0.08 });
const searchShot = (t: number): Shot => {
  const a = t - SEARCH, pa: V3 = [-0.98, 0, 0.95 + 0.10 * a], ka: V3 = [-1.62 + 0.10 * a, 0, 1.95 + 0.35 * a], sw = Math.sin(t * 3.4), gl: V3 = toWorld([0.20 + 0.16 * sw, 0.20, 0.72], pa, 0.12);
  return { c: curve(t, [[SEARCH, -1.02, 0.10, 3.85, -1.05, 0.42, 1.2, 50, -0.04], [20.55, -1.0, 0.15, 3.55, -1.05, 0.40, 1.2, 50, 0.0]]), near: 0.02, sh: hand(t, 0.007, 0.4), body: (
    <Fair t={t} bulbs={1} focus={[-1.0, 0.3, 1.6]} span={1.3}>
      <Pear t={t} at={pa} ry={0.12} kneel={1} bend={0.62 + 0.05 * sw} worry={0.7} look={[0.3 * sw, -0.55]} bag={0} purse={0} arms={{ r: toLocal(gl, pa, 0.12), l: [-0.34, 0.06, 0.46] }} hold={<Glass at={[0, 0, 0]} rot={[0.5, 0.0, -0.1 + 0.15 * sw]} s={0.115} />} />
      <Kid t={t} at={ka} ry={0.5 + 0.25 * Math.sin(t * 2)} crawl={1} worry={0.8} phase={a * 7} look={[0.4 * Math.sin(t * 4), -0.6]} />
      <Snail t={t} at={[-0.60 - 0.05 * a, 0, 2.35 + 0.1 * a]} ry={-0.35} go={1} fear={0.5} stalks={[1.15 + 0.25 * Math.sin(t * 5), 1.15 - 0.25 * Math.sin(t * 5)]} look={[0.6 * Math.sin(t * 5), -0.3]} />
      <RideMan t={t} at={[-0.30, 0, 0.1]} ry={-0.3} look={[-0.3, -0.7]} jaw={0.12} />
      <Ladybug t={t} at={[-0.92 + 0.15 * Math.sin(t * 3), 0.55 + 0.03 * Math.sin(t * 7), 2.65]} ry={0.3 * Math.sin(t * 3)} fly={1} fear={0.4} look={[0.3 * sw, -0.7]} s={0.075} />
      <Ant t={t} at={[-1.18 + 0.10 * a, 0, 2.7 + 0.42 * a]} ry={0.15} walk={1} phase={a * 60} s={0.095} worry={0.8} look={[0.5 * Math.sin(t * 9), 0]} />
    </Fair>
  ) };
};
const lensShot = (t: number): Shot => {
  const u = (t - 20.55) / 0.75, pa: V3 = [-1.0, 0, 0.9], sw = lerp(-0.16, 0.10, smooth(u * 1.3)), lc: V3 = [-1.0 + sw, 0.235, 1.83], s = 0.135, tilt = -0.2;
  return { c: curve(t, [[20.55, -0.96, 0.055, 2.42, -1.03, 0.30, 1.4, 58, 0.05], [21.3, -0.98, 0.060, 2.22, -0.98, 0.265, 1.4, 58, -0.03]]), near: 0.02, sh: hand(t, 0.004, 0.4), body: (
    <Fair t={t} bulbs={1} focus={[-1.0, 0.3, 1.5]} span={0.9}>
      <Pear t={t} at={pa} ry={0} kneel={1} bend={0.62} worry={0.6} look={[sw * 2, -0.4]} bag={0} purse={0} arms={{ r: toLocal(add3(lc, [0.11, -GLASS_LENS * s * 0.93, 0.02]), pa, 0), l: [-0.38, 0.06, 0.5] }} />
      <Glass at={add3(lc, [0.08, -GLASS_LENS * s, 0.03])} rot={[tilt, 0, 0.30]} s={s} />
      <group position={add3(lc, [-0.055, -0.02, -0.03])} rotation={[tilt, 0, 0]}><Eye at={[0, 0, 0]} r={0.108} side={1} look={[kf(t, [20.6, -0.8], [20.68, 0.1], [20.85, 0.1], [20.92, 0.85], [21.1, 0.85], [21.16, 0.0]), kf(t, [20.6, -0.2], [20.68, -0.5], [21.1, -0.3], [21.16, -0.15])]} blink={hit(t - 20.88, 0.12)} lid={pearLidM} iris={["#2c5f96", "#8fd0f5"]} pup={kf(t, [20.6, 0.7], [21.15, 1.25])} ir={0.72} sad={0.2} lash={0.7} tall={1.02} /></group>
      <Kid t={t} at={[-1.48, 0, 1.25]} ry={0.5} crawl={1} worry={0.8} phase={t * 5} look={[0.4, -0.5]} />
    </Fair>
  ) };
};
const DOTP: V3 = [-1.18, 0.001, 0.96], AF: V3 = [-1.27, 0, 0.94];
const foundShot = (t: number): Shot => {
  const f = on(t, FOUND, 0.08), near = kf(t, [21.3, 0], [21.62, 1]), at: V3 = [lerp(AF[0] - 0.07, AF[0], near), 0, AF[2]], kneel = on(t, 21.95, 0.14);
  const lf = toWorld([0.26, 0.92 - 0.35 * kneel, 0.12], at, 1.0, 0.085);
  return { c: curve(t, [[21.3, -1.13, 0.050, 1.27, -1.235, 0.046, 0.95, 45, 0.03], [FOUND, -1.13, 0.040, 1.20, -1.225, 0.044, 0.95, 44, 0], [UPS[0], -1.135, 0.030, 1.145, -1.215, 0.036, 0.95, 44, -0.02]]), near: 0.004, sh: hand(t, 0.0012, 0.4), body: (
    <Fair t={t} bulbs={1} focus={[-1.2, 0.04, 0.95]} span={0.2}>
      <Ant t={t} at={at} ry={lerp(1.35, 1.0, f)} walk={near < 1 ? 1 : 0} phase={(at[0] / (0.52 * 0.085)) * TAU} stop={hit(t - FOUND, 0.5)} rx={0.16 * kneel} look={t < FOUND ? [kf(t, [21.4, -0.6], [21.5, 0.5]), -0.3] : [0.15, -0.65]} worry={1 - on(t, 21.85, 0.12)} joy={0.75 * on(t, 21.88, 0.14)} open={t < FOUND ? 0.1 : kf(t, [FOUND, 0.8], [21.85, 0.3], [21.98, 0.7])} hands={{ r: toLocal(add3(lf, [-0.006, -0.012, 0]), at, lerp(1.35, 1.0, f), 0.085), ...(kneel > 0 ? { l: lerpV([-0.2, 0.33, 0.2], [0.05, 0.16, 0.48], kneel) } : {}) }} />
      <Leaf at={lf} rot={[0.4, 1.0, 0.5]} s={0.07} />
      <mesh geometry={BALL} material={dotM} position={[DOTP[0], 0.0030 + 0.0022 * Math.abs(Math.sin(t * 11)) * f, DOTP[2]]} scale={0.0026} />
      <Glint at={[DOTP[0], 0.0055, DOTP[2] + 0.004]} s={(0.012 + 0.014 * hit(t - FOUND, 0.6)) * (0.75 + 0.25 * Math.sin(t * 13))} t={t} />
      <Snail t={t} at={[-1.48, 0, 0.55]} ry={0.9} fear={0.4 * (1 - f)} joy={0.6 * f} look={[0.3, -0.4]} />
    </Fair>
  ) };
};

/* ==================== up, up, up ==================== */
const upAnt = (t: number): Shot => {
  const a = t - UPS[0], at: V3 = [-1.2, 0, 0.95], heave = on(t, 22.2, 0.14), ry = 0.15, hp = toWorld(lerpV([0, 0.35, 0.45], ANT_HANDS, heave), at, ry, 0.085), b: St = { p: add3(hp, [0, 0.012 * Math.abs(Math.sin(t * 10)) * on(t, 22.4, 0.1), 0]), k: kAt(t), sq: sqAt(t), ry: 0.1 };
  return { c: curve(t, [[UPS[0], -1.16, 0.026, 1.20, -1.2, 0.060, 0.95, 46, 0.06], [UPS[1], -1.24, 0.022, 1.235, -1.2, 0.085, 0.95, 48, -0.05]]), near: 0.004, sh: hand(t, 0.001, 0.5), body: (
    <Fair t={t} bulbs={1} focus={[-1.2, 0.08, 0.95]} span={0.25}>
      <Ant t={t} at={at} ry={ry} lift={heave} joy={0.9} look={[0, 0.8]} open={0.7} squash={1 - 0.1 * hit(a - 0.02, 0.2)} />
      <Hero t={t} b={b} pose={{ socks: true, blinks: false, blink: Math.max(1 - on(t, 22.34, 0.06), hit(t - 22.42, 0.1)), look: [0, kf(t, [22.4, 0], [22.5, -0.8], [22.66, -0.6], [22.72, 0])], wide: 0.5 * on(t, 22.4, 0.1), brow: 0.8, smile: kf(t, [22.4, 0], [22.6, 1]), open: kf(t, [22.4, 0.1], [22.6, 0.6]), handL: g3(t, [[22.3, [-0.6, 0.4, 0.2]], [22.55, [-0.85, 0.3, 0.2]]]), handR: g3(t, [[22.3, [0.6, 0.4, 0.2]], [22.55, [0.85, 0.3, 0.2]]]), leaf: 0.6 * ring(a, 4, 4) }} />
      <Pop a={a} at={add3(hp, [0, 0.02, 0.03])} s={0.06} up />
      <Snail t={t} at={[-1.42, 0, 0.55]} ry={0.6} joy={0.8} look={[0.3, 0]} />
    </Fair>
  ) };
};
const upSnail = (t: number): Shot => {
  const a = t - UPS[1], x = -1.6 + 1.7 * a, z = 1.45, y = 0.012 * Math.abs(Math.sin(t * 17)), at: V3 = [x, y, z], ry = PI / 2 - 0.25, seat = toWorld(SNAIL_SEAT, at, ry, 0.24), b: St = { p: add3(seat, [0, -0.004, 0]), k: kAt(t), sq: sqAt(t), ry: PI / 2 - 0.75, rx: -0.10, rz: 0.05 * Math.sin(t * 17) };
  return { c: curve(t, [[UPS[1], x + 0.34, 0.12, z + 1.02, x + 0.02, 0.215, z, 48, 0.07], [UPS[2], x + 0.50, 0.10, z + 0.92, x + 0.05, 0.22, z, 50, 0.02]]), near: 0.02, sh: hand(t, 0.005, 1), body: (
    <Fair t={t} bulbs={1} focus={[x, 0.2, z]} span={0.6}>
      <Snail t={t} at={at} ry={ry} go={1} phase={t * 40} joy={0.9} drag={-1} look={[0, 0]} />
      <Hero t={t} b={b} pose={{ socks: true, blinks: false, look: [0.1, 0.1], smile: 1, open: 0.85, brow: 0.9, squint: 0.3, handR: [0.75, 0.42 + 0.03 * Math.sin(t * 30), 0.55, 1], handL: [-0.6, 0.62, -0.1, 1], wind: 0.8, leaf: 0.5 }} />
      <Pop a={a} at={add3(seat, [0.05, 0.09, 0.12])} s={0.17} up />
      <Lines t={t} at={[x, 0.16, z + 0.1]} w={1.2} h={0.36} s={0.012} v={1.4} />
      <Dust a={(t * 3) % 0.5} at={[x - 0.24, 0.02, z]} s={0.09} dir={-1} />
    </Fair>
  ) };
};
const upKid = (t: number): Shot => {
  const a = t - UPS[2], at: V3 = [-0.55, 0, 1.0], ry = lerp(-0.7, 0.45, smooth(a / 0.8)), up = on(t, UPS[2], 0.16), bounce = 0.05 * Math.abs(Math.sin(a * 11)), hd = toWorld(add3(KID_HANDS, [0, 0.0 - 0.25 * (1 - up), 0.03]), add3(at, [0, bounce, 0]), ry), b: St = { p: add3(hd, [0, 0.0, 0]), k: kAt(t), sq: sqAt(t) * (1 - 0.05 * Math.cos(a * 22)), ry: ry * 0.6 };
  return { c: curve(t, [[UPS[2], -0.85, 0.10, 2.35, -0.55, 0.66, 1.0, 56, -0.10], [UPS[3], -0.25, 0.13, 2.45, -0.55, 0.72, 1.0, 54, 0.08]]), near: 0.03, sh: hand(t, 0.006, 0.6), body: (
    <Fair t={t} bulbs={1} focus={[-0.55, 0.6, 1.0]} span={0.9}>
      <Kid t={t} at={add3(at, [0, bounce, 0])} ry={ry} lift={up} joy={1} look={[0, 0.7]} open={0.9} />
      <Hero t={t} b={b} pose={{ socks: true, blinks: false, smile: 1, open: 0.95, squint: 0.55, brow: 1, up: 0, handL: [-0.75, 0.7 + 0.05 * Math.sin(t * 24), 0.1, 1], handR: [0.75, 0.7 + 0.05 * Math.sin(t * 24 + 1), 0.1, 1], look: [0, 0], leaf: 0.4 * Math.sin(a * 22), wind: 0.3 }} />
      <Pop a={a} at={add3(hd, [0, 0.22, 0.25])} s={0.45} up />
    </Fair>
  ) };
};
const upPear = (t: number): Shot => {
  const a = t - UPS[3], fall = clamp01(a / 0.19), y = 0.62 * (1 - fall * fall), inn = fall >= 1, land = a - 0.19, stamp = on(t, 24.56, 0.05) * (1 - on(t, 24.64, 0.04)), b: St = { p: [PS[0], Math.max(0, y), PS[2]], k: kAt(t), sq: sqAt(t) * (inn ? 1 - 0.14 * hit(land, 0.14) : 1.05) }, pa: V3 = [-0.62, 0, 0.0], pr = 0.75;
  return { c: curve(t, [[UPS[3], 0.55, 0.11, 1.95, 0.10, 0.52, 0.24, 58, 0.08], [24.5, 0.42, 0.10, 1.85, 0.12, 0.44, 0.24, 56, 0.02], [24.75, 0.32, 0.16, 1.95, 0.13, 0.55, 0.24, 54, -0.01]]), near: 0.03, sh: add3(hand(t, 0.005, 0.5), [0, 0.02 * ring(land, 9, 8) + 0.012 * ring(t - 24.64, 9, 9), 0]), body: (
    <Fair t={t} bulbs={1} focus={[0, 0.5, 0.2]} span={1.4}>
      <Pear t={t} at={pa} ry={pr} bag={0} joy={0.8} look={[0.4, 0]} arms={{ r: lerpV(toLocal(toW([-0.30, -0.30, 0.38], b), pa, pr), [0.40, 0.86, 0.2], on(t, 24.42, 0.12)), l: lerpV(toLocal(toW([-0.45, -0.25, -0.1], b), pa, pr), [-0.4, 0.86, 0.2], on(t, 24.42, 0.12)) }} />
      <Hero t={t} b={b} pose={{ socks: !inn, blinks: false, smile: 1, open: 0.7, squint: 0.4, brow: 0.8, look: [0, kf(t, [24.4, -0.7], [24.68, -0.6])], footR: [0.24, -0.86 + 0.28 * stamp, 0.04 + 0.1 * stamp, 1], handL: [-0.85, 0.1 + 0.4 * (1 - fall), 0.2, 1], handR: [0.85, 0.1 + 0.4 * (1 - fall), 0.2, 1], leaf: 0.4 * ring(land, 4, 4) }} />
      {!inn && <Shoes at={PS} s={1.16 / 1.2} />}
      <Pop a={a} at={[PS[0], 0.85, 0.7]} s={1.0} up /><Dust a={land} at={[PS[0], 0.03, PS[2] + 0.05]} s={0.32} /><Dust a={t - 24.64} at={[PS[0] + 0.2, 0.03, PS[2] + 0.1]} s={0.16} />
    </Fair>
  ) };
};
const bugPath = (t: number, tip: V3): V3 => { const q = c3(Math.min(t, UPS[4]), [[24.95, -0.75, 1.75, 0.9], [25.15, -0.35, 1.62, 0.95], [25.32, 0.55, 1.48, 0.75], [25.46, 0.34, 1.47, 0.45], [UPS[4], ...tip]]); return t < UPS[4] ? q : tip; };
const hairShot = (t: number): Shot => {
  const d = t - DING, sat = on(t, UPS[4], 0.03), stretch = on(t, 24.82, 0.14) * (1 - on(t, UPS[4], 0.05)), hold = on(t, 24.8, 0.1) * (1 - on(t, DING, 0.05)), h = hAt(t);
  const b: St = { p: PS, k: h / 1.2, sq: sqAt(t) * (1 + 0.012 * stretch), ry: 0 }, dip = 0.022 * sat * (1 - on(t, DING - 0.06, 0.06)) + 0.03 * ring(t - UPS[4], 5, 6), tip: V3 = [PS[0] + 0.135, 1.51 * S * (h / 1.2) * (b.sq ?? 1) + 0.03 - dip, PS[2] + 0.005], bug = bugPath(t, tip), joy = on(t, DING + 0.05, 0.1), jump = joy * 0.0;
  return { c: curve(t, [[24.75, -0.34, 1.02, 1.62, 0.12, 1.10, 0, 47, -0.03], [25.2, -0.22, 1.06, 1.46, 0.15, 1.15, 0, 46, 0], [UPS[4], -0.08, 1.08, 1.40, 0.17, 1.16, 0, 45, 0.01], [DING, -0.06, 1.05, 1.42, 0.16, 1.15, 0, 45, 0.01], [25.95, -0.02, 0.95, 2.0, 0.14, 1.12, 0, 48, -0.01]]), near: 0.03, sh: add3(hand(t, 0.004, 0.3), [0, 0.012 * ring(d, 7, 7), 0]), body: (
    <Fair t={t} bulbs={bulbsAt(t)} ding={d} focus={[0, 0.8, 0.1]} span={1.3}>
      <Pear t={t} at={[-0.66, 0, -0.30]} ry={0.5} bag={0} scale={1.06} joy={joy} look={[0.45, 0.55]} worry={0.5 * hold} open={hold * 0.02 + joy * 0.8} arms={hold > 0.1 ? { l: [-0.10, 0.62, 0.34], r: [0.10, 0.62, 0.34] } : undefined} />
      <Kid t={t} at={[-0.40, 0.42, -0.10]} ry={0.35} joy={joy} look={[0.4, 0.8]} worry={0.5 * hold} open={hold > 0.5 ? 0.05 : undefined} hands={hold > 0.1 ? { l: [-0.07, 0.31, 0.24], r: [0.07, 0.31, 0.24] } : undefined} />
      <Hero t={t} b={{ ...b, p: [PS[0], jump, PS[2]] }} pose={{ blinks: false, blink: Math.max(hit(t - 24.9, 0.1), kf(t, [25.02, 0], [25.08, 1], [25.5, 1], [25.6, 0])), look: [kf(t, [24.8, 0], [25.6, 0.12]), kf(t, [24.8, 0.9], [25.0, 0.95], [25.6, 0.95], [25.74, 0.95], [25.8, 0])], worry: lerp(0.8, 0, joy), brow: lerp(0.5, 1, joy), smile: lerp(-0.2, 1, joy), open: lerp(0.0, 0.95, joy), mw: lerp(0.07, 0.155, joy), squint: 0.4 * joy, wide: 0.4 * sat * (1 - joy), handL: mixG([-0.62, -0.42, 0.1], [-0.8, 0.55, 0.3], joy), handR: mixG([0.62, -0.42, 0.1], [0.78, 0.5, 0.4], joy), leaf: 0.15 * stretch - 0.25 * sat * (1 - joy) }} />
      <Ladybug t={t} at={bug} ry={lerp(1.2 * Math.cos(t * 6), 0.0, sat)} fly={1 - on(t, UPS[4] - 0.02, 0.06)} sit={sat} joy={joy} look={t < UPS[4] ? [0, -0.3] : [-0.1, 0]} s={0.105} />
      <RideMan t={t} at={[0.98, 0, -0.35]} ry={-0.55} jaw={1.05 * on(t, DING + 0.08, 0.08)} look={[-0.55, 0.0]} />
    </Fair>
  ) };
};
const jawShot = (t: number): Shot => {
  const a = t - DING - 0.08, j = 1.1 * clamp01(spring01(a, 3.4, 0.45)), at: V3 = [1.05, 0, -0.3];
  return { c: curve(t, [[25.94, 0.70, 1.30, 1.25, 1.02, 1.40, -0.3, 44, 0.05], [RIDE, 0.78, 1.20, 0.95, 1.03, 1.36, -0.3, 46, -0.03]]), near: 0.03, sh: hand(t, 0.005, 0.6), body: (
    <Fair t={t} bulbs={5} ding={t - DING} focus={[0.9, 1.1, -0.2]} span={1.0}>
      <RideMan t={t} at={at} ry={-0.2} jaw={j} look={[-0.35 + 0.1 * Math.sin(t * 9), -0.05]} />
      <Hero t={t} b={{ p: [PS[0] + 0.02, 0.16 * Math.abs(Math.sin((t - 25.94) * 9)), PS[2]], k: 1.02, ry: 0.5 }} pose={{ blinks: false, smile: 1, open: 1, squint: 0.7, brow: 1, up: 1, look: [0.4, 0.1] }} />
    </Fair>
  ) };
};

/* ==================== the ride ==================== */
const rideShot = (t: number): Shot => {
  const u = (t - RIDE) / RIDE_LEN, sp = clamp01((rideSpeed(u) - 3) / 20), drop = on(t, 27.45, 0.25), bump = 0.02 * sp, top = on(t, 27.0, 0.2) * (1 - on(t, 27.5, 0.1));
  const cams: [number, number, number[][]][] = [
    [RIDE, 27.42, [[RIDE, 1.5, 1.35, 3.7, 0.05, 1.05, 0, 50, 0.06], [26.9, 0.7, 1.75, 3.9, 0, 1.15, -0.1, 50, 0.02], [27.42, 0.15, 2.1, 3.7, 0, 1.2, -0.2, 52, 0]]],
    [27.42, 28.32, [[27.42, -0.4, 0.95, 3.4, 0, 1.25, -0.1, 58, -0.05], [27.8, -0.6, 1.0, 3.2, 0, 1.3, 0, 64, 0.05], [28.32, 0.5, 1.35, 3.3, 0, 1.25, 0, 66, -0.08]]],
    [28.32, 29.12, [[28.32, -3.6, 2.6, 2.6, 0, 0.9, -0.2, 58, 0.18], [28.7, -2.6, 2.9, 4.0, 0, 0.9, 0.2, 58, 0.05], [29.12, -1.0, 2.6, 4.6, 0, 1.0, 0.4, 56, -0.08]]],
    [29.12, AGAIN, [[29.12, 0.5, 1.45, 2.15, 0.03, 1.22, 0, 54, 0.08], [29.6, 0.1, 1.38, 1.95, 0.03, 1.25, 0, 52, -0.02], [AGAIN, -0.26, 1.35, 1.8, 0.02, 1.26, 0, 50, -0.04]]],
  ];
  const s = cams.find((q) => t >= q[0] && t < q[1]) ?? cams[3], k = curve(t, s[2]), w = onTrack(u, [k[0], k[1], k[2]]), l = onTrack(u, [k[3], k[4], k[5]]);
  const j = (n: number): V3 => [bump * wobble(t, 15, n), Math.abs(bump * 1.3 * wobble(t, 17, n + 3)), 0], arms = Math.max(drop, 0.0), fl = (n: number) => 0.06 * Math.sin(t * 27 + n);
  const pip: St = { p: add3([0, 0.36, 0.06], j(1)), k: 1.02, sq: 1 + 0.03 * Math.sin(t * 13) * sp, rx: -0.10 * drop, rz: 0.05 * Math.sin(t * 5) }, tip = toW([0.18, 0.60, 0], pip);
  const kid = add3(SEATS[0], j(4), [0.02, 0.30, 0.02]), pear = add3(SEATS[2], j(7), [0.0, 0.10, -0.05]), man = add3(SEATS[3], j(9), [-0.04, -0.12, 0]), sn = add3(SEATS[4], j(12), [0.03, 0.42, 0.05]);
  return { c: [...w, ...l, k[6], k[7]], near: 0.05, sh: hand(t, 0.01 + 0.03 * sp, 0.4 + sp), body: (
    <Coaster t={t} u={u}>
      <Car t={t} shake={sp} />
      <Hero t={t} b={pip} pose={{ blinks: false, tuck: 1, up: 0, smile: kf(t, [RIDE, 0.8], [27.1, 0.2], [27.4, 0], [27.55, 1]), open: kf(t, [RIDE, 0.3], [27.0, 0.1], [27.25, 0.35], [27.48, 0.3], [27.58, 1.0], [29.3, 0.8], [AGAIN, 1]), round: top, brow: 0.6 + 0.4 * drop, worry: 0.7 * top, wide: kf(t, [27.0, 0.1], [27.3, 1], [28.0, 0.4], [29.0, 0]), squint: kf(t, [28.2, 0], [28.6, 0.6], [29.12, 0.75]), blink: t > 29.5 && t < 29.72 ? kf(t, [29.5, 0], [29.56, 0.95], [29.66, 0.95], [29.72, 0]) : 0, look: [kf(t, [RIDE, -0.5], [26.75, -0.5], [26.82, 0.3], [27.2, 0]), kf(t, [27.0, 0.1], [27.2, -0.5], [27.5, -0.2], [28, 0.1])], handL: mixG([-0.32, 0.0, 0.52], [-0.66 + fl(1), 0.84, 0.05], arms), handR: mixG([0.32, 0.0, 0.52], [0.66 + fl(2), 0.84, 0.05], arms), wind: 0.2 + 0.8 * sp, leaf: 0.1 + 0.3 * sp }} />
      <Ladybug t={t} at={tip} ry={0} sit={1 - 0.0 * drop} fly={0} joy={lerp(0.3, 1, drop)} fear={0.5 * top} s={0.16} look={[0, 0]} drag={-sp} rx={-0.15 * sp} />
      <Kid t={t} at={kid} ry={0.05} joy={Math.max(0.3, drop) * (1 - top)} worry={0.6 * top} look={[0, 0]} open={0.35 + 0.6 * drop} scale={1.12} drag={-sp} hands={drop > 0.5 ? { l: [-0.26 + fl(3), 0.66, 0.05], r: [0.26 + fl(4), 0.66, 0.05] } : { l: [-0.15, 0.34, 0.24], r: [0.15, 0.34, 0.24] }} />
      <Pear t={t} at={pear} ry={-0.05} scale={0.92} bag={0} purse={0} joy={drop} worry={0.7 * top} open={0.2 + 0.7 * drop} look={[0, 0]} arms={drop > 0.5 ? { l: [-0.33 + fl(5), 1.12, 0.12], r: [0.33 + fl(6), 1.12, 0.12] } : { l: [-0.18, 0.60, 0.42], r: [0.18, 0.60, 0.42] }} />
      <RideMan t={t} at={man} scale={0.86} jaw={0.3 + 0.75 * drop} look={[0.1, -0.1]} arms={drop > 0.5 ? { l: [-0.36 + fl(7), 1.75, 0.1], r: [0.36 + fl(8), 1.75, 0.1] } : undefined} />
      <Snail t={t} at={sn} s={0.52} ry={-0.05} joy={drop} fear={0.6 * top} drag={-sp} stalks={[1.15 + 0.1 * Math.sin(t * 21), 1.15 - 0.1 * Math.sin(t * 19)]} look={[0, 0]} />
      <Ant t={t} at={add3([0.42, 0.985, 0.62], j(1))} s={0.24} ry={0.1} joy={drop} worry={0.8 * top} look={[0, 0]} drag={-sp} />
    </Coaster>
  ) };
};

/* ==================== the edit ==================== */
const shotAt = (t: number): Shot =>
  t < SIGN ? signShot(t, t) : t < NOBODY ? tallShot(t) : t < HOOKED ? marchShot(t) : t < 7.53 ? hookShot(t) : t < SNAIL ? pop2Shot(t) : t < 9.05 ? runShot(t) : t < 9.66 ? shoveShot(t) : t < ANT ? nob3Shot(t) : t < POP4 ? antShot(t) : t < DRIP ? antWinShot(t)
    : t < 12.95 ? posterShot(t) : t < BACK ? babyShot(t) : t < 13.92 ? faceShot(t) : t < 14.4 ? backShot(t) : t < PUSH ? faceShot(t) : t < LANDS ? pushShot(t) : t < SEARCH ? antLeafShot(t)
      : t < 20.55 ? searchShot(t) : t < 21.3 ? lensShot(t) : t < UPS[0] ? foundShot(t) : t < UPS[1] ? upAnt(t) : t < UPS[2] ? upSnail(t) : t < UPS[3] ? upKid(t) : t < 24.75 ? upPear(t) : t < 25.94 ? hairShot(t) : t < RIDE ? jawShot(t) : t < AGAIN ? rideShot(t) : signShot(t - DUR, t);
export const TallScene: React.FC<{ t: number }> = ({ t }) => {
  const s = shotAt(Math.min(t, DUR - 0.001));
  return <><Exposure value={s.ex ?? 1} /><Rig s={s} />{s.body}<Look bloom={0.5} threshold={1} ao={0} /></>;
};
