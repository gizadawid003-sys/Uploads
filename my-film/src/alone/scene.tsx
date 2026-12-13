import * as THREE from "three";
import { Pip, PipPose, defaultPose } from "../hop/Pip";
import { Earth, Stars } from "../hop/props";
import { CameraRig, Cam, Exposure, Sun } from "../core/rig";
import { lerpV } from "../core/world";
import { WOW_AT, BENCH_AT, CROSS_AT, DOTS_AT, FAIL_AT, GREEN_AT, INSERT_AT, NOSIG_AT, PHONES_AT, SENT_AT, SHOUT_AT, SKY_AT, TYPE_AT, bump, lerp, powerAt, sectionAt, smooth, win } from "./timeline";
import { Baguette, Bench, BreadStall, DroppedStuff, Phone, Screen, SkyMode, Street, TrafficLight, V3 } from "./world";

const cam = (pos: V3, look: V3, fov = 40): Cam => ({ pos, look, fov, near: 0.05, far: 2000 });
const lerpCam = (a: Cam, b: Cam, k: number): Cam => ({ pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k), near: 0.05, far: 2000 });

/* ---------------- Pip ---------------- */
const H = 1.2;
const S = H / 1.44;
const BODY_Y = 0.98 * S;
const BLINKS = [2.5, 6.1, 10.2, 14.6, 18.3, 22.1, 28.4, 32.0, 36.6, 40.6, 49.2, 57.4];
const blinkAt = (t: number) => Math.max(0, ...BLINKS.map((b) => 1 - Math.abs(t - b) / 0.09));
type Actor = { at: V3; spin: number; pose?: Partial<PipPose>; held?: React.ReactNode; both?: React.ReactNode; walking?: boolean };
const ActorAt: React.FC<{ t: number; a: Actor }> = ({ t, a }) => {
  const p: PipPose = {
    ...defaultPose,
    squash: 1 + 0.012 * Math.sin(t * 3.1),
    pedal: a.walking ? 1 : 0,
    phase: t * 40,
    ...a.pose,
    spin: a.spin,
    blink: Math.max(a.pose?.blink ?? 0, blinkAt(t)),
  };
  const bob = a.walking ? Math.abs(Math.sin(t * 40 * 0.55)) * 0.018 : 0;
  return (
    <group position={a.at}>
      <Pip pose={p} position={[0, BODY_Y * p.squash * (1 - 0.2 * (p.tuck ?? 0)) + bob, 0]} scale={S} held={a.held} heldBoth={a.both} />
    </group>
  );
};

/* ---------------- places ---------------- */
const X_TL = 14;
const X_BREAD = 28;
const X_POWER = 40;
const X_PHONE = 56;
const X_NIGHT = 66;
const BENCH: V3 = [X_NIGHT, 0, -0.55];
const INSERT1: V3 = [X_PHONE, 1.0, 1.7];
const INSERT2: V3 = [X_NIGHT, 0.95, 1.5];
const PHONE_H = 0.5;

const HeldPhone: React.FC<{ glow: number; screen: Screen | null }> = ({ glow, screen }) => (
  <group position={[0, 0.12, 0.02]} rotation={[-0.35, Math.PI, 0]} scale={0.26}>
    <Phone screen={screen} glow={glow} />
  </group>
);

/* ---------------- what Pip does ---------------- */
const actor = (t: number): Actor | null => {
  const sec = sectionAt(t).id;
  switch (sec) {
    case "hook": {
      const yawn = bump(t, 0, 1.05, 0.05, 0.3);
      const look = smooth(win(t, 1.1, 1.6)) - 2 * smooth(win(t, 1.9, 2.5));
      return { at: [0, 0, 0], spin: 0.5 * look, pose: { armsUp: yawn, mouth: lerp(0.35, 1, yawn), blink: yawn > 0.5 ? 1 : 0, squash: 1 + 0.05 * yawn, lookX: 0.6 * look, lookY: 0.1 } };
    }
    case "count":
      return null;
    case "lights": {
      if (t < 12.5) {
        const look = t > 10.75 && t < 11.75 ? Math.sin((t - 10.75) * Math.PI * 2) : 0;
        const k = smooth(win(t, CROSS_AT, 12.5));
        const z = lerp(-1.75, -4.2, k);
        return { at: [X_TL - 0.1, z < -2.2 ? -0.12 : 0, z], spin: Math.PI + 0.8 * look, walking: t > CROSS_AT, pose: { liftR: t < GREEN_AT ? 0.5 * Math.max(0, Math.sin(t * 9)) : 0, mouth: 0.3 } };
      }
      const grab = smooth(win(t, 12.7, 13.0));
      const bread = <group position={[0, 0.12, 0.05]} rotation={[0, 0, -1.25]}><Baguette s={1.25} /></group>;
      return { at: [X_BREAD - 0.15, 0, 0.15], spin: 0.25, held: grab > 0.5 ? bread : undefined, pose: { mouth: 0.9, lookX: -0.2, lookY: 0.2, armsUp: 0.55 * grab, squash: 1 + 0.04 * bump(t, 12.7, 13.3, 0.1, 0.3) } };
    }
    case "power": {
      const turn = smooth(win(t, 20.5, 21.0));
      const lit = powerAt(t, X_POWER);
      return { at: [X_POWER + 0.9, 0, 0.9], spin: lerp(2.4, 0.3, turn), pose: { mouth: turn > 0.5 ? 0.45 : 0.2, lookY: 0.15, lookX: turn > 0.5 ? -0.3 : 0.2, spread: 0.25 * (1 - lit) * turn, squash: 1 - 0.03 * turn } };
    }
    case "phone":
      return { at: [X_PHONE, 0, 0], spin: 0, both: <HeldPhone glow={1} screen={screenAt(t)} />, pose: { mouth: 0.25, lookY: -0.45, clasp: 0.9 } };
    case "night": {
      const up = smooth(win(t, SKY_AT, SKY_AT + 1.2));
      return { at: [X_NIGHT, 0, 0.6], spin: 0.25 * Math.sin(t * 0.9) * (1 - up), pose: { lookY: lerp(0, 1, up), lookX: 0.4 * Math.sin(t * 0.9) * (1 - up), mouth: lerp(0.15, 0.9, smooth(win(t, WOW_AT + 0.05, WOW_AT + 0.3))), spread: 0.35 * up, tilt: 0.05 * Math.sin(t * 0.7) } };
    }
    case "shout": {
      if (t < BENCH_AT) {
        const sh = bump(t, SHOUT_AT, 40.3, 0.12, 0.3);
        return { at: [X_NIGHT, 0, 0.6], spin: 0, pose: { mouth: lerp(0.2, 1, sh), cover: 0.4 * sh, squash: 1 + 0.06 * sh, lookY: 0.25, lookX: 0.2 * Math.sin(t * 2) } };
      }
      const sleep = smooth(win(t, 42.2, 42.8));
      return { at: [BENCH[0], 0.15, BENCH[2] + 0.12], spin: 0, pose: { tuck: 1, blink: sleep, tilt: 0.22 * sleep, squash: 1 - 0.03 * sleep + 0.015 * Math.sin(t * 2.2) * sleep, mouth: 0.15 + 0.1 * sleep, lookY: -0.3 } };
    }
    case "twist": {
      if (t < 45.7) {
        const jolt = smooth(win(t, PHONES_AT + 0.08, PHONES_AT + 0.25));
        const sleep = 1 - smooth(win(t, PHONES_AT + 0.05, PHONES_AT + 0.15));
        return { at: [BENCH[0], 0.15 + 0.08 * bump(t, PHONES_AT + 0.08, PHONES_AT + 0.5, 0.08, 0.3), BENCH[2] + 0.12], spin: 0, pose: { tuck: 1, blink: sleep, tilt: 0.22 * sleep, spread: jolt, mouth: lerp(0.2, 1, jolt), lookY: -0.45 * jolt, lookX: 0.5 * Math.sin((t - PHONES_AT) * 3) * jolt } };
      }
      return { at: [BENCH[0], 0.15, BENCH[2] + 0.12], spin: 0, pose: { tuck: 1, mouth: 0.8, lookY: -0.45, clasp: 0.9 }, both: <HeldPhone glow={1} screen={{ k: "alert" }} /> };
    }
    default:
      return { at: [BENCH[0], 0.15, BENCH[2] + 0.12], spin: 0, pose: { tuck: 1, mouth: 0.6, lookY: -0.45, clasp: 0.9 }, both: <HeldPhone glow={1} screen={{ k: "chat", typed: 0, sent: true, dots: 1 + (Math.floor(t * 4) % 3) }} /> };
  }
};

/* ---------------- phone screens ---------------- */
export const screenAt = (t: number): Screen => {
  if (t < FAIL_AT) return { k: "calling", bars: t < 24.6 ? 2 : 1, failed: false };
  if (t < 26.3) return { k: "calling", bars: 1, failed: true };
  if (t < NOSIG_AT) return { k: "lock", bars: 1, time: "21:49" };
  if (t < 30) return { k: "lock", bars: 0, time: "21:49" };
  if (t < TYPE_AT) return { k: "alert" };
  if (t < SENT_AT) return { k: "chat", typed: Math.min(4, Math.floor((t - TYPE_AT) / 0.2) + 1), sent: false, dots: 0 };
  if (t < DOTS_AT) return { k: "chat", typed: 0, sent: true, dots: 0 };
  return { k: "chat", typed: 0, sent: true, dots: 1 + (Math.floor((t - DOTS_AT) * 4) % 3) };
};

/* ---------------- camera ---------------- */
const WIDE_NIGHT = (k: number) => lerpCam(cam([59.5, 7.0, 9.5], [67.5, 0, -3.5]), cam([59.0, 8.0, 10.5], [67.5, 0, -3.5]), k);
export const camAt = (t: number): Cam => {
  const sec = sectionAt(t).id;
  switch (sec) {
    case "hook": {
      if (t < 1.05) return lerpCam(cam([0, 2.0, 4.3], [0, 0.88, 0]), cam([0, 1.95, 4.1], [0, 0.88, 0]), smooth(win(t, 0, 1.05)));
      return lerpCam(cam([0, 1.95, 4.1], [0, 0.88, 0]), cam([0.3, 2.9, 6.4], [0.5, 0.45, -1.0]), smooth(win(t, 1.05, 2.6)));
    }
    case "count":
      return lerpCam(cam([0, 0.1, 8.0], [0, 0.15, 0]), cam([0, 0.1, 7.2], [0, 0.15, 0]), smooth(win(t, 3, 9)));
    case "lights":
      if (t < 12.5) return lerpCam(cam([13.95, 2.0, 4.4], [14.2, 1.15, -3]), cam([13.95, 1.95, 4.0], [14.2, 1.15, -3]), smooth(win(t, 9, 12.5)));
      return lerpCam(cam([X_BREAD - 0.05, 1.6, 4.9], [X_BREAD + 0.05, 1.0, -0.4]), cam([X_BREAD - 0.1, 1.55, 4.5], [X_BREAD, 1.0, -0.4]), smooth(win(t, 12.5, 16)));
    case "power":
      return lerpCam(cam([X_POWER - 3.2, 1.8, 5.9], [X_POWER + 7.6, 1.5, -6.2]), cam([X_POWER - 2.9, 1.75, 5.5], [X_POWER + 7.6, 1.45, -6.2]), smooth(win(t, 16, 23)));
    case "phone": {
      if (t < 24) return cam([X_PHONE, 1.15, 2.9], [X_PHONE, 0.8, 0]);
      const c = INSERT1[1] - 0.09;
      return lerpCam(cam([X_PHONE, c, INSERT1[2] + 1.15], [X_PHONE, c, INSERT1[2]]), cam([X_PHONE, c, INSERT1[2] + 1.02], [X_PHONE, c, INSERT1[2]]), smooth(win(t, 24, 30)));
    }
    case "night": {
      if (t < SKY_AT) return lerpCam(cam([X_NIGHT, 1.7, 5.6], [X_NIGHT, 1.0, 0]), cam([X_NIGHT, 1.6, 5.0], [X_NIGHT, 1.0, 0]), smooth(win(t, 30, SKY_AT)));
      if (t < WOW_AT) return lerpCam(cam([X_NIGHT, 1.2, 4.2], [X_NIGHT, 1.0, 0]), cam([X_NIGHT, 0.6, 3.6], [X_NIGHT, 7.5, -3.0]), smooth(win(t, SKY_AT, WOW_AT - 0.2)));
      return lerpCam(cam([X_NIGHT, 0.85, 3.5], [X_NIGHT, 1.05, 0.6]), cam([X_NIGHT, 0.85, 3.25], [X_NIGHT, 1.05, 0.6]), smooth(win(t, WOW_AT, 38)));
    }
    case "shout":
      if (t < BENCH_AT) return lerpCam(cam([X_NIGHT, 1.3, 4.0], [X_NIGHT, 1.0, 0.6]), cam([X_NIGHT, 1.25, 3.5], [X_NIGHT, 1.0, 0.6]), smooth(win(t, 38, BENCH_AT)));
      return lerpCam(cam([X_NIGHT + 0.2, 1.15, 3.3], [X_NIGHT, 0.65, -0.5]), cam([X_NIGHT + 0.15, 1.1, 2.9], [X_NIGHT, 0.65, -0.5]), smooth(win(t, BENCH_AT, 44)));
    case "twist": {
      if (t < 45.7) return lerpCam(cam([X_NIGHT + 0.15, 1.1, 2.9], [X_NIGHT, 0.65, -0.5]), cam([X_NIGHT + 0.6, 1.7, 4.4], [X_NIGHT, 0.5, -0.5]), smooth(win(t, PHONES_AT + 0.3, 45.7)));
      if (t < INSERT_AT) return WIDE_NIGHT(smooth(win(t, 45.7, INSERT_AT)));
      const c = INSERT2[1] - 0.09;
      return lerpCam(cam([X_NIGHT, c, INSERT2[2] + 1.15], [X_NIGHT, c, INSERT2[2]]), cam([X_NIGHT, c, INSERT2[2] + 1.04], [X_NIGHT, c, INSERT2[2]]), smooth(win(t, INSERT_AT, 52)));
    }
    case "reply": {
      const c = INSERT2[1] - 0.09;
      return lerpCam(cam([X_NIGHT, c, INSERT2[2] + 1.04], [X_NIGHT, c, INSERT2[2]]), cam([X_NIGHT, c, INSERT2[2] + 0.96], [X_NIGHT, c, INSERT2[2]]), smooth(win(t, 52, 56)));
    }
    default:
      return lerpCam(WIDE_NIGHT(1), cam([58.5, 9.5, 12.5], [67.5, 0, -3.5]), smooth(win(t, 56, 60)));
  }
};

/* ---------------- sets ---------------- */
const gloveMat = new THREE.MeshStandardMaterial({ color: "#f6f2ea", roughness: 0.6 });
const PhoneInsert: React.FC<{ t: number; at: V3 }> = ({ t, at }) => {
  const w = PHONE_H * 0.49;
  return (
    <group position={at} rotation={[-0.05, 0.03 * Math.sin(t * 1.1), 0.02 * Math.sin(t * 0.8)]}>
      <group scale={PHONE_H}>
        <Phone screen={screenAt(t)} glow={1} />
      </group>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * (w / 2 + 0.01), -0.17, 0.0]}>
          <mesh material={gloveMat} scale={[0.042, 0.052, 0.04]}>
            <sphereGeometry args={[1, 24, 16]} />
          </mesh>
          <mesh material={gloveMat} position={[-sd * 0.028, 0.04, 0.024]} scale={[0.016, 0.024, 0.016]}>
            <sphereGeometry args={[1, 16, 12]} />
          </mesh>
        </group>
      ))}
      <pointLight position={[0, -0.05, 0.6]} intensity={0.35} distance={1.2} color="#b9d2ff" />
    </group>
  );
};

const StreetSet: React.FC<{ t: number; c: Cam }> = ({ t, c }) => {
  const sec = sectionAt(t).id;
  const sky: SkyMode = sec === "hook" || sec === "lights" ? "day" : sec === "power" ? "dusk" : "night";
  const glow = sec === "power";
  const lights = sky === "day" ? () => 1 : sky === "dusk" ? (x: number) => powerAt(t, x) : () => 0;
  const phones = t >= PHONES_AT ? smooth(win(t, PHONES_AT, PHONES_AT + 0.06)) : 0;
  const inInsert = (sec === "phone" && t >= 24) || (sec === "twist" && t >= INSERT_AT) || sec === "reply";
  const a = inInsert ? null : actor(t);
  const lampsHere = sec === "power" ? powerAt(t, c.look[0]) : 0;
  const skyUp = sec === "night" ? smooth(win(t, SKY_AT, SKY_AT + 1.8)) : 1;
  return (
    <>
      <CameraRig c={c} />
      {sky === "day" && (
        <>
          <Exposure value={0.56} />
          <Sun target={[c.look[0], 0, -1]} dir={[10, 12, 9]} size={9} dist={30} color="#ffeed6" intensity={3.2} />
          <hemisphereLight args={["#cfe8ff", "#7c7a6a", 0.4]} />
          <directionalLight position={[c.look[0] - 6, 4, -8]} intensity={1.5} color="#cfefff" />
          <directionalLight position={[c.look[0] + 7, 3, -6]} intensity={0.9} color="#ffe2c4" />
        </>
      )}
      {sky === "dusk" && (
        <>
          <Exposure value={0.72} />
          <hemisphereLight args={["#8a7aa8", "#2a2230", 0.35 + 0.35 * lampsHere]} />
          <directionalLight position={[c.look[0] - 10, 2, -14]} intensity={0.9} color="#ff9a6a" />
          <directionalLight position={[c.look[0] - 4, 5, 6]} intensity={0.5 + 1.1 * lampsHere} color="#ffcf8a" />
          <directionalLight position={[c.pos[0] - 2, 3, c.pos[2] + 4]} intensity={0.9 + 0.8 * lampsHere} color="#c9b8ff" />
        </>
      )}
      {sky === "night" && (
        <>
          <Exposure value={1.2} />
          <hemisphereLight args={["#5a74c0", "#161a2a", 1.0]} />
          <directionalLight position={[c.pos[0] - 3, 6, c.pos[2] + 5]} intensity={2.0} color="#a9c0ff" />
          <directionalLight position={[c.look[0] + 4, 3, c.look[2] - 6]} intensity={1.2} color="#7f9cff" />
          {sec === "phone" && t < 24 && <pointLight position={[X_PHONE, 0.95, 0.7]} intensity={0.9} distance={2} color="#b9d2ff" />}
          {phones > 0 && <pointLight position={[BENCH[0], 0.3, BENCH[2] + 1.2]} intensity={(sec === "twist" && t < 45.7 ? 3 : 1.2) * phones} distance={4} color="#a9c8ff" />}
        </>
      )}
      <Street sky={sky} lights={lights} glow={glow} skyOpacity={0.22 + 0.78 * skyUp} phones={phones} />
      {sky === "night" && <Stars count={1500} radius={1400} opacity={0.5 * skyUp} seed={11} />}
      <TrafficLight position={[X_TL + 0.65, 0, -1.98]} green={sec === "lights" ? t >= GREEN_AT : Math.floor(t / 4) % 2 === 0} on={sky === "night" || (sky === "dusk" && powerAt(t, X_TL) < 0.5) ? 0 : 1} />
      <BreadStall position={[X_BREAD + 1.05, 0, -0.75]} />
      <Bench position={BENCH} />
      <DroppedStuff glow={phones} />
      {a && <ActorAt t={t} a={a} />}
      {sec === "phone" && t >= 24 && <PhoneInsert t={t} at={INSERT1} />}
      {((sec === "twist" && t >= INSERT_AT) || sec === "reply") && <PhoneInsert t={t} at={INSERT2} />}
    </>
  );
};

const CountSet: React.FC<{ t: number; c: Cam }> = ({ t, c }) => (
  <>
    <Exposure value={1.0} />
    <color attach="background" args={["#020308"]} />
    <CameraRig c={c} />
    <Stars count={3000} radius={1500} />
    <ambientLight intensity={0.08} />
    <directionalLight position={[5, 3, 4]} intensity={2.8} color="#fff4e6" />
    <Earth position={[0, 0.1, 0]} radius={1} rotation={0.6 + t * 0.08} />
  </>
);

export const AloneScene: React.FC<{ t: number }> = ({ t }) => {
  const c = camAt(t);
  if (sectionAt(t).id === "count") return <CountSet t={t} c={c} />;
  return <StreetSet t={t} c={c} />;
};

/* ---------------- speech-bubble anchor ---------------- */
export const headOf = (t: number): V3 | null => {
  const a = actor(t);
  if (!a) return null;
  if (sectionAt(t).id === "phone" && t >= 24) return null;
  const seated = (a.pose?.tuck ?? 0) > 0.5;
  return [a.at[0], a.at[1] + (seated ? H - 0.12 : H + 0.05), a.at[2]];
};
export const project = (p: V3, c: Cam, w: number, h: number) => {
  const pc = new THREE.PerspectiveCamera(c.fov, w / h, 0.05, 2000);
  pc.position.set(...c.pos);
  pc.lookAt(...c.look);
  pc.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(pc);
  return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
};
