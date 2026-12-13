import * as THREE from "three";
import { Glow, V3 } from "../alone/world";

export type { V3 };

/* ---------- a paper coffee cup (the other invisible person's) ---------- */
const cupMat = new THREE.MeshStandardMaterial({ color: "#f4efe6", roughness: 0.6 });
const sleeveMat = new THREE.MeshStandardMaterial({ color: "#b07a4a", roughness: 0.8 });
const lidMat = new THREE.MeshStandardMaterial({ color: "#2b211b", roughness: 0.45 });
const HOT = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
export const Cup: React.FC<{ position: V3; tilt?: number; heat?: boolean; t: number }> = ({ position, tilt = 0, heat, t }) => (
  <group position={position} rotation={[0, 0, tilt]}>
    <mesh material={heat ? HOT : cupMat} castShadow>
      <cylinderGeometry args={[0.065, 0.05, 0.17, 20]} />
    </mesh>
    {!heat && (
      <mesh material={sleeveMat} position={[0, -0.005, 0]}>
        <cylinderGeometry args={[0.064, 0.058, 0.07, 20]} />
      </mesh>
    )}
    <mesh material={heat ? HOT : lidMat} position={[0, 0.092, 0]}>
      <cylinderGeometry args={[0.068, 0.068, 0.02, 20]} />
    </mesh>
    {heat ? (
      <Glow position={[0, 0.02, 0]} size={0.55} color="#ffffff" opacity={0.7} />
    ) : (
      [0, 1].map((i) => {
        const k = (t * 0.6 + i * 0.5) % 1;
        return <Glow key={i} position={[0.01 * Math.sin(t * 3 + i), 0.14 + k * 0.22, 0]} size={0.09 + k * 0.08} color="#ffffff" opacity={0.25 * (1 - k)} />;
      })
    )}
  </group>
);

/* ---------- ice cream ---------- */
const coneMat = new THREE.MeshStandardMaterial({ color: "#d9a35a", roughness: 0.8 });
const scoopMat = new THREE.MeshPhysicalMaterial({ color: "#ff8fb8", roughness: 0.5, clearcoat: 0.3 });
export const IceCream: React.FC = () => (
  <group>
    <mesh material={coneMat} rotation={[Math.PI, 0, 0]} position={[0, -0.06, 0]}>
      <coneGeometry args={[0.07, 0.2, 16]} />
    </mesh>
    <mesh material={scoopMat} position={[0, 0.06, 0]} scale={[0.085, 0.08, 0.085]}>
      <sphereGeometry args={[1, 20, 14]} />
    </mesh>
  </group>
);
/** dropped ice cream: falls from `from`, then splats on the pavement */
export const IceCreamDrop: React.FC<{ from: V3; k: number; splat: number }> = ({ from, k, splat }) => {
  const y = lerpN(from[1], 0.06, k * k);
  if (splat <= 0)
    return (
      <group position={[from[0], y, from[2]]} rotation={[k * 2.5, 0, k * 1.5]}>
        <IceCream />
      </group>
    );
  return (
    <group position={[from[0], 0, from[2]]}>
      <mesh material={scoopMat} position={[0, 0.01, 0]} scale={[0.16 * splat + 0.05, 0.02, 0.13 * splat + 0.05]}>
        <sphereGeometry args={[1, 20, 10]} />
      </mesh>
      <mesh material={coneMat} position={[0.1, 0.04, 0.02]} rotation={[0, 0.4, Math.PI / 2 - 0.15]}>
        <coneGeometry args={[0.07, 0.2, 16]} />
      </mesh>
    </group>
  );
};
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;

/* ---------- a lamppost that can wobble ---------- */
const iron = new THREE.MeshStandardMaterial({ color: "#3a3f47", roughness: 0.5, metalness: 0.4 });
export const Lamppost: React.FC<{ position: V3; wobble: number }> = ({ position, wobble }) => (
  <group position={position} rotation={[0, 0, wobble]}>
    <mesh material={iron} position={[0, 2.1, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.07, 4.2, 10]} />
    </mesh>
    <mesh material={iron} position={[0, 0.15, 0]} castShadow>
      <cylinderGeometry args={[0.1, 0.12, 0.3, 12]} />
    </mesh>
    <mesh material={iron} position={[0, 4.15, -0.35]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.035, 0.035, 0.7, 8]} />
    </mesh>
    <mesh position={[0, 4.08, -0.68]}>
      <boxGeometry args={[0.36, 0.1, 0.22]} />
      <meshStandardMaterial color="#2b2f35" roughness={0.5} />
    </mesh>
  </group>
);

/* ---------- wet footprints ---------- */
const printMat = new THREE.MeshStandardMaterial({ color: "#3a4350", roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.75, depthWrite: false });
export const Footprints: React.FC<{ prints: { p: V3; rot: number; o: number }[] }> = ({ prints }) => (
  <>
    {prints.map((f, i) =>
      f.o > 0.01 ? (
        <group key={i} position={f.p} rotation={[-Math.PI / 2, 0, f.rot]}>
          <mesh material={printMat} scale={[0.055 * f.o, 0.09 * f.o, 1]} position={[0, 0.03, 0]}>
            <circleGeometry args={[1, 20]} />
          </mesh>
          <mesh material={printMat} scale={[0.045 * f.o, 0.045 * f.o, 1]} position={[0, -0.075, 0]}>
            <circleGeometry args={[1, 16]} />
          </mesh>
        </group>
      ) : null,
    )}
  </>
);
export const Puddle: React.FC<{ position: V3 }> = ({ position }) => (
  <mesh position={position} rotation={[-Math.PI / 2, 0, 0.4]} scale={[0.55, 0.35, 1]}>
    <circleGeometry args={[1, 32]} />
    <meshPhysicalMaterial color="#56627a" roughness={0.05} metalness={0.3} clearcoat={1} transparent opacity={0.85} />
  </mesh>
);

/* ---------- loose gloves and sneakers (Pip's kit, off the body) ---------- */
const glove = new THREE.MeshPhysicalMaterial({ color: "#f4f1ea", roughness: 0.85, sheen: 1, sheenColor: new THREE.Color("#ffffff"), sheenRoughness: 0.8 });
const shoe = new THREE.MeshPhysicalMaterial({ color: "#ff1838", roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 });
const sole = new THREE.MeshStandardMaterial({ color: "#f2efe8", roughness: 0.8 });
const ball = new THREE.SphereGeometry(1, 32, 24);
/** sizes in world units for a Pip of height 1.2 (Pip scale S = 1.2 / 1.44) */
const S = 1.2 / 1.44;
export const LooseGlove: React.FC<{ position: V3; rot: V3 }> = ({ position, rot }) => (
  <group position={position} rotation={rot} scale={S}>
    <mesh geometry={ball} material={glove} scale={[0.095, 0.105, 0.085]} castShadow />
    <mesh geometry={ball} material={glove} position={[0.06, 0.03, 0.04]} scale={[0.035, 0.05, 0.035]} castShadow />
    <mesh material={glove} position={[0, -0.09, 0]} scale={[0.07, 0.03, 0.07]}>
      <cylinderGeometry args={[1, 0.9, 1, 16]} />
    </mesh>
  </group>
);
export const LooseShoe: React.FC<{ position: V3; rot: V3 }> = ({ position, rot }) => (
  <group position={position} rotation={rot} scale={S}>
    <mesh geometry={ball} material={shoe} scale={[0.115, 0.08, 0.18]} castShadow />
    <mesh geometry={ball} material={sole} position={[0, -0.045, 0]} scale={[0.122, 0.035, 0.188]} castShadow />
    <mesh geometry={ball} material={sole} position={[0, 0.0, 0.14]} scale={[0.07, 0.04, 0.05]} />
  </group>
);

/* ---------- the "poof" when Pip vanishes ---------- */
export const Poof: React.FC<{ at: V3; k: number }> = ({ at, k }) => {
  if (k <= 0 || k >= 1) return null;
  return (
    <>
      {Array.from({ length: 16 }).map((_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const e = 0.15 + ((i * 37) % 10) / 20;
        const r = 0.15 + k * (0.55 + e * 0.4);
        return <Glow key={i} position={[at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r * 0.9, at[2] + 0.1]} size={0.18 * (1 - k) + 0.04} color={i % 3 ? "#fff4c2" : "#9fe0ff"} opacity={1 - k} />;
      })}
      <Glow position={[at[0], at[1], at[2] + 0.1]} size={1.6 * (1 - k)} color="#ffffff" opacity={0.8 * (1 - k)} />
    </>
  );
};
