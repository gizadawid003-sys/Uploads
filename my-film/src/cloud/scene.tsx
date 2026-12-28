import { CameraRig, Cam, Exposure } from "../core/rig";
import { Actor, ActorDef, BODY_Y, S } from "./actor";
import type { PipPose } from "./Pip";
import { V3, bump, cam as kcam, clamp01, easeOut, hash, lerp, smooth, win } from "../kit";
import { Chunks, Glow } from "../kit/fx";
import { Look, LookProps } from "../kit/look";
import { add3, dart, glide, handheld, hit, ring, spring01, talk } from "../kit/motion";
import { lineAt } from "../kit/v2";
import { CloudLight, RainCloud } from "./Cloud";
import { BURST, CHIM, CU, DOOR, DRIP, DROP, DUR, EVER, FORM, GAME, GLARE, GOOD, HISS, HURT, IDEA, KET, LAST, LEAVE, MADE, NIGHT, NOSE, OVER, POOF, POPIN, POPU, REACH, RUN, SCOOP, SHOUT, SLAM, SQZ, UMB, VO, WAKE, WHIST, WINC, WOW } from "./timeline";
import { BigDrop, CloudRain, DOORX, Embers, FPX, FireGlow, FireWall, IceCream, KAT, Kettle, Mist, Puddle, Rainbow, Ripples, Room, Shades, Street, Umbrella, WALL, WALLZ, WINP, WetPatch, smokeAt, spout, steam } from "./world";

const L = (id: string) => lineAt(VO, id);
const near = (c: Cam): Cam => ({ ...c, near: 0.05, far: 300 });
/** a point in Pip's body space -> world */
const onPip = (at: V3, spin: number, p: V3): V3 => { const c = Math.cos(spin), s = Math.sin(spin); return [at[0] + S * (p[0] * c + p[2] * s), at[1] + BODY_Y + S * p[1], at[2] + S * (-p[0] * s + p[2] * c)]; };
const ball = (at: V3) => ({ c: [at[0], at[1] + BODY_Y, at[2]] as V3, r: [0.43, 0.4, 0.42] as V3 });
const pip = (t: number, at: V3, spin: number, pose: Partial<PipPose>, rest: Partial<ActorDef> = {}) => <Actor t={t} a={{ who: "pip", at, spin, blinks: false, pose, ...rest }} />;
const blinkOf = (t: number, ats: number[]) => Math.max(0, ...ats.map((a) => bump(t, a, a + 0.15, 0.05, 0.07)));

const LX = -0.62; // where the last flame burns
type Shot = { c: Cam; shake?: V3; body: React.ReactNode; expo?: number; look?: LookProps };

/* ---------- light on the cloud ---------- */
const DAYROOM: CloudLight = { key: [-0.4, 0.8, 0.8], keyC: "#fff0d8", keyK: 0.85, sky: "#b9cfe2", skyK: 0.55, belly: "#6b80a6", rim: [0.3, 0.8, -0.5], rimC: "#ffffff", rimK: 0.4 };
const FIRELIT = (k: number, pt: V3 = [0, 0.8, -1]): CloudLight => ({ key: [-0.3, 0.6, 0.9], keyC: "#7f9dff", keyK: 0.42, sky: "#46568f", skyK: 0.5, belly: "#46558c", rim: [0, -0.1, -1], rimC: "#ff7a22", rimK: 2.1 * k, pt, ptC: "#ff7a2a", ptK: 2.0 * k });
const DAWN: CloudLight = { key: [-0.5, 0.7, 0.7], keyC: "#ffd9c4", keyK: 0.8, sky: "#a9b6e6", skyK: 0.6, belly: "#7d8cc0", rim: [0.2, 0.6, -0.8], rimC: "#ffc7a8", rimK: 0.9 };

/* ---------- the walk that opens and closes the film. tau = 0 is frame 0 ---------- */
const V = 0.72, Z0 = 0.2;
const walk = (t: number, tau: number, happy: number): Shot => {
  const stop = happy ? 0 : smooth(win(tau, GLARE - 0.1, GLARE + 0.12)); // he plants both feet
  const z = Z0 + V * Math.min(tau, happy ? 99 : GLARE) + (happy ? 0 : 0.03 * stop);
  const at: V3 = [0, 0, z];
  const run = 0.72 * (1 - stop), stride = tau * 10.5 + 0.9;
  const up = happy ? 0 : smooth(win(tau, GLARE + 0.02, GLARE + 0.26));
  const pushIn = happy ? 0 : glide(tau, 0, UMB, 0.2);
  const end = happy ? 1 - smooth(win(tau, EVER - DUR, EVER - DUR + 1.6)) : 0;
  const a = tau - GLARE;
  // the cloud trots along above him like a dog on a lead: overshoots when he stops, then comes back
  const cz = z - 0.02 + (happy ? 0 : 0.34 * hit(a - 0.06, 0.65) * Math.sin(Math.min(Math.PI, Math.max(0, a) * 7)));
  const wag = 0.1 * Math.sin(tau * 9.5) * (happy ? 0.8 : 0.35 + 0.65 * up);
  const cl = (tt: number): V3 => { const q = tt - t + tau; return [0.035 * Math.sin(q * 4.1), 1.6 + 0.03 * Math.sin(q * 5.2), (happy ? Z0 + V * q : Z0 + V * Math.min(q, GLARE)) + 0.0]; };
  const joy = happy ? (tau > GOOD - DUR + 0.3 ? 1 : 0) : up > 0.5 && tau > GLARE + 0.42 ? 1 : 0;
  const rel = tau;
  return {
    c: near(kcam([lerp(0.1, 0.02, pushIn) - 0.12 * end, lerp(0.86, 0.8, pushIn) + 0.05 * end, z + 3.02 - 0.22 * pushIn + 0.75 * end], [0, 1.03 + 0.03 * end, z], 44)), shake: add3(handheld(t, 0.012), [0, 0.012 * Math.abs(Math.sin(stride)) * (1 - stop), 0]), expo: 0.86,
    look: { focus: [at[0], 0.95, z + 0.35], range: 1.6, blur: 3.2, bloom: 0.45, threshold: 1.1, ao: 1.7 },
    body: (
      <Street t={t} z={z}>
        <WetPatch at={[0, 0.001, z + 0.05]} r={0.72} tail={0.42} />
        <Puddle at={[0, 0.0, z + 0.12]} r={0.52} color="#a9c6d6" o={0.42} /><Ripples t={t} at={[0, 0.0, z + 0.12]} r={0.5} n={12} o={0.8} />
        {pip(t, at, happy ? 0.05 * Math.sin(stride) : 0.1 * Math.sin(stride) * (1 - stop) - 0.06 * up, {
          wet: 1, run, stride, phase: t * 40, flutter: 0.2,
          anger: happy ? 0 : 1, mouth: happy ? 0.62 + 0.3 * talk(t, L("good")) : 0.2, tilt: 0.05 * Math.sin(stride) * (happy ? 1 : 0.7) * (1 - stop) + (happy ? 0 : 0.025 * Math.sin(t * 38) * up),
          pitch: happy ? -0.03 : lerp(0.06, -0.14, up), lookX: happy ? 0.25 * Math.sin(rel * 1.7) : 0.12 * (1 - up), lookY: happy ? (tau > GOOD - DUR - 0.35 && tau < GOOD - DUR + 0.75 ? 0.95 : 0.15) : lerp(0.05, 1.05, up),
          squash: 1 - 0.06 * ring(a, 5, 6) * (happy ? 0 : 1), blink: happy ? blinkOf(tau, [-3.2, -2.35, -0.95]) : blinkOf(tau, [0.55]),
          handL: [-0.6, -0.16 + 0.05 * Math.sin(stride), 0.24 + 0.1 * Math.sin(stride), 1], handR: happy ? [0.62, -0.02 + 0.16 * Math.sin(stride * 0.5 + 1), 0.2 + 0.16 * Math.sin(stride), 1] : [0.6, -0.24, 0.24 - 0.2 * Math.sin(stride) * (1 - stop), 1],
        }, { held: <group rotation={[0.28, 0, 0.06]} position={[0, 0.02, 0.02]}><group rotation={[Math.PI, 0, 0]} position={[0, 0.1, 0]}><Umbrella open={0} h={0.86} /></group></group> })}
        <CloudRain t={t} from={cl} w={0.37} n={290} size={1.35} hit={[ball(at)]} amt={happy ? 0.7 : lerp(0.88, 1, up)} color="#b7e2ff" bright={1.2} />
        <RainCloud t={t} at={[cl(t)[0], cl(t)[1], cz]} p={{ s: 0.98, tilt: wag, spin: 0.12 * Math.sin(tau * 2.3), look: [0.2 * Math.sin(tau * 2), lerp(-0.4, -1, Math.max(up, happy))], joy, worry: 0.15, heavy: 0.85, drag: [0.03 * Math.sin(tau * 9.5 - 0.8), 0, 0.05 * (1 - stop) - 0.12 * hit(a - 0.1, 0.5)], squash: 1 + 0.035 * Math.sin(tau * 10.4) + 0.06 * ring(a - 0.15, 4, 4), blink: blinkOf(tau, [0.95, -2.7, -1.6]) }} />
        {happy > 0 && <Rainbow at={[0.0, 0.72, z - 0.62]} r={1.18} k={0.62 * smooth(win(t, GOOD - 0.1, GOOD + 0.6)) * smooth(win(tau, -0.02, -0.3))} />}
        <Dry t={t} />
      </Street>
    ),
  };
};
/** everyone else is having a lovely day */
const Dry: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Actor t={t} a={{ who: "lemon", at: [-1.28, 0, -1.75], spin: 0.42, scale: 0.92, face: <Shades />, held: <IceCream />, pose: { mouth: 0.6, handL: [-0.35, 0.02 + 0.05 * Math.sin(t * 3), 0.52, 1], tilt: 0.05 * Math.sin(t * 2) } }} />
    <Actor t={t} a={{ who: "lime", at: [1.36, 0, -2.5], spin: -0.4, scale: 1.0, face: <Shades />, pose: { mouth: 0.8, wave: 0.9, wavePhase: t * 8 } }} />
    <Actor t={t} a={{ who: "berry", at: [0.72, 0, -5.4 - 0.4 * t], spin: Math.PI, scale: 0.95, pose: { run: 0.6, stride: t * 8 } }} />
    <Actor t={t} a={{ who: "plum", at: [-1.0, 0, -6.4], spin: 0.8, scale: 1, face: <Shades />, pose: { mouth: 0.5, tilt: 0.06 * Math.sin(t * 2.4) } }} />
  </>
);

const shot = (t: number): Shot => {
  if (t < UMB) return walk(t, t, 0);
  if (t < RUN) {
    // the umbrella. It comes under too, and rains on him from there
    const a = t - POPU, open = spring01(a, 2.8, 0.42), q = smooth(win(t, SQZ - 0.12, SQZ + 0.34)), b = t - SQZ - 0.3, up = smooth(win(t, SQZ + 0.05, SQZ + 0.24)), dead = smooth(win(b, 0.1, 0.22));
    const at: V3 = [0.02, 0, 0], lift = smooth(win(t, UMB, POPU + 0.04)), k = glide(t, UMB, RUN, 0.3);
    const hb: V3 = [-0.62, lerp(-0.2, 0.12, lift), lerp(0.24, 0.3, lift)], h = onPip(at, 0, hb), lean = -0.2 * lift + 0.07 * up + 0.05 * ring(a, 4, 5) - 0.03 * ring(b, 4, 4);
    const ct = (tt: number): V3 => { const qq = smooth(win(tt, SQZ - 0.14, SQZ + 0.36)), arc = Math.sin(Math.PI * qq); return [lerp(0.1, 0.05, qq) + 0.8 * arc, lerp(2.42, 1.44, qq) - 0.12 * arc, lerp(-0.1, 0.08, qq) + 0.3 * arc]; };
    const cp = ct(t), under = q > 0.72;
    return {
      c: near(kcam([lerp(0.1, 0.04, k), 1.02, lerp(4.05, 3.35, k)], [lerp(0.04, 0.0, k), lerp(1.32, 1.17, k), 0], 44)), shake: add3(handheld(t, 0.012), [0, 0.02 * ring(a, 7, 7) + 0.02 * ring(b, 6, 6), 0]), expo: 0.86,
      look: { focus: [0, 1.0, 0.35], range: 1.8, blur: 3.0, bloom: 0.45, threshold: 1.1, ao: 1.7 },
      body: (
        <Street t={t} z={0}>
          <WetPatch at={[0, 0.001, 0.05]} r={0.85} /><Puddle at={[0, 0, 0.12]} r={0.6} color="#a9c6d6" o={0.42} /><Ripples t={t} at={[0, 0, 0.12]} r={0.62} n={12} o={0.8} />
          {pip(t, at, 0.04, {
            wet: 1, anger: dead, mouth: lerp(0.15, 0.78, smooth(win(a, 0.02, 0.14))) * (1 - up), blink: Math.max(a > 0.08 ? 0.3 * (1 - up) : 0, 0.24 * dead, blinkOf(t, [SQZ + 0.62])), fear: 0.5 * up * (1 - dead),
            lookX: lerp(lerp(-0.4, 0.95, smooth(win(t, SQZ - 0.06, SQZ + 0.12))), 0, up), lookY: lerp(lerp(0.75, 0.15, smooth(win(a, 0.15, 0.3))), lerp(1.05, 0, dead), up), squash: 1 + 0.05 * ring(a, 5, 6) - 0.09 * ring(b, 5, 6), tilt: 0.02 * Math.sin(t * 34) * dead,
            handL: [hb[0], hb[1], hb[2], 1], handR: [0.6, lerp(-0.24, -0.3, up), 0.26, 1],
          })}
          <group position={h} rotation={[-0.04, 0, lean]}><Umbrella open={open} r={0.9} h={1.24 + 0.1 * spring01(b + 0.1, 2.4, 0.5)} /></group>
          <CloudRain t={t} from={ct} w={0.36} n={260} size={1.3} until={SQZ - 0.1} hit={open > 0.5 ? [{ c: [h[0] + 0.24, h[1] + 0.62, h[2]], r: [0.86, 0.36, 0.86] }] : [ball(at)]} color="#b7e2ff" bright={1.2} />
          <CloudRain t={t} from={ct} w={0.31} n={260} size={1.3} since={SQZ + 0.3} hit={[ball(at)]} color="#b7e2ff" bright={1.2} />
          <RainCloud t={t} at={cp} p={{ s: lerp(0.95, 0.76, q), tilt: lerp(0.05 * Math.sin(t * 7), 0.07 * Math.sin(t * 13) * smooth(win(b, 0.1, 0.3)), q) - 0.3 * Math.sin(Math.PI * q), spin: -0.5 * Math.sin(Math.PI * q), look: under ? [0, -0.9] : [dart(t, 3, 0.35)[0] * 0.5 - 0.2, -0.9], joy: b > 0.2 ? 1 : 0, worry: under ? 0.1 : 0.7, heavy: 0.85, squash: 1 - 0.24 * bump(t, SQZ + 0.02, SQZ + 0.42, 0.15, 0.2) + 0.08 * ring(b, 4, 4), drag: [-0.16 * Math.cos(Math.PI * q) * Math.sin(Math.PI * q), 0.14 * Math.sin(Math.PI * q), 0], blink: blinkOf(t, [POPU + 0.2, POPU + 0.42]) }} />
          <Dry t={t} />
        </Street>
      ),
    };
  }
  if (t < DOOR) {
    // it thinks this is the best game anyone has ever invented
    const a = t - RUN, zz = (tt: number) => -18.5 + (tt - RUN) * 7.2, z = zz(t), st = t * 19, at: V3 = [0.05, 0, z];
    const gg = (tt: number) => smooth(win(tt, GAME - 0.35, GAME + 0.35));
    const cx = (tt: number): V3 => { const g = gg(tt); return [lerp(0.3, -0.16, g) + 0.07 * Math.sin(tt * 7), lerp(1.62, 1.6, g) + 0.36 * Math.sin(Math.PI * g) + 0.05 * Math.sin(tt * 10), zz(tt) + lerp(-0.8, 0.14, g)]; };
    const g = gg(t), c = cx(t), roll = smooth(win(t, GAME + 0.36, GAME + 0.86)), far = smooth(win(g, 0.55, 0.9));
    return {
      c: near(kcam([lerp(1.25, -0.15, glide(t, RUN, DOOR, 0.3)), lerp(0.62, 0.78, a / 1.8), z + 2.2], [lerp(0.1, -0.02, a / 1.8), 0.98, z], 64)), shake: add3(handheld(t, 0.03, 0.6), [0, 0.035 * Math.abs(Math.sin(st)), 0]), expo: 0.86,
      look: { focus: [0, 1.0, z + 0.25], range: 1.6, blur: 3.6, bloom: 0.45, threshold: 1.1, ao: 1.6 },
      body: (
        <Street t={t} z={z} cast={false}>
          <WetPatch at={[0, 0.001, z]} r={0.6} tail={0.6} />
          {pip(t, at, 0.12 + 0.05 * Math.sin(st), { wet: 1, run: 1, stride: st, anger: 0, fear: 0.85, mouth: lerp(0.55, 0.95, far), blink: blinkOf(t, [GAME + 0.5]), lookX: lerp(0.9, -0.5, g), lookY: lerp(0.3, 0.95, g), pitch: 0.12, flutter: 1, phase: t * 46, tilt: 0.06 * Math.sin(st) })}
          <CloudRain t={t} from={cx} w={0.33} n={300} size={1.3} fall={0.3} hit={[ball(at)]} color="#b7e2ff" bright={1.2} />
          <RainCloud t={t} at={c} p={{ s: 0.84, spin: lerp(-0.1, 0.32, g), tilt: lerp(0.1, 0, g) + 6.2832 * roll + 0.1 * Math.sin(t * 15) * smooth(win(t, GAME + 0.86, GAME + 1.0)), look: [lerp(-0.5, 0.3, g), -0.75], joy: g > 0.5 ? 1 : 0, heavy: 0.8, drag: [0, -0.02, -0.24], squash: 0.95 + 0.05 * Math.sin(t * 15) }} />
          {Array.from({ length: 8 }).map((_, i) => { const s0 = RUN + i * 0.1653 * 1.5; return <Chunks key={i} a={t - s0} at={[0.12 * (i % 2 ? 1 : -1), 0.03, zz(s0) + 0.1]} n={16} v={0.9} up={1.7} g={9} size={0.02} color="#d6f0ff" seed={i * 31} dir={[0, 0, 0.8]} floor={0} />; })}
        </Street>
      ),
    };
  }
  if (t < SHOUT) {
    // door. chimney
    const s = t - SLAM, whip = smooth(win(t, CHIM - 0.04, CHIM + 0.2)), back = smooth(win(t, POOF + 0.3, OVER + 0.12)), k = whip * (1 - back);
    const turn = spring01(t - SLAM - 0.16, 2.2, 0.7);
    const come = smooth(win(t, DOOR - 0.05, SLAM - 0.02)), at: V3 = [lerp(DOORX + 0.62, DOORX + 0.3, come), 0, lerp(-0.42, -0.98, come)];
    const door = 1.5 * (1 - smooth(win(t, DOOR + 0.02, SLAM)) ** 2.2);
    const p = t - POOF;
    const cl = (tt: number): V3 => { const f = smooth(win(tt, POOF + 0.42, OVER + 0.05)), o = spring01(tt - POOF, 2.4, 0.55); return [lerp(FPX, at[0] + 0.02, f), lerp(lerp(0.35, 0.98, o), 1.72, f) + 0.28 * Math.sin(Math.PI * f), lerp(lerp(-1.3, -0.72, o), -0.86, f)]; };
    const c = cl(t), f = smooth(win(t, POOF + 0.42, OVER + 0.05));
    const shakeK = bump(t, POOF + 0.16, POOF + 0.44, 0.05, 0.08);
    const wet = t > OVER + 0.05;
    const w = t - OVER;
    return {
      c: near(kcam([lerp(DOORX + 0.62, FPX - 0.52, k), lerp(1.02, 1.0, k), lerp(1.72, 1.42, k) + 0.2 * back], [lerp(DOORX + 0.3, FPX - 0.02, k), lerp(1.02, 0.86, k) + 0.12 * back, -1], 48)), shake: add3(handheld(t, 0.012), [0, 0.035 * ring(s, 8, 7) + 0.02 * ring(p, 7, 7), 0]), expo: 0.88,
      look: { focus: [lerp(at[0], FPX, k), 1, -0.85], range: 1.6, blur: 2.4, bloom: 0.4, threshold: 1.1, ao: 2 },
      body: (
        <Room t={t} doorOpen={door}>
          {pip(t, at, lerp(0.5, 0.22, turn), { wet: 1, run: 0.6 * (1 - come), stride: t * 20, mouth: s > 0.3 ? 0.55 : 0.75, anger: wet ? smooth(win(w, 0.12, 0.3)) : 0, fear: 0.9 * (1 - smooth(win(s, 0.2, 0.34))), blink: t < CHIM + 0.1 && s > 0.32 ? 0.55 * smooth(win(s, 0.32, 0.42)) : wet ? 0.1 : 0, lookX: wet ? 0 : s < 0.06 ? -0.95 : t < CHIM - 0.16 ? 0 : 0.9, lookY: wet ? 1 : 0.1, spread: 0, squash: 1 + 0.06 * ring(s, 6, 6) + (s > 0.3 && t < CHIM + 0.2 ? 0.05 * Math.sin((s - 0.3) * 9) : 0), pitch: s > 0.3 && !wet ? -0.06 : 0, tilt: wet ? 0.03 * Math.sin(t * 40) * smooth(win(w, 0.15, 0.3)) : 0, handL: [-0.64, lerp(0.12, -0.18, turn), lerp(-0.02, -0.12, turn), 1], handR: [0.63, lerp(0.1, -0.18, turn), lerp(0.2, -0.12, turn), 1] })}
          <Puddle at={[at[0], 0.012, at[2] + 0.1]} r={0.2 + 0.34 * smooth(win(t, SLAM, SHOUT))} color="#a9c6d6" o={0.5} />
          {p > -0.05 && <RainCloud t={t} at={c} light={DAYROOM} p={{ s: lerp(0.5, 0.84, spring01(p - 0.03, 2.2, 0.5)), soot: 0.85 * (1 - smooth(win(t, POOF + 0.2, POOF + 0.5))), spin: lerp(-0.35, -0.0, f), tilt: 0.34 * Math.sin(t * 46) * shakeK + 0.09 * Math.sin(t * 9), look: [lerp(-0.7, 0, f), lerp(0, -1, f)], joy: p > 0.08 && p < 0.44 ? 0 : t > OVER ? 1 : 0, blink: blinkOf(t, [POOF + 0.1, POOF + 0.27]), heavy: 0.75, puff: 0.5 * shakeK, drag: [0.25 * Math.sin(Math.PI * f), -0.1 * Math.sin(Math.PI * f), 0], squash: 1 + 0.1 * ring(p, 3.4, 4) }} />}
          <Mist color="#4a4244" list={Array.from({ length: 16 }).map((_, i) => { const e = p * 1.0 + 0.02, u = clamp01(e / (0.5 + 0.4 * hash(i))), an = hash(i * 3) * 3.14; return { p: [FPX + 0.55 * Math.cos(an) * easeOut(u), 0.35 + 0.5 * Math.sin(an) * easeOut(u), -1.15 + 0.35 * u] as V3, s: 0.25 + 0.75 * u, o: p < 0 ? 0 : 0.8 * (1 - u), r: i + u }; })} />
          <Chunks a={p} at={[FPX, 0.4, -1.1]} n={40} v={1.3} up={1.8} g={5} size={0.018} color="#2a2426" seed={3} floor={0.02} dir={[-0.3, 0, 0.6]} />
          <Chunks a={t - POOF - 0.2} at={[c[0], c[1], c[2]]} n={30} v={1.6} up={1.0} g={5} size={0.013} color="#2a2426" seed={13} floor={0.02} />
          <CloudRain t={t} from={cl} w={0.32} n={230} size={1.3} since={OVER - 0.12} hit={[ball(at)]} color="#c4e8ff" bright={1.1} />
        </Room>
      ),
    };
  }
  if (t < HURT) {
    // LEAVE ME ALONE
    const l = L("shout"), a = t - l.start, sh = smooth(win(a, -0.1, 0.06)) * (1 - smooth(win(t, l.end - 0.02, l.end + 0.1)));
    const at: V3 = [DOORX + 0.5, 0, -0.9], k = glide(t, SHOUT, HURT, 0.5), rec = spring01(a + 0.02, 1.8, 0.6);
    const lean = sh * (1 + 0.1 * Math.sin(t * 30));
    return {
      c: near(kcam([lerp(-0.5, -0.46, k), lerp(0.86, 0.84, k), lerp(1.32, 1.08, k)], [lerp(-0.42, -0.41, k), lerp(0.95, 0.92, k), -0.9], 50)), shake: add3(handheld(t, 0.012), [0.014 * sh * Math.sin(t * 61), 0.014 * sh * Math.sin(t * 53), 0]), expo: 0.86,
      look: { focus: [at[0], 0.9, -0.5], range: 0.9, blur: 3.0, bloom: 0.4, threshold: 1.1, ao: 2 },
      body: (
        <Room t={t}>
          {pip(t, at, 0.12, { wet: 1, anger: 1, shout: clamp01(sh * (0.5 + 0.6 * talk(t, l))), lookX: 0.55, lookY: 0.55, pitch: -0.1 + 0.02 * lean, tilt: 0.03 * Math.sin(t * 33) * sh, phase: t * 60, squash: 1 - 0.05 * bump(t, SHOUT, l.start, 0.1, 0.06) + 0.07 * sh, handL: [-0.62, lerp(-0.2, -0.32, sh), lerp(0.2, -0.18, sh), 1], handR: [0.62, lerp(-0.2, -0.32, sh), lerp(0.2, -0.18, sh), 1] })}
          <CloudRain t={t} from={() => [-0.5, 1.58, -0.8]} w={0.3} n={200} size={1.3} until={l.start + 0.1} hit={[ball(at)]} color="#c4e8ff" bright={1.1} />
          <RainCloud t={t} light={DAYROOM} at={[lerp(-0.5, -0.2, rec), lerp(1.58, 1.52, rec) + 0.02 * Math.sin(t * 40) * sh, lerp(-0.8, -0.72, rec)]} p={{ s: lerp(0.84, 0.62, rec), spin: lerp(-0.2, -0.85, rec), tilt: -0.24 * rec, look: [-0.7, -0.8], worry: rec, heavy: 0.75, drag: [-0.22 * sh, 0.03 * Math.sin(t * 50) * sh, 0], squash: 1 - 0.1 * sh }} />
          <Chunks a={a} at={[at[0] + 0.12, 0.85, -0.42]} n={24} v={1.1} up={1.0} g={5} size={0.013} color="#cfeeff" seed={7} dir={[0.7, 0, 1.2]} floor={0.02} />
        </Room>
      ),
    };
  }
  if (t < NIGHT) {
    const big = t < LEAVE;
    if (big) {
      // it finally understands
      const a = t - HURT, k = glide(t, HURT, LEAVE, 0.2), sh = smooth(win(a, 0.12, 0.8));
      const at: V3 = [0.0, lerp(1.32, 1.24, sh), -0.3];
      return {
        c: near(kcam([0.02, 1.24, lerp(1.34, 1.12, k)], [0.0, 1.17, -0.3], 42)), shake: handheld(t, 0.006), expo: 0.8,
        look: { focus: [0, 1.25, -0.1], range: 0.8, blur: 4.0, bloom: 0.4, threshold: 1.1, ao: 0.8 },
        body: (
          <Room t={t} sky={["#8fb4ee", "#ffe0bd"]} win={1.0}>
            <CloudRain t={t} from={() => at} w={0.2} n={60} amt={1} until={HURT + 0.12} color="#c4e8ff" bright={1.1} />
            <RainCloud t={t} light={{ ...DAYROOM, skyK: 0.5, belly: "#5d6f98" }} at={at} p={{ s: lerp(0.66, 0.5, sh), look: [lerp(-0.4, 0.05, smooth(win(a, 0.3, 0.55))), lerp(0.2, -1, smooth(win(a, 0.3, 0.6)))], worry: smooth(win(a, 0.05, 0.4)), blink: Math.max(blinkOf(t, [HURT + 0.2]), 0.22 * sh), heavy: 0.55, squash: lerp(1, 0.9, sh) + 0.008 * Math.sin(t * 5), tear: smooth(win(a, 0.45, 0.85)), drag: [0, -0.05 * sh, 0], brows: 1 }} />
          </Room>
        ),
      };
    }
    // he does not turn round. It goes
    const a = t - LEAVE, go = smooth(win(t, LEAVE + 0.02, LEAVE + 1.0)), out = smooth(win(t, LEAVE + 0.78, NIGHT + 0.25)), k = glide(t, LEAVE, NIGHT, 0.2);
    const at: V3 = [-0.17, 0, -0.1];
    const c: V3 = [lerp(0.34, 0.16, go), lerp(1.42, 1.8, go) - 0.08 * out, lerp(-0.45, WALLZ - 0.02, go) - 0.6 * out];
    const reg = smooth(win(a, 0.72, 0.98));
    return {
      c: near(kcam([lerp(0.1, 0.06, k), 1.06, lerp(3.0, 2.8, k)], [0.02, 1.03, 0], 46)), shake: handheld(t, 0.008), expo: 0.78,
      look: { focus: [0, 1.3, lerp(-0.2, -0.9, go)], range: 1.7, blur: 1.8, bloom: 0.4, threshold: 1.1, ao: 1.8 },
      body: (
        <Room t={t} sky={["#7f9be0", "#ffc79c"]} win={1.5}>
          {pip(t, at, lerp(-0.42, -0.3, reg), { wet: 0.8, anger: 1 - reg, mouth: 0.08, fear: 0.72 * reg, blink: Math.max(0.12, blinkOf(t, [LEAVE + 0.5])), lookX: lerp(-0.8, 0.95, reg), lookY: lerp(-0.1, 0.35, reg), squash: 1 + 0.012 * Math.sin(t * 4), handL: [0.16, -0.44, 0.5, 1], handR: [-0.16, -0.38, 0.54, 1] })}
          <Puddle at={[at[0], 0.02, 0]} r={0.5} color="#a9c6d6" o={0.5} />
          <RainCloud t={t} light={{ ...DAYROOM, rimC: "#ffb488", rimK: 0.9 }} at={c} p={{ s: lerp(0.5, 0.4, go), spin: lerp(0.0, Math.PI * 0.86, smooth(win(a, 0.02, 0.34))) - Math.PI * 0.78 * bump(t, LEAVE + 0.62, LEAVE + 1.08, 0.14, 0.16), look: [-0.4, -0.5], worry: 1, blink: 0.15, heavy: 0.4, drag: [0, 0.04, -0.1], squash: 0.94, tear: 0.6 }} />
          <BigDrop a={t - LEAVE - 0.86} from={[c[0], WINP[1] - 0.2, WALLZ + 0.02]} to={[c[0], WINP[1] - 0.44, WALLZ + 0.06]} fall={0.18} s={0.024} />
        </Room>
      ),
    };
  }
  if (t < WINC) {
    // that night
    const a = t - NIGHT, k = glide(t, NIGHT, WINC, 0.3), cough = [0.35, 0.62, 1.2, 1.45].reduce((s, c) => s + hit(a - c, 0.2), 0);
    const at: V3 = [0.02, 0, 0.35];
    const beam = a - 1.0;
    return {
      c: near(kcam([lerp(0.25, 0.02, k), lerp(1.3, 0.98, k), lerp(3.7, 2.45, k)], [0, lerp(1.08, 0.88, k), 0], 46)), shake: add3(handheld(t, 0.018, 0.3), [0, 0.03 * ring(beam, 7, 6), 0]), expo: 0.82,
      look: { focus: [0, 0.9, 0.6], range: 1.5, blur: 3.2, bloom: 0.55, threshold: 1.05, ao: 1.2 },
      body: (
        <Room t={t} day={0} fire={1} soot={0.35} sky={["#0c1440", "#2a3a86"]} stars={1} win={0.22} kettle>
          <FireWall t={t} list={[...WALL, { x: -1.15, z: 1.35, w: 0.42, h: 1.15, s: 51 }, { x: 1.2, z: 1.2, w: 0.46, h: 1.3, s: 61 }]} mirror n={4} k={(b, i) => (i === 3 ? 0.55 : i > 6 ? 0.8 : 1) * (0.94 + 0.06 * Math.sin(t * 4 + i))} />
          <Mist color="#1c141c" list={smokeAt(t, 1)} />
          <FireGlow t={t} at={[0, 1.2, -0.6]} k={1} s={1.4} /><FireGlow t={t} at={[1.1, 0.7, 1.3]} k={0.35} s={0.5} />
          <Embers t={t} at={[0, 0, 0]} w={3.2} h={3} d={2.6} n={130} />
          <Chunks a={beam} at={[0.95, 0.9, -0.5]} n={46} v={1.8} up={3.0} g={5} size={0.016} color="#ff8a30" glow={4} seed={5} floor={0.02} />
          {pip(t, at, 0.08 * Math.sin(t * 2.2), { fear: 0.95, mouth: 0.3 + 0.5 * clamp01(cough), blink: Math.max(0.18, 0.9 * clamp01(cough)), lookX: lerp(-0.9, 0.9, smooth(win(a, 0.8, 1.0))), lookY: 0.2, squash: 1 - 0.1 * clamp01(cough), pitch: 0.16 * clamp01(cough), tuck: 0.25, handL: [-0.3, -0.3, 0.5, 1], handR: [0.06, lerp(-0.34, -0.2, clamp01(cough)), 0.62, 1], tilt: 0.03 * Math.sin(t * 17) })}
        </Room>
      ),
    };
  }
  if (t < WOW) {
    // a tiny shape at the window
    const a = t - WINC, inn = spring01(t - POPIN, 2.0, 0.55), sq = smooth(win(a, 0.42, 0.82)), k = glide(t, WINC, WOW, 0.3);
    const c: V3 = [lerp(lerp(0.4, -0.27, smooth(win(a, -0.04, 0.2))), 0.02, smooth(win(t, POPIN - 0.12, POPIN + 0.12))), WINP[1] - lerp(0.2, 0.05, inn) + 0.02 * Math.sin(t * 7), lerp(lerp(WALLZ - 0.42, WALLZ - 0.12, sq), WALLZ + 0.52, inn)];
    return {
      c: near(kcam([lerp(-0.12, 0.0, k), lerp(1.5, 1.6, k), lerp(0.62, 0.42, k)], [0, WINP[1] - 0.12, WALLZ], 44)), shake: handheld(t, 0.012, 0.2), expo: 0.86,
      look: { focus: [0, WINP[1], WALLZ + 0.1 + 0.4 * inn], range: 0.9, blur: 3.0, bloom: 0.7, threshold: 1.0, ao: 0.9 },
      body: (
        <Room t={t} day={0} fire={1} soot={0.35} sky={["#101a55", "#3b4fae"]} stars={1} win={lerp(0.3, 1.2, spring01(t - POPIN + 0.16, 2.4, 0.5))}>
          <FireWall t={t} list={[{ x: -0.42, z: -1.05, w: 0.3, h: 1.45, s: 3 }, { x: 0.44, z: -1.05, w: 0.3, h: 1.6, s: 17 }, { x: 0.02, z: -1.0, w: 0.36, h: 0.85, s: 23 }]} k={() => 1} n={4} />
          <FireGlow t={t} at={[0, 1.05, -0.45]} k={0.75} s={0.7} />
          <Embers t={t} at={[0, 0.7, -1.35]} w={1.8} h={1.9} d={0.3} n={60} />
          <RainCloud t={t} light={FIRELIT(0.55, [0, 1.0, -0.6])} at={c} p={{ s: 0.52, squash: lerp(1, 1.5, bump(t, WINC + 0.5, POPIN + 0.02, 0.2, 0.08)) + 0.14 * ring(t - POPIN, 3, 4), look: [a < 0.4 ? -0.8 : dart(t, 5, 0.3)[0] * 0.6, a < 0.4 ? 0 : -0.7], worry: lerp(1, -0.2, smooth(win(t, POPIN + 0.1, POPIN + 0.24))), blink: blinkOf(t, [WINC + 0.34]), heavy: 0.8, drag: [0, 0, 0.2 * bump(t, POPIN, POPIN + 0.3, 0.05, 0.2)], puff: 0.4 * inn }} />
        </Room>
      ),
    };
  }
  if (t < CU) {
    // everything it has
    const a = t - WOW, b = t - BURST, k = glide(t, WOW, CU, 0.25), g = smooth(win(b, 0, 0.16)), gone = smooth(win(b, 0.05, 1.9));
    const s = lerp(lerp(0.62, 1.12, spring01(a - 0.02, 1.6, 0.7) * smooth(win(a, 0, 0.45))), 0.66, gone);
    const c: V3 = [0.04 + 0.012 * Math.sin(t * 47) * g, 1.5 + 0.12 * smooth(win(a, 0, 0.45)) - 0.12 * smooth(win(b, 0, 0.1)) + 0.05 * Math.sin(b * 3) * g, -0.1];
    const at: V3 = [-0.5, 0, 0.5];
    const fk = 1 - 0.45 * smooth(win(b, 0.3, 1.8));
    return {
      c: near(kcam([lerp(0.75, -0.02, k), lerp(0.5, 0.82, k), lerp(4.1, 2.95, k)], [lerp(-0.06, 0.02, k), lerp(1.26, 1.3, k), -0.2], 48)), shake: add3(handheld(t, 0.014, 0.3), [0, 0.05 * ring(b, 7, 5), 0]), expo: 0.86,
      look: { focus: [0.0, 1.4, 0.1], range: 1.9, blur: 2.6, bloom: 0.62, threshold: 1.05, ao: 1.0 },
      body: (
        <Room t={t} day={0} fire={1} soot={0.45} sky={["#0c1440", "#2a3a86"]} stars={1} win={1.2}>
          <FireWall t={t} list={[...WALL, { x: -1.3, z: 0.3, w: 0.44, h: 1.5, s: 51 }, { x: 1.3, z: 0.25, w: 0.46, h: 1.6, s: 61 }]} mirror n={4} k={(q, i) => clamp01(fk * (1 - 0.25 * Math.max(0, 1 - Math.abs(q.x) / 1.3) * g) + 0.05 * Math.sin(t * 6 + i))} />
          <FireGlow t={t} at={[0.05, 1.35, -0.95]} k={fk * 1.15} s={1.7} /><FireGlow t={t} at={[1.2, 0.7, 0.6]} k={0.35 * fk} s={0.5} />
          <Embers t={t} at={[0, 0, -0.1]} w={3.4} h={3.2} d={2.8} n={150} k={0.5 + 0.5 * fk} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}><planeGeometry args={[8, 7]} /><meshPhysicalMaterial color="#1b2036" transparent opacity={lerp(0.2, 0.42, gone)} roughness={0.08} clearcoat={1} /></mesh>
          <Ripples t={t} at={[0, 0.0, 0.2]} r={1.5} n={34} rate={3} o={0.55 * g} />
          <CloudRain t={t} from={() => [c[0], c[1] - 0.1, c[2]]} w={0.42} n={620} fall={0.36} fan={1.15} since={BURST} size={1.2} color="#7fc2ff" bright={1.35} o={0.88} hit={[ball(at)]} />
          <CloudRain t={t + 7.3} from={() => [c[0], c[1] - 0.1, c[2]]} w={0.34} n={260} fall={0.3} fan={0.25} since={BURST + 7.3} size={1.3} color="#a6d8ff" bright={1.5} o={0.9} />
          <Mist color="#d9e4ff" list={b < 0 ? [] : [-1.25, -0.6, 0.65, 1.25].flatMap((x, i) => steam(t, [x, 0.25, -0.75], { n: 9, h: 2.2, w: 0.5, k: 0.6 * smooth(win(b, 0.12, 0.7)), s: 0.85, rate: 0.75, seed: i * 40 }))} />
          <Glow at={[c[0], c[1], c[2] - 0.5]} s={2.4} color="#6fb0ff" k={0.34 * g} />
          <RainCloud t={t} light={{ ...FIRELIT(1.1 * lerp(1, 0.6, gone), [0, 1.2, -1.1]), keyC: "#a9c2ff", keyK: 0.62 }} at={c} p={{ s, puff: 0.9 * smooth(win(a, 0.02, 0.45)) * (1 - g), look: [-0.45, -0.75], worry: -0.2, strain: g, blink: 0, heavy: lerp(1, 0.35, gone), squash: 1 + 0.1 * smooth(win(a, 0.1, 0.45)) * (1 - g) - 0.14 * hit(b, 0.35) + 0.02 * Math.sin(t * 40) * g, tilt: 0.03 * Math.sin(t * 31) * g }} />
          {pip(t, at, Math.PI + 0.5, { fear: 0.9, mouth: 0.6, tuck: 0.55, lookY: 0.8, lookX: 0.3, pitch: 0.1, wet: 0.6 * smooth(win(b, 0.3, 0.9)), squash: 1 + 0.03 * Math.sin(t * 14), handL: [-0.72, -0.1, 0.2, 1], handR: [0.66, 0.42 + 0.08 * g, 0.12, 1] })}
        </Room>
      ),
    };
  }
  if (t < REACH) {
    // smaller, paler, still going
    const a = t - CU, k = glide(t, CU, REACH, 0.2), dn = smooth(win(a, 0, 1.05)), peek = bump(t, CU + 0.36, CU + 0.78, 0.09, 0.1);
    const s = lerp(0.56, 0.34, dn), c: V3 = [0.01 * Math.sin(t * 51), 1.36 - 0.03 * dn, 0];
    return {
      c: near(kcam([0.05, 1.26, lerp(1.5, 1.22, k)], [0, 1.24, 0], 42)), shake: handheld(t, 0.01, 0.3), expo: 0.86,
      look: { focus: [0, 1.35, 0.12], range: 0.8, blur: 4.2, bloom: 0.8, threshold: 1.0, ao: 0.6 },
      body: (
        <Room t={t} day={0} fire={0.7} soot={0.6} sky={["#0c1440", "#2a3a86"]} win={1.2}>
          <FireWall t={t} list={WALL} n={4} k={(q, i) => clamp01(lerp(0.52, 0.2, dn) + 0.05 * Math.sin(t * 6 + i))} /><FireGlow t={t} at={[0.1, 0.9, -0.9]} k={lerp(0.75, 0.3, dn)} s={1.2} />
          <Embers t={t} at={[0, 0.4, -0.3]} w={2} h={2} d={1.4} n={70} k={0.7} />
          <CloudRain t={t} from={() => [c[0], c[1] - 0.05, 0]} w={lerp(0.26, 0.15, dn)} n={300} amt={lerp(1, 0.4, dn)} fall={0.32} fan={0.3} size={1.1} color="#a9d6ff" bright={1.6} />
          <Mist color="#cfd9ff" list={[-0.7, 0.75].flatMap((x, i) => steam(t, [x, 0.2, -0.7], { n: 9, h: 2.2, w: 0.7, k: 0.4, s: 0.8, seed: i * 30 }))} />
          <RainCloud t={t} light={{ ...FIRELIT(0.75 - 0.35 * dn, [0.2, 0.9, -0.8]), keyC: "#b4c8ff", keyK: 0.8 }} at={c} p={{ s, strain: peek > 0.5 ? 0 : 1, look: [-0.7, -0.7], worry: 0.7 * peek, heavy: lerp(0.45, 0.05, dn), opacity: lerp(1, 0.9, dn), squash: 1 + 0.03 * Math.sin(t * 38), tilt: 0.05 * Math.sin(t * 29) }} />
        </Room>
      ),
    };
  }
  if (t < LAST) {
    // he sees what it is doing
    const a = t - REACH, k = glide(t, REACH, LAST, 0.3), r = smooth(win(a, 0.12, 0.42));
    const at: V3 = [-0.02, 0, 0.6];
    return {
      c: near(kcam([0.12, 1.08, lerp(3.05, 2.75, k)], [0.05, 1.06, 0.6], 42)), shake: handheld(t, 0.008), expo: 0.86,
      look: { focus: [0, 0.95, 1.0], range: 0.9, blur: 3.2, bloom: 0.7, threshold: 1.0, ao: 1.2 },
      body: (
        <Room t={t} day={0} fire={0.6} soot={0.6} sky={["#0c1440", "#2a3a86"]} win={1.2}>
          <pointLight position={[0.35, 1.5, 1.9]} color="#8fb4ff" intensity={1.5} distance={4} /><pointLight position={[-1.1, 0.7, 0.9]} color="#ff8a30" intensity={3.2 * (1 - 0.5 * k)} distance={4} />
          <FireWall t={t} list={WALL} n={4} k={(q, i) => clamp01(0.3 - 0.12 * k + 0.05 * Math.sin(t * 6 + i))} /><FireGlow t={t} at={[0, 0.8, -0.7]} k={0.4} s={1.1} />
          <Embers t={t} at={[0, 0.3, 0]} w={2.2} h={2} d={1.6} n={60} k={0.7} />
          <Mist color="#cfd9ff" list={steam(t, [0, 0.2, -0.6], { n: 14, h: 2.2, w: 2, k: 0.35, s: 0.9 })} />
          <CloudRain t={t} from={() => [0.1, 2.3, 0.5]} w={0.7} n={150} amt={0.8} size={1.15} color="#a9d6ff" bright={1.5} hit={[ball(at)]} />
          {pip(t, at, 0.12, { fear: lerp(0.55, 0.95, r), mouth: lerp(0.2, 0.75, r), wet: 0.8, lookX: 0.45, lookY: 0.75, pitch: -0.06, squash: 1 + 0.03 * spring01(a - 0.12, 2, 0.5), handR: [lerp(0.4, 0.5, r), lerp(-0.3, 0.52, r), lerp(0.4, 0.44, r), 1], handL: [-0.32, -0.28, 0.5, 1], blink: 0, tilt: 0.04 * r })}
        </Room>
      ),
    };
  }
  if (t < MADE) {
    // one flame. one drop
    const a = t - LAST, d = t - DRIP, h = t - HISS, k = glide(t, LAST, MADE, 0.2);
    const come = smooth(win(a, -0.15, 0.4)), dead = smooth(win(h, 0, 0.12)), fadeO = smooth(win(h, 0.4, 0.74));
    const s = lerp(0.26, 0.13, smooth(win(d, -0.1, 0.12))) * (1 - 0.999 * fadeO);
    const c: V3 = [LX + lerp(0.26, 0, come), lerp(0.56, 0.4, come) + 0.007 * Math.sin(t * 9) + 0.03 * fadeO, 0.4];
    return {
      c: near(kcam([LX + lerp(0.14, 0.06, k), lerp(0.36, 0.3, k), lerp(1.62, 1.42, k)], [LX, lerp(0.32, 0.29, k), 0.4], 38)), shake: handheld(t, 0.004), expo: 0.9,
      look: { focus: [LX, 0.35, 0.45], range: 0.5, blur: 5, bloom: 0.9, threshold: 0.95, ao: 0.9 },
      body: (
        <Room t={t} day={0.06} soot={0.95} sky={["#16205e", "#4a5cb8"]} stars={1} win={1.2}>
          <pointLight position={[-0.6, 1.4, 1.0]} color="#88a8ff" intensity={1.6} distance={4} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}><planeGeometry args={[8, 7]} /><meshPhysicalMaterial color="#141828" transparent opacity={0.45} roughness={0.08} clearcoat={1} /></mesh>
          <FireWall t={t} list={[{ x: LX, z: 0.4, w: 0.07, h: 0.2, s: 5 }]} n={3} mirror k={() => 1 - dead} /><FireGlow t={t} at={[LX, 0.13, 0.55]} k={0.1 * (1 - dead)} s={0.13} />
          {h > 0 && <Puddle at={[LX, 0.004, 0.4]} r={0.03 + 0.12 * smooth(win(h, 0, 0.5))} color="#7f9fd8" o={0.55} env={3} />}
          <Embers t={t} at={[LX, 0.02, 0.1]} w={1.3} h={0.8} d={1.2} n={26} k={0.55 * (1 - 0.7 * smooth(win(h, 0, 0.9)))} size={0.6} />
          <Mist color="#dfe8ff" list={h < 0 ? [] : [...Array.from({ length: 9 }).map((_, i) => { const u = clamp01((h - 0.36 - 0.02 * i) / 0.9); return { p: [c[0] + (0.05 + 0.1 * u) * Math.cos(i * 2.4), c[1] + 0.03 * Math.sin(i * 1.7) + 0.16 * easeOut(u), 0.44] as V3, s: 0.1 + 0.16 * u, o: u <= 0 ? 0 : 0.5 * (1 - u) * Math.min(1, u * 8), r: i + u }; }), ...Array.from({ length: 18 }).map((_, i) => { const u = clamp01(h / (0.7 + 0.5 * hash(i))); return { p: [LX + 0.14 * (hash(i * 3) - 0.5) * (1 + 2 * u), 0.06 + 0.62 * easeOut(u) * (0.5 + 0.6 * hash(i * 5)), 0.42] as V3, s: 0.08 + 0.15 * u, o: 0.4 * (1 - u), r: i + u }; })]} />
          <BigDrop a={d} from={[c[0], c[1] - 0.05, 0.41]} to={[LX, 0.07, 0.41]} fall={0.22} s={0.021} glow={1.6} />
          {fadeO < 0.99 && <RainCloud t={t} shadow={false} light={{ ...FIRELIT(0.4 * (1 - dead), [LX, 0.1, 0.55]), keyC: "#dbe6ff", keyK: 1.15, sky: "#7f97dc", skyK: 0.8, belly: "#8096d6" }} at={c} p={{ s, opacity: 0.92 * (1 - 0.5 * fadeO), look: [0, lerp(-1, 0.1, smooth(win(h, 0.02, 0.2)))], strain: d > -0.24 && d < 0.02 ? 1 : 0, worry: 0.5, blink: smooth(win(h, 0.26, 0.4)), eyes: 1 - smooth(win(h, 0.4, 0.52)), brows: 1 - smooth(win(h, 0.36, 0.5)), heavy: 0, squash: 1 - 0.18 * bump(t, DRIP - 0.26, DRIP + 0.04, 0.12, 0.05) }} />}
          <Glow at={[c[0], c[1], 0.35]} s={0.8} color="#8fb8ff" k={0.24 - 0.06 * fadeO + 0.35 * hit(h - 0.1, 0.5)} />
        </Room>
      ),
    };
  }
  if (t < KET) {
    // a puddle, and an idea
    const a = t - MADE, idea = smooth(win(t, IDEA, IDEA + 0.14)), i2 = spring01(t - IDEA - 0.05, 2.6, 0.45), sc = smooth(win(t, SCOOP, SCOOP + 0.3)), pour = smooth(win(t, SCOOP + 0.2, KET - 0.12)), k = glide(t, MADE, KET, 0.2);
    const at: V3 = [-0.04, 0, 0.02];
    const pz = 0.66;
    const hb: V3 = [lerp(0.55, 0.46, sc), lerp(-0.1, -0.52, sc), lerp(0.5, 0.92, sc)], hw = onPip(at, 0.0, hb);
    return {
      c: near(kcam([lerp(0.02, 0.06, k), lerp(0.86, 0.96, k), lerp(2.75, 2.5, k)], [0.03, lerp(0.7, 0.72, k), 0.1], 46)), shake: handheld(t, 0.006), expo: 0.95,
      look: { focus: [0, 0.6, 0.45], range: 1.1, blur: 2.6, bloom: 0.55, threshold: 1.0, ao: 1.8 },
      body: (
        <Room t={t} day={0.55} soot={0.95} sky={["#5a6ed0", "#ff9f86"]} win={1.2} kettle={t < SCOOP}>
          <pointLight position={[0.9, 1.7, 1.5]} color="#ffb48c" intensity={3.6} distance={5.5} />
          <Puddle at={[0, 0.008, pz]} r={0.27 * (1 - pour)} color="#9fc0f0" o={0.65} env={3} />
          {a < 0.9 && <Ripples t={t} at={[0, 0.006, pz]} r={0.16} n={3} rate={1.3} o={0.6} />}
          <BigDrop a={a - 0.16} from={[0.14, 0.62, 0.52]} to={[0.05, 0.04, pz]} fall={0.24} s={0.017} />
          <Mist color="#b9c2e8" list={steam(t, [0, 0.1, -0.9], { n: 9, h: 1.8, w: 2.6, k: 0.13, s: 0.8, rate: 0.3 })} />
          {pip(t, at, 0, { tuck: 0.82, wet: 0.15, fear: lerp(0.62, 0, idea), mouth: lerp(0.08, 0.85, idea), pitch: lerp(0.24, 0.02, i2) + 0.16 * sc, lookX: idea < 0.5 ? 0 : 0.1 + 0.7 * sc, lookY: lerp(-1, 0.6, idea) * (1 - sc) - 0.9 * sc, squash: 1 + 0.12 * ring(t - IDEA, 3.4, 5) + 0.01 * Math.sin(t * 5), blink: Math.max(lerp(0.26, 0, idea), blinkOf(t, [MADE + 0.45, IDEA - 0.02])), handL: [lerp(-0.2, -0.4, sc), lerp(-0.52, -0.5, sc), 0.56, 1], handR: t < SCOOP ? [lerp(0.2, 0.42, i2), lerp(-0.52, 0.3, i2), lerp(0.56, 0.5, i2), 1] : [hb[0], hb[1], hb[2], 1] })}
          {t >= SCOOP && <Kettle at={[hw[0] - 0.16, hw[1] - 0.2 + 0.02 * Math.sin(t * 14) * sc, hw[2] + 0.03]} rot={[0, Math.PI, lerp(0, -0.42, sc)]} s={1.05} />}
          {pour > 0.02 && pour < 0.98 && <Chunks a={t - SCOOP - 0.22} at={[0.02, 0.05, pz]} n={22} v={0.5} up={1.4} g={7} size={0.013} color="#cfe6ff" seed={4} floor={0.01} />}
        </Room>
      ),
    };
  }
  if (t < EVER) {
    // the kettle
    const w = smooth(win(t, WHIST - 0.1, WHIST + 0.3)), f = smooth(win(t, FORM, WAKE + 0.25)), wake = t - WAKE, n = t - NOSE, k = glide(t, KET, EVER, 0.2), sp = spout(KAT, 1.25);
    const at: V3 = [-0.47, 0, -0.72];
    const c: V3 = [lerp(0.27, -0.12, smooth(win(t, WAKE + 0.3, DROP - 0.05))), lerp(1.36, 1.5, f) + 0.02 * Math.sin(t * 4), lerp(-1.02, -0.36, smooth(win(t, WAKE + 0.3, DROP - 0.05)))];
    const see = smooth(win(wake, 0.04, 0.2)), laugh = smooth(win(n, 0.22, 0.4));
    const nose = onPip(at, 0.42, [0, 0.04, 0.5]);
    return {
      c: near(kcam([lerp(0.16, -0.04, k), lerp(1.1, 1.18, k), lerp(2.05, 1.88, k)], [lerp(-0.07, -0.17, k), lerp(1.0, 1.08, k), -0.85], 46)), shake: add3(handheld(t, 0.006), [0, 0.012 * ring(n, 7, 7), 0]), expo: 0.95,
      look: { focus: [-0.2, 1, lerp(-0.45, -0.4, k)], range: 0.95, blur: 2.6, bloom: 0.6, threshold: 1.0, ao: 1.7 },
      body: (
        <Room t={t} day={0.55} soot={0.95} sky={["#4f73d6", "#ff9a7a"]} win={1.2} kettle={false} gas={1}>
          <pointLight position={[0.8, 1.9, 0.7]} color="#ffd2ac" intensity={2.4} distance={5} />
          <Kettle at={add3(KAT, [0.004 * Math.sin(t * 70) * w, 0.004 * Math.abs(Math.sin(t * 60)) * w, 0])} s={1.25} rot={[0, -0.25, 0]} lid={0.012 * Math.abs(Math.sin(t * 31)) * w} />
          <Mist color="#ffffff" list={[...steam(t, sp, { n: 40, h: 0.62, w: 0.03, k: w * 1.0 * (1 - 0.6 * smooth(win(t, WAKE + 0.2, DROP))), s: 0.2, rate: 1.0, to: c, pull: f * 0.95 }), ...steam(t, [c[0], c[1] - 0.12, c[2]], { n: 16, h: 0.3, w: 0.34, k: 0.7 * bump(t, FORM, WAKE + 0.35, 0.3, 0.4), s: 0.34, rate: 0.6, seed: 90 })]} />
          {f > 0.03 && <RainCloud t={t} light={DAWN} at={c} p={{ s: 0.46 * spring01(t - FORM - 0.05, 0.9, 0.75), opacity: smooth(win(t, FORM + 0.1, WAKE)), eyes: wake < 0 ? 0 : spring01(wake, 3, 0.55), brows: smooth(win(wake, 0.05, 0.2)), look: wake < 0.24 ? [dart(t, 9, 0.12)[0], 0] : [-0.8, -0.8], blink: wake < 0.5 ? blinkOf(t, [WAKE + 0.1, WAKE + 0.28]) : 0, joy: n > 0.3 ? 1 : 0, worry: 0.2, heavy: 0.25 * f, puff: 0.25, spin: -0.25 * smooth(win(wake, 0.2, 0.5)), tilt: 0.13 * Math.sin(t * 13) * smooth(win(n, 0.2, 0.4)), squash: 1 + 0.07 * ring(wake, 3, 4) - 0.14 * bump(t, DROP - 0.16, DROP + 0.05, 0.1, 0.06) }} />}
          <BigDrop a={t - DROP} from={[lerp(c[0], nose[0], 0.8), c[1] - 0.13, nose[2] + 0.02]} to={add3(nose, [0, 0.03, 0.02])} fall={NOSE - DROP} s={0.026} />
          {/* chin on his hands until the steam looks back at him */}
          {pip(t, at, lerp(0.62, 0.42, see), { wet: 0.12, mouth: lerp(lerp(0.05, 0.6, see), 0.6 + 0.35 * Math.abs(Math.sin(t * 15)), laugh), fear: 0, blink: Math.max(laugh > 0.4 ? 0.84 : 0, blinkOf(t, [KET + 0.4, NOSE - 0.02])), lookX: lerp(0.9, 0.3, see) * (n > 0 ? 0 : 1), lookY: lerp(0.0, 0.95, see) * (n > 0 ? 0.3 : 1), squash: 1 + 0.05 * ring(wake, 4, 5) + 0.04 * Math.sin(t * 15) * laugh - 0.05 * ring(n, 6, 6), pitch: lerp(0.06, -0.1, see), tilt: lerp(0.06 * Math.sin(t * 2.2), 0, see) + 0.04 * Math.sin(t * 7.5) * laugh, handL: [lerp(-0.15, -0.05, see), lerp(-0.4, -0.36, see), lerp(0.44, 0.52, see), 1], handR: [lerp(0.15, 0.17, see), lerp(-0.4, -0.36, see), lerp(0.44, 0.5, see), 1] })}
        </Room>
      ),
    };
  }
  return walk(t, t - DUR, 1);
};

export const CloudScene: React.FC<{ t: number }> = ({ t }) => {
  const v = shot(t);
  return (
    <>
      <Exposure value={v.expo ?? 0.86} />
      <CameraRig c={v.c} shake={v.shake} />
      {v.body}
      <Look {...v.look} />
    </>
  );
};
void Glow; void CHIM;
