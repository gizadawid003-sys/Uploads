import { useMemo } from "react";
import * as THREE from "three";
import { rng } from "../hop/materials";
import { Tree } from "../hop/props";
import { asphaltTex, fbm3, grassTex, noise3, pavingTex } from "../hop/textures";

type V3 = [number, number, number];
const SANS = "Inter, Arial, sans-serif";

const cache = new Map<string, THREE.Texture>();
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, wrap = false) => {
  if (!cache.has(key)) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    cache.set(key, t);
  }
  return cache.get(key)!;
};
const rep = (t: THREE.Texture, x: number, y: number) => {
  const c = t.clone();
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  c.repeat.set(x, y);
  c.needsUpdate = true;
  return c;
};

/* ---------- silhouettes (used by the shadow-free sign, the timeline card) ---------- */
export const REX_PATH =
  "M2 26 C20 20 34 14 48 13 C58 12 66 10 72 6 C78 3 90 3 97 7 L98 12 L88 13 L96 15 L95 18 L80 18 C74 19 70 22 66 26 L70 30 L68 32 L63 29 C60 33 58 36 58 40 L62 52 L68 56 L68 58 L56 58 L54 54 L48 42 L44 44 L42 54 L46 58 L34 58 L34 55 L37 52 L36 42 C30 38 20 32 2 26 Z";
export const STEGO_PATH =
  "M2 40 C10 34 20 30 30 26 C40 18 60 18 70 26 C78 30 86 34 92 38 L98 40 L92 42 C86 42 80 40 76 42 L76 54 L70 54 L68 44 L50 46 L48 54 L42 54 L40 46 C30 46 14 44 2 40 Z M30 25 L34 15 L39 22 Z M40 20 L45 9 L50 18 Z M51 18 L56 7 L61 18 Z M62 21 L67 12 L71 25 Z";

/* ---------- facades ---------- */
const FACADES = [
  { wall: "#b5523b", trim: "#e8dcc8" },
  { wall: "#e2d3b5", trim: "#8a7a62" },
  { wall: "#8c9399", trim: "#e7e7e2" },
  { wall: "#5f7d8c", trim: "#eae4d6" },
  { wall: "#d98f5a", trim: "#f3eadb" },
];
const facadeTex = (i: number) =>
  canvasTex(
    `facade${i}`,
    512,
    512,
    (g) => {
      const f = FACADES[i];
      g.fillStyle = f.wall;
      g.fillRect(0, 0, 512, 512);
      const r = rng(30 + i);
      // texture noise
      for (let k = 0; k < 2500; k++) {
        g.fillStyle = `rgba(0,0,0,${r() * 0.06})`;
        g.fillRect(r() * 512, r() * 512, 2 + r() * 6, 1 + r() * 3);
      }
      // 4 x 4 windows
      for (let cx = 0; cx < 4; cx++)
        for (let cy = 0; cy < 4; cy++) {
          const x = cx * 128 + 30;
          const y = cy * 128 + 22;
          g.fillStyle = f.trim;
          g.fillRect(x - 8, y - 8, 84, 100);
          const grd = g.createLinearGradient(x, y, x + 40, y + 84);
          const lit = r() < 0.18;
          grd.addColorStop(0, lit ? "#ffd38a" : "#9cc0dc");
          grd.addColorStop(0.55, lit ? "#e7a552" : "#3d5f80");
          grd.addColorStop(1, lit ? "#c27d3a" : "#22364d");
          g.fillStyle = grd;
          g.fillRect(x, y, 68, 84);
          g.fillStyle = f.trim;
          g.fillRect(x + 31, y, 6, 84);
          g.fillRect(x, y + 36, 68, 5);
          g.fillStyle = "rgba(0,0,0,0.25)";
          g.fillRect(x - 8, y + 92, 84, 6);
        }
    },
    true,
  );
const SHOPS = [
  { name: "CAFÉ", bg: "#2f5d46", awn: ["#2f5d46", "#f1eadc"] },
  { name: "BAKERY", bg: "#8a3b2a", awn: ["#c9473a", "#f6efe2"] },
  { name: "PET SHOP", bg: "#2d4f8a", awn: ["#3a6fc4", "#f6efe2"] },
  { name: "BOOKS", bg: "#4a3a2a", awn: ["#7a5a3a", "#efe4cc"] },
  { name: "PHARMACY", bg: "#1f6e66", awn: ["#2a9a8c", "#f2f2ec"] },
  { name: "PIZZA", bg: "#a0301f", awn: ["#2f8a4a", "#f6efe2"] },
];
const shopTex = (i: number) =>
  canvasTex(`shop${i}`, 1024, 512, (g) => {
    const s = SHOPS[i];
    g.fillStyle = "#3a3632";
    g.fillRect(0, 0, 1024, 512);
    g.fillStyle = s.bg;
    g.fillRect(0, 0, 1024, 120);
    g.fillStyle = "#f6efe2";
    g.textAlign = "center";
    g.font = `800 84px ${SANS}`;
    g.fillText(s.name, 512, 92);
    // windows + door
    const glass = (x: number, w: number) => {
      const grd = g.createLinearGradient(x, 150, x + w, 500);
      grd.addColorStop(0, "#b9d4e6");
      grd.addColorStop(0.5, "#5c7a92");
      grd.addColorStop(1, "#2a3a4a");
      g.fillStyle = grd;
      g.fillRect(x, 150, w, 340);
      g.fillStyle = "rgba(255,255,255,0.18)";
      g.beginPath();
      g.moveTo(x + w * 0.15, 150);
      g.lineTo(x + w * 0.45, 150);
      g.lineTo(x + w * 0.1, 490);
      g.lineTo(x - w * 0.2 + w * 0.2, 490);
      g.fill();
    };
    glass(40, 380);
    glass(604, 380);
    g.fillStyle = "#2b2622";
    g.fillRect(450, 160, 124, 352);
    g.fillStyle = "#6a8aa0";
    g.fillRect(468, 180, 88, 200);
  });
export const Building: React.FC<{ x: number; z0: number; z1: number; h: number; side: number; variant: number; shop: number }> = ({ x, z0, z1, h, side, variant, shop }) => {
  const len = z0 - z1;
  const depth = 14;
  const fm = useMemo(() => new THREE.MeshStandardMaterial({ map: rep(facadeTex(variant), len / 12, (h - 4.2) / 13.6), roughness: 0.85 }), [variant, len, h]);
  const sm = useMemo(() => new THREE.MeshStandardMaterial({ map: shopTex(shop), roughness: 0.5, metalness: 0.1 }), [shop]);
  const awnTex = useMemo(
    () =>
      canvasTex(`awn${shop}`, 256, 64, (g) => {
        for (let i = 0; i < 8; i++) {
          g.fillStyle = SHOPS[shop].awn[i % 2];
          g.fillRect(i * 32, 0, 32, 64);
        }
      }),
    [shop],
  );
  const cx = x + side * (depth / 2);
  const face = x; // facade plane x
  return (
    <group>
      <mesh position={[cx, 4.2 + (h - 4.2) / 2, (z0 + z1) / 2]} material={fm} castShadow receiveShadow>
        <boxGeometry args={[depth, h - 4.2, len]} />
      </mesh>
      {/* cornice */}
      <mesh position={[face + side * 0.2, h + 0.25, (z0 + z1) / 2]} castShadow>
        <boxGeometry args={[0.8, 0.5, len]} />
        <meshStandardMaterial color={FACADES[variant].trim} roughness={0.8} />
      </mesh>
      {/* ground floor */}
      <mesh position={[cx, 2.1, (z0 + z1) / 2]} castShadow receiveShadow>
        <boxGeometry args={[depth, 4.2, len]} />
        <meshStandardMaterial color="#3a3632" roughness={0.8} />
      </mesh>
      <mesh position={[face - side * 0.02, 2.1, (z0 + z1) / 2]} rotation={[0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0]} material={sm}>
        <planeGeometry args={[Math.min(len - 0.6, 12), 4.2]} />
      </mesh>
      {/* awning */}
      <mesh position={[face - side * 0.8, 3.75, (z0 + z1) / 2]} rotation={[0, 0, side * 0.35]} castShadow>
        <boxGeometry args={[1.8, 0.06, Math.min(len - 0.6, 12)]} />
        <meshStandardMaterial map={awnTex} roughness={0.8} />
      </mesh>
    </group>
  );
};
export const STREET_BLOCKS = (() => {
  const r = rng(8);
  const out: { x: number; z0: number; z1: number; h: number; side: number; variant: number; shop: number }[] = [];
  for (const side of [-1, 1]) {
    let z = 34;
    let i = side > 0 ? 1 : 0;
    while (z > -170) {
      const len = 10 + Math.floor(r() * 8);
      // the side street Biscuit appears from (right side, around z = -46)
      if (side > 0 && z - len < -38 && z > -56) {
        z = -56;
        continue;
      }
      out.push({ x: side * 9, z0: z, z1: z - len, h: 12 + Math.floor(r() * 5) * 4, side, variant: i % FACADES.length, shop: (i * 7) % SHOPS.length });
      z -= len;
      i++;
    }
  }
  return out;
})();
// keep the café near the camera on the left
STREET_BLOCKS.forEach((b) => {
  if (b.side < 0 && b.z0 > 0 && b.z1 < 12) b.shop = 0;
});

export const CityStreet: React.FC = () => {
  const road = useMemo(() => new THREE.MeshStandardMaterial({ map: rep(asphaltTex(), 6, 120), roughness: 0.9 }), []);
  const walk = useMemo(() => new THREE.MeshStandardMaterial({ map: rep(pavingTex(), 4, 120), roughness: 0.85 }), []);
  const trees = useMemo(() => {
    const out: V3[] = [];
    for (let z = 26; z > -150; z -= 13) {
      out.push([-7.6, 0, z]);
      out.push([7.6, 0, z - 6]);
    }
    return out.filter((p) => !(p[0] > 0 && p[2] < -36 && p[2] > -58) && !(p[0] > 0 && p[2] > 4 && p[2] < 10) && !(p[0] > 0 && p[2] > 14 && p[2] < 24));
  }, []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -60]} material={road} receiveShadow>
        <planeGeometry args={[10, 220]} />
      </mesh>
      {/* side street */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[40, 0.001, -47]} material={road} receiveShadow>
        <planeGeometry args={[70, 10]} />
      </mesh>
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[sd * 7, 0.14, -60]} material={walk} receiveShadow>
            <planeGeometry args={[4, 220]} />
          </mesh>
          <mesh position={[sd * 5.05, 0.07, -60]} receiveShadow castShadow>
            <boxGeometry args={[0.2, 0.14, 220]} />
            <meshStandardMaterial color="#b9b6ae" roughness={0.8} />
          </mesh>
        </group>
      ))}
      {/* centre line + crossing */}
      {Array.from({ length: 50 }).map((_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 30 - i * 4.4]}>
          <planeGeometry args={[0.15, 2.2]} />
          <meshStandardMaterial color="#efe9da" roughness={0.6} />
        </mesh>
      ))}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-4.2 + i * 1.2, 0.012, -10]}>
          <planeGeometry args={[0.6, 3]} />
          <meshStandardMaterial color="#f2eee4" roughness={0.6} />
        </mesh>
      ))}
      {STREET_BLOCKS.map((b, i) => (
        <Building key={i} {...b} />
      ))}
      {/* far end: a hazy skyline */}
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh key={i} position={[-40 + i * 10, 20 + (i % 3) * 8, -230]}>
          <boxGeometry args={[9, 40 + (i % 3) * 16, 8]} />
          <meshStandardMaterial color="#a8b4c4" roughness={0.9} />
        </mesh>
      ))}
      {trees.map((p, i) => (
        <group key={i}>
          <Tree position={p} s={0.9 + (i % 3) * 0.12} color="#5f9a3e" />
          <mesh position={[p[0], 0.3, p[2]]}>
            <boxGeometry args={[1.4, 0.45, 1.4]} />
            <meshStandardMaterial color="#9c9488" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {[18, -2, -22, -62, -82].map((z) => [-1, 1].map((sd) => <Lamp key={`${z}${sd}`} position={[sd * 5.5, 0.14, z + (sd > 0 ? 9 : 0)]} side={sd} />))}
    </>
  );
};
const Lamp: React.FC<{ position: V3; side: number }> = ({ position, side }) => (
  <group position={position}>
    <mesh position={[0, 3, 0]} castShadow>
      <cylinderGeometry args={[0.07, 0.09, 6, 10]} />
      <meshStandardMaterial color="#2a2f36" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[-side * 0.6, 6, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.05, 0.05, 1.2, 8]} />
      <meshStandardMaterial color="#2a2f36" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[-side * 1.15, 5.9, 0]}>
      <boxGeometry args={[0.5, 0.18, 0.3]} />
      <meshStandardMaterial color="#d8d2c2" emissive="#ffe0a8" emissiveIntensity={0.3} />
    </mesh>
  </group>
);

/* ---------- vehicles ---------- */
const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.25, 20);
wheelGeo.rotateX(Math.PI / 2);
export const Car: React.FC<{ position: V3; heading?: number; color: string; alarm?: number; t?: number; squash?: number }> = ({ position, heading = 0, color, alarm = 0, t = 0, squash = 0 }) => {
  const on = alarm > 0 && Math.floor(t * 4) % 2 === 0;
  return (
    <group position={position} rotation={[0, heading, 0]} scale={[1, 1 - squash, 1]}>
      <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.2, 0.7, 1.8]} />
        <meshPhysicalMaterial color={color} roughness={0.25} clearcoat={1} metalness={0.3} />
      </mesh>
      <mesh position={[-0.2, 1.25, 0]} castShadow>
        <boxGeometry args={[2.3, 0.6, 1.6]} />
        <meshPhysicalMaterial color={color} roughness={0.25} clearcoat={1} metalness={0.3} />
      </mesh>
      <mesh position={[-0.2, 1.25, 0]}>
        <boxGeometry args={[2.1, 0.5, 1.64]} />
        <meshPhysicalMaterial color="#1b2633" roughness={0.05} metalness={0.4} clearcoat={1} />
      </mesh>
      {[1.35, -1.35].map((x) => [0.82, -0.82].map((z) => <mesh key={`${x}${z}`} geometry={wheelGeo} position={[x, 0.34, z]}><meshStandardMaterial color="#171717" roughness={0.8} /></mesh>))}
      {[0.6, -0.6].map((z) => (
        <group key={z}>
          <mesh position={[2.11, 0.75, z]}>
            <boxGeometry args={[0.03, 0.16, 0.36]} />
            <meshStandardMaterial color="#fff6d8" emissive="#fff0c0" emissiveIntensity={on ? 3 : 0.1} />
          </mesh>
          <mesh position={[-2.11, 0.75, z]}>
            <boxGeometry args={[0.03, 0.16, 0.36]} />
            <meshStandardMaterial color="#ff8a1a" emissive="#ff8a1a" emissiveIntensity={on ? 4 : 0.15} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
export const Bus: React.FC<{ position: V3; heading?: number }> = ({ position, heading = 0 }) => (
  <group position={position} rotation={[0, heading, 0]}>
    <mesh position={[0, 1.75, 0]} castShadow receiveShadow>
      <boxGeometry args={[11, 2.9, 2.5]} />
      <meshPhysicalMaterial color="#d6332c" roughness={0.35} clearcoat={0.8} />
    </mesh>
    {[1, -1].map((sd) => (
      <mesh key={sd} position={[0, 2.25, sd * 1.26]}>
        <boxGeometry args={[10.4, 1.1, 0.02]} />
        <meshPhysicalMaterial color="#1c2631" roughness={0.05} metalness={0.3} clearcoat={1} />
      </mesh>
    ))}
    <mesh position={[5.51, 2.1, 0]}>
      <boxGeometry args={[0.02, 1.6, 2.2]} />
      <meshPhysicalMaterial color="#1c2631" roughness={0.05} metalness={0.3} clearcoat={1} />
    </mesh>
    {[3.6, -3.6].map((x) => [1.15, -1.15].map((z) => <mesh key={`${x}${z}`} geometry={wheelGeo} position={[x, 0.4, z]} scale={1.2}><meshStandardMaterial color="#171717" roughness={0.8} /></mesh>))}
  </group>
);
/** Bus shelter; `smash` 0..1 sends the glass panels flying (pushed toward +dir). */
export const BusShelter: React.FC<{ position: V3; heading?: number; smash?: number }> = ({ position, heading = 0, smash = 0 }) => {
  const panels = useMemo(() => {
    const r = rng(4);
    return [
      { p: [0, 1.25, -0.7] as V3, s: [3.2, 2.1, 0.03] as V3 },
      { p: [-1.6, 1.25, 0] as V3, s: [0.03, 2.1, 1.4] as V3 },
      { p: [1.6, 1.25, 0] as V3, s: [0.03, 2.1, 1.4] as V3 },
    ].flatMap((pn) =>
      Array.from({ length: 6 }).map((_, k) => {
        const fx = (k % 3) / 3 - 0.33;
        const fy = Math.floor(k / 3) / 2 - 0.25;
        const off: V3 = [pn.s[0] > 0.1 ? fx * pn.s[0] : 0, fy * pn.s[1], pn.s[2] > 0.1 ? fx * pn.s[2] : 0];
        return {
          p: [pn.p[0] + off[0], pn.p[1] + off[1], pn.p[2] + off[2]] as V3,
          s: [Math.max(0.03, pn.s[0] / 3), pn.s[1] / 2, Math.max(0.03, pn.s[2] / 3)] as V3,
          vel: [(r() - 0.5) * 6, 3 + r() * 4, -2 - r() * 5] as V3,
          spin: [(r() - 0.5) * 12, (r() - 0.5) * 12, (r() - 0.5) * 12] as V3,
        };
      }),
    );
  }, []);
  const k = smash;
  const tt = k * 1.2;
  return (
    <group position={position} rotation={[0, heading, 0]}>
      {[-1.6, 1.6].map((x) => [-0.7, 0.7].map((z) => (
        <mesh key={`${x}${z}`} position={[x, 1.3, z]} castShadow>
          <boxGeometry args={[0.08, 2.6, 0.08]} />
          <meshStandardMaterial color="#3a4048" metalness={0.6} roughness={0.4} />
        </mesh>
      )))}
      <mesh position={[0, 2.65, 0]} rotation={[0, 0, k > 0 ? Math.min(0.5, k * 2) : 0]} castShadow>
        <boxGeometry args={[3.5, 0.12, 1.7]} />
        <meshStandardMaterial color="#3a4048" metalness={0.5} roughness={0.4} />
      </mesh>
      {panels.map((pn, i) => {
        const p: V3 = k > 0 ? [pn.p[0] + pn.vel[0] * tt, Math.max(0.05, pn.p[1] + pn.vel[1] * tt - 4.9 * tt * tt), pn.p[2] + pn.vel[2] * tt] : pn.p;
        return (
          <mesh key={i} position={p} rotation={k > 0 ? [pn.spin[0] * tt, pn.spin[1] * tt, pn.spin[2] * tt] : [0, 0, 0]}>
            <boxGeometry args={pn.s} />
            <meshPhysicalMaterial color="#cfe6f0" transparent opacity={0.35} roughness={0.05} metalness={0.1} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.55, -0.45]}>
        <boxGeometry args={[2.6, 0.08, 0.4]} />
        <meshStandardMaterial color="#8a6a4a" roughness={0.8} />
      </mesh>
    </group>
  );
};
export const Bench: React.FC<{ position: V3; heading?: number }> = ({ position, heading = 0 }) => (
  <group position={position} rotation={[0, heading, 0]}>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0, 0.5, -0.15 + i * 0.15]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.05, 0.12]} />
        <meshStandardMaterial color="#9a6a42" roughness={0.8} />
      </mesh>
    ))}
    {[0, 1].map((i) => (
      <mesh key={i} position={[0, 0.75 + i * 0.16, -0.27]} rotation={[0.2, 0, 0]} castShadow>
        <boxGeometry args={[1.9, 0.11, 0.04]} />
        <meshStandardMaterial color="#9a6a42" roughness={0.8} />
      </mesh>
    ))}
    {[-0.8, 0.8].map((x) => (
      <mesh key={x} position={[x, 0.42, -0.05]} castShadow>
        <boxGeometry args={[0.07, 0.84, 0.55]} />
        <meshStandardMaterial color="#2a2f36" metalness={0.6} roughness={0.4} />
      </mesh>
    ))}
  </group>
);
const lockTex = () =>
  canvasTex("rplock", 512, 256, (g) => {
    g.fillStyle = "#ffd23f";
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#111";
    for (let i = -4; i < 12; i++) {
      g.beginPath();
      g.moveTo(i * 48, 0);
      g.lineTo(i * 48 + 24, 0);
      g.lineTo(i * 48 - 40, 256);
      g.lineTo(i * 48 - 64, 256);
      g.fill();
    }
    g.fillStyle = "#ffd23f";
    g.fillRect(24, 56, 464, 144);
    g.fillStyle = "#111";
    g.textAlign = "center";
    g.font = `900 70px ${SANS}`;
    g.fillText("RAPTOR-PROOF", 256, 150);
    g.font = `700 30px ${SANS}`;
    g.fillText("(mostly)", 256, 188);
  });
export const Bin: React.FC<{ position: V3; heading?: number; rattle?: number }> = ({ position, heading = 0, rattle = 0 }) => (
  <group position={position} rotation={[0, heading, rattle]}>
    <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.38, 0.33, 1.1, 24]} />
      <meshStandardMaterial color="#2f6d46" roughness={0.6} metalness={0.2} />
    </mesh>
    <mesh position={[0, 1.15, 0]} rotation={[0, 0, rattle * 2]} castShadow>
      <cylinderGeometry args={[0.41, 0.41, 0.1, 24]} />
      <meshStandardMaterial color="#255a39" roughness={0.6} metalness={0.2} />
    </mesh>
    {/* chain + padlock */}
    <mesh position={[0.4, 1.0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <torusGeometry args={[0.1, 0.02, 8, 16]} />
      <meshStandardMaterial color="#c9c9c9" metalness={1} roughness={0.3} />
    </mesh>
    <mesh position={[0.43, 0.85, 0]}>
      <boxGeometry args={[0.06, 0.16, 0.14]} />
      <meshStandardMaterial color="#d6b04a" metalness={1} roughness={0.3} />
    </mesh>
    <mesh position={[0.395, 0.55, 0]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[0.56, 0.28]} />
      <meshStandardMaterial map={lockTex()} roughness={0.6} />
    </mesh>
  </group>
);
const signTex = (kind: "pip" | "rex") =>
  canvasTex(`sign-${kind}`, 512, 512, (g) => {
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.moveTo(256, 18);
    g.lineTo(494, 452);
    g.lineTo(18, 452);
    g.closePath();
    g.fill();
    g.strokeStyle = "#d02a2a";
    g.lineWidth = 46;
    g.lineJoin = "round";
    g.stroke();
    g.fillStyle = "#111";
    if (kind === "pip") {
      g.beginPath();
      g.arc(256, 270, 62, 0, Math.PI * 2);
      g.fill();
      g.fillRect(226, 320, 12, 70);
      g.fillRect(274, 320, 12, 70);
      g.fillRect(186, 262, 140, 10);
      g.beginPath();
      g.ellipse(268, 198, 24, 9, -0.5, 0, Math.PI * 2);
      g.fill();
    } else {
      g.save();
      g.translate(120, 210);
      g.scale(2.7, 2.7);
      g.fill(new Path2D(REX_PATH));
      g.restore();
    }
  });
/** Warning sign that flips round (k 0 -> 1) from "Pip crossing" to "T. rex crossing". */
export const CrossingSign: React.FC<{ position: V3; heading?: number; k: number }> = ({ position, heading = 0, k }) => (
  <group position={position} rotation={[0, heading, 0]}>
    <mesh position={[0, 1.4, -0.03]} castShadow>
      <cylinderGeometry args={[0.04, 0.04, 2.8, 10]} />
      <meshStandardMaterial color="#9aa0a6" metalness={0.7} roughness={0.35} />
    </mesh>
    <group position={[0, 2.75, 0]} rotation={[0, Math.PI * k, 0]}>
      <mesh>
        <planeGeometry args={[0.9, 0.9]} />
        <meshStandardMaterial map={signTex("pip")} transparent alphaTest={0.5} roughness={0.5} />
      </mesh>
      <mesh rotation={[0, Math.PI, 0]} position={[0, 0, -0.005]}>
        <planeGeometry args={[0.9, 0.9]} />
        <meshStandardMaterial map={signTex("rex")} transparent alphaTest={0.5} roughness={0.5} />
      </mesh>
    </group>
  </group>
);
const openTex = (closed: boolean) =>
  canvasTex(`open${closed}`, 256, 128, (g) => {
    g.fillStyle = closed ? "#c0282a" : "#2c8a46";
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.font = `900 60px ${SANS}`;
    g.fillText(closed ? "CLOSED" : "OPEN", 128, 86);
  });
export const OpenSign: React.FC<{ position: V3; heading: number; k: number }> = ({ position, heading, k }) => (
  <group position={position} rotation={[0, heading, 0]}>
    <group rotation={[0, Math.PI * k, 0]}>
      <mesh>
        <planeGeometry args={[0.7, 0.35]} />
        <meshStandardMaterial map={openTex(false)} emissive="#ffffff" emissiveMap={openTex(false)} emissiveIntensity={0.3} />
      </mesh>
      <mesh rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.7, 0.35]} />
        <meshStandardMaterial map={openTex(true)} emissive="#ffffff" emissiveMap={openTex(true)} emissiveIntensity={0.3} />
      </mesh>
    </group>
  </group>
);
/** Puddle that jumps when a footstep lands (`hit` = seconds since the last step, or large). */
export const Puddle: React.FC<{ position: V3; r: number; hit: number }> = ({ position, r, hit }) => (
  <group position={position}>
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[r, 32]} />
      <meshPhysicalMaterial color="#2a3440" roughness={0.04} metalness={0.6} clearcoat={1} />
    </mesh>
    {hit < 1 &&
      [0, 0.15].map((d) => {
        const k = Math.max(0, hit - d);
        return (
          <mesh key={d} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} scale={0.2 + k * r * 1.2}>
            <ringGeometry args={[0.85, 1, 40]} />
            <meshBasicMaterial color="#e8f2ff" transparent opacity={Math.max(0, 0.7 - k * 0.8)} />
          </mesh>
        );
      })}
    {hit < 0.4 &&
      Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const k = hit / 0.4;
        return (
          <mesh key={i} position={[Math.cos(a) * r * 0.5 * (1 + k), Math.sin(Math.PI * k) * 0.35, Math.sin(a) * r * 0.5 * (1 + k)]}>
            <sphereGeometry args={[0.04, 8, 6]} />
            <meshPhysicalMaterial color="#dfefff" roughness={0.05} transmission={0.5} />
          </mesh>
        );
      })}
  </group>
);
const crackTex = () =>
  canvasTex("crack", 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(25,22,20,0.9)";
    g.lineCap = "round";
    const r = rng(17);
    const branch = (x: number, y: number, a: number, len: number, w: number, depth: number) => {
      if (depth > 4 || len < 10) return;
      let cx = x;
      let cy = y;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(cx, cy);
      for (let i = 0; i < 6; i++) {
        a += (r() - 0.5) * 0.6;
        cx += Math.cos(a) * len / 6;
        cy += Math.sin(a) * len / 6;
        g.lineTo(cx, cy);
      }
      g.stroke();
      branch(cx, cy, a + 0.5, len * 0.6, w * 0.6, depth + 1);
      branch(cx, cy, a - 0.6, len * 0.55, w * 0.6, depth + 1);
    };
    for (let k = 0; k < 7; k++) branch(256, 256, (k / 7) * Math.PI * 2, 150, 7, 0);
  });
export const Cracks: React.FC<{ position: V3; s: number; opacity: number }> = ({ position, s, opacity }) =>
  opacity > 0.01 ? (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} scale={s}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={crackTex()} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  ) : null;

/* ---------- the Cretaceous ---------- */
const frondTex = () =>
  canvasTex("frond", 256, 512, (g) => {
    g.clearRect(0, 0, 256, 512);
    g.strokeStyle = "#3e6a24";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(128, 512);
    g.lineTo(128, 10);
    g.stroke();
    for (let i = 0; i < 26; i++) {
      const y = 490 - i * 18;
      const len = 110 * Math.sin(Math.PI * (0.08 + (i / 26) * 0.9));
      for (const sd of [1, -1]) {
        g.fillStyle = i % 2 ? "#5d9a34" : "#4f8a2c";
        g.beginPath();
        g.ellipse(128 + sd * len * 0.5, y - 6, len * 0.5, 7, sd * -0.35, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
const Fern: React.FC<{ position: V3; s: number; seed: number; sway: number }> = ({ position, s, seed, sway }) => {
  const fronds = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 9 }).map((_, i) => ({ a: (i / 9) * Math.PI * 2 + r() * 0.4, tilt: 0.6 + r() * 0.5, l: 0.8 + r() * 0.4 }));
  }, [seed]);
  return (
    <group position={position} scale={s}>
      {fronds.map((f, i) => (
        <group key={i} rotation={[0, f.a, 0]}>
          <group rotation={[f.tilt + Math.sin(sway + i) * 0.04, 0, 0]}>
            <mesh position={[0, f.l * 0.5, 0]} scale={[0.45 * f.l, f.l, 1]}>
              <planeGeometry args={[1, 1]} />
              <meshStandardMaterial map={frondTex()} alphaTest={0.4} side={THREE.DoubleSide} roughness={0.8} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
};
export const Jungle: React.FC<{ t: number }> = ({ t }) => {
  const ground = useMemo(() => {
    const g = new THREE.PlaneGeometry(120, 120, 120, 120);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, fbm3(pos.getX(i) * 0.08, 1, pos.getZ(i) * 0.08, 3) * 0.6);
    g.computeVertexNormals();
    return g;
  }, []);
  const ferns = useMemo(() => {
    const r = rng(23);
    const out: { p: V3; s: number; seed: number }[] = [];
    for (let i = 0; i < 70; i++) {
      const x = (r() - 0.5) * 40;
      const z = -r() * 40 + 3;
      if (Math.abs(x) < 0.7 && z > -2) continue;
      out.push({ p: [x, fbm3(x * 0.08, 1, z * 0.08, 3) * 0.6, z], s: 0.5 + r() * 1.3, seed: i });
    }
    return out;
  }, []);
  const trunks = useMemo(() => {
    const r = rng(29);
    return Array.from({ length: 16 }).map(() => ({ p: [(r() - 0.5) * 60, 0, -12 - r() * 40] as V3, h: 10 + r() * 10, r: 0.3 + r() * 0.4 }));
  }, []);
  return (
    <>
      <mesh geometry={ground} receiveShadow>
        <meshStandardMaterial map={rep(grassTex(), 30, 30)} color="#a59a70" roughness={0.95} />
      </mesh>
      {ferns.map((f, i) => (
        <Fern key={i} position={f.p} s={f.s} seed={f.seed} sway={t * 1.3} />
      ))}
      {trunks.map((tr, i) => (
        <group key={i} position={tr.p}>
          <mesh position={[0, tr.h / 2, 0]} castShadow>
            <cylinderGeometry args={[tr.r * 0.7, tr.r, tr.h, 10]} />
            <meshStandardMaterial color="#5a4632" roughness={0.95} />
          </mesh>
          <Fern position={[0, tr.h, 0]} s={3} seed={100 + i} sway={t} />
        </group>
      ))}
    </>
  );
};

/* ---------- space ---------- */
const rockGeo = (() => {
  const g = new THREE.IcosahedronGeometry(1, 4);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const p = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i));
    const d = 1 + noise3(p.x * 1.8, p.y * 1.8, p.z * 1.8) * 0.25 + noise3(p.x * 5, p.y * 5, p.z * 5) * 0.06;
    p.multiplyScalar(d);
    pos.setXYZ(i, p.x * 1.2, p.y, p.z * 0.9);
  }
  g.computeVertexNormals();
  return g;
})();
const trailTex = () =>
  canvasTex("trail", 64, 512, (g) => {
    const grd = g.createLinearGradient(0, 0, 0, 512);
    grd.addColorStop(0, "rgba(255,240,200,1)");
    grd.addColorStop(0.15, "rgba(255,170,60,0.85)");
    grd.addColorStop(0.6, "rgba(220,70,20,0.35)");
    grd.addColorStop(1, "rgba(120,30,10,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 512);
    const side = g.createLinearGradient(0, 0, 64, 0);
    side.addColorStop(0, "rgba(0,0,0,1)");
    side.addColorStop(0.5, "rgba(0,0,0,0)");
    side.addColorStop(1, "rgba(0,0,0,1)");
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = side;
    g.fillRect(0, 0, 64, 512);
  });
/** Asteroid flying along `dir`, with a glowing trail behind it. */
export const Asteroid: React.FC<{ position: V3; dir: V3; t: number; size: number }> = ({ position, dir, t, size }) => {
  const d = new THREE.Vector3(...dir).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.clone().negate());
  return (
    <group position={position}>
      <mesh geometry={rockGeo} scale={size} rotation={[t * 0.6, t * 0.9, 0]} castShadow>
        <meshStandardMaterial color="#6e6258" roughness={0.95} />
      </mesh>
      <group quaternion={q}>
        <mesh position={[0, -size * 5, 0]} scale={[size * 2.2, size * 10, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={trailTex()} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -size * 5, 0]} rotation={[0, Math.PI / 2, 0]} scale={[size * 2.2, size * 10, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={trailTex()} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <mesh scale={size * 1.6}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshBasicMaterial color="#ffb060" transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
};
