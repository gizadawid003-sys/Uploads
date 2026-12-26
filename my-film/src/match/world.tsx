/* The match story's world: a round storybook country with a real, touchable sun hanging over the highest hill.
 * Metres, +y up, +z to the camera, hilltop = origin. Everything is a pure function of its props.
 * Day and night are mixed per pixel, so daylight can pour over the land from the sun outward (`sweep`). */
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V3, clamp01, hash, lerp, lerpV, smooth } from "../kit";
import { RoomLight } from "../kit/fx";
import { spring01 } from "../kit/motion";

/* ================================================================ places other files need ================================================================ */
/** the sun: centre and radius (hilltop space) */
export const SUN: V3 = [0, 17.2, -6];
export const SUN_R = 13;
const onSun = (x: number, y: number): V3 => [x, y, SUN[2] + Math.sqrt(SUN_R ** 2 - (y - SUN[1]) ** 2 - x * x)];
/** where he holds the match: on the sun's belly, 1.5 m above the ladder's top step */
export const PATCH: V3 = onSun(0.35, 5.1);
const PDIR = new THREE.Vector3(PATCH[0] - SUN[0], PATCH[1] - SUN[1], PATCH[2] - SUN[2]).normalize();
/** the ladder's top step (stand or sit here) in hilltop space, and any point up its front side (0 = ground, 1 = top) */
export const LADDER: V3 = [0.5, 0, -0.6];
export const LADDER_TOP: V3 = [0.5, 3.6, -0.6];
export const RUNGS = 10;
export const ladderAt = (k: number): V3 => [0.5, 3.6 * k, lerp(0.42, -0.5, k)];
/** in the village the hill and the sun stand at the end of the street, a little smaller */
export const VS = 0.68;
export const VHILL: V3 = [0, 14 * VS, -41];
export const VSUN: V3 = [VHILL[0], VHILL[1] + SUN[1] * VS, VHILL[2] + SUN[2] * VS];
/** the height of the land anywhere. Flat town at -14, hilltop at 0 */
const LAKE = { x: 13.5, z: 39, rx: 11, rz: 7.5, y: -13.86 };
export const groundY = (x: number, z: number): number => {
  const r = Math.hypot(x, z), hill = 14 * Math.exp(-Math.pow(r / 17, 2.4)), far = smooth((r - 58) / 130), back = 0.42 + 0.58 * smooth((20 - z) / 60);
  const lk = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz), wet = smooth((lk - 0.9) / 0.35);
  const bump = 0.45 * Math.sin(x * 0.13 + 1) * Math.sin(z * 0.11 + 2) * smooth((r - 20) / 20) * wet;
  const roll = far * back * (6 + 6 * Math.sin(x * 0.026 + 0.7 + 0.6 * Math.sin(z * 0.013)) + 5 * Math.sin(z * 0.031 + 1.9 + 0.8 * Math.sin(x * 0.017)) + 3 * Math.sin((x + z) * 0.06)) + 17 * smooth((r - 190) / 260) * back * (0.6 + 0.4 * Math.sin(Math.atan2(x, z) * 9 + r * 0.012));
  return -14 + hill + bump + roll - 0.5 * (1 - wet);
};

/* ================================================================ small tools ================================================================ */
const lazy = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const C = (c: string, k = 1) => new THREE.Color(c).multiplyScalar(k);
const md = (x: number) => ((x % 1) + 1) % 1;
const canvas = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!); return c; };
const texOf = (c: HTMLCanvasElement, wrap = false) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* ---------------- two baked noise pictures. A texture read is far cheaper here than noise maths, and never shimmers ---------------- */
const NN = 512;
const baked = lazy(() => {
  const lat = (p: number, s: number) => Float32Array.from({ length: p * p }, (_, i) => hash(i * 1.37 + s * 91.7));
  const oct = [4, 8, 16, 32, 64, 128].map((p, i) => ({ p, g: lat(p, i + 1), h: lat(p, i + 21) }));
  const vn = (g: Float32Array, p: number, u: number, v: number) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const i0 = ((i % p) + p) % p, i1 = (i0 + 1) % p, j0 = (((j % p) + p) % p) * p, j1 = ((((j + 1) % p) + p) % p) * p; return (g[i0 + j0] * (1 - a) + g[i1 + j0] * a) * (1 - b) + (g[i0 + j1] * (1 - a) + g[i1 + j1] * a) * b; };
  const fb = (u: number, v: number, a: number, b: number, alt = false) => { let s = 0, w = 0.5, n = 0; for (let i = a; i < b; i++) { s += w * vn(alt ? oct[i].h : oct[i].g, oct[i].p, u, v); n += w; w *= 0.52; } return s / n; };
  const cells = (p: number, s: number) => { const px = lat(p, s), py = lat(p, s + 7); return (u: number, v: number): [number, number] => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let f1 = 9, f2 = 9; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = ((((i + a) % p) + p) % p) + ((((j + b) % p) + p) % p) * p, dx = i + a + 0.12 + 0.76 * px[q] - x, dy = j + b + 0.12 + 0.76 * py[q] - y, d = Math.sqrt(dx * dx + dy * dy); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; } return [f1, f2]; }; };
  const big = cells(7, 40), gran = cells(13, 60), small = cells(19, 80), H = new Float32Array(NN * NN), A = new Uint8Array(NN * NN * 4), B = new Uint8Array(NN * NN * 4), b8 = (x: number) => Math.max(0, Math.min(255, Math.round(x * 255)));
  for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) {
    const u = i / NN, v = j / NN, k = (i + j * NN) * 4, n = fb(u, v, 0, 5), fine = fb(u, v, 3, 6, true), wx = (fb(u, v, 1, 4) - 0.5) * 0.13, wy = (fb(u, v, 1, 4, true) - 0.5) * 0.13;
    const c = big(u + wx, v + wy), g = gran(u + wx * 0.5, v + wy * 0.5), s = small(u + wx * 0.7, v + wy * 0.7);
    A[k] = b8((c[1] - c[0]) * 1.35); A[k + 1] = b8((n - 0.5) * 1.5 + 0.5); A[k + 2] = b8(1 - Math.min(1, g[0] * 1.25) ** 1.5); A[k + 3] = b8((fine - 0.5) * 1.6 + 0.5);
    H[i + j * NN] = n * 1.1 + fine * 0.28 - 0.3 * Math.exp(-(((c[1] - c[0]) / 0.09) ** 2)) - 0.1 * Math.exp(-(((s[1] - s[0]) / 0.1) ** 2));
    B[k + 3] = b8((fb(u + 0.31, v + 0.17, 1, 5, true) - 0.5) * 1.7 + 0.5);
  }
  for (let q = 0; q < 46; q++) { // craters, wrapped round the edges
    const cx = hash(q * 3.3) * NN, cy = hash(q * 7.1 + 2) * NN, r = (0.018 + 0.075 * hash(q * 5.7) ** 2.4) * NN, R = Math.ceil(r * 1.5);
    for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const d = Math.hypot(a, b) / r; if (d > 1.5) continue; const at = (((Math.round(cx) + a) % NN) + NN) % NN + ((((Math.round(cy) + b) % NN) + NN) % NN) * NN, dep = (0.12 + r / NN) * 2.1; H[at] += dep * ((d < 1 ? d * d * d - 1 : 0) * 0.8 + 0.55 * Math.exp(-(((d - 1.02) / 0.17) ** 2))); }
  }
  for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) { const k = (i + j * NN) * 4, at = (a: number, b: number) => H[((i + a + NN) % NN) + ((j + b + NN) % NN) * NN]; B[k] = b8(0.5 + (at(1, 0) - at(-1, 0)) * 2.6); B[k + 1] = b8(0.5 + (at(0, 1) - at(0, -1)) * 2.6); B[k + 2] = b8(0.35 + H[i + j * NN] * 0.4); }
  const tex = (d: Uint8Array) => { const t = new THREE.DataTexture(d, NN, NN, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t; };
  return { A, n1: tex(A), n2: tex(B) };
});

/* ---------------- one set of light numbers for the whole world ---------------- */
const NT = { value: 1 };
const G = { uT: { value: 0 }, uDay: { value: 0 }, uFront: { value: -1 }, uW: { value: 60 }, uHaze: { value: 0.004 }, uMist: { value: 1 }, uWin: { value: 0 }, uRiver: { value: 0 }, uDot: { value: 0 }, uDotP: { value: new THREE.Vector3(0.2, 1.1, 0.8) }, uSunC: { value: new THREE.Vector3(...SUN) }, uSunR: { value: SUN_R }, uSkyDay: { value: 0 }, uSkyF: { value: -1 } };
type W = { deep?: number; t: number; day: number; sweep?: number; sun?: V3; haze?: number; mist?: number; windows?: number; river?: number; dot?: number; dotAt?: V3; s?: number };
/** the edge of daylight in metres from the sun, for a sweep of 0..1 */
const frontOf = (sweep: number | undefined, s = 1) => (sweep === undefined || sweep <= 0 ? -1 : (14 + 640 * Math.pow(clamp01(sweep), 2.5) + 26 * clamp01(sweep)) * s);
/** how much daylight there is at a point, 0..1. Use it for anything else that has to follow the sweep */
export const dayLevel = (day: number, sweep?: number, p: V3 = [0, 1, 0]) => { const f = frontOf(sweep); return Math.max(day, f < 0 ? 0 : smooth((f - Math.hypot(p[0] - SUN[0], (p[1] - SUN[1]) * 0.5, p[2] - SUN[2])) / (10 + f * 0.22))); };
const setWorld = (w: W) => {
  const f = frontOf(w.sweep, w.s);
  G.uT.value = w.t; G.uDay.value = clamp01(w.day); G.uFront.value = f; G.uW.value = 10 + Math.max(0, f) * 0.22; G.uHaze.value = w.haze ?? 0.0022; G.uMist.value = w.mist ?? 1; G.uWin.value = w.windows ?? 0; G.uRiver.value = w.river ?? 0;
  G.uDot.value = w.dot ?? 0; NT.value = w.deep ?? 1; G.uDotP.value.set(...(w.dotAt ?? [0.2, 1.1, 0.8])); G.uSunC.value.set(...(w.sun ?? SUN)); G.uSunR.value = SUN_R * (w.s ?? 1);
};
const OUT = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
/** sky colours, shared by the sky itself, the haze and the lake, so the far land always melts into the right colour */
const AIR = `uniform sampler2D tN1; uniform float uT,uDay,uFront,uW,uHaze,uMist,uWin,uRiver,uDot,uSkyDay,uSkyF,uSunR; uniform vec3 uSunC,uDotP;
vec3 nightAir(vec3 d,vec3 sd){ float e=max(d.y,-0.05); vec3 c=mix(vec3(0.140,0.055,0.370),vec3(0.018,0.032,0.255),smoothstep(-0.03,0.27,e)); c=mix(c,vec3(0.005,0.012,0.105),smoothstep(0.16,0.75,e)); float m=max(dot(d,sd),0.0); return c+vec3(0.10,0.035,0.17)*pow(m,7.0)*0.5; }
vec3 dayAir(vec3 d,vec3 sd){ float e=max(d.y,-0.05); float D=length(uSunC-cameraPosition); float g=max(acos(clamp(dot(d,sd),-1.0,1.0))-asin(min(0.97,uSunR/D)),0.0); vec3 c=mix(vec3(0.40,0.55,0.60),vec3(0.085,0.34,0.72),smoothstep(-0.05,0.15,e)); c=mix(c,vec3(0.022,0.150,0.55),smoothstep(0.10,0.62,e)); c=mix(c,vec3(0.86,0.46,0.12),exp(-g*10.0)*0.60); return c+vec3(0.50,0.20,0.02)*exp(-g*26.0)*0.40; }
float skyK(vec3 d,vec3 sd){ return max(uSkyDay,smoothstep(0.0,1.0,(uSkyF-acos(clamp(dot(d,sd),-1.0,1.0)))/0.42)); }
vec3 air(vec3 d){ vec3 sd=normalize(uSunC-cameraPosition); float k=skyK(d,sd); vec3 c=mix(nightAir(d,sd),dayAir(d,sd),k); return c+vec3(0.95,0.27,0.07)*k*(1.0-k)*1.5*step(0.0,uSkyF); }
`;
const LIT = `${AIR}
float dayK(vec3 p){ if(uFront<0.0) return uDay; float d=length((p-uSunC)*vec3(1.0,0.5,1.0)); float n=texture2D(tN1,p.xz*0.009).g; return max(uDay,smoothstep(0.0,1.0,(uFront-d)/uW+(n-0.5)*0.6)); }
vec3 lightN(vec3 n,vec3 V,float sh){ float w=n.y*0.5+0.5; vec3 c=mix(vec3(0.090,0.045,0.25),vec3(0.095,0.120,0.43),w); c+=vec3(0.150,0.200,0.56)*max(dot(n,normalize(vec3(-0.5,0.78,0.52))),0.0)*mix(0.3,1.0,sh); return c+vec3(0.20,0.14,0.55)*pow(1.0-max(dot(n,V),0.0),3.0)*0.55; }
vec3 lightD(vec3 n,vec3 V,vec3 p,float sh){ float w=n.y*0.5+0.5; vec3 L=normalize(normalize(uSunC-p)+vec3(0.22,0.35,0.62)); vec3 c=mix(vec3(0.34,0.23,0.18),vec3(0.33,0.42,0.52),w); c+=vec3(1.02,0.72,0.36)*clamp((dot(n,L)+0.22)/1.22,0.0,1.0)*mix(0.22,1.0,sh); return c+vec3(0.70,0.42,0.13)*pow(1.0-max(dot(n,V),0.0),3.0)*0.45; }
vec3 haze(vec3 c,vec3 p,float k){ vec3 v=p-cameraPosition; float L=length(v); vec3 d=v/L; d.y=max(d.y,0.015); float low=exp(-max(p.y+13.0,0.0)*0.14)*uMist*(1.0-0.75*uDay); float f=1.0-exp(-pow(L*uHaze*(1.0+0.7*low)*(1.0-0.42*k),1.25)); d=normalize(d); vec3 sd=normalize(uSunC-cameraPosition); float q=min(k,skyK(d,sd)+uDay); vec3 h=vec3(0.0); if(q<0.999) h+=nightAir(d,sd)*(1.0-q); if(q>0.001) h+=dayAir(d,sd)*q; return mix(c,h,clamp(f,0.0,0.96)); }
`;
const setNoise = () => { const b = baked(); return { tN1: { value: b.n1 }, tN2: { value: b.n2 } }; };

/* ---------------- the one material nearly everything is painted with: vertex colours, mixed night and day light, lamps, lit windows, haze ---------------- */
type MatO = { map?: THREE.Texture; land?: boolean; wind?: boolean; flower?: boolean; two?: boolean; spec?: number; far?: boolean; alpha?: number };
const paint = (o: MatO = {}) => new THREE.ShaderMaterial({
  lights: true, vertexColors: true, side: o.two ? THREE.DoubleSide : THREE.FrontSide, transparent: o.alpha !== undefined, depthWrite: o.alpha === undefined,
  defines: { ...(o.map ? { MAPPED: 1 } : {}), ...(o.land ? { LAND: 1 } : {}), ...(o.wind ? { WIND: 1 } : {}), ...(o.flower ? { FLOWER: 1 } : {}), ...(o.spec ? { SPEC: 1 } : {}) },
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...G, ...setNoise(), map: { value: o.map ?? null }, uAlpha: { value: o.alpha ?? 1 }, uSpec: { value: o.spec ?? 0 }, uNt: NT, ...(o.land ? { tLand: { value: landMap().near }, tFields: { value: landMap().fields }, tGlow: { value: landMap().glow } } : {}) },
  vertexShader: `
#include <common>
#include <shadowmap_pars_vertex>
attribute float aGlow;
#ifdef USE_INSTANCING
attribute float aTh;
#endif
uniform sampler2D tN1; uniform float uT,uDay,uFront,uW; uniform vec3 uSunC;
varying vec3 vW,vM,vC; varying vec2 vG,vU;
void main(){
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  vG=vec2(aGlow,0.0); vU=uv; vC=vec3(1.0);
  #ifdef USE_COLOR
  vC=color;
  #endif
  #ifdef USE_INSTANCING
  vG.y=aTh;
  #ifdef USE_INSTANCING_COLOR
  #ifdef FLOWER
  vC*=mix(vec3(1.0),instanceColor,step(aGlow,-0.5));
  #else
  vC*=mix(instanceColor,vec3(1.0),step(0.001,aGlow));
  #endif
  #endif
  vec3 root=(modelMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0)).xyz;
  #ifdef WIND
  float h=position.y; vec2 gu=texture2D(tN1,root.xz*0.05-vec2(uT*0.09,uT*0.04)).ga-0.45; transformed.xz+=gu*h*h*2.6+0.04*h*vec2(sin(uT*2.3+root.x*3.0),cos(uT*1.9+root.z*3.0));
  #endif
  #ifdef FLOWER
  float kd=max(uDay,uFront<0.0?0.0:smoothstep(0.0,1.0,(uFront-length((root-uSunC)*vec3(1.0,0.5,1.0)))/uW-0.25*aTh)); float op=clamp(kd*1.5-0.3*aTh,0.0,1.15); op=op*(1.0+0.35*sin(3.14159*clamp(op,0.0,1.0)));
  if(aGlow<0.0){ float rr=length(position.xz); vec2 dr=position.xz/max(rr,1e-4); float a=mix(1.45,0.22,clamp(op,0.0,1.2)); transformed=vec3(dr.x*rr*cos(a),1.0+rr*sin(a),dr.y*rr*cos(a)); transformed.xz*=mix(0.55,1.0,clamp(op,0.0,1.0)); }
  transformed.xz+=0.05*position.y*vec2(sin(uT*2.0+root.x*4.0),cos(uT*1.7+root.z*3.0));
  #endif
  #endif
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  vec4 q=vec4(transformed,1.0);
  #ifdef USE_INSTANCING
  q=instanceMatrix*q;
  #endif
  vW=(modelMatrix*q).xyz; vM=inverseTransformDirection(transformedNormal,viewMatrix);
}`,
  fragmentShader: `
#include <common>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${LIT}
uniform sampler2D map,tLand,tFields,tGlow; uniform float uSpec,uAlpha,uNt; varying vec3 vW,vM,vC; varying vec2 vG,vU;
void main(){
  vec3 n=normalize(vM);
  #ifndef WIND
  if(!gl_FrontFacing) n=-n;
  #endif
  vec3 V=normalize(cameraPosition-vW); vec3 a=vC; vec3 glow=vec3(0.0);
  #ifdef MAPPED
  a*=texture2D(map,vU).rgb;
  #endif
  #ifdef LAND
  { vec2 u=vU/256.0+0.5; float inn=smoothstep(127.0,112.0,max(abs(vU.x),abs(vU.y))); vec3 far=texture2D(tFields,vU/128.0).rgb; a=inn>0.0?mix(far,texture2D(tLand,u).rgb,inn):far; a*=0.80+0.40*texture2D(tN1,vU*0.21).a; float nr=smoothstep(26.0,4.0,length(vW-cameraPosition)); if(nr>0.0){ vec4 g1=texture2D(tN1,vU*vec2(0.9,0.62)); a*=1.0+nr*((g1.a-0.5)*0.75+(g1.b-0.45)*0.35); }
    if(inn>0.0){ vec4 g=texture2D(tGlow,u); if(uRiver>0.0){ float fl=0.8+0.4*texture2D(tN1,vU*0.05+vec2(uT*0.3,-uT*0.21)).g; glow+=vec3(1.45,0.33,0.022)*g.g*smoothstep(0.0,0.06,uRiver*1.08-g.r)*fl; } glow+=vec3(1.2,0.42,0.07)*g.b*smoothstep(g.a,g.a+0.05,uWin)*0.8; } }
  #endif
  float k=dayK(vW), sh=getShadowMask(); vec3 li=vec3(0.0); if(k<0.999) li+=lightN(n,V,sh)*(1.0-k)*uNt; if(k>0.001) li+=lightD(n,V,vW,sh)*k; vec3 c=a*li;
  #ifdef SPEC
  { vec3 H1=normalize(V+normalize(vec3(-0.5,0.78,0.52))); vec3 r=reflect(-V,n); c+=uSpec*(mix(vec3(0.45,0.55,1.3),vec3(1.3,1.0,0.6),k)*pow(max(dot(n,H1),0.0),36.0)+a*mix(vec3(0.16,0.18,0.55),vec3(0.8,0.7,0.6),k)*smoothstep(-0.2,0.9,r.y+0.35*sin(r.x*5.0))); }
  #endif
  c+=a*vec3(2.6,0.80,0.12)*k*(1.0-k)*(uFront>0.0?2.0:0.0);
  #if NUM_POINT_LIGHTS > 0
  { vec3 vp=(viewMatrix*vec4(vW,1.0)).xyz, vn=(viewMatrix*vec4(n,0.0)).xyz, vv=normalize(-vp); IncidentLight il;
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
      getPointLightInfo( pointLights[ i ], vp, il ); c+=a*il.color*clamp((dot(vn,il.direction)+0.25)/1.25,0.0,1.0)*0.32;
      #ifdef SPEC
      c+=uSpec*il.color*pow(max(dot(vn,normalize(il.direction+vv)),0.0),40.0)*0.35;
      #endif
    }
    #pragma unroll_loop_end
  }
  #endif
  if(uDot>0.0){ vec3 l=uDotP-vW; float d=length(l); c+=a*vec3(3.2,1.02,0.17)*uDot*(0.45+0.55*max(dot(n,l/d),0.0))*(2.0/(1.0+d*d*0.075)); }
  c+=mix(a,vec3(0.55),0.45)*glow;
  if(vG.x>0.0){ float th=vG.y+(vG.x-0.5)*0.22; float on=smoothstep(th,th+0.02,uWin)*(1.0-0.85*k); c+=vec3(1.85,0.74,0.13)*(0.75+0.5*fract(vG.x*37.0))*on*(1.0+0.7*(1.0-smoothstep(th,th+0.10,uWin))); }
  gl_FragColor=vec4(haze(c,vW,k),uAlpha); ${OUT}
}`,
});

/* ---------------- building things out of coloured blocks, merged into one ---------------- */
type PO = { glow?: number; grad?: number; jit?: number; seed?: number; bend?: (v: THREE.Vector3) => void };
class Bag {
  l: THREE.BufferGeometry[] = [];
  put(geo: THREE.BufferGeometry, c: string | THREE.Color, p: V3 = [0, 0, 0], s: number | V3 = 1, r: V3 = [0, 0, 0], o: PO = {}) {
    const q = geo.index ? geo.toNonIndexed() : geo.clone(), pos = q.attributes.position, n = pos.count, col = new Float32Array(n * 3), gl = new Float32Array(n).fill(o.glow ?? 0), base = typeof c === "string" ? new THREE.Color(c) : c;
    q.computeBoundingBox(); const y0 = q.boundingBox!.min.y, h = Math.max(1e-6, q.boundingBox!.max.y - y0);
    for (let i = 0; i < n; i++) { const f = Math.floor(i / 6), k = (1 + (o.grad ?? 0) * ((pos.getY(i) - y0) / h - 0.5)) * (1 + (o.jit ?? 0) * (hash(f * 3.7 + (o.seed ?? 0)) - 0.5) * 2); col[i * 3] = base.r * k; col[i * 3 + 1] = base.g * k; col[i * 3 + 2] = base.b * k; }
    q.setAttribute("color", new THREE.BufferAttribute(col, 3)); q.setAttribute("aGlow", new THREE.BufferAttribute(gl, 1)); if (!q.attributes.uv) q.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)));
    this.l.push(q); return this;
  }
  box(w: number, h: number, d: number, c: string | THREE.Color, p: V3, r: V3 = [0, 0, 0], round = 0, o: PO = {}) { return round ? this.put(rbox(w, h, d, round), c, p, 1, r, o) : this.put(BOX, c, p, [w, h, d], r, o); }
  /** a stick from a to b */
  rod(a: V3, b: V3, r: number, c: string | THREE.Color, g: THREE.BufferGeometry = CYL6) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); return this.put(g, c, lerpV(a, b, 0.5), [r, L, r], [e.x, e.y, e.z]); }
  done(bend?: (v: THREE.Vector3) => void) { const m = mergeGeometries(this.l)!; if (bend) { const p = m.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); bend(v); p.setXYZ(i, v.x, v.y, v.z); } } m.computeBoundingSphere(); this.l.forEach((q) => q.dispose()); this.l = []; return m; }
}
const UP = new THREE.Vector3(0, 1, 0), BOX = new THREE.BoxGeometry(1, 1, 1), CYL6 = new THREE.CylinderGeometry(1, 1, 1, 7), CYL16 = new THREE.CylinderGeometry(1, 1, 1, 18), BALL8 = new THREE.SphereGeometry(1, 10, 8), BALL = new THREE.SphereGeometry(1, 22, 16), DISC = new THREE.CircleGeometry(1, 20), PLANE = new THREE.PlaneGeometry(1, 1), QUAD = new THREE.PlaneGeometry(2, 2);
const rbox = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * 0.49, h * 0.49, d * 0.49));
/** a lumpy ball: bushes, stones, clouds of leaves */
const lump = (detail: number, amp: number, seed: number, f = 2.1) => { const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + amp * (Math.sin(x * f + seed) * Math.sin(y * f * 1.2 + seed * 2) + 0.6 * Math.sin(z * f * 1.9 + seed * 3 + x)); p.setXYZ(i, x * k, y * k, z * k); } const n = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; };

/* ---------------- many copies ---------------- */
type Put = { p: V3; r?: V3; s: number | V3; c?: THREE.Color; th?: number };
const Many: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; list: Put[]; max?: number; still?: boolean; shadow?: boolean; receive?: boolean; order?: number }> = ({ g, m, list, max, still, shadow = false, receive = false, order }) => {
  const n = max ?? list.length, ref = useRef<THREE.InstancedMesh>(null), geo = useMemo(() => { const q = new THREE.BufferGeometry(); Object.entries(g.attributes).forEach(([k, v]) => q.setAttribute(k, v)); q.index = g.index; q.setAttribute("aTh", new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); return q; }, [g, n]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), I = ref.current!, th = geo.attributes.aTh as THREE.InstancedBufferAttribute, white = new THREE.Color(1, 1, 1);
    for (let i = 0; i < n; i++) { const q = list[i]; if (!q) { o.scale.setScalar(0); o.position.set(0, -999, 0); } else { o.position.set(...q.p); o.rotation.set(...(q.r ?? [0, 0, 0])); if (typeof q.s === "number") o.scale.setScalar(q.s); else o.scale.set(...q.s); th.setX(i, q.th ?? 0); } I.setColorAt(i, q?.c ?? white); o.updateMatrix(); I.setMatrixAt(i, o.matrix); }
    I.instanceMatrix.needsUpdate = true; I.instanceColor!.needsUpdate = true; th.needsUpdate = true;
  }, still ? [geo, list] : undefined);
  return <instancedMesh ref={ref} args={[geo, m, n]} frustumCulled={false} castShadow={shadow} receiveShadow={receive} renderOrder={order} />;
};
/** soft round billboards in one draw: glows (add), smoke and puffs (not add). `hot` gives them a flame-like core */
type Dot = { p: V3; s: number; c: [number, number, number]; a: number; y?: number };
const Dots: React.FC<{ list: Dot[]; max: number; add?: boolean; hot?: boolean; order?: number }> = ({ list, max, add = true, hot = false, order = 60 }) => {
  const { g, m } = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry(); g.index = QUAD.index; g.setAttribute("position", QUAD.attributes.position); g.setAttribute("aP", new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4)); g.setAttribute("aC", new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4)); g.setAttribute("aY", new THREE.InstancedBufferAttribute(new Float32Array(max).fill(1), 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { tN1: { value: baked().n1 } }, defines: hot ? { HOT: 1 } : {},
      vertexShader: `attribute vec4 aP,aC; attribute float aY; varying vec2 vU; varying vec4 vK; varying float vS; void main(){ vU=position.xy; vK=aC; vS=aP.x*0.37+aP.z*0.71; vec4 v=modelViewMatrix*vec4(aP.xyz,1.0); float s=length(modelMatrix[0].xyz); v.xy+=position.xy*aP.w*s*vec2(1.0,aY); gl_Position=projectionMatrix*v; }`,
      fragmentShader: `uniform sampler2D tN1; varying vec2 vU; varying vec4 vK; varying float vS; void main(){ float d=length(vU); if(d>1.0) discard; float a=pow(1.0-d,2.0);
        #ifdef HOT
        vec2 q=vec2(vU.x*(1.25+0.9*max(vU.y,0.0)*3.0),vU.y-0.05)*vec2(7.0,3.6); float f=smoothstep(1.0,0.35,length(q)); gl_FragColor=vec4(vK.rgb*(a*0.5)*vK.a+vec3(1.9,0.84,0.13)*f*vK.a,1.0);
        #else
        ${add ? "gl_FragColor=vec4(vK.rgb*a*vK.a,1.0);" : "float n=texture2D(tN1,vU*0.22+vec2(vS)).g; a=smoothstep(0.0,0.75,(1.0-d)*(0.5+n)); gl_FragColor=vec4(vK.rgb*(0.8+0.35*vU.y+0.2*n),a*vK.a);"}
        #endif
        ${OUT} }` });
    return { g, m };
  }, [max, add, hot]);
  useLayoutEffect(() => { const a = g.attributes.aP as THREE.InstancedBufferAttribute, b = g.attributes.aC as THREE.InstancedBufferAttribute, y = g.attributes.aY as THREE.InstancedBufferAttribute, n = Math.min(max, list.length); for (let i = 0; i < n; i++) { const q = list[i]; a.setXYZW(i, q.p[0], q.p[1], q.p[2], q.s); b.setXYZW(i, q.c[0], q.c[1], q.c[2], q.a); y.setX(i, q.y ?? 1); } g.instanceCount = n; a.needsUpdate = true; b.needsUpdate = true; y.needsUpdate = true; });
  return list.length ? <mesh geometry={g} material={m} frustumCulled={false} renderOrder={order} /> : null;
};

/* ---------------- lights for the characters: the same night and day the land is painted with ---------------- */
/** k = daylight at the hero, 0..1. Inside every set already; pass lights={false} to a set to bring your own */
export const Lights: React.FC<{ k: number; target?: V3; size?: number; shadow?: boolean; fill?: number }> = ({ k, target = [0, 0, 0], size = 5, shadow = true, fill = 1 }) => {
  const key = useMemo(() => { const l = new THREE.DirectionalLight(); l.shadow.mapSize.set(2048, 2048); l.shadow.radius = 3; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; return l; }, []);
  useLayoutEffect(() => {
    const d = new THREE.Vector3(-0.5, 0.78, 0.52).lerp(new THREE.Vector3(0.22, 0.92, 0.42), k).normalize().multiplyScalar(26);
    key.castShadow = shadow; key.color.set("#b4c4ff").lerp(new THREE.Color("#ffdca6"), k); key.intensity = lerp(1.75, 3.0, k) * fill; key.position.set(target[0] + d.x, target[1] + d.y, target[2] + d.z); key.target.position.set(...target); key.target.updateMatrixWorld();
    const c = key.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 1; c.far = 60; c.updateProjectionMatrix();
  });
  const mix = (a: string, b: string) => new THREE.Color(a).lerp(new THREE.Color(b), k);
  return <><RoomLight k={lerp(0.1, 0.22, k)} /><hemisphereLight args={[mix("#7f92ff", "#cfe6ff"), mix("#6a4ac0", "#d8a878"), lerp(1.35, 1.35, k) * fill]} /><primitive object={key} /><primitive object={key.target} /><directionalLight position={[target[0] + 2.5, target[1] + 5, target[2] - 7]} color={mix("#8a6cff", "#ffc46a")} intensity={lerp(1.5, 2.3, k) * fill} /></>;
};

/* ================================================================ the sky ================================================================ */
export const Sky: React.FC<{ t: number; day: number; sweep?: number; sun?: V3; stars?: number; clouds?: number }> = ({ t, day, sweep, sun = SUN, stars = 1, clouds = 1 }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...G, ...setNoise(), uSt: { value: 1 }, uCl: { value: 1 } },
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0); gl_Position=vec4(p.xy,p.w*0.999995,p.w); }`,
    fragmentShader: `${AIR} uniform float uSt,uCl; varying vec3 vD;
      float h21(vec2 p){ p=fract(p*vec2(0.1031,0.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
      vec3 star(vec3 d,float S,float th,float r){ vec3 p=d*S,i=floor(p),f=fract(p)-0.5; float a=h21(i.xy+i.z*17.3); if(a>th) return vec3(0.0); float b=h21(i.yz+i.x*9.7+4.0),c=h21(i.zx+i.y*13.1+8.0); vec3 o=(vec3(b,c,fract(a*91.0))-0.5)*0.62; float q=length(f-o); return mix(vec3(0.62,0.72,1.35),vec3(1.15,0.95,1.2),c)*(0.35+0.65*fract(b*37.0))*smoothstep(r,r*0.2,q)*(0.78+0.22*sin(uT*(1.5+3.0*c)+b*40.0)); }
      void main(){ vec3 d=normalize(vD), sd=normalize(uSunC-cameraPosition); float k=skyK(d,sd); vec3 nc=vec3(0.0),dc=vec3(0.0);
        if(k<0.999&&d.y>-0.35){ nc=nightAir(d,sd); float up=smoothstep(-0.01,0.16,d.y);
          vec3 nb=normalize(vec3(0.55,0.46,0.30)),u=normalize(cross(nb,vec3(0.0,0.0,1.0))),w=cross(nb,u); float b=dot(d,nb)-0.12; vec2 q=vec2(dot(d,u)+0.4*dot(d,w),b); float n=texture2D(tN1,q*0.42+0.2).g,n2=texture2D(tN1,q*1.7+0.6).g*0.7+texture2D(tN1,q*4.3).a*0.3; float band=exp(-pow(b/(0.10+0.16*n),2.0)); float dust=smoothstep(0.5,0.75,texture2D(tN1,q*vec2(0.6,0.95)-0.3).g)*exp(-pow(b/0.12,2.0));
          nc+=mix(vec3(0.03,0.06,0.30),vec3(0.30,0.12,0.42),smoothstep(0.35,0.75,n))*band*(0.12+2.3*n*n2*n2*2.0)*(1.0-0.75*dust)*up*0.80;
          
          vec3 s=star(d,40.0,0.26,0.105)*2.3+star(d,82.0,0.34,0.135)*1.25+star(d,150.0,0.24+0.3*band,0.19)*0.8; nc+=s*uSt*up*(1.0-smoothstep(0.0,0.3,k)); }
        if(k>0.001){ dc=dayAir(d,sd); float e=max(d.y,0.0); vec2 q=d.xz/(e+0.16); float n=texture2D(tN1,q*0.11+vec2(uT*0.0016,0.3)).g*0.66+texture2D(tN1,q*0.33+vec2(uT*0.003,0.0)).g*0.34; float c=smoothstep(0.58,0.74,n)*smoothstep(0.05,0.20,d.y)*uCl; float sh=texture2D(tN1,q*0.11+vec2(uT*0.0016,0.3)+normalize(sd.xz-d.xz+1e-3)*0.012).g; vec3 cc=mix(vec3(0.95,0.87,0.80),vec3(0.50,0.54,0.74),clamp((sh-0.55)*3.4,0.0,1.0)); cc=mix(cc,vec3(1.05,0.60,0.24),pow(max(dot(d,sd),0.0),40.0)*0.6); dc=mix(dc,cc,c*0.85); }
        vec3 c=mix(nc,dc,k); c+=vec3(0.95,0.27,0.07)*k*(1.0-k)*1.5*step(0.0,uSkyF); gl_FragColor=vec4(c,1.0); ${OUT} }`,
  }), []);
  useLayoutEffect(() => { G.uT.value = t; G.uSkyDay.value = clamp01(day); G.uSkyF.value = sweep === undefined || sweep <= 0 ? -1 : 0.04 + 0.5 * clamp01(sweep) + 3.6 * clamp01(sweep) ** 3; G.uSunC.value.set(...sun); m.uniforms.uSt.value = stars; m.uniforms.uCl.value = clouds; });
  return <mesh material={m} frustumCulled={false} renderOrder={40}><sphereGeometry args={[10, 40, 24]} /></mesh>;
};

/* ================================================================ THE SUN ================================================================ */
/** brightness of a bulb just switched off: a jump down, one stutter, then nothing. Use it for `day` too */
export const bulb = (tick: number) => (tick < 0 ? 1 : tick < 0.05 ? 1 + tick * 2 : tick < 0.12 ? lerp(1.1, 0.2, smooth((tick - 0.05) / 0.07)) : tick < 0.2 ? lerp(0.2, 0.52, smooth((tick - 0.12) / 0.08)) : 0.52 * (1 - smooth((tick - 0.2) / 0.26)));
const CR = Array.from({ length: 15 }).map((_, i) => { const y = 1 - (2 * (i + 0.5)) / 15, a = i * 2.39996 + 0.6 * hash(i), r = Math.sqrt(1 - y * y); return { d: new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)), r: 0.16 + 0.24 * hash(i * 7.3), k: 0.4 + 0.5 * hash(i * 3.1) }; });
const rockR = (v: THREE.Vector3) => {
  let h = 0.34 * Math.sin(v.x * 4.1 + 1) * Math.sin(v.y * 3.7 + 2) + 0.24 * Math.sin(v.z * 6.3 + v.x * 3) + 0.13 * Math.sin(v.y * 11 + v.z * 7) + 0.1 * Math.sin(v.x * 17 + v.y * 9);
  for (const c of CR) { const d = Math.acos(clamp01((v.dot(c.d) + 1) / 2) * 2 - 1) / c.r; if (d < 1.6) h += c.k * ((d < 1 ? d ** 3 - 1 : 0) + 0.42 * Math.exp(-(((d - 1.05) / 0.2) ** 2))); }
  return SUN_R + h * smooth((v.distanceTo(PDIR) - 0.1) / 0.22);
};
const sunG = lazy(() => {
  const g = new THREE.SphereGeometry(1, 150, 100), p = g.attributes.position as THREE.BufferAttribute, d = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); d[i * 3] = v.x; d[i * 3 + 1] = v.y; d[i * 3 + 2] = v.z; v.multiplyScalar(rockR(v)); p.setXYZ(i, v.x, v.y, v.z); }
  g.setAttribute("aD", new THREE.BufferAttribute(d, 3)); g.computeVertexNormals(); return g;
});
/** the fire's edge, the same sum in the shader and here (so flames stand exactly on it) */
const EDGE = 1.26, EDGE0 = 0.13;
const noiseAt = (e: THREE.Vector3, k: number, ch: number, o: number) => {
  const d = { x: 0.8 * e.x + 0.36 * e.y + 0.48 * e.z, y: -0.6 * e.x + 0.48 * e.y + 0.64 * e.z, z: -0.8 * e.y + 0.6 * e.z };
  const A = baked().A, w0 = [Math.abs(d.x) ** 5, Math.abs(d.y) ** 5, Math.abs(d.z) ** 5], s0 = w0[0] + w0[1] + w0[2], w = w0.map((q) => Math.max(0, q / s0 - 0.06)), s = w[0] + w[1] + w[2], f = (u: number, v: number) => A[(Math.floor(md(u) * NN) + Math.floor(md(v) * NN) * NN) * 4 + ch] / 255, P = [d.x * SUN_R * k + o, d.y * SUN_R * k + o, d.z * SUN_R * k + o];
  return (f(P[2], P[1]) * w[0] + f(P[0], P[2]) * w[1] + f(P[0], P[1]) * w[2]) / s;
};
const FRONT = `uniform float uLit,uOn,uPatch; uniform vec3 uFrom,uPD;
float edge(vec3 d){ return uLit*${EDGE.toFixed(3)}-${EDGE0.toFixed(3)}-acos(clamp(dot(d,uFrom),-1.0,1.0))/3.14159; }`;
const sunM = lazy(() => new THREE.ShaderMaterial({
  lights: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...G, ...setNoise(), uLit: { value: 0 }, uOn: { value: 1 }, uPatch: { value: 0 }, uFrom: { value: new THREE.Vector3(0, 1, 0) }, uPD: { value: PDIR }, uAft: { value: 0 }, uSpeck: { value: 0 }, uEmber: { value: 1 } },
  vertexShader: `${FRONT} attribute vec3 aD; varying vec3 vD,vN,vW; void main(){ vD=aD; float k=smoothstep(-0.02,0.05,edge(aD))*uOn; vec3 p=mix(position,aD*${SUN_R.toFixed(1)}*1.004,k); vN=normalize(mat3(modelMatrix)*mix(normal,aD,k)); vec4 w=modelMatrix*vec4(p,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `
#include <common>
#include <bsdfs>
#include <lights_pars_begin>
${LIT} ${FRONT} uniform sampler2D tN2; const vec3 R1=vec3(0.8,0.36,0.48),R2=vec3(-0.6,0.48,0.64),R3=vec3(0.0,-0.8,0.6); uniform float uAft,uSpeck,uEmber; varying vec3 vD,vN,vW;
vec4 tri(sampler2D s,vec3 p,vec3 w){ vec4 c=vec4(0.0); if(w.x>0.0) c+=texture2D(s,p.zy)*w.x; if(w.y>0.0) c+=texture2D(s,p.xz)*w.y; if(w.z>0.0) c+=texture2D(s,p.xy)*w.z; return c; }
vec4 triN(vec3 p,vec3 w,out vec3 g){ vec4 a=vec4(0.5),b=a,c=a; if(w.x>0.0) a=texture2D(tN2,p.zy); if(w.y>0.0) b=texture2D(tN2,p.xz); if(w.z>0.0) c=texture2D(tN2,p.xy); g=(vec3(0.0,a.g-0.5,a.r-0.5)*w.x+vec3(b.r-0.5,0.0,b.g-0.5)*w.y+vec3(c.r-0.5,c.g-0.5,0.0)*w.z)*2.0; return a*w.x+b*w.y+c*w.z; }
vec3 ramp(float v){ vec3 c=mix(vec3(0.46,0.045,0.002),vec3(0.92,0.215,0.008),smoothstep(0.05,0.36,v)); c=mix(c,vec3(1.18,0.47,0.028),smoothstep(0.32,0.62,v)); return mix(c,vec3(1.42,0.86,0.19),smoothstep(0.62,0.98,v)); }
void main(){
  vec3 d=normalize(vD), N=normalize(vN), V=normalize(cameraPosition-vW), q=vec3(dot(R1,d),dot(R2,d),dot(R3,d)), w=pow(abs(q),vec3(5.0)); w/=w.x+w.y+w.z; w=max(w-0.06,0.0); w/=w.x+w.y+w.z; vec3 P=q*${SUN_R.toFixed(1)};
  vec4 a=tri(tN1,P*0.046+0.17,w), c2=tri(tN1,P*0.31,w); float e=(a.g-0.5)*0.16+(c2.g-0.5)*0.045, f=edge(d)-e;
  float dp=length(d-uPD)*${SUN_R.toFixed(1)}, pr=min(uPatch,1.2); float fp=uPatch>0.0?(uPatch-dp-(a.g-0.5)*0.9*pr-(c2.g-0.5)*1.1*pr)/12.0:-1.0; float ff=max(f,fp);
  float lit=smoothstep(0.0,0.005,ff), sl=max(dot(N,V),0.0); vec3 col=vec3(0.0);
  float he=f>fp?uOn:1.0, on=lit*he;
  if(on<0.999){
    vec3 g1,g2; vec4 b=triN(P*0.052+0.4,w,g1), b2=triN(P*0.43+0.3,w,g2); g1=R1*g1.x+R2*g1.y+R3*g1.z; g2=R1*g2.x+R2*g2.y+R3*g2.z; vec3 n=normalize(N-g1*1.25-g2*0.55); float cav=smoothstep(0.15,0.75,b.b), rk=a.g*0.55+c2.a*0.45;
    vec3 alb=mix(vec3(0.040,0.030,0.046),vec3(0.190,0.150,0.190),rk)*(0.45+0.75*cav); float hot=smoothstep(-0.10,0.0,ff)*he;
    float fr=smoothstep(0.66,0.80,b.a*0.62+b2.a*0.34+0.10*d.y+0.12*(b2.b-0.4))*0.8*(1.0-he*smoothstep(-0.16,-0.03,ff))*(1.0-uAft); alb=mix(alb,vec3(0.36,0.48,0.80),fr*0.60);
    vec3 r=alb*lightN(n,V,1.0)*1.45; float rim=pow(1.0-max(dot(n,V),0.0),2.6); r+=vec3(0.115,0.095,0.46)*rim*(0.6+0.4*n.y); r+=vec3(0.5,0.65,1.3)*fr*smoothstep(0.80,0.93,c2.a)*0.35;
    #if NUM_POINT_LIGHTS > 0
    { vec3 vp=(viewMatrix*vec4(vW,1.0)).xyz, vn=(viewMatrix*vec4(n,0.0)).xyz, vv=normalize(-vp); IncidentLight il;
      #pragma unroll_loop_start
      for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) { getPointLightInfo( pointLights[ i ], vp, il ); r+=(alb*2.4*clamp((dot(vn,il.direction)+0.12)/1.12,0.0,1.0)+0.10*pow(max(dot(vn,normalize(il.direction+vv)),0.0),18.0))*il.color*0.32; }
      #pragma unroll_loop_end
    }
    #endif
    if(uDot>0.0){ vec3 l=uDotP-vW; float dd=length(l); r+=alb*vec3(3.0,1.15,0.28)*uDot*max(dot(n,l/dd),0.0)*(24.0/(1.0+dd*dd*0.16)); }
    float ck=a.r, br=0.55+0.45*sin(uT*0.9+a.g*9.0), wide=mix(0.085,mix(0.30,0.15,step(f,fp)),max(hot*hot,uAft*0.6)); float em=smoothstep(wide,0.0,ck)*smoothstep(0.38,0.62,c2.g*0.4+texture2D(tN1,P.xy*0.03+P.z*0.02).g*0.6+0.8*hot+0.5*uAft);
    r+=vec3(1.45,0.30,0.025)*em*(0.80*br*uEmber+1.1*hot*hot+0.8*uAft)*(1.0-fr*0.5);
    r+=vec3(0.95,0.11,0.006)*hot*hot*hot*(0.45+0.6*c2.g)+vec3(0.85,0.085,0.006)*uAft*uAft*(0.30+0.9*sl*c2.g);
    r+=vec3(2.6,1.3,0.32)*uSpeck*exp(-dp*dp*180.0)+vec3(1.3,0.36,0.05)*uSpeck*exp(-dp*3.2)*0.55;
    if(uPatch>0.0) r+=alb*vec3(6.0,1.6,0.25)*pr*exp(-max(dp-uPatch,0.0)*0.75);
    col=r; }
  if(on>0.001){
    float t=uT; vec4 c3=tri(tN1,P*0.33+vec3(t*0.02,t*0.035,-t*0.03)+(a.g-0.5)*0.12,w); vec4 m1=tri(tN1,P*0.047+vec3(t*0.007,-t*0.010,t*0.006),w), m2=tri(tN1,P*0.128+vec3(-t*0.016,-t*0.026,t*0.014)+(m1.g-0.5)*0.10,w);
    float v=0.42*m1.b+0.40*m2.b+0.60*(m1.g-0.5)+0.05+0.26*(c3.b-0.5); v=mix(v,v*0.72+0.02,1.0-smoothstep(0.0,0.65,sl)); float ed=1.0-smoothstep(0.0,f>fp?0.055:0.022,ff); v=mix(v,0.80+0.35*(c2.g-0.3),ed*0.8);
    vec3 fire=ramp(v)*mix(vec3(1.0,0.62,0.42),vec3(1.0),smoothstep(0.0,0.5,sl)); fire+=vec3(0.75,0.24,0.02)*pow(1.0-sl,3.0)*0.5;
    col=mix(col,fire,on); }
  gl_FragColor=vec4(mix(col,haze(col,vW,0.0),0.45*(1.0-on)),1.0); ${OUT}
}` }));

/** tongues of flame, each a leaning card with its own life */
type Tongue = { p: V3; a: V3; h: number; w: number; s: number; k: number };
const Tongues: React.FC<{ list: Tongue[]; max: number; t: number }> = ({ list, max, t }) => {
  const { g, m } = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 1, 1, 4); q.translate(0, 0.5, 0); g.index = q.index; g.setAttribute("position", q.attributes.position);
    for (const n of ["aP", "aA", "aK"]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { tN1: { value: baked().n1 }, uT: G.uT },
      vertexShader: `attribute vec4 aP,aA,aK; varying vec2 vU; varying vec4 vK; void main(){ vU=position.xy; vK=aK; vec3 p=(modelMatrix*vec4(aP.xyz,1.0)).xyz; float s=length(modelMatrix[0].xyz); vec3 A=normalize(aA.xyz), v=normalize(cameraPosition-p); vec3 X=cross(A,v); X/=max(length(X),0.05); p+=A*(position.y*1.08-0.08)*aA.w*s+X*position.x*aK.x*s; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0); }`,
      fragmentShader: `uniform sampler2D tN1; uniform float uT; varying vec2 vU; varying vec4 vK; void main(){ float y=vU.y, s=vK.y*7.3; float n=texture2D(tN1,vec2(vU.x*0.10+s,y*0.20-uT*0.42+s)).g-0.5, n2=texture2D(tN1,vec2(vU.x*0.25-s,y*0.42-uT*0.85+s*2.0)).g-0.5;
        float x=vU.x+(n*2.3+n2*0.8)*y; float wd=0.62*pow(1.0-y,0.85)*(0.45+0.75*smoothstep(0.0,0.22,y)); float q=wd-abs(x)+n2*0.35*(0.3+y); float a=smoothstep(0.0,0.16,q)*smoothstep(0.0,0.10,y); if(a<0.01) discard; float h=smoothstep(0.0,0.55,q)*(1.0-0.75*y);
        vec3 c=mix(vec3(0.95,0.13,0.006),vec3(1.25,0.44,0.025),smoothstep(0.05,0.42,h)); c=mix(c,vec3(1.55,0.95,0.24),smoothstep(0.45,0.90,h)); a*=vK.z*(1.0-0.55*y)*smoothstep(0.0,0.45,q+0.06); gl_FragColor=vec4(c*a,a*0.8); ${OUT} }` });
    return { g, m };
  }, [max]);
  useLayoutEffect(() => { G.uT.value = t; const P = g.attributes.aP as THREE.InstancedBufferAttribute, A = g.attributes.aA as THREE.InstancedBufferAttribute, K = g.attributes.aK as THREE.InstancedBufferAttribute, n = Math.min(max, list.length); for (let i = 0; i < n; i++) { const q = list[i]; P.setXYZW(i, ...q.p, 0); A.setXYZW(i, ...q.a, q.h); K.setXYZW(i, q.w, q.s, q.k, 0); } g.instanceCount = n; P.needsUpdate = A.needsUpdate = K.needsUpdate = true; });
  return list.length ? <mesh geometry={g} material={m} frustumCulled={false} renderOrder={55} /> : null;
};
/** corona, licking limb and god rays: one card behind the sun, bright only where the limb is already burning */
const coronaM = lazy(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tN1: { value: baked().n1 }, uT: G.uT, uLit: { value: 0 }, uOn: { value: 1 }, uPatch: { value: 0 }, uFrom: { value: new THREE.Vector3() }, uPD: { value: PDIR }, uRays: { value: 1 }, uAft: { value: 0 } },
  vertexShader: `varying vec2 vU; varying vec3 vR,vS; varying float vL; void main(){ vec3 c=modelMatrix[3].xyz; float s=length(modelMatrix[0].xyz); vec3 f=normalize(cameraPosition-c); vec3 r=normalize(cross(vec3(0.0,1.0,0.0),f)),u=cross(f,r); vR=r; vS=u; float D=length(cameraPosition-c)/s; vL=D/sqrt(max(D*D-${(SUN_R ** 2).toFixed(1)},1.0)); vU=position.xy*3.1; gl_Position=projectionMatrix*viewMatrix*vec4(c+(r*vU.x+u*vU.y)*${SUN_R.toFixed(1)}*s*vL,1.0); }`,
  fragmentShader: `uniform sampler2D tN1; uniform float uT,uRays,uAft; ${FRONT} varying vec2 vU; varying vec3 vR,vS; varying float vL; void main(){ float r=length(vU); if(r<0.93||r>3.1) discard; vec3 n=(vR*vU.x+vS*vU.y)/r; float L=smoothstep(-0.03,0.07,edge(n))*uOn; float A=max(L,0.35*uAft); float th=atan(vU.y,vU.x)/6.28318; float o=r-1.0;
    float n1=texture2D(tN1,vec2(th*3.0,o*0.32-uT*0.10)).g, n2=texture2D(tN1,vec2(th*7.0+0.3,o*0.75-uT*0.23)).g; float lick=smoothstep(0.0,0.30,(n1*0.62+n2*0.38)-0.30-o*2.7)*step(0.0,o+0.05);
    float ry=texture2D(tN1,vec2(th*2.0+uT*0.004,0.31)).g*texture2D(tN1,vec2(th*5.0-uT*0.007,0.77)).g; float ry2=texture2D(tN1,vec2(th*11.0+uT*0.01,0.13)).g; float fade=pow(max(1.0-o/2.1,0.0),1.6); float rays=smoothstep(0.17,0.42,ry)*(0.45+0.75*ry2)*fade;
    vec3 c=vec3(1.15,0.36,0.025)*lick*0.75+vec3(0.80,0.30,0.05)*exp(-max(o,0.0)*5.2)*0.55+vec3(0.70,0.33,0.08)*exp(-max(o,0.0)*2.6)*0.12*fade+vec3(0.80,0.42,0.12)*rays*0.36*uRays; gl_FragColor=vec4(c*A,1.0); ${OUT} }` }));
type SunP = { t: number; lit: number; from?: V3; patch?: number; speck?: number; tick?: number; at?: V3; s?: number; rays?: number; ember?: number; smoke?: number };
/** the giant sun. `patch` 1 = a burning spot about 1.5 m across. `smoke` 0..1 = a wisp from the spot when it dies */
export const Sun: React.FC<SunP> = ({ t, lit, from = [-0.82, -0.42, 0.4], patch = 0, speck = 0, tick, at = SUN, s = 1, rays = 1, ember = 1, smoke = 0 }) => {
  const m = sunM(), cm = coronaM(), F = new THREE.Vector3(...from).normalize(), off = tick !== undefined && tick >= 0, L = off ? 1 : clamp01(lit), on = off ? bulb(tick!) : 1, aft = off ? 1.0 * Math.exp(-Math.max(0, tick! - 0.08) * 2.6) * (1 - smooth((tick! - 0.5) / 1.1)) : 0, R = 1.5 * Math.max(0, patch) * (1 + 0.05 * Math.sin(t * 7) + 0.03 * Math.sin(t * 13));
  useLayoutEffect(() => { G.uT.value = t; G.uSunC.value.set(...at); for (const x of [m.uniforms, cm.uniforms]) { x.uLit.value = L; x.uOn.value = on; x.uPatch.value = R; x.uFrom.value.copy(F); x.uAft.value = aft; } m.uniforms.uSpeck.value = speck * (0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 9.1)); m.uniforms.uEmber.value = ember; cm.uniforms.uRays.value = rays; });
  const tongues: Tongue[] = [], u = new THREE.Vector3(0.3, 0.2, 1).cross(F).normalize(), v = F.clone().cross(u);
  if (!off && L > 0.02 && L < 0.99) for (let i = 0; i < 110; i++) {
    const life = 0.42 + 0.3 * hash(i * 3), q = t / life + hash(i * 7), cy = Math.floor(q), z = q - cy, az = (i / 110 + 0.02 * hash(i + cy * 5)) * Math.PI * 2, tan = u.clone().multiplyScalar(Math.cos(az)).addScaledVector(v, Math.sin(az)); let th = L * EDGE - EDGE0; const d = new THREE.Vector3(); let ok = true;
    for (let j = 0; j < 3; j++) { const T = clamp01(th) * Math.PI; d.copy(F).multiplyScalar(Math.cos(T)).addScaledVector(tan, Math.sin(T)); const e = (noiseAt(d, 0.046, 1, 0.17) - 0.5) * 0.16 + (noiseAt(d, 0.31, 1, 0) - 0.5) * 0.045; th = lerp(th, L * EDGE - EDGE0 - e, 0.7); if (th < 0 || th > 1) ok = false; }
    if (!ok) continue; const T = th * Math.PI, go = tan.clone().multiplyScalar(Math.cos(T)).addScaledVector(F, -Math.sin(T)), a = d.clone().multiplyScalar(0.62).addScaledVector(go, 0.55); a.y += 0.45; const k = Math.sin(Math.PI * z), h = (2.0 + 3.0 * hash(i * 11 + cy)) * (0.35 + 0.65 * k) * smooth(Math.sin(T) * 3 + 0.25);
    tongues.push({ p: d.multiplyScalar(SUN_R - 0.15).toArray() as V3, a: a.toArray() as V3, h, w: h * (0.34 + 0.14 * hash(i * 5)), s: hash(i * 13 + cy), k: Math.min(1, k * 2.2) });
  }
  if (R > 0.02) for (let i = 0; i < 26; i++) {
    const life = 0.3 + 0.22 * hash(i * 3), q = t / life + hash(i * 7), cy = Math.floor(q), z = q - cy, az = (i / 26 + 0.03 * hash(i + cy * 5)) * Math.PI * 2, X = new THREE.Vector3(1, 0, 0).addScaledVector(PDIR, -PDIR.x).normalize(), Z = PDIR.clone().cross(X), tan = X.multiplyScalar(Math.cos(az)).addScaledVector(Z, Math.sin(az)), inn = i % 3 ? 0.95 : 0.84, k = Math.sin(Math.PI * z), d = PDIR.clone().addScaledVector(tan, (R * inn) / SUN_R).normalize(), a = tan.clone().multiplyScalar(0.75).addScaledVector(PDIR, 0.5); a.y += 0.35; a.z += 0.25; const h = (0.16 + 0.42 * Math.min(1, R)) * (0.7 + 0.7 * hash(i * 11 + cy)) * (0.4 + 0.6 * k) * smooth(R * 5);
    tongues.push({ p: d.multiplyScalar(SUN_R - 0.02).toArray() as V3, a: a.toArray() as V3, h, w: h * 0.42, s: hash(i * 13 + cy), k: Math.min(1, k * 2.2) });
  }
  const pc = PDIR.clone().multiplyScalar(SUN_R + 0.06).toArray() as V3, glows: Dot[] = [], wisps: Dot[] = [], fl = 0.9 + 0.1 * Math.sin(t * 17) * Math.sin(t * 7.3);
  if (R > 0.01) glows.push({ p: pc, s: 0.5 + R * 2.1, c: [0.9, 0.22, 0.02], a: 0.30 * Math.min(1, R * 2) * fl });
  if (speck > 0.01) { glows.push({ p: pc, s: 0.55, c: [1.3, 0.46, 0.08], a: 0.8 * speck * fl }, { p: pc, s: 0.09, c: [2.4, 1.5, 0.6], a: 1.4 * speck }); for (let i = 0; i < 5; i++) { const z = md(t * 0.9 + i / 5); glows.push({ p: [pc[0] + 0.25 * (hash(i) - 0.5) + 0.05 * Math.sin(t * 5 + i), pc[1] - 0.05 - 0.35 * z, pc[2] + 0.15 * hash(i * 3)], s: 0.022, c: [2, 0.8, 0.15], a: speck * (1 - z) }); } }
  if (patch > 0.05) for (let i = 0; i < 16; i++) { const z = md(t * (0.7 + 0.5 * hash(i)) + hash(i * 3)), az = hash(i * 7) * 6.28, r = R * (0.3 + 0.9 * hash(i * 5)); glows.push({ p: [pc[0] + Math.cos(az) * r + 0.2 * Math.sin(t * 3 + i) * z, pc[1] - 0.05 + (0.5 * z - 1.5 * z * z) * 0.8, pc[2] + Math.abs(Math.sin(az)) * r + 0.5 * z], s: 0.03 * (1 - 0.6 * z), c: [2.2, 0.9, 0.16], a: (1 - z) * Math.min(1, patch * 3) }); }
  if (off && tick! > 0.12) for (let i = 0; i < 26; i++) { const age = tick! - 0.12 - i * 0.055; if (age <= 0) continue; const h = 7.5 * (1 - Math.exp(-age * 0.75)); wisps.push({ p: [0.4 + (0.5 + 0.35 * h) * Math.sin(h * 0.55 + i * 0.11 - t * 0.7), SUN_R - 0.6 + h * 1.35, 1.5], s: 0.5 + 0.34 * h, c: [0.62, 0.55, 0.95], a: 0.3 * Math.min(1, age * 4) * Math.exp(-age * 0.55) }); }
  if (smoke > 0.01) for (let i = 0; i < 14; i++) { const z = md(t * 0.42 + i / 14), y = 1.5 * z; wisps.push({ p: [pc[0] + 0.14 * Math.sin(y * 4 + t * 1.5) * (0.3 + z) + 0.5 * z, pc[1] - 0.06 + 0.12 * z, pc[2] + 0.15 + y], s: 0.07 + 0.26 * z, c: [0.55, 0.5, 0.85], a: 0.42 * smoke * Math.sin(Math.PI * Math.min(1, z * 1.15)) }); }
  return (
    <group position={at} scale={s}>
      <mesh geometry={sunG()} material={m} frustumCulled={false} />
      {(L > 0.01 || aft > 0.01) && <mesh geometry={QUAD} material={cm} frustumCulled={false} renderOrder={48} />}
      <Tongues list={tongues} max={140} t={t} /><Dots list={glows} max={40} order={58} /><Dots list={wisps} max={44} add={false} order={57} />
    </group>
  );
};

/* ================================================================ THE LAND: hill, quilt of fields, roads, town, lake, trees ================================================================ */
type Road = { p: V3[]; q: number[]; len: number };
/** every road, walked toward the hilltop. q = 0 where the town begins, 1 at the ladder */
const roads = lazy(() => {
  const at = (x: number, z: number): V3 => [x, groundY(x, z), z], crv = (l: [number, number][], step = 0.8) => { const c = new THREE.CatmullRomCurve3(l.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal"); return c.getSpacedPoints(Math.max(4, Math.round(c.getLength() / step))).map((v) => at(v.x, v.z)); };
  const spiral: [number, number][] = Array.from({ length: 64 }).map((_, i) => { const k = i / 63, a = k * Math.PI * 6.0 + 0.04, r = lerp(27.5, 2.7, Math.pow(k, 0.9)); return [r * Math.sin(a), r * Math.cos(a)]; });
  const trunk = crv([[-3.5, 84], [-6, 74], [-1.5, 64], [-5, 54], [-3.4, 44], [-1, 34], ...spiral]), sides: [[number, number][], number][] = [
    [[[-34, 70], [-24, 64], [-15, 60], [-3.4, 58.5]], 58.5], [[[30, 66], [20, 62], [10, 57], [-4.6, 52]], 52], [[[-40, 48], [-28, 50], [-16, 46], [-3.6, 44.5]], 44.5], [[[33, 52], [22, 51], [8, 49], [-4, 47]], 47],
    [[[-128, -70], [-92, -40], [-66, -8], [-42, 16], [-24, 32], [-1.2, 35]], 35], [[[132, -60], [92, -30], [62, 4], [40, 22], [22, 29], [4, 30], [0.4, 28.5]], 28.5], [[[-70, 110], [-46, 96], [-20, 86], [-3.5, 84]], 84], [[[80, 118], [44, 100], [16, 90], [-3.5, 84]], 84]];
  const cum = (p: V3[]) => { const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2])); return c; }, ct = cum(trunk), T = ct[ct.length - 1], Q = (left: number) => 1 - left / (T + 6);
  const out: Road[] = [{ p: trunk, q: ct.map((c) => Q(T - c)), len: T }];
  for (const [l, z] of sides) { const p = crv(l), c = cum(p), L = c[c.length - 1]; let j = 0, b = 1e9; for (let i = 0; i < 90; i++) { const d = Math.hypot(trunk[i][0] - l[l.length - 1][0], trunk[i][2] - z); if (d < b) { b = d; j = i; } } out.push({ p, q: c.map((x) => Q(T - ct[j] + L - x)), len: L }); }
  return out;
});
const nearRoad = (x: number, z: number, i0 = 0) => { let b = 1e9, bp: V3 = [0, 0, 0]; roads().forEach((r, i) => { if (i >= i0) for (const p of r.p) { const d = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (d < b) { b = d; bp = p; } } }); return { d: Math.sqrt(b), p: bp }; };
type Lot = { x: number; z: number; ry: number; s: number; k: number; th: number };
const lots = lazy(() => {
  const l: Lot[] = [], ok = (x: number, z: number, g: number) => l.every((q) => Math.hypot(q.x - x, q.z - z) > g);
  for (let i = 0; i < 900 && l.length < 128; i++) { const x = (hash(i * 3.1) - 0.5) * 62, z = 28 + 50 * hash(i * 5.3 + 1), n = nearRoad(x, z), lk = Math.hypot((x - LAKE.x) / (LAKE.rx + 2.6), (z - LAKE.z) / (LAKE.rz + 2.6)); if (n.d < 2.9 || n.d > 9 || lk < 1 || Math.hypot(x, z) < 31 || !ok(x, z, 3.9)) continue; l.push({ x, z, ry: Math.atan2(n.p[0] - x, n.p[2] - z) * 0.55, s: 0.92 + 0.34 * hash(i * 7), k: Math.floor(hash(i * 11) * 5), th: 0 }); }
  for (let i = 0; i < 700 && l.length < 175; i++) { const r = 14.5 + 16 * hash(i * 4.7), a = hash(i * 6.1 + 3) * 6.283, x = Math.sin(a) * r, z = Math.cos(a) * r, n = nearRoad(x, z); if (n.d < 2.45 || n.d > 4.6 || !ok(x, z, 4.0)) continue; l.push({ x, z, ry: Math.atan2(x, z) + (hash(i) - 0.5) * 0.5, s: 0.8 + 0.25 * hash(i * 7), k: Math.floor(hash(i * 11) * 5), th: 0 }); }
  const home = l.length; for (const [cx, cz, n, sp] of [[-46, 6, 9, 9], [44, 12, 8, 9], [-84, -34, 12, 13], [80, -26, 12, 13], [-34, -62, 10, 12], [38, -70, 11, 13], [0, -120, 14, 22], [-70, -150, 12, 20], [84, -160, 12, 20], [-60, 92, 8, 11], [56, 96, 8, 11]]) for (let i = 0, c = 0; i < 60 && c < n; i++) { const x = cx + (hash(i * 3 + cx) - 0.5) * 2 * sp, z = cz + (hash(i * 5 + cz) - 0.5) * 2 * sp; if (nearRoad(x, z).d < 3 || !ok(x, z, 4.6) || Math.hypot(x, z) < 33) continue; l.push({ x, z, ry: (hash(i + cx) - 0.5) * 1.4, s: 1.15 + 0.4 * hash(i * 7 + cz), k: Math.floor(hash(i * 11 + cx) * 5), th: 0 }); c++; }
  // one window, then three, then thirty, then everybody. The first ones are in the middle of the town
  const first = l.map((q, i) => ({ i, d: i < home ? Math.hypot(q.x + 5, q.z - 50) + 16 * hash(i * 9) : 40 + 30 * hash(i * 9) })).sort((a, b) => a.d - b.d); first.forEach((f, j) => { l[f.i].th = 0.02 + 0.74 * Math.pow((j + 0.6) / l.length, 0.4); });
  return l;
});
/** pictures painted once: the fields that repeat for ever, the near land with its roads, and a glow map (lights on the roads, light from windows) */
const landMap = lazy(() => {
  const FC = ["#7fae4e", "#94bd55", "#6a9c4c", "#a9c45c", "#dcc063", "#5d9150", "#8fb860", "#c99a5c", "#a58fd0", "#79b06a", "#e0cf7e", "#d98a78"], n = 8, F = 1024, u = F / n;
  const pt = (i: number, j: number): [number, number] => { const a = md(i / n) * n, b = md(j / n) * n; return [(i + 0.62 * (hash(a * 3.1 + b * 17.7) - 0.5)) * u, (j + 0.62 * (hash(a * 7.7 + b * 5.3 + 9) - 0.5)) * u]; };
  const fields = canvas(F, F, (x) => {
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) {
      const s = md(i / n) * n * 13 + md(j / n) * n * 31, c = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)]; x.save(); x.beginPath(); c.forEach((q, k) => (k ? x.lineTo(...q) : x.moveTo(...q))); x.closePath(); x.fillStyle = FC[Math.floor(hash(s + 3) * FC.length)]; x.fill(); x.clip();
      const a = hash(s * 1.7) * 3.14, cx = (i + 0.5) * u, cy = (j + 0.5) * u; x.translate(cx, cy); x.rotate(a); x.fillStyle = hash(s * 2.3) > 0.5 ? "rgba(255,250,190,0.17)" : "rgba(20,50,30,0.17)"; const st = 9 + 6 * hash(s * 4.1); if (hash(s * 5.9) > 0.25) for (let k = -16; k < 16; k++) x.fillRect(-u, k * st, 2 * u, st * 0.5); x.restore();
      x.strokeStyle = "#3f7040"; x.lineWidth = 7; x.lineCap = "round"; for (const [p, q] of [[c[0], c[1]], [c[0], c[3]]]) { x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.stroke(); for (let k = 0; k < 12; k++) { const m = (k + hash(k + s)) / 12; x.fillStyle = k % 2 ? "#4c8049" : "#35623b"; x.beginPath(); x.arc(lerp(p[0], q[0], m), lerp(p[1], q[1], m), 5 + 4 * hash(k * 3 + s), 0, 7); x.fill(); } }
    }
  });
  const S = 2048, k = S / 256, X = (v: number) => (v + 128) * k, blob = (x: CanvasRenderingContext2D, px: number, pz: number, r: number, c: string, c2 = c.replace(/[\d.]+\)$/, "0)")) => { const g = x.createRadialGradient(X(px), X(pz), 0, X(px), X(pz), r * k); g.addColorStop(0, c); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(X(px - r), X(pz - r), 2 * r * k, 2 * r * k); };
  const near = canvas(S, S, (x) => {
    x.drawImage(fields, 0, 0, S / 2, S / 2); x.drawImage(fields, S / 2, 0, S / 2, S / 2); x.drawImage(fields, 0, S / 2, S / 2, S / 2); x.drawImage(fields, S / 2, S / 2, S / 2, S / 2);
    // the town's soft meadow, then the hill
    for (let i = 0; i < 60; i++) blob(x, (hash(i * 3) - 0.5) * 60, 30 + 48 * hash(i * 5), 9 + 6 * hash(i), i % 2 ? "rgba(118,172,84,0.85)" : "rgba(136,184,88,0.85)");
    const g = x.createRadialGradient(X(0), X(0), 0, X(0), X(0), 33 * k); g.addColorStop(0, "#9fce63"); g.addColorStop(0.35, "#86bd58"); g.addColorStop(0.75, "#6ba851"); g.addColorStop(0.9, "#66a04e"); g.addColorStop(1, "rgba(102,160,78,0)"); x.fillStyle = g; x.beginPath(); x.arc(X(0), X(0), 33 * k, 0, 7); x.fill();
    for (let i = 0; i < 1100; i++) { const r = 31 * Math.sqrt(hash(i * 3.3)), a = hash(i * 7.9) * 6.283, l = 0.05 + 0.1 * hash(i); x.strokeStyle = i % 2 ? "rgba(206,232,120,0.30)" : "rgba(48,112,62,0.28)"; x.lineWidth = 1 + 2.4 * hash(i * 5); x.beginPath(); x.arc(X(0), X(0), r * k, a, a + l); x.stroke(); }
    // shore and shade under things
    x.fillStyle = "#cdbb84"; x.beginPath(); x.ellipse(X(LAKE.x), X(LAKE.z), (LAKE.rx + 1.1) * k, (LAKE.rz + 1.1) * k, 0, 0, 7); x.fill();
    const way = (w: number, c: string, dx = 0) => { x.strokeStyle = c; x.lineWidth = w * k; x.lineCap = x.lineJoin = "round"; for (const r of roads()) { x.beginPath(); r.p.forEach((p, i) => (i ? x.lineTo(X(p[0]) + dx, X(p[2])) : x.moveTo(X(p[0]) + dx, X(p[2])))); x.stroke(); } };
    way(3.0, "rgba(58,104,56,0.55)"); way(2.3, "#b99a68"); way(1.8, "#dcc290"); x.globalAlpha = 0.5; way(0.25, "#c4a672", 3); way(0.25, "#c4a672", -3); x.globalAlpha = 1;
    x.fillStyle = "#dcc290"; x.beginPath(); x.arc(X(0.4), X(0.7), 1.5 * k, 0, 7); x.fill(); x.fillStyle = "#cdb58c"; x.beginPath(); x.arc(X(-4), X(50), 5.4 * k, 0, 7); x.fill(); x.strokeStyle = "rgba(120,92,70,0.5)"; x.lineWidth = 2; for (let r = 1; r < 6; r++) { x.beginPath(); x.arc(X(-4), X(50), r * k * 0.95, 0, 7); x.stroke(); }
    for (const l of lots()) blob(x, l.x, l.z, 3.2 * l.s, "rgba(30,44,60,0.72)"); for (const q of woods()) blob(x, q.x, q.z, 1.9 * q.s, "rgba(24,54,44,0.62)");
  });
  // glow map: r = when the river of flames gets here, g = how much, b = window light, a = when that window lights
  const M = 512, mk = M / 256, D = new Uint8Array(M * M * 4), gw = new Float32Array(M * M), put = (px: number, pz: number, R: number, f: (i: number, d: number) => void) => { const cx = (px + 128) * mk, cz = (pz + 128) * mk, r = R * mk; for (let j = Math.max(0, Math.floor(cz - r)); j <= Math.min(M - 1, cz + r); j++) for (let i = Math.max(0, Math.floor(cx - r)); i <= Math.min(M - 1, cx + r); i++) { const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz) / r; if (d < 1) f(i + j * M, d); } };
  for (const r of roads()) for (let i = 0; i < r.p.length; i++) put(r.p[i][0], r.p[i][2], 3.4, (a, d) => { const v = (1 - d) ** 1.4; if (v > gw[a]) { gw[a] = v; D[a * 4] = clamp01(r.q[i]) * 250; D[a * 4 + 1] = v * 255; } });
  const bw = new Float32Array(M * M); for (const l of lots()) put(l.x, l.z, 5 * l.s, (a, d) => { const v = (1 - d) ** 1.5; if (v > bw[a]) { bw[a] = v; D[a * 4 + 2] = v * 255; D[a * 4 + 3] = l.th * 255; } });
  const glow = new THREE.DataTexture(D, M, M, THREE.RGBAFormat); glow.magFilter = glow.minFilter = THREE.LinearFilter; glow.needsUpdate = true;
  const t = (c: HTMLCanvasElement, w = false) => { const q = texOf(c, w); q.flipY = false; return q; };
  return { fields: t(fields, true), near: t(near), glow };
});
type Tree = { x: number; z: number; s: number; k: number; c: number };
const woods = lazy(() => {
  const l: Tree[] = [];
  for (let i = 0; i < 1500 && l.length < 330; i++) { const far = i % 3 !== 0, r = far ? 34 + 200 * hash(i * 3.7) ** 1.3 : 12 + 62 * hash(i * 3.7), a = hash(i * 9.1) * 6.283, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.sin(x * 0.07 + 1) * Math.sin(z * 0.06) < -0.15 && far) continue; if (r < 31 && (z > -4 || hash(i) > 0.35)) continue; if (nearRoad(x, z).d < 2.7 || Math.hypot((x - LAKE.x) / (LAKE.rx + 1.6), (z - LAKE.z) / (LAKE.rz + 1.6)) < 1 || lots().some((q) => Math.hypot(q.x - x, q.z - z) < 3)) continue; l.push({ x, z, s: (far ? 1.5 : 1) * (0.75 + 0.7 * hash(i * 13)), k: hash(i * 17) > 0.72 ? 1 : 0, c: hash(i * 19) }); }
  return l;
});
const landG = lazy(() => {
  const n = 168, g = new THREE.PlaneGeometry(2, 2, n, n), p = g.attributes.position as THREE.BufferAttribute, nm = g.attributes.normal as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute, w = (u: number) => Math.sign(u) * (u * u * 440 + Math.abs(u) * 14), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const x = w(p.getX(i)), z = w(-p.getY(i)), e = 0.35; p.setXYZ(i, x, groundY(x, z), z); v.set(groundY(x - e, z) - groundY(x + e, z), 2 * e, groundY(x, z - e) - groundY(x, z + e)).normalize(); nm.setXYZ(i, v.x, v.y, v.z); uv.setXY(i, x, z); }
  g.computeBoundingSphere(); return g;
});

/* ---------------- cottages: plump walls, a thatched cap with stepped rows, a crooked chimney ---------------- */
const WALL = ["#f0d9a8", "#e79a86", "#9cc4c8", "#e8bf72", "#b7a4dc", "#d9e0b4"], THATCH = ["#c0563f", "#5a63a8", "#a8643a", "#4a8a86", "#8a4a78", "#b8863c"], TRIM = ["#2f7f8a", "#c84a3c", "#e0a53c", "#4a6ab8", "#f2e4c4", "#7a4a9a"];
const ringG = (r0: number, y0: number, r1: number, y1: number, seg: number, sc: number) => { const v: number[] = [], P = (r: number, y: number, i: number): V3 => { const a = (i / seg) * Math.PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r]; }; for (let i = 0; i < seg; i++) { const a = P(r0, y0, i), b = P(r0, y0, i + 1), m = P(r0 * 1.02, y0 - sc, i + 0.5), c = P(r1, y1, i), d = P(r1, y1, i + 1); if (sc > 0) v.push(...a, ...m, ...c, ...m, ...d, ...c, ...m, ...b, ...d); else v.push(...a, ...b, ...c, ...b, ...d, ...c); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(v), 3)); g.computeVertexNormals(); return g; };
const archS = (w: number, h: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.closePath(); return s; };
const arch = (w: number, h: number, d: number) => new THREE.ExtrudeGeometry(archS(w, h), { depth: d, bevelEnabled: false, curveSegments: 7 });
/** front faces +z, about 2.7 m wide, 4 m to the tip. `lo` is the far-away version */
const cottage = (seed: number, lo: boolean) => {
  const B = new Bag(), H = (i: number) => hash(seed * 13.7 + i * 3.3), w = 1.18 + 0.22 * H(1), d = 1.0 + 0.15 * H(2), h = 1.55 + 0.5 * H(3), hr = 1.7 + 0.9 * H(4), wall = WALL[seed % 6], th = THATCH[(seed * 5 + 1) % 6], tr = TRIM[(seed * 3 + 2) % 6], bulge = (y: number) => 1 + 0.07 * Math.sin(Math.PI * clamp01(y / h));
  if (lo) B.put(new THREE.CylinderGeometry(1, 1.04, 1, 9, 1, true), wall, [0, h / 2, 0], [w * 1.04, h, d * 1.06], [0, 0, 0], { grad: 0.25 });
  else { const g = new RoundedBoxGeometry(2 * w, h + 0.1, 2 * d, 5, 0.42), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const k = bulge(p.getY(i) + h / 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); B.put(g, wall, [0, h / 2, 0], 1, [0, 0, 0], { grad: 0.22 }); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; B.put(rockG(i), i % 2 ? "#a3937f" : "#bcab94", [Math.sin(a) * (w * 0.98), 0.07 + 0.05 * H(i), Math.cos(a) * (d * 0.98)], [0.24, 0.16 + 0.07 * H(i + 9), 0.2]); } }
  const R = lo ? 4 : 9, seg = lo ? 9 : 26, cone = 0.35 + 0.5 * H(5), prof = (u: number): [number, number] => { const a = u * Math.PI * 0.5; return [1.4 * lerp(Math.cos(a) ** 0.85, (1 - u) ** 0.92, cone), h - 0.22 + hr * lerp(Math.sin(a), u ** 0.95, cone)]; };
  for (let i = 0; i < R; i++) { const a = prof(i / R), b = prof((i + 1) / R); B.put(ringG(a[0] * (lo ? 1.02 : 1.045), a[1] - 0.04, Math.max(0.02, b[0] * 0.99), b[1] + 0.02, seg, lo ? 0 : 0.055), C(th, 0.80 + 0.32 * ((i % 2) * 0.5 + (i / R) * 0.6)), [0, 0, 0], [w * 0.98, 1, d * 1.04], [0, (i % 2) * 0.12, 0], { jit: lo ? 0.08 : 0.13, seed: seed + i }); }
  if (!lo) { B.put(new THREE.TorusGeometry(1.36, 0.09, 7, 30), C(th, 0.62), [0, h - 0.25, 0], [w * 0.98, d * 1.04, 1], [Math.PI / 2, 0, 0]); B.put(BALL8, "#e8c25c", [0, h + hr - 0.16, 0], [0.09, 0.15, 0.09]); }
  B.put(DISC, C(th, 0.3), [0, h - 0.24, 0], [w * 1.36, d * 1.44, 1], [Math.PI / 2, 0, 0]);
  const zf = d * 1.06, dx = (H(6) - 0.5) * 0.3, dw = 0.62, dh = 1.12;
  if (lo) B.box(dw, dh, 0.1, C(tr, 0.8), [dx, dh / 2, zf - 0.02]);
  else { B.put(arch(dw + 0.22, dh + 0.11, 0.1), "#e9dcc0", [dx, 0, zf - 0.06]); B.put(arch(dw, dh, 0.09), tr, [dx, 0, zf - 0.01]); for (const x of [-0.15, 0.15]) B.box(0.02, dh * 0.8, 0.02, C(tr, 0.6), [dx + x, dh * 0.42, zf + 0.085]); B.put(BALL8, "#f0c860", [dx + 0.2, 0.52, zf + 0.11], 0.04); B.put(CYL16, "#a69bab", [dx, 0.04, zf + 0.22], [0.5, 0.1, 0.3]); B.put(DISC, "#ffffff", [dx, dh - 0.3, zf + 0.09], 0.13, [0, 0, 0], { glow: 0.5 + 0.5 * H(70) }); }
  let id = 0; const pane = (x: number, y: number, z: number, ry: number, r: number) => { const g = 0.5 + 0.5 * H(20 + id++), M = new THREE.Matrix4().makeRotationY(ry), at = (a: number, b: number, c: number): V3 => { const v = new THREE.Vector3(a, b, c).applyMatrix4(M); return [x + v.x, y + v.y, z + v.z]; };
    if (lo) { B.box(r * 2.2, r * 2.4, 0.06, "#efe2c6", at(0, 0, 0), [0, ry, 0]); B.put(PLANE, "#5a7fae", at(0, 0, 0.04), [r * 1.75, r * 1.95, 1], [0, ry, 0], { glow: g }); return; }
    B.put(new THREE.TorusGeometry(r, 0.055, 8, 22), "#efe2c6", at(0, 0, 0.03), 1, [0, ry, 0]); B.put(DISC, "#4f79ac", at(0, 0, 0.02), r, [0, ry, 0], { glow: g }); B.box(0.035, r * 2, 0.03, "#efe2c6", at(0, 0, 0.04), [0, ry, 0]); B.box(r * 2, 0.035, 0.03, "#efe2c6", at(0, 0, 0.04), [0, ry, 0]);
    if (Math.abs(ry) < 0.2 && y < h) { B.box(r * 2.3, 0.13, 0.17, TRIM[(seed + 1) % 6], at(0, -r - 0.12, 0.1), [0, ry, 0], 0.03); for (let i = 0; i < 6; i++) B.put(BALL8, ["#f0708a", "#f7c65a", "#f3efe2", "#a98be0"][(i + seed) % 4], at((i / 5 - 0.5) * r * 1.9, -r - 0.02 + 0.03 * (i % 2), 0.13), 0.062); } };
  const sx = dx > 0 ? -1 : 1; pane(dx + sx * 0.72, h * 0.56, zf * 0.985, 0, 0.23); pane(dx - sx * 0.68, h * 0.58, zf * 0.96, 0, 0.19); for (const q of [-1, 1]) pane(q * w * 1.055, h * 0.55, 0.1, (q * Math.PI) / 2, 0.22); pane(0.2, h * 0.55, -zf, Math.PI, 0.22);
  { const y = h + hr * 0.26, z = d * (lo ? 1.02 : 1.08); if (!lo) { B.put(CYL16, wall, [dx * 0.5, y, z - 0.3], [0.34, 0.9, 0.36], [Math.PI / 2, 0, 0]); B.put(new THREE.ConeGeometry(0.52, 0.42, 14), C(th, 0.95), [dx * 0.5, y + 0.44, z - 0.12], [1, 1, 1.2]); } pane(dx * 0.5, y, z + (lo ? 0 : 0.14), 0, 0.2); }
  const cx = (H(8) > 0.5 ? 1 : -1) * w * 0.55, cy = h + hr * 0.55; if (lo) B.box(0.3, 1.1, 0.3, "#a86a58", [cx, cy, -0.2]); else { for (let i = 0; i < 6; i++) B.box(0.32 + 0.04 * H(i), 0.19, 0.32, i % 2 ? "#a86a58" : "#bd7d64", [cx + 0.02 * i * (H(9) - 0.5) * 3, cy - 0.45 + i * 0.185, -0.25], [0, 0.2 * (H(i + 40) - 0.5), 0], 0.03); B.put(CYL16, "#7a4a4c", [cx, cy + 0.68, -0.25], [0.13, 0.22, 0.13]); }
  const top = h + hr, curl = (H(10) - 0.5) * 1.1, lean = (H(11) - 0.5) * 0.06;
  return B.done((v) => { const u = Math.max(0, (v.y - h) / hr); v.x += curl * u * u * 0.7 + lean * v.y; v.y -= 0.05 * u * u * top; });
};
const loKit = lazy(() => Array.from({ length: 5 }).map((_, i) => cottage(i + 1, true)));
const treeKit = lazy(() => [
  new Bag().put(CYL6, "#6d4a3a", [0, 0.6, 0], [0.13, 1.3, 0.13]).put(lump(1, 0.13, 1), "#ffffff", [0, 1.95, 0], [1.05, 1.15, 1.0], [0, 0, 0], { grad: 0.6 }).done(),
  new Bag().put(CYL6, "#6d4a3a", [0, 0.4, 0], [0.1, 0.9, 0.1]).put(new THREE.SphereGeometry(1, 8, 7), "#ffffff", [0, 2.15, 0], [0.56, 1.85, 0.56], [0, 0, 0], { grad: 0.6 }).done(),
]);
const TREEC = ["#5fa04e", "#7fb552", "#4a8c58", "#a4bf4e", "#e0a44a", "#e88f9a"];
const plainM = lazy(() => paint()), shadeM = lazy(() => paint({ spec: 0.35 })), landMat = lazy(() => paint({ land: true })), twoM = lazy(() => paint({ two: true }));

/* ---------------- the lake: a mirror that knows the sky, the hill, the sun and every warm light ---------------- */
const lakeM = lazy(() => new THREE.ShaderMaterial({ uniforms: { ...G, ...setNoise(), uLit: sunM().uniforms.uLit, uOn: sunM().uniforms.uOn, uPatch: sunM().uniforms.uPatch, uFrom: sunM().uniforms.uFrom, uPD: { value: PDIR } },
  vertexShader: `varying vec3 vW; varying vec2 vU; void main(){ vU=position.xy; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `${LIT} ${FRONT} varying vec3 vW; varying vec2 vU; void main(){ vec3 V=normalize(vW-cameraPosition); vec2 a=texture2D(tN1,vW.xz*vec2(0.022,0.16)+vec2(uT*0.006,uT*0.016)).ga,b=texture2D(tN1,vW.xz*vec2(0.055,0.42)-vec2(uT*0.011,uT*0.03)).ga; vec3 n=normalize(vec3((a.x+b.x-1.0)*0.05,1.0,(a.y+b.y-1.0)*0.13)); vec3 r=reflect(V,n); r.y=abs(r.y); float k=dayK(vW);
    vec3 c=air(r)*0.82+mix(vec3(0.02,0.04,0.16),vec3(0.03,0.10,0.14),k);
    vec3 oc=vW-uSunC; float B=dot(oc,r),D=B*B-dot(oc,oc)+${(SUN_R ** 2).toFixed(1)}; float gl=max(dot(normalize(uSunC-vW),r),0.0);
    if(D>0.0){ vec3 q=normalize(oc+r*(-B-sqrt(D))); float on=smoothstep(-0.02,0.03,edge(q))*uOn; vec3 rock=mix(vec3(0.05,0.045,0.13),vec3(0.13,0.11,0.42),pow(1.0-max(dot(q,-r),0.0),2.0))+vec3(0.5,0.10,0.01)*smoothstep(0.10,0.0,texture2D(tN1,q.xy*1.1).r)*0.5; c=mix(rock,vec3(1.55,0.82,0.16),on); } else c+=vec3(1.2,0.62,0.16)*pow(gl,14.0)*k*0.8;
    vec3 hc=vW-vec3(0.0,-14.0,0.0); vec3 S=vec3(1.0/19.0,1.0/13.2,1.0/19.0); vec3 o2=hc*S,d2=r*S; float A=dot(d2,d2),B2=dot(o2,d2),C2=dot(o2,o2)-1.0; if(B2*B2-A*C2>0.0&&B2<0.0) c=mix(vec3(0.045,0.05,0.20),vec3(0.13,0.26,0.10),k);
    vec3 l=uDotP-vW; float dd=length(l-r*dot(l,r)*1.0); c+=vec3(2.4,0.95,0.22)*uDot*exp(-abs(l.x-r.x/r.z*l.z)*0.9)*smoothstep(-3.0,6.0,l.y+20.0)*0.42*(0.6+0.8*b.x)*exp(-dd*0.05);
    c+=vec3(1.7,0.66,0.14)*clamp(uRiver*1.4-0.2,0.0,1.0)*smoothstep(0.50,0.72,a.x*0.4+b.x*0.6)*0.34; float e=length(vU); c+=mix(vec3(0.20,0.22,0.6),vec3(0.7,0.72,0.66),k)*smoothstep(0.93,1.0,e+0.03*sin(uT*1.4+vW.x))*0.6; c+=vec3(1.6,0.62,0.14)*k*(1.0-k)*2.0; gl_FragColor=vec4(haze(c,vW,k),1.0); ${OUT} }` }));
const lakeG = lazy(() => { const g = new THREE.CircleGeometry(1, 56), p = g.attributes.position as THREE.BufferAttribute; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5); p.setXY(i, p.getX(i) * k, p.getY(i) * k); } return g; });

/* ---------------- everything out there, in one piece ---------------- */
type LandP = { t: number; day: number; sweep?: number; windows?: number; river?: number; dot?: number; dotAt?: V3; town?: boolean; haze?: number; mist?: number; sun?: V3; s?: number; cut?: (x: number, z: number) => boolean; deep?: number };
const NDOT = 2700;
const flow = lazy(() => { const R = roads(), tot = R.reduce((a, r) => a + r.len, 0), l: { r: number; u: number; o: number; h: number }[] = []; for (let i = 0; i < NDOT; i++) { let x = ((i + 0.5) / NDOT) * tot, r = 0; while (x > R[r].len && r < R.length - 1) { x -= R[r].len; r++; } l.push({ r, u: x / R[r].len, o: hash(i * 3.7) - 0.5, h: hash(i * 5.1) }); } return l; });
const riverDots = (t: number, river: number): Dot[] => {
  if (river <= 0) return []; const R = roads(), out: Dot[] = [], f = river * 1.08;
  for (const d of flow()) { const r = R[d.r], u = md(d.u + (t * 5.5) / r.len), x = u * (r.p.length - 1), i = Math.min(r.p.length - 2, Math.floor(x)), k = x - i, q = lerp(r.q[i], r.q[i + 1], k), on = smooth((f - (q > 0 ? q : 0.12 * d.h)) / 0.05) * Math.min(1, u * 14, (1 - u) * (d.r ? 14 : 40)); if (on <= 0.01) continue; const a = r.p[i], b = r.p[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, o = d.o * 2.2, fl = 0.8 + 0.2 * Math.sin(t * (13 + 9 * d.h) + d.h * 40) * Math.sin(t * 5 + d.o * 30); out.push({ p: [lerp(a[0], b[0], k) + (-(b[2] - a[2]) / L) * o, lerp(a[1], b[1], k) + 1.0 + 0.12 * Math.abs(Math.sin(t * 7 + d.h * 30)), lerp(a[2], b[2], k) + ((b[0] - a[0]) / L) * o], s: (1.0 + 0.5 * d.h) * on, c: [1.1, 0.27, 0.022], a: 0.80 * fl }); }
  for (let i = 0; i < 170; i++) { const on = smooth((river - 0.84 - 0.13 * hash(i * 9)) / 0.03); if (on <= 0) continue; const a = hash(i * 3.3) * 6.283, r = 3 + 8.5 * Math.sqrt(hash(i * 7.7)), x = Math.sin(a) * r, z = Math.cos(a) * r; out.push({ p: [x, groundY(x, z) + 1.35 + 0.1 * Math.sin(t * 5 + i), z], s: 0.75 * on, c: [1.1, 0.28, 0.024], a: 0.8 * (0.8 + 0.2 * Math.sin(t * 15 + i * 7)) }); }
  return out;
};
const Land: React.FC<LandP> = ({ t, day, sweep, windows = 0, river = 0, dot = 0, dotAt, town = true, haze, mist, sun, s, cut, deep }) => {
  useLayoutEffect(() => setWorld({ t, day, sweep, windows, river, dot, dotAt, haze, mist, sun, s, deep }));
  const H = useMemo(() => loKit().map((_, k) => lots().filter((l) => l.k === k && (!cut || cut(l.x, l.z))).map((l): Put => ({ p: [l.x, groundY(l.x, l.z) - 0.06, l.z], r: [0, l.ry, 0], s: l.s, th: l.th, c: C("#ffffff", 0.82 + 0.3 * hash(l.x * 3 + l.z)) }))), [cut]);
  const T = useMemo(() => [0, 1].map((k) => woods().filter((q) => q.k === k && (!cut || cut(q.x, q.z))).map((q): Put => ({ p: [q.x, groundY(q.x, q.z) - 0.1, q.z], r: [0, q.c * 6, 0.05 * Math.sin(q.x)], s: [q.s, q.s * (0.9 + 0.3 * q.c), q.s], c: C(TREEC[Math.floor(q.c * 5.99)]) }))), [cut]);
  return (
    <>
      <mesh geometry={landG()} material={landMat()} frustumCulled={false} receiveShadow />
      {town && H.map((l, i) => l.length > 0 && <Many key={i} g={loKit()[i]} m={plainM()} list={l} still />)}
      {T.map((l, i) => l.length > 0 && <Many key={i} g={treeKit()[i]} m={plainM()} list={l} still />)}
      {!cut && <mesh geometry={lakeG()} material={lakeM()} position={[LAKE.x, LAKE.y, LAKE.z]} rotation={[-Math.PI / 2, 0, 0]} scale={[LAKE.rx, LAKE.rz, 1]} />}
      <Dots list={riverDots(t, river)} max={NDOT + 180} hot order={58} />
    </>
  );
};

/* ================================================================ close-up things on the hill ================================================================ */
const tuftG = lazy(() => { const v: number[] = [], c: number[] = [], n: number[] = []; for (let b = 0; b < 5; b++) { const a = b * 1.3 + 0.4, r = 0.05 * hash(b), h = 0.7 + 0.35 * hash(b * 3), w = 0.115, dx = Math.sin(a), dz = Math.cos(a), lean = 0.28 + 0.2 * hash(b * 7), P = (y: number, s: number): V3 => [dx * (r + lean * y * y) + dz * w * s * (1 - y * 0.85), y * h, dz * (r + lean * y * y) - dx * w * s * (1 - y * 0.85)]; const q: [V3, number][] = [[P(0, -1), 0], [P(0, 1), 0], [P(0.55, 1), 0.55], [P(0, -1), 0], [P(0.55, 1), 0.55], [P(0.55, -1), 0.55], [P(0.55, -1), 0.55], [P(0.55, 1), 0.55], [P(1, 0), 1]]; for (const [p, y] of q) { v.push(...p); const k = 0.86 + 0.55 * y; c.push(k * 0.95, k, k * 0.74); n.push(dx * 0.35, 1, dz * 0.35); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(v), 3)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(c), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n), 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((v.length / 3) * 2), 2)); g.setAttribute("aGlow", new THREE.BufferAttribute(new Float32Array(v.length / 3), 1)); g.normalizeNormals(); return g; });
const windM = lazy(() => paint({ wind: true, two: true })), flowerM = lazy(() => paint({ flower: true, two: true }));
const flowerG = lazy(() => { const B = new Bag(); B.rod([0, 0, 0], [0, 1, 0], 0.035, "#4f8f45"); B.put(DISC, "#5fa04e", [0.12, 0.3, 0], [0.16, 0.07, 1], [-1.0, 0, 0.5]); B.put(BALL8, "#f7c64a", [0, 1.03, 0], [0.14, 0.09, 0.14]); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283, g = new THREE.CircleGeometry(1, 7); B.put(g, "#ffffff", [Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3], [0.17, 0.25, 1], [-Math.PI / 2, 0, a], { glow: -1, grad: 0 }); } return B.done(); });
const FLOWC = ["#ff8fb0", "#fff2dc", "#ffd45a", "#b69cff", "#ff7f5c", "#8fd0ff"];
const Meadow: React.FC<{ n?: number; r0?: number; r1?: number; h?: number; flowers?: number; ground?: (x: number, z: number) => number; keep?: (x: number, z: number) => boolean; at?: [number, number] }> = ({ n = 6000, r0 = 0.5, r1 = 8.5, h = 0.15, flowers = 210, ground = groundY, keep, at = [0, 0] }) => {
  const [a, b] = useMemo(() => {
    const L: Put[] = [], F: Put[] = [];
    for (let i = 0; L.length < n && i < n * 3; i++) { const r = r0 + (r1 - r0) * hash(i * 3.3) ** 0.72, q = hash(i * 7.7 + 1) * 6.283, x = at[0] + Math.sin(q) * r, z = at[1] + Math.cos(q) * r; if (keep && !keep(x, z)) continue; const k = 0.7 + 0.7 * hash(i * 11), cl = 0.5 + 0.5 * Math.sin(x * 1.7 + 1) * Math.sin(z * 1.9), s = h * k * (0.75 + 0.5 * cl); L.push({ p: [x, ground(x, z) - 0.015, z], r: [0, hash(i) * 6.28, 0], s: [s * 1.25, s, s * 1.25], c: C(["#7fb84e", "#98c95a", "#6aa64a", "#b4d466"][Math.floor(hash(i * 13) * 4)], 0.95) }); }
    for (let i = 0; F.length < flowers && i < flowers * 4; i++) { const g = Math.floor(hash(i * 5.1) * 24), r = r0 + 0.5 + (r1 - r0) * 0.85 * hash(g * 3.9) ** 0.7, q = hash(g * 8.7) * 6.283, x = at[0] + Math.sin(q) * r + (hash(i * 3) - 0.5) * 1.3, z = at[1] + Math.cos(q) * r + (hash(i * 7) - 0.5) * 1.3; if (keep && !keep(x, z)) continue; const s = 0.27 + 0.17 * hash(i * 9); F.push({ p: [x, ground(x, z) - 0.02, z], r: [0.12 * (hash(i * 2) - 0.5), hash(i) * 6, 0.2 * (hash(i * 4) - 0.5)], s, th: hash(i * 15), c: C(FLOWC[g % 6]) }); }
    return [L, F];
  }, [n, r0, r1, h, flowers, ground, keep, at]);
  return <><Many g={tuftG()} m={windM()} list={a} still receive />{b.length > 0 && <Many g={flowerG()} m={flowerM()} list={b} still receive />}</>;
};
/** a wooden stepladder: it stands on its own, so nobody has to lean it on a star. `open` 1 = standing, 0 = folded for carrying */
const ladderG = lazy(() => {
  const F = new Bag(), K = new Bag(), W = "#c98a4e", D = "#a4683a", N = 0.92, zAt = (y: number) => lerp(N, 0, y / 3.6);
  for (const x of [-1, 1]) { F.rod([x * 0.36, 0, N], [x * 0.25, 3.6, 0.02], 0.043, W); K.rod([x * 0.34, -3.6, 0], [x * 0.24, -0.04, 0], 0.034, D); F.put(BALL8, "#5a4650", [x * 0.36, 0.02, N], [0.06, 0.05, 0.06]); K.put(BALL8, "#5a4650", [x * 0.34, -3.58, 0], [0.05, 0.05, 0.05]); }
  for (let i = 1; i < RUNGS; i++) { const y = (3.6 * i) / RUNGS, w = lerp(0.72, 0.5, y / 3.6); F.box(w, 0.045, 0.15, i % 2 ? W : C(W, 0.9), [0, y, zAt(y) - 0.02], [0, 0, 0.02 * (hash(i) - 0.5)], 0.015); }
  F.box(0.66, 0.07, 0.42, "#d99a58", [0, 3.565, -0.06], [0, 0, 0], 0.025); F.box(0.5, 0.05, 0.05, D, [0, 3.49, 0.14], [0, 0, 0]); for (const x of [-0.24, 0.24]) F.put(CYL16, "#d8b45a", [x * 1.12, 3.5, -0.06], [0.045, 0.05, 0.045], [0, 0, Math.PI / 2]); F.box(0.13, 0.09, 0.012, "#d8483c", [0.26, 1.2, 0.68], [0, 0, 0.4], 0, {}); F.box(0.13, 0.09, 0.012, "#d8483c", [0.26, 1.2, 0.685], [0, 0, -0.7], 0, {});
  for (let i = 1; i < 4; i++) K.rod([-0.31, -3.6 + i * 0.95, 0], [0.31, -3.6 + i * 0.95 + (i % 2 ? 0.5 : -0.1), 0], 0.022, D);
  return { front: F.done(), back: K.done(), rope: new Bag().rod([0, 0, 0], [0, 1, 0], 0.012, "#efe0bc").done() };
});
/** `at` = where it stands, straight under the top step's centre. `rx` tips it (carrying: about 1.4) */
export const Ladder: React.FC<{ at?: V3; rx?: number; ry?: number; rz?: number; open?: number; s?: number }> = ({ at = LADDER, rx = 0, ry = 0, rz = 0, open = 1, s = 1 }) => { const g = ladderG(), a = lerp(-0.27, 0.27, open); return (
  <group position={at} rotation={[rx, ry, rz]} scale={s}><mesh geometry={g.front} material={shadeM()} castShadow receiveShadow /><group position={[0, 3.55, -0.1]} rotation={[a, 0, 0]}><mesh geometry={g.back} material={shadeM()} castShadow receiveShadow /></group>
    {open > 0.05 && [-1, 1].map((x) => <mesh key={x} geometry={g.rope} material={shadeM()} position={[x * 0.33, 1.25, 0.6]} rotation={[-Math.PI / 2 - 0.12, 0, 0]} scale={[1, 1.32 * open, 1]} />)}</group>); };
const rockG = (seed: number, d = 1) => { const g = lump(d, 0.17, seed, 2.7), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.45) p.setY(i, -0.45); const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
const stoneBag = lazy(() => new Bag().put(rockG(4, 1), "#ffffff", [0, 0, 0], 1, [0, 0, 0], { grad: 0.5 }).done());
const STONES: Put[] = Array.from({ length: 26 }).map((_, i) => { const ring = i < 9, a = ring ? i * 0.7 + 0.45 + 0.2 * hash(i) : hash(i * 7) * 6.283, r = ring ? 2.9 + 0.5 * hash(i * 3) : 3 + 8 * hash(i * 5), x = Math.sin(a) * r, z = Math.cos(a) * r, s = (ring ? 0.2 : 0.14) + 0.26 * hash(i * 11) ** 2; return { p: [x, groundY(x, z) + s * 0.25, z] as V3, r: [0.4 * hash(i), hash(i * 3) * 6, 0.3 * hash(i * 9)] as V3, s: [s * 1.25, s * 0.85, s] as V3, c: C(["#a89a86", "#c2b29a", "#94877a"][i % 3]) }; }).filter((q) => !(Math.abs(q.p[0]) < 1.5 && q.p[2] > 0.4));
const signG = lazy(() => { const B = new Bag().rod([0, 0, 0], [0.03, 1.0, 0], 0.045, "#8a5a3a").rod([-0.02, 0.05, 0.1], [0.05, 0.3, -0.02], 0.03, "#7a4c32"); B.box(1.02, 0.56, 0.07, "#b98250", [0, 0.92, 0.06], [0, 0, 0], 0.03); return B.done(); });
const signT = lazy(() => texOf(canvas(512, 272, (x) => { x.fillStyle = "#c99560"; x.fillRect(0, 0, 512, 272); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(90,50,24,${0.08 + 0.1 * hash(i)})`; x.fillRect(0, hash(i * 3) * 272, 512, 1 + 3 * hash(i * 7)); } x.strokeStyle = "#7a4a28"; x.lineWidth = 9; x.strokeRect(12, 12, 488, 248); x.fillStyle = "#43261a"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 66px Inter, sans-serif"; x.fillText("DO NOT", 256, 84); x.fillText("TOUCH THE SUN", 256, 180, 440); })));
const signM = lazy(() => paint({ map: signT() }));
const noGrass = (x: number, z: number) => Math.hypot(x - 0.45, z - 0.4) > 1.15 && !(Math.abs(x - 0.25 - 0.3 * Math.sin(z * 0.5)) < 0.6 && z > 0) && nearRoad(x, z).d > 0.9;
const KEEPG = noGrass;
/** cold sparkles at night, golden pollen by day */
const Air: React.FC<{ t: number; k: number; at?: V3; box?: V3; n?: number }> = ({ t, k, at = [0, 1.6, 0.5], box = [7, 4, 6], n = 46 }) => <Dots max={n} order={59} list={Array.from({ length: n }).map((_, i): Dot => { const x = md(hash(i * 3) + t * 0.012 * (hash(i) - 0.3)), y = md(hash(i * 5) + t * lerp(-0.02, 0.018, k) * (0.5 + hash(i * 9))), z = hash(i * 7), e = Math.sin(Math.PI * x) * Math.sin(Math.PI * y); return { p: [at[0] + (x - 0.5) * box[0] + 0.12 * Math.sin(t * 0.8 + i), at[1] + (y - 0.5) * box[1] + 0.08 * Math.sin(t * 1.1 + i * 2), at[2] + (z - 0.5) * box[2]], s: 0.022 + 0.03 * hash(i * 11), c: k > 0.5 ? [1.2, 0.8, 0.35] : [0.5, 0.6, 1.5], a: e * (0.35 + 0.4 * Math.sin(t * (1 + 2 * hash(i)) + i) ** 2) }; })} />;

type HillP = { t: number; day: number; sweep?: number; windows?: number; river?: number; dot?: number; dotAt?: V3; ladder?: boolean; lights?: boolean; sign?: boolean; grass?: number; town?: boolean; children?: React.ReactNode };
/** the hilltop. Also shows the whole country below it, so it works from any angle. Draw <Sky/> and <Sun/> next to it */
export const Hill: React.FC<HillP> = ({ t, day, sweep, windows = 0, river = 0, dot = 0, dotAt, ladder = true, lights = true, sign = true, grass = 6000, town = true, children }) => {
  const k = dayLevel(day, sweep, [0, 1, 0]);
  return (
    <>
      <Land t={t} day={day} sweep={sweep} windows={windows} river={river} dot={dot} dotAt={dotAt} town={town} />
      <Meadow n={grass} keep={KEEPG} />
      <Many g={stoneBag()} m={shadeM()} list={STONES} still receive shadow />
      {ladder && <Ladder at={LADDER} />}
      {sign && <group position={[-1.75, 0, -0.9]} rotation={[0, 0.42, 0.06]}><mesh geometry={signG()} material={shadeM()} castShadow receiveShadow /><mesh geometry={PLANE} material={signM()} position={[0, 0.92, 0.1]} scale={[0.96, 0.5, 1]} /></group>}
      <Air t={t} k={k} />
      {lights && <Lights k={k} />}
      {children}
    </>
  );
};

/* ================================================================ the enormous wide view ================================================================ */
/** `dot` 0..1 = the one warm light on the hilltop. Draw <Sky/> and <Sun/> next to it. Good cameras: [0,30,95] to [0,6,0] at fov 45 */
export const Country: React.FC<{ t: number; day: number; sweep?: number; windows?: number; river?: number; dot?: number | boolean; dotAt?: V3; haze?: number; children?: React.ReactNode }> = ({ t, day, sweep, windows = 0, river = 0, dot = 0, dotAt = [0.2, 1.0, 1.2], haze = 0.0019, children }) => {
  const d = dot === true ? 1 : dot || 0, fl = 0.93 + 0.07 * Math.sin(t * 11) * Math.sin(t * 6.3);
  return (
    <>
      <Land t={t} day={day} sweep={sweep} windows={windows} river={river} dot={d * fl} dotAt={dotAt} haze={haze} deep={0.74} />
      {d > 0.01 && <Dots max={4} order={59} list={[{ p: dotAt, s: 19, c: [1.0, 0.27, 0.03], a: 0.55 * d * fl }, { p: dotAt, s: 5.2, c: [1.7, 0.56, 0.07], a: 0.85 * d * fl }, { p: dotAt, s: 1.25, c: [3.4, 2.1, 0.8], a: 1.9 * d }]} />}
      {children}
    </>
  );
};

/* ================================================================ street level: the opening ================================================================ */
const flat0 = () => 0;
const vTex = lazy(() => { const t = texOf(canvas(1024, 1024, (x) => {
  const k = 1024 / 34, X = (v: number) => 512 + v * k; x.fillStyle = "#86bd58"; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) { x.strokeStyle = i % 2 ? "rgba(206,232,120,0.28)" : "rgba(48,112,62,0.25)"; x.lineWidth = 2 + 4 * hash(i * 5); const a = hash(i * 3) * 1024, b = hash(i * 7) * 1024; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 14, b - 7, a + 30, b); x.stroke(); }
  const road = (w: number, c: string) => { x.strokeStyle = c; x.lineWidth = w * k; x.lineCap = "round"; x.beginPath(); x.moveTo(X(0), X(17)); x.quadraticCurveTo(X(0.5), X(6), X(0), X(0)); x.quadraticCurveTo(X(-0.4), X(-9), X(0.2), X(-18)); x.stroke(); x.beginPath(); x.moveTo(X(-17), X(0.6)); x.quadraticCurveTo(X(0), X(-1.2), X(17), X(0.8)); x.stroke(); };
  road(2.7, "#6f9a4e"); road(2.3, "#b99a68"); road(2.0, "#dcc290"); x.fillStyle = "#b99a68"; x.beginPath(); x.arc(X(0), X(0), 2.75 * k, 0, 7); x.fill(); x.fillStyle = "#dcc290"; x.beginPath(); x.arc(X(0), X(0), 2.6 * k, 0, 7); x.fill();
  for (let i = 0; i < 1500; i++) { const u = hash(i * 3.1), al = i % 3 > 0, px = al ? (hash(i * 7) - 0.5) * 2.0 + 0.3 * Math.sin(u * 9) * 0.4 : -17 + 34 * u, pz = al ? -18 + 35 * u : (hash(i * 7) - 0.5) * 2 - 0.3, h = hash(i * 5); x.fillStyle = ["rgba(190,158,112,0.7)", "rgba(238,216,170,0.75)", "rgba(150,122,92,0.5)"][i % 3 === 0 ? 1 : Math.floor(h * 3)]; x.beginPath(); x.ellipse(X(px), X(pz), 1.5 + 4 * h * h, 1.2 + 2.8 * h * h, h * 3, 0, 7); x.fill(); }
  for (const e of [-1.05, 1.05]) for (let i = 0; i < 90; i++) { const pz = -18 + 35 * hash(i * 3 + e), px = e * (1 + 0.16 * (hash(i * 5) - 0.5)); x.fillStyle = i % 2 ? "#7fb450" : "#6fa34a"; x.beginPath(); x.ellipse(X(px), X(pz), 5 + 8 * hash(i), 8 + 8 * hash(i * 9), 0, 0, 7); x.fill(); }
  for (let r = 0; r < 9; r++) { const n = Math.max(1, Math.round(r * 6.3)); for (let i = 0; i < n; i++) { const a = ((i + 0.5 * (r % 2)) / n) * 6.283, h = hash(i * 3 + r * 17); x.fillStyle = ["#cdb088", "#e6cfa0", "#d6bd98", "#c7a988"][Math.floor(h * 4)]; x.save(); x.translate(X(Math.cos(a) * r * 0.29), X(Math.sin(a) * r * 0.29)); x.rotate(a); x.beginPath(); x.roundRect(-0.13 * k, -0.12 * k, 0.255 * k, 0.24 * k, 2.5); x.fill(); x.restore(); } }
  for (const q of VLOTS) { const g = x.createRadialGradient(X(q[0]), X(q[1]), 0, X(q[0]), X(q[1]), 2.7 * q[3] * k); g.addColorStop(0, "rgba(26,44,60,0.8)"); g.addColorStop(0.6, "rgba(26,44,60,0.55)"); g.addColorStop(1, "rgba(26,44,60,0)"); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024); }
})); t.flipY = false; return t; });
/** x, z, turn, size, seed */
const VLOTS: [number, number, number, number, number][] = [[-3.15, -5.4, 0.42, 0.95, 1], [3.2, -5.9, -0.4, 1.02, 2], [-2.95, -10.6, 0.3, 0.92, 9], [2.95, -11.2, -0.32, 0.95, 4], [-6.9, -3.2, 0.95, 1.05, 5], [7.1, -3.0, -0.95, 1.0, 12], [-6.6, -10.5, 0.5, 1.0, 14], [6.8, -11.0, -0.5, 1.05, 7]];
const hiKit = lazy(() => VLOTS.map((q) => cottage(q[4], false)));
const vGround = lazy(() => { const g = new THREE.CircleGeometry(17, 64, 0, Math.PI * 2); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute, u = g.attributes.uv as THREE.BufferAttribute, r2 = new THREE.RingGeometry(17, 20, 64, 1); r2.rotateX(-Math.PI / 2); const q = r2.attributes.position as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) if (Math.hypot(q.getX(i), q.getZ(i)) > 18) q.setY(i, -1.2); const fix = (a: THREE.BufferAttribute, b: THREE.BufferAttribute) => { for (let i = 0; i < a.count; i++) b.setXY(i, a.getX(i) / 34 + 0.5, a.getZ(i) / 34 + 0.5); }; fix(p, u); fix(q, r2.attributes.uv as THREE.BufferAttribute); const m = mergeGeometries([g.toNonIndexed(), r2.toNonIndexed()])!; m.setAttribute("color", new THREE.BufferAttribute(new Float32Array(m.attributes.position.count * 3).fill(1), 3)); return m; });
const vMat = lazy(() => paint({ map: vTex() }));
const flagG = lazy(() => { const s = new THREE.Shape(); s.moveTo(-0.13, 0); s.lineTo(0.13, 0); s.lineTo(0, -0.27); s.closePath(); return new Bag().put(new THREE.ShapeGeometry(s), "#ffffff").done(); });
const FLAGC = ["#e8574a", "#f4c04a", "#4fa39a", "#f3ead2", "#8a78d8"];
const LINES: [V3, V3, number][] = [[[-2.0, 3.0, -4.5], [2.05, 3.15, -4.9], 0.62], [[-1.9, 3.05, -9.6], [1.95, 3.2, -10.1], 0.6]];
const hatG = lazy(() => new Bag().put(new THREE.ConeGeometry(0.075, 0.17, 12), "#f0708a", [0, 0.085, 0]).put(new THREE.TorusGeometry(0.055, 0.011, 5, 14), "#fff0d0", [0, 0.06, 0], 1, [Math.PI / 2, 0, 0]).put(BALL8, "#ffd45a", [0, 0.18, 0], 0.026).done());
const partyG = lazy(() => {
  const B = new Bag(), s = new THREE.CylinderGeometry(0.42, 0.52, 0.36, 26, 1, true), p = s.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + 0.07 * Math.sin(a * 9); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } s.computeVertexNormals();
  B.put(s, "#f6ecd6", [0, 0.44, 0], 1, [0, 0, 0], { grad: 0.3 }); B.put(CYL16, "#fbf3e0", [0, 0.625, 0], [0.425, 0.02, 0.425]); B.put(CYL16, "#8a5a3a", [0, 0.2, 0], [0.06, 0.4, 0.06]); B.put(CYL16, "#e99ab0", [0, 0.645, 0], [0.17, 0.014, 0.17]);
  B.put(CYL16, "#c98a5a", [0, 0.70, 0], [0.13, 0.10, 0.13]); B.put(CYL16, "#ffd9e2", [0, 0.765, 0], [0.138, 0.05, 0.138]); B.put(CYL6, "#8fd0ff", [0, 0.84, 0], [0.012, 0.11, 0.012]); B.put(CYL6, "#3a2c34", [0, 0.905, 0], [0.004, 0.03, 0.004]);
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.75, x = Math.sin(a) * 0.86, z = Math.cos(a) * 0.86; B.put(CYL16, FLAGC[i], [x, 0.29, z], [0.17, 0.05, 0.17]); for (let j = 0; j < 3; j++) { const b = j * 2.09 + a; B.rod([x + Math.sin(b) * 0.15, 0, z + Math.cos(b) * 0.15], [x + Math.sin(b) * 0.09, 0.28, z + Math.cos(b) * 0.09], 0.017, "#8a5a3a"); } }
  return B.done(); });
const balloonG = lazy(() => new Bag().put(BALL, "#ffffff", [0, 0, 0], [0.17, 0.21, 0.17], [0, 0, 0], { grad: 0.25 }).put(new THREE.ConeGeometry(0.03, 0.05, 7), "#ffffff", [0, -0.225, 0]).done());
const lampG = lazy(() => { const B = new Bag().put(CYL16, "#4a4468", [0, 0.08, 0], [0.14, 0.16, 0.14]).rod([0, 0.1, 0], [0, 2.1, 0], 0.04, "#5a5480"); B.put(new THREE.CylinderGeometry(0.15, 0.1, 0.3, 6), "#9fb8d8", [0, 2.28, 0]); B.put(new THREE.ConeGeometry(0.24, 0.18, 6), "#4a4468", [0, 2.52, 0]); B.put(BALL8, "#e8c25c", [0, 2.64, 0], 0.035); for (let i = 0; i < 6; i++) { const a = i * 1.047; B.rod([Math.sin(a) * 0.1, 2.12, Math.cos(a) * 0.1], [Math.sin(a) * 0.155, 2.44, Math.cos(a) * 0.155], 0.012, "#4a4468"); } return B.done(); });
const bigTreeG = lazy(() => { const B = new Bag().rod([0, 0, 0], [0.12, 1.5, 0], 0.17, "#7a5240", CYL16).rod([0.1, 1.1, 0], [0.75, 1.95, 0.1], 0.075, "#7a5240").rod([0.08, 1.2, 0], [-0.6, 2.0, -0.1], 0.07, "#7a5240"); [[0, 2.6, 0, 0.95], [0.8, 2.2, 0.1, 0.62], [-0.75, 2.25, 0, 0.66], [0.3, 3.1, -0.2, 0.62], [-0.3, 2.2, 0.55, 0.5]].forEach(([x, y, z, s], i) => B.put(lump(2, 0.12, i + 2, 3.1), C(["#6fae4e", "#86bf55", "#5f9e4c", "#9acb5c", "#7ab552"][i]), [x, y, z], s, [0, i, 0], { grad: 0.55 })); return B.done(); });
export type VillageP = { t: number; day: number; sweep?: number; lit?: number; tick?: number; from?: V3; windows?: number; dot?: number; river?: number; lights?: boolean; /** a bigger sun, and how much higher it hangs */ sunK?: number; sunUp?: number; /** where the birthday table stands */ party?: V3; children?: React.ReactNode };
/** the village green. Sky, hill and sun are already inside (the sun at VSUN). Pip at [0,0,0]. A camera near [0.2,0.75,3] looking a little up has the sun right over his head */
export const Village: React.FC<VillageP> = ({ t, day, sweep, lit, tick, from, windows = 0, dot = 0, river = 0, lights = true, sunK = 1, sunUp = 0, party = [-2.4, 0, -2.2], children }) => {
  const VSUN2 = useMemo((): V3 => [VSUN[0], VSUN[1] + sunUp, VSUN[2]], [sunUp]);
  const cut = useMemo(() => (x: number, z: number) => z < 33 && Math.abs(x) < 60 && z > -90, []), keep = useMemo(() => (x: number, z: number) => Math.hypot(x, z) > 2.9 && Math.abs(x) > 1.25 && Math.abs(z + 0.2) > 1.2 && VLOTS.every((q) => Math.hypot(q[0] - x, q[1] - z) > 1.45), []), at = useMemo((): [number, number] => [0, -2.5], []);
  const flags: Put[] = LINES.flatMap(([a, b, sag], j) => Array.from({ length: 11 }).map((_, i): Put => { const u = (i + 0.5) / 11, p = lerpV(a, b, u); return { p: [p[0], p[1] - sag * 4 * u * (1 - u), p[2] + 0.05 * Math.sin(t * 1.7 + u * 4)], r: [0.35 * Math.sin(t * 2.6 + i * 0.7 + j) + 0.12, 0, (u - 0.5) * 1.0 + 0.08 * Math.sin(t * 2 + i)], s: 1, c: C(FLAGC[(i + j) % 5]) }; }));
  const rope = useMemo(() => { const B = new Bag(); for (const [a, b, sag] of LINES) { const P = (u: number): V3 => { const p = lerpV(a, b, u); return [p[0], p[1] - sag * 4 * u * (1 - u), p[2]]; }; for (let i = 0; i < 14; i++) B.rod(P(i / 14), P((i + 1) / 14), 0.011, "#e9dcc0"); } return B.done(); }, []);
  return (
    <>
      <Sky t={t} day={day} sweep={sweep} sun={VSUN2} />
      <group position={[VHILL[0], VHILL[1] - 0.32, VHILL[2]]} scale={VS}><Land t={t} day={day} sweep={sweep} windows={windows} river={river} dot={dot} dotAt={[VHILL[0], VHILL[1] + 1, VHILL[2] + 1]} haze={0.0026} mist={0.6} sun={VSUN2} s={VS} cut={cut} /></group>
      <Sun t={t} lit={lit ?? (day > 0.5 ? 1 : 0)} tick={tick} from={from} at={VSUN2} s={VS * sunK} />
      <mesh geometry={vGround()} material={vMat()} receiveShadow />
      {hiKit().map((g, i) => <mesh key={i} geometry={g} material={plainM()} position={[VLOTS[i][0], 0, VLOTS[i][1]]} rotation={[0, VLOTS[i][2], 0]} scale={VLOTS[i][3]} castShadow={i < 2} />)}
      <Meadow n={2000} r0={0} r1={10} h={0.13} flowers={110} ground={flat0} keep={keep} at={at} />
      <mesh geometry={rope} material={plainM()} /><Many g={flagG()} m={twoM()} list={flags} />
      <mesh geometry={lampG()} material={shadeM()} position={[1.62, 0, -2.9]} castShadow /><mesh geometry={lampG()} material={shadeM()} position={[-1.55, 0, -7.6]} />
      <mesh geometry={bigTreeG()} material={plainM()} position={[4.4, 0, -2.6]} rotation={[0, 1, 0.02 * Math.sin(t)]} castShadow /><mesh geometry={bigTreeG()} material={plainM()} position={[-4.9, 0, -8.2]} rotation={[0, 2.4, 0.02 * Math.sin(t + 1)]} scale={1.15} />
      <group position={party}><mesh geometry={partyG()} material={plainM()} castShadow receiveShadow />{[0, 1, 2, 3].map((i) => <mesh key={i} geometry={hatG()} material={plainM()} position={[Math.sin(i * 1.57 + 0.75) * 0.86, 0.315, Math.cos(i * 1.57 + 0.75) * 0.86]} rotation={[0.1 * (hash(i) - 0.5), i, 0.12 * (hash(i * 3) - 0.5)]} />)}
        {[0, 1, 2].map((i) => { const a = 0.13 * Math.sin(t * 1.1 + i * 2), x = -0.35 + 0.14 * i; return <group key={i} position={[x, 0.6, -0.2]} rotation={[0, 0, a + (i - 1) * 0.2]}><mesh geometry={ladderG().rope} material={plainM()} scale={[0.4, 0.75 + 0.14 * i, 0.4]} /><Many g={balloonG()} m={shadeM()} list={[{ p: [0, 0.98 + 0.14 * i, 0], s: 1, c: C(FLAGC[i]) }]} /></group>; })}</group>
      <Air t={t} k={day} at={[0, 1.6, -1]} box={[6, 3.6, 6]} />
      {lights && <Lights k={dayLevel(day)} size={4.5} target={[0, 0.4, -1]} />}
      {children}
    </>
  );
};

/* ================================================================ three hiding places ================================================================ */
const useRoom = (t: number, glint: number) => useLayoutEffect(() => setWorld({ t, day: 0, haze: 0, mist: 0, dot: 0, windows: glint }));
type RoomP = { t?: number; glint?: V3 | null; glintK?: number; lights?: boolean; children?: React.ReactNode };
const Glint: React.FC<{ t: number; at: V3; k: number }> = ({ t, at, k }) => { const f = k * (0.94 + 0.06 * Math.sin(t * 13) * Math.sin(t * 7.1)); return k > 0.01 ? <><pointLight position={at} color="#ff9540" intensity={3.6 * f} distance={7} decay={1.5} /><Dots max={2} list={[{ p: at, s: 0.55, c: [0.9, 0.32, 0.06], a: 0.5 * f }]} /></> : null; };
const paper = (a: string, b: string, c: string) => { const t = texOf(canvas(256, 256, (x) => { x.fillStyle = a; x.fillRect(0, 0, 256, 256); x.fillStyle = b; for (let i = 0; i < 4; i++) x.fillRect(i * 64, 0, 26, 256); x.fillStyle = c; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const px = i * 64 + 45, py = j * 64 + (i % 2) * 32 + 16; for (let q = 0; q < 5; q++) { x.beginPath(); x.arc(px + 5 * Math.cos(q * 1.257), py + 5 * Math.sin(q * 1.257), 3.6, 0, 7); x.fill(); } } }), true); return t; };
const planks = (a: string, b: string) => texOf(canvas(256, 256, (x) => { for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(0, i * 42.7, 256, 42.7); x.fillStyle = "rgba(40,20,20,0.5)"; x.fillRect(0, i * 42.7, 256, 2.5); for (let k = 0; k < 7; k++) { x.fillStyle = `rgba(50,24,14,${0.06 + 0.1 * hash(k + i * 9)})`; x.fillRect(hash(k * 3 + i) * 200, i * 42.7 + 4 + 34 * hash(k + i * 5), 40 + 90 * hash(k), 1.5); } } }), true);
const bricks = lazy(() => texOf(canvas(512, 512, (x) => { x.fillStyle = "#4d4568"; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 12; j++) for (let i = -1; i < 7; i++) { const h = hash(i * 7 + j * 31), w = 80; x.fillStyle = ["#a3705f", "#8f6362", "#b57f63", "#97707a", "#a8776e"][Math.floor(h * 5)]; x.beginPath(); x.roundRect(i * w + (j % 2) * 40 + 3, j * 42.7 + 3, w - 6, 36.7, 7); x.fill(); x.fillStyle = "rgba(255,235,210,0.13)"; x.fillRect(i * w + (j % 2) * 40 + 8, j * 42.7 + 6, w - 18, 4); } }), true));
const wallG = lazy(() => { const f = (w: number, h: number, ru: number, rv: number) => { const g = new Bag().put(PLANE, "#ffffff", [0, 0, 0], [w, h, 1]).done(), u = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * ru, u.getY(i) * rv); return g; }; return { back: f(5, 4.6, 3.4, 3.1), side: f(3.4, 4.6, 2.3, 3.1), floor: f(5, 4, 2.4, 2), brick: f(5, 4.6, 1.7, 1.6), brickS: f(3.4, 4.6, 1.2, 1.6) }; });
const Box: React.FC<{ wall: THREE.Material; floor: THREE.Material; w: number; z?: number; brick?: boolean }> = ({ wall, floor, w, z = -1.15, brick }) => { const g = wallG(); return <><mesh geometry={brick ? g.brick : g.back} material={wall} position={[0, 2.3, z]} receiveShadow /><mesh geometry={brick ? g.brickS : g.side} material={wall} position={[-w / 2, 2.3, z + 1.7]} rotation={[0, Math.PI / 2, 0]} receiveShadow /><mesh geometry={brick ? g.brickS : g.side} material={wall} position={[w / 2, 2.3, z + 1.7]} rotation={[0, -Math.PI / 2, 0]} receiveShadow /><mesh geometry={g.floor} material={floor} position={[0, 0, z + 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow /></>; };
const roomM = lazy(() => ({ blue: paint({ map: paper("#8d86d8", "#7a72c8", "#c9b8f0") }), teal: paint({ map: paper("#4f9a9a", "#438a8c", "#a8d8c8") }), wood: paint({ map: planks("#b98250", "#a8723f") }), dark: paint({ map: planks("#7a5a6a", "#6c4e60") }), brick: paint({ map: bricks() }) }));

/** the hugging man's bed: he sits at `seat` (against the pillow) or lies with his head at `pillow`. The quilt's top is at y = `top` */
export const BED1 = { seat: [0, 0.6, -0.5] as V3, pillow: [0, 0.78, -0.74] as V3, top: 0.72, foot: [0, 0.72, 0.85] as V3 };
const bedG = lazy(() => { const B = new Bag(), W = "#a8623e", D = "#8a4c32"; const hs = archS(1.62, 1.55); B.put(new THREE.ExtrudeGeometry(hs, { depth: 0.09, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 16 }), W, [0, 0.05, -1.06]); B.put(new THREE.ExtrudeGeometry(archS(1.3, 1.2), { depth: 0.03, bevelEnabled: false, curveSegments: 14 }), D, [0, 0.22, -0.95]); B.box(1.5, 0.42, 0.09, W, [0, 0.42, 1.03], [0, 0, 0], 0.04); for (const x of [-0.76, 0.76]) { B.put(CYL16, D, [x, 0.42, 1.03], [0.055, 0.84, 0.055]); B.put(BALL8, "#e0b04a", [x, 0.9, 1.03], 0.075); B.box(0.07, 0.2, 2, D, [x * 0.97, 0.36, 0], [0, 0, 0], 0.02); } B.box(1.42, 0.26, 1.98, "#f0e6d2", [0, 0.46, 0], [0, 0, 0], 0.1); for (const x of [-0.32, 0.32]) B.put(lump(3, 0.05, x * 9), "#fbf3e2", [x, 0.72, -0.8], [0.36, 0.19, 0.2], [-0.5, 0, x * 0.2], { grad: 0.2 });
  B.box(0.52, 0.05, 0.42, W, [1.06, 0.6, -0.8], [0, 0, 0], 0.02); B.box(0.44, 0.56, 0.36, D, [1.06, 0.3, -0.8], [0, 0, 0], 0.02); B.put(BALL8, "#e0b04a", [1.06, 0.4, -0.61], 0.028); B.put(CYL16, "#5a78c0", [1.0, 0.7, -0.8], [0.07, 0.16, 0.07]); B.put(new THREE.CylinderGeometry(0.1, 0.19, 0.2, 16), "#f0d9a0", [1.0, 0.9, -0.8]); for (const x of [-0.98, -0.8]) { B.put(lump(2, 0.04, 3), "#d8584e", [x, 0.06, 0.75], [0.075, 0.05, 0.14]); B.put(BALL8, "#f6ecd6", [x, 0.095, 0.66], 0.04); }
  B.put(CYL16, "#5a4a92", [0, 0.012, 0.9], [1.15, 0.02, 0.6]); B.put(CYL16, "#8a78d8", [0, 0.016, 0.9], [1.0, 0.02, 0.5]); return B.done(); });
const quiltG = lazy(() => { const g = new THREE.PlaneGeometry(2.0, 1.5, 34, 22), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = -p.getY(i) + 0.27, over = Math.max(0, Math.abs(x) - 0.7); p.setXYZ(i, Math.sign(x) * (Math.min(Math.abs(x), 0.7) + 0.1 * Math.sin(Math.min(1, over * 8))) + 0.012 * Math.sin(z * 9), 0.63 + 0.12 * Math.exp(-(((Math.abs(x) - 0.17) / 0.16) ** 2)) * smooth((1.02 - z) / 0.25) + 0.02 * Math.sin(x * 13 + z * 7) - over * 1.3 + (z > 0.9 ? -(z - 0.9) * 0.5 : 0), z); } const q = g.toNonIndexed(); q.computeVertexNormals(); const h = g; h.computeVertexNormals(); h.setAttribute("color", new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3)); q.dispose(); return h; });
const quiltM = lazy(() => paint({ two: true, map: texOf(canvas(512, 384, (x) => { const c = ["#d8584e", "#f0c25a", "#5a78c0", "#7ab0a0", "#e99ab0", "#f3e7cc"]; for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) { x.fillStyle = c[Math.floor(hash(i * 5 + j * 13) * 6)]; x.fillRect(i * 64, j * 64, 64, 64); x.fillStyle = "rgba(255,255,255,0.35)"; const k = Math.floor(hash(i + j * 9) * 3); if (k === 0) for (let q = 0; q < 9; q++) { x.beginPath(); x.arc(i * 64 + 12 + (q % 3) * 20, j * 64 + 12 + Math.floor(q / 3) * 20, 4, 0, 7); x.fill(); } else if (k === 1) for (let q = 0; q < 4; q++) x.fillRect(i * 64 + q * 16 + 3, j * 64, 6, 64); x.strokeStyle = "rgba(255,248,230,0.85)"; x.setLineDash([6, 5]); x.lineWidth = 2; x.strokeRect(i * 64 + 4, j * 64 + 4, 56, 56); } })) }));
const FRAME = lazy(() => { const B = new Bag(), c = "#efe2c6"; B.box(1.06, 0.09, 0.12, c, [0, 0.62, 0]); B.box(1.2, 0.1, 0.24, c, [0, -0.64, 0.05]); for (const x of [-0.49, 0.49]) B.box(0.09, 1.24, 0.12, c, [x, 0, 0]); B.box(0.045, 1.2, 0.05, c, [0, 0, 0.02]); B.box(0.98, 0.045, 0.05, c, [0, 0.1, 0.02]); B.rod([-0.78, 0.8, 0.12], [0.78, 0.8, 0.12], 0.022, "#e0b04a"); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) B.put(CYL16, C("#d8584e", 0.82 + 0.3 * (i % 2)), [s * (0.5 + i * 0.05), 0.08, 0.11 + 0.018 * (i % 2)], [0.034, 1.44, 0.034]); return B.done(); });
/** the view from a window: the same hill, the dead sun and (`dot`) the one warm light, or the rivers */
const viewM = lazy(() => new THREE.ShaderMaterial({ uniforms: { ...setNoise(), uT: G.uT, uD: { value: 0 }, uR: { value: 0 } }, vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tN1; uniform float uT,uD,uR; varying vec2 vU; float h21(vec2 p){ p=fract(p*vec2(0.1031,0.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
    void main(){ vec2 p=(vU-vec2(0.5,0.0))*vec2(1.0,1.22); vec3 c=mix(vec3(0.16,0.07,0.40),vec3(0.012,0.022,0.15),smoothstep(0.2,1.2,p.y)); vec2 g=p*26.0,i=floor(g); float a=h21(i+3.0); c+=vec3(0.7,0.8,1.3)*step(0.80,a)*smoothstep(0.16*fract(a*31.0)+0.04,0.0,length(fract(g)-0.5))*(0.7+0.3*sin(uT*2.0+a*50.0));
      vec2 s=p-vec2(0.02,0.80); float r=length(s); vec3 rock=vec3(0.028,0.022,0.05)*(0.6+texture2D(tN1,p*0.9).g)+vec3(0.05,0.05,0.28)*pow(clamp(r/0.235,0.0,1.0),4.0)+vec3(0.5,0.10,0.01)*smoothstep(0.12,0.0,texture2D(tN1,p*1.3).r)*0.5; c=mix(c,rock,smoothstep(0.238,0.232,r)); float h=0.52-1.5*p.x*p.x-0.25*pow(abs(p.x),1.2); float hill=smoothstep(0.004,-0.004,p.y-h); vec3 hc=mix(vec3(0.018,0.030,0.12),vec3(0.035,0.055,0.17),smoothstep(0.1,0.5,p.y)); c=mix(c,hc,hill);
      vec2 q=p-vec2(0.01,0.535); float d=length(q); float fl=0.9+0.1*sin(uT*11.0)*sin(uT*7.0); c+=uD*fl*(vec3(2.6,1.5,0.5)*smoothstep(0.014,0.004,d)+vec3(1.1,0.40,0.07)*exp(-d*13.0)*0.9); float w=sin(p.y*34.0+sin(p.y*9.0))*0.20*(1.0-p.y*1.6); float rv=hill*smoothstep(0.03,0.0,abs(p.x-w)-0.004)*step(p.y,0.52*uR*1.02)*step(0.001,uR); c+=vec3(1.7,0.66,0.12)*rv*(0.6+0.8*texture2D(tN1,vec2(p.x*2.0,p.y*3.0-uT*0.25)).b); gl_FragColor=vec4(c,1.0); ${OUT} }` }));
const beamM = lazy(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { tN1: { value: baked().n1 }, uT: G.uT }, vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`, fragmentShader: `uniform sampler2D tN1; uniform float uT; varying vec2 vU; void main(){ float a=smoothstep(0.0,0.25,vU.x)*smoothstep(1.0,0.75,vU.x)*smoothstep(0.0,0.6,vU.y)*(0.6+0.7*texture2D(tN1,vU*vec2(0.5,0.12)+vec2(uT*0.01,0.0)).g); gl_FragColor=vec4(vec3(0.10,0.13,0.42)*a*0.55,1.0); ${OUT} }` }));
const picT = lazy(() => paint({ map: texOf(canvas(256, 320, (x) => { x.fillStyle = "#3f7f8a"; x.fillRect(0, 0, 256, 320); x.fillStyle = "#5fa3a4"; x.beginPath(); x.ellipse(128, 150, 88, 112, 0, 0, 7); x.fill(); x.fillStyle = "#e3b87a"; x.fillRect(118, 120, 20, 150); x.fillStyle = "#d8483c"; x.beginPath(); x.ellipse(128, 108, 22, 30, 0, 0, 7); x.fill(); x.strokeStyle = "#e8574a"; x.lineWidth = 7; x.beginPath(); x.moveTo(128, 214); x.bezierCurveTo(96, 178, 74, 214, 128, 246); x.bezierCurveTo(182, 214, 160, 178, 128, 214); x.fillStyle = "#e8574a"; x.fill(); x.fillStyle = "#23203c"; x.beginPath(); x.arc(121, 108, 3, 0, 7); x.arc(135, 108, 3, 0, 7); x.fill(); x.strokeStyle = "#23203c"; x.lineWidth = 3; x.beginPath(); x.arc(128, 113, 6, 0.3, 2.8); x.stroke(); })) }));
const NightWindow: React.FC<{ at: V3; ry?: number; dot: number; river: number }> = ({ at, ry = 0, dot, river }) => { const m = viewM(); useLayoutEffect(() => { m.uniforms.uD.value = dot; m.uniforms.uR.value = river; }); return <group position={at} rotation={[0, ry, 0]}><mesh geometry={PLANE} material={m} scale={[0.96, 1.2, 1]} position={[0, 0, 0.005]} /><mesh geometry={FRAME()} material={plainM()} position={[0, 0, 0.03]} castShadow /></group>; };
/** the hugging man's bedroom. `dot` = the one warm light seen through his window, `river` = the rivers of flame */
export const Bedroom1: React.FC<RoomP & { dot?: number; river?: number }> = ({ t = 0, glint = [0, 1.15, 0.1], glintK = 1, dot = 0, river = 0, lights = true, children }) => { useRoom(t, 0); const m = roomM(); return (
  <>
    <Box wall={m.blue} floor={m.wood} w={3.2} /><mesh geometry={bedG()} material={plainM()} castShadow receiveShadow /><mesh geometry={quiltG()} material={quiltM()} receiveShadow castShadow />
    <NightWindow at={[0.5, 2.28, -1.13]} dot={dot} river={river} /><group position={[-0.66, 2.3, -1.12]} rotation={[0, 0, 0.05]}><mesh geometry={picFrameG()} material={shadeM()} /><mesh geometry={PLANE} material={picT()} scale={[0.4, 0.5, 1]} position={[0, 0, 0.035]} /></group>
    <mesh geometry={PLANE} material={beamM()} position={[0.12, 1.5, -0.2]} rotation={[-0.75, 0, -0.32]} scale={[1.0, 2.6, 1]} renderOrder={56} /><Air t={t} k={0} at={[0.1, 1.5, 0]} box={[2, 2, 1.6]} n={22} />
    {glint && <Glint t={t} at={glint} k={glintK} />}{lights && <Lights k={0} size={2.6} target={[0, 0.7, 0]} fill={0.85} />}{children}
  </>); };
const picFrameG = lazy(() => new Bag().box(0.5, 0.6, 0.05, "#d8a540", [0, 0, 0], [0, 0, 0], 0.03).done());

/** the bank safe. He stands or sits at `seat` inside the round opening (radius 0.86, centre 1.12 up) */
export const SAFE1 = { seat: [0, 0.42, -0.35] as V3, r: 0.86, cy: 1.12 };
const steelM = lazy(() => paint({ spec: 1.0 })), steelIn = lazy(() => paint({ spec: 0.55, two: true }));
const safeG = lazy(() => {
  const B = new Bag(), S = "#a8a49e", D = "#6d6a78", G1 = "#e0b04a", sh = new THREE.Shape(); sh.moveTo(-1.12, 0); sh.lineTo(1.12, 0); sh.lineTo(1.12, 2.3); sh.lineTo(-1.12, 2.3); sh.closePath(); const h = new THREE.Path(); h.absarc(0, SAFE1.cy, SAFE1.r, 0, Math.PI * 2, true); sh.holes.push(h);
  B.put(new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 40 }), S, [0, 0, 0]); B.put(new THREE.TorusGeometry(0.9, 0.05, 10, 48), G1, [0, SAFE1.cy, 0.19]); for (const x of [-1, 1]) for (const y of [0.16, 2.14]) B.put(CYL16, G1, [x, y, 0.2], [0.05, 0.05, 0.05], [Math.PI / 2, 0, 0]); for (let i = 0; i < 12; i++) { const a = i * 0.5236; B.put(BALL8, D, [Math.sin(a) * 1.0, SAFE1.cy + Math.cos(a) * 1.0, 0.19], 0.034); }
  for (const x of [-0.9, 0.9]) B.box(0.3, 0.14, 0.3, D, [x, -0.02, 0.02], [0, 0, 0], 0.03); for (const y of [0.82, 1.42]) { B.put(CYL16, D, [-1.0, y, 0.2], [0.07, 0.26, 0.07]); B.put(BALL8, G1, [-1.0, y + 0.15, 0.2], 0.05); } B.box(0.5, 0.13, 0.03, G1, [0, 2.17, 0.19], [0, 0, 0], 0.012); for (const y of [0.06, 2.27]) B.box(2.16, 0.03, 0.02, D, [0, y, 0.19], [0, 0, 0]); for (const x of [-1.08, 1.08]) B.box(0.03, 2.2, 0.02, D, [x, 1.16, 0.19], [0, 0, 0]);
  const I = new Bag(); I.put(new THREE.CylinderGeometry(0.86, 0.86, 1.1, 40, 1, true), "#69749a", [0, SAFE1.cy, -0.55], 1, [Math.PI / 2, 0, 0], { grad: 0 }); I.put(DISC, "#525c80", [0, SAFE1.cy, -1.09], [0.87, 0.87, 1]); I.box(1.38, 0.05, 1.05, "#8a3450", [0, 0.4, -0.53], [0, 0, 0], 0.02); for (let i = 0; i < 3; i++) I.put(new THREE.TorusGeometry(0.855, 0.016, 5, 40), "#8a95b8", [0, SAFE1.cy, -0.25 - i * 0.3]); I.put(CYL16, G1, [0.48, 0.45, -0.75], [0.09, 0.05, 0.09]); for (let i = 0; i < 4; i++) I.put(CYL16, C(G1, 0.9 + 0.1 * (i % 2)), [0.5 + 0.02 * (hash(i) - 0.5), 0.47 + i * 0.032, -0.75], [0.09, 0.026, 0.09]);
  const K = new Bag(), dz = 0.1; K.put(new THREE.CylinderGeometry(0.86, 0.8, 0.24, 44), S, [0, 0, -0.04], 1, [-Math.PI / 2, 0, 0]); K.put(new THREE.TorusGeometry(0.83, 0.035, 8, 44), G1, [0, 0, dz]); K.put(new THREE.TorusGeometry(0.62, 0.02, 6, 40), D, [0, 0, dz]); for (let i = 0; i < 10; i++) { const a = i * 0.6283; K.put(CYL16, "#b8c2d8", [Math.sin(a) * 0.72, Math.cos(a) * 0.72, dz], [0.034, 0.05, 0.034], [Math.PI / 2, 0, 0]); K.put(CYL16, "#c8d0e2", [Math.sin(a) * 0.8, Math.cos(a) * 0.8, -0.1], [0.045, 0.16, 0.045], [0, 0, -a]); } K.put(CYL16, D, [0, 0, dz + 0.03], [0.2, 0.08, 0.2], [Math.PI / 2, 0, 0]);
  const Wh = new Bag(); Wh.put(new THREE.TorusGeometry(0.29, 0.032, 8, 32), G1); for (let i = 0; i < 5; i++) { const a = i * 1.2566; Wh.rod([0, 0, 0], [Math.sin(a) * 0.4, Math.cos(a) * 0.4, 0], 0.024, G1); Wh.put(BALL8, "#d8483c", [Math.sin(a) * 0.41, Math.cos(a) * 0.41, 0], 0.045); } Wh.put(BALL8, "#f0d080", [0, 0, 0.02], 0.08);
  return { body: B.done(), inner: I.done(), door: K.done(), wheel: Wh.done() }; });
/** `door` 1 = wide open, 0 = shut. `spin` turns the wheel (radians) */
export const Safe: React.FC<RoomP & { door?: number; spin?: number }> = ({ t = 0, glint = [0.15, 1.2, 0.05], glintK = 1, door = 1, spin = 0, lights = true, children }) => { useRoom(t, 0); const m = roomM(), g = safeG(), M = steelM(); return (
  <>
    <Box wall={m.teal} floor={m.dark} w={3.4} z={-1.3} /><mesh geometry={g.body} material={M} castShadow receiveShadow /><mesh geometry={g.inner} material={steelIn()} receiveShadow />
    <group position={[-0.98, SAFE1.cy, 0.22]} rotation={[0, -2.15 * door, 0]}><group position={[0.98, 0, 0]}><mesh geometry={g.door} material={M} castShadow /><mesh geometry={g.wheel} material={M} position={[0, 0, 0.2]} rotation={[0, 0, spin]} castShadow /></group></group>
    <Air t={t} k={0} at={[0, 1.5, 0.6]} box={[2, 2.4, 1]} n={18} />{glint && <Glint t={t} at={glint} k={glintK * (0.25 + 0.75 * door)} />}{lights && <Lights k={0} size={2.6} target={[0, 0.9, 0.2]} fill={0.95} />}{children}
  </>); };

/** Lemon's cell. She stands at `seat`; the gate is the plane z = 0.42 with a gap for her face round (0, 0.95) */
export const CELL = { seat: [0, 0, -0.25] as V3, z: 0.42 };
export const LOCKS = 40;
const lockG = lazy(() => { const B = new Bag(); B.put(rbox(0.15, 0.125, 0.055, 0.022), "#ffffff", [0, -0.125, 0]); B.put(new THREE.TorusGeometry(0.046, 0.014, 7, 14, Math.PI), "#c8d0e2", [0, -0.05, 0]); for (const x of [-0.046, 0.046]) B.put(CYL6, "#c8d0e2", [x, -0.06, 0], [0.014, 0.035, 0.014]); B.put(CYL16, "#2a2440", [0, -0.115, 0.029], [0.017, 0.006, 0.017], [Math.PI / 2, 0, 0]); B.box(0.012, 0.035, 0.006, "#2a2440", [0, -0.135, 0.029]); return B.done(); });
const LOCKP = lazy(() => { const l: V3[] = []; for (let i = 0; l.length < LOCKS && i < 900; i++) { const x = -0.84 + 1.68 * hash(i * 3.7 + 1), y = 0.42 + 1.75 * hash(i * 5.9 + 2); if (Math.hypot(x / 0.44, (y - 0.98) / 0.42) < 1 || l.some((p) => Math.hypot(p[0] - x, (p[1] - y) * 0.9) < 0.155)) continue; l.push([x, y, CELL.z + 0.06 + 0.05 * hash(i)]); } for (let i = 0; l.length < LOCKS; i++) l.push([-0.8 + 1.6 * hash(i * 9 + 5), 1.55 + 0.6 * hash(i * 4), CELL.z + 0.12]); return l; });
const linkG = lazy(() => new Bag().put(new THREE.TorusGeometry(0.032, 0.0105, 5, 10), "#aab4cc", [0, 0, 0], [0.8, 1.25, 1]).done());
const gateG = lazy(() => { const B = new Bag(), I = "#5c6288", z = CELL.z; for (let i = 0; i < 7; i++) { const x = -0.84 + i * 0.28; B.rod([x, 0.02, z], [x, 2.42, z], 0.026, I); B.put(new THREE.ConeGeometry(0.05, 0.14, 8), "#e0b04a", [x, 2.5, z]); } for (const y of [0.3, 1.52, 2.3]) B.box(1.86, 0.07, 0.06, C(I, 0.85), [0, y, z], [0, 0, 0], 0.015); for (const x of [-1.0, 1.0]) { B.box(0.2, 2.75, 0.24, "#6d5f8a", [x, 1.37, z], [0, 0, 0], 0.03); B.put(BALL, "#8f82aa", [x, 2.84, z], 0.13); } return B.done(); });
/** `locks` 0..40 may be a fraction: whatever is above it has come off, falls, bounces and lies on the floor. `rattle` 0..1 shakes the gate */
export const Cell: React.FC<RoomP & { locks?: number; rattle?: number }> = ({ t = 0, locks = LOCKS, rattle = 0, glint = [0.28, 0.95, -0.02], glintK = 1, lights = true, children }) => {
  useRoom(t, 0); const m = roomM(), P = LOCKP(), dx = rattle * 0.018 * Math.sin(t * 47), chains = useMemo(() => { const L: Put[] = [], line = (a: V3, b: V3, sag: number) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.06, n = Math.round(len / 0.062), an = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2; for (let i = 0; i <= n; i++) { const u = i / n, p = lerpV(a, b, u); L.push({ p: [p[0], p[1] - sag * 4 * u * (1 - u), p[2]], r: [0, i % 2 ? 1.35 : 0.15, an], s: 1 }); } }; const z = CELL.z + 0.055; line([-0.9, 2.2, z], [0.9, 0.45, z], 0.1); line([0.9, 2.2, z], [-0.9, 0.45, z], 0.12); line([-0.95, 1.62, z], [0.95, 1.7, z], 0.13); line([-0.95, 0.42, z], [0.95, 0.5, z], 0.1); return L; }, []);
  const list = P.map((p, i): Put => { const f = Math.max(0, i + 1 - locks) * 0.11, sw = (0.10 + 0.5 * rattle) * Math.sin(t * (4 + 2 * hash(i)) + i * 2.1), c = C(["#e2b23e", "#d89a34", "#b8c2d8", "#c8705a", "#8fa3c8"][i % 5]); if (f <= 0) return { p, r: [0.1, 0.2 * (hash(i) - 0.5), sw], s: 0.92 + 0.35 * hash(i * 3), c }; const g = 5.2, h = p[1] - 0.16, T = Math.sqrt((2 * h) / g), a = f - T, y = a < 0 ? h - 0.5 * g * f * f : 0.22 * Math.abs(Math.sin(Math.min(1, a / 0.55) * Math.PI)) * (1 - Math.min(1, a / 0.55)), k = Math.min(1, f / T); return { p: [p[0] + (hash(i * 5) - 0.5) * 0.3 * k, 0.05 + 0.11 * (1 - k) + y, p[2] + (0.1 + 0.42 * hash(i * 7)) * k], r: [1.45 * k, 0.4 * hash(i) + k, sw * (1 - k) + 5 * (hash(i * 9) - 0.5) * k], s: 0.92 + 0.35 * hash(i * 3), c }; });
  return (
    <>
      <Box wall={m.brick} floor={m.dark} w={2.9} z={-1.0} brick /><group position={[dx, 0, 0]}><mesh geometry={gateG()} material={steelM()} castShadow receiveShadow /><Many g={linkG()} m={steelM()} list={chains} still shadow /><Many g={lockG()} m={steelM()} list={list} shadow /></group>
      <Air t={t} k={0} at={[0, 1.3, 0.6]} box={[2, 2.4, 1]} n={18} />{glint && <Glint t={t} at={glint} k={glintK} />}{lights && <Lights k={0} size={2.6} target={[0, 0.9, 0.1]} fill={0.95} />}{children}
    </>); };

/* ================================================================ matches on paper parachutes ================================================================ */
const chuteOf = (c: string, match: boolean) => { const B = new Bag(), v: number[][] = [[], []], n = 10, R = 4; for (let i = 0; i < n; i++) for (let j = 0; j < R; j++) { const P = (a: number, b: number): V3 => { const ph = (b / R) * 1.32, r = Math.sin(ph) * 0.34 * (1 + 0.05 * (b / R)), an = (a / n) * 6.2832, y = Math.cos(ph) * 0.27; return [Math.sin(an) * r, y, Math.cos(an) * r]; }; const m = P(i + 0.5, j + 1), pf = 1.07; m[0] *= pf; m[2] *= pf; if (j === R - 1) m[1] += 0.035; const a = P(i, j), b = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1); v[i % 2].push(...a, ...d, ...m, ...a, ...m, ...b, ...b, ...m, ...e); }
  const canopy = v.map((q) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(q), 3)); g.computeVertexNormals(); return g; }); B.put(canopy[0], c).put(canopy[1], "#f7eeda"); for (let i = 0; i < 5; i++) { const a = i * 1.2566; B.rod([Math.sin(a) * 0.33, 0.07, Math.cos(a) * 0.33], [0, -0.42, 0], 0.0045, "#f0e6cc"); } if (match) { B.rod([0, -0.36, 0], [0, -0.72, 0], 0.02, "#e8c48a", BOX); B.put(BALL8, "#c93a34", [0, -0.74, 0], [0.034, 0.05, 0.034]); } return B.done(); };
const chuteG = lazy(() => ["#e8574a", "#4fa39a", "#f0b840", "#8a78d8"].map((c) => chuteOf(c, true))), canopyG = lazy(() => chuteOf("#e8574a", false));
/** his own parachute after the match has left it: `at` = the knot where the match hung */
export const Canopy: React.FC<{ at: V3; rot?: V3; s?: V3 }> = ({ at, rot = [0, 0, 0], s = [1, 1, 1] }) => <group position={at} rotation={rot} scale={s}><mesh geometry={canopyG()} material={twoM()} position={[0, 0.42, 0]} castShadow /></group>;
/** where parachute i hangs, `a` seconds after DROPS. The match is 0.55 below this point. Number 0 is his: at a = 0.9 its match is at [0.3,1.6,0.35] */
export const chuteAt = (i: number, a: number): V3 => {
  if (i === 0) { const u = 0.9 - a; return [0.3 + 0.16 * Math.sin(u * 3.4), 2.15 + (u > 0 ? 2.1 * u + 2.6 * Math.max(0, u - 0.45) ** 2 * 2 : 1.2 * u), 0.35 - 0.3 * u]; }
  const sd = i % 2 ? 1 : -1, z = 0.9 - 9 * hash(i * 3.3) ** 0.8, x = sd * (0.75 + (0.35 + 0.3 * (0.9 - z)) * hash(i * 7.1)) + 0.22 * Math.sin(a * 1.9 + i), op = 0.12 + 0.55 * hash(i * 5.7), y0 = 3.4 + 0.36 * (0.9 - z) + 2.4 * hash(i * 9.1), v = 1.15 + 0.35 * hash(i * 2.3);
  return [x, y0 - v * a + (a < op ? 9 * (op - a) : 0) + 0.5 * (a < op ? 0 : Math.exp(-(a - op) * 6)), z + 0.15 * Math.cos(a * 1.6 + i * 2)];
};
export const Parachutes: React.FC<{ t: number; a: number; n?: number; skip?: number }> = ({ t, a, n = 26, skip = -1 }) => { const G4 = chuteG(); return a < 0 ? null : <>{G4.map((g, k) => <Many key={k} g={g} m={twoM()} max={Math.ceil(n / 4)} shadow list={Array.from({ length: Math.ceil(n / 4) }).map((_, j): Put | undefined => { const i = j * 4 + k; if (i >= n || i === skip) return undefined; const op = i ? 0.12 + 0.55 * hash(i * 5.7) : 0.1, o = i ? spring01(a - op, 2.4, 0.38) : 1, w = lerp(0.3, 1, o), s = i ? 0.95 + 0.25 * hash(i * 4) : 1; return { p: chuteAt(i, a), r: [0.16 * Math.sin(t * 2.3 + i * 2), i * 1.3, 0.24 * Math.sin(t * 1.9 + i * 1.7)], s: [s * w, s * lerp(1.35, 1, o), s * w] }; }).filter(Boolean) as Put[]} />)}</>; };

/* ================================================================ a gust you can see ================================================================ */
const confG = lazy(() => new Bag().put(PLANE, "#ffffff", [0, 0, 0], [0.7, 1, 1]).done()), leafG = lazy(() => { const s = new THREE.Shape(); s.moveTo(0, -1); s.quadraticCurveTo(0.8, -0.2, 0, 1); s.quadraticCurveTo(-0.8, -0.2, 0, -1); return new Bag().put(new THREE.ShapeGeometry(s, 5), "#ffffff").done(); });
const RIB = 7, RSEG = 30;
/** a puff of air from -> to, `a` seconds old. Confetti and leaves ride in it and fly on past `to`, white swirls show the wind. `w` = how wide it is at the end, `k` = how strong, `day` 0 = moon-blue air for night shots */
export const Gust: React.FC<{ t: number; a: number; from: V3; to: V3; w?: number; k?: number; n?: number; speed?: number; day?: number }> = ({ t, a, from, to, w = 1.1, k = 1, n = 130, speed = 1, day = 1 }) => {
  const g = useMemo(() => { const q = new THREE.BufferGeometry(), idx: number[] = []; q.setAttribute("position", new THREE.BufferAttribute(new Float32Array(RIB * (RSEG + 1) * 6), 3)); q.setAttribute("aA", new THREE.BufferAttribute(new Float32Array(RIB * (RSEG + 1) * 2), 1)); q.setAttribute("aV", new THREE.BufferAttribute(new Float32Array(RIB * (RSEG + 1) * 2), 1)); for (let r = 0; r < RIB; r++) for (let i = 0; i < RSEG; i++) { const b = (r * (RSEG + 1) + i) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } q.setIndex(idx); return q; }, []);
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uK: { value: 1 } }, vertexShader: `attribute float aA,aV; varying float vA,vV; void main(){ vA=aA; vV=aV; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`, fragmentShader: `uniform float uK; varying float vA,vV; void main(){ float e=1.0-vV*vV; gl_FragColor=vec4(mix(vec3(0.24,0.26,0.62),vec3(0.80,0.83,0.86),uK),vA*e*0.46); ${OUT} }` }), []);
  const F = new THREE.Vector3(...from), D = new THREE.Vector3(...to).sub(F), L = D.length(), dir = D.clone().normalize(), X = new THREE.Vector3(0, 1, 0).cross(dir).normalize(), Y = dir.clone().cross(X), at = (u: number, an: number, r: number): V3 => { const q = F.clone().addScaledVector(D, u).addScaledVector(X, Math.cos(an) * r).addScaledVector(Y, Math.sin(an) * r); return [q.x, q.y, q.z]; }, go = (x: number) => (x <= 0 ? 0 : 1.75 * (1 - Math.exp(-x * 1.9 * speed)));
  useLayoutEffect(() => { m.uniforms.uK.value = day; const p = g.attributes.position as THREE.BufferAttribute, A = g.attributes.aA as THREE.BufferAttribute, V = g.attributes.aV as THREE.BufferAttribute, side = new THREE.Vector3(); for (let r = 0; r < RIB; r++) for (let i = 0; i <= RSEG; i++) { const u = i / RSEG, head = go(a - r * 0.045), x = head - 0.62 * (1 - u) * Math.min(1, head * 2), an = r * 0.9 + x * (3.2 + 1.2 * hash(r)) + t * 0.6, rr = w * (0.12 + 0.62 * Math.max(0, x) ** 0.8) * (0.55 + 0.6 * hash(r * 3)), c = at(x, an, rr), b = (r * (RSEG + 1) + i) * 2, wd = 0.045 * w * (0.4 + Math.max(0, x)) * Math.sin(Math.PI * u); side.copy(X).multiplyScalar(Math.cos(an + 1.2)).addScaledVector(Y, Math.sin(an + 1.2)).multiplyScalar(wd); p.setXYZ(b, c[0] - side.x, c[1] - side.y, c[2] - side.z); p.setXYZ(b + 1, c[0] + side.x, c[1] + side.y, c[2] + side.z); const al = k * Math.sin(Math.PI * u) * smooth(x * 6) * (1 - smooth((a * speed - 0.55) / 0.6)); A.setX(b, al); A.setX(b + 1, al); V.setX(b, -1); V.setX(b + 1, 1); } p.needsUpdate = A.needsUpdate = V.needsUpdate = true; });
  if (a < 0) return null;
  const bits = (cnt: number, sd: number, size: number, cols: string[], slow: number): Put[] => Array.from({ length: cnt }).map((_, i): Put => { const q = i + sd, b = a - 0.32 * hash(q * 3.1), x = go(b) * (0.55 + 0.6 * hash(q * 5.3)) * slow, an = hash(q * 7.7) * 6.283 + x * 3.4, r = w * (0.08 + 0.85 * x ** 0.9) * Math.sqrt(hash(q * 9.3)), p = at(x, an, r), fall = 0.55 * Math.max(0, b - 0.35) ** 2 * (0.6 + 0.8 * hash(q * 4.1)); return { p: [p[0] + 0.05 * Math.sin(t * 5 + q), p[1] - fall, p[2]], r: [t * (5 + 7 * hash(q)) + q, t * (4 + 5 * hash(q * 2)), q], s: b <= 0 ? 0 : size * (0.7 + 0.7 * hash(q * 6)) * smooth(b * 9) * (1 - smooth((b - 2.4) / 0.6)), c: C(cols[q % cols.length]) }; });
  const puffs: Dot[] = Array.from({ length: 16 }).map((_, i): Dot => { const b = a - 0.018 * i, x = go(b) * (0.75 + 0.35 * hash(i * 3)), r = w * 0.5 * x * hash(i * 5), an = i * 2.4; return { p: at(x, an, r), s: w * (0.12 + 0.42 * x), c: [lerp(0.2, 0.78, day), lerp(0.22, 0.82, day), lerp(0.55, 0.88, day)], a: b <= 0 ? 0 : 0.26 * k * smooth(b * 8) * (1 - smooth((b * speed - 0.25) / 0.55)) }; });
  return <><mesh geometry={g} material={m} frustumCulled={false} renderOrder={62} /><Dots list={puffs} max={16} add={false} order={61} /><Many g={confG()} m={twoM()} list={bits(n, 0, 0.085 * Math.min(1.6, 0.6 + L * 0.06), ["#ff6f61", "#ffd45a", "#6fd0c0", "#b69cff", "#ff9fc0", "#fff2dc", "#7fb8ff"], 1)} /><Many g={leafG()} m={twoM()} list={bits(26, 500, 0.095 * Math.min(1.6, 0.6 + L * 0.06), ["#7fb84e", "#e8a040", "#a4c84e", "#d8703c"], 0.92)} /></>;
};

/* ================================================================ the plan, in chalk ================================================================ */
/** the drawing is 2.4 x 3.2 m, centred at y = 1.75 on the wall plane z = 0 */
const CW = 900, CH = 1200, cx3 = (p: [number, number]): V3 => [(p[0] / CW - 0.5) * 2.4, 1.75 + (0.5 - p[1] / CH) * 3.2, 0.04];
type Stroke = { p: [number, number][]; c: string; w: number; a: number; b: number; len: number };
const strokes = lazy(() => {
  const L: Stroke[] = [], add = (a: number, b: number, c: string, w: number, ...ps: [number, number][][]) => { const len = (p: [number, number][]) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0), tot = ps.reduce((s, p) => s + len(p) + 60, 0); let x = 0; for (const p of ps) { const l = len(p); L.push({ p, c, w, a: lerp(a, b, x / tot), b: lerp(a, b, (x + l) / tot), len: l }); x += l + 60; } };
  const ln = (a: [number, number], b: [number, number], j = 0): [number, number][] => Array.from({ length: 9 }).map((_, i) => { const u = i / 8; return [lerp(a[0], b[0], u) + 3 * Math.sin(u * 5 + j), lerp(a[1], b[1], u) + 3 * Math.sin(u * 4 + j * 2)]; }), arc = (x: number, y: number, r: number, a0: number, a1: number, e = 1, n = 40): [number, number][] => Array.from({ length: n + 1 }).map((_, i) => { const a = lerp(a0, a1, i / n), q = r * (1 + 0.018 * Math.sin(a * 5)); return [x + Math.cos(a) * q, y + Math.sin(a) * q * e]; });
  const W = "#f4f0e4", O = "#ff9d4a", Y = "#ffd95e", Gc = "#9fdc7a", Rr = "#ff7a68";
  add(0, 0.07, Gc, 11, Array.from({ length: 30 }).map((_, i): [number, number] => { const u = i / 29; return [40 + 780 * u, 1120 - 120 * Math.sin(Math.PI * u) ** 1.4]; }));
  add(0.07, 0.30, W, 12, ln([205, 1022], [290, 735], 1), ln([375, 1008], [385, 735], 2), ...Array.from({ length: 6 }).map((_, i) => { const u = (i + 0.6) / 6.4; return ln([lerp(205, 290, u) + 2, lerp(1022, 735, u)], [lerp(375, 385, u) + 4, lerp(1008, 735, u) + 3], i); }));
  const M = (l: [number, number][]) => l.map(([a, b]): [number, number] => [a - 46, b + 174]);
  add(0.30, 0.43, O, 12, M(arc(385, 440, 66, -1.2, 5.2)), M(arc(385, 442, 34, 0.35, 2.75, 1, 12))); add(0.43, 0.50, W, 10, M(ln([362, 506], [350, 558])), M(ln([408, 506], [418, 558], 1)), M(arc(364, 424, 8, 0, 6.3, 1, 10)), M(arc(404, 424, 8, 0, 6.3, 1, 10)), M(ln([322, 446], [276, 486], 2)), M(ln([446, 420], [500, 368], 3))); add(0.50, 0.53, Gc, 11, M(arc(402, 364, 22, 2.6, 6.0, 0.6, 12)));
  add(0.53, 0.60, W, 13, M(ln([486, 392], [540, 304]))); add(0.60, 0.67, Y, 12, M([[540, 304], [514, 268], [534, 224], [552, 180], [578, 226], [590, 272], [546, 304]]), M([[546, 288], [544, 260], [558, 236]]));
  add(0.67, 0.75, Rr, 14, Array.from({ length: 18 }).map((_, i): [number, number] => { const u = i / 17; return [548 + 96 * u, 440 - 118 * u - 26 * Math.sin(Math.PI * u)]; }), [[596, 330], [646, 318], [650, 372]]);
  add(0.75, 0.87, Y, 15, arc(680, 175, 118, 2.4, 2.4 + 6.5)); add(0.87, 0.96, Y, 13, ...Array.from({ length: 11 }).map((_, i): [number, number][] => { const a = 2.2 + i * 0.571, c = Math.cos(a), s = Math.sin(a); return ln([680 + c * 142, 175 + s * 142], [680 + c * (178 + 12 * (i % 2)), 175 + s * (170 + 6 * (i % 2))], i); }).filter((p) => p[8][0] < 880 && p[8][1] > 8)); add(0.96, 1.0, W, 10, arc(645, 158, 8, 0, 6.3, 1, 10), arc(712, 158, 8, 0, 6.3, 1, 10), arc(680, 186, 46, 0.4, 2.74, 1, 14));
  return L;
});
/** where the chalk touches the wall at k, for his hand */
export const chalkTip = (k: number): V3 => { const S = strokes(), i = Math.max(0, S.findIndex((s) => k <= s.b)), s = k >= 1 ? S[S.length - 1] : S[i], u = clamp01((k - s.a) / Math.max(1e-6, s.b - s.a)); if (k < s.a && i > 0) { const p = S[i - 1].p, e = p[p.length - 1], v = clamp01((k - S[i - 1].b) / Math.max(1e-6, s.a - S[i - 1].b)); const q = cx3([lerp(e[0], s.p[0][0], v), lerp(e[1], s.p[0][1], v)]); return [q[0], q[1], q[2] + 0.05 * Math.sin(Math.PI * v)]; } const x = u * (s.p.length - 1), j = Math.min(s.p.length - 2, Math.floor(x)); return cx3([lerp(s.p[j][0], s.p[j + 1][0], x - j), lerp(s.p[j][1], s.p[j + 1][1], x - j)]); };
const slateM = lazy(() => paint({ map: texOf(canvas(1024, 1024, (x) => { x.fillStyle = "#b9a78c"; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 260; i++) { const px = hash(i * 3) * 1024, py = hash(i * 7) * 1024, r = 40 + 130 * hash(i * 5), g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, i % 2 ? "rgba(190,184,214,0.16)" : "rgba(58,52,92,0.17)"); g.addColorStop(1, "rgba(80,100,150,0)"); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); } for (let i = 0; i < 40; i++) { x.strokeStyle = "rgba(24,34,74,0.35)"; x.lineWidth = 1 + 2 * hash(i); let px = hash(i * 11) * 1024, py = hash(i * 13) * 1024; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 5; j++) { px += (hash(i * 7 + j) - 0.5) * 80; py += 26 * hash(i + j * 3); x.lineTo(px, py); } x.stroke(); } const br = (bx: number, by: number, s: number) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 3 - (j % 2); i++) { x.fillStyle = ["#a3705f", "#b57f63", "#97707a"][(i + j) % 3]; x.beginPath(); x.roundRect(bx + s * (i * 74 + (j % 2) * 37), by + j * 38, 68, 32, 6); x.fill(); } }; br(560, 610, 1); br(262, 150, 1); br(650, 850, 1); br(60, 520, 1); br(800, 300, 1); })) }));
/** the plan drawing itself on a house wall, k 0..1: hill, ladder, him, match, arrow, sun. Chalk dust falls from the tip */
export const Chalk: React.FC<{ k: number; t?: number; wall?: boolean; lights?: boolean; children?: React.ReactNode }> = ({ k, t = 0, wall = true, lights = false, children }) => {
  const S = useMemo(() => { const c = document.createElement("canvas"); c.width = CW; c.height = CH; const tx = texOf(c); return { c, tx, m: new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false }), last: -1 }; }, []);
  useLayoutEffect(() => {
    if (wall) setWorld({ t, day: 0, haze: 0, mist: 0 });
    if (S.last === k) return; S.last = k; const x = S.c.getContext("2d")!; x.clearRect(0, 0, CW, CH);
    for (const s of strokes()) { if (k <= s.a) continue; const u = clamp01((k - s.a) / (s.b - s.a)), n = Math.max(1, Math.floor((s.len * u) / 2.1)), all = s.len / 2.1; x.fillStyle = s.c;
      for (let i = 0; i <= n; i++) { const v = Math.min(1, i / all) * (s.p.length - 1), j = Math.min(s.p.length - 2, Math.floor(v)), f = v - j, px = lerp(s.p[j][0], s.p[j + 1][0], f), py = lerp(s.p[j][1], s.p[j + 1][1], f); for (let q = 0; q < 5; q++) { const h = i * 7.1 + q * 3.3 + s.a * 900, r = (hash(h) - 0.5) * s.w * 1.25, z = 1.6 + 3.4 * hash(h + 2); x.globalAlpha = 0.30 + 0.55 * hash(h + 5); x.fillRect(px + r + (hash(h + 1) - 0.5) * 3, py + (hash(h + 3) - 0.5) * s.w * 1.25, z, z * 0.8); } } }
    x.globalAlpha = 1; S.tx.needsUpdate = true;
  });
  const tip = chalkTip(k), dust: Dot[] = k > 0.002 && k < 1 ? Array.from({ length: 14 }).map((_, i): Dot => { const z = md(t * 1.7 + i / 14); return { p: [tip[0] + 0.05 * (hash(i) - 0.5) + 0.05 * Math.sin(i * 3) * z, tip[1] - 0.02 - 0.55 * z * z, 0.05 + 0.07 * hash(i * 3) * (1 + z)], s: 0.013 + 0.02 * hash(i * 5), c: [0.85, 0.84, 0.8], a: 0.75 * (1 - z) }; }) : [];
  return (
    <>
      {wall && <><mesh geometry={chalkWallG()} material={slateM()} receiveShadow /><mesh geometry={chalkTrimG()} material={plainM()} castShadow receiveShadow /></>}
      <mesh geometry={PLANE} material={S.m} position={[0, 1.75, 0.012]} scale={[2.4, 3.2, 1]} renderOrder={3} /><Dots list={dust} max={14} add={false} />{lights && <Lights k={0} size={2.8} target={[0, 1.2, 0.3]} />}{children}
    </>
  );
};
const chalkWallG = lazy(() => new Bag().put(PLANE, "#ffffff", [0, 2.2, 0], [5.4, 5.4, 1]).done());
const chalkTrimG = lazy(() => { const B = new Bag(); B.box(6, 0.24, 0.2, "#7a4c3a", [0, 3.72, 0.08], [0, 0, 0.012], 0.03); for (const x of [-1.75, 1.75]) B.box(0.22, 5, 0.17, "#6d4436", [x, 1.4, 0.06], [0, 0, 0.01 * x], 0.03); for (let i = 0; i < 14; i++) B.put(rockG(i), i % 2 ? "#a3937f" : "#bcab94", [-2.0 + i * 0.31, 0.09, 0.09], [0.2, 0.15 + 0.05 * hash(i), 0.14]); return B.done(); });
