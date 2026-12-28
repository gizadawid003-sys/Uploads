import { CameraRig, Cam, Exposure, Sun } from "../core/rig";
import { Actor, BODY_Y } from "../kit/actor";
import { Auto } from "../kit/auto";
import { V3, bump, cam as kcam, clamp01, easeOut, lerp, lerpV, smooth, win } from "../kit";
import type { PipPose } from "../hop/Pip";
import { Chunks, RoomLight } from "../kit/fx";
import { add3, glide, handheld, hit, ring, spring01, talk } from "../kit/motion";
import { lineAt } from "../kit/v2";
import { CAR, DUR, FOLLOW, FREE, GOCAR, GRAB, HARD, HIM, HITC, LET, OOH, OUCH, PCAC, PCAR, ROUND, TIED, VO, WAIT, WHO, Y1, Y2, Y3 } from "./timeline";
import { At, Belt, Cactus, CactusHat, KNOT, Planet, R, Rope, Skid, Space, Spines, Stand, bodyW, onRing, ropePath } from "./world";

const P = 0.92, CS = 0.55;
const near = (c: Cam): Cam => ({ ...c, near: 0.05, far: 300 });
const L = (id: string) => lineAt(VO, id);
const D1 = 0.62, D2 = 1.0; // how long he is airborne
/** monotone cubic through [time, value] keys */
const keys = (t: number, k: [number, number][]) => {
  if (t <= k[0][0]) return k[0][1];
  const i = k.findIndex((q) => t < q[0]);
  if (i < 0) return k[k.length - 1][1];
  const d = (j: number) => (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0]);
  const m = (j: number) => (j <= 0 || j >= k.length - 1 ? (j <= 0 ? d(0) : 0) : (2 * d(j - 1) * d(j)) / (d(j - 1) + d(j) || 1));
  const a = k[i - 1], b = k[i], h = b[0] - a[0], u = (t - a[0]) / h;
  return a[1] * (1 + 2 * u) * (1 - u) ** 2 + m(i - 1) * h * u * (1 - u) ** 2 + b[1] * u * u * (3 - 2 * u) + m(i) * h * u * u * (u - 1);
};
const CARA = -3.95; // where the car ends up
const carAng = (t: number) => (t < Y3 ? -2.65 - 0.85 * win(t, GOCAR, Y3) ** 2 : -3.5 - 0.45 * easeOut(win(t, Y3, Y3 + 0.6)));
/** the angle of the ground under the middle of the frame */
export const phiAt = (t: number): number => {
  if (t < HARD) return -0.34 * easeOut(win(t, -0.12, 0.5)) - 0.62 * easeOut(win(t, Y1, Y1 + D1));
  if (t < CAR) return -0.96 - 1.4 * easeOut(win(t, Y2, Y2 + D2));
  if (t < WHO) return carAng(t);
  if (t < FOLLOW) return -4.95;
  return keys(t, [[FOLLOW, -4.95], [PCAR + 0.12, CARA], [PCAC + 0.08, phiAt(HITC)], [WAIT + 0.02, CARA + Math.PI * 2 - 0.56], [WAIT + 0.3, CARA + Math.PI * 2 - 0.52]]);
};
export const CACT = -0.96 - 1.4 * easeOut(win(HITC, Y2, Y2 + D2));

type Me = Stand & { pose: Partial<PipPose>; prick?: boolean };
const HAUL = (t: number, k: number): Partial<PipPose> => ({ handL: [-0.02, 0.0 + 0.03 * Math.sin(t * 9), 0.74, 1], handR: [0.2, -0.1 - 0.03 * Math.sin(t * 9), 0.54, 1], squash: 1 - 0.05 * k + 0.02 * Math.sin(t * 31) * k, mouth: 0.18 + 0.2 * k, lookX: 0.4, lookY: 0.05, spread: 0 });
/** dragged off his feet: flat out in the air, then down on his backside */
const yank = (t: number, u: number, top: number): Me => {
  const sit = smooth(win(u, 0.62, 1));
  return { spin: 0.95, scale: P, lean: lerp(lerp(0.4, 1.35, smooth(win(u, 0, 0.3))), 0.14, sit), hop: top * Math.sin(Math.PI * clamp01(u)), pose: { ...HAUL(t, 0), fear: 1, mouth: 1, flutter: 1, phase: t * 60, tuck: lerp(0.35, 1, sit), squash: 1 + 0.14 * ring(u - 0.97, 3, 5) } };
};
const rise = (t: number, a: number, b: number): Me => { const k = smooth(win(t, a, b)); return { spin: 0.95, scale: P, lean: lerp(0.14, 0.05, k), hop: 0, pose: { ...HAUL(t, 0), tuck: 1 - k, fear: 1 - smooth(win(k, 0.3, 0.8)), mouth: 0.3, blink: bump(t, a, a + 0.16, 0.05, 0.05) } }; };
const haul = (t: number, a: number, b: number, max: number): Me => { const k = win(t, a, b), e = smooth(win(k, 0, 0.25)) * (0.55 + 0.45 * k); return { spin: 0.95, scale: P, lean: 0.05 + max * e + 0.035 * Math.sin(t * 15) * e, hop: 0, x: 0.014 * Math.sin(t * 47) * k, pose: { ...HAUL(t, e), blink: 0.5 * e, tilt: 0 } }; };
const me = (t: number): Me => {
  if (t < 0.5) return yank(t, win(t, -0.12, 0.5), 0.5);
  if (t < 0.95) return rise(t, 0.56, 0.9);
  if (t < Y1) return haul(t, 0.95, Y1, 0.42);
  if (t < Y1 + D1) return yank(t, win(t, Y1, Y1 + D1), 0.55);
  if (t < HARD) { const m = rise(t, HARD + 1, HARD + 2); m.pose.lookX = 0.9; m.pose.fear = 0.6; m.pose.blink = bump(t, Y1 + D1 + 0.12, Y1 + D1 + 0.3, 0.05, 0.05); return m; }
  if (t < Y2) return haul(t, HARD - 0.15, Y2, 0.62);
  if (t < Y2 + D2) return { ...yank(t, win(t, Y2, Y2 + D2), 0.72), prick: t > HITC + 0.03 };
  const m = rise(t, 99, 100);
  m.pose.fear = 0.9; m.pose.mouth = 0.25; m.pose.lookX = 0.7 * Math.sin((t - Y2) * 9); m.pose.squash = 1 + 0.02 * Math.sin(t * 40) * hit(t - Y2 - D2, 0.6);
  return { ...m, prick: true };
};
const PipR: React.FC<{ t: number; m: Me; at?: V3; rot?: number; wag?: number; blinks?: boolean }> = ({ t, m, at = [0, 0, 0], rot = 0, wag = 0, blinks = false }) => (
  <group position={[at[0] + (m.x ?? 0), at[1] + (m.hop ?? 0), at[2]]} rotation={[0, 0, (m.lean ?? 0) + rot]}>
    <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: m.spin, scale: m.scale, blinks, face: <><Belt wag={wag} />{m.prick && <><Spines /><CactusHat /></>}</>, pose: m.pose }} />
  </group>
);
const HAND: V3 = [0.09, -0.05, 0.66];
const Car: React.FC<{ roll?: number; children?: React.ReactNode }> = ({ roll = 0, children }) => <group rotation={[0, -Math.PI / 2, 0]} scale={CS}><Auto color="#ffd23f" roll={roll} roof={false} screen={false} win={[0, 0]} />{children}</group>;
const Set: React.FC<{ t: number; phi: number; far?: number; car?: boolean; children?: React.ReactNode; size?: number }> = ({ t, phi, far, car, children, size = 4 }) => {
  const h = t - HITC;
  return (
    <>
      <color attach="background" args={["#27348f"]} />
      <RoomLight k={0.4} />
      <hemisphereLight args={["#cfe0ff", "#b77be8", 0.95]} />
      <Sun target={[0, size > 5 ? -R : 0.2, 0]} dir={[-0.55, 0.9, 1.05]} size={size} dist={18} color="#fff0d2" intensity={2.6} />
      <Space t={t} phi={phi} far={far} />
      <Planet phi={phi}>
        <Skid a={0} b={Math.max(phiAt(Math.min(t, HARD)), -0.96)} />
        {t > Y2 + 0.5 && <Skid a={CACT - 0.12} b={phiAt(Math.min(t, CAR - 0.01))} />}
        <At a={CACT} z={0.02}><Cactus bend={h > 0 ? 0.62 * spring01(h, 2.2, 0.3) : 0} broken={h > 0} /></At>
        {car && <At a={CARA}><Car /></At>}
      </Planet>
      {children}
    </>
  );
};
const Dust: React.FC<{ a: number; at?: V3; n?: number; seed?: number; big?: number }> = ({ a, at = [0, 0.05, 0.1], n = 26, seed = 1, big = 1 }) => a < 0 || a > 0.8 ? null : <Chunks a={a} at={at} n={n} v={1.7 * big} up={1.5 * big} g={5} size={0.06 * big * (1 - a / 0.8)} color="#e9b4f0" seed={seed} floor={-0.3} dir={[1.2, 0, 0]} />;

type Shot = { c: Cam; shake: V3; body: React.ReactNode };
const shot = (t: number): Shot => {
  const phi = phiAt(t);
  if (t < CAR) {
    const m = me(t);
    const u0 = t < 0.5 ? win(t, -0.12, 0.5) : t >= Y1 && t < Y1 + D1 ? win(t, Y1, Y1 + D1) : t >= Y2 && t < Y2 + D2 ? win(t, Y2, Y2 + D2) : 1;
    const air = u0 < 1 ? Math.sin(Math.PI * u0) : 0;
    const hauling = (t > 0.95 && t < Y1) || (t >= HARD && t < Y2);
    const ka = Math.max(hauling ? 1 : 0, air > 0 ? 1 : 0, 0.15), kb = Math.max(hauling ? smooth(win(t, t < HARD ? Y1 - 0.5 : Y2 - 0.6, t < HARD ? Y1 : Y2)) : 0, air > 0.02 ? 1 : 0, 0.05);
    const lag = 0.5 * air;
    const second = t >= HARD;
    const k = second ? glide(t, HARD, CAR) : glide(t, 0, HARD);
    const base = second ? kcam(lerpV([-0.1, 1.25, 4.1], [0.2, 1.3, 4.9], k), [lerp(0.05, 0.0, k), lerp(0.66, 0.6, k), 0], 45) : kcam(lerpV([0.35, 1.3, 4.9], [0.12, 1.18, 4.5], k), [0.05, lerp(0.62, 0.58, k), 0], 45);
    const land = [0.42, Y1 + D1 * 0.86, Y2 + D2 * 0.86].filter((x) => t >= x).pop() ?? -9;
    return {
      c: near({ ...base, pos: [base.pos[0] + lag * 0.35, base.pos[1], base.pos[2]], look: [base.look[0] - lag * 0.3, base.look[1] + 0.12 * air, 0] }), shake: add3(handheld(t, 0.012, hauling ? 0.35 : 0.1), [0, 0.05 * ring(t - land, 7, 7), 0]),
      body: (
        <Set t={t} phi={phi}>
          <PipR t={t} m={m} wag={0.3 * Math.sin(t * 20) * air} />
          <Rope pts={ropePath(bodyW(HAND, m), bodyW(KNOT, m), ka, kb)} slide={phi * R * 0.5 + (hauling ? 0.03 * Math.sin(t * 15) : 0)} />
          <Dust a={t - land} at={[0.1, 0.05, 0.2]} n={34} seed={land} /><Dust a={t - (second ? Y2 : Y1)} seed={3} />
          {t > HITC && <Chunks a={t - HITC} at={[(HITC - t) * -2.4 + 0.2, 0.75, 0.2]} n={40} v={1.8} up={2.2} g={7} size={0.045} color="#28c9a4" seed={8} floor={-0.25} />}
        </Set>
      ),
    };
  }
  if (t < WHO) {
    // four wheels, same rope
    const a = t - Y3;
    const off = a > 0;
    const drive = win(t, GOCAR, Y3);
    const T = 1.02; // one lap, back into his own back seat
    const lap = win(a, 0, T), got = smooth(win(a, T - 0.2, T));
    const an = off ? -keys(a, [[0, 0], [0.3, 0.42], [0.42, 1.5], [0.62, 4.9], [0.74, Math.PI * 2 - 0.5], [T, Math.PI * 2 - 0.02]]) : 0; // how far round he has gone, relative to the car
    const hgt = off ? lerp(0.25 + 1.05 * Math.sin(Math.PI * Math.min(1, lap / 0.96)) , 0.2, 0) : 0.2 + 0.02 * Math.sin(t * 40) * (0.3 + drive);
    const start: V3 = [0.2, hgt, 0.05];
    const flip = off ? smooth(win(lap, 0.72, 0.97)) : 0;
    const q0 = off ? onRing(an + 0.08, hgt, 0.05) : start;
    const seat: V3 = [0.36, 0.56 + 0.8 * BODY_Y + 0.05 * ring(a - T, 5, 6), 0.05], up = 1.25 * flip; // upside down, his body hangs below the point he is held by
    const q: V3 = [lerp(q0[0] + up * Math.sin(an), seat[0], got), lerp(q0[1] + up * Math.cos(an), seat[1], got), 0.05];
    const m: Me = { spin: -1.05, scale: 0.8, lean: off ? lerp(1.25 * smooth(a / 0.12), Math.PI + 0.12 * Math.sin((a - T) * 9) * got, flip) : -0.16 * smooth(win(drive, 0, 0.2)), hop: 0, prick: true, pose: { run: got * 0.8, stride: t * 26, tuck: off ? 0.1 * (1 - got) : 1, handL: off ? undefined : [-0.12, -0.12, 0.62, 1], handR: off ? undefined : [0.16, -0.12, 0.62, 1], fear: off || drive > 0.8 ? 1 : 0, mouth: off ? 1 : lerp(0.35, 0.8, drive), lookX: off ? 0 : -0.3 + 0.9 * bump(t, CAR + 0.35, GOCAR - 0.05, 0.1, 0.1), armsUp: off ? 0.8 : 0, flail: off ? 1 : 0, phase: t * 60, flutter: 1 } };
    const rel = bodyW([0, -0.13, 0.52], { ...m, x: 0 });
    const rot = off ? lerp(-an - (an < -Math.PI ? Math.PI * 2 : 0), 0, got) : 0;
    const w: V3 = [q[0] + rel[0] * Math.cos(rot) - rel[1] * Math.sin(rot), q[1] + rel[0] * Math.sin(rot) + rel[1] * Math.cos(rot), q[2] + rel[2]];
    const hook: V3 = [0.92, 0.27, 0];
    const k = glide(t, CAR, WHO);
    return {
      c: near(kcam(lerpV([0.45, 1.45, 5.0], [0.0, 1.4, 5.7], k), [lerp(0.06, 0.0, k), lerp(0.52, 0.66, k), 0], 45)), shake: add3(handheld(t, 0.012, drive * (off ? 0.2 : 0.7)), [0, 0.05 * ring(a, 7, 6) + 0.05 * ring(a - T, 7, 6), 0]),
      body: (
        <Set t={t} phi={phi}>
          <group position={[0, 0.015 * Math.sin(t * 44) * (off ? 0 : 0.4 + drive), 0]} rotation={[0, 0, off ? 0.1 * ring(a, 3, 4) + 0.09 * ring(a - T, 3, 4) : -0.07 * smooth(win(drive, 0, 0.3)) * (1 - drive * 0.6)]}><Car roll={(-phi * R) / (0.34 * CS)} /></group>
          <PipR t={t} m={m} at={q} rot={rot} />
          {lap > 0.7 && <Rope pts={[hook, [lerp(hook[0], w[0], 0.35), Math.max(0.3, lerp(hook[1], w[1], 0.35) + 0.25 * got), 0.1], [lerp(hook[0], w[0], 0.7), Math.max(0.5, lerp(hook[1], w[1], 0.7) + 0.2 * got), 0.1], w]} />}
          {an > -1.6 && <Rope pts={ropePath(hook, w, lerp(0.35, 1, smooth(win(drive, 0, 0.3))) * (off ? 1 - 0.7 * smooth(win(a, 0.1, 0.4)) : 1), off ? 1 : lerp(0.1, 1, smooth(win(drive, 0.3, 0.9))))} slide={phi * R} />}
          {Array.from({ length: 5 }).map((_, i) => <Dust key={i} a={t - GOCAR - 0.02 - i * 0.14} at={[0.75, 0.05, 0.3]} n={14} seed={i * 9} />)}
        </Set>
      ),
    };
  }
  if (t < FOLLOW) {
    const k = glide(t, WHO, FOLLOW);
    const up = spring01(t - WHO - 0.02, 2.6, 0.55);
    const m: Me = { spin: lerp(0.15, 0.5, smooth(win(t, WHO + 0.5, WHO + 0.75))), scale: P, lean: 0.05 * ring(t - WHO, 3, 4), hop: 0.12 * (1 - up) , prick: true, pose: { mouth: talk(t, L("who")), blink: 0.42, lookX: lerp(0, 0.9, smooth(win(t, WHO + 0.45, WHO + 0.6))), squash: 0.88 + 0.12 * up, handL: [-0.52, -0.18, 0.34, 1], handR: [0.5, -0.12, 0.5, 1], tilt: 0.05 * Math.sin(t * 15) * hit(t - WHO, 1.4) } };
    return {
      c: near(kcam(lerpV([0.1, 1.05, 3.75], [0.0, 1.02, 3.3], k), [0.02, lerp(0.7, 0.7, k), 0], 45)), shake: handheld(t, 0.008),
      body: <Set t={t} phi={phi} car><PipR t={t} m={m} /><Rope pts={ropePath(bodyW([0.5, -0.12, 0.5], m), bodyW(KNOT, m), 0.35, 0)} slide={phi * R} /></Set>,
    };
  }
  if (t < LET) {
    const v = (phiAt(t + 0.02) - phiAt(t - 0.02)) / 0.04; // how fast the ground goes by
    const run = clamp01(v / 1.0) * (t < WAIT + 0.25 ? 1 : 0);
    const stop = t - WAIT - 0.12;
    const ouch = bump(t, OUCH, OUCH + 0.24, 0.05, 0.14);
    const zoom = smooth(win(t, ROUND - 0.05, ROUND + 0.95));
    const back = smooth(win(t, HIM - 0.1, HIM + 0.28));
    const cam = smooth(win(t, HIM + 0.72, HIM + 0.95)); // to us
    const look = (1 - cam) * smooth(win(t, HIM + 0.3, HIM + 0.5));
    const m: Me = { spin: lerp(0.95, 0.55, clamp01(stop * 4)) + 0.6 * back - 0.75 * cam, scale: P, lean: -0.16 * run + 0.12 * ring(stop, 2.5, 5) - 0.2 * ouch, hop: 0.34 * bump(t, OUCH, OUCH + 0.14, 0.12, 0.2), prick: true, pose: { run, stride: phi * 4.2, mouth: Math.max(0.16 * (1 - cam), ouch, talk(t, L("wait")), t < WAIT ? 0.3 : 0, back * 0.5), blink: t < WAIT ? 0.3 * (1 - ouch) : Math.max(0.45 * cam, bump(t, WAIT + 0.5, WAIT + 0.62, 0.05, 0.05), bump(t, HIM + 1.1, HIM + 1.2, 0.05, 0.05)), fear: t > WAIT ? lerp(0.45, 1, back) * (1 - cam) : ouch, armsUp: 0, lookX: t > WAIT ? lerp(lerp(0.9, -1, back), -0.15, cam) : 0.5, lookY: lerp(0.05, -0.7, look), handL: [-0.02 - 0.3 * cam, 0.02 + 0.12 * Math.sin(phi * 4.2) * run - 0.36 * cam, 0.72 - 0.08 * cam, 1], handR: [0.2 + 0.12 * cam, -0.1 - 0.12 * Math.sin(phi * 4.2) * run - 0.3 * cam, 0.58, 1], flutter: run, phase: t * 50, tilt: -0.1 * look } };
    const pts = ropePath(bodyW([HAND[0], HAND[1] - 0.33 * cam, HAND[2]], m), bodyW(KNOT, m), lerp(0.55, 0.15, clamp01(stop * 3)), 0);
    const k = glide(t, FOLLOW, WAIT);
    const w = smooth(win(t, WAIT - 0.25, WAIT + 0.3));
    const a0 = kcam(lerpV([0.5, 1.2, 4.9], [0.15, 1.25, 5.2], k), [0.18, 0.55, 0], 45);
    const a1 = kcam([0.55, 1.3, 5.5], [0.46, 0.58, 0], 45);
    const a2 = kcam([lerp(-0.6, 0.6, win(t, ROUND, HIM)), -1.6, 14.6], [0, -R + 0.05, 0], 45);
    const a3 = kcam(lerpV([-1.15, 1.08, 2.75], [-0.95, 1.02, 2.45], win(t, HIM, LET)), [-0.06, 0.8, 0], 44);
    const mix = (p: Cam, q: Cam, x: number): Cam => ({ ...p, pos: lerpV(p.pos, q.pos, x), look: lerpV(p.look, q.look, x), fov: lerp(p.fov, q.fov, x) });
    const c = mix(mix(mix(a0, a1, w), a2, zoom), a3, back);
    const g = smooth(win(t, ROUND + 0.55, HIM - 0.02));
    const n = Math.max(3, Math.floor(pts.length * g));
    return {
      c: near(c), shake: add3(handheld(t, 0.012 * (1 - 0.6 * zoom), 0.4 * run), [0, 0.03 * ring(t - HIM - 0.2, 6, 6), 0]),
      body: (
        <Set t={t} phi={phi} car far={lerp(26, 34, zoom * (1 - back))} size={zoom > 0.05 && back < 0.9 ? 6.2 : 4}>
          <PipR t={t} m={m} wag={0.25 * Math.sin(t * 9) * back} />
          {t > OUCH && t < OUCH + 0.7 && <Chunks a={t - OUCH} at={[-0.3, 0.5, 0.2]} n={26} v={1.6} up={2} g={7} size={0.04} color="#28c9a4" seed={4} floor={-0.25} />}
          <Rope pts={pts} slide={phi * R * 0.6} />
          {g > 0.01 && back < 0.98 && <Rope pts={pts.slice(0, n)} r={lerp(0.034, 0.1, zoom * (1 - back))} glow={1} />}
          {run > 0.4 && Array.from({ length: 3 }).map((_, i) => <Dust key={i} a={(t * 1.6 + i / 3) % 1 * 0.6} at={[-0.35, 0.03, 0.1]} n={8} seed={i * 5} big={0.7} />)}
        </Set>
      ),
    };
  }
  // free. for about two seconds
  const a = t - LET;
  const drop = easeOut(win(a, 0.42, 0.7)) ** 1;
  const cheer = bump(t, FREE - 0.05, OOH - 0.02, 0.18, 0.2);
  const see = smooth(win(t, OOH, OOH + 0.2));
  const reach = smooth(win(t, OOH + 0.3, OOH + 0.52));
  const grab = smooth(win(t, OOH + 0.52, OOH + 0.75));
  const pull = smooth(win(t, GRAB - 0.05, DUR));
  const bend = reach * (1 - grab);
  const jump = Math.max(0, Math.sin((t - FREE) * 12.5)) * cheer;
  const m: Me = { spin: lerp(lerp(0.3, 0.0, cheer), 0.95, Math.max(see * 0.6, grab)), scale: P, lean: -0.34 * bend + 0.45 * pull, hop: 0.2 * jump, prick: true, pose: { mouth: Math.max(cheer * 0.9, talk(t, L("ooh")), 0.25, pull * 0.4), armsUp: cheer, lookX: lerp(0, 0.7, see), lookY: lerp(0, -0.8, see * (1 - grab)), blink: Math.max(bump(t, LET + 0.12, LET + 0.26, 0.05, 0.05), 0.5 * pull), squash: 1 + 0.05 * jump - 0.12 * bend, ...(cheer > 0.02 ? {} : { handL: [lerp(-0.3, -0.02, grab), lerp(lerp(-0.14, -0.25, drop), 0.0, grab) - 0.5 * bend, lerp(0.6, 0.74, grab), 1], handR: [lerp(0.28, 0.2, grab), lerp(lerp(-0.02, -0.25, drop), -0.1, grab) - 0.55 * bend, lerp(0.6, 0.54, grab), 1] }) } };
  const floor = onRing(0.27, 0.05, 0.26);
  const hand = bodyW(HAND, m);
  const end: V3 = a < 0.7 ? [lerp(hand[0], floor[0], drop), lerp(hand[1], floor[1], drop * drop), lerp(hand[2], floor[2], drop)] : lerpV(floor, hand, grab);
  const k = glide(t, LET, DUR);
  return {
    c: near(kcam(lerpV([0.1, 1.15, 4.2], [0.32, 1.28, 4.75], k), [lerp(0.08, 0.05, k), 0.6, 0], 45)), shake: handheld(t, 0.01),
    body: (
      <Set t={t} phi={phi - 0.75} car>
        <PipR t={t} m={m} wag={0.4 * jump} />
        <Rope pts={ropePath(end, bodyW(KNOT, m), lerp(0.05, 1, pull), lerp(0, 1, smooth(win(pull, 0.5, 1))))} slide={phi * R} />
        <Dust a={a - 0.7} at={floor} n={12} big={0.6} />
      </Set>
    ),
  };
};
export const RopeScene: React.FC<{ t: number }> = ({ t }) => { const v = shot(t); return <><Exposure value={0.92} /><CameraRig c={v.c} shake={v.shake} />{v.body}</>; };
void TIED;
