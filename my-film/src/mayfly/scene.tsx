import { CameraRig, Cam, Exposure } from "../core/rig";
import { V3, bump, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { Chunks, Glow, Puffs } from "../kit/fx";
import { BALL } from "../kit/room";
import { add3, dart, glide, handheld, hit, ring, spring01, talk, wobble } from "../kit/motion";
import { Look, LookProps } from "../kit/look";
import { lineAt } from "../kit/v2";
import { PDef, PipActor, onPip, toBody } from "./actor";
import { Fly, FlyPose, Halo, Hat } from "./fly";
import type { PipPose } from "./Pip";
import { ALREADY, BDAY, BEAT, BURP, CAKE, CANT, CLOCK, DANCE, DUR, EAT, FLY, HATON, HB, LAKE, LAND, MAY, MORN, MOUTHS, ONE, PIPE, SAW, SEA, SEE, TEAR, VO, WIDE, ZERO } from "./timeline";
import { Beach, Cake, Castle, Disco, Dots, Golden, Hill, Lake, Meadow, PaperPlane, Party, Plates, Swarm, TIER, Table } from "./world";
import * as THREE from "three";

const near = (c: Cam): Cam => ({ ...c, near: 0.05, far: 4000 });
const L = (id: string) => lineAt(VO, id);
type Shot = { c: Cam; shake?: V3; body: React.ReactNode; expo?: number; look?: LookProps };
const NOSE: V3 = [0, -0.045, 0.478];
const waterM = new THREE.MeshPhysicalMaterial({ color: "#dff2ff", roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.85, emissive: "#bfe6ff", emissiveIntensity: 0.25 });

/* ---------- the nose two-shot: hook, hill and morning all use it ---------- */
const PIP_SPIN = 0.42;
const KN = 0.4; // her size in Pip's body space (tiny next to him, but you can read her face)
const FLY_YAW = -1.04;
const noseCam = (push: number): Cam => near(kcam(lerpV([0.13, 0.985, 2.32], [0.14, 0.965, 2.12], push), lerpV([0.055, 0.795, 0], [0.065, 0.805, 0], push), 36));
const wave = (u: number): V3 => [0.36 + 0.05 * Math.sin(u * 17), 0.6 + 0.02 * Math.cos(u * 17), 0.16];
const FLY0: FlyPose = { head: [-0.12, 0.42, 0.06], look: [-0.1, 0.25], smile: 0.55, wings: 0.5, buzz: 0.7, glow: 0.35, hat: 1 };
const CR = 0.62; // how far his eyes cross
const PIP0: Partial<PipPose> = { cross: CR, lookX: 0.0, lookY: -0.02, mouth: 0.72, wide: 0.5, smile: 0.5, brow: 0.35 };

/** u = seconds from the loop point: negative at the end of the video, positive at the start. Same function, so the loop is exact */
const meadowShot = (u: number): Shot => {
  const mt = u + 20;
  const a = u - ONE; // "one day": she glances up at the counter, shrugs, and goes back to being happy
  const up = bump(u, ONE - 0.05, ONE + 0.62, 0.12, 0.16);
  const boop = u > 0.55 ? hit(u - 0.55, 0.3) : 0;
  const hop = 0.05 * Math.abs(Math.sin(Math.max(0, u) * 9)) * (1 - smooth(win(u, 0.35, 0.6)));
  const cheer = spring01(a - 0.6, 3, 0.4);
  const pip: PDef = {
    at: [0, 0, 0], spin: PIP_SPIN,
    pose: { ...PIP0, wet: 0.5 * (1 - smooth(win(u, 0, 0.9))), lookY: lerp(-0.02, 0.8, up), cross: CR - 0.6 * up, mouth: lerp(0.72 + 0.1 * Math.sin(u * 15) * smooth(win(u, 0.05, 0.3)), 0.25, up), smile: 0.5 * (1 - up), brow: 0.35 + 0.35 * up, blink: bump(u, 0.52, 0.68, 0.05, 0.08), tilt: 0.03 * Math.sin(u * 3.4), squash: 1 + 0.02 * Math.sin(u * 15) + 0.03 * ring(u - 0.6, 5, 6) },
  };
  pip.face = <Fly t={mt} at={[NOSE[0], NOSE[1] + hop, NOSE[2] + 0.0]} rot={[0, FLY_YAW + 0.25 * up, 0.04 * Math.sin(u * 8)]} k={KN} p={{ ...FLY0, squash: 1 - 0.12 * boop + 0.04 * Math.sin(u * 9), head: [lerp(-0.12, -0.55, up), lerp(0.42, 0.62, up), 0.06 + 0.14 * Math.sin(u * 3.2) + 0.2 * up], look: [lerp(-0.1, 0.2, up), lerp(0.25, 0.9, up)], smile: 0.55 * (1 - up), blink: bump(u, 1.02, 1.16, 0.05, 0.05), glow: 0.35 + 0.35 * cheer, armR: lerpV(wave(u), [0.32, 0.36, 0.26], up), armL: lerpV([-0.13, 0.27, 0.24], [-0.32, 0.36, 0.26], up), wings: 0.5 + 0.3 * cheer }} />;
  return { c: noseCam(smooth(win(u, 0, 2.6)) * 0.9 + 0.1 * clamp01(u)), shake: handheld(mt, 0.006), expo: 0.95, look: { focus: onPip(mt, pip, [0.02, 0.08, 0.5]), range: 0.62, blur: 3.4, bloom: 0.5, ao: 1.3, aoRadius: 0.25 }, body: <Meadow t={mt}><PipActor t={mt} a={pip} /></Meadow> };
};
const morning = (t: number): Shot => {
  const u = t - DUR, mt = u + 20;
  const inn = win(t, LAND - 0.72, LAND);
  const landed = t >= LAND;
  const a = t - LAND;
  const see = smooth(win(t, LAND - 0.62, LAND - 0.48)); // he hears her first
  const reach = smooth(win(t, LAND + 0.62, HATON - 0.12));
  const put = smooth(win(t, HATON - 0.16, HATON));
  const back = smooth(win(t, HATON + 0.1, HATON + 0.6));
  const joy = smooth(win(t, HATON + 0.05, HATON + 0.4));
  const rest: V3 = [-0.4, -0.1 + 0.012 * Math.sin(t * 2.2), 0.78];
  const base: V3 = [NOSE[0] - 0.018, NOSE[1] + 0.835 * KN, NOSE[2] + 0.012];
  const over: V3 = [base[0], base[1] + 0.265 + 0.055, base[2] + 0.02];
  const on: V3 = [base[0], base[1] + 0.265, base[2]];
  let h = lerpV(rest, over, reach); h = [h[0] - 0.24 * Math.sin(Math.PI * reach), h[1] + 0.02 * Math.sin(Math.PI * reach), h[2] + 0.14 * Math.sin(Math.PI * reach)]; h = lerpV(h, on, put);
  const gone: V3 = [-0.8, -0.44, 0.3];
  const hw = lerpV(h, gone, back);
  const drip = bump(t, MORN - 0.1, LAND - 0.45, 0.1, 0.25);
  const say = talk(t, L("bday"));
  const end = smooth(win(u, -0.9, 0)); // settle into the first frame of the video
  const pip: PDef = {
    at: [0, 0, 0], spin: PIP_SPIN,
    held: joy <= 0.0 || t < HATON ? <group position={[0, -0.265, 0]} scale={KN}><Hat /></group> : undefined,
    pose: { ...PIP0, sad: 0.95 * (1 - smooth(win(t, LAND - 0.1, LAND + 0.06))), brow: lerp(0, 0.35, joy) + 0.7 * bump(t, LAND, LAND + 0.6, 0.08, 0.2) * (1 - joy), wet: lerp(1, 0.5, end), cross: landed ? CR * smooth(win(a, 0, 0.12)) : 0, lookX: landed ? 0.0 : lerp(-0.75, 0.95, see) + 0.2 * see * Math.sin(inn * 9), lookY: landed ? lerp(-0.02, 0.35, bump(t, HATON - 0.35, HATON + 0.05, 0.1, 0.1)) : lerp(-0.85, 0.35, see), mouth: t > BDAY - 0.05 && t < L("bday").end + 0.04 ? 0.16 + 0.6 * say : lerp(landed ? 0.42 : 0.15, 0.72, joy), wide: 0.5 * joy, smile: 0.5 * joy, blink: Math.max(bump(t, MORN + 0.22, MORN + 0.46, 0.09, 0.1), bump(t, LAND + 0.34, LAND + 0.46, 0.05, 0.05)), tilt: -0.045 * drip + 0.03 * Math.sin(u * 3.4) * end, pitch: 0.1 * (1 - see) * (landed ? 0 : 1), squash: 1 + 0.045 * ring(a, 5, 6) + 0.012 * Math.sin(t * 3.4), handL: [hw[0], hw[1], hw[2], 1], elbowL: [-0.74, 0.34, 0.66, reach * (1 - back)] },
  };
  // she arrives like something that has had wings for one minute
  const far: V3 = [1.15, 0.95, 1.0];
  const e = smooth(inn) * 0.55 + inn * 0.45;
  const q = lerpV(far, NOSE, e), wob = (1 - e);
  const at: V3 = landed ? [NOSE[0], NOSE[1], NOSE[2]] : [q[0] + 0.16 * wob * Math.sin(inn * 14), q[1] + 0.2 * wob * Math.sin(inn * 19 + 1) + 0.12 * Math.sin(Math.PI * e), q[2] + 0.1 * wob * Math.sin(inn * 11)];
  const stand = spring01(a - 0.24, 3.2, 0.42); // wings pop out flat and dry
  const p: FlyPose = {
    ...FLY0, hat: t >= HATON ? 1 : 0, hatTilt: 0.35 * ring(t - HATON, 4, 6), crumple: landed ? 1 - stand : 0.75, buzz: landed ? lerp(0, 0.7, Math.max(joy, 0.25 * smooth(win(a, 0.5, 0.7)))) : 1, wings: landed ? lerp(0.12, 0.5, stand) : 0.6, kick: landed ? 0 : 1,
    squash: landed ? 1 - 0.28 * hit(a, 0.22) + 0.14 * ring(a, 4.5, 6) - 0.1 * bump(t, HATON - 0.03, HATON + 0.15, 0.03, 0.1) + 0.04 * Math.sin(u * 9) * end : 1,
    head: landed ? lerpV([lerp(0.1, -0.3, smooth(win(a, 0.35, 0.55))), lerp(0.0, 0.3, smooth(win(a, 0.35, 0.55))), 0.22 * bump(t, LAND + 0.55, HATON + 0.1, 0.15, 0.2)], [-0.12, 0.42, 0.06 + 0.14 * Math.sin(u * 3.2) * end], joy) : [0.2, 0.2, 0.3 * Math.sin(inn * 13)],
    look: landed ? lerpV([-0.35, 0.65, 0], [-0.1, 0.25, 0], joy).slice(0, 2) as [number, number] : [0, 0], smile: 0.55 * joy, blink: Math.max(bump(t, LAND + 0.4, LAND + 0.52, 0.04, 0.05), bump(t, LAND + 0.6, LAND + 0.72, 0.04, 0.05)), wide: landed ? 0.7 * (1 - joy) : 0.5, glow: lerp(0.12, 0.35, joy) + 0.55 * bump(t, HATON, HATON + 0.7, 0.08, 0.5),
    armR: joy > 0 ? lerpV([0.13, 0.27, 0.24], wave(u), joy) : undefined, tail: landed ? 0 : 0.2,
  };
  pip.face = t > LAND - 0.74 ? <Fly t={mt} at={at} rot={[landed ? 0 : 0.2, FLY_YAW * (landed ? 1 : lerp(0.75, 1, e)), landed ? 0.04 * Math.sin(u * 8) * end : 0.35 * wob * Math.sin(inn * 14 + 1)]} k={KN * (landed ? 1 : 0.94)} p={p} /> : null;
  const k = smooth(win(t, MORN, DUR));
  return { c: noseCam(lerp(0.35, 0, k)), shake: handheld(mt, 0.006), expo: lerp(0.9, 0.95, k), look: { focus: onPip(mt, pip, landed || see > 0.5 ? [0.02, 0.08, 0.5] : [-0.1, 0, 0.55]), range: 0.62, blur: 3.4, bloom: 0.5, ao: 1.3, aoRadius: 0.25 }, body: <Meadow t={mt}><PipActor t={mt} a={pip} /></Meadow> };
};

/* ---------- a birthday every hour ---------- */
const party = (t: number): Shot => {
  const n = Math.min(2, Math.floor((t - CAKE) / HB)), a = t - CAKE - n * HB;
  const slam = spring01(a + 0.05, 4.4, 0.42), pop = hit(a, 0.4);
  const cake: V3 = [0.36, 0.5, 0.12];
  const s = [0.8, 0.88, 0.96][n];
  const top = cake[1] + s * (TIER.h0 + TIER.h1 + 0.035);
  const leap = 0.26 * Math.max(0, Math.sin(clamp01(a / 0.42) * Math.PI));
  const side = [1, -1, 1][n];
  const pip: PDef = { at: [-0.37, 0, -0.02], spin: [0.38, 0.12, 0.5][n], lift: 0.09 * Math.max(0, Math.sin(clamp01(a / 0.34) * Math.PI)), pose: { mouth: 0.95, wide: 0.7, smile: 0.35, brow: 0.5, lookX: 0.55, lookY: 0.15, tilt: 0.08 * side * Math.sin(a * 12), squash: 1 + 0.07 * ring(a - 0.3, 5, 6), handL: [-0.68, n === 1 ? 0.5 : 0.62 + 0.05 * Math.sin(t * 20), 0.2, 1], handR: n === 1 ? [0.55, 0.75 + 0.05 * Math.sin(t * 22), 0.2, 1] : [0.62, -0.05, 0.42, 1] } };
  return {
    c: near(kcam(add3([[0.05, 1.12, 3.45], [0.3, 1.2, 3.15], [-0.12, 1.08, 3.0]][n] as V3, [0, 0, -0.4 * a]), [[0.02, 0.94, 0], [0.06, 0.96, 0], [0.03, 0.95, 0]][n] as V3, 42)), shake: add3(handheld(t, 0.01), [0, 0.03 * pop * Math.sin(a * 60), 0]), expo: 0.86, look: { focus: [0.05, 0.9, 0.2], range: 1.2, blur: 1.6, bloom: 0.55, threshold: 1.05 },
    body: (
      <Party t={t} n={n + 1} a={a + 0.06}>
        <PipActor t={t} a={pip} />
        <Table at={[cake[0], 0, cake[2]]} />
        <group position={[cake[0], cake[1], cake[2]]} scale={[1 / Math.sqrt(slam || 1), Math.max(0.2, slam), 1 / Math.sqrt(slam || 1)]}><Cake at={[0, 0, 0]} s={s} t={t} candles={3 + n * 2} bite={n} /></group>
        <Fly t={t} at={[cake[0] - 0.02, top + 0.07 + leap, cake[2] + 0.02]} rot={[0, -0.35 + (n === 2 ? 6.28 * smooth(clamp01(a / 0.42)) : 0), 0.1 * Math.sin(a * 15)]} k={0.36} p={{ buzz: 1 - smooth(win(a, 0.38, 0.48)), kick: leap > 0.03 ? 1 : 0, wings: 0.75, smile: 0.85, glow: 0.6, head: [-0.1, -0.15, 0.12 * Math.sin(a * 11)], armL: [-0.3, 0.66, 0.12], armR: [0.3, 0.66, 0.12], squash: 1 - 0.18 * hit(a - 0.42, 0.18) }} />
      </Party>
    ),
  };
};
const eat = (t: number): Shot => {
  const cake: V3 = [0.2, 0.5, 0];
  const lower = cake[1] + TIER.h0 + 0.0175;
  const k = 0.3;
  const bonk = (at: number) => bump(t, at - 0.13, at + 0.16, 0.12, 0.12);
  const B1 = CANT + 0.12, B2 = CANT + 0.42;
  const press = Math.max(bonk(B1), bonk(B2) * 1.1);
  const back = bump(t, B1 - 0.34, B1 - 0.08, 0.12, 0.1) * 0.5;
  const turn = spring01(t - MAY - 0.02, 2.4, 0.6);
  const shrug = spring01(t - MOUTHS + 0.12, 3.6, 0.45);
  const at: V3 = [cake[0] - 0.302 + 0.012 * press - 0.03 * back, lower, cake[2] + 0.06 + 0.04 * turn];
  const a = t - Math.max(...[B1, B2].map((x) => (t >= x ? x : -9)));
  const pip: PDef = { at: [-0.26, 0, -0.78], spin: 0.2, pose: { mouth: lerp(0.8, 0.35, smooth(win(t, B1, B1 + 0.2))), brow: 0.3, lookX: 0.35, lookY: -0.05, blink: bump(t, MOUTHS - 0.1, MOUTHS + 0.06, 0.05, 0.05), tilt: 0.09 * smooth(win(t, MAY, MAY + 0.3)), handR: [0.55, -0.1, 0.5, 1], handL: [-0.6, 0.05 + 0.04 * Math.sin(t * 9), 0.45, 1] }, held: <Fork /> };
  const g = glide(t, EAT, PIPE);
  return {
    c: near(kcam(lerpV([0.02, 1.02, 1.62], [-0.02, 0.98, 1.36], g), lerpV([0.0, 0.845, 0], [-0.035, 0.85, 0], g), 36)), shake: add3(handheld(t, 0.006), [0.006 * ring(a, 9, 9), 0, 0]), expo: 0.86, look: { focus: [at[0], at[1] + 0.2, at[2]], range: 0.36, blur: 3, bloom: 0.55, threshold: 1.05, aoRadius: 0.2 },
    body: (
      <Party t={t} n={4} sign={false} a={1.6 + (t - EAT) * 0.4}>
        <PipActor t={t} a={pip} />
        <Table at={[cake[0], 0, cake[2]]} />
        <Cake at={cake} t={t} candles={6} bite={0.3} />
        <Fly t={t} at={at} rot={[0.22 * press - 0.2 * back, lerp(1.5, 0.12, turn), 0]} k={k} p={{ head: [0.28 * press - 0.25 * back - 0.05 * turn, 0, 0.14 * shrug], look: [lerp(0.3, 0, turn), lerp(0, 0.05, turn)], blink: Math.max(press > 0.5 ? 0.9 : 0, bump(t, MAY + 0.34, MAY + 0.46, 0.04, 0.05), bump(t, MAY + 0.56, MAY + 0.68, 0.04, 0.05)), wide: 0.5 * (1 - turn) * (1 - press), smile: 0.2 + 0.45 * shrug, wings: 0.3 + 0.5 * shrug, buzz: 0.8 * bump(t, B2 + 0.06, MAY + 0.1, 0.05, 0.15), glow: 0.2, blob: smooth(win(t, B1 + 0.02, B1 + 0.1)), squash: 1 - 0.12 * press + 0.05 * ring(a, 6, 7), armL: lerpV([-0.16, 0.36, 0.3], [-0.36, 0.42, 0.18], shrug), armR: lerpV([0.16, 0.36, 0.3], [0.36, 0.42, 0.18], shrug) }} />
        {[B1, B2].map((b, i) => <Chunks key={i} a={t - b} at={[cake[0] - 0.19, lower + 0.17, cake[2] + 0.1]} n={16} v={0.8} up={1.1} g={6} size={0.014} color="#fff4fa" seed={i * 30} />)}
      </Party>
    ),
  };
};
const forkM = new THREE.MeshStandardMaterial({ color: "#dfe6ee", metalness: 0.9, roughness: 0.2 });
const Fork: React.FC = () => <group position={[0, 0.06, 0.03]} rotation={[0.2, 0, 0.12]}><mesh material={forkM} position={[0, 0.06, 0]}><boxGeometry args={[0.025, 0.4, 0.012]} /></mesh><mesh material={forkM} position={[0, 0.28, 0]}><boxGeometry args={[0.09, 0.05, 0.012]} /></mesh>{[-1, 0, 1].map((i) => <mesh key={i} material={forkM} position={[i * 0.035, 0.36, 0]}><boxGeometry args={[0.018, 0.13, 0.012]} /></mesh>)}</group>;

const NB = 6;
const pipEats = (t: number): Shot => {
  const step = (BURP - PIPE - 0.02) / NB;
  const i = Math.min(NB - 1, Math.floor((t - PIPE) / step)), f = clamp01((t - PIPE - i * step) / step);
  const done = t >= BURP - 0.02;
  const eaten = done ? NB : i + (f > 0.6 ? 1 : 0);
  const at = PIPE + (Math.max(0, eaten - 1) + 0.6) * step;
  const fat = 1.0 * ((Math.max(0, eaten - 1) + (eaten > 0 ? spring01(t - at, 5, 0.45) : 0)) / NB);
  const plates = Math.max(1, (eaten - 1) * 4 + 4 * smooth(clamp01((t - at) / 0.12)));
  const b = t - BURP;
  const burp = bump(t, BURP, SEA, 0.05, 0.1);
  const lift = smooth(clamp01(f / 0.55));
  const mouthY = -0.13, zz = 0.62 + 0.2 * fat;
  const cy = lerp(-0.42, mouthY + 0.02, lift);
  const size = done ? 0 : f < 0.6 ? 0.52 * Math.min(1, 0.4 + f * 6) : 0.52 * (1 - smooth(clamp01((f - 0.6) / 0.2)));
  const pip: PDef = { at: [-0.2, 0, 0], spin: lerp(0.1, 0.42, burp), pose: { fat: fat + 0.05 * Math.sin(t * 30) * (done ? 0 : 0.6), mouth: done ? 0.5 + 0.5 * burp : f < 0.6 ? 0.55 + 0.45 * lift : 0.25 + 0.4 * Math.abs(Math.sin(t * 34)), wide: 0.8, smile: 0.35 * (1 - burp), blink: done ? 0.55 : f > 0.6 ? 0.45 : 0, lookX: 0, lookY: -0.4 * (1 - burp), brow: 0.4, squash: 1 - 0.05 * hit(t - at, 0.15) + 0.03 * ring(b, 7, 4), handL: done ? [-0.72, -0.2, 0.5, 1] : [-0.17, cy - 0.06, zz, 1], handR: done ? [0.72, -0.2, 0.5, 1] : [0.17, cy - 0.06, zz, 1] } };
  const cw = onPip(t, pip, [0, cy, zz + 0.05]);
  const pl: V3 = [0.62, 0.38, 0.25];
  const blow = done ? smooth(win(b, 0.03, 0.15)) : 0;
  const g = glide(t, PIPE, SEA);
  return {
    c: near(kcam(lerpV([0.18, 1.1, 3.25], [0.2, 1.1, 3.6], g), [0.18, 0.86, 0], 42)), shake: add3(handheld(t, 0.01), [0.02 * burp * Math.sin(t * 90), 0.012 * hit(t - at, 0.15), 0]), expo: 0.86, look: { focus: [0.1, 0.9, 0.35], range: 1.1, blur: 1.6, bloom: 0.5, threshold: 1.05 },
    body: (
      <Party t={t} n={4} a={2.4 + (t - PIPE) * 0.5}>
        <PipActor t={t} a={pip} />
        {size > 0.02 && <Cake at={[cw[0], cw[1] - 0.08, cw[2]]} s={size} t={t} candles={4} bite={i * 1.3} />}
        {Array.from({ length: NB }).map((_, j) => <Chunks key={j} a={t - (PIPE + (j + 0.6) * step)} at={[cw[0], onPip(t, pip, [0, mouthY, 0.5 + 0.2 * fat])[1], cw[2] - 0.05]} n={26} v={1.5} up={2} g={8} size={0.022} color={["#fff4fa", "#7fe0ff", "#ffd84a"][j % 3]} seed={j * 40} floor={0.02} />)}
        <Table at={[pl[0], 0, pl[2]]} h={pl[1]} r={0.3} />
        <Plates at={pl} n={plates} t={t} />
        <Fly t={t} at={[pl[0] + 0.02 * Math.sin(t * 3 + 8) + 0.05 * blow, pl[1] + 0.02 + 0.022 * plates + 0.02 * ring(t - at, 6, 6), pl[2]]} rot={[0, -0.75, -0.42 * blow]} k={0.31} p={{ head: [-0.1, -0.2, 0.1 * Math.sin(t * 9)], look: [-0.5, 0.1], smile: done ? 0 : 0.75, blink: 0.95 * blow, wings: 0.4 + 0.6 * blow, buzz: 0.9 * blow, glow: 0.3, hatTilt: -0.45 * blow, armL: done ? [-0.12, 0.6, 0.3] : [-0.05 - 0.05 * Math.sin(t * 26), 0.4, 0.32], armR: done ? [0.12, 0.6, 0.3] : [0.05 + 0.05 * Math.sin(t * 26), 0.4, 0.32] }} />
        {done && <Dots n={26} core={0} blend={false} f={(q) => { const h = (z: number) => hash(q * 5 + z * 9); const u = clamp01(b / 0.4 - h(1) * 0.3); const m = onPip(t, pip, [0, mouthY, 0.7]); return u <= 0 ? null : [lerp(m[0], pl[0] + 0.3, u) + 0.12 * (h(2) - 0.5) * u, m[1] + 0.05 + (0.25 * (h(3) - 0.3)) * u, m[2] + 0.1 + 0.2 * u * h(4), 0.07 + 0.2 * u, 0.75, 0.95, 0.45, 0.5 * (1 - u)]; }} />}
      </Party>
    ),
  };
};

/* ---------- the sea ---------- */
const sea = (t: number): Shot => {
  const o = t - SEE;
  const open = spring01(o, 3, 0.55), wow = smooth(win(o, 0.04, 0.2));
  const cs: V3 = [0.4, 0, 0.3];
  const hop = 0.13 * Math.max(0, Math.sin(clamp01((o - 0.28) / 0.34) * Math.PI)) + 0.1 * Math.max(0, Math.sin(clamp01((o - 0.68) / 0.3) * Math.PI));
  const at: V3 = [cs[0], 0.455 + hop, cs[2]];
  const yaw = 0.62, k = 0.34;
  const pip: PDef = { at: [-0.24, 0, -0.02], spin: 0.5, pose: { fat: 0.32, mouth: lerp(0.45, 0.9, wow), wide: 0.5, smile: 0.5 * wow, brow: 0.5, lookX: 0.6, lookY: -0.25, tilt: -0.05 * wow, squash: 1 + 0.04 * ring(o - 0.1, 4, 5) } };
  const fw: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], rt: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const eye = (s: number): V3 => [at[0] + fw[0] * 0.15 + rt[0] * 0.05 * s, at[1] + k * 0.7, at[2] + fw[2] * 0.15 + rt[2] * 0.05 * s];
  const hl = toBody(t, pip, eye(-1)), hr = toBody(t, pip, eye(1));
  const away = clamp01(open);
  pip.pose = { ...pip.pose, handL: [...add3(lerpV(hl, [-0.7, 0.42, 0.3], away), [0, -0.42 * Math.sin(Math.PI * away), 0.22 * Math.sin(Math.PI * away)]), 1] as [number, number, number, number], handR: [...lerpV(hr, [0.45, -0.32, 0.62], away), 1] as [number, number, number, number] };
  const g = glide(t, SEA, FLY);
  return {
    c: near(kcam(lerpV([0.14, 1.42, 3.0], [0.2, 1.36, 2.5], g), lerpV([0.08, 0.76, 0], [0.12, 0.74, 0], g), 42)), shake: handheld(t, 0.01), expo: 0.8, look: { focus: [0.2, 0.75, 0.35], range: 0.9, blur: 1.8, bloom: 0.45, threshold: 1.1 },
    body: (
      <Beach t={t} wave={SEE + 0.12}>
        <PipActor t={t} a={pip} />
        <Castle at={cs} />
        <Fly t={t} at={at} rot={[0, yaw, 0.06 * Math.sin(t * 11) * wow]} k={k} p={{ head: [-0.12 * wow, 0.1, 0.05 * Math.sin(t * 7)], look: [0.25, 0.25 * wow], wide: wow, smile: 0.35 * smooth(win(o, 0.7, 0.9)), wings: lerp(0.1, 1, open), buzz: 0.9 * smooth(win(o, 0.22, 0.32)), glow: 0.75 * wow, kick: hop > 0.02 ? 0.8 : 0, armL: lerpV([-0.13, 0.27, 0.24], [-0.17, 0.56, 0.26], wow), armR: lerpV([0.13, 0.27, 0.24], [0.17, 0.56, 0.26], wow), tail: 0.5 * wow, hatTilt: 0.2 * ring(o, 4, 5) }} />
      </Beach>
    ),
  };
};

/* ---------- somebody else can do the flying ---------- */
const ride = (t: number): Shot => {
  const a = t - FLY, d = DANCE - FLY;
  const dive = bump(t, FLY + 0.55, FLY + 1.35, 0.3, 0.45);
  const roll = 0.22 * Math.sin(a * 2.6 - 0.5) - 0.26 * dive, pitch = -0.12 + 0.2 * dive - 0.2 * smooth(win(t, FLY + 1.2, DANCE)), yaw = -0.42 + 0.16 * Math.sin(a * 1.7);
  const y = 0.12 * Math.sin(a * 3) - 0.14 * dive + 0.06 * smooth(win(t, FLY + 1.2, DANCE)) - 0.55 * (1 - smooth(win(a, -0.1, 0.35)));
  const scared = 1 - smooth(win(t, FLY + 1.25, FLY + 1.5));
  const pip: PDef = { at: [0, 0.07, -0.34], spin: 0, scale: 0.95, pose: { fat: 0.15, tuck: 1, fear: scared, mouth: 0.95, wide: 0.6, smile: 0.4 * (1 - scared), lookX: 0.1 * Math.sin(t * 17) * scared, lookY: 0.2, flutter: 1, phase: t * 40, tilt: -0.5 * roll, handL: [...lerpV([-0.62, -0.5, 0.35], [-0.66, 0.74 + 0.05 * Math.sin(t * 23), 0.12], 1 - scared), 1] as [number, number, number, number], handR: [...lerpV([0.62, -0.5, 0.35], [0.66, 0.74 + 0.05 * Math.cos(t * 23), 0.12], 1 - scared), 1] as [number, number, number, number], squash: 1 + 0.03 * Math.sin(t * 13) } };
  const g = glide(t, FLY, DANCE);
  return {
    c: near(kcam(lerpV([0.95, 1.25, 3.5], [-0.8, 1.6, 3.05], g), lerpV([0.0, 0.3, 0.1], [0, 0.36, 0.1], g), 46)), shake: handheld(t, 0.018, 0.35), expo: 0.74, look: { bloom: 0.55, threshold: 1.05, focus: [0, 0.6, 0.4], range: 3, blur: 1.2 },
    body: (
      <Golden t={t}>
        <group position={[0, y, 0]} rotation={[pitch, yaw, roll]}>
          <PaperPlane />
          <PipActor t={t} a={pip} />
          <Fly t={t} at={[0, 0.048, 0.62]} rot={[0.1, 0, 0]} k={0.36} p={{ wings: 0.95, sweep: 0.5, buzz: 0, head: [-0.2, 0.28 * Math.sin(a * 3), 0.1 * Math.sin(a * 6)], smile: 0.9, glow: 0.55, armL: [-0.24, 0.72 + 0.03 * Math.sin(t * 21), 0.1], armR: [0.24, 0.72 + 0.03 * Math.cos(t * 21), 0.1], hatTilt: 0.1 * Math.sin(t * 19), tail: 0.35 + 0.1 * Math.sin(t * 16) }} />
        </group>
        <Glow at={[-1.9, 1.7, -8]} s={7} color="#ffb060" k={0.5} />
      </Golden>
    ),
  };
  void d;
};

/* ---------- first dance ---------- */
const dance = (t: number): Shot => {
  const b = (t - DANCE) / BEAT, n = Math.floor(b), f = b - n;
  const hitK = 1 - (1 - clamp01(f * 3.4)) ** 3; // snaps into each move, holds, goes again
  const sd = n % 2 ? -1 : 1, s = lerp(-sd, sd, hitK);
  const bounce = Math.abs(Math.sin(b * Math.PI));
  const UP: V3 = [0.72, 0.78, 0.18], DN: V3 = [0.62, -0.38, 0.42];
  const m = (v: V3): V3 => [-v[0], v[1], v[2]];
  const kR = clamp01(s * 0.5 + 0.5);
  const spin = n >= 2 ? 6.283 * smooth(clamp01((b - 2) / 0.9)) : 0;
  const pip: PDef = { at: [-0.4 + 0.06 * s, 0, 0], spin: 0.26 + 0.12 * s, lift: 0.05 * bounce, pose: { mouth: 0.75, wide: 0.7, smile: 0.7, brow: 0.3, lookX: 0.45, lookY: 0.05, blink: sd < 0 ? 0.0 : 0, tilt: -0.13 * s, squash: 1 - 0.06 * (1 - bounce) + 0.03 * bounce, handR: [...lerpV(DN, UP, kR), 1] as [number, number, number, number], handL: [...lerpV(m(UP), m(DN), kR), 1] as [number, number, number, number] } };
  const fu: V3 = [0.32, 0.72, 0.1], fd: V3 = [0.26, 0.2, 0.26];
  const g = glide(t, DANCE, CLOCK);
  return {
    c: near(kcam(lerpV([-0.3, 0.98, 3.35], [0.2, 1.06, 3.0], g), lerpV([-0.05, 0.88, 0], [-0.05, 0.88, 0], g), 42)), shake: add3(handheld(t, 0.01), [0, -0.012 * hit(f * BEAT, 0.14), 0]), expo: 0.9, look: { bloom: 0.75, threshold: 0.95, focus: [0.05, 0.85, 0.2], range: 1.4, blur: 1.8 },
    body: (
      <Disco t={t} beat={b}>
        <PipActor t={t} a={pip} />
        <Podium at={[0.38, 0, 0.18]} beat={f} />
        <Fly t={t} at={[0.38 + 0.03 * s, 0.52 + 0.07 * bounce + 0.12 * Math.sin(Math.PI * clamp01((b - 2) / 0.9)) * (n >= 2 ? 1 : 0), 0.18]} rot={[0, -0.2 + 0.2 * s + spin, -0.2 * s]} k={0.36} p={{ wings: 0.35 + 0.6 * hitK * (n % 2 ? 1 : 0.4), buzz: n >= 2 && f < 0.9 ? 0.7 : 0, smile: 0.95, glow: 0.45 + 0.3 * hit(f * BEAT, 0.3), head: [-0.05, 0.1, -0.16 * s], armR: lerpV(fd, fu, kR), armL: lerpV(m(fu), m(fd), kR), kick: 0.25 * bounce, squash: 1 - 0.09 * (1 - bounce), hatTilt: 0.12 * s }} />
      </Disco>
    ),
  };
};
const podM = new THREE.MeshPhysicalMaterial({ color: "#1c1430", roughness: 0.3, clearcoat: 1 });
const ringM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.5, 1.6), toneMapped: false });
const Podium: React.FC<{ at: V3; beat: number }> = ({ at, beat }) => <group position={at}><mesh material={podM} position={[0, 0.25, 0]} castShadow receiveShadow><cylinderGeometry args={[0.27, 0.31, 0.5, 40]} /></mesh>{[0.08, 0.26, 0.44].map((y, i) => <mesh key={i} material={ringM} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.312 - 0.08 * y + 0.006 * hit(beat, 0.4), 0.011, 8, 48]} /></mesh>)}</group>;

/* ---------- then he saw the clock ---------- */
const Tear: React.FC<{ k: number; x?: number }> = ({ k, x = -0.17 }) => { if (k <= 0) return null; const y = -0.062 - 0.072 * smooth(k), r = 0.024 * Math.min(1, k * 4); return <mesh geometry={BALL} material={waterM} position={[x - 0.01 * k, y, Math.sqrt(Math.max(0, 1 - (x / 0.5) ** 2 - (y / 0.46) ** 2)) * 0.48 + 0.006]} scale={[r, r * (1.25 + 0.3 * k), r * 0.8]} />; };
const hill = (t: number): Shot => {
  const up = smooth(win(t, SAW, SAW + 0.16)) * (1 - smooth(win(t, ALREADY + 0.5, ALREADY + 0.75))); // his eyes go to the counter on the screen
  const fall = smooth(win(t, SAW + 0.32, SAW + 0.85));
  const notice = smooth(win(t, SAW + 0.75, SAW + 1.1)); // she sees his face, not the clock
  const T1 = TEAR + 0.12; // the tear
  const wipe = smooth(win(t, TEAR + 0.42, TEAR + 0.78)), wiped = win(t, TEAR + 0.78, TEAR + 0.86);
  const hug = smooth(win(t, TEAR + 1.02, TEAR + 1.42));
  const say = talk(t, L("already"));
  const br = Math.sin(t * 2.1);
  const pip: PDef = { at: [0, 0, 0], spin: PIP_SPIN, pose: { lookX: lerp(lerp(0.3, -0.25, up), 0.0, smooth(win(t, ALREADY + 0.55, ALREADY + 0.8))), lookY: lerp(lerp(0.45, 1.0, up), -0.02, smooth(win(t, ALREADY + 0.55, ALREADY + 0.8))), cross: CR * smooth(win(t, ALREADY + 0.6, ALREADY + 0.85)), mouth: say > 0 ? 0.25 + 0.55 * say : lerp(0.4, 0.12, fall), smile: 0.45 * (1 - fall) + 0.12 * hug, sad: say > 0 ? 0.42 : lerp(0.96, 0.4, hug) * fall, wet: smooth(win(t, SAW + 0.6, TEAR)), blink: Math.max(bump(t, CLOCK + 0.18, CLOCK + 0.32, 0.05, 0.06), bump(t, SAW + 0.42, SAW + 0.56, 0.05, 0.06), 0.97 * smooth(win(t, TEAR + 1.25, TEAR + 1.5)), 0.22 * fall), pitch: 0.04 * hug, tilt: 0.05 * fall + 0.012 * br, squash: 1 + 0.014 * br - 0.02 * fall + 0.012 * hit(t - TEAR - 0.05, 0.3) } };
  // she flutters down to his cheek, wipes the tear, and comes back up to hold his nose
  const hv = smooth(win(t, TEAR + 0.1, TEAR + 0.4)) * (1 - smooth(win(t, TEAR + 0.84, TEAR + 1.12)));
  const yaw = lerp(lerp(FLY_YAW + 0.45, FLY_YAW - 0.55, notice), -1.0, hv);
  const spot: V3 = lerpV(add3(NOSE, [-0.01 * hug, 0.035 * hug, 0.02]), [-0.045 + 0.006 * Math.sin(t * 9), -0.245 + 0.008 * Math.sin(t * 11), 0.545], hv);
  const lean = 0.24 * hug;
  const tk = win(t, T1 - 0.5, T1 + 0.5);
  const swipe = 0.045 * wipe * smooth(win(t, TEAR + 0.7, TEAR + 0.84));
  const tp: V3 = [-0.17 - 0.01 * tk - swipe, -0.062 - 0.072 * smooth(tk) + swipe * 0.6, 0.455];
  const wv = new THREE.Vector3(tp[0] - spot[0], tp[1] - spot[1], tp[2] - spot[2]).multiplyScalar(1 / KN).applyEuler(new THREE.Euler(0, -yaw, 0));
  const wp: V3 = [wv.x, wv.y, wv.z]; // her front foot is on the tear itself
  pip.face = (
    <>
      <Tear k={tk * (wiped < 1 ? 1 : 0)} />
      <Fly t={t} at={spot} rot={[lean, yaw - 0.25 * hug, 0.05 * br * (1 - hug)]} k={KN} p={{ kick: hv, buzz: 0.85 * smooth(clamp01(hv * 3)), head: [lerp(lerp(-0.5, 0.0, notice), 0.22, hug), lerp(0.35, 0.1, notice), lerp(0.1 * br, 0.16, notice) * (1 - hug)], look: [0, lerp(0.75, 0.35, notice)], worry: 0.85 * notice * (1 - hug), smile: 0.6 * (1 - notice) + 0.7 * hug, blink: Math.max(0.96 * smooth(win(t, TEAR + 1.2, TEAR + 1.42)), bump(t, SAW + 1.15, SAW + 1.27, 0.04, 0.05)), wings: lerp(0.3, 0.7, hug), sweep: 0.5 + 0.5 * notice, glow: 0.35 + 0.1 * br - 0.15 * notice + 0.45 * hug, armR: lerpV(lerpV([0.13, 0.27, 0.24], wp, wipe * (hv > 0.3 ? 1 : hv / 0.3)), [0.24, 0.5, 0.42], hug), armL: lerpV([-0.13, 0.27, 0.24], [-0.24, 0.5, 0.42], hug), wet: 1, tail: 0.1 * hug }} />
    </>
  );
  const lamp = onPip(t, pip, [0.02, 0.15, 0.95]);
  const g = glide(t, CLOCK, LAKE);
  return { c: noseCam(lerp(0.05, 1.12, g)), shake: handheld(t, 0.006), expo: 1.0, look: { focus: onPip(t, pip, [0, 0.08, 0.5]), range: 0.62, blur: 3.4, bloom: 0.75, threshold: 0.95, ao: 1.2, aoRadius: 0.25 }, body: <Hill t={t}><PipActor t={t} a={pip} /><pointLight position={lamp} color="#ffb45a" intensity={0.55 + 0.35 * hug} distance={4} decay={1.6} /></Hill> };
};

/* ---------- and the whole lake wakes up ---------- */
const lightAt = (t: number, from: V3): V3 => { const a = Math.max(0, t - ZERO + 0.25); const r = 0.9 * (1 - Math.exp(-a * 1.1)); return [from[0] + r * Math.sin(a * 2.6), from[1] + 0.12 + 0.35 * a + 1.05 * a * a * Math.exp(-a * 0.16) * 0.95, from[2] + r * (Math.cos(a * 2.6) - 1) + 0.25 * r]; };
/** his hands: low while she stands on them, up as she lifts off, down again with the hat once she is a light */
const HY = (t: number) => -0.36 + 0.07 * smooth(win(t, LAKE + 0.55, ZERO)) - 0.05 * smooth(win(t, ZERO + 0.5, ZERO + 1.0));
const lake = (t: number): Shot => {
  const rise = smooth(win(t, LAKE + 0.55, ZERO)), turn = smooth(win(t, ZERO - 0.2, ZERO + 0.16));
  const a = t - ZERO;
  const look = smooth(win(t, ZERO - 0.1, ZERO + 0.5));
  const pip: PDef = { at: [0, 0.325, 0.15], spin: 0.0, pose: { sad: lerp(0.6, 0.36, smooth(win(t, LAKE + 0.4, LAKE + 0.8))), smile: 0.35 * smooth(win(t, LAKE + 0.4, LAKE + 0.8)), wet: 1, mouth: lerp(0.2, 0.42, look), lookX: 0.1, lookY: lerp(lerp(-0.45, 0.35, rise), 1.0, look), pitch: lerp(0.04, -0.2, look), blink: bump(t, LAKE + 0.32, LAKE + 0.5, 0.07, 0.08), squash: 1 + 0.014 * Math.sin(t * 2.4), handL: [-0.1, HY(t), 0.66, 1], handR: [0.1, HY(t), 0.66, 1] } };
  const palm = onPip(t, pip, [0, HY(t) + 0.088, 0.68]);
  const up: V3 = [palm[0] + 0.03 * Math.sin(t * 5) * rise + 0.12 * rise * rise, palm[1] + 0.2 * rise * rise, palm[2] + 0.1 * rise];
  const lit = lightAt(t, up);
  const hatFall = clamp01((a - 0.0) / 0.5);
  const hatFrom: V3 = [up[0], up[1] + 0.26, up[2]];
  const hat: V3 = [lerp(hatFrom[0], palm[0], hatFall), lerp(hatFrom[1], palm[1] + 0.0, hatFall * hatFall), lerp(hatFrom[2], palm[2] - 0.01, hatFall)];
  const g = smooth(win(t, ZERO - 0.1, WIDE + 1.15)), g2 = win(t, ZERO - 0.1, MORN);
  const dist = 2.55 * Math.pow(12.8 / 2.55, g) - 0.18 * win(t, LAKE, ZERO) + 0.9 * g2 * g;
  const c = near(kcam([lerp(0.22, -0.5, g), lerp(1.72, 2.0, g), dist], [0, lerp(lerp(1.04, 1.08, win(t, LAKE, ZERO)), 3.55, g), 0.1], lerp(40, 50, g)));
  const wake = ZERO + 0.12;
  const show = 1 - turn;
  return {
    c, shake: handheld(t, lerp(0.006, 0.02, g)), expo: 1.0, look: { bloom: 0.95, threshold: 0.9, ao: lerp(1, 0.3, g), aoRadius: 0.3, ...(g < 0.02 ? { focus: [0, 1.1, 0.5] as V3, range: 1.2, blur: 2.6 } : {}) },
    body: (
      <>
        <Lake t={t}>
          <PipActor t={t} a={pip} />
          {a > -0.05 && <group position={hat} rotation={[0.5 * Math.sin(hatFall * 6) * (1 - hatFall), 0, 0.6 * Math.sin(hatFall * 7) * (1 - hatFall)]} scale={0.3}><Hat /></group>}
        </Lake>
        {show > 0.01 && <Fly t={t} at={up} rot={[-0.08 * rise, lerp(1.15, 0.2, smooth(win(t, LAKE + 0.6, LAKE + 1.05))), 0.05 * Math.sin(t * 3)]} k={0.29 * (0.35 + 0.65 * show)} p={{ hat: a > -0.05 ? 0 : 1, glow: 0.45 + 0.45 * rise + 1.2 * turn, smile: 0.3 + 0.5 * rise, blink: 0.95 * smooth(win(t, LAKE + 0.95, LAKE + 1.2)), wings: lerp(0.4, 1, rise), buzz: 0.6 * rise, kick: rise, head: [-0.55 + 0.3 * smooth(win(t, LAKE + 0.9, ZERO)), lerp(0.5, 0, rise), 0.1], wet: 1, armL: lerpV([-0.13, 0.27, 0.24], [-0.34, 0.45, 0.1], rise), armR: lerpV(wave(t * (t < LAKE + 0.5 ? 1 : 0)), [0.34, 0.45, 0.1], rise), tail: 0.4 * rise }} />}
        <Halo at={lerpV([up[0], up[1] + 0.13, up[2]], lit, turn)} s={0.75 + 0.7 * turn} color="#ffc65a" k={0.22 * rise + 0.22 * hit(a + 0.15, 1.1)} />
        <pointLight position={lerpV([up[0], up[1] + 0.2, up[2] + 0.25], [lit[0], lit[1], lit[2] + 0.3], turn)} color="#ffb85a" intensity={0.7 + 1.8 * rise + 5 * smooth(clamp01(a * 2))} distance={9} decay={1.5} />
        <pointLight position={[0.8, 1.6, 2.4]} color="#ffb85a" intensity={4.5 * smooth(win(t, ZERO + 0.5, WIDE + 0.4))} distance={9} decay={1.4} />
        {/* her light, and the thread it leaves */}
        {a > -0.2 && [1, -1].map((s) => <Dots key={s} n={70} order={s > 0 ? 7 : 0} f={(i) => { const q = t - i * 0.016; if (q < ZERO - 0.2) return null; const p = lightAt(q, up); const f = 1 - i / 70; return [p[0] + (i ? 0.03 * wobble(q, 3, i) : 0), s * p[1], p[2], (i === 0 ? lerp(0.24, 0.62, g) : lerp(0.07, 0.15, g) * f + 0.02) * smooth(win(t, ZERO - 0.2, ZERO + 0.15)), 2.4, 1.75, 0.8, (i === 0 ? 1 : lerp(0.3, 0.55, g) * f * f) * (s > 0 ? 1 : 0.45)]; }} />)}
        <Swarm t={t} t0={wake} />
        <pointLight position={[0.4, 2.4, dist - 0.4]} color="#ffd9a0" intensity={7 * smooth(win(t, ZERO + 0.4, WIDE))} distance={7} decay={1.2} />
        {/* a few of the others, close enough to have faces */}
        {a > 0.2 && [[-1.25, 1.55, 6.2, 0], [1.2, 2.3, 7.4, 1], [-0.75, 1.1, 9.6, 2]].map(([x, y, z, i]) => { const b = a - 0.35 - 0.12 * i; if (b < 0 || dist < z + 2.4) return null; return <Fly key={i} t={t + i} at={[x + 0.2 * wobble(t, 0.6, i * 9), y + 0.75 * b + 0.12 * wobble(t, 0.9, i * 5) - 0.5, z]} rot={[-0.15, (x > 0 ? -0.6 : 0.6) + 0.3 * Math.sin(t + i), 0.15 * Math.sin(t * 2 + i)]} k={0.36 * smooth(clamp01((dist - z - 2.4) * 1.2))} p={{ hat: 0, kick: 1, buzz: 0.8, wings: 0.7, glow: 0.55, smile: 0.7, look: [x > 0 ? -0.4 : 0.4, 0.4], head: [-0.2, 0, 0.08], tail: 0.3 }} />; })}
      </>
    ),
  };
};
void Puffs; void dart;

export const shotAt = (t: number): Shot => {
  if (t < CAKE) return meadowShot(t);
  if (t < EAT) return party(t);
  if (t < PIPE) return eat(t);
  if (t < SEA) return pipEats(t);
  if (t < FLY) return sea(t);
  if (t < DANCE) return ride(t);
  if (t < CLOCK) return dance(t);
  if (t < LAKE) return hill(t);
  if (t < MORN) return lake(t);
  return morning(t);
};
export const MayflyScene: React.FC<{ t: number }> = ({ t }) => {
  const v = shotAt(t);
  return (
    <>
      <Exposure value={v.expo ?? 0.9} />
      <CameraRig c={v.c} shake={v.shake} />
      {v.body}
      <Look {...v.look} />
    </>
  );
};
