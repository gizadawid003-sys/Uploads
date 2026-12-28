import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CameraRig, Cam, Exposure, Fog, Sun } from "../core/rig";
import { CutawayEarth, GradientSky, HillTree } from "../core/world";
import { Stars } from "../hop/props";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, lerp, lerpV, smooth, win } from "../kit";
import { EnvSky } from "../spin/scene";
import { TideSea } from "../moon/world";
import { GRAV0, POP, Shot, shotAt } from "./timeline";
import { Grit, Islands, Park, Shaft, Splash, TunnelLine } from "./world";

const cam = (p: V3, l: V3, f = 40): Cam => ({ ...kcam(p, l, f), far: 9000 });
const ease = (k: number) => smooth(clamp01(k));
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({ ...a, pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) });
const mixC = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k)).getHexString();
const shakeV = (t: number, a: number): V3 => [a * Math.sin(t * 61), a * Math.sin(t * 47 + 1), a * Math.sin(t * 53 + 2)];

/* Pip's trip as a fraction through the tunnel, for the cutaways */
export const cutU = (id: Shot, t: number, k: number) => {
  if (id === "cut1") return 0.23 * smooth(clamp01(k * 1.1)) ** 1.4;
  if (id === "slow") return 0.5 + 0.5 * Math.sin((Math.PI / 2) * clamp01(k));
  if (id === "loop") return 0.5 - 0.5 * Math.cos(t * 9.5);
  return 0;
};

type Fall = { base: string; glow: number; fog: string; fogLen: number; blur: number; speed: number; scroll: number; light: string };
const CRUST: Fall = { base: "#7a5a3e", glow: 0, fog: "#020101", fogLen: 30, blur: 0, speed: 8, scroll: 0, light: "#ffffff" };

const pipShaft = (t: number, flail: number, spread: number, pitch: number, extra: Record<string, number> = {}) => ({ flail, spread, pitch, mouth: 0.7, armsUp: 0.6 * flail, phase: t * 60, ...extra });

export const TunnelScene: React.FC<{ t: number }> = ({ t }) => {
  const sh = shotAt(t);
  const { id, k, local } = sh;
  if (id === "cut1" || id === "slow" || id === "loop") return <Cutaway t={t} id={id} k={k} />;
  if (id === "fall" || id === "speed" || id === "hot" || id === "centre") return <InShaft t={t} id={id} k={k} local={local} />;
  if (id === "pop" || id === "wide" || id === "hang" || id === "back") return <Ocean t={t} id={id} k={k} local={local} />;
  return <ParkView t={t} id={id} k={k} local={local} />;
};

/** the sky light set by the outdoor shots must not leak into the shaft / space shots
 *  (frames render in one long-lived scene) */
const NoEnv: React.FC = () => {
  const scene = useThree((x) => x.scene);
  useLayoutEffect(() => {
    scene.environment = null;
  });
  return null;
};

/* ============================ park ============================ */
const ParkView: React.FC<{ t: number; id: Shot; k: number; local: number }> = ({ t, id, k, local }) => {
  let c: Cam;
  let pip: React.ReactNode;
  if (id === "jump") {
    // frame 0: Pip is already mid-leap over the hole
    const tt = t + 0.25;
    const x = lerp(-1.1, 0, clamp01(tt / 0.75));
    const y = 1.25 + 1.2 * tt - 2.3 * tt * tt;
    c = camLerp(cam([0.5, 7.0, 2.6], [-0.3, -0.4, 0], 50), cam([0.3, 4.2, 1.3], [0, -6, 0], 56), ease(local / 2.4));
    pip = (
      <group position={[x, y, 0.1 * tt]} rotation={[0.3 * tt, 0, 0.2 * tt]}>
        <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: 0.4, pose: { armsUp: 1, flail: 1, mouth: 1, spread: 0.4, lookY: -0.3, phase: t * 60 } }} />
      </group>
    );
  } else {
    c = camLerp(cam([-1.6, 2.6, 7.0], [-1.1, 0.5, 0.2], 46), cam([-1.5, 2.4, 6.3], [-1.1, 0.55, 0.2], 46), ease(k));
    pip = <Actor t={t} a={{ who: "pip", at: [-1.95, 0, 0.5], spin: Math.PI / 2 + 0.2, pose: { lookY: -0.35, lookX: 0.1, mouth: 0.3, tilt: 0.12 } }} />;
  }
  const sun: V3 = [0.5, 0.8, 0.4];
  return (
    <>
      <CameraRig c={c} />
      <Exposure value={0.5} />
      <Fog color="#c4dcef" density={0.006} />
      <EnvSky sun={sun} intensity={0.4} />
      <GradientSky center={c.pos} top="#2a6fd0" mid="#8cc0ec" bottom="#d3e7f4" sunDir={sun} sunCol="#fff3e0" sunAmt={1} />
      <Sun target={[0, 0, 0]} dir={sun} size={12} dist={60} color="#fff3e0" intensity={2.8} />
      <hemisphereLight args={["#d6e8ff", "#5a7a3a", 0.5]} />
      <Park />
      {[[-7, 0, -6], [6, 0, -8], [-11, 0, 3], [9, 0, 2], [-3, 0, -13], [13, 0, -12]].map((p, i) => (
        <HillTree key={i} position={p as V3} s={1.2 + (i % 3) * 0.25} seed={i + 2} />
      ))}
      {pip}
    </>
  );
};

/* ============================ shaft ============================ */
const InShaft: React.FC<{ t: number; id: Shot; k: number; local: number }> = ({ t, id, k, local }) => {
  let f = CRUST;
  let c: Cam;
  let pose = pipShaft(t, 1, 0.3, 0);
  let spin = 0.3 * t;
  let shake = 0;
  if (id === "fall") {
    f = { ...CRUST, speed: 10 + local * 6, scroll: 6 * local + 3 * local * local };
    c = camLerp(cam([0.35, -3.4, 1.0], [0, 0.6, 0], 62), cam([0.3, -2.9, 0.8], [0, 0.6, 0], 62), ease(k));
  } else if (id === "speed") {
    const v = 14 + local * 14;
    f = { ...CRUST, base: mixC("#7a5a3e", "#a8482a", k), glow: 0.08 * k, fog: mixC("#020101", "#1a0603", k), blur: 0.15 + 0.35 * k, speed: v, scroll: 30 + 14 * local + 7 * local * local, light: "#ffd0a0" };
    c = camLerp(cam([1.75, 0.9, 1.25], [0, -0.3, 0], 64), cam([1.6, 0.7, 1.2], [0, -0.35, 0], 64), ease(k));
    shake = 0.01 + 0.02 * k;
    spin = 0.95 + 0.4 * Math.sin(t * 1.3);
  } else if (id === "hot") {
    f = { base: "#ff7a1c", glow: 0.55, fog: "#ff6a10", fogLen: 18, blur: 0.6, speed: 40, scroll: 400 + 40 * local, light: "#ff9a40" };
    c = camLerp(cam([0.25, 0.45, 2.25], [0, 0.0, 0], 54), cam([0.2, 0.35, 2.0], [0, 0.0, 0], 54), ease(k));
    pose = pipShaft(t, 0.6, 0.2, 0, { cover: 0.0, mouth: 1, armsUp: 0.9 });
    spin = 0.1 + 0.25 * Math.sin(t * 1.5);
    shake = 0.02;
  } else {
    // centre: fastest, weightless, slow somersault
    f = { base: "#ffd890", glow: 0.9, fog: "#ffcf7a", fogLen: 14, blur: 1, speed: 60, scroll: 900 + 60 * local, light: "#ffe0a0" };
    const g0 = t > GRAV0 ? smooth(win(t, GRAV0, GRAV0 + 0.6)) : 0;
    c = camLerp(cam([1.9, -0.3, 1.0], [0, 0, 0], 52), cam([1.4, 0.2, 1.2], [0, 0, 0], 50), ease(k));
    pose = pipShaft(t, 0.3 * (1 - g0), 0.9, local * 1.3, { mouth: 0.4 + 0.5 * g0, armsUp: 0.2 });
    spin = 1.0 + 0.35 * Math.sin(local * 1.2);
    shake = 0.015 * (1 - g0);
  }
  return (
    <>
      <NoEnv />
      <CameraRig c={c} shake={shakeV(t, shake)} />
      <Exposure value={id === "fall" || id === "speed" ? 0.8 : 0.55} />
      <color attach="background" args={[f.fog]} />
      <Fog color={f.fog} density={1.3 / f.fogLen} />
      <Shaft scroll={f.scroll} blur={f.blur} base={f.base} glow={f.glow} fog={f.fog} fogLen={f.fogLen} />
      <Grit t={t} speed={f.speed} color={id === "fall" || id === "speed" ? "#d9c3a0" : "#fff2c0"} />
      {id === "fall" && (
        <mesh position={[0, 70 + local * 30, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[2.4, 48]} />
          <meshBasicMaterial color="#cfe6ff" toneMapped={false} />
        </mesh>
      )}
      <ambientLight intensity={0.3} color={f.light} />
      <pointLight position={[0, 3, 0]} intensity={id === "fall" ? 4 : 2.5} distance={12} color={id === "fall" ? "#e8f2ff" : f.light} />
      <pointLight position={[1.4, -1, 1.2]} intensity={1.5 + f.glow * 2.5} distance={8} color={f.light} />
      <directionalLight position={[2, 1, 3]} intensity={0.7} color="#ffffff" />
      <group rotation={[pose.pitch ?? 0, spin, 0.15 * Math.sin(t * 2)]}>
        <group position={[0, -0.75, 0]}>
          <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: 0, pose: { ...pose, pitch: 0 } }} />
        </group>
      </group>
    </>
  );
};

/* ============================ cutaway ============================ */
const Cutaway: React.FC<{ t: number; id: Shot; k: number }> = ({ t, id, k }) => {
  const u = cutU(id, t, k);
  const c =
    id === "loop"
      ? camLerp(cam([0.25, 0.3, 4.6], [0, -0.05, 0], 40), cam([0.2, 0.25, 4.1], [0, -0.05, 0], 40), ease(k))
      : camLerp(cam([0.45, 0.55, 4.3], [0, 0.05, 0], 40), cam([0.3, 0.42, 3.7], [0, 0.0, 0], 40), ease(k));
  const trail = id === "slow" ? Math.min(0.5, u - 0.5) : 0;
  return (
    <>
      <NoEnv />
      <CameraRig c={{ ...c, near: 0.01, far: 5000 }} />
      <Exposure value={0.8} />
      <color attach="background" args={["#020309"]} />
      <Stars count={3000} radius={1200} opacity={1} seed={5} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[6, 3, 4]} intensity={2.6} color="#fff4e6" />
      <CutawayEarth heat={1} t={t} spin={Math.PI / 4} tilt={-0.22} />
      <TunnelLine u={u} trail={id === "slow" ? -trail * 2 : 0} tilt={-0.22} glow={1} />
    </>
  );
};

/* ============================ ocean ============================ */
const AT: V3 = [0, 0, -300];
/** Pip's height above the sea after popping out at POP (slows, stops, falls back) */
export const popY = (t: number) => {
  const x = t - POP;
  if (x < 0) return -1.2;
  const T = 4.2; // reach the top (slowed for the story)
  if (x < T) return 9 * Math.sin((Math.PI / 2) * (x / T));
  const H = 2.1; // the hang
  return x < T + H ? 9 : 9 - 9 * Math.pow((x - T - H) / 2.2, 2);
};
const Ocean: React.FC<{ t: number; id: Shot; k: number; local: number }> = ({ t, id, k, local }) => {
  const y = popY(t);
  const vy = popY(t + 0.02) - y;
  let c: Cam;
  let pose: Record<string, number> = { armsUp: 0.9, spread: 0.3, mouth: 0.8, phase: t * 60 };
  if (id === "pop") {
    c = camLerp(cam([2.4, 0.6, AT[2] + 6.5], [0, 1.6, AT[2]], 50), cam([2.6, 1.3, AT[2] + 8.5], [0, 3.6, AT[2]], 52), ease(k));
  } else if (id === "wide") {
    c = camLerp(cam([6, 1.2, AT[2] + 20], [0, 6.2, AT[2]], 46), cam([5, 2.2, AT[2] + 17], [0, 8.4, AT[2]], 44), ease(k));
    pose = { armsUp: 0.2, spread: 0.6, mouth: 0.4, lookX: -0.4 + 0.8 * k, phase: t * 60 };
  } else if (id === "hang") {
    c = camLerp(cam([2.2, y + 0.6, AT[2] + 3.4], [0, y + 0.5, AT[2]], 40), cam([-1.6, y + 0.8, AT[2] + 3.0], [0, y + 0.5, AT[2]], 40), ease(k));
    pose = { spread: 0.5, mouth: 0.15, lookX: Math.sin(local * 3) * 0.5, lookY: -0.3, tilt: 0.1 * Math.sin(local * 2) };
  } else {
    c = cam([2.8, Math.max(0.5, y + 1.6), AT[2] + 6], [0, Math.max(0, y), AT[2]], 52);
    pose = { armsUp: 1, flail: 1, mouth: 1, phase: t * 60 };
  }
  const sun: V3 = [0.45, 0.6, 0.65];
  const splashAge = t - POP;
  const plunge = id === "back" ? t - (POP + 4.2 + 2.1 + 2.2) : -1;
  return (
    <>
      <CameraRig c={c} shake={shakeV(t, id === "pop" && splashAge < 0.4 && splashAge > 0 ? 0.03 : 0)} />
      <Exposure value={0.48} />
      <Fog color="#bcd8ec" density={0.0005} />
      <EnvSky sun={sun} intensity={0.4} />
      <GradientSky center={c.pos} top="#2266c8" mid="#86bde9" bottom="#d0e6f4" sunDir={sun} sunCol="#fff3e0" sunAmt={1} />
      <Sun target={AT} dir={sun} size={20} dist={100} color="#fff3e0" intensity={2.8} />
      <hemisphereLight args={["#d6e8ff", "#2a5a7a", 0.5]} />
      <TideSea t={t} bulgeH={0} wallZ={0} wallH={0} />
      <Islands />
      <Splash position={AT} age={splashAge} s={1.1} />
      {plunge > 0 && <Splash position={AT} age={plunge} s={0.9} />}
      {y > -1.1 && (
        <group position={[AT[0], y, AT[2]]} rotation={[0, 0, vy > 0 ? 0 : 0.2]}>
          <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: id === "hang" ? 0.3 : 0.5, pose }} />
        </group>
      )}
    </>
  );
};
