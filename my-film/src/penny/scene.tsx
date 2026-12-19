import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { CameraRig, Cam, Exposure } from "../core/rig";
import { HillTree } from "../core/world";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, lerp, lerpV, smooth } from "../kit";
import { Lawn } from "../ants/world";
import { Cloud, Earth, PhysicalSky, SpaceStation, Stars } from "../hop/props";
import { MILLION, STATION, S_D20, S_SWITCH, Shot, dayAt, shotAt, stackM } from "./timeline";
import { Briefcase, CoinStack, OrbitRing, Penny } from "./world";

const cam = (p: V3, l: V3, f = 42): Cam => ({ ...kcam(p, l, f), near: 0.02, far: 40000 });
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
const LEM_S = PIP_S * 0.95;
const K = 1.75 / 3.05; // scene units per metre on the ground
const PIP_AT: V3 = [-0.32, 0, 0];
const LEM_AT: V3 = [0.42, 0, 0.05];
const STACK_AT: V3 = [-0.8, 0, -0.12];
const groundR = (h: number) => 0.05 + h * 0.006;

export const PennyScene: React.FC<{ t: number }> = ({ t }) => {
  const { id, k, local } = shotAt(t);
  if (id === "hook") return <Summit t={t} k={k} />;
  if (id === "d25" || id === "d27" || id === "d28" || id === "d30") return <Space t={t} id={id} k={k} local={local} />;
  return <Ground t={t} id={id} k={k} local={local} />;
};

/* ============================ flash-forward: on top of the stack, in orbit ============================ */
const Summit: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const wob = Math.sin(t * 3.2);
  const c = camLerp(cam([0.42, 0.98, 2.2], [0, 0.6, 0], 46), cam([0.3, 0.92, 1.85], [0, 0.62, 0], 46), ease(k));
  return (
    <>
      <NoEnv />
      <CameraRig c={c} shake={shakeV(t, 0.004)} />
      <Exposure value={0.9} />
      <color attach="background" args={["#010208"]} />
      <Stars count={2500} radius={9000} />
      <ambientLight intensity={0.22} color="#9fb8ff" />
      <directionalLight position={[-3, 2, 4]} intensity={3.0} color="#fff6ea" />
      <directionalLight position={[3, -1, -2]} intensity={0.6} color="#6fa8ff" />
      <Earth position={[0, -2450, -900]} radius={2000} rotation={t * 0.02} />
      <SpaceStation position={[-2.4 + t * 0.35, 1.25, -4.6]} s={0.2} rotation={[0.2, 0.5, 0.1]} />
      <CoinStack position={[0, -400, 0]} h={400} r={0.5} />
      <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: 0.15, scale: PIP_S, pose: { fear: 1, mouth: 0.95, spread: 0.85, flail: 0.5, phase: t * 30, tilt: 0.09 * wob, lookY: -0.35, lookX: 0.1 }, held: <Penny r={0.14} /> }} />
    </>
  );
};

/* ============================ the park ============================ */
type Who = { at: V3; spin: number; pose: Record<string, number>; lift?: number };
const Ground: React.FC<{ t: number; id: Shot; k: number; local: number }> = ({ t, id, k, local }) => {
  const day = dayAt(t);
  let h = stackM(day) * K;
  let showStack = id === "d10" || id === "laugh" || id === "d20";
  let showPip = true;
  let open = 1;
  let c: Cam;
  let pip: Who = { at: PIP_AT, spin: 0.3, pose: { wave: 1, wavePhase: 0.3, mouth: 0.25, lookX: 0.3 } };
  let lem: Who = { at: LEM_AT, spin: -0.35, pose: { clasp: 1, mouth: 0.2, lookX: -0.2 } };
  const talk = (a: number) => 0.25 + 0.45 * Math.abs(Math.sin(t * 11)) * a;

  if (id === "pick") {
    // the offer: a briefcase of £50s or one penny
    lem = { ...lem, pose: { clasp: 1, mouth: 0.2, lookX: -0.25, blink: 0.25 } };
    c = camLerp(cam([0.05, 0.88, 2.5], [0.05, 0.58, 0], 44), cam([0.05, 0.85, 2.2], [0.05, 0.59, 0], 44), ease(k));
  } else if (id === "lem") {
    lem = { ...lem, spin: -0.15, pose: { clasp: 1, mouth: talk(local < 1.4 ? 1 : 0), blink: 0.4, tilt: -0.12, lookX: 0.15, lookY: 0.05 } };
    c = camLerp(cam([0.62, 0.82, 1.45], [0.42, 0.57, 0.05], 40), cam([0.58, 0.8, 1.25], [0.42, 0.58, 0.05], 40), ease(k));
  } else if (id === "d10") {
    // day 10: a stack as tall as you
    pip = { ...pip, spin: -0.4, pose: { mouth: 0.35, lookX: -0.4, lookY: 0.25 * (h / 0.97) } };
    c = camLerp(cam([-0.25, 0.8, 2.15], [-0.55, 0.55, 0], 44), cam([-0.27, 0.78, 1.95], [-0.56, 0.56, 0], 44), ease(k));
  } else if (id === "laugh") {
    // Lemon thinks this is hilarious
    const bob = Math.abs(Math.sin(t * 9));
    lem = { ...lem, spin: -0.5, lift: 0.03 * bob, pose: { clasp: 1, mouth: 0.7 + 0.3 * bob, blink: 0.75, pitch: -0.12 - 0.08 * bob, squash: 0.96 + 0.06 * bob, lookX: -0.3 } };
    pip = { ...pip, spin: 0.5, pose: { mouth: 0.15, lookX: 0.3, blink: 0.3 } };
    c = camLerp(cam([0.75, 0.8, 1.7], [0.2, 0.6, 0], 42), cam([0.7, 0.78, 1.5], [0.2, 0.6, 0], 42), ease(k));
  } else if (id === "d20") {
    // the stack shoots up through the clouds; the camera chases the top
    pip = { ...pip, spin: -0.3, pose: { mouth: 0.8, fear: 0.6, lookX: -0.3, lookY: 1 } };
    const top: V3 = [STACK_AT[0], h * 0.98, STACK_AT[2]];
    c = cam([top[0] + 0.9 + 0.35 * h, top[1] + 0.2 + 0.1 * h, top[2] + 1.6 + 0.55 * h], [top[0], top[1] - 0.15 * Math.min(1, h), top[2]], 46);
    if (t < S_D20 + 0.15) c = cam([-0.2, 0.75, 2.2], [-0.6, 0.62, 0], 46);
  } else if (id === "wait") {
    // overtaken: Lemon looks at the case, then up
    open = 1 - ease(local / 0.35);
    lem = { ...lem, spin: -0.2, pose: { clasp: 1, fear: 1, mouth: 0.95, lookY: 0.6 * ease((local - 0.4) / 0.3), lookX: -0.2, squash: 1.04 } };
    c = camLerp(cam([0.58, 0.78, 1.3], [0.42, 0.58, 0.05], 40), cam([0.54, 0.76, 1.12], [0.42, 0.59, 0.05], 40), ease(k));
  } else if (id === "switch") {
    // can I switch?
    lem = { at: [0.25, 0, 0.1], spin: -0.75, pose: { clasp: 1, fear: 0.5, mouth: talk(local < 1.1 ? 1 : 0), tilt: 0.15, lookX: -0.3, lookY: 0.1 } };
    pip = { at: [-0.3, 0, 0], spin: 0.6, pose: { mouth: 0.12, blink: 0.4, lookX: 0.4, wave: 1, wavePhase: 0.3 } };
    c = camLerp(cam([0.05, 0.84, 2.0], [-0.02, 0.6, 0], 42), cam([0.05, 0.82, 1.8], [-0.02, 0.6, 0], 42), ease(k));
  } else {
    // no.
    showStack = false;
    pip = { at: [-0.3, 0, 0], spin: 0.15, pose: { mouth: 0.1, blink: 0.85, tilt: -0.08, lookX: 0.1, wave: 1, wavePhase: 0.3 } };
    lem = { at: [0.25, 0, 0.1], spin: -0.75, pose: { clasp: 1, fear: 0.7, mouth: 0.5, tilt: 0.15, lookX: -0.3 } };
    c = camLerp(cam([-0.12, 0.86, 2.2], [-0.2, 0.6, 0], 42), cam([-0.13, 0.85, 2.0], [-0.2, 0.61, 0], 42), ease(k));
  }
  if (id === "lem" || id === "wait") showPip = false;
  if (id === "pick" && h < 0.001) h = 0;
  void S_SWITCH;
  return (
    <>
      <CameraRig c={c} />
      <Exposure value={0.62} />
      <PhysicalSky sun={[-0.4, 0.6, 0.7]} turbidity={2} rayleigh={1.6} envIntensity={0.35} />
      <directionalLight position={[-3, 5, 4]} intensity={2.4} color="#fff2dc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} />
      <hemisphereLight args={["#cfe3ff", "#5a7a3a", 0.45]} />
      <Lawn size={60000} />
      {[
        [-3.2, -4],
        [2.6, -5],
        [-6, -9],
        [5.5, -8],
        [0.6, -12],
        [-10, -15],
        [9, -14],
      ].map(([x, z], i) => (
        <HillTree key={i} position={[x, 0, z]} s={1.4 + (i % 3) * 0.3} seed={i + 2} />
      ))}
      {Array.from({ length: 24 }).map((_, i) => {
        const a = i * 2.4;
        const r = 500 + (i % 6) * 350;
        return <Cloud key={i} position={[Math.cos(a) * r, 480 + (i % 4) * 60, Math.sin(a) * r - 200]} s={45 + (i % 5) * 12} seed={i + 1} />;
      })}
      {showStack && h > 0.002 && <CoinStack position={STACK_AT} h={h} r={groundR(h)} />}
      {showPip && <Actor t={t} a={{ who: "pip", at: pip.at, spin: pip.spin, scale: PIP_S, lift: pip.lift, pose: pip.pose, held: <Penny r={0.14} /> }} />}
      <Actor t={t} a={{ who: "lemon", at: lem.at, spin: lem.spin, scale: LEM_S, lift: lem.lift, pose: lem.pose, both: <group position={[0, -0.2, 0.14]}><Briefcase open={0.6 * open} /></group> }} />
    </>
  );
};

/* ============================ space: 1 unit = 100 km ============================ */
const R = 63.71;
const EARTH_SPIN = 2.2;
const Space: React.FC<{ t: number; id: Shot; k: number; local: number }> = ({ t, id, k, local }) => {
  const day = dayAt(t);
  const h = stackM(day) / 1e5;
  let c: Cam;
  let iss: V3 | null = null;
  let ring = 0;
  if (id === "d25") {
    // into the black: the camera rides up with the top
    c = cam([0.5 + h * 0.9, 0.06 + h * 0.55, 0.9 + h * 1.4], [0, h * 0.75 + 0.02, 0], 46);
  } else if (id === "d27") {
    ring = 1;
    c = camLerp(cam([4.2, 1.6, 7.5], [0, 1.6, 0], 46), cam([3.8, 1.9, 6.6], [0, 2.0, 0], 46), ease(k));
  } else if (id === "d28") {
    ring = 1;
    iss = [lerp(-2.4, 1.4, ease((t - (STATION - 1.2)) / 2.0)), 4.08, 0.45];
    c = camLerp(cam([1.9, 4.5, 3.3], [0, 4.0, 0], 46), cam([1.7, 4.6, 3.0], [0, 4.15, 0], 46), ease(k));
  } else {
    // pull all the way back: Earth with a copper spike
    const p = ease(local / 2.2);
    c = camLerp(cam([3.5, 13, 16], [0, 12, 0], 46), cam([60, 10, 300], [0, -32, 0], 40), p);
  }
  const dist = Math.hypot(c.pos[0], c.pos[1] - h / 2, c.pos[2]);
  const r = Math.max(0.025, dist * 0.0032);
  void MILLION;
  return (
    <>
      <NoEnv />
      <CameraRig c={c} />
      <Exposure value={0.95} />
      <color attach="background" args={["#010208"]} />
      <Stars count={3000} radius={20000} />
      <ambientLight intensity={0.12} />
      <directionalLight position={[-2, 1.2, 1.6]} intensity={3.2} color="#fff6ea" />
      <group position={[0, -R, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <Earth position={[0, 0, 0]} radius={R} rotation={EARTH_SPIN + t * 0.004} />
      </group>
      <CoinStack position={[0, -0.05, 0]} h={h + 0.05} r={r} glow={0.25} />
      {ring > 0 && (
        <group position={[0, -R, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <OrbitRing R={R} alt={4.08} tilt={0} />
        </group>
      )}
      {iss && <SpaceStation position={iss} s={0.045} rotation={[0.3, 0.4, 0.15]} />}
    </>
  );
};
