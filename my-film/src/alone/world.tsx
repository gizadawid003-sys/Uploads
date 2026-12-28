import { useMemo } from "react";
import * as THREE from "three";
import { Flat, rng } from "../hop/materials";
import { Cloud, PhysicalSky, Tree, foliageGeo, rep } from "../hop/props";
import { asphaltTex, grassTex, pavingTex } from "../hop/textures";

export type V3 = [number, number, number];

/* ---------- canvas texture helper ---------- */
const cache = new Map<string, THREE.Texture>();
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  if (!cache.has(key)) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    cache.set(key, t);
  }
  return cache.get(key)!;
};
const SANS = "Inter, Arial, sans-serif";

export type SkyMode = "day" | "dusk" | "night";
/** How lit each light is (0..1) as a function of its x along the street. */
export type LightFn = (x: number) => number;

/* =================================================================== */
/*                          THE EMPTY STREET                           */
/* =================================================================== */
const SHOPS: { name: string; sub: string; c: string; sign: string }[] = [
  { name: "PIZZA", sub: "open late", c: "#ff9a8a", sign: "#5a1414" },
  { name: "GYM", sub: "open 24/7", c: "#8fe3cf", sign: "#174d3f" },
  { name: "CAFÉ", sub: "come on in", c: "#ffd166", sign: "#3b2a07" },
  { name: "PHONES", sub: "always connected", c: "#7cc6ff", sign: "#0d2a4a" },
  { name: "SALON", sub: "walk-ins welcome", c: "#ffb8d9", sign: "#5a1440" },
  { name: "BAKERY", sub: "fresh every morning", c: "#ffffff", sign: "#5a2a0a" },
];
const shopSign = (i: number) =>
  canvasTex(`ashop${i % SHOPS.length}`, 1024, 256, (g) => {
    const s = SHOPS[i % SHOPS.length];
    g.fillStyle = s.sign;
    g.fillRect(0, 0, 1024, 256);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.font = `800 124px ${SANS}`;
    g.fillText(s.name, 512, 140);
    g.font = `italic 600 52px Georgia, serif`;
    g.fillStyle = "#ffd23f";
    g.fillText(s.sub, 512, 215);
  });
const Shop: React.FC<{ x: number; i: number; h: number; lit: number; glow: boolean; phones: number }> = ({ x, i, h, lit, glow, phones }) => {
  const s = SHOPS[i % SHOPS.length];
  return (
    <group position={[x, 0, -15]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[7, h, 5]} />
        <Flat color={s.c} roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.4, 2.52]}>
        <boxGeometry args={[5.4, 2.4, 0.05]} />
        <meshPhysicalMaterial color="#26394f" roughness={0.06} metalness={0.3} clearcoat={1} emissive={phones > 0 ? "#6f9cff" : "#ffc27a"} emissiveIntensity={phones > 0 ? 0.45 * phones : glow ? 0.9 * lit : 0} />
      </mesh>
      <mesh position={[0, 3.1, 2.56]}>
        <planeGeometry args={[5.8, 1.45]} />
        <meshStandardMaterial map={shopSign(i)} roughness={0.5} emissiveMap={shopSign(i)} emissive="#ffffff" emissiveIntensity={glow ? 1.3 * lit : 0.2 * lit} />
      </mesh>
      {[-2, 0, 2].map((wx, k) =>
        h > 6 ? (
          <mesh key={wx} position={[wx, 5.0, 2.52]}>
            <boxGeometry args={[1.2, 1.4, 0.05]} />
            <meshPhysicalMaterial color="#26394f" roughness={0.06} metalness={0.3} clearcoat={1} emissive={phones > 0 ? "#7fa8ff" : "#ffd59a"} emissiveIntensity={phones > 0 ? ((i * 3 + k) % 4 !== 1 ? 0.9 * phones : 0) : glow && (i + k) % 2 === 0 ? 0.8 * lit : 0} />
          </mesh>
        ) : null,
      )}
      <mesh position={[0, h + 0.15, 0]}>
        <boxGeometry args={[7.1, 0.3, 5.1]} />
        <meshStandardMaterial color="#e9e4d8" roughness={0.8} />
      </mesh>
    </group>
  );
};

/* soft round glow, drawn additively */
const glowTex = () =>
  canvasTex("glow", 256, 256, (g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.25, "rgba(255,255,255,0.45)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
  });
export const Glow: React.FC<{ position: V3; size: number; color: string; opacity: number }> = ({ position, size, color, opacity }) =>
  opacity > 0.005 ? (
    <sprite position={position} scale={[size, size, 1]}>
      <spriteMaterial map={glowTex()} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
    </sprite>
  ) : null;

const LAMP_XS = [-4, 4, 20, 28, 36, 44, 52, 60, 76];
const StreetLamp: React.FC<{ x: number; lit: number; glow: boolean }> = ({ x, lit, glow }) => (
  <group position={[x, 0, -1.95]}>
    <mesh position={[0, 2.1, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.07, 4.2, 10]} />
      <meshStandardMaterial color="#3a3f47" roughness={0.5} metalness={0.4} />
    </mesh>
    <mesh position={[0, 4.15, 0.35]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.035, 0.035, 0.7, 8]} />
      <meshStandardMaterial color="#3a3f47" roughness={0.5} metalness={0.4} />
    </mesh>
    <mesh position={[0, 4.08, 0.68]}>
      <boxGeometry args={[0.36, 0.1, 0.22]} />
      <meshStandardMaterial color="#2b2f35" roughness={0.5} emissive="#ffd9a0" emissiveIntensity={glow ? 3 * lit : 0} />
    </mesh>
    {glow && <Glow position={[0, 4.0, 0.68]} size={2.6} color="#ffcf8a" opacity={0.75 * lit} />}
  </group>
);

export const CURB_Z = -2.2;
export const ROAD_Z = -5.7;
export const Street: React.FC<{ sky: SkyMode; lights: LightFn; glow: boolean; skyOpacity?: number; phones?: number; cars?: boolean }> = ({ sky, lights, glow, skyOpacity = 1, phones = 0, cars = true }) => {
  const trees = useMemo(() => {
    const r = rng(12);
    return Array.from({ length: 16 }).map((_, i) => ({ p: [-20 + i * 9 + r() * 2, 0, -24 - r() * 10] as V3, s: 1.1 + r() * 0.8 }));
  }, []);
  return (
    <>
      {sky === "day" && <PhysicalSky sun={[10, 12, 9]} turbidity={2} rayleigh={2.4} />}
      {sky === "dusk" && <PhysicalSky sun={[-10, 0.6, -14]} turbidity={8} rayleigh={3.5} />}
      {sky === "night" && <NightSky o={skyOpacity} />}
      <fogExp2 attach="fog" args={[sky === "day" ? "#d6e6f2" : sky === "dusk" ? "#5a4a62" : "#05070f", sky === "night" ? 0.018 : 0.012]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[30, -0.01, -30]} receiveShadow>
        <planeGeometry args={[400, 200]} />
        <meshStandardMaterial map={rep(grassTex(), 80, 40)} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[30, 0.0, 6]} receiveShadow>
        <planeGeometry args={[200, 16.4]} />
        <meshStandardMaterial map={rep(pavingTex(), 100, 8)} roughness={0.85} />
      </mesh>
      <mesh position={[30, -0.06, CURB_Z]} receiveShadow castShadow>
        <boxGeometry args={[200, 0.12, 0.25]} />
        <meshStandardMaterial color="#b9b6ae" roughness={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[30, -0.12, ROAD_Z]} receiveShadow>
        <planeGeometry args={[200, 7]} />
        <meshStandardMaterial map={rep(asphaltTex(), 50, 2)} roughness={0.9} />
      </mesh>
      {Array.from({ length: 40 }).map((_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-60 + i * 5, -0.115, ROAD_Z]}>
          <planeGeometry args={[2.2, 0.14]} />
          <meshStandardMaterial color="#f2f2ee" roughness={0.6} />
        </mesh>
      ))}
      {/* zebra crossing at the traffic light */}
      {Array.from({ length: 7 }).map((_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[14, -0.113, -2.7 - i * 0.95]}>
          <planeGeometry args={[2.4, 0.5]} />
          <meshStandardMaterial color="#f2f2ee" roughness={0.6} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[30, 0.0, -11]} receiveShadow>
        <planeGeometry args={[200, 4.6]} />
        <meshStandardMaterial map={rep(pavingTex(), 100, 2)} roughness={0.85} />
      </mesh>
      {Array.from({ length: 16 }).map((_, i) => {
        const x = -28.6 + i * 7.2;
        return <Shop key={i} x={x} i={i} h={i % 3 === 1 ? 6 : 7.5} lit={lights(x)} glow={glow} phones={phones} />;
      })}
      {LAMP_XS.map((x) => (
        <StreetLamp key={x} x={x} lit={lights(x)} glow={glow} />
      ))}
      {trees.map((t, i) => (
        <Tree key={i} position={t.p} s={t.s} />
      ))}
      {[-7, 37, 53, 69].map((x) => (
        <group key={x} position={[x, 0, -1.4]}>
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.2, 0.6, 0.7]} />
            <meshStandardMaterial color="#8a8f98" roughness={0.8} />
          </mesh>
          <mesh geometry={foliageGeo} position={[0, 0.8, 0]} scale={[0.6, 0.4, 0.35]} castShadow>
            <Flat color="#3f9a3a" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {sky === "day" && (
        <>
          <Cloud position={[-80, 70, -260]} s={16} seed={1} />
          <Cloud position={[60, 90, -300]} s={18} seed={2} />
          <Cloud position={[150, 60, -280]} s={14} seed={3} />
        </>
      )}
      {cars && <Cars />}
    </>
  );
};

/* ---------- the night sky: stars + Milky Way on a dome ---------- */
const nightTex = () =>
  canvasTex("nightsky", 4096, 2048, (g) => {
    const W = 4096;
    const H = 2048;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#01020a");
    bg.addColorStop(0.42, "#030716");
    bg.addColorStop(0.5, "#0b1430");
    bg.addColorStop(1, "#02040a");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const r = rng(77);
    // phase chosen so the band crosses the sky diagonally ~35° up when looking down -z (u = 0.75)
    const band = (x: number) => H * 0.5 - 760 * Math.sin((x / W) * Math.PI * 2 + 2.15);
    // milky way glow
    for (let i = 0; i < 2600; i++) {
      const x = r() * W;
      const y = band(x) + (r() + r() + r() - 1.5) * 150;
      const rad = 20 + r() * 70;
      const hue = r();
      const col = hue < 0.5 ? "190,200,255" : hue < 0.8 ? "220,190,255" : "255,225,190";
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(${col},${0.05 + r() * 0.05})`);
      gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // dust lanes
    for (let i = 0; i < 700; i++) {
      const x = r() * W;
      const y = band(x) + (r() - 0.5) * 70 + 18 * Math.sin(x * 0.01);
      const rad = 14 + r() * 36;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, "rgba(2,3,10,0.28)");
      gr.addColorStop(1, "rgba(2,3,10,0)");
      g.fillStyle = gr;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // stars: dense along the band, sparse elsewhere
    for (let i = 0; i < 22000; i++) {
      const x = r() * W;
      const onBand = r() < 0.55;
      const y = onBand ? band(x) + (r() + r() - 1) * 200 : r() * H * 0.56;
      const b = Math.pow(r(), 3);
      const s = 0.6 + b * 2.2;
      g.fillStyle = `rgba(${230 + r() * 25},${230 + r() * 25},255,${0.35 + b * 0.65})`;
      g.beginPath();
      g.arc(x, y, s, 0, Math.PI * 2);
      g.fill();
    }
  });
const NightSky: React.FC<{ o: number }> = ({ o }) => (
  <>
    <color attach="background" args={["#02040a"]} />
    <mesh scale={1500}>
      <sphereGeometry args={[1, 64, 32]} />
      <meshBasicMaterial map={nightTex()} side={THREE.BackSide} toneMapped={false} fog={false} depthWrite={false} transparent opacity={o} />
    </mesh>
  </>
);

/* ---------- abandoned cars, stopped where their drivers vanished ---------- */
const CARS: { p: V3; rot: number; c: string }[] = [
  { p: [6.5, -0.12, -4.4], rot: 0.08, c: "#d94141" },
  { p: [10.9, -0.12, -7.3], rot: 0, c: "#3f7fd9" }, // waiting at the red light forever
  { p: [24, -0.12, -7.1], rot: Math.PI - 0.25, c: "#f0f0ea" },
  { p: [47, -0.12, -4.5], rot: 0.35, c: "#2f9a6a" },
  { p: [63, -0.12, -7.0], rot: Math.PI + 0.1, c: "#e8a93a" },
];
const tyre = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 18);
const Car: React.FC<{ p: V3; rot: number; c: string }> = ({ p, rot, c }) => (
  <group position={p} rotation={[0, rot, 0]}>
    <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
      <boxGeometry args={[4.0, 0.62, 1.75]} />
      <meshPhysicalMaterial color={c} roughness={0.35} clearcoat={1} />
    </mesh>
    <mesh position={[-0.2, 1.18, 0]} castShadow>
      <boxGeometry args={[2.1, 0.55, 1.6]} />
      <meshPhysicalMaterial color="#1c2733" roughness={0.08} metalness={0.4} clearcoat={1} />
    </mesh>
    {[-1.3, 1.3].map((x) =>
      [-0.85, 0.85].map((z) => (
        <mesh key={`${x}${z}`} geometry={tyre} position={[x, 0.33, z]} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial color="#1a1a1c" roughness={0.9} />
        </mesh>
      )),
    )}
    <mesh position={[2.0, 0.66, 0.55]}>
      <boxGeometry args={[0.04, 0.14, 0.32]} />
      <meshStandardMaterial color="#fff6d8" emissive="#fff6d8" emissiveIntensity={0.3} />
    </mesh>
    <mesh position={[2.0, 0.66, -0.55]}>
      <boxGeometry args={[0.04, 0.14, 0.32]} />
      <meshStandardMaterial color="#fff6d8" emissive="#fff6d8" emissiveIntensity={0.3} />
    </mesh>
  </group>
);
const Cars: React.FC = () => (
  <>
    {CARS.map((c, i) => (
      <Car key={i} {...c} />
    ))}
  </>
);

/* ---------- traffic light ---------- */
const walkTex = (green: boolean) =>
  canvasTex(`walk${green}`, 128, 128, (g) => {
    g.fillStyle = "#0c0c0e";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = green ? "#3dff7a" : "#ff3a2a";
    g.strokeStyle = g.fillStyle;
    g.lineWidth = 12;
    g.lineCap = "round";
    g.beginPath();
    g.arc(64, 26, 12, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    if (green) {
      g.moveTo(64, 44); g.lineTo(60, 80); g.lineTo(42, 112); g.moveTo(60, 80); g.lineTo(82, 110); g.moveTo(62, 54); g.lineTo(40, 70); g.moveTo(62, 54); g.lineTo(86, 66);
    } else {
      g.moveTo(64, 44); g.lineTo(64, 84); g.lineTo(54, 114); g.moveTo(64, 84); g.lineTo(74, 114); g.moveTo(64, 52); g.lineTo(46, 80); g.moveTo(64, 52); g.lineTo(82, 80);
    }
    g.stroke();
  });
export const TrafficLight: React.FC<{ position: V3; green: boolean; on: number }> = ({ position, green, on }) => {
  const lamp = (y: number, col: string, lit: boolean) => (
    <mesh position={[0, y, 0.13]}>
      <sphereGeometry args={[0.095, 20, 14]} />
      <meshStandardMaterial color={lit ? col : "#222"} emissive={col} emissiveIntensity={lit ? 4 * on : 0} toneMapped={!lit} />
    </mesh>
  );
  return (
    <group position={position}>
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.06, 3.2, 10]} />
        <meshStandardMaterial color="#2c3036" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 2.85, 0]} castShadow>
        <boxGeometry args={[0.3, 0.8, 0.22]} />
        <meshStandardMaterial color="#1b1d21" roughness={0.6} />
      </mesh>
      {lamp(3.1, "#ff3a2a", !green)}
      {lamp(2.85, "#ffb020", false)}
      {lamp(2.6, "#3dff7a", green)}
      {/* pedestrian signal */}
      <mesh position={[0, 1.55, 0.1]} castShadow>
        <boxGeometry args={[0.28, 0.32, 0.16]} />
        <meshStandardMaterial color="#1b1d21" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.55, 0.185]}>
        <planeGeometry args={[0.24, 0.24]} />
        <meshStandardMaterial map={walkTex(green)} emissiveMap={walkTex(green)} emissive="#ffffff" emissiveIntensity={1.6 * on} />
      </mesh>
      <Glow position={[0, green ? 2.6 : 3.1, 0.25]} size={0.9} color={green ? "#3dff7a" : "#ff3a2a"} opacity={0.5 * on} />
    </group>
  );
};

/* ---------- bread stall ---------- */
const awningTex = () =>
  canvasTex("awning", 512, 256, (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#ffffff" : "#d93a3a";
      g.fillRect(i * 64, 0, 64, 256);
    }
  });
const stallSign = () =>
  canvasTex("stallsign", 512, 160, (g) => {
    g.fillStyle = "#2b1a0e";
    g.fillRect(0, 0, 512, 160);
    g.fillStyle = "#ffd23f";
    g.textAlign = "center";
    g.font = `800 64px ${SANS}`;
    g.fillText("FRESH BREAD", 256, 78);
    g.fillStyle = "#ffffff";
    g.font = `700 38px ${SANS}`;
    g.fillText("PAY HERE →", 256, 130);
  });
const crust = new THREE.MeshStandardMaterial({ color: "#c98a3e", roughness: 0.75 });
export const Baguette: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <group scale={s}>
    <mesh material={crust} rotation={[0, 0, Math.PI / 2 - 0.5]} scale={[0.05, 0.3, 0.05]} castShadow>
      <sphereGeometry args={[1, 20, 14]} />
    </mesh>
  </group>
);
export const BreadStall: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.8, 0.9, 0.7]} />
      <meshStandardMaterial color="#8a5a33" roughness={0.7} />
    </mesh>
    {[-0.6, -0.2, 0.2, 0.6].map((x, i) => (
      <mesh key={x} material={crust} position={[x, 0.97, 0.05 * (i % 2)]} rotation={[0, 0.3 * (i % 2 ? 1 : -1), Math.PI / 2]} scale={[0.09, 0.22, 0.1]} castShadow>
        <sphereGeometry args={[1, 18, 12]} />
      </mesh>
    ))}
    {[-0.85, 0.85].map((x) => (
      <mesh key={x} position={[x, 1.15, -0.3]}>
        <cylinderGeometry args={[0.03, 0.03, 2.3, 8]} />
        <meshStandardMaterial color="#5a3a22" roughness={0.7} />
      </mesh>
    ))}
    <mesh position={[0, 2.2, 0.05]} rotation={[-0.45, 0, 0]}>
      <planeGeometry args={[2.0, 0.9]} />
      <meshStandardMaterial map={awningTex()} side={THREE.DoubleSide} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.55, 0.36]}>
      <planeGeometry args={[1.2, 0.375]} />
      <meshStandardMaterial map={stallSign()} roughness={0.6} />
    </mesh>
    {/* an empty till */}
    <mesh position={[0.62, 1.0, 0.12]} castShadow>
      <boxGeometry args={[0.32, 0.18, 0.24]} />
      <meshStandardMaterial color="#c9ccd2" metalness={0.6} roughness={0.35} />
    </mesh>
  </group>
);

/* ---------- bench ---------- */
const benchWood = new THREE.MeshStandardMaterial({ color: "#8a5a33", roughness: 0.7 });
const benchIron = new THREE.MeshStandardMaterial({ color: "#26292e", roughness: 0.5, metalness: 0.5 });
export const Bench: React.FC<{ position: V3; rot?: number }> = ({ position, rot = 0 }) => (
  <group position={position} rotation={[0, rot, 0]}>
    {[0, 1, 2].map((i) => (
      <mesh key={i} material={benchWood} position={[0, 0.42, -0.14 + i * 0.14]} castShadow receiveShadow>
        <boxGeometry args={[1.7, 0.04, 0.11]} />
      </mesh>
    ))}
    {[0, 1].map((i) => (
      <mesh key={i} material={benchWood} position={[0, 0.62 + i * 0.16, -0.24]} rotation={[-0.12, 0, 0]} castShadow>
        <boxGeometry args={[1.7, 0.1, 0.035]} />
      </mesh>
    ))}
    {[-0.72, 0.72].map((x) => (
      <group key={x}>
        <mesh material={benchIron} position={[x, 0.21, 0]}>
          <boxGeometry args={[0.05, 0.42, 0.42]} />
        </mesh>
        <mesh material={benchIron} position={[x, 0.62, -0.25]} rotation={[-0.12, 0, 0]}>
          <boxGeometry args={[0.05, 0.45, 0.04]} />
        </mesh>
      </group>
    ))}
  </group>
);

/* =================================================================== */
/*                               PHONES                                */
/* =================================================================== */
export type Screen =
  | { k: "lock"; bars: number; time: string; note?: string }
  | { k: "calling"; bars: number; failed: boolean }
  | { k: "alert" }
  | { k: "chat"; typed: number; sent: boolean; dots: number };

const roundRect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
};
const statusBar = (g: CanvasRenderingContext2D, bars: number, time: string, W: number) => {
  g.fillStyle = "#ffffff";
  g.font = `700 34px ${SANS}`;
  g.textAlign = "left";
  g.fillText(time, 50, 66);
  if (bars === 0) {
    g.textAlign = "right";
    g.font = `700 30px ${SANS}`;
    g.fillText("No Service", W - 120, 64);
  }
  for (let i = 0; i < 4; i++) {
    g.fillStyle = i < bars ? "#ffffff" : "rgba(255,255,255,0.25)";
    g.fillRect(W - 104 + i * 15, 64 - (i + 1) * 8, 10, (i + 1) * 8);
  }
};
const SW = 540;
const SH = 1120;
export const screenTex = (s: Screen) =>
  canvasTex(`scr${JSON.stringify(s)}`, SW, SH, (g) => {
    const bg = g.createLinearGradient(0, 0, SW, SH);
    if (s.k === "alert" || s.k === "lock") {
      bg.addColorStop(0, "#1b2a55");
      bg.addColorStop(1, "#0a0f22");
    } else {
      bg.addColorStop(0, "#101317");
      bg.addColorStop(1, "#06080a");
    }
    g.fillStyle = bg;
    g.fillRect(0, 0, SW, SH);
    g.textAlign = "center";
    if (s.k === "lock") {
      statusBar(g, s.bars, "", SW);
      g.textAlign = "center";
      g.fillStyle = "#ffffff";
      g.font = `800 150px ${SANS}`;
      g.fillText(s.time, SW / 2, 340);
      if (s.note) {
        g.font = `700 40px ${SANS}`;
        g.fillStyle = "rgba(255,255,255,0.75)";
        g.fillText(s.note, SW / 2, 440);
      }
    } else if (s.k === "calling") {
      statusBar(g, s.bars, "21:48", SW);
      g.fillStyle = "#3a4250";
      g.beginPath();
      g.arc(SW / 2, 330, 110, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#ffffff";
      g.font = `800 96px ${SANS}`;
      g.fillText("H", SW / 2, 364);
      g.font = `700 64px ${SANS}`;
      g.fillText("HOME", SW / 2, 540);
      g.font = `600 42px ${SANS}`;
      g.fillStyle = s.failed ? "#ff4d3a" : "rgba(255,255,255,0.7)";
      g.fillText(s.failed ? "Call Failed" : "calling…", SW / 2, 610);
      g.fillStyle = "#ff3b30";
      g.beginPath();
      g.arc(SW / 2, 920, 70, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#ffffff";
      g.lineWidth = 14;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(SW / 2 - 34, 930);
      g.quadraticCurveTo(SW / 2, 900, SW / 2 + 34, 930);
      g.stroke();
    } else if (s.k === "alert") {
      statusBar(g, 4, "", SW);
      g.textAlign = "center";
      g.fillStyle = "#ffffff";
      g.font = `800 150px ${SANS}`;
      g.fillText("3:07", SW / 2, 340);
      roundRect(g, 30, 470, SW - 60, 330, 34);
      g.fillStyle = "rgba(245,247,255,0.94)";
      g.fill();
      g.textAlign = "left";
      g.fillStyle = "#d4281c";
      g.font = `800 30px ${SANS}`;
      g.fillText("⚠  EMERGENCY ALERT", 66, 528);
      g.fillStyle = "#6b7280";
      g.font = `600 28px ${SANS}`;
      g.textAlign = "right";
      g.fillText("now", SW - 66, 528);
      g.textAlign = "left";
      g.fillStyle = "#111318";
      g.font = `800 50px ${SANS}`;
      g.fillText("ARE YOU", 66, 610);
      g.fillText("AWAKE TOO?", 66, 668);
      g.fillStyle = "#6b7280";
      g.font = `600 30px ${SANS}`;
      g.fillText("From: unknown · tap to reply", 66, 760);
    } else {
      statusBar(g, 4, "3:07", SW);
      g.textAlign = "center";
      g.fillStyle = "#ffffff";
      g.font = `700 38px ${SANS}`;
      g.fillText("Unknown", SW / 2, 150);
      g.fillStyle = "rgba(255,255,255,0.15)";
      g.fillRect(0, 186, SW, 2);
      // their message
      roundRect(g, 34, 230, 400, 150, 36);
      g.fillStyle = "#2c2f36";
      g.fill();
      g.textAlign = "left";
      g.fillStyle = "#ffffff";
      g.font = `800 42px ${SANS}`;
      g.fillText("ARE YOU", 66, 292);
      g.fillText("AWAKE TOO?", 66, 344);
      if (s.sent) {
        roundRect(g, SW - 34 - 230, 420, 230, 100, 36);
        g.fillStyle = "#2f7bf6";
        g.fill();
        g.fillStyle = "#ffffff";
        g.textAlign = "center";
        g.font = `800 48px ${SANS}`;
        g.fillText("YES!", SW - 34 - 115, 488);
        g.textAlign = "right";
        g.fillStyle = "rgba(255,255,255,0.55)";
        g.font = `600 26px ${SANS}`;
        g.fillText("Delivered", SW - 40, 556);
      }
      if (s.dots > 0) {
        roundRect(g, 34, 600, 170, 92, 46);
        g.fillStyle = "#2c2f36";
        g.fill();
        for (let i = 0; i < 3; i++) {
          g.fillStyle = i === s.dots - 1 ? "#ffffff" : "rgba(255,255,255,0.4)";
          g.beginPath();
          g.arc(80 + i * 39, 646 - (i === s.dots - 1 ? 8 : 0), 13, 0, Math.PI * 2);
          g.fill();
        }
      }
      // input box
      roundRect(g, 30, SH - 150, SW - 60, 90, 45);
      g.strokeStyle = "rgba(255,255,255,0.35)";
      g.lineWidth = 3;
      g.stroke();
      g.textAlign = "left";
      const txt = "YES!".slice(0, s.typed);
      g.fillStyle = txt ? "#ffffff" : "rgba(255,255,255,0.4)";
      g.font = `700 40px ${SANS}`;
      g.fillText(txt || "Message", 66, SH - 92);
      if (txt) g.fillRect(66 + g.measureText(txt).width + 6, SH - 128, 4, 46);
    }
  });

const phoneBody = new THREE.MeshPhysicalMaterial({ color: "#16181c", roughness: 0.3, metalness: 0.5, clearcoat: 0.6 });
/** A phone in its own units: 1 = its height. Screen faces +z. */
export const Phone: React.FC<{ screen: Screen | null; glow: number }> = ({ screen, glow }) => (
  <group>
    <mesh material={phoneBody} castShadow>
      <boxGeometry args={[0.49, 1, 0.055]} />
    </mesh>
    <mesh position={[0, 0, 0.0285]}>
      <planeGeometry args={[0.45, 0.94]} />
      {screen ? (
        <meshBasicMaterial map={screenTex(screen)} color={new THREE.Color(glow, glow, glow)} toneMapped={false} />
      ) : (
        <meshStandardMaterial color="#050608" roughness={0.15} metalness={0.2} />
      )}
    </mesh>
  </group>
);

/* ---------- phones (and a few coffee cups) dropped all over the street ---------- */
export type Dropped = { p: V3; rot: number; cup: boolean };
export const DROPPED: Dropped[] = (() => {
  const r = rng(404);
  const out: Dropped[] = [];
  const keepClear: [number, number][] = [
    [0, 0.4],
    [14, -1.5],
    [28, 0],
    [56, 0],
    [66, -0.6],
  ];
  while (out.length < 170) {
    const x = -12 + r() * 92;
    const zr = r();
    const z = zr < 0.55 ? -1.9 + r() * 7 : zr < 0.8 ? -12.6 + r() * 3 : -8.8 + r() * 6;
    if (keepClear.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 0.75)) continue;
    out.push({ p: [x, z > -2.2 || z < -9.2 ? 0.012 : -0.108, z], rot: r() * Math.PI * 2, cup: r() < 0.12 });
  }
  // a couple right by the hook and the bench so they read in close shots
  out.push({ p: [0.62, 0.012, 0.35], rot: 0.6, cup: false });
  out.push({ p: [0.85, 0.012, -0.5], rot: 2.2, cup: true });
  out.push({ p: [-0.65, 0.012, -0.2], rot: 1.1, cup: false });
  out.push({ p: [-1.2, 0.012, 1.1], rot: 2.7, cup: false });
  out.push({ p: [1.5, 0.012, 1.4], rot: 0.2, cup: false });
  out.push({ p: [-0.3, 0.012, 1.6], rot: 1.9, cup: true });
  out.push({ p: [65.0, 0.012, 0.1], rot: 0.4, cup: false });
  out.push({ p: [67.1, 0.012, 0.3], rot: 2.6, cup: false });
  out.push({ p: [66.3, 0.012, 1.1], rot: 1.7, cup: false });
  out.push({ p: [64.4, 0.012, -1.3], rot: 0.9, cup: false });
  return out;
})();

const cupMat = new THREE.MeshStandardMaterial({ color: "#f4efe6", roughness: 0.6 });
const lidMat = new THREE.MeshStandardMaterial({ color: "#3b2a1e", roughness: 0.5 });
const groundScreen = new THREE.MeshStandardMaterial({ color: "#1d2633", roughness: 0.1, metalness: 0.3 });
const PH = 0.24; // cartoon-sized so they read in wide shots
export const DroppedStuff: React.FC<{ glow: number }> = ({ glow }) => {
  const lit = glow > 0.01;
  const tex = screenTex({ k: "alert" });
  groundScreen.map = lit ? tex : null;
  groundScreen.emissiveMap = lit ? tex : null;
  groundScreen.emissive = new THREE.Color(lit ? "#ffffff" : "#000000");
  groundScreen.emissiveIntensity = 1.3 * glow;
  groundScreen.color = new THREE.Color(lit ? "#ffffff" : "#1d2633");
  groundScreen.needsUpdate = true;
  return (
    <>
      {DROPPED.map((d, i) =>
        d.cup ? (
          <group key={i} position={d.p} rotation={[0, d.rot, Math.PI / 2]}>
            <mesh material={cupMat} position={[0.045, 0, 0]} castShadow>
              <cylinderGeometry args={[0.045, 0.034, 0.12, 16]} />
            </mesh>
            <mesh material={lidMat} position={[0.045, 0.062, 0]}>
              <cylinderGeometry args={[0.047, 0.047, 0.012, 16]} />
            </mesh>
          </group>
        ) : (
          <group key={i} position={d.p} rotation={[0, d.rot, 0]}>
            <mesh material={phoneBody} position={[0, 0.004, 0]} castShadow>
              <boxGeometry args={[PH * 0.49, 0.012, PH]} />
            </mesh>
            <mesh material={groundScreen} position={[0, 0.0125, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[PH * 0.45, PH * 0.94]} />
            </mesh>
            <Glow position={[0, 0.06, 0]} size={1.05} color="#a9c8ff" opacity={0.75 * glow} />
          </group>
        ),
      )}
    </>
  );
};
