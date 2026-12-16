import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { CameraRig, Cam, Exposure } from "../core/rig";
import { Actor, BODY_Y, S } from "../kit/actor";
import { V3, cam as kcam, clamp01, lerp, lerpV, smooth } from "../kit";
import { IndoorEnv, KitchenCounter, Room } from "../shrink/objects";
import { CHOO, PIP_AT, S_BUT, SNAP, STEP, Shot, THIS, TOTAL, UNSNAP, WAVE, WORLD, YOUD, freezeAt, frozenAt, objTime, shotAt } from "./timeline";
import { AirLattice, FreezeWave, Fly, GodRays, JuiceGlass, Lamp, Marker, Moustache, Plinth, Spray } from "./world";

const cam = (p: V3, l: V3, f = 40): Cam => ({ ...kcam(p, l, f), far: 9000 });
const ease = (k: number) => smooth(clamp01(k));
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({ ...a, pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) });
const shakeV = (t: number, a: number): V3 => [a * Math.sin(t * 61), a * Math.sin(t * 47 + 1), a * Math.sin(t * 53 + 2)];
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const NoEnv: React.FC = () => {
  const scene = useThree((x) => x.scene);
  useLayoutEffect(() => {
    scene.environment = null;
  });
  return null;
};

export const PIP_S = 0.78;
const LEM_S = PIP_S * 0.95;
const LEM_AT: V3 = [0.45, 0, -0.05];
const LEM_SPIN = -1.1;
const FWD: V3 = [Math.sin(LEM_SPIN), 0, Math.cos(LEM_SPIN)];
/** Lemon's mouth in world space (Actor rig: body at BODY_Y, mouth at (0,-0.12,0.462) in Pip units) */
const MOUTH: V3 = [LEM_AT[0] + FWD[0] * LEM_S * S * 0.462, LEM_S * (BODY_Y - 0.12 * S), LEM_AT[2] + FWD[2] * LEM_S * S * 0.462];
const SPRAY_DIR: V3 = [FWD[0], 0.14, FWD[2]];
const D_LEM = dist(PIP_AT, LEM_AT);
const D_GLASS = 1.3;
const D_FLY = 0.45;
const SNEEZE0 = SNAP + 0.12;
const GLASS0 = SNAP + 0.42;

/** Lemon's sneeze pose on its own clock */
const sneezePose = (lt: number): Record<string, number> => {
  const a = lt - SNEEZE0;
  if (a < -0.6) return { mouth: 0.3, lookX: -0.2 };
  if (a < 0) return { mouth: 0.5 + 0.3 * (1 + a / 0.6), blink: 0.6, pitch: -0.15 * (1 + a / 0.6), lookY: 0.4 };
  return { mouth: 1, blink: 0.82, pitch: 0.25, spread: 0.6, squash: 0.95, fear: 0.6 };
};

export const FreezeScene: React.FC<{ t: number }> = ({ t }) => {
  const { id, k, local } = shotAt(t);
  if (id === "air" || id === "breathe") return <Air t={t} id={id} k={k} local={local} />;
  if (id === "most") return <Statue t={t} k={k} />;
  return <Kitchen t={t} id={id} k={k} local={local} />;
};

/* ============================ the kitchen ============================ */
type Who = { at: V3; spin: number; pose: Record<string, number>; lift?: number; rot?: V3; held?: React.ReactNode; fx?: Record<string, number | string> };

const Kitchen: React.FC<{ t: number; id: Shot; k: number; local: number }> = ({ t, id, k, local }) => {
  const lt = objTime(t, D_LEM);
  const gt = objTime(t, D_GLASS);
  const ft = objTime(t, D_FLY);
  const frozen = frozenAt(t, D_LEM);
  let c: Cam;
  let exposure = 0.62;
  let shake = 0;
  let draw = id === "first" ? ease((t - THIS + 0.35) / (S_BUT - THIS)) : id === "hook" || id === "snap" ? (id === "hook" ? 1 : 0) : 1;
  if (id === "hook") draw = 0;
  let photons = 0;
  let lampOn = 1;
  let wave = 0;
  let waveOp = 0;
  const flyP: V3 = [0.1 + 0.18 * Math.cos(ft * 7), 0.95 + 0.05 * Math.sin(ft * 13), 0.35 + 0.18 * Math.sin(ft * 7)];
  let pip: Who = { at: PIP_AT, spin: 0.35, pose: {} };
  let lem: Who = { at: LEM_AT, spin: LEM_SPIN, pose: sneezePose(lt) };

  if (id === "hook") {
    // flash-forward: Pip in the frozen sneeze, then the light dies
    const dark = ease((t - 1.45) / 0.6);
    exposure = lerp(0.62, 0.1, dark);
    pip = { at: [-0.55, 0, 0.62], spin: 0.7, pose: { fear: 1, mouth: 0.9, cover: 0.3, lookX: 0.3, lookY: 0.05, wave: dark > 0.2 ? 1 : 0, wavePhase: t * 8 } };
    c = camLerp(cam([-0.3, 0.74, 2.5], [-0.16, 0.6, 0.25], 46), cam([-0.28, 0.72, 2.2], [-0.16, 0.6, 0.25], 46), ease(local / 2));
  } else if (id === "snap") {
    // Pip snaps; a wave of frozen time rolls out of his fingers
    wave = Math.max(0, (t - SNAP - 0.05) * WAVE);
    waveOp = 1 - clamp01((t - SNAP - 0.9) / 0.4);
    const amaze = ease((t - WORLD) / 0.3);
    pip = { at: PIP_AT, spin: 0.35 - 0.25 * Math.sin((t - WORLD) * 2.5) * amaze, pose: { wave: t < SNAP + 0.25 ? 1 : 0, wavePhase: t < SNAP ? 1.4 : 0.2, armsUp: t < SNAP + 0.25 ? 0.5 : 0, mouth: lerp(0.3, 0.85, amaze), lookX: 0.35 * Math.sin((t - WORLD) * 2.5) * amaze, lookY: 0.1 } };
    // bullet-time orbit once the world has stopped
    const a = lerp(0.35, -0.45, ease((t - WORLD + 0.2) / 1.0));
    const ctr: V3 = [0.12, 0.58, 0.12];
    c = cam([ctr[0] + Math.sin(a) * 2.4, 0.88, ctr[2] + Math.cos(a) * 2.4], [ctr[0], ctr[1], ctr[2]], 44);
  } else if (id === "first") {
    // the prank: Pip draws a moustache on frozen Lemon
    pip = { at: [MOUTH[0] + FWD[0] * 0.34 - FWD[2] * 0.3, 0, MOUTH[2] + FWD[2] * 0.34 + FWD[0] * 0.3], spin: 1.33, lift: 0.04, held: <Marker />, pose: { mouth: 0.6, blink: 0.3, armsUp: 0.35, lookX: 0.1, lookY: 0.05, wave: 0.3, wavePhase: t * 14, tilt: -0.08 } };
    c = camLerp(cam([-0.45, 0.76, 1.5], [0.06, 0.6, 0.02], 42), cam([-0.37, 0.72, 1.3], [0.08, 0.6, 0.02], 42), ease(k));
  } else if (id === "but") {
    // light itself is frozen: tilt up to the lamp, photons hanging in the air
    photons = ease(local / 0.4);
    pip = { at: PIP_AT, spin: 0.35, held: <Marker />, pose: { fear: ease((local - 0.5) / 0.4), mouth: 0.6, lookY: 0.7, lookX: 0.05 } };
    c = camLerp(cam([0.1, 0.62, 2.4], [-0.05, 1.05, 0.2], 46), cam([0.12, 0.58, 2.2], [-0.05, 1.4, 0.2], 50), ease(k));
  } else if (id === "blind") {
    // no light reaches the eyes: everything goes black
    photons = 1;
    lampOn = 1 - ease((t - TOTAL + 0.8) / 0.6);
    exposure = lerp(0.62, 0.035, ease((local - 0.2) / (TOTAL - (t - local) - 0.1)));
    pip = { at: PIP_AT, spin: 0.25, pose: { fear: 1, mouth: 0.9, wave: 1, wavePhase: t * 9, lookX: 0.2 * Math.sin(t * 5), lookY: 0.1 } };
    c = camLerp(cam([-0.08, 0.8, 2.0], [-0.1, 0.6, 0.34], 42), cam([-0.09, 0.76, 1.75], [-0.1, 0.61, 0.34], 42), ease(k));
  } else if (id === "back") {
    // the snap back: time slams back in, the juice hits the floor, the sneeze lands
    const ago = t - UNSNAP;
    wave = Math.max(0, ago * WAVE * 2);
    waveOp = ago > 0 ? 1 - clamp01((ago - 0.4) / 0.3) : 0;
    const hit = ease((t - CHOO - 0.15) / 0.12);
    pip = { at: [PIP_AT[0] - 0.08 * hit, 0, PIP_AT[2]], spin: 0.35 + 0.2 * hit, pose: { wave: ago < 0.25 ? 1 : 0, wavePhase: ago < 0 ? 1.4 : 0.2, armsUp: ago < 0.25 ? 0.5 : 0, fear: hit, cover: 0.8 * hit, blink: hit, mouth: 0.3 + 0.5 * hit, tilt: 0.15 * hit } };
    shake = ago > 0 && ago < 0.3 ? 0.012 : 0;
    c = camLerp(cam([0.15, 0.92, 2.6], [0.12, 0.57, 0.1], 44), cam([0.12, 0.86, 2.3], [0.1, 0.58, 0.1], 44), ease(k));
  } else {
    // "tache": Lemon finds out; Pip, innocent, whistles at the ceiling
    const touch = ease((local - 0.3) / 0.3);
    lem = { at: LEM_AT, spin: LEM_SPIN + 0.15, pose: { mouth: 0.25 + 0.35 * Math.abs(Math.sin(t * 10)), cover: 0.45 * touch, lookY: -0.45 * touch, lookX: 0.05, tilt: -0.08 } };
    pip = { at: [-0.3, 0, -0.5], spin: 0.7, held: <Marker />, pose: { mouth: 0.12, lookY: 0.55, lookX: -0.4, blink: 0.2, tilt: 0.1 * Math.sin(t * 3) } };
    c = camLerp(cam([-0.75, 0.76, 1.05], [0.05, 0.6, 0.1], 42), cam([-0.62, 0.72, 0.85], [0.08, 0.6, 0.1], 42), ease(k));
  }
  return (
    <>
      <CameraRig c={c} shake={shakeV(t, shake)} />
      <Exposure value={exposure} />
      <IndoorEnv intensity={0.5} />
      <Room fogDensity={0.02} fogColor="#efe3d2" />
      <KitchenCounter x0={0.6} />
      <directionalLight position={[-3, 4, 3]} intensity={2.2 * (id === "blind" ? lampOn : 1)} color="#fff4e2" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} />
      <ambientLight intensity={0.25} />
      {id === "blind" && <pointLight position={[-0.1, 0.9, 1.05]} intensity={0.6} distance={1.5} color="#8fa8d0" />}
      <Lamp position={[-0.1, 1.85, 0.25]} on={lampOn} photons={photons} />
      <JuiceGlass tau={gt - GLASS0} />
      <Fly position={flyP} flap={ft * 90} heading={ft * 7 + Math.PI / 2} s={1.6} />
      {lt > SNEEZE0 && <Spray origin={MOUTH} dir={SPRAY_DIR} age={lt - SNEEZE0} />}
      <FreezeWave center={[PIP_AT[0], 0.6, PIP_AT[2]]} r={wave} op={waveOp} />
      <group position={pip.at} rotation={pip.rot ?? [0, 0, 0]}>
        <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: pip.spin, lift: pip.lift, scale: PIP_S, pose: pip.pose, held: pip.held }} />
      </group>
      <group position={lem.at}>
        <Actor t={frozen > 0 && id !== "tache" ? freezeAt(D_LEM) : t} a={{ who: "lemon", at: [0, 0, 0], spin: lem.spin, scale: LEM_S, pose: lem.pose }} />
        <group rotation={[0, lem.spin, 0]} scale={LEM_S}>
          <group position={[0, BODY_Y, 0]} scale={S}>
            <Moustache draw={draw} />
          </group>
        </group>
      </group>
    </>
  );
};

/* ============================ frozen air ============================ */
const Air: React.FC<{ t: number; id: Shot; k: number; local: number }> = ({ t, id, k, local }) => {
  const walk = id === "air";
  // he leans into the air; it barely gives, then he bounces off it
  const bounce = walk && t > STEP + 1.0 ? ease((t - STEP - 1.0) / 0.25) * (1 - ease((t - STEP - 1.5) / 0.4)) : 0;
  const x = walk ? lerp(-0.75, -0.6, ease(local / 3)) - 0.08 * bounce : -0.6;
  const pipAt: V3 = [x, 0, 0.1];
  const push = walk ? 0.6 + 0.4 * Math.abs(Math.sin(t * 6)) : 0.5;
  const pose = walk
    ? { pedal: 0.6, phase: t * 30, spread: 0.3, armsUp: 0.35, fear: bounce > 0.1 ? 1 : 0.3, mouth: 0.6, blink: 0.4, squash: 0.96 + 0.04 * Math.sin(t * 6), lookX: 0.1 }
    : { cover: 1, fear: 1, mouth: 0.9, squash: 0.97 + 0.03 * Math.sin(t * 9), tuck: 0.12, lookY: 0.1 };
  const c = walk
    ? camLerp(cam([-0.5, 0.85, 2.4], [-0.6, 0.58, 0.1], 44), cam([-0.52, 0.8, 2.1], [-0.6, 0.6, 0.1], 44), ease(k))
    : camLerp(cam([-0.5, 0.78, 1.9], [-0.6, 0.62, 0.1], 42), cam([-0.52, 0.75, 1.65], [-0.6, 0.63, 0.1], 42), ease(k));
  return (
    <>
      <NoEnv />
      <CameraRig c={c} shake={shakeV(t, bounce > 0.5 ? 0.01 : 0)} />
      <Exposure value={0.75} />
      <color attach="background" args={["#040812"]} />
      <ambientLight intensity={0.35} color="#6f9cd0" />
      <directionalLight position={[1, 2, 3]} intensity={1.6} color="#bfe0ff" />
      <pointLight position={[0.2, 0.7, 0.6]} intensity={1.2} distance={3} color="#7fc8ff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#0b1424" roughness={0.9} />
      </mesh>
      <AirLattice center={[-0.2, 0, -0.05]} size={[2.4, 1.5, 0.95]} gap={0.1} pusher={[x + 0.25, 0, 0.1]} push={push} />
      <group position={pipAt} rotation={[0, 0, walk ? -0.16 + 0.1 * bounce : 0]}>
        <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: walk ? 0.95 : 0.4, scale: PIP_S, pose, fx: walk ? undefined : { cold: 0.35 } }} />
      </group>
    </>
  );
};

/* ============================ god... or statue ============================ */
const Statue: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const stone = t >= YOUD - 0.05;
  const c = stone ? camLerp(cam([0.7, 1.4, 3.0], [0, 0.82, 0], 42), cam([0.6, 1.3, 2.6], [0, 0.82, 0], 42), ease((t - YOUD) / 1.6)) : camLerp(cam([0, 0.6, 2.2], [0, 1.0, 0], 46), cam([0, 0.55, 1.9], [0, 1.05, 0], 46), ease(k * 2));
  const pose = { armsUp: 1, spread: 0.6, mouth: stone ? 0.75 : 0.6, lookY: 0.4, blink: stone ? 0 : 0.2, fear: stone ? 1 : 0 };
  return (
    <>
      <NoEnv />
      <CameraRig c={c} />
      <Exposure value={stone ? 0.7 : 0.8} />
      <color attach="background" args={[stone ? "#020203" : "#2a1a05"]} />
      <ambientLight intensity={stone ? 0.08 : 0.4} color={stone ? "#8090a0" : "#ffd27a"} />
      <spotLight position={[0.3, 3.5, 1.2]} angle={0.35} penumbra={0.6} intensity={stone ? 25 : 40} color={stone ? "#dfe6f0" : "#ffe0a0"} distance={8} castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color={stone ? "#1a1a1c" : "#3a2a10"} roughness={0.9} />
      </mesh>
      {!stone && <GodRays position={[0, 1.0, -0.4]} s={3.2} spin={t * 0.3} op={0.9} />}
      {stone && <Plinth position={[0, 0, 0]} />}
      <Actor t={stone ? YOUD : t} a={{ who: "pip", at: [0, stone ? 0.445 : 0.15 + 0.04 * Math.sin(t * 3), 0], spin: 0, scale: PIP_S, pose, fx: { bodyColor: stone ? "#8d8a84" : "#ffbf2a" } }} />
    </>
  );
};
