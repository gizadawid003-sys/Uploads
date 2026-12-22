import * as THREE from "three";
import { CameraRig, Cam, Exposure, Sun } from "../core/rig";
import { Airliner, Cloud } from "../hop/props";
import { Tower } from "../crowd/world";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, easeOut, lerp, lerpV, smooth, win } from "../kit";
import { Air, Bld, Deck, Land, Town, makeTown } from "../kit/land";
import { CITY1, CITY2, DUR, FALLOUT, MORE, ORBIT, PIN, PLANET, POP, RIDE1, RIDE2, diam } from "./timeline";
import { Bubble, Everest, GOO, Mess, Pin, Shreds, Street } from "./world";

const P = 0.78;
const SUN: V3 = [-0.55, 0.62, 0.42];
const HAZE = "#c9e4f8";
const ZEN = "#1c6fd8";
const TOWN = makeTown({ r0: 78, r1: 1850, core: [-330, -620], tall: 250, seed: 3 });

const FH = new THREE.Vector3(0.9, 0, 0.42).normalize(); // the way Pip blows
const TG = new THREE.Vector3(-FH.z, 0, FH.x); // sideways, towards the camera
export const geom = (t: number) => {
  const r = diam(t) / 2;
  const phi = lerp(0, 0.95, smooth(win(t, 2.9, 4.9)));
  const cy = Math.max(0.56, r);
  const q: V3 = [0, cy + r * Math.sin(phi), 0];
  const c: V3 = [FH.x * r * Math.cos(phi), cy, FH.z * r * Math.cos(phi)];
  return { r, phi, q, c };
};
const add = (a: V3, k1: number, b: THREE.Vector3, k2: number, d: THREE.Vector3, y: number): V3 => [a[0] + b.x * k1 + d.x * k2, a[1] + y, a[2] + b.z * k1 + d.z * k2];
const sub = (a: V3, o: V3): V3 => [a[0] - o[0], a[1] - o[1], a[2] - o[2]];

/** Pip, stuck by the lips */
const Stuck: React.FC<{ t: number; phi: number; ground: boolean; fear: number }> = ({ t, phi, ground, fear }) => {
  const swing = ground ? 0 : 1;
  const yaw = Math.atan2(FH.x, FH.z) - 0.85 * swing;
  const pitch = phi * 0.5 + 0.1 * Math.sin(t * 5) * swing;
  return (
    <group rotation={[0, yaw, 0]}>
      <group rotation={[pitch, 0, 0.12 * Math.sin(t * 4.1) * swing]}>
        <mesh position={[0, 0, -0.01]} rotation={[Math.PI / 2, 0, 0]} material={GOO} scale={lerp(0.55, 1, win(t, 0.5, 2))}>
          <cylinderGeometry args={[0.07, 0.045, 0.1, 20]} />
        </mesh>
        <Actor t={t} a={{ who: "pip", at: [0, -0.56, -0.33], spin: 0, scale: P, pose: { fear, mouth: 0.1, spread: 0.75 * swing, flail: swing, pedal: swing, tuck: 0.2 * swing, phase: t * 26, flutter: swing, squash: 1 + 0.05 * Math.sin(t * Math.PI * 2), lookX: 0.35 - 0.7 * swing * clamp01(Math.sin(t * 2.2)), lookY: ground ? 0 : -0.7, armsUp: 0 } }} />
      </group>
    </group>
  );
};
const Lights: React.FC<{ target: V3; size: number; dist: number; k?: number }> = ({ target, size, dist, k = 1 }) => (
  <>
    <hemisphereLight args={["#dcecff", "#7d8a4f", 0.75 * k + 0.12]} />
    <Sun target={target} dir={SUN} size={size} dist={dist} color="#fff0d2" intensity={3.6} />
    <directionalLight position={[4, 2, -3]} intensity={0.8} color="#ff9fd0" />
  </>
);

/* gum flattens whatever is under it */
const crush = (c: V3, r: number) => (b: Bld) => {
  const d2 = (b.x - c[0]) ** 2 + (b.z - c[2]) ** 2;
  if (d2 >= r * r) return {};
  const y = c[1] - Math.sqrt(r * r - d2);
  return { sy: Math.min(1, Math.max(0.04, y / b.h)) };
};

const camAt = (t: number, g: ReturnType<typeof geom>): Cam => {
  const { r, q, c } = g;
  if (t < RIDE1) {
    // one unbroken pull-back, always a little behind the bubble
    const d = 2 * r;
    const D = 1.42 + 3.3 * d;
    const mid: V3 = [lerp(q[0], c[0], 0.62) - 0.06 + d * 0.12, lerp(0.56, q[1] * 0.62, smooth(win(t, 2.4, 4.6))) + 0.03, lerp(q[2], c[2], 0.5)];
    return { ...kcam([mid[0] + D * lerp(0.2, -0.5, smooth(win(t, 2.6, 4.7))), mid[1] + D * (0.03 + 0.05 * win(t, 1, 4)), mid[2] + D], [mid[0], mid[1] - 0.02 * D, mid[2]], 40), near: 0.05, far: 9e5 };
  }
  if (t < CITY1 || (t >= RIDE2 && t < CITY2) || (t >= ORBIT && t < PIN)) {
    const k = t < CITY1 ? win(t, RIDE1, CITY1) : t < CITY2 ? win(t, RIDE2, CITY2) : win(t, ORBIT, PIN);
    const orb = t >= ORBIT ? 1 : 0;
    const a = add(q, 0.42 + 0.2 * k, FH, 2.3 - 0.3 * k, TG, lerp(0.82, 0.5, orb) + 0.1 * k);
    const l = add(q, 0.02, FH, 0, TG, lerp(-0.12, 0.05, orb));
    return { ...kcam(a, l, 54), near: 0.08, far: 4e6 };
  }
  // wide: the bubble keeps its size on screen, the world shrinks
  const d = 2 * r;
  const D = d * (t < CITY2 ? 3.5 : t < PLANET ? 3.3 : 3.2);
  const el = t < CITY2 ? 0.2 : t < PLANET ? 0.24 : 0.3;
  const az = t < CITY2 ? -0.25 : t < PLANET ? lerp(-0.1, 0.12, win(t, CITY2, PLANET)) : 0.1;
  const off = t < CITY2 ? 0.02 : t < PLANET ? 0.2 * smooth(win(t, 12.3, 12.9)) : 0.3 * smooth(win(t, 16.0, 16.5)) * (1 - smooth(win(t, 17.1, 17.6)));
  const look: V3 = [c[0] + d * off, c[1] + d * 0.05, c[2]];
  return { ...kcam([look[0] + D * Math.sin(az), c[1] + D * el, look[2] + D * Math.cos(az)], look, 44), near: d * 0.12, far: Math.max(6e6, d * 60) };
};

/** an airliner crossing close to the lens, so the quiet stretch has something moving in it */
const Passer: React.FC<{ t: number; c: Cam }> = ({ t, c }) => {
  const f: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const q = Math.hypot(...f) * 0.22;
  const n = Math.hypot(f[0], f[2]);
  const r: V3 = [-f[2] / n, 0, f[0] / n];
  const k = win(t, 14.2, PLANET);
  const s = lerp(-0.42, 0.42, k) * q;
  const m = q / Math.hypot(...f);
  return (
    <group position={[c.pos[0] + f[0] * m + r[0] * s, c.pos[1] + f[1] * m + q * (0.02 + 0.05 * k), c.pos[2] + f[2] * m + r[2] * s]} rotation={[0.28, 0.25, 0.07]}>
      <Airliner position={[0, 0, 0]} s={q * 0.016} />
    </group>
  );
};

const World: React.FC<{ t: number; c: Cam; o: V3; g: ReturnType<typeof geom>; children?: React.ReactNode }> = ({ t, c, o, g, children }) => {
  const alt = Math.max(0, c.pos[1] + o[1]);
  const near = alt < 60;
  const ride = o[1] !== 0;
  const den = alt < 400 ? 0.00022 : alt < 4000 ? 0.000035 : alt < 20000 ? 0.000009 : 0.0000011;
  const sz = ride ? 5 : near ? Math.max(4, g.r * 3.4) : g.r * 4;
  const mid: V3 = ride ? [0, 0, 0] : [g.c[0], g.c[1] * 0.6, g.c[2]];
  return (
    <>
      <Air sun={SUN} alt={alt} zenith={ZEN} horizon={HAZE} cloud={alt < 1500 ? 0.9 : 0} t={t} env={lerp(0.62, 0.3, clamp01(alt / 60000))} />
      <Lights target={mid} size={sz} dist={Math.max(60, sz * 5)} k={1 - clamp01(alt / 50000)} />
      <group position={[-o[0], -o[1], -o[2]]}>
        <Land haze={HAZE} density={den} />
        {alt < 300 && <Street />}
        {alt > 1500 && <Deck y={1900} t={t} cover={0.42} hole={Math.max(1500, g.r * 1.1)} opacity={smooth(win(alt, 1500, 3500))} />}
        {alt < 30000 && <Town list={TOWN} haze={HAZE} density={den} at={crush(g.c, g.r)} />}
        {!ride && t > CITY2 && t < PLANET && <Tower position={[g.c[0] + Math.max(620, g.r * 1.25), 0, g.c[2] + 60]} rise={easeOut(win(t, 12.35, 12.75))} />}
        {!ride && t > PLANET - 0.3 && t < ORBIT && <Everest at={[g.c[0] + 9800, -500, g.c[2] - 900]} rise={easeOut(win(t, 16.1, 16.5))} />}
        {t > 14.2 && t < PLANET && <Passer t={t} c={c} />}
        {children}
        <Bubble at={g.c} r={g.r} t={t} thin={0.9 * smooth(win(t, 6.5, 11))} wob={ride ? 0 : 0.012} />
      </group>
    </>
  );
};
const POPPING = 0.45;

export const GumScene: React.FC<{ t: number }> = ({ t }) => {
  const g = geom(t);
  let c: Cam;
  let shake: V3 = [0, 0, 0];
  let body: React.ReactNode;
  let expo = 0.92;
  const pump = Math.exp(-((t % 1) * 9));
  if (t < PIN) {
    const abs = camAt(t, g);
    const ride = (t >= RIDE1 && t < CITY1) || (t >= RIDE2 && t < CITY2) || t >= ORBIT;
    const o: V3 = ride ? g.q : [0, 0, 0];
    c = { ...abs, pos: sub(abs.pos, o), look: sub(abs.look, o) };
    if (t > 1) shake = [0.012 * pump * Math.sin(t * 60) * (ride ? 1 : Math.max(0.6, g.r * 0.8)), 0.012 * pump * Math.cos(t * 51) * (ride ? 1 : Math.max(0.6, g.r * 0.8)), 0];
    const ground = t < 3.1;
    const small = g.r < 700;
    body = (
      <World t={t} c={c} o={o} g={g}>
        {small || ride ? (
          <group position={g.q}>
            <Stuck t={t} phi={g.phi} ground={ground} fear={t < 1.15 ? 0 : 0.9} />
          </group>
        ) : null}
        {t < CITY1 && <Actor t={t} a={{ who: "lemon", at: [-1.0, 0, -0.75], spin: 0.55, scale: P * 0.95, held: <Pin />, pose: { armsUp: t > RIDE1 ? 0.8 : 0.35, mouth: 0.6, lookX: 0.6, lookY: clamp01((t - 2.5) / 2), blink: 0.25 } }} />}
        {ride && t < CITY2 && t > RIDE2 && [0, 1, 2, 3].map((i) => <Cloud key={i} position={[-60 + i * 45, g.q[1] - 20 + i * 9 - 60 * win(t, RIDE2, CITY2), -120 - i * 25]} s={7} seed={i + 2} opacity={0.75} />)}
      </World>
    );
  } else if (t < POP) {
    // the ground: Lemon, a pin, and a wall of gum that goes all the way up
    const k = win(t, PIN, POP);
    const poke = smooth(win(t, POP - 0.42, POP - 0.02));
    c = { ...kcam([0.95 - 0.25 * k, 0.5, 2.5 - 0.35 * k], [-0.12, 0.6, 0], 44), near: 0.05, far: 9e5 };
    const wall = 60;
    body = (
      <>
        <Air sun={SUN} zenith={ZEN} horizon={HAZE} cloud={0.9} t={t} env={0.62} />
        <Lights target={[0, 0.5, 0]} size={5} dist={60} />
        <Land haze={HAZE} density={0.00022} />
        <Street />
        <Town list={TOWN} haze={HAZE} density={0.00022} />
        <pointLight position={[1.2, 1.6, 2.4]} intensity={7} distance={9} color="#fff2dc" />
        <Bubble at={[-0.93 - wall * 0.985, wall * 0.17, -2]} r={wall} t={t} thin={0.04} wob={0.0004} shadow={false} />
        <Actor t={t} a={{ who: "lemon", at: [0.16 - 0.2 * poke, 0, 0], spin: lerp(0.1, -0.3, poke), scale: P * 0.95, held: <group rotation={[0, 0, 1.45]}><Pin /></group>, pose: { mouth: 0.95, blink: 0.42 - 0.3 * poke, spread: 0.25 + 0.4 * poke, lookX: lerp(0.6, -0.8, poke), squash: 1 + 0.03 * Math.sin(t * 22), tilt: 0.1 } }} />
      </>
    );
  } else if (t < FALLOUT) {
    const a = win(t, POP, POP + POPPING);
    const e = easeOut(a);
    const gg = geom(20.4);
    c = { ...kcam([gg.c[0], 9.5e4, gg.c[2] + 3.1e5], [gg.c[0], 3.6e4, gg.c[2]], 44), near: 2e4, far: 6e6 };
    shake = [2600 * Math.sin(t * 70) * (1 - a), 2600 * Math.cos(t * 61) * (1 - a), 0];
    body = (
      <>
        <Air sun={SUN} alt={9.5e4} zenith={ZEN} horizon={HAZE} env={0.4} />
        <Lights target={gg.c} size={2.4e5} dist={6e5} k={0.2} />
        <Land haze={HAZE} density={0.0000011} town={0} />
        <Deck y={1900} t={t} cover={0.42} />
        <Shreds a={e} r={gg.r} at={gg.c} />
      </>
    );
  } else {
    // everything is pink. Lemon wants another go.
    const a = t - FALLOUT;
    const k = win(t, FALLOUT, DUR);
    c = kcam(lerpV([0.35, 0.95, 4.9], [0.42, 0.72, 3.3], smooth(k)), [0.1, lerp(0.75, 0.55, k), 0], 40);
    const ask = smooth(win(t, MORE - 0.15, MORE + 0.15));
    const talk = t > MORE && t < MORE + 0.9 ? 0.4 + 0.5 * Math.abs(Math.sin(t * 16)) : 0.3;
    expo = 0.95;
    body = (
      <>
        <Air sun={SUN} zenith={ZEN} horizon={HAZE} cloud={0.9} t={t} env={0.62} />
        <Lights target={[0, 0.5, 0]} size={12} dist={60} />
        <Land haze={HAZE} density={0.00022} />
        <Street goo={1} />
        <Town list={TOWN} haze={HAZE} density={0.00022} />
        <Mess t={a} />
        <group position={[-0.42, 0, 0]}>
          <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: lerp(0.05, 0.75, ask), scale: P, lift: 0.5 * Math.max(0, 0.3 - a) * 6, pose: { squash: 1 - 0.3 * Math.exp(-Math.max(0, a - 0.3) * 6) * (a > 0.3 ? 1 : 0), mouth: 0.05, blink: a > 0.35 ? 0.5 : 0.9, lookX: 0.8 * ask, tired: 0 }, fx: { bodyColor: "#ff5aa6" } }} />
          <mesh material={GOO} position={[0, 0.9, 0]} scale={[0.27, 0.1, 0.26]} castShadow>
            <sphereGeometry args={[1, 30, 20]} />
          </mesh>
          {[-0.24, -0.1, 0.16, 0.27].map((x, i) => (
            <mesh key={x} material={GOO} position={[x, 0.72 - 0.1 * (i % 2), 0.24]} scale={[0.035, 0.12 + 0.05 * (i % 2), 0.03]}>
              <sphereGeometry args={[1, 14, 12]} />
            </mesh>
          ))}
          {/* and he's off again: this is frame 0 */}
          {t > DUR - 0.5 && <Bubble at={[0.24, 0.56, 0.27]} r={0.005 + 0.045 * easeOut(win(t, DUR - 0.5, DUR))} t={t} thin={0} />}
        </group>
        <Actor t={t} a={{ who: "lemon", at: [0.56, 0, 0.05], spin: -0.5, scale: P * 0.95, pose: { mouth: talk, spread: 0.2, armsUp: 0.25 * ask, wave: 0, lookX: -0.8, tilt: 0.1 * ask, blink: 0.1 } }} />
        <mesh material={GOO} position={[0.6, 0.84, 0.02]} scale={[0.2, 0.06, 0.2]} rotation={[0, 0, -0.2]} castShadow>
          <sphereGeometry args={[1, 24, 16]} />
        </mesh>
      </>
    );
  }
  return (
    <>
      <CameraRig c={c} shake={shake} />
      <Exposure value={expo} />
      {body}
    </>
  );
};
