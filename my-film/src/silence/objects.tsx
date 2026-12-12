import { useMemo } from "react";
import * as THREE from "three";
import { Flat, rng } from "../hop/materials";
import { Cloud, PhysicalSky, Tree, foliageGeo, rep } from "../hop/props";
import { asphaltTex, grassTex, pavingTex } from "../hop/textures";

type V3 = [number, number, number];

/* ---------- canvas texture helper ---------- */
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
const SANS = "Inter, Arial, sans-serif";

// A mouth with a red bar through it: the law's logo, used on the poster, signs and van.
const drawNoTalk = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  g.save();
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
  // open mouth
  g.fillStyle = "#3a0c16";
  g.beginPath();
  g.ellipse(cx, cy + r * 0.05, r * 0.5, r * 0.3, 0, 0, Math.PI);
  g.fill();
  g.fillRect(cx - r * 0.5, cy + r * 0.02, r, r * 0.06);
  g.fillStyle = "#e8607c";
  g.beginPath();
  g.ellipse(cx, cy + r * 0.24, r * 0.24, r * 0.09, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#e3262f";
  g.lineWidth = r * 0.16;
  g.beginPath();
  g.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(cx - r * 0.64, cy - r * 0.64);
  g.lineTo(cx + r * 0.64, cy + r * 0.64);
  g.stroke();
  g.restore();
};

/* ---------- the new-law poster ---------- */
const posterTex = () =>
  canvasTex("poster", 1024, 1536, (g) => {
    g.fillStyle = "#101826";
    g.fillRect(0, 0, 1024, 1536);
    g.fillStyle = "#e3262f";
    g.fillRect(0, 0, 1024, 170);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.font = `800 92px ${SANS}`;
    g.fillText("NEW LAW", 512, 118);
    drawNoTalk(g, 512, 520, 270);
    g.font = `800 112px ${SANS}`;
    g.fillText("SPEAKING IS", 512, 960);
    g.fillStyle = "#ffd23f";
    g.font = `800 150px ${SANS}`;
    g.fillText("ILLEGAL", 512, 1120);
    g.fillStyle = "#cfd8e6";
    g.font = `700 50px ${SANS}`;
    g.fillText("ANY VOICE OVER 30 dB", 512, 1260);
    g.fillText("WILL BE ARRESTED", 512, 1330);
    g.font = `600 36px ${SANS}`;
    g.fillStyle = "#7f8aa0";
    g.fillText("MINISTRY OF QUIET", 512, 1460);
  });

export const Poster: React.FC<{ position: V3; rotation?: number }> = ({ position, rotation = 0 }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    {[-0.62, 0.62].map((x) => (
      <mesh key={x} position={[x, 1.25, -0.03]} castShadow>
        <boxGeometry args={[0.06, 2.5, 0.06]} />
        <meshStandardMaterial color="#2a2f38" metalness={0.6} roughness={0.4} />
      </mesh>
    ))}
    <mesh position={[0, 1.55, 0]} castShadow>
      <boxGeometry args={[1.4, 2.0, 0.08]} />
      <meshStandardMaterial color="#2a2f38" metalness={0.5} roughness={0.4} />
    </mesh>
    <mesh position={[0, 1.55, 0.045]}>
      <planeGeometry args={[1.3, 1.9]} />
      <meshStandardMaterial map={posterTex()} emissiveMap={posterTex()} emissive="#ffffff" emissiveIntensity={0.35} roughness={0.35} />
    </mesh>
  </group>
);

/* ---------- street microphone on a lamp post ---------- */
const plateTex = () =>
  canvasTex("plate", 512, 640, (g) => {
    g.fillStyle = "#ffd23f";
    g.fillRect(0, 0, 512, 640);
    g.fillStyle = "#111";
    g.fillRect(16, 16, 480, 608);
    g.fillStyle = "#ffd23f";
    g.fillRect(28, 28, 456, 584);
    drawNoTalk(g, 256, 200, 140);
    g.fillStyle = "#111";
    g.textAlign = "center";
    g.font = `800 60px ${SANS}`;
    g.fillText("AUDIO", 256, 430);
    g.fillText("MONITORED", 256, 495);
    g.font = `700 40px ${SANS}`;
    g.fillText("LIMIT 30 dB", 256, 570);
  });
const darkMetal = new THREE.MeshStandardMaterial({ color: "#2c313a", metalness: 0.7, roughness: 0.35 });
export const MicPole: React.FC<{ position: V3; t: number; alarm?: number }> = ({ position, t, alarm = 0 }) => {
  const blink = alarm > 0.5 ? (Math.floor(t * 6) % 2 ? 1 : 0.15) : Math.floor(t * 1.2) % 2 ? 1 : 0.25;
  return (
    <group position={position}>
      <mesh material={darkMetal} position={[0, 2.1, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.07, 4.2, 16]} />
      </mesh>
      <mesh material={darkMetal} position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.14, 0.16, 0.12, 20]} />
      </mesh>
      {/* arm reaching over the pavement */}
      <mesh material={darkMetal} position={[0, 4.15, 0.35]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 0.8, 12]} />
      </mesh>
      {/* lamp */}
      <mesh position={[0, 4.12, 0.72]} castShadow>
        <boxGeometry args={[0.28, 0.08, 0.5]} />
        <meshStandardMaterial color="#3a404b" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* microphone: grille capsule hanging under the arm, aimed at the pavement */}
      <group position={[0, 3.78, 0.42]} rotation={[0.5, 0, 0]}>
        <mesh material={darkMetal} position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.22, 8]} />
        </mesh>
        <mesh castShadow>
          <capsuleGeometry args={[0.07, 0.12, 8, 20]} />
          <meshStandardMaterial color="#9aa3ae" metalness={0.8} roughness={0.45} wireframe={false} />
        </mesh>
        {[-0.05, -0.02, 0.01, 0.04].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <torusGeometry args={[0.072, 0.005, 6, 24]} />
            <meshStandardMaterial color="#3a404b" metalness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, 0.11, 0.065]}>
          <sphereGeometry args={[0.018, 12, 8]} />
          <meshBasicMaterial color={alarm > 0.5 ? "#ff2a2a" : "#ff4d3a"} toneMapped={false} transparent opacity={blink} />
        </mesh>
      </group>
      {/* warning plate */}
      <mesh position={[0, 2.25, 0.06]}>
        <planeGeometry args={[0.42, 0.52]} />
        <meshStandardMaterial map={plateTex()} roughness={0.5} />
      </mesh>
    </group>
  );
};

/* ---------- bollard (the villain) ---------- */
// Short pedestrian-zone bollard: knee height, exactly toe-stubbing height.
export const Bollard: React.FC<{ position: V3; wobble?: number }> = ({ position, wobble = 0 }) => (
  <group position={position} rotation={[0, 0, wobble]} scale={[1.45, 0.36, 1.45]}>
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.075, 0.09, 0.9, 24]} />
      <meshPhysicalMaterial color="#14161b" roughness={0.3} clearcoat={0.6} />
    </mesh>
    <mesh position={[0, 0.92, 0]} castShadow>
      <sphereGeometry args={[0.078, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshPhysicalMaterial color="#14161b" roughness={0.3} clearcoat={0.6} />
    </mesh>
    {[0.72, 0.8].map((y) => (
      <mesh key={y} position={[0, y, 0]}>
        <cylinderGeometry args={[0.079, 0.079, 0.025, 24]} />
        <meshStandardMaterial color="#d8a64a" metalness={1} roughness={0.3} />
      </mesh>
    ))}
  </group>
);

/* ---------- the patrol drone ---------- */
const lensRed = new THREE.Color("#ff2a2a");
const lensBlue = new THREE.Color("#5fd0ff");
export const Drone: React.FC<{ position: V3; yaw?: number; tilt?: number; t: number; alarm?: number; beam?: number; scan?: number }> = ({
  position,
  yaw = 0,
  tilt = 0,
  t,
  alarm = 0,
  beam = 0,
  scan = 0,
}) => {
  const lens = lensBlue.clone().lerp(lensRed, alarm);
  const strobe = Math.floor(t * 8) % 2;
  return (
    <group position={position} rotation={[tilt, yaw, 0]}>
      {/* body */}
      <mesh castShadow>
        <capsuleGeometry args={[0.16, 0.22, 8, 20]} />
        <meshPhysicalMaterial color="#e9edf2" roughness={0.3} clearcoat={1} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.1, 0.5, 6, 16]} />
        <meshStandardMaterial color="#20252e" roughness={0.4} metalness={0.4} />
      </mesh>
      {/* arms + rotors */}
      {[
        [0.42, 0.28],
        [-0.42, 0.28],
        [0.42, -0.28],
        [-0.42, -0.28],
      ].map(([x, z], i) => (
        <group key={i}>
          <mesh position={[x / 2, 0.02, z / 2]} rotation={[0, Math.atan2(x, z), 0]}>
            <boxGeometry args={[0.04, 0.03, 0.52]} />
            <meshStandardMaterial color="#20252e" />
          </mesh>
          <mesh position={[x, 0.07, z]}>
            <cylinderGeometry args={[0.035, 0.035, 0.08, 12]} />
            <meshStandardMaterial color="#20252e" />
          </mesh>
          {/* motion-blurred blades: a faint disc plus two moving blades */}
          <mesh position={[x, 0.115, z]}>
            <cylinderGeometry args={[0.2, 0.2, 0.004, 32]} />
            <meshBasicMaterial color="#c9d2dd" transparent opacity={0.22} depthWrite={false} />
          </mesh>
          <mesh position={[x, 0.118, z]} rotation={[0, t * 47 + i, 0]}>
            <boxGeometry args={[0.38, 0.006, 0.03]} />
            <meshStandardMaterial color="#20252e" transparent opacity={0.6} />
          </mesh>
        </group>
      ))}
      {/* the listening eye */}
      <group position={[0, -0.04, 0.2]}>
        <mesh>
          <sphereGeometry args={[0.1, 24, 16]} />
          <meshStandardMaterial color="#111" roughness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.06]}>
          <sphereGeometry args={[0.055, 20, 12]} />
          <meshBasicMaterial color={lens} toneMapped={false} />
        </mesh>
      </group>
      {/* police strobes */}
      <mesh position={[-0.12, 0.17, 0]}>
        <sphereGeometry args={[0.04, 12, 8]} />
        <meshBasicMaterial color="#ff2a2a" toneMapped={false} transparent opacity={alarm * (strobe ? 1 : 0.15)} />
      </mesh>
      <mesh position={[0.12, 0.17, 0]}>
        <sphereGeometry args={[0.04, 12, 8]} />
        <meshBasicMaterial color="#2a6bff" toneMapped={false} transparent opacity={alarm * (strobe ? 0.15 : 1)} />
      </mesh>
      {/* scanning fan (patrol) */}
      {scan > 0.01 && (
        <mesh position={[0, -1.4, 0.35]} rotation={[0.25, 0, Math.sin(t * 1.6) * 0.35]}>
          <coneGeometry args={[0.9, 2.8, 32, 1, true]} />
          <meshBasicMaterial color="#5fd0ff" transparent opacity={0.1 * scan} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {/* capture beam */}
      {beam > 0.01 && (
        <mesh position={[0, -0.9, 0]}>
          <cylinderGeometry args={[0.12, 0.65, 1.7, 32, 1, true]} />
          <meshBasicMaterial color="#5fd0ff" transparent opacity={0.28 * beam} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
};

/* ---------- police van ---------- */
const vanTex = () =>
  canvasTex("van", 2048, 512, (g) => {
    g.fillStyle = "#f5f7fa";
    g.fillRect(0, 0, 2048, 512);
    // checker band
    for (let i = 0; i < 32; i++) {
      g.fillStyle = i % 2 ? "#1d4ed8" : "#ffd23f";
      g.fillRect(i * 64, 300, 64, 64);
      g.fillStyle = i % 2 ? "#ffd23f" : "#1d4ed8";
      g.fillRect(i * 64, 364, 64, 64);
    }
    g.fillStyle = "#1d4ed8";
    g.textAlign = "center";
    g.font = `800 120px ${SANS}`;
    g.fillText("SILENCE POLICE", 1150, 200);
    drawNoTalk(g, 330, 150, 105);
  });
export const Van: React.FC<{ position: V3; t: number; door?: number; lights?: number }> = ({ position, t, door = 0, lights = 1 }) => {
  const strobe = Math.floor(t * 7) % 2;
  const L = 5.2;
  return (
    <group position={position}>
      {/* box */}
      <mesh position={[-0.4, 1.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[L - 1.2, 2.1, 2.0]} />
        <meshStandardMaterial attach="material-0" color="#f5f7fa" roughness={0.4} />
        <meshStandardMaterial attach="material-1" color="#f5f7fa" roughness={0.4} />
        <meshStandardMaterial attach="material-2" color="#f5f7fa" roughness={0.4} />
        <meshStandardMaterial attach="material-3" color="#f5f7fa" roughness={0.4} />
        <meshStandardMaterial attach="material-4" map={vanTex()} roughness={0.35} />
        <meshStandardMaterial attach="material-5" map={vanTex()} roughness={0.35} />
      </mesh>
      {/* cab */}
      <mesh position={[L / 2 - 0.55, 1.05, 0]} castShadow>
        <boxGeometry args={[1.1, 1.5, 1.95]} />
        <meshStandardMaterial color="#f5f7fa" roughness={0.4} />
      </mesh>
      <mesh position={[L / 2 - 0.3, 1.45, 0]}>
        <boxGeometry args={[0.62, 0.62, 1.8]} />
        <meshPhysicalMaterial color="#1b2430" roughness={0.05} metalness={0.3} clearcoat={1} />
      </mesh>
      {/* the open doorway (dark) and a sliding door */}
      <mesh position={[0.35, 1.2, 1.005]}>
        <planeGeometry args={[1.2, 1.7]} />
        <meshBasicMaterial color="#05070a" />
      </mesh>
      <mesh position={[0.35 - door * 1.25, 1.2, 1.03]} castShadow>
        <boxGeometry args={[1.22, 1.72, 0.04]} />
        <meshStandardMaterial color="#e9edf2" roughness={0.4} />
      </mesh>
      {/* light bar */}
      <mesh position={[L / 2 - 0.6, 1.86, -0.45]}>
        <boxGeometry args={[0.35, 0.12, 0.7]} />
        <meshBasicMaterial color="#ff2a2a" toneMapped={false} transparent opacity={lights * (strobe ? 1 : 0.2)} />
      </mesh>
      <mesh position={[L / 2 - 0.6, 1.86, 0.45]}>
        <boxGeometry args={[0.35, 0.12, 0.7]} />
        <meshBasicMaterial color="#2a6bff" toneMapped={false} transparent opacity={lights * (strobe ? 0.2 : 1)} />
      </mesh>
      {/* wheels */}
      {[
        [L / 2 - 0.9, 1],
        [L / 2 - 0.9, -1],
        [-L / 2 + 0.8, 1],
        [-L / 2 + 0.8, -1],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.38, z * 0.98]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.38, 0.26, 24]} />
          <meshStandardMaterial color="#15171c" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- shops across the road ---------- */
const SHOPS: { name: string; sub: string; c: string; sign: string }[] = [
  { name: "KARAOKE", sub: "CLOSED FOREVER", c: "#ff9a8a", sign: "#1b1b2e" },
  { name: "BOOKS", sub: "finally quiet", c: "#8fe3cf", sign: "#174d3f" },
  { name: "SIGN CLASSES", sub: "learn to talk with your hands", c: "#ffd166", sign: "#3b2a07" },
  { name: "CAFÉ", sub: "point at the menu", c: "#7cc6ff", sign: "#0d2a4a" },
  { name: "WHITEBOARDS", sub: "sale: markers 2 for 1", c: "#c3a6ff", sign: "#2a1650" },
  { name: "BAKERY", sub: "", c: "#ffffff", sign: "#5a2a0a" },
];
const shopSign = (i: number) =>
  canvasTex(`shop${i}`, 1024, 256, (g) => {
    const s = SHOPS[i % SHOPS.length];
    g.fillStyle = s.sign;
    g.fillRect(0, 0, 1024, 256);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.font = `800 ${s.name.length > 9 ? 104 : 124}px ${SANS}`;
    g.fillText(s.name, 512, s.sub ? 140 : 168);
    if (s.sub) {
      g.font = `italic 600 48px Georgia, serif`;
      g.fillStyle = "#ffd23f";
      g.fillText(s.sub, 512, 215);
    }
  });
const glass = new THREE.MeshPhysicalMaterial({ color: "#26394f", roughness: 0.06, metalness: 0.3, clearcoat: 1 });
const Shop: React.FC<{ x: number; i: number; h: number }> = ({ x, i, h }) => {
  const s = SHOPS[i % SHOPS.length];
  return (
    <group position={[x, 0, -15]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[7, h, 5]} />
        <Flat color={s.c} roughness={0.85} />
      </mesh>
      <mesh material={glass} position={[0, 1.4, 2.52]}>
        <boxGeometry args={[5.4, 2.4, 0.05]} />
      </mesh>
      <mesh position={[0, 3.1, 2.56]}>
        <planeGeometry args={[5.8, 1.1]} />
        <meshStandardMaterial map={shopSign(i)} roughness={0.5} emissiveMap={shopSign(i)} emissive="#ffffff" emissiveIntensity={0.15} />
      </mesh>
      {[-2, 0, 2].map((wx) =>
        h > 6 ? (
          <mesh key={wx} material={glass} position={[wx, 5.0, 2.52]}>
            <boxGeometry args={[1.2, 1.4, 0.05]} />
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

/* ---------- the street ---------- */
export const CURB_Z = -2.2;
export const ROAD_Z = -5.7;
export const Street: React.FC<{ sun?: V3 }> = ({ sun = [10, 12, 9] }) => {
  const trees = useMemo(() => {
    const r = rng(12);
    return Array.from({ length: 16 }).map((_, i) => ({ p: [-20 + i * 9 + r() * 2, 0, -24 - r() * 10] as V3, s: 1.1 + r() * 0.8 }));
  }, []);
  return (
    <>
      <PhysicalSky sun={sun} />
      <fogExp2 attach="fog" args={["#d6e6f2", 0.012]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[30, -0.01, -30]} receiveShadow>
        <planeGeometry args={[400, 200]} />
        <meshStandardMaterial map={rep(grassTex(), 80, 40)} roughness={0.95} />
      </mesh>
      {/* our pavement */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[30, 0.0, 6]} receiveShadow>
        <planeGeometry args={[200, 16.4]} />
        <meshStandardMaterial map={rep(pavingTex(), 100, 8)} roughness={0.85} />
      </mesh>
      {/* curb */}
      <mesh position={[30, -0.06, CURB_Z]} receiveShadow castShadow>
        <boxGeometry args={[200, 0.12, 0.25]} />
        <meshStandardMaterial color="#b9b6ae" roughness={0.8} />
      </mesh>
      {/* road (slightly lower) */}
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
      {/* far pavement + shops */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[30, 0.0, -11]} receiveShadow>
        <planeGeometry args={[200, 4.6]} />
        <meshStandardMaterial map={rep(pavingTex(), 100, 2)} roughness={0.85} />
      </mesh>
      {Array.from({ length: 16 }).map((_, i) => (
        <Shop key={i} x={-28.6 + i * 7.2} i={i} h={i % 3 === 1 ? 6 : 7.5} />
      ))}
      {trees.map((t, i) => (
        <Tree key={i} position={t.p} s={t.s} />
      ))}
      {/* planters on our pavement */}
      {[-7, 21, 35, 49, 63].map((x) => (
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
      <Cloud position={[-80, 70, -260]} s={16} seed={1} />
      <Cloud position={[60, 90, -300]} s={18} seed={2} />
      <Cloud position={[150, 60, -280]} s={14} seed={3} />
    </>
  );
};

/* ---------- small held props ---------- */
const lockTex = () =>
  canvasTex("chat", 256, 512, (g) => {
    g.fillStyle = "#101826";
    g.fillRect(0, 0, 256, 512);
    const bubble = (y: number, w: number, right: boolean, c: string) => {
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(right ? 236 - w : 20, y, w, 54, 20);
      g.fill();
    };
    bubble(60, 150, false, "#3a4456");
    bubble(130, 120, true, "#ff7a1a");
    bubble(200, 170, false, "#3a4456");
    bubble(270, 90, true, "#ff7a1a");
    bubble(340, 140, true, "#ff7a1a");
  });
export const HeldPhone: React.FC = () => (
  <group position={[-0.06, 0.06, 0.1]} rotation={[-0.5, 0.3, 0.1]}>
    <mesh>
      <boxGeometry args={[0.1, 0.19, 0.014]} />
      <meshPhysicalMaterial color="#1b1c22" metalness={0.6} roughness={0.25} clearcoat={1} />
    </mesh>
    <mesh position={[0, 0, 0.008]}>
      <planeGeometry args={[0.09, 0.175]} />
      <meshBasicMaterial map={lockTex()} toneMapped={false} />
    </mesh>
  </group>
);

const placardTex = () =>
  canvasTex("placard", 1024, 512, (g) => {
    g.fillStyle = "#0b0d12";
    g.fillRect(0, 0, 1024, 512);
    g.fillStyle = "#ffffff";
    g.textAlign = "left";
    g.font = `800 70px ${SANS}`;
    g.fillText("SILENCE POLICE", 60, 110);
    g.font = `700 92px ${SANS}`;
    g.fillText("PIP", 60, 240);
    g.font = `700 56px ${SANS}`;
    g.fillStyle = "#ffd23f";
    g.fillText("CASE 0031", 60, 330);
    g.fillStyle = "#ffffff";
    g.fillText("CHARGE: SAID “OW”", 60, 420);
  });
export const Placard: React.FC = () => (
  <mesh position={[0, -0.17, 0.03]}>
    <boxGeometry args={[0.7, 0.35, 0.02]} />
    <meshStandardMaterial attach="material-0" color="#0b0d12" />
    <meshStandardMaterial attach="material-1" color="#0b0d12" />
    <meshStandardMaterial attach="material-2" color="#0b0d12" />
    <meshStandardMaterial attach="material-3" color="#0b0d12" />
    <meshStandardMaterial attach="material-4" map={placardTex()} roughness={0.6} />
    <meshStandardMaterial attach="material-5" color="#0b0d12" />
  </mesh>
);

/* ---------- mugshot height wall ---------- */
const heightTex = () =>
  canvasTex("height", 1024, 2048, (g) => {
    g.fillStyle = "#c9ced6";
    g.fillRect(0, 0, 1024, 2048);
    // 2048 px = 2 m
    for (let cm = 0; cm <= 200; cm += 5) {
      const y = 2048 - cm * 10.24;
      const major = cm % 25 === 0;
      g.fillStyle = major ? "#1a1d24" : "#5a606b";
      g.fillRect(0, y - (major ? 4 : 2), 1024, major ? 8 : 3);
      if (major && cm > 0) {
        g.font = `800 64px ${SANS}`;
        g.textAlign = "left";
        g.fillText(`${cm}`, 24, y - 16);
        g.textAlign = "right";
        g.fillText(`${cm}`, 1000, y - 16);
      }
    }
  });
export const MugshotWall: React.FC = () => (
  <>
    <mesh position={[0, 1, -0.5]} receiveShadow>
      <planeGeometry args={[2.6, 2]} />
      <meshStandardMaterial map={heightTex()} roughness={0.8} />
    </mesh>
    <mesh position={[0, 2.5, -0.5]}>
      <planeGeometry args={[2.6, 1]} />
      <meshStandardMaterial color="#b9bec7" roughness={0.8} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[8, 8]} />
      <meshStandardMaterial color="#6b707a" roughness={0.7} />
    </mesh>
  </>
);

/* ---------- cell bars for the end card ---------- */
export const Bars: React.FC<{ z: number; x0: number; x1: number; h: number }> = ({ z, x0, x1, h }) => (
  <group>
    {Array.from({ length: Math.round((x1 - x0) / 0.16) + 1 }).map((_, i) => (
      <mesh key={i} position={[x0 + i * 0.16, h / 2, z]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, h, 12]} />
        <meshStandardMaterial color="#3a404b" metalness={0.9} roughness={0.3} />
      </mesh>
    ))}
    {[0.25, h - 0.2].map((y) => (
      <mesh key={y} position={[(x0 + x1) / 2, y, z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.022, 0.022, x1 - x0 + 0.1, 12]} />
        <meshStandardMaterial color="#3a404b" metalness={0.9} roughness={0.3} />
      </mesh>
    ))}
  </group>
);
