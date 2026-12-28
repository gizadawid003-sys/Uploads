import { useMemo } from "react";
import * as THREE from "three";
import { Flat, rng } from "../hop/materials";
import { rep, Tree, Cloud, PhysicalSky, foliageGeo } from "../hop/props";
import { brickTex, grassTex, pavingTex, asphaltTex, renderTex, roofTex } from "../hop/textures";
import { roofGeo } from "../hop/props";

type V3 = [number, number, number];

/* ---------- canvas texture helper ---------- */
const texCache = new Map<string, THREE.Texture>();
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  if (!texCache.has(key)) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    texCache.set(key, t);
  }
  return texCache.get(key)!;
};

/* ---------- Measuring staff: yellow, inch ticks, numbered every foot up to 40 ft ---------- */
export const RULER_FT = 40;
const rulerTex = (feet: number) =>
  canvasTex(`ruler-${feet}`, 256, 8192, (g) => {
    g.fillStyle = "#ffd43b";
    g.fillRect(0, 0, 256, 8192);
    const pxIn = 8192 / (feet * 12);
    const fine = pxIn > 60; // short rulers get quarter-inch ticks and inch numbers in the first foot
    // alternating foot bands for readability at a distance
    for (let f = 0; f < feet; f += 2) {
      g.fillStyle = "rgba(0,0,0,0.07)";
      g.fillRect(0, 8192 - (f + 1) * 12 * pxIn, 256, 12 * pxIn);
    }
    g.fillStyle = "#1a1a1a";
    const steps = feet * 12 * (fine ? 4 : 1);
    for (let j = 0; j <= steps; j++) {
      const i = fine ? j / 4 : j;
      const y = 8192 - i * pxIn;
      const foot = Math.abs(i % 12) < 1e-6;
      const inch = Math.abs(i % 1) < 1e-6;
      const half = Math.abs(i % 6) < 1e-6;
      const len = foot ? 150 : half ? 100 : inch ? 64 : 30;
      const th = foot ? 6 : inch ? 3 : 2;
      g.fillRect(0, y - th / 2, len, th);
      if (foot && i > 0) {
        g.font = "bold 64px Inter, Arial, sans-serif";
        g.textAlign = "right";
        g.fillText(`${i / 12}`, 248, y + 24);
      } else if (fine && inch && i > 0 && i < 12) {
        g.font = "bold 38px Inter, Arial, sans-serif";
        g.textAlign = "right";
        g.fillText(`${i}″`, 248, y + 14);
      }
    }
  });

export const Ruler: React.FC<{ position: V3; marker: number; markerOpacity?: number; width?: number; feet?: number; depth?: number }> = ({ position, marker, markerOpacity = 1, width = 0.2, feet = RULER_FT, depth = 0.04 }) => {
  // small rulers (part 2 macro shots) scale every detail with their width
  const small = width < 0.13;
  const markH = small ? width * 0.09 : Math.max(0.012, width * 0.09);
  const plateH = small ? width * 0.2 : 0.04;
  const H = feet * 12 * 0.0254;
  const tex = rulerTex(feet);
  return (
    <group position={position}>
      <mesh position={[0, H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, H, depth]} />
        <meshStandardMaterial attach="material-0" color="#e8b923" />
        <meshStandardMaterial attach="material-1" color="#e8b923" />
        <meshStandardMaterial attach="material-2" color="#e8b923" />
        <meshStandardMaterial attach="material-3" color="#e8b923" />
        <meshStandardMaterial attach="material-4" map={tex} roughness={0.55} />
        <meshStandardMaterial attach="material-5" map={tex} roughness={0.55} />
      </mesh>
      {/* sliding head-height marker */}
      <group position={[0, marker, small ? depth * 0.75 : 0.03]}>
        <mesh>
          <boxGeometry args={[width * 1.9, markH, small ? depth * 0.5 : 0.02]} />
          <meshBasicMaterial color="#ff5a1f" toneMapped={false} transparent opacity={markerOpacity} />
        </mesh>
      </group>
      {/* foot plate */}
      <mesh position={[0, plateH / 2, 0]} receiveShadow>
        <boxGeometry args={[width * 2.2, plateH, width * 1.6]} />
        <meshStandardMaterial color="#555b66" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
};

/* ---------- Horizontal reference line (e.g. Wadlow's height) ---------- */
export const RefLine: React.FC<{ y: number; x0: number; x1: number; color: string; thickness: number; opacity?: number; z?: number }> = ({ y, x0, x1, color, thickness, opacity = 1, z = 0.15 }) => (
  <mesh position={[(x0 + x1) / 2, y, z]}>
    <boxGeometry args={[x1 - x0, thickness, thickness * 0.4]} />
    <meshBasicMaterial color={color} toneMapped={false} transparent opacity={opacity} />
  </mesh>
);

/* ---------- Glass ---------- */
const glass = new THREE.MeshPhysicalMaterial({ color: "#26384d", roughness: 0.06, metalness: 0.2, envMapIntensity: 1.8, clearcoat: 1 });
const white = new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.5 });

/* ---------- House front with a UK-height door right beside the figure ---------- */
export const DoorHouse: React.FC<{ position: V3; doorX?: number }> = ({ position, doorX = 0.95 }) => {
  const W = 6.4;
  const H = 5.3;
  const D = 6;
  const cx = doorX - 0.75 + W / 2; // house centre so the door sits near its left end
  return (
    <group position={position}>
      <mesh position={[cx, H / 2, -D / 2]} castShadow receiveShadow>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial map={rep(brickTex(), W / 2.2, H / 2.2)} roughness={0.9} />
      </mesh>
      <mesh geometry={roofGeo} position={[cx, H, -D / 2]} scale={[W + 0.5, 2.2, D + 0.5]} castShadow>
        <meshStandardMaterial map={rep(roofTex(), 3, 2)} roughness={0.8} />
      </mesh>
      {/* door: 0.92 x 2.03 m */}
      <mesh position={[doorX, 2.03 / 2, 0.02]} castShadow>
        <boxGeometry args={[0.92, 2.03, 0.06]} />
        <meshStandardMaterial color="#1c63d6" roughness={0.35} />
      </mesh>
      {/* frame */}
      {[
        [doorX - 0.5, 1.06, 0.1, 2.12],
        [doorX + 0.5, 1.06, 0.1, 2.12],
        [doorX, 2.1, 1.1, 0.1],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.05]} material={white} castShadow>
          <boxGeometry args={[w, h, 0.1]} />
        </mesh>
      ))}
      <mesh position={[doorX + 0.32, 1.0, 0.07]}>
        <sphereGeometry args={[0.035, 16, 12]} />
        <meshStandardMaterial color="#e2b84a" metalness={1} roughness={0.25} />
      </mesh>
      {/* step */}
      <mesh position={[doorX, 0.06, 0.25]} receiveShadow castShadow>
        <boxGeometry args={[1.3, 0.12, 0.5]} />
        <meshStandardMaterial color="#cfc8bc" roughness={0.9} />
      </mesh>
      {/* windows */}
      {[
        [cx + 1.4, 1.5],
        [cx + 1.4, 3.9],
        [doorX, 3.9],
        [cx + 2.6, 3.9],
      ].map(([x, y], i) => (
        <group key={i} position={[x, y, 0.02]}>
          <mesh material={white}>
            <boxGeometry args={[1.25, 1.35, 0.08]} />
          </mesh>
          <mesh material={glass} position={[0, 0, 0.03]}>
            <boxGeometry args={[1.08, 1.18, 0.04]} />
          </mesh>
          <mesh material={white} position={[0, 0, 0.06]}>
            <boxGeometry args={[0.05, 1.18, 0.03]} />
          </mesh>
          <mesh material={white} position={[0, -0.72, 0.08]}>
            <boxGeometry args={[1.4, 0.08, 0.16]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/* ---------- Generic red double-decker bus (4.4 m tall, 11.2 m long) ---------- */
const busRed = new THREE.MeshPhysicalMaterial({ color: "#e3141b", roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 });
const black = new THREE.MeshStandardMaterial({ color: "#111214", roughness: 0.6 });
const tyre = new THREE.MeshStandardMaterial({ color: "#1b1b1d", roughness: 0.9 });
const hub = new THREE.MeshStandardMaterial({ color: "#b8bcc4", metalness: 0.9, roughness: 0.3 });
export const Bus: React.FC<{ position: V3; rotation?: number }> = ({ position, rotation = 0 }) => {
  const L = 11.2;
  const W = 2.55;
  const H = 4.4;
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* body: front is +x */}
      <mesh material={busRed} position={[0, H / 2 + 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[L, H - 0.3, W]} />
      </mesh>
      {/* rounded roof */}
      <mesh material={busRed} position={[0, H - 0.15, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.15, 1, 1]} castShadow>
        <cylinderGeometry args={[W / 2, W / 2, L, 24, 1]} />
      </mesh>
      {/* window bands, both decks, both sides */}
      {[1, -1].map((side) =>
        [1.85, 3.45].map((y) => (
          <mesh key={`${side}-${y}`} material={glass} position={[-0.3, y, side * (W / 2 + 0.005)]}>
            <boxGeometry args={[L - 1.6, 0.95, 0.02]} />
          </mesh>
        )),
      )}
      {/* window pillars */}
      {[1, -1].map((side) =>
        Array.from({ length: 8 }).map((_, i) => (
          <group key={`${side}-${i}`}>
            {[1.85, 3.45].map((y) => (
              <mesh key={y} material={busRed} position={[-0.3 - (L - 1.6) / 2 + (i + 0.5) * ((L - 1.6) / 8), y, side * (W / 2 + 0.012)]}>
                <boxGeometry args={[0.12, 0.95, 0.02]} />
              </mesh>
            ))}
          </group>
        )),
      )}
      {/* front: windscreen + upper window + destination blind */}
      <mesh material={glass} position={[L / 2 + 0.005, 1.75, 0]}>
        <boxGeometry args={[0.02, 1.25, W - 0.3]} />
      </mesh>
      <mesh material={glass} position={[L / 2 + 0.005, 3.45, 0]}>
        <boxGeometry args={[0.02, 0.95, W - 0.3]} />
      </mesh>
      <mesh position={[L / 2 + 0.01, 2.72, 0]}>
        <boxGeometry args={[0.02, 0.32, W - 0.6]} />
        <meshBasicMaterial color="#ffcc33" toneMapped={false} />
      </mesh>
      {/* bumper, lights */}
      <mesh material={black} position={[L / 2 + 0.05, 0.45, 0]}>
        <boxGeometry args={[0.12, 0.35, W + 0.02]} />
      </mesh>
      {[1, -1].map((side) => (
        <mesh key={side} position={[L / 2 + 0.02, 0.85, side * 0.95]}>
          <boxGeometry args={[0.03, 0.18, 0.32]} />
          <meshBasicMaterial color="#fff6d8" toneMapped={false} />
        </mesh>
      ))}
      {/* skirt */}
      <mesh material={black} position={[0, 0.32, 0]}>
        <boxGeometry args={[L - 0.1, 0.18, W + 0.02]} />
      </mesh>
      {/* wheels */}
      {[L / 2 - 2.2, -L / 2 + 2.6].map((x) =>
        [1, -1].map((side) => (
          <group key={`${x}-${side}`} position={[x, 0.5, side * (W / 2 - 0.15)]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh material={tyre} castShadow>
              <cylinderGeometry args={[0.5, 0.5, 0.32, 28]} />
            </mesh>
            <mesh material={hub} position={[0, side * 0.17, 0]}>
              <cylinderGeometry args={[0.25, 0.25, 0.02, 20]} />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
};

/* ---------- Giraffe (5.5 m to the top of the head) ---------- */
const giraffeTex = () =>
  canvasTex("giraffe", 1024, 1024, (g) => {
    g.fillStyle = "#f3dfb0";
    g.fillRect(0, 0, 1024, 1024);
    const r = rng(11);
    const pts = Array.from({ length: 70 }).map(() => [r() * 1024, r() * 1024]);
    // Voronoi-ish patches: draw each cell by sampling
    const img = g.getImageData(0, 0, 1024, 1024);
    const d = img.data;
    for (let y = 0; y < 1024; y += 2) {
      for (let x = 0; x < 1024; x += 2) {
        let b1 = 1e9;
        let b2 = 1e9;
        let id = 0;
        for (let i = 0; i < pts.length; i++) {
          let dx = Math.abs(x - pts[i][0]);
          let dy = Math.abs(y - pts[i][1]);
          dx = Math.min(dx, 1024 - dx);
          dy = Math.min(dy, 1024 - dy);
          const dd = dx * dx + dy * dy;
          if (dd < b1) {
            b2 = b1;
            b1 = dd;
            id = i;
          } else if (dd < b2) b2 = dd;
        }
        const edge = Math.sqrt(b2) - Math.sqrt(b1);
        const inPatch = edge > 9;
        const shade = (id % 5) * 6;
        const c = inPatch ? [150 - shade, 82 - shade * 0.6, 34] : [243, 223, 176];
        for (let oy = 0; oy < 2; oy++)
          for (let ox = 0; ox < 2; ox++) {
            const k = ((y + oy) * 1024 + (x + ox)) * 4;
            d[k] = c[0];
            d[k + 1] = c[1];
            d[k + 2] = c[2];
          }
      }
    }
    g.putImageData(img, 0, 0);
  });

const Limb: React.FC<{ a: V3; b: V3; r0: number; r1: number; mat: THREE.Material }> = ({ a, b, r0, r1, mat }) => {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return (
    <mesh position={va.clone().add(vb).multiplyScalar(0.5)} quaternion={q} material={mat} castShadow>
      <cylinderGeometry args={[r1, r0, len, 18, 1]} />
    </mesh>
  );
};

export const Giraffe: React.FC<{ position: V3; rotation?: number; headTurn?: number; chew?: number }> = ({ position, rotation = 0, headTurn = 0, chew = 0 }) => {
  const coat = useMemo(() => {
    const t = giraffeTex().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
  }, []);
  const hoof = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3a2a1e", roughness: 0.8 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5a3a1e", roughness: 0.8 }), []);
  // facing -x (toward the figure)
  const shoulder: V3 = [-0.75, 2.75, 0];
  const headBase: V3 = [-1.55, 5.05, 0];
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* body */}
      <mesh material={coat} position={[0, 2.45, 0]} rotation={[0, 0, 0.18]} scale={[1.25, 0.62, 0.55]} castShadow>
        <sphereGeometry args={[1, 40, 28]} />
      </mesh>
      {/* legs */}
      {[
        [-0.75, 0.22],
        [-0.75, -0.22],
        [0.75, 0.2],
        [0.75, -0.2],
      ].map(([x, z], i) => (
        <group key={i}>
          <Limb a={[x, 2.1, z]} b={[x + (x < 0 ? -0.05 : 0.08), 0.12, z]} r0={0.13} r1={0.075} mat={coat} />
          <mesh material={hoof} position={[x + (x < 0 ? -0.05 : 0.08), 0.07, z]} castShadow>
            <cylinderGeometry args={[0.085, 0.095, 0.14, 12]} />
          </mesh>
        </group>
      ))}
      {/* neck */}
      <Limb a={shoulder} b={headBase} r0={0.34} r1={0.17} mat={coat} />
      {/* mane */}
      <Limb a={[shoulder[0] + 0.22, shoulder[1] + 0.15, 0]} b={[headBase[0] + 0.12, headBase[1] + 0.05, 0]} r0={0.06} r1={0.04} mat={dark} />
      {/* head */}
      <group position={headBase} rotation={[headTurn * 0.4, headTurn, 0]}>
        <mesh material={coat} position={[-0.25, 0.08, 0]} rotation={[0, 0, 0.35]} scale={[0.38, 0.17, 0.15]} castShadow>
          <sphereGeometry args={[1, 28, 20]} />
        </mesh>
        <mesh material={dark} position={[-0.55, -0.04 - chew * 0.015, 0]} scale={[0.09, 0.08, 0.1]}>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
        {/* ossicones */}
        {[0.07, -0.07].map((z) => (
          <group key={z}>
            <Limb a={[-0.05, 0.2, z]} b={[0.0, 0.45, z]} r0={0.025} r1={0.02} mat={coat} />
            <mesh material={dark} position={[0.0, 0.46, z]} scale={0.04}>
              <sphereGeometry args={[1, 12, 8]} />
            </mesh>
          </group>
        ))}
        {/* ears */}
        {[0.13, -0.13].map((z) => (
          <mesh key={z} material={coat} position={[0.06, 0.2, z]} rotation={[z > 0 ? 0.6 : -0.6, 0, 0]} scale={[0.05, 0.12, 0.03]}>
            <sphereGeometry args={[1, 12, 8]} />
          </mesh>
        ))}
        {/* eyes */}
        {[0.12, -0.12].map((z) => (
          <mesh key={z} position={[-0.18, 0.16, z]} scale={0.035}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial color="#120a06" roughness={0.2} />
          </mesh>
        ))}
      </group>
      {/* tail */}
      <Limb a={[1.15, 2.75, 0]} b={[1.35, 1.7, 0]} r0={0.04} r1={0.03} mat={coat} />
      <mesh material={dark} position={[1.36, 1.6, 0]} scale={[0.06, 0.16, 0.06]}>
        <sphereGeometry args={[1, 12, 8]} />
      </mesh>
    </group>
  );
};

/* ---------- Three-storey building (10.2 m to the parapet) ---------- */
export const Building: React.FC<{ position: V3; rotation?: number }> = ({ position, rotation = 0 }) => {
  const W = 9;
  const D = 8;
  const storey = 3.2;
  const H = storey * 3;
  const cols = 4;
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial map={rep(brickTex(), W / 2.2, H / 2.2)} roughness={0.9} />
      </mesh>
      {/* parapet + cornice */}
      <mesh position={[0, H + 0.3, 0]} castShadow>
        <boxGeometry args={[W + 0.3, 0.6, D + 0.3]} />
        <meshStandardMaterial map={rep(renderTex(), 4, 1)} color="#f2ece2" roughness={0.8} />
      </mesh>
      {[1, 2].map((f) => (
        <mesh key={f} position={[0, f * storey, 0]}>
          <boxGeometry args={[W + 0.12, 0.16, D + 0.12]} />
          <meshStandardMaterial color="#efe8dc" roughness={0.8} />
        </mesh>
      ))}
      {/* windows on the two visible faces */}
      {[0, 1, 2].map((f) =>
        Array.from({ length: cols }).map((_, c) => {
          const y = f * storey + 1.75;
          const isDoor = f === 0 && c === 1;
          return (
            <group key={`${f}-${c}`}>
              <group position={[-W / 2 + (c + 0.5) * (W / cols), isDoor ? 1.1 : y, D / 2 + 0.02]}>
                <mesh material={white}>
                  <boxGeometry args={[1.3, isDoor ? 2.25 : 1.75, 0.08]} />
                </mesh>
                <mesh position={[0, 0, 0.03]} material={isDoor ? undefined : glass}>
                  <boxGeometry args={[1.12, isDoor ? 2.1 : 1.58, 0.04]} />
                  {isDoor && <meshStandardMaterial color="#1f7a4c" roughness={0.4} />}
                </mesh>
              </group>
              {c < 3 && (
                <group position={[W / 2 + 0.02, y, -D / 2 + (c + 0.7) * (D / 3)]} rotation={[0, Math.PI / 2, 0]}>
                  <mesh material={white}>
                    <boxGeometry args={[1.3, 1.75, 0.08]} />
                  </mesh>
                  <mesh position={[0, 0, 0.03]} material={glass}>
                    <boxGeometry args={[1.12, 1.58, 0.04]} />
                  </mesh>
                </group>
              )}
            </group>
          );
        }),
      )}
    </group>
  );
};

/* ---------- Shared outdoor set: plaza, lawn, trees, distant street ---------- */
export const Outdoors: React.FC<{ sun?: V3 }> = ({ sun = [10, 12, 9] }) => {
  const trees = useMemo(() => {
    const r = rng(5);
    const out: { p: V3; s: number; c: string }[] = [];
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2;
      const d = 22 + r() * 50;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d - 10;
      if ((z > -6 && Math.abs(x) < 26) || Math.abs(x) < 14) continue; // keep the view (and the space behind Pip) clear
      out.push({ p: [x, 0, z], s: 1.2 + r() * 1.1, c: ["#3f9a3a", "#58b043", "#2f8a45"][i % 3] });
    }
    return out;
  }, []);
  const houses = useMemo(() => {
    const r = rng(9);
    return Array.from({ length: 14 }).map((_, i) => ({
      x: -70 + i * 11 + r() * 3,
      h: 6 + r() * 4,
      c: ["#ff9a8a", "#8fe3cf", "#ffd166", "#7cc6ff", "#c3a6ff", "#ffffff"][i % 6],
    }));
  }, []);
  return (
    <>
      <PhysicalSky sun={sun} />
      <fogExp2 attach="fog" args={["#cfe2f2", 0.0045]} />
      {/* lawn */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[600, 600]} />
        <meshStandardMaterial map={rep(grassTex(), 120, 120)} roughness={0.95} />
      </mesh>
      {/* plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2, 0.01, -2]} receiveShadow>
        <planeGeometry args={[30, 22]} />
        <meshStandardMaterial map={rep(pavingTex(), 15, 11)} roughness={0.85} />
      </mesh>
      {/* road behind */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -24]} receiveShadow>
        <planeGeometry args={[400, 8]} />
        <meshStandardMaterial map={rep(asphaltTex(), 100, 2)} roughness={0.9} />
      </mesh>
      {houses.map((h, i) => (
        <group key={i} position={[h.x * 1.4, 0, -58]}>
          <mesh position={[0, h.h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[9, h.h, 7]} />
            <Flat color={h.c} roughness={0.85} />
          </mesh>
          <mesh geometry={roofGeo} position={[0, h.h, 0]} scale={[9.4, 2.6, 7.4]} castShadow>
            <meshStandardMaterial map={rep(roofTex(), 3, 2)} roughness={0.8} />
          </mesh>
          {[-2.4, 0, 2.4].map((x) =>
            [h.h * 0.3, h.h * 0.7].map((y) => (
              <mesh key={`${x}-${y}`} material={glass} position={[x, y, 3.52]}>
                <boxGeometry args={[1.2, 1.3, 0.04]} />
              </mesh>
            )),
          )}
        </group>
      ))}
      {trees.map((t, i) => (
        <Tree key={i} position={t.p} s={t.s} color={t.c} />
      ))}
      {/* a few bushes near the plaza for scale */}
      {[
        [-6, -5],
        [9, -7],
        [-9, 3],
        [13, 2],
      ].map(([x, z], i) => (
        <mesh key={i} geometry={foliageGeo} position={[x, 0.45, z]} scale={[0.9, 0.6, 0.9]} castShadow receiveShadow>
          <Flat color="#3f9a3a" roughness={0.9} />
        </mesh>
      ))}
      <Cloud position={[-80, 70, -260]} s={16} seed={1} />
      <Cloud position={[60, 90, -300]} s={18} seed={2} />
      <Cloud position={[150, 60, -280]} s={14} seed={3} />
    </>
  );
};
