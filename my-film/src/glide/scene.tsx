import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { CameraRig, Cam, Exposure } from "../core/rig";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, lerp, lerpV, smooth } from "../kit";
import { Fields } from "../drop/world";
import { Cloud, PhysicalSky } from "../hop/props";
import { Arrow3 } from "../hoops/world";
import { DIED, DOWN, EIGHTY, POPS, SEVENTEEN, S_DIST, S_GLIDE, S_LAND, S_RATIO, S_REAL, TOUCH, shotAt } from "./timeline";
import { CloudDeck, Cockpit, Dashes, Island, Jet, RangeRing, Sea, Yoke } from "./world";

const cam = (p: V3, l: V3, f = 44): Cam => ({ ...kcam(p, l, f), near: 0.02, far: 20000 });
const ease = (k: number) => smooth(clamp01(k));
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({ ...a, pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) });
const shakeV = (t: number, a: number): V3 => [a * Math.sin(t * 61), a * Math.sin(t * 47 + 1), a * Math.sin(t * 53 + 2)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const PIP_S = 0.78;
const LEM_S = PIP_S * 0.95;
const PIP_AT: V3 = [0.42, 0.22, -0.14];
const LEM_AT: V3 = [-0.42, 0.22, -0.14];

/** fan angle: full spin, spooling down after DIED, then a slow windmill */
const fanAngle = (t: number) => {
  const T = 1.4;
  if (t < DIED) return t * 40;
  const u = Math.min(t - DIED, T);
  return DIED * 40 + 40 * (u - (u * u) / (2 * T)) + Math.max(0, t - DIED - T) * 2.5;
};
const smokeAt = (t: number) => (t < DIED ? 0 : Math.max(0, 1 - (t - DIED) / 3.5));

const NoEnv: React.FC = () => {
  const scene = useThree((x) => x.scene);
  useLayoutEffect(() => {
    scene.environment = null;
  });
  return null;
};

const Cruise: React.FC<{ t: number; deck?: number }> = ({ t, deck = -60 }) => (
  <>
    <PhysicalSky sun={[0.6, 0.45, 0.4]} turbidity={1.2} rayleigh={3.2} envIntensity={0.45} />
    <directionalLight position={[60, 45, 40]} intensity={2.8} color="#fff3e0" />
    <hemisphereLight args={["#bcd8ff", "#dfe6ee", 0.6]} />
    <CloudDeck y={deck} scroll={t * 0.05} />
    {Array.from({ length: 12 }).map((_, i) => {
      const a = i * 2.3;
      const x = ((i * 53 - t * 30) % 300) + 150;
      return <Cloud key={i} position={[x - 150, deck + 4 + (i % 3) * 2, Math.sin(a) * 60 - 20]} s={3 + (i % 3)} seed={i + 2} opacity={0.9} />;
    })}
  </>
);

const Crew: React.FC<{ t: number; pip: Record<string, number>; lem: Record<string, number>; lemYoke?: boolean }> = ({ t, pip, lem, lemYoke = true }) => (
  <>
    <Actor t={t} a={{ who: "pip", at: PIP_AT, spin: 0, scale: PIP_S, pose: { clasp: 1, ...pip }, both: <Yoke /> }} />
    <Actor t={t} a={{ who: "lemon", at: LEM_AT, spin: 0, scale: LEM_S, pose: { clasp: lemYoke ? 1 : 0, ...lem }, both: lemYoke ? <Yoke /> : undefined }} />
  </>
);

export const GlideScene: React.FC<{ t: number }> = ({ t }) => {
  const { id, k, local } = shotAt(t);
  let c: Cam;
  let shake = 0.002;
  let body: React.ReactNode = null;
  const fan = fanAngle(t);
  const smoke = smokeAt(t);
  const talk = (amt = 0.45) => 0.3 + amt * Math.abs(Math.sin(t * 11));

  if (id === "hook" || id === "lem" || id === "clap" || id === "end") {
    const alarm = id === "hook" || id === "lem" ? 1 : 0;
    const fear = id === "hook" || id === "lem";
    let pip: Record<string, number> = fear ? { fear: ease(t / 0.25), mouth: 0.9, lookX: -0.15, lookY: 0.1, squash: 1 + 0.02 * Math.sin(t * 30) } : { mouth: 0.08, blink: 0.48, lookX: -0.75, tilt: 0.06 };
    let lem: Record<string, number> = fear ? { fear: 1, mouth: talk(0.5), spread: 0.85, flail: 1, phase: t * 60, lookX: 0.2 } : { mouth: 0.75, blink: 0.1, lookX: 0.3, tilt: -0.08 };
    let lemYoke = !fear;
    if (id === "clap" || id === "end") {
      // Lemon claps; Pip does not
      lem = { ...lem, clasp: 0.72 + 0.28 * Math.sin(t * 26), squash: 1 + 0.03 * Math.abs(Math.sin(t * 13)) };
      lemYoke = false;
    }
    if (id === "hook") {
      c = camLerp(cam([0.5, 1.08, 1.75], [0.42, 0.9, -0.14], 38), cam([0.48, 1.06, 1.45], [0.42, 0.91, -0.14], 38), ease(k));
      shake = 0.008;
    } else if (id === "lem") {
      c = camLerp(cam([-0.5, 1.08, 1.7], [-0.42, 0.89, -0.14], 38), cam([-0.48, 1.06, 1.45], [-0.42, 0.9, -0.14], 38), ease(k));
      shake = 0.008;
    } else if (id === "clap") {
      c = camLerp(cam([0, 1.3, 3.3], [0, 0.86, -0.14], 46), cam([0, 1.27, 3.0], [0, 0.86, -0.14], 46), ease(k));
    } else {
      pip = { ...pip, lookX: lerp(-0.75, 0.0, ease((local - 0.5) / 0.3)), lookY: 0.05 };
      c = camLerp(cam([0.46, 1.08, 1.7], [0.36, 0.9, -0.14], 38), cam([0.45, 1.06, 1.45], [0.38, 0.91, -0.14], 38), ease(k));
    }
    body = (
      <>
        <Cockpit t={t} alarm={alarm} />
        <Crew t={t} pip={pip} lem={lem} lemYoke={lemYoke} />
      </>
    );
  } else if (id === "engine") {
    c = camLerp(cam([3.4, -0.25, 3.2], [0.9, -0.75, 1.95], 40), cam([3.1, -0.3, 3.0], [0.9, -0.75, 1.95], 40), ease(k));
    shake = 0.004;
    body = (
      <>
        <Cruise t={t} />
        <Jet t={t} fanAngle={fan} smoke={smoke} />
      </>
    );
  } else if (id === "guess" || id === "no") {
    const bank = id === "guess" ? 0.12 * Math.sin(local * 0.8) : -0.05;
    c =
      id === "guess"
        ? camLerp(cam([17, 2.5, 9], [0.5, -0.3, 0], 36), cam([15, 3.2, 11], [0.5, -0.3, 0], 36), ease(k))
        : camLerp(cam([-15, 4.5, 13], [0, -0.3, 0], 38), cam([-12, 4, 15], [0.5, -0.3, 0], 38), ease(k));
    body = (
      <>
        <Cruise t={t} />
        <Jet t={t} fanAngle={fan} smoke={smoke} rotation={[bank, 0, -0.04]} />
      </>
    );
  } else if (id === "ratio") {
    // the jet as a tiny model gliding down a long, shallow line: 1 down, 17 forward (away from us)
    const u = ease((t - S_RATIO) / 2.4) * 0.12;
    const A: V3 = [0, 1, 0];
    const B: V3 = [0, 0, -17];
    const at: V3 = lerpV(A, B, u);
    const down = ease((t - DOWN + 0.1) / 0.3);
    const fwd = ease((t - SEVENTEEN + 0.1) / 0.5);
    c = camLerp(cam([0.75, 1.3, 1.5], [0, 0.55, -4], 42), cam([0.7, 1.22, 1.25], [0, 0.5, -4], 42), ease(k));
    body = (
      <>
        <PhysicalSky sun={[0.6, 0.45, 0.4]} turbidity={2} rayleigh={2.4} envIntensity={0.4} />
        <directionalLight position={[6, 5, 4]} intensity={2.6} color="#fff3e0" />
        <hemisphereLight args={["#cfe3ff", "#6a8a4a", 0.5]} />
        <Fields y={0} />
        <Jet t={t} fanAngle={fan} position={at} rotation={[0, Math.PI / 2, 0]} s={0.055} />
        {down > 0 && <Arrow3 from={add(at, [0, -0.06, 0])} pitch={-Math.PI / 2} yaw={0} len={Math.max(0.01, (at[1] - 0.1) * down)} color="#ff3b3b" w={0.035} />}
        {fwd > 0 && <Dashes a={[at[0], 0.03, at[2]]} b={[0, 0.03, -17]} n={40} k={fwd} w={0.05} />}
        <Dashes a={A} b={B} n={60} k={1} w={0.02} color="#ffffff" />
      </>
    );
  } else if (id === "rat") {
    const rat = ease((t - POPS + 0.15) / 0.35);
    c = camLerp(cam([3.6, -2.3, -3.4], [0.4, -0.75, -0.3], 34), cam([3.2, -2.1, -3.0], [0.35, -0.8, -0.3], 34), ease(k));
    shake = 0.003 + 0.004 * rat;
    body = (
      <>
        <Cruise t={t} />
        <Jet t={t} fanAngle={fan} rat={rat} />
      </>
    );
  } else if (id === "dist") {
    const R = 60 * ease((t - S_DIST - 0.2) / (EIGHTY + 0.25 - S_DIST - 0.2));
    c = camLerp(cam([0, 230, 60], [0, -20, 0], 50), cam([0, 260, 70], [0, -20, 0], 50), ease(k));
    body = (
      <>
        <NoEnv />
        <ambientLight intensity={0.6} />
        <directionalLight position={[60, 100, 40]} intensity={2.4} />
        <Sea y={-20} />
        <RangeRing r={Math.max(0.1, R)} y={-19.8} />
        <Jet t={t} fanAngle={fan} s={2.2} rat={1} />
      </>
    );
  } else if (id === "real") {
    c = camLerp(cam([-10, 27, 9], [2, 24, 0], 40), cam([-6, 26.5, 11], [3, 24, 0], 40), ease(k));
    body = (
      <>
        <PhysicalSky sun={[1, 0.05, 0.35]} turbidity={6} rayleigh={3} envIntensity={0.3} />
        <directionalLight position={[100, 6, 35]} intensity={2.2} color="#ffb070" />
        <hemisphereLight args={["#5a6f9a", "#0c2238", 0.5]} />
        <Sea scroll={t * 0.02} />
        <Jet t={t} fanAngle={fan} position={[0, 24 - (t - S_REAL) * 0.4, 0]} rotation={[0.04, 0, -0.04]} rat={1} />
      </>
    );
  } else if (id === "glide") {
    const u = (t - S_GLIDE) / (S_LAND - S_GLIDE);
    const jet: V3 = [-60 + 70 * u, 14 - 9 * u, 0];
    c = camLerp(cam(add(jet, [-13, 4, 11]), add(jet, [2.5, -1.2, 0]), 42), cam(add(jet, [-11, 3.5, 10]), add(jet, [3.5, -1.2, 0]), 42), ease(k));
    body = (
      <>
        <PhysicalSky sun={[0.5, 0.14, 0.85]} turbidity={5} rayleigh={2.6} envIntensity={0.35} />
        <directionalLight position={[40, 22, 90]} intensity={2.6} color="#ffc488" />
        <hemisphereLight args={["#8fa8d0", "#1a3348", 0.5]} />
        <Sea />
        <Island position={[230, 0, 0]} s={4} />
        <Jet t={t} fanAngle={fan} position={jet} rotation={[0, 0, -0.05]} rat={1} gear={ease((u - 0.4) / 0.4)} />
      </>
    );
  } else {
    // land: touchdown on the island runway
    const u = Math.min(1, (t - S_LAND) / (TOUCH - S_LAND));
    const x = -18 + 18 * u + Math.max(0, t - TOUCH) * 7;
    const y = 1.2 + 2.2 * (1 - u) * (1 - u);
    const puff = t > TOUCH ? clamp01(1 - (t - TOUCH) / 1.0) : 0;
    c = camLerp(cam([2, 0.6, 9], [-2, 1.4, 0], 40), cam([3.5, 0.6, 8.5], [1, 1.3, 0], 40), ease(k));
    shake = t > TOUCH && t < TOUCH + 0.4 ? 0.02 : 0.002;
    body = (
      <>
        <PhysicalSky sun={[1, 0.15, 0.35]} turbidity={5} rayleigh={2.6} envIntensity={0.35} />
        <directionalLight position={[100, 18, 35]} intensity={2.4} color="#ffc488" />
        <hemisphereLight args={["#8fa8d0", "#2c4a2a", 0.5]} />
        <Sea y={-2.5} />
        <Island position={[0, 0, 0]} s={4} />
        <Jet t={t} fanAngle={fan} position={[x, y, 0]} rotation={[0, 0, 0.05 * (1 - u)]} rat={1} gear={1} />
        {puff > 0 &&
          [0.85, -0.85].map((z) => (
            <mesh key={z} position={[x - 0.6 - (1 - puff) * 1.5, 0.2, z]} scale={0.3 + (1 - puff) * 0.9}>
              <sphereGeometry args={[1, 14, 10]} />
              <meshStandardMaterial color="#e8e8e8" transparent opacity={0.7 * puff} depthWrite={false} />
            </mesh>
          ))}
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
