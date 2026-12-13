import * as THREE from "three";
import { Pip, PipPose, defaultPose } from "../hop/Pip";
import { Stars } from "../hop/props";
import { rng } from "../hop/materials";
import { CameraRig, Cam, Exposure, Fog, Sun } from "./rig";
import { CHAOS_AT, LAND_AT, MAP_AT, UTURN_AT, bump, fieldAt, heatAt, lerp, sectionAt, smooth, win } from "./timeline";
import { Aurora, Bldg, Compass, CutawayEarth, FieldLines, Goose, GradientSky, Hill, HillTree, Mars, NightCity, Palm, PaperMap, Pigeon, Sand, Sea, SolarWind, SunGlow, V3, hillY, lerpV } from "./world";

const cam = (pos: V3, look: V3, fov = 40, near = 0.05): Cam => ({ pos, look, fov, near });
const lerpCam = (a: Cam, b: Cam, k: number): Cam => ({ pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k), near: lerp(a.near ?? 0.05, b.near ?? 0.05, k) });

/* ---------------- Pip ---------------- */
const H = 1.2;
const S = H / 1.44;
const P0: V3 = [0, hillY(0, 0), 0];
const BLINKS = [2.2, 20.6, 23.2, 26.4, 29.6, 44.0, 47.8, 52.9, 55.4, 58.2];
const blinkAt = (t: number) => Math.max(0, ...BLINKS.map((b) => 1 - Math.abs(t - b) / 0.09));
const breathe = (t: number) => 1 + 0.012 * Math.sin(t * 3.1);
const PipAt: React.FC<{ t: number; at: V3; pose: Partial<PipPose>; spin: number; held?: React.ReactNode; both?: React.ReactNode }> = ({ t, at, pose, spin, held, both }) => {
  const p: PipPose = { ...defaultPose, squash: breathe(t), ...pose, spin, blink: Math.max(pose.blink ?? 0, blinkAt(t)) };
  return (
    <group position={at}>
      <Pip pose={p} position={[0, 0.98 * S * p.squash * (1 - 0.2 * (p.tuck ?? 0)), 0]} scale={S} held={held} heldBoth={both} />
    </group>
  );
};

/* ---------------- flocks ---------------- */
type BirdState = { p: V3; h: number; bank: number; flap: number };
const vOffset = (i: number): [number, number] => {
  if (i === 0) return [0, 0];
  const k = Math.ceil(i / 2);
  return [-k * 1.9, (i % 2 ? 1 : -1) * k * 1.6]; // [back, side]
};
/** Integrates each bird's heading from t0 to t. headingAt(i, tau) gives that bird's heading. */
const flock = (n: number, t0: number, t: number, start: V3, h0: number, speed: number, headingAt: (i: number, tau: number) => number, climb = 0): BirdState[] => {
  const out: BirdState[] = [];
  const dt = 1 / 60;
  for (let i = 0; i < n; i++) {
    const [back, side] = vOffset(i);
    const fx = Math.cos(h0);
    const fz = -Math.sin(h0);
    let x = start[0] + fx * back + -fz * side * -1;
    let z = start[2] + fz * back + fx * side * -1;
    let y = start[1] + Math.abs(side) * 0.15;
    let h = h0;
    let prevH = h0;
    for (let tau = t0; tau < t; tau += dt) {
      prevH = h;
      h = headingAt(i, tau);
      x += Math.cos(h) * speed * dt;
      z += -Math.sin(h) * speed * dt;
      y += climb * dt;
    }
    const turn = (h - prevH) / dt;
    out.push({ p: [x, y + 0.3 * Math.sin(t * 2 + i), z], h, bank: THREE.MathUtils.clamp(-turn * 0.5, -0.9, 0.9), flap: t * 9 + i * 0.7 });
  }
  return out;
};
const R = rng(12);
const WANDER = Array.from({ length: 24 }).map(() => ({ w: (R() < 0.5 ? -1 : 1) * (0.7 + R() * 1.2), ph: R() * 6, a: 0.6 + R() }));
const hookBirds = (t: number) =>
  flock(11, 0, t, [1.5, P0[1] + 13, -9], Math.PI / 2, 8.5, (i, tau) => {
    // all at once: a U-turn (wrong way!), then a wobble
    const k = smooth((tau - UTURN_AT - i * 0.03) / 1.1);
    return Math.PI / 2 + Math.PI * k + (tau > UTURN_AT + 1 ? 0.25 * WANDER[i].a * Math.sin(tau * 2 + WANDER[i].ph) : 0);
  });
const migrateBirds = (t: number) =>
  flock(21, 42, t, [2, P0[1] + 21, -46], -Math.PI / 2, 7.5, (i, tau) => {
    if (tau < CHAOS_AT + i * 0.05) return -Math.PI / 2;
    const k = tau - CHAOS_AT - i * 0.05;
    const w = WANDER[i];
    return -Math.PI / 2 + w.w * k * smooth(k / 0.8) + 0.6 * Math.sin(k * 1.7 * w.a + w.ph) * smooth(k);
  });
const ctaBirds = (t: number) => flock(13, 56, t, [-0.5, P0[1] + 5.5, -3], Math.PI / 2 - 0.12, 7, () => Math.PI / 2 - 0.12, 0.5);
const Flock: React.FC<{ birds: BirdState[]; s?: number }> = ({ birds, s = 1.1 }) => (
  <>
    {birds.map((b, i) => (
      <Goose key={i} position={b.p} heading={b.h} bank={b.bank} flap={b.flap} s={s} />
    ))}
  </>
);

/* ---------------- the pigeon ---------------- */
const HEAD_TOP: V3 = [P0[0], P0[1] + H + 0.01, P0[2]];
const pigeonAt = (t: number) => {
  if (t < 51) return null;
  if (t < LAND_AT) {
    const k = smooth(win(t, 51.0, LAND_AT));
    const from: V3 = [HEAD_TOP[0] + 5, HEAD_TOP[1] + 4.5, HEAD_TOP[2] - 3];
    const p: V3 = [lerp(from[0], HEAD_TOP[0], k), lerp(from[1], HEAD_TOP[1], 1 - (1 - k) ** 2), lerp(from[2], HEAD_TOP[2], k)];
    return { p, heading: Math.atan2(-(HEAD_TOP[2] - from[2]), HEAD_TOP[0] - from[0]), flap: t * 26, wings: 1, tilt: 0, peck: 0 };
  }
  if (t < 55.2) {
    const look = smooth(win(t, MAP_AT + 0.2, MAP_AT + 0.6)) * (1 - smooth(win(t, 54.7, 55.0)));
    return { p: HEAD_TOP, heading: -Math.PI / 2 + 0.3 * Math.sin(t * 1.5) * (1 - look), flap: 0, wings: bump(t, LAND_AT, LAND_AT + 0.35, 0.05, 0.25), tilt: 0.35 * Math.sin(t * 4) * (t < MAP_AT ? 1 : 0.2), peck: look * 0.8 + 0.25 * bump(t, 54.5, 54.9, 0.1, 0.15) };
  }
  const k = win(t, 55.2, 56.2);
  return { p: [HEAD_TOP[0] - 3 * k, HEAD_TOP[1] + 3 * k * k + 1.5 * k, HEAD_TOP[2] - 5 * k] as V3, heading: Math.PI * 0.6, flap: t * 26, wings: 1, tilt: 0, peck: 0 };
};

/* ---------------- Pip's acting per section ---------------- */
const compassNeedle = (t: number) => (t < 20.3 ? 0.12 * Math.sin(t * 7) : 2.4 * (t - 20.3) + 1.1 * Math.sin((t - 20.3) * 1.9) + 0.12 * Math.sin(t * 9));
const pipAct = (t: number): { at: V3; spin: number; pose: Partial<PipPose>; both?: React.ReactNode } | null => {
  const sec = sectionAt(t).id;
  switch (sec) {
    case "hook": {
      const turn = smooth(win(t, UTURN_AT + 0.3, UTURN_AT + 1.0));
      return { at: P0, spin: 0.15, pose: { lookY: 0.75, lookX: -0.2 + 0.4 * turn, mouth: lerp(0.4, 0.9, turn), tilt: 0.15 * turn, armsUp: 0.15 } };
    }
    case "compass": {
      const up = smooth(win(t, 21.6, 22.1));
      return {
        at: P0,
        spin: 0,
        pose: { clasp: 1, lookY: lerp(-0.7, 0.15, up), lookX: 0, mouth: lerp(0.3, 0.85, smooth(win(t, 20.5, 21.0))), tilt: 0.18 * up * Math.sin(t * 2.4), squash: breathe(t) },
        both: (
          <group rotation={[0.9, 0, 0]} position={[0, 0.02, 0.1]}>
            <Compass needle={compassNeedle(t)} s={0.34} />
          </group>
        ),
      };
    }
    case "aurora":
      return { at: [0, 0.05, 0], spin: t < 28 ? Math.PI : 0, pose: { lookY: 0.8, armsUp: 0.35 * smooth(win(t, 25, 26)), spread: 0.4, mouth: 0.9 } };
    case "birds": {
      const ch = smooth(win(t, CHAOS_AT, CHAOS_AT + 0.6));
      return { at: P0, spin: Math.PI, pose: { lookY: 0.8, lookX: 0.5 * ch * Math.sin(t * 2.2), tilt: 0.2 * ch * Math.sin(t * 1.7), mouth: lerp(0.5, 0.9, ch), spread: 0.35 * ch } };
    }
    case "pigeon": {
      const mapK = smooth(win(t, MAP_AT - 0.3, MAP_AT + 0.2));
      const landed = t > LAND_AT ? Math.exp(-(t - LAND_AT) * 9) * Math.sin((t - LAND_AT) * 30) * 0.06 : 0;
      return {
        at: P0,
        spin: Math.PI,
        pose: { lookY: t < LAND_AT ? lerp(0.1, 0.7, smooth(win(t, 51.2, LAND_AT))) : 0.85, lookX: 0, mouth: t < MAP_AT ? 0.8 : 0.55, squash: breathe(t) - landed, clasp: mapK, tilt: 0.1 * Math.sin(t * 2) },
        both: mapK > 0.05 ? (
          <group position={[0, 0.12, 0.12]} rotation={[-0.35, 0, 0]}>
            <PaperMap s={0.9} open={mapK} />
          </group>
        ) : undefined,
      };
    }
    case "cta":
      return { at: P0, spin: Math.PI - 0.3, pose: { wave: smooth(win(t, 56.6, 57.0)), wavePhase: Math.sin(t * 9) * 1.2 + 1, mouth: 0.7, lookY: 0.3 } };
    default:
      return null;
  }
};

/* ---------------- camera ---------------- */
// space: the magnetosphere frame has the Sun straight up and the dipole axis horizontal (portrait-friendly)
export const camAt = (t: number): Cam => {
  const sec = sectionAt(t).id;
  switch (sec) {
    case "hook": {
      const k = smooth(win(t, 0, 3));
      return lerpCam(cam([1.3, P0[1] + 0.6, 4.4], [-0.5, P0[1] + 6.5, -9], 55), cam([1.2, P0[1] + 0.55, 4.0], [-0.3, P0[1] + 7.2, -8], 55), k);
    }
    case "core": {
      const k = smooth(win(t, 3, 8));
      return lerpCam(cam([0.35, 1.3, 6.8], [0, 0.05, 0], 40), cam([0.2, 0.7, 4.1], [0, 0.0, 0], 40), k);
    }
    case "field":
      return lerpCam(cam([0, 0, 7], [0, 0.2, 0], 40), cam([0, 0, 10.5], [0, 0.6, 0], 40), smooth(win(t, 8, 12)));
    case "cool": {
      if (t < 16) return lerpCam(cam([0.2, 0.7, 4.3], [0, 0, 0], 40), cam([0.3, 0.9, 5.0], [0, 0, 0], 40), smooth(win(t, 13, 16)));
      return lerpCam(cam([0, 0, 10.5], [0, 0.6, 0], 40), cam([0, 0, 8.5], [0, 0.3, 0], 40), smooth(win(t, 16, 19)));
    }
    case "compass": {
      const k = smooth(win(t, 19, 24));
      return lerpCam(cam([0.15, P0[1] + 1.6, 2.1], [0, P0[1] + 0.62, 0.1], 40), cam([0.2, P0[1] + 1.5, 2.5], [0, P0[1] + 0.68, 0.05], 40), k);
    }
    case "aurora": {
      if (t < 28) return lerpCam(cam([0.6, 1.1, 8.5], [0, 3.6, -12], 55), cam([0.5, 1.0, 7.4], [0, 4.0, -12], 55), smooth(win(t, 24, 28)));
      return lerpCam(cam([0.3, 0.55, 2.6], [0, 1.0, 0], 40), cam([0.25, 0.5, 2.2], [0, 1.0, 0], 40), smooth(win(t, 28, 31)));
    }
    case "grid": {
      const k = smooth(win(t, 31, 37));
      return lerpCam(cam([30, 95, 260], [0, 40, -160], 45, 1), cam([20, 85, 225], [0, 42, -170], 45, 1), k);
    }
    case "mars": {
      const k = smooth(win(t, 37, 42));
      return lerpCam(cam([0, -0.6, 7.2], [0, 0.6, 0], 40), cam([0, -0.5, 6.2], [0, 0.6, 0], 40), k);
    }
    case "birds": {
      const k = smooth(win(t, 42, 51));
      return lerpCam(cam([0.9, P0[1] + 0.7, 3.2], [-0.2, P0[1] + 10, -16], 55), cam([0.7, P0[1] + 0.6, 2.9], [0, P0[1] + 13, -6], 55), k);
    }
    case "pigeon": {
      const k = smooth(win(t, 51, 56));
      return lerpCam(cam([-0.4, P0[1] + 1.5, -3.6], [0, P0[1] + 1.25, 0], 40), cam([-0.3, P0[1] + 1.4, -3.0], [0, P0[1] + 1.2, 0], 40), k);
    }
    case "cta":
    default: {
      const k = smooth(win(t, 56, 60));
      return lerpCam(cam([1.6, P0[1] + 1.4, 5.5], [0, P0[1] + 3.5, -10], 45), cam([1.4, P0[1] + 1.3, 6.5], [0, P0[1] + 4.0, -10], 45), k);
    }
  }
};

/* ---------------- sets ---------------- */
const DAY_SUN: V3 = [0.45, 0.75, 0.55];
const GOLD_SUN: V3 = [0.25, 0.16, -0.95];
const SpaceSet: React.FC<{ t: number; c: Cam }> = ({ t, c }) => {
  const sec = sectionAt(t).id;
  const heat = heatAt(t);
  const field = fieldAt(t);
  const cutaway = sec === "core" || (sec === "cool" && t < 16);
  return (
    <>
      <Exposure value={0.9} />
      <color attach="background" args={["#020308"]} />
      <CameraRig c={c} />
      <Stars count={3000} radius={3000} />
      <ambientLight intensity={0.06} />
      {cutaway ? (
        <>
          <directionalLight position={[6, 3, 4]} intensity={2.6} color="#fff4e6" />
          <CutawayEarth heat={heat} t={t} spin={Math.PI / 4 + 0.03 * (t - 3)} tilt={-0.35} />
        </>
      ) : (
        <>
          {/* magnetosphere frame: Sun up (+y) */}
          <directionalLight position={[0.3, 10, 2]} intensity={2.8} color="#fff4e6" />
          <SunGlow position={[0, 40, -20]} size={22} />
          <group rotation={[0, 0, Math.PI / 2]}>
            {sec !== "mars" && (
              <>
                <CutawayEarth heat={heat} t={t} spin={t * 0.05} cut={0} auroraGlow={sec === "cool" ? smooth(win(t, 17.6, 18.6)) : 0} tilt={0} />
                <FieldLines strength={field} t={t} tilt={0} />
                <SolarWind t={t} field={field} />
              </>
            )}
            {sec === "mars" && (
              <>
                <Mars position={[0, 0, 0]} radius={0.8} spin={t * 0.04} t={t} leak={smooth(win(t, 37.4, 38.4))} />
                <SolarWind t={t} field={0} opacity={0.7} />
                <CutawayEarth position={[3.4, -1.7, -12]} heat={0} t={t} spin={t * 0.05} cut={0} tilt={0} s={1.3} />
              </>
            )}
          </group>
        </>
      )}
    </>
  );
};

const HillSet: React.FC<{ t: number; c: Cam }> = ({ t, c }) => {
  const sec = sectionAt(t).id;
  const gold = sec === "birds" || sec === "pigeon" || sec === "cta";
  const sunDir = gold ? GOLD_SUN : DAY_SUN;
  const a = pipAct(t);
  const pg = pigeonAt(t);
  return (
    <>
      <Exposure value={gold ? 0.6 : 0.62} />
      <CameraRig c={c} />
      {gold ? (
        <GradientSky center={c.pos} top="#2c4f8c" mid="#ffb36b" bottom="#c98a5a" sunDir={sunDir} sunCol="#fff0c0" sunAmt={1} />
      ) : (
        <GradientSky center={c.pos} top="#2a64c8" mid="#bcd9f2" bottom="#a9c4dc" sunDir={sunDir} sunCol="#ffffff" sunAmt={0.6} />
      )}
      <Fog color={gold ? "#e9b98a" : "#c8d8e6"} density={0.0035} />
      <Sun target={P0} dir={sunDir} size={14} dist={60} color={gold ? "#ffbb77" : "#fff1dc"} intensity={gold ? 2.6 : 3.0} />
      <hemisphereLight args={[gold ? "#ffcf9e" : "#bcd4ff", "#5a6a3a", 1.0]} />
      <Hill />
      {[
        [-14, -22, 1.3, 1],
        [16, -30, 1.5, 2],
        [-30, 8, 1.2, 3],
        [24, 14, 1.4, 4],
        [-8, 26, 1.1, 5],
        [40, -60, 1.8, 6],
        [-45, -55, 1.7, 7],
      ].map(([x, z, s, seed], i) => (
        <HillTree key={i} position={[x, hillY(x, z) - 0.2, z]} s={s} seed={seed} />
      ))}
      {a && <PipAt t={t} at={a.at} spin={a.spin} pose={a.pose} both={a.both} />}
      {sec === "hook" && <Flock birds={hookBirds(t)} s={1.3} />}
      {sec === "birds" && <Flock birds={migrateBirds(t)} s={1.3} />}
      {sec === "cta" && <Flock birds={ctaBirds(t)} s={1.2} />}
      {pg && <Pigeon position={pg.p} heading={pg.heading} flap={pg.flap} wingsOut={pg.wings} headTilt={pg.tilt} peck={pg.peck} s={1.15} />}
    </>
  );
};

const BeachSet: React.FC<{ t: number; c: Cam }> = ({ t, c }) => {
  const a = pipAct(t);
  const amp = smooth(win(t, 24.2, 25.4));
  return (
    <>
      <Exposure value={1.0} />
      <color attach="background" args={["#030914"]} />
      <CameraRig c={c} />
      <Stars count={4000} radius={2500} />
      <hemisphereLight args={["#3cff9a", "#0a1418", 0.35 + 0.35 * amp * (0.85 + 0.15 * Math.sin(t * 1.3))]} />
      <directionalLight position={[-20, 30, -60]} intensity={0.9 * amp} color="#6dffb0" />
      <directionalLight position={[30, 40, 30]} intensity={0.25} color="#9bb6ff" />
      <Aurora t={t} amp={amp} center={[0, 0, 0]} />
      <Sand />
      <Sea t={t} tint="#0b2a2a" />
      {/* green glow on the water under the aurora */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, -260]}>
        <planeGeometry args={[1400, 500]} />
        <meshBasicMaterial color="#1fbf6a" transparent opacity={0.13 * amp} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <Palm position={[-2.4, 0, -2.5]} h={7.5} lean={0.35} rot={Math.PI} t={t} seed={1} />
      <Palm position={[2.6, 0, -1.0]} h={8.5} lean={0.3} rot={0} t={t} seed={2} />
      <Palm position={[-3.2, 0, 2.5]} h={6.0} lean={0.2} rot={Math.PI + 0.4} t={t} seed={3} />
      {/* soft moonlight fill so Pip stays orange */}
      <pointLight position={[1.5, 2.5, 4]} intensity={t >= 28 ? 26 : 30} distance={14} color="#ffe6cc" />
      {a && <PipAt t={t} at={a.at} spin={a.spin} pose={a.pose} />}
    </>
  );
};

const CitySet: React.FC<{ t: number; c: Cam }> = ({ t, c }) => {
  // a blackout front sweeps across from +x after 32.4 s, with flicker just before
  const lightAt = (b: Bldg) => {
    const front = 32.4 + (290 - b.x) / 150 + b.seed * 0.5 + (b.z + 300) * 0.001;
    if (t < front - 0.6) return 1;
    if (t < front) return Math.sin(t * 60 + b.seed * 20) > 0 ? 1 : 0.15;
    if (b.seed > 0.93) return t % 0.5 < 0.08 ? 0.8 : 0; // a few backup generators flicker
    return 0;
  };
  return (
    <>
      <Exposure value={1.0} />
      <color attach="background" args={["#040a16"]} />
      <CameraRig c={c} />
      <Stars count={2500} radius={2500} />
      <Fog color="#06101c" density={0.0011} />
      <hemisphereLight args={["#1d4a55", "#05070b", 0.25]} />
      <Aurora t={t} amp={0.9} center={[0, 120, -420]} />
      <NightCity lightAt={lightAt} />
    </>
  );
};

export const CoreScene: React.FC<{ t: number }> = ({ t }) => {
  const sec = sectionAt(t).id;
  const c = camAt(t);
  if (sec === "core" || sec === "field" || sec === "cool" || sec === "mars") return <SpaceSet t={t} c={c} />;
  if (sec === "aurora") return <BeachSet t={t} c={c} />;
  if (sec === "grid") return <CitySet t={t} c={c} />;
  return <HillSet t={t} c={c} />;
};

export const project = (p: V3, c: Cam, w: number, h: number) => {
  const pc = new THREE.PerspectiveCamera(c.fov, w / h, 0.05, 90000);
  pc.position.set(...c.pos);
  pc.lookAt(...c.look);
  pc.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(pc);
  return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, behind: v.z > 1 };
};
