import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { CameraRig, Cam, Exposure } from "../core/rig";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, lerp, lerpV, smooth } from "../kit";
import { Lawn } from "../ants/world";
import { Airliner, Cloud, PhysicalSky } from "../hop/props";
import { Arrow3 } from "../hoops/world";
import { CHUTE, EIGHTY, FASTER, LAND, S_AIR, S_FLOOR, SLIP, S_REAL, TWOH, shotAt } from "./timeline";
import { Bush, Canopy, Fields, Flats, Phone, Screen, Streaks } from "./world";

const cam = (p: V3, l: V3, f = 44): Cam => ({ ...kcam(p, l, f), near: 0.02, far: 20000 });
const ease = (k: number) => smooth(clamp01(k));
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({ ...a, pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) });
const shakeV = (t: number, a: number): V3 => [a * Math.sin(t * 61), a * Math.sin(t * 47 + 1), a * Math.sin(t * 53 + 2)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const PIP_S = 0.78;
const LEM_S = PIP_S * 0.95;
const K = 1.75 / 3.05; // units per metre
/** altitude in metres: 55 m/s in freefall, 5 m/s under canopy */
export const altAt = (t: number) => (t < CHUTE ? 4000 - 55 * t : 4000 - 55 * CHUTE - 5 * (t - CHUTE));

/** freefall pose: belly to earth, arms out, head up */
const fall = (t: number, extra: Record<string, number> = {}) => ({ spread: 0.95, tuck: 0.35, pitch: 0.25, flutter: 1, phase: t * 60, squash: 1 + 0.015 * Math.sin(t * 40), lookY: 0.45, ...extra });
/** where the phone is relative to Pip after it slips: it rises (it falls slower than you) */
const phoneRel = (t: number): V3 => {
  const a = Math.max(0, t - SLIP);
  const y = a < 0.8 ? 1.6 * a * a : 1.02 + 0.85 * (a - 0.8);
  return [0.28 + 0.06 * a, 0.42 + y, 0.12 + 0.12 * a];
};
const tumble = (t: number): V3 => [t * 5.3, t * 3.1, t * 4.2];

const NoEnv: React.FC = () => {
  const scene = useThree((x) => x.scene);
  useLayoutEffect(() => {
    scene.environment = null;
  });
  return null;
};

const Sky: React.FC<{ t: number; alt: number; clouds?: boolean; rush?: number }> = ({ t, alt, clouds = true, rush = 55 }) => {
  const fallen = (t * rush * K) % 160;
  return (
    <>
      <PhysicalSky sun={[0.5, 0.8, 0.4]} turbidity={1.6} rayleigh={2.6} envIntensity={0.4} />
      <directionalLight position={[3, 6, 4]} intensity={2.6} color="#fff4e2" />
      <hemisphereLight args={["#cfe3ff", "#6a8a4a", 0.5]} />
      <Fields y={-alt * K} />
      {clouds &&
        Array.from({ length: 10 }).map((_, i) => {
          const a = i * 2.1;
          const y = ((i * 37 + fallen) % 160) - 80;
          return <Cloud key={i} position={[Math.cos(a) * (6 + (i % 3) * 5), y, Math.sin(a) * (6 + (i % 3) * 5) - 4]} s={1.6 + (i % 3) * 0.6} seed={i + 3} opacity={0.85} />;
        })}
    </>
  );
};

export const DropScene: React.FC<{ t: number }> = ({ t }) => {
  const { id, k, local } = shotAt(t);
  const alt = altAt(t);
  let c: Cam;
  let shake = 0.003;
  let body: React.ReactNode = null;

  if (id === "hook" || id === "up" || id === "why") {
    const slipped = t >= SLIP;
    const rel = phoneRel(t);
    const reach = slipped ? ease((t - SLIP - 0.15) / 0.25) : 0;
    const pose = fall(t, slipped ? { fear: 1, mouth: 0.95, wave: reach, wavePhase: 1.2, lookY: 0.9, lookX: 0.3 } : { mouth: 0.6, blink: 0.2 });
    let phone: V3 = slipped ? rel : [0.28, 0.42, 0.12];
    if (id === "hook") {
      c = camLerp(cam([0.22, 0.98, 1.75], [0, 0.6, 0], 50), cam([0.26, 0.95, 1.5], [0.04, 0.63, 0], 50), ease(k));
      shake = 0.006;
    } else if (id === "up") {
      const midY = (0.62 + rel[1]) / 2;
      const span = rel[1] - 0.2;
      c = cam([0.9 + span * 0.55, midY + 0.1, 1.2 + span * 0.8], [0.15, midY, 0], 54);
    } else {
      // side by side: you fall faster than your phone
      c = camLerp(cam([2.7, 1.05, 2.7], [0.25, 0.8, -0.2], 54), cam([2.5, 1.05, 2.5], [0.25, 0.8, -0.2], 54), ease(k));
      phone = [0.55, Math.min(rel[1], 1.35), -0.55];
    }
    body = (
      <>
        <Sky t={t} alt={alt} />
        <Streaks t={t} speed={8} center={[0, 1, 0]} spread={3} />
        <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: 0, scale: PIP_S, pose }} />
        <Phone position={phone} rotation={slipped ? tumble(t) : [0.3, 0.2, 0]} w={id === "hook" ? 0.12 : 0.16} />
        {id === "why" && (
          <>
            {t > TWOH && <Arrow3 from={[0, 0.25, 0]} pitch={-Math.PI / 2} yaw={0} len={1.5 * ease((t - TWOH) / 0.3) + 0.01} color="#ff3b3b" w={0.035} />}
            {t > EIGHTY && <Arrow3 from={add(phone, [0, -0.2, 0])} pitch={-Math.PI / 2} yaw={0} len={0.6 * ease((t - EIGHTY) / 0.3) + 0.01} color="#ffd23f" w={0.035} />}
          </>
        )}
      </>
    );
  } else if (id === "air") {
    // the phone alone, tumbling; the wind gets stronger until it can't go faster
    const v = 80 * ease((t - S_AIR) / (FASTER - S_AIR));
    c = camLerp(cam([0.55, 0.2, 0.95], [0, 0.04, 0], 44), cam([0.5, 0.18, 0.82], [0, 0.04, 0], 44), ease(k));
    body = (
      <>
        <Sky t={t} alt={alt} rush={22} />
        <Streaks t={t} speed={0.4 + v * 0.06} center={[0, 0, 0]} spread={0.9} n={60} />
        <Phone position={[0, 0, 0]} rotation={[t * 3.1, t * 2.3, t * 1.7]} w={0.12} />
      </>
    );
  } else if (id === "floor") {
    // a 20-storey drop hits just as hard
    const H = 20 * 3 * K;
    const y = lerp(H + 0.5, 1.2, ease((t - S_FLOOR - 0.2) / 2.4));
    c = camLerp(cam([9, 4, 30], [0, 15, 0], 62), cam([8.5, 4.5, 28], [0, 15.5, 0], 62), ease(k));
    body = (
      <>
        <PhysicalSky sun={[0.5, 0.8, 0.4]} turbidity={3} rayleigh={1.4} envIntensity={0.4} />
        <directionalLight position={[3, 6, 4]} intensity={2.4} color="#fff4e2" />
        <hemisphereLight args={["#cfe3ff", "#6a8a4a", 0.5]} />
        <Lawn size={4000} />
        <Flats position={[0, 0, 0]} floors={20} K={K} />
        <Flats position={[-9, 0, -6]} floors={14} K={K} />
        <Flats position={[10, 0, -8]} floors={17} K={K} />
        <Phone position={[0.5, y, 2.9]} rotation={tumble(t)} w={1.1} />
      </>
    );
  } else if (id === "dead") {
    // Lemon falls alongside, very sure of himself
    c = camLerp(cam([0.2, 0.95, 1.6], [0, 0.6, 0], 48), cam([0.22, 0.92, 1.42], [0.02, 0.61, 0], 48), ease(k));
    body = (
      <>
        <Sky t={t} alt={alt} />
        <Streaks t={t} speed={8} center={[0, 1, 0]} spread={3} />
        <Actor t={t} a={{ who: "lemon", at: [0, 0, 0], spin: -0.2, scale: LEM_S, pose: fall(t, { mouth: 0.25 + 0.45 * Math.abs(Math.sin(t * 11)) * (local < 1.3 ? 1 : 0), blink: 0.4, lookX: -0.2, tilt: -0.08 }) }} />
        <Actor t={t} a={{ who: "pip", at: [-1.5, 0.3, -1.2], spin: 0.4, scale: PIP_S, pose: fall(t, { fear: 0.6, mouth: 0.5 }) }} />
      </>
    );
  } else if (id === "chute") {
    // canopy: you slow right down, and the phone drops past you
    const o = ease((t - CHUTE) / 0.35);
    const yank = o * 0.55;
    const up = ease((t - CHUTE) / 0.5);
    const py = lerp(2.6, -2.2, ease((t - CHUTE - 0.2) / 1.0));
    c = camLerp(cam([1.8, 1.4, 2.6], [0, 1.1, 0], 54), cam([1.7, 1.6, 2.4], [0, 1.3, 0], 54), ease(k));
    shake = t > CHUTE && t < CHUTE + 0.3 ? 0.02 : 0.002;
    body = (
      <>
        <Sky t={t} alt={alt} rush={lerp(55, 5, up)} />
        <Streaks t={t} speed={lerp(8, 0.6, up)} center={[0, 1, 0]} spread={3} n={40} />
        <group position={[0, yank, 0]}>
          <Canopy o={o} at={[0, 0, 0]} />
          <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: 0.1, scale: PIP_S, pose: { ...fall(t), pitch: lerp(0.6, 0, up), spread: lerp(0.95, 0, up), armsUp: up, tuck: lerp(0.35, 0.1, up), mouth: 0.7, lookY: up > 0.5 ? -0.6 : 0.4, lookX: 0.3 } }} />
        </group>
        <Phone position={[0.55, py, 0.25]} rotation={tumble(t)} w={0.16} />
      </>
    );
  } else if (id === "bush") {
    // it lands... in a bush
    const y = t < LAND ? lerp(2.4, 0.36, Math.pow(clamp01((t - (LAND - 1.3)) / 1.3), 1.6)) : 0.33;
    const shakeB = Math.max(0, 1 - (t - LAND) / 0.6) * (t > LAND ? 1 : 0);
    c = camLerp(cam([0.7, 0.55, 1.9], [0, 0.42, 0], 44), cam([0.6, 0.5, 1.6], [0, 0.38, 0], 44), ease(k));
    body = (
      <>
        <Ground />
        <Bush position={[0, 0, 0]} s={0.6} shake={shakeB} />
        <Phone position={[0.05, y, 0.12]} rotation={t < LAND ? tumble(t) : [-1.25, 0, 0.3]} w={0.14} glow={t < LAND ? 1 : 0.6} />
      </>
    );
  } else if (id === "real") {
    // the real one: a plane, a hole in its side, a phone falling out
    const a = t - S_REAL;
    const pp: V3 = [-1.0 - 0.3 * a, 0.2 - 0.9 * a * a, 1.4 + 0.25 * a];
    c = camLerp(cam([0.5, 0.2, 11], [0.3, -0.2, 0], 52), cam([0.2, -0.2, 10], [0.0, -0.8, 0], 52), ease(k));
    body = (
      <>
        <Sky t={t * 0.2} alt={4900} rush={0} />
        <group position={[0, 0, 0]}>
          <Airliner position={[1.5, 0.5, 0]} s={0.55} rotation={0} />
          <mesh position={[0.15, 0.55, 0.51]}>
            <planeGeometry args={[0.32, 0.45]} />
            <meshBasicMaterial color="#05060a" />
          </mesh>
        </group>
        <Phone position={pp} rotation={tumble(t)} w={0.22} />
      </>
    );
  } else if (id === "road") {
    // roadside, under a bush: still on
    c = camLerp(cam([0.45, 0.85, 1.25], [0.05, 0.22, 0.1], 42), cam([0.3, 0.6, 0.8], [0.05, 0.24, 0.1], 42), ease(k));
    body = (
      <>
        <Ground road />
        <Bush position={[-0.15, 0, -0.05]} s={0.6} />
        <Phone position={[0.05, 0.3, 0.12]} rotation={[-1.3, 0, 0.35]} w={0.14} glow={0.4 + 0.6 * ease((local - 0.4) / 0.2)} />
      </>
    );
  } else {
    // landed: one new message... from Lemon
    const showLem = id === "lemon";
    const scr: Screen = "msg";
    const pipPose = showLem ? { clasp: 1, fear: 0.8, mouth: 0.6, lookX: 0.5, tilt: 0.08 } : { clasp: 1, mouth: 0.45, lookY: -0.4, blink: 0.1 };
    c = showLem ? camLerp(cam([0.3, 0.82, 2.3], [0.3, 0.55, 0], 42), cam([0.3, 0.8, 2.1], [0.3, 0.56, 0], 42), ease(k)) : camLerp(cam([0.05, 0.78, 1.7], [0.02, 0.52, 0], 40), cam([0.05, 0.76, 1.5], [0.02, 0.52, 0], 40), ease(k));
    body = (
      <>
        <Ground />
        <Bush position={[-0.9, 0, -0.6]} s={0.7} />
        <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: showLem ? 0.45 : 0.05, scale: PIP_S, pose: pipPose, both: <Phone position={[0, 0.0, 0.08]} rotation={[-0.55, 0, 0]} w={0.24} screen={scr} /> }} />
        {showLem && <Actor t={t} a={{ who: "lemon", at: [0.62, 0, 0.1], spin: -0.5, scale: LEM_S, pose: { clasp: 1, mouth: local < 0.9 ? 0.3 + 0.4 * Math.abs(Math.sin(t * 11)) : 0.25, blink: 0.35, lookX: -0.4, tilt: -0.1 }, both: <Phone position={[0, 0.0, 0.08]} rotation={[-0.55, 0, 0]} w={0.22} screen="lock" /> }} />}
      </>
    );
  }
  return (
    <>
      <CameraRig c={c} shake={shakeV(t, shake)} />
      <Exposure value={0.6} />
      {body}
    </>
  );
};

const Ground: React.FC<{ road?: boolean }> = ({ road }) => (
  <>
    <PhysicalSky sun={[0.5, 0.8, 0.4]} turbidity={3} rayleigh={1.4} envIntensity={0.4} />
    <directionalLight position={[3, 6, 4]} intensity={2.4} color="#fff4e2" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} />
    <hemisphereLight args={["#cfe3ff", "#6a8a4a", 0.5]} />
    <Lawn size={2000} />
    {road && (
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.9, 0.003, 0]}>
        <planeGeometry args={[1.1, 200]} />
        <meshStandardMaterial color="#3a3b3f" roughness={0.9} />
      </mesh>
    )}
  </>
);
void NoEnv;
