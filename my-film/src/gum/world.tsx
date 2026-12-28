import { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { House, Tree, foliageGeo } from "../hop/props";
import { fbm3 } from "../hop/textures";
import { V3, hash } from "../kit";

/* ---------------- the gum ---------------- */
const SPH = new THREE.SphereGeometry(1, 160, 110);
const gumMat = (side: THREE.Side) => {
  const u = { uThin: { value: 0 }, uT: { value: 0 }, uWob: { value: 0 }, uHole: { value: -2 } };
  const m = new THREE.MeshPhysicalMaterial({ color: "#ff4f9e", roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, transparent: true, side, depthWrite: side === THREE.FrontSide, envMapIntensity: 1.3, emissive: "#ff2f86", emissiveIntensity: 0.14 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uT,uWob; varying vec3 vO;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n vO=position; transformed*=1.0+uWob*(sin(position.x*3.0+uT*9.0)*sin(position.y*4.0-uT*7.0)+0.6*sin(position.z*5.0+uT*11.0));");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform float uThin,uT; varying vec3 vO;
        float hh(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.0-2.0*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float sw=n3(vO*vec3(3.0,7.0,3.0)+n3(vO*4.0)*2.2); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.0,0.42,0.68),smoothstep(0.35,0.8,sw)*0.55); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.86,0.10,0.42),smoothstep(0.62,0.95,n3(vO*9.0+3.0))*0.4);`)
      .replace("#include <opaque_fragment>", `
        float fr=1.0-abs(dot(normalize(vViewPosition),normal)); float body=mix(0.93,0.10,uThin)+0.12*(sw-0.5)*(1.0-uThin*0.4);
        diffuseColor.a=clamp(body+(1.0-body)*pow(fr,mix(1.6,2.6,uThin))+dot(outgoingLight,vec3(0.2))*step(1.05,max(outgoingLight.r,outgoingLight.g)),0.0,1.0);
        // thin film: oil-slick colours creep in at the rim
        vec3 film=0.5+0.5*cos(6.2831*(fr*2.2+sw*0.8+vec3(0.0,0.33,0.67))); outgoingLight=mix(outgoingLight,outgoingLight*0.55+film*vec3(1.0,0.55,0.85)*0.55,uThin*smoothstep(0.35,0.95,fr)*0.6);
        #include <opaque_fragment>`);
  };
  return { m, u };
};
export const Bubble: React.FC<{ at: V3; r: number; t: number; thin: number; wob?: number; shadow?: boolean }> = ({ at, r, t, thin, wob = 0.012, shadow = true }) => {
  const [a, b] = useMemo(() => [gumMat(THREE.BackSide), gumMat(THREE.FrontSide)], []);
  useLayoutEffect(() => {
    for (const x of [a, b]) {
      x.u.uThin.value = thin;
      x.u.uT.value = t;
      x.u.uWob.value = wob;
    }
  });
  useEffect(() => () => [a, b].forEach((x) => x.m.dispose()), [a, b]);
  return (
    <group position={at} scale={r}>
      <mesh geometry={SPH} material={a.m} renderOrder={4} frustumCulled={false} />
      <mesh geometry={SPH} material={b.m} renderOrder={5} castShadow={shadow} frustumCulled={false} />
    </group>
  );
};
export const GOO = new THREE.MeshPhysicalMaterial({ color: "#ff5aa6", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2, emissive: "#ff2f86", emissiveIntensity: 0.1 });

/* ---------------- the street ---------------- */
const HOUSES: [number, number, number, string, string, number][] = [
  [-15, -13, 0.05, "#f3e6cf", "#8d4a3a", 6.4],
  [-3.5, -16, -0.04, "#dfe9ef", "#5b6370", 7],
  [9, -14, 0.03, "#ffd9c2", "#7a4038", 6.4],
  [22, -17, -0.06, "#e8efd8", "#4f5a52", 7.4],
  [-28, -17, 0.08, "#efe0e8", "#6a4a52", 7],
  [35, -15, 0, "#f7ecd0", "#81483a", 6.6],
  [-14, 26, Math.PI, "#dfe9ef", "#8d4a3a", 7],
  [4, 27, Math.PI + 0.05, "#f3e6cf", "#5b6370", 6.6],
  [20, 26, Math.PI, "#e8efd8", "#7a4038", 7],
];
export const Street: React.FC<{ goo?: number }> = ({ goo = 0 }) => (
  <group>
    {HOUSES.map(([x, z, r, wall, roof, w], i) => (
      <group key={i}>
        <House position={[x, 0, z]} rotation={r} w={w} h={5} d={5.4} wall={wall} roof={roof} door={["#2f6fdb", "#d8433b", "#2f9e62"][i % 3]} brick={i % 2 === 0} />
        {goo > 0 && <Drape at={[x, 0, z]} w={w} k={i} />}
      </group>
    ))}
    {TREES.map(([x, z, s], i) => (
      <Tree key={i} position={[x, 0, z]} s={s} color={["#4f8f3a", "#5d9a3d", "#3f7f35"][i % 3]} />
    ))}
    <Fence />
  </group>
);
const TREES: [number, number, number][] = [[-9.5, -10, 1.3], [3.2, -11.5, 1.1], [15.5, -11, 1.4], [-21.5, -12, 1.25], [28.5, -12, 1.2], [-7, 21, 1.3], [12, 22, 1.2], [-24, 20, 1.4], [30, 20, 1.3], [-34, -4, 1.5], [40, -3, 1.5]];
const PICKET = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.05, 0);
  s.lineTo(0.05, 0);
  s.lineTo(0.05, 0.62);
  s.lineTo(0, 0.7);
  s.lineTo(-0.05, 0.62);
  return new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false });
})();
const white = new THREE.MeshStandardMaterial({ color: "#f7f4ec", roughness: 0.7 });
const Fence: React.FC = () => {
  const m = useMemo(() => {
    const im = new THREE.InstancedMesh(PICKET, white, 170);
    const o = new THREE.Object3D();
    for (let i = 0; i < 170; i++) {
      o.position.set(-14 + i * 0.17, 0, -4.6);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    }
    im.castShadow = true;
    im.receiveShadow = true;
    return im;
  }, []);
  return (
    <>
      <primitive object={m} />
      {[0.18, 0.47].map((y) => (
        <mesh key={y} position={[0.4, y, -4.61]} material={white} castShadow>
          <boxGeometry args={[29, 0.05, 0.03]} />
        </mesh>
      ))}
    </>
  );
};
/** gum hanging off a roof */
const Drape: React.FC<{ at: V3; w: number; k: number }> = ({ at, w, k }) => (
  <group position={at}>
    <mesh geometry={foliageGeo} material={GOO} position={[0, 6.3, 0]} scale={[w * 0.66, 1.5, 3.9]} rotation={[0, k, 0]} castShadow />
    {Array.from({ length: 11 }).map((_, i) => {
      const x = (i / 10 - 0.5) * w * 1.08;
      const l = 0.6 + 2.6 * hash(i * 3 + k * 17) ** 1.6;
      return (
        <group key={i} position={[x, 5.5, 3.15]}>
          <mesh material={GOO} position={[0, -l / 2, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.07, l, 10]} />
          </mesh>
          <mesh material={GOO} position={[0, -l, 0]} scale={[0.15, 0.24, 0.15]} castShadow>
            <sphereGeometry args={[1, 14, 10]} />
          </mesh>
        </group>
      );
    })}
  </group>
);
/** puddles and strings across the garden */
export const Mess: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {Array.from({ length: 26 }).map((_, i) => {
      const a = hash(i * 5) * 6.28;
      const r = 2.6 + 8 * hash(i * 7);
      const s = 0.4 + 1.3 * hash(i * 11);
      return <mesh key={i} geometry={SPH} material={GOO} position={[Math.cos(a) * r, 0, -Math.abs(Math.sin(a) * r) * 0.8 + 0.6]} scale={[s, 0.07 + 0.08 * hash(i * 13), s * 0.8]} rotation={[0, a, 0]} receiveShadow castShadow />;
    })}
    {/* late blobs still raining down */}
    {Array.from({ length: 34 }).map((_, i) => {
      const y = 1.2 + 9 * hash(i * 3 + 1) - 7.5 * t;
      if (y < 0.05) return null;
      const s = 0.05 + 0.16 * hash(i * 9);
      return (
        <mesh key={i} material={GOO} position={[(hash(i * 17) - 0.5) * 7, y, (hash(i * 19) - 0.65) * 7]} scale={[s, s * 1.7, s]} castShadow>
          <sphereGeometry args={[1, 14, 12]} />
        </mesh>
      );
    })}
  </group>
);

/* ---------------- Everest: 8.85 km ---------------- */
const peak = (() => {
  const g = new THREE.ConeGeometry(1, 1, 150, 110, true);
  g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const ridge = Math.abs(fbm3(Math.cos(a) * 2.4 + 5, y * 2.2, Math.sin(a) * 2.4, 5)) * 2;
    const fine = fbm3(Math.cos(a) * 9, y * 9, Math.sin(a) * 9, 3);
    const rad = Math.hypot(p.getX(i), p.getZ(i)) * (0.72 + 0.75 * ridge + 0.2 * fine);
    const yy = y - (1 - y) * 0.16 * ridge;
    p.setXYZ(i, Math.cos(a) * rad, yy, Math.sin(a) * rad);
    const snow = Math.min(1, Math.max(0, (yy - 0.36 + fine * 0.35 - ridge * 0.25) * 4));
    c.set("#4b4640").lerp(new THREE.Color("#6b6256"), Math.max(0, fine + 0.4)).lerp(new THREE.Color("#ffffff"), snow);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
})();
export const Everest: React.FC<{ at: V3; rise: number }> = ({ at, rise }) => (
  <mesh geometry={peak} position={at} scale={[7200, 8849 * Math.max(0.001, rise), 7200]} castShadow receiveShadow>
    <meshStandardMaterial vertexColors roughness={0.9} side={THREE.DoubleSide} />
  </mesh>
);

export const Pin: React.FC = () => (
  <group rotation={[0, 0, 0]}>
    <mesh castShadow position={[0, 0.2, 0]}>
      <cylinderGeometry args={[0.002, 0.015, 0.62, 10]} />
      <meshStandardMaterial color="#e8edf2" metalness={1} roughness={0.12} />
    </mesh>
    <mesh castShadow position={[0, -0.1, 0]}>
      <sphereGeometry args={[0.075, 20, 14]} />
      <meshPhysicalMaterial color="#2f7bff" roughness={0.2} clearcoat={1} />
    </mesh>
  </group>
);
/** shreds of film flying outwards when it goes */
export const Shreds: React.FC<{ a: number; r: number; at: V3 }> = ({ a, r, at }) => (
  <group position={at}>
    {Array.from({ length: 240 }).map((_, i) => {
      const y = 1 - (2 * (i + 0.5)) / 240;
      const p = i * 2.39996;
      const q = Math.sqrt(1 - y * y);
      const k = r * (1 + a * (0.5 + 1.1 * hash(i)));
      const s = r * (0.05 + 0.2 * hash(i * 3) ** 2) * (1 - 0.5 * a);
      return <mesh key={i} geometry={foliageGeo} material={GOO} position={[Math.cos(p) * q * k, y * k, Math.sin(p) * q * k]} scale={[s, s * 0.12, s * 0.7]} rotation={[y * 2 + a * 5 * hash(i * 5), p + a * 3, hash(i) * 6]} />;
    })}
  </group>
);
