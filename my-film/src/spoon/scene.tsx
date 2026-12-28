import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { CameraRig, Cam, Exposure, Fog, Sun } from "../core/rig";
import { CutawayEarth, GradientSky, HillTree } from "../core/world";
import { Stars } from "../hop/props";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, lerp, lerpV, smooth } from "../kit";
import { IndoorEnv, KitchenCounter, Room } from "../shrink/objects";
import { EnvSky } from "../spin/scene";
import { TunnelLine } from "../tunnel/world";
import { EXPL, FLOOR, SLICE, Shot, THROW, shotAt } from "./timeline";
import { BreakTable, Embers, Fireball, FloorHole, NeutronStar, Scorched, Seesaw, Smoke, Spoon, Splinters, TABLE_H } from "./world";

const cam = (p: V3, l: V3, f = 40): Cam => ({ ...kcam(p, l, f), far: 9000 });
const ease = (k: number) => smooth(clamp01(k));
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({ ...a, pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) });
const shakeV = (t: number, a: number): V3 => [a * Math.sin(t * 61), a * Math.sin(t * 47 + 1), a * Math.sin(t * 53 + 2)];

/** the sky light set by the outdoor shots must not leak into the space shots */
const NoEnv: React.FC = () => {
  const scene = useThree((x) => x.scene);
  useLayoutEffect(() => {
    scene.environment = null;
  });
  return null;
};

export const PIP_S = 0.78;
export const TABLE: V3 = [-0.5, 0, 0.7];
const SPOON_AT: V3 = [TABLE[0] + 0.05, TABLE_H + 0.0, TABLE[2] + 0.05];
const SOOT_PIP = "#b8642c";
const SOOT_LEM = "#b89a30";

export const SpoonScene: React.FC<{ t: number }> = ({ t }) => {
  const sh = shotAt(t);
  const { id, k, local } = sh;
  if (id === "star") return <Space t={t} k={k} />;
  if (id === "weigh") return <Weigh t={t} local={local} k={k} />;
  if (id === "sink" || id === "wrong") return <Cutaway t={t} id={id} k={k} local={local} />;
  if (id === "dino") return <Dino t={t} k={k} local={local} />;
  if (id === "double" || id === "catch") return <After t={t} id={id} k={k} local={local} />;
  return <Kitchen t={t} id={id} k={k} local={local} />;
};

/* ============================ kitchen ============================ */
const Kitchen: React.FC<{ t: number; id: Shot; k: number; local: number }> = ({ t, id, k, local }) => {
  let c: Cam;
  let brk = 0;
  let bow = 0;
  let splAge = -1;
  let hole = 0;
  let spoonY = SPOON_AT[1];
  let spoonTilt = 0;
  let glow = 0.6;
  let swell = 0;
  let shake = 0;
  let pip: { at: V3; spin: number; pose: Record<string, number>; lift?: number; rot?: V3; fx?: Record<string, number> } = { at: [TABLE[0] + 0.95, 0, TABLE[2] + 0.75], spin: -0.5, pose: {} };
  let lem: { at: V3; spin: number; pose: Record<string, number>; lift?: number; rot?: V3 } | null = { at: [1.75, 0, 0.0], spin: -0.7, pose: {} };
  let fire = -1;
  let halo = 0.5;

  if (id === "smash") {
    // frame 0, the flash-forward: the spoon lands, the table snaps, Pip screams
    const imp = 0.38;
    const a = local - imp;
    spoonY = a < 0 ? TABLE_H + 0.42 * (-a / imp) ** 1.2 : TABLE_H - 3.5 * a - 8 * a * a;
    spoonTilt = 0.5;
    brk = a < 0 ? 0 : clamp01(a / 0.12);
    splAge = a;
    hole = a > 0.1 ? clamp01((a - 0.1) / 0.25) : 0;
    glow = 1;
    shake = a > 0 && a < 0.45 ? 0.03 * (1 - a / 0.45) : 0.004;
    const scared = a > 0 ? 1 : 0.85;
    pip = {
      at: [-0.55, 0, 0.2],
      spin: 0.1,
      lift: a > 0 ? Math.max(0, 0.16 * Math.sin(Math.min(Math.PI, a * 6))) : 0,
      pose: { fear: 1, mouth: 0.5 + 0.5 * scared, spread: scared, armsUp: 0.9 * scared, flail: 0.6 * scared, phase: t * 60, lookX: 0.05, lookY: a > 0 ? -0.35 : -0.1, tilt: 0.12 * scared },
    };
    lem = null;
    c = camLerp(cam([-0.25, 1.3, 2.15], [-0.45, 0.45, 0.5], 50), cam([-0.3, 1.15, 1.75], [-0.45, 0.5, 0.5], 50), ease(local / 1.5));
  } else if (id === "bet") {
    // Lemon at the counter, daring him; Pip sizing up the spoon behind
    lem = { at: [0.7, 0, 1.35], spin: 0.2, pose: { mouth: 0.25 + 0.3 * Math.abs(Math.sin(t * 11)), tilt: -0.14, lookX: -0.25, wave: 0.6, wavePhase: t * 4 } };
    pip = { at: [-0.1, 0, 0.2], spin: -0.3, pose: { lookY: -0.4, lookX: -0.3, mouth: 0.15 } };
    c = camLerp(cam([0.95, 0.8, 2.9], [0.2, 0.38, 0.8], 42), cam([0.9, 0.78, 2.7], [0.2, 0.4, 0.8], 42), ease(k));
  } else if (id === "lift") {
    // Pip pulls with everything he has; nothing moves but the table
    const pull = Math.sin(local * 9);
    bow = 0.5 + 0.5 * Math.abs(pull);
    halo = 0.12;
    glow = 0.25;
    // side-on: Pip grips the handle end and leans back with everything he has
    pip = {
      at: [SPOON_AT[0] - 0.42, 0, TABLE[2] + 0.05],
      spin: 0.95,
      rot: [0, 0, 0.2 + 0.06 * pull],
      pose: { clasp: 1, squash: 0.92 + 0.03 * pull, mouth: 0.05, blink: 0.6, lookX: 0.3, lookY: -0.3, pedal: 0.5, phase: t * 50 },
    };
    lem = null;
    c = camLerp(cam([0.05, 0.85, 2.55], [-0.78, 0.42, 0.75], 46), cam([0.0, 0.82, 2.3], [-0.78, 0.42, 0.75], 46), ease(k));
    shake = 0.003;
  } else if (id === "slice") {
    // the table gives up, the spoon goes through the floor
    const a = t - SLICE;
    brk = clamp01(a / 0.14);
    splAge = a;
    spoonY = a < 0 ? TABLE_H : TABLE_H - 2.6 * a - 6 * a * a;
    hole = t > FLOOR - 0.15 ? clamp01((t - FLOOR + 0.15) / 0.3) : 0;
    glow = 1;
    pip = {
      at: [SPOON_AT[0] - 0.15, 0, TABLE[2] - 0.5 - 0.4 * clamp01(a * 3)],
      spin: 0,
      lift: a > 0 ? Math.max(0, 0.2 * Math.sin(Math.min(Math.PI, a * 5))) : 0,
      pose: { fear: 1, spread: 1, armsUp: 0.8, mouth: 1, flail: 1, phase: t * 60, lookY: -0.5 },
    };
    lem = { at: [0.45, 0, 0.9], spin: -0.75, pose: { fear: 1, cover: 0.6, mouth: 0.8, lookY: -0.3 } };
    shake = a > 0 && a < 0.5 ? 0.025 * (1 - a / 0.5) : 0;
    c = camLerp(cam([0.45, 1.0, 2.75], [-0.4, 0.45, 0.55], 48), cam([0.2, 1.45, 2.2], [-0.45, 0.05, 0.75], 50), ease((t - FLOOR + 0.2) / 0.8));
  } else {
    // "out": rewind to the intact table; the spoon swells; then the blast
    const pre = id === "out";
    swell = pre ? clamp01(k) ** 2 : 1;
    glow = 1;
    pip = { at: [TABLE[0] - 0.36 - 0.12 * swell, 0, TABLE[2] + 0.25], spin: 0.45, pose: { fear: 0.6 + 0.4 * swell, cover: 0.35 * swell, lookX: 0.3, lookY: -0.2, mouth: 0.5 + 0.5 * swell } };
    lem = { at: [TABLE[0] + 0.38 + 0.12 * swell, 0, TABLE[2] + 0.2], spin: -0.45, pose: { fear: 0.55 + 0.45 * swell, spread: swell, mouth: 0.4 + 0.6 * swell, lookX: -0.3, lookY: -0.2 } };
    shake = 0.004 + 0.012 * swell;
    c = camLerp(cam([-0.45, 1.05, 3.2], [-0.45, 0.45, 0.75], 50), cam([-0.45, 0.95, 2.65], [-0.45, 0.48, 0.75], 50), ease(k));
    if (!pre) {
      fire = t - EXPL;
      const f = clamp01(fire / 0.6);
      shake = 0.06 * (1 - f * 0.5);
      pip = { ...pip, at: lerpV(pip.at, [-0.9, 0.6, 2.6], f), rot: [f * 3, 0, f * 2], pose: { fear: 1, spread: 1, armsUp: 1, mouth: 1, flail: 1, phase: t * 60 } };
      lem = lem && { ...lem, at: lerpV(lem.at, [0.9, 0.7, 2.4], f), rot: [-f * 2.5, 0, -f * 3], pose: { fear: 1, spread: 1, armsUp: 1, mouth: 1, flail: 1, phase: t * 60 } };
    }
  }
  const showSpoon = spoonY > -0.6 && fire < 0;
  return (
    <>
      <CameraRig c={c} shake={shakeV(t, shake)} />
      <Exposure value={0.6 - 0.3 * swell * (fire < 0 ? 1 : 0)} />
      <IndoorEnv intensity={0.5 * (1 - 0.7 * swell)} />
      <Room fogDensity={0.02} fogColor="#efe3d2" />
      <KitchenCounter x0={0.6} />
      <directionalLight position={[-3, 4, 3]} intensity={2.2} color="#fff4e2" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} />
      <ambientLight intensity={0.25} />
      {fire < 0 && <BreakTable position={TABLE} brk={brk} bow={bow} />}
      {splAge >= 0 && fire < 0 && <Splinters age={splAge} at={[TABLE[0], TABLE_H, TABLE[2]]} />}
      <FloorHole position={[SPOON_AT[0], 0, SPOON_AT[2]]} open={hole} glow={hole} />
      {showSpoon && (
        <group position={[SPOON_AT[0], spoonY, SPOON_AT[2]]} rotation={[0, 0.6, spoonTilt]}>
          <group scale={1.7}>
            <Spoon glow={glow} swell={swell} t={t} halo={halo} />
          </group>
          {swell > 0 && (
            <mesh position={[0.08, 0.08, 0]} scale={0.03 + 0.22 * swell * swell * (1 + 0.06 * Math.sin(t * 45))}>
              <sphereGeometry args={[1, 32, 16]} />
              <meshBasicMaterial color="#7cc4ff" toneMapped={false} />
            </mesh>
          )}
          {swell > 0 && (
            <mesh position={[0.08, 0.08, 0]} scale={0.6 * (0.03 + 0.22 * swell * swell)}>
              <sphereGeometry args={[1, 24, 12]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
          )}
          <pointLight position={[0, 0.15, 0]} intensity={(0.6 + glow * 0.8) * Math.min(1, halo * 2) + swell * 8} distance={1.6} color="#a8d0ff" />
        </group>
      )}
      {fire >= 0 && <Fireball t={t} age={fire * 3} position={[TABLE[0], 0, TABLE[2]]} s={1.2} />}
      {fire >= 0 && <pointLight position={[TABLE[0], 1, TABLE[2]]} intensity={40} distance={12} color="#ffb060" />}
      <group position={pip.at} rotation={pip.rot ?? [0, 0, 0]}>
        <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: pip.spin, lift: pip.lift, scale: PIP_S, pose: pip.pose }} />
      </group>
      {lem && (
        <group position={lem.at} rotation={lem.rot ?? [0, 0, 0]}>
          <Actor t={t} a={{ who: "lemon", at: [0, 0, 0], spin: lem.spin, lift: lem.lift, scale: PIP_S * 0.95, pose: lem.pose }} />
        </group>
      )}
    </>
  );
};

/* ============================ the dead star ============================ */
const Space: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const c = camLerp(cam([1.2, 0.4, 7.5], [0, 0, 0], 42), cam([0.4, 0.2, 5.2], [0, 0, 0], 42), ease(k));
  // a spoonful flies off the star at the camera
  const sp = lerpV([0.3, 0.1, 1.1], [0.55, -0.3, c.pos[2] - 1.3], ease((k - 0.2) / 0.8));
  return (
    <>
      <NoEnv />
      <CameraRig c={c} />
      <Exposure value={0.8} />
      <color attach="background" args={["#020309"]} />
      <Stars count={3000} radius={1200} opacity={1} seed={8} />
      <NeutronStar t={t} r={0.9} />
      <ambientLight intensity={0.4} />
      <pointLight position={[0, 0, 0]} intensity={30} distance={20} color="#cfe6ff" />
      {k > 0.2 && (
        <group position={sp} rotation={[0.6, t * 4, 0.3]} scale={2.2}>
          <Spoon glow={1} t={t} />
        </group>
      )}
    </>
  );
};

/* ============================ the seesaw ============================ */
const CROWD = (() => {
  const who = ["pip", "lemon", "lime", "plum", "berry"];
  const out: { who: string; p: V3; spin: number; ph: number; v: number }[] = [];
  let i = 0;
  for (let row = 0; row < 3; row++)
    for (let c = 0; c < 5 - row; c++) {
      out.push({ who: who[i % 5], p: [-0.7 + c * 0.55 + row * 0.27 + ((i * 37) % 7) * 0.01, row * 0.75, ((i * 53) % 11) / 11 - 0.5], spin: ((i * 71) % 13) / 13 - 0.5, ph: i * 1.7, v: 2.4 + ((i * 29) % 9) * 0.25 });
      i++;
    }
  return out;
})();
const Weigh: React.FC<{ t: number; local: number; k: number }> = ({ t, local, k }) => {
  const slam = 0.25;
  const a = local - slam;
  const tilt = a < 0 ? 0 : 0.3 * Math.min(1, a / 0.12) + 0.02 * Math.exp(-a * 6) * Math.sin(a * 40);
  const sun: V3 = [0.4, 0.75, 0.5];
  const c = camLerp(cam([0, 2.5, 13], [0, 2.0, 0], 58), cam([0, 2.4, 12.2], [0, 2.0, 0], 58), ease(k));
  return (
    <>
      <CameraRig c={c} shake={shakeV(t, a > 0 && a < 0.3 ? 0.04 * (1 - a / 0.3) : 0)} />
      <Exposure value={0.5} />
      <Fog color="#c4dcef" density={0.006} />
      <EnvSky sun={sun} intensity={0.4} />
      <GradientSky center={c.pos} top="#2a6fd0" mid="#8cc0ec" bottom="#d3e7f4" sunDir={sun} sunCol="#fff3e0" sunAmt={1} />
      <Sun target={[0, 0, 0]} dir={sun} size={14} dist={60} color="#fff3e0" intensity={2.8} />
      <hemisphereLight args={["#d6e8ff", "#5a7a3a", 0.5]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#6aa84a" roughness={1} />
      </mesh>
      {[[-8, 0, -12], [7, 0, -14], [-14, 0, -4], [12, 0, -6], [2, 0, -22]].map((p, i) => (
        <HillTree key={i} position={p as V3} s={1.3 + (i % 3) * 0.25} seed={i + 4} />
      ))}
      <group rotation={[0, 0.25, 0]}>
        <Seesaw
          tilt={tilt}
          left={CROWD.map((m, i) => {
            const air = a > 0 ? Math.max(0, (m.v + 1.2) * a - 2.4 * a * a) : 0;
            return (
              <Actor key={i} t={t} a={{ who: m.who, at: m.p, spin: m.spin - 0.25, lift: air, scale: 0.8, pose: { fear: a > 0 ? 1 : 0, flail: a > 0 ? 1 : 0.2, spread: a > 0 ? 1 : 0.3, armsUp: a > 0 ? 1 : 0, mouth: a > 0 ? 1 : 0.3, phase: t * 60 + m.ph * 10 } }} />
            );
          })}
          right={
            <group position={[-0.2, 0.03, 0]} rotation={[0, 0.4, 0]} scale={6}>
              <Spoon glow={0.15} t={t} halo={0.35} />
            </group>
          }
        />
      </group>
    </>
  );
};

/* ============================ cutaway: down to the core (or so they say) ============================ */
const Cutaway: React.FC<{ t: number; id: Shot; k: number; local: number }> = ({ t, id, k }) => {
  const u = id === "sink" ? 0.5 * smooth(clamp01(k * 1.15)) ** 1.3 : 0.5;
  const tt = id === "wrong" ? shotAt(t).from : t; // freeze the Earth's spin on "wrong"
  const c = id === "sink" ? camLerp(cam([0.45, 0.55, 4.3], [0, 0.05, 0], 40), cam([0.3, 0.42, 3.7], [0, 0.0, 0], 40), ease(k)) : cam([0.3, 0.42, 3.7], [0, 0.0, 0], 40);
  return (
    <>
      <NoEnv />
      <CameraRig c={{ ...c, near: 0.01, far: 5000 }} />
      <Exposure value={0.8} />
      <color attach="background" args={["#020309"]} />
      <Stars count={3000} radius={1200} opacity={1} seed={5} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[6, 3, 4]} intensity={2.6} color="#fff4e6" />
      <CutawayEarth heat={1} t={tt} spin={Math.PI / 4} tilt={-0.22} />
      <TunnelLine u={u} trail={0} tilt={-0.22} glow={1} />
    </>
  );
};

/* ============================ thousands of dino asteroids ============================ */
const Dino: React.FC<{ t: number; k: number; local: number }> = ({ t, k, local }) => {
  const sun: V3 = [-0.2, 0.12, -1];
  const c = camLerp(cam([6, 2.2, 16], [0, 8, -40], 50), cam([5, 1.8, 13], [0, 10, -40], 50), ease(k));
  const age = local + 1.2;
  return (
    <>
      <CameraRig c={c} shake={shakeV(t, 0.03 * Math.exp(-local))} />
      <Exposure value={0.55} />
      <Fog color="#7a3a20" density={0.0012} />
      <EnvSky sun={sun} intensity={0.3} />
      <GradientSky center={c.pos} top="#2a1030" mid="#c2502a" bottom="#ffb070" sunDir={sun} sunCol="#ffd0a0" sunAmt={1} />
      <directionalLight position={[0, 60, -200]} intensity={4} color="#ffb070" />
      <hemisphereLight args={["#ff9a60", "#2a1a10", 0.6]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2000, 2000]} />
        <meshStandardMaterial color="#3a3020" roughness={1} />
      </mesh>
      {[[-14, 0, -30], [10, 0, -38], [-26, 0, -60], [24, 0, -70], [-6, 0, -90]].map((p, i) => (
        <HillTree key={i} position={p as V3} s={1.8 + (i % 3) * 0.4} seed={i + 9} />
      ))}
      <Fireball t={t} age={age} position={[0, 0, -420]} s={110} />
    </>
  );
};

/* ============================ aftermath: double or nothing? ============================ */
const After: React.FC<{ t: number; id: Shot; k: number; local: number }> = ({ t, id, k }) => {
  const sun: V3 = [-0.3, 0.35, -1];
  const throwK = id === "catch" ? clamp01((t - THROW + 0.15) / 0.55) : 0;
  const c =
    id === "double"
      ? camLerp(cam([0.1, 0.85, 3.6], [0, 0.3, 0], 44), cam([0.1, 0.82, 3.2], [0, 0.32, 0], 44), ease(k))
      : camLerp(cam([0.8, 0.8, 2.3], [0.38, 0.38, 0], 44), cam([0.8, 0.78, 2.15], [0.38, 0.4, 0], 44), ease(k));
  const lemAt: V3 = [0.42, 0, 0.05];
  const hand: V3 = [lemAt[0] + 0.12, 0.62, lemAt[2] + 0.2];
  const sp = lerpV(hand, [c.pos[0] - 0.02, c.pos[1] - 0.02, c.pos[2] - 0.12], ease(throwK) ** 1.6);
  return (
    <>
      <CameraRig c={c} />
      <Exposure value={0.6} />
      <Fog color="#5a3a2a" density={0.04} />
      <EnvSky sun={sun} intensity={0.12} />
      <GradientSky center={c.pos} top="#3a2030" mid="#a8502a" bottom="#e8a070" sunDir={sun} sunCol="#ffc090" sunAmt={1} />
      <directionalLight position={[-2, 3, 3]} intensity={2.2} color="#ffd0a0" />
      <directionalLight position={[0.5, 1.2, 4]} intensity={1.3} color="#ffe6cc" />
      <hemisphereLight args={["#ffb080", "#2a1a10", 0.8]} />
      <Scorched />
      <Smoke t={t} center={[0, 0, -2.5]} />
      <Embers t={t} center={[0, 0, -1]} />
      <Actor t={t} a={{ who: "pip", at: [-0.38, 0, 0], spin: 0.3, scale: PIP_S, fx: { bodyColor: SOOT_PIP }, pose: { mouth: 0.02, blink: 0.5, lookX: 0.35, tilt: 0.05, squash: 0.97 } }} />
      <Actor
        t={t}
        a={{ who: "lemon", at: lemAt, spin: -0.35, scale: PIP_S * 0.95, fx: { bodyColor: SOOT_LEM }, pose: id === "double" ? { mouth: 0.3 + 0.3 * Math.abs(Math.sin(t * 9)), wave: 1, wavePhase: 0.6, lookX: -0.35, tilt: -0.1 } : { armsUp: 0.8 * (1 - throwK), mouth: 0.6, lookX: 0.1 } }}
      />
      {/* the spare teaspoon: held up, then thrown at the camera */}
      <group position={id === "double" ? hand : sp} rotation={[0.3 + throwK * 8, 0.6, 0.4 + throwK * 3]} scale={1.2}>
        <Spoon glow={1} t={t} halo={throwK > 0.3 ? 0.3 : 1} />
      </group>
      <pointLight position={hand} intensity={2} distance={2} color="#a8d0ff" />
      
    </>
  );
};
