import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { CameraRig, Cam, Exposure, Fog, Sun } from "../core/rig";
import { GradientSky, HillTree } from "../core/world";
import { Pigeon, Sandwich, Shrew } from "../dino/creatures";
import { Ant, Elephant } from "../giant/creatures";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, hash, lerp, lerpV, smooth } from "../kit";
import { EnvSky } from "../spin/scene";
import { ANT_GONE, HUMAN_GONE, Shot, shotAt } from "./timeline";
import * as THREE from "three";
import { leafcutterMat, AntCarpet, AntMountain, AntPose, AntRiver, AntSwarm, antTopTex, Basket, Blanket, CHAMBERS, Fungus, GrandPiano, Lawn, NEST_H, NEST_W, NestSection, Poof, TUNNELS, along } from "./world";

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
const ANT_S = 0.065;
const TILE = 1.6;
const PIP_AT: V3 = [-0.3, 0, 0.15];
const moundTex = (() => {
  const x = antTopTex("antTopDense", 260).clone();
  x.wrapS = x.wrapT = THREE.RepeatWrapping;
  x.repeat.set(3, 1.5);
  x.needsUpdate = true;
  return x;
})();
const LEM_AT: V3 = [0.55, 0, -0.15];

/** rivers of ants streaming in from every direction to the picnic */
const RIVERS: V3[][] = Array.from({ length: 9 }).map((_, i) => {
  const a = (i / 9) * Math.PI * 2 + 0.3;
  const R = 34;
  const wob = (hash(i * 3.1) - 0.5) * 1.4;
  return [0, 0.25, 0.5, 0.75, 1].map((u) => {
    const r = R * (1 - u) + 1.0 * u;
    const aa = a + wob * Math.sin(u * Math.PI) * 0.5;
    return [Math.cos(aa) * r, 0, Math.sin(aa) * r] as V3;
  });
});

/** ants converging on a point from a ring (3D, for close shots) */
const converge = (t: number, c: V3, r0: number, r1: number, speed: number, n: number, seed = 1) => (i: number): AntPose | null => {
  const a = hash(i * 1.7 + seed) * Math.PI * 2;
  const life = (hash(i * 2.3 + seed) + (t * speed) / (r1 - r0)) % 1;
  const r = r1 - (r1 - r0) * life;
  const wig = Math.sin(t * 9 + i) * 0.15;
  return { p: [c[0] + Math.cos(a) * r, 0, c[2] + Math.sin(a) * r], h: -a - Math.PI / 2 + wig + Math.PI, s: ANT_S * (0.8 + 0.4 * hash(i)), step: t * 14 + i * 0.37, pitch: 0 };
};

export const AntsScene: React.FC<{ t: number }> = ({ t }) => {
  const sh = shotAt(t);
  const { id, k, local } = sh;
  if (id === "macro") return <Macro t={t} k={k} local={local} />;
  if (id === "farm") return <Farm t={t} k={k} />;
  if (id === "mountain") return <Mountain t={t} k={k} local={local} />;
  return <Picnic t={t} id={id} k={k} local={local} />;
};

/* ============================ sky + park ============================ */
const Park: React.FC<{ c: Cam; trees?: boolean }> = ({ c, trees = true }) => {
  const sun: V3 = [0.45, 0.75, 0.5];
  return (
    <>
      <Exposure value={0.5} />
      <Fog color="#c4dcef" density={0.006} />
      <EnvSky sun={sun} intensity={0.4} />
      <GradientSky center={c.pos} top="#2a6fd0" mid="#8cc0ec" bottom="#d3e7f4" sunDir={sun} sunCol="#fff3e0" sunAmt={1} />
      <Sun target={[0, 0, 0]} dir={sun} size={10} dist={60} color="#fff3e0" intensity={2.6} />
      <hemisphereLight args={["#d6e8ff", "#5a7a3a", 0.55]} />
      <Lawn />
      {trees &&
        [[-6, 0, -7], [5.5, 0, -8], [-10, 0, 2], [9, 0, 1], [-3, 0, -14], [12, 0, -13], [-15, 0, -10], [2, 0, -20]].map((p, i) => (
          <HillTree key={i} position={p as V3} s={1.2 + (i % 3) * 0.25} seed={i + 2} />
        ))}
    </>
  );
};

/* ============================ the picnic ============================ */
const Picnic: React.FC<{ t: number; id: Shot; k: number; local: number }> = ({ t, id, k, local }) => {
  let c: Cam;
  let pip: { at: V3; spin: number; lift: number; pose: Record<string, number>; rot?: V3; held?: boolean; visible?: boolean } = { at: PIP_AT, spin: 0.3, lift: 0, pose: {} };
  let lem: { at: V3; spin: number; lift?: number; pose: Record<string, number>; visible?: boolean } | null = { at: LEM_AT, spin: -0.4, pose: {} };
  let carpet = 0;
  let mound = 0;
  let rivers = 1;
  let swarm3d = 0;
  let piano: V3 | null = null;
  let shake = 0;
  let poofPip = -1;
  let antsGone = 0;
  let loneAnt = false;
  let carry: V3 = [0, 0, 0];
  if (id === "swarm" || id === "you") {
    // carried off on a living carpet, sandwich held high
    const tt = id === "swarm" ? local : local + 1.5;
    carry = [0.35 * tt, 0, 0];
    mound = 0.28 + 0.03 * Math.sin(t * 13);
    carpet = 2.6;
    swarm3d = 900;
    pip = {
      at: [PIP_AT[0] + carry[0], 0, PIP_AT[2]],
      spin: 0.35,
      lift: mound,
      held: true,
      rot: [0, 0, 0.1 * Math.sin(t * 7)],
      pose: { fear: 1, cover: 0.3, spread: 0.6, flail: 0.6, mouth: 1, phase: t * 60, lookY: 0.15, lookX: 0.15, pedal: 1, squash: 1.06 },
    };
    lem = null;
    c =
      id === "swarm"
        ? camLerp(cam([0.75, 0.55, 2.35], [carry[0] - 0.3, 0.75, 0.1], 50), cam([0.95, 0.6, 1.9], [carry[0] - 0.15, 0.85, 0.1], 50), ease(local / 2.4))
        : camLerp(cam([1.6, 0.9, 3.0], [carry[0] - 0.2, 0.7, 0.1], 46), cam([1.9, 1.0, 3.2], [carry[0] - 0.1, 0.75, 0.1], 46), ease(k));
    shake = 0.006;
  } else if (id === "aerial") {
    // pull up: rivers of ants from every direction
    carpet = 2.4;
    mound = 0;
    pip = { at: PIP_AT, spin: 0.3, lift: 0, held: true, pose: { fear: 1, armsUp: 0.7, mouth: 1, lookY: 0.5, spread: 0.6 } };
    const h = lerp(2.2, 30, ease(k * 1.1) ** 1.3);
    c = cam([0.4, h, 0.6 + h * 0.18], [0, 0, 0], 50);
  } else if (id === "mate") {
    // Lemon on the blanket, not bothered, ants streaming past behind him
    carpet = 0;
    swarm3d = 300;
    lem = { at: LEM_AT, spin: -0.15, pose: { mouth: 0.3 + 0.3 * Math.abs(Math.sin(t * 10)), wave: 1, wavePhase: t * 5, tilt: -0.12, lookX: -0.2, blink: 0.35 } };
    pip = { at: PIP_AT, spin: 0.5, lift: 0, held: true, pose: { fear: 1, mouth: 0.9, lookX: 0.4, spread: 0.6 } };
    c = camLerp(cam([0.95, 0.75, 2.2], [0.35, 0.4, -0.15], 42), cam([0.9, 0.72, 2.0], [0.35, 0.42, -0.15], 42), ease(k));
  } else if (id === "piano") {
    // a grand piano surfing across the lawn on ants
    const px = lerp(-1.3, 0.5, ease(k));
    piano = [px, 0.1 + 0.02 * Math.sin(t * 15), -0.2];
    rivers = 1;
    swarm3d = 600;
    pip = { at: [1.6, 0, 0.8], spin: -0.6, lift: 0, held: true, pose: { fear: 1, mouth: 0.8, lookX: -0.5, spread: 0.5 } };
    lem = { at: [2.2, 0, 0.3], spin: -0.7, pose: { fear: 0.8, mouth: 0.6, lookX: -0.4 } };
    c = camLerp(cam([0.1, 1.3, 5.6], [-0.3, 0.55, -0.2], 48), cam([0.5, 1.25, 5.1], [0.2, 0.55, -0.2], 48), ease(k));
  } else if (id === "not") {
    // Lemon reconsiders: ants are already up to his ankles
    carpet = 1.6;
    swarm3d = 500;
    lem = { at: LEM_AT, spin: -0.1, pose: { fear: 0.75, mouth: 0.5, lookY: -0.5, lookX: 0.1, tuck: 0.15, blink: 0 } };
    pip = { at: [PIP_AT[0] + 3, 0, PIP_AT[2]], spin: 0, lift: 0, pose: {}, visible: false };
    c = camLerp(cam([0.75, 0.7, 1.75], [0.5, 0.45, -0.15], 44), cam([0.7, 0.66, 1.55], [0.52, 0.45, -0.15], 44), ease(k));
  } else if (id === "vanish") {
    // every human gone: Pip and Lemon go poof; the ants march on
    poofPip = t - HUMAN_GONE;
    const gone = poofPip > 0.05;
    pip = { at: PIP_AT, spin: 0.25, lift: 0, held: false, pose: { mouth: 0.2, lookX: 0.2 }, visible: !gone };
    lem = { at: LEM_AT, spin: -0.3, pose: { mouth: 0.2 }, visible: !gone };
    rivers = 1;
    swarm3d = 600;
    c = camLerp(cam([0.3, 1.3, 3.4], [0.1, 0.35, 0], 46), cam([0.3, 1.2, 3.0], [0.1, 0.35, 0], 46), ease(k));
  } else {
    // "trouble": the ants vanish too; Pip comes back to an empty park... and one ant
    antsGone = t - ANT_GONE;
    const back = t > ANT_GONE + 0.5;
    rivers = antsGone > 0 ? 0 : 1;
    swarm3d = antsGone > 0 ? 0 : 600;
    loneAnt = back;
    pip = { at: PIP_AT, spin: 0.15, lift: 0, held: false, pose: back ? { mouth: 0.25, lookY: -0.45, lookX: 0.25, blink: 0.2 } : { mouth: 0.6 }, visible: back };
    lem = null;
    c = back ? camLerp(cam([0.3, 0.95, 2.25], [-0.15, 0.17, 0.3], 44), cam([0.25, 0.9, 2.0], [-0.15, 0.17, 0.3], 44), ease((t - ANT_GONE - 0.5) / 2.5)) : cam([0.3, 1.2, 3.0], [0.1, 0.35, 0], 46);
  }
  const center: V3 = [PIP_AT[0] + carry[0], 0, PIP_AT[2]];
  moundTex.offset.set(t * 0.05, -t * 0.35);
  const swarmPose = converge(t, center, 0.35, 3.2, 0.5, swarm3d);
  const pianoPose = (i: number): AntPose | null => {
    if (!piano) return null;
    const gx = i % 30;
    const gz = Math.floor(i / 30);
    const x = piano[0] - 0.75 + gx * 0.05 + Math.sin(i) * 0.01;
    const z = piano[2] - 0.75 + gz * 0.075 + Math.cos(i) * 0.01;
    return { p: [x, 0, z], h: Math.PI / 2 + Math.sin(t * 8 + i) * 0.2, s: ANT_S, step: t * 16 + i * 0.5 };
  };
  return (
    <>
      <CameraRig c={c} shake={shakeV(t, shake)} />
      <Park c={c} />
      <Blanket />
      <Basket position={[0.25, 0, -0.65]} />
      {rivers > 0 && RIVERS.map((pts, i) => <AntRiver key={i} pts={pts} width={id === "aerial" ? 1.4 : 0.9} scroll={t * 0.45 + i * 0.3} tile={TILE} dense />)}
      {carpet > 0 && <AntCarpet center={center} r={carpet} t={t} tile={TILE} />}
      {mound > 0 && (
        <group position={[center[0], 0, center[2]]}>
          <mesh scale={[0.55, mound + 0.04, 0.55]}>
            <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial map={moundTex} roughness={0.95} envMapIntensity={0.2} />
          </mesh>
          <AntSwarm
            n={420}
            pose={(i) => {
              const a = hash(i * 3.3) * Math.PI * 2 + t * (0.6 + hash(i) * 0.6);
              const r = 0.1 + 0.48 * hash(i * 7.7);
              const y = (mound + 0.04) * Math.sqrt(Math.max(0, 1 - (r / 0.56) ** 2));
              return { p: [Math.cos(a) * r, y, Math.sin(a) * r], h: -a, s: ANT_S * 1.25, step: t * 15 + i, pitch: -0.4 * (r / 0.56) };
            }}
          />
        </group>
      )}
      {swarm3d > 0 && <AntSwarm n={swarm3d} pose={swarmPose} />}
      {piano && (
        <>
          <group position={piano} rotation={[0, 0.5, 0.03 * Math.sin(t * 9)]}>
            <GrandPiano s={0.85} />
          </group>
          <AntSwarm n={600} pose={pianoPose} />
        </>
      )}
      {pip.visible !== false && (
        <group position={pip.at} rotation={pip.rot ?? [0, 0, 0]}>
          <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: pip.spin, lift: pip.lift, scale: PIP_S, pose: pip.pose, held: pip.held ? <Sandwich s={1.3} bitten /> : undefined }} />
        </group>
      )}
      {lem && lem.visible !== false && <Actor t={t} a={{ who: "lemon", at: lem.at, spin: lem.spin, lift: lem.lift, scale: PIP_S * 0.95, pose: lem.pose }} />}
      {poofPip > -0.1 && <Poof position={PIP_AT} age={poofPip} s={0.9} />}
      {poofPip > -0.1 && <Poof position={LEM_AT} age={poofPip - 0.08} s={0.9} />}
      {antsGone > -0.1 && antsGone < 0.9 && [0, 1, 2, 3, 4, 5].map((i) => <Poof key={i} position={[Math.cos(i) * 1.6, -0.2, Math.sin(i * 2) * 1.2]} age={antsGone - i * 0.04} s={1.2} />)}
      {loneAnt && (
        <group position={[PIP_AT[0] + 0.12, 0.01, PIP_AT[2] + 0.42]}>
          <Sandwich s={1.4} />
          <group position={[0, 0.13, 0]} scale={0.35}>
            <Ant position={[0, 0, 0]} heading={0.5 + 0.3 * Math.sin(t * 2)} walk={t * 8} moving={0.4} down={0} t={t} />
          </group>
        </group>
      )}
    </>
  );
};

/* ============================ the ant mountain vs every wild bird + mammal ============================ */
const Mountain: React.FC<{ t: number; k: number; local: number }> = ({ t, k }) => {
  const c = camLerp(cam([0.2, 0.9, 7.5], [0, 2.4, -4], 52), cam([0.2, 0.8, 6.6], [0, 2.7, -4], 52), ease(k));
  const grow = 0.55 + 0.45 * ease(k * 3);
  return (
    <>
      <CameraRig c={c} />
      <Park c={c} />
      <AntMountain position={[-1.9, 0, -5]} h={7.5 * grow} r={2.9 * grow} t={t} />
      {/* the other pile: elephants, a pile of birds and shrews */}
      <group position={[2.4, 0, -4.4]}>
        <mesh position={[0, 0.25, 0]} scale={[1.7, 0.5, 1.2]}>
          <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#6a5a40" roughness={1} />
        </mesh>
        <Elephant position={[0.1, 0.25, -0.2]} heading={-2.2} s={0.42} walk={0} collapse={0} />
        {[[-0.9, 0.5, 0.5], [0.7, 0.5, 0.6], [-0.3, 1.9, 0.2], [1.1, 0.4, -0.3]].map((p, i) => (
          <Pigeon key={i} position={p as V3} heading={-1.8 + i} flap={t * 20 + i} wingsOut={0.3} s={1.6} />
        ))}
        {[[-1.2, 0.3, 0.2], [0.4, 0.45, 0.8], [1.3, 0.3, 0.3]].map((p, i) => (
          <group key={i} scale={2.2} position={p as V3}>
            <Shrew position={[0, 0, 0]} heading={-1 - i} t={t} run={0.3} />
          </group>
        ))}
      </group>
      <Actor t={t} a={{ who: "pip", at: [-0.15, 0, 2.4], spin: Math.PI + 0.3, scale: PIP_S, pose: { lookY: 0.6, lookX: -0.4, mouth: 0.9, spread: 0.6 } }} />
    </>
  );
};

/* ============================ macro: one ant, 50x its weight ============================ */
const Macro: React.FC<{ t: number; k: number; local: number }> = ({ t, k }) => {
  const x = lerp(-0.25, 0.25, k);
  const c = camLerp(cam([0.25, 0.32, 1.45], [0.05, 0.12, 0], 40), cam([0.35, 0.3, 1.3], [0.2, 0.12, 0], 40), ease(k));
  const sun: V3 = [0.45, 0.75, 0.5];
  return (
    <>
      <CameraRig c={{ ...c, near: 0.01 }} />
      <Exposure value={0.5} />
      <Fog color="#c4dcef" density={0.05} />
      <EnvSky sun={sun} intensity={0.4} />
      <GradientSky center={c.pos} top="#2a6fd0" mid="#8cc0ec" bottom="#d3e7f4" sunDir={sun} sunCol="#fff3e0" sunAmt={1} />
      <directionalLight position={[2, 4, 3]} intensity={2.6} color="#fff3e0" castShadow />
      <hemisphereLight args={["#d6e8ff", "#5a7a3a", 0.55]} />
      <Lawn size={40} />
      {/* grass blades for scale */}
      {Array.from({ length: 70 }).map((_, i) => {
        const gx = (hash(i * 1.3) - 0.5) * 3;
        const gz = -0.3 - hash(i * 2.9) * 2.5;
        const h = 0.25 + hash(i * 5.1) * 0.35;
        return (
          <mesh key={i} position={[gx, h / 2, gz]} rotation={[0, hash(i) * 3, (hash(i * 9) - 0.5) * 0.4]}>
            <boxGeometry args={[0.025, h, 0.004]} />
            <meshStandardMaterial color={i % 2 ? "#4f8f2f" : "#6aa84a"} roughness={0.9} />
          </mesh>
        );
      })}
      <group position={[x, 0, 0]}>
        <Ant position={[0, 0, 0]} heading={Math.PI / 2} walk={t * 9} moving={1} down={0} t={t} />
        {/* the load: a whole chunk of Pip's sandwich held overhead */}
        <group position={[0.1, 0.19 + 0.008 * Math.sin(t * 18), 0]} rotation={[0, 0.3, 0.06]}>
          <Sandwich s={1.5} />
        </group>
      </group>
    </>
  );
};

/* ============================ farming, underground ============================ */
const Farm: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const c = camLerp(cam([0, -1.3, 6.4], [0, -1.6, 0], 50), cam([0, -1.5, 5.4], [0, -1.7, 0], 50), ease(k));
  const sun: V3 = [0.45, 0.75, 0.5];
  const nest = (i: number): AntPose | null => {
    const tn = TUNNELS[i % TUNNELS.length];
    const u = hash(i * 1.9) + t * (0.08 + 0.04 * hash(i * 4.1)) * (i % 2 ? 1 : -1);
    const q = along(tn, u);
    const dir = i % 2 ? 0 : Math.PI;
    return { p: [q.x, q.y - 0.05, 0.02], h: q.a + Math.PI / 2 + dir, s: 0.16, step: t * 12 + i, wall: true };
  };
  return (
    <>
      <NoEnv />
      <CameraRig c={c} />
      <Exposure value={0.7} />
      <color attach="background" args={["#8cc0ec"]} />
      <GradientSky center={c.pos} top="#2a6fd0" mid="#8cc0ec" bottom="#d3e7f4" sunDir={sun} sunCol="#fff3e0" sunAmt={1} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[1, 2, 5]} intensity={2.2} color="#fff0e0" />
      <pointLight position={[0, -1.8, 1.5]} intensity={6} distance={6} color="#ffd8a0" />
      <NestSection />
      {/* grass lip on top */}
      <mesh position={[0, 0.04, 0.02]}>
        <boxGeometry args={[NEST_W, 0.08, 0.1]} />
        <meshStandardMaterial color="#5c9c3c" roughness={1} />
      </mesh>
      <Fungus />
      <AntSwarm n={34} pose={nest} mat={leafcutterMat} />
      {/* leaf pieces carried along (green flags above the outbound ants) */}
      {Array.from({ length: 17 }).map((_, j) => {
        const a = nest(j * 2 + 1)!;
        return (
          <mesh key={j} position={[a.p[0], a.p[1] + 0.06, 0.12]} rotation={[0, 0, Math.sin(t * 6 + j) * 0.2]}>
            <circleGeometry args={[0.09, 3]} />
            <meshStandardMaterial color="#4caf3a" roughness={0.6} />
          </mesh>
        );
      })}
    </>
  );
};
export { CHAMBERS, NEST_H };
