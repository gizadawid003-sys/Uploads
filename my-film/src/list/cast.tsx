/* LIST: the cast. SnailPip, Clive the penguin and his towel, Nan with arms that reach, the moustache and the tie, the giant glove,
 * the hero kitten and Lemon hanging on to a door frame. All pure functions of props; `s` = 1 is the size in the story. +z is everyone's front. */
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { peelBump } from "../hop/textures";
import { V3, clamp01, hash, lerp, lerpV, smooth } from "../kit";
import { S as PS, blinkAt } from "../kit/actor";
import { ring, wobble } from "../kit/motion";
import { BALL, Brow, DOT, LEAFG, Sweep, egg, sweep } from "../tall/cast";
import { Hero } from "../tall/pip";

type N2 = [number, number];
/* ================================================================== helpers (from src/words/cast.tsx, where Nan was born) */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const C = (c: string) => new THREE.Color(c);
const lazy = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const memo = <T,>(f: (k: string) => T) => { const m = new Map<string, T>(); return (k: string) => { let v = m.get(k); if (v === undefined) { v = f(k); m.set(k, v); } return v; }; };
const fr = (x: number) => x - Math.floor(x);
const TAU = Math.PI * 2;
const mix3 = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, clamp01(k));
const turn = (p: V3, a: number): V3 => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];
const spin = (p: V3, r: V3): V3 => { const v = V(...p).applyEuler(new THREE.Euler(...r)); return [v.x, v.y, v.z]; };
const n3 = (x: number, y: number, z: number, f: number) => 0.5 + 0.25 * (Math.sin(x * f + 1.3) * Math.sin(y * f * 1.1 + 2.1) + Math.sin(z * f * 0.9 + 0.7) * Math.sin(x * f * 0.7 + 3.1) + 0.5 * Math.sin((x + y) * f * 2.3) * Math.sin((z - y) * f * 1.9 + 1));
type P2 = [number, number];
type Col = THREE.Color | string | ((p: THREE.Vector3) => THREE.Color);
const BAL = lazy(() => new THREE.SphereGeometry(1, 20, 14)), LOW = lazy(() => new THREE.SphereGeometry(1, 12, 8)), MID = lazy(() => new THREE.SphereGeometry(1, 14, 10)), CYL = lazy(() => new THREE.CylinderGeometry(1, 1, 1, 20)), CONE = lazy(() => new THREE.ConeGeometry(1, 1, 14));
/** collects parts into one vertex-coloured mesh. `aG` = how much a point glows */
class Build {
  P: number[] = []; N: number[] = []; K: number[] = []; A: number[] = []; I: number[] = [];
  get n() { return this.P.length / 3; }
  v(x: number, y: number, z: number, a: number, b: number, c: number, k: THREE.Color, g = 0) { this.P.push(x, y, z); this.N.push(a, b, c); this.K.push(k.r, k.g, k.b); this.A.push(g); return this.n - 1; }
  add(g: THREE.BufferGeometry, col: Col, p: V3 = [0, 0, 0], s: V3 | number = 1, r: V3 = [0, 0, 0], glow = 0) {
    const m = new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? V(s, s, s) : V(...s)), nm = new THREE.Matrix3().getNormalMatrix(m);
    const b = this.n, q = V(), w = V(), A = g.attributes, c0 = typeof col === "string" ? C(col) : col, own = A.color;
    for (let i = 0; i < A.position.count; i++) { q.fromBufferAttribute(A.position as THREE.BufferAttribute, i).applyMatrix4(m); w.fromBufferAttribute(A.normal as THREE.BufferAttribute, i).applyMatrix3(nm).normalize(); const c = typeof c0 === "function" ? c0(q) : c0; this.v(q.x, q.y, q.z, w.x, w.y, w.z, own ? C("#fff").setRGB(own.getX(i), own.getY(i), own.getZ(i)) : c, glow); }
    const n = g.index ? g.index.count : A.position.count, at = (i: number) => b + (g.index ? g.index.getX(i) : i), flip = m.determinant() < 0;
    for (let i = 0; i < n; i += 3) flip ? this.I.push(at(i), at(i + 2), at(i + 1)) : this.I.push(at(i), at(i + 1), at(i + 2));
    return this;
  }
  ball(p: V3, s: V3 | number, c: Col, r?: V3) { const m = typeof s === "number" ? s : Math.max(...s); return this.add(m < 0.065 ? LOW() : m < 0.15 ? MID() : BAL(), c, p, s, r); }
  tube(pts: V3[], r: number | ((u: number) => number), c: Col, sd = 7, seg = 0) {
    const L = pts.map((p) => V(...p)), n = seg || (pts.length - 1) * 4, cv = pts.length > 2 ? new THREE.CatmullRomCurve3(L) : new THREE.LineCurve3(L[0], L[1]);
    const g = new THREE.TubeGeometry(cv as THREE.Curve<THREE.Vector3>, n, 1, sd), P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal, q = V();
    for (let i = 0; i <= n; i++) { cv.getPointAt(i / n, q); const R = typeof r === "number" ? r : r(i / n); for (let j = 0; j <= sd; j++) { const k = i * (sd + 1) + j; P.setXYZ(k, q.x + N.getX(k) * R, q.y + N.getY(k) * R, q.z + N.getZ(k) * R); } }
    return this.add(g, c);
  }
  /** a sheet: f(u, v) -> point */
  sheet(nu: number, nv: number, f: (u: number, v: number) => V3, c: (u: number, v: number) => THREE.Color, both = false) {
    const g = new THREE.BufferGeometry(), P: number[] = [], K: number[] = [], I: number[] = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...f(i / nu, j / nv)); const k = c(i / nu, j / nv); K.push(k.r, k.g, k.b); if (i < nu && j < nv) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } }
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); this.add(g, "#fff");
    if (both) { const q = g.clone(), J = q.index!, N = q.attributes.normal; for (let i = 0; i < J.count; i += 3) { const x = J.getX(i + 1); J.setX(i + 1, J.getX(i + 2)); J.setX(i + 2, x); } for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); this.add(q, "#fff"); }
    return this;
  }
  done() {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.K, 3)); g.setAttribute("aG", new THREE.Float32BufferAttribute(this.A, 1)); g.setIndex(this.I); return g;
  }
}
/** cubic curve through a table */
const spl = (xs: number[], ys: number[]) => (x: number) => {
  const n = xs.length; if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
  let i = 0; while (x > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, sl = (j: number) => (j <= 0 || j >= n - 1 ? 0 : (ys[j + 1] - ys[j - 1]) / (xs[j + 1] - xs[j - 1]));
  const a = sl(i) * h, b = sl(i + 1) * h, t2 = t * t, t3 = t2 * t;
  return ys[i] * (2 * t3 - 3 * t2 + 1) + a * (t3 - 2 * t2 + t) + ys[i + 1] * (3 * t2 - 2 * t3) + b * (t3 - t2);
};
/* ================================================================== Nan's eyes, mouth and limbs (same source) */
const clothM = lazy(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }));
const glossM = lazy(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36 }));
const inkM = lazy(() => new THREE.MeshStandardMaterial({ color: "#1d1226", roughness: 0.5 }));
type EyeLook = { a: string; b: string; white?: string };
const eyeMat = (c: EyeLook) => {
  const u = { uL: { value: new THREE.Vector2() }, uUp: { value: 1 }, uLow: { value: new THREE.Vector2(-0.9, 0.4) }, uWet: { value: 0 }, uT: { value: 0 }, uGl: { value: 0 }, uR: { value: 0.66 }, uFear: { value: 0 }, uA1: { value: C(c.a) }, uB1: { value: C(c.b) }, uW: { value: C(c.white ?? "#ece6de") } };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.22 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vE;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvE=position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vE; uniform vec2 uL,uLow; uniform float uUp,uWet,uT,uGl,uR,uFear; uniform vec3 uA1,uB1,uW; float eHi; vec3 eGl;
        float sp(vec2 p,vec2 c,vec2 r,float s){ return 1.0-smoothstep(1.0-s,1.0,length((p-c)/r)); }`)
      .replace("#include <color_fragment>", `
        vec3 p=normalize(vE); vec3 f=vec3(sin(uL.x)*cos(uL.y),sin(uL.y),cos(uL.x)*cos(uL.y)); vec3 rt=normalize(cross(vec3(0,1,0),f)), up=cross(f,rt);
        vec2 q=vec2(dot(p,rt),dot(p,up)); float r=(dot(p,f)>0.0?length(q):2.0)/(uR*(1.0-0.34*uFear)), R=length(p.xy);
        vec3 c=uW*mix(1.0,0.62,smoothstep(0.55,1.0,R));
        float an=atan(q.y,q.x), low=smoothstep(0.25,0.9,r)*smoothstep(0.4,-0.8,q.y/max(length(q),0.01));
        vec3 ir=mix(uA1,uB1,low*0.9+0.18*smoothstep(0.45,0.9,r)); ir*=0.86+0.2*sin(an*23.0+3.0*sin(an*7.0));
        ir=mix(ir,uA1*0.10,1.0-smoothstep(0.50,0.60,r)); ir=mix(ir,uA1*0.22,smoothstep(0.84,0.97,r)); eGl=uGl*vec3(1.0,0.55,0.12)*low*(1.0-smoothstep(0.9,1.0,r))*smoothstep(0.4,0.6,r);
        c=mix(ir,c,smoothstep(0.97,1.03,r)); c*=mix(0.45,1.0,smoothstep(-0.02,0.4,uUp-p.y));
        float lo=uLow.x+uLow.y*p.x*p.x, ml=lo+0.03+uWet*(0.15*(1.0-p.x*p.x)+0.014*sin(p.x*9.0+uT*5.0)); c=mix(c,c*0.8+vec3(0.10,0.17,0.24),(1.0-smoothstep(ml-0.015,ml+0.01,p.y))*clamp(uWet*1.6,0.0,0.8));
        vec2 h=p.xy-uL*0.24; float wb=0.012*sin(uT*7.0)*uWet; eHi=sp(h,vec2(-0.24+wb,0.31),vec2(0.17,0.19)*(1.0+0.15*uWet),0.18); eHi=max(eHi,0.8*sp(h,vec2(0.23,-0.24-wb),vec2(0.085),0.3)); eHi=max(eHi,uWet*0.7*sp(h,vec2(0.34,-0.05+wb),vec2(0.05),0.3));
        eHi+=0.55*uWet*exp(-pow((p.y-ml)/0.02,2.0))*smoothstep(0.8,0.4,abs(p.x)); eHi*=smoothstep(-0.03,0.03,uUp-p.y);
        diffuseColor.rgb=c;`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.15,1.12,1.05)*eHi+diffuseColor.rgb*0.10+eGl*0.75;");
  };
  m.customProgramCacheKey = () => "list-nan-eye";
  return { m, u };
};
const EYEG = lazy(() => new THREE.SphereGeometry(1, 40, 26));
const upY = (x: number, xo: number, b: number, w: number, hv: number, happy: number) => { const o = (0.86 - hv * 0.5) * Math.sqrt(Math.max(0, 1 - x * x * 0.98)) + w * (-0.26 * xo - 0.05); return lerp(o, lerp(-0.34 + 0.36 * x * x, 0.12 - 0.5 * x * x, happy), b); };
const loY = (x: number, xo: number, b: number, w: number, hv: number, happy: number, sm: number) => Math.min(upY(x, xo, b, w, hv, happy) - 0.004, lerp(lerp(-0.93 * Math.sqrt(Math.max(0, 1 - x * x)), -0.45 - 0.42 * x * x, sm * 0.85), lerp(-0.34 + 0.36 * x * x, 0.12 - 0.5 * x * x, happy) - 0.01, b));
const NX = 22, NY = 5;
const gridG = (nx: number, ny: number, flip = false) => { const g = new THREE.BufferGeometry(), n = (nx + 1) * (ny + 1), I: number[] = []; g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = a + ny + 1; flip ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1); } g.setIndex(I); return g; };
type NEyeP = { t: number; side: number; look: [number, number]; blink: number; smile?: number; worry?: number; wet?: number; heavy?: number; fear?: number; glow?: number; c: EyeLook; lid: THREE.Material; lashes?: number; lash?: number };
/** a unit eye facing +z */
const NEye: React.FC<NEyeP> = ({ t, side, look, blink, smile = 0, worry = 0, wet = 0, heavy = 0, fear = 0, glow = 0, c, lid, lashes = 0, lash = 1 }) => {
  const e = useMemo(() => eyeMat(c), [c]), L = useMemo(() => ({ up: gridG(NX, NY), lo: gridG(NX, NY, true), a: gridG(NX, 6, true), b: gridG(NX, 6, true) }), []);
  const sm = clamp01(smile), happy = smooth((sm - 0.55) / 0.35), bl = clamp01(blink * 1.04), U = (x: number) => upY(x, x * side, bl, worry, heavy, happy), W = (x: number) => loY(x, x * side, bl, worry, heavy, happy, sm);
  const pt = (x: number, y: number, r = 1.05) => { const m = Math.sqrt(Math.max(0, 1 - x * x)), yy = Math.max(-m, Math.min(m, y)); return V(x, yy, Math.sqrt(Math.max(0, 1 - x * x - yy * yy))).multiplyScalar(r); };
  useLayoutEffect(() => {
    const patch = (g: THREE.BufferGeometry, f: (x: number) => number, s: number) => { const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i <= NX; i++) { const x = -0.995 + (1.99 * i) / NX, m = Math.sqrt(1 - x * x); for (let j = 0; j <= NY; j++) { const p = pt(x, lerp(f(x), s * m, j / NY)), k = i * (NY + 1) + j; P.setXYZ(k, p.x, p.y, p.z); p.normalize(); N.setXYZ(k, p.x, p.y, p.z); } } P.needsUpdate = N.needsUpdate = true; };
    patch(L.up, U, 1); patch(L.lo, W, -1);
    const wire = (g: THREE.BufferGeometry, f: (x: number) => number, w: (x: number) => number) => { const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i <= NX; i++) { const x = -0.97 + (1.94 * i) / NX, q = pt(x, f(x)), n = q.clone().normalize(), o = V(0, 1, 0).addScaledVector(n, -n.y).normalize(); for (let j = 0; j <= 6; j++) { const a = (j / 6) * TAU, cc = Math.cos(a), s = Math.sin(a), r = w(x), k = i * 7 + j; P.setXYZ(k, q.x + r * (cc * o.x + s * n.x), q.y + r * (cc * o.y + s * n.y), q.z + r * (cc * o.z + s * n.z)); N.setXYZ(k, cc * o.x + s * n.x, cc * o.y + s * n.y, cc * o.z + s * n.z); } } P.needsUpdate = N.needsUpdate = true; };
    wire(L.a, U, (x) => 0.062 * lash * Math.sqrt(1 - x * x * 0.98) * (1 + 0.4 * x * side)); wire(L.b, W, (x) => 0.026 * lash * Math.sqrt(1 - x * x * 0.98));
  });
  const u = e.u; u.uT.value = t; u.uL.value.set(look[0] * 0.42, look[1] * 0.36); u.uUp.value = U(0); const l0 = W(0); u.uLow.value.set(l0, (W(0.6) - l0) / 0.36); u.uWet.value = wet; u.uGl.value = glow; u.uFear.value = fear;
  return (
    <>
      <mesh geometry={EYEG()} material={e.m} /><mesh geometry={L.up} material={lid} frustumCulled={false} /><mesh geometry={L.lo} material={lid} frustumCulled={false} />
      <mesh geometry={L.a} material={inkM()} frustumCulled={false} /><mesh geometry={L.b} material={inkM()} frustumCulled={false} />
      {lashes > 0 && [0.62, 0.82].map((x, i) => { const X = x * side, p = pt(X, U(X), 1.06); return <mesh key={i} geometry={CONE()} material={inkM()} position={[p.x + side * 0.05, p.y + 0.07 * (1 - bl * 1.6), p.z + 0.03]} rotation={[-0.3, 0, -side * (lerp(0.7, 1.9, bl) + i * 0.25)]} scale={[0.035, 0.24 * lashes, 0.035]} />; })}
    </>
  );
};
type Skin = (x: number, y: number) => number; // surface z at (x, y)
/** a mouth lying on the skin: w half width, open 0..1, smile -1..1 */
const NMouth: React.FC<{ at: P2; w: number; open: number; smile: number; z: Skin; r?: number; teeth?: boolean; wob?: number; tall?: number }> = ({ at, w, open, smile, z, r = 0.012, teeth = false, wob = 0, tall = 0.95 }) => {
  const MX = 20, MY = 6, g = useMemo(() => { const q = gridG(MX, MY); q.setAttribute("color", new THREE.BufferAttribute(new Float32Array((MX + 1) * (MY + 1) * 3), 3)); return q; }, []), l = useMemo(() => gridG(MX * 2 + 2, 6, true), []);
  useLayoutEffect(() => {
    const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, K = g.attributes.color as THREE.BufferAttribute, hh = w * tall * open, ww = w * (1 - 0.3 * open * (1 - Math.max(0, smile)));
    const mid = (x: number) => smile * w * 0.42 * (x * x - 0.4) + wob * w * Math.sin(x * 7), top = (x: number) => mid(x) + hh * 0.3 * Math.sqrt(Math.max(0, 1 - x * x)) * (1 - 0.8 * Math.max(0, smile)), bot = (x: number) => mid(x) - hh * Math.sqrt(Math.max(0, 1 - x * x));
    const dk = C("#4a0f1c"), tg = C("#e8566c"), th = C("#efe6d6"), at3 = (x: number, y: number, e: number) => V(at[0] + x * ww, at[1] + y, z(at[0] + x * ww, at[1] + y) + e);
    for (let i = 0; i <= MX; i++) for (let j = 0; j <= MY; j++) { const x = (i / MX) * 2 - 1, v = j / MY, y = lerp(bot(x), top(x), v), p = at3(x, y, 0.004), k = i * (MY + 1) + j; P.setXYZ(k, p.x, p.y, p.z); N.setXYZ(k, 0, 0, 1); const c = teeth && v > 0.8 && Math.abs(x) < 0.75 ? th : mix3(dk, tg, smooth((0.5 - v + 0.1 * x * x) / 0.22) * (Math.abs(x) < 0.7 ? 1 : 0.3)); K.setXYZ(k, c.r, c.g, c.b); }
    const Q: THREE.Vector3[] = []; for (let i = 0; i <= MX; i++) { const x = (i / MX) * 2 - 1; Q.push(at3(x, top(x), 0.004)); } for (let i = MX; i >= 0; i--) { const x = (i / MX) * 2 - 1; Q.push(at3(x, bot(x), 0.004)); } Q.push(Q[0].clone());
    const LP = l.attributes.position as THREE.BufferAttribute, LN = l.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i <= MX * 2 + 2; i++) { const p = Q[Math.min(i, Q.length - 1)], a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], d = b.clone().sub(a); d.z = 0; if (d.lengthSq() < 1e-10) d.set(1, 0, 0); d.normalize(); const o = V(-d.y, d.x, 0); for (let j = 0; j <= 6; j++) { const c = Math.cos((j / 6) * TAU), s = Math.sin((j / 6) * TAU), k = i * 7 + j; LP.setXYZ(k, p.x + o.x * c * r, p.y + o.y * c * r, p.z + s * r); LN.setXYZ(k, o.x * c, o.y * c, s); } }
    P.needsUpdate = N.needsUpdate = K.needsUpdate = LP.needsUpdate = LN.needsUpdate = true;
  });
  return <><mesh geometry={g} material={glossM()} frustumCulled={false} visible={open > 0.03} /><mesh geometry={l} material={inkM()} frustumCulled={false} /></>;
};
type LimbDef = { a: V3; m: V3; b: V3; r: number; r1?: number; c: THREE.Color; c1?: THREE.Color; stripe?: number };
/** rubbery arms and legs, all in one mesh */
const Limbs: React.FC<{ list: LimbDef[]; mat?: THREE.Material; seg?: number }> = ({ list, mat, seg = 12 }) => {
  const SD = 8, n = list.length, g = useMemo(() => { const b = new THREE.BufferGeometry(), N = n * (seg + 1) * (SD + 1), I: number[] = []; for (const a of ["position", "normal", "color"]) b.setAttribute(a, new THREE.BufferAttribute(new Float32Array(N * 3), 3)); for (let q = 0; q < n; q++) for (let i = 0; i < seg; i++) for (let j = 0; j < SD; j++) { const a = (q * (seg + 1) + i) * (SD + 1) + j, d = a + SD + 1; I.push(a, a + 1, d, d, a + 1, d + 1); } b.setIndex(I); return b; }, [n, seg]);
  useLayoutEffect(() => {
    const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, K = g.attributes.color as THREE.BufferAttribute; let k = 0;
    list.forEach((L) => { const a = V(...L.a), m = V(...L.m), b = V(...L.b), ref = V(0, 0, 1); let x = V();
      for (let i = 0; i <= seg; i++) { const u = i / seg, w = 1 - u, px = V().addScaledVector(a, w * w).addScaledVector(m, 2 * w * u).addScaledVector(b, u * u), d = V().addScaledVector(m.clone().sub(a), 2 * w).addScaledVector(b.clone().sub(m), 2 * u).normalize(); if (i === 0) { if (Math.abs(d.z) > 0.9) ref.set(0, 1, 0); x = d.clone().cross(ref).normalize(); } else x.addScaledVector(d, -x.dot(d)).normalize(); const y = d.clone().cross(x), r = lerp(L.r, L.r1 ?? L.r, u), c = L.stripe && Math.floor(u * L.stripe) % 2 ? L.c1! : L.stripe ? L.c : L.c1 ? mix3(L.c, L.c1, u) : L.c;
        for (let j = 0; j <= SD; j++) { const q = (j / SD) * TAU, cc = Math.cos(q), s = Math.sin(q), nx = x.x * cc + y.x * s, ny = x.y * cc + y.y * s, nz = x.z * cc + y.z * s; P.setXYZ(k, px.x + nx * r, px.y + ny * r, px.z + nz * r); N.setXYZ(k, nx, ny, nz); K.setXYZ(k, c.r, c.g, c.b); k++; } } });
    P.needsUpdate = N.needsUpdate = K.needsUpdate = true;
  });
  return <mesh geometry={g} material={mat ?? clothM()} frustumCulled={false} castShadow />;
};
const elbow = (a: V3, b: V3, out: V3): V3 => [(a[0] + b[0]) / 2 + out[0], (a[1] + b[1]) / 2 + out[1], (a[2] + b[2]) / 2 + out[2]];
/** turn that points +y along d */
const along = (d: V3): THREE.Quaternion => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...d).normalize());
const ell = (d: THREE.Vector3, r: V3) => V(d.x * r[0], d.y * r[1], d.z * r[2]);
const sculptUV = (w: number, h: number, f: (d: THREE.Vector3) => THREE.Vector3, col: (d: THREE.Vector3, p: THREE.Vector3) => THREE.Color) => { const g = new THREE.SphereGeometry(1, w, h, Math.PI / 2, TAU), P = g.attributes.position as THREE.BufferAttribute, K = new Float32Array(P.count * 3), d = V(); for (let i = 0; i < P.count; i++) { d.fromBufferAttribute(P, i).normalize(); const p = f(d.clone()), c = col(d, p); P.setXYZ(i, p.x, p.y, p.z); K.set([c.r, c.g, c.b], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(K, 3)); g.computeVertexNormals(); const N = g.attributes.normal as THREE.BufferAttribute; for (let j = 0; j <= h; j++) { const a = j * (w + 1), b = a + w, n = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } return g; };

/* ================================================================== daylight skin: every surface reflects a bright kitchen window */
const lin = (hex: string, k = 1) => { const c = new THREE.Color(hex); return `vec3(${(c.r * k).toFixed(4)},${(c.g * k).toFixed(4)},${(c.b * k).toFixed(4)})`; };
const f4 = (x: number) => x.toFixed(4);
const DAY = `
vec3 dayEnv(vec3 r){
  vec3 c = mix(vec3(.30,.15,.07), vec3(.52,.50,.46), smoothstep(-.35,.55,r.y));
  vec3 D = normalize(vec3(-.52,.50,.69)), X = normalize(cross(vec3(0.,1.,0.),D)), Y = cross(D,X); float z = dot(r,D);
  if(z>0.){ vec2 p = abs(vec2(dot(r,X),dot(r,Y))/z); c += vec3(1.18,1.18,1.12)*(1.-smoothstep(.26,.31,p.x))*(1.-smoothstep(.34,.39,p.y))*smoothstep(.012,.032,p.x)*smoothstep(.012,.032,p.y); }
  return c;
}`;
type DSkin = { r?: number; sheen?: string; gloss?: number; rim?: number; rimC?: string; fill?: number; bump?: THREE.Texture; bumpK?: number; map?: THREE.Texture; side?: THREE.Side; vc?: boolean; head?: string; vhead?: string; vert?: string; paint?: string; post?: string; uni?: Record<string, THREE.IUniform>; gu?: GU; off?: number; keep?: number; soft?: boolean };
/** the shared uniforms of something that can go see-through: gh = how ghostly, ti = how far the colour has come back, inv = world -> its own space */
type GU = { uGh: { value: number }; uTi: { value: number }; uInv: { value: THREE.Matrix4 } };
const dskin = (color: string, o: DSkin = {}) => {
  const base = { color, roughness: o.r ?? 0.5, vertexColors: !!o.vc, side: o.side ?? THREE.FrontSide, map: o.map ?? null, bumpMap: o.bump ?? null, bumpScale: o.bumpK ?? 1, transparent: !!o.gu };
  const m = o.sheen ? new THREE.MeshPhysicalMaterial({ ...base, sheen: 0.7, sheenColor: new THREE.Color(o.sheen), sheenRoughness: 0.55 }) : new THREE.MeshStandardMaterial(base);
  const glow = `{ vec3 vv = normalize(vViewPosition); float nv = clamp(dot(vv,normal),0.,1.), fr = pow(1.-nv,3.);
    outgoingLight += diffuseColor.rgb*${f4(o.fill ?? 0.07)};
    outgoingLight += ${lin(o.rimC ?? "#ffd9a0")}*fr*${f4(o.rim ?? 0.3)}*(.4+.6*smoothstep(-.7,.4,normal.y));
    ${o.gloss ? `outgoingLight += dayEnv(reflect(-vv,normal))*${f4(o.gloss)}*(.07+.6*fr);` : ""}
    ${o.post ?? ""}
    ${o.gu ? `{ float q = vR.z*.62+vR.y*.42, e = mix(-.62,1.0,uTi), back = smoothstep(.001,.02,uTi)*(1.-smoothstep(e-.09,e+.09,q+.035*sin(vR.y*17.+vR.x*9.)));
      float gh = clamp(uGh*1.9-${f4(o.off ?? 0.25)}-.45*clamp(q+.2,0.,1.),0.,1.)*(1.-back)*${f4(o.keep ?? 1)};
      float l = dot(outgoingLight,vec3(.3,.59,.11)), ed = pow(1.-nv,1.7);
      vec3 gl = mix(outgoingLight*.80+vec3(.02,.05,.09), mix(vec3(l),vec3(.42,.62,.86),.65)*.80, .30+.55*ed); gl += vec3(.80,.93,1.)*(.9*exp(-pow((nv-.34)/.10,2.))*.45);
      outgoingLight = mix(outgoingLight, gl, gh); float hiA = smoothstep(.75,1.05,l);
      diffuseColor.a = mix(1.,max(.30+.58*ed,hiA*.85),gh);
      float ln = exp(-pow((q-e)/.055,2.))*smoothstep(.01,.05,uTi)*(1.-smoothstep(.93,1.,uTi))*uGh; outgoingLight = mix(outgoingLight, vec3(1.25,.52,.06), ln*.85); diffuseColor.a = max(diffuseColor.a,ln*.95); }` : ""} }`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, o.uni ?? {}, o.gu ?? {});
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vO; varying vec2 vU2;\n${o.gu ? "varying vec3 vR; uniform mat4 uInv;" : ""}\n${o.vhead ?? ""}`).replace("#include <begin_vertex>", `#include <begin_vertex>\nvO = position; vU2 = uv;\n${o.vert ?? ""}\n${o.gu ? "vR = (uInv*modelMatrix*vec4(position,1.)).xyz;" : ""}`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vO; varying vec2 vU2;\n${o.gu ? "varying vec3 vR; uniform float uGh,uTi;" : ""}\n${o.gloss ? DAY : ""}\n${o.head ?? ""}`)
      .replace("#include <normal_fragment_begin>", o.soft ? "#include <normal_fragment_begin>\nnormal = normalize(vNormal); nonPerturbedNormal = normal;" : "#include <normal_fragment_begin>")
      .replace("#include <color_fragment>", `#include <color_fragment>\n${o.paint ?? ""}`)
      .replace("#include <opaque_fragment>", `${glow}\n#include <opaque_fragment>`);
  };
  const key = ["list", o.soft ? 1 : 0, o.head, o.paint, o.vert, glow].join("|"); m.customProgramCacheKey = () => key;
  return m;
};
const canvasT = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rx = 1, ry = 1, srgb = false) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d") as CanvasRenderingContext2D); const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(rx, ry); x.anisotropy = 8; if (srgb) x.colorSpace = THREE.SRGBColorSpace; return x; };
const PEEL = lazy(() => { const p = peelBump(); p.repeat.set(3, 2); return p; });
/** only writes depth: drawn first, so that a see-through snail shows one clean skin and not his insides */
const depthM = lazy(() => new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 }));
/** a mesh that may be see-through: gh = in ghost mode, top = lies on another skin (mouth, brow, moustache) */
const GM: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; gh?: boolean; top?: boolean; p?: V3; r?: V3; s?: V3 | number; cs?: boolean; rs?: boolean }> = ({ g, m, gh, top, p, r, s = 1, cs = true, rs }) => (
  <><mesh geometry={g} material={m} position={p} rotation={r} scale={s as V3} castShadow={cs && !gh} receiveShadow={rs && !gh} renderOrder={gh ? (top ? 12 : 11) : 0} />{gh && !top && <mesh geometry={g} material={depthM()} position={p} rotation={r} scale={s as V3} renderOrder={9} />}</>
);
type RadF = number | [number, number, number?] | ((k: number) => number);
const GSweep: React.FC<{ pts: V3[]; r: RadF; m: THREE.Material; seg?: number; n?: number; gh?: boolean; top?: boolean }> = ({ pts, r, m, seg = 14, n = 10, gh, top }) => {
  const key = pts.map((p) => p.map((x) => x.toFixed(4)).join()).join(";") + String(r);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(() => sweep(pts, r, seg, n), [key, seg, n]);
  useEffect(() => () => g.dispose(), [g]);
  return <GM g={g} m={m} gh={gh} top={top} />;
};
/** place a point of a character (its own units) in the world */
const place = (p: V3, at: V3, ry = 0, s = 1): V3 => { const c = turn(p, ry); return [at[0] + s * c[0], at[1] + s * c[1], at[2] + s * c[2]]; };
const autoBlink = (t: number, seed: number) => { let m = 0; for (let i = Math.floor(t / 2.9) - 1; i <= Math.floor(t / 2.9) + 1; i++) { const b = i * 2.9 + 1.9 * hash(i * 3.3 + seed); m = Math.max(m, 1 - Math.abs(t - b) / 0.085); } return clamp01(m); };

/* ------------------------------------------------------------------ eyes for daylight: a wet ball with a window in it, two real lids */
const EYE_HEAD2 = `uniform vec3 uG; uniform vec2 uE; uniform vec3 uA; uniform vec3 uB; uniform float uW; uniform float uSl;
float edot2(vec3 d, vec3 h, float r){ return 1.-smoothstep(r*.8,r,acos(clamp(dot(d,normalize(h)),-1.,1.))); }`;
const EYE_PAINT2 = `{ vec3 d = normalize(vO); float a = acos(clamp(dot(d,uG),-1.,1.));
  vec3 X = normalize(cross(vec3(0.,1.,0.),uG)), Y = cross(uG,X); float ex = dot(d,X), ey = dot(d,Y), an = atan(ey,ex);
  float R = uE.x, P = uE.y, q = clamp((a-P)/(R-P),0.,1.), fib = .5+.28*sin(an*31.+2.*sin(an*5.)+a*9.)+.22*sin(an*67.+3.*sin(an*11.));
  float ap = length(vec2(ex*mix(1.,2.3,uSl),ey*mix(1.,.92,uSl)));
  vec3 ir = mix(uB,uA,smoothstep(.10,.95,q))*(.62+.62*fib*(1.-q*.45));
  ir += uB*1.0*smoothstep(-.05,.9,-ey/sin(R))*(1.-q*.45); ir += uB*.5*exp(-pow((q-.16)/.12,2.))*fib;
  ir *= 1.-.88*smoothstep(.72,1.,q);
  ir = mix(vec3(.008,.005,.010),ir,smoothstep(P-.035,P+.035,mix(a,asin(clamp(ap,0.,1.)),step(.01,uSl))));
  vec3 sc = vec3(.86,.83,.78)*(1.-.42*smoothstep(.2,.95,d.y))*(1.-.16*smoothstep(.5,1.,abs(d.x)))+vec3(.05,.0,-.01)*smoothstep(.6,1.,abs(d.x));
  diffuseColor.rgb = mix(ir,sc,smoothstep(R-.022,R+.028,a)); }`;
const EYE_POST2 = `{ vec3 d = normalize(vO); outgoingLight += diffuseColor.rgb*.24; vec3 g = vec3(uG.xy*.40,0.);
  vec3 H = normalize(vec3(-.30,.36,.86)+g), HX = normalize(cross(vec3(0.,1.,0.),H)), HY = cross(H,HX); float hz = dot(d,H); vec2 hp = hz>0. ? vec2(dot(d,HX),dot(d,HY))/hz : vec2(9.);
  hp.x += hp.y*.10; vec2 ha = abs(hp); float wn = (1.-smoothstep(.0,.02,length(max(ha-vec2(.135,.165),0.))-.030))*smoothstep(.006,.020,ha.x)*smoothstep(.006,.020,ha.y);
  float h = max(wn, max(.75*edot2(d,vec3(.27,-.28,.92)+g,.10), .55*edot2(d,vec3(.12,-.40,.92)+g,.045)));
  float tl = smoothstep(.44,.60,-d.y-.05*sin(d.x*8.))*uW; outgoingLight = mix(outgoingLight,outgoingLight*.72+vec3(.20,.27,.33),tl*.75);
  outgoingLight += vec3(.34,.38,.42)*uW*(1.-smoothstep(.0,.035,abs(d.y+.47+.05*sin(d.x*8.)-.10*d.x*d.x)))*smoothstep(.80,.3,abs(d.x)); h = max(h,.8*uW*edot2(d,vec3(-.38,-.36,.85),.07));
  outgoingLight = mix(outgoingLight,vec3(1.08,1.07,1.03),h); }`;
const LID = new THREE.SphereGeometry(1, 44, 14, 0, TAU, 0, Math.PI / 2), LASH = sweep(Array.from({ length: 25 }, (_, i): V3 => { const a = (i / 24) * Math.PI; return [Math.cos(a), 0, Math.sin(a)]; }), (u) => 0.006 + 0.036 * Math.sin(Math.PI * u) ** 0.8, 48, 8), RIMT = new THREE.TorusGeometry(1, 0.052, 10, 48, Math.PI).rotateX(Math.PI / 2);
type DEyeP = { at: V3; r: number; side: number; look: N2; blink?: number; lid: THREE.Material; lash: THREE.Material; iris: [string, string]; yaw?: number; squint?: number; sad?: number; wide?: number; pup?: number; ir?: number; tall?: number; wet?: number; heavy?: number; slit?: number; gu?: GU; lashes?: number };
/** `heavy` 0..1 rests the upper lid on the pupil; `squint` lifts the lower lid; `sad` tilts the lids down at the outside (minus = cross) */
const DEye: React.FC<DEyeP> = ({ at, r, side, look, blink = 0, lid, lash, iris, yaw = 0, squint = 0, sad = 0, wide = 0, pup = 1, ir = 0.66, tall = 1.12, wet = 0, heavy = 0, slit = 0, gu, lashes = 0 }) => {
  const gh = !!gu, [a, b] = iris;
  const { m, U } = useMemo(() => { const U = { uG: { value: new THREE.Vector3(0, 0, 1) }, uE: { value: new THREE.Vector2() }, uA: { value: C(a) }, uB: { value: C(b) }, uW: { value: 0 }, uSl: { value: 0 } }; return { U, m: dskin("#ffffff", { r: 0.16, rim: 0, fill: 0, head: EYE_HEAD2, paint: EYE_PAINT2, post: EYE_POST2, uni: U, gu, off: 0.62, keep: 0.62 }) }; }, [a, b, gu]);
  U.uG.value.set(Math.sin(look[0] * 0.55) - side * 0.06, Math.sin(look[1] * 0.5), Math.cos(look[0] * 0.55)).normalize(); U.uE.value.set(ir, ir * 0.56 * pup); U.uW.value = wet; U.uSl.value = slit;
  const k = clamp01(blink), up = lerp(lerp(-1.0 - 0.3 * wide + 0.2 * Math.max(0, sad), -0.16, heavy), 0.36, k), lo = lerp(lerp(1.12 + 0.2 * wide, 0.06, squint), 0.32, k), tilt = -side * sad * 0.34;
  return (
    <group position={at} rotation={[0, yaw * side, 0]} scale={[r, r * tall, r * 0.92]}>
      <GM g={BALL} m={m} gh={gh} cs={false} />
      <group rotation={[0, 0, tilt]}>
        <group rotation={[up, 0, 0]} scale={1.07}><GM g={LID} m={lid} gh={gh} cs={false} /><GM g={RIMT} m={lid} gh={gh} cs={false} /><GM g={LASH} m={lash} gh={gh} top p={[0, -0.03, 0]} s={1.032} cs={false} />
          {lashes > 0 && [0, 1, 2].map((i) => { const q = Math.PI / 2 - side * (0.62 + i * 0.27); return <mesh key={i} geometry={CONE()} material={lash} position={[Math.cos(q) * 1.09, 0.06, Math.sin(q) * 1.09]} rotation={[0.95, 0, -side * (0.55 + i * 0.28)]} scale={[0.035, 0.26 * lashes, 0.035]} />; })}</group>
        <group rotation={[lo, 0, Math.PI]} scale={1.055}><group rotation={[0, Math.PI, 0]}><GM g={LID} m={lid} gh={gh} cs={false} /></group></group>
      </group>
    </group>
  );
};
const lashM = lazy(() => dskin("#1d0f12", { r: 0.5, rim: 0.05, fill: 0 }));
/** brow: `up` raises, `worry` +1 lifts the inner end, -1 drops it */
const DBrow: React.FC<{ at: V3; w: number; side: number; m: THREE.Material; up?: number; worry?: number; thick?: number; yaw?: number; arch?: number; gh?: boolean }> = ({ at, w, side, m, up = 0, worry = 0, thick = 0.16, yaw = 0.25, arch = 0.28, gh }) => (
  <group position={[at[0], at[1] + up * w * 0.55, at[2]]} rotation={[-0.15, side * yaw, -side * worry * 0.42]} scale={w}><GSweep pts={[[-0.55 * side, 0.02 + 0.1 * worry, 0], [0, arch * (1 - 0.4 * Math.abs(worry)), 0.05], [0.55 * side, -0.13, -0.06]]} r={[thick * 0.95, thick * 0.45, thick * 0.25]} m={m} seg={14} n={8} gh={gh} top /></group>
);
type GMouthP = { proj: (x: number, y: number) => number; y: number; w: number; h: number; open: number; smile: number; round?: number; lip: THREE.Material; lipR?: number; wob?: number; x?: number; inside: THREE.Material; gh?: boolean };
const GMouth: React.FC<GMouthP> = ({ proj, y, w, h, open, smile, round = 0, lip, lipR = 0.012, wob = 0, x = 0, inside, gh }) => {
  const key = [y, w, h, open, smile, round, wob, x].map((q) => q.toFixed(4)).join();
  const { g, l } = useMemo(() => {
    const nu = 26, nv = 7, P: number[] = [], A: number[] = [], I: number[] = [], top: V3[] = [], bot: V3[] = [], W = w * (1 - 0.48 * round) * (1 + 0.08 * Math.max(0, smile)), o = Math.max(0, open) * h, sm = smile * w * 0.42 * (1 - 0.7 * round);
    const yt = (u: number) => sm * (u * u - 0.4) + 0.3 * round * o * Math.sqrt(Math.max(0, 1 - u * u)) + wob * w * 0.09 * Math.sin(u * 9 + wob * 5);
    const yb = (u: number) => yt(u) - o * Math.pow(Math.max(0, 1 - u * u), smile > 0.2 ? 0.75 : 0.55) * (1 + 0.3 * round);
    const at = (X: number, Y: number, e: number): V3 => [X, Y, proj(X, Y) + e];
    for (let i = 0; i <= nu; i++) { const u = -Math.cos((i / nu) * Math.PI); for (let j = 0; j <= nv; j++) { const Y = lerp(yt(u), yb(u), j / nv); P.push(...at(x + W * u, y + Y, lipR * 0.35)); A.push(u, (yt(u) - Y) / h, (Y - yb(u)) / (h * Math.max(0.35, open))); if (i < nu && j < nv) { const q = i * (nv + 1) + j; I.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); } } }
    for (let i = 0; i <= 14; i++) { const u = -Math.cos((i / 14) * Math.PI); top.push(at(x + W * u, y + yt(u), lipR * 0.5)); if (i > 0 && i < 14) bot.unshift(at(x + W * u, y + yb(u), lipR * 0.6)); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aM", new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I); g.computeVertexNormals();
    return { g, l: open > 0.03 ? sweep([...top, ...bot], lipR, 64, 7, true) : sweep(top, [lipR * 0.7, lipR * 0.7, lipR * 0.5], 28, 7) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => { g.dispose(); l.dispose(); }, [g, l]);
  return <>{open > 0.03 && <GM g={g} m={inside} gh={gh} top cs={false} />}<GM g={l} m={lip} gh={gh} top cs={false} /></>;
};
/** teeth: 1 = a row on top, 2 = two kitten teeth, 0 = none */
const mouthIn = (teeth: 0 | 1 | 2, gu?: GU) => dskin("#ffffff", { r: 0.5, rim: 0, fill: 0.2, side: THREE.DoubleSide, gu, vhead: "attribute vec3 aM; varying vec3 vA;", vert: "vA = aM;", head: "varying vec3 vA;", paint: `{ float u = vA.x; vec3 c = mix(${lin("#2a0713")},${lin("#7a1730")},smoothstep(.1,1.1,vA.y));
  float tg = 1.-smoothstep(.93,1.,length(vec2(u/.68,vA.z/.46))); c = mix(c,${lin("#ef6f86")}*(.62+.55*vA.z/.46)*(1.-.22*(1.-smoothstep(.0,.05,abs(u)))),tg);
  ${teeth === 1 ? "c = mix(c,vec3(.80,.76,.69),clamp((1.-smoothstep(.80,.84,abs(u)))*(1.-smoothstep(.20*sqrt(max(0.,1.-u*u*.7)),.23*sqrt(max(0.,1.-u*u*.7)),vA.y))*(1.-.35*smoothstep(.44,.5,abs(fract(u*3.)-.5))),0.,1.));" : teeth === 2 ? "c = mix(c,vec3(.84,.80,.74),1.-smoothstep(.85,1.,(abs(abs(u)-.42)/.13)+max(0.,vA.y)/.26));" : ""} diffuseColor.rgb = c; }` });

/* ================================================================== the moustache and the tie: what growing up does to you */
/** one half of a magnificent handlebar, as a bundle of combed strands; k = how far it has sprouted */
const TPTS: V3[] = [[0.004, 0.004, 0], [0.05, 0.014, 0.018], [0.115, -0.018, 0.018], [0.185, -0.032, -0.006], [0.25, 0.004, -0.045], [0.282, 0.068, -0.072], [0.258, 0.122, -0.066], [0.214, 0.122, -0.048], [0.208, 0.086, -0.04]];
const tacheG = memo((key) => {
  const k = Number(key), cv = new THREE.CatmullRomCurve3(TPTS.map((p) => V(...p)), false, "centripetal"), B = new Build(), dk = C("#3a1707"), lt = C("#9a5420"), gr = clamp01(k * 1.7);
  for (const s of [1, -1]) {
    const pts: V3[] = []; for (let i = 0; i <= 14; i++) { const p = cv.getPoint((i / 14) * Math.max(0.04, k)); pts.push([p.x, p.y, p.z]); }
    const R = (u: number) => { const q = u * Math.max(0.04, k); return gr * (0.010 + 0.043 * Math.sin(Math.PI * Math.min(1, 0.13 + q * 0.93)) ** 1.15) * (u > 0.9 ? 1 - 0.75 * ((u - 0.9) / 0.1) : 1); };
    const g = sweep(pts, R, 56, 42), P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal, U = g.attributes.uv, K = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const u = U.getX(i), a = U.getY(i) * TAU, st = Math.abs(Math.sin(a * 4 + u * 7 + 0.5 * Math.sin(a * 2 + u * 11))), fine = Math.sin(a * 21 + u * 16), d = R(u) * (0.20 * (st - 0.55) + 0.035 * fine); P.setXYZ(i, P.getX(i) + N.getX(i) * d, P.getY(i) + N.getY(i) * d, P.getZ(i) * 0.86 + N.getZ(i) * d); const c = mix3(dk, lt, 0.12 + 0.62 * st + 0.14 * fine); K.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(K, 3)); g.computeVertexNormals(); B.add(g, "#fff", [0, 0, 0], [s, 1, 1]);
    [[0.12, 0.03, -0.5], [0.3, 0.036, -0.55], [0.42, 0.03, 0.6], [0.62, 0.022, 0.5]].forEach(([u, l, a], i) => { if (k < u + 0.1) return; const p = cv.getPoint(u), q = cv.getTangent(u), r = R(u / k) * 0.8, w = a < 0 ? -1 : 1, e: V3 = [p.x + (q.x * 0.9 - q.y * a) * l * 1.6, p.y + w * r + (q.y * 0.9 + q.x * a) * l * 1.6, p.z + 0.01]; B.tube([[s * p.x, p.y + w * r * 0.6, p.z], [s * lerp(p.x, e[0], 0.55), lerp(p.y + w * r, e[1], 0.4), p.z + 0.012], [s * e[0], e[1], e[2]]], (v) => 0.0055 * (1 - v * 0.85), i % 2 ? lt : dk, 5); });
  }
  return B.done();
});
const hairM = lazy(() => dskin("#ffffff", { vc: true, r: 0.42, gloss: 0.55, rim: 0.35, fill: 0.1, side: THREE.DoubleSide }));
export type TacheP = { k?: number; s?: number; at?: V3; rot?: V3; free?: boolean; twitch?: number; mat?: THREE.Material; gh?: boolean };
/** for Hero's `hat` slot: sits on his lip. `free` = anywhere in the world, same size as on Pip (s 1 = 0.47 m wide), origin in its middle.
 *  k may overshoot 1 (it bounces). twitch = -1..1 lifts one end */
export const Tache: React.FC<TacheP> = ({ k = 1, s = 1, at, rot = [0, 0, 0], free, twitch = 0, mat, gh }) => {
  if (k <= 0.01) return null; const z = s * (free ? PS : 1), over = 1 + Math.max(0, k - 1) * 0.8;
  return <group position={at ?? (free ? [0, 0, 0] : [0, -0.058, 0.488])} rotation={[rot[0], rot[1], rot[2] + 0.12 * twitch]} scale={[z * over, z * (2 - over), z]}><GM g={tacheG((Math.round(Math.min(1, k) * 80) / 80).toFixed(4))} m={mat ?? hairM()} gh={gh} top={gh} /></group>;
};
const tieSkin = (gu?: GU) => dskin("#ffffff", { r: 0.62, sheen: "#c8d4ee", rim: 0.25, fill: 0.09, side: THREE.DoubleSide, gu, vc: true, paint: `{ float a = vU2.y*5.2+vU2.x*1.5; float st = smoothstep(.40,.44,abs(fract(a)-.5)); diffuseColor.rgb = mix(diffuseColor.rgb,${lin("#b9c2cc")},st*.75); diffuseColor.rgb *= .93+.07*sin(vU2.x*150.)*sin(vU2.y*420.); }` });
const bandM = lazy(() => dskin("#3d4a5e", { r: 0.7, rim: 0.2, fill: 0.06 })), tieM = lazy(() => tieSkin()), shirtM = lazy(() => dskin("#e9e2d6", { r: 0.8, rim: 0.3, fill: 0.12 }));
const KNOT = lazy(() => { const g = sculptUV(24, 16, (d) => { const w = 0.040 + 0.012 * d.y; return V(Math.sign(d.x) * Math.abs(d.x) ** 0.7 * w, d.y * 0.034, d.z * 0.026); }, () => C("#56657a")); return g; });
/** the tie itself: knot at the origin, blade down along -y, facing +z. k unrolls it, sway bends it sideways, lift blows it forward */
const TieBlade: React.FC<{ k: number; sway: number; lift: number; m: THREE.Material; gh?: boolean }> = ({ k, sway, lift, m, gh }) => {
  const key = [k, sway, lift].map((q) => q.toFixed(3)).join();
  const g = useMemo(() => {
    const L = 0.40, n = 40, P: number[] = [], U: number[] = [], K: number[] = [], I: number[] = [], c = C("#56657a"), kk = Math.max(0.05, k), rc = 0.026, pz: N2[] = [];
    for (let i = 0; i <= n; i++) { const s = (i / n) * L, h = Math.min(s, kk * L), q = (s - h) / rc, a = 0.35 * lift * (h / L); pz.push([-(h * Math.cos(a) + (q > 0 ? rc * Math.sin(q) * (1 - q * 0.03) : 0)), h * Math.sin(a) * 1.4 + (q > 0 ? rc * (1 - Math.cos(q)) : 0)]); }
    for (let i = 0; i <= n; i++) { const u = i / n, w = u < 0.82 ? lerp(0.026, 0.062, smooth(u / 0.82)) : 0.062 * (1 - (u - 0.82) / 0.18), [y, z] = pz[i], x = sway * u * u * 0.22; for (let j = 0; j <= 8; j++) { const q = (j / 8) * 2 - 1; P.push(x + q * w, y, z + 0.010 * (1 - q * q) - 0.006 * Math.cos(q * 3) * u); U.push(q * 0.5 * (w / 0.062), u); K.push(c.r, c.g, c.b); if (i < n && j < 8) { const o = i * 9 + j; I.push(o, o + 9, o + 1, o + 1, o + 9, o + 10); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => g.dispose(), [g]);
  return <><GM g={g} m={m} gh={gh} top={gh} /><GM g={KNOT()} m={m} gh={gh} top={gh} s={Math.min(1.05, k * 2)} p={[0, 0.004, 0.008]} /></>;
};
const FLAP = lazy(() => { const B = new Build(); for (const s of [-1, 1]) B.sheet(12, 5, (u, v) => { const x = lerp(0.008, 0.165, u), y = lerp(0.044, u < 0.5 ? lerp(-0.016, -0.094, u / 0.5) : lerp(-0.094, 0.012, (u - 0.5) / 0.5), v) - 0.010 * u; return [s * x, y, 0.012 + 0.018 * Math.sin(v * 2.2) - 1.05 * x * x]; }, () => WHITEC, true); return B.done(); });
const WHITEC = C("#ffffff"), BAND = new THREE.TorusGeometry(1, 0.026, 8, 56).rotateX(Math.PI / 2);
/** for Hero's `hat` slot: collar and a boring tie. k = 0..1 it unrolls (may overshoot) */
export const Tie: React.FC<{ t: number; k?: number; s?: number; sway?: number; lift?: number }> = ({ t, k = 1, s = 1, sway, lift = 0 }) => k <= 0.01 ? null : (
  <group scale={s}><group scale={[0.408, 0.408, 0.392]} position={[0, -0.27, 0]}><mesh geometry={BAND} material={bandM()} scale={[1, 0.9 * clamp01(k * 3), 1]} /></group>
    <group position={[0, -0.272, 0.402]} scale={clamp01(k * 2.5)}><mesh geometry={FLAP()} material={shirtM()} castShadow /></group>
    <group position={[0, -0.292, 0.425]} rotation={[0.04, 0, 0]}><TieBlade k={k} sway={sway ?? 0.35 * wobble(t, 0.9, 4)} lift={lift + 0.12 + 0.08 * wobble(t, 0.7, 8)} m={tieM()} /></group></group>
);

/* ================================================================== SNAIL PIP: "Pip is small", as read by a wet glove. 1 unit = 0.10 m = his length */
const SK = 0.1, HS = 0.62, sproj = egg(0.5, 0.46, 0.48);
const PEELC = "#ff7000";
const shellG = lazy(() => {
  const N = 2.75, b = Math.log(2.35) / TAU, re = 0.232, a0 = -1.25, nu = 150, nv = 30, P: number[] = [], U: number[] = [], I: number[] = [];
  for (let i = 0; i <= nu; i++) { const th = (i / nu) * N * TAU, rho = re * Math.exp(b * (th - N * TAU)), a = a0 - (N * TAU - th), lipb = 1 + 0.10 * smooth((i / nu - 0.955) / 0.045), r = rho * 0.44 * lipb, cz = Math.cos(a), cy = Math.sin(a);
    for (let j = 0; j <= nv; j++) { const p = (j / nv) * TAU - Math.PI, o = rho + Math.cos(p) * r, groove = 1 - 0.035 * Math.abs(Math.cos((th / TAU) * 9 * Math.PI)) ** 14 * (Math.abs(p) > 1.05 ? 1 : 0); P.push(Math.sin(p) * r * 1.32 * groove, cy * o, cz * o); U.push(th / TAU, p / Math.PI); if (i < nu && j < nv) { const q = i * (nv + 1) + j; I.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
});
/** outside: peel and pith. The two flat sides: the cut face of an orange, its segments following the swirl */
const SHELL_PAINT = `{ float p = abs(vU2.y), se = fract(vU2.x*9.), m = smoothstep(.36,.455,abs(se-.5)), id = floor(vU2.x*9.);
  float pulp = .5+.5*sin(se*34.+3.*sin(p*19.+id*2.)); vec3 fl = mix(${lin("#ff8a0c")},${lin("#ffb327")},smoothstep(.95,.45,p)*.7+.3*pulp); fl = mix(fl,${lin("#ffe3a4")},m*.85);
  fl *= .86+.14*smoothstep(0.,.25,.5-abs(se-.5));
  vec3 pe = mix(${lin("#ff6a00")},${lin("#ff8414")},.5+.5*sin(vU2.x*57.)*sin(vU2.y*40.)); pe = mix(pe,${lin("#d94e00")},.35*smoothstep(.1,.0,p)*0.);
  float pith = smoothstep(.335,.36,p)*(1.-smoothstep(.415,.445,p)); vec3 c = mix(pe,fl,smoothstep(.37,.43,p)); c = mix(c,${lin("#ffeac4")},pith*.92);
  diffuseColor.rgb = c*mix(.62,1.,smoothstep(1.02,.80,p)); }`;
const snailSet = (gu?: GU) => ({
  body: dskin("#ffffff", { r: 0.34, bump: PEEL(), bumpK: 1.1, gloss: 0.75, rim: 0.5, rimC: "#ffc070", fill: 0.17, gu, off: 0.35, side: THREE.DoubleSide, paint: `{ float b = (1.-smoothstep(.0,.075,vO.y))*(1.-smoothstep(.08,.26,vO.z)); vec3 c = mix(${lin("#ff7000")},${lin("#ff9430")},smoothstep(.18,.0,vO.y)); c = mix(c,${lin("#ffc27a")},b*.85); c *= .94+.10*sin(vO.z*34.)*(1.-b); diffuseColor.rgb = c; }` }),
  head: dskin(PEELC, { r: 0.40, bump: PEEL(), bumpK: 1.5, gloss: 0.55, sheen: "#ffb070", rim: 0.5, rimC: "#ffc070", fill: 0.2, gu, off: 0.38, paint: "{ vec2 q = vec2(abs(vO.x),vO.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.,.13,.08), .55*step(0.,vO.z)*(1.-smoothstep(0.,1.,length((q-vec2(.60,-.10))/vec2(.19,.13))))); }" }),
  shell: dskin("#ffffff", { r: 0.22, gloss: 0.95, rim: 0.45, rimC: "#ffd080", fill: 0.2, gu, off: 0, side: THREE.DoubleSide, paint: SHELL_PAINT }),
  lid: dskin("#f57410", { r: 0.42, bump: PEEL(), bumpK: 1.0, gloss: 0.4, rim: 0.25, fill: 0.17, gu, off: 0.5 }),
  lash: dskin("#2a0f08", { r: 0.5, rim: 0.05, fill: 0, gu, off: 0.6, keep: 0.75 }), brow: dskin("#3a1808", { r: 0.6, rim: 0.15, gu, off: 0.6, keep: 0.75 }), lip: dskin("#7a2408", { r: 0.45, rim: 0.1, gu, off: 0.6, keep: 0.75 }),
  hair: dskin("#ffffff", { vc: true, r: 0.42, gloss: 0.55, rim: 0.35, fill: 0.1, side: THREE.DoubleSide, gu, off: 0.5 }), tie: tieSkin(gu), inside: mouthIn(1, gu), stem: dskin("#5a3a1e", { r: 0.9, gu, off: 0.5 }),
  leaf: dskin("#3e9a3a", { r: 0.4, gloss: 0.6, rim: 0.4, rimC: "#d8ff9a", fill: 0.14, side: THREE.DoubleSide, gu, off: 0.5, paint: `{ float u = vO.x/.3+.5, q = abs(vO.z)/.065; float v = 1.-smoothstep(.02,.05,abs(fract(u*7.-q*1.6)-.5)); float rib = 1.-smoothstep(.03,.07,q); diffuseColor.rgb = mix(diffuseColor.rgb*(.82+.35*(1.-q)),${lin("#a6e07a")},clamp(rib*.9+v*.45,0.,1.)); }` }),
});
const snailSolid = lazy(() => snailSet());
/** one skin from the tail to the neck, flat where it touches the ground, with a frill that ripples along when he crawls */
const snailBody = (hp: V3, len: number, ph: number, amp: number) => {
  const cv = new THREE.CatmullRomCurve3([V(0, 0.012, -0.74 * len), V(0, 0.05, -0.56 * len), V(0, 0.115, -0.28 * len), V(0, 0.135, 0), V(0, 0.15, 0.2), V(hp[0] * 0.35, lerp(0.15, hp[1], 0.42), lerp(0.26, hp[2], 0.55)), V(...hp)], false, "centripetal");
  const nu = 60, nv = 26, P: number[] = [], U: number[] = [], I: number[] = [], c = V(), d = V(), RK = [0.012, 0.055, 0.125, 0.15, 0.15, 0.128, 0.14], rr = spl(RK.map((_, i) => i / 6), RK);
  for (let i = 0; i <= nu; i++) { const u = i / nu; cv.getPoint(u, c); cv.getTangent(u, d); const nx = V(1, 0, 0).addScaledVector(d, -d.x).normalize(), up = d.clone().cross(nx), R = rr(u) * (1 + 0.05 * amp * Math.sin(ph - c.z * 13));
    for (let j = 0; j <= nv; j++) { const a = -Math.PI / 2 + (j / nv) * TAU, x = Math.cos(a) * R * 1.04, y = Math.sin(a) * R; let px = c.x + nx.x * x + up.x * y, py = c.y + nx.y * x + up.y * y; const pz = c.z + nx.z * x + up.z * y, onG = pz < 0.34 ? smooth((0.34 - pz) / 0.12) * smooth((0.10 - py) / 0.10) : 0, side = (1.12 * Math.cos(a)) / (Math.abs(Math.cos(a)) + 0.12); // 0 along the seam underneath, so it stays closed
      px += side * onG * R * (0.34 + 0.10 * Math.sin(pz * 46) + 0.16 * amp * Math.sin(ph - pz * 21)); py = Math.max(0.002 + onG * 0.012 * (1 + amp * Math.sin(ph - pz * 21)) * Math.abs(Math.cos(a)), py); P.push(px, py, pz); U.push(u * 1.6, j / nv); if (i < nu && j < nv) { const q = i * (nv + 1) + j; I.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i <= nu; i++) { const a = i * (nv + 1), b = a + nv, n = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); }
  return g;
};
export type SnailPipP = { t: number; at: V3; up?: V3; heading?: number; s?: number; move?: number; ghost?: number; tint?: number; tache?: number; tie?: number; look?: N2; open?: number; round?: number; smile?: number; brow?: number; worry?: number; blink?: number; blinks?: boolean; sad?: number; wide?: number; tear?: number; wet?: number; stretch?: number; face?: V3; faceUp?: V3; turn?: number; nod?: number; tilt?: number; roll?: number; hop?: number; squash?: number; pup?: number };
const snailQ = (up: V3, heading: number) => { const Y = V(...up).normalize(), wall = 1 - Math.min(1, Math.abs(Y.y)), F = wall < 0.3 ? V(0, 0, 1) : V(1, 0, 0); F.addScaledVector(Y, -F.dot(Y)).normalize().applyAxisAngle(Y, heading); const X = Y.clone().cross(F), M = new THREE.Matrix4().makeBasis(X, Y, F); return { q: new THREE.Quaternion().setFromRotationMatrix(M), X, Y, F, wall }; };
const snailHead = (up: V3, stretch: number, sad: number): V3 => { const w = smooth((1 - Math.min(1, Math.abs(V(...up).normalize().y)) - 0.2) / 0.6); return [0, lerp(0.62, 0.40, w) + 0.16 * stretch - 0.05 * sad, lerp(0.42, 0.56, w) + 0.03 * stretch]; };
/** middle of his face in the world: aim cameras and focus here */
export const snailFace = (at: V3, up: V3 = [0, 1, 0], heading = 0, s = 1, stretch = 0): V3 => { const p = V(...snailHead(up, stretch, 0)).applyQuaternion(snailQ(up, heading).q).multiplyScalar(SK * s); return [at[0] + p.x, at[1] + p.y, at[2] + p.z]; };
/** `faceUp` = where the top of his head points when neither the world's up nor his path will do. `face` = world direction his face points (default: where he crawls; on the board: straight out at us). `turn/nod/tilt` = head turns in radians.
 *  ghost: the shell goes first, then tail to head, the eyes last and never completely. tint: his colour runs back in from the tail to the leaf */
export const SnailPip: React.FC<SnailPipP> = ({ t, at, up = [0, 1, 0], heading = 0, s = 1, move = 0, ghost = 0, tint = 0, tache = 0, tie = 0, look = [0, 0], open = 0, round = 0, smile = 0.6, brow = 0, worry = 0, blink = 0, blinks = true, sad = 0, wide = 0, tear = 0, wet, stretch = 0, face, faceUp, turn: tn = 0, nod = 0, tilt = 0, roll, hop = 0, squash = 1, pup = 1.16 }) => {
  const gh = ghost > 0.001 && tint < 0.999, gu = useMemo<GU>(() => ({ uGh: { value: 0 }, uTi: { value: 0 }, uInv: { value: new THREE.Matrix4() } }), []), root = useRef<THREE.Group>(null);
  const M = useMemo(() => (gh ? snailSet(gu) : snailSolid()), [gh, gu]);
  useLayoutEffect(() => { gu.uGh.value = clamp01(ghost); gu.uTi.value = clamp01(tint); if (root.current) { root.current.updateWorldMatrix(true, false); gu.uInv.value.copy(root.current.matrixWorld).invert(); } });
  const { q, X, Y, F, wall } = snailQ(up, heading), w = smooth((wall - 0.2) / 0.6), ph = (move / (SK * s)) * TAU * 1.5, br = Math.sin(t * 2.6), hp0 = snailHead(up, stretch, sad), hp: V3 = [hp0[0] + 0.012 * wobble(t, 0.8, 2), hp0[1] + 0.008 * br + 0.012 * Math.sin(ph * 0.5), hp0[2] + 0.02 * Math.sin(ph * 0.5 + 1)];
  const moving = clamp01(Math.abs(Math.sin(ph * 0.25)) + 0.35) * (move === 0 ? 0.25 : 1), len = 1 + 0.05 * Math.sin(ph * 0.5) - 0.10 * stretch - 0.12 * sad;
  const fd = face ? V(...face).normalize() : F.clone().lerp(Y, w).normalize(), wu = faceUp ? V(...faceUp) : Math.abs(fd.y) > 0.95 ? F.clone().multiplyScalar(-Math.sign(fd.y)) : V(0, 1, 0), hx = wu.clone().cross(fd).normalize(), hy = fd.clone().cross(hx);
  const hq = q.clone().invert().multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(hx, hy, fd))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(nod - 0.08 * sad * -1, tn, tilt + 0.02 * wobble(t, 0.7, 5), "YXZ")));
  const bodyKey = [...hp, len, ph].map((x) => x.toFixed(4)).join(), body = useMemo(() => snailBody(hp, len, ph, moving), [bodyKey, moving]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => body.dispose(), [body]);
  const rl = roll ?? (-(X.y >= -0.05 ? 1 : -1) * 1.12 * w + (1 - w) * 0.16), bl = Math.max(blink, blinks ? autoBlink(t, 21) : 0), wt = wet ?? clamp01(Math.max(sad * 0.85, tear > 0 ? 1 : 0, ghost * 0.5)), sq = squash * (1 + 0.008 * br);
  return (
    <group ref={root} position={[at[0] + Y.x * hop, at[1] + Y.y * hop, at[2] + Y.z * hop]} quaternion={q} scale={[(SK * s) / Math.sqrt(sq), SK * s * sq, (SK * s) / Math.sqrt(sq)]}>
      <GM g={body} m={M.body} gh={gh} rs />
      <group position={[0, 0.17 - 0.02 * w, -0.2 * len]} rotation={[-0.10 + 0.05 * Math.sin(ph * 0.5 - 1) + 0.02 * wobble(t, 1.1, 9), 0, rl + 0.03 * Math.sin(ph * 0.5)]}><group position={[0, lerp(0.262, 0.235, w), 0]} rotation={[-0.06, 0, 0]}><GM g={shellG()} m={M.shell} gh={gh} rs /></group></group>
      <group position={hp} quaternion={hq} scale={HS}>
        <GM g={BALL} m={M.head} s={[0.5, 0.46, 0.48]} gh={gh} rs />
        <GM g={CYL()} m={M.stem} s={[0.022, 0.035, 0.022]} p={[0, 0.475, -0.07]} gh={gh} top={gh} />
        <group position={[0.012, 0.515, -0.07]} rotation={[0.3 + 0.10 * Math.sin(ph * 0.5 - 0.8), 0.35, 0.10 + 0.22 * brow * 0.3 - 0.75 * sad + 0.05 * wobble(t, 1.4, 3) + 0.5 * wide]}><GM g={LEAFG} m={M.leaf} p={[0.17, 0.02, 0]} gh={gh} top={gh} /></group>
        {[-1, 1].map((d) => { const sway = 0.012 * wobble(t, 1.5, d + 6) + 0.012 * Math.sin(ph * 0.5 - 1.2 + d * 0.3), e: V3 = [d * (0.194 - 0.008 * worry) + sway, 0.355 + 0.05 * wide - 0.03 * sad + 0.05 * stretch, 0.295], r = 0.182 + 0.010 * wide; return (
          <group key={d}><GSweep pts={[[d * 0.15, 0.13, 0.14], [d * 0.17, 0.25, 0.20], [e[0], e[1] - 0.01, e[2] - 0.045]]} r={[0.11, 0.166]} m={M.lid} gh={gh} n={20} seg={10} />
            <DEye at={e} r={r} side={d} yaw={0.10} look={look} blink={bl} lid={M.lid} lash={M.lash} iris={["#4a210c", "#d98a34"]} squint={0.16 * clamp01(smile) * (1 - sad)} sad={sad} wide={wide} pup={pup} ir={0.70} wet={wt} gu={gh ? gu : undefined} heavy={0.10} />
            <DBrow at={[e[0] * 1.02, e[1] + r * 1.12 + 0.05, e[2] + 0.055 - 0.03 * Math.max(0, brow)]} w={0.125} side={d} m={M.brow} up={brow} worry={Math.max(worry, sad * 0.9)} thick={0.17} yaw={0.3} arch={0.24} gh={gh} /></group>); })}
        <GMouth proj={sproj} y={-0.155} w={lerp(0.092, 0.145, clamp01(smile))} h={0.17} open={open} smile={lerp(smile, -0.75, clamp01(sad))} round={round} lip={M.lip} lipR={0.0105} wob={0.35 * sad * wobble(t, 6, 3)} inside={M.inside} gh={gh} />
        {tache > 0.01 && <Tache k={tache} mat={M.hair} gh={gh} at={[0, 0.0, 0.492]} s={0.98} />}
        {tie > 0.01 && <group position={[0, -0.375, 0.315]} rotation={[0.05, 0, 0]} scale={1.0}><TieBlade k={tie} sway={0.3 * wobble(t, 0.9, 4) - 0.5 * Math.sin(ph * 0.5)} lift={0.25} m={M.tie} gh={gh} /></group>}
        {tear > 0 && tear < 1 && (() => { const x = 0.25 + 0.05 * tear, y = lerp(0.175, -0.26, tear * tear); return <mesh geometry={DOT} material={tearDM()} position={[x, y, sproj(x, y) + 0.012]} scale={[0.024, 0.033 + 0.012 * tear, 0.018]} renderOrder={13} />; })()}
      </group>
    </group>
  );
};
const tearDM = lazy(() => new THREE.MeshPhysicalMaterial({ color: "#d8eefc", roughness: 0.04, transparent: true, opacity: 0.78, emissive: "#9ccff0", emissiveIntensity: 0.25, depthWrite: false }));

/* ================================================================== CLIVE. He is in our bath. He bites. 1 unit = 0.62 m = his height */
export const CLIVE_H = 0.62;
const CREAMC = "#efe2c8", OCHRE = "#f0a02c";
const FEATH = lazy(() => canvasT(256, 256, (g) => { g.fillStyle = "#777"; g.fillRect(0, 0, 256, 256); const n = 8, q = 256 / n; for (let j = n * 2; j >= -1; j--) for (let i = -1; i <= n; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * q + q / 2, y = (j * q) / 2; const r = g.createRadialGradient(x, y - q * 0.2, 1, x, y, q * 0.62); r.addColorStop(0, "#9a9a9a"); r.addColorStop(0.75, "#8a8a8a"); r.addColorStop(0.95, "#d8d8d8"); r.addColorStop(1, "#303030"); g.fillStyle = r; g.beginPath(); g.ellipse(x, y, q * 0.52, q * 0.62, 0, 0, TAU); g.fill(); } }, 5, 6));
const cliveR = spl([0.02, 0.07, 0.16, 0.27, 0.38, 0.5, 0.6, 0.68, 0.74], [0.09, 0.185, 0.262, 0.288, 0.272, 0.228, 0.186, 0.150, 0.08]);
const cliveBodyG = lazy(() => sculptUV(56, 44, (d) => { const y = 0.02 + ((d.y + 1) / 2) * 0.72, a = Math.atan2(d.x, d.z), R = cliveR(y) * Math.min(1, Math.sqrt(Math.max(0, 1 - d.y * d.y)) * 2.2), f = Math.max(0, Math.cos(a)), b = Math.max(0, -Math.cos(a)); return V(Math.sin(a) * R * 1.02, y, Math.cos(a) * R * (0.96 + 0.10 * f * Math.exp(-(((y - 0.26) / 0.14) ** 2))) - 0.02 * b * Math.exp(-(((y - 0.08) / 0.06) ** 2))); }, () => WHITEC));
const cliveHeadG = lazy(() => sculptUV(48, 34, (d) => { const p = ell(d, [0.182, 0.176, 0.176]); p.x *= 1 + 0.07 * Math.exp(-(((d.y + 0.35) / 0.35) ** 2)); if (d.y < -0.4) { const k = (-0.4 - d.y) / 0.6; p.y -= 0.05 * k; } return p; }, () => WHITEC));
const cliveBodyM = lazy(() => dskin("#ffffff", { r: 0.66, bump: FEATH(), bumpK: 1.5, sheen: "#a9bfe8", rim: 0.45, rimC: "#ffe6c0", fill: 0.09, gloss: 0.12, paint: `{ float a = abs(atan(vO.x,vO.z)), y = vO.y; float w = .98-.25*smoothstep(.45,.68,y)+.10*smoothstep(.2,.05,y)+.035*sin(y*95.)*sin(a*9.+1.);
  float b = 1.-smoothstep(w-.035,w+.035,a); vec3 back = mix(${lin("#27344d")},${lin("#42547a")},smoothstep(.0,.75,y)); float fl = step(.72,fract(sin(dot(floor(vec2(a*26.,y*42.)),vec2(12.98,78.2)))*43758.5)); back *= .90+.22*fl;
  vec3 be = mix(${lin(CREAMC)},${lin(OCHRE)},smoothstep(.47,.70,y)*.85); be *= .93+.07*smoothstep(.02,.2,y); diffuseColor.rgb = mix(back,be,b); }` }));
const cliveHeadM = lazy(() => dskin("#ffffff", { r: 0.62, bump: FEATH(), bumpK: 1.0, sheen: "#a9bfe8", rim: 0.45, rimC: "#ffe6c0", fill: 0.09, gloss: 0.15, paint: `{ float a = abs(atan(vO.x,vO.z)), y = vO.y; vec3 c = mix(${lin("#2a3852")},${lin("#3e5075")},smoothstep(-.15,.17,y));
  float e = length(vec2((a-1.32)/.36,(y+.055+.05*(a-1.2))/.082)); c = mix(c,${lin(OCHRE)},1.-smoothstep(.82,1.02,e+.05*sin(a*60.)));
  float ch = 1.-smoothstep(.55,.95,a+.25*smoothstep(-.10,-.06,y)*9.*max(0.,y+.09)); c = mix(c,${lin(OCHRE)},ch*(1.-smoothstep(-.125,-.09,y))); diffuseColor.rgb = c; }` }));
const cliveLid = lazy(() => dskin("#7f88a8", { r: 0.6, rim: 0.2, fill: 0.10, sheen: "#d0d8f4" })), bagM = lazy(() => dskin("#566086", { r: 0.7, rim: 0.1, fill: 0.08 })), beakM = lazy(() => dskin("#ffffff", { vc: true, r: 0.34, gloss: 0.6, rim: 0.3, fill: 0.12, side: THREE.DoubleSide })), cliveBrowM = lazy(() => dskin("#e6e0d2", { r: 0.9, rim: 0.35, fill: 0.14, sheen: "#ffffff" }));
/** half a beak: up = +1 the top (with a hook), -1 the bottom */
const beakG = memo((key) => { const top = key === "t", hi = C("#ffb52e"), lo = C("#e87a10"), tip = C("#5c4a46"); const g = sculptUV(30, 20, (d) => { const z = Math.max(-0.2, d.z), w = 0.072 * (1 - 0.62 * Math.max(0, z) ** 1.6), h = top ? 0.052 * (1 - 0.35 * Math.max(0, z)) : 0.030 * (1 - 0.4 * Math.max(0, z)); const y = top ? (d.y > 0 ? d.y * h : d.y * 0.010) : d.y < 0 ? d.y * h : d.y * 0.006; return V(d.x * w, y - (top ? 0.030 * Math.max(0, z) ** 3 : -0.004 * z), z * (top ? 0.140 : 0.112)); }, (d) => mix3(mix3(lo, hi, 0.5 + 0.6 * d.y), tip, top ? smooth((d.z - 0.86) / 0.12) : 0)); const B = new Build(); B.add(g, "#fff"); if (top) for (const s of [-1, 1]) B.ball([s * 0.026, 0.036, 0.055], [0.006, 0.005, 0.011], "#7a3a08", [0.3, s * 0.4, 0]); else B.ball([0, 0.004, 0.05], [0.034, 0.008, 0.045], "#e0566a"); return B.done(); });
const cliveFootG = lazy(() => { const B = new Build(), a = "#f08c1e", b = "#c9640c"; B.add(sculptUV(26, 12, (d) => { const an = Math.atan2(d.x, d.z), web = 0.80 + 0.20 * Math.abs(Math.cos(an * 2.6)), r = Math.cos(an) > 0 ? 0.135 * web : 0.055; return V(d.x * r * 0.92, d.y > 0 ? d.y * 0.030 * (1 - 0.45 * Math.max(0, d.z)) : d.y * 0.010, d.z * r); }, (d) => mix3(C(b), C(a), 0.6 + 0.5 * d.y)), a); for (const x of [-1, 0, 1]) { B.ball([x * 0.076, 0.007, 0.105 - 0.016 * Math.abs(x)], [0.020, 0.016, 0.036], a, [0, x * 0.5, 0]); B.ball([x * 0.092, 0.006, 0.137 - 0.024 * Math.abs(x)], [0.008, 0.007, 0.014], "#5c4a46", [0, x * 0.5, 0]); } B.tube([[0, 0.02, -0.01], [0, 0.09, -0.015]], 0.030, a, 9); return B.done(); });
const flipM = lazy(() => dskin("#ffffff", { vc: true, r: 0.62, bump: FEATH(), bumpK: 0.8, sheen: "#a9bfe8", rim: 0.45, rimC: "#ffe6c0", fill: 0.09, side: THREE.DoubleSide }));
/** a flipper that bends like rubber: shoulder a, elbow m, tip b; flat across `flat` */
const flipperG = (a: V3, m: V3, b: V3, flat: V3) => { const A = V(...a), Mm = V(...m), Bb = V(...b), F = V(...flat), nu = 18, nv = 14, P: number[] = [], K: number[] = [], U: number[] = [], I: number[] = [], up = C("#33425f"), un = C("#d9ccb4"); const wd = spl([0, 0.25, 0.6, 0.9, 1], [0.052, 0.072, 0.070, 0.046, 0.004]);
  for (let i = 0; i <= nu; i++) { const u = i / nu, w = 1 - u, c = V().addScaledVector(A, w * w).addScaledVector(Mm, 2 * w * u).addScaledVector(Bb, u * u), d = V().addScaledVector(Mm.clone().sub(A), 2 * w).addScaledVector(Bb.clone().sub(Mm), 2 * u).normalize(), s = d.clone().cross(F).normalize(), n = s.clone().cross(d); for (let j = 0; j <= nv; j++) { const q = (j / nv) * TAU, x = Math.cos(q) * wd(u), y = Math.sin(q) * 0.022 * (1 - 0.5 * u); P.push(c.x + s.x * x + n.x * y, c.y + s.y * x + n.y * y, c.z + s.z * x + n.z * y); const k = Math.sin(q) < -0.35 ? un : up; K.push(k.r, k.g, k.b); U.push(u, j / nv); if (i < nu && j < nv) { const o = i * (nv + 1) + j; I.push(o, o + 1, o + nv + 1, o + 1, o + nv + 2, o + nv + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
const Flipper: React.FC<{ a: V3; m: V3; b: V3; flat: V3 }> = ({ a, m, b, flat }) => { const key = [...a, ...m, ...b, ...flat].map((x) => x.toFixed(4)).join(); const g = useMemo(() => flipperG(a, m, b, flat), [key]); useEffect(() => () => g.dispose(), [g]); return <mesh geometry={g} material={flipM()} castShadow receiveShadow />; }; // eslint-disable-line react-hooks/exhaustive-deps
const TERRY = lazy(() => canvasT(128, 128, (g) => { g.fillStyle = "#808080"; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { const v = Math.floor(70 + 170 * hash(i)); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(128 * hash(i * 3 + 1), 128 * hash(i * 5 + 2), 2.2, 0, TAU); g.fill(); } }, 6, 9));
const towelM = lazy(() => dskin("#ffffff", { r: 0.95, side: THREE.DoubleSide, bump: TERRY(), bumpK: 2.4, sheen: "#ffffff", rim: 0.35, fill: 0.12, paint: `{ float e = min(vU2.x,1.-vU2.x); float st = smoothstep(.075,.085,e)*(1.-smoothstep(.125,.135,e))+smoothstep(.150,.158,e)*(1.-smoothstep(.172,.180,e))+smoothstep(.195,.203,e)*(1.-smoothstep(.217,.225,e)); vec3 c = mix(${lin("#ece3d2")},${lin("#d8413a")},clamp(st,0.,1.)); c *= mix(.80,1.,smoothstep(.0,.018,e)); diffuseColor.rgb = c; }` }));
const sheetG = (nu: number, nv: number, f: (u: number, v: number) => V3) => { const P: number[] = [], U: number[] = [], I: number[] = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...f(i / nu, j / nv)); U.push(i / nu, j / nv); if (i < nu && j < nv) { const q = i * (nv + 1) + j; I.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
/** the towel over something (units: its own; 1 = Clive's height): centre of the fold at the origin, fold along x. m = 0 hanging .. 1 a heap on the floor */
const towelAt = (t: number, sw: number, m: number, u: number, v: number): V3 => {
  const s = u * 2 - 1, as = Math.abs(s), hang = s < 0 ? 0.30 : 0.24, x = (v - 0.5) * lerp(0.20, 0.17, as), over = Math.min(1, as / 0.16), z = Math.sign(s) * (0.036 * Math.sin(over * 1.57) + 0.010 * as + 0.016 * as * Math.sin(v * 13 + s * 2.4) + 0.05 * sw * as * as * Math.sign(s)) + 0.012 * as * wobble(t, 1.6, 3), y = 0.030 * Math.cos(over * 1.57) - hang * Math.max(0, as - 0.10);
  const hx = (v - 0.5) * 0.36 + 0.03 * Math.sin(u * 9 + 1), hz = s * 0.165 + 0.035 * Math.sin(v * 7 + u * 3), hy = 0.012 + 0.052 * Math.exp(-(hx * hx + hz * hz) / 0.018) + 0.030 * Math.abs(Math.sin(v * 9 + u * 7)) * (1 - as * 0.55) + 0.014 * Math.sin(u * 15 + v * 4) ** 2;
  return [lerp(x, hx, m), lerp(y, hy, m), lerp(z, hz, m)];
};
const Towel: React.FC<{ t: number; sw?: number; m?: number; at: V3; ry?: number; rz?: number; s?: number }> = ({ t, sw = 0, m = 0, at, ry = 0, rz = 0, s = 1 }) => { const key = [t, sw, m].map((x) => x.toFixed(3)).join(); const g = useMemo(() => sheetG(34, 12, (u, v) => towelAt(t, sw, m, u, v)), [key]); useEffect(() => () => g.dispose(), [g]); return <group position={at} rotation={[0, ry, rz]} scale={s}><mesh geometry={g} material={towelM()} castShadow receiveShadow /></group>; }; // eslint-disable-line react-hooks/exhaustive-deps
const brushG = lazy(() => { const B = new Build(), w = "#d79a55", w2 = "#a8642a"; B.tube([[0, 0.02, 0], [0, -0.22, 0.012], [0, -0.42, 0]], (u) => 0.013 + 0.004 * Math.sin(u * 3), (p) => mix3(C(w2), C(w), 0.5 + 0.5 * Math.sin(p.y * 90 + p.x * 200)), 8, 14); B.ball([0, 0.026, 0], [0.018, 0.022, 0.018], "#d8413a"); B.add(sculptUV(18, 10, (d) => V(d.x * 0.046, d.y * 0.082, d.z * 0.016), () => C(w)), w, [0, -0.49, 0]); for (let i = 0; i < 70; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 70), x = Math.cos(a) * r * 0.038, y = -0.49 + Math.sin(a) * r * 0.072; B.add(CONE(), i % 3 ? "#efe4cc" : "#d9c79f", [x, y, 0.034], [0.0065, 0.044, 0.0065], [Math.PI / 2, 0, 0]); } return B.done(); });
const tuftG = lazy(() => { const B = new Build(); [[-0.3, 0.075], [0.05, 0.10], [0.42, 0.07]].forEach(([a, l], i) => B.tube([[0, 0, -0.01 * i], [Math.sin(a) * l * 0.5, l * 0.6, -0.02], [Math.sin(a) * l * 1.3, l, -0.045]], (u) => 0.013 * Math.sin(Math.PI * Math.min(0.97, 0.25 + u * 0.72)), "#4b5f8a", 7)); return B.done(); });
const CSTRIDE = 0.27; // metres in a full waddle (two steps)
type CliveO = { t?: number; walk?: number; sit?: boolean; scrub?: number; towel?: number; lean?: number };
const clivePose = ({ t = 0, walk = 0, sit = false, scrub = 0, towel, lean = 0 }: CliveO, s: number) => {
  const mv = walk === 0 ? 0 : 1, ph = (walk / (CSTRIDE * s)) * TAU, sn = Math.sin(ph) * mv, thud = mv * Math.exp(-3.4 * fr(ph / Math.PI)) * Math.sin(fr(ph / Math.PI) * 16), tw = towel ?? (sit ? 0 : 1), br = Math.sin(t * 1.9), sc = clamp01(scrub), sp = t * 15, rub = sc * Math.sin(sp);
  const rz = -0.15 * sn + lean + 0.045 * rub, sq = 1 + 0.006 * br - 0.035 * thud, y = sit ? -0.03 : 0.045 + 0.022 * Math.abs(sn);
  const foot = (d: number) => { if (sit) return { p: [d * 0.13, 0.10 + 0.01 * Math.sin(t * 2 + d), 0.30] as V3, rx: -1.15 + 0.10 * Math.sin(t * 2.3 + d * 2), ry: d * 0.35 }; const q = fr(ph / TAU + (d > 0 ? 0 : 0.5)), A = CSTRIDE / 4 / CLIVE_H; if (!mv) return { p: [d * 0.105, 0, 0.03] as V3, rx: 0, ry: d * 0.3 }; if (q < 0.5) return { p: [d * 0.10, 0, 0.03 + lerp(A, -A, q * 2)] as V3, rx: q > 0.42 ? 0.5 * ((q - 0.42) / 0.08) * 0.6 : 0, ry: d * 0.26 }; const k = (q - 0.5) * 2, e = smooth(k); return { p: [d * (0.10 + 0.045 * Math.sin(k * Math.PI)), 0.075 * Math.sin(k * Math.PI), 0.03 + lerp(-A, A, e)] as V3, rx: lerp(0.35, -0.55, smooth(k * 1.4)) * (k > 0.9 ? (1 - k) * 10 : 1), ry: d * 0.26 }; };
  // flippers: +x carries the towel, -x swings, or holds the brush
  const sL: V3 = [0.185, 0.575, 0.02], sR: V3 = [-0.185, 0.575, 0.02], towL: V3 = [0.085, 0.452 + 0.012 * sn, 0.335], free: V3 = [0.335 + 0.05 * Math.abs(sn), 0.325, 0.03 - 0.09 * sn];
  const hL = sit ? lerpV([0.30, 0.42, 0.20], towL, tw) : lerpV(free, towL, tw), mL = lerpV([0.34, 0.50, 0.03], [0.375, 0.415, 0.20], tw);
  const swing: V3 = [-0.36 - 0.04 * Math.abs(sn), 0.335 + 0.03 * Math.abs(sn), 0.02 + 0.11 * Math.sin(ph - 0.5) * mv], sk = sit ? 1 : clamp01(sc * 3), hR = lerpV(swing, [-0.265 + 0.012 * rub, 0.815 + 0.062 * rub, -0.03], sk), mR = lerpV([-0.33, 0.50, 0.03], [-0.44, 0.665, 0.03], sk);
  return { mv, ph, sn, thud, tw, rz, sq, y, foot, sL, sR, hL, mL, hR, mR, sk, rub };
};
/** world point of a flipper: side +1 = the one with the towel (where the towel hangs), -1 = the one with the brush */
export const cliveHand = (at: V3, ry = 0, s = 1, side: 1 | -1 = 1, o: CliveO = {}): V3 => { const p = clivePose(o, s), h = side > 0 ? p.hL : p.hR, c = spin([h[0], h[1] * p.sq, h[2]], [0, 0, p.rz]); return place([c[0], c[1] + p.y, c[2]], at, ry, CLIVE_H * s); };
export type CliveP = { t: number; at: V3; ry?: number; walk?: number; sit?: boolean; scrub?: number; look?: N2; brow?: number; towel?: number; tache?: number; blink?: number; open?: number; s?: number; glare?: number; lean?: number; wide?: number; squash?: number };
/** walk = metres waddled so far (feet lock to the floor when `at` moves by the same amount). look[0] turns his head first, then his eyes. glare 0..1.
 *  brow -1..1 raises ONE eyebrow. towel over the flipper (default on, off in the bath). tache = Pip's moustache. wide = the only surprise he will ever show */
export const Clive: React.FC<CliveP> = ({ t, at, ry = 0, walk = 0, sit = false, scrub = 0, look = [0, 0], brow = 0, towel, tache = 0, blink = 0, open = 0, s = 1, glare = 0, lean = 0, wide = 0, squash = 1 }) => {
  const p = clivePose({ t, walk, sit, scrub, towel, lean }, s), hy = clamp01(Math.abs(look[0])) * Math.sign(look[0]) * 0.95, ex = (look[0] - hy * 0.72) * 0.9, slow = clamp01(1 - Math.abs(fr(t / 5.3 + 0.3) * 5.3 - 2.4) / 0.2), bl = Math.max(blink, slow), sq = p.sq * squash, ho = 0.045 * p.rub, hR = p.hR;
  return (
    <group position={at} rotation={[0, ry, 0]} scale={CLIVE_H * s}>
      {[-1, 1].map((d) => { const f = p.foot(d); return <mesh key={d} geometry={cliveFootG()} material={beakM()} position={[f.p[0], f.p[1] + 0.010, f.p[2]]} rotation={[f.rx, f.ry, 0]} castShadow />; })}
      <group position={[0.030 * p.sn, p.y, 0]} rotation={[0, 0.10 * Math.cos(p.ph) * p.mv, p.rz]} scale={[1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)]}>
        <mesh geometry={cliveBodyG()} material={cliveBodyM()} castShadow receiveShadow />
        <mesh geometry={CONE()} material={cliveBodyM()} position={[0, 0.075, -0.255]} rotation={[-2.0, 0, 0]} scale={[0.075, 0.15, 0.028]} castShadow />
        <Flipper a={p.sR} m={p.mR} b={hR} flat={lerpV([1, 0, 0.2], [0.2, 0.1, 1], p.sk)} /><Flipper a={p.sL} m={p.mL} b={p.hL} flat={lerpV([-1, 0, 0.2], [-0.25, 1, 0.1], p.tw)} />
        {p.tw > 0.02 && <Towel t={t} sw={0.8 * Math.sin(p.ph - 0.9) * p.mv} at={[0.205, 0.452 + 0.006 * p.sn, 0.262]} ry={0.52} rz={-0.02} s={p.tw} />}
        {p.sk > 0.05 && <group position={[hR[0] + 0.004, hR[1] + 0.045, hR[2] + 0.012]} rotation={[0.36, 0.2, 0.42]} scale={1.02 * p.sk}><mesh geometry={brushG()} material={clothM()} castShadow /></group>}
        <group position={[0.012 * p.rub, 0.735, 0.008]} rotation={[-look[1] * 0.42 + 0.05 * p.thud, hy, -p.rz * 0.86 + ho]}>
          <group position={[0, 0.095, 0]}>
            <mesh geometry={cliveHeadG()} material={cliveHeadM()} castShadow receiveShadow />
            <group position={[0, 0.165, -0.02]} rotation={[-0.15 - 0.25 * p.thud + 0.05 * wobble(t, 1.3, 4), 0, 0.25 * p.sn * -0.5 + 0.2 * p.rub]}><mesh geometry={tuftG()} material={clothM()} castShadow /></group>
            {[-1, 1].map((d) => (
              <group key={d}><DEye at={[d * 0.074, 0.028, 0.122]} r={0.060} side={d} yaw={0.22} look={[ex + 0.02 * wobble(t, 2, d), look[1] * 0.5]} blink={bl} lid={cliveLid()} lash={lashM()} iris={["#1c2230", "#6d87a8"]} heavy={clamp01(0.86 - 0.8 * wide - 0.25 * Math.max(0, d > 0 ? brow : 0) + 0.10 * glare)} squint={0.22 + 0.28 * glare} sad={-0.42 * glare - 0.06} pup={0.86} ir={0.60} tall={1.08} wide={wide} />
                <Sweep pts={[[d * 0.030, -0.036, 0.170], [d * 0.074, -0.058, 0.171], [d * 0.120, -0.034, 0.142]]} r={[0.004, 0.004, 0.006]} m={bagM()} seg={10} n={6} shadow={false} />
                <Brow at={[d * 0.080, 0.108 + 0.030 * wide - 0.012 * glare, 0.150]} w={0.066} side={d} m={cliveBrowM()} up={(d > 0 ? brow : -0.15 * Math.max(0, brow)) * 1.2} worry={-0.35 - 0.75 * glare + 0.5 * wide} thick={0.30} yaw={0.45} arch={0.14} /></group>))}
            <group position={[0, -0.056, 0.150]} rotation={[-0.10 * open, 0, 0]}><mesh geometry={beakG("t")} material={beakM()} castShadow /></group>
            <group position={[0, -0.070, 0.146]} rotation={[0.05 + 0.55 * open, 0, 0]}><mesh geometry={beakG("b")} material={beakM()} castShadow /></group>
            {tache > 0.01 && <Tache at={[0, -0.040, 0.248]} rot={[0.05, 0, 0]} k={tache} s={0.56} twitch={0.25 * wobble(t, 1.1, 7) + 0.4 * p.thud} />}
          </group>
        </group>
      </group>
    </group>
  );
};
/** his back brush, alone: the end of the handle at the origin, bristles 0.3 m below */
export const CliveBrush: React.FC<{ at: V3; rot?: V3; s?: number }> = ({ at, rot = [0, 0, 0], s = 1 }) => <group position={at} rotation={rot} scale={CLIVE_H * 1.02 * s}><mesh geometry={brushG()} material={clothM()} castShadow /></group>;
/** the towel he was carrying (or that lay on the bath) falls where he vanished: a = seconds since, from = where the fold was, floor = y it lands on */
export const CliveTowel: React.FC<{ t: number; a: number; from: V3; floor?: number; ry?: number; s?: number }> = ({ t, a, from, floor = 0, ry = 0.5, s = 1 }) => {
  const h = Math.max(0.01, from[1] - floor), hang = 0.12, T = 0.10 + Math.sqrt((2 * h) / 6.2), u = clamp01((a - hang) / (T - 0.10)), y = floor + h * (1 - u * u), land = a - hang - (T - 0.10), m = smooth((a - hang - (T - 0.10) * 0.72) / 0.26);
  return <group position={[from[0] + 0.05 * Math.sin(u * 3), Math.max(floor, y), from[2]]} rotation={[0, ry + 0.5 * u, 0.25 * Math.sin(u * 5) * (1 - m)]} scale={[1 + 0.05 * ring(land, 4, 7), 1 - 0.16 * ring(land, 4, 7), 1]}><Towel t={a > hang + T + 0.4 ? 0 : t} sw={-0.8 * u * (1 - m)} m={m} at={[0, 0, 0]} s={CLIVE_H * s} /></group>;
};

/* ================================================================== Nan's head, hair, shawl, slippers (from src/words/cast.tsx) */
const NK = 0.72, NY0 = 0.79, NR: V3 = [0.53, 0.445, 0.5];
const nz: Skin = (x, y) => NR[2] * Math.sqrt(Math.max(0.02, 1 - (x / NR[0]) ** 2 - (y / NR[1]) ** 2));
const onNan = (x: number, y: number, e = 0): V3 => [x, y, nz(x, y) + e];
const NLINE = C("#c4560d"), SILVER = C("#d9dbe2"), SILVER2 = C("#9fa3b4"), MAUVE = C("#e07fb8"), CREAM = C("#fff0d2"), PLUM = C("#9d4f9e");
const nanSkinG = lazy(() => sculptUV(64, 48, (d) => { const a = Math.atan2(d.x, d.z), k = 1 - 0.018 * Math.abs(Math.sin(a * 5)) ** 6 * (1 - Math.abs(d.y)) * (d.z > 0.5 ? 0.25 : 1), p = ell(d, NR).multiplyScalar(k + 0.012 * (n3(d.x, d.y, d.z, 7) - 0.5)); p.x *= 1 + 0.05 * Math.max(0, -d.y); return p; }, (d) => { const c = mix3(C("#e06a10"), C("#f7952f"), 0.55 + 0.45 * d.y + 0.5 * (n3(d.x, d.y, d.z, 6) - 0.5)); const q = Math.min(Math.hypot((d.x - 0.63) / 0.2, (d.y + 0.16) / 0.17), Math.hypot((d.x + 0.63) / 0.2, (d.y + 0.16) / 0.17)); if (d.z > 0) c.lerp(C("#ef4a3c"), 0.5 * Math.exp(-q * q)); return c; }));
const nanSkinM = lazy(() => { const b = peelBump(); return new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.56, bumpMap: b, bumpScale: 2.6, sheen: 0.6, sheenColor: C("#ffc890"), sheenRoughness: 0.5 }); });
const nanLid = lazy(() => new THREE.MeshStandardMaterial({ color: "#ee8a35", roughness: 0.65 }));
/** wrinkles, nose, hair, bun, needles, ears of leaf: everything on her head that never moves by itself */
const nanHeadG = lazy(() => {
  const B = new Build(), wr = (pts: P2[], r = 0.006) => B.tube(pts.map(([x, y]) => onNan(x, y, -0.001)), (u) => r * Math.sin(Math.PI * Math.min(1, Math.max(0.02, u))) ** 0.6, NLINE, 6);
  wr([[-0.17, 0.262], [-0.08, 0.278], [0.0, 0.27], [0.09, 0.279], [0.17, 0.262]]); wr([[-0.11, 0.305], [-0.03, 0.315], [0.05, 0.309], [0.11, 0.306]], 0.005);
  for (const s of [-1, 1]) { wr([[s * 0.325, 0.12], [s * 0.365, 0.145], [s * 0.4, 0.155]]); wr([[s * 0.33, 0.09], [s * 0.375, 0.092], [s * 0.41, 0.088]]); wr([[s * 0.325, 0.058], [s * 0.36, 0.038], [s * 0.395, 0.026]]); wr([[s * 0.09, -0.045], [s * 0.15, -0.085], [s * 0.172, -0.14], [s * 0.16, -0.19]], 0.008); wr([[s * 0.09, -0.03], [s * 0.16, -0.032], [s * 0.22, -0.015]], 0.005); }
  wr([[-0.045, -0.262], [0, -0.272], [0.045, -0.262]], 0.006); B.ball(onNan(0, 0.005, 0.02), [0.05, 0.043, 0.045], (p) => mix3(C("#f08a30"), C("#ee5a30"), smooth((p.z - 0.5) / 0.06)));
  // hair: a cap of combed strands, parted a little off the middle
  const N = 88, line = (a: number) => { const f = Math.cos(a); return f > 0 ? 0.24 + 0.115 * f ** 0.6 - 0.05 * Math.exp(-((Math.abs(a) - 0.95) ** 2) / 0.05) : 0.24 - 0.2 * -f; };
  B.sheet(N, 10, (u, v) => { const a = (u - 0.5) * TAU, y0 = line(a), y = lerp(y0, NR[1] + 0.03, Math.sin((v * Math.PI) / 2)), k = Math.sqrt(Math.max(0, 1 - Math.min(1, (y / (NR[1] + 0.03)) ** 2))), puff = 0.022 + 0.045 * Math.sin(Math.PI * Math.min(1, v * 1.15)) + 0.011 * Math.sin(a * 21 + v * 5) - (v < 0.02 ? 0.03 : 0); return [Math.sin(a) * (NR[0] * k + puff * (k > 0.05 ? 1 : 0)), y + 0.02 * Math.sin(v * Math.PI), Math.cos(a) * (NR[2] * k + puff * (k > 0.05 ? 1 : 0))]; }, (u, v) => mix3(SILVER2, SILVER, 0.5 + 0.55 * Math.sin((u - 0.5) * TAU * 21 + v * 5) + 0.2 * v));
  B.add(sculptUV(44, 24, (d) => { const a = Math.atan2(d.x, d.z), g = 1 + 0.045 * Math.sin(a * 3 + d.y * 9); return V(d.x * 0.185 * g, d.y * 0.155 * g, d.z * 0.18 * g); }, (d) => mix3(SILVER2, SILVER, 0.55 + 0.6 * Math.sin(Math.atan2(d.x, d.z) * 3 + d.y * 9) + 0.12 * Math.sin(d.y * 40))), "#fff", [0, 0.575, -0.09]); B.add(new THREE.TorusGeometry(0.125, 0.026, 8, 28), MAUVE, [0, 0.462, -0.08], 1, [Math.PI / 2 - 0.1, 0, 0]);
  for (const s of [-1, 1]) { const a: V3 = [s * 0.31, 0.685, -0.02 - 0.05 * s], b: V3 = [-s * 0.27, 0.5, -0.12 - 0.05 * s]; B.tube([a, b], 0.0125, C(s > 0 ? "#e0a23a" : "#d7622e"), 8); B.ball(a, 0.026, s > 0 ? "#e8483c" : "#2f9c95"); }
  for (const [x, y, s] of [[0.2, 0.37, 1], [-0.24, 0.36, -1]] as [number, number, number][]) B.tube([onNan(x, y, 0.03), onNan(x + s * 0.09, y - 0.08, 0.05), onNan(x + s * 0.13, y - 0.17, 0.045), onNan(x + s * 0.1, y - 0.21, 0.05)], (u) => 0.016 * (1 - u * 0.8), SILVER, 6);
  return B.done();
});
const glassG = lazy(() => { const B = new Build(), g = new THREE.TorusGeometry(0.148, 0.0125, 10, 44); for (const s of [-1, 1]) { B.add(g, "#d9a13c", [s * 0.175, 0.085, 0.535], 1, [-0.05, s * 0.2, 0]); B.tube([[s * 0.318, 0.1, 0.505], [s * 0.43, 0.13, 0.36], [s * 0.505, 0.14, 0.1]], 0.009, "#d9a13c", 7); } B.tube([[-0.035, 0.1, 0.56], [0, 0.118, 0.572], [0.035, 0.1, 0.56]], 0.011, "#d9a13c", 7); return B.done(); });
const DISC = lazy(() => new THREE.CircleGeometry(1, 40));
const knitT = lazy(() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!; x.fillStyle = "#6a6a6a"; x.fillRect(0, 0, 128, 128); for (let r = -1; r < 5; r++) for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const cx = k * 32 + 16 + s * 7.5, cy = r * 32 + 16, g = x.createRadialGradient(cx, cy, 1, cx, cy, 17); g.addColorStop(0, "#ffffff"); g.addColorStop(0.65, "#d2d2d2"); g.addColorStop(1, "#767676"); x.save(); x.translate(cx, cy); x.rotate(s * -0.42); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 7.6, 18, 0, 0, TAU); x.fill(); x.restore(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; });
const knitM = lazy(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, map: knitT(), bumpMap: knitT(), bumpScale: 9, side: THREE.DoubleSide }));
/** the shawl: over the shoulders, a point down her back, crossed under the chin and pinned */
const shawlG = lazy(() => {
  const NU = 96, NV = 14, P: number[] = [], N: number[] = [], K: number[] = [], U: number[] = [], I: number[] = [];
  const top = (a: number) => { const f = Math.cos(a), s = Math.abs(Math.sin(a)); return f > 0 ? -0.285 + 0.25 * s ** 2.6 : -0.035 + 0.09 * -f; }, bot = (a: number) => { const f = Math.cos(a), b = Math.abs(a / Math.PI - 1); return f > 0 ? -0.43 - 0.05 * f : -0.42 - 0.2 * Math.max(0, 1 - b * 3.0) ** 1.2; };
  const at = (a: number, v: number): V3 => { const y = lerp(top(a), bot(a), v), k = Math.sqrt(Math.max(0.16, 1 - Math.min(0.99, y / 0.47) ** 2)), over = 0.014 + 0.05 * Math.sin(v * Math.PI) ** 0.7 + 0.06 * v * v + 0.008 * Math.sin(a * 9) * v; const lap_ = Math.cos(a) > 0.93 ? 0.015 : 0; return [Math.sin(a) * (NR[0] * Math.max(k, v > 0.5 ? 0.62 : 0) + over), y, Math.cos(a) * (NR[2] * Math.max(k, v > 0.5 ? 0.62 : 0) + over + lap_)]; };
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const a = (i / NU) * TAU, v = j / NV, p = at(a, v); P.push(...p); U.push((i / NU) * 11, v * 3.2); const c = v < 0.1 || v > 0.9 ? CREAM : Math.abs(v - 0.62) < 0.07 ? CREAM : Math.abs(v - 0.44) < 0.05 ? PLUM : MAUVE; K.push(c.r, c.g, c.b); N.push(0, 0, 1); if (i < NU && j < NV) { const q = i * (NV + 1) + j, d = q + NV + 1; I.push(q, q + 1, d, d, q + 1, d + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const B = new Build(); for (let i = 0; i < 46; i++) { const a = ((i + 0.5) / 46) * TAU, p = at(a, 1); if (Math.cos(a) > 0.97) continue; B.tube([[p[0], p[1] + 0.012, p[2]], [p[0] * 1.02, p[1] - 0.03, p[2] * 1.02], [p[0] * 1.015 + 0.006 * Math.sin(i * 5), p[1] - 0.075, p[2] * 1.015]], (u) => 0.0075 + 0.007 * u, CREAM, 5, 3); }
  const c = at(0, 0.3); B.add(sculptUV(24, 12, (d) => { const a = Math.atan2(d.y, d.x), r = 1 + 0.16 * Math.cos(a * 6); return V(d.x * 0.05 * r, d.y * 0.05 * r, d.z * 0.02); }, () => C("#e8b23e")), "#e8b23e", [c[0], c[1], c[2] + 0.02]); B.ball([c[0], c[1], c[2] + 0.036], [0.02, 0.02, 0.014], "#d2324e");
  return { g, trim: B.done() };
});
const gloveG = lazy(() => { const B = new Build(), c = "#ece2d0"; B.ball([0, 0.03, 0], [0.085, 0.098, 0.072], c); [-0.045, 0, 0.045].forEach((x, i) => B.ball([x, 0.115 - 0.01 * Math.abs(i - 1), 0.006], [0.03, 0.045, 0.032], c)); B.ball([0.082, 0.035, 0.022], [0.03, 0.052, 0.03], c, [0, 0, -0.7]); B.add(CYL(), "#d9cdb6", [0, -0.055, 0], [0.066, 0.035, 0.066]); return B.done(); });
const slipG = lazy(() => { const B = new Build(), c = C("#c96aa6"), d = C("#e9a7c9"); B.add(sculptUV(24, 14, (q) => V(q.x * (0.115 + 0.018 * q.z), q.y < 0 ? q.y * 0.055 : q.y * (0.105 - 0.02 * q.z), q.z * 0.185 + 0.05), (q) => mix3(c, C("#8d3f72"), smooth(-q.y))), c); B.ball([0, -0.052, 0.05], [0.12, 0.022, 0.19], "#ecdcc0"); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; B.ball([Math.sin(a) * 0.082, 0.082 + 0.008 * Math.sin(i * 7), -0.045 + Math.cos(a) * 0.075], 0.034, d); } B.ball([0, 0.085, 0.165], 0.047, "#f0dcc4"); return B.done(); });
const NAN_EYE: EyeLook = { a: "#2c1c12", b: "#8a5a26", white: "#ece4d6" };
const browM = lazy(() => new THREE.MeshStandardMaterial({ color: "#d4d6dd", roughness: 0.9 }));

/* ================================================================== NAN, with arms that reach, glasses that move and a face that can soften */
const nanFrame = (t: number, at: V3, ry: number, s: number, o: { lean?: number; bow?: number; tip?: number; hum?: number; cross?: number }) => {
  const br = 1 + 0.010 * Math.sin(t * 2.4), sq = 1 / Math.sqrt(br), hm = clamp01(o.hum ?? 0), sway = 0.018 * Math.sin(t * 1.5) + 0.055 * hm * Math.sin(t * 4.2), dy = 0.055 * clamp01(o.tip ?? 0) + 0.012 * hm * Math.abs(Math.sin(t * 4.2));
  const e = new THREE.Euler(0.03 + 0.22 * (o.bow ?? 0) + 0.05 * (o.cross ?? 0), 0, sway - 0.3 * (o.lean ?? 0)), k = NK * s;
  const m = new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(k, k, k)).multiply(new THREE.Matrix4().compose(V(0, NY0 * br + dy, 0), new THREE.Quaternion().setFromEuler(e), V(sq, br, sq)));
  return { m, inv: m.clone().invert(), e, br, sq, dy, k };
};
const penG = lazy(() => { const B = new Build(), w = "#ece6da"; B.add(CYL(), w, [0, 0.080, 0], [0.0100, 0.092, 0.0100]); B.add(CYL(), "#c8202c", [0, 0.030, 0], [0.0104, 0.010, 0.0104]); B.add(new THREE.CylinderGeometry(1, 0.45, 1, 14), "#d8d2c6", [0, 0.018, 0], [0.0088, 0.020, 0.0088]); B.add(new THREE.CylinderGeometry(1, 0.55, 1, 10), "#23263a", [0, 0.004, 0], [0.0042, 0.009, 0.0042]); B.add(CYL(), "#c8202c", [0, 0.142, 0], [0.0118, 0.044, 0.0118]); B.ball([0, 0.163, 0], [0.0118, 0.006, 0.0118], "#c8202c"); B.add(CYL(), "#2b3350", [0, 0.085, 0], [0.0102, 0.012, 0.0102]); return B.done(); });
const PENK = 1.45; // Nan's marker is a fat one
const penM = lazy(() => dskin("#ffffff", { vc: true, r: 0.32, gloss: 0.6, rim: 0.2, fill: 0.1 }));
/** a hand round something: knuckles over the front, thumb across */
const fistG = lazy(() => { const B = new Build(), c = "#ece2d0"; B.ball([0, 0.03, 0], [0.080, 0.086, 0.074], c); [-0.048, -0.016, 0.016, 0.048].forEach((x, i) => B.ball([x, 0.070 - 0.006 * Math.abs(i - 1.5), 0.048], [0.024, 0.036, 0.034], c, [0.5, 0, 0])); B.ball([0.060, 0.028, 0.052], [0.030, 0.052, 0.030], c, [0.3, 0, 0.75]); B.add(CYL(), "#d9cdb6", [0, -0.055, 0], [0.066, 0.035, 0.066]); return B.done(); });
const nanGloveM = lazy(() => dskin("#ffffff", { vc: true, r: 0.9, sheen: "#ffffff", rim: 0.35, fill: 0.1 })), sockG = lazy(() => { const B = new Build(), a = C("#e9dcc6"), b = C("#8b4079"), h = C("#d2587e"); B.add(sculptUV(26, 16, (q) => V(q.x * (0.088 + 0.014 * q.z), q.y < 0 ? q.y * 0.050 : q.y * (0.085 - 0.028 * q.z), q.z * 0.165 + 0.05), (q) => (q.z > 0.62 || (q.z < -0.55 && q.y < 0.35) ? h : a)), a); for (let i = 0; i < 3; i++) B.add(new THREE.TorusGeometry(0.066, 0.017, 8, 22), i % 2 ? a : b, [0, 0.075 + i * 0.024, -0.030], 1, [Math.PI / 2, 0, 0]); return B.done(); });
/** the lens: glare, and (uR) the bright board reflected in it, with its lines of writing */
const lensRM = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uR: { value: 0 } }, vertexShader: "varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }", fragmentShader: `varying vec2 q; uniform float uR;
  float bx(vec2 p, vec2 b){ vec2 d=abs(p)-b; return 1.-smoothstep(-.03,.03,max(d.x,d.y)); }
  void main(){ float r=length(q), d=q.x*0.62+q.y*0.78; float a=smoothstep(0.40,0.46,d)*(1.0-smoothstep(0.62,0.68,d))+0.7*smoothstep(0.72,0.75,d)*(1.0-smoothstep(0.80,0.83,d)); a=a*0.30*(1.0-smoothstep(0.9,1.0,r))+0.12*smoothstep(0.7,1.0,r); vec3 c=vec3(.95,.97,1.);
  if(uR>.001){ vec2 p=q*(1.+.32*dot(q,q)); float b=bx(p-vec2(.02,.02),vec2(.62,.80)), ink=0.; ink=max(ink,(1.-smoothstep(.05,.13,abs(p.y-.50-.02*sin(p.x*31.)))) *(1.-smoothstep(.40,.50,abs(p.x)))*.55*(.7+.3*sin(p.x*47.)));
    float fr=bx(p-vec2(.02,.02),vec2(.68,.86)); vec3 bc=mix(vec3(.80,.55,.30),mix(vec3(.94,.95,.92),vec3(.30,.38,.55),ink),b); float ba=uR*max(fr*.10,b*.15)*(1.-smoothstep(.93,1.,r)); c=mix(c,bc,ba/max(.001,ba+a*(1.-ba))); a=ba+a*(1.-ba); }
  gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` });
export type NanLP = { t: number; at: V3; ry?: number; specs?: number; handR?: V3; handL?: V3; holdPen?: boolean | "L" | "R"; holdCloth?: React.ReactNode; clothIn?: "L" | "R"; mouth?: number; look?: N2; blink?: number; hum?: number; cross?: number; soft?: number; shock?: number; joy?: number; tears?: number; lean?: number; bow?: number; tiptoe?: number; lens?: React.ReactNode | THREE.Texture; reflect?: number; reflectNode?: React.ReactNode; socks?: boolean; s?: number; nod?: number; wink?: number; viaL?: V3; viaR?: V3; penAx?: V3; children?: React.ReactNode };
/** world point -> glove placement in her body's space; the glove sits a little behind the target so the target itself is touched */
const nanArm = (F: ReturnType<typeof nanFrame>, d: number, target: V3 | undefined, pen: boolean, t: number, via?: V3, pax?: V3) => {
  const sh: V3 = [d * 0.44, -0.03, 0.05];
  if (!target) return { d, sh, h: [d * 0.1, -0.35 + d * 0.012, 0.56 + d * 0.02] as V3, e: elbow(sh, [d * 0.1, -0.35, 0.56], [d * 0.34, -0.12, 0.08]), ax: V(0, 0, 0), tip: undefined };
  const T = V(...target).applyMatrix4(F.inv), S0 = V(...sh), dir = S0.clone().sub(T), L = dir.length(); dir.normalize();
  const ax = pen && pax ? V(...pax).transformDirection(F.inv) : pen ? dir.clone().multiplyScalar(0.55).add(V(d * 0.30, 0.55, 0)).normalize() : dir, u = 1 / F.k, h = T.clone().addScaledVector(ax, (pen ? 0.150 : 0.045) * u);
  const m = S0.clone().add(h).multiplyScalar(0.5).add(V(d * 0.16, -0.24, 0.02).multiplyScalar(clamp01(1.5 - L * 0.75))), el = Math.sqrt((m.x / 0.66) ** 2 + (m.y / 0.56) ** 2 + (m.z / 0.62) ** 2); if (el < 1) m.multiplyScalar(1 / Math.max(0.3, el));
  if (via) m.set(...via).applyMatrix4(F.inv);
  m.y += 0.006 * Math.sin(t * 3 + d); return { d, sh, h: [h.x, h.y, h.z] as V3, e: [2 * m.x - (sh[0] + h.x) / 2, 2 * m.y - (sh[1] + h.y) / 2, 2 * m.z - (sh[2] + h.z) / 2] as V3, ax, tip: T };
};
/** handR / handL are WORLD points; R = her +x side (screen right when she faces us), as for Pip. With holdPen the pen's tip is exactly on the target.
 *  wink closes her +x eye. viaL / viaR = world point an arm goes past (for hugs, close-ups). penAx = world direction from the tip of the pen to its cap.
 *  specs 0 = parked on her bun, 1 = on her nose. lens = something drawn in both lenses (radius 1, facing out). reflect = board + see-through snail in both */
export const NanL: React.FC<NanLP> = ({ t, at, ry = 0, specs = 0, handR, handL, holdPen, holdCloth, clothIn, mouth = 0, look = [0, 0], blink, hum = 0, cross = 0, soft = 0, shock = 0, joy = 0, tears = 0, lean, bow = 0, tiptoe = 0, lens, reflect = 0, reflectNode, socks, s = 1, nod = 0, wink = 0, viaL, viaR, penAx, children }) => {
  const lr = lean ?? (() => { const g = handR ?? handL; if (!g) return 0; const c = turn([g[0] - at[0], 0, g[2] - at[2]], -ry); return Math.max(-0.45, Math.min(0.45, c[0] * 0.6)); })();
  const F = nanFrame(t, at, ry, s, { lean: lr, bow, tip: tiptoe, hum, cross }), penSide = holdPen === "L" ? -1 : holdPen === "R" ? 1 : holdPen ? (handR || !handL ? 1 : -1) : 0, clothSide = holdCloth ? (clothIn === "L" ? -1 : clothIn === "R" ? 1 : handL && penSide !== -1 ? -1 : handR && penSide !== 1 ? 1 : -1) : 0;
  const H = [-1, 1].map((d) => nanArm(F, d, d > 0 ? handR : handL, penSide === d, t, d > 0 ? viaR : viaL, penAx)), un = F.m.clone(), Q = new THREE.Quaternion(); { const p = V(), c = V(); un.decompose(p, Q, c); Q.invert(); }
  const cr = clamp01(cross), so = clamp01(soft), sk = clamp01(shock), sp = specs, hm = clamp01(hum), bl = Math.max(blink ?? blinkAt(t, 2.2), 0), wet = Math.max(tears > 0 ? 0.9 : 0, so * 0.6), K = C("#33242c"), sl = C("#a65a9a");
  const sm = lerp(lerp(lerp(0.72 + 0.28 * joy, -0.55, cr), 0.36, so), 0.1, sk), th = lerp(1.27, 0, sp), hopR = 0.035 * Math.sin(Math.PI * clamp01(sp)), lm = useMemo(lensRM, []), mag = 1 + 0.10 * smooth((sp - 0.6) / 0.4);
  lm.uniforms.uR.value = clamp01(reflect); const tex = (lens as THREE.Texture | undefined)?.isTexture ? (lens as THREE.Texture) : undefined, node = tex ? undefined : (lens as React.ReactNode);
  return (
    <group position={at} rotation={[0, ry, 0]} scale={NK * s}>
      <Limbs list={[-1, 1].map((d) => ({ a: [d * 0.2, NY0 - 0.36 + F.dy, 0] as V3, m: [d * 0.215, 0.24 + F.dy * 0.6, 0.02] as V3, b: [d * 0.2, 0.09 + F.dy * 0.7, -0.01 * tiptoe] as V3, r: 0.05, c: C("#e9dcc6"), c1: C("#8b4079"), stripe: 7 }))} />
      {[-1, 1].map((d) => { const lift = hm * 0.3 * Math.max(0, Math.sin(t * 8.4)) * (d > 0 ? 1 : 0); return <group key={d} position={[d * 0.2, socks ? 0.052 : 0.075, 0.13]} rotation={[0.42 * clamp01(tiptoe) - lift, d * 0.2, 0]}><mesh geometry={socks ? sockG() : slipG()} material={socks ? nanGloveM() : clothM()} position={[0, 0, -0.12]} castShadow /></group>; })}
      <group position={[0, NY0 * F.br + F.dy, 0]} rotation={F.e} scale={[F.sq, F.br, F.sq]}>
        <mesh geometry={nanSkinG()} material={nanSkinM()} castShadow receiveShadow /><mesh geometry={nanHeadG()} material={clothM()} castShadow />
        <mesh geometry={shawlG().g} material={knitM()} castShadow receiveShadow /><mesh geometry={shawlG().trim} material={clothM()} />
        <group rotation={[0.06 * nod, 0, 0]}>
          {[-1, 1].map((d) => (
            <group key={d}>
              <group position={[d * 0.165, 0.085, 0.4]} rotation={[-0.03, d * 0.2, 0]} scale={[0.114 * mag, 0.122 * mag, 0.108]}><NEye t={t} side={d} look={look} blink={Math.max(bl, d > 0 ? wink : 0)} smile={clamp01(0.34 + joy * 0.62 + 0.25 * hm - so * 0.3 - sk - 0.2 * cr)} worry={so * 0.62 - 1.15 * cr} heavy={clamp01(0.13 + 0.10 * (1 - clamp01(sp)) + 0.22 * cr - 0.10 * so - sk * 0.4)} wet={wet} c={NAN_EYE} lid={nanLid()} lash={0.8} /></group>
              <mesh geometry={BAL()} material={browM()} position={[d * (0.172 - 0.026 * cr - 0.012 * so), 0.262 + 0.022 * joy + 0.030 * so + 0.05 * sk - 0.040 * cr, 0.462 + 0.014 * cr]} rotation={[-0.5, d * 0.3, d * (-0.1 - 0.42 * so + 0.56 * cr + 0.04 * joy)]} scale={[0.082, 0.021 + 0.004 * cr, 0.026]} />
            </group>
          ))}
          <group position={[0, 0.10 + hopR, 0.10]} rotation={[-th, 0, 0]}><group position={[0, -0.10 + 0.003 * Math.sin(t * 2.4), -0.10 + hopR]}>
            <mesh geometry={glassG()} material={glossM()} castShadow />
            {[-1, 1].map((d) => (
              <group key={d} position={[d * 0.175, 0.085, 0.538]} rotation={[-0.05, d * 0.2, 0]} scale={0.142}>
                <mesh geometry={DISC()} material={lm} renderOrder={2} />
                {tex && <mesh geometry={DISC()} position={[0, 0, 0.01]} renderOrder={3}><meshBasicMaterial map={tex} transparent opacity={clamp01(reflect || 1)} depthWrite={false} /></mesh>}
                {node}
                {reflect > 0.02 && <group position={[0.04, -0.94, 0.03]} scale={[1, 1, 0.05]}>{reflectNode ?? <SnailPip t={t} at={[0, 0, 0]} s={8.7 * (0.9 + 0.1 * reflect)} heading={-0.75} face={[0.15, 0.1, 1]} ghost={lerp(1, 0.72, clamp01(reflect))} tache={1} worry={0.8} sad={0.7} look={[0, 0.35]} open={0.05} blinks={false} />}</group>}
              </group>))}
          </group></group>
          {tears > 0 && tears < 1 && (() => { const x = 0.225 + 0.05 * tears, y = lerp(-0.035, -0.27, tears * tears); return <mesh geometry={DOT} material={tearDM()} position={[x, y, nz(x, y) + 0.012]} scale={[0.017, 0.024 + 0.008 * tears, 0.013]} renderOrder={1} />; })()}
          <NMouth at={[0, -0.142 + 0.012 * so]} w={lerp(0.085, 0.13, clamp01(sm)) * (1 - 0.18 * so - 0.25 * sk) + 0.012 * cr} open={Math.max(mouth, 0.45 * sk)} smile={sm} z={nz} r={0.0085} teeth tall={0.9 + 0.25 * sk} wob={0.032 * so * Math.sin(t * 11) + 0.025 * hm * Math.sin(t * 8.4)} />
        </group>
        <Limbs list={H.map((a) => ({ a: a.sh, m: a.e, b: a.h, r: 0.060, r1: 0.050, c: sl, c1: K }))} seg={18} />
        {H.map((a) => { const f: V3 = [a.h[0] - lerp(a.sh[0], a.e[0], 0.8), a.h[1] - lerp(a.sh[1], a.e[1], 0.8), a.h[2] - lerp(a.sh[2], a.e[2], 0.8)], hold = penSide === a.d || clothSide === a.d, u = 1 / F.k; return (
          <group key={a.d}><group position={a.h} quaternion={along(f)} scale={[a.d > 0 ? -1 : 1, 1, 1]}><mesh geometry={hold ? fistG() : gloveG()} material={nanGloveM()} position={[0, -0.03, 0]} scale={1.06} castShadow /></group>
            {penSide === a.d && <group position={a.tip ?? V(a.h[0], a.h[1] - 0.05, a.h[2] + 0.02)} quaternion={a.tip ? along([a.ax.x, a.ax.y, a.ax.z]) : along([0.3 * a.d, 0.9, 0.35])} scale={u * PENK}><mesh geometry={penG()} material={penM()} castShadow /></group>}
            {clothSide === a.d && <group position={a.tip ?? a.h} quaternion={Q} scale={u}>{holdCloth}</group>}</group>); })}
        {children}
      </group>
    </group>
  );
};
/** a point on Nan in the world: "lens" = between her lenses, "face", or "chest" */
export const nanAt = (at: V3, ry = 0, s = 1, what: "lens" | "face" | "chest" = "face"): V3 => place(what === "lens" ? [0, NY0 + 0.085, 0.54] : what === "chest" ? [0, NY0 - 0.3, 0.5] : [0, NY0 + 0.02, 0.5], at, ry, NK * s);
/** what she writes with, alone: tip at the origin, standing along +y, 0.17 m */
export const NanPen: React.FC<{ at: V3; rot?: V3; s?: number }> = ({ at, rot = [0, 0, 0], s = 1 }) => <mesh geometry={penG()} material={penM()} position={at} rotation={rot} scale={s} castShadow />;

/* ================================================================== THE GIANT GLOVE. 1 unit = the radius of a fingertip; origin = the tip of the pen */
const WEAVE = lazy(() => canvasT(256, 256, (g) => { g.fillStyle = "#4a4a4a"; g.fillRect(0, 0, 256, 256); const n = 16, q = 256 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = (i + j) % 2, x = (i + 0.5) * q, y = (j + 0.5) * q, r = g.createRadialGradient(x, y, 0, x, y, q * 0.75); r.addColorStop(0, "#ffffff"); r.addColorStop(0.6, "#c4c4c4"); r.addColorStop(1, "#5a5a5a"); g.fillStyle = r; g.beginPath(); g.ellipse(x, y, v ? q * 0.72 : q * 0.42, v ? q * 0.42 : q * 0.72, 0, 0, TAU); g.fill(); } for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(255,255,255,${0.10 + 0.2 * hash(i)})`; g.lineWidth = 0.8; const x = 256 * hash(i * 3), y = 256 * hash(i * 7), a = TAU * hash(i * 11); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 9 * Math.cos(a), y + 9 * Math.sin(a), x + 14 * Math.cos(a + 0.8), y + 14 * Math.sin(a + 0.8)); g.stroke(); } }));
const giantM = lazy(() => { const w = WEAVE(); return dskin("#ffffff", { vc: true, r: 0.94, bump: w, bumpK: 5, map: canvasT(64, 64, (g) => { for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) { const v = Math.floor(222 + 33 * hash(i * 64 + j)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i, j, 1, 1); } }, 1, 1, true), sheen: "#ffffff", rim: 0.4, rimC: "#ffe8c4", fill: 0.10 }); });
const threadM = lazy(() => dskin("#b9a88c", { r: 0.8, rim: 0.2, fill: 0.08 })), hoseDM = lazy(() => dskin("#2b2026", { r: 0.5, gloss: 0.35, rim: 0.5 }));
/* one clear pointing finger along the pen, a short thumb pressed flat against it, two curled fingers, the back of the hand, a ribbed cuff. The hand runs up +y; `rot` slants it */
const GAX = V(-0.02, 1, 0.42).normalize(), GCUFF: V3 = [-0.25, 10.55, 1.35];
const giantG = lazy(() => {
  const B = new Build(), St = new Build(), c = "#ece4d4", dk = "#d6c9b0", uvs: number[] = [], W = (g: THREE.BufferGeometry, a: number, b: number) => { const U = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * a, U.getY(i) * b); return g; };
  const put = (g: THREE.BufferGeometry, p: V3 = [0, 0, 0], s: V3 = [1, 1, 1], r: V3 = [0, 0, 0], col = c) => { const U = g.attributes.uv; for (let i = 0; i < U.count; i++) uvs.push(U.getX(i), U.getY(i)); B.add(g, col, p, s, r); };
  const finger = (pts: V3[], rs: number[]) => { const rr = spl(rs.map((_, i) => i / (rs.length - 1)), rs), len = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, "centripetal").getLength(); put(W(sweep(pts, rr, 44, 34), len * 1.5, 9)); };
  finger([[0.02, 1.72, 0.66], [-0.10, 2.95, 1.22], [-0.32, 4.35, 1.62], [-0.20, 6.0, 1.45]], [0.80, 0.98, 1.05, 1.30]);
  finger([[0.98, 2.45, 1.00], [1.42, 3.45, 1.40], [1.50, 4.75, 1.42], [0.85, 6.4, 1.30]], [0.76, 1.00, 1.20, 1.45]);
  finger([[-1.25, 6.3, 1.75], [-2.02, 5.15, 2.25], [-2.08, 4.05, 1.80], [-1.55, 3.95, 0.80]], [1.15, 1.10, 1.02, 0.90]);
  finger([[-2.35, 6.7, 1.60], [-3.35, 5.75, 2.05], [-3.45, 4.75, 1.62], [-2.95, 4.60, 0.70]], [1.10, 1.02, 0.96, 0.86]);
  put(W(new THREE.SphereGeometry(1, 56, 40), 16, 11), [-0.72, 7.1, 1.35], [2.62, 2.10, 1.80], [0.05, 0, 0.10]); put(W(new THREE.SphereGeometry(1, 40, 28), 13, 9), [-0.35, 8.8, 1.35], [1.85, 1.5, 1.5]);
  const cuff = new THREE.CylinderGeometry(1, 1, 1, 160, 8), P = cuff.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), q = Math.hypot(x, z); if (q < 0.5) continue; const a = Math.atan2(z, x), k = (1 + 0.055 * Math.cos(a * 26)) * (1 + 0.07 * Math.cos(P.getY(i) * 5)); P.setX(i, x * k); P.setZ(i, z * k); } cuff.computeVertexNormals();
  put(W(cuff, 14, 2), [-0.28, 10.05, 1.35], [2.02, 1.35, 1.72], [0, 0, 0], dk); for (const [y, r] of [[9.32, 0.20], [10.78, 0.24]]) put(W(new THREE.TorusGeometry(1, r / 2, 16, 60), 14, 2), [-0.28, y, 1.35], [2.02, 1.72, 1.5], [Math.PI / 2, 0, 0]);
  for (const x of [-1.75, -0.72, 0.30]) St.tube([[x, 6.55, 2.98 - 0.10 * Math.abs(x + 0.7)], [x * 0.94, 7.35, 3.18 - 0.14 * Math.abs(x + 0.7)], [x * 0.88, 8.05, 2.98 - 0.14 * Math.abs(x + 0.7)]], (u) => 0.085 * Math.sin(Math.PI * Math.min(0.96, 0.1 + u * 0.85)), "#fff", 9, 16);
  const g = B.done(); g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); return { g, st: St.done() };
});
/** the pad of the pointing finger, relative to `at` (add it to know where he touches) */
export const giantPad = (rot: V3, s: number): V3 => { const p = V(0.02, 1.72, 0.66).multiplyScalar(s).applyEuler(new THREE.Euler(...rot)); return [p.x, p.y, p.z]; };
/** Pip's own finger, the size of a bus. `at` = tip of the pen (world); s = radius of a fingertip in metres. The hand rises from there along +y, back of the hand to us (+z);
 *  slant it with rot (rot[2] -0.6 = it comes in from the top right). arm = world points the sleeve goes on to. pen = its size (1 = 0.17 m) or false */
export const GiantHand: React.FC<{ t: number; at: V3; rot?: V3; s?: number; pen?: number | boolean; arm?: V3[] }> = ({ t, at, rot = [0, 0, 0], s = 0.165, pen = 1.7, arm }) => {
  const g = giantG(), ps = pen === false ? 0 : pen === true ? 1 : pen, inv = new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(s, s, s)).invert(), far: V3[] = arm ? arm.map((p) => { const q = V(...p).applyMatrix4(inv); return [q.x, q.y, q.z]; }) : [[-0.1, 16, 1.3], [0.2, 30, 1.2]];
  return (
    <group position={at} rotation={[rot[0] + 0.004 * Math.sin(t * 2.1), rot[1], rot[2] + 0.005 * Math.sin(t * 1.7)]}>
      {ps > 0 && <group quaternion={along([GAX.x + 0.16, GAX.y, GAX.z])} scale={ps}><mesh geometry={penG()} material={penM()} castShadow /></group>}
      <group scale={s}><mesh geometry={g.g} material={giantM()} castShadow receiveShadow /><mesh geometry={g.st} material={threadM()} /><Sweep pts={[[GCUFF[0], 10.2, GCUFF[2]], [GCUFF[0], 12.0, GCUFF[2]], ...far]} r={1.42} m={hoseDM()} seg={30} n={28} /></group>
    </group>
  );
};

/* ================================================================== THE KITTEN. 1 unit = 0.22 m = top of the head */
export const KITTEN_H = 0.22;
/** short soft hair as thin blades that share the skin's normals, so it shades like velvet and not like straw */
const furG = (B: Build, n: number, S: (d: THREE.Vector3) => THREE.Vector3, len: (d: THREE.Vector3) => number, flow: V3, col: (p: THREE.Vector3, d: THREE.Vector3) => THREE.Color, w = 0.011, seed = 1) => {
  const fl = V(...flow);
  for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + seed, r = Math.sqrt(1 - y * y), d = V(Math.cos(a) * r, y, Math.sin(a) * r), L = len(d) * (0.7 + 0.6 * hash(i * 1.7 + seed)); if (L < 0.004) continue;
    const p = S(d), e = 0.02, t1 = V(-d.z, 0, d.x).normalize(), t2 = d.clone().cross(t1), n1 = S(d.clone().addScaledVector(t1, e).normalize()).sub(p), n2 = S(d.clone().addScaledVector(t2, e).normalize()).sub(p), N = n1.cross(n2).normalize(); if (N.dot(d) < 0) N.negate();
    const dir = fl.clone().addScaledVector(N, -fl.dot(N)).add(V(hash(i * 3.1) - 0.5, hash(i * 5.3) - 0.5, hash(i * 7.7) - 0.5).multiplyScalar(0.55)).normalize().addScaledVector(N, 0.75).normalize(), sd = dir.clone().cross(N).normalize().multiplyScalar(w * (0.7 + 0.6 * hash(i * 9.1))), c = col(p, d).clone().multiplyScalar(0.92 + 0.2 * hash(i * 2.3)), b = p.clone().addScaledVector(N, -0.012), m = b.clone().addScaledVector(dir, L * 0.6), q = b.clone().addScaledVector(dir, L).addScaledVector(fl, L * 0.18), c2 = c.clone().lerp(WHITEC, 0.10);
    const o = B.v(b.x + sd.x, b.y + sd.y, b.z + sd.z, N.x, N.y, N.z, c); B.v(b.x - sd.x, b.y - sd.y, b.z - sd.z, N.x, N.y, N.z, c); B.v(m.x + sd.x * 0.75, m.y + sd.y * 0.75, m.z + sd.z * 0.75, N.x, N.y, N.z, c); B.v(m.x - sd.x * 0.75, m.y - sd.y * 0.75, m.z - sd.z * 0.75, N.x, N.y, N.z, c); B.v(q.x, q.y, q.z, N.x, N.y, N.z, c2); B.I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
};
const KG = C("#77717f"), KD = C("#3f3a48"), KW = C("#f0e6d6"), KP = C("#f2a39a");
const kHeadS = (d: THREE.Vector3) => { const p = ell(d, [0.335, 0.285, 0.285]); p.x *= 1 + 0.10 * Math.exp(-(((d.y + 0.28) / 0.35) ** 2)); if (d.z > 0) p.z -= 0.035 * Math.max(0, d.y) * d.z; return p; };
const kHeadC = (p: THREE.Vector3, d: THREE.Vector3) => { const x = Math.abs(p.x), st = d.y > 0.2 && x < 0.17 ? smooth((Math.sin(x * 62 + 1.6) - 0.1) / 0.5) * smooth((d.y - 0.25) / 0.3) : x > 0.2 && d.z < 0.75 ? smooth((Math.sin(p.y * 46 + p.z * 8) - 0.35) / 0.4) : 0, c = mix3(KG, KD, st * 0.85), wh = d.z > 0 ? 1 - smooth((Math.hypot(p.x / 0.20, (p.y + 0.13) / 0.135) - 0.8) / 0.3) : 0, bl = d.z > 0.2 ? 1 - smooth((x / 0.030 - 0.6) / 0.8) : 0; return mix3(c, KW, Math.max(wh, p.y > -0.05 && p.y < 0.19 ? bl : 0, d.y < -0.55 ? 0.9 : 0)); };
const kBodyS = (d: THREE.Vector3) => { const y = d.y, p = ell(d, [0.215 * (1 + 0.16 * Math.max(0, -y)), 0.265, 0.20 * (1 + 0.22 * Math.max(0, -y))]); if (y > 0) p.z += 0.03 * y; return p; };
const kBodyC = (p: THREE.Vector3, d: THREE.Vector3) => { const st = d.z < 0.35 ? smooth((Math.sin(p.y * 44 + Math.abs(p.x) * 12) - 0.2) / 0.4) : 0, wh = d.z > 0 ? 1 - smooth((Math.abs(p.x) / (0.115 + 0.05 * d.y) - 0.75) / 0.35) : 0; return mix3(mix3(KG, KD, st * 0.8), KW, wh); };
const kHeadG = lazy(() => { const B = new Build(); B.add(sculptUV(40, 28, (d) => kHeadS(d).multiplyScalar(0.985), (d, p) => kHeadC(p, d)), "#fff");
  const eye = (d: THREE.Vector3) => { const p = kHeadS(d); return d.z > 0 && Math.hypot((Math.abs(p.x) - 0.142) / 0.125, (p.y - 0.028) / 0.135) < 1 ? 0 : Math.hypot(p.x / 0.075, (p.y + 0.10) / 0.055) < 1 && d.z > 0 ? 0.012 : 1; };
  furG(B, 3600, kHeadS, (d) => { const q = eye(d); return q === 0 ? 0 : q < 1 ? q : 0.038 + 0.075 * smooth((Math.abs(d.x) - 0.62) / 0.3) * smooth((0.35 - d.y) / 0.3) + 0.03 * smooth((d.y - 0.75) / 0.2); }, [0, -0.55, -0.55], kHeadC, 0.0115, 3);
  for (const s of [-1, 1]) B.add(sculptUV(18, 12, (d) => V(d.x * 0.066, d.y * 0.050, d.z * 0.05), () => KW), "#fff", [s * 0.048, -0.108, 0.255]);
  B.add(sculptUV(14, 10, (d) => V(d.x * 0.034 * (1 + 0.35 * d.y), d.y * 0.023, d.z * 0.020), () => C("#e8837c")), "#fff", [0, -0.063, 0.297]); return B.done(); });
const kBodyG = lazy(() => { const B = new Build(); B.add(sculptUV(34, 26, (d) => kBodyS(d).multiplyScalar(0.985), (d, p) => kBodyC(p, d)), "#fff"); furG(B, 2600, kBodyS, (d) => 0.045 + 0.05 * smooth((d.z - 0.35) / 0.4) * smooth((d.y + 0.1) / 0.6), [0, -1, 0.05], kBodyC, 0.013, 7); for (const s of [-1, 1]) { const f = (d: THREE.Vector3) => ell(d, [0.095, 0.135, 0.155]); const g = new Build(); furG(g, 420, f, () => 0.036, [0, -1, 0.1], (p) => mix3(KG, KD, smooth((Math.sin(p.y * 60) - 0.2) / 0.4) * 0.8), 0.012, 9); g.add(sculptUV(18, 14, (d) => f(d).multiplyScalar(0.97), () => KG), "#fff"); B.add(g.done(), "#fff", [s * 0.165, -0.145, 0.03]); B.ball([s * 0.165, -0.245, 0.165], [0.062, 0.034, 0.078], KW); } return B.done(); });
const kLegG = lazy(() => { const B = new Build(), f = (d: THREE.Vector3) => ell(d, [0.062, 0.150, 0.062]); B.add(sculptUV(18, 14, (d) => f(d).multiplyScalar(0.96), (d) => mix3(KW, KG, smooth((d.y - 0.1) / 0.5))), "#fff", [0, -0.11, 0]); const g = new Build(); furG(g, 420, f, () => 0.032, [0, -1, 0], (_, d) => mix3(KW, KG, smooth((d.y - 0.1) / 0.5)), 0.010, 5); B.add(g.done(), "#fff", [0, -0.11, 0]); B.add(sculptUV(20, 12, (d) => V(d.x * 0.070, d.y * 0.046, d.z * 0.078), () => KW), "#fff", [0, -0.245, 0.022]); for (const x of [-1, 0, 1]) B.ball([x * 0.038, -0.252, 0.082 - 0.012 * Math.abs(x)], [0.024, 0.026, 0.024], KW); B.ball([0, -0.284, 0.02], [0.026, 0.008, 0.022], KP); for (const x of [-1, 0, 1]) B.ball([x * 0.036, -0.274, 0.078], [0.012, 0.006, 0.012], KP); return B.done(); });
const kEarG = lazy(() => { const B = new Build(); B.sheet(14, 10, (u, v) => { const x = u * 2 - 1, w = 0.125 * (1 - v ** 1.5) + 0.004; return [x * w, v * 0.25, -0.055 * (1 - x * x) * (1 - v * 0.7) + 0.018]; }, (u, v) => mix3(KP, KG, smooth((Math.max(Math.abs(u * 2 - 1), v) - 0.66) / 0.2))); B.sheet(14, 10, (u, v) => { const x = 1 - u * 2, w = 0.130 * (1 - v ** 1.5) + 0.006; return [x * w, v * 0.256 - 0.002, -0.062 * (1 - x * x) * (1 - v * 0.7) + 0.008]; }, () => KG); for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, q = hash(i * 3); B.tube([[s * 0.085 * (1 - q * 0.5), 0.015 + 0.05 * q, 0.01], [s * 0.045 * (1 - q), 0.06 + 0.06 * q, 0.030], [s * 0.02 * (1 - q), 0.11 + 0.07 * q, 0.026]], (u) => 0.006 * (1 - u * 0.9), KW, 4, 4); } return B.done(); });
const furM = lazy(() => dskin("#ffffff", { vc: true, soft: true, r: 0.92, sheen: "#fff0dc", rim: 0.55, rimC: "#ffe2b8", fill: 0.13, side: THREE.DoubleSide })), whiskM = lazy(() => new THREE.MeshStandardMaterial({ color: "#e9e2d8", roughness: 0.5, emissive: "#e9e2d8", emissiveIntensity: 0.15 })), kLid = lazy(() => dskin("#7d7882", { r: 0.85, rim: 0.2, fill: 0.10 })), kLip = lazy(() => dskin("#5c4048", { r: 0.6, rim: 0.05 })), kIn = lazy(() => mouthIn(2));
const whiskG = lazy(() => { const B = new Build(); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = -0.095 - i * 0.012, a = 0.18 - i * 0.14; B.tube([[s * 0.085, y, 0.285], [s * 0.22, y + a * 0.20, 0.300], [s * 0.37, y + a * 0.30 - 0.03, 0.255]], (u) => 0.0032 * (1 - u * 0.8), "#efe8de", 4, 8); } return B.done(); });
const kproj = (x: number, y: number) => 0.286 - 2.2 * x * x - 0.9 * (y + 0.13) ** 2;
/** sits and looks up at you. open = mew, paw 0..1 lifts a front paw (its right on screen), ears droop with `sad`, tail curls by itself */
export const Kitten: React.FC<{ t: number; at: V3; ry?: number; look?: N2; open?: number; blink?: number; paw?: number; sad?: number; tilt?: number; s?: number; squash?: number; wide?: number }> = ({ t, at, ry = 0, look = [0, 0.1], open = 0, blink = 0, paw = 0, sad = 0, tilt = 0, s = 1, squash = 1, wide = 0 }) => {
  const br = Math.sin(t * 3.4), sq = squash * (1 + 0.012 * br + 0.03 * open), bl = Math.max(blink, autoBlink(t, 5)), pk = clamp01(paw), hy = look[0] * 0.35, hx = -look[1] * 0.28 - 0.22 * open, tw = 0.5 + 0.5 * wobble(t, 1.1, 3), ear = (d: number) => 0.10 * Math.max(0, wobble(t, 1.7, d + 11)) + 0.55 * sad + 0.25 * open;
  const tail: V3[] = [[0.06, 0.07, -0.20], [0.26, 0.06, -0.20], [0.38, 0.055, 0.02], [0.32, 0.06, 0.22], [0.16 + 0.03 * tw, 0.065 + 0.05 * tw, 0.33], [0.05 + 0.06 * tw, 0.075 + 0.10 * tw, 0.35]];
  return (
    <group position={at} rotation={[0, ry, 0]} scale={KITTEN_H * s}>
      <group scale={[1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)]}>
        <Sweep pts={tail} r={[0.050, 0.046, 0.012]} m={kTail()} seg={34} n={14} />
        <mesh geometry={kBodyG()} material={furM()} position={[0, 0.285, 0]} castShadow />
        {[-1, 1].map((d) => { const l = d > 0 ? pk : 0; return <group key={d} position={[d * 0.078, 0.290, 0.150 + 0.02 * l]} rotation={[-1.75 * l + 0.25 * l * Math.sin(t * 9), 0, d * (0.02 + 0.22 * l)]}><mesh geometry={kLegG()} material={furM()} castShadow /></group>; })}
        <group position={[0, 0.565 + 0.006 * br, 0.055]} rotation={[hx, hy, tilt + 0.03 * wobble(t, 0.9, 2)]}>
          <group position={[0, 0.155, 0]} scale={1.08}>
            <mesh geometry={kHeadG()} material={furM()} castShadow /><mesh geometry={whiskG()} material={whiskM()} rotation={[0.06 * wobble(t, 2, 5), 0, 0]} />
            {[-1, 1].map((d) => <group key={d}><mesh geometry={kEarG()} material={furM()} position={[d * 0.185, 0.175, -0.01]} rotation={[-0.10 + 0.2 * open, d * (0.25 + 0.5 * ear(d)), -d * (0.36 + 0.9 * ear(d))]} castShadow />
              <DEye at={[d * 0.142, 0.028, 0.192]} r={0.112 + 0.006 * wide} side={d} yaw={0.26} look={look} blink={Math.max(bl, 0.12 * open)} squint={0.45 * open} lid={kLid()} lash={lashM()} iris={["#0f4a48", "#5fd0b0"]} pup={1.32 + 0.12 * wide} ir={0.92} tall={1.10} wide={0.4 + 0.5 * wide} sad={0.28 + 0.5 * sad} wet={0.45 + 0.4 * sad} /></group>)}
            <GMouth proj={kproj} y={-0.128} w={lerp(0.052, 0.062, open)} h={0.115} open={open} smile={lerp(0.85, 0.1, open)} round={0.45 * open} lip={kLip()} lipR={0.0052} inside={kIn()} />
          </group>
        </group>
      </group>
    </group>
  );
};
const kTail = lazy(() => dskin("#ffffff", { r: 0.92, sheen: "#fff0dc", rim: 0.5, rimC: "#ffe2b8", fill: 0.13, paint: `{ float st = smoothstep(.1,.4,sin(vU2.x*52.)); vec3 c = mix(${lin("#77717f")},${lin("#3f3a48")},st*.8); c = mix(c,${lin("#3f3a48")},smoothstep(.90,.93,vU2.x)); diffuseColor.rgb = c*(.92+.10*sin(vU2.y*110.)*sin(vU2.x*330.)); }` }));

/* ================================================================== LEMON, still in his shoes */
const LSQ = 1.24, LHAND = 1.10, LFOOT = -1.18, MIDY = 0.98 * PS * LSQ, REACH = LHAND * PS * LSQ, LEGR = -LFOOT * PS * LSQ;
const trainerG = lazy(() => { const B = new Build(), r = C("#2f74d8"), w = "#e9e2d2"; B.add(sculptUV(28, 18, (d) => V(d.x * 0.112 * (1 + 0.12 * d.z), d.y < 0 ? d.y * 0.05 : d.y * (0.115 - 0.055 * d.z), d.z * 0.185), (d) => mix3(r, C("#1d4fa6"), smooth(-d.y))), r); B.add(sculptUV(28, 10, (d) => V(d.x * 0.122, d.y * 0.030, d.z * 0.198), () => C(w)), w, [0, -0.050, 0]); B.ball([0, 0.004, 0.150], [0.078, 0.042, 0.052], w); B.add(new THREE.TorusGeometry(0.060, 0.022, 10, 24), "#1d4fa6", [0, 0.108, -0.075], [1, 1.15, 1], [Math.PI / 2 - 0.15, 0, 0]); for (let i = 0; i < 4; i++) B.tube([[-0.055, 0.105 - i * 0.017, 0.000 + i * 0.034], [0, 0.122 - i * 0.017, 0.006 + i * 0.034], [0.055, 0.105 - i * 0.017, 0.000 + i * 0.034]], 0.0085, w, 6); for (const s of [-1, 1]) { B.tube([[s * 0.112, -0.005, -0.06], [s * 0.116, 0.045, 0.0], [s * 0.104, 0.005, 0.06]], 0.010, w, 6); B.tube([[0, 0.125, 0.0], [s * 0.05, 0.150, 0.02], [s * 0.085, 0.120, 0.035], [s * 0.03, 0.118, 0.01]], 0.007, w, 6); } return B.done(); });
const lemonQ = (ry: number, roll: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, roll, 0)));
/** the two points on the door-frame edge his gloves are clamped to (world), [-x hand, +x hand] in his own left/right */
export const lemonGrips = (at: V3, ry = 0, roll = 0, s = 1): [V3, V3] => [-1, 1].map((d) => { const p = V(d * 0.21 * PS * s, 0, 0).applyQuaternion(lemonQ(ry, roll)); return [at[0] + p.x, at[1] + p.y, at[2] + p.z] as V3; }) as [V3, V3];
/** where his trainers are when he is clamped at `at` (1.95 m further along the pull) */
export const lemonShoes = (at: V3, ry = 0, s = 1): V3 => place([0, 0, REACH + LEGR], at, ry, s);
/** door (default): `at` = between his gloves on the frame edge; the shoes pull him along +z turned by ry; he lies flat in the air, face up (roll turns him about his own length, ~0.7 = towards a camera at his +x).
 *  fly: `at` = the shoes; he trails behind them, arms flapping. tug = how hard they pull right now */
export const LemonDragged: React.FC<{ t: number; at: V3; ry?: number; tug?: number; roll?: number; fly?: boolean; pitch?: number; open?: number; look?: N2; s?: number }> = ({ t, at, ry = 0, tug = 1, roll = 0, fly = false, pitch = 0, open, look, s = 1 }) => {
  const k = clamp01(tug), shake = 0.010 * k * Math.sin(t * 47), jerk = k * Math.max(0, Math.sin(t * 9.4)) ** 3, flap = Math.sin(t * 13), st = 1 + 0.05 * jerk, sag = 0.05 * (1 - k) + 0.02 * Math.sin(t * 4.1);
  const hand = (d: number): [number, number, number, number] => fly ? [d * (0.42 + 0.16 * Math.sin(t * 13 + d)), 0.92 + 0.12 * Math.sin(t * 17 + d * 2), 0.14 + 0.22 * Math.sin(t * 11 + d * 1.3), 1] : [d * 0.21, LHAND + (1 - 1 / st) * 0, -0.02 - sag, 1];
  const foot = (d: number) => { const a = t * 21 + (d > 0 ? 0 : Math.PI), y = LFOOT - 0.055 * k * Math.max(0, Math.sin(a)) - 0.04 * jerk; return { p: [d * 0.17 + 0.01 * Math.sin(a * 1.3), y, 0.03 + 0.045 * Math.cos(a) * k] as V3, rx: Math.PI / 2 + 0.22 * Math.cos(a) * k, rz: 0.06 * Math.sin(a * 0.7) * d }; };
  const cry = open ?? 0.80 + 0.20 * Math.abs(Math.sin(t * 7.1)), org = fly ? -MIDY - LFOOT * PS * LSQ + 0.05 : -(MIDY + REACH);
  return (
    <group position={at} quaternion={lemonQ(ry, roll)} scale={s}><group rotation={[pitch, 0, shake]}><group position={[0, org, 0]}>
      <Hero t={t} color="#ffd23f" b={{ p: [0, 0, 0], sq: LSQ }} pose={{ socks: true, blinks: false, open: cry, round: 0.25, smile: -0.35, wide: 0.9, worry: 1, sad: 0.15, brow: 0.6, pup: 0.62, look: look ?? [0.10 * flap, -0.55], wet: 0.6, tear: fr(t * 1.4), wind: 1, leafZ: 0.7, leaf: 0.5, handL: hand(-1), handR: hand(1), footL: [...foot(-1).p, 1], footR: [...foot(1).p, 1] }}
        hat={<>{[-1, 1].map((d) => { const f = foot(d); return <group key={d} position={[f.p[0], f.p[1] - 0.085, f.p[2] + 0.055]} rotation={[f.rx, 0, f.rz]} scale={[1.12, 1.12, 1.12]}><mesh geometry={trainerG()} material={shoeGM()} castShadow /></group>; })}</>} />
    </group></group></group>
  );
};
const shoeGM = lazy(() => dskin("#ffffff", { vc: true, r: 0.42, gloss: 0.5, rim: 0.35, fill: 0.1 }));
/** one of Lemon's trainers on its own, sole at about y = 0, toe along +z */
export const Trainer: React.FC<{ at: V3; rot?: V3; s?: number }> = ({ at, rot = [0, 0, 0], s = 1 }) => <group position={at} rotation={rot} scale={PS * 1.12 * s}><mesh geometry={trainerG()} material={shoeGM()} castShadow /></group>;
