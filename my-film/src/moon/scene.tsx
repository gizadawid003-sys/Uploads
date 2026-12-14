import * as THREE from "three";
import { CameraRig, Cam, Exposure, Fog, Sun } from "../core/rig";
import { CutawayEarth, GradientSky, Palm } from "../core/world";
import { Stars } from "../hop/props";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, lerp, lerpV, smooth, win } from "../kit";
import { EnvSky } from "../spin/scene";
import { SAND_Y, Sand, Seabed, Umbrella, DeckChair } from "../spin/world";
import { ECLIPSE, JUMP, NEAR, RAIN, RIP, Shot, shotAt } from "./timeline";
import { Fragments, MOON_D, RingBand, SkyMoon, SpaceMoon, TideSea } from "./world";

const cam = (p: V3, l: V3, f = 40): Cam => ({ ...kcam(p, l, f), far: 9000 });
const scam = (p: V3, l: V3, f = 40): Cam => ({ pos: p, look: l, fov: f, near: 0.005, far: 6000 });
const mixC = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k)).getHexString();
const norm = (v: V3): V3 => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const ease = (k: number) => smooth(clamp01(k));
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({ ...a, pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) });

/* ============================ sky geometry ============================ */
export const SUN: V3 = norm([0.35, 0.42, 0.84]);
const M_UP: V3 = norm([-0.1, 0.95, -0.3]);
export const ANG = Math.asin(1737 / 2137); // 54 degrees: the Moon's angular radius from 400 km
const slerp = (a: V3, b: V3, u: number): V3 => {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const th = A.angleTo(B);
  const s = Math.sin(th);
  const v = A.multiplyScalar(Math.sin((1 - u) * th) / s).add(B.multiplyScalar(Math.sin(u * th) / s));
  return [v.x, v.y, v.z];
};
const TH = new THREE.Vector3(...M_UP).angleTo(new THREE.Vector3(...SUN));
const U_E = 1 - ANG / TH; // u where the Moon's edge reaches the Sun
/** the Moon's direction during the lap shot: it slides across and swallows the Sun at ECLIPSE */
const lapDir = (t: number) => slerp(M_UP, SUN, U_E + (t - ECLIPSE) * 0.075);
const sepSun = (d: V3) => new THREE.Vector3(...d).angleTo(new THREE.Vector3(...SUN));

/* ============================ light ============================ */
type Env = { sunI: number; hemi: number; top: string; mid: string; bot: string; sunAmt: number; fog: string; fogD: number; exp: number; stars: number; haze: number };
const DAY: Env = { sunI: 2.9, hemi: 0.45, top: "#1f66d0", mid: "#79b6ea", bot: "#cfe6f4", sunAmt: 1, fog: "#bcd8ec", fogD: 0.00022, exp: 0.46, stars: 0, haze: 0.2 };
const ECL: Env = { sunI: 0, hemi: 0.1, top: "#04060d", mid: "#d06a2c", bot: "#2b2024", sunAmt: 0, fog: "#3a2a2a", fogD: 0.0004, exp: 1.15, stars: 1, haze: 0 };
const mixEnv = (a: Env, b: Env, k: number): Env => ({
  sunI: lerp(a.sunI, b.sunI, k),
  hemi: lerp(a.hemi, b.hemi, k),
  top: mixC(a.top, b.top, k),
  mid: mixC(a.mid, b.mid, k),
  bot: mixC(a.bot, b.bot, k),
  sunAmt: lerp(a.sunAmt, b.sunAmt, k),
  fog: mixC(a.fog, b.fog, k),
  fogD: lerp(a.fogD, b.fogD, k),
  exp: lerp(a.exp, b.exp, k),
  stars: lerp(a.stars, b.stars, k),
  haze: lerp(a.haze, b.haze, k),
});

/* ============================ shots ============================ */
type Pip = { at: V3; spin: number; lift?: number; walking?: boolean; pose?: Record<string, number> };
type ShotState = { view: "beach" | "space"; c: Cam; shake: number; env: Env; moonDir: V3; moonAng: number; pip: Pip | null; bulge: number; wallZ: number; wallH: number; ring: number; props: boolean };
const BASE = { view: "beach" as const, shake: 0, env: DAY, moonDir: M_UP, moonAng: ANG, bulge: 0, wallZ: 0, wallH: 0, ring: 0, props: true };

const jumpLift = (t: number) => {
  const k = (t - JUMP) / 1.5;
  return k > 0 && k < 1 ? 1.7 * 4 * k * (1 - k) : 0;
};

export const shotState = (id: Shot, t: number, k: number, local: number, half = false): ShotState => {
  switch (id) {
    case "drop": {
      // frame 0: the Moon is already huge and still falling in
      const fall = 1 - Math.pow(1 - clamp01((t - 0.15) / 1.1), 3);
      const c = camLerp(cam([0.9, 0.5, 5.6], [-0.3, 5.0, -4], 78), cam([0.7, 0.45, 4.8], [-0.25, 4.4, -4], 66), ease(clamp01((t - 0.3) / 2.6)));
      return { ...BASE, props: false, c, shake: 0.05 * smooth(clamp01((t - 0.2) / 0.3)) * (1 - clamp01((t - 0.5) / 1.2)), moonAng: lerp(0.2, ANG, fall), moonDir: norm([-0.1, 0.95 - 0.25 * (1 - fall), -0.3 - 0.45 * (1 - fall)]), pip: { at: [0, 0, 0], spin: Math.PI, pose: { lookY: 0.45, armsUp: 0.15 * smooth(clamp01((t - 0.5) / 0.4)), spread: 0.6 * smooth(clamp01((t - 0.5) / 0.4)) } } };
    }
    case "iss": {
      const c = camLerp(cam([7.5, 0.6, 10], [-3, 7, -18], 62), cam([6.2, 0.75, 8.2], [-2.6, 7.5, -18], 60), ease(k));
      return { ...BASE, c, pip: { at: [0, 0, 0], spin: Math.PI - 0.3, pose: { lookY: 0.4, armsUp: 0.0 } } };
    }
    case "jump": {
      const lift = jumpLift(t);
      const c = camLerp(cam([6.0, 0.8, 3.8], [0, 3.3, -0.4], 52), cam([5.4, 0.9, 3.4], [0, 3.6, -0.4], 54), ease(k));
      const air = lift > 0.02 ? 1 : 0;
      return { ...BASE, props: false, c, pip: { at: [0, 0, 0], spin: -Math.PI / 2 + 0.5, lift, pose: { armsUp: air * 0.9, spread: air * 0.3, mouth: 0.7 * air, lookY: 0.15, tuck: air * 0.3 } } };
    }
    case "lap": {
      const d = lapDir(t);
      const sep = sepSun(d);
      const dark = smooth(clamp01((ANG + 0.06 - sep) / 0.12));
      const c = camLerp(cam([-2.4, 0.5, -3.4], [1.2, 3.9, 5], 64), cam([-2.2, 0.55, -3.1], [1.3, 4.2, 5], 60), ease(k));
      return { ...BASE, c, env: mixEnv(DAY, ECL, dark), moonDir: d, pip: { at: [0.3, 0, 0.6], spin: 0.2, pose: { lookY: 0.55, lookX: 0.1, mouth: 0.4 * dark } } };
    }
    case "face": {
      const c = camLerp(cam([0.35, 0.95, 3.6], [0, 1.7, 0], 34), cam([0.25, 0.95, 3.1], [0, 1.6, 0], 34), ease(k));
      return { ...BASE, c, env: ECL, moonDir: lapDir(t), pip: { at: [0, 0, 0], spin: 0.05, pose: { lookY: 0.35, lookX: -0.1, mouth: 0.25, tilt: 0.08 } } };
    }
    case "tide": {
      const c = camLerp(cam([0.6, 1.1, 2.0], [0, 16, -400], 50), cam([0.4, 1.0, 0.6], [0, 20, -400], 46), ease(k));
      const rise = smooth(clamp01((local - 0.2) / 2.6));
      return { ...BASE, c, env: { ...DAY, fogD: 0.00012 }, moonDir: norm([0.05, 0.9, -0.5]), moonAng: 0.5, bulge: 420 * rise, pip: { at: [0.5, 0, 3.2], spin: Math.PI + 0.15, pose: { lookY: 0.15, spread: 0.4 * rise } } };
    }
    case "wall": {
      const pz = 1.5 + local * 4.2;
      const wallZ = lerp(-1300, -30, Math.pow(k, 1.6));
      const c = cam([1.1, 0.9, pz + 6.5 + local * 0.6], [-0.2, 5 + local * 2.5, pz - 30], 62);
      return { ...BASE, c, shake: 0.012 + 0.05 * k * k, env: { ...DAY, fogD: 0.0001, exp: 0.42 }, moonDir: norm([0.1, 0.9, -0.45]), moonAng: 0.5, bulge: 420, wallZ, wallH: 260, props: false, pip: { at: [0.2, 0, pz], spin: 0, walking: true, pose: { flail: 1, mouth: 0.9, spread: 0.3 } } };
    }
    case "space": {
      const c = camLerp(scam([3.4, 0.9, 3.6], [0.75, 0.0, 0.35], 40), scam([3.0, 0.7, 3.8], [0.8, 0.0, 0.3], 40), ease(k));
      return { ...BASE, view: "space", c, pip: null };
    }
    case "rip": {
      const m = moonPos();
      const px = -Math.sin(THETA0);
      const pz = Math.cos(THETA0);
      const ux = -Math.cos(THETA0);
      const uz = -Math.sin(THETA0);
      const look: V3 = [m[0] + ux * 0.02, -0.04, m[2] + uz * 0.02];
      const c = camLerp(scam([look[0] + px * 2.3 - ux * 0.2, 0.45, look[2] + pz * 2.1 - uz * 0.2], look, 40), scam([look[0] + px * 2.0 - ux * 0.15, 0.36, look[2] + pz * 1.8 - uz * 0.15], look, 40), ease(k));
      return { ...BASE, view: "space", c, shake: t > RIP ? 0.01 * Math.max(0, 1 - (t - RIP) / 0.9) : 0, pip: null };
    }
    case "ring": {
      const c = camLerp(scam([1.6, 0.9, 3.4], [0.2, -0.05, 0], 42), scam([0.7, 2.6, 4.6], [0, -0.2, 0], 40), ease(k));
      return { ...BASE, view: "space", c, ring: 1, pip: null };
    }
    case "rain":
    case "ask": {
      if (id === "ask" && !half) return shotState("rain", t, k, local);
      const c = camLerp(cam([1.4, 0.45, 3.8], [-0.4, 2.4, -6], half ? 70 : 66), cam([1.2, 0.42, 3.4], [-0.4, 2.6, -6], half ? 68 : 64), ease(k));
      const duck = t > RAIN && id === "rain" ? 1 : 0;
      return { ...BASE, c, moonDir: M_UP, moonAng: 0, ring: 1, pip: { at: [0, 0, 0], spin: Math.PI - 0.25, pose: { lookY: 0.45, armsUp: 0.8 * duck, mouth: 0.6, spread: 0.2 } } };
    }
  }
};
/** the "giant Moon" half of the final split */
export const moonHalf = (t: number, k: number): ShotState => {
  const c = camLerp(cam([1.2, 0.45, 4.6], [-0.3, 4.4, -4], 80), cam([1.0, 0.42, 4.2], [-0.3, 4.6, -4], 78), ease(k));
  return { ...BASE, c, pip: { at: [0, 0, 0], spin: Math.PI - 0.25, pose: { lookY: 0.45, spread: 0.3 } } };
};

const THETA0 = 0.42;
export const moonPos = (): V3 => [Math.cos(THETA0) * MOON_D, 0, Math.sin(THETA0) * MOON_D];

/* ============================ scene ============================ */
const shakeV = (t: number, a: number): V3 => [a * Math.sin(t * 61), a * Math.sin(t * 47 + 1), a * Math.sin(t * 53 + 2)];
const PALMS: { p: V3; h: number; lean: number; seed: number }[] = [
  { p: [-6.5, 0, 4.5], h: 7.6, lean: 0.25, seed: 1 },
  { p: [7.5, 0, 2.2], h: 8.2, lean: 0.3, seed: 2 },
  { p: [-12, 0, 9], h: 7, lean: 0.2, seed: 4 },
  { p: [13, 0, 7], h: 7.6, lean: 0.25, seed: 5 },
];
const SUN_SP: V3 = norm([0.45, 0.25, 1]);

export const MoonScene: React.FC<{ t: number; force?: "moon" | "ring" }> = ({ t, force }) => {
  const sh = shotAt(t);
  const s = force === "moon" ? moonHalf(t, sh.k) : force === "ring" ? shotState("ask", t, sh.k, sh.local, true) : shotState(sh.id, t, sh.k, sh.local);
  const c = s.c;
  const e = s.env;
  if (s.view === "space") return <Space t={t} s={s} id={sh.id} k={sh.k} />;
  const sunDir = SUN;
  return (
    <>
      <CameraRig c={c} shake={shakeV(t, s.shake)} />
      <Exposure value={e.exp} />
      <Fog color={e.fog} density={e.fogD} />
      <EnvSky sun={SUN} intensity={lerp(0.05, 0.4, 1 - e.stars)} />
      <GradientSky center={c.pos} top={e.top} mid={e.mid} bottom={e.bot} sunDir={sunDir} sunCol="#fff3e0" sunAmt={e.sunAmt} />
      {e.stars > 0.02 && <Stars count={3000} radius={3000} opacity={e.stars} seed={4} />}
      {s.moonAng > 0 && <SkyMoon center={c.pos} dir={s.moonDir} angR={s.moonAng} haze={e.haze} hazeCol={e.mid} shine={lerp(0.05, 0.16, e.stars)} />}
      {s.ring > 0 && (
        <group position={c.pos} scale={2000}>
          <RingBand op={s.ring} lit={lerp(1.15, 0.3, e.stars)} position={[0, -1, 0]} rotation={[-0.52, 0, 0]} />
        </group>
      )}
      <Sun target={[0, 0, 0]} dir={sunDir} size={30} dist={120} color="#fff3e0" intensity={e.sunI} />
      <hemisphereLight args={[mixC("#d6e8ff", "#5a3a50", e.stars), mixC("#c8b48a", "#1a1418", e.stars), e.hemi]} />
      <directionalLight position={[c.pos[0] - 4, c.pos[1] + 3, c.pos[2] + 6]} intensity={lerp(0.5, 0.0, e.stars)} color="#fff6ea" />
      {e.stars > 0.3 && <directionalLight position={[c.pos[0] + 6, c.pos[1] + 1, c.pos[2] - 8]} intensity={1.4 * e.stars} color="#ff9a5a" />}
      {e.stars > 0.3 && <directionalLight position={[c.pos[0] - 3, c.pos[1] + 5, c.pos[2] + 4]} intensity={0.5 * e.stars} color="#7f9cff" />}
      <Sand frost={0} />
      <Seabed frost={0} />
      <TideSea t={t} bulgeH={s.bulge} wallZ={s.wallZ} wallH={s.wallH} />
      {PALMS.map((p, i) => (
        <Palm key={i} position={p.p} h={p.h} lean={p.lean} t={t} seed={p.seed} />
      ))}
      {s.props && <Umbrella position={[2.6, 0, 2.8]} />}
      {s.props && <DeckChair position={[3.6, 0, 3.9]} rot={-0.35} />}
      {s.pip && <Actor t={t} a={{ who: "pip", at: [s.pip.at[0], SAND_Y(s.pip.at[0], s.pip.at[2]), s.pip.at[2]], spin: s.pip.spin, lift: s.pip.lift, walking: s.pip.walking, pose: s.pip.pose }} />}
    </>
  );
};

const Space: React.FC<{ t: number; s: ShotState; id: Shot; k: number }> = ({ t, s, id, k }) => {
  const m = moonPos();
  const crack = id === "rip" ? smooth(win(t, NEAR + 0.6, RIP)) : 0;
  const stretch = id === "rip" ? 0.14 * smooth(win(t, NEAR, RIP)) : 0;
  const burst = id === "rip" ? win(t, RIP, RIP + 0.8) : id === "ring" ? 1 : 0;
  const spread = id === "ring" ? smooth(clamp01(k * 1.15)) : 0;
  const whole = id === "space" || (id === "rip" && t < RIP);
  return (
    <>
      <CameraRig c={s.c} shake={shakeV(t, s.shake)} />
      <Exposure value={0.75} />
      <color attach="background" args={["#010206"]} />
      <Stars count={4000} radius={1500} opacity={1} seed={9} />
      <ambientLight intensity={0.05} />
      <directionalLight position={[SUN_SP[0] * 50, SUN_SP[1] * 50, SUN_SP[2] * 50]} intensity={3.2} color="#fff4e6" />
      <CutawayEarth position={[0, 0, 0]} heat={1} t={t} spin={t * 0.05 + 2.2} cut={0} tilt={0.2} />
      {whole && <SpaceMoon position={m} crack={crack} stretch={stretch} spin={0.6} />}
      {!whole && <Fragments burst={burst} spread={spread} theta0={THETA0} t={t} />}
      {id === "ring" && <RingBand op={smooth(win(k, 0.35, 1))} lit={1.1} rotation={[-Math.PI / 2, 0, 0]} />}
      {id === "rip" && t >= RIP && t < RIP + 0.6 && <pointLight position={m} intensity={30 * (1 - (t - RIP) / 0.6)} distance={3} color="#ffb070" />}
    </>
  );
};
