import { CameraRig, Cam, Exposure } from "../core/rig";
import { V3, cam as kcam, clamp01, lerp, lerpV, smooth } from "../kit";
import { IndoorEnv } from "../shrink/objects";
import { BUZZ, FULL, INFINITE, REL, S_ANGLE, S_REL, S_SLOW, S_SPIN, STOPS, SWISH, WRONG, flight, shotAt } from "./timeline";
import {
  Arrow3,
  Ball,
  Baller,
  BallerDef,
  BALL_R,
  Confetti,
  Court,
  Crowd,
  DIR,
  Flashes,
  GOOD,
  HOOP,
  HOOP_Z,
  Hoop,
  Mark,
  PERP,
  PIP_AT,
  PathDots,
  RIM_Y,
  Roof,
  Jumbotron,
  Walls,
  SHORT,
  SPIN_TO_HOOP,
  along,
  handsBall,
  shotPos,
} from "./world";

const cam = (p: V3, l: V3, f = 40): Cam => ({ ...kcam(p, l, f), far: 200 });
const ease = (k: number) => smooth(clamp01(k));
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({ ...a, pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) });
const shakeV = (t: number, a: number): V3 => [a * Math.sin(t * 61), a * Math.sin(t * 47 + 1), a * Math.sin(t * 53 + 2)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** the spin that turns a character at `from` to face `to` */
const faceTo = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);

export const PIP_S = 0.78;
const LEM_S = PIP_S * 0.95;
const LEM_AT = along(0.78, 0.3);
const LEM_FACE = SPIN_TO_HOOP + Math.PI;

/** the world clock: stops while his brain works, restarts just before the jump */
export const FRZ = S_SLOW + 0.4;
const UNFRZ = S_REL;
export const worldT = (t: number) => (t < FRZ ? t : t < UNFRZ ? FRZ : FRZ + (t - UNFRZ));

/** the jump shot on Pip's own clock */
const J0 = REL - 0.22;
const J1 = REL + 0.5;
const shootPose = (t: number): { pose: Record<string, number>; lift: number } => {
  if (t < J0 - 0.32) return { pose: { clasp: 0.85, mouth: 0.15, lookY: 0.15 }, lift: 0 };
  if (t < J0) {
    const c = ease((t - (J0 - 0.32)) / 0.3);
    return { pose: { clasp: 0.85, squash: 1 - 0.12 * c, tuck: 0.3 * c, mouth: 0.15, lookY: 0.2 }, lift: 0 };
  }
  const x = clamp01((t - J0) / (J1 - J0));
  const up = ease((t - J0) / 0.18);
  return {
    pose: { clasp: 0.85 * (1 - up), shoot: up, squash: lerp(0.88, 1.04, up) - 0.06 * ease((t - J1 + 0.08) / 0.08), tuck: 0.3 * (1 - up) + 0.15 * Math.sin(x * Math.PI), mouth: 0.15, lookY: 0.35 },
    lift: 4 * 0.46 * x * (1 - x),
  };
};
const pipDef = (t: number, over: Partial<BallerDef> = {}, sp = shootPose(t)): BallerDef => ({ who: "pip", at: PIP_AT, spin: SPIN_TO_HOOP, scale: PIP_S, team: "home", t, pose: sp.pose, lift: sp.lift, ...over });
const RELEASE = handsBall(pipDef(REL));

/** where the ball is at time t (in hands, in flight, through the net, on the floor) */
const ballAt = (t: number, def: BallerDef): V3 => {
  if (t < REL) return handsBall(def);
  if (t < SWISH) return shotPos(GOOD, flight(t), RELEASE);
  const d = (t - SWISH) * (t - SWISH < 0.6 ? 0.45 : 1) - (t - SWISH < 0.6 ? 0 : 0.6 * 0.55);
  const y = Math.max(BALL_R, RIM_Y - 1.6 * d - 2.8 * d * d);
  return [HOOP[0] + DIR[0] * 0.25 * d, y, HOOP[2] + DIR[1] * 0.25 * d];
};

export const HoopsScene: React.FC<{ t: number }> = ({ t }) => {
  const { id, k, local } = shotAt(t);
  const wt = worldT(t);
  const frozen = t >= FRZ && t < UNFRZ;
  let pip = pipDef(t);
  let lem: BallerDef = { who: "lemon", at: LEM_AT, spin: LEM_FACE, scale: LEM_S, team: "away", t, frozenT: frozen ? FRZ : undefined, pose: { armsUp: 0.85, spread: 0.25, mouth: 0.25, squash: 0.97 } };
  let showLem = true;
  let showPip = true;
  let ball: V3 | null = null;
  let ballSpin = 0;
  let c: Cam;
  let shake = 0;
  let cheer = 0.25;
  let extra: React.ReactNode = null;
  let led = t >= BUZZ ? 1 : 0;
  let flare = 0;

  if (id === "hook") {
    if (t < 0.96) {
      // flash-forward: the shot frozen mid-air, the arc already drawn
      const sp = shootPose(REL - 0.03);
      pip = pipDef(t, { eyes: 1, pose: { ...sp.pose, lookY: 0.3 } }, sp);
      lem = { ...lem, at: along(0.55, 0.45), lift: 0.22, frozenT: 0.3, pose: { armsUp: 1, spread: 0.1, fear: 1, mouth: 0.9, tilt: 0.12 } };
      c = camLerp(cam(add(along(1.75, -0.55), [0, 0.55, 0]), add(PIP_AT, [0, 1.12, 0]), 50), cam(add(along(1.6, -0.62), [0, 0.5, 0]), add(PIP_AT, [0, 1.12, 0]), 50), ease(local / 0.96));
      extra = <PathDots path={GOOD} upTo={1} from={0.03} color="#62e7ff" n={70} size={0.035} release={handsBall(pip)} />;
    } else {
      // full court: from behind Pip, crane up to show how far it is
      lem = { ...lem, pose: { ...lem.pose, wave: 1, wavePhase: t * 9 } };
      const k2 = ease((t - FULL + 0.2) / 0.7);
      c = camLerp(cam(add(along(-2.3, -0.75), [0, 1.2, 0]), add(along(3.0, 0), [0, 0.55, 0]), 46), cam(add(along(-3.4, -1.1), [0, 4.2, 0]), add(along(9.5, 0), [0, 0.0, 0]), 52), k2);
    }
  } else if (id === "iq") {
    // close-up: headband, then the eyes light up on "infinite"
    showLem = false;
    pip = pipDef(t, { eyes: ease((t - INFINITE) / 0.25), pose: { clasp: 0.85, mouth: 0.12, lookY: 0.05, lookX: 0.0, blink: t > INFINITE - 0.12 && t < INFINITE - 0.02 ? 1 : 0 } });
    c = camLerp(cam(add(along(1.9, -0.3), [0, 0.8, 0]), add(PIP_AT, [0, 0.62, 0]), 40), cam(add(along(1.55, -0.24), [0, 0.8, 0]), add(PIP_AT, [0, 0.64, 0]), 40), ease(k));
  } else if (id === "mate") {
    // Lemon, smug, over Pip's shoulder
    lem = { ...lem, pose: { armsUp: 0.5, spread: 0.1, mouth: 0.25 + 0.4 * Math.abs(Math.sin(t * 11)) * (local < 1.2 ? 1 : 0), lookX: 0, lookY: 0.05, tilt: -0.1 } };
    showPip = false;
    c = camLerp(cam(along(-0.95, 0.12, 0.9), add(LEM_AT, [0, 0.5, 0]), 38), cam(along(-0.75, 0.14, 0.88), add(LEM_AT, [0, 0.52, 0]), 38), ease(k));
  } else if (id === "slow") {
    // bullet time: the world stops, the camera keeps moving
    pip = pipDef(t, { eyes: 1, pose: { clasp: 0.85, mouth: 0.12, lookY: 0.25, lookX: 0.25 * Math.sin(t * 2) } });
    lem = { ...lem, pose: { ...lem.pose, wave: 1, wavePhase: FRZ * 9, mouth: 0.6 } };
    const mid = along(0.2, 0.05, 0);
    const a = lerp(2.75, 1.75, ease(k * 1.1));
    const r = lerp(2.1, 1.75, ease(k));
    const off: V3 = [Math.cos(a) * PERP[0] * r + Math.sin(a) * DIR[0] * r, 0, Math.cos(a) * PERP[1] * r + Math.sin(a) * DIR[1] * r];
    c = cam(add(mid, [off[0], lerp(1.1, 0.95, k), off[2]]), add(mid, [0, 0.62, 0]), 44);
    if (t > STOPS - 0.1) extra = <PathDots path={GOOD} upTo={ease((t - STOPS + 0.1) / 0.5) * 0.15} color="#62e7ff" n={70} size={0.03} release={RELEASE} />;
  } else if (id === "dist") {
    // overhead: measure it
    const draw = ease(local / 0.9);
    c = camLerp(cam(add(along(-3.0, 0), [0, 15.5, 0]), along(6.4, 0, 0), 58), cam(add(along(-2.6, 0), [0, 14.8, 0]), along(6.6, 0, 0), 58), ease(k));
    extra = <Measure draw={draw} />;
  } else if (id === "angle") {
    const wrong = t >= WRONG - 0.05;
    if (!wrong) {
      // the textbook 45 degrees, drawn in the air from the side
      const u = ease((t - S_ANGLE - 0.3) / 1.4);
      c = camLerp(cam(add(along(-3.2, -2.6), [0, 2.0, 0]), add(along(8.0, 0), [0, 2.9, 0]), 58), cam(add(along(-2.9, -2.4), [0, 2.0, 0]), add(along(8.0, 0), [0, 3.0, 0]), 58), ease(k * 2));
      extra = (
        <>
          <PathDots path={SHORT} upTo={u} color="#ff4b4b" n={110} size={0.07} release={RELEASE} />
          <Mark ok={false} position={add(shotPos(SHORT, 1, RELEASE), [0, 0.45, 0])} s={0.9 * ease((t - S_ANGLE - 1.75) / 0.15)} />
        </>
      );
    } else {
      // at the rim: 45 falls short and clanks; 40 drops through
      const lw = t - WRONG;
      const ug = ease((lw - 0.45) / 0.8);
      c = camLerp(cam(along(12.7, -3.5, RIM_Y + 0.6), along(13.95, 0, RIM_Y + 0.3), 50), cam(along(12.9, -3.1, RIM_Y + 0.55), along(14.0, 0, RIM_Y + 0.25), 50), ease(lw / 1.6));
      extra = (
        <>
          <PathDots path={SHORT} from={0.6} upTo={1} color="#ff4b4b" n={90} size={0.035} release={RELEASE} />
          <Mark ok={false} position={add(shotPos(SHORT, 1, RELEASE), [0, 0.32, 0])} s={0.35 * ease(lw / 0.15)} />
          <PathDots path={GOOD} from={0.6} upTo={0.6 + 0.4 * ug} color="#3dff7a" n={90} size={0.035} release={RELEASE} />
          <Mark ok position={[HOOP[0], RIM_Y + 0.45, HOOP[2]]} s={0.35 * ease((lw - 1.2) / 0.15)} />
        </>
      );
    }
  } else if (id === "speed") {
    // the launch vector
    const grow = ease(local / 0.5);
    showLem = false;
    pip = pipDef(t, { eyes: 1, spin: lerp(SPIN_TO_HOOP, faceTo(PIP_AT, along(0.5, -3.7)), 0.4) });
    const b0 = handsBall(pip);
    c = camLerp(cam(along(0.5, -3.7, 0.95), along(0.5, 0, 1.0), 44), cam(along(0.5, -3.45, 0.95), along(0.5, 0, 1.02), 44), ease(k));
    extra = <Arrow3 from={b0} pitch={(40 * Math.PI) / 180} yaw={Math.atan2(-DIR[0], -DIR[1])} len={1.7 * grow + 0.01} color="#ffd23f" w={0.03} />;
  } else if (id === "spin") {
    // the backspin, up close: a hologram ball he's spinning in his head
    pip = pipDef(t, { eyes: 1, pose: { clasp: 0.85, lookY: 0.6, mouth: 0.12 } });
    showLem = false;
    const holo = add(handsBall(pip), [0, 0.42, 0]);
    ballSpin = -(t - S_SPIN) * Math.PI * 2 * 1.2;
    c = camLerp(cam(add(holo, [PERP[0] * -0.75 + DIR[0] * 0.3, 0.05, PERP[1] * -0.75 + DIR[1] * 0.3]), add(holo, [0, -0.08, 0]), 40), cam(add(holo, [PERP[0] * -0.6 + DIR[0] * 0.25, 0.04, PERP[1] * -0.6 + DIR[1] * 0.25]), add(holo, [0, -0.06, 0]), 40), ease(k));
    extra = <Holo at={holo} spin={ballSpin} t={t} />;
  } else if (id === "release") {
    // the jump shot, low and from the front
    lem = { ...lem, frozenT: undefined, lift: Math.max(0, 0.3 * Math.sin(clamp01((t - REL - 0.05) / 0.55) * Math.PI)), pose: { armsUp: 1, spread: 0.05, mouth: 0.5, lookY: 0.4 } };
    pip = pipDef(t, { eyes: 1 });
    c = camLerp(cam(add(along(1.6, -1.25), [0, 0.6, 0]), add(PIP_AT, [0, 0.58, 0]), 48), cam(add(along(1.75, -1.45), [0, 0.45, 0]), add(PIP_AT, [0, 1.2, 0]), 50), ease((t - REL + 0.25) / 0.45));
    shake = t > REL && t < REL + 0.15 ? 0.006 : 0;
  } else if (id === "fly") {
    // chase the ball; the buzzer goes with it still in the air
    const b = ballAt(t, pip);
    const look = lerpV(add(b, [DIR[0] * 3, -0.4, DIR[1] * 3]), [HOOP[0], RIM_Y, HOOP[2]], ease(k * 1.4));
    c = cam(add(b, [-DIR[0] * 1.3 + PERP[0] * 0.35, 0.22, -DIR[1] * 1.3 + PERP[1] * 0.35]), look, 50);
    cheer = 0.5;
  } else if (id === "notin") {
    // Lemon, arms folded, not even watching
    lem = { ...lem, frozenT: undefined, spin: LEM_FACE + 0.2, pose: { clasp: 0.9, mouth: 0.25 + 0.4 * Math.abs(Math.sin(t * 11)), lookX: -0.3, lookY: 0.1, tilt: 0.12, blink: 0.35 } };
    showPip = false;
    c = camLerp(cam(add(LEM_AT, [-DIR[0] * 1.5 - PERP[0] * 0.2, 0.8, -DIR[1] * 1.5 - PERP[1] * 0.2]), add(LEM_AT, [0, 0.6, 0]), 40), cam(add(LEM_AT, [-DIR[0] * 1.3 - PERP[0] * 0.18, 0.78, -DIR[1] * 1.3 - PERP[1] * 0.18]), add(LEM_AT, [0, 0.6, 0]), 40), ease(k));
  } else if (id === "swish") {
    // at the rim in slow motion... swish; the arena explodes
    const after = t - SWISH;
    flare = after > 0 ? Math.sin(clamp01(after / 0.45) * Math.PI) : 0;
    cheer = after > 0 ? 1 : 0.4;
    const a = cam(add(along(13.7, -1.1), [0, RIM_Y + 0.12, 0]), [HOOP[0], RIM_Y - 0.08, HOOP[2]], 40);
    const b = cam(add(along(11.4, -2.6), [0, RIM_Y + 0.5, 0]), [HOOP[0], RIM_Y - 0.35, HOOP[2]], 50);
    c = camLerp(a, b, ease((after - 0.35) / 0.9));
    shake = after > 0 && after < 0.5 ? 0.008 : 0;
    extra = <Confetti origin={[HOOP[0], RIM_Y + 0.3, HOOP[2] + 1.0]} age={after - 0.05} n={420} spread={3.2} />;
  } else if (id === "how") {
    // Lemon can't process it; Pip taps his temple
    cheer = 1;
    lem = { ...lem, frozenT: t + 0.4, at: along(0.15, 0.36), spin: faceTo(along(0.15, 0.36), along(2.3, 0.03)) + 0.12, pose: { fear: 1, mouth: 0.95, armsUp: 0.3, spread: 0.7, lookX: -0.1, squash: 1.03 } };
    pip = pipDef(t, { at: along(0, -0.3), spin: SPIN_TO_HOOP - 0.35, eyes: 0.6, pose: { wave: 1, wavePhase: -Math.PI / 2 + 0.25 * Math.sin(t * 14), mouth: 0.1, lookX: -0.2, blink: 0.25, tilt: -0.06 } });
    const mid = along(0.08, 0.03);
    c = camLerp(cam(add(mid, [DIR[0] * 2.2, 0.9, DIR[1] * 2.2]), add(mid, [0, 0.5, 0]), 42), cam(add(mid, [DIR[0] * 1.95, 0.88, DIR[1] * 1.95]), add(mid, [0, 0.5, 0]), 42), ease(k));
    extra = <Confetti origin={add(mid, [-DIR[0] * 1.0, 0.5, -DIR[1] * 1.0])} age={local + 1.2} n={260} spread={2.4} />;
  } else {
    // rematch: Lemon wants the ball back
    cheer = 0.7;
    lem = { ...lem, frozenT: undefined, at: along(0.62, 0.2), spin: LEM_FACE + 0.7, pose: { clasp: 0.9, mouth: local < 0.6 ? 0.3 + 0.4 * Math.abs(Math.sin(t * 11)) : 0.2, lookY: 0.05, tilt: -0.05, squash: 0.98 } };
    pip = pipDef(t, { at: along(0, -0.05), spin: SPIN_TO_HOOP - 0.7, eyes: 0.5, pose: { mouth: 0.15, lookX: 0.05, spread: 0.35, tilt: 0.1 } });
    ball = handsBall(lem);
    const mid = along(0.31, 0.08);
    const side: V3 = [-PERP[0] * 1.8 + DIR[0] * 0.2, 0.86, -PERP[1] * 1.8 + DIR[1] * 0.2];
    c = camLerp(cam(add(mid, side), add(mid, [0, 0.6, 0]), 42), cam(add(mid, [side[0] * 0.9, 0.84, side[2] * 0.9]), add(mid, [0, 0.6, 0]), 42), ease(k));
  }
  if (!ball && id !== "spin") ball = ballAt(t, pip);
  if (id === "how") ball = null;
  if (t > SWISH + 3) led = 0;

  return (
    <>
      <CameraRig c={c} shake={shakeV(t, shake)} />
      <Exposure value={0.85} />
      <IndoorEnv intensity={0.35} />
      <color attach="background" args={["#0a0d18"]} />
      <fog attach="fog" args={["#0a0d18", 10, 36]} />
      <hemisphereLight args={["#cfd8ff", "#3a2412", 0.55]} />
      <directionalLight position={[3, 10, 4]} intensity={2.4} color="#fff4e2" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={10} shadow-camera-bottom={-10} />
      <spotLight position={[PIP_AT[0], 6, PIP_AT[2] + 1]} target-position={PIP_AT} angle={0.5} penumbra={0.7} intensity={45} distance={14} color="#fff2dc" />
      <spotLight position={[0, 6, HOOP_Z + 2]} angle={0.6} penumbra={0.7} intensity={35} distance={14} color="#fff2dc" />
      <Court />
      {id !== "dist" && <Roof />}
      <Crowd t={wt} cheer={cheer} />
      <Flashes wt={wt} rate={cheer > 0.9 ? 3 : 1} />
      <Hoop z={HOOP_Z} facing={1} flare={flare} led={led} />
      <Hoop z={-HOOP_Z} facing={-1} />
      {id !== "dist" && id !== "angle" && <Jumbotron won={t >= SWISH + 0.1} />}
      <Walls />
      {showPip && <Baller b={pip} />}
      {showLem && <Baller b={lem} />}
      {ball && <Ball position={ball} spin={t >= REL ? -(t - REL) * 6 * Math.PI * (t < SWISH ? 1 : 0.4) : 0} />}
      {extra}
    </>
  );
};

/** a glowing tape measure along the floor, ticks every 5 m */
const Measure: React.FC<{ draw: number }> = ({ draw }) => {
  const L = Math.hypot(HOOP[0] - PIP_AT[0], HOOP[2] - PIP_AT[2]);
  const len = L * draw;
  const yaw = Math.atan2(DIR[0], DIR[1]);
  return (
    <group position={[PIP_AT[0], 0.02, PIP_AT[2]]} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0, len / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.16, len + 0.001]} />
        <meshBasicMaterial color="#62e7ff" toneMapped={false} />
      </mesh>
      {Array.from({ length: 6 }).map((_, i) => {
        const z = (i / 5) * L;
        if (z > len + 0.01) return null;
        return (
          <mesh key={i} position={[0, 0.001, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[i % 5 === 0 ? 0.7 : 0.4, 0.07]} />
            <meshBasicMaterial color="#62e7ff" toneMapped={false} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.003, len]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.18, 24]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </group>
  );
};

/** a hologram ball spinning backwards, with spin arrows round it */
const Holo: React.FC<{ at: V3; spin: number; t: number }> = ({ at, spin, t }) => {
  const yaw = Math.atan2(DIR[0], DIR[1]);
  return (
    <group position={at}>
      <group rotation={[0, yaw, 0]}>
        <group rotation={[spin, 0, 0]}>
          <Ball position={[0, 0, 0]} s={1.9} />
          <mesh scale={BALL_R * 2.05}>
            <sphereGeometry args={[1, 18, 12]} />
            <meshBasicMaterial color="#62e7ff" wireframe transparent opacity={0.35} toneMapped={false} />
          </mesh>
        </group>
        {/* spin ring around the axis (Pip's left-right), with arrow heads */}
        <group rotation={[0, Math.PI / 2, 0]}>
          <mesh>
            <torusGeometry args={[BALL_R * 2.9, 0.008, 8, 64, Math.PI * 1.6]} />
            <meshBasicMaterial color="#62e7ff" toneMapped={false} />
          </mesh>
          {[0, Math.PI].map((a) => {
            const ang = a + Math.PI * 1.6;
            return (
              <mesh key={a} position={[Math.cos(ang) * BALL_R * 2.9, Math.sin(ang) * BALL_R * 2.9, 0]} rotation={[0, 0, ang]}>
                <coneGeometry args={[0.03, 0.07, 12]} />
                <meshBasicMaterial color="#62e7ff" toneMapped={false} />
              </mesh>
            );
          })}
        </group>
      </group>
      <pointLight color="#62e7ff" intensity={0.6 + 0.2 * Math.sin(t * 8)} distance={1.2} />
    </group>
  );
};
