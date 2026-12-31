/* Everything outside Nan's front door: the lane in summer, the shoes that walk off, the iceberg called DEFROST, every cat there is, the clouds, the roof.
 * What never moves is one baked mesh per set, everything repeated is instanced, nothing keeps state: every picture is a function of t. */
import { useEffect, useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Fog } from "../core/rig";
import { V3, clamp01, hash, lerp, lerpV, smooth } from "../kit";
import { hit, ring, spring01 } from "../kit/motion";

const PI = Math.PI, TAU = PI * 2;
const once = <T,>(f: () => T) => { let v: T | null = null; return () => (v ??= f()); };
const O3 = new THREE.Object3D();
const tf = (p: V3 = [0, 0, 0], s: V3 | number = 1, r: V3 = [0, 0, 0]) => { O3.position.set(...p); O3.rotation.set(...r); if (typeof s === "number") O3.scale.setScalar(s); else O3.scale.set(...s); O3.updateMatrix(); return O3.matrix.clone(); };
const ID = new THREE.Matrix4();

/* ---------------- geometry pieces ---------------- */
const CUBE = new THREE.BoxGeometry(1, 1, 1), LOG = new THREE.CylinderGeometry(1, 1, 1, 6), TUBE = new THREE.CylinderGeometry(1, 1, 1, 14), TEN = new THREE.CylinderGeometry(1, 1, 1, 10), ORB = new THREE.SphereGeometry(1, 14, 9), BALL = new THREE.SphereGeometry(1, 28, 18), BEAD = new THREE.IcosahedronGeometry(1, 1), CONE = new THREE.ConeGeometry(1, 1, 8), QUAD = new THREE.PlaneGeometry(1, 1);
const bevs = new Map<string, THREE.BufferGeometry>();
const softBox = (w: number, h: number, d: number, r: number) => {
  const H = [w / 2, h / 2, d / 2], p: number[] = [], n: number[] = [], ix: number[] = [], id = (c: number, ax: number) => c * 3 + ax, sg = (c: number, ax: number) => ((c >> ax) & 1 ? 1 : -1);
  for (let c = 0; c < 8; c++) for (let ax = 0; ax < 3; ax++) for (let k = 0; k < 3; k++) { p.push(sg(c, k) * (H[k] - (k === ax ? 0 : r))); n.push(k === ax ? sg(c, k) : 0); }
  const tri = (i: number, j: number, k: number) => { const v = (q: number) => new THREE.Vector3(p[q * 3], p[q * 3 + 1], p[q * 3 + 2]), m = v(i).add(v(j)).add(v(k)), f = v(j).sub(v(i)).cross(v(k).sub(v(i))); if (f.dot(m) >= 0) ix.push(i, j, k); else ix.push(i, k, j); };
  for (let ax = 0; ax < 3; ax++) { const u = 1 << ((ax + 1) % 3), v = 1 << ((ax + 2) % 3); for (const s of [0, 1 << ax]) { tri(id(s, ax), id(s | u, ax), id(s | u | v, ax)); tri(id(s, ax), id(s | u | v, ax), id(s | v, ax)); } const b = (ax + 1) % 3, c = (ax + 2) % 3; for (const s of [0, 1 << b, 1 << c, (1 << b) | (1 << c)]) { const e = s | (1 << ax); tri(id(s, b), id(e, b), id(e, c)); tri(id(s, b), id(e, c), id(s, c)); } }
  for (let c = 0; c < 8; c++) tri(id(c, 0), id(c, 1), id(c, 2));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(48), 2)); g.setIndex(ix); return g;
};
/** a box with soft edges, real size */
const bev = (w: number, h: number, d: number, r = 0.02) => { const k = `${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${r}`; let g = bevs.get(k); if (!g) { g = softBox(w, h, d, Math.min(r, w / 2.05, h / 2.05, d / 2.05)); bevs.set(k, g); } return g; };
/** a sheet of nu x nv cells bent through f(u, v); flip turns its face over */
const grid = (nu: number, nv: number, f: (u: number, v: number) => V3, flip = false, uv: (u: number, v: number) => [number, number] = (u, v) => [u, v]) => {
  const p: number[] = [], q: number[] = [], ix: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); q.push(...uv(i / nu, j / nv)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (flip) ix.push(a, d, b, a, c, d); else ix.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(q, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
};
const lump = (seed: number, amp: number, det: number) => {
  const g0 = new THREE.IcosahedronGeometry(1, det), P = g0.attributes.position, m = new Map<string, number>(), q: number[] = [], ix: number[] = [];
  for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i).normalize(), k = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`; let j = m.get(k); if (j === undefined) { j = q.length / 3; m.set(k, j); const n = 1 + amp * (Math.sin(v.x * 5.1 + seed) * Math.sin(v.y * 6.3 + seed * 2) + 0.7 * Math.sin(v.z * 7 + v.x * 4 + seed)); q.push(v.x * n, v.y * n, v.z * n); } ix.push(j); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(q, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((q.length / 3) * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
};
const SPECK = lump(0, 0, 0);
const BUSH = [1, 2, 3].map((i) => lump(i * 2.3, 0.16, 2)), BUSHLET = [1, 2, 3].map((i) => lump(i * 2.3, 0.15, 1));
const norm01 = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); const b = g.boundingBox!, P = g.attributes.position, U0 = g.attributes.uv; for (let i = 0; i < P.count; i++) U0.setXY(i, (P.getX(i) - b.min.x) / (b.max.x - b.min.x), (P.getY(i) - b.min.y) / (b.max.y - b.min.y)); return g; };
const archS = (w: number, h: number) => { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r * 0.8); s.absellipse(0, h - r * 0.8, r, r * 0.8, 0, PI, false, 0); s.lineTo(-r, 0); return s; };
const archs = new Map<string, THREE.BufferGeometry>();
const arch = (w: number, h: number) => { const k = `${w.toFixed(2)},${h.toFixed(2)}`; let g = archs.get(k); if (!g) { g = norm01(new THREE.ShapeGeometry(archS(w, h), 7)); archs.set(k, g); } return g; };
const extr = (s: THREE.Shape, depth: number, bevel = 0, cs = 18) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: cs });

/* ---------------- one mesh for everything that never moves ----------------
 * kinds: 0 plain, 1 plaster, 2 roof tiles, 3 grass, 4 window (uv 0..1, seed: lit when under 1), 5 stone blocks, 6 striped awning, 7 leaves, 8 lamp, 9 planks, 10 glazed tiles, 11 cloth that sways, 12 lit from inside */
class Mold {
  p: number[] = []; n: number[] = []; c: number[] = []; k: number[] = []; ix: number[] = []; F = ID; W = ID; warp: ((v: THREE.Vector3) => void) | null = null;
  add(g: THREE.BufferGeometry, M: THREE.Matrix4, color: string, kind = 0, seed = 0, tint = 1) {
    const P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, b = this.p.length / 3, L = this.W.clone().multiply(M), v = new THREE.Vector3(), nn = new THREE.Vector3(), n1 = new THREE.Matrix3().getNormalMatrix(L), n2 = new THREE.Matrix3().getNormalMatrix(this.F), col = new THREE.Color(color).multiplyScalar(tint);
    const own = kind === 4 || kind === 2 || kind === 6 || kind === 9 || kind === 11;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(L); nn.fromBufferAttribute(N, i).applyMatrix3(n1).normalize(); this.warp?.(v);
      const a = own && T ? T.getX(i) : Math.abs(nn.x) > 0.7 ? v.z : v.x, d = own && T ? T.getY(i) : Math.abs(nn.y) > 0.75 ? v.z : v.y;
      v.applyMatrix4(this.F); nn.applyMatrix3(n2).normalize(); this.p.push(v.x, v.y, v.z); this.n.push(nn.x, nn.y, nn.z); this.c.push(col.r, col.g, col.b); this.k.push(kind, a, d, seed);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.ix.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.ix.push(b + i);
  }
  bar(a: V3, b: V3, r: number, color: string, g: THREE.BufferGeometry = LOG, kind = 0, r2 = r) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); this.add(g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(r, L, r2)), color, kind); }
  at(F: THREE.Matrix4, W = ID, warp: ((v: THREE.Vector3) => void) | null = null) { this.F = F; this.W = W; this.warp = warp; return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("aC", new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute("aK", new THREE.Float32BufferAttribute(this.k, 4)); g.setIndex(this.ix); return g; }
}
const mold = (f: (m: Mold) => void) => once(() => { const m = new Mold(); f(m); return m.geo(); });

/* ---------------- the shared paint ---------------- */
const col3 = (c = "#000") => ({ value: new THREE.Color(c) });
const U = { uT: { value: 0 }, uLit: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 }, uMir: { value: 0 }, uZen: col3(), uMid: col3(), uHor: col3(), uGlow: col3(), uRim: col3(), uSun: { value: new THREE.Vector3(0, 0.1, -1) }, uCover: { value: 0 }, uStars: { value: 0 }, uCloudA: col3(), uCloudB: col3(), uIn: { value: 1 }, uHole: { value: new THREE.Vector4() }, uWin: { value: 1 }, tM: { value: null as THREE.Texture | null }, uTM: { value: new THREE.Matrix4() } };
const NOISE = `
float wh(vec2 p){ p=fract(p*vec2(0.1031,0.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float wn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y); }`;
const UNI = `uniform float uT,uLit,uWet,uRain,uMir,uCover,uStars,uIn,uWin; uniform vec4 uHole; uniform vec3 uZen,uMid,uHor,uGlow,uRim,uSun,uCloudA,uCloudB; uniform sampler2D tM; uniform mat4 uTM;
vec3 sky0(vec3 d){ float e=d.y; vec3 c=mix(uHor,uMid,smoothstep(-0.02,0.22,e)); c=mix(c,uZen,smoothstep(0.12,0.75,e)); float s=max(dot(d,normalize(uSun)),0.0); return c+uGlow*(0.55*pow(s,5.0)*smoothstep(0.55,-0.05,e)+0.5*pow(s,60.0)); }`;
const VHEAD = `#include <common>
attribute vec3 aC; attribute vec4 aK; varying vec3 vC; varying vec4 vK; varying vec3 vWp,vWn; varying vec4 vR; ${UNI}`;
const VBODY = `#include <begin_vertex>
vC=aC; vK=aK; if(uHole.w!=0.0&&(aK.x==2.0||aK.x==0.0)){ vec3 hw=(modelMatrix*vec4(position,1.0)).xyz; float hd=length(hw.xz-uHole.xy); if(hw.y>(aK.x<1.0?4.4:2.7)&&hw.y<5.2) transformed.y+=uHole.w<0.0?-uHole.w*exp(-hd*hd*1.3):0.30*exp(-(hd-uHole.w)*(hd-uHole.w)*6.8); } if(aK.x>10.5&&aK.x<11.5){ float w=aK.z; transformed+=vec3(0.03*sin(uT*2.3+position.x*4.0),0.0,0.07*sin(uT*2.9+position.x*5.0+position.y*3.0))*w; }
vWp=(modelMatrix*vec4(transformed,1.0)).xyz; vWn=normalize(mat3(modelMatrix)*normal); vR=uTM*vec4(vWp,1.0);`;
const FHEAD = `#include <common>
varying vec3 vC; varying vec4 vK; varying vec3 vWp,vWn; varying vec4 vR; ${UNI} ${NOISE}`;
const paint = once(() => {
  const m = new THREE.MeshLambertMaterial({ color: "#ffffff" });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace("#include <common>", VHEAD).replace("#include <begin_vertex>", VBODY);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", FHEAD).replace("#include <color_fragment>", `
      vec3 C=vC, E=vec3(0.0); float K=floor(vK.x+0.5), gl=0.0; vec2 q=vK.yz; float sd=vK.w;
      if(K==1.0){ float n=wn(q*1.6+sd*7.0)*0.6+wn(q*7.0+sd)*0.4; C*=0.84+0.28*n; C=mix(C,C*vec3(0.66,0.62,0.60),smoothstep(0.75,0.0,q.y+0.35*wn(q*vec2(3.0,1.0)+sd))*0.75); C*=1.0-0.25*uWet*smoothstep(0.35,0.75,wn(q*vec2(5.0,0.5)+3.0)); }
      else if(K==2.0){ float rw=q.y*6.2, r=floor(rw), a=q.x*6.0+0.5*mod(r,2.0), i=floor(a); vec2 f=vec2(fract(a)-0.5,fract(rw)); float fw=max(fwidth(q.x),fwidth(q.y))*6.0, k=clamp(1.25-fw*1.6,0.0,1.0); float rn=wh(vec2(i,r)+sd*13.0); float cv=1.0-3.0*f.x*f.x; float ed=smoothstep(0.80,1.0,f.y+0.9*f.x*f.x*0.6); C*=mix(1.0,(0.72+0.5*rn)*(0.72+0.42*cv)*(1.0-0.55*ed)*(0.84+0.3*(1.0-f.y)),k); C=mix(C,C*vec3(0.75,0.86,0.70),smoothstep(0.60,0.85,wn(q*1.3+sd))*0.5); gl=0.35*uWet*cv; }
      else if(K==3.0){ float n=wn(vWp.xz*0.9)*0.6+wn(vWp.xz*6.0)*0.4; C*=0.68+0.6*n; C=mix(C,C*vec3(1.25,1.12,0.6),smoothstep(0.55,0.8,wn(vWp.xz*0.45+4.0))*0.55); }
      else if(K==4.0){ float on=smoothstep(sd*0.72,sd*0.72+0.24,uLit*1.02)*step(sd,0.999); float h1=wh(vec2(sd*91.7,3.1)), h2=wh(vec2(sd*57.3,8.7)); vec2 w=fwidth(q)*0.8+0.004; float mu=smoothstep(0.022+w.x,0.022,abs(q.x-0.5)); mu=max(mu,smoothstep(0.018+w.y,0.018,abs(q.y-0.56))); mu=max(mu,step(min(min(q.x,1.0-q.x),min(q.y,1.0-q.y)),0.045));
        vec3 warm=mix(vec3(1.0,0.36,0.07),vec3(1.0,0.66,0.24),clamp(1.15-1.3*distance(q,vec2(0.5,0.62)),0.0,1.0)); warm*=mix(vec3(1.0),vec3(1.0,0.80,0.62),h2); float cu=smoothstep(0.02,-0.02,abs(q.x-0.5)*-1.0+0.5-(0.10+0.16*h1)*(0.55+0.9*q.y*q.y)); warm*=mix(1.0,0.50+0.18*sin(q.x*70.0),cu*0.9);
        warm*=mix(vec3(1.0),vec3(1.0,0.66,0.36),step(1.2,uWin)); float pot=step(0.35,h2)*max(smoothstep(0.16,0.14,length((q-vec2(0.28+0.4*h1,0.22))*vec2(1.0,1.25))),step(abs(q.x-0.28-0.4*h1),0.06)*step(q.y,0.14)); warm*=1.0-0.8*pot;
        vec3 gd=sky0(normalize(vec3(vWn.x*0.4+(q.x-0.5)*0.4,0.18+0.5*q.y,vWn.z)))*0.34*(0.7+0.5*step(0.5,fract(q.x*0.8+q.y*0.5+h1))); C=mix(gd,vec3(0.04),0.0)*(1.0-mu)+vC*mu; E=warm*on*uWin*(1.35+0.5*h1)*(1.0-mu)*(1.0-0.04*sin(uT*7.0+sd*60.0)); E+=gd*0.55*(1.0-on)*(1.0-mu); }
      else if(K==5.0){ vec2 b=q*vec2(3.1,5.4); float r=floor(b.y); b.x+=0.5*mod(r,2.0)+0.3*wh(vec2(r,sd)); vec2 f=fract(b)-0.5; float n=wh(floor(b)+sd); vec2 w=fwidth(b); float g=max(smoothstep(0.5-0.045-w.x,0.5,abs(f.x)),smoothstep(0.5-0.07-w.y,0.5,abs(f.y))); C*=(0.74+0.42*n)*(0.9+0.2*wn(q*17.0)); C=mix(C,C*0.42,g*0.85); C+=0.05*smoothstep(0.1,0.45,f.y)*(1.0-g); gl=0.18*uWet; }
      else if(K==6.0){ float s=step(0.5,fract(q.x*2.6)); C=mix(vec3(0.72,0.66,0.55),C,s); C*=0.9+0.12*sin(q.x*2.6*12.566); }
      else if(K==7.0){ float n=wn(vWp.xy*9.0+vWp.z*7.0)*0.6+wn(vWp.zy*21.0+vWp.x*9.0)*0.4; C*=0.50+0.95*n*n+0.35*clamp(vWn.y,0.0,1.0); gl=0.10*uWet; }
      else if(K==8.0){ E=C*(0.25+1.75*uLit)*vec3(1.0,0.74,0.46); }
      else if(K==9.0){ float a=q.x*7.0, f=abs(fract(a)-0.5); C*=(0.78+0.4*wh(vec2(floor(a),sd)))*(0.85+0.3*wn(vec2(q.x*60.0,q.y*4.0+sd))); C*=1.0-0.6*smoothstep(0.42,0.49,f); gl=0.2; }
      else if(K==10.0){ vec2 b=q/0.158, f=fract(b)-0.5; float n=wh(floor(b)+sd); vec2 a=abs(f); float e=max(a.x,a.y), g=smoothstep(0.462,0.484,e); C*=0.86+0.24*n; C=mix(C,vec3(0.62,0.60,0.56),g); float bz=smoothstep(0.38,0.46,e)*(1.0-g); C*=1.0-0.12*bz; vec2 dn=sign(f)*step(vec2(max(a.x,a.y)-0.001),a)*bz; float ln=clamp(dot(normalize(vec2(-0.5,0.8)),dn),-1.0,1.0); C*=1.0+0.35*ln; gl=0.38*(1.0-g); vec2 rf=fract(b*0.5+vec2(n*0.06)); E=vec3(0.9,0.97,1.0)*0.075*(1.0-g)*smoothstep(0.5,1.0,wn(q*vec2(1.6,1.1)+vec2(n*0.35,3.0+n*0.2)+vWn.xz)); }
      else if(K==11.0){ C*=0.92+0.1*sin(q.x*30.0); }
      else if(K==12.0){ E=C*uIn*(0.72+0.5*wn(q*1.7+sd))*mix(1.0,1.5,smoothstep(2.6,0.0,vWp.z)); C*=0.16; }
      else if(K==13.0){ vec2 p=mat2(0.96,-0.28,0.28,0.96)*vWp.xz*sd; p+=5.0*(vec2(wn(p*0.09),wn(p*0.09+7.0))-0.5)+1.2*(vec2(wn(p*0.31+3.0),wn(p*0.31))-0.5); vec2 g=p/vec2(9.0,7.5); g.x+=wh(vec2(floor(g.y),5.0)); g.x*=0.7+0.7*wh(vec2(floor(g.y),2.0)); vec2 id=floor(g), f=fract(g); float h=wh(id+2.3), w=max(fwidth(g.x),fwidth(g.y)); vec3 a=h<0.24?vec3(0.30,0.52,0.13):h<0.46?vec3(0.44,0.62,0.18):h<0.62?vec3(0.78,0.66,0.16):h<0.8?vec3(0.24,0.44,0.14):vec3(0.62,0.62,0.28); float rw=fract((h>0.5?p.x:p.y)*1.7), rk=clamp(1.0-fwidth(p.x)*3.0,0.0,1.0); a*=1.0+0.16*rk*(smoothstep(0.2,0.5,rw)-smoothstep(0.6,0.9,rw)-0.4); vec2 e=min(f,1.0-f)*vec2(9.0,7.5); float hd=smoothstep(0.55+w*4.0,0.25,min(e.x,e.y)+0.3*wn(p*2.0)); a=mix(a,vec3(0.10,0.24,0.07),hd); vec3 lw=vec3(0.30,0.52,0.14)*(0.75+0.5*wn(vWp.xz*5.0)); float near=smoothstep(9.0,6.0,abs(vWp.x))*smoothstep(-50.0,-42.0,vWp.z)*step(sd,1.5); C=mix(a*(0.82+0.36*wn(p*0.9)),lw,near); }
      else if(K==14.0){ vec2 b=vWp.xz/vec2(0.21,0.155); b.y+=0.5*sin(vWp.x*1.4); float r=floor(b.y); b.x+=0.5*mod(r,2.0)+0.2*wh(vec2(r,1.0)); vec2 id=floor(b), f=fract(b)-0.5, w=fwidth(b); float k=clamp(1.5-max(w.x,w.y)*1.8,0.0,1.0), n=wh(id+0.5); vec2 e=abs(f); float g=max(smoothstep(0.38-w.x,0.49,e.x),smoothstep(0.36-w.y,0.48,e.y)); vec2 tl=sign(f)*smoothstep(0.16,0.46,e); float ln=dot(tl,vec2(-0.5,0.5)); vec3 st=C*(0.78+0.42*n)*(0.9+0.2*wn(vWp.xz*34.0)); st*=1.0+0.34*ln; float dt=clamp(1.3-max(w.x,w.y)*14.0,0.0,1.0); st*=1.0+dt*(0.42*(wn(vWp.xz*95.0)-0.5)+0.36*(wn(vWp.xz*260.0)-0.5)+0.3*(wn(vWp.xz*19.0+id)-0.5)); vec3 jo=mix(C*vec3(0.34,0.36,0.30),vec3(0.12,0.16,0.06)*(0.5+0.8*wn(vWp.xz*140.0)),0.6*smoothstep(0.5,0.75,wn(vWp.xz*2.3))); C=mix(C*0.92,mix(st,jo,g),k); C*=0.84+0.3*wn(vWp.xz*0.7); C*=1.0-0.35*uWet; gl=0.10+0.8*uWet*(0.4+0.6*g); }
      else if(K==15.0){ float n=wn(q*9.0+sd)*0.5+wn(q*31.0+sd)*0.5; C*=0.8+0.4*n; }
      if(uHole.w>0.0&&(K==2.0||K==0.0)&&vWp.y>2.7){ vec2 h=vWp.xz-uHole.xy; float an=atan(h.y,h.x); if(length(h)<uHole.w*(0.86+0.2*sin(an*5.0+1.0)+0.12*sin(an*11.0))) discard; }
      diffuseColor.rgb*=C;`).replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=E;").replace("#include <opaque_fragment>", `
      vec3 Vw=normalize(cameraPosition-vWp); vec3 Nw=normalize(vWn)*(gl_FrontFacing?1.0:-1.0); float nv=clamp(dot(Nw,Vw),0.0,1.0), fr=pow(1.0-nv,4.0); vec3 Rf=reflect(-Vw,Nw); Rf.y=abs(Rf.y);
      if(K!=4.0&&K!=8.0&&K!=12.0){ outgoingLight+=sky0(Rf)*(fr*0.10+gl*(0.05+0.55*fr)+uWet*clamp(Nw.y,0.0,1.0)*(0.05+0.45*fr)); outgoingLight+=uRim*pow(1.0-nv,2.6)*(0.45+0.55*Nw.y); }
      #include <opaque_fragment>`);
  };
  return m;
});
const inside = once(() => { const m = paint().clone(); m.onBeforeCompile = paint().onBeforeCompile; m.side = THREE.DoubleSide; return m; });
/* ---------------- light and sky ---------------- */
type Mood = { zen: string; mid: string; hor: string; glow: string; sun: V3; cover: number; stars: number; ca: string; cb: string; key: V3; col: string; kI: number; sky: string; gnd: string; hI: number; env: number; fog: string; fd: number; rim: string };
const DAY: Mood = { zen: "#2f7fdc", mid: "#7fbcf0", hor: "#d5ebf5", glow: "#ffe6b0", sun: [-0.7, 0.4, -0.6], cover: 0.0, stars: 0, ca: "#fff3df", cb: "#a9c2e0", key: [-0.62, 0.85, 0.62], col: "#ffdfae", kI: 2.7, sky: "#c4dcff", gnd: "#c4966a", hI: 0.95, env: 0.5, fog: "#cfe2ea", fd: 0.0058, rim: "#3a3226" };
const DOME = new THREE.SphereGeometry(10, 24, 16);
const skyMat = once(() => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
  vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0); p.z=p.w*0.99999; gl_Position=p; }`,
  fragmentShader: `${UNI} ${NOISE} varying vec3 vD; float fb(vec2 p){ return 0.5*wn(p)+0.27*wn(p*2.1+3.0)+0.15*wn(p*4.3+9.0)+0.08*wn(p*8.9); }
    void main(){ vec3 d=normalize(vD); vec3 c=sky0(d); float e=d.y, star=0.0, ca=0.0; vec2 q=vec2(degrees(atan(d.x,-d.z)),degrees(asin(clamp(e,-1.0,1.0))));
      if(uStars>0.0&&e>0.1){ vec2 g=q*0.75, id=floor(g), f=fract(g)-0.5; float h=wh(id+3.0); vec2 o=vec2(wh(id+11.0),wh(id+23.0))-0.5; star=step(0.6,h)*smoothstep(0.03+0.10*h*h*h,0.0,length(f-o*0.7))*(0.75+0.45*sin(uT*2.6+h*90.0))*smoothstep(0.12,0.4,e)*uStars*1.7; }
      if(e>-0.05){ vec2 u=vec2(d.x,d.z)/(e+0.22)*2.1+vec2(uT*0.008,0.0); u.y*=1.7; vec2 u2=u+0.6*wn(u*0.7), sv=normalize(uSun.xz+1e-3); float n=fb(u2), l=(0.55*wn(u2+0.22*sv)+0.32*wn((u2+0.22*sv)*2.1+3.0)+0.09); float a=smoothstep(mix(0.55,0.18,uCover),mix(0.74,0.52,uCover),n)*smoothstep(-0.02,0.12,e); float s=clamp(0.5+(n-l)*3.4,0.0,1.0); vec3 cc=mix(uCloudB,uCloudA,s*(1.0-0.55*smoothstep(0.1,0.9,e)*uStars)); c=mix(c,mix(cc,c,0.12),a*0.92); ca=a; } c+=vec3(0.95,0.95,1.15)*star*(1.0-ca)*(1.0-ca);
      gl_FragColor=vec4(c,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
const Sky: React.FC = () => <mesh geometry={DOME} material={skyMat()} frustumCulled={false} renderOrder={50} />;
/** what shiny things see: a soft room of light, one big window and one warm lamp. Baked once per tab */
const envs = new WeakMap<THREE.WebGLRenderer, Map<string, THREE.Texture>>();
const Env: React.FC<{ kind: "day" | "dusk" | "room"; k: number }> = ({ kind, k }) => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    let e = envs.get(gl); if (!e) { e = new Map(); envs.set(gl, e); }
    let x = e.get(kind);
    if (!x) {
      const s = new THREE.Scene(), top = kind === "dusk" ? "#6f7fe0" : "#bcd8ff", bot = kind === "dusk" ? "#8a5a4a" : "#d8b48c", mid = kind === "dusk" ? "#b48ac0" : "#f3ecdd";
      s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(mid) }, g: { value: new THREE.Color(bot) } }, vertexShader: "varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }", fragmentShader: "varying vec3 v; uniform vec3 a,b,g; void main(){ float e=normalize(v).y; vec3 c=e>0.0?mix(b,a,pow(e,0.6)):mix(b,g,pow(-e,0.5)); gl_FragColor=vec4(c,1.0); }" })));
      const pan = (p: V3, w: number, h: number, c: string, i: number) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); q.position.set(...p); q.lookAt(0, 0, 0); s.add(q); };
      pan([-8, 9, 8], 7, 8, "#fff0d8", kind === "dusk" ? 2.6 : 4.5); pan([10, 4, 5], 2.5, 8, kind === "dusk" ? "#ffb060" : "#dcecff", 3); pan([6, 5, -10], 8, 5, kind === "dusk" ? "#8aa4ff" : "#ffffff", 2.4);
      const pm = new THREE.PMREMGenerator(gl); x = pm.fromScene(s, 0.02).texture; pm.dispose(); e.set(kind, x);
    }
    scene.environment = x; scene.environmentIntensity = k;
    return () => { scene.environment = null; };
  }, [gl, scene, kind, k]);
  return null;
};
const Key: React.FC<{ dir: V3; col: string; I: number; size: number; at: V3; map?: number }> = ({ dir, col, I, size, at, map = 2048 }) => {
  const l = useMemo(() => { const q = new THREE.DirectionalLight(); q.castShadow = true; q.shadow.mapSize.set(map, map); return q; }, [map]);
  useEffect(() => () => l.dispose(), [l]);
  useLayoutEffect(() => {
    const d = new THREE.Vector3(...dir).normalize().multiplyScalar(24); l.color.set(col); l.intensity = I; l.position.set(at[0] + d.x, at[1] + d.y, at[2] + d.z); l.target.position.set(...at); l.target.updateMatrixWorld();
    const c = l.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 2; c.far = 60; c.updateProjectionMatrix(); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.shadow.radius = 2;
  });
  return <><primitive object={l} /><primitive object={l.target} /></>;
};
/** puts the mood into the shared paint and lights the set */
const Light: React.FC<{ t: number; m: Mood; lit: number; wet?: number; rain?: number; mir?: boolean; size: number; at: V3; env?: "day" | "dusk" | "room"; inI?: number; sky?: boolean; winI?: number }> = ({ t, m, lit, wet = 0, rain = 0, mir = false, size, at, env = "day", inI = 1, sky = true, winI = 1 }) => {
  useLayoutEffect(() => { U.uT.value = t; U.uLit.value = lit; U.uWet.value = wet; U.uRain.value = rain; U.uMir.value = mir ? 1 : 0; U.uZen.value.set(m.zen); U.uMid.value.set(m.mid); U.uHor.value.set(m.hor); U.uGlow.value.set(m.glow); U.uRim.value.set(m.rim); U.uSun.value.set(...m.sun); U.uCover.value = m.cover; U.uStars.value = m.stars; U.uCloudA.value.set(m.ca); U.uCloudB.value.set(m.cb); U.uIn.value = inI; U.uWin.value = winI; });
  return <><Env kind={env} k={m.env} /><hemisphereLight args={[m.sky, m.gnd, m.hI]} /><Key dir={m.key} col={m.col} I={m.kI} size={size} at={at} />{sky && <Sky />}<Fog color={m.fog} density={m.fd} /></>;
};
const Baked: React.FC<{ g: () => THREE.BufferGeometry; cast?: boolean; two?: boolean; noMirror?: boolean; order?: number }> = ({ g, cast = true, two, noMirror, order = 0 }) => <mesh renderOrder={order} geometry={g()} material={two ? inside() : paint()} castShadow={cast} receiveShadow frustumCulled={false} userData={{ noMirror }} />;

/** drawn into the shadow map only: simple stand-ins cast the shadows of detailed things */
const GHOST = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false });

/* ---------------- things in the air ---------------- */
type Puff = { p: V3; s: number; o: number; c?: string; r?: number };
const puffMat = (glow: boolean) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, fog: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
  vertexShader: `attribute vec3 iP; attribute vec4 iC; attribute vec2 iS; varying vec2 q; varying vec4 vC; varying float vS; void main(){ q=position.xy*2.0; vC=iC; vS=iS.y; vec4 m=modelViewMatrix*vec4(iP,1.0); float c=cos(iS.y),s=sin(iS.y); m.xy+=mat2(c,s,-s,c)*position.xy*iS.x*2.0; gl_Position=projectionMatrix*m; }`,
  fragmentShader: `${NOISE} varying vec2 q; varying vec4 vC; varying float vS; void main(){ float r=dot(q,q); if(r>1.0) discard; ${glow ? "float a=pow(1.0-r,2.0)*0.55+0.45*pow(1.0-sqrt(r),4.0); gl_FragColor=vec4(vC.rgb*a*vC.a,1.0);" : "float n=wn(q*2.3+vS*5.0)*0.6+wn(q*5.0+vS*9.0)*0.4; float a=smoothstep(0.0,0.75,1.0-r-0.55*n*r); gl_FragColor=vec4(vC.rgb*(0.86+0.22*n),a*vC.a);"}
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
});
const PUFF = once(() => puffMat(false)), GLOW = once(() => puffMat(true));
/** soft round clouds (dust, steam, smoke) or, with glow, halos of light. World coordinates */
const Puffs: React.FC<{ list: Puff[]; glow?: boolean; max?: number }> = ({ list, glow, max = 64 }) => {
  const g = useMemo(() => { const q = new THREE.InstancedBufferGeometry(); q.index = QUAD.index; q.setAttribute("position", QUAD.attributes.position); q.setAttribute("iP", new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3)); q.setAttribute("iC", new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4)); q.setAttribute("iS", new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2)); return q; }, [max]);
  useEffect(() => () => g.dispose(), [g]);
  useLayoutEffect(() => {
    const P = g.attributes.iP as THREE.BufferAttribute, C = g.attributes.iC as THREE.BufferAttribute, S = g.attributes.iS as THREE.BufferAttribute, c = new THREE.Color(), n = Math.min(max, list.length);
    for (let i = 0; i < n; i++) { const o = list[i]; P.setXYZ(i, ...o.p); c.set(o.c ?? "#ffffff"); C.setXYZW(i, c.r, c.g, c.b, o.o); S.setXY(i, o.s, o.r ?? i * 1.7); }
    P.needsUpdate = C.needsUpdate = S.needsUpdate = true; g.instanceCount = n;
  });
  return <mesh geometry={g} material={glow ? GLOW() : PUFF()} frustumCulled={false} renderOrder={glow ? 60 : 58} />;
};
/* ---------------- how a house is built ---------------- */
const OAK = "#6b4630", DARKW = "#4a3226", STONE = "#a89a8c", TERRA = "#c8603a";
const WALLS = ["#ecd2a0", "#e8b892", "#dfa08a", "#b9cfae", "#a9c4cf", "#efdcbc", "#e9c06e", "#d9a9a4", "#cbb7d6", "#e5cfa9"], ROOFS = ["#c8603a", "#b9502f", "#d5734a", "#a8472f", "#c56b45"], SHUT = ["#3f7d74", "#a8443a", "#40618f", "#6d8a4b", "#7d4f7e", "#d08a35"];
type RoofO = { L: number; span: number; rise: number; over: number; sag: number; nu: number; nv: number };
const roofH = (o: RoofO, v: number) => o.rise * (1 - (v * (o.span / 2 + o.over)) / (o.span / 2)) - 0.13 * o.rise * Math.sin(PI * Math.min(1, v));
/** two curved slopes of tiles with thickness; the ridge runs along x */
const roof = (m: Mold, M: THREE.Matrix4, o: RoofO, color: string, seed: number, near: boolean, trim: string) => {
  const half = o.span / 2 + o.over, P = (s: number, u: number, v: number, up: number): V3 => [(u - 0.5) * o.L, roofH(o, v) - o.sag * Math.sin(PI * u) * (1 - 0.6 * v) + up, s * v * half], sl = Math.hypot(half, o.rise);
  for (const s of [1, -1]) {
    m.add(grid(o.nu, o.nv, (u, v) => P(s, u, v, 0.1), s > 0, (u, v) => [u * o.L, v * sl]), M, color, 2, seed);
    if (near) { m.add(grid(o.nu, 1, (u, v) => P(s, u, 1, 0.1 - v * 0.09), s > 0), M, color, 0, 0, 0.55); m.add(grid(o.nu, 2, (u, v) => P(s, u, v, 0.0), s < 0), M, trim, 0, 0, 0.5); const n = Math.round(o.L / 0.165); for (let i = 0; i <= n; i++) { const q = P(s, i / n, 0.985, 0.075); m.add(TEN, M.clone().multiply(tf(q, [0.066, 0.12, 0.052], [s * 1.05, 0, 0])), color, 0, 0, 0.72 + 0.4 * hash(i + seed)); } }
    for (const e of [0, 1]) m.add(grid(1, o.nv, (u, v) => P(s, e, v, 0.11 - u * 0.15), (s > 0) !== (e === 1)), M, trim, 0, 0, 0.9);
  }
  const n = o.nv <= 2 ? 0 : Math.round(o.L / (near ? 0.24 : 0.9)); for (let i = 0; i < n; i++) { const q = P(1, (i + 0.5) / n, 0, 0.1); m.add(near ? TUBE : LOG, M.clone().multiply(tf(q, [0.085 + 0.008 * hash(i), o.L / n * 0.53, 0.085], [0, 0, PI / 2])), color, 0, 0, 0.75 + 0.3 * hash(i * 3 + seed)); }
};
const gable = (o: RoofO) => { const s = new THREE.Shape(), ve = o.span / 2 / (o.span / 2 + o.over); s.moveTo(-o.span / 2, -0.02); for (let i = -6; i <= 6; i++) { const v = (Math.abs(i) / 6) * ve; s.lineTo(((i < 0 ? -1 : 1) * v * (o.span / 2 + o.over)), Math.max(0, roofH(o, v) + 0.02)); } s.lineTo(o.span / 2, -0.02); return new THREE.ShapeGeometry(s); };
const FLOWERS = ["#e8485a", "#f2a03c", "#e87fb0", "#e8e0d0", "#b06fd0"];
/* one leaf, base at the origin, pointing up */
const leafG = grid(2, 3, (u, v) => { const a = (u - 0.5) * 2, w = 0.42 * Math.sin(PI * Math.min(1, 0.06 + v * 0.94)) ** 0.8; return [a * w, v, 0.16 * a * a + 0.25 * v * v]; });
/** a round tuft of leaves */
const tuft = (m: Mold, p: V3, rad: number, n: number, seed: number, L = 0.11) => { for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, e = 1 - u * 1.35, q = Math.sqrt(Math.max(0.02, 1 - e * e)), a = i * 2.4 + seed, d = new THREE.Vector3(q * Math.cos(a), Math.max(-0.2, e) + 0.25, q * Math.sin(a)).normalize(), M = new THREE.Matrix4().compose(new THREE.Vector3(p[0] + d.x * rad * 0.35, p[1] + d.y * rad * 0.35, p[2] + d.z * rad * 0.35), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.9)), new THREE.Vector3(1, 1, 1).multiplyScalar(L * (0.8 + 0.5 * hash(i + seed)))); m.add(leafG, M, ["#4f8a45", "#6aa04c", "#5b9446"][i % 3], 7, 0, 0.75 + 0.45 * hash(i * 3 + seed)); } };
type WinO = { lod: number; arch?: boolean; shut?: string; box?: boolean; trim: string };
/** a window on the wall m.W stands for. seed under 1 lights up at dusk, 2 stays dark */
const windowAt = (m: Mold, x: number, y: number, w: number, h: number, z: number, seed: number, o: WinO) => {
  if (o.lod === 2) { m.add(QUAD, tf([x, y, z + 0.03], [w * 1.22, h * 1.12, 1]), "#5a4438", 4, seed); return; }
  const G = o.arch ? arch(w, h) : QUAD, B = o.arch ? arch(w + 0.14, h + 0.09) : null, b = y - h / 2;
  if (B) { m.add(B, tf([x, b - 0.02, z + 0.035]), o.trim); m.add(G, tf([x, b, z + 0.045]), "#6a4a38", 4, seed); }
  else if (o.lod === 1) { m.add(CUBE, tf([x, y, z], [w + 0.12, h + 0.12, 0.06]), o.trim); m.add(G, tf([x, y, z + 0.04], [w, h, 1]), "#6a4a38", 4, seed); }
  else { m.add(G, tf([x, y, z + 0.015], [w, h, 1]), "#6a4a38", 4, seed); for (const s of [-1, 1]) m.add(bev(0.07, h + 0.13, 0.09, 0.015), tf([x + s * (w / 2 + 0.03), y, z + 0.035]), o.trim); m.add(bev(w + 0.16, 0.08, 0.1, 0.015), tf([x, y + h / 2 + 0.035, z + 0.04]), o.trim); }
  if (o.lod === 0) m.add(bev(w + 0.24, 0.07, 0.17, 0.02), tf([x, b - 0.045, z + 0.07]), o.trim, 0, 0, 0.9);
  if (o.shut) for (const s of [-1, 1]) { const sw = w * 0.52, X = x + s * (w / 2 + sw / 2 + 0.085); if (o.lod === 0) { m.add(bev(sw, h + 0.06, 0.05, 0.012), tf([X, y, z + 0.045], 1, [0, s * -0.16, 0]), o.shut); for (let i = 0; i < 7; i++) m.add(CUBE, tf([X, y - h * 0.4 + i * h * 0.133, z + 0.075], [sw * 0.72, h * 0.07, 0.02], [0.5, s * -0.16, 0]), o.shut, 0, 0, 1.25); } else m.add(CUBE, tf([X, y, z + 0.04], [sw, h, 0.04]), o.shut); }
  if (o.box) { m.add(bev(w + 0.12, 0.15, 0.19, 0.025), tf([x, b - 0.14, z + 0.13]), OAK, 0); const n = o.lod === 0 ? 11 : 5; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5, k = seed * 7 + i; if (o.lod === 0) tuft(m, [x + u * (w + 0.06), b - 0.07, z + 0.14], 0.05, 6, k, 0.085); else m.add(BUSHLET[i % 3], tf([x + u * (w + 0.06), b - 0.045 + 0.03 * hash(k), z + 0.13 + 0.05 * (hash(k + 2) - 0.5)], [0.075, 0.07, 0.07]), "#5b8f43", 7); if (o.lod === 0) for (let j = 0; j < 2; j++) m.add(SPECK, tf([x + u * (w + 0.1) + 0.05 * (hash(k + j) - 0.5), b + 0.02 + 0.06 * hash(k * 2 + j), z + 0.16 + 0.05 * hash(k + 4 + j)], 0.031 + 0.012 * hash(k + 5)), FLOWERS[Math.floor(hash(seed * 3) * 4.99 + (i % 3 === 0 ? 1 : 0)) % 5], 0); } }
};
const doorAt = (m: Mold, x: number, z: number, w: number, h: number, color: string, trim: string, lit: number) => {
  m.add(extr(archS(w + 0.2, h + 0.1), 0.07, 0.012, 9), tf([x, 0, z - 0.02]), trim); m.add(arch(w, h), tf([x, 0.02, z + 0.068]), color, 9, x); m.add(arch(w * 0.46, h * 0.28), tf([x, h * 0.6, z + 0.074]), "#4a3226", 4, lit);
  m.add(ORB, tf([x + w * 0.36, h * 0.46, z + 0.1], 0.035), "#d9a441"); for (const y of [0.24, h * 0.52]) m.add(bev(w * 0.5, 0.045, 0.02, 0.008), tf([x - w * 0.22, y, z + 0.075]), "#3a3034"); m.add(bev(w + 0.4, 0.12, 0.42, 0.03), tf([x, 0.05, z + 0.2]), STONE, 5);
};
/** a lantern: iron cage, warm glass */
const lantern = (m: Mold, M: THREE.Matrix4, s = 1, c = "#ff9d3c") => { const q = (p: V3, k: V3 | number, r?: V3) => M.clone().multiply(tf([p[0] * s, p[1] * s, p[2] * s], typeof k === "number" ? k * s : [k[0] * s, k[1] * s, k[2] * s], r)); m.add(new THREE.CylinderGeometry(0.1, 0.07, 0.24, 6), q([0, 0, 0], 1), c, 8); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + PI / 6; m.add(CUBE, q([0.092 * Math.sin(a), 0, 0.092 * Math.cos(a)], [0.014, 0.26, 0.014], [0.12 * Math.cos(a), 0, -0.12 * Math.sin(a)]), "#2b2a35"); } m.add(CONE, q([0, 0.19, 0], [0.16, 0.13, 0.16]), "#2b2a35"); m.add(ORB, q([0, 0.27, 0], 0.025), "#2b2a35"); m.add(TUBE, q([0, -0.135, 0], [0.085, 0.03, 0.085]), "#2b2a35"); };
type HouseO = { x: number; z: number; y?: number; ry?: number; w: number; d: number; fl?: number; rise?: number; wall: string; roof: string; trim?: string; shut?: string; front?: boolean; timber?: boolean; shop?: string; seed: number; lod: 0 | 1 | 2; dormer?: boolean; lights?: number };
const house = (m: Mold, o: HouseO) => {
  const { x, z, y = 0, ry = 0, w, d, fl = 2, rise = 1.35, trim = "#e2d2b4", seed, lod, lights = 0.72 } = o, H0 = 1.9, H1 = 1.55, top = H0 + (fl - 1) * H1, J = lod === 2 ? 0 : 0.11, r = (i: number) => hash(seed * 31.7 + i * 3.3), lit = (i: number) => (r(i) < lights ? 0.05 + 0.9 * r(i + 50) : 2);
  const lean = (r(1) - 0.5) * 0.05, F = tf([x, y, z], 1, [0, ry, 0]), warp = lod === 2 ? null : (v: THREE.Vector3) => { v.x += lean * v.y + 0.022 * Math.sin(v.y * 1.7 + seed * 3); v.z += 0.012 * Math.sin(v.y * 1.3 + seed); };
  m.at(F, ID, warp);
  for (let f = 0; f < fl; f++) {
    const y0 = f ? H0 + (f - 1) * H1 : 0, h = f ? H1 : H0, j = J * f, fw = w + j * 0.7;
    m.add(CUBE, tf([0, y0 + h / 2, -d / 2 + j / 2], [fw, h, d + j]), o.wall, 1, seed);
    if (lod < 2 && f) { m.add(CUBE, tf([0, y0 + 0.02, -d / 2 + j / 2], [fw + 0.09, 0.13, d + j + 0.09]), OAK); if (lod === 0) { const n = Math.round(fw / 0.42); for (let i = 0; i <= n; i++) m.add(bev(0.1, 0.11, 0.24, 0.02), tf([(i / n - 0.5) * (fw - 0.1), y0 - 0.085, j - 0.03]), DARKW); } }
    if (o.timber && f) { const n = Math.round(fw / 0.95), z1 = j + 0.012; for (let i = 0; i <= n; i++) m.add(CUBE, tf([(i / n - 0.5) * (fw - 0.09), y0 + h / 2, z1], [0.1, h, 0.05]), OAK, 0, 0, 0.9 + 0.2 * r(i)); m.add(CUBE, tf([0, y0 + h * 0.3, z1], [fw, 0.08, 0.045]), OAK); for (const s of [-1, 1]) m.add(CUBE, tf([s * (fw / 2 - 0.27), y0 + h * 0.17, z1], [0.07, 0.62, 0.04], [0, 0, s * -0.95]), OAK); }
    // windows on the front
    if (f || !o.shop) { const n = Math.max(1, Math.round(fw / (lod === 2 ? 1.0 : 1.15))), dr = !f && lod < 2 ? Math.floor(r(9) * n) : -1; for (let i = 0; i < n; i++) { const X = ((i + 0.5) / n - 0.5) * (fw - 0.15); if (i === dr) doorAt(m, X, j, 0.74, 1.42, SHUT[Math.floor(r(12) * 6)], trim, lit(77)); else windowAt(m, X, y0 + (f ? 0.86 : 1.08), 0.47, 0.72, j, lit(f * 10 + i), { lod, trim, shut: o.shut && !o.timber ? o.shut : undefined, box: lod < 2 && r(i + f * 7 + 20) > 0.35, arch: lod === 0 && !o.timber && f === 0 }); } }
  }
  const j = J * (fl - 1), fw = w + j * 0.7, fd = d + j, zc = -d / 2 + j / 2;
  // sides
  for (const s of [-1, 1]) { m.at(F, tf([s * fw / 2, 0, zc], 1, [0, s * PI / 2, 0]), warp); const n = Math.max(1, Math.round(fd / 1.5)); for (let f = lod === 2 ? 0 : 1; f < fl; f++) for (let i = 0; i < n; i++) windowAt(m, ((i + 0.5) / n - 0.5) * fd, (f ? H0 + (f - 1) * H1 + 0.86 : 1.05), 0.45, 0.7, 0, lit(200 + s * 40 + f * 10 + i), { lod: lod === 0 ? 1 : lod, trim }); }
  m.at(F, ID, warp);
  if (lod === 0) { m.add(bev(w + 0.1, 0.36, d + 0.1, 0.03), tf([0, 0.16, -d / 2 + 0.01]), STONE, 5, seed); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) m.add(bev(i % 2 ? 0.2 : 0.3, 0.235, 0.06, 0.02), tf([s * (w / 2 - (i % 2 ? 0.09 : 0.14)), 0.46 + i * 0.245, 0.012]), "#b3a591", 5, i, 0.95 + 0.15 * r(i + 30)); }
  // roof
  const R: RoofO = o.front ? { L: fd + 0.5, span: fw, rise: rise * (fw / 2.6), over: 0.24, sag: 0.09, nu: lod === 2 ? 1 : 6, nv: lod === 2 ? 2 : 5 } : { L: fw + 0.36, span: fd, rise, over: 0.3, sag: lod === 2 ? 0.08 : 0.12, nu: lod === 2 ? 3 : 8, nv: lod === 2 ? 2 : 5 }, RM = tf([0, top, zc], 1, [0, o.front ? PI / 2 : 0, 0]);
  roof(m, RM, R, o.roof, seed, lod === 0, trim);
  const gg = gable(R); for (const s of [-1, 1]) { const GM = o.front ? tf([0, top, zc + s * fd / 2], 1, [0, s > 0 ? 0 : PI, 0]) : tf([s * fw / 2, top, zc], 1, [0, s * PI / 2, 0]); m.add(gg, GM, o.wall, 1, seed); if (o.front && s > 0) { windowAt(m, 0, top + R.rise * 0.36, 0.42, 0.52, j, lit(99), { lod, trim, arch: lod === 0 }); if (o.timber) for (const q of [-1, 1]) m.add(CUBE, tf([q * fw * 0.26, top + R.rise * 0.2, j + 0.012], [0.08, R.rise * 0.42, 0.045]), OAK); } }
  const cx = (r(40) - 0.5) * w * 0.5, cz = zc + (o.front ? 0 : -0.35); m.add(CUBE, tf([cx + (o.front ? w * 0.22 : 0), top + rise * 0.95, cz], [0.36, rise * 0.9, 0.36]), "#b08a72", 5, seed); if (lod < 2) { m.add(bev(0.46, 0.09, 0.46, 0.02), tf([cx + (o.front ? w * 0.22 : 0), top + rise * 1.41, cz]), STONE); for (const s of [-1, 1]) m.add(TUBE, tf([cx + (o.front ? w * 0.22 : 0) + s * 0.1, top + rise * 1.41 + 0.13, cz], [0.055, 0.2, 0.055]), TERRA); }
  if (o.dormer && !o.front) for (const s of fw > 2.8 ? [-1, 1] : [0]) { const X = s * fw * 0.24, Y = top + rise * 0.24, Z = j - fd * 0.13; m.add(CUBE, tf([X, Y + 0.08, Z - 0.3], [0.66, 1.1, 0.8]), o.wall, 1, seed); windowAt(m, X, Y + 0.3, 0.38, 0.46, Z + 0.1, lit(120 + s), { lod, trim }); roof(m, tf([X, Y + 0.62, Z - 0.25], 1, [0, PI / 2, 0]), { L: 0.95, span: 0.66, rise: 0.36, over: 0.12, sag: 0, nu: 1, nv: 2 }, o.roof, seed, false, trim); m.at(F, ID, warp); m.add(gable({ L: 1, span: 0.66, rise: 0.36, over: 0.12, sag: 0, nu: 1, nv: 1 }), tf([X, Y + 0.62, Z + 0.1]), o.wall, 1, seed); }
  if (o.shop) {
    const c = o.shop, dx = r(9) > 0.5 ? 1 : -1, wx = -dx * 0.42 * w * 0.5, ww = w * 0.52; m.add(bev(ww + 0.22, 1.22, 0.1, 0.03), tf([wx, 0.98, 0.02]), OAK); for (let i = 0; i < 2; i++) windowAt(m, wx + (i - 0.5) * ww * 0.5, 1.0, ww * 0.46, 1.02, 0.06, 0.02 + i * 0.03, { lod: 1, trim: OAK }); m.add(bev(ww + 0.3, 0.09, 0.26, 0.02), tf([wx, 0.38, 0.12]), OAK);
    for (let i = 0; i < 7; i++) { const X = wx + ((i + 0.5) / 7 - 0.5) * ww; m.add(i % 2 ? BEAD : ORB, tf([X, 0.49, 0.18], [0.085, 0.07, 0.075]), ["#d99a4e", "#c97b34", "#e8b65c", "#cf8a45"][i % 4]); }
    doorAt(m, dx * w * 0.31, 0, 0.74, 1.42, c, trim, 0.04);
    const A = (u: number, v: number): V3 => [(u - 0.5) * (w + 0.1), 2.02 - 0.44 * v - 0.05 * Math.sin(PI * v), 0.05 + 0.86 * v]; m.add(grid(14, 4, A, true, (u, v) => [u * w, v]), ID, c, 6); m.add(grid(14, 4, A, false, (u, v) => [u * w, v]), tf([0, -0.012, 0]), c, 6, 0, 0.5);
    const nS = Math.round(w * 5.2); for (let i = 0; i < nS; i++) m.add(arch(w / nS * 0.98, 0.15), tf([((i + 0.5) / nS - 0.5) * (w + 0.1), 1.6, 0.91], 1, [0, 0, PI]), i % 2 ? c : "#d3c5a8"); for (const s of [-1, 1]) m.bar([s * w * 0.49, 1.25, 0.06], [s * w * 0.49, 1.6, 0.88], 0.016, "#2b2a35");
    m.add(bev(w * 0.8, 0.3, 0.06, 0.03), tf([0, 2.26, 0.06]), c, 0, 0, 0.8); m.add(bev(w * 0.74, 0.22, 0.03, 0.02), tf([0, 2.26, 0.085]), "#e2cf9f"); for (let i = 0; i < 5; i++) m.add(i % 2 ? ORB : BEAD, tf([(i - 2) * w * 0.12, 2.26, 0.105], [0.075, 0.055, 0.02]), c);
  }
};
const tree = (m: Mold, x: number, y: number, z: number, s: number, seed: number, tall = false, far = false) => {
  m.at(tf([x, y, z], s, [0, hash(seed) * 6, 0])); m.bar([0, -0.3, 0], [0.05, tall ? 0.9 : 1.1, 0], 0.09, DARKW, LOG); const B = far ? BUSHLET : BUSH, g = ["#5f9a4a", "#4f8a4c", "#77a848", "#8fae4a"][Math.floor(hash(seed * 3) * 3.99)];
  if (tall && !far) { for (let i = 0; i < 9; i++) { const u = i / 8, a = i * 2.4 + seed, w = 0.4 * Math.sin(PI * (0.2 + 0.78 * u)) + 0.06; m.add(BUSH[i % 3], tf([w * 0.42 * Math.cos(a), 0.55 + 2.3 * u, w * 0.42 * Math.sin(a)], [w * 0.8, 0.36, w * 0.8]), g, 7, 0, 0.7 + 0.25 * hash(i + seed)); } }
  else if (tall) { m.add(B[0], tf([0, 1.7, 0], [0.42, 1.35, 0.42]), g, 7, 0, 0.8); m.add(B[1], tf([0.06, 1.1, 0.05], [0.5, 0.8, 0.48]), g, 7, 0, 0.72); }
  else for (let i = 0; i < (far ? 3 : 5); i++) { const a = i * 2.4 + seed, q = i ? 0.45 : 0; m.add(B[i % 3], tf([q * Math.cos(a), 1.5 + 0.28 * hash(seed + i) + (i ? 0 : 0.35), q * Math.sin(a)], 0.5 + 0.16 * hash(seed * 2 + i)), g, 7, 0, 0.8 + 0.3 * hash(i + seed)); }
};
const lampPost = (m: Mold, x: number, z: number, y = 0, h = 2.25, s = 1) => { m.at(tf([x, y, z])); const I = "#2f3140"; m.add(TUBE, tf([0, 0.1, 0], [0.13, 0.2, 0.13]), I); m.add(TUBE, tf([0, 0.24, 0], [0.09, 0.1, 0.09]), I); m.add(TUBE, tf([0, h / 2, 0], [0.036, h, 0.036]), I); m.add(ORB, tf([0, 0.62, 0], [0.06, 0.04, 0.06]), I); m.add(ORB, tf([0, h - 0.12, 0], [0.07, 0.05, 0.07]), I); m.bar([-0.22, h - 0.16, 0], [0.22, h - 0.16, 0], 0.014, I); lantern(m, tf([0, h + 0.18, 0]), 1.25 * s); };


/* ================================================================ the lane ================================================================ */
type M4 = THREE.Matrix4;
const v3 = (p: V3) => new THREE.Vector3(...p);
/** middle of the lane and height of the land. Flat from Nan's door to z = -12, then it climbs a hill whose crest is at z = -74 */
export const laneX = (z: number) => { const d = Math.max(0, -z - 22); return 3.4 * smooth(d / 26) * Math.sin(d * 0.082); };
const laneY = (z: number) => { const d = Math.max(0, -z - 11); return 13.5 * smooth(d / 63) - 3 * smooth((d - 63) / 22); };
export const landY = (x: number, z: number) => { const o = Math.max(0, Math.abs(x - laneX(z)) - 7), far = smooth(o / 12); return laneY(z) * (1 - 0.35 * smooth(o / 60)) + far * (0.9 * Math.sin(x * 0.11 + z * 0.05) + 0.7 * Math.sin(z * 0.13 - x * 0.06)) * smooth((-z + 6) / 20); };
const HX = 3.35; // where the fronts of the cottages stand
type Spot = { x: number; y: number; z: number; ry: number; w: number; d: number; ridge: number; front: boolean; seed: number };
const ROW: { o: HouseO; s: number }[] = [];
for (let i = 0; i < 10; i++) for (const s of [-1, 1]) {
  const k = i * 2 + (s > 0 ? 1 : 0), z = -3.4 - i * 4.25 - (s > 0 ? 0.9 : 0), w = 3.1 + 0.6 * hash(k + 3);
  ROW.push({ s, o: { x: laneX(z) + s * (HX + 0.25 * hash(k * 3)), z, y: laneY(z + 1.2) - 0.12, ry: -s * PI / 2, w, d: 2.9, fl: 2, rise: 1.25 + 0.35 * hash(k + 9), wall: WALLS[(k * 3 + 1) % 10], roof: ROOFS[k % 5], shut: SHUT[(k * 5 + 1) % 6], front: k % 4 === 1, timber: k % 5 === 2, dormer: k % 3 === 0 && i < 5, seed: 60 + k, lod: i < 1 ? 0 : i < 5 ? 1 : 2, lights: 0.1 } });
}
const ROOFSPOT: Spot[] = ROW.map(({ o }) => ({ x: o.x, y: o.y ?? 0, z: o.z, ry: o.ry ?? 0, w: o.w, d: o.d, ridge: 3.45 + (o.front ? (o.rise ?? 1.35) * ((o.w + 0.08) / 2.6) : o.rise ?? 1.35) + 0.08, front: !!o.front, seed: o.seed }));
const POSTS: V3[] = [[-1.86, 0, -2.7], [1.86, 0, -7.6], [-1.86, 0, -12.2]].map(([x, , z]) => [x, laneY(z), z] as V3);
const BOX: V3 = [1.72, 0, -3.1]; // the red letter box
const strip = (x0: number, x1: number, z0: number, z1: number, n: number, up: number, k = 1) => grid(k, n, (u, v) => { const z = lerp(z0, z1, v); return [laneX(z) + lerp(x0, x1, u), laneY(z) + up, z]; });
const flag = once(() => { const s = new THREE.Shape(); s.moveTo(-0.15, 0); s.lineTo(0.15, 0); s.lineTo(0, -0.32); s.closePath(); const g = new THREE.ShapeGeometry(s); for (let q = 0; q < 3; q++) g.attributes.uv.setXY(q, q * 0.1, q === 2 ? 1 : 0); return g; });
/** wide: no letter box, no lamp on the right, and an open gateway on the left at z = -1.58 */
const laneMk = (wide: boolean) => [0, 1].map((back) => mold((m) => {
  if (back) {
  m.at(ID); m.add(grid(56, 60, (u, v) => { const a = (u - 0.5) * 2, x = 80 * Math.sign(a) * Math.abs(a) ** 1.7, z = lerp(16, -104, v); return [x, landY(x, z) - 0.05, z]; }), ID, "#7f9f4e", 13, 1);
  m.add(strip(-1.45, 1.45, 14, -80, 70, 0, 3), ID, "#b8a68f", 14); for (const s of [-1, 1]) { m.add(strip(Math.min(s * 1.45, s * 2.05), Math.max(s * 1.45, s * 2.05), 14, -46, 46, 0.075), ID, "#c9b79c", 5, 3); m.add(grid(1, 46, (u, v) => { const z = lerp(14, -46, v); return [laneX(z) + s * (1.44 + 0.02 * u), laneY(z) + 0.09 - 0.12 * u, z]; }), ID, "#b0a08c"); }
  }
  if (!back) for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const z = 9.6 - i * 0.62; m.add(bev(0.13, 0.12, 0.6, 0.025), tf([s * 1.46, 0.03, z]), "#b9a994", 5, i, 0.9 + 0.2 * hash(i + s)); }
  ROW.forEach(({ o, s }, i) => { if ((i > 7) !== !!back) return; house(m, o); m.at(ID); m.add(CUBE, tf([o.x + s * 1.45, (o.y ?? 0) - 0.55, o.z], [2.95, 1.2, o.w + 0.02]), "#9d8f80", 5, i); });
  // garden walls, hedges and flowers in front of the cottages
  for (const s of [-1, 1]) for (let i = 0; i < 46; i++) { const z = 7.6 - i * 1.02, x = laneX(z) + s * 2.16, y = laneY(z), near = z > -13; if (near === !!back) continue; if (wide && s < 0 && i === 9) continue; if ((i + (s > 0 ? 2 : 0)) % 4 === 1 && z < 0) { for (const e of [-0.4, 0.4]) { m.add(bev(0.2, 0.78, 0.2, 0.03), tf([x, y + 0.3, z + e]), "#a89a8c", 5, i); m.add(ORB, tf([x, y + 0.76, z + e], 0.1), "#c4b5a2"); } continue; }
    m.add(bev(0.2, 0.62, 1.04, 0.03), tf([x, y + 0.2, z]), "#b3a591", 5, i, 0.9 + 0.2 * hash(i)); m.add(bev(0.27, 0.08, 1.04, 0.02), tf([x, y + 0.54, z]), "#cabba6", 5, i);
    for (let j = 0; j < (near ? 5 : 2); j++) { const h = hash(i * 7 + j + s * 3), q = near ? 1 : 1.7; m.add(BUSHLET[j % 3], tf([x + s * (0.26 + 0.12 * h), y + 0.42 + 0.14 * h, z + (j / (near ? 5 : 2) - 0.4) * 1.0], [0.2 * q, 0.24, 0.22 * q]), ["#5b9446", "#4f8a4c", "#77a848"][j % 3], 7, 0, 0.85); if (near) for (let q2 = 0; q2 < 3; q2++) m.add(SPECK, tf([x + s * (0.08 + 0.1 * hash(i + j * 5 + q2)), y + 0.6 + 0.16 * hash(i * 3 + j + q2 * 7), z + (j / 5 - 0.4) * 1.0 + 0.2 * (hash(j + q2 * 3 + i) - 0.5)], 0.034 + 0.02 * hash(q2 + j)), FLOWERS[(i + j + q2) % 5]); } }
  if (!back) {
  POSTS.forEach((p, i) => { if (!(wide && i === 1)) lampPost(m, p[0], p[2], p[1], 2.5); }); if (wide) return;
  // the letter box
  m.at(tf(BOX)); const R = "#d8252c"; m.add(TUBE, tf([0, 0.06, 0], [0.19, 0.14, 0.19]), "#22222c"); m.add(TUBE, tf([0, 0.55, 0], [0.165, 0.9, 0.165]), R); m.add(TUBE, tf([0, 1.0, 0], [0.2, 0.08, 0.2]), R); m.add(BALL, tf([0, 1.03, 0], [0.19, 0.08, 0.19]), R); m.add(CUBE, tf([-0.02, 0.84, 0.155], [0.17, 0.028, 0.04]), "#16161c"); m.add(bev(0.13, 0.16, 0.03, 0.01), tf([0, 0.62, 0.155]), "#e8e0d0");
  return; }
  // the hill: trees, a church, sheep, more roofs
  for (let i = 0; i < 74; i++) { const z = -8 - 78 * hash(i * 2.3 + 1), s = i % 2 ? 1 : -1, x = laneX(z) + s * ((z > -46 ? 8.2 : 6.5) + 30 * hash(i * 3.7 + 2) ** 1.5); tree(m, x, landY(x, z) - 0.1, z, 1.1 + 0.9 * hash(i + 5), i + 3, i % 3 === 0, true); }
  { const x = 11, z = -64, y = landY(x, z); m.at(tf([x, y, z], 1.5, [0, -0.5, 0])); m.add(CUBE, tf([0, 1.2, 0], [1.9, 2.6, 3.8]), "#c9bba6", 5, 1); m.add(CONE, tf([0, 3.2, 0], [1.75, 1.7, 2.9], [0, PI / 4, 0]), "#8d6a5a"); m.add(CUBE, tf([0, 2.1, 2.5], [1.4, 4.8, 1.4]), "#d2c4ae", 5, 2); m.add(CONE, tf([0, 6.1, 2.5], [1.05, 3.4, 1.05]), "#7e8a9a"); m.add(BEAD, tf([0, 7.9, 2.5], 0.13), "#e8b84a"); }
  for (let i = 0; i < 34; i++) { const z = -50 - 26 * hash(i * 5.1), x = laneX(z) + (i % 2 ? 1 : -1) * (8 + 24 * hash(i * 1.9)), y = landY(x, z); m.at(tf([x, y + 0.45, z], 1.1, [0, hash(i) * 6, 0])); m.add(BUSHLET[i % 3], tf([0, 0, 0], [0.34, 0.3, 0.5]), "#e8e0d0", 1, i); m.add(BEAD, tf([0, 0.12, 0.52], [0.13, 0.15, 0.19]), "#3a3236"); }
  for (let i = 0; i < 9; i++) { const z = -38 - 5 * hash(i), x = laneX(z) + (i % 2 ? 1 : -1) * (12 + i * 3.2); house(m, { x, z: z - i, y: landY(x, z - i) - 0.2, ry: hash(i) - 0.5, w: 3, d: 2.8, fl: 1 + (i % 2), rise: 1.3, wall: WALLS[(i * 7 + 2) % 10], roof: ROOFS[i % 5], seed: 120 + i, lod: 2 }); }
  // blue hills behind everything
  m.at(ID); for (let r = 0; r < 2; r++) m.add(grid(40, 3, (u, v) => { const a = lerp(-1.15, 1.15, u), R0 = 170 + r * 70, h = 13 + r * 7 + 6 * Math.sin(u * 13 + r * 2) + 4 * Math.sin(u * 29 + r); return [R0 * Math.sin(a), lerp(-8, h, v), -R0 * Math.cos(a) + 20]; }), ID, r ? "#86a9c4" : "#7fa38c");
}));
const laneGs = laneMk(false), laneW = laneMk(true);
const flagsG = [0, 1].map((late) => mold((m) => {
  // bunting from side to side
  m.at(ID); [[-4.6, 3.5], [-9.4, 3.7], [-15.6, 3.9], [-24, 4]].forEach(([z, h], b) => { if ((b > 0) !== !!late) return; const y = laneY(z) + h, L = laneX(z), n = 16; let q: V3 = [L - 3.3, y, z]; for (let i = 1; i <= n; i++) { const u = i / n, p: V3 = [L + lerp(-3.3, 3.3, u), y - 0.62 * 4 * u * (1 - u), z + 0.3 * Math.sin(u * PI)]; m.bar(q, p, 0.009, "#e8e0d0"); if (i < n) m.add(flag(), tf([p[0], p[1] - 0.01, p[2]]), ["#e8485a", "#f2b03c", "#3f9a8d", "#e8e0d0", "#4f79b8"][(i + b) % 5], 11); q = p; } });
}));
const casterMk = (wide: boolean) => mold((m) => { ROW.slice(0, 10).forEach(({ o }) => house(m, { ...o, lod: 2, dormer: false, timber: false })); m.at(ID); POSTS.forEach((p, i) => { if (wide && i === 1) return; m.add(LOG, tf([p[0], p[1] + 1.25, p[2]], [0.05, 2.5, 0.05]), "#000"); m.add(CUBE, tf([p[0], p[1] + 2.7, p[2]], [0.24, 0.34, 0.24]), "#000"); }); if (!wide) m.add(LOG, tf([BOX[0], 0.55, BOX[2]], [0.18, 1.1, 0.18]), "#000"); for (const s of [-1, 1]) m.add(CUBE, tf([s * 2.2, 0.34, -3], [0.34, 0.68, 20]), "#000"); });
const casterG = casterMk(false), casterW = casterMk(true);
type LaneP = { bunt?: boolean; m?: Mood; lit?: number; wide?: boolean; flags?: boolean; t: number; children?: React.ReactNode; wet?: number; home?: boolean; at?: V3; shadow?: number; inI?: number };
const SEEDS = Array.from({ length: 22 }).map((_, i) => ({ x: (hash(i * 3.3) - 0.5) * 5, y: 0.3 + 2.6 * hash(i * 1.7 + 2), z: 1 - 9 * hash(i * 2.9 + 4) }));
/** Nan's lane on a summer morning. `home` adds her front garden (fence with a gap, path), `at` = where the crisp shadows are needed */
export const Lane: React.FC<LaneP> = ({ t, children, wet = 0, home, flags = true, at = [0, 0, -4], shadow = 9, inI = 0.5, m = DAY, lit = 0, wide = false, bunt = true }) => (
  <>
    <Light t={t} m={m} lit={lit} wet={wet} size={shadow} at={at} inI={inI} />
    <Baked g={(wide ? laneW : laneGs)[0]} two cast={false} /><mesh geometry={(wide ? casterW : casterG)()} material={GHOST} castShadow frustumCulled={false} /><Baked g={laneGs[1]} two cast={false} />{bunt && <Baked g={flagsG[0]} two cast={false} />}{flags && <Baked g={flagsG[1]} two cast={false} />}
    {home && <Baked g={yardG} two />}
    <Puffs glow max={24} list={SEEDS.map((q, i) => ({ p: [q.x + 0.5 * Math.sin(t * 0.4 + i), q.y + 0.25 * Math.sin(t * 0.7 + i * 2), q.z + 0.3 * Math.cos(t * 0.3 + i)], s: 0.016 + 0.012 * hash(i), o: 0.8, c: "#ffe9b0" }))} />
    {children}
  </>
);
const yardG = mold((m) => {
  m.at(ID); m.add(grid(1, 1, (u, v) => [lerp(-0.62, 0.62, u), 0.022, lerp(0, -1.4, v)]), ID, "#c9a184", 5, 9);
  for (const s of [-1, 1]) { m.add(grid(1, 1, (u, v) => { const x = s > 0 ? lerp(0.62, 2.1, u) : lerp(-2.1, -0.62, u); return [x, 0.095, lerp(0, -1.3, v)]; }), ID, "#6fa045", 3); for (let i = 0; i < 9; i++) { const x = s * (0.66 + i * 0.165); m.add(bev(0.085, 0.56, 0.03, 0.012), tf([x, 0.3, -1.32]), "#e8e0d0"); m.add(CONE, tf([x, 0.61, -1.32], [0.052, 0.09, 0.02]), "#e8e0d0"); } for (const y of [0.2, 0.44]) m.add(CUBE, tf([s * 1.33, y, -1.345], [1.44, 0.045, 0.02]), "#d8cfbd"); m.add(bev(0.12, 0.72, 0.12, 0.02), tf([s * 0.6, 0.33, -1.33]), "#e8e0d0"); m.add(ORB, tf([s * 0.6, 0.73, -1.33], 0.075), "#e8e0d0");
    for (let i = 0; i < 16; i++) { const x = s * (0.72 + 1.3 * hash(i * 2 + s)), z = -0.2 - 0.95 * hash(i * 3 + 5), h = 0.16 + 0.2 * hash(i); tuft(m, [x, 0.1 + h * 0.5, z], 0.1, 8, i, 0.13); m.add(BEAD, tf([x, 0.14 + h, z], 0.042), FLOWERS[i % 5]); m.add(SPECK, tf([x, 0.155 + h, z + 0.02], 0.024), "#f2b03c"); } }
});

/* ================================================================ instanced toys: shoes, tiles, birds, ice, gnomes ================================================================ */
/** collects pieces with their own paint. k = [takes the tint, swings (0..1) or flaps (2 + how far), gloss, pattern: 1 sole, 2 fluff] */
type Kk = [number, number, number, number];
class Toy {
  p: number[] = []; n: number[] = []; c: number[] = []; k: number[] = []; h: number[] = []; ix: number[] = [];
  add(g: THREE.BufferGeometry, M: M4 = ID, color = "#ffffff", k: Kk = [0, 0, 0, 0], head: V3 | null = null) {
    const P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3, v = new THREE.Vector3(), n1 = new THREE.Matrix3().getNormalMatrix(M), col = new THREE.Color(color);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z); this.h.push(head ? v.x - head[0] : 0, head ? v.y - head[1] : 0, head ? v.z - head[2] : 0); v.fromBufferAttribute(N, i).applyMatrix3(n1).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(col.r, col.g, col.b); this.k.push(...k); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.ix.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.ix.push(b + i);
    return this;
  }
  bar(a: V3, b: V3, r: number, color: string, k?: Kk, g: THREE.BufferGeometry = LOG, r1 = r) { const A = v3(a), B = v3(b), d = B.clone().sub(A), L = d.length(); return this.add(g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(r, L, r1)), color, k); }
  geo(head = false) { const g = new THREE.BufferGeometry(), f = (a: number[], n: number) => new THREE.Float32BufferAttribute(a, n); g.setAttribute("position", f(this.p, 3)); g.setAttribute("normal", f(this.n, 3)); g.setAttribute("aC", f(this.c, 3)); g.setAttribute("aK", f(this.k, 4)); if (head) g.setAttribute("aH", f(this.h, 3)); g.setIndex(this.ix); return g; }
}
type Fill = (set: (m: M4, a: readonly number[], b: readonly number[]) => void) => void;
/** many copies of one thing, each with two spare vec4s for its shader */
const Many: React.FC<{ g: THREE.BufferGeometry; mat: THREE.Material; max: number; cast?: boolean; order?: number; shaded?: boolean; fill: Fill }> = ({ g, mat, max, cast = true, order = 0, shaded = true, fill }) => {
  const o = useMemo(() => { const q = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); for (const k of ["iA", "iB"]) q.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4)); const m = new THREE.InstancedMesh(q, mat, max); m.frustumCulled = false; m.receiveShadow = true; return m; }, [g, mat, max]);
  useEffect(() => () => o.dispose(), [o]);
  useLayoutEffect(() => {
    let n = 0; const A = o.geometry.attributes.iA as THREE.BufferAttribute, B = o.geometry.attributes.iB as THREE.BufferAttribute;
    fill((m, a, b) => { if (n >= max) return; o.setMatrixAt(n, m); A.setXYZW(n, a[0], a[1], a[2], a[3]); B.setXYZW(n, b[0], b[1], b[2], b[3]); n++; });
    o.count = n; o.visible = n > 0; o.castShadow = cast; o.renderOrder = order; o.receiveShadow = shaded; o.instanceMatrix.needsUpdate = A.needsUpdate = B.needsUpdate = true;
  });
  return <primitive object={o} />;
};
/* iA = [bend at the ball of the foot, phase, how much things swing, seed], iB = tint */
const toyMat = once(() => {
  const m = new THREE.MeshLambertMaterial({ color: "#ffffff", side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      attribute vec3 aC; attribute vec4 aK,iA,iB; varying vec3 vC,vL,vWp,vWn; varying vec4 vK; uniform float uT;`).replace("#include <beginnormal_vertex>", `
      float fl=iA.x*smoothstep(0.10,0.02,position.z), cf=cos(fl), sf=sin(fl); vec3 objectNormal=vec3(normal.x,normal.y*cf-normal.z*sf,normal.y*sf+normal.z*cf);`).replace("#include <begin_vertex>", `
      vec3 transformed=position; if(fl!=0.0){ float d=position.z-0.07, y=position.y; transformed.y=y*cf-d*sf; transformed.z=0.07+d*cf+y*sf; }
      if(aK.y>1.5) transformed.y+=(aK.y-2.0)*sin(iA.y)*iA.z; else if(aK.y>0.0) transformed+=aK.y*iA.z*vec3(0.55*sin(iA.y+position.x*30.0),0.6*cos(iA.y),0.4*sin(iA.y*0.7+1.0)); else if(aK.y<0.0) transformed.y+=-aK.y*iA.z*sin(iA.y);
      vC=aC*mix(vec3(1.0),iB.rgb,aK.x); vK=aK; vL=position; vec4 wq=modelMatrix*instanceMatrix*vec4(transformed,1.0); vWp=wq.xyz; vWn=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vC,vL,vWp,vWn; varying vec4 vK; ${UNI} ${NOISE}`).replace("#include <color_fragment>", `
      vec3 C=vC; if(vK.w>1.5){ float n=wn(vL.xz*70.0+vL.y*50.0)*0.6+wn(vL.zy*150.0+vL.x*90.0)*0.4; C*=0.66+0.62*n; } else if(vK.w>0.5){ float zz=abs(fract(vL.x*26.0)-0.5)*0.5, r=fract(vL.z*34.0+zz), g=smoothstep(0.10,0.22,r)*smoothstep(0.62,0.5,r)*smoothstep(0.075,0.062,abs(vL.x)); C*=1.0-0.55*g; }
      diffuseColor.rgb*=C;`).replace("#include <opaque_fragment>", `
      { vec3 Vw=normalize(cameraPosition-vWp), Nw=normalize(vWn)*(gl_FrontFacing?1.0:-1.0); float nv=clamp(dot(Nw,Vw),0.0,1.0), fr=pow(1.0-nv,3.0); vec3 Rf=reflect(-Vw,Nw); float sp=pow(max(dot(Rf,normalize(vec3(-0.62,0.85,0.62))),0.0),mix(12.0,90.0,vK.z)); Rf.y=abs(Rf.y); outgoingLight+=vK.z*(sky0(Rf)*(0.05+0.4*fr)+vec3(1.0,0.9,0.72)*sp*1.5)+C*fr*0.35*(0.5+0.5*Nw.y); }
      #include <opaque_fragment>`);
  };
  return m;
});
const Toys: React.FC<{ g: THREE.BufferGeometry; max: number; cast?: boolean; order?: number; fill: Fill }> = (p) => <Many mat={toyMat()} {...p} />;
const NOA = [0, 0, 0, 0] as const, rgb = (() => { const m = new Map<string, readonly number[]>(); return (c: string) => { let q = m.get(c); if (!q) { const k = new THREE.Color(c); q = [k.r, k.g, k.b, 0]; m.set(c, q); } return q; }; })();

/* ================================================================ shoes ================================================================ */
type Rg = [yBack: number, yToe: number, zBack: number, zToe: number, half: number];
const cr = (a: number, b: number, c: number, d: number, k: number) => 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k);
/** skin over a stack of foot-shaped rings, from the floor up */
const last = (rs: Rg[], nu: number, sub: number, o: { inn?: boolean; pt?: number; toe?: number; rise?: number; hard?: boolean } = {}) => grid(nu, (rs.length - 1) * sub, (u, v) => {
  const x = v * (rs.length - 1), i = Math.min(rs.length - 2, Math.floor(x)), k = x - i, g = (j: number) => (o.hard ? lerp(rs[i][j], rs[i + 1][j], k) : cr(rs[Math.max(0, i - 1)][j], rs[i][j], rs[i + 1][j], rs[Math.min(rs.length - 1, i + 2)][j], k));
  const th = u * TAU, q = (1 - Math.cos(th)) / 2, sg = Math.sin(th), pr = Math.sign(sg) * Math.abs(sg) ** (o.pt ?? 0.72) * (1 - 0.17 * Math.exp(-(((q - 0.36) / 0.17) ** 2))) * lerp(0.84, o.toe ?? 1.06, q);
  return [g(4) * pr, lerp(g(0), g(1), q) + (o.rise ?? 0) * smooth((0.62 - q) / 0.55), lerp(g(2), g(3), q)];
}, !o.inn);
type Kind = "trainer" | "welly" | "heel" | "bunny" | "boot" | "football" | "baby" | "brogue" | "flipper" | "clown";
const KINDS: Kind[] = ["trainer", "welly", "heel", "bunny", "boot", "football", "baby", "brogue", "flipper", "clown"];
const TINTS: Record<Kind, string[]> = { trainer: ["#e8323c", "#2f7fd8", "#f2a03c", "#3aa77a", "#9a5ac8", "#e8e0d0"], welly: ["#f2c12e", "#3f8f4a", "#e8323c", "#3a6fc0"], heel: ["#e0203a", "#22222c", "#e85aa0", "#d9a441"], bunny: ["#f0a8c0", "#e8e0d0", "#b8c8e8"], boot: ["#a0622e", "#7a4a2c", "#c08038"], football: ["#d8f04a", "#22222c", "#f06030"], baby: ["#9fd0f0", "#f5b0c4", "#f2e08a"], brogue: ["#3a2018", "#1e1a20", "#8a4a22"], flipper: ["#f2a01e", "#2f9ad8", "#f04a6a"], clown: ["#e8323c", "#f2c12e", "#3aa77a"] };
const SCALE: Record<Kind, number> = { trainer: 1, welly: 1.08, heel: 0.94, bunny: 1.12, boot: 1.12, football: 1, baby: 0.52, brogue: 1.04, flipper: 1.05, clown: 1.25 };
const makeShoe = (kind: Kind, hi: boolean) => {
  const T = new Toy(), nu = hi ? 24 : 11, sb = hi ? 2 : 1, DK = "#2a2026", W = "#e8e0d0", tn: Kk = [1, 0, 0.35, 0], ball = hi ? ORB : BEAD, tube = hi ? TEN : LOG;
  const sole = (c: string, h: number, zb: number, zt: number, w: number, rise = 0, tread = "#8a8078", toe?: number) => { T.add(last([[0, 0.004, zb, zt, w], [h * 0.5, h * 0.55, zb - 0.004, zt + 0.004, w * 1.04], [h, h * 1.15, zb, zt, w]], nu, 1, { rise, toe }), ID, c, [0, 0, 0.1, 0]); T.add(last([[0, 0.004, zb, zt, w], [0, 0.004, lerp(zb, 0.04, 0.6), lerp(zt, 0.04, 0.6), w * 0.42], [0, 0.004, 0.04, 0.041, 0.0005]], nu, 1, { rise, toe, hard: true }), ID, tread, [0, 0, 0.05, 1]); };
  const upper = (rs: Rg[], k: Kk = tn, c = "#ffffff", o: { pt?: number; toe?: number; rise?: number } = {}, inside = DK) => { T.add(last(rs, nu, sb, o), ID, c, k); const r = rs[rs.length - 1], f = rs[Math.min(1, rs.length - 1)]; T.add(last([r, [r[0] - 0.003, r[1] - 0.003, r[2] + 0.01, r[3] - 0.012, r[4] - 0.008], [lerp(f[0], r[0], 0.6), lerp(f[1], r[1], 0.6), r[2] + 0.028, r[3] - 0.04, r[4] * 0.6], [lerp(f[0], r[0], 0.55), lerp(f[1], r[1], 0.55), -0.04, -0.039, 0.0005]], Math.max(8, nu - 8), 1, { ...o, inn: false, hard: true }), ID, inside, [0, 0, 0, 0]); };
  const laces = (a: V3, b: V3, w: number, n: number, c = W) => { for (let i = 0; i < n; i++) { const p = lerpV(a, b, i / (n - 1)); T.add(bev(w * 2, 0.012, 0.014, 0.004), tf([p[0], p[1], p[2]], 1, [0.5, (i % 2 ? 1 : -1) * 0.18, 0]), c); } for (const s of [-1, 1]) { const q: V3 = [b[0], b[1] + 0.008, b[2]]; let e = q; const n2 = hi ? 6 : 3; for (let i = 1; i <= n2; i++) { const u = i / n2, p: V3 = [q[0] + s * 0.062 * Math.sin(u * PI) ** 0.7 * (1 - 0.2 * u), q[1] + 0.022 * Math.sin(u * TAU), q[2] + 0.012 + 0.03 * Math.sin(u * PI)]; T.bar(e, p, 0.0052, c, [0, 0.03 * u, 0, 0]); e = p; } T.bar([q[0], q[1], q[2]], [q[0] + s * 0.05, q[1] - 0.03, q[2] + 0.055], 0.0045, c, [0, 0.05, 0, 0]); } };
  if (kind === "trainer") { sole(W, 0.036, -0.12, 0.198, 0.063, 0, "#c9a070"); upper([[0.03, 0.036, -0.114, 0.19, 0.058], [0.058, 0.064, -0.12, 0.192, 0.06], [0.088, 0.088, -0.115, 0.158, 0.055], [0.108, 0.112, -0.11, 0.1, 0.047], [0.128, 0.142, -0.112, 0.052, 0.042]]); T.add(ball, tf([0, 0.052, 0.155], [0.054, 0.034, 0.05]), W, [0, 0, 0.3, 0]); T.add(bev(0.05, 0.1, 0.012, 0.005), tf([0, 0.142, 0.05], 1, [-0.75, 0, 0]), W); for (const s of [-1, 1]) T.add(bev(0.008, 0.02, 0.1, 0.004), tf([s * 0.054, 0.082, 0.02], 1, [0.5, 0, 0]), W); laces([0, 0.101, 0.118], [0, 0.146, 0.062], 0.034, 4); T.add(ball, tf([0.02, -0.001, 0.06], [0.018, 0.007, 0.015]), "#f08ab0", [0, 0, 0.6, 0]); }
  else if (kind === "welly") { sole("#3a3436", 0.03, -0.118, 0.2, 0.062, 0, "#4a4244"); const g: Kk = [1, 0, 1, 0]; upper([[0.026, 0.03, -0.112, 0.192, 0.058], [0.07, 0.07, -0.118, 0.188, 0.06], [0.11, 0.115, -0.108, 0.12, 0.053], [0.16, 0.16, -0.098, 0.062, 0.05], [0.24, 0.24, -0.108, 0.056, 0.056], [0.33, 0.335, -0.112, 0.064, 0.063]], g); T.add(last([[0.312, 0.316, -0.115, 0.067, 0.066], [0.336, 0.34, -0.116, 0.068, 0.067]], nu, 1), ID, W, [0, 0, 0.6, 0]); T.add(bev(0.016, 0.05, 0.05, 0.005), tf([0.067, 0.3, -0.025]), W); }
  else if (kind === "heel") { const g: Kk = [1, 0, 1, 0], o = { rise: 0.092, pt: 0.8, toe: 0.82 }; T.add(last([[0, 0.002, -0.1, 0.205, 0.046], [0, 0.002, 0.04, 0.041, 0.0005]], nu, 1, { ...o, inn: false, hard: true }), ID, "#d0503a", [0, 0, 0.5, 1]); upper([[0.004, 0.004, -0.1, 0.205, 0.046], [0.03, 0.036, -0.106, 0.2, 0.049], [0.06, 0.05, -0.104, 0.142, 0.043], [0.082, 0.056, -0.102, 0.105, 0.038]], g, "#ffffff", o); T.bar([0, 0, -0.1], [0, 0.105, -0.082], 0.011, "#ffffff", g, tube, 0.011); T.add(ball, tf([0, 0.09, -0.08], [0.034, 0.03, 0.026]), "#ffffff", g); T.add(ball, tf([0, 0.062, 0.118], [0.03, 0.016, 0.014]), "#e8c24a", [0, 0, 1, 0]); }
  else if (kind === "bunny") { const f: Kk = [1, 0, 0, 2]; sole("#b09a90", 0.022, -0.118, 0.2, 0.068, 0, "#a89488"); upper([[0.016, 0.02, -0.12, 0.205, 0.07], [0.055, 0.075, -0.13, 0.215, 0.078], [0.09, 0.12, -0.122, 0.17, 0.07], [0.112, 0.138, -0.112, 0.1, 0.056], [0.112, 0.138, -0.11, 0.07, 0.05]], f, "#ffffff", {}, "#c98a98"); for (const s of [-1, 1]) { T.add(ball, tf([s * 0.034, 0.215, 0.085], [0.021, 0.085, 0.014], [-0.35, 0, s * -0.24]), "#ffffff", [1, 0.06, 0, 2]); T.add(ball, tf([s * 0.034, 0.213, 0.0965], [0.012, 0.062, 0.008], [-0.35, 0, s * -0.24]), "#e87a98", [0, 0.06, 0, 0]); T.add(ball, tf([s * 0.032, 0.118, 0.178], [0.013, 0.016, 0.009]), "#1a1418", [0, 0, 1, 0]); T.add(SPECK, tf([s * 0.032 - 0.004, 0.125, 0.187], 0.0045), "#ffffff"); T.add(ball, tf([s * 0.02, 0.07, 0.207], [0.026, 0.02, 0.018]), "#e8e0d0", [0, 0, 0, 2]); } T.add(ball, tf([0, 0.088, 0.216], [0.012, 0.008, 0.008]), "#e0506a", [0, 0, 0.6, 0]); T.add(bev(0.02, 0.024, 0.006, 0.003), tf([0, 0.047, 0.218]), "#f0ece0"); T.add(ball, tf([0, 0.075, -0.142], 0.034), "#e8e0d0", [0, 0, 0, 2]); }
  else if (kind === "boot") { sole("#2e2624", 0.04, -0.124, 0.202, 0.066, 0, "#5a4c46"); upper([[0.034, 0.04, -0.118, 0.194, 0.061], [0.075, 0.08, -0.122, 0.192, 0.063], [0.108, 0.11, -0.112, 0.135, 0.056], [0.145, 0.15, -0.1, 0.07, 0.05], [0.205, 0.21, -0.106, 0.052, 0.054]], [1, 0, 0.3, 0]); T.add(bev(0.056, 0.13, 0.014, 0.006), tf([0, 0.165, 0.064], 1, [-0.32, 0, 0]), "#6a4630"); laces([0, 0.11, 0.128], [0, 0.206, 0.066], 0.04, 6, "#e8c24a"); T.add(last([[0.194, 0.199, -0.112, 0.058, 0.06], [0.216, 0.221, -0.11, 0.056, 0.058]], nu, 1), ID, "#e0cba0", [0, 0, 0, 2]);  }
  else if (kind === "football") { T.add(last([[0.018, 0.02, -0.112, 0.196, 0.05], [0.018, 0.02, 0.04, 0.041, 0.0005]], nu, 1, { inn: false, hard: true }), ID, "#e8e0d0", [0, 0, 0.4, 0]); for (const [x, z] of [[-0.032, 0.14], [0.032, 0.14], [-0.036, 0.085], [0.036, 0.085], [0, 0.17], [-0.028, -0.08], [0.028, -0.08], [-0.028, -0.04], [0.028, -0.04]]) T.add(CONE, tf([x, 0.007, z], [0.011, 0.028, 0.011], [PI, 0, 0]), "#c9ccd4", [0, 0, 0.8, 0]); upper([[0.018, 0.02, -0.112, 0.196, 0.05], [0.046, 0.05, -0.118, 0.194, 0.054], [0.075, 0.074, -0.112, 0.15, 0.05], [0.094, 0.094, -0.106, 0.095, 0.043], [0.112, 0.126, -0.106, 0.052, 0.039]], [1, 0, 0.8, 0]); for (const s of [-1, 1]) T.add(TORUSY(), tf([s * 0.047, 0.07, 0.0], [0.03, 0.03, 0.03], [0, s * PI / 2, 0]), W); laces([0, 0.09, 0.11], [0, 0.13, 0.06], 0.03, 4, W); }
  else if (kind === "baby") { sole(W, 0.026, -0.11, 0.17, 0.068, 0, "#d9c0a0"); upper([[0.022, 0.026, -0.108, 0.168, 0.066], [0.06, 0.075, -0.116, 0.176, 0.073], [0.1, 0.115, -0.108, 0.135, 0.064], [0.135, 0.145, -0.104, 0.07, 0.054]], [1, 0, 0.15, 2]); T.add(last([[0.126, 0.134, -0.112, 0.08, 0.062], [0.15, 0.16, -0.112, 0.08, 0.062]], nu, 1), ID, W, [0, 0, 0, 2]); T.add(ball, tf([0, 0.165, 0.1], 0.036), W, [0, 0.05, 0, 2]); laces([0, 0.125, 0.12], [0, 0.152, 0.092], 0.026, 2, W); }
  else if (kind === "brogue") { sole("#241a18", 0.022, -0.116, 0.208, 0.054, 0, "#b08a5a"); T.add(last([[0, 0, -0.116, -0.035, 0.05], [0.026, 0.026, -0.114, -0.035, 0.05]], nu, 1), ID, "#241a18"); const g: Kk = [1, 0, 1, 0]; upper([[0.02, 0.024, -0.112, 0.202, 0.051], [0.046, 0.05, -0.118, 0.2, 0.054], [0.074, 0.074, -0.112, 0.15, 0.05], [0.094, 0.096, -0.106, 0.095, 0.043], [0.11, 0.122, -0.106, 0.05, 0.038]], g, "#ffffff", { toe: 0.96 }); T.add(last([[0.048, 0.054, 0.13, 0.2015, 0.05], [0.066, 0.076, 0.128, 0.17, 0.044]], nu, 1), ID, "#ffffff", [1, 0, 0.6, 0]); for (let i = 0; i < 7; i++) T.add(SPECK, tf([(i - 3) * 0.013, 0.076 - 0.0025 * (i - 3) ** 2 * 0.6, 0.152 - 0.002 * (i - 3) ** 2], 0.0032), "#e0c090"); laces([0, 0.092, 0.108], [0, 0.126, 0.062], 0.026, 4, "#120e10"); }
  else if (kind === "flipper") { const g: Kk = [1, 0, 0.8, 0]; upper([[0.0, 0.0, -0.09, 0.13, 0.056], [0.05, 0.05, -0.098, 0.13, 0.058], [0.085, 0.09, -0.09, 0.09, 0.05], [0.09, 0.105, -0.088, 0.05, 0.045]], g); T.add(grid(6, 8, (u, v) => { const x = (u - 0.5) * 2, w = lerp(0.055, 0.125, v ** 0.8); return [x * w, 0.012 + 0.014 * Math.abs(Math.sin(u * PI * 3)), 0.1 + 0.42 * v + 0.03 * Math.cos(x * 4.7) * v]; }), ID, "#ffffff", [1, -1, 0.8, 0]); for (const s of [-1, 0, 1]) T.bar([s * 0.05, 0.03, 0.1], [s * 0.115, 0.026, 0.5], 0.008, "#26222c", [0, -0.6, 0.6, 0]); T.bar([-0.055, 0.075, -0.05], [0.055, 0.075, -0.05], 0.008, "#26222c"); }
  else { const o = { toe: 1.75 }; sole("#e8c24a", 0.04, -0.12, 0.33, 0.07, 0, "#d0a050", 1.75); upper([[0.034, 0.044, -0.114, 0.32, 0.066], [0.075, 0.11, -0.12, 0.33, 0.07], [0.1, 0.165, -0.112, 0.27, 0.06], [0.118, 0.13, -0.108, 0.12, 0.05], [0.15, 0.16, -0.112, 0.052, 0.05]], [1, 0, 0.9, 0], "#ffffff", o); T.add(ball, tf([0, 0.195, 0.235], 0.04), "#f2c12e", [0, 0.07, 0, 2]); laces([0, 0.135, 0.13], [0, 0.165, 0.065], 0.04, 3, W); for (let i = 0; i < 7; i++) { const a = i * 0.9; T.add(ball, tf([0.08 * Math.sin(a) * 1.02, 0.1 + 0.012 * (i % 3), 0.2 + 0.085 * Math.cos(a)], [0.014, 0.014, 0.014]), "#e8e0d0", [0, 0, 0.6, 0]); } }
  return T.geo();
};
const TORUSY = once(() => new THREE.TorusGeometry(0.5, 0.16, 4, 8, PI * 1.3));
const shoeG = new Map<string, THREE.BufferGeometry>();
const shoe = (k: Kind, hi: boolean) => { const n = `${k}${hi}`; let g = shoeG.get(n); if (!g) { g = makeShoe(k, hi); shoeG.set(n, g); } return g; };
type Step = { k: Kind; m: M4; a: number[]; c: string; hi: boolean };
const Shoes: React.FC<{ list: Step[]; max: number }> = ({ list, max }) => <>{KINDS.map((k) => [true, false].map((hi) => <Toys key={k + hi} order={-3} g={shoe(k, hi)} max={max} fill={(set) => { for (const s of list) if (s.k === k && s.hi === hi) set(s.m, s.a, rgb(s.c)); }} cast={!hi} />))}{KINDS.map((k) => <Many key={k} g={shoe(k, false)} mat={GHOST} max={max} fill={(set) => { for (const s of list) if (s.k === k && s.hi) set(s.m, NOA, NOA); }} />)}</>;
/* how each kind walks: [length of one step, how high, speed of its legs is worked out from those] */
const GAIT: Record<Kind, { L: number; h: number; hop?: boolean }> = { trainer: { L: 0.5, h: 0.17 }, welly: { L: 0.46, h: 0.24 }, heel: { L: 0.34, h: 0.12 }, bunny: { L: 0.62, h: 0.34, hop: true }, boot: { L: 0.54, h: 0.22 }, football: { L: 0.56, h: 0.2 }, baby: { L: 0.2, h: 0.09 }, brogue: { L: 0.46, h: 0.13 }, flipper: { L: 0.6, h: 0.34 }, clown: { L: 0.66, h: 0.36 } };
type Pair = { k: Kind; x: number; z: number; v: number; c: string; off: number; seed: number };
const pairs = (() => { const m = new Map<number, Pair[]>(); return (n: number) => { let q = m.get(n); if (!q) { q = []; const front: Kind[] = ["bunny", "clown", "welly", "trainer", "flipper", "heel", "boot"]; for (let i = 0; q.length < n / 2; i++) { const col = i % 7, row = Math.floor(i / 7); if (row > 0 && hash(i * 3.7 + 1) < 0.2) continue; const j = (col * 3) % 7, h = hash(i * 5.3 + 7), tail = q.length > n / 2 - 7, k: Kind = tail ? "baby" : row === 0 ? front[j] : row === 1 ? front[(j + 3) % 7] : KINDS[Math.floor(h * 9.99)]; q.push({ k, x: (j - 3) * 0.4 + 0.1 * (hash(i + 9) - 0.5), z: -row * 0.74 - 0.3 * hash(i * 2.1) - (tail ? 1.2 : 0), v: 1 + 0.05 * (hash(i * 1.3) - 0.5), c: TINTS[k][Math.floor(hash(i * 7.7 + 3) * TINTS[k].length)], off: hash(i * 9.1), seed: i }); } m.set(n, q); } return q; }; })();
/** how fast the crowd of shoes walks, metres a second, and where its front row is at a = 0 */
export const MARCH = { v: 2.5, z0: -4.6 };
/** Every shoe in the street walks off by itself. a = seconds since they set off. They pass over a lens lying on the cobbles at `lens`. dir = -1 walks away up the hill instead */
export const ShoeMarch: React.FC<{ t: number; a: number; dir?: number; n?: number; lens?: V3 }> = ({ t, a, dir = 1, n = 220, lens = [0, 0.12, 2] }) => {
  const list: Step[] = [], dust: Puff[] = [];
  for (const p of pairs(n)) {
    const G = GAIT[p.k], S = SCALE[p.k], dist = Math.max(0, a) * MARCH.v * p.v * (p.k === "baby" ? 1.06 : 1), cyc = 2 * G.L, go = smooth(a / 0.35);
    for (const f of [0, 1]) {
      const ph = dist / cyc + p.off + (G.hop ? 0 : f * 0.5), i = Math.floor(ph), u = ph - i, st = G.hop ? 0.3 : 0.42, s = clamp01((u - st) / (1 - st)), e = smooth(s);
      const z = MARCH.z0 + p.z + cyc * (i + e - p.off), zz = dir > 0 ? z : -z - 3.4, nx = Math.abs(zz - lens[2]);
      if (zz > lens[2] + 2.6 || zz < -60) continue;
      const fun = lerp(0.62, 1, smooth(nx / 7)), sd = f ? 1 : -1, x = p.x * fun + sd * 0.082 * S + (dir > 0 ? 0 : laneX(zz)), over = dir > 0 ? Math.exp(-(((zz - lens[2]) / 0.42) ** 2)) * (1 - smooth((Math.abs(x - lens[0]) - 0.1) / 0.16)) : 0;
      const lift = go * G.h * (0.86 + 0.28 * hash(p.seed + 2)) * Math.sin(PI * s) ** 0.8 + over * (0.34 + 0.05 * f), strike = u < 0.09 ? 1 - u / 0.09 : 0;
      const pit = s > 0 ? go * lerp(0.75, -0.42, smooth(s * 1.15)) * (1 - 0.3 * over) : -0.42 * strike * go, flex = go * 0.75 * (u < st ? smooth((u - st + 0.14) / 0.14) : 1 - smooth(s / 0.35)), y = laneY(zz) + lift + S * (pit > 0 ? 0.17 * Math.sin(pit) * (s > 0 ? 1 : 0) : 0.1 * Math.sin(-pit)) + 0.012 * (1 - go) * 0;
      const sq = 1 - 0.13 * (u < 0.16 ? Math.sin((u / 0.16) * PI) : 0) + 0.06 * Math.sin(PI * s), m = tf([x, y + 0.004, zz], [S / Math.sqrt(sq), S * sq, S / Math.sqrt(sq)], [pit, (dir > 0 ? 0 : PI) + sd * 0.1, 0.06 * Math.sin(ph * TAU)]);
      const sw = (0.35 + 0.9 * Math.sin(PI * s)) * go; list.push({ k: p.k, m, c: p.c, hi: nx < 4.6, a: [flex, t * 17 + p.seed + f, p.k === "flipper" ? 0.14 * Math.sin(PI * s) : sw, p.seed] });
      if (u < 0.4 && a > 0.2 && nx < 7 && dust.length < 58 && p.k !== "baby") dust.push({ p: [x, laneY(zz) + 0.04 + 0.1 * u, zz + 0.1], s: (0.06 + 0.34 * u) * (p.k === "clown" || p.k === "flipper" || p.k === "welly" ? 1.5 : 1), o: 0.36 * (1 - u / 0.4), c: "#e2cfae", r: p.seed });
    }
  }
  return <><Shoes list={list} max={n} /><Puffs max={60} list={dust} /></>;
};
/** the same shoes come back out of the sky, bounce and settle. a = seconds since the wipe; the first lands at about 0.75 s, all lie still by 3.2 s */
export const ShoeRain: React.FC<{ t: number; a: number; n?: number }> = ({ t, a, n = 170 }) => {
  const list: Step[] = [], dust: Puff[] = [], g = 13;
  for (let i = 0; i < n && a >= 0; i++) {
    const h = (k: number) => hash(i * 4.7 + k), k = KINDS[Math.floor(h(1) * 9.99)], S = SCALE[k], H = 7 + 3 * h(2), T = Math.sqrt((2 * H) / g), del = (h(3) ** 1.3) * 1.25 - 0.28 * (i < 6 ? 1 : 0), b = a - del, z = 1.3 - 11 * h(4) ** 1.25, x = laneX(z) + (h(5) - 0.5) * 3.5, how = h(6), side = how < 0.55 ? 0 : how < 0.85 ? 1 : 2;
    if (b < 0) continue;
    const kerb = Math.abs(x - laneX(z)) > 1.42 ? 0.08 : 0, rest = kerb + S * (side === 0 ? 0.004 : side === 1 ? 0.058 : 0.115); let y, u; const v1 = 0.4 * g * T, T1 = (2 * v1) / g, v2 = v1 * 0.4, T2 = (2 * v2) / g;
    if (b < T) { y = H - 0.5 * g * b * b; u = b / T * 0.45; } else if (b < T + T1) { const q = b - T; y = v1 * q - 0.5 * g * q * q; u = 0.45 + 0.42 * (q / T1); } else if (b < T + T1 + T2) { const q = b - T - T1; y = v2 * q - 0.5 * g * q * q; u = 0.87 + 0.13 * (q / T2); } else { y = 0; u = 1; }
    const w = 1 - u, sx = (h(7) - 0.5) * 9, sz = (h(8) - 0.5) * 8, drift = w * (h(9) - 0.5) * 1.1, land = b - T, wob = 0.22 * ring(land - T1 - T2, 5, 6) * (h(10) - 0.5) * 2, sq = 1 - 0.3 * hit(land, 0.13) - 0.14 * hit(land - T1, 0.12);
    list.push({ k, c: TINTS[k][Math.floor(h(11) * TINTS[k].length)], hi: z > -3.2, a: [0.5 * hit(land, 0.3), t * 14 + i, 1.2 * w + 0.6 * hit(land - T1, 0.5), i], m: tf([x + drift, laneY(z) + rest + y, z + w * 0.8 * (h(12) - 0.5)], [S / Math.sqrt(sq), S * sq, S / Math.sqrt(sq)], [w * sx + (side === 2 ? PI : 0), h(13) * TAU + w * 3, w * sz + (side === 1 ? PI / 2 : 0) + wob]) });
    if (land > 0 && land < 0.5 && dust.length < 58) dust.push({ p: [x, laneY(z) + 0.05 + 0.16 * land, z], s: 0.1 + 0.6 * land, o: 0.42 * (1 - land / 0.5), c: "#e2cfae", r: i });
  }
  return <><Shoes list={list} max={n} /><Puffs max={60} list={dust} /></>;
};

/* ================================================================ the iceberg ================================================================ */
type Pl = [nx: number, ny: number, nz: number, d: number];
type Cry = { c: V3; pl: Pl[]; die: number; N: number };
const nrm = (x: number, y: number, z: number, d: number): Pl => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, d]; };
/** a tower of ice: sides leaning in, a sloping top, a few corners knocked off */
const tower = (c: V3, r: number, up: number, tip: [number, number], seed: number, die: number, N: number, sides = 6): Cry => { const pl: Pl[] = [nrm(tip[0], 1, tip[1], up), [0, -1, 0, c[1]]]; for (let i = 0; i < sides; i++) { const a = (i / sides) * TAU + seed + 0.5 * hash(seed * 9 + i), e = 0.05 + 0.24 * hash(seed * 5 + i * 3); pl.push(nrm(Math.cos(a), e, Math.sin(a), r * (0.86 + 0.32 * hash(seed + i * 7)))); if (i % 2) pl.push(nrm(Math.cos(a + 0.4), 0.9 + 0.5 * hash(i + seed), Math.sin(a + 0.4), lerp(r, up, 0.62) * (0.92 + 0.2 * hash(seed * 3 + i)))); } return { c, pl, die, N }; };
const CRY: Cry[] = [
  tower([-0.05, 0.4, 0.03], 0.235, 0.40, [0.03, 0.05], 1.3, 9, 20, 7), tower([0.17, 0.42, -0.09], 0.13, 0.53, [0.7, 0.1], 2.1, 0.5, 13), tower([-0.23, 0.3, -0.07], 0.12, 0.42, [-0.8, 0.2], 3.4, 0.42, 12), tower([0.27, 0.15, 0.1], 0.115, 0.16, [0.2, 0.35], 4.2, 0.36, 11), tower([-0.27, 0.12, 0.15], 0.115, 0.13, [-0.2, 0.3], 5.5, 0.3, 11), tower([0.07, 0.11, 0.25], 0.115, 0.13, [0.1, 0.6], 6.1, 0.34, 11), tower([0.02, 0.34, -0.22], 0.12, 0.38, [0.2, -0.8], 7.7, 0.4, 11),
];
const CUBEP: Pl[] = [[1, 0, 0, 0.5], [-1, 0, 0, 0.5], [0, 1, 0, 0.47], [0, -1, 0, 0.47], [0, 0, 1, 0.5], [0, 0, -1, 0.5]];
const radius = (pl: Pl[], x: number, y: number, z: number, p: number, out?: number[]) => { let s = 0, gx = 0, gy = 0, gz = 0; for (const q of pl) { const t = (q[0] * x + q[1] * y + q[2] * z) / q[3]; if (t > 0) { const w = Math.pow(t, p - 1); s += w * t; if (out) { gx += w * q[0] / q[3]; gy += w * q[1] / q[3]; gz += w * q[2] / q[3]; } } } if (out) { const l = Math.hypot(gx, gy, gz) || 1; out[0] = gx / l; out[1] = gy / l; out[2] = gz / l; } return Math.pow(s, -1 / p); };
/** directions of a cube cut into N x N squares a side */
const dirs = new Map<number, { d: number[]; ix: number[] }>();
const cubeDirs = (N: number) => { let q = dirs.get(N); if (!q) { const d: number[] = [], ix: number[] = []; for (let f = 0; f < 6; f++) { const ax = f >> 1, s = f & 1 ? -1 : 1, b = d.length / 3; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const p = [0, 0, 0], a = Math.tan(((i / N) * 2 - 1) * PI / 4), c = Math.tan(((j / N) * 2 - 1) * PI / 4); p[ax] = s; p[(ax + 1) % 3] = a * s; p[(ax + 2) % 3] = c; const l = Math.hypot(p[0], p[1], p[2]); d.push(p[0] / l, p[1] / l, p[2] / l); } for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = b + j * (N + 1) + i, e = a + N + 1; ix.push(a, a + 1, e + 1, a, e + 1, e); } } q = { d, ix }; dirs.set(N, q); } return q; };
const NV = CRY.reduce((s, c) => s + 6 * (c.N + 1) ** 2, 0);
const newBerg = () => { const g = new THREE.BufferGeometry(), ix: number[] = []; let b = 0; for (const c of CRY) { const q = cubeDirs(c.N); for (const i of q.ix) ix.push(b + i); b += q.d.length / 3; } g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NV * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(NV * 3), 3)); g.setIndex(ix); return g; };
const cubeK = (k: number) => smooth((k - 0.42) / 0.5);
/** writes the shape for k into g: a cluster of ice towers one unit high at k = 0, a rounded cube at k = 1 */
const shapeBerg = (g: THREE.BufferGeometry, k: number) => {
  const P = g.attributes.position.array as Float32Array, N = g.attributes.normal.array as Float32Array, m = cubeK(k), soft = smooth(k / 0.45), p = lerp(64, 7, soft ** 0.5) + 5 * m, a = [0, 0, 0], b = [0, 0, 0]; let w = 0;
  CRY.forEach((c, i) => {
    const q = cubeDirs(c.N), f = i ? 1 - smooth((k - c.die + 0.3) / 0.3) : 1, sx = f * (1 - 0.1 * soft), cy = i ? c.c[1] * f * (1 - 0.35 * soft) : lerp(c.c[1], 0.47, m), cx = c.c[0] * (i ? 1 : 1 - m), cz = c.c[2] * (i ? 1 : 1 - m);
    for (let j = 0; j < q.d.length; j += 3) { const x = q.d[j], y = q.d[j + 1], z = q.d[j + 2]; let r = radius(c.pl, x, y, z, p, a); if (!i && m > 0) { const r2 = radius(CUBEP, x, y, z, lerp(6, 11, m), b); r = lerp(r, r2, m); for (let e = 0; e < 3; e++) a[e] = lerp(a[e], b[e], m); } r *= sx * (1 + 0.035 * soft * (1 - m) * Math.sin(x * 9 + i) * Math.sin(y * 7 + z * 8)); P[w] = cx + x * r; P[w + 1] = Math.max(-0.02, cy + y * r); P[w + 2] = cz + z * r; N[w] = a[0]; N[w + 1] = a[1]; N[w + 2] = a[2]; w += 3; }
  });
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
};
const iceMat = once(() => {
  const m = new THREE.MeshLambertMaterial({ color: "#ffffff", transparent: true }); m.userData.u = { uK: { value: 0 }, uSelf: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, m.userData.u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vL,vWp,vWn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvL=position; vWp=(modelMatrix*vec4(position,1.0)).xyz; vWn=normalize(mat3(modelMatrix)*normal);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vL,vWp,vWn; uniform float uK,uSelf; ${UNI} ${NOISE}
      float n3(vec3 p){ return (wn(p.xy+p.z*1.7)+wn(p.zy*1.1+p.x*1.3+7.0)+wn(p.xz+p.y*1.9+3.0))/3.0; }
      float crk(vec3 p){ float n=n3(p*2.3)*0.7, a=abs(fract(dot(p,vec3(1.7,0.9,0.6))+n)-0.5), b=abs(fract(dot(p,vec3(-1.4,2.0,1.6))+n*1.5)-0.5); return (smoothstep(0.014,0.0,a)+0.7*smoothstep(0.012,0.0,b))*smoothstep(0.40,0.60,n3(p*4.0+5.0)); }`).replace("#include <color_fragment>", `
      vec3 Vw=normalize(cameraPosition-vWp), Nw=normalize(vWn), Ls=normalize(vec3(-0.62,0.85,0.62)); float nv=clamp(dot(Nw,Vw),0.0,1.0), cube=smoothstep(0.55,1.0,uK);
      vec3 q1=vL-Vw*0.05/(0.25+nv), q2=vL-Vw*0.16/(0.25+nv); float vein=n3(q2*vec3(5.0,11.0,5.0)), c1=crk(q1), c2=crk(q2*0.8+2.0); vec3 deep=mix(vec3(0.003,0.085,0.31),vec3(0.012,0.29,0.52),vein), pale=vec3(0.34,0.70,0.84);
      float h=clamp(vL.y,0.0,1.0); vec3 C=mix(deep,pale,clamp(0.02+0.50*pow(1.0-nv,1.6)+0.24*h*h,0.0,1.0)); C=mix(C,vec3(0.78,0.93,0.97),clamp(c1*0.75+c2*0.35,0.0,0.85)*(1.0-0.55*cube)); C*=1.0+0.13*sin(vL.y*46.0+vein*9.0)*(1.0-cube); float ed=smoothstep(0.006,0.035,length(fwidth(Nw))); C=mix(C,vec3(0.74,0.91,0.96),0.6*ed*(1.0-0.6*cube)); float bub=smoothstep(0.72,0.8,wn(q1.xy*60.0+q1.z*31.0)); C+=0.16*bub;
      float str=wn(vec2(atan(vL.x,vL.z)*7.0,vL.y*1.6-uT*0.12*uK)); C=mix(C,vec3(0.72,0.90,0.95),0.35*smoothstep(0.55,0.8,str)*(1.0-abs(Nw.y))*(1.0-cube));
      float dr=0.10*wn(vL.xz*24.0)+0.10*wn(vec2(vL.x+vL.z,vL.y)*19.0), snow=smoothstep(0.62,0.74,Nw.y+dr)*(1.0-smoothstep(0.30,0.58,uK)); C=mix(C,vec3(0.80,0.83,0.84),snow);
      vec3 glow=mix(vec3(0.0,0.05,0.12),vec3(0.02,0.20,0.28),clamp(0.5+0.5*dot(Nw,-Ls),0.0,1.0))*(1.0-snow*0.8)*(0.55+0.5*vein)*(0.7+0.5*h); diffuseColor.rgb*=C; diffuseColor.a=mix(1.0,0.86,cube);`).replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=glow+C*uSelf;").replace("#include <opaque_fragment>", `
      { vec3 Rf=reflect(-Vw,normalize(Nw+0.10*(vec3(n3(vL*17.0),n3(vL*19.0+5.0),n3(vL*18.0+9.0))-0.5))); float up=max(Rf.y,0.0); vec3 sk=mix(vec3(0.62,0.74,0.82),vec3(0.20,0.45,0.85),up); float fr=0.05+0.85*pow(1.0-nv,4.0); outgoingLight+=(sk*fr+vec3(1.0,0.93,0.8)*(1.7*pow(max(dot(Rf,Ls),0.0),70.0)+0.16*pow(max(dot(Rf,Ls),0.0),8.0)))*(1.0-0.85*snow);
        vec2 g=vec2(vL.x+vL.y*0.6,vL.z-vL.y*0.7)*70.0; float gh=wh(floor(g)); outgoingLight+=vec3(1.0,0.98,0.92)*step(0.965,gh)*pow(0.5+0.5*sin(gh*400.0+uT*3.0+dot(Vw,vec3(31.0,27.0,19.0))),14.0)*1.7*smoothstep(0.5,0.1,length(fract(g)-0.5))*(1.0-0.6*cube); }
      #include <opaque_fragment>`);
  };
  return m;
});
const iceFar = once(() => { const m = iceMat().clone(); m.userData.u = { uK: { value: 0 }, uSelf: { value: 0.12 } }; m.onBeforeCompile = (s, r) => { iceMat().onBeforeCompile(s, r); Object.assign(s.uniforms, m.userData.u); }; m.customProgramCacheKey = () => "iceFar"; return m; });

/** height of the iceberg in metres for k, and where it stands. It melts evenly but keeps looming until past the middle */
export const bergSize = (k: number) => 11.5 * (0.15 / 11.5) ** (clamp01(k) ** 1.4);
export const bergAt = (k: number): V3 => { const z = lerp(-20, 0.35, 1 - (1 - clamp01(k)) ** 1.5); return [laneX(z) - 0.0, laneY(z), z]; };
const topOf = (k: number): V3 => { const m = cubeK(k), soft = smooth(k / 0.45), p = lerp(64, 7, soft ** 0.5) + 5 * m, r = lerp(radius(CRY[0].pl, 0, 1, 0, p), radius(CUBEP, 0, 1, 0, lerp(6, 11, m)), m) * (1 - 0.1 * soft); return [CRY[0].c[0] * (1 - m), lerp(CRY[0].c[1], 0.47, m) + r, CRY[0].c[2] * (1 - m)]; };
/** the flat top of the tallest block, in the world (for riders) */
export const bergTop = (k: number, at: V3 = bergAt(k)): V3 => { const s = bergSize(k), q = topOf(k); return [at[0] + q[0] * s, at[1] + q[1] * s, at[2] + q[2] * s]; };
const waterMat = once(() => {
  const m = new THREE.MeshLambertMaterial({ color: "#ffffff", transparent: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aF; varying vec2 vF; varying vec3 vWp,vWn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvF=aF; vWp=(modelMatrix*vec4(position,1.0)).xyz; vWn=normalize(mat3(modelMatrix)*normal);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vF; varying vec3 vWp,vWn; ${UNI} ${NOISE}`).replace("#include <color_fragment>", `
      float n=wn(vWp.xz*5.0+vec2(0.0,uT*1.6))*0.6+wn(vWp.xz*13.0-vec2(uT,0.0))*0.4; float fo=smoothstep(0.50,0.72,vF.x+0.5*(n-0.5)); vec3 C=mix(vec3(0.05,0.30,0.42),vec3(0.80,0.88,0.90),fo); diffuseColor.rgb*=C; diffuseColor.a=smoothstep(0.0,0.35,vF.y+0.35*(n-0.5))*mix(0.62,1.0,max(fo,vF.x));`).replace("#include <opaque_fragment>", `
      { vec3 Vw=normalize(cameraPosition-vWp), Nw=normalize(vWn*(gl_FrontFacing?1.0:-1.0)+0.22*vec3(wn(vWp.xz*9.0+uT)-0.5,0.0,wn(vWp.zx*9.0-uT)-0.5)); float nv=clamp(dot(Nw,Vw),0.0,1.0); vec3 Rf=reflect(-Vw,Nw); Rf.y=abs(Rf.y); outgoingLight+=(1.0-fo)*sky0(Rf)*(0.12+0.7*pow(1.0-nv,3.0))+vec3(1.0,0.93,0.8)*pow(max(dot(Rf,normalize(vec3(-0.62,0.85,0.62))),0.0),60.0)*1.4; }
      #include <opaque_fragment>`);
  };
  return m;
});
/** a sheet whose points are worked out again each frame; f gives place, foam 0..1 and solidness 0..1 */
const Sheet: React.FC<{ nu: number; nv: number; f: (u: number, v: number) => [number, number, number, number, number]; flip?: boolean; order?: number }> = ({ nu, nv, f, flip, order = 0 }) => {
  const g = useMemo(() => { const q = grid(nu, nv, () => [0, 0, 0], flip); q.setAttribute("aF", new THREE.BufferAttribute(new Float32Array((nu + 1) * (nv + 1) * 2), 2)); return q; }, [nu, nv, flip]);
  useEffect(() => () => g.dispose(), [g]);
  useLayoutEffect(() => { const P = g.attributes.position as THREE.BufferAttribute, F = g.attributes.aF as THREE.BufferAttribute; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv), n = j * (nu + 1) + i; P.setXYZ(n, q[0], q[1], q[2]); F.setXY(n, q[3], q[4]); } P.needsUpdate = F.needsUpdate = true; g.computeVertexNormals(); });
  return <mesh geometry={g} material={waterMat()} frustumCulled={false} receiveShadow renderOrder={order} />;
};
const chunkG = once(() => { const T = new Toy(), g = lump(3.1, 0.22, 1).toNonIndexed(); g.computeVertexNormals(); return T.add(g, ID, "#ffffff", [1, 0, 0.9, 0]).geo(); });
const gnomeG = once(() => { const T = new Toy(), k: Kk = [0, 0, 0.35, 0]; T.add(TUBE, tf([0, 0.03, 0], [0.13, 0.06, 0.13]), "#5b9446"); T.add(BALL, tf([0, 0.16, 0], [0.11, 0.13, 0.1]), "#3a6fc0", k); T.add(new THREE.TorusGeometry(0.105, 0.014, 6, 18), tf([0, 0.13, 0], [1, 0.95, 1], [PI / 2, 0, 0]), "#2a2026", k); T.add(CUBE, tf([0, 0.13, 0.105], [0.04, 0.034, 0.02]), "#e8c24a", k); T.add(BALL, tf([0, 0.31, 0.01], [0.08, 0.08, 0.075]), "#f0b48c", k); T.add(BALL, tf([0, 0.25, 0.05], [0.082, 0.1, 0.05]), "#e8e0d0"); T.add(BALL, tf([0, 0.305, 0.088], [0.026, 0.024, 0.024]), "#e87a62", k); for (const s of [-1, 1]) { T.add(BEAD, tf([s * 0.032, 0.335, 0.076], 0.011), "#16121a", [0, 0, 1, 0]); T.add(BALL, tf([s * 0.11, 0.17, 0.05], [0.032, 0.07, 0.035], [-0.6, 0, s * 0.3]), "#3a6fc0", k); T.add(BALL, tf([s * 0.05, 0.055, 0.09], [0.045, 0.035, 0.065]), "#4a3226", k); } T.add(new THREE.ConeGeometry(0.095, 0.26, 16), tf([0, 0.48, -0.005], 1, [-0.12, 0, 0.05]), "#d8252c", k); T.bar([0.13, 0.05, 0.12], [0.13, 0.52, 0.1], 0.009, "#8a5a3c"); return T.geo(); });
const binG = once(() => { const T = new Toy(), k: Kk = [0, 0, 0.5, 0]; T.add(bev(0.42, 0.74, 0.42, 0.05), tf([0, 0.45, 0]), "#3f8f4a", k); T.add(bev(0.47, 0.07, 0.5, 0.03), tf([0, 0.86, 0.01], 1, [-0.1, 0, 0]), "#2f7a3c", k); for (const s of [-1, 1]) T.add(TUBE, tf([s * 0.2, 0.09, -0.2], [0.09, 0.05, 0.09], [0, 0, PI / 2]), "#22222c", k); T.add(CUBE, tf([0, 0.5, 0.214], [0.2, 0.2, 0.006]), "#e8e0d0"); return T.geo(); });
type BergP = { t: number; k: number; at?: V3; top?: React.ReactNode; push?: boolean };
/** DEFROST. k 0: a cliff of ice as wide as the street, sliding towards us behind a wave; k 1: an ice cube on the cobbles. Everything it pushed along is left lying about */
export const Berg: React.FC<BergP> = ({ t, k: k0, at, top, push = true }) => {
  const k = clamp01(k0), g = useMemo(newBerg, []); useEffect(() => () => g.dispose(), [g]);
  useLayoutEffect(() => { shapeBerg(g, k); iceMat().userData.u.uK.value = k; }, [g, k]);
  const S = bergSize(k), p = at ?? bergAt(k), A = 1 - smooth((k - 0.8) / 0.2), H = S * 0.2 * (1 - 0.35 * k) * (0.12 + 0.88 * A), rock = 0.012 * Math.sin(t * 2.1) * (1 - k), tp = bergTop(k, p), back = Math.min(17, (p[2] + 20)) * (at ? 0.6 : 1);
  const crest = (th: number) => { const s = Math.cos(th * 0.62); return Math.max(0, s) ** 0.8 * (0.82 + 0.18 * Math.sin(th * 5 + t * 5) + 0.10 * Math.sin(th * 11 - t * 7)); };
  const dy = (z: number) => laneY(z) - p[1];
  // the things it shoves along: each lets go when the wave gets too small for it
  const rideK = (end: number) => Math.min(k, end), shoved = (end: number, x: number, up: number): { p: V3; w: number } => { const q = rideK(end), s = bergSize(q), b = at ?? bergAt(q), w = 1 - smooth((k - end + 0.1) / 0.1), h = s * 0.2 * (1 - 0.35 * q); return { p: [b[0] + x * Math.min(1, 0.4 + s * 0.35), b[1] + (h * up + 0.05 * Math.sin(t * 6 + end * 9)) * w, b[2] + s * 0.5 + 0.12], w }; };
  const chunks: { q: V3; s: number; r: number }[] = [];
  for (let i = 0; i < 84; i++) { const h = (j: number) => hash(i * 3.9 + j); if (i < 50) { const th = (h(1) - 0.5) * 3.7, u = 0.42 + 0.3 * h(2), cx = crest(th), r = S * (0.33 + 0.36 * u); chunks.push({ q: [p[0] + r * Math.sin(th), p[1] + H * cx * Math.sin(PI * Math.min(1, u * 0.95)) + 0.02 * S * Math.sin(t * 7 + i), p[2] + r * Math.cos(th) * 0.95], s: S * (0.018 + 0.04 * h(3) ** 2) * (0.5 + 0.5 * A), r: t * (2 + 3 * h(4)) + i }); } else { const kk = h(5) * 0.96, b = bergAt(kk), s = bergSize(kk); if (at || kk > k - 0.02) continue; const x = b[0] + (h(6) - 0.5) * s * 0.9, age = smooth((k - kk) / 0.8), sz = Math.min(0.16, s * 0.05) * (0.6 + 0.6 * h(7)) * (1 - 0.55 * age); chunks.push({ q: [clampX(x, b[0]), laneY(b[2]) + sz * 0.5, b[2]], s: sz, r: i }); } }
  const spray: Puff[] = Array.from({ length: 26 }).map((_, i) => { const u = (t * (0.9 + 0.5 * hash(i)) + hash(i * 3)) % 1, th = (hash(i * 7 + 1) - 0.5) * 2.6, r = S * (0.5 + 0.2 * u); return { p: [p[0] + r * Math.sin(th), p[1] + H * crest(th) * 0.9 + S * 0.1 * 4 * u * (1 - u), p[2] + r * Math.cos(th)] as V3, s: S * (0.025 + 0.07 * u), o: 0.5 * (1 - u) * (0.2 + 0.8 * A), c: "#e4eef2", r: i }; });
  const mist: Puff[] = Array.from({ length: 12 }).map((_, i) => { const a = i * 0.524 + t * 0.1, r = S * (0.42 + 0.1 * Math.sin(i * 3)); return { p: [p[0] + r * Math.sin(a), p[1] + S * 0.10, p[2] + r * Math.cos(a) * 0.8] as V3, s: S * 0.2, o: 0.13 * (1 - 0.7 * k), c: "#cfe4f0", r: i }; });
  const glint: Puff[] = Array.from({ length: 9 }).map((_, i) => { const n = Math.floor(t * 1.3 + i * 0.37), u = (t * 1.3 + i * 0.37) % 1, a = (hash(n * 7 + i) - 0.5) * 2, y = 0.25 + 0.55 * hash(n * 3 + i * 5); return { p: [p[0] + S * lerp(0.3, 0.42, cubeK(k)) * Math.sin(a), p[1] + S * y, p[2] + S * lerp(0.3, 0.44, cubeK(k)) * Math.cos(a)] as V3, s: S * 0.055 * Math.sin(u * PI), o: 1.1, c: "#ffffff", r: i }; });
  const gn = shoved(0.86, 0.52, 0.75), bn = shoved(0.6, -0.95, 0.55);
  return (
    <>
      {!at && back > 0.2 && <Sheet nu={8} nv={34} order={1} f={(u, v) => { const kk = v * k, b = bergAt(kk), w = Math.min(1.46, 0.42 * bergSize(kk) + 0.05), e = Math.abs(u - 0.5) * 2; return [b[0] + (u - 0.5) * 2 * w, laneY(b[2]) + 0.013, b[2], 0.42 * e * (hash(Math.floor(v * 34) * 3 + u * 8) > 0.5 ? 1 : 0.5), (1 - e * e) * 1.1 * smooth(v * 8)]; }} />}
      <Sheet nu={44} nv={10} flip order={2} f={(u, v) => { const th = (u - 0.5) * 4.3, c = crest(th), r = S * (0.24 + 0.46 * v + 0.05 * c), pr = Math.sin(PI * v ** 1.25) ** 0.85; const z = p[2] + r * Math.cos(th) * 0.95; return [p[0] + r * Math.sin(th), p[1] + dy(z) + 0.012 + H * c * pr + 0.012 * S * Math.sin(th * 17 + v * 9 + t * 8) * pr, z + H * 0.35 * pr * c, clamp01(pr * 0.62 + 0.42 * smooth((v - 0.55) / 0.3) * c), Math.min(1, 7 * (1 - v)) * Math.min(1, 6 * (0.5 - Math.abs(u - 0.5)) + 0.15)]; }} />
      <group position={p} rotation={[rock, 0.12 * k, -rock]} scale={S}><mesh geometry={g} material={iceMat()} castShadow receiveShadow frustumCulled={false} renderOrder={3} /></group>
      <Toys g={chunkG()} max={90} fill={(set) => { for (const c of chunks) set(tf(c.q, c.s, [c.r, c.r * 0.7, 0]), NOA, rgb("#7fc8e6")); }} />
      {push && <><Toys g={binG()} max={1} fill={(set) => set(tf([bn.p[0], bn.p[1] + 0.1 * (1 - bn.w), bn.p[2]], 1, [lerp(-1.45, 0.25 + 0.15 * Math.sin(t * 4), bn.w), 0.5, 0.2 * Math.sin(t * 5) * bn.w]), NOA, NOA)} /><Toys g={gnomeG()} max={1} fill={(set) => set(tf(gn.p, 1, [(-0.25 + 0.12 * Math.sin(t * 5)) * gn.w, -0.35 * (1 - gn.w) + 0.4 * Math.sin(t * 1.7) * gn.w, 0.22 * Math.sin(t * 4.3) * gn.w]), NOA, NOA)} /></>}
      <Puffs max={40} list={[...mist, ...spray]} />
      <Puffs glow max={12} list={glint} />
      {top && <group position={tp}>{top}</group>}
    </>
  );
};
const clampX = (x: number, c: number) => Math.min(c + 1.9, Math.max(c - 1.9, x));
const farG = once(() => { const g = newBerg(); shapeBerg(g, 0); return g; });
/** small and cheap: three cats fishing off an iceberg that drifts by. x = where it is now, s = its height in metres, at = its foot */
export const BergFar: React.FC<{ t: number; x?: number; at?: V3; s?: number }> = ({ t, x = 0, at = [0, -0.4, -6], s = 2.9 }) => {
  const bob = 0.02 * s * Math.sin(t * 1.4), tilt = 0.035 * Math.sin(t * 1.1), P = [topOf(0), [0.27, 0.315, 0.13], [-0.27, 0.262, 0.17]] as V3[], c = 0.5 * s / 2.9;
  return (
    <group position={[at[0] + x, at[1] + bob, at[2]]} rotation={[0, 0, tilt]}>
      <group scale={s}><mesh geometry={farG()} material={iceFar()} frustumCulled={false} castShadow /></group>
      <Sheet nu={30} nv={6} flip f={(u, v) => { const th = (u - 0.5) * TAU, r = s * (0.28 + 0.34 * v); return [r * Math.sin(th), 0.07 * s * Math.sin(PI * v) * (0.8 + 0.2 * Math.sin(th * 7 + t * 4)), r * Math.cos(th), clamp01(Math.sin(PI * v) * 0.95), Math.min(1, 5 * (1 - v))]; }} />
      <CatCrowd t={t} look={0} self={0.16} list={P.map((q, i) => ({ p: [q[0] * s, q[1] * s - 0.01, q[2] * s] as V3, ry: [0.25, 0.9, -0.8][i], s: c * 2.0 * [1.05, 0.95, 0.9][i], pose: 3, coat: [0, 1, 4][i], seed: 3 + i * 5 }))} max={4} hi />
    </group>
  );
};

/* ================================================================ cats ================================================================ */
/* aK = [zone: 0 coat, 1 second colour, 2 own paint, 3 face; part: 0 body, 1 head, 2 tail, 3 arms; how much it moves; 0]. iA = coat colour + pattern + 10 x eye colour, iB = second colour + seed */
const catMat = (() => { const all = new Map<string, THREE.MeshLambertMaterial>(); return (key: string) => {
  let m = all.get(key); if (m) return m;
  m = new THREE.MeshLambertMaterial({ color: "#ffffff" }); const u = { uLook: { value: 0 }, uMew: { value: 0 }, uBang: { value: 0 }, uSelf: { value: 0 }, uShut: { value: 0 } }; m.userData.u = u; m.customProgramCacheKey = () => `cat-${key === "big"}`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      attribute vec3 aC,aH; attribute vec4 aK,iA,iB; varying vec3 vC,vL,vH,vWp,vWn,vA,vB; varying vec4 vK; varying vec3 vI; uniform float uT,uLook,uBang; mat3 catR; float catD;
      mat3 turn(float y,float p,float r){ float a=cos(y),b=sin(y),c=cos(p),d=sin(p),e=cos(r),f=sin(r); return mat3(a,0.0,-b,0.0,1.0,0.0,b,0.0,a)*mat3(1.0,0.0,0.0,0.0,c,d,0.0,-d,c)*mat3(e,f,0.0,-f,e,0.0,0.0,0.0,1.0); }`).replace("#include <beginnormal_vertex>", `
      float sd=iB.w; catR=mat3(1.0); vec3 objectNormal=normal; mat4 IM=modelMatrix*instanceMatrix; vec3 to=cameraPosition-IM[3].xyz; catD=length(to);
      if(aK.y>0.5&&aK.y<1.5){ vec3 l=vec3(dot(to,normalize(IM[0].xyz)),dot(to,normalize(IM[1].xyz))-0.3*length(IM[1].xyz),dot(to,normalize(IM[2].xyz))); float yw=clamp(atan(l.x,l.z),-1.75,1.75), pt=clamp(atan(l.y,length(l.xz)),-0.6,0.75);
        float sg=uT*0.55+sd*13.0, i0=floor(sg), f0=smoothstep(0.0,0.16,fract(sg)); float y0=mix(fract(sin((i0-1.0)*12.98+sd*78.2)*4375.5),fract(sin(i0*12.98+sd*78.2)*4375.5),f0)*2.2-1.1; float lk=clamp(uLook*2.2-min(catD/60.0,1.0)-0.35*fract(sd*7.7),0.0,1.0); lk=1.0-pow(1.0-lk,3.0);
        catR=turn(mix(y0,yw,lk),-mix(0.12*sin(sg*1.7),pt,lk),0.12*sin(sd*40.0)*(1.0-lk)+0.30*lk*sin(sd*91.0)*step(0.7,fract(sd*3.3))); objectNormal=catR*normal; }`).replace("#include <begin_vertex>", `
      vec3 transformed=position; if(aK.y>0.5&&aK.y<1.5) transformed=position-aH+catR*aH;
      else if(aK.y>1.5&&aK.y<2.5){ float a=uT*(1.7+fract(sd*5.0))+sd*30.0; transformed+=aK.z*vec3(0.11*sin(a),0.0,0.05*cos(a*0.8)); }
      else if(aK.y>2.5){ float b=abs(sin(uT*7.0+0.5*fract(sd*4.0))); transformed.y+=uBang*aK.z*0.07*(b-0.35); }
      transformed.y*=1.0+0.012*sin(uT*3.0+sd*20.0);
      vC=aC; vK=aK; vL=position; vH=aH-vec3(0.0,0.07,0.02); vA=iA.rgb; vB=iB.rgb; vI=vec3(mod(iA.w,10.0),floor(iA.w/10.0),sd); vec4 wq=IM*vec4(transformed,1.0); vWp=wq.xyz; vWn=normalize(mat3(IM)*objectNormal);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vC,vL,vH,vWp,vWn,vA,vB; varying vec4 vK; varying vec3 vI; uniform float uMew,uSelf,uShut; const float catBig=${key === "big" ? "1.0" : "0.0"}; ${UNI} ${NOISE}`).replace("#include <color_fragment>", `
      vec3 C=vA; float shine=0.0, kind=floor(vI.x+0.5), sd=vI.z; if(vK.x>1.5&&vK.x<2.5) C=vC; else {
        float hd=step(0.5,vK.y)*step(vK.y,1.5); vec3 p=vL; float nz=wn(p.xy*14.0+sd*9.0+p.z*11.0);
        if(kind==1.0){ float st=hd>0.5?smoothstep(0.35,0.7,sin(p.x*74.0+0.5*nz))*smoothstep(0.02,0.06,vH.y)+smoothstep(0.4,0.8,sin(p.y*95.0))*smoothstep(0.075,0.095,abs(vH.x)):smoothstep(0.1,0.6,sin((vK.y>1.5&&vK.y<2.5?(p.y+p.x)*90.0:p.y*62.0+p.z*24.0)+nz*3.0)); C=mix(C,C*vec3(0.50,0.42,0.38),0.8*st); }
        else if(kind==2.0){ float a=wn(p.xy*8.0+p.z*6.0+sd*17.0), b=wn(p.zy*7.0-p.x*7.0+sd*31.0); C=mix(C,vec3(0.80,0.30,0.06),smoothstep(0.56,0.62,a)); C=mix(C,vec3(0.03,0.025,0.03),smoothstep(0.58,0.64,b)); }
        else if(kind==3.0){ float k=hd>0.5?smoothstep(1.15,0.35,length((vH.xy+vec2(0.0,0.02))/vec2(0.085,0.085)))*step(0.0,vH.z)+smoothstep(0.075,0.11,vH.y):(vK.y>1.5?1.0:smoothstep(0.09,0.02,p.y)); C=mix(C,vB,clamp(k,0.0,1.0)); }
        else if(kind==4.0) C=mix(C,vec3(0.05,0.03,0.025),smoothstep(0.35,0.5,sin((hd>0.5?p.x*70.0:p.y*48.0+p.z*20.0)+nz*3.4)*(hd>0.5?smoothstep(0.0,0.04,vH.y):1.0)));
        if(vK.x>0.5&&vK.x<1.5&&kind!=3.0) C=vB;
        C*=0.84+0.3*wn(vL.xy*vec2(160.0,60.0)+vL.z*90.0);
        if(vK.x>2.5&&vH.z>0.0){ vec2 q=vH.xy/vec2(0.115,0.10); vec3 coat=C; if(kind!=3.0) C=mix(C,vB,smoothstep(1.05,0.92,length((q-vec2(0.0,-0.44))/vec2(0.46,0.36))));
          float bt=fract(uT*0.21+sd*5.0), bl=max(max(smoothstep(0.018,0.0,abs(bt-0.5)),smoothstep(0.014,0.0,abs(bt-0.56))*step(0.6,fract(sd*9.0))),uShut);
          vec2 e=(vec2(abs(q.x)-0.43,q.y-0.08))/vec2(0.285,0.33); float le=length(e), aa=max(fwidth(le),0.004); if(le<1.12){ vec3 ir=vI.y<0.5?vec3(0.36,0.66,0.16):vI.y<1.5?vec3(0.95,0.68,0.10):vI.y<2.5?vec3(0.16,0.50,0.86):vec3(0.85,0.40,0.08); ir*=0.72+0.5*smoothstep(0.7,-0.7,e.y); float pu=length(e/vec2(0.56,0.70)); ir=mix(vec3(0.012,0.010,0.016),ir,smoothstep(1.0-aa*2.0,1.0+aa*2.0,pu)); vec2 g=vec2(e.x*sign(q.x)+0.28,e.y-0.34); float hl=smoothstep(0.26+aa,0.26-aa,length(g))+0.7*smoothstep(0.12+aa,0.12-aa,length(g-vec2(0.52,-0.62)));
            vec3 ey=mix(ir,vec3(0.015,0.012,0.02),smoothstep(0.86-aa,0.86+aa,le)); ey=mix(ey,vec3(1.0),clamp(hl,0.0,1.0)); float lid=mix(1.2,-0.75,bl)+0.25*abs(e.x)*bl; ey=mix(ey,coat*0.8,smoothstep(lid-aa,lid+aa,e.y)); ey=mix(ey,vec3(0.02),bl*smoothstep(0.10+aa,0.10,abs(e.y-lid))); C=mix(ey,C,smoothstep(1.02-aa,1.02+aa,le)); shine=0.6*step(le,1.0); }
          vec2 m=q-vec2(0.0,-0.27); C=mix(C,vec3(0.86,0.30,0.32),smoothstep(1.1,0.85,length(m/vec2(0.11,0.075)))); vec2 w=vec2(abs(q.x)-0.12,q.y+0.40); float wl=abs(length(w)-0.12); C=mix(C,vec3(0.10,0.05,0.05),smoothstep(0.045,0.02,wl)*step(w.y,0.0)*(1.0-uMew));
          float mw=uMew*mix(0.80+0.20*sin(uT*5.0+sd*50.0),1.45,catBig); if(mw>0.02){ float r=length((q-vec2(0.0,-0.58))/vec2(0.17,0.24)/mw); C=mix(C,mix(vec3(0.75,0.22,0.24),vec3(0.16,0.02,0.03),smoothstep(-0.75,-0.45,q.y)),smoothstep(1.05,0.95,r)); } }
      }
      diffuseColor.rgb*=C;`).replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=C*uSelf;").replace("#include <opaque_fragment>", `
      { vec3 Vw=normalize(cameraPosition-vWp), Nw=normalize(vWn); float nv=clamp(dot(Nw,Vw),0.0,1.0); if(catBig>0.5) outgoingLight=mix(outgoingLight,vec3(0.40,0.60,0.80),0.10); outgoingLight+=(C*0.9+0.05)*pow(1.0-nv,2.4)*(0.55+0.45*Nw.y)*0.7*(1.0-shine)+shine*0.10*vec3(0.7,0.85,1.0); }
      #include <opaque_fragment>`);
  };
  if (key === "big") m.fog = false; all.set(key, m); return m; }; })();
type Coat = { a: string; b: string; k: number; e: number };
const COATS: Coat[] = [{ a: "#e8801f", b: "#f0dcc0", k: 1, e: 0 }, { a: "#231f29", b: "#e8e0d0", k: 0, e: 1 }, { a: "#8f95a3", b: "#dcd8d0", k: 1, e: 1 }, { a: "#e8e0d0", b: "#e8e0d0", k: 0, e: 2 }, { a: "#e8e0d0", b: "#e8e0d0", k: 2, e: 0 }, { a: "#e4cca4", b: "#4a322a", k: 3, e: 2 }, { a: "#c98a3c", b: "#e8cfa0", k: 0, e: 3 }, { a: "#f07a14", b: "#f0e6d6", k: 4, e: 1 }];
const SPH = [new THREE.SphereGeometry(1, 40, 26), new THREE.SphereGeometry(1, 18, 11), new THREE.SphereGeometry(1, 10, 6), new THREE.SphereGeometry(1, 7, 4), SPECK], ROD = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), WIRE = new THREE.CylinderGeometry(1, 1, 1, 3, 1, true);
const pipe = (at: (v: number) => V3, r: (v: number) => number, nu: number, nv: number) => grid(nu, nv, (u, v) => { const p = v3(at(v)), d = v3(at(Math.min(1, v + 0.02))).sub(v3(at(Math.max(0, v - 0.02)))).normalize(), s = new THREE.Vector3().crossVectors(Math.abs(d.y) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), d).normalize(), b = new THREE.Vector3().crossVectors(d, s), a = u * TAU; p.addScaledVector(s, r(v) * Math.cos(a)).addScaledVector(b, r(v) * Math.sin(a)); return [p.x, p.y, p.z]; });
/** pose 0 sits, 1 stands with its tail up, 2 waits for dinner with a bib, a knife and a fork, 3 fishes, 4 a lion waiting for dinner. lod 0 enormous .. 3 a dot */
const makeCat = (pose: number, lod: number) => {
  const T = new Toy(), S0 = SPH[lod], SH = lod === 3 ? SPH[3] : S0, sm = SPH[lod < 2 ? lod + 1 : 4], up = pose >= 2, main: Kk = [0, 0, 0, 0], sec: Kk = [1, 0, 0, 0], own: Kk = [2, 0, 0, 0], hv: V3 = pose === 1 ? [0, 0.265, 0.13] : up ? [0, 0.3, 0.02] : [0, 0.265, 0.03], hc: V3 = [hv[0], hv[1] + 0.07, hv[2] + 0.02], H = (q: V3, s: V3 | number, r?: V3) => tf([hc[0] + q[0], hc[1] + q[1], hc[2] + q[2]], s, r);
  if (pose === 1) { T.add(S0, tf([0, 0.185, -0.03], [0.088, 0.088, 0.17]), "#fff", main); T.add(sm, tf([0, 0.155, 0.02], [0.07, 0.07, 0.12]), "#fff", sec); for (const s of [-1, 1]) for (const z of [0.09, -0.13]) { T.bar([s * 0.05, 0.16, z], [s * 0.052, 0.02, z + 0.01], 0.026, "#fff", main, lod < 3 ? ROD : WIRE); if (lod < 3) T.add(sm, tf([s * 0.052, 0.02, z + 0.025], [0.032, 0.022, 0.042]), "#fff", sec); } }
  else { T.add(S0, tf([0, up ? 0.155 : 0.14, -0.02], [0.118, up ? 0.165 : 0.15, 0.115], [-0.1, 0, 0]), "#fff", main); T.add(sm, tf([0, up ? 0.14 : 0.175, 0.055], [0.076, up ? 0.12 : 0.09, 0.05]), "#fff", sec); if (lod < 3) for (const s of [-1, 1]) T.add(sm, tf([s * 0.085, 0.062, 0.02], [0.052, 0.062, 0.092]), "#fff", main); if (lod < 3) for (const s of [-1, 1]) T.add(sm, tf([s * (up ? 0.085 : 0.045), 0.022, up ? 0.125 : 0.105], [0.034, 0.024, 0.05]), "#fff", sec); if (!up) for (const s of [-1, 1]) T.bar([s * 0.044, 0.2, 0.06], [s * 0.045, 0.02, 0.085], 0.027, "#fff", main, lod < 3 ? ROD : WIRE); }
  // tail
  const tl = pose === 1 ? (v: number): V3 => [0.03 * Math.sin(v * 5), 0.21 + 0.30 * v, -0.18 - 0.07 * Math.sin(v * 2.6) + 0.05 * v] : (v: number): V3 => [0.10 + 0.13 * Math.sin(v * 2.4), 0.03 + 0.22 * v ** 2, -0.1 + 0.05 * v + 0.05 * Math.sin(v * 3)]; const nT = lod < 2 ? 10 : lod < 3 ? 5 : 2, tail = pipe(tl, (v) => 0.024 * (1 - 0.25 * v) * (v > 0.97 ? 0.45 : 1), lod < 2 ? 8 : lod < 3 ? 5 : 3, nT), b0 = T.k.length; T.add(tail, ID, "#fff", [0, 2, 1, 0]); { const P = tail.attributes.uv; for (let i = 0; i < P.count; i++) T.k[b0 + i * 4 + 2] = P.getY(i) ** 1.5; }
  // head
  if (pose === 4) for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU; T.add(sm, H([0.115 * Math.sin(a), 0.115 * Math.cos(a) - 0.01, -0.025 + 0.012 * (i % 2)], [0.062, 0.075, 0.05], [0, 0, -a]), i % 2 ? "#8a3f12" : "#a4521a", [2, 1, 0, 0], hv); }
  T.add(SH, H([0, 0, 0], [0.115, 0.1, 0.1]), "#fff", [3, 1, 0, 0], hv);
  for (const s of [-1, 1]) { if (pose === 4) { T.add(sm, H([s * 0.082, 0.095, 0.03], [0.034, 0.034, 0.018]), "#fff", [0, 1, 0, 0], hv); T.add(sm, H([s * 0.082, 0.094, 0.042], [0.02, 0.02, 0.012]), "#5a3420", [2, 1, 0, 0], hv); } else { const M = H([s * 0.066, 0.103, -0.005], [0.042, 0.085, 0.022], [0, 0, s * -0.36]); T.add(CONE4, M, "#fff", [0, 1, 0, 0], hv); if (lod < 3) T.add(CONE4, H([s * 0.066, 0.098, 0.008], [0.026, 0.06, 0.014], [0, 0, s * -0.36]), "#e88a90", [2, 1, 0, 0], hv); } }
  if (lod < 2) { for (const s of [-1, 1]) T.add(sm, H([s * 0.022, -0.044, 0.086], [0.03, 0.023, 0.02]), "#fff", [1, 1, 0, 0], hv); T.add(sm, H([0, -0.027, 0.104], [0.011, 0.008, 0.007]), "#d8585c", [2, 1, 0, 0], hv); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = H([s * 0.04, -0.035 - i * 0.008, 0.092], 1).elements, b = H([s * 0.145, -0.02 - i * 0.024, 0.075], 1).elements; T.bar([a[12], a[13], a[14]], [b[12], b[13], b[14]], 0.0013, "#f0ece0", [2, 1, 0, 0], WIRE); const n = T.h.length, m = WIRE.attributes.position.count * 3; for (let j = n - m; j < n; j += 3) { T.h[j] = T.p[j] - hv[0]; T.h[j + 1] = T.p[j + 1] - hv[1]; T.h[j + 2] = T.p[j + 2] - hv[2]; } } }
  if (pose === 2 || pose === 4) { const seg = lod < 2 ? 10 : lod < 3 ? 6 : 2; T.add(grid(seg, 4, (u, v) => { const a = (u - 0.5) * 2, w = 0.075 * (0.55 + 0.6 * Math.sin(v * 2.2)); return [a * w, 0.285 - 0.16 * v, 0.098 + 0.03 * Math.sin(v * 2.6) - 0.035 * a * a]; }, true), ID, "#e8e0d0", own); if (lod < 3) { T.add(new THREE.CircleGeometry(0.024, 10), tf([0, 0.2, 0.131]), "#e0323c", own); T.add(sm, tf([0, 0.285, 0.0], [0.082, 0.014, 0.085]), "#e0323c", own); }
    for (const s of [-1, 1]) { const a: V3 = [s * 0.09, 0.22, 0.05], b: V3 = [s * 0.155, 0.2, 0.15], st: Kk = [2, 3, 1, 0], z = b[2] + 0.01, M = "#b8c0cc"; T.bar(a, b, 0.026, "#fff", [0, 3, 0.6, 0], lod < 3 ? ROD : WIRE); if (lod === 3) { T.add(QUAD, tf([b[0], b[1] + 0.09, z], [0.034, 0.24, 1]), M, st); continue; } T.add(sm, tf(b, [0.034, 0.034, 0.034]), "#fff", [1, 3, 1, 0]); T.add(CUBE, tf([b[0], b[1] + 0.045, z], [0.013, 0.16, 0.01]), M, st); if (s < 0) { T.add(CUBE, tf([b[0], b[1] + 0.13, z], [0.05, 0.014, 0.01]), M, st); for (const e of [-1, 0, 1]) T.add(CUBE, tf([b[0] + e * 0.02, b[1] + 0.165, z], [0.01, 0.065, 0.01]), M, st); } else T.add(CUBE, tf([b[0] + 0.004, b[1] + 0.165, z], [0.026, 0.12, 0.007]), M, st); } }
  if (pose === 3) { const k: Kk = [2, 3, 0.6, 0]; for (const s of [-1, 1]) { T.bar([s * 0.09, 0.21, 0.05], [s * 0.02, 0.17, 0.16], 0.026, "#fff", [0, 3, 0.6, 0], ROD); T.add(sm, tf([s * 0.02, 0.17, 0.165], 0.034), "#fff", [1, 3, 0.6, 0]); } T.bar([0, 0.13, 0.12], [0, 0.44, 0.52], 0.0065, "#8a5a2c", k); T.bar([0, 0.44, 0.52], [0, -0.32, 0.53], 0.0028, "#f0ece0", k); T.add(sm, tf([0, -0.36, 0.53], [0.02, 0.06, 0.035]), "#6aa8d8", k); T.add(CONE4, tf([0, -0.425, 0.53], [0.016, 0.05, 0.04]), "#6aa8d8", k); T.add(sm, tf([0, -0.02, 0.527], 0.022), "#e0323c", k); T.add(sm, tf([0, 0.475, 0.03], [0.11, 0.012, 0.11]), "#e8cf8a", [2, 1, 0, 0], hv); T.add(sm, tf([0, 0.49, 0.03], [0.06, 0.05, 0.06]), "#e8cf8a", [2, 1, 0, 0], hv); }
  return T.geo(true);
};
const CONE4 = new THREE.ConeGeometry(1, 1, 4, 1, true);
const catGs = new Map<string, THREE.BufferGeometry>();
const catG = (pose: number, lod: number) => { const n = `${pose},${lod}`; let g = catGs.get(n); if (!g) { g = makeCat(pose, lod); catGs.set(n, g); } return g; };
type CatAt = { p: V3; ry: number; s: number; pose: number; coat: number; seed: number; lod?: number; hop?: number };
const catA = COATS.map((c) => { const q = new THREE.Color(c.a); return [q.r, q.g, q.b, c.k + 10 * c.e]; }), catB = COATS.map((c) => { const q = new THREE.Color(c.b); return [q.r, q.g, q.b]; });
/** any number of cats, sorted into one draw call per pose and nearness */
const CatCrowd: React.FC<{ t: number; list: CatAt[]; max: number; look: number; mew?: number; bang?: number; self?: number; shut?: number; hi?: boolean; big?: boolean; grow?: (i: number, c: CatAt) => number }> = ({ t, list, max, look, mew = 0, bang = 1, self = 0, shut = 0, hi, big, grow }) => {
  const mat = catMat(big ? "big" : self ? "far" : "sea");
  useLayoutEffect(() => { const u = mat.userData.u; u.uLook.value = look; u.uMew.value = mew; u.uBang.value = bang; u.uSelf.value = self; u.uShut.value = shut; if (self) U.uT.value = t; });
  const sorted = useMemo(() => { const m = new Map<string, [number, CatAt][]>(); list.forEach((c, i) => { const n = `${c.pose},${hi ? 1 : c.lod ?? 1}`; let q = m.get(n); if (!q) { q = []; m.set(n, q); } q.push([i, c]); }); return [...m.entries()]; }, [list, hi]);
  const place = (c: CatAt, k: number) => { const j = c.hop ? c.hop * c.s * Math.abs(Math.sin(t * 5 + c.seed)) ** 1.4 : 0, sq = 1 + (c.hop ? 0.12 * Math.cos(t * 10 + c.seed * 2) : 0); return tf([c.p[0], c.p[1] + j, c.p[2]], [c.s * k / Math.sqrt(sq), c.s * k * sq * lerp(1.25, 1, clamp01(k)), c.s * k / Math.sqrt(sq)], [0, c.ry, 0]); };
  const shade = useMemo(() => (big || hi ? [] : list.map((c, i) => [i, c] as [number, CatAt]).filter(([, c]) => c.lod !== 3 && c.p[1] < 1)), [list, big, hi]);
  return <>{shade.length > 0 && <Many g={catG(0, 3)} mat={GHOST} max={shade.length} fill={(set) => { for (const [i, c] of shade) { const k = grow ? grow(i, c) : 1; if (k > 0.01) set(place(c, k), NOA, NOA); } }} />}{sorted.map(([n, q]) => { const [pose, lod] = n.split(",").map(Number); return <Many key={n} g={catG(pose, lod)} mat={mat} max={Math.min(max, q.length)} cast={false} order={-3} shaded={false} fill={(set) => { for (const [i, c] of q) { const k = grow ? grow(i, c) : 1; if (k <= 0.01) continue; set(place(c, k), catA[c.coat], [...catB[c.coat], (c.seed * 0.6180339) % 1]); } }} />; })}</>;
};
const LION: V3 = [-0.98, 0, -4.7], TIGER: V3 = [1.0, 0, -6.6];
const seaCats = (() => { const all = new Map<number, CatAt[]>(); return (n: number) => { let L = all.get(n); if (L) return L; L = []; let i = 0; const rows: CatAt[] = [];
  const put = (p: V3, s: number, o: Partial<CatAt> = {}) => { i++; const h = (j: number) => hash(i * 5.37 + j), d = Math.hypot(p[0], p[2] - 2.4), r = h(1); rows.push({ p, s, ry: Math.atan2(-p[0], 4 - p[2]) + (h(2) - 0.5) * 0.9, pose: r < 0.42 ? 0 : r < 0.6 ? 1 : 2, coat: Math.floor(h(3) * 5.999), seed: i, lod: d < 6 ? 1 : d < 14 ? 2 : 3, hop: h(4) < 0.07 && d > 5 ? 0.35 + 0.3 * h(5) : 0, ...o }); };
  const den = Math.sqrt(850 / n);
  for (let z = -1.62; z > -76;) { const sp = (0.42 + 0.0105 * Math.abs(z)) * den, w = z > -43 ? 1.93 : 1.93 + Math.min(19, (-z - 43) * 1.3), m = Math.max(2, Math.round((2 * w) / sp)); for (let c = 0; c < m; c++) { const k = hash(c * 3.1 + z * 7.7), x0 = -w + ((c + 0.5 + 0.35 * (k - 0.5)) / m) * 2 * w, zz = z - 0.3 * sp * hash(c * 7.1 + z), x = laneX(zz) + x0; if ([LION, TIGER].some((q) => Math.hypot(q[0] - x, q[2] - zz) < 0.62) || Math.hypot(BOX[0] - x, BOX[2] - zz) < 0.32 || POSTS.some((q) => Math.hypot(q[0] - x, q[2] - zz) < 0.2)) continue; put([x, landY(x, zz) + (Math.abs(x0) > 1.45 && zz > -45 ? 0.075 : 0) + 0.004, zz], 0.92 + 0.36 * k + 0.75 * smooth((-z - 4) / 20)); } z -= sp * 0.94; }
  for (const s of [-1, 1]) for (let z = -1.7; z > -26; z -= 0.42 + 0.012 * Math.abs(z)) { const slot = Math.round((7.6 - z) / 1.02); if (hash(z * 9 + s) < 0.24) continue; const gate = (slot + (s > 0 ? 2 : 0)) % 4 === 1; if (gate) continue; put([laneX(z) + s * 2.16, laneY(z) + 0.575, z], 0.9 + 0.2 * hash(z * 3), { ry: -s * 0.75 + 0.7 * (hash(z * 5) - 0.5), hop: 0 }); }
  ROOFSPOT.forEach((r, j) => { const s = r.ry < 0 ? 1 : -1, m = r.z > -24 ? 7 : 5; for (let c = 0; c < m; c++) { const u = (c + 0.5) / m - 0.5 + 0.1 * (hash(j * 9 + c) - 0.5), S = 1.05 + 0.3 * hash(j + c * 3); if (r.front) put([r.x + s * (0.1 + 2.3 * (u + 0.5)), r.y + r.ridge - 0.06, r.z], S, { hop: 0 }); else { const e = c % 3 === 1 ? 0.62 : 0; put([r.x + s * (1.41 - e), r.y + r.ridge - 0.1 - e * 0.93 - 0.05 * Math.cos(u * PI), r.z + u * r.w * 0.95], S, { ry: -s * 0.9 + 0.8 * (hash(c + j) - 0.5), hop: 0, pose: c % 3 === 1 ? 0 : hash(c * 3 + j) < 0.5 ? 0 : 1 }); } } });
  POSTS.forEach((q, j) => put([q[0], q[1] + 2.93, q[2]], 1.05, { pose: j === 0 ? 2 : 0, hop: 0, lod: 1, coat: [1, 0, 3][j] })); put([BOX[0], 1.108, BOX[2]], 1.05, { pose: 0, hop: 0, lod: 1, coat: 2 }); put([1.72, 1.108 + 0.0, -3.1], 0.0001, { pose: 0 });
  put([LION[0], 0.004, LION[2]], 2.35, { pose: 4, coat: 6, lod: 1, hop: 0, ry: 0.2 }); put([TIGER[0], 0.004, TIGER[2]], 2.3, { pose: 0, coat: 7, lod: 1, hop: 0, ry: -0.25 });
  L = rows; all.set(n, L); return L; }; })();
const BIGCAT: CatAt[] = [{ p: [0, 0, 0], ry: 0.04, s: 1, pose: 0, coat: 0, seed: 11, lod: 0 }];
/** "Feed the cat." She didn't say which. look 0..1 turns every head to the camera (front rows first), rise 0..1 pops them up from front to back,
 * big 0..1 = the one behind the hill, mew 0..1 opens the mouths, bang 0..1 = knives and forks, shut 0..1 = all eyes closed */
export const CatSea: React.FC<{ t: number; n?: number; rise?: number; look?: number; big?: number; mew?: number; bang?: number; shut?: number; berg?: boolean }> = ({ t, n = 850, rise = 1, look = 0, big = 1, mew = 0, bang = 1, shut = 0, berg = true }) => {
  const list = seaCats(n), bz = -97, by = lerp(-30, -5.2, big) + 0.35 * Math.sin(t * 1.3);
  const grow = (i: number, c: CatAt) => { const d = clamp01((-1.5 - c.p[2]) / 74), q = clamp01((rise * 1.32 - d - 0.12 * hash(i * 3)) / 0.2); return rise >= 1 ? 1 : q <= 0 ? 0 : 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2; };
  return (
    <>
      <CatCrowd t={t} list={list} max={1600} look={look} mew={mew} bang={bang} shut={shut} grow={grow} />
      {big > 0.01 && <group position={[1.5, by, bz]} scale={84}><CatCrowd big t={t} list={BIGCAT} max={1} look={look} mew={mew} shut={shut} /></group>}
      {berg && <BergFar t={t} at={[laneX(-45) + 9, laneY(-45) - 0.6, -47]} s={7.5} />}
    </>
  );
};

/* ================================================================ Nan's front door, from the hall ================================================================ */
const hallG = mold((m) => {
  m.at(ID); const K = 12, P1 = "#5d7a5c", P2 = "#526d52", CR = "#cbb68e", WD = "#6b4228", X = 0.98, Z1 = 4.6;
  const wall = (x0: number, x1: number, y0: number, y1: number) => m.add(CUBE, tf([(x0 + x1) / 2, (y0 + y1) / 2, 0.06], [x1 - x0, y1 - y0, 0.12]), P1, K, 1); wall(-X, -0.5, 0, 2.75); wall(0.5, X, 0, 2.75); wall(-0.5, 0.5, 2.44, 2.75);
  for (const s of [-1, 1]) { for (let i = 0; i < 36; i++) m.add(CUBE, tf([s * X, 1.75, 0.18 + i * 0.125], [0.02, 1.95, 0.125]), i % 2 ? P1 : P2, K, i, i % 2 ? 1 : 1.12); m.add(CUBE, tf([s * (X - 0.005), 0.42, Z1 / 2 + 0.1], [0.03, 0.84, Z1]), CR, K, 2, 0.8); m.add(CUBE, tf([s * (X - 0.02), 0.86, Z1 / 2 + 0.1], [0.05, 0.05, Z1]), WD, K); m.add(CUBE, tf([s * (X - 0.02), 0.08, Z1 / 2 + 0.1], [0.05, 0.16, Z1]), WD, K); for (let i = 0; i < 30; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) m.add(SPECK, tf([s * (X - 0.012), 1.08 + j * 0.34, 0.24 + i * 0.125], [0.008, 0.032, 0.022]), CR, K, i, 0.9); }
  for (let i = 0; i < 9; i++) m.add(CUBE, tf([-0.88 + i * 0.22, 0.0, Z1 / 2], [0.214, 0.03, Z1]), WD, K, i * 3, 0.9 + 0.3 * hash(i)); m.add(CUBE, tf([0, 2.76, Z1 / 2], [2 * X, 0.04, Z1]), CR, K, 4, 0.6);
  m.add(bev(0.62, 0.02, 2.6, 0.01), tf([0, 0.02, 1.9]), "#a8443a", K, 5, 0.9); for (const s of [-1, 1]) m.add(CUBE, tf([s * 0.26, 0.032, 1.9], [0.03, 0.004, 2.5]), "#e0c060", K); for (let i = 0; i < 9; i++) m.add(CUBE, tf([0, 0.032, 0.8 + i * 0.28], [0.12, 0.004, 0.12], [0, PI / 4, 0]), "#e0c060", K);
  // frame, step and the coloured glass over the door
  for (const s of [-1, 1]) m.add(bev(0.09, 2.5, 0.17, 0.02), tf([s * 0.545, 1.22, 0.075]), CR, K); m.add(bev(1.18, 0.08, 0.17, 0.02), tf([0, 2.05, 0.075]), CR, K); m.add(bev(1.18, 0.09, 0.17, 0.02), tf([0, 2.46, 0.075]), CR, K); m.add(CUBE, tf([0, 0.018, 0.04], [1.0, 0.035, 0.22]), "#a89a8c", 5, 1);
  for (let i = 0; i < 5; i++) { m.add(CUBE, tf([-0.4 + i * 0.2, 2.25, 0.05], [0.175, 0.32, 0.01]), ["#ffb43c", "#58c08a", "#f06a5a", "#5aa8e8", "#ffb43c"][i], K, 3, 2.6); if (i) m.add(CUBE, tf([-0.5 + i * 0.2, 2.25, 0.055], [0.025, 0.36, 0.02]), "#3a3034", K); }
  // coats, the umbrella stand, photos, and a shoe rack with nothing on it but the marks where shoes used to be
  m.add(bev(0.03, 0.09, 1.0, 0.01), tf([-X + 0.03, 1.72, 1.15]), WD, K); [["#d8a02c", 0.8, 1.0], ["#8a6aa8", 1.12, 0.85], ["#b8433a", 1.46, 0.95]].forEach(([c, z, h], i) => { const L = h as number, Z = z as number, col = c as string; m.add(BEAD, tf([-X + 0.09, 1.72, Z], 0.026), "#e0c060", K, 0, 1.3); m.add(grid(12, 8, (u, v) => { const a = u * PI, w = 0.09 + 0.09 * v + 0.012 * Math.sin(a * 6) * v; return [-X + 0.02 + (0.05 + 0.09 * v ** 0.6) * Math.sin(a), 1.7 - L * v, Z - w * Math.cos(a)]; }), ID, col, K, i * 7, 0.9); m.add(grid(8, 6, (u, v) => { const a = u * TAU; return [-X + 0.14 + 0.03 * Math.cos(a) + 0.04 * v, 1.56 - 0.5 * L * v, Z + 0.12 + 0.035 * Math.sin(a) + 0.03 * v]; }), ID, col, K, i * 7 + 1, 0.75); });
  m.add(TUBE, tf([0.82, 0.24, 0.42], [0.1, 0.48, 0.1]), "#3a6fa0", K, 1); for (let i = 0; i < 3; i++) { const a = i * 2.1; m.bar([0.82 + 0.03 * Math.cos(a), 0.3, 0.42 + 0.03 * Math.sin(a)], [0.82 + 0.09 * Math.cos(a), 0.92, 0.42 + 0.09 * Math.sin(a)], 0.022, ["#d8453a", "#e8b83a", "#2f8a7a"][i], LOG, K); }
  for (const y of [0.16, 0.42]) { m.add(CUBE, tf([X - 0.14, y, 1.45], [0.24, 0.02, 1.0]), WD, K, 0, 1.25); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.add(new THREE.CircleGeometry(1, 12), tf([X - 0.15, y + 0.0115, 1.1 + i * 0.235 + s * 0.045], [0.034, 0.095, 1], [-PI / 2, 0, PI / 2]), "#d8c4a0", K, 0, 1.2); } for (const z of [0.96, 1.94]) m.add(CUBE, tf([X - 0.14, 0.28, z], [0.24, 0.56, 0.025]), WD, K);
  [[X - 0.02, 1.62, 0.85, 0.3, 0.38], [X - 0.02, 1.5, 1.35, 0.26, 0.26], [X - 0.02, 1.86, 1.4, 0.3, 0.22]].forEach(([x, y, z, w, h], i) => { m.add(CUBE, tf([x, y, z], [0.025, h, w]), "#c9a24a", K, i, 1.1); m.add(CUBE, tf([x - 0.014, y, z], [0.006, h * 0.8, w * 0.78]), ["#a8c8d8", "#e0c8a8", "#b8d0a0"][i], K, i, 1.1); m.add(ORB, tf([x - 0.018, y - h * 0.08, z], [0.004, h * 0.2, w * 0.2]), ["#e8822c", "#e8822c", "#d98aa0"][i], K, 0, 1.2); });
});
const doorG = mold((m) => {
  m.at(ID); const G = "#2f8a56", K = 12; m.add(bev(0.985, 1.99, 0.05, 0.012), tf([0.5, 1.0, 0]), G, 0); m.add(CUBE, tf([0.5, 1.0, 0.0262], [0.97, 1.97, 0.002]), G, K, 3, 0.9);
  for (const s of [-1, 1]) for (const [x, y, w, h] of [[0.27, 0.5, 0.33, 0.66], [0.73, 0.5, 0.33, 0.66], [0.27, 1.46, 0.33, 0.74], [0.73, 1.46, 0.33, 0.74]]) { const k = s > 0 ? K : 0; m.add(bev(w, h, 0.02, 0.008), tf([x, y, s * 0.03]), G, k, 1, 0.72); m.add(bev(w - 0.07, h - 0.07, 0.024, 0.01), tf([x, y, s * 0.032]), G, k, 2, 1.08); }
  for (const s of [-1, 1]) { const k = s > 0 ? K : 0, tn = s > 0 ? 1.2 : 1; m.add(ORB, tf([0.92, 0.96, s * 0.075], [0.036, 0.036, 0.03]), "#e8b84a", k, 0, tn); m.add(TUBE, tf([0.92, 0.96, s * 0.04], [0.03, 0.03, 0.03], [PI / 2, 0, 0]), "#c9952f", k, 0, tn); m.add(bev(0.3, 0.085, 0.02, 0.008), tf([0.5, 0.96, s * 0.034]), "#e8b84a", k, 0, tn); m.add(CUBE, tf([0.5, 0.96, s * 0.046], [0.22, 0.03, 0.006]), "#5a3a14", k); }
  for (const x of [0.27, 0.73]) for (const s of [-1, 1]) { const Z = s * 0.045; m.add(CUBE, tf([x, 1.46, Z], [0.24, 0.65, 0.004]), "#a8d0dc", 0); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; m.add(BEAD, tf([x + 0.062 * Math.sin(a), 1.58 + 0.062 * Math.cos(a), Z + s * 0.003], [0.02, 0.042, 0.003], [0, 0, -a]), i % 2 ? "#f2b02c" : "#f28a1e"); } m.add(BEAD, tf([x, 1.58, Z + s * 0.005], [0.034, 0.034, 0.003]), "#8a3a1a"); m.add(CUBE, tf([x, 1.34, Z + s * 0.003], [0.012, 0.36, 0.003]), "#2f7a3c"); for (const e of [-1, 1]) m.add(BEAD, tf([x + e * 0.045, 1.3 + e * 0.04, Z + s * 0.004], [0.045, 0.02, 0.003], [0, 0, e * 0.6]), "#3f9a4a"); m.add(CUBE, tf([x, 1.2, Z + s * 0.002], [0.24, 0.008, 0.004]), "#3a3034"); m.add(CUBE, tf([x, 1.72, Z + s * 0.002], [0.24, 0.008, 0.004]), "#3a3034"); }
  m.add(new THREE.TorusGeometry(0.06, 0.013, 8, 20), tf([0.5, 1.38, -0.05]), "#e8b84a"); m.add(BEAD, tf([0.5, 1.45, -0.05], 0.028), "#e8b84a"); for (let i = 0; i < 9; i++) m.add(BEAD, tf([0.9 - i * 0.012, 1.3 - 0.035 * Math.sin((i / 8) * PI) * 2 - i * 0.006, 0.05], 0.011), "#d8b050", K, 0, 1.2);
});
const matG = mold((m) => { m.at(ID); m.add(bev(0.86, 0.035, 0.44, 0.015), tf([0, 0.035, -0.26]), "#a8743c", 15, 1); for (const s of [-1, 1]) m.add(CUBE, tf([0, 0.054, -0.26 + s * 0.18], [0.78, 0.003, 0.02]), "#5a3420", 15, 2); const h = new THREE.Shape(); h.moveTo(0, -0.07); h.bezierCurveTo(-0.13, 0.02, -0.07, 0.11, 0, 0.045); h.bezierCurveTo(0.07, 0.11, 0.13, 0.02, 0, -0.07); m.add(new THREE.ShapeGeometry(h, 8), tf([0, 0.0545, -0.25], [1.25, 1.25, 1], [-PI / 2, 0, 0]), "#c03a34", 15, 3); });
const beamM = once(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uO: { value: 0 } }, vertexShader: "varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }", fragmentShader: "varying vec2 q; uniform float uO; void main(){ float a=smoothstep(0.0,0.12,q.x)*smoothstep(1.0,0.88,q.x)*pow(1.0-q.y,1.3); gl_FragColor=vec4(vec3(1.0,0.84,0.55)*a*uO,1.0); }" }));
const beamG = once(() => grid(1, 1, (u, v) => [lerp(-0.5, 0.5, u) * (1 + 0.55 * v) - 0.12 * v, 0.042, 0.1 + 2.5 * v]));
/** Nan's front door from inside the hall. open 0..1 (let it overshoot with a spring if you like). out = what waits in the lane; children = whoever is in the hall or on the mat */
export const Doorway: React.FC<{ t: number; open: number; children?: React.ReactNode; out?: React.ReactNode; wet?: number; knock?: number }> = ({ t, open, children, out, wet, knock = 0 }) => {
  const o = Math.max(0, open), gap = clamp01(o * 1.6); useLayoutEffect(() => { beamM().uniforms.uO.value = 0.34 * gap; });
  return (
    <Lane t={t} home wet={wet} inI={lerp(0.21, 0.4, clamp01(o))} at={[0, 0, -4.4]}>
      <Baked g={hallG} two cast={false} order={-4} /><Baked g={matG} cast={false} />
      <group position={[-0.5, 0.03, 0.075]} rotation={[0, -1.84 * o - 0.012 * knock * (0.5 + 0.5 * Math.sin(t * 90)), 0]}><Baked g={doorG} cast={false} /></group>
      <mesh geometry={beamG()} material={beamM()} renderOrder={20} frustumCulled={false} />
      <Puffs glow max={20} list={Array.from({ length: 16 }).map((_, i) => ({ p: [(hash(i * 3) - 0.5) * 1.3 + 0.06 * Math.sin(t * 0.6 + i), 0.3 + 1.7 * ((hash(i * 7) + t * 0.012) % 1), 0.3 + 1.7 * hash(i * 5)] as V3, s: 0.008 + 0.006 * hash(i), o: 0.6 * gap, c: "#ffe2a8" }))} />
      {out}{children}
    </Lane>
  );
};

/* ================================================================ above the clouds ================================================================ */
const cloudM = once(() => new THREE.ShaderMaterial({ uniforms: U, vertexShader: `${NOISE} varying vec3 vN,vP; varying float vF,vY; float s3(vec3 p){ return sin(p.x)*sin(p.y+1.3)*sin(p.z+2.1); }
  void main(){ vec4 c=instanceMatrix*vec4(position,1.0); float R=length(instanceMatrix[0].xyz); vec3 n=normalize(mat3(instanceMatrix)*normal), q=c.xyz*(2.6/R); float d=0.10*abs(s3(q*1.3+uT0()))+0.0; c.xyz+=n*R*(0.20*s3(q*1.1)+0.11*s3(q*2.7+2.0)+0.045*s3(q*6.1+4.0)); vN=n; vY=position.y; vP=(modelMatrix*c).xyz; vF=R; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0); }`.replace("float d=0.10*abs(s3(q*1.3+uT0()))+0.0; ", ""),
  fragmentShader: `${UNI} ${NOISE} varying vec3 vN,vP; varying float vF,vY; float f2(vec3 p){ return 0.5*(wn(p.xy+p.z*0.7)+wn(p.zy+p.x*0.8+4.0)); } float b3(vec3 p){ return (wn(p.xy+p.z)+wn(p.zy*1.1+p.x+4.0)+wn(p.xz+p.y*1.2+8.0))/3.0; }
  void main(){ vec3 V=normalize(cameraPosition-vP), L=normalize(vec3(-0.86,0.50,-0.06)); float s=2.4/vF; vec3 q=vP*s, e=vec3(0.22,0.0,0.0); float b0=b3(q); vec3 g=vec3(b3(q+e.xyy)-b0,b3(q+e.yxy)-b0,b3(q+e.yyx)-b0); vec3 q2=q*3.1; float d0=f2(q2); vec3 g2=vec3(f2(q2+e.xyy)-d0,f2(q2+e.yxy)-d0,f2(q2+e.yyx)-d0); vec3 N=normalize(normalize(vN)-g*1.15-g2*0.22); float nv=clamp(dot(N,V),0.0,1.0), l=clamp(dot(N,L)*0.60+0.44,0.0,1.0); l=l*l*(3.0-2.0*l); l*=0.55+0.45*smoothstep(-0.45,0.45,vY+0.4*(b0-0.5)); float dist=length(cameraPosition-vP), low=smoothstep(-3.6,-1.2,vP.y-dist*0.008);
    vec3 c=mix(vec3(0.55,0.57,0.68),vec3(0.97,0.88,0.74),l*(0.40+0.60*low)); c=mix(c,vec3(0.92,0.70,0.58),0.30*smoothstep(0.30,0.55,l)*(1.0-smoothstep(0.55,0.85,l))); c*=0.95+0.10*b0; c=mix(c,vec3(0.86,0.81,0.76),0.80*pow(1.0-nv,1.7)); vec3 sk=sky0(normalize(vec3(-V.x,0.03,-V.z))); c=mix(c,sk*0.96,1.0-exp(-pow(dist*0.0085,1.7)));
    gl_FragColor=vec4(c,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` }));
const icoG = [7, 4, 2].map((d) => { const g = lump(0, 0, d); return g; });
type Cl = { p: V3; s: V3; r: number };
const gapAt = (x: number, z: number) => Math.sin(x * 0.42 + 1.2) * Math.sin(z * 0.38 + 0.4) + 0.5 * Math.sin(x * 0.17 - z * 0.23 + 2);
const CLOUDS = once(() => { const L: Cl[] = []; let i = 0;
  for (let j = 0; j < 15; j++) { const a = (j / 15) * TAU + 0.2 * hash(j), r = 1.45 + 0.55 * hash(j + 4); L.push({ p: [r * Math.sin(a), -2.42 - 0.12 * hash(j * 3), r * Math.cos(a)], s: [0.62, 0.44, 0.6], r: j }); }
  for (let j = 0; j < 9; j++) { const a = (j / 9) * TAU + 0.3 * hash(j + 9), r = 0.55 + 0.35 * hash(j * 7); L.push({ p: [r * Math.sin(a), -2.62 - 0.1 * hash(j * 3), r * Math.cos(a)], s: [0.6, 0.46, 0.58], r: j + 20 }); }
  for (let ring0 = 2.7; ring0 < 74; ring0 *= 1.135) { const n = Math.round(Math.min(30, 13 + ring0 * 0.6)); for (let j = 0; j < n; j++) { i++; const h = (k: number) => hash(i * 4.3 + k), a = ((j + 0.7 * h(1)) / n) * TAU, r = ring0 * (0.94 + 0.16 * h(2)), x = r * Math.sin(a), z = r * Math.cos(a), s = (ring0 * TAU / n) * (0.50 + 0.24 * h(3)); if (r < 34 && r > 3.4 && gapAt(x, z) > 0.30) continue; const hump = 0.5 * s * h(4) + 0.10 * r * Math.max(0, Math.sin(a * 3 + r * 0.12)) * smooth((r - 9) / 20); L.push({ p: [x, -2.5 - 0.42 * s + hump * 0.8, z], s: [s, s * (0.62 + 0.24 * h(5)), s], r: h(6) * 6 }); } }
  for (let k = 0; k < 8; k++) { const a = PI + (k - 3.5) * 0.36 + 0.1 * hash(k), R = 24 + 22 * hash(k * 3 + 1), H = 5 + 7 * hash(k * 5 + 2); for (let j = 0; j < 13; j++) { const u = j / 12, w = (1 - u) ** 0.7; L.push({ p: [R * Math.sin(a) + (hash(k * 9 + j) - 0.5) * 9 * w, -3 + H * u * 1.05, R * Math.cos(a) + (hash(k * 7 + j * 3) - 0.5) * 5 * w], s: [2.0 + 2.1 * w * (0.6 + 0.6 * hash(j + k)), 1.8 + 1.4 * w, 2.0 + 1.6 * w], r: j }); } }
  return L; });
const villageG = mold((m) => {
  m.at(ID); const Y = -24; m.add(grid(40, 40, (u, v) => [lerp(-150, 150, u), Y - 0.02, lerp(80, -170, v)]), ID, "#7f9f4e", 13, 3.2);
  const road = (u: number): V3 => [-7 + 5 * Math.sin(u * 5) + 30 * (u - 0.5), Y + 0.02, 14 - 60 * u]; m.add(grid(1, 50, (u, v) => { const p = road(v); return [p[0] + (u - 0.5) * 0.55, p[1], p[2]]; }), ID, "#d8c4a0"); m.add(grid(1, 40, (u, v) => [10 - 26 * v + 2.4 * Math.sin(v * 9) + (u - 0.5) * 1.5, Y + 0.012, 18 - 52 * v]), ID, "#4f98c8", 0, 0, 1.1);
  for (let i = 0; i < 120; i++) { const u = hash(i * 3.1), p = road(u), s = i % 2 ? 1 : -1, x = p[0] + s * (0.75 + 3.4 * hash(i * 7.3) ** 2), z = p[2] + (hash(i * 2.7) - 0.5) * 2, k = 0.55 + 0.3 * hash(i); m.at(tf([x, Y, z], k, [0, hash(i * 5) * 3, 0])); m.add(CUBE, tf([0, 0.35, 0], [1.1, 0.7, 0.8]), WALLS[i % 10]); m.add(grid(1, 2, (a, b) => [(a - 0.5) * 1.3, 0.7 + 0.5 * (1 - Math.abs(b * 2 - 1)), (b - 0.5) * 1.1], true), ID, ROOFS[i % 5]); }
  for (let i = 0; i < 150; i++) { m.at(ID); const x = (hash(i * 4.1) - 0.5) * 70, z = 18 - 72 * hash(i * 6.7), s = 0.3 + 0.35 * hash(i); m.add(BEAD, tf([x, Y + s * 0.8, z], [s, s * 1.1, s]), ["#4f8a3c", "#5f9a4a", "#3f7a42"][i % 3]); }
  m.at(tf([-3, Y, -9], 1)); m.add(CUBE, tf([0, 0.6, 0], [1, 1.2, 1.9]), "#d2c4ae"); m.add(CONE, tf([0, 2.7, -1.1], [0.42, 1.9, 0.42]), "#7e8a9a"); m.add(CUBE, tf([0, 1, -1.1], [0.55, 2, 0.55]), "#d2c4ae");
});
const birdG = once(() => { const T = new Toy(), W = "#e8e0d0"; T.add(BEAD, tf([0, 0, 0], [0.045, 0.04, 0.1]), W); T.add(BEAD, tf([0, 0.028, 0.095], [0.032, 0.032, 0.036]), W); T.add(CONE, tf([0, 0.024, 0.14], [0.012, 0.035, 0.012], [PI / 2, 0, 0]), "#f2a03c"); T.add(CONE, tf([0, 0.0, -0.13], [0.05, 0.09, 0.012], [PI / 2, 0, 0]), "#8a94a8"); for (const s of [-1, 1]) { T.add(BEAD, tf([s * 0.022, 0.04, 0.113], 0.007), "#16121a"); const g = grid(5, 2, (u, v) => [s * (0.02 + 0.26 * u), 0.012, 0.055 - 0.13 * v * (1 - 0.45 * u) - 0.05 * u * u]), b = T.k.length; T.add(g, ID, "#ffffff"); for (let i = 0; i < g.attributes.uv.count; i++) { const u = g.attributes.uv.getX(i); T.k[b + i * 4 + 1] = 2 + 0.22 * u; if (u > 0.75) for (let c = 0; c < 3; c++) T.c[(b / 4 + i) * 3 + c] = 0.05; } } return T.geo(); });
const balloonG = mold((m) => { m.at(ID); for (let i = 0; i < 12; i++) m.add(grid(2, 14, (u, v) => { const a = ((i + u) / 12) * TAU, th = v * 2.75, r = Math.sin(th) * (1 + 0.03 * Math.sin(u * PI)); return [r * Math.sin(a), Math.cos(th) * 1.12 + (v > 0.8 ? -(v - 0.8) * 0.9 : 0), r * Math.cos(a)]; }, true), ID, ["#e8483c", "#e8e0d0", "#f2b03c"][i % 3]); m.add(bev(0.34, 0.24, 0.34, 0.03), tf([0, -1.78, 0]), "#a8743c"); for (const x of [-1, 1]) for (const z of [-1, 1]) m.bar([x * 0.15, -1.68, z * 0.15], [x * 0.36, -1.12, z * 0.3], 0.012, "#5a3420"); m.add(BEAD, tf([0.02, -1.58, 0], [0.09, 0.09, 0.09]), "#ffd23f"); });
const SKYDAY: Mood = { ...DAY, zen: "#1f6fd8", mid: "#6fb4f2", hor: "#dcecf2", fog: "#a8cdea", fd: 0.0125 };
/** What giant Pip sees. His head is at the origin, radius up to 1.2. k 0 = the clouds are still closed round him, 1 = pushed aside (spring it) */
export const CloudTop: React.FC<{ t: number; k?: number; children?: React.ReactNode }> = ({ t, k = 1, children }) => {
  const L = CLOUDS(), k1 = Math.max(0, k);
  const lay = (lod: number): Fill => (set) => { L.forEach((c, i) => { const r = Math.hypot(c.p[0], c.p[2]), l = r < 7 ? 0 : r < 22 ? 1 : 2; if (l !== lod) return; const near = Math.exp(-(((r - 1.6) / 1.5) ** 2)), q = 1 - 0.62 * near * (1 - k1), dr = r > 7 ? 0.05 * t : 0; set(tf([c.p[0] * q + dr, c.p[1] + 0.05 * Math.sin(t * 0.8 + i) * (r < 7 ? 1 : 0.3) + 0.28 * near * (k1 - 1), c.p[2] * q], c.s, [0, c.r + 0.02 * t, 0]), NOA, NOA); }); };
  const birds: { m: M4; a: number[] }[] = []; for (let i = 0; i < 11; i++) { const a = t * 0.55 + i * 0.57 + 0.2 * Math.sin(i * 5), r = 2.3 + 1.0 * hash(i), y = -1.3 + 1.6 * hash(i * 3) + 0.15 * Math.sin(t * 2 + i); birds.push({ m: tf([r * Math.sin(a), y, r * Math.cos(a)], 0.42, [0, a + PI / 2, -0.35]), a: [0, t * 17 + i * 2, 1, 0] }); }
  for (let i = 0; i < 13; i++) { const s = i ? (i % 2 ? 1 : -1) : 0, j = Math.ceil(i / 2); birds.push({ m: tf([-9 + t * 1.1 + s * j * 0.62 - 0 * j, 2.4 + 0.08 * Math.sin(t * 3 + i), -14 + j * 0.5], 2.2, [0, 2.4, 0]), a: [0, t * 7 + i * 0.6, 1, 0] }); }
  return (
    <>
      <Light t={t} m={SKYDAY} lit={0} size={4} at={[0, 0, 0]} />
      <Baked g={villageG} two cast={false} />
      {[0, 1, 2].map((l) => <Many key={l} g={icoG[l]} mat={cloudM()} max={900} cast={false} fill={lay(l)} />)}
      <Toys g={birdG()} max={24} fill={(set) => { for (const b of birds) set(b.m, b.a, NOA); }} />
      <group position={[-5.2, 1.6 + 0.12 * Math.sin(t * 0.7), -15]} rotation={[0, 0.3, 0.05 * Math.sin(t * 0.9)]}><Baked g={balloonG} two cast={false} /></group>
      <Puffs max={70} list={Array.from({ length: 60 }).map((_, i) => { const w = i < 22, a = i * 2.4 + 0.03 * t, r = w ? 1.6 + 0.6 * hash(i) : 3 + 11 * hash(i * 3), q = w ? lerp(0.45, 1, clamp01(k1)) : 1; return { p: [r * q * Math.sin(a), (w ? -2.42 : -2.2) + 0.2 * hash(i * 5), r * q * Math.cos(a)] as V3, s: w ? 0.55 : 1.1 + 1.4 * hash(i), o: w ? 0.45 : 0.42, c: "#f2eadd", r: i }; })} />
      {children}
    </>
  );
};

/* ================================================================ the roof goes ================================================================ */
const homeG = mold((m) => {
  const W0 = "#eadbbd", W = 4.7, D = 4, T0 = 2.55; m.at(ID);
  m.add(CUBE, tf([-1.45, T0 / 2, 2], [1.8, T0, D]), W0, 1, 3); m.add(CUBE, tf([1.45, T0 / 2, 2], [1.8, T0, D]), W0, 1, 4); m.add(CUBE, tf([0, T0 / 2 + 1, 2.06], [1.2, T0 - 2, D - 0.12]), W0, 1, 5); m.add(CUBE, tf([0, 1.1, 0.12], [1.12, 2.2, 0.05]), "#2f8a56", 9, 1); m.add(CUBE, tf([0, 2.545, 2], [W - 0.4, 0.06, D - 0.8]), "#5a3c28", 1, 3, 0.6); m.add(TUBE, tf([0, 3.42, 2], [1.0, 0.04, 1.0]), "#4a2e1e", 1, 3); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, r1 = 1.0 + 0.1 * hash(i), r0 = 0.62 + 0.25 * hash(i * 3); m.bar([r1 * Math.cos(a), 4.35 - Math.abs(r1 * Math.sin(a)), 2 + r1 * Math.sin(a)], [r0 * Math.cos(a + 0.1), 4.55 - 0.6 * Math.abs(r0 * Math.sin(a)) + 0.2 * hash(i + 2), 2 + r0 * Math.sin(a + 0.1)], 0.035, "#a8743c", LOG, 1); }
  windowAt(m, -1.45, 1.3, 0.8, 0.9, 0, 2, { lod: 0, trim: "#e8e0d0", shut: "#3f7d74", box: true }); windowAt(m, 1.45, 1.3, 0.8, 0.9, 0, 2, { lod: 0, trim: "#e8e0d0", shut: "#3f7d74", box: true });
  for (const s of [-1, 1]) { m.at(ID, tf([s * W / 2, 0, 2], 1, [0, s * PI / 2, 0])); for (const x of [-1, 1]) windowAt(m, x, 1.35, 0.7, 0.8, 0, 2, { lod: 0, trim: "#e8e0d0", box: true }); } m.at(ID);
  const R: RoofO = { L: W + 0.6, span: D, rise: 2.0, over: 0.4, sag: 0.14, nu: 26, nv: 18 }; roof(m, tf([0, T0, 2]), R, "#c4613b", 7, true, OAK); const gg = gable(R); for (const s of [-1, 1]) m.add(gg, tf([s * W / 2, T0, 2], 1, [0, s * PI / 2, 0]), W0, 1, 6);
  m.add(CUBE, tf([1.55, 4.5, 2.4], [0.56, 1.7, 0.56]), "#a98873", 5, 4); m.add(bev(0.72, 0.12, 0.72, 0.03), tf([1.55, 5.36, 2.4]), STONE); for (const s of [-1, 1]) m.add(TUBE, tf([1.55 + s * 0.14, 5.52, 2.4], [0.08, 0.26, 0.08]), TERRA);
  // back garden: lawn, washing line, greenhouse, beds
  m.add(grid(1, 1, (u, v) => [lerp(-4.2, 4.2, u), 0.012, lerp(11, 4, v)]), ID, "#6fa045", 3); m.bar([-3.4, 0, 6], [-3.4, 1.5, 6], 0.035, OAK); m.bar([3.2, 0, 7.2], [3.2, 1.5, 7.2], 0.035, OAK); m.bar([-3.4, 1.46, 6], [3.2, 1.46, 7.2], 0.008, "#e8e0d0"); ["#e8e0d0", "#e87a90", "#6a9ad0", "#f2c14a", "#e8e0d0"].forEach((c, i) => { const u = 0.14 + i * 0.17, x = lerp(-3.4, 3.2, u), z = lerp(6, 7.2, u); m.add(grid(4, 4, (a, b) => [(a - 0.5) * 0.62, -0.7 * b, 0.03 * Math.sin(a * 9)], false, (a, b) => [a, b]), tf([x, 1.45, z], 1, [0, -0.18, 0]), c, 11); });
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, x = s * (3.0 + 1.1 * hash(i * 3)), z = 0.3 + 9 * hash(i * 5); m.add(BUSH[i % 3], tf([x, 0.22, z], [0.3, 0.26, 0.3]), "#5b9446", 7); for (let j = 0; j < 3; j++) m.add(BEAD, tf([x + 0.2 * (hash(i + j) - 0.5), 0.44, z + 0.25 * (hash(i * 2 + j) - 0.5)], 0.05), FLOWERS[(i + j) % 5]); }
  for (const s of [-1, 1]) { house(m, { x: s * 7.2, z: 1.2, y: -0.05, ry: 0, w: 3.6, d: 3, fl: 2, rise: 1.5, wall: WALLS[s > 0 ? 4 : 1], roof: ROOFS[s > 0 ? 1 : 3], shut: SHUT[s > 0 ? 2 : 5], seed: 200 + s, lod: 1, lights: 0 }); m.at(ID); for (let i = 0; i < 4; i++) tree(m, s * (5.2 + 4 * hash(i + s)), 0, 5 + 2.2 * i, 1.2, i + 20, false, true); m.at(ID); }
});
const homeCast = mold((m) => house(m, { x: 0, z: 0, w: 4.7, d: 4, fl: 1, rise: 2.6, wall: "#000", roof: "#000", seed: 5, lod: 2 }));
const tileG = once(() => { const T = new Toy(); T.add(grid(4, 2, (u, v) => { const a = (u - 0.5) * 2.2; return [0.09 * Math.sin(a), 0.058 * Math.cos(a) - 0.034, (v - 0.5) * 0.26]; }), ID, "#ffffff", [1, 0, 0.1, 0]); return T.geo(); });
const lathG = once(() => new Toy().add(bev(0.05, 0.03, 0.8, 0.008), ID, "#ffffff", [1, 0, 0, 0]).geo());
const aerialG = once(() => { const T = new Toy(), M = "#c8ccd4", k: Kk = [0, 0, 0.8, 0]; T.bar([0, -0.4, 0], [0, 0.5, 0], 0.016, M, k); T.bar([0, 0.42, -0.4], [0, 0.42, 0.4], 0.012, M, k); for (let i = 0; i < 6; i++) T.bar([-0.24 + 0.02 * i, 0.42, -0.36 + i * 0.14], [0.24 - 0.02 * i, 0.42, -0.36 + i * 0.14], 0.009, M, k); return T.geo(); });
/** where he comes out: the middle of the ridge. The column x = z = 0 is his */
export const ROOF_HOLE: V3 = [0, 4.62, 0];
/** Nan's cottage from outside as something round comes up through it. a = seconds since the burst; from -0.3 the roof bulges. He rises on x = z = 0 */
export const RoofTop: React.FC<{ t: number; a: number; r?: number; children?: React.ReactNode }> = ({ t, a, r = 1.0, children }) => {
  const camera = useThree((q) => q.camera), g = 9, w = a > 0 ? r * Math.min(1.12, spring01(a, 2.6, 0.5) * 1 + 0.25) : a > -0.3 ? -0.55 * smooth((a + 0.3) / 0.3) ** 2 : 0;
  useLayoutEffect(() => { U.uHole.value.set(0, 0, 0, w); return () => { U.uHole.value.set(0, 0, 0, 0); }; }, [w]);
  const fly = (i: number, sp: number, up: number, rad: number, kr = 0.03): M4 | null => { if (a <= 0) return null; const h = (k: number) => hash(i * 6.1 + k), th = h(1) * TAU, v = sp * (0.5 + 0.8 * h(2)), vy = up * (0.45 + 0.85 * h(3)), x0 = rad * Math.cos(th), z0 = rad * Math.sin(th), y0 = 4.4 - 0.35 * Math.abs(z0), T = (vy + Math.sqrt(vy * vy + 2 * g * (y0 - 0.05))) / g, b = Math.min(a, T), y = y0 + vy * b - 0.5 * g * b * b; const spin = Math.min(a, T) * (4 + 9 * h(4)); const P: V3 = [x0 + v * Math.cos(th) * b, Math.max(kr, y), z0 + v * Math.sin(th) * b], c = smooth((camera.position.distanceTo(v3(P)) - 1.1) / 0.9); return c <= 0 ? null : tf(P, c, [spin * (h(5) - 0.3), h(6) * 6 + spin * 0.4, spin * (h(7) - 0.5)]); };
  return (
    <>
      <group position={[0, 0, -2]}><Lane t={t} home at={[0, 1, 1]} shadow={7}><Baked g={homeG} two cast={false} order={-2} /><mesh geometry={homeCast()} material={GHOST} castShadow frustumCulled={false} /></Lane></group>
      <Toys order={-3} g={tileG()} max={150} fill={(set) => { for (let i = 0; i < 150; i++) { const m = fly(i, 3.6, 7.5, 0.35 + 0.6 * hash(i * 3)); if (m) set(m, NOA, rgb(ROOFS[i % 5])); } }} />
      <Toys g={lathG()} max={30} fill={(set) => { for (let i = 0; i < 30; i++) { const m = fly(i + 300, 3, 6.5, 0.5); if (m) set(m, NOA, rgb(i % 2 ? "#a8743c" : "#8a5a3c")); } }} />
      <Toys g={aerialG()} max={1} fill={(set) => { const b = Math.max(0, a), y = 4.95 + 6.2 * b - 0.5 * g * b * b; set(tf([-0.75 - 2.1 * b, Math.max(0.3, y), 0.1 + 1.2 * b], 1, [b * 3, b * 5, b * 2.4 + (a < 0 && a > -0.3 ? 0.1 * Math.sin(t * 60) : 0)]), NOA, NOA); }} />
      <Toys g={birdG()} max={5} fill={(set) => { for (let i = 0; i < 5; i++) { const b = Math.max(0, a + 0.12), x = -1.6 + i * 0.55 + (i > 1 ? 0.7 : 0), sd = x < 0 ? -1 : 1; set(tf([x + sd * 2.6 * b * (0.7 + 0.4 * hash(i)), 4.74 + (b > 0 ? 2.4 * b + 0.5 * b * b : 0), 0.05 - (1.5 + hash(i * 3)) * b], 1.15, [-0.3 * clamp01(b * 5), b > 0 ? PI + sd * -0.9 : (i - 2) * 0.4, 0]), [0, t * 26 + i * 2, b > 0 ? 1 : 0.12, 0], NOA); } }} />
      {a > 0 && a < 1.6 && <Puffs max={40} list={Array.from({ length: 30 }).map((_, i) => { const u = clamp01(a / (0.9 + 0.7 * hash(i))), th = i * 2.4, R = 0.7 + 2.4 * (1 - (1 - u) ** 2) * (0.5 + 0.6 * hash(i * 3)); return { p: [R * Math.cos(th), 4.3 + 1.3 * u * hash(i * 7) - 0.35 * R * Math.abs(Math.sin(th)), R * Math.sin(th)] as V3, s: 0.3 + 0.9 * u, o: 0.5 * (1 - u) ** 1.4, c: i % 3 ? "#d9a377" : "#c08a63", r: i }; })} />}
      {children}
    </>
  );
};

/* ================================================================ Nan's front door, from her garden (Lemon is dragged out of it) ================================================================ */
const frontG = mold((m) => {
  const W0 = "#eadbbd", T = "#e8e0d0"; m.at(ID);
  for (const s of [-1, 1]) { m.add(CUBE, tf([s * 1.65, 1.6, -0.1], [2.3, 3.2, 0.2]), W0, 1, 3 + s); m.add(bev(2.06, 0.34, 0.12, 0.03), tf([s * 1.66, 0.15, 0.03]), STONE, 5, 3 + s); m.add(bev(0.12, 2.08, 0.2, 0.02), tf([s * 0.555, 1.02, 0.0]), T); }
  m.add(CUBE, tf([0, 2.62, -0.1], [1.0, 1.16, 0.2]), W0, 1, 5); m.add(bev(1.24, 0.12, 0.2, 0.02), tf([0, 2.06, 0]), T); m.add(bev(1.34, 0.1, 0.52, 0.03), tf([0, 0.02, 0.2]), STONE, 5, 2);
  for (const s of [-1, 1]) windowAt(m, s * 1.66, 1.42, 0.62, 0.86, 0, 2, { lod: 0, trim: T, shut: "#3f7d74", box: true });
  // the little porch, its brackets, a lantern
  roof(m, tf([0, 2.34, 0.16]), { L: 1.8, span: 0.8, rise: 0.46, over: 0.12, sag: 0.03, nu: 12, nv: 7 }, "#c4613b", 7, true, OAK); for (const s of [-1, 1]) { m.bar([s * 0.74, 1.82, 0.03], [s * 0.74, 2.3, 0.42], 0.032, OAK); m.bar([s * 0.74, 2.3, 0.0], [s * 0.74, 2.3, 0.5], 0.032, OAK); }
  // roses climbing up both sides
  for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const u = i / 14, x = s * (0.86 + 0.09 * Math.sin(u * 9 + s) + 0.05 * hash(i)), y = 0.2 + 1.9 * u; m.add(BUSHLET[i % 3], tf([x, y, 0.09], [0.13, 0.13, 0.09]), ["#5b9446", "#4f8a4c", "#77a848"][i % 3], 7, 0, 0.9); for (let j = 0; j < 3; j++) m.add(BEAD, tf([x + 0.2 * (hash(i * 3 + j) - 0.5), y + 0.2 * (hash(i * 5 + j) - 0.5), 0.17 + 0.03 * hash(j + i)], 0.034 + 0.014 * hash(i + j * 3)), ["#e8485a", "#f07a8a", "#e8c8c0"][(i + j) % 3], 0, 0, 0.9 + 0.25 * hash(i + j)); }
  // path, lawn, beds
  m.add(grid(1, 1, (u, v) => [lerp(-0.62, 0.62, u), 0.024, lerp(8, 0.4, v)]), ID, "#c9a184", 5, 9); m.add(grid(1, 1, (u, v) => [lerp(-12, 12, u), 0.004, lerp(12, -8, v)]), ID, "#7f9f4e", 3);
  for (const s of [-1, 1]) for (let i = 0; i < 30; i++) { const x = s * (0.8 + 1.9 * hash(i * 2 + s)), z = 0.24 + 0.5 * hash(i * 3 + 5), h = 0.14 + 0.24 * hash(i); tuft(m, [x, h * 0.5, z], 0.1, 7, i, 0.13); m.add(BEAD, tf([x, 0.06 + h, z], 0.042), FLOWERS[i % 5]); m.add(SPECK, tf([x, 0.075 + h, z + 0.03], 0.024), "#f2b03c"); }
  for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const z = 1.0 + 0.3 * i, x = s * (0.74 + 0.05 * hash(i)); m.add(bev(0.16, 0.12, 0.27, 0.03), tf([x, 0.03, z], 1, [0, 0.1 * (hash(i) - 0.5), 0]), "#b9a994", 5, i); if (i % 3 === 0) { tuft(m, [x + s * 0.2, 0.06, z], 0.09, 7, i + 40, 0.12); m.add(BEAD, tf([x + s * 0.2, 0.2, z], 0.04), FLOWERS[(i + 2) % 5]); } }
  // the far end of the hall: the kitchen, bright
  m.add(CUBE, tf([0, 1.4, -4.66], [2, 2.8, 0.1]), "#8a7a58", 12, 1, 0.8); m.add(CUBE, tf([0.12, 0.98, -4.6], [0.8, 1.96, 0.02]), "#ffd9a0", 12, 2, 2.2);
});
/** her front door from the garden path, facing +z: door hole x -0.5..0.5, y 0.03..2.0 at z = 0, the hall behind it, path along +z. Camera about [0, 1.3, 4.3] */
export const FrontDoor: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => (
  <>
    <Light t={t} m={DAY} lit={0} size={3.2} at={[0, 0.8, 1.0]} inI={0.3} />
    <Baked g={frontG} two /><group rotation={[0, PI, 0]}><Baked g={hallG} two cast={false} order={-4} /><group position={[-0.5, 0.03, 0.075]} rotation={[0, -1.72 - 0.03 * Math.sin(t * 31), 0]}><Baked g={doorG} cast={false} /></group></group>
    <Puffs glow max={16} list={Array.from({ length: 14 }).map((_, i) => ({ p: [(hash(i * 3) - 0.5) * 2 + 0.2 * Math.sin(t * 0.7 + i), 0.4 + 1.8 * hash(i * 5) + 0.1 * Math.sin(t + i * 2), 0.6 + 1.8 * hash(i * 7)] as V3, s: 0.014 + 0.01 * hash(i), o: 0.7, c: "#ffe9b0" }))} />
    {children}
  </>
);
export { Puffs as AirPuffs };
export const LAMPPOST: V3 = POSTS[1];

/* the balloon town (src/ball) is built with the same tools */
export { mold, house, tree, tuft, lampPost, grid, bev, tf, Baked, Many, Toys, Toy, Light, SKYDAY, DAY, NOA, rgb, CLOUDS, cloudM, icoG, birdG, villageG, once, CUBE, LOG, TUBE, ORB, BEAD, CONE, BUSH, BUSHLET, FLOWERS, WALLS, ROOFS, SHUT, OAK, STONE };
export type { Mood, Fill, M4 };
