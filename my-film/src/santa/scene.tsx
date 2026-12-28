import * as THREE from "three";
import { CameraRig, Cam, Exposure } from "../core/rig";
import { V3, bump, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { Glow } from "../kit/fx";
import { Look } from "../kit/look";
import { add3, glide, handheld, hit, ring, spring01 } from "../kit/motion";
import { BALL, BOX, CYL, std } from "../kit/room";
import type { PipPose } from "../hop/Pip";
import { Bod, Fruit, into, out } from "../float/people";
import { Motes, PipLids } from "../under/world";
import { Mist as Mist0, steam } from "../cloud/world";
import { ARRIVE, DROP, DUR, END, EYES, FLICK, FLOP, GIVE, HIDE, LAND, LID, LIFT, LIGHTS, NOPE, ONCE, OPEN, OVER, PASS1, REST, RUN, SACK, SIGN, TAG, TIP } from "./timeline";
import { Blanket, FP, Gift, HatKit, House, Living, Moth, Night, Pile, RIDGE, RoomMood, SEAT, Sack, Santa, SantaKit, Sign, Sleigh, Slipper, Snow, Sofa, Stocking, Tree } from "./world";

const PK = 0.9, PY = 0.735, SK = 1.12, SY = 0.914;
const k01 = (t: number, a: number, b: number) => smooth(win(t, a, b));
const mix = lerpV;
const Mist: React.FC<{ color: string; list: { p: V3; s: number; o: number; r?: number }[] }> = ({ color, list }) => <Mist0 color={color} list={list.map((q, i) => ({ r: i * 1.7, ...q }))} />;
type Shot = { c: Cam; shake?: V3; expo: number; focus: V3; range?: number; blur?: number; bloom?: number; body: React.ReactNode };
const near = (c: Cam): Cam => ({ ...c, near: 0.05, far: 90 });
const H = (b: Bod, p: V3, w = 1): [number, number, number, number] => { const q = into(p, b); return [q[0], q[1], q[2], w]; };
const pip = (x: number, y: number, z: number, o: Partial<Bod> = {}): Bod => ({ c: [x, y, z], k: PK, ...o });
const san = (x: number, y: number, z: number, o: Partial<Bod> = {}): Bod => ({ c: [x, y, z], k: SK, ...o });

const DAY: RoomMood = { day: 1, fire: 0, warm: 0 }, NIGHT: RoomMood = { day: 0, fire: 0, warm: 0.18 }, COSY: RoomMood = { day: 0, fire: 1, warm: 0.25 };
const NextDoor: React.FC<{ t: number }> = ({ t }) => <group position={[0.72, 0.74, -0.2]}><Pile t={t} /><mesh geometry={BOX} material={std("#8a6fb8", 0.9)} position={[0, 1.6, -4]} scale={[3.4, 3, 0.3]} /></group>;
/** tears that sit on the lower lid (body space) */
const wetM = new THREE.MeshPhysicalMaterial({ color: "#dff3ff", roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.8, emissive: "#9fd8ff", emissiveIntensity: 0.3 });
const Tears: React.FC<{ k: number; u?: number }> = ({ k, u = 0 }) => k <= 0.02 ? null : <>{[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={wetM} position={[s * 0.155, 0.022, 0.478]} scale={[0.075 * k, 0.022 * k, 0.022]} />)}{u > 0 && u < 1 && <mesh geometry={BALL} material={wetM} position={[0.25, 0.0 - 0.2 * u * u, 0.455]} scale={[0.02, 0.03, 0.018]} />}</>;
/** the tree suit, worn over the body */
const Suit: React.FC<{ t: number; on?: number; sway?: number }> = ({ t, on = 1, sway = 0 }) => <group position={[0, 0.02, -0.04]} scale={[1.16, 1.36, 1.16]}><Tree t={t} hole on={on} sway={sway} /></group>;
const TreePip: React.FC<{ t: number; b: Bod; pose: Partial<PipPose>; on?: number; sway?: number; tears?: number; blinks?: boolean }> = ({ t, b, pose, on, sway, tears = 0, blinks }) => <Fruit t={t} b={b} pose={pose} blinks={blinks} hat={<><Suit t={t} on={on} sway={sway} /><Tears k={tears} /></>} />;

/* ------------------------------------------------------------------ */
const shot = (t: number): Shot => {
  /* 1. Christmas morning, and the stocking is empty again */
  if (t < SIGN) {
    const sh = 1 - k01(t, 1.35, 1.6), sk = Math.sin(t * 34) * sh, turn = k01(t, ONCE - 0.12, ONCE + 0.2), p = glide(t, 0, SIGN, 0.45);
    const b = pip(-0.13, PY + 0.02 * Math.abs(sk), 0.42, { ry: 0.16 + 0.34 * turn, rz: -0.05 + 0.02 * sk, rx: -0.03 });
    const cuff: V3 = [lerp(0.33, 0.4, turn) + 0.01 * sk, lerp(0.78, 0.16, turn) + 0.035 * sk, 0.72 - 0.1 * turn], toe: V3 = [cuff[0] - 0.03, cuff[1] + 0.47, cuff[2] - 0.02];
    const m = clamp01((t - 0.2) / 2.6);
    return {
      c: near(kcam(mix([0.1, 1.06, 2.42], [0.16, 1.14, 2.08], p), mix([0.02, 0.79, 0.2], [0.19, 1.02, 0], p), 46)),
      shake: add3(handheld(t, 0.012, 0.2), [0, 0.008 * sk, 0]), expo: 1.08, focus: [0, 0.85, 0.7], range: lerp(0.9, 2.6, turn), blur: 2.4,
      body: (
        <Living t={t} m={DAY} sock={false} outside={<NextDoor t={t} />}>
          <Fruit t={t} b={b} pose={{ fear: 0.85 - 0.2 * turn, mouth: lerp(0.5, 0.24, turn), lookX: lerp(0.75, 0.95, turn), lookY: lerp(-0.35 + 0.3 * Math.sin(t * 3), 0.35, turn), squash: 1 + 0.03 * sk, handR: H(b, toe), handL: H(b, lerpV([0.24, 0.36, 0.86], [-0.42, 0.42, 0.6], turn)), flutter: 0.4 * sh }} hat={<Tears k={0.8 * turn} />} />
          <Stocking at={cuff} rot={[0.06, 0, Math.PI + 0.1 * sk]} s={0.2} />
          <Moth t={t} s={1.5} at={[lerp(0.36, 0.2, m) + 0.12 * Math.sin(m * 11), lerp(0.6, 1.62, m) + 0.05 * Math.sin(m * 17), 0.95 + 0.1 * Math.sin(m * 7)]} />
          {Array.from({ length: 12 }).map((_, i) => { const u = (t * 1.1 + hash(i)) % 1; return <mesh key={i} geometry={BALL} position={[cuff[0] + 0.12 * (hash(i * 3) - 0.5), cuff[1] - 0.7 * u * u, cuff[2] + 0.1 * (hash(i * 5) - 0.5)]} scale={0.007 * sh}><meshStandardMaterial color="#efe3cf" roughness={1} /></mesh>; })}
        </Living>
      ),
    };
  }
  /* 2. the sign */
  if (t < LIGHTS) {
    const a = t - DROP, land = clamp01(a / 0.16), y = lerp(1.6, 0, land * land), p = glide(t, SIGN, LIGHTS, 0.4), f = (t - PASS1) / (LIGHTS - PASS1 + 0.15);
    const sq = 1 - 0.1 * ring(a - 0.16, 5, 7);
    const b = pip(-0.72, RIDGE + 0.05 + PY + 0.05 * Math.abs(ring(a - 0.16, 4, 6)), 0.12, { ry: 0.3 - 1.0 * k01(f, 0.55, 0.95) + 0.5 * k01(f, -0.1, 0.2), rz: 0.04 });
    return {
      c: near(kcam(mix([-0.1, 3.05, 5.5], [-0.05, 3.2, 4.9], p), [-0.02, lerp(3.55, 3.75, p), 0], 44)),
      shake: add3(handheld(t, 0.014, 0.2), [0, 0.05 * ring(a - 0.16, 8, 8), 0]), expo: 1.2, focus: [-0.2, 3.4, 0.2], range: 60, blur: 0.5, bloom: 0.8,
      body: (
        <Night t={t} moon={[1.9, 9.6, -22]} moonR={2.7} snow={[0, 3.6, 1]}>
          <House t={t} />
          <group scale={[1, sq, 1]} position={[0.32, RIDGE + 0.02 + y, 0.12]}><Sign at={[0, 0, 0]} rot={[0, -0.12, 0.03 + 0.06 * ring(a - 0.16, 4, 5)]} s={0.86} /></group>
          <Fruit t={t} b={b} pose={{ mouth: lerp(0.65, 0.35, k01(f, 0.5, 0.8)), armsUp: 0.85 * (1 - k01(f, 0.5, 0.75)), spread: 0.3, fear: 0.75 * k01(f, 0.55, 0.8), lookY: 0.75 * k01(f, 0, 0.2), lookX: lerp(0.4, 0.8, k01(f, 0, 0.3)) } as Partial<PipPose>} />
          {f > 0 && <Sleigh t={t} at={[lerp(-7.5, 8.5, f), 7.7 + 1.0 * Math.sin(f * 3.1), -14]} rot={[-0.1 + 0.2 * f, Math.PI / 2, 0]} s={0.72} />}
        </Night>
      ),
    };
  }
  /* 3. far too many lights, and the town goes dark */
  if (t < RUN) {
    const a = t - FLICK, on = a > 0 && !(a > 0.07 && a < 0.12) ? 1 : 0, p = k01(t, FLICK + 0.02, FLICK + 0.75), f = (t - FLICK - 0.75) / (RUN - FLICK - 0.6);
    const b = pip(-0.2, RIDGE + 0.05 + PY, 0.12, { ry: 0.1 }), j = clamp01((t - LIGHTS - 0.1) / (FLICK - LIGHTS - 0.1));
    const pl = [out([-0.32 + 0.24 * j * j, -0.2, 0.62], b), out([0.32 - 0.24 * j * j, -0.2, 0.62], b)];
    return {
      c: near(kcam(mix([-0.1, 3.45, 2.75], [0, 3.1, 8.3], p), mix([-0.12, 3.38, 0], [0, 3.05, 0], p), lerp(44, 47, p))),
      shake: add3(handheld(t, 0.014, 0.2), [0, 0.06 * ring(a, 9, 6), 0]), expo: lerp(1.2, 0.98, on), focus: [0, 3.2, 0.3], range: 60, blur: 0.5, bloom: lerp(0.8, 1.25, on),
      body: (
        <Night t={t} town={1 - on * 1.1} moon={[2.2, 10.4, -22]} moonR={2.6} snow={[0, 3.2, 2]}>
          <House t={t} bulbs lit={on} />
          <Fruit t={t} b={b} pose={{ mouth: lerp(0.3, 0.9, on), armsUp: 0.9 * k01(a, 0.35, 0.5), lookY: lerp(-0.6, 0.5, on), handL: a < 0.35 ? H(b, pl[0]) : undefined, handR: a < 0.35 ? H(b, pl[1]) : undefined, squash: 1 + 0.08 * ring(a, 4, 6) }} />
          {a < 0.35 && [0, 1].map((i) => <group key={i} position={add3(pl[i], [i ? -0.05 : 0.05, 0, 0.03])} rotation={[0, 0, Math.PI / 2]}><mesh geometry={CYL} material={std(i ? "#2f9b57" : "#d5202e", 0.4)} scale={[0.05, 0.12, 0.05]} /><mesh geometry={CYL} material={std("#ffc53a", 0.3, 0.6)} position={[0, i ? 0.08 : -0.08, 0]} scale={[0.02, 0.06, 0.02]} /></group>)}
          <Glow at={add3(b.c, [0, -0.12, 0.6])} s={1.6} color="#fff1b0" k={1.0 * hit(a, 0.3)} />
          {f > 0 && <Sleigh t={t} at={[lerp(6.2, -6.6, f), 6.0 + 0.9 * Math.sin(f * 3.1), -6]} rot={[0, -Math.PI / 2, 0]} s={0.78} />}
        </Night>
      ),
    };
  }
  /* 4. the runway: straight at us, straight over, gone */
  if (t < HIDE) {
    const cover = t >= NOPE, a = t - RUN, u = clamp01((t - RUN - 0.25) / (OVER - RUN - 0.25)), ap = u ** 2.0, gone = t - OVER, c0 = t - NOPE;
    const w = Math.sin(t * 9), b = pip(cover ? 0 : -0.16, PY + 0.04, 0.2, { ry: cover ? 0 : 0.12 - 0.1 * w, rz: cover ? 0.03 * ring(c0, 3, 4) : 0.05 * w, rx: -0.16 * k01(gone, -0.3, 0) * (cover ? 0 : 1) });
    const hl = out([-0.72, 0.42 + 0.3 * w, 0.2], b), hr = out([0.72, 0.42 - 0.3 * w, 0.2], b);
    const wand = (p: V3, r: number, k: string) => <group key={k} position={p} rotation={[0.2, 0, r]}><mesh geometry={CYL} material={std("#23232c", 0.5)} scale={[0.035, 0.16, 0.035]} /><mesh geometry={CYL} position={[0, 0.25, 0]} scale={[0.045, 0.36, 0.045]}><meshStandardMaterial color="#ff5a1f" emissive="#ff4a10" emissiveIntensity={cover ? 0.25 : 3} /></mesh></group>;
    return {
      c: near(cover ? kcam([0, 0.92, 2.5 - 0.12 * c0], [0, 0.92, 0], 42) : kcam(mix([0.3, 1.12, 3.5], [0.2, 0.75, 2.75], glide(t, RUN, OVER, 0.4)), [0, lerp(1.12, 1.42, k01(t, OVER - 0.6, OVER)), 0], 54)),
      shake: add3(handheld(t, 0.014, 0.3), [0.05 * hit(gone, 0.5) * Math.sin(t * 60), 0.09 * hit(gone + 0.1, 0.6) * Math.sin(t * 71), 0]), expo: 1.18, focus: [0, 0.9, 0.5], range: 60, blur: 0.5, bloom: 0.95,
      body: (
        <Night t={t} moon={[-4.6, 11.4, -30]} moonR={2.4} snow={[0, 1.8, 0.5]}>
          {!cover && Array.from({ length: 14 }).map((_, i) => [-1, 1].map((s) => { const z = 0.5 - i * 1.5, on = Math.sin(a * 13 - i * 0.9) > -0.1 || a > 1.0; return <group key={`${i}${s}`} position={[s * 1.12, 0.16, z]}><mesh geometry={CYL} material={std("#2b2f44", 0.5)} position={[0, -0.06, 0]} scale={[0.07, 0.14, 0.07]} /><mesh geometry={BALL} scale={0.12}><meshBasicMaterial color={(on ? (i % 4 === 3 ? [3, 0.5, 0.35] : [3.2, 2.5, 1.1]) : [0.35, 0.3, 0.25]) as never} toneMapped={false} /></mesh></group>; }))}
          {cover ? <>
            <Fruit t={t} b={b} color="#f3f7ff" pose={{ mouth: 0.03, fear: 0.62, lookX: 0.6 * Math.sin(c0 * 5), lookY: 0.1, handL: [-0.6, 0.35, 0.2, 1], handR: [0.6, 0.35, 0.2, 1] }} hat={<>{Array.from({ length: 26 }).map((_, i) => { const q = i * 2.4, r = 0.34 * Math.sqrt(hash(i)); return <mesh key={i} geometry={BALL} material={snowM} position={[r * Math.cos(q), 0.42 + 0.17 * (1 - r / 0.36) + 0.03 * hash(i * 3), r * Math.sin(q)]} scale={0.14 + 0.05 * hash(i * 5)} castShadow />; })}</>} />
            {Array.from({ length: 30 }).map((_, i) => { const q = hash(i * 3) * 6.28, r = 0.3 + 0.5 * hash(i * 7); return <mesh key={i} geometry={BALL} material={snowM} position={[r * Math.cos(q), 0.12, 0.2 + r * 0.7 * Math.sin(q)]} scale={[0.26, 0.2 + 0.12 * hash(i), 0.24]} castShadow receiveShadow />; })}
            {wand(out([-0.62, 0.4, 0.24], b), 0.5, "l")}{wand(out([0.62, 0.4, 0.24], b), -1.9 - 0.2 * ring(c0 - 0.2, 3, 3), "r")}
            {(() => { const v = clamp01((c0 - 0.35) / 0.25); return <mesh geometry={BALL} material={snowM} position={[0.16, lerp(1.28, 0.36, v * v), 0.72]} scale={0.07 * (c0 > 0.2 ? 1 : 0.001)} />; })()}
          </> : <Fruit t={t} b={b} pose={{ mouth: lerp(0.7, 1, k01(gone, -0.4, 0)), lookY: 0.75 * k01(u, 0.5, 0.9), fear: 0.6 * k01(gone, -0.1, 0.1), handL: H(b, hl), handR: H(b, hr), flutter: 1, phase: t * 60, squash: 1 - 0.1 * hit(gone, 0.4) }} hat={<>{[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={std("#2456c9", 0.6)} position={[s * 0.5, 0.1, 0]} scale={[0.09, 0.15, 0.15]} castShadow />)}<mesh material={std("#1c2340", 0.4)} position={[0, 0.1, 0]}><torusGeometry args={[0.53, 0.025, 8, 40, Math.PI]} /></mesh></>} />}
          {!cover && wand(hl, 0.55 - 0.4 * w, "l")}{!cover && wand(hr, -0.55 - 0.4 * w, "r")}
          {!cover && gone < 0.12 && <Sleigh t={t} at={[lerp(1.6, 0.25, ap) + 0.1 * Math.sin(t * 3), lerp(8.2, 2.5, ap), lerp(-34, 3.4, ap)]} rot={[0.06, 0, 0.05 * Math.sin(t * 4)]} s={0.95} />}
          {!cover && u > 0.2 && gone < 0 && <Glow at={[lerp(1.6, 0.25, ap), lerp(8.4, 2.7, ap), lerp(-33, 1.5, ap)]} s={lerp(3, 2.2, ap)} color="#ff5a3a" k={0.5 * (1 - ap)} />}
          {gone > -0.12 && gone < 0.5 && !cover && <Mist color="#eef4ff" list={Array.from({ length: 16 }).map((_, i) => ({ p: [(hash(i) - 0.5) * 3, 0.1 + 0.9 * hash(i * 3), 0.9 + 0.7 * hash(i * 5)] as V3, s: 0.5 + 1.6 * clamp01((gone + 0.12) * 1.6), o: 0.5 * bump(gone, -0.12, 0.5, 0.12, 0.3) }))} />}
          {gone > 0 && !cover && <Snow t={t * 7} at={[0, 1.2, 0.8]} box={[3, 3, 2]} n={420} s={0.026} v={0.5} wind={0.8} />}
        </Night>
      ),
    };
  }
  /* 5. the best hiding place in the room */
  if (t < ARRIVE) {
    const a = t - HIDE, p = glide(t, HIDE, ARRIVE, 0.4), hop = spring01(a - 0.02, 3, 0.5), slp = k01(a, 0.95, 1.25) * (1 - k01(a, 1.42, 1.5));
    const b = pip(0.12, PY, 0.05, { ry: -0.12, rz: 0.05 * ring(a, 4, 5) });
    return {
      c: near(kcam(mix([0.1, 1.16, 3.0], [0.12, 1.06, 2.35], p), mix([0.12, 1.06, 0], [0.12, 0.98, 0], p), 47)), shake: handheld(t, 0.01, 0.1), expo: 1.3, focus: [0.1, 0.8, 0.4], range: 0.9, blur: 2.6, bloom: 0.9,
      body: (
        <Living t={t} m={NIGHT} sockSwing={0.02 * Math.sin(t * 2)}>
          <TreePip t={t} b={b} on={1} sway={0.6 * ring(a, 4, 4)} blinks={false} pose={{ mouth: lerp(0.2, 0.06, slp), lookX: 0.85 * Math.sign(Math.sin(a * 6.4)) * (1 - slp), lookY: 0.05, squash: lerp(0.8, 1, hop), blink: slp, handL: [-0.52, -0.12, 0.36, 1], handR: [0.52, -0.12, 0.36, 1] }} />
          <pointLight position={[0.3, 1.1, 1.3]} color="#ffd9a0" intensity={1.8} distance={3} />
        </Living>
      ),
    };
  }
  /* 6. boots in the hearth */
  if (t < SACK) {
    const a = t - LAND, p = glide(t, ARRIVE, SACK, 0.45), fall = clamp01((t - (LAND - 0.14)) / 0.14), out2 = k01(a, 0.35, 0.95), up = spring01(a - 0.55, 2.6, 0.5);
    const z = lerp(FP[2] + 0.2, -0.62, out2), sq = lerp(0.62, 1, clamp01(up)), b = san(lerp(FP[0], -0.4, out2), SY * lerp(0.72, 1, out2) * sq + (1 - fall) * 1.3, z, { ry: 0.25, rz: 0.1 * Math.sin(a * 5) * k01(a, 0.8, 1.1), rx: 0.25 * (1 - out2), k: lerp(0.86, SK, out2) });
    const tb = pip(0.68, PY, -0.72, { ry: -0.7 });
    return {
      c: near(kcam(mix([0.28, 1.12, 2.35], [0.16, 1.1, 2.2], p), mix([-0.02, 0.92, -0.9], [0.05, 0.98, -0.8], p), 47)), shake: add3(handheld(t, 0.012, 0.2), [0, 0.07 * ring(a, 9, 7), 0]), expo: 1.32, focus: [-0.2, 0.9, -0.6], range: 1.4, blur: 2, bloom: 0.8,
      body: (
        <Living t={t} m={NIGHT} sockSwing={0.05 * Math.sin(t * 2) + 0.35 * ring(a, 2, 2)}>
          <TreePip t={t} b={tb} on={1} sway={0.2 * ring(a, 5, 4)} blinks={false} pose={{ mouth: lerp(0.1, 0.85, k01(a, 0, 0.1)), lookX: -0.8, lookY: lerp(-0.1, 0.25, out2), fear: 0.6 * k01(a, 0, 0.1), handL: [-0.5, -0.1, 0.36, 1], handR: [0.5, -0.1, 0.36, 1], squash: 1 + 0.05 * ring(a, 5, 6) }} />
          {fall > 0.62 && <Santa t={t} b={b} soot={1} droop={0.75} brow={0.8} blinks={false} pose={{ squash: sq, tired: 1, mouth: 0.25, blink: lerp(0.95, 0.38, k01(a, 0.75, 1.0)), lookY: -0.3, lookX: 0.1 }} />}
          {t < LAND && Array.from({ length: 34 }).map((_, i) => { const v = (t - ARRIVE - 0.05 - 0.6 * hash(i)) / 0.3; return v < 0 ? null : <mesh key={i} geometry={BALL} material={sootM} position={[FP[0] + 0.5 * (hash(i * 3) - 0.5), Math.max(0.05, 1.05 - 1.1 * v * v), FP[2] + 0.28]} scale={0.018 + 0.022 * hash(i * 5)} />; })}
          <Mist color="#3a3035" list={Array.from({ length: 16 }).map((_, i) => ({ p: [FP[0] + (hash(i) - 0.5) * (0.5 + 1.5 * clamp01(a * 1.3)), 0.15 + 0.5 * hash(i * 3) + 0.4 * clamp01(a), FP[2] + 0.45 + 0.7 * clamp01(a * 1.5) * hash(i * 7)] as V3, s: 0.35 + 1.0 * clamp01(a * 1.6), o: a < 0 ? 0 : 0.8 * (1 - clamp01((a - 0.1) / 1.3)) }))} />
          <pointLight position={[-0.3, 1.5, 0.9]} color="#cfd8ff" intensity={2.6} distance={3.4} />
        </Living>
      ),
    };
  }
  /* 7. the sack */
  if (t < REST) {
    const tip = k01(t, TIP, TIP + 0.3), sh = tip * (1 - k01(t, TIP + 1.0, TIP + 1.2)), sk = Math.sin(t * 32) * sh, p = glide(t, SACK, EYES, 0.4), m = clamp01((t - TIP - 0.45) / 1.6);
    if (t >= EYES) {
      const e = t - EYES, b = pip(0.1, PY, 0.05, { ry: -0.28 });
      return {
        c: near(kcam([0.06, 0.98, 1.85 - 0.16 * e], [0.1, 0.92, 0], 44)), shake: handheld(t, 0.008, 0.1), expo: 1.34, focus: [0.1, 0.8, 0.4], range: 0.7, blur: 2.6, bloom: 0.9,
        body: <Living t={t} m={NIGHT}><TreePip t={t} b={b} tears={k01(e, 0, 0.35)} blinks={false} pose={{ mouth: 0.14, lookX: -0.5, lookY: 0.1 - 0.3 * k01(e, 0.3, 0.6), fear: 0.75, handL: [-0.2, -0.22, 0.52, 1], handR: [0.2, -0.22, 0.52, 1] }} /><pointLight position={[0.3, 1.1, 1.3]} color="#ffd9a0" intensity={2.0} distance={3} /></Living>,
      };
    }
    const b = san(-0.14, SY, -0.1, { ry: 0.12, rz: 0.03 * Math.sin(t * 2.4) });
    const mouthAt: V3 = [0.4, lerp(0.92, 0.42, tip) + 0.03 * sk, 0.46], top: V3 = [0.4, 1.03 + 0.03 * sk, 0.42];
    const g1: V3 = mix([-0.62, 0.5, 0.2], [0.24, 0.42 + 0.03 * sk, 0.56], tip);
    return {
      c: near(kcam(mix([0.05, 1.12, 2.75], [0.06, 1.08, 2.45], p), [0.1, 0.9, 0], 46)), shake: handheld(t, 0.01, 0.1), expo: 1.34, focus: [0, 0.95, 0.35], range: 1.0, blur: 2.2, bloom: 0.8,
      body: (
        <Living t={t} m={NIGHT} sockSwing={0.03 * Math.sin(t * 2)}>
          <TreePip t={t} b={pip(0.66, PY, -0.85, { ry: -0.5 })} pose={{ lookX: -0.6, lookY: 0.1, mouth: 0.25, handL: [-0.5, -0.1, 0.36, 1], handR: [0.5, -0.1, 0.36, 1] }} />
          <Santa t={t} b={b} soot={1} droop={0.9} brow={1} blinks={false} pose={{ tired: 1, mouth: 0.14, blink: lerp(0.34, 0.5, tip), lookX: 0.6, lookY: lerp(-0.3, -0.5, tip) - 0.1 * sk, fear: 0.5, handR: H(b, tip > 0.5 ? top : add3(mouthAt, [0.08, 0, 0])), handL: H(b, g1), squash: 1 + 0.02 * sk }} />
          <Sack t={t} at={tip > 0.5 ? mouthAt : mouthAt} rot={[0, 0, Math.PI * tip + 0.08 * sk]} s={0.52} />
          {m > 0 && <Moth t={t} s={1.5} at={[lerp(0.4, 0.02, m) + 0.1 * Math.sin(m * 12), lerp(0.4, 1.6, m), 0.72 + 0.1 * Math.sin(m * 7)]} />}
          <pointLight position={[-0.2, 1.4, 1.5]} color="#ffe0b8" intensity={2.6} distance={3.6} />
        </Living>
      ),
    };
  }
  /* 8. the only place he sits down */
  const SX = -0.38, SC: V3 = [SX, SEAT + 0.4, -0.02];
  if (t < GIVE) {
    const a = t - FLOP, d = clamp01((t - (FLOP - 0.22)) / 0.22), p = glide(t, REST, GIVE, 0.45), sag = 0.11 * spring01(a, 2.4, 0.4) * (a > 0 ? 1 : 0), y = lerp(SY + 0.12, SC[1] - sag * 0.75, d * d);
    const b = san(lerp(-0.2, SX + 0.12, d), y, lerp(0.42, SC[2], d), { ry: 0.12, rx: lerp(0.05, -0.22, d), rz: 0.05 * ring(a, 3, 4) + 0.05 });
    return {
      c: near(kcam(mix([0.12, 1.3, 3.5], [0.06, 1.16, 2.95], p), mix([0, 0.82, 0], [0.02, 0.9, 0], p), 45)), shake: add3(handheld(t, 0.01, 0.1), [0, 0.04 * ring(a, 7, 7), 0]), expo: 1.32, focus: [-0.2, 0.9, 0.3], range: 1.1, blur: 2.2, bloom: 0.8,
      body: (
        <Living t={t} m={NIGHT}>
          <Sofa at={[0, 0, -0.12]} dip={sag} />
          <TreePip t={t} b={pip(0.5, 1.12, -0.86, { ry: -0.45 })} tears={0.8} pose={{ lookX: -0.6, lookY: -0.1, fear: 0.4, mouth: 0.2, handL: [-0.5, -0.1, 0.36, 1], handR: [0.5, -0.1, 0.36, 1] }} />
          <Santa t={t} b={b} soot={1} droop={0.9} brow={1} blinks={false} pose={{ tired: 1, mouth: lerp(0.14, 0.5, bump(t, FLOP + 0.05, FLOP + 0.9, 0.15, 0.4)), blink: lerp(0.4, 1, k01(a, 0.1, 0.5)), tuck: 0.6 * d, handL: [-0.62, -0.28, 0.25, d], handR: [0.62, -0.28, 0.25, d], squash: 1 - 0.14 * ring(a, 3, 5) + 0.02 * Math.sin(t * 2.2) }} />
          <Mist color="#cfc6c4" list={a < 0 ? [] : Array.from({ length: 9 }).map((_, i) => ({ p: [SX + (hash(i) - 0.5) * 1.5, 0.6 + 0.35 * clamp01(a) * hash(i * 3), 0.3] as V3, s: 0.3 + 0.6 * clamp01(a), o: 0.35 * (1 - clamp01(a / 0.9)) }))} />
          <pointLight position={[-0.2, 1.5, 1.5]} color="#ffe0b8" intensity={2.6} distance={3.6} />
        </Living>
      ),
    };
  }
  /* 9. he had one for Santa */
  if (t < OPEN) {
    const a = t - GIVE, inn = k01(a, 0.1, 1.0), step = Math.abs(Math.sin(a * 11)) * (1 - k01(a, 0.9, 1.05)), tagIn = k01(t, TAG - 0.1, TAG + 0.4), wake = k01(t, TAG + 0.25, TAG + 0.5);
    const b = pip(lerp(1.25, 0.5, inn), PY + 0.04 * step, 0.34, { ry: lerp(-0.7, -0.42, tagIn), rz: 0.06 * Math.sin(a * 11) * (1 - k01(a, 0.9, 1.05)) });
    const g = out([lerp(-0.02, -0.2, tagIn), lerp(-0.4, -0.42, tagIn), 0.72 + 0.08 * k01(t, TAG, TAG + 0.3)], b), sb = san(SX + 0.02, SC[1] - 0.08, SC[2], { ry: 0.12 + 0.3 * wake, rx: -0.2 + 0.12 * wake, rz: 0.08 * (1 - wake) });
    return {
      c: near(kcam(mix([0.05, 1.16, 3.0], [0.1, 0.92, 2.5], tagIn), mix([0.02, 0.72, 0], [0.16, 0.57, 0.2], tagIn), 45)), shake: handheld(t, 0.01, 0.1), expo: 1.32, focus: mix([-0.1, 0.9, 0.4], [0.35, 0.75, 0.8], tagIn), range: 1.0, blur: 2.2, bloom: 0.85,
      body: (
        <Living t={t} m={{ day: 0, fire: 0, warm: 0.35 }}>
          <Sofa at={[0, 0, -0.12]} dip={0.11} />
          <Santa t={t} b={sb} soot={0.8} droop={0.9} brow={1 - wake} blinks={false} pose={{ tired: 1, mouth: lerp(0.14, 0.5, wake), blink: lerp(1, 0.08, wake), tuck: 0.6, lookX: 0.7 * wake, lookY: -0.3 * wake, handL: [-0.62, -0.28, 0.25, 1], handR: [0.55, -0.28, 0.35, 1], squash: 1 + 0.02 * Math.sin(t * 2.2) }} />
          <TreePip t={t} b={b} pose={{ mouth: lerp(0.25, 0.42, tagIn), lookX: -0.55, lookY: -0.05, handL: H(b, add3(g, [-0.17, 0.1, 0.02])), handR: H(b, add3(g, [0.17, 0.1, 0.02])), run: 0.6 * (1 - inn), stride: a * 11 }} sway={0.15 * Math.sin(a * 11) * (1 - inn)} />
          <Gift at={g} s={[0.34, 0.27, 0.28]} rot={[-0.08, b.ry! * 0.35, 0]} tag />
          <pointLight position={[0.1, 1.4, 1.6]} color="#ffe0b8" intensity={3.0} distance={3.6} />
        </Living>
      ),
    };
  }
  /* 10. nobody has ever given him one */
  if (t < END) {
    const p = glide(t, OPEN, END, 0.4), lid = clamp01((t - LID) / 0.6), lift = k01(t, LIFT, LIFT + 0.7), cry = k01(t, LIFT + 0.6, LIFT + 1.0), gl = lid * lerp(1, 0.55, lift);
    const sb = san(-0.2, SC[1], 0, { ry: 0.05, rx: -0.03 + 0.08 * (1 - lid), rz: -0.03 }), g: V3 = [-0.16, 0.3, 0.72];
    const s1: V3 = mix([-0.23, 0.4, 0.66], [-0.32, 0.55, 0.84], lift), s2: V3 = mix([-0.09, 0.4, 0.66], [0.01, 0.55, 0.84], lift);
    const b = pip(0.58, PY + 0.08 * Math.abs(ring(t - LIFT - 0.3, 3, 3)), 0.16, { ry: -0.5, rz: 0.1 * lift });
    return {
      c: near(kcam(mix([0.08, 1.12, 2.8], [-0.04, 1.04, 2.45], p), mix([0.04, 0.74, 0], [-0.05, 0.8, 0], p), 45)), shake: handheld(t, 0.008, 0.1), expo: 1.24, focus: [-0.1, 0.9, 0.55], range: 1.0, blur: 2.2, bloom: 0.75,
      body: (
        <Living t={t} m={{ day: 0, fire: 0.35 * lid, warm: 0.4 + 0.3 * lid }}>
          <Sofa at={[0, 0, -0.12]} dip={0.11} />
          <Santa t={t} b={sb} soot={0.7} droop={lerp(0.9, 0.55, lift)} brow={1.3 * lift} blinks={false} pose={{ tired: lerp(1, 0.4, lift), mouth: lerp(0.18, 0.62, Math.max(lift, 0.7 * lid)), fear: 0.55 * lift, blink: lerp(0.15, 0, lid) + 0.35 * bump(t, LIFT + 1.2, END + 1, 0.3, 0.1), tuck: 0.6, lookX: lerp(0.05, -0.05, lift), lookY: lerp(-0.75, -0.4, lift), handL: H(sb, lift > 0.02 ? add3(s1, [-0.13, 0.06, 0]) : [-0.4, 0.44, 0.76]), handR: H(sb, lift > 0.02 ? add3(s2, [0.13, 0.06, 0]) : [0.09, 0.44, 0.76]) }} />
          <SantaTears b={sb} k={cry} u={clamp01((t - LIFT - 1.0) / 0.8)} />
          <TreePip t={t} b={b} tears={0.5 * cry} pose={{ mouth: lerp(0.3, 0.7, lift), lookX: -0.65, lookY: lerp(-0.2, 0.15, lift), handL: [-0.16, -0.18, 0.55, 1], handR: [0.16, -0.18, 0.55, 1] }} sway={0.3 * ring(t - LIFT - 0.3, 3, 3)} />
          <Gift at={g} s={[0.42, 0.28, 0.3]} open={lid} glow={0.13 * gl} />
          {lift > 0.03 && <><Slipper at={s1} rot={[-0.12, 0.12, 0.08 * Math.sin(t * 3) * lift]} s={lerp(0.5, 0.92, clamp01(lift * 1.6))} look={0.5} /><Slipper at={s2} rot={[-0.12, -0.12, -0.08 * Math.sin(t * 3) * lift]} s={lerp(0.5, 0.92, clamp01(lift * 1.6))} look={-0.5} /></>}
          {lid > 0 && Array.from({ length: 26 }).map((_, i) => { const u = (hash(i) + (t - LID) * 0.45) % 1; return <mesh key={i} geometry={BALL} position={[-0.12 + 0.7 * (hash(i * 3) - 0.5) * (0.4 + u), 0.65 + 0.9 * u, 0.7 + 0.2 * (hash(i * 5) - 0.5)]} scale={0.012 * Math.sin(u * 3.1) * lid}><meshBasicMaterial color={[3, 2.2, 0.9] as never} toneMapped={false} /></mesh>; })}
          <pointLight position={[0.1, 1.4, 1.6]} color="#ffe0b8" intensity={2.6} distance={3.6} />
        </Living>
      ),
    };
  }
  /* 11. one sofa, one blanket */
  const a = t - END, p = glide(t, END, DUR, 0.45), nz = k01(a, 0.35, 1.0), slp = k01(a, 1.5, 2.1);
  const sb = san(-0.4, SC[1] - 0.05, -0.02, { ry: 0.12, rz: -0.13, rx: -0.12 }), pb = pip(0.33, SEAT + 0.36, 0.06, { ry: -0.18, rz: lerp(0.05, 0.27, nz), rx: -0.08 });
  return {
    c: near(kcam(mix([-0.04, 1.2, 4.0], [-0.1, 1.08, 3.45], p), mix([-0.07, 0.82, 0], [-0.1, 0.84, 0], p), 45)), shake: handheld(t, 0.008, 0.05), expo: 1.2, focus: [0, 0.9, 0.35], range: 1.0, blur: 2.4, bloom: 1.05,
    body: (
      <Living t={t} m={COSY}>
        <Sofa at={[0, 0, -0.12]} dip={0.11} />
        <Fruit t={t} b={sb} who="santa" color="#cf1f2c" blinks={false} pose={{ tuck: 1, mouth: 0.22, blink: 1, handL: [-0.5, -0.3, 0.3, 1], handR: [0.5, -0.3, 0.3, 1], squash: 1 + 0.018 * Math.sin(t * 2.1) }} hat={<SantaKit hat={false} shut={1} />} />
        <Fruit t={t} b={pb} blinks={false} pose={{ tuck: 1, mouth: 0.42, lookX: -0.45 * (1 - slp), lookY: 0.3 * (1 - slp), blink: slp > 0.6 ? 1 : 0, handL: [-0.4, -0.3, 0.3, 1], handR: [0.4, -0.3, 0.3, 1], squash: 1 + 0.02 * Math.sin(t * 2.1 + 1) }} hat={<><PipLids k={slp} /><group position={[0, 0.02, 0.0]} scale={0.94}><HatKit droop={0.7} /></group></>} />
        <Blanket t={t} bodies={[{ c: sb.c, r: 0.466 }, { c: pb.c, r: 0.375 }]} top={0.6} z1={0.52} />
        <Slipper at={[-0.58, 0, 0.72]} rot={[0, -0.22, 0]} s={1.35} look={0.6} /><Slipper at={[-0.2, 0, 0.74]} rot={[0, 0.2, 0]} s={1.35} look={-0.6} />
        <group position={[0.9, 0.86, -0.95]} scale={0.95}><Tree t={t} /></group>
        <Mist color="#ffffff" list={steam(t, [0.98, 0.86, 0.35], { n: 5, h: 0.4, s: 0.12, k: 0.4 })} />
        <pointLight position={[-1.0, 0.75, 1.5]} color="#ff9a48" intensity={4.6 + 0.35 * Math.sin(t * 11) + 0.25 * Math.sin(t * 19)} distance={4.5} /><pointLight position={[0.9, 1.5, 1.4]} color="#ffc98a" intensity={1.6} distance={3.5} /><Motes t={t} center={[0, 1.2, 0.4]} box={[2.4, 2.2, 1.6]} n={70} color="#ffc27a" o={0.6} size={0.009} />
      </Living>
    ),
  };
};
const sootM = std("#231b1e", 1), snowM = std("#e6eeff", 1);
const SantaTears: React.FC<{ b: Bod; k: number; u: number }> = ({ b, k, u }) => <group position={b.c} rotation={[b.rx ?? 0, b.ry ?? 0, b.rz ?? 0, "ZYX"]} scale={0.8333 * (b.k ?? 1)}><Tears k={k} u={u} /></group>;

export const SantaScene: React.FC<{ t: number }> = ({ t }) => {
  const s = shot(t);
  return (
    <>
      <CameraRig c={s.c} shake={s.shake} />
      <Exposure value={s.expo} />
      {s.body}
      <Look bloom={s.bloom ?? 0.7} threshold={0.95} ao={1.2} aoRadius={0.35} focus={s.focus} range={s.range ?? 2} blur={s.blur ?? 2} />
    </>
  );
};
