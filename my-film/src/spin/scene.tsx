import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { CameraRig, Cam, Exposure, Fog, Sun } from "../core/rig";
import { GradientSky, Palm } from "../core/world";
import { Stars } from "../hop/props";
import { Actor, ActorDef } from "../kit/actor";
import { V3, bump, cam as kcam, clamp01, lerp, lerpV, push, smooth, win } from "../kit";
import { Coconut, DeckChair, Fish, Footprints, MontageSet, SAND_Y, Sand, Sea, Seabed, SetId, Shipwreck, Tower, Umbrella, bedY } from "./world";
import { DAWN_AT, DROP_AT, DUSK_AT, HOME_AT, NIGHT_AT, PICK_AT, PLAN_B, RECEDE_FROM, RECEDE_TO, STOP_AT, WALK_AT, WIND_TO, YEAR_AT, setAt } from "./timeline";

const cam = (p: V3, l: V3, f = 40): Cam => ({ ...kcam(p, l, f), far: 9000 });
const mixC = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k)).getHexString();

/* ============================ light ============================ */
type Env = { sun: V3; sunCol: string; sunI: number; hemi: number; top: string; mid: string; bot: string; sunAmt: number; fog: string; exp: number; stars: number; frost: number; moon: number };
const DAY: Env = { sun: [0.4, 0.8, 0.55], sunCol: "#fff3e0", sunI: 2.9, hemi: 0.45, top: "#1f66d0", mid: "#79b6ea", bot: "#cfe6f4", sunAmt: 1, fog: "#bcd8ec", exp: 0.46, stars: 0, frost: 0, moon: 0 };
const DUST: Env = { ...DAY, top: "#7d8fa6", mid: "#d2b994", bot: "#e3cfa8", fog: "#d9c3a0", sunI: 2.4 };
const NIGHT: Env = { sun: [0.3, 0.6, 0.4], sunCol: "#9fb6ff", sunI: 0, hemi: 0.3, top: "#03060f", mid: "#0b1630", bot: "#1a2846", sunAmt: 0, fog: "#0b1426", exp: 0.7, stars: 1, frost: 1, moon: 1 };
const GOLD: Env = { sun: [-0.45, 0.06, -1], sunCol: "#ffb36a", sunI: 3.2, hemi: 0.4, top: "#33467e", mid: "#f2925a", bot: "#ffd9a0", sunAmt: 1.5, fog: "#eaa878", exp: 0.6, stars: 0, frost: 0, moon: 0 };
const mixEnv = (a: Env, b: Env, k: number): Env => ({
  sun: lerpV(a.sun, b.sun, k),
  sunCol: mixC(a.sunCol, b.sunCol, k),
  sunI: lerp(a.sunI, b.sunI, k),
  hemi: lerp(a.hemi, b.hemi, k),
  top: mixC(a.top, b.top, k),
  mid: mixC(a.mid, b.mid, k),
  bot: mixC(a.bot, b.bot, k),
  sunAmt: lerp(a.sunAmt, b.sunAmt, k),
  fog: mixC(a.fog, b.fog, k),
  exp: lerp(a.exp, b.exp, k),
  stars: lerp(a.stars, b.stars, k),
  frost: lerp(a.frost, b.frost, k),
  moon: lerp(a.moon, b.moon, k),
});
export const envAt = (t: number): Env => {
  if (t < STOP_AT) return DAY;
  if (t < PLAN_B + 0.5) return mixEnv(DAY, DUST, smooth(win(t, STOP_AT, 3.0)));
  if (t < DUSK_AT) return DAY;
  if (t < DAWN_AT) return mixEnv(DAY, NIGHT, smooth(win(t, DUSK_AT, NIGHT_AT)));
  return mixEnv(NIGHT, GOLD, smooth(win(t, DAWN_AT, DAWN_AT + 1.6)));
};
const envCache = new Map<string, THREE.WebGLRenderTarget>();
export const EnvSky: React.FC<{ sun: V3; intensity: number }> = ({ sun, intensity }) => {
  const { gl, scene } = useThree();
  const key = sun.map((x) => x.toFixed(1)).join(",");
  const rt = useMemo(() => {
    if (envCache.has(key)) return envCache.get(key)!;
    const sky = new Sky();
    sky.scale.setScalar(4000);
    const u = sky.material.uniforms;
    u.turbidity.value = 3;
    u.rayleigh.value = 2;
    u.mieCoefficient.value = 0.004;
    u.mieDirectionalG.value = 0.8;
    u.sunPosition.value.set(...sun).normalize();
    const pm = new THREE.PMREMGenerator(gl);
    const es = new THREE.Scene();
    es.add(sky);
    const r = pm.fromScene(es, 0, 1, 5000);
    pm.dispose();
    envCache.set(key, r);
    return r;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, key]);
  useLayoutEffect(() => {
    scene.environment = rt.texture;
    scene.environmentIntensity = intensity;
  });
  return null;
};

/* ============================ places ============================ */
const PIP0: V3 = [0, 0, 6];
const COCO: V3 = [-0.55, SAND_Y(-0.55, 6.45) + 0.12, 6.45];
const GRAB: V3 = [1.9, 0, 5.4];
const TOWER: V3 = [-3.6, 0, 3.2];
const FOOT_FROM: V3 = [11, 0, 8.6];
const FOOT_TO: V3 = [0.45, 0, 6.15];
export const seaLevel = (t: number) => (t < RECEDE_FROM ? 0.05 : lerp(0.05, -12, Math.pow(smooth(win(t, RECEDE_FROM, RECEDE_TO)), 1.3)));
const isBeach = (t: number) => t < WALK_AT || t >= HOME_AT;
const dry = (t: number) => t >= RECEDE_FROM;
const windAt = (t: number) => (t < STOP_AT || t >= PLAN_B + 0.5 ? 0 : smooth(win(t, STOP_AT, STOP_AT + 0.35)) * (1 - smooth(win(t, WIND_TO, PLAN_B + 0.4))));

/* ============================ Pip ============================ */
const crispy = (t: number) => (t < YEAR_AT || t >= NIGHT_AT + 1.5 ? 0 : smooth(win(t, YEAR_AT + 1.5, DUSK_AT - 0.5)) * (1 - smooth(win(t, DUSK_AT + 0.2, NIGHT_AT + 1.2))));
const coldAt = (t: number) => (t < NIGHT_AT ? 0 : smooth(win(t, NIGHT_AT, NIGHT_AT + 1.4)) * (1 - smooth(win(t, DAWN_AT + 0.4, DAWN_AT + 2.4))));
const holding = (t: number) => (t < STOP_AT + 0.08 || (t >= PLAN_B + 0.5 && t < DROP_AT + 0.25) || t >= PICK_AT + 0.2);
export const pipAt = (t: number): ActorDef & { roll?: number } => {
  const fx = { bodyColor: mixC("#ff7a1c", "#7a3412", crispy(t)), cold: coldAt(t) } as ActorDef["fx"];
  const held = holding(t) ? <Coconut s={0.85} /> : undefined;
  if (t < STOP_AT) return { who: "pip", at: PIP0, spin: 0.1, held, pose: { mouth: 0.45, lookY: 0.1 } };
  if (t < PLAN_B + 0.5) {
    const k = smooth(win(t, STOP_AT + 0.05, STOP_AT + 0.45));
    const hang: V3 = [GRAB[0] + 1.35, 1.5, GRAB[2] + 0.3];
    const at = lerpV(PIP0, hang, k);
    return { who: "pip", at, spin: 0, roll: (Math.PI / 2) * k + Math.sin(t * 27) * 0.07 * k, pose: { armsUp: k, flutter: 1, flail: 0.7 * k, phase: t * 60, mouth: 0.95, lookX: -0.4 } };
  }
  if (t < RECEDE_FROM + 1.2) return { who: "pip", at: PIP0, spin: 0.15, held, pose: { mouth: 0.25, tilt: 0.06, blink: t < 10.8 ? 0.5 : 0 } };
  if (t < YEAR_AT) {
    const turn = smooth(win(t, 15.0, 15.4));
    const back = bump(t, 15.4, 17.3, 0.25, 0.25);
    const run = smooth(win(t, 19.6, 22.6));
    return { who: "pip", at: [0, 0, lerp(6, -1.2, run)], spin: lerp(0.15, Math.PI, turn) - back * (Math.PI - 0.3), held, walking: t > 19.6 && t < 22.6, pose: { mouth: 0.8, armsUp: 0.4 * bump(t, 19.8, 22.4), lookY: 0.1 } };
  }
  if (t < DAWN_AT) {
    const shiv = coldAt(t) > 0.3 ? Math.sin(t * 70) * 0.025 : 0;
    return { who: "pip", at: [PIP0[0] + shiv, 0, PIP0[2]], spin: 0.25, held, fx, pose: { mouth: t > NIGHT_AT ? 0.3 : 0.35, tilt: t > 28.5 && t < 31 ? -0.08 : 0, squash: 1 - 0.06 * coldAt(t), tuck: 0.25 * coldAt(t), lookY: t > 25.5 && t < 27.8 ? 0.7 : 0, blink: crispy(t) > 0.6 && t < 31 ? 0.45 : 0 } };
  }
  if (t < WALK_AT) {
    const turn = smooth(win(t, 37.2, 37.6));
    const bend = bump(t, DROP_AT - 0.2, DROP_AT + 0.55, 0.2, 0.25);
    const walk = smooth(win(t, 40.15, WALK_AT));
    return { who: "pip", at: [lerp(0, -1.0, walk), 0, PIP0[2]], spin: lerp(0.2, -1.2, turn), held, fx, walking: t > 40.15, pose: { tuck: 0.55 * bend, mouth: 0.55, lookY: -0.4 * bend } };
  }
  if (t < HOME_AT) return { who: "pip", at: [0, 0, 0], spin: -Math.PI / 2 + 0.25, walking: true, pose: { mouth: 0.6, lookY: 0.1, lookX: -0.2 } };
  // home: walk in along the footprints, pick up the coconut
  const k = smooth(win(t, HOME_AT, 52.4));
  const at = lerpV(FOOT_FROM, [0.05, 0, 6.15], k);
  const bend = bump(t, PICK_AT - 0.25, PICK_AT + 0.5, 0.2, 0.25);
  const face = smooth(win(t, 53.6, 54.0));
  return { who: "pip", at, spin: lerp(-1.75, 0.2, face), held, walking: t < 52.4, pose: { tuck: 0.55 * bend, lookY: -0.4 * bend, mouth: 0.55, lookX: -0.3 * (1 - face) } };
};

/* ============================ cameras ============================ */
const HOOK = cam([1.0, 1.25, 14.5], [0.4, 1.7, 0], 40);
export const camAt = (t: number): Cam => {
  if (t < STOP_AT) return push(t, 0, STOP_AT, HOOK, cam([0.95, 1.2, 13.6], [0.4, 1.65, 0], 40));
  if (t < PLAN_B + 0.5) return push(t, STOP_AT, PLAN_B, cam([1.2, 1.9, 17.5], [2.2, 2.8, 0], 46), cam([1.2, 1.8, 16.0], [2.4, 2.4, 0], 46));
  if (t < 13.2) return push(t, PLAN_B + 0.5, 13.2, cam([0.8, 1.15, 12.6], [0.2, 1.45, 0], 40), cam([0.75, 1.1, 11.8], [0.2, 1.4, 0], 40));
  if (t < YEAR_AT) return push(t, 13.2, YEAR_AT, cam([0.2, 2.3, 14.0], [-0.3, 0.6, -30], 44), cam([0.1, 2.6, 12.0], [-0.3, -0.4, -40], 46));
  if (t < NIGHT_AT) return push(t, YEAR_AT, NIGHT_AT, cam([2.0, 1.4, 14.2], [-1.3, 2.0, 3.5], 42), cam([1.8, 1.35, 13.4], [-1.2, 2.0, 3.5], 42));
  if (t < DAWN_AT) return push(t, NIGHT_AT, DAWN_AT, cam([0.8, 1.2, 12.4], [0.1, 1.45, 0], 40), cam([0.7, 1.15, 11.4], [0.1, 1.4, 0], 40));
  if (t < WALK_AT) return push(t, DAWN_AT, WALK_AT, cam([1.8, 1.2, 13.6], [-1.6, 1.5, 0], 42), cam([1.6, 1.15, 12.8], [-1.8, 1.45, 0], 42));
  if (t < HOME_AT) return cam([0.4, 0.85, 5.6], [-1.0, 1.3, -3], 42);
  return push(t, HOME_AT, 56.1, cam([2.0, 1.25, 15.0], [1.6, 1.7, 0], 42), HOOK);
};
const shakeAt = (t: number): V3 => {
  const w = windAt(t);
  const jolt = t > STOP_AT && t < STOP_AT + 1 ? Math.exp(-(t - STOP_AT) * 5) * 0.25 : 0;
  const a = w * 0.04 + jolt;
  return [Math.sin(t * 73) * a, Math.cos(t * 59) * a, 0];
};

/* ============================ the sudden-stop chaos ============================ */
const streakMat = new THREE.MeshBasicMaterial({ color: "#efe0bf", transparent: true, opacity: 0.55, depthWrite: false });
const STREAKS = Array.from({ length: 140 }).map((_, i) => ({ y: 0.1 + ((i * 37) % 100) / 100 * 4.5, z: -4 + ((i * 53) % 100) / 100 * 15, off: ((i * 71) % 100) / 100 * 60, len: 1.5 + ((i * 13) % 10) / 3 }));
const Streaks: React.FC<{ t: number; w: number }> = ({ t, w }) =>
  w < 0.02 ? null : (
    <>
      {STREAKS.map((s, i) => (
        <mesh key={i} material={streakMat} position={[((s.off + t * 70) % 60) - 30, s.y, s.z]} scale={[s.len * w, 0.025, 0.025]}>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
      ))}
    </>
  );
const wallMat = new THREE.MeshPhysicalMaterial({ color: "#2a7f95", roughness: 0.2, clearcoat: 1 });
const foam = new THREE.MeshStandardMaterial({ color: "#eaf6f6", roughness: 0.6 });
const SeaWall: React.FC<{ t: number }> = ({ t }) => {
  const k = smooth(win(t, 2.6, WIND_TO));
  if (k <= 0 || t >= PLAN_B + 0.5) return null;
  const h = 6 + 140 * k;
  return (
    <group position={[40 * k, 0, -260]}>
      <mesh material={wallMat} position={[0, h / 2, 0]} scale={[900, h, 40]}>
        <boxGeometry args={[1, 1, 1]} />
      </mesh>
      <mesh material={foam} position={[0, h, 8]} scale={[900, 6, 14]}>
        <sphereGeometry args={[1, 24, 8]} />
      </mesh>
    </group>
  );
};

/* ============================ scene ============================ */
const PALMS: { p: V3; h: number; lean: number; seed: number }[] = [
  { p: [-6.8, 0, 1.4], h: 7.5, lean: 0.25, seed: 1 },
  { p: [6.8, 0, 1.6], h: 8.2, lean: 0.3, seed: 2 },
  { p: GRAB, h: 6.4, lean: 0.12, seed: 3 },
  { p: [-11, 0, 7], h: 7, lean: 0.2, seed: 4 },
  { p: [13, 0, 5], h: 7.6, lean: 0.25, seed: 5 },
];
const FISH: V3[] = [
  [-1.8, 0, -7],
  [1.2, 0, -10],
  [3.4, 0, -15],
  [-3.6, 0, -19],
];
export const SpinScene: React.FC<{ t: number }> = ({ t }) => {
  const e = envAt(t);
  const c = camAt(t);
  const pip = pipAt(t);
  const w = windAt(t);
  const lvl = seaLevel(t);
  const set = setAt(t);
  const beach = isBeach(t);
  const flyK = win(t, STOP_AT + 0.05, STOP_AT + 1.6);
  const umbrellaGone = t >= STOP_AT && t < PLAN_B + 0.5;
  const hours = t < YEAR_AT ? 11.9 + t / 3600 : t < DAWN_AT ? 12 + (t - YEAR_AT) * 2.6 : 12 + (DAWN_AT - YEAR_AT) * 2.6 + (t - DAWN_AT) * 0.4;
  return (
    <>
      <CameraRig c={c} shake={shakeAt(t)} />
      <Exposure value={e.exp} />
      <Fog color={e.fog} density={beach ? 0.00035 : 0.0016} />
      <EnvSky sun={e.sunI > 0.1 ? e.sun : [0.3, -0.2, 0.4]} intensity={lerp(0.06, 0.4, 1 - e.stars)} />
      <GradientSky center={c.pos} top={e.top} mid={e.mid} bottom={e.bot} sunDir={e.sun} sunCol={e.sunCol} sunAmt={e.sunAmt} />
      {e.stars > 0.02 && <Stars count={3000} radius={3000} opacity={e.stars} seed={4} />}
      <Sun target={beach ? [0, 0, 3] : [0, 0, -2]} dir={e.sun} size={30} dist={120} color={e.sunCol} intensity={e.sunI} />
      <hemisphereLight args={[mixC("#d6e8ff", "#3a5a9a", e.stars), mixC("#c8b48a", "#1a2030", e.stars), e.hemi]} />
      {e.moon > 0.01 && <directionalLight position={[c.pos[0] + 6, 10, c.pos[2] + 12]} intensity={1.6 * e.moon} color="#a8c0ff" />}
      <directionalLight position={[c.pos[0] + 3, c.pos[1] + 4, c.pos[2] + 8]} intensity={lerp(0.6, 0.25, e.stars)} color="#fff6ea" />
      {beach ? (
        <>
          <Sand frost={e.frost} />
          <Seabed frost={e.frost} />
          <Sea t={t} level={lvl} rush={w} tint={w > 0.1 ? "#4b8a90" : "#1f8ea8"} />
          <SeaWall t={t} />
          {dry(t) && <Shipwreck position={[-9, bedY(-70) - 0.6, -70]} rot={0.5} s={1.3} />}
          {dry(t) && t < YEAR_AT && FISH.map((p, i) => (bedY(p[2]) > lvl + 0.05 ? <Fish key={i} position={[p[0], bedY(p[2]), p[2]]} t={t} seed={i} /> : null))}
          <Tower position={TOWER} hours={hours} />
          {PALMS.map((p, i) => (
            <Palm key={i} position={p.p} h={p.h} lean={p.lean + w * (1.05 + 0.1 * Math.sin(t * 9 + i))} t={t * (1 + w * 8)} seed={p.seed} />
          ))}
          {!umbrellaGone && <Umbrella position={[2.7, 0, 3.9]} />}
          {t >= STOP_AT && t < STOP_AT + 1.6 && <Umbrella position={[2.7 + flyK * flyK * 40, flyK * 10, 3.9]} tip={flyK * 2} spin={t * 14} />}
          {!(t >= STOP_AT && t < PLAN_B + 0.5) && <DeckChair position={[3.7, 0, 5.1]} rot={-0.35} />}
          {t >= STOP_AT && t < STOP_AT + 1.2 && (
            <group position={[3.7 + flyK * 30, 0.3 + flyK * 4, 5.1]} rotation={[t * 9, 0, t * 6]}>
              <DeckChair position={[0, 0, 0]} />
            </group>
          )}
          {t >= STOP_AT && t < STOP_AT + 1.0 && (
            <group position={[0.3 + flyK * 35, 1.0 + flyK * 6, 6.1]} rotation={[t * 11, 0, t * 7]}>
              <Coconut s={0.85} />
            </group>
          )}
          {(t < WALK_AT ? t >= DROP_AT + 0.25 : t < PICK_AT + 0.2) && (
            <group position={COCO}>
              <Coconut s={0.85} />
            </group>
          )}
          {(t < STOP_AT || t >= HOME_AT) && <Footprints from={FOOT_FROM} to={FOOT_TO} n={26} />}
          <Streaks t={t} w={w} />
        </>
      ) : (
        set && <MontageSet id={set.id as SetId} shift={(t - set.from) * 1.4 - 2} />
      )}
      {pip.roll !== undefined ? (
        <group position={pip.at} rotation={[0, 0, pip.roll]}>
          <Actor t={t} a={{ ...pip, at: [0, 0, 0] }} />
        </group>
      ) : (
        <Actor t={t} a={{ ...pip, at: [pip.at[0], beach ? SAND_Y(pip.at[0], pip.at[2]) + (pip.at[2] < -1.5 ? bedY(pip.at[2]) : 0) : pip.at[1], pip.at[2]] }} />
      )}
    </>
  );
};
