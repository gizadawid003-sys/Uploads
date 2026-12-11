import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Pip, PipPose, defaultPose } from "../hop/Pip";
import { Figure, idle } from "./Figure";
import { Building, Bus, DoorHouse, Giraffe, Outdoors, RefLine, Ruler } from "./objects";
import { BUILDING_M, BUS_M, DOOR_M, GIRAFFE_M, WADLOW_M, cm, dayAt, feetInches, figureHeight, heightAt, lerp, sectionAt, smooth, win } from "./timeline";

type V3 = [number, number, number];
type Cam = { pos: V3; look: V3; fov: number };

const FOV = 35;
const TANH = Math.tan(((FOV / 2) * Math.PI) / 180);
const ASPECT = 1080 / 1920;
const FIG_Z = 0.2;

/* ---------- Pip's proportions ---------- */
// At scale 1 Pip is 1.44 units from sole to the top of the peel; gloves reach ±0.88.
const PIP_UNIT = 1.44;
const pipScale = (h: number) => h / PIP_UNIT;
export const halfW = (h: number) => 0.62 * h;
export const rulerX = (h: number) => -(halfW(h) + 0.38);

// Fit a subject of height S and width W (centred on xc) into the clear middle band
// of a 9:16 frame (roughly 22%..74% of the height), leaving room for HUD and captions.
const frameCam = (o: { S: number; W: number; xc: number; yaw?: number; zoom?: number; shiftX?: number; lift?: number; lookUp?: number }): Cam => {
  const { S, W, xc, yaw = 0, zoom = 1, shiftX = 0, lift = 0, lookUp = 0 } = o;
  const d = Math.max(S / (1.04 * TANH), W / (1.7 * TANH * ASPECT)) * zoom;
  // keep the feet at ~74% of frame height whether the shot is height- or width-limited
  const yc = 0.44 * d * TANH;
  const lx = xc + shiftX * d * TANH * ASPECT;
  return {
    pos: [lx + Math.sin(yaw) * d, yc + lift * S, Math.cos(yaw) * d + FIG_Z],
    look: [lx, yc + lookUp * S, FIG_Z],
    fov: FOV,
  };
};

const lerpCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)) as V3,
  look: a.look.map((v, i) => lerp(v, b.look[i], k)) as V3,
  fov: lerp(a.fov, b.fov, k),
});

/* ---------- object placements (clear of Pip at the size he reaches in each scene) ---------- */
const DOOR_X = halfW(2.65) + 0.62;
const GHOST_X = halfW(2.95) + 0.62;
const BUS_ROT = Math.PI + 0.5; // front points left, toward Pip, angled at the camera
const BUS_FRONT_X = halfW(4.6) + 1.0;
const BUS_POS: V3 = [BUS_FRONT_X + 5.6 * Math.cos(0.5), 0, FIG_Z - 5.6 * Math.sin(0.5)];
const GIRAFFE_POS: V3 = [halfW(5.65) + 2.6, 0, -0.5];
const BUILDING_ROT = -0.4;
const BUILDING_POS: V3 = [halfW(11.1) + 1.3 + 5.7, 0, -6];
const ghostTwistX = (h: number) => halfW(h) + 0.7;

/* ---------- the camera, as a pure function of time (shared with the callouts) ---------- */
export const camAt = (t: number): Cam => {
  const sec = sectionAt(t);
  const H = figureHeight(t);
  const hw = halfW(H);
  const rx = rulerX(H);
  const l = t - sec.from;
  const span = (right: number) => ({ W: right - rx + 0.3, xc: (rx + right) / 2 });
  switch (sec.id) {
    case "hook": {
      const k = smooth(l / 4);
      return frameCam({ S: H * 1.12 + 0.1, ...span(hw), yaw: lerp(-0.26, -0.1, k), zoom: lerp(0.98, 1.08, k), lookUp: 0.1 });
    }
    case "door":
      return frameCam({ S: Math.max(H, 2.3) * 1.1, ...span(DOOR_X + 0.75), yaw: lerp(0.2, 0.06, smooth(l / 7)) });
    case "wadlow": {
      const a = frameCam({ S: Math.max(H, WADLOW_M) * 1.12, ...span(GHOST_X + 0.6), yaw: lerp(-0.18, 0.1, smooth(l / 6.5)) });
      // "nobody has been where you're going": low hero angle looking up
      const b = frameCam({ S: H * 1.15, W: 2 * hw + 0.8, xc: 0.2, yaw: 0.32, zoom: 0.92, lift: -0.32, lookUp: 0.16 });
      return lerpCam(a, b, smooth((t - 17.2) / 1.6));
    }
    case "bus":
      return frameCam({ S: Math.max(H, BUS_M) * 1.08, ...span(BUS_FRONT_X + 3.6), yaw: lerp(-0.1, 0.04, smooth(l / 4)) });
    case "giraffe":
      return frameCam({ S: Math.max(H, GIRAFFE_M) * 1.08, ...span(GIRAFFE_POS[0] + 0.2), yaw: lerp(0.12, -0.02, smooth(l / 6)) });
    case "building": {
      const pull = lerp(1, 1.15, smooth((t - 35) / 5));
      return frameCam({ S: Math.max(H, BUILDING_M) * 1.08, ...span(BUILDING_POS[0] - 1.5), yaw: lerp(-0.1, 0.08, smooth(l / 9)), zoom: pull });
    }
    case "twist": {
      // freeze (40-42.5), rewind (42.5-45.6), square-cube cards (to 49.5), Wadlow (to 51.8), collapse
      const H365 = heightAt(365);
      const freeze = frameCam({ S: H365 * 1.08, W: BUILDING_POS[0] - 1.5 - rulerX(H365) + 0.3, xc: (rulerX(H365) + BUILDING_POS[0] - 1.5) / 2, yaw: 0.08, zoom: 1.15 });
      const solo = frameCam({ S: H * 1.18, W: 4.2 * hw, xc: 0, yaw: 0.12, shiftX: 0.32 });
      const gx = ghostTwistX(H);
      const duo = frameCam({ S: H * 1.15, W: gx + 0.7 - rx + 0.3, xc: (rx + gx + 0.7) / 2, yaw: 0.1 });
      const legs = frameCam({ S: H * 0.8, W: 2 * hw + 0.4, xc: 0.05, yaw: 0.26, lift: -0.12 });
      let c = lerpCam(freeze, solo, smooth((t - 42.5) / 3.3));
      c = lerpCam(c, duo, smooth((t - 49.3) / 1.0));
      c = lerpCam(c, legs, smooth((t - 51.7) / 1.4));
      return c;
    }
    case "cta":
    default:
      return frameCam({ S: 2.2, W: 2 * halfW(1.753) + 1.2, xc: (rulerX(1.753) + halfW(1.753)) / 2, yaw: lerp(0.15, 0.05, smooth(l / 4)) });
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
    camera.far = 9000;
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
    const k = Math.max(1, size / 8);
    light.intensity = intensity;
    light.position.set(target[0] + 10 * k, target[1] + 12 * k, target[2] + 9 * k);
    light.target.position.set(...target);
    light.target.updateMatrixWorld();
    const c = light.shadow.camera;
    c.left = -size;
    c.right = size;
    c.top = size;
    c.bottom = -size;
    c.near = 0.5;
    c.far = 60 * k;
    c.updateProjectionMatrix();
  });
  return (
    <>
      <hemisphereLight args={["#cfe8ff", "#6c7a4a", 0.35]} />
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
};

// Soft back light so Pip's edge separates from the sky.
const Rim: React.FC<{ h: number; intensity?: number }> = ({ h, intensity = 1.6 }) => (
  <>
    <directionalLight position={[-6 * h, 4 * h, -8 * h]} intensity={intensity} color="#cfefff" />
    <directionalLight position={[7 * h, 3 * h, -6 * h]} intensity={intensity * 0.6} color="#ffe2c4" />
  </>
);

/* ---------- Pip's acting ---------- */
const BLINKS = [1.9, 6.0, 9.6, 15.9, 19.6, 23.7, 29.0, 33.4, 38.0, 47.6, 50.7, 55.4];
const blinkAt = (t: number) => Math.max(0, ...BLINKS.map((b) => 1 - Math.abs(t - b) / 0.09));
const bump = (t: number, a: number, b: number, fadeIn = 0.35, fadeOut = 0.4) => smooth((t - a) / fadeIn) * (1 - smooth((t - (b - fadeOut)) / fadeOut));

type Acting = { pose: PipPose; feet: number };
// Pose + how far the soles sit below Pip's origin (in Pip units), so his feet stay on the ground.
const actAt = (tIn: number): Acting => {
  const sec = sectionAt(tIn);
  // time freezes during the pause and rewind
  const t = tIn >= 40 && tIn < 45.6 ? 40 : tIn;
  const breathe = Math.sin(t * 2.2);
  const p: PipPose = {
    ...defaultPose,
    squash: 1 + breathe * 0.012,
    mouth: 0.45,
    blink: blinkAt(t),
    lookX: Math.sin(t * 0.5) * 0.15,
    lookY: 0.05,
    tilt: Math.sin(t * 0.8) * 0.03,
    armsUp: 0.05 + (breathe + 1) * 0.02,
    phase: t * 30,
  };

  if (sec.id === "hook") {
    p.mouth = 0.55;
    p.wave = bump(t, 0.4, 2.2) * 1;
    p.wavePhase = t * 9;
  }
  if (sec.id === "door") {
    const k = bump(t, 6.4, 10.4);
    p.lookX = lerp(p.lookX, 0.9, k);
    p.lookY = lerp(p.lookY, -0.35, k);
    p.mouth = lerp(0.45, 0.85, k); // "oh no"
    p.spin = lerp(0, 0.35, k);
  }
  if (sec.id === "wadlow") {
    const look = bump(t, 11.4, 13.3, 0.4, 0.25);
    p.lookX = lerp(p.lookX, 0.85, look);
    p.lookY = lerp(p.lookY, 0.6, look);
    p.spin = lerp(0, 0.3, look);
    const cheer = bump(t, 13.2, 16.6, 0.15, 0.5);
    p.armsUp = lerp(p.armsUp, 1, cheer);
    p.mouth = lerp(p.mouth, 1, cheer);
    p.squash *= 1 + cheer * 0.06 * Math.abs(Math.sin((t - 13.2) * 7));
    const proud = smooth((t - 17.4) / 0.6);
    p.spread = proud * 0.5;
    p.lookY = lerp(p.lookY, 0.2, proud);
  }
  if (sec.id === "bus") {
    const k = bump(t, 21.6, 25);
    p.lookX = lerp(p.lookX, 0.9, k);
    p.lookY = lerp(p.lookY, -0.4, k);
    p.wave = smooth((t - 22.6) / 0.3);
    p.wavePhase = t * 10;
    p.mouth = 0.8;
  }
  if (sec.id === "giraffe") {
    const k = smooth((t - 26.4) / 0.5);
    p.lookX = lerp(p.lookX, 0.95, k);
    p.lookY = lerp(p.lookY, 0.1, k);
    p.spin = lerp(0, 0.4, k);
    p.wave = smooth((t - 27.4) / 0.3);
    p.wavePhase = t * 8;
    p.mouth = 0.9;
  }
  if (sec.id === "building") {
    const k = bump(t, 34.8, 40, 0.2, 0.3);
    p.armsUp = lerp(p.armsUp, 1, k);
    p.mouth = lerp(p.mouth, 1, k);
    p.squash *= 1 + k * 0.04 * Math.abs(Math.sin((t - 34.8) * 6));
  }
  let feet = 0.98;
  if (sec.id === "twist" && tIn >= 45.6) {
    // worried: looks down at his legs, mouth small
    const worry = smooth((tIn - 45.8) / 0.6);
    p.mouth = lerp(p.mouth, 0.08, worry);
    p.lookY = lerp(p.lookY, -0.8, worry);
    p.lookX = lerp(p.lookX, 0, worry);
    p.armsUp = lerp(p.armsUp, 0, worry);
    // glances at Wadlow
    const wad = bump(tIn, 49.6, 51.8);
    p.lookX = lerp(p.lookX, 0.85, wad);
    p.lookY = lerp(p.lookY, 0.15, wad);
    // the legs give out
    const fall = smooth((tIn - 52.25) / 0.7);
    p.tuck = fall;
    p.squash = lerp(p.squash, 0.82, fall);
    p.pitch = fall * 0.18;
    p.mouth = lerp(p.mouth, 1, smooth((tIn - 52.05) / 0.15));
    p.blink = Math.max(p.blink, smooth((tIn - 52.05) / 0.12) * 0.92);
    p.spread = smooth((tIn - 52.1) / 0.3) * 0.8;
    p.flail = fall * 0.6;
    feet = lerp(0.98, 0.74, fall);
  }
  if (sec.id === "cta") {
    p.lookY = lerp(0.05, -0.6, smooth((tIn - 55) / 0.8));
    p.mouth = lerp(0.45, 0.85, smooth((tIn - 55) / 0.8));
    p.spread = smooth((tIn - 55.2) / 0.5) * 0.5;
  }
  return { pose: p, feet };
};

const PipActor: React.FC<{ t: number; height: number; fx?: { xray: number; stress: number; crack: number } }> = ({ t, height, fx }) => {
  const { pose, feet } = actAt(t);
  const s = pipScale(height);
  return <Pip pose={pose} position={[0, feet * pose.squash * s, FIG_Z]} scale={s} fx={fx ?? { xray: 0, stress: 0, crack: 0 }} />;
};

/* ---------- the scene ---------- */
export const GrowScene: React.FC<{ t: number }> = ({ t }) => {
  const sec = sectionAt(t);
  const H = figureHeight(t);
  const cam = camAt(t);
  const rx = rulerX(H);
  const target: V3 = [cam.look[0], 0, 0];
  const size = Math.max(10, H * 2.6);

  if (sec.id === "cta") {
    return (
      <>
        <Exposure value={1} />
        <color attach="background" args={["#05060a"]} />
        <CameraRig cam={cam} />
        <ambientLight intensity={0.35} />
        <spotLight position={[1.5, 6, 4]} angle={0.55} penumbra={0.6} intensity={70} color="#fff2df" castShadow />
        <Rim h={1} intensity={2.4} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#14161d" roughness={0.35} metalness={0.2} />
        </mesh>
        <Ruler position={[rulerX(1.753), 0, 0]} marker={H} />
        <PipActor t={t} height={H} />
      </>
    );
  }

  // twist: freeze -> rewind -> x-ray -> crack -> collapse
  const twist = sec.id === "twist";
  const xray = twist ? smooth((t - 46.4) / 0.9) : 0;
  const stress = twist ? smooth((t - 47) / 2.5) * 0.7 + smooth((t - 51.8) / 1.2) * 0.3 : 0;
  const crack = twist ? smooth((t - 52.0) / 1.0) : 0;
  const exposure = twist ? lerp(0.66, 0.24, smooth((t - 46.2) / 1.0)) : 0.66;
  const shakeAmt = twist ? win(t, 52.05, 52.25) * (1 - win(t, 52.8, 53.6)) * 0.03 * H : 0;
  const shake: V3 = [Math.sin(t * 61) * shakeAmt, Math.cos(t * 47) * shakeAmt, 0];

  const showGhost = sec.id === "wadlow" || (twist && t >= 49.4);
  const ghostOpacity = twist ? smooth((t - 49.4) / 0.6) * (1 - smooth((t - 52.6) / 0.5)) : 1;
  const passed = dayAt(t) >= 39;

  return (
    <>
      <Exposure value={exposure} />
      <CameraRig cam={cam} shake={shake} />
      <Outdoors />
      <Sun target={target} size={size} />
      <Rim h={Math.max(1, H / 2)} />

      <Ruler position={[rx, 0, 0]} marker={H} markerOpacity={twist && t > 46.5 ? 0.3 : 1} width={Math.max(0.2, H * 0.07)} />

      {sec.id === "door" && <DoorHouse position={[0, 0, -0.35]} doorX={DOOR_X} />}

      {showGhost && (
        <>
          <Figure height={WADLOW_M} variant="ghost" position={[twist ? ghostTwistX(H) : GHOST_X, 0, -0.1]} opacity={ghostOpacity} braces={twist ? 1 : 0} pose={idle(t * 0.7 + 3)} />
          {sec.id === "wadlow" && <RefLine y={WADLOW_M} x0={rx - 0.25} x1={GHOST_X + 0.6} color={passed ? "#ff7a1a" : "#bfe8ff"} thickness={passed ? 0.035 : 0.025} />}
        </>
      )}

      {sec.id === "bus" && <Bus position={BUS_POS} rotation={BUS_ROT} />}
      {sec.id === "giraffe" && <Giraffe position={GIRAFFE_POS} headTurn={lerp(0, 0.55, smooth((t - 27.2) / 0.8))} chew={Math.sin(t * 9) * 0.5 + 0.5} />}
      {(sec.id === "building" || twist) && <Building position={BUILDING_POS} rotation={BUILDING_ROT} />}

      <PipActor t={t} height={H} fx={{ xray, stress, crack }} />
    </>
  );
};

/* ---------- callout labels projected from 3D anchors ---------- */
export type Callout = { key: string; x: number; y: number; label: string; sub: string; opacity: number; side: 1 | -1 };
const project = (p: V3, cam: Cam, w: number, h: number) => {
  const c = new THREE.PerspectiveCamera(cam.fov, w / h, 0.05, 9000);
  c.position.set(...cam.pos);
  c.lookAt(...cam.look);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(c);
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
};

const BUS_TOP: V3 = (() => {
  const front = new THREE.Vector3(5.6, BUS_M, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), BUS_ROT);
  return [BUS_POS[0] + front.x, BUS_M, BUS_POS[2] + front.z];
})();

export const calloutsAt = (t: number, w: number, h: number): Callout[] => {
  const sec = sectionAt(t);
  const cam = camAt(t);
  const out: Callout[] = [];
  const fade = (a: number, b: number) => smooth((t - a) / 0.4) * (1 - smooth((t - (b - 0.4)) / 0.4));
  const add = (key: string, p: V3, label: string, sub: string, opacity: number, side: 1 | -1 = 1) => {
    if (opacity <= 0.01) return;
    const s = project(p, cam, w, h);
    out.push({ key, ...s, label, sub, opacity, side });
  };
  if (sec.id === "door") add("door", [DOOR_X + 0.5, DOOR_M, -0.3], "Doorway", `${feetInches(DOOR_M)} · ${cm(DOOR_M)}`, fade(4.6, 11));
  if (sec.id === "wadlow") add("wadlow", [GHOST_X + 0.3, WADLOW_M, -0.1], "Robert Wadlow", `tallest ever · ${feetInches(WADLOW_M)}`, fade(11.3, 17.4));
  if (sec.id === "bus") add("bus", BUS_TOP, "Double-decker", `${feetInches(BUS_M)} · 4.4 m`, fade(21.3, 25));
  if (sec.id === "giraffe") add("giraffe", [GIRAFFE_POS[0] - 1.6, GIRAFFE_M, GIRAFFE_POS[2]], "Tallest giraffe", `about 18′ · 5.5 m`, fade(25.4, 31));
  if (sec.id === "building") {
    const corner = new THREE.Vector3(4.5, BUILDING_M + 0.6, 4).applyAxisAngle(new THREE.Vector3(0, 1, 0), BUILDING_ROT);
    add("building", [BUILDING_POS[0] + corner.x, corner.y, BUILDING_POS[2] + corner.z], "3 storeys", "about 33′ · 10 m", fade(35.6, 40));
  }
  if (sec.id === "twist") {
    const H = figureHeight(t);
    add("wadlow2", [ghostTwistX(H) + 0.25, 0.55, -0.1], "Wadlow at 8′11″", "needed leg braces", fade(49.8, 51.95));
    const s = pipScale(H);
    add("you", [-0.25 * s, 0.25 * s, FIG_Z + 0.2 * s], `Day 70 · ${feetInches(heightAt(70))}`, "legs take 2× the stress", fade(52.0, 53.6), -1);
  }
  return out;
};
