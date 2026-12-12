import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Pip, PipFx, PipPose, defaultPose } from "../hop/Pip";
import { DustPuff, SkyDome, Stars } from "../hop/props";
import { fbm3 } from "../hop/textures";
import {
  Anchor,
  Boat,
  Chain,
  Coast,
  DECK,
  DeepSlope,
  Diagram,
  Fish,
  FishBones,
  GlowMoon,
  Pier,
  Planet,
  Plug,
  Quay,
  SaltFlat,
  Seabed,
  ShelfEdge,
  Signpost,
  Towel,
  TRENCH_FLOOR,
  TrenchRim,
  Water,
  Whirlpool,
  Wreck,
  coastY,
  edgeY,
  rimY,
  slopeY,
} from "./objects";
import { bump, depthAt, lerp, sectionAt, smooth, win } from "./timeline";

type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number };

const FOV = 35;
const TANH = Math.tan(((FOV / 2) * Math.PI) / 180);
const ASPECT = 1080 / 1920;

/* ---------- Pip ---------- */
const H = 1.2;
const S = H / 1.44;

/* ---------- framing ---------- */
const frameCam = (o: { S: number; W?: number; xc: number; y0?: number; z?: number; yaw?: number; zoom?: number; lift?: number; lookUp?: number }): Cam => {
  const { S: s, W = 0, xc, y0 = 0, z = 0, yaw = 0, zoom = 1, lift = 0, lookUp = 0 } = o;
  const d = Math.max(s / (1.04 * TANH), W / (1.7 * TANH * ASPECT)) * zoom;
  const yc = 0.44 * d * TANH;
  return { pos: [xc + Math.sin(yaw) * d, y0 + yc + lift * s, Math.cos(yaw) * d + z], look: [xc, y0 + yc + lookUp * s, z], fov: FOV };
};
const lerpCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)) as V3,
  look: a.look.map((v, i) => lerp(v, b.look[i], k)) as V3,
  fov: lerp(a.fov, b.fov, k),
});
const cam = (pos: V3, look: V3, fov = FOV): Cam => ({ pos, look, fov });

/* ---------- set positions ---------- */
const PIER_END = -26.6; // z of the last plank
const HOOK_PIP: V3 = [0, DECK, PIER_END + 0.9];
const PLUG_SEAT: V3 = [0.2, coastY(0.2, PIER_END - 1.6) + 0.2, PIER_END - 1.6];
const PLUG_LAND: V3 = [0.45, DECK + 0.29, PIER_END + 2.6];
const POP_AT = 1.72;
const LAND_AT = 2.32;
const BEACH_X = 12;
const BEACH_PIP: V3 = [BEACH_X, coastY(BEACH_X, 0.6), 0.6];
const HARB_X = 44;
const HARB_PIP: V3 = [HARB_X, coastY(HARB_X, -7), -7];
const GRAB_AT = 9.3;
const THROW_AT = 11.55;
const seabedY = (x: number, z: number) => fbm3(x * 0.03, 2.2, z * 0.03, 4) * 2.2 + Math.max(0, -z - 60) * 0.02;
const walkX = (t: number) => lerp(-5, 8.5, win(t, 13, 20));
const EDGE_Z = -5.95;
const PEBBLE_AT = 23.1;
const deepX = (t: number) => lerp(-2, 14, smooth(win(t, 26, 31)));
const WRECK_ROT: V3 = [0.03, Math.PI - 0.62, 0.09];
// bow tip lands at about (17, -11): local +x points along (cos, -sin) of the yaw
const WRECK_POS: V3 = [21 - 24 * Math.cos(Math.PI - 0.62), -11, -15 + 24 * Math.sin(Math.PI - 0.62)];
const RIM_PIP: V3 = [0, rimY(0, -3.75), -3.75];

/* ---------- camera ---------- */
export const camAt = (t: number): Cam => {
  const sec = sectionAt(t).id;
  switch (sec) {
    case "hook": {
      const a = cam([1.6, 3.2, PIER_END - 8.5], [0.1, 1.85, PIER_END]);
      const b = cam([2.0, 3.5, PIER_END - 9.6], [0.1, 1.75, PIER_END - 0.4]);
      return lerpCam(a, b, smooth(win(t, 0, 3)));
    }
    case "scale": {
      const k = smooth(win(t, 3, 8));
      return frameCam({ S: lerp(2.5, 2.9, k), xc: BEACH_X - 0.7, y0: BEACH_PIP[1], z: BEACH_PIP[2], yaw: lerp(0.3, 0.18, k), lookUp: -0.12 });
    }
    case "harbour": {
      const a = cam([HARB_X - 1.6, 2.4, 0.2], [HARB_X + 0.9, -0.9, -13]);
      const b = cam([HARB_X - 1.2, 2.1, -0.8], [HARB_X + 1.0, -0.9, -13]);
      return lerpCam(a, b, smooth(win(t, 8, 13)));
    }
    case "walk": {
      const x = walkX(t);
      return frameCam({ S: 2.7, xc: x + 0.4, y0: seabedY(x, 0), yaw: lerp(0.35, 0.2, win(t, 13, 20)), lookUp: 0.05 });
    }
    case "edge": {
      if (t < 22.6) {
        const z = actAt(t).at[2];
        return cam([0.55, 2.7, z + 6.6], [-0.1, -1.0, z - 8]);
      }
      // hard cut to a side-on profile: the shelf, the lip, and the drop falling away to the right
      const k = smooth(win(t, 22.6, 26));
      return cam([lerp(12, 12.8, k), 1.2, EDGE_Z - 0.4], [0, lerp(-0.1, -0.4, k), EDGE_Z - 0.35]);
    }
    case "deep": {
      const x = deepX(t);
      const y = slopeY(x, 0);
      if (t < 29.4) return cam([x - 4.6, y + 2.3, 6.8], [x + 2.2, y - 0.2, -2]);
      const k = smooth(win(t, 29.4, 33));
      return cam([lerp(5.6, 6.2, k), slopeY(6, 16) + lerp(1.0, 1.15, k), lerp(16.8, 15.6, k)], [lerp(19, 19.8, k), lerp(-3.0, -1.6, k), -10.7]);
    }
    case "rim": {
      const k = smooth(win(t, 33, 35.5));
      return cam([lerp(1.0, 0.8, k), RIM_PIP[1] - lerp(0.2, 0.6, k), RIM_PIP[2] - lerp(6.8, 5.8, k)], [0, RIM_PIP[1] + 0.85, RIM_PIP[2]]);
    }
    case "diagram": {
      const k = smooth(win(t, 35.5, 40));
      return cam([lerp(5.0, 3.0, k), -6.8, lerp(30, 29, k)], [0, -7.2, -1]);
    }
    case "space": {
      const k = smooth(win(t, 40, 45));
      return cam([lerp(-6, 0, k), lerp(4, 2, k), lerp(40, 33, k)], [0, 0, 0]);
    }
    case "desert": {
      const k = smooth(win(t, 45, 53));
      return frameCam({ S: lerp(1.5, 1.05, k), xc: 0, yaw: lerp(0.4, 0.15, k), lookUp: 0.05 });
    }
    case "mars": {
      if (t < 55) {
        const k = smooth(win(t, 53, 55));
        return cam([0, lerp(2, 1, k), lerp(33, 42, k)], [0, 0, 0]);
      }
      const k = smooth(win(t, 55, 57));
      return cam([0, 1, lerp(40, 31, k)], [0, 0, 0]);
    }
    case "cta":
    default:
      return frameCam({ S: 1.5, xc: 0, yaw: 0.08, lookUp: 0.12 });
  }
};

/* ---------- R3F helpers ---------- */
const CameraRig: React.FC<{ c: Cam; shake?: V3 }> = ({ c, shake = [0, 0, 0] }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(c.pos[0] + shake[0], c.pos[1] + shake[1], c.pos[2] + shake[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(c.look[0] + shake[0], c.look[1] + shake[1], c.look[2]);
    camera.fov = c.fov;
    camera.near = 0.05;
    camera.far = 4000;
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
const Key: React.FC<{ target: V3; dir: V3; size: number; color: string; intensity: number; far?: number }> = ({ target, dir, size, color, intensity, far = 80 }) => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight(color, intensity);
    l.castShadow = true;
    l.shadow.mapSize.set(4096, 4096);
    l.shadow.radius = 3;
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.03;
    return l;
  }, []);
  useLayoutEffect(() => {
    light.color.set(color);
    light.intensity = intensity;
    light.position.set(target[0] + dir[0], target[1] + dir[1], target[2] + dir[2]);
    light.target.position.set(...target);
    light.target.updateMatrixWorld();
    const c = light.shadow.camera;
    c.left = -size;
    c.right = size;
    c.top = size;
    c.bottom = -size;
    c.near = 0.5;
    c.far = far;
    c.updateProjectionMatrix();
  });
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
};
const Fog: React.FC<{ color: string; near: number; far: number }> = ({ color, near, far }) => {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    scene.fog = new THREE.Fog(color, near, far);
    return () => {
      scene.fog = null;
    };
  }, [scene, color, near, far]);
  return null;
};

/* ---------- Pip ---------- */
const BLINKS = [2.6, 6.4, 10.4, 15.2, 18.6, 21.4, 27.6, 31.8, 34.6, 46.4, 49.2, 58.4];
const blinkAt = (t: number) => Math.max(0, ...BLINKS.map((b) => 1 - Math.abs(t - b) / 0.09));
type Act = { at: V3; spin: number; pose: Partial<PipPose>; lean?: [number, number]; sc?: number; fx?: PipFx; held?: React.ReactNode };
const PipAt: React.FC<Act & { t: number }> = ({ t, at, spin, pose, lean = [0, 0], sc = 1, fx, held }) => {
  const p: PipPose = { ...defaultPose, ...pose, spin, blink: Math.max(pose.blink ?? 0, blinkAt(t)) };
  const s = S * sc;
  return (
    <group position={at} rotation={[lean[0], 0, lean[1]]}>
      <Pip pose={p} position={[0, 0.98 * s * p.squash * (1 - 0.2 * (p.tuck ?? 0)), 0]} scale={s} fx={fx} held={held} />
    </group>
  );
};
const walkPose = (t: number, rate = 23): Partial<PipPose> => ({
  pedal: 1,
  phase: t * rate,
  squash: 1 + 0.03 * Math.sin(t * rate * 0.55 * 2),
  flail: 0.12,
});
const breathe = (t: number) => 1 + 0.012 * Math.sin(t * 3.1);

export const actAt = (t: number): Act => {
  const sec = sectionAt(t).id;
  switch (sec) {
    case "hook": {
      // two tugs, then the big yank. The plug pops and Pip lands on his bum.
      const tug = bump(t, 0.5, 0.9, 0.12, 0.2) * 0.12 + bump(t, 1.0, 1.4, 0.12, 0.2) * 0.14;
      const yank = smooth(win(t, 1.5, 1.72));
      const fall = smooth(win(t, POP_AT, POP_AT + 0.25));
      const lean = tug + yank * 0.32 - fall * 0.12;
      return {
        at: [HOOK_PIP[0], HOOK_PIP[1], HOOK_PIP[2] + fall * 0.35],
        spin: Math.PI + 0.25 * fall,
        lean: [lean, 0],
        pose: {
          clasp: 1 - fall,
          tuck: fall * 0.85 + yank * 0.15,
          squash: 1 - 0.08 * fall + 0.04 * Math.sin(t * 9) * fall * (1 - smooth(win(t, 2.2, 2.6))),
          mouth: lerp(0.25, 0.95, Math.max(yank * 0.6, fall)),
          lookY: lerp(-0.4, 0.5, fall),
          lookX: fall * 0.3,
          spread: fall * 0.6,
          armsUp: smooth(win(t, LAND_AT, LAND_AT + 0.15)) * 0.25,
        },
      };
    }
    case "scale": {
      // the beach towel gets dragged out to sea; Pip grabs after it, then turns to us
      const reach = bump(t, 3.5, 5.3, 0.25, 0.5);
      const turn = smooth(win(t, 5.6, 6.2));
      return {
        at: [BEACH_PIP[0] - reach * 0.35, BEACH_PIP[1], BEACH_PIP[2] - reach * 0.3],
        spin: lerp(Math.PI + 0.55, 0.45, turn),
        lean: [-reach * 0.32, 0],
        pose: {
          spread: reach * 0.5,
          armsUp: reach * 0.35,
          mouth: lerp(0.3, 0.95, Math.max(reach, turn)),
          lookY: turn * 0.1,
          lookX: -0.2 * turn,
          squash: breathe(t),
          tilt: turn * 0.06 * Math.sin(t * 2.4),
        },
      };
    }
    case "harbour": {
      const grab = bump(t, GRAB_AT - 0.45, GRAB_AT + 0.4, 0.3, 0.3);
      const holding = t > GRAB_AT && t < THROW_AT;
      const wind = bump(t, THROW_AT - 0.45, THROW_AT + 0.1, 0.3, 0.1);
      const shrug = bump(t, 12.0, 13.0, 0.2, 0.3);
      return {
        at: HARB_PIP,
        spin: lerp(0.7, 0.35, smooth(win(t, 8, 9))),
        lean: [0, 0],
        pose: {
          tuck: grab * 0.75,
          squash: breathe(t) - grab * 0.04,
          wave: holding ? 0.35 + wind * 0.6 : 0,
          wavePhase: holding ? 1.2 - wind * 2 : 0,
          lookX: holding ? -0.55 : 0.1,
          lookY: holding ? -0.15 : -0.35 + smooth(win(t, 11.7, 12)) * 0.4,
          mouth: holding ? 0.2 + 0.6 * bump(t, 10.4, 11.2, 0.1, 0.2) : 0.45,
          spread: shrug * 0.7,
          tilt: shrug * 0.12,
        },
        held: holding ? <Fish position={[0, -0.02, 0.05]} rotation={[0, Math.PI / 2, -0.8]} flop={Math.sin(t * 23) * 0.5} s={1.5} /> : undefined,
      };
    }
    case "walk": {
      const x = walkX(t);
      return { at: [x, seabedY(x, 0), 0], spin: 1.15, pose: { ...walkPose(t), lookX: -0.2, mouth: 0.35, lookY: 0.05 } };
    }
    case "edge": {
      const k = win(t, 20, 22.5);
      const z = lerp(1.2, EDGE_Z + 0.4, k);
      const walking = t < 22.5;
      const peek = smooth(win(t, 22.6, 23.0)) * (1 - smooth(win(t, 25.2, 25.6)) * 0.6);
      const turn = smooth(win(t, 25.0, 25.6));
      return {
        at: [0, edgeY(0, z), z],
        spin: lerp(Math.PI, 0.6, turn),
        lean: [-peek * 0.3 * (1 - turn), 0],
        pose: walking
          ? { ...walkPose(t, 20) }
          : { lookY: lerp(-0.7, 0.1, turn), mouth: lerp(0.3, 0.9, Math.max(peek * 0.6, turn)), squash: breathe(t), spread: turn * 0.25 },
      };
    }
    case "deep": {
      const x = deepX(t);
      const walking = t < 30.9;
      const salute = smooth(win(t, 31.1, 31.4)) * (1 - smooth(win(t, 32.6, 32.9)));
      const look = smooth(win(t, 29.6, 30.2));
      return {
        at: [x, slopeY(x, 0), 0],
        spin: walking ? lerp(1.3, 2.2, look) : lerp(2.2, 1.9, smooth(win(t, 30.9, 31.2))),
        pose: {
          ...(walking ? walkPose(t, 20) : { squash: breathe(t) }),
          lookY: look * 0.7,
          mouth: lerp(0.3, 0.85, look),
          wave: salute,
          wavePhase: 1.6,
        },
      };
    }
    case "rim": {
      const turn = smooth(win(t, 34.4, 35.0));
      return {
        at: RIM_PIP,
        spin: Math.PI + 0.15,
        lean: [-0.16 * (1 - turn), 0],
        pose: { lookY: lerp(-0.9, 0.1, turn), mouth: lerp(0.5, 0.12, turn), squash: breathe(t) - 0.03 * turn, tuck: 0.12 * (1 - turn), blink: turn > 0.95 && t < 35.15 ? 0 : 0 },
      };
    }
    case "desert": {
      // gasping in the heat, looking up for rain, then shrivelling up
      const sh = smooth(win(t, 48.5, 53));
      const gasp = Math.max(0, Math.sin(t * 6.2)) * (1 - sh * 0.5);
      const up = bump(t, 48.2, 50.8, 0.4, 0.4);
      return {
        at: [0, 0, 0],
        spin: lerp(0.3, 0.1, win(t, 45, 53)),
        pose: {
          mouth: 0.5 + gasp * 0.45,
          squash: 1 + 0.03 * gasp - sh * 0.1,
          lookY: up * 0.8 - sh * 0.2,
          blink: sh * 0.55,
          tuck: sh * 0.35,
          tilt: sh * 0.08,
          armsUp: -0.0,
          spread: (1 - sh) * 0.1,
        },
        sc: 1 - 0.15 * sh,
        fx: { xray: 0, stress: 0, crack: 0, shrivel: sh },
      };
    }
    case "cta":
    default: {
      return {
        at: [0, 0, 0],
        spin: 0.15,
        pose: { wave: smooth(win(t, 57.6, 58.0)) * 0.65, wavePhase: Math.sin(t * 4) * 1.2, mouth: 0.35, blink: 0.45, tuck: 0.3, squash: 0.92 },
        sc: 0.85,
        fx: { xray: 0, stress: 0, crack: 0, shrivel: 1 },
      };
    }
  }
};

/* ---------- small set pieces ---------- */
const NightSky: React.FC<{ spin?: number; moon?: V3 }> = ({ spin = 0, moon }) => (
  <>
    <SkyDome top="#081028" bottom="#2c4a7c" radius={3000} exponent={0.5} />
    <group rotation={[0.3, 0, spin]}>
      <Stars count={3000} radius={2800} opacity={0.9} seed={11} />
    </group>
    {moon && (
      <>
        <GlowMoon position={moon} radius={34} />
      </>
    )}
  </>
);
const Moonlight: React.FC<{ target: V3; size?: number; intensity?: number }> = ({ target, size = 14, intensity = 2.6 }) => (
  <>
    <Key target={target} dir={[-14, 18, -12]} size={size} color="#bcd4ff" intensity={intensity} />
    <hemisphereLight args={["#6f8fd0", "#2a2520", 0.55]} />
    <directionalLight position={[10, 6, 14]} intensity={0.55} color="#ffd2a0" />
  </>
);
const Town: React.FC = () => {
  const houses = useMemo(() => {
    const out = [];
    for (let i = 0; i < 18; i++) {
      const x = -40 + i * 5.4;
      out.push({ x, w: 4 + (i % 3), h: 3.5 + ((i * 7) % 5), lit: (i * 13) % 4 });
    }
    return out;
  }, []);
  return (
    <>
      {houses.map((h, i) => (
        <group key={i} position={[h.x, coastY(h.x, 22), 22 + (i % 2) * 2]}>
          <mesh position={[0, h.h / 2, 0]}>
            <boxGeometry args={[h.w, h.h, 4]} />
            <meshStandardMaterial color={["#d9c9b0", "#b8c6d6", "#e2d2c2", "#c4b49a"][i % 4]} roughness={0.9} />
          </mesh>
          <mesh position={[0, h.h + 0.8, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 0.7, 1]}>
            <coneGeometry args={[h.w * 0.75, 1.8, 4]} />
            <meshStandardMaterial color="#5a3a32" roughness={0.9} />
          </mesh>
          {[0, 1, 2].map((wi) =>
            (wi + h.lit) % 3 !== 0 ? (
              <mesh key={wi} position={[-h.w / 3 + (wi * h.w) / 3, h.h * 0.55, -2.02]} rotation={[0, Math.PI, 0]}>
                <planeGeometry args={[0.7, 0.9]} />
                <meshBasicMaterial color="#ffcf7a" toneMapped={false} />
              </mesh>
            ) : null,
          )}
        </group>
      ))}
    </>
  );
};

const plugAt = (t: number): { p: V3; r: V3 } => {
  if (t < POP_AT) return { p: [PLUG_SEAT[0], PLUG_SEAT[1] + Math.max(0, Math.sin(t * 20)) * 0.04 * bump(t, 0.5, 1.5, 0.1, 0.1), PLUG_SEAT[2]], r: [0, 0, 0] };
  if (t < LAND_AT) {
    const k = (t - POP_AT) / (LAND_AT - POP_AT);
    const p: V3 = [lerp(PLUG_SEAT[0], PLUG_LAND[0], k), lerp(PLUG_SEAT[1], PLUG_LAND[1], k) + Math.sin(Math.PI * k) * 3.8, lerp(PLUG_SEAT[2], PLUG_LAND[2], k)];
    return { p, r: [k * 7.5, 0, k * 1.2] };
  }
  const b = t - LAND_AT;
  const hop = Math.abs(Math.sin(b * 12)) * 0.25 * Math.exp(-b * 6);
  return { p: [PLUG_LAND[0], PLUG_LAND[1] + hop, PLUG_LAND[2]], r: [Math.PI * 2 + 0.25, 0, 0.3 * Math.exp(-b * 5)] };
};
// approx. where Pip's clasped hands are in the hook (he faces -z, leaning back by `lean`)
const hookHands = (a: Act): V3 => {
  const y = 0.55;
  const fwd = 0.45;
  const l = a.lean?.[0] ?? 0;
  return [a.at[0], a.at[1] + y * Math.cos(l) - fwd * Math.sin(l) * 0, a.at[2] - fwd * Math.cos(l) + y * Math.sin(l)];
};

const towelAt = (t: number): { p: V3; rot: number } => {
  const k = smooth(win(t, 3.3, 4.6));
  const z = lerp(-0.2, -9, k);
  const x = BEACH_X - 1.2 - k * 0.8;
  return { p: [x, Math.max(coastY(x, z), -depthAt(t)) + 0.02, z], rot: 0.3 + k * 2 };
};
const fishAt = (t: number): { p: V3; r: V3; flop: number } | null => {
  const ground: V3 = [HARB_PIP[0] - 0.55, coastY(HARB_PIP[0] - 0.55, HARB_PIP[2] + 0.35) + 0.06, HARB_PIP[2] + 0.35];
  if (t < GRAB_AT) {
    const hop = Math.abs(Math.sin(t * 8.5)) * 0.18;
    return { p: [ground[0], ground[1] + hop, ground[2]], r: [Math.PI / 2, 0, t * 2], flop: Math.sin(t * 17) * 0.6 };
  }
  if (t < THROW_AT) return null;
  const k = Math.min(1, (t - THROW_AT) / 0.85);
  const end: V3 = [HARB_X + 4.2, coastY(HARB_X + 4.2, -13.5) + 0.06, -13.5];
  const start: V3 = [HARB_PIP[0] - 0.2, HARB_PIP[1] + 1.25, HARB_PIP[2]];
  return {
    p: [lerp(start[0], end[0], k), lerp(start[1], end[1], k) + Math.sin(Math.PI * k) * 2.4, lerp(start[2], end[2], k)],
    r: k < 1 ? [k * 12, 0.3, 0] : [Math.PI / 2, 0, 0.4],
    flop: k < 1 ? 0 : Math.sin((t - THROW_AT) * 20) * 0.3 * Math.exp(-(t - THROW_AT - 0.85) * 2),
  };
};
const pebbleAt = (t: number): V3 | null => {
  if (t < PEBBLE_AT || t > 25.8) return null;
  const b = t - PEBBLE_AT;
  const z = EDGE_Z - 0.6 - b * 4.2;
  const ground = edgeY(0.3, z);
  const air = Math.abs(Math.sin(b * 5.5)) * 0.7 * Math.exp(-b * 0.4);
  return [0.3, ground + 0.08 + air, z];
};

/* ---------- the scene ---------- */
export const OceanScene: React.FC<{ t: number }> = ({ t }) => {
  const sec = sectionAt(t).id;
  const c = camAt(t);
  const a = actAt(t);
  const level = -depthAt(t);

  if (sec === "hook" || sec === "scale" || sec === "harbour") {
    const thud = t > LAND_AT && t < LAND_AT + 0.4 ? Math.exp(-(t - LAND_AT) * 12) * 0.04 : 0;
    const shake: V3 = [Math.sin(t * 77) * thud, Math.cos(t * 61) * thud, 0];
    const pl = plugAt(t);
    const pool = sec === "hook" ? smooth(win(t, 1.85, 2.8)) : sec === "scale" ? 1 - smooth(win(t, 3.4, 4.4)) : 0;
    const tw = towelAt(t);
    const fish = fishAt(t);
    const target: V3 = sec === "hook" ? [0, DECK, PIER_END] : sec === "scale" ? [BEACH_X, 0, -2] : [HARB_X, 0, -8];
    return (
      <>
        <Exposure value={0.95} />
        <Fog color="#203a63" near={60} far={420} />
        <CameraRig c={c} shake={shake} />
        <NightSky moon={sec === "hook" ? undefined : sec === "scale" ? [-150, 120, -820] : [120, 150, -820]} />
        <Moonlight target={target} size={16} />
        <Coast />
        <Water level={level} t={t} />
        <Pier t={t} />
        <Town />
        {sec === "hook" && (
          <>
            <Plug position={pl.p} rotation={pl.r} />
            {t < POP_AT + 0.05 && <Chain a={hookHands(a)} b={[pl.p[0], pl.p[1] + 0.35, pl.p[2]]} sag={0.15} />}
            {t >= POP_AT + 0.05 && <Chain a={[pl.p[0], pl.p[1] + 0.3, pl.p[2]]} b={[pl.p[0] - 0.5, DECK + 0.1, pl.p[2] - 0.9]} sag={0.05} />}
            {t > POP_AT && t < POP_AT + 1 && (
              <group position={[PLUG_SEAT[0], 0.05, PLUG_SEAT[2]]} scale={0.9}>
                <DustPuff k={(t - POP_AT) / 1} count={14} spread={1.4} size={0.45} lift={1.4} color="#dff2ff" opacity={0.75} seed={4} />
              </group>
            )}
            {t > LAND_AT && t < LAND_AT + 0.9 && (
              <group position={[PLUG_LAND[0], DECK + 0.1, PLUG_LAND[2]]} scale={0.35}>
                <DustPuff k={(t - LAND_AT) / 0.9} count={10} spread={1.3} size={0.5} lift={0.5} color="#e6dccb" opacity={0.6} seed={6} />
              </group>
            )}
          </>
        )}
        {pool > 0.01 && <Whirlpool position={[PLUG_SEAT[0], level + 0.04, PLUG_SEAT[2]]} t={t} size={lerp(0.8, 4.2, pool)} opacity={pool} />}
        {sec === "hook" && t < 3 && <PipAt t={t} {...a} />}
        {sec === "scale" && (
          <>
            <Towel position={tw.p} rot={tw.rot} />
            <PipAt t={t} {...a} />
          </>
        )}
        {sec === "harbour" && (
          <>
            <Quay x={HARB_X - 5} z0={6} z1={-40} />
            <Boat position={[HARB_X + 4.2, coastY(HARB_X + 4.2, -17) + 0.5, -17]} rotation={[0.05, 0.5, 0.34]} color="#d6483a" />
            <Boat position={[HARB_X - 2.2, coastY(HARB_X - 2.2, -22) + 0.5, -22]} rotation={[-0.08, -0.5, -0.36]} color="#2f6fb0" />
            <Boat position={[HARB_X + 1.5, coastY(HARB_X + 1.5, -32) + 0.45, -32]} rotation={[0.1, 1.3, 0.3]} color="#f0c23a" s={1.2} />
            <Anchor position={[HARB_X + 1.6, coastY(HARB_X + 1.6, -4.2), -4.2]} rotation={[0, 0.5, 1.45]} />
            {fish && <Fish position={fish.p} rotation={fish.r} flop={fish.flop} s={1.3} />}
            {t > THROW_AT + 0.85 && t < THROW_AT + 1.6 && (
              <group position={[HARB_X + 4.2, coastY(HARB_X + 4.2, -13.5) + 0.05, -13.5]} scale={0.4}>
                <DustPuff k={(t - THROW_AT - 0.85) / 0.75} count={10} spread={1.4} size={0.5} lift={0.5} color="#6b5a44" opacity={0.7} seed={8} />
              </group>
            )}
            <PipAt t={t} {...a} />
          </>
        )}
      </>
    );
  }

  if (sec === "walk") {
    const x = walkX(t);
    return (
      <>
        <Exposure value={0.95} />
        <Fog color="#1e365c" near={30} far={240} />
        <CameraRig c={c} />
        <NightSky moon={[160, 120, -800]} />
        <Moonlight target={[x, 0, 0]} size={12} />
        <Seabed />
        <Signpost position={[6.4, seabedY(6.4, -1.5), -1.5]} rotation={-0.25} />
        <Anchor position={[-1.4, seabedY(-1.4, -2.4), -2.4]} rotation={[0, -0.6, 1.5]} />
        <Boat position={[18, seabedY(18, -16) + 0.4, -16]} rotation={[0.1, 0.9, 0.3]} color="#e8e2d6" s={1.3} />
        <PipAt t={t} {...a} />
      </>
    );
  }

  if (sec === "edge") {
    const pb = pebbleAt(t);
    return (
      <>
        <Exposure value={1.0} />
        <Fog color="#0d1d38" near={8} far={60} />
        <color attach="background" args={["#0d1d38"]} />
        <CameraRig c={c} />
        <NightSky />
        <Moonlight target={[0, 0, -3]} size={10} intensity={2.8} />
        <directionalLight position={[12, 5, -2]} intensity={1.4} color="#a9c2f0" />
        <ShelfEdge />
        {pb && (
          <mesh position={pb} castShadow>
            <dodecahedronGeometry args={[0.07, 0]} />
            <meshStandardMaterial color="#cfc7b8" roughness={0.9} />
          </mesh>
        )}
        <PipAt t={t} {...a} />
      </>
    );
  }

  if (sec === "deep") {
    const x = deepX(t);
    return (
      <>
        <Exposure value={1.0} />
        <Fog color="#14223e" near={25} far={160} />
        <CameraRig c={c} />
        <NightSky spin={t * 0.35} moon={[-120 + (t - 26) * 20, 230 - (t - 26) * 38, -760]} />
        <Moonlight target={[x, slopeY(x, 0), 0]} size={14} />
        <DeepSlope />
        <Wreck position={WRECK_POS} rotation={WRECK_ROT} />
        <directionalLight position={[x - 14, 10, 30]} intensity={2.2} color="#a9c2f0" />
        <PipAt t={t} {...a} />
      </>
    );
  }

  if (sec === "rim") {
    return (
      <>
        <Exposure value={1.05} />
        <Fog color="#0a1428" near={6} far={55} />
        <color attach="background" args={["#0a1428"]} />
        <CameraRig c={c} />
        <NightSky />
        <Moonlight target={RIM_PIP} size={8} intensity={2.9} />
        <TrenchRim />
        <PipAt t={t} {...a} />
      </>
    );
  }

  if (sec === "diagram") {
    const k = win(t, 36.4, 38.2);
    const ey = lerp(0, TRENCH_FLOOR, k * k);
    const hit = t > 38.2 ? Math.exp(-(t - 38.2) * 10) * 0.12 : 0;
    return (
      <>
        <Exposure value={1.0} />
        <color attach="background" args={["#0b1426"]} />
        <CameraRig c={c} shake={[Math.sin(t * 70) * hit, Math.cos(t * 50) * hit, 0]} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[8, 10, 12]} intensity={2.6} color="#fff0dc" />
        <directionalLight position={[-10, 4, 6]} intensity={0.8} color="#a8c8ff" />
        <Diagram everestY={ey} />
      </>
    );
  }

  if (sec === "space" || sec === "mars") {
    const isMars = sec === "mars" && t >= 55;
    return (
      <>
        <Exposure value={1.0} />
        <color attach="background" args={["#000000"]} />
        <CameraRig c={c} />
        <Stars count={3500} radius={1500} opacity={1} seed={21} />
        <ambientLight intensity={0.05} />
        <directionalLight position={[30, 6, 12]} intensity={sec === "space" ? lerp(1.2, 3.4, smooth(win(t, 40, 42.5))) : 3.4} color="#fff4e6" />
        {isMars ? <Planet kind="mars" radius={5.3} rotation={t * 0.05 + 2} /> : <Planet kind="earth" radius={6} rotation={t * 0.05 - 2.2} />}
      </>
    );
  }

  if (sec === "desert") {
    return (
      <>
        <Exposure value={0.58} />
        <CameraRig c={c} />
        <SkyDome top="#2f6fc4" bottom="#d9e6ef" radius={3000} exponent={0.55} />
        <Key target={[0, 0, 0]} dir={[6, 18, 3]} size={6} color="#fff1d6" intensity={3.4} />
        <hemisphereLight args={["#bcd4ff", "#a89878", 0.45]} />
        <SaltFlat />
        <Boat position={[-7, 0.45, -26]} rotation={[0.05, 0.9, 0.38]} color="#c94a3a" s={1.4} />
        <FishBones position={[0.85, 0, 0.55]} rotation={0.6} />
        <FishBones position={[-1.6, 0, -1.4]} rotation={2.1} />
        <PipAt t={t} {...a} />
      </>
    );
  }

  // cta
  return (
    <>
      <Exposure value={0.95} />
      <color attach="background" args={["#05070c"]} />
      <CameraRig c={c} />
      <ambientLight intensity={0.25} />
      <spotLight position={[-1.4, 3.8, 1.8]} angle={0.5} penumbra={0.5} intensity={60} color="#ffe2b8" castShadow />
      <directionalLight position={[2, 3, 4]} intensity={1.8} color="#ffd9a8" />
      <hemisphereLight args={["#c9d6ff", "#20242e", 0.4]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#2e2924" roughness={0.95} />
      </mesh>
      <FishBones position={[0.75, 0, 0.35]} rotation={0.4} />
      <PipAt t={t} {...a} />
    </>
  );
};

/* ---------- projecting points for overlay labels ---------- */
export const project = (p: V3, c: Cam, w: number, h: number) => {
  const pc = new THREE.PerspectiveCamera(c.fov, w / h, 0.05, 4000);
  pc.position.set(...c.pos);
  pc.lookAt(...c.look);
  pc.updateMatrixWorld();
  pc.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(pc);
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
};
export const everestPeakY = (t: number) => {
  const k = win(t, 36.4, 38.2);
  return lerp(0, TRENCH_FLOOR, k * k) + 8.849;
};
