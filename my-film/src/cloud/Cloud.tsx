/* The rain cloud: one soft body made of many puffs (a smooth union of balls, re-solved every frame so it can billow and lag),
 * wrapped in thin noisy shells for the fluff, with two shiny eyes. It has no mouth: brows, eyes and size do all the acting. */
import { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { V3, clamp01, lerp } from "../kit";
import { BALL } from "../kit/room";

/* x, y, z, radius, how loosely it hangs on (0 = the face ball, never moves) */
const PUFFS: [number, number, number, number, number][] = [
  [0, 0, 0.06, 0.27, 0], [-0.25, -0.05, 0.02, 0.205, 0.5], [0.26, -0.04, 0.02, 0.21, 0.5], [-0.13, 0.16, -0.01, 0.2, 0.7], [0.13, 0.2, -0.03, 0.195, 0.8], [0.0, 0.1, -0.14, 0.24, 0.5],
  [-0.41, -0.1, -0.02, 0.125, 1], [0.425, -0.09, -0.01, 0.135, 1], [-0.31, 0.08, -0.05, 0.13, 0.9], [0.32, 0.1, -0.04, 0.13, 0.9], [-0.15, -0.13, 0.13, 0.135, 0.4], [0.17, -0.13, 0.13, 0.14, 0.4], [0.02, 0.32, -0.04, 0.12, 1],
];
const NP = PUFFS.length;
const SEG = 112, ROW = 76, NV = (SEG + 1) * (ROW + 1);
const DIR = new Float32Array(NV * 3);
const IDX: number[] = [];
for (let j = 0, o = 0; j <= ROW; j++) for (let i = 0; i <= SEG; i++, o += 3) {
  const v = (j / ROW) * Math.PI, u = (i / SEG) * Math.PI * 2 + Math.PI / 2;
  DIR[o] = Math.sin(v) * Math.cos(u); DIR[o + 1] = Math.cos(v); DIR[o + 2] = Math.sin(v) * Math.sin(u);
  if (j < ROW && i < SEG) { const a = j * (SEG + 1) + i, b = a + SEG + 1; IDX.push(a, a + 1, b, a + 1, b + 1, b); }
}
const K = 0.055, FLOOR = -0.205;
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** distance to the cloud. `b` = NP balls of [x, y, z, r] */
const sdf = (b: Float32Array, x: number, y: number, z: number) => {
  let d = 9;
  for (let i = 0; i < NP; i++) { const o = i * 4, dx = x - b[o], dy = y - b[o + 1], dz = z - b[o + 2]; d = smin(d, Math.sqrt(dx * dx + dy * dy + dz * dz) - b[o + 3], K); }
  return -smin(-d, -(FLOOR - y), 0.11); // a flat, soft belly
};
const balls = (t: number, drag: V3, puff: number, boil: number) => {
  const b = new Float32Array(NP * 4);
  PUFFS.forEach(([x, y, z, r, l], i) => {
    const w = l * boil;
    b[i * 4] = x * (1 + 0.1 * puff * l) - drag[0] * l + 0.012 * w * Math.sin(t * 2.1 + i * 1.7);
    b[i * 4 + 1] = y * (1 + 0.12 * puff * l) - drag[1] * l + 0.014 * w * Math.sin(t * 1.7 + i * 2.3);
    b[i * 4 + 2] = z - drag[2] * l;
    b[i * 4 + 3] = r * (1 + 0.045 * w * Math.sin(t * 2.6 + i * 2.9) + 0.09 * puff * l);
  });
  return b;
};
/** how far out the surface is along a direction from the middle */
const reach = (b: Float32Array, x: number, y: number, z: number, from = 0.72) => { let r = from; for (let k = 0; k < 18; k++) { const d = sdf(b, x * r, y * r, z * r); r -= d; if (d < 0.0012 && d > -0.0012) break; } return r; };

const NOISE = `
float h31(vec3 p){ p=fract(p*vec3(0.1031,0.1030,0.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
export type CloudLight = { key: V3; keyC: string; keyK?: number; sky: string; skyK?: number; belly?: string; rim: V3; rimC: string; rimK?: number; pt?: V3; ptC?: string; ptK?: number };
export const SUNNY: CloudLight = { key: [0.55, 0.75, 0.6], keyC: "#fff6e6", keyK: 1.0, sky: "#a9c8ee", skyK: 0.62, belly: "#6f86ad", rim: [0.7, 0.75, -0.35], rimC: "#fff3cf", rimK: 0.7 };
const SHELLS = 11;
const mkMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: true,
  uniforms: { t: { value: 0 }, o: { value: 1 }, heavy: { value: 0.5 }, soot: { value: 0 }, key: { value: new THREE.Vector3() }, keyC: { value: new THREE.Color() }, sky: { value: new THREE.Color() }, belly: { value: new THREE.Color() }, rim: { value: new THREE.Vector3() }, rimC: { value: new THREE.Color() }, pt: { value: new THREE.Vector3() }, ptC: { value: new THREE.Color() }, thick: { value: 0.06 } },
  vertexShader: `attribute float ao; varying vec3 vL,vN,vW,vV; varying float vS,vAo; uniform float thick;
    void main(){ vS=float(gl_InstanceID)/${(SHELLS - 1).toFixed(1)}; vL=position; vAo=ao; vec3 p=position+normal*(vS*thick-0.012); vec4 w=modelMatrix*vec4(p,1.0); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `${NOISE} varying vec3 vL,vN,vW,vV; varying float vS,vAo; uniform float t,o,heavy,soot; uniform vec3 key,keyC,sky,belly,rim,rimC,pt,ptC;
    void main(){
      vec3 q=vL*11.0+vec3(0.0,-t*0.25,t*0.12); float a=n3(q), b=n3(q*2.3+4.0), c=n3(q*5.1+9.0); float f=a*0.5+b*0.32+c*0.18;
      float al=vS<0.01?1.0:smoothstep(vS*0.62+0.12,vS*0.62+0.42,f)*(1.0-vS*0.55);
      float e=0.35; vec3 g=vec3(n3(q+vec3(e,0,0)),n3(q+vec3(0,e,0)),n3(q+vec3(0,0,e)))-a;
      vec3 N=normalize(normalize(vN)-g*0.75); float fr=clamp(1.0-dot(normalize(vN),vV),0.001,0.999);
      al*=mix(1.0,smoothstep(1.0,0.55,fr),min(1.0,vS*3.0)); al*=o; if(al<0.02) discard;
      float d=clamp((dot(N,normalize(key))+0.42)/1.42,0.0,1.0); d*=d*0.35+0.65;
      float ao=mix(0.55,1.0,vAo)*mix(0.82,1.0,f*1.3);
      float dark=smoothstep(0.10,-0.2,vL.y+0.05*(f-0.5))*heavy;
      vec3 base=mix(vec3(0.97,0.98,1.0),belly*1.15,dark*0.92); base=mix(base,vec3(0.17,0.16,0.18),soot*(0.45+0.55*smoothstep(0.3,0.6,a)));
      vec3 col=base*(sky*(0.72+0.28*N.y)*ao+keyC*d*mix(0.75,1.0,ao));
      vec3 lp=pt-vW; float ld=length(lp); col+=base*ptC*clamp((dot(N,lp/ld)+0.35)/1.35,0.0,1.0)/(1.0+ld*ld);
      col+=rimC*pow(fr,1.8)*clamp(dot(N,normalize(rim))*0.75+0.35,0.0,1.0)*(1.0-0.5*soot);
      gl_FragColor=vec4(col,al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const EYE = {
  black: new THREE.MeshPhysicalMaterial({ color: "#0d1022", roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02 }), spec: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), glint: new THREE.MeshBasicMaterial({ color: "#8fb7ff", toneMapped: false }),
  brow: new THREE.MeshStandardMaterial({ color: "#4d6288", roughness: 0.8 }), blush: new THREE.MeshBasicMaterial({ color: "#ff8fb0", transparent: true, opacity: 0.55, depthWrite: false }), tear: new THREE.MeshPhysicalMaterial({ color: "#8fd0ff", roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.9 }),
};
const ARC = new THREE.TorusGeometry(0.05, 0.013, 10, 26, Math.PI), PILL = new THREE.CapsuleGeometry(0.011, 0.05, 6, 12);

export type CloudPose = {
  /** 1 = about one metre wide */
  s: number;
  look?: [number, number]; blink?: number;
  /** 0..1 eyes become happy arcs */
  joy?: number;
  /** -1 cross .. 0 .. 1 worried */
  worry?: number;
  /** 0..1 eyes squeezed shut with effort */
  strain?: number;
  /** 0..1 how full of rain: dark belly */
  heavy?: number;
  soot?: number; opacity?: number; tear?: number;
  spin?: number; tilt?: number; pitch?: number; squash?: number;
  /** where the loose puffs trail to (opposite of travel), in body units */
  drag?: V3; puff?: number;
  /** eyes only / body only while it forms out of steam */
  eyes?: number; brows?: number;
};
export const RainCloud: React.FC<{ t: number; at: V3; p: CloudPose; light?: CloudLight; shadow?: boolean }> = ({ t, at, p, light = SUNNY, shadow = true }) => {
  const { s, look = [0, 0], blink = 0, joy = 0, worry = 0, strain = 0, heavy = 0.8, soot = 0, opacity = 1, tear = 0, spin = 0, tilt = 0, pitch = 0, squash = 1, drag = [0, 0, 0], puff = 0, eyes = 1, brows = 1 } = p;
  const geo = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NV * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(NV * 3), 3)); g.setAttribute("ao", new THREE.BufferAttribute(new Float32Array(NV), 1));
    g.setIndex(IDX); g.instanceCount = SHELLS; return g;
  }, []);
  const mat = useMemo(mkMat, []);
  const b = balls(t, drag, puff, 1);
  useLayoutEffect(() => {
    const P = geo.attributes.position.array as Float32Array, N = geo.attributes.normal.array as Float32Array, A = geo.attributes.ao.array as Float32Array, e = 0.004;
    for (let i = 0; i < NV; i++) {
      const o = i * 3, x = DIR[o], y = DIR[o + 1], z = DIR[o + 2], r = reach(b, x, y, z), px = x * r, py = y * r, pz = z * r, d = sdf(b, px, py, pz);
      let nx = sdf(b, px + e, py, pz) - d, ny = sdf(b, px, py + e, pz) - d, nz = sdf(b, px, py, pz + e) - d; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      P[o] = px; P[o + 1] = py; P[o + 2] = pz; N[o] = nx; N[o + 1] = ny; N[o + 2] = nz;
      A[i] = clamp01(sdf(b, px + nx * 0.07, py + ny * 0.07, pz + nz * 0.07) / 0.07);
    }
    for (const k of ["position", "normal", "ao"]) geo.attributes[k].needsUpdate = true;
    const u = mat.uniforms, L = light;
    u.t.value = t; u.o.value = opacity; u.heavy.value = heavy; u.soot.value = soot; u.key.value.set(...L.key); u.keyC.value.set(L.keyC).multiplyScalar(L.keyK ?? 1); u.sky.value.set(L.sky).multiplyScalar(L.skyK ?? 0.6); u.belly.value.set(L.belly ?? "#6f86ad");
    u.rim.value.set(...L.rim); u.rimC.value.set(L.rimC).multiplyScalar(L.rimK ?? 0.6); u.pt.value.set(...(L.pt ?? [0, 0, 0])); u.ptC.value.set(L.ptC ?? "#000").multiplyScalar(L.pt ? L.ptK ?? 1 : 0);
  });
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  const f = Math.pow(Math.max(0.05, s), -0.3); // the smaller it gets, the bigger its eyes look
  const ex = 0.1 * lerp(1, f, 0.5), shut = clamp01(Math.max(blink, strain)), arcs = joy > 0.5;
  return (
    <group position={at} rotation={[pitch, spin, tilt]} scale={[s / Math.sqrt(squash), s * squash, s / Math.sqrt(squash)]}>
      <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={5} />
      {shadow && PUFFS.slice(0, 8).map((q, i) => <mesh key={i} geometry={BALL} position={[q[0], q[1], q[2] - 0.03]} scale={q[3] * 0.8} castShadow><meshBasicMaterial colorWrite={false} depthWrite={false} /></mesh>)}
      {eyes > 0.01 && [-1, 1].map((i) => {
        const v = new THREE.Vector3(i * ex, -0.035, 0.3).normalize(), r = reach(b, v.x, v.y, v.z) + 0.012;
        const lx = look[0] * 0.026, ly = look[1] * 0.024;
        return (
          <group key={i} position={[v.x * r, v.y * r, v.z * r]} rotation={[0.06, i * 0.22, 0]} scale={f * 1.08} renderOrder={8}>
            <group position={[lx, ly, 0]} scale={eyes}>
              {strain > 0.5 ? (
                /* squeezed shut: > < */
                <group position={[i * -0.006, -0.012, 0.024]} scale={1.25}>{[-1, 1].map((q) => <mesh key={q} geometry={PILL} material={EYE.black} position={[0, q * 0.0165, 0]} rotation={[0, 0, Math.PI / 2 + i * q * 0.5]} scale={[1.05, 0.98, 1.05]} />)}</group>
              ) : arcs ? (
                <mesh geometry={ARC} material={EYE.black} position={[0, -0.02, 0.022]} scale={[0.95, 0.85, 1]} />
              ) : (
                <group scale={[1 + 0.12 * shut, Math.max(0.1, 1 - shut), 1]}>
                  <mesh geometry={BALL} material={EYE.black} scale={[0.054, 0.068, 0.034]} />
                  {shut < 0.6 && <><mesh geometry={BALL} material={EYE.spec} position={[0.017 + 0.2 * lx, 0.026 + 0.2 * ly, 0.028]} scale={[0.0165, 0.0185, 0.008]} /><mesh geometry={BALL} material={EYE.spec} position={[-0.018, -0.026, 0.028]} scale={0.0075} />
                  <mesh geometry={BALL} material={EYE.glint} position={[0.008, -0.036, 0.0245]} scale={[0.026, 0.012, 0.006]} /></>}
                </group>
              )}
            </group>
            {brows > 0.01 && <mesh geometry={PILL} material={EYE.brow} position={[i * (0.004 + 0.012 * worry), 0.108 + 0.012 * worry + 0.012 * joy - 0.03 * strain, 0.012]} rotation={[0, 0, Math.PI / 2 - i * (0.42 * worry - 0.5 * strain)]} scale={brows} />}
            {eyes > 0.5 && <mesh geometry={BALL} material={EYE.blush} position={[i * 0.042, -0.092, -0.004]} scale={[0.036, 0.02, 0.01]} />}
            {tear > 0.01 && <mesh geometry={BALL} material={EYE.tear} position={[i * 0.02 + lx, -0.064 - 0.05 * tear, 0.028]} scale={[0.014 * Math.min(1, tear * 3), 0.019 * Math.min(1, tear * 3), 0.012]} />}
          </group>
        );
      })}
    </group>
  );
};
