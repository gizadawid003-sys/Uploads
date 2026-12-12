import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Pip, PipPose, defaultPose } from "../hop/Pip";
import { DustPuff } from "../hop/props";
import { Bars, Bollard, Drone, HeldPhone, MicPole, MugshotWall, Placard, Poster, Street, Van } from "./objects";
import { OW_AT, STUB_AT, bump, lerp, sectionAt, smooth, storyT, win } from "./timeline";

type V3 = [number, number, number];
type Cam = { pos: V3; look: V3; fov: number };

const FOV = 35;
const TANH = Math.tan(((FOV / 2) * Math.PI) / 180);
const ASPECT = 1080 / 1920;

/* ---------- Pip ---------- */
const H = 1.2; // Pip is 1.2 m tall in this world
const S = H / 1.44;
const BODY_Y = 0.98 * S;

/* ---------- locations along the street ---------- */
const X_HOOK = 0;
const X_LAW = 14;
const X_WORDS = 28;
const X_DRONE = 42;
const X_STUB = 56; // where Pip stands when his toe hits
const POLE_LAW: V3 = [X_LAW + 0.75, 0, -1.3];
const POLE_WORDS: V3 = [X_WORDS - 1.7, 0, -1.4];
const POLE_STUB: V3 = [X_STUB - 1.6, 0, -1.4];
const LIME_Z = -1.0;
const WALK_SPIN = 1.1; // walking right, turned three-quarters to camera
// the leading (+x) shoe ends up here relative to Pip when he walks right
const BOLLARD: V3 = [X_STUB + 0.42, 0, -0.07];
const VAN_STOP = X_STUB + 1.6;
const VAN_Z = -4.6;
const VAN_DOOR: V3 = [VAN_STOP + 0.35, 0, VAN_Z + 1.0];

/* ---------- framing ---------- */
const frameCam = (o: { S: number; W?: number; xc: number; z?: number; yaw?: number; zoom?: number; lift?: number; lookUp?: number }): Cam => {
  const { S: s, W = 0, xc, z = 0, yaw = 0, zoom = 1, lift = 0, lookUp = 0 } = o;
  const d = Math.max(s / (1.04 * TANH), W / (1.7 * TANH * ASPECT)) * zoom;
  const yc = 0.44 * d * TANH;
  return { pos: [xc + Math.sin(yaw) * d, yc + lift * s, Math.cos(yaw) * d + z], look: [xc, yc + lookUp * s, z], fov: FOV };
};
const lerpCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)) as V3,
  look: a.look.map((v, i) => lerp(v, b.look[i], k)) as V3,
  fov: lerp(a.fov, b.fov, k),
});

/* ---------- where Pip is ---------- */
const LIFT_A = 44.0;
const LIFT_B = 46.6;
type Place = { x: number; y: number; z: number; spin: number };
export const pipPlace = (t: number): Place => {
  const sec = sectionAt(t).id;
  const st = storyT(t);
  if (sec === "hook") return { x: X_HOOK, y: 0, z: 0, spin: 0 };
  if (sec === "law") return { x: X_LAW, y: 0, z: 0, spin: 0 };
  if (sec === "words" || sec === "signs") return { x: X_WORDS, y: 0, z: 0, spin: 0 };
  if (sec === "drones") {
    const k = win(t, 25.3, 30.6);
    return { x: lerp(X_DRONE - 1.1, X_DRONE + 0.9, k), y: 0, z: 0, spin: lerp(0.9, 0.5, smooth(win(t, 30, 30.6))) };
  }
  if (sec === "incident") {
    const walk = win(st, 31, storyT(STUB_AT));
    const x = lerp(X_STUB - 3, X_STUB, walk);
    const recoil = t > STUB_AT ? -0.05 * smooth((t - STUB_AT) / 0.25) : 0;
    const turn = smooth((t - 37.6) / 0.4);
    return { x: x + recoil, y: 0, z: 0, spin: lerp(WALK_SPIN, 0.2, turn) };
  }
  if (sec === "arrest") {
    const k = win(t, LIFT_A, LIFT_B);
    const e = smooth(k);
    const into = smooth(win(t, LIFT_B, LIFT_B + 0.45));
    const ride = t > 47.8 ? vanX(t) - VAN_STOP : 0; // inside the van as it drives off
    return {
      x: lerp(X_STUB, VAN_DOOR[0], e) + ride,
      y: Math.sin(Math.PI * k) * 1.1 + smooth(win(t, 43.0, 43.8)) * 0.25 * (1 - e) + e * 0.45,
      z: lerp(0, VAN_DOOR[2] + 0.3, e) - into * 1.0,
      spin: lerp(0.2, 0.6, e),
    };
  }
  if (sec === "mugshot") return { x: 0, y: 0, z: 0, spin: lerp(0, Math.PI / 2, smooth((t - 53.3) / 0.35)) };
  return { x: 0, y: 0, z: 0, spin: 0 };
};

/* ---------- other characters ---------- */
const limePlace = (t: number) => {
  const k = win(t, 11.0, 12.6);
  return { x: lerp(X_WORDS + 3.6, X_WORDS + 0.95, k), walking: k > 0 && k < 1 };
};
const droneOne = (t: number): V3 => {
  const sec = sectionAt(t).id;
  if (sec === "drones") return [X_DRONE + 0.4 + Math.sin(t * 0.6) * 0.5, 2.55 + Math.sin(t * 1.7) * 0.06, -0.7];
  // swoops in over Pip, then rides above him to the van
  const arrive = smooth(win(t, 38.9, 40.6));
  const base: V3 = [lerp(X_STUB - 6, X_STUB - 0.1, arrive), lerp(7, 2.45, arrive), lerp(-3, -0.2, arrive)];
  const p = pipPlace(t);
  const ride = smooth(win(t, LIFT_A - 0.3, LIFT_A + 0.2));
  const away = smooth(win(t, 47.6, 49.8));
  const ridePos: V3 = [p.x - 0.1, p.y + 2.45, p.z - 0.2];
  const pos = base.map((v, i) => lerp(v, ridePos[i], ride)) as V3;
  return [pos[0] + away * 8, pos[1] + away * 4 + Math.sin(t * 1.9) * 0.05, pos[2] - away * 3];
};
const droneTwo = (t: number): V3 => {
  const arrive = smooth(win(t, 39.3, 41.0));
  const away = smooth(win(t, 47.2, 49.6));
  return [lerp(X_STUB + 7, X_STUB + 1.0, arrive) + away * 9, lerp(6, 2.0, arrive) + Math.sin(t * 2.1 + 1) * 0.05 + away * 5, lerp(-2, 0.6, arrive) - away * 2];
};
const vanX = (t: number) => {
  if (t < 47.8) return lerp(VAN_STOP + 22, VAN_STOP, 1 - Math.pow(1 - win(t, 40.4, 42.4), 3));
  return VAN_STOP + Math.pow(win(t, 47.8, 50), 2) * 30;
};

/* ---------- the camera, as a pure function of time ---------- */
export const camAt = (t: number): Cam => {
  const sec = sectionAt(t);
  const l = t - sec.from;
  const p = pipPlace(t);
  switch (sec.id) {
    case "hook": {
      const k = smooth(l / 4);
      return frameCam({ S: 2.15, xc: X_HOOK - 0.55, yaw: lerp(-0.22, -0.08, k), zoom: lerp(1.0, 0.92, k), lookUp: 0.1 });
    }
    case "law": {
      const pip = frameCam({ S: 1.55, xc: X_LAW + 0.25, yaw: lerp(0.32, 0.16, smooth(l / 7)), lookUp: 0.05 });
      const mic: Cam = { pos: [X_LAW + 0.1, 2.5, 1.9], look: [POLE_LAW[0], 3.62, POLE_LAW[2] + 0.42], fov: FOV };
      const up = smooth((t - 4.5) / 1.3) * (1 - smooth((t - 7.2) / 0.9));
      return lerpCam(pip, mic, up);
    }
    case "words":
    case "signs": {
      const two = frameCam({ S: 1.6, xc: X_WORDS + 0.45, z: -0.4, yaw: lerp(0.38, 0.28, smooth(l / 7)), lookUp: 0.04 });
      if (sec.id === "words") {
        // push in on Pip slamming his mouth shut
        const push = frameCam({ S: 1.15, xc: X_WORDS + 0.05, yaw: 0.22, lookUp: 0.12 });
        return lerpCam(two, push, smooth((t - 14.1) / 0.5) * (1 - smooth((t - 16.6) / 1.0)));
      }
      // pull back to show the sign-language school across the road
      const wide = frameCam({ S: 4.2, xc: X_WORDS + 0.6, z: -1.2, yaw: 0.2, lookUp: 0.18 });
      return lerpCam(two, wide, smooth((t - 21.5) / 1.6));
    }
    case "drones":
      return frameCam({ S: 2.25, xc: p.x + 0.25, yaw: lerp(-0.25, 0.1, smooth(l / 6)), lift: -0.32, lookUp: 0.14 });
    case "incident": {
      const track = frameCam({ S: 1.6, xc: p.x + 0.35, yaw: 0.42, lookUp: 0.02 });
      // slow-mo: drop to the toe
      const toe: Cam = { pos: [X_STUB + 0.05, 0.28, 1.25], look: [BOLLARD[0] - 0.02, 0.2, BOLLARD[2]], fov: FOV };
      const face = frameCam({ S: 1.45, xc: X_STUB + 0.1, yaw: 0.2, lookUp: 0.12 });
      const wide = frameCam({ S: 2.2, xc: X_STUB - 0.3, yaw: -0.1, lookUp: 0.18 });
      let c = lerpCam(track, toe, smooth((t - 34.45) / 0.45));
      c = lerpCam(c, face, smooth((t - 35.48) / 0.12));
      c = lerpCam(c, wide, smooth((t - 37.7) / 1.4));
      return c;
    }
    case "arrest": {
      const wide = frameCam({ S: 3.0, W: 3.4, xc: X_STUB + 0.8, z: -1.6, yaw: lerp(0.16, 0.3, smooth(l / 10)), lookUp: 0.08 });
      const follow = frameCam({ S: 3.0, W: 4.0, xc: lerp(X_STUB + 0.8, VAN_STOP + 2.5, smooth((t - 47.6) / 2.2)), z: -2.2, yaw: 0.3, lookUp: 0.1 });
      return lerpCam(wide, follow, smooth((t - 47.4) / 1.0));
    }
    case "mugshot":
      return frameCam({ S: 1.6, xc: 0, yaw: 0, zoom: lerp(1.04, 0.96, smooth(l / 6)), lookUp: 0.06 });
    case "cta":
    default:
      return frameCam({ S: 1.9, xc: 0, yaw: lerp(0.1, 0.02, smooth(l / 4)), zoom: lerp(1.05, 0.95, smooth(l / 4)), lookUp: 0.12 });
  }
};

/* ---------- R3F helpers ---------- */
const CameraRig: React.FC<{ cam: Cam; shake?: V3 }> = ({ cam, shake = [0, 0, 0] }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(cam.pos[0] + shake[0], cam.pos[1] + shake[1], cam.pos[2] + shake[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(cam.look[0] + shake[0], cam.look[1] + shake[1], cam.look[2]);
    camera.fov = cam.fov;
    camera.near = 0.05;
    camera.far = 2000;
    camera.updateProjectionMatrix();
  });
  return null;
};
const Exposure: React.FC<{ value: number }> = ({ value }) => {
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = value;
  });
  return null;
};
const Sun: React.FC<{ target: V3; size: number; intensity?: number }> = ({ target, size, intensity = 3.2 }) => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight("#ffeed6", intensity);
    l.castShadow = true;
    l.shadow.mapSize.set(4096, 4096);
    l.shadow.radius = 3;
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.03;
    return l;
  }, []);
  useLayoutEffect(() => {
    light.intensity = intensity;
    light.position.set(target[0] + 10, target[1] + 12, target[2] + 9);
    light.target.position.set(...target);
    light.target.updateMatrixWorld();
    const c = light.shadow.camera;
    c.left = -size;
    c.right = size;
    c.top = size;
    c.bottom = -size;
    c.near = 0.5;
    c.far = 60;
    c.updateProjectionMatrix();
  });
  return (
    <>
      <hemisphereLight args={["#cfe8ff", "#7c7a6a", 0.4]} />
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
};
const Rim: React.FC<{ intensity?: number }> = ({ intensity = 1.5 }) => (
  <>
    <directionalLight position={[-6, 4, -8]} intensity={intensity} color="#cfefff" />
    <directionalLight position={[7, 3, -6]} intensity={intensity * 0.6} color="#ffe2c4" />
  </>
);

/* ---------- Pip's acting ---------- */
const BLINKS = [1.7, 5.9, 9.0, 12.2, 17.1, 20.4, 23.9, 26.4, 29.6, 32.3, 41.2, 51.5, 54.9, 57.9];
const blinkAt = (t: number) => Math.max(0, ...BLINKS.map((b) => 1 - Math.abs(t - b) / 0.09));

type Acting = { pose: PipPose; lift: number; gag: number; cuffs: number; phone: boolean; placard: boolean };
export const actAt = (t: number): Acting => {
  const sec = sectionAt(t).id;
  const st = storyT(t);
  const breathe = Math.sin(st * 2.2);
  const p: PipPose = {
    ...defaultPose,
    squash: 1 + breathe * 0.012,
    mouth: 0.08,
    blink: blinkAt(t),
    lookX: Math.sin(st * 0.5) * 0.15,
    lookY: 0.05,
    tilt: Math.sin(st * 0.8) * 0.03,
    armsUp: 0.05 + (breathe + 1) * 0.02,
    phase: st * 30,
  };
  let lift = 0;
  let gag = 0;
  let cuffs = 0;
  let phone = false;
  let placard = false;

  if (sec === "hook") {
    // about to say hi -> catches himself -> hands over mouth
    p.wave = bump(t, 0.3, 1.5, 0.25, 0.3);
    p.wavePhase = t * 9;
    p.mouth = lerp(0.1, 0.75, bump(t, 0.7, 1.45, 0.2, 0.12));
    const catchK = smooth((t - 1.45) / 0.18);
    p.cover = catchK;
    p.lookX = lerp(p.lookX, 0.75, catchK * (1 - smooth((t - 2.6) / 0.3)));
    p.lookY = lerp(p.lookY, 0.2, catchK);
    p.squash *= 1 - 0.05 * bump(t, 1.45, 1.8, 0.08, 0.2);
    p.spin = lerp(0, -0.25, catchK * (1 - smooth((t - 2.6) / 0.4)));
    p.mouth = lerp(p.mouth, 0.05, catchK);
  }
  if (sec === "law") {
    // looks up at the microphone, then tries a whisper
    const up = bump(t, 4.6, 7.4, 0.5, 0.4);
    p.lookY = lerp(p.lookY, 0.85, up);
    p.lookX = lerp(p.lookX, 0.5, up);
    p.spin = lerp(0, 0.35, up);
    const psst = bump(t, 9.3, 10.3, 0.12, 0.2);
    p.mouth = lerp(p.mouth, 0.3, psst);
    p.tilt = lerp(p.tilt, -0.12, psst);
    p.lookX = lerp(p.lookX, -0.7, psst);
    p.armsUp = lerp(p.armsUp, 0.45, psst);
  }
  if (sec === "words") {
    const see = smooth((t - 12.4) / 0.3);
    p.lookX = lerp(p.lookX, 0.75, see);
    p.spin = lerp(0, 0.35, see);
    // "H-"
    p.mouth = lerp(p.mouth, 0.85, smooth((t - 13.9) / 0.15) * (1 - smooth((t - 14.4) / 0.08)));
    p.wave = smooth((t - 13.6) / 0.25) * (1 - smooth((t - 14.3) / 0.12));
    p.wavePhase = t * 10;
    const slam = smooth((t - 14.35) / 0.12);
    p.cover = slam * (1 - smooth((t - 16.8) / 0.4));
    p.lookY = lerp(p.lookY, 0.6, slam * (1 - smooth((t - 16.8) / 0.4)));
    p.lookX = lerp(p.lookX, -0.4, slam * bump(t, 14.6, 16.6)); // glances at the microphone
    p.squash *= 1 - 0.06 * bump(t, 14.35, 14.7, 0.06, 0.2);
    p.mouth = lerp(p.mouth, 0.02, slam);
  }
  if (sec === "signs") {
    // talking with his hands
    const k = smooth((t - 18.2) / 0.4);
    const a = Math.sin(t * 7.3);
    const b = Math.sin(t * 5.1 + 1.3);
    p.lookX = 0.75;
    p.spin = 0.35;
    p.armsUp = lerp(p.armsUp, 0.45 + 0.25 * a, k);
    p.flail = 0.7 * k;
    p.phase = t * 40;
    p.spread = Math.max(0, b) * 0.4 * k;
    p.wave = Math.max(0, -b) * 0.8 * k;
    p.wavePhase = t * 12;
    p.mouth = 0.04;
  }
  if (sec === "drones") {
    // tiptoeing under the drone, hands up, not breathing
    p.pedal = 0.55;
    p.phase = t * 13;
    p.armsUp = 0.55;
    p.squash = 0.95;
    p.lookY = 0.8;
    p.lookX = Math.sin(t * 0.9) * 0.3;
    p.mouth = 0.0;
    lift = Math.abs(Math.sin(t * 13 * 0.55)) * 0.025;
    if (t > 30) {
      const relief = smooth((t - 30.1) / 0.4);
      p.pedal = lerp(0.55, 0, relief);
      p.armsUp = lerp(0.55, 0.05, relief);
      p.lookY = lerp(0.8, 0, relief);
      p.squash = lerp(0.95, 1, relief);
    }
  }
  if (sec === "incident") {
    phone = t < OW_AT;
    const walking = t < STUB_AT;
    if (walking) {
      p.pedal = 1;
      p.phase = st * 23;
      p.lookY = -0.75;
      p.lookX = -0.35;
      p.mouth = 0.15;
      p.flail = 0.15;
      lift = Math.abs(Math.sin(st * 23 * 0.55)) * 0.018;
    }
    // the stub: freeze, eyes go wide, foot comes up
    if (t >= STUB_AT) {
      const k = smooth((t - STUB_AT) / 0.25);
      p.liftR = k;
      p.lookY = lerp(-0.75, 0.1, k);
      p.lookX = 0;
      p.squash = lerp(1, 0.9, k);
      p.mouth = lerp(0.15, 0.3, k);
      p.spread = 0.3 * k;
    }
    if (t >= OW_AT) {
      const k = smooth((t - OW_AT) / 0.08);
      p.mouth = lerp(p.mouth, 1, k);
      p.blink = Math.max(p.blink, 0.92 * k);
      p.pitch = -0.16 * k;
      p.spread = lerp(p.spread ?? 0, 0.9, k);
      p.squash = lerp(p.squash, 1.08, k);
      // hopping on one foot
      p.liftR = 1;
      const hk = (t - OW_AT) % 0.42;
      lift = 4 * (hk / 0.42) * (1 - hk / 0.42) * 0.09 * (1 - smooth((t - 37.4) / 0.3));
      p.flail = 0.8 * (1 - smooth((t - 37.4) / 0.3));
      p.phase = t * 45;
    }
    if (t >= 37.6) {
      // realises: both hands over the mouth, eyes wide, looks up at the microphone
      const k = smooth((t - 37.6) / 0.15);
      p.cover = k;
      p.mouth = lerp(p.mouth, 0.05, k);
      p.blink = lerp(p.blink, 0, k);
      p.pitch = lerp(p.pitch ?? 0, 0, k);
      p.spread = lerp(p.spread ?? 0, 0, k);
      p.liftR = lerp(1, 0, smooth((t - 37.6) / 0.3));
      p.lookY = lerp(p.lookY, 0.7, k);
      p.lookX = lerp(p.lookX, -0.6, k);
      p.squash = lerp(p.squash, 0.94, k);
      // drones arrive: looks at them
      const d = smooth((t - 39.2) / 0.4);
      p.lookX = lerp(p.lookX, 0.2, d);
      p.lookY = lerp(p.lookY, 0.9, d);
    }
  }
  if (sec === "arrest") {
    p.cover = 1 - smooth((t - 42.9) / 0.2);
    p.lookY = 0.9 * (1 - smooth((t - 43.2) / 0.4));
    p.lookX = 0.2;
    gag = smooth((t - 43.0) / 0.1);
    cuffs = smooth((t - 43.2) / 0.15);
    p.clasp = cuffs;
    p.mouth = 0;
    if (t > LIFT_A - 0.2) {
      const f = smooth((t - LIFT_A + 0.2) / 0.3);
      p.flail = 0.0;
      p.pedal = 0.9 * f;
      p.phase = t * 40;
      p.tuck = 0.2 * f;
      p.lookY = lerp(p.lookY, -0.5, f);
      p.lookX = Math.sin(t * 3) * 0.6 * f;
      p.blink = Math.max(p.blink, 0);
    }
  }
  if (sec === "mugshot") {
    gag = 1;
    cuffs = 1;
    p.clasp = 1;
    placard = true;
    p.mouth = 0;
    p.blink = Math.max(blinkAt(t), 0.32);
    p.lookY = -0.05;
    p.lookX = 0;
    p.squash = 0.98 + breathe * 0.006;
  }
  if (sec === "cta") {
    gag = 1;
    p.mouth = 0;
    p.blink = Math.max(blinkAt(t), 0.4);
    p.lookY = lerp(-0.4, 0.1, smooth((t - 57) / 0.6));
    p.lookX = 0;
    p.squash = 0.96;
    p.armsUp = 0;
  }
  return { pose: p, lift, gag, cuffs, phone, placard };
};

const BODY_COLORS = { lime: "#7bc043", lemon: "#ffd23f", plum: "#8e4fbf" };

const PipActor: React.FC<{ t: number }> = ({ t }) => {
  const a = actAt(t);
  const pl = pipPlace(t);
  const pose = { ...a.pose, spin: (a.pose.spin ?? 0) + pl.spin };
  return (
    <Pip
      pose={pose}
      position={[pl.x, BODY_Y * pose.squash * (1 - 0.2 * (pose.tuck ?? 0)) + pl.y + a.lift * H, pl.z]}
      scale={S}
      gag={a.gag}
      cuffs={a.cuffs}
      held={a.phone ? <HeldPhone /> : undefined}
      heldBoth={a.placard ? <Placard /> : undefined}
    />
  );
};

const Citizen: React.FC<{ t: number; color: keyof typeof BODY_COLORS; x: number; z: number; spin: number; walking?: boolean; pose?: Partial<PipPose>; gag?: number; scale?: number }> = ({
  t,
  color,
  x,
  z,
  spin,
  walking = false,
  pose,
  gag = 0,
  scale = 1,
}) => {
  const p: PipPose = {
    ...defaultPose,
    squash: 1 + Math.sin(t * 2.1 + 2) * 0.012,
    mouth: 0.06,
    blink: Math.max(0, 1 - Math.abs(((t + 1.3) % 3.7) - 1.8) / 0.09),
    spin,
    pedal: walking ? 1 : 0,
    phase: t * 23,
    ...pose,
  };
  const s = S * scale;
  return (
    <Pip
      pose={p}
      position={[x, 0.98 * s * p.squash + (walking ? Math.abs(Math.sin(t * 23 * 0.55)) * 0.018 : 0), z]}
      scale={s}
      fx={{ xray: 0, stress: 0, crack: 0, bodyColor: BODY_COLORS[color] }}
      gag={gag}
    />
  );
};

/* ---------- the scene ---------- */
export const SilenceScene: React.FC<{ t: number }> = ({ t }) => {
  const sec = sectionAt(t).id;
  const cam = camAt(t);

  if (sec === "mugshot") {
    const flash = Math.max(0, 1 - Math.abs(t - 50.25) / 0.12, 1 - Math.abs(t - 53.55) / 0.12);
    return (
      <>
        <Exposure value={0.85} />
        <color attach="background" args={["#8f959e"]} />
        <CameraRig cam={cam} />
        <ambientLight intensity={0.5} />
        <hemisphereLight args={["#f2f5ff", "#5a5e66", 0.6]} />
        <spotLight position={[0.2, 3.2, 2.6]} angle={0.7} penumbra={0.5} intensity={40} color="#f4f6ff" castShadow />
        <pointLight position={[0, 1.3, 2.5]} intensity={flash * 60} color="#ffffff" />
        <MugshotWall />
        <PipActor t={t} />
      </>
    );
  }
  if (sec === "cta") {
    return (
      <>
        <Exposure value={0.9} />
        <color attach="background" args={["#05070c"]} />
        <CameraRig cam={cam} />
        <ambientLight intensity={0.25} />
        <spotLight position={[-1.6, 3.6, -1.6]} angle={0.45} penumbra={0.4} intensity={55} color="#9fbcff" castShadow />
        <directionalLight position={[2, 3, 4]} intensity={2.4} color="#ffd9a8" />
        <hemisphereLight args={["#c9d6ff", "#20242e", 0.5]} />
        <mesh position={[0, 1.6, -0.9]} receiveShadow>
          <planeGeometry args={[8, 4]} />
          <meshStandardMaterial color="#2b3140" roughness={0.9} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[8, 8]} />
          <meshStandardMaterial color="#1c2029" roughness={0.8} />
        </mesh>
        <Bars z={0.75} x0={-1.3} x1={1.3} h={2.6} />
        <PipActor t={t} />
      </>
    );
  }

  // the street
  const alarm = sec === "incident" ? smooth((t - 36.2) / 0.3) : sec === "arrest" ? 1 : 0;
  const siren = sec === "incident" ? smooth((t - 38.3) / 0.3) : sec === "arrest" ? 1 - smooth((t - 49) / 1) * 0.5 : 0;
  const strobe = Math.floor(t * 7) % 2;
  const stubShake = sec === "incident" ? Math.exp(-Math.max(0, t - OW_AT) * 6) * (t >= OW_AT ? 1 : 0) * 0.03 : 0;
  const shake: V3 = [Math.sin(t * 71) * stubShake, Math.cos(t * 53) * stubShake, 0];
  const target: V3 = [cam.look[0], 0, -1];
  const lime = limePlace(t);
  const d1 = droneOne(t);
  const d2 = droneTwo(t);
  const pl = pipPlace(t);
  const showDrones = sec === "drones" || (sec === "incident" && t > 38.8) || sec === "arrest";

  return (
    <>
      <Exposure value={0.66} />
      <CameraRig cam={cam} shake={shake} />
      <Street />
      <Sun target={target} size={9} />
      <Rim />
      {siren > 0.01 && (
        <>
          <pointLight position={[pl.x - 1.5, 2.2, 1.5]} intensity={siren * (strobe ? 9 : 1)} distance={9} color="#ff2a2a" />
          <pointLight position={[pl.x + 1.5, 2.2, 1.5]} intensity={siren * (strobe ? 1 : 9)} distance={9} color="#2a6bff" />
        </>
      )}

      {/* street furniture */}
      <Poster position={[X_HOOK - 1.05, 0, -1.25]} rotation={0.12} />
      <MicPole position={POLE_LAW} t={t} />
      <MicPole position={POLE_WORDS} t={t} />
      <MicPole position={[X_DRONE - 4, 0, -1.4]} t={t} />
      <MicPole position={POLE_STUB} t={t} alarm={alarm} />
      <MicPole position={[X_HOOK + 5, 0, -1.4]} t={t} />
      <Bollard position={BOLLARD} wobble={sec === "incident" ? Math.sin((t - STUB_AT) * 40) * 0.04 * Math.exp(-Math.max(0, t - STUB_AT) * 5) * (t > STUB_AT ? 1 : 0) : 0} />
      <Bollard position={[BOLLARD[0] + 1.4, 0, BOLLARD[2]]} />

      {/* citizens */}
      {sec === "hook" && <Citizen t={t} color="lemon" x={lerp(X_HOOK - 4, X_HOOK + 4, win(t, 0, 4))} z={-10.6} spin={Math.PI / 2} walking gag={1} />}
      {(sec === "words" || sec === "signs") && (
        <Citizen
          t={t}
          color="lime"
          x={lime.x}
          z={LIME_Z}
          spin={lime.walking ? -Math.PI / 2 : -0.4}
          walking={lime.walking}
          pose={
            sec === "words"
              ? { wave: bump(t, 12.8, 14.2, 0.2, 0.2), wavePhase: t * 10, lookX: -0.6, lookY: smooth((t - 14.4) / 0.3) * 0.3 }
              : {
                  lookX: -0.6,
                  armsUp: 0.45 + 0.25 * Math.sin(t * 6.1 + 2),
                  flail: 0.7,
                  phase: t * 38,
                  spread: Math.max(0, Math.sin(t * 4.3)) * 0.4,
                  wave: Math.max(0, -Math.sin(t * 4.3)) * 0.8,
                  wavePhase: t * 11,
                }
          }
        />
      )}
      {sec === "drones" && <Citizen t={t} color="plum" x={lerp(X_DRONE + 6, X_DRONE - 6, win(t, 25, 31))} z={-10.5} spin={-Math.PI / 2} walking gag={1} />}

      {/* the law's hardware */}
      {showDrones && <Drone position={d1} t={t} alarm={sec === "drones" ? 0 : 1} scan={sec === "drones" ? 1 : 0} beam={sec === "arrest" ? smooth((t - 42.8) / 0.2) * (1 - smooth((t - 46.8) / 0.3)) : 0} yaw={sec === "drones" ? -0.3 : 0.2} tilt={0.12} />}
      {(sec === "arrest" || (sec === "incident" && t > 38.8)) && <Drone position={d2} t={t} alarm={1} yaw={-0.6} tilt={0.1} />}
      {sec === "arrest" && <Van position={[vanX(t), 0, VAN_Z]} t={t} door={smooth((t - 42.6) / 0.5) * (1 - smooth((t - 47.0) / 0.35))} />}

      {/* the stub: a little puff where the toe hits */}
      {sec === "incident" && t > STUB_AT && t < STUB_AT + 1.2 && (
        <group position={[BOLLARD[0] - 0.12, 0.08, BOLLARD[2] + 0.05]} scale={0.18}>
          <DustPuff k={(t - STUB_AT) / 1.2} count={8} spread={1.2} size={0.5} lift={0.6} color="#e8e2d6" opacity={0.6} seed={9} />
        </group>
      )}

      <PipActor t={t} />
    </>
  );
};

/* ---------- screen positions for speech bubbles ---------- */
export const project = (p: V3, cam: Cam, w: number, h: number) => {
  const c = new THREE.PerspectiveCamera(cam.fov, w / h, 0.05, 2000);
  c.position.set(...cam.pos);
  c.lookAt(...cam.look);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(c);
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
};
export const pipHeadAt = (t: number): V3 => {
  const pl = pipPlace(t);
  return [pl.x, BODY_Y + 0.4 * S + pl.y, pl.z];
};
export const limeHeadAt = (t: number): V3 => [limePlace(t).x, BODY_Y + 0.4 * S, LIME_Z];
export const micAt = (): V3 => [POLE_LAW[0], 3.78, POLE_LAW[2] + 0.42];
