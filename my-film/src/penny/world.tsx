import { useMemo } from "react";
import * as THREE from "three";
import { drawTex } from "../core/world";
import { V3, hash } from "../kit";

/* ============================ coins ============================ */
const edgeTex = () => {
  const x = drawTex("pennyEdge", 64, 512, (g) => {
    for (let i = 0; i < 16; i++) {
      const y = i * 32;
      const grd = g.createLinearGradient(0, y, 0, y + 32);
      grd.addColorStop(0, "#8a4a22");
      grd.addColorStop(0.25, "#e0995a");
      grd.addColorStop(0.6, "#b86a35");
      grd.addColorStop(1, "#5e2f14");
      g.fillStyle = grd;
      g.fillRect(0, y, 64, 32);
      g.fillStyle = `rgba(255,220,170,${0.08 + 0.1 * hash(i)})`;
      g.fillRect(0, y + 6, 64, 3);
    }
  });
  x.wrapS = x.wrapT = THREE.RepeatWrapping;
  x.anisotropy = 8;
  return x;
};
const faceTex = () =>
  drawTex("pennyFace", 256, 256, (g) => {
    const r = g.createRadialGradient(110, 100, 10, 128, 128, 128);
    r.addColorStop(0, "#f2b77a");
    r.addColorStop(0.7, "#c47a40");
    r.addColorStop(1, "#7a3f1c");
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(90,40,10,0.7)";
    g.lineWidth = 8;
    g.beginPath();
    g.arc(128, 128, 112, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "rgba(90,40,10,0.85)";
    g.font = "900 120px Inter, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("1p", 128, 136);
  });
let EDGE: THREE.MeshStandardMaterial | null = null;
let FACE: THREE.MeshStandardMaterial | null = null;
const mats = () => {
  EDGE ??= new THREE.MeshStandardMaterial({ map: edgeTex(), roughness: 0.35, metalness: 0.75, color: "#ffffff" });
  FACE ??= new THREE.MeshStandardMaterial({ map: faceTex(), roughness: 0.3, metalness: 0.75 });
  return { edge: EDGE, face: FACE };
};
/** a stack of pennies `h` tall and `r` wide (coin lines scale with the width, as on a real stack) */
export const CoinStack: React.FC<{ position: V3; h: number; r: number; rotation?: V3; glow?: number }> = ({ position, h, r, rotation = [0, 0, 0], glow = 0 }) => {
  const { edge, face } = mats();
  const coins = h / (0.16 * r);
  edge.map!.repeat.set(3, Math.max(1, coins / 16));
  edge.emissive.set("#ff8a3d");
  edge.emissiveIntensity = glow;
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, h / 2, 0]} material={edge} castShadow>
        <cylinderGeometry args={[r, r, h, 48, 1, true]} />
      </mesh>
      <mesh position={[0, h + 0.0005 * r, 0]} rotation={[-Math.PI / 2, 0, 0]} material={face}>
        <circleGeometry args={[r, 48]} />
      </mesh>
    </group>
  );
};
/** one penny (Pip-local units when held) */
export const Penny: React.FC<{ position?: V3; r?: number; rotation?: V3 }> = ({ position = [0, 0, 0], r = 0.12, rotation = [Math.PI / 2, 0, 0] }) => {
  const { edge, face } = mats();
  return (
    <group position={position} rotation={rotation}>
      <mesh material={edge}>
        <cylinderGeometry args={[r, r, r * 0.16, 32]} />
      </mesh>
      <mesh position={[0, r * 0.081, 0]} rotation={[-Math.PI / 2, 0, 0]} material={face}>
        <circleGeometry args={[r, 32]} />
      </mesh>
      <mesh position={[0, -r * 0.081, 0]} rotation={[Math.PI / 2, 0, 0]} material={face}>
        <circleGeometry args={[r, 32]} />
      </mesh>
    </group>
  );
};

/* ============================ the million ============================ */
const noteTex = () =>
  drawTex("fifties", 128, 64, (g) => {
    g.fillStyle = "#c2384a";
    g.fillRect(0, 0, 128, 64);
    g.fillStyle = "#e46a78";
    g.fillRect(6, 6, 116, 52);
    g.fillStyle = "#ffffff";
    g.fillRect(54, 0, 20, 64);
    g.fillStyle = "#7a1626";
    g.font = "900 26px Inter, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("£50", 28, 33);
    g.fillText("£50", 100, 33);
  });
/** an open briefcase full of £50 bundles (Pip-local units, centred on the handle side) */
export const Briefcase: React.FC<{ open?: number }> = ({ open = 0.6 }) => {
  const bundle = useMemo(() => new THREE.MeshStandardMaterial({ map: noteTex(), roughness: 0.8 }), []);
  const leather = "#5a3418";
  const W = 0.62, D = 0.42, Hh = 0.14;
  return (
    <group rotation={[0.45, 0, 0]}>
      <mesh position={[0, -Hh / 2, 0]}>
        <boxGeometry args={[W, Hh, D]} />
        <meshStandardMaterial color={leather} roughness={0.55} />
      </mesh>
      {Array.from({ length: 4 }).map((_, i) =>
        Array.from({ length: 3 }).map((__, j) => (
          <mesh key={`${i}-${j}`} position={[(i - 1.5) * 0.145, 0.01, (j - 1) * 0.125]} material={bundle}>
            <boxGeometry args={[0.135, 0.05, 0.115]} />
          </mesh>
        )),
      )}
      {/* lid hinged at the back edge */}
      <group position={[0, 0, -D / 2]} rotation={[-open * 1.75, 0, 0]}>
        <mesh position={[0, 0.02, D / 2]}>
          <boxGeometry args={[W, 0.04, D]} />
          <meshStandardMaterial color={leather} roughness={0.55} />
        </mesh>
      </group>
      {[-0.18, 0.18].map((x) => (
        <mesh key={x} position={[x, -Hh / 2, D / 2 + 0.005]}>
          <boxGeometry args={[0.06, 0.04, 0.01]} />
          <meshStandardMaterial color="#d9b44a" metalness={1} roughness={0.25} />
        </mesh>
      ))}
    </group>
  );
};

/* ============================ space ============================ */
/** the ISS orbit as a dashed ring around a globe of radius R */
export const OrbitRing: React.FC<{ R: number; alt: number; tilt?: number; color?: string }> = ({ R, alt, tilt = 0.3, color = "#7fe0ff" }) => (
  <group rotation={[tilt, 0, 0]}>
    {Array.from({ length: 240 }).map((_, i) => {
      if (i % 2) return null;
      // only the arc over the top of the globe (a = -pi/2 ends up overhead)
      const a = -Math.PI / 2 + (i / 240 - 0.5) * 0.9;
      const r = R + alt;
      return (
        <mesh key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r]} rotation={[0, -a, 0]}>
          <boxGeometry args={[0.025, 0.025, r * 0.0032]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      );
    })}
  </group>
);
