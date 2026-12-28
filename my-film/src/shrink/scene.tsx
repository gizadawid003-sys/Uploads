import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Pip, PipPose, defaultPose } from "../hop/Pip";
import { DustPuff } from "../hop/props";
import { Ruler } from "../grow/objects";
import { Cat, Coin, Crumbs, DiningTable, IndoorEnv, KitchenCounter, Phone, Room, Snow, WALL_Z } from "./objects";
import { CAT_M, COIN_M, COUNTER_M, PHONE_M, START_M, TABLE_M, figureHeight, lerp, sectionAt, smooth, win } from "./timeline";

type V3 = [number, number, number];
type Cam = { pos: V3; look: V3; fov: number };

const FOV = 35;
const TANH = Math.tan(((FOV / 2) * Math.PI) / 180);
const ASPECT = 1080 / 1920;
const FIG_Z = 0.4;

/* ---------- Pip's proportions ---------- */
const PIP_UNIT = 1.44;
const pipScale = (h: number) => h / PIP_UNIT;
const halfW = (h: number) => 0.62 * h;

/* ---------- where Pip stands: he walks under the table at 14.5-17.7 s ---------- */
const WALK_A = 14.5;
const WALK_B = 17.7;
const WALK_X = 2.7;
const walkK = (t: number) => win(t, WALK_A, WALK_B);
const pipX = (t: number) => (t < WALK_A ? 0 : t >= 54 ? 0 : lerp(0, WALK_X, smooth(walkK(t)) * 0.7 + walkK(t) * 0.3));
const walking = (t: number) => t > WALK_A && t < WALK_B;

/* ---------- prop placements ---------- */
const COUNTER_X0 = -0.6;
const COUNTER_FRONT_Z = WALL_Z + 0.6;
const TABLE_POS: V3 = [1.3, 0, FIG_Z];
const CAT_POS: V3 = [WALK_X + 0.34, 0, FIG_Z - 0.16];
const PHONE_POS: V3 = [WALK_X + 0.15, 0, FIG_Z - 0.045];
const COIN_R = COIN_M / 2;
const COIN_REST: V3 = [WALK_X + 0.027, 0, FIG_Z - 0.012];
const COIN_DIR: V3 = [Math.cos(0.35), 0, -Math.sin(0.35)];
const COIN_TRAVEL = 0.22;
// how far the coin still has to roll: rolls in at 33.3-34.5 s, rolls back out in the rewind
const coinRem = (t: number) => {
  if (t < 40) return COIN_TRAVEL * (1 - (1 - Math.pow(1 - win(t, 33.3, 34.5), 2.2)));
  return COIN_TRAVEL * Math.pow(win(t, 42.6, 44.4), 1.6);
};
const coinPos = (t: number): V3 => {
  const r = coinRem(t);
  return [COIN_REST[0] + COIN_DIR[0] * r, 0, COIN_REST[2] + COIN_DIR[2] * r];
};

const rulerWidth = (h: number) => Math.min(0.1, Math.max(0.02, h * 0.12));
// the ruler stays where it was while Pip walks off, and re-appears beside him after the cut
const rulerPos = (t: number, h: number): V3 => {
  const base = t >= 18 && t < 54 ? WALK_X : 0;
  const w = rulerWidth(h);
  return [base - (halfW(h) + 0.15 * h + w / 2 + 0.004), 0, FIG_Z - 0.1 * h];
};

/* ---------- framing ---------- */
// Fit a subject of height S (and width W, centred on xc) into the clear band of a 9:16 frame.
// camY pins the camera at a given height: everything at that height lands on the same image line,
// so "taller / shorter than the counter" reads correctly even with the counter further back.
const frameCam = (o: { S: number; W?: number; xc: number; yaw?: number; zoom?: number; shiftX?: number; lift?: number; lookUp?: number; camY?: number }): Cam => {
  const { S, W = 0, xc, yaw = 0, zoom = 1, shiftX = 0, lift = 0, lookUp = 0, camY } = o;
  const d = Math.max(S / (1.04 * TANH), W / (1.7 * TANH * ASPECT)) * zoom;
  const yc = 0.44 * d * TANH;
  const lx = xc + shiftX * d * TANH * ASPECT;
  return {
    pos: [lx + Math.sin(yaw) * d, camY ?? yc + lift * S, Math.cos(yaw) * d + FIG_Z],
    look: [lx, yc + lookUp * S, FIG_Z],
    fov: FOV,
  };
};
const lerpCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)) as V3,
  look: a.look.map((v, i) => lerp(v, b.look[i], k)) as V3,
  fov: lerp(a.fov, b.fov, k),
});

export const camAt = (t: number): Cam => {
  const sec = sectionAt(t);
  const H = figureHeight(t);
  const l = t - sec.from;
  const px = pipX(t);
  switch (sec.id) {
    case "hook": {
      const k = smooth(l / 4);
      const rx = rulerPos(t, H)[0];
      return frameCam({ S: H * 1.12 + 0.1, W: halfW(H) + 0.3 - rx, xc: (rx + halfW(H) + 0.3) / 2, yaw: lerp(-0.26, -0.1, k), zoom: lerp(0.98, 1.06, k), lookUp: 0.08 });
    }
    case "counter": {
      const S = Math.max(H * 1.12, 1.2);
      return frameCam({ S, xc: 0.12, yaw: lerp(0.18, 0.06, smooth(l / 7)), camY: COUNTER_M + 0.006 });
    }
    case "table": {
      const a = frameCam({ S: 0.92, xc: 0.32, yaw: lerp(0.28, 0.14, smooth(l / 3.5)), lookUp: 0.02 });
      const b = frameCam({ S: 0.86, xc: px + 0.12, yaw: 0.34, lift: -0.2, lookUp: 0.06 });
      return lerpCam(a, b, smooth((t - 14.2) / 0.9));
    }
    case "cat": {
      const S = Math.max(H * 1.15, 0.4);
      return frameCam({ S, xc: WALK_X + 0.16, yaw: lerp(-0.2, 0.04, smooth(l / 7)), camY: CAT_M + 0.004 });
    }
    case "phone": {
      const S = Math.max(H * 1.15, 0.235);
      return frameCam({ S, xc: WALK_X + 0.068, yaw: lerp(0.16, -0.04, smooth(l / 6)), camY: PHONE_M + 0.003 });
    }
    case "coin": {
      const S = Math.max(H * 1.18, 0.034);
      return frameCam({ S, xc: WALK_X + 0.012, yaw: lerp(-0.14, 0.05, smooth(l / 9)), camY: lerp(0.06, COIN_M + 0.0008, smooth((t - 32.8) / 1.6)) });
    }
    case "twist": {
      const freeze = frameCam({ S: Math.max(H, 0.0254) * 1.18 + 0.006, xc: WALK_X + 0.012, yaw: 0.05, camY: COIN_M + 0.0008 });
      const solo = frameCam({ S: H * 1.2, W: 2.6 * halfW(H), xc: WALK_X, yaw: 0.14, shiftX: 0.3 });
      const close = frameCam({ S: H * 0.95, xc: WALK_X, yaw: 0.06, shiftX: 0.05, lookUp: 0.1 });
      let c = lerpCam(freeze, solo, smooth((t - 42.5) / 3.2));
      c = lerpCam(c, close, smooth((t - 50.0) / 2.4));
      return c;
    }
    case "cta":
    default: {
      const rx = rulerPos(t, START_M)[0];
      return frameCam({ S: 2.2, W: halfW(START_M) + 0.6 - rx, xc: (rx + halfW(START_M) + 0.6) / 2, yaw: lerp(0.15, 0.05, smooth(l / 4)) });
    }
  }
};

/* ---------- R3F helpers ---------- */
const camDist = (c: Cam) => Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);

const CameraRig: React.FC<{ cam: Cam; shake?: V3 }> = ({ cam, shake = [0, 0, 0] }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    const d = camDist(cam);
    camera.position.set(cam.pos[0] + shake[0], cam.pos[1] + shake[1], cam.pos[2] + shake[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(cam.look[0] + shake[0], cam.look[1] + shake[1], cam.look[2]);
    camera.fov = cam.fov;
    camera.near = d * 0.02;
    camera.far = d * 250;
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

// Window key light whose shadow frustum shrinks with the shot, so contact shadows stay crisp at 1 inch.
const KeyLight: React.FC<{ target: V3; size: number; color: string; intensity: number }> = ({ target, size, color, intensity }) => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight("#fff1dc", 2.6);
    l.castShadow = true;
    l.shadow.mapSize.set(4096, 4096);
    l.shadow.radius = 4;
    return l;
  }, []);
  useLayoutEffect(() => {
    light.intensity = intensity;
    light.color.set(color);
    const dir = new THREE.Vector3(-0.55, 0.72, 0.42).normalize().multiplyScalar(size * 3);
    light.position.set(target[0] + dir.x, target[1] + dir.y, target[2] + dir.z);
    light.target.position.set(...target);
    light.target.updateMatrixWorld();
    light.shadow.bias = -0.0003;
    light.shadow.normalBias = size * 0.004;
    const c = light.shadow.camera;
    c.left = -size;
    c.right = size;
    c.top = size;
    c.bottom = -size;
    c.near = size * 0.2;
    c.far = size * 7;
    c.updateProjectionMatrix();
  });
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
};

const Fill: React.FC<{ h: number; cold: number }> = ({ h, cold }) => (
  <>
    <hemisphereLight args={[cold > 0 ? new THREE.Color("#fff4e6").lerp(new THREE.Color("#cfe4ff"), cold) : "#fff4e6", "#a8784a", 0.55]} />
    {/* back rims from the window side */}
    <directionalLight position={[-6 * h, 4 * h, -8 * h]} intensity={1.3} color="#dff0ff" />
    <directionalLight position={[7 * h, 3 * h, -6 * h]} intensity={0.7} color="#ffe2c4" />
  </>
);

/* ---------- Pip's acting ---------- */
const BLINKS = [1.9, 6.2, 9.9, 13.6, 19.0, 26.2, 30.1, 33.0, 36.4, 39.2, 47.2, 49.4, 55.4];
const blinkAt = (t: number) => Math.max(0, ...BLINKS.map((b) => 1 - Math.abs(t - b) / 0.09));
const bump = (t: number, a: number, b: number, fadeIn = 0.35, fadeOut = 0.4) => smooth((t - a) / fadeIn) * (1 - smooth((t - (b - fadeOut)) / fadeOut));
const hop = (t: number, a: number, len: number) => {
  const k = (t - a) / len;
  return k > 0 && k < 1 ? 4 * k * (1 - k) : 0;
};

type Acting = { pose: PipPose; lift: number; jitter: number };
const actAt = (tIn: number): Acting => {
  const sec = sectionAt(tIn);
  const t = tIn >= 40 && tIn < 45.6 ? 40 : tIn; // frozen during pause and rewind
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
  let lift = 0;
  let jitter = 0;

  if (sec.id === "hook") {
    p.mouth = 0.55;
    p.wave = bump(t, 0.4, 2.2);
    p.wavePhase = t * 9;
    // "...and you keep shrinking": looks down at himself
    const down = smooth((t - 2.5) / 0.5);
    p.lookY = lerp(p.lookY, -0.55, down);
    p.mouth = lerp(p.mouth, 0.8, down);
  }
  if (sec.id === "counter") {
    // looks up at the worktop and the oranges
    const up = bump(t, 6.3, 11, 0.5, 0.3);
    p.lookX = lerp(p.lookX, 0.55, up);
    p.lookY = lerp(p.lookY, 0.75, up);
    p.spin = lerp(0, 0.25, up);
    p.mouth = lerp(p.mouth, 0.75, up);
    // tries a hop to see over, fails
    const h = hop(t, 8.5, 0.55);
    lift = h * 0.07;
    p.armsUp = lerp(p.armsUp, 0.9, h);
    p.squash *= 1 - 0.08 * (bump(t, 8.3, 8.6, 0.15, 0.15) + bump(t, 9.03, 9.33, 0.1, 0.15));
  }
  if (sec.id === "table") {
    const look = bump(t, 11.6, 14.3);
    p.lookX = lerp(p.lookX, 0.6, look);
    p.lookY = lerp(p.lookY, 0.45, look);
    p.spin = lerp(0, 0.3, look);
    if (walking(tIn)) {
      const w = smooth((t - WALK_A) / 0.3) * (1 - smooth((t - (WALK_B - 0.3)) / 0.3));
      p.pedal = w;
      p.phase = t * 23;
      p.spin = lerp(p.spin, 0.85, w);
      p.flail = w * 0.35;
      p.lookX = lerp(p.lookX, 0.3, w);
      p.lookY = lerp(p.lookY, 0.55 * win(t, 15.2, 16.2), w); // glances up at the underside
      p.mouth = lerp(p.mouth, 0.8, w);
      lift = Math.abs(Math.sin(t * 23 * 0.55)) * 0.012 * w;
    }
    if (tIn >= WALK_B) {
      const turn = smooth((t - WALK_B) / 0.3);
      p.spin = lerp(0.85, 0.1, turn);
      p.wave = smooth((t - 17.75) / 0.25);
      p.wavePhase = t * 10;
    }
  }
  if (sec.id === "cat") {
    // notices the cat, then the paw comes out
    const look = smooth((t - 19.3) / 0.4);
    p.lookX = lerp(p.lookX, 0.85, look);
    p.lookY = lerp(p.lookY, 0.05, look);
    p.spin = lerp(0, 0.28, look);
    const scared = smooth((t - 23.05) / 0.12);
    p.spread = scared * 0.9;
    p.mouth = lerp(0.35, 1, scared);
    p.pitch = -0.12 * scared;
    p.spin = lerp(p.spin, -0.05, scared);
    lift = hop(t, 23.05, 0.4) * 0.03;
  }
  if (sec.id === "phone") {
    const look = bump(t, 25.6, 31, 0.5, 0.3);
    p.lookX = lerp(p.lookX, 0.65, look);
    p.lookY = lerp(p.lookY, 0.6, look);
    p.spin = lerp(0, 0.3, look);
    const ping = smooth((t - 28.5) / 0.08);
    p.spread = ping * 0.7 * (1 - smooth((t - 29.6) / 0.6));
    p.mouth = lerp(p.mouth, 1, ping * (1 - smooth((t - 29.8) / 0.5)));
    lift = hop(t, 28.5, 0.42) * 0.025;
  }
  if (sec.id === "coin") {
    const look = smooth((t - 33.6) / 0.4);
    p.lookX = lerp(p.lookX, 0.8, look);
    p.lookY = lerp(p.lookY, -0.05, look);
    p.spin = lerp(0, 0.35, look);
    const worry = smooth((t - 37.3) / 0.5);
    p.lookX = lerp(p.lookX, 0, worry);
    p.lookY = lerp(p.lookY, -0.7, worry);
    p.spin = lerp(p.spin, 0, worry);
    p.mouth = lerp(0.45, 0.12, worry);
  }
  if (sec.id === "twist") {
    p.mouth = 0.12;
    p.lookY = -0.7;
    if (tIn >= 45.6) {
      // shivering: arms in, knees bent, teeth chattering, eyes getting heavy
      const cold = smooth((tIn - 45.8) / 1.2);
      jitter = cold * (0.6 + 0.4 * smooth((tIn - 50) / 2));
      p.lookY = lerp(-0.7, -0.15, smooth((tIn - 46) / 0.6));
      p.lookX = 0;
      p.armsUp = 0;
      p.spread = 0;
      p.tuck = 0.22 * cold;
      p.pitch = 0.08 * cold;
      p.mouth = lerp(0.12, 0.18 + 0.16 * Math.abs(Math.sin(tIn * 31)), cold);
      p.tilt = Math.sin(tIn * 1.3) * 0.04;
      p.blink = Math.max(blinkAt(tIn), smooth((tIn - 50.2) / 1.6) * 0.6, smooth((tIn - 51.8) / 0.8));
      p.squash = 1 + Math.sin(tIn * 1.6) * 0.01 - 0.03 * smooth((tIn - 51.5) / 1.5);
    }
  }
  if (sec.id === "cta") {
    p.wave = bump(tIn, 54.6, 57.6, 0.3, 0.4);
    p.wavePhase = tIn * 9;
    p.mouth = 0.7;
    p.lookY = 0.1;
  }
  return { pose: p, lift, jitter };
};

const PipActor: React.FC<{ t: number; height: number; x: number; cold: number }> = ({ t, height, x, cold }) => {
  const { pose, lift, jitter } = actAt(t);
  const s = pipScale(height);
  const feet = lerp(0.98, 0.9, pose.tuck);
  const jx = jitter * Math.sin(t * 83) * 0.012 * height;
  const jz = jitter * Math.cos(t * 71) * 0.006 * height;
  return <Pip pose={pose} position={[x + jx, feet * pose.squash * s + lift * height, FIG_Z + jz]} scale={s} fx={{ xray: 0, stress: 0, crack: 0, cold }} />;
};

/* ---------- frost spreading on the floor ---------- */
const frostTex = (() => {
  let t: THREE.Texture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(256, 256, 0, 256, 256, 256);
    grad.addColorStop(0, "rgba(240,250,255,0.95)");
    grad.addColorStop(0.55, "rgba(220,240,255,0.65)");
    grad.addColorStop(1, "rgba(220,240,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(255,255,255,0.8)";
    g.lineWidth = 2;
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * Math.PI * 2 + Math.sin(i * 7.1) * 0.2;
      const r0 = 30 + ((i * 37) % 60);
      const r1 = 140 + ((i * 53) % 110);
      g.beginPath();
      g.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0);
      g.lineTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1);
      g.stroke();
    }
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();

/* ---------- the scene ---------- */
export const ShrinkScene: React.FC<{ t: number }> = ({ t }) => {
  const sec = sectionAt(t);
  const H = figureHeight(t);
  const cam = camAt(t);
  const d = camDist(cam);
  const px = pipX(t);

  if (sec.id === "cta") {
    return (
      <>
        <Exposure value={1} />
        <color attach="background" args={["#05060a"]} />
        <CameraRig cam={cam} />
        <ambientLight intensity={0.35} />
        <hemisphereLight args={["#fff4e6", "#20242e", 0.6]} />
        <KeyLight target={[0, 0, FIG_Z]} size={2.2} color="#fff1dc" intensity={2.4} />
        <spotLight position={[1.5, 6, 4]} angle={0.55} penumbra={0.6} intensity={50} color="#fff2df" />
        <directionalLight position={[-6, 4, -8]} intensity={2.4} color="#cfefff" />
        <directionalLight position={[7, 3, -6]} intensity={1.2} color="#ffe2c4" />
        <fogExp2 attach="fog" args={["#05060a", 0.06]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[400, 400]} />
          <meshStandardMaterial color="#14161d" roughness={0.35} metalness={0.2} />
        </mesh>
        <Ruler position={rulerPos(t, START_M)} marker={H} feet={6} width={rulerWidth(START_M)} depth={0.03} />
        <PipActor t={t} height={H} x={0} cold={0} />
      </>
    );
  }

  const twist = sec.id === "twist";
  const cold = twist ? smooth((t - 45.8) / 6) : 0;
  const chill = twist ? smooth((t - 45.6) / 2.5) : 0;
  const exposure = twist ? lerp(0.66, 0.42, smooth((t - 45.8) / 4)) : 0.66;
  const fogColor = "#" + new THREE.Color("#efe3d2").lerp(new THREE.Color("#a9c3e3"), chill).getHexString();
  const keyColor = "#" + new THREE.Color("#fff1dc").lerp(new THREE.Color("#cfe2ff"), chill).getHexString();
  const shadowSize = d * TANH * 2.4;
  const target: V3 = [cam.look[0], 0, FIG_Z];
  const rw = rulerWidth(H);

  const showCounter = sec.id === "hook" || sec.id === "counter" || sec.id === "table";
  const showTable = sec.id === "table" || sec.id === "cat";
  const coin = coinPos(t);
  const banner = sec.id === "phone" ? smooth((t - 28.5) / 0.25) : 0;
  const breathK = twist && t >= 46.2 ? ((t - 46.2) % 1.4) / 1.15 : 0;

  return (
    <>
      <Exposure value={exposure} />
      <CameraRig cam={cam} />
      <IndoorEnv intensity={0.5 * (1 - chill * 0.3)} />
      <Room fogDensity={0.24 / d} fogColor={fogColor} />
      <KeyLight target={target} size={shadowSize} color={keyColor} intensity={2.6 * (1 - chill * 0.25)} />
      <Fill h={Math.max(0.03, H)} cold={chill} />

      <Ruler position={rulerPos(t, H)} marker={H} feet={6} width={rw} depth={rw * 0.25} markerOpacity={twist && t > 46 ? 0.35 : 1} />

      {showCounter && <KitchenCounter x0={COUNTER_X0} />}
      {showTable && <DiningTable position={TABLE_POS} />}

      {sec.id === "cat" && (
        <Cat
          position={CAT_POS}
          rotation={-0.8}
          headYaw={lerp(0.2, -0.25, smooth((t - 19.4) / 0.6))}
          headTilt={0.35 * smooth((t - 21.6) / 0.5) * (1 - 0.6 * smooth((t - 23) / 0.3))}
          paw={bump(t, 22.85, 24.3, 0.22, 0.5)}
          blink={Math.max(1 - Math.abs(t - 20.6) / 0.25, 0) * 0.9}
          tailPhase={t * 2.2}
        />
      )}

      {sec.id === "phone" && (
        <>
          <Phone position={PHONE_POS} rotation={-0.35} banner={banner} />
          <pointLight position={[PHONE_POS[0] - 0.01, 0.08, PHONE_POS[2] + 0.06]} intensity={0.04 + banner * 0.04} distance={0.5} color="#ff8fc0" />
        </>
      )}

      {(sec.id === "coin" || twist) && (
        <>
          <Coin position={coin} roll={coinRem(t) / COIN_R} />
          <Crumbs center={[WALK_X - 0.012, 0, FIG_Z - 0.045]} spread={0.032} size={0.0045} />
        </>
      )}

      {twist && (
        <>
          <mesh position={[px, 0.0004 * H, FIG_Z]} rotation={[-Math.PI / 2, 0, 0]} scale={H * (0.4 + 2.2 * cold)}>
            <circleGeometry args={[1, 48]} />
            <meshStandardMaterial map={frostTex()} transparent opacity={0.85 * chill} depthWrite={false} roughness={0.2} />
          </mesh>
          <Snow t={t} center={[px, 0, FIG_Z]} size={H} amount={chill} />
          {breathK > 0 && breathK < 1 && (
            <group position={[px + 0.02 * H, 0.5 * H, FIG_Z + 0.3 * H]} scale={H * 0.22}>
              <DustPuff k={breathK} count={8} spread={0.6} size={0.35} lift={0.4} color="#ffffff" opacity={0.45} seed={Math.floor((t - 46.2) / 1.4) + 4} />
            </group>
          )}
        </>
      )}

      <PipActor t={t} height={H} x={px} cold={cold} />
    </>
  );
};

/* ---------- callout labels projected from 3D anchors ---------- */
export type Callout = { key: string; x: number; y: number; label: string; sub: string; opacity: number; side: 1 | -1 };
const project = (p: V3, cam: Cam, w: number, h: number) => {
  const c = new THREE.PerspectiveCamera(cam.fov, w / h, 0.001, 9000);
  c.position.set(...cam.pos);
  c.lookAt(...cam.look);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(c);
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
};

export const calloutsAt = (t: number, w: number, h: number): Callout[] => {
  const sec = sectionAt(t);
  const cam = camAt(t);
  const out: Callout[] = [];
  const fade = (a: number, b: number) => smooth((t - a) / 0.4) * (1 - smooth((t - (b - 0.4)) / 0.4));
  const add = (key: string, p: V3, label: string, sub: string, opacity: number, side: 1 | -1 = 1) => {
    if (opacity <= 0.01) return;
    out.push({ key, ...project(p, cam, w, h), label, sub, opacity, side });
  };
  if (sec.id === "counter") add("counter", [0.42, COUNTER_M, COUNTER_FRONT_Z + 0.02], "Kitchen counter", "91 cm · 3′", fade(6.2, 11));
  if (sec.id === "table") add("table", [TABLE_POS[0] - 0.72, TABLE_M, TABLE_POS[2] + 0.45], "Dining table", "71 cm underneath", fade(11.5, 14.4), -1);
  if (sec.id === "cat") add("cat", [CAT_POS[0] + 0.02, CAT_M, CAT_POS[2]], "House cat", "about 30 cm sitting", fade(21.6, 25));
  if (sec.id === "phone") add("phone", [PHONE_POS[0] + 0.02, PHONE_M, PHONE_POS[2]], "Smartphone", "about 16 cm", fade(25.9, 28.4));
  if (sec.id === "coin") add("coin", [COIN_REST[0] + 0.004, COIN_M, COIN_REST[2]], "2p coin", "25.9 mm wide", fade(34.7, 40));
  return out;
};
