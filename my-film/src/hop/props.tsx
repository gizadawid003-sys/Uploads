import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Flat, Toon, outlineMaterial, rng } from "./materials";

/* ---------- Sky ---------- */
export const SkyDome: React.FC<{ top: string; bottom: string; radius?: number; exponent?: number }> = ({
  top,
  bottom,
  radius = 2500,
  exponent = 0.6,
}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color(top) },
          bottom: { value: new THREE.Color(bottom) },
          exponent: { value: exponent },
        },
        vertexShader: `varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform float exponent; varying vec3 vPos;
          void main(){ float h = clamp(vPos.y*0.5+0.5,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, pow(h, exponent)),1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  useLayoutEffect(() => {
    mat.uniforms.top.value.set(top);
    mat.uniforms.bottom.value.set(bottom);
    mat.uniforms.exponent.value = exponent;
  }, [mat, top, bottom, exponent]);
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[radius, 32, 16]} />
    </mesh>
  );
};

/* ---------- Stars ---------- */
export const Stars: React.FC<{ count?: number; radius?: number; opacity?: number; seed?: number }> = ({
  count = 1500,
  radius = 3000,
  opacity = 1,
  seed = 7,
}) => {
  const geo = useMemo(() => {
    const r = rng(seed);
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = r() * 2 - 1;
      const th = r() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      pos[i * 3] = s * Math.cos(th) * radius;
      pos[i * 3 + 1] = u * radius;
      pos[i * 3 + 2] = s * Math.sin(th) * radius;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [count, radius, seed]);
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial color="#ffffff" size={2.2} sizeAttenuation={false} transparent opacity={opacity} fog={false} depthWrite={false} />
    </points>
  );
};

/* ---------- Instancing helper ---------- */
export type InstanceItem = {
  p: [number, number, number];
  s: [number, number, number];
  r?: number;
  c: string;
};

export const Instanced: React.FC<{
  geometry: THREE.BufferGeometry;
  items: InstanceItem[];
  castShadow?: boolean;
  receiveShadow?: boolean;
}> = ({ geometry, items, castShadow, receiveShadow }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    items.forEach((it, i) => {
      o.position.set(...it.p);
      o.scale.set(...it.s);
      o.rotation.set(0, it.r ?? 0, 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, col.set(it.c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, items.length]} castShadow={castShadow} receiveShadow={receiveShadow} frustumCulled={false}>
      <meshStandardMaterial flatShading roughness={0.95} />
    </instancedMesh>
  );
};

export const boxGeo = new THREE.BoxGeometry(1, 1, 1);
boxGeo.translate(0, 0.5, 0);
export const roofGeo = (() => {
  // triangular prism: ridge runs along x, base 1x1, height 1
  const shape = new THREE.Shape();
  shape.moveTo(-0.5, 0);
  shape.lineTo(0.5, 0);
  shape.lineTo(0, 1);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  g.rotateY(Math.PI / 2);
  return g;
})();
export const coneGeo = (() => {
  const g = new THREE.ConeGeometry(1, 1, 7);
  g.translate(0, 0.5, 0);
  return g;
})();
export const icoGeo = new THREE.IcosahedronGeometry(1, 1);
export const cylGeo = (() => {
  const g = new THREE.CylinderGeometry(1, 1, 1, 8);
  g.translate(0, 0.5, 0);
  return g;
})();

/* ---------- Houses ---------- */
export const House: React.FC<{
  position: [number, number, number];
  w?: number;
  h?: number;
  d?: number;
  wall?: string;
  roof?: string;
  door?: string;
  rotation?: number;
  chimney?: boolean;
}> = ({ position, w = 6, h = 5, d = 5, wall = "#c9654b", roof = "#4a3f55", door = "#2f6fdb", rotation = 0, chimney = true }) => {
  const winCols = Math.max(1, Math.floor(w / 2.2));
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh geometry={boxGeo} scale={[w, h, d]} castShadow receiveShadow>
        <Flat color={wall} />
      </mesh>
      <mesh geometry={roofGeo} position={[0, h, 0]} scale={[w * 1.08, w * 0.4, d * 1.15]} castShadow>
        <Flat color={roof} />
      </mesh>
      {chimney && (
        <mesh geometry={boxGeo} position={[w * 0.28, h + w * 0.18, 0]} scale={[0.7, 1.6, 0.7]} castShadow>
          <Flat color="#8a4a3a" />
        </mesh>
      )}
      {/* windows, two floors */}
      {[0.32, 0.7].map((fy) =>
        Array.from({ length: winCols }).map((_, i) => {
          const x = (i - (winCols - 1) / 2) * (w / winCols);
          const isDoor = fy < 0.5 && i === Math.floor(winCols / 2) && winCols > 1;
          return (
            <group key={`${fy}-${i}`} position={[x, h * fy, d / 2 + 0.02]}>
              {isDoor ? (
                <mesh geometry={boxGeo} position={[0, -h * fy, 0]} scale={[0.9, 1.9, 0.08]}>
                  <Flat color={door} />
                </mesh>
              ) : (
                <>
                  <mesh geometry={boxGeo} position={[0, -0.6, 0]} scale={[1.2, 1.2, 0.06]}>
                    <Flat color="#f4efe6" />
                  </mesh>
                  <mesh geometry={boxGeo} position={[0, -0.5, 0.03]} scale={[1.0, 1.0, 0.06]}>
                    <Flat color="#9fd3f5" emissive="#9fd3f5" emissiveIntensity={0.15} />
                  </mesh>
                </>
              )}
            </group>
          );
        }),
      )}
    </group>
  );
};

/* ---------- Trees ---------- */
export const Tree: React.FC<{ position: [number, number, number]; s?: number; color?: string }> = ({
  position,
  s = 1,
  color = "#5fb04a",
}) => (
  <group position={position} scale={s}>
    <mesh geometry={cylGeo} scale={[0.25, 1.6, 0.25]} castShadow>
      <Flat color="#7a4f2e" />
    </mesh>
    <mesh geometry={icoGeo} position={[0, 2.4, 0]} scale={[1.3, 1.2, 1.3]} castShadow>
      <Flat color={color} />
    </mesh>
    <mesh geometry={icoGeo} position={[0.5, 3.2, 0.2]} scale={[0.8, 0.8, 0.8]} castShadow>
      <Flat color={color} />
    </mesh>
  </group>
);

/* ---------- Clouds ---------- */
export const Cloud: React.FC<{ position: [number, number, number]; s?: number; seed?: number; color?: string; opacity?: number }> = ({
  position,
  s = 1,
  seed = 1,
  color = "#ffffff",
  opacity = 1,
}) => {
  const puffs = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 6 }).map((_, i) => ({
      p: [(i - 2.5) * 1.1 + r() * 0.6, r() * 0.7 + (i === 2 || i === 3 ? 0.6 : 0), r() * 0.8] as [number, number, number],
      s: 0.9 + r() * 0.8,
    }));
  }, [seed]);
  return (
    <group position={position} scale={s}>
      {puffs.map((pf, i) => (
        <mesh key={i} geometry={icoGeo} position={pf.p} scale={pf.s}>
          <meshStandardMaterial color={color} flatShading roughness={1} transparent={opacity < 1} opacity={opacity} emissive="#ffffff" emissiveIntensity={0.18} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- Earth (low poly) ---------- */
const noise3 = (x: number, y: number, z: number) =>
  Math.sin(x * 1.9 + Math.sin(y * 2.7 + z * 1.3)) * 0.5 +
  Math.sin(y * 3.1 + Math.sin(z * 2.2 + x * 0.7)) * 0.3 +
  Math.sin(z * 4.3 + Math.sin(x * 3.7)) * 0.2 +
  Math.sin(x * 7.1 + y * 5.3) * 0.08;

export const earthGeo = (() => {
  const g = new THREE.IcosahedronGeometry(1, 5).toNonIndexed();
  const pos = g.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 3) {
    let cx = 0,
      cy = 0,
      cz = 0;
    for (let k = 0; k < 3; k++) {
      cx += pos.getX(i + k) / 3;
      cy += pos.getY(i + k) / 3;
      cz += pos.getZ(i + k) / 3;
    }
    const n = noise3(cx * 1.6, cy * 1.6, cz * 1.6);
    const lat = Math.abs(cy);
    if (lat > 0.86) c.set("#f2f6fb");
    else if (n > 0.32) c.set(n > 0.62 ? "#8a7d4e" : lat < 0.3 && n > 0.45 ? "#c9b06b" : "#4fa64a");
    else c.set(n > 0.22 ? "#2f8fd6" : "#1f62b8");
    for (let k = 0; k < 3; k++) {
      colors[(i + k) * 3] = c.r;
      colors[(i + k) * 3 + 1] = c.g;
      colors[(i + k) * 3 + 2] = c.b;
    }
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
})();

export const Earth: React.FC<{ position: [number, number, number]; radius: number; rotation?: number; glow?: boolean }> = ({
  position,
  radius,
  rotation = 0,
  glow = true,
}) => (
  <group position={position}>
    <mesh geometry={earthGeo} scale={radius} rotation={[0.35, rotation, 0.1]}>
      <meshStandardMaterial vertexColors flatShading roughness={0.9} />
    </mesh>
    {glow && (
      <>
        <mesh scale={radius * 1.03}>
          <sphereGeometry args={[1, 64, 32]} />
          <meshBasicMaterial color="#7cc4ff" transparent opacity={0.22} side={THREE.BackSide} depthWrite={false} fog={false} />
        </mesh>
        <mesh scale={radius * 1.07}>
          <sphereGeometry args={[1, 64, 32]} />
          <meshBasicMaterial color="#5aa8ff" transparent opacity={0.1} side={THREE.BackSide} depthWrite={false} fog={false} />
        </mesh>
      </>
    )}
  </group>
);

/* ---------- Moon ---------- */
export const moonGeo = (() => {
  const g = new THREE.IcosahedronGeometry(1, 4).toNonIndexed();
  const pos = g.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const n = noise3(cx * 3, cy * 3, cz * 3);
    c.set(n > 0.35 ? "#8d8a96" : n < -0.4 ? "#a9a6b2" : "#c4c1cc");
    for (let k = 0; k < 3; k++) {
      colors[(i + k) * 3] = c.r;
      colors[(i + k) * 3 + 1] = c.g;
      colors[(i + k) * 3 + 2] = c.b;
    }
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return g;
})();

/* ---------- Airliner ---------- */
export const Airliner: React.FC<{ position: [number, number, number]; s?: number; rotation?: number }> = ({ position, s = 1, rotation = 0 }) => (
  <group position={position} scale={s} rotation={[0, rotation, 0]}>
    {/* fuselage along x */}
    <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 1]}>
      <capsuleGeometry args={[0.9, 9, 6, 12]} />
      <Flat color="#f4f6fa" />
    </mesh>
    <mesh position={[3.2, 0.05, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1.01, 1.0, 1.01]}>
      <cylinderGeometry args={[0.92, 0.92, 2.0, 12]} />
      <Flat color="#ff8a1f" />
    </mesh>
    {/* windows */}
    {Array.from({ length: 14 }).map((_, i) => (
      <mesh key={i} position={[-3.6 + i * 0.5, 0.25, 0.86]} scale={[0.18, 0.24, 0.05]}>
        <boxGeometry />
        <meshBasicMaterial color="#2b3a55" />
      </mesh>
    ))}
    {/* wings */}
    <mesh position={[0.2, -0.3, 0]} scale={[2.2, 0.14, 11]} rotation={[0, -0.35, 0]}>
      <boxGeometry />
      <Flat color="#dfe4ec" />
    </mesh>
    {/* engines */}
    {[-2.6, 2.6].map((z) => (
      <mesh key={z} position={[0.9, -0.7, z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.38, 0.38, 1.4, 10]} />
        <Flat color="#c4ccd8" />
      </mesh>
    ))}
    {/* tail */}
    <mesh position={[-4.9, 1.4, 0]} scale={[1.6, 2.4, 0.16]} rotation={[0, 0, 0.5]}>
      <boxGeometry />
      <Flat color="#ff8a1f" />
    </mesh>
    <mesh position={[-4.9, 0.3, 0]} scale={[1.2, 0.12, 4]}>
      <boxGeometry />
      <Flat color="#dfe4ec" />
    </mesh>
  </group>
);

/* ---------- Space station ---------- */
export const SpaceStation: React.FC<{ position: [number, number, number]; s?: number; rotation?: [number, number, number] }> = ({
  position,
  s = 1,
  rotation = [0, 0, 0],
}) => (
  <group position={position} scale={s} rotation={rotation}>
    <mesh scale={[16, 0.35, 0.35]}>
      <boxGeometry />
      <Flat color="#c8ccd6" />
    </mesh>
    {[-6.5, -4, 4, 6.5].map((x) =>
      [-1, 1].map((side) => (
        <group key={`${x}-${side}`} position={[x, 0, side * 3.4]}>
          <mesh scale={[1.9, 0.06, 5.6]}>
            <boxGeometry />
            <meshStandardMaterial color="#c79a2e" emissive="#5a3c08" emissiveIntensity={0.4} roughness={0.4} metalness={0.5} flatShading />
          </mesh>
          {[-2, -1, 0, 1, 2].map((k) => (
            <mesh key={k} position={[0, 0.04, k * 1.05]} scale={[1.8, 0.02, 0.06]}>
              <boxGeometry />
              <meshBasicMaterial color="#5a4010" />
            </mesh>
          ))}
        </group>
      )),
    )}
    {[
      [0, 0, 0, 5],
      [0, 0, 1.6, 2.4],
      [0, 0, -1.6, 2.4],
    ].map(([x, y, z, len], i) => (
      <mesh key={i} position={[x, y, z]} rotation={[Math.PI / 2, 0, i === 0 ? Math.PI / 2 : 0]}>
        <cylinderGeometry args={[0.55, 0.55, len, 12]} />
        <Flat color="#eef0f4" />
      </mesh>
    ))}
    <mesh position={[0, 0.9, 0]} scale={[1.4, 0.05, 1.2]}>
      <boxGeometry />
      <Flat color="#f4f4f4" />
    </mesh>
  </group>
);

/* ---------- Weather balloon ---------- */
export const Balloon: React.FC<{ position: [number, number, number]; s?: number }> = ({ position, s = 1 }) => (
  <group position={position} scale={s}>
    <mesh position={[0, 3, 0]} scale={[1.6, 1.9, 1.6]}>
      <sphereGeometry args={[1, 16, 12]} />
      <meshStandardMaterial color="#f8f4ec" roughness={0.6} flatShading />
    </mesh>
    <mesh position={[0, 0.3, 0]} scale={[0.02, 1.4, 0.02]}>
      <cylinderGeometry args={[1, 1, 1, 4]} />
      <meshBasicMaterial color="#dddddd" />
    </mesh>
    <mesh position={[0, -0.5, 0]} scale={[0.45, 0.35, 0.45]}>
      <boxGeometry />
      <Flat color="#ff8a1f" />
    </mesh>
  </group>
);

/* ---------- Bird ---------- */
export const Bird: React.FC<{ position: [number, number, number]; flap: number; s?: number; rotation?: number }> = ({
  position,
  flap,
  s = 1,
  rotation = 0,
}) => {
  const a = Math.sin(flap) * 0.7;
  return (
    <group position={position} scale={s} rotation={[0, rotation, 0]}>
      <mesh scale={[0.5, 0.22, 0.22]}>
        <sphereGeometry args={[1, 8, 6]} />
        <Flat color="#5d6470" />
      </mesh>
      <mesh position={[0.45, 0.08, 0]} scale={0.14}>
        <sphereGeometry args={[1, 8, 6]} />
        <Flat color="#4a505b" />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} rotation={[side * a, 0, 0]}>
          <mesh position={[0, 0, side * 0.5]} scale={[0.35, 0.04, 0.6]}>
            <boxGeometry />
            <Flat color="#717986" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/* ---------- Garden gnome ---------- */
export const Gnome: React.FC<{ position: [number, number, number]; rotation?: number }> = ({ position, rotation = 0 }) => (
  <group position={position} rotation={[0, rotation, 0]} scale={0.55}>
    <mesh geometry={cylGeo} scale={[0.22, 0.35, 0.22]}>
      <Flat color="#3c6fd1" />
    </mesh>
    <mesh position={[0, 0.48, 0]} scale={0.17}>
      <sphereGeometry args={[1, 10, 8]} />
      <Flat color="#f2c6a0" />
    </mesh>
    <mesh geometry={coneGeo} position={[0, 0.3, 0.1]} scale={[0.16, 0.25, 0.1]} rotation={[Math.PI, 0, 0]}>
      <Flat color="#ffffff" />
    </mesh>
    <mesh geometry={coneGeo} position={[0, 0.56, 0]} scale={[0.19, 0.42, 0.19]}>
      <Flat color="#e8283c" />
    </mesh>
  </group>
);

/* ---------- Flag ---------- */
export const Flag: React.FC<{ position: [number, number, number]; raise: number; wave: number }> = ({ position, raise, wave }) => (
  <group position={position}>
    <mesh position={[0, 0.9 * raise, 0]} scale={[0.025, 1.8 * raise, 0.025]}>
      <cylinderGeometry args={[1, 1, 1, 6]} />
      <Flat color="#d9d9d9" />
    </mesh>
    {raise > 0.95 && (
      <group position={[0.4, 1.55, 0]} rotation={[0, Math.sin(wave) * 0.15, 0]}>
        <mesh scale={[0.8, 0.5, 0.02]}>
          <boxGeometry />
          <Toon color="#ff8a1f" />
        </mesh>
        <mesh position={[0, 0, 0.02]} scale={[0.14, 0.14, 0.01]}>
          <sphereGeometry args={[1, 16, 8]} />
          <Toon color="#4cc95a" />
        </mesh>
        <mesh scale={[0.86, 0.56, 0.05]} material={outlineMaterial}>
          <boxGeometry />
        </mesh>
      </group>
    )}
  </group>
);
