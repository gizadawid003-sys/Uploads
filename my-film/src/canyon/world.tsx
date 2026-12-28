import { useMemo } from "react";
import * as THREE from "three";
import { rng } from "../hop/materials";
import { fbm3, noise3 } from "../hop/textures";
import { buildTube, keyAt, Keys, useDisposable } from "../dino/creatures";
import { FULL, RIM, lerp, smooth } from "./timeline";

export type V3 = [number, number, number];
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ---------------- texture helpers ---------------- */
const cache = new Map<string, THREE.Texture>();
const pixTex = (key: string, w: number, h: number, px: (u: number, v: number) => [number, number, number, number?], srgb = true) => {
  if (!cache.has(key)) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d")!;
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const [r, gg, b, a = 255] = px(x / w, y / h);
        const i = (y * w + x) * 4;
        img.data[i] = r;
        img.data[i + 1] = gg;
        img.data[i + 2] = b;
        img.data[i + 3] = a;
      }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    cache.set(key, t);
  }
  return cache.get(key)!;
};
const repT = (t: THREE.Texture, x: number, y: number) => {
  const c = t.clone();
  c.repeat.set(x, y);
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  c.needsUpdate = true;
  return c;
};

/* ---------------- the canyon ---------------- */
// river centre line (the canyon runs along z)
export const cx = (z: number) => 700 * Math.sin(z / 3100) + 220 * Math.sin(z / 1100 + 1.3);
const halfW = (z: number, side: number) => 2900 + 1500 * fbm3(z * 0.00035, side * 3.1, 1.7, 3);
// stepped Grand-Canyon profile: inner gorge, Tonto platform, Redwall cliff, Supai slopes, Coconino cliff, rim
const PROFILE: [number, number][] = [
  [0, 0],
  [0.04, 0.015],
  [0.1, 0.22],
  [0.14, 0.27],
  [0.33, 0.32],
  [0.37, 0.56],
  [0.42, 0.6],
  [0.62, 0.74],
  [0.7, 0.82],
  [0.75, 0.84],
  [0.79, 0.9],
  [0.83, 0.985],
  [1.0, 1.0],
];
const profile = (u: number) => {
  if (u >= 1) return 1 + Math.min(0.02, (u - 1) * 0.05);
  for (let i = 0; i < PROFILE.length - 1; i++) {
    const [u0, h0] = PROFILE[i];
    const [u1, h1] = PROFILE[i + 1];
    if (u <= u1) return h0 + (h1 - h0) * ((u - u0) / (u1 - u0));
  }
  return 1;
};
export const groundY = (x: number, z: number) => {
  const dx = x - cx(z);
  const side = dx < 0 ? -1 : 1;
  const warp = 0.07 * fbm3(x * 0.0016, z * 0.0016, 3.3, 3);
  const u = Math.abs(dx) / halfW(z, side) + warp;
  return profile(Math.max(0, u)) * RIM + 22 * fbm3(x * 0.008, z * 0.008, 7.1, 3);
};
// rock strata by height
const STRATA: [number, number[]][] = [
  [0.0, [66, 56, 62]], // Vishnu schist
  [0.18, [118, 88, 62]], // Tapeats sandstone
  [0.24, [138, 132, 104]], // Bright Angel shale
  [0.34, [150, 130, 108]], // Muav
  [0.42, [176, 82, 58]], // Redwall
  [0.58, [182, 98, 64]], // Supai
  [0.75, [178, 80, 54]], // Hermit
  [0.82, [226, 200, 156]], // Coconino
  [0.9, [204, 180, 142]], // Kaibab
];
export const strataColor = (y: number, x: number, z: number) => {
  const h = y / RIM + 0.012 * noise3(x * 0.004, z * 0.004, 1.3);
  let c = STRATA[0][1];
  for (const [at, col] of STRATA) if (h >= at) c = col;
  const thin = 0.9 + 0.1 * Math.sin(y * 0.8 + noise3(x * 0.01, z * 0.01, 2) * 3);
  const blot = 0.92 + 0.12 * noise3(x * 0.02, y * 0.02, z * 0.02);
  return c.map((k) => Math.min(255, k * thin * blot));
};
const Z0 = -11000;
const Z1 = 7000;
const XW = 7600;
export const DAM_N = 5200; // near (south) plug
export const DAM_F = -9000; // far (north) plug
const canyonGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const SX = 470;
    const SZ = 540;
    const geo = new THREE.PlaneGeometry(XW * 2, Z1 - Z0, SX, SZ);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, (Z0 + Z1) / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    const e = 30;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = groundY(x, z);
      pos.setY(i, y);
      const sl = Math.hypot(groundY(x + e, z) - y, groundY(x, z + e) - y) / e; // slope
      let c = strataColor(y, x, z);
      if (sl < 0.35) {
        // benches and the plateau: dusty, scrubby
        const scrub = y > RIM * 0.97 ? Math.max(0, noise3(x * 0.03, z * 0.03, 4)) : 0;
        c = c.map((k, j) => lerp(k, [168, 146, 112][j], 0.35) * (1 - scrub * 0.55) + [70, 84, 48][j] * scrub * 0.55);
      }
      col[i * 3] = c[0] / 255;
      col[i * 3 + 1] = c[1] / 255;
      col[i * 3 + 2] = c[2] / 255;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    g = geo;
    return g;
  };
})();
const grainTex = () =>
  pixTex(
    "cgrain",
    512,
    512,
    (u, w) => {
      const n = noise3(u * 48, w * 48, 1) * 0.5 + noise3(u * 140, w * 140, 4) * 0.35;
      const g = 222 + n * 45;
      return [g, g, g];
    },
  );
const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
export const Canyon: React.FC = () => {
  const mat = useMemo(() => {
    rockMat.map = repT(grainTex(), 160, 190);
    return rockMat;
  }, []);
  return (
    <>
      <mesh geometry={canyonGeo()} material={mat} receiveShadow castShadow />
      {/* plateau out to the horizon around the terrain patch */}
      {[
        [0, Z0 - 20000, 80000, 40000],
        [0, Z1 + 20000, 80000, 40000],
        [-XW - 20000, (Z0 + Z1) / 2, 40000, Z1 - Z0],
        [XW + 20000, (Z0 + Z1) / 2, 40000, Z1 - Z0],
      ].map(([x, z, w, d], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, RIM + 10, z]}>
          <planeGeometry args={[w, d]} />
          <meshStandardMaterial color="#a8916c" roughness={1} />
        </mesh>
      ))}
    </>
  );
};
/** Point on the canyon wall at height y, on a side (-1 west, +1 east), at z. */
export const wallAt = (z: number, side: number, y: number) => {
  let lo = 0;
  let hi = 9000;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (groundY(cx(z) + side * m, z) < y) lo = m;
    else hi = m;
  }
  return cx(z) + side * lo;
};

/* ---------------- water ---------------- */
const waterNormal = () =>
  pixTex(
    "cwaterN",
    512,
    512,
    (a, b) => {
      const h = (p: number, q: number) => {
        // tileable: sample noise on a torus
        const A = p * Math.PI * 2;
        const B = q * Math.PI * 2;
        return fbm3(Math.cos(A) * 1.6 + 5, Math.sin(A) * 1.6 + Math.cos(B) * 1.6, Math.sin(B) * 1.6, 4);
      };
      const e = 1 / 512;
      const dx = (h(a + e, b) - h(a - e, b)) * 30;
      const dy = (h(a, b + e) - h(a, b - e)) * 30;
      const n = new THREE.Vector3(-dx, -dy, 1).normalize();
      return [(n.x * 0.5 + 0.5) * 255, (n.y * 0.5 + 0.5) * 255, (n.z * 0.5 + 0.5) * 255];
    },
    false,
  );
export const Water: React.FC<{ level: number; t: number; tile?: number; opacity?: number; color?: string; z0?: number; z1?: number }> = ({
  level,
  t,
  tile = 40,
  opacity = 0.9,
  color = "#0f4a5a",
  z0 = DAM_F,
  z1 = DAM_N,
}) => {
  const n = useMemo(() => repT(waterNormal(), tile, tile), [tile]);
  n.offset.set(t * 0.012, t * 0.007);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, level, (z0 + z1) / 2]} receiveShadow renderOrder={2} userData={{ reflect: 1 }}>
      <planeGeometry args={[XW * 2, z1 - z0]} />
      <meshPhysicalMaterial color={color} roughness={0.08} metalness={0} clearcoat={1} clearcoatRoughness={0.06} envMapIntensity={0.5} normalMap={n} normalScale={new THREE.Vector2(0.3, 0.3)} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
};
/** A small, finer water patch for close-ups (sharper ripples near the camera). */
export const NearWater: React.FC<{ level: number; t: number; at: V3; size?: number; opacity?: number }> = ({ level, t, at, size = 400, opacity = 0.9 }) => {
  const n = useMemo(() => repT(waterNormal(), size / 9, size / 9), [size]);
  n.offset.set(t * 0.03, t * 0.018);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[at[0], level + 0.01, at[2]]} receiveShadow renderOrder={3} userData={{ reflect: 1 }}>
      <circleGeometry args={[size / 2, 64]} />
      <meshPhysicalMaterial color="#0c5a6c" roughness={0.06} clearcoat={1} clearcoatRoughness={0.05} envMapIntensity={0.32} normalMap={n} normalScale={new THREE.Vector2(0.32, 0.32)} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
};

/* ---------------- dams, Hoover for scale, towers ---------------- */
const concrete = new THREE.MeshStandardMaterial({ color: "#cfc8bc", roughness: 0.85 });
export const Dam: React.FC<{ z: number; facing: number; rise?: number }> = ({ z, facing, rise = 1 }) => {
  // an arch of blocks spanning rim to rim
  const W = 2 * Math.max(wallAt(z, -1, RIM - 5) - cx(z), cx(z) - wallAt(z, 1, RIM - 5)) * 0.5 + 900;
  const H = RIM + 30;
  const segs = 24;
  return (
    <group position={[cx(z), -H * (1 - rise), z]}>
      {Array.from({ length: segs }).map((_, i) => {
        const a = (i / (segs - 1) - 0.5) * 1.0;
        const x = Math.sin(a) * W;
        const dz = (1 - Math.cos(a)) * W * 0.35 * facing;
        return (
          <mesh key={i} position={[x, H / 2, dz]} rotation={[0, -a * facing, 0]} material={concrete} castShadow receiveShadow>
            <boxGeometry args={[(W * 1.05) / segs * 1.08, H, 220]} />
          </mesh>
        );
      })}
      {/* walkway on top */}
      <mesh position={[0, H + 6, 0]}>
        <boxGeometry args={[W * 2.1, 12, 60]} />
        <meshStandardMaterial color="#b9b2a6" roughness={0.8} />
      </mesh>
    </group>
  );
};
/** Hoover Dam to scale: 221 m tall, 379 m across the crest. */
export const Hoover: React.FC<{ position: V3; facing: number }> = ({ position, facing }) => (
  <group position={position} rotation={[0, facing, 0]}>
    <mesh position={[0, 110, 0]} material={concrete} castShadow>
      <boxGeometry args={[379, 221, 60]} />
    </mesh>
    <mesh position={[0, 60, 70]} rotation={[0.45, 0, 0]} material={concrete} castShadow>
      <boxGeometry args={[340, 200, 40]} />
    </mesh>
  </group>
);
const glassMat = new THREE.MeshPhysicalMaterial({ color: "#9fc3d6", metalness: 0.6, roughness: 0.12, clearcoat: 1 });
/** A generic 828 m supertall, stepped and tapering. */
export const Tower: React.FC<{ position: V3; s?: number }> = ({ position, s = 1 }) => {
  const tiers = [
    [0, 180, 75],
    [180, 340, 60],
    [340, 480, 46],
    [480, 590, 34],
    [590, 660, 22],
    [660, 828, 6],
  ];
  return (
    <group position={position} scale={s}>
      {tiers.map(([a, b, r], i) => (
        <mesh key={i} position={[0, (a + b) / 2, 0]} material={glassMat} castShadow>
          {i === tiers.length - 1 ? <coneGeometry args={[r * 2, b - a, 8]} /> : <cylinderGeometry args={[r * 0.85, r, b - a, 6]} />}
        </mesh>
      ))}
    </group>
  );
};

/* ---------------- a close-up cliff + the glass Skywalk ---------------- */
// stepped ledges: each bed juts out, undercut below (sawtooth in height)
const ledges = (x: number, wy: number) => {
  const q = wy * 0.13 + 0.8 * fbm3(x * 0.01, wy * 0.004, 11, 2);
  const f = q - Math.floor(q);
  return 3.2 * Math.pow(f, 3);
};
export const CliffFace: React.FC<{ position: V3; rotY: number; w?: number; h?: number; y0?: number }> = ({ position, rotY, w = 420, h = 260, y0 = FULL - 160 }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 260, 220);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const yl = pos.getY(i);
      const wy = y0 + yl + h / 2;
      const d = 6 * fbm3(x * 0.03, wy * 0.03, 1, 4) + 2.5 * Math.sin(wy * 0.35 + fbm3(x * 0.02, wy * 0.05, 3) * 4) + 10 * fbm3(x * 0.006, wy * 0.008, 5, 2) + ledges(x, wy);
      pos.setZ(i, d);
      const c = strataColor(wy, x, 0);
      const joint = Math.pow(1 - Math.abs(Math.sin(x * 0.11 + 2 * fbm3(x * 0.01, wy * 0.01, 9, 2))), 8);
      pos.setZ(i, pos.getZ(i) - 2.5 * joint);
      const varnish = Math.max(0, fbm3(x * 0.06, wy * 0.006, 7, 3)) * 1.6 + joint * 0.6;
      const ledge = 0.86 + 0.14 * Math.sin(wy * 0.9 + 2 * fbm3(x * 0.02, wy * 0.02, 8, 2));
      const k = (1 - 0.28 * Math.min(1, varnish)) * ledge;
      col[i * 3] = (c[0] * k) / 255;
      col[i * 3 + 1] = (c[1] * k * 0.97) / 255;
      col[i * 3 + 2] = (c[2] * k * 0.93) / 255;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [w, h, y0]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, map: repT(grainTex(), w / 14, h / 14) }), [w, h]);
  return (
    <group position={[position[0], y0 + h / 2, position[2]]} rotation={[0, rotY, 0]}>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      {/* rubble cap to hide the top edge */}
      <mesh position={[0, h / 2, -20]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, 60]} />
        <meshStandardMaterial color="#c9b28e" roughness={1} />
      </mesh>
    </group>
  );
};
const steel = new THREE.MeshStandardMaterial({ color: "#8d949c", metalness: 0.6, roughness: 0.35 });
const skyGlass = new THREE.MeshPhysicalMaterial({ color: "#bfe6f2", transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0, clearcoat: 1, depthWrite: false });
/** Horseshoe glass walkway sticking out of a cliff. Local +z points out over the water. */
export const Skywalk: React.FC<{ position: V3; rotY: number }> = ({ position, rotY }) => {
  const R = 10;
  const L = 12;
  const W = 3;
  const arc = useMemo(() => {
    const out: { p: V3; r: number }[] = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI;
      out.push({ p: [Math.cos(a) * R, 0, L + Math.sin(a) * R], r: -a });
    }
    return out;
  }, []);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <mesh position={[sd * R, 0, L / 2]} material={skyGlass}>
            <boxGeometry args={[W, 0.08, L]} />
          </mesh>
          {[-1, 1].map((e) => (
            <mesh key={e} position={[sd * R + e * (W / 2 - 0.15), -0.3, L / 2]} material={steel} castShadow>
              <boxGeometry args={[0.3, 0.55, L]} />
            </mesh>
          ))}
          <mesh position={[sd * (R + W / 2), 1.42, L / 2]} material={steel}>
            <boxGeometry args={[0.08, 0.06, L]} />
          </mesh>
          <mesh position={[sd * (R + W / 2), 0.7, L / 2]} material={skyGlass}>
            <boxGeometry args={[0.05, 1.4, L]} />
          </mesh>
        </group>
      ))}
      {arc.slice(0, -1).map((a, i) => {
        const b = arc[i + 1];
        const mx = (a.p[0] + b.p[0]) / 2;
        const mz = (a.p[2] + b.p[2]) / 2;
        const len = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]) + 0.05;
        const ang = Math.atan2(b.p[0] - a.p[0], b.p[2] - a.p[2]);
        const ox = (mx / R) * (W / 2);
        const oz = ((mz - L) / R) * (W / 2);
        return (
          <group key={i}>
            <mesh position={[mx, 0, mz]} rotation={[0, ang, 0]} material={skyGlass}>
              <boxGeometry args={[W, 0.08, len]} />
            </mesh>
            {[-1, 1].map((e) => (
              <mesh key={e} position={[mx + e * (ox / (W / 2)) * (W / 2 - 0.15), -0.3, mz + e * (oz / (W / 2)) * (W / 2 - 0.15)]} rotation={[0, ang, 0]} material={steel} castShadow>
                <boxGeometry args={[0.3, 0.55, len]} />
              </mesh>
            ))}
            <mesh position={[mx + ox, 1.42, mz + oz]} rotation={[0, ang, 0]} material={steel}>
              <boxGeometry args={[0.08, 0.06, len]} />
            </mesh>
            <mesh position={[mx + ox, 0.7, mz + oz]} rotation={[0, ang, 0]} material={skyGlass}>
              <boxGeometry args={[0.05, 1.4, len]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/* ---------------- kayak + paddle ---------------- */
const hullMat = new THREE.MeshPhysicalMaterial({ color: "#ffd21f", roughness: 0.35, clearcoat: 0.8 });
const trimMat = new THREE.MeshStandardMaterial({ color: "#1f2328", roughness: 0.6 });
const bladeMat = new THREE.MeshPhysicalMaterial({ color: "#e8322b", roughness: 0.4, clearcoat: 0.5 });
export const Kayak: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <group>
    <mesh scale={[1.7, 0.22, 0.34]} material={hullMat} castShadow receiveShadow>
      <sphereGeometry args={[1, 40, 20]} />
    </mesh>
    <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.5, 1, 1]} material={trimMat}>
      <torusGeometry args={[0.28, 0.035, 8, 32]} />
    </mesh>
    {[-1, 1].map((sd) => (
      <mesh key={sd} position={[sd * 1.05, 0.17, 0]} scale={[0.5, 0.02, 0.12]} material={trimMat}>
        <sphereGeometry args={[1, 16, 8]} />
      </mesh>
    ))}
    {children}
  </group>
);
/** Paddle in Pip's (scaled) hand space: shaft along local x. */
export const Paddle: React.FC<{ s: number; stroke: number }> = ({ s, stroke }) => (
  <group rotation={[stroke, 0, 0.25 * Math.sin(stroke * 2)]} scale={1 / s}>
    <mesh rotation={[0, 0, Math.PI / 2]} material={trimMat}>
      <cylinderGeometry args={[0.018, 0.018, 2.1, 10]} />
    </mesh>
    {[-1, 1].map((sd) => (
      <mesh key={sd} position={[sd * 1.12, 0, 0]} rotation={[0, sd * 0.3, 0]} scale={[0.24, 0.1, 0.012]} material={bladeMat}>
        <sphereGeometry args={[1, 16, 10]} />
      </mesh>
    ))}
  </group>
);

/* ---------------- the sturgeon (12 m) ---------------- */
const STURGEON_LEN = 12;
const SR: Keys = [
  [0, 0.05],
  [0.08, 0.12],
  [0.2, 0.3],
  [0.4, 0.62],
  [0.58, 0.8],
  [0.74, 0.74],
  [0.86, 0.55],
  [0.94, 0.32],
  [1, 0.1],
];
const fishBody = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.4 });
const snoutMat = new THREE.MeshPhysicalMaterial({ color: "#6f6c58", roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.4 });
const scuteMat = new THREE.MeshStandardMaterial({ color: "#b9ae94", roughness: 0.6 });
const finMat = new THREE.MeshStandardMaterial({ color: "#6a665c", roughness: 0.7, side: THREE.DoubleSide });
const fishEye = new THREE.MeshPhysicalMaterial({ color: "#151210", roughness: 0.1, clearcoat: 1 });
const barbelMat = new THREE.MeshStandardMaterial({ color: "#8f8470", roughness: 0.6 });
const mouthMat = new THREE.MeshStandardMaterial({ color: "#c8a89a", roughness: 0.6 });
const finShape = (pts: [number, number][]) => {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
  s.closePath();
  return new THREE.ShapeGeometry(s);
};
const TAIL_UP = finShape([
  [0, 0],
  [-2.4, 0.85],
  [-2.1, 0.55],
  [-0.4, -0.15],
]);
const TAIL_LO = finShape([
  [0, 0],
  [-1.2, -0.9],
  [-0.9, -0.95],
  [-0.2, -0.25],
]);
const DORSAL = finShape([
  [0, 0],
  [-0.6, 0.75],
  [-1.2, 0.05],
]);
const PECT = finShape([
  [0, 0],
  [-0.9, -0.15],
  [-1.3, -0.05],
  [-0.2, 0.12],
]);
export type FishPose = { t: number; swim?: number; mouth?: number; tailBeat?: number };
export const Sturgeon: React.FC<{ position: V3; heading: number; pitch?: number; roll?: number; pose: FishPose; s?: number }> = ({ position, heading, pitch = 0, roll = 0, pose, s = 1 }) => {
  const L = STURGEON_LEN;
  const amp = 0.45 * (pose.swim ?? 0.6);
  const ph = pose.t * (pose.tailBeat ?? 2.2);
  const pts = useMemo(() => [] as THREE.Vector3[], []);
  pts.length = 0;
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    const x = -L / 2 + u * L;
    const tailK = Math.pow(1 - u, 1.6);
    pts.push(v(x, -0.12 * (1 - u) * (1 - u), Math.sin(ph - u * 5) * amp * tailK));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const back = useMemo(() => new THREE.Color("#77745f"), []);
  const belly = useMemo(() => new THREE.Color("#c4bba2"), []);
  const geo = useDisposable(buildTube(curve, SR, 0.95, 1.0, back, belly, null, 80, 24));
  const scutes = useMemo(() => {
    const out: { u: number; a: number; s: number }[] = [];
    for (let i = 0; i < 13; i++) out.push({ u: 0.3 + i * 0.045, a: Math.PI / 2, s: 0.16 - i * 0.004 });
    for (let i = 0; i < 32; i++) for (const sd of [1, -1]) out.push({ u: 0.18 + i * 0.022, a: sd * 0.25, s: 0.08 });
    return out;
  }, []);
  const at = (u: number) => curve.getPointAt(u);
  const tailP = at(0.02);
  const tailT = curve.getTangentAt(0.03);
  const tailA = Math.atan2(tailT.z, tailT.x);
  const headP = at(0.97);
  const mouth = pose.mouth ?? 0;
  return (
    <group position={position} rotation={[0, heading, 0]} scale={s}>
      <group rotation={[roll, 0, pitch]}>
        <mesh geometry={geo} material={fishBody} castShadow receiveShadow />
        {/* shovel snout */}
        <mesh position={[headP.x + 0.35, headP.y - 0.05, headP.z]} scale={[0.75, 0.16, 0.42]} material={snoutMat}>
          <sphereGeometry args={[1, 24, 14]} />
        </mesh>
        {/* eyes */}
        {[1, -1].map((sd) => (
          <mesh key={sd} position={[headP.x - 0.6, headP.y + 0.18, headP.z + sd * 0.43]} scale={0.06} material={fishEye}>
            <sphereGeometry args={[1, 12, 10]} />
          </mesh>
        ))}
        {/* four barbels under the snout */}
        {[-0.18, -0.06, 0.06, 0.18].map((o, i) => (
          <mesh key={i} position={[headP.x + 0.5, headP.y - 0.22 - Math.sin(pose.t * 3 + i) * 0.015, headP.z + o]} rotation={[0, 0, 0.15]} material={barbelMat}>
            <cylinderGeometry args={[0.012, 0.007, 0.2, 6]} />
          </mesh>
        ))}
        {/* toothless, tube-like mouth that drops down to feed */}
        <mesh position={[headP.x - 0.15, headP.y - 0.2 - mouth * 0.1, headP.z]} scale={[0.1, 0.05 + mouth * 0.1, 0.14]} material={mouthMat}>
          <cylinderGeometry args={[1, 0.85, 1, 18, 1, true]} />
        </mesh>
        <mesh position={[headP.x - 0.15, headP.y - 0.23 - mouth * 0.15, headP.z]} rotation={[Math.PI / 2, 0, 0]} scale={[0.085, 0.12, 1]}>
          <circleGeometry args={[1, 18]} />
          <meshStandardMaterial color="#2a1414" side={THREE.DoubleSide} />
        </mesh>
        {/* bony scutes */}
        {scutes.map((sc, i) => {
          const p = at(sc.u);
          const r = keyAt(SR, sc.u);
          const yy = Math.sin(sc.a) * r * 0.95;
          const zz = Math.cos(sc.a) * r;
          return (
            <mesh key={i} position={[p.x, p.y + yy, p.z + zz]} rotation={[sc.a - Math.PI / 2, 0, 0]} scale={[sc.s * 1.4, sc.s, sc.s]} material={scuteMat}>
              <coneGeometry args={[0.6, 1, 5]} />
            </mesh>
          );
        })}
        {/* fins */}
        {(() => {
          const d = at(0.24);
          return <mesh geometry={DORSAL} position={[d.x + 0.6, d.y + keyAt(SR, 0.24) * 0.9, d.z]} material={finMat} />;
        })()}
        <group position={[tailP.x + 0.2, tailP.y, tailP.z]} rotation={[0, -tailA, 0]}>
          <mesh geometry={TAIL_UP} material={finMat} />
          <mesh geometry={TAIL_LO} material={finMat} />
        </group>
        {[1, -1].map((sd) => {
          const p = at(0.78);
          return <mesh key={sd} geometry={PECT} position={[p.x, p.y - 0.45, p.z + sd * 0.6]} rotation={[sd * 0.5, 0, Math.sin(pose.t * 1.5) * 0.15]} material={finMat} />;
        })}
        {[1, -1].map((sd) => {
          const p = at(0.38);
          return <mesh key={sd} geometry={PECT} position={[p.x, p.y - 0.4, p.z + sd * 0.45]} rotation={[sd * 0.4, 0, 0]} scale={0.6} material={finMat} />;
        })}
      </group>
    </group>
  );
};
/** Dark fish-shaped shadow just under the surface (the hook). */
const shadowTex = () =>
  pixTex("fishShadow", 512, 128, (u, w) => {
    const x = u * 2 - 1; // -1 tail .. 1 snout
    const y = (w - 0.5) * 2;
    const body = 0.42 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x - 0.15) / 0.95, 2.2)), 0.6);
    const tail = x < -0.78 ? 0.38 * ((-x - 0.78) / 0.22) : 0;
    const d = Math.abs(y) - Math.max(body, tail);
    const a = 1 - smooth((d + 0.12) / 0.24);
    return [0, 10, 20, Math.round(255 * a)];
  });
export const FishShadow: React.FC<{ position: V3; heading: number; opacity: number; len?: number }> = ({ position, heading, opacity, len = 12 }) => (
  <mesh position={position} rotation={[-Math.PI / 2, 0, heading]} renderOrder={4}>
    <planeGeometry args={[len, len / 4]} />
    <meshBasicMaterial map={shadowTex()} transparent opacity={opacity} depthWrite={false} />
  </mesh>
);

/* ---------------- splashes, bubbles, rings ---------------- */
const dropMat = new THREE.MeshBasicMaterial({ color: "#f2fbff", transparent: true, opacity: 0.85 });
const sph = new THREE.SphereGeometry(1, 10, 8);
export const Splash: React.FC<{ position: V3; k: number; size?: number; seed?: number }> = ({ position, k, size = 1, seed = 3 }) => {
  const drops = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 110 }).map(() => {
      const a = r() * Math.PI * 2;
      const sp = 1 + r() * 3.5;
      return { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 3 + r() * 6, s: 0.015 + r() * 0.035 };
    });
  }, [seed]);
  if (k < 0 || k > 2.2) return null;
  return (
    <group position={position} scale={size}>
      {drops.map((d, i) => {
        const y = d.vy * k - 4.9 * k * k;
        if (y < -0.1) return null;
        return <mesh key={i} geometry={sph} material={dropMat} position={[d.vx * k, y, d.vz * k]} scale={d.s * (1 - k / 2.5)} />;
      })}
      {/* crown */}
      <mesh position={[0, Math.max(0, 0.9 * Math.sin(Math.min(1, k / 0.7) * Math.PI)) / 2, 0]} scale={[0.6 + k * 0.9, Math.max(0.01, 1.1 * Math.sin(Math.min(1, k / 0.7) * Math.PI)), 0.6 + k * 0.9]}>
        <cylinderGeometry args={[1, 0.7, 1, 24, 1, true]} />
        <meshStandardMaterial color="#f4fbff" emissive="#9fb8c4" transparent opacity={Math.max(0, 0.9 - k * 1.1)} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <Ring k={k} r0={0.5} speed={2.2} />
    </group>
  );
};
export const Ring: React.FC<{ k: number; r0?: number; speed?: number; position?: V3 }> = ({ k, r0 = 0.3, speed = 1.5, position = [0, 0.02, 0] }) => {
  if (k < 0 || k > 3) return null;
  const r = r0 + k * speed;
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}>
      <ringGeometry args={[r, r + 0.12 + k * 0.05, 48]} />
      <meshBasicMaterial color="#f2fbff" transparent opacity={Math.max(0, 0.7 * (1 - k / 3))} depthWrite={false} />
    </mesh>
  );
};
export const Bubbles: React.FC<{ position: V3; t: number; amount: number; spread?: number; seed?: number }> = ({ position, t, amount, spread = 2, seed = 9 }) => {
  const b = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 26 }).map(() => ({ x: (r() - 0.5) * spread, z: (r() - 0.5) * spread, ph: r(), s: 0.04 + r() * 0.1 }));
  }, [seed, spread]);
  if (amount <= 0) return null;
  return (
    <group position={position}>
      {b.slice(0, Math.ceil(b.length * amount)).map((q, i) => {
        const c = (t * 1.6 + q.ph) % 1;
        return <mesh key={i} geometry={sph} material={dropMat} position={[q.x, 0.02 + Math.sin(c * Math.PI) * 0.05, q.z]} scale={q.s * Math.sin(c * Math.PI)} />;
      })}
    </group>
  );
};

/* ---------------- underwater ---------------- */
export const DiveWall: React.FC<{ position: V3; rotY: number }> = ({ position, rotY }) => {
  const geo = useMemo(() => {
    const w = 500;
    const h = FULL + 40;
    const g = new THREE.PlaneGeometry(w, h, 160, 900);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const wy = pos.getY(i) + h / 2 - 20;
      pos.setY(i, wy);
      pos.setZ(i, 8 * fbm3(x * 0.02, wy * 0.02, 2, 4) + 3 * Math.sin(wy * 0.3) + 1.5 * fbm3(x * 0.1, wy * 0.1, 6, 2) + 1.4 * ledges(x, wy));
      const c0 = strataColor(wy, x, 0);
      const band = 0.78 + 0.22 * Math.sin(wy * 1.1 + 3 * fbm3(x * 0.01, wy * 0.01, 3, 2));
      const c = c0.map((q) => q * band);
      col[i * 3] = c[0] / 255;
      col[i * 3 + 1] = c[1] / 255;
      col[i * 3 + 2] = c[2] / 255;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} position={position} rotation={[0, rotY, 0]}>
      <meshStandardMaterial vertexColors roughness={1} />
    </mesh>
  );
};
const shaftTex = () =>
  pixTex("shaft", 64, 256, (u, w) => {
    const a = Math.pow(1 - w, 1.5) * Math.sin(u * Math.PI) ** 2;
    return [255, 255, 255, Math.round(255 * a)];
  });
export const LightShafts: React.FC<{ center: V3; level: number; opacity: number; t: number }> = ({ center, level, opacity, t }) => {
  const shafts = useMemo(() => {
    const r = rng(12);
    return Array.from({ length: 14 }).map(() => ({ x: (r() - 0.5) * 60, z: (r() - 0.5) * 60, w: 2 + r() * 5, ph: r() * 6 }));
  }, []);
  if (opacity <= 0) return null;
  return (
    <group position={[center[0], level, center[2]]}>
      {shafts.map((s, i) => (
        <mesh key={i} position={[s.x, -45, s.z]} rotation={[0, s.ph, 0.18]}>
          <planeGeometry args={[s.w, 90]} />
          <meshBasicMaterial map={shaftTex()} color="#bff3ff" transparent opacity={opacity * (0.12 + 0.06 * Math.sin(t * 1.3 + s.ph))} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
};
export const Snow: React.FC<{ center: V3; t: number; opacity: number }> = ({ center, t, opacity }) => {
  const geo = useMemo(() => {
    const r = rng(21);
    const n = 900;
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p[i * 3] = (r() - 0.5) * 40;
      p[i * 3 + 1] = (r() - 0.5) * 40;
      p[i * 3 + 2] = (r() - 0.5) * 40;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  // particles wrap around the camera so they always surround it
  const wrap = (c: number) => ((((c + 20) % 40) + 40) % 40) - 20;
  return (
    <points geometry={geo} position={[center[0] - wrap(center[0]), center[1] - wrap(center[1] + t * 0.4), center[2] - wrap(center[2])]}>
      <pointsMaterial color="#cfe8e8" size={0.08} transparent opacity={opacity} depthWrite={false} />
    </points>
  );
};
