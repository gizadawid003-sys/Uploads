/* Director B: the hook (0 to 4.27) and everything from the giant finger (34.72) to the end. One function per shot, all pure functions of t.
 * AGAIN (64.4 on) and the hook are ONE shot: `lt` runs from -4.2 through 0 to 4.27, so the last picture flows into the first. */
import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Exposure } from "../core/rig";
import { V3, clamp01, hash, lerp, lerpV, smooth } from "../kit";
import { Look } from "../kit/look";
import { add3, hit, ring, spring01, talk, wobble } from "../kit/motion";
import { DOT, MID, Pop, Sweep, skin } from "../tall/cast";
import { G4, Hero, Pose, St, mixG, toB, toW } from "../tall/pip";
import type { Row } from "./board";
import { Clive, CliveBrush, CliveTowel, GiantHand, giantPad, NanL, NanPen, SnailPip, Tache, Tie, Trainer, cliveHand, nanAt, snailFace } from "./cast";
import { BOARD, Bath, CLIVE_SEAT, CLOTH_GRIP, Cloth, Debris, Kitchen, Puffs, clothAt, penAt, rowBox } from "./kitchen";
import { BergFar, Lane, ShoeRain } from "./outside";
import { AGAIN, BACK_C, BURST, CLICK, CLOTH, DUR, EYES, GHOST, GONE_C, HAND, HAPPENS, HUGS, INK, MEFACE, MON, NANFACE, NOTYET, POOF, POP, POP2, RAIN, READS, READTOP, SMEAR0, SMEAR1, SNAILFACE, SPECS, STOPS, TACHEOFF, THUMB, TOP, TOUCH, VO, WIPE_D, WIPE_S, rowsAt, smearAt } from "./timeline";

const PI = Math.PI, TAU = PI * 2;
/* ---------------- time helpers (as in src/tall/scene.tsx) ---------------- */
type K1 = [number, number];
const kf = (t: number, ...k: K1[]) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) return lerp(k[i - 1][1], k[i][1], smooth((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return k[k.length - 1][1]; };
const on = (t: number, a: number, d: number) => smooth((t - a) / d);
const lin = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const curve = (t: number, K: number[][]): number[] => {
  const n = K.length; let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], h = b[0] - a[0], u = clamp01((t - a[0]) / h), m = (j: number, c: number) => { const p = K[Math.max(0, j - 1)], q = K[Math.min(n - 1, j + 1)]; return (q[c] - p[c]) / (q[0] - p[0]); };
  const u2 = u * u, u3 = u2 * u; return a.slice(1).map((_, c) => (2 * u3 - 3 * u2 + 1) * a[c + 1] + (u3 - 2 * u2 + u) * h * m(i, c + 1) + (-2 * u3 + 3 * u2) * b[c + 1] + (u3 - u2) * h * m(i + 1, c + 1));
};
const g3 = (t: number, K: [number, G4 | V3][]): G4 => { if (t <= K[0][0]) return [K[0][1][0], K[0][1][1], K[0][1][2], 1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mixG(K[i - 1][1], K[i][1], smooth((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); const q = K[K.length - 1][1]; return [q[0], q[1], q[2], 1]; };
const g4 = (p: V3, w = 1): G4 => [p[0], p[1], p[2], w];
const hand = (t: number, size = 0.006, rough = 0): V3 => [size * (wobble(t, 1.1, 1) + rough * wobble(t, 11, 2)), size * (wobble(t, 1.3, 3) + rough * wobble(t, 13, 4)), 0];
type Shot = { c: number[]; sh?: V3; near?: number; ex?: number; up?: V3; body: React.ReactNode };
const Rig: React.FC<{ s: Shot }> = ({ s: { c: k, sh = [0, 0, 0], near = 0.05, up = [0, 1, 0] } }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => { camera.position.set(k[0] + sh[0], k[1] + sh[1], k[2] + sh[2]); camera.up.set(...up); camera.lookAt(k[3] + sh[0], k[4] + sh[1], k[5]); camera.rotateZ(k[7] ?? 0); camera.fov = k[6]; camera.near = near; camera.far = 420; camera.updateProjectionMatrix(); });
  return null;
};
/** crawling: a slide at every beat of the sound, [time, metres] */
const surge = (t: number, len: number, ...k: K1[]) => k.reduce((a, [at, d]) => a + d * on(t, at - 0.02, len), 0);
/** how far a mouth is open while `who` speaks */
const say = (t: number, who: string, k = 1) => { let m = 0; for (const l of VO.lines) if ((l as unknown as { who: string }).who === who && t > l.start - 0.05 && t < l.end + 0.05) m = Math.max(m, talk(t, l)); return m * k; };
const turnY = (p: V3, a: number): V3 => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];
/** a point given in Nan's own units, in the world */
const nanP = (at: V3, ry: number, p: V3): V3 => add3(at, turnY([p[0] * 0.72, p[1] * 0.72, p[2] * 0.72], ry));
/** where he has to turn to look at (x, z) */
const toward = (p: V3, c: number[]) => Math.atan2(c[0] - p[0], c[2] - p[2]);

const NAT: V3 = [-0.62, 0.30, 0.42]; // Nan on her stool
const SS = 0.72; // the snail: his head is as tall as a letter of the top line
const UPB: V3 = [0, 0, 1];
/** in the macro shots the old line is close enough to read */
const near = (rows: Row[], fade: number) => rows.map((r) => (r.id === "someone" ? { ...r, fade } : r));
/** yellow duster lying on the glass where a row is being wiped, and where the hand on it is */
const Duster: React.FC<{ t: number; at: V3; s?: number; rz?: number; squash?: number }> = ({ t, at, s = 0.8, rz = -PI / 2, squash = 0 }) => <Cloth t={t} at={at} rz={rz} s={s} squash={squash} />;
const grip = (at: V3, s = 0.8): V3 => [at[0] + CLOTH_GRIP[0] * s, at[1] + CLOTH_GRIP[1] * s, at[2] + CLOTH_GRIP[2] * s];

/* ==================== AGAIN and the hook: one shot. lt = seconds from frame 0 ==================== */
const HC = [
  [-4.2, -0.22, 1.06, 2.05, -0.52, 0.93, 0.42, 47, 0.02], [-3.2, -0.24, 1.04, 2.28, -0.38, 0.98, 0.35, 49, 0.01], [-2.45, -0.38, 1.08, 3.00, -0.10, 0.72, 0.46, 57, 0], [-1.75, -0.52, 1.16, 3.36, 0.04, 0.48, 0.55, 63, -0.01],
  [-0.8, -0.53, 1.17, 3.40, 0.02, 0.47, 0.56, 64, 0], [0, -0.53, 1.17, 3.40, 0.02, 0.47, 0.56, 64, 0], [1.5, -0.50, 1.17, 3.34, 0.02, 0.49, 0.56, 63, 0.006], [2.5, -0.47, 1.17, 3.28, 0.02, 0.45, 0.56, 62, 0.01], [3.42, -0.42, 1.16, 3.15, 0.03, 0.42, 0.55, 60, 0], [4.3, -0.38, 1.15, 3.06, 0.05, 0.43, 0.50, 58, -0.01],
];
const PA: V3 = [0.64, 0, 1.05], PB: V3 = [0.08, 0, 1.70];
/* Clive: lands, gets his towel, waddles out from behind Pip (six steps from 66.96), glares, then comes past the lens (steps from 0.48) and leaves on the left. One step = 0.162 m at his size here */
const CS = 1.2, STEP = 0.162, BEAT = 0.285, CP: [number, V3][] = [[0, [0.21, 0, 0.75]], [6 * STEP, [-0.555, 0, 1.33]], [6 * STEP + 0.90, [-0.60, 0, 2.23]], [6 * STEP + 1.12, [-0.70, 0, 2.42]], [6 * STEP + 1.5, [-1.05, 0, 2.55]]];
const cliveWalk = (lt: number) => STEP * (Math.min(6, Math.max(0, (lt + DUR - 66.96) / BEAT + 1)) + Math.max(0, (lt - 0.48) / BEAT + 1));
const cliveAt = (w: number): [V3, number] => { let i = 1; while (i < CP.length - 1 && w > CP[i][0]) i++; const [a, p] = CP[i - 1], [b, q] = CP[i], P = lerpV(p, q, (w - a) / (b - a)), dir = (j: number) => Math.atan2(CP[j][1][0] - CP[j - 1][1][0], CP[j][1][2] - CP[j - 1][1][2]), e = 0.16, d0 = i > 1 ? dir(i - 1) : dir(i), d1 = i < CP.length - 1 ? dir(i + 1) : dir(i), ry = w - a < e ? lerp(d0, dir(i), 0.5 + 0.5 * smooth((w - a) / e)) : b - w < e ? lerp(dir(i), d1, 0.5 * smooth(1 - (b - w) / e)) : dir(i); return [P, ry]; };
const hookShot = (t: number): Shot => {
  const lt = t < MON ? t : t - DUR, T = lt + DUR, c = curve(lt, HC), jump = lt > 0 ? ring(lt - HAPPENS, 3.4, 4.2) : 0, thud = ring(lt + 2.2, 5, 7);
  // Pip: watches her, slides in to the lens, whispers
  const slide = spring01(lt + 1.98, 1.9, 0.66), pull = kf(lt, [2.4, 0], [3.42, 0.10]), hopP = 0.13 * Math.sin(PI * lin(lt, -1.98, -1.68)) + 0.05 * Math.max(0, jump) + 0.02 * Math.max(0, thud);
  const p: V3 = [lerp(PA[0], PB[0], slide) - 0.7 * pull, hopP, lerp(PA[2], PB[2], slide) - pull], face = toward(p, c);
  const back = on(lt, 0.60, 0.14) * (1 - on(lt, 1.14, 0.14)), back2 = on(lt, 2.62, 0.14) * (1 - on(lt, 3.26, 0.14)), hap = on(lt, 3.42, 0.1);
  const b: St = { p, k: lerp(1, 0.82, clamp01(slide)), ry: (lt < -1.9 ? kf(lt, [-4.2, -1.0], [-2.7, -0.95], [-2.5, face], [-2.3, face], [-2.18, -0.9], [-2.05, -0.8], [-1.92, face]) : face) - 0.30 * back - 0.22 * back2, rx: kf(lt, [-1.9, 0], [-1.45, 0.20], [-0.3, 0.15], [0.1, 0.19]) - 0.15 * back - 0.12 * back2 - 0.06 * hap, rz: kf(lt, [-1.98, 0], [-1.85, 0.22], [-1.4, 0.10], [3.4, 0.09], [3.55, -0.04]) + 0.012 * Math.sin(lt * 2.1), sq: (1 + 0.05 * ring(lt + 1.68, 3.2, 5) + 0.07 * jump) * (1 - 0.06 * hit(lt + 2.02, 0.1)) };
  const kid = say(t, "kid"), cup: V3 = [-0.238 + 0.008 * Math.sin(lt * 7), 0.035 + 0.010 * Math.sin(lt * 5), 0.515], cupK = on(lt, -1.75, 0.25), rest: V3 = [-0.66, -0.38, 0.20];
  const handL: G4 = lt < 2.5 ? mixG(rest, cup, cupK) : g3(lt, [[2.5, cup], [2.78, [-0.82, 0.22, 0.10]], [3.24, [-0.84, 0.28, 0.06]], [3.46, [-0.66, 0.02, 0.44]], [4.2, [-0.68, -0.02, 0.42]]]);
  const handR: G4 = g3(lt, [[-2.0, [0.70, -0.38, 0.18]], [-1.7, [0.95, 0.10, 0.1]], [-1.3, [0.60, -0.40, 0.30]], [3.3, [0.60, -0.40, 0.30]], [3.48, [0.70, 0.04, 0.42]], [4.2, [0.70, 0.0, 0.40]]]);
  const pose: Pose = {
    look: [kf(lt, [-4.2, -0.7], [-2.62, -0.6], [-2.5, 0], [-2.3, 0], [-2.2, -0.9], [-1.95, -0.6], [-1.85, 0], [0.50, 0.0], [0.57, -0.95], [1.14, -0.95], [1.20, 0.0], [2.54, 0.0], [2.61, -0.9], [3.24, -0.9], [3.31, 0.0]), kf(lt, [-4.2, 0.3], [-2.62, 0.3], [-2.5, 0.05], [-2.2, -0.3], [-1.85, 0.16], [0.5, 0.16], [0.57, 0.42], [1.14, 0.42], [1.20, 0.16], [2.54, 0.14], [2.61, 0.5], [3.24, 0.5], [3.31, 0.12])],
    blinks: false, blink: Math.max(hit(lt + 2.5, 0.12), hit(lt + 1.88, 0.12), hit(lt + 0.98, 0.13), hit(lt - 0.55, 0.1), hit(lt - 1.18, 0.12), hit(lt - 2.0, 0.12), hit(lt - 3.29, 0.12)),
    smile: kf(lt, [-4.2, 0.9], [-2.3, 0.8], [-2.15, 0.1], [-1.7, 0.35], [-0.6, 0.55], [-0.1, 0.7], [0.4, 0.35], [3.3, 0.3], [3.5, 1]), open: lt < -1.9 ? 0.04 + 0.4 * hit(lt + 2.18, 0.35) : Math.max(0.03, kid * lerp(0.50, 0.9, hap)), round: 0.30 * kid * (1 - hap), mw: lt > -1.9 ? lerp(0.10, 0.15, hap) : undefined, mx: lt > -1.7 && lt < 3.4 ? -0.015 : 0,
    squint: kf(lt, [-2.0, 0], [-1.6, 0.42], [-0.7, 0.35], [-0.3, 0.55], [0, 0.30], [0.5, 0.2], [0.62, 0], [1.2, 0], [1.4, 0.36], [2.5, 0.3], [2.7, 0], [3.42, 0]), wide: kf(lt, [-2.25, 0], [-2.12, 0.8], [-1.8, 0.1], [0.50, 0], [0.62, 0.45], [1.1, 0.35], [1.3, 0], [3.38, 0], [3.5, 0.8], [4.3, 0.5]),
    brow: kf(lt, [-4.2, 0.4], [-2.15, 0.9], [-1.7, 0.1], [-1.55, 0.15], [-1.15, 0.85], [-0.8, 0.7], [-0.2, 0.35], [0.1, 0.5], [0.7, 0.7], [1.3, 0.2], [1.9, 0.5], [2.6, 0.4], [3.38, 0.2], [3.5, 1.1], [4.3, 0.9]), browR: kf(lt, [-0.6, 0], [-0.4, 0.4], [0.2, 0.25], [1.3, 0.5], [2.4, 0.2], [3.4, 0]), worry: kf(lt, [0.5, 0], [0.7, 0.5], [1.15, 0.4], [1.4, -0.1], [3.3, 0]),
    handL, handR, leaf: 0.35 * ring(lt + 1.9, 3, 3.5) + 0.5 * jump + 0.06 * Math.sin(lt * 2.3), leafZ: 0.2, wind: 0.12,
  };
  // Nan: glasses up, turns to her board, writes, looks round, winks, goes over it again, dots it
  const up = on(lt, -4.12, 0.30), ry = kf(lt, [-4.2, 0.55], [-3.62, 0.62], [-3.15, 1.72], [-1.45, 1.72], [-1.08, 0.50], [-0.50, 0.48], [-0.05, 1.28], [4.3, 1.28]), away = (1 - on(lt, -3.35, 0.35)) + on(lt, -1.6, 0.25) * (1 - on(lt, -0.28, 0.28));
  const k = lt < 0 ? lin(t, 65.45, 66.35) : lerp(0.02, 1, lin(lt, 0.15, 3.05)), jab = lt > 3.05 ? (lt < HAPPENS ? 0.13 * on(lt, 3.08, 0.22) * (1 - on(lt, HAPPENS - 0.07, 0.07)) : 0.10 * on(lt, 3.6, 0.3)) : 0, pen0 = add3(penAt("defrost", k), [jab * 0.3, jab * 0.35, jab]);
  const hold = nanP(NAT, ry, [-0.46, 0.44, 0.52]), penW = lerpV(pen0, hold, clamp01(away));
  const lensR = nanP(NAT, ry, [0.33, 0.90, 0.50]), bunR = nanP(NAT, ry, [0.30, 1.30, 0.22]), restR = nanP(NAT, ry, [0.30, 0.42, 0.56]), handN = lt < -3.4 ? (lt < -3.8 ? lerpV(lensR, bunR, up) : lerpV(bunR, restR, on(lt, -3.8, 0.35))) : restR;
  const wink = on(lt, -0.82, 0.08) * (1 - on(lt, -0.54, 0.10));
  const wd = cliveWalk(lt), [cg, cry] = cliveAt(wd), fall = lin(lt, -2.42, -2.20), cp: V3 = [cg[0], 2.6 * (1 - fall * fall), cg[2]], cRy = lt < -1.9 ? -0.15 : cry, stare = Math.atan2(c[0] - cp[0], c[2] - cp[2]) - cRy, tq = lin(lt, -2.34, -2.0), hdT = cliveHand([cg[0], 0, cg[2]], cRy, CS, 1, { t: T, towel: 1 });
  const cLook = clamp01(Math.abs(stare) / 1.25) * Math.sign(stare), watch = lt < -1.9 ? 0.15 : lt < 0 ? kf(lt, [-1.9, 0.15], [-1.5, cLook * 0.6], [-0.4, cLook]) : cLook;
  return { c, sh: add3(hand(T, 0.007, 0.15), [0, 0.030 * jump + 0.022 * thud, 0]), body: (
    <Kitchen t={T} rows={rowsAt(t)} pen={null} shadowAt={[-0.2, 0.8, 1.2]} shadowSize={1.9} outside={<BergFar t={T} x={2.75 + 0.27 * lt} at={[1.35, -0.55, -6]} />}>
      <NanL t={T} at={add3(NAT, [0, 0.03 * Math.max(0, jump), 0])} ry={ry} specs={1 - up} handL={penW} holdPen="L" viaL={away < 0.5 ? [lerp(-0.26, penW[0], 0.2), 0.76, 0.74] : undefined} handR={handN} mouth={say(t, "nan")} hum={lt > 0.1 && lt < 3 ? 0.4 : 0} joy={kf(lt, [-4.2, 0.9], [-3.4, 0.5], [-1.2, 0.2], [-0.9, 1], [-0.4, 0.8], [0, 0.4])} look={[kf(lt, [-4.2, 0.35], [-3.7, 0.1], [-3.3, 0.6], [-1.6, 0.6], [-1.3, 0], [-0.5, 0], [-0.3, 0.6]), kf(lt, [-4.2, -0.1], [-3.3, 0.45], [-1.6, 0.4], [-1.2, 0.0], [-0.4, 0.0], [0, 0.45])]} blink={Math.max(hit(lt + 3.55, 0.16), hit(lt + 1.35, 0.14), hit(lt - 1.9, 0.12))} wink={wink} nod={wink * 0.8} lean={lt > -3.2 && away < 0.5 ? -0.10 : 0.08 * wink} />
      {lt > -2.45 && lt < 2.6 && <Clive t={T} at={cp} ry={cRy} s={CS} walk={wd} tache={1} towel={lt < -2.02 ? 0.02 : 1} glare={kf(lt, [-2.0, 0.3], [-1.5, 1], [2, 1])} look={[watch, 0.22]} brow={kf(lt, [-1.9, 0], [-1.7, 0.8], [-0.7, 0]) + kf(lt, [0.3, 0], [0.7, 0.9])} open={0.9 * hit(lt + 1.94, 0.28)} blink={hit(lt - 0.12, 0.26)} squash={1 - 0.24 * ring(lt + 2.21, 4, 6) - 0.05 * hit(lt + 2.0, 0.2)} />}
      {lt > -2.34 && lt < -2.02 && <CliveTowel t={T} a={0.04} s={CS} from={[hdT[0], hdT[1] + 1.8 * (1 - tq * tq), hdT[2]]} />}
      <Hero t={T} b={b} pose={pose} />
      {lt > HAPPENS && <Glints a={lt - HAPPENS} at={add3(penAt("defrost", 1), [0.01, 0, 0.03])} s={0.10} />}
    </Kitchen>
  ) };
};
const glintM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe6a0").multiplyScalar(1.4), transparent: true, depthWrite: false, toneMapped: false });
/** a little burst of sparks where something has just come true */
const Glints: React.FC<{ a: number; at: V3; s: number; n?: number }> = ({ a, at, s, n = 9 }) => a <= 0 || a > 0.55 ? null : <>{Array.from({ length: n }).map((_, i) => { const w = (i / n) * TAU + 0.3, q = a / 0.55, r = s * (0.25 + 1.1 * (1 - (1 - q) ** 3)), l = s * 0.26 * Math.sin(PI * Math.min(1, q + 0.12)); return <mesh key={i} geometry={DOT} material={glintM} position={[at[0] + Math.cos(w) * r, at[1] + Math.sin(w) * r, at[2] + 0.02 * hash(i)]} rotation={[0, 0, w]} scale={[l, l * 0.16, l * 0.16]} />; })}</>;

/* ==================== a finger the size of a bus ==================== */
const HS = 0.165, SMS = 0.118, SLANT: V3 = [0.26, 0, -0.62], HOLE_ARM: V3[] = [[0.62, 2.45, 1.30], [0.50, 3.2, 1.45], [0.45, 7, 1.5]];
const handShot = (t: number): Shot => {
  const k = lin(t, 35.0, 36.75), down = 1 - Math.pow(1 - lin(t, HAND - 0.16, 35.0), 2.2), off = on(t, 36.74, 0.2);
  const tip = add3(lerpV([0.10, 1.75, 0.75], penAt("snail", k), down), [0.10 * off, 0.10 * off, 0.10 * off]), bump = ring(t - 35.0, 6, 9);
  const c = curve(t, [[HAND, 0.10, 0.95, 3.75, 0.16, 1.66, 0.5, 62, -0.03], [35.08, 0.08, 1.00, 3.15, 0.12, 1.30, 0.2, 57, 0], [35.9, 0.05, 0.92, 2.45, 0.06, 1.06, 0.05, 52, 0.01], [36.9, 0.02, 0.82, 1.80, 0.02, 0.90, 0.03, 46, 0]]);
  return { c, sh: add3(hand(t, 0.007, 0.3), [0, 0.02 * bump, 0]), body: (
    <Kitchen t={t} rows={rowsAt(t)} pen={null} hole={1} shadowAt={[0, 1.0, 0.8]} shadowSize={1.9}>
      <Debris a={t - BURST - 0.5} />
      <NanL t={t} at={[-0.98, 0, 0.70]} ry={0.55} hum={1} socks joy={0.7} look={[-0.3, 0.1]} />
      <GiantHand t={t} at={tip} rot={[lerp(0.02, 0.16, k), 0.22, SLANT[2] + 0.035 * Math.sin(k * 40)]} s={HS} arm={HOLE_ARM} />
    </Kitchen>
  ) };
};
/* the wet word: his finger covers it, drags, lifts. SMALL has become SNAIL */
const PAD = giantPad(SLANT, SMS);
const smearShot = (t: number): Shot => {
  const a = t - SMEAR0, dn = on(t, 36.9, 0.12), drag = lin(t, 37.05, 38.35), stick = 0.010 * Math.sin(drag * 34), up = on(t, 38.45, 0.36), oops = ring(t - 39.02, 3, 4);
  const x = 0.045 + 0.165 * drag + stick * (1 - up), y = 0.850 - 0.012 * drag + 0.008 * Math.sin(drag * 26), pz = 0.035 + 0.70 * SMS;
  const at: V3 = [x - PAD[0] + 0.05 * (1 - dn) + 0.22 * up + 0.02 * oops, y - PAD[1] + 0.05 * (1 - dn) + 0.42 * up + 0.03 * oops, pz - PAD[2] + 0.18 * (1 - dn) + 0.24 * up];
  const c = curve(t, [[36.85, 0.05, 0.86, 1.72, 0.04, 0.880, 0.03, 46, 0.03], [37.7, 0.04, 0.84, 1.58, 0.03, 0.87, 0.03, 46, 0.02], [38.4, 0.03, 0.82, 1.56, 0.02, 0.85, 0.03, 46, 0.0], [39.0, 0.004, 0.80, 1.58, -0.002, 0.815, 0.03, 46, 0], [40.1, 0.000, 0.79, 1.42, -0.004, 0.80, 0.03, 45, -0.01]]);
  return { c, sh: add3(hand(t, 0.004, 0.4 * (1 - up)), [0, 0.008 * ring(a, 7, 9), 0]), body: (
    <Kitchen t={t} rows={rowsAt(t)} smear={smearAt(t)} pen={null} shadowAt={[0.05, 0.95, 0.2]} shadowSize={0.8}>
      <GiantHand t={t} at={at} rot={[SLANT[0], 0, SLANT[2] + 0.09 * Math.sin(drag * 17) * (1 - up) - 0.10 * up]} s={SMS} pen={false} />
    </Kitchen>
  ) };
};

/* ==================== pop: a snail ==================== */
const S0: V3 = [0.165, 0.755, 0.0352];
const face0 = snailFace(S0, UPB, 0, SS);
const popShot = (t: number): Shot => {
  const a = t - POP, rd = on(t, 40.36, 0.1) * (1 - on(t, 40.60, 0.08)), flat = on(t, 40.62, 0.12);
  const c = curve(t, [[POP, 0.135, 0.80, 0.72, 0.15, 0.800, 0.035, 44, 0.02], [40.38, 0.16, 0.785, 0.42, 0.170, 0.788, 0.035, 42, 0.01], [40.62, face0[0] - 0.006, face0[1] - 0.002, 0.315, face0[0] - 0.012, face0[1] + 0.006, 0.035, 40, 0], [42.0, face0[0] - 0.004, face0[1] - 0.004, 0.268, face0[0] - 0.008, face0[1] + 0.003, 0.035, 39, -0.02]]);
  const m = say(t, "snail");
  return { c, sh: add3(hand(t, 0.0012, 0), [0, 0.004 * ring(a, 7, 7), 0]), near: 0.02, body: (
    <Kitchen t={t} rows={rowsAt(t)} smear={1} pen={null} shadowAt={[0.1, 0.8, 0.1]} shadowSize={0.4}>
      <SnailPip t={t} at={S0} up={UPB} heading={0} s={SS * Math.max(0.05, spring01(a + 0.02, 4.2, 0.36))} squash={1 - 0.22 * ring(a - 0.03, 4.5, 5)} tache={1} tie={1} blinks={false} blink={Math.max(kf(t, [POP, 1], [40.18, 1], [40.24, 0]), hit(t - 40.3, 0.1), hit(t - 40.58, 0.12), kf(t, [41.76, 0], [41.82, 1], [41.9, 1], [41.96, 0]))} look={[kf(t, [40.2, 0], [40.34, -0.8], [40.38, -0.8], [40.56, 0.6], [40.62, 0]), kf(t, [40.2, 0], [40.34, 1], [40.56, 1], [40.62, 0.03])]} nod={-0.42 * rd} turn={0.12 * rd} wide={kf(t, [40.2, 0.9], [40.55, 0.6], [40.64, 0])} brow={kf(t, [40.2, 0.9], [40.55, 0.8], [40.66, -0.15], [41.4, -0.1], [41.6, 0.25])} worry={kf(t, [40.2, 0.6], [40.66, -0.25])} smile={kf(t, [40.2, 0], [40.66, -0.35])} open={kf(t, [40.2, 0.35], [40.5, 0.12], [40.62, 0]) + m * 0.36} tilt={kf(t, [40.7, 0], [41.45, 0], [41.7, 0.10])} pup={flat > 0.5 ? 1.0 : 1.16} />
      <Pop a={a} at={[S0[0] + 0.02, S0[1] + 0.012, 0.10]} s={0.085} up />
    </Kitchen>
  ) };
};

/* ==================== the cloth ==================== */
const dusterM = skin("#eeb52c", { r: 0.95, side: THREE.DoubleSide, rim: 0.3, fill: 0.10, sheen: "#fff0b0" }), hemM = skin("#cf2b1d", { r: 0.8, rim: 0.2 }), dripM = new THREE.MeshStandardMaterial({ color: "#cfe8ee", roughness: 0.05 });
/** the duster being wrung between two fists */
const Wrung: React.FC<{ t: number; a: V3; b: V3; k: number }> = ({ t, a, b, k }) => {
  const m = lerpV(a, b, 0.5), n = 22, line = (ph: number, r: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, q = lerpV(a, b, u), w = ph + u * TAU * (0.6 + 1.5 * k), rr = r * (0.5 + 0.7 * Math.abs(u - 0.5) * 2) * (1 - 0.25 * k); return [q[0], q[1] + rr * Math.sin(w) - 0.03 * Math.sin(PI * u) * (1 - k), q[2] + rr * Math.cos(w)] as V3; });
  return <>{[0, 1, 2, 3].map((i) => <Sweep key={i} pts={line((i / 4) * TAU, 0.022)} r={0.022} m={dusterM} seg={40} n={8} />)}{[a, b].map((q, i) => <mesh key={i} geometry={MID} material={dusterM} position={[q[0], q[1] - 0.03, q[2]]} scale={[0.05, 0.075, 0.03]} />)}{[a, b].map((q, i) => <mesh key={i + 2} geometry={MID} material={hemM} position={[q[0], q[1] - 0.085, q[2]]} scale={[0.048, 0.012, 0.028]} />)}
    {Array.from({ length: 5 }).map((_, i) => { const u = ((t * 1.7 + i * 0.37) % 1) / 0.8; return u > 1 || k < 0.2 ? null : <mesh key={i + 9} geometry={DOT} material={dripM} position={[m[0] + 0.05 * (hash(i) - 0.5), m[1] - 0.05 - 1.6 * u * u * 0.4, m[2] + 0.10 * (hash(i * 3) - 0.5)]} scale={[0.007, 0.012, 0.007]} />; })}</>;
};
const clothY = (t: number) => 0.79 + surge(t, 0.42, [42.35, 0.13], [42.95, 0.17]) + 0.26 * lin(t, 43.2, 44.1) + 0.02 * (t - CLOTH);
const clothShot = (t: number): Shot => {
  const sx = kf(t, [CLOTH, 0.12], [43.2, 0.19]), sy = clothY(t), sp: V3 = [sx, sy, 0.0352], go = on(t, 42.72, 0.38), w = lin(t, WIPE_D[0], WIPE_D[1]), at = clothAt("defrost", w), press = on(t, 43.06, 0.1);
  const tw = 0.5 + 0.5 * Math.sin((t - 41.95) * 8), ry = lerp(1.25, 2.30, go), wa = nanP(NAT, 1.25, [-0.20, 0.66 + 0.03 * tw, 0.70]), wb = nanP(NAT, 1.25, [0.20, 0.66 - 0.03 * tw, 0.70]);
  const cl: V3 = lerpV(add3(lerpV(wa, wb, 0.5), [0, 0, 0]), add3(at, [0, 0, 0.12 * (1 - press)]), go), G = grip(cl);
  const c = curve(t, [[CLOTH, 0.76, 1.03, 1.78, -0.46, 0.99, 0.42, 48, -0.02], [42.55, 0.70, 1.06, 1.62, -0.44, 1.02, 0.42, 47, 0], [43.05, 0.40, 1.05, 0.88, 0.075, 1.02, 0.05, 47, 0.03], [43.5, 0.28, sy + 0.00, 0.64, 0.14, sy - 0.022, 0.035, 45, 0.02], [44.05, 0.22, sy + 0.00, 0.54, 0.15, sy - 0.020, 0.035, 45, -0.02]]);
  return { c, sh: add3(hand(t, 0.005, 0.2), [0, 0.012 * ring(t - 43.12, 6, 8), 0]), near: 0.03, body: (
    <Kitchen t={t} rows={rowsAt(t)} smear={1} shadowAt={[-0.1, 1.0, 0.3]} shadowSize={1.0} outside={<BergFar t={t} x={2.4 + 0.2 * (t - CLOTH)} at={[1.35, -0.4, -6]} />} pen={undefined}>
      <NanL t={t} at={NAT} ry={ry} socks hum={1} joy={0.55} look={[lerp(0.2, 0.25, go), lerp(-0.45, 0.3, go)]} handL={lerpV(wa, G, go)} handR={lerpV(wb, nanP(NAT, ry, [0.32, 0.45, 0.55]), go)} />
      {go < 0.45 ? <Wrung t={t} a={lerpV(wa, cl, clamp01(go * 2))} b={lerpV(wb, cl, clamp01(go * 1.6))} k={kf(t, [CLOTH, 0.35], [42.15, 1], [42.35, 0.55], [42.6, 1], [42.8, 0.2])} /> : <Duster t={t} at={cl} s={lerp(0.45, 0.8, clamp01((go - 0.45) / 0.5))} squash={0.4 * hit(t - 43.1, 0.25)} />}
      <SnailPip t={t} at={sp} up={UPB} heading={PI / 2 + 0.12 * Math.sin(t * 9)} s={SS} move={(sy - 0.78) * 0.9} tache={1} tie={1} worry={0.9} wide={0.7} brow={0.6} look={[-0.7, kf(t, [42, 0.2], [43.0, -0.5])]} open={0.05 + say(t, "snail") * 0.6} smile={-0.2} />
    </Kitchen>
  ) };
};

/* ==================== Clive un-happens ==================== */
const goneShot = (t: number): Shot => {
  const a = t - POOF, there = a < 0.03, ch = cliveHand(CLIVE_SEAT, 0.1, 1, -1, { t, sit: true, scrub: 1 }), br = clamp01(a / 0.36), th = cliveHand(CLIVE_SEAT, 0.1, 1, 1, { t, sit: true, scrub: 1, towel: 1 });
  const c = curve(t, [[GONE_C, 0.30, 0.98, 1.75, -0.03, 0.76, 0.02, 40, 0.02], [POOF, 0.24, 0.94, 1.55, -0.04, 0.76, 0.02, 40, 0.01], [45.1, 0.20, 0.92, 1.45, -0.03, 0.72, 0.02, 40, 0]]);
  return { c, sh: add3(hand(t, 0.005), [0, 0.012 * ring(a, 7, 8), 0]), body: (
    <Bath t={t} foam={1}>
      {there && <Clive t={t} at={CLIVE_SEAT} ry={0.1} sit scrub={1} towel={1} glare={0.5} look={[kf(t, [44.1, 0.1], [44.3, 0.35]), 0]} brow={0.4} blink={hit(t - 44.36, 0.14)} squash={1 - 0.1 * on(t, 44.44, 0.06)} />}
      {!there && <CliveTowel t={t} a={a + 0.02} from={th} floor={0.60} />}
      {!there && <CliveBrush at={[ch[0] + 0.05 * br, Math.max(0.60, ch[1] + 0.5 * br * 0.36 - 4.9 * (br * 0.36) ** 2 * 1.5), ch[2] + 0.10 * br]} rot={[0.36 + 5 * br, 0.2, 0.42 + 1.2 * br]} />}
      <Pop a={a} at={[CLIVE_SEAT[0], 0.80, 0.24]} s={0.34} />
      {a > 0 && <Puffs max={12} list={Array.from({ length: 10 }, (_, i) => { const u = clamp01(a / 0.75), w = i * 2.4; return { p: [CLIVE_SEAT[0] + 0.32 * Math.sqrt(u) * Math.cos(w), 0.78 + 0.28 * Math.sqrt(u) * Math.sin(w) + 0.1 * u, 0.15 + 0.05 * hash(i)] as V3, s: 0.16 + 0.34 * u, o: 0.75 * (1 - u) ** 1.3, c: "#f1ece2", r: i }; })} />}
    </Bath>
  ) };
};

/* ==================== "Clive?" and the shoes go too ==================== */
const S2: V3 = [0.155, 1.452, 0.0352];
const cliveFace = (t: number): Shot => {
  const w = lin(t, WIPE_S[0], WIPE_S[1]), at = clothAt("shoes", w), f0 = on(t, 45.62, 0.12), eek = on(t, 46.0, 0.1), sp: V3 = [S2[0] + 0.02 * eek, S2[1] + 0.030 * on(t, 46.08, 0.3), S2[2]], F = snailFace(sp, UPB, PI / 2, SS), CS = 0.62, cat = add3(at, [0, -0.012, 0]);
  const c = curve(t, [[SNAILFACE, F[0] - 0.01, 1.485, 0.30, F[0] - 0.012, 1.488, 0.035, 40, 0.02], [45.8, F[0] - 0.016, 1.480, 0.33, F[0] - 0.018, 1.480, 0.035, 42, 0], [46.5, F[0] - 0.06, 1.455, 0.50, F[0] - 0.066, 1.452, 0.035, 46, -0.04]]);
  return { c, sh: hand(t, 0.0018, 0.6 * eek), near: 0.02, body: (
    <Kitchen t={t} rows={rowsAt(t)} smear={1} pen={null} shadowAt={[0, 1.42, 0.1]} shadowSize={0.5}>
      <NanL t={t} at={NAT} ry={2.3} socks hum={1} handL={grip(cat, CS)} />
      {t > 45.8 && <Duster t={t} at={cat} s={CS} />}
      <SnailPip t={t} at={sp} up={UPB} heading={PI / 2} s={SS} move={sp[1] * 0.8} tache={1} tie={1} blinks={false} blink={Math.max(hit(t - 45.16, 0.12), hit(t - 45.72, 0.13))} look={[kf(t, [45.05, -0.5], [45.2, -0.75], [45.6, -0.75], [45.66, 0.0], [45.92, 0.0], [45.98, -0.85]), kf(t, [45.05, -0.6], [45.2, -0.8], [45.6, -0.8], [45.66, 0.02], [45.92, 0.02], [45.98, -0.75])]} turn={kf(t, [45.05, -0.1], [45.25, -0.35], [45.6, -0.35], [45.7, 0], [45.94, 0], [46.04, -0.45])} nod={0.12 * (1 - f0)} open={0.04 + say(t, "snail") * 0.5 + 0.7 * eek} round={0.4 * say(t, "snail")} smile={kf(t, [45.1, -0.1], [45.7, -0.5], [46.0, -0.5])} brow={kf(t, [45.05, 0.6], [45.7, 0.3], [46.0, 1])} worry={kf(t, [45.05, 0.5], [45.6, 0.9])} wide={0.2 + 0.8 * eek} />
    </Kitchen>
  ) };
};

/* ==================== it rains shoes ==================== */
const rainShot = (t: number): Shot => {
  const a = t - RAIN, land = 46.86, q = lin(t, 46.30, land), up = on(t, 46.99, 0.16), bonk = 47.25, bk = ring(t - bonk, 4.5, 6), y = 0.43 + 2.25 * (1 - q * q) + 0.05 * Math.max(0, ring(t - land, 4, 7));
  const rx = lerp(0.75, 1.22, q) - 0.92 * up + 0.20 * hit(t - bonk, 0.25), b: St = { p: [0.02, y - 0.90 * Math.cos(rx), 1.0 - 0.90 * Math.sin(rx)], rx, ry: 0.10, rz: 0.12 * (1 - q), sq: 1 - 0.30 * ring(t - land + 0.02, 3.6, 5) };
  const head = toW([0, 0.60, 0.0], b), sh = lin(t, bonk - 0.4, bonk), sh2 = Math.max(0, t - bonk), shoe: V3 = t < bonk ? [head[0], head[1] + 2.2 * (1 - sh * sh) + 0.05, head[2]] : [head[0] + 0.45 * sh2, Math.max(0.08, head[1] + 0.05 + 1.7 * sh2 - 4.9 * sh2 * sh2), head[2] + 0.5 * sh2];
  const c = curve(t, [[RAIN, 0.45, 0.60, 3.25, 0.0, 1.05, 0, 56, -0.03], [46.9, 0.36, 0.52, 2.95, 0.02, 0.62, 0.3, 50, 0], [47.6, 0.24, 0.48, 2.65, 0.03, 0.46, 0.6, 45, 0.02]]);
  return { c, near: 1.0, sh: add3(hand(t, 0.006), [0, 0.035 * ring(t - land, 6, 7) + 0.012 * ring(t - bonk, 8, 9), 0]), body: (
    <Lane t={t} at={[0, 0, 0]} shadow={5}>
      <ShoeRain t={t} a={a + 0.72} />
      <Hero t={t} color="#ffd23f" b={b} pose={{ socks: true, blinks: false, blink: kf(t, [land - 0.05, 0], [land, 1], [47.02, 1], [47.1, 0.1], [bonk - 0.02, 0.1], [bonk + 0.02, 1], [47.36, 1], [47.44, 0.35]), wide: q < 1 ? 1 : 0, open: q < 1 ? 0.9 : kf(t, [land, 0.1], [47.05, 0.15], [bonk, 0.5], [47.35, 0.08]), smile: q < 1 ? -0.4 : -0.55, worry: 0.8, brow: 0.5, look: [0, lerp(0.4, 0.05, up) + 0.5 * hit(t - bonk + 0.14, 0.14)], handL: mixG([-0.86, 0.42 + 0.12 * (1 - q) * Math.sin(t * 40), 0.22], [-0.74, -0.16, 0.42], up), handR: mixG([0.86, 0.42 - 0.12 * (1 - q) * Math.sin(t * 40), 0.22], [0.74, -0.16, 0.42], up), leaf: 0.6 * ring(t - land, 3, 4) + 0.5 * bk, wind: q < 1 ? 0.8 : 0.1, kick: q < 1 ? 0.6 : 0 }} />
      {t > bonk - 0.4 && <Trainer at={shoe} rot={[t < bonk ? 0.3 : 0.3 + 7 * sh2, 0.6, t < bonk ? 0.2 : 0.2 - 4 * sh2]} />}
      {t > land && <Puffs max={14} list={Array.from({ length: 12 }, (_, i) => { const u = clamp01((t - land) / 0.6), w = (i / 12) * TAU; return { p: [0.1 + (0.5 + 0.7 * Math.sqrt(u)) * Math.cos(w), 0.10 + 0.14 * u, 0.5 + (0.4 + 0.5 * Math.sqrt(u)) * Math.sin(w)] as V3, s: 0.22 + 0.4 * u, o: 0.5 * (1 - u) ** 1.4, c: "#e8dcc4", r: i }; })} />}
    </Lane>
  ) };
};

/* ==================== the board is a landscape ==================== */
const READ0: V3 = [-0.30, 1.472, 0.0352], SM: V3 = [0.155, 1.472, 0.0352];
const climb = (t: number) => 1.285 + surge(t, 0.5, [47.58, 0.075], [48.88, 0.085]) + 0.015 * (t - TOP);
const waveShot = (t: number): Shot => { // looking down the board: he climbs towards us, the cloth rises behind him
  const y = climb(t), sp: V3 = [-0.20, y, 0.0352], pulse = 0.5 + 0.5 * Math.sin((t - TOP) * 5.2 - 0.6), wy = y - 0.150 - 0.012 * pulse + 0.020 * on(t, 48.4, 0.6), s = 1.55, cat: V3 = [-0.17, wy, 0.034], u = lin(t, TOP, 49.25);
  const c = curve(t, [[TOP, -0.235, y + 0.225, 0.100, -0.19, y - 0.06, 0.075, 52, -0.03], [48.4, -0.215, y + 0.190, 0.092, -0.195, y - 0.05, 0.076, 51, 0.01], [49.3, -0.19, y + 0.160, 0.088, -0.198, y - 0.04, 0.076, 50, 0.04]]);
  return { c, up: UPB, near: 0.01, sh: hand(t, 0.0016, 0.2 + 0.3 * u), body: (
    <Kitchen t={t} rows={near(rowsAt(t), 0.6)} smear={1} pen={null} light={0.1} shadowAt={[-0.2, y, 0]} shadowSize={0.45}>
      <NanL t={t} at={NAT} ry={2.3} hum={1} handL={grip(cat, s)} />
      <Cloth t={t * 1.6} at={cat} rz={0} rx={0.22 + 0.10 * pulse} s={s} />
      <SnailPip t={t} at={sp} up={UPB} heading={PI / 2 + 0.10 * Math.sin(t * 7)} face={[-0.05, 0.9, 0.30]} faceUp={UPB} s={SS} move={(y - 1.2) * 1.1} tache={1} tie={1} blinks={false} blink={Math.max(hit(t - 47.95, 0.12), hit(t - 48.95, 0.12))} look={[kf(t, [47.6, 0], [47.9, 0.1], [48.5, 0], [48.6, -0.5], [48.85, -0.4], [48.95, 0]), kf(t, [47.6, 0.1], [48.9, 0.15], [49.05, 0.9])]} turn={kf(t, [48.5, 0], [48.64, -0.35], [48.85, -0.3], [48.98, 0])} open={0.05 + 0.6 * say(t, "snail")} smile={0.1} brow={kf(t, [47.6, 0.3], [48.9, 0.4], [49.1, 1])} worry={0.6} wide={kf(t, [48.9, 0.15], [49.1, 0.8])} stretch={0.25} />
    </Kitchen>
  ) };
};
const crawlX = (t: number) => READ0[0] + 0.03 * Math.max(0, t - 50.0) + surge(t, 0.55, [50.06, 0.175], [50.75, 0.175]) + surge(t, 0.4, [51.62, 0.045]);
const readShot = (t: number): Shot => { // the top line, from below, as big as a hill; then along it, word by word
  const x = crawlX(t), sp: V3 = [x, READ0[1], READ0[2]], w = lin(t, TOUCH, STOPS) * 0.55, cat = add3(clothAt("someone", w), [-0.16 * (1 - on(t, 51.2, 0.42)), -0.05 * (1 - on(t, 51.2, 0.42)), 0]);
  const c = curve(t, [[49.2, -0.215, 1.450, 0.66, -0.215, 1.468, 0.035, 44, 0.03], [49.95, -0.235, 1.465, 0.50, -0.225, 1.484, 0.035, 44, 0.02], [50.45, x + 0.03, 1.475, 0.400, x + 0.060, 1.496, 0.035, 44, 0.01], [51.38, x + 0.02, 1.485, 0.400, x + 0.040, 1.500, 0.035, 44, 0], [51.70, 0.00, 1.44, 1.32, -0.01, 1.420, 0.035, 47, 0], [51.95, 0.00, 1.44, 1.29, -0.01, 1.420, 0.035, 47, 0]]);
  return { c, near: 0.02, sh: hand(t, 0.0016, 0.2), body: (
    <Kitchen t={t} rows={near(rowsAt(t), kf(t, [49.15, 0.6], [49.9, 0.38]))} smear={1} pen={null} light={0.15} shadowAt={[0, 1.48, 0.05]} shadowSize={0.5}>
      {t > 51.1 && <><NanL t={t} at={NAT} ry={2.3} hum={1} handL={grip(cat, 0.62)} /><Duster t={t} at={cat} s={0.62} /></>}
      <SnailPip t={t} at={sp} up={UPB} heading={0.05 * Math.sin(t * 8)} s={SS} move={x * 1.0 + 1} tache={1} tie={1} blinks={false} blink={Math.max(hit(t - 49.75, 0.13), hit(t - 50.9, 0.1), hit(t - 51.55, 0.14))} look={[kf(t, [49.2, 0.3], [50.0, 0.45], [51.4, 0.5], [51.6, 0]), kf(t, [49.2, 0.9], [51.4, 0.85], [51.62, 0.05])]} nod={-0.30 * (1 - on(t, 51.45, 0.15))} face={[0, 0.05, 1]} turn={0.18 * (1 - on(t, 51.45, 0.15))} open={0.04 + 0.55 * say(t, "snail")} smile={kf(t, [49.3, 0], [50.1, 0.25], [51.6, 0.3])} brow={kf(t, [49.2, 0.8], [51.2, 0.6])} worry={0.5} wide={0.25} />
    </Kitchen>
  ) };
};

/* ==================== "That's me." ==================== */
const gh = (t: number) => lin(t, GHOST[0], GHOST[1]);
const meShot = (t: number): Shot => {
  const F = snailFace(SM, UPB, 0, SS), w = lin(t, TOUCH, STOPS) * 0.55, cat = clothAt("someone", w), n1 = on(t, 52.94, 0.16), n2 = on(t, 53.58, 0.16), n3 = kf(t, [54.22, 0], [54.46, 0.95], [55.1, 1]), g = gh(t);
  const A = [F[0] + 0.004, F[1] + 0.002, F[2] + 0.128, F[0] + 0.003, F[1] - 0.004, F[2], 38, 0], B = [F[0] - 0.006, F[1] - 0.004, F[2] + 0.225, F[0] - 0.012, F[1] - 0.004, F[2], 40, 0.02], C = [F[0] + 0.02, F[1] + 0.02, F[2] + 0.31, F[0] - 0.030, F[1] - 0.006, F[2], 43, -0.02], D = [0.60, 1.60, 0.13, -0.313, 1.193, 0.13, 54, -0.03];
  const mix = (a: number[], b: number[], k: number) => a.map((q, i) => lerp(q, b[i], k)), c = mix(mix(mix(A, B, n1), C, n2), D, n3), dz = 0.02 * (t - MEFACE); c[2] -= n1 > 0 ? 0 : dz * 0.4;
  const cry = say(t, "snail"), shout = n1;
  return { c, near: 0.02, sh: hand(t, lerp(0.0008, 0.004, n3), 0.2), body: (
    <Kitchen t={t} rows={near(rowsAt(t), 0.45)} smear={1} pen={null} light={0.15 + 0.75 * on(t, 52.2, 2.8)} shadowAt={[0, 1.35, 0.1]} shadowSize={0.7}>
      <NanL t={t} at={[-0.60, 0.42, 0.36]} ry={1.66} hum={1 - on(t, 54.95, 0.12)} joy={0.8} look={[0.25, 0.35]} handR={grip(cat, 0.62)} viaR={[-0.34, 1.24, 0.15]} />
      <Duster t={t} at={cat} s={0.62} />
      <SnailPip t={t} at={SM} up={UPB} heading={0} s={SS} ghost={g * (1 - 0.32 * n3)} tache={1} tie={1} blinks={false} blink={Math.max(kf(t, [52.0, 0], [52.76, 0], [52.82, 1], [52.88, 0]), hit(t - 53.5, 0.12), hit(t - 54.2, 0.1))} look={[kf(t, [51.9, 0], [52.78, 0], [52.86, -0.9], [53.0, -0.5]), kf(t, [51.9, 0.05], [52.78, 0], [52.86, -0.5], [53.0, 0.35])]} turn={-0.30 * shout - 0.15 * n3} nod={-0.06 * shout} tilt={kf(t, [51.9, 0.03], [52.7, 0.07], [53, -0.05])} stretch={0.35 * n1 + 0.35 * n2 + 0.4 * n3} open={0.03 + cry * lerp(0.35, 1, 0.4 * n1 + 0.3 * n2 + 0.3 * n3)} round={0.15} smile={kf(t, [51.9, 0.35], [52.7, 0.2], [53.0, -0.3])} sad={kf(t, [52.1, 0], [52.8, 0.35], [53.6, 0.3], [54.4, 0.1])} worry={kf(t, [51.9, 0.4], [52.8, 1])} brow={kf(t, [51.9, 0.3], [53.0, 0.7])} wide={0.15 + 0.6 * n2} />
    </Kitchen>
  ) };
};

/* ==================== silence. Nan sees ==================== */
const nanShot = (t: number): Shot => {
  const ry = 1.12, sp = spring01(t - SPECS[0] - 0.1, 2.0, 0.62) * on(t, SPECS[0], 0.12), soft = kf(t, [56.75, 0], [57.75, 1]), L = nanAt(NAT, ry, 1, "lens"), u = lin(t, NANFACE, 58.2), D = 1.24 /* any closer and the lens crosses a sunbeam */;
  const c = [L[0] + Math.sin(ry) * D + 0.015, L[1] - 0.02, L[2] + Math.cos(ry) * D, L[0], L[1] - 0.075, L[2], lerp(35, 29.6, u), 0.008];
  const grab = on(t, 55.42, 0.14) * (1 - on(t, 55.98, 0.35)), side = nanP(NAT, ry, [0.36, lerp(1.42, 0.86, clamp01(sp)), lerp(0.20, 0.44, clamp01(sp))]), low = nanP(NAT, ry, [0.42, 0.30, 0.55]), pen = on(t, 57.55, 0.3);
  const lk: [number, number] = [kf(t, [55.15, 0.25], [55.95, 0.15], [56.30, 0.15], [EYES[0], 0.42], [EYES[1] - 0.05, 0.42], [EYES[1] + 0.05, 0.10], [EYES[2] - 0.05, 0.10], [EYES[2] + 0.07, 0.42], [57.9, 0.42], [58.0, 0.10]), kf(t, [55.15, 0.35], [56.30, 0.1], [EYES[0], 0.55], [EYES[1] - 0.05, 0.55], [EYES[1] + 0.05, -0.12], [EYES[2] - 0.05, -0.12], [EYES[2] + 0.07, 0.55], [57.9, 0.55], [58.0, -0.05])];
  return { c, sh: hand(t * 0.6, 0.003), body: (
    <Kitchen t={t} rows={rowsAt(t)} smear={1} pen={null} light={1} shadowAt={[-0.5, 1.0, 0.5]} shadowSize={0.9}>
      <NanL t={t} at={NAT} ry={ry} specs={sp} reflect={on(t, 56.0, 0.5)} soft={soft} shock={0.35 * on(t, 56.42, 0.12) * (1 - on(t, 56.9, 0.6))} joy={0} look={lk} blink={Math.max(hit(t - 55.98, 0.16), kf(t, [57.35, 0], [57.42, 1], [57.46, 1], [57.58, 0]))} handR={lerpV(low, side, grab)} handL={nanP(NAT, ry, [-0.34, lerp(0.05, 0.42, pen), 0.72])} holdPen={pen > 0 ? "L" : undefined} lean={0} tears={kf(t, [57.45, 0], [58.2, 0.5])} />
    </Kitchen>
  ) };
};

/* ==================== thick new ink ==================== */
const inkShot = (t: number): Shot => {
  const k = lin(t, INK[0], INK[1]), done = on(t, INK[1], 0.12), th = lin(t, THUMB[0], THUMB[1]), whip = on(t, 60.52, 0.17), ks = [-0.036, -0.024, -0.012, 0, 0.012, 0.024, 0.036].map((d) => penAt("someone", clamp01(k + d))), pen = add3(ks.reduce((a, q) => add3(a, [q[0] / 7, q[1] / 7, q[2] / 7]), [0, 0, 0] as V3), [-0.10 * done, 0.0, 0.12 * done]); // the hand glides through the strokes: following each one shook half the screen
  const A = curve(t, [[58.15, -0.01, 1.41, 1.52, -0.010, 1.385, 0.035, 45, 0.02], [59.2, 0.02, 1.43, 1.22, 0.02, 1.41, 0.035, 45, 0], [60.10, 0.10, 1.455, 0.86, 0.115, 1.445, 0.035, 42, -0.01], [60.7, 0.13, 1.460, 0.72, 0.145, 1.452, 0.035, 41, -0.01]]), B = [0.17, 0.80, 0.70, 0.155, 0.84, 0.035, 43, 0.02], c = A.map((q, i) => lerp(q, B[i], whip));
  const bx = rowBox("snail"), tx = lerp(0.03, bx[1] + 0.02, th) + 0.006 * Math.sin(t * 28) * Math.sin(PI * th), thumb: V3 = [tx, BOARD[1] + bx[2] + 0.010 * Math.sin(th * 14), 0.045], tin = clamp01(k * 1.02);
  return { c, near: 0.02, sh: hand(t, 0.0016), body: (
    <Kitchen t={t} rows={near(rowsAt(t), 0.62)} smear={1} pen={null} light={lerp(1, 0.75, k)} shadowAt={[0.05, 1.25, 0.1]} shadowSize={0.75}>
      <NanL t={t} at={NAT} ry={2.25} specs={1} soft={0.8} handL={whip > 0.5 ? undefined : pen} holdPen={whip > 0.5 ? undefined : "L"} penAx={[-0.74, -0.22, 0.55]} viaL={[lerp(-0.30, pen[0], 0.30), 1.24, 0.42]} look={[0.2, 0.7]} handR={whip > 0.5 ? thumb : undefined} />
      <SnailPip t={t} at={SM} up={UPB} heading={0} s={SS * (1 + 0.05 * ring(t - 60.5, 4, 5))} ghost={1} tint={tin} tache={1} tie={1} blinks={false} blink={Math.max(hit(t - 58.7, 0.14), hit(t - 60.05, 0.13))} look={[kf(t, [58.2, -0.75], [59.6, -0.2], [60.2, 0.3], [60.45, 0.0]), kf(t, [58.2, 0.7], [60.2, 0.8], [60.45, 0.1])]} turn={kf(t, [58.2, -0.28], [59.8, 0.0], [60.4, 0])} sad={kf(t, [58.3, 0.5], [59.6, 0.1], [60, 0])} worry={kf(t, [58.3, 1], [60.0, 0.4])} brow={kf(t, [58.3, 0.5], [60.2, 0.9])} smile={kf(t, [58.3, -0.3], [59.3, 0.1], [60.3, 1])} open={kf(t, [59.9, 0.04], [60.4, 0.4])} wide={kf(t, [59.5, 0.1], [60.2, 0.5])} wet={0.9} />
    </Kitchen>
  ) };
};

/** the last letters are written over his head; here is what they do to him */
const TINT0 = 59.72, TINT1 = 60.68;
const tintShot = (t: number): Shot => {
  const F = snailFace(SM, UPB, 0, SS), k = lin(t, INK[0], INK[1]), u = lin(t, TINT0, TINT1), joy = on(t, 60.18, 0.3), pop = ring(t - 60.5, 4, 5);
  return { c: [F[0] - 0.010 + 0.004 * u, F[1] + 0.002, F[2] + lerp(0.205, 0.165, u), F[0] - 0.012 + 0.008 * u, F[1] - 0.002, F[2], 39, 0.015 * (1 - u)], near: 0.02, sh: hand(t, 0.0007), body: (
    <Kitchen t={t} rows={near(rowsAt(t), 0.45)} smear={1} pen={null} light={lerp(1, 0.75, k)} shadowAt={[0, 1.35, 0.1]} shadowSize={0.7}>
      <SnailPip t={t} at={SM} up={UPB} heading={0} s={SS * (1 + 0.05 * pop)} ghost={1} tint={smooth(lin(t, 59.66, 60.5))} tache={1} tie={1} blinks={false} blink={hit(t - 60.12, 0.13)} look={[kf(t, [59.72, -0.35], [60.05, -0.1], [60.14, 0.05]), kf(t, [59.72, 0.75], [60.05, 0.7], [60.14, 0.08])]} tilt={0.05 * joy} nod={-0.10 * (1 - joy)} stretch={0.25 * joy + 0.1 * pop} sad={0.35 * (1 - joy)} worry={0.9 * (1 - joy)} brow={lerp(0.5, 0.95, joy)} smile={lerp(-0.1, 1, joy)} open={0.04 + 0.38 * joy} wide={0.15 + 0.35 * joy} wet={1} />
    </Kitchen>
  ) };
};

/* ==================== himself again ==================== */
const BP: V3 = [0.10, 0, 1.18];
const backShot = (t: number): Shot => {
  const a = t - POP2, k = lin(t, NOTYET[0], NOTYET[1]), pen = add3(penAt("grow", k, "tail"), [0, 0, 0.10 * (1 - on(t, 61.3, 0.14)) + 0.08 * on(t, 62.32, 0.12)]), of = Math.max(0, t - TACHEOFF - 0.10), peel = on(t, TACHEOFF - 0.02, 0.12);
  const s1 = spring01(a + 0.02, 3.6, 0.42), hop = 0.16 * Math.sin(PI * lin(t, 61.10, 61.42)), b: St = { p: add3(BP, [0, hop, 0]), ry: kf(t, [61.1, -0.10], [61.5, -0.34], [62.36, -0.30], [62.46, -0.05]), rz: 0.05 * Math.sin(a * 7) * Math.exp(-a * 1.5) - 0.04, rx: kf(t, [62.44, -0.06], [62.6, 0.10]), k: Math.max(0.08, s1), sq: 1 + 0.12 * ring(a, 4, 5) + 0.07 * ring(t - 61.42, 4, 6) };
  const arm: V3 = [-0.24, 0.80, 0.66], lip = toW([0, -0.06, 0.50], b), ty = lip[1] - 4.9 * of * of, land = ty < 0.03, tl = Math.max(0, t - 62.85), fz = Math.min(of, 0.4), tp: V3 = [lip[0] + 0.04 * fz, land ? 0.028 + 0.05 * Math.max(0, ring(tl, 5, 9)) : ty, lip[2] + 0.30 * fz];
  const c = curve(t, [[POP2, -0.12, 2.16, 3.72, -0.10, 0.80, 0.8, 50, 0.02], [61.45, -0.13, 2.16, 3.62, -0.09, 0.82, 0.8, 47, 0.01], [62.36, -0.10, 2.10, 3.46, -0.05, 0.82, 0.8, 43, 0], [62.60, -0.01, 1.50, 3.16, 0.04, 0.58, 1.25, 43, 0], [62.84, 0.02, 0.74, 2.98, 0.03, 0.12, 1.45, 42, 0.02], [63.0, 0.02, 0.70, 2.92, 0.03, 0.11, 1.5, 41, 0.02]]);
  return { c, sh: add3(hand(t, 0.005, 0.2), [0, 0.012 * ring(tl, 7, 9), 0]), body: (
    <Kitchen t={t} rows={rowsAt(t)} smear={1} pen={null} light={0.7} shadowAt={[-0.2, 0.8, 0.9]} shadowSize={1.5}>
      <NanL t={t} at={NAT} ry={kf(t, [61.1, 1.2], [61.45, 1.38], [62.25, 1.38], [62.5, 0.8])} specs={1} soft={0.35} joy={0.75} look={[0.35, 0.1]} handL={pen} holdPen="L" penAx={[-0.25, -0.62, 0.50]} viaL={[-0.24, 0.79, 0.60]} handR={nanP(NAT, 1.95, [0.2, 0.55, 0.62])} />
      <Hero t={t} b={b} pose={{ blinks: false, blink: Math.max(hit(t - 61.3, 0.12), hit(t - 62.2, 0.12)), handL: mixG(g4(toB(add3(arm, [0.02, 0.0, 0.05]), b)), [-0.62, -0.1, 0.42], on(t, 62.42, 0.12)), handR: g3(t, [[61.05, [0.86, 0.55, 0.1]], [61.45, [0.80, 0.45, 0.1]], [61.75, [0.62, -0.38, 0.28]], [62.42, [0.62, -0.38, 0.28]], [62.56, [0.66, 0.0, 0.42]]]), look: [kf(t, [61.2, 0], [61.45, -0.2], [61.5, 0.35], [62.3, 0.5], [62.46, 0]), kf(t, [61.2, 0.1], [61.5, 0.9], [62.35, 0.85], [62.44, -0.7], [62.6, -1])], smile: kf(t, [61.1, 1], [62.3, 0.9], [62.5, 0.1]), open: kf(t, [61.1, 0.85], [61.6, 0.5], [62.3, 0.6], [62.48, 0.12], [62.6, 0.3]), wide: kf(t, [61.1, 0.8], [61.5, 0.1], [62.44, 0], [62.55, 0.6]), brow: kf(t, [61.1, 0.9], [62.4, 0.5], [62.52, 1]), squint: 0.15, leaf: 0.4 * ring(a, 3, 3), leafZ: -0.4 }}
        hat={<>{of <= 0 && <Tache k={1} twitch={peel} at={[0.02 * peel, -0.058 - 0.05 * peel, 0.49 + 0.03 * peel]} rot={[0.4 * peel, 0, -0.25 * peel]} />}<Tie t={t} k={1 - on(t, 62.44, 0.22)} /></>} />
      {of > 0 && <Tache free at={tp} rot={[land ? -PI / 2 + 0.25 + 0.12 * ring(tl, 6, 9) : 0.4 - 1.72 * clamp01(of / 0.4), 0, -0.25 + 0.4 * fz]} k={1 + 0.12 * ring(tl, 5, 7)} />}
      {tl > 0 && <Puffs max={8} list={Array.from({ length: 7 }, (_, i) => { const u = clamp01(tl / 0.5), w = i * 0.9; return { p: [tp[0] + (0.2 + 0.25 * u) * Math.cos(w), 0.04 + 0.06 * u, tp[2] + (0.1 + 0.16 * u) * Math.sin(w)] as V3, s: 0.08 + 0.16 * u, o: 0.45 * (1 - u), c: "#ecdcc0", r: i }; })} />}
      <Pop a={a} at={[BP[0], 0.85, 1.50]} s={0.46} up />
    </Kitchen>
  ) };
};
/* the drawing on the wall, and the real thing under it, with the same long wrong arms */
const limbM = skin("#2b2026", { r: 0.5, rim: 0.5, gloss: 0.25 }), gloveM = skin("#eee6d8", { r: 0.85, sheen: "#ffffff", rim: 0.35, fill: 0.12 });
const HN: V3 = [-2.02, 0, 1.02], HP: V3 = [-1.47, 0, 1.08];
const hugShot = (t: number): Shot => {
  const u = lin(t, 62.9, AGAIN), br = Math.sin(t * 2.3), sq = 1 + 0.012 * br, rock = 0.035 * Math.sin((t - 62.9) * 2.6), squeeze = 0.03 * hit(t - 62.98, 0.5);
  const b: St = { p: HP, ry: -0.16, rz: 0.13 + rock, rx: -0.20, sq: sq - squeeze }, eg: V3 = [HN[0] - 0.15, 0.43 + 0.01 * br, HN[2] + 0.44], q: V3 = [HP[0] + 0.17, 0.50, HP[2] + 0.50];
  const c = curve(t, [[62.9, -1.60, 1.80, 3.74, -1.70, 0.84, 0.6, 51, 0.02], [63.6, -1.64, 1.77, 3.64, -1.70, 0.84, 0.6, 49.5, 0.0], [AGAIN + 0.05, -1.68, 1.74, 3.54, -1.70, 0.84, 0.6, 48, -0.01]]);
  return { c, sh: hand(t, 0.005), body: (
    <Kitchen t={t} rows={rowsAt(t)} smear={1} pen={undefined} light={lerp(0.75, 0.6, u)} shadowAt={[-1.7, 0.6, 0.9]} shadowSize={1.6}>
      <NanL t={t} at={HN} ry={0.10} s={1} specs={1} soft={0.35} joy={1} blink={1} lean={0.16 - rock * 1.5} bow={-0.7} handL={q} viaL={[-1.66, 0.50, 1.53]} handR={nanP(HN, 0.1, [0.62, 0.52, -0.15])} hum={on(t, 63.35, 0.12) * (1 - on(t, 64.26, 0.1))} />
      <Hero t={t} b={b} pose={{ blinks: false, blink: 1, smile: 1, open: 0.10 + 0.05 * br, brow: 0.5, worry: 0.35, handL: [-0.3, -0.1, -0.1, 1], handR: [0.2, -0.05, 0, 1], leaf: 0.05 * br }} />
      <Sweep pts={[toW([0.44, -0.14, 0.05], b), toW([0.34, -0.38, 0.34], b), toW([-0.10, -0.44, 0.40], b), [HN[0] + 0.16, 0.27, HN[2] + 0.42], [HN[0] - 0.03, 0.30, HN[2] + 0.44], eg]} r={0.028} m={limbM} seg={40} n={9} /><mesh geometry={MID} material={gloveM} position={eg} scale={[0.082, 0.088, 0.074]} castShadow />
    </Kitchen>
  ) };
};

/* ==================== the edit ==================== */
const shotAt = (t: number): Shot =>
  t < MON || t >= AGAIN ? hookShot(t) : t < 36.85 ? handShot(t) : t < POP ? smearShot(t) : t < CLOTH ? popShot(t) : t < GONE_C ? clothShot(t) : t < SNAILFACE ? goneShot(t) : t < RAIN ? cliveFace(t) : t < TOP ? rainShot(t)
    : t < 49.2 ? waveShot(t) : t < MEFACE ? readShot(t) : t < NANFACE ? meShot(t) : t < INK[0] ? nanShot(t) : t >= TINT0 && t < TINT1 ? tintShot(t) : t < POP2 ? inkShot(t) : t < 62.98 ? backShot(t) : hugShot(t);
/** 0 to 4.27 s (hook) and 34.72 s to the end. Director B */
export const SceneB: React.FC<{ t: number }> = ({ t }) => {
  const s = shotAt(Math.min(t, DUR - 0.001));
  return <><Exposure value={s.ex ?? 1.05} /><Rig s={s} />{s.body}<Look bloom={0.5} threshold={1} ao={0} /></>;
};
void [BACK_C, CLICK, HUGS, READS, READTOP, SMEAR1, NanPen];
