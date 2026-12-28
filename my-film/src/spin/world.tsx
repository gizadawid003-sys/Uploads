import { useMemo } from "react";
import * as THREE from "three";
import { drawTex } from "../core/world";
import { fbm3 } from "../hop/textures";
import { Tree } from "../hop/props";
import { rng } from "../hop/materials";
import { V3 } from "../kit";

/* ============================ beach ============================ */
export const SAND_Y = (x: number, z: number) => 0.18 * fbm3(x * 0.06, z * 0.06, 3, 3) + Math.max(0, z) * 0.015;
export const BED_SLOPE = 0.015;
export const bedY = (z: number) => -BED_SLOPE * Math.max(0, -z - 2) + 0.08 * fbm3(z * 0.05, 1.3, 2, 2);

const sandMat = new THREE.MeshStandardMaterial({ color: "#d6bc8a", roughness: 1 });
export const Sand: React.FC<{ frost: number; tint?: string }> = ({ frost, tint }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(600, 300, 240, 120);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, 148);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, SAND_Y(pos.getX(i), pos.getZ(i)));
    g.computeVertexNormals();
    return g;
  }, []);
  sandMat.color.set(tint ?? "#d6bc8a").lerp(new THREE.Color("#dfe8f4"), frost);
  return <mesh geometry={geo} material={sandMat} receiveShadow />;
};
const bedMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
export const Seabed: React.FC<{ frost: number }> = ({ frost }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(3000, 1400, 300, 280);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, -702);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const n = fbm3(x * 0.02, z * 0.02, 5, 3);
      pos.setY(i, bedY(z) + 0.5 * n * Math.min(1, -z / 30));
      const wet = Math.min(1, -z / 60);
      const c = new THREE.Color("#c2a978").lerp(new THREE.Color("#7d6c50"), wet * 0.7).offsetHSL(0, 0, n * 0.12);
      if (fbm3(x * 0.05, z * 0.05, 9, 2) > 0.25) c.lerp(new THREE.Color("#4e5a3a"), 0.5); // dried weed
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  bedMat.color.set("#ffffff").lerp(new THREE.Color("#e6eefa"), frost * 0.8);
  return <mesh geometry={geo} material={bedMat} receiveShadow />;
};
const seaN = () =>
  drawTex("spinSeaN", 256, 256, (g) => {
    const id = g.createImageData(256, 256);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const A = (x / 256) * Math.PI * 2;
        const B = (y / 256) * Math.PI * 2;
        const h = (a: number, b: number) => fbm3(Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4 + Math.cos(b) * 1.4, Math.sin(b) * 1.4, 4);
        const e = 0.03;
        const dx = (h(A + e, B) - h(A - e, B)) * 9;
        const dy = (h(A, B + e) - h(A, B - e)) * 9;
        const n = new THREE.Vector3(-dx, -dy, 1).normalize();
        const i = (y * 256 + x) * 4;
        id.data[i] = (n.x * 0.5 + 0.5) * 255;
        id.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
        id.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
        id.data[i + 3] = 255;
      }
    g.putImageData(id, 0, 0);
  });
const seaMat = new THREE.MeshPhysicalMaterial({ color: "#1f8ea8", roughness: 0.22, clearcoat: 0.5, clearcoatRoughness: 0.15, envMapIntensity: 0.45, transparent: true, opacity: 0.95 });
const foamMat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.6, depthWrite: false });
/** Sea surface at height `level`; it meets the sloping seabed, so lowering it moves the shoreline out. */
export const Sea: React.FC<{ t: number; level: number; rush: number; tint?: string }> = ({ t, level, rush, tint = "#1f8ea8" }) => {
  if (!seaMat.normalMap) {
    const n = seaN();
    n.wrapS = n.wrapT = THREE.RepeatWrapping;
    n.repeat.set(80, 40);
    seaMat.normalMap = n;
    seaMat.normalScale = new THREE.Vector2(0.45, 0.45);
    seaMat.needsUpdate = true;
  }
  seaMat.color.set(tint);
  seaMat.normalMap!.offset.set(t * 0.012 + rush * t * 0.5, t * 0.006);
  const shore = -Math.max(2, -level / BED_SLOPE + 2);
  const wash = Math.sin(t * 1.1) * 0.6;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, level, -1200]} material={seaMat} receiveShadow>
        <planeGeometry args={[4000, 2400]} />
      </mesh>
      {level > -10 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, level + 0.02, shore - 0.6 + wash]} material={foamMat}>
          <planeGeometry args={[4000, 0.9 + Math.max(0, wash)]} />
        </mesh>
      )}
    </group>
  );
};

/* ============================ props ============================ */
const white = new THREE.MeshStandardMaterial({ color: "#f3efe6", roughness: 0.6 });
const red = new THREE.MeshStandardMaterial({ color: "#e0412f", roughness: 0.55 });
const wood = new THREE.MeshStandardMaterial({ color: "#a77a4c", roughness: 0.85 });
const dark = new THREE.MeshStandardMaterial({ color: "#222", roughness: 0.5 });
const clockFace = () =>
  drawTex("spinClock", 256, 256, (g) => {
    g.fillStyle = "#fbf7ee";
    g.beginPath();
    g.arc(128, 128, 120, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#2b2b2b";
    g.lineWidth = 10;
    g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.lineWidth = i % 3 === 0 ? 9 : 4;
      g.beginPath();
      g.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96);
      g.lineTo(128 + Math.sin(a) * 110, 128 - Math.cos(a) * 110);
      g.stroke();
    }
  });
/** Lifeguard tower with a clock. hours: 0..12 dial position. */
export const Tower: React.FC<{ position: V3; hours: number }> = ({ position, hours }) => {
  const face = useMemo(() => new THREE.MeshBasicMaterial({ map: clockFace(), toneMapped: false }), []);
  const ha = -(hours / 12) * Math.PI * 2;
  const ma = -((hours * 12) % 12) / 12 * Math.PI * 2;
  return (
    <group position={position}>
      {[-0.8, 0.8].map((x) =>
        [-0.8, 0.8].map((z) => (
          <mesh key={`${x}${z}`} material={white} position={[x, 1.3, z]} rotation={[z * 0.12, 0, -x * 0.12]} castShadow>
            <boxGeometry args={[0.12, 2.7, 0.12]} />
          </mesh>
        )),
      )}
      <mesh material={wood} position={[0, 2.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 0.12, 2.0]} />
      </mesh>
      <mesh material={white} position={[0, 3.35, -0.2]} castShadow>
        <boxGeometry args={[1.7, 1.4, 1.4]} />
      </mesh>
      <mesh material={red} position={[0, 4.25, -0.2]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.45, 0.7, 4]} />
      </mesh>
      <mesh material={red} position={[0, 3.35, 0.51]}>
        <boxGeometry args={[1.72, 0.3, 0.02]} />
      </mesh>
      <group position={[0, 3.45, 0.53]}>
        <mesh material={face}>
          <circleGeometry args={[0.42, 40]} />
        </mesh>
        <group position={[0, 0, 0.02]} rotation={[0, 0, ha]}>
          <mesh material={dark} position={[0, 0.1, 0]}>
            <boxGeometry args={[0.045, 0.22, 0.01]} />
          </mesh>
        </group>
        <group position={[0, 0, 0.03]} rotation={[0, 0, ma]}>
          <mesh position={[0, 0.15, 0]}>
            <boxGeometry args={[0.025, 0.32, 0.01]} />
            <meshStandardMaterial color="#c22" />
          </mesh>
        </group>
      </group>
    </group>
  );
};
export const Umbrella: React.FC<{ position: V3; tip?: number; spin?: number }> = ({ position, tip = 0, spin = 0 }) => {
  const canopy = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: drawTex("spinUmb", 256, 32, (g) => {
          for (let i = 0; i < 8; i++) {
            g.fillStyle = i % 2 ? "#f6f1e6" : "#e8503a";
            g.fillRect(i * 32, 0, 32, 32);
          }
        }),
        roughness: 0.7,
        side: THREE.DoubleSide,
      }),
    [],
  );
  return (
    <group position={position} rotation={[tip * 0.3, spin, -tip]}>
      <mesh material={white} position={[0, 1.15, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 2.3, 8]} />
      </mesh>
      <mesh material={canopy} position={[0, 2.25, 0]} castShadow>
        <coneGeometry args={[1.35, 0.45, 16, 1, true]} />
      </mesh>
    </group>
  );
};
export const DeckChair: React.FC<{ position: V3; rot?: number }> = ({ position, rot = 0 }) => (
  <group position={position} rotation={[0, rot, 0]}>
    <mesh material={wood} position={[0, 0.28, 0.1]} rotation={[-0.15, 0, 0]} castShadow>
      <boxGeometry args={[0.65, 0.05, 1.2]} />
    </mesh>
    <mesh material={red} position={[0, 0.65, -0.55]} rotation={[-1.05, 0, 0]} castShadow>
      <boxGeometry args={[0.62, 0.04, 0.9]} />
    </mesh>
    {[-0.3, 0.3].map((x) => (
      <mesh key={x} material={wood} position={[x, 0.15, 0.3]} castShadow>
        <boxGeometry args={[0.04, 0.3, 0.04]} />
      </mesh>
    ))}
  </group>
);
const shell = new THREE.MeshStandardMaterial({ color: "#6a4524", roughness: 0.9 });
const straw = new THREE.MeshStandardMaterial({ color: "#ff5fa2", roughness: 0.4 });
export const Coconut: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <group scale={s}>
    <mesh material={shell} castShadow>
      <sphereGeometry args={[0.13, 20, 14]} />
    </mesh>
    <mesh material={white} position={[0, 0.115, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.07, 16]} />
    </mesh>
    <mesh material={straw} position={[0.03, 0.2, 0]} rotation={[0, 0, -0.35]}>
      <cylinderGeometry args={[0.008, 0.008, 0.22, 6]} />
    </mesh>
    <mesh material={red} position={[-0.04, 0.24, 0]} rotation={[0, 0, 0.5]}>
      <coneGeometry args={[0.09, 0.05, 10, 1, true]} />
    </mesh>
  </group>
);
/** The trail at 0:01 — Pip's own footprints from walking round the world. */
export const Footprints: React.FC<{ from: V3; to: V3; n: number }> = ({ from, to, n }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14), new THREE.MeshStandardMaterial({ color: "#8f7448", roughness: 1 }), n);
    const o = new THREE.Object3D();
    const dir = new THREE.Vector3(to[0] - from[0], 0, to[2] - from[2]).normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1);
      const x = from[0] + (to[0] - from[0]) * k + side.x * (i % 2 ? 0.13 : -0.13);
      const z = from[2] + (to[2] - from[2]) * k + side.z * (i % 2 ? 0.13 : -0.13);
      o.position.set(x, SAND_Y(x, z) + 0.012, z);
      o.rotation.set(-Math.PI / 2, 0, Math.atan2(dir.x, dir.z));
      o.scale.set(0.085, 0.15, 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.receiveShadow = true;
    return m;
  }, [from, to, n]);
  return <primitive object={mesh} />;
};
const hullMat = new THREE.MeshStandardMaterial({ color: "#5b4633", roughness: 0.9 });
const rustMat = new THREE.MeshStandardMaterial({ color: "#7d5a3c", roughness: 0.95 });
export const Shipwreck: React.FC<{ position: V3; rot?: number; s?: number }> = ({ position, rot = 0, s = 1 }) => (
  <group position={position} rotation={[0.08, rot, 0.25]} scale={s}>
    <mesh material={hullMat} position={[0, 1.1, 0]} scale={[5, 1.4, 1.6]} castShadow receiveShadow>
      <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
    </mesh>
    <mesh material={rustMat} position={[0, 1.15, 0]} castShadow>
      <boxGeometry args={[9, 0.15, 2.6]} />
    </mesh>
    <mesh material={hullMat} position={[0.6, 4.2, 0]} rotation={[0, 0, -0.15]} castShadow>
      <cylinderGeometry args={[0.12, 0.16, 6.4, 8]} />
    </mesh>
    <mesh material={hullMat} position={[0.9, 5.6, 0]} rotation={[0.2, 0, Math.PI / 2 - 0.1]} castShadow>
      <cylinderGeometry args={[0.06, 0.06, 3.2, 6]} />
    </mesh>
    <mesh material={hullMat} position={[-3.2, 2.4, 0]} rotation={[0, 0, 0.5]} castShadow>
      <cylinderGeometry args={[0.1, 0.12, 3.2, 8]} />
    </mesh>
  </group>
);
const fishMat = new THREE.MeshStandardMaterial({ color: "#ff8a2a", roughness: 0.4 });
const fishMat2 = new THREE.MeshStandardMaterial({ color: "#3cc0e6", roughness: 0.4 });
export const Fish: React.FC<{ position: V3; t: number; seed: number }> = ({ position, t, seed }) => {
  const hop = Math.max(0, Math.sin(t * 7 + seed * 3)) ** 3 * 0.25;
  const m = seed % 2 ? fishMat : fishMat2;
  return (
    <group position={[position[0], position[1] + 0.06 + hop, position[2]]} rotation={[Math.PI / 2 - 0.2, seed, Math.sin(t * 14 + seed) * 0.5]}>
      <mesh material={m} scale={[0.07, 0.18, 0.03]} castShadow>
        <sphereGeometry args={[1, 14, 10]} />
      </mesh>
      <mesh material={m} position={[0, -0.2, 0]} rotation={[0, 0, Math.PI]} scale={[0.07, 0.07, 0.01]}>
        <coneGeometry args={[1, 1, 3]} />
      </mesh>
      <mesh material={dark} position={[0.03, 0.1, 0.02]} scale={0.012}>
        <sphereGeometry args={[1, 8, 6]} />
      </mesh>
    </group>
  );
};

/* ============================ montage sets ============================ */
const coralMats = ["#ff7a8a", "#ffb35c", "#c86ad8", "#f5e6c8"].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
const rockMat = new THREE.MeshStandardMaterial({ color: "#7a6f66", roughness: 1 });
const snowMat = new THREE.MeshStandardMaterial({ color: "#f4f6fa", roughness: 0.8 });
const mountMat = new THREE.MeshStandardMaterial({ color: "#6e6157", roughness: 1, flatShading: true });
const groundMat = new THREE.MeshStandardMaterial({ color: "#888", roughness: 1 });
export type SetId = "jungle" | "seabed" | "andes" | "dunes";
const GROUND: Record<SetId, string> = { jungle: "#55602f", seabed: "#a8916c", andes: "#7f7368", dunes: "#d9b27c" };
const items = (id: SetId) => {
  const r = rng(id.length * 31 + 7);
  const out: { x: number; z: number; s: number; k: number }[] = [];
  for (let i = 0; i < 70; i++) out.push({ x: -30 + r() * 90, z: -2.5 - r() * 28, s: 0.6 + r() * 0.9, k: Math.floor(r() * 4) });
  for (let i = 0; i < 14; i++) out.push({ x: -30 + r() * 90, z: 1.8 + r() * 2.5, s: 0.4 + r() * 0.5, k: Math.floor(r() * 4) });
  return out;
};
export const MontageSet: React.FC<{ id: SetId; shift: number }> = ({ id, shift }) => {
  const list = useMemo(() => items(id), [id]);
  groundMat.color.set(GROUND[id]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={groundMat} receiveShadow>
        <planeGeometry args={[3000, 3000]} />
      </mesh>
      {/* far layer: slow parallax */}
      <group position={[shift * 0.08, 0, 0]}>
        {id === "andes" &&
          [-260, -170, -90, -20, 60, 150, 240].map((x, i) => (
            <group key={x} position={[x, 0, -260 - (i % 3) * 60]}>
              <mesh material={mountMat} scale={[70 + (i % 2) * 30, 120 + (i % 3) * 50, 60]} castShadow>
                <coneGeometry args={[1, 1, 7]} />
              </mesh>
              <mesh material={snowMat} position={[0, (120 + (i % 3) * 50) * 0.3, 0]} scale={[(70 + (i % 2) * 30) * 0.42, (120 + (i % 3) * 50) * 0.42, 60 * 0.43]}>
                <coneGeometry args={[1, 1, 7]} />
              </mesh>
            </group>
          ))}
        {id === "dunes" &&
          [-200, -110, -30, 50, 130, 210].map((x, i) => (
            <mesh key={x} material={groundMat} position={[x, -6, -150 - (i % 2) * 70]} scale={[60, 22 + (i % 3) * 8, 40]}>
              <sphereGeometry args={[1, 24, 12]} />
            </mesh>
          ))}
        {id === "jungle" &&
          Array.from({ length: 26 }).map((_, i) => <Tree key={i} position={[-150 + i * 12, 0, -60 - (i % 4) * 9]} s={3 + (i % 3)} color={i % 2 ? "#2f5a24" : "#3b6a2a"} />)}
        {id === "seabed" && <Shipwreck position={[-20, -0.5, -70]} rot={0.4} s={2.2} />}
      </group>
      {/* near layer: moves at walking speed */}
      <group position={[shift, 0, 0]}>
        {list.map((p, i) => {
          if (id === "jungle")
            return p.z > 0 ? null : <Tree key={i} position={[p.x, 0, p.z - 3]} s={p.s * 1.6} color={["#2f5a24", "#3f7a2c", "#4a8a33", "#2a4f20"][p.k]} />;
          if (id === "seabed")
            return (
              <mesh key={i} material={p.k < 2 ? rockMat : coralMats[3]} position={[p.x, 0.05, p.z]} scale={[p.s * 0.4, p.s * 0.25, p.s * 0.35]} castShadow>
                <dodecahedronGeometry args={[1, 0]} />
              </mesh>
            );
          if (id === "andes")
            return (
              <mesh key={i} material={rockMat} position={[p.x, 0.1, p.z]} scale={[p.s * 0.6, p.s * 0.5, p.s * 0.5]} castShadow>
                <dodecahedronGeometry args={[1, 0]} />
              </mesh>
            );
          return (
            <group key={i} position={[p.x, 0, p.z]}>
              {[0, 1, 2].map((j) => (
                <mesh key={j} material={coralMats[(p.k + j) % 4]} position={[j * 0.2 - 0.2, 0.25 * p.s + j * 0.1, 0]} scale={[0.18 * p.s, 0.35 * p.s, 0.18 * p.s]} castShadow>
                  <sphereGeometry args={[1, 10, 8]} />
                </mesh>
              ))}
            </group>
          );
        })}
        {id === "seabed" && <Shipwreck position={[6, 0, -9]} rot={-0.3} />}
      </group>
    </group>
  );
};
