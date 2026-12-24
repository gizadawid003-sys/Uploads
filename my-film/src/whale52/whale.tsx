/* Nobody knows what the 52 Hz whale looks like, so this one is ours: a big soft-eyed blue whale-ish animal freckled with light.
 * Rest space: nose at +z, tail at -z, +y up, 22 long. The spine bends in JS; skin detail and light are in the shader. */
import { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { V3, clamp01, lerp, smooth } from "../kit";
import { CYAN } from "./world";

export const LW = 22;
const curve = (k: [number, number][]) => (x: number) => {
  let i = k.findIndex((q) => x <= q[0]); if (i <= 0) return i === 0 ? k[0][1] : k[k.length - 1][1];
  const m = (j: number) => { if (j <= 0 || j >= k.length - 1) return 0; const a = (k[j][1] - k[j - 1][1]) / (k[j][0] - k[j - 1][0]), b = (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const a = k[i - 1], b = k[i], h = b[0] - a[0], u = (x - a[0]) / h; i--;
  return a[1] * (1 + 2 * u) * (1 - u) ** 2 + m(i) * h * u * (1 - u) ** 2 + b[1] * u * u * (3 - 2 * u) + m(i + 1) * h * u * u * (u - 1);
};
const round = (s: number) => Math.sqrt(clamp01(1 - (1 - Math.min(1, s / 0.1)) ** 2)); // blunt nose
const Wc = curve([[0, 2.1], [0.1, 2.45], [0.3, 3.0], [0.5, 2.55], [0.7, 1.5], [0.86, 0.72], [1, 0.4]]);
const Tc = curve([[0, 1.15], [0.12, 1.7], [0.3, 2.25], [0.5, 2.1], [0.7, 1.35], [0.86, 0.75], [1, 0.42]]);
const Bc = curve([[0, 1.5], [0.12, 2.4], [0.3, 2.9], [0.5, 2.2], [0.7, 1.25], [0.86, 0.7], [1, 0.4]]);
const W = (s: number) => Wc(s) * round(s), T = (s: number) => Tc(s) * round(s), B = (s: number) => Bc(s) * round(s);
export const rest = (s: number, a: number): V3 => { const c = Math.cos(a), q = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), 0.92) * W(s), q >= 0 ? T(s) * Math.pow(q, 0.94) : -B(s) * Math.pow(-q, 0.94), LW * (0.5 - s)]; };

/* ---------- the spine ---------- */
export type Bend = { arch?: number; side?: number; beat?: number; phase?: number };
const NS = 48;
type Frame = { p: THREE.Vector3; q: THREE.Quaternion };
export const spine = (b: Bend): Frame[] => {
  const out: Frame[] = [], piv = 0.3, ds = LW / NS;
  const ang = (s: number) => [(b.arch ?? 0) * (s - piv) + (b.beat ?? 0) * Math.sin((b.phase ?? 0) - s * 3.4) * s * s, (b.side ?? 0) * (s - piv)];
  let p = new THREE.Vector3(0, 0, LW / 2); const e = new THREE.Euler();
  for (let i = 0; i <= NS; i++) {
    const [ax, ay] = ang(i / NS); const q = new THREE.Quaternion().setFromEuler(e.set(ax, ay, 0, "YXZ"));
    out.push({ p: p.clone(), q }); p = p.clone().add(new THREE.Vector3(0, 0, -ds).applyQuaternion(q));
  }
  // keep the pivot where the rest pose has it
  const i = Math.round(piv * NS), off = new THREE.Vector3(0, 0, LW * (0.5 - piv)).sub(out[i].p); out.forEach((f) => f.p.add(off));
  return out;
};
const at = (fr: Frame[], s: number) => { const x = clamp01(s) * NS, i = Math.min(NS - 1, Math.floor(x)), k = x - i; return { p: fr[i].p.clone().lerp(fr[i + 1].p, k), q: fr[i].q.clone().slerp(fr[i + 1].q, k) }; };
/** a rest-space point carried by the bent body */
export const carry = (fr: Frame[], r: V3): THREE.Vector3 => { const f = at(fr, 0.5 - r[2] / LW); return new THREE.Vector3(r[0], r[1], 0).applyQuaternion(f.q).add(f.p); };

/* ---------- skin ---------- */
export const EYE_S = 0.225, EYE_A = -0.06;
export const EYE: V3 = rest(EYE_S, EYE_A); // +x eye
const GN = `
float sq(float x){ return x*x; }
float h31(vec3 p){ p=fract(p*vec3(0.1031,0.1030,0.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float f3(vec3 p){ return 0.55*n3(p)+0.28*n3(p*2.1+3.0)+0.17*n3(p*4.3+7.0); }
`;
type U = { edge: { value: number }; wave: { value: number }; glow: { value: number }; pulse: { value: number }; wet: { value: number }; deepC: { value: THREE.Color }; tint: { value: THREE.Color }; murk: { value: number }; tm: { value: number } };
const mkU = (): U => ({ edge: { value: 0 }, wave: { value: -1 }, glow: { value: 0 }, pulse: { value: 0 }, wet: { value: 1 }, deepC: { value: new THREE.Color("#04233f") }, tint: { value: new THREE.Color(CYAN) }, murk: { value: 0.35 }, tm: { value: 0 } });
/** everything under y=0 sinks into the colour of the sea */
const under = (m: THREE.Material, u: U, skin = false, lid = false) => {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uEdge: u.edge, uWave: u.wave, uGlow: u.glow, uPulse: u.pulse, uDeep: u.deepC, uTint: u.tint, uMurk: u.murk, uTm: u.tm });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vWp; ${skin ? "attribute vec3 aRest; varying vec3 vRest;" : ""} ${lid ? "varying vec3 vOb;" : ""}`).replace("#include <project_vertex>", `#include <project_vertex>\n vWp=(modelMatrix*vec4(transformed,1.0)).xyz; ${skin ? "vRest=aRest;" : ""} ${lid ? "vOb=position;" : ""}`);
    let f = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vWp; uniform vec3 uDeep, uTint; uniform float uWave,uGlow,uPulse,uMurk,uTm,uEdge; ${skin ? `varying vec3 vRest; ${GN}
      const vec3 EY=vec3(${EYE.map((x) => x.toFixed(4)).join(",")});
      float mouthY(float z){ float k=clamp((11.0-z)/5.3,0.0,1.0); return 0.05-0.95*sin(3.14159*pow(max(k,1e-4),0.8)*0.86)+0.55*k*k; }
      float eyeD(vec3 r){ return length(vec3(abs(r.x),r.y,r.z)-EY); }
      float mouth(vec3 r){ float k=smoothstep(5.55,5.95,r.z); return smoothstep(0.085,0.0,abs(r.y-mouthY(r.z)))*k; }
      float grooves(vec3 r){ float a=atan(-r.y,abs(r.x)); float m=smoothstep(0.42,0.62,a)*smoothstep(-2.5,0.5,r.z)*smoothstep(10.9,10.2,r.z); return m*(0.5+0.5*cos(a*44.0)); }
      float height(vec3 r){ float e=eyeD(r); float h=-0.055*mouth(r)+0.040*grooves(r); h+=0.030*f3(r*1.4)+0.007*n3(r*9.0)+0.0022*n3(r*34.0);
        h+=0.016*sin((e+0.05*n3(r*3.0))*24.0)*smoothstep(1.7,0.85,e)*smoothstep(0.5,0.66,e); return h; }
      float freck(vec3 r, float g, float th){ vec3 q=r*g; vec3 i=floor(q); float s=0.0; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 c=i+vec3(x,y,z); float h=h31(c); if(h>th){ vec3 o=c+0.25+0.5*vec3(h31(c+3.0),h31(c+7.0),h31(c+11.0)); float R=0.12+0.24*h31(c+19.0); s=max(s,smoothstep(R,R*0.35,length(q-o))); } } return s; }` : ""} ${lid ? `varying vec3 vOb; ${GN}` : ""}`);
    if (lid) f = f.replace("#include <color_fragment>", `#include <color_fragment>\n diffuseColor.rgb*=0.62+0.75*f3(vOb*2.6)+0.18*n3(vOb*13.0)-0.35*smoothstep(0.16,0.0,abs(vOb.y));`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { float h=0.012*sin(vOb.y*21.0+2.2*n3(vOb*2.0))+0.022*f3(vOb*3.2)+0.004*n3(vOb*26.0); vec2 dH=vec2(dFdx(h),dFdy(h)); vec3 sp=-vViewPosition; vec3 sx=dFdx(sp), sy=dFdy(sp); vec3 R1=cross(sy,normal), R2=cross(normal,sx); float det=dot(sx,R1)*faceDirection; vec3 g=sign(det)*(dH.x*R1+dH.y*R2); vec3 nn=abs(det)*normal-g; float ln=dot(nn,nn); if(ln>1e-20) normal=nn/sqrt(ln); }`);
    if (skin) f = f.replace("#include <color_fragment>", `#include <color_fragment>
      { vec3 r=vRest; float n=f3(r*0.8), n2=f3(r*2.6+4.0); float a=atan(-r.y,abs(r.x));
        vec3 back=mix(vec3(0.030,0.085,0.150),vec3(0.085,0.20,0.30),n*1.1); back=mix(back,vec3(0.20,0.36,0.46),smoothstep(0.62,0.78,n2)*0.5);
        vec3 belly=mix(vec3(0.62,0.74,0.80),vec3(0.42,0.56,0.64),n2);
        float up=0.40+0.35*(n-0.5)+0.5*smoothstep(-1.0,-9.0,r.z); vec3 c=mix(back,belly,smoothstep(up,up+0.22,a));
        c=mix(c,c*0.42,1.0-smoothstep(0.0,0.55,grooves(r)+1.0-smoothstep(0.42,0.62,a)));
        c=mix(c,vec3(0.012,0.03,0.05),mouth(r)*0.9); float e=eyeD(r); c=mix(c,vec3(0.018,0.080,0.155),smoothstep(1.25,0.62,e)*0.9);
        diffuseColor.rgb=c; }`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { float h=height(vRest); vec2 dH=vec2(dFdx(h),dFdy(h)); vec3 sp=-vViewPosition; vec3 sx=dFdx(sp), sy=dFdy(sp); vec3 R1=cross(sy,normal), R2=cross(normal,sx); float det=dot(sx,R1)*faceDirection; vec3 g=sign(det)*(dH.x*R1+dH.y*R2); vec3 nn=abs(det)*normal-g; float ln=dot(nn,nn); if(ln>1e-20) normal=nn/sqrt(ln); }`);
    f = f.replace("#include <opaque_fragment>", `#include <opaque_fragment>
      float dep=max(0.0,-vWp.y); float mk=exp(-dep*uMurk); gl_FragColor.rgb=mix(uDeep*(0.6+0.4*mk),gl_FragColor.rgb,mk); { float ed=1.0-clamp(abs(dot(normalize(vNormal),normalize(vViewPosition))),0.0,1.0); gl_FragColor.rgb+=uTint*uEdge*ed*ed*(0.35+0.65*ed); }
      ${skin ? `{ vec3 r=vRest; float s=0.5-r.z/${LW.toFixed(1)}; float a=atan(-r.y,abs(r.x)); float top=smoothstep(0.75,0.15,a); float e=eyeD(r);
        float fr=max(freck(r,1.15,0.66)*1.0,freck(r+5.0,2.3,0.80)*0.8)*top*smoothstep(0.85,1.15,e);
        float an=atan(r.y-EY.y,r.z-EY.z)*3.0239; float ic=floor(an); float ringE=smoothstep(1.0,0.35,length(vec2((fract(an)-0.5)*0.38,e-1.2-0.05*sin(ic*2.4)))/(0.035+0.035*h31(vec3(ic,2.0,5.0))))*0.75;
        float w=exp(-sq((s-uWave)/0.075)); float k=uGlow*(0.75+0.25*sin(uTm*2.2+s*9.0))+uPulse+2.6*w;
        gl_FragColor.rgb+=uTint*(fr+ringE)*k*1.6*(0.35+0.65*exp(-dep*0.13)); gl_FragColor.rgb+=uTint*0.34*w*(0.3+0.7*top)*exp(-dep*0.10); }` : ""}`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => (skin ? "w52skin" : lid ? "w52lid" : "w52under");
  return m;
};

/* ---------- geometry ---------- */
const NU = 190, NV = 120;
const bodyGeo = () => {
  const r: number[] = [], idx: number[] = [], ss: number[] = [];
  for (let i = 0; i <= NU; i++) { const s = Math.pow(i / NU, 1.35); for (let j = 0; j <= NV; j++) { r.push(...rest(s, (j / NV) * Math.PI * 2)); ss.push(s); } }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j; idx.push(a, a + NV + 1, a + 1, a + 1, a + NV + 1, a + NV + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(r, 3)); g.setAttribute("aRest", new THREE.Float32BufferAttribute(r.slice(), 3)); g.setIndex(idx);
  // normals from the analytic surface in rest space, turned with the spine later (no seam at the wrap)
  const nr: number[] = []; const e = 1e-3;
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
    const s = Math.min(0.999, Math.max(0.0015, Math.pow(i / NU, 1.35))), a = (j / NV) * Math.PI * 2 + 1e-4;
    const p0 = new THREE.Vector3(...rest(s - e, a)), p1 = new THREE.Vector3(...rest(s + e, a)), q0 = new THREE.Vector3(...rest(s, a - 0.01)), q1 = new THREE.Vector3(...rest(s, a + 0.01));
    const n = p1.sub(p0).cross(q1.sub(q0)).normalize(); const c = new THREE.Vector3(...rest(s, a)); c.z = 0; if (i < 2) n.set(0, 0, 1); else if (n.dot(c) < 0) n.negate(); nr.push(n.x, n.y, n.z);
  }
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nr, 3)); g.userData.n = new Float32Array(nr);
  return g;
};
const blade = (L: number, w0: number, thick: number, sweep: number, knob: number) => {
  // a flipper lying along +x, leading edge +z
  const nu = 44, nv = 28, pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, a = (j / nv) * Math.PI * 2, w = w0 * Math.pow(Math.max(0, 1 - u ** 2.6), 0.55) * (0.72 + 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.25)) ** 0.8), th = thick * (1 - 0.8 * u) * Math.sqrt(Math.max(0, 1 - u ** 6)) + 0.004;
    const lead = Math.max(0, Math.cos(a)), z = Math.cos(a) * w * 0.5 + knob * lead * Math.sin(u * 30) * (1 - u) - sweep * u * u;
    pos.push(u * L, Math.sin(a) * th + 0.12 * L * 0.1 * Math.sin(u * 3), z);
    const under2 = Math.sin(a) < 0 ? 1 : 0; const c = new THREE.Color("#24506e").lerp(new THREE.Color("#a9c3cf"), under2 * 0.45); col.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * (nv + 1) + j; idx.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const irisTex = () => {
  const n = 512, c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d")!; const h = n / 2;
  const g = x.createRadialGradient(h, h, n * 0.12, h, h, h); g.addColorStop(0, "#ffd98a"); g.addColorStop(0.28, "#e89a3e"); g.addColorStop(0.5, "#3fb7a6"); g.addColorStop(0.82, "#0f5f78"); g.addColorStop(0.95, "#062434"); g.addColorStop(1, "#031019");
  x.fillStyle = g; x.fillRect(0, 0, n, n); const rnd = (i: number) => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < 260; i++) { const a = rnd(i) * 6.283, r0 = h * (0.3 + 0.12 * rnd(i + 900)), r1 = h * (0.6 + 0.34 * rnd(i + 300)); x.strokeStyle = i % 3 ? `rgba(255,232,170,${0.1 + 0.25 * rnd(i + 50)})` : `rgba(3,30,40,${0.2 + 0.3 * rnd(i + 70)})`; x.lineWidth = 1 + 2.4 * rnd(i + 5); x.beginPath(); x.moveTo(h + Math.cos(a) * r0, h + Math.sin(a) * r0); x.quadraticCurveTo(h + Math.cos(a + 0.05) * (r0 + r1) / 2, h + Math.sin(a + 0.05) * (r0 + r1) / 2, h + Math.cos(a + 0.02) * r1, h + Math.sin(a + 0.02) * r1); x.stroke(); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
};
const ball = new THREE.SphereGeometry(1, 64, 48), half = new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), disc = new THREE.CircleGeometry(1, 64);
/** the eye, looking along +z, y up. radius 0.56 in whale units */
export const ER = 0.72;
const Eye: React.FC<{ u: U; open: number; lx: number; ly: number; pupil: number; shine: number }> = ({ u, open, lx, ly, pupil, shine }) => {
  const m = useMemo(() => ({
    white: under(new THREE.MeshPhysicalMaterial({ color: "#dfe9ea", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }), u),
    iris: under(new THREE.MeshStandardMaterial({ map: irisTex(), roughness: 0.25, emissive: "#ffffff", emissiveIntensity: 0.35 }), u) as THREE.MeshStandardMaterial,
    pupil: new THREE.MeshBasicMaterial({ color: "#02070c" }),
    spec: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffffff").multiplyScalar(1.6) }),
    lid: under(new THREE.MeshPhysicalMaterial({ color: "#44748f", roughness: 0.52, clearcoat: 0.4, clearcoatRoughness: 0.42 }), u, false, true),
  }), [u]);
  useLayoutEffect(() => { m.iris.emissiveMap = m.iris.map; m.iris.emissiveIntensity = shine; });
  const cap = (r: number) => new THREE.SphereGeometry(r, 48, 20, 0, Math.PI * 2, 0, 0.92).rotateX(Math.PI / 2);
  const g = useMemo(() => { const c = cap(1.012); const p = c.attributes.position, uv = c.attributes.uv; const R = Math.sin(0.92) * 1.012; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + (p.getX(i) / R) * 0.5, 0.5 + (p.getY(i) / R) * 0.5); return c; }, []);
  const pg = useMemo(() => new THREE.SphereGeometry(1.024, 48, 16, 0, Math.PI * 2, 0, 0.375).rotateX(Math.PI / 2), []);
  const up = lerp(0.3, -0.74, open), lo = lerp(0.14, 0.92, open); // rolled forward = shut
  return (
    <group scale={ER}>
      <mesh geometry={ball} material={m.white} />
      <group rotation={[-ly * 0.36, lx * 0.4, 0]}>
        <mesh geometry={g} material={m.iris} />
        <mesh geometry={pg} material={m.pupil} scale={[pupil, pupil * 0.88, 1]} />
      </group>
      <mesh geometry={disc} material={m.spec} position={[0.27, 0.36, 0.985]} rotation={[-0.35, 0.28, 0]} scale={[0.095, 0.112, 1]} />
      <mesh geometry={disc} material={m.spec} position={[-0.25, -0.2, 1.02]} rotation={[0.2, -0.25, 0]} scale={0.045} />
      {/* lids: skin shells that roll over the ball, each with a soft edge and a crease behind it */}
      {[[up, 1], [lo, -1]].map(([a, sd]) => (
        <group key={sd} rotation={[a, 0, 0]} scale={sd > 0 ? 1 : [0.965, -0.965, 0.965]}>
          <mesh geometry={half} material={m.lid} scale={[1.1, 1.1, 1.1]} castShadow />
          <mesh material={m.lid} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.075, 0.042, 14, 60]} /></mesh>
        </group>
      ))}
    </group>
  );
};

export type WhaleP = {
  t: number; bend?: Bend; open?: number; look?: [number, number]; pupil?: number; shine?: number;
  wave?: number; glow?: number; pulse?: number; fin?: [number, number]; finSweep?: number; fluke?: number; murk?: number; edge?: number; deep?: string; tint?: string; lite?: boolean;
};
export const Whale: React.FC<WhaleP> = ({ t, bend = {}, open = 1, look = [0, 0], pupil = 1, shine = 0.35, wave = -1, glow = 0.5, pulse = 0, fin = [-0.35, -0.35], finSweep = 0.5, fluke = 0, murk = 0.35, edge = 0, deep = "#04233f", tint = CYAN }) => {
  const u = useMemo(mkU, []);
  const g = useMemo(bodyGeo, []);
  const parts = useMemo(() => ({ fin: blade(5.6, 1.5, 0.17, 1.5, 0.05), fluke: blade(4.0, 1.7, 0.15, 1.35, 0) }), []);
  const mats = useMemo(() => ({
    skin: under(new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.42 }), u, true),
    fin: under(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.8, clearcoatRoughness: 0.25, side: THREE.DoubleSide }), u),
  }), [u]);
  useEffect(() => () => { g.dispose(); mats.skin.dispose(); mats.fin.dispose(); }, [g, mats]);
  const fr = useMemo(() => spine(bend), [bend.arch, bend.side, bend.beat, bend.phase]); // eslint-disable-line
  useLayoutEffect(() => {
    u.wave.value = wave; u.edge.value = edge; u.glow.value = glow; u.pulse.value = pulse; u.murk.value = murk; u.deepC.value.set(deep); u.tint.value.set(tint); u.tm.value = t;
    const R = g.attributes.aRest.array as Float32Array, P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, n0 = g.userData.n as Float32Array;
    const v = new THREE.Vector3(), n = new THREE.Vector3(); let k = 0;
    for (let i = 0; i <= NU; i++) {
      const f = at(fr, 0.5 - R[k * 3 + 2] / LW);
      for (let j = 0; j <= NV; j++, k++) {
        v.set(R[k * 3], R[k * 3 + 1], 0).applyQuaternion(f.q).add(f.p); P.setXYZ(k, v.x, v.y, v.z);
        n.set(n0[k * 3], n0[k * 3 + 1], n0[k * 3 + 2]).applyQuaternion(f.q); N.setXYZ(k, n.x, n.y, n.z);
      }
    }
    P.needsUpdate = true; N.needsUpdate = true; g.computeBoundingSphere();
  });
  const e = at(fr, EYE_S), ft = at(fr, 0.36), tl = at(fr, 0.985);
  return (
    <group>
      <mesh geometry={g} material={mats.skin} castShadow receiveShadow frustumCulled={false} />
      {[1, -1].map((sd) => (
        <group key={sd}>
          <group position={e.p} quaternion={e.q}><group position={[sd * (EYE[0] - 0.44), EYE[1], 0]} rotation={[0, sd * (Math.PI / 2 - 0.16), 0]}><Eye u={u} open={open} lx={look[0]} ly={look[1]} pupil={pupil} shine={shine} /></group></group>
          <group position={ft.p} quaternion={ft.q}><group position={[sd * 2.35, -1.25, 0]} rotation={[0, sd > 0 ? 0 : Math.PI, 0]}><group rotation={[0, sd * finSweep, fin[sd > 0 ? 0 : 1]]} scale={[1, 1, sd]}><mesh geometry={parts.fin} material={mats.fin} castShadow /></group></group></group>
          <group position={tl.p} quaternion={tl.q}><group rotation={[fluke, 0, 0]}><group rotation={[0, sd > 0 ? 0 : Math.PI, 0]} scale={[1, 1, sd]}><mesh geometry={parts.fluke} material={mats.fin} castShadow /></group></group></group>
        </group>
      ))}
    </group>
  );
};
void smooth;
