import { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { V3, hash } from "../kit";

const steel = new THREE.MeshStandardMaterial({ color: "#c6d0da", metalness: 0.9, roughness: 0.25 });
const pad = new THREE.MeshPhysicalMaterial({ color: "#2f7bff", roughness: 0.4, clearcoat: 0.6 });
const mat = new THREE.MeshStandardMaterial({ color: "#1b1e26", roughness: 0.75, side: THREE.DoubleSide });
export const RIM = 0.62;
/** sag: metres the middle hangs below the rim. rip 0..1 opens it up. */
export const Trampoline: React.FC<{ sag: number; rip?: number }> = ({ sag, rip = 0 }) => {
  const g = useMemo(() => {
    const pts = Array.from({ length: 30 }).map((_, i) => {
      const r = rip * 0.75 + (i / 29) * (1.62 - rip * 0.75);
      const k = r / 1.62;
      return new THREE.Vector2(r, RIM - sag * Math.exp(-((k / 0.42) ** 2)) * (1 - k * k) - rip * 0.5 * (1 - k));
    });
    const l = new THREE.LatheGeometry(pts, 72);
    l.computeVertexNormals();
    return l;
  }, [sag, rip]);
  useEffect(() => () => g.dispose(), [g]);
  return (
    <group>
      <mesh geometry={g} material={mat} castShadow receiveShadow />
      <mesh position={[0, RIM, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.42]} material={pad} castShadow receiveShadow>
        <torusGeometry args={[1.78, 0.15, 16, 90]} />
      </mesh>
      <mesh position={[0, RIM - 0.08, 0]} rotation={[Math.PI / 2, 0, 0]} material={steel} castShadow>
        <torusGeometry args={[1.86, 0.045, 10, 90]} />
      </mesh>
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.86, RIM / 2 - 0.04, Math.sin(a) * 1.86]} material={steel} castShadow>
            <cylinderGeometry args={[0.035, 0.035, RIM, 12]} />
          </mesh>
        );
      })}
    </group>
  );
};

const paint = new THREE.MeshPhysicalMaterial({ color: "#ff4438", roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06, metalness: 0.15 });
const paint2 = new THREE.MeshPhysicalMaterial({ color: "#38b6ff", roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06, metalness: 0.15 });
const glass = new THREE.MeshPhysicalMaterial({ color: "#1c2a38", roughness: 0.05, clearcoat: 1, metalness: 0.2 });
const rubber = new THREE.MeshStandardMaterial({ color: "#17181c", roughness: 0.85 });
const B1 = new RoundedBoxGeometry(3.7, 0.72, 1.7, 5, 0.22);
const B2 = new RoundedBoxGeometry(2.1, 0.72, 1.46, 5, 0.24);
const B3 = new RoundedBoxGeometry(1.75, 0.46, 1.5, 4, 0.12);
const lampM = new THREE.MeshBasicMaterial({ color: "#fff3cf", toneMapped: false });
/** a small hatchback; k 0..1 = how crushed it is */
export const Hatch: React.FC<{ position: V3; rotation?: number; k: number; blue?: boolean }> = ({ position, rotation = 0, k, blue }) => {
  const p = blue ? paint2 : paint;
  const sy = 1 - 0.55 * k;
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <group position={[0, 0.34 * (1 - k), 0]} scale={[1 + 0.05 * k, 1, 1 + 0.1 * k]}>
        <mesh geometry={B1} material={p} position={[0, 0.36 * sy, 0]} scale={[1, sy, 1]} rotation={[0, 0, 0.02 * k]} castShadow receiveShadow />
        <mesh geometry={B2} material={p} position={[-0.2, 0.72 * sy + 0.26 * (1 - 0.85 * k), 0]} scale={[1, 1 - 0.85 * k, 1]} castShadow receiveShadow />
        <mesh geometry={B3} material={glass} position={[-0.2, 0.72 * sy + 0.26 * (1 - 0.85 * k), 0]} scale={[1.24, 1 - 0.85 * k, 1]} />
        {[-0.55, 0.55].map((z) => (
          <mesh key={z} material={lampM} position={[1.83, 0.42 * sy, z]} scale={[0.06, 0.11 * sy, 0.17]}>
            <sphereGeometry args={[1, 16, 12]} />
          </mesh>
        ))}
      </group>
      {[[1.15, 0.78], [1.15, -0.78], [-1.15, 0.78], [-1.15, -0.78]].map(([x, z], i) => (
        <group key={i} position={[x * (1 + 0.12 * k), 0.33 * (1 - 0.72 * k), z * (1 + 0.35 * k)]} rotation={[Math.sign(z) * 1.05 * k, 0, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={rubber} castShadow>
            <cylinderGeometry args={[0.33, 0.33, 0.24, 28]} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={steel}>
            <cylinderGeometry args={[0.19, 0.19, 0.26, 16]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** cracked ground: radial crack lines that grow with every slam */
export const Cracks: React.FC<{ r: number; at?: V3; seed?: number }> = ({ r, at = [0, 0, 0], seed = 1 }) => {
  const g = useMemo(() => {
    const pos: number[] = [];
    for (let i = 0; i < 15; i++) {
      let a = (i / 15) * Math.PI * 2 + hash(i + seed) * 0.4;
      let x = Math.cos(a) * 0.25;
      let z = Math.sin(a) * 0.25;
      const n = 6;
      const L = (0.55 + 0.6 * hash(i * 3 + seed)) / n;
      for (let j = 0; j < n; j++) {
        a += (hash(i * 7 + j * 3 + seed) - 0.5) * 1.0;
        const x2 = x + Math.cos(a) * L;
        const z2 = z + Math.sin(a) * L;
        const w = 0.007 * (1 - j / n);
        const w2 = 0.007 * (1 - (j + 1) / n);
        const nx = -Math.sin(a);
        const nz = Math.cos(a);
        const A = [x + nx * w, z + nz * w];
        const B = [x - nx * w, z - nz * w];
        const C = [x2 + nx * w2, z2 + nz * w2];
        const D = [x2 - nx * w2, z2 - nz * w2];
        for (const p of [A, B, C, B, D, C]) pos.push(p[0], 0, p[1]);
        x = x2;
        z = z2;
      }
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return q;
  }, [seed]);
  if (r <= 0) return null;
  return (
    <mesh geometry={g} position={[at[0], at[1] + 0.012, at[2]]} scale={[r, 1, r]}>
      <meshBasicMaterial color="#1d160e" side={THREE.DoubleSide} transparent opacity={0.85} />
    </mesh>
  );
};

/** a thunderstorm the size of a football, because that is all the sky that is left */
const grey = new THREE.MeshStandardMaterial({ color: "#6d7788", roughness: 1 });
export const Storm: React.FC<{ at: V3; zap: number; t: number }> = ({ at, zap, t }) => (
  <group position={at} scale={0.62}>
    {Array.from({ length: 13 }).map((_, i) => {
      const x = (hash(i * 3) - 0.5) * 0.5;
      const r = 0.05 + 0.05 * hash(i * 7) + 0.03 * (1 - Math.abs(x) * 4);
      return (
        <mesh key={i} material={grey} position={[x, (hash(i * 5) - 0.35) * 0.07 + 0.006 * Math.sin(t * 5 + i), (hash(i * 11) - 0.5) * 0.18]} scale={[r * 1.2, r, r]} castShadow>
          <sphereGeometry args={[1, 18, 14]} />
        </mesh>
      );
    })}
    {zap > 0.02 && (
      <>
        {[[0, -0.02, 0.5], [0.035, -0.07, -0.6], [0.02, -0.12, 0.55], [0.05, -0.165, -0.5]].map(([x, y, r], i) => (
          <mesh key={i} position={[x, y - 0.03, 0.12]} rotation={[0, 0, r]}>
            <boxGeometry args={[0.018, 0.075, 0.018]} />
            <meshBasicMaterial color={new THREE.Color("#fff27a").multiplyScalar(1 + 2 * zap)} toneMapped={false} />
          </mesh>
        ))}
        <pointLight position={[0, 0.1, 0.4]} intensity={2.2 * zap} distance={4} color="#dfeaff" />
      </>
    )}
  </group>
);

/** What is left of the sky: a glowing blue layer, thicker at the bottom, with its own tiny clouds.
 *  Drawn as a stack of thin sheets, so anything can stand up through it. */
const NOISE = `float h21(vec2 p){ p=fract(p*vec2(0.1031,0.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5; } return s; }`;
const SHEETS = 22;
export const SkyLayer: React.FC<{ h: number; t: number; k: number }> = ({ h, t, k }) => {
  const mats = useMemo(
    () =>
      Array.from({ length: SHEETS }).map(
        (_, i) =>
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            uniforms: { q: { value: i / (SHEETS - 1) }, h: { value: 1 }, t: { value: 0 }, k: { value: 1 } },
            vertexShader: `varying vec2 vL; varying float vD; void main(){ vL=(modelMatrix*vec4(position,1.0)).xz; vec4 m=modelViewMatrix*vec4(position,1.0); vD=length(m.xyz); gl_Position=projectionMatrix*m; }`,
            fragmentShader: `${NOISE} varying vec2 vL; varying float vD; uniform float q,h,t,k;
              void main(){ float a=0.052*(1.0-q*0.6); vec3 c=mix(vec3(0.015,0.17,0.85),vec3(0.05,0.36,1.0),q);
                float sz=max(h*1.5,0.05); vec2 p=vL/sz+vec2(t*0.12,2.0); float band=exp(-pow((q-0.62)/0.17,2.0)); float n=fb(p)*0.7+fb(p*3.7)*0.3; float cl=smoothstep(0.54,0.66,n)*band*(1.0-smoothstep(sz*24.0,sz*60.0,vD)); 
                c=mix(c,mix(vec3(0.72,0.82,0.95),vec3(1.0),smoothstep(0.35,0.75,q)),cl); a=mix(a,0.42,cl);
                gl_FragColor=vec4(c,a*k);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
              }`,
          }),
      ),
    [],
  );
  useLayoutEffect(() => {
    mats.forEach((m) => {
      m.uniforms.h.value = h;
      m.uniforms.t.value = t;
      m.uniforms.k.value = k;
    });
  });
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  return (
    <>
      {mats.map((m, i) => (
        <mesh key={i} material={m} position={[0, 0.015 * Math.min(1, h) + h * (i / (SHEETS - 1)), 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={7 + i} frustumCulled={false}>
          <circleGeometry args={[4000, 64]} />
        </mesh>
      ))}
    </>
  );
};
