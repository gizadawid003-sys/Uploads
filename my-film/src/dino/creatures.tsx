import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { rng } from "../hop/materials";
import { noise3 } from "../hop/textures";

type V3 = [number, number, number];
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};

/* ---------- textures ---------- */
const texCache = new Map<string, THREE.Texture>();
const pixTex = (key: string, w: number, h: number, px: (x: number, y: number) => number[], srgb = false) => {
  if (!texCache.has(key)) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d")!;
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const p = px(x, y);
        const i = (y * w + x) * 4;
        img.data[i] = p[0];
        img.data[i + 1] = p[1];
        img.data[i + 2] = p[2];
        img.data[i + 3] = p[3] ?? 255;
      }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    texCache.set(key, t);
  }
  return texCache.get(key)!;
};
// pebbly scales: distance to a jittered grid of cells (tileable)
const scaleBump = () =>
  pixTex("scales", 256, 256, (x, y) => {
    const N = 16;
    const cx = (x / 256) * N;
    const cy = (y / 256) * N;
    let d1 = 9;
    const r = (i: number, j: number, s: number) => {
      const h = Math.sin((((i % N) + N) % N) * 127.1 + (((j % N) + N) % N) * 311.7 + s) * 43758.5453;
      return h - Math.floor(h);
    };
    for (let i = Math.floor(cx) - 1; i <= Math.floor(cx) + 1; i++)
      for (let j = Math.floor(cy) - 1; j <= Math.floor(cy) + 1; j++) {
        const px = i + 0.2 + 0.6 * r(i, j, 1);
        const py = j + 0.2 + 0.6 * r(i, j, 2);
        d1 = Math.min(d1, Math.hypot(cx - px, cy - py));
      }
    const g = Math.max(0, 1 - d1 * 1.6) * 255;
    return [g, g, g];
  });
const featherTex = () =>
  pixTex(
    "feather",
    128,
    256,
    (x, y) => {
      const u = x / 128 - 0.5;
      const vv = y / 256;
      const half = 0.5 * Math.sin(Math.PI * Math.min(1, vv * 1.15)) * (0.55 + 0.45 * vv);
      const inside = Math.abs(u) < half;
      const vane = 200 + 40 * Math.sin(vv * 90 + Math.abs(u) * 30);
      const shaft = Math.abs(u) < 0.02;
      const a = inside ? 255 : 0;
      const g = shaft ? 255 : vane;
      return [g, g, g, a];
    },
    true,
  );

/* ---------- geometry helpers ---------- */
const Y = v(0, 1, 0);
const Seg: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; r0: number; r1: number; mat: THREE.Material; joint?: number }> = ({ a, b, r0, r1, mat, joint }) => {
  const d = b.clone().sub(a);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  return (
    <>
      <mesh position={mid} quaternion={q} material={mat} castShadow receiveShadow>
        <cylinderGeometry args={[r1, r0, len, 16, 1]} />
      </mesh>
      {joint !== undefined && (
        <mesh position={b} scale={joint} material={mat} castShadow>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
      )}
    </>
  );
};
const Blob: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; r: number; mat: THREE.Material }> = ({ a, b, r, mat }) => {
  const d = b.clone().sub(a);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  return (
    <mesh position={mid} quaternion={q} scale={[r, len / 2 + r * 0.3, r]} material={mat} castShadow receiveShadow>
      <sphereGeometry args={[1, 20, 16]} />
    </mesh>
  );
};

export type Keys = [number, number][];
export const keyAt = (keys: Keys, u: number) => {
  if (u <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (u <= keys[i + 1][0]) {
      const k = (u - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
      return lerp(keys[i][1], keys[i + 1][1], smooth(k));
    }
  }
  return keys[keys.length - 1][1];
};

/** A smooth body: rings swept along the spine curve, coloured back -> belly. */
export const buildTube = (curve: THREE.Curve<THREE.Vector3>, radius: Keys, hS: number, wS: number, back: THREE.Color, belly: THREE.Color, stripe: THREE.Color | null, NS = 90, NR = 28) => {
  const pos: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const tmp = new THREE.Color();
  let side = v(0, 0, 1);
  for (let i = 0; i <= NS; i++) {
    const u = i / NS;
    const c = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    side = t.clone().cross(Y);
    if (side.lengthSq() < 1e-6) side = v(0, 0, 1);
    side.normalize();
    const nrm = side.clone().cross(t).normalize();
    const r = keyAt(radius, u);
    for (let j = 0; j <= NR; j++) {
      const th = (j / NR) * Math.PI * 2;
      const s = Math.sin(th);
      const k = Math.cos(th);
      const hy = s < 0 ? hS * 0.92 : hS;
      const p = c.clone().addScaledVector(side, k * r * wS).addScaledVector(nrm, s * r * hy);
      pos.push(p.x, p.y, p.z);
      const bel = smooth((-s + 0.15) / 0.7);
      tmp.copy(back).lerp(belly, bel);
      if (stripe && s > 0.35 && Math.sin(u * 60) > 0.55) tmp.lerp(stripe, 0.55 * (1 - bel));
      col.push(tmp.r, tmp.g, tmp.b);
      uv.push(u * 14, j / NR * 3);
    }
  }
  for (let i = 0; i < NS; i++)
    for (let j = 0; j < NR; j++) {
      const a = i * (NR + 1) + j;
      const b = a + NR + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
export const useDisposable = (g: THREE.BufferGeometry) => {
  useEffect(() => () => g.dispose(), [g]);
  return g;
};

/* ---------- theropods: Biscuit (T. rex) and the raptors ---------- */
export type DinoPose = {
  phase?: number; // walk cycle, in cycles
  walk?: number; // 0..1
  headYaw?: number;
  headPitch?: number;
  headTilt?: number;
  neckDip?: number; // lowers the neck and head (radians)
  jaw?: number; // 0..1
  tail?: number; // slow sway amount
  wag?: number; // fast happy wag amount
  t?: number; // seconds, drives sway/wag/breathing
  sit?: number; // 0..1
  blink?: number;
  cross?: number; // 0..1 cross-eyed
  lookX?: number;
  lookY?: number;
  lick?: number; // 0..1 tongue out
  crouch?: number; // 0..1 lower the body (stalking)
  peck?: number; // raptor: head bobbing down
};
type Spec = {
  spine: [number, number][];
  radius: Keys;
  hS: number;
  wS: number;
  hip: V3;
  thigh: number;
  shin: number;
  ankle: [number, number];
  toe: number;
  stride: number;
  shoulder: V3;
  arm: number;
  head: number; // scale of the head kit (1 = T. rex)
  snout: number; // snout length factor
  eye: number;
  back: string;
  belly: string;
  stripe?: string;
  limb: string;
  feathers?: boolean;
  wing?: string;
};
export const REX: Spec = {
  spine: [
    [-7.2, 2.5],
    [-5.6, 3.05],
    [-3.8, 3.5],
    [-2.0, 3.78],
    [-0.4, 3.92],
    [1.0, 3.95],
    [2.1, 3.85],
    [2.9, 4.05],
    [3.4, 4.45],
  ],
  radius: [
    [0, 0.05],
    [0.15, 0.24],
    [0.35, 0.6],
    [0.52, 0.95],
    [0.66, 1.15],
    [0.78, 1.0],
    [0.88, 0.6],
    [1, 0.4],
  ],
  hS: 1.15,
  wS: 0.85,
  hip: [0.05, 3.45, 0.62],
  thigh: 1.8,
  shin: 1.7,
  ankle: [-0.6, 0.78],
  toe: 0.62,
  stride: 3.1,
  shoulder: [2.15, 3.3, 0.55],
  arm: 0.55,
  head: 1.2,
  snout: 1,
  eye: 1,
  back: "#4f7428",
  belly: "#bdb276",
  stripe: "#34501c",
  limb: "#4a6c26",
};
export const RAPTOR: Spec = {
  spine: [
    [-1.2, 0.48],
    [-0.85, 0.52],
    [-0.5, 0.55],
    [-0.18, 0.56],
    [0.1, 0.57],
    [0.28, 0.62],
    [0.4, 0.74],
    [0.47, 0.84],
  ],
  radius: [
    [0, 0.012],
    [0.3, 0.045],
    [0.55, 0.1],
    [0.7, 0.12],
    [0.84, 0.07],
    [1, 0.05],
  ],
  hS: 1.1,
  wS: 0.85,
  hip: [0.02, 0.5, 0.07],
  thigh: 0.24,
  shin: 0.25,
  ankle: [-0.07, 0.13],
  toe: 0.09,
  stride: 0.42,
  shoulder: [0.3, 0.55, 0.08],
  arm: 0.14,
  head: 0.13,
  snout: 1.35,
  eye: 0.85,
  back: "#7b5a36",
  belly: "#e2d4b4",
  stripe: "#4a3420",
  limb: "#5e4a36",
  feathers: true,
  wing: "#2e6e8e",
};

const ik2 = (hip: THREE.Vector3, ank: THREE.Vector3, l1: number, l2: number) => {
  const dx = ank.x - hip.x;
  const dy = ank.y - hip.y;
  let d = Math.hypot(dx, dy);
  d = Math.min(d, l1 + l2 - 1e-3);
  const a = Math.atan2(dy, dx);
  const al = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  return v(hip.x + l1 * Math.cos(a + al), hip.y + l1 * Math.sin(a + al), lerp(hip.z, ank.z, 0.5));
};

export type DinoSolve = {
  curve: THREE.CatmullRomCurve3;
  head: { p: THREE.Vector3; q: THREE.Quaternion };
  legs: { hip: THREE.Vector3; knee: THREE.Vector3; ankle: THREE.Vector3; foot: THREE.Vector3; side: number; lift: number }[];
  arms: { sh: THREE.Vector3; el: THREE.Vector3; hand: THREE.Vector3; side: number }[];
};
export const solveDino = (spec: Spec, p: DinoPose): DinoSolve => {
  const t = p.t ?? 0;
  const walk = p.walk ?? 0;
  const phase = p.phase ?? 0;
  const sit = p.sit ?? 0;
  const crouch = p.crouch ?? 0;
  const L = spec.stride;
  const hipY = spec.hip[1];
  const sc = hipY / 3.45; // proportions relative to Biscuit
  const bob = -0.04 * hipY * Math.cos(phase * Math.PI * 4) * walk + Math.sin(t * 2.2) * 0.006 * hipY;
  const drop = sit * 0.42 * hipY + crouch * 0.12 * hipY;
  const pitch = sit * 0.2 - crouch * 0.05;
  const pivot = v(0, hipY, 0);
  const rot = (q: THREE.Vector3) => {
    const r = q.clone().sub(pivot);
    const c = Math.cos(pitch);
    const s = Math.sin(pitch);
    return v(r.x * c - r.y * s, r.x * s + r.y * c, r.z).add(pivot).add(v(0, bob - drop, 0));
  };
  // neck dip / raptor peck: rotate the front of the spine down about the shoulders
  const dip = (p.neckDip ?? 0) + (p.peck ?? 0);
  const npiv = spec.spine[spec.spine.length - 4];
  const tailAmt = (p.tail ?? 0) * 0.35 * sc + (p.wag ?? 0) * 0.9 * sc;
  const tailFreq = (p.wag ?? 0) > 0.01 ? 11 : 1.6;
  const pts = spec.spine.map(([x, y], i) => {
    let q = v(x, y, 0);
    if (i >= spec.spine.length - 3 && dip !== 0) {
      const r = q.clone().sub(v(npiv[0], npiv[1], 0));
      const c = Math.cos(-dip);
      const s = Math.sin(-dip);
      q = v(r.x * c - r.y * s + npiv[0], r.x * s + r.y * c + npiv[1], 0);
    }
    if (x < 0) {
      const k = Math.pow(-x / (-spec.spine[0][0]), 1.4);
      q.z = Math.sin(t * tailFreq - x * (0.5 / sc)) * tailAmt * k * 2;
    }
    q = rot(q);
    q.y = Math.max(q.y, 0.06 * hipY + (x < 0 ? keyAt(spec.radius, (i / (spec.spine.length - 1)) * 0.5) * spec.hS : 0));
    return q;
  });
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  // head
  const hp = curve.getPointAt(1);
  const tan = curve.getTangentAt(1);
  const base = new THREE.Quaternion().setFromUnitVectors(v(1, 0, 0), v(tan.x, tan.y, tan.z).normalize());
  const extra = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.headTilt ?? 0, p.headYaw ?? 0, -(p.headPitch ?? 0) - 0.25 * (1 - sit) + 0.1, "YZX"));
  const head = { p: hp, q: base.multiply(extra) };
  // legs
  const legs = [1, -1].map((side) => {
    const ph = (((phase + (side > 0 ? 0 : 0.5)) % 1) + 1) % 1;
    let fx: number;
    let lift = 0;
    if (ph < 0.6) fx = L / 2 - L * (ph / 0.6);
    else {
      const sw = (ph - 0.6) / 0.4;
      fx = -L / 2 + L * smooth(sw);
      lift = Math.sin(Math.PI * sw) * 0.2 * hipY;
    }
    const restX = 0.25 * sc;
    const sitFwd = sit * 0.55 * hipY;
    const foot = v(spec.hip[0] + lerp(restX, fx, walk) + sitFwd, lift * walk, side * spec.hip[2] * 1.05);
    const hip = rot(v(spec.hip[0], spec.hip[1], side * spec.hip[2]));
    const ab = v(lerp(spec.ankle[0], -spec.toe * 1.3, sit), lerp(spec.ankle[1], 0.1 * hipY, sit), 0);
    const ankle = foot.clone().add(ab);
    const knee = ik2(hip, ankle, spec.thigh, spec.shin);
    return { hip, knee, ankle, foot, side, lift };
  });
  const arms = [1, -1].map((side) => {
    const sh = rot(v(spec.shoulder[0], spec.shoulder[1], side * spec.shoulder[2]));
    const swing = Math.sin(t * 1.3 + side) * 0.08;
    const el = sh.clone().add(v(0.15 * spec.arm + swing * spec.arm, -0.75 * spec.arm, 0.15 * spec.arm * side));
    const hand = el.clone().add(v(0.8 * spec.arm, -0.25 * spec.arm, 0));
    return { sh, el, hand, side };
  });
  return { curve, head, legs, arms };
};

type Mats = { body: THREE.MeshPhysicalMaterial; limb: THREE.MeshStandardMaterial; claw: THREE.MeshStandardMaterial; eye: THREE.MeshPhysicalMaterial; iris: THREE.MeshStandardMaterial; pupil: THREE.MeshBasicMaterial; spec: THREE.MeshBasicMaterial; mouth: THREE.MeshStandardMaterial; tooth: THREE.MeshStandardMaterial; tongue: THREE.MeshPhysicalMaterial; feather: THREE.MeshStandardMaterial; wing: THREE.MeshStandardMaterial };
const makeMats = (spec: Spec, ghost: boolean): Mats => {
  if (ghost) {
    const g = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    return { body: g, limb: g, claw: g, eye: g, iris: g, pupil: g, spec: g, mouth: g, tooth: g, tongue: g, feather: g, wing: g } as unknown as Mats;
  }
  const bump = scaleBump().clone();
  bump.needsUpdate = true;
  bump.repeat.set(spec.feathers ? 3 : 1, spec.feathers ? 3 : 1);
  return {
    body: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: spec.feathers ? 0.95 : 0.62, bumpMap: bump, bumpScale: spec.feathers ? 0.6 : 2.2, sheen: 0.25, sheenColor: new THREE.Color("#e8f0c8"), sheenRoughness: 0.7, clearcoat: spec.feathers ? 0 : 0.15, clearcoatRoughness: 0.5 }),
    limb: new THREE.MeshStandardMaterial({ color: spec.limb, roughness: 0.7, bumpMap: bump, bumpScale: 1.4 }),
    claw: new THREE.MeshStandardMaterial({ color: "#2a241e", roughness: 0.4 }),
    eye: new THREE.MeshPhysicalMaterial({ color: "#fbf7ee", roughness: 0.15, clearcoat: 1 }),
    iris: new THREE.MeshStandardMaterial({ color: "#b8741c", roughness: 0.3 }),
    pupil: new THREE.MeshBasicMaterial({ color: "#0b0806" }),
    spec: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }),
    mouth: new THREE.MeshStandardMaterial({ color: "#5a1f22", roughness: 0.7, side: THREE.DoubleSide }),
    tooth: new THREE.MeshStandardMaterial({ color: "#f3ecd8", roughness: 0.35 }),
    tongue: new THREE.MeshPhysicalMaterial({ color: "#e0708a", roughness: 0.35, clearcoat: 0.6 }),
    feather: new THREE.MeshStandardMaterial({ color: spec.back, map: featherTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }),
    wing: new THREE.MeshStandardMaterial({ color: spec.wing ?? spec.back, map: featherTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 }),
  };
};
const unit = new THREE.SphereGeometry(1, 32, 24);
const Ball: React.FC<{ p: V3; s: V3; m: THREE.Material; r?: V3 }> = ({ p, s, m, r }) => <mesh geometry={unit} position={p} scale={s} rotation={r} material={m} castShadow />;

const Eye: React.FC<{ side: number; mats: Mats; s: number; blink: number; cross: number; lookX: number; lookY: number; lid: THREE.Material }> = ({ side, mats, s, blink, cross, lookX, lookY, lid }) => {
  const ix = 0.06 + cross * 0.06 + lookX * 0.03;
  const iz = side * (0.13 - cross * 0.05);
  const iy = lookY * 0.05 + cross * 0.02;
  return (
    <group scale={s}>
      <group scale={[1, 1 - 0.92 * blink, 1]}>
        <Ball p={[0, 0, 0]} s={[0.17, 0.17, 0.17]} m={mats.eye} />
        <Ball p={[ix, iy, iz * 0.7]} s={[0.07, 0.11, 0.11]} m={mats.iris} />
        <Ball p={[ix + 0.03, iy, iz * 0.82]} s={[0.05, 0.07, 0.07]} m={mats.pupil} />
        <Ball p={[ix + 0.06, iy + 0.05, iz * 0.85 + side * 0.01]} s={[0.022, 0.022, 0.022]} m={mats.spec} />
      </group>
      {/* heavy upper lid gives the "sleepy good boy" look; closes on blink */}
      <mesh rotation={[side * (0.5 + blink * 0.9), 0, 0.2]} material={lid} scale={0.182} castShadow>
        <sphereGeometry args={[1, 24, 16, 0, Math.PI * 2, 0, Math.PI * (0.32 + blink * 0.25)]} />
      </mesh>
    </group>
  );
};

/** Biscuit and friends. Position is the point under the hips; heading is rotation about y (0 = facing +x). */
export const Theropod: React.FC<{ spec: Spec; pose: DinoPose; position?: V3; heading?: number; scale?: number; collar?: boolean; ghost?: boolean; tint?: string }> = ({
  spec,
  pose,
  position = [0, 0, 0],
  heading = 0,
  scale = 1,
  collar,
  ghost = false,
  tint,
}) => {
  const mats = useMemo(() => makeMats(tint ? { ...spec, limb: tint } : spec, ghost), [spec, ghost, tint]);
  const s = solveDino(spec, pose);
  const backC = useMemo(() => new THREE.Color(tint ?? spec.back), [tint, spec.back]);
  const bellyC = useMemo(() => new THREE.Color(spec.belly), [spec.belly]);
  const stripeC = useMemo(() => (spec.stripe ? new THREE.Color(spec.stripe) : null), [spec.stripe]);
  const geo = useDisposable(buildTube(s.curve, spec.radius, spec.hS, spec.wS, backC, bellyC, stripeC));
  const lidMat = useMemo(() => (ghost ? mats.body : new THREE.MeshStandardMaterial({ color: (tint ? new THREE.Color(tint) : backC.clone()).multiplyScalar(0.95), roughness: 0.6 })), [ghost, mats, backC, tint]);
  const H = spec.head;
  const sn = spec.snout;
  const jaw = (pose.jaw ?? 0) * 0.5;
  const lick = pose.lick ?? 0;
  const blink = pose.blink ?? 0;
  const teeth = useMemo(() => {
    const out: { p: V3; s: number }[] = [];
    for (let i = 0; i < 9; i++) for (const sd of [1, -1]) out.push({ p: [0.95 + i * 0.1, -0.2, sd * (0.3 - i * 0.012)], s: 0.045 + 0.012 * Math.sin(i * 2.1) });
    return out;
  }, []);
  // collar sits around the neck near its base
  const cu = 0.9;
  const cp = s.curve.getPointAt(cu);
  const ct = s.curve.getTangentAt(cu).normalize();
  const cy = v(0, 0, 1).sub(ct.clone().multiplyScalar(ct.z)).normalize();
  const cx = new THREE.Vector3().crossVectors(cy, ct);
  const cq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(cx, cy, ct));
  const cr = keyAt(spec.radius, cu);
  const cRx = cr * spec.hS + 0.03;
  const cRy = cr * spec.wS + 0.03;
  const feathers = useMemo(() => {
    if (!spec.feathers) return [];
    const r = rng(5);
    return Array.from({ length: 14 }).map((_, i) => ({ u: 0.04 + i * 0.022, a: (r() - 0.5) * 0.5, l: 0.14 + r() * 0.06 }));
  }, [spec.feathers]);
  return (
    <group position={position} rotation={[0, heading, 0]} scale={scale}>
      <mesh geometry={geo} material={mats.body} castShadow receiveShadow />
      {/* head */}
      <group position={s.head.p} quaternion={s.head.q} scale={H}>
        <Ball p={[0.42, 0.12, 0]} s={[0.92, 0.6, 0.56]} m={lidMat} />
        <Ball p={[0.5 + 0.75 * sn, 0.0, 0]} s={[0.78 * sn, 0.36, 0.37]} m={lidMat} />
        <Ball p={[0.75, 0.47, 0.26]} s={[0.24, 0.1, 0.12]} m={lidMat} />
        <Ball p={[0.75, 0.47, -0.26]} s={[0.24, 0.1, 0.12]} m={lidMat} />
        {[1, -1].map((sd) => (
          <group key={sd} position={[0.74, 0.3, sd * 0.36]}>
            <Eye side={sd} mats={mats} s={spec.eye} blink={blink} cross={pose.cross ?? 0} lookX={pose.lookX ?? 0} lookY={pose.lookY ?? 0} lid={lidMat} />
          </group>
        ))}
        {[1, -1].map((sd) => (
          <Ball key={sd} p={[0.5 + 1.42 * sn, 0.14, sd * 0.12]} s={[0.04, 0.025, 0.03]} m={mats.pupil} />
        ))}
        {/* upper teeth (only Biscuit shows them) */}
        {sn === 1 && teeth.map((tt, i) => (
          <mesh key={i} position={tt.p} rotation={[Math.PI, 0, 0]} material={mats.tooth}>
            <coneGeometry args={[tt.s * 0.5, tt.s * 1.6, 6]} />
          </mesh>
        ))}
        {/* mouth interior + jaw */}
        <Ball p={[0.95, -0.17, 0]} s={[0.7 * sn, 0.06, 0.3]} m={mats.mouth} />
        <group position={[0.2, -0.16, 0]} rotation={[0, 0, -jaw]}>
          <Ball p={[0.5 + 0.2 * sn, -0.06, 0]} s={[0.9 * sn, 0.2, 0.37]} m={lidMat} />
          <Ball p={[0.55 + 0.2 * sn, 0.06, 0]} s={[0.75 * sn, 0.06, 0.28]} m={mats.mouth} />
          <group position={[0.45 + lick * 0.85, 0.08 + lick * 0.05, 0]} rotation={[0, 0, lick * 0.5]}>
            <Ball p={[0.2, 0, 0]} s={[0.45 + lick * 0.35, 0.07, 0.2]} m={mats.tongue} />
          </group>
        </group>
        {spec.feathers && (
          <>
            {[0, 1, 2].map((k) => (
              <mesh key={k} position={[0.25 - k * 0.12, 0.62, 0]} rotation={[0, 0, 0.9 + k * 0.25]} scale={[0.25, 0.8, 1]} material={mats.wing}>
                <planeGeometry args={[1, 1]} />
              </mesh>
            ))}
          </>
        )}
      </group>
      {/* legs */}
      {s.legs.map((l) => (
        <group key={l.side}>
          <Blob a={l.hip} b={l.knee} r={spec.hip[1] * (spec.feathers ? 0.12 : 0.19)} mat={mats.limb} />
          <Seg a={l.knee} b={l.ankle} r0={spec.hip[1] * 0.11} r1={spec.hip[1] * 0.07} mat={mats.limb} joint={spec.hip[1] * 0.075} />
          <Seg a={l.ankle} b={l.foot.clone().add(v(0, spec.hip[1] * 0.04, 0))} r0={spec.hip[1] * 0.065} r1={spec.hip[1] * 0.05} mat={mats.limb} joint={spec.hip[1] * 0.06} />
          {[-0.32, 0, 0.32].map((a, i) => {
            const len = spec.toe * (i === 1 ? 1 : 0.8);
            const tip = l.foot.clone().add(v(Math.cos(a) * len, spec.hip[1] * 0.02, Math.sin(a) * len * l.side));
            const base = l.foot.clone().add(v(0, spec.hip[1] * 0.04, 0));
            return (
              <group key={i}>
                <Seg a={base} b={tip} r0={spec.hip[1] * 0.04} r1={spec.hip[1] * 0.028} mat={mats.limb} joint={spec.hip[1] * 0.03} />
                <mesh position={tip.clone().add(v(Math.cos(a) * spec.toe * 0.12, 0, Math.sin(a) * spec.toe * 0.12 * l.side))} rotation={[0, -a * l.side, -Math.PI / 2]} material={mats.claw}>
                  <coneGeometry args={[spec.hip[1] * 0.025, spec.toe * 0.3, 8]} />
                </mesh>
              </group>
            );
          })}
          {spec.feathers && (
            // the raptor's raised sickle claw
            <mesh position={l.foot.clone().add(v(0.02, 0.05, 0))} rotation={[0, 0, -0.6]} material={mats.claw}>
              <coneGeometry args={[0.012, 0.07, 6]} />
            </mesh>
          )}
        </group>
      ))}
      {/* the famous tiny arms */}
      {s.arms.map((a) => (
        <group key={a.side}>
          <Seg a={a.sh} b={a.el} r0={spec.arm * 0.2} r1={spec.arm * 0.14} mat={mats.limb} joint={spec.arm * 0.14} />
          <Seg a={a.el} b={a.hand} r0={spec.arm * 0.13} r1={spec.arm * 0.1} mat={mats.limb} joint={spec.arm * 0.1} />
          {[0.12, -0.12].map((o) => (
            <mesh key={o} position={a.hand.clone().add(v(spec.arm * 0.12, -spec.arm * 0.05, o * spec.arm))} rotation={[0, 0, -Math.PI / 2 - 0.4]} material={mats.claw}>
              <coneGeometry args={[spec.arm * 0.05, spec.arm * 0.22, 6]} />
            </mesh>
          ))}
          {spec.feathers && (
            <mesh position={a.el.clone().add(v(0, -0.02, a.side * 0.02))} rotation={[Math.PI / 2, 0, 2.1]} scale={[0.09, 0.26, 1]} material={mats.wing}>
              <planeGeometry args={[1, 1]} />
            </mesh>
          )}
        </group>
      ))}
      {/* raptor tail fan */}
      {feathers.map((f, i) => {
        const p = s.curve.getPointAt(f.u);
        return [1, -1].map((sd) => (
          <mesh key={`${i}${sd}`} position={p} rotation={[Math.PI / 2, 0, Math.PI / 2 + sd * (0.9 + f.a)]} scale={[f.l * 0.5, f.l, 1]} material={i % 3 === 0 ? mats.wing : mats.feather}>
            <planeGeometry args={[1, 1]} />
          </mesh>
        ));
      })}
      {collar && !ghost && (
        <group position={cp} quaternion={cq}>
          <mesh scale={[cRx, cRy, 1]}>
            <torusGeometry args={[1, 0.08, 12, 48]} />
            <meshPhysicalMaterial color="#d9262e" roughness={0.45} clearcoat={0.6} />
          </mesh>
          {/* studs */}
          {Array.from({ length: 14 }).map((_, i) => {
            const a = (i / 14) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * (cRx + 0.07), Math.sin(a) * (cRy + 0.07), 0]}>
                <sphereGeometry args={[0.035, 8, 6]} />
                <meshStandardMaterial color="#e8d68a" metalness={1} roughness={0.25} />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
};
/** World position of the collar tag (where the leash clips on). */
export const collarAt = (spec: Spec, pose: DinoPose, position: V3, heading: number, scale = 1) => {
  const s = solveDino(spec, pose);
  const u = 0.9;
  const p = s.curve.getPointAt(u);
  const r = keyAt(spec.radius, u) * spec.hS;
  const local = p.add(v(0, -r - 0.12, 0)).multiplyScalar(scale);
  local.applyAxisAngle(Y, heading);
  return local.add(v(...position));
};
export const headAt = (spec: Spec, pose: DinoPose, position: V3, heading: number, scale = 1, offset: V3 = [0.9, 0.2, 0]) => {
  const s = solveDino(spec, pose);
  const local = v(...offset).multiplyScalar(spec.head).applyQuaternion(s.head.q).add(s.head.p).multiplyScalar(scale);
  local.applyAxisAngle(Y, heading);
  return local.add(v(...position));
};

/* ---------- the name tag ---------- */
const tagTex = () => {
  if (!texCache.has("tag")) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 640;
    const g = c.getContext("2d")!;
    const grd = g.createLinearGradient(0, 0, 1024, 640);
    grd.addColorStop(0, "#f7e08a");
    grd.addColorStop(0.5, "#d9ad3c");
    grd.addColorStop(1, "#f2d272");
    g.fillStyle = grd;
    // bone shape
    g.beginPath();
    for (const [x, y] of [
      [150, 170],
      [150, 470],
      [874, 170],
      [874, 470],
    ])
      g.arc(x, y, 150, 0, Math.PI * 2);
    g.fill();
    g.fillRect(150, 110, 724, 420);
    g.fillStyle = "#5a3e10";
    g.textAlign = "center";
    g.font = "800 150px Inter, Arial, sans-serif";
    g.fillText("BISCUIT", 512, 300);
    g.font = "italic 700 62px Inter, Arial, sans-serif";
    g.fillText("Good boy (mostly)", 512, 395);
    g.font = "800 58px Inter, Arial, sans-serif";
    g.fillText("IF FOUND, CALL PIP", 512, 480);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    texCache.set("tag", t);
  }
  return texCache.get("tag")!;
};
export const Tag: React.FC<{ position: V3; heading: number; swing: number; s?: number }> = ({ position, heading, swing, s = 1 }) => (
  <group position={position} rotation={[0, heading, 0]}>
    <group rotation={[0, Math.PI / 2, swing]}>
      <mesh position={[0, 0.08 * s, 0]}>
        <torusGeometry args={[0.07 * s, 0.015 * s, 8, 20]} />
        <meshStandardMaterial color="#e8d68a" metalness={1} roughness={0.25} />
      </mesh>
      <mesh position={[0, -0.25 * s, 0.01]}>
        <planeGeometry args={[0.8 * s, 0.5 * s]} />
        <meshPhysicalMaterial map={tagTex()} transparent alphaTest={0.4} metalness={0.6} roughness={0.3} clearcoat={1} side={THREE.DoubleSide} />
      </mesh>
    </group>
  </group>
);

/* ---------- sauropod ---------- */
const SAURO_SPINE: [number, number][] = [
  [-15, 2.4],
  [-11, 4.6],
  [-7, 6.1],
  [-3, 6.9],
  [0, 7.1],
  [3, 7.0],
  [5.5, 7.6],
  [7.4, 9.6],
  [8.8, 12.2],
  [9.8, 13.6],
];
const SAURO_R: Keys = [
  [0, 0.1],
  [0.2, 0.7],
  [0.42, 1.8],
  [0.55, 2.4],
  [0.64, 2.2],
  [0.72, 1.2],
  [0.85, 0.62],
  [1, 0.4],
];
export const Sauropod: React.FC<{ position: V3; heading: number; t: number; walk: number; scale?: number }> = ({ position, heading, t, walk, scale = 1 }) => {
  const back = useMemo(() => new THREE.Color("#7d8b8a"), []);
  const belly = useMemo(() => new THREE.Color("#c9c2ae"), []);
  const stripe = useMemo(() => new THREE.Color("#5a6766"), []);
  const pts = SAURO_SPINE.map(([x, y]) => {
    const q = v(x, y, 0);
    if (x < 0) q.z = Math.sin(t * 1.2 - x * 0.15) * 0.8 * Math.pow(-x / 15, 1.5);
    if (x > 6) q.z = Math.sin(t * 0.8) * 0.4 * (x - 6) / 4;
    q.y += Math.sin(t * 4.4) * 0.08 * walk;
    return q;
  });
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const geo = useDisposable(buildTube(curve, SAURO_R, 1.05, 0.85, back, belly, stripe, 100, 28));
  const mats = useMemo(() => {
    const bump = scaleBump().clone();
    bump.needsUpdate = true;
    bump.repeat.set(2, 2);
    return {
      body: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.7, bumpMap: bump, bumpScale: 3, sheen: 0.3 }),
      leg: new THREE.MeshStandardMaterial({ color: "#727f7e", roughness: 0.75, bumpMap: bump, bumpScale: 2 }),
      eye: new THREE.MeshStandardMaterial({ color: "#14100c", roughness: 0.2 }),
    };
  }, []);
  const hp = curve.getPointAt(1);
  const legs: [number, number, number][] = [
    [3.6, 1, 0],
    [3.6, -1, 0.5],
    [-1.8, 1, 0.5],
    [-1.8, -1, 0],
  ];
  return (
    <group position={position} rotation={[0, heading, 0]} scale={scale}>
      <mesh geometry={geo} material={mats.body} castShadow receiveShadow />
      <group position={hp}>
        <Ball p={[0.6, 0.1, 0]} s={[1.0, 0.48, 0.5]} m={mats.leg} />
        <Ball p={[0.95, 0.3, 0.32]} s={[0.07, 0.07, 0.07]} m={mats.eye} />
        <Ball p={[0.95, 0.3, -0.32]} s={[0.07, 0.07, 0.07]} m={mats.eye} />
      </group>
      {legs.map(([x, sd, off], i) => {
        const sw = Math.sin((t * 0.7 + off) * Math.PI * 2) * 0.22 * walk;
        const top = v(x, 6.2, sd * 1.5);
        const foot = v(x + Math.sin(sw) * 6, 0.4 + Math.max(0, Math.cos((t * 0.7 + off) * Math.PI * 2)) * 0.3 * walk, sd * 1.6);
        return (
          <group key={i}>
            <Seg a={top} b={foot} r0={1.05} r1={0.75} mat={mats.leg} joint={0.8} />
          </group>
        );
      })}
    </group>
  );
};

/* ---------- pterosaur ---------- */
const wingGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(0.15, 0.1);
  s.lineTo(0.35, 1.3);
  s.lineTo(0.05, 2.7);
  s.quadraticCurveTo(-0.2, 1.6, -0.55, 0.9);
  s.lineTo(-0.5, 0.1);
  s.closePath();
  const g = new THREE.ShapeGeometry(s, 12);
  g.rotateX(Math.PI / 2); // shape y -> world z (out along the wing)
  return g;
})();
export const Pterosaur: React.FC<{ position: V3; heading: number; flap: number; pitch?: number; carry?: React.ReactNode }> = ({ position, heading, flap, pitch = 0, carry }) => {
  const m = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: "#c79a62", roughness: 0.8 }),
      mem: new THREE.MeshStandardMaterial({ color: "#8a5634", roughness: 0.7, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }),
      beak: new THREE.MeshStandardMaterial({ color: "#e0b45a", roughness: 0.5 }),
      crest: new THREE.MeshStandardMaterial({ color: "#c2432c", roughness: 0.6, side: THREE.DoubleSide }),
      eye: new THREE.MeshBasicMaterial({ color: "#100c08" }),
    }),
    [],
  );
  return (
    <group position={position} rotation={[0, heading, pitch]}>
      <Ball p={[0, 0, 0]} s={[0.5, 0.17, 0.17]} m={m.body} />
      <Ball p={[0.55, 0.12, 0]} s={[0.18, 0.1, 0.1]} m={m.body} />
      <group position={[0.68, 0.18, 0]} rotation={[0, 0, -0.15]}>
        <Ball p={[0.05, 0, 0]} s={[0.17, 0.11, 0.1]} m={m.body} />
        <mesh position={[0.45, -0.02, 0]} rotation={[0, 0, -Math.PI / 2]} material={m.beak}>
          <coneGeometry args={[0.07, 0.7, 10]} />
        </mesh>
        <mesh position={[-0.35, 0.12, 0]} rotation={[0, 0, 0]} material={m.crest}>
          <shapeGeometry args={[(() => { const s = new THREE.Shape(); s.moveTo(0.3, 0); s.lineTo(-0.35, 0.18); s.lineTo(0.25, 0.1); s.closePath(); return s; })()]} />
        </mesh>
        <Ball p={[0.08, 0.04, 0.08]} s={[0.025, 0.025, 0.025]} m={m.eye} />
        <Ball p={[0.08, 0.04, -0.08]} s={[0.025, 0.025, 0.025]} m={m.eye} />
      </group>
      {[1, -1].map((sd) => (
        <group key={sd} rotation={[sd * flap, 0, 0]} scale={[1, 1, sd]}>
          <mesh geometry={wingGeo} material={m.mem} castShadow />
        </group>
      ))}
      <group position={[-0.1, -0.2, 0]}>{carry}</group>
    </group>
  );
};

/* ---------- pigeon ---------- */
export const Pigeon: React.FC<{ position: V3; heading: number; flap: number; wingsOut: number; s?: number; bob?: number }> = ({ position, heading, flap, wingsOut, s = 1, bob = 0 }) => {
  const m = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: "#8f96a3", roughness: 0.8 }),
      dark: new THREE.MeshStandardMaterial({ color: "#5d6370", roughness: 0.8 }),
      neck: new THREE.MeshPhysicalMaterial({ color: "#3f6b5a", roughness: 0.35, iridescence: 1, iridescenceIOR: 1.6, sheen: 1, sheenColor: new THREE.Color("#a050c0") }),
      beak: new THREE.MeshStandardMaterial({ color: "#2b2a2a", roughness: 0.5 }),
      eye: new THREE.MeshStandardMaterial({ color: "#e86a1a", roughness: 0.2 }),
      pupil: new THREE.MeshBasicMaterial({ color: "#000" }),
      leg: new THREE.MeshStandardMaterial({ color: "#d4626a", roughness: 0.6 }),
      bar: new THREE.MeshStandardMaterial({ color: "#2a2c33", roughness: 0.8 }),
    }),
    [],
  );
  return (
    <group position={position} rotation={[0, heading, 0]} scale={s}>
      <Ball p={[0, 0.14, 0]} s={[0.17, 0.11, 0.1]} m={m.body} />
      <Ball p={[0.11 + bob * 0.03, 0.22, 0]} s={[0.07, 0.08, 0.065]} m={m.neck} />
      <group position={[0.15 + bob * 0.05, 0.3, 0]}>
        <Ball p={[0, 0, 0]} s={[0.055, 0.05, 0.048]} m={m.body} />
        <mesh position={[0.065, -0.008, 0]} rotation={[0, 0, -Math.PI / 2]} material={m.beak}>
          <coneGeometry args={[0.012, 0.045, 8]} />
        </mesh>
        {[1, -1].map((sd) => (
          <group key={sd}>
            <Ball p={[0.025, 0.012, sd * 0.038]} s={[0.014, 0.014, 0.01]} m={m.eye} />
            <Ball p={[0.03, 0.012, sd * 0.045]} s={[0.006, 0.006, 0.004]} m={m.pupil} />
          </group>
        ))}
      </group>
      <Ball p={[-0.17, 0.15, 0]} s={[0.12, 0.02, 0.06]} m={m.dark} />
      {[1, -1].map((sd) =>
        wingsOut > 0.05 ? (
          <group key={sd} position={[0, 0.17, sd * 0.06]} rotation={[sd * (0.3 + flap), 0, 0]}>
            <mesh position={[-0.03, 0, sd * 0.17]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.17, 0.34 * wingsOut, 1]} material={m.dark}>
              <circleGeometry args={[0.5, 16]} />
            </mesh>
          </group>
        ) : (
          <group key={sd}>
            <Ball p={[-0.04, 0.16, sd * 0.08]} s={[0.13, 0.06, 0.03]} m={m.dark} />
            <Ball p={[-0.03, 0.17, sd * 0.1]} s={[0.02, 0.04, 0.005]} m={m.bar} />
            <Ball p={[-0.08, 0.17, sd * 0.1]} s={[0.02, 0.04, 0.005]} m={m.bar} />
          </group>
        ),
      )}
      {[1, -1].map((sd) => (
        <mesh key={sd} position={[0.01, 0.04, sd * 0.03]} material={m.leg}>
          <cylinderGeometry args={[0.008, 0.008, 0.08, 6]} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- a Cretaceous shrew-thing ---------- */
export const Shrew: React.FC<{ position: V3; heading: number; t: number; run: number }> = ({ position, heading, t, run }) => {
  const m = useMemo(
    () => ({
      fur: new THREE.MeshStandardMaterial({ color: "#7a5a40", roughness: 1 }),
      pink: new THREE.MeshStandardMaterial({ color: "#d99a94", roughness: 0.7 }),
      eye: new THREE.MeshPhysicalMaterial({ color: "#050505", roughness: 0.1, clearcoat: 1 }),
    }),
    [],
  );
  const hop = Math.abs(Math.sin(t * 22)) * 0.012 * run;
  return (
    <group position={[position[0], position[1] + hop, position[2]]} rotation={[0, heading, 0]}>
      <Ball p={[0, 0.04, 0]} s={[0.075, 0.042, 0.045]} m={m.fur} />
      <Ball p={[0.07, 0.05, 0]} s={[0.04, 0.032, 0.032]} m={m.fur} />
      <mesh position={[0.115, 0.045, 0]} rotation={[0, 0, -Math.PI / 2]} material={m.pink}>
        <coneGeometry args={[0.012, 0.04, 8]} />
      </mesh>
      {[1, -1].map((sd) => (
        <group key={sd}>
          <Ball p={[0.085, 0.065, sd * 0.022]} s={[0.008, 0.008, 0.008]} m={m.eye} />
          <Ball p={[0.06, 0.085, sd * 0.02]} s={[0.012, 0.014, 0.004]} m={m.pink} />
        </group>
      ))}
      <mesh position={[-0.13, 0.03, 0]} rotation={[0, 0, Math.PI / 2 + 0.2]} material={m.pink}>
        <cylinderGeometry args={[0.003, 0.006, 0.12, 6]} />
      </mesh>
    </group>
  );
};

/* ---------- small helpers for scenes ---------- */
export const Sandwich: React.FC<{ s?: number; bitten?: boolean }> = ({ s = 1, bitten }) => (
  <group scale={s}>
    <mesh position={[0, 0.03, 0]}>
      <boxGeometry args={[0.2, 0.03, 0.2]} />
      <meshStandardMaterial color="#e8c88a" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.055, 0]}>
      <boxGeometry args={[0.22, 0.02, 0.21]} />
      <meshStandardMaterial color="#6fb04a" roughness={0.7} />
    </mesh>
    <mesh position={[0, 0.08, 0]}>
      <boxGeometry args={[0.2, 0.03, 0.2]} />
      <meshStandardMaterial color="#e8c88a" roughness={0.9} />
    </mesh>
    {bitten && (
      <mesh position={[0.1, 0.06, 0.06]}>
        <sphereGeometry args={[0.06, 12, 8]} />
        <meshBasicMaterial color="#ffffff" colorWrite={false} />
      </mesh>
    )}
  </group>
);
const TURKEY_SKIN = new THREE.MeshPhysicalMaterial({ color: "#a65a1e", roughness: 0.45, clearcoat: 0.8 });
export const Turkey: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <group scale={s}>
    <Ball p={[0, 0, 0]} s={[0.32, 0.22, 0.26]} m={TURKEY_SKIN} />
    {[1, -1].map((sd) => (
      <group key={sd}>
        <mesh position={[0.3, 0.05, sd * 0.13]} rotation={[0, 0, -1.2]}>
          <cylinderGeometry args={[0.07, 0.04, 0.3, 10]} />
          <meshPhysicalMaterial color="#9a501a" roughness={0.45} clearcoat={0.8} />
        </mesh>
        <mesh position={[0.45, 0.12, sd * 0.13]}>
          <sphereGeometry args={[0.035, 8, 6]} />
          <meshStandardMaterial color="#f3ead6" />
        </mesh>
      </group>
    ))}
  </group>
);
export const PoopBag: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <group scale={s}>
    <mesh position={[0, -0.35, 0]} scale={[0.32, 0.42, 0.28]}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshPhysicalMaterial color="#2f7d3a" roughness={0.35} clearcoat={0.8} />
    </mesh>
    <mesh position={[0, 0.02, 0]}>
      <torusGeometry args={[0.06, 0.02, 6, 12]} />
      <meshStandardMaterial color="#2f7d3a" />
    </mesh>
  </group>
);
// noise3 is re-exported so scenes can jitter things deterministically without importing textures
export { noise3 };
