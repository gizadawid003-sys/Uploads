import { useMemo } from "react";
import * as THREE from "three";
import { rng } from "../hop/materials";
import { fbm3, moonTex, noise3, woodTex } from "../hop/textures";

type V3 = [number, number, number];
const SANS = "Inter, Arial, sans-serif";

/* ---------- helpers ---------- */
const cache = new Map<string, THREE.Texture>();
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, opts: { wrap?: boolean; srgb?: boolean } = {}) => {
  if (!cache.has(key)) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    if (opts.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (opts.wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    cache.set(key, t);
  }
  return cache.get(key)!;
};
const pixelTex = (key: string, w: number, h: number, px: (u: number, v: number) => [number, number, number], opts: { wrap?: boolean; srgb?: boolean } = {}) =>
  canvasTex(
    key,
    w,
    h,
    (g) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const c = px(x / w, y / h);
          const i = (y * w + x) * 4;
          img.data[i] = c[0];
          img.data[i + 1] = c[1];
          img.data[i + 2] = c[2];
          img.data[i + 3] = 255;
        }
      g.putImageData(img, 0, 0);
    },
    opts,
  );
const mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, k)));

/** Heightfield terrain with vertex colours. */
const terrain = (w: number, d: number, sx: number, sz: number, cx: number, cz: number, height: (x: number, z: number) => number, color: (x: number, z: number, y: number) => number[]) => {
  const g = new THREE.PlaneGeometry(w, d, sx, sz);
  g.rotateX(-Math.PI / 2);
  g.translate(cx, 0, cz);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = height(x, z);
    pos.setY(i, y);
    const c = color(x, z, y);
    col[i * 3] = c[0] / 255;
    col[i * 3 + 1] = c[1] / 255;
    col[i * 3 + 2] = c[2] / 255;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};
// Fine grain multiplied over vertex colours so close-ups aren't plastic.
const grainTex = () =>
  pixelTex(
    "grain",
    512,
    512,
    (u, v) => {
      const n = noise3(u * 64, v * 64, 1) * 0.5 + noise3(u * 160, v * 160, 4) * 0.3;
      const g = 225 + n * 40;
      return [g, g, g];
    },
    { wrap: true },
  );
const rippleTex = () =>
  pixelTex(
    "ripple",
    512,
    512,
    (u, v) => {
      const warp = noise3(u * 4, v * 4, 2) * 0.9;
      const r = Math.sin((v * 22 + warp) * Math.PI * 2) * 0.5 + 0.5;
      const g = 90 + r * 140 + noise3(u * 90, v * 90, 3) * 20;
      return [g, g, g];
    },
    { wrap: true, srgb: false },
  );
const rep = (t: THREE.Texture, x: number, y: number) => {
  const c = t.clone();
  c.repeat.set(x, y);
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  c.needsUpdate = true;
  return c;
};

/* ---------- water ---------- */
const waterNormal = () =>
  pixelTex(
    "waterN",
    512,
    512,
    (u, v) => {
      const h = (a: number, b: number) => fbm3(a * 6, b * 6, 0.5, 4);
      const e = 1 / 512;
      const dx = (h(u + e, v) - h(u - e, v)) * 40;
      const dy = (h(u, v + e) - h(u, v - e)) * 40;
      const n = new THREE.Vector3(-dx, -dy, 1).normalize();
      return [(n.x * 0.5 + 0.5) * 255, (n.y * 0.5 + 0.5) * 255, (n.z * 0.5 + 0.5) * 255];
    },
    { wrap: true, srgb: false },
  );
export const Water: React.FC<{ level: number; t: number; opacity?: number }> = ({ level, t, opacity = 0.92 }) => {
  const n = useMemo(() => rep(waterNormal(), 120, 120), []);
  n.offset.set(t * 0.01, t * 0.006);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, level, -300]} receiveShadow>
      <planeGeometry args={[3000, 3000]} />
      <meshPhysicalMaterial color="#14406c" roughness={0.3} metalness={0.05} clearcoat={0.6} clearcoatRoughness={0.25} normalMap={n} normalScale={new THREE.Vector2(0.22, 0.22)} transparent opacity={opacity} />
    </mesh>
  );
};

/* ---------- the coast: beach -> seabed, pier, rocks ---------- */
export const DECK = 1.1;
export const coastY = (x: number, z: number) => {
  const base = z > 0 ? 0.02 * z : z > -30 ? 0.09 * z : -2.7 + 0.03 * (z + 30);
  return base + fbm3(x * 0.05, 0.3, z * 0.05, 3) * 0.5 * Math.min(1, Math.max(0, -z / 20));
};
const coastColor = (x: number, z: number, y: number) => {
  const n = fbm3(x * 0.2, 1.7, z * 0.2, 3);
  if (y > 0.25) return mix([226, 205, 160], [210, 188, 140], n + 0.5);
  if (y > -0.6) return mix([150, 128, 92], [128, 108, 78], n + 0.5);
  const weed = Math.max(0, fbm3(x * 0.08, 5, z * 0.08, 3) - 0.05) * 4;
  return mix(mix([96, 86, 70], [78, 72, 62], n + 0.5), [58, 82, 52], weed);
};
export const Coast: React.FC = () => {
  const geo = useMemo(() => terrain(500, 700, 250, 350, 20, -220, coastY, coastColor), []);
  const grain = useMemo(() => rep(grainTex(), 120, 160), []);
  const rocks = useMemo(() => {
    const r = rng(41);
    return Array.from({ length: 70 }).map(() => {
      const x = -40 + r() * 140;
      const z = -10 - r() * 120;
      return { p: [x, coastY(x, z), z] as V3, s: 0.3 + r() * 1.2, rot: r() * 6, weed: r() > 0.5 };
    });
  }, []);
  return (
    <>
      <mesh geometry={geo} receiveShadow castShadow>
        <meshStandardMaterial vertexColors map={grain} roughness={0.9} />
      </mesh>
      {rocks.map((k, i) => (
        <mesh key={i} position={k.p} rotation={[k.rot, k.rot * 2, 0]} scale={[k.s, k.s * 0.6, k.s * 0.8]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.6, 1]} />
          <meshStandardMaterial color={k.weed ? "#3c5a34" : "#5a5650"} roughness={0.95} />
        </mesh>
      ))}
    </>
  );
};

const wood = new THREE.MeshStandardMaterial({ color: "#8a6a4a", roughness: 0.85 });
const slime = new THREE.MeshStandardMaterial({ color: "#2f3d2a", roughness: 0.9 });
export const Pier: React.FC<{ t: number }> = ({ t }) => {
  const deck = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: rep(woodTex(), 1, 12), color: "#9a7656", roughness: 0.8 });
    return m;
  }, []);
  const posts: number[] = [];
  for (let z = 3; z > -27; z -= 3) posts.push(z);
  return (
    <group>
      <mesh material={deck} position={[0, DECK, -11.5]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.16, 31]} />
      </mesh>
      {posts.map((z) =>
        [-1.15, 1.15].map((x) => {
          const g = coastY(x, z);
          const h = DECK - g;
          const wet = Math.max(0, 0 - g); // below the old water line: slimy
          return (
            <group key={`${x}${z}`}>
              <mesh material={wood} position={[x, g + h / 2, z]} castShadow>
                <cylinderGeometry args={[0.12, 0.14, h, 10]} />
              </mesh>
              {wet > 0.05 && (
                <mesh material={slime} position={[x, g + wet / 2, z]}>
                  <cylinderGeometry args={[0.145, 0.16, wet, 10]} />
                </mesh>
              )}
            </group>
          );
        }),
      )}
      {/* railings */}
      {[-1.25, 1.25].map((x) => (
        <group key={x}>
          <mesh material={wood} position={[x, DECK + 0.95, -11.5]}>
            <boxGeometry args={[0.08, 0.08, 31]} />
          </mesh>
          {posts.map((z) => (
            <mesh key={z} material={wood} position={[x, DECK + 0.5, z]}>
              <boxGeometry args={[0.08, 0.9, 0.08]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* lamps */}
      {[-4, -16].map((z) => (
        <group key={z} position={[-1.25, DECK, z]}>
          <mesh position={[0, 1.6, 0]}>
            <cylinderGeometry args={[0.05, 0.06, 3.2, 8]} />
            <meshStandardMaterial color="#2c313a" metalness={0.6} />
          </mesh>
          <mesh position={[0, 3.25, 0]}>
            <sphereGeometry args={[0.18, 16, 12]} />
            <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
          </mesh>
          <pointLight position={[0.2, 3.1, 0]} intensity={14 + Math.sin(t * 13 + z) * 0.4} distance={14} color="#ffc98a" />
        </group>
      ))}
    </group>
  );
};

/* ---------- the plug, its chain, and the whirlpool ---------- */
export const Plug: React.FC<{ position: V3; rotation?: V3 }> = ({ position, rotation = [0, 0, 0] }) => (
  <group position={position} rotation={rotation}>
    <mesh castShadow>
      <cylinderGeometry args={[0.55, 0.42, 0.42, 32]} />
      <meshPhysicalMaterial color="#1b1d22" roughness={0.45} clearcoat={0.4} />
    </mesh>
    <mesh position={[0, 0.32, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <torusGeometry args={[0.14, 0.035, 10, 24]} />
      <meshStandardMaterial color="#b8bec8" metalness={0.9} roughness={0.3} />
    </mesh>
  </group>
);
export const Chain: React.FC<{ a: V3; b: V3; sag?: number }> = ({ a, b, sag = 0.2 }) => {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const n = Math.max(2, Math.round(va.distanceTo(vb) / 0.11));
  const links = [];
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const p = va.clone().lerp(vb, k);
    p.y -= Math.sin(Math.PI * k) * sag;
    const dir = vb.clone().sub(va).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const twist = new THREE.Quaternion().setFromAxisAngle(dir, i % 2 ? Math.PI / 2 : 0);
    links.push(
      <mesh key={i} position={p} quaternion={twist.multiply(q)}>
        <torusGeometry args={[0.05, 0.014, 6, 12]} />
        <meshStandardMaterial color="#9aa1aa" metalness={0.9} roughness={0.35} />
      </mesh>,
    );
  }
  return <>{links}</>;
};
const swirlTex = () =>
  canvasTex("swirl", 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    g.translate(256, 256);
    for (let arm = 0; arm < 7; arm++) {
      g.beginPath();
      for (let k = 0; k < 120; k++) {
        const r = k * 2.1;
        const a = arm * ((Math.PI * 2) / 7) + k * 0.06;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (k === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokeStyle = "rgba(235,248,255,0.9)";
      g.lineWidth = 16;
      g.stroke();
    }
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 130);
    grad.addColorStop(0, "rgba(0,6,16,1)");
    grad.addColorStop(0.5, "rgba(0,10,26,0.85)");
    grad.addColorStop(1, "rgba(0,8,20,0)");
    g.fillStyle = grad;
    g.fillRect(-256, -256, 512, 512);
  });
export const Whirlpool: React.FC<{ position: V3; t: number; size: number; opacity: number }> = ({ position, t, size, opacity }) =>
  opacity > 0.01 ? (
    <mesh position={position} rotation={[-Math.PI / 2, 0, -t * 2.2]} scale={size}>
      <circleGeometry args={[1, 64]} />
      <meshBasicMaterial map={swirlTex()} color="#ffffff" transparent opacity={opacity} depthWrite={false} toneMapped={false} fog={false} />
    </mesh>
  ) : null;

/* ---------- harbour bits ---------- */
export const Boat: React.FC<{ position: V3; rotation: V3; color: string; s?: number }> = ({ position, rotation, color, s = 1 }) => (
  <group position={position} rotation={rotation} scale={s}>
    <mesh scale={[3.2, 1.1, 1.25]} rotation={[Math.PI, 0, 0]} castShadow receiveShadow>
      <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={color} roughness={0.6} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[3.1, 1.2, 1]}>
      <circleGeometry args={[1, 32]} />
      <meshStandardMaterial color="#a88660" roughness={0.8} />
    </mesh>
    <mesh position={[-0.6, 0.55, 0]} castShadow>
      <boxGeometry args={[1.4, 1.0, 1.3]} />
      <meshStandardMaterial color="#f4f1ea" roughness={0.6} />
    </mesh>
    <mesh position={[0.7, 1.6, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.06, 3.2, 8]} />
      <meshStandardMaterial color="#d8d2c4" />
    </mesh>
    <mesh position={[-0.1, 0.62, 0.66]}>
      <planeGeometry args={[0.9, 0.35]} />
      <meshStandardMaterial color="#1b2430" roughness={0.1} />
    </mesh>
  </group>
);
export const Quay: React.FC<{ x: number; z0: number; z1: number }> = ({ x, z0, z1 }) => {
  const bricks = useMemo(
    () =>
      pixelTex(
        "stone",
        512,
        256,
        (u, v) => {
          const row = Math.floor(v * 8);
          const off = row % 2 ? 0.5 : 0;
          const bu = (u * 6 + off) % 1;
          const bv = (v * 8) % 1;
          const mortar = bu < 0.04 || bv < 0.07;
          const n = noise3(u * 40, v * 40, row) * 20;
          const g = mortar ? 70 : 120 + n;
          return [g, g - 4, g - 10];
        },
        { wrap: true },
      ),
    [],
  );
  const len = z0 - z1;
  return (
    <mesh position={[x, -1.5, (z0 + z1) / 2]} castShadow receiveShadow>
      <boxGeometry args={[2, 2 * (DECK + 1.5), len]} />
      <meshStandardMaterial map={rep(bricks, len / 4, 2)} roughness={0.9} />
    </mesh>
  );
};
export const Fish: React.FC<{ position: V3; rotation?: V3; flop?: number; s?: number }> = ({ position, rotation = [0, 0, 0], flop = 0, s = 1 }) => (
  <group position={position} rotation={rotation} scale={s}>
    <group rotation={[0, 0, flop]}>
      <mesh scale={[0.22, 0.09, 0.05]} castShadow>
        <sphereGeometry args={[1, 24, 16]} />
        <meshPhysicalMaterial color="#9fb6c8" metalness={0.6} roughness={0.25} clearcoat={1} />
      </mesh>
      <mesh position={[-0.25, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.3]}>
        <coneGeometry args={[0.08, 0.12, 3]} />
        <meshStandardMaterial color="#7f96a8" />
      </mesh>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[0.13, 0.025, sd * 0.045]}>
          <sphereGeometry args={[0.018, 10, 8]} />
          <meshStandardMaterial color="#0c0c0c" />
        </mesh>
      ))}
    </group>
  </group>
);
const towelTex = () =>
  canvasTex("towel", 256, 512, (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#ffffff" : "#ff5a7a";
      g.fillRect(0, i * 64, 256, 64);
    }
  });
export const Towel: React.FC<{ position: V3; rot: number }> = ({ position, rot }) => (
  <mesh position={position} rotation={[-Math.PI / 2, 0, rot]} receiveShadow>
    <planeGeometry args={[0.8, 1.6]} />
    <meshStandardMaterial map={towelTex()} roughness={0.95} side={THREE.DoubleSide} />
  </mesh>
);

/* ---------- Channel seabed ---------- */
export const Seabed: React.FC = () => {
  const geo = useMemo(
    () =>
      terrain(
        400,
        300,
        200,
        150,
        20,
        -100,
        (x, z) => fbm3(x * 0.03, 2.2, z * 0.03, 4) * 2.2 + Math.max(0, -z - 60) * 0.02,
        (x, z) => {
          const n = fbm3(x * 0.15, 3, z * 0.15, 3);
          const wet = Math.max(0, fbm3(x * 0.05, 8, z * 0.05, 3) - 0.1) * 3;
          return mix(mix([150, 128, 96], [122, 106, 82], n + 0.5), [76, 80, 74], wet);
        },
      ),
    [],
  );
  const grain = useMemo(() => rep(grainTex(), 100, 75), []);
  const ripple = useMemo(() => rep(rippleTex(), 60, 45), []);
  const bits = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 90 }).map(() => {
      const x = -30 + r() * 80;
      const z = -40 + r() * 46;
      return { x, z, kind: r(), s: 0.4 + r() * 0.9, rot: r() * 6 };
    });
  }, []);
  return (
    <>
      <mesh geometry={geo} receiveShadow>
        <meshStandardMaterial vertexColors map={grain} bumpMap={ripple} bumpScale={1.4} roughness={0.85} />
      </mesh>
      {bits.map((b, i) => {
        const y = fbm3(b.x * 0.03, 2.2, b.z * 0.03, 4) * 2.2;
        if (b.kind < 0.45)
          return (
            <mesh key={i} position={[b.x, y + 0.1 * b.s, b.z]} rotation={[b.rot, b.rot, 0]} scale={[b.s, b.s * 0.55, b.s * 0.8]} castShadow receiveShadow>
              <dodecahedronGeometry args={[0.5, 1]} />
              <meshStandardMaterial color="#6a665e" roughness={0.95} />
            </mesh>
          );
        if (b.kind < 0.8)
          // seaweed, flopped flat now there's no water to hold it up
          return (
            <mesh key={i} position={[b.x, y + 0.03, b.z]} rotation={[-Math.PI / 2, 0, b.rot]} scale={[b.s * 0.5, b.s * 1.4, 1]}>
              <circleGeometry args={[0.5, 12]} />
              <meshStandardMaterial color="#3b6a2e" roughness={0.6} side={THREE.DoubleSide} />
            </mesh>
          );
        return (
          <group key={i} position={[b.x, y + 0.03, b.z]} rotation={[-Math.PI / 2, 0, b.rot]} scale={0.25 * b.s}>
            {[0, 1, 2, 3, 4].map((k) => (
              <mesh key={k} rotation={[0, 0, (k / 5) * Math.PI * 2]} position={[Math.cos((k / 5) * Math.PI * 2 + Math.PI / 2) * 0.35, Math.sin((k / 5) * Math.PI * 2 + Math.PI / 2) * 0.35, 0]} scale={[0.18, 0.4, 0.08]}>
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial color="#ff7a3a" roughness={0.6} />
              </mesh>
            ))}
          </group>
        );
      })}
    </>
  );
};
const arrowTex = (key: string, text: string, sub: string, right: boolean, bg: string) =>
  canvasTex(key, 1024, 256, (g) => {
    g.fillStyle = bg;
    g.beginPath();
    if (right) {
      g.moveTo(0, 20);
      g.lineTo(860, 20);
      g.lineTo(1010, 128);
      g.lineTo(860, 236);
      g.lineTo(0, 236);
    } else {
      g.moveTo(1024, 20);
      g.lineTo(164, 20);
      g.lineTo(14, 128);
      g.lineTo(164, 236);
      g.lineTo(1024, 236);
    }
    g.closePath();
    g.fill();
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.font = `800 104px ${SANS}`;
    g.fillText(text, right ? 440 : 584, 140);
    g.font = `700 52px ${SANS}`;
    g.fillStyle = "#ffe08a";
    g.fillText(sub, right ? 440 : 584, 208);
  });
export const Signpost: React.FC<{ position: V3; rotation?: number }> = ({ position, rotation = 0 }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    <mesh position={[0, 1.3, 0]} material={wood} castShadow>
      <boxGeometry args={[0.12, 2.6, 0.12]} />
    </mesh>
    <mesh position={[0.55, 2.25, 0.07]}>
      <planeGeometry args={[1.5, 0.375]} />
      <meshStandardMaterial map={arrowTex("fr", "FRANCE", "33 km", true, "#1d4ed8")} roughness={0.6} transparent />
    </mesh>
    <mesh position={[-0.55, 1.78, 0.07]}>
      <planeGeometry args={[1.5, 0.375]} />
      <meshStandardMaterial map={arrowTex("en", "ENGLAND", "you came from here", false, "#c81e3a")} roughness={0.6} transparent />
    </mesh>
    <mesh position={[0, 1.2, 0.07]}>
      <planeGeometry args={[0.9, 0.36]} />
      <meshStandardMaterial
        map={canvasTex("noswim", 512, 205, (g) => {
          g.fillStyle = "#fff";
          g.fillRect(0, 0, 512, 205);
          g.fillStyle = "#c81e3a";
          g.fillRect(0, 0, 512, 22);
          g.fillRect(0, 183, 512, 22);
          g.fillStyle = "#111";
          g.textAlign = "center";
          g.font = `800 64px ${SANS}`;
          g.fillText("NO SWIMMING", 256, 125);
        })}
        roughness={0.6}
      />
    </mesh>
  </group>
);
export const Anchor: React.FC<{ position: V3; rotation?: V3 }> = ({ position, rotation = [0, 0, 0] }) => {
  const m = <meshStandardMaterial color="#5a4a3e" metalness={0.6} roughness={0.7} />;
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 1.4, 10]} />
        {m}
      </mesh>
      <mesh position={[0, 0.15, 0]} rotation={[0, 0, Math.PI]} castShadow>
        <torusGeometry args={[0.5, 0.06, 8, 24, Math.PI]} />
        {m}
      </mesh>
      <mesh position={[0, 1.45, 0]}>
        <torusGeometry args={[0.13, 0.04, 8, 16]} />
        {m}
      </mesh>
      <mesh position={[0, 1.1, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.05, 0.05, 0.8, 8]} />
        {m}
      </mesh>
    </group>
  );
};

/* ---------- shelf edge + the long slope ---------- */
export const edgeY = (x: number, z: number) => {
  const flat = fbm3(x * 0.04, 4, z * 0.04, 3) * 0.6;
  const e = -6 + fbm3(x * 0.08, 9, 0, 2) * 1.5; // edge position wobbles along x
  const side = 1.4 + fbm3(0, 9, z * 0.15, 2) * 0.6; // the shelf is a headland: it drops on the +x side too
  const d = Math.max(e - z, x - side, 0);
  if (d <= 0) return flat;
  return flat - d * d * 0.35 - d * 0.8;
};
export const ShelfEdge: React.FC = () => {
  const geo = useMemo(
    () =>
      terrain(220, 120, 220, 240, 0, -40, edgeY, (x, z, y) => {
        const n = fbm3(x * 0.2, 5, z * 0.2, 3);
        return mix(mix([150, 138, 112], [120, 112, 96], n + 0.5), [40, 46, 60], Math.min(1, -y / 25));
      }),
    [],
  );
  const grain = useMemo(() => rep(grainTex(), 80, 40), []);
  return (
    <mesh geometry={geo} receiveShadow castShadow>
      <meshStandardMaterial vertexColors map={grain} roughness={0.9} />
    </mesh>
  );
};
export const slopeY = (x: number, z: number) => (x < 22 ? -x * 0.32 : -7.04 - (x - 22) * 0.03) + fbm3(x * 0.05, 6, z * 0.05, 4) * 2.5;
export const DeepSlope: React.FC = () => {
  const geo = useMemo(
    () =>
      terrain(400, 260, 240, 160, 60, -90, slopeY, (x, z) => {
        const n = fbm3(x * 0.15, 7, z * 0.15, 3);
        return mix([108, 104, 98], [84, 82, 80], n + 0.5);
      }),
    [],
  );
  const grain = useMemo(() => rep(grainTex(), 100, 65), []);
  return (
    <mesh geometry={geo} receiveShadow castShadow>
      <meshStandardMaterial vertexColors map={grain} roughness={0.92} />
    </mesh>
  );
};

/* ---------- a liner's bow, sitting in the mud ---------- */
const hullGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(-40, -6);
  for (let x = -36; x <= 12; x += 4) s.lineTo(x, -6);
  s.quadraticCurveTo(20, -5.6, 24, 0);
  s.quadraticCurveTo(20, 5.6, 12, 6);
  for (let x = 8; x >= -40; x -= 4) s.lineTo(x, 6);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 13, steps: 26, bevelEnabled: false, curveSegments: 24 });
  g.rotateX(-Math.PI / 2); // extrude upward: shape x -> x, shape y -> -z
  const pos = g.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const red = [0.42, 0.12, 0.07];
  const black = [0.07, 0.065, 0.06];
  const cream = [0.85, 0.8, 0.68];
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const x = pos.getX(i);
    const c = y < 3.6 ? red : y > 11.4 && y < 11.9 ? cream : black;
    col.set(c, i * 3);
    // raked stem: the bow leans forward the higher it goes; the deck sheers up toward the bow
    const bow = Math.max(0, (x - 4) / 20);
    pos.setX(i, x + bow * y * 0.55);
    pos.setY(i, y * (1 + bow * 0.12));
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
})();
const rust = () =>
  pixelTex(
    "rust",
    512,
    512,
    (u, v) => {
      const n = fbm3(u * 8, v * 30, 2, 4);
      const streak = Math.max(0, noise3(u * 90, v * 3, 1)) * 2;
      return mix(mix([235, 228, 220], [205, 190, 175], n + 0.5), [255, 140, 70], Math.min(1, streak) * 0.85) as [number, number, number];
    },
    { wrap: true },
  );
export const Wreck: React.FC<{ position: V3; rotation: V3 }> = ({ position, rotation }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: rep(rust(), 0.12, 0.1), vertexColors: true, roughness: 0.9, metalness: 0.25 }), []);
  const ports = [];
  for (let i = 0; i < 19; i++)
    for (const row of [6.6, 8.6, 10.4])
      ports.push(
        <group key={`${i}-${row}`}>
          <mesh position={[10 - i * 2.4, row, 6.03]}>
            <circleGeometry args={[0.42, 16]} />
            <meshStandardMaterial color="#d9b871" emissive="#ffcf80" emissiveIntensity={0.08} roughness={0.3} />
          </mesh>
          <mesh position={[10 - i * 2.4, row, -6.03]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[0.42, 16]} />
            <meshStandardMaterial color="#d9b871" emissive="#ffcf80" emissiveIntensity={0.08} roughness={0.3} />
          </mesh>
        </group>,
      );
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={hullGeo} material={mat} castShadow receiveShadow />
      {ports}
      {/* bow rail */}
      {Array.from({ length: 22 }).map((_, i) => {
        const x = 23 - i * 2;
        const zz = x > 12 ? 6 * Math.min(1, (24 - x) / 12) ** 0.6 : 6;
        return [1, -1].map((sd) => (
          <mesh key={`${i}${sd}`} position={[x + Math.max(0, (x - 4) / 20) * 14, 13.6 + Math.max(0, (x - 4) / 20) * 1.6, sd * zz * 0.97]}>
            <cylinderGeometry args={[0.05, 0.05, 1.2, 6]} />
            <meshStandardMaterial color="#5a3420" roughness={0.9} />
          </mesh>
        ));
      })}
      {/* rusticles hanging off the deck edge */}
      {Array.from({ length: 24 }).map((_, i) => (
        <group key={i}>
          {[6.05, -6.05].map((zz) => (
            <mesh key={zz} position={[11 - i * 2.1, 12.4, zz]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.18, 1.2 + (i % 4) * 0.6, 6]} />
              <meshStandardMaterial color="#7a3a1e" roughness={1} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/* ---------- trench rim ---------- */
export const rimY = (x: number, z: number) => {
  const n = fbm3(x * 0.05, 11, z * 0.05, 4) * 1.5;
  const wall = -4 + fbm3(x * 0.1, 13, 0, 2) * 1.2;
  if (z > wall) return n;
  const d = wall - z;
  return n - d * 3.2;
};
export const TrenchRim: React.FC = () => {
  const geo = useMemo(
    () =>
      terrain(240, 140, 240, 280, 0, -50, rimY, (x, z, y) => {
        const n = fbm3(x * 0.2, 12, z * 0.2, 3);
        return mix(mix([92, 88, 84], [70, 68, 66], n + 0.5), [18, 22, 34], Math.min(1, -y / 40));
      }),
    [],
  );
  const grain = useMemo(() => rep(grainTex(), 90, 50), []);
  return (
    <mesh geometry={geo} receiveShadow castShadow>
      <meshStandardMaterial vertexColors map={grain} roughness={0.9} />
    </mesh>
  );
};

/* ---------- cross-section diagram (1 unit = 1 km) ---------- */
export const TRENCH_FLOOR = -10.935;
export const RIM = -6;
const profileGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(-14, -16);
  s.lineTo(-14, -4.2);
  s.lineTo(-9, -4.6);
  s.lineTo(-6, -5.6);
  s.lineTo(-4.4, RIM);
  s.lineTo(-1.2, -10.2);
  s.lineTo(-0.5, TRENCH_FLOOR);
  s.lineTo(0.5, TRENCH_FLOOR);
  s.lineTo(1.4, -10.0);
  s.lineTo(4.6, RIM);
  s.lineTo(7, -5.4);
  s.lineTo(14, -4.4);
  s.lineTo(14, -16);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: false });
  g.translate(0, 0, -6);
  return g;
})();
const everestGeo = (() => {
  const pts = [
    [1.05, 0],
    [0.92, 1.2],
    [0.8, 2.6],
    [0.64, 4.1],
    [0.5, 5.4],
    [0.33, 6.8],
    [0.18, 7.9],
    [0.001, 8.849],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, 9);
})();
export const Diagram: React.FC<{ everestY: number }> = ({ everestY }) => (
  <>
    <mesh geometry={profileGeo} receiveShadow>
      <meshStandardMaterial color="#5a4636" roughness={0.9} />
    </mesh>
    {/* old sea level: dashed line */}
    {Array.from({ length: 28 }).map((_, i) => (
      <mesh key={i} position={[-13.5 + i, 0, 0.02]}>
        <boxGeometry args={[0.55, 0.05, 0.05]} />
        <meshBasicMaterial color="#7fc4ff" toneMapped={false} />
      </mesh>
    ))}
    <group position={[0, everestY, -2]}>
      <mesh geometry={everestGeo}>
        <meshStandardMaterial color="#eaf6ff" emissive="#9fd8ff" emissiveIntensity={0.35} transparent opacity={0.4} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={everestGeo}>
        <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.35} toneMapped={false} />
      </mesh>
    </group>
  </>
);

/* ---------- planets ---------- */
const drainedEarthTex = () =>
  pixelTex("drained", 1024, 512, (u, v) => {
    const lat = (0.5 - v) * Math.PI;
    const lon = u * Math.PI * 2;
    const px = Math.cos(lat) * Math.cos(lon);
    const py = Math.sin(lat);
    const pz = Math.cos(lat) * Math.sin(lon);
    const h = fbm3(px * 1.7 + 3, py * 1.7, pz * 1.7, 6) + 0.04;
    const det = fbm3(px * 8, py * 8, pz * 8, 3);
    const alat = Math.abs(py);
    let col: number[];
    if (h > 0.02) {
      const desert = Math.max(0, 1 - Math.abs(alat - 0.35) * 5) * (fbm3(px * 3, py * 3, pz * 3 + 9, 3) + 0.3);
      col = mix([88, 102, 52], [176, 150, 98], desert * 1.4 + det * 0.4 + 0.3);
    } else {
      // empty basins: pale shelves, dark abyssal plains, white salt pans in the lowest spots
      const depth = Math.min(1, (0.02 - h) * 4);
      col = mix([190, 176, 148], [96, 86, 76], depth);
      const ridge = Math.max(0, 1 - Math.abs(fbm3(px * 2.4 + 5, py * 2.4, pz * 2.4, 3)) * 18);
      col = mix(col, [70, 62, 56], ridge * 0.6);
      if (h < -0.16 && det > 0.05) col = mix(col, [236, 230, 216], (det - 0.05) * 6);
    }
    if (alat > 0.88 + det * 0.05) col = [236, 242, 248];
    return col as [number, number, number];
  });
const marsTex = () =>
  pixelTex("mars", 1024, 512, (u, v) => {
    const lat = (0.5 - v) * Math.PI;
    const lon = u * Math.PI * 2;
    const px = Math.cos(lat) * Math.cos(lon);
    const py = Math.sin(lat);
    const pz = Math.cos(lat) * Math.sin(lon);
    const n = fbm3(px * 2 + 11, py * 2, pz * 2, 6);
    const det = fbm3(px * 10, py * 10, pz * 10, 3);
    let col = mix([196, 98, 52], [120, 52, 30], n * 1.8 + 0.4);
    col = mix(col, [222, 150, 96], Math.max(0, det) * 0.8);
    if (Math.abs(py) > 0.93 + det * 0.03) col = [240, 232, 226];
    return col as [number, number, number];
  });
const glow = new THREE.MeshBasicMaterial({ color: "#7fb8ff", transparent: true, opacity: 0.18, side: THREE.BackSide, depthWrite: false, toneMapped: false });
export const Planet: React.FC<{ kind: "earth" | "mars"; radius: number; rotation: number; opacity?: number }> = ({ kind, radius, rotation, opacity = 1 }) => {
  const map = kind === "earth" ? drainedEarthTex() : marsTex();
  return (
    <group rotation={[0.4, rotation, 0.1]}>
      <mesh scale={radius}>
        <sphereGeometry args={[1, 128, 64]} />
        <meshStandardMaterial map={map} bumpMap={map} bumpScale={2} roughness={0.95} transparent={opacity < 1} opacity={opacity} depthWrite={opacity > 0.5} />
      </mesh>
      {kind === "earth" && (
        <mesh scale={radius * 1.04} material={glow}>
          <sphereGeometry args={[1, 64, 32]} />
        </mesh>
      )}
    </group>
  );
};

/* ---------- salt-flat desert ---------- */
const crackTex = () =>
  canvasTex(
    "cracks",
    768,
    768,
    (g) => {
      const W = 768;
      const r = rng(5);
      const pts = Array.from({ length: 70 }).map(() => [r() * W, r() * W]);
      const img = g.createImageData(W, W);
      for (let y = 0; y < W; y++)
        for (let x = 0; x < W; x++) {
          let d1 = 1e9;
          let d2 = 1e9;
          for (const [px, py] of pts)
            for (let ox = -1; ox <= 1; ox++)
              for (let oy = -1; oy <= 1; oy++) {
                const dx = x - (px + ox * W);
                const dy = y - (py + oy * W);
                const d = dx * dx + dy * dy;
                if (d < d1) {
                  d2 = d1;
                  d1 = d;
                } else if (d < d2) d2 = d;
              }
          const edge = Math.sqrt(d2) - Math.sqrt(d1);
          const n = noise3(x * 0.05, y * 0.05, 2) * 12;
          let c = edge < 2.2 ? 120 : 236 + n;
          if (edge >= 2.2 && edge < 5) c = 214 + n;
          const i = (y * W + x) * 4;
          img.data[i] = c;
          img.data[i + 1] = c - 6;
          img.data[i + 2] = c - 18;
          img.data[i + 3] = 255;
        }
      g.putImageData(img, 0, 0);
    },
    { wrap: true },
  );
export const SaltFlat: React.FC = () => {
  const m = useMemo(() => rep(crackTex(), 70, 70), []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[400, 400]} />
      <meshStandardMaterial map={m} color="#cfc4b2" bumpMap={m} bumpScale={1.2} roughness={0.95} />
    </mesh>
  );
};
export const FishBones: React.FC<{ position: V3; rotation?: number }> = ({ position, rotation = 0 }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    <mesh position={[0, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.012, 0.012, 0.6, 6]} />
      <meshStandardMaterial color="#efe8da" />
    </mesh>
    {Array.from({ length: 9 }).map((_, i) => (
      <mesh key={i} position={[-0.22 + i * 0.055, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.006, 0.004, 0.22 - Math.abs(i - 4) * 0.02, 5]} />
        <meshStandardMaterial color="#efe8da" />
      </mesh>
    ))}
    <mesh position={[0.34, 0.04, 0]} scale={[0.09, 0.06, 0.05]}>
      <sphereGeometry args={[1, 12, 8]} />
      <meshStandardMaterial color="#efe8da" />
    </mesh>
  </group>
);

export const GlowMoon: React.FC<{ position: V3; radius: number }> = ({ position, radius }) => (
  <group position={position}>
    <mesh scale={radius}>
      <sphereGeometry args={[1, 64, 32]} />
      <meshBasicMaterial map={moonTex()} color="#e8eeff" toneMapped={false} fog={false} />
    </mesh>
    <mesh scale={radius * 1.6}>
      <sphereGeometry args={[1, 32, 16]} />
      <meshBasicMaterial color="#8fb0ff" transparent opacity={0.12} depthWrite={false} toneMapped={false} fog={false} />
    </mesh>
  </group>
);
