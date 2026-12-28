import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Flat, rng } from "./materials";
import { brickTex, cloudSprite, earthTextures, fbm3, moonTex, renderTex, roofTex } from "./textures";

type V3 = [number, number, number];

/* ---------- texture repeat helper (clones share the same image) ---------- */
const repeatCache = new Map<string, THREE.Texture>();
export const rep = (t: THREE.Texture, x: number, y: number) => {
  const key = `${t.uuid}-${x.toFixed(2)}-${y.toFixed(2)}`;
  if (!repeatCache.has(key)) {
    const c = t.clone();
    c.repeat.set(x, y);
    c.needsUpdate = true;
    repeatCache.set(key, c);
  }
  return repeatCache.get(key)!;
};

/* ---------- Physically based daytime sky + matching image-based lighting ---------- */
const makeSky = (sun: V3, turbidity: number, rayleigh: number) => {
  const sky = new Sky();
  sky.scale.setScalar(4000);
  const u = sky.material.uniforms;
  u.turbidity.value = turbidity;
  u.rayleigh.value = rayleigh;
  u.mieCoefficient.value = 0.004;
  u.mieDirectionalG.value = 0.8;
  u.sunPosition.value.set(...sun).normalize();
  return sky;
};

export const PhysicalSky: React.FC<{ sun: V3; turbidity?: number; rayleigh?: number; envIntensity?: number }> = ({
  sun,
  turbidity = 2,
  rayleigh = 2.4,
  envIntensity = 0.32,
}) => {
  const { gl, scene } = useThree();
  const [sx, sy, sz] = sun;
  const sky = useMemo(() => makeSky([sx, sy, sz], turbidity, rayleigh), [sx, sy, sz, turbidity, rayleigh]);
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envScene = new THREE.Scene();
    envScene.add(makeSky([sx, sy, sz], turbidity, rayleigh));
    const rt = pmrem.fromScene(envScene, 0, 1, 5000);
    scene.environment = rt.texture;
    scene.environmentIntensity = envIntensity;
    return () => {
      scene.environment = null;
      rt.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, sx, sy, sz, turbidity, rayleigh, envIntensity]);
  useEffect(() => () => sky.material.dispose(), [sky]);
  return <primitive object={sky} />;
};

/* ---------- Gradient sky (used high up where the sky goes dark) ---------- */
export const SkyDome: React.FC<{ top: string; bottom: string; radius?: number; exponent?: number }> = ({ top, bottom, radius = 2500, exponent = 0.6 }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, exponent: { value: 0.6 } },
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
export const Stars: React.FC<{ count?: number; radius?: number; opacity?: number; seed?: number }> = ({ count = 2500, radius = 3000, opacity = 1, seed = 7 }) => {
  const geo = useMemo(() => {
    const r = rng(seed);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = r() * 2 - 1;
      const th = r() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      pos[i * 3] = s * Math.cos(th) * radius;
      pos[i * 3 + 1] = u * radius;
      pos[i * 3 + 2] = s * Math.sin(th) * radius;
      const b = 0.35 + Math.pow(r(), 3) * 0.9;
      const warm = r();
      col[i * 3] = b * (warm > 0.8 ? 1 : 0.85);
      col[i * 3 + 1] = b * 0.9;
      col[i * 3 + 2] = b * (warm < 0.3 ? 1.1 : 0.9);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [count, radius, seed]);
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial vertexColors size={2.4} sizeAttenuation={false} transparent opacity={opacity} fog={false} depthWrite={false} toneMapped={false} />
    </points>
  );
};

/* ---------- Instancing helper ---------- */
export type InstanceItem = { p: V3; s: V3; r?: number; c: string };

export const Instanced: React.FC<{
  geometry: THREE.BufferGeometry;
  items: InstanceItem[];
  castShadow?: boolean;
  receiveShadow?: boolean;
  map?: THREE.Texture;
  roughness?: number;
}> = ({ geometry, items, castShadow, receiveShadow, map, roughness = 0.85 }) => {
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
      <meshStandardMaterial map={map ?? null} roughness={roughness} />
    </instancedMesh>
  );
};

export const boxGeo = new THREE.BoxGeometry(1, 1, 1);
boxGeo.translate(0, 0.5, 0);
export const roofGeo = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(-0.5, 0);
  shape.lineTo(0.5, 0);
  shape.lineTo(0, 1);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  g.rotateY(Math.PI / 2);
  const pos = g.getAttribute("position");
  const uv = g.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) + 0.5, pos.getY(i) * 1.2 + Math.abs(pos.getZ(i)));
  return g;
})();
export const coneGeo = (() => {
  const g = new THREE.ConeGeometry(1, 1, 10);
  g.translate(0, 0.5, 0);
  return g;
})();
export const icoGeo = new THREE.IcosahedronGeometry(1, 3);
export const cylGeo = (() => {
  const g = new THREE.CylinderGeometry(1, 1, 1, 16);
  g.translate(0, 0.5, 0);
  return g;
})();
const displaced = (detail: number, amp: number, freq: number, seed: number) => {
  // Icosahedron is non-indexed: weld it first so normals come out smooth, not faceted.
  const raw = new THREE.IcosahedronGeometry(1, detail);
  raw.deleteAttribute("normal");
  raw.deleteAttribute("uv");
  const g = mergeVertices(raw);
  raw.dispose();
  const pos = g.getAttribute("position");
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = fbm3(v.x * freq + seed, v.y * freq, v.z * freq, 4) * amp + fbm3(v.x * 6, v.y * 6, v.z * 6 + seed, 2) * amp * 0.25;
    v.multiplyScalar(1 + n);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};
// Lumpy foliage blob and rocks: displaced spheres with smooth normals.
export const foliageGeo = displaced(4, 0.35, 1.6, 0);
export const rockGeo = displaced(5, 0.28, 1.6, 4);

const glass = new THREE.MeshPhysicalMaterial({ color: "#2c3a48", roughness: 0.05, metalness: 0.1, envMapIntensity: 1.6, clearcoat: 1 });
const frameMat = new THREE.MeshStandardMaterial({ color: "#f3f1ea", roughness: 0.5 });

/* ---------- Houses ---------- */
export const House: React.FC<{
  position: V3;
  w?: number;
  h?: number;
  d?: number;
  wall?: string;
  roof?: string;
  door?: string;
  rotation?: number;
  chimney?: boolean;
  brick?: boolean;
}> = ({ position, w = 6, h = 5, d = 5, wall = "#ffffff", roof = "#7a6a70", door = "#2f6fdb", rotation = 0, chimney = true, brick = true }) => {
  const winCols = Math.max(1, Math.floor(w / 2.2));
  const wallMap = brick ? rep(brickTex(), w / 2.2, h / 2.2) : rep(renderTex(), w / 4, h / 4);
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh geometry={boxGeo} scale={[w, h, d]} castShadow receiveShadow>
        <Flat color={brick ? "#ffffff" : wall} map={wallMap} roughness={0.92} />
      </mesh>
      <mesh geometry={roofGeo} position={[0, h, 0]} scale={[w * 1.08, w * 0.4, d * 1.15]} castShadow receiveShadow>
        <Flat color={roof} map={rep(roofTex(), w / 3, 2)} roughness={0.8} />
      </mesh>
      <mesh geometry={boxGeo} position={[0, h - 0.15, d * 0.575]} scale={[w * 1.08, 0.2, 0.06]}>
        <Flat color="#f1eee6" />
      </mesh>
      {chimney && (
        <group position={[w * 0.28, h + w * 0.12, 0]}>
          <mesh geometry={boxGeo} scale={[0.7, 1.6, 0.7]} castShadow>
            <Flat color="#ffffff" map={rep(brickTex(), 0.35, 0.8)} />
          </mesh>
          {[-0.15, 0.15].map((x) => (
            <mesh key={x} geometry={cylGeo} position={[x, 1.6, 0]} scale={[0.1, 0.35, 0.1]} castShadow>
              <Flat color="#b0623e" />
            </mesh>
          ))}
        </group>
      )}
      {[0.32, 0.7].map((fy) =>
        Array.from({ length: winCols }).map((_, i) => {
          const x = (i - (winCols - 1) / 2) * (w / winCols);
          const isDoor = fy < 0.5 && i === Math.floor(winCols / 2) && winCols > 1;
          return (
            <group key={`${fy}-${i}`} position={[x, h * fy, d / 2 + 0.02]}>
              {isDoor ? (
                <>
                  <mesh geometry={boxGeo} material={frameMat} position={[0, -h * fy, 0]} scale={[1.1, 2.1, 0.08]} />
                  <mesh geometry={boxGeo} position={[0, -h * fy, 0.03]} scale={[0.9, 1.95, 0.08]} castShadow>
                    <Flat color={door} roughness={0.35} />
                  </mesh>
                  <mesh position={[0.3, -h * fy + 1.0, 0.1]} scale={0.05}>
                    <sphereGeometry args={[1, 12, 8]} />
                    <Flat color="#d8b452" metalness={1} roughness={0.25} />
                  </mesh>
                </>
              ) : (
                <>
                  <mesh geometry={boxGeo} material={frameMat} position={[0, -0.62, 0]} scale={[1.25, 1.25, 0.08]} />
                  <mesh geometry={boxGeo} material={glass} position={[0, -0.52, 0.03]} scale={[1.05, 1.05, 0.06]} />
                  <mesh geometry={boxGeo} material={frameMat} position={[0, -0.04, 0.07]} scale={[0.06, 1.05, 0.04]} />
                  <mesh geometry={boxGeo} material={frameMat} position={[0, -0.72, 0.12]} scale={[1.4, 0.1, 0.22]} />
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
export const Tree: React.FC<{ position: V3; s?: number; color?: string }> = ({ position, s = 1, color = "#4f8f3a" }) => {
  const c2 = useMemo(() => new THREE.Color(color).offsetHSL(0.02, 0, -0.06).getStyle(), [color]);
  return (
    <group position={position} scale={s}>
      <mesh geometry={cylGeo} scale={[0.22, 2.0, 0.22]} castShadow>
        <Flat color="#5b4030" roughness={0.95} />
      </mesh>
      <mesh geometry={foliageGeo} position={[0, 2.7, 0]} scale={[1.4, 1.2, 1.4]} castShadow receiveShadow>
        <Flat color={color} roughness={0.9} />
      </mesh>
      <mesh geometry={foliageGeo} position={[0.6, 3.4, 0.2]} scale={[0.9, 0.85, 0.9]} castShadow receiveShadow>
        <Flat color={c2} roughness={0.9} />
      </mesh>
      <mesh geometry={foliageGeo} position={[-0.55, 3.2, -0.3]} scale={[0.85, 0.8, 0.85]} castShadow receiveShadow>
        <Flat color={c2} roughness={0.9} />
      </mesh>
    </group>
  );
};

/* ---------- Clouds: soft billboards, not blobs ---------- */
export const Cloud: React.FC<{ position: V3; s?: number; seed?: number; opacity?: number; tint?: string }> = ({ position, s = 1, seed = 1, opacity = 1, tint = "#ffffff" }) => {
  const puffs = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 5 }).map((_, i) => ({
      p: [(i - 2) * 1.3 + r() * 0.8, r() * 0.6 + (i === 2 ? 0.5 : 0), r() * 0.5] as V3,
      s: 2.4 + r() * 1.6,
      tex: cloudSprite((seed * 5 + i) % 8),
    }));
  }, [seed]);
  return (
    <group position={position} scale={s}>
      {puffs.map((pf, i) => (
        <sprite key={i} position={pf.p} scale={[pf.s * 1.4, pf.s, 1]}>
          <spriteMaterial map={pf.tex} color={tint} transparent opacity={opacity} depthWrite={false} fog />
        </sprite>
      ))}
    </group>
  );
};

/* ---------- Earth: textured globe, cloud layer, atmosphere ---------- */
const atmosphereMat = (color: string, power: number, intensity: number, side: THREE.Side) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side,
    blending: THREE.AdditiveBlending,
    uniforms: { glow: { value: new THREE.Color(color) }, power: { value: power }, intensity: { value: intensity } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 glow; uniform float power; uniform float intensity; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1.0 - abs(dot(vN, vV)), power); gl_FragColor = vec4(glow * f * intensity, f); }`,
  });
const rimFront = atmosphereMat("#6fb6ff", 3.0, 1.2, THREE.FrontSide);
const haloBack = atmosphereMat("#4d9cff", 4.0, 1.6, THREE.BackSide);
const sphereHi = new THREE.SphereGeometry(1, 128, 64);

export const Earth: React.FC<{ position: V3; radius: number; rotation?: number; glow?: boolean }> = ({ position, radius, rotation = 0, glow = true }) => {
  const { map, clouds } = earthTextures();
  return (
    <group position={position}>
      <group rotation={[0.41, rotation, 0.08]}>
        <mesh geometry={sphereHi} scale={radius}>
          <meshStandardMaterial map={map} roughness={0.75} metalness={0} />
        </mesh>
        <mesh geometry={sphereHi} scale={radius * 1.008} rotation={[0, rotation * 0.4, 0]}>
          <meshStandardMaterial map={clouds} transparent depthWrite={false} roughness={1} />
        </mesh>
      </group>
      {glow && (
        <>
          <mesh geometry={sphereHi} scale={radius * 1.012} material={rimFront} />
          <mesh geometry={sphereHi} scale={radius * 1.08} material={haloBack} />
        </>
      )}
    </group>
  );
};

/* ---------- Moon ---------- */
export const Moon: React.FC<{ position: V3; radius: number; rotation?: number }> = ({ position, radius, rotation = 0 }) => {
  const t = moonTex();
  return (
    <mesh geometry={sphereHi} position={position} scale={radius} rotation={[0.2, rotation, 0]}>
      <meshStandardMaterial map={t} bumpMap={t} bumpScale={3} roughness={0.95} />
    </mesh>
  );
};

/* ---------- Airliner ---------- */
// Swept tail fin: a tapered, back-raked profile extruded thin and centred on the fuselage.
const finGeo = (() => {
  const sh = new THREE.Shape();
  sh.moveTo(-3.7, 0.5);
  sh.lineTo(-5.5, 0.5);
  sh.lineTo(-6.1, 2.9);
  sh.lineTo(-5.3, 2.9);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  g.translate(0, 0, -0.07);
  g.computeVertexNormals();
  return g;
})();
const paint = new THREE.MeshPhysicalMaterial({ color: "#f4f6fa", roughness: 0.25, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.1 });
const livery = new THREE.MeshPhysicalMaterial({ color: "#f07a1a", roughness: 0.3, clearcoat: 1 });
const metal = new THREE.MeshStandardMaterial({ color: "#b8bec8", roughness: 0.3, metalness: 0.9 });
const windowMat = new THREE.MeshStandardMaterial({ color: "#1b2430", roughness: 0.1 });
export const Airliner: React.FC<{ position: V3; s?: number; rotation?: number }> = ({ position, s = 1, rotation = 0 }) => (
  <group position={position} scale={s} rotation={[0, rotation, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]} material={paint}>
      <capsuleGeometry args={[0.9, 9, 12, 32]} />
    </mesh>
    <mesh position={[2.4, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={livery}>
      <cylinderGeometry args={[0.912, 0.912, 0.5, 32, 1, true]} />
    </mesh>
    {Array.from({ length: 18 }).map((_, i) => (
      <mesh key={i} position={[-3.9 + i * 0.45, 0.28, 0.84]} scale={[0.12, 0.17, 0.05]} material={windowMat}>
        <sphereGeometry args={[1, 10, 8]} />
      </mesh>
    ))}
    <mesh position={[0.2, -0.35, 0]} scale={[2.2, 0.12, 11]} rotation={[0, -0.35, 0]} material={paint}>
      <boxGeometry />
    </mesh>
    {[-2.6, 2.6].map((z) => (
      <group key={z} position={[0.9, -0.75, z]} rotation={[0, 0, Math.PI / 2]}>
        <mesh material={paint}>
          <cylinderGeometry args={[0.38, 0.34, 1.5, 24]} />
        </mesh>
        <mesh position={[0, 0.76, 0]} material={metal}>
          <cylinderGeometry args={[0.3, 0.3, 0.02, 24]} />
        </mesh>
      </group>
    ))}
    <mesh geometry={finGeo} material={livery} />
    <mesh position={[-4.9, 0.3, 0]} scale={[1.2, 0.1, 4]} material={paint}>
      <boxGeometry />
    </mesh>
  </group>
);

/* ---------- Space station ---------- */
const panelMat = new THREE.MeshPhysicalMaterial({ color: "#2a2f5a", roughness: 0.25, metalness: 0.6, clearcoat: 1 });
const goldMat = new THREE.MeshStandardMaterial({ color: "#c9a24a", roughness: 0.35, metalness: 1 });
const whiteMat = new THREE.MeshStandardMaterial({ color: "#e9ebef", roughness: 0.55, metalness: 0.1 });
const trussMat = new THREE.MeshStandardMaterial({ color: "#a9adb6", roughness: 0.4, metalness: 0.8 });
export const SpaceStation: React.FC<{ position: V3; s?: number; rotation?: V3 }> = ({ position, s = 1, rotation = [0, 0, 0] }) => (
  <group position={position} scale={s} rotation={rotation}>
    <mesh scale={[16, 0.35, 0.35]} material={trussMat}>
      <boxGeometry />
    </mesh>
    {[-6.5, -4, 4, 6.5].map((x) =>
      [-1, 1].map((side) => (
        <group key={`${x}-${side}`} position={[x, 0, side * 3.4]}>
          <mesh scale={[1.9, 0.05, 5.6]} material={panelMat}>
            <boxGeometry />
          </mesh>
          {[-2, -1, 0, 1, 2].map((k) => (
            <mesh key={k} position={[0, 0.03, k * 1.05]} scale={[1.9, 0.02, 0.05]} material={goldMat}>
              <boxGeometry />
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
      <mesh key={i} position={[x, y, z]} rotation={[Math.PI / 2, 0, i === 0 ? Math.PI / 2 : 0]} material={whiteMat}>
        <cylinderGeometry args={[0.55, 0.55, len, 24]} />
      </mesh>
    ))}
    <mesh position={[0, 0.9, 0]} scale={[1.4, 0.05, 1.2]} material={whiteMat}>
      <boxGeometry />
    </mesh>
  </group>
);

/* ---------- Weather balloon ---------- */
export const Balloon: React.FC<{ position: V3; s?: number }> = ({ position, s = 1 }) => (
  <group position={position} scale={s}>
    <mesh position={[0, 3, 0]} scale={[1.6, 1.9, 1.6]}>
      <sphereGeometry args={[1, 48, 32]} />
      <meshPhysicalMaterial color="#f4efe6" roughness={0.35} clearcoat={0.6} />
    </mesh>
    <mesh position={[0, 0.3, 0]} scale={[0.01, 1.4, 0.01]}>
      <cylinderGeometry args={[1, 1, 1, 6]} />
      <meshBasicMaterial color="#cccccc" />
    </mesh>
    <mesh position={[0, -0.5, 0]} scale={[0.45, 0.35, 0.45]}>
      <boxGeometry />
      <Flat color="#e8e2d6" roughness={0.7} />
    </mesh>
  </group>
);

/* ---------- Bird ---------- */
export const Bird: React.FC<{ position: V3; flap: number; s?: number; rotation?: number }> = ({ position, flap, s = 1, rotation = 0 }) => {
  const a = Math.sin(flap) * 0.7;
  return (
    <group position={position} scale={s} rotation={[0, rotation, 0]}>
      <mesh scale={[0.5, 0.2, 0.2]}>
        <sphereGeometry args={[1, 16, 12]} />
        <Flat color="#6b7180" roughness={0.8} />
      </mesh>
      <mesh position={[0.45, 0.08, 0]} scale={0.13}>
        <sphereGeometry args={[1, 16, 12]} />
        <Flat color="#4d5360" />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} rotation={[side * a, 0, 0]}>
          <mesh position={[0, 0, side * 0.5]} scale={[0.32, 0.03, 0.6]}>
            <sphereGeometry args={[1, 12, 8]} />
            <Flat color="#7f8796" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/* ---------- Garden gnome ---------- */
export const Gnome: React.FC<{ position: V3; rotation?: number }> = ({ position, rotation = 0 }) => (
  <group position={position} rotation={[0, rotation, 0]} scale={0.55}>
    <mesh geometry={cylGeo} scale={[0.22, 0.35, 0.22]} castShadow>
      <Flat color="#3c6fd1" roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.48, 0]} scale={0.17} castShadow>
      <sphereGeometry args={[1, 24, 16]} />
      <Flat color="#f0c4a0" roughness={0.45} />
    </mesh>
    <mesh geometry={coneGeo} position={[0, 0.3, 0.1]} scale={[0.16, 0.25, 0.1]} rotation={[Math.PI, 0, 0]}>
      <Flat color="#f6f4ee" roughness={0.5} />
    </mesh>
    <mesh geometry={coneGeo} position={[0, 0.56, 0]} scale={[0.19, 0.42, 0.19]} castShadow>
      <Flat color="#d42a3a" roughness={0.4} />
    </mesh>
  </group>
);

/* ---------- Flag ---------- */
export const Flag: React.FC<{ position: V3; raise: number; wave: number }> = ({ position, raise, wave }) => {
  const cloth = useMemo(() => new THREE.PlaneGeometry(0.8, 0.5, 16, 8), []);
  useLayoutEffect(() => {
    const pos = cloth.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + 0.4;
      pos.setZ(i, Math.sin(x * 7 - wave * 2) * 0.05 * x);
    }
    pos.needsUpdate = true;
    cloth.computeVertexNormals();
  }, [cloth, wave]);
  return (
    <group position={position}>
      <mesh position={[0, 0.9 * raise, 0]} scale={[0.02, 1.8 * raise, 0.02]} castShadow>
        <cylinderGeometry args={[1, 1, 1, 12]} />
        <Flat color="#d9d9d9" metalness={1} roughness={0.3} />
      </mesh>
      {raise > 0.95 && (
        <group position={[0.42, 1.55, 0]}>
          <mesh geometry={cloth} castShadow>
            <meshStandardMaterial color="#f07a1a" roughness={0.8} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0, 0.03]} scale={[0.11, 0.11, 0.01]}>
            <sphereGeometry args={[1, 16, 8]} />
            <Flat color="#3e9a3a" />
          </mesh>
        </group>
      )}
    </group>
  );
};

/* ---------- Nebula: a soft, colourful deep-space backdrop ---------- */
export const Nebula: React.FC<{ radius?: number; intensity?: number }> = ({ radius = 2900, intensity = 1 }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { intensity: { value: 1 } },
        vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform float intensity; varying vec3 vDir;
          float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
          float n(vec3 p){ vec3 i=floor(p); vec3 f=fract(p); f=f*f*(3.0-2.0*f);
            return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                       mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
          float fbm(vec3 p){ float s=0.0; float a=0.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=0.5; } return s; }
          void main(){
            vec3 d = vDir * 2.2;
            float a = fbm(d + 1.7);
            float b = fbm(d * 1.6 + 9.0);
            float band = exp(-pow(vDir.y * 2.2 - 0.3 + (a - 0.5) * 1.4, 2.0));
            vec3 col = vec3(0.012, 0.01, 0.03);
            col += vec3(0.45, 0.12, 0.55) * pow(a, 3.0) * band * 1.6;
            col += vec3(0.08, 0.35, 0.6) * pow(b, 3.5) * (0.4 + band) * 1.4;
            col += vec3(0.9, 0.35, 0.2) * pow(a * b, 4.0) * band * 2.0;
            gl_FragColor = vec4(col * intensity, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  useLayoutEffect(() => {
    mat.uniforms.intensity.value = intensity;
  }, [mat, intensity]);
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat} renderOrder={-11} frustumCulled={false}>
      <sphereGeometry args={[radius, 48, 24]} />
    </mesh>
  );
};

/* ---------- Dust puff: soft sprites that billow out and fade ---------- */
export const DustPuff: React.FC<{ k: number; count?: number; spread?: number; size?: number; lift?: number; color?: string; opacity?: number; seed?: number }> = ({
  k, count = 14, spread = 1.6, size = 0.5, lift = 0.5, color = "#cfc8bd", opacity = 0.7, seed = 3,
}) => {
  const parts = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }).map((_, i) => ({
      a: (i / count) * Math.PI * 2 + r() * 0.4,
      d: 0.6 + r() * 0.6,
      up: 0.3 + r() * 0.7,
      s: 0.7 + r() * 0.6,
      tex: cloudSprite((seed + i) % 8),
    }));
  }, [count, seed]);
  if (k <= 0 || k >= 1) return null;
  const e = 1 - Math.pow(1 - k, 3);
  return (
    <>
      {parts.map((p, i) => (
        <sprite
          key={i}
          position={[Math.cos(p.a) * (0.15 + e * spread * p.d), size * 0.3 + e * lift * p.up, Math.sin(p.a) * (0.15 + e * spread * p.d) * 0.7]}
          scale={[size * p.s * (0.5 + e * 1.4), size * p.s * (0.4 + e), 1]}
        >
          <spriteMaterial map={p.tex} color={color} transparent opacity={opacity * (1 - k) * Math.min(1, k * 8)} depthWrite={false} />
        </sprite>
      ))}
    </>
  );
};
