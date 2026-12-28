/* The baby that hatches out of the Moon, its shell, its cradle, its paw. An original creature.
 * Fur = a dark undercoat plus camera-facing cards; every card is painted as nine tapering hairs in the shader. */
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { Glow } from "../kit/fx";
import { spring01 } from "../kit/motion";
import { BALL } from "../kit/room";

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const G = (x: number, s: number) => Math.exp(-(x * x) / (s * s));
const lazy = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
const fr = (x: number) => x - Math.floor(x);
/* ------------------------------------------------------------------ noise */
const PERM = Array.from({ length: 512 }, (_, i) => hash((i % 256) * 1.913 + 0.37));
const PI_ = Array.from({ length: 512 }, (_, i) => Math.floor(hash((i % 256) * 3.171 + 9.1) * 256));
const n3 = (x: number, y: number, z: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let u = x - xi, v = y - yi, w = z - zi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const X = xi & 255, Y = yi & 255, Z = zi & 255;
  const h = (a: number, b: number, c: number) => PERM[(PI_[(PI_[(X + a) & 255] + Y + b) & 255] + Z + c) & 255];
  const l = (a: number, b: number, k: number) => a + (b - a) * k;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
};
/* ------------------------------------------------------------------ colours */
const C = (c: string) => new THREE.Color(c);
const CREAM = C("#e5ded1"), PALE = C("#f2ece1"), SPOT = C("#909bb4"), SPOT2 = C("#b2bacb"), PINK = C("#f2a29e"), BROW = C("#7f8aa6"), INNER_EAR = C("#e3b2ab"), DARK = C("#5b4d58");
type Crater = [THREE.Vector3, number];
const spotted = (out: THREE.Color, p: THREE.Vector3, list: Crater[], wob = 0.12) => {
  for (const [c, r] of list) {
    const d = (p.distanceTo(c) / r) * (1 + wob * (n3(p.x * 9, p.y * 9, p.z * 9) - 0.5) * 2);
    if (d > 1.4) continue;
    out.lerp(PALE, 0.75 * G(d - 1.12, 0.16)); // the raised rim is a paler ring
    out.lerp(d < 0.62 ? SPOT : SPOT2, (1 - smooth((d - 0.82) / 0.2)) * lerp(0.95, 0.8, d));
  }
  return out;
};
/* ------------------------------------------------------------------ fur */
const strip = lazy(() => {
  const Y = [0, 0.4, 0.75, 1], pos: number[] = [], ix: number[] = [];
  Y.forEach((y, i) => { pos.push(-0.5, y, 0, 0.5, y, 0); if (i) { const a = i * 2 - 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  return { pos: new THREE.Float32BufferAttribute(pos, 3), nor: new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3), ix };
});
class Cards {
  n = 0; P: Float32Array; N: Float32Array; D: Float32Array; C: Float32Array; A: Float32Array; at: Record<string, THREE.InstancedBufferAttribute> = {};
  constructor(public cap: number) {
    this.P = new Float32Array(cap * 3); this.N = new Float32Array(cap * 3); this.D = new Float32Array(cap * 3); this.C = new Float32Array(cap * 3); this.A = new Float32Array(cap * 4);
    for (const [k, a, s] of [["iP", this.P, 3], ["iN", this.N, 3], ["iD", this.D, 3], ["iC", this.C, 3], ["iA", this.A, 4]] as [string, Float32Array, number][]) this.at[k] = new THREE.InstancedBufferAttribute(a, s);
  }
  place(i: number, p: THREE.Vector3, n: THREE.Vector3, d: THREE.Vector3) { this.P[i * 3] = p.x; this.P[i * 3 + 1] = p.y; this.P[i * 3 + 2] = p.z; this.N[i * 3] = n.x; this.N[i * 3 + 1] = n.y; this.N[i * 3 + 2] = n.z; this.D[i * 3] = d.x; this.D[i * 3 + 1] = d.y; this.D[i * 3 + 2] = d.z; }
  look(i: number, c: THREE.Color, len: number, w: number, stand: number) { this.C[i * 3] = c.r; this.C[i * 3 + 1] = c.g; this.C[i * 3 + 2] = c.b; this.A[i * 4] = len; this.A[i * 4 + 1] = w; this.A[i * 4 + 2] = hash(i * 1.37 + 0.3) * 40; this.A[i * 4 + 3] = stand; }
  add(p: THREE.Vector3, n: THREE.Vector3, d: THREE.Vector3, c: THREE.Color, len: number, w: number, stand = 0.7) { if (this.n >= this.cap) return; this.place(this.n, p, n, d); this.look(this.n, c, len, w, stand); this.n++; }
  moved() { this.at.iP.needsUpdate = this.at.iN.needsUpdate = this.at.iD.needsUpdate = true; }
  geo(share = 1) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", strip().pos); g.setAttribute("normal", strip().nor); g.setIndex(strip().ix); for (const k in this.at) g.setAttribute(k, this.at[k]); g.instanceCount = Math.max(1, Math.min(this.n, Math.round(this.n * share))); return g; }
}
const WARP = `
uniform float uFace,uJaw,uSm,uMy; uniform vec4 uM;
vec3 warp(vec3 p){ if(uFace<0.5) return p; float z=smoothstep(0.1,0.6,p.z), j=uJaw*smoothstep(-0.36,-0.68,p.y)*z; p.y-=0.2*j; p.z-=0.03*j;
  vec3 q=vec3(abs(p.x)-0.62,p.y+0.38,p.z-0.68); float g=exp(-dot(q,q)/0.085); p+=vec3(sign(p.x)*0.03,0.07,0.05)*uSm*g; return p; }
float mth(vec3 p){ if(uFace<0.5||p.z<0.2) return -1.0; float x=p.x/uM.x, e=1.0-x*x; if(e<=0.0) return -max(0.0,abs(p.x)-uM.x); float b=uMy+uM.y*x*x; return min(b+uM.z*pow(e,0.55)-p.y,p.y-b+uM.w*pow(e,0.5)); }`;
const furU = () => ({ uT: { value: 0 }, uFace: { value: 0 }, uJaw: { value: 0 }, uSm: { value: 0 }, uMy: { value: 0 }, uM: { value: new THREE.Vector4(0.1, 0, 0, 0) }, uGlow: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uLen: { value: 1 }, uW: { value: 1 }, uRim: { value: 0.16 }, uGlowC: { value: C("#fff0cf") } });
type FurU = ReturnType<typeof furU>;
const SOFT = "vec3 skinN=normalize(vNormal); vec3 normal=normalize(skinN+0.5*normalize(vViewPosition)+vec3(0.0,0.12,0.0)); vec3 nonPerturbedNormal=normal;";
const LITE = "uniform float uGlow,uRim; uniform vec3 uTint,uGlowC;";
/** cards + undercoat materials that share one set of uniforms */
const furMats = () => {
  const u = furU();
  const card = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaToCoverage: true });
  card.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nattribute vec3 iP,iN,iD,iC; attribute vec4 iA; varying vec2 vH; varying vec3 vC; varying float vS; uniform float uT,uLen,uW; ${WARP}`)
      .replace("#include <beginnormal_vertex>", `float y=position.y; vec3 rp=warp(iP); float hide=smoothstep(-0.006,-0.05,mth(rp)); float L=iA.x*uLen*hide;
        float wv=0.06*sin(uT*1.7+dot(iP,vec3(3.1,2.3,1.9))+iA.z*0.12); vec3 jt=vec3(sin(iA.z*7.1),sin(iA.z*11.3),sin(iA.z*5.7))*0.2;
        vec3 dd=normalize(iN*iA.w+iD+jt+wv); vec3 cu=iD*0.5-iN*0.55*iA.w; vec3 ctr=rp+L*(dd*y+cu*y*y*0.5)-iN*0.012; vec3 tg=normalize(dd+cu*y);
        vec3 objectNormal=normalize(iN+tg*0.3*y+jt*0.5); vH=vec2(position.x,y); vC=iC; vS=iA.z;`)
      .replace("#include <begin_vertex>", "vec3 transformed=ctr;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        { vec3 tv=(modelViewMatrix*vec4(tg,0.0)).xyz; vec3 sd=normalize(cross(tv,-mvPosition.xyz)); mvPosition.xyz+=sd*position.x*iA.y*uW*hide*length(modelViewMatrix[0].xyz)*(1.0-0.62*y*y)*(0.45+0.55*smoothstep(0.0,0.4,y)); gl_Position=projectionMatrix*mvPosition; }`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vH; varying vec3 vC; varying float vS; ${LITE}`)
      .replace("#include <color_fragment>", `float sx=(vH.x+0.5)*9.0, id=floor(sx), hs=fract(sin(id*12.9898+vS*78.233)*43758.5453), yy=vH.y/(0.5+0.5*hs);
        float wd=1.5*(1.0-yy*yy), al=(1.0-smoothstep(wd-0.3,wd+0.15,abs(fract(sx)-0.5)*2.0))*step(yy,1.0); if(al<0.2) discard;
        float gr=mix(0.68,1.06,smoothstep(0.0,0.75,vH.y)); vec3 hair=vC*uTint*gr*(0.84+0.32*hs); diffuseColor=vec4(hair,al);`)
      .replace("#include <normal_fragment_begin>", SOFT)
      .replace("#include <opaque_fragment>", `{ float f=1.0-abs(dot(skinN,normalize(vViewPosition))); outgoingLight+=hair*(vec3(0.085,0.081,0.080)+uRim*f*f*vec3(0.75,0.88,1.15)+uGlow*uGlowC*(0.3+0.7*vH.y)*(0.55+0.45*f)); }\n#include <opaque_fragment>`);
  };
  const under = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  under.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; ${WARP}`).replace("#include <begin_vertex>", "vec3 transformed=warp(position); vW=transformed;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float hn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); } ${LITE} ${WARP}`)
      .replace("#include <color_fragment>", `if(mth(vW)>0.0) discard; vec2 hq=uFace>0.5&&vW.z>0.0?vec2(atan(vW.y+0.3,vW.x)*(26.0+34.0*length(vW.xy+vec2(0.0,0.3))),length(vW.xy+vec2(0.0,0.3))*13.0):vec2((vW.x+vW.z*0.7)*70.0,vW.y*12.0); diffuseColor.rgb=vColor.rgb*uTint*(0.56+0.36*hn(hq));`)
      .replace("#include <normal_fragment_begin>", SOFT)
      .replace("#include <opaque_fragment>", "outgoingLight+=diffuseColor.rgb*(0.05+uGlow*uGlowC*0.75);\n#include <opaque_fragment>");
  };
  return { u, card, under };
};
type Mats = ReturnType<typeof furMats>;
const Coat: React.FC<{ m: Mats; cards: Cards; skin?: THREE.BufferGeometry; share?: number; shadow?: boolean }> = ({ m, cards, skin, share = 1, shadow = true }) => {
  const g = useMemo(() => cards.geo(share), [cards, share]);
  return <><mesh geometry={g} material={m.card} frustumCulled={false} receiveShadow />{skin && <mesh geometry={skin} material={m.under} frustumCulled={false} castShadow={shadow} receiveShadow />}</>;
};
/* a closed blob: unit direction -> surface point. Static, so it is built once */
type Surf = (d: THREE.Vector3, out: THREE.Vector3) => THREE.Vector3;
const t1 = v3(), t2 = v3(), a1 = v3(), a2 = v3(), a3 = v3();
const normalAt = (f: Surf, d: THREE.Vector3, out: THREE.Vector3) => {
  t1.set(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(); t2.crossVectors(d, t1);
  const T1 = t1.clone(), T2 = t2.clone(), e = 0.02;
  f(d, a1); f(a2.copy(d).addScaledVector(T1, e).normalize(), a2); f(a3.copy(d).addScaledVector(T2, e).normalize(), a3);
  out.crossVectors(a2.sub(a1), a3.sub(a1)).normalize(); if (out.dot(d) < 0) out.negate(); return out;
};
type Hair = { len: number; w: number; stand: number; dir: THREE.Vector3; c: THREE.Color };
const blob = (f: Surf, n: number, hair: (p: THREE.Vector3, n: THREE.Vector3, h: Hair, d: THREE.Vector3) => boolean, res: [number, number] = [48, 32], back = 0.5, keep?: (d: THREE.Vector3) => number) => {
  const cards = new Cards(n), d = v3(), p = v3(), nn = v3(), h: Hair = { len: 0.1, w: 0.05, stand: 0.7, dir: v3(), c: new THREE.Color() };
  for (let i = 1; cards.n < n && i < n * 7; i++) {
    const u = fr(i * 0.7548776662), v = fr(i * 0.5698402910), y = 1 - 2 * v, r = Math.sqrt(1 - y * y), a = u * Math.PI * 2;
    d.set(r * Math.cos(a), y, r * Math.sin(a));
    if (keep ? hash(i * 2.3) > keep(d) : d.z < -0.15 && hash(i * 2.3) > back) continue;
    f(d, p); normalAt(f, d, nn); h.dir.set(0, -1, 0);
    if (!hair(p, nn, h, d)) continue;
    // neighbours lean the same way: that is what makes locks instead of static
    h.dir.x += 1.5 * (n3(p.x * 4.2 + 3, p.y * 4.2, p.z * 4.2) - 0.5); h.dir.y += 1.1 * (n3(p.x * 4.2, p.y * 4.2 + 7, p.z * 4.2) - 0.5); h.dir.z += 1.1 * (n3(p.x * 4.2, p.y * 4.2, p.z * 4.2 + 11) - 0.5);
    h.dir.addScaledVector(nn, -h.dir.dot(nn)); if (h.dir.lengthSq() < 1e-4) h.dir.set(0.1, -0.1, 0); h.dir.normalize();
    cards.add(p, nn, h.dir, h.c, h.len * (0.78 + 0.44 * n3(p.x * 13, p.y * 13, p.z * 13)), h.w, h.stand);
  }
  const skin = new THREE.SphereGeometry(1, res[0], res[1]), sp = skin.attributes.position as THREE.BufferAttribute, sn = skin.attributes.normal as THREE.BufferAttribute, col = new Float32Array(sp.count * 3);
  for (let i = 0; i < sp.count; i++) {
    d.set(sp.getX(i), sp.getY(i), sp.getZ(i)).normalize(); f(d, p); normalAt(f, d, nn);
    hair(p, nn, h, d); sp.setXYZ(i, p.x, p.y, p.z); sn.setXYZ(i, nn.x, nn.y, nn.z); col.set([h.c.r, h.c.g, h.c.b], i * 3);
  }
  skin.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return { cards, skin };
};
/* a bendy tube (ears, arms, tail): re-planted every frame along a curve */
type TubeSpec = { n: number; seg?: number; rad?: number; w: (u: number) => number; th: (u: number) => number; len: (u: number, c: number) => number; cw?: number; stand?: number; skew?: number; col: (u: number, c: number, s: number, out: THREE.Color) => void };
class Tube {
  cards: Cards; skin = new THREE.BufferGeometry(); uv: [number, number][] = []; seg: number; rad: number;
  constructor(public s: TubeSpec) {
    this.cards = new Cards(s.n); this.seg = s.seg ?? 16; this.rad = s.rad ?? 18; const c = new THREE.Color(), z = v3();
    for (let i = 1; i <= s.n; i++) { const u = 1 - Math.pow(1 - fr(i * 0.7548776662), s.skew ?? 1), a = fr(i * 0.5698402910) * Math.PI * 2; this.uv.push([u, a]); s.col(u, Math.cos(a), Math.sin(a), c); this.cards.add(z, z, z, c, s.len(u, Math.sin(a)), s.cw ?? 0.05, s.stand ?? 0.6); }
    const N = (this.seg + 1) * (this.rad + 1), col = new Float32Array(N * 3), ix: number[] = [];
    for (let i = 0; i <= this.seg; i++) for (let j = 0; j <= this.rad; j++) { const a = (j / this.rad) * Math.PI * 2; s.col(i / this.seg, Math.cos(a), Math.sin(a), c); const k = i * (this.rad + 1) + j; col.set([c.r, c.g, c.b], k * 3); if (i < this.seg && j < this.rad) ix.push(k, k + 1, k + this.rad + 1, k + 1, k + this.rad + 2, k + this.rad + 1); }
    this.skin.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3)); this.skin.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(N * 3), 3)); this.skin.setAttribute("color", new THREE.BufferAttribute(col, 3)); this.skin.setIndex(ix);
  }
  /** pts = bezier, flat = the way the broad side faces */
  pose(p0: V3, p1: V3, p2: V3, p3: V3, flat: V3) {
    const N = 24, P: THREE.Vector3[] = [], T: THREE.Vector3[] = [], B: THREE.Vector3[] = [], W: THREE.Vector3[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, k = 1 - u, b = [k * k * k, 3 * k * k * u, 3 * k * u * u, u * u * u], q = [3 * k * k, 6 * k * u, 3 * u * u];
      const p = v3(), t = v3(); for (let j = 0; j < 3; j++) { p.setComponent(j, b[0] * p0[j] + b[1] * p1[j] + b[2] * p2[j] + b[3] * p3[j]); t.setComponent(j, q[0] * (p1[j] - p0[j]) + q[1] * (p2[j] - p1[j]) + q[2] * (p3[j] - p2[j])); }
      t.normalize(); const f = v3(...flat).addScaledVector(t, -t.dot(v3(...flat))).normalize(); P.push(p); T.push(t); B.push(f); W.push(v3().crossVectors(t, f));
    }
    const p = v3(), n = v3(), d = v3(), tt = v3();
    const at = (u: number, a: number) => {
      const x = clamp01(u) * N, i = Math.min(N - 1, Math.floor(x)), k = x - i, w = this.s.w(u), th = this.s.th(u), c = Math.cos(a), s = Math.sin(a);
      const e = 0.02, dw = ((this.s.w(Math.min(1, u + e)) - this.s.w(Math.max(0, u - e))) / (2 * e)) * 0.7;
      p.lerpVectors(P[i], P[i + 1], k); tt.lerpVectors(T[i], T[i + 1], k).normalize(); a1.lerpVectors(W[i], W[i + 1], k); a2.lerpVectors(B[i], B[i + 1], k);
      p.addScaledVector(a1, c * w).addScaledVector(a2, s * th); n.set(0, 0, 0).addScaledVector(a1, c * th).addScaledVector(a2, s * w).normalize().addScaledVector(tt, Math.max(-2, Math.min(2, -dw))).normalize();
    };
    this.uv.forEach(([u, a], i) => { at(u, a); d.copy(tt).addScaledVector(a1, 0.5 * (n3(u * 7, a, 1) - 0.5)); d.addScaledVector(n, -d.dot(n)).normalize(); this.cards.place(i, p, n, d); }); this.cards.moved();
    const sp = this.skin.attributes.position as THREE.BufferAttribute, sn = this.skin.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i <= this.seg; i++) for (let j = 0; j <= this.rad; j++) { at(i / this.seg, (j / this.rad) * Math.PI * 2); const k = i * (this.rad + 1) + j; sp.setXYZ(k, p.x, p.y, p.z); sn.setXYZ(k, n.x, n.y, n.z); }
    sp.needsUpdate = sn.needsUpdate = true;
  }
}
const tipOff = (u: number, at = 0.8) => (u > at ? Math.sqrt(Math.max(0.0004, 1 - ((u - at) / (1 - at)) ** 2)) : 1);

/* ------------------------------------------------------------------ the head */
const dn = (x: number, y: number, z: number) => v3(x, y, z).normalize();
const CHEEK = dn(0.66, -0.42, 0.62), MUZ = dn(0, -0.42, 0.92), FORE = dn(0, 0.55, 0.8), EYED = dn(0.46, -0.05, 0.86);
const mir = v3();
const headF: Surf = (d, o) => {
  mir.set(Math.abs(d.x), d.y, d.z);
  const k = 1 + 0.12 * G(mir.distanceTo(CHEEK), 0.46) + 0.1 * G(mir.distanceTo(MUZ), 0.27) + 0.05 * G(mir.distanceTo(FORE), 0.55) - 0.07 * G(mir.distanceTo(EYED), 0.25);
  return o.set(d.x * 1.05 * k, d.y * 0.93 * k, d.z * 0.95 * k);
};
const warpJ = (p: THREE.Vector3, jaw: number, sm: number) => {
  const j = jaw * smooth((-0.36 - p.y) / 0.32) * smooth((p.z - 0.1) / 0.5); p.y -= 0.2 * j; p.z -= 0.03 * j;
  const g = Math.exp(-((Math.abs(p.x) - 0.62) ** 2 + (p.y + 0.38) ** 2 + (p.z - 0.68) ** 2) / 0.085) * sm; p.x += Math.sign(p.x) * 0.03 * g; p.y += 0.07 * g; p.z += 0.05 * g; return p;
};
const fd = v3();
/** the point on the front of the face at (x, y) */
const faceAt = (x: number, y: number, jaw = 0, sm = 0, out = v3()) => {
  fd.set(x, y, Math.sqrt(Math.max(0.05, 1 - x * x - y * y))).normalize();
  for (let i = 0; i < 8; i++) { warpJ(headF(fd, out), jaw, sm); fd.x += (x - out.x) * 0.85; fd.y += (y - out.y) * 0.85; const r = fd.x * fd.x + fd.y * fd.y; if (r > 0.97) { fd.x *= Math.sqrt(0.97 / r); fd.y *= Math.sqrt(0.97 / r); } fd.z = Math.sqrt(Math.max(0.03, 1 - fd.x * fd.x - fd.y * fd.y)); }
  return out;
};
const ER = 0.35, VIS = 0.86; // eye radius, and how much of it shows
const EYES = [-1, 1].map((q) => { const p = faceAt(q * 0.45, -0.05); return { q, yaw: q * 0.26, p: v3(p.x - q * Math.sin(0.26) * 0.15, p.y, p.z - Math.cos(0.26) * 0.15) }; });
const HEAD_SPOTS: Crater[] = ([[0.34, 0.66, 0.68, 0.27], [-0.2, 0.86, 0.5, 0.15], [-0.52, 0.56, 0.66, 0.12], [-0.86, -0.3, 0.42, 0.18], [0.9, -0.12, 0.4, 0.13], [0.8, -0.52, 0.42, 0.1], [0.8, 0.5, 0.2, 0.2], [-0.8, 0.5, 0, 0.24], [0.1, 0.9, -0.4, 0.3], [0.5, 0.3, -0.85, 0.3], [-0.5, 0, -0.9, 0.34]] as number[][]).map(([x, y, z, r]) => [headF(dn(x, y, z), v3()), r]);
const HEAD_N = 15500;
const headCoat = lazy(() => blob(headF, HEAD_N, (p, n, h) => {
  const ax = Math.abs(p.x), E = EYES[p.x < 0 ? 0 : 1], ed = Math.hypot(p.x - E.p.x, p.y - E.p.y, (p.z - E.p.z) * 0.4), eR = ER * VIS;
  const nd = Math.hypot(p.x, p.y + 0.3), front = smooth((p.z - 0.1) / 0.5);
  h.c.copy(CREAM).lerp(PALE, 0.75 * front * G(nd - 0.05, 0.42)); spotted(h.c, p, HEAD_SPOTS);
  h.c.lerp(PINK, 0.62 * G(Math.hypot(ax - 0.68, p.y + 0.36, (p.z - 0.62) * 0.6), 0.2));
  h.c.lerp(DARK, 0.7 * (1 - smooth((ed - eR) / 0.022)));
  // combed away from the nose, and out of the eyes
  h.dir.set(p.x * 1.6, (p.y + 0.3) * 1.2 + 0.1, -0.55); if (p.z < 0.1) h.dir.lerp(v3(0, -1, -0.3), smooth((0.1 - p.z) / 0.5));
  const near = G(Math.max(0, ed - eR), 0.13) * front; h.dir.normalize().lerp(v3(p.x - E.p.x, p.y - E.p.y, 0).normalize(), near);
  h.len = lerp(0.21, 0.085, front * G(Math.min(nd, Math.max(0, ed - eR) * 2.2), 0.62)) * (1 - 0.35 * near); h.len += 0.09 * G(Math.hypot(ax - 0.9, p.y + 0.42, p.z - 0.35), 0.35) + 0.1 * G(Math.hypot(p.x, p.y - 0.95), 0.3);
  h.w = 0.011 + 0.21 * h.len; h.stand = 0.55 + 0.3 * smooth((p.y - 0.4) / 0.5);
  return !(ed < eR * 0.99 && front > 0.3) && !(Math.hypot(p.x / 0.105, (p.y + 0.31) / 0.075) < 1 && p.z > 0.5);
}, [84, 56], 0, (d) => { const f = smooth((d.z - 0.1) / 0.45); return lerp(0.16, lerp(0.3, 1, G(Math.hypot(d.x, d.y + 0.15), 0.72)), f); }));
/** a swirl of baby hair on top */
const curlCoat = lazy(() => { const c = new Cards(420), col = new THREE.Color(); for (let i = 0; i < 420; i++) { const a = i * 2.399, r = 0.17 * Math.sqrt(hash(i * 3.1)); const p = headF(dn(r * Math.cos(a) + 0.02, 1, r * Math.sin(a) + 0.34), v3()); col.copy(PALE).lerp(CREAM, hash(i)); c.add(p, dn(Math.cos(a) * r * 2, 1, Math.sin(a) * r * 2 + 0.25), dn(0.75 + 0.5 * Math.cos(a), 0.2, 0.35 + 0.4 * Math.sin(a)), col, 0.24 + 0.2 * hash(i * 5.3), 0.075, 1.5); } return c; });
const browCoat = lazy(() => { const c = new Cards(260), col = new THREE.Color(); for (let i = 0; i < 260; i++) { const a = i * 2.399, r = Math.sqrt((i + 0.5) / 260), x = r * Math.cos(a), y = r * Math.sin(a); col.copy(BROW).lerp(SPOT, 0.5 * hash(i)); c.add(v3(x * 0.115, y * 0.05 * (1 - 0.3 * x), 0.02 * (1 - r * r)), dn(x * 0.4, y * 0.5 + 0.1, 1), dn(1, 0.35 - y * 0.4, 0), col, 0.075, 0.034, 0.5); } return c; });

/* ------------------------------------------------------------------ eyes */
const upperY = (x: number, xo: number, bl: number, worry: number, happy: number) => { const o = 0.83 * Math.sqrt(Math.max(0, 1 - x * x * 0.98)) + worry * (-0.24 * xo - 0.06); return worry * bl * (1 - bl) * -0.5 * xo + lerp(o, lerp(-0.34 + 0.36 * x * x, 0.1 - 0.46 * x * x, happy), bl); };
const lowerY = (x: number, xo: number, bl: number, worry: number, happy: number, sm: number) => Math.min(upperY(x, xo, bl, worry, happy) - 0.004, lerp(lerp(-0.92 * Math.sqrt(Math.max(0, 1 - x * x)), -0.47 - 0.4 * x * x, Math.max(0, sm) * 0.8), lerp(-0.34 + 0.36 * x * x, 0.1 - 0.46 * x * x, happy) - 0.01, bl));
const eyeMat = () => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uL: { value: new THREE.Vector2() }, uWet: { value: 0 }, uRef: { value: 0 }, uUp: { value: 1 }, uLow: { value: new THREE.Vector2(-0.9, 0.4) }, uSide: { value: 1 }, uLit: { value: 1 }, uFine: { value: 1 } },
  vertexShader: "varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
  fragmentShader: `varying vec3 vP; uniform float uT,uWet,uRef,uUp,uSide,uLit,uFine; uniform vec2 uL,uLow;
  float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  float f2(vec2 p){ return n2(p)*0.5+n2(p*2.1+3.1)*0.28+n2(p*4.3+7.7)*0.22; }
  float spot(vec2 p,vec2 c,vec2 r,float s){ return 1.0-smoothstep(1.0-s,1.0,length((p-c)/r)); }
  void main(){
    vec3 p=normalize(vP); vec3 f=vec3(sin(uL.x)*cos(uL.y),sin(uL.y),cos(uL.x)*cos(uL.y)); vec3 rt=normalize(cross(vec3(0,1,0),f)), up=cross(f,rt);
    vec2 q=vec2(dot(p,rt),dot(p,up)); float r=dot(p,f)>0.0?length(q):2.0-length(q), R=length(p.xy);
    vec3 c=mix(vec3(0.56,0.62,0.76),vec3(0.13,0.16,0.33),smoothstep(0.42,0.90,R));                     // the white, moon-blue in the shade
    vec3 ir=mix(vec3(0.006,0.010,0.050),vec3(0.018,0.050,0.215),smoothstep(0.25,0.7,r));             // midnight
    float n=f2(q*3.2+vec2(uT*0.05,2.0)), m=f2(q*4.4+vec2(9.0,-uT*0.04));
    ir+=vec3(0.20,0.05,0.34)*smoothstep(0.45,0.8,n)*0.75+vec3(0.01,0.20,0.30)*smoothstep(0.48,0.8,m)*0.8;
    float an=atan(q.y,q.x); ir*=0.82+0.36*n2(vec2(an*11.0,r*2.5));
    float low=smoothstep(0.18,0.62,r)*smoothstep(0.35,-0.75,q.y/max(r,0.01)); ir+=vec3(0.045,0.15,0.42)*low*low*0.8;   // light pooling in the bottom of the iris
    ir=mix(ir,vec3(0.002,0.003,0.012),1.0-smoothstep(0.33,0.44,r)); ir+=vec3(0.10,0.05,0.2)*smoothstep(0.55,0.85,n)*(1.0-smoothstep(0.2,0.42,r))*0.5;
    vec2 g=q*13.0,gi=floor(g); float hs=h2(gi+3.0); vec2 gc=fract(g)-0.5-0.5*(vec2(h2(gi+7.0),h2(gi+13.0))-0.5); float tw=0.6+0.4*sin(uT*2.0+hs*40.0);
    ir+=vec3(0.75,0.85,1.1)*step(0.66,hs)*(1.0-smoothstep(0.02,0.05+0.10*fract(hs*7.0),length(gc)))*tw*0.85;       // stars
    ir+=vec3(0.30,0.50,0.95)*exp(-pow((r-0.67)/0.036,2.0))*(0.42+0.42*low);                          // the pale ring: shows where it looks
    float lim=smoothstep(0.70,0.735,r); c=mix(ir,c,smoothstep(0.735,0.775,r)); c*=1.0-0.88*lim*(1.0-smoothstep(0.76,0.86,r));
    float sh=smoothstep(-0.05,0.42,uUp-p.y); c*=mix(0.35,1.0,sh);
    c*=1.0-0.75*smoothstep(0.78,0.93,R);
    c*=uLit;
    if(uRef>0.001){                                                                                 // Pip on his roof, tiny, in the wet
      vec2 e=(p.xy-uL*0.10-vec2(0.05,-0.03))/vec2(0.44,0.40); float w=(1.0-smoothstep(0.72,1.0,length(e)))*uRef;
      vec3 sky=mix(vec3(0.10,0.20,0.52),vec3(0.42,0.62,1.0),smoothstep(-0.5,0.9,e.y)); float rl=-0.36-0.16*abs(e.x+0.05); sky=mix(sky,vec3(0.012,0.012,0.04),1.0-smoothstep(rl-0.02,rl+0.02,e.y));
      vec2 b=e-vec2(-0.05,-0.10); float B=length(b/vec2(1.05,1.0)); sky=mix(sky,mix(vec3(1.0,0.27,0.02),vec3(0.55,0.09,0.0),smoothstep(-0.05,-0.27,b.y)),1.0-smoothstep(0.25,0.275,B));
      for(int i=0;i<2;i++){ float s=float(i)*2.0-1.0; vec2 y=b-vec2(s*0.095,0.05); sky=mix(sky,vec3(1.1),1.0-smoothstep(0.075,0.092,length(y))); sky=mix(sky,vec3(0.01),1.0-smoothstep(0.035,0.048,length(y-vec2(0.0,0.012)))); }
      sky=mix(sky,vec3(0.12,0.4,0.1),(1.0-smoothstep(0.8,1.0,length((b-vec2(0.07,0.31))/vec2(0.09,0.04)))));
      c=mix(c,sky,w); }
    float lo=uLow.x+uLow.y*p.x*p.x, ml=lo+uWet*(0.14*(1.0-p.x*p.x)+0.014*sin(p.x*9.0+uT*5.0)+0.05*p.x*uSide)+0.045; float wet=clamp(uWet*2.0,0.0,1.0);
    float pool=1.0-smoothstep(ml-0.015,ml+0.005,p.y); c=mix(c,c*0.85+vec3(0.09,0.16,0.29)*(0.35+0.65*smoothstep(lo,ml,p.y)),pool*wet*0.8);
    c+=vec3(1.5,1.7,2.0)*exp(-pow((p.y-ml)/0.016,2.0))*(0.16+0.84*wet)*smoothstep(0.85,0.55,abs(p.x));                  // the tear line
    vec2 hp=p.xy-uL*0.18; float wb=0.012*sin(uT*7.0)*uWet; float hi=spot(hp,vec2(-0.27+wb,0.34),vec2(0.205,0.225)*(1.0+0.12*uWet),0.16);
    hi=max(hi,0.85*spot(hp,vec2(0.27,-0.33-wb),vec2(0.095),0.25)); hi=max(hi,0.8*spot(hp,vec2(-0.02,0.50),vec2(0.052),0.3)); hi=max(hi,uWet*0.8*spot(hp,vec2(0.40,-0.16+wb),vec2(0.05),0.3));
    c+=vec3(0.20,0.32,0.62)*spot(hp,vec2(-0.22,0.28),vec2(0.42,0.42),0.8)*0.35;
    c=mix(c,vec3(1.75,1.85,2.0),hi);
    gl_FragColor=vec4(c,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
});
const eyeGeo = lazy(() => new THREE.SphereGeometry(1, 64, 40));
const lashM = new THREE.MeshPhysicalMaterial({ color: "#191528", roughness: 0.45, clearcoat: 0.4 });
const lashSoft = new THREE.MeshLambertMaterial({ color: "#4a3f55" });
const socketG = lazy(() => new THREE.TorusGeometry(VIS + 0.002, 0.024, 8, 64));
const lashG = lazy(() => { const g = new THREE.ConeGeometry(0.028, 0.3, 8, 5); g.translate(0, 0.15, 0); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 1.3 * p.getY(i) ** 2); g.computeVertexNormals(); return g; });
const NX = 28, NY = 7, NU = 620, NL = 260;
const gridIx = (nx: number, ny: number, flip = false) => { const ix: number[] = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = a + ny + 1; if (flip) ix.push(a, a + 1, b, b, a + 1, b + 1); else ix.push(a, b, a + 1, b, b + 1, a + 1); } return ix; };
const lidParts = () => {
  const mk = (c0: THREE.Color, c1: THREE.Color) => { const g = new THREE.BufferGeometry(), N = (NX + 1) * (NY + 1), col = new Float32Array(N * 3), c = new THREE.Color(); for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) { c.copy(c0).lerp(c1, smooth((j / NY) * 2.2)); col.set([c.r, c.g, c.b], (i * (NY + 1) + j) * 3); } g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setIndex(gridIx(NX, NY)); return g; };
  const line = () => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((NX + 1) * 7 * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array((NX + 1) * 7 * 3), 3)); g.setIndex(gridIx(NX, 6, true)); return g; };
  const cu = new Cards(NU), cl = new Cards(NL), z = v3(), c = new THREE.Color();
  for (let i = 0; i < NU; i++) { c.copy(CREAM).lerp(PALE, hash(i)); cu.add(z, z, z, c, 0.2, 0.075, 0.22); }
  for (let i = 0; i < NL; i++) { c.copy(PALE).lerp(PINK, 0.16); cl.add(z, z, z, c, 0.17, 0.075, 0.22); }
  return { up: mk(C("#cdbdb4"), CREAM), low: mk(C("#cdbdb4"), PALE), lu: line(), ll: line(), cu, cl };
};
type EyeP = { t: number; look: [number, number]; blink: number; smile: number; worry?: number; wet: number; reflect: number; side: number; yaw?: number; lit?: number; lashes?: boolean; m: Mats };
/** a unit eye facing +z: ball, furry lids, lash line */
const Eye: React.FC<EyeP> = ({ t, look, blink, smile, worry = 0, wet, reflect, side, yaw = 0, lit = 1, lashes = true, m }) => {
  const mat = useMemo(eyeMat, []), L = useMemo(lidParts, []), gu = useMemo(() => L.cu.geo(), [L]), gl = useMemo(() => L.cl.geo(), [L]);
  const bl = clamp01(blink * 1.05), happy = smooth((smile - 0.55) / 0.35), sm = clamp01(smile);
  const U = (x: number) => upperY(x, x * side, bl, worry, happy), W = (x: number) => lowerY(x, x * side, bl, worry, happy, sm);
  useLayoutEffect(() => {
    const u = mat.uniforms; u.uT.value = t; u.uL.value.set(look[0] * 0.34 - yaw * 0.62, look[1] * 0.3); u.uWet.value = wet; u.uRef.value = reflect; u.uUp.value = U(0); u.uSide.value = side; u.uLit.value = lit;
    const l0 = W(0), l1 = W(0.6); u.uLow.value.set(l0, (l1 - l0) / 0.36);
    const RL = 1.055, p = v3();
    const pt = (x: number, y: number, r = RL) => { const c = Math.sqrt(Math.max(0, 1 - x * x)), yy = Math.max(-c, Math.min(c, y)); return p.set(x, yy, Math.sqrt(Math.max(0, 1 - x * x - yy * yy))).multiplyScalar(r); };
    const patch = (g: THREE.BufferGeometry, edge: (x: number) => number, s: number) => { const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i <= NX; i++) { const x = -0.995 + (1.99 * i) / NX, c = Math.sqrt(1 - x * x); for (let j = 0; j <= NY; j++) { pt(x, lerp(edge(x), s * c, j / NY)); const k = i * (NY + 1) + j; P.setXYZ(k, p.x, p.y, p.z); p.normalize(); N.setXYZ(k, p.x, p.y, p.z); } } P.needsUpdate = N.needsUpdate = true; };
    patch(L.up, U, 1); patch(L.low, W, -1);
    const wire = (g: THREE.BufferGeometry, edge: (x: number) => number, w: (x: number) => number) => { const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, q = v3(), n = v3(), o = v3(); for (let i = 0; i <= NX; i++) { const x = -0.97 + (1.94 * i) / NX; q.copy(pt(x, edge(x), RL)); n.copy(q).normalize(); o.set(0, 1, 0).addScaledVector(n, -n.y).normalize(); for (let j = 0; j <= 6; j++) { const a = (j / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = w(x), k = i * 7 + j; P.setXYZ(k, q.x + r * (c * o.x + s * n.x), q.y + r * (c * o.y + s * n.y), q.z + r * (c * o.z + s * n.z)); N.setXYZ(k, c * o.x + s * n.x, c * o.y + s * n.y, c * o.z + s * n.z); } } P.needsUpdate = N.needsUpdate = true; };
    wire(L.lu, U, (x) => 0.044 * Math.sqrt(1 - x * x * 0.98) * (1 + 0.35 * x * side)); wire(L.ll, W, (x) => 0.024 * Math.sqrt(1 - x * x * 0.98));
    const n = v3(), d = v3();
    const seed = (c: Cards, N: number, edge: (x: number) => number, s: number) => { for (let i = 0; i < N; i++) { const x = -0.97 + 1.94 * fr((i + 1) * 0.7548776662), v = fr((i + 1) * 0.569840291), top = s * Math.sqrt(1 - x * x), e = edge(x), room = Math.max(0, (top - e) * s); pt(x, lerp(e + s * 0.045, top, v * v * 0.5 + v * 0.5)); n.copy(p).normalize(); d.set(x * 0.7, s, 0).addScaledVector(n, -n.dot(d.set(x * 0.7, s, 0))).normalize(); c.place(i, p, n, d); c.A[i * 4] = 0.2 * Math.min(1, room / 0.22); } c.moved(); c.at.iA.needsUpdate = true; };
    seed(L.cu, NU, U, 1); seed(L.cl, NL, W, -1);
  });
  const lash = [0.52, 0.7, 0.85].map((x, i) => { const X = x * side, y = Math.max(-0.99, Math.min(Math.sqrt(1 - X * X), U(X))); return { p: [X * 1.05, y * 1.05, 1.05 * Math.sqrt(Math.max(0, 1 - X * X - y * y))] as V3, z: -side * (lerp(0.75, 1.9, smooth(bl * 1.2)) + i * 0.16), k: 0.75 + 0.2 * i }; });
  return (
    <group>
      <mesh geometry={eyeGeo()} material={mat} />
      <mesh geometry={socketG()} material={lashM} position={[0, 0, Math.sqrt(1 - VIS * VIS)]} scale={1 - 0.07 * bl} />
      <mesh geometry={L.up} material={m.under} frustumCulled={false} /><mesh geometry={L.low} material={m.under} frustumCulled={false} />
      <mesh geometry={gu} material={m.card} frustumCulled={false} /><mesh geometry={gl} material={m.card} frustumCulled={false} />
      <mesh geometry={L.lu} material={lashM} frustumCulled={false} /><mesh geometry={L.ll} material={lashSoft} frustumCulled={false} />
      {lashes && lash.map((q, i) => <mesh key={i} geometry={lashG()} material={lashM} position={q.p} rotation={[-0.35, 0, q.z]} scale={q.k} />)}
    </group>
  );
};

/* ------------------------------------------------------------------ mouth and nose */
const wineM = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
const lipM = new THREE.MeshBasicMaterial({ color: "#5a3a42" });
const poutM = new THREE.MeshPhysicalMaterial({ color: "#d49a98", roughness: 0.4, clearcoat: 0.6 });
const tongueM = new THREE.MeshPhysicalMaterial({ color: "#ea8290", roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.2, emissive: "#8a2a3a", emissiveIntensity: 0.25 });
const noseM = new THREE.MeshPhysicalMaterial({ color: "#d59c9e", roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15, emissive: "#5a3036", emissiveIntensity: 0.3 });
const nostrilM = new THREE.MeshBasicMaterial({ color: "#3b2230" });
const shineM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.55) });
type Mouth = { w: number; c: number; top: number; bot: number; y: number };
const mouthAt = (sm: number, open: number): Mouth => { const p = Math.max(0, sm), s = Math.max(0, -sm); return { w: lerp(0.15 + 0.07 * p + 0.07 * s, p > 0 || s === 0 ? lerp(0.2, 0.37, p) : 0.29, smooth(open * 1.3)), c: lerp(0.018 + 0.07 * p - 0.12 * s, 0.12 * p - 0.11 * s, open), top: open * lerp(0.05, s > 0 ? 0.115 : 0.0, Math.max(p, s)), bot: open * lerp(0.22, s > 0 ? 0.33 : 0.36, Math.max(p, s)), y: -0.505 + 0.035 * s - 0.01 * open }; };
const MX = 30, MY = 12, LX = 64;
const MouthMesh: React.FC<{ t: number; q: Mouth; open: number; sm: number; jaw: number; wob: number }> = ({ t, q, open, sm, jaw, wob }) => {
  const g = useMemo(() => { const mk = (n: number, col = false) => { const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); b.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); if (col) b.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); return b; }; const bowl = mk((MX + 1) * (MY + 1), true), lip = mk((LX + 1) * 9), pout = mk((MX + 1) * 9); bowl.setIndex(gridIx(MX, MY)); lip.setIndex(gridIx(LX, 8, true)); pout.setIndex(gridIx(MX, 8, true)); return { bowl, lip, pout }; }, []);
  const shut = 1 - smooth(open * 5), kit = 0.024 * shut * (sm < 0 ? 1 - clamp01(-sm * 1.6) : 1), pout = clamp01(-sm * 1.4) * (0.55 + 0.45 * shut);
  const base = (x: number) => q.y + q.c * x * x - kit * Math.abs(Math.sin(Math.PI * x)) + wob * (0.012 * Math.sin(x * 5 + t * 31) + 0.008 * Math.sin(x * 9 - t * 47)) * (1 - x * x * 0.6);
  const top = (x: number) => base(x) + q.top * Math.pow(Math.max(0, 1 - x * x), 0.55), bot = (x: number) => base(x) - q.bot * Math.pow(Math.max(0, 1 - x * x), 0.5);
  useLayoutEffect(() => {
    const p = v3(), P = g.bowl.attributes.position as THREE.BufferAttribute, K = g.bowl.attributes.color as THREE.BufferAttribute, dep = Math.min(0.34, (q.top + q.bot) * 1.1);
    if (open > 0.02) { for (let i = 0; i <= MX; i++) { const x = -Math.cos((i / MX) * Math.PI), e = Math.sqrt(1 - x * x); for (let j = 0; j <= MY; j++) { const v = j / MY; faceAt(x * q.w, lerp(top(x), bot(x), v), jaw, Math.max(0, sm), p); const s = Math.pow(Math.sin(Math.PI * v), 0.6) * Math.sqrt(e), k = i * (MY + 1) + j; P.setXYZ(k, p.x * (1 - 0.1 * s), p.y, p.z + 0.012 - dep * s); const d = 1 - s; K.setXYZ(k, 0.055 + 0.42 * d * d, 0.008 + 0.09 * d * d, 0.022 + 0.12 * d * d); } } P.needsUpdate = K.needsUpdate = true; }
    const tube = (b: THREE.BufferGeometry, n: number, f: (i: number) => [number, number], r: (i: number) => number, lift: number) => {
      const A = b.attributes.position as THREE.BufferAttribute, N = b.attributes.normal as THREE.BufferAttribute, pts = Array.from({ length: n + 1 }, (_, i) => { const [x, y] = f(i); return faceAt(x, y, jaw, Math.max(0, sm), v3()); }), T = v3(), Z = v3(), o = v3();
      pts.forEach((c, i) => { T.subVectors(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]); if (T.lengthSq() < 1e-9) T.set(1, 0, 0); T.normalize(); Z.set(c.x * 0.7, c.y * 0.4, 1).addScaledVector(T, -Z.dot(T)).normalize(); o.crossVectors(Z, T).normalize(); for (let j = 0; j <= 8; j++) { const a = (j / 8) * Math.PI * 2, u = Math.cos(a), w = Math.sin(a), k = i * 9 + j, R = r(i); N.setXYZ(k, u * o.x + w * Z.x, u * o.y + w * Z.y, u * o.z + w * Z.z); A.setXYZ(k, c.x + R * N.getX(k) + Z.x * lift, c.y + R * N.getY(k) + Z.y * lift, c.z + R * N.getZ(k) + Z.z * lift); } });
      A.needsUpdate = N.needsUpdate = true;
    };
    const ang = (i: number) => (i / LX) * Math.PI * 2;
    tube(g.lip, LX, (i) => { const x = -Math.cos(ang(i)); return [x * q.w, i <= LX / 2 ? top(x) : bot(x)]; }, () => lerp(0.0115, 0.013, open), 0.03);
    if (pout > 0.02) tube(g.pout, MX, (i) => { const x = lerp(-0.62, 0.62, i / MX); return [x * q.w, bot(x) - 0.038 * pout]; }, (i) => 0.042 * pout * Math.sqrt(Math.max(0.01, 1 - (i / MX * 2 - 1) ** 2)), 0.012);
  });
  const h = q.top + q.bot, tg = h > 0.09 ? faceAt(0, bot(0) + 0.24 * h, jaw, 0) : null, ph = faceAt(0, (-0.35 + top(0)) / 2, jaw, 0), pl = Math.max(0, -0.35 - top(0));
  return (
    <>
      {open > 0.02 && <mesh geometry={g.bowl} material={wineM} frustumCulled={false} />}
      {tg && <mesh geometry={BALL} material={tongueM} position={[0.012 * Math.sin(t * 9) * open, tg.y + 0.012 * Math.sin(t * 13), tg.z - 0.13]} rotation={[-0.55, 0, 0]} scale={[q.w * 0.56, h * 0.17 + 0.02, 0.15]} />}
      <mesh geometry={g.lip} material={lipM} frustumCulled={false} />
      {pout > 0.02 && <mesh geometry={g.pout} material={poutM} frustumCulled={false} />}
      {pl > 0.01 && <mesh geometry={BALL} material={lipM} position={[0, ph.y, ph.z + 0.012]} scale={[0.0075, 0.5 * pl + 0.004, 0.012]} />}
    </>
  );
};
const noseG = lazy(() => { const g = new THREE.SphereGeometry(1, 36, 26), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * (0.86 + 0.3 * y) * 0.108, (y * 0.94 + (y > 0 ? -0.1 * (1 - Math.min(1, Math.abs(x) * 2.4)) : -0.1 * (1 - Math.abs(x)))) * 0.074, z * 0.07); } g.computeVertexNormals(); return g; });
const NOSEP = faceAt(0, -0.3);
/** tip of the nose, head space */
export const NOSE: V3 = [0, -0.3, NOSEP.z + 0.085];
/** the bridge just above the nose: a small blanket lies here */
export const BROWTOP: V3 = (() => { const p = faceAt(0, -0.13); return [0, p.y + 0.03, p.z + 0.06] as V3; })();
/** where a tear lets go of each eye */
export const LID: [V3, V3] = EYES.map((e) => { const p = faceAt(e.q * 0.55, -0.34); return [p.x, p.y, p.z + 0.06] as V3; }) as [V3, V3];

/* ------------------------------------------------------------------ ears, arms, tail, body */
const earSpec = (q: number): TubeSpec => ({
  n: 1500, seg: 18, rad: 20, w: (u) => (0.13 + 0.17 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.62)) * tipOff(u, 0.62), th: (u) => 0.085 * tipOff(u, 0.7) + 0.02, len: (u, s) => (s > 0.35 ? 0.09 : 0.15) + 0.08 * u, cw: 0.05, stand: 0.45,
  col: (u, c, s, o) => { o.copy(CREAM); const d = Math.hypot((u - 0.72) * 3.2, c * 0.95); o.lerp(SPOT, 0.85 * (1 - smooth((d - 0.55) / 0.25))); o.lerp(PALE, 0.6 * G(d - 0.85, 0.14)); if (s < -0.2) o.lerp(INNER_EAR, 0.8 * (1 - Math.abs(c)) * smooth(u * 5)); void q; },
});
const armSpec = (): TubeSpec => ({ n: 1100, seg: 14, rad: 18, w: (u) => lerp(0.3, 0.21, smooth(u)), th: (u) => lerp(0.3, 0.21, smooth(u)), len: () => 0.17, cw: 0.058, stand: 0.6, col: (u, c, s, o) => { o.copy(CREAM).lerp(PALE, 0.4 * u); const d = Math.hypot((u - 0.45) * 2.6, c - 0.6 * 0.5) + (s < 0 ? 1 : 0); o.lerp(SPOT, 0.7 * (1 - smooth((d - 0.35) / 0.2))); } });
const tailSpec = (): TubeSpec => ({ n: 1100, seg: 18, rad: 16, w: (u) => (0.2 + 0.12 * Math.sin(u * Math.PI)) * tipOff(u, 0.7), th: (u) => (0.2 + 0.12 * Math.sin(u * Math.PI)) * tipOff(u, 0.7), len: (u) => 0.2 + 0.1 * u, cw: 0.07, stand: 0.75, col: (u, c, s, o) => { o.copy(CREAM).lerp(SPOT, 0.8 * smooth((u - 0.62) / 0.12)); o.lerp(PALE, 0.7 * G(u - 0.6, 0.06)); void c; void s; } });
const HAUNCH = dn(0.72, -0.5, 0.42);
const bodyF: Surf = (d, o) => { mir.set(Math.abs(d.x), d.y, d.z); const k = 1 + 0.17 * G(mir.distanceTo(HAUNCH), 0.5) + 0.06 * G(d.y + 0.5, 0.5); const nk = lerp(1, 0.7, smooth(d.y / 0.85)); o.set(d.x * 0.94 * k * nk, d.y * 1.02, d.z * 0.9 * k * nk); if (o.y < -0.98) o.y = -0.98 + (o.y + 0.98) * 0.3; o.y -= 1.47; o.z -= 0.12; return o; };
const BODY_SPOTS: Crater[] = ([[-0.62, 0.05, 0.75, 0.2], [0.75, -0.25, 0.6, 0.24], [0.95, 0.3, 0, 0.26], [-0.95, -0.3, 0.1, 0.28], [-0.7, 0.3, -0.6, 0.3], [0.3, 0.2, -0.95, 0.36], [-0.3, -0.5, -0.85, 0.28]] as number[][]).map(([x, y, z, r]) => [bodyF(dn(x, y, z), v3()), r]);
const bodyCoat = lazy(() => blob(bodyF, 6400, (p, n, h, d) => { h.c.copy(CREAM).lerp(PALE, 0.8 * G(Math.hypot(d.x, d.y + 0.1), 0.55) * smooth(d.z * 2)); spotted(h.c, p, BODY_SPOTS); h.dir.set(p.x * 0.5, -1, 0.15 * Math.sign(d.z)); h.len = 0.21; h.w = 0.068; h.stand = 0.6; return d.y < 0.72; }, [44, 30], 0.6));
/* one paw: a bun with three toes, facing +z, sole down */
const toe = (x: number) => dn(x, -0.12, 1);
const TOES = [toe(-0.62), toe(0), toe(0.62)];
const pawF: Surf = (d, o) => { let k = 1; for (const q of TOES) k += 0.13 * G(d.distanceTo(q), 0.3); return o.set(d.x * 0.29 * k, d.y * 0.21, d.z * 0.31 * k); };
const pawCoat = lazy(() => blob(pawF, 1150, (p, n, h, d) => { h.c.copy(PALE).lerp(CREAM, 0.4); const s = Math.hypot(p.x - 0.06, p.z - 0.02) / 0.12; if (d.y > 0) { h.c.lerp(SPOT, 0.85 * (1 - smooth((s - 0.8) / 0.25))); } const cr = Math.min(Math.abs(d.x - 0.27), Math.abs(d.x + 0.27)); h.c.lerp(SPOT, 0.55 * G(cr, 0.06) * smooth((d.z - 0.5) * 4)); h.dir.set(p.x, -0.2 - (d.z > 0.5 ? 0.6 : 0), p.z + 0.25); h.len = 0.095; h.w = 0.042; h.stand = 0.5; return d.y > -0.8; }, [32, 22], 0.7));
const beanM = new THREE.MeshPhysicalMaterial({ color: "#e6b0ab", roughness: 0.6, sheen: 1, sheenColor: new THREE.Color("#ffd9d0"), sheenRoughness: 0.5 });
const footS: V3 = [1.15, 1.05, 1.3];
const SMALL = 0.72; // share of the strands that are drawn at fluff 1

export type BabyProps = { t: number; at: V3; s?: number; ry?: number; rx?: number; rz?: number; look?: [number, number]; blink?: number; smile?: number; open?: number; worry?: number; wet?: number; shiver?: number; ears?: [number, number]; pawL?: V3; pawR?: V3; cap?: number; body?: boolean; fluff?: number; glow?: number; reflect?: number; sniff?: number; children?: React.ReactNode };
export const Baby: React.FC<BabyProps> = ({ t, at, s = 1, ry = 0, rx = 0, rz = 0, look = [0, 0], blink = 0, smile = 0.35, open = 0, worry = 0, wet = 0, shiver = 0, ears = [0.6, 0.6], pawL = [-0.4, -2.28, 0.98], pawR = [0.4, -2.28, 0.98], cap = 0, body = true, fluff = 1, glow = 0, reflect = 0, sniff = 0, children }) => {
  const face = useMemo(furMats, []), fur = useMemo(furMats, []);
  const rig = useMemo(() => ({ ear: [-1, 1].map((q) => new Tube(earSpec(q))), arm: [0, 1].map(() => new Tube(armSpec())), tail: new Tube(tailSpec()) }), []);
  const share = Math.min(1, SMALL * fluff), wide = Math.min(1.6, 1 / Math.sqrt(Math.max(0.2, Math.min(1.3, fluff))));
  const sm = Math.max(-1, Math.min(1, smile)), op = clamp01(open), wob = clamp01(-sm * 1.5) * (0.35 + 0.65 * Math.max(worry, shiver)) * (1 - 0.4 * op), q = mouthAt(sm, op), jaw = op * 0.9;
  const paws: V3[] = [pawL, pawR], sh = 0.014 * shiver;
  const quake: V3 = [sh * Math.sin(t * 71), sh * 0.6 * Math.sin(t * 83 + 1), 0], breathe = 1 + 0.012 * Math.sin(t * 2.6);
  useLayoutEffect(() => {
    for (const m of [face, fur]) { const u: FurU = m.u; u.uT.value = t + shiver * 0.12 * Math.sin(t * 60); u.uGlow.value = glow * 0.5; u.uW.value = wide; }
    const u = face.u; u.uFace.value = 1; u.uJaw.value = jaw; u.uSm.value = Math.max(0, sm); u.uMy.value = q.y; u.uM.value.set(q.w, q.c, q.top, op > 0.02 ? q.bot : 0);
    rig.ear.forEach((e, i) => {
      const g = i ? 1 : -1, k = ears[i], w = 0.03 * Math.sin(t * 2.1 + i * 2), L = (a: V3, b: V3): V3 => [g * lerp(a[0], b[0], k) + w, lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
      e.pose([g * 0.56, 0.6, -0.06], L([0.86, 1.02, -0.02], [0.92, 0.78, 0.0]), L([1.5, 1.12, 0.12], [1.3, 0.24, 0.12]), L([1.72, 0.36, 0.3], [1.1, -0.78, 0.3]), [g * lerp(0.35, 0.8, k), lerp(0.9, 0.5, k), 0.75]);
    });
    if (body) {
      rig.arm.forEach((a, i) => { const g = i ? 1 : -1, p = paws[i], S: V3 = [g * 0.56, -1.02, 0.2]; a.pose(S, [S[0] + g * 0.2, S[1] - 0.3, S[2] + 0.22], [lerp(p[0], S[0], 0.42) + g * 0.14, lerp(p[1], S[1], 0.45), lerp(p[2], S[2], 0.3)], [p[0], p[1] + 0.04, p[2] - 0.08], [0, 0, 1]); });
      const w = 0.1 * Math.sin(t * 3.4) * Math.max(0, sm); rig.tail.pose([0.5, -2.15, -0.6], [1.15, -2.3, -0.75], [1.62, -2.35 + w, -0.1], [1.42 + w, -1.86 + w, 0.32], [0, 1, 0]);
    }
  });
  const br = 0.36 + 0.06 * worry - 0.03 * Math.max(0, -sm) * (1 - worry) + 0.03 * Math.max(0, sm) + 0.05 * Math.max(0, look[1]) - 0.05 * clamp01(blink);
  const sn = clamp01(sniff), nz = v3(0, -0.3 + 0.03 * sn + 0.012 * Math.max(0, sm), NOSEP.z + 0.02);
  return (
    <group position={at} rotation={[rx, ry, rz, "YXZ"]} scale={s}>
      <group position={quake}>
        <Coat m={face} cards={headCoat().cards} skin={headCoat().skin} share={share} />
        <Coat m={fur} cards={curlCoat()} />
        {rig.ear.map((e, i) => <Coat key={i} m={fur} cards={e.cards} skin={e.skin} share={Math.min(1, 0.8 * fluff)} />)}
        {EYES.map((e) => <group key={e.q} position={e.p} rotation={[0.02, e.yaw, 0]} scale={[ER, ER, ER * (1 - 0.2 * smooth(blink))]}><Eye t={t} look={look} blink={blink} smile={Math.max(0, sm)} worry={worry} wet={wet} reflect={reflect} side={e.q} yaw={e.yaw} m={fur} /></group>)}
        {EYES.map((e) => { const p = faceAt(e.q * (0.4 - 0.045 * worry), br + 0.03 * worry); return <group key={`b${e.q}`} position={[p.x, p.y, p.z + 0.03]} rotation={[-0.45, e.q * 0.38, e.q * (0.12 - 0.62 * worry - 0.1 * Math.max(0, sm))]} scale={[e.q, 1, 1]}><Coat m={fur} cards={browCoat()} /></group>; })}
        {wet > 0.75 && EYES.map((e, i) => <Tear key={`t${i}`} t={t + i} at={[LID[i][0], LID[i][1] + 0.05, LID[i][2] - 0.015]} s={0.075 * smooth((wet - 0.75) * 4)} stretch={0.35} />)}
        <group position={arr(nz)} rotation={[-0.12 - 0.2 * sn, 0, 0]} scale={[1 + 0.08 * sn, 1 - 0.12 * sn, 1]}>
          <mesh geometry={noseG()} material={noseM} />
          {[-1, 1].map((g) => <mesh key={g} geometry={BALL} material={nostrilM} position={[g * 0.043, -0.022, 0.054]} rotation={[0.3, g * 0.5, g * 0.5]} scale={[0.017 + 0.006 * sn, 0.0115 + 0.005 * sn, 0.01]} />)}
          <mesh geometry={BALL} material={shineM} position={[-0.028, 0.034, 0.0545]} rotation={[-0.6, -0.3, 0.2]} scale={[0.024, 0.0095, 0.006]} />
        </group>
        <MouthMesh t={t} q={q} open={op} sm={sm} jaw={jaw} wob={wob} />
        {cap > 0.01 && <group position={[-0.07, 0.13 + 0.5 * (1 - clamp01(cap)), -0.02]} rotation={[0.03, 0.5, 0.2]} scale={1.17 * smooth(cap * 3)}><Piece c={CAP_C} geo={capGeo()} up /></group>}
        {children}
      </group>
      {body && (
        <group position={[quake[0] * 0.6, 0, 0]} scale={[breathe, 1, breathe]}>
          <Coat m={fur} cards={bodyCoat().cards} skin={bodyCoat().skin} share={share} />
          {rig.arm.map((a, i) => <Coat key={i} m={fur} cards={a.cards} skin={a.skin} share={Math.min(1, 0.8 * fluff)} />)}
          <Coat m={fur} cards={rig.tail.cards} skin={rig.tail.skin} share={Math.min(1, 0.85 * fluff)} />
          {paws.map((p, i) => { const up = smooth((p[1] + 2.05) / 0.9); return <group key={i} position={p} rotation={[-1.15 * up, (i ? 1 : -1) * 0.14 * (1 - up), 0]}><Coat m={fur} cards={pawCoat().cards} skin={pawCoat().skin} share={Math.min(1, 0.95 * fluff)} />{up > 0.05 && <Beans />}</group>; })}
          {[-1, 1].map((g) => <group key={g} position={[g * 0.76, -2.3, 0.52]} rotation={[-0.25, g * 0.42, 0]} scale={footS}><Coat m={fur} cards={pawCoat().cards} skin={pawCoat().skin} share={Math.min(1, 0.95 * fluff)} /></group>)}
        </group>
      )}
    </group>
  );
};
const Beans: React.FC = () => <>{[[0, 0.03, 0.13, 0.1]].map(([x, z, a, b], i) => <mesh key={i} geometry={BALL} material={beanM} position={[x, -0.175, z]} scale={[a, 0.05, b]} />)}{[-1, 0, 1].map((i) => <mesh key={`t${i}`} geometry={BALL} material={beanM} position={[i * 0.155, -0.12, 0.215 - 0.04 * Math.abs(i)]} rotation={[-0.5, 0, 0]} scale={[0.058, 0.045, 0.062]} />)}</>;

/* ------------------------------------------------------------------ the shell */
const SZ = 1100, PW = 0.7;
const uvOf = (q: THREE.Vector3): [number, number] => { const h = Math.hypot(q.x, q.y), r = Math.pow(Math.acos(Math.max(-1, Math.min(1, q.z / q.length()))) / Math.PI, PW); return h < 1e-6 ? [0.5, 0.5] : [0.5 + (0.5 * r * q.x) / h, 0.5 + (0.5 * r * q.y) / h]; };
const BIG: number[][] = [[-0.46, 0.6, 0.65, 0.2], [0.5, 0.66, 0.56, 0.15], [0.12, 0.86, 0.5, 0.11], [-0.86, 0.36, 0.36, 0.13], [0.86, 0.3, 0.42, 0.1], [-0.12, 0.5, 0.86, 0.075], [0.3, -0.66, 0.69, 0.19], [-0.5, -0.58, 0.64, 0.13], [-0.1, -0.88, 0.46, 0.15], [0.76, -0.36, 0.54, 0.11], [-0.84, -0.26, 0.47, 0.1], [0.02, -0.46, 0.89, 0.06], [-0.2, 0.97, 0.1, 0.16], [0.7, -0.68, 0.2, 0.17], [0.3, 0.2, -0.9, 0.3], [-0.6, 0.3, -0.7, 0.24]];
/* seam: latitude of the crack at each longitude, a zigzag */
const COLS = 264;
const SEAM = (() => { const s = new Float32Array(COLS + 1), knots: [number, number][] = []; let i = 0, sg = 1; while (i < COLS) { knots.push([i, sg * (0.012 + 0.085 * hash(i * 1.7 + 2) ** 1.5) + 0.05 * Math.sin((i / COLS) * 18.8)]); sg = hash(i * 4.9 + 3) > 0.24 ? -sg : sg; i += 2 + Math.floor(8 * hash(i * 2.3 + 1) ** 1.6); } knots.push([COLS, knots[0][1]]); for (let k = 0; k + 1 < knots.length; k++) for (let c = knots[k][0]; c <= knots[k + 1][0]; c++) s[c] = lerp(knots[k][1], knots[k + 1][1], (c - knots[k][0]) / (knots[k + 1][0] - knots[k][0])) + 0.008 * (hash(c * 5.1) - 0.5); return s; })();
const seamAt = (phi: number) => { const x = fr(phi / (Math.PI * 2) + 2) * COLS, i = Math.floor(x); return lerp(SEAM[i], SEAM[Math.min(COLS, i + 1)], x - i); };
const sph = (lat: number, phi: number, r = 1, o = v3()) => o.set(Math.sin(phi) * Math.cos(lat) * r, Math.sin(lat) * r, Math.cos(phi) * Math.cos(lat) * r);
const bake = lazy(() => {
  const N = SZ * SZ, H = new Float32Array(N), A = new Float32Array(N), Q = new Float32Array(N * 3), F = new Uint8Array(N * 4), q = v3();
  for (let j = 0; j < SZ; j++) for (let i = 0; i < SZ; i++) {
    const a = ((i + 0.5) / SZ) * 2 - 1, b = ((j + 0.5) / SZ) * 2 - 1, r = Math.hypot(a, b), th = Math.PI * Math.pow(Math.min(1, r), 1 / PW), k = j * SZ + i, x = r < 1e-6 ? 0 : (a / r) * Math.sin(th), y = r < 1e-6 ? 0 : (b / r) * Math.sin(th), z = Math.cos(th);
    Q[k * 3] = x; Q[k * 3 + 1] = y; Q[k * 3 + 2] = z;
    const f = n3(x * 3 + 9, y * 3 + 9, z * 3 + 9) * 0.5 + n3(x * 7 + 5, y * 7, z * 7) * 0.25 + n3(x * 17 + 40, y * 17 + 40, z * 17 + 40) * 0.14 + n3(x * 41 + 60, y * 41 + 60, z * 41 + 60) * 0.11, m = smooth((n3(x * 1.7 + 21, y * 1.7 + 20.4, z * 1.7 + 22) * 0.75 + f * 0.3 - 0.5) / 0.14);
    H[k] = 0.05 * (f - 0.5) - 0.006 * m; A[k] = 0.86 + 0.32 * (f - 0.5) - 0.3 * m; F[k * 4] = 255; F[k * 4 + 1] = 255; F[k * 4 + 3] = 255;
  }
  const near = (c: THREE.Vector3, rad: number, fn: (k: number, d: number) => void) => {
    let x0 = 1, x1 = 0, y0 = 1, y1 = 0; const u = v3(Math.abs(c.y) > 0.9 ? 1 : 0, Math.abs(c.y) > 0.9 ? 0 : 1, 0).cross(c).normalize(), w = v3().crossVectors(c, u);
    for (let i = 0; i < 24; i++) { const g = (i / 24) * 6.2832; q.copy(c).multiplyScalar(Math.cos(rad)).addScaledVector(u, Math.sin(rad) * Math.cos(g)).addScaledVector(w, Math.sin(rad) * Math.sin(g)); const [a, b] = uvOf(q); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
    const m = 2 / SZ; for (let j = Math.max(0, Math.floor((y0 - m) * SZ)); j < Math.min(SZ, (y1 + m) * SZ); j++) for (let i = Math.max(0, Math.floor((x0 - m) * SZ)); i < Math.min(SZ, (x1 + m) * SZ); i++) { const k = j * SZ + i, d = Q[k * 3] * c.x + Q[k * 3 + 1] * c.y + Q[k * 3 + 2] * c.z; if (d > Math.cos(rad)) fn(k, Math.sqrt(Math.max(0, 2 - 2 * d))); }
  };
  const crater = (c: THREE.Vector3, a: number, s: number, big: boolean) => { if (c.z < -0.86) return; near(c, a * 1.9, (k, d0) => { const wob = 1 + 0.1 * (n3(Q[k * 3] * 14 + s, Q[k * 3 + 1] * 14, Q[k * 3 + 2] * 14) - 0.5) * 2, d = (d0 / a) * wob, rim = G(d - 1, d < 1 ? 0.17 : 0.34), dep = a * (big ? 0.17 : 0.2); H[k] += dep * ((d < 1 ? (Math.max(d * d, 0.3) - 1) * 1.0 : 0) + 0.5 * rim + (big ? 0.22 * G(d, 0.16) : 0)); A[k] += (d < 1 ? -(big ? 0.4 : 0.22) * (1 - smooth((d - 0.72) / 0.2)) : 0) + 0.2 * rim; }); };
  BIG.forEach(([x, y, z, a], i) => crater(dn(x, y, z), a, i * 3.1, true));
  for (let i = 0; i < 330; i++) { const y = 1 - 2 * hash(i * 1.31 + 4), g = hash(i * 2.17 + 8) * 6.2832, r = Math.sqrt(1 - y * y), a = 0.011 + 0.05 * Math.pow(hash(i * 3.3), 3.2); q.set(r * Math.cos(g), y, r * Math.sin(g)); crater(q.clone(), a, i, false); }
  // fissures: they start at the seam and wander off, forking
  const walk = (lat: number, phi: number, dl: number, dp: number, len: number, o0: number, s: number, dep: number) => {
    let a = lat, b = phi, x = dl, y = dp; const n = Math.round(len / 0.005);
    for (let i = 0; i < n; i++) {
      if (i % 11 === 0) { const g = (hash(s + i * 1.9) - 0.5) * 1.7, c = Math.cos(g), k = Math.sin(g); x = dl * c - dp * k; y = dl * k + dp * c; }
      a += x * 0.005; b += (y * 0.005) / Math.max(0.3, Math.cos(a)); const o = o0 + (1 - o0) * (i / n), c = sph(a, b); if (c.z < -0.6) return;
      near(c, 0.03, (m, d) => { const v = Math.round((d + 0.012 * (i / n)) * 255 / 0.05); if (v < F[m * 4]) { F[m * 4] = Math.min(255, v); F[m * 4 + 1] = Math.round(o * 250); } });
      if (dep < 2 && i > 8 && hash(s * 3 + i) > 0.96) { const g = hash(s + i) > 0.5 ? 0.9 : -0.9; walk(a, b, dl * Math.cos(g) - dp * Math.sin(g), dl * Math.sin(g) + dp * Math.cos(g), len * 0.45, o, s * 1.7 + i, dep + 1); }
    }
  };
  [-1.25, -0.92, -0.6, -0.3, 0.02, 0.34, 0.66, 0.98, 1.3].forEach((p, i) => { const sg = i % 2 ? -1 : 1; walk(seamAt(p), p, sg, (hash(i * 7.7) - 0.5) * 0.9, 0.34 + 0.4 * hash(i * 4.1), 0.05 + 0.25 * hash(i), i * 11.3 + 2, 0); if (hash(i * 9.1) > 0.45) walk(seamAt(p + 0.12), p + 0.12, -sg, (hash(i * 3.7) - 0.5) * 1.2, 0.2 + 0.25 * hash(i * 5.3), 0.25, i * 17.9 + 5, 1); });
  const D = new Uint8Array(N * 4), P = (i: number, j: number, o: THREE.Vector3) => { const k = Math.min(SZ - 1, Math.max(0, j)) * SZ + Math.min(SZ - 1, Math.max(0, i)), h = 1 + 1.25 * H[k]; return o.set(Q[k * 3] * h, Q[k * 3 + 1] * h, Q[k * 3 + 2] * h); }, e = v3(), f = v3(), g = v3(), h = v3();
  for (let j = 0; j < SZ; j++) for (let i = 0; i < SZ; i++) { const k = j * SZ + i; P(i + 1, j, e).sub(P(i - 1, j, f)); P(i, j + 1, g).sub(P(i, j - 1, h)); e.cross(g).normalize(); if (!Number.isFinite(e.x) || e.x * Q[k * 3] + e.y * Q[k * 3 + 1] + e.z * Q[k * 3 + 2] < 0) e.set(Q[k * 3], Q[k * 3 + 1], Q[k * 3 + 2]); D[k * 4] = 127.5 + 127.5 * e.x; D[k * 4 + 1] = 127.5 + 127.5 * e.y; D[k * 4 + 2] = 127.5 + 127.5 * e.z; D[k * 4 + 3] = 255 * clamp01(A[k]); }
  const tex = (d: Uint8Array) => { const x = new THREE.DataTexture(d as unknown as Uint8Array<ArrayBuffer>, SZ, SZ, THREE.RGBAFormat); x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = 4; x.needsUpdate = true; return x; };
  return { map: tex(D), fis: tex(F), h: (p: THREE.Vector3) => { const [a, b] = uvOf(p); return H[Math.min(SZ - 1, Math.floor(b * SZ)) * SZ + Math.min(SZ - 1, Math.floor(a * SZ))]; } };
});
const shellMat = () => {
  const b = bake(), u = { uMap: { value: b.map }, uFis: { value: b.fis }, uCrack: { value: 0 }, uLine: { value: 0 }, uGlow: { value: 1 }, uDim: { value: 0 }, uIn: { value: 1 }, uLd: { value: dn(-0.55, 0.62, 0.56) } };
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aK; centroid varying vec2 vK; centroid varying vec3 vQ; centroid varying vec3 vOn;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vK=aK; vQ=position; vOn=normal;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\ncentroid varying vec2 vK; centroid varying vec3 vQ; centroid varying vec3 vOn; uniform sampler2D uMap,uFis; uniform mat3 normalMatrix; uniform vec3 uLd; uniform float uCrack,uLine,uGlow,uDim,uIn;
        float g3(vec3 p){ p=fract(p*vec3(0.1031,0.1030,0.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
        float s3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(g3(i),g3(i+vec3(1,0,0)),f.x),mix(g3(i+vec3(0,1,0)),g3(i+vec3(1,1,0)),f.x),f.y),mix(mix(g3(i+vec3(0,0,1)),g3(i+vec3(1,0,1)),f.x),mix(g3(i+vec3(0,1,1)),g3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace("#include <color_fragment>", `vec3 on=normalize(vOn), glo=vec3(0.0); float self=1.0;
        if(vK.x<0.5){ vec3 q=normalize(vQ); float rr=pow(acos(clamp(q.z,-1.0,1.0))/3.14159265,${PW}); vec2 uv=0.5+0.5*rr*q.xy/max(length(q.xy),1e-5);
          float fw=length(fwidth(q)), lod=clamp(log2(max(1.0,fw*130.0)),0.0,3.0); vec4 T=textureLod(uMap,uv,lod); vec2 F=textureLod(uFis,uv,0.0).xy; on=normalize(T.xyz*2.0-1.0); float gn=s3(q*95.0)*0.6+s3(q*210.0)*0.4; gn=mix(gn,0.5,smoothstep(0.004,0.014,fw)); float a=clamp(T.a+(gn-0.5)*0.16,0.0,1.0);
          diffuseColor.rgb=mix(vec3(0.225,0.255,0.355),vec3(0.86,0.79,0.66),smoothstep(0.25,0.98,a)); on=normalize(on+0.10*(gn-0.5));
          float k=uCrack-F.y, d=F.x*0.05, w=max(0.0095,fw*0.8)*clamp(k*3.0,0.0,1.0); if(k>0.0){ glo+=vec3(2.6,1.75,0.85)*(1.0-smoothstep(w*0.55,w,d))+vec3(1.0,0.62,0.26)*exp(-d*70.0)*0.55*clamp(k*3.0,0.0,1.0); diffuseColor.rgb*=1.0-0.55*(1.0-smoothstep(w,w*2.2,d)); }
          glo+=vec3(1.0,0.66,0.30)*uLine*exp(-max(0.0,vK.y)*26.0)*0.55+vec3(2.4,1.8,1.0)*uLine*(1.0-smoothstep(0.004,0.010,vK.y));
          self=0.30+0.78*clamp(dot(on,uLd),0.0,1.0)+0.12*on.z; }
        else if(vK.x<1.5){ float st=s3(normalize(vQ)*46.0)*0.5+s3(vQ*120.0)*0.5; diffuseColor.rgb=vColor.rgb*(0.72+0.5*st); glo+=vec3(1.0,0.60,0.25)*vK.y*vK.y*uIn*0.42; self=0.75; }
        else { diffuseColor.rgb=vColor.rgb*(0.66+0.4*s3(vQ*9.0)+0.26*s3(vQ*60.0)); glo+=vec3(0.9,0.55,0.27)*uIn*0.12; self=0.25; }
        diffuseColor.rgb*=mix(1.0,0.42,uDim);`)
      .replace("#include <normal_fragment_begin>", "vec3 normal=normalize(normalMatrix*on); if(vK.x>0.5&&dot(normal,vViewPosition)<0.0) normal=-normal; vec3 nonPerturbedNormal=normal;")
      .replace("#include <opaque_fragment>", `{ float rim=1.0-abs(dot(normalize(normalMatrix*normalize(vQ)),normalize(vViewPosition))); outgoingLight=outgoingLight*0.55+diffuseColor.rgb*vec3(1.0,0.955,0.87)*self*uGlow*mix(1.0,0.07,uDim)*(1.0+0.35*rim*rim)+vec3(0.10,0.16,0.34)*uDim*rim*rim*0.5+glo; }\n#include <opaque_fragment>`);
  };
  return { m, u };
};
type ShellMat = ReturnType<typeof shellMat>;
const RIN = 0.895;
/** one half of the egg: outside, broken edge, inside */
const half = (sg: 1 | -1) => {
  const b = bake(), P: number[] = [], N: number[] = [], K: number[] = [], Co: number[] = [], ix: number[] = [], c = new THREE.Color(), p = v3(), n = v3();
  const sheet = (rows: number, f: (i: number, j: number) => void) => { const o = P.length / 3; for (let i = 0; i <= COLS; i++) for (let j = 0; j <= rows; j++) f(i, j); for (const v of gridIx(COLS, rows)) ix.push(o + v); };
  const put = (k0: number, k1: number, col: THREE.Color) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); K.push(k0, k1); Co.push(col.r, col.g, col.b); };
  const ROWS = 30, ph = (i: number) => (i / COLS) * Math.PI * 2;
  sheet(ROWS, (i, j) => { const S = SEAM[i % COLS], lat = lerp(S, (sg * Math.PI) / 2, Math.pow(j / ROWS, 1.25)); sph(lat, ph(i), 1, p); n.copy(p); p.multiplyScalar(1 + 0.9 * b.h(p)); put(0, Math.abs(lat - S), c.set("#ffffff")); });
  const wall: [number, string][] = [[1, "#cfc8ba"], [0.985, "#efe6d2"], [0.955, "#f6ecd6"], [0.925, "#d9c6a8"], [RIN, "#c9ad86"]];
  sheet(4, (i, j) => { const S = SEAM[i % COLS], r = wall[j][0]; sph(S, ph(i), 1, p); const rr = j ? r : r * (1 + 0.9 * b.h(p)); sph(S + sg * (j === 0 ? 0 : 0.03 * (hash(i * 3.7 + j * 11) - 0.35) + 0.012 * j * 0.6), ph(i), rr, p); n.set(0, -sg, 0.25 * Math.cos(ph(i))).normalize(); put(1, (1 - r) / (1 - RIN), c.set(wall[j][1])); });
  sheet(12, (i, j) => { const S = SEAM[i % COLS] + sg * 0.03; sph(lerp(S, (sg * Math.PI) / 2, j / 12), ph(i), RIN, p); n.copy(p).negate().normalize(); put(2, 0, c.set("#94897f").multiplyScalar(lerp(1, 0.6, j / 12))); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aK", new THREE.Float32BufferAttribute(K, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(Co, 3)); g.setIndex(ix); return g;
};
const upG = lazy(() => half(1)), lowG = lazy(() => half(-1));
/** a jagged tile of shell round direction c, `a` radians across */
const tile = (c: THREE.Vector3, a: number, seed: number, teeth = 11, rough = 0.35, shard = false) => {
  const b = bake(), u = v3(Math.abs(c.y) > 0.9 ? 1 : 0, Math.abs(c.y) > 0.9 ? 0 : 1, 0).cross(c).normalize(), w = v3().crossVectors(c, u), M = teeth * 12, R = 9, P: number[] = [], N: number[] = [], K: number[] = [], Co: number[] = [], ix: number[] = [], col = new THREE.Color(), p = v3(), n = v3();
  const knots = Array.from({ length: shard ? teeth : teeth * 2 }, (_, i) => (shard ? 0.68 + rough * hash(seed + i * 3.3) : 1 + rough * (i % 2 ? 0.5 : -0.5) * 1.4 * hash(seed + i * 3.3) + 0.16 * (hash(seed * 2 + i) - 0.5)));
  const step = (Math.PI * 2) / knots.length, edge = (i: number) => { const x = ((i % M) / M) * knots.length, k = Math.floor(x), f = (x - k) * step, r0 = knots[k], r1 = knots[(k + 1) % knots.length]; return a * ((r0 * r1 * Math.sin(step)) / (r0 * Math.sin(f) + r1 * Math.sin(step - f)) + 0.05 * (hash(seed + (i % M) * 1.9) - 0.5)); };
  const at = (i: number, s: number, r: number) => { const g = (i / M) * Math.PI * 2, d = edge(i) * s; return p.copy(c).multiplyScalar(Math.cos(d)).addScaledVector(u, Math.sin(d) * Math.cos(g)).addScaledVector(w, Math.sin(d) * Math.sin(g)).multiplyScalar(r); };
  const sheet = (rows: number, f: (i: number, j: number) => void) => { const o = P.length / 3; for (let i = 0; i <= M; i++) for (let j = 0; j <= rows; j++) f(i, j); for (const v of gridIx(M, rows)) ix.push(o + v); };
  const put = (k0: number, k1: number) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); K.push(k0, k1); Co.push(col.r, col.g, col.b); };
  col.set("#ffffff"); sheet(R, (i, j) => { at(i, j / R, 1); n.copy(p); p.multiplyScalar(1 + 0.9 * b.h(p)); put(0, 9); });
  const wall: [number, string][] = [[1, "#cfc8ba"], [0.985, "#efe6d2"], [0.955, "#f6ecd6"], [0.925, "#d9c6a8"], [RIN, "#c9ad86"]];
  sheet(4, (i, j) => { col.set(wall[j][1]); at(i, 1, 1); n.copy(p).addScaledVector(c, -p.dot(c)).normalize(); at(i, 1 - 0.015 * j * hash(i + j * 7), j ? wall[j][0] : 1 + 0.9 * b.h(p)); put(1, (1 - wall[j][0]) / (1 - RIN)); });
  col.set("#94897f"); sheet(3, (i, j) => { at(i, 0.95 * (1 - j / 3), RIN); n.copy(p).negate().normalize(); put(2, 0); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aK", new THREE.Float32BufferAttribute(K, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(Co, 3)); g.setIndex(ix); return g;
};
const CAP_C = dn(-0.4, 0.62, 0.62), capGeo = lazy(() => tile(CAP_C, 0.78, 7, 9, 0.4));
const plainShell = lazy(() => { const s = shellMat(); s.u.uGlow.value = 0.55; s.u.uIn.value = 0.4; return s; });
/** a tile standing on its own; up = turned so its middle points to +y */
const Piece: React.FC<{ c: THREE.Vector3; geo: THREE.BufferGeometry; up?: boolean; m?: ShellMat }> = ({ c, geo, up, m }) => { const q = useMemo(() => (up ? new THREE.Quaternion().setFromUnitVectors(c, v3(0, 1, 0)) : new THREE.Quaternion()), [c, up]); return <mesh geometry={geo} material={(m ?? plainShell()).m} quaternion={q} castShadow receiveShadow />; };

/* fur pushing out past the broken edge */
const rimCoat = (sg: 1 | -1) => { const c = new Cards(1000), col = new THREE.Color(), p = v3(), n = v3(), d = v3(); for (let i = 0; i < 1000; i++) { const phi = lerp(-1.5, 1.5, fr((i + 1) * 0.7548776662)), lock = n3(phi * 7, sg * 3, 1), S = seamAt(phi) + sg * 0.03; sph(S + sg * 0.05 * hash(i * 1.9), phi, 0.87 - 0.02 * hash(i), p); n.copy(p).normalize(); d.set((lock - 0.5) * 1.6, -sg * 0.5 + sg * 0.6 * lock, 0.2); d.addScaledVector(n, -d.dot(n)).normalize(); col.copy(CREAM).lerp(PALE, hash(i * 3.3)); c.add(p, n, d, col, (0.07 + 0.13 * lock) * (0.7 + 0.5 * hash(i * 7.7)), 0.04, 1.1); } return c; };
const rimU = lazy(() => rimCoat(1)), rimL = lazy(() => rimCoat(-1));
const MER = 0.53, MEZ = 0.35; // the big eye: radius, how far forward
const nestF: Surf = (d, o) => o.copy(d).multiplyScalar(0.79 + 0.06 * G(d.z + 0.1, 0.5)).setZ(d.z * 0.8 - 0.03);
const nestCoat = lazy(() => blob(nestF, 4200, (p, n, h, d) => { const r = Math.hypot(p.x, p.y), eR = MER * VIS; h.c.copy(CREAM).lerp(DARK, 0.8 * (1 - smooth((r - eR) / 0.04))); h.c.lerp(PINK, 0.35 * G(Math.hypot(p.x, p.y + 0.62), 0.2)); h.dir.set(p.x, p.y, -0.1); h.len = 0.12 + 0.06 * smooth((r - eR) * 4); h.w = 0.05; h.stand = 0.7; return d.z > -0.1 && r > eR * 0.985; }, [48, 32], 0));
export type MoonEye = { look: [number, number]; blink: number; wet?: number; reflect?: number; smile?: number };
const BITS = 26;
const pieces = lazy(() => Array.from({ length: BITS }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / BITS, a = i * 2.39996 + 0.4, r = Math.sqrt(1 - y * y), c = v3(r * Math.cos(a), y, r * Math.sin(a)); return { c, geo: tile(c, 0.36 + 0.14 * hash(i * 3.7), i * 5.1, 5 + (i % 3), 0.62, true) }; }));
const crumbG = lazy(() => new THREE.DodecahedronGeometry(1, 0));
const crumbM = new THREE.MeshLambertMaterial({ color: "#d8cfbf", emissive: "#fff0d0", emissiveIntensity: 0.35, flatShading: true });
const SLANT = 0.17;
export const Moon: React.FC<{ t: number; at: V3; r?: number; ry?: number; rx?: number; rz?: number; crack?: number; open?: number; eye?: MoonEye; glow?: number; burst?: number; dim?: number }> = ({ t, at, r = 1, ry = 0, rx = 0, rz = 0, crack = 0, open = 0, eye, glow = 1, burst, dim = 0 }) => {
  const sh = useMemo(shellMat, []), fur = useMemo(furMats, []), rim = useMemo(furMats, []);
  const cr = useMemo(() => new THREE.InstancedMesh(crumbG(), crumbM, 90), []);
  const op = clamp01(open), bang = burst !== undefined, ey = eye ?? { look: [0, 0] as [number, number], blink: 0 };
  useLayoutEffect(() => {
    const u = sh.u; u.uCrack.value = clamp01(crack); u.uGlow.value = 0.72 * glow; u.uDim.value = dim; u.uLine.value = (0.45 + 0.55 * clamp01(crack)) * lerp(1, 0.35, smooth(op * 5)); u.uIn.value = bang ? Math.max(0.3, 2.4 - (burst ?? 0) * 3) : 0.8 + 0.5 * glow;
    fur.u.uT.value = rim.u.uT.value = t; fur.u.uTint.value.setRGB(0.74, 0.7, 0.74); fur.u.uGlow.value = 0.16 * glow * (1 - 0.5 * dim); fur.u.uGlowC.value.set("#ffdcb4"); fur.u.uRim.value = 0.1; rim.u.uLen.value = smooth(op * 6); rim.u.uGlow.value = 0.34 * glow * (1 - 0.6 * dim); rim.u.uRim.value = 0.25;
    if (bang && burst! >= 0) { const o = new THREE.Object3D(); for (let i = 0; i < 90; i++) { const y = 1 - 2 * hash(i * 1.7), a = hash(i * 2.9) * 6.283, q = Math.sqrt(1 - y * y), d = 0.95 + (1.4 + 3.6 * hash(i * 4.1)) * (1 - Math.exp(-1.7 * burst!)); o.position.set(q * Math.cos(a) * d, y * d, q * Math.sin(a) * d); o.rotation.set(burst! * 7 * hash(i), burst! * 9 * hash(i + 3), 0); o.scale.setScalar((0.012 + 0.03 * hash(i * 5.7) ** 2) * (1 - smooth((burst! - 0.9) / 0.8))); o.updateMatrix(); cr.setMatrixAt(i, o.matrix); } cr.instanceMatrix.needsUpdate = true; cr.frustumCulled = false; }
  });
  if (bang) {
    const b = burst!; if (b < 0) return null;
    return (
      <group position={at} rotation={[rx, ry, rz, "YXZ"]} scale={r}>
        <group rotation={[0, 0, SLANT]}>
          {pieces().map(({ c, geo }, i) => { const h = hash(i * 7.3), d = (1.5 + 1.6 * h) * (1 - Math.exp(-2.6 * b)) + 0.55 * b, sp = 2.4 + 4.5 * hash(i * 3.1), k = 1 - smooth((b - 1.3) / 0.9), o = c.clone().multiplyScalar(0.95 + d); if (k <= 0.01) return null; return <group key={i} position={arr(o)} rotation={[b * sp * (hash(i) - 0.5) * 2, b * sp * (hash(i + 9) - 0.5) * 2, b * sp * 0.7 * (h - 0.5)]} scale={k}><group position={arr(c.clone().multiplyScalar(-0.95))}><mesh geometry={geo} material={sh.m} castShadow /></group></group>; })}
        </group>
        <primitive object={cr} />
        <Glow at={[0, 0, 0.4]} s={3.2 + 5 * b} color="#ffe2ad" k={0.95 * Math.max(0, 1 - b / 0.4)} />
      </group>
    );
  }
  return (
    <group position={at} rotation={[rx, ry, rz, "YXZ"]} scale={r}>
      <group rotation={[0, 0, SLANT]}>
        <group rotation={[-op * 1.02, 0, 0]}><mesh geometry={upG()} material={sh.m} castShadow receiveShadow />{op > 0.005 && <Coat m={rim} cards={rimU()} />}</group>
        <group rotation={[op * 0.72, 0, 0]}><mesh geometry={lowG()} material={sh.m} castShadow receiveShadow />{op > 0.005 && <Coat m={rim} cards={rimL()} />}</group>
        {op > 0.004 && <group rotation={[0, 0, -SLANT]}><Coat m={fur} cards={nestCoat().cards} skin={nestCoat().skin} shadow={false} /><group position={[0, -0.02, MEZ]} scale={MER}><Eye t={t} look={ey.look} blink={ey.blink} smile={ey.smile ?? 0} wet={ey.wet ?? 0.25} reflect={ey.reflect ?? 0} side={1} lit={1.12} lashes={false} m={fur} /></group></group>}
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ the cradle */
export const CRADLE_HEAD: { at: V3; s: number; ry: number } = { at: [0.02, 0.3, 0.4], s: 0.44, ry: 0.06 };
const SLEEP_SPOTS: Crater[] = [[v3(-0.32, 0.42, -0.1), 0.15], [v3(0.36, 0.4, -0.22), 0.12], [v3(0.02, 0.5, -0.5), 0.17], [v3(-0.6, 0.12, 0), 0.12], [v3(0.62, 0.1, 0.05), 0.13]];
const curlF: Surf = (d, o) => { const k = 1 + 0.1 * G(d.distanceTo(dn(0.75, 0.4, 0.1)), 0.5); return o.set(d.x * 0.74 * k, d.y * 0.5 * k + 0.02, d.z * 0.6 - 0.16); };
const curlBody = lazy(() => blob(curlF, 5200, (p, n, h, d) => { h.c.copy(CREAM); spotted(h.c, p, SLEEP_SPOTS); h.dir.set(d.x + 0.8, -0.35 - 0.3 * d.y, d.z * 0.6 + 0.1); h.len = 0.1; h.w = 0.034; h.stand = 0.65; return d.y > -0.35; }, [40, 28], 0.9));
const curlTail = (): TubeSpec => ({ n: 1000, seg: 20, rad: 16, w: (u) => (0.1 + 0.05 * Math.sin(u * Math.PI)) * tipOff(u, 0.75), th: (u) => (0.1 + 0.05 * Math.sin(u * Math.PI)) * tipOff(u, 0.75), len: () => 0.095, cw: 0.034, stand: 0.75, col: tailSpec().col });
export const Cradle: React.FC<{ t: number; at: V3; r?: number; ry?: number; rx?: number; close?: number; breathe?: number; look?: number; blink?: number; glow?: number; children?: React.ReactNode }> = ({ t, at, r = 1, ry = 0, rx = 0, close = 0, breathe = 1, look = 0, blink = 1, glow = 0.35, children }) => {
  const sh = useMemo(shellMat, []), hood = useMemo(shellMat, []), fur = useMemo(furMats, []), tail = useMemo(() => new Tube(curlTail()), []);
  const k = clamp01(close), b = Math.sin(t * 1.9) * breathe, H = CRADLE_HEAD;
  useLayoutEffect(() => {
    for (const s of [sh, hood]) { s.u.uGlow.value = 0.5 + 0.35 * glow; s.u.uIn.value = 0.7 + 4.2 * k; s.u.uLine.value = 0.6 * smooth((k - 0.55) / 0.45); }
    fur.u.uT.value = t; fur.u.uGlow.value = glow * 0.5 + 0.5 * k; if (k > 0) fur.u.uGlowC.value.set("#fff0cf").lerp(C("#ffc67a"), 0.7 * k);
    tail.pose([0.6, 0.02, -0.3], [0.95, 0.12, 0.1], [0.82, 0.2, 0.5], [0.42 + 0.01 * b, 0.12, 0.72], [0, 1, 0]);
  });
  return (
    <group position={at} rotation={[rx, ry, 0, "YXZ"]} scale={r}>
      <mesh geometry={lowG()} material={sh.m} castShadow receiveShadow />
      {/* the other half folds away behind like the hood of a pram, and comes back over */}
      <group rotation={[-lerp(1.92, 0.31, k), 0, 0]} scale={1.022}><mesh geometry={upG()} material={hood.m} castShadow receiveShadow /></group>
      <group scale={[1 + 0.008 * b, 1 + 0.03 * b, 1 + 0.008 * b]}><Coat m={fur} cards={curlBody().cards} skin={curlBody().skin} /></group>
      <Coat m={fur} cards={tail.cards} skin={tail.skin} />
      {[-1, 1].map((q) => <group key={q} position={[q * 0.2 + 0.02, 0.03, 0.84]} rotation={[0.3, q * 0.12, 0]} scale={0.46}><Coat m={fur} cards={pawCoat().cards} skin={pawCoat().skin} /></group>)}
      <Baby t={t} at={[H.at[0], H.at[1] + 0.008 * b, H.at[2]]} s={H.s} ry={H.ry} rz={0.07} rx={0.12} body={false} ears={[0.95, 1.02]} blink={blink} look={[look, 0]} smile={0.3} glow={glow + 0.85 * k} fluff={0.95}>{children}</Baby>
      {k > 0.3 && <Glow at={[0, 0.2, 0.5]} s={1.5} color="#ffd79a" k={0.6 * smooth((k - 0.3) / 0.6)} />}
    </group>
  );
};

/* ------------------------------------------------------------------ the giant paw */
const bigTOES = [-0.78, -0.27, 0.27, 0.78];
const palmF: Surf = (d, o) => o.set(d.x * 0.98, d.y * 0.56 + 0.46, d.z * 0.82);
const palmCoat = lazy(() => blob(palmF, 3600, (p, n, h, d) => { h.c.copy(CREAM).lerp(PALE, 0.4 * smooth(d.z)); spotted(h.c, p, [[v3(0.34, 0.92, 0.42), 0.25], [v3(-0.5, 0.86, 0.3), 0.16], [v3(-0.05, 0.72, 0.72), 0.12]]); h.dir.set(p.x * 0.4, -0.7, 0.7); h.len = 0.2; h.w = 0.062; h.stand = 0.55; return d.y > -0.82; }, [40, 28], 0.8));
const toeF: Surf = (d, o) => o.set(d.x * 0.3, d.y * 0.29, d.z * 0.4 + 0.18);
const toeCoat = lazy(() => blob(toeF, 1000, (p, n, h, d) => { h.c.copy(PALE).lerp(CREAM, 0.35 - 0.3 * d.z); h.dir.set(p.x, -0.35, 0.9); h.len = 0.135; h.w = 0.052; h.stand = 0.5; return !(d.y < -0.62 && d.z > -0.5) && d.z > -0.8; }, [28, 20], 0.7));
const legSpec = (): TubeSpec => ({ n: 5200, seg: 26, rad: 24, skew: 1.7, w: (u) => lerp(0.98, 0.66, smooth(u * 1.35)) + 0.12 * smooth((u - 0.85) / 0.15), th: (u) => lerp(0.9, 0.6, smooth(u * 1.35)), len: (u) => lerp(0.44, 0.3, u), cw: 0.105, stand: 0.42, col: (u, c, s, o) => { o.copy(CREAM); for (const [a, b, r] of [[0.16, 0.45, 0.34], [0.3, -0.55, 0.42], [0.46, 0.2, 0.4], [0.62, -0.3, 0.45]]) { const d = Math.hypot((u - a) * 7, c - b) / (r * 1.5) + (s < 0 ? 0.6 : 0); o.lerp(PALE, 0.6 * G(d - 1.1, 0.16)); o.lerp(SPOT, 0.85 * (1 - smooth((d - 0.8) / 0.2))); } } });
export const Paw: React.FC<{ t: number; at: V3; s?: number; ry?: number; rx?: number; rz?: number; curl?: number; fluff?: number }> = ({ t, at, s = 1, ry = 0, rx = 0, rz = 0, curl = 0, fluff = 1 }) => {
  const fur = useMemo(furMats, []), leg = useMemo(() => new Tube(legSpec()), []), share = Math.min(1, 0.85 * fluff), c = clamp01(curl);
  useLayoutEffect(() => { fur.u.uT.value = t; fur.u.uGlow.value = 0.07; fur.u.uRim.value = 0.26; leg.pose([0, 5.6, -2.9], [0, 3.4, -1.7], [0, 1.9, -0.75], [0, 0.55, -0.05], [0, 0.35, 1]); });
  return (
    <group position={at} rotation={[rx, ry, rz, "YXZ"]} scale={s}>
      <Coat m={fur} cards={leg.cards} skin={leg.skin} share={share} />
      <Coat m={fur} cards={palmCoat().cards} skin={palmCoat().skin} share={share} />
      <mesh geometry={BALL} material={beanM} position={[0, -0.01, -0.06]} scale={[0.52, 0.17, 0.4]} castShadow />
      {[-1, 1].map((q) => <mesh key={q} geometry={BALL} material={beanM} position={[q * 0.27, 0, -0.2]} scale={[0.27, 0.15, 0.27]} />)}
      {bigTOES.map((x, i) => { const o = Math.abs(x) > 0.5 ? 1 : 0; return (
        <group key={i} position={[x * 0.86, 0.34, 0.62 - 0.2 * o]} rotation={[0.12 + 1.05 * c + 0.03 * Math.sin(t * 2 + i), x * (0.42 - 0.75 * c), 0, "YXZ"]}>
          <Coat m={fur} cards={toeCoat().cards} skin={toeCoat().skin} share={share} />
          <mesh geometry={BALL} material={beanM} position={[0, -0.215, 0.3]} rotation={[-0.25, 0, 0]} scale={[0.175, 0.1, 0.2]} castShadow />
        </group>); })}
    </group>
  );
};

/* ------------------------------------------------------------------ tear, cape */
const tearM = new THREE.ShaderMaterial({ transparent: true, depthWrite: true,
  vertexShader: "varying vec3 vN,vV,vP; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }",
  fragmentShader: `varying vec3 vN,vV,vP; float sp(vec2 p,vec2 c,vec2 r){ return 1.0-smoothstep(0.75,1.0,length((p-c)/r)); }
  void main(){ vec3 n=normalize(vN); float f=1.0-max(0.0,dot(n,normalize(vV))); vec3 c=mix(vec3(0.10,0.26,0.52),vec3(0.42,0.72,1.0),smoothstep(0.35,-0.95,n.y)); c=mix(c,vec3(0.03,0.09,0.26),smoothstep(0.45,0.85,f)*0.7); c+=vec3(0.6,0.85,1.1)*pow(f,4.0);
    float h=max(sp(n.xy,vec2(-0.36,0.40),vec2(0.17,0.24)),0.9*sp(n.xy,vec2(0.38,-0.45),vec2(0.12,0.08))); c=mix(c,vec3(2.1,2.2,2.4),h); gl_FragColor=vec4(c,mix(0.62,0.97,max(h,smoothstep(0.3,0.9,f))));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });
export const Tear: React.FC<{ t: number; at: V3; s?: number; stretch?: number }> = ({ t, at, s = 1, stretch = 0 }) => {
  const g = useMemo(() => new THREE.SphereGeometry(1, 36, 28), []), o = useMemo(() => (g.attributes.position as THREE.BufferAttribute).clone(), [g]);
  useLayoutEffect(() => {
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = o.getX(i), y = o.getY(i), z = o.getZ(i), up = Math.max(0, y), k = (1 - stretch * 0.62 * up * up) * (1 + 0.05 * Math.sin(t * 13 + y * 3.5)) * (1 - 0.12 * stretch); p.setXYZ(i, x * k, y * (1 - 0.045 * Math.sin(t * 13)) + stretch * 1.05 * up * up * up, z * k); }
    p.needsUpdate = true; g.computeVertexNormals();
  });
  return <mesh geometry={g} material={tearM} position={at} scale={s} />;
};
/* azimuth 0 = front. How high the cape reaches there (as a unit y): low under the chin, up round the neck behind */
const hem = (az: number) => lerp(-0.6, 0.6, smooth((Math.abs(az) - 0.32) / 1.0));
const capeF: Surf = (d, o) => { const low = smooth((0.1 - d.y) / 0.9); return o.set(d.x * (0.55 + 0.13 * low), d.y * 0.52, d.z * (0.53 + 0.1 * low)); };
const capeCoat = lazy(() => blob(capeF, 5200, (p, n, h, d) => { const az = Math.atan2(d.x, d.z), e = hem(az) - d.y, col = 1 - smooth((e - 0.05) / 0.22); h.c.copy(CREAM).lerp(PALE, 0.7 * col); spotted(h.c, p, [[v3(-0.5, -0.12, 0.2), 0.1], [v3(0.5, -0.2, 0.1), 0.12], [v3(0.1, -0.05, -0.55), 0.16], [v3(-0.35, 0.05, -0.42), 0.09]]); h.dir.set(p.x * 0.8, lerp(-1, 0.25, col), p.z * 0.8); h.len = 0.17 + 0.05 * col; h.w = 0.05; h.stand = lerp(0.6, 1.5, col); return e > 0 && d.y > -0.86; }, [48, 32], 1));
const capeSkin = lazy(() => { const g = capeCoat().skin.clone(), p = g.attributes.position as THREE.BufferAttribute, ix = Array.from(g.index!.array), ok = (i: number) => { const x = p.getX(i) / 0.59, y = p.getY(i) / 0.52, z = p.getZ(i) / 0.57; return y < hem(Math.atan2(x, z)) - 0.02; }; const out: number[] = []; for (let i = 0; i < ix.length; i += 3) if (ok(ix[i]) && ok(ix[i + 1]) && ok(ix[i + 2])) out.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(out); return g; });
export const FluffCape: React.FC<{ t: number; k?: number; glow?: number }> = ({ t, k = 1, glow = 0.5 }) => {
  const fur = useMemo(furMats, []), e = spring01(clamp01(k) * 0.6, 2.4, 0.5);
  useLayoutEffect(() => { fur.u.uT.value = t; fur.u.uLen.value = 0.25 + 0.85 * e; fur.u.uGlow.value = glow * 0.75; fur.u.uRim.value = 0.3; });
  if (k <= 0.01) return null;
  return <group scale={[lerp(0.94, 1, e), lerp(0.9, 1, e), lerp(0.94, 1, e)]}><Coat m={fur} cards={capeCoat().cards} skin={capeSkin()} /></group>;
};
