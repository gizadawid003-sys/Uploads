import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { CameraRig, Cam, Exposure } from "../core/rig";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, lerp, lerpV, smooth } from "../kit";
import { Fields } from "../drop/world";
import { PhysicalSky } from "../hop/props";
import { Arrow3 } from "../hoops/world";
import { CloudDeck, Jet } from "../glide/world";
import { BIGGER, EASY, JAMS, NINE, SIX, S_WEE, shotAt } from "./timeline";
import { Cabin, Car, DiagramWall, DOOR_H, DOOR_W, HANDLE, JetDoorL1, JetExitOpen, MiniLemon, Molecules, Slide, Tarmac, carColor, slidePoint } from "./world";

const cam = (p: V3, l: V3, f = 44): Cam => ({ ...kcam(p, l, f), near: 0.02, far: 20000 });
const ease = (k: number) => smooth(clamp01(k));
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({ ...a, pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) });
const shakeV = (t: number, a: number): V3 => [a * Math.sin(t * 61), a * Math.sin(t * 47 + 1), a * Math.sin(t * 53 + 2)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const PIP_S = 0.78;
const LEM_S = PIP_S * 0.95;
const MINI = 0.42; // characters at the jet's scale
const JET_Y = 1.18; // jet centre above the tarmac with the gear down

const NoEnv: React.FC<{ bg?: string }> = ({ bg }) => {
  const scene = useThree((x) => x.scene);
  useLayoutEffect(() => {
    scene.environment = null;
  });
  return bg ? <color attach="background" args={[bg]} /> : null;
};

/** straining on the door handle */
const strain = (t: number, extra: Record<string, number> = {}) => ({
  clasp: 1,
  pitch: -0.18 + 0.03 * Math.sin(t * 23),
  squash: 0.97 + 0.03 * Math.sin(t * 19),
  tilt: 0.05 * Math.sin(t * 17),
  mouth: 0.15,
  blink: 0.55,
  ...extra,
});

const Day: React.FC = () => (
  <>
    <PhysicalSky sun={[0.5, 0.6, 0.5]} turbidity={2.4} rayleigh={2.2} envIntensity={0.45} />
    <directionalLight position={[40, 60, 30]} intensity={2.6} color="#fff3e0" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
    <hemisphereLight args={["#cfe3ff", "#6a6f78", 0.55]} />
  </>
);

export const DoorScene: React.FC<{ t: number }> = ({ t }) => {
  const { id, k } = shotAt(t);
  let c: Cam;
  let shake = 0.002;
  let body: React.ReactNode = null;
  const talk = (amt = 0.45) => 0.3 + amt * Math.abs(Math.sin(t * 11));

  if (id === "hook" || id === "pull") {
    const lemPose = id === "pull" ? strain(t, { mouth: talk(0.5), blink: 0.3, fear: 0.3 }) : strain(t);
    if (id === "hook") {
      c = camLerp(cam([1.35, 0.8, 0.3], [-0.35, 0.62, -0.72], 46), cam([1.15, 0.78, 0.2], [-0.35, 0.63, -0.72], 46), ease(k));
      shake = 0.004;
    } else {
      c = camLerp(cam([0.95, 0.76, 0.1], [-0.3, 0.64, -0.72], 40), cam([0.85, 0.75, 0.04], [-0.3, 0.65, -0.72], 40), ease(k));
      shake = 0.006;
    }
    body = (
      <>
        <Cabin rows={8} />
        <Actor t={t} a={{ who: "lemon", at: [-0.36, 0, -0.66], spin: Math.PI - 1.0, scale: LEM_S, pose: lemPose }} />
        <Actor t={t} a={{ who: "pip", at: [-0.9, 0.08, -0.3], spin: Math.PI / 2 + 0.5, scale: PIP_S * 0.92, pose: { fear: 1, mouth: 0.85, lookX: -0.2, lookY: 0.1, cover: 0.6 * ease((t - 0.6) / 0.3) } }} />
      </>
    );
  } else if (id === "guess") {
    c = camLerp(cam([5.8, 0.55, -3.9], [3.0, 0.0, -0.6], 40), cam([5.4, 0.5, -3.6], [3.0, 0.0, -0.6], 40), ease(k));
    body = (
      <>
        <PhysicalSky sun={[0.6, 0.45, 0.4]} turbidity={1.2} rayleigh={3.2} envIntensity={0.45} />
        <directionalLight position={[60, 45, -40]} intensity={2.8} color="#fff3e0" />
        <hemisphereLight args={["#bcd8ff", "#dfe6ee", 0.6]} />
        <CloudDeck y={-60} scroll={t * 0.05} />
        <group position={[0, 0.004 * Math.sin(t * 40), 0]}>
          <Jet t={t} />
          <JetDoorL1 open={0.004 * Math.abs(Math.sin(t * 30))} />
        </group>
      </>
    );
  } else if (id === "why") {
    const R = 3;
    const hi = ease((t - BIGGER + 0.1) / 0.25);
    const push = ease((t - JAMS + 0.1) / 0.3);
    c = camLerp(cam([0, 5.4, -0.9], [0, 0, -2.35], 48), cam([0, 5.0, -1.1], [0, 0, -2.4], 48), ease(k));
    body = (
      <>
        <NoEnv bg="#0b1a30" />
        <ambientLight intensity={1} />
        <DiagramWall R={R} hole={0.42} door={0.66} push={push} hi={hi} t={t} />
        <Molecules R={R} t={t} />
        {push > 0 &&
          [-0.55, -0.2, 0.2, 0.55].map((x) => <Arrow3 key={x} from={[x, 0.05, -1.95 - 0.1 * push]} pitch={0} yaw={0} len={0.55 * push + 0.01} color="#ffd23f" w={0.05} />)}
      </>
    );
  } else if (id === "force") {
    const span = SIX + 0.25 - NINE;
    c = camLerp(cam([4.6, 2.3, 5.6], [0.1, 2.0, 0], 40), cam([4.2, 2.2, 5.2], [0.1, 2.05, 0], 40), ease(k));
    body = (
      <>
        <Day />
        <Tarmac />
        {/* the door, lying flat */}
        <mesh position={[0, 0.03, 0]} castShadow>
          <boxGeometry args={[DOOR_H, 0.06, DOOR_W]} />
          <meshStandardMaterial color="#c9ccd1" roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh position={[0.72, 0.1, 0.12]}>
          <boxGeometry args={[0.06, 0.05, 0.26]} />
          <meshStandardMaterial color="#e02b2b" />
        </mesh>
        {Array.from({ length: 6 }).map((_, i) => {
          const at = NINE - 0.15 + (i * span) / 6;
          const f = ease((t - at) / 0.18);
          if (t < at) return null;
          const y = 0.06 + i * 0.62 + (1 - f) * 2.5;
          return (
            <group key={i} scale={0.7}>
              <Car position={[0.1 * Math.sin(i * 2.1), y / 0.7, 0.12 * Math.cos(i * 1.7)]} rotation={0.25 * Math.sin(i * 3.3)} color={carColor(i)} />
            </group>
          );
        })}
        <Actor t={t} a={{ who: "lemon", at: [1.15, 0, 0.15], spin: -Math.PI / 2, scale: LEM_S, pose: strain(t, { pitch: -0.3, fear: 0.5, mouth: 0.4 }) }} />
      </>
    );
  } else if (id === "crowd" || id === "lads") {
    const heave = id === "lads" ? Math.max(0, Math.sin((t - 13.9) * 9)) : 0;
    c =
      id === "crowd"
        ? camLerp(cam([0.95, 1.5, 0.05], [-6, 0.35, 0], 46), cam([0.8, 1.45, 0.05], [-6, 0.35, 0], 46), ease(k))
        : camLerp(cam([0.65, 0.76, 0.35], [-0.55, 0.64, -0.05], 40), cam([0.55, 0.75, 0.3], [-0.55, 0.65, -0.05], 40), ease(k));
    shake = 0.002 + heave * 0.01;
    const ropeA: V3 = [HANDLE[0], HANDLE[1], HANDLE[2] + 0.05];
    body = (
      <>
        <fog attach="fog" args={["#e9e6df", 4, 26]} />
        <Cabin rows={42} />
        {/* the rope: handle -> aisle -> far back */}
        <mesh position={[(ropeA[0] - 0.5) / 2, 0.68, (ropeA[2] + 0) / 2]} rotation={[0, Math.atan2(ropeA[2], 0.5 - ropeA[0]), 0]}>
          <boxGeometry args={[Math.hypot(ropeA[0] + 0.5, ropeA[2]), 0.025, 0.025]} />
          <meshStandardMaterial color="#c9a46a" />
        </mesh>
        <mesh position={[-15, 0.6, 0]}>
          <boxGeometry args={[29, 0.025, 0.025]} />
          <meshStandardMaterial color="#c9a46a" />
        </mesh>
        <Actor t={t} a={{ who: "lemon", at: [-0.55, 0, 0], spin: Math.PI / 2, scale: LEM_S, pose: strain(t, { pitch: -0.25 - 0.12 * heave, mouth: id === "lads" ? talk(0.55) : 0.2, blink: id === "lads" ? 0.1 : 0.5, fear: 0.2 }) }} />
        {Array.from({ length: 70 }).map((_, i) => (
          <MiniLemon key={i} position={[-1.15 - i * 0.42, 0, 0.04 * Math.sin(i * 1.7)]} lean={0.3 + 0.12 * heave} phase={t * 9 + i} />
        ))}
      </>
    );
  } else if (id === "real" || id === "low") {
    const fly = t * 18;
    c =
      id === "real"
        ? camLerp(cam([6.5, 0.9, -9.5], [-0.3, -0.2, 0], 36), cam([5.5, 0.6, -8.5], [-0.3, -0.2, 0], 36), ease(k))
        : camLerp(cam([1.1, 0.45, -3.2], [-0.35, 0.05, -0.6], 40), cam([0.8, 0.4, -2.8], [-0.35, 0.05, -0.6], 40), ease(k));
    shake = id === "low" ? 0.01 : 0.004;
    body = (
      <>
        <Day />
        <group position={[-(fly % 400), 0, 0]}>
          <Fields y={id === "real" ? -26 : -14} />
        </group>
        <group rotation={[0, 0, 0.05]}>
          <Jet t={t} gear={1} />
          <JetExitOpen />
          {Array.from({ length: 14 }).map((_, i) => {
            const life = (t * 2.2 + i / 14) % 1;
            return (
              <mesh key={i} position={[-0.35 - life * 2.4, 0.08 + 0.12 * Math.sin(i * 2.3), -0.62 - life * 0.4]} rotation={[0, 0, 0]}>
                <boxGeometry args={[0.4, 0.008, 0.008]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.6 * (1 - life)} />
              </mesh>
            );
          })}
        </group>
      </>
    );
  } else {
    // gate: Lemon opens the L1 door... with the slide still armed
    const open = ease((t - EASY + 0.25) / 0.5);
    const slide = ease((t - S_WEE - 0.05) / 0.45);
    const u = ease((t - S_WEE - 0.45) / 0.85);
    const after = Math.max(0, t - S_WEE - 1.3);
    let lemAt: V3 = [3.12, JET_Y - 0.26, -0.67];
    let lemPose: Record<string, number> = { clasp: 0.8 * (1 - open), wave: open, wavePhase: t * 8, mouth: 0.6, blink: 0.1 };
    if (t > S_WEE + 0.45) {
      const p = slidePoint(u);
      lemAt = add([p[0], p[1] + JET_Y - 0.08, p[2]], [0, 0, -after * 0.8]);
      lemPose = { spread: 1, mouth: 0.95, fear: 0.2, pitch: -0.5, phase: t * 60, flutter: 1, lookY: 0.3 };
      if (after > 0) lemPose = { spread: 0.6, mouth: 0.7, pitch: lerp(-0.5, 0, ease(after / 0.3)), blink: 0.3, tilt: 0.2 * Math.sin(t * 6) };
    }
    if (id === "gate") c = camLerp(cam([4.7, 1.25, -2.5], [3.1, 0.95, -0.6], 40), cam([4.5, 1.2, -2.3], [3.1, 0.95, -0.6], 40), ease(k));
    else if (id === "wee") c = camLerp(cam([6.6, 1.3, -5.6], [3.0, 0.75, -1.4], 40), cam([6.2, 1.1, -5.6], [3.1, 0.6, -2.0], 40), ease(k));
    else c = camLerp(cam([4.3, 1.18, -2.0], [3.14, 1.08, -0.6], 40), cam([4.15, 1.16, -1.85], [3.14, 1.08, -0.6], 40), ease(k));
    body = (
      <>
        <Day />
        <Tarmac />
        <group position={[0, JET_Y, 0]}>
          <Jet t={t} fanAngle={0.3} gear={1} />
          <JetDoorL1 open={open} />
          <Slide k={slide} />
        </group>
        <Actor t={t} a={{ who: "lemon", at: lemAt, spin: Math.PI, scale: LEM_S * MINI, pose: lemPose }} />
        {id === "end" && <Actor t={t} a={{ who: "pip", at: [3.16, JET_Y - 0.26, -0.67], spin: Math.PI - 0.5, scale: PIP_S * MINI, pose: { mouth: 0.08, blink: 0.45, lookY: -0.5, lookX: 0.2, tilt: -0.05 } }} />}
      </>
    );
  }
  return (
    <>
      <CameraRig c={c} shake={shakeV(t, shake)} />
      <Exposure value={0.62} />
      {body}
    </>
  );
};
