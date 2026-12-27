/* The town where everybody has a number of words left: Pip's shower, his room, the street, the grand piano, and Nan's porch high over the wet roofs.
 * Everything that never moves is one baked mesh per set; whatever moves is instanced or moved in a shader. Nothing keeps state, every picture is a function of t.
 * Wet ground is a real mirror: the set is drawn once more, small, from under the street. */
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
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
const hexmix = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k)).getHexString();

/* ---------------- geometry pieces ---------------- */
const CUBE = new THREE.BoxGeometry(1, 1, 1), LOG = new THREE.CylinderGeometry(1, 1, 1, 6), TUBE = new THREE.CylinderGeometry(1, 1, 1, 14), TEN = new THREE.CylinderGeometry(1, 1, 1, 10), ORB = new THREE.SphereGeometry(1, 14, 9), BALL = new THREE.SphereGeometry(1, 28, 18), BEAD = new THREE.IcosahedronGeometry(1, 1), CONE = new THREE.ConeGeometry(1, 1, 8), QUAD = new THREE.PlaneGeometry(1, 1), RING = new THREE.TorusGeometry(1, 0.1, 6, 28), SUD = new THREE.SphereGeometry(1, 10, 7);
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
const U = { uT: { value: 0 }, uLit: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 }, uMir: { value: 0 }, uZen: col3(), uMid: col3(), uHor: col3(), uGlow: col3(), uRim: col3(), uSun: { value: new THREE.Vector3(0, 0.1, -1) }, uCover: { value: 0 }, uStars: { value: 0 }, uCloudA: col3(), uCloudB: col3(), uIn: { value: 1 }, uWin: { value: 1 }, tM: { value: null as THREE.Texture | null }, uTM: { value: new THREE.Matrix4() } };
const NOISE = `
float wh(vec2 p){ p=fract(p*vec2(0.1031,0.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float wn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y); }`;
const UNI = `uniform float uT,uLit,uWet,uRain,uMir,uCover,uStars,uIn,uWin; uniform vec3 uZen,uMid,uHor,uGlow,uRim,uSun,uCloudA,uCloudB; uniform sampler2D tM; uniform mat4 uTM;
vec3 sky0(vec3 d){ float e=d.y; vec3 c=mix(uHor,uMid,smoothstep(-0.02,0.22,e)); c=mix(c,uZen,smoothstep(0.12,0.75,e)); float s=max(dot(d,normalize(uSun)),0.0); return c+uGlow*(0.55*pow(s,5.0)*smoothstep(0.55,-0.05,e)+0.5*pow(s,60.0)); }`;
const VHEAD = `#include <common>
attribute vec3 aC; attribute vec4 aK; varying vec3 vC; varying vec4 vK; varying vec3 vWp,vWn; varying vec4 vR; ${UNI}`;
const VBODY = `#include <begin_vertex>
vC=aC; vK=aK; if(aK.x>10.5&&aK.x<11.5){ float w=aK.z; transformed+=vec3(0.03*sin(uT*2.3+position.x*4.0),0.0,0.07*sin(uT*2.9+position.x*5.0+position.y*3.0))*w; }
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
      else if(K==12.0){ E=C*uIn*(0.72+0.5*wn(q*1.7+sd)); C*=0.25; }
      diffuseColor.rgb*=C;`).replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=E;").replace("#include <opaque_fragment>", `
      vec3 Vw=normalize(cameraPosition-vWp); vec3 Nw=normalize(vWn)*(gl_FrontFacing?1.0:-1.0); float nv=clamp(dot(Nw,Vw),0.0,1.0), fr=pow(1.0-nv,4.0); vec3 Rf=reflect(-Vw,Nw); Rf.y=abs(Rf.y);
      if(K!=4.0&&K!=8.0&&K!=12.0){ outgoingLight+=sky0(Rf)*(fr*0.10+gl*(0.05+0.55*fr)+uWet*clamp(Nw.y,0.0,1.0)*(0.05+0.45*fr)); outgoingLight+=uRim*pow(1.0-nv,2.6)*(0.45+0.55*Nw.y); }
      #include <opaque_fragment>`);
  };
  return m;
});
const inside = once(() => { const m = paint().clone(); m.onBeforeCompile = paint().onBeforeCompile; m.side = THREE.DoubleSide; return m; });
/** puddles, grout and cobbles. aK.x: 0 water level, 1 stone, 2 stone lit by the sky only (no mirror), 3 water that only mirrors the sky */
const ground = once(() => {
  const m = new THREE.MeshLambertMaterial({ color: "#ffffff" });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace("#include <common>", VHEAD).replace("#include <begin_vertex>", `#include <begin_vertex>
      vC=aC; vK=aK; transformed.y-=aK.w*uWet; vWp=(modelMatrix*vec4(transformed,1.0)).xyz; vWn=normalize(mat3(modelMatrix)*normal); vR=uTM*vec4(vWp,1.0);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `${FHEAD}
      vec2 rip(vec2 p,float sc,float sd){ vec2 g=p*sc, id=floor(g), f=fract(g)-0.5; float h=wh(id+sd), q=uT*(1.1+0.6*h)+h*9.0, c=floor(q), ph=fract(q); vec2 o=(vec2(wh(id+c+3.0),wh(id-c+9.0))-0.5)*0.42; vec2 d=f-o; float l=length(d)+1e-4, r=ph*0.30; return d/l*sin((l-r)*58.0)*exp(-abs(l-r)*24.0)*(1.0-ph)*(1.0-ph)*step(l,0.29); }`).replace("#include <color_fragment>", `
      float st=step(0.5,vK.x)*step(vK.x,2.5), painted=vK.y; vec3 C=vC;
      { vec2 b=vWp.xz/vec2(0.2,0.15); b.y+=0.8*cos(vWp.x*2.327); float r=floor(b.y); b.x+=0.5*mod(r,2.0); vec2 f=abs(fract(b)-0.5), w=fwidth(b); float g=max(smoothstep(0.40-w.x,0.49,f.x),smoothstep(0.38-w.y,0.49,f.y)); float n=wh(floor(b)+0.5); C*=mix(1.0,(0.78+0.4*n)*(1.0-0.5*g),painted*(1.0-st)*clamp(1.4-max(w.x,w.y)*1.5,0.0,1.0)); }
      C*=0.88+0.24*wn(vWp.xz*11.0); C*=mix(1.0,0.46,uWet); diffuseColor.rgb*=C;`).replace("#include <opaque_fragment>", `
      if(uWet>0.001){ vec3 Vw=normalize(cameraPosition-vWp), Nw=normalize(vWn); float sky=step(1.5,vK.x); vec2 d=vec2(0.0); float far=length(cameraPosition-vWp);
        if(st<0.5){ d=(rip(vWp.xz,2.6,1.0)+rip(vWp.xz+7.3,3.7,5.0))*uRain*smoothstep(26.0,5.0,far); d+=0.10*(vec2(wn(vWp.xz*7.0+uT*0.8),wn(vWp.zx*7.0-uT*0.7))-0.5)*(0.35+uRain); } else d=Nw.xz*0.9+0.25*(vec2(wn(vWp.xz*60.0),wn(vWp.zx*60.0+9.0))-0.5);
        float nv=max(dot(Nw,Vw),0.03), F=mix(st>0.5?0.05:0.10,1.0,pow(1.0-nv,st>0.5?2.6:2.2));
        vec3 rf; if(sky>0.5||uMir<0.5){ vec3 R=reflect(-Vw,normalize(vec3(d.x*0.35,1.0,d.y*0.35))); R.y=abs(R.y)+0.02; rf=sky0(R)*0.62; for(int i=0;i<2;i++){ vec3 L=normalize(vec3(i==0?0.68:-0.68,1.03,3.2)-vWp); vec3 Rs=normalize(R*vec3(1.0,0.55,1.0)), Ls=normalize(L*vec3(1.0,0.55,1.0)); rf+=vec3(1.0,0.50,0.16)*2.2*uLit*pow(max(dot(Rs,Ls),0.0),70.0); } }
        else { vec2 uv=vR.xy/vR.w; vec2 o=vec2(d.x,-abs(d.y))*vec2(0.05,0.16)*2.4/(1.0+vR.w*0.55); if(st<0.5){ uv+=vec2(o.x,d.y*0.10*2.4/(1.0+vR.w*0.55)); rf=0.7*textureLod(tM,uv,0.6).rgb+0.3*textureLod(tM,uv+vec2(0.0,0.012),2.0).rgb; } else { uv+=o; rf=(textureLod(tM,uv,2.6).rgb+textureLod(tM,uv+vec2(0.0,0.03),3.2).rgb+textureLod(tM,uv-vec2(0.0,0.03),3.2).rgb)*0.36; } }
        if(sky>0.5&&vWp.z>40.0){ float zz=(vWp.z-62.0)/5.0, i=floor(zz+0.5), px=(vK.y*2.0-1.0)*1.9-(mod(i,2.0)<0.5?-1.5:1.5), pz=(zz-i)*5.0; float w=0.75+0.5*wn(vWp.xz*vec2(2.0,5.0)); rf=rf*0.6+vec3(1.0,0.42,0.10)*3.4*uLit*w*exp(-px*px*0.55-pz*pz*0.16); F=max(F,0.55); }
        rf=min(rf,vec3(3.2)); outgoingLight=outgoingLight*(1.0-F*uWet*(st>0.5?0.45:0.85))+rf*F*uWet*(st>0.5?1.05:0.96); }
      #include <opaque_fragment>`);
  };
  return m;
});

/* ---------------- the mirror under the street ---------------- */
const MIRROR = { w: 432, h: 768 };
const rt = once(() => { const r = new THREE.WebGLRenderTarget(MIRROR.w, MIRROR.h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); return r; });
const vcam = new THREE.PerspectiveCamera();
const reflectAt = (h: number) => (gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => {
  if (camera === vcam || !(camera as THREE.PerspectiveCamera).isPerspectiveCamera) return;
  const n = new THREE.Vector3(0, 1, 0), p0 = new THREE.Vector3(0, h, 0), cp = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld), rot = new THREE.Matrix4().extractRotation(camera.matrixWorld);
  if (cp.y <= h) return;
  const view = p0.clone().sub(cp).reflect(n).negate().add(p0), look = new THREE.Vector3(0, 0, -1).applyMatrix4(rot).add(cp), tg = p0.clone().sub(look).reflect(n).negate().add(p0);
  vcam.position.copy(view); vcam.up.set(0, 1, 0).applyMatrix4(rot).reflect(n); vcam.lookAt(tg); vcam.near = (camera as THREE.PerspectiveCamera).near; vcam.far = (camera as THREE.PerspectiveCamera).far; vcam.updateMatrixWorld(); vcam.projectionMatrix.copy(camera.projectionMatrix);
  U.uTM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
  const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, p0).applyMatrix4(vcam.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = vcam.projectionMatrix, q = new THREE.Vector4((Math.sign(c.x) + P.elements[8]) / P.elements[0], (Math.sign(c.y) + P.elements[9]) / P.elements[5], -1, (1 + P.elements[10]) / P.elements[14]);
  c.multiplyScalar(2 / c.dot(q)); P.elements[2] = c.x; P.elements[6] = c.y; P.elements[10] = c.z + 1; P.elements[14] = c.w;
  const hid: THREE.Object3D[] = []; scene.traverseVisible((o) => { if (o.userData.noMirror) hid.push(o); }); hid.forEach((o) => { o.visible = false; });
  const old = gl.getRenderTarget(), sh = gl.shadowMap.autoUpdate, ac = gl.autoClear; gl.shadowMap.autoUpdate = false; gl.autoClear = true; U.tM.value = null;
  gl.setRenderTarget(rt()); gl.state.buffers.depth.setMask(true); gl.clear(); gl.render(scene, vcam); gl.setRenderTarget(old);
  gl.shadowMap.autoUpdate = sh; gl.autoClear = ac; hid.forEach((o) => { o.visible = true; }); U.tM.value = rt().texture;
};
const Ground: React.FC<{ g: () => THREE.BufferGeometry; y?: number; mirror?: boolean }> = ({ g, y = 0, mirror }) => {
  const ref = useRef<THREE.Mesh>(null);
  useLayoutEffect(() => { ref.current!.onBeforeRender = mirror ? (reflectAt(y) as never) : () => {}; });
  return <mesh ref={ref} geometry={g()} material={ground()} receiveShadow frustumCulled={false} userData={{ noMirror: true }} renderOrder={-5} />;
};

/* ---------------- light and sky ---------------- */
type Mood = { zen: string; mid: string; hor: string; glow: string; sun: V3; cover: number; stars: number; ca: string; cb: string; key: V3; col: string; kI: number; sky: string; gnd: string; hI: number; env: number; fog: string; fd: number; rim: string };
const DAY: Mood = { zen: "#2f7fdc", mid: "#7fbcf0", hor: "#d5ebf5", glow: "#ffe6b0", sun: [-0.7, 0.4, -0.6], cover: 0.0, stars: 0, ca: "#fff3df", cb: "#a9c2e0", key: [-0.62, 0.85, 0.62], col: "#ffdfae", kI: 2.7, sky: "#c4dcff", gnd: "#c4966a", hI: 0.95, env: 0.5, fog: "#cfe2ea", fd: 0.012, rim: "#3a3226" };
const WETDAY: Mood = { zen: "#5d7494", mid: "#8fa3b8", hor: "#c3cdd4", glow: "#ffe0b8", sun: [0.3, 0.2, -0.9], cover: 1, stars: 0, ca: "#b4bfcc", cb: "#64748a", key: [0.3, 0.9, -0.35], col: "#dbe6f4", kI: 1.2, sky: "#bccde2", gnd: "#7d746e", hI: 1.35, env: 0.5, fog: "#a4b3c2", fd: 0.03, rim: "#334050" };
const DUSK: Mood = { zen: "#0c1a50", mid: "#30509c", hor: "#f0a274", glow: "#ff8a3c", sun: [0.16, 0.02, -0.98], cover: 0.0, stars: 0.8, ca: "#ff9a74", cb: "#2e3a7a", key: [0.5, 0.78, -0.55], col: "#b2beff", kI: 1.5, sky: "#aab2ee", gnd: "#75564f", hI: 1.2, env: 0.42, fog: "#6b5a96", fd: 0.017, rim: "#28306a" };
const WETDUSK: Mood = { zen: "#152a5e", mid: "#34508c", hor: "#8790bb", glow: "#e8a070", sun: [0.16, 0.05, -0.98], cover: 0.9, stars: 0, ca: "#8f96c0", cb: "#27386a", key: [0.42, 0.82, -0.5], col: "#b4c6ff", kI: 1.35, sky: "#a2b2ea", gnd: "#5c5458", hI: 1.05, env: 0.42, fog: "#4a6096", fd: 0.028, rim: "#22406e" };
const mood = (a: Mood, b: Mood, k: number): Mood => { if (k <= 0) return a; if (k >= 1) return b; const o = {} as Record<string, unknown>; for (const n of Object.keys(a) as (keyof Mood)[]) { const x = a[n], y = b[n]; o[n] = typeof x === "number" ? lerp(x, y as number, k) : typeof x === "string" ? hexmix(x, y as string, k) : lerpV(x as V3, y as V3, k); } return o as Mood; };
const DOME = new THREE.SphereGeometry(10, 24, 16);
const skyMat = once(() => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
  vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0); p.z=p.w*0.99999; gl_Position=p; }`,
  fragmentShader: `${UNI} ${NOISE} varying vec3 vD; float fb(vec2 p){ return 0.5*wn(p)+0.27*wn(p*2.1+3.0)+0.15*wn(p*4.3+9.0)+0.08*wn(p*8.9); }
    void main(){ vec3 d=normalize(vD); vec3 c=sky0(d); float e=d.y, star=0.0, ca=0.0; vec2 q=vec2(degrees(atan(d.x,-d.z)),degrees(asin(clamp(e,-1.0,1.0))));
      if(uStars>0.0&&e>0.1){ vec2 g=q*0.75, id=floor(g), f=fract(g)-0.5; float h=wh(id+3.0); vec2 o=vec2(wh(id+11.0),wh(id+23.0))-0.5; star=step(0.6,h)*smoothstep(0.03+0.10*h*h*h,0.0,length(f-o*0.7))*(0.75+0.45*sin(uT*2.6+h*90.0))*smoothstep(0.12,0.4,e)*uStars*1.7; }
      if(e>-0.05){ vec2 u=vec2(d.x,d.z)/(e+0.22)*2.1+vec2(uT*0.008,0.0); u.y*=1.7; float n=fb(u+0.6*wn(u*0.7)), l=fb(u+0.6*wn(u*0.7)+normalize(uSun.xz+1e-3)*0.22); float a=smoothstep(mix(0.55,0.18,uCover),mix(0.74,0.52,uCover),n)*smoothstep(-0.02,0.12,e); float s=clamp(0.5+(n-l)*3.4,0.0,1.0); vec3 cc=mix(uCloudB,uCloudA,s*(1.0-0.55*smoothstep(0.1,0.9,e)*uStars)); c=mix(c,mix(cc,c,0.12),a*0.92); ca=a; } c+=vec3(0.95,0.95,1.15)*star*(1.0-ca)*(1.0-ca);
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
    const c = l.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 2; c.far = 60; c.updateProjectionMatrix(); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.shadow.radius = 3;
  });
  return <><primitive object={l} /><primitive object={l.target} /></>;
};
/** puts the mood into the shared paint and lights the set */
const Light: React.FC<{ t: number; m: Mood; lit: number; wet?: number; rain?: number; mir?: boolean; size: number; at: V3; env?: "day" | "dusk" | "room"; inI?: number; sky?: boolean; winI?: number }> = ({ t, m, lit, wet = 0, rain = 0, mir = false, size, at, env = "day", inI = 1, sky = true, winI = 1 }) => {
  useLayoutEffect(() => { U.uT.value = t; U.uLit.value = lit; U.uWet.value = wet; U.uRain.value = rain; U.uMir.value = mir ? 1 : 0; U.uZen.value.set(m.zen); U.uMid.value.set(m.mid); U.uHor.value.set(m.hor); U.uGlow.value.set(m.glow); U.uRim.value.set(m.rim); U.uSun.value.set(...m.sun); U.uCover.value = m.cover; U.uStars.value = m.stars; U.uCloudA.value.set(m.ca); U.uCloudB.value.set(m.cb); U.uIn.value = inI; U.uWin.value = winI; });
  return <><Env kind={env} k={m.env} /><hemisphereLight args={[m.sky, m.gnd, m.hI]} /><Key dir={m.key} col={m.col} I={m.kI} size={size} at={at} />{sky && <Sky />}<Fog color={m.fog} density={m.fd} /></>;
};
const Baked: React.FC<{ g: () => THREE.BufferGeometry; cast?: boolean; two?: boolean; noMirror?: boolean }> = ({ g, cast = true, two, noMirror }) => <mesh geometry={g()} material={two ? inside() : paint()} castShadow={cast} receiveShadow frustumCulled={false} userData={{ noMirror }} />;

/* ---------------- things in the air ---------------- */
export type Puff = { p: V3; s: number; o: number; c?: string; r?: number };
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
export const Puffs: React.FC<{ list: Puff[]; glow?: boolean; max?: number }> = ({ list, glow, max = 64 }) => {
  const g = useMemo(() => { const q = new THREE.InstancedBufferGeometry(); q.index = QUAD.index; q.setAttribute("position", QUAD.attributes.position); q.setAttribute("iP", new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3)); q.setAttribute("iC", new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4)); q.setAttribute("iS", new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2)); return q; }, [max]);
  useEffect(() => () => g.dispose(), [g]);
  useLayoutEffect(() => {
    const P = g.attributes.iP as THREE.BufferAttribute, C = g.attributes.iC as THREE.BufferAttribute, S = g.attributes.iS as THREE.BufferAttribute, c = new THREE.Color(), n = Math.min(max, list.length);
    for (let i = 0; i < n; i++) { const o = list[i]; P.setXYZ(i, ...o.p); c.set(o.c ?? "#ffffff"); C.setXYZW(i, c.r, c.g, c.b, o.o); S.setXY(i, o.s, o.r ?? i * 1.7); }
    P.needsUpdate = C.needsUpdate = S.needsUpdate = true; g.instanceCount = n;
  });
  return <mesh geometry={g} material={glow ? GLOW() : PUFF()} frustumCulled={false} renderOrder={glow ? 60 : 58} />;
};
const rainGeo = (n: number) => { const q = new THREE.InstancedBufferGeometry(); q.index = QUAD.index; q.setAttribute("position", QUAD.attributes.position); const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = hash(i * 1.37 + 2); q.setAttribute("iH", new THREE.InstancedBufferAttribute(a, 4)); q.instanceCount = n; return q; };
const RAINM = once(() => new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uB: { value: new THREE.Vector4() }, uC: { value: new THREE.Vector4() }, uA: { value: 1 } },
  vertexShader: `attribute vec4 iH; uniform float uT; uniform vec4 uB,uC; varying vec2 q; varying float vH,vF; void main(){ q=position.xy+0.5; vH=iH.w; float sp=6.2+2.2*iH.w, top=uB.w; float y=top-mod(iH.y*top*3.0+uT*sp,top); vec3 p=vec3(uC.x+(iH.x-0.5)*uB.x,uC.y+y,uC.z+(iH.z-0.5)*uB.z); p.x+=y*0.07; vec4 m=viewMatrix*vec4(p,1.0); vec3 ax=normalize(mat3(viewMatrix)*vec3(0.07,1.0,0.0)); vec3 sd=normalize(cross(ax,normalize(m.xyz))); float L=0.16+0.16*iH.w; vF=smoothstep(0.5,1.6,-m.z); m.xyz+=ax*position.y*L+sd*position.x*(0.0045+0.0011*-m.z); gl_Position=projectionMatrix*m; }`,
  fragmentShader: `uniform vec3 uHor; uniform float uA; varying vec2 q; varying float vH,vF; void main(){ float a=smoothstep(0.0,0.5,0.5-abs(q.x-0.5))*smoothstep(0.0,0.25,q.y)*smoothstep(1.0,0.35,q.y); gl_FragColor=vec4((uHor*0.6+vec3(0.35,0.40,0.5))*a*uA*vF*(0.32+0.45*vH),1.0); }` }));
const SPLM = once(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uB: { value: new THREE.Vector4() }, uC: { value: new THREE.Vector4() }, uA: { value: 1 } },
  vertexShader: `${NOISE} attribute vec4 iH; uniform float uT; uniform vec4 uB,uC; varying vec2 q; varying float vA; void main(){ q=position.xy+vec2(0.0,0.5); float f=uT*(1.9+iH.w)+iH.y*7.0, c=floor(f); vA=fract(f); vec3 p=vec3(uC.x+(wh(vec2(c,iH.x*91.0))-0.5)*uB.x,uC.y+0.004,uC.z+(wh(vec2(iH.z*77.0,c))-0.5)*uB.z); vec4 m=viewMatrix*vec4(p,1.0); float S=0.10+0.07*iH.w; m.xy+=vec2(position.x,(position.y+0.5)*0.8)*S; gl_Position=projectionMatrix*m; }`,
  fragmentShader: `uniform vec3 uHor; uniform float uA; varying vec2 q; varying float vA; float dr(vec2 p,float r){ return smoothstep(r,r*0.3,length(p)); } void main(){ float a=0.0, u=vA*1.6; if(u>1.0) discard; for(int i=0;i<5;i++){ float x=(float(i)-2.0)*0.22; vec2 c=vec2(x*(0.35+u*0.95),(0.55+0.4*sin(float(i)*2.4))*4.0*u*(1.0-u)*0.75+0.03); a+=dr(q-c,0.040*(1.2-u)); } a+=0.8*smoothstep(0.05,0.0,abs(q.y-0.03))*smoothstep(0.5*u+0.05,0.5*u-0.05,abs(q.x))*(1.0-u); gl_FragColor=vec4((uHor+vec3(0.35,0.42,0.55))*min(a,1.0)*uA*(1.0-u*u)*0.45,1.0); }` }));
const RG = once(() => rainGeo(900)), SG = once(() => rainGeo(150));
/** falling streaks and the little crowns where they land. box = width, height, depth around at */
export const Rain: React.FC<{ k?: number; at?: V3; box?: V3; splash?: boolean }> = ({ k = 1, at = [0, 0, 0.6], box = [6, 4.6, 6], splash = true }) => {
  useLayoutEffect(() => { for (const m of [RAINM(), SPLM()]) { m.uniforms.uB.value.set(box[0], 0, box[2], box[1]); m.uniforms.uC.value.set(at[0], at[1], at[2], 0); m.uniforms.uA.value = k; } });
  return k <= 0.01 ? null : <><mesh geometry={RG()} material={RAINM()} frustumCulled={false} renderOrder={62} userData={{ noMirror: true }} />{splash && <mesh geometry={SG()} material={SPLM()} frustumCulled={false} renderOrder={61} userData={{ noMirror: true }} />}</>;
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
export type HouseO = { x: number; z: number; y?: number; ry?: number; w: number; d: number; fl?: number; rise?: number; wall: string; roof: string; trim?: string; shut?: string; front?: boolean; timber?: boolean; shop?: string; seed: number; lod: 0 | 1 | 2; dormer?: boolean; lights?: number };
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

/* ---------------- Nan's cottage: front wall at z = 0, door on the right, her window on the left ---------------- */
const DX = 0.55, DR = 0.74, DY0 = 0.76, WX = -1.25, WY = 0.78, WW = 1.04, WH = 1.02, WALLH = 2.0, CW = 4.4;
const wallHoles = () => { const s = new THREE.Shape(); s.moveTo(-CW / 2, 0); s.lineTo(CW / 2, 0); s.lineTo(CW / 2, WALLH + 0.1); s.lineTo(-CW / 2, WALLH + 0.1); s.closePath(); const a = new THREE.Path(); a.absarc(DX, DY0, DR, 0, TAU, true); s.holes.push(a); const w = new THREE.Path(), r = WW / 2; w.moveTo(WX - r, WY); w.lineTo(WX - r, WY + WH - r * 0.8); w.absellipse(WX, WY + WH - r * 0.8, r, r * 0.8, PI, 0, true, 0); w.lineTo(WX + r, WY); w.closePath(); s.holes.push(w); return s; };
const roses = (m: Mold, at: V3, n: number, R: V3, seed: number, bloom = 0.5) => { for (let i = 0; i < n; i++) { const h = (k: number) => hash(seed * 17 + i * 3.7 + k) - 0.5, p: V3 = [at[0] + h(1) * R[0], at[1] + h(2) * R[1], at[2] + h(3) * R[2]]; for (let j = 0; j < 6; j++) { const a = j * 1.047 + i, L = 0.105 + 0.05 * hash(i * 5 + j + seed); m.add(leafG, tf([p[0] + 0.05 * Math.cos(a), p[1] + 0.05 * Math.sin(a), p[2] + 0.05 * (hash(i + j * 3) - 0.5)], L, [0.9 * (hash(i * 2 + j) - 0.5), 1.1 * (hash(i * 3 + j) - 0.5), a - PI / 2]), ["#4f8a45", "#6aa04c", "#3f7a42"][(i + j) % 3], 7, 0, 0.75 + 0.45 * hash(i * 7 + j)); } if (h(7) + 0.5 < bloom) { const q: V3 = [p[0] + 0.05 * h(8), p[1] + 0.05 * h(9), p[2] + 0.07], c = ["#e85a70", "#f08a9a", "#d93a55", "#f0b7a8"][i % 4], s = 0.05 + 0.02 * h(10); m.add(BEAD, tf(q, [s, s, s * 0.8]), c); m.add(SPECK, tf([q[0], q[1], q[2] + s * 0.42], s * 0.62), c, 0, 0, 1.35); for (let j = 0; j < 4; j++) m.add(SPECK, tf([q[0] + s * 0.75 * Math.cos(j * 1.57 + i), q[1] + s * 0.75 * Math.sin(j * 1.57 + i), q[2] - s * 0.1], [s * 0.62, s * 0.62, s * 0.4]), c, 0, 0, 0.8); } } };
const cottage = (m: Mold, F: THREE.Matrix4, near: boolean) => {
  const warp = (v: THREE.Vector3) => { v.x *= 1 + 0.03 * Math.sin((v.y / 2) * PI); }; m.at(F, ID, warp); const W0 = "#eadbbd";
  m.add(extr(wallHoles(), 0.24, 0, 22), tf([0, 0, -0.24]), W0, 1, 3); for (const s of [-1, 1]) m.add(CUBE, tf([s * (CW / 2 - 0.06), WALLH / 2, -1.6], [0.12, WALLH, 2.8]), W0, 1, 4); m.add(CUBE, tf([0, WALLH / 2, -3], [CW, WALLH, 0.12]), W0, 1, 5);
  for (let i = 0; i < 15; i++) if (i * 0.31 - 2.15 < DX - 0.7 || i * 0.31 - 2.15 > DX + 0.7) m.add(bev(0.3, 0.2 + 0.06 * hash(i), 0.1, 0.05), tf([-2.17 + i * 0.31, 0.1, 0.02]), "#a5968a", 5, i, 0.85 + 0.3 * hash(i + 4));
  // the round stones about the door
  for (let i = 0; i < 19; i++) { const a = -0.42 + (i / 18) * (PI + 0.84); m.add(bev(0.235, 0.2, 0.36, 0.045), tf([DX + (DR + 0.09) * Math.cos(a), DY0 + (DR + 0.09) * Math.sin(a), -0.08], 1, [0, 0, a + PI / 2]), "#b7a48e", 5, i, 0.86 + 0.28 * hash(i * 3)); }
  m.add(bev(1.7, 0.14, 0.62, 0.05), tf([DX, 0.02, 0.2]), "#b0a08f", 5, 2);
  // the window: sill, frame, open shutters, flowers
  m.add(extr((() => { const s = archS(WW + 0.18, WH + 0.1), h = archS(WW - 0.02, WH - 0.01); s.holes.push(new THREE.Path(h.getPoints(10))); return s; })(), 0.07, 0.01, 10), tf([WX, WY - 0.02, -0.01]), "#7a4e34"); m.add(bev(WW + 0.34, 0.09, 0.32, 0.03), tf([WX, WY - 0.05, 0.05]), "#8a5a3c");
  for (const s of [-1, 1]) { m.add(bev(0.42, WH, 0.05, 0.02), tf([WX + s * (WW / 2 + 0.3), WY + WH / 2, 0.06], 1, [0, s * -0.25, 0]), "#3f7d74"); for (let i = 0; i < 6; i++) m.add(CUBE, tf([WX + s * (WW / 2 + 0.3), WY + 0.14 + i * 0.15, 0.095], [0.3, 0.05, 0.02], [0.5, s * -0.25, 0]), "#5c9d92"); }
  m.add(bev(WW + 0.1, 0.17, 0.2, 0.03), tf([WX, WY - 0.19, 0.16]), OAK); for (let i = 0; i < 16; i++) { m.add(BUSHLET[i % 3], tf([WX + ((i + 0.5) / 16 - 0.5) * WW, WY - 0.09 + 0.03 * hash(i), 0.17 + 0.05 * hash(i + 3)], 0.075), "#5b9446", 7); m.add(BEAD, tf([WX + ((i + 0.5) / 16 - 0.5) * WW, WY - 0.02 + 0.05 * hash(i * 2), 0.23], 0.036), FLOWERS[i % 5]); }
  // the room behind the window glows
  m.add(CUBE, tf([WX, 1.25, -1.55], [1.7, 1.9, 0.04]), "#c86a26", 12); for (const s of [-1, 1]) m.add(CUBE, tf([WX + s * 0.85, 1.25, -0.9], [0.04, 1.9, 1.32]), "#a8521f", 12); m.add(CUBE, tf([WX, 0.62, -0.9], [1.7, 0.04, 1.3]), "#8a4a24", 12); m.add(CUBE, tf([WX, 2.0, -0.9], [1.7, 0.04, 1.3]), "#d8843a", 12); m.add(CUBE, tf([WX + 0.42, 1.55, -1.5], [0.42, 0.34, 0.05]), "#7a4424", 12); m.add(CUBE, tf([WX + 0.42, 1.55, -1.47], [0.34, 0.26, 0.03]), "#e8b46a", 12); m.add(CONE, tf([WX - 0.45, 1.5, -1.3], [0.2, 0.22, 0.2]), "#ffc878", 12, 0, 1.5);
  // big soft roof, low over the door
  m.at(F); const R: RoofO = { L: CW + 0.6, span: 3.1, rise: 1.75, over: 0.42, sag: 0.16, nu: near ? 14 : 8, nv: near ? 9 : 6 }; roof(m, tf([0, WALLH + 0.02, -1.5]), R, "#c4613b", 7, true, OAK); const gg = gable(R); for (const s of [-1, 1]) m.add(gg, tf([s * CW / 2, WALLH, -1.5], 1, [0, s * PI / 2, 0]), W0, 1, 6);
  m.add(CUBE, tf([-1.1, 3.75, -1.75], [0.52, 1.5, 0.52]), "#a98873", 5, 4); m.add(bev(0.66, 0.12, 0.66, 0.03), tf([-1.1, 4.52, -1.75]), STONE); for (const s of [-1, 1]) m.add(TUBE, tf([-1.1 + s * 0.13, 4.68, -1.75], [0.075, 0.24, 0.075]), TERRA);
  { const X = 0.75, Y = 2.62, Z = -0.62; m.add(CUBE, tf([X, Y - 0.05, Z - 0.35], [0.78, 1.32, 0.9]), W0, 1, 8); m.add(new THREE.CircleGeometry(0.21, 20), tf([X, Y + 0.3, Z + 0.115]), "#6a4a38", 4, 0.03); m.add(RING, tf([X, Y + 0.3, Z + 0.115], [0.23, 0.23, 0.3]), "#8a5a3c"); roof(m, tf([X, Y + 0.6, Z - 0.3], 1, [0, PI / 2, 0]), { L: 1.1, span: 0.78, rise: 0.46, over: 0.16, sag: 0, nu: 2, nv: 4 }, "#c4613b", 9, near, OAK); m.add(gable({ L: 1, span: 0.78, rise: 0.46, over: 0.16, sag: 0, nu: 1, nv: 1 }), tf([X, Y + 0.6, Z + 0.1]), W0, 1, 9); }
  lantern(m, tf([DX + DR + 0.32, 1.42, 0.16]), 1.05); m.bar([DX + DR + 0.32, 1.74, 0], [DX + DR + 0.32, 1.72, 0.18], 0.014, "#2b2a35");
  roses(m, [DX - DR - 0.27, 0.95, 0.1], near ? 34 : 12, [0.34, 1.9, 0.12], 1, 0.5); roses(m, [DX + DR + 0.52, 0.8, 0.1], near ? 30 : 10, [0.5, 1.6, 0.12], 5, 0.45); roses(m, [DX, 1.78, 0.1], near ? 34 : 12, [2.2, 0.3, 0.14], 9, 0.55);
};
const cottageLod = mold((m) => cottage(m, ID, false)), cottageG = mold((m) => cottage(m, ID, true));
/** Nan's place seen from far away. `nan` stands behind her open window (her feet at y 0 of the slot) */
export const Cottage: React.FC<{ t: number; at?: V3; s?: number; ry?: number; smoke?: number; nan?: React.ReactNode; near?: boolean }> = ({ t, at = [0, 0, 0], s = 1, ry = 0, smoke = 1, nan, near }) => (
  <group position={at} scale={s} rotation={[0, ry, 0]}>
    <Baked g={near ? cottageG : cottageLod} two /><group position={[DX - DR, 0, -0.14]}><Baked g={doorLeaf} /></group>
    {nan && <group position={[WX, 0.42, -0.42]}>{nan}</group>}
    {smoke > 0 && <Puffs max={8} list={Array.from({ length: 8 }).map((_, i) => { const u = (t * 0.16 + i / 8) % 1; return { p: [-1.1 + 0.9 * u * u + 0.12 * Math.sin(t + i * 2) * u, 4.85 + 1.9 * u, -1.75], s: 0.12 + 0.42 * u, o: 0.42 * smoke * smooth(u / 0.15) * (1 - u) ** 1.2, c: "#cfc6d8", r: i + u * 1.2 }; })} />}
  </group>
);

/* ================= THE STREET ================= */
const vnoise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), h = (p: number, q: number) => hash(p * 12.9 + q * 78.2 + 0.5); return lerp(lerp(h(i, j), h(i + 1, j), a), lerp(h(i, j + 1), h(i + 1, j + 1), a), b); };
const POOLS: [number, number, number, number][] = [[0.1, 1.55, 0.95, 0.5], [-1.15, 0.55, 0.62, 0.3], [1.15, 0.2, 0.6, 0.28], [-0.35, -0.35, 0.7, 0.2], [0.75, 2.6, 0.9, 0.35], [-1.0, 2.35, 0.6, 0.35], [0.05, 3.1, 1.25, 0.95]];
/** how deep the water stands here, 0..1 */
const pool = (x: number, z: number) => { let k = smooth((vnoise(x * 1.1 + 5, z * 1.7 + 3) - 0.62) / 0.2) * 0.8; for (const [a, b, r, q] of POOLS) k = Math.max(k, smooth((1.25 - Math.hypot((x - a) / r, (z - b) / q) + 0.35 * (vnoise(x * 5, z * 6) - 0.5)) / 0.45)); return k; };
const cobbleG = (n: number) => { const p: number[] = [0, 1, 0], ix: number[] = []; for (const [k, y] of [[0.62, 0.9], [0.9, 0.52], [1.04, -0.55]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU, c = Math.cos(a), q = Math.sin(a), e = (x: number) => Math.sign(x) * Math.abs(x) ** 0.55; p.push(0.5 * k * e(c), y, 0.5 * k * e(q)); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(0, 1 + j, 1 + i); for (let g = 0; g < 2; g++) { const a = 1 + g * n + i, b = 1 + g * n + j; ix.push(a, b, b + n, a, b + n, a + n); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const COB = [cobbleG(12), cobbleG(8)];
const paving = (m: Mold, x0: number, x1: number, z0: number, z1: number, kind: number, pud: (x: number, z: number) => number, tone: string[], near: (z: number) => boolean) => {
  const sx = 0.2, sz = 0.15; for (let j = 0; j * sz < z1 - z0; j++) for (let i = 0; i * sx < x1 - x0; i++) { const s = j * 131 + i, x = x0 + (i + 0.5 * (j % 2)) * sx, z = z0 + j * sz - 0.12 * Math.cos(x * 2.327), k = pud(x, z); m.add(COB[near(z) ? 0 : 1], tf([x + 0.012 * (hash(s) - 0.5), -0.022, z], [sx * (0.90 + 0.06 * hash(s + 1)), 0.036 + 0.008 * hash(s + 2), sz * 0.92], [0.06 * (hash(s + 3) - 0.5), 0.08 * (hash(s + 4) - 0.5), 0.06 * (hash(s + 5) - 0.5)]), tone[Math.floor(hash(s + 6) * tone.length * 0.999)], kind, 0.047 * k, 0.8 + 0.4 * hash(s + 7)); }
};
const TONES = ["#b3a08e", "#a3958c", "#bda68c", "#94897f", "#ab9088", "#9b9290"];
// for the ground the second number of aK is "draw cobbles in the shader", kept in q.x: planes set it by hand
const flat = (m: Mold, x0: number, x1: number, z0: number, z1: number, y: number, color: string, kind: number, painted: number) => { const b = m.k.length; m.add(grid(8, 8, (u, v) => [lerp(x0, x1, u), y, lerp(z0, z1, v)], true), ID, color, kind); for (let i = b; i < m.k.length; i += 4) m.k[i + 1] = painted; };
const streetGround = mold((m) => { flat(m, -2.75, 2.75, -1.55, 4.3, -0.012, "#7a6a5c", 0, 0); for (const [a, b, c, d] of [[-16, -2.75, -1.55, 4.3], [2.75, 16, -1.55, 4.3], [-16, 16, 4.3, 12]] as [number, number, number, number][]) flat(m, a, b, c, d, -0.004, "#a5968a", 0, 1); paving(m, -2.75, 2.75, -1.55, 4.3, 1, pool, TONES, (z) => z > 0.8 && z < 2.8); });
const hillY = (x: number, z: number) => { const k = smooth((-z - 4.6) / 11), s = 0.55 + 0.45 * smooth((x + 5) / 8); return 5.1 * k * s + 1.1 * smooth((-z - 14) / 12) * s + 0.1 * Math.sin(x * 0.9 + z * 0.6) * k; };
export const HILL: V3 = [2.75, 5.0, -12.6]; // where Nan's cottage stands, seen from the street
const laneX = (z: number) => 1.12 + 1.75 * smooth((-z - 4) / 8.5) + 0.35 * Math.sin((-z - 3) * 0.7) * smooth((-z - 4) / 3) * (1 - smooth((-z - 9) / 3));
const streetTown = mold((m) => {
  const H: HouseO[] = [
    { x: -2.0, z: -2.35, w: 3.2, d: 3.0, fl: 2, rise: 1.5, wall: WALLS[0], roof: ROOFS[0], shut: SHUT[0], shop: "#b8433a", seed: 3, lod: 0, front: true, timber: true },
    { x: 3.75, z: -2.4, w: 3.0, d: 3.0, fl: 2, rise: 1.4, wall: WALLS[4], roof: ROOFS[2], shut: SHUT[1], seed: 11, lod: 0, dormer: true },
    { x: -5.25, z: -2.3, w: 2.9, d: 3.0, fl: 3, rise: 1.3, wall: WALLS[2], roof: ROOFS[1], shut: SHUT[2], seed: 17, lod: 1 },
    { x: 7.0, z: -2.35, w: 3.0, d: 3.0, fl: 2, rise: 1.6, wall: WALLS[5], roof: ROOFS[3], shut: SHUT[3], shop: "#3f7d74", seed: 23, lod: 1, front: true, timber: true },
    { x: -8.6, z: -2.4, w: 3.1, d: 3.0, fl: 2, rise: 1.5, wall: WALLS[3], roof: ROOFS[4], shut: SHUT[5], seed: 29, lod: 1, front: true }, { x: 10.4, z: -2.4, w: 3.2, d: 3, fl: 3, rise: 1.3, wall: WALLS[7], roof: ROOFS[0], shut: SHUT[0], seed: 31, lod: 1 },
  ];
  const up: [number, number, number, number][] = [[-4.4, -8.2, 0.2, 2], [-1.35, -8.6, 0.12, 2], [6.4, -8.6, -0.25, 2], [-6.6, -12.6, 0.2, 2], [-2.7, -13.2, 0.1, 3], [-0.75, -13.9, 0.15, 2], [6.6, -13.5, -0.3, 2], [-9.5, -10.0, 0.3, 2], [9.6, -10.6, -0.35, 2], [-5.2, -18, 0.1, 2], [-0.6, -18, 0.05, 2], [8.6, -18.5, -0.2, 2], [-10.5, -17, 0.2, 2]];
  up.forEach(([x, z, ry, fl], i) => H.push({ x, z, y: hillY(x, z) - 0.25, ry, w: 2.3 + 0.7 * hash(i + 3), d: 2.6, fl, rise: 1.3, wall: WALLS[(i * 3 + 1) % 10], roof: ROOFS[i % 5], shut: SHUT[(i * 5) % 6], front: i % 3 === 1, timber: i % 4 === 2, seed: 50 + i, lod: 1, lights: 0.85 }));
  H.forEach((h) => house(m, h));
  // pavement and kerb
  m.at(ID); for (const [a, b] of [[-16, 0.35], [1.95, 16]]) { m.add(CUBE, tf([(a + b) / 2, 0.0, -2.0], [b - a, 0.1, 0.86]), "#b5a694", 5, 3); const n = Math.round((b - a) / 0.55); for (let i = 0; i < n; i++) m.add(bev(0.54, 0.13, 0.16, 0.025), tf([a + (i + 0.5) * ((b - a) / n), 0.005, -1.55]), "#a89c90", 5, i, 0.85 + 0.25 * hash(i)); }
  // the hill, the stepped lane, its walls
  m.add(grid(44, 34, (u, v) => { const x = lerp(-22, 24, u), z = lerp(-4.6, -32, v); return [x, hillY(x, z) - 0.02, z]; }, false), ID, "#7f9f4e", 3);
  m.add(CUBE, tf([1.15, 0.02, -3.38], [1.75, 0.06, 3.84]), "#a5968a", 5, 2);
  for (let i = 0; i < 30; i++) { const z = -4.2 - i * 0.32, x = laneX(z), y = hillY(x, z), w = 1.5 - 0.4 * (i / 30); m.add(bev(w, 0.2, 0.36, 0.03), tf([x, y - 0.03, z]), "#bfae98", 5, i, 0.8 + 0.3 * hash(i)); for (const s of [-1, 1]) m.add(bev(0.26, 0.5, 0.36, 0.06), tf([x + s * (w / 2 + 0.12), y + 0.1, z]), "#a39686", 5, i + 40, 0.8 + 0.3 * hash(i * 3 + s)); }
  for (const [z, s] of [[-5.4, 1], [-7.8, -1], [-10.2, 1]] as [number, number][]) { const x = laneX(z) + s * 0.78; lampPost(m, x, z, hillY(x, z) + 0.2, 1.35, 1); }
  m.at(ID); for (let i = 0; i < 22; i++) { const u = i / 21, x = lerp(0.6, 5.2, u), z = HILL[2] + 1.75 + 0.3 * Math.sin(u * PI); if (Math.abs(x - laneX(z) - 0.2) < 0.55) continue; m.add(bev(0.09, 0.46, 0.05, 0.02), tf([x, hillY(x, z) + 0.16, z]), "#cdbf9f"); if (i < 21) { const X = lerp(0.6, 5.2, (i + 1) / 21), Z = HILL[2] + 1.75 + 0.3 * Math.sin(((i + 1) / 21) * PI); if (Math.abs(X - laneX(Z) - 0.2) > 0.55) for (const h of [0.06, 0.24]) m.bar([x, hillY(x, z) + h, z - 0.03], [X, hillY(X, Z) + h, Z - 0.03], 0.02, "#bfb090"); } }
  const T: [number, number, number, number][] = [[5.0, -11.0, 1.2, 0], [6.2, -16, 1.5, 1], [4.7, -15.6, 1.4, 1], [0.9, -15.6, 1.3, 0], [3.9, -8.6, 0.95, 0], [-3.1, -10.2, 1.0, 0], [-7.6, -8.4, 1.2, 1], [1.7, -16.2, 1.6, 1], [-8.4, -14.6, 1.3, 0], [8.2, -8.8, 1.1, 0], [-0.2, -9.9, 0.75, 1], [-12.6, -12, 1.5, 0], [12.4, -13, 1.5, 0], [2.6, -5.5, 0.55, 0]];
  T.forEach(([x, z, s, k], i) => tree(m, x, hillY(x, z), z, s, i + 2, k === 1, i > 5));
  lampPost(m, 1.02, -1.38); lampPost(m, -3.55, -1.38); lampPost(m, 5.4, -1.38);
  // a string of bulbs over the street and a line of flags over the lane
  const cord = (a: V3, b: V3, sag: number, f: (p: V3, i: number) => void, n: number) => { let q = a; for (let i = 1; i <= n; i++) { const u = i / n, p: V3 = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - sag * 4 * u * (1 - u), lerp(a[2], b[2], u)]; m.bar(q, p, 0.008, "#2b2a35", LOG); if (i < n) f(p, i); q = p; } };
  m.at(ID); const bulb = (p: V3, i: number) => { m.add(TUBE, tf([p[0], p[1] - 0.045, p[2]], [0.02, 0.05, 0.02]), "#2b2a35"); m.add(BEAD, tf([p[0], p[1] - 0.105, p[2]], [0.047, 0.056, 0.047]), ["#ffb04a", "#ff9438", "#ffc56a"][i % 3], 8); };
  cord([-3.55, 2.5, -1.38], [1.02, 2.5, -1.38], 0.34, bulb, 15); cord([1.02, 2.5, -1.38], [5.4, 2.5, -1.38], 0.34, bulb, 14); cord([-8.2, 2.7, -1.6], [-3.55, 2.5, -1.38], 0.34, bulb, 13); cord([5.4, 2.5, -1.38], [10, 2.7, -1.6], 0.34, bulb, 13);
  cord([-0.35, 4.75, -2.7], [2.3, 4.3, -2.7], 0.22, (p, i) => { const s = new THREE.Shape(); s.moveTo(-0.13, 0); s.lineTo(0.13, 0); s.lineTo(0, -0.27); s.closePath(); const g = new THREE.ShapeGeometry(s); for (let q = 0; q < 3; q++) g.attributes.uv.setXY(q, q * 0.1, q === 2 ? 1 : 0); m.add(g, tf([p[0], p[1] - 0.01, p[2]]), [FLOWERS[0], "#3f9a8d", FLOWERS[1], "#4f79b8", FLOWERS[2]][i % 5], 11); }, 9);
  // small life: barrels, crates of fruit, pots
  m.at(ID); for (const [x, z, s] of [[-0.62, -2.0, 1], [2.45, -2.02, 0.9], [-3.3, -1.95, 1]] as V3[]) { m.add(new THREE.CylinderGeometry(0.17, 0.12, 0.28, 14), tf([x, 0.19 * s, z], s), TERRA); tuft(m, [x, 0.36 * s, z], 0.24 * s, 34, x, 0.17 * s); for (let i = 0; i < 9; i++) m.add(BEAD, tf([x + 0.17 * Math.cos(i * 2.1) * s, (0.5 + 0.18 * hash(i * 2 + x)) * s, z + 0.12 + 0.07 * Math.sin(i * 2.1) * s], 0.04), FLOWERS[(i + Math.round(x)) % 5 < 0 ? 0 : (i + Math.abs(Math.round(x))) % 5]); }
});
const benchG = mold((m) => {
  const W = "#9a6238", I = "#3a3c4c"; for (let i = 0; i < 3; i++) m.add(bev(1.5, 0.05, 0.125, 0.018), tf([0, 0.395, -1.03 + i * 0.14]), W, 0, 0, 0.92 + 0.1 * i); for (let i = 0; i < 3; i++) m.add(bev(1.5, 0.115, 0.045, 0.018), tf([0, 0.56 + i * 0.145, -1.135 - i * 0.028], 1, [-0.18, 0, 0]), W, 0, 0, 0.9 + 0.1 * i);
  for (const s of [-1, 1]) { const x = s * 0.62; m.bar([x, 0, -0.74], [x, 0.38, -0.8], 0.026, I, TUBE); m.bar([x, 0, -1.2], [x, 0.4, -1.1], 0.026, I, TUBE); m.bar([x, 0.4, -1.1], [x, 0.95, -1.22], 0.024, I, TUBE); m.bar([x, 0.36, -0.76], [x, 0.36, -1.12], 0.022, I, TUBE); m.add(ORB, tf([x, 0.0, -0.74], [0.045, 0.03, 0.05]), I); m.bar([s * 0.72, 0.38, -0.8], [s * 0.72, 0.62, -0.78], 0.018, I, TUBE); m.bar([s * 0.72, 0.62, -0.74], [s * 0.72, 0.62, -1.16], 0.024, I, TUBE); m.add(ORB, tf([s * 0.72, 0.62, -0.73], 0.036), I); }
});
const STREET_HALO: [V3, number][] = [[[1.02, 2.44, -1.3], 0.95], [[-3.55, 2.44, -1.3], 0.95], [[5.4, 2.44, -1.3], 0.95], ...([-5.4, -7.8, -10.2].map((z, i) => { const x = laneX(z) + (i % 2 ? -0.78 : 0.78); return [[x, hillY(x, z) + 1.75, z], 0.75] as [V3, number]; })), [[HILL[0] - 1.2, HILL[1] + 1.35, HILL[2] + 0.1], 1.25]];
export type StreetProps = { t: number; wet?: number; dusk?: number; bench?: boolean; rain?: number; nan?: React.ReactNode; shadowAt?: V3; children?: React.ReactNode };
export const Street: React.FC<StreetProps> = ({ t, wet = 0, dusk = 0, bench = false, rain = wet, nan, shadowAt = [0, 0, 0], children }) => {
  const m = mood(mood(DAY, DUSK, dusk), mood(WETDAY, WETDUSK, dusk), wet), lit = Math.max(smooth(dusk / 0.6), 0.75 * wet);
  return (
    <>
      <Light t={t} m={m} lit={lit} wet={wet} rain={rain} mir={wet > 0.02} size={5.5} at={shadowAt} env={dusk > 0.5 ? "dusk" : "day"} inI={0.35 + 0.95 * lit} />
      {lit > 0.05 && <pointLight position={[0.95, 2.2, -0.75]} color="#ff9d4a" intensity={7 * lit} distance={7} decay={1.7} />}
      <Ground g={streetGround} mirror={wet > 0.02} />
      <Baked g={streetTown} two />
      <Cottage t={t} at={HILL} ry={-0.14} nan={nan} />
      {bench && <Baked g={benchG} />}
      {children}
      {lit > 0.05 && <Puffs glow max={16} list={STREET_HALO.map(([p, s], i) => ({ p, s: s * (1 + 0.03 * Math.sin(t * 3 + i * 2)), o: (0.34 + 0.2 * wet) * lit, c: "#ff9a48" }))} />}
      {wet > 0.02 && <Puffs max={14} list={Array.from({ length: 10 }).map((_, i) => ({ p: [((i * 1.7 + t * 0.12) % 9) - 4.5, 0.25 + 0.25 * hash(i), -2.4 - 4 * hash(i * 3)], s: 1.0 + 0.7 * hash(i + 5), o: 0.16 * wet, c: hexmix(m.fog, "#ffffff", 0.15), r: i }))} />}
      <Rain k={rain} at={[shadowAt[0], 0, 0.4]} box={[6.4, 4.8, 6.4]} />
    </>
  );
};

/* ================= THE PIANO ================= */
const LAND: V3 = [0.55, 0, 0], HANG = 2.75, DROP = Math.sqrt((2 * HANG) / 9.8), GO = 1.65 - DROP;
/** where the piano's feet are, `fall` seconds after the rope began to go: it slips, catches, slips, catches, and then nothing holds it */
export const pianoAt = (fall: number): V3 => {
  if (fall >= 1.65) return LAND;
  const slip = 0.1 * spring01(fall, 4.5, 0.32) + 0.14 * spring01(fall - 0.42, 4.5, 0.3), a = Math.max(0, fall - GO), y0 = HANG - slip, y = Math.max(0, y0 - (y0 / HANG) * 0.5 * 9.8 * a * a), sw = 0.07 * Math.sin(fall * 1.5 + 0.6) * (1 - smooth(a / 0.3));
  return [LAND[0] + sw, y, 0];
};
const pianoTilt = (fall: number): V3 => { const a = Math.max(0, fall - GO), hang = 1 - smooth(a / 0.55); return [0.03 * Math.sin(fall * 1.9) * hang, 0.1 * Math.sin(fall * 0.8) * hang, (0.05 * Math.sin(fall * 1.5 + 0.9) + 0.09 * spring01(fall, 3, 0.25) * (fall > 0 ? 1 : 0) - 0.15 * spring01(fall - 0.42, 3, 0.25)) * hang]; };
/** the flower: rides in the vase, then tumbles in an arc into his hand at [-0.45, 0.95, 0.35] when fall = 2.4 */
export const flowerAt = (fall: number): V3 => {
  const p = pianoAt(Math.min(fall, 1.65)); if (fall < 1.65) return [p[0] + 0.3, p[1] + 1.08, p[2] - 0.05];
  const u = clamp01((fall - 1.65) / 0.75), a: V3 = [LAND[0] + 0.3, 1.08, -0.05], b: V3 = [-0.45, 0.95, 0.35]; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 4 * 0.95 * u * (1 - u), lerp(a[2], b[2], u) + 0.18 * Math.sin(PI * u)];
};
/** its tumble, to use as rot on Flower: upright again in his hand */
export const flowerRot = (fall: number): V3 => { const u = clamp01((fall - 1.65) / 0.75); return [0.9 * Math.sin(PI * u), 0, TAU * 1 * smooth(u) * 1 - 0.0]; };
const outline = (() => { const s = new THREE.Shape(); s.moveTo(-0.66, 0.42); s.lineTo(-0.66, -0.75); s.bezierCurveTo(-0.66, -1.02, -0.2, -1.05, -0.12, -0.78); s.bezierCurveTo(-0.02, -0.42, 0.28, -0.5, 0.5, -0.32); s.bezierCurveTo(0.62, -0.2, 0.66, -0.1, 0.66, 0.05); s.lineTo(0.66, 0.42); s.closePath(); return s; })(); // x, z (z toward the player)
const outPts = outline.getPoints(9).map((p) => [p.x, p.y] as [number, number]);
const clip = (poly: [number, number][], a: [number, number], b: [number, number]) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = b[0] - a[0], ny = b[1] - a[1], d = (p: [number, number]) => (p[0] - mx) * nx + (p[1] - my) * ny, o: [number, number][] = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], dp = d(p), dq = d(q); if (dp <= 0) o.push(p); if ((dp < 0) !== (dq < 0) && dp !== dq) { const u = dp / (dp - dq); o.push([lerp(p[0], q[0], u), lerp(p[1], q[1], u)]); } } return o; };
type Shard = { g: THREE.BufferGeometry; c: V3; r: number };
const breakUp = (sites: [number, number][], y: number, h: number): Shard[] => sites.map((s, i) => { let p = outPts; sites.forEach((q, j) => { if (j !== i) p = clip(p, s, q); }); const cx = p.reduce((a, b) => a + b[0], 0) / p.length, cz = p.reduce((a, b) => a + b[1], 0) / p.length, sh = new THREE.Shape(p.map(([a, b]) => new THREE.Vector2((a - cx) * 0.995, -(b - cz) * 0.995))), g = extr(sh, h, 0, 1); g.rotateX(-PI / 2); g.translate(0, -h / 2, 0); g.computeVertexNormals(); return { g, c: [cx, y + h / 2, cz], r: h / 2 }; });
const LACQ = once(() => new THREE.MeshStandardMaterial({ color: "#4a1f30", roughness: 0.2, metalness: 0.15, envMapIntensity: 2.4 })), GOLD = once(() => new THREE.MeshStandardMaterial({ color: "#e0a23c", roughness: 0.28, metalness: 0.85, envMapIntensity: 1.6 })), IVORY = once(() => new THREE.MeshStandardMaterial({ color: "#e6dcc6", roughness: 0.3 })), EBON = once(() => new THREE.MeshStandardMaterial({ color: "#1b1720", roughness: 0.25 })), ROPE = once(() => new THREE.MeshStandardMaterial({ color: "#c79a5c", roughness: 0.95 })), WOOD = once(() => new THREE.MeshStandardMaterial({ color: "#8a5a38", roughness: 0.75 })), FELT = once(() => new THREE.MeshStandardMaterial({ color: "#a32f3f", roughness: 0.9 })), CHINA = once(() => new THREE.MeshStandardMaterial({ color: "#4f9fc4", roughness: 0.15, envMapIntensity: 1.3 }));
const BODYY = 0.46, BODYH = 0.27, LIDY = BODYY + BODYH;
const caseS = once(() => breakUp([[-0.45, 0.2], [0.1, 0.25], [0.5, 0.12], [-0.42, -0.3], [0.05, -0.18], [-0.38, -0.8]], BODYY, BODYH)), lidS = once(() => breakUp([[-0.4, 0.05], [0.35, 0.1], [-0.38, -0.65], [0.1, -0.25]], LIDY + 0.004, 0.05));
const legG = once(() => { const p = [[0.0, 0], [0.045, 0], [0.05, 0.03], [0.034, 0.06], [0.044, 0.1], [0.036, 0.13], [0.062, 0.3], [0.07, 0.36], [0.048, 0.39], [0.075, 0.42], [0.075, 0.47], [0, 0.47]].map(([a, b]) => new THREE.Vector2(a, b)); return new THREE.LatheGeometry(p, 14); });
const KEYW = bev(0.036, 0.036, 0.2, 0.006), KEYB = bev(0.02, 0.034, 0.12, 0.005), NW = 30, KEYS = Array.from({ length: NW }).map((_, i) => -0.56 + (i + 0.5) * (1.12 / NW)), BLK = KEYS.filter((_, i) => ![2, 6].includes(i % 7) && i < NW - 1).map((x) => x + 0.56 / NW);
const PARTS = once((): [THREE.BufferGeometry, THREE.Material, V3, number][] => [[bev(1.3, 0.05, 0.3, 0.015), LACQ(), [0, BODYY + 0.06, 0.52], 0], [bev(0.08, 0.13, 0.3, 0.02), LACQ(), [-0.61, BODYY + 0.13, 0.52], 0], [bev(0.08, 0.13, 0.3, 0.02), LACQ(), [0.61, BODYY + 0.13, 0.52], 0], [bev(1.16, 0.014, 0.02, 0.004), FELT(), [0, BODYY + 0.125, 0.425], 0], [bev(0.6, 0.24, 0.025, 0.01), LACQ(), [0, LIDY + 0.15, 0.24], -0.25], [bev(1.34, 0.022, 0.02, 0.006), GOLD(), [0, BODYY + 0.01, 0.43], 0], [bev(0.06, 0.42, 0.04, 0.01), LACQ(), [0, 0.27, 0.1], 0], ...[-1, 0, 1].map((i) => [bev(0.04, 0.02, 0.12, 0.008), GOLD(), [i * 0.06, 0.07, 0.17], 0] as [THREE.BufferGeometry, THREE.Material, V3, number])]);
const vaseG = once(() => new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.072, 0.05], [0.075, 0.09], [0.045, 0.15], [0.034, 0.18], [0.046, 0.21], [0.04, 0.21], [0.03, 0.18]].map(([a, b]) => new THREE.Vector2(a, b)), 18));
const plateG = once(() => { const s = new THREE.Shape(); s.moveTo(-0.55, 0.1); s.lineTo(-0.55, -0.7); s.bezierCurveTo(-0.5, -0.9, -0.28, -0.9, -0.22, -0.7); s.bezierCurveTo(-0.1, -0.3, 0.3, -0.35, 0.5, -0.12); s.lineTo(0.55, 0.1); s.closePath(); for (const [x, y, r] of [[-0.38, -0.55, 0.1], [-0.36, -0.25, 0.09], [-0.1, -0.12, 0.08], [0.18, -0.08, 0.07]]) { const h = new THREE.Path(); h.absellipse(x, y, r * 0.8, r * 1.2, 0, TAU, true, 0.2); s.holes.push(h); } const g = extr(s, 0.025, 0.006, 8); g.rotateX(PI / 2); return g; });
/** thrown at speed v from p, bounces and comes to rest lying on the street. Rotation unwinds to end */
const G = 9.8;
const toss = (a: number, p: V3, v: V3, rest: number, e = 0.36) => {
  const h = p[1] - rest, T1 = (v[1] + Math.sqrt(v[1] * v[1] + 2 * G * Math.max(0, h))) / G, vi = Math.abs(v[1] - G * T1), v2 = e * vi, T2 = (2 * v2) / G, v3 = e * v2, T3 = (2 * v3) / G, end = T1 + T2 + T3; let y: number, d: number;
  if (a < T1) { y = p[1] + v[1] * a - 0.5 * G * a * a; d = a; } else if (a < T1 + T2) { const b = a - T1; y = rest + v2 * b - 0.5 * G * b * b; d = T1 + 0.55 * b; } else if (a < end) { const b = a - T1 - T2; y = rest + v3 * b - 0.5 * G * b * b; d = T1 + 0.55 * T2 + 0.3 * b; } else { y = rest; d = T1 + 0.55 * T2 + 0.3 * T3; }
  const fin = T1 + 0.55 * T2 + 0.3 * T3; return { p: [p[0] + v[0] * d, y, p[2] + v[2] * d] as V3, left: fin - d };
};
const Put: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; p: V3; r?: V3; s?: V3 | number; ry?: number }> = ({ g, m, p, r = [0, 0, 0], s = 1 }) => <mesh geometry={g} material={m} position={p} rotation={r} scale={s} castShadow receiveShadow />;
const Swarm: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; n: number; f: (i: number, o: THREE.Object3D) => void }> = ({ g, m, n, f }) => { const ref = useRef<THREE.InstancedMesh>(null); useLayoutEffect(() => { const o = new THREE.Object3D(); for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); f(i, o); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); } ref.current!.instanceMatrix.needsUpdate = true; }); return <instancedMesh ref={ref} args={[g, m, n]} castShadow receiveShadow frustumCulled={false} />; };
const Cord: React.FC<{ a: V3; b: V3; r?: number; m?: THREE.Material }> = ({ a, b, r = 0.02, m }) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = Math.max(1e-4, d.length()), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), c = A.clone().add(B).multiplyScalar(0.5); return <mesh geometry={LOG} material={m ?? ROPE()} position={[c.x, c.y, c.z]} quaternion={[q.x, q.y, q.z, q.w]} scale={[r, L, r]} castShadow />; };
const TOP: V3 = [LAND[0], 5.35, 0];
const crane = mold((m) => { const c = "#8a5a38"; const P = (a: V3, b: V3, w: number) => m.bar(a, b, w, c, LOG, 0); P([-0.75, 4.95, -2.5], [LAND[0] + 0.14, 5.56, 0.06], 0.085); P([-0.72, 3.95, -2.4], [0.05, 5.26, -0.95], 0.06); m.bar([-0.75, 3.8, -2.36], [-0.75, 5.35, -2.36], 0.08, "#6b4630"); m.add(TUBE, tf([LAND[0], 5.36, 0], [0.13, 0.05, 0.13], [PI / 2, 0, 0]), "#3a3c4c"); m.add(TUBE, tf([LAND[0], 5.36, 0], [0.06, 0.08, 0.06], [PI / 2, 0, 0]), "#c9a050"); m.bar([LAND[0], 5.36, 0], [LAND[0], 5.56, 0], 0.03, "#3a3c4c"); m.bar([LAND[0] - 0.1, 5.42, 0], [-0.72, 4.5, -2.3], 0.018, "#c79a5c"); });
const FLR = { c: once(() => new THREE.MeshStandardMaterial({ color: "#ee5f73", roughness: 0.6, side: THREE.DoubleSide })), y: once(() => new THREE.MeshStandardMaterial({ color: "#f2b632", roughness: 0.8 })), g: once(() => new THREE.MeshStandardMaterial({ color: "#5e9f45", roughness: 0.7, side: THREE.DoubleSide })) };
const petalG = once(() => grid(3, 5, (u, v) => { const w = 0.042 * Math.sin(PI * Math.min(1, 0.12 + v * 0.93)) ** 0.7, a = (u - 0.5) * 2; return [a * w, 0.024 + 0.095 * v, 0.022 * Math.sin(v * 2.2) - 0.012 * a * a * Math.sin(PI * v)]; }));
/** the one flower: at = where the hand holds the stem, about 0.2 below the head. droop 0..1 bends it */
export const Flower: React.FC<{ t?: number; at?: V3; rot?: V3; s?: number; droop?: number }> = ({ t = 0, at = [0, 0, 0], rot = [0, 0, 0], s = 1, droop = 0 }) => {
  const b = 0.9 * droop + 0.05 * Math.sin(t * 2.1), seg = 5, pts: V3[] = [[0, -0.13, 0]]; let a = 0; for (let i = 0; i < seg; i++) { a += b / seg; const p = pts[pts.length - 1]; pts.push([p[0] + 0.07 * Math.sin(a), p[1] + 0.07 * Math.cos(a), 0]); } const h = pts[seg];
  return <group position={at} rotation={rot} scale={s}>{pts.slice(1).map((p, i) => <Cord key={i} a={pts[i]} b={p} r={0.0095} m={FLR.g()} />)}{[1, -1].map((q) => <mesh key={q} geometry={petalG()} material={FLR.g()} position={[0, -0.04 + 0.03 * q, 0]} rotation={[0.2, q * 0.4, q * -1.0]} scale={[0.9, 1.0, 1]} castShadow />)}
    <group position={h} rotation={[0.25, 0, -a]}><Swarm g={petalG()} m={FLR.c()} n={15} f={(i, o) => { o.rotation.set(0, 0, (i / 15) * TAU + 0.2 * (i % 2)); o.position.z = i % 2 ? 0.004 : -0.004; o.scale.setScalar(i % 2 ? 1 : 0.9); }} /><mesh geometry={ORB} material={FLR.y()} position={[0, 0, 0.014]} scale={[0.042, 0.042, 0.026]} castShadow /></group></group>;
};
/** loose strands at the end of a snapped rope */
const Fray: React.FC<{ at: V3; up?: number; k: number; t: number }> = ({ at, up = 1, k, t }) => <>{Array.from({ length: 7 }).map((_, i) => { const a = i * 0.9, q = 0.03 + 0.09 * k * (0.6 + 0.5 * hash(i)); return <Cord key={i} a={at} b={[at[0] + q * Math.cos(a) + 0.01 * Math.sin(t * 9 + i), at[1] + up * 0.11 * (0.6 + 0.6 * hash(i + 3)), at[2] + q * Math.sin(a)]} r={0.0065} />; })}</>;
export const Piano: React.FC<{ t: number; fall: number; flower?: boolean; leg3?: boolean; rope?: boolean }> = ({ t, fall, flower = true, leg3 = false, rope = true }) => {
  const a = fall - 1.65, p = pianoAt(fall), r = pianoTilt(fall), up = a < 0, cut = fall > GO, sq = hit(a, 0.12), whip = Math.max(0, fall - GO);
  const LEGS: V3[] = [[-0.55, 0, 0.3], [0.55, 0, 0.3], [-0.4, 0, -0.78]], E = new THREE.Euler(...r), W = (q: V3): V3 => { const v = new THREE.Vector3(...q).applyEuler(E); return [p[0] + v.x, p[1] + v.y, p[2] + v.z]; };
  const hook: V3 = W([0, 1.55, -0.12]), out = (c: V3, i: number, k = 1): V3 => { const d = Math.atan2(c[2] + 0.1 + 0.2 * (hash(i + 2) - 0.5), c[0] + 0.3 * (hash(i) - 0.5)), s = k * (0.55 + 0.65 * hash(i + 7)); const vx = Math.cos(d) * s, vz = Math.sin(d) * s * 0.8 - 0.15; return [vx < 0 ? vx * 0.7 : vx, 1.8 + 1.9 * hash(i + 11), vz > 0 && Math.abs(c[0]) > 0.2 ? -vz - 0.1 : vz]; };
  const fly = (c: V3, i: number, rest: number, k = 1) => toss(a, [LAND[0] + c[0], c[1], c[2]], out(c, i, k), rest);
  return (
    <group>
      <Baked g={crane} />
      {/* the rope: strand after strand lets go */}
      {!rope ? null : !cut ? <><Cord a={hook} b={[lerp(hook[0], TOP[0], 0.42), lerp(hook[1], TOP[1], 0.42), lerp(hook[2], 0, 0.42)]} r={0.026} /><Cord a={[lerp(hook[0], TOP[0], 0.58), lerp(hook[1], TOP[1], 0.58), 0]} b={TOP} r={0.026} />{[0, 1, 2].map((i) => { const gone = [fall > 0, fall > 0.42, false][i], f = (u: number): V3 => [lerp(hook[0], TOP[0], u) + 0.014 * Math.cos(i * 2.1), lerp(hook[1], TOP[1], u), lerp(hook[2], 0, u) + 0.014 * Math.sin(i * 2.1)]; return gone ? null : <Cord key={i} a={f(0.4)} b={f(0.6)} r={0.0085} />; })}<Fray at={[lerp(hook[0], TOP[0], 0.42), lerp(hook[1], TOP[1], 0.42), 0]} k={0.5 + 0.5 * clamp01(fall + 1)} t={t} /><Fray at={[lerp(hook[0], TOP[0], 0.58), lerp(hook[1], TOP[1], 0.58), 0]} up={-1} k={0.5 + 0.5 * clamp01(fall + 1)} t={t + 3} /></>
        : (() => { const L = 0.75, q: V3[] = [TOP]; for (let i = 1; i <= 7; i++) { const w = 1.3 * Math.exp(-whip * 1.4) * Math.sin(whip * 9 - i * 0.55) + 0.05 * Math.sin(t * 2 - i * 0.3); q.push([q[i - 1][0] + (L / 7) * Math.sin(w), q[i - 1][1] - (L / 7) * Math.cos(w), 0]); } return <>{q.slice(1).map((z, i) => <Cord key={i} a={q[i]} b={z} r={0.024} />)}<Fray at={q[7]} up={-1} k={1} t={t} /></>; })()}
      {up && <group position={p} rotation={r} scale={[1, 1, 1]}>
        {([[-0.6, 0.35], [0.6, 0.35], [-0.5, -0.8], [0.35, -0.4]] as [number, number][]).map(([x, z], i) => <Cord key={i} a={[x, LIDY + 0.06, z]} b={[0, 1.42 - (cut ? 0.28 * smooth(whip / 0.3) : 0), -0.12]} r={0.016} />)}
        <Cord a={[-0.68, BODYY + 0.02, 0.3]} b={[0.68, BODYY + 0.02, 0.3]} r={0.018} /><Cord a={[-0.68, BODYY + 0.02, 0.3]} b={[-0.6, LIDY + 0.06, 0.35]} r={0.016} /><Cord a={[0.68, BODYY + 0.02, 0.3]} b={[0.6, LIDY + 0.06, 0.35]} r={0.016} />
        <mesh geometry={RING} material={GOLD()} position={[0, 1.46 - (cut ? 0.28 * smooth(whip / 0.3) : 0), -0.12]} scale={0.055} castShadow />{cut && <Fray at={[0, 1.5 - 0.28 * smooth(whip / 0.3), -0.12]} k={1} t={t} />}
        <Put g={vaseG()} m={CHINA()} p={[0.3, LIDY + 0.055, -0.05]} />
      </group>}
      {/* the case, the lid, the legs: whole until it lands, then the same pieces fly */}
      {caseS().map((s, i) => { if (up) return <Put key={i} g={s.g} m={LACQ()} p={W(s.c)} r={r} />; const q = fly(s.c, i, 0.15 + 0.02 * i), w = q.left; return <Put key={i} g={s.g} m={LACQ()} p={q.p} r={[w * 5 * (hash(i) - 0.5) + 0.5 * (hash(i + 5) - 0.5), w * 3 * (hash(i + 1) - 0.5) + hash(i + 3), w * 7 * (hash(i + 2) - 0.5) + 0.9 * (hash(i + 6) - 0.5)]} s={[1, 1 - 0.2 * sq, 1]} />; })}
      {lidS().map((s, i) => { if (up) return <Put key={i} g={s.g} m={LACQ()} p={W(s.c)} r={r} />; const v = out(s.c, i + 20, 1.15), q = toss(a, [LAND[0] + s.c[0], s.c[1], s.c[2]], [v[0], v[1] + 1.0, v[2]], 0.045 + 0.05 * i), w = q.left; return <Put key={i} g={s.g} m={LACQ()} p={q.p} r={[w * 8 * (hash(i + 30) - 0.5) + 0.06, w * 4 * (hash(i + 31) - 0.5) + i, w * 9 * (hash(i + 32) - 0.5) - 0.08]} />; })}
      {LEGS.map((c, i) => { const m = LACQ(); if (up) return <Put key={i} g={legG()} m={m} p={W(c)} r={r} />; if (i === 1 && !leg3) return null; const q = toss(a, [LAND[0] + c[0], 0.2, c[2]], [(i ? 0.5 : -0.6) * (i === 2 ? 1.6 : 1), 3.0 + i * 0.4, i === 2 ? -0.9 : -0.3], 0.07), w = q.left; return <Put key={i} g={legG()} m={m} p={q.p} r={[w * 6, 0.6 + i, PI / 2 + w * 9]} />; })}
      {/* golden plate, keyboard, music rest, pedals */}
      {(() => { const c: V3 = [0, LIDY - 0.05, 0]; if (up) return null; const q = toss(a, [LAND[0], 0.5, -0.1], [0.12, 2.6, -0.75], 0.42, 0.22), w = q.left; return <><Put g={plateG()} m={GOLD()} p={[q.p[0], q.p[1], q.p[2] + c[0]]} r={[-1.05 + w * 2.2, 0.35, 0.18 + w * 1.4]} />{Array.from({ length: 9 }).map((_, i) => <String3 key={i} i={i} a={a} at={[q.p[0] - 0.42 + i * 0.1, q.p[1] + 0.12 - 0.02 * i, q.p[2] - 0.05]} />)}</>; })()}
      {PARTS().map(([g, m, c, r0], i) => { if (up) return <Put key={i} g={g} m={m} p={W(c)} r={[r[0] + r0, r[1], r[2]]} />; const v = out(c, i + 40, 0.9), q = toss(a, [LAND[0] + c[0], Math.max(0.1, c[1]), c[2]], [v[0], v[1], v[2] * 0.6 - 0.2], 0.04 + 0.01 * i), w = q.left; return <Put key={i} g={g} m={m} p={q.p} r={[r0 * 0 + (i === 4 ? -1.45 : 0.05) + w * 7 * (hash(i + 3) - 0.5), 2 * hash(i + 41) + w * 4, 0.08 + w * 8 * (hash(i + 42) - 0.5)]} />; })}
      {[0, 1].map((b) => <Swarm key={b} g={b ? KEYB : KEYW} m={b ? EBON() : IVORY()} n={b ? BLK.length : NW} f={(i, o) => { const x = b ? BLK[i] : KEYS[i], c: V3 = [x, BODYY + 0.105 + b * 0.022, 0.535 - b * 0.045]; if (up) { const q = W(c); o.position.set(...q); o.rotation.set(...r); return; } const k = i + b * 50, ph = hash(k), v: V3 = [x * 1.7 + 2.0 * (hash(k + 1) - 0.5), 2.0 + 3.6 * hash(k + 2), 0.55 * (hash(k + 3) - 0.35) + 0.25], q = toss(a, [LAND[0] + x, c[1], c[2]], v, 0.03 + 0.004 * (i % 5), 0.42); o.position.set(...q.p); o.rotation.set(q.left * 16 * (ph - 0.5), 6 * ph + q.left * 5, q.left * 14 * (hash(k + 5) - 0.5) + (i % 6 === 0 ? 0.5 : 0)); }} />)}
      {/* splinters and dust */}
      {!up && <Swarm g={CUBE} m={WOOD()} n={46} f={(i, o) => { const v: V3 = [3.4 * (hash(i) - 0.5), 1.6 + 3.8 * hash(i + 9), 2.4 * (hash(i + 5) - 0.55)], q = toss(a, [LAND[0] + 0.9 * (hash(i + 3) - 0.5), 0.3, 0.8 * (hash(i + 4) - 0.6)], v, 0.012, 0.3); o.position.set(...q.p); o.rotation.set(q.left * 14, i, q.left * 17); o.scale.set(0.02 + 0.03 * hash(i + 6), 0.014, 0.07 + 0.14 * hash(i + 7)); }} />}
      {!up && <VaseBits a={a} />}
      {!up && a < 2.4 && <Puffs max={40} list={Array.from({ length: 34 }).map((_, i) => { const q = (i / 34) * TAU * 3 + hash(i), lo = i < 20, u = clamp01(a / (lo ? 1.5 + hash(i) : 1.9 + 0.5 * hash(i))), e = 1 - (1 - u) ** 3, R = lo ? 0.35 + 1.25 * e * (0.7 + 0.5 * hash(i + 1)) : 0.15 + 0.45 * e * hash(i + 2); return { p: [LAND[0] + R * Math.cos(q), (lo ? 0.12 + 0.22 * e : 0.3 + 1.15 * e * (0.5 + hash(i + 4))), R * 0.75 * Math.sin(q) - 0.1], s: (lo ? 0.2 : 0.26) + 0.42 * e * (0.7 + 0.5 * hash(i + 3)), o: 0.85 * (1 - u) ** 1.4, c: i % 3 ? "#d9c3a2" : "#c4aa8a", r: i + u } as Puff; })} />}
      {flower && fall < 2.4 && <Flower t={t} at={flowerAt(fall)} rot={flowerRot(fall)} />}
    </group>
  );
};
const VaseBits: React.FC<{ a: number }> = ({ a }) => <Swarm g={bev(0.07, 0.05, 0.012, 0.004)} m={CHINA()} n={11} f={(i, o) => { const q = toss(a, [LAND[0] + 0.3, 0.8, -0.05], [1.8 * (hash(i + 61) - 0.45), 1.4 + 1.8 * hash(i + 62), 1.4 * (hash(i + 63) - 0.5)], 0.014, 0.3); o.position.set(...q.p); o.rotation.set(PI / 2 + q.left * 12, q.left * 9, i); o.scale.setScalar(0.7 + 0.6 * hash(i)); }} />;
const coil = once(() => { class C extends THREE.Curve<THREE.Vector3> { constructor() { super(); } getPoint(u: number) { const r = 0.05 * (1 - 0.35 * u) * smooth(u * 6), a = u * TAU * 5; return new THREE.Vector3(r * Math.cos(a), u, r * Math.sin(a)); } } return new THREE.TubeGeometry(new C(), 70, 0.0055, 4); });
/** a string that sprang loose: it twangs */
const String3: React.FC<{ i: number; a: number; at: V3 }> = ({ i, a, at }) => { const k = spring01(a - 0.05 - 0.03 * i, 2.6 + 0.4 * hash(i), 0.13), w = 0.5 * ring(a - 0.08, 3.4 + hash(i) * 2, 1.5); return <mesh geometry={coil()} material={GOLD()} position={at} rotation={[-0.3 + 0.5 * (hash(i) - 0.5) + 0.5 * w, i, (hash(i + 4) - 0.5) * 1.5 + w]} scale={[1, Math.max(0.01, (0.42 + 0.34 * hash(i + 2)) * k), 1]} castShadow />; };
/** where the last leg sits and wobbles: on the edge of the red shop awning */
export const LEDGE: V3 = [-0.62, 1.72, -1.52];
/** the last leg. a = 0 is the moment it hits his foot: it teeters on the awning until a = -0.62, rolls off, lands on `to`, bounces away */
export const Leg: React.FC<{ t: number; a: number; to: V3; from?: V3 }> = ({ t, a, to, from = LEDGE }) => {
  const T = 0.62, m = LACQ(); let p: V3, r: V3;
  if (a < -T) { const b = Math.max(0, 1.2 + a + T), k = 0.16 + 0.34 * clamp01(b / 1.2); p = [from[0], from[1] + 0.02 * Math.abs(Math.sin(t * 5)), from[2] + 0.05 * clamp01(b / 1.2)]; r = [0.45 + 0.1 * Math.sin(t * 5), 0.4, PI / 2 + k * 0.5 * Math.sin(t * 7)]; }
  else if (a < 0) { const u = 1 + a / T, q = lerpV(from, [to[0], to[1] + 0.07, to[2]], u); p = [q[0], from[1] + 0.02 + (to[1] + 0.07 - from[1]) * u * u + 0.55 * u * (1 - u), q[2]]; r = [lerp(0.5, 0.2, u), 0.4, PI / 2 + (1 - Math.cos((u * PI) / 2)) * -PI * 0.5]; }
  else { const q = toss(a, [to[0], to[1] + 0.07, to[2]], [0.75, 1.9, 0.35], 0.07, 0.4); p = q.p; const e = toss(0, [to[0], to[1] + 0.07, to[2]], [0.75, 1.9, 0.35], 0.07, 0.4).left, k = 1 - q.left / e; r = [lerp(0.2, 0, k), lerp(0.4, 1.3, k), k * -PI * 1.5]; }
  const o = new THREE.Vector3(0, -0.24, 0).applyEuler(new THREE.Euler(...r)); return <Put g={legG()} m={m} p={[p[0] + o.x, p[1] + o.y, p[2] + o.z]} r={r} />;
};
const wallG = mold((m) => {
  const h = 1.72; m.add(CUBE, tf([1.15, h / 2, -0.17], [2.3, h, 0.34]), "#e2b98a", 1, 6); m.add(CUBE, tf([0.17, h / 2, -1.2], [0.34, h, 2.1]), "#d9ae80", 1, 7);
  for (let i = 0; i < 9; i++) m.add(bev(i % 2 ? 0.26 : 0.4, 0.2, 0.4, 0.03), tf([(i % 2 ? 0.13 : 0.2) - 0.03, 0.1 + i * 0.19, -0.17]), "#b3a08c", 5, i, 0.85 + 0.25 * hash(i)); for (let i = 0; i < 8; i++) if (hash(i + 3) > 0.35) m.add(bev(0.28, 0.13, 0.05, 0.02), tf([0.75 + i * 0.21, 0.35 + 0.9 * hash(i * 7), 0.0]), "#b9684a", 0, 0, 0.8 + 0.4 * hash(i));
  for (let i = 0; i < 12; i++) { m.add(TUBE, tf([-0.02 + i * 0.205, h + 0.06, -0.17], [0.11, 0.56, 0.075], [PI / 2, 0, 0]), ROOFS[i % 5], 0, 0, 0.85 + 0.25 * hash(i)); m.add(TUBE, tf([0.17, h + 0.06, -0.55 - i * 0.18], [0.1, 0.5, 0.075], [PI / 2, 0, PI / 2]), ROOFS[(i + 2) % 5]); }
  for (let i = 0; i < 70; i++) { const u = hash(i * 1.3), v = hash(i * 2.7), x = 1.0 + 1.3 * u, y = h + 0.12 - 1.25 * v * (0.4 + 0.6 * u); for (let j = 0; j < 4; j++) m.add(leafG, tf([x + 0.05 * Math.cos(i + j * 1.6), y + 0.05 * Math.sin(i + j * 1.6), 0.02 + 0.04 * hash(i + j)], 0.1 + 0.04 * hash(i * 3 + j), [0.5 * hash(i + j * 2), 0.9 * (hash(i * 5 + j) - 0.5), PI + 1.6 * (hash(i * 2 + j) - 0.5)]), ["#4f8a45", "#6aa04c", "#3f7a42"][(i + j) % 3], 7, 0, 0.8 + 0.4 * hash(i + j * 7)); }
  m.add(bev(2.4, 0.16, 0.44, 0.03), tf([1.15, 0.05, -0.15]), STONE, 5, 4); m.add(new THREE.CylinderGeometry(0.17, 0.12, 0.26, 14), tf([0.62, 0.14, 0.24]), TERRA); tuft(m, [0.62, 0.3, 0.24], 0.2, 30, 3, 0.15); for (let i = 0; i < 8; i++) { m.add(BEAD, tf([0.62 + 0.14 * Math.cos(i * 2.1), 0.46 + 0.1 * hash(i + 2), 0.3 + 0.08 * Math.sin(i * 2.1)], 0.036), FLOWERS[(i * 2) % 5]); }
});
/** a corner he can hide behind: its end is at x = 0 of the group, the wall runs off to +x (2.3 long, 1.72 high), a second leg runs back in -z. He hides at about [0.75, 0, -0.75] */
export const Wall: React.FC<{ at?: V3; ry?: number }> = ({ at = [0, 0, 0], ry = 0 }) => <group position={at} rotation={[0, ry, 0]}><Baked g={wallG} two /></group>;
/** the piano stool's cushion, 0.46 wide. squash 0..1 = his face goes into the middle of it from +z */
export const Cushion: React.FC<{ squash?: number; at?: V3; rot?: V3; s?: number }> = ({ squash = 0, at = [0, 0, 0], rot = [0, 0, 0], s = 1 }) => {
  const g = useMemo(() => grid(22, 28, (u, v) => [u, v, 0]), []); useEffect(() => () => g.dispose(), [g]);
  useLayoutEffect(() => { const P = g.attributes.position as THREE.BufferAttribute, k = clamp01(squash); for (let j = 0; j <= 28; j++) for (let i = 0; i <= 22; i++) { const th = (j / 28) * PI, ph = (i / 22) * TAU, sg = (x: number, e: number) => Math.sign(x) * Math.abs(x) ** e; const cx = sg(Math.sin(th), 0.62) * sg(Math.cos(ph), 0.62), cy = sg(Math.sin(th), 0.62) * sg(Math.sin(ph), 0.62), cz = sg(Math.cos(th), 0.8), r2 = Math.min(1, cx * cx + cy * cy), dent = Math.exp(-r2 * 3.4), pip = 0.12 * Math.exp(-(((Math.abs(cx) - 0.42) / 0.11) ** 2) - ((Math.abs(cy) - 0.42) / 0.11) ** 2); const b = 1 + 0.16 * k * (1 - dent); let z = 0.085 * cz * (1 - 0.35 * r2 * r2) * (1 - pip * 3); if (cz > 0) z -= 0.12 * k * dent; else z -= 0.045 * k * dent; P.setXYZ(j * 23 + i, 0.23 * cx * b, 0.23 * cy * b, z * (1 + 0.35 * k * (1 - dent))); } P.needsUpdate = true; g.computeVertexNormals(); }, [g, squash]);
  return <group position={at} rotation={rot} scale={s}><mesh geometry={g} material={VELVET()} castShadow receiveShadow />{[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y], i) => <group key={i} position={[x * 0.205 * (1 + 0.13 * squash), y * 0.205 * (1 + 0.13 * squash), 0]} rotation={[0, 0, Math.atan2(y, x) - PI / 2]}><mesh geometry={ORB} material={GOLD()} position={[0, 0.02, 0]} scale={0.017} /><mesh geometry={CONE} material={ROPE()} position={[0, 0.055, 0]} rotation={[PI, 0, 0]} scale={[0.02, 0.06, 0.02]} /></group>)}{[-0.42, 0.42].map((x) => [-0.42, 0.42].map((y) => <mesh key={`${x}${y}`} geometry={ORB} material={GOLD()} position={[x * 0.23, y * 0.23, 0.062]} scale={[0.014, 0.014, 0.009]} />))}</group>;
};
const VELVET = once(() => new THREE.MeshPhysicalMaterial({ color: "#a3283c", roughness: 0.75, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color("#ff8f98"), side: THREE.DoubleSide }));

/* ================= NAN'S PORCH, AND THE WHOLE TOWN BELOW ================= */
const PX = 0.35 - DX, PZ = -0.8; // the cottage in porch coordinates: door centre at x 0.35, wall at z -0.8
export const GATE: V3 = [0, 0, 3.2];
const TY = -5.5;
export const townY = (x: number, z: number) => { const down = TY * smooth((z - 3.9) / 13), e = Math.max(0, Math.min(z, 134) - 54), rise = 0.34 * e * smooth((z - 50) / 22) + (z > 128 ? 3.2 * (vnoise(x * 0.07 + 3, 1.5) - 0.3) * smooth((z - 128) / 12) - 0.25 * Math.max(0, z - 140) : 0), side = 0.3 * Math.max(0, Math.abs(x) - 13 - 0.05 * z) * smooth((z - 14) / 14); return down + rise + side; };
const mainX = (z: number) => -0.3 + 2.0 * Math.sin((z - 20) * 0.052) * smooth((z - 18) / 16);
const pathG = (a: number, b: number) => mold((m) => { flat(m, -0.72, 0.72, -0.72, 3.9, -0.012, "#75665a", a, 0); paving(m, -0.66, 0.6, -0.5, 3.86, b, (x, z) => 0.85 * smooth((vnoise(x * 2.1 + 9, z * 1.9 + 4) - 0.66) / 0.14), TONES, (z) => z < 2.2); });
const pathFront = pathG(0, 1), pathBack = pathG(3, 2);
const garden = mold((m) => {
  for (const s of [-1, 1]) m.add(grid(16, 18, (u, v) => { const x = s * lerp(0.66, 9, u), z = lerp(-4.5, 4.0, v); return [x, 0.05 * smooth(u * 9) + 0.05 * vnoise(x * 2, z * 2) * smooth(u * 5) - 0.01, z]; }, s > 0), ID, "#6f9448", 3);
  for (const s of [-1, 1]) for (let i = 0; i < 15; i++) m.add(bev(0.2, 0.15, 0.26, 0.05), tf([s * (0.74 + 0.03 * hash(i)), 0.04, -0.45 + i * 0.285], 1, [0, 0.3 * (hash(i + 4) - 0.5), 0]), "#a59688", 5, i, 0.85 + 0.3 * hash(i + s));
  // lavender and roses along the path
  const stalk = new THREE.CylinderGeometry(0.006, 0.008, 1, 3); for (const s of [-1, 1]) for (let c = 0; c < 9; c++) { const z = 0.35 + c * 0.32, x = s * (1.02 + 0.12 * hash(c + s)); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.13 * Math.sqrt(i / 11), h = 0.26 + 0.16 * hash(c * 11 + i), X = x + r * Math.cos(a), Z = z + r * Math.sin(a), lx = X + 0.3 * r * Math.cos(a), lz = Z + 0.3 * r * Math.sin(a); m.add(stalk, tf([X, h / 2, Z], [1, h, 1]), "#6c9a58", 7); m.add(SPECK, tf([lx, h, lz], [0.023, 0.075, 0.023]), i % 3 ? "#8a6fc4" : "#a58ada", 0, 0, 0.9 + 0.3 * hash(i)); } m.add(BUSHLET[c % 3], tf([x, 0.06, z], [0.17, 0.1, 0.16]), "#5f8f55", 7); }
  for (const [x, z, k] of [[-1.9, 1.3, 1], [1.95, 1.9, 0.9], [-1.6, 2.75, 0.8], [1.75, 0.55, 0.9], [2.9, 0.9, 1.2], [-2.9, 0.4, 1.2]] as V3[]) { m.add(BUSH[1], tf([x, 0.34 * k, z], [0.44 * k, 0.4 * k, 0.4 * k]), "#4f8a45", 7); for (let i = 0; i < 16; i++) { const a = i * 2.4, e = 1 - (i + 0.5) / 12, r = Math.sqrt(Math.max(0.05, 1 - e * e)); if (e > -0.3) m.add(BEAD, tf([x + 0.45 * k * r * Math.cos(a), 0.34 * k + 0.41 * k * e, z + 0.41 * k * r * Math.sin(a)], 0.055), ["#e85a70", "#f08a9a", "#f0b7a8"][i % 3]); } }
  // a low wall, two posts with lanterns, the gate standing open
  for (const s of [-1, 1]) { for (let i = 0; i < 17; i++) { m.add(bev(0.33, 0.24, 0.24, 0.05), tf([s * (0.92 + i * 0.32), 0.11, GATE[2]]), "#a59688", 5, i, 0.82 + 0.3 * hash(i)); m.add(bev(0.35, 0.09, 0.3, 0.035), tf([s * (0.92 + i * 0.32), 0.27, GATE[2]], 1, [0, 0, 0.05 * (hash(i) - 0.5)]), "#b8a897", 5, i + 9, 0.9 + 0.2 * hash(i)); } m.add(bev(0.24, 0.82, 0.24, 0.04), tf([s * 0.68, 0.4, GATE[2]]), "#ab9b8b", 5, s); m.add(bev(0.32, 0.07, 0.32, 0.03), tf([s * 0.68, 0.84, GATE[2]]), "#bcab99", 5, 2); lantern(m, tf([s * 0.68, 1.03, GATE[2]]), 0.95); roses(m, [s * 1.25, 0.32, GATE[2] - 0.12], 14, [0.9, 0.22, 0.2], 20 + s, 0.6); }
});
const gateLeaf = mold((m) => {
  m.at(tf([0.56, 0.06, GATE[2]], 1, [0, -1.25, 0])); for (let i = 0; i < 5; i++) m.add(bev(0.085, 0.5 + 0.09 * Math.sin((i / 4) * PI), 0.03, 0.012), tf([-0.09 - i * 0.215, 0.27 + 0.045 * Math.sin((i / 4) * PI), 0]), "#dccfb6"); for (const y of [0.14, 0.4]) m.add(bev(1.0, 0.055, 0.03, 0.01), tf([-0.51, y, 0.025]), "#cfc1a7"); m.at(ID);
});
/** a porch roof on two rose-grown posts: it frames both views */
const canopy = mold((m) => {
  for (const s of [-1, 1]) { const x = 0.05 + s * 1.18; m.add(bev(0.11, 2.6, 0.11, 0.025), tf([x, 1.3, 0.62]), "#8a5a3c"); m.add(bev(0.2, 0.14, 0.2, 0.03), tf([x, 0.07, 0.62]), STONE, 5); m.bar([x, 2.16, 0.62], [x - s * 0.36, 2.54, 0.62], 0.04, "#7a4e34"); roses(m, [x, 1.3, 0.66], 46, [0.2, 2.4, 0.16], 40 + s, 0.42); roses(m, [x - s * 0.22, 2.46, 0.66], 26, [0.55, 0.3, 0.2], 50 + s, 0.55); }
  m.add(bev(2.62, 0.13, 0.12, 0.03), tf([0.05, 2.62, 0.62]), "#8a5a3c"); roses(m, [0.05, 2.68, 0.68], 46, [2.6, 0.2, 0.16], 60, 0.5); for (let i = 0; i < 9; i++) { const x = -1.0 + i * 0.26, L = 0.1 + 0.2 * hash(i + 2) * (Math.abs(i - 4) / 4); m.bar([x, 2.58, 0.68], [x + 0.03, 2.56 - L, 0.7], 0.006, "#4f8a45"); for (let j = 0; j < 4; j++) for (const q of [-1, 1]) m.add(leafG, tf([x + 0.03 * j / 3, 2.55 - L * (j / 3), 0.7], 0.075, [0.3 * q, 0.4 * q, q * (1.9 + 0.2 * j)]), j % 2 ? "#5f9a48" : "#4f8a45", 7); }
});
const hall = mold((m) => { // what the open door shows: kept bright and simple
  m.at(tf([PX, 0, PZ])); const z0 = -2.75; m.add(CUBE, tf([DX, 1.05, z0], [2.4, 2.3, 0.05]), "#c97b3c", 12); for (const s of [-1, 1]) m.add(CUBE, tf([DX + s * 1.15, 1.05, -1.5], [0.05, 2.3, 2.5]), s > 0 ? "#b0652e" : "#a55c2b", 12); m.add(CUBE, tf([DX, 0.0, -1.5], [2.4, 0.05, 2.55]), "#8f5228", 12); m.add(CUBE, tf([DX, 2.0, -1.5], [2.4, 0.05, 2.5]), "#c98a4e", 12);
  for (let i = 0; i < 9; i++) m.add(CUBE, tf([DX - 1.05 + i * 0.262, 1.3, z0 + 0.03], [0.05, 1.4, 0.01]), "#d98f52", 12); m.add(CUBE, tf([DX, 0.58, z0 + 0.04], [2.3, 0.07, 0.05]), "#7a4424", 12); m.add(CUBE, tf([DX, 0.3, z0 + 0.03], [2.3, 0.55, 0.02]), "#9a5c30", 12);
  m.add(CUBE, tf([DX - 0.42, 1.28, z0 + 0.06], [0.36, 0.44, 0.03]), "#6b3a1e", 12); m.add(CUBE, tf([DX - 0.42, 1.28, z0 + 0.08], [0.28, 0.36, 0.02]), "#ecc792", 12); m.add(BEAD, tf([DX - 0.42, 1.26, z0 + 0.1], [0.09, 0.09, 0.015]), "#e07a2c", 12); m.add(CUBE, tf([DX + 0.02, 1.45, z0 + 0.06], [0.24, 0.2, 0.03]), "#6b3a1e", 12); m.add(CUBE, tf([DX + 0.02, 1.45, z0 + 0.08], [0.18, 0.14, 0.02]), "#a9c0a0", 12);
  m.add(CUBE, tf([DX + 0.62, 0.75, z0 + 0.22], [0.34, 1.5, 0.28]), "#6e3b20", 12); m.add(TUBE, tf([DX + 0.62, 1.22, z0 + 0.37], [0.125, 0.02, 0.125], [PI / 2, 0, 0]), "#ffe2ae", 12, 0, 1.3); m.add(CUBE, tf([DX + 0.62, 0.62, z0 + 0.37], [0.18, 0.55, 0.01]), "#d9964c", 12);
  m.add(bev(0.6, 0.34, 0.5, 0.12), tf([DX - 0.72, 0.3, -2.1], 1, [0, 0.5, 0]), "#7f9c6a", 12); m.add(bev(0.6, 0.72, 0.2, 0.09), tf([DX - 0.82, 0.55, -2.3], 1, [-0.15, 0.5, 0]), "#8aa873", 12); m.bar([DX - 0.2, 0, -2.45], [DX - 0.2, 1.05, -2.45], 0.018, "#5a3020", LOG, 12); m.add(new THREE.CylinderGeometry(0.11, 0.22, 0.24, 18), tf([DX - 0.2, 1.12, -2.45]), "#ffcf86", 12, 0, 1.9); m.add(TUBE, tf([DX, 0.035, -1.3], [0.62, 0.012, 0.5]), "#c9543f", 12); m.add(TUBE, tf([DX, 0.045, -1.3], [0.46, 0.012, 0.36]), "#e6b26a", 12);
});
const doorLeaf = mold((m) => { const disc = norm01(new THREE.CircleGeometry(DR - 0.02, 40)); for (const s of [1, -1]) m.add(disc, tf([DR, DY0, s * 0.035], 1, [0, s > 0 ? 0 : PI, 0]), "#3c8076", 9, 3); m.add(new THREE.CylinderGeometry(DR - 0.02, DR - 0.02, 0.07, 40, 1, true), tf([DR, DY0, 0], 1, [PI / 2, 0, 0]), "#2f665e"); m.add(new THREE.TorusGeometry(DR - 0.07, 0.03, 6, 40), tf([DR, DY0, 0.035], [1, 1, 0.8]), "#2f6a61"); for (const y of [0.42, 1.12]) m.add(bev(0.72, 0.055, 0.02, 0.01), tf([0.42, y, 0.05]), "#33303a"); m.add(ORB, tf([DR + 0.45, DY0, 0.085], 0.05), "#e0a63c"); m.add(new THREE.CircleGeometry(0.15, 22), tf([DR, DY0 + 0.32, 0.045]), "#4a3226", 4, 0.02); m.add(RING, tf([DR, DY0 + 0.32, 0.045], [0.165, 0.165, 0.25]), "#c9964a"); m.add(new THREE.TorusGeometry(0.07, 0.014, 6, 16), tf([DR, DY0 - 0.05, 0.065]), "#e0a63c"); });
const farTown = mold((m) => {
  // the hillside under the garden, the valley, the far slope
  m.add(grid(56, 60, (u, v) => { const x = lerp(-75, 75, u), z = lerp(3.4, 175, v * v * 0.55 + v * 0.45); return [x, townY(x, z) - 0.06 - (Math.abs(x) < 9 && z > 17 && z < 58 ? 0.25 : 0), z]; }, true), ID, "#57743f", 3);
  for (let i = 0; i < 34; i++) { const z = 3.95 + i * 0.42, x = 0.5 * Math.sin(i * 0.3), y = townY(x, z); m.add(bev(1.35, 0.2, 0.46, 0.04), tf([x, y + 0.02, z]), "#b3a391", 5, i, 0.8 + 0.3 * hash(i)); }
  let n = 0; const put = (x: number, z: number, ry: number, fl: number, w = 2.7 + 0.8 * hash(n)) => { n++; house(m, { x, z, y: townY(x, z) - 0.15, ry, w, d: 2.7 + 0.7 * hash(n + 0.3), fl, rise: 1.2 + 0.5 * hash(n + 0.7), wall: WALLS[Math.floor(hash(n * 1.7) * 9.99)], roof: ROOFS[Math.floor(hash(n * 2.3) * 4.99)], front: hash(n * 3.1) > 0.6, seed: 100 + n, lod: 2, lights: 0.8 }); };
  // both sides of the main street, facing it
  for (let z = 21; z < 60; z += 3.7) for (const s of [-1, 1]) { const x = mainX(z) + s * (z > 35 && z < 45 ? 8.2 : 4.4); put(x + s * 1.2 * 0, z, -s * PI / 2 + PI + (s > 0 ? PI : PI) + 0.06 * (hash(z) - 0.5), 2 + Math.floor(hash(z + s) * 1.99), 3.3); put(x + s * (5.4 + hash(z)), z + 1.3, PI + 0.2 * (hash(z + 5) - 0.5), 2 + Math.floor(hash(z * 2 + s) * 1.9)); }
  for (let z = 22; z < 58; z += 5.2) for (const s of [-1, 1]) for (let i = 0; i < 2 + z / 22; i++) put(mainX(z) + s * (14.5 + i * 4.3 + hash(z + i)), z + 2 * hash(i + z), PI + 0.5 * (hash(z * 3 + i) - 0.5), 1 + Math.floor(hash(z + i * 3) * 2.6));
  // the far slope, row over row
  for (let r = 0; r < 15; r++) { const z = 61 + r * 5.0, half = 12 + z * 0.24; for (let x = -half + 2 * hash(r); x < half; x += 3.5 + 1.3 * hash(x * 3 + r)) { if (Math.abs(x - mainX(z)) < 2.4 || hash(x * 7.7 + r) < 0.09 + 0.012 * r) continue; put(x, z + 1.4 * (hash(x + r) - 0.5), PI + 0.35 * (hash(x * 2 + r) - 0.5), 2 + Math.floor(hash(x * 5 + r) * 1.6)); } }
  // trees between the roofs, tall ones at the garden edge
  for (let i = 0; i < 80; i++) { const z = 24 + 112 * hash(i * 1.9), x = (hash(i * 3.3) - 0.5) * (34 + z * 0.6); if (Math.abs(x - mainX(z)) > 6.5) tree(m, x, townY(x, z), z, 1.5 + hash(i), i, i % 2 === 0, true); }
  for (const [x, z, s, k] of [[3.4, 6.2, 1.35, 1], [4.3, 7.4, 1.7, 1], [-3.7, 6.6, 1.5, 1], [-4.9, 7.6, 1.9, 0], [6.0, 9.2, 2.0, 0], [2.7, 9.6, 1.4, 1], [-3.2, 10.4, 1.4, 1]] as [number, number, number, number][]) tree(m, x, townY(x, z), z, s, x + 9, k === 1);
  // the church with the clock
  { const x = 7.6, z = 67, y = townY(x, z) - 0.4; m.at(tf([x, y, z], 1.15, [0, PI + 0.1, 0])); m.add(CUBE, tf([0, 5.5, 0], [3.0, 11, 3.0]), "#dcc6a2", 5, 3); m.add(CUBE, tf([0, 11.1, 0], [3.4, 0.35, 3.4]), "#b9a58c"); m.add(new THREE.ConeGeometry(2.4, 5.4, 4), tf([0, 13.9, 0], 1, [0, PI / 4, 0]), "#8f4a3c"); m.add(ORB, tf([0, 16.8, 0], 0.22), "#f0bb4a"); m.add(new THREE.CircleGeometry(0.98, 26), tf([0, 8.6, 1.52]), "#e8a550", 8, 0, 0.62); m.add(new THREE.TorusGeometry(1.0, 0.11, 6, 28), tf([0, 8.6, 1.52]), "#5a3c30"); m.bar([0, 8.6, 1.58], [0.34, 9.05, 1.58], 0.06, "#3a2620"); m.bar([0, 8.6, 1.58], [-0.1, 9.35, 1.58], 0.045, "#3a2620"); for (const s of [-0.62, 0.62]) m.add(arch(0.6, 1.5), tf([s, 5.2, 1.53]), "#5a4438", 4, 0.1); m.add(arch(1.0, 2.2), tf([0, 0.5, 1.53]), "#5a4438", 4, 0.03); m.add(CUBE, tf([-3.6, 2.6, -0.4], [4.6, 5.2, 3.4]), "#dcc6a2", 5, 4); for (let i = 0; i < 3; i++) m.add(arch(0.75, 2.4), tf([-2.2 - i * 1.4, 1.4, 1.33]), "#5a4438", 4, 0.02 + i * 0.05); roof(m, tf([-3.6, 5.2, -0.4]), { L: 5.0, span: 3.4, rise: 2.0, over: 0.35, sag: 0.05, nu: 3, nv: 2 }, ROOFS[1], 4, false, STONE); m.at(ID); }
  // street lamps
  for (const p of LAMPS) { m.at(tf(p)); m.add(LOG, tf([0, 1.3, 0], [0.05, 2.6, 0.05]), "#2f3140"); m.add(BEAD, tf([0, 2.75, 0], [0.17, 0.22, 0.17]), "#ff9d3c", 8); m.add(CONE, tf([0, 3.02, 0], [0.24, 0.16, 0.24]), "#2f3140"); }
  // mountains
  m.at(ID); for (const [z0, h0, c, sd] of [[185, 27, "#3a3c78", 5], [260, 47, "#5a5798", 11]] as [number, number, string, number][]) m.add(grid(120, 3, (u, v) => { const x = lerp(-1.1, 1.1, u) * z0, h = h0 * (0.72 + 0.62 * vnoise(u * 11 + sd, sd) + 0.22 * vnoise(u * 34, sd + 2) + 0.09 * vnoise(u * 90, sd + 5)); return [x, v * h, z0 + 14 * v]; }, true), ID, c, 0);
});
const upRoad = mold((m) => { m.add(grid(4, 60, (u, v) => { const z = lerp(50, 133, v); return [mainX(z) + (u * 2 - 1) * lerp(2.45, 1.9, smooth(v * 6)), townY(mainX(z), z) + 0.14, z]; }, true), ID, "#6f6c80", 3); for (let i = 0; i < m.k.length / 4; i++) m.k[i * 4 + 1] = (i % 5) / 4; });
const LAMPS: V3[] = [...Array.from({ length: 13 }).flatMap((_, i) => { const z = 20 + i * 3.2; return [-1, 1].map((s) => { const w = z > 35 && z < 45 ? 5.6 : 2.6; return [mainX(z) + s * w, TY, z + (s > 0 ? 1.5 : 0)] as V3; }); }), ...Array.from({ length: 14 }).map((_, i) => { const z = 62 + i * 5; return [mainX(z) + (i % 2 ? 1.5 : -1.5), townY(mainX(z), z), z] as V3; })];
const townStreet = mold((m) => { const w = (z: number) => 2.5 + 3.6 * smooth((z - 33) / 4) * (1 - smooth((z - 43) / 4)); m.add(grid(8, 50, (u, v) => { const z = lerp(16.5, 61, v); return [mainX(z) + (u * 2 - 1) * w(z), TY + 0.02, z]; }, true), ID, "#8f8278", 0); for (let i = 0; i < m.k.length; i += 4) m.k[i + 1] = 0.6; });
/** places high over the roofs, seen from the porch: start the words here. i = 0.. any number */
export const townSpot = (i: number): V3 => { const z = 24 + 78 * Math.pow(hash(i * 2.17 + 1), 0.8), x = (hash(i * 3.71 + 2) - 0.5) * (12 + z * 0.42); return [x, townY(x, z) + 4.5 + 2 * hash(i), z]; };
const spillG = once(() => { const g = grid(8, 10, (u, v) => [0.35 + (u - 0.5) * lerp(1.25, 3.0, v), 0.03, lerp(-0.62, 2.5, v)], true), P = g.attributes.uv, c = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const k = 0.34 * Math.pow(1 - P.getY(i), 1.6) * smooth((0.5 - Math.abs(P.getX(i) - 0.5)) * 3.4); c.set([k, k * 0.52, k * 0.16], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g; });
const ADDV = once(() => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
export type PorchProps = { t: number; gate?: boolean; open?: number; dusk?: number; wet?: number; rain?: number; view?: "front" | "back"; frame?: boolean; children?: React.ReactNode };
export const Porch: React.FC<PorchProps> = ({ t, open = 0, dusk = 1, wet = 1, rain = 0, view = "front", frame = true, gate = true, children }) => {
  const back = view === "back", base = mood(DAY, DUSK, dusk), m: Mood = back ? { ...base, sun: [-0.13, 0.035, 0.99], key: [-0.75, 0.75, -0.3], kI: base.kI * lerp(1, 0.62, dusk), col: hexmix(base.col, "#86a4ff", 0.7 * dusk), fd: lerp(0.004, 0.0048, dusk), fog: hexmix("#cfe2ea", "#54599c", dusk), gnd: hexmix(base.gnd, "#39406e", dusk), sky: hexmix(base.sky, "#8fa6ee", dusk), hI: base.hI * lerp(0.9, 0.46, dusk), cover: 0.04 * dusk } : { ...base, key: [-0.55, 0.8, 0.5], hI: base.hI * lerp(1, 1.3, dusk), gnd: hexmix(base.gnd, "#a87a5c", 0.6 * dusk), fd: 0.02 }, lit = Math.max(smooth(dusk / 0.6), 0);
  const halos: Puff[] = back ? [...LAMPS.map((p, i) => ({ p: [p[0], p[1] + 2.75, p[2]] as V3, s: 1.5, o: 0.42 * lit, c: "#ff9440", r: i })), ...[-1, 1].map((s) => ({ p: [s * 0.68, 1.03, GATE[2]] as V3, s: 0.42, o: 0.5 * lit, c: "#ff9a48" })), { p: [7.6, 0.2 + townY(7.6, 67) + 9.4, 64.6] as V3, s: 4.2, o: 0.4 * lit, c: "#ffb060" }] : [{ p: [PX + DX + DR + 0.32, 1.42, PZ + 0.3], s: 0.5, o: 0.5 * lit, c: "#ff9a48" }, { p: [PX + DX, 0.95, PZ - 0.1], s: 1.5, o: 0.2 * open, c: "#ff9a48" }, { p: [PX + WX, 1.3, PZ + 0.2], s: 0.95, o: 0.24 * lit, c: "#ff9440" }];
  return (
    <>
      <Light t={t} m={m} lit={lit} wet={wet} rain={rain} mir={wet > 0.02} size={back ? 9 : 5} at={[0, 0, back ? 3 : 0]} env="dusk" inI={0.5 + 0.55 * lit} winI={back ? 2.3 : 1} />
      <pointLight position={back ? [0.35, 1.35, -1.5] : [0.4, 1.15, -0.5]} color="#ff9a4a" intensity={(back ? 4.2 : 5.0 * open + 1.2) * (0.35 + 0.65 * lit)} distance={back ? 6.5 : 6} decay={1.6} />
      <Ground g={back ? pathBack : pathFront} mirror={!back && wet > 0.02} />
      <Baked g={garden} two />{gate && <Baked g={gateLeaf} two />}{frame && <Baked g={canopy} two />}
      {!back && <group position={[PX, 0, PZ]}><Baked g={cottageG} two /><group position={[DX - DR, 0, -0.14]} rotation={[0, 1.95 * open, 0]}><Baked g={doorLeaf} /></group></group>}
      {!back && open > 0.001 && <Baked g={hall} cast={false} />}
      {back && <><Baked g={farTown} cast={false} /><Ground g={upRoad} /><Ground g={townStreet} y={TY + 0.02} mirror={wet > 0.02} /></>}
      {(back || open > 0.01) && <mesh geometry={spillG()} material={ADDV()} scale={[1, 1, back ? 0.62 : lerp(0.5, 1, open)]} renderOrder={3} visible={open > 0.01} />}
      {children}
      <Puffs glow max={64} list={halos} />
      {back && <Puffs max={40} list={[...Array.from({ length: 5 }).flatMap((_, j) => Array.from({ length: 5 }).map((__, i) => { const u = (t * 0.07 + i / 5 + j * 0.13) % 1, [x, z] = [[-7, 34], [10, 44], [-12, 58], [4, 78], [-16, 88]][j]; return { p: [x + 2.2 * u * u, townY(x, z) + 6 + 5 * u, z] as V3, s: 0.5 + 1.8 * u, o: 0.28 * smooth(u / 0.2) * (1 - u), c: "#a99ac4", r: i + u } as Puff; })), ...Array.from({ length: 9 }).map((_, i) => ({ p: [((i * 7.3 + t * 0.5) % 50) - 25, TY + 1.5 + 2 * hash(i), 28 + 34 * hash(i * 2)] as V3, s: 6 + 4 * hash(i), o: 0.07, c: hexmix("#d5e2ea", "#6f86c8", dusk), r: i }))]} />}
      <Puffs glow max={30} list={Array.from({ length: 26 }).map((_, i) => { const u = (t * (0.05 + 0.04 * hash(i)) + hash(i * 3)) % 1; return { p: [2.6 * (hash(i + 1) - 0.5) + 0.12 * Math.sin(t * 0.9 + i), 0.15 + 1.9 * u, 0.2 + 2.6 * hash(i + 6)] as V3, s: 0.012 + 0.014 * hash(i + 2), o: 1.0 * Math.sin(PI * u) * (0.6 + 0.4 * Math.sin(t * 3 + i * 5)) * lit, c: "#ffd489" }; })} />
      <Rain k={rain} at={[0, 0, back ? 2 : 0.8]} box={[6, 4.4, 6]} />
    </>
  );
};

/* ================= PIP'S ROOM ================= */
const RZ = -1.55, WINX = 0.1, WINY = 0.8, WINW = 1.74, WINH = 1.36;
const DEN_C: V3 = [1.72, 1.55, -10.9], DEN_S = 1.15;
/** the middle of Nan's window as the room sees it */
export const DEN_NAN: V3 = [DEN_C[0] + WX * DEN_S, DEN_C[1] + (WY + WH / 2) * DEN_S, DEN_C[2]];
const denHill = (x: number, z: number) => { const d = Math.hypot((x - 1.7) / 7, (z + 12) / 7.5); return 1.55 * smooth(1.5 - d) - 1.6 * smooth(d - 0.9) + 0.12 * Math.sin(x * 1.3 + z); };
const denOut = mold((m) => {
  m.add(grid(40, 26, (u, v) => { const x = lerp(-22, 24, u), z = lerp(-2.2, -34, v); return [x, denHill(x, z) - 0.02, z]; }, false), ID, "#86a84e", 3);
  for (let i = 0; i < 16; i++) { const z = -10.3 + i * 0.42, x = 2.35 - 0.12 * i + 0.3 * Math.sin(i * 0.6); m.add(bev(0.72, 0.1, 0.34, 0.03), tf([x, denHill(x, z) + 0.02, z]), "#cdbb9f", 5, i); }
  for (let i = 0; i < 22; i++) { const x = -1.6 + i * 0.34, z = -9.6 - 0.06 * (i - 10) ** 2 * 0.3; if (Math.abs(x - 2.35) < 0.45) continue; m.add(bev(0.09, 0.5, 0.05, 0.02), tf([x, denHill(x, z) + 0.2, z]), "#e8dcc6"); m.add(CUBE, tf([x, denHill(x, z) + 0.24, z - 0.03], [0.36, 0.05, 0.03]), "#dccfb6"); }
  ([[-2.4, -11.5, 1.5, 0], [-3.6, -13, 1.8, 1], [5.6, -12.5, 1.6, 1], [6.4, -11.4, 1.5, 0], [-1.6, -15.5, 1.7, 1], [5.0, -9.2, 0.8, 0], [-5.4, -10, 1.3, 0], [8, -14, 1.9, 1]] as [number, number, number, number][]).forEach(([x, z, s, k], i) => tree(m, x, denHill(x, z), z, s, i + 3, k === 1, i > 3));
  ([[-3.9, -7.4, 0.35], [-6.8, -8.8, 0.3], [5.4, -6.4, -0.4], [-2.2, -19, 0.1], [8.8, -9, -0.4], [-9, -15, 0.3]] as V3[]).forEach(([x, z, ry], i) => house(m, { x, z, y: denHill(x, z) - 2.2 + (i === 3 ? 1.2 : 0), ry, w: 2.6, d: 2.6, fl: 2, rise: 1.4, wall: WALLS[(i * 3) % 10], roof: ROOFS[i % 5], shut: SHUT[i % 6], seed: 70 + i, lod: 1, front: i % 2 === 0, lights: 0.3 }));
});
const denRoom = mold((m) => {
  const wall = new THREE.Shape(); wall.moveTo(-2.1, 0); wall.lineTo(2.1, 0); wall.lineTo(2.1, 2.6); wall.lineTo(-2.1, 2.6); wall.closePath(); const h = new THREE.Path(), a = WINX - WINW / 2, b = WINX + WINW / 2; h.moveTo(a, WINY); h.lineTo(a, WINY + WINH); h.lineTo(b, WINY + WINH); h.lineTo(b, WINY); h.closePath(); wall.holes.push(h);
  m.add(extr(wall, 0.2), tf([0, 0, RZ - 0.2]), "#5fa396", 1, 2); for (const s of [-1, 1]) m.add(CUBE, tf([s * 2.15, 1.3, 0.8], [0.1, 2.6, 5]), "#5a9b8f", 1, 3); m.add(CUBE, tf([0, 2.65, 0.8], [4.4, 0.1, 5]), "#e4d7bd");
  for (let i = 0; i < 17; i++) if (Math.abs(-1.98 + i * 0.25 - WINX) > WINW / 2 + 0.1) m.add(CUBE, tf([-1.98 + i * 0.25, 1.7, RZ + 0.004], [0.012, 1.8, 0.006]), "#79b9aa"); m.add(bev(4.2, 0.1, 0.03, 0.01), tf([0, 0.62, RZ + 0.015]), "#e2d6bd"); m.add(CUBE, tf([0, 0.3, RZ + 0.01], [4.2, 0.6, 0.02]), "#d7cbb0"); for (let i = 0; i < 22; i++) m.add(CUBE, tf([-2 + i * 0.19, 0.3, RZ + 0.022], [0.012, 0.56, 0.006]), "#b9ac92"); m.add(bev(4.2, 0.12, 0.05, 0.015), tf([0, 0.06, RZ + 0.03]), "#e2d6bd");
  for (let i = 0; i < 15; i++) m.add(bev(0.28, 0.05, 4.6, 0.008), tf([-1.96 + i * 0.28, -0.026, 0.75]), "#b9834f", 0, 0, 0.84 + 0.28 * hash(i));
  // window: frame, two bars, a rail above, a deep sill
  const F = "#e6dcc6", c = WINY + WINH / 2; for (const s of [-1, 1]) m.add(bev(0.1, WINH + 0.2, 0.26, 0.02), tf([WINX + s * (WINW / 2 + 0.02), c, RZ - 0.06]), F); m.add(bev(WINW + 0.24, 0.1, 0.26, 0.02), tf([WINX, WINY + WINH + 0.03, RZ - 0.06]), F); m.add(bev(WINW + 0.36, 0.07, 0.42, 0.025), tf([WINX, WINY - 0.03, RZ + 0.0]), F); for (const s of [-1, 1]) m.add(bev(0.05, WINH, 0.06, 0.012), tf([WINX + s * WINW / 6, c, RZ - 0.1]), F); 
  // curtains
  for (const s of [-1, 1]) m.add(grid(18, 12, (u, v) => { const w = 0.4 - 0.12 * Math.sin(PI * Math.min(1, v * 1.35)), x = WINX + s * (WINW / 2 + 0.24 - (u - 0.15) * w * 1.5 + 0.06); return [x, WINY + WINH + 0.2 - v * (WINH + 0.45), RZ + 0.09 + 0.035 * Math.sin(u * 26) * (0.5 + 0.5 * v)]; }, s < 0, (u, v) => [u, v * 0.35]), ID, "#e88f5f", 11); m.bar([WINX - 1.35, WINY + WINH + 0.22, RZ + 0.09], [WINX + 1.35, WINY + WINH + 0.22, RZ + 0.09], 0.02, "#b98a4a", TUBE);
  // desk: the front right leg at x 0.42, z -0.2 is the one
  const W = "#a8683c"; m.add(bev(1.1, 0.055, 0.86, 0.02), tf([0, 0.592, -0.6]), W); m.add(bev(1.0, 0.13, 0.74, 0.015), tf([0, 0.51, -0.6]), "#96582f"); m.add(bev(0.42, 0.095, 0.02, 0.01), tf([0, 0.51, -0.222]), "#b87848"); m.add(ORB, tf([0, 0.51, -0.2], 0.018), "#e0b050"); for (const s of [-1, 1]) for (const z of [-0.2, -0.98]) { m.add(new THREE.CylinderGeometry(0.036, 0.024, 0.5, 12), tf([s * 0.42, 0.25, z + (z > -0.5 ? 0 : 0)]), "#96582f"); m.add(ORB, tf([s * 0.42, 0.08, z], [0.036, 0.022, 0.036]), "#b87848"); }
  // on the desk: lamp, pencils, paper, books, ink
  m.add(TUBE, tf([-0.43, 0.635, -0.84], [0.075, 0.015, 0.075]), "#c8503c"); m.bar([-0.43, 0.63, -0.84], [-0.49, 0.86, -0.9], 0.011, "#c8503c", TUBE); m.bar([-0.49, 0.86, -0.9], [-0.36, 1.01, -0.83], 0.011, "#c8503c", TUBE); m.add(new THREE.CylinderGeometry(0.03, 0.085, 0.1, 16, 1), tf([-0.33, 0.99, -0.8], 1, [0.3, 0, 0.7]), "#d65a44"); m.add(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 14), tf([0.44, 0.67, -0.86]), "#5f93b8"); ["#e8b23c", "#d9513f", "#5b9a5a", "#4f79b8", "#b06fd0"].forEach((k, i) => { const a = i * 1.3; m.bar([0.44, 0.65, -0.86], [0.44 + 0.045 * Math.cos(a), 0.82 + 0.02 * i, -0.86 + 0.045 * Math.sin(a)], 0.0075, k); }); for (let i = 0; i < 4; i++) m.add(CUBE, tf([0.2 + 0.01 * i, 0.622 + i * 0.003, -0.78], [0.2, 0.002, 0.26], [0, 0.1 * i, 0]), "#e6e0d2"); [["#5b7fa8", 0], ["#c9693f", 0.05], ["#6f9a5c", 0.095]].forEach(([k, y], i) => { m.add(bev(0.24, 0.042, 0.17, 0.008), tf([-0.2 - 0.01 * i, 0.642 + (y as number), -0.88], 1, [0, 0.15 * i - 0.1, 0]), k as string); });
  // rug, bed with a patched quilt, shelf, toy box
  for (const [r, c1] of [[0.86, "#c9584a"], [0.72, "#e8c98e"], [0.58, "#4f938a"], [0.42, "#e8c98e"], [0.24, "#d9743f"]] as [number, string][]) m.add(TUBE, tf([-0.05, 0.004 + (0.86 - r) * 0.012, 0.72], [r, 0.012, r * 0.72]), c1);
  m.add(bev(0.95, 0.22, 1.9, 0.05), tf([-1.62, 0.2, -0.45]), "#96582f"); m.add(bev(0.98, 0.62, 0.08, 0.04), tf([-1.62, 0.42, -1.42]), "#a8683c"); m.add(bev(0.9, 0.2, 1.8, 0.09), tf([-1.62, 0.38, -0.45]), "#e6ddc8"); m.add(bev(0.6, 0.16, 0.34, 0.075), tf([-1.62, 0.52, -1.12], 1, [0.2, 0, 0]), "#e8e0d0"); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) m.add(bev(0.25, 0.07, 0.26, 0.03), tf([-1.99 + i * 0.245, 0.485 + 0.01 * hash(i + j * 4), -0.62 + j * 0.255]), ["#d96a4a", "#e8bf6a", "#5f9f95", "#e0a08a", "#7f93c4"][(i * 2 + j) % 5]); for (let j = 0; j < 5; j++) m.add(bev(0.05, 0.26, 0.26, 0.02), tf([-1.14, 0.36, -0.62 + j * 0.255]), ["#5f9f95", "#e0a08a", "#d96a4a", "#7f93c4", "#e8bf6a"][j]);
  for (const y of [1.55, 1.95]) m.add(bev(0.75, 0.04, 0.2, 0.01), tf([1.66, y, RZ + 0.1]), "#a8683c"); for (let i = 0; i < 8; i++) m.add(bev(0.05 + 0.02 * hash(i), 0.2 + 0.08 * hash(i + 3), 0.14, 0.008), tf([1.38 + i * 0.076, 1.69 + 0.03 * hash(i + 3), RZ + 0.1], 1, [0, 0, i === 7 ? -0.25 : 0]), ["#c9584a", "#5f93b8", "#e8bf6a", "#6f9a5c", "#b06fd0"][i % 5]); m.add(BALL, tf([1.5, 2.06, RZ + 0.1], 0.085), "#6fa3c4"); m.add(TUBE, tf([1.5, 1.98, RZ + 0.1], [0.05, 0.02, 0.05]), "#b98a4a"); m.add(CONE, tf([1.78, 2.06, RZ + 0.1], [0.07, 0.17, 0.07]), "#d9743f"); m.add(bev(0.62, 0.38, 0.4, 0.03), tf([1.7, 0.19, -1.2]), "#d9a04a"); m.add(bev(0.66, 0.07, 0.44, 0.03), tf([1.7, 0.41, -1.2]), "#c9873a"); for (const [x, c1] of [[1.55, "#d9513f"], [1.78, "#5f93b8"]] as [number, string][]) m.add(ORB, tf([x, 0.52, -1.18], 0.095), c1);
  // on the sill
  m.add(new THREE.CylinderGeometry(0.075, 0.055, 0.11, 14), tf([0.78, 0.86, RZ + 0.07]), TERRA); tuft(m, [0.78, 0.91, RZ + 0.07], 0.1, 22, 5, 0.085); for (const s of [-1, 0, 1]) m.add(BEAD, tf([0.78 + s * 0.055, 1.02 + 0.02 * s * s, RZ + 0.1], 0.027), FLOWERS[0]);
});
/** the cross bar of the big window, on its own so a shot from the garden can leave it out */
const denBar = mold((m) => { m.add(bev(WINW, 0.05, 0.06, 0.012), tf([WINX, WINY + WINH * 0.8, RZ - 0.1]), "#e6dcc6"); });
const drawings = once(() => {
  const c = document.createElement("canvas"); c.width = c.height = 768; const x = c.getContext("2d")!; x.lineCap = "round"; x.lineJoin = "round";
  const at = (i: number, f: () => void) => { x.save(); x.translate((i % 2) * 384, Math.floor(i / 2) * 384); x.beginPath(); x.rect(0, 0, 384, 384); x.clip(); x.fillStyle = ["#e9dfc8", "#dfe6dc", "#ece0c4", "#e4dbe2"][i]; x.fillRect(0, 0, 384, 384); f(); x.restore(); };
  const blob = (X: number, Y: number, r: number, col: string) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU, q = r * (1 + 0.05 * Math.sin(a * 3 + X)); x.lineTo(X + q * Math.cos(a), Y + q * Math.sin(a)); } x.fill(); }, ln = (col: string, w: number, p: number[]) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); }, face = (X: number, Y: number) => { blob(X - 18, Y - 8, 7, "#2b2a35"); blob(X + 18, Y - 8, 7, "#2b2a35"); x.strokeStyle = "#2b2a35"; x.lineWidth = 6; x.beginPath(); x.arc(X, Y + 6, 20, 0.2, PI - 0.2); x.stroke(); };
  at(0, () => { ln("#6d9a4a", 16, [20, 330, 364, 326]); blob(128, 220, 62, "#e87f2c"); face(128, 220); ln("#5b8f43", 14, [128, 158, 150, 128]); blob(258, 236, 50, "#d96a26"); blob(258, 182, 24, "#b9b4b0"); face(258, 236); ln("#2b2a35", 8, [186, 250, 212, 256]); for (const [a, b] of [[108, 280], [148, 280], [242, 284], [276, 284]]) ln("#2b2a35", 8, [a, b, a, 324]); blob(330, 60, 34, "#ecb935"); });
  at(1, () => { ln("#6d9a4a", 60, [-20, 400, 120, 330, 220, 290, 330, 330, 420, 400]); x.fillStyle = "#e2c79a"; x.fillRect(150, 170, 130, 120); x.fillStyle = "#c8553a"; x.beginPath(); x.moveTo(128, 176); x.lineTo(214, 92); x.lineTo(302, 176); x.fill(); blob(190, 226, 22, "#f0b638"); blob(248, 252, 26, "#3f7d74"); ln("#8fa3c4", 10, [80, 90, 110, 78, 140, 92]); });
  at(2, () => { ln("#5b8f43", 14, [192, 350, 196, 200]); ln("#5b8f43", 18, [194, 290, 240, 262]); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; blob(196 + 62 * Math.cos(a), 150 + 62 * Math.sin(a), 32, "#e8596f"); } blob(196, 150, 38, "#efb834"); });
  at(3, () => { x.fillStyle = "#d9485a"; x.beginPath(); x.moveTo(192, 310); x.bezierCurveTo(20, 190, 90, 60, 192, 140); x.bezierCurveTo(294, 60, 364, 190, 192, 310); x.fill(); ln("#e9dfc8", 12, [140, 160, 126, 186]); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshLambertMaterial({ map: t });
});
const sheetG = [0, 1, 2, 3].map((i) => grid(4, 4, (u, v) => [u - 0.5, 0.5 - v, 0.03 * (u - 0.5) ** 2 + 0.05 * v * v], true, (u, v) => [((i % 2) + u) / 2, 1 - (Math.floor(i / 2) + v) / 2]));
const shaftG = once(() => { const D = [-0.36, -0.78, 0.92], pos: number[] = [], col: number[] = [], ix: number[] = []; for (let p = 0; p < 3; p++) for (let q = 0; q < 5; q++) { const x = WINX - WINW / 2 + (p + 0.08 + 0.84 * (q / 4)) * (WINW / 3), b = pos.length / 3; for (const [y, k] of [[WINY + 0.03, 0], [WINY + WINH * 0.77, 0], [WINY + 0.03, 1], [WINY + WINH * 0.77, 1]] as [number, number][]) { const L = k ? (y - 0.02) / 0.78 : 0; pos.push(x + D[0] * L, y + D[1] * L, RZ + D[2] * L); const f = k ? 0.004 : 0.024; col.push(f, f * 0.86, f * 0.6); } ix.push(b, b + 1, b + 3, b, b + 3, b + 2); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); return g; });
/** `nan` goes into her window on the hill (feet at y 0 of the slot, standing just behind the sill). wave 0..1 = her window twinkles */
export const Den: React.FC<{ t: number; wave?: number; nan?: React.ReactNode; children2?: React.ReactNode; children?: React.ReactNode; bar?: boolean }> = ({ t, wave = 0, nan, children2, children, bar = true }) => {
  const m: Mood = { ...DAY, zen: "#5aa0e6", mid: "#a5d2f2", hor: "#ffe6c0", glow: "#ffdf9e", sun: [0.35, 0.3, -0.9], ca: "#fff0dc", cb: "#c0cbe0", key: [0.36, 0.78, -0.92], col: "#ffd79c", kI: 3.4, sky: "#dbe6ff", gnd: "#c98f66", hI: 1.15, env: 0.45, fog: "#dfe8e2", fd: 0.009, rim: "#2a241a" };
  return (
    <>
      <Light t={t} m={m} lit={0.55} size={4.2} at={[0, 0.6, 0]} env="room" inI={1.15} />
      <Baked g={denOut} cast={false} /><Cottage t={t} at={DEN_C} s={DEN_S} ry={-0.06} nan={nan ?? children2} near />
      <Baked g={denRoom} two />{bar && <Baked g={denBar} />}
      {([[-1.12, 1.6, 0.36, 0, 0.05], [-1.62, 1.42, 0.32, 1, -0.07], [-1.55, 1.92, 0.34, 2, 0.06], [1.42, 1.18, 0.34, 3, -0.06]] as [number, number, number, number, number][]).map(([x, y, s, i, r]) => <mesh key={i} geometry={sheetG[i]} material={drawings()} position={[x, y, RZ + 0.03]} rotation={[0, 0, r]} scale={[s, s, 1]} castShadow receiveShadow />)}
      {bar && <mesh geometry={shaftG()} material={ADDV()} renderOrder={57} />}
      {children}
      <Puffs glow max={40} list={[...Array.from({ length: 32 }).map((_, i) => { const u = (t * 0.03 * (0.6 + hash(i)) + hash(i * 3)) % 1; return { p: [1.7 * (hash(i + 1) - 0.55) + 0.06 * Math.sin(t * 0.7 + i), 2.0 - 1.8 * u, -1.35 + 2.1 * hash(i + 6)] as V3, s: 0.008 + 0.009 * hash(i + 2), o: 0.7 * Math.sin(PI * u), c: "#ffe9b8" }; }), { p: [DEN_NAN[0], DEN_NAN[1], DEN_NAN[2] + 0.4] as V3, s: 1.25 + 0.25 * wave * Math.sin(t * 9), o: 0.28 + 0.25 * wave, c: "#ffb050" }]} />
    </>
  );
};

/* ================= THE SHOWER ================= */
const BZ = -0.72, LX = -0.86, HEAD: V3 = [-0.2, 1.82, -0.16];
const showerG = mold((m) => {
  const A = "#4fb3a8", B = "#a9dccf", P = "#ee7f62"; const strip = (y0: number, y1: number, c: string, sd: number, o = 0) => { m.add(CUBE, tf([0.4, (y0 + y1) / 2, BZ - 0.05 + o], [2.6, y1 - y0, 0.1]), c, 10, sd); m.add(CUBE, tf([LX - 0.05 + o, (y0 + y1) / 2, 0.6], [0.1, y1 - y0, 2.7]), c, 10, sd + 1); };
  strip(0, 0.948, A, 1); strip(0.948, 1.106, P, 2, 0.008); strip(1.106, 2.844, B, 3); m.add(bev(2.6, 0.03, 0.03, 0.01), tf([0.4, 1.11, BZ + 0.012]), "#f0c25a"); m.add(bev(0.03, 0.03, 2.6, 0.01), tf([LX + 0.012, 1.11, 0.6]), "#f0c25a");
  for (let i = 0; i < 8; i++) if (i % 2) { const x = -0.79 + 0.079 + i * 0.316; m.add(BEAD, tf([x, 1.027, BZ + 0.012], [0.03, 0.03, 0.008]), "#f4d58a"); for (let j = 0; j < 5; j++) m.add(BEAD, tf([x + 0.036 * Math.cos(j * 1.257), 1.027 + 0.036 * Math.sin(j * 1.257), BZ + 0.01], [0.021, 0.021, 0.006]), "#e6dccb"); }
  // tray
  m.add(CUBE, tf([0.3, -0.02, 0], [2.4, 0.04, 1.6]), "#cfe3df", 10, 5); m.add(bev(2.4, 0.15, 0.12, 0.05), tf([0.3, 0.06, 0.62]), "#e4e0d6"); m.add(CUBE, tf([0.3, -0.06, 1.9], [4, 0.06, 2.6]), "#e79a80", 10, 6); m.add(TUBE, tf([0.28, 0.003, 0.18], [0.07, 0.006, 0.07]), "#b9bec4");
  // round window with morning in it
  m.add(new THREE.CircleGeometry(0.25, 32), tf([0.47, 1.62, BZ + 0.012]), "#bfe0f4", 12, 1, 1.0); m.add(new THREE.TorusGeometry(0.265, 0.035, 10, 32), tf([0.47, 1.62, BZ + 0.02]), "#e4ded0"); m.add(CUBE, tf([0.47, 1.62, BZ + 0.02], [0.5, 0.022, 0.02]), "#e4ded0"); m.add(CUBE, tf([0.47, 1.62, BZ + 0.02], [0.022, 0.5, 0.02]), "#e4ded0");
  // pipes, head, taps
  const I = "#e0b55a"; m.bar([LX + 0.02, 1.98, -0.28], [HEAD[0] - 0.08, 2.02, -0.2], 0.022, I, TUBE); m.bar([HEAD[0] - 0.09, 2.02, -0.2], [HEAD[0], 1.9, -0.16], 0.022, I, TUBE); m.add(new THREE.CylinderGeometry(0.035, 0.125, 0.09, 22), tf([HEAD[0], 1.865, HEAD[2]], 1, [0.05, 0, 0.12]), I); m.add(TUBE, tf([HEAD[0] + 0.004, 1.815, HEAD[2]], [0.118, 0.012, 0.118], [0.05, 0, 0.12]), "#8c7a58"); m.bar([LX + 0.03, 0.9, -0.28], [LX + 0.03, 1.98, -0.28], 0.018, I, TUBE); for (const [y, c] of [[0.92, "#e06a5a"], [0.74, "#5f9fd0"]] as [number, string][]) { m.add(TUBE, tf([LX + 0.045, y, -0.28], [0.055, 0.05, 0.055], [0, 0, PI / 2]), I); for (let i = 0; i < 4; i++) m.add(ORB, tf([LX + 0.08, y + 0.05 * Math.cos(i * 1.571), -0.28 + 0.05 * Math.sin(i * 1.571)], 0.02), c); }
  // shelf and bottles
  m.add(bev(0.56, 0.03, 0.15, 0.012), tf([0.47, 0.72, BZ + 0.09]), "#e4ded0"); const bot = (x: number, h: number, r: number, c: string, k: string) => { m.add(new THREE.CylinderGeometry(r, r * 1.08, h, 16), tf([x, 0.735 + h / 2, BZ + 0.1]), c); m.add(ORB, tf([x, 0.735 + h, BZ + 0.1], [r, r * 0.6, r]), c); m.add(TUBE, tf([x, 0.75 + h + r * 0.6, BZ + 0.1], [r * 0.42, 0.028, r * 0.42]), k); m.add(CUBE, tf([x, 0.735 + h * 0.5, BZ + 0.1 + r * 1.0], [r * 1.1, h * 0.5, 0.01]), "#e8e0d0"); m.add(BEAD, tf([x, 0.735 + h * 0.5, BZ + 0.107 + r], [r * 0.32, r * 0.32, 0.005]), k); }; bot(0.29, 0.17, 0.045, "#ee7f86", "#f4d05a"); bot(0.42, 0.22, 0.04, "#6db4c9", "#ee8a5a"); bot(0.54, 0.14, 0.05, "#f0c04e", "#5f9f95"); m.add(bev(0.13, 0.05, 0.08, 0.02), tf([0.68, 0.76, BZ + 0.1]), "#e59ab8");
  // foam in the corners
  for (let i = 0; i < 74; i++) { const k = i / 74, x = i < 46 ? lerp(-0.78, 1.0, hash(i * 1.7)) : lerp(-0.8, -0.55, hash(i)), z = i < 46 ? lerp(0.3, 0.52, hash(i * 2.9)) : lerp(-0.5, 0.45, hash(i * 3.1)), r = 0.035 + 0.055 * hash(i * 4.3); if (Math.abs(x) < 0.26 && z > 0.36) continue; m.add(SUD, tf([x, r * 0.55 + 0.03 * hash(i + k), z], r), "#dce8ea"); for (let j = 0; j < 3; j++) m.add(SUD, tf([x + r * 0.9 * Math.cos(j * 2.1 + i), r * (0.35 + 0.5 * hash(i + j)), z + r * 0.8 * Math.sin(j * 2.1 + i)], r * (0.45 + 0.25 * hash(i * 2 + j))), "#e4eef0"); }
});
const curtainG = mold((m) => { m.add(grid(56, 16, (u, v) => { const w = lerp(0.36, 0.5, v * v); return [0.36 + (u - 0.0) * w + 0.03 * v * Math.sin(u * 9), 2.08 - 1.98 * v, 0.5 + (0.045 + 0.02 * v) * Math.sin(u * 44) + 0.05 * v * Math.sin(u * 5)]; }, true, (u, v) => [u * 0.4, v * 0.45]), ID, "#f3b84e", 11); m.bar([LX, 2.12, 0.5], [1.7, 2.12, 0.5], 0.018, "#e0b55a", TUBE); for (let i = 0; i < 8; i++) m.add(new THREE.TorusGeometry(0.032, 0.007, 6, 14), tf([0.37 + i * 0.048, 2.11, 0.5], 1, [0, PI / 2, 0]), "#e0b55a"); for (let i = 0; i < 34; i++) { const v = 0.06 + 0.88 * hash(i * 2.1), u = 0.05 + 0.9 * hash(i * 3.7), w = lerp(0.36, 0.5, v * v); m.add(BEAD, tf([0.36 + u * w + 0.03 * v * Math.sin(u * 9), 2.08 - 1.98 * v, 0.505 + (0.045 + 0.02 * v) * Math.sin(u * 44) + 0.05 * v * Math.sin(u * 5)], [0.024, 0.024, 0.01]), i % 2 ? "#e8795a" : "#e6dccb"); } });
const duckG = mold((m) => { const y = "#f4c22e"; m.add(BALL, tf([0, 0.06, 0], [0.085, 0.062, 0.07]), y); m.add(BALL, tf([-0.045, 0.145, 0], 0.052), y); m.add(CONE, tf([0.082, 0.098, 0], [0.03, 0.07, 0.035], [0, 0, -0.9]), y); m.add(BALL, tf([-0.1, 0.135, 0], [0.028, 0.012, 0.026]), "#ee7a2e"); for (const s of [-1, 1]) { m.add(BALL, tf([-0.075, 0.158, s * 0.032], 0.011), "#221c22"); m.add(BALL, tf([-0.082, 0.163, s * 0.035], 0.0042), "#e8e0d0"); m.add(BALL, tf([0.02, 0.07, s * 0.062], [0.045, 0.028, 0.016], [0, 0, 0.35]), "#e8ae22"); } });
const BUBM = once(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: `varying vec3 vN,vV; varying float vI; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.0); vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal); vV=normalize(cameraPosition-w.xyz); vI=float(gl_InstanceID); gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `varying vec3 vN,vV; varying float vI; void main(){ vec3 n=normalize(vN); float r=1.0-max(dot(n,vV),0.0); vec3 rb=0.5+0.5*cos(6.283*(r*1.5+vI*0.13+n.y*0.4+vec3(0.0,0.33,0.67))); float h=smoothstep(0.93,0.975,dot(n,normalize(vec3(-0.5,0.62,0.6)))), h2=smoothstep(0.96,0.985,dot(n,normalize(vec3(0.5,-0.55,0.65)))); gl_FragColor=vec4(mix(vec3(0.92,0.97,1.0),rb,0.45)*(0.55+0.6*r)+h*0.9,clamp(0.07+0.75*pow(r,2.2)+h*0.95+h2*0.4,0.0,1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
const SHOWM = once(() => new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uT: U.uT, uA: { value: 1 }, uH: { value: new THREE.Vector3(...HEAD) } }, vertexShader: `attribute vec4 iH; uniform float uT,uA; uniform vec3 uH; varying vec2 q; varying float vA; void main(){ q=position.xy+0.5; float a=iH.x*6.2832, r=0.105*sqrt(iH.y), u=fract(uT*(1.55+0.35*iH.z)+iH.w); vec3 s=uH+vec3(r*cos(a),-0.02,r*sin(a)), v=vec3(cos(a)*r*2.3+0.17,-1.25,sin(a)*r*2.3+0.09); float k=u*(0.55+0.45*u)*1.42; vec3 p=s+v*k; float ax=length(p.xz-vec2(0.0,0.0)); vA=(1.0-step(ax,0.36)*step(p.y,1.16))*step(0.01,p.y)*step(iH.z,uA); vec4 m=viewMatrix*vec4(p,1.0); vec3 d=normalize(mat3(viewMatrix)*v), w=normalize(cross(d,normalize(m.xyz))); m.xyz+=d*position.y*(0.10+0.12*u)+w*position.x*0.015; gl_Position=projectionMatrix*m; }`, fragmentShader: `varying vec2 q; varying float vA; void main(){ float a=smoothstep(0.0,0.45,0.5-abs(q.x-0.5))*smoothstep(0.0,0.3,q.y)*smoothstep(1.0,0.6,q.y); if(vA*a<0.02) discard; gl_FragColor=vec4(mix(vec3(0.30,0.62,0.74),vec3(1.25,1.35,1.4),smoothstep(0.15,0.45,0.5-abs(q.x-0.42))),a*vA*0.9);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
const SHG = once(() => rainGeo(260)), DROPM = once(() => new THREE.MeshStandardMaterial({ color: "#e6f4fa", roughness: 0.05, transparent: true, opacity: 0.8, envMapIntensity: 1.6 }));
/** k 0..1: how hard the water runs and how thick the steam is */
export const Shower: React.FC<{ t: number; k?: number; children?: React.ReactNode }> = ({ t, k = 1, children }) => {
  const m: Mood = { ...DAY, key: [0.55, 0.8, 0.7], col: "#ffeccb", kI: 2.1, sky: "#d5eaf6", gnd: "#d99c80", hI: 0.95, env: 0.5, fog: "#e6f2f0", fd: 0.03, rim: "#223234", hor: "#e6f2f4", mid: "#c4e4f0", zen: "#9fd0e6" };
  useLayoutEffect(() => { SHOWM().uniforms.uA.value = k; });
  return (
    <>
      <Light t={t} m={m} lit={0} wet={0} size={2.4} at={[0, 0.9, 0]} env="room" inI={1.0} sky={false} />
      <Baked g={showerG} /><Baked g={curtainG} two />
      <group position={[0.42, 0.13 + 0.008 * Math.sin(t * 3.4), 0.56]} rotation={[0.08 * Math.sin(t * 2.9), 0.55 + 0.12 * Math.sin(t * 1.3), 0.1 * Math.sin(t * 3.7)]} scale={1.15}><Baked g={duckG} /></group>
      {children}
      <mesh geometry={SHG()} material={SHOWM()} frustumCulled={false} renderOrder={55} />
      <Swarm g={BEAD} m={DROPM()} n={44} f={(i, o) => { const per = 0.5 + 0.2 * hash(i), c = Math.floor(t / per + hash(i * 3)), u = ((t / per + hash(i * 3)) % 1) * per, a = hash(c * 1.7 + i) * TAU, v = 0.35 + 0.75 * hash(c + i * 2), top = i < 28; o.position.set((top ? 0.1 : 0.5 * Math.cos(a * 1.7)) * Math.cos(a) + v * Math.cos(a) * u, (top ? 1.22 : 0.03) + (top ? 1.0 : 1.3) * hash(c * 2 + i) * u - 4.9 * u * u, (top ? 0.1 : 0.4) * Math.sin(a) + v * Math.sin(a) * u); o.scale.setScalar(k * (0.007 + 0.009 * hash(i + 5)) * (1 - (u / per) ** 4)); }} />
      <Swarm g={BALL} m={BUBM()} n={24} f={(i, o) => { const u = (t * (0.07 + 0.06 * hash(i)) + hash(i * 2.3)) % 1, s = (0.018 + 0.05 * hash(i * 5.1) ** 2) * smooth(u / 0.08) * (1 - smooth((u - 0.95) / 0.05)), b = 0.06 * Math.sin(t * 7 + i); o.position.set(lerp(-0.75, 0.75, hash(i * 1.9)) + 0.07 * Math.sin(t * 1.4 + i * 2), 0.12 + 1.95 * u, lerp(-0.5, 0.75, hash(i * 3.3)) + 0.05 * Math.cos(t * 1.1 + i)); o.scale.set(s * (1 + b), s * (1 - b), s); }} />
      <Puffs max={26} list={Array.from({ length: 22 }).map((_, i) => { const u = (t * (0.08 + 0.05 * hash(i)) + hash(i * 1.7)) % 1, lo = i < 12; return { p: [lerp(-0.9, 1.0, hash(i * 2.9)) + 0.1 * Math.sin(t * 0.6 + i), lo ? 0.02 + 0.5 * u : 1.45 + 0.75 * u, lo ? lerp(-0.55, 0.45, hash(i)) : lerp(-0.6, -0.1, hash(i))] as V3, s: 0.22 + 0.26 * u + 0.1 * hash(i + 3), o: (lo ? 0.26 : 0.22) * k * Math.sin(PI * u), c: "#eef4f2", r: i + u }; })} />
    </>
  );
};
