import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Figure, FigurePose, collapsePose, idle, mixPose } from "./Figure";
import { Building, Bus, DoorHouse, Giraffe, Outdoors, RefLine, Ruler } from "./objects";
import {
  BUILDING_M,
  BUS_M,
  DOOR_M,
  GIRAFFE_M,
  WADLOW_M,
  cm,
  dayAt,
  feetInches,
  figureHeight,
  heightAt,
  lerp,
  sectionAt,
  smooth,
  win,
} from "./timeline";

type V3 = [number, number, number];
type Cam = { pos: V3; look: V3; fov: number };

const FOV = 35;
const TANH = Math.tan(((FOV / 2) * Math.PI) / 180);
const ASPECT = 1080 / 1920;
const FIG_Z = 0.2;

const scaleOf = (h: number) => h / 1.753;
export const rulerX = (h: number) => -(0.36 * scaleOf(h) + 0.3);

// Fit a subject of height S and width W (centred on xc) into the clear middle band
// of a 9:16 frame (roughly 22%..74% of the height), leaving room for HUD and captions.
const frameCam = (o: { S: number; W: number; xc: number; yaw?: number; zoom?: number; shiftX?: number; lift?: number; lookUp?: number }): Cam => {
  const { S, W, xc, yaw = 0, zoom = 1, shiftX = 0, lift = 0, lookUp = 0 } = o;
  const d = Math.max(S / (1.04 * TANH), W / (1.7 * TANH * ASPECT)) * zoom;
  const yc = 0.4615 * S * zoom;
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

/* ---------- object placements ---------- */
const BUS_ROT = Math.PI + 0.5; // front points left, toward the figure, angled at the camera
const BUS_POS: V3 = [1.95 + 5.6 * Math.cos(0.5), 0, 0.2 - 5.6 * Math.sin(0.5)];
const GIRAFFE_POS: V3 = [3.35, 0, -0.5];
const BUILDING_POS: V3 = [9.5, 0, -6];
const BUILDING_ROT = -0.4;
const ghostX = (h: number) => 0.36 * scaleOf(h) + 0.55;

/* ---------- the camera, as a pure function of time (shared with the callouts) ---------- */
export const camAt = (t: number): Cam => {
  const sec = sectionAt(t);
  const H = figureHeight(t);
  const rx = rulerX(H);
  const l = t - sec.from;
  switch (sec.id) {
    case "hook": {
      const k = smooth(l / 4);
      return frameCam({ S: H * 1.12 + 0.12, W: 1.9, xc: rx / 2 + 0.25, yaw: lerp(-0.26, -0.1, k), zoom: lerp(0.95, 1.06, k), lookUp: 0.12 });
    }
    case "door": {
      const k = smooth(l / 7);
      return frameCam({ S: Math.max(H, 2.3) * 1.1, W: 1.75 - rx, xc: (rx + 1.6) / 2, yaw: lerp(0.2, 0.06, k) });
    }
    case "wadlow": {
      const gx = ghostX(WADLOW_M);
      const a = frameCam({ S: Math.max(H, WADLOW_M) * 1.12, W: gx + 0.6 - rx, xc: (rx + gx + 0.5) / 2, yaw: lerp(-0.18, 0.1, smooth(l / 6.5)) });
      // "nobody has been where you're going": low hero angle looking up
      const b = frameCam({ S: H * 1.15, W: 2.2, xc: 0.15, yaw: 0.32, zoom: 0.9, lift: -0.32, lookUp: 0.16 });
      return lerpCam(a, b, smooth((t - 17.2) / 1.6));
    }
    case "bus":
      return frameCam({ S: Math.max(H, BUS_M) * 1.08, W: 11 - rx, xc: (rx + 10.6) / 2, yaw: lerp(-0.1, 0.04, smooth(l / 4)) });
    case "giraffe":
      return frameCam({ S: Math.max(H, GIRAFFE_M) * 1.08, W: 5.0 - rx, xc: (rx + 5.0) / 2, yaw: lerp(0.12, -0.02, smooth(l / 6)) });
    case "building": {
      const pull = lerp(1, 1.18, smooth((t - 35) / 5));
      return frameCam({ S: Math.max(H, BUILDING_M) * 1.08, W: 12.6 - rx, xc: (rx + 12.4) / 2, yaw: lerp(-0.1, 0.08, smooth(l / 9)), zoom: pull });
    }
    case "twist": {
      // freeze (40-42.5), rewind (42.5-45.6), square-cube cards (to 49.5), Wadlow (to 51.8), collapse
      const freeze = frameCam({ S: Math.max(H, BUILDING_M) * 1.08, W: 12.6 - rx, xc: (rx + 12.4) / 2, yaw: 0.08, zoom: 1.18 });
      const solo = frameCam({ S: H * 1.15, W: 1.6, xc: 0, yaw: 0.12, shiftX: 0.3 });
      const gx = ghostX(H);
      const duo = frameCam({ S: H * 1.15, W: gx + 0.8 - rx * 0.4, xc: gx / 2, yaw: 0.1 });
      const legs = frameCam({ S: H * 0.72, W: 1.4, xc: 0.05, yaw: 0.28, lift: -0.12 });
      let c = lerpCam(freeze, solo, smooth((t - 42.5) / 3.3));
      c = lerpCam(c, duo, smooth((t - 49.3) / 1.0));
      c = lerpCam(c, legs, smooth((t - 51.7) / 1.4));
      return c;
    }
    case "cta":
    default:
      return frameCam({ S: 2.15, W: 1.8, xc: rulerX(1.753) / 2 + 0.25, yaw: lerp(0.15, 0.05, smooth(l / 4)) });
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

// Cool rim light from behind so the dark silhouette always separates from the background.
const Rim: React.FC<{ h: number; intensity?: number }> = ({ h, intensity = 3.2 }) => (
  <>
    <directionalLight position={[-6 * h, 4 * h, -8 * h]} intensity={intensity} color="#8fd8ff" />
    <directionalLight position={[7 * h, 3 * h, -6 * h]} intensity={intensity * 0.6} color="#ffd2a6" />
  </>
);

/* ---------- figure pose per moment ---------- */
const poseAt = (t: number): FigurePose => {
  const sec = sectionAt(t);
  const base = idle(t);
  if (sec.id === "door") {
    // glance down at the doorway he's outgrown
    const k = smooth((t - 6.6) / 0.8) * (1 - smooth((t - 10.2) / 0.6));
    return mixPose(base, { ...base, headYaw: 0.55, headPitch: 0.32 }, k);
  }
  if (sec.id === "wadlow") {
    const k = smooth((t - 11.6) / 0.6) * (1 - smooth((t - 15.5) / 0.8));
    return mixPose(base, { ...base, headYaw: 0.5, headPitch: 0.12 }, k);
  }
  if (sec.id === "giraffe") {
    const k = smooth((t - 26.6) / 0.6);
    return mixPose(base, { ...base, headYaw: 0.6, headPitch: -0.05 }, k);
  }
  if (sec.id === "twist") {
    if (t < 51.8) return idle(Math.min(t, 40) + (t > 45.6 ? (t - 45.6) * 0.6 : 0));
    const k = smooth((t - 52.3) / 0.9);
    return mixPose(idle(40), collapsePose(t), k);
  }
  return base;
};

/* ---------- the scene ---------- */
export const GrowScene: React.FC<{ t: number }> = ({ t }) => {
  const sec = sectionAt(t);
  const H = figureHeight(t);
  const cam = camAt(t);
  const rx = rulerX(H);
  const pose = poseAt(t);
  const target: V3 = [cam.look[0], 0, 0];
  const size = Math.max(10, H * 2.4);

  if (sec.id === "cta") {
    return (
      <>
        <Exposure value={1} />
        <color attach="background" args={["#05060a"]} />
        <CameraRig cam={cam} />
        <ambientLight intensity={0.25} />
        <spotLight position={[1.5, 6, 4]} angle={0.5} penumbra={0.6} intensity={60} color="#fff2df" castShadow />
        <Rim h={1} intensity={3} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#14161d" roughness={0.35} metalness={0.2} />
        </mesh>
        <Ruler position={[rulerX(1.753), 0, 0]} marker={H} />
        <Figure height={H} pose={idle(t, { headPitch: 0.25 * smooth((t - 55) / 1) })} position={[0, 0, FIG_Z]} />
      </>
    );
  }

  // twist: freeze -> rewind -> x-ray -> crack -> collapse
  const xray = sec.id === "twist" ? smooth((t - 46.4) / 0.9) : 0;
  const stress = sec.id === "twist" ? smooth((t - 47) / 2.5) * 0.7 + smooth((t - 51.8) / 1.2) * 0.3 : 0;
  const crack = sec.id === "twist" ? smooth((t - 52.0) / 1.0) : 0;
  const exposure = sec.id === "twist" ? lerp(0.66, 0.2, smooth((t - 46.2) / 1.0)) : 0.66;
  const shakeAmt = sec.id === "twist" ? win(t, 52.2, 52.4) * (1 - win(t, 52.8, 53.6)) * 0.03 * H : 0;
  const shake: V3 = [Math.sin(t * 61) * shakeAmt, Math.cos(t * 47) * shakeAmt, 0];

  const showGhost = sec.id === "wadlow" || (sec.id === "twist" && t >= 49.4);
  const ghostOpacity = sec.id === "twist" ? smooth((t - 49.4) / 0.6) * (1 - smooth((t - 52.6) / 0.5)) : 1;
  const passed = dayAt(t) >= 39;

  return (
    <>
      <Exposure value={exposure} />
      <CameraRig cam={cam} shake={shake} />
      <Outdoors />
      <Sun target={target} size={size} />
      <Rim h={Math.max(1, H / 2)} />

      <Ruler position={[rx, 0, 0]} marker={H} markerOpacity={sec.id === "twist" && t > 46.5 ? 0.3 : 1} width={Math.max(0.2, H * 0.07)} />

      {sec.id === "door" && <DoorHouse position={[0, 0, -0.35]} />}

      {showGhost && (
        <>
          <Figure height={WADLOW_M} variant="ghost" position={[ghostX(sec.id === "twist" ? H : WADLOW_M), 0, -0.1]} opacity={ghostOpacity} braces={sec.id === "twist" ? 1 : 0} pose={idle(t * 0.7 + 3)} />
          {sec.id === "wadlow" && (
            <RefLine y={WADLOW_M} x0={rx - 0.25} x1={ghostX(WADLOW_M) + 0.6} color={passed ? "#ff7a1a" : "#bfe8ff"} thickness={passed ? 0.035 : 0.025} />
          )}
        </>
      )}

      {sec.id === "bus" && <Bus position={BUS_POS} rotation={BUS_ROT} />}
      {sec.id === "giraffe" && <Giraffe position={GIRAFFE_POS} headTurn={lerp(0, 0.55, smooth((t - 27.2) / 0.8))} chew={Math.sin(t * 9) * 0.5 + 0.5} />}
      {(sec.id === "building" || sec.id === "twist") && <Building position={BUILDING_POS} rotation={BUILDING_ROT} />}

      <Figure height={H} pose={pose} position={[0, 0, FIG_Z]} xray={xray} stress={stress} crack={crack} />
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
  // front-top corner of the bus nearest the camera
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
  if (sec.id === "door") add("door", [1.45, DOOR_M, -0.3], "Doorway", `${feetInches(DOOR_M)} · ${cm(DOOR_M)}`, fade(4.6, 11));
  if (sec.id === "wadlow")
    add("wadlow", [ghostX(WADLOW_M) + 0.3, WADLOW_M, -0.1], "Robert Wadlow", `tallest ever · ${feetInches(WADLOW_M)}`, fade(11.3, 17.4));
  if (sec.id === "bus") add("bus", BUS_TOP, "Double-decker", `${feetInches(BUS_M)} · 4.4 m`, fade(21.3, 25));
  if (sec.id === "giraffe") add("giraffe", [GIRAFFE_POS[0] - 1.6, GIRAFFE_M, GIRAFFE_POS[2]], "Tallest giraffe", `about 18′ · 5.5 m`, fade(25.4, 31));
  if (sec.id === "building") {
    const corner = new THREE.Vector3(4.5, BUILDING_M + 0.6, 4).applyAxisAngle(new THREE.Vector3(0, 1, 0), BUILDING_ROT);
    add("building", [BUILDING_POS[0] + corner.x, corner.y, BUILDING_POS[2] + corner.z], "3 storeys", "about 33′ · 10 m", fade(35.6, 40));
  }
  if (sec.id === "twist") {
    const H = figureHeight(t);
    add("wadlow2", [ghostX(H) + 0.25, 0.55, -0.1], "Wadlow at 8′11″", "needed leg braces", fade(49.8, 51.95));
    add("you", [0.3 * scaleOf(H), 0.3 * scaleOf(H), FIG_Z], `You, day 70 · ${feetInches(heightAt(70))}`, "shins take 2× the stress", fade(52.0, 53.6), -1);
  }
  return out;
};
