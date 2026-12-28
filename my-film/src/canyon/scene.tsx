import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Pip, PipPose, defaultPose } from "../hop/Pip";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { BOOP_AT, BREACH_AT, FULL, JUMP_AT, RIM, SPLASH_AT, bump, lerp, levelAt, sectionAt, smooth, win } from "./timeline";
import {
  Bubbles,
  Canyon,
  CliffFace,
  DAM_F,
  DAM_N,
  Dam,
  DiveWall,
  FishShadow,
  Hoover,
  Kayak,
  LightShafts,
  NearWater,
  Paddle,
  Ring,
  Skywalk,
  Snow,
  Splash,
  Sturgeon,
  Tower,
  V3,
  Water,
  cx,
  groundY,
  wallAt,
} from "./world";

export type Cam = { pos: V3; look: V3; fov: number; near?: number };
const cam = (pos: V3, look: V3, near = 0.05, fov = 35): Cam => ({ pos, look, fov, near });
const lerpCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((x, i) => lerp(x, b.pos[i], k)) as V3,
  look: a.look.map((x, i) => lerp(x, b.look[i], k)) as V3,
  fov: lerp(a.fov, b.fov, k),
  near: lerp(a.near ?? 0.05, b.near ?? 0.05, k),
});
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* ---------------- key places ---------------- */
const KZ = -2000;
export const K: V3 = [cx(KZ), FULL, KZ]; // where Pip floats
const SKY_Z = 600;
const SKY_X = wallAt(SKY_Z, 1, FULL) - 4; // east wall at the waterline
export const SKY_TIP: V3 = [SKY_X - 22, FULL + 3, SKY_Z];
const RIM_Z = -600;
const RIM_X = wallAt(RIM_Z, -1, RIM - 28); // west rim, where the cliff starts
const LEDGE_Y = groundY(RIM_X - 12, RIM_Z) + 0.6;
export const PIP_RIM: V3 = [RIM_X + 3.5, LEDGE_Y, RIM_Z]; // Pip on a rock ledge jutting over the drop
export const TOWER_AT: V3 = [cx(-900) + 60, groundY(cx(-900) + 60, -900), -900];
export const HOOVER_AT: V3 = [cx(DAM_N - 700), groundY(cx(DAM_N - 700), DAM_N - 700), DAM_N - 700];
export const VISHNU_AT: V3 = (() => {
  const z = 1500;
  const x = wallAt(z, 1, 150);
  return [x, 150, z];
})();

/* ---------------- Pip ---------------- */
const H = 1.2;
const S = H / 1.44;
const BLINKS = [1.9, 6.1, 23.0, 33.6, 37.0, 45.4, 48.8, 54.1, 57.6];
const blinkAt = (t: number) => Math.max(0, ...BLINKS.map((b) => 1 - Math.abs(t - b) / 0.09));
const breathe = (t: number) => 1 + 0.012 * Math.sin(t * 3.1);
type Act = { at: V3; spin: number; pose: Partial<PipPose>; lean?: [number, number]; held?: React.ReactNode; both?: React.ReactNode; rot?: V3 };
const PipAt: React.FC<Act & { t: number }> = ({ t, at, spin, pose, lean = [0, 0], held, both, rot }) => {
  const p: PipPose = { ...defaultPose, ...pose, spin, blink: Math.max(pose.blink ?? 0, blinkAt(t)) };
  return (
    <group position={at} rotation={rot ?? [lean[0], 0, lean[1]]}>
      <Pip pose={p} position={[0, 0.98 * S * p.squash * (1 - 0.2 * (p.tuck ?? 0)), 0]} scale={S} held={held} heldBoth={both} />
    </group>
  );
};

/* ---------------- the kayak's drift and bob ---------------- */
type Boat = { p: V3; yaw: number; roll: number; pitch: number };
export const boatAt = (t: number): Boat => {
  const sec = sectionAt(t).id;
  let rock = 0.03;
  if (sec === "sonar") rock = lerp(0.03, 0.16, smooth(win(t, 38.3, 39.6)));
  if (sec === "reveal") rock = 0.14 * (1 - smooth(win(t, 42, 44))) + 0.04;
  if (sec === "sturgeon") rock = 0.05 + 0.1 * bump(t, 46, 49.5, 1, 1);
  let x = K[0];
  let yaw = Math.PI / 2;
  let roll = rock * Math.sin(t * 2.3) + rock * 0.5 * Math.sin(t * 3.7);
  if (sec === "boop") {
    const push = smooth(win(t, BOOP_AT, BOOP_AT + 0.7));
    x -= push * 0.5;
    yaw += push * 0.5;
    roll += Math.exp(-Math.max(0, t - BOOP_AT) * 3) * (t > BOOP_AT ? 0.35 : 0) * Math.sin((t - BOOP_AT) * 9);
  }
  return { p: [x, FULL + 0.03 + 0.04 * Math.sin(t * 1.9), K[2]], yaw, roll, pitch: 0.03 * Math.sin(t * 1.4) };
};
const KayakRig: React.FC<{ t: number; act: Partial<PipPose>; stroke?: number }> = ({ t, act, stroke = 0 }) => {
  const b = boatAt(t);
  const p: PipPose = { ...defaultPose, tuck: 0.9, squash: breathe(t), ...act, spin: Math.PI, blink: Math.max(act.blink ?? 0, blinkAt(t)) };
  return (
    <group position={b.p} rotation={[0, b.yaw, 0]}>
      <group rotation={[b.roll, 0, b.pitch]}>
        <Kayak>
          {/* Pip sits in the cockpit, facing the bow (+x) */}
          <group position={[0, 0.02, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <Pip pose={p} position={[0, 0.98 * S * p.squash * (1 - 0.2 * (p.tuck ?? 0)), 0]} scale={S} heldBoth={<Paddle s={S} stroke={stroke} />} />
          </group>
        </Kayak>
      </group>
    </group>
  );
};

/* ---------------- the sturgeon's blocking ---------------- */
type FishState = { p: V3; heading: number; pitch: number; roll: number; swim: number; mouth: number } | null;
export const fishAt = (t: number): FishState => {
  const sec = sectionAt(t).id;
  if (sec === "reveal") {
    const up = smooth(win(t, BREACH_AT - 0.4, BREACH_AT + 0.6));
    const down = smooth(win(t, 43.0, 44.0));
    return { p: [K[0] + 4.6, FULL - 8.5 + 5.3 * up - 2.5 * down + 0.06 * Math.sin(t * 2), K[2] + 0.5], heading: Math.PI, pitch: 1.0 - 0.3 * down, roll: 0, swim: 0.2, mouth: 0.4 * bump(t, 41.5, 43, 0.3, 0.4) };
  }
  if (sec === "sturgeon") {
    const k = win(t, 44, 50);
    return { p: [K[0] + 2.4, FULL - 0.4, K[2] + lerp(6.5, -6.5, k)], heading: Math.PI / 2, pitch: 0, roll: 0.05, swim: 0.7, mouth: 0 };
  }
  if (sec === "boop") {
    const app = smooth(win(t, 50, BOOP_AT));
    const back = smooth(win(t, BOOP_AT + 0.4, 55));
    return { p: [K[0] + 0.55 + 6.6 + lerp(9, 0, app) + back * 2.5, FULL - 0.22 - back * 0.6, K[2] - 0.1], heading: Math.PI, pitch: 0.075 * (1 - back), roll: 0, swim: 0.5, mouth: bump(t, BOOP_AT - 0.45, BOOP_AT + 0.5, 0.2, 0.3) };
  }
  if (sec === "cta") return { p: [K[0] + 1.5, FULL - 0.45, K[2] + 2.6], heading: Math.PI / 2 + 0.08, pitch: 0, roll: 0, swim: 0.3, mouth: 0 };
  return null;
};

/* ---------------- Pip's acting ---------------- */
const skyPath = (k: number): V3 => {
  // along the north arm, then round the horseshoe to its tip (local -> world)
  let lx: number;
  let lz: number;
  if (k < 0.55) {
    lx = 10;
    lz = lerp(1, 12, k / 0.55);
  } else {
    const a = ((k - 0.55) / 0.45) * (Math.PI / 2);
    lx = 10 * Math.cos(a);
    lz = 12 + 10 * Math.sin(a);
  }
  return [SKY_X - lz, FULL + 3, SKY_Z + lx];
};
export const actAt = (t: number): Act | null => {
  const sec = sectionAt(t).id;
  if (sec === "scale") {
    const look = smooth(win(t, 3.6, 4.4));
    return { at: PIP_RIM, spin: Math.PI / 2 - 0.55, pose: { lookX: 0.3 * look, lookY: -0.5 * look, mouth: lerp(0.3, 0.75, look), squash: breathe(t), armsUp: 0.15 * look } };
  }
  if (sec === "skywalk") {
    if (t < JUMP_AT) {
      const k = smooth(win(t, 22.2, JUMP_AT));
      const p = skyPath(k);
      const p2 = skyPath(Math.min(1, k + 0.02));
      const run = k > 0 && k < 1;
      return { at: p, spin: Math.atan2(p2[0] - p[0], p2[2] - p[2]), pose: { pedal: run ? 1 : 0, phase: t * 50, flail: run ? 0.3 : 0, mouth: 0.8, squash: breathe(t) }, lean: [0, 0] };
    }
    const k = win(t, JUMP_AT, SPLASH_AT);
    const p0 = skyPath(1);
    const x = p0[0] - 5.5 * k;
    const y = p0[1] + 1.6 * Math.sin(Math.PI * Math.min(1, k * 1.3)) * (1 - k) - 3.6 * k * k;
    if (t > SPLASH_AT + 0.05) return null;
    return { at: [x, y, p0[2]], spin: -Math.PI / 2, pose: { tuck: 1, armsUp: 0, mouth: 0.95, squash: 0.9 }, rot: [0, 0, -k * 2.4] };
  }
  return null;
};

/* ---------------- camera ---------------- */
export const camAt = (t: number): Cam => {
  const sec = sectionAt(t).id;
  switch (sec) {
    case "hook": {
      const k = smooth(win(t, 0, 3));
      return lerpCam(cam(add(K, [1.5, 24, 22]), add(K, [0, 0, -2]), 0.5), cam(add(K, [1.2, 21, 19]), add(K, [0, 0, -2]), 0.5), k);
    }
    case "scale": {
      const k = smooth(win(t, 3, 8));
      const P = PIP_RIM;
      return lerpCam(cam(add(P, [-5.5, 4.3, 1.5]), [TOWER_AT[0], 680, TOWER_AT[2]], 0.5, 50), cam(add(P, [-6.5, 4.8, 1.3]), [TOWER_AT[0], 640, TOWER_AT[2]], 0.5, 50), k);
    }
    case "dams": {
      const k = smooth(win(t, 8, 12));
      return lerpCam(cam([cx(DAM_N) + 2600, 6500, DAM_N + 9000], [cx(800), 300, 800], 20), cam([cx(DAM_N) + 2300, 6000, DAM_N + 8200], [cx(600), 300, 600], 20), k);
    }
    case "fill":
      return lerpCam(cam([cx(4300) + 1100, 2700, 4600], [cx(-3200), 600, -3200], 5), cam([cx(4100) + 1000, 2600, 4300], [cx(-3200), 900, -3200], 5), smooth(win(t, 12, 18)));
    case "volume":
      return lerpCam(cam([cx(4100) + 1000, 2600, 4300], [cx(-3200), 900, -3200], 5), cam([cx(3900) + 900, 2500, 4000], [cx(-3200), 900, -3200], 5), smooth(win(t, 18, 22)));
    case "skywalk": {
      const a = cam(add(SKY_TIP, [-17, 2.2, -2]), add(SKY_TIP, [2, 1.0, 3.5]), 0.2, 45);
      const b = cam(add(SKY_TIP, [-14, 1.6, -3]), add(SKY_TIP, [0, 0.6, 1.2]), 0.2, 45);
      const c2 = cam(add(SKY_TIP, [-15, 2.6, -3.5]), add(SKY_TIP, [-5.5, -2.6, 0]), 0.2, 45);
      if (t < JUMP_AT) return lerpCam(a, b, smooth(win(t, 22, JUMP_AT)));
      return lerpCam(b, c2, smooth(win(t, JUMP_AT, SPLASH_AT + 0.3)));
    }
    case "dive": {
      // underwater, local coords around the dive wall (see DiveScene)
      const k = smooth(win(t, 27.6, 31.8));
      const y = lerp(FULL - 4, 70, k * k);
      if (t < 27.0) return cam([0, FULL - 5, 6], [1.0, FULL, -4]);
      const tilt = smooth(win(t, 27.0, 27.9));
      return cam([0, y, 6], [lerp(1.0, 0.5, tilt), lerp(FULL, y - 9, tilt), lerp(-4, -16, tilt)]);
    }
    case "sonar": {
      const k = smooth(win(t, 32, 40));
      return lerpCam(cam(add(K, [1.3, 1.25, -5.6]), add(K, [0, 0.55, 0])), cam(add(K, [0.9, 1.0, -4.2]), add(K, [0, 0.5, 0])), k);
    }
    case "reveal": {
      const k = smooth(win(t, 40, 44));
      return lerpCam(cam(add(K, [1.3, 0.9, -9.5]), add(K, [1.3, 1.5, 0]), 0.05, 40), cam(add(K, [1.5, 0.8, -10.5]), add(K, [1.5, 1.6, 0]), 0.05, 40), k);
    }
    case "sturgeon": {
      const k = smooth(win(t, 44, 50));
      return lerpCam(cam(add(K, [1.3, 14.5, 4.2]), add(K, [1.3, 0, -0.6]), 0.3, 42), cam(add(K, [1.2, 15.5, 4.0]), add(K, [1.2, 0, -1.0]), 0.3, 42), k);
    }
    case "boop": {
      const k = smooth(win(t, 50, 55));
      return lerpCam(cam(add(K, [1.2, 1.1, -9]), add(K, [1.2, 0.6, 0]), 0.05, 40), cam(add(K, [0.7, 1.0, -8.4]), add(K, [0.7, 0.6, 0]), 0.05, 40), k);
    }
    case "cta":
    default: {
      const k = smooth(win(t, 55, 60));
      return lerpCam(cam(add(K, [-9, 4.8, -8]), add(K, [1.2, 1.8, 1]), 0.05, 40), cam(add(K, [-8.2, 4.4, -7.2]), add(K, [1.2, 1.8, 1]), 0.05, 40), k);
    }
  }
};

/* ---------------- R3F helpers ---------------- */
const CameraRig: React.FC<{ c: Cam; shake?: V3 }> = ({ c, shake = [0, 0, 0] }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(c.pos[0] + shake[0], c.pos[1] + shake[1], c.pos[2] + shake[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(c.look[0] + shake[0], c.look[1] + shake[1], c.look[2]);
    camera.fov = c.fov;
    camera.near = c.near ?? 0.05;
    camera.far = 90000;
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
const Fog: React.FC<{ color: string; density: number }> = ({ color, density }) => {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    scene.fog = new THREE.FogExp2(color, density);
    return () => {
      scene.fog = null;
    };
  }, [scene, color, density]);
  return null;
};
const Sun: React.FC<{ target: V3; dir: V3; size: number; dist: number; color: string; intensity: number }> = ({ target, dir, size, dist, color, intensity }) => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight(color, intensity);
    l.castShadow = true;
    l.shadow.mapSize.set(4096, 4096);
    l.shadow.radius = 3;
    return l;
  }, []);
  useLayoutEffect(() => {
    const d = new THREE.Vector3(...dir).normalize().multiplyScalar(dist);
    light.color.set(color);
    light.intensity = intensity;
    light.position.set(target[0] + d.x, target[1] + d.y, target[2] + d.z);
    light.target.position.set(...target);
    light.target.updateMatrixWorld();
    light.shadow.bias = -0.0004 * (dist > 1000 ? 0.3 : 1);
    light.shadow.normalBias = size > 1000 ? 8 : 0.04;
    const c = light.shadow.camera;
    c.left = -size;
    c.right = size;
    c.top = size;
    c.bottom = -size;
    c.near = dist * 0.02;
    c.far = dist * 2.5;
    c.updateProjectionMatrix();
  });
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
};

/** Physical sky that follows the camera (the set is km wide), plus image lighting.
 *  The scene's own environment stays dim (so the sun casts readable shadows); water gets
 *  a full-strength sky reflection through its own envMap. */
const CanyonSky: React.FC<{ sun: V3; turbidity: number; rayleigh: number; center: V3; envIntensity: number }> = ({ sun, turbidity, rayleigh, center, envIntensity }) => {
  const { gl, scene } = useThree();
  const [sx, sy, sz] = sun;
  const make = () => {
    const sky = new Sky();
    sky.scale.setScalar(4000);
    const u = sky.material.uniforms;
    u.turbidity.value = turbidity;
    u.rayleigh.value = rayleigh;
    u.mieCoefficient.value = 0.0025;
    u.mieDirectionalG.value = 0.8;
    u.sunPosition.value.set(sx, sy, sz).normalize();
    return sky;
  };
  const sky = useMemo(make, [sx, sy, sz, turbidity, rayleigh]);
  const env = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envScene = new THREE.Scene();
    envScene.add(make());
    const rt = pmrem.fromScene(envScene, 0, 1, 5000);
    pmrem.dispose();
    return rt;
  }, [gl, sx, sy, sz, turbidity, rayleigh]);
  useLayoutEffect(() => {
    scene.environment = env.texture;
    scene.environmentIntensity = envIntensity;
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
      if (o.userData.reflect && m && m.envMap !== env.texture) {
        m.envMap = env.texture;
        m.needsUpdate = true;
      }
    });
  });
  useLayoutEffect(
    () => () => {
      scene.environment = null;
      env.dispose();
      sky.material.dispose();
    },
    [env, sky, scene],
  );
  return <primitive object={sky} position={center} />;
};

/* ---------------- the scenes ---------------- */
const SUN_DIR: V3 = [-0.75, 0.52, 0.32]; // afternoon, from the west: lights the east walls
const SUNSET_DIR: V3 = [-0.9, 0.14, 0.35];
const NEAR_SUN: V3 = [-0.5, 0.62, -0.6]; // close-ups: from behind the camera's side, rakes the cliff

const DiveScene: React.FC<{ t: number; c: Cam }> = ({ t, c }) => {
  const depth = FULL - c.pos[1];
  const k = Math.min(1, depth / 900);
  const fogC = new THREE.Color("#1d6873").lerp(new THREE.Color("#020a0e"), Math.pow(k, 0.55));
  const hex = `#${fogC.getHexString()}`;
  return (
    <>
      <Exposure value={0.9} />
      <color attach="background" args={[hex]} />
      <Fog color={hex} density={0.014} />
      <CameraRig c={c} />
      <ambientLight intensity={lerp(0.9, 0.08, k)} color="#9fe0e8" />
      <directionalLight position={[c.pos[0] + 30, c.pos[1] + 40, c.pos[2] + 6]} intensity={lerp(2.6, 0, Math.min(1, depth / 420))} color="#c9f4ff" />
      <DiveWall position={[0, 0, -19]} rotY={0} />
      {/* the surface seen from below */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, FULL, 0]}>
        <planeGeometry args={[600, 600]} />
        <meshBasicMaterial color="#6cc9d4" transparent opacity={0.85} side={THREE.DoubleSide} fog={false} />
      </mesh>
      {/* Pip bobbing at the surface after the cannonball */}
      {t < 28.2 && <PipAt t={t} at={[1.2, FULL - 0.75, -4]} spin={0.4} pose={{ pedal: 1, phase: t * 20, flail: 0.6, armsUp: 0.4, mouth: 0.6, squash: 1 }} />}
      <LightShafts center={[0, 0, -6]} level={FULL} opacity={1 - Math.min(1, depth / 160)} t={t} />
      <Snow center={c.pos} t={t} opacity={0.5} />
    </>
  );
};

export const CanyonScene: React.FC<{ t: number }> = ({ t }) => {
  const sec = sectionAt(t).id;
  const c = camAt(t);
  if (sec === "dive") return <DiveScene t={t} c={c} />;

  const level = levelAt(t);
  const wide = sec === "scale" || sec === "dams" || sec === "fill" || sec === "volume";
  const sunset = sec === "cta";
  const near = !wide;
  const sunDir = sunset ? SUNSET_DIR : near && sec !== "hook" ? NEAR_SUN : SUN_DIR;
  const a = actAt(t);
  const f = fishAt(t);
  const target: V3 = sec === "skywalk" ? SKY_TIP : near ? K : sec === "scale" ? [PIP_RIM[0] + 2500, 800, PIP_RIM[2]] : [cx(-2000), 800, -2000];
  const damRise = (z: number) => (sec === "dams" ? smooth(win(t, z === DAM_F ? 8.3 : 8.9, z === DAM_F ? 9.4 : 10.0)) : sec === "scale" ? 0 : 1);
  return (
    <>
      <Exposure value={sunset ? 0.85 : near && sec !== "hook" ? 0.55 : 0.62} />
      <Fog color={sunset ? "#e7a77a" : "#cdd6dc"} density={wide ? 0.000045 : 0.00006} />
      <CameraRig c={c} />
      <CanyonSky sun={sunDir} turbidity={sunset ? 9 : 2.2} rayleigh={sunset ? 3 : 2.4} envIntensity={sunset ? 0.08 : 0.05} center={c.pos} />
      <Sun target={target} dir={sunDir} size={wide ? 9000 : sec === "skywalk" ? 60 : 30} dist={wide ? 30000 : 400} color={sunset ? "#ff9e5e" : "#ffe2bd"} intensity={sunset ? 3.4 : 3.2} />
      <hemisphereLight args={[sunset ? "#ffb88a" : "#bcd4ff", "#8a5a40", sunset ? 1.4 : 1.0]} />
      <Canyon />
      <Water level={level} t={t} opacity={near ? 0.9 : 1} />
      {near && <NearWater level={level} t={t} at={sec === "skywalk" ? SKY_TIP : K} />}
      {(sec === "dams" || sec === "fill" || sec === "volume") && (
        <>
          {damRise(DAM_N) > 0 && <Dam z={DAM_N} facing={1} rise={damRise(DAM_N)} />}
          {damRise(DAM_F) > 0 && <Dam z={DAM_F} facing={-1} rise={damRise(DAM_F)} />}
        </>
      )}
      {sec === "dams" && <Hoover position={HOOVER_AT} facing={0} />}
      {sec === "scale" && (
        <>
          <Tower position={TOWER_AT} />
          <Tower position={[TOWER_AT[0], TOWER_AT[1] + 828, TOWER_AT[2]]} />
          {/* a slab of rim rock for Pip to stand on */}
          <mesh position={[RIM_X - 4, LEDGE_Y - 3, RIM_Z]} receiveShadow castShadow>
            <boxGeometry args={[18, 6, 9]} />
            <meshStandardMaterial color="#c4ab84" roughness={1} />
          </mesh>
        </>
      )}
      {sec === "skywalk" && (
        <>
          <CliffFace position={[SKY_X + 1, 0, SKY_Z]} rotY={-Math.PI / 2} />
          <Skywalk position={[SKY_X, FULL + 3, SKY_Z]} rotY={-Math.PI / 2} />
          <Splash position={[SKY_TIP[0] - 5.5, FULL, SKY_Z]} k={t - SPLASH_AT} size={1.8} />
        </>
      )}
      {a && <PipAt t={t} {...a} />}
      {sec === "hook" && (
        <>
          <KayakRig t={t} act={{ lookY: -0.6, lookX: 0.2 * smooth(win(t, 1.0, 1.6)), mouth: lerp(0.3, 0.8, smooth(win(t, 1.2, 1.8))) }} stroke={0.3 * Math.sin(t * 2)} />
          <FishShadow position={[K[0] + 1.3, FULL + 0.03, lerp(K[2] - 17, K[2] + 13, win(t, 0, 3))]} heading={-Math.PI / 2 + 0.05} opacity={0.55} />
        </>
      )}
      {sec === "sonar" && (
        <>
          <KayakRig
            t={t}
            stroke={t < 34 ? Math.sin(t * 3.2) * 0.6 : 0}
            act={{ lookY: t > 34 ? -0.55 : 0, lookX: t > 37 ? 0.5 * Math.sin(t * 2.2) : 0, mouth: t > 38.3 ? 0.85 : 0.3, clasp: t > 38.3 ? 0.4 : 0, tilt: t > 36 ? 0.08 : 0 }}
          />
          <Bubbles position={[K[0] + 1.8, FULL, K[2] - 0.8]} t={t} amount={smooth(win(t, 36.8, 38.5))} spread={2.5} />
          {[37.2, 38.0, 38.8, 39.4].map((r, i) => (
            <Ring key={i} k={t - r} r0={0.4} speed={1.6} position={[K[0] + 1.8, FULL + 0.03, K[2] - 0.8]} />
          ))}
        </>
      )}
      {(sec === "reveal" || sec === "sturgeon" || sec === "boop" || sec === "cta") && (
        <KayakRig
          t={t}
          act={
            sec === "reveal"
              ? { spread: smooth(win(t, BREACH_AT + 0.1, BREACH_AT + 0.4)), mouth: 0.95, lookX: 0.6, lookY: 0.4, armsUp: 0.3 }
              : sec === "sturgeon"
                ? { lookX: 0.5, lookY: -0.3, mouth: 0.7, spread: 0.3 }
                : sec === "boop"
                  ? { flail: t > BOOP_AT ? 1 : 0, phase: t * 40, armsUp: t > BOOP_AT ? 0.5 : 0, lookX: 0.6, mouth: t > BOOP_AT ? 0.95 : 0.5 }
                  : { wave: smooth(win(t, 57.2, 57.6)), wavePhase: Math.sin(t * 9) * 1.2 + 1, mouth: 0.6, lookX: 0.4 }
          }
        />
      )}
      {f && <Sturgeon position={f.p} heading={f.heading} pitch={f.pitch} roll={f.roll} pose={{ t, swim: f.swim, mouth: f.mouth }} />}
      {sec === "reveal" && <Splash position={[K[0] + 2.6, FULL, K[2] + 0.5]} k={t - BREACH_AT} size={1.5} seed={5} />}
      {sec === "reveal" && <Ring k={t - BREACH_AT - 0.3} r0={1.2} speed={2} position={[K[0] + 2.8, FULL + 0.03, K[2] + 0.5]} />}
      {sec === "boop" && <Splash position={[K[0] + 0.6, FULL, K[2]]} k={t - BOOP_AT} size={0.7} seed={8} />}
      {sec === "sturgeon" && [0, 0.8].map((o) => <Ring key={o} k={(t - 44 + o) % 1.6} r0={1.0} speed={1.4} position={[f ? f.p[0] : K[0], FULL + 0.03, f ? f.p[2] - 6.4 : K[2]]} />)}
    </>
  );
};

export const project = (p: V3, c: Cam, w: number, h: number) => {
  const pc = new THREE.PerspectiveCamera(c.fov, w / h, 0.05, 90000);
  pc.position.set(...c.pos);
  pc.lookAt(...c.look);
  pc.updateMatrixWorld();
  pc.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(pc);
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, behind: v.z > 1 };
};
