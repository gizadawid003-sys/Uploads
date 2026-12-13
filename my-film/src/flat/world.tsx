import { useMemo } from "react";
import * as THREE from "three";
import { rng } from "../hop/materials";
import { earthTextures, fbm3 } from "../hop/textures";
import { V3, drawTex, fresnel, pixTex } from "../core/world";

export type { V3 };

/* =================================================================== */
/*                  GLOBE -> DISC (equal-area morph)                   */
/* =================================================================== */
// Lambert azimuthal equal-area projection centred on the North Pole:
// a point at polar angle theta lands at radius 2R*sin(theta/2), so the disc
// keeps Earth's surface area and its radius equals Earth's diameter (12,742 km).
export const DISC_R = 2;
export const DISC_T = 0.12; // thickness of the slab (drawn under the top face)

const morphGeo = (() => {
  const g = new THREE.SphereGeometry(1, 192, 128);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const n = uv.count;
  const pos = new Float32Array(n * 3);
  const nrm = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const phi = uv.getX(i) * Math.PI * 2;
    const theta = (1 - uv.getY(i)) * Math.PI;
    const r = 2 * Math.sin(theta / 2);
    pos[i * 3] = -Math.cos(phi) * r;
    pos[i * 3 + 1] = 0;
    pos[i * 3 + 2] = Math.sin(phi) * r;
    nrm[i * 3 + 1] = 1;
  }
  g.morphAttributes.position = [new THREE.BufferAttribute(pos, 3)];
  g.morphAttributes.normal = [new THREE.BufferAttribute(nrm, 3)];
  return g;
})();

/** Same map with the oceans drained (seabed) and the polar ice gone. */
let dryCache: THREE.Texture | null = null;
const dryMap = () => {
  if (dryCache) return dryCache;
  const src = earthTextures().map.image as HTMLCanvasElement;
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext("2d")!;
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const i = (y * c.width + x) * 4;
      const [r, gg, b] = [d[i], d[i + 1], d[i + 2]];
      const n = fbm3(x * 0.02, y * 0.02, 3.3, 3);
      const ocean = b > r + 25;
      const ice = r > 220 && b > 220;
      if (ocean || ice) {
        const k = 0.5 + n * 0.8 + (b - 84) / 300;
        d[i] = 118 + 42 * k;
        d[i + 1] = 100 + 34 * k;
        d[i + 2] = 82 + 24 * k;
      } else {
        // land browns out too
        d[i] = Math.min(255, r * 0.75 + 52);
        d[i + 1] = gg * 0.7 + 34;
        d[i + 2] = b * 0.6 + 26;
      }
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  dryCache = t;
  return t;
};

const rockTex = () =>
  pixTex("flat-rock", 512, 256, (u, v) => {
    const n = fbm3(u * 18, v * 9, 1.7, 5);
    const strata = 0.5 + 0.5 * Math.sin(v * 70 + n * 6);
    const s = 70 + n * 70 + strata * 22;
    return [s * 1.05, s * 0.95, s * 0.85];
  });

const haloMat = fresnel("#4d9cff", 4.0, 1.4, THREE.BackSide);
const rimMat = fresnel("#6fb6ff", 3.0, 1.1, THREE.FrontSide);
const ballGeo = new THREE.SphereGeometry(1, 96, 48);

/** The Earth, morphing from a globe (k=0) to an equal-area disc (k=1). `dry` fades the oceans out. */
export const MorphEarth: React.FC<{ k: number; spin?: number; dry?: number; s?: number; position?: V3; tilt?: number }> = ({ k, spin = 0, dry = 0, s = 1, position = [0, 0, 0], tilt = 0 }) => {
  const { wet, dryMesh, edgeMat, underMat } = useMemo(() => {
    const wet = new THREE.Mesh(morphGeo, new THREE.MeshStandardMaterial({ map: earthTextures().map, roughness: 0.85, side: THREE.DoubleSide }));
    const dryMesh = new THREE.Mesh(morphGeo, new THREE.MeshStandardMaterial({ map: dryMap(), roughness: 0.95, transparent: true, depthWrite: false }));
    wet.updateMorphTargets();
    dryMesh.updateMorphTargets();
    const tex = rockTex().clone();
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 1);
    tex.needsUpdate = true;
    const edgeMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, side: THREE.DoubleSide });
    const underMat = new THREE.MeshStandardMaterial({ map: rockTex(), color: "#8a8076", roughness: 1 });
    return { wet, dryMesh, edgeMat, underMat };
  }, []);
  wet.morphTargetInfluences![0] = k;
  dryMesh.morphTargetInfluences![0] = k;
  (dryMesh.material as THREE.MeshStandardMaterial).opacity = dry;
  dryMesh.visible = dry > 0.002;
  const slab = smoothK((k - 0.9) / 0.1);
  const ball = 1 - smoothK(k / 0.35);
  return (
    <group position={position} scale={s} rotation={[tilt, 0, 0]}>
      <group rotation={[0, spin, 0]}>
        <primitive object={wet} />
        <primitive object={dryMesh} position={[0, 0.0015, 0]} />
        {slab > 0.001 && (
          <>
            <mesh material={edgeMat} position={[0, (-DISC_T * slab) / 2, 0]} scale={[1, slab, 1]}>
              <cylinderGeometry args={[DISC_R, DISC_R, DISC_T, 256, 1, true]} />
            </mesh>
            <mesh material={underMat} position={[0, -DISC_T * slab, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[DISC_R, 256]} />
            </mesh>
          </>
        )}
      </group>
      {ball > 0.01 && (
        <>
          <mesh geometry={ballGeo} scale={1.012} material={rimMat} visible={ball > 0.5} />
          <mesh geometry={ballGeo} scale={1.07} material={haloMat} visible={ball > 0.5} />
        </>
      )}
    </group>
  );
};
const smoothK = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};

/** Water piled up over the middle of the disc. */
export const WaterDome: React.FC<{ r: number; h: number; t: number }> = ({ r, h, t }) => {
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#1d6fd6", roughness: 0.12, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.88, emissive: "#062a5a", emissiveIntensity: 0.6 }), []);
  if (h < 0.002) return null;
  return (
    <mesh material={mat} scale={[r * (1 + 0.004 * Math.sin(t * 3)), h, r]} position={[0, 0.003, 0]}>
      <sphereGeometry args={[1, 96, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
    </mesh>
  );
};

/** The air, as a glowing shell. */
export const AirDome: React.FC<{ r: number; h: number; amt: number }> = ({ r, h, amt }) => {
  const m = useMemo(() => fresnel("#7cc4ff", 2.2, 1.0, THREE.FrontSide), []);
  const fill = useMemo(() => new THREE.MeshBasicMaterial({ color: "#5aa8ff", transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  m.uniforms.intensity.value = 1.2 * amt;
  fill.opacity = 0.12 * amt;
  if (amt < 0.01) return null;
  return (
    <group scale={[r, h, r]}>
      <mesh material={m}>
        <sphereGeometry args={[1, 96, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh material={fill}>
        <sphereGeometry args={[1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
    </group>
  );
};

/* =================================================================== */
/*                     GRAVITY OF A FLAT DISC                          */
/* =================================================================== */
// Numerically sum point masses spread through the slab (top face at y = 0).
// Returns the field in the x-y plane (the z part cancels by symmetry).
const MASS = (() => {
  const pts: [number, number, number][] = [];
  const NR = 48;
  const NA = 96;
  for (let i = 0; i < NR; i++) {
    const r = DISC_R * Math.sqrt((i + 0.5) / NR);
    for (let j = 0; j < NA; j++) {
      const a = ((j + 0.5) / NA) * Math.PI * 2;
      for (const y of [-DISC_T * 0.25, -DISC_T * 0.75]) pts.push([r * Math.cos(a), y, r * Math.sin(a)]);
    }
  }
  return pts;
})();
export const fieldAt = (x: number, y: number): [number, number] => {
  let gx = 0;
  let gy = 0;
  for (const [mx, my, mz] of MASS) {
    const dx = mx - x;
    const dy = my - y;
    const dz = mz;
    const d2 = dx * dx + dy * dy + dz * dz + 0.0004;
    const inv = 1 / (d2 * Math.sqrt(d2));
    gx += dx * inv;
    gy += dy * inv;
  }
  return [gx, gy];
};
/** Angle (radians) between local "down" and straight down, on the top face at radius r. */
export const tiltAt = (r: number) => {
  const [gx, gy] = fieldAt(r, 0.03);
  return Math.atan2(-gx, -gy) * Math.sign(r || 1);
};

const arrowShaft = new THREE.CylinderGeometry(1, 1, 1, 10);
const arrowHead = new THREE.ConeGeometry(1, 1, 16);
export const Arrow: React.FC<{ at: V3; dir: [number, number]; len: number; grow: number; color?: string; w?: number }> = ({ at, dir, len, grow, color = "#ffd23a", w = 0.022 }) => {
  if (grow < 0.01) return null;
  const L = len * grow;
  const ang = Math.atan2(-dir[0], dir[1]); // rotate +y onto dir
  return (
    <group position={at} rotation={[0, 0, ang]}>
      <mesh geometry={arrowShaft} position={[0, (L - w * 4) / 2, 0]} scale={[w, Math.max(0.001, L - w * 4), w]}>
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh geometry={arrowHead} position={[0, L - w * 2, 0]} scale={[w * 2.6, w * 4, w * 2.6]}>
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    </group>
  );
};

/* =================================================================== */
/*                       THE WALK TO THE EDGE                          */
/* =================================================================== */
/** Dry, cracked ground (Voronoi cracks). Tileable. */
export const crackTex = () =>
  pixTex("flat-crack", 512, 512, (u, v) => {
    const N = 7;
    const R = (a: number, b: number) => {
      const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    const cx = u * N;
    const cy = v * N;
    let d1 = 9;
    let d2 = 9;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const gx = Math.floor(cx) + i;
        const gy = Math.floor(cy) + j;
        const wx = ((gx % N) + N) % N;
        const wy = ((gy % N) + N) % N;
        const px = gx + 0.15 + 0.7 * R(wx, wy);
        const py = gy + 0.15 + 0.7 * R(wy + 7, wx + 3);
        const d = Math.hypot(px - cx, py - cy);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) d2 = d;
      }
    const edge = d2 - d1;
    const crack = edge < 0.05 ? 0.35 : edge < 0.09 ? 0.75 : 1;
    const n = fbm3(u * 24, v * 24, 0.5, 4);
    const s = (150 + n * 60 - d1 * 30) * crack;
    return [s * 1.02, s * 0.9, s * 0.78];
  });

const pebbleGeo = new THREE.DodecahedronGeometry(1, 1);
const pebbleMat = new THREE.MeshStandardMaterial({ color: "#7d7166", roughness: 0.95, flatShading: true });
export const ROCKS = (() => {
  const r = rng(31);
  return Array.from({ length: 70 }).map(() => ({ x: (r() - 0.5) * 16, z: (r() - 0.5) * 60, s: 0.05 + Math.pow(r(), 3) * 0.35, rot: r() * 6 }));
})();
/** Tilting ground: a plane in a group rotated by `slope` (radians) about x through the origin. `travel` scrolls it. */
export const SlopeGround: React.FC<{ slope: number; travel: number }> = ({ slope, travel }) => {
  const tex = useMemo(() => {
    const t = crackTex().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(40, 40);
    t.needsUpdate = true;
    return t;
  }, []);
  tex.offset.set(0, travel / 3); // 120 m plane, 40 repeats => 3 m per tile
  const SPAN = 60;
  return (
    <group rotation={[slope, 0, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial map={tex} roughness={1} />
      </mesh>
      {ROCKS.map((k, i) => {
        const z = ((((k.z + travel + SPAN / 2) % SPAN) + SPAN) % SPAN) - SPAN / 2;
        if (Math.abs(k.x) < 0.5 && Math.abs(z) < 0.8) return null;
        return <mesh key={i} geometry={pebbleGeo} material={pebbleMat} position={[k.x, k.s * 0.35, z]} rotation={[k.rot, k.rot * 2, 0]} scale={[k.s, k.s * 0.6, k.s]} castShadow receiveShadow />;
      })}
    </group>
  );
};

/** A generic ice axe, in Pip's hand space (handle along -y from the glove, pick at the top). */
const steel = new THREE.MeshStandardMaterial({ color: "#c9ccd1", metalness: 0.9, roughness: 0.3 });
const grip = new THREE.MeshStandardMaterial({ color: "#2b6fd0", roughness: 0.6 });
export const IceAxe: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <group scale={s} rotation={[0.2, 0, 0]}>
    <mesh material={grip} position={[0, 0.22, 0]}>
      <cylinderGeometry args={[0.035, 0.035, 0.7, 10]} />
    </mesh>
    <mesh material={steel} position={[0, 0.58, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
      <boxGeometry args={[0.04, 0.42, 0.06]} />
    </mesh>
    <mesh material={steel} position={[0, 0.55, 0.26]} rotation={[0.5, 0, 0]}>
      <coneGeometry args={[0.03, 0.14, 8]} />
    </mesh>
    <mesh material={steel} position={[0, -0.14, 0]} rotation={[Math.PI, 0, 0]}>
      <coneGeometry args={[0.03, 0.08, 8]} />
    </mesh>
  </group>
);

/* =================================================================== */
/*                            THE EDGE                                 */
/* =================================================================== */
// Local frame on the rim face: y up (= away from the disc), Pip arrives from +z
// (the top face, now a wall dropping away behind) and the far lip at z = LIP_FRONT
// drops down the underside.
export const LIP_BACK = 3;
export const LIP_FRONT = -2;
export const RAIL_Z = -1.7;

export const RimLedge: React.FC = () => {
  const { top, wall } = useMemo(() => {
    const a = crackTex().clone();
    a.wrapS = a.wrapT = THREE.RepeatWrapping;
    a.repeat.set(32, 1.7);
    a.needsUpdate = true;
    const b = rockTex().clone();
    b.wrapS = b.wrapT = THREE.RepeatWrapping;
    b.repeat.set(10, 8);
    b.needsUpdate = true;
    return { top: new THREE.MeshStandardMaterial({ map: a, color: "#b9ada0", roughness: 1 }), wall: new THREE.MeshStandardMaterial({ map: b, color: "#9a8f86", roughness: 1 }) };
  }, []);
  const depth = LIP_BACK - LIP_FRONT;
  return (
    <group>
      <mesh material={top} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (LIP_BACK + LIP_FRONT) / 2]} receiveShadow>
        <planeGeometry args={[96, depth]} />
      </mesh>
      {/* the two walls dropping away (top face behind, underside in front) */}
      <mesh material={wall} position={[0, -30, LIP_BACK]} receiveShadow>
        <planeGeometry args={[96, 60]} />
      </mesh>
      <mesh material={wall} position={[0, -30, LIP_FRONT]} rotation={[0, Math.PI, 0]} receiveShadow>
        <planeGeometry args={[96, 60]} />
      </mesh>
      {/* a crumbly lip */}
      {[LIP_BACK, LIP_FRONT].map((z) =>
        ROCKS.slice(0, 34).map((k, i) => (
          <mesh key={`${z}-${i}`} geometry={pebbleGeo} material={pebbleMat} position={[k.x * 3, -0.02, z + (z > 0 ? -1 : 1) * k.s * 0.4]} rotation={[k.rot, k.rot, 0]} scale={[k.s * 1.2, k.s * 0.5, k.s]} castShadow receiveShadow />
        )),
      )}
    </group>
  );
};

const railPaint = new THREE.MeshStandardMaterial({ color: "#e0b528", metalness: 0.3, roughness: 0.45 });
const railBolt = new THREE.MeshStandardMaterial({ color: "#6b6f75", metalness: 0.8, roughness: 0.4 });
export const Guardrail: React.FC<{ from: number; to: number; z: number }> = ({ from, to, z }) => {
  const posts: number[] = [];
  for (let x = from; x <= to + 1e-6; x += 1.2) posts.push(x);
  const len = to - from;
  return (
    <group position={[0, 0, z]}>
      {posts.map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          <mesh material={railPaint} position={[0, 0.52, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.04, 1.04, 12]} />
          </mesh>
          <mesh material={railBolt} position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.08, 0.09, 0.04, 16]} />
          </mesh>
        </group>
      ))}
      {[1.02, 0.56].map((y) => (
        <mesh key={y} material={railPaint} position={[(from + to) / 2, y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, len, 12]} />
        </mesh>
      ))}
    </group>
  );
};

const signFace = () =>
  drawTex("flat-sign", 1024, 512, (g) => {
    g.fillStyle = "#f4f1e8";
    g.fillRect(0, 0, 1024, 512);
    g.strokeStyle = "#c62828";
    g.lineWidth = 36;
    g.strokeRect(18, 18, 988, 476);
    g.fillStyle = "#c62828";
    g.textAlign = "center";
    g.font = "900 104px Arial, Helvetica, sans-serif";
    g.fillText("⚠ END OF WORLD", 512, 190);
    g.fillStyle = "#1c1c1c";
    g.font = "800 66px Arial, Helvetica, sans-serif";
    g.fillText("PLEASE DO NOT LEAN", 512, 318);
    g.fillText("ON RAILING", 512, 400);
  });
export const Sign: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, 0, 0.012]}>
      <planeGeometry args={[0.92, 0.46]} />
      <meshStandardMaterial map={signFace()} roughness={0.6} />
    </mesh>
    <mesh position={[0, 0, 0]}>
      <boxGeometry args={[0.95, 0.49, 0.02]} />
      <meshStandardMaterial color="#8d9196" metalness={0.6} roughness={0.4} />
    </mesh>
  </group>
);

/** A generic coin-operated viewing binocular on a post. Eyepieces face +z. */
const viewerPaint = new THREE.MeshStandardMaterial({ color: "#2f8f8a", metalness: 0.35, roughness: 0.4 });
const viewerDark = new THREE.MeshStandardMaterial({ color: "#1a1d20", metalness: 0.5, roughness: 0.35 });
export const CoinViewer: React.FC<{ position: V3; paid: number; aim?: number }> = ({ position, paid, aim = 0 }) => (
  <group position={position}>
    <mesh material={viewerPaint} position={[0, 0.42, 0]} castShadow>
      <cylinderGeometry args={[0.07, 0.11, 0.84, 16]} />
    </mesh>
    <mesh material={viewerPaint} position={[0, 0.03, 0]}>
      <cylinderGeometry args={[0.2, 0.24, 0.06, 20]} />
    </mesh>
    <group position={[0, 0.98, 0]} rotation={[aim, 0, 0]}>
      <mesh material={viewerPaint} castShadow>
        <boxGeometry args={[0.42, 0.24, 0.3]} />
      </mesh>
      {/* lens barrels (to -z) and eyepieces (to +z) */}
      {[-0.1, 0.1].map((x) => (
        <group key={x}>
          <mesh material={viewerPaint} position={[x, 0.01, -0.22]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.075, 0.065, 0.16, 18]} />
          </mesh>
          <mesh material={viewerDark} position={[x, 0.01, -0.301]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.062, 18]} />
          </mesh>
          <mesh material={viewerDark} position={[x, 0.03, 0.19]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.045, 0.09, 14]} />
          </mesh>
        </group>
      ))}
      {/* coin box + "paid" lamp */}
      <mesh material={viewerDark} position={[0.25, -0.03, 0.02]}>
        <boxGeometry args={[0.08, 0.14, 0.12]} />
      </mesh>
      <mesh position={[0.25, 0.06, 0.085]}>
        <sphereGeometry args={[0.028, 12, 8]} />
        <meshBasicMaterial color={paid > 0.5 ? "#3dff6e" : "#ff3d3d"} toneMapped={false} />
      </mesh>
      {paid > 0.5 && <pointLight position={[0.3, 0.08, 0.1]} intensity={0.6} distance={0.8} color="#3dff6e" />}
    </group>
  </group>
);

export const Pebble: React.FC<{ position: V3; spin: number; s?: number }> = ({ position, spin, s = 0.07 }) => <mesh geometry={pebbleGeo} material={pebbleMat} position={position} rotation={[spin, spin * 1.3, 0]} scale={[s, s * 0.8, s]} castShadow />;
export const Coin: React.FC<{ position: V3; rot?: number }> = ({ position, rot = 0 }) => (
  <mesh position={position} rotation={[Math.PI / 2, 0, rot]}>
    <cylinderGeometry args={[0.025, 0.025, 0.006, 20]} />
    <meshStandardMaterial color="#d8b24a" metalness={0.9} roughness={0.25} />
  </mesh>
);

/** Little cartoon stars circling a head after a bonk. */
export const DizzyStars: React.FC<{ center: V3; t: number; amt: number }> = ({ center, t, amt }) => {
  if (amt < 0.01) return null;
  return (
    <group position={center}>
      {[0, 1, 2, 3].map((i) => {
        const a = t * 5 + (i * Math.PI) / 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.32, 0.05 * Math.sin(a * 2), Math.sin(a) * 0.32]} scale={0.055 * amt} rotation={[0, a, 0]}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color="#ffe14a" toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

