import { useEffect, useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { rng } from "../hop/materials";
import { noise3, peelBump } from "../hop/textures";

type V3 = [number, number, number];

/* ---------- canvas texture helper ---------- */
const texCache = new Map<string, THREE.Texture>();
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, c: HTMLCanvasElement) => void, srgb = true) => {
  if (!texCache.has(key)) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!, c);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    texCache.set(key, t);
  }
  return texCache.get(key)!;
};

/* ---------- warm oak floorboards, high-res so macro shots hold up ---------- */
const PLANKS = 8; // per tile; tile = 1.2 m
const floorTex = () =>
  canvasTex("oak", 2048, 2048, (g) => {
    const img = g.createImageData(2048, 2048);
    const d = img.data;
    const r = rng(21);
    const tones = Array.from({ length: PLANKS * 4 }).map(() => 0.85 + r() * 0.3);
    const offs = Array.from({ length: PLANKS }).map(() => r());
    for (let y = 0; y < 2048; y++) {
      const v = y / 2048;
      for (let x = 0; x < 2048; x++) {
        const u = x / 2048;
        const p = Math.floor(u * PLANKS);
        const pu = u * PLANKS - p;
        const vv = (v + offs[p]) % 1;
        const seg = Math.floor(vv * 2.5);
        const tone = tones[(p * 4 + seg) % tones.length];
        const n = noise3(u * 6, v * 1.5, p * 3.1);
        const grain = Math.sin((pu * 9 + n * 3.5 + Math.sin(vv * 18 + p) * 0.4) * Math.PI * 2) * 0.5 + 0.5;
        const fine = noise3(u * 140, v * 24, p) * 0.5 + 0.5;
        let k = tone * (0.86 + grain * 0.1 + fine * 0.08);
        const gap = pu < 0.012 || pu > 0.988 || Math.abs((vv * 2.5) % 1) < 0.004;
        if (gap) k *= 0.55;
        const i = (y * 2048 + x) * 4;
        d[i] = Math.min(255, 196 * k);
        d[i + 1] = Math.min(255, 142 * k);
        d[i + 2] = Math.min(255, 92 * k);
        d[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  });

const tileTex = () =>
  canvasTex("tiles", 512, 512, (g) => {
    g.fillStyle = "#d9d4cc";
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 4; x++) {
        const ox = (y % 2) * 64;
        g.fillStyle = "#fbfaf7";
        g.fillRect(x * 128 + ox + 3 - 64, y * 64 + 3, 122, 58);
        g.fillRect(x * 128 + ox + 3 + 448, y * 64 + 3, 122, 58);
      }
  });

/* ---------- indoor light: room reflections + a soft window key ---------- */
export const IndoorEnv: React.FC<{ intensity?: number }> = ({ intensity = 0.55 }) => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const rt = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      rt.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
};

/* ---------- the room: floor, back wall, skirting, window ---------- */
export const WALL_Z = -0.95;
export const Room: React.FC<{ fogDensity: number; fogColor?: string }> = ({ fogDensity, fogColor = "#efe3d2" }) => {
  const floor = useMemo(() => {
    const t = floorTex().clone();
    t.repeat.set(16 / 1.2, 16 / 1.2);
    t.needsUpdate = true;
    return t;
  }, []);
  return (
    <>
      <color attach="background" args={[fogColor]} />
      <fogExp2 attach="fog" args={[fogColor, fogDensity]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 16]} />
        <meshStandardMaterial map={floor} roughness={0.45} metalness={0} />
      </mesh>
      {/* back wall */}
      <mesh position={[0, 1.6, WALL_Z]} receiveShadow>
        <planeGeometry args={[16, 3.2]} />
        <meshStandardMaterial color="#7fcfc0" roughness={0.9} />
      </mesh>
      {/* skirting */}
      <mesh position={[0, 0.06, WALL_Z + 0.01]} receiveShadow>
        <boxGeometry args={[16, 0.12, 0.02]} />
        <meshStandardMaterial color="#fbf8f2" roughness={0.6} />
      </mesh>
      {/* window */}
      <group position={[-1.6, 1.55, WALL_Z + 0.02]}>
        <mesh>
          <boxGeometry args={[1.25, 1.35, 0.06]} />
          <meshStandardMaterial color="#fbf8f2" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.035]}>
          <planeGeometry args={[1.1, 1.2]} />
          <meshBasicMaterial color="#dff2ff" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <boxGeometry args={[0.04, 1.2, 0.02]} />
          <meshStandardMaterial color="#fbf8f2" />
        </mesh>
        <mesh position={[0, -0.72, 0.08]}>
          <boxGeometry args={[1.4, 0.05, 0.16]} />
          <meshStandardMaterial color="#fbf8f2" />
        </mesh>
      </group>
      {/* a plant in the corner for life */}
      <group position={[-3.2, 0, WALL_Z + 0.4]}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.14, 0.4, 24]} />
          <meshStandardMaterial color="#e2643a" roughness={0.7} />
        </mesh>
        {Array.from({ length: 9 }).map((_, i) => (
          <mesh key={i} position={[Math.cos(i * 2.4) * 0.12, 0.62 + (i % 3) * 0.12, Math.sin(i * 2.4) * 0.12]} rotation={[Math.cos(i * 2.4) * 0.6, 0, Math.sin(i * 2.4) * 0.6]} scale={[0.09, 0.32, 0.02]} castShadow>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color="#2f9a4a" roughness={0.6} />
          </mesh>
        ))}
      </group>
    </>
  );
};

/* ---------- kitchen run: base units, worktop, tiles, kettle, bowl of oranges ---------- */
const door = new THREE.MeshPhysicalMaterial({ color: "#2f5bd8", roughness: 0.35, clearcoat: 0.6 });
const brass = new THREE.MeshStandardMaterial({ color: "#d8a64a", metalness: 1, roughness: 0.25 });
const oak = new THREE.MeshStandardMaterial({ color: "#d9a46a", roughness: 0.4 });
const orangeMat = (() => {
  const b = peelBump();
  const m = new THREE.MeshPhysicalMaterial({ color: "#ff7a10", roughness: 0.5, bumpMap: b, bumpScale: 1.2, clearcoat: 0.3 });
  return m;
})();
export const KitchenCounter: React.FC<{ x0: number }> = ({ x0 }) => {
  const W = 2.4;
  const D = 0.6;
  const H = 0.91;
  const cx = x0 + W / 2;
  const cz = WALL_Z + D / 2;
  return (
    <group>
      {/* plinth + carcass */}
      <mesh position={[cx, 0.05, cz - 0.03]} receiveShadow>
        <boxGeometry args={[W, 0.1, D - 0.08]} />
        <meshStandardMaterial color="#20232b" roughness={0.6} />
      </mesh>
      <mesh position={[cx, 0.1 + (H - 0.14) / 2, cz - 0.01]} castShadow receiveShadow>
        <boxGeometry args={[W, H - 0.14, D - 0.02]} />
        <meshStandardMaterial color="#f2efe9" roughness={0.6} />
      </mesh>
      {/* doors */}
      {[0, 1, 2].map((i) => (
        <group key={i} position={[x0 + 0.4 + i * 0.8, 0.1 + (H - 0.14) / 2, WALL_Z + D + 0.003]}>
          <mesh material={door} castShadow>
            <boxGeometry args={[0.78, H - 0.17, 0.02]} />
          </mesh>
          <mesh material={brass} position={[i === 1 ? 0.3 : -0.3, 0.22, 0.02]}>
            <boxGeometry args={[0.02, 0.18, 0.02]} />
          </mesh>
        </group>
      ))}
      {/* worktop */}
      <mesh material={oak} position={[cx, H - 0.02, cz + 0.01]} castShadow receiveShadow>
        <boxGeometry args={[W + 0.02, 0.04, D + 0.02]} />
      </mesh>
      {/* tiled splashback */}
      <mesh position={[cx, H + 0.3, WALL_Z + 0.005]}>
        <planeGeometry args={[W, 0.6]} />
        <meshStandardMaterial map={tileTex()} roughness={0.25} />
      </mesh>
      {/* kettle */}
      <group position={[x0 + 1.9, H, cz - 0.05]}>
        <mesh position={[0, 0.11, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.09, 0.22, 32]} />
          <meshPhysicalMaterial color="#ff4f6d" roughness={0.25} clearcoat={1} />
        </mesh>
        <mesh position={[0.09, 0.13, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.06, 0.012, 10, 24, Math.PI]} />
          <meshStandardMaterial color="#20232b" />
        </mesh>
      </group>
      {/* fruit bowl full of Pip's relatives */}
      <group position={[x0 + 1.15, H, cz + 0.08]}>
        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <sphereGeometry args={[0.15, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshPhysicalMaterial color="#ffffff" roughness={0.2} clearcoat={1} side={THREE.DoubleSide} />
        </mesh>
        {[
          [0, 0.07, 0],
          [0.07, 0.06, 0.04],
          [-0.07, 0.06, 0.03],
          [0.02, 0.06, -0.07],
          [0.0, 0.135, 0.01],
        ].map((p, i) => (
          <mesh key={i} material={orangeMat} position={p as V3} scale={0.048} castShadow>
            <sphereGeometry args={[1, 32, 24]} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/* ---------- dining table + chair ---------- */
const tableWood = new THREE.MeshStandardMaterial({ color: "#b8743c", roughness: 0.45 });
export const DiningTable: React.FC<{ position: V3 }> = ({ position }) => {
  const W = 1.6;
  const D = 0.9;
  const H = 0.75;
  return (
    <group position={position}>
      <mesh material={tableWood} position={[0, H - 0.02, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, 0.04, D]} />
      </mesh>
      {/* apron */}
      {[
        [0, H - 0.08, D / 2 - 0.06, W - 0.16, 0.08, 0.02],
        [0, H - 0.08, -D / 2 + 0.06, W - 0.16, 0.08, 0.02],
      ].map(([x, y, z, w, h, d], i) => (
        <mesh key={i} material={tableWood} position={[x, y, z]} castShadow>
          <boxGeometry args={[w, h, d]} />
        </mesh>
      ))}
      {[
        [W / 2 - 0.08, D / 2 - 0.08],
        [-W / 2 + 0.08, D / 2 - 0.08],
        [W / 2 - 0.08, -D / 2 + 0.08],
        [-W / 2 + 0.08, -D / 2 + 0.08],
      ].map(([x, z], i) => (
        <mesh key={i} material={tableWood} position={[x, (H - 0.04) / 2, z]} castShadow>
          <cylinderGeometry args={[0.03, 0.022, H - 0.04, 16]} />
        </mesh>
      ))}
      {/* a plate and glass on top (seen from below only as shapes) */}
      <mesh position={[0.3, H + 0.008, 0.1]} castShadow>
        <cylinderGeometry args={[0.13, 0.11, 0.016, 32]} />
        <meshStandardMaterial color="#ffffff" roughness={0.3} />
      </mesh>
      {/* chair tucked in at the back */}
      <group position={[-0.35, 0, -D / 2 - 0.05]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[0.44, 0.04, 0.42]} />
          <meshStandardMaterial color="#ffcf4a" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.7, -0.19]} castShadow>
          <boxGeometry args={[0.44, 0.45, 0.03]} />
          <meshStandardMaterial color="#ffcf4a" roughness={0.5} />
        </mesh>
        {[
          [0.19, 0.18],
          [-0.19, 0.18],
          [0.19, -0.18],
          [-0.19, -0.18],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.22, z]} castShadow>
            <cylinderGeometry args={[0.016, 0.016, 0.44, 10]} />
            <meshStandardMaterial color="#ffcf4a" roughness={0.5} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/* ---------- a sitting grey tabby (about 30 cm to the ears) ---------- */
const tabbyTex = () =>
  canvasTex("tabby", 512, 256, (g) => {
    g.fillStyle = "#979ea9";
    g.fillRect(0, 0, 512, 256);
    // soft mackerel stripes: few, wide, wavy, blurred
    g.filter = "blur(5px)";
    for (let i = 0; i < 11; i++) {
      const x = (i / 11) * 512 + 12;
      g.fillStyle = "rgba(78,82,92,0.5)";
      g.beginPath();
      g.moveTo(x - 6, 10);
      g.bezierCurveTo(x + 18, 80, x - 16, 160, x + 6, 246);
      g.lineTo(x + 20, 246);
      g.bezierCurveTo(x, 160, x + 30, 80, x + 10, 10);
      g.fill();
    }
    g.filter = "none";
    // fine fur speckle
    const r = rng(9);
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
      g.fillRect(r() * 512, r() * 256, 1.5, 3);
    }
  });
const Seg: React.FC<{ a: V3; b: V3; r: number; mat: THREE.Material }> = ({ a, b, r, mat }) => {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return (
    <mesh position={va.clone().add(vb).multiplyScalar(0.5)} quaternion={q} material={mat} castShadow>
      <capsuleGeometry args={[r, len, 6, 14]} />
    </mesh>
  );
};
export const Cat: React.FC<{ position: V3; rotation?: number; headYaw?: number; headTilt?: number; paw?: number; blink?: number; tailPhase?: number }> = ({
  position,
  rotation = 0,
  headYaw = 0,
  headTilt = 0,
  paw = 0,
  blink = 0,
  tailPhase = 0,
}) => {
  const fur = useMemo(() => new THREE.MeshStandardMaterial({ map: tabbyTex(), roughness: 0.85 }), []);
  const white = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f4f1ec", roughness: 0.85 }), []);
  const pink = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f29aa8", roughness: 0.6 }), []);
  const eye = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#9bd84a", roughness: 0.1, clearcoat: 1 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#101012", roughness: 0.3 }), []);
  useEffect(() => () => [fur, white, pink, eye, dark].forEach((m) => m.dispose()), [fur, white, pink, eye, dark]);
  const tail = useMemo(() => {
    const pts = [
      new THREE.Vector3(0, 0.04, -0.12),
      new THREE.Vector3(0.1, 0.02, -0.08),
      new THREE.Vector3(0.13, 0.02, 0.03),
      new THREE.Vector3(0.07 + Math.sin(tailPhase) * 0.02, 0.025, 0.12),
    ];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.018, 10, false);
  }, [tailPhase]);
  useEffect(() => () => tail.dispose(), [tail]);
  const pawUp = paw * 1.1;
  return (
    <group position={position} rotation={[0, rotation, 0]} scale={0.86}>
      {/* haunches + chest */}
      <mesh material={fur} position={[0, 0.09, -0.03]} scale={[0.11, 0.1, 0.13]} castShadow>
        <sphereGeometry args={[1, 32, 24]} />
      </mesh>
      <mesh material={fur} position={[0, 0.18, 0.03]} scale={[0.085, 0.12, 0.085]} rotation={[0.2, 0, 0]} castShadow>
        <sphereGeometry args={[1, 32, 24]} />
      </mesh>
      <mesh material={white} position={[0, 0.17, 0.09]} scale={[0.05, 0.08, 0.03]}>
        <sphereGeometry args={[1, 20, 16]} />
      </mesh>
      {/* front legs: the right one lifts to bat at Pip */}
      <Seg a={[-0.035, 0.15, 0.07]} b={[-0.035, 0.015, 0.1]} r={0.018} mat={fur} />
      <mesh material={white} position={[-0.035, 0.012, 0.11]} scale={[0.024, 0.014, 0.03]}>
        <sphereGeometry args={[1, 16, 12]} />
      </mesh>
      <group position={[0.035, 0.15, 0.07]} rotation={[-pawUp, 0, 0]}>
        <Seg a={[0, 0, 0]} b={[0, -0.135, 0.03]} r={0.018} mat={fur} />
        <mesh material={white} position={[0, -0.14, 0.04]} scale={[0.024, 0.014, 0.03]}>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
      </group>
      <mesh geometry={tail} material={fur} castShadow />
      {/* head */}
      <group position={[0, 0.275, 0.06]} rotation={[headTilt * 0.3, headYaw, headTilt]}>
        <mesh material={fur} scale={[0.068, 0.06, 0.062]} castShadow>
          <sphereGeometry args={[1, 32, 24]} />
        </mesh>
        <mesh material={white} position={[0, -0.022, 0.05]} scale={[0.032, 0.022, 0.024]}>
          <sphereGeometry args={[1, 20, 16]} />
        </mesh>
        <mesh material={pink} position={[0, -0.008, 0.07]} scale={[0.007, 0.005, 0.004]}>
          <sphereGeometry args={[1, 12, 8]} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh material={fur} position={[s * 0.036, 0.055, -0.002]} rotation={[0, 0, -s * 0.35]} castShadow>
              <coneGeometry args={[0.026, 0.055, 16]} />
            </mesh>
            <mesh material={pink} position={[s * 0.035, 0.052, 0.008]} rotation={[0, 0, -s * 0.35]}>
              <coneGeometry args={[0.015, 0.035, 12]} />
            </mesh>
            <group position={[s * 0.026, 0.008, 0.05]}>
              <mesh material={eye} scale={[0.015, 0.015 * (1 - blink * 0.9), 0.01]}>
                <sphereGeometry args={[1, 16, 12]} />
              </mesh>
              <mesh material={dark} position={[0, 0, 0.007]} scale={[0.0035, 0.012 * (1 - blink * 0.9), 0.005]}>
                <sphereGeometry args={[1, 12, 8]} />
              </mesh>
            </group>
            {/* whiskers */}
            {[0, 1, 2].map((k) => (
              <mesh key={k} material={white} position={[s * 0.045, -0.02 + k * 0.006, 0.055]} rotation={[0, 0, s * (1.45 + (k - 1) * 0.12)]}>
                <cylinderGeometry args={[0.0007, 0.0004, 0.06, 4]} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
};

/* ---------- smartphone with a lock screen and a message from Mum ---------- */
const screenTex = () =>
  canvasTex("lock", 512, 1100, (g) => {
    const grad = g.createLinearGradient(0, 0, 512, 1100);
    grad.addColorStop(0, "#5b2bd6");
    grad.addColorStop(0.55, "#d6336c");
    grad.addColorStop(1, "#ff9a3c");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 1100);
    g.fillStyle = "rgba(255,255,255,0.95)";
    g.textAlign = "center";
    g.font = "600 46px Inter, Arial, sans-serif";
    g.fillText("Friday 12 December", 256, 190);
    g.font = "700 190px Inter, Arial, sans-serif";
    g.fillText("12:34", 256, 380);
    g.fillStyle = "rgba(255,255,255,0.8)";
    g.beginPath();
    g.roundRect(186, 1050, 140, 10, 5);
    g.fill();
  });
const bannerTex = () =>
  canvasTex("banner", 512, 150, (g) => {
    g.fillStyle = "rgba(245,245,248,0.96)";
    g.beginPath();
    g.roundRect(0, 0, 512, 150, 34);
    g.fill();
    g.fillStyle = "#34c759";
    g.beginPath();
    g.roundRect(24, 34, 82, 82, 20);
    g.fill();
    g.fillStyle = "#111";
    g.textAlign = "left";
    g.font = "700 34px Inter, Arial, sans-serif";
    g.fillText("Mum", 128, 66);
    g.font = "500 30px Inter, Arial, sans-serif";
    g.fillText("Dinner's ready. Where are you??", 128, 112);
    g.fillStyle = "#777";
    g.font = "500 26px Inter, Arial, sans-serif";
    g.textAlign = "right";
    g.fillText("now", 490, 66);
  });
const phoneGeo = (() => {
  const w = 0.075;
  const h = 0.16;
  const r = 0.011;
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.0062, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -0.0031);
  return g;
})();
export const Phone: React.FC<{ position: V3; rotation?: number; banner?: number }> = ({ position, rotation = 0, banner = 0 }) => (
  <group position={[position[0], position[1] + 0.08 + 0.0008, position[2]]} rotation={[-0.06, rotation, 0]}>
    <mesh geometry={phoneGeo} castShadow>
      <meshPhysicalMaterial color="#1b1c22" metalness={0.6} roughness={0.25} clearcoat={1} />
    </mesh>
    <mesh position={[0, 0, 0.0041]}>
      <planeGeometry args={[0.0695, 0.1545]} />
      <meshBasicMaterial map={screenTex()} toneMapped={false} />
    </mesh>
    {banner > 0.01 && (
      <mesh position={[0, 0.06 - (1 - banner) * 0.02, 0.0045]}>
        <planeGeometry args={[0.064, 0.019]} />
        <meshBasicMaterial map={bannerTex()} toneMapped={false} transparent opacity={banner} />
      </mesh>
    )}
  </group>
);

/* ---------- 2p coin (25.9 mm), standing on its edge, can roll ---------- */
const coinFace = () =>
  canvasTex(
    "coin",
    512,
    512,
    (g) => {
      g.fillStyle = "#808080";
      g.fillRect(0, 0, 512, 512);
      g.strokeStyle = "#d0d0d0";
      g.lineWidth = 14;
      g.beginPath();
      g.arc(256, 256, 225, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = "#d8d8d8";
      g.textAlign = "center";
      g.font = "700 240px Georgia, serif";
      g.fillText("2", 256, 300);
      g.font = "700 54px Georgia, serif";
      g.fillText("TWO PENCE", 256, 400);
    },
    false,
  );
export const Coin: React.FC<{ position: V3; roll?: number; yaw?: number }> = ({ position, roll = 0, yaw = 0.35 }) => {
  const r = 0.01295;
  const th = 0.00185;
  return (
    <group position={[position[0], position[1] + r, position[2]]} rotation={[0, yaw, -roll]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[r, r, th, 64]} />
        <meshPhysicalMaterial attach="material-0" color="#c26a3a" metalness={1} roughness={0.32} />
        <meshPhysicalMaterial attach="material-1" color="#c96f3c" metalness={1} roughness={0.3} bumpMap={coinFace()} bumpScale={2} />
        <meshPhysicalMaterial attach="material-2" color="#c96f3c" metalness={1} roughness={0.3} bumpMap={coinFace()} bumpScale={2} />
      </mesh>
    </group>
  );
};

/* ---------- crumbs: the macro world's boulders ---------- */
export const Crumbs: React.FC<{ center: V3; spread: number; size: number }> = ({ center, spread, size }) => {
  const items = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 9 }).map(() => ({
      p: [center[0] + (r() - 0.5) * spread * 2, 0, center[2] + (r() - 0.3) * spread] as V3,
      s: [0.6 + r(), 0.5 + r() * 0.6, 0.6 + r()] as V3,
      k: 0.4 + r() * 0.8,
      rot: r() * 6,
      c: r() > 0.5 ? "#d9a35a" : "#e8c27e",
    }));
  }, [center, spread]);
  return (
    <>
      {items.map((it, i) => (
        <mesh key={i} position={[it.p[0], size * it.k * it.s[1] * 0.5, it.p[2]]} rotation={[it.rot, it.rot * 2, 0]} scale={it.s.map((v) => v * size * it.k) as V3} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.5, 1]} />
          <meshStandardMaterial color={it.c} roughness={0.9} />
        </mesh>
      ))}
    </>
  );
};

/* ---------- falling snow flecks around Pip during the freeze ---------- */
const flake = () =>
  canvasTex("flake", 64, 64, (g) => {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.5, "rgba(230,245,255,0.7)");
    grad.addColorStop(1, "rgba(230,245,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  });
export const Snow: React.FC<{ t: number; center: V3; size: number; amount: number }> = ({ t, center, size, amount }) => {
  const flakes = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: 70 }).map(() => ({ x: r() - 0.5, z: r() - 0.5, y: r(), sp: 0.08 + r() * 0.1, sw: r() * 6, s: 0.5 + r() }));
  }, []);
  if (amount <= 0.01) return null;
  return (
    <>
      {flakes.map((f, i) => {
        const y = (((f.y - t * f.sp) % 1) + 1) % 1;
        return (
          <sprite key={i} position={[center[0] + f.x * size * 3 + Math.sin(t * 1.3 + f.sw) * size * 0.05, y * size * 2, center[2] + f.z * size * 1.5 + size * 0.3]} scale={size * 0.035 * f.s}>
            <spriteMaterial map={flake()} transparent opacity={amount * 0.9} depthWrite={false} />
          </sprite>
        );
      })}
    </>
  );
};
