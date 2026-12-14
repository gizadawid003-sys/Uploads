import { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { CameraRig, Cam, Exposure, Fog, Sun } from "../core/rig";
import { GradientSky, drawTex } from "../core/world";
import { Bench, Glow } from "../alone/world";
import { Car } from "../dino/city";
import { Pigeon } from "../dino/creatures";
import { DustPuff, Tree, rep } from "../hop/props";
import { rng } from "../hop/materials";
import { grassTex, pavingTex } from "../hop/textures";
import { Actor, ActorDef } from "../kit/actor";
import { V3, bump, cam as kcam, clamp01, lerp, lerpCam, lerpV, push, smooth, win } from "../kit";
import { Ant, Cat, CatState, Elephant, Mouse, Paw } from "./creatures";
import {
  ANT_AT, ANT_DOWN, BLACK, CAT_SHIFT, CAT_UP, CAT_WAKE, DILATE, ECLIPSE, ELE_AT, ELE_BOOM, ELE_DOWN, ELE_SNAP, FLAP_FROM, FLAP_TO, MOUSE_AT, MOUSE_FLOP,
  PIGEON_AT, PIGEON_LAND, POOP_AT, POUNCE, STARE, WIGGLE,
} from "./timeline";

const cam = (p: V3, l: V3, f = 40): Cam => ({ ...kcam(p, l, f), far: 9000 });
export const SUN_DIR: V3 = [0.15, 0.32, -1];
const SUN_N = new THREE.Vector3(...SUN_DIR).normalize();

/* ============================ sky ============================ */
const EnvSky: React.FC<{ intensity: number }> = ({ intensity }) => {
  const { gl, scene } = useThree();
  const rt = useMemo(() => {
    const sky = new Sky();
    sky.scale.setScalar(4000);
    const u = sky.material.uniforms;
    u.turbidity.value = 3;
    u.rayleigh.value = 2;
    u.mieCoefficient.value = 0.004;
    u.mieDirectionalG.value = 0.8;
    u.sunPosition.value.copy(SUN_N);
    const pm = new THREE.PMREMGenerator(gl);
    const es = new THREE.Scene();
    es.add(sky);
    const r = pm.fromScene(es, 0, 1, 5000);
    pm.dispose();
    return r;
  }, [gl]);
  useLayoutEffect(() => {
    scene.environment = rt.texture;
    scene.environmentIntensity = intensity;
  });
  return null;
};
const mixC = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

/* ============================ the world ============================ */
const cityGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const r = rng(2024);
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 520; i++) {
      const x = -650 + r() * 1400;
      const z = -260 - r() * 640;
      if (Math.abs(x - 330) < 170 && z < -760) continue; // keep the elephant's feet clear
      const w = 14 + r() * 22;
      const d = 14 + r() * 22;
      const h = 9 + r() * 18 + (r() < 0.15 ? r() * 22 : 0);
      const b = new THREE.BoxGeometry(w, h, d);
      const uv = b.attributes.uv as THREE.BufferAttribute;
      // faces: +x -x +y -y +z -z (4 verts each)
      for (let f = 0; f < 6; f++) {
        const su = f < 2 ? d / 12 : f < 4 ? 0 : w / 12;
        const sv = f < 2 || f >= 4 ? h / 12 : 0;
        for (let k = 0; k < 4; k++) {
          const idx = f * 4 + k;
          uv.setXY(idx, uv.getX(idx) * su + (f < 4 && f >= 2 ? 0.02 : r() * 0.0), uv.getY(idx) * sv + (f >= 2 && f < 4 ? 0.02 : 0));
        }
      }
      b.translate(x, h / 2, z);
      const tint = new THREE.Color().setHSL(0.07 + r() * 0.06, 0.18 + r() * 0.2, 0.62 + r() * 0.2);
      const col = new Float32Array(b.attributes.position.count * 3);
      for (let k = 0; k < col.length; k += 3) {
        col[k] = tint.r;
        col[k + 1] = tint.g;
        col[k + 2] = tint.b;
      }
      b.setAttribute("color", new THREE.BufferAttribute(col, 3));
      parts.push(b.toNonIndexed());
    }
    g = mergeGeometries(parts)!;
    return g;
  };
})();
const facade = () =>
  drawTex("giantFacade", 256, 256, (g) => {
    g.fillStyle = "#e9e2d6";
    g.fillRect(0, 0, 256, 256);
    for (let fy = 0; fy < 4; fy++)
      for (let fx = 0; fx < 4; fx++) {
        g.fillStyle = "#4a5a6c";
        g.fillRect(fx * 64 + 14, fy * 64 + 16, 36, 34);
        g.fillStyle = "rgba(255,255,255,0.25)";
        g.fillRect(fx * 64 + 14, fy * 64 + 16, 36, 6);
      }
  });
const windowsLit = () =>
  drawTex("giantLit", 256, 256, (g) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, 256, 256);
    const r = rng(9);
    for (let fy = 0; fy < 4; fy++)
      for (let fx = 0; fx < 4; fx++) {
        if (r() < 0.35) continue;
        g.fillStyle = r() < 0.7 ? "#ffcf87" : "#dfeaff";
        g.fillRect(fx * 64 + 14, fy * 64 + 16, 36, 34);
      }
  });
const cityMat = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.85, emissive: "#ffffff", emissiveIntensity: 0 });
const City: React.FC<{ lit: number }> = ({ lit }) => {
  if (!cityMat.map) {
    const m = facade();
    m.wrapS = m.wrapT = THREE.RepeatWrapping;
    const e = windowsLit();
    e.wrapS = e.wrapT = THREE.RepeatWrapping;
    cityMat.map = m;
    cityMat.emissiveMap = e;
    cityMat.needsUpdate = true;
  }
  cityMat.emissiveIntensity = lit * 2.2;
  return <mesh geometry={cityGeo()} material={cityMat} receiveShadow />;
};

const TREES: [V3, number][] = [
  [[-7.5, 0, -7], 1.5],
  [[10.5, 0, -5], 1.7],
  [[-13, 0, -20], 2.0],
  [[15, 0, -5], 1.6],
  [[-22, 0, -42], 2.3],
  [[24, 0, -48], 2.2],
  [[-4, 0, -58], 2.4],
  [[34, 0, -24], 2.1],
  [[-30, 0, -16], 2.0],
  [[-40, 0, -60], 2.6],
  [[46, 0, -70], 2.5],
  [[-60, 0, -100], 2.8],
  [[60, 0, -120], 2.8],
  [[-8, 0, 14], 1.6],
  [[9, 0, 18], 1.8],
];
const LAMPS: V3[] = [
  [-8.2, 0, -1.6],
  [6.2, 0, -1.6],
  [11.5, 0, -1.6],
  [-10.5, 0, -1.6],
];
const lampPole = new THREE.MeshStandardMaterial({ color: "#2c3138", metalness: 0.5, roughness: 0.45 });
const Lamp: React.FC<{ p: V3; on: number }> = ({ p, on }) => (
  <group position={p}>
    <mesh position={[0, 1.9, 0]} material={lampPole} castShadow>
      <cylinderGeometry args={[0.05, 0.07, 3.8, 10]} />
    </mesh>
    <mesh position={[0, 3.9, 0]}>
      <sphereGeometry args={[0.2, 16, 12]} />
      <meshStandardMaterial color="#f6efe0" emissive="#ffd59a" emissiveIntensity={on * 6} />
    </mesh>
    <Glow position={[0, 3.9, 0.1]} size={2.8} color="#ffcf8a" opacity={0.8 * on} />
  </group>
);
const Park: React.FC<{ night: number; t: number }> = ({ night, t }) => {
  const grass = useMemo(() => new THREE.MeshStandardMaterial({ map: rep(grassTex(), 900, 900), roughness: 0.95, color: "#e8f0d0" }), []);
  const path = useMemo(() => new THREE.MeshStandardMaterial({ map: rep(pavingTex(), 60, 1), roughness: 0.85 }), []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={grass} receiveShadow>
        <planeGeometry args={[3600, 3600]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} material={path} receiveShadow>
        <planeGeometry args={[120, 2.4]} />
      </mesh>
      {TREES.map(([p, s], i) => (
        <Tree key={i} position={p} s={s} color={i % 3 === 0 ? "#5c8f36" : i % 3 === 1 ? "#6f9a3a" : "#4f8530"} />
      ))}
      <Bench position={[-5.2, 0, -1.9]} />
      <Bench position={[6.8, 0, -1.9]} />
      {LAMPS.map((p, i) => (
        <Lamp key={i} p={p} on={clamp01((night - 0.4) * 3 - i * 0.25) * (0.92 + 0.08 * Math.sin(t * 50 + i))} />
      ))}
    </>
  );
};

/* ============================ cast ============================ */
const PIP: V3 = [0, 0, 0];
export const pipAt = (t: number): ActorDef => {
  // hook: the shadow passes over
  if (t < ANT_AT) return { who: "pip", at: PIP, spin: -0.2, pose: { lookY: 0.7, lookX: -0.2, mouth: t > 0.4 ? 0.9 : 0.3, armsUp: 0.25 * bump(t, 0.4, 2.4) } };
  if (t < MOUSE_AT) {
    const pet = bump(t, 5.4, 7.2, 0.2, 0.3);
    const sad = win(t, ANT_DOWN + 0.4, ANT_DOWN + 0.8);
    return { who: "pip", at: PIP, spin: -1.0 + 0.4 * sad, pose: { lookX: -0.5, lookY: -0.35, mouth: lerp(0.75, 0.25, sad), wave: pet, wavePhase: t * 9, tilt: 0.15 * sad, squash: 1 - 0.05 * sad } };
  }
  if (t < PIGEON_AT) {
    const turn = smooth(win(t, MOUSE_FLOP + 0.3, MOUSE_FLOP + 0.7));
    const jolt = t > MOUSE_FLOP ? Math.exp(-(t - MOUSE_FLOP) * 6) : 0;
    return { who: "pip", at: PIP, spin: lerp(-2.47, 0.55, turn), lift: 0.12 * jolt * Math.abs(Math.sin((t - MOUSE_FLOP) * 20)), pose: { lookY: lerp(0.55, 0, turn), mouth: lerp(0.8, 0.35, turn), armsUp: 0.2 * (1 - turn), tilt: 0.1 * turn } };
  }
  if (t < 25.6) {
    const turn = bump(t, 19.85, 21.9, 0.35, 0.35);
    const wind = bump(t, FLAP_FROM + 0.15, FLAP_TO + 0.2, 0.3, 0.4);
    const sway = Math.sin(t * 13) * 0.08 * wind;
    return {
      who: "pip",
      at: [0, 0, 0.35 * smooth(win(t, FLAP_FROM, FLAP_TO))],
      spin: lerp(2.89, 0.4, turn) + sway,
      pose: { lookY: 0.5 * (1 - turn), mouth: wind > 0.1 ? 0.9 : turn > 0.5 ? 0.3 : 0.7, flutter: wind, spread: wind * 0.9, flail: wind * 0.5, phase: t * 40, tilt: -0.12 * wind + sway, squash: 1 - 0.06 * wind },
    };
  }
  if (t < ELE_AT) {
    const flinch = t > POOP_AT ? Math.exp(-(t - POOP_AT) * 5) : 0;
    return { who: "pip", at: PIP, spin: 0.15, pose: { lookY: t < POOP_AT ? 0.8 : -0.4, lookX: t < POOP_AT ? -0.1 : -0.6, mouth: t < POOP_AT ? 0.6 : 0.05, tuck: 0.45 * flinch, blink: t > POOP_AT + 0.25 ? 0.35 : 0, tilt: 0.06 * win(t, POOP_AT + 0.3, POOP_AT + 0.8) } };
  }
  if (t < 35) return { who: "pip", at: PIP, spin: 2.85, pose: { lookY: 0.5, mouth: t > ELE_SNAP ? 0.9 : 0.4, armsUp: 0.3 * bump(t, ELE_SNAP + 0.2, 35) } };
  if (t < CAT_UP) {
    const jolt = t > ELE_BOOM ? Math.exp(-(t - ELE_BOOM) * 5) : 0;
    return { who: "pip", at: PIP, spin: -0.15, lift: 0.1 * jolt * Math.abs(Math.sin((t - ELE_BOOM) * 22)), pose: { lookX: 0.2, mouth: t > 36.3 ? 0.35 : 0.6, tilt: 0.08, tuck: 0.3 * jolt } };
  }
  if (t < STARE) {
    const turn = smooth(win(t, 48.0, 48.35));
    return { who: "pip", at: PIP, spin: lerp(-3.0, -5.95, turn), pose: { lookY: lerp(0.8, 0.2, turn), mouth: t > 41.2 && t < 43 ? 0.95 : 0.6, armsUp: 0.35 * bump(t, 41.1, 43.2), spread: 0.4 * bump(t, 48.2, 50.6) } };
  }
  const shiver = t > WIGGLE ? Math.sin(t * 60) * 0.02 : 0;
  return { who: "pip", at: [shiver, 0, 0], spin: 0.3, pose: { lookY: 0.75, lookX: 0.35, mouth: t > 54.5 ? 0.95 : 0.35, armsUp: t > 54.5 ? 0.8 : 0, tuck: 0.25 * win(t, WIGGLE, POUNCE), squash: 1 - 0.04 * win(t, WIGGLE, POUNCE) } };
};

/* pigeon: flyover, landing, flapping */
const P_S = 88;
const LAND: V3 = [16, 0, -62];
const P_HEAD = -2.1;
const P_FWD: V3 = [Math.cos(P_HEAD), 0, -Math.sin(P_HEAD)];
const pigeonAt = (t: number) => {
  if (t < ANT_AT) {
    const x = 12.75 + (t - 0.3) * 42;
    return { pos: [x, 16, -85] as V3, heading: 0.12, flap: t * 4.5, wingsOut: 1 };
  }
  if (t < PIGEON_AT || t >= 25.6) return null;
  if (t < PIGEON_LAND) {
    const k = win(t, PIGEON_AT, PIGEON_LAND);
    const e = 1 - Math.pow(1 - k, 2.2);
    const start: V3 = [LAND[0] - P_FWD[0] * 95, 55, LAND[2] - P_FWD[2] * 95];
    const pos = lerpV(start, LAND, e);
    pos[1] = 55 * Math.pow(1 - k, 1.6);
    return { pos, heading: P_HEAD, flap: t * 6, wingsOut: 1 - 0.5 * smooth(win(k, 0.85, 1)) };
  }
  const fold = 1 - smooth(win(t, PIGEON_LAND, PIGEON_LAND + 0.5));
  const flapping = bump(t, FLAP_FROM, FLAP_TO, 0.3, 0.4);
  const hop = flapping * Math.max(0, Math.sin((t - FLAP_FROM) * 2.4)) * 2.2;
  return { pos: [LAND[0], hop, LAND[2]] as V3, heading: P_HEAD, flap: t * 13, wingsOut: Math.max(0.5 * fold, flapping), bob: Math.sin(t * 6) * (1 - flapping) };
};

/* mouse */
const M_H = 0.675;
const M_DIR: V3 = [Math.sin(M_H), 0, Math.cos(M_H)];
const M_END: V3 = [-5.5, 0, -6.9];
const mouseAt = (t: number) => {
  if (t < MOUSE_AT || t >= PIGEON_AT) return null;
  const k = smooth(win(t, MOUSE_AT, 12.1));
  const back = (1 - k) * 15;
  const scoot = t > 14.6 && t < MOUSE_FLOP ? Math.sin((t - 14.6) * 6) * 0.25 : 0;
  const pos: V3 = [M_END[0] - M_DIR[0] * back, 0, M_END[2] - M_DIR[2] * back + scoot];
  return { pos, heading: M_H + (t > 14.6 ? Math.sin((t - 14.6) * 5) * 0.08 * (t < MOUSE_FLOP ? 1 : 0) : 0), walk: t * 11, moving: k < 0.999 ? 1 : t > 14.6 && t < MOUSE_FLOP ? 0.6 : 0, flop: smooth(win(t, MOUSE_FLOP - 0.05, MOUSE_FLOP + 0.25)), sniff: bump(t, 11.8, 14.6) };
};

/* cat */
const CAT_LOAF: V3 = [-12, 0, -122];
const CAT_SIT0: V3 = [-6, 0, -75];
const CAT_SIT1: V3 = [13.5, 0, -75];
const catAt = (t: number): { pos: V3; heading: number; st: CatState } => {
  const base: CatState = { raise: 0, up: 0, hunt: 0, yaw: 0, pitch: 0.45, eyes: 0, dilate: 0.2, glow: 0, breathe: 1, wiggle: 0, ears: 0.3, tailFlick: 0 };
  if (t < CAT_UP) {
    const lift = smooth(win(t, CAT_WAKE, CAT_WAKE + 1.1));
    const turn = smooth(win(t, CAT_WAKE + 0.5, CAT_WAKE + 1.7));
    return { pos: CAT_LOAF, heading: Math.PI + 0.25, st: { ...base, raise: lift, pitch: lerp(0.45, -0.1, lift), yaw: lerp(0, 2.6, turn), eyes: smooth(win(t, CAT_WAKE + 1.4, CAT_WAKE + 1.7)), ears: lerp(0.3, 1, lift), glow: 1.2, tailFlick: lift } };
  }
  const shift = smooth(win(t, CAT_SHIFT, CAT_SHIFT + 1.8));
  const hunt = smooth(win(t, WIGGLE - 0.3, WIGGLE + 0.5));
  const creep = smooth(win(t, STARE, WIGGLE + 0.5));
  let pos = lerpV(CAT_SIT0, CAT_SIT1, shift);
  pos = lerpV(pos, [8, 0, -60], creep);
  const step = Math.sin(shift * Math.PI) * 0.15;
  return {
    pos,
    heading: -0.08 * Math.sin(shift * Math.PI) - 0.12 * creep,
    st: {
      ...base,
      up: 1 - step,
      hunt,
      pitch: t < STARE ? 0.18 : lerp(0.18, 0.1, creep),
      yaw: t < STARE ? 0.05 * Math.sin(t * 0.7) : 0,
      eyes: 1,
      dilate: smooth(win(t, DILATE, DILATE + 0.45)),
      glow: lerp(0.15, 1, smooth(win(t, ECLIPSE, ECLIPSE + 1.5))),
      ears: t > WIGGLE ? 0.75 : 1,
      wiggle: bump(t, WIGGLE + 0.3, POUNCE + 0.2, 0.2, 0.1),
      tailFlick: 0.6,
    },
  };
};

/* elephant */
const ELE_P: V3 = [345, 0, -960];
const eleAt = (t: number) => ({ pos: [ELE_P[0] - (Math.min(t, ELE_SNAP) - ELE_AT) * 6, 0, ELE_P[2]] as V3, walk: Math.min(t, ELE_SNAP) * 1.6, collapse: smooth(win(t, ELE_SNAP, ELE_DOWN)) });

/* lighting: the eclipse */
export const nightAt = (t: number) => (t < CAT_UP ? 0 : smooth(win(t, ECLIPSE - 0.5, ECLIPSE + 1.4)));

/* ============================ cameras ============================ */
const HOOK = cam([-1.4, 0.8, 7.0], [2.0, 6.6, -60], 50);
const FRONT = cam([-1.35, 0.8, 6.8], [2.0, 6.4, -60], 50);
export const camAt = (t: number): Cam => {
  if (t < ANT_AT) return push(t, 0, ANT_AT, HOOK, cam([-1.3, 0.78, 6.4], [2.0, 6.6, -60], 50));
  if (t < MOUSE_AT) return push(t, ANT_AT, MOUSE_AT, cam([-0.5, 0.62, 4.1], [-0.68, 0.55, 0.4], 42), cam([-0.5, 0.6, 3.7], [-0.68, 0.53, 0.4], 42));
  if (t < PIGEON_AT) return push(t, MOUSE_AT, PIGEON_AT, cam([3.2, 1.6, 6.8], [-3.2, 2.7, -6], 50), cam([2.8, 1.4, 6.0], [-3.0, 2.5, -6], 50));
  if (t < 25.6) return push(t, PIGEON_AT, 25.6, cam([-0.8, 1.4, 9.4], [11, 12.5, -55], 54), cam([-0.7, 1.25, 8.6], [11, 11.5, -55], 52));
  if (t < ELE_AT) return push(t, 25.6, ELE_AT, cam([0.2, 1.05, 4.4], [-0.35, 0.7, 0], 44), cam([0.15, 1.0, 3.9], [-0.35, 0.68, 0], 44));
  if (t < 35) {
    const a = cam([-0.6, 1.3, 4.5], [55, 35, -300], 42);
    const b = cam([-30, 62, 70], [290, 140, -950], 50);
    const c = cam([-32, 64, 66], [290, 120, -950], 48);
    return t < 31.6 ? push(t, ELE_AT, 31.6, a, b) : push(t, 31.6, 35, b, c);
  }
  if (t < CAT_UP) return push(t, 35, CAT_UP, FRONT, cam([-1.25, 0.78, 6.2], [1.6, 6.6, -60], 50));
  if (t < STARE) {
    const look = lerp(-3, 9, smooth(win(t, CAT_SHIFT, CAT_SHIFT + 1.8)));
    const k = smooth(win(t, CAT_UP, STARE));
    return lerpCam(cam([0.5, 0.9, 6.8], [look, 17, -70], 54), cam([0.7, 0.8, 7.4], [look, 15, -70], 56), k);
  }
  return push(t, STARE, POUNCE, cam([-1.0, 0.5, 4.6], [3.5, 8.2, -48], 50), cam([-0.9, 0.48, 4.1], [3.2, 7.6, -48], 48));
};
const shakeAt = (t: number): V3 => {
  let a = 0;
  if (t > MOUSE_FLOP && t < MOUSE_FLOP + 1) a += Math.exp(-(t - MOUSE_FLOP) * 6) * 0.06;
  if (t > PIGEON_LAND && t < PIGEON_LAND + 1) a += Math.exp(-(t - PIGEON_LAND) * 6) * 0.12;
  if (t > ELE_BOOM && t < ELE_BOOM + 2) a += Math.exp(-(t - ELE_BOOM) * 2.5) * 0.06;
  if (t > FLAP_FROM && t < FLAP_TO) a += 0.012;
  return [Math.sin(t * 71) * a, Math.cos(t * 53) * a, 0];
};

/* ============================ poop ============================ */
const poopMat = new THREE.MeshPhysicalMaterial({ color: "#f4f2ea", roughness: 0.25, clearcoat: 0.8 });
const poopDark = new THREE.MeshStandardMaterial({ color: "#5d6a4a", roughness: 0.5 });
const Poop: React.FC<{ t: number }> = ({ t }) => {
  if (t < POOP_AT - 0.45 || t >= ELE_AT) return null;
  const at: V3 = [-1.0, 0, -0.45];
  if (t < POOP_AT) {
    const k = win(t, POOP_AT - 0.45, POOP_AT);
    return (
      <mesh position={[at[0], lerp(9, 0.3, k * k), at[2]]} scale={[0.32, 0.5, 0.32]} material={poopMat}>
        <sphereGeometry args={[1, 20, 14]} />
      </mesh>
    );
  }
  const sp = 1 - Math.exp(-(t - POOP_AT) * 18);
  return (
    <group position={at}>
      <mesh position={[0, 0.03, 0]} scale={[0.95 * sp, 0.11, 0.75 * sp]} material={poopMat} castShadow>
        <sphereGeometry args={[1, 24, 12]} />
      </mesh>
      <mesh position={[0.1, 0.1, 0.05]} scale={[0.16 * sp, 0.07, 0.13 * sp]} material={poopDark}>
        <sphereGeometry args={[1, 16, 10]} />
      </mesh>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const a = i * 0.9 + 0.3;
        const d = (0.9 + (i % 3) * 0.25) * sp;
        return (
          <mesh key={i} position={[Math.cos(a) * d, 0.02, Math.sin(a) * d * 0.8]} scale={[0.09, 0.03, 0.07]} material={poopMat}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        );
      })}
      {/* one splat landed on Pip */}
      <mesh position={[1.18, 1.12, 0.74]} scale={[0.07 * sp, 0.055 * sp, 0.04 * sp]} material={poopMat}>
        <sphereGeometry args={[1, 12, 10]} />
      </mesh>
    </group>
  );
};

/* ============================ scene ============================ */
export const GiantScene: React.FC<{ t: number }> = ({ t }) => {
  const c = camAt(t);
  const night = nightAt(t);
  const pg = pigeonAt(t);
  const ms = mouseAt(t);
  const ct = catAt(t);
  const el = t >= ELE_AT - 0.5 && t < 35 ? eleAt(t) : null;
  const pip = pipAt(t);
  const antDown = smooth(win(t, ANT_DOWN - 0.6, ANT_DOWN + 0.4));
  const antK = smooth(win(t, ANT_AT, 4.0));
  const sunGlow: V3 = [c.pos[0] + SUN_N.x * 1800, c.pos[1] + SUN_N.y * 1800, c.pos[2] + SUN_N.z * 1800];
  const pawK = win(t, POUNCE, POUNCE + 0.55);
  return (
    <>
      <CameraRig c={c} shake={shakeAt(t)} />
      <Exposure value={lerp(0.52, 0.3, night)} />
      <Fog color={night > 0.5 ? "#3c3f52" : "#cfd6dc"} density={lerp(0.0008, 0.0012, night)} />
      <EnvSky intensity={lerp(0.35, 0.08, night)} />
      <GradientSky center={c.pos} top={mixC("#4a82d2", "#151b33", night)} mid={mixC("#a9c7e6", "#3c3f5c", night)} bottom={mixC("#eadcc4", "#5c4a48", night)} sunDir={SUN_DIR} sunCol="#ffe0aa" sunAmt={1 - 0.6 * night} />
      <Sun target={[2, 0, -22]} dir={SUN_DIR} size={60} dist={160} color="#ffd6a0" intensity={4.6 * (1 - 0.85 * night)} />
      <hemisphereLight args={["#d4e2ff", "#6d5a3c", lerp(0.5, 0.12, night)]} />
      <directionalLight position={[c.pos[0] + 4, c.pos[1] + 6, c.pos[2] + 10]} intensity={lerp(0.75, 0.25, night)} color="#fff3e2" />
      <directionalLight position={[-20, 8, 30]} intensity={lerp(0.5, 0.35, night)} color={night > 0.5 ? "#8fa8ff" : "#ffe9cc"} />
      <Glow position={sunGlow} size={460} color="#ffd59a" opacity={0.55 * (1 - 0.35 * night)} />
      <Park night={night} t={t} />
      <City lit={smooth(win(night, 0.35, 1))} />
      <Car position={LAND} heading={P_HEAD + Math.PI / 2} color="#c0322b" squash={t > PIGEON_LAND && t < ELE_AT ? 0.62 * smooth(win(t, PIGEON_LAND - 0.05, PIGEON_LAND + 0.1)) : 0} />
      <Car position={[17, 0, -24]} heading={0.5} color="#2f6fb0" />
      {t >= ANT_AT && t < MOUSE_AT && <Ant position={[lerp(-3.4, -0.88, antK), 0, 0.9]} heading={Math.PI / 2} walk={t * 18} moving={antK < 0.999 ? 1 : 0.15 * (1 - antDown)} down={antDown} t={t} />}
      {ms && <Mouse position={ms.pos} heading={ms.heading} s={100} walk={ms.walk} moving={ms.moving} flop={ms.flop} sniff={ms.sniff} t={t} />}
      {ms && t > MOUSE_FLOP && t < MOUSE_FLOP + 1.6 && (
        <group position={[ms.pos[0], 0, ms.pos[2]]} scale={5}>
          <DustPuff k={(t - MOUSE_FLOP) / 1.6} count={14} spread={1.4} size={0.9} lift={0.4} color="#cdbf9e" opacity={0.6} seed={4} />
        </group>
      )}
      {pg && <Pigeon position={pg.pos} heading={pg.heading} flap={Math.sin(pg.flap) * 0.6} wingsOut={pg.wingsOut} s={P_S} bob={pg.bob ?? 0} />}
      {t > PIGEON_LAND && t < PIGEON_LAND + 1.4 && (
        <group position={[LAND[0], 0, LAND[2]]} scale={9}>
          <DustPuff k={(t - PIGEON_LAND) / 1.4} count={16} spread={1.5} size={0.9} lift={0.3} color="#d6cbb0" opacity={0.65} seed={7} />
        </group>
      )}
      {el && <Elephant position={el.pos} heading={Math.PI} s={78} walk={el.walk} collapse={el.collapse} />}
      {el && t > ELE_SNAP + 0.6 && (
        <group position={[el.pos[0], 0, el.pos[2] + 60]} scale={160}>
          <DustPuff k={Math.min(0.92, (t - ELE_SNAP - 0.6) / 4)} count={18} spread={1.6} size={0.9} lift={0.7} color="#cbb89a" opacity={0.85} seed={11} />
        </group>
      )}
      {t < STARE + 6 && <Cat position={ct.pos} heading={ct.heading} s={100} st={ct.st} t={t} />}
      <Poop t={t} />
      {t >= POUNCE && t < BLACK + 0.2 && <Paw position={[0.4, lerp(5.5, 0.6, Math.pow(pawK, 1.2)), 1.2]} s={100} />}
      <Actor t={t} a={pip} />
    </>
  );
};
