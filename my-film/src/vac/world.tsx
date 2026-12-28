import { useMemo } from "react";
import * as THREE from "three";
import { V3, hash } from "../kit";

/* ======================= outside the station =======================
 * Pip scale. The near module's axis runs along x at y=HULL_Y, z=HULL_Z; its front skin is at z=HATCH_Z.
 * The hatch is a round door on that front skin, hinged on its left edge. Earth fills the bottom of frame. */
export const HULL_Y = 0.6;
export const HULL_R = 1.6;
export const HULL_Z = -2.2;
export const HATCH_Z = HULL_Z + HULL_R;
export const HATCH_R = 0.5;
export const HATCH_AT: V3 = [0, HULL_Y, HATCH_Z];

const hullMat = new THREE.MeshStandardMaterial({ color: "#e9ecef", roughness: 0.55, metalness: 0.15 });
const seamMat = new THREE.MeshStandardMaterial({ color: "#8a929c", roughness: 0.6, metalness: 0.4 });
const darkMat = new THREE.MeshStandardMaterial({ color: "#2b3138", roughness: 0.5, metalness: 0.5 });
const glowMat = new THREE.MeshBasicMaterial({ color: "#ffd9a0", toneMapped: false });
const railMat = new THREE.MeshStandardMaterial({ color: "#f2c230", roughness: 0.4, metalness: 0.2 });

export const SpaceLights: React.FC<{ inside?: boolean }> = ({ inside = false }) =>
  inside ? (
    <>
      <color attach="background" args={["#000"]} />
      <ambientLight intensity={0.55} color="#dfe8ff" />
      <hemisphereLight args={["#ffffff", "#6b7380", 0.6]} />
      <pointLight position={[0, 1.9, 0.4]} intensity={3} distance={6} color="#fff4e0" />
      <directionalLight position={[2, 3, 3]} intensity={0.8} />
    </>
  ) : (
    <>
      <color attach="background" args={["#000"]} />
      <ambientLight intensity={0.12} color="#9fb4ff" />
      <hemisphereLight args={["#202838", "#3a6fb0", 0.55]} />
      <directionalLight position={[3, 4, -6]} intensity={3.2} color="#fff6e8" />
      <directionalLight position={[2, 1, 4]} intensity={0.9} color="#cfe0ff" />
    </>
  );

/** the near module: a big white cylinder with seams, handrails and a round hatch */
export const Module: React.FC<{ open: number }> = ({ open }) => (
  <group>
    <mesh position={[0, HULL_Y, HULL_Z]} rotation={[0, 0, Math.PI / 2]} material={hullMat}>
      <cylinderGeometry args={[HULL_R, HULL_R, 14, 64]} />
    </mesh>
    {[-4.2, -2.6, 2.6, 4.2].map((x) => (
      <mesh key={x} position={[x, HULL_Y, HULL_Z]} rotation={[0, Math.PI / 2, 0]} material={seamMat}>
        <torusGeometry args={[HULL_R + 0.005, 0.025, 8, 64]} />
      </mesh>
    ))}
    {/* handrails either side of the hatch */}
    {[-0.85, 0.85].map((x) => (
      <group key={x} position={[x, HULL_Y, HATCH_Z + 0.08]}>
        <mesh material={railMat}>
          <boxGeometry args={[0.05, 0.9, 0.05]} />
        </mesh>
        {[-0.42, 0.42].map((y) => (
          <mesh key={y} position={[0, y, -0.05]} material={railMat}>
            <boxGeometry args={[0.05, 0.05, 0.12]} />
          </mesh>
        ))}
      </group>
    ))}
    {/* the hatch: rim, lit interior, hinged door */}
    <group position={HATCH_AT}>
      <mesh position={[0, 0, 0.02]} material={seamMat}>
        <torusGeometry args={[HATCH_R, 0.06, 12, 48]} />
      </mesh>
      <mesh position={[0, 0, -0.01]} material={glowMat}>
        <circleGeometry args={[HATCH_R - 0.02, 48]} />
      </mesh>
      {open > 0.02 && <pointLight position={[0, 0, 0.4]} intensity={2.5 * open} distance={2.5} color="#ffd9a0" />}
      <group position={[-HATCH_R, 0, 0.06]} rotation={[0, -open * 1.9, 0]}>
        <group position={[HATCH_R, 0, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={hullMat}>
            <cylinderGeometry args={[HATCH_R - 0.01, HATCH_R - 0.01, 0.07, 48]} />
          </mesh>
          <mesh position={[0, 0, 0.04]} material={darkMat}>
            <circleGeometry args={[0.12, 32]} />
          </mesh>
          <mesh position={[0, 0, 0.05]} material={railMat}>
            <boxGeometry args={[0.36, 0.05, 0.05]} />
          </mesh>
        </group>
      </group>
    </group>
  </group>
);

/** a straight cable between two points */
export const Tether: React.FC<{ from: V3; to: V3; r?: number; color?: string }> = ({ from, to, r = 0.012, color = "#f2f2f2" }) => {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const len = a.distanceTo(b);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return (
    <mesh position={mid} quaternion={q}>
      <cylinderGeometry args={[r, r, len, 8]} />
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
  );
};

/** breath leaving the mouth: a puff of frozen vapour that spreads and fades */
export const Vapour: React.FC<{ at: V3; dir: V3; k: number }> = ({ at, dir, k }) => {
  if (k <= 0 || k >= 1.6) return null;
  return (
    <group position={at}>
      {Array.from({ length: 26 }).map((_, i) => {
        const s = hash(i) * 0.7 + 0.3;
        const d = k * (0.25 + 0.6 * s);
        const sp = 0.25 * k * (hash(i * 7) - 0.5);
        const p: V3 = [dir[0] * d + sp, dir[1] * d + 0.25 * k * (hash(i * 3) - 0.5), dir[2] * d + sp * 0.5];
        return (
          <mesh key={i} position={p} scale={0.02 + 0.06 * k * hash(i * 5)}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#eef6ff" roughness={1} transparent opacity={Math.max(0, 0.75 - 0.45 * k)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** saliva boiling: little bubbles that pop up out of the mouth */
export const Bubbles: React.FC<{ at: V3; t: number; on: number }> = ({ at, t, on }) => {
  if (on <= 0) return null;
  return (
    <group position={at}>
      {Array.from({ length: 22 }).map((_, i) => {
        const ph = (t * (0.9 + hash(i) * 0.8) + hash(i * 3)) % 1;
        const x = (hash(i * 5) - 0.5) * 0.1 + Math.sin(t * 6 + i) * 0.008;
        return (
          <mesh key={i} position={[x * (1 + ph), ph * 0.07, -ph * 0.16]} scale={(0.004 + 0.008 * hash(i * 9)) * on * (1 - ph * 0.5)}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#d8f0ff" roughness={0.05} metalness={0.1} transparent opacity={0.75} />
          </mesh>
        );
      })}
    </group>
  );
};

/** the inside of the airlock: a padded white tube with lights, rails and a porthole on Earth */
export const Airlock: React.FC<{ green: number }> = ({ green }) => {
  const earthTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    g.fillStyle = "#02040a";
    g.fillRect(0, 0, 256, 256);
    const gr = g.createRadialGradient(128, 420, 120, 128, 420, 300);
    gr.addColorStop(0, "#2f7de0");
    gr.addColorStop(0.75, "#5fb0ff");
    gr.addColorStop(0.82, "#bfe2ff");
    gr.addColorStop(0.86, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = "rgba(255,255,255,0.8)";
      g.fillRect(hash(i) * 256, hash(i * 3) * 120, 1.5, 1.5);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <group>
      <mesh position={[0, 1.0, -0.4]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[1.45, 1.45, 6, 48, 1, true]} />
        <meshStandardMaterial color="#dde2e8" roughness={0.8} side={THREE.BackSide} />
      </mesh>
      {/* padded panels */}
      {[-1.6, -0.8, 0, 0.8, 1.6].map((x) => (
        <mesh key={x} position={[x, 1.0, -0.4]} rotation={[0, Math.PI / 2, 0]} material={seamMat}>
          <torusGeometry args={[1.43, 0.02, 6, 48]} />
        </mesh>
      ))}
      {/* light strips */}
      {[-0.7, 0.7].map((z) => (
        <mesh key={z} position={[0, 2.28, -0.4 + z]} scale={[4, 0.03, 0.12]}>
          <boxGeometry />
          <meshBasicMaterial color="#fff6e6" toneMapped={false} />
        </mesh>
      ))}
      {/* porthole on the back wall */}
      <group position={[0.7, 1.15, -1.78]} rotation={[0.25, 0, 0]}>
        <mesh material={seamMat}>
          <torusGeometry args={[0.36, 0.05, 12, 40]} />
        </mesh>
        <mesh position={[0, 0, -0.01]}>
          <circleGeometry args={[0.34, 40]} />
          <meshBasicMaterial map={earthTex} toneMapped={false} />
        </mesh>
      </group>
      {/* rails + pressure lamp */}
      <mesh position={[-0.8, 1.2, -1.7]} material={railMat}>
        <boxGeometry args={[0.9, 0.05, 0.05]} />
      </mesh>
      <mesh position={[-0.8, 1.55, -1.72]}>
        <sphereGeometry args={[0.07, 16, 12]} />
        <meshBasicMaterial color={green > 0.5 ? "#3dff7a" : "#ff3b3b"} toneMapped={false} />
      </mesh>
      <pointLight position={[-0.8, 1.55, -1.5]} intensity={1.2} distance={1.5} color={green > 0.5 ? "#3dff7a" : "#ff3b3b"} />
    </group>
  );
};

/** a fishbowl space helmet (it covers the whole of Pip) */
export const Helmet: React.FC<{ position: V3; s?: number }> = ({ position, s = 1 }) => (
  <group position={position} scale={s}>
    <mesh>
      <sphereGeometry args={[0.46, 40, 28]} />
      <meshPhysicalMaterial color="#dff3ff" roughness={0.05} metalness={0} clearcoat={1} transparent opacity={0.22} depthWrite={false} />
    </mesh>
    <mesh position={[0.16, 0.2, 0.36]} scale={[0.09, 0.05, 0.02]}>
      <sphereGeometry args={[1, 12, 8]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.8} toneMapped={false} />
    </mesh>
    <mesh position={[0, -0.36, 0]} rotation={[Math.PI / 2, 0, 0]} material={seamMat}>
      <torusGeometry args={[0.29, 0.05, 12, 40]} />
    </mesh>
  </group>
);
