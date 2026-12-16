import { useMemo } from "react";
import * as THREE from "three";
import { SunGlow, drawTex } from "../core/world";
import { V3, hash } from "../kit";
import { moonTex } from "../moon/world";

const sphere = new THREE.SphereGeometry(1, 64, 48);

/* ============================ space ============================ */
/** the Sun: a hot emissive ball plus its glow; `on` 1 = shining, 0 = gone */
export const SpaceSun: React.FC<{ position: V3; r: number; on: number; t: number }> = ({ position, r, on, t }) => {
  if (on <= 0.001) return null;
  return (
    <group position={position} scale={on}>
      <mesh geometry={sphere} scale={r} rotation={[0, t * 0.2, 0]}>
        <meshBasicMaterial color="#fff0b0" toneMapped={false} />
      </mesh>
      <SunGlow position={[0, 0, 0]} size={r * 7} />
    </group>
  );
};

const ringTex = () =>
  drawTex("lightRing", 512, 512, (g) => {
    const gr = g.createRadialGradient(256, 256, 180, 256, 256, 256);
    gr.addColorStop(0, "rgba(255,230,150,0)");
    gr.addColorStop(0.72, "rgba(255,240,190,0.15)");
    gr.addColorStop(0.9, "rgba(255,250,225,1)");
    gr.addColorStop(1, "rgba(255,230,150,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
  });
/** the last sunlight: an expanding bright shell, drawn as a camera-facing ring */
export const LightRing: React.FC<{ center: V3; r: number; op?: number }> = ({ center, r, op = 1 }) => (
  <sprite position={center} scale={[r * 2, r * 2, 1]}>
    <spriteMaterial map={ringTex()} transparent opacity={op} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
  </sprite>
);

/** Earth's orbit (a thin glowing loop) */
export const OrbitRing: React.FC<{ r: number; op: number; color?: string }> = ({ r, op, color = "#8fb8ff" }) => (
  <mesh rotation={[Math.PI / 2, 0, 0]}>
    <torusGeometry args={[r, r * 0.004, 8, 256]} />
    <meshBasicMaterial color={color} transparent opacity={op} toneMapped={false} />
  </mesh>
);

/** a straight dashed path from `a` to `b` */
export const Dashes: React.FC<{ a: V3; b: V3; n: number; w: number; op: number; color?: string }> = ({ a, b, n, w, op, color = "#ffd23f" }) => {
  const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = dir.length();
  const yaw = Math.atan2(dir.x, dir.z);
  return (
    <group position={a} rotation={[0, yaw, 0]}>
      {Array.from({ length: n }).map((_, i) => (
        <mesh key={i} position={[0, 0, ((i + 0.5) / n) * len]}>
          <boxGeometry args={[w, w * 0.3, (len / n) * 0.55]} />
          <meshBasicMaterial color={color} transparent opacity={op} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/* ============================ the sky Moon ============================ */
/** a Moon in the sky that can switch off (lit 1 -> 0 dark silhouette) */
export const DarkableMoon: React.FC<{ position: V3; r: number; lit: number }> = ({ position, r, lit }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: moonTex(), toneMapped: false, fog: false }), []);
  mat.color.setRGB(0.04 + 1.05 * lit, 0.045 + 1.03 * lit, 0.06 + lit);
  return (
    <group position={position}>
      <mesh geometry={sphere} material={mat} scale={r} rotation={[0.3, 1.1, 0]} />
      {lit > 0.02 && (
        <sprite scale={[r * 4, r * 4, 1]}>
          <spriteMaterial map={glowTex()} transparent opacity={0.35 * lit} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
        </sprite>
      )}
    </group>
  );
};
const glowTex = () =>
  drawTex("moonHalo", 256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 30, 128, 128, 128);
    gr.addColorStop(0, "rgba(220,230,255,0.9)");
    gr.addColorStop(0.4, "rgba(180,200,255,0.25)");
    gr.addColorStop(1, "rgba(180,200,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
  });

/* ============================ frost ============================ */
const frostTex = () => {
  const x = drawTex("frostGround", 1024, 1024, (g) => {
    g.fillStyle = "rgba(235,245,255,0.55)";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 9000; i++) {
      const a = hash(i * 1.3) * 1024;
      const b = hash(i * 2.7 + 4) * 1024;
      g.fillStyle = `rgba(255,255,255,${0.3 + 0.7 * hash(i * 5.1)})`;
      g.fillRect(a, b, 2 + 3 * hash(i), 2 + 3 * hash(i * 9));
    }
  });
  x.wrapS = x.wrapT = THREE.RepeatWrapping;
  x.repeat.set(40, 40);
  return x;
};
/** a white rime layer over the lawn, `amt` 0..1 */
export const Frost: React.FC<{ amt: number; size?: number }> = ({ amt, size = 300 }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: frostTex(), transparent: true, roughness: 0.6, color: "#eef6ff", depthWrite: false }), []);
  mat.opacity = Math.min(1, amt);
  if (amt <= 0.01) return null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} material={mat} renderOrder={1}>
      <planeGeometry args={[size, size]} />
    </mesh>
  );
};

/** icicle-ish ice crust on a character: a glassy shell */
export const IceShell: React.FC<{ position: V3; s: number; amt: number }> = ({ position, s, amt }) => {
  if (amt <= 0.01) return null;
  return (
    <mesh position={position} scale={[s * 0.6, s * 0.72, s * 0.6]}>
      <sphereGeometry args={[1, 32, 24]} />
      <meshPhysicalMaterial color="#d8f0ff" transparent opacity={0.22 * amt} roughness={0.05} clearcoat={1} transmission={0} depthWrite={false} />
    </mesh>
  );
};

/* ============================ deep sea vent ============================ */
const ventRock = new THREE.MeshStandardMaterial({ color: "#1c1a1a", roughness: 0.95 });
const wormTube = new THREE.MeshStandardMaterial({ color: "#eae4d6", roughness: 0.6 });
const wormPlume = new THREE.MeshStandardMaterial({ color: "#e0202a", roughness: 0.5, emissive: "#5a0008", emissiveIntensity: 0.4 });
const smokeTex = () =>
  drawTex("ventSmoke", 256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, "rgba(70,66,64,0.9)");
    gr.addColorStop(0.6, "rgba(60,56,54,0.4)");
    gr.addColorStop(1, "rgba(20,18,18,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
  });

/** a black-smoker chimney with its plume and a garden of giant tube worms */
export const Vent: React.FC<{ position: V3; h: number; t: number; seed?: number; worms?: number }> = ({ position, h, t, seed = 1, worms = 26 }) => (
  <group position={position}>
    {[0, 1, 2, 3, 4].map((i) => {
      const y = (i / 5) * h;
      const r = 0.55 * (1 - i / 6.5) + 0.06 * Math.sin(i * 3 + seed);
      return (
        <mesh key={i} material={ventRock} position={[0.05 * Math.sin(i * 2 + seed), y + h / 10, 0.05 * Math.cos(i * 1.3)]} scale={[r, h / 5 + 0.05, r * 0.9]}>
          <cylinderGeometry args={[0.85, 1, 1, 12]} />
        </mesh>
      );
    })}
    {/* the hot mouth */}
    <mesh position={[0, h + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.2, 20]} />
      <meshBasicMaterial color="#ff8a2a" toneMapped={false} />
    </mesh>
    <pointLight position={[0, h + 0.3, 0.3]} color="#ff7a30" intensity={3} distance={4} decay={2} />
    {/* black smoke billowing up */}
    {Array.from({ length: 16 }).map((_, i) => {
      const life = (hash(i * 3.1 + seed) + t * 0.35) % 1;
      const y = h + life * 3.2;
      const s = 0.3 + life * 1.4;
      return (
        <sprite key={i} position={[Math.sin(i * 1.7 + t) * 0.15 * life, y, Math.cos(i * 2.3) * 0.15 * life]} scale={[s, s, 1]}>
          <spriteMaterial map={smokeTex()} transparent opacity={0.85 * (1 - life)} depthWrite={false} />
        </sprite>
      );
    })}
    {/* giant tube worms: white tubes, feathery red plumes */}
    {Array.from({ length: worms }).map((_, i) => {
      const a = hash(i * 7.7 + seed) * Math.PI * 2;
      const d = 0.55 + 0.8 * hash(i * 1.9 + seed);
      const len = 0.3 + 0.4 * hash(i * 4.4);
      const sway = 0.1 * Math.sin(t * 1.4 + i);
      return (
        <group key={i} position={[Math.cos(a) * d, 0, Math.sin(a) * d]} rotation={[sway, 0, 0.12 * Math.cos(a) + sway * 0.5]}>
          <mesh material={wormTube} position={[0, len / 2, 0]}>
            <cylinderGeometry args={[0.045, 0.055, len, 10]} />
          </mesh>
          {[0, 1, 2, 3, 4].map((j) => (
            <mesh key={j} material={wormPlume} position={[0, len + 0.07, 0]} rotation={[0.35 * Math.cos((j / 5) * Math.PI * 2 + t), (j / 5) * Math.PI * 2, 0.35 * Math.sin((j / 5) * Math.PI * 2)]} scale={[0.02, 0.09 + 0.01 * Math.sin(t * 3 + i + j), 0.045]}>
              <sphereGeometry args={[1, 8, 6]} />
            </mesh>
          ))}
        </group>
      );
    })}
  </group>
);

/** dark rocky sea floor */
export const SeaFloor: React.FC = () => (
  <mesh rotation={[-Math.PI / 2, 0, 0]}>
    <planeGeometry args={[200, 200, 1, 1]} />
    <meshStandardMaterial color="#3a3830" roughness={1} />
  </mesh>
);

/** drifting "marine snow" specks */
export const MarineSnow: React.FC<{ t: number; center: V3 }> = ({ t, center }) => (
  <>
    {Array.from({ length: 80 }).map((_, i) => {
      const y = (((hash(i * 3.3) - t * 0.03 * (0.5 + hash(i))) % 1) + 1) % 1;
      return (
        <mesh key={i} position={[center[0] + (hash(i) - 0.5) * 8, center[1] + (y - 0.4) * 5, center[2] + (hash(i * 9.1) - 0.5) * 6]}>
          <sphereGeometry args={[0.012, 4, 3]} />
          <meshBasicMaterial color="#c8d8e0" transparent opacity={0.6} />
        </mesh>
      );
    })}
  </>
);

const fishBody = new THREE.MeshStandardMaterial({ color: "#9fb4c0", roughness: 0.4, metalness: 0.3 });
const fishEye = new THREE.MeshBasicMaterial({ color: "#111" });
/** a small deep-sea fish swimming along +x, with a glowing lure */
export const SwimFish: React.FC<{ position: V3; t: number; seed: number; s?: number }> = ({ position, t, seed, s = 1 }) => {
  const wag = Math.sin(t * 9 + seed * 2) * 0.35;
  return (
    <group position={position} scale={s} rotation={[0, 0.15 * Math.sin(t + seed), 0]}>
      <mesh material={fishBody} scale={[0.16, 0.07, 0.045]}>
        <sphereGeometry args={[1, 16, 12]} />
      </mesh>
      <group position={[-0.15, 0, 0]} rotation={[0, wag, 0]}>
        <mesh material={fishBody} position={[-0.05, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.07, 0.08, 0.012]}>
          <coneGeometry args={[1, 1, 3]} />
        </mesh>
      </group>
      <mesh material={fishEye} position={[0.11, 0.02, 0.035]} scale={0.012}>
        <sphereGeometry args={[1, 8, 6]} />
      </mesh>
      <mesh material={fishEye} position={[0.11, 0.02, -0.035]} scale={0.012}>
        <sphereGeometry args={[1, 8, 6]} />
      </mesh>
      <mesh position={[0.2, 0.1, 0]} scale={0.018}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial color="#8ff6ff" toneMapped={false} />
      </mesh>
    </group>
  );
};
