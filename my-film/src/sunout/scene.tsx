import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { CameraRig, Cam, Exposure, Fog, Sun } from "../core/rig";
import { CutawayEarth, GradientSky, HillTree, SunGlow } from "../core/world";
import { Sandwich } from "../dino/creatures";
import { Stars } from "../hop/props";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, lerp, lerpV, smooth } from "../kit";
import { Snow } from "../shrink/objects";
import { EnvSky } from "../spin/scene";
import { Basket, Blanket, Lawn } from "../ants/world";
import { DARK, HUG, LIGHTS, Shot, YEAR, shotAt } from "./timeline";
import { SwimFish, Dashes, DarkableMoon, Frost, LightRing, MarineSnow, OrbitRing, SeaFloor, SpaceSun, Vent } from "./world";

const cam = (p: V3, l: V3, f = 40): Cam => ({ ...kcam(p, l, f), far: 9000 });
const ease = (k: number) => smooth(clamp01(k));
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({ ...a, pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) });
const shakeV = (t: number, a: number): V3 => [a * Math.sin(t * 61), a * Math.sin(t * 47 + 1), a * Math.sin(t * 53 + 2)];

const NoEnv: React.FC = () => {
  const scene = useThree((x) => x.scene);
  useLayoutEffect(() => {
    scene.environment = null;
  });
  return null;
};

export const PIP_S = 0.78;
const PIP_AT: V3 = [-0.22, 0, 0.15];
const LEM_AT: V3 = [0.38, 0, -0.1];
const SUN_DIR: V3 = [0.45, 0.75, 0.5];
const CREEPY_SUN: V3 = [-0.14, 0.38, -0.92];
const TREES: V3[] = [[-6, 0, -7], [5.5, 0, -8], [-10, 0, 2], [9, 0, 1], [-3, 0, -14], [12, 0, -13], [-15, 0, -10], [2, 0, -20]];

export const SunoutScene: React.FC<{ t: number }> = ({ t }) => {
  const { id, k, local } = shotAt(t);
  if (id === "light") return <SpaceLight t={t} k={k} local={local} />;
  if (id === "fly") return <SpaceFly t={t} k={k} />;
  if (id === "vents") return <Deep t={t} k={k} />;
  return <Picnic t={t} id={id} k={k} local={local} />;
};

/* ============================ the park, by day or by night ============================ */
const Park: React.FC<{ c: Cam; night: number; frost: number; t: number; skySun?: V3 }> = ({ c, night, frost, t, skySun = SUN_DIR }) => {
  if (night < 0.5) {
    return (
      <>
        <Exposure value={0.5} />
        <Fog color="#c4dcef" density={0.006} />
        <EnvSky sun={SUN_DIR} intensity={0.4} />
        <GradientSky center={c.pos} top="#2a6fd0" mid="#8cc0ec" bottom="#d3e7f4" sunDir={skySun} sunCol="#fff3e0" sunAmt={1} />
        {skySun !== SUN_DIR && <SunGlow position={[c.pos[0] + skySun[0] * 300, c.pos[1] + skySun[1] * 300, c.pos[2] + skySun[2] * 300]} size={90} />}
        <Sun target={[0, 0, 0]} dir={SUN_DIR} size={10} dist={60} color="#fff3e0" intensity={2.6} />
        <hemisphereLight args={["#d6e8ff", "#5a7a3a", 0.55]} />
        <Lawn />
        {TREES.map((p, i) => (
          <HillTree key={i} position={p} s={1.2 + (i % 3) * 0.25} seed={i + 2} />
        ))}
      </>
    );
  }
  // no Sun: starlight only (a cold blue key so we can still read faces)
  return (
    <>
      <NoEnv />
      <Exposure value={0.85} />
      <Fog color="#03060e" density={0.03} />
      <GradientSky center={c.pos} top="#000206" mid="#03070f" bottom="#060b16" />
      <Stars count={3500} radius={2500} opacity={1} seed={11} />
      <Sun target={[0, 0, 0]} dir={[-0.35, 0.8, 0.7]} size={10} dist={60} color="#e4eaff" intensity={1.2 + 0.3 * frost} />
      <hemisphereLight args={["#56658a", "#0a0c12", 0.45 + 0.25 * frost]} />
      <Lawn />
      <Frost amt={frost} />
      {TREES.map((p, i) => (
        <HillTree key={i} position={p} s={1.2 + (i % 3) * 0.25} seed={i + 2} />
      ))}
      <Snow t={t} center={[0, 0, 0.4]} size={2.2} amount={frost} />
    </>
  );
};

type Who = { at: V3; spin: number; pose: Record<string, number>; lift?: number; rot?: V3; fx?: Record<string, number>; held?: boolean };

const Picnic: React.FC<{ t: number; id: Shot; k: number; local: number }> = ({ t, id, k, local }) => {
  let c: Cam;
  let night = 1;
  let frost = 0;
  let shake = 0;
  let moonLit = -1;
  let warm = 0;
  const chew = (s = 1) => 0.15 + 0.35 * s * Math.abs(Math.sin(t * 9));
  let pip: Who = { at: PIP_AT, spin: 0.3, pose: {}, held: true };
  let lem: Who | null = { at: LEM_AT, spin: -0.4, pose: {} };

  if (id === "frozen") {
    // frame 0, the flash-forward: a frozen dark world, Pip iced and shaking
    frost = 1;
    const sh = 0.012 * Math.sin(t * 70);
    pip = { at: [PIP_AT[0] + sh, 0, PIP_AT[2]], spin: 0.25, held: false, fx: { cold: 0.35 }, pose: { fear: 1, mouth: 0.7, cover: 0.5, tuck: 0.2, lookY: 0.15, lookX: 0.1, tilt: 0.05 * Math.sin(t * 40) } };
    lem = { at: [LEM_AT[0] - 0.05 - sh, 0, LEM_AT[2]], spin: -0.35, fx: { cold: 0.35 }, pose: { fear: 0.9, mouth: 0.6, tuck: 0.25, lookX: -0.3, spread: 0.2 } };
    c = camLerp(cam([0.45, 0.95, 2.6], [0.05, 0.62, 0], 46), cam([0.15, 0.85, 1.9], [0.0, 0.64, 0.05], 46), ease(local / 1.4));
  } else if (id === "sunny" || id === "normal" || id === "creepy") {
    night = 0;
    if (id === "creepy") {
      // the loop: a normal sunny day... Pip slowly looks up at the Sun
      const look = ease((local - 0.8) / 1.2);
      pip = { at: PIP_AT, spin: 0.3 + 0.2 * look, held: true, pose: { mouth: lerp(chew(), 0.1, look), lookY: 0.6 * look, lookX: 0.1, fear: look > 0.6 ? (look - 0.6) * 1.5 : 0 } };
      lem = { at: LEM_AT, spin: -0.4, pose: { mouth: 0.25, lookX: -0.2, wave: 0.3, wavePhase: t * 3 } };
      c = camLerp(cam([0.6, 0.78, 2.2], [0.08, 0.6, 0], 44), cam([0.3, 0.5, 2.0], [-0.6, 4.2, -4], 50), ease((local - 1.6) / 1.4));
    } else {
      pip = { at: PIP_AT, spin: 0.35, held: true, pose: { mouth: chew(), lookX: 0.15, lookY: 0.05, tilt: 0.05 * Math.sin(t * 2) } };
      lem = { at: LEM_AT, spin: -0.4, pose: { mouth: 0.3, wave: 0.8, wavePhase: t * 4, lookX: -0.2 } };
      c = id === "sunny" ? camLerp(cam([0.75, 0.85, 2.6], [0.08, 0.58, 0], 44), cam([0.6, 0.78, 2.2], [0.08, 0.6, 0], 44), ease(k)) : camLerp(cam([-0.5, 0.8, 2.4], [0.05, 0.58, 0], 44), cam([-0.4, 0.78, 2.15], [0.05, 0.6, 0], 44), ease(k));
    }
  } else if (id === "lovely") {
    night = 0;
    lem = { at: LEM_AT, spin: -0.2, pose: { mouth: 0.25 + 0.3 * Math.abs(Math.sin(t * 10)), blink: 0.45, tilt: -0.1, lookX: -0.1, lookY: 0.3, wave: 0.4, wavePhase: t * 3 } };
    pip = { at: PIP_AT, spin: 0.5, held: true, pose: { mouth: chew(0.6), lookX: 0.3 } };
    c = camLerp(cam([0.95, 0.74, 1.85], [0.36, 0.6, -0.1], 40), cam([0.9, 0.72, 1.65], [0.37, 0.61, -0.1], 40), ease(k));
  } else if (id === "out") {
    // lights out: the day snaps to black
    const off = t >= LIGHTS;
    night = off ? 1 : 0;
    const a = t - LIGHTS;
    shake = off && a < 0.4 ? 0.02 * (1 - a / 0.4) : 0;
    pip = off
      ? { at: PIP_AT, spin: 0.3, held: true, pose: { fear: 1, mouth: 1, spread: 0.8, armsUp: 0.5, lookY: 0.4, lookX: 0.1 } }
      : { at: PIP_AT, spin: 0.35, held: true, pose: { mouth: chew(), lookX: 0.15 } };
    lem = off ? { at: LEM_AT, spin: -0.4, pose: { fear: 1, mouth: 0.9, cover: 0.7, lookY: 0.4, lookX: -0.2 } } : { at: LEM_AT, spin: -0.4, pose: { mouth: 0.25, lookX: -0.2 } };
    c = camLerp(cam([0.25, 0.85, 2.7], [0.08, 0.58, 0], 46), cam([0.25, 0.82, 2.4], [0.08, 0.6, 0], 46), ease(k));
  } else if (id === "moon") {
    // looking up past them: the Moon switches off too
    moonLit = t < DARK - 0.02 ? 1 : Math.max(0, 1 - (t - DARK + 0.02) / 0.12);
    pip = { at: PIP_AT, spin: 0.15, held: true, pose: { fear: 1, mouth: 0.8, lookY: 0.75, lookX: 0.15 } };
    lem = { at: LEM_AT, spin: -0.2, pose: { fear: moonLit < 0.5 ? 1 : 0.6, mouth: moonLit < 0.5 ? 1 : 0.4, lookY: 0.75, lookX: -0.1, spread: moonLit < 0.5 ? 0.7 : 0 } };
    c = camLerp(cam([0.15, 0.35, 2.4], [0.08, 1.15, -0.6], 58), cam([0.15, 0.33, 2.25], [0.08, 1.2, -0.6], 58), ease(k));
  } else if (id === "cold") {
    // a week, then a year: frost creeps in, they turn to ice
    frost = clamp01(k * 1.4);
    const cold = 0.4 * clamp01(k * 1.3);
    const sh = 0.01 * cold * Math.sin(t * 70);
    const yr = t > YEAR ? 1 : 0;
    pip = { at: [PIP_AT[0] + sh, 0, PIP_AT[2]], spin: 0.3, held: true, fx: { cold }, pose: { fear: 0.5 + cold, mouth: 0.5 + 0.3 * yr, tuck: 0.1 + 0.15 * cold, cover: 0.3 * yr, lookX: 0.2 } };
    lem = { at: [LEM_AT[0] - sh, 0, LEM_AT[2]], spin: -0.4, fx: { cold }, pose: { fear: 0.4 + 1.2 * cold, mouth: 0.4 + 0.4 * yr, tuck: 0.1 + 0.2 * cold, lookX: -0.3 } };
    c = camLerp(cam([0.2, 0.95, 2.9], [0.08, 0.55, 0], 46), cam([0.18, 0.82, 2.2], [0.08, 0.6, 0], 46), ease(k));
  } else {
    // "hug": Lemon shuffles over; they huddle, eyes shut, a little warmth between them
    frost = 1;
    const go = ease((t - HUG + 0.6) / 0.6);
    const mid: V3 = [0.08, 0, 0.02];
    warm = ease((t - HUG) / 0.8);
    const sh = 0.008 * (1 - warm) * Math.sin(t * 70);
    pip = { at: lerpV(PIP_AT, [mid[0] - 0.21 + sh, 0, mid[2] + 0.05], go), spin: lerp(0.3, 0.9, go), held: false, fx: { cold: 0.4 - 0.3 * warm }, rot: [0, 0, -0.12 * go], pose: { fear: 1 - go, mouth: lerp(0.7, 0.35, go), blink: lerp(0, 0.9, warm), spread: 0.4 * go, tuck: 0.15 } };
    lem = { at: lerpV(LEM_AT, [mid[0] + 0.21 - sh, 0, mid[2] - 0.02], go), spin: lerp(-0.4, -0.9, go), fx: { cold: 0.4 - 0.3 * warm }, rot: [0, 0, 0.12 * go], pose: { fear: 1 - go, mouth: lerp(0.6, 0.35, go), blink: lerp(0, 0.9, warm), spread: 0.4 * go, tuck: 0.15 } };
    c = camLerp(cam([0.1, 0.85, 2.5], [0.08, 0.56, 0], 44), cam([0.1, 0.78, 1.95], [0.08, 0.58, 0], 44), ease(k));
  }

  return (
    <>
      <CameraRig c={c} shake={shakeV(t, shake)} />
      <Park c={c} night={night} frost={frost} t={t} skySun={id === "creepy" ? CREEPY_SUN : SUN_DIR} />
      <Blanket />
      <Basket position={[0.25, 0, -0.65]} />
      {moonLit >= 0 && <DarkableMoon position={[-0.5, 9, -16]} r={1.5} lit={moonLit} />}
      <group position={pip.at} rotation={pip.rot ?? [0, 0, 0]}>
        <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: pip.spin, lift: pip.lift, scale: PIP_S, pose: pip.pose, fx: pip.fx, held: pip.held ? <Sandwich s={1.3} bitten /> : undefined }} />
      </group>
      {lem && (
        <group position={lem.at} rotation={lem.rot ?? [0, 0, 0]}>
          <Actor t={t} a={{ who: "lemon", at: [0, 0, 0], spin: lem.spin, scale: PIP_S * 0.95, pose: lem.pose, fx: lem.fx }} />
        </group>
      )}
    </>
  );
};

/* ============================ space: the last light ============================ */
const SUN_AT: V3 = [-1.4, 2.2, -9];
const EARTH_AT: V3 = [0.6, -0.6, -12];
const SpaceLight: React.FC<{ t: number; k: number; local: number }> = ({ t, k, local }) => {
  // the Sun pops out of existence; its last light keeps flying towards Earth
  const pop = local < 0.3 ? 1 : Math.max(0, 1 - (local - 0.3) / 0.12);
  const dist = Math.hypot(EARTH_AT[0] - SUN_AT[0], EARTH_AT[1] - SUN_AT[1], EARTH_AT[2] - SUN_AT[2]);
  const ringR = local < 0.3 ? 0 : 1.0 + (dist - 1.0) * 0.75 * Math.pow(clamp01((local - 0.3) / 2.4), 0.8);
  const c = camLerp(cam([0, 0, 0], [0, 0, -10], 50), cam([0.15, -0.1, -0.8], [0.1, 0, -10], 50), ease(k));
  return (
    <>
      <NoEnv />
      <CameraRig c={c} />
      <Exposure value={0.9} />
      <Stars count={3000} radius={1200} opacity={1} seed={8} />
      <ambientLight intensity={0.08} />
      <directionalLight position={[SUN_AT[0] - EARTH_AT[0], SUN_AT[1] - EARTH_AT[1], SUN_AT[2] - EARTH_AT[2]]} intensity={3} color="#fff2d8" />
      <SpaceSun position={SUN_AT} r={1.0} on={pop} t={t} />
      {pop < 1 && local < 0.55 && <LightRing center={SUN_AT} r={1.0 + (local - 0.3) * 14} op={Math.max(0, 1 - (local - 0.3) / 0.25)} />}
      {ringR > 0 && <LightRing center={SUN_AT} r={ringR} op={0.95} />}
      <group position={EARTH_AT}>
        <CutawayEarth heat={1} t={t} spin={2.4 + t * 0.05} cut={0} tilt={0.3} s={0.9} />
      </group>
    </>
  );
};

/* ============================ space: Earth flies off ============================ */
const ORBIT = 12;
const SpaceFly: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  // top-down-ish: the empty orbit, and Earth leaving it along the tangent
  const a0 = -0.35;
  const start: V3 = [ORBIT * Math.cos(a0), 0, ORBIT * Math.sin(a0)];
  const tan: V3 = [-Math.sin(a0), 0, Math.cos(a0)];
  const d = lerp(-1.2, 9, ease(k * 1.05));
  const e: V3 = [start[0] + tan[0] * d, 0, start[2] + tan[2] * d];
  const end: V3 = [start[0] + tan[0] * 40, 0, start[2] + tan[2] * 40];
  const c = cam([e[0] + 3.0, 5.0, e[2] - 4.5], [e[0] + tan[0] * 0.5, -1.0, e[2] + tan[2] * 0.5], 50);
  return (
    <>
      <NoEnv />
      <CameraRig c={c} />
      <Exposure value={0.9} />
      <Stars count={3500} radius={1200} opacity={1} seed={3} />
      <ambientLight intensity={0.25} color="#8fa8ff" />
      <directionalLight position={[3, 5, -4.5]} intensity={1.4} color="#9fb8ff" />
      <OrbitRing r={ORBIT} op={0.55} />
      <Dashes a={start} b={end} n={22} w={0.12} op={0.85} />
      {/* where the Sun was */}
      <mesh>
        <sphereGeometry args={[0.6, 24, 16]} />
        <meshBasicMaterial color="#05070c" />
      </mesh>
      <group position={e}>
        <CutawayEarth heat={1} t={t} spin={2.4 + t * 0.3} cut={0} tilt={0.3} s={0.9} />
      </group>
    </>
  );
};

/* ============================ the deep sea ============================ */
const Deep: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const c = camLerp(cam([0.6, 1.7, 4.4], [0, 1.25, 0], 46), cam([0.3, 1.45, 3.2], [0, 1.25, 0], 46), ease(k));
  return (
    <>
      <NoEnv />
      <CameraRig c={c} />
      <Exposure value={0.8} />
      <Fog color="#031820" density={0.12} />
      <color attach="background" args={["#021016"]} />
      <hemisphereLight args={["#2a6a80", "#0a0806", 0.5]} />
      <spotLight position={[1.5, 5, 4]} angle={0.6} penumbra={0.8} intensity={60} color="#bfe8ff" distance={16} />
      <SeaFloor />
      <Vent position={[0, 0, 0]} h={1.5} t={t} seed={1} />
      <Vent position={[-2.2, 0, -2]} h={2.4} t={t + 3} seed={4} worms={18} />
      <Vent position={[2.4, 0, -2.8]} h={1.9} t={t + 6} seed={7} worms={14} />
      <MarineSnow t={t} center={c.pos} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <SwimFish key={i} s={1.6} position={[((t * (0.35 + 0.08 * i) + i * 1.7) % 6) - 3, 0.9 + 0.35 * i, -0.6 - 0.5 * (i % 3) + 0.3 * Math.sin(t + i)]} t={t} seed={i + 2} />
      ))}
    </>
  );
};

