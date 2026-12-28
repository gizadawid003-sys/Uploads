import * as THREE from "three";
import { Pip, PipPose, defaultPose } from "../hop/Pip";
import { Stars } from "../hop/props";
import { CameraRig, Cam, Exposure, Fog, Sun } from "../core/rig";
import { GradientSky, SunGlow, lerpV } from "../core/world";
import { BONK_AT, COIN_AT, LIT_AT, THROW_AT, TOP_AT, airAt, bump, flatAt, lerp, sectionAt, slopeAt, smooth, win } from "./timeline";
import { AirDome, Arrow, CoinViewer, DISC_R, DizzyStars, Guardrail, IceAxe, LIP_BACK, MorphEarth, Pebble, RAIL_Z, RimLedge, Sign, SlopeGround, V3, WaterDome, fieldAt, tiltAt } from "./world";

const cam = (pos: V3, look: V3, fov = 40, near = 0.05): Cam => ({ pos, look, fov, near });
const lerpCam = (a: Cam, b: Cam, k: number): Cam => ({ pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k), near: lerp(a.near ?? 0.05, b.near ?? 0.05, k) });

/* ---------------- Pip ---------------- */
const H = 1.2;
const S = H / 1.44;
const BLINKS = [1.8, 5.2, 10.4, 20.6, 26.4, 31.2, 35.6, 38.8, 42.6, 47.0, 54.2, 57.4];
const blinkAt = (t: number) => Math.max(0, ...BLINKS.map((b) => 1 - Math.abs(t - b) / 0.09));
const breathe = (t: number) => 1 + 0.012 * Math.sin(t * 3.1);
type Act = { at: V3; spin: number; pose: Partial<PipPose>; rot?: V3; held?: React.ReactNode; both?: React.ReactNode; scale?: number };
const PipAt: React.FC<{ t: number; a: Act }> = ({ t, a }) => {
  const p: PipPose = { ...defaultPose, squash: breathe(t), ...a.pose, spin: a.spin, blink: Math.max(a.pose.blink ?? 0, blinkAt(t)) };
  return (
    <group position={a.at} rotation={a.rot ?? [0, 0, 0]} scale={a.scale ?? 1}>
      <Pip pose={p} position={[0, 0.98 * S * p.squash * (1 - 0.2 * (p.tuck ?? 0)), 0]} scale={S} held={a.held} heldBoth={a.both} />
    </group>
  );
};

/* ---------------- the walk (trek) ---------------- */
const DEG = Math.PI / 180;
const walkSpeed = (t: number) => lerp(1.5, 0.28, smooth(win(t, 29.5, 39.5)));
const travelAt = (t: number) => {
  let d = 0;
  for (let tau = 29; tau < t; tau += 1 / 60) d += walkSpeed(tau) / 60;
  return d;
};
const trekPip = (t: number): Act => {
  const s = slopeAt(t) * DEG;
  const steep = smooth((slopeAt(t) - 52) / 14);
  // lean into the hill while walking, lean back off the wall when climbing
  const L = lerp(Math.min(0.3, s * 0.45), -0.35, steep);
  // keep the body clear of the ground plane (normal n = (0, cos s, sin s) through the feet)
  const d = Math.max(0, (0.47 - 0.6 * Math.cos(s + L)) / Math.max(0.2, Math.sin(s)));
  const ph = travelAt(t) * 95;
  const chop = steep > 0.5 ? bump((t * 1.1) % 1, 0.1, 0.5, 0.15, 0.25) : 0;
  return {
    at: [0, 0, d],
    rot: [-L, 0, 0],
    spin: Math.PI,
    pose: {
      pedal: lerp(1, 0.5, steep),
      phase: ph,
      squash: breathe(t) + 0.03 * Math.sin(ph * 0.55) * (1 - steep),
      armsUp: lerp(0.08 + 0.08 * Math.sin(ph * 0.27), 0.85 - 0.25 * chop, steep),
      flail: 0.25 * (1 - steep),
      tuck: 0.45 * steep,
      mouth: lerp(0.3, 0.75, smooth(win(t, 33, 38))),
      lookY: lerp(0.2, 0.75, steep),
      lookX: 0,
      tilt: 0.06 * Math.sin(ph * 0.27),
    },
    held: steep > 0.02 ? (
      <group position={[0, 0.02, 0]} rotation={[0.5 + 0.45 * chop, 0, 0]} scale={steep}>
        <IceAxe s={1.1} />
      </group>
    ) : undefined,
  };
};

/* ---------------- the edge ---------------- */
const P_RAIL: V3 = [0.6, 0, -0.9];
const P_MID: V3 = [0.6, 0, 0.9];
const VIEW_X = 1.3;
const VIEW: V3 = [VIEW_X, 0, RAIL_Z + 0.32];
const P_VIEW: V3 = [VIEW_X, 0, -0.68];
const P_THROW: V3 = [0.5, 0, -0.9];
const THROW_SPIN = Math.PI / 4;
const HEAD_TOP = 1.21;
/** Pebble: up off the world, straight back down onto Pip's head, then a bounce. */
const HAND0: V3 = [P_THROW[0] + (-0.515 * Math.cos(THROW_SPIN) + 0.04 * Math.sin(THROW_SPIN)), 1.47, P_THROW[2] + (0.515 * Math.sin(THROW_SPIN) + 0.04 * Math.cos(THROW_SPIN))];
const pebbleAt = (t: number): V3 | null => {
  if (t < THROW_AT || t > 55) return null;
  if (t < BONK_AT) {
    const T = BONK_AT - THROW_AT;
    const tau = t - THROW_AT;
    const g = 9.8;
    const v = (HEAD_TOP + 0.04 - HAND0[1] + 0.5 * g * T * T) / T;
    const k = tau / T;
    return [lerp(HAND0[0], P_THROW[0], k), HAND0[1] + v * tau - 0.5 * g * tau * tau, lerp(HAND0[2], P_THROW[2], k)];
  }
  const tau = t - BONK_AT;
  const land = (2.4 + Math.sqrt(2.4 * 2.4 + 4 * 4.9 * (HEAD_TOP + 0.04 - 0.05))) / 9.8;
  const tt = Math.min(tau, land);
  return [P_THROW[0] + 0.9 * tt, Math.max(0.05, HEAD_TOP + 0.04 + 2.4 * tt - 4.9 * tt * tt), P_THROW[2] + 0.4 * tt];
};
const edgePip = (t: number): Act => {
  if (t < TOP_AT) {
    // hauling up over the back lip
    const k = smooth(win(t, 40, TOP_AT));
    return { at: [P_RAIL[0], lerp(-0.95, 0, k), LIP_BACK + lerp(0.3, -0.25, smooth(win(t, 40.5, TOP_AT)))], spin: Math.PI, pose: { armsUp: lerp(1, 0.2, k), pedal: 1, phase: t * 60, mouth: 0.8, lookY: 0.3, tuck: 0.4 * (1 - k) } };
  }
  if (t < 43.8) {
    const k = win(t, TOP_AT + 0.25, 43.6);
    const hop = t < TOP_AT + 0.25 ? 1 - 0.12 * Math.sin(win(t, TOP_AT, TOP_AT + 0.25) * Math.PI) : 1;
    const walking = t > TOP_AT + 0.25 && k < 1;
    return { at: [P_MID[0], 0, lerp(LIP_BACK - 0.25, P_MID[2], smooth(k) * 0.3 + k * 0.7)], spin: Math.PI, pose: { pedal: walking ? 1 : 0, phase: t * 70, squash: hop * breathe(t), mouth: lerp(0.45, 0.7, smooth(win(t, 43.2, 43.7))), lookY: lerp(0.15, 0.35, smooth(win(t, 43.2, 43.7))), flail: walking ? 0.15 : 0 } };
  }
  if (t < 47.4) {
    const k = win(t, 44.0, 45.2);
    const whoa = smooth(win(t, 45.1, 45.5));
    const read = smooth(win(t, 46.3, 46.7));
    return {
      at: lerpV(P_MID, P_RAIL, smooth(k) * 0.3 + k * 0.7),
      spin: Math.PI,
      pose: { pedal: k > 0 && k < 1 ? 1 : 0, phase: t * 70, spread: whoa * (1 - 0.6 * read), mouth: lerp(0.6, 1, whoa) - 0.35 * read, lookY: lerp(0.3, 0.05, Math.max(whoa, read)), lookX: -0.8 * read, tilt: -0.15 * read, squash: breathe(t) - 0.05 * bump(t, 45.1, 45.6, 0.1, 0.2) },
    };
  }
  if (t < 50) {
    const k = smooth(win(t, 47.0, 47.5));
    const peek = smooth(win(t, 47.9, 48.2));
    return {
      at: lerpV(P_RAIL, P_VIEW, k),
      spin: Math.PI,
      rot: [-0.14 * peek, 0, 0],
      pose: { pedal: k > 0 && k < 1 ? 1 : 0, phase: t * 70, wave: bump(t, COIN_AT - 0.35, COIN_AT + 0.2, 0.15, 0.15) * 0.6, wavePhase: 0, mouth: lerp(0.5, 0.7, peek), lookY: 0.1, squash: breathe(t) + 0.025 * peek * Math.sin(t * 14) },
    };
  }
  // pebble
  const wind = smooth(win(t, 50.3, THROW_AT));
  const fling = 1 - smooth(win(t, THROW_AT + 0.05, THROW_AT + 0.5));
  const bonk = t > BONK_AT ? Math.exp(-(t - BONK_AT) * 5) : 0;
  const dazed = smooth(win(t, BONK_AT, BONK_AT + 0.2));
  const watch = t > THROW_AT && t < BONK_AT ? 1 : 0;
  return {
    at: P_THROW,
    spin: THROW_SPIN,
    pose: {
      armsUp: t < THROW_AT ? wind : fling * 0.9,
      squash: breathe(t) - 0.22 * bonk * Math.abs(Math.cos((t - BONK_AT) * 16)),
      mouth: t < BONK_AT ? lerp(0.45, 0.8, watch) : 0.55,
      lookY: t < BONK_AT ? lerp(0.1, 0.95, watch * smooth(win(t, THROW_AT, THROW_AT + 0.25))) : 0.4,
      lookX: dazed * 0.6 * Math.sin(t * 5),
      tilt: dazed * 0.22 * Math.sin(t * 3),
      blink: t > BONK_AT && t < BONK_AT + 0.5 ? 1 : 0,
    },
    held: t < THROW_AT ? <Pebble position={[0, 0.12, 0]} spin={0} s={0.09} /> : undefined,
  };
};
export const headAt = (): V3 => [P_THROW[0], HEAD_TOP, P_THROW[2]];

/* ---------------- camera ---------------- */
export const camAt = (t: number): Cam => {
  const sec = sectionAt(t).id;
  switch (sec) {
    case "hook": {
      const k = smooth(win(t, 0, 3));
      return lerpCam(cam([0.3, 1.0, 4.4], [0, 1.22, 0], 40), cam([0.2, 1.0, 4.0], [0, 1.25, 0], 40), k);
    }
    case "shape": {
      const k = smooth(win(t, 3.4, 7.4));
      return lerpCam(cam([0, 1.2, 6.0], [0, 0.05, 0], 40), cam([0, 6.4, 6.9], [0, -0.45, 0], 45), k);
    }
    case "gravity": {
      const k = smooth(win(t, 9, 16));
      return lerpCam(cam([1.0, 1.25, 6.4], [1.0, 0.3, 0], 40), cam([1.05, 1.1, 6.0], [1.05, 0.35, 0], 40), k);
    }
    case "oceans": {
      const k = smooth(win(t, 16, 23));
      return lerpCam(cam([0, 4.6, 7.0], [0, -0.35, 0], 45), cam([0, 3.6, 6.4], [0, -0.1, 0], 45), k);
    }
    case "sun": {
      const k = smooth(win(t, 23, 29));
      return lerpCam(cam([0, 1.5, 7.6], [0, 0.55, -2], 45), cam([0, 2.2, 7.0], [0, 0.4, -1.5], 45), k);
    }
    case "trek": {
      const k = smooth(win(t, 29, 40));
      const s = slopeAt(t) * DEG;
      return lerpCam(cam([6.4, 1.25, 0.3], [0, 0.42, -0.4], 40), cam([6.0, 1.3, 0.8], [0, 0.55 + 0.15 * Math.sin(s), -0.2], 40), k);
    }
    case "edge": {
      if (t < 41.2) return lerpCam(cam([0.75, 1.05, -0.3], [0.6, 0.25, LIP_BACK], 40), cam([0.7, 1.0, -0.4], [0.6, 0.35, LIP_BACK], 40), smooth(win(t, 40, 41.2)));
      if (t < 44) {
        // in front of Pip (railing behind the camera), dollying back as Pip walks up
        const k = smooth(win(t, 41.2, 43.8));
        return lerpCam(cam([0.7, 1.0, -0.4], [0.6, 0.35, LIP_BACK], 40), cam([0.66, 1.0, -1.5], [0.6, 0.62, 0.9], 55), k);
      }
      if (t < 45.8) return lerpCam(cam([1.45, 2.3, 3.0], [0.15, 0.62, -1.7], 45), cam([1.3, 2.15, 2.6], [0.15, 0.65, -1.7], 45), smooth(win(t, 44, 45.8)));
      if (t < 47.4) return lerpCam(cam([0.6, 2.55, -3.2], [0.6, 0.72, -0.9], 40), cam([0.6, 2.5, -2.95], [0.6, 0.72, -0.9], 40), smooth(win(t, 45.8, 47.4)));
      return lerpCam(cam([5.4, 1.2, -0.85], [VIEW_X, 0.8, -1.0], 40), cam([5.0, 1.18, -0.85], [VIEW_X, 0.82, -1.0], 40), smooth(win(t, 47.4, 50)));
    }
    case "pebble": {
      const k = smooth(win(t, 50, 55));
      return lerpCam(cam([3.95, 1.6, 2.55], [0.5, 0.82, -0.9], 40), cam([3.7, 1.55, 2.3], [0.5, 0.8, -0.9], 40), k);
    }
    case "cta":
    default: {
      const k = smooth(win(t, 55, 58.2));
      return lerpCam(cam([0, 4.4, 7.2], [0, -0.4, 0], 45), cam([0, 0.9, 5.8], [0, 0.55, 0], 40), k);
    }
  }
};

/* ---------------- sets ---------------- */
const SPACE_LIGHT: V3 = [4, 5, 5];
const Space: React.FC<{ c: Cam; exposure?: number }> = ({ c, exposure = 1 }) => (
  <>
    <Exposure value={exposure} />
    <color attach="background" args={["#020308"]} />
    <CameraRig c={c} />
    <Stars count={3000} radius={3000} />
  </>
);

const HookSet: React.FC<{ t: number; c: Cam }> = ({ t, c }) => {
  const a: Act = {
    at: [0, 0.06 * Math.sin(t * 1.6), 0],
    spin: 0.2 + 0.08 * Math.sin(t * 0.9),
    pose: { armsUp: 0.95, mouth: 0.75, lookY: 0.95, lookX: 0, tilt: 0.06 * Math.sin(t * 2), pedal: 0.25, phase: t * 30 },
    both: (
      <group position={[0, 0.16, 0.02]} rotation={[0.62, 0, 0.06 * Math.sin(t * 2.2)]}>
        <MorphEarth k={1} spin={t * 4.2} s={0.25} />
      </group>
    ),
  };
  return (
    <>
      <Space c={c} />
      <ambientLight intensity={0.12} />
      <directionalLight position={[3, 4, 5]} intensity={2.6} color="#fff2e0" />
      <directionalLight position={[-4, 2, -3]} intensity={1.4} color="#7fb6ff" />
      <SunGlow position={[-40, 60, -160]} size={34} />
      <PipAt t={t} a={a} />
    </>
  );
};

/** Disc views (shape, gravity, oceans, sun, cta). */
const DiscSet: React.FC<{ t: number; c: Cam }> = ({ t, c }) => {
  const sec = sectionAt(t).id;
  const k = flatAt(t);
  // oceans/air
  const dryK = sec === "oceans" || sec === "sun" ? smooth(win(t, 16.4, 18.4)) : sec === "cta" ? k : 0;
  const domeH = (sec === "oceans" || sec === "sun" ? smooth(win(t, 16.4, 18.6)) : sec === "cta" ? smooth((k - 0.5) / 0.5) : 0) * 0.42;
  const airK = sec === "oceans" ? smooth(win(t, 20.2, 22.2)) : 1;
  const airAmt = sec === "oceans" ? smooth(win(t, 19.6, 20.2)) : sec === "sun" ? 1 - smooth(win(t, 23, 23.6)) : 0;
  // sun
  const sunY = sec === "sun" ? THREE.MathUtils.clamp((t - LIT_AT) * 4.5, -5, 2.4) : 6;
  const lit = sec === "sun" ? smooth(win(t, LIT_AT, LIT_AT + 0.3)) : 1;
  const spin = sec === "shape" ? 0.5 + 0.12 * (t - 3) : sec === "cta" ? 1.2 + 0.25 * (t - 55) : 1.2;
  return (
    <>
      <Space c={c} exposure={sec === "sun" ? lerp(0.85, 1.05, lit) : 1} />
      <ambientLight intensity={sec === "sun" ? lerp(0.05, 0.12, lit) : 0.12} />
      {sec === "sun" ? (
        <>
          <directionalLight position={[3, sunY, -14]} intensity={3.6 * lit} color="#fff0d6" />
          <directionalLight position={[2, 3, 6]} intensity={0.25 + 0.6 * lit} color="#9fbfff" />
          <SunGlow position={[3, sunY, -14]} size={5} />
        </>
      ) : (
        <>
          <directionalLight position={SPACE_LIGHT} intensity={3.0} color="#fff2e0" />
          <directionalLight position={[-5, 1.5, -4]} intensity={0.8} color="#7fb6ff" />
          <SunGlow position={[60, 90, -300]} size={40} />
        </>
      )}
      <MorphEarth k={k} spin={spin} dry={dryK} />
      <WaterDome r={1.08} h={domeH} t={t} />
      <AirDome r={lerp(2.15, 1.5, airK)} h={lerp(0.16, 0.78, airK)} amt={airAmt} />
      {sec === "shape" && <RadiusLine grow={smooth(win(t, 6.6, 7.4))} />}
      {sec === "gravity" && <GravityField t={t} />}
    </>
  );
};

const RadiusLine: React.FC<{ grow: number }> = ({ grow }) => {
  if (grow < 0.01) return null;
  return (
    <group position={[0, 0.03, 0]}>
      <mesh position={[(DISC_R * grow) / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.018, 0.018, DISC_R * grow, 10]} />
        <meshBasicMaterial color="#ffd23a" toneMapped={false} />
      </mesh>
      {[0, DISC_R * grow].map((x, i) => (
        <mesh key={i} position={[x, 0, 0]}>
          <sphereGeometry args={[0.045, 16, 10]} />
          <meshBasicMaterial color="#ffd23a" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

// arrows in the vertical x-y plane through the centre, from the middle (x=0) past the rim
const ARROWS = (() => {
  const out: { at: V3; dir: [number, number]; i: number }[] = [];
  let i = 0;
  for (const y of [0.32, 0.85, 1.45, -0.55])
    for (const x of [0.0, 0.5, 1.0, 1.5, 1.95, 2.35]) {
      if (y < 0 && (x === 0 || x > 2)) continue;
      const [gx, gy] = fieldAt(x, y);
      const m = Math.hypot(gx, gy);
      out.push({ at: [x, y, 0.15], dir: [gx / m, gy / m], i: i++ });
    }
  return out;
})();
const MINI = [0.12, 0.85, 1.45, 1.86].map((r) => ({ r, tilt: tiltAt(r) }));
const GravityField: React.FC<{ t: number }> = ({ t }) => (
  <>
    {ARROWS.map((a) => (
      <Arrow key={a.i} at={a.at} dir={a.dir} len={0.32} grow={smooth(win(t, 9.4 + a.i * 0.07, 9.8 + a.i * 0.07))} />
    ))}
    {MINI.map((m, i) => {
      const k = smooth(win(t, 12.6 + i * 0.35, 13.0 + i * 0.35));
      if (k < 0.01) return null;
      const a: Act = { at: [m.r, 0, 0.45], rot: [0, 0, -m.tilt * k], spin: 0, scale: 0.27 * (0.6 + 0.4 * k), pose: { mouth: 0.3 + 0.5 * (m.r / 2), spread: 0.5 * (m.r / 2), lookX: -0.4 } };
      return <PipAt key={i} t={t} a={a} />;
    })}
  </>
);

const TrekSet: React.FC<{ t: number; c: Cam }> = ({ t, c }) => {
  const s = slopeAt(t) * DEG;
  const air = airAt(t) / 100;
  const sunDir: V3 = [0.7, 0.55, 0.45];
  const col = (a: string, b: string) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), 1 - air).getHexString();
  return (
    <>
      <Exposure value={lerp(0.62, 0.9, 1 - air)} />
      <CameraRig c={c} />
      <GradientSky center={c.pos} top={col("#2f6fd0", "#010208")} mid={col("#c3dcf2", "#070a16")} bottom={col("#b8a68e", "#05060c")} sunDir={sunDir} sunCol="#fff6e0" sunAmt={0.8} />
      <Stars count={3000} radius={2500} opacity={smooth((1 - air - 0.35) / 0.5)} />
      <Fog color={col("#cdd9e4", "#05060c")} density={0.02 * air * air} />
      <Sun target={[0, 0, 0]} dir={sunDir} size={5} dist={30} color="#fff1dc" intensity={3.2} />
      <hemisphereLight args={[col("#bcd4ff", "#3a4660"), "#5a4a3a", lerp(0.25, 0.9, air)]} />
      <SlopeGround slope={s} travel={travelAt(t)} />
      <PipAt t={t} a={trekPip(t)} />
    </>
  );
};

const EdgeSet: React.FC<{ t: number; c: Cam }> = ({ t, c }) => {
  const sunDir: V3 = [0.55, 0.5, -0.65];
  const pb = pebbleAt(t);
  const paid = t > COIN_AT + 0.15 ? 1 : 0;
  return (
    <>
      <Exposure value={0.95} />
      <color attach="background" args={["#010206"]} />
      <CameraRig c={c} />
      <Stars count={4500} radius={2500} />
      <SunGlow position={[sunDir[0] * 900, sunDir[1] * 900, sunDir[2] * 900]} size={60} />
      <Sun target={[0.5, 0, -0.5]} dir={sunDir} size={5} dist={30} color="#fff3e2" intensity={3.4} />
      <hemisphereLight args={["#3a4a70", "#2a2420", 0.35]} />
      <directionalLight position={[-3, 2, -6]} intensity={0.7} color="#8fb0ff" />
      <directionalLight position={[0.6, 1.2, 3]} intensity={1.5} color="#ffe9d0" />
      <RimLedge />
      <Guardrail from={-6} to={6} z={RAIL_Z} />
      <group position={[-0.75, 1.02, RAIL_Z + 0.04]}>
        <Sign position={[0, 0.05, 0]} />
      </group>
      <CoinViewer position={VIEW} paid={paid} />
      <PipAt t={t} a={edgePip(t)} />
      {pb && <Pebble position={pb} spin={t * 9} s={0.09} />}
      <DizzyStars center={[P_THROW[0], HEAD_TOP + 0.12, P_THROW[2]]} t={t} amt={t > BONK_AT ? smooth(win(t, BONK_AT, BONK_AT + 0.25)) * (1 - smooth(win(t, 54.4, 54.9))) : 0} />
    </>
  );
};

const CtaSet: React.FC<{ t: number; c: Cam }> = ({ t, c }) => {
  // Pip pops up on the North Pole once the ball has formed, and waves
  const pop = smooth(win(t, 57.0, 57.35));
  const a: Act = { at: [0, 1 - flatAt(t) - 0.02, 0], spin: 0, scale: 0.26 * pop, pose: { wave: smooth(win(t, 57.3, 57.6)), wavePhase: Math.sin(t * 9) * 1.2 + 1, mouth: 0.75, lookY: 0.2, squash: breathe(t) + 0.15 * (1 - pop) } };
  return (
    <>
      <DiscSet t={t} c={c} />
      {pop > 0.01 && <PipAt t={t} a={a} />}
    </>
  );
};

export const FlatScene: React.FC<{ t: number }> = ({ t }) => {
  const sec = sectionAt(t).id;
  const c = camAt(t);
  if (sec === "hook") return <HookSet t={t} c={c} />;
  if (sec === "trek") return <TrekSet t={t} c={c} />;
  if (sec === "edge" || sec === "pebble") return <EdgeSet t={t} c={c} />;
  if (sec === "cta") return <CtaSet t={t} c={c} />;
  return <DiscSet t={t} c={c} />;
};

export const project = (p: V3, c: Cam, w: number, h: number) => {
  const pc = new THREE.PerspectiveCamera(c.fov, w / h, 0.05, 90000);
  pc.position.set(...c.pos);
  pc.lookAt(...c.look);
  pc.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(pc);
  return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, behind: v.z > 1 };
};
