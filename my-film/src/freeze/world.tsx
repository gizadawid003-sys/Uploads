import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { drawTex } from "../core/world";
import { V3, hash } from "../kit";

const ball = new THREE.SphereGeometry(1, 12, 8);

/* ============================ the sneeze ============================ */
const dropMat = new THREE.MeshPhysicalMaterial({ color: "#6fb6e6", roughness: 0.08, transparent: true, opacity: 0.9, clearcoat: 1, envMapIntensity: 1.8 });
/** a sneeze cloud: droplets fired from `origin` along `dir`, `age` seconds after the sneeze */
export const Spray: React.FC<{ origin: V3; dir: V3; age: number; n?: number }> = ({ origin, dir, age, n = 320 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(
    () =>
      Array.from({ length: n }).map((_, i) => {
        const a = hash(i * 1.7) * Math.PI * 2;
        const r = Math.pow(hash(i * 3.1), 0.7) * 0.5;
        return { a, r, sp: 1.4 + 2.4 * hash(i * 5.3), s: 0.008 + 0.02 * Math.pow(hash(i * 7.9), 2), lag: 0.08 * hash(i * 2.2) };
      }),
    [n],
  );
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const d = new THREE.Vector3(...dir).normalize();
    const side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(side, d).normalize();
    const o = new THREE.Object3D();
    seeds.forEach((s, i) => {
      const tt = Math.max(0, age - s.lag);
      const v = d.clone().add(side.clone().multiplyScalar(Math.cos(s.a) * s.r)).add(up.clone().multiplyScalar(Math.sin(s.a) * s.r * 0.8)).normalize().multiplyScalar(s.sp);
      // air drag slows the spray; gravity pulls it down
      const dist = (1 - Math.exp(-tt * 2.2)) / 2.2;
      o.position.set(origin[0] + v.x * dist, origin[1] + v.y * dist - 0.6 * tt * tt, origin[2] + v.z * dist);
      o.scale.setScalar(age > s.lag ? s.s : 0.0001);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[ball, dropMat, n]} frustumCulled={false} />;
};

/* ============================ the falling juice ============================ */
const glassMat = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.05, transparent: true, opacity: 0.3, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
const juiceMat = new THREE.MeshPhysicalMaterial({ color: "#ff9a1a", roughness: 0.15, clearcoat: 0.8, transparent: true, opacity: 0.92 });
const START: V3 = [0.78, 0.95, -0.42];
const V0: V3 = [-0.35, 0.4, 0.75];
const glassAt = (tau: number): V3 => {
  const yy = START[1] + V0[1] * tau - 4.9 * tau * tau;
  return [START[0] + V0[0] * tau, Math.max(0.04, yy), START[2] + V0[2] * tau];
};
/** a glass of juice knocked off the counter `tau` seconds ago (tau<0: still standing) */
export const JuiceGlass: React.FC<{ tau: number }> = ({ tau }) => {
  const standing = tau <= 0;
  const p = standing ? START : glassAt(tau);
  const landed = !standing && p[1] <= 0.041;
  const tilt = standing ? 0 : Math.min(landed ? Math.PI / 2 : 9, tau * 5.5);
  const drops = standing ? [] : Array.from({ length: 34 }).map((_, i) => {
    const lagT = Math.max(0, tau - 0.06 - (i / 34) * 0.18);
    const g = glassAt(lagT);
    const j = hash(i * 4.1);
    const spread = Math.min(1, tau * 3);
    return { p: [g[0] + (j - 0.5) * 0.1 * spread, Math.max(0.01, g[1] + 0.05 + (hash(i * 2.9) - 0.5) * 0.08 * spread), g[2] + (hash(i * 6.3) - 0.5) * 0.08 * spread] as V3, s: 0.012 + 0.02 * hash(i * 8.8) };
  });
  const puddle = landed ? Math.min(1, (tau - 0.5) * 2.5) : 0;
  return (
    <>
      <group position={p} rotation={[tilt * 0.9, 0.4, tilt * 0.3]}>
        <mesh material={glassMat} position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.035, 0.03, 0.12, 20, 1, true]} />
        </mesh>
        {standing && (
          <mesh material={juiceMat} position={[0, 0.045, 0]}>
            <cylinderGeometry args={[0.032, 0.028, 0.08, 20]} />
          </mesh>
        )}
      </group>
      {!puddle &&
        drops.map((d, i) => (
          <mesh key={i} geometry={ball} material={juiceMat} position={d.p} scale={[d.s, d.s * 1.3, d.s]} />
        ))}
      {puddle > 0 && (
        <mesh material={juiceMat} position={[p[0] + 0.05, 0.004, p[2] + 0.08]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.25 * puddle, 0.18 * puddle, 1]}>
          <circleGeometry args={[1, 28]} />
        </mesh>
      )}
    </>
  );
};

/* ============================ the fly ============================ */
const flyBody = new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.4, metalness: 0.2 });
const flyWing = new THREE.MeshPhysicalMaterial({ color: "#cfe6ff", transparent: true, opacity: 0.45, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
const flyEye = new THREE.MeshStandardMaterial({ color: "#7a1010", roughness: 0.3 });
export const Fly: React.FC<{ position: V3; flap: number; heading: number; s?: number }> = ({ position, flap, heading, s = 1 }) => (
  <group position={position} rotation={[0, heading, 0]} scale={s}>
    <mesh geometry={ball} material={flyBody} scale={[0.012, 0.01, 0.02]} />
    <mesh geometry={ball} material={flyEye} position={[0.006, 0.004, 0.016]} scale={0.006} />
    <mesh geometry={ball} material={flyEye} position={[-0.006, 0.004, 0.016]} scale={0.006} />
    {[-1, 1].map((sd) => (
      <mesh key={sd} material={flyWing} position={[sd * 0.012, 0.008, -0.004]} rotation={[0, sd * 0.5, sd * (0.3 + 0.9 * Math.sin(flap))]} scale={[0.022, 0.001, 0.01]}>
        <sphereGeometry args={[1, 10, 6]} />
      </mesh>
    ))}
  </group>
);

/* ============================ the prank ============================ */
const inkMat = new THREE.MeshStandardMaterial({ color: "#121212", roughness: 0.7, side: THREE.DoubleSide });
/** a curly drawn-on moustache, in the character's own head space (Pip units); draw 0..1 */
export const Moustache: React.FC<{ draw: number }> = ({ draw }) => {
  if (draw <= 0.001) return null;
  const L = Math.min(1, draw * 2);
  const R = Math.max(0, Math.min(1, draw * 2 - 1));
  return (
    <group position={[0, -0.07, 0.468]} rotation={[-0.2, 0, 0]}>
      {[
        [-1, L],
        [1, R],
      ].map(([sd, k]) =>
        k > 0.01 ? (
          <group key={sd} scale={[sd, 1, 1]}>
            {/* droopy handlebar: lower half-arc from the middle outwards, ends curling up */}
            <mesh material={inkMat} position={[0.09, 0.03, 0]} rotation={[0, 0, Math.PI]}>
              <torusGeometry args={[0.09, 0.024 * (0.6 + 0.4 * k), 8, 28, Math.PI * k]} />
            </mesh>
            {k > 0.85 && (
              <mesh material={inkMat} position={[0.205, 0.06, 0]} rotation={[0, 0, -0.6]}>
                <torusGeometry args={[0.03, 0.014, 6, 16, Math.PI * 1.3]} />
              </mesh>
            )}
          </group>
        ) : null,
      )}
    </group>
  );
};
/** a black marker pen (held) */
export const Marker: React.FC = () => (
  <group rotation={[0.5, 0, 0.3]}>
    <mesh position={[0, 0.03, 0]}>
      <cylinderGeometry args={[0.012, 0.012, 0.11, 12]} />
      <meshStandardMaterial color="#f2f2f2" roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.095, 0]}>
      <cylinderGeometry args={[0.013, 0.013, 0.04, 12]} />
      <meshStandardMaterial color="#111" roughness={0.4} />
    </mesh>
    <mesh position={[0, -0.035, 0]}>
      <coneGeometry args={[0.012, 0.025, 12]} />
      <meshStandardMaterial color="#111" roughness={0.4} />
    </mesh>
  </group>
);

/* ============================ frozen light ============================ */
/** a pendant lamp and the photons hanging under it, frozen mid-flight */
export const Lamp: React.FC<{ position: V3; on: number; photons: number }> = ({ position, on, photons }) => {
  const pts = useMemo(
    () =>
      Array.from({ length: 420 }).map((_, i) => {
        const h = Math.pow(hash(i * 1.3), 0.8) * 1.9;
        const a = hash(i * 2.9) * Math.PI * 2;
        const r = h * 0.55 * Math.sqrt(hash(i * 5.7));
        return [Math.cos(a) * r, -0.12 - h, Math.sin(a) * r] as V3;
      }),
    [],
  );
  return (
    <group position={position}>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 1.2, 6]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <coneGeometry args={[0.16, 0.16, 28, 1, true]} />
        <meshStandardMaterial color="#2a5a4a" roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -0.06, 0]}>
        <sphereGeometry args={[0.05, 16, 12]} />
        <meshBasicMaterial color="#fff2c0" toneMapped={false} />
      </mesh>
      {on > 0 && <pointLight position={[0, -0.15, 0]} intensity={2.5 * on} distance={4} color="#ffe6b0" />}
      {photons > 0 &&
        pts.map((p, i) => (
          <mesh key={i} geometry={ball} position={p} scale={0.007 + 0.006 * hash(i * 9.1)}>
            <meshBasicMaterial color="#ffe27a" toneMapped={false} transparent opacity={photons} />
          </mesh>
        ))}
    </group>
  );
};

/* ============================ frozen air ============================ */
const airMat = new THREE.MeshStandardMaterial({ color: "#9fd8ff", emissive: "#3a8fd0", emissiveIntensity: 0.6, roughness: 0.3, transparent: true, opacity: 0.85 });
/** a lattice of frozen air molecules; the ones in front of `pusher` pile up against it */
export const AirLattice: React.FC<{ center: V3; size: V3; gap: number; pusher: V3; push: number; op?: number }> = ({ center, size, gap, pusher, push, op = 1 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const grid = useMemo(() => {
    const out: V3[] = [];
    const nx = Math.round(size[0] / gap);
    const ny = Math.round(size[1] / gap);
    const nz = Math.round(size[2] / gap);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) out.push([(i - nx / 2) * gap + (hash(i * 13 + j * 7 + k) - 0.5) * gap * 0.3, j * gap + 0.03, (k - nz / 2) * gap + (hash(i + j * 11 + k * 5) - 0.5) * gap * 0.3]);
    return out;
  }, [size, gap]);
  airMat.opacity = 0.85 * op;
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    grid.forEach((g, i) => {
      let x = center[0] + g[0];
      const y = center[1] + g[1];
      let z = center[2] + g[2];
      // compress the air in front of the pusher (it moves along +x)
      const dx = x - pusher[0];
      const dz = z - pusher[2];
      const dy = y - 0.55;
      const r = Math.hypot(dz, dy * 0.7);
      let s = 1;
      if (dx > -0.05 && dx < 0.6 && r < 0.42) {
        const f = (1 - r / 0.42) * (1 - dx / 0.6) * push;
        x += 0.18 * f;
        s = 1 + 0.25 * f;
      }
      // nothing inside the body
      if (Math.hypot(dx, dz, dy * 0.6) < 0.3) s = 0.0001;
      o.position.set(x, y, z);
      o.scale.setScalar(0.009 * s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[ball, airMat, grid.length]} frustumCulled={false} />;
};

/* ============================ the statue ============================ */
export const Plinth: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, 0.2, 0]} receiveShadow castShadow>
      <boxGeometry args={[0.7, 0.4, 0.7]} />
      <meshStandardMaterial color="#8d8a84" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.42, 0]} receiveShadow>
      <boxGeometry args={[0.78, 0.05, 0.78]} />
      <meshStandardMaterial color="#9a978f" roughness={0.9} />
    </mesh>
  </group>
);

const rayTex = () =>
  drawTex("godRays", 512, 512, (g) => {
    g.translate(256, 256);
    for (let i = 0; i < 18; i++) {
      g.rotate((Math.PI * 2) / 18);
      const gr = g.createLinearGradient(0, 0, 0, -256);
      gr.addColorStop(0, "rgba(255,230,140,0.9)");
      gr.addColorStop(1, "rgba(255,230,140,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(-6, 0);
      g.lineTo(6, 0);
      g.lineTo(18, -256);
      g.lineTo(-18, -256);
      g.fill();
    }
  });
/** golden "god mode" rays behind a character */
export const GodRays: React.FC<{ position: V3; s: number; spin: number; op: number }> = ({ position, s, spin, op }) =>
  op > 0.01 ? (
    <sprite position={position} scale={[s, s, 1]}>
      <spriteMaterial map={rayTex()} rotation={spin} transparent opacity={op} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </sprite>
  ) : null;

/* ============================ the freeze wave ============================ */
const waveMat = new THREE.MeshBasicMaterial({ color: "#7fe0ff", transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
export const FreezeWave: React.FC<{ center: V3; r: number; op: number }> = ({ center, r, op }) => {
  if (op <= 0.01 || r <= 0) return null;
  waveMat.opacity = 0.12 * op;
  return (
    <group position={center}>
      <mesh material={waveMat} scale={r}>
        <sphereGeometry args={[1, 40, 24]} />
      </mesh>
      <mesh material={waveMat} scale={r * 0.97}>
        <sphereGeometry args={[1, 40, 24]} />
      </mesh>
    </group>
  );
};
