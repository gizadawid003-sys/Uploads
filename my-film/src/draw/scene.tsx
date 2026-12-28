import * as THREE from "three";
import { CameraRig, Cam, Exposure } from "../core/rig";
import { V3, bump, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { Look } from "../kit/look";
import { add3, glide, handheld, hit, ring, spring01 } from "../kit/motion";
import { BALL } from "../kit/room";
import { Mist as Mist0 } from "../cloud/world";
import { Bod, Fruit, into, out } from "../float/people";
import { BACK, CANT, CRASH, DIVE, DOG, DRAWL, DUR, FALL, GO, HEAP, HIDE, HOUSE, HPOP, LAND, LEG, LEGPOP, LEGS, LEMON, LOOK, LPOP, OUT, REV, RUB, SEES, SNAP, SUN, SUNPOP, TIP, TRIP, TUCK, WIPE } from "./timeline";
import { Burst, Stroke, Word, line, setBoil } from "./crayon";
import { BadLemon, Crayon, Crumbs, DY, Dog, DogPose, DrawnLeg, Eraser, HOLE, House, REST, Sun, WIPED, XTRA, gait } from "./things";
import { Country, PZ, Studio } from "./world";

const PK = 0.9, PY = 0.735, DK = 0.8, D0 = DY * DK;
const k01 = (t: number, a: number, b: number) => smooth(win(t, a, b));
const mix = lerpV;
type Shot = { c: Cam; shake?: V3; expo: number; focus: V3; range?: number; blur?: number; bloom?: number; body: React.ReactNode };
const near = (c: Cam): Cam => ({ ...c, near: 0.05, far: 60 });
const H = (b: Bod, p: V3, w = 1): [number, number, number, number] => { const q = into(p, b); return [q[0], q[1], q[2], w]; };
const pip = (x: number, y: number, z: number, o: Partial<Bod> = {}): Bod => ({ c: [x, y, z], k: PK, ...o });
const Puff: React.FC<{ a: number; at: V3; s?: number; n?: number; color?: string; life?: number; wide?: number }> = ({ a, at, s = 1, n = 12, color = "#fff3dc", life = 0.7, wide = 1 }) => a <= 0 || a > life ? null : <Mist0 color={color} list={Array.from({ length: n }).map((_, i) => { const u = a / life, q = (i / n) * 6.28 + hash(i), r = s * (0.15 + 0.75 * (1 - (1 - u) ** 2)); return { p: [at[0] + wide * r * Math.cos(q), at[1] + 0.25 * s * u * (0.5 + hash(i * 3)), at[2] + r * 0.6 * Math.sin(q)] as V3, s: s * (0.25 + 0.5 * u), o: 0.6 * (1 - u) ** 1.3, r: i }; })} />;
const wetM = new THREE.MeshPhysicalMaterial({ color: "#dff3ff", roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.8, emissive: "#9fd8ff", emissiveIntensity: 0.3 });
const Tears: React.FC<{ k: number }> = ({ k }) => k <= 0.02 ? null : <>{[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={wetM} position={[s * 0.155, 0.022, 0.478]} scale={[0.075 * k, 0.022 * k, 0.022]} />)}</>;
const NAVY = line("#2b2a55"), REDL = line("#e8483c"), ORAL = line("#ff9a1f");
/** a wobbly arrow drawn on the paper */
const Arrow: React.FC<{ a: V3; b: V3; bow?: number; k?: number }> = ({ a, b, bow = 0.1, k = 1 }) => { const m: V3 = [(a[0] + b[0]) / 2 + bow, (a[1] + b[1]) / 2, a[2]], d = Math.atan2(b[1] - m[1], b[0] - m[0]), h = (q: number): V3 => [b[0] - 0.1 * Math.cos(d + q), b[1] - 0.1 * Math.sin(d + q), b[2]]; return <group scale={[1, 1, 1]}><Stroke pts={[a, m, b]} r={0.013} m={REDL} k={k} n={16} />{k >= 1 && <><Stroke pts={[b, h(0.6)]} r={0.013} m={REDL} n={4} /><Stroke pts={[b, h(-0.6)]} r={0.013} m={REDL} n={4} /></>}</group>; };
const FZ = PZ + 0.016; // just on the paper
const feetTo = (a: V3[], b: V3[], k: number) => a.map((q, i) => lerpV(q, b[i], k));
/** one drop with a bounce: height left at time a after letting go from h */
const dropY = (a: number, h: number, g = 9) => { const T = Math.sqrt((2 * h) / g); if (a <= 0) return h; if (a < T) return h - 0.5 * g * a * a; const b = a - T, v = 0.32 * g * T, T2 = (2 * v) / g; return b < T2 ? v * b - 0.5 * g * b * b : 0; };

const shot = (t: number): Shot => {
  WIPED.value = -99;
  /* 1. it comes off the page and licks him */
  if (t < CANT) {
    const a = t - OUT, p = glide(t, 0, CANT, 0.4), fl = clamp01(spring01(a, 3.2, 0.45)), lick = 0.5 + 0.5 * Math.sin(t * 15), pull = k01(a, -0.16, 0) * (1 - k01(a, 0, 0.1));
    const hang = 0.42, fd = a - hang, dy = fd > 0 ? 0.78 - D0 - dropY(fd, 0.78 - D0) : 0, sq = 1 - 0.32 * hit(fd - 0.34, 0.16) + 0.08 * ring(a, 5, 5);
    const b = pip(-0.23, PY + 0.02 * Math.sin(t * 5) * (1 - k01(t, 1, 1.3)), -0.42, { ry: lerp(0.42, 0.3, k01(fd, 0, 0.3)), rz: -0.09 * (0.6 + 0.4 * lick) * (1 - k01(a, 0, 0.2)) + 0.1 * k01(fd, 0.05, 0.35), rx: 0.05 });
    const dz = lerp(FZ, -0.42, clamp01(spring01(a, 2.4, 0.6))), cd: V3 = [0.53, 0.78 - dy + 0.07 * hit(a, 0.4), dz];
    const wig = fd < 0 && a > 0 ? 1 : 0;
    return {
      c: near(kcam(mix([0.1, 1.0, 1.98], [0.1, 1.0, 2.25], p), mix([0.07, 0.83, -0.6], [0.09, lerp(0.8, 0.66, k01(fd, 0.1, 0.5)), -0.5], p), 48)),
      shake: add3(handheld(t, 0.01, 0.2), [0, 0.04 * ring(fd - 0.34, 9, 7) + 0.02 * ring(a, 9, 7), 0]), expo: 1.02, focus: [0, 1, -0.3], range: 1.1, blur: 1.8,
      body: (
        <Studio t={t}>
          <Word s="DOG" at={[-0.12, 1.5, FZ]} h={0.32} m={NAVY} r={0.09} /><Arrow a={[0.62, 1.46, FZ]} b={[0.66, 1.2, FZ]} bow={0.1} />
          <Burst a={a} at={[0.53, 0.8, PZ + 0.06]} r={0.55} m={REDL} n={16} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: lerp(0.75, 0.9, k01(a, 0, 0.12)), lookX: lerp(0.9, 0.7, k01(fd, 0, 0.3)), lookY: lerp(0.12, -0.75, k01(fd, 0.1, 0.35)), blink: a < 0 ? 0.3 * lick : 0, squash: 1 + 0.03 * Math.sin(t * 15) * (a < 0 ? 1 : 0) + 0.06 * ring(a, 5, 6), handL: H(b, [-0.44, 0.52, 0.02]), handR: [0.52, -0.3, 0.3, 1] }} />
          <Crayon tip={[-0.4, 0.36, 0.06]} dir={[-0.12, 1, 0]} len={0.62} r={0.05} color="#3f9dff" />
          <Dog c={cd} k={DK} mir flat={lerp(0.03, 1, fl)} headOut={0.98 * (1 - k01(a, -0.02, 0.16)) * (1 + 0.1 * pull)} headAt={[0.12 * (1 - k01(a, -0.02, 0.16)), (-0.17 + 0.05 * lick) * (1 - k01(a, -0.02, 0.16)), 0]} head={[0, -0.75 * (1 - k01(a, 0, 0.2)), 0.12 * Math.sin(t * 15) * (a < 0 ? 1 : 0.2)]} rz={0.1 * Math.sin(a * 11) * wig} sq={sq}
            feet={a < 0 ? REST : gait(t * 26, 0.13, 0.16).map((f) => [f[0], f[1] + 0.03, f[2]] as V3)} look={[lerp(0.9, 0.2, k01(a, 0.15, 0.3)), lerp(0.1, -0.95, k01(a, 0.15, 0.3))]} open={0.95} tongue={1} lick={a < 0 ? lick : 0} tail={0.35 * Math.sin(t * 24)} ear={[0.25 * Math.sin(t * 15), 0.2 * Math.cos(t * 15)]} worry={0.8 * k01(a, 0.2, 0.32)} />
          {fd > 0.34 && <Puff a={fd - 0.34} at={[0.5, 0.06, -0.3]} s={0.7} />}
        </Studio>
      ),
    };
  }
  /* 2. what he drew, in full */
  if (t < LEGS) {
    const a = t - CANT, u = clamp01(a / 0.62), sp = u * u, slip: V3[] = [[-0.68, -0.24, 0.1], [-0.44, -0.2, 0.32], [0.02, -0.14, 0.42], [0.42, -0.2, 0.3], [0.72, -0.24, 0.06]];
    const y = lerp(D0, 0.19, sp) - 0.03 * ring(a - 0.62, 5, 6), tr = 0.012 * Math.sin(t * 55) * (1 - u);
    return {
      c: near(kcam(mix([0.05, 0.92, 3.5], [0.04, 0.78, 3.05], u), [0.03, 0.4, 0], 45)), shake: add3(handheld(t, 0.01, 0.2), [0, 0.035 * ring(a - 0.62, 8, 8), 0]), expo: 1.0, focus: [0, 0.5, 0.4], range: 1.2, blur: 1.6,
      body: (
        <Studio t={t}>
          <Word s="DOG" at={[-0.55, 1.38, FZ]} h={0.3} m={NAVY} r={0.09} />
          <Fruit t={t} b={pip(0.3, PY, -0.52, { ry: -0.22, rz: 0.03 })} blinks={false} pose={{ mouth: lerp(0.75, 0.12, k01(a, 0.25, 0.5)), lookX: -0.25, lookY: -0.75, fear: 0.45 * k01(a, 0.3, 0.55), handL: [-0.52, -0.2, 0.3, 1], handR: [0.55, -0.05, 0.35, 1] }} />
          <Crayon tip={[0.72, 0.42, -0.2]} dir={[0.05, 1, -0.1]} len={0.72} r={0.055} color="#3f9dff" />
          <Dog k={DK} c={[-0.04 + tr, y, 0.5]} feet={feetTo(REST, slip, sp)} look={[0.75 * Math.sin(a * 5), -0.8]} worry={0.9} mouth={-0.9} open={0.0} ear={[0.55 * sp, 0.3]} rz={0.06 * Math.sin(a * 16) * (1 - sp)} sq={1 - 0.16 * hit(a - 0.62, 0.25)} tail={0.2 * Math.sin(a * 20)} pup={1.1} />
        </Studio>
      ),
    };
  }
  /* 3. five legs, no idea */
  if (t < SUN) {
    const a = t - LEGS, r = t - REV, g = t - GO, cr = t - CRASH, up = k01(a, 0, 0.16), rev = k01(r, 0, 0.1) * (g < 0 ? 1 : 0), gone = Math.max(0, g);
    const dx = -0.36 - 0.12 * k01(r, 0.3, 0.95) + 9 * gone * gone + 0.6 * gone, spin = clamp01(cr / 0.62);
    const fly = cr > 0 ? 4 * 0.62 * spin * (1 - spin) : 0, land = cr - 0.62;
    const feet = r < 0 ? REST.map((f, i) => { const l = Math.max(0, Math.sin(a * 13 - i * 1.25)); return [f[0] + 0.05 * l, f[1] + 0.2 * l, f[2]] as V3; }) : REST;
    const b = pip(lerp(0.44, 0.3, spin), PY - 0.24 * k01(cr, 0.4, 0.62) + fly, -0.35, { rz: cr > 0 ? 6.2832 * smooth(spin) : 0, ry: -0.3 * (1 - spin), rx: -0.14 * k01(land, 0, 0.1) });
    return {
      c: near(kcam(mix([0.02, 0.98, 3.75], [0.03, 0.98, 3.35], glide(t, LEGS, SUN, 0.5)), [0.02, 0.55, 0], 45)), shake: add3(handheld(t, 0.01, 0.2), [0.006 * Math.sin(t * 70) * rev, 0.05 * ring(cr - 0.22, 9, 6) + 0.04 * ring(land, 8, 7), 0]), expo: 1.0, focus: [0, 0.6, 0.2], range: 1.5, blur: 1.4,
      body: (
        <Studio t={t}>
          <Word s="DOG" at={[-0.55, 1.38, FZ]} h={0.3} m={NAVY} r={0.09} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: cr > -0.08 ? lerp(0.9, 0.3, k01(land, 0.05, 0.3)) : 0.35, fear: 0.8 * k01(cr, -0.1, 0) * (1 - k01(land, 0.2, 0.4)), lookX: cr < 0 ? -0.75 : 0.7 * k01(land, 0.1, 0.3), lookY: cr < 0 ? -0.6 : 0, armsUp: cr > 0 && land < 0 ? 0.9 : 0, flail: cr > 0 && land < 0.1 ? 1 : 0, phase: t * 60, tuck: k01(cr, 0.4, 0.62), squash: 1 - 0.22 * hit(land, 0.3) + 0.05 * ring(land, 4, 5), handR: cr < 0 ? [0.55, -0.05, 0.35, 1] : undefined }} />
          {cr < 0 && <Crayon tip={add3(b.c, [0.42, -0.32, 0.3])} dir={[0.05, 1, -0.1]} len={0.72} r={0.055} color="#3f9dff" />}
          {dx < 2.4 && <Dog k={DK} c={[dx, D0 * lerp(0.62, 1, up) + 0.008 * Math.sin(t * 90) * rev, 0.42]} rz={-0.14 * k01(r, 0.2, 0.9) * (g < 0 ? 1 : 0) + 0.2 * k01(g, 0, 0.12)} feet={feet} blur={r > 0.04 ? 1 : 0} blurT={t} look={r < 0 ? [0.3 * Math.sin(a * 9), -0.95] : [0.85, 0.1]} mouth={r < 0 ? -0.2 : 1} open={r > 0.1 ? 0.8 : 0} tongue={r > 0.1 ? 0.9 : 0} worry={r < 0 ? 0.7 : 0} ear={[r > 0 ? 0.5 + 0.12 * Math.sin(t * 50) : 0.1, r > 0 ? 0.35 + 0.1 * Math.cos(t * 47) : 0.1]} sq={1 - 0.14 * k01(g, -0.14, 0) * (g < 0 ? 1 : 0) + 0.06 * k01(g, 0, 0.1)} tail={0.3 * Math.sin(t * 28)} />}
          {rev > 0 && [0, 1, 2, 3].map((i) => { const u = (r * 3.4 + i * 0.25) % 1; return <Puff key={i} a={u * 0.5} at={[-0.72 - 0.35 * u, 0.06, 0.45]} s={0.42} n={5} life={0.52} />; })}
          {g > 0 && [0, 1, 2, 3, 4].map((i) => <Stroke key={i} pts={[[-0.7 + 3 * g * (0.4 + 0.3 * i), 0.12 + 0.13 * i, 0.42], [-0.25 + 5 * g * (0.4 + 0.3 * i), 0.12 + 0.13 * i, 0.42]]} r={0.011 * (1 - clamp01(g * 1.8))} m={NAVY} n={3} />)}
          {cr > 0.2 && Array.from({ length: 11 }).map((_, i) => { const q = cr - 0.2 - 0.02 * i, v = 1.7 + 1.1 * hash(i), y = Math.max(0.05, 0.6 + v * q - 4.4 * q * q), stop = Math.min(q, (v + Math.sqrt(v * v + 10)) / 8.8); return q < 0 ? null : <Crayon key={i} tip={[1.35 - (0.9 + 1.7 * hash(i * 3)) * stop, y, 0.7 - 1.0 * hash(i * 7)]} dir={y > 0.06 ? [Math.cos(q * 11 + i), Math.sin(q * 11 + i), 0.3] : [Math.cos(i * 2), 0.02, Math.sin(i * 2)]} len={0.5} r={0.042} color={["#ff4b3e", "#ffcf1f", "#2fae5c", "#8a5cf0", "#ff9a1f"][i % 5]} />; })}
          <Puff a={land} at={[0.3, 0.05, -0.15]} s={0.75} />
        </Studio>
      ),
    };
  }
  /* 4. the sun is a square */
  if (t < HOUSE) {
    const a = t - SUN, s = t - SUNPOP, k = clamp01(a / (SUNPOP - SUN)), pop = clamp01(spring01(s, 3, 0.45)), rise = k01(s, 0.12, 0.85), on = k01(s, 0.02, 0.3);
    const SQ: V3[] = [[0.02, 1.42, FZ], [0.56, 1.45, FZ], [0.58, 0.93, FZ], [0.04, 0.9, FZ], [0.02, 1.44, FZ]];
    const path = new THREE.CatmullRomCurve3(SQ.map((q) => new THREE.Vector3(...q)), false, "catmullrom", 0.05), pen = path.getPoint(k), after = k01(s, 0, 0.13);
    const b = pip(-0.27, PY + 0.03 + 0.04 * hit(s, 0.3), -0.55, { ry: lerp(0.62, 0.25, after), rz: -0.05 - 0.06 * after });
    const tip: V3 = mix([pen.x, pen.y, PZ + 0.05], [0.16, 0.2, -0.1], after), at: V3 = [lerp(0.3, 0.25, rise), lerp(1.17, 1.4, rise) + 0.03 * Math.sin(s * 5) * rise, lerp(FZ, -0.55, clamp01(spring01(s, 2, 0.7)))];
    return {
      c: near(kcam(mix([0.1, 1.12, 1.95], [0.06, 1.12, 2.25], glide(t, SUN, HOUSE, 0.4)), mix([0.06, 1.08, -0.6], [0.02, 1.12, -0.6], after), 47)), shake: add3(handheld(t, 0.01, 0.2), [0, 0.03 * ring(s, 9, 7), 0]), expo: 1.0, focus: [0, 1.1, -0.5], range: 1.2, blur: 1.5, bloom: 0.55,
      body: (
        <Studio t={t} warm={on}>
          <Word s="SUN" at={[-0.5, 1.72, FZ]} h={0.22} m={NAVY} r={0.09} />
          {s < 0 && SQ.slice(1).map((q, i) => <Stroke key={i} pts={[SQ[i], q]} r={0.02} m={ORAL} k={clamp01(k * 4 - i)} n={8} />)}
          <Burst a={s} at={[0.3, 1.17, PZ + 0.06]} r={0.55} m={ORAL} n={16} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: lerp(0.3, 0.75, after), lookX: lerp(0.9, 0.7, after), lookY: lerp(clamp01(1.5 - pen.y) * -1 + 0.4, 0.55, after), blink: 0.24 * k01(s, 0.45, 0.6), handR: H(b, add3(tip, mix([-0.07, -0.02, 0.28], [0.0, 0.26, 0.02], after))), handL: [-0.5, lerp(-0.2, 0.32, k01(s, 0.45, 0.65)), lerp(0.4, 0.42, after), 1], squash: 1 + 0.05 * ring(s, 5, 6) }} />
          <Crayon tip={tip} dir={mix([-0.3, -0.12, 1], [0.12, 1, 0.05], after)} len={0.5} r={0.045} color="#ff9a1f" />
          {s > 0 && <><Sun t={t} at={at} k={0.86 * lerp(0.7, 1, pop)} flat={lerp(0.03, 1, pop)} rz={0.09 * Math.sin(s * 3.2) + 0.25 * ring(s, 2.4, 4)} look={[-0.9, -0.7]} shut={0.45 * k01(s, 0.6, 0.75)} glow={on} /><pointLight position={add3(at, [0, 0, 0.45])} color="#ffc64a" intensity={0.5 * on} distance={3} /></>}
        </Studio>
      ),
    };
  }
  /* 5. that was a house */
  if (t < LEMON) {
    const h = t - HPOP, pop = spring01(h, 2.6, 0.4), w = t - TIP, u = clamp01(w / (FALL - TIP)), f = u < 0.42 ? 0.012 * Math.sin(w * 30) * k01(u, 0, 0.1) - 0.02 * k01(u, 0.1, 0.35) : ((u - 0.42) / 0.58) ** 2.3, l = t - FALL, p = k01(l, 0.12, 0.6);
    const z0 = -0.95, zp = z0 + HOLE, real = l > 0.42 ? 1 : 0;
    const b = pip(0, PY + 0.05 * hit(h, 0.35), zp, { rz: 0.04 * Math.sin(t * 6) * (l < 0 ? 1 : 0) });
    return {
      c: near(kcam(mix([0.0, 1.5, 5.6], [0.0, 1.35, 3.6], p), mix([0, 1.5, -0.3], [0, 0.72, 0.5], p), 42)), shake: add3(handheld(t, 0.012, 0.2), [0.02 * hit(l, 0.4) * Math.sin(t * 60), 0.11 * ring(l, 8, 5) + 0.05 * ring(h - 0.1, 8, 7), 0]), expo: 1.02, focus: [0, 0.8, zp], range: 2.4, blur: 1.4,
      body: (
        <Studio t={t} warm={0.6} jars={false}>
          <House t={t} at={[0, 0, z0]} fall={f} sc={[lerp(1.25, 1, clamp01(pop)) * clamp01(h * 14), Math.max(0.01, pop), 1]} rz={0.02 * ring(h, 3, 3)} bits={u < 0.995} />
          <Sun t={t} at={[0.98, 2.95 + 0.04 * Math.sin(t * 3), -0.55]} k={0.62} rz={0.08 * Math.sin(t * 2.4)} look={[-0.9, -0.8]} mood={l > 0 ? -1 : 1} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: l < 0 ? 0.8 : lerp(0.1, 0.16, real), armsUp: (1 - k01(w, 0.1, 0.4)) * 0.9, spread: 0.3 * (1 - k01(w, 0.1, 0.4)), lookX: l < 0.25 ? 0 : -0.7 * k01(l, 0.4, 0.52) + 1.4 * k01(l, 0.75, 0.88), lookY: -0.75 * k01(l, 0.4, 0.52), blink: bump(l, 0.18, 0.34, 0.05, 0.05), fear: 0.5 * k01(l, 0.42, 0.55), squash: 1 - 0.05 * hit(l, 0.3), handL: w > 0.1 ? [-0.5, -0.32, 0.22, k01(w, 0.1, 0.4)] : undefined, handR: w > 0.1 ? [0.5, -0.32, 0.22, k01(w, 0.1, 0.4)] : undefined }} />
          <Puff a={h} at={[0, 0.1, z0 + 0.2]} s={1.3} n={14} />
          <Puff a={l} at={[-1.0, 0.05, 0.9]} s={1.2} n={12} life={0.95} /><Puff a={l} at={[1.0, 0.05, 0.9]} s={1.2} n={12} life={0.95} /><Puff a={l} at={[0, 0.05, 2.1]} s={1.1} n={10} life={0.8} wide={1.7} />
          <Crumbs a={l} from={(q) => [2.1 * (q - 0.5), 0.05, 0.4 + 1.6 * hash(q * 99)]} n={34} up={1.9} />
          <Dog c={[-1.35 + 0.06 * Math.sin(t * 3), DY * 0.8, -0.1]} k={0.8} ry={0.2} feet={REST} look={[0.9, 0.6]} open={0.7} tongue={0.8} tail={0.35 * Math.sin(t * 22)} ear={[0.1, 0.1]} />
        </Studio>
      ),
    };
  }
  /* 6. supposed to be Lemon */
  if (t < RUB) {
    const a = t - LEMON, h = t - LPOP, hug = clamp01(spring01(a - 1.3, 2.6, 0.5)), pop = clamp01(spring01(h, 2.8, 0.42)), turn = k01(a, 0.5, 0.72), cam2 = k01(a, 1.25, 1.4), p = glide(t, LEMON, RUB, 0.4);
    return {
      c: near(kcam(mix([0.06, 1.05, 2.85], [0.05, 1.0, 2.45], p), mix([0.08, 0.82, -0.5], [0.08, 0.78, -0.5], p), 45)), shake: add3(handheld(t, 0.01, 0.2), [0, 0.03 * ring(h, 9, 7), 0]), expo: 1.02, focus: [0, 0.9, -0.4], range: 1.2, blur: 1.5,
      body: (
        <Studio t={t} warm={0.4}>
          <Word s="LEMON" at={[-0.13, 1.62, FZ]} h={0.17} m={NAVY} r={0.1} /><Arrow a={[0.46, 1.58, FZ]} b={[0.42, 1.42, FZ]} bow={0.07} />
          <Burst a={h} at={[0.33, 0.8, PZ + 0.06]} r={0.6} m={REDL} n={14} />
          <Fruit t={t} b={pip(-0.36 - 0.03 * hug, PY, -0.45, { ry: lerp(0.1, 0.55, turn) * (1 - 0.8 * cam2), k: 0.86, rz: 0.1 * hug })} who="lemon" blinks={false} pose={{ mouth: lerp(0.3, 0.02, turn), lookX: lerp(0, 0.95, turn) * (1 - cam2), lookY: 0.05, fear: 0.75 * turn, blink: bump(a, 1.5, 1.66, 0.05, 0.05), handL: [-0.52, -0.3, 0.2, 1], handR: [0.5, -0.3, 0.25, 1], squash: 1 + 0.04 * ring(h, 5, 6) }} />
          <BadLemon t={t} k={0.92} at={[0.33 - 0.09 * hug, 0.68 + 0.05 * Math.abs(Math.sin(t * 8.5)) * k01(h, 0.3, 0.5), lerp(FZ, -0.5, pop)]} flat={lerp(0.03, 1, pop)} sq={1 + 0.1 * ring(h, 4, 4)} rz={0.05 * Math.sin(t * 8.5) + 0.17 * hug} wave={k01(h, 0.25, 0.4)} look={-1.2 * k01(a, 0.8, 0.95)} />
        </Studio>
      ),
    };
  }
  /* 7. the eraser */
  if (t < HIDE) {
    const a = t - RUB, w = t - WIPE, u = clamp01(w / 0.62), ue = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2, lift = clamp01(spring01(a - 0.05, 2.6, 0.55)), dn = k01(w, -0.26, -0.04), ex = lerp(-0.95, 1.15, ue), aft = k01(w, 0.62, 0.82);
    WIPED.value = w < 0 ? -99 : lerp(-1.5, 1.5, ue);
    const b = pip(lerp(-0.1, lerp(-0.42, 0.42, ue), dn), PY - 0.03 * dn * (1 - aft), 0.3, { ry: lerp(0, 0.35 * (ue - 0.5) * 2, dn) * (1 - aft), rx: 0.2 * dn * (1 - aft), rz: -0.12 * Math.sin(ue * 6.28) * dn });
    const e: V3 = mix(mix([0.0, lerp(0.35, 1.62, lift), 0.68], [ex, 0.14, 1.0], dn), [0.42, 0.9, 0.78], aft);
    return {
      c: near(kcam(mix([0, 1.7, 3.6], [0.05, 2.0, 4.5], dn), mix([0, 0.98, 0.2], [0, 0.55, 0.45], dn), 43)), shake: add3(handheld(t, 0.01, 0.2), [0, 0.03 * ring(a - 0.2, 9, 7), 0]), expo: 1.02, focus: [0, 0.8, 0.5], range: 2.6, blur: 1.4,
      body: (
        <Studio t={t} jars={false}>
          {w < 0.7 && <House t={t} at={[0, 0.03, -0.95]} fall={1} bits={false} />}
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: lerp(0.7, 0.3, dn), lookX: lerp(0, 0.6 * (ue - 0.5) * 2, dn) * (1 - aft), lookY: lerp(0.8, -0.75, dn) * (1 - 0.6 * aft), handL: H(b, add3(e, [-0.2, 0.02, -0.06])), handR: H(b, add3(e, [0.2, 0.02, -0.06])), squash: 1 + 0.05 * ring(a - 0.05, 4, 5) }} />
          <Eraser at={e} rot={[0.1 * (1 - dn), 0.25 * dn, 0.1 * Math.sin(a * 9) * (1 - dn) * hit(a, 0.8) - 0.12 * dn * (1 - aft)]} s={1.25} />
          <Crumbs a={w} from={(q) => [lerp(-0.95, 1.1, q), 0.04, 0.2 + 1.7 * hash(q * 77)]} n={90} over={0.6} up={1.5} />
          {w > 0 && u < 1 && <Puff a={0.12 + 0.1 * Math.sin(w * 40)} at={[ex, 0.08, 1.1]} s={0.7} n={8} />}
        </Studio>
      ),
    };
  }
  /* 8. everyone hides: back on the paper, being a drawing */
  if (t < DOG) {
    const a = t - HIDE, d = t - DIVE, fl = k01(d, 0.12, 0.3), jump = bump(d, 0, 0.3, 0.14, 0.16), peek = k01(d, 0.72, 0.84), li = t - DIVE - 0.18, lb = k01(li, 0, 0.26);
    const z = lerp(-0.62, FZ, fl);
    return {
      c: near(kcam([0.04, 1.2, 3.1 - 0.12 * a], [0.04, 1.02, -0.6], 48)), shake: add3(handheld(t, 0.01, 0.2), [0, 0.03 * ring(d - 0.28, 9, 7), 0]), expo: 1.0, focus: [0, 1.1, -0.7], range: 1.3, blur: 1.6,
      body: (
        <Studio t={t}>
          <Sun t={t} at={[-0.34, 1.62 + 0.14 * jump, z]} k={0.62} flat={lerp(1, 0.03, fl)} rz={0.07 * Math.sin(t * 40) * (d < 0.12 ? k01(a, 0.1, 0.2) : 0)} look={[lerp(0.5, 0, fl) + 1.0 * peek, lerp(-1, 0, fl) - 0.9 * peek]} mood={d < 0.1 ? -1 : 0.9} glow={0.3 * (1 - fl)} />
          <BadLemon t={t} at={[0.4, 0.92 + 0.16 * jump, z]} k={0.86} flat={lerp(1, 0.03, fl)} wave={d < 0 ? 0.4 : 0} rz={0.05 * Math.sin(t * 42) * (d < 0.12 ? k01(a, 0.1, 0.2) : 0)} look={-1 * peek} />
          <Burst a={d - 0.24} at={[-0.34, 1.62, PZ + 0.05]} r={0.42} m={ORAL} n={12} /><Burst a={d - 0.26} at={[0.42, 0.92, PZ + 0.05]} r={0.5} m={REDL} n={12} />
          <Fruit t={t} b={pip(lerp(-1.0, -0.36, lb), PY + 0.16 * Math.sin(lb * 3.14), lerp(-0.4, PZ + 0.4, lb), { ry: 0, k: 0.86 })} who="lemon" blinks={false} pose={{ mouth: lerp(0.7, 0.06, k01(li, 0.26, 0.36)), fear: 0.6, spread: lb, lookX: 0.9 * peek, lookY: 0, handL: [-0.72, 0.08, 0.02, lb], handR: [0.72, 0.08, 0.02, lb], squash: 1 - 0.1 * hit(li - 0.26, 0.2) }} />
          {/* Pip's glove and the eraser come in on the right */}
          <Eraser at={[lerp(0.72, 0.42, k01(a, 0, 0.35)), 0.36, 0.75]} rot={[0.1, -0.35, 0.12 + 0.03 * Math.sin(t * 3)]} s={0.95} />
        </Studio>
      ),
    };
  }
  /* 9. except the dog */
  const PB = pip(0.4, PY, -0.1, { ry: -0.5 });
  if (t < LEG) {
    const a = t - DOG, s = t - SEES, inn = clamp01(a / 1.05), x = lerp(-1.45, -0.36, 1 - (1 - inn) ** 1.6), run = 1 - k01(a, 0.9, 1.08), drop = a - 1.12, see = k01(s, 0, 0.16), back = k01(s, 0.08, 0.35);
    const f = a * 17, hop = 0.045 * Math.abs(Math.sin(f)) * run, dc: V3 = [x - 0.1 * back, D0 + hop - 0.03 * see, 0.42];
    const mth = add3(dc, [0.35, 0.1, 0.29]), cy = drop > 0 ? 0.055 + dropY(drop, 0.5) : 0;
    return {
      c: near(kcam(mix([0.02, 0.98, 3.6], [0.02, 0.9, 3.15], glide(t, DOG, LEG, 0.4)), [0.02, 0.5, 0], 45)), shake: handheld(t, 0.01, 0.1), expo: 1.0, focus: [0, 0.7, 0.3], range: 1.3, blur: 1.6,
      body: (
        <Studio t={t}>
          <Word s="DOG" at={[-0.6, 1.36, FZ]} h={0.3} m={NAVY} r={0.09} />
          <Fruit t={t} b={PB} blinks={false} pose={{ mouth: 0.18, lookX: -0.75, lookY: lerp(-0.5, -0.65, see), handL: H(PB, [0.18, 0.5, 0.36]), handR: H(PB, [0.52, 0.5, 0.42]) }} />
          <Eraser at={[0.36, 0.48, 0.42]} rot={[0.1, -0.25, 0.04]} s={0.8} />
          <Dog k={DK} c={dc} feet={feetTo(REST, gait(-f, 0.15, 0.13, 1.9), run)} rz={0.06 * Math.sin(f * 2) * run - 0.05 * see} ear={[lerp(0.15 + 0.25 * Math.sin(f * 2) * run, 1.0, see), lerp(0.15 + 0.2 * Math.cos(f * 2) * run, 1.0, see)]} look={s < 0 ? [0.5, 0.75] : [0.85, 0.3]} worry={see} mouth={lerp(1, -0.8, see)} open={drop > 0 && s < 0 ? 0.7 : 0} tongue={drop > 0 && s < 0 ? 0.9 : 0} tail={lerp(0.5 * Math.sin(t * 26), -1.3, k01(s, 0, 0.3))} head={[0, 0, 0.1 * Math.sin(a * 13) * (1 - see)]} headAt={[0, 0.03 * (1 - see) - 0.05 * back, 0]} pup={lerp(1, 0.75, see)} />
          <Crayon tip={drop < 0 ? add3(mth, [-0.26, 0.0, 0.02]) : [-0.18 + 0.12 * k01(drop, 0, 0.5), cy, 0.86]} dir={[1, drop < 0 ? 0.06 * Math.sin(f * 2) : 0.05 * hit(drop - 0.3, 0.3), 0.05]} len={0.52} r={0.045} color="#3f9dff" />
        </Studio>
      ),
    };
  }
  /* 10. it hides the extra leg */
  if (t < LOOK) {
    const a = t - LEG, h = t - TUCK, hide = clamp01(k01(h, 0, 0.34) + 0.12 * ring(h - 0.34, 4, 5)), p = glide(t, LEG, LOOK, 0.4), grin = k01(h, 0.7, 0.85), sh = 0.005 * Math.sin(t * 58) * (0.6 + 0.4 * grin), dwn = 1 - k01(h, 0.5, 0.66);
    return {
      c: near(kcam(mix([0.06, 0.72, 3.3], [0.1, 0.66, 2.55], p), mix([0.03, 0.32, 0.3], [0.09, 0.28, 0.3], p), 42)), shake: handheld(t, 0.006, 0.05), expo: 0.98, focus: [0, 0.55, 0.5], range: 0.7, blur: 2.2,
      body: (
        <Studio t={t}>
          <Fruit t={t} b={pip(0.5, PY, -0.7, { ry: -0.55 })} blinks={false} pose={{ mouth: 0.08, lookX: -0.7, lookY: -0.6, handL: [-0.2, -0.12, 0.6, 1], handR: [0.25, -0.12, 0.6, 1] }} />
          <Dog k={DK} c={[-0.03 + sh, D0 - 0.02, 0.42]} hide={hide} feet={REST.map((f, i) => i === XTRA ? [f[0], f[1] + 0.05 * bump(a, 0.25, 0.42, 0.08, 0.08), f[2]] as V3 : f)} look={[lerp(-0.15, 0.7, 1 - dwn), lerp(-0.95, 0.85, 1 - dwn)]} worry={1} mouth={-0.9} nerv={grin} ear={[1.0, 1.0]} tail={-1.35 + 0.12 * Math.sin(t * 20) * grin} head={[0, 0, lerp(-0.12, 0.08, 1 - dwn)]} headAt={[0, -0.05 + 0.02 * (1 - dwn), 0]} pup={lerp(1, 1.35, 1 - dwn)} wet={k01(h, 0.7, 1.1)} shut={bump(h, 0.98, 1.12, 0.05, 0.05)} />
        </Studio>
      ),
    };
  }
  /* 11. he looks at the eraser. Snap */
  if (t < DRAWL) {
    const a = t - LOOK, s = t - SNAP, dn = k01(a, 0.5, 0.72), str = k01(s, -0.32, 0) * (s < 0 ? 1 : 0), gap = s > 0 ? 0.09 + 0.1 * clamp01(spring01(s, 3, 0.5)) : 0, up = k01(s, 0.18, 0.36);
    const b = pip(0, PY + 0.006 * Math.sin(t * 60) * str, 0, { ry: lerp(-0.22, 0, dn), rz: -0.04 }), e: V3 = [0, 0.5 + 0.04 * str, 0.5], q = 0.18 + gap;
    return {
      c: near(kcam(mix([0.02, 0.95, 2.35], [0.0, 0.9, 2.1], glide(t, LOOK, DRAWL, 0.4)), [0, 0.8, 0], 44)), shake: add3(handheld(t, 0.007, 0.05), [0, 0.045 * ring(s, 10, 8), 0]), expo: 1.0, focus: [0, 0.8, 0.4], range: 0.8, blur: 2.2,
      body: (
        <Studio t={t}>
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: lerp(0.08, 0.42, up), fear: lerp(0.85, 0.1, k01(s, -0.4, -0.1)), lookX: lerp(-0.55, 0, dn) - 0.55 * up, lookY: lerp(-0.6, -0.9, dn) + 0.3 * up, blink: Math.max(bump(a, 0.44, 0.6, 0.06, 0.06), 0.25 * str), handL: H(b, add3(e, [-q, -gap * 0.4, 0.02])), handR: H(b, add3(e, [q, -gap * 0.4, 0.02])), squash: 1 - 0.05 * str + 0.04 * ring(s, 5, 6) }} hat={<Tears k={k01(a, 0.1, 0.5) * (1 - 0.4 * up)} />} />
          <Eraser at={e} rot={[0.12, 0, 0]} s={0.8} gap={gap * 1.2} />
          <Crumbs a={s} from={(k) => [0.08 * (k - 0.5), 0.5, 0.56]} n={26} up={0.9} seed={3} col={2} />
        </Studio>
      ),
    };
  }
  /* 12. so he gives himself one */
  if (t < LAND) {
    const a = t - DRAWL, k = clamp01((a - 0.16) / (LEGPOP - DRAWL - 0.3)), s = t - LEGPOP, pop = clamp01(spring01(s, 3.2, 0.42)), bk = t - BACK, unh = clamp01(spring01(bk, 2.6, 0.5)), j = t - (LAND - 0.5), ju = clamp01(j / 0.24), thr = clamp01((j - 0.2) / 0.3), th = thr * thr, ear = 1 - k01(s, 0.1, 0.3), joy = k01(bk, 0.2, 0.4);
    const wob = 0.12 * ring(s, 1.8, 2.2), b = pip(lerp(0.3, 0.12, th), PY + 0.05 * Math.abs(ring(s, 2, 3)) + 0.3 * Math.sin(th * 2.2), lerp(0, PZ + 0.45, th), { ry: -0.18, rz: lerp(0.14 * k01(a, 0.05, 0.2) * (1 - k01(s, 0, 0.12)), 0, 0) + wob + 0.06 * k01(s, 0.2, 0.4) - 0.5 * th });
    const foot: V3 = [0.52, -0.8 + 0.12 * Math.max(0, Math.sin(s * 9)) * k01(s, 0.3, 0.4), 0.16], hip = out([0.3, -0.3, 0.34], b), ft = out([foot[0], foot[1], foot[2] + 0.14], b), pen = mix(hip, ft, k);
    const crown: V3 = s < 0 ? add3(pen, [0.008 * Math.sin(t * 50), 0, 0.03]) : mix(ft, [0.72, 0.72, 0.3], k01(s, 0, 0.3));
    const dc: V3 = [lerp(lerp(-0.5, 0.0, ju), -0.1, th), D0 - 0.03 * (1 - joy) + 0.09 * Math.abs(Math.sin(bk * 11)) * joy * (j < 0 ? 1 : 0) + 0.45 * Math.sin(ju * 1.5) + 0.25 * th, lerp(lerp(0.42, 0.55, ju), PZ + 0.75, th)];
    return {
      c: near(kcam(mix(mix([0.06, 0.92, 3.85], [0.06, 0.88, 3.5], glide(t, DRAWL, LAND, 0.4)), [0.02, 1.0, 1.35], th), mix([0.06, 0.6, 0], [0, 1.0, -0.6], th), 45)), shake: add3(handheld(t, 0.008, 0.1), [0, 0.03 * ring(s, 9, 7), 0]), expo: 1.0, focus: [0, 0.6, 0.3], range: 1.2, blur: 1.6,
      body: (
        <Studio t={t}>
          <Word s="DOG" at={[-0.6, 1.5, FZ]} h={0.3} m={NAVY} r={0.09} />
          <Burst a={j - 0.36} at={[0, 1.0, PZ + 0.05]} r={0.5} m={REDL} n={18} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: s < 0 ? 0.12 : 0.75, lookX: s < 0 ? 0.55 : lerp(0.4, -0.75, k01(s, 0.25, 0.4)), lookY: s < 0 ? -0.95 : lerp(-0.9, -0.35, k01(s, 0.25, 0.4)), armsUp: 0, handR: H(b, add3(crown, [0.04, 0.2, 0.05])), handL: [-0.55, lerp(-0.2, 0.25, k01(s, 0, 0.2)), 0.25, 1], squash: 1 + 0.07 * ring(s, 4, 5) }} hat={<DrawnLeg draw={k} pop={s > 0 ? Math.max(0.03, pop) : 0} foot={foot} />} />
          <Crayon tip={crown} dir={s < 0 ? [0.25, 1, 0.45] : [0.1, 1, 0.1]} len={0.52} r={0.045} color="#3f9dff" />
          <group position={[0, 0, 0.35]}><Burst a={s} at={out([0.45, -0.55, 0.2], b)} r={0.4} m={REDL} n={14} /></group>
          <Dog k={DK} c={dc} hide={1 - unh} rz={0.12 * Math.sin(bk * 11) * joy * (j < 0 ? 1 : 0) + 0.45 * ju} feet={j > 0 ? gait(t * 24, 0.14, 0.12) : REST} look={[0.8, lerp(0.5, 0.1, ear)]} worry={ear} nerv={s < 0.12 ? 1 : 0} mouth={1} open={0.9 * joy} tongue={joy} ear={[ear + 0.25 * Math.sin(bk * 22) * joy, ear + 0.2 * Math.cos(bk * 22) * joy]} tail={lerp(-1.35, 0.55 * Math.sin(t * 28), k01(bk, 0, 0.25))} head={[0, 0, lerp(0.1, -0.1, k01(s, 0.12, 0.3))]} headAt={[0, -0.05 * ear, 0]} pup={1.2} wet={0.8 * ear} />
        </Studio>
      ),
    };
  }
  /* 13. into the drawing, running all wrong */
  const V = 2.7, a = t - LAND, tr = t - TRIP, he = t - HEAP, slow = clamp01(tr / (HEAP - TRIP)), d = V * Math.min(a, TRIP - LAND) + (tr > 0 ? V * (HEAP - TRIP) * (slow - 0.5 * slow * slow) : 0);
  const FD = V * (TRIP - LAND) + V * (HEAP - TRIP) * 0.5, ph = a * 15, fallen = k01(tr, 0.05, HEAP - TRIP), h = clamp01(he * 3), lick = 0.5 + 0.5 * Math.sin(t * 10), lk = k01(he, 0.45, 0.65), laugh = 0.018 * Math.sin(t * 16) * h * (1 - k01(he, 1.1, 1.6));
  const hopP = 0.07 * Math.abs(Math.sin(ph)) * (1 - fallen), arc = 0.3 * Math.sin(clamp01(tr / (HEAP - TRIP)) * Math.PI) * (tr > 0 ? 1 : 0);
  const b = pip(lerp(0.3, -0.3, fallen), lerp(PY + hopP, 0.41, fallen ** 1.4) + arc + laugh, lerp(0.32, 0.3, fallen), { ry: lerp(0.55, 0.25, fallen), rz: lerp(0.1 * Math.sin(ph * 0.5), 0.12 + 6.2832 * 0, fallen) - 6.2832 * smooth(clamp01(tr / (HEAP - TRIP))) - 0.06 * lick * lk, rx: lerp(0, -0.12, fallen) });
  const dogRun: DogPose = { k: DK, c: [lerp(-0.5, 0.52, fallen), lerp(D0 + 0.06 * Math.abs(Math.sin(ph * 0.93 + 0.8)), 0.25, fallen) + 0.8 * arc + laugh, lerp(0.1, 0.24, fallen)], rz: lerp(0.09 * Math.sin(ph * 0.93), 0, fallen) - (tr > 0 && he < 0 ? 0.5 * Math.sin(slow * 3.14) : 0), feet: fallen > 0.6 ? [[-0.5, -0.24, 0.12], [-0.3, -0.23, 0.26], [0.0, -0.22, 0.32], [0.26, -0.23, 0.26], [0.5, -0.24, 0.12]] : gait(-ph * 1.15, 0.2, 0.17, 2.4) };
  const foot: V3 = tr < 0 ? [0.42, -0.78 + 0.16 * Math.max(0, Math.sin(ph * 1.3)), 0.12 + 0.35 * Math.cos(ph * 1.3)] : mix([0.42, -0.7, 0.2], [0.42, -0.34, 0.78], fallen);
  const pp = glide(t, HEAP - 0.1, DUR, 0.45);
  return {
    c: near(kcam(mix(mix([0.0, 1.05, 4.75 - 2.3 * (1 - clamp01(a / 0.34)) ** 3], [0.0, 1.0, 4.35], clamp01(a / 1.6)), mix([0.06, 0.86, 3.4], [0.08, 0.76, 2.75], pp), k01(tr, 0, HEAP - TRIP + 0.2)), mix([0, 0.86, 0], [0.06, lerp(0.66, 0.5, pp), 0.1], k01(tr, 0, HEAP - TRIP + 0.2)), 45)),
    shake: add3(handheld(t, 0.012, 0.2), [0, 0.018 * Math.sin(ph * 2) * (1 - fallen) + 0.05 * ring(he, 7, 6), 0]), expo: 1.02, focus: [0, 0.6, 0.4], range: 1.9, blur: 1.5, bloom: 0.5,
    body: (
      <Country t={t} d={d} fd={FD}>
        <Sun t={t} at={[0.75 + 0.03 * Math.sin(t * 2), 2.75, -3.6]} k={1.05} rz={0.08 * Math.sin(t * 2.2)} look={[0.5, -0.9]} shut={0.2} glow={0.6} />
        <House t={t} at={[FD - 0.85 - d, 0, -3.0]} rz={-0.09} lean={-0.05} />
        <Fruit t={t} b={pip(FD + 0.34 - d, PY + 0.06 * Math.abs(Math.sin(t * 9)), -1.35, { k: 0.86, ry: 0.1 })} who="lemon" pose={{ mouth: 0.7, armsUp: 0.8, wave: 0.4, wavePhase: t * 12 }} />
        <BadLemon t={t} at={[FD + 0.92 - d, 0.72 + 0.06 * Math.abs(Math.sin(t * 9 + 1)), -1.4]} k={0.95} wave={1} look={0.4} />
        <Fruit t={t} b={b} blinks={false} pose={{ mouth: lerp(0.8, 0.85, h), run: 1 - k01(tr, 0, 0.1), stride: ph, lookX: lerp(-0.35, 0.85, fallen), lookY: lerp(-0.2, 0.1, fallen), blink: lk * smooth(lick * 2 - 0.9), tuck: 0.7 * fallen, squash: 1 - 0.2 * hit(he, 0.3) + 0.03 * Math.sin(t * 16) * h * (1 - k01(he, 1.1, 1.6)) + 0.02 * lick * lk, flutter: 1 - fallen, phase: t * 60, handL: fallen > 0.3 ? [-0.55, -0.25, 0.35, fallen] : undefined, handR: fallen > 0.3 ? [0.45, -0.28, 0.45, fallen] : undefined }} hat={<DrawnLeg draw={1} pop={1} foot={foot} />} />
        <Dog {...dogRun} mir={fallen > 0.5} look={fallen > 0.5 ? [0.9, 0.35] : [0.4, 0.6]} open={0.95} tongue={1} lick={lk * lick} mouth={1} ear={[tr < 0 ? 0.45 + 0.25 * Math.sin(ph * 2) : 0.12 + 0.1 * lick, tr < 0 ? 0.4 + 0.2 * Math.cos(ph * 2) : 0.1]} tail={0.45 * Math.sin(t * 24)} head={[0, 0, (tr < 0 ? 0.08 * Math.sin(ph) : 0.1 * Math.sin(t * 13) * lk)]} headAt={[0.1 * lk, 0.1 * lk + 0.02 * lick * lk, 0.05 * lk]} sq={1 - 0.2 * hit(he, 0.25)} pup={1.1} />
        <Puff a={he} at={[0.1, 0.05, 0.5]} s={1.2} n={14} life={0.8} color="#ffffff" />
        <group position={[0, 0.5, 0.2]}><Burst a={he} at={[0.05, 0, 0]} r={0.95} m={REDL} n={16} /></group>
        {tr < 0 && [0, 1, 2].map((i) => { const u = (a * 3 + i / 3) % 1; return <Puff key={i} a={u * 0.5} at={[-0.55 - 0.9 * u, 0.06, 0.4]} s={0.4} n={5} life={0.52} color="#ffffff" />; })}
      </Country>
    ),
  };
};

export const DrawScene: React.FC<{ t: number }> = ({ t }) => {
  setBoil(t);
  const s = shot(t);
  return (
    <>
      <CameraRig c={s.c} shake={s.shake} />
      <Exposure value={s.expo * 1.08} />
      {s.body}
      <Look bloom={s.bloom ?? 0.4} threshold={1} ao={1.2} aoRadius={0.3} focus={s.focus} range={s.range ?? 2} blur={s.blur ?? 1.6} />
    </>
  );
};
