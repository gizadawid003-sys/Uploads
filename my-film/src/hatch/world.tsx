/* The hatch story's sets: his roof, the crooked street (dry or flooded), his bedroom with a roof that lifts off, the sky above
 * the clouds, and the blanket. Metres, +z to the camera. Everything is a pure function of its props. */
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { RoomLight } from "../kit/fx";
import { BALL, BOX, CYL, rbox, std } from "../kit/room";
import { Fog, Sun } from "../core/rig";
import { Clouds, Pf } from "../float/world";
import { Mist, Wisp } from "../cloud/world";

/* ---------------- small tools ---------------- */
const lazy = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, rep?: [number, number]) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
};
const C = (c: string, k = 1) => new THREE.Color(c).multiplyScalar(k);
const mixC = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k));
const star5 = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, rot = 0) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2 + rot, q = i % 2 ? r * 0.48 : r; x.lineTo(cx + q * Math.cos(a), cy + q * Math.sin(a)); } x.closePath(); x.fill(); };
const NZ = `float h21(vec2 p){ p=fract(p*vec2(0.1031,0.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5; } return s; }
float fb2(vec2 p){ return vn(p)*0.65+vn(p*2.1+3.7)*0.35; }`;
const OUTC = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
/** many copies of one shape, placed by a function */
type Put = { p: V3; r?: V3; s: number | V3; c?: THREE.Color };
const Many: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; list: Put[]; max?: number; shadow?: boolean; tint?: boolean; order?: number }> = ({ g, m, list, max, shadow = true, tint, order }) => {
  const n = max ?? list.length, ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), I = ref.current!;
    for (let i = 0; i < n; i++) {
      const q = list[i];
      if (!q) { o.scale.setScalar(0); o.position.set(0, -99, 0); } else { o.position.set(...q.p); o.rotation.set(...(q.r ?? [0, 0, 0])); if (typeof q.s === "number") o.scale.setScalar(q.s); else o.scale.set(...q.s); if (tint && q.c) I.setColorAt(i, q.c); }
      o.updateMatrix(); I.setMatrixAt(i, o.matrix);
    }
    I.instanceMatrix.needsUpdate = true; if (I.instanceColor) I.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[g, m, n]} frustumCulled={false} castShadow={shadow} receiveShadow={shadow} renderOrder={order} />;
};
/** soft round glows, all in one draw */
type Gl = { p: V3; s: number; c: string; k: number };
const Glows: React.FC<{ list: Gl[]; max?: number }> = ({ list, max = 64 }) => {
  const { g, m } = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(2, 2);
    g.index = p.index; g.setAttribute("position", p.attributes.position);
    g.setAttribute("aP", new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4)); g.setAttribute("aC", new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 aP; attribute vec3 aC; varying vec2 vU; varying vec3 vC; void main(){ vU=position.xy; vC=aC; vec4 v=modelViewMatrix*vec4(aP.xyz,1.0); v.xy+=position.xy*aP.w; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `varying vec2 vU; varying vec3 vC; void main(){ float d=length(vU); if(d>1.0) discard; float a=pow(1.0-d,2.2)*0.75+0.5*exp(-d*d*26.0); gl_FragColor=vec4(vC*a*(1.0-d),1.0); ${OUTC} }`,
    });
    return { g, m };
  }, [max]);
  useLayoutEffect(() => {
    const a = g.attributes.aP as THREE.InstancedBufferAttribute, b = g.attributes.aC as THREE.InstancedBufferAttribute, n = Math.min(max, list.length);
    for (let i = 0; i < n; i++) { const q = list[i], c = C(q.c, q.k); a.setXYZW(i, q.p[0], q.p[1], q.p[2], q.s); b.setXYZ(i, c.r, c.g, c.b); }
    g.instanceCount = n; a.needsUpdate = true; b.needsUpdate = true;
  });
  return <mesh geometry={g} material={m} frustumCulled={false} renderOrder={14} />;
};

/* ---------------- the sky: always behind everything, whatever the camera's far plane is ---------------- */
type SkyP = { t: number; top: string; mid: string; hor: string; dip?: number; halo?: V3; haloK?: number; haloC?: string; milky?: number; stars?: number };
const SKY = `uniform vec3 top,mid,hor,haloC,hd; uniform float dip,haloK,milky,st,t;
vec3 grad(vec3 d){ float e=d.y-dip; vec3 c=mix(hor,mid,smoothstep(-0.02,0.24,e)); c=mix(c,top,smoothstep(0.12,0.62,e)); float m=max(dot(d,hd),0.0); return c+haloC*haloK*(pow(m,5.0)*0.16+pow(m,22.0)*0.34); }
float star(vec3 d,float S,float th,float r){ vec3 p=d*S,i=floor(p),f=fract(p)-0.5; float a=h21(i.xy+i.z*17.3),b=h21(i.yz+i.x*9.7+4.0),c=h21(i.zx+i.y*13.1+8.0); if(a>th) return 0.0; vec3 o=(vec3(b,c,fract(a*91.0))-0.5)*0.62; float q=length(f-o); float br=0.35+0.65*fract(b*37.0); return br*smoothstep(r,r*0.25,q)*(0.8+0.2*sin(t*(1.5+3.0*c)+b*40.0)); }`;
const Sky: React.FC<SkyP> = ({ t, top, mid, hor, dip = 0, halo = [0, 0.3, -1], haloK = 0, haloC = "#cfd8ff", milky = 0, stars = 1 }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { top: { value: C("#000") }, mid: { value: C("#000") }, hor: { value: C("#000") }, haloC: { value: C("#000") }, hd: { value: new THREE.Vector3() }, dip: { value: 0 }, haloK: { value: 0 }, milky: { value: 0 }, st: { value: 1 }, t: { value: 0 } },
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0); gl_Position=vec4(p.xy,p.w*0.99999,p.w); }`,
    fragmentShader: `${NZ} ${SKY} varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=grad(d); float up=smoothstep(dip+0.015,dip+0.22,d.y);
      float s=star(d,46.0,0.16,0.085)*1.7+star(d,90.0,0.16,0.11)*0.9+star(d,150.0,0.12,0.15)*0.55;
      if(milky>0.0){ vec3 nb=normalize(vec3(0.62,0.42,0.18)),u=normalize(cross(nb,vec3(0.0,0.0,1.0))),w=cross(nb,u); float b=dot(d,nb)+0.10; vec2 q=vec2(dot(d,u)+0.4*dot(d,w),b)*vec2(3.0,4.6); float n=fb(q*1.9+2.0),n2=fb(q*5.3+7.0); float band=exp(-pow(b/(0.09+0.10*n),2.0)); float dust=smoothstep(0.42,0.66,fb(q*vec2(2.2,3.4)-3.0))*exp(-pow(b/0.07,2.0));
        float k=band*(0.35+1.1*n*n2*1.6)*(1.0-0.75*dust)*milky*up; c+=mix(vec3(0.05,0.07,0.21),vec3(0.24,0.16,0.27),smoothstep(0.35,0.75,n))*k*0.95; s+=band*milky*(star(d,120.0,0.34,0.13)*0.8+star(d,210.0,0.4,0.18)*0.5); }
      c+=vec3(0.86,0.92,1.12)*s*st*up; gl_FragColor=vec4(c,1.0); ${OUTC} }`,
  }), []);
  useLayoutEffect(() => { const u = m.uniforms; u.top.value.set(top); u.mid.value.set(mid); u.hor.value.set(hor); u.haloC.value.set(haloC); u.hd.value.set(...halo).normalize(); u.dip.value = dip; u.haloK.value = haloK; u.milky.value = milky; u.st.value = stars; u.t.value = t; });
  return <mesh material={m} frustumCulled={false} renderOrder={-20}><sphereGeometry args={[10, 48, 32]} /></mesh>;
};

/* ---------------- building things out of coloured blocks, merged ---------------- */
class Bag {
  s: THREE.BufferGeometry[] = []; g: THREE.BufferGeometry[] = [];
  add(geo: THREE.BufferGeometry, m: THREE.Matrix4, c: THREE.Color, glow = false, grad = 0) {
    const q = geo.index ? geo.toNonIndexed() : geo.clone(); q.deleteAttribute("uv");
    const p0 = q.attributes.position, n = p0.count, col = new Float32Array(n * 3);
    q.computeBoundingBox(); const y0 = q.boundingBox!.min.y, y1 = q.boundingBox!.max.y;
    for (let i = 0; i < n; i++) { const k = 1 + grad * (0.5 - (p0.getY(i) - y0) / Math.max(1e-6, y1 - y0)); col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k; }
    q.setAttribute("color", new THREE.BufferAttribute(col, 3)); q.applyMatrix4(m); (glow ? this.g : this.s).push(q);
  }
  put(geo: THREE.BufferGeometry, p: V3, c: string | THREE.Color, o: { r?: V3; s?: V3; jit?: number; seed?: number; glow?: boolean; grad?: number } = {}) {
    const k = 1 + (o.jit ?? 0) * (hash((o.seed ?? 0) + p[0] * 7.3 + p[1] * 3.1 + p[2] * 5.7) - 0.5) * 2;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r ?? [0, 0, 0]))), new THREE.Vector3(...(o.s ?? [1, 1, 1])));
    this.add(geo, m, (typeof c === "string" ? new THREE.Color(c) : c.clone()).multiplyScalar(k), o.glow, o.grad);
  }
  box(w: number, h: number, d: number, p: V3, c: string | THREE.Color, o: { r?: V3; jit?: number; seed?: number; glow?: boolean; round?: number; grad?: number } = {}) { if (o.round) this.put(rbox1(w, h, d, o.round), p, c, o); else this.put(BOX, p, c, { ...o, s: [w, h, d] }); }
  done(bend?: (v: THREE.Vector3) => void) {
    const f = (l: THREE.BufferGeometry[]) => { if (!l.length) return null; const m = mergeGeometries(l)!; if (bend) { const p = m.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); bend(v); p.setXYZ(i, v.x, v.y, v.z); } } m.computeBoundingSphere(); l.forEach((q) => q.dispose()); return m; };
    return { solid: f(this.s)!, glow: f(this.g) };
  }
}
type Built = { solid: THREE.BufferGeometry; glow: THREE.BufferGeometry | null };
const rbox1 = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w * 0.49, h * 0.49, d * 0.49));
const CYL8 = new THREE.CylinderGeometry(1, 1, 1, 10), BALL8 = new THREE.SphereGeometry(1, 12, 9), DISC = new THREE.CircleGeometry(1, 24), PLANE = new THREE.PlaneGeometry(1, 1), ICO = new THREE.IcosahedronGeometry(1, 1);
const tri = (w: number, h: number, d: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d); return g; };
/** snow settles on whatever points up: 0..1, shared by every block-built thing in a set */
const uSnow = { value: 0 };
const snowy = <T extends THREE.Material>(m: T): T => {
  m.onBeforeCompile = (s) => {
    s.uniforms.uSnow = uSnow;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vUpN; varying vec3 vPt;").replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n{ vec3 q=objectNormal;\n#ifdef USE_INSTANCING\n q=mat3(instanceMatrix)*q;\n#endif\n vUpN=normalize(mat3(modelMatrix)*q).y; vec4 w=vec4(position,1.0);\n#ifdef USE_INSTANCING\n w=instanceMatrix*w;\n#endif\n vPt=w.xyz; }");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vUpN; varying vec3 vPt; uniform float uSnow;\nfloat hq(vec3 p){ p=fract(p*vec3(0.1031,0.1030,0.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }\nfloat nq(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(hq(i),hq(i+vec3(1,0,0)),f.x),mix(hq(i+vec3(0,1,0)),hq(i+vec3(1,1,0)),f.x),f.y),mix(mix(hq(i+vec3(0,0,1)),hq(i+vec3(1,0,1)),f.x),mix(hq(i+vec3(0,1,1)),hq(i+vec3(1,1,1)),f.x),f.y),f.z); }").replace("#include <color_fragment>", "#include <color_fragment>\n float mq=nq(vPt*3.1+7.0)*0.5+nq(vPt*9.0)*0.3+nq(vPt*31.0)*0.2; diffuseColor.rgb*=0.70+0.60*mq; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.62,0.70,0.88),uSnow*smoothstep(0.25,0.6,vUpN));");
  };
  return m;
};
const solidM = snowy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }));
const glowVM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const farGlowM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
const Thing: React.FC<{ b: Built; far?: boolean; shadow?: boolean }> = ({ b, shadow = true }) => <><mesh geometry={b.solid} material={solidM} castShadow={shadow} receiveShadow />{b.glow && <mesh geometry={b.glow} material={glowVM} />}</>;

/* ---------------- a crooked house. Its front is the plane z = 0, facing +z ---------------- */
const AMBER = (k: number, s = 0) => new THREE.Color(1.62 + 0.25 * s, 0.86 - 0.1 * s, 0.27 - 0.06 * s).multiplyScalar(k);
const BEAM = "#4a2a26", CREAM = "#d8c7a6";
type HouseO = { w: number; st: number; seed: number; gable: boolean; wall: string; roof: string; trim: string; lo?: boolean; d?: number; dark?: number };
type Win = { x: number; y: number; w: number; h: number; k: number };
const house = (o: HouseO) => {
  const B = new Bag(), H = (i: number) => hash(o.seed * 13.7 + i * 3.3), wins: Win[] = [], D = o.d ?? 2.2, lo = !!o.lo;
  const pane = (x: number, y: number, w: number, h: number, z: number, n: number, sh = true, round = false) => {
    const lit = n >= 1000 || H(n + 40) > (o.dark ?? 0.2), k = lit ? 0.72 + 0.5 * H(n + 60) : 0;
    if (lit) wins.push({ x, y, w, h, k });
    if (round) { B.put(CYL8, [x, y, z + 0.01], CREAM, { r: [Math.PI / 2, 0, 0], s: [w * 0.66, 0.06, w * 0.66] }); B.put(DISC, [x, y, z + 0.045], lit ? AMBER(k, H(n)) : C("#26305e"), { s: [w * 0.5, w * 0.5, 1], glow: lit, grad: 0.4 }); B.box(0.03, w, 0.02, [x, y, z + 0.055], CREAM); B.box(w, 0.03, 0.02, [x, y, z + 0.055], CREAM); return; }
    B.box(w + 0.12, h + 0.12, 0.07, [x, y, z + 0.01], CREAM);
    B.put(PLANE, [x, y, z + 0.05], lit ? AMBER(k, H(n)) : C("#26305e"), { s: [w, h, 1], glow: lit, grad: 0.75 });
    B.box(0.035, h, 0.025, [x, y, z + 0.06], CREAM); B.box(w, 0.035, 0.025, [x, y + h * 0.12, z + 0.06], CREAM);
    if (lo) return;
    B.box(w + 0.24, 0.06, 0.16, [x, y - h / 2 - 0.07, z + 0.06], CREAM);
    if (sh) for (const s of [-1, 1]) { B.box(w * 0.42, h + 0.06, 0.05, [x + s * (w / 2 + w * 0.24 + 0.05), y, z + 0.05], o.trim, { r: [0, s * -0.28, 0], jit: 0.1 }); B.box(w * 0.28, 0.025, 0.02, [x + s * (w / 2 + w * 0.24 + 0.05), y + h * 0.2, z + 0.09], BEAM, { r: [0, s * -0.28, 0] }); }
    if (H(n + 80) > 0.55) { B.box(w + 0.1, 0.12, 0.15, [x, y - h / 2 - 0.13, z + 0.12], "#7a4630"); for (let i = 0; i < 5; i++) B.put(BALL8, [x + (i / 4 - 0.5) * w, y - h / 2 - 0.04 + 0.02 * (i % 2), z + 0.14], ["#e0607c", "#f2b04a", "#5c8f58", "#d9d2ff"][(i + n) % 4], { s: [0.055, 0.05, 0.05] }); }
  };
  let y = 0, z = 0;
  for (let s = 0; s < o.st; s++) {
    const h = [1.52, 1.36, 1.26][s], ww = o.w * (1 + 0.02 * s), tilt = (H(s) - 0.5) * 0.045; z = 0.1 * s;
    B.box(ww, h, D, [0, y + h / 2, z - D / 2], C(o.wall).multiplyScalar(1 - 0.05 * s), { r: [0, 0, tilt], round: lo ? 0 : 0.05 });
    B.box(ww + 0.08, 0.13, 0.14, [0, y + (s ? 0.02 : h - 0.02), z + 0.02], BEAM, { r: [0, 0, tilt] });
    if (s) { for (const q of [-1, 1]) { B.box(0.11, h, 0.08, [q * (ww / 2 - 0.06), y + h / 2, z + 0.02], BEAM, { r: [0, 0, tilt] }); if (!lo) B.box(0.09, 0.62, 0.07, [q * (ww / 2 - 0.27), y + 0.32, z + 0.02], BEAM, { r: [0, 0, q * 0.62] }); } if (!lo) for (let i = 0; i < 4; i++) B.box(0.12, 0.13, 0.22, [(i / 3 - 0.5) * (ww - 0.3), y - 0.05, z - 0.02], BEAM); }
    if (s === 0 && !lo) {
      const dx = (H(9) > 0.5 ? 1 : -1) * o.w * 0.27;
      B.box(0.66, 1.16, 0.08, [dx, 0.6, 0.02], CREAM, { round: 0.03 }); B.box(0.52, 1.08, 0.08, [dx, 0.56, 0.05], o.trim, { round: 0.03 }); for (const q of [-0.13, 0.13]) B.box(0.17, 0.4, 0.02, [dx + q, 0.36, 0.095], C(o.trim, 0.72)); B.put(DISC, [dx, 0.86, 0.095], AMBER(1), { s: [0.12, 0.12, 1], glow: true }); wins.push({ x: dx, y: 0.86, w: 0.24, h: 0.24, k: 0.9 }); B.put(BALL8, [dx + 0.19, 0.52, 0.12], "#e0b050", { s: [0.03, 0.03, 0.03] });
      B.box(0.8, 0.1, 0.3, [dx, 0.05, 0.14], "#77749a", { round: 0.03 }); B.box(0.86, 0.07, 0.36, [dx, 1.27, 0.16], C(o.roof), { r: [0.32, 0, 0] });
      const sx = -Math.sign(dx) * o.w * 0.2; pane(sx, 0.86, o.w * 0.4, 0.66, 0, 1, false); B.box(o.w * 0.4 + 0.2, 0.32, 0.1, [sx, 0.32, 0.02], C(o.trim, 0.85), { round: 0.03 });
      if (H(12) > 0.4) for (let i = 0; i < 6; i++) B.box(o.w * 0.08, 0.05, 0.46, [sx + (i / 5 - 0.5) * o.w * 0.42, 1.27, 0.22], i % 2 ? CREAM : C(o.trim, 1.15), { r: [0.42, 0, 0] });
      if (H(14) > 0.45) { const qx = -Math.sign(dx) * (o.w / 2 - 0.12); B.box(0.035, 0.035, 0.55, [qx, 1.78, 0.36], "#23203c"); B.put(CYL8, [qx, 1.52, 0.42], CREAM, { r: [0, 0, Math.PI / 2], s: [0.2, 0.05, 0.2] }); B.put(CYL8, [qx, 1.52, 0.42], o.trim, { r: [0, 0, Math.PI / 2], s: [0.15, 0.065, 0.15] }); }
    } else { const n = o.w > 2.7 && !lo ? 3 : 2; for (let i = 0; i < n; i++) pane(((i + 0.5) / n - 0.5) * (ww - 0.35), y + h * 0.56, lo ? 0.42 : 0.4, h * 0.46, z, 3 + s * 4 + i, true); }
    y += h;
  }
  /* the roof: rows of chunky tiles on a saggy frame */
  const ww = o.w * 1.04, R = lo ? 4 : 7, tone = (i: number) => C(o.roof).lerp(C(i % 3 ? "#5a3a66" : "#c07a5c"), 0.32 * hash(o.seed + i * 1.7)).multiplyScalar(0.78 + 0.44 * hash(o.seed * 3 + i));
  const slope = (half: number, hr: number, cz: number, len: number, along: "z" | "x", sides: number[], T: number) => {
    const at = (u: number): [number, number] => [u * (half + 0.2), hr * (1 - u * 1.08) - 0.13 * hr * Math.sin(Math.PI * Math.min(1, u))];
    for (const q of sides) { const e = at(1), hl = Math.hypot(e[0], hr - e[1]) + 0.04, an = Math.atan2(hr - e[1], e[0]); if (along === "z") B.box(hl, 0.09, len - 0.08, [q * e[0] / 2, y + (hr + e[1]) / 2 - 0.1 * hr - 0.02, cz], "#3a2440", { r: [0, 0, -q * an] }); else B.box(len - 0.08, 0.09, hl, [0, y + (hr + e[1]) / 2 - 0.1 * hr - 0.02, cz + q * e[0] / 2], "#3a2440", { r: [q * an, 0, 0] }); }
    for (const q of sides) for (let r = 0; r < R; r++) {
      const a = at(r / R), b = at((r + 1) / R), l = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.3, g = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (let i = 0; i < T; i++) {
        const v = ((i + 0.5 + (r % 2 ? 0.25 : -0.25) * (T > 3 ? 1 : 0)) / T - 0.5) * len, c = tone(r * 17 + i + (q > 0 ? 100 : 0)), m: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.05 + 0.02 * H(r * 9 + i)];
        if (along === "z") B.box(l, 0.07, (len / T) * 0.96, [q * m[0], y + m[1], cz + v], c, { r: [0, 0, q * (g + 0.1)] });
        else B.box((len / T) * 0.96, 0.07, l, [v, y + m[1], cz + q * m[0]], c, { r: [-q * (g + 0.1), 0, 0] });
      }
    }
  };
  let top: number;
  if (o.gable) {
    const hr = o.w * (0.62 + 0.16 * H(20)); top = y + hr;
    B.put(tri(ww - 0.05, hr * 0.92, D), [0, y, z], C(o.wall, 0.92)); slope(ww / 2, hr, z - D / 2 + 0.16, D + 0.45, "z", [-1, 1], lo ? 3 : 6);
    for (const q of [-1, 1]) B.box(Math.hypot(ww / 2 + 0.16, hr) * 1.02, 0.13, 0.08, [q * (ww / 4 + 0.05), y + hr * 0.42, z + 0.36], C(BEAM, 1.25), { r: [0, 0, -q * Math.atan2(hr * 1.05, ww / 2 + 0.16)] });
    B.put(CYL8, [0, y + hr + 0.03, z - D / 2 + 0.16], tone(3), { r: [Math.PI / 2, 0, 0], s: [0.09, D + 0.5, 0.09] }); pane(0, y + hr * (lo ? 0.44 : 0.36), lo ? 0.44 : 0.36, lo ? 0.44 : 0.36, z + 0.01, lo ? 1000 + (o.seed % 2 ? 1 : 3) : 20, false, true);
    if (!lo) B.put(BALL8, [0, y + hr + 0.16, z + 0.36], "#e0b050", { s: [0.06, 0.12, 0.06] });
  } else {
    const hr = 1.0 + 0.4 * H(21); top = y + hr; const cz = z - D / 2;
    for (const q of [-1, 1]) B.put(tri(D, hr * 0.94, 0.06), [q * (ww / 2 - (q > 0 ? 0.02 : 0.05)), y, cz], C(o.wall, 0.86), { r: [0, Math.PI / 2, 0] });
    slope(D / 2, hr, cz, ww + 0.22, "x", lo ? [1, -1] : [1, -1], lo ? 3 : 7); B.put(CYL8, [0, y + hr + 0.03, cz], tone(5), { r: [0, 0, Math.PI / 2], s: [0.09, ww + 0.26, 0.09] });
    if (lo) for (const x of [-0.24 * o.w, 0.24 * o.w]) { B.box(0.46, 0.5, 0.7, [x, y + 0.5, z - 0.56], C(o.wall, 1.05)); B.put(PLANE, [x, y + 0.54, z - 0.19], AMBER(1.1), { s: [0.3, 0.32, 1], glow: true, grad: 0.5 }); B.box(0.58, 0.08, 0.8, [x, y + 0.79, z - 0.52], C(o.roof, 1.1), { r: [0.12, 0, 0] }); }
    if (!lo) { const n = o.w > 2.9 ? 2 : 1; for (let i = 0; i < n; i++) { const x = n === 1 ? 0.1 : (i - 0.5) * 1.3, dz = z - 0.12; B.box(0.72, 0.6, 0.9, [x, y + 0.36, dz - 0.4], C(o.wall, 1.04)); pane(x, y + 0.4, 0.36, 0.38, dz + 0.05, 24 + i, false); B.put(tri(0.8, 0.36, 0.95), [x, y + 0.64, dz + 0.06], C(o.wall, 0.95)); for (const q of [-1, 1]) B.box(0.6, 0.07, 1.1, [x + q * 0.24, y + 0.83, dz - 0.36], tone(i * 7 + q + 40), { r: [0, 0, -q * 0.74] }); } }
  }
  const cx = (H(30) > 0.5 ? 1 : -1) * o.w * 0.28, ch = 0.95 + 0.4 * H(31);
  if (!lo || o.seed % 2) B.box(lo ? 0.26 : 0.34, ch, lo ? 0.26 : 0.34, [cx, top - 0.12, z - D * (o.gable ? 0.66 : 0.5)], "#8d4a48", { r: [0, 0, (H(32) - 0.5) * 0.22], round: lo ? 0 : 0.03 }); if (!lo || o.seed % 2) B.box(lo ? 0.34 : 0.44, 0.1, lo ? 0.34 : 0.44, [cx, top - 0.12 + ch / 2, z - D * (o.gable ? 0.66 : 0.5)], "#6d3a44"); if (!lo) B.put(CYL8, [cx, top + ch / 2 + 0.03, z - D * (o.gable ? 0.66 : 0.5)], "#c0694a", { s: [0.09, 0.26, 0.09] });
  const k1 = (H(33) - 0.5) * 0.07, k2 = (H(34) - 0.5) * 0.1;
  const b = B.done((v) => { v.x += k1 * v.y + k2 * Math.sin(v.y * 1.1); });
  return { ...b, top: top + ch / 2, wins: wins.map((q) => ({ ...q, x: q.x + k1 * q.y + k2 * Math.sin(q.y * 1.1) })), wallTop: y, o };
};
const WALLS = ["#c98f5e", "#a8526a", "#3f7f94", "#c7a052", "#5b62ad", "#b86a4c", "#6a8a72", "#8a5a96"], ROOFS = ["#8a4256", "#5b4a8c", "#9a5444", "#46608c", "#7a3f6a"], TRIMS = ["#2f8f88", "#d9574a", "#e0a53c", "#3f6fc0", "#a84a7c"];

/* ---------------- the far town: a few little houses, many times ---------------- */
const townKit = lazy(() => Array.from({ length: 6 }).map((_, i) => house({ w: 1.55 + 0.17 * i, st: 1 + (i % 2), seed: 70 + i, gable: i % 3 !== 1, wall: WALLS[(i * 3) % 8], roof: ROOFS[i % 5], trim: TRIMS[i % 5], lo: true, d: 1.7, dark: 0.12 })));
type Lot = { x: number; z: number; peak: number; s: number; ry: number; i: number; far?: number };
const FarTown: React.FC<{ lots: Lot[]; lit?: number }> = ({ lots, lit = 1 }) => {
  const kit = townKit(), gm = useMemo(() => farGlowM.clone(), []);
  return <>{kit.map((b, k) => {
    const list = lots.filter((l) => l.i % 6 === k), at = (l: Lot): Put => ({ p: [l.x, l.peak - b.top * l.s, l.z], r: [0, l.ry, 0], s: l.s });
    return !list.length ? null : <group key={k}><Many g={b.solid} m={solidM} tint list={list.map((l) => ({ ...at(l), c: C("#e6dcff", 0.42 + 0.42 * hash(l.x * 3.1 + l.z)) }))} shadow={false} />{b.glow && <Many g={b.glow} m={gm} tint list={list.map((l) => ({ ...at(l), c: C("#ffffff", lit * (0.85 + 0.6 * hash(l.x + l.z * 2.3)) * (l.far ?? 1)) }))} shadow={false} />}</group>;
  })}</>;
};
/** a soft hill line far away */
const Hills: React.FC<{ z: number; y: number; h: number; seed: number; c: THREE.Color; w?: number }> = ({ z, y, h, seed, c, w = 120 }) => {
  const g = useMemo(() => { const n = 90, g = new THREE.PlaneGeometry(w, 1, n, 1), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i <= n; i++) { const x = p.getX(i); p.setY(i, y + h * (0.5 + 0.3 * Math.sin(x * 0.09 + seed) + 0.2 * Math.sin(x * 0.23 + seed * 2.1) + 0.05 * Math.sin(x * 0.9 + seed))); p.setY(i + n + 1, y - 30); } return g; }, [w, y, h, seed]);
  return <mesh geometry={g} position={[0, 0, z]}><meshBasicMaterial color={c} fog={false} /></mesh>;
};
const Smoke: React.FC<{ t: number; at: V3; s?: number; n?: number; color?: string; o?: number; h?: number }> = ({ t, at, s = 1, n = 9, color = "#9aa4d8", o = 0.4, h = 2.2 }) => <Mist color={color} list={Array.from({ length: n }).map((_, i): Wisp => { const u = (t * 0.16 + i / n) % 1; return { p: [at[0] + s * (0.5 * u + 0.12 * Math.sin(u * 7 + t * 0.6)), at[1] + h * s * u, at[2] - 0.2 * u], s: s * (0.22 + 0.95 * u), o: o * Math.min(1, u * 8) * (1 - u) ** 1.4, r: i + u } as Wisp; })} />;

/* ---------------- weather ---------------- */
const flakeM = new THREE.MeshBasicMaterial({ color: "#e4ecff", transparent: true, opacity: 0.9, depthWrite: false }), leafG = (() => { const s = new THREE.Shape(); s.moveTo(0, -1); s.quadraticCurveTo(0.8, -0.2, 0, 1); s.quadraticCurveTo(-0.8, -0.2, 0, -1); const g = new THREE.ShapeGeometry(s, 4); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, 0.35 * p.getX(i) ** 2 * 2 - 0.1 * p.getY(i) ** 2); g.computeVertexNormals(); return g; })();
const leafM = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), md = (x: number) => (((x % 1) + 1) % 1) - 0.5;
const Drift: React.FC<{ t: number; kind: "snow" | "leaf" | "petal"; at: V3; box: V3; n: number; k?: number }> = ({ t, kind, at, box, n, k = 1 }) => {
  const f = kind === "snow", v = f ? 0.55 : kind === "leaf" ? 0.75 : 0.4, w = f ? 0.2 : 0.7, cols = kind === "leaf" ? ["#e8842c", "#d6502c", "#f0b23c"] : ["#ffb3cb", "#ffd3e0", "#ff94b8"];
  return <Many g={f ? BALL8 : leafG} m={f ? flakeM : leafM} shadow={false} tint={!f} list={Array.from({ length: n }).map((_, i): Put => { const q = hash(i * 7), s = f ? 0.005 + 0.008 * q : (kind === "leaf" ? 0.05 : 0.03) * (0.7 + 0.6 * q); return { p: [at[0] + box[0] * md(hash(i) + (t * w * (0.7 + 0.6 * q)) / box[0]) + 0.1 * Math.sin(t * 1.4 + i), at[1] + box[1] * md(hash(i * 3) - (t * v * (0.7 + 0.6 * hash(i * 5))) / box[1]), at[2] + box[2] * md(hash(i * 11))], r: f ? undefined : [t * (1 + q) + i, t * 1.7 + i * 2, 0.8 * Math.sin(t * 2 + i)], s: s * Math.min(1, k * 1.2), c: f ? undefined : C(cols[i % 3]) }; })} />;
};

/* ---------------- night colours and lights ---------------- */
const NIGHT = { top: "#040825", mid: "#141c62", hor: "#5648a4" }, DUSKY = { top: "#03051a", mid: "#0d123e", hor: "#2e2a66" };
const nightSky = (m: number) => ({ top: "#" + mixC(DUSKY.top, NIGHT.top, m).getHexString(), mid: "#" + mixC(DUSKY.mid, NIGHT.mid, m).getHexString(), hor: "#" + mixC(DUSKY.hor, NIGHT.hor, m).getHexString() });
const NightLights: React.FC<{ moon: number; target: V3; size: number; dist: number; dir?: V3; fill?: number; hemi?: number }> = ({ moon, target, size, dist, dir = [0.4, 1.15, -1.15], fill = 1, hemi = 1 }) => (
  <>
    <RoomLight k={0.07 + 0.05 * moon} />
    <hemisphereLight args={["#7486ea", "#3b2a63", (0.42 + 0.42 * moon) * hemi]} />
    <Sun target={target} dir={dir} size={size} dist={dist} color="#c3d3ff" intensity={2.5 * moon} />
    <directionalLight position={[target[0] - 3, target[1] + 4.5, target[2] + 9]} color="#cfc8ff" intensity={(0.34 + 0.4 * moon) * fill} />
  </>
);

/* ================================================================ 1. his roof ================================================================ */
const tileG = lazy(() => { const s = new THREE.Shape(); s.moveTo(-0.15, 0.24); s.lineTo(0.15, 0.24); s.lineTo(0.15, -0.08); s.absarc(0, -0.08, 0.15, 0, -Math.PI, true); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 7 }); g.rotateX(-Math.PI / 2); return g; });
const roofTileM = snowy(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.62 })), TC = ["#8c3f4c", "#a14f4a", "#74385a", "#874a62", "#603a68"];
const PITCH = 0.72, RW = 2.3; // slope angle, half length of the ridge
const slopeAt = (d: number, s: number): [number, number] => [-0.06 - d * Math.sin(PITCH), s * (0.27 + d * Math.cos(PITCH))]; // [y, z] at d metres down the slope
const roofLots = lazy(() => {
  const L: Lot[] = []; let i = 0;
  const rows: [number, number][] = [[-5.4, -1.5], [-8.4, -1.12], [-11.8, -0.7], [-15.6, -0.3], [-20, 0.05], [-25, 0.34], [-30.5, 0.58], [-36.5, 0.78], [-42, 0.9]];
  rows.forEach(([z, pk], r) => { const hw = 0.32 * (4.6 - z) + 1.4, sp = 1.85 + 0.03 * -z; for (let x = -hw + 0.9 * hash(r * 3); x < hw; x += sp * (0.85 + 0.35 * hash(i * 5 + r))) { L.push({ x: x, z: z + 0.9 * (hash(i * 7) - 0.5), peak: Math.min(0.96, pk + 0.75 * (hash(i * 11) - 0.62)), s: 1 + 0.012 * -z, ry: 0.5 * (hash(i * 13) - 0.5), i: Math.floor(hash(i * 17) * 6), far: 1 + 0.02 * -z }); i++; } });
  return L;
});
const tower = lazy(() => { const B = new Bag(); B.box(1.5, 6, 1.5, [0, 3, 0], "#a3809a"); B.box(1.75, 0.2, 1.75, [0, 5.0, 0], "#d8c7a6"); B.box(1.75, 0.16, 1.75, [0, 6.05, 0], "#d8c7a6"); B.put(new THREE.ConeGeometry(1.35, 2.1, 4), [0, 7.15, 0], "#46608c", { r: [0, Math.PI / 4, 0] }); B.put(BALL8, [0, 8.3, 0], "#e0b050", { s: [0.09, 0.18, 0.09] }); B.put(DISC, [0, 5.55, 0.76], new THREE.Color(1.7, 1.25, 0.62), { s: [0.42, 0.42, 1], glow: true }); B.box(0.05, 0.3, 0.03, [0, 5.66, 0.8], BEAM); B.box(0.22, 0.05, 0.03, [0.09, 5.55, 0.8], BEAM); for (const y of [2.2, 3.6]) B.box(0.34, 0.6, 0.04, [0, y, 0.76], AMBER(1), { glow: true }); return B.done(); });
const lantern = lazy(() => { const B = new Bag(); B.put(CYL8, [0, 0.025, 0], "#2b2540", { s: [0.095, 0.05, 0.095] }); B.put(CYL8, [0, 0.15, 0], new THREE.Color(1.9, 1.02, 0.34), { s: [0.066, 0.18, 0.066], glow: true, grad: 0.5 }); for (let i = 0; i < 4; i++) B.box(0.014, 0.2, 0.014, [0.08 * Math.cos(i * 1.571 + 0.78), 0.15, 0.08 * Math.sin(i * 1.571 + 0.78)], "#2b2540"); B.put(new THREE.ConeGeometry(0.115, 0.1, 10), [0, 0.3, 0], "#2b2540"); B.put(new THREE.TorusGeometry(0.05, 0.01, 6, 16), [0, 0.38, 0], "#2b2540"); return B.done(); });
const stack = lazy(() => { // the chimney, brick by brick
  const B = new Bag(), h = 0.1; for (let r = 0; r < 9; r++) for (let q = 0; q < 4; q++) for (let i = 0; i < 2; i++) { const a = q * Math.PI / 2, o = (i - 0.5) * 0.22 + (r % 2 ? 0.055 : -0.055), c = Math.cos(a), s = Math.sin(a); if (r === 2 && q === 0 && i === 0) continue; B.box(0.205, h * 0.88, 0.1, [o * c + 0.17 * s, -0.12 + r * h, 0.17 * c - o * s], ["#a34f45", "#b8604c", "#8c4148", "#c06f56"][Math.floor(hash(r * 7 + q * 3 + i) * 4)], { r: [0, a, 0.02 * (hash(r + q) - 0.5)], round: 0.018, jit: 0.14 }); }
  B.box(0.34, 0.92, 0.34, [0, 0.28, 0], "#4d3044"); B.box(0.56, 0.09, 0.54, [0, 0.8, 0], "#7d4350", { round: 0.025 }); B.box(0.48, 0.07, 0.46, [0, 0.88, 0], "#95505a", { round: 0.025 }); for (const x of [-0.1, 0.11]) { B.put(new THREE.CylinderGeometry(0.075, 0.095, 0.26, 14), [x, 1.03, 0], "#c56a48"); B.put(new THREE.TorusGeometry(0.078, 0.02, 6, 16), [x, 1.16, 0], "#a8553c", { r: [Math.PI / 2, 0, 0] }); }
  return B.done((v) => { v.x += 0.035 * v.y; });
});
const sheetG = lazy(() => { // snow lying on one slope: thick, with a soft lumpy lower edge
  const nx = 60, ny = 14, g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position as THREE.BufferAttribute;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-RW, RW, i / nx), v = j / ny, L = 1.9 + 0.12 * Math.sin(x * 5.3) + 0.09 * Math.sin(x * 11 + 1), d = v * L, e = Math.min(1, (1 - v) * 7); const [y, z] = slopeAt(d, 1), th = (0.115 + 0.022 * Math.sin(x * 4 + d * 5) * Math.sin(d * 6 + x)) * Math.sqrt(e) + 0.02; p.setXYZ(j * (nx + 1) + i, x, y + th * Math.cos(PITCH), z + th * Math.sin(PITCH)); }
  g.computeVertexNormals(); return g;
});
const snowM = new THREE.MeshStandardMaterial({ color: "#b6c4e2", roughness: 0.92, side: THREE.DoubleSide });
const vineAt = lazy(() => Array.from({ length: 34 }).map((_, i) => { const u = i / 34, a = u * 5.2 + 0.6, y = -0.05 + 0.92 * u; return { p: [0.95 + 0.035 * y + 0.27 * Math.max(-0.85, Math.min(0.85, 1.35 * Math.sin(a))) + 0.03 * (hash(i) - 0.5), y, -0.05 + 0.27 * Math.max(-0.85, Math.min(0.85, 1.35 * Math.cos(a)))] as V3, r: [hash(i) * 3, hash(i * 3) * 6, hash(i * 5) * 3] as V3, q: hash(i * 7) }; }));
export const Roof: React.FC<{ t: number; moon?: number; snow?: number; season?: number; children?: React.ReactNode }> = ({ t, moon = 1, snow = 0, season = 0, children }) => {
  const se = Math.round(season) % 4, sn = Math.max(clamp01(snow), se === 2 ? 0.85 : 0), sky = nightSky(moon), haze = mixC(sky.hor, ["#5a4fa8", "#8a5a86", "#7f8fd0", "#a0689c"][se], 0.35 + (se ? 0.25 : 0)).multiplyScalar(0.52);
  useLayoutEffect(() => { uSnow.value = sn; });
  const lots = roofLots(), tiles = useMemo(() => { const L: Put[] = []; for (const s of [1, -1]) for (let r = 0; r < (s > 0 ? 10 : 6); r++) for (let i = 0; i < 16; i++) { const [y, z] = slopeAt(0.1 + r * 0.2, s), h = hash(r * 31 + i * 7 + s); L.push({ p: [-RW + (i + (r % 2 ? 0.5 : 0) + 0.02) * 0.305, y + 0.02 + 0.012 * h, z], r: [s * (PITCH - 0.09), s > 0 ? 0 : Math.PI, 0.05 * (h - 0.5)].map((q, k) => (k === 0 && s < 0 ? PITCH - 0.09 : q)) as V3, s: 1, c: C(TC[Math.floor(hash(r * 5 + i * 3 + s) * 5)], 0.85 + 0.35 * h) }); } return L; }, []);
  const cap = useMemo(() => Array.from({ length: 17 }).map((_, i): Put => ({ p: [-RW + 0.14 + i * 0.27, -0.075 + 0.006 * (i % 2), 0], r: [0, 0, 0.022 * (i % 2 ? 1 : -1)], s: [0.285, 0.15, 0.54], c: C(TC[(i * 2) % 5], 1.05 + 0.2 * hash(i)) })), []);
  const vc = [["#4f8a56", "#3d7450"], ["#e8842c", "#c8482c"], ["#dfe8fb", "#c9d6f2"], ["#ffaecb", "#ffd6e4"]][se];
  return (
    <>
      <color attach="background" args={[sky.hor]} />
      <Fog color={"#" + haze.getHexString()} density={0.021} />
      <Sky t={t} {...sky} halo={[0, 0.25, -1]} haloK={0.38 * moon} haloC="#c9d2ff" stars={1.15 - 0.3 * moon} milky={0.35 * (1 - moon)} />
      <NightLights moon={moon} target={[0, 0.2, 0]} size={3.4} dist={9} dir={[0.45, 1.3, -1.1]} />
      <pointLight position={[-0.62, 0.42, 0.55]} color="#ffa04c" intensity={1.15 * (1 + 0.04 * Math.sin(t * 11) * Math.sin(t * 7.3))} distance={3.6} decay={1.7} />
      {/* ground, hills and town */}
      <Hills z={-62} y={-0.6} h={2.6} seed={2} c={haze.clone().multiplyScalar(0.92)} /><Hills z={-52} y={-1.2} h={2.0} seed={5} c={haze.clone().multiplyScalar(0.74)} />
      <mesh rotation={[-Math.PI / 2 + 0.105, 0, 0]} position={[0, -3.9, -22]}><planeGeometry args={[90, 60]} /><meshStandardMaterial color={sn > 0.3 ? "#8f9fce" : "#2c3358"} roughness={1} /></mesh>
      <FarTown lots={lots} lit={1.05} />
      <group position={[-4.3, -7.55, -20.5]}><mesh geometry={tower().solid} material={solidM} /><mesh geometry={tower().glow!} material={farGlowM} /></group>
      <Glows max={80} list={lots.filter((_, i) => i % 2 === 0).map((l, i): Gl => ({ p: [l.x + 0.9, l.peak - 1.35, l.z + 1.1], s: 1.3 + 0.03 * -l.z, c: "#ff8f3c", k: 0.34 + 0.25 * hash(i) }))} />
      {[[-1.9, -0.75, -7.4], [2.7, -0.4, -11], [-3.4, 0.0, -14.5], [4.6, 0.4, -20]].map((p, i) => <Smoke key={i} t={t + i * 3} at={p as V3} s={1 + 0.15 * i} n={7} o={0.3} h={1.7} color={i > 1 ? "#a9a6e6" : "#8f97d8"} />)}
      <Mist color="#8d86da" list={Array.from({ length: 12 }).map((_, i): Wisp => ({ p: [-9 + 1.7 * i + 0.4 * Math.sin(t * 0.12 + i), -0.75 + 0.3 * hash(i * 3) - 0.03 * i % 1, -11.5 - 9 * hash(i * 5)], s: 5 + 4 * hash(i * 7), o: 0.15, r: i }))} />
      {/* his own roof */}
      <Many g={tileG()} m={roofTileM} list={tiles} tint /><Many g={ridgeG()} m={roofTileM} list={cap} tint />
      <mesh position={[0, -1.4, 0]} material={underM} receiveShadow><boxGeometry args={[2 * RW - 0.3, 2.2, 0.5]} /></mesh>
      {[1, -1].map((s) => <mesh key={s} geometry={BOX} material={underM} position={[0, slopeAt(1, s)[0] - 0.09, slopeAt(1, s)[1] - s * 0.05]} rotation={[s * PITCH, 0, 0]} scale={[2 * RW - 0.05, 0.06, 2.1]} />)}
      <group position={[0.95, 0, -0.05]}><mesh geometry={stack().solid} material={solidM} castShadow receiveShadow />{sn > 0.05 && <mesh geometry={BALL} material={snowM} position={[0.03, 0.9, 0]} scale={[0.3, 0.1 * sn, 0.28]} castShadow />}</group>
      <Smoke t={t} at={[1.02, 1.18, -0.05]} s={0.55} n={10} o={0.4} h={2.6} color="#a7b2ea" />
      <Many g={se === 2 ? BALL8 : leafG} m={leafM} tint list={vineAt().map((v, i): Put => ({ p: v.p, r: v.r, s: (se === 2 ? 0.026 : se === 3 ? 0.05 : 0.052) * (0.7 + 0.7 * v.q), c: C(vc[i % 2], 0.9) }))} />
      <group position={[-0.68, 0, 0.02]} rotation={[0, 0.5, 0]}><Thing b={lantern()} /></group><Glows max={2} list={[{ p: [-0.68, 0.16, 0.1], s: 0.62, c: "#ff9a40", k: 0.75 }]} />
      {sn > 0.04 && <group><mesh geometry={sheetG()} material={snowM} position={[0, -0.075 * (1 - sn), 0]} castShadow receiveShadow /><mesh geometry={sheetG()} material={snowM} position={[0, -0.075 * (1 - sn), 0]} scale={[1, 1, -1]} receiveShadow /><mesh geometry={ridgeSnow()} material={snowM} position={[0, -0.055 * (1 - sn), 0]} receiveShadow castShadow /></group>}
      {sn > 0.02 && <Drift t={t} kind="snow" at={[0, 1.4, -0.8]} box={[6, 5, 6]} n={Math.round(320 * sn)} />}
      {se === 1 && <><Drift t={t} kind="leaf" at={[0, 1.2, -0.7]} box={[4.4, 4, 3.6]} n={30} /><Many g={leafG} m={leafM} tint list={Array.from({ length: 22 }).map((_, i): Put => { const [y, z] = slopeAt(0.1 + 0.9 * hash(i * 3), 1), r = i < 7; return { p: [-1.7 + 3.4 * hash(i * 7), r ? 0.022 : y + 0.09, r ? 0.2 * (hash(i) - 0.5) * 2 : z + 0.05], r: [-1.35 + (r ? 0 : PITCH), 0, i * 2.1], s: 0.06, c: C(["#e8842c", "#d6502c", "#f0b23c"][i % 3]) }; })} /></>}
      {se === 3 && <Drift t={t} kind="petal" at={[0, 1.2, -0.7]} box={[4.4, 4, 3.6]} n={46} />}
      {children}
    </>
  );
};
const underM = std("#3a2440", 0.95), ridgeG = lazy(() => rbox1(1, 1, 1, 0.16));
const ridgeSnow = lazy(() => { const g = new THREE.PlaneGeometry(2 * RW, 1, 70, 14), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getY(i) * 2; const nearPip = Math.exp(-((x / 0.42) ** 2)); p.setXYZ(i, x, 0.075 * Math.sqrt(Math.max(0, 1 - Math.abs(v) ** 4)) + 0.012 * Math.sin(x * 9 + v * 3) - 0.055 * nearPip * (1 - v * v) - 0.02 * Math.abs(v) ** 3, 0.42 * v); } g.computeVertexNormals(); return g; });

/* ================================================================ 2. the crooked street ================================================================ */
const SX = 1.9, Z0 = 8.6, Z1 = -26.2; // house fronts, near end, far end
type Row = { b: Built & { top: number; wins: Win[]; wallTop: number; o: HouseO }; side: number; z: number; i: number };
const rowsOf = lazy((): Row[] => {
  const L: Row[] = [];
  for (const side of [-1, 1]) { let z = Z0; for (let i = 0; z > Z1 + 1.4; i++) { const h = (k: number) => hash(i * 9.1 + k + (side > 0 ? 55 : 0)), w = Math.min(2.45 + 0.85 * h(1), z - Z1 + 0.1); L.push({ side, z: z - w / 2, i, b: house({ w: w - 0.06, st: h(2) > 0.42 ? 3 : 2, seed: 7 + i * 3 + (side > 0 ? 100 : 0), gable: h(3) > 0.38, wall: WALLS[(i * 3 + (side > 0 ? 2 : 0)) % 8], roof: ROOFS[(i * 2 + (side > 0 ? 1 : 0)) % 5], trim: TRIMS[(i + (side > 0 ? 3 : 0)) % 5], d: 2.4 }) }); z -= w; } }
  return L;
});
const LAMPS: [number, number][] = [[-1.42, 1.6], [1.42, -2.6], [-1.42, -6.8], [1.42, -11], [-1.42, -15.4], [1.42, -19.8], [-1.42, -24.4]];
const lampKit = lazy(() => { const B = new Bag(), k = "#26233f"; B.put(CYL8, [0, 0.09, 0], k, { s: [0.12, 0.18, 0.12] }); B.put(CYL8, [0, 1.15, 0], k, { s: [0.035, 2.1, 0.035] }); B.put(BALL8, [0, 0.72, 0], k, { s: [0.06, 0.05, 0.06] }); B.put(CYL8, [0, 2.2, 0], k, { s: [0.11, 0.05, 0.11] }); B.put(new THREE.CylinderGeometry(0.15, 0.1, 0.32, 6), [0, 2.4, 0], new THREE.Color(2.2, 1.25, 0.45), { glow: true, grad: 0.3 }); for (let i = 0; i < 6; i++) B.box(0.016, 0.34, 0.016, [0.128 * Math.cos(i * 1.047), 2.4, 0.128 * Math.sin(i * 1.047)], k); B.put(new THREE.ConeGeometry(0.22, 0.18, 6), [0, 2.65, 0], k); B.put(BALL8, [0, 2.76, 0], k, { s: [0.035, 0.05, 0.035] }); return B.done(); });
/* the street's furniture: [at, floats?] */
const RED = "#c8372f";
const kits = lazy(() => {
  const mk = (f: (B: Bag) => void) => { const B = new Bag(); f(B); return B.done(); };
  const crate = (c: string[]) => mk((B) => { for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { B.box(0.56, 0.1, 0.03, [0, 0.07 + i * 0.125, s * 0.2], "#a8743f", { jit: 0.16, seed: i }); B.box(0.03, 0.1, 0.4, [s * 0.27, 0.07 + i * 0.125, 0], "#97653a", { jit: 0.16, seed: i }); } for (const q of [-1, 1]) B.box(0.05, 0.38, 0.05, [s * 0.25, 0.19, q * 0.18], "#7a4d2b"); } B.box(0.54, 0.24, 0.38, [0, 0.16, 0], "#5a3724"); for (let i = 0; i < 12; i++) B.put(BALL8, [-0.19 + (i % 4) * 0.127, 0.33 + 0.03 * hash(i), -0.12 + Math.floor(i / 4) * 0.12], c[i % c.length], { s: [0.07, 0.066, 0.07] }); });
  return {
    post: mk((B) => { B.put(CYL, [0, 0.5, 0], RED, { s: [0.22, 1.0, 0.22] }); B.put(CYL, [0, 0.06, 0], "#2b2440", { s: [0.25, 0.12, 0.25] }); B.put(CYL, [0, 1.0, 0], RED, { s: [0.26, 0.07, 0.26] }); B.put(BALL, [0, 1.03, 0], C(RED, 0.92), { s: [0.24, 0.13, 0.24] }); B.box(0.24, 0.045, 0.05, [0, 0.83, 0.2], "#1b1730"); B.box(0.17, 0.2, 0.03, [0, 0.58, 0.212], CREAM); for (let i = 0; i < 3; i++) B.box(0.11, 0.018, 0.02, [0, 0.63 - i * 0.05, 0.226], "#7a6a86"); }),
    bench: mk((B) => { for (let i = 0; i < 4; i++) B.box(1.25, 0.045, 0.09, [0, 0.4, -0.13 + i * 0.105], "#8a5a34", { jit: 0.12, seed: i }); for (let i = 0; i < 3; i++) B.box(1.25, 0.09, 0.04, [0, 0.55 + i * 0.13, -0.2 - i * 0.02], "#8a5a34", { jit: 0.12, seed: i + 7, r: [-0.12, 0, 0] }); for (const s of [-1, 1]) { B.box(0.05, 0.4, 0.36, [s * 0.5, 0.2, 0], "#26233f"); B.box(0.05, 0.5, 0.05, [s * 0.5, 0.63, -0.22], "#26233f", { r: [-0.12, 0, 0] }); } }),
    apples: crate(["#d84a3a", "#e0a03a", "#c03a3a"]), greens: crate(["#6d9c4a", "#86b05a", "#e08a3a"]),
    door: mk((B) => { B.box(0.8, 1.55, 0.08, [0, 0, 0], "#2f8f88", { round: 0.03 }); for (const x of [-0.19, 0.19]) for (const y of [-0.4, 0.32]) B.box(0.26, y < 0 ? 0.5 : 0.62, 0.03, [x, y, 0.04], "#277a78", { round: 0.012 }); B.put(BALL8, [0.31, -0.05, 0.08], "#e0b050", { s: [0.045, 0.045, 0.045] }); B.box(0.2, 0.05, 0.02, [0, 0.0, 0.05], "#e0b050"); }),
    chair: mk((B) => { B.box(0.44, 0.05, 0.42, [0, 0.42, 0], "#d9574a", { round: 0.02 }); for (const x of [-1, 1]) { for (const z of [-1, 1]) B.box(0.045, 0.42, 0.045, [x * 0.19, 0.21, z * 0.18], "#7a4d2b"); B.box(0.045, 0.56, 0.045, [x * 0.19, 0.7, -0.19], "#7a4d2b"); } for (let i = 0; i < 3; i++) B.box(0.36, 0.07, 0.03, [0, 0.6 + i * 0.14, -0.19], "#8a5a34"); }),
    duck: mk((B) => { const y = "#f5c430"; B.put(BALL, [0, 0.1, 0], y, { s: [0.17, 0.12, 0.21] }); B.put(BALL, [0, 0.27, 0.1], y, { s: [0.112, 0.11, 0.112] }); B.put(BALL, [0, 0.17, -0.2], y, { r: [0.7, 0, 0], s: [0.07, 0.04, 0.1] }); B.put(BALL, [0, 0.25, 0.22], "#ef7a28", { s: [0.05, 0.022, 0.055] }); for (const s of [-1, 1]) { B.put(BALL8, [s * 0.062, 0.3, 0.19], "#1a1522", { s: [0.017, 0.02, 0.012] }); B.put(BALL, [s * 0.155, 0.13, -0.03], C(y, 0.9), { s: [0.04, 0.065, 0.11] }); } }),
  };
});
type Kits = ReturnType<typeof kits>;
const DRY: { k: keyof Kits; at: V3; ry: number }[] = [{ k: "post", at: [1.5, 0.08, -4.6], ry: -1.1 }, { k: "bench", at: [-1.6, 0.08, -3.3], ry: Math.PI / 2 }, { k: "apples", at: [1.5, 0.08, -8.2], ry: -1.45 }, { k: "greens", at: [1.48, 0.08, -8.85], ry: -1.65 }, { k: "apples", at: [1.52, 0.46, -8.5], ry: -1.5 }, { k: "greens", at: [-1.52, 0.08, -9.7], ry: 1.5 }, { k: "apples", at: [-1.5, 0.08, -10.35], ry: 1.7 }, { k: "bench", at: [1.62, 0.08, -14], ry: -Math.PI / 2 }, { k: "greens", at: [-1.5, 0.08, -18.6], ry: 1.4 }, { k: "post", at: [-1.52, 0.08, 0.2], ry: 1.2 }];
const AFLOAT: { k: keyof Kits; x: number; z: number; sink: number; flat?: boolean }[] = [{ k: "door", x: 0.95, z: -5.6, sink: 0.0, flat: true }, { k: "duck", x: -0.62, z: -3.9, sink: 0.04 }, { k: "post", x: -1.2, z: -9.5, sink: 0.12, flat: true }, { k: "chair", x: 1.25, z: -12, sink: 0.2 }, { k: "apples", x: -1.15, z: -14.5, sink: 0.14 }, { k: "duck", x: 0.5, z: -17.5, sink: 0.04 }, { k: "greens", x: 1.1, z: -20, sink: 0.14 }, { k: "door", x: -0.7, z: -22.6, sink: 0, flat: true }, { k: "apples", x: 1.3, z: -1.5, sink: 0.14 }];
/** water surface height at x, z */
export const waterY = (x: number, z: number, t: number, flood: number, rough: number): number => flood + (0.011 + 0.165 * rough) * (0.55 * Math.sin(z * 1.15 - t * 3.1 + 0.5 * Math.sin(x * 0.9 + t * 0.7)) + 0.28 * Math.sin(z * 2.3 + x * 1.1 - t * 4.3) + 0.17 * Math.sin(x * 2.1 - z * 0.8 + t * 2.9));
const cobbles = lazy(() => { // colour and relief from one height field of rounded stones
  const N = 512, h = new Float32Array(N * N), id = new Float32Array(N * N), K = 9;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x / N) * K, v = (y / N) * K; let a = 9, b = 9, c = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const r = Math.floor(v) + j, q = Math.floor(u + (r % 2 ? 0.5 : 0)) + i, rr = ((r % K) + K) % K, qq = ((q % K) + K) % K, s = qq * 7.1 + rr * 31.7, px = q - (r % 2 ? 0.5 : 0) + 0.5 + 0.34 * (hash(s) - 0.5), py = r + 0.5 + 0.3 * (hash(s + 3) - 0.5), d = Math.hypot(u - px, (v - py) * 1.1); if (d < a) { b = a; a = d; c = s; } else if (d < b) b = d; } const e = smooth(clamp01((b - a) * 2.6)); h[y * N + x] = e * (0.75 + 0.25 * (1 - a)); id[y * N + x] = c; }
  const mk = (f: (i: number, x: number, y: number, o: Uint8ClampedArray) => void, srgb: boolean) => { const t = canvasTex(N, N, (c) => { const im = c.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { f(y * N + x, x, y, im.data); im.data[(y * N + x) * 4 + 3] = 255; } c.putImageData(im, 0, 0); }, [2, 17]); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; };
  const map = mk((i, _x, _y, o) => { const k = 0.35 + 0.65 * h[i], c = hash(id[i] + 5), w = 0.8 + 0.4 * hash(id[i]); o[i * 4] = (104 + 34 * c) * k * w; o[i * 4 + 1] = (96 + 14 * c) * k * w; o[i * 4 + 2] = (138 - 12 * c) * k * w; }, true);
  const nor = mk((i, x, y, o) => { const g = (a: number, b: number) => h[((b + N) % N) * N + ((a + N) % N)], dx = (g(x + 1, y) - g(x - 1, y)) * 3.2, dy = (g(x, y + 1) - g(x, y - 1)) * 3.2, l = Math.hypot(dx, dy, 1); o[i * 4] = 128 - (127 * dx) / l; o[i * 4 + 1] = 128 + (127 * dy) / l; o[i * 4 + 2] = 128 + 127 / l; }, false);
  return new THREE.MeshStandardMaterial({ map, normalMap: nor, normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.5 });
});
/** a painting of each side of the street, which the water reflects */
const façade = lazy(() => [-1, 1].map((side) => {
  const W = 2048, Hh = 512, L = Z0 - Z1, X = (z: number) => ((Z0 - z) / L) * W, Y = (y: number) => Hh - (y / 7) * Hh;
  const t = canvasTex(W, Hh, (c) => {
    c.clearRect(0, 0, W, Hh);
    for (const r of rowsOf().filter((q) => q.side === side)) { const w = r.b.o.w, x0 = X(r.z + w / 2), x1 = X(r.z - w / 2), y1 = Y(r.b.wallTop), y2 = Y(r.b.top - 0.6); c.fillStyle = "#" + C(r.b.o.wall, 0.42).lerp(C("#2a2a66"), 0.45).getHexString(); c.fillRect(x0, y1, x1 - x0, Hh - y1); c.fillStyle = "#" + C(r.b.o.roof, 0.5).lerp(C("#2a2a66"), 0.4).getHexString(); c.beginPath(); if (r.b.o.gable) { c.moveTo(x0 - 5, y1); c.lineTo((x0 + x1) / 2, y2); c.lineTo(x1 + 5, y1); } else { c.moveTo(x0 - 5, y1); c.lineTo(x0 + 8, y2); c.lineTo(x1 - 8, y2); c.lineTo(x1 + 5, y1); } c.fill(); }
    for (const r of rowsOf().filter((q) => q.side === side)) for (const q of r.b.wins) { const x = X(r.z - side * -1 * 0 + (side < 0 ? -q.x : q.x)), y = Y(q.y), w = (q.w / L) * W, h = (q.h / 7) * Hh; c.save(); c.shadowColor = "#ff9a40"; c.shadowBlur = 22; c.fillStyle = q.k > 0.95 ? "#ffd27a" : "#ffb24e"; c.fillRect(x - w / 2, y - h / 2, w, h); c.restore(); }
    for (const [x, z] of LAMPS) if (Math.sign(x) === side) { const g = c.createRadialGradient(X(z), Y(2.4), 1, X(z), Y(2.4), 34); g.addColorStop(0, "#fff0c0"); g.addColorStop(0.22, "#ffc060"); g.addColorStop(1, "rgba(255,140,50,0)"); c.fillStyle = g; c.fillRect(X(z) - 40, Y(2.4) - 40, 80, 80); }
  });
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}));
const WX = [-60, -26, -12, -7, -4.2, -3, -2.3, ...Array.from({ length: 25 }).map((_, i) => -1.95 + (i * 3.9) / 24), 2.3, 3, 4.2, 7, 12, 26, 60], WZ = [...Array.from({ length: 170 }).map((_, i) => Z0 + 1 - (i * 36.4) / 169), -28.5, -30.5, -33, -36, -40, -46, -56, -75];
const Water: React.FC<{ t: number; flood: number; rough: number; flow: number; moon: number; sky: { top: string; mid: string; hor: string }; haze: THREE.Color; dens: number; pale?: [number, number, number, number]; paleC?: string }> = ({ t, flood, rough, flow, moon, sky, haze, dens, pale, paleC = "#d8cdb8" }) => {
  const nx = WX.length, nz = WZ.length;
  const g = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nx * nz * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nx * nz * 3), 3)); const ix: number[] = []; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; ix.push(a, a + 1, a + nx, a + 1, a + nx + 1, a + nx); } g.setIndex(ix); return g; }, []);
  const m = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: true, side: THREE.DoubleSide,
    uniforms: { top: { value: C("#000") }, mid: { value: C("#000") }, hor: { value: C("#000") }, haloC: { value: C("#c9d2ff") }, hd: { value: new THREE.Vector3(0, 0.35, -1).normalize() }, dip: { value: 0 }, haloK: { value: 0 }, milky: { value: 0 }, st: { value: 0 }, t: { value: 0 }, fl: { value: 0 }, ro: { value: 0 }, fw: { value: 0 }, mo: { value: 0 }, fL: { value: null }, fR: { value: null }, haze: { value: C("#000") }, dens: { value: 0.02 }, pale: { value: new THREE.Vector4() }, pc: { value: C("#fff") } },
    vertexShader: `varying vec3 vW,vN; void main(){ vN=normal; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${NZ} ${SKY} varying vec3 vW,vN; uniform float fl,ro,fw,mo,dens; uniform sampler2D fL,fR; uniform vec3 haze,pc; uniform vec4 pale;
      float rip(vec2 p){ return fb2(p*vec2(0.85,2.6)+vec2(t*0.10,-t*0.45))+0.30*vn(p*vec2(2.6,7.5)+vec2(t*0.4,-t*0.8)); }
      vec4 wall(vec3 P,vec3 R,float lod){ if(abs(P.x)>1.93) return vec4(0.0); float s=R.x<0.0?-1.0:1.0; float k=(s*1.9-P.x)/(abs(R.x)<1e-4?s*1e-4:R.x); vec3 H=P+R*k; if(H.z<${Z1.toFixed(2)}||H.z>${Z0.toFixed(2)}||H.y>7.0) return vec4(0.0); vec2 uv=vec2((${Z0.toFixed(2)}-H.z)/${(Z0 - Z1).toFixed(2)},H.y/7.0); float L=lod+min(3.0,k*0.10); return s<0.0?textureLod(fL,uv,L):textureLod(fR,uv,L); }
      void main(){ vec3 Vv=cameraPosition-vW; float D=length(Vv); vec3 V=Vv/D; vec2 q=vec2(vW.x,vW.z-fw); float e=0.05,n0=rip(q),n1=rip(q+vec2(e,0.0)),n2=rip(q+vec2(0.0,e)); float amp=mix(0.011,0.085,ro)/(1.0+D*0.03);
        vec3 N=normalize(vN+vec3(-(n1-n0)*0.9,0.0,-(n2-n0))/e*amp); if(dot(N,V)<0.02) N=normalize(N+V*(0.03-dot(N,V)));
        vec3 R=reflect(-V,N); R.y=abs(R.y)+0.004; R=normalize(R); vec3 sc=grad(R)*1.15; float lod=mix(1.6,3.6,ro);
        if(pale.w>0.0){ vec3 oc=vW-pale.xyz; float b=dot(oc,R),c=dot(oc,oc)-pale.w*pale.w,h=b*b-c; float a=smoothstep(-6.0,10.0,h)*step(b,0.0); vec3 pn=normalize(oc+R*(-b-sqrt(max(h,0.0)))); sc=mix(sc,pc*(0.32+0.5*max(0.0,dot(pn,normalize(vec3(0.2,0.7,0.65))))),a); }
        vec4 w1=wall(vW,R,lod),w2=wall(vW,normalize(R*vec3(1.0,1.35,1.0)),lod+0.6),w3=wall(vW,normalize(R*vec3(1.0,0.72,1.0)),lod+0.6); vec4 w=w1*0.5+w2*0.25+w3*0.25; vec3 refl=mix(sc,vec3(0.0),w.a)+w.rgb*w.a*mix(1.45,1.25,ro);
        float F=mix(0.30,0.16,ro)+0.72*pow(1.0-max(dot(N,V),0.0),3.0); float cr=(vW.y-fl)/(0.03+0.17*ro);
        vec3 deep=vec3(0.010,0.030,0.105),teal=vec3(0.035,0.21,0.34); vec3 body=mix(deep,teal,clamp(0.22+0.30*ro+0.55*ro*cr+0.35*(n0-0.6),0.0,1.0))*(0.55+0.65*mo);
        vec3 col=mix(body,refl,clamp(F,0.0,0.95)); float g1=max(dot(R,hd),0.0); col+=vec3(0.75,0.85,1.1)*mo*(pow(g1,260.0)*1.5+pow(g1,30.0)*0.08);
        float edge=smoothstep(0.34,0.02,1.9-abs(vW.x))*step(${Z1.toFixed(2)},vW.z); float fo=fb(q*vec2(2.6,1.9)+vec2(0.0,-t*0.25)),fi=fb(q*9.0+vec2(t*0.4,3.0)); float cap=ro*smoothstep(0.50,0.80,fo*0.72+0.24*cr+0.10)*smoothstep(0.26,0.62,fi+0.12*cr); float lace=ro*smoothstep(0.045,0.0,abs(fo-0.46))*0.35*fi; cap=max(cap,edge*(0.10+0.9*ro)*smoothstep(0.40,0.66,fi+0.25*edge)); cap=clamp(cap+lace,0.0,1.0);
        col=mix(col,vec3(0.50,0.60,0.80)*(0.62+0.5*mo),cap*0.92); col=mix(col,haze,1.0-exp(-pow(D*dens,2.0))); gl_FragColor=vec4(col,clamp(fl*7.0,0.0,1.0)); ${OUTC} }`,
  }), []);
  useLayoutEffect(() => {
    const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, e = 0.05;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = WX[i], z = WZ[j], f = Math.min(1, 9 / Math.max(9, Math.abs(z))) * (Math.abs(x) > 5 ? 0.3 : 1), y = waterY(x, z, t, flood, rough), k = j * nx + i; const a = -(waterY(x + e, z, t, flood, rough) - y) / e, c = -(waterY(x, z + e, t, flood, rough) - y) / e; p.setXYZ(k, x, y, z); n.setXYZ(k, a * f, 1, c * f); }
    p.needsUpdate = true; n.needsUpdate = true;
    const u = m.uniforms; u.top.value.set(sky.top); u.mid.value.set(sky.mid); u.hor.value.set(sky.hor); u.haloK.value = 0.5 * moon; u.t.value = t; u.fl.value = flood; u.ro.value = rough; u.fw.value = flow; u.mo.value = moon; [u.fL.value, u.fR.value] = façade(); u.haze.value.copy(haze); u.dens.value = dens; u.pale.value.set(...(pale ?? [0, 0, 0, 0])); u.pc.value.set(paleC);
  });
  return <mesh geometry={g} material={m} frustumCulled={false} renderOrder={5} />;
};
const pool = lazy(() => new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, "#ffb05a"); g.addColorStop(0.35, "#7a4420"); g.addColorStop(1, "#000000"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
/** one jump: up, down, a squash and a wobble. u = how far through it is, 0..1 */
const leap = (u: number, late: number) => { const q = clamp01((u - 0.24 * late) / 0.76), up = Math.max(0, Math.sin(Math.PI * clamp01(q / 0.62))), ld = clamp01((q - 0.62) / 0.38); return { y: 0.34 * up, sy: 1 + 0.07 * up - 0.13 * Math.sin(Math.PI * ld) * (1 - ld * 0.4) - (q > 0 && q < 0.08 ? 0.04 : 0), w: Math.sin(Math.PI * 2 * q) * (1 - q) }; };
const farLots = lazy(() => Array.from({ length: 26 }).map((_, i): Lot => ({ x: -21 + 1.75 * i + hash(i), z: -44 - 7 * hash(i * 3), peak: 2.3 + 1.7 * hash(i * 5), s: 1.5, ry: 0.4 * (hash(i * 7) - 0.5), i: i * 5 + 1, far: 1.4 })));
/** `hop` = 1 at the moment the foot lands, running down to 0: they jump, squash and settle, the far ones first. 0 and 1 both = standing still.
 *  `pale` = [x, y, z, radius] of a big pale thing standing in the sky, for the water to reflect. */
export const Street: React.FC<{ t: number; moon?: number; flood?: number; rough?: number; hop?: number; flow?: number; pale?: [number, number, number, number]; lamp?: number; children?: React.ReactNode }> = ({ t, moon = 1, flood = 0, rough = 0, hop = 0, flow = 0, pale, lamp = 1, children }) => {
  const sky = nightSky(moon), haze = mixC(sky.hor, "#6a56b0", 0.3).multiplyScalar(0.7), dens = 0.024, K = kits(), wet = flood > 0.02, hp = hop >= 1 ? 0 : clamp01(hop);
  useLayoutEffect(() => { uSnow.value = 0; });
  const J = (z: number, i: number) => leap(1 - hp, clamp01((z + 24) / 30) * 0.7 + 0.3 * hash(i * 3.3)), L = 27;
  return (
    <>
      <color attach="background" args={[sky.hor]} />
      <Fog color={"#" + haze.getHexString()} density={dens} />
      <Sky t={t} {...sky} halo={[0, 0.35, -1]} haloK={0.5 * moon} stars={1.15 - 0.3 * moon} milky={0.35 * (1 - moon)} />
      <NightLights moon={moon} target={[0, 1, -8]} size={15} dist={26} dir={[0.42, 1.25, -0.95]} fill={1.15} />
      <pointLight position={[-1.15, 2.2, 1.5 - 4]} color="#ffa24e" intensity={5.5 * lamp} distance={9} decay={1.6} /><pointLight position={[1.0, 2.3, -10.4]} color="#ffa24e" intensity={6.5} distance={11} decay={1.6} />
      <Hills z={-70} y={-0.6} h={7} seed={2} c={haze.clone().multiplyScalar(0.95)} /><Hills z={-58} y={-1} h={5} seed={5} c={haze.clone().multiplyScalar(0.78)} />
      <FarTown lots={farLots()} lit={0.4} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, -40]} receiveShadow><planeGeometry args={[120, 60]} /><meshStandardMaterial color="#343a63" roughness={0.9} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (Z0 + Z1) / 2 - 1]} material={cobbles()} receiveShadow><planeGeometry args={[4, Z0 - Z1 + 4]} /></mesh>
      {[-1, 1].map((s) => <group key={s}><mesh geometry={BOX} material={kerbM} position={[s * 1.72, 0.03, (Z0 + Z1) / 2]} scale={[0.7, 0.1, Z0 - Z1]} receiveShadow /></group>)}
      {rowsOf().map((r, i) => { const j = J(r.z, i); return <group key={i} position={[r.side * SX, j.y, r.z]} rotation={[0, -r.side * Math.PI / 2, 0.035 * j.w * (i % 2 ? 1 : -1)]} scale={[2 - j.sy, j.sy, 1]}><Thing b={r.b} /></group>; })}
      {LAMPS.map(([x, z], i) => { const j = J(z, i + 40); return <group key={i} position={[x, 0.06 + j.y * 1.2, z]} rotation={[0, 0, 0.1 * j.w]} scale={[1, j.sy, 1]}><Thing b={lampKit()} />{!wet && <mesh geometry={PLANE} material={pool()} rotation={[-Math.PI / 2, 0, 0]} position={[-0.25 * x, 0.03 - j.y * 1.2, 0.1]} scale={[3.6, 3.6, 1]} renderOrder={2} />}</group>; })}
      <Glows max={72} list={[...LAMPS.map(([x, z], i): Gl => ({ p: [x, 2.46 + J(z, i + 40).y, z], s: 1.25, c: "#ff9a42", k: 0.72 })), ...rowsOf().filter((r) => r.z < 1).flatMap((r) => r.b.wins.filter((q) => q.w > 0.4).slice(0, 3).map((q): Gl => ({ p: [r.side * (SX - 0.2), q.y, r.z + (r.side < 0 ? -q.x : q.x)], s: 0.95, c: "#ff8c36", k: 0.17 * q.k })))]} />
      {!wet && DRY.map((q, i) => { const j = J(q.at[2], i + 70); return <group key={i} position={[q.at[0], q.at[1] + 1.35 * j.y, q.at[2]]} rotation={[0.25 * j.w, q.ry + 0.3 * j.w, 0]} scale={[1, j.sy, 1]}><Thing b={K[q.k]} /></group>; })}
      {wet && AFLOAT.map((q, i) => { const z = Z1 + 1 + ((((q.z + flow * (0.85 + 0.22 * hash(i * 5)) - Z1 - 1) % L) + L) % L), x = q.x * (1 - 0.1 * rough) + 0.22 * Math.sin(flow * 0.35 + i * 2.1), e = 0.22, y = waterY(x, z, t, flood, rough), rx = -(waterY(x, z + e, t, flood, rough) - waterY(x, z - e, t, flood, rough)) / (2 * e), rz = (waterY(x + e, z, t, flood, rough) - waterY(x - e, z, t, flood, rough)) / (2 * e); return <group key={i} position={[x, y - q.sink * (q.k === "duck" ? 1 : 1), z]} rotation={[rx + 0.05 * Math.sin(t * 1.3 + i), i * 1.9 + 0.35 * flow * (hash(i) - 0.5) + 0.12 * Math.sin(t * 0.6 + i), rz + (q.k === "chair" ? 0.5 : 0.05 * Math.sin(t * 1.7 + i))]}><group rotation={q.flat ? [-Math.PI / 2 + (q.k === "post" ? 0.12 : 0), 0, 0] : [0, 0, 0]} position={q.k === "post" ? [0, 0.1, 0.5] : [0, 0, 0]} scale={q.k === "duck" ? 1.25 : 1}><Thing b={K[q.k]} /></group></group>; })}
      {wet && <Water t={t} flood={flood} rough={clamp01(rough)} flow={flow} moon={moon} sky={sky} haze={haze} dens={dens} pale={pale} />}
      <Mist color="#8a7fd8" list={Array.from({ length: 9 }).map((_, i): Wisp => ({ p: [-3.6 + 0.9 * i, flood + 0.5 + 0.5 * hash(i * 3), -21 - 6 * hash(i * 5)], s: 5 + 3 * hash(i), o: 0.2, r: i + t * 0.02 }))} />
      {children}
    </>
  );
};
const kerbM = std("#4b4a78", 0.8);

/* ================================================================ 5, 6. moving water ================================================================ */
const surge = lazy(() => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, transparent: true, uniforms: { t: { value: 0 }, haze: { value: C("#2a2560") }, dens: { value: 0.024 }, base: { value: 0 } },
  vertexShader: `attribute vec4 aQ; varying vec3 vW,vN; varying vec4 vQ; void main(){ vQ=aQ; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `${NZ} varying vec3 vW,vN; varying vec4 vQ; uniform float t,dens; uniform vec3 haze; void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN); if(dot(N,V)<0.0) N=-N; float a=vQ.x,v=vQ.y,f=vQ.z;
    vec2 q=vec2(a*2.2,v*3.4-t*1.9); float n=fb(q*vec2(1.6,0.55)),n2=fb(q*vec2(5.0,1.3)+7.0); N=normalize(N+vec3(n-0.5,n2-0.5,0.0)*0.55); float fr=pow(1.0-max(dot(N,V),0.0),2.2);
    vec3 deep=vec3(0.006,0.030,0.105),teal=vec3(0.014,0.150,0.255),lite=vec3(0.045,0.33,0.45); vec3 c=mix(deep,teal,smoothstep(0.05,0.8,v+0.3*(n-0.5))); c=mix(c,lite,smoothstep(0.62,1.08,v+0.22*(n2-0.5))*0.7); c*=1.0-0.62*vQ.w*smoothstep(0.35,0.72,v); c+=vec3(0.16,0.24,0.50)*fr*0.26; float sp=pow(max(dot(reflect(-V,N),normalize(vec3(0.3,0.75,0.5))),0.0),46.0); c+=vec3(0.7,0.8,1.0)*sp*0.5;
    float ln=smoothstep(0.055,0.0,abs(n2-0.47))*(0.35+0.65*n)*smoothstep(0.08,0.5,v)*0.42; float fo=clamp(max(ln,smoothstep(0.38,0.85,f+(n2-0.5)*0.95+(n-0.5)*0.4)),0.0,1.0); c=mix(c,vec3(0.56,0.66,0.86),fo); c=mix(c,haze,1.0-exp(-pow(length(cameraPosition-vW)*dens,2.0))); gl_FragColor=vec4(c,mix(0.95,1.0,fo)); ${OUTC} }`,
}));
const CLUMP = lazy(() => { const l = [[0, 0, 0, 0.62], [0.62, 0.12, 0.1, 0.42], [-0.55, 0.2, -0.12, 0.46], [0.15, 0.5, 0.2, 0.4], [-0.2, -0.3, 0.45, 0.4], [0.3, -0.35, -0.4, 0.36]].map(([x, y, z, r]) => { const g = ICO.clone(); g.scale(r, r, r); g.translate(x, y, z); return g; }); return mergeGeometries(l)!; });
const foamM = new THREE.MeshStandardMaterial({ color: "#cddaec", roughness: 1, emissive: "#6f86b8", emissiveIntensity: 0.3 }), dropM = new THREE.MeshStandardMaterial({ color: "#9fd0ea", roughness: 0.12, emissive: "#3f86b8", emissiveIntensity: 0.5 });
const CURL = new THREE.CatmullRomCurve3([[-2.3, -0.05], [-1.5, 0.13], [-0.9, 0.42], [-0.46, 0.77], [-0.1, 0.97], [0.22, 1.0], [0.47, 0.87], [0.57, 0.66], [0.49, 0.57], [0.38, 0.68], [0.19, 0.75], [0.03, 0.66], [-0.05, 0.45], [0.03, 0.22], [0.28, 0.06], [0.85, -0.06]].map(([z, y]) => new THREE.Vector3(0, y, z)), false, "centripetal");
/** a curling wall of water. Its foot is at y 0, its crest at y = h; the lip leans toward +z */
export const Wave: React.FC<{ t: number; z: number; h: number; w?: number }> = ({ t, z, h, w = 4 }) => {
  const nx = 44, ny = 60, prof = useMemo(() => CURL.getPoints(ny), []);
  const g = useMemo(() => { const g = new THREE.PlaneGeometry(1, 1, nx, ny); g.setAttribute("aQ", new THREE.BufferAttribute(new Float32Array((nx + 1) * (ny + 1) * 4), 4)); return g; }, []);
  const at = (x: number, q: THREE.Vector3): V3 => { const k = 1 + 0.07 * Math.sin(x * 1.6 + t * 2.3) + 0.045 * Math.sin(x * 3.7 - t * 3.1), l = smooth(clamp01((q.y - 0.3) / 0.6)), y = q.y * h * (1 + (k - 1) * l), dz = l * h * (0.10 * Math.sin(x * 2.1 + t * 2.9) + 0.05 * Math.sin(x * 5.2 - t * 4)) - 0.035 * h * x * x; return [x, y + 0.012 * h * Math.sin(q.z * 9 + x * 4 - t * 7) * (1 - l), z + q.z * h * (1 + 0.06 * Math.sin(x * 2.6 + t)) + dz]; };
  useLayoutEffect(() => { if (h < 0.03) return; const p = g.attributes.position as THREE.BufferAttribute, a = g.attributes.aQ as THREE.BufferAttribute; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = (i / nx - 0.5) * w, q = prof[j], k = j * (nx + 1) + i, tip = Math.exp(-(((j / ny - 0.52) / 0.045) ** 2)), foot = smooth((j / ny - 0.9) / 0.1), ridge = 0.45 * Math.exp(-(((j / ny - 0.37) / 0.08) ** 2)); p.setXYZ(k, ...at(x, q)); a.setXYZW(k, x, clamp01(q.y), Math.min(1, tip * 1.1 + foot * 0.9 + ridge), smooth((j / ny - 0.55) / 0.05)); } p.needsUpdate = true; a.needsUpdate = true; g.computeVertexNormals(); surge().uniforms.t.value = t; });
  if (h < 0.03) return null;
  const lip = prof[Math.round(ny * 0.52)], foam: Put[] = [], drops: Put[] = [];
  for (let i = 0; i < 190; i++) { const x = (((i * 0.618) % 1) - 0.5) * w, u = (t * (1.3 + hash(i)) + hash(i * 3)) % 1, r = i % 3 ? 1 : 0, b = r ? at(x, lip) : [x, 0.04 * h, z + 0.62 * h - 0.035 * h * x * x] as V3, s = h * (r ? 0.034 : 0.048) * (0.3 + hash(i * 7) ** 2 * 1.3) * Math.sin(Math.PI * (0.2 + 0.8 * u)); foam.push({ p: [b[0] + 0.05 * Math.sin(t * 5 + i), b[1] + h * (r ? 0.13 : 0.06) * (hash(i * 5) - 0.3) - (r ? h * 0.1 * u * u : 0), b[2] + h * (0.07 * (hash(i * 9) - 0.5) + (r ? 0.1 * u : 0.16 * u))], r: [i, i * 2, 0], s }); }
  for (let i = 0; i < 130; i++) { const u = (t * (1.1 + 0.7 * hash(i)) + hash(i * 3.7)) % 1, x = (hash(i * 5) - 0.5) * w, b = at(x, prof[Math.round(ny * 0.42)]), e = u * 0.8; drops.push({ p: [b[0] + 0.3 * (hash(i * 9) - 0.5) * e, b[1] + h * (0.55 + 0.6 * hash(i * 11)) * e - h * 1.5 * e * e, b[2] + h * (0.35 + 0.5 * hash(i * 13)) * e], s: h * 0.0085 * (0.3 + 1.2 * hash(i * 17) ** 2) * (1 - u * 0.6) }); }
  return <group><mesh geometry={g} material={surge()} frustumCulled={false} renderOrder={6} /><Many g={CLUMP()} m={foamM} list={foam} shadow={false} /><Many g={BALL8} m={dropM} list={drops} shadow={false} /><Mist color="#9db4e6" list={Array.from({ length: 12 }).map((_, i): Wisp => { const u = (t * 0.9 + hash(i)) % 1; return { p: [(i / 11 - 0.5) * w * 0.9, i % 2 ? h * (0.95 + 0.25 * u) : 0.2 * h, z + h * (i % 2 ? 0.1 - 0.4 * u : 0.85)], s: h * (0.4 + 0.4 * u), o: (i % 2 ? 0.4 : 0.2) * Math.sin(Math.PI * u), r: i + u }; })} /></group>;
};
/** a crown of water thrown up by something that just hit. a = seconds since */
export const Splash: React.FC<{ a: number; at: V3; s?: number }> = ({ a, at, s = 1 }) => {
  const nx = 180, ny = 18, g = useMemo(() => { const g = new THREE.PlaneGeometry(1, 1, nx, ny); g.setAttribute("aQ", new THREE.BufferAttribute(new Float32Array((nx + 1) * (ny + 1) * 4), 4)); return g; }, []);
  const u = a / 0.95, on = a > 0 && u < 1.25, R = 0.24 + 0.66 * (1 - Math.exp(-3.6 * a)), Hh = 1.25 * Math.max(0, 1 - (1 - Math.min(2, u * 2.1)) ** 2) * (u < 1 ? 1 : 0);
  const N = 17, tooth = (th: number) => { const q = (th / 6.2832) * N, i = Math.floor(q); return 0.70 + (0.16 + 0.24 * hash((i % N) * 3.7)) * (0.5 - 0.5 * Math.cos((q - i) * 6.2832)) + 0.06 * Math.sin(th * 3 + 1); };
  const rim = (th: number, v: number, k: number): V3 => { const r = R * (0.72 + 0.2 * v + 0.34 * v * v * (0.6 + 0.6 * u)) * (1 + 0.04 * Math.sin(th * 5 + 2)); return [r * Math.cos(th), Hh * v * lerp(1, k, v), r * Math.sin(th)]; };
  useLayoutEffect(() => { if (!on) return; const p = g.attributes.position as THREE.BufferAttribute, q = g.attributes.aQ as THREE.BufferAttribute; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const th = (i / nx) * 6.2832, v = j / ny, k = tooth(th); p.setXYZ(j * (nx + 1) + i, ...rim(th, v, k)); q.setXYZW(j * (nx + 1) + i, th * 1.6, v * 0.95, clamp01(0.05 + 0.95 * v ** 14 + 0.7 * (1 - v) ** 6 + 0.5 * u * u), 0); } p.needsUpdate = true; q.needsUpdate = true; g.computeVertexNormals(); surge().uniforms.t.value = a; });
  if (!on) return null;
  const drops: Put[] = Array.from({ length: 150 }).map((_, i) => { const th = i < 51 ? ((Math.floor(i / 3) + 0.5) / N) * 6.2832 : hash(i * 3) * 6.2832, d = 0.04 + 0.1 * hash(i * 5), e = Math.max(0, a - d), v = 1.0 + 1.3 * hash(i * 7), up = 3.1 + 2.7 * hash(i * 11), y = 0.25 + up * e - 5.2 * e * e; return { p: [(0.35 + v * e) * Math.cos(th), Math.max(-0.05, y), (0.35 + v * e) * Math.sin(th)], s: e <= 0 || y < -0.02 ? 0 : 0.026 * (0.25 + 1.2 * hash(i * 13) ** 2) * (1 - 0.4 * u) } as Put; });
  const foam: Put[] = Array.from({ length: 80 }).map((_, i) => { const th = (i / 80) * 6.2832 + hash(i), r = R * (0.86 + 0.28 * hash(i * 9) + 0.5 * u * hash(i * 3)); return { p: [r * Math.cos(th), 0.03 + 0.05 * hash(i * 7), r * Math.sin(th)], r: [i, i, 0], s: 0.075 * (0.3 + 1.1 * hash(i * 5)) * Math.min(1, a * 12) * Math.max(0, 1 - u * 0.78) } as Put; });
  if (Hh > 0.05) for (let i = 0; i < N * 3; i++) { const j = Math.floor(i / 3), m = i % 3, th = ((j + 0.5) / N) * 6.2832 + (m ? 0.05 * (hash(i) - 0.5) : 0), q = rim(th, 1, tooth(((j + 0.5) / N) * 6.2832)), o = 1 + 0.10 * m * (0.5 + u); drops.push({ p: [q[0] * o, q[1] + m * (0.10 + 0.22 * hash(i * 3)) * (0.4 + u), q[2] * o], s: [0.030, 0.019, 0.012][m] * (0.7 + 0.6 * hash(i * 7)) }); }
  return <group position={at} scale={s}>{Hh > 0.02 && <mesh geometry={g} material={surge()} frustumCulled={false} renderOrder={6} />}<Many g={BALL8} m={dropM} list={drops} max={210} shadow={false} /><Many g={CLUMP()} m={foamM} list={foam} shadow={false} /><Mist color="#a9bdea" list={Array.from({ length: 10 }).map((_, i): Wisp => { const th = i * 0.63; return { p: [R * 1.15 * Math.cos(th), 0.2 + 0.55 * u * hash(i), R * 1.15 * Math.sin(th)], s: (0.5 + 0.9 * u) , o: 0.5 * Math.max(0, 1 - u / 1.2) * Math.min(1, a * 14), r: i }; })} /></group>;
};

/* ================================================================ cloth: Pip's one blanket ================================================================ */
const starCloth = lazy(() => { const map = canvasTex(1024, 1024, (x) => { x.fillStyle = "#2a5fd0"; x.fillRect(0, 0, 1024, 1024); x.strokeStyle = "rgba(255,255,255,0.05)"; x.lineWidth = 2; for (let i = 0; i < 1024; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 1024); x.moveTo(0, i); x.lineTo(1024, i); x.stroke(); } for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const px = 110 + i * 161 + (j % 2 ? 62 : -8), py = 140 + j * 186; if (px > 70 && px < 954) { x.fillStyle = (i + j) % 3 ? "#ffd45e" : "#fff0c4"; star5(x, px, py, 44 + 14 * hash(i * 7 + j), 0.5 * (hash(i + j * 9) - 0.5)); } x.fillStyle = "#8fb4ff"; x.beginPath(); x.arc(px + 84, py + 78, 9, 0, 7); x.fill(); } x.strokeStyle = "#ffd98a"; x.lineWidth = 60; x.strokeRect(20, 20, 984, 984); x.strokeStyle = "#e8743c"; x.lineWidth = 7; x.setLineDash([26, 20]); x.strokeRect(62, 62, 900, 900); }); return new THREE.MeshPhysicalMaterial({ map, roughness: 0.92, side: THREE.DoubleSide, sheen: 0.7, sheenRoughness: 0.5, sheenColor: C("#7fa4ff"), emissive: C("#ffffff"), emissiveMap: map, emissiveIntensity: 0.06 }); });
const hemM = new THREE.MeshPhysicalMaterial({ color: "#f3c877", roughness: 0.9, sheen: 0.5, sheenColor: C("#ffe9b8") });
/** a rounded hem that follows the edge of a cloth grid */
const hemOf = (g: THREE.BufferGeometry, p: THREE.BufferAttribute, nx: number, ny: number, r: number, open = false) => {
  const id: number[] = []; const S2 = 2; if (!open) for (let i = 0; i < nx; i += S2) id.push(i); else for (let j = 0; j < 0; j++) id.push(j);
  for (let j = 0; j < ny; j += S2) id.push(j * (nx + 1) + nx); for (let i = nx; i > 0; i -= S2) id.push(ny * (nx + 1) + i); for (let j = ny; j > 0; j -= S2) id.push(j * (nx + 1)); if (open) id.push(0);
  const n = id.length, K = 6, need = (open ? n : n + 1) * (K + 1), P = (i: number) => new THREE.Vector3().fromBufferAttribute(p, id[(i + n) % n]);
  if (!g.attributes.position || g.attributes.position.count !== need) { g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(need * 3), 3)); const ix: number[] = []; const rows = open ? n - 1 : n; for (let i = 0; i < rows; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k; ix.push(a, a + K + 1, a + 1, a + 1, a + K + 1, a + K + 2); } g.setIndex(ix); }
  const q = g.attributes.position as THREE.BufferAttribute, up = new THREE.Vector3(0.13, 1, 0.21).normalize();
  for (let i = 0; i < (open ? n : n + 1); i++) { const c = P(i), a = open && i === 0 ? c.clone() : P(i - 1), b = open && i === n - 1 ? c.clone() : P(i + 1), d = b.sub(a).normalize(), u = up.clone().addScaledVector(d, -up.dot(d)).normalize(), v = d.clone().cross(u); for (let k = 0; k <= K; k++) { const h = (k / K) * 6.2832; q.setXYZ(i * (K + 1) + k, c.x + r * (u.x * Math.cos(h) + v.x * Math.sin(h)), c.y + r * (u.y * Math.cos(h) + v.y * Math.sin(h)), c.z + r * (u.z * Math.cos(h) + v.z * Math.sin(h))); } }
  q.needsUpdate = true; g.computeVertexNormals();
};
/** worn round his shoulders. Body space: put it in Fruit's `hat` */
export const Cape: React.FC<{ t: number; k?: number; swing?: number; wind?: number }> = ({ t, k = 1, swing = 0, wind = 0 }) => {
  const nx = 56, ny = 26, g = useMemo(() => new THREE.PlaneGeometry(1, 1, nx, ny), []), hem = useMemo(() => new THREE.BufferGeometry(), []), roll = useMemo(() => new THREE.BufferGeometry(), []);
  const neck = (th: number): THREE.Vector3 => { const c = Math.cos(th), y = 0.02 + 0.17 * c - 0.115 * (1 - c) * (1 - c) * 0.55, f = 1.075 * Math.sqrt(Math.max(0.05, 1 - (y / 0.46) ** 2)); return new THREE.Vector3(0.5 * f * Math.sin(th), y, -0.48 * f * c); }; // th 0 = middle of his back, pi = under his chin
  useLayoutEffect(() => {
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = (i / nx - 0.5) * 2, v = j / ny, wide = lerp(2.86, 1.5, smooth(clamp01(v / 0.16))) + 0.16 * smooth(clamp01((v - 0.35) / 0.65)), th = u * wide, n = neck(th), side = Math.abs(Math.sin(th));
      const len = 0.86 + 0.05 * Math.cos(th) - 0.10 * side, y = n.y - v * len + 0.015 * Math.cos(u * 20) * v, b = Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(y) / 0.49) ** 2)), flare = 0.10 + 0.24 * v * v + 0.035 * v, eq = y < 0 ? 1.075 : 1.075 * Math.max(b, Math.hypot(n.x / 0.5, n.z / 0.48) / 1.075);
      const fold = 0.052 * v * Math.sin(u * 17 + 0.6 * Math.sin(t * 2.1)) + 0.02 * v * Math.sin(u * 31 + 1), r = eq + (y < 0 ? 0.12 * smooth(v * 2) + flare * v : 0) + fold;
      let X = 0.5 * r * Math.sin(th), Z = -0.48 * r * Math.cos(th), Y = y; const w = v ** 1.35;
      X += swing * 0.3 * v * v; Z += 0.05 * swing * v * v * u; Y += 0.04 * Math.abs(swing) * v * v;
      Z -= wind * w * (0.62 + 0.16 * Math.cos(th)); Y += wind * w * (0.4 + 0.12 * Math.sin(t * 9 + u * 3)); X *= 1 - 0.16 * wind * w;
      const fl = (0.02 + 0.11 * wind) * v * Math.sin(v * 6.5 - t * (3 + 10 * wind) + u * 2.6); Z += fl; Y += 0.55 * fl * wind; X += 0.35 * fl * Math.sin(u * 4 + t * 5);
      const e = Math.sqrt((X / 0.5) ** 2 + (Y / 0.46) ** 2 + (Z / 0.48) ** 2), mn = 1.06; if (e < mn) { X *= mn / e; Y *= mn / e; Z *= mn / e; }
      p.setXYZ(j * (nx + 1) + i, X, Y, Z);
    }
    p.needsUpdate = true; g.computeVertexNormals(); hemOf(hem, p, nx, ny, 0.014, true);
    const pts = Array.from({ length: 41 }).map((_, i) => neck((i / 40 - 0.5) * 2 * 3.0)), tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.036, 8, false); roll.copy(tube); tube.dispose();
  });
  if (k <= 0.02) return null;
  const kn = neck(Math.PI);
  return (
    <group scale={k}>
      <mesh geometry={g} material={starCloth()} castShadow receiveShadow frustumCulled={false} /><mesh geometry={hem} material={hemM} castShadow frustumCulled={false} />
      <mesh geometry={roll} material={hemM} castShadow receiveShadow frustumCulled={false} />
      <group position={[kn.x, kn.y - 0.005, kn.z + 0.03]} rotation={[0.3, 0, 0.12 * swing]}><mesh geometry={BALL} material={hemM} scale={[0.052, 0.048, 0.045]} castShadow />{[-1, 1].map((s) => <group key={s}><mesh geometry={BALL} material={hemM} position={[s * 0.085, 0.012, 0]} rotation={[0, 0, s * 0.35]} scale={[0.065, 0.04, 0.024]} castShadow /><mesh geometry={BALL} material={hemM} position={[s * 0.045, -0.085, 0.005]} rotation={[0, 0, s * 0.42]} scale={[0.024, 0.07, 0.017]} castShadow /></group>)}</group>
    </group>
  );
};
/** the same blanket spread out. Its middle is at `at`, it lies in its own xz plane and curves down over a ball of radius `drape` */
export const Blanket: React.FC<{ t: number; at: V3; rot?: V3; w?: number; h?: number; drape?: number; flutter?: number }> = ({ t, at, rot = [0, 0, 0], w = 0.95, h = 0.75, drape = 0, flutter = 0 }) => {
  const nx = 36, ny = 28, g = useMemo(() => new THREE.PlaneGeometry(1, 1, nx, ny), []), hem = useMemo(() => new THREE.BufferGeometry(), []), big = Math.max(w, h);
  useLayoutEffect(() => {
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const x = (i / nx - 0.5) * w, z = (j / ny - 0.5) * h, d = Math.hypot(x, z), q = Math.atan2(z, x), e = clamp01(d / (0.5 * big)); let X = x, Y = 0, Z = z;
      if (drape > 0.01) { const a = d / drape, m = 1.35, s = a < m ? Math.sin(a) : Math.sin(m) + (a - m) * Math.cos(m) * 0.6, c = a < m ? Math.cos(a) : Math.cos(m) - (a - m) * Math.sin(m), D = drape + big * (0.02 + 0.03 * e * e * Math.abs(Math.sin(q * 4.5))); X = D * s * Math.cos(q); Z = D * s * Math.sin(q); Y = D * c - drape; }
      Y += big * (0.010 * (1 + Math.sin(x * 14 / big + 1) * Math.sin(z * 11 / big)) + 0.012 * e * e * (1 + Math.sin(q * 7 + 1)));
      if (flutter > 0) { Y += flutter * big * (0.09 * Math.sin(x * 7 / big - t * 11) * (0.35 + e) + 0.05 * Math.sin(z * 9 / big + t * 8.3)) - flutter * big * 0.18 * e * e; X *= 1 - 0.06 * flutter; Z *= 1 - 0.06 * flutter; }
      p.setXYZ(j * (nx + 1) + i, X, Y, Z);
    }
    p.needsUpdate = true; g.computeVertexNormals(); hemOf(hem, p, nx, ny, 0.014 * big);
  });
  if (w < 0.03 || h < 0.03) return null;
  return <group position={at} rotation={rot}><mesh geometry={g} material={starCloth()} castShadow receiveShadow frustumCulled={false} /><mesh geometry={hem} material={hemM} castShadow frustumCulled={false} /></group>;
};

/* ================================================================ 3, 4. the little bed, on the floor and at sea ================================================================ */
const TOP = 0.55, BW2 = 0.49, BL = 0.82, KEEL = 0.24; // mattress top, half width, half length, how deep it sits in water
export const BED: { at: V3; top: number } = { at: [0.86, 0, -0.84], top: TOP };
export const BED_TOP = TOP - KEEL;
const woodM = std("#a8683a", 0.5), woodD = std("#7d4a2a", 0.55), sheetM = std("#d9d2c4", 0.9), pillowM = std("#e2dbcc", 0.95), goldM = std("#e0ac48", 0.35, 0.6);
const patch = lazy(() => new THREE.MeshPhysicalMaterial({ roughness: 0.92, side: THREE.DoubleSide, sheen: 0.4, sheenColor: C("#ffd9b0"), map: canvasTex(1024, 1024, (x) => { const c = ["#d9574a", "#e8c98e", "#3f9c94", "#e89a3c", "#8f4f86", "#4f7fc0"]; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const s = 171; x.fillStyle = c[(i * 2 + j * 3 + ((i * j) % 2)) % 6]; x.fillRect(i * s, j * s, s, s); x.fillStyle = "rgba(255,255,255,0.22)"; const k = (i + 2 * j) % 3; if (k === 0) for (let a = 0; a < 9; a++) { x.beginPath(); x.arc(i * s + 38 + (a % 3) * 48, j * s + 38 + Math.floor(a / 3) * 48, 11, 0, 7); x.fill(); } if (k === 1) star5(x, i * s + 85, j * s + 88, 52); if (k === 2) for (let a = 0; a < 4; a++) x.fillRect(i * s + 12 + a * 42, j * s, 16, s); x.strokeStyle = "rgba(255,250,235,0.8)"; x.lineWidth = 4; x.setLineDash([15, 11]); x.strokeRect(i * s + 9, j * s + 9, s - 18, s - 18); x.setLineDash([]); x.strokeStyle = "rgba(30,10,20,0.35)"; x.lineWidth = 5; x.strokeRect(i * s, j * s, s, s); } }) }));
const bedKit = lazy(() => ({ frame: rbox(2 * BW2 + 0.08, 0.15, 2 * BL + 0.04, 0.035), mat: rbox(2 * BW2, 0.22, 2 * BL, 0.09), pillow: rbox(0.72, 0.2, 0.36, 0.095), head: (() => { const s = new THREE.Shape(), w = BW2 + 0.07; s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, 0.52); s.quadraticCurveTo(w * 0.62, 0.56, w * 0.52, 0.7); s.quadraticCurveTo(0, 0.96, -w * 0.52, 0.7); s.quadraticCurveTo(-w * 0.62, 0.56, -w, 0.52); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 2, curveSegments: 14 }); g.translate(0, 0, -0.025); return g; })(), foot: (() => { const s = new THREE.Shape(), w = BW2 + 0.07; s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, 0.2); s.quadraticCurveTo(0, 0.4, -w, 0.2); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 14 }); g.translate(0, 0, -0.025); return g; })(), moon: (() => { const s = new THREE.Shape(); s.absarc(0, 0, 0.13, 0.9, 5.4, false); s.absarc(0.06, 0, 0.1, 5.0, 1.3, true); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 20 }); })() }));
const quiltG = lazy(() => { // thrown back in a hurry: flat on top, over the edges, lumpy
  const nx = 46, ny = 40, g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position as THREE.BufferAttribute;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = j / ny, s = (i / nx - 0.5) * 2, a = Math.abs(s) * 0.76, top = BW2 + 0.015, over = Math.max(0, a - top), r = 0.05, x = Math.sign(s) * (a < top ? a : top + r * (1 - Math.exp(-over / r)) + 0.02 * Math.sin(v * 17 + s) * Math.min(1, over * 8)), z = lerp(-0.2 + 0.07 * Math.sin(s * 3 + 1), BL + 0.035, v), l = 0.02 * Math.sin(s * 5 + v * 7) + 0.022 * Math.sin(s * 9 - v * 11 + 2) + 0.05 * Math.exp(-(((s + 0.35) / 0.3) ** 2) - ((v - 0.45) / 0.3) ** 2) + 0.045 * Math.exp(-(((v - 0.04) / 0.07) ** 2)); const y = TOP + 0.03 + Math.max(-0.01, l) * (over > 0 ? Math.max(0, 1 - over * 6) : 1) - Math.max(0, over - 0.02) - (v > 0.96 ? (v - 0.96) * 1.6 : 0); p.setXYZ(j * (nx + 1) + i, x, y, z); }
  g.computeVertexNormals(); return g;
});
const Bed: React.FC = () => { const K = bedKit(); return (
  <group>
    <mesh geometry={K.frame} material={woodM} position={[0, 0.28, 0]} castShadow receiveShadow /><mesh geometry={K.mat} material={sheetM} position={[0, TOP - 0.11, 0]} castShadow receiveShadow />
    <mesh geometry={K.head} material={woodM} position={[0, 0.22, -BL - 0.05]} castShadow receiveShadow /><mesh geometry={K.foot} material={woodM} position={[0, 0.2, BL + 0.05]} castShadow receiveShadow />
    <mesh geometry={K.moon} material={goldM} position={[-0.02, 0.86, -BL - 0.01]} />{[[-0.27, 0.78], [0.25, 0.9], [0.3, 0.74]].map((q, i) => <mesh key={i} geometry={BALL} material={goldM} position={[q[0], q[1], -BL]} scale={0.018} />)}
    {[-1, 1].map((x) => [-1, 1].map((z) => <group key={`${x}${z}`}><mesh geometry={CYL} material={woodD} position={[x * (BW2 + 0.05), z < 0 ? 0.42 : 0.25, z * (BL + 0.05)]} scale={[0.042, z < 0 ? 0.84 : 0.5, 0.042]} castShadow /><mesh geometry={BALL} material={goldM} position={[x * (BW2 + 0.05), z < 0 ? 0.88 : 0.53, z * (BL + 0.05)]} scale={0.058} castShadow /></group>))}
    <mesh geometry={K.pillow} material={pillowM} position={[0.02, TOP + 0.12, -BL + 0.24]} rotation={[-0.42, 0.06, 0.03]} castShadow receiveShadow />
    <mesh geometry={quiltG()} material={patch()} castShadow receiveShadow />
  </group>
); };
/** the bed as a boat. `at` is on the water line, so BED_TOP is less than BED.top */
export const BedBoat: React.FC<{ t: number; at: V3; ry?: number; rx?: number; rz?: number; wake?: number }> = ({ t, at, ry = 0, rx = 0, rz = 0, wake = 0 }) => {
  const foam: Put[] = [], drops: Put[] = [], w = clamp01(wake);
  if (w > 0.02) {
    for (let i = 0; i < 150; i++) { const s = i % 2 ? 1 : -1, u = (t * 0.95 + hash(i * 3)) % 1, bow = i % 5 === 0, z = bow ? BL + 0.12 - 0.35 * u : lerp(BL, -3.1, u), x = bow ? (hash(i * 7) - 0.5) * 1.2 : s * (0.58 + 0.30 * u * 2.3 + 0.16 * (hash(i * 5) - 0.5) * (1 + u)); foam.push({ p: [x, 0.03 + 0.05 * Math.sin(t * 6 + i) + (bow ? 0.09 * Math.sin(Math.PI * u) : 0), z], r: [i, i * 2, 0], s: w * (bow ? 0.052 : 0.046) * (0.3 + 1.3 * hash(i * 11) ** 1.6) * Math.sin(Math.PI * Math.min(1, 0.15 + u)) * (1 + 0.5 * u) }); }
    for (let i = 0; i < 110; i++) { const u = (t * 1.7 + hash(i * 3.3)) % 1, s = i % 2 ? 1 : -1, e = u * 0.62, x0 = s * (0.15 + 0.42 * hash(i * 7)); drops.push({ p: [x0 + s * e * (0.9 + 1.2 * hash(i * 5)), 0.05 + e * (1.7 + 1.5 * hash(i * 9)) - 4.6 * e * e, BL + 0.1 + e * (0.5 - 1.1 * hash(i * 13))], s: w * 0.015 * (0.3 + 1.2 * hash(i * 17)) * (1 - 0.5 * u) }); }
  }
  return (
    <>
      <group position={at} rotation={[rx, ry, rz, "YXZ"]}><group position={[0, -KEEL, 0]}><Bed /></group></group>
      {w > 0.02 && <group position={at} rotation={[0, ry, 0]}><Many g={CLUMP()} m={foamM} list={foam} shadow={false} /><Many g={BALL8} m={dropM} list={drops} shadow={false} /><Mist color="#a9bdea" list={[-1, 1].flatMap((s) => [0, 1, 2].map((i): Wisp => { const u = (t * 1.6 + i / 3 + (s > 0 ? 0.17 : 0)) % 1; return { p: [s * (0.45 + 0.5 * u), 0.12 + 0.22 * Math.sin(Math.PI * u), BL - 0.1 - 0.6 * u], s: 0.35 + 0.45 * u, o: 0.4 * w * Math.sin(Math.PI * u), r: i + u }; }))} /></group>}
    </>
  );
};
const DX = -0.55, DW = 0.95, DH = 1.75, WZB = -1.7, RH = 2.5; // the door, the back wall, the ceiling
/** where the bolt's knob is, for his hand (world) */
export const boltAt = (bolt: number): V3 => [DX + 0.12 + 0.2 * bolt, 1.24, WZB + 0.17];
const wallM = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.94, map: canvasTex(512, 512, (x) => { x.fillStyle = "#a9506a"; x.fillRect(0, 0, 512, 512); x.fillStyle = "#b45a72"; for (let i = 0; i < 4; i++) x.fillRect(i * 128, 0, 64, 512); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const cx = i * 128 + 32 + (j % 2) * 64, cy = j * 128 + 64; if ((i + j) % 2) { x.fillStyle = "#f3cf8e"; star5(x, cx, cy, 15, 0.2); } else { x.fillStyle = "#ffe3b8"; x.beginPath(); x.arc(cx, cy, 15, 0.7, 5.6); x.quadraticCurveTo(cx - 8, cy, cx + 11, cy + 10); x.fill(); } } }, [0.8, 0.8]) }));
const floorM = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvasTex(512, 512, (x) => { for (let i = 0; i < 6; i++) { x.fillStyle = ["#94603a", "#865332", "#9d6840", "#8b5835"][i % 4]; x.fillRect(i * 86, 0, 86, 512); x.fillStyle = "rgba(40,16,8,0.6)"; x.fillRect(i * 86, 0, 3, 512); x.fillRect(i * 86, (hash(i) * 512) | 0, 86, 3); for (let k = 0; k < 9; k++) { x.fillStyle = "rgba(50,22,8,0.13)"; x.fillRect(i * 86 + 6 + hash(i * 9 + k) * 70, hash(i + k * 7) * 512, 2, 60 + 130 * hash(k)); } } }, [2, 2.4]) }));
const backG = lazy(() => { const s = new THREE.Shape(); s.moveTo(-1.5, 0); s.lineTo(1.5, 0); s.lineTo(1.5, RH); s.lineTo(-1.5, RH); s.closePath(); const h = new THREE.Path(); h.absarc(0.86, 1.92, 0.3, 0, 6.2832, true); s.holes.push(h); return new THREE.ShapeGeometry(s, 40); });
const lidKit = lazy(() => { // ceiling and roof in one piece; y 0 = top of the walls
  const B = new Bag(); B.box(3.36, 0.07, 4.1, [0, 0.05, 0.3], "#b98f86"); for (let i = 0; i < 5; i++) B.box(3.34, 0.13, 0.12, [0, -0.02 + 0.02, -1.45 + i * 0.86], "#6a3f2c", { round: 0.02 }); for (const s of [-1, 1]) B.box(0.14, 0.18, 4.2, [s * 1.64, 0.05, 0.3], "#6a3f2c", { round: 0.02 }); for (const s of [-1, 1]) B.box(3.4, 0.18, 0.14, [0, 0.05, 0.3 + s * 2.05], "#6a3f2c", { round: 0.02 });
  for (const s of [-1, 1]) for (let r = 0; r < 7; r++) for (let i = 0; i < 9; i++) { const u = (r + 0.5) / 7; B.box(0.41, 0.07, 0.46, [-1.68 + i * 0.42 + (r % 2 ? 0.1 : -0.05), 1.5 - 1.42 * u + 0.05, 0.3 + s * (2.35 * u)], C(TC[Math.floor(hash(r * 7 + i * 3 + s) * 5)], 0.85 + 0.3 * hash(r + i * 5)), { r: [s * 0.62, 0, 0] }); } for (const s of [-1, 1]) B.put(tri(4.4, 1.38, 0.08), [s * 1.62, 0.12, 0.3], "#a8526a", { r: [0, Math.PI / 2, 0] }); B.box(3.7, 0.13, 0.26, [0, 1.58, 0.3], "#74406a", { round: 0.05 });
  return B.done();
}), splinters = lazy(() => { const B = new Bag();
  for (let i = 0; i < 16; i++) B.box(0.03 + 0.05 * hash(i), 0.1 + 0.2 * hash(i * 3), 0.04, [-1.55 + i * 0.207, -0.12 - 0.05 * hash(i * 7), -1.72 + 3.9 * (i % 2)], i % 3 ? "#8a5a3a" : "#c9a79a", { r: [0, 0, 0.5 * (hash(i * 5) - 0.5)] });
  return B.done();
});
const toyKit = lazy(() => { const mk = (f: (B: Bag) => void) => { const B = new Bag(); f(B); return B.done(); }; return {
  blocks: mk((B) => { const c = ["#d9574a", "#3f9c94", "#e8b04a", "#4f7fc0"]; [[0, 0.075, 0, 0.1], [0.16, 0.075, 0.03, -0.2], [0.07, 0.225, 0.01, 0.3], [0.08, 0.37, 0.0, -0.1]].forEach(([x, y, z, r], i) => { B.box(0.145, 0.145, 0.145, [x, y, z], c[i], { r: [0, r, 0], round: 0.018 }); B.box(0.08, 0.08, 0.15, [x, y, z], "#f1e2c0", { r: [0, r, 0], round: 0.01 }); }); }),
  books: mk((B) => { [["#3f6fc0", 0.05, 0.26], ["#d9574a", 0.06, 0.23], ["#e8b04a", 0.045, 0.28], ["#3f9c94", 0.055, 0.24]].reduce((x, [c, w, h], i) => { B.box(w as number, h as number, 0.16, [x + (w as number) / 2, (h as number) / 2, 0], c as string, { r: [0, 0, i === 3 ? -0.12 : 0], round: 0.008 }); return x + (w as number) + 0.006 + (i === 2 ? 0.02 : 0); }, -0.15); }),
  boat: mk((B) => { B.box(0.24, 0.07, 0.1, [0, 0.05, 0], "#d9574a", { round: 0.03 }); B.box(0.015, 0.24, 0.015, [0, 0.19, 0], "#7a4d2b"); B.put(tri(0.17, 0.2, 0.01), [0.02, 0.1, 0.005], "#f1e2c0"); }),
  rocket: mk((B) => { B.put(CYL, [0, 0.19, 0], "#e6dcc8", { s: [0.075, 0.22, 0.075] }); B.put(new THREE.ConeGeometry(0.08, 0.14, 24), [0, 0.37, 0], "#d9574a"); B.put(BALL8, [0, 0.22, 0.066], "#4f9fd8", { s: [0.032, 0.032, 0.018] }); for (let i = 0; i < 3; i++) B.box(0.02, 0.13, 0.09, [0.085 * Math.sin(i * 2.09), 0.08, 0.085 * Math.cos(i * 2.09)], "#3f6fc0", { r: [0, i * 2.09, 0], round: 0.006 }); }),
}; });
const glassM = new THREE.MeshStandardMaterial({ color: "#1c2a68", emissive: "#22357f", emissiveIntensity: 0.5, roughness: 0.15 }), ironM = std("#5b5a72", 0.38, 0.75), creamM = std("#e2cfae", 0.7), doorM = std("#b8783f", 0.55), doorD = std("#96592e", 0.6), rugA = std("#2f8580", 1), rugB = std("#e8c98e", 1), shadeM = new THREE.MeshStandardMaterial({ color: "#ffd59a", emissive: "#ff9c3e", emissiveIntensity: 1.35, side: THREE.DoubleSide, roughness: 0.8 });
export const LAMP: V3 = [0.17, 0.9, -1.42];
/** `eye`: the round window over the bed (middle [0.86, 1.92, -1.7], radius 0.3) stands open, so something can look in through it */
export const Room: React.FC<{ t: number; lid?: number; moon?: number; shake?: number; bolt?: number; eye?: boolean; children?: React.ReactNode }> = ({ t, lid = 0, moon = 1, shake = 0, bolt = 1, eye = false, children }) => {
  const L = clamp01(lid), open = smooth(clamp01(L / 0.55)), m = moon * open, sky = nightSky(moon), T = toyKit(), r = (i: number, a = 1) => shake * a * Math.sin(t * (47 + 9 * hash(i)) + i * 2.1), hopY = (i: number) => shake * 0.03 * Math.abs(Math.sin(t * (21 + 6 * hash(i * 3)) + i)), fall = L * 0.95;
  useLayoutEffect(() => { uSnow.value = 0; });
  const nails: Put[] = L > 0.01 && L < 0.999 ? Array.from({ length: 46 }).map((_, i) => { const e = Math.max(0, fall - 0.12 * hash(i)), s = i % 2 ? 1 : -1; return { p: [i % 4 < 2 ? s * (1.42 - 0.3 * hash(i * 3)) : -1.4 + 2.8 * hash(i * 5), RH + 0.05 + (0.5 + hash(i * 7)) * e - 4.9 * e * e, i % 4 < 2 ? -1.6 + 3 * hash(i * 9) : WZB + 0.12 + 0.5 * hash(i * 11)], r: [i + 9 * e, i, 7 * e], s: [0.012, 0.075, 0.012] }; }) : [];
  const tiles: Put[] = L > 0.01 ? Array.from({ length: 9 }).map((_, i) => { const e = Math.max(0, fall - 0.05 - 0.1 * hash(i * 3)), y = RH + 0.12 + 0.4 * e - 4.9 * e * e, dn = y < 0.05; return { p: [-1.3 + 0.33 * i + 0.2 * hash(i), Math.max(0.05, y), (i % 3 === 0 ? 0.7 : WZB + 0.35) + 0.5 * hash(i * 5) + 0.3 * e], r: dn ? [0.08, i * 1.3, 0.1] : [5 * e + i, i, 4 * e], s: [0.28, 0.05, 0.32], c: C(TC[i % 5]) }; }) : [];
  return (
    <>
      <color attach="background" args={[sky.hor]} />
      <Sky t={t} {...sky} halo={[0, 0.8, -1]} haloK={0.5 * moon} stars={1.1} milky={0.3} />
      <RoomLight k={0.12} />
      <hemisphereLight args={["#b9a2e6", "#8a4a38", 0.5 - 0.08 * open]} />
      <Sun target={[0, 0.8, -0.4]} dir={[lerp(-0.7, 0.55, m), lerp(1.0, 1.5, m), lerp(1.35, -0.75, m)]} size={2.9} dist={7} color={"#" + mixC("#ffd9b4", "#bccdff", m).getHexString()} intensity={lerp(0.75, 2.3 * moon, open)} />
      <directionalLight position={[-1.4, 2.0, 5]} color={m > 0.4 ? "#d3cbff" : "#ffd8b8"} intensity={0.55} />
      <pointLight position={[LAMP[0], LAMP[1] + 0.12, LAMP[2] + 0.2]} color="#ffa04e" intensity={2.7 * (1 - 0.25 * m) * (1 - 0.25 * shake * Math.abs(Math.sin(t * 31)))} distance={5.5} decay={1.6} /><pointLight position={[-0.5, 1.9, 1.3]} color="#ffb478" intensity={1.5 * (1 - 0.6 * m)} distance={5} decay={1.5} />
      {/* shell of the room */}
      <mesh geometry={backG()} material={wallM()} position={[0, 0, WZB]} receiveShadow />
      {[-1, 1].map((s) => <group key={s}><mesh material={wallM()} position={[s * 1.5, RH / 2, 0.3]} rotation={[0, -s * Math.PI / 2, 0]} scale={[4, RH, 1]} geometry={sideG()} receiveShadow /><mesh geometry={BOX} material={creamM} position={[s * 1.48, 0.09, 0.3]} scale={[0.04, 0.18, 4]} /><mesh geometry={BOX} material={doorD} position={[s * 1.55, RH + 0.01, 0.3]} scale={[0.16, 0.09, 4]} /></group>)}
      <mesh geometry={BOX} material={creamM} position={[0, 0.09, WZB + 0.02]} scale={[3, 0.18, 0.04]} receiveShadow /><mesh geometry={BOX} material={doorD} position={[0, RH + 0.01, WZB - 0.05]} scale={[3.2, 0.09, 0.16]} />
      {L > 0.02 && Array.from({ length: 14 }).map((_, i) => <mesh key={i} geometry={BOX} material={i % 2 ? doorD : creamM} position={[-1.45 + i * 0.223, RH + 0.06 + 0.05 * hash(i), WZB - 0.03]} rotation={[0, 0, 0.5 * (hash(i * 3) - 0.5)]} scale={[0.03 + 0.04 * hash(i * 5), 0.08 + 0.12 * hash(i * 7), 0.03]} />)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={floorM()} position={[0, 0, 0.5]} receiveShadow><planeGeometry args={[3, 4.4]} /></mesh>
      <mesh geometry={DISC48} material={rugA} rotation={[-Math.PI / 2, 0, 0]} position={[-0.42, 0.012, -0.1]} scale={[0.86, 0.86, 1]} receiveShadow />{[0.76, 0.5, 0.24].map((q, i) => <mesh key={q} rotation={[-Math.PI / 2, 0, 0]} position={[-0.42, 0.015 + i * 0.001, -0.1]} material={rugB} receiveShadow><ringGeometry args={[q - 0.05, q, 48]} /></mesh>)}
      {/* the door and its enormous bolt */}
      <group position={[DX, 0, WZB]} rotation={[0, 0.006 * r(1), 0]}>
        <mesh geometry={BOX} material={creamM} position={[0, DH / 2 + 0.03, 0.02]} scale={[DW + 0.18, DH + 0.12, 0.06]} castShadow receiveShadow />
        {[0, 1, 2, 3, 4].map((i) => <mesh key={i} geometry={plankG()} material={i % 2 ? doorM : plankM} position={[(i - 2) * (DW / 5), DH / 2, 0.07]} castShadow receiveShadow />)}
        {[0.32, 1.48].map((y) => <group key={y}><mesh geometry={BOX} material={doorD} position={[0, y, 0.105]} scale={[DW - 0.04, 0.13, 0.03]} castShadow /><mesh geometry={BOX} material={ironM} position={[-DW / 2 + 0.17, y, 0.125]} scale={[0.32, 0.06, 0.02]} castShadow /></group>)}
        <mesh geometry={BALL} material={goldM} position={[0.35, 0.82, 0.14]} scale={0.048} castShadow />
        <group position={[0, 1.24 + 0.012 * r(2), 0.13]}><mesh geometry={BOX} material={ironM} position={[0.12, 0, -0.012]} scale={[0.56, 0.17, 0.03]} castShadow />{[-0.06, 0.32].map((x) => <mesh key={x} geometry={BOX} material={doorD} position={[x, 0, 0.03]} scale={[0.055, 0.15, 0.09]} castShadow />)}
          <group position={[0.2 * bolt, 0, 0.03]}><mesh geometry={CYL} material={goldM} position={[0.13, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.038, 0.62, 0.038]} castShadow /><mesh geometry={CYL} material={goldM} position={[0.12, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]} scale={[0.016, 0.09, 0.016]} /><mesh geometry={BALL} material={goldM} position={[0.12, 0, 0.115]} scale={0.036} castShadow /></group>
          <mesh geometry={BOX} material={ironM} position={[DW / 2 + 0.085, 0, 0.0]} scale={[0.11, 0.17, 0.14]} castShadow />
        </group>
      </group>
      {/* the round window, a shelf, the lamp on its stool */}
      <group position={[0.86, 1.92, WZB]}><mesh material={creamM} castShadow><torusGeometry args={[0.31, 0.045, 10, 40]} /></mesh>{!eye && <><mesh position={[0, 0, -0.05]} material={glassM}><circleGeometry args={[0.31, 40]} /></mesh><mesh geometry={BOX} material={creamM} scale={[0.6, 0.03, 0.03]} /><mesh geometry={BOX} material={creamM} scale={[0.03, 0.6, 0.03]} /></>}</group>
      <group position={[0.86, 1.36, WZB + 0.1]} rotation={[0, 0, 0.012 * r(3)]}><mesh geometry={BOX} material={doorD} scale={[0.94, 0.035, 0.2]} castShadow receiveShadow /><group position={[-0.24, 0.018 + hopY(1), 0]} rotation={[0, 0, 0.05 * r(4)]}><mesh geometry={T.books.solid} material={solidM} castShadow /></group><group position={[0.13, 0.018 + hopY(2), 0]} rotation={[0, 0.3, 0.09 * r(5)]}><mesh geometry={T.boat.solid} material={solidM} castShadow /></group><group position={[0.36, 0.018 + hopY(3), 0]} scale={0.62} rotation={[0, 0, 0.1 * r(6)]}><mesh geometry={T.rocket.solid} material={solidM} castShadow /></group></group>
      <group position={[LAMP[0], 0, LAMP[2]]}><mesh geometry={CYL} material={woodM} position={[0, 0.46, 0]} scale={[0.15, 0.04, 0.15]} castShadow receiveShadow />{[0, 1, 2].map((i) => <mesh key={i} geometry={CYL} material={woodD} position={[0.09 * Math.sin(i * 2.1), 0.22, 0.09 * Math.cos(i * 2.1)]} scale={[0.018, 0.44, 0.018]} castShadow />)}<group position={[0, 0.48 + hopY(4), 0]} rotation={[0.03 * r(7), 0, 0.07 * r(8)]}><mesh geometry={BALL} material={goldM} position={[0, 0.07, 0]} scale={[0.065, 0.07, 0.065]} castShadow /><mesh geometry={CYL} material={goldM} position={[0, 0.18, 0]} scale={[0.012, 0.14, 0.012]} /><mesh material={shadeM} position={[0, 0.33, 0]}><cylinderGeometry args={[0.075, 0.15, 0.2, 28, 1, true]} /></mesh></group></group>
      <Glows max={2} list={[{ p: [LAMP[0], 0.8, LAMP[2] + 0.1], s: 0.75, c: "#ff9238", k: 0.42 }]} />
      {/* toys */}
      <group position={[-1.2, hopY(5), -0.95]} rotation={[0, 0.5, 0.02 * r(9)]}><mesh geometry={T.blocks.solid} material={solidM} castShadow receiveShadow /></group><group position={[-1.22, hopY(6), 0.2]} rotation={[0, 0.4, 0.05 * r(10)]}><mesh geometry={T.rocket.solid} material={solidM} castShadow /></group>
      <mesh geometry={BALL} material={ballM()} position={[-0.98 + 0.02 * r(11), 0.13 + hopY(7), -0.52]} rotation={[0.4, 0.3 + 0.1 * r(12), 0.2]} scale={0.13} castShadow />
      <group position={[-1.27, 1.42, WZB + 0.03]} rotation={[0, 0, 0.05 + 0.05 * r(13)]}><mesh geometry={BOX} material={goldM} scale={[0.3, 0.38, 0.03]} castShadow /><mesh geometry={PLANE} position={[0, 0, 0.018]} scale={[0.24, 0.32, 1]} material={picM()} /></group>
      <group position={BED.at} rotation={[0, 0, 0.004 * r(14)]}><Bed /></group>
      {/* the lid */}
      <group position={[0, RH + 0.05 + 8.2 * L ** 1.35 + 0.02 * r(15) * (L < 0.02 ? 1 : 0), WZB - 1.6 * L * L]} rotation={[-0.95 * smooth(L), 0, 0.05 * Math.sin(L * 9)]}><group position={[0, 0, -WZB]}><mesh geometry={lidKit().solid} material={solidM} />{L > 0.02 && <mesh geometry={splinters().solid} material={solidM} />}<mesh geometry={CYL} material={ironM} position={[-0.2, -0.16, 0.2]} scale={[0.008, 0.3, 0.008]} /></group></group>
      {nails.length > 0 && <Many g={BOX} m={ironM} list={nails} max={46} />}{tiles.length > 0 && <Many g={BOX} m={roofTileM} list={tiles} tint />}
      {(L > 0.01 && L < 0.99 || shake > 0.05) && <Mist color={m > 0.3 ? "#b9b6e2" : "#d8b8a4"} list={Array.from({ length: 16 }).map((_, i): Wisp => ({ p: [-1.4 + 2.8 * hash(i * 3), RH - 0.1 - (0.5 + 1.0 * hash(i * 5)) * (L > 0.01 ? fall * 1.3 : 0.12) , i % 3 ? WZB + 0.25 : -1 + 1.8 * hash(i * 7)], s: 0.45 + 0.8 * L, o: L > 0.01 ? 0.5 * (1 - L) : 0.16 * shake, r: i }))} />}
      <Many g={BALL8} m={moteM} shadow={false} list={Array.from({ length: 60 }).map((_, i): Put => ({ p: [2.8 * md(hash(i) + 0.012 * t * (hash(i * 2) - 0.5)), 1.35 + 2.1 * md(hash(i * 3) - 0.02 * t), -0.4 + 2.4 * md(hash(i * 5))], s: 0.0045 * (0.5 + hash(i * 7)) * (0.6 + 0.4 * Math.sin(t * 1.7 + i)) }))} />
      {children}
    </>
  );
};
const moteM = new THREE.MeshBasicMaterial({ color: "#ffdcae", transparent: true, opacity: 0.55, depthWrite: false }), DISC48 = new THREE.CircleGeometry(1, 48), plankG = lazy(() => rbox(DW / 5 - 0.008, DH, 0.05, 0.014)), plankM = std("#aa6c38", 0.55);
const sideG = lazy(() => { const g = new THREE.PlaneGeometry(1, 1), u = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * 4, u.getY(i) * RH); return g; });
const ballM = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.4, map: canvasTex(256, 64, (x) => { ["#d9574a", "#f1e2c0", "#4f7fc0", "#f1e2c0", "#e8b04a", "#f1e2c0"].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * 43, 0, 44, 64); }); }) }));
const picM = lazy(() => new THREE.MeshStandardMaterial({ roughness: 0.8, map: canvasTex(192, 256, (x) => { x.fillStyle = "#27306e"; x.fillRect(0, 0, 192, 256); x.fillStyle = "#ffe3a0"; x.beginPath(); x.arc(104, 92, 46, 0, 7); x.fill(); x.fillStyle = "#3f8f74"; x.beginPath(); x.ellipse(60, 262, 130, 70, 0, 0, 7); x.fill(); x.fillStyle = "#ff8a2c"; x.beginPath(); x.arc(70, 180, 17, 0, 7); x.fill(); }) }));

/* ================================================================ 7. above the clouds ================================================================ */
const GAPS: [number, number, number][] = [[3.4, 2.6, 2.3], [-5.4, -3.5, 2.6], [6.6, -11, 3.4], [-8.5, -23, 5], [2.5, -34, 6]];
const CT = 36, CN = 512;
/** one tile of cloud tops: r = heaped round billows, g = fine fluff */
const billow = lazy(() => {
  const d = new Uint8Array(CN * CN * 4), oct = (x: number, z: number, n: number, k: number, s: number) => { const c = CT / n, i = Math.floor(x / c), j = Math.floor(z / c); let m = 0, m2 = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const wi = (((i + a) % n) + n) % n, wj = (((j + b) % n) + n) % n, q = wi * 12.7 + wj * 78.2 + s, px = (i + a + 0.15 + 0.7 * hash(q)) * c, pz = (j + b + 0.15 + 0.7 * hash(q + 3)) * c, r = c * 0.92 * (0.62 + 0.5 * hash(q + 7)), e = 1 - ((x - px) ** 2 + (z - pz) ** 2) / (r * r); if (e > 0) { const v = Math.sqrt(e) * r * k; if (v > m) { m2 = m; m = v; } else if (v > m2) m2 = v; } } return m + 0.2 * m2; };
  for (let y = 0; y < CN; y++) for (let x = 0; x < CN; x++) { const u = (x / CN) * CT, v = (y / CN) * CT, a = oct(u, v, 6, 0.34, 1), b = oct(u, v, 14, 0.36, 40), c = oct(u, v, 34, 0.38, 90), k = (y * CN + x) * 4; d[k] = Math.min(255, ((a + b * 0.9 + c * 0.8) / 3.8) * 255); d[k + 1] = Math.min(255, ((b * 0.6 + c * 1.5) / 1.35) * 255); d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, CN, CN, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapNearestFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
});
const screenG = lazy(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); return g; });
export const Above: React.FC<{ t: number; moon?: number; children?: React.ReactNode }> = ({ t, moon = 1, children }) => {
  const sky = { top: "#020519", mid: "#0f1856", hor: "#5557b8" };
  const m = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: true,
    uniforms: { t: { value: 0 }, mo: { value: 1 }, hT: { value: null }, hor: { value: C(sky.hor) }, gp: { value: GAPS.map((g) => new THREE.Vector3(...g)) } },
    vertexShader: `varying vec3 vD; void main(){ vD=transpose(mat3(viewMatrix))*vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.0); gl_Position=vec4(position.xy,0.0,1.0); }`,
    fragmentShader: `${NZ} varying vec3 vD; uniform float t,mo; uniform vec3 hor; uniform sampler2D hT; uniform vec3 gp[5]; uniform mat4 projectionMatrix;
      float base(vec2 p){ float d=max(0.0,length(p-vec2(0.0,9.0))-6.0); return -6.25-d*d/640.0-0.0060*p.x*p.x*smoothstep(12.0,-28.0,p.y); }
      float gap(vec2 p){ float m=0.0,w=(textureLod(hT,p/27.0+0.4,1.0).r-0.6)*0.9; for(int i=0;i<5;i++){ float q=length((p-gp[i].xy)*vec2(1.0,0.45))/gp[i].z+w; m=max(m,1.0-smoothstep(0.15,1.35,q)); } return m; }
      float H(vec2 p,float l){ float g=gap(p); p+=vec2(t*0.05,0.0); float a=textureLod(hT,p/36.0,l).r,b=textureLod(hT,mat2(0.8,0.6,-0.6,0.8)*p/79.0,l).r,f=textureLod(hT,p/9.7+0.3,l).g; return (smoothstep(0.22,0.95,a)*2.4+smoothstep(0.22,0.95,b)*2.1+(f-0.45)*0.36)*(1.0-0.36*g); }
      float b2(vec2 p){ return fb2(p*0.9+5.0); }
      void main(){ vec3 rd=normalize(vD),ro=cameraPosition; if(rd.y>-0.004) discard; float s=0.4,T=1.0,ds=0.1,dep=-1.0,sp=0.0,dp=-1.0; vec3 c=vec3(0.0); vec3 L=normalize(vec3(0.30,0.60,-0.74)); s+=0.12*h21(gl_FragCoord.xy);
        for(int i=0;i<96;i++){ vec3 p=ro+rd*s; float b=base(p.xz),a=p.y-b; if(s>120.0||T<0.03) break; if(a>4.7){ sp=max(0.12,(a-4.7)/(-rd.y+0.02)); dp=-1.0; s+=sp; continue; }
          float l=max(0.0,log2(s*0.030)); float h=H(p.xz,l),d=h-a;
          if(d>0.0&&dp<0.0&&T>0.99&&sp>0.0){ s-=sp*d/(d-dp); sp=0.0; dp=0.0; continue; }
          if(d>-0.002){ d=max(d,0.02); ds=0.10+0.011*s; float al=1.0-exp(-ds*min(1.0,d*2.6)*5.5); if(T*al>0.012){ float o=max(0.0,H(p.xz+L.xz*0.55,l)-a-L.y*0.55)+0.75*max(0.0,H(p.xz+L.xz*1.7,l)-a-L.y*1.7); float e=0.16+0.012*s; vec3 N=normalize(vec3(-(H(p.xz+vec2(e,0.0),l)-h)/e,0.9,-(H(p.xz+vec2(0.0,e),l)-h)/e)); float nl=max(0.0,dot(N,L)); float lit=exp(-o*1.5)*(0.18+0.95*nl*nl); float am=smoothstep(0.4,4.0,a); vec3 q=vec3(0.0,0.6,0.0)-p; float d2=dot(q,q); vec3 qn=q/sqrt(d2); float oc=exp(-1.6*max(0.0,H(p.xz+qn.xz*0.7,l)-a-max(0.25,qn.y)*0.7));
              vec3 k=mix(vec3(0.007,0.009,0.065),vec3(0.030,0.036,0.18),am)*(0.65+0.35*N.y)+vec3(0.44,0.53,1.0)*lit*(0.22+0.78*am)*(0.10+0.88*mo)+vec3(1.0,0.76,0.50)*mo*oc*(0.25+0.75*max(0.0,dot(N,qn)))*2.0/(5.0+d2*0.42)*(0.35+0.65*am);
              float gg=gap(p.xz); if(gg>0.02){ vec2 g=p.xz*3.1,id=floor(g),fr=fract(g)-0.5; float r=h21(id+3.0); vec2 j=(vec2(h21(id+9.0),h21(id+17.0))-0.5)*0.55; float pt=smoothstep(0.30,0.02,length(fr-j))*step(r,0.55)*(0.8+0.2*sin(t*2.0+r*40.0)); k=mix(k,vec3(0.17,0.07,0.09)+vec3(0.80,0.33,0.09)*(0.30+0.95*b2(p.xz))+vec3(2.2,1.25,0.45)*pt,smoothstep(0.30,0.95,gg)*0.92); k+=vec3(0.95,0.38,0.11)*smoothstep(0.02,0.5,gg)*(1.0-smoothstep(0.4,1.0,gg))*0.42; } float hz=1.0-exp(-pow(s*0.0195,2.2)); c+=T*al*mix(k,hor,hz); }
            T*=1.0-al; if(dep<0.0&&T<0.6) dep=s; s+=ds; }
          else { sp=max(0.07+0.0075*s,-d*0.5); dp=d; s+=sp; } }
        float A=1.0-T; if(A<0.01) discard; vec4 cp=projectionMatrix*viewMatrix*vec4(ro+rd*(dep<0.0?s:dep),1.0); gl_FragDepth=clamp(cp.z/cp.w*0.5+0.5,0.0,0.999999); gl_FragColor=vec4(c/A,A); ${OUTC} }`,
  }), []);
  useLayoutEffect(() => { m.uniforms.t.value = t; m.uniforms.mo.value = moon; m.uniforms.hT.value = billow(); });
  const puffs = useMemo((): Pf[] => Array.from({ length: 16 }).map((_, i) => { const a = -0.35 + (i / 15) * 3.84, r = 2.3 + 1.5 * hash(i * 3); return { p: [r * Math.cos(a), -3.35 + 0.35 * hash(i * 5), r * Math.sin(a) * 0.9], r: 0.75 + 0.5 * hash(i * 7), o: 0.5, s: hash(i * 9) }; }), []);
  return (
    <>
      <color attach="background" args={[sky.hor]} />
      <Sky t={t} {...sky} dip={-0.14} halo={[0, 0.0, -1]} haloK={0.22 * moon} haloC="#a9b0ff" milky={0.72} stars={1.35} />
      <NightLights moon={moon} target={[0, 0, 0]} size={6} dist={14} dir={[0.5, 1.15, -0.85]} fill={1.1} />
      <directionalLight position={[-6, -5, 5]} color="#7f78ff" intensity={0.55} />
      <mesh geometry={screenG()} material={m} frustumCulled={false} renderOrder={3} />
      <Clouds t={t} list={puffs.map((q) => ({ ...q, p: [q.p[0] + 0.12 * Math.sin(t * 0.2 + q.s * 9), q.p[1], q.p[2]] as V3 }))} lit="#8d8ccc" shade="#1f2262" light={[0.0, 0.95]} max={16} near={[2, 6]} />
      <Glows max={12} list={[{ p: [0, 0, -5.5], s: 10, c: "#8f8cff", k: 0.16 * moon }, ...GAPS.map(([x, z, r]): Gl => ({ p: [x, -4.2 - Math.max(0, Math.hypot(x, z - 9) - 6) ** 2 / 640, z], s: r * 1.7, c: "#ff8a34", k: 0.14 }))]} />
      {children}
    </>
  );
};
