import * as THREE from "three";
import { CameraRig, Cam, Exposure } from "../core/rig";
import { DustPuff } from "../hop/props";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, easeIn, easeOut, lerp, lerpV, smooth, win } from "../kit";
import { Air, Land, Town, makeTown } from "../kit/land";
import { BITE, DUR, END, FLAT, IN, JUMP, LIVED, OUT, PRAY, REAL, SIX, SPLAT, STAIRS, STOP, drop, speed } from "./timeline";
import { CH, CW, Cable, Car, Jaw, OldTower, Shaft, Sparks } from "./world";

const P = 0.78;
const TOP = CH - 0.02; // the ceiling
const near = (c: Cam, n = 0.05): Cam => ({ ...c, near: n, far: 400 });

/** warm lamp inside, cold light outside. Floors pass ten times a second, so the lamps only shimmer: a full pulse is a strobe */
const Rig: React.FC<{ t: number; k?: number; warm?: number }> = ({ t, k = 1, warm = 1 }) => {
  const f = drop(t) / 3.1;
  const pulse = Math.pow(0.5 + 0.5 * Math.cos((f % 1) * Math.PI * 2), 3) * (speed(t) > 0.5 ? 1 : 0.3);
  return (
    <>
      <color attach="background" args={["#0a0d14"]} />
      <Air sun={[0.4, 0.8, 0.5]} zenith="#38507a" horizon="#c08a5a" glow="#ffd9a0" env={0.42} space={0} />
      <hemisphereLight args={["#cfdcff", "#6a4a30", 0.55 * k]} />
      <spotLight position={[0, 5.5, 1.1]} angle={0.6} penumbra={0.7} intensity={60 * k} distance={16} color="#ffe9c4" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} />
      <pointLight position={[1.4, 1 + 0.5 * Math.cos(f * Math.PI * 2), 1.5]} intensity={(8 + 2 * pulse) * warm} distance={7} color="#6fd0ff" />
      <pointLight position={[-1.4, 1 - 0.5 * Math.cos(f * Math.PI * 2), 1.3]} intensity={(7 + 2 * pulse) * warm} distance={7} color="#ffae5c" />
      <pointLight position={[0, 1.2, 3.2]} intensity={6 * k} distance={9} color="#fff0dc" />
    </>
  );
};
const talk = (t: number, a: number, b: number) => (t > a && t < b ? 0.4 + 0.45 * Math.abs(Math.sin(t * 17)) : 0);

/** weightless: everyone drifts */
const Floaters: React.FC<{ t: number; stage: "up" | "jump" | "stuck" }> = ({ t, stage }) => {
  const j = easeOut(win(t, JUMP, JUMP + 0.42));
  const lemY = stage === "up" ? 0.62 + 0.12 * Math.sin(t * 3) : stage === "jump" ? lerp(0.5, TOP - 0.92, j) : TOP - 0.92;
  const bonk = stage === "jump" ? Math.exp(-Math.max(0, t - JUMP - 0.4) * 6) * (t > JUMP + 0.4 ? 1 : 0) : 0;
  return (
    <>
      <group position={[-0.52, 0.5 + 0.1 * Math.sin(t * 2.6), 0.12]} rotation={[0, 0, 0.16 * Math.sin(t * 2.1)]}>
        <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: 0.25 + 0.12 * Math.sin(t * 1.7), scale: P, pose: { fear: 1, mouth: 0.9, spread: 0.7, flail: 1, pedal: 1, phase: t * 30, flutter: 1, lookX: stage === "up" ? 0 : 0.8, lookY: stage === "up" ? 0.7 : 0.75 } }} />
      </group>
      <group position={[0.52, lemY, -0.12]} rotation={[0, 0, stage === "up" ? -0.2 * Math.sin(t * 1.9) : 0]}>
        <Actor t={t} a={{ who: "lemon", at: [0, 0, 0], spin: -0.25, scale: P * 0.95, pose: { squash: 1 - 0.34 * bonk - (stage === "stuck" ? 0.1 : 0), fear: stage === "stuck" ? 0.9 : 0.6, mouth: Math.max(0.55, talk(t, JUMP - 0.15, JUMP + 0.5)), armsUp: stage === "jump" ? 0.9 : 0.25, spread: stage === "stuck" ? 0.9 : 0.4, flail: 0.7, pedal: stage === "jump" ? 0.2 : 1, phase: t * 28, lookY: stage === "stuck" ? -0.8 : 0.4, blink: bonk * 0.9 } }} />
      </group>
    </>
  );
};
const splat = (t: number) => clamp01((t - SPLAT + 0.16) / 0.16);
/** after the stop: Pip flat on the glass, Lemon arriving at speed */
const Landed: React.FC<{ t: number }> = ({ t }) => {
  const f = splat(t);
  const flat = t > SPLAT ? 1 : 0;
  const wob = Math.exp(-Math.max(0, t - SPLAT) * 5) * Math.sin((t - SPLAT) * 38) * flat;
  const up = smooth(win(t, SPLAT + 0.45, SPLAT + 0.85));
  return (
    <>
      <group position={[-0.55, 0.05, 0.1]} rotation={[-0.95 * (1 - up), 0.2 * (1 - up), 0]}>
        <Actor t={t} a={{ who: "pip", at: [0, -0.02 * (1 - up), 0.1 * (1 - up)], spin: 0.4 * up, scale: P, pose: { spread: 0.9 - 0.5 * up, mouth: 0.75, fear: t < STOP + 0.15 ? 1 : 0, lookX: 0.8 * up, lookY: -0.6 * up } }} />
      </group>
      <group position={[0.5, lerp(TOP - 0.92, 0, easeIn(f)), 0.05]} scale={[1 + 0.42 * flat + 0.1 * wob, 1 - 0.74 * flat + 0.12 * wob, 1 + 0.42 * flat]}>
        <Actor t={t} a={{ who: "lemon", at: [0, 0, 0], spin: -0.2, scale: P * 0.95, pose: { fear: flat ? 0 : 1, mouth: flat ? 0.25 : 0.9, blink: flat ? 0.45 : 0, spread: 1, lookX: -0.4 } }} />
      </group>
    </>
  );
};

const TOWN = makeTown({ r0: 70, r1: 1500, core: [-120, -260], tall: 170, seed: 5, keep: (x, z) => !(z > 0 && Math.abs(x) < 150) });

export const LiftScene: React.FC<{ t: number }> = ({ t }) => {
  const y = drop(t);
  const v = speed(t) / 29.4;
  let c: Cam;
  let expo = 0.95;
  let body: React.ReactNode;
  const j = (a: number): V3 => [a * Math.sin(t * 71) * Math.sin(t * 13), a * Math.sin(t * 57 + 1), 0];
  let shake: V3 = j(0.022 * v);
  if (t < IN) {
    // frame 0: straight down through a glass box, sixty floors of nothing below
    const k = smooth(win(t, 0, IN));
    const snap = Math.exp(-t * 5);
    c = near(kcam(lerpV([0.42, 4.55, 1.5], [-0.3, 3.95, 1.25], k), lerpV([0, 0.45, 0.0], [0, 0.55, 0.0], k), 56));
    shake = j(0.03 + 0.09 * snap);
    body = (
      <>
        <Rig t={t} />
        <Shaft y={y} blur={0.15 + 0.55 * v} up={9} down={190} />
        <Car roof={false}>
          <Floaters t={t} stage="up" />
        </Car>
        <Cable t={t} from={[0.62, CH + 0.25, -0.75]} up={1.5} />
        <Cable t={t + 3} from={[-0.72, CH + 0.25, -0.85]} up={1.15} />
        <Sparks t={t} at={[0.62, CH + 0.9, -0.75]} dir={-1} k={0.55 * Math.exp(-t * 1.6)} />
      </>
    );
  } else if (t < OUT) {
    const k = win(t, IN, OUT);
    c = near(kcam([0.1, 1.25 - 0.15 * k, 4.75 - 0.3 * k], [0, 1.5, 0], 46));
    body = (
      <>
        <Rig t={t} />
        <Shaft y={y} blur={0.7} up={12} down={24} front={false} />
        <Car>
          <Floaters t={t} stage="jump" />
        </Car>
      </>
    );
  } else if (t < SIX) {
    // outside: riding down the wall beside the car, looking along the drop
    const k = win(t, OUT, SIX);
    c = near(kcam(lerpV([1.7, 5.0, 4.1], [1.0, 3.9, 4.5], k), [0, lerp(1.0, 1.35, k), 0], 50));
    shake = j(0.04);
    body = (
      <>
        <Rig t={t} k={1.2} />
        <Shaft y={y} blur={1} up={12} down={150} front={false} />
        <Car roof={false}>
          <Floaters t={t} stage="stuck" />
        </Car>
        <Cable t={t} from={[-0.6, CH + 0.3, 0]} up={2.4} />
      </>
    );
  } else if (t < FLAT) {
    // the maths, played out: Lemon's best jump, still glued to the ceiling
    const k = win(t, SIX, FLAT);
    c = near(kcam([0.75 - 0.5 * k, 0.8, 3.1 - 0.3 * k], [0.02, 1.5, 0], 50));
    body = (
      <>
        <Rig t={t} />
        <Shaft y={y} blur={0.85} up={14} down={20} front={false} />
        <Car>
          <Floaters t={t} stage="stuck" />
        </Car>
      </>
    );
  } else if (t < PRAY) {
    // from above again: Pip gets down flat, and the pit is coming
    const k = win(t, FLAT, PRAY);
    const lie = smooth(win(t, FLAT + 0.1, FLAT + 0.7));
    c = near(kcam([lerp(0.3, -0.2, k), lerp(3.7, 2.9, k), lerp(1.0, 0.75, k)], [-0.12, 0, 0.1], 56));
    body = (
      <>
        <Rig t={t} />
        <Shaft y={y} blur={0.7} up={8} down={150} end={END} />
        <Car roof={false}>
          <group position={[-0.32, lerp(0.55, 0.36, lie), 0.3]} rotation={[-(Math.PI / 2) * lie, 0, 0]}>
            <Actor t={t} a={{ who: "pip", at: [0, -0.5 * lie, 0], spin: 0, scale: P, pose: { spread: lerp(0.5, 1, lie), fear: 0.95, mouth: 0.8, flail: 1 - lie, pedal: 1 - lie, phase: t * 30, blink: 0 } }} />
          </group>
          <group position={[0.62, 0.7, -0.7]} rotation={[-0.75, 0, 0.2]}>
            <Actor t={t} a={{ who: "lemon", at: [0, -0.5, 0], spin: 0, scale: P * 0.95, pose: { spread: 0.9, fear: 0.95, mouth: 0.9, flail: 1, pedal: 1, phase: t * 32, lookY: 0.3 } }} />
          </group>
        </Car>
      </>
    );
  } else if (t < BITE + 0.42) {
    // the brake: a jaw waiting on a rail
    const k = win(t, PRAY, BITE);
    const cl = smooth(win(t, BITE - 0.08, BITE));
    const heat = smooth(win(t, BITE, BITE + 0.4));
    const jx = CW / 2 + 0.05;
    const jy = CH * 0.55;
    // square on to the rail: a red pad either side of it, and a gap you can watch close
    c = near(kcam([jx + lerp(2.15, 1.6, k), jy + lerp(0.35, 0.18, k), lerp(0.5, 0.16, k)], [jx + 0.2, jy + 0.04, 0], 44), lerp(2.15, 1.6, k) - 0.45);
    shake = j(t > BITE ? 0.05 : 0.012);
    expo = t > BITE ? 1.05 : 0.95;
    body = (
      <>
        <Rig t={t} />
        <Shaft y={y} blur={t > BITE ? 0.6 : 1} up={10} down={18} front={false} />
        <Car>
          <Floaters t={t} stage="stuck" />
        </Car>
        <group position={[jx, jy, 0]}>
          <Jaw close={cl} heat={heat} />
        </group>
        <pointLight position={[jx + 0.6, jy + 0.9, 0.9]} intensity={3 + 13 * heat * (0.7 + 0.3 * Math.sin(t * 90))} distance={5} color={heat > 0 ? "#ffb04a" : "#ffffff"} />
        {t > BITE && <Sparks t={t} at={[jx + 0.23, jy + 0.35, 0.02]} dir={0.7} k={0.8} size={0.42} />}
      </>
    );
  } else if (t < REAL) {
    // sparks both sides, the buffers rising, and it stops with a metre to spare
    const k = smooth(win(t, BITE + 0.42, SPLAT));
    const pin = smooth(win(t, SPLAT + 0.35, REAL));
    const stopK = 1 - clamp01((t - BITE) / (STOP - BITE));
    const kick = Math.exp(-Math.max(0, t - STOP) * 5) * (t > STOP ? 1 : 0);
    const thud = Math.exp(-Math.max(0, t - SPLAT) * 7) * (t > SPLAT ? 1 : 0);
    const sink = -0.05 * thud;
    c = near(kcam(lerpV(lerpV([0.3, 1.1, 5.9], [0.1, 0.95, 4.7], k), [0.35, 0.85, 3.5], pin), [0.12 * pin, lerp(lerp(0.98, 0.8, k), 0.42, pin), 0], 46));
    shake = j(0.05 * stopK + 0.05 * kick + 0.05 * thud);
    body = (
      <>
        <Rig t={t} k={1.15} />
        <Shaft y={y} blur={0.7 * stopK} up={10} down={16} front={false} end={END} />
        <group position={[0, sink, 0]}>
          <Car lamp={t > STOP && t < STOP + 0.4 ? (Math.sin(t * 90) > 0 ? 1 : 0.3) : 1}>
            <Landed t={t} />
          </Car>
        </group>
        {stopK > 0 && [-1, 1].map((s) => <Sparks key={s} t={t + s} at={[s * (CW / 2 + 0.28), CH * 0.55, 0.1]} dir={-s * 0.4} k={stopK} />)}
        {stopK > 0 && <pointLight position={[0, 2, 2]} intensity={26 * stopK} distance={8} color="#ffb04a" />}
        {t > SPLAT && (
          <group position={[0.5, 0.02, 0.3]}>
            <DustPuff k={win(t, SPLAT, SPLAT + 0.6)} count={12} spread={0.8} size={0.35} lift={0.2} color="#fff2c8" opacity={0.7} />
          </group>
        )}
      </>
    );
  } else if (t < STAIRS) {
    // 28 July 1945: fog, and a light falling seventy-five floors
    const k = win(t, REAL + 0.15, LIVED - 0.12) ** 1.7;
    const ly = lerp(250, 6, k);
    const hit = t - (LIVED - 0.12);
    const w = win(t, REAL, LIVED);
    const follow = lerp(150, 42, smooth(win(t, REAL + 0.9, LIVED - 0.2)));
    c = { ...kcam([lerp(70, 34, w), follow + lerp(-60, 6, w), lerp(330, 118, smooth(w))], [0, lerp(150, follow - 12, w), 0], 46), near: 1, far: 20000 };
    shake = hit > 0 ? [1.4 * Math.exp(-hit * 5) * Math.sin(t * 70), 1.4 * Math.exp(-hit * 5) * Math.cos(t * 60), 0] : [0, 0, 0];
    expo = 1.0;
    body = (
      <>
        <Air sun={[-0.5, 0.35, -0.6]} zenith="#5d6b80" horizon="#c9b79c" glow="#ffd9a0" cloud={0.9} t={t} env={0.5} />
        <hemisphereLight args={["#dfe4ee", "#6d6250", 1.1]} />
        <directionalLight position={[-60, 90, 80]} intensity={2.2} color="#ffe2b8" />
        <Land haze="#c2b49c" density={0.0022} town={1600} />
        <Town list={TOWN} haze="#c2b49c" density={0.0022} shadow={false} lit={0.6} />
        <OldTower glow={1} />
        <mesh position={[0, ly, 21.4]}>
          <boxGeometry args={[6, 9, 1.6]} />
          <meshBasicMaterial color={new THREE.Color("#ffe08a").multiplyScalar(2)} toneMapped={false} />
        </mesh>
        {Array.from({ length: 12 }).map((_, i) => (
          <mesh key={i} position={[0, ly + 9 + i * 7 * k * 1.6, 21.3]}>
            <boxGeometry args={[5 - i * 0.3, 7 * k * 1.7 + 0.5, 1]} />
            <meshBasicMaterial color="#ff9a3c" transparent opacity={k > 0.02 && k < 1 ? 0.55 * (1 - i / 12) : 0} toneMapped={false} />
          </mesh>
        ))}
        <pointLight position={[0, ly, 40]} intensity={9000} distance={130} color="#ffc060" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <group key={i} position={[-60 + i * 26, 268 - (i % 3) * 16, 34 + (i % 2) * 16]}>
            <DustPuff k={0.3 + 0.05 * (t - REAL)} count={9} spread={20} size={42} lift={6} color="#d8cbb4" opacity={0.55} seed={i + 2} />
          </group>
        ))}
        {hit > 0 && (
          <group position={[0, 0, 26]}>
            <DustPuff k={win(hit, 0, 1.5)} count={22} spread={44} size={26} lift={18} color="#f0dfc0" opacity={0.95} seed={6} />
          </group>
        )}
      </>
    );
  } else {
    // doors open. Lemon, still flat, leaves.
    const a = t - STAIRS;
    const o = smooth(win(a, 0.05, 0.45));
    const walk = win(a, 0.35, DUR - STAIRS);
    c = near(kcam(lerpV([0.1, 0.8, 4.6], [0.05, 0.75, 4.05], smooth(win(a, 0, 1.6))), [0, 0.42, 0], 46));
    shake = [0, 0, 0];
    body = (
      <>
        <Rig t={0} k={1.25} warm={0.6} />
        <Shaft y={drop(STOP)} blur={0} up={10} down={12} front={false} end={END + 0.2} />
        <mesh position={[0, -0.06, 3.2]} receiveShadow>
          <boxGeometry args={[6, 0.06, 3.9]} />
          <meshPhysicalMaterial color="#8d3f3a" roughness={0.7} />
        </mesh>
        <Car door={o}>
          <Actor t={t} a={{ who: "pip", at: [-0.55, 0, 0.15], spin: 0.5, scale: P, pose: { mouth: 0.35, lookX: 0.9, lookY: -0.6, tilt: 0.05 } }} />
        </Car>
        <group position={[lerp(0.45, 0.2, walk), 0, lerp(0.3, 1.75, walk)]} scale={[1.36, 0.3 + 0.03 * Math.sin(t * 20), 1.36]}>
          <Actor t={t} a={{ who: "lemon", at: [0, 0, 0], spin: 0.1, scale: P * 0.95, walking: a > 0.35, pose: { mouth: Math.max(0.12, talk(t, STAIRS + 0.12, STAIRS + 1.45)), blink: 0.5, spread: 0.5, lookX: 0 } }} />
        </group>
      </>
    );
  }
  return (
    <>
      <CameraRig c={c} shake={shake} />
      <Exposure value={expo} />
      {body}
    </>
  );
};
