import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { rockGeo } from "../hop/props";
import { V3, hash, lerp } from "../kit";
import { GLSL_NOISE, Trees, woods } from "../kit/nature";
import { Sea, SeaSky } from "../kit/sea";
import { Sun } from "../core/rig";

export const FRONT = 2.75; // the glass front of the cutaway
export const wave = (x: number, t: number) => 0.045 * Math.sin(x * 2.1 + t * 2.4) + 0.028 * Math.sin(x * 4.7 - t * 3.1) + 0.014 * Math.sin(x * 9.3 + t * 4.3);
const SUN: V3 = [0.5, 0.55, 0.45];
const HOR = "#a9dcf7";

/** the front face of the water: a wavy line on top, bluer and thicker with depth */
export const Cut: React.FC<{ t: number; z?: number; k?: number; amp?: number }> = ({ t, z = FRONT, k = 1, amp = 1 }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { t: { value: 0 }, k: { value: 1 }, amp: { value: 1 } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${GLSL_NOISE} varying vec3 vW; uniform float t,k,amp; void main(){ float x=vW.x; float y=amp*(0.045*sin(x*2.1+t*2.4)+0.028*sin(x*4.7-t*3.1)+0.014*sin(x*9.3+t*4.3)); float d=y-vW.y; if(d<0.0) discard;
      float ca=pow(fb(vec2(x*1.3+vW.y*0.5+t*0.22,vW.y*1.1-t*0.3)),2.0); vec3 c=mix(vec3(0.10,0.62,0.72),vec3(0.01,0.13,0.30),smoothstep(0.0,5.5,d)); c+=vec3(0.25,0.5,0.5)*ca*exp(-d*0.5);
      float line=smoothstep(0.075,0.035,d); float a=mix(0.12,0.56,smoothstep(0.0,5.0,d))*k; c=mix(c,vec3(0.93,1.0,1.0),line*0.9); a=max(a,line*0.92);
      gl_FragColor=vec4(c,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }), []);
  useLayoutEffect(() => { m.uniforms.t.value = t; m.uniforms.k.value = k; m.uniforms.amp.value = amp; });
  return <mesh material={m} position={[0, -9.7, z]} renderOrder={20}><planeGeometry args={[60, 20, 1, 1]} /></mesh>;
};

const bub = new THREE.SphereGeometry(1, 12, 9);
/** a stream of wobbling bubbles rising from `at` */
export const Bubbles: React.FC<{ t: number; at: V3; n?: number; w?: number; h?: number; size?: number; seed?: number; top?: number; k?: number }> = ({ t, at, n = 60, w = 0.8, h = 3, size = 0.045, seed = 0, top = 0, k = 1 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const sp = 0.35 + 0.4 * hash(i * 3 + seed);
      const u = (t * sp + hash(i * 5 + seed)) % 1;
      const c = Math.floor(t * sp + hash(i * 5 + seed));
      const y = at[1] + h * u;
      o.position.set(at[0] + (hash(i * 7 + c + seed) - 0.5) * w * (0.5 + u) + 0.05 * Math.sin(t * 7 + i), y, at[2] + (hash(i * 11 + c + seed) - 0.5) * w * (0.5 + u));
      const s = y > top || hash(i * 17) > k ? 0 : 0.62 * size * (0.35 + hash(i * 13 + c)) * (0.7 + 0.6 * u);
      o.scale.set(s * 1.12, s * (0.9 + 0.1 * Math.sin(t * 11 + i)), s * 1.12);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[bub, undefined, n]} frustumCulled={false}><meshPhysicalMaterial color="#eafcff" roughness={0.05} clearcoat={1} emissive="#8fe3f0" emissiveIntensity={0.35} transparent opacity={0.5} depthWrite={false} /></instancedMesh>;
};
const rays = new THREE.PlaneGeometry(1, 1);
export const Rays: React.FC<{ t: number; at?: V3; k?: number }> = ({ t, at = [0, 0, 0], k = 1 }) => (
  <group position={at}>{Array.from({ length: 9 }).map((_, i) => <mesh key={i} geometry={rays} position={[-5 + i * 1.25 + 0.5 * Math.sin(t * 0.5 + i), -4.7, -2.4 - (i % 3)]} rotation={[0, 0, 0.26 + 0.05 * Math.sin(t * 0.7 + i * 2)]} scale={[0.35 + 0.5 * hash(i), 8.5, 1]} renderOrder={12}><meshBasicMaterial color="#9ff3ff" transparent opacity={k * (0.05 + 0.05 * Math.sin(t * 1.3 + i * 1.9))} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>)}</group>
);
const weedG = (() => { const g = new THREE.ConeGeometry(0.06, 1, 6, 6); g.translate(0, 0.5, 0); return g; })();
const TREES = woods({ z0: -95, z1: -60, gap: 0, depth: 70, n: 130, h: [6, 13], seed: 9 }).map((q) => ({ ...q, y: 0.6 }));
/** the lake in section: sky, far bank, surface, the wall of water behind, and the bed */
export const Lake: React.FC<{ t: number; under?: number; floor?: number; ring?: { c: [number, number]; r: number; a: number; w: number }; foam?: { c: [number, number]; r: number; k: number }; clip?: number; dive?: number }> = ({ t, under = 1, floor = -6.2, ring, foam, clip = -0.75, dive = 0 }) => {
  const wall = useMemo(() => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    uniforms: { t: { value: 0 } },
    fragmentShader: `${GLSL_NOISE} varying vec3 vW; uniform float t; void main(){ float d=-vW.y; vec3 c=mix(mix(vec3(0.10,0.66,0.72),vec3(0.62,0.97,0.98),smoothstep(0.0,3.0,-d)),vec3(0.012,0.12,0.27),smoothstep(-0.2,6.5,d)); float r=fb(vec2(vW.x*0.35+vW.y*0.1+t*0.05,t*0.12)); c+=vec3(0.18,0.42,0.42)*smoothstep(0.45,0.85,r)*exp(-d*0.33); gl_FragColor=vec4(c,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }), []);
  useLayoutEffect(() => { wall.uniforms.t.value = t; });
  return (
    <>
      <SeaSky t={t} sun={SUN} zenith="#1f74dc" horizon={HOR} glow="#fff0c0" cloud={0.9} env={0.7} />
      <hemisphereLight args={["#e2f2ff", "#2c7f8a", 0.95]} />
      <Sun target={[0, 0, 0]} dir={[0.5, 0.8, 0.62]} size={7} dist={30} color="#ffedcf" intensity={3.1} />
      <directionalLight position={[-4, 1, 6]} intensity={0.8} color="#bfeaff" />
      <Sea t={t} sun={SUN} amp={0.055} len={0.75} deep="#0a5f78" shallow="#33c2c4" zenith="#3f8fe0" horizon={HOR} haze={0.006} ring={ring} foam={foam} clip={clip} />
      <Trees list={TREES} haze={HOR} density={0.0035} shadow={false} />
      <mesh position={[0, -0.1, -78]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[400, 40]} /><meshStandardMaterial color="#6d8a45" /></mesh>
      {under > 0 && (
        <>
          <mesh material={wall} position={[0, -5 + 13 * dive, -9]} scale={[1, 1 + 3 * dive, 1]}><planeGeometry args={[400, 10]} /></mesh>
          <Rays t={t} k={under} />
          <mesh position={[0, floor, -3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 14]} /><meshStandardMaterial color="#b49a63" roughness={1} /></mesh>
          {Array.from({ length: 22 }).map((_, i) => <mesh key={i} geometry={rockGeo} position={[(hash(i * 3) - 0.5) * 13, floor + 0.05, -6 + 7.5 * hash(i * 5)]} scale={0.14 + 0.45 * hash(i * 7) ** 2} rotation={[i, i * 2, 0]} castShadow receiveShadow><meshStandardMaterial color={["#7f8f86", "#5f756f", "#a08d6a"][i % 3]} roughness={0.95} /></mesh>)}
          {Array.from({ length: 26 }).map((_, i) => <mesh key={i} geometry={weedG} position={[(hash(i * 3 + 50) - 0.5) * 11, floor, -5.5 + 6.5 * hash(i * 5 + 50)]} rotation={[0.1 * Math.sin(t + i), 0, 0.22 * Math.sin(t * 1.1 + i * 1.7)]} scale={[1, 0.7 + 1.5 * hash(i * 9), 1]}><meshStandardMaterial color={i % 2 ? "#2f9a6a" : "#57b45a"} roughness={0.8} /></mesh>)}
        </>
      )}
    </>
  );
};
/** water inside the cabin, in the car's own space. `y` is the level */
export const Cabin: React.FC<{ y: number; t: number }> = ({ y, t }) => y <= 0.36 ? null : (
  <group>
    <mesh position={[0, (y + 0.34) / 2, -0.1]} renderOrder={9}><boxGeometry args={[1.46, y - 0.34, 1.75]} /><meshPhysicalMaterial color="#1fa3b5" transparent opacity={0.46} roughness={0.08} depthWrite={false} /></mesh>
    <mesh position={[0, y, -0.1]} rotation={[-Math.PI / 2 + 0.02 * Math.sin(t * 5), 0.025 * Math.sin(t * 6), 0]} renderOrder={10}><planeGeometry args={[1.46, 1.75, 1, 1]} /><meshPhysicalMaterial color="#c9fbff" transparent opacity={0.55} roughness={0.05} clearcoat={1} depthWrite={false} side={THREE.DoubleSide} /></mesh>
  </group>
);
/** a seat belt across somebody's front; `k` 1 = on, 0 = gone back into the pillar */
export const Belt: React.FC<{ at: V3; side: number; k: number }> = ({ at, side, k }) => {
  if (k <= 0.02) return null;
  const pts = Array.from({ length: 15 }).map((_, i) => { const u = (i / 14) * k; const a = lerp(-1, 1, u); return new THREE.Vector3(at[0] - side * -0.3 * a, at[1] + 0.86 - 0.52 * u, at[2] + 0.42 * Math.sqrt(Math.max(0.05, 1 - (a * 0.86) ** 2))); });
  return <mesh castShadow><tubeGeometry args={[new THREE.CatmullRomCurve3(pts), 30, 0.032, 6, false]} /><meshStandardMaterial color="#22262f" roughness={0.6} /></mesh>;
};
const wood = new THREE.MeshStandardMaterial({ color: "#a87646", roughness: 0.9 });
export const Jetty: React.FC<{ x: number; z: number; len?: number; w?: number; y?: number }> = ({ x, z, len = 3, w = 1.6, y = 0.42 }) => (
  <group position={[x, 0, z]}>
    {Array.from({ length: Math.round(len / 0.24) }).map((_, i) => <mesh key={i} material={wood} position={[-len / 2 + i * 0.24 + 0.12, y - 0.04 + 0.01 * hash(i), 0]} castShadow receiveShadow><boxGeometry args={[0.215, 0.07, w]} /></mesh>)}
    {[-1, 1].flatMap((a) => [-1, 1].map((b) => <mesh key={`${a}${b}`} material={wood} position={[a * (len / 2 - 0.25), y - 1.6, b * (w / 2 - 0.12)]} castShadow><cylinderGeometry args={[0.09, 0.1, 3.8, 12]} /></mesh>))}
  </group>
);
/** arrows of water pressure leaning on a door */
export const Push: React.FC<{ t: number; x: number; side: number; k: number; y: number }> = ({ t, x, side, k, y }) => (
  <>{[0, 1, 2, 3].map((i) => {
    const s = k * (0.55 + 0.16 * i);
    const push = 0.09 * Math.sin(t * 9 - i * 0.5);
    return (
      <group key={i} position={[x + side * (0.42 + push), y - i * 0.19, 0.55 - 0.32 * (i % 2)]} rotation={[0, 0, side * Math.PI / 2]} scale={s}>
        <mesh position={[0, 0.1, 0]}><coneGeometry args={[0.16, 0.26, 18]} /><meshStandardMaterial color="#ff4b33" emissive="#ff2a12" emissiveIntensity={0.55} roughness={0.35} /></mesh>
        <mesh position={[0, -0.18, 0]}><cylinderGeometry args={[0.07, 0.07, 0.34, 14]} /><meshStandardMaterial color="#ff4b33" emissive="#ff2a12" emissiveIntensity={0.55} roughness={0.35} /></mesh>
      </group>
    );
  })}</>
);
