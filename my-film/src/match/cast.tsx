/* Everyone who holds a match: the baby moth, its cupcake, the matches and their flames, Lemon in chains, the man in bed, the villagers.
 * All hair, flames and light are cheap on purpose: one material per character that knows where its own flame is, no extra lamps. */
import { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V3, clamp01, hash, lerp, lerpV, smooth } from "../kit";
import { blinkAt } from "../kit/actor";
import { hit, ring, wobble } from "../kit/motion";
import { BALL, std } from "../kit/room";
import { Fruit, out as bodyOut } from "../float/people";
import type { Bod } from "../float/people";

/* ================================================= tools ================================================= */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const C = (c: string) => new THREE.Color(c);
const mixC = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, clamp01(k));
const arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
const lazy = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const S1 = (x: number, a: number, b: number) => smooth((x - a) / (b - a));
/** a soft knock: up within `rise`, gone after `len`, no jump at the start */
const jolt = (t: number, rise: number, len: number) => (t <= 0 ? 0 : S1(t, 0, rise) * (1 - S1(t, rise, len)));
/** turn a point by ry, scale it, move it */
const place = (p: V3, at: V3, ry: number, s: number): V3 => [at[0] + s * (p[0] * Math.cos(ry) + p[2] * Math.sin(ry)), at[1] + s * p[1], at[2] + s * (-p[0] * Math.sin(ry) + p[2] * Math.cos(ry))];
type Surf = (d: THREE.Vector3, o: THREE.Vector3) => THREE.Vector3;
const T1 = V(), T2 = V(), D1 = V(), A0 = V(), A1 = V(), A2 = V();
/** point and normal of a star-shaped surface in direction d */
const surfN = (S: Surf, d: THREE.Vector3, p: THREE.Vector3, n: THREE.Vector3) => {
  if (Math.abs(d.y) > 0.92) T1.set(1, 0, 0); else T1.set(0, 1, 0);
  T1.cross(d).normalize(); T2.crossVectors(d, T1); const e = 0.03;
  S(d, A0); S(D1.copy(d).addScaledVector(T1, e).normalize(), A1); S(D1.copy(d).addScaledVector(T2, e).normalize(), A2);
  p.copy(A0); n.crossVectors(A1.sub(A0), A2.sub(A0)).normalize(); if (n.dot(d) < 0) n.negate();
};
/** a ball pushed into shape, coloured per point */
const sculpt = (w: number, h: number, S: Surf, col: (d: THREE.Vector3, p: THREE.Vector3) => THREE.Color, at: V3 = [0, 0, 0]) => {
  const s = new THREE.SphereGeometry(1, w, h); s.deleteAttribute("uv"); s.deleteAttribute("normal");
  const g = mergeVertices(s, 1e-5), p = g.attributes.position, N = new Float32Array(p.count * 3), K = new Float32Array(p.count * 3), d = V(), q = V(), n = V();
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); surfN(S, d, q, n); const k = col(d, q); p.setXYZ(i, q.x + at[0], q.y + at[1], q.z + at[2]); N.set([n.x, n.y, n.z], i * 3); K.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("color", new THREE.BufferAttribute(K, 3)); (g as { type: string }).type = "BufferGeometry"; return g;
};
const ellS = (a: number, b: number, c: number): Surf => (d, o) => o.copy(d).multiplyScalar(1 / Math.sqrt((d.x / a) ** 2 + (d.y / b) ** 2 + (d.z / c) ** 2));
const tint = (g0: THREE.BufferGeometry, c: string | THREE.Color) => { const g = g0.index ? g0.toNonIndexed() : g0.clone(), k = typeof c === "string" ? C(c) : c, n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute("uv"); return g; };
const put = (g: THREE.BufferGeometry, p: V3, s: V3 | number = 1, r: V3 = [0, 0, 0]) => g.clone().applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? V(s, s, s) : V(...s)));
const flatten = (l: THREE.BufferGeometry[]) => mergeGeometries(l.map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!["position", "normal", "color"].includes(k)) q.deleteAttribute(k); return q; }))!;
/** a tube along points, radius and colour along it, closed ends */
type Col = (u: number, a: number) => THREE.Color;
const tubeG = (pts: THREE.Vector3[], r: (u: number) => number, sides: number, col: Col, alpha?: (u: number) => number) => {
  const n = pts.length, R = n + 2, cs = alpha ? 4 : 3, P = new Float32Array(R * (sides + 1) * 3), N = new Float32Array(R * (sides + 1) * 3), K = new Float32Array(R * (sides + 1) * cs), I: number[] = [];
  const t = V(), a = V(), b = V(), m = V(), prev = V();
  for (let j = 0; j < R; j++) {
    const i = Math.min(n - 1, Math.max(0, j - 1)), u = i / (n - 1), cap = j === 0 || j === R - 1;
    t.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
    if (j === 0) { a.set(0, 0, 1); if (Math.abs(t.z) > 0.9) a.set(1, 0, 0); } else a.copy(prev);
    a.addScaledVector(t, -a.dot(t)).normalize(); prev.copy(a); b.crossVectors(t, a);
    const rr = cap ? 0 : r(u);
    for (let s = 0; s <= sides; s++) {
      const an = (s / sides) * Math.PI * 2, v = j * (sides + 1) + s; m.copy(a).multiplyScalar(Math.cos(an)).addScaledVector(b, Math.sin(an));
      const p = pts[i]; P.set([p.x + m.x * rr, p.y + m.y * rr, p.z + m.z * rr], v * 3); if (cap) m.copy(t).multiplyScalar(j ? 1 : -1); N.set([m.x, m.y, m.z], v * 3); const c = col(u, an); K.set(alpha ? [c.r, c.g, c.b, alpha(u)] : [c.r, c.g, c.b], v * cs);
      if (j < R - 1 && s < sides) { const w = v + sides + 1; I.push(v, v + 1, w, v + 1, w + 1, w); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("color", new THREE.BufferAttribute(K, cs)); g.setIndex(I); return g;
};
const bez = (a: V3, m: V3, b: V3, n = 9) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1), w = 1 - u; return V(w * w * a[0] + 2 * w * u * m[0] + u * u * b[0], w * w * a[1] + 2 * w * u * m[1] + u * u * b[1], w * w * a[2] + 2 * w * u * m[2] + u * u * b[2]); });
/** a mesh whose geometry is made fresh each frame */
const Dyn: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; cast?: boolean; order?: number }> = ({ g, m, cast = true, order }) => { useEffect(() => () => g.dispose(), [g]); return <mesh geometry={g} material={m} castShadow={cast} frustumCulled={false} renderOrder={order} />; };
const Arm: React.FC<{ a: V3; m: V3; b: V3; r: number; r2?: number; c: THREE.Color | ((u: number) => THREE.Color); mat: THREE.Material; n?: number }> = ({ a, m, b, r, r2 = r, c, mat, n = 9 }) => <Dyn g={tubeG(bez(a, m, b, n), (u) => lerp(r, r2, u), 8, typeof c === "function" ? c : () => c)} m={mat} />;

/* ================================================= soft skin that knows its flame ================================================= */
/* One material per character: fine hairs (attribute aS = half width, tip 0..1, blush; aT = hair direction) and plain coloured parts alike.
 * uFl is the flame in world space: it wraps warm light round soft things, which a point light cannot do. */
/* hair is lit per point, not per pixel: it looks the same and costs a third */
const hairMat = (u: Record<string, THREE.IUniform>) => { const env = { value: 0 }, m = new THREE.ShaderMaterial({
  lights: true, vertexColors: true, side: THREE.DoubleSide, uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.lights), u, { uEnv: env }),
  vertexShader: `#include <common>
    #include <lights_pars_begin>
    attribute vec3 aS,aT; uniform vec3 uWind,uFl,uRimC; uniform float uT,uW,uFlK,uBl,uRim,uSoft,uEnv; varying vec3 vC;
    void main(){ vec3 q=position+aS.y*aS.y*(uWind+0.0035*vec3(sin(uT*2.1+position.x*23.0+position.y*17.0),0.0,sin(uT*1.7+position.y*19.0)))*step(0.0001,aS.y);
      vec4 mv=modelViewMatrix*vec4(q,1.0); vec3 tv=(modelViewMatrix*vec4(aT,0.0)).xyz, sd=cross(tv,mv.xyz); mv.xyz+=sd/max(length(sd),1e-5)*aS.x*uW*length(modelViewMatrix[0].xyz); gl_Position=projectionMatrix*mv;
      vec3 sk=normalize(normalMatrix*normal), vD=normalize(-mv.xyz), N=normalize(sk+uSoft*vD+vec3(0.0,0.1*uSoft,0.0)), I=ambientLightColor; IncidentLight L;
      #if NUM_HEMI_LIGHTS > 0
      I+=getHemisphereLightIrradiance(hemisphereLights[0],N);
      #endif
      #if NUM_DIR_LIGHTS > 0
      for(int i=0;i<NUM_DIR_LIGHTS;i++){ getDirectionalLightInfo(directionalLights[i],L); I+=max(dot(N,L.direction),0.0)*L.color; }
      #endif
      #if NUM_POINT_LIGHTS > 0
      for(int i=0;i<NUM_POINT_LIGHTS;i++){ getPointLightInfo(pointLights[i],mv.xyz,L); I+=max(dot(N,L.direction),0.0)*L.color; }
      #endif
      vec3 c=mix(color,vec3(0.95,0.32,0.27),aS.z*uBl), o=c*(I*RECIPROCAL_PI+uEnv*(1.0+0.5*dot(N,normalize((viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz)))), F=(viewMatrix*vec4(uFl,1.0)).xyz-mv.xyz; float d2=dot(F,F), w=clamp((dot(sk,F)/sqrt(d2)+0.45)/1.45,0.0,1.0), f=1.0-abs(dot(sk,vD));
      o+=c*(vec3(1.0,0.50,0.17)*uFlK*(1.55*w*w+0.1)/(1.0+d2*13.0)+uRimC*uRim*f*f*f*(0.5+aS.y)); float lm=max(o.r,max(o.g,o.b)); if(lm>0.55) o*=(0.55+0.42*(1.0-exp(-(lm-0.55)/0.42)))/lm; vC=o; }`,
  fragmentShader: `varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.0); 
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
}); m.onBeforeRender = (_r, scene) => { env.value = scene.environment ? scene.environmentIntensity : 0; }; return m; }; // the set's soft room light, read as it is drawn
const softMat = (o: { hair?: boolean; soft?: number; rim?: number } = {}) => {
  const u = { uFl: { value: V() }, uFlK: { value: 0 }, uWind: { value: V() }, uT: { value: 0 }, uBl: { value: 0 }, uRim: { value: o.rim ?? 0.1 }, uRimC: { value: C("#9db4ff") }, uSoft: { value: o.soft ?? 0.35 }, uW: { value: 1 } };
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nattribute vec3 aS,aT; varying vec2 vS; uniform vec3 uWind; uniform float uT,uW;`)
      .replace("#include <begin_vertex>", `vec3 transformed=position+aS.y*aS.y*(uWind+0.0035*vec3(sin(uT*2.1+position.x*23.0+position.y*17.0),0.0,sin(uT*1.7+position.y*19.0)))*step(0.0001,aS.y); vS=aS.yz;`)
      .replace("#include <project_vertex>", `#include <project_vertex>
        { vec3 tv=(modelViewMatrix*vec4(aT,0.0)).xyz, sd=cross(tv,mvPosition.xyz); mvPosition.xyz+=sd/max(length(sd),1e-5)*aS.x*uW*length(modelViewMatrix[0].xyz); gl_Position=projectionMatrix*mvPosition; }`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vS; uniform vec3 uFl,uRimC; uniform float uFlK,uBl,uRim,uSoft;`)
      .replace("#include <normal_fragment_begin>", `vec3 skinN=normalize(vNormal), vD=normalize(vViewPosition); vec3 normal=normalize(skinN+uSoft*vD+vec3(0.0,0.1*uSoft,0.0)); vec3 nonPerturbedNormal=normal;`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.95,0.32,0.27),vS.y*uBl);`)
      .replace("#include <opaque_fragment>", `{ vec3 L=(viewMatrix*vec4(uFl,1.0)).xyz+vViewPosition; float d2=dot(L,L), w=clamp((dot(skinN,L)/sqrt(d2)+0.45)/1.45,0.0,1.0); float f=1.0-abs(dot(skinN,vD));
        outgoingLight+=diffuseColor.rgb*(vec3(1.0,0.50,0.17)*uFlK*(1.55*w*w+0.1)/(1.0+d2*13.0)+uRimC*uRim*f*f*f*(0.5+vS.x)); float lm=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)); if(lm>0.55) outgoingLight*=(0.55+0.42*(1.0-exp(-(lm-0.55)/0.42)))/lm; }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "match-soft";
  let h: THREE.ShaderMaterial | undefined;
  return { u, m, get h() { return (h ??= hairMat(u)); } };
};
const useSoft = (o: Parameters<typeof softMat>[0], t: number, fl: V3, k: number) => { const s = useMemo(() => softMat(o), []); s.u.uT.value = t; s.u.uFl.value.set(...fl); s.u.uFlK.value = k * (0.94 + 0.06 * wobble(t, 9, 3)); return s; };

/* ================================================= hair ================================================= */
type FurO = { n: number; w: number; len: (d: THREE.Vector3, r: number) => number; lift: (d: THREE.Vector3, r: number) => number; flow: (d: THREE.Vector3, o: THREE.Vector3) => void; col: (d: THREE.Vector3, r: number) => [THREE.Color, THREE.Color]; blush?: (d: THREE.Vector3) => number; mess?: number; band?: [number, number]; seed?: number };
/** thousands of single tapering hairs, five points each, always turned to the camera by the shader */
class Fur {
  g = new THREE.BufferGeometry(); d: THREE.Vector3[] = []; rr: number[] = []; j: THREE.Vector3[] = []; P: Float32Array; N: Float32Array; T: Float32Array;
  constructor(public o: FurO) {
    const n = o.n, K = new Float32Array(n * 15), A = new Float32Array(n * 15), I = new Uint32Array(n * 9), q = o.seed ?? 0; this.P = new Float32Array(n * 15); this.N = new Float32Array(n * 15); this.T = new Float32Array(n * 15);
    const [b0, b1] = o.band ?? [-1, 1];
    for (let i = 0; i < n; i++) {
      const y = lerp(b1, b0, (i + 0.5) / n), r = Math.sqrt(1 - y * y), a = i * 2.39996 + 0.7 * hash(i * 3.3 + q), d = V(r * Math.cos(a), y, r * Math.sin(a)), h = hash(i * 7.7 + q);
      this.d.push(d); this.rr.push(h); this.j.push(V(hash(i * 5.1 + q) - 0.5, hash(i * 9.1 + q) - 0.5, hash(i * 2.3 + q) - 0.5).multiplyScalar(o.mess ?? 0.6));
      const [c0, c1] = o.col(d, hash(i * 4.7 + q)), w = o.w * (0.65 + 0.7 * hash(i * 6.1 + q)), bl = o.blush?.(d) ?? 0, cm = mixC(c0, c1, 0.6);
      [c0, c0, cm, cm, c1].forEach((c, v) => { K.set([c.r, c.g, c.b], i * 15 + v * 3); A.set([v === 4 ? 0 : (v % 2 ? 1 : -1) * w * (v < 2 ? 0.75 : 1), v < 2 ? 0 : v < 4 ? 0.55 : 1, bl], i * 15 + v * 3); });
      const b = i * 5; I.set([b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4], i * 9);
    }
    const set = (k: string, a: Float32Array) => this.g.setAttribute(k, new THREE.BufferAttribute(a, 3)); set("position", this.P); set("normal", this.N); set("aT", this.T); set("color", K); set("aS", A); this.g.setIndex(new THREE.BufferAttribute(I, 1));
  }
  fill(S: Surf, at: V3 = [0, 0, 0], mask?: (d: THREE.Vector3, f: THREE.Vector3) => number, grow = 1) {
    const { P, N, T, o } = this, p = V(), n = V(), f = V(), t = V(), m = V();
    for (let i = 0; i < o.n; i++) {
      const d = this.d[i], r = this.rr[i]; surfN(S, d, p, n); o.flow(d, f); f.add(this.j[i]); const k = mask ? mask(d, f) : 1, L = o.len(d, r) * k * grow; f.addScaledVector(n, -f.dot(n)).normalize();
      const l = o.lift(d, r); t.copy(f).addScaledVector(n, l).normalize(); p.x += at[0]; p.y += at[1]; p.z += at[2];
      for (let v = 0; v < 5; v++) { const u = v < 2 ? 0 : v < 4 ? 0.5 : 1, x = i * 15 + v * 3; m.copy(p).addScaledVector(t, L * u).addScaledVector(n, (u === 0.5 ? 0.09 * L : -0.05 * L * u) - (u ? 0 : 0.003)); if (k < 0.04) m.copy(p).addScaledVector(n, -0.012); P[x] = m.x; P[x + 1] = m.y; P[x + 2] = m.z; N[x] = n.x + t.x * 0.35 * u; N[x + 1] = n.y + t.y * 0.35 * u; N[x + 2] = n.z + t.z * 0.35 * u; T[x] = t.x; T[x + 1] = t.y; T[x + 2] = t.z; }
    }
    for (const k of ["position", "normal", "aT"]) this.g.attributes[k].needsUpdate = true;
    return this;
  }
}

/* ================================================= eyes and mouths ================================================= */
/** the whole eye is one ball: white, iris, pupil, sparkle and the little flame mirrored in it are painted by the shader */
const eyeMat = (iris: number, col: string, lid: string) => {
  const u = { uL: { value: new THREE.Vector2() }, uF: { value: 0 }, uT: { value: 0 }, uWet: { value: 0 }, uAwe: { value: 0 }, uI: { value: iris }, uP: { value: 0.6 }, uC: { value: C(col) }, uSky: { value: C("#cfdcff") }, uX: { value: 0 }, uLow: { value: 0 }, uLid: { value: C(lid) } };
  const m = new THREE.MeshLambertMaterial({ color: "#ffffff" });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;").replace("#include <begin_vertex>", "vec3 transformed=position; vO=position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vO; uniform vec2 uL; uniform float uF,uT,uWet,uAwe,uI,uP,uX,uLow; uniform vec3 uC,uSky,uLid; vec3 eyeE;
        float blob(vec2 p,vec2 c,vec2 r){ return 1.0-smoothstep(0.72,1.0,length((p-c)/r)); }
        float drop(vec2 q){ float v=clamp(q.y,0.0,1.0); float w=1.9*pow(v+0.06,0.45)*pow(1.0-v,0.85); return step(0.0,q.y)*step(q.y,1.0)*smoothstep(0.0,0.16,w-abs(q.x)*1.1); }`)
      .replace("#include <color_fragment>", `{ vec2 g=uL*vec2(0.30,0.26), e=vO.xy-g; float r=length(e)/uI; float px=fwidth(r)*1.2+0.01;
        vec3 white=vec3(0.86,0.83,0.80)*(0.72+0.28*smoothstep(0.7,-0.3,vO.y));
        float low=smoothstep(0.25,-0.75,e.y/uI);
        vec3 ir=mix(uC*0.26,uC*1.45,low)*(0.86+0.14*sin(atan(e.y,e.x)*26.0)); ir=mix(ir,uC*0.05,smoothstep(0.80,1.0,r));
        vec3 pu=vec3(0.012,0.007,0.014); vec3 c=mix(pu,ir,smoothstep(uP-0.1,uP+0.12+0.12*low,r)); c=mix(c,white,smoothstep(1.0-px,1.0+px,r)); if(vO.z<0.0) c=white;
        diffuseColor.rgb=c; float in1=1.0-smoothstep(0.92,1.02,r); vec2 w=vec2(0.018*sin(uT*17.0+vO.y*9.0),0.012*sin(uT*13.0))*uWet; float R=uI;
        float h=blob(vO.xy,g*0.45+R*vec2(-0.33,0.42)+w,R*(0.25+0.07*uAwe)*vec2(0.92,1.12))+0.8*blob(vO.xy,g*0.45+R*vec2(0.36,-0.40)-w,R*vec2(0.10+0.03*uAwe))+uAwe*0.8*blob(vO.xy,g*0.45+R*vec2(0.02,0.66)+w,R*vec2(0.075));
        eyeE=uSky*0.95*h;
        vec2 q=(vO.xy-g*0.4-R*vec2(0.14+uX,-0.42))/(R*vec2(0.30,0.62)); q.x-=0.12*sin(uT*8.0-q.y*4.0)*q.y; float fl=drop(q), fc=drop(vec2(q.x*1.9,(q.y-0.04)*1.7));
        eyeE+=uF*(fl*vec3(1.5,0.62,0.12)+fc*vec3(0.9,0.9,0.55)+in1*vec3(0.62,0.22,0.05)*exp(-3.2*length((vO.xy-R*vec2(0.14,-0.25))/R))+in1*uC*0.7*low);
        eyeE+=uWet*uSky*0.55*smoothstep(-0.70,-0.80,vO.y+0.1*vO.x*vO.x)*step(0.0,vO.z);
        float yl=-1.08+0.86*uLow-0.30*uLow*vO.x*vO.x, le=smoothstep(yl+0.02,yl-0.02,vO.y)*step(0.02,uLow); diffuseColor.rgb=mix(diffuseColor.rgb,uLid*mix(0.42,1.0,smoothstep(0.0,0.10,yl-vO.y)),le); eyeE*=1.0-le; }`)
      .replace("#include <opaque_fragment>", "outgoingLight=outgoingLight+eyeE*step(0.0,vO.z);\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "match-eye";
  return { u, m };
};
type EyeM = ReturnType<typeof eyeMat>;
const HALF = new THREE.SphereGeometry(1, 26, 10, 0, Math.PI * 2, 0, Math.PI / 2);
const LASH = new THREE.TorusGeometry(1, 0.034, 6, 30, Math.PI).rotateX(Math.PI / 2);
const halfC = (c: string) => tint(HALF, c), lashC = lazy(() => tint(LASH, "#3a2430"));
const Eye: React.FC<{ s: number; p: V3; r: V3; rot?: V3; e: EyeM; lidG: THREE.BufferGeometry; m: THREE.Material; up?: number; roll?: number; lash?: boolean }> = ({ s, p, r, rot = [0, 0, 0], e, lidG, m, up = 0, roll = 0, lash = true }) => (
  <group position={p} rotation={rot}>
    <mesh geometry={BALL} material={e.m} scale={r} />
    <group scale={[r[0] * 1.07, r[1] * 1.07, r[2] * 1.12]}><group rotation={[lerp(-1.3, 0.74, clamp01(up)), 0, s * roll, "ZYX"]}><mesh geometry={lidG} material={m} />{lash && <mesh geometry={lashC()} material={m} scale={[1.01, 1, 1.02]} />}</group></group>
  </group>
);
const MOUTHM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const DARK = C("#4b1422"), TONGUE = C("#e8627c"), TEETH = C("#efe8da");
/** w = half width, op = how far open, sm = smile (-1..1), all in metres of the face; lies in the xy plane, bent back at the sides */
const Mouth: React.FC<{ w: number; op: number; sm: number; lip?: number; lipC?: string; teeth?: boolean; bend?: number; wob?: number; m: THREE.Material }> = ({ w, op, sm, lip = 0.0026, lipC = "#7d4a45", teeth, bend = 2.4, wob = 0, m }) => {
  const U = 14, W = 7, P: number[] = [], K: number[] = [], I: number[] = [], N: number[] = [], top: THREE.Vector3[] = [], bot: THREE.Vector3[] = [];
  for (let i = 0; i <= U; i++) {
    const u = (i / U) * 2 - 1, e = Math.sqrt(Math.max(0, 1 - u * u)), y = sm * w * 0.62 * (u * u - 0.35) + wob * w * 0.12 * Math.sin(u * 7), a = y + op * 0.32 * e, b = y - op * 0.68 * e, x = u * w, z = -bend * x * x;
    top.push(V(x, a, z)); bot.push(V(x, b, z));
    for (let j = 0; j <= W; j++) { const v = j / W, h = clamp01((0.52 - 0.5 * u * u - v) * 6) * clamp01(op / w), tt = teeth && v > 0.8 && op > w * 0.3 ? 1 : 0, c = mixC(DARK, tt ? TEETH : TONGUE, tt || h); P.push(x, lerp(b, a, v), z - 0.006 * Math.sin(v * 3.14) * e * clamp01(op / 0.02)); N.push(0, 0, 1); K.push(c.r, c.g, c.b); if (i < U && j < W) { const q = i * (W + 1) + j; I.push(q, q + W + 1, q + 1, q + 1, q + W + 1, q + W + 2); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
  const lc = C(lipC), loop = [...top, ...bot.reverse().slice(1)];
  return <><Dyn g={g} m={MOUTHM} cast={false} /><Dyn g={tubeG(op < 0.002 ? top : loop, () => lip, 6, () => lc)} m={m} cast={false} /></>;
};

/* ================================================= FLAMES ================================================= */
/** what a flame does to the things round it: <pointLight position={...} {...flameLight(t, k)} /> */
export const flameLight = (t: number, k = 1) => ({ color: "#ff9238", intensity: 1.5 * k * (0.9 + 0.1 * wobble(t, 8, 1) + 0.04 * wobble(t, 23, 2)), distance: 5, decay: 1.6 });
export type FlameAt = { p: V3; s?: number; k?: number; wind?: V3; seed?: number };
const FLAMEM = lazy(() => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uHalo: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `attribute vec3 iP; attribute vec3 iA; attribute vec3 iW; varying vec2 vU; varying vec3 vK; uniform float uT;
    void main(){ float s=iA.x*length(modelMatrix[1].xyz), H=0.17*s; vec4 mv=viewMatrix*modelMatrix*vec4(iP,1.0); vec3 up=normalize((viewMatrix*vec4(normalize(vec3(iW.x,1.0+iW.y,iW.z)),0.0)).xyz), cv=normalize(-mv.xyz), r=normalize(cross(up,cv)+vec3(1e-4,0.0,0.0)), us=normalize(cross(cv,r)), u2=mix(up,us,0.65); vec3 wv=(viewMatrix*vec4(iW.x,0.0,iW.z,0.0)).xyz;
      vU=position.xy; vK=vec3(iA.y,position.z,iA.z);
      if(position.z<0.5){ float y=position.y; mv.xyz+=r*position.x*0.46*H+u2*y*H+wv*y*y*H*0.55*step(0.0,y); } else mv.xyz+=u2*0.42*H+(r*position.x+us*position.y)*H*2.3;
      mv.xyz+=cv*0.032*s; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying vec2 vU; varying vec3 vK; uniform float uT,uHalo;
    float W(float v){ float c=clamp(v,0.0,1.0); return step(-0.055,v)*step(v,1.0)*1.62*pow(max(v+0.055,0.0),0.46)*pow(1.0-c,0.9); }
    void main(){ float k=vK.x, tt=uT+vK.z*19.0; if(k<0.01) discard;
      float fk=0.93+0.07*sin(tt*13.0)*sin(tt*7.3+1.0);
      if(vK.y>0.5){ float r=length(vU); float g=exp(-r*r*7.5)*0.24+exp(-r*r*2.6)*0.10; g*=smoothstep(1.0,0.6,r); gl_FragColor=vec4(vec3(1.0,0.40,0.09)*g*k*fk*uHalo,0.0); return; }
      float y=vU.y, a=smoothstep(0.08,1.0,y), x=vU.x-(sin(y*4.6-tt*8.5)*0.17+sin(y*9.5-tt*14.0+vK.z*7.0)*0.07)*a;
      float h=(0.88+0.07*sin(tt*10.7)+0.05*sin(tt*17.9+2.0))*mix(0.4,1.0,k); float v=y/h, ax=abs(x);
      float o=W(v)*0.92-ax, m=W((v-0.01)/0.80)*0.68-ax, c=W((v-0.03)/0.56)*0.42-ax;
      float cy=fract(tt*1.15), ly=(y-(0.86+0.42*cy))/(0.17*(1.0-0.7*cy)); float lx=(x-0.10*sin(tt*3.0+floor(tt*1.15)*2.4)); float lick=(1.0-cy)*0.23*sqrt(max(0.0,1.0-ly*ly))-abs(lx); o=max(o,lick*step(0.06,cy)*step(0.7,k));
      float A=smoothstep(0.0,0.055,o); if(A<0.004) discard;
      vec3 col=mix(vec3(1.45,0.30,0.03),vec3(1.9,0.62,0.06),smoothstep(0.0,0.30,o)); col=mix(col,vec3(2.2,1.18,0.24),smoothstep(-0.03,0.2,m)); col=mix(col,vec3(2.7,2.35,1.45),smoothstep(-0.02,0.2,c));
      float b=(1.0-smoothstep(-0.03,0.17,v)); col=mix(col,vec3(0.10,0.30,1.35),b*(1.0-0.75*smoothstep(0.02,0.22,c))); A*=mix(1.0,0.62,b);
      gl_FragColor=vec4(col*A*fk,A*0.96); }`,
}));
const FQUAD = lazy(() => { const p: number[] = [], ix: number[] = []; const q = (x: number, y0: number, y1: number, z: number) => { const b = p.length / 3; p.push(-x, y0, z, x, y0, z, x, y1, z, -x, y1, z); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }; q(1, -1, 1, 1); q(1.35, -0.08, 1.4, 0); return { p: new THREE.Float32BufferAttribute(p, 3), ix }; });
/** any number of flames in one draw. p = where the flame stands (the wick) */
export const Flames: React.FC<{ t: number; list: FlameAt[]; max?: number }> = ({ t, list, max }) => {
  const n = max ?? Math.max(1, list.length);
  const g = useMemo(() => { const q = new THREE.InstancedBufferGeometry(); q.setAttribute("position", FQUAD().p); q.setIndex(FQUAD().ix); for (const k of ["iP", "iA", "iW"]) q.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); return q; }, [n]);
  useEffect(() => () => g.dispose(), [g]);
  const m = FLAMEM(); m.uniforms.uT.value = t;
  useLayoutEffect(() => {
    list.slice(0, n).forEach((f, i) => { g.attributes.iP.setXYZ(i, ...f.p); g.attributes.iA.setXYZ(i, f.s ?? 1, f.k ?? 1, f.seed ?? hash(i * 3.7)); g.attributes.iW.setXYZ(i, ...(f.wind ?? ([0, 0, 0] as V3))); });
    for (const k of ["iP", "iA", "iW"]) g.attributes[k].needsUpdate = true; g.instanceCount = Math.min(n, list.length);
  });
  return <mesh geometry={g} material={m} frustumCulled={false} renderOrder={6} />;
};
/** one flame. s = 1 is a match flame (0.17 m), a candle is about 0.5. `wind` leans it (x and z about -1..1), `k` 0..1 = catching or dying */
export const Flame: React.FC<{ t: number; at: V3; s?: number; wind?: V3; k?: number; seed?: number }> = ({ t, at, s = 1, wind, k = 1, seed = 0.3 }) => k <= 0.01 ? null : <Flames t={t} list={[{ p: at, s, wind, k, seed }]} />;

const SPARK = new THREE.IcosahedronGeometry(1, 0), sparkM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 1.25, 0.25), toneMapped: false });
/** little stretched glowing bits. f(i) gives place, velocity (for the stretch) and size */
const Bits: React.FC<{ n: number; f: (i: number) => { p: V3; v: V3; s: number } }> = ({ n, f }) => {
  const g = useMemo(() => { const m = new THREE.InstancedMesh(SPARK, sparkM, n); m.frustumCulled = false; return m; }, [n]);
  useLayoutEffect(() => { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), d = V(), up = V(0, 1, 0); for (let i = 0; i < n; i++) { const b = f(i), l = Math.hypot(...b.v); q.setFromUnitVectors(up, l > 1e-4 ? d.set(...b.v).multiplyScalar(1 / l) : up); m.compose(V(...b.p), q, V(b.s, b.s * (1 + l * 1.6), b.s)); g.setMatrixAt(i, m); } g.instanceMatrix.needsUpdate = true; });
  return <primitive object={g} />;
};
const POOL = lazy(() => new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: "varying vec2 vU; void main(){ vU=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }", fragmentShader: "varying vec2 vU; uniform float uK; void main(){ float r=length(vU); float g=exp(-r*r*5.5)+0.25*exp(-r*r*1.8); gl_FragColor=vec4(vec3(1.0,0.36,0.08)*g*smoothstep(1.0,0.55,r)*uK,1.0); }" }));
const QUAD2 = new THREE.PlaneGeometry(2, 2);
const AIR = lazy(() => new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, vertexShader: "varying vec2 vU; void main(){ vU=position.xy; vec4 mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0); mv.xy+=position.xy*length(modelMatrix[0].xyz); gl_Position=projectionMatrix*mv; }", fragmentShader: "varying vec2 vU; uniform float uK; void main(){ float r=length(vU); float g=exp(-r*r*9.0)*0.15+exp(-r*r*3.0)*0.12; gl_FragColor=vec4(vec3(1.0,0.42,0.12)*g*smoothstep(1.0,0.5,r)*uK,1.0); }" }));
/** the warm pool of light round a flame: glow in the air, light on the ground at height `ground`, sparks drifting up */
export const Halo: React.FC<{ t: number; at: V3; k: number; ground?: number; r?: number; sparks?: number; seed?: number }> = ({ t, at, k, ground, r = 1, sparks = 14, seed = 0 }) => {
  const [pm, am] = useMemo(() => [POOL().clone(), AIR().clone()], []); const f = k * (0.93 + 0.07 * wobble(t, 7, seed + 4)); pm.uniforms.uK.value = 0.5 * f; am.uniforms.uK.value = f;
  if (k <= 0.01) return null;
  return <>
    <mesh geometry={QUAD2} material={am} position={at} scale={1.15 * r} renderOrder={5} frustumCulled={false} />
    {ground !== undefined && <mesh geometry={QUAD2} material={pm} position={[at[0], ground + 0.012, at[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={1.7 * r} renderOrder={1} />}
    {sparks > 0 && <Bits n={sparks} f={(i) => { const life = 1.6 + 1.5 * hash(i + seed), a = t / life + hash(i * 3.1 + seed), u = a - Math.floor(a), q = Math.floor(a) * 7.3 + i, w = 0.06 + 0.3 * u; return { p: [at[0] + r * w * (wobble(t, 0.8, q) + 0.7 * (hash(q) - 0.5)), at[1] + r * (0.05 + 0.95 * u * (0.6 + 0.6 * hash(q * 1.7))), at[2] + r * w * wobble(t, 0.7, q + 40)], v: [0.1 * wobble(t, 2, q), 0.35, 0], s: 0.0055 * r * k * Math.sin(Math.PI * Math.min(1, u * 1.02)) * (0.5 + hash(q * 2.9)) }; }} />}
  </>;
};
const SMOKE = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
/** a curl of smoke. a = seconds since the flame died */
export const Wisp: React.FC<{ a: number; at: V3; h?: number; life?: number; seed?: number }> = ({ a, at, h = 0.45, life = 2.4, seed = 0 }) => {
  if (a <= 0 || a > life) return null;
  const top = h * (1 - (1 - clamp01(a / (life * 0.8))) ** 2), low = h * 0.85 * S1(a, life * 0.35, life), o = 0.42 * S1(a, 0, 0.12) * (1 - S1(a, life * 0.55, life)), c = C("#c3cbe8");
  const pts = Array.from({ length: 22 }, (_, i) => { const y = lerp(low, top, i / 21), q = y / h; return V(at[0] + 0.05 * h * 2.2 * q * Math.sin(q * 9 - a * 3.4 + seed), at[1] + y, at[2] + 0.04 * h * 2.2 * q * Math.cos(q * 7 - a * 2.7 + seed)); });
  return <Dyn g={tubeG(pts, (u) => 0.0045 + 0.019 * u, 7, () => c, (u) => o * (1 - u) * Math.min(1, u * 8 + 0.5))} m={SMOKE} cast={false} order={7} />;
};

/* ================================================= THE MATCH ================================================= */
const ML = 0.3, M0 = -0.06; // it is held at its own origin, 6 cm from the end
const WOOD = C("#e9c990"), WOOD2 = C("#cfa468"), SCORCH = C("#5b3317"), COAL = C("#17110f"), HOT = new THREE.Color(2.6, 0.75, 0.12);
const mFront = (burn: number) => M0 + ML - 0.018 - burn * (ML - 0.018 + M0 - 0.012);
/** where the flame stands, in world space (`rot` = Euler XYZ). Good for the light, the Halo, and touching things */
export const matchTip = (at: V3, rot: V3 = [0, 0, 0], burn = 0, s = 1): V3 => arr(V(0, mFront(burn) * s, 0).applyEuler(new THREE.Euler(...rot)).add(V(...at)));
const matM = softMat({ soft: 0.1, rim: 0.05 }), hotM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
/** `lit` 0..1 the flame, `burn` 0..1 how much is gone, `strike` = seconds since it was struck, `out` = seconds since it went out */
export const Match: React.FC<{ t?: number; at?: V3; rot?: V3; burn?: number; lit?: number; flame?: number; s?: number; strike?: number; out?: number; wind?: V3 }> = ({ t = 0, at = [0, 0, 0], rot = [0, 0, 0], burn = 0, lit = 0, flame = 1, s = 1, strike, out, wind }) => {
  const f = mFront(burn), st = strike ?? 99, used = burn > 0.004 || (strike !== undefined && st > 0.02) || lit > 0.05 || out !== undefined;
  const char = 0.026 + Math.min(0.045, burn * 0.13), curl = burn > 0 ? 2.1 * S1(burn, 0, 0.4) : 0, ember = Math.max(lit, out !== undefined ? 1 - S1(out, 0, 0.9) : 0), flare = st < 0 ? 0 : hit(st, 0.55);
  const stick = Array.from({ length: 8 }, (_, i) => V(0, lerp(M0, f, i / 7), 0));
  const coal: THREE.Vector3[] = []; { const p = V(0, f, 0); let a = 0; for (let i = 0; i <= 10; i++) { coal.push(p.clone()); a += (curl / 10) * (0.5 + i / 10); p.x += Math.sin(a) * (char / 10); p.y += Math.cos(a) * (char / 10); p.z += 0.15 * Math.sin(a * 1.4) * (char / 10); } }
  const end = coal[10];
  return (
    <group position={at} rotation={rot} scale={s}>
      <Dyn g={tubeG(stick, () => 0.0105, 4, (u) => { const d = (1 - u) * (f - M0); return used ? mixC(mixC(COAL, SCORCH, d / 0.02), WOOD, (d - 0.012) / 0.05) : mixC(WOOD2, WOOD, 0.4 + 0.6 * u); })} m={matM.m} />
      {used ? <>
        <Dyn g={tubeG(coal, (u) => (burn > 0.02 ? 0.0088 - 0.0035 * u : 0.0105) * (1 + 0.12 * Math.sin(u * 23)), 6, () => COAL)} m={matM.m} />
        <mesh geometry={BALL} material={coalM} position={end} scale={burn > 0.02 ? 0.0115 : [0.016, 0.021, 0.016]} castShadow />
        {ember > 0.02 && <Dyn g={tubeG([V(0, f - 0.004, 0), V(0, f + 0.003, 0)], () => 0.0112, 6, () => mixC(COAL, HOT, ember * (0.75 + 0.25 * wobble(t, 9, 5))))} m={hotM} cast={false} />}
      </> : <mesh geometry={BALL} material={redM} position={[0, f + 0.012, 0]} scale={[0.0185, 0.026, 0.0185]} castShadow />}
      <Flame t={t} at={[0, f - 0.004, 0]} s={(0.95 + 1.5 * flare) * (0.55 + 0.45 * flame)} k={lit * flame} wind={wind} />
      {st > 0 && st < 0.16 && <mesh geometry={BALL} material={sparkM} position={[0, f, 0]} scale={0.05 * (1 - st / 0.16)} />}
      {st > 0 && st < 0.75 && <Bits n={30} f={(i) => { const a = Math.max(0, st - 0.05 * hash(i * 5)), q = hash(i) * 6.28, e = 0.9 + 1.6 * hash(i * 2.7), vx = e * Math.cos(q), vz = e * Math.sin(q), vy = 0.6 + 1.7 * hash(i * 9), L = 0.3 + 0.45 * hash(i * 3.3); return { p: [vx * a * 0.55, f + vy * a * 0.6 - 2.4 * a * a, vz * a * 0.55], v: [vx, vy - 4.8 * a, vz], s: a <= 0 ? 0 : 0.0065 * Math.max(0, 1 - a / L) }; }} />}
      {out !== undefined && <Wisp a={out} at={[0, f + 0.01, 0]} />}
    </group>
  );
};
const redM = std("#d23c31", 0.75), coalM = std("#191210", 0.95);

/* ================================================= THE CUPCAKE ================================================= */
const CUPH = 0.152; // the flame stands this high above the bottom of the cup (s = 1)
const cupG = lazy(() => {
  const wrap = new THREE.CylinderGeometry(0.047, 0.034, 0.046, 64, 1, true).toNonIndexed(), p = wrap.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + 0.045 * Math.cos(a * 16); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } wrap.computeVertexNormals();
  const l = [put(tint(wrap, "#6f7ef0"), [0, 0.024, 0]), put(tint(new THREE.CylinderGeometry(0.034, 0.034, 0.003, 24), "#5fb8a8"), [0, 0.002, 0]), put(tint(BALL, "#8b5a34"), [0, 0.046, 0], [0.0455, 0.014, 0.0455])];
  const w = tint(wrap, "#ffffff"), wp = w.attributes.position, wc = w.attributes.color; for (let i = 0; i < wp.count; i++) { const a = Math.atan2(wp.getX(i), wp.getZ(i)), c = Math.cos(a * 16) > 0 ? C("#f6ead4") : C("#74cdbd"); wc.setXYZ(i, c.r, c.g, c.b); } l[0] = put(w, [0, 0.024, 0]);
  // frosting: one fat rope wound into a peak
  const pts = Array.from({ length: 110 }, (_, i) => { const u = i / 109, a = u * 6.28 * 3.15, r = 0.036 * (1 - u) ** 0.8; return V(r * Math.cos(a), 0.055 + 0.052 * u, r * Math.sin(a)); });
  l.push(tubeG(pts, (u) => 0.0165 * (1 - 0.62 * u), 9, (u, a) => mixC(C("#f1e3e6"), C("#f6bfd2"), 0.5 + 0.5 * Math.cos(a * 2 + u * 9))));
  const SP = ["#59c8ff", "#ffe07a", "#8ee6a0", "#c79bff", "#ff8fb4"], cap = new THREE.CapsuleGeometry(0.0021, 0.0075, 3, 6);
  for (let i = 0; i < 26; i++) { const u = hash(i * 3.1) * 0.75, a = i * 2.4, r = (0.036 * (1 - u) ** 0.8 + 0.0165 * (1 - 0.62 * u) * 0.86) * 0.99; l.push(put(tint(cap, SP[i % 5]), [r * Math.cos(a), 0.0605 + 0.052 * u, r * Math.sin(a)], 1, [hash(i) * 3, hash(i * 7) * 3, hash(i * 5) * 3])); }
  const stick = Array.from({ length: 14 }, (_, i) => V(0, 0.098 + 0.038 * (i / 13), 0)), ca = C("#fdf6e6"), cb = C("#62cdf2");
  l.push(tubeG(stick, () => 0.0062, 16, (u, a) => (Math.sin(a - u * 11) > 0.1 ? cb : ca)), put(tint(BALL, "#fbeecb"), [0, 0.136, 0], [0.0066, 0.004, 0.0066]));
  l.push(tubeG([V(0, 0.137, 0), V(0.0006, 0.144, 0), V(0.0022, CUPH, 0)], () => 0.0014, 5, (u) => (u > 0.6 ? C("#241a17") : C("#d9cdb4"))));
  return flatten(l);
});
/** the birthday cupcake, one candle. `at` = bottom of the paper cup. `out` = seconds since the candle went out */
export const Cupcake: React.FC<{ t?: number; at: V3; lit: number; flame?: number; s?: number; ry?: number; rx?: number; rz?: number; wind?: V3; out?: number }> = ({ t = 0, at, lit, flame = 1, s = 1, ry = 0, rx = 0, rz = 0, wind, out }) => {
  const m = useSoft({ soft: 0.25, rim: 0.08 }, t, [at[0], at[1] + (CUPH + 0.03) * s, at[2]], 1.1 * lit * flame); m.u.uFlK.value *= 0.55;
  return <group position={at} rotation={[rx, ry, rz]} scale={s}><mesh geometry={cupG()} material={m.m} castShadow />
    {lit > 0.03 && <Dyn g={tubeG([V(0.0016, CUPH - 0.004, 0), V(0.0022, CUPH, 0)], () => 0.0017, 5, () => mixC(COAL, HOT, lit))} m={hotM} cast={false} />}
    <Flame t={t} at={[0.0016, CUPH - 0.006, 0]} s={0.44} k={lit * flame} wind={wind} seed={0.71} />
    {out !== undefined && <Wisp a={out} at={[0.002, CUPH, 0]} h={0.3} />}
  </group>;
};

/* ================================================= THE BABY MOTH ================================================= */
/* moth space: feet at y = 0, about 0.5 m to the crown, looking along +z */
const EASE = (x: number) => { const k = clamp01(x); return k * k * (3 - 2 * k); };
/** middle of the bottom of the cupcake in moth space. hold 0 = hugged to the tummy, 1 = held up over the head */
const cupL = (hold: number, inhale = 0): V3 => { const h = clamp01(hold), q = EASE(h), i = EASE(inhale); return [0, lerp(0.034, 0.472, q) - 0.015 * i, lerp(0.168, 0.165, q) + 0.115 * Math.sin(Math.PI * q) + 0.1 * i]; };
/** where to put <Cupcake at> so that it sits in the moth's hands (Cupcake s = moth s) */
export const cupAt = (at: V3, ry = 0, s = 1, hold = 0, inhale = 0): V3 => place(cupL(hold, inhale), at, ry, s);
/** middle of the candle flame, for a light or a Halo */
export const cupFlameAt = (at: V3, ry = 0, s = 1, hold = 0, inhale = 0): V3 => { const c = cupL(hold, inhale); return place([c[0], c[1] + CUPH + 0.03, c[2]], at, ry, s); };
/** its mouth, in world space: for the puff of air */
export const mothMouth = (at: V3, ry = 0, s = 1, inhale = 0): V3 => place([0, lerp(0.245, 0.35, clamp01(inhale)), lerp(0.175, 0.24, clamp01(inhale))], at, ry, s);

const smax = (a: number, b: number, k: number) => { const h = clamp01(0.5 + (0.5 * (a - b)) / k); return b + (a - b) * h + k * h * (1 - h); };
const dirE = (s: number, i: number) => V(s * lerp(0.5, 0.44, i), lerp(0.05, 0.6, i), lerp(0.87, 0.8, i)).normalize();
const dirM = (i: number) => V(0, lerp(-0.37, -0.04, i), 0.9).normalize();
/** the head: a wide soft ball; `i` blows the two cheeks up like balloons, `j` makes them wobble */
const headS = (i: number, j = 0): Surf => {
  const R = lerp(0.099, 0.2, i) * (1 + 0.03 * j), cx = lerp(0.066, 0.17, i), cy = lerp(-0.052, -0.02, i) - 0.01 * j, cz = lerp(0.036, 0.055, i), cc = cx * cx + cy * cy + cz * cz - R * R, K = lerp(0.03, 0.022, i), md = dirM(i), pk = 0.012 + 0.052 * i;
  return (d, o) => {
    let r = 1 / Math.sqrt((d.x / 0.182) ** 2 + (d.y / 0.154) ** 2 + (d.z / 0.158) ** 2);
    const f = (x: number) => { const b = d.x * x + d.y * cy + d.z * cz, q = b * b - cc; return q <= 0 ? 0 : b + Math.sqrt(q); };
    r = smax(r, f(cx), K); r = smax(r, f(-cx), K); const a2 = 2 - 2 * d.dot(md); r += pk * Math.exp(-a2 / 0.035);
    return o.copy(d).multiplyScalar(r);
  };
};
const CREAM = C("#efe2cb"), CREAM2 = C("#fbf3e2"), ROOTC = C("#c3a47c"), TOAST = C("#cfa877"), TOAST2 = C("#e9cfa6"), RUFF = C("#fff8ea");
const lob = (d: THREE.Vector3, x: number, y: number, z: number, p: number) => Math.max(0, (d.x * x + d.y * y + d.z * z) / Math.hypot(x, y, z)) ** p;
const toasted = (d: THREE.Vector3) => clamp01(1.25 * S1(d.y * 0.9 - d.z * 0.55 + 0.12 * Math.sin(d.x * 9), 0.12, 0.95));
const blushH = (d: THREE.Vector3) => clamp01(1.2 * lob(d, 0.86, -0.34, 0.62, 16) + 1.2 * lob(d, -0.86, -0.34, 0.62, 16));
const headCol = (d: THREE.Vector3) => mixC(mixC(C("#e4d8c2"), C("#cba878"), toasted(d)), C("#f0a292"), 0.75 * blushH(d));
const HEADF: FurO = {
  n: 7200, w: 0.0027, mess: 0.75, seed: 1, blush: blushH,
  len: (d, r) => (0.021 + 0.013 * r) * lerp(1, 1.75, S1(-d.z * 0.7 + 0.35 * Math.abs(d.x) + 0.5 * d.y, 0, 0.8)), lift: (_, r) => 0.38 + 0.75 * r,
  flow: (d, o) => { o.copy(d); o.z -= 0.92; o.y += 0.12; o.normalize(); o.y -= 0.42; }, // away from the middle of the face, and a little down
  col: (d, r) => { const k = toasted(d), b = 0.62 * blushH(d); return [mixC(mixC(ROOTC, C("#a67c50"), k), C("#d98a78"), b), mixC(mixC(mixC(CREAM, CREAM2, r), mixC(TOAST, TOAST2, r), 0.85 * k), C("#ffb9a6"), b)]; },
};
const eyeMask = (i: number) => { const e = [dirE(-1, i), dirE(1, i)], m = dirM(i), q = V(); return (d: THREE.Vector3, f: THREE.Vector3) => { let k = 1; for (const x of e) { const a = d.distanceTo(x); if (a < 0.75) { k = Math.min(k, S1(a, 0.31, 0.6)); f.addScaledVector(q.copy(d).sub(x), 1.5 * (1 - a / 0.75)); } } const a = Math.hypot((d.x - m.x) * 0.72, d.y - m.y); if (d.z > 0) k = Math.min(k, S1(a, 0.05, 0.3)); return k; }; };
const mothBodyS: Surf = (d, o) => { const r = 1 / Math.sqrt((d.x / 0.133) ** 2 + (d.y / 0.108) ** 2 + (d.z / 0.12) ** 2); return o.copy(d).multiplyScalar(r * (1 + 0.07 * lob(d, 0, -0.35, 1, 3))); };
const withBlush = (g: THREE.BufferGeometry, f: (d: THREE.Vector3) => number) => { const p = g.attributes.position, a = new Float32Array(p.count * 3), d = V(); for (let i = 0; i < p.count; i++) a[i * 3 + 2] = f(d.fromBufferAttribute(p, i).normalize()); g.setAttribute("aS", new THREE.BufferAttribute(a, 3)); return g; };
const MG = lazy(() => {
  const S = headS(0), skin = withBlush(sculpt(60, 42, S, headCol), blushH), dirs: THREE.Vector3[] = [], p = skin.attributes.position; for (let i = 0; i < p.count; i++) dirs.push(V().fromBufferAttribute(p, i).normalize());
  const body = new Fur({ n: 3000, w: 0.0029, seed: 5, mess: 0.7, len: (d, r) => 0.025 + 0.016 * r + 0.012 * Math.max(0, -d.y), lift: (_, r) => 0.35 + 0.7 * r, flow: (d, o) => o.set(d.x * 0.5, -0.9, d.z * 0.35), col: (d, r) => { const k = clamp01(0.75 - 1.3 * d.z); return [mixC(ROOTC, C("#a67c50"), k), mixC(mixC(CREAM, CREAM2, r), TOAST2, 0.75 * k)]; } }).fill(mothBodyS);
  // the big soft collar every moth has: three rows of long hair
  const ruff = new Fur({ n: 1700, w: 0.0036, seed: 9, mess: 0.55, band: [-0.75, 0.5], len: (d, r) => 0.052 + 0.024 * r + 0.012 * Math.max(0, d.z), lift: (d, r) => 0.55 + 0.6 * r + 0.3 * Math.max(0, d.y), flow: (d, o) => o.set(d.x * 0.6, -0.75, d.z * 0.6), col: (d, r) => [mixC(ROOTC, C("#b48a5c"), clamp01(-d.z)), mixC(CREAM2, RUFF, r)] }).fill(ellS(0.108, 0.058, 0.098));
  return { skin, dirs, head: new Fur(HEADF).fill(S, [0, 0, 0], eyeMask(0)), body, bodyS: sculpt(32, 22, mothBodyS, (d) => mixC(C("#e2d5bd"), C("#cba878"), clamp01(0.6 - d.z))), ruff };
});
const wingG = lazy(() => {
  const L = 0.225, S: Surf = (d, o) => { const u = clamp01((1 - d.y) / 2), h = Math.hypot(d.x, d.z) || 1, w = 0.074 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.1)) ** 0.62 * (1 + 0.075 * Math.cos(u * 34) * S1(u, 0.35, 0.8)); return o.set(w * (d.x / h) * Math.min(1, h * 1.7) + 0.022 * u * u, -L * u + 0.008, 0.0085 * d.z); };
  const g = sculpt(68, 54, S, (d, p) => { const u = clamp01((1 - d.y) / 2), e = Math.hypot((p.x - 0.018) / 0.026, (p.y + 0.142) / 0.03); let c = mixC(C("#eedcbc"), C("#c98f7c"), 0.75 * S1(u, 0.62, 1)); c = mixC(c, C("#a9745f"), 0.85 * Math.exp(-(((u - 0.34 - 0.02 * Math.sin(p.x * 110)) / 0.028) ** 2))); c = mixC(c, C("#a9745f"), 0.8 * Math.exp(-(((u - 0.87) / 0.022) ** 2))); if (e < 1.35) c = mixC(C("#f7ead0"), c, S1(e, 1.1, 1.35)); if (e < 1) c = mixC(C("#7a4a56"), C("#f7ead0"), S1(e, 0.85, 1)); if (e < 0.42) c = mixC(C("#8fb4ff"), C("#7a4a56"), S1(e, 0.3, 0.42)); return c; });
  const f = new Fur({ n: 420, w: 0.0026, seed: 21, mess: 0.5, len: (d, r) => (d.y > 0.45 ? 0.03 + 0.02 * r : Math.abs(d.x) > 0.8 || d.y < -0.85 ? 0.012 + 0.008 * r : 0), lift: (_, r) => 0.5 + 0.6 * r, flow: (d, o) => o.set(d.x * 0.7, -1, 0), col: (_, r) => [ROOTC, mixC(CREAM, CREAM2, r)] }).fill(S);
  return { g, f: f.g };
});
const CROWNT = lazy(() => { // party paper: slanting stripes and a row of stars
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const x = c.getContext("2d")!; x.fillStyle = "#4fc4d6"; x.fillRect(0, 0, 1024, 512); const star = (X: number, Y: number, r: number, sx: number, col: string) => { x.save(); x.translate(X, Y); x.scale(sx, 1); x.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.2832 - 1.5708, q = k % 2 ? r * 0.46 : r; x.lineTo(q * Math.cos(a), q * Math.sin(a)); } x.closePath(); x.fillStyle = col; x.fill(); x.restore(); };
  const N = 9; for (let k = 0; k < N; k++) { x.beginPath(); const X = (k / N) * 1024, w = 1024 / N / 2, q = 1024 / N * 2; x.moveTo(X, 512); x.lineTo(X + w, 512); x.lineTo(X + w + q, 0); x.lineTo(X + q, 0); x.closePath(); x.fillStyle = "#fbf1de"; x.fill(); x.save(); x.translate(-1024, 0); x.fill(); x.restore(); }
  for (let k = 0; k < 9; k++) star(((k + 0.26) / 9) * 1024 + 26, 448, 25, 0.8, "#f58fb8");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide });
});
const HATH = 0.25, HATR = 0.112;
const hatParts = lazy(() => {
  const cone = new THREE.CylinderGeometry(0.004, HATR, HATH, 48, 6, true).translate(0, HATH / 2, 0), frill: THREE.BufferGeometry[] = [], k = new THREE.ConeGeometry(0.014, 0.034, 4);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832; frill.push(put(tint(k, i % 2 ? "#f9b7d3" : "#fdf3e2"), [HATR * 1.03 * Math.cos(a), 0.0, HATR * 1.03 * Math.sin(a)], [1, 1, 0.5], [0, -a, -2.0])); }
  const pom = new Fur({ n: 520, w: 0.003, seed: 33, mess: 0.4, len: (_, r) => 0.026 + 0.01 * r, lift: () => 2.4, flow: (_, o) => o.set(0, -0.6, 0), col: (_, r) => [C("#d9719f"), mixC(C("#ffb3d2"), C("#ffd9e8"), r)] }).fill(ellS(0.01, 0.01, 0.01));
  return { cone, frill: flatten(frill), pom: pom.g };
});
/** the paper party hat on its own (for the ground, a flying one, or anybody else's head). Its rim is at y = 0 */
export const PartyHat: React.FC<{ m?: { m: THREE.Material; h: THREE.Material }; s?: number }> = ({ m, s = 1 }) => { const h = hatParts(), q = m ?? matM; return <group scale={s}><mesh geometry={h.cone} material={CROWNT()} castShadow /><mesh geometry={h.frill} material={q.m} /><mesh geometry={h.pom} material={q.h} position={[0, HATH + 0.006, 0]} /></group>; };

const tearM = new THREE.MeshPhysicalMaterial({ color: "#cfe6ff", roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.78, emissive: "#8fc0ff", emissiveIntensity: 0.32 });
const COCOA = C("#8d6350"), COCOA2 = C("#6d483b"), ANT = C("#a87c58"), ANT2 = C("#f3e3c4");
/** a feathery antenna as one little mesh: stem plus two rows of barbs. a = lean outwards, c = curl, f = lean forwards */
const antG = (s: number, a: number, c: number, f: number, q: number) => {
  const n = 20, L = 0.205, pts: THREE.Vector3[] = [], p = V(); let th = a;
  for (let i = 0; i <= n; i++) { pts.push(p.clone()); const u = i / n; th += (c * (0.35 + 1.3 * u)) / n; const ff = f * Math.min(1, u * 1.6) + q * u * u; p.x += (s * Math.sin(th) * L) / n; p.y += (Math.cos(th) * Math.cos(ff) * L) / n; p.z += (Math.sin(ff) * L) / n; }
  const P: number[] = [], N: number[] = [], K: number[] = [], t = V(), b = V(), v = V(), z = V(0, 0, 1);
  for (let i = 2; i <= n; i++) { const u = i / n, l = 0.05 * Math.sin(Math.PI * (u * 0.82 + 0.1)) ** 0.75 * (u > 0.97 ? 0.7 : 1); t.copy(pts[i]).sub(pts[i - 1]).normalize(); b.crossVectors(z, t).normalize();
    for (const e of [-1, 1]) { v.copy(b).multiplyScalar(e).addScaledVector(t, 0.62).normalize(); const o = pts[i], w = 0.0042, m = V().copy(o).addScaledVector(v, l * 0.55), tp = V().copy(o).addScaledVector(v, l).addScaledVector(t, 0.007); m.z += 0.004; tp.z += 0.009; const quad = [V().copy(o).addScaledVector(t, -w * 0.8), V().copy(o).addScaledVector(t, w * 0.8), V().copy(m).addScaledVector(t, w), V().copy(m).addScaledVector(t, -w)], cm = mixC(ANT, ANT2, 0.55);
      const tri = (x: THREE.Vector3[], ks: THREE.Color[]) => x.forEach((h, j) => { P.push(h.x, h.y, h.z); N.push(v.x * 0.4, 0.25, 0.85); K.push(ks[j].r, ks[j].g, ks[j].b); }); tri([quad[0], quad[1], quad[2]], [ANT, ANT, cm]); tri([quad[0], quad[2], quad[3]], [ANT, cm, cm]); tri([quad[3], quad[2], tp], [cm, cm, ANT2]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3));
  const st = tubeG(pts, (u) => 0.0055 * (1 - 0.65 * u), 6, (u) => mixC(COCOA, ANT, u)); return { g, st };
};
export type MothProps = { t: number; at: V3; ry?: number; look?: [number, number]; sob?: number; shiver?: number; blink?: number; open?: number; smile?: number; awe?: number; hold?: number; inhale?: number; blow?: number; hat?: number; s?: number; /** 0..1 how brightly its own flame lights it and shines in its eyes */ glow?: number; glowAt?: V3; /** draws the cupcake in its hands: the candle's flame 0..1 */ cup?: number; cupOut?: number; /** arms up in the air, 0..1 (only without `hold`) */ up?: number; tilt?: number; hop?: number; flutter?: number; wind?: V3 };
/** The baby moth. sob, shiver, awe, inhale, blow, glow, hold: 0..1. smile -1..1. blink: leave out for automatic blinks */
export const Moth: React.FC<MothProps> = ({ t, at, ry = 0, look = [0, 0], sob = 0, shiver = 0, blink, open = 0, smile = 0, awe = 0, hold, inhale = 0, blow = 0, hat = 1, s = 1, glow, glowAt, cup, cupOut, up = 0, tilt = 0, hop = 0, flutter = 0, wind = [0, 0, 0] }) => {
  const G = MG(), out = EASE(blow), i = EASE(inhale) * (1 - out), full = S1(i, 0.55, 1), pf = jolt(blow, 0.16, 0.85), suck = clamp01(inhale) * (1 - out), gl = glow ?? cup ?? 0;
  const h = hold ?? 0, m = useSoft({ hair: true, soft: 0.35, rim: 0.16 }, t, glowAt ?? cupFlameAt(at, ry, s, h, i), gl), e = useMemo(() => eyeMat(0.9, "#7d3f1c", "#e6d0ab"), []), lidG = useMemo(() => halfC("#dcc19a"), []);
  // -- timing of the little body
  const sc = t / 0.74, sp = sc - Math.floor(sc), gasp = sob * (jolt(sp * 0.74, 0.06, 0.24) * 0.9 + 0.55 * jolt(sp * 0.74 - 0.17, 0.05, 0.2)), heave = sob * Math.sin(Math.PI * clamp01((sp - 0.45) / 0.55));
  const tr = shiver * (0.0032 * Math.sin(t * 71) + 0.0016 * Math.sin(t * 113 + 1)), strain = suck * S1(suck, 0.5, 1), jig = strain * Math.sin(t * 38) * 0.8 + 1.8 * pf * Math.sin(t * 60), br = Math.sin(t * 2.9);
  const tip = 0.02 * EASE(h) + 0.03 * i + 0.022 * awe * 0.4, bodyY = 0.128 + tip + 0.014 * gasp - 0.006 * heave + hop, bs: V3 = [1 + 0.012 * br - 0.03 * gasp + 0.03 * heave + 0.05 * i, 1 - 0.012 * br + 0.06 * gasp - 0.05 * heave + 0.06 * hop * 4, 1 + 0.012 * br + 0.05 * i];
  const lx = clamp01(Math.abs(look[0])) * Math.sign(look[0]), ly = clamp01(Math.abs(look[1])) * Math.sign(look[1]);
  const hp: V3 = [tr * 1.4 + 0.012 * tilt * -1, 0.328 + tip + 0.02 * gasp - 0.01 * heave + 0.035 * i + hop, 0.012 + 0.012 * sob + 0.05 * out - 0.03 * i], hr: V3 = [0.2 * sob * (1 - Math.max(0, ly)) - 0.3 * ly - 0.16 * EASE(h) + 0.06 * heave - 0.1 * gasp - 0.13 * i + 0.22 * out, 0.36 * lx + tr * 2, 0.035 * wobble(t, 0.5, 3) + tilt * 0.3 + tr * 4];
  m.u.uBl.value = clamp01(0.85 * full + 0.3 * sob + 0.12 * Math.max(0, smile)); m.u.uWind.value.set(wind[0] * 0.02 + tr * 2, wind[1] * 0.02 + 0.004 * gasp, wind[2] * 0.02 + 0.006 * suck - 0.012 * out);
  // -- the swelling head is rebuilt only while it swells
  const dyn = i > 0.002 || Math.abs(jig) > 0.02, D = useMemo(() => (dyn ? { f: new Fur({ ...HEADF, blush: (d) => clamp01(blushH(d) + 0.55 * lob(d, 0.9, 0, 0.4, 3) + 0.55 * lob(d, -0.9, 0, 0.4, 3)) }), g: withBlush(G.skin.clone(), (d) => clamp01(blushH(d) + 0.55 * lob(d, 0.9, 0, 0.4, 3) + 0.55 * lob(d, -0.9, 0, 0.4, 3))) } : null), [dyn]);
  useEffect(() => () => { D?.f.g.dispose(); D?.g.dispose(); }, [D]);
  const HS = headS(i, jig), pt = (d: THREE.Vector3) => { const p = V(), n = V(); surfN(HS, d, p, n); return { p, n }; };
  if (!D) m.u.uW.value = 1; else { D.f.fill(HS, [0, 0, 0], eyeMask(i), 1 + 0.5 * i); m.u.uW.value = 1 + 0.45 * i; const p = V(), n = V(), a = D.g.attributes.position, b = D.g.attributes.normal; G.dirs.forEach((d, k) => { surfN(HS, d, p, n); a.setXYZ(k, p.x, p.y, p.z); b.setXYZ(k, n.x, n.y, n.z); }); a.needsUpdate = b.needsUpdate = true; }
  // -- face
  const bl = Math.max(blink ?? (awe > 0.5 || i > 0.1 || blow > 0 ? 0 : blinkAt(t, 1.3)), 0.3 * gasp + 0.12 * heave), sadE = clamp01(sob + Math.max(0, -smile) * 0.6), happy = clamp01(smile) * (1 - sob), big = 1 + 0.1 * awe + 0.05 * suck * (1 - full) - 0.04 * full;
  e.u.uL.value.set(lx + 0.25 * lx * (1 - Math.abs(lx)), ly); e.u.uF.value = gl * (0.92 + 0.08 * wobble(t, 9, 8)); e.u.uT.value = t; e.u.uWet.value = clamp01(sob * 1.3 + 0.5 * awe); e.u.uAwe.value = awe; e.u.uLow.value = lerp(clamp01(0.66 * happy * (1 - awe) + 0.3 * full + 0.2 * sob), 0.66, bl); e.u.uP.value = 0.58 + 0.1 * awe - 0.12 * full;
  const eyes = [-1, 1].map((sd) => ({ sd, ...pt(dirE(sd, i)) })), mp = pt(dirM(i)), mz = mp.p.clone().addScaledVector(mp.n, 0.0035), mr = -Math.atan2(mp.n.y, mp.n.z) * 0.8;
  const o0 = clamp01(open), W0 = lerp(0.021, 0.034, clamp01(happy * 0.8 + o0 * 0.35)), O0 = o0 * 0.036, pu = clamp01(suck * 5) * (1 - out) + out * (1 - S1(blow, 0.9, 1) * 0.3), aw = awe * (1 - o0 * 0.6) * (1 - pu);
  const mw = lerp(lerp(lerp(W0, 0.0165, aw), 0.029 + 0.003 * Math.sin(t * 9), sob * (1 - pu)), lerp(0.019, 0.0115, full * (1 - out)), clamp01(pu)), mo = lerp(lerp(lerp(O0, 0.024, aw), 0.013 + 0.017 * Math.max(gasp, o0) + 0.008 * heave, sob * (1 - pu)), lerp(0.03, 0.011, full * (1 - out)), clamp01(pu)), ms = lerp(lerp(smile, 0.1, aw), -1.15, sob) * (1 - clamp01(pu));
  // -- antennae: they droop when it is sad, stand up when it is amazed, get pulled along by the air
  const per = clamp01(0.45 + 0.55 * awe + 0.35 * happy - 0.6 * sob - 0.2 * shiver), wag = 0.05 * wobble(t, 1.1, 5) + 0.12 * shiver * Math.sin(t * 60) + 0.16 * ring(sp * 0.74, 5, 6) * sob;
  const ants = [-1, 1].map((sd) => ({ sd, p: pt(V(sd * 0.56, 0.68, 0.42).normalize()).p, a: antG(sd, lerp(1.2, 0.42, per) + wag * sd * 0.6 + 0.1 * wobble(t, 0.9, sd), lerp(2.0, 0.55, per) + wag, 0.25 + 1.15 * suck * (1 + 0.1 * Math.sin(t * 45)) - 1.35 * pf, 0.5 * suck) }));
  const fl = clamp01(flutter + 0.5 * awe * 0.6), wingA = 0.72 + 0.5 * awe + 0.35 * h + fl * 0.35 * Math.sin(t * 52) + 0.05 * shiver * Math.sin(t * 83) + 0.25 * i + 0.1 * gasp;
  // -- arms
  const cp = cupL(h, i), restH = (sd: number): V3 => lerpV(lerpV([sd * 0.05, 0.142 + bodyY - 0.128, 0.176], [sd * 0.06, 0.2 + bodyY - 0.128 + 0.012 * gasp, 0.19], sob * 0.9), [sd * 0.2, 0.4 + 0.02 * Math.sin(t * 13 + sd), 0.05], up);
  const hands = [-1, 1].map((sd) => (hold !== undefined ? ([cp[0] + sd * 0.052, cp[1] + 0.026, cp[2] + 0.004] as V3) : restH(sd))), hatL = hat <= 0 ? null : hat;
  const hatT: V3 = [-0.1 + 0.1 * shiver * Math.sin(t * 64) * 0.5 - 0.1 * gasp + 0.22 * suck * 0.6 - 0.42 * pf, 0.2, -0.2 - 0.05 * wobble(t, 0.8, 9) + 0.03 * shiver * Math.sin(t * 59) + 0.1 * ring(sp * 0.74, 4, 5) * sob];
  return (
    <>
      <group position={at} rotation={[0, ry, 0]} scale={s}>
        {[-1, 1].map((sd) => <mesh key={sd} geometry={footG()} material={m.m} position={[sd * 0.056, 0.0 + hop * 0.9, 0.035 - 0.012 * tip * 20]} rotation={[tip * 9, sd * 0.32, 0]} castShadow />)}
        {[-1, 1].map((sd) => <group key={`w${sd}`} position={[sd * 0.052, bodyY + 0.088, -0.083]} rotation={[0.28 + 0.12 * fl, sd * -0.35, sd * wingA]} scale={[sd, 1, 1]}><mesh geometry={wingG().g} material={m.m} castShadow /><mesh geometry={wingG().f} material={m.h} renderOrder={-1} /></group>)}
        <group position={[tr, bodyY, 0]} scale={bs}><mesh geometry={G.bodyS} material={m.m} castShadow /><mesh geometry={G.body.g} material={m.h} renderOrder={-1} /><mesh geometry={G.ruff.g} material={m.h} renderOrder={-1} position={[0, 0.066, 0.006]} rotation={[0.12, 0, 0]} /></group>
        {[-1, 1].map((sd, k) => { const a: V3 = [sd * 0.098 + tr, bodyY + 0.035, 0.066], b = hands[k], q: V3 = [lerp(a[0], b[0], 0.5) + sd * lerp(0.052, 0.235, hold !== undefined ? EASE(h) : up * 0.4), lerp(a[1], b[1], 0.5) - 0.022, lerp(a[2], b[2], 0.5) + (hold !== undefined ? 0.03 : 0.052)]; return <group key={`a${sd}`}><Arm a={a} m={q} b={b} r={0.0165} r2={0.0145} c={COCOA} mat={m.m} /><mesh geometry={mittG()} material={m.m} position={b} rotation={[0, 0, sd * (hold !== undefined ? 0.5 : 0.2)]} scale={[sd, 1, 1]} castShadow /></group>; })}
        <group position={hp} rotation={[hr[0], hr[1], hr[2], "YXZ"]}>
          <mesh geometry={D ? D.g : G.skin} material={m.m} castShadow frustumCulled={false} /><mesh geometry={D ? D.f.g : G.head.g} material={m.h} renderOrder={-1} frustumCulled={false} />
          {eyes.map(({ sd, p, n }) => { const c = p.clone().addScaledVector(n, -0.021 + 0.004 * full), ry1 = Math.atan2(n.x, n.z) * lerp(0.72, 0.5, i), rx1 = -Math.asin(n.y) * lerp(0.75, 0.22, i); c.z += 0.02 * full; const ls = 0.6 * sadE;
            return <group key={sd}>
              <Eye s={sd} p={arr(c)} rot={[rx1, ry1, 0]} r={[0.0585 * big, 0.067 * big, 0.044]} e={e} lidG={lidG} m={m.m} up={lerp(lerp(0.05 + 0.24 * sadE + 0.05 * full, 0, awe), 1, bl)} roll={-ls * 0.85} />
              <group position={arr(p)} rotation={[rx1, ry1, 0]}>
                <mesh geometry={browG()} material={m.h} position={[-sd * 0.012 * sadE, 0.073 * big + 0.012 * awe + 0.008 * sadE + 0.004 * gasp + 0.004 * full, 0.002 + 0.012 * full]} rotation={[-0.5, 0, sd * (-0.12 - 0.62 * sadE + 0.45 * full)]} scale={[sd, 1, 1]} />
                {sob > 0.05 && <mesh geometry={BALL} material={tearM} position={[0, -0.05 * big, 0.012]} scale={[0.034 * sob, 0.0085 * sob * (1 + 0.1 * Math.sin(t * 15)), 0.011]} />}
              </group>
            </group>; })}
          {sob > 0.15 && [-1, 1].flatMap((sd) => [0, 1].map((k) => { const u0 = t / 1.15 + k * 0.5 + (sd > 0 ? 0.27 : 0), u = u0 - Math.floor(u0), q = u * u * 0.85 + 0.15 * u, d = V(sd * lerp(0.6, 0.62, q), lerp(-0.4, -1.25, q), lerp(0.85, 0.55, q)).normalize(), { p, n } = pt(d), z = 0.0105 * sob * Math.min(1, u * 7) * (1 - S1(u, 0.86, 1)); p.addScaledVector(n, 0.008); return <mesh key={`t${sd}${k}`} geometry={BALL} material={tearM} position={arr(p)} rotation={[-0.35, 0, sd * 0.12]} scale={[z, z * (1.25 + 0.6 * u), z * 0.8]} />; }))}
          <group position={arr(mz)} rotation={[mr, 0, 0]}><Mouth w={mw} op={mo} sm={ms} wob={sob * Math.sin(t * 21)} lip={lerp(0.0024, 0.0052, clamp01(pu))} lipC={pu > 0.05 ? "#c97f72" : "#7d4a45"} m={m.m} /></group>
          {ants.map((a) => <group key={a.sd} position={arr(a.p)}><Dyn g={a.a.g} m={m.m} /><Dyn g={a.a.st} m={m.m} /></group>)}
          {hatL && <group position={[0.022, 0.095 + 0.03 * pf + 0.01 * i, -0.02]} rotation={hatT} scale={hatL}><PartyHat m={m} /></group>}
        </group>
      </group>
      {cup !== undefined && <Cupcake t={t} at={cupAt(at, ry, s, h, i)} ry={ry} s={s} lit={cup} wind={wind} out={cupOut} />}
    </>
  );
};
const footG = lazy(() => flatten([put(tint(BALL, COCOA), [0, 0.021, 0.004], [0.034, 0.023, 0.046]), ...[-1, 0, 1].map((k) => put(tint(BALL, COCOA2), [k * 0.018, 0.015, 0.044 - 0.006 * Math.abs(k)], [0.011, 0.012, 0.012]))]));
const mittG = lazy(() => flatten([put(tint(BALL, COCOA), [0, 0, 0], [0.0225, 0.025, 0.021]), put(tint(BALL, COCOA), [-0.017, 0.012, 0.01], [0.0095, 0.014, 0.0095], [0, 0, 0.5]), ...[0, 1].map((k) => put(tint(BALL, COCOA2), [0.013 - 0.013 * k, 0.018, 0.012], [0.0075, 0.009, 0.009]))]));
const browG = lazy(() => new Fur({ n: 150, w: 0.0026, seed: 41, mess: 0.45, len: (_, r) => 0.014 + 0.007 * r, lift: () => 0.55, flow: (d, o) => o.set(1, 0.35 - 0.3 * d.x, 0), col: (_, r) => [C("#8a5f40"), mixC(C("#a87950"), C("#c79868"), r)] }).fill(ellS(0.021, 0.0062, 0.006)).g);

/* ================================================= THE VILLAGERS ================================================= */
/** a nightcap that flops: a striped sock along a curve, with a pompom. sw = swing to the side */
const Cap: React.FC<{ r: number; h: number; sw?: number; flop?: number; c1: string; c2: string; m: THREE.Material; hm: THREE.Material; band?: string }> = ({ r, h, sw = 0, flop = 1, c1, c2, m, hm, band = "#f6ead4" }) => {
  const a = C(c1), b = C(c2), pts: THREE.Vector3[] = [], p = V(), n = 16; let th = 0.15;
  for (let i = 0; i <= n; i++) { pts.push(p.clone()); const u = i / n; th += (flop * 2.7 * S1(u, 0.15, 0.7)) / n * 1.3; const k = th + sw * u; p.x += (Math.sin(k) * h) / n; p.y += (Math.cos(k) * h) / n; p.z += (0.12 * h * u) / n; }
  const e = pts[n];
  return <><Dyn g={tubeG(pts, (u) => r * (1 - u) ** 0.62 * (1 - 0.1 * Math.sin(u * 40) * u) + 0.012, 18, (u) => (Math.floor(u * 9) % 2 ? a : b))} m={m} /><mesh geometry={bandG(band)} material={m} scale={[r * 1.04, r * 0.55, r * 1.04]} castShadow /><mesh geometry={puffG(band)} material={hm} position={[e.x, e.y, e.z]} scale={r * 0.36} castShadow /></>;
};
const memo = <T,>(f: (c: string) => T) => { const M = new Map<string, T>(); return (c: string) => { let v = M.get(c); if (!v) M.set(c, (v = f(c))); return v; }; };
const bandG = memo((c) => tint(new THREE.TorusGeometry(1, 0.17, 10, 40).rotateX(Math.PI / 2), c));
const puffG = memo((c) => new Fur({ n: 460, w: 0.075, seed: 51, mess: 0.5, len: (_, r) => 0.55 + 0.25 * r, lift: () => 2.2, flow: (_, o) => o.set(0, -0.7, 0), col: (_, r) => [C(c).multiplyScalar(0.7), mixC(C(c), C("#ffffff"), 0.3 * r)] }).fill(ellS(0.5, 0.5, 0.5)).g);
type Veg = { a: number; b: number; y: number; w: (y: number) => number; col: (d: THREE.Vector3, p: THREE.Vector3) => THREE.Color; bump?: (d: THREE.Vector3) => number; f: [number, number, number]; lid: string; limb: string; hand: string; shoe: string; iris: string; ex: (B: THREE.BufferGeometry, lo: boolean) => THREE.BufferGeometry[]; cap?: { p: V3; r: number; h: number; c1: string; c2: string; rot?: V3 }; mou?: boolean };
const leafB = (B: THREE.BufferGeometry, c: string, p: V3, s: V3 | number, r: V3) => put(tint(B, c), p, s, r);
const hem = (y: number, at: number) => 0.045 * S1(y, at + 0.03, at - 0.03);
const stripe = (x: number, a: string, b: string) => (Math.sin(x) > 0 ? C(a) : C(b));
/* a, b = half width and height; f = face height, eye spacing, eye size; night clothes are painted and slightly puffed out */
const VEG: Veg[] = [
  /* 0 pear in a nightshirt */ { a: 0.27, b: 0.36, y: 0.5, w: (y) => 1 - 0.45 * S1(y, -0.35, 0.75), bump: (d) => hem(d.y, -0.18), col: (d) => (d.y < -0.18 ? stripe(Math.atan2(d.x, d.z) * 13, "#f3ead9", "#6ea6e8") : mixC(C("#c5cf4c"), C("#e3d35a"), 0.5 + 0.7 * d.x)), f: [0.13, 0.068, 0.058], lid: "#b3bd42", limb: "#7f8a35", hand: "#c5cf4c", shoe: "#6ea6e8", iris: "#4d7a2a", cap: { p: [0, 0.315, -0.01], r: 0.118, h: 0.34, c1: "#5d93dd", c2: "#f3ead9", rot: [-0.12, 0, -0.12] }, ex: () => [] },
  /* 1 strawberry, sleeping mask pushed up */ { a: 0.27, b: 0.3, y: 0.47, w: (y) => 0.72 + 0.42 * S1(y, -1, 0.35) - 0.05 * S1(y, 0.6, 1), col: (d) => mixC(C("#e0384a"), C("#f0606a"), 0.4 * d.y + 0.3), f: [0.04, 0.082, 0.064], lid: "#cf3044", limb: "#8f2334", hand: "#e0384a", shoe: "#f3c1d8", iris: "#5b2f16",
    ex: (B, lo) => [...Array.from({ length: lo ? 0 : 60 }, (_, i) => { const y = 0.8 - 1.55 * ((i + 0.5) / 60), r = Math.sqrt(1 - y * y), q = i * 2.4, d = V(r * Math.cos(q), y, r * Math.sin(q)); if (d.z > 0.45 && Math.abs(d.x) < 0.62 && d.y > -0.35 && d.y < 0.55) return null; const w = VEG[1].w(y); return leafB(B, "#ffd98a", [0.272 * d.x * w, 0.302 * y, 0.272 * d.z * w], [0.007, 0.011, 0.006], [0, Math.atan2(d.x, d.z), 0]); }).filter((x): x is THREE.BufferGeometry => !!x), ...Array.from({ length: 7 }, (_, i) => leafB(B, i % 2 ? "#4f9d45" : "#66b356", [0.1 * Math.cos(i * 0.9), 0.292, 0.1 * Math.sin(i * 0.9)], [0.105, 0.012, 0.042], [0, -i * 0.9, -0.42])), leafB(B, "#4f9d45", [0, 0.33, 0], [0.015, 0.05, 0.015], [0, 0, 0.3]), leafB(B, "#b7a2f2", [0, 0.178, 0.222], [0.2, 0.048, 0.062], [-0.35, 0, 0]), leafB(B, "#5c4a9c", [-0.085, 0.186, 0.268], [0.05, 0.026, 0.02], [-0.35, -0.2, 0]), leafB(B, "#5c4a9c", [0.085, 0.186, 0.268], [0.05, 0.026, 0.02], [-0.35, 0.2, 0])] },
  /* 2 carrot in a pyjama top */ { a: 0.185, b: 0.45, y: 0.6, w: (y) => 0.55 + 0.52 * S1(y, -1, 0.5), bump: (d) => 0.05 * S1(d.y, -0.62, -0.56) * S1(d.y, -0.02, -0.08), col: (d) => (d.y < -0.04 && d.y > -0.6 ? (Math.abs(d.x) < 0.05 && d.z > 0 ? C("#f6ead4") : C("#3fa796")) : mixC(C("#f08a2c"), C("#dd6f1a"), Math.sin(d.y * 34) > 0.75 ? 0.8 : 0.1)), f: [0.17, 0.066, 0.056], lid: "#df7a20", limb: "#3a8f82", hand: "#f08a2c", shoe: "#f2d06a", iris: "#3a6fa8",
    ex: (B) => Array.from({ length: 9 }, (_, i) => leafB(B, i % 2 ? "#5fae4c" : "#3f8f42", [0.055 * Math.cos(i * 2.4), 0.53 + 0.04 * hash(i), 0.055 * Math.sin(i * 2.4)], [0.022, 0.13, 0.016], [0.5 * Math.sin(i * 2.4), 0, -0.55 * Math.cos(i * 2.4)])) },
  /* 3 mushroom in a long nightgown */ { a: 0.2, b: 0.31, y: 0.44, w: (y) => 1 + 0.34 * S1(y, 0.1, -0.9) - 0.12 * y, bump: (d) => hem(d.y, -0.1), col: (d) => (d.y < -0.1 ? mixC(C("#d9b8ee"), C("#f4e6f6"), d.y < -0.6 && d.y > -0.72 ? 1 : 0) : C("#eee0c8")), f: [0.045, 0.076, 0.06], lid: "#d9c7a8", limb: "#d9b8ee", hand: "#eee0c8", shoe: "#b98fd8", iris: "#6a4a2c",
    ex: (B) => [leafB(B, "#8f62d6", [0, 0.292, -0.03], [0.37, 0.2, 0.35], [-0.08, 0, 0]), leafB(B, "#f0e3cf", [0, 0.262, -0.03], [0.33, 0.055, 0.31], [-0.08, 0, 0]), ...([[0.0, 0.44, 0.14, 0.07], [0.2, 0.37, 0.16, 0.05], [-0.21, 0.36, 0.15, 0.058], [0.13, 0.45, -0.08, 0.05], [-0.13, 0.45, -0.05, 0.045], [0.31, 0.29, -0.03, 0.045], [-0.32, 0.29, -0.04, 0.045]] as number[][]).map((q) => leafB(B, "#f6ecd9", [q[0], q[1], q[2]], q[3], [0, 0, 0]))] },
  /* 4 broccoli with curlers and a dressing gown */ { a: 0.21, b: 0.33, y: 0.46, w: (y) => 1 - 0.1 * y, bump: (d) => hem(d.y, -0.12) + 0.03 * S1(Math.abs(d.x) - 0.12 - 0.5 * Math.max(0, d.y + 0.4), 0, 0.03) * S1(d.y, -0.12, -0.16), col: (d) => (d.y < -0.12 ? (d.z > 0 && Math.abs(d.x) < 0.1 + 0.5 * Math.max(0, d.y + 0.4) ? C("#f3e2c4") : d.y < -0.42 && d.y > -0.54 ? C("#c9536f") : C("#f0a7b4")) : C("#a9cf78")), f: [0.035, 0.075, 0.06], lid: "#93bb62", limb: "#f0a7b4", hand: "#a9cf78", shoe: "#c9536f", iris: "#33502a",
    ex: (B, lo) => [...Array.from({ length: 15 }, (_, i) => { const q = i * 2.4, r = 0.24 * Math.sqrt(i / 15), y = 0.37 - 1.9 * r * r; return leafB(B, i % 3 ? "#3f8b4a" : "#56a354", [r * Math.cos(q) * 1.15, y, r * Math.sin(q) - 0.02], 0.115 - 0.02 * hash(i), [0, 0, 0]); }), ...(lo ? [] : [[0, 0.45, 0.13, 0], [0.17, 0.4, 0.12, 0.5], [-0.17, 0.4, 0.12, -0.5], [0.24, 0.3, 0.1, 1.1], [-0.24, 0.3, 0.1, -1.1]].map((q) => put(tint(new THREE.CylinderGeometry(0.036, 0.036, 0.1, 14), "#ff9fc4"), [q[0], q[1], q[2]], 1, [0.3, 0, 1.57 - q[3] * 0.4])))] },
  /* 5 a small blueberry in a sleepsuit */ { a: 0.23, b: 0.215, y: 0.33, w: () => 1, bump: (d) => hem(d.y, -0.15), col: (d) => (d.y < -0.15 ? (Math.sin(d.x * 24) * Math.sin(d.y * 24 + 1) > 0.72 ? C("#fff6e0") : C("#f3cf5f")) : mixC(C("#5a6fd8"), C("#7f93ee"), 0.4 + 0.5 * d.y)), f: [0.045, 0.082, 0.07], lid: "#4d61c6", limb: "#f3cf5f", hand: "#f3cf5f", shoe: "#f3cf5f", iris: "#2f5e78",
    ex: (B) => [...Array.from({ length: 6 }, (_, i) => leafB(B, "#4458b8", [0.062 * Math.cos(i * 1.047), 0.222, 0.062 * Math.sin(i * 1.047)], [0.036, 0.03, 0.016], [0, -i * 1.047, 0.9])), leafB(B, "#36479c", [0, 0.205, 0], [0.055, 0.012, 0.055], [0, 0, 0])] },
  /* 6 granny turnip: shawl, glasses, bun */ { a: 0.27, b: 0.27, y: 0.42, w: (y) => 0.82 + 0.22 * S1(y, -1, 0.1), bump: (d) => 0.05 * S1(d.y, 0.0 - 0.32 * Math.abs(d.z > 0 ? 1 - Math.abs(d.x) : 0) + 0.02, -0.05 - 0.32 * Math.abs(d.z > 0 ? 1 - Math.abs(d.x) : 0)) * S1(d.y, -0.7, -0.62), col: (d) => { const e = -0.32 * (d.z > 0 ? 1 - Math.abs(d.x) : 0); return d.y < e && d.y > -0.66 ? stripe(d.y * 42 + Math.abs(d.x) * 16, "#58b8a8", "#8ad6c4") : mixC(C("#f0e6da"), C("#a85fb0"), S1(d.y + 0.15 * d.z * -1, 0.3, 0.85)); }, f: [0.055, 0.082, 0.052], lid: "#d8c8c0", limb: "#58b8a8", hand: "#f0e6da", shoe: "#8f6fd0", iris: "#5a6f8a",
    ex: (B, lo) => [...Array.from({ length: 5 }, (_, i) => leafB(B, "#6db45a", [0.02 * (i - 2), 0.31 + 0.02 * (i % 2), 0], [0.02, 0.09, 0.014], [0.1, 0, -0.32 * (i - 2)])), leafB(B, "#e4deea", [0, 0.265, -0.04], [0.09, 0.05, 0.08], [0, 0, 0]), ...(lo ? [] : [-1, 1].map((s) => put(tint(new THREE.TorusGeometry(0.066, 0.006, 6, 30), "#d9a93f"), [s * 0.083, 0.055, 0.292], 1, [0, s * 0.22, 0]))), ...(lo ? [] : [leafB(B, "#d9a93f", [0, 0.06, 0.3], [0.02, 0.005, 0.005], [0, 0, 0])])] },
  /* 7 corn wrapped in its own husk */ { a: 0.185, b: 0.45, y: 0.58, w: (y) => 1 - 0.32 * S1(y, 0, 1), col: (d) => mixC(C("#f4cf4a"), C("#d9a52c"), 1 - Math.abs(Math.sin(Math.atan2(d.x, d.z) * 9) * Math.sin(Math.asin(clamp01(Math.abs(d.y)) * Math.sign(d.y)) * 19)) ** 0.45), f: [0.15, 0.066, 0.056], lid: "#ddb53c", limb: "#7fae4e", hand: "#f4cf4a", shoe: "#a9774e", iris: "#4a2e16",
    ex: (B) => [...[-1.25, 1.25, 3.14, -2.2, 2.2].map((q, i) => leafB(B, i % 2 ? "#79ad4c" : "#93c25f", [0.145 * Math.sin(q), -0.16, 0.145 * Math.cos(q)], [0.115, 0.36, 0.05], [0, q, 0])), ...[-1, 1].map((s) => leafB(B, "#a5d06e", [s * 0.225, 0.13, 0.04], [0.034, 0.12, 0.05], [0, 0, s * -0.7])), leafB(B, "#93c25f", [-0.045, -0.26, 0.165], [0.13, 0.24, 0.05], [0, -0.25, 0.22]), leafB(B, "#79ad4c", [0.05, -0.26, 0.17], [0.13, 0.24, 0.05], [0, 0.25, -0.22]), ...Array.from({ length: 6 }, (_, i) => leafB(B, "#e9d9a0", [0.03 * Math.cos(i), 0.48, 0.03 * Math.sin(i)], [0.007, 0.08, 0.007], [0.5 * Math.sin(i * 1.7), 0, 0.5 * Math.cos(i * 1.7)]))] },
];
const vegS = (v: Veg): Surf => (d, o) => { const w = v.w(d.y) * (1 + (v.bump?.(d) ?? 0) / v.a * 0.55); return o.set(v.a * d.x * w, v.b * d.y, v.a * 0.94 * d.z * w); };
const LOWB = new THREE.SphereGeometry(1, 8, 6), MIDB = new THREE.SphereGeometry(1, 18, 12);
const vegG = lazy(() => VEG.map((v) => { const S = vegS(v), fz = (() => { const o = V(); S(V(0, v.f[0] / v.b, Math.sqrt(1 - (v.f[0] / v.b) ** 2)), o); return o.z; })(), my = v.f[0] - v.f[2] * 1.75 - 0.012, mz = (() => { const o = V(), k = (my - 0.02) / v.b; S(V(0, k, Math.sqrt(1 - k * k)), o); return o.z; })(); return { my, mz, hi: flatten([sculpt(64, 60, S, v.col), ...v.ex(MIDB, false)]), fz, lid: halfC(v.lid) }; }));
const LEG = 0.15;
/** how fast a villager with walk = 1 must move so that the feet do not slide, metres a second */
export const FOLK_SPEED = 0.72;
const shoeG = memo((c) => flatten([put(tint(BALL, c), [0, 0.035, 0.028], [0.058, 0.04, 0.085]), put(tint(BALL, C(c).multiplyScalar(0.6)), [0, 0.01, 0.028], [0.06, 0.016, 0.088]), put(tint(BALL, C(c).lerp(C("#ffffff"), 0.55)), [0, 0.07, 0.07], 0.026)]));
const paw = memo((c) => flatten([put(tint(BALL, c), [0, 0, 0], [0.043, 0.047, 0.04]), put(tint(BALL, c), [-0.034, 0.016, 0.018], [0.017, 0.028, 0.017], [0, 0, 0.5])]));
const browB = lazy(() => tint(BALL, "#33212a"));
/** where the top of a villager's match burns, for a light */
export const folkFlame = (i: number, at: V3, ry = 0, hold = 1, s = 1): V3 => { const v = VEG[((i % 8) + 8) % 8], h = folkHand(v, hold); return place([h.p[0] + 0.02, h.p[1] + 0.27, h.p[2] + 0.02], at, ry, s); };
const folkHand = (v: Veg, hold: number): { p: V3 } => { const x = v.a, yc = v.y, lo: V3 = [x + 0.07, yc - 0.14, 0.09], mid: V3 = [x * 0.72 + 0.04, yc - 0.03, x + 0.1], hi: V3 = [x + 0.05, yc + v.b + 0.05, 0.12], k = clamp01(hold); return { p: k < 0.5 ? lerpV(lo, mid, EASE(k * 2)) : lerpV(mid, hi, EASE(k * 2 - 1)) }; };
export type FolkProps = { t: number; i: number; at: V3; ry?: number; hold?: number; cheer?: number; walk?: number; look?: [number, number]; lit?: number; burn?: number; s?: number; awe?: number; smile?: number; sleepy?: number; open?: number };
/** Eight villagers, i = 0..7: pear, strawberry, carrot, mushroom, broccoli, little blueberry, granny turnip, corn. hold: 0 no match, 0.5 in front of the chest, 1 up high */
export const Folk: React.FC<FolkProps> = ({ t, i, at, ry = 0, hold = 0, cheer = 0, walk = 0, look = [0, 0], lit = 1, burn = 0.15, s = 1, awe = 0, smile = 0.5, sleepy = 0, open }) => {
  const id = ((i % 8) + 8) % 8, v = VEG[id], G = vegG()[id], sd0 = id * 1.7, ch = cheer * (0.5 + 0.5 * Math.sin(t * (9.5 + 0.8 * hash(i * 3.3)) + sd0 * 2)), hop = 0.15 * cheer * Math.max(0, Math.sin(t * (9.5 + 0.8 * hash(i * 3.3)) + sd0 * 2)) ** 0.8;
  const has = hold > 0.02 && lit > 0, fl = folkFlame(i, [at[0], at[1] + hop * s, at[2]], ry, hold, s), m = useSoft({ soft: 0.22, rim: 0.13 }, t, fl, has ? 0.62 * lit : 0), e = useMemo(() => eyeMat(0.6, v.iris, v.lid), [v]);
  const ph = t * 9.6 + sd0, bob = 0.022 * walk * Math.abs(Math.sin(ph)), roll = 0.07 * walk * Math.sin(ph) + 0.05 * cheer * Math.sin(t * 6 + sd0), sq = 1 + 0.013 * Math.sin(t * 2.6 + sd0) + 0.05 * (ch - 0.5) * cheer;
  const yc = v.y + bob + hop, bk = Math.max(blinkAt(t, 1 + i * 0.77) * (1 - awe), 0), sm = lerp(smile, 1, cheer), op = Math.max(open ?? 0, 0.85 * cheer, 0.55 * awe), sway = 0.16 * wobble(t, 0.9, i) - roll * 2 - 0.4 * hop * 3;
  e.u.uL.value.set(clamp01(Math.abs(look[0])) * Math.sign(look[0]), clamp01(Math.abs(look[1])) * Math.sign(look[1])); e.u.uF.value = has ? 0.75 * lit : 0; e.u.uT.value = t + i; e.u.uAwe.value = 0.6 * awe; e.u.uLow.value = lerp(clamp01(lerp(0.3, 0.72, cheer) * sm * (1 - awe) + 0.3 * sleepy), 0.66, bk); e.u.uX.value = 0.12; e.u.uP.value = 0.5 + 0.1 * awe;
  const rh = folkHand(v, hold).p, pump = 0.05 * cheer * Math.sin(t * 9.5 + sd0 * 2 + 0.6), hands: V3[] = [-1, 1].map((sd) => { const swing = -sd * Math.sin(ph) * 0.11 * walk, rest: V3 = [sd * (v.a + 0.075), v.y - 0.14 + 0.02 * walk, 0.07 + swing], upP: V3 = [sd * (v.a + 0.12), v.y + v.b * 0.78 + pump, 0.08], b = sd > 0 && hold > 0.02 ? lerpV(rh, [rh[0], rh[1] + pump, rh[2]], 1) : lerpV(rest, upP, EASE(cheer)); return [b[0], b[1] + bob + hop, b[2]]; });
  const feet = [-1, 1].map((sd) => { const a = ph + (sd > 0 ? 0 : Math.PI), lift = Math.max(0, Math.cos(a)); return { sd, p: [sd * v.a * 0.42, 0.055 * walk * lift + hop * 0.92, 0.118 * walk * Math.sin(a) + 0.01] as V3, r: -0.35 * walk * lift + 0.5 * hop * 4 }; });
  const [fy, ex, er] = v.f, mw = 0.042 + 0.012 * sm, tilt = 0.06 * wobble(t, 0.45, i + 20);
  return (
    <group position={at} rotation={[0, ry, 0]} scale={s}>
      {feet.map((f) => <group key={f.sd}><Arm a={[f.sd * v.a * 0.4, LEG + 0.07 + bob + hop, 0]} m={[f.sd * v.a * 0.44, LEG * 0.6 + bob * 0.5 + hop, f.p[2] * 0.5 + 0.03]} b={[f.p[0], f.p[1] + 0.045, f.p[2]]} r={0.03} c={C(v.limb)} mat={m.m} /><mesh geometry={shoeG(v.shoe)} material={m.m} position={f.p} rotation={[f.r, f.sd * 0.2, 0]} castShadow /></group>)}
      <group position={[0, yc, 0]} rotation={[0.05 * walk, 0.12 * walk * Math.sin(ph), roll + tilt * 0.5]} scale={[1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)]}>
        <mesh geometry={G.hi} material={m.m} castShadow receiveShadow />
        {[-1, 1].map((sd) => <group key={sd}>
          <Eye s={sd} p={[sd * ex, fy, G.fz - 0.022]} rot={[-0.04, sd * 0.26, 0]} r={[er, er * 1.14, er * 0.74]} e={e} lidG={G.lid} m={m.m} up={lerp(lerp(0.1 + 0.5 * sleepy, 0, awe), 1, bk)} roll={0.1} />
          <mesh geometry={browB()} material={m.m} position={[sd * ex * 1.08, fy + er * 1.42 + 0.018 * awe + 0.012 * cheer, G.fz + 0.012]} rotation={[-0.3, sd * 0.3, sd * (-0.12 - 0.3 * awe)]} scale={[er * 0.72, 0.0095, 0.011]} /></group>)}
        <group position={[0, G.my, Math.max(G.mz, G.fz - 0.01) + 0.011]} rotation={[-Math.atan2(G.mz - G.fz, 0.1) * 0.6, 0, 0]}><Mouth w={lerp(mw, 0.03, awe * (1 - cheer))} op={op * lerp(0.05, 0.062, cheer)} sm={lerp(sm, 0.1, awe * (1 - cheer))} lip={0.0042} lipC="#4a2a2c" bend={1.6} teeth m={m.m} /></group>
        {v.cap && <group position={v.cap.p} rotation={v.cap.rot}><Cap r={v.cap.r} h={v.cap.h} sw={sway} c1={v.cap.c1} c2={v.cap.c2} m={m.m} hm={m.h} /></group>}
      </group>
      {hands.map((b, k) => { const sd = k ? 1 : -1, a: V3 = [sd * v.a * 0.82, v.y - 0.02 + bob + hop, 0.03]; return <group key={sd}><Arm a={a} m={[lerp(a[0], b[0], 0.55) + sd * 0.07, lerp(a[1], b[1], 0.5) - 0.05, lerp(a[2], b[2], 0.5) + 0.02]} b={b} r={0.031} r2={0.026} c={C(v.limb)} mat={m.m} /><mesh geometry={paw(v.hand)} material={m.m} position={b} scale={[sd, 1, 1]} rotation={[0, 0, sd * -0.2]} castShadow /></group>; })}
      {hold > 0.02 && <Match t={t + i * 0.37} at={add(hands[1], [0.004, 0.012, 0.032])} rot={[0.08, 0, -0.08 + 0.05 * wobble(t, 1, i)]} burn={burn} lit={lit} s={0.92} />}
    </group>
  );
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* ================================================= THE CROWD ================================================= */
/** `warm` = light from the flames overhead */
const crowdM = lazy(() => { const u = { uK: { value: 0 } }, m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vHy;").replace("#include <begin_vertex>", "vec3 transformed=position; vHy=position.y;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vHy; uniform float uK;").replace("#include <opaque_fragment>", "outgoingLight+=diffuseColor.rgb*vec3(1.0,0.46,0.15)*uK*smoothstep(0.1,1.15,vHy)*(0.45+0.55*clamp(vNormal.y+0.35,0.0,1.0));\n#include <opaque_fragment>"); }; m.customProgramCacheKey = () => "match-crowd"; return { u, m }; });
const crowdG = lazy(() => {
  const body = VEG.map((v, id) => { const S = vegS(v), fz = vegG()[id].fz, L: THREE.BufferGeometry[] = [sculpt(22, 18, S, v.col), ...v.ex(LOWB, true)], [fy, ex, er] = v.f; for (const s of [-1, 1]) { L.push(put(tint(LOWB, "#e8e2d6"), [s * ex, fy, fz - 0.02], [er, er * 1.15, er * 0.7]), put(tint(LOWB, "#1a1014"), [s * ex, fy + 0.012, fz + er * 0.38], [er * 0.56, er * 0.66, er * 0.36])); } L.push(put(tint(LOWB, "#4b1422"), [0, fy - er * 1.8, fz], [0.034, 0.026, 0.012]));
    if (v.cap) L.push(put(tint(new THREE.ConeGeometry(v.cap.r, 0.26, 12), v.cap.c1), [0.03, v.cap.p[1] + 0.1, 0], 1, [0, 0, -0.5]), put(tint(LOWB, "#f6ead4"), [0.17, v.cap.p[1] + 0.17, 0], 0.045));
    const g = L.map((q) => put(q, [0, v.y, 0])); for (const s of [-1, 1]) g.push(put(tint(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 7), v.limb), [s * v.a * 0.42, 0.13, 0]), put(tint(LOWB, v.shoe), [s * v.a * 0.42, 0.035, 0.03], [0.058, 0.042, 0.088])); return flatten(g); });
  const arm = VEG.map((v) => flatten([put(tint(new THREE.CylinderGeometry(0.026, 0.031, 0.36, 7), v.limb), [0, 0.18, 0]), put(tint(LOWB, v.hand), [0, 0.38, 0], 0.045)]));
  const stick = put(tint(new THREE.CylinderGeometry(0.0095, 0.0095, 0.22, 5), "#e9c990"), [0, 0.5, 0]);
  return { body, armR: arm.map((g) => flatten([g, stick])), armL: arm };
});
const CROWD = (n: number) => { const L: { x: number; z: number; id: number; s: number; h: number }[] = []; for (let i = 0; L.length < n && i < 900; i++) { const r = 3.1 + 8.9 * ((i + 0.5) / (n * 1.32)) ** 0.62 * (0.93 + 0.14 * hash(i * 3.7)), a = i * 2.39996 + 0.35 * hash(i * 9.1), x = r * Math.sin(a), z = r * Math.cos(a); if (r > 12.3 || (z > 0 && Math.abs(x) < 1.15 + 0.13 * z)) continue; L.push({ x, z, id: i % 8, s: 0.9 + 0.25 * hash(i * 5.3), h: hash(i * 7.9) }); } return L; };
/** 60 to 150 villagers round the hilltop, all looking at the sun, a clear lane towards +z. `up` lifts the matches, `cheer` makes them jump, `day` pales the flames. `ground` = height of the land (world.tsx groundY) */
export const Crowd: React.FC<{ t: number; n: number; up?: number; cheer?: number; day?: number; ground?: (x: number, z: number) => number; flames?: number; face?: V3 }> = ({ t, n, up = 1, cheer = 0, day = 0, ground = () => 0, flames = 1, face = [0, 0, -2] }) => {
  const list = useMemo(() => CROWD(n).map((q) => ({ ...q, y: ground(q.x, q.z) })), [n, ground]), M = crowdM(), u = EASE(up);
  const I = useMemo(() => { const G = crowdG(); return VEG.map((_, id) => { const k = list.filter((q) => q.id === id).length; return [G.body[id], G.armR[id], G.armL[id]].map((g) => { const m = new THREE.InstancedMesh(g, M.m, Math.max(1, k)); m.count = k; m.frustumCulled = false; m.castShadow = false; return m; }); }); }, [list, M]);
  M.u.uK.value = 0.62 * flames * (1 - 0.75 * day) * (0.5 + 0.5 * u);
  const fl: FlameAt[] = [], at = [0, 0, 0, 0, 0, 0, 0, 0], B = new THREE.Matrix4(), A = new THREE.Matrix4(), Q = new THREE.Quaternion(), tip = V();
  list.forEach((q, k) => {
    const v = VEG[q.id], w = 9 + 1.6 * q.h, ph = t * w + q.h * 40, hop = cheer * 0.17 * Math.max(0, Math.sin(ph)), late = EASE(clamp01(up * 1.45 - 0.45 * q.h)), sq = 1 + 0.05 * cheer * Math.sin(ph) + 0.012 * Math.sin(t * 3 + k);
    Q.setFromEuler(new THREE.Euler(0, Math.atan2(face[0] - q.x, face[2] - q.z) + 0.35 * (q.h - 0.5), 0.05 * Math.sin(t * 1.7 + k) + 0.06 * cheer * Math.sin(ph * 0.5))); B.compose(V(q.x, q.y + hop, q.z), Q, V(q.s / Math.sqrt(sq), q.s * sq, q.s / Math.sqrt(sq)));
    const j = at[q.id]++, [b, r, l] = I[q.id]; b.setMatrixAt(j, B);
    const arm = (sd: number, lift: number, o: THREE.InstancedMesh) => { A.compose(V(sd * v.a * 0.8, v.y + 0.02, 0.05), Q.setFromEuler(new THREE.Euler(lerp(0.75, 0.12, lift), 0, -sd * lerp(2.7, 0.2 + 0.1 * Math.sin(t * 2 + k), lift))), V(1, 1, 1)).premultiply(B); o.setMatrixAt(j, A); };
    arm(-1, cheer * (0.8 + 0.2 * Math.sin(ph + 1)), l); arm(1, 0.42 + 0.58 * late, r); tip.set(0, 0.6, 0).applyMatrix4(A); fl.push({ p: arr(tip), s: 0.92 * q.s, k: flames * (1 - 0.35 * day), seed: q.h });
  });
  I.forEach((x) => x.forEach((m) => { m.instanceMatrix.needsUpdate = true; }));
  return <>{I.flatMap((x, a) => x.map((m, b) => <primitive key={`${a}${b}`} object={m} />))}{flames > 0.01 && <Flames t={t} list={fl} max={list.length} />}</>;
};

/* ================================================= THE MAN WHO HUGS HIS MATCH ================================================= */
/* a big aubergine, no legs (they are under the blanket). y = 0 is where he sits, his face is at about 0.55, 0.98 m to the cap */
const AUB: Veg = { a: 0.31, b: 0.43, y: 0.4, w: (y) => 1 - 0.36 * S1(y, -0.25, 1), bump: (d) => hem(d.y, -0.2), f: [0.13, 0.082, 0.063], lid: "#b083d8", limb: "#7cc0b0", hand: "#7a48a6", shoe: "#000000", iris: "#3f6f9c", ex: () => [],
  col: (d) => (d.y < -0.2 ? stripe(Math.atan2(d.x, d.z) * 15, "#f3ead9", "#78bfae") : mixC(mixC(C("#6a3b98"), C("#8650b2"), 0.5 + 0.6 * d.y), C("#a273cc"), 0.8 * lob(d, 0, 0.22, 1, 7))) };
const aubM = lazy(() => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.18 }));
const aub = lazy(() => { const S = vegS(AUB), o = V(); S(V(0, 0.3, 0.954), o); const lobeF = (seed: number) => new Fur({ n: 950, w: 0.0046, seed, mess: 0.42, len: (d, r) => 0.052 + 0.022 * r + 0.035 * Math.max(0, d.x), lift: (_, r) => 0.35 + 0.35 * r, flow: (d, f) => f.set(0.75 + 0.3 * d.x, -0.75 + 0.35 * d.x, 0.05), col: (_, r) => [C("#8d8496"), mixC(C("#cfc6cf"), C("#f0e8e4"), r)] }).fill(ellS(0.074, 0.032, 0.03)).g;
  return { g: sculpt(64, 60, S, AUB.col), fz: o.z, lid: halfC(AUB.lid), t: lobeF(61), leaf: flatten(Array.from({ length: 7 }, (_, i) => leafB(MIDB, i % 2 ? "#5c9c4e" : "#74b45c", [0.12 * Math.cos(i * 0.9), 0.36, 0.12 * Math.sin(i * 0.9)], [0.115, 0.016, 0.05], [0, -i * 0.9, -0.62]))), nose: tint(BALL, "#b184d6"), brow: new Fur({ n: 170, w: 0.0044, seed: 71, mess: 0.5, len: (_, r) => 0.026 + 0.016 * r, lift: () => 0.6, flow: (d, f) => f.set(1, 0.3 - 0.3 * d.x, 0), col: (_, r) => [C("#7f7688"), mixC(C("#bdb4bf"), C("#e9e1df"), r)] }).fill(ellS(0.036, 0.01, 0.01)).g }; });
const hugHand = (hug: number, hold: number): V3 => { const a: V3 = lerpV([0.42, 0.2, 0.14], [0.115, 0.265, 0.345], EASE(hug)), k = clamp01(hold); return k < 0.5 ? lerpV(a, [0.17, 0.43, 0.43], EASE(k * 2)) : lerpV([0.17, 0.43, 0.43], [0.4, 0.84, 0.2], EASE(k * 2 - 1)); };
const hugRot = (hug: number, hold: number): V3 => [lerp(0.02, 0.1, hold), 0, lerp(-0.12 * hug, -0.1, hold)];
/** tip of his match in world space (rx, rz = 0) */
export const huggerFlame = (at: V3, ry = 0, hug = 1, hold = 0, s = 1, burn = 0): V3 => place(matchTip(hugHand(hug, hold), hugRot(hug, hold), burn, 1.15), at, ry, s);
/** hug 0..1 match pressed to his cheek; hold 0.5 = he looks at it, 1 = up high; wake 0 asleep and snoring .. 1 wide awake */
export const Hugger: React.FC<{ t: number; at: V3; ry?: number; rx?: number; rz?: number; s?: number; look?: [number, number]; hug?: number; hold?: number; wake?: number; lit?: number; burn?: number; awe?: number; smile?: number }> = ({ t, at, ry = 0, rx = 0, rz = 0, s = 1, look = [0, 0], hug = 1, hold = 0, wake = 1, lit = 0, burn = 0, awe = 0, smile = 0.3 }) => {
  const G = aub(), hh = EASE(hug) * (1 - EASE(hold * 1.6)), zz = 1 - EASE(wake), m = useSoft({ soft: 0.25, rim: 0.14 }, t, huggerFlame(at, ry, hug, hold, s, burn), 0.75 * lit), e = useMemo(() => eyeMat(0.6, AUB.iris, AUB.lid), []);
  const br = Math.sin(t * lerp(3, 2.1, zz)), snore = zz * (0.5 + 0.5 * br), sq = 1 + (0.012 + 0.018 * zz) * br, bk = blinkAt(t, 0.9), tilt = -0.13 * hh * (0.6 + 0.4 * zz) + 0.02 * wobble(t, 0.5, 2) - 0.03 * hold;
  e.u.uL.value.set(look[0], look[1]); e.u.uF.value = 0.75 * lit; e.u.uT.value = t; e.u.uAwe.value = 0.6 * awe; e.u.uLow.value = lerp(clamp01(0.3 * (1 - awe) + 0.2 * hh), 0.66, Math.max(zz, bk * (1 - awe))); e.u.uX.value = 0.14; e.u.uP.value = 0.48;
  const r = hugHand(hug, hold), l: V3 = lerpV(lerpV([-0.42, 0.18, 0.14], [0.0, 0.315, 0.392], hh), [-0.4, 0.2, 0.2], EASE(hold)), fy = AUB.f[0], ex = AUB.f[1], er = AUB.f[2], sleeve = (u: number) => stripe(u * 24, "#f3ead9", "#78bfae"), z = G.fz;
  return (
    <group position={at} rotation={[rx, ry, rz]} scale={s}>
      <group position={[0, AUB.y, 0]} rotation={[0.05 * zz + 0.02 * br * zz, 0, tilt]} scale={[1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)]}>
        <mesh geometry={G.g} material={aubM()} castShadow receiveShadow /><mesh geometry={G.leaf} material={m.m} castShadow />
        {[-1, 1].map((sd) => <group key={sd}>
          <Eye s={sd} p={[sd * ex, fy, z - 0.02]} rot={[-0.06, sd * 0.24, 0]} r={[er, er * 1.12, er * 0.74]} e={e} lidG={G.lid} m={m.m} up={lerp(lerp(0.3 * (1 - awe), 1, bk * (1 - awe)), 0.88, zz)} roll={0.16} />
          <mesh geometry={G.brow} material={m.h} position={[sd * ex * 0.92, fy + er * 1.5 + 0.022 * awe - 0.004 * zz + 0.004 * br * zz, z - 0.002]} rotation={[-0.2, sd * 0.25, sd * (0.02 - 0.3 * awe - 0.1 * hh)]} scale={[sd, 1, 1]} />
          <mesh geometry={G.t} material={m.h} position={[sd * 0.052, fy - 0.112 + 0.006 * snore, z + 0.036]} rotation={[0.05, sd * 0.35, sd * (0.05 + 0.14 * smile * wake + 0.12 * snore)]} scale={[sd, 1, 1]} /></group>)}
        <mesh geometry={G.nose} material={m.m} position={[0, fy - 0.058, z + 0.045]} scale={[0.052, 0.045 * (1 + 0.05 * snore), 0.046]} castShadow />
        <group position={[0, fy - 0.172, z + 0.006]} rotation={[0.1, 0, 0]}><Mouth w={lerp(0.046, 0.033, zz)} op={lerp(0.06 * awe + 0.012, 0.018 + 0.034 * snore, zz)} sm={smile * wake} lip={0.0045} lipC="#46264f" bend={1.4} m={m.m} /></group>
        {zz > 0.6 && <mesh geometry={BALL} material={bubM} position={[0.034 + 0.03 * snore, fy - 0.07 + 0.012 * snore, z + 0.085 + 0.028 * snore]} scale={0.012 + 0.04 * snore} />}
        <group position={[0, 0.355, -0.01]} rotation={[-0.14, 0.5, -0.06]}><Cap r={0.158} h={0.46} sw={0.16 * wobble(t, 0.7, 4) + 0.12 * br * zz - tilt} c1="#e9dfcf" c2="#5f8fe0" m={m.m} hm={m.h} /></group>
      </group>
      {[r, l].map((b, k) => { const sd = k ? -1 : 1, a: V3 = [sd * 0.235, 0.36, 0.06]; return <group key={sd}><Arm a={a} m={[lerp(a[0], b[0], 0.4) + sd * 0.16, lerp(a[1], b[1], 0.45) - 0.07, lerp(a[2], b[2], 0.55) + 0.05]} b={b} r={0.054} r2={0.044} c={sleeve} mat={m.m} n={22} /><mesh geometry={paw(AUB.hand)} material={m.m} position={b} scale={[sd * 1.35, 1.35, 1.35]} rotation={[0, 0, sd * lerp(-0.2, 0.7, hh)]} castShadow /></group>; })}
      <Match t={t} at={add(r, [0.0, 0.0, 0.034])} rot={hugRot(hug, hold)} lit={lit} burn={burn} s={1.15} />
    </group>
  );
};
const bubM = new THREE.MeshPhysicalMaterial({ color: "#d6e8ff", roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.42, emissive: "#7fa8ff", emissiveIntensity: 0.15, depthWrite: false });

/* ================================================= LEMON AND HER PADLOCKS ================================================= */
const steel = new THREE.MeshStandardMaterial({ color: "#c3cbdc", metalness: 0.55, roughness: 0.34, emissive: "#3a4468", emissiveIntensity: 0.35 }), brass = new THREE.MeshStandardMaterial({ color: "#f0b93a", metalness: 0.45, roughness: 0.36, emissive: "#6b4310", emissiveIntensity: 0.4 }), holeM = std("#241620", 0.7);
const lockG = lazy(() => { const b = new THREE.CapsuleGeometry(0.5, 0.42, 6, 20).rotateZ(Math.PI / 2).scale(0.72, 0.78, 0.36); return { b, sh: new THREE.TorusGeometry(0.3, 0.075, 10, 26, Math.PI) }; });
/** a padlock hanging from its shackle: y = 0 is the chain it hangs on, about 0.17 m tall at s = 1. open 0..1 springs it */
export const Padlock: React.FC<{ at?: V3; rot?: V3; s?: number; open?: number; m?: "brass" | "steel" }> = ({ at = [0, 0, 0], rot = [0, 0, 0], s = 1, open = 0, m = "brass" }) => { const g = lockG(); return <group position={at} rotation={rot} scale={0.115 * s}><group position={[0, -1.12, 0]}><mesh geometry={g.b} material={m === "brass" ? brass : steel} castShadow /><mesh geometry={BALL} material={holeM} position={[0, 0.03, 0.17]} scale={[0.1, 0.1, 0.03]} /><mesh geometry={BALL} material={holeM} position={[0, -0.13, 0.165]} scale={[0.045, 0.15, 0.03]} /><group position={[-0.3 * open, 0.36 + 0.28 * open, 0]} rotation={[0, 0.9 * open, 0.25 * open]}><mesh geometry={g.sh} material={steel} position={[0, 0.2, 0]} castShadow /><mesh material={steel} position={[-0.3, 0.06, 0]} scale={[0.075, 0.3, 0.075]}><cylinderGeometry args={[1, 1, 1, 10]} /></mesh><mesh material={steel} position={[0.3, 0.06 + 0.09 * open, 0]} scale={[0.075, 0.3 - 0.18 * open, 0.075]}><cylinderGeometry args={[1, 1, 1, 10]} /></mesh></group></group></group>; };
/** a point on the chain, in body units: q = angle round the body (0 = front), yf / yb = height in front and behind */
const chainP = (q: number, yf: number, yb: number, roll: number, o = 1.07) => { const y = lerp(yf, yb, (1 - Math.cos(q)) / 2) + roll * Math.sin(q), k = Math.sqrt(Math.max(0.05, 1 - (y / 0.47) ** 2)) * o; return V(0.5 * k * Math.sin(q), y, 0.48 * k * Math.cos(q)); };
const LOOPS: [number, number, number][] = [[-0.27, 0.16, 0.05], [-0.31, 0.02, -0.12], [-0.36, -0.28, 0.02]];
const chainG = lazy(() => LOOPS.map(([a, b, c]) => { const L: THREE.BufferGeometry[] = [], n = 40, link = new THREE.TorusGeometry(0.034, 0.0115, 6, 14).scale(1.32, 0.95, 1), q = new THREE.Quaternion(), x = V(), y = V(), z = V(), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const u = (i / n) * 6.2832, p = chainP(u, a, b, c); x.copy(chainP(u + 0.05, a, b, c)).sub(chainP(u - 0.05, a, b, c)).normalize(); z.set(p.x, 0.2 * p.y, p.z).normalize(); y.crossVectors(z, x).normalize(); z.crossVectors(x, y); q.setFromRotationMatrix(M.makeBasis(x, y, z)).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), i % 2 ? 1.25 : 0.25)); L.push(link.clone().applyMatrix4(new THREE.Matrix4().compose(p, q, V(1, 1, 1)))); } return mergeGeometries(L)!; }));
const LSPOT: [number, number][] = [[0.0, 0], [-0.62, 1], [0.62, 1], [-1.15, 0], [1.15, 0], [-0.3, 2], [0.33, 2]]; // [angle, loop]: the first is the last to go
const felt = std("#6a56c9", 0.92), ribbon = std("#f3d7e6", 0.8);
/** Lemon's little bowler hat: rim at y = 0. Fly it along any path */
export const LemonHat: React.FC<{ at?: V3; rot?: V3; s?: number }> = ({ at = [0, 0, 0], rot = [0, 0, 0], s = 1 }) => <group position={at} rotation={rot} scale={0.75 * s}><mesh geometry={BALL} material={felt} position={[0, 0.0, 0]} scale={[0.27, 0.028, 0.27]} castShadow /><mesh geometry={HALF} material={felt} scale={[0.172, 0.2, 0.172]} castShadow /><mesh geometry={bandR} material={ribbon} position={[0, 0.036, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.174, 0.174, 0.3]} /><mesh geometry={BALL} material={ribbon} position={[0.17, 0.05, 0.03]} rotation={[0, 0, 0.5]} scale={[0.022, 0.045, 0.045]} /></group>;
const bandR = new THREE.TorusGeometry(1, 0.075, 8, 40), LK = 0.9, LS = (1.2 / 1.44) * LK;
const lemonBod = (at: V3, ry: number, sq: number, lift = 0): Bod => ({ c: [at[0], at[1] + 0.98 * LS * sq + lift, at[2]], ry, k: LK });
const lemonHand = (hold: number): V3 => { const k = clamp01(hold); return k < 0.5 ? lerpV([-0.66, -0.3, 0.22], [-0.4, 0.06, 0.56], EASE(k * 2)) : lerpV([-0.4, 0.06, 0.56], [-0.62, 0.86, 0.16], EASE(k * 2 - 1)); };
/** tip of Lemon's match, and the rim of her hat, in world space */
export const lemonFlame = (at: V3, ry = 0, hold = 1, s = 1, burn = 0): V3 => { const p = lemonHand(hold), m = matchTip([p[0], p[1], p[2] + 0.06], [0.1, 0, 0.12], burn, 1.3); return place(bodyOut(m, lemonBod([0, 0, 0], 0, 1)), at, ry, s); };
export const lemonHatAt = (at: V3, ry = 0, s = 1): V3 => place(bodyOut([-0.05, 0.43, 0.02], lemonBod([0, 0, 0], 0, 1)), at, ry, s);
/** Lemon wrapped in chains. locks = how many padlocks are left (0..7, 0 = free); frantic 0..1 she tears at them; hold = her own match (0 none, 0.5 in front, 1 up high); hat 1 on, below 1 it strains upwards, 0 gone; shock 0..1; run 0..1 legs going */
export const Lemon: React.FC<{ t: number; at: V3; ry?: number; look?: [number, number]; locks?: number; frantic?: number; hold?: number; hat?: number; shock?: number; lit?: number; burn?: number; run?: number; s?: number; smile?: number; swing?: number }> = ({ t, at, ry = 0, look = [0, 0], locks = 0, frantic = 0, hold = 0, hat = 1, shock = 0, lit = 1, burn = 0.2, run = 0, s = 1, smile = 0.4, swing }) => {
  const f = frantic, j = f * Math.sin(t * 31), sq = 1 + 0.014 * Math.sin(t * 3.4) + 0.045 * f * Math.sin(t * 19) + 0.05 * shock, b = lemonBod([0, 0, 0], 0, sq, 0.03 * f * Math.max(0, Math.sin(t * 13))), stride = t * 17, n = Math.max(0, Math.round(locks)), sw = swing ?? 0.62 * Math.sin(t * 8.2) * (n === 1 ? 1 : 0.2 + 0.6 * f + 0.4 * run);
  const hq = t * 5.2, spot = (k: number) => { const c = LSPOT[[0, 1, 0, 2, 6, 0, 5][((k % 7) + 7) % 7] % Math.max(1, n)]; return chainP(c[0] * 0.8, ...LOOPS[c[1]], 1.12); }, tug = spot(Math.floor(hq) - 1).lerp(spot(Math.floor(hq)), S1(hq - Math.floor(hq), 0, 0.45)), y1 = 0.06 * Math.sin(t * 34), g: V3 = [tug.x, tug.y - 0.06 + y1, tug.z + 0.09 + 0.05 * f * Math.sin(t * 34 + 1)];
  const grab = f > 0.02 && n > 0, dx = f * 0.7 * Math.sin(t * 6.1), lo = hold > 0.02 ? lemonHand(hold) : null, loops = n === 0 ? [] : n === 1 ? [0] : n < 4 ? [0, 1] : [0, 1, 2];
  return (
    <group position={at} rotation={[0, ry, 0]} scale={s}>
      <Fruit t={t} b={{ ...b, rz: 0.05 * j + 0.03 * Math.sin(t * 5) * f, ry: 0.1 * f * Math.sin(t * 7), c: [0.008 * j, b.c[1] + 0.05 * run * Math.abs(Math.sin(stride)), 0] }} who="lemon"
        pose={{ squash: sq, run, stride, lookX: clamp01(Math.abs(look[0] + dx)) * Math.sign(look[0] + dx), lookY: lerp(look[1], -0.75, f * 0.85), mouth: Math.max(0.25 + 0.4 * smile, 0.55 * f + 0.25 * f * Math.sin(t * 21), shock), fear: Math.max(0.85 * f, shock), blink: shock > 0.3 ? 0 : blinkAt(t, 0.4), flutter: 0.3 + 0.7 * f, handL: lo ? [lo[0], lo[1] + 0.02 * Math.sin(t * 9), lo[2], 1] : grab ? [Math.min(g[0], 0.12) - 0.13, g[1] - 0.05 - 2 * y1, g[2], f] : undefined, handR: grab ? [Math.max(-0.12, g[0]) + 0.13, g[1], g[2], f] : shock > 0.02 ? [0.62, 0.3 + 0.05 * Math.sin(t * 24), 0.3, shock] : undefined }}
        held={lo ? <Match t={t} at={[0, 0.0, 0.06]} rot={[0.1, 0, 0.12]} lit={lit} burn={burn} s={1.3} /> : undefined}
        hat={<>
          {loops.map((k) => <mesh key={k} geometry={chainG()[k]} material={steel} castShadow />)}
          {LSPOT.slice(0, n).map(([q, k], i) => { const p = chainP(q, ...LOOPS[k], 1.13); return <group key={i} position={[p.x, p.y, p.z]} rotation={[0.12, q, 0]}><Padlock rot={[0.1 * Math.sin(t * 9 + i), 0, sw * (i === 0 ? 1 : 0.6) * Math.cos(i * 1.3) + 0.12 * f * Math.sin(t * 27 + i * 2)]} s={i === 0 ? 1.55 : 1.25} m={i % 2 ? "steel" : "brass"} /></group>; })}
          {hat > 0.02 && <group position={[-0.05, 0.43 + 0.16 * (1 - EASE(hat)) + 0.012 * f * Math.sin(t * 38), 0.02]} rotation={[0.35 * (1 - hat), 0, 0.13 + 0.12 * (1 - hat) * Math.sin(t * 46) + 0.05 * j]}><LemonHat s={1 / 0.75} /></group>}
        </>} />
    </group>
  );
};
