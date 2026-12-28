/* The square that turned to stone, the golden bell, and the bits that fly when it lands. Metres, bell over the origin, camera on +z.
 * Everything that is the same all the time is one merged mesh; whatever moves is instanced. Nothing here keeps state. */
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Fog } from "../core/rig";
import { V3, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { ring, spring01 } from "../kit/motion";
import { STONE_GLSL, WAVES, stoneUniforms } from "./petrify";

export type Season = "summer" | "rain" | "autumn" | "winter" | "night" | "spring";
const PI = Math.PI, TAU = PI * 2;
const once = <T,>(f: () => T) => { let v: T | null = null; return () => (v ??= f()); };

/* ---------------- light, one row per season ---------------- */
type Mood = { zen: string; hor: string; glow: string; sun: V3; key: V3; col: string; kI: number; sky: string; gnd: string; hI: number; env: number; fog: string; fd: number; rim: string; rI: number; cloud: string; shade: string; cover: number; stars: number };
const MOOD: Record<Season, Mood> = {
  summer: { zen: "#1566d2", hor: "#9dcff4", glow: "#ffe9b0", sun: [-0.7, 0.35, -0.6], key: [-0.78, 0.8, 0.66], col: "#ffdaa0", kI: 3.0, sky: "#b4d2ff", gnd: "#b98d62", hI: 0.6, env: 0.42, fog: "#cfdfe8", fd: 0.0075, rim: "#ffc987", rI: 0.9, cloud: "#fff4e2", shade: "#a9c3e2", cover: 0, stars: 0 },
  spring: { zen: "#2f88ea", hor: "#aedcf8", glow: "#fff0cf", sun: [-0.6, 0.45, -0.65], key: [-0.72, 0.84, 0.68], col: "#ffe4b4", kI: 2.55, sky: "#c2e0ff", gnd: "#b3a578", hI: 0.62, env: 0.45, fog: "#d8eaf2", fd: 0.007, rim: "#ffd2b4", rI: 0.9, cloud: "#fff6ec", shade: "#b4cdea", cover: 0, stars: 0 },
  rain: { zen: "#53687c", hor: "#9fb0bd", glow: "#c6d2da", sun: [-0.5, 0.6, -0.6], key: [-0.5, 0.9, 0.7], col: "#c3d6e6", kI: 1.0, sky: "#b4c8da", gnd: "#5f676f", hI: 1.0, env: 0.5, fog: "#93a5b3", fd: 0.026, rim: "#d5e6f2", rI: 0.9, cloud: "#8799a8", shade: "#5c6d7d", cover: 1, stars: 0 },
  autumn: { zen: "#4f7fc4", hor: "#ffd198", glow: "#ffa94a", sun: [-0.75, 0.16, -0.6], key: [-0.98, 0.5, 0.62], col: "#ffb45e", kI: 3.0, sky: "#f3d6bd", gnd: "#9a5c30", hI: 0.8, env: 0.42, fog: "#eec08c", fd: 0.014, rim: "#ff9a4c", rI: 1.3, cloud: "#ffe0b8", shade: "#d99a86", cover: 0, stars: 0 },
  winter: { zen: "#86a9cc", hor: "#e3ecf4", glow: "#fff4e4", sun: [-0.6, 0.3, -0.6], key: [-0.7, 0.72, 0.66], col: "#fff0dc", kI: 1.35, sky: "#cfe0f6", gnd: "#a9b8cb", hI: 0.72, env: 0.4, fog: "#d3e0ec", fd: 0.02, rim: "#dcebff", rI: 0.7, cloud: "#f2f4f8", shade: "#bccbdc", cover: 0.45, stars: 0 },
  night: { zen: "#081038", hor: "#28408f", glow: "#7f9ae8", sun: [-0.135, 0.245, -0.96], key: [0.62, 0.84, 0.62], col: "#9fbcff", kI: 1.25, sky: "#5474d8", gnd: "#3b3566", hI: 0.72, env: 0.32, fog: "#1b2b68", fd: 0.016, rim: "#86aaff", rI: 1.1, cloud: "#3a4f96", shade: "#1a2660", cover: 0, stars: 1 },
};

const NOISE = `
float wh(vec2 p){ p=fract(p*vec2(0.1031,0.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float wn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y); }`;

/* ---------------- sky: always at the far plane, whatever the camera's reach ---------------- */
const PUFFS: [number, number, number][] = [[-0.62, 0.0, 0.42], [-0.12, 0.2, 0.56], [0.42, 0.1, 0.46], [0.86, -0.06, 0.3], [-1.0, -0.08, 0.24]];
const CLOUDS: [number, number, number][] = [[-10, 17.5, 4.2], [10, 13.5, 3.4], [16, 25, 5], [-22, 30, 7], [-31, 16, 8], [-2, 41, 10], [22, 55, 12], [-40, 42, 12], [60, 20, 9], [-75, 24, 10]];
const skyMat = once(() => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
  uniforms: { t: { value: 0 }, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, cl: { value: new THREE.Color() }, sh: { value: new THREE.Color() }, cover: { value: 0 }, stars: { value: 0 } },
  vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0); p.z=p.w*0.99999; gl_Position=p; }`,
  fragmentShader: `${NOISE} varying vec3 vD; uniform float t,cover,stars; uniform vec3 zen,hor,glow,sun,cl,sh;
    void main(){ vec3 d=normalize(vD); float e=d.y; vec3 c=mix(hor,zen,pow(clamp(e*1.35+0.02,0.0,1.0),0.62)); float sd=max(dot(d,normalize(sun)),0.0); c+=glow*(0.34*pow(sd,6.0)+0.25*pow(sd,40.0))*(1.0-0.7*stars);
      vec2 q=vec2(degrees(atan(d.x,-d.z)),degrees(asin(clamp(e,-1.0,1.0))));
      if(stars>0.0){ vec2 g=q*vec2(0.8,0.95); vec2 id=floor(g), f=fract(g)-0.5; float h=wh(id+3.0); vec2 o=vec2(wh(id+11.0),wh(id+23.0))-0.5; float s=step(0.62,h)*smoothstep(0.10+0.07*h,0.0,length(f-o*0.7)); c+=vec3(0.85,0.92,1.2)*s*(0.7+0.5*sin(t*3.0+h*90.0))*smoothstep(2.0,16.0,q.y)*stars;
        float m=distance(d,normalize(sun)); c=mix(c,vec3(0.98,0.94,0.80)*(0.80+0.2*wn(q*1.3)),smoothstep(0.052,0.049,m)); c+=vec3(0.20,0.28,0.55)*exp(-m*6.5); }
      if(cover>0.0){ vec2 u=d.xz/(abs(e)+0.22); float n=0.5*wn(u*1.7+t*0.03)+0.3*wn(u*4.1-t*0.04)+0.2*wn(u*9.0); c=mix(c,mix(sh,cl,smoothstep(0.25,0.75,n)),cover*smoothstep(-0.02,0.2,e)*0.85); }
      ${CLOUDS.map(([a, b, s], i) => `{ vec2 p=(q-vec2(${a.toFixed(1)}+t*${(0.05 + 0.03 * (i % 3)).toFixed(3)},${b.toFixed(1)}))/${s.toFixed(1)}; if(dot(p,p)<2.6){ float A=0.0,best=0.0; vec3 N=vec3(0.0,0.0,0.0001); vec2 k; float r2;
        ${PUFFS.map(([x, y, r], j) => `k=(p-vec2(${((i % 2 ? -1 : 1) * x).toFixed(2)},${y.toFixed(2)}))/${(r * (0.85 + 0.3 * hash(i * 7 + j))).toFixed(3)}; r2=dot(k,k); A=max(A,smoothstep(1.0,0.80,r2)); if(r2<1.0){ float z=sqrt(1.0-r2)*${r.toFixed(2)}; float g=z*z*z; best+=g; N+=vec3(k,sqrt(1.0-r2))*g; }`).join("\n")}
        A*=smoothstep(-0.30,-0.02,p.y+0.05*sin(p.x*9.0)); float l=clamp(0.5+0.55*dot(normalize(N),normalize(vec3(-0.55,0.75,0.35))),0.0,1.0); c=mix(c,mix(mix(sh,hor,0.35),cl*0.93,smoothstep(0.10,0.95,l*0.75+0.42*p.y+0.10)),A*(0.94-0.5*stars)*(1.0-cover*0.8)); } }`).join("\n")}
      gl_FragColor=vec4(c,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
const DOME = new THREE.SphereGeometry(10, 24, 16);
const Sky: React.FC<{ t: number; m: Mood }> = ({ t, m }) => {
  const s = skyMat();
  useLayoutEffect(() => { const u = s.uniforms; u.t.value = t; u.zen.value.set(m.zen); u.hor.value.set(m.hor); u.glow.value.set(m.glow); u.sun.value.set(...m.sun); u.cl.value.set(m.cloud); u.sh.value.set(m.shade); u.cover.value = m.cover; u.stars.value = m.stars; });
  return <mesh geometry={DOME} material={s} frustumCulled={false} renderOrder={50} />;
};
/** what the gold sees: that season's sky, warm ground, one big soft window of sun. Baked once per season and tab */
const envs = new WeakMap<THREE.WebGLRenderer, Map<string, THREE.Texture>>();
const Env: React.FC<{ season: Season }> = ({ season }) => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    let e = envs.get(gl); if (!e) { e = new Map(); envs.set(gl, e); }
    let x = e.get(season);
    if (!x) {
      const m = MOOD[season], s = new THREE.Scene(), k = season === "night" ? 1.6 : 1;
      s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(m.zen) }, b: { value: new THREE.Color(m.hor) }, g: { value: new THREE.Color(m.gnd) } }, vertexShader: "varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }", fragmentShader: "varying vec3 v; uniform vec3 a,b,g; void main(){ float y=normalize(v).y; vec3 c=y>0.0?mix(b,a,pow(y,0.6)):mix(b*0.5,g*0.55,smoothstep(0.0,-0.25,y)); gl_FragColor=vec4(c,1.0); }" })));
      const pan = (p: V3, w: number, h: number, c: string, i: number) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); q.position.set(...p); q.lookAt(0, 0, 0); s.add(q); };
      pan([-9, 8, 8], 7, 9, m.col, 5 * k * Math.min(1, m.kI / 2)); pan([10, 4, 6], 2.5, 9, m.sky, 2.6 * k); pan([3, 1.5, 12], 5, 2.2, "#ffe2b8", 1.1 * k); pan([-6, 3, -10], 8, 6, m.hor, 1.3 * k);
      const pm = new THREE.PMREMGenerator(gl); x = pm.fromScene(s, 0.02).texture; pm.dispose(); e.set(season, x);
    }
    scene.environment = x; scene.environmentIntensity = MOOD[season].env;
    return () => { scene.environment = null; };
  }, [gl, scene, season]);
  return null;
};
const Key: React.FC<{ m: Mood; size: number; at: V3 }> = ({ m, size, at }) => {
  const l = useMemo(() => { const q = new THREE.DirectionalLight(); q.castShadow = true; q.shadow.mapSize.set(2048, 2048); return q; }, []);
  useEffect(() => () => l.dispose(), [l]);
  useLayoutEffect(() => {
    const d = new THREE.Vector3(...m.key).normalize().multiplyScalar(40);
    l.color.set(m.col); l.intensity = m.kI; l.position.set(at[0] + d.x, at[1] + d.y, at[2] + d.z); l.target.position.set(...at); l.target.updateMatrixWorld();
    const c = l.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 4; c.far = 90; c.updateProjectionMatrix(); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.035;
  });
  return <><primitive object={l} /><primitive object={l.target} /></>;
};

/* ---------------- one mesh for everything that never moves ---------------- */
const U = { uAmS: { value: new THREE.Color() }, uAmG: { value: new THREE.Color() }, uSnow: { value: 0 }, uWet: { value: 0 }, uGrow: { value: 0 }, uG: { value: 0 } };
const O3 = new THREE.Object3D();
const tf = (p: V3, s: V3 = [1, 1, 1], r: V3 = [0, 0, 0]) => { O3.position.set(...p); O3.rotation.set(...r); O3.scale.set(...s); O3.updateMatrix(); return O3.matrix.clone(); };
const CUBE = new THREE.BoxGeometry(1, 1, 1), TUBE = new THREE.CylinderGeometry(1, 1, 1, 12), DISC = new THREE.CylinderGeometry(1, 1, 1, 24), LOG = new THREE.CylinderGeometry(1, 1, 1, 6), ORB = new THREE.SphereGeometry(1, 20, 14), PEB = new THREE.IcosahedronGeometry(1, 1), CONE = new THREE.ConeGeometry(1, 1, 5);
const blob = (seed: number, amp = 0.16, det = 2) => { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const n = 1 + amp * (Math.sin(v.x * 5.1 + seed) * Math.sin(v.y * 6.3 + seed * 2) + 0.6 * Math.sin(v.z * 9 + v.x * 4 + seed)); p.setXYZ(i, v.x * n, v.y * n, v.z * n); } const w = smoothN(g); return w; };
/** share the corners so round things look round */
const smoothN = (g: THREE.BufferGeometry) => { const p = g.attributes.position, m = new Map<string, number>(), ix: number[] = [], q: number[] = []; for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; let j = m.get(k); if (j === undefined) { j = q.length / 3; m.set(k, j); q.push(p.getX(i), p.getY(i), p.getZ(i)); } ix.push(j); } const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(q, 3)); o.setIndex(ix); o.computeVertexNormals(); return o; };
/** kinds: 0 plain, 1 painted plaster, 2 roof tiles (k2 = metres down the slope), 3 timber (k1 across, k2 along) */
class Mold {
  p: number[] = []; n: number[] = []; c: number[] = []; k: number[] = []; ix: number[] = []; col = new THREE.Color(); v = new THREE.Vector3(); nm = new THREE.Matrix3();
  add(g: THREE.BufferGeometry, M: THREE.Matrix4, color: string, kind = 0, tint = 1) {
    const P = g.attributes.position, N = g.attributes.normal, K = g.attributes.uv, b = this.p.length / 3, v = this.v; this.nm.getNormalMatrix(M); this.col.set(color).multiplyScalar(tint);
    let ax = 0; const sc = [0, 0, 0]; if (kind === 3) { g.computeBoundingBox(); const bb = g.boundingBox!; for (let i = 0; i < 3; i++) sc[i] = v.setFromMatrixColumn(M, i).length(); const L = [(bb.max.x - bb.min.x) * sc[0], (bb.max.y - bb.min.y) * sc[1], (bb.max.z - bb.min.z) * sc[2]]; ax = L.indexOf(Math.max(...L)); }
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); let a = 0, d = 0; if (kind === 3) { const q = [v.x * sc[0], v.y * sc[1], v.z * sc[2]]; d = q[ax] + b * 0.013; a = q[(ax + 1) % 3] + q[(ax + 2) % 3]; } else if (kind === 2) { a = K.getX(i); d = K.getY(i); }
      v.applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(this.nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(this.col.r, this.col.g, this.col.b); this.k.push(kind, a, d);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.ix.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.ix.push(b + i);
  }
  bar(a: V3, b: V3, r: number, color: string, g: THREE.BufferGeometry = LOG, kind = 0) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); this.add(g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(r, L, r)), color, kind); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("aC", new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute("aK", new THREE.Float32BufferAttribute(this.k, 3)); g.setIndex(this.ix); return g; }
}
/** the same stone as petrify.tsx, but it only works out what a pixel needs: no edge noise away from the edge, no grain where it is awake or too far to see */
const SU = stoneUniforms(), FAST = `${STONE_GLSL}
float gS,gRim,gFw;
void stSet(vec3 w){ gS=1.0; gRim=0.0; gFw=length(fwidth(w)); if(uAlive.w>0.0){ float d=length(w-uAlive.xyz)-uAlive.w, e=9.0, c=0.0, a=d<-0.3?1.0:(d>0.25?0.0:1.0-smoothstep(-0.12,0.05,stEdge(w,uAlive)));
  if(uCold.w>0.0){ e=length(w-uCold.xyz)-uCold.w; c=e<-0.3?1.0:(e>0.25?0.0:1.0-smoothstep(-0.12,0.05,stEdge(w,uCold))); } gS=1.0-a*(1.0-c); if(uRim>0.0&&min(abs(d),abs(e))<0.95) gRim=stRimK(w); } }
vec3 stDo(vec3 c, vec3 p, float up){ if(gS<=0.0) return c; float L=dot(c,vec3(0.3,0.59,0.11)), n=sn3(p*2.6), g=gFw<0.016?sn3(p*46.0):0.5, v=gFw<0.03?smoothstep(0.03,0.0,abs(sn3(p*3.4+7.0)-0.5)):0.0;
  vec3 st=mix(vec3(0.225,0.222,0.225),vec3(0.335,0.325,0.31),n)*(0.62+0.62*sqrt(clamp(L,0.0,1.0)))*(0.86+0.24*g); st*=1.0-0.28*v;
  if(uMoss>0.03){ float m=uMoss*smoothstep(0.62-0.35*uMoss,0.9-0.35*uMoss,0.55*sn3(p*3.1+3.0)+0.3*g+0.32*clamp(up,0.0,1.0)); st=mix(st,mix(vec3(0.045,0.10,0.035),vec3(0.10,0.17,0.055),g),clamp(m,0.0,1.0)*0.9); } return mix(c,st,gS); }
vec3 stGrad(vec3 x){ vec3 i=floor(x),f=fract(x),u=f*f*(3.0-2.0*f),q=6.0*f*(1.0-f); float a=sh3(i),b=sh3(i+vec3(1,0,0)),c=sh3(i+vec3(0,1,0)),d=sh3(i+vec3(1,1,0)),e=sh3(i+vec3(0,0,1)),k=sh3(i+vec3(1,0,1)),g=sh3(i+vec3(0,1,1)),h=sh3(i+vec3(1,1,1));
  float k1=b-a,k2=c-a,k3=e-a,k4=a-b-c+d,k5=a-c-e+g,k6=a-b-e+k,k7=-a+b+c-d+e-k-g+h; return q*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y); }`;
const BUMPY = ["#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n if(gS>0.01&&gFw<0.05) normal=normalize(normal+0.21*gS*stGrad(vW*13.0));"] as const, GLOWY = ["#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance=totalEmissiveRadiance*(1.0-gS)+vec3(1.0,0.72,0.30)*gRim;"] as const;
const VERT = "attribute vec3 aC, aK; varying vec3 vC, vK, vW;", VBODY = `
 vC=aC; vK=aK; { vec4 q=vec4(transformed,1.0);
 #ifdef USE_INSTANCING
  q=instanceMatrix*q;
 #endif
 vW=(modelMatrix*q).xyz; }`;
/** matt things skip the reflections (a third of the frame time) and get the sky's soft light from two colours instead */
const AMB = ["#include <lights_fragment_begin>", "#include <lights_fragment_begin>\n irradiance+=mix(uAmG,uAmS,0.5+0.5*dot(normal,(viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz));"] as const;
/** painted things: plaster, tiles, timber. Snow and rain go on last, over stone too */
const paint = (stone: boolean, o: THREE.MeshLambertMaterialParameters = {}) => {
  const m = new THREE.MeshLambertMaterial(o); m.customProgramCacheKey = () => `paint${stone}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, SU, U);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${VERT}`).replace("#include <project_vertex>", `${VBODY}\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vC,vK,vW; uniform float uSnow,uWet; uniform vec3 uAmS,uAmG; ${NOISE} ${FAST}`).replace(...AMB).replace(...BUMPY).replace(...GLOWY)
      .replace("#include <map_fragment>", `{ stSet(vW); ${stone ? "" : "gS=0.0; gRim=0.0;"} vec3 c=vC; float fw=gFw;
        if(vK.x>2.5){ float g=wn(vec2(vK.y*38.0,vK.z*2.2))*0.6+wn(vec2(vK.y*90.0,vK.z*5.0))*0.4; c*=0.62+0.62*g; c=mix(c,c*0.35,smoothstep(0.80,0.93,wn(vec2(vK.y*17.0+5.0,vK.z*0.8)))); }
        else if(vK.x>1.5){ float a=1.0-smoothstep(0.05,0.2,fw), r=fract(vK.z/0.30); float id=wh(vec2(floor(vK.y/0.17),floor(vK.z/0.30))); c*=mix(0.92,(0.78+0.42*id)*mix(0.5,1.0,smoothstep(0.0,0.16,r)),a); }
        else if(vK.x>0.5){ vec2 q=vec2(vW.x+vW.z,vW.y); float n=0.6*wn(q*1.1)+0.4*wn(q*4.3); c*=0.86+0.26*n; c=mix(c,c*vec3(0.80,0.72,0.64),(1.0-smoothstep(0.0,1.1,vW.y+0.5*n))*0.7); }
        diffuseColor.rgb=c; }`)
      .replace("#include <alphamap_fragment>", `{ vec3 u=normalize(cross(dFdx(vW),dFdy(vW))); diffuseColor.rgb=stDo(diffuseColor.rgb,vW,u.y); diffuseColor.rgb*=1.0-0.42*uWet*(0.55+0.45*clamp(u.y,0.0,1.0)); if(uSnow>0.0&&u.y>0.1) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.78,0.83,0.90),uSnow*smoothstep(0.30,0.52,u.y+0.22*(wn(vW.xz*7.0+vW.y*3.0)-0.5))); }`);
  };
  return m;
};
const PAINT = paint(true), CLOTH = paint(true, { side: THREE.DoubleSide });

/* ---------------- the lie of the land ---------------- */
const lane = (z: number) => (z > -9 ? -1.4 : 0.4 + 0.2 * z + 0.9 * Math.sin((z + 9) * 0.17)); // middle of the street that runs off behind
const land = (x: number, z: number) => { const b = Math.max(0, -11.8 - z); return b === 0 ? 0 : 0.085 * b + 0.26 * Math.min(8, Math.max(0, Math.abs(x - lane(z)) - 1.9)) * smooth(b / 15) + 0.34 * Math.max(0, -35 - z); };
type Hs = { x: number; z: number; r?: number; w: number; h: number; d?: number; c: string; roof?: string; sh?: string; gable?: boolean; shop?: string; balc?: boolean; lo?: boolean };
const CORAL = "#f0664a", SAFF = "#f6ab2c", SKYB = "#5fb2e2", MINT = "#7fcfa6", CREAM = "#f0dfbd", ROSE = "#ef8f86";
const HOUSES: Hs[] = [
  { x: 0.86, z: -10.1, w: 2.3, h: 4.7, c: SAFF, sh: "#1f7f86", shop: CORAL, gable: true },
  { x: 3.12, z: -9.9, r: -0.05, w: 2.14, h: 5.5, c: SKYB, sh: "#f4ead2", balc: true },
  { x: 5.22, z: -9.1, r: -0.34, w: 2.2, h: 4.5, c: ROSE, sh: "#3f8f5a", shop: "#3a8fd0", gable: true },
  { x: 6.95, z: -7.35, r: -0.82, w: 2.3, h: 5.2, c: MINT, sh: "#d9573e" },
  { x: 8.0, z: -4.95, r: -1.3, w: 2.4, h: 4.6, c: CREAM, sh: "#2f7fb8", shop: SAFF },
  { x: 8.25, z: -2.4, r: -1.5, w: 2.4, h: 5.3, c: CORAL, sh: "#f4ead2", gable: true },
  { x: 8.3, z: 0.2, r: -PI / 2, w: 2.5, h: 4.5, c: SAFF, sh: "#2f7fb8" }, { x: 8.3, z: 2.9, r: -PI / 2, w: 2.5, h: 5.1, c: SKYB, sh: "#f4ead2", gable: true },
  { x: -3.95, z: -10.0, r: 0.04, w: 2.3, h: 5.6, c: CORAL, sh: "#2a6f74", balc: true },
  { x: -6.08, z: -9.2, r: 0.36, w: 2.15, h: 4.6, c: MINT, sh: "#e8643f", shop: SAFF, gable: true },
  { x: -7.6, z: -7.4, r: 0.86, w: 2.3, h: 5.3, c: SAFF, sh: "#2f7fb8" },
  { x: -8.5, z: -5.0, r: 1.34, w: 2.4, h: 4.4, c: SKYB, sh: "#f4ead2", gable: true },
  { x: -8.7, z: -2.4, r: 1.52, w: 2.4, h: 5.0, c: CREAM, sh: "#d9573e", shop: MINT }, { x: -8.75, z: 0.2, r: PI / 2, w: 2.5, h: 4.4, c: CORAL, sh: "#2a6f74" }, { x: -8.75, z: 2.9, r: PI / 2, w: 2.5, h: 4.9, c: MINT, sh: "#f4ead2", gable: true },
  ...([[-0.5, -14.6, 2.2, 3.7, CREAM], [1.8, -14.9, 2.2, 4.5, ROSE], [4.2, -14.4, 2.3, 6.0, SAFF], [7.0, -13.2, 2.5, 4.6, CORAL], [9.8, -11.0, 2.6, 4.4, SKYB], [-5.8, -14.6, 2.2, 3.9, SKYB], [-8.4, -13.2, 2.4, 4.3, ROSE], [-10.6, -10.6, 2.6, 4.2, SAFF],
    [-1.4, -19.6, 2.3, 3.6, SAFF], [1.2, -20.2, 2.3, 3.9, MINT], [7.8, -18.4, 2.5, 4.0, CREAM], [10.4, -16.6, 2.6, 4.2, MINT], [-7.0, -19.4, 2.3, 3.6, CORAL], [-9.7, -18.2, 2.5, 3.9, CREAM], [-12.4, -15.6, 2.6, 3.9, MINT],
    [-2.2, -25.4, 2.4, 3.3, CORAL], [0.8, -26.2, 2.4, 3.4, SKYB], [3.8, -24.8, 2.4, 3.6, ROSE], [-7.6, -25.2, 2.4, 3.3, SAFF], [-10.6, -24.2, 2.5, 3.5, SKYB], [8.6, -24.0, 2.5, 3.6, SAFF], [-1.6, -31.5, 2.4, 3.2, CREAM], [-8.4, -31.0, 2.4, 3.2, ROSE], [12.4, -21.5, 2.6, 3.8, CORAL], [-13.6, -21, 2.6, 3.6, SAFF]] as [number, number, number, number, string][])
    .map(([x, z, w, h, c], i): Hs => ({ x, z, w, h, c, r: -0.03 * x + 0.1 * (hash(i * 7) - 0.5), lo: true, gable: hash(i * 3) > 0.5, sh: ["#2a6f74", "#f4ead2", "#d9573e", "#2f7fb8"][i % 4] })),
];
const TILES = ["#c9583a", "#b94c33", "#d66f45", "#c25f3f"], WHITE = "#efe6d2", GREY = "#b9a78f", IRON = "#3a3734", LEAFS = ["#3f8f3a", "#5aa83f", "#2f7a3a"], BLOOM = ["#ff5a6e", "#ffd23f", "#ff8ac0", "#ff7a2a", "#fff0e0"];
/** barrel tiles: a wavy sheet, w wide, l down the slope */
const sheet = (w: number, l: number) => { const n = Math.round(w / 0.17), P: number[] = [], K: number[] = [], ix: number[] = [], S = 4; for (let j = 0; j < 2; j++) for (let i = 0; i <= n * S; i++) { const u = i / (n * S), f = (i % S) / S; P.push((u - 0.5) * w, 0.055 * Math.sin(PI * f), j * l); K.push(u * n * 0.17, j * l); } const r = n * S + 1; for (let i = 0; i < n * S; i++) ix.push(i, r + i, i + 1, i + 1, r + i, r + i + 1); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(K, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const PRISM = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); })();
/** a round thing for 20 triangles: twelve corners, soft normals */
const DOT = smoothN(new THREE.IcosahedronGeometry(1, 0)), PIP8 = smoothN(new THREE.OctahedronGeometry(1, 0)), BALLS = smoothN(new THREE.IcosahedronGeometry(1, 1));
type Hinge = { M: THREE.Matrix4; side: number; p: V3; c: string; i: number };
type Rag = { o: V3; u: V3; w: number; h: number; tri: boolean; c: string; s: number };
type Leaf = { p: V3; r: V3; s: number; k: number; b: boolean };
type Town = { geo: THREE.BufferGeometry; small: THREE.BufferGeometry; wide: THREE.BufferGeometry; hinges: Hinge[]; perch: { p: V3; r: number }[]; rags: Rag[]; ivy: Leaf[] };
const FT: V3 = [-2.75, 0, -6.9], ST: V3 = [2.5, 0, -5.3];

const town = once((): Town => {
  const m = new Mold(), sm = new Mold(), fm = new Mold(), hinges: Hinge[] = [], perch: Town["perch"] = [], rags: Rag[] = [], ivy: Leaf[] = [];
  const cache = new Map<string, THREE.BufferGeometry>(), sh = (w: number, l: number) => { const k = `${w.toFixed(2)}|${l.toFixed(2)}`; let g = cache.get(k); if (!g) { g = sheet(w, l); cache.set(k, g); } return g; };
  const leafy = [blob(1, 0.09), blob(2.3, 0.09), blob(4, 0.09)], bush = [blob(5, 0.2, 1), blob(6, 0.2, 1)], tiny = [blob(5, 0.2, 0), blob(7, 0.2, 0)];
  const planter = (H: THREE.Matrix4, x: number, y: number, z: number, w: number, id: number) => {
    m.add(CUBE, H.clone().multiply(tf([x, y, z], [w, 0.13, 0.17])), "#a5552f", 3);
    for (let i = 0; i < 4; i++) sm.add(tiny[i % 2], H.clone().multiply(tf([x + (i / 3 - 0.5) * w * 0.8, y + 0.1 + 0.03 * hash(id + i), z + 0.02], [0.14, 0.12, 0.13], [i, i * 2, 0])), LEAFS[i % 3]);
    for (let i = 0; i < 9; i++) sm.add(PIP8, H.clone().multiply(tf([x + (hash(id * 3 + i) - 0.5) * w * 0.95, y + 0.1 + 0.14 * hash(id + i * 5), z + 0.06 + 0.08 * hash(id + i * 9)], [0.054, 0.054, 0.054])), BLOOM[(id + (i % 3)) % 5]);
  };
  const awning = (H: THREE.Matrix4, x: number, y: number, w: number, c: string) => {
    const n = 2 * Math.round(w / 0.36) + 1, s = w / n, L = 0.72, a = 0.5;
    for (let i = 0; i < n; i++) { const q = i % 2 ? WHITE : c, X = x + (i + 0.5 - n / 2) * s; m.add(CUBE, H.clone().multiply(tf([X, y - 0.5 * L * Math.sin(a), 0.03 + 0.5 * L * Math.cos(a)], [s, 0.03, L], [a, 0, 0])), q); m.add(TUBE, H.clone().multiply(tf([X, y - L * Math.sin(a) - 0.05, 0.03 + L * Math.cos(a)], [s * 0.5, 0.022, 0.13], [PI / 2, 0, 0])), q); }
  };
  // fountain
  { const lat = (pts: [number, number][], n = 36) => new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(...q)), n), F = tf(FT), st = "#d9c6a4"; m.add(lat([[1.32, 0], [1.32, 0.12], [1.16, 0.16], [1.12, 0.4], [1.22, 0.46], [1.24, 0.56], [1.16, 0.6], [1.04, 0.56], [1.0, 0.44], [0.96, 0.2], [0, 0.2]]), F, st); m.add(lat([[0.34, 0.2], [0.3, 0.34], [0.16, 0.44], [0.13, 0.7], [0.2, 0.84], [0.16, 0.92], [0.34, 1.02], [0.6, 1.14], [0.66, 1.24], [0.58, 1.26], [0.4, 1.16], [0.12, 1.14], [0.1, 1.34], [0.17, 1.42], [0.1, 1.5]]), F, st); m.add(blob(3, 0.1, 1), tf([FT[0], 1.6, FT[2]], [0.15, 0.2, 0.15]), st); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; sm.add(BALLS, tf([FT[0] + 1.17 * Math.cos(a), 0.3, FT[2] + 1.17 * Math.sin(a)], [0.1, 0.1, 0.1]), st); } }
  // market stall
  { const S = tf(ST, [1, 1, 1], [0, -0.16, 0]), b = (p: V3, s: V3, c: string, k = 0, r: V3 = [0, 0, 0]) => m.add(CUBE, S.clone().multiply(tf(p, s, r)), c, k); for (const x of [-0.92, 0.92]) { b([x, 0.98, -0.42], [0.07, 1.96, 0.07], "#8a5a34", 3); b([x, 0.86, 0.42], [0.07, 1.72, 0.07], "#8a5a34", 3); } b([0, 0.52, 0.12], [1.86, 0.06, 0.8], "#a06a3c", 3); b([0, 0.26, 0.5], [1.86, 0.5, 0.05], "#3a9aa0"); for (let i = 0; i < 6; i++) b([-0.78 + i * 0.312, 0.26, 0.53], [0.03, 0.5, 0.03], WHITE);
    const FR = ["#ff8a1e", "#e8382c", "#ffd52e", "#7cc040", "#9a4fc0", "#ff6a5a"]; for (let c = 0; c < 6; c++) { const X = -0.62 + (c % 3) * 0.62, Z = c < 3 ? 0.3 : -0.08, Y = c < 3 ? 0.62 : 0.8; b([X, Y, Z], [0.56, 0.12, 0.34], "#c08a50", 3, [0.3, 0, 0]); for (let i = 0; i < 12; i++) sm.add(DOT, S.clone().multiply(tf([X - 0.19 + (i % 4) * 0.126, Y + 0.1 - 0.035 * (Math.floor(i / 4) - 1) + 0.02 * hash(i + c), Z - 0.1 + Math.floor(i / 4) * 0.1], [0.074, 0.074, 0.074])), FR[c], 0, 0.85 + 0.3 * hash(i * 3 + c)); }
    for (let i = 0; i < 11; i++) { const X = (i - 5) * 0.19, q = i % 2 ? WHITE : CORAL; b([X, 1.99, 0.06], [0.19, 0.035, 1.24], q, 0, [0.24, 0, 0]); m.add(TUBE, S.clone().multiply(tf([X, 1.8, 0.665], [0.095, 0.024, 0.13], [PI / 2, 0, 0])), q); } }
  // pots with little lemon trees, parasols, crates
  for (const [x, z, s] of [[-0.62, -9.45, 1], [2.05, -9.2, 0.9], [-5.0, -8.2, 1.1], [4.3, -8.4, 1.05], [6.6, -2.9, 1.1], [-7.2, -1.2, 1.1]] as V3[]) { m.add(new THREE.CylinderGeometry(0.27, 0.19, 0.42, 14), tf([x, 0.21 * s, z], [s, s, s]), "#c8623a"); m.add(TUBE, tf([x, 0.42 * s, z], [0.3 * s, 0.07 * s, 0.3 * s]), "#d8744a"); m.add(LOG, tf([x, 0.72 * s, z], [0.035 * s, 0.6 * s, 0.035 * s]), "#7a5230"); m.add(leafy[0], tf([x, 1.24 * s, z], [0.42 * s, 0.4 * s, 0.42 * s], [0, x, 0]), LEAFS[1]); for (let i = 0; i < 11; i++) { const a = i * 2.4, e = 1.0 - 1.5 * hash(i + x); sm.add(DOT, tf([x + 0.42 * s * Math.cos(a) * Math.cos(e), 1.24 * s + 0.4 * s * Math.sin(e), z + 0.42 * s * Math.sin(a) * Math.cos(e)], [0.06 * s, 0.07 * s, 0.06 * s]), "#ffd52e"); } }
  for (const [x, z, k] of [[5.0, -5.6, 0], [5.7, -2.2, 1], [-5.6, -4.6, 1]] as V3[]) { m.bar([x, 0, z], [x, 2.0, z], 0.03, "#8a5a34", LOG); m.add(DISC, tf([x, 0.56, z], [0.42, 0.04, 0.42]), WHITE); const n = 12; for (let i = 0; i < n; i++) { const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, g = new THREE.BufferGeometry(), R = 1.15; g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.42, 0, R * Math.sin(a0), 0, R * Math.cos(a0), R * Math.sin(a1), 0, R * Math.cos(a1), 0, 0.4, 0, R * Math.sin(a1), -0.02, R * Math.cos(a1), R * Math.sin(a0), -0.02, R * Math.cos(a0)], 3)); g.computeVertexNormals(); m.add(g, tf([x, 1.8, z]), i % 2 ? WHITE : k ? SAFF : CORAL); } for (const q of [-1, 1]) { m.add(DISC, tf([x + q * 0.62, 0.34, z + 0.2], [0.18, 0.04, 0.18]), "#3a9aa0"); m.bar([x + q * 0.62, 0, z + 0.2], [x + q * 0.62, 0.34, z + 0.2], 0.03, IRON); } }
  for (const [x, y, z, r] of [[3.75, 0.17, -4.7, 0.3], [4.1, 0.17, -4.95, -0.2], [3.9, 0.5, -4.85, 0.7], [-4.6, 0.17, -8.9, 0.2]] as [number, number, number, number][]) { m.add(CUBE, tf([x, y, z], [0.42, 0.32, 0.36], [0, r, 0]), "#b98650", 3); for (const q of [-1, 1]) m.add(CUBE, tf([x, y + q * 0.12, z], [0.45, 0.05, 0.39], [0, r, 0]), "#99683a", 3); }
  HOUSES.forEach((b, id) => {
    const S2 = b.lo && (b.x > 3.4 || b.x < -9) ? fm : sm; // only the wide shot sees those
    const d = b.d ?? 2.6, y0 = b.lo ? Math.min(land(b.x - 1, b.z), land(b.x + 1, b.z)) : 0, H = tf([b.x, y0, b.z], [1, 1, 1], [0, b.r ?? 0, 0]), at = (p: V3, s: V3, r: V3 = [0, 0, 0]) => H.clone().multiply(tf(p, s, r)), box = (p: V3, s: V3, c: string, k = 0, r: V3 = [0, 0, 0]) => m.add(CUBE, at(p, s, r), c, k), fine = (p: V3, s: V3, c: string, k = 0) => S2.add(CUBE, at(p, s), c, k), wd = (p: V3): V3 => { const v = new THREE.Vector3(...p).applyMatrix4(H); return [v.x, v.y, v.z]; };
    const { w, h } = b, big = b.lo ? S2 : m, roofC = TILES[id % 4];
    big.add(b.lo ? CUBE : new RoundedBoxGeometry(w, h, d, 1, 0.045), b.lo ? at([0, h / 2 - 0.5, -d / 2], [w, h + 1, d]) : at([0, h / 2, -d / 2], [1, 1, 1]), b.c, 1);
    // roof
    const half = (b.gable ? w : d) / 2, over = 0.24, sl = b.gable ? 0.72 : 0.5, run = half + over, rise = run * sl, len = Math.hypot(run, rise), an = Math.atan(sl), wide = (b.gable ? d : w) + 0.34, R0 = at([0, h + half * sl + 0.02, -d / 2], [1, 1, 1], [0, b.gable ? PI / 2 : 0, 0]);
    for (const q of [0, PI]) { const S = R0.clone().multiply(tf([0, 0.05, 0], [1, 1, 1], [0, q, 0])).multiply(tf([0, 0, 0], [1, 1, 1], [an, 0, 0])); S2.add(sh(wide, len), S, roofC, 2); big.add(CUBE, S.clone().multiply(tf([0, -0.035, len / 2], [wide - 0.02, 0.05, len - 0.02])), WHITE); }
    S2.add(LOG, R0.clone().multiply(tf([0, 0.09, 0], [0.085, wide, 0.085], [0, 0, PI / 2])), roofC, 0, 1.1);
    big.add(PRISM, R0.clone().multiply(tf([0, -half * sl - 0.02, 0], [2 * half, half * sl, wide - 0.34], [0, PI / 2, 0])), b.c, 1);
    if (id % 3 !== 1) { const box = (p: V3, s: V3, c: string, k = 0) => big.add(CUBE, at(p, s), c, k); box([w * 0.27, h + 0.75, -d * 0.7], [0.3, 1.1, 0.34], b.lo ? WHITE : b.c, 1); box([w * 0.27, h + 1.32, -d * 0.7], [0.4, 0.09, 0.44], GREY); S2.add(LOG, at([w * 0.27, h + 1.45, -d * 0.7], [0.08, 0.2, 0.08]), roofC); }
    if (!b.lo) { const top = h + half * sl + 0.19; for (let i = 0; i < 3; i++) { const u = (hash(id * 5 + i * 3) - 0.5) * (b.gable ? d : w) * 0.8; perch.push({ p: wd(b.gable ? [0, top, -d / 2 + u] : [u, top, -d / 2]), r: hash(id + i) * TAU }); } }
    // front: base, belts, windows, door
    if (b.lo) fine([0, h - 0.06, 0.02], [w + 0.1, 0.12, 0.14], WHITE); else { box([0, 0.2, 0.0], [w + 0.05, 0.42, 0.09], GREY, 1); box([0, 1.72, 0.0], [w + 0.03, 0.09, 0.1], WHITE); box([0, h - 0.06, 0.02], [w + 0.1, 0.12, 0.14], WHITE); }
    if (!b.lo) for (const s of [-1, 1]) for (let i = 0; i < Math.floor((h - 0.5) / 0.4); i++) fine([s * (w / 2 - 0.09), 0.62 + i * 0.4, 0.0], [i % 2 ? 0.19 : 0.27, 0.27, 0.07], WHITE);
    const fl = Math.floor((h - 1.75) / 1.16);
    for (let f = 0; f < fl + (b.gable && !b.lo ? 1 : 0); f++) for (const s of f < fl ? [-1, 1] : [0]) {
      const loft = f === fl, x = s * w * 0.245, y = loft ? h + 0.32 : 2.42 + f * 1.16 + (h - 1.75 - fl * 1.16) * 0.3, ww = loft ? 0.34 : 0.46, wh = loft ? 0.42 : 0.76;
      if (b.lo) { fine([x, y, 0.0], [ww + 0.12, wh + 0.12, 0.05], WHITE); fine([x, y, 0.02], [ww, wh, 0.03], "#31506a"); for (const q of [-1, 1]) fine([x + q * (ww / 2 + 0.16), y, 0.02], [0.2, wh, 0.05], b.sh!); continue; }
      fine([x, y, 0.0], [ww, wh, 0.02], "#2b4a64"); for (const q of [-1, 1]) { box([x + q * (ww / 2 + 0.03), y, 0.02], [0.07, wh + 0.12, 0.09], WHITE); box([x, y + q * (wh / 2 + 0.03), 0.02], [ww + 0.12, 0.07, 0.09], WHITE); }
      fine([x, y, 0.015], [0.03, wh, 0.03], WHITE); fine([x, y + wh * 0.12, 0.015], [ww, 0.028, 0.03], WHITE); box([x, y - wh / 2 - 0.07, 0.06], [ww + 0.24, 0.06, 0.17], WHITE);
      if (!loft) { box([x, y + wh / 2 + 0.1, 0.04], [ww + 0.22, 0.05, 0.13], WHITE); for (const q of [-1, 1]) hinges.push({ M: at([x + q * (ww / 2 + 0.045), y, 0.07], [1, 1, 1]), side: q, p: wd([x, y, 0]), c: b.sh!, i: hinges.length }); if ((id + f + (s > 0 ? 1 : 0)) % 2 === 0) planter(H, x, y - wh / 2 - 0.09, 0.2, 0.62, id * 7 + f * 3 + s + 1); }
    }
    const dx = b.shop ? -w * 0.29 : id % 2 ? w * 0.22 : -w * 0.22, dc = b.lo ? b.sh! : ["#2a7f86", "#a83a2c", "#2f6f9f", "#4a8a4a"][id % 4];
    if (b.lo) fine([dx, 0.7, 0.01], [0.6, 1.4, 0.06], dc);
    else {
      box([dx, 0.56, 0.01], [0.74, 1.12, 0.1], WHITE); m.add(TUBE, at([dx, 1.12, 0.01], [0.37, 0.1, 0.37], [PI / 2, 0, 0]), WHITE); box([dx, 0.56, 0.05], [0.56, 1.12, 0.06], dc, 3); m.add(TUBE, at([dx, 1.12, 0.05], [0.28, 0.06, 0.28], [PI / 2, 0, 0]), dc); for (const q of [0.36, 0.86]) fine([dx, q, 0.085], [0.36, 0.3, 0.02], dc); S2.add(DOT, at([dx + 0.2, 0.62, 0.1], [0.032, 0.032, 0.032]), "#e8b040"); box([dx, 0.05, 0.22], [0.86, 0.1, 0.4], GREY, 1);
      if (b.shop) { const sx = w * 0.17; box([sx, 0.95, 0.0], [1.1, 0.84, 0.02], "#2b4a64"); for (const q of [-1, 1]) { box([sx + q * 0.56, 0.95, 0.03], [0.08, 0.94, 0.1], dc); box([sx, 0.95 + q * 0.45, 0.03], [1.2, 0.08, 0.1], dc); } box([sx, 0.95, 0.02], [0.035, 0.84, 0.03], dc); planter(H, sx, 0.42, 0.2, 1.0, id * 11); awning(H, sx * 0.4, 1.72, w * 0.92, b.shop); }
      else { const sx = -dx * 1.1; box([sx, 0.98, 0.0], [0.5, 0.62, 0.02], "#2b4a64"); for (const q of [-1, 1]) { box([sx + q * 0.28, 0.98, 0.02], [0.07, 0.74, 0.09], WHITE); box([sx, 0.98 + q * 0.34, 0.02], [0.62, 0.07, 0.09], WHITE); } box([sx, 0.98, 0.015], [0.03, 0.62, 0.03], WHITE); planter(H, sx, 0.56, 0.17, 0.64, id * 5); m.bar(wd([dx * 0.1, 1.62, 0.0]), wd([dx * 0.1, 1.62, 0.3]), 0.018, IRON); m.add(LOG, at([dx * 0.1, 1.45, 0.3], [0.075, 0.2, 0.075]), "#ffd98a"); m.add(CONE, at([dx * 0.1, 1.6, 0.3], [0.12, 0.12, 0.12]), IRON); }
      if (b.balc) { const y = 1.82 + 1.16; box([0, y, 0.24], [w * 0.86, 0.09, 0.5], WHITE); box([0, y + 0.5, 0.47], [w * 0.86, 0.045, 0.045], IRON); for (let i = 0; i <= 12; i++) fine([(i / 12 - 0.5) * w * 0.84, y + 0.26, 0.47], [0.024, 0.48, 0.024], IRON); for (const q of [-1, 1]) { box([q * w * 0.42, y + 0.5, 0.24], [0.045, 0.045, 0.46], IRON); box([q * w * 0.3, y - 0.12, 0.16], [0.09, 0.18, 0.3], WHITE); } planter(H, 0, y + 0.44, 0.54, w * 0.7, id * 13); }
      // ivy: vines that wander up the wall
      if (Math.abs(b.x) < 8.1) for (let v = 0; v < 7; v++) { let x = (v / 6 - 0.5) * (w - 0.1), y = 0; const reach = (0.5 + 0.55 * hash(id * 9 + v)) * h, dr = (hash(id + v * 3) - 0.5) * 0.5; for (let i = 0; y < reach; i++) { const q = id * 91 + v * 37 + i; y += 0.075; x += 0.05 * dr + 0.09 * (hash(q) - 0.5); x = Math.max(-w / 2, Math.min(w / 2, x)); const p = wd([x + 0.28 * (hash(q + 2) - 0.5), y + 0.1 * (hash(q + 4) - 0.5), 0.1 + 0.05 * hash(q + 6)]); ivy.push({ p, r: [0.5 * (hash(q + 8) - 0.5) - 0.25, (b.r ?? 0) + 0.7 * (hash(q + 10) - 0.5), TAU * hash(q + 12)], s: (0.17 + 0.12 * hash(q + 14)) * (1.15 - 0.4 * (y / h)), k: 0.06 + 0.84 * (y / h) + 0.12 * hash(q + 16) + 0.035 * v, b: hash(q + 18) > 0.74 }); } }
    }
  });
  // tower on the right shoulder of the town
  { const T = tf([5.6, land(5.6, -18), -18.2], [1, 1, 1], [0, -0.2, 0]), b = (p: V3, s: V3, c: string, k = 0, r: V3 = [0, 0, 0]) => m.add(CUBE, T.clone().multiply(tf(p, s, r)), c, k); b([0, 3.7, 0], [1.9, 8.4, 1.9], CREAM, 1); for (const y of [2.6, 5.4, 7.9]) b([0, y, 0], [2.1, 0.16, 2.1], WHITE); for (const x of [-1, 1]) for (const z of [-1, 1]) b([x * 0.78, 8.8, z * 0.78], [0.34, 1.8, 0.34], CREAM, 1); b([0, 9.75, 0], [2.2, 0.22, 2.2], WHITE); m.add(new THREE.ConeGeometry(1.5, 1.5, 4, 1), T.clone().multiply(tf([0, 10.6, 0], [1, 1, 1], [0, PI / 4, 0])), TILES[0]); sm.add(BALLS, T.clone().multiply(tf([0, 11.4, 0], [0.16, 0.16, 0.16])), "#e8b040"); m.add(DISC, T.clone().multiply(tf([0, 6.7, 0.96], [0.62, 0.08, 0.62], [PI / 2, 0, 0])), WHITE); b([0, 6.86, 1.02], [0.07, 0.36, 0.04], IRON); b([0.13, 6.64, 1.02], [0.3, 0.07, 0.04], IRON, 0, [0, 0, -0.4]); }
  for (const [x, z] of [[-1.9, -2.3], [-2.25, -2.0], [-1.55, -2.75], [2.5, -2.9], [2.95, -3.2], [2.2, -3.4], [0.5, -5.4], [0.15, -5.9], [-0.5, -6.3], [3.4, -1.5], [3.75, -1.1], [-3.6, -4.1], [-3.95, -3.7], [-4.0, 0.9], [3.5, 2.1]] as [number, number][]) perch.push({ p: [x, 0, z], r: x * 9 + z * 5 });
  for (const a of [0.5, 1.9, 2.6, 4.4, 5.5]) perch.push({ p: [FT[0] + 1.17 * Math.sin(a), 0.6, FT[2] + 1.17 * Math.cos(a)], r: a });
  // strings of flags, and washing over the street
  const WIRE = new THREE.CylinderGeometry(1, 1, 1, 3, 1, true), line = (a: V3, b: V3, sag: number, each: (p: V3, u: V3, i: number, k: number) => void, step: number, r = 0.012) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.round(L / step), q = (k: number): V3 => { const p = lerpV(a, b, k); return [p[0], p[1] - sag * 4 * k * (1 - k), p[2]]; }; for (let i = 0; i < 16; i++) sm.bar(q(i / 16), q((i + 1) / 16), r, "#e9dcc0", WIRE); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, s = q(k - 0.004), e = q(k + 0.004), d = Math.hypot(e[0] - s[0], e[1] - s[1], e[2] - s[2]); each(q(k), [(e[0] - s[0]) / d, (e[1] - s[1]) / d, (e[2] - s[2]) / d], i, k); } };
  const PEN = [CORAL, "#ffc22e", "#3f9fe0", "#5fc890", "#f4ead2"], flag = (seed: number) => (p: V3, u: V3, i: number) => { rags.push({ o: p, u, w: 0.3, h: 0.4, tri: true, c: PEN[(i + seed) % 5], s: seed * 40 + i }); };
  line([-7.5, 4.5, -6.0], [7.2, 4.5, -5.6], 1.05, flag(0), 0.44); line([-3.6, 5.2, -9.7], [7.7, 4.4, -3.4], 0.85, flag(2), 0.44); line([-8.2, 4.3, -3.0], [2.9, 5.2, -9.6], 0.8, flag(4), 0.44);
  const wash = (seed: number) => (p: V3, u: V3, i: number) => { const j = (i + seed) % 4, c = ["#f4ead2", "#ff8f7a", "#8fc9ee", "#ffd46a", "#a8e0c0"][(i * 2 + seed) % 5], s = 300 + seed * 20 + i; if (j === 0) { rags.push({ o: p, u, w: 0.3, h: 0.5, tri: false, c, s }); for (const q of [-1, 1]) rags.push({ o: [p[0] + u[0] * q * 0.2, p[1] + u[1] * q * 0.2, p[2]], u, w: 0.12, h: 0.2, tri: false, c, s }); } else rags.push({ o: p, u, w: [0, 0.44, 0.2, 0.36][j], h: [0, 0.66, 0.32, 0.46][j], tri: false, c, s }); };
  line([-2.85, 3.75, -9.9], [-0.25, 3.65, -9.95], 0.16, wash(1), 0.5, 0.009); line([-2.85, 2.62, -10.7], [-0.25, 2.7, -10.7], 0.12, wash(3), 0.52, 0.009); line([5.9, 3.4, -8.3], [7.3, 3.5, -6.5], 0.12, wash(0), 0.52, 0.009);
  // hills: olives and cypresses
  const ok = (x: number, z: number, r: number) => Math.abs(x - lane(z)) > r && !HOUSES.some((h) => Math.abs(h.x - x) < 2.0 && z < h.z + 1.2 && z > h.z - 4);
  for (let i = 0, n = 0; i < 260 && n < 62; i++) { const x = -26 + 52 * hash(i * 3 + 1), z = -17 - 42 * hash(i * 5 + 2); if (!ok(x, z, 2.2) || Math.abs(x) > 8 - z * 0.42) continue; n++; const y = land(x, z), s = 0.85 + 0.6 * hash(i * 7); const S2 = x > 4 || x < -12 ? fm : sm; S2.bar([x, y - 0.2, z], [x + 0.1, y + 1.0 * s, z], 0.1 * s, "#6f5a44", WIRE); for (let q = 0; q < 3; q++) S2.add((z > -27 ? bush : tiny)[q % 2], tf([x + 0.55 * s * Math.cos(q * 2.1 + i), y + (1.35 + 0.2 * q) * s, z + 0.5 * s * Math.sin(q * 2.1 + i)], [0.72 * s, 0.56 * s, 0.7 * s], [i, q, 0]), ["#8fa36a", "#7d9560", "#a3b27c"][q]); }
  const cyp = new THREE.LatheGeometry([[0, 1], [0.1, 0.86], [0.19, 0.6], [0.23, 0.35], [0.19, 0.12], [0.05, 0]].map((q) => new THREE.Vector2(...(q as [number, number]))).reverse(), 9);
  for (let i = 0; i < 20; i++) { const z = -17 - i * 2.05, x = lane(z) + (i % 2 ? 1.75 : -1.75) + 0.3 * hash(i), y = land(x, z), s = 2.4 + 1.3 * hash(i * 3); if (HOUSES.some((h) => Math.abs(h.x - x) < 1.5 && z < h.z + 0.4 && z > h.z - 3.2)) continue; sm.add(cyp, tf([x, y, z], [s * 0.9, s, s * 0.9]), "#3f7242"); }
  return { geo: m.geo(), small: sm.geo(), wide: fm.geo(), hinges, perch, rags, ivy };
});

/* ---------------- ground: rings of cobbles round the bell, rows further out ---------------- */
const GROOVE = `float gr(vec2 p){ if(uG<=0.02||abs(p.x)>0.33||p.y<-0.4||p.y>uG+0.05) return 0.0; float e=0.265+0.05*(wn(vec2(p.y*3.4,1.0+step(0.0,p.x)*7.0))-0.5)+0.035*(wn(vec2(p.y*15.0,4.0+step(0.0,p.x)*9.0))-0.5); return (1.0-smoothstep(e-0.055,e,abs(p.x)))*smoothstep(-0.34,-0.24,p.y)*(1.0-smoothstep(uG-0.16,uG+0.02,p.y+2.4*p.x*p.x))*min(1.0,0.35+uG); }`;
const groundOf = (wet: boolean) => once((): THREE.Material => {
  const m = wet ? new THREE.MeshStandardMaterial({ roughness: 0.9 }) : new THREE.MeshLambertMaterial();
  m.customProgramCacheKey = () => `ground${wet}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, SU, U, { uMoss: { value: 0 } });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; uniform float uG; ${NOISE} ${GROOVE}`).replace("#include <begin_vertex>", "#include <begin_vertex>\n if(abs(position.x)<1.26&&position.z>-0.8&&position.z<4.3) transformed.y-=0.07*gr(position.xz); vW=(modelMatrix*vec4(transformed,1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; uniform float uG,uSnow,uWet,uGrow; uniform vec3 uAmS,uAmG; ${NOISE} ${GROOVE} ${FAST}
      float gGap,gPave,gGr,gPud; vec2 gTilt; const float TAU=6.2831853;`).replace(wet ? "" : AMB[0], wet ? "" : AMB[1])
      .replace(...BUMPY).replace(...GLOWY)
      .replace("#include <map_fragment>", `{ stSet(vW); vec2 p=vW.xz; float px=length(fwidth(p)), near=1.0-smoothstep(0.05,0.20,px); vec2 q=p+0.05*vec2(wn(p*2.3)-0.5,wn(p*2.3+9.0)-0.5); float r=length(q); vec2 c,ax,ay; float id,band=0.0;
        if(r<4.6){ float w=0.23, row=floor(r/w), n=max(5.0,floor(TAU*(row+0.5)*w/0.27)), u=(atan(q.y,q.x)/TAU+0.5)*n+0.37*row; c=vec2(fract(u)-0.5,fract(r/w)-0.5); id=wh(vec2(mod(floor(u),n),row)); ay=q/max(r,0.01); ax=vec2(-ay.y,ay.x); band=step(abs(row-9.0),0.4)+step(abs(row-18.0),1.4); }
        else { float w=0.25, row=floor(q.y/w), u=q.x/0.30+0.5*mod(row,2.0)+0.25*wh(vec2(row,3.0)); c=vec2(fract(u)-0.5,fract(q.y/w)-0.5); id=wh(vec2(floor(u),row)); ax=vec2(1.0,0.0); ay=vec2(0.0,1.0); }
        vec2 k=abs(c)*2.0; k*=k; float e=sqrt(sqrt(k.x*k.x+k.y*k.y)); gGap=smoothstep(0.80,0.98,e)*near; gTilt=(ax*c.x+ay*c.y)*2.0*smoothstep(0.35,0.86,e)*(1.0-smoothstep(0.84,1.0,e))*near; { float sd=abs(r-4.612); gGap=max(gGap,(1.0-smoothstep(0.022,0.05,sd))*near); gTilt*=smoothstep(0.02,0.07,sd); }
        gPave=1.0; if(vW.z<-11.8||abs(vW.x)>9.9){ float lx=vW.z>-9.0?-1.4:0.4+0.2*vW.z+0.9*sin((vW.z+9.0)*0.17), ed=0.35*(wn(p*1.7)-0.5); gPave=max(smoothstep(-12.6,-12.2,vW.z+ed)*(1.0-smoothstep(10.4,10.8,abs(vW.x)+ed)),1.0-smoothstep(1.15,1.35,abs(vW.x-lx)+ed)); }
        vec3 st=mix(vec3(0.56,0.37,0.20),vec3(0.80,0.59,0.35),id); st=mix(st,vec3(0.70,0.36,0.23),step(0.80,wh(vec2(id*91.0,3.0)))); st=mix(st,vec3(0.72,0.20,0.09)*(0.8+0.45*id),band*0.9); st*=mix(1.0,1.0-0.62*gGap,1.0); st*=0.86+0.28*wn(p*0.6);
        if(gPave<1.0) st=mix(mix(vec3(0.20,0.27,0.065),vec3(0.46,0.40,0.15),wn(p*0.5)*0.6+wn(p*2.6)*0.4),st,gPave);
        gGr=gr(p); gPud=uWet>0.0?uWet*smoothstep(0.52,0.66,wn(p*0.75+4.0)):0.0; diffuseColor.rgb=st; }`)
      .replace("#include <alphamap_fragment>", `{ diffuseColor.rgb=stDo(diffuseColor.rgb,vW,0.0); float stK=gS; vec2 p=vW.xz; float n=wn(p*1.3+2.0), f=wn(p*7.0), wk=smoothstep(0.35,1.1,abs(p.x)+0.8*step(uG+0.6,p.y)); vec3 c=diffuseColor.rgb;
        c*=1.0-0.34*gGap*(1.0-gGr)*(0.35+0.65*stK); if(uGrow>0.02){ float mo=(0.42+0.58*stK)*clamp(uGrow*(gGap*(0.35+0.9*n)+0.62*smoothstep(0.60,0.80,0.62*n+0.38*f)*wk),0.0,1.0)*gPave; c=mix(c,mix(vec3(0.045,0.10,0.022),vec3(0.115,0.195,0.045),f),mo*0.9); }
        if(gGr>0.0){ float ln=0.6*wn(vec2(p.x*46.0,p.y*1.5))+0.4*wn(vec2(p.x*110.0,p.y*3.0)); float rimG=gGr*(1.0-gGr)*4.0; c=mix(c,vec3(0.43,0.40,0.355)*(0.62+0.62*ln)*(1.0-0.35*smoothstep(0.10,0.27,abs(p.x)))*(1.0-0.16*gGap),smoothstep(0.2,0.8,gGr)*0.94); c*=1.0-0.46*rimG; }
        c*=1.0-uWet*mix(0.40,0.62,gPud); if(uSnow>0.0){ float sn=uSnow*(1.0-0.55*gGap)*(1.0-0.8*smoothstep(0.1,0.6,gGr))*smoothstep(0.12,0.34,0.5*n+0.5*f+0.12); c=mix(c,vec3(0.74,0.79,0.87)*(0.93+0.1*f),sn); } diffuseColor.rgb=c; }`)
      .replace("#include <metalnessmap_fragment>", "roughnessFactor=mix(roughnessFactor,mix(0.42,0.05,gPud),uWet);\n#include <metalnessmap_fragment>")
      .replace("#include <normal_fragment_begin>", `#include <normal_fragment_begin>
        { float gx=abs(vW.x)>0.36||uG<=0.02?0.0:(gr(vW.xz+vec2(0.02,0.0))-gr(vW.xz-vec2(0.02,0.0)))*1.9; vec2 tl=gTilt*0.62*(1.0-gGr)*(1.0-gPud)*(1.0-0.55*uSnow)*gPave+vec2(gx,0.0); normal=normalize(normal+mat3(viewMatrix)*vec3(tl.x,0.0,tl.y)); }`);
  };
  return m;
});
const groundDry = groundOf(false), groundWet = groundOf(true);
const groundGeo = once(() => {
  const P: number[] = [], ix: number[] = [], grid = (xs: number[], zs: number[], skip?: (x: number, z: number) => boolean) => { const b = P.length / 3; zs.forEach((z) => xs.forEach((x) => P.push(x, land(x, z), z))); for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { if (skip?.((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) continue; const a = b + j * xs.length + i; ix.push(a, a + 1, a + xs.length, a + 1, a + xs.length + 1, a + xs.length); } };
  const seq = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
  // rows run from +z to -z here so the faces look up
  grid([-46, -36, -28, -22, -17, -13, -10, -8, -6, -4.5, -3, -2, -1.25, 1.25, 2, 3, 4.5, 6, 8, 10, 13, 17, 22, 28, 36, 46], [...seq(-70, -12, 40), -10, -7, -4, -0.75, 4.25, 8, 13, 20], (x, z) => Math.abs(x) < 1.25 && z > -0.75 && z < 4.25);
  grid([-1.25, -0.6, -0.36, ...seq(-0.31, -0.19, 5), -0.1, 0, 0.1, ...seq(0.19, 0.31, 5), 0.36, 0.6, 1.25], seq(-0.75, 4.25, 70));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); for (let i = 0; i < ix.length; i += 3) { const q = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = q; } g.setIndex(ix); g.computeVertexNormals(); return g;
});

/* ---------------- who is awake, and since when ---------------- */
const HOLD = 99;
/** when the edge of the wave gets to p, in seconds after go = 0: the inverse of r = 0.8 + 46 * ((go + 0.25) / 1.45) ** 1.7 in scene.tsx */
export const lag = (p: V3) => 1.45 * Math.pow(Math.max(0, (Math.hypot(p[0], p[1] - 0.4, p[2]) - 0.8) / 46), 0.435) - 0.25;
/** seconds awake. -1 = still stone, HOLD = woke up and has been caught again by the cold */
const awake = (go: number | undefined, p: V3): number => {
  if (go === undefined) return -1;
  const a = WAVES.alive.value, c = WAVES.cold.value; if (Math.hypot(p[0] - a.x, p[1] - a.y, p[2] - a.z) > a.w) return -1;
  if (Math.hypot(p[0] - c.x, p[1] - c.y, p[2] - c.z) < c.w) return HOLD;
  return Math.max(0.001, go - lag(p));
};
type Fill = (i: number, o: THREE.Object3D, c: THREE.Color) => boolean | void;
const Inst: React.FC<{ n: number; g: THREE.BufferGeometry; m: THREE.Material; fill: Fill; deps?: unknown[]; cast?: boolean; tint?: boolean; order?: number }> = ({ n, g, m, fill, deps, cast = false, tint = false, order }) => {
  const r = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color(), q = r.current!;
    for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); c.set("#ffffff"); if (fill(i, o, c) === false) o.scale.setScalar(0); o.updateMatrix(); q.setMatrixAt(i, o.matrix); if (tint) q.setColorAt(i, c); }
    q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return <instancedMesh ref={r} args={[g, m, n]} frustumCulled={false} castShadow={cast} receiveShadow renderOrder={order} />;
};

const shutterG = once(() => { const m = new Mold(); m.add(CUBE, tf([0.135, 0, 0], [0.27, 0.8, 0.028]), "#c8c8c8"); for (const x of [0.02, 0.25]) m.add(CUBE, tf([x, 0, 0], [0.04, 0.8, 0.05]), "#ffffff"); const slat = new THREE.PlaneGeometry(1, 1); for (let i = 0; i < 7; i++) for (const q of [0, PI]) m.add(slat, tf([0.135, -0.33 + i * 0.11, q ? -0.021 : 0.021], [0.2, 0.085, 1], [q ? 0.32 : -0.32, q, 0]), "#ffffff"); return m.geo(); });
const Shutters: React.FC<{ go?: number }> = ({ go }) => {
  const L = town().hinges;
  return <Inst n={L.length} g={shutterG()} m={PAINT} tint fill={(i, o, c) => {
    const h = L[i], a = awake(go, h.p), rest = [0.04, 0.35, 0.1, 2.7, 0.75][Math.floor(hash(Math.floor(i / 2) * 7 + 3) * 5)] + 0.12 * hash(i), b = a - 0.12 * hash(i * 3), k = a < 0 ? 0 : a === HOLD ? 1 : clamp01(spring01(b, 2.6, 0.9) * 1.03), open = lerp(rest, 2.86, k) - (a > 0 && a < 3 ? 0.35 * Math.abs(ring(b - 0.22, 3, 4)) : 0);
    // hinge on the outside edge; closed = lying over the glass
    o.matrixAutoUpdate = false; const M = h.M.clone().multiply(tf([0, 0, 0], [1, 1, 1], [0, h.side < 0 ? -open : PI + open, 0])); M.decompose(o.position, o.quaternion, o.scale); c.set(h.c);
  }} />;
};

/** flags and washing: one mesh, corners worked out here */
const ragG = once(() => {
  const R = town().rags, P: number[] = [], C: number[] = [], K: number[] = [], ix: number[] = [], c = new THREE.Color();
  R.forEach((r) => { const nx = r.tri ? 2 : 4, ny = r.tri ? 3 : 4, b = P.length / 3; c.set(r.c); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { P.push(0, 0, 0); C.push(c.r, c.g, c.b); K.push(0, 0, 0); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aC", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("aK", new THREE.Float32BufferAttribute(K, 3)); g.setIndex(ix); return g;
});
const Rags: React.FC<{ go?: number }> = ({ go }) => {
  const g = ragG();
  useLayoutEffect(() => {
    const A = g.attributes.position as THREE.BufferAttribute; let n = 0;
    for (const r of town().rags) {
      const a = awake(go, r.o), up = a < 0 ? 0 : a === HOLD ? 1 : spring01(a, 2.3, 0.35), nx = r.tri ? 2 : 4, ny = r.tri ? 3 : 4, T = a > 0 && a !== HOLD ? a : 0, s = r.s * 1.7;
      const len = Math.hypot(r.u[0], r.u[2]) || 1, fx = -r.u[2] / len, fz = r.u[0] / len, w = r.w * (0.8 + 0.2 * up), h = r.h * (r.tri ? 0.66 + 0.34 * up : 0.86 + 0.14 * up);
      const kick = a > 0 && a !== HOLD ? 1.15 * Math.exp(-a * 1.5) * Math.sin(a * 9) : 0, lean = 0.75 * (hash(s) - 0.4) * (1 - 0.55 * up) + kick + 0.24 * up * Math.sin(T * 2.6 + r.o[0] * 0.9);
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const v = j / ny, u = (i / nx - 0.5) * (r.tri ? 1 - v * 0.96 : 1), f = v * h, th = lean * (0.5 + 0.5 * v), wv = (0.05 + 0.03 * (1 - up)) * v * Math.sin(T * 9 + u * 5 - v * 4 + s) * (r.tri ? 1 : 1.3), off = Math.sin(th) * f + wv;
        A.setXYZ(n++, r.o[0] + r.u[0] * u * w + fx * off, r.o[1] + r.u[1] * u * w - Math.cos(th) * f, r.o[2] + r.u[2] * u * w + fz * off);
      }
    }
    A.needsUpdate = true; g.computeVertexNormals();
  });
  return <mesh geometry={g} material={CLOTH} frustumCulled={false} castShadow receiveShadow />;
};

/** birds sit on the ridges like ornaments, then all leave at once */
const birdG = once(() => { const m = new Mold(), s = new THREE.SphereGeometry(1, 7, 5); m.add(s, tf([0, 0.1, 0], [0.085, 0.085, 0.14], [-0.2, 0, 0]), "#f3efe6"); m.add(s, tf([0, 0.2, 0.1], [0.055, 0.055, 0.058]), "#f7f3ea"); m.add(CONE, tf([0, 0.195, 0.175], [0.016, 0.05, 0.016], [PI / 2, 0, 0]), "#ff9a2e"); m.add(CUBE, tf([0, 0.075, -0.17], [0.085, 0.014, 0.14], [0.15, 0, 0]), "#d8dce4"); return m.geo(); });
const wingG = once(() => { const P = [0, 0, 0.07, 0, 0, -0.08, 0.17, 0.02, 0.05, 0.17, 0.02, -0.09, 0.34, 0, -0.07], g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3]); g.computeVertexNormals(); const c = new Float32Array(15).fill(0.82), k = new Float32Array(15); g.setAttribute("aC", new THREE.BufferAttribute(c, 3)); g.setAttribute("aK", new THREE.BufferAttribute(k, 3)); return g; });
const NB = 65;
const Birds: React.FC<{ go?: number }> = ({ go }) => {
  const P = town().perch, S = useMemo(() => Array.from({ length: NB }).map((_, i) => { const b = P[i % P.length], th = hash(i * 3) * TAU; return { p: b.p, r: b.r, v: (i % 4 ? [-b.p[0] * 0.3 + 3.4 * (hash(i * 5) - 0.5), 0.15 + 1.1 * hash(i * 7) + (b.p[1] < 1 ? 1.5 : 0), 5.2 + 4.2 * hash(i * 11)] : [Math.cos(th) * (1.5 + 2.6 * hash(i * 5)) - b.p[0] * 0.22, 2.0 + 2.0 * hash(i * 7), Math.sin(th) * 1.6 + 1.6 + 2 * hash(i * 11)]) as V3 }; }), [P]);
  const at = (i: number): { p: V3; ry: number; rz: number; f: number; s: number } | null => {
    const b = S[i], a0 = awake(go, b.p); if (a0 < 0) return { p: b.p, ry: b.r, rz: 0, f: 1.25, s: 1.25 }; if (a0 > 4.2) return null;
    const a = Math.max(0, a0 - 0.1 * hash(i * 13)), e = a * a / (a + 0.12), w = 0.6 * Math.sin(a * 2.4 + i);
    return { p: [b.p[0] + b.v[0] * e + w * 0.4 * a, b.p[1] + b.v[1] * e + (b.p[1] < 1 ? 1.5 : 0.35) * (1 - Math.exp(-3 * a)), b.p[2] + b.v[2] * e], ry: Math.atan2(b.v[0] + 0.5 * w, b.v[2]), rz: 0.3 * w, f: a > 0 ? Math.sin(a * (56 + 14 * hash(i)) + i) * 1.05 : 1.25, s: (1.25 + 0.35 * smooth(a * 2)) * (1 - smooth(win(a, 3.4, 4.2))) };
  };
  const deps = [go, ...WAVES.alive.value.toArray(), ...WAVES.cold.value.toArray()];
  return (
    <>
      <Inst n={NB} g={birdG()} m={PAINT} cast deps={deps} fill={(i, o) => { const b = at(i); if (!b) return false; o.position.set(...b.p); o.rotation.set(go === undefined ? 0 : -0.15, b.ry, b.rz, "YXZ"); o.scale.setScalar(b.s); }} />
      <Inst n={NB * 2} g={wingG()} m={CLOTH} cast deps={deps} fill={(i, o) => { const b = at(i >> 1); if (!b) return false; const s = i % 2 ? 1 : -1, M = tf(b.p, [b.s, b.s, b.s]).multiply(tf([0, 0, 0], [1, 1, 1], [0, b.ry, 0])).multiply(tf([s * 0.05, 0.13, 0.01], [s, 1, 1], [0, b.f > 1.2 ? s * 1.15 : 0, s * (b.f > 1.2 ? -0.95 : b.f)])); M.decompose(o.position, o.quaternion, o.scale); }} />
    </>
  );
};

/* ---------------- fountain water ---------------- */
const waterM = new THREE.MeshPhysicalMaterial({ color: "#8fdcff", roughness: 0.08, transparent: true, opacity: 0.72, emissive: "#3fb4ee", emissiveIntensity: 0.22 });
const JET = 7, jetP = (j: number, u: number, k: number): V3 => { const a = (j / JET) * TAU + 0.35, r = 0.1 + 0.78 * u; return [FT[0] + r * Math.cos(a), 1.62 + k * 1.75 * u * (1 - u) * (1.35 - 0.6 * u) - 1.14 * u * u, FT[2] + r * Math.sin(a)]; };
const jets = (k: number, r: number) => { const m = new Mold(); for (let j = 0; j < JET; j++) for (let i = 0; i < 9; i++) { const u = i / 9; m.bar(jetP(j, u, k), jetP(j, u + 0.125, k), r * (1 - 0.35 * u), "#ffffff", LOG); } return m.geo(); };
const iceG = once(() => { const m = new Mold(); for (let j = 0; j < JET; j++) for (let i = 0; i < 9; i++) { const u = i / 9; m.bar(jetP(j, u, 1), jetP(j, u + 0.125, 1), 0.035 * (1 - 0.3 * u), "#fff", LOG); } for (let i = 0; i < 26; i++) { const p = jetP(i % JET, 0.35 + 0.6 * hash(i), 1); m.add(PEB, tf([p[0] + 0.12 * (hash(i * 3) - 0.5), p[1] + 0.1 * hash(i * 5), p[2] + 0.12 * (hash(i * 7) - 0.5)], [0.035, 0.05, 0.035]), "#fff"); } for (let j = 0; j < JET; j++) { const p = jetP(j, 1, 1); m.add(new THREE.TorusGeometry(0.13, 0.025, 5, 12), tf([p[0], 0.48, p[2]], [1, 1, 1], [PI / 2, 0, 0]), "#fff"); } m.add(DISC, tf([FT[0], 0.455, FT[2]], [1.02, 0.03, 1.02]), "#fff"); return m.geo(); });
const DROP = new THREE.IcosahedronGeometry(1, 1);
const Water: React.FC<{ go?: number }> = ({ go }) => {
  const a = awake(go, FT), wet = a > 0 && a !== HOLD, k = wet ? 1 + 1.0 * Math.exp(-a * 2.2) * Math.cos(a * 8) + 0.05 * Math.sin(a * 7) : 1;
  const g = useMemo(() => (wet ? jets(k, 0.024) : null), [wet, k]); useEffect(() => () => g?.dispose(), [g]);
  if (!wet) return <mesh geometry={iceG()} material={PAINT} castShadow receiveShadow />;
  return (
    <>
      <mesh geometry={DISC} material={waterM} position={[FT[0], 0.47 + 0.008 * Math.sin(a * 9), FT[2]]} scale={[1.02, 0.03, 1.02]} receiveShadow />
      <mesh geometry={g!} material={waterM} />
      <Inst n={150} g={DROP} m={waterM} fill={(i, o) => { const u = (a * 1.45 + hash(i)) % 1, p = jetP(i % JET, u, k), s = 0.02 + 0.028 * hash(i * 3), w = 0.1 * u; o.position.set(p[0] + w * (hash(i * 5) - 0.5), p[1] + w * (hash(i * 7) - 0.5), p[2] + w * (hash(i * 11) - 0.5)); o.scale.set(s, s * 1.5, s); }} />
      <Inst n={JET * 3} g={DROP} m={waterM} fill={(i, o) => { const u = (a * 2.3 + (i % 3) / 3) % 1, p = jetP(i % JET, 1, k); o.position.set(p[0], 0.5, p[2]); o.scale.set(0.05 + 0.2 * u, 0.012 * (1 - u), 0.05 + 0.2 * u); }} />
    </>
  );
};

/* ---------------- green years: ivy and grass. They grow on the stone, wake with the town, and are caught by the cold with it ---------------- */
const greenM = (side: THREE.Side = THREE.DoubleSide) => {
  const m = new THREE.MeshLambertMaterial({ side }), u = stoneUniforms();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, U);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <project_vertex>", "vW=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;\n#include <project_vertex>");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; uniform float uSnow; uniform vec3 uAmS,uAmG; ${STONE_GLSL}`).replace(...AMB)
      .replace("#include <alphamap_fragment>", `{ if(uCold.w>0.0&&uAlive.w>0.0){ float a=1.0-smoothstep(-0.12,0.05,stEdge(vW,uAlive)), c=1.0-smoothstep(-0.12,0.05,stEdge(vW,uCold)); if(a*c>0.0) diffuseColor.rgb=stoneCol(diffuseColor.rgb,vW,a*c,0.0); } if(uSnow>0.0) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.76,0.81,0.88),uSnow*0.55*step(0.42,sn3(vW*9.0))); }`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(1.0,0.72,0.30)*0.8*stRimK(vW);");
  };
  return m;
};
const GREEN = once(() => greenM());
const ivyG = once(() => { const P = [0, -0.42, 0, 0.5, -0.2, 0.05, 0.3, 0.12, -0.02, 0, 0.6, 0.05, -0.3, 0.12, -0.02, -0.5, -0.2, 0.05], g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]); g.computeVertexNormals(); return g; });
const bloomG = once(() => { const P: number[] = [0, 0, 0.12], ix: number[] = []; for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU, r = i % 3 ? 0.5 : 0.27; P.push(r * Math.cos(a), r * Math.sin(a), i % 3 ? 0.02 : 0.08); ix.push(0, i + 1, ((i + 1) % 15) + 1); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; });
const tuftG = once(() => { const P: number[] = [], ix: number[] = []; for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, r = 0.02, l = 0.5 + 0.5 * hash(i * 3), b = P.length / 3, dx = Math.cos(a), dz = Math.sin(a); P.push(r * dx - 0.035 * dz, 0, r * dz + 0.035 * dx, r * dx + 0.035 * dz, 0, r * dz - 0.035 * dx, 0.13 * dx, 0.6 * l, 0.13 * dz, 0.34 * dx, l, 0.34 * dz); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; });
const TUFT = Array.from({ length: 560 }).map((_, i) => { const u = hash(i * 3 + 5), x = (hash(i * 5 + 1) - 0.5) * 17, z = -10.8 + 17.5 * Math.pow(u, 0.85); return { x, z, k: 0.12 + 0.75 * hash(i * 7) + (Math.hypot(x, z) < 2 ? 0.1 : 0), s: 0.12 + 0.17 * hash(i * 11) }; }).filter((q) => !(Math.abs(q.x) < 0.95 && q.z > -0.7) && !(Math.abs(q.x) < 0.5) && Math.hypot(q.x - FT[0], q.z - FT[2]) > 1.3);
const Greens: React.FC<{ moss: number; season: Season }> = ({ moss, season }) => {
  const I = town().ivy, fl = season === "spring", hue = season === "autumn" ? "#a2602c" : season === "winter" ? "#6d8a58" : "#4f9632", F = useMemo(() => I.filter((q) => q.b), [I]);
  if (moss <= 0.03) return null;
  const grow = (k: number) => clamp01((moss * 1.12 - k) / 0.12);
  return (
    <>
      <Inst n={I.length} g={ivyG()} m={GREEN()} tint deps={[moss, season]} fill={(i, o, c) => { const q = I[i], k = grow(q.k); if (k <= 0) return false; o.position.set(...q.p); o.rotation.set(...q.r, "YXZ"); o.scale.setScalar(q.s * k); c.set(hue).offsetHSL(0.03 * (hash(i * 3) - 0.5), 0, 0.11 * (hash(i) - 0.55)); }} />
      {fl && <Inst n={F.length} g={bloomG()} m={GREEN()} tint deps={[moss]} fill={(i, o, c) => { const q = F[i], k = grow(q.k + 0.04); if (k <= 0) return false; o.position.set(q.p[0] - 0.06 * Math.sign(q.p[0]) * (Math.abs(q.p[0]) > 6 ? 1 : 0), q.p[1], q.p[2] + 0.07); o.rotation.set(-0.2, q.r[1], q.r[2], "YXZ"); o.scale.setScalar((0.13 + 0.08 * hash(i * 5)) * k); c.set(["#ff86b8", "#ffb3d0", "#fff0e6"][i % 3]); }} />}
      <Inst n={TUFT.length} g={tuftG()} m={GREEN()} tint deps={[moss, season]} fill={(i, o, c) => { const q = TUFT[i], k = grow(q.k); if (k <= 0) return false; o.position.set(q.x, 0, q.z); o.rotation.set(0, i, 0); o.scale.setScalar(q.s * (0.4 + 0.6 * k) * (0.7 + 0.5 * moss)); c.set(season === "autumn" ? "#b08a3a" : season === "winter" ? "#8a9a68" : "#6aa83a").offsetHSL(0, 0, 0.12 * (hash(i) - 0.5)); }} />
      {fl && <Inst n={90} g={bloomG()} m={GREEN()} tint deps={[moss]} fill={(i, o, c) => { const q = TUFT[(i * 5) % TUFT.length], k = grow(q.k + 0.1); if (k <= 0) return false; o.position.set(q.x + 0.05, q.s * 0.85, q.z); o.rotation.set(-1.0, i, 0); o.scale.setScalar(0.13 * k); c.set(["#fff4dc", "#ffd23f", "#ff9ac4"][i % 3]); }} />}
    </>
  );
};

/* ---------------- the groove he has worn, and the days he has counted ---------------- */
const scratchM = new THREE.MeshStandardMaterial({ color: "#d3cab9", roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), rubM = new THREE.MeshStandardMaterial({ color: "#9d968a", roughness: 1 });
const FLAT = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
const TALLY = (() => { const L: { x: number; z: number; r: number; l: number; w: number; k: number }[] = []; for (let c = 0; c < 6; c++) for (let j = 0; j < 17; j++) for (const s of [-1, 1]) { const id = c * 71 + j * 13 + (s > 0 ? 7 : 0), x0 = s * (0.46 + c * 0.25) + 0.055 * (hash(id) - 0.5), z0 = -0.12 + j * 0.205 + 0.06 * (hash(id + 1) - 0.5), tw = 0.42 * (hash(id + 2) - 0.5), big = 0.74 + 0.4 * hash(id + 9), k = clamp01(0.03 + (j / 17) * 0.42 + (c / 6) * 0.5 + 0.04 * hash(id + 3)); for (let i = 0; i < 5; i++) { const lx = i < 4 ? (i - 1.5) * 0.042 * big : 0; L.push({ x: x0 + lx * Math.cos(tw), z: z0 + lx * Math.sin(tw), r: tw + (i < 4 ? 0.12 * (hash(id + i) - 0.5) : 1.05), l: (i < 4 ? 0.125 + 0.03 * hash(id + i * 3) : 0.2) * big, w: 0.0085 + 0.006 * hash(id + i * 5), k: k + i * 0.004 }); } } return L; })();
const Marks: React.FC<{ marks: number; groove: number }> = ({ marks, groove }) => (
  <>
    {marks > 0 && <Inst n={TALLY.length} g={FLAT} m={scratchM} deps={[marks]} fill={(i, o) => { const q = TALLY[i]; if (marks < 1 && q.k > marks) return false; o.position.set(q.x, 0.008, q.z); o.rotation.set(0, -q.r, 0); o.scale.set(q.w, 1, q.l); }} />}
    {groove > 0.06 && <Inst n={74} g={PEB} m={rubM} deps={[groove]} cast fill={(i, o) => { const g = clamp01(groove / 1.2), a = PI * (0.0 + 1.0 * hash(i * 3)), big = i < 11, r = big ? 0.29 + 0.05 * hash(i) : 0.24 + 0.24 * hash(i * 5), s = (big ? 0.04 + 0.022 * hash(i * 7) : 0.009 + 0.017 * hash(i * 7)) * (0.35 + 0.65 * g); const A = big ? PI * (0.05 + (0.9 * i) / 10) : a; o.position.set(r * Math.cos(A), big ? -0.012 : s * 0.4 + 0.015 * hash(i * 9), groove - 0.02 + r * Math.sin(A)); o.rotation.set(big ? 0 : i, i, 0); o.scale.set(s * 1.25, s * (big ? 0.62 : 0.8), s); }} />}
  </>
);

/* ---------------- weather ---------------- */
const leafG = once(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.5, 0.3, 0.09, 0, 0, 0, 0.5, -0.3, 0.09, 0], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); g.computeVertexNormals(); return g; });
const driftM = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: "#1c1612" }), splashM = new THREE.MeshBasicMaterial({ color: "#dcebf7", transparent: true, opacity: 0.55, depthWrite: false }), flakeM = new THREE.MeshBasicMaterial({ color: "#f2f6fb" });
const HOOP = new THREE.RingGeometry(0.78, 1, 18).rotateX(-PI / 2), FLAKE = new THREE.IcosahedronGeometry(1, 0);
const md = (x: number) => ((x % 1) + 1) % 1;
const Leaves: React.FC<{ t: number; pink?: boolean; at: number }> = ({ t, pink = false, at }) => {
  const n = pink ? 110 : 120, col = pink ? ["#ffb0cf", "#ff8fba", "#ffe2ec"] : ["#e2761f", "#f0a52c", "#b8431f", "#d95a24"], v = pink ? 0.55 : 1.5;
  return (
    <>
      <Inst n={n} g={leafG()} m={driftM} cast tint fill={(i, o, c) => { const h = 4.6, y = md(hash(i * 3) - (t * v * 0.42 * (0.7 + 0.6 * hash(i))) / h) * h, a = t * v * (0.9 + 0.5 * hash(i * 5)) + i, sw = pink ? 0.25 : 0.7 * Math.sin((y / h) * PI), x = (md(hash(i * 7) + (t * v * 0.5) / 9) - 0.5) * 9; o.position.set(x + sw * Math.cos(a * 1.6), y, at - 7.5 + 8.6 * hash(i * 11) + sw * Math.sin(a * 1.6)); o.rotation.set(a * 1.9 + i, a, a * 1.3); o.scale.setScalar(pink ? 0.055 + 0.04 * hash(i * 13) : 0.09 + 0.07 * hash(i * 13)); c.set(col[i % col.length]); }} />
      <Inst n={pink ? 170 : 230} g={leafG()} m={driftM} tint deps={[pink]} fill={(i, o, c) => { const x = (hash(i * 3 + 1) - 0.5) * 9, z = -6.5 + 13 * hash(i * 5 + 2); if (Math.abs(x) < 0.34 && z > -0.4) return false; o.position.set(x, 0.022, z); o.rotation.set(0.25 * (hash(i) - 0.5), i, 0.25 * (hash(i * 9) - 0.5)); o.scale.setScalar(pink ? 0.06 : 0.1 + 0.05 * hash(i * 7)); c.set(col[i % col.length]); }} />
    </>
  );
};
const Splashes: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Inst n={130} g={HOOP} m={splashM} fill={(i, o) => { const c = t * 3.1 + hash(i * 3), u = c % 1, q = Math.floor(c) * 7 + i, s = 0.02 + 0.13 * u; o.position.set((hash(q) - 0.5) * 6.5, 0.016, -5 + 10.5 * hash(q * 3 + 1)); o.scale.set(s * (1 - 0.3 * u), 1, s * (1 - 0.3 * u)); }} />
    <Inst n={150} g={FLAKE} m={splashM} fill={(i, o) => { const j = i % 50, c = t * 3.1 + hash(j * 3), u = c % 1, q = Math.floor(c) * 7 + j, a = i * 2.1, r = 0.1 * u; o.position.set((hash(q) - 0.5) * 6.5 + r * Math.cos(a), 0.02 + 0.42 * u * (1 - u) * (0.6 + 0.6 * hash(i)), -5 + 10.5 * hash(q * 3 + 1) + r * Math.sin(a)); o.scale.setScalar(0.011 * (1 - u * 0.6)); }} />
  </>
);
const STREAK = new THREE.CylinderGeometry(0.0021, 0.0021, 1, 4), rainM = new THREE.MeshBasicMaterial({ color: "#d3e6f6", transparent: true, opacity: 0.5, depthWrite: false });
const Rain: React.FC<{ t: number; at: number }> = ({ t, at }) => <Inst n={640} g={STREAK} m={rainM} fill={(i, o) => { const v = 12 * (0.85 + 0.3 * hash(i)), y = md(hash(i * 3.1) - (t * v) / 7) * 7, k = Math.sqrt(hash(i * 2.7)); o.position.set((hash(i * 1.3) - 0.5) * (4.5 + 7 * (1 - k)) + y * 0.13, y, lerp(-7.5, at + 1.55, k)); o.rotation.set(0, 0, -0.13); o.scale.set(1 + (1 - k) * 1.6, 0.34 + 0.22 * hash(i * 7), 1 + (1 - k) * 1.6); }} />;
const Snowfall: React.FC<{ t: number; at: number }> = ({ t, at }) => <Inst n={680} g={PEB} m={flakeM} fill={(i, o) => { const y = md(hash(i * 3) - (t * (0.75 + 0.5 * hash(i * 5))) / 6.5) * 6.5; o.position.set((md(hash(i) + t * 0.03) - 0.5) * 11 + 0.12 * Math.sin(t * 1.6 + i), y, lerp(-7, at + 1.6, hash(i * 11))); o.scale.setScalar(0.010 + 0.016 * hash(i * 7)); }} />;
const Confetti: React.FC<{ go?: number; far: boolean }> = ({ go, far }) => {
  const P = town().hinges; if (go === undefined) return null;
  return <Inst n={440} g={leafG()} m={driftM} tint fill={(i, o, c) => {
    const near = i % 3 === 0, th = hash(i) * TAU, q: V3 = near ? [Math.cos(th) * (1.2 + 3 * hash(i * 9)), 0.4, Math.sin(th) * (1.2 + 3 * hash(i * 9)) - 1] : P[(i * 7) % P.length].p, a = awake(go, q); if (a < 0 || a === HOLD) return false;
    const vy = 2.2 + 3.2 * hash(i * 5), y = q[1] + (vy / 1.6) * (1 - Math.exp(-1.6 * a)) * 1.6 - 1.15 * Math.max(0, a - 0.25), k = 1 - Math.exp(-1.8 * a), land_ = y < 0.03, f = land_ ? 0 : a;
    o.position.set(q[0] + Math.cos(th) * 1.5 * k + (land_ ? 0 : 0.12 * Math.sin(a * 3 + i)), Math.max(0.03, y), q[2] + (near ? Math.sin(th) * 1.5 : 1.0 + 1.6 * hash(i * 3)) * k); o.rotation.set(f * 6 + i * (land_ ? 0 : 1), i + f * 2, f * 4); o.scale.setScalar((0.11 + 0.07 * hash(i * 13)) * (far ? 1.75 : 1)); c.set(["#ff4f8c", "#ffc81f", "#ff6a2a", "#ffe9c8", "#2fa8ee", "#ff86b8"][i % 6]);
  }} />;
};

const TMP = new THREE.Color();
/* ---------------- the square ---------------- */
export const Square: React.FC<{ t: number; season?: Season; moss?: number; go?: number; groove?: number; marks?: number; far?: boolean; children?: React.ReactNode }> = ({ t, season = "summer", moss = 0, go, groove = 0, marks = 0, far = false, children }) => {
  const m = MOOD[season], T = town();
  U.uAmS.value.set(m.hor).lerp(TMP.set(m.zen), 0.25).lerp(TMP.set(m.col), 0.25).multiplyScalar(PI * 0.4 * m.env); U.uAmG.value.set(m.gnd).multiplyScalar(PI * 0.3 * m.env);
  U.uSnow.value = season === "winter" ? 1 : 0; U.uWet.value = season === "rain" ? 1 : 0; U.uGrow.value = moss; U.uG.value = groove; SU.uMoss.value = moss * 0.42;
  return (
    <>
      <Sky t={t} m={m} /><Env season={season} /><Fog color={m.fog} density={m.fd * (far ? 0.7 : 1)} />
      <hemisphereLight args={[m.sky, m.gnd, m.hI]} /><Key m={m} size={far ? 19 : 12.5} at={far ? [0, 0, -8] : [0, 1, -3]} />
      <directionalLight position={[6, 5, -8]} color={m.rim} intensity={m.rI} />
      <mesh geometry={groundGeo()} material={(season === "rain" ? groundWet : groundDry)()} frustumCulled={false} receiveShadow renderOrder={12} />
        <mesh geometry={T.geo} material={PAINT} frustumCulled={false} castShadow receiveShadow renderOrder={11} /><mesh geometry={T.small} material={PAINT} frustumCulled={false} receiveShadow renderOrder={10} />{far && <mesh geometry={T.wide} material={PAINT} frustumCulled={false} castShadow receiveShadow renderOrder={11} />}
        <Shutters go={go} /><Rags go={go} /><Birds go={go} />
      <Water go={go} /><Greens moss={moss} season={season} /><Marks marks={marks} groove={groove} /><Confetti go={go} far={far} />
      {season === "rain" && <><Rain t={t} at={groove} /><Splashes t={t} /></>}
      {season === "autumn" && <Leaves t={t} at={groove + 2} />}
      {season === "spring" && <Leaves t={t} pink at={groove + 2} />}
      {season === "winter" && <Snowfall t={t} at={groove} />}
      {children}
    </>
  );
};

/* ---------------- the bell. y = 0 at its mouth, 1.75 at the crown ---------------- */
const HANG = 2.7, AXLE = 2.16, POST = 1.75, BEAM = 5.0;
export const ropeEnd = (pull: number): V3 => [1.15, 1.7 - 0.7 * pull, 0.5];
const OUTER: [number, number][] = [[0.9, 0.0], [0.95, 0.025], [0.945, 0.075], [0.9, 0.13], [0.86, 0.17], [0.862, 0.185], [0.862, 0.215], [0.835, 0.23], [0.79, 0.3], [0.745, 0.38], [0.708, 0.47], [0.68, 0.56], [0.66, 0.65], [0.668, 0.665], [0.668, 0.7], [0.645, 0.715], [0.622, 0.82], [0.606, 0.92], [0.596, 1.02], [0.588, 1.1], [0.6, 1.115], [0.6, 1.15], [0.582, 1.165], [0.572, 1.25], [0.562, 1.32], [0.572, 1.335], [0.572, 1.365], [0.548, 1.38], [0.522, 1.47], [0.47, 1.56], [0.38, 1.64], [0.25, 1.69], [0.12, 1.71], [0.001, 1.715]];
const DENT = { a: 0.62, y: 0.86, r: 0.38, d: 0.055 };
const bellG = once(() => {
  const N = 72, pts: THREE.Vector2[] = []; for (let i = 0; i < OUTER.length; i++) { pts.push(new THREE.Vector2(...OUTER[i])); if (i < OUTER.length - 1 && OUTER[i + 1][1] - OUTER[i][1] > 0.08) pts.push(new THREE.Vector2((OUTER[i][0] + OUTER[i + 1][0]) / 2, (OUTER[i][1] + OUTER[i + 1][1]) / 2)); }
  const g = new THREE.LatheGeometry(pts, N), p = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3(), c = new THREE.Vector3(Math.sin(DENT.a) * 0.62, DENT.y, Math.cos(DENT.a) * 0.62);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); uv.setXY(i, uv.getX(i), v.y / 1.75); const d = v.distanceTo(c), k = Math.exp(-((d / DENT.r) ** 2) * 2.6) * DENT.d, L = Math.hypot(v.x, v.z) || 1; const w = 1 + 0.006 * Math.sin(Math.atan2(v.x, v.z) * 3 + v.y * 4); p.setXYZ(i, v.x * w - (v.x / L) * k, v.y, v.z * w - (v.z / L) * k); }
  g.computeVertexNormals(); const n = g.attributes.normal, rows = pts.length; for (let j = 0; j < rows; j++) { const a = j, b = N * rows + j; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
});
const bellIn = once(() => new THREE.LatheGeometry(([[0.9, 0.0], [0.83, 0.02], [0.78, 0.14], [0.68, 0.36], [0.59, 0.66], [0.53, 1.1], [0.5, 1.36], [0.36, 1.56], [0.0, 1.6]] as [number, number][]).map((q) => new THREE.Vector2(...q)).reverse(), 48));
const EYES = once(() => { const m = new Mold(), g = new THREE.TorusGeometry(0.15, 0.045, 8, 18); for (let i = 0; i < 3; i++) m.add(g, tf([0, 1.79, 0], [1, 1.1, 1], [0, (i * PI) / 3, 0]), "#fff"); m.add(new THREE.CylinderGeometry(0.17, 0.24, 0.07, 20), tf([0, 1.72, 0]), "#fff"); return m.geo(); });
const engraving = once(() => {
  const W = 2048, H = 1024, mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c.getContext("2d")!; }, b = mk(), k = mk();
  b.fillStyle = "#808080"; b.fillRect(0, 0, W, H); k.fillStyle = "#ffffff"; k.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { const x = hash(i) * W, y = hash(i * 3) * H, r = 20 + 110 * hash(i * 5), g = k.createRadialGradient(x, y, 0, x, y, r), q = hash(i * 7); g.addColorStop(0, q > 0.72 ? "rgba(96,132,92,0.20)" : q > 0.35 ? "rgba(120,70,20,0.20)" : "rgba(255,244,190,0.35)"); g.addColorStop(1, "rgba(120,70,20,0)"); k.fillStyle = g; k.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const Y = (v: number) => (1 - v / 1.75) * H, both = (f: (x: CanvasRenderingContext2D, ink: string, up: string) => void) => { f(b, "#1c1c1c", "#f4f4f4"); f(k, "rgba(72,38,8,0.75)", "rgba(255,246,205,0.0)"); };
  both((x, ink, up) => {
    const rule = (v: number, w = 5) => { x.strokeStyle = ink; x.lineWidth = w; x.beginPath(); x.moveTo(0, Y(v)); x.lineTo(W, Y(v)); x.stroke(); };
    for (const v of [0.255, 0.285, 0.62, 0.75, 1.08, 1.2, 1.3, 1.41]) rule(v); rule(0.11, 7);
    // a plaited cord
    x.lineWidth = 9; for (let i = 0; i < 96; i++) { const X = (i / 96) * W; x.strokeStyle = ink; x.beginPath(); x.moveTo(X, Y(0.187)); x.lineTo(X + 18, Y(0.216)); x.stroke(); x.strokeStyle = ink; x.beginPath(); x.moveTo(X, Y(1.337)); x.lineTo(X + 16, Y(1.365)); x.stroke(); }
    // a garland of leaves and small oranges
    const wave = (X: number) => Y(0.965) + 15 * Math.sin((X / W) * TAU * 16); x.strokeStyle = ink; x.lineWidth = 6; x.beginPath(); for (let X = 0; X <= W; X += 6) x[X ? "lineTo" : "moveTo"](X, wave(X)); x.stroke();
    for (let i = 0; i < 64; i++) { const X = ((i + 0.5) / 64) * W, s = i % 2 ? 1 : -1, y = wave(X); x.save(); x.translate(X, y); x.rotate(s * 0.9); x.fillStyle = up; x.strokeStyle = ink; x.lineWidth = 4; x.beginPath(); x.ellipse(0, s * 17, 7.5, 18, 0, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(0, s * 4); x.lineTo(0, s * 28); x.stroke(); x.restore(); if (i % 4 === 1) { x.beginPath(); x.arc(X + 14, y + 30, 9, 0, 7); x.fillStyle = up; x.fill(); x.stroke(); } }
    // suns
    for (let i = 0; i < 8; i++) { const X = ((i + 0.5) / 8) * W, y = Y(0.455); x.strokeStyle = ink; x.fillStyle = up; x.lineWidth = 5; for (let r = 0; r < 16; r++) { const a = (r / 16) * TAU, l = r % 2 ? 50 : 62; x.beginPath(); x.moveTo(X + 30 * Math.cos(a - 0.13), y + 30 * Math.sin(a - 0.13)); x.lineTo(X + l * Math.cos(a), y + l * Math.sin(a)); x.lineTo(X + 30 * Math.cos(a + 0.13), y + 30 * Math.sin(a + 0.13)); x.closePath(); x.fill(); x.stroke(); } x.beginPath(); x.arc(X, y, 27, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.arc(X, y, 16, 0, 7); x.stroke(); x.beginPath(); x.arc(X, y, 6, 0, 7); x.fillStyle = ink; x.fill(); const X2 = (i / 8) * W; for (const q of [0, 1, 2]) { x.beginPath(); x.arc(X2, y - 26 + q * 26, 8 - 2 * Math.abs(q - 1), 0, 7); x.fillStyle = up; x.fill(); x.stroke(); } }
    // years of small knocks
    for (let i = 0; i < 90; i++) { const X = hash(i * 3 + 2) * W, y = hash(i * 7 + 1) * H, a = hash(i * 11) * 3, l = 10 + 46 * hash(i * 13); x.strokeStyle = ink; x.globalAlpha = 0.35; x.lineWidth = 1.6; x.beginPath(); x.moveTo(X, y); x.lineTo(X + l * Math.cos(a), y + l * Math.sin(a) * 0.6); x.stroke(); x.globalAlpha = 1; }
  });
  const tx = (c: CanvasRenderingContext2D, srgb: boolean) => { const t = new THREE.CanvasTexture(c.canvas); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { bump: tx(b, false), map: tx(k, true) };
});
const gold = once(() => new THREE.MeshStandardMaterial({ color: "#f0a62c", metalness: 0.82, roughness: 0.3, map: engraving().map, bumpMap: engraving().bump, bumpScale: 2.4, emissive: "#a04e00", emissiveIntensity: 0.12, envMapIntensity: 2.1 }));
const goldIn = once(() => new THREE.MeshStandardMaterial({ color: "#a8681c", metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide, envMapIntensity: 1.2 }));
const goldPlain = once(() => { const m = new THREE.MeshStandardMaterial({ color: "#dd9628", metalness: 0.8, roughness: 0.34, envMapIntensity: 1.9 }); return m; });
const ghostM = once(() => new THREE.MeshStandardMaterial({ color: "#ffc04a", metalness: 0.5, roughness: 0.35, emissive: "#ff9a20", emissiveIntensity: 0.12, transparent: true, opacity: 0.2, depthWrite: false }));
const ironM = new THREE.MeshStandardMaterial({ color: "#4a4440", metalness: 0.6, roughness: 0.5 }), OAK = "#8a5a32", RAW = "#eac083", PALE = new THREE.MeshStandardMaterial({ color: RAW, roughness: 0.8, side: THREE.DoubleSide });
const SPLIT = new THREE.MeshStandardMaterial({ color: "#d9a561", roughness: 0.75, side: THREE.DoubleSide, flatShading: true });
const FIR = paint(false);
const RB = (w: number, h: number, d: number) => new RoundedBoxGeometry(w, h, d, 2, 0.035);
/** posts, feet, braces: everything of the frame that never breaks */
const frameG = once(() => {
  const m = new Mold(), up = new THREE.Vector3(0, 1, 0), beam = (a: V3, b: V3, w: number) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); m.add(RB(w, L, w), new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), new THREE.Vector3(1, 1, 1)), OAK, 3, 0.86 + 0.2 * hash(L * 31 + a[0])); };
  for (const s of [-1, 1]) { const x = s * POST; beam([x, 0, 0], [x, 5.36, 0], 0.28); beam([x, 0.12, -1.0], [x, 0.12, 1.0], 0.24); for (const z of [-1, 1]) beam([x, 0.2, z * 0.86], [x, 1.62, z * 0.1], 0.15); beam([x - s * 0.06, 4.05, 0], [x - s * 0.74, 4.86, 0], 0.16); m.add(CUBE, tf([x, 5.4, 0], [0.36, 0.09, 0.36]), "#6d4426", 3); for (const y of [0.42, 4.72]) m.add(CUBE, tf([x, y, 0], [0.31, 0.08, 0.31]), IRON); }
  return m.geo();
});
/** half of the beam, from its post (x = 0) to the middle, with a torn end */
const halfBeam = (jag: boolean) => { const m = new Mold(), L = POST + (jag ? -0.09 : 0.0); m.add(RB(L + 0.34, 0.3, 0.3), tf([L / 2 - 0.17, 0, 0]), OAK, 3); m.add(CUBE, tf([0.62, 0, 0], [0.08, 0.335, 0.335]), IRON); if (jag) for (let i = 0; i < 16; i++) { const y = ((i % 4) / 3 - 0.5) * 0.22, z = (Math.floor(i / 4) / 3 - 0.5) * 0.22, l = 0.12 + 0.26 * hash(i * 5 + 2); m.add(new THREE.ConeGeometry(0.052, l, 4), tf([L + l * 0.42, y, z], [1, 1, 1], [hash(i), 0, -PI / 2 + 0.25 * (hash(i * 3) - 0.5)]), i % 3 ? RAW : "#c4904e", 3); } return m.geo(); };
const wholeG = once(() => halfBeam(false)), tornG = once(() => halfBeam(true));
const yokeG = once(() => { const m = new Mold(); m.add(RB(1.5, 0.24, 0.27), tf([0, 1.98, 0]), "#7a4a28", 3); for (const x of [-0.3, 0.3]) m.add(CUBE, tf([x, 1.96, 0], [0.09, 0.3, 0.3]), IRON); for (const x of [-0.66, 0.66]) m.add(CUBE, tf([x, 1.98, 0], [0.06, 0.27, 0.3]), IRON); return m.geo(); });
/** a tube through points, thinner along the way if asked */
const useTube = (pts: V3[], r: (k: number) => number, n: number, side = 7) => { const key = pts.flat().map((x) => x.toFixed(4)).join() + r(0.5).toFixed(5); const g = useMemo(() => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), q = new THREE.TubeGeometry(c, n, 1, side), P = q.attributes.position, N = q.attributes.normal; for (let i = 0; i < P.count; i++) { const k = Math.floor(i / (side + 1)) / n, d = 1 - r(k); P.setXYZ(i, P.getX(i) - N.getX(i) * d, P.getY(i) - N.getY(i) * d, P.getZ(i) - N.getZ(i) * d); } return q; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [key]); useEffect(() => () => g.dispose(), [g]); return g; };
const cordTex = once(() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!; x.fillStyle = "#ffffff"; x.fillRect(0, 0, 64, 64); x.strokeStyle = "rgba(60,0,0,0.55)"; x.lineWidth = 9; for (let i = -2; i < 4; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 64, 64); x.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 1); t.colorSpace = THREE.SRGBColorSpace; return t; });
const RED = once(() => new THREE.MeshStandardMaterial({ color: "#e0262e", roughness: 0.8, map: cordTex() })), HEMP = once(() => { const t = cordTex().clone(); t.repeat.set(9, 1); return new THREE.MeshStandardMaterial({ color: "#d9b679", roughness: 0.9, map: t }); }), REDP = new THREE.MeshStandardMaterial({ color: "#d3222b", roughness: 0.85 }), CREAMP = new THREE.MeshStandardMaterial({ color: "#f3e4c4", roughness: 0.9 }), STICK = new THREE.MeshStandardMaterial({ color: "#f2a98a", roughness: 0.7 }), PAD = new THREE.MeshStandardMaterial({ color: "#ffe9d8", roughness: 0.9 });
const Plaster: React.FC<{ at: V3; r: V3; s?: number }> = ({ at, r, s = 1 }) => { const g = useMemo(() => new RoundedBoxGeometry(0.46, 0.15, 0.022, 3, 0.011), []); return <group position={at} rotation={r} scale={s}><mesh geometry={g} material={STICK} castShadow /><mesh geometry={CUBE} material={PAD} scale={[0.15, 0.115, 0.03]} />{[-1, 1].map((q) => [0, 1, 2].map((i) => <mesh key={`${q}${i}`} geometry={CUBE} material={PAD} position={[q * (0.12 + i * 0.032), i % 2 ? 0.02 : -0.02, 0.0105]} scale={[0.01, 0.01, 0.006]} />))}</group>; };
const COIL = new THREE.TorusGeometry(1, 0.17, 7, 22), RING_ = new THREE.TorusGeometry(0.1, 0.026, 8, 20);
/** rope wound round something square-ish, along x */
const Lash: React.FC<{ at: V3; n?: number; r?: number; m?: THREE.Material; tilt?: number }> = ({ at, n = 5, r = 0.215, m = HEMP(), tilt = 0 }) => <group position={at} rotation={[0, 0, tilt]}>{Array.from({ length: n }).map((_, i) => <mesh key={i} geometry={COIL} material={m} position={[(i - (n - 1) / 2) * 0.062, 0, 0]} rotation={[0.3 * i, PI / 2 + 0.1 * (hash(i + n) - 0.5), 0]} scale={[r, r, r * 0.95]} castShadow />)}<mesh geometry={ORB} material={m} position={[0.02, -0.05, r + 0.05]} scale={[0.085, 0.07, 0.065]} castShadow />{[-1, 1].map((s) => <mesh key={s} geometry={TUBE} material={m} position={[0.02 + s * 0.09, -0.17, r + 0.06]} rotation={[0.15, 0, s * 0.55]} scale={[0.026, 0.22, 0.026]} castShadow />)}</group>;

/** the hero. y of the whole thing, its lean, and what still holds it, from the props alone.
 *  fall: 1 = on the ground (exactly 1, or more, rests there with a small lean); buzz while it lies there makes it hop and rattle */
export const Bell: React.FC<{ t: number; swing?: number; jam?: number; fall?: number; buzz?: number; patched?: boolean; pull?: number; fray?: number; children?: React.ReactNode }> = ({ t, swing = 0, jam = 0, fall = 0, buzz = 0, patched = false, pull = 0, fray = 0, children }) => {
  const down = fall >= 1, f = clamp01(fall), broke = jam > 0.02 || fall > 0, J = Math.max(0, jam);
  // hanging: swings mostly towards us (that is how the beam lets it), a little sideways
  const rx = -0.85 * swing, rz0 = 0.42 * swing + 0.175 * J, hang = new THREE.Vector3(0, -AXLE, 0).applyEuler(new THREE.Euler(rx, 0, rz0));
  const Q: V3 = [hang.x, HANG + AXLE - 0.55 * J + hang.y, hang.z];
  const hop = down && buzz > 0 ? 1 - Math.sqrt(clamp01(buzz)) : 1, up = down ? 0.3 * Math.abs(Math.sin(hop * PI * 3)) * (1 - hop) ** 2.2 : 0, rock = down ? 0.13 * Math.sin(hop * PI * 7) * (1 - hop) ** 1.6 : 0;
  const LEAN = -0.085, rz = down ? LEAN + rock : lerp(rz0, LEAN * 0.4, smooth(f)), rxx = down ? 0.05 + rock * 0.4 : rx * (1 - f), e = Math.max(Math.abs(rz), Math.abs(rxx));
  const c: V3 = fall > 0 ? [lerp(Q[0], 0, smooth(f)), (down ? 0.94 * Math.sin(e) - 0.035 + up : lerp(Q[1], 0, f * f)), lerp(Q[2], 0, smooth(f))] : Q;
  const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rxx, 0, rz)).setPosition(...c), w = (p: V3): V3 => { const v = new THREE.Vector3(...p).applyMatrix4(M); return [v.x, v.y, v.z]; };
  const bz = buzz * 0.035, jx = bz * Math.sin(t * 271), jy = 0.4 * bz * Math.sin(t * 311);
  const sag = broke ? 0.075 * J : patched ? 0.02 : 0, half = broke || patched ? tornG() : wholeG(), spr = fall > 0 ? 0.03 * ring(f * 0.42, 6, 4) : 0;
  // red rope: yoke, hand, tail
  const E = ropeEnd(pull), gone = smooth(f * 1.2), hold = lerpV(E, [1.42, 0.05, 0.95], gone), yk = w([0.62, 1.86, 0.1]), lip = w([0.99, 0.1, 0.2]), clear: V3 = [Math.max(lip[0] + 0.07, lerp(yk[0], E[0], 0.6)), Math.max(lip[1] + 0.05, E[1] + 0.35), Math.max(0.36, lip[2] + 0.1)], midR: V3 = fall > 0 ? lerpV(clear, [1.12, 0.5, 0.75], gone) : clear, slack = 0.1 * (1 - pull) * (1 - gone), tail: V3[] = gone > 0.5 ? [[1.7, 0.04, 0.62], [1.95, 0.04, 0.95]] : [[hold[0] + 0.015, hold[1] - 0.3, hold[2] + 0.02], [hold[0] + 0.03 + 0.03 * Math.sin(t * 2.1), hold[1] - 0.62, hold[2] + 0.03]];
  const rope = useTube([yk, [midR[0] + slack, midR[1], midR[2] + slack * 0.6], hold, ...tail], () => 0.036, 40), knot = tail[1];
  // the one long splinter: a strip peeled off the front of the beam, its tip still stuck in the yoke's strap
  const k1 = 1 - 0.8 * clamp01(fray), s0: V3 = [-0.78, BEAM - 0.03 - sag * 0.55, 0.15], s1 = w([0.3, 1.97, 0.165]), pull3 = (k: number, dz: number, dy: number): V3 => { const p = lerpV(s0, s1, k); return [p[0], p[1] + dy, p[2] + dz]; };
  const spl = useTube(fall > 0 ? [s0, [s0[0] + 0.3, s0[1] - 0.03, 0.17], [s0[0] + 0.5, s0[1] - 0.16, 0.24], [s0[0] + 0.56, s0[1] - 0.33, 0.27]] : [s0, pull3(0.3, 0.035, 0.09), pull3(0.55, 0.06, 0.05 + 0.02 * J), pull3(0.8, 0.03, -0.02), s1], (k) => (fall > 0 ? 0.05 * (1 - k) + 0.003 : lerp(0.062, 0.05, k) * (1 - (1 - k1) * Math.sin(PI * clamp01((k - 0.15) / 0.8)) ** 0.8)), 20, 4);
  const thin = useTube(fall > 0 ? [[s0[0] + 0.2, s0[1] - 0.08, 0.16], [s0[0] + 0.32, s0[1] - 0.16, 0.2], [s0[0] + 0.3, s0[1] - 0.27, 0.23]] : [pull3(0.12, 0.0, -0.03), pull3(0.5, 0.075, -0.06), pull3(0.93, 0.02, -0.05)], () => 0.004 + 0.013 * k1, 10, 4);
  const crumb = broke && fall === 0 ? 5 : 0, g = gold();
  return (
    <group>
      <mesh geometry={frameG()} material={FIR} castShadow receiveShadow />
      <group position={[-POST, BEAM, 0]} rotation={[0, 0, -sag * 0.62 + spr]}><mesh geometry={half} material={FIR} castShadow receiveShadow /></group>
      <group position={[POST, BEAM, 0]} rotation={[0, PI, sag * 0.4 - spr]}><mesh geometry={half} material={FIR} castShadow receiveShadow /></group>
      {broke && !patched && <><mesh geometry={spl} material={SPLIT} castShadow /><mesh geometry={thin} material={SPLIT} />{fall === 0 && Array.from({ length: 3 + Math.round(7 * fray) }).map((_, i) => { const k = 0.25 + 0.55 * hash(i * 3), a = hash(i * 7) * TAU, l = 0.09 + 0.12 * hash(i * 5), q = pull3(k, 0.06, 0.05); return <mesh key={i} geometry={CONE} material={SPLIT} position={[q[0] + 0.03 * Math.cos(a), q[1] + 0.055 * Math.sin(a), q[2]]} rotation={[0.3, 0, a - PI / 2]} scale={[0.011, l, 0.011]} />; })}</>}
      {crumb > 0 && Array.from({ length: crumb }).map((_, i) => { const u = (t * 0.62 + hash(i * 3)) % 1, q = Math.floor(t * 0.62 + hash(i * 3)) * 5 + i, y = 4.72 - 9.8 * 0.5 * (u * 1.0) ** 2; return y < 0.02 ? null : <mesh key={i} geometry={CONE} material={PALE} position={[0.5 * (hash(q) - 0.5), y, 0.24 + 0.2 * hash(q + 2)]} rotation={[u * 9, q, u * 7]} scale={[0.016, 0.08, 0.016]} />; })}
      {/* what it hangs from */}
      {!broke && !patched && <><mesh geometry={RING_} material={ironM} position={[0, BEAM - 0.17, 0]} rotation={[0, PI / 2, 0]} castShadow /><mesh geometry={RING_} material={ironM} position={[hang.x * 0.02, BEAM - 0.27, 0]} castShadow /><mesh geometry={CUBE} material={ironM} position={[0, BEAM, 0]} scale={[0.1, 0.34, 0.34]} /></>}
      {patched && <><Lash at={[-0.02, BEAM, 0]} n={6} r={0.228} /><Plaster at={[-0.55, BEAM + 0.03, 0.17]} r={[0, 0, 0.35]} s={1.05} /><Plaster at={[0.5, BEAM - 0.02, 0.17]} r={[0, 0, -0.5]} s={0.95} />
        {fall === 0 && <><Lash at={[-0.36, BEAM - 0.16, 0.0]} n={2} r={0.17} tilt={0.5} /><Lash at={[0.36, BEAM - 0.17, 0.0]} n={2} r={0.16} tilt={-0.4} m={REDP} /></>}
        <group position={[POST, 4.35, 0.14]} rotation={[PI / 2 - 0.3, 0, 0.35]}><mesh geometry={TUBE} material={ironM} position={[0, 0.12, 0]} scale={[0.022, 0.26, 0.022]} /><mesh geometry={TUBE} material={ironM} position={[0, 0.25, 0]} scale={[0.065, 0.02, 0.065]} /></group></>}
      <group position={[c[0] + jx, c[1] + jy, c[2]]} rotation={[rxx, 0, rz]}>
        <mesh geometry={bellG()} material={g} castShadow receiveShadow /><mesh geometry={bellIn()} material={goldIn()} /><mesh geometry={EYES()} material={goldPlain()} castShadow />
        <mesh geometry={yokeG()} material={FIR} castShadow receiveShadow />
        {patched && <Plaster at={[0.36, 0.88, 0.5]} r={[-0.1, 0.62, 0.5]} s={1.25} />}
        {!down && <group position={[0, 1.5, 0]} rotation={[0.55 * rx + 0.05 * Math.sin(t * 2.3) - 1.0 * rxx, 0, -0.6 * rz]}><mesh geometry={TUBE} material={goldPlain()} position={[0, -0.72, 0]} scale={[0.045, 1.45, 0.045]} /><mesh geometry={ORB} material={goldPlain()} position={[0, -1.43, 0]} scale={[0.17, 0.19, 0.17]} castShadow /><mesh geometry={TUBE} material={goldPlain()} position={[0, -1.66, 0]} scale={[0.055, 0.16, 0.055]} /></group>}
        {buzz > 0.03 && [-1, 1].map((s) => <mesh key={s} geometry={bellG()} material={ghostM()} position={[s * (0.03 + 0.06 * buzz) * (0.8 + 0.2 * Math.sin(t * 190 + s)), 0, 0]} scale={1.004 + 0.018 * buzz} />)}
        {children}
      </group>
      <mesh geometry={rope} material={RED()} castShadow />
      <mesh geometry={ORB} material={REDP} position={knot} scale={[0.075, 0.085, 0.075]} castShadow />
      {gone < 0.5 && <><mesh geometry={CONE} material={REDP} position={[knot[0], knot[1] - 0.12, knot[2]]} scale={[0.075, 0.2, 0.075]} castShadow /><mesh geometry={TUBE} material={CREAMP} position={[lerp(hold[0], knot[0], 0.62), lerp(hold[1], knot[1], 0.62), lerp(hold[2], knot[2], 0.62)]} scale={[0.05, 0.13, 0.05]} /></>}
      {down && <Cracks />}
    </group>
  );
};
const crackM = new THREE.MeshBasicMaterial({ color: "#241c18", transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
const crackG = once(() => { const P: number[] = [], ix: number[] = []; for (let i = 0; i < 13; i++) { let a = (i / 13) * TAU + 0.3 * hash(i), r = 0.86; const n = 5, L = 0.55 + 0.75 * hash(i * 3); let b = -1; for (let j = 0; j <= n; j++) { const w = 0.03 * (1 - j / n) + 0.001, x = r * Math.sin(a), z = r * Math.cos(a), q = P.length / 3; P.push(x + w * Math.cos(a), 0.012, z - w * Math.sin(a), x - w * Math.cos(a), 0.012, z + w * Math.sin(a)); if (b >= 0) ix.push(b, b + 1, q, q, b + 1, q + 1); b = q; r += L / n; a += 0.24 * (hash(i * 7 + j) - 0.5); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); return g; });
const Cracks: React.FC = () => <><mesh geometry={crackG()} material={crackM} /><Inst n={34} g={PEB} m={rubM} cast fill={(i, o) => { const a = hash(i * 3) * TAU, r = 1.0 + 0.5 * hash(i * 5) ** 2, s = 0.02 + 0.045 * hash(i * 7); if (Math.abs(Math.sin(a) * r) < 0.42 && Math.cos(a) > 0) return false; o.position.set(r * Math.sin(a), s * 0.4, r * Math.cos(a)); o.rotation.set(i, i * 2, 0); o.scale.set(s, s * 0.75, s * 1.2); }} /></>;

/* ---------------- a huge note, puffs, bits, a shadow ---------------- */
const shockM = once(() => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { R: { value: 0 }, o: { value: 0 }, w: { value: 1 } },
  vertexShader: "varying vec2 q; void main(){ q=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
  fragmentShader: `${NOISE} varying vec2 q; uniform float R,o,w; void main(){ float r=length(q), a=atan(q.y,q.x); float d=(r-R)/w; if(d>0.45||d<-1.0) discard; float n=0.7+0.6*wn(vec2(a*14.0,r*0.6)); float k=exp(-d*d*26.0)+0.42*smoothstep(-1.0,0.0,d)*step(d,0.0)*n; gl_FragColor=vec4(vec3(1.0,0.80,0.42)*k*o*1.5,1.0); }`,
}));
const SHEET = new THREE.PlaneGeometry(60, 60).rotateX(-PI / 2), HALO = new THREE.TorusGeometry(1, 0.007, 6, 72).rotateX(PI / 2);
/** a cauliflower of five balls, so a puff never reads as a snowball */
const PUFF = (() => { const m = new Mold(), s = smoothN(new THREE.IcosahedronGeometry(1, 2)); ([[0, 0, 0, 0.72], [0.55, 0.12, 0.2, 0.5], [-0.5, 0.05, 0.3, 0.48], [0.1, 0.45, -0.25, 0.5], [-0.15, -0.1, -0.6, 0.46]] as [number, number, number, number][]).forEach(([x, y, z, r]) => m.add(s, tf([x, y, z], [r, r, r]), "#fff")); return m.geo(); })();
const puffMs = new Map<string, THREE.MeshStandardMaterial>();
const puffM = (c: string) => { let m = puffMs.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 1, emissive: c, emissiveIntensity: 0.1 }); puffMs.set(c, m); } return m; };
const haloM = once(() => [0, 1].map(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.92, 0.32), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
export const Shock: React.FC<{ a: number; at: V3; s?: number }> = ({ a, at, s = 1 }) => {
  const m = shockM(), h = haloM(), u = clamp01(a / 1.1), R = (0.7 + 15 * (1 - Math.exp(-a * 2.4))) * s, fade = (1 - u) ** 1.3;
  useLayoutEffect(() => { m.uniforms.R.value = R; m.uniforms.o.value = fade; m.uniforms.w.value = (0.6 + 2.2 * u) * Math.max(0.5, s); h.forEach((x, i) => { x.opacity = fade * (i ? 0.55 : 0.9); }); });
  if (a <= 0 || a >= 1.1) return null;
  return (
    <group position={at}>
      <mesh geometry={SHEET} material={m} renderOrder={5} />
      {[0, 1].map((i) => { const q = Math.max(0.01, a - 0.05 - 0.07 * i), r = (0.6 + (9 - 2.5 * i) * (1 - Math.exp(-q * 2.6))) * s; return <mesh key={i} geometry={HALO} material={h[i]} position={[0, (0.9 + 1.1 * i) * Math.min(1, s) + 0.7 * q, 0]} scale={[r, r * 0.7, r]} renderOrder={6} />; })}
      <Inst n={34} g={PUFF} m={puffM("#c2a67c")} fill={(i, o) => { const th = (i / 34) * TAU + 0.2 * hash(i), r = R * (0.9 + 0.08 * hash(i * 3)), z = (0.10 + 0.17 * hash(i * 5)) * (0.5 + 0.9 * u) * s * Math.min(1, (1 - u) * 2.2) * Math.min(1, a * 12); o.position.set(r * Math.cos(th), z * 0.55, r * Math.sin(th)); o.rotation.set(i, a * 5 + i, 0); o.scale.set(z * 1.25, z * 0.85, z * 1.25); }} />
    </group>
  );
};
export const Dust: React.FC<{ a: number; at: V3; s?: number; n?: number; color?: string }> = ({ a, at, s = 1, n = 20, color = "#cdb38a" }) => {
  if (a <= 0 || a >= 0.7) return null;
  const u = a / 0.7, e = 1 - (1 - u) ** 3;
  return <group position={at}><Inst n={n} g={PUFF} m={puffM(color)} cast fill={(i, o) => { const th = (i / n) * TAU + 0.7 * hash(i), in_ = i % 4 === 3, r = s * (0.12 + (in_ ? 0.2 : 0.62) * e * (0.7 + 0.5 * hash(i * 3))), z = s * (0.045 + 0.07 * hash(i * 5)) * Math.min(1, u * 9) * (1 - u ** 2.4) * (in_ ? 1.3 : 1) * (1 + 0.5 * e); o.position.set(r * Math.cos(th), z * 0.6 + s * e * (in_ ? 0.34 : 0.16) * (0.4 + hash(i * 7)), r * Math.sin(th)); o.rotation.set(i, u * 3 + i, 0); o.scale.setScalar(Math.max(0.0001, z)); }} /></group>;
};
const SHARD = (() => { const g = new THREE.BoxGeometry(1, 0.6, 1.5), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (p.getZ(i) > 0 ? 0.35 : 1)); g.computeVertexNormals(); return g; })();
export const Chips: React.FC<{ a: number; at: V3; n?: number; color?: string; up?: number }> = ({ a, at, n = 14, color = "#a9a49c", up = 1 }) => {
  const G = 11, life = 0.75 + Math.sqrt((2 * Math.max(0.1, at[1])) / G) + 0.45 * up;
  if (a <= 0 || a >= life) return null;
  return <Inst n={n} g={SHARD} m={puffM(color)} cast fill={(i, o) => {
    const th = hash(i * 3 + n) * TAU, v = (0.5 + 1.3 * hash(i * 5)) * (0.6 + 0.6 * up), vy = up * (1.6 + 2.6 * hash(i * 7)), z = (0.022 + 0.034 * hash(i * 11)) * (1 - smooth(win(a, life - 0.2, life)));
    const T = (vy + Math.sqrt(vy * vy + 2 * G * at[1])) / G, v2 = 0.36 * (G * T - vy), T2 = (2 * v2) / G; let y: number, d = a; if (a < T) y = at[1] + vy * a - 0.5 * G * a * a; else if (a < T + T2) { const b = a - T; y = v2 * b - 0.5 * G * b * b; d = T + b * 0.5; } else { y = 0; d = T + T2 * 0.5; }
    o.position.set(at[0] + Math.cos(th) * v * d, Math.max(0, y) + z * 0.3, at[2] + Math.sin(th) * v * d); const sp = Math.min(a, T + T2) * (9 + 9 * hash(i)); o.rotation.set(sp, i, sp * 0.7); o.scale.setScalar(Math.max(0.0001, z)); }} />;
};
const softTex = once(() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.62, "rgba(0,0,0,0.86)"); g.addColorStop(0.84, "rgba(0,0,0,0.3)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); });
export const Shadow: React.FC<{ r: number; o?: number; at?: V3 }> = ({ r, o = 0.5, at = [0, 0, 0] }) => <mesh geometry={FLAT} position={[at[0], at[1] + 0.02, at[2]]} scale={[2.2 * r, 1, 2.2 * r]} renderOrder={2}><meshBasicMaterial map={softTex()} color="#0c0a1e" transparent opacity={o} depthWrite={false} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} fog={false} /></mesh>;
