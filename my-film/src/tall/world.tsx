/* "Every time Pip helps someone, he shrinks": the funfair at night, the wet ground, the puddle seen by an ant, the runaway pram
 * and the coaster ride. Metres, +y up, +z to the camera. Each set brings its own sky, lights and reflections: add only a camera,
 * Exposure and Look. Everything is a pure function of its props. */
import { useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { ring, wobble } from "../kit/motion";
import { DUR } from "./timeline";

/* ---------------- small tools ---------------- */
const lazy = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const vec = (p: V3) => new THREE.Vector3(...p);
const C = (c: string, k = 1) => new THREE.Color(c).multiplyScalar(k);
const TAU = Math.PI * 2;
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const font = (px: number) => `900 ${px}px Inter, sans-serif`;
/** text squeezed to fit a width, centred */
const fit = (x: CanvasRenderingContext2D, s: string, cx: number, cy: number, px: number, w: number) => { x.font = font(px); x.textAlign = "center"; x.textBaseline = "middle"; const m = x.measureText(s).width, k = Math.min(1, w / m); x.save(); x.translate(cx, cy); x.scale(k, 1); x.fillText(s, 0, 0); x.restore(); };
const vn1 = (x: number, y: number, z: number) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, s = (q: number) => q * q * (3 - 2 * q), H = (a: number, b: number, c: number) => hash(a * 1.7 + b * 57.31 + c * 113.7), u = s(f), v = s(g), w = s(h); return lerp(lerp(lerp(H(i, j, k), H(i + 1, j, k), u), lerp(H(i, j + 1, k), H(i + 1, j + 1, k), u), v), lerp(lerp(H(i, j, k + 1), H(i + 1, j, k + 1), u), lerp(H(i, j + 1, k + 1), H(i + 1, j + 1, k + 1), u), v), w); };
const NZ = `float h21(vec2 p){ p=fract(p*vec2(0.1031,0.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb2(vec2 p){ return vn(p)*0.65+vn(p*2.1+3.7)*0.35; }`;
/** the candyfloss air: warm pink low down, blue higher up */
const HAZE = `vec3 airC(float y){ return mix(vec3(0.285,0.070,0.185),vec3(0.022,0.040,0.185),smoothstep(-1.0,9.0,y)); }
vec3 haze(vec3 c, vec3 w, float k){ float z=distance(cameraPosition,w); return mix(c,airC(w.y),(1.0-exp(-pow(z*0.021*k,1.6)))*0.78); }`;
/** every shader ends with this: one invalid pixel would otherwise become a black block in the bloom */
const OUTC = `
if(!(dot(gl_FragColor,vec4(1.0))<4000.0)||!(gl_FragColor.r+gl_FragColor.g+gl_FragColor.b>-1.0)) gl_FragColor=vec4(0.0,0.0,0.0,0.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
const uT = { value: 0 }, uRy = { value: 0 }, uMin = { value: 1.5 / 960 }, uOne = { value: 1 };

type Put = { p: V3; r?: V3; s: number | V3; c?: THREE.Color };
const Many: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; list: Put[]; max?: number; cast?: boolean; recv?: boolean; tint?: boolean; order?: number }> = ({ g, m, list, max, cast, recv, tint, order }) => {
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
  return <instancedMesh ref={ref} args={[g, m, n]} frustumCulled={false} castShadow={cast} receiveShadow={recv} renderOrder={order} />;
};

/* ---------------- light bulbs: one quad each, all in one draw, chasing in the vertex shader ---------------- */
/** m: 0 steady, 1 chase, 2 twinkle, 3 out-of-focus disc, 4 drifting mote */
type Lamp = { p: V3; s: number; c: THREE.Color; m?: number; f?: number; v?: number };
const lampM = (soft = false) => {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: uT, mn: uMin, gain: { value: 1 } },
    vertexShader: `attribute vec4 aP; attribute vec3 aC; attribute vec3 aK; uniform float t,mn,gain; varying vec2 vU; varying vec3 vC; varying float vM;
      void main(){ vU=position.xy; vM=aK.x; float b=1.0; vec3 P=aP.xyz;
        if(aK.x>3.5){ float q=t*aK.z+aK.y*50.0; P+=vec3(sin(q*0.7)*0.3+sin(q*1.9)*0.08,sin(q*0.53+2.0)*0.22,cos(q*0.61)*0.3); b=0.45+0.55*sin(q*1.7+aK.y*9.0); b*=b; }
        else if(aK.x>2.5) b=0.8+0.2*sin(t*aK.z+aK.y*6.283);
        else if(aK.x>1.5){ b=0.55+0.6*sin(t*aK.z+aK.y*6.283); b=max(b,0.12); }
        else if(aK.x>0.5){ float q=fract(aK.y-t*aK.z); b=0.3+1.35*smoothstep(0.42,0.0,q)+0.5*smoothstep(0.93,1.0,q); }
        else b=0.94+0.06*sin(t*6.0+aK.y*40.0);
        vec4 v=modelViewMatrix*vec4(P,1.0); float z=max(-v.z,0.01); float s=aP.w, lo=mn*z/projectionMatrix[1][1]*2.2, k=1.0; if(s<lo){ k=s/lo; k*=k; s=lo; }
        vC=aC*b*gain*k*exp(-z*0.006); v.xy+=position.xy*s; gl_Position=projectionMatrix*v; }`,
    fragmentShader: soft
      ? `varying vec2 vU; varying vec3 vC; varying float vM; void main(){ float d=length(vU); if(d>1.0) discard; float a=smoothstep(1.0,0.86,d)*(0.80+0.20*smoothstep(0.5,0.9,d)); gl_FragColor=vec4(vC*a,1.0); ${OUTC} }`
      : `varying vec2 vU; varying vec3 vC; varying float vM; void main(){ float d=length(vU); if(d>1.0) discard; float c=smoothstep(0.46,0.30,d), h=1.0-d; vec3 q=vC*(c+0.42*h*h*h); q+=max(vC.r,max(vC.g,vC.b))*0.45*smoothstep(0.30,0.05,d); gl_FragColor=vec4(q,1.0); ${OUTC} }`,
  });
  return m;
};
const lampGeo = (list: Lamp[]) => {
  const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(2, 2), n = list.length, a = new Float32Array(n * 4), b = new Float32Array(n * 3), k = new Float32Array(n * 3);
  list.forEach((l, i) => { a.set([...l.p, l.s], i * 4); b.set([l.c.r, l.c.g, l.c.b], i * 3); k.set([l.m ?? 0, l.f ?? hash(i * 3.7), l.v ?? 1], i * 3); });
  g.index = p.index; g.setAttribute("position", p.attributes.position); g.setAttribute("aP", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("aC", new THREE.InstancedBufferAttribute(b, 3)); g.setAttribute("aK", new THREE.InstancedBufferAttribute(k, 3)); g.instanceCount = n; return g;
};
const LAMP = lazy(() => lampM()), DISCS = lazy(() => lampM(true));
/** min dot size follows whatever picture is being drawn (screen or reflection), so far lamps never sparkle in and out */
const sized = (o: THREE.Object3D) => { o.onBeforeRender = (r, _s, _c, _g, m) => { const rt = r.getRenderTarget(), h = rt ? rt.height : r.domElement.height; uMin.value = 1.5 / Math.max(200, h); (m as THREE.ShaderMaterial).uniformsNeedUpdate = true; }; };
const lampsObj = (list: Lamp[], m = LAMP()) => { const o = new THREE.Mesh(lampGeo(list), m); o.frustumCulled = false; o.renderOrder = 12; sized(o); return o; };
const Lamps: React.FC<{ make: () => Lamp[]; soft?: boolean; id?: string }> = ({ make, soft, id = "" }) => { const o = useMemo(() => lampsObj(make(), soft ? DISCS() : LAMP()), [soft, id]); return <primitive object={o} dispose={null} />; };
/** a handful of glows that change with props */
const Glows: React.FC<{ list: { p: V3; s: number; c: string; k: number }[]; max?: number; order?: number }> = ({ list, max = 16, order = 14 }) => {
  const g = useMemo(() => lampGeo(Array.from({ length: max }, () => ({ p: [0, 0, 0] as V3, s: 0, c: C("#000") }))), [max]);
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 aP; attribute vec3 aC; varying vec2 vU; varying vec3 vC; void main(){ vU=position.xy; vC=aC; vec4 v=modelViewMatrix*vec4(aP.xyz,1.0); v.xy+=position.xy*aP.w; gl_Position=projectionMatrix*v; }`, fragmentShader: `varying vec2 vU; varying vec3 vC; void main(){ float d=length(vU); if(d>1.0) discard; float a=(pow(1.0-d,2.2)*0.75+0.5*exp(-d*d*26.0))*(1.0-d); gl_FragColor=vec4(vC*a,1.0); ${OUTC} }` }), []);
  useLayoutEffect(() => {
    const a = g.attributes.aP as THREE.InstancedBufferAttribute, b = g.attributes.aC as THREE.InstancedBufferAttribute, n = Math.min(max, list.length);
    for (let i = 0; i < n; i++) { const q = list[i], c = C(q.c, q.k); a.setXYZW(i, ...q.p, q.s); b.setXYZ(i, c.r, c.g, c.b); }
    g.instanceCount = n; a.needsUpdate = true; b.needsUpdate = true;
  });
  return <mesh geometry={g} material={m} frustumCulled={false} renderOrder={order} />;
};

/* ---------------- things built out of coloured pieces, merged ---------------- */
const BOX = new THREE.BoxGeometry(1, 1, 1), ROD = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), CYLL = new THREE.CylinderGeometry(1, 1, 1, 10), CYL = new THREE.CylinderGeometry(1, 1, 1, 14), CYLF = new THREE.CylinderGeometry(1, 1, 1, 32), BALL = new THREE.SphereGeometry(1, 28, 20), BALLS = new THREE.SphereGeometry(1, 12, 9), BLOB = new THREE.SphereGeometry(1, 10, 7), BIT = new THREE.SphereGeometry(1, 6, 4), PLANE = new THREE.PlaneGeometry(1, 1), DISC = new THREE.CircleGeometry(1, 10);
const rb = (w: number, h: number, d: number, r: number, n = 2) => new RoundedBoxGeometry(w, h, d, n, Math.min(r, w * 0.49, h * 0.49, d * 0.49));
type O = { r?: V3; s?: V3; glow?: boolean; grad?: number };
class Bag {
  s: THREE.BufferGeometry[] = []; g: THREE.BufferGeometry[] = [];
  mat(geo: THREE.BufferGeometry, m: THREE.Matrix4, c: THREE.Color, glow = false, grad = 0) {
    const q = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(q.attributes)) if (k !== "position" && k !== "normal") q.deleteAttribute(k);
    const p = q.attributes.position, n = p.count, col = new Float32Array(n * 3); q.computeBoundingBox(); const y0 = q.boundingBox!.min.y, y1 = q.boundingBox!.max.y;
    for (let i = 0; i < n; i++) { const k = 1 + grad * ((p.getY(i) - y0) / Math.max(1e-6, y1 - y0) - 0.5); col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k; }
    q.setAttribute("color", new THREE.BufferAttribute(col, 3)); q.applyMatrix4(m); (glow ? this.g : this.s).push(q);
  }
  put(geo: THREE.BufferGeometry, p: V3, c: string | THREE.Color, o: O = {}) { this.mat(geo, new THREE.Matrix4().compose(vec(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r ?? [0, 0, 0]))), new THREE.Vector3(...(o.s ?? [1, 1, 1]))), typeof c === "string" ? new THREE.Color(c) : c, o.glow, o.grad); }
  box(w: number, h: number, d: number, p: V3, c: string | THREE.Color, o: O = {}) { this.put(BOX, p, c, { ...o, s: [w, h, d] }); }
  rod(a: THREE.Vector3, b: THREE.Vector3, r: number, c: string | THREE.Color, glow = false, g: THREE.BufferGeometry = ROD) { const d = b.clone().sub(a), l = d.length(); if (l < 1e-5) return; this.mat(g, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l)), new THREE.Vector3(r, l, r)), typeof c === "string" ? new THREE.Color(c) : c, glow); }
  done() { const f = (l: THREE.BufferGeometry[]) => { if (!l.length) return new THREE.BufferGeometry(); const m = mergeGeometries(l)!; m.computeBoundingSphere(); l.forEach((q) => q.dispose()); return m; }; return { solid: f(this.s), glow: f(this.g) }; }
}

/** painted night light for everything that is not close: costs almost nothing and needs no scene lights */
const nightM = (o: { fog?: number; flap?: boolean; warm?: number; double?: boolean; soft?: boolean } = {}) => new THREE.ShaderMaterial({
  vertexColors: true, side: o.double ? THREE.DoubleSide : THREE.FrontSide, uniforms: { t: uT, fk: { value: o.fog ?? 1 }, warm: { value: o.warm ?? 1 } },
  vertexShader: `varying vec3 vC,vN,vW; uniform float t; void main(){ vec4 p=vec4(position,1.0); vec3 n=normal; vC=vec3(1.0);
    #ifdef USE_COLOR
    vC=color;
    #endif
    #ifdef USE_INSTANCING
    p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
    #endif
    #ifdef USE_INSTANCING_COLOR
    vC*=instanceColor;
    #endif
    ${o.flap ? "p.z+=0.03*sin(t*4.0+p.x*7.0+p.y*9.0); p.x+=0.008*sin(t*5.3+p.x*13.0);" : ""}
    vec4 w=modelMatrix*p; vW=w.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vC,vN,vW; uniform float fk,warm; ${HAZE} void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec3 e=normalize(cameraPosition-vW); float low=exp(-max(vW.y,0.0)*0.16); float rim=pow(clamp(1.0-dot(n,e),0.0,1.0),2.5);
    vec3 l=mix(vec3(0.16,0.10,0.24),vec3(0.16,0.22,0.62),n.y*0.5+0.5)+warm*vec3(1.25,0.66,0.30)*low*(0.30+0.70*max(dot(n,vec3(0.35,0.15,0.92)),0.0))+vec3(0.75,0.18,0.5)*max(-n.x*0.8+0.1,0.0)*0.45;
    vec3 c=${o.soft ? "vC*l*0.10+vec3(0.022,0.010,0.042)+(vC*0.45+vec3(0.60,0.24,0.20))*pow(rim,0.9)*0.62" : "vC*l+vec3(0.55,0.42,0.75)*rim*0.28"}; gl_FragColor=vec4(haze(c,vW,fk),1.0); ${OUTC} }`,
});
const glowM = () => new THREE.ShaderMaterial({
  vertexColors: true, side: THREE.DoubleSide, uniforms: { fk: uOne },
  vertexShader: `varying vec3 vC,vW; void main(){ vec4 p=vec4(position,1.0); vC=color;
    #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    #endif
    vec4 w=modelMatrix*p; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vC,vW; ${HAZE} void main(){ gl_FragColor=vec4(haze(vC,vW,0.55),1.0); ${OUTC} }`,
});
const NIGHT = lazy(() => nightM()), NIGHT2 = lazy(() => nightM({ double: true })), GLOW = lazy(glowM);
const obj = (b: { solid: THREE.BufferGeometry; glow: THREE.BufferGeometry }, two = false, own?: THREE.Material) => { const g = new THREE.Group(); if (b.solid.attributes.position) { const m = new THREE.Mesh(b.solid, own ?? (two ? NIGHT2() : NIGHT())); m.frustumCulled = false; g.add(m); } if (b.glow.attributes.position) { const m = new THREE.Mesh(b.glow, GLOW()); m.frustumCulled = false; g.add(m); } return g; };

/* ---------------- sky, lamps for the characters, reflections in their eyes ---------------- */
const skyM = lazy(() => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { t: uT, ry: uRy },
  vertexShader: `varying vec3 vD; uniform float ry; void main(){ vD=vec3(cos(ry)*position.x+sin(ry)*position.z,position.y,cos(ry)*position.z-sin(ry)*position.x); vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0); gl_Position=vec4(p.xy,p.w*0.99999,p.w); }`,
  fragmentShader: `${NZ} varying vec3 vD; uniform float t;
    float star(vec3 d,float S,float th,float r){ vec3 p=d*S,i=floor(p),f=fract(p)-0.5; float a=h21(i.xy+i.z*17.3); if(a>th) return 0.0; float b=h21(i.yz+i.x*9.7+4.0),c=h21(i.zx+i.y*13.1+8.0); vec3 o=(vec3(b,c,fract(a*91.0))-0.5)*0.62; float q=length(f-o); return (0.35+0.65*fract(b*37.0))*smoothstep(r,r*0.25,q)*(0.75+0.25*sin(t*(1.5+3.0*c)+b*40.0)); }
    void main(){ vec3 d=normalize(vD); float e=d.y; vec3 c=mix(vec3(0.46,0.115,0.20),vec3(0.145,0.055,0.27),smoothstep(-0.03,0.14,e)); c=mix(c,vec3(0.030,0.058,0.30),smoothstep(0.08,0.42,e)); c=mix(c,vec3(0.008,0.016,0.095),smoothstep(0.35,0.95,e));
      if(e>0.0){ vec2 q=d.xz/(e+0.22); float n=fb2(q*vec2(1.3,2.2)+vec2(t*0.012,3.0)); float m=smoothstep(0.52,0.78,n)*smoothstep(0.02,0.18,e)*(1.0-smoothstep(0.55,0.9,e)); c=mix(c,mix(vec3(0.42,0.13,0.30),vec3(0.07,0.09,0.34),smoothstep(0.1,0.5,e)),m*0.55); c+=vec3(0.85,0.9,1.1)*(star(d,46.0,0.12,0.085)*1.3+star(d,95.0,0.13,0.11)*0.7)*smoothstep(0.1,0.45,e)*(1.0-m); }
      { vec3 md=normalize(vec3(-0.46,0.60,-0.86)); vec3 mx=normalize(cross(vec3(0.0,1.0,0.0),md)), my=cross(md,mx); vec2 q=vec2(dot(d,mx),dot(d,my))/0.062; if(dot(d,md)>0.0){ float r=length(q); float on=smoothstep(1.0,0.96,r)*smoothstep(0.86,0.92,length(q-vec2(0.42,0.20))); c=mix(c,vec3(1.35,1.12,0.80)*(0.82+0.18*vn(q*3.0)),on); c+=vec3(0.30,0.26,0.34)*exp(-r*r*0.10)*0.5; } }
      gl_FragColor=vec4(c,1.0); ${OUTC} }`,
}));
const skyG = new THREE.SphereGeometry(10, 32, 24);
const NightSky: React.FC<{ ry?: number }> = ({ ry = 0 }) => { useLayoutEffect(() => { uRy.value = ry; }); return <mesh geometry={skyG} material={skyM()} frustumCulled={false} renderOrder={-20} />; };
/** little scene of coloured lamps that every shiny thing mirrors */
const EnvLight: React.FC<{ k?: number }> = ({ k = 0.5 }) => {
  const { gl, scene } = useThree();
  const rt = useMemo(() => {
    const s = new THREE.Scene(), add = (c: string, i: number, p: V3, z: V3) => { const m = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: C(c, i) })); m.position.set(...p); m.scale.set(...z); s.add(m); };
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: "#1c2668", side: THREE.BackSide })));
    add("#3a2450", 1, [0, -6, 0], [30, 1, 30]); add("#ffb765", 7, [-5, 6, 7], [3.4, 2, 0.4]); add("#ffcf90", 5, [3, 8, 6], [5, 0.5, 0.5]); add("#ff4f9a", 4, [9, 3, -5], [0.5, 5, 4]); add("#39c8ff", 3.2, [-9, 3, -5], [0.5, 5, 4]);
    for (let i = 0; i < 14; i++) add(i % 3 ? "#ffd08a" : "#ff6fb0", 9, [-9 + i * 1.4, 3.4 + 1.6 * Math.sin(i), 9], [0.35, 0.35, 0.35]);
    const pm = new THREE.PMREMGenerator(gl), r = pm.fromScene(s, 0.02); pm.dispose(); return r;
  }, [gl]);
  useLayoutEffect(() => { scene.environment = rt.texture; return () => { scene.environment = null; rt.dispose(); }; }, [rt, scene]);
  useLayoutEffect(() => { scene.environmentIntensity = k; });
  return null;
};
const Key: React.FC<{ at: V3; dir: V3; size: number; color: string; k: number; map?: number }> = ({ at, dir, size, color, k, map = 1536 }) => {
  const l = useMemo(() => { const q = new THREE.DirectionalLight(); q.castShadow = true; q.shadow.mapSize.set(map, map); q.shadow.radius = 4; return q; }, [map]);
  useLayoutEffect(() => {
    const d = vec(dir).normalize().multiplyScalar(size * 4); l.color.set(color); l.intensity = k; l.position.set(at[0] + d.x, at[1] + d.y, at[2] + d.z); l.target.position.set(...at); l.target.updateMatrixWorld(); l.shadow.bias = -0.0006; l.shadow.normalBias = size * 0.008;
    const c = l.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = size; c.far = size * 8; c.updateProjectionMatrix();
  });
  return <><primitive object={l} /><primitive object={l.target} /></>;
};
const Lights: React.FC<{ at?: V3; size?: number; k?: number; env?: number }> = ({ at = [-0.3, 0.4, 0.2], size = 3, k = 1, env = 0.55 }) => (
  <>
    <hemisphereLight args={["#6f86ff", "#c46a72", 0.85 * k]} />
    <Key at={at} dir={[-0.55, 1, 0.95]} size={size} color="#ffd0a0" k={2.5 * k} />
    <directionalLight position={[4, 2.4, -4.5]} color="#ff4fa0" intensity={2.1 * k} />
    <directionalLight position={[-5, 3, -4]} color="#3fb6ff" intensity={1.7 * k} />
    <EnvLight k={env} />
  </>
);

/* ---------------- a flat mirror: draws the scene once more, small, from under the ground ---------------- */
class Mirror {
  rt: THREE.WebGLRenderTarget; cam = new THREE.PerspectiveCamera(); tm = new THREE.Matrix4(); private busy = false;
  constructor(w = 540, h = 960) { this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); }
  draw(r: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, y: number, self: THREE.Object3D) {
    if (this.busy) return; const c = this.cam, e = camera.matrixWorld.elements, P = new THREE.Vector3(e[12], e[13], e[14]); if (P.y <= y) return;
    const F = new THREE.Vector3(-e[8], -e[9], -e[10]), U = new THREE.Vector3(e[4], e[5], e[6]);
    c.position.set(P.x, 2 * y - P.y, P.z); c.up.set(U.x, -U.y, U.z); c.lookAt(P.x + F.x, 2 * y - P.y - F.y, P.z + F.z); c.far = (camera as THREE.PerspectiveCamera).far; c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy((camera as THREE.PerspectiveCamera).projectionMatrix);
    this.tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y - 0.0005).applyMatrix4(c.matrixWorldInverse), k = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), m = c.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(k.x) + m[8]) / m[0], (Math.sign(k.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]); k.multiplyScalar(2 / k.dot(q)); m[2] = k.x; m[6] = k.y; m[10] = k.z + 1; m[14] = k.w;
    this.busy = true; self.visible = false; const off: THREE.Object3D[] = []; scene.traverseVisible((o) => { if (o.userData.noMirror) off.push(o); }); off.forEach((o) => { o.visible = false; }); const old = r.getRenderTarget(), au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.state.buffers.depth.setMask(true); r.clear(); r.render(scene, c); r.shadowMap.autoUpdate = au; r.setRenderTarget(old); self.visible = true; off.forEach((o) => { o.visible = true; }); this.busy = false;
  }
}

/* ================================ the coaster and everything far away ================================ */
type Fr = { p: THREE.Vector3; d: THREE.Vector3; u: THREE.Vector3; b: THREE.Vector3 };
const UPV = new THREE.Vector3(0, 1, 0);
/** frames along a curve; `g` = how hard curves press (1 = real loop: up points to the middle of the loop), flat = only lean sideways */
const framesOf = (c: THREE.CatmullRomCurve3, n: number, v2: (y: number) => number, flat: boolean): Fr[] => {
  const P = Array.from({ length: n + 1 }, (_, i) => c.getPointAt(i / n)), ds = c.getLength() / n, at = (i: number) => (c.closed ? P[(i + n) % n] : P[Math.min(n, Math.max(0, i))]);
  const w = 5, raw = P.map((p, i) => { const d = at(i + 1).clone().sub(at(i - 1)).normalize(), k = at(i + w).clone().add(at(i - w)).addScaledVector(p, -2).divideScalar(w * w * ds * ds).multiplyScalar(v2(p.y) / 9.8); if (flat) k.y = 0; const u = UPV.clone().add(k); u.addScaledVector(d, -u.dot(d)).normalize(); return { p, d, u, b: new THREE.Vector3() }; });
  raw.forEach((f, i) => { const s = new THREE.Vector3(); for (let j = -4; j <= 4; j++) s.add(raw[c.closed ? (i + j + n) % n : Math.min(n, Math.max(0, i + j))].u); s.addScaledVector(f.d, -s.dot(f.d)).normalize(); f.b.copy(f.d).cross(s).normalize(); f.u = s; });
  return raw;
};
/** a square bar swept along the frames */
const sweep = (fr: Fr[], ox: number, oy: number, r: number) => {
  const pos: number[] = [], nor: number[] = [], K = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const pt = (f: Fr, k: number[]) => f.p.clone().addScaledVector(f.b, ox + r * k[0]).addScaledVector(f.u, oy + r * k[1]);
  for (let i = 0; i < fr.length - 1; i++) for (let e = 0; e < 4; e++) { const a = pt(fr[i], K[e]), b = pt(fr[i], K[(e + 1) % 4]), c = pt(fr[i + 1], K[(e + 1) % 4]), d = pt(fr[i + 1], K[e]), n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(); for (const q of [a, c, b, a, d, c]) { pos.push(q.x, q.y, q.z); nor.push(-n.x, -n.y, -n.z); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); return g;
};
const I4 = new THREE.Matrix4();
const LOOP: V3 = [-1.15, 5.35, -15];
const loopTrack = lazy(() => {
  const R = 3.75, L = Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (i / 8) * TAU; return [LOOP[0] + R * Math.cos(a) * (0.94 + 0.06 * Math.sin(a)), LOOP[1] + R * Math.sin(a) + 0.25, LOOP[2] - 0.7 + 1.4 * (i / 8)] as V3; });
  const pts: V3[] = [[9.5, 2.4, -21], [6.6, 7.6, -23.2], [3.9, 13.2, -24], [1.9, 15.6, -24.2], [-0.4, 14.6, -24.2], [-3.2, 8.4, -23.8], [-6.2, 2.7, -22.4], [-9.4, 1.8, -19.4], [-8.4, 1.8, -16.6], [-5, 1.7, -15.9], ...L, [2.4, 1.8, -13.9], [6, 4.2, -14.4], [8.8, 6.0, -15.6], [11, 4.2, -17.6]];
  const c = new THREE.CatmullRomCurve3(pts.map(vec), true, "centripetal"); c.arcLengthDivisions = 1200; const n = 420, len = c.getLength(), fr = framesOf(c, n, (y) => 2 * 9.8 * Math.max(0.6, 16.4 - y), false);
  // how the train moves: slow up the hill, flying down it
  const T: number[] = [0]; for (let i = 0; i < n; i++) { const y = fr[i].p.y, climb = i / n < 0.13; T.push(T[i] + len / n / (climb ? 5 : Math.min(17, Math.sqrt(2 * 9.8 * Math.max(1.5, 16.6 - y)) * 0.85))); }
  const per = T[n], pos = (t: number) => { const q = ((((t * 4) / DUR) % 1) + 1) % 1 * per; /* four laps in the film, so the last frame runs into the first */ let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= q) a = m; else b = m; } return (a + (q - T[a]) / (T[b] - T[a])) / n; };
  return { c, n, len, fr, per, pos, at: (s: number): Fr => { const x = (((s % 1) + 1) % 1) * n, i = Math.floor(x), k = x - i, a = fr[i], b = fr[(i + 1) % n]; return { p: a.p.clone().lerp(b.p, k), d: a.d.clone().lerp(b.d, k).normalize(), u: a.u.clone().lerp(b.u, k).normalize(), b: a.b.clone().lerp(b.b, k).normalize() }; } };
});
const GOLD = "#ffb648", HOT = "#ff4d8f", TEAL = "#35d6ff", CREAM = "#ffe2b0", MINT = "#59ffb4", VIO = "#a06bff";
/** wooden trestle under a piece of track */
const trestle = (b: Bag, f: Fr, w: number, c: string, step = 1.7) => {
  const a = f.p.clone().addScaledVector(f.b, -w).addScaledVector(f.u, -0.2), d = f.p.clone().addScaledVector(f.b, w).addScaledVector(f.u, -0.2), sp = 0.10, h = Math.min(a.y, d.y); if (h < 0.3) return;
  const out = f.b.clone().setY(0).normalize(), A = a.clone().addScaledVector(out, -sp * h).setY(0), D = d.clone().addScaledVector(out, sp * h).setY(0);
  b.rod(a, A, 0.07, c); b.rod(d, D, 0.07, c); const n = Math.max(1, Math.round(h / step));
  for (let i = 0; i < n; i++) { const k0 = i / n, k1 = (i + 1) / n, p = a.clone().lerp(A, k0), q = d.clone().lerp(D, k1), r = d.clone().lerp(D, k0), s = a.clone().lerp(A, k1); b.rod(p, q, 0.035, c); b.rod(r, s, 0.035, c); b.rod(s, q, 0.045, c); }
};
const carG = lazy(() => { const b = new Bag(); b.put(rb(0.9, 0.42, 1.25, 0.16), [0, 0.42, 0], "#e8313f", { grad: 0.4 }); b.box(0.96, 0.07, 1.3, [0, 0.3, 0], "#ffc24a"); b.box(0.6, 0.14, 1.0, [0, 0.13, 0], "#22243a"); b.box(0.8, 0.5, 0.1, [0, 0.72, -0.52], "#7a1430"); for (const x of [-0.24, 0.24]) { b.put(BALLS, [x, 0.92, -0.15], x < 0 ? "#ffd23f" : "#8fdc55", { s: [0.24, 0.25, 0.24] }); for (const y of [-1, 1]) b.rod(new THREE.Vector3(x + y * 0.17, 0.98, -0.15), new THREE.Vector3(x + y * 0.3, 1.42, -0.2), 0.04, "#2a1a28"); }
  for (const x of [-1, 1]) for (let i = 0; i < 5; i++) b.put(BALLS, [x * 0.49, 0.36, -0.5 + i * 0.25], C(CREAM, 2.6), { s: [0.045, 0.045, 0.045], glow: true }); return b.done(); });

/** the big wheel, helter-skelter, the coaster with its chasing lamps and train, hills and the town: one object, also drawn inside the drop */
const WHEEL = (12 * TAU) / 16 / DUR; // turns by whole cabins, for the loop
const skyline = lazy(() => {
  const G = new THREE.Group(), T = loopTrack(), b = new Bag(), L: Lamp[] = [], W = "#5a6db8";
  b.mat(sweep(T.fr, -0.42, 0, 0.055), I4, C("#ff6d5a")); b.mat(sweep(T.fr, 0.42, 0, 0.055), I4, C("#ff6d5a")); b.mat(sweep(T.fr, 0, -0.34, 0.1), I4, C("#c9405f"));
  T.fr.forEach((f, i) => {
    if (i % 2 === 0) { const m = new THREE.Matrix4().makeBasis(f.b, f.u, f.d).setPosition(f.p.clone().addScaledVector(f.u, -0.1)); b.mat(BOX, m.multiply(new THREE.Matrix4().makeScale(0.98, 0.06, 0.12)), C("#8d4a6a")); }
    if (i === T.n) return; const u = i / T.n, inLoop = f.u.y < 0.35 || (f.p.z > -16.2 && f.p.z < -13.6 && Math.abs(f.p.x - LOOP[0]) < 4.4);
    for (const s of [-1, 1]) L.push({ p: f.p.clone().addScaledVector(f.b, s * 0.55).addScaledVector(f.u, 0.05).toArray() as V3, s: inLoop ? 0.27 : 0.23, c: inLoop ? C(i % 4 < 2 ? HOT : "#ffd070", 2.6) : C(f.p.z < -20 ? GOLD : CREAM, 2.2), m: 1, f: u * 34, v: 1.5 });
    if (i % 7 === 0 && !inLoop) trestle(b, f, 0.42, W);
  });
  // legs that hold the loop, with a ring of spokes of light behind it
  for (const s of [-1, 1]) for (const z of [-1.6, 1.4]) { b.rod(new THREE.Vector3(LOOP[0] + s * 4.5, 6.6, LOOP[2] + z * 0.35), new THREE.Vector3(LOOP[0] + s * 5.7, 0, LOOP[2] + z * 1.5), 0.13, "#7d8be0"); }
  // the lift hill wears lamps down its legs
  T.fr.forEach((f, i) => { if (i % 14 === 0 && f.p.y > 6 && f.p.z < -20) for (let y = 1; y < f.p.y - 0.8; y += 0.85) L.push({ p: [f.p.x, y, f.p.z + 0.6], s: 0.15, c: C(TEAL, 1.5), m: 1, f: y * 0.16 + i * 0.05, v: 0.8 }); });
  // helter-skelter
  { const hx = 7.2, hz = -16.5; for (let i = 0; i < 9; i++) b.put(new THREE.CylinderGeometry(1.25 - (i + 1) * 0.07, 1.25 - i * 0.07, 0.86, 18, 1, true), [hx, 0.43 + i * 0.86, hz], i % 2 ? "#ffe9cf" : "#f0474f"); b.put(new THREE.ConeGeometry(1.25, 1.9, 18), [hx, 8.7, hz], "#ffcf4a", { grad: 0.5 }); const fr: Fr[] = []; for (let i = 0; i <= 120; i++) { const u = i / 120, a = u * TAU * 3.2, r = 1.95 - 0.55 * u, p = new THREE.Vector3(hx + r * Math.cos(a), 0.3 + 6.9 * u, hz + r * Math.sin(a)); fr.push({ p, d: new THREE.Vector3(-Math.sin(a), 0.2, Math.cos(a)), u: UPV, b: new THREE.Vector3(Math.cos(a), 0, Math.sin(a)) }); if (i % 2 === 0) L.push({ p: [hx + (r + 0.4) * Math.cos(a), p.y + 0.42, hz + (r + 0.4) * Math.sin(a)], s: 0.2, c: C(i % 4 ? MINT : CREAM, 2), m: 1, f: u * 9, v: 1.2 }); } b.mat(sweep(fr, 0, 0, 0.32), I4, C("#3f7be8")); }
  // chair-o-planes, left
  { const x = -9.5, z = -12.5; b.put(CYL, [x, 2.6, z], "#ffe0c0", { s: [0.5, 5.2, 0.5] }); b.put(new THREE.CylinderGeometry(2.9, 2.2, 0.9, 20, 1), [x, 5.4, z], "#ff5f8f", { grad: 0.4 }); b.put(new THREE.ConeGeometry(2.9, 1.3, 20), [x, 6.5, z], "#ffd35a", { grad: 0.4 }); for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU; L.push({ p: [x + 2.95 * Math.cos(a), 5.85, z + 2.95 * Math.sin(a)], s: 0.24, c: C(i % 2 ? GOLD : HOT, 2.3), m: 1, f: i / 11, v: 1.6 }, { p: [x + 2.25 * Math.cos(a), 4.95, z + 2.25 * Math.sin(a)], s: 0.16, c: C(CREAM, 2), m: 2, v: 4 }); } }
  // far hills with a town on them
  { const s = 40, p: number[] = [], n: number[] = []; const hy = (a: number) => 3.6 + 2.6 * Math.sin(a * 3 + 1) + 1.6 * Math.sin(a * 7 + 2) + 0.8 * Math.sin(a * 13); for (let i = 0; i < s; i++) { const a = (i / s) * TAU, c = ((i + 1) / s) * TAU, R = 95, q = [[R * Math.sin(a), -2, R * Math.cos(a)], [R * Math.sin(c), -2, R * Math.cos(c)], [R * Math.sin(c), hy(c) + 1, R * Math.cos(c)], [R * Math.sin(a), hy(a) + 1, R * Math.cos(a)]]; for (const j of [0, 2, 1, 0, 3, 2]) { p.push(...q[j]); n.push(0, 0.4, 0.9); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); b.mat(g, I4, C("#141a4a")); for (let i = 0; i < 260; i++) { const a = hash(i * 3.1) * TAU, k = hash(i * 7.7) ** 1.7; L.push({ p: [93 * Math.sin(a), 0.2 + (hy(a) + 0.4) * k, 93 * Math.cos(a)], s: 0.7, c: C(["#ffc27a", "#ffe6b0", "#ff9a8a", "#a9c8ff"][i % 4], 1.5), m: i % 5 ? 0 : 2, v: 1.4 }); } }
  G.add(obj(b.done(), true), lampsObj(L));
  // big wheel
  const wheel = new THREE.Group(), wb = new Bag(), wl: Lamp[] = [], R = 8.6, N = 16; wheel.position.set(-12.5, 10.4, -36);
  for (const z of [-0.6, 0.6]) { wb.put(new THREE.TorusGeometry(R, 0.12, 5, 64), [0, 0, z], "#d7dcff"); wb.put(new THREE.TorusGeometry(R * 0.62, 0.07, 5, 48), [0, 0, z], "#d7dcff"); for (let i = 0; i < N; i++) { const a = (i / N) * TAU; wb.rod(new THREE.Vector3(0, 0, z), new THREE.Vector3(R * Math.cos(a), R * Math.sin(a), z), 0.05, "#aeb8ff"); } }
  wb.put(CYL, [0, 0, 0], "#ffcf5a", { r: [Math.PI / 2, 0, 0], s: [0.9, 1.7, 0.9] });
  for (let i = 0; i < N; i++) { const a = (i / N) * TAU; for (let j = 1; j <= 9; j++) wl.push({ p: [(R * j) / 9 * Math.cos(a), (R * j) / 9 * Math.sin(a), 0.75], s: 0.33, c: C(i % 2 ? TEAL : VIO, 2.4), m: 1, f: j / 9 + (i % 2) * 0.5, v: 0.6 }); }
  for (let i = 0; i < 96; i++) { const a = (i / 96) * TAU; wl.push({ p: [(R + 0.15) * Math.cos(a), (R + 0.15) * Math.sin(a), 0.75], s: 0.36, c: C(i % 3 ? CREAM : HOT, 2.3), m: 1, f: i / 12, v: 1.1 }); }
  wheel.add(obj(wb.done()), lampsObj(wl)); G.add(wheel);
  const cab = new Bag(); cab.put(CYL, [0, -0.75, 0], "#ffffff", { s: [0.62, 0.7, 0.62] }); cab.put(new THREE.ConeGeometry(0.85, 0.5, 14), [0, 0.18, 0], "#ffffff"); cab.box(1.0, 0.16, 1.0, [0, -0.34, 0], C(GOLD, 1.5), { glow: true }); const cg = cab.done();
  const cabs = new THREE.InstancedMesh(cg.solid, nightM(), N), cabg = new THREE.InstancedMesh(cg.glow, GLOW(), N); cabs.frustumCulled = cabg.frustumCulled = false; const CC = ["#ff5a5a", "#ffc93f", "#4fd0ff", "#ff7fc0"]; for (let i = 0; i < N; i++) cabs.setColorAt(i, C(CC[i % 4])); G.add(cabs, cabg);
  const legs = new Bag(); for (const s of [-1, 1]) for (const z of [-1, 1]) legs.rod(new THREE.Vector3(-12.5, 10.4, -36 + z * 0.9), new THREE.Vector3(-12.5 + s * 4.4, 0, -36 + z * 1.6), 0.2, "#d7dcff"); G.add(obj(legs.done()));
  // swings
  const seats = (() => { const q = new Bag(); q.rod(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -2.5, 0), 0.02, "#c9cfff"); q.put(BALLS, [0, -2.6, 0], "#ff9a3f", { s: [0.24, 0.26, 0.24] }); q.box(0.34, 0.07, 0.34, [0, -2.86, 0], "#5fd0ff"); return new THREE.InstancedMesh(q.done().solid, nightM(), 14); })(); seats.frustumCulled = false; G.add(seats);
  // train
  const cg2 = carG(), NC = 7, tr = new THREE.InstancedMesh(cg2.solid, nightM({ warm: 1.6 }), NC), trg = new THREE.InstancedMesh(cg2.glow, GLOW(), NC); tr.frustumCulled = trg.frustumCulled = false; G.add(tr, trg);
  const o = new THREE.Object3D(), M = new THREE.Matrix4(); let last = -1e9;
  return { G, update: (t: number) => {
    if (t === last) return; last = t; wheel.rotation.z = t * WHEEL;
    for (let i = 0; i < N; i++) { const a = (i / N) * TAU + t * WHEEL; o.position.set(-12.5 + R * Math.cos(a), 10.4 + R * Math.sin(a), -36); o.rotation.set(0, 0, 0.12 * Math.sin(t * 1.3 + i)); o.scale.setScalar(1); o.updateMatrix(); cabs.setMatrixAt(i, o.matrix); cabg.setMatrixAt(i, o.matrix); }
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + t * ((80 * TAU) / 14 / DUR); o.position.set(-9.5 + 2.7 * Math.cos(a), 5.1, -12.5 + 2.7 * Math.sin(a)); o.rotation.set(0, -a, 0.62 + 0.05 * Math.sin(t * 2 + i), "YXZ"); o.updateMatrix(); seats.setMatrixAt(i, o.matrix); } o.rotation.order = "XYZ";
    for (let i = 0; i < NC; i++) { const f = T.at(T.pos(t + 5.15) - (i * 1.42) / T.len); M.makeBasis(f.b.clone().negate(), f.u, f.d).setPosition(f.p); tr.setMatrixAt(i, M); trg.setMatrixAt(i, M); }
    for (const q of [cabs, cabg, seats, tr, trg]) q.instanceMatrix.needsUpdate = true;
  } };
});
const Skyline: React.FC<{ t: number }> = ({ t }) => { const s = skyline(); useLayoutEffect(() => { s.update(t); }); return <primitive object={s.G} dispose={null} />; };

/* ================================ the wet ground ================================ */
/** crushed stone, seen from above, tileable: xy = slope, z = height, w = shade of each stone */
const aggT = lazy(() => {
  const N = 512, h = new Float32Array(N * N), s = new Float32Array(N * N).fill(0.35), d = new Uint8Array(N * N * 4);
  for (let i = 0; i < 5200; i++) { const big = i > 4300, cx = hash(i * 1.31) * N, cy = hash(i * 2.17 + 5) * N, r = big ? 7 + 8 * hash(i * 3.3) : 3 + 4 * hash(i * 3.3), e = 0.7 + 0.6 * hash(i * 9.1), a = hash(i * 5.1) * 3.14, ca = Math.cos(a), sa = Math.sin(a), tone = hash(i * 7.7), top = big ? 0.75 + 0.25 * hash(i) : 0.45 + 0.35 * hash(i), m = Math.ceil(r * 1.4); for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { const u = (x * ca + y * sa) / (r * e), v = (-x * sa + y * ca) / (r / e), q = Math.pow(Math.abs(u) ** 2.6 + Math.abs(v) ** 2.6, 1 / 2.6); if (q >= 1) continue; const z = top * Math.pow(1 - q * q, 0.42), k = ((Math.floor(cy + y) + N) % N) * N + ((Math.floor(cx + x) + N) % N); if (z > h[k]) { h[k] = z; s[k] = tone; } } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, dx = h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; d[k * 4] = 128 + 110 * Math.max(-1, Math.min(1, -dx * 1.6)); d[k * 4 + 1] = 128 + 110 * Math.max(-1, Math.min(1, -dy * 1.6)); d[k * 4 + 2] = 255 * h[k]; d[k * 4 + 3] = 255 * s[k]; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
});
/** the puddles that are always there: x, z, half-width, half-depth. The third is THE puddle */
const PUDS = [[0.12, 0.98, 0.78, 0.36], [-0.78, 1.42, 0.5, 0.24], [-1.6, 0.62, 0.27, 0.2], [1.55, 1.15, 0.6, 0.34], [0.1, -1.55, 1.7, 0.5], [-2.3, -1.2, 1.0, 0.42], [-2.9, 1.3, 0.8, 0.4], [1.0, 2.6, 1.3, 0.5], [2.9, -0.7, 0.9, 0.4]];
const groundOf = (mir: Mirror) => {
  const m = new THREE.MeshLambertMaterial({ color: "#ffffff" }), u = { tRef: { value: mir.rt.texture }, tAgg: { value: aggT() }, uTM: { value: mir.tm }, uT, uWet: { value: 1 } }; m.userData.wet = u.uWet;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vWp=(modelMatrix*vec4(position,1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vWp; uniform sampler2D tRef,tAgg; uniform mat4 uTM; uniform float uT,uWet; ${NZ} ${HAZE}
      float puds(vec2 P){ float k=0.0,n=(vn(P*3.1)-0.5)*0.34+(vn(P*9.0)-0.5)*0.12; ${PUDS.map((p) => `k=max(k,1.0-length((P-vec2(${p[0].toFixed(2)},${p[1].toFixed(2)}))/vec2(${p[2].toFixed(2)},${p[3].toFixed(2)}))+n);`).join(" ")} float far=smoothstep(3.0,5.0,length(P)); return max(k,(fb2(P*0.42+5.0)-0.56)*2.6*far); }`)
      .replace("#include <map_fragment>", `
        vec2 P=vWp.xz; float zd=length(vWp-cameraPosition); vec4 ag=texture2D(tAgg,P*3.7), ag2=texture2D(tAgg,P.yx*0.83+0.37); vec2 slope=(ag.xy-0.5)*2.0; float big=fb2(P*0.8+3.0);
        float lvl=puds(P); float pm=smoothstep(0.0,0.11,lvl-(ag.z-0.35)*0.10)*uWet; float damp=smoothstep(-0.35,0.0,lvl);
        vec3 alb=mix(vec3(0.030,0.031,0.044),vec3(0.125,0.118,0.135),ag.w*0.75+ag.z*0.25)*(0.55+0.75*ag.z)*(0.75+0.5*big); alb*=mix(1.0,0.55,damp*uWet); alb=mix(alb,vec3(0.014,0.017,0.032)+alb*0.25,pm);
        diffuseColor.rgb=alb;`)
      .replace("#include <opaque_fragment>", `
        vec4 rp=uTM*vec4(vWp,1.0); vec2 uv=rp.xy/rp.w; vec3 V=normalize(cameraPosition-vWp); float cv=clamp(V.y,0.0,1.0);
        vec2 q=P*7.0; float tt=uT*0.9; vec2 rip=vec2(vn(q+vec2(tt,0.0))-vn(q+vec2(tt,0.0)+vec2(0.35,0.0)),vn(q*1.1+vec2(0.0,tt))-vn(q*1.1+vec2(0.0,tt)+vec2(0.0,0.35)));
        vec3 still=min(textureLod(tRef,uv+rip*0.030,0.4).rgb,vec3(5.0)); vec3 soft=vec3(0.0); vec2 j=slope*0.030+(ag2.xy-0.5)*0.03;
        for(int i=0;i<5;i++){ soft+=min(textureLod(tRef,uv+j+vec2(0.0,(float(i)-1.6)*0.030),2.4+0.25*float(i)).rgb,vec3(4.0)); } soft*=0.2;
        float Fp=0.16+0.84*pow(1.0-cv,3.2), Ft=(0.05+0.62*pow(1.0-cv,3.0))*mix(0.35,1.0,uWet)*(0.45+0.55*ag.z);
        vec3 nn=normalize(vec3(slope.x*0.8,1.0,slope.y*0.8)); float fade=exp(-zd*0.35);
        float g1=pow(max(dot(nn,normalize(V+normalize(vec3(0.15,0.42,-1.0)))),0.0),70.0), g2=pow(max(dot(nn,normalize(V+normalize(vec3(-0.55,1.0,0.95)))),0.0),50.0);
        vec3 tar=outgoingLight+soft*Ft+(vec3(1.0,0.45,0.42)*g1*0.8+vec3(1.0,0.75,0.45)*g2*0.5)*fade*uWet*(1.0-pm);
        vec3 pud=outgoingLight*0.6+still*Fp; float edge=smoothstep(0.0,0.35,pm)*(1.0-smoothstep(0.35,0.95,pm)); outgoingLight=mix(tar,pud,pm)+still*edge*0.16;
        outgoingLight=haze(outgoingLight,vWp,1.0); if(!(dot(outgoingLight,vec3(1.0))<4000.0)) outgoingLight=vec3(0.0);
        #include <opaque_fragment>`);
  };
  return m;
};
const ticketT = lazy(() => canvasTex(512, 256, (x) => { x.fillStyle = "#ffd98a"; x.fillRect(0, 0, 512, 256); x.fillStyle = "#e23a4a"; x.fillRect(0, 0, 512, 34); x.fillRect(0, 222, 512, 34); x.strokeStyle = "#e23a4a"; x.lineWidth = 6; x.setLineDash([14, 12]); x.beginPath(); x.moveTo(430, 34); x.lineTo(430, 222); x.stroke(); x.fillStyle = "#26224f"; fit(x, "RIDE", 215, 134, 170, 380); x.save(); x.translate(472, 128); x.rotate(-Math.PI / 2); fit(x, "No 1", 0, 4, 54, 150); x.restore(); }));
const paperG = lazy(() => { const g = new THREE.PlaneGeometry(1, 0.5, 14, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.16 * Math.max(0, x - 0.05) ** 1.5 + 0.10 * Math.max(0, -x - 0.2) ** 1.6 + 0.02 * Math.sin(x * 9 + y * 5)); } g.computeVertexNormals(); return g; });
const popOf = (g: THREE.BufferGeometry) => lazy(() => { const b = new Bag(); for (let i = 0; i < 7; i++) b.put(g, [(hash(i * 3) - 0.5) * 1.0, 0.45 + (hash(i * 5) - 0.5) * 0.7, (hash(i * 7) - 0.5) * 1.0], i > 4 ? "#ffcf6a" : "#fff0d2", { s: [0.36 + 0.14 * hash(i), 0.32 + 0.12 * hash(i * 2), 0.36], r: [i, i * 2, 0] }); return b.done().solid; });
const popG = popOf(BALLS), popLo = popOf(BIT);
const capG = lazy(() => { const N = 63, s = new THREE.Shape(); for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, r = 1 + (i % 3 ? 0 : 0.09); if (i) s.lineTo(r * Math.cos(a), r * Math.sin(a)); else s.moveTo(r * Math.cos(a), r * Math.sin(a)); } const h = new THREE.Path(); h.absarc(0, 0, 0.88, 0, TAU, true); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 1 }); g.rotateX(-Math.PI / 2); const b = new Bag(); b.put(g, [0, 0, 0], "#e23a4a"); b.put(CYLF, [0, 0.05, 0], "#f1d9b0", { s: [0.95, 0.06, 0.95] }); return b.done().solid; });
/** lumpy wet setts: four different ones so no two neighbours match */
const settsOf = (seg: number) => lazy(() => [0, 1, 2, 3].map((k) => { const g = new RoundedBoxGeometry(1, 1, 1, seg, 0.26), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = vn1(v.x * 2.2 + k * 9, v.y * 2.2 + 3, v.z * 2.2) - 0.5, m = vn1(v.x * 6 + k * 5, v.y * 6, v.z * 6 + 7) - 0.5; v.multiplyScalar(1 + 0.20 * n + 0.05 * m); p.setXYZ(i, v.x, v.y, v.z); } g.deleteAttribute("uv"); g.deleteAttribute("normal"); const w = mergeVertices(g, 1e-4); w.computeVertexNormals(); return w; }));
const settG = settsOf(2), boulderG = settsOf(4);
const stoneM = (k: number) => { const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.36, envMapIntensity: 1.35 }); m.onBeforeCompile = (s) => { s.uniforms.tAgg = { value: aggT() };
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; varying float vUp;").replace("#include <begin_vertex>", "#include <begin_vertex>\n { vec4 q=vec4(position,1.0); vec3 qn=normal;\n#ifdef USE_INSTANCING\n q=instanceMatrix*q; qn=mat3(instanceMatrix)*qn;\n#endif\n vWp=(modelMatrix*q).xyz; vUp=normalize(qn).y; }");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; varying float vUp; uniform sampler2D tAgg;").replace("#include <map_fragment>", `float kt=smoothstep(0.42,0.68,abs(vUp)); vec2 sa=vWp.xz*${k.toFixed(3)}, sb=vec2(vWp.x+vWp.z,vWp.y)*${k.toFixed(3)}; vec4 ag=mix(texture2D(tAgg,sb),texture2D(tAgg,sa),kt), a2=mix(texture2D(tAgg,sb*0.31),texture2D(tAgg,sa*0.31),kt); diffuseColor.rgb*=(0.62+0.62*ag.z)*(0.70+0.6*a2.w);`).replace("#include <normal_fragment_maps>", `{ vec2 sl=(ag.xy-0.5)*0.75+(a2.xy-0.5)*0.5; normal=normalize(normal+vec3(sl,0.0)); }`); }; m.customProgramCacheKey = () => `stone${k}`; return m; };
const settM = lazy(() => stoneM(9)), boulderM = lazy(() => stoneM(0.36));
const VC = lazy(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
const VCG = lazy(() => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }));
const PAPER = ["#ff5a7a", "#ffd23f", "#4fd0ff", "#7be07a", "#ff9a3f", "#c08bff", "#e8e0d0"];
const litter = lazy(() => {
  const conf: Put[] = Array.from({ length: 420 }, (_, i) => { const a = hash(i * 3.1), r = i < 200 ? 1.1 : 3.2, x = -0.5 + (a - 0.5) * 2 * r * 1.35, z = 0.55 + (hash(i * 5.3) - 0.5) * 2 * r * 0.75; return { p: [x, 0.0022 + 0.002 * hash(i), z], r: [-Math.PI / 2 + (hash(i * 7) - 0.5) * 0.5, (hash(i * 9) - 0.5) * 0.5, hash(i) * 6], s: 0.0045 + 0.004 * hash(i * 11), c: C(PAPER[i % 7], 0.8) }; });
  const setts: Put[][] = [[], [], [], []]; let n = 0;
  for (let r = 0; r < 4; r++) for (let i = 0; i < 30; i++) { const a = -0.5 - i * 0.108 - (r % 2) * 0.05, off = 0.22 + r * 0.103, x = a - 0.26 * off, z = 0.27 * (0.62 - a) - off, k = hash(i * 3.3 + r * 17.7); if (i < 3 && k < 0.6 - i * 0.15) continue; const shade = 0.085 + 0.075 * hash(i * 9 + r * 3); setts[n++ % 4].push({ p: [x, -0.028 + 0.012 * k + 0.004 * r, z], r: [(k - 0.5) * 0.16, -0.26 + (hash(i + r * 7) - 0.5) * 0.16, (hash(i * 5 + r) - 0.5) * 0.18], s: [0.100, 0.088, 0.096], c: new THREE.Color(shade * 1.05, shade, shade * 1.25) }); }
  return { conf, setts };
});
/** crumbs of the evening, in real size */
const Litter: React.FC = () => {
  const L = litter(), tk = useMemo(() => new THREE.MeshStandardMaterial({ map: ticketT(), roughness: 0.6, side: THREE.DoubleSide }), []), cm = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.5, side: THREE.DoubleSide }), []);
  const pops = useMemo((): Put[] => [[-0.42, 0.52], [-0.36, 0.60], [-0.95, 0.72], [-1.22, 0.36], [-1.38, 0.86], [-1.98, 0.66], [0.3, 0.55], [0.36, 0.48], [-0.62, 0.2], [-1.86, 0.98], [-0.1, 0.42], [0.9, 0.4]].map(([x, z], i) => ({ p: [x, 0, z] as V3, r: [0, i * 1.7, 0] as V3, s: 0.0115 + 0.003 * hash(i) })), []);
  return (
    <>
      <Many g={DISC} m={cm} list={L.conf} tint recv />
      {settG().map((g, i) => <Many key={i} g={g} m={settM()} list={L.setts[i]} tint cast recv />)}
      <Many g={popLo()} m={VC()} list={pops} cast recv />
      <mesh geometry={paperG()} material={tk} position={[-0.78, 0.004, 0.50]} rotation={[-Math.PI / 2, 0, 0.35]} scale={0.075} castShadow receiveShadow />
      <mesh geometry={paperG()} material={tk} position={[-1.95, 0.030, 0.47]} rotation={[-0.5, 0.35, 0.12]} scale={0.075} castShadow receiveShadow />
      <mesh geometry={capG()} material={VCG()} position={[-1.13, 0.002, 0.80]} rotation={[0.02, 0.5, 0]} scale={0.0145} castShadow receiveShadow />
      <mesh geometry={capG()} material={VCG()} position={[-1.80, 0.009, 0.74]} rotation={[0.7, 0.2, 0.3]} scale={0.0145} castShadow receiveShadow />
      <group position={[-0.50, 0.003, 0.72]} rotation={[0, 0.5, 0]}><mesh geometry={stickG()} material={VC()} castShadow receiveShadow /></group>
    </>
  );
};
const stickG = lazy(() => { const b = new Bag(); b.put(rb(0.095, 0.0035, 0.0105, 0.0017), [0, 0.001, 0], "#e6c08a"); b.put(rb(0.03, 0.0037, 0.0107, 0.0017), [-0.0326, 0.001, 0], "#e05a72"); return b.done().solid; });
const flatG = lazy(() => { const g = new THREE.PlaneGeometry(220, 220); g.rotateX(-Math.PI / 2); return g; });
/** wet tarmac that mirrors whatever stands on it, plus the small things that become big. `mirror` = false draws no reflection */
export const Ground: React.FC<{ t: number; wet?: number; litter?: boolean; mirror?: boolean }> = ({ t, wet = 1, litter: lit = true, mirror = true }) => {
  const s = useMemo(() => { const mir = new Mirror(), m = groundOf(mir), o = new THREE.Mesh(flatG(), m); o.receiveShadow = true; o.frustumCulled = false; o.renderOrder = -5; o.onBeforeRender = (r, sc, c) => { if (m.userData.on) mir.draw(r, sc as THREE.Scene, c, 0, o); }; return { mir, m, o }; }, []);
  useLayoutEffect(() => { uT.value = t; s.m.userData.on = mirror; s.m.userData.wet.value = wet; });
  useLayoutEffect(() => () => { s.mir.rt.dispose(); s.m.dispose(); }, [s]);
  return <><primitive object={s.o} />{lit && <group userData={{ noMirror: true }}><Litter /></group>}</>;
};

/* ================================ the height sign ================================ */
export const SIGN_AT: V3 = [0.62, 0, 0];
export const LINE_Y = 1.2;
const wood = (x: CanvasRenderingContext2D, w: number, h: number, c: string, dark: string, n = 60, vert = false) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.strokeStyle = dark; for (let i = 0; i < n; i++) { x.globalAlpha = 0.05 + 0.12 * hash(i * 3.3); x.lineWidth = 1 + 3 * hash(i * 7); x.beginPath(); const q = hash(i * 1.7) * (vert ? w : h); for (let k = 0; k <= 12; k++) { const a = (k / 12) * (vert ? h : w), b = q + 7 * Math.sin(k * 0.9 + i) + 4 * Math.sin(k * 2.1 + i * 3); if (vert) x.lineTo(b, a); else x.lineTo(a, b); } x.stroke(); } x.globalAlpha = 1; };
const leafDab = (x: CanvasRenderingContext2D, px: number, py: number, s: number, rot: number, c: string) => { x.save(); x.translate(px, py); x.rotate(rot); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(s * 0.5, -s * 0.55, s, 0); x.quadraticCurveTo(s * 0.5, s * 0.45, 0, 0); x.fill(); x.strokeStyle = "rgba(20,60,20,0.75)"; x.lineWidth = Math.max(1.5, s * 0.06); x.beginPath(); x.moveTo(-s * 0.18, s * 0.06); x.lineTo(s * 0.8, 0); x.stroke(); x.restore(); };
const plankT = lazy(() => canvasTex(256, 1536, (x) => {
  wood(x, 256, 1536, "#e8c98c", "#7a4a20", 46, true); x.fillStyle = "rgba(110,50,20,0.16)"; x.fillRect(0, 0, 14, 1536); x.fillRect(242, 0, 14, 1536);
  const Y = (m: number) => 1536 * (1 - m / 1.2); x.fillStyle = "#7c3a2a"; for (let i = 1; i < 24; i++) x.fillRect(16, Y(i * 0.05) - 2, i % 2 ? 26 : 46, i % 2 ? 4 : 6);
  // every year he tried: a scratch and a tiny leaf, creeping up to the line
  [0.34, 0.47, 0.58, 0.66, 0.735, 0.80, 0.855, 0.90, 0.94, 0.975, 1.005, 1.03, 1.055, 1.075, 1.095, 1.112, 1.13, 1.146, 1.16, 1.173].forEach((h, i) => { const w = 78 + 46 * hash(i * 3.7), a = 74 + 34 * hash(i * 5.1), y = Y(h), l = (hash(i * 9.3) - 0.5) * 12; x.strokeStyle = "rgba(62,26,14,0.92)"; x.lineCap = "round"; x.lineWidth = 6.5; x.beginPath(); x.moveTo(a, y + l); x.quadraticCurveTo(a + w / 2, y - l * 0.6, a + w, y - l); x.stroke(); x.strokeStyle = "rgba(255,240,200,0.55)"; x.lineWidth = 2; x.beginPath(); x.moveTo(a, y + l + 5); x.lineTo(a + w, y - l + 5); x.stroke(); leafDab(x, a + w + 8, y - l, i < 10 ? 36 : 25, -0.5 + hash(i) * 0.4, "#3f9a3c"); });
}));
const HX0 = -0.2, HW = 1.0, HH = 0.5;
const handT = lazy(() => canvasTex(1024, 512, (x) => { wood(x, 1024, 512, "#f4e3bd", "#a06a34", 40); const X = (m: number) => ((m - HX0) / HW) * 1024, Y = (m: number) => 512 * (1 - m / HH); x.strokeStyle = "rgba(120,60,30,0.55)"; x.lineWidth = 6; x.lineCap = "round"; for (const [i, l] of [[1, 0.075], [2, 0.09], [3, 0.075]]) { x.beginPath(); x.moveTo(X(-0.1), Y(i * 0.069)); x.lineTo(X(l - 0.02), Y(i * 0.069)); x.stroke(); }
  x.fillStyle = "#26224f"; fit(x, "YOU MUST BE", X(0.275), Y(0.203), 132, 640); x.fillStyle = "#d8232f"; fit(x, "THIS TALL", X(0.275), Y(0.074), 142, 640); }));
const handShape = (g: number) => { const s = new THREE.Shape(), r = 0.0345, tips = [-0.075, -0.145, -0.125, -0.045]; s.moveTo(0.62, -g); s.lineTo(tips[0] + r, -g); tips.forEach((q, i) => { const cy = r + i * 2 * r; s.absarc(q + r, cy, r + g, -Math.PI / 2 - (g && i ? -0.6 : 0), -Math.PI * 1.5 + (g && i < 3 ? -0.6 : 0), true); if (i < 3) s.lineTo(0.015, (i + 1) * 2 * r); }); s.lineTo(0.30, 0.276 + g); s.bezierCurveTo(0.27, 0.31, 0.22, 0.35, 0.215 - g, 0.385); s.bezierCurveTo(0.215 - g, 0.43 + g, 0.28 + g, 0.43 + g, 0.31 + g, 0.395); s.bezierCurveTo(0.36, 0.345, 0.42, 0.315 + g, 0.50, 0.295 + g); s.lineTo(0.62, 0.285 + g); s.closePath(); return s; };
const signG = lazy(() => {
  const face = new THREE.ExtrudeGeometry(handShape(0), { depth: 0.032, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.007, bevelSegments: 2, curveSegments: 10 }), p = face.attributes.position, uv = face.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - HX0) / HW, p.getY(i) / HH);
  const back = new THREE.ExtrudeGeometry(handShape(0.016), { depth: 0.02, bevelEnabled: false, curveSegments: 10 });
  const hand = new Bag(); hand.put(back, [0, 0, -0.022], "#b3202c"); hand.put(rb(0.15, 0.35, 0.075, 0.03), [0.685, 0.142, 0.014], "#d8232f", { grad: 0.3 }); hand.put(rb(0.045, 0.37, 0.09, 0.02), [0.60, 0.142, 0.014], "#ffc24a"); hand.put(CYL, [0.70, 0.215, 0.056], "#ffd97a", { r: [Math.PI / 2, 0, 0], s: [0.022, 0.016, 0.022] }); hand.put(CYL, [0.70, 0.07, 0.056], "#ffd97a", { r: [Math.PI / 2, 0, 0], s: [0.022, 0.016, 0.022] });
  const post = new Bag(); post.put(rb(0.10, 0.78, 0.05, 0.012), [0, 1.60, -0.05], "#a5663a"); post.put(rb(0.62, 0.07, 0.34, 0.025), [0, 0.035, -0.05], "#8d3a34"); post.put(rb(0.36, 0.06, 0.24, 0.02), [0, 0.095, -0.05], "#a8463c"); for (const s of [-1, 1]) for (const z of [-0.17, 0.07]) post.put(BALLS, [s * 0.26, 0.075, z], "#ffcf6a", { s: [0.016, 0.01, 0.016] });
  post.put(rb(0.018, 1.10, 0.066, 0.006), [-0.106, 0.65, -0.05], "#b3202c"); post.put(rb(0.018, 1.10, 0.066, 0.006), [0.106, 0.65, -0.05], "#b3202c");
  const board = new Bag(); board.put(rb(0.90, 0.31, 0.07, 0.05, 4), [0, 0, 0], "#8d1f3c", { grad: 0.4 }); board.put(rb(0.94, 0.03, 0.09, 0.012), [0, 0.165, 0], "#ffc24a"); board.put(rb(0.94, 0.03, 0.09, 0.012), [0, -0.165, 0], "#ffc24a"); for (const s of [-1, 1]) { board.put(rb(0.03, 0.34, 0.09, 0.012), [s * 0.46, 0, 0], "#ffc24a"); board.put(BALLS, [s * 0.46, 0.175, 0], "#ffd97a", { s: [0.03, 0.03, 0.045] }); board.put(BALLS, [s * 0.46, -0.175, 0], "#ffd97a", { s: [0.03, 0.03, 0.045] }); } for (let i = 0; i < 5; i++) { board.put(CYL, [-0.34 + 0.17 * i, 0.195, 0.005], "#c98a35", { s: [0.026, 0.035, 0.026] }); }
  const prof: [number, number][] = [[0.001, 0.115], [0.018, 0.112], [0.034, 0.098], [0.042, 0.07], [0.047, 0.03], [0.062, 0.004], [0.066, -0.006], [0.058, -0.004], [0.04, 0.02], [0.001, 0.06]], bell = new THREE.LatheGeometry(prof.map((q) => new THREE.Vector2(...q)), 28);
  return { face, hand: hand.done().solid, post: post.done().solid, board: board.done().solid, bell };
});
const marqueeM = lazy(() => { const map = canvasTex(1024, 330, (x) => { x.fillStyle = "#000"; x.fillRect(0, 0, 1024, 330); x.fillStyle = "#fff"; fit(x, "LAST RIDE", 512, 96, 172, 930); fit(x, "TONIGHT", 512, 242, 150, 800); });
  return new THREE.ShaderMaterial({ uniforms: { map: { value: map }, on: { value: 5 }, gr: { value: 0 }, t: uT }, vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D map; uniform float on,gr,t; varying vec2 vU; void main(){ float a=texture2D(map,vU).r; float z=(vU.x-0.115)/0.77*4.0; float l=0.0; for(int i=0;i<5;i++){ float b=clamp(on-float(i),0.0,1.0); float d=abs(z-float(i)); l+=b*exp(-d*d*0.9); } l=min(l*0.72,1.15); l=max(l,gr);
      vec3 bg=mix(vec3(0.050,0.018,0.060),vec3(0.34,0.050,0.050),l*(0.55+0.45*vU.y)); bg=mix(bg,vec3(0.02,0.24,0.09),gr); vec3 tx=mix(vec3(0.20,0.15,0.17),vec3(1.75,1.22,0.58),l); tx=mix(tx,vec3(0.5,2.1,0.9),gr); vec3 c=mix(bg,tx,a); gl_FragColor=vec4(c,1.0); ${OUTC} }` }); });
export const BULB_X = [0, 1, 2, 3, 4].map((i) => 0.62 - 0.06 - 0.34 + 0.17 * i);
/** origin = foot of the post. Everything readable stands to the left of it, over the head of whoever is being measured */
const HeightSign: React.FC<{ t: number; bulbs: number; ding?: number; dingK?: number }> = ({ t, bulbs, ding = -1, dingK = 1 }) => {
  const G = signG(), M = useMemo(() => ({
    face: new THREE.MeshStandardMaterial({ map: handT(), roughness: 0.55 }), plank: new THREE.MeshStandardMaterial({ map: plankT(), roughness: 0.6 }), brass: new THREE.MeshPhysicalMaterial({ color: "#ffbe4a", metalness: 0.9, roughness: 0.22, envMapIntensity: 1.6, side: THREE.DoubleSide }),
    neon: new THREE.MeshBasicMaterial({ color: "#ff3020" }), core: new THREE.MeshBasicMaterial({ color: "#ff8080" }), glass: Array.from({ length: 5 }, () => new THREE.MeshPhysicalMaterial({ color: "#4a3f48", roughness: 0.08, clearcoat: 1, emissive: "#ffb050", emissiveIntensity: 0 })), wire: new THREE.MeshBasicMaterial({ color: "#1c1418" }),
  }), []);
  const g = ding < 0 ? 0 : dingK * smooth(ding / 0.05) * (1 - smooth((ding - (dingK < 1 ? 0.25 : 1.0)) / 0.45)) * (0.82 + 0.18 * Math.cos(ding * 15)), sw = ding < 0 ? 0 : ring(ding, 3.4, 3.2), pop = ding < 0 ? 0 : ring(ding, 4.2, 5);
  const buzz = 1 + 0.05 * Math.sin(t * 47) * Math.sin(t * 9.1), col = new THREE.Color(0.92 * buzz, 0.002, 0.030).lerp(new THREE.Color(0.02, 0.80, 0.16), g); M.neon.color.copy(col); M.core.color.setRGB(1.25, 0.20, 0.24).lerp(new THREE.Color(0.45, 1.15, 0.62), g);
  const lit = [0, 1, 2, 3, 4].map((i) => clamp01(bulbs - i)); lit.forEach((b, i) => { M.glass[i].emissiveIntensity = (3.4 - 1.6 * g) * b * (0.95 + 0.05 * Math.sin(t * 8 + i * 2)); M.glass[i].emissive.set(g > 0.5 ? "#8dffb0" : "#ffb458"); M.glass[i].color.set("#4a3f48").lerp(C("#ffdca0"), b); });
  const mq = marqueeM(); useLayoutEffect(() => { mq.uniforms.on.value = bulbs; mq.uniforms.gr.value = g * 0.75; });
  const by = 2.0 + 0.012 * pop;
  return (
    <group position={SIGN_AT}>
      <mesh geometry={G.post} material={VC()} castShadow receiveShadow />
      <mesh geometry={plankBox()} material={M.plank} position={[0, 0.655, -0.05]} castShadow receiveShadow />
      {/* the hand, its bottom edge is the line */}
      <group position={[0.02, LINE_Y + 0.02, -0.012]} rotation={[0, 0, -0.05 * sw]}>
        <group position={[-0.02 - 0.62, 0, 0]} scale={[1, 1 + 0.05 * pop, 1]}><mesh geometry={G.face} material={M.face} castShadow receiveShadow /><mesh geometry={G.hand} material={VCG()} castShadow receiveShadow /></group>
      </group>
      <mesh geometry={CAPS()} material={M.neon} position={[-0.44, LINE_Y, 0.045]} rotation={[0, 0, Math.PI / 2 - 0.02 * sw]} />
      <mesh geometry={CAPS()} material={M.core} position={[-0.44, LINE_Y + 0.004, 0.062]} rotation={[0, 0, Math.PI / 2 - 0.02 * sw]} scale={[0.34, 0.985, 0.34]} />
      {[-0.90, -0.62, -0.30, 0.02].map((x) => <mesh key={x} geometry={CYL} material={M.wire} position={[x, LINE_Y + 0.012, 0.022]} rotation={[Math.PI / 2, 0, 0]} scale={[0.009, 0.05, 0.009]} />)}
      {/* LAST RIDE TONIGHT and its five bulbs */}
      <group position={[-0.06, 1.795, 0.0]} rotation={[0, 0, 0.018 * sw]}>
        <mesh geometry={G.board} material={VCG()} castShadow receiveShadow />
        <mesh geometry={PLANE} material={mq} position={[0, 0, 0.0365]} scale={[0.86, 0.277, 1]} />
        {lit.map((b, i) => <group key={i} position={[-0.34 + 0.17 * i, 0.222, 0.005]}><mesh geometry={bulbG()} material={M.glass[i]} castShadow />{b < 0.5 && <mesh geometry={BOX} material={M.wire} position={[0, 0.012, 0.043]} rotation={[0, 0, 0.7]} scale={[0.026, 0.004, 0.002]} />}</group>)}
      </group>
      {/* the brass bell on its bracket */}
      <mesh geometry={BOX} material={M.brass} position={[0.115, 1.60, -0.02]} scale={[0.2, 0.014, 0.02]} />
      <group position={[0.2, 1.595, -0.02]} rotation={[0, 0, 0.75 * (ding < 0 ? 0 : ring(ding, 2.6, 2.2))]}><mesh geometry={G.bell} material={M.brass} position={[0, -0.125, 0]} castShadow /><mesh geometry={BALLS} material={M.wire} position={[0.05 * (ding < 0 ? 0 : ring(ding, 2.6, 2.0)), -0.13, 0]} scale={0.017} /></group>
      <Glows list={[...lit.map((b, i) => ({ p: [-0.40 + 0.17 * i, by + 0.03, 0.05] as V3, s: 0.24, c: g > 0.5 ? "#6dff9a" : "#ffa040", k: 0.42 * b })), ...[-0.98, -0.80, -0.62, -0.44, -0.26, -0.08, 0.1].map((x) => ({ p: [x, LINE_Y, 0.08] as V3, s: 0.34, c: g > 0.4 ? "#10ff60" : "#ff0014", k: g > 0.4 ? 0.20 : 0.50 }))]} />
      <pointLight position={[-0.32, LINE_Y - 0.03, 0.30]} color={g > 0.4 ? "#3cff88" : "#ff4a30"} intensity={0.34 + 0.12 * g} distance={2.2} decay={1.8} />
      {g > 0 && dingK === 1 && [0, 1, 2].map((i) => { const u = clamp01((ding - i * 0.09) / 0.5); return u <= 0 || u >= 1 ? null : <mesh key={i} position={[0.2, 1.5, 0.05]} scale={0.10 + 0.32 * u}><torusGeometry args={[1, 0.045 * (1 - u), 6, 40]} /><meshBasicMaterial color={C("#baffcf", 1.6)} transparent opacity={0.75 * (1 - u)} depthWrite={false} /></mesh>; })}
    </group>
  );
};
const plankBox = lazy(() => rb(0.2, 1.10, 0.045, 0.006, 1)), CAPS = lazy(() => new THREE.CapsuleGeometry(0.021, 1.22, 6, 14)), bulbG = lazy(() => new THREE.LatheGeometry([[0.001, 0.05], [0.02, 0.046], [0.036, 0.03], [0.042, 0.01], [0.036, -0.012], [0.024, -0.028], [0.02, -0.04]].map((q) => new THREE.Vector2(q[0], q[1])), 20));

/* ================================ stalls, gate, crowd, strings ================================ */
const NAMES = ["CANDYFLOSS", "HOOK A DUCK", "POPCORN", "TOFFEE PEARS", "WIN A FISH", "COCONUTS"];
const signsM = lazy(() => new THREE.MeshBasicMaterial({ map: canvasTex(1024, 1024, (x) => { const B = ["#c2185b", "#0f6fb8", "#c62828", "#6a2fb0", "#00796b", "#b45309"]; NAMES.forEach((n, i) => { const X = (i % 2) * 512, Y = Math.floor(i / 2) * 170; x.fillStyle = B[i]; x.fillRect(X, Y, 512, 160); x.strokeStyle = "#ffe08a"; x.lineWidth = 9; x.strokeRect(X + 9, Y + 9, 494, 142); x.fillStyle = "#fff3cf"; fit(x, n, X + 256, Y + 84, 92, 440); }); const g = x.createLinearGradient(0, 560, 0, 1000); g.addColorStop(0, "#ff7a3a"); g.addColorStop(1, "#c2185b"); x.fillStyle = g; x.fillRect(0, 540, 1024, 484); x.strokeStyle = "#ffe08a"; x.lineWidth = 16; x.strokeRect(18, 558, 988, 448); x.fillStyle = "#fff3cf"; x.strokeStyle = "#5a1036"; x.lineJoin = "round"; x.lineWidth = 26; x.font = font(200); x.textAlign = "center"; x.textBaseline = "middle"; x.strokeText("THE", 512, 652, 400); x.fillText("THE", 512, 652, 400); x.font = font(260); x.strokeText("BIG PEEL", 512, 858, 900); x.fillText("BIG PEEL", 512, 858, 900); }), color: new THREE.Color(1.15, 1.1, 1.05) }));
const signPlane = (i: number) => { const g = new THREE.PlaneGeometry(1, 1), uv = g.attributes.uv, u0 = i < 0 ? 0 : (i % 2) * 0.5, u1 = i < 0 ? 1 : u0 + 0.5, v1 = i < 0 ? 1 - 540 / 1024 : 1 - (Math.floor(i / 2) * 170) / 1024, v0 = i < 0 ? 0 : v1 - 160 / 1024; for (let k = 0; k < 4; k++) uv.setXY(k, uv.getX(k) ? u1 : u0, uv.getY(k) ? v1 : v0); return g; };
type Stall = { at: V3; ry: number; a: string; b?: string; n: number; w?: number };
const STALLS: Stall[] = [
  { at: [-3.5, 0, -4.2], ry: 0.55, a: "#ff4d7a", n: 0 }, { at: [4.3, 0, -3.4], ry: -0.7, a: "#2f9be0", n: 1 }, { at: [-5.6, 0, -8.2], ry: 0.5, a: "#ffb02e", n: 2 }, { at: [6.4, 0, -7.6], ry: -0.55, a: "#8a5cf0", n: 3 }, { at: [-6.6, 0, -0.6], ry: 1.35, a: "#22b39a", n: 4 }, { at: [6.6, 0, 0.8], ry: -1.5, a: "#ff6a3a", n: 5 },
  { at: [-3.6, 0, 6.4], ry: 2.6, a: "#ffb02e", n: 2 }, { at: [0.4, 0, 8.2], ry: 3.14, a: "#ff4d7a", n: 0 }, { at: [4.2, 0, 6.6], ry: -2.6, a: "#2f9be0", n: 1 },
];
const fairground = lazy(() => {
  const b = new Bag(), L: Lamp[] = [], signs: THREE.BufferGeometry[] = [];
  const place = (s: Stall) => { const q = new THREE.Matrix4().makeRotationY(s.ry).setPosition(...s.at), W = s.w ?? 2.5, D = 1.5, c = new Bag(), at = (p: V3): V3 => { const v = vec(p).applyMatrix4(q); return [v.x, v.y, v.z]; };
    c.box(W, 0.95, 0.1, [0, 0.475, D / 2], s.a, { grad: 0.5 }); for (let i = 0; i < 7; i++) if (i % 2) c.box(W / 7, 0.93, 0.02, [-W / 2 + (W / 7) * (i + 0.5), 0.475, D / 2 + 0.06], "#fff0d8", { grad: 0.5 }); c.box(W + 0.16, 0.08, 0.42, [0, 0.98, D / 2 + 0.03], "#c98a4a");
    c.box(W, 2.2, 0.06, [0, 1.1, -D / 2], C("#ff9f4a", 0.95), { glow: true, grad: 0.9 }); for (const x of [-1, 1]) { c.box(0.05, 2.2, D, [(x * W) / 2, 1.1, 0], "#7a3b52"); c.put(CYL, [x * (W / 2 + 0.03), 1.2, D / 2 + 0.1], "#fff0d8", { s: [0.045, 2.4, 0.045] }); }
    for (let i = 0; i < 9; i++) { const g = new THREE.CylinderGeometry(0.12, 1, 1, 9, 1, true, (i / 9) * TAU, TAU / 9); c.put(g, [0, 2.85, 0], i % 2 ? "#fff0d8" : s.a, { s: [W * 0.72, 0.95, D * 0.95], grad: 0.5 }); } c.put(BALLS, [0, 3.38, 0], C(GOLD, 2.2), { s: [0.11, 0.11, 0.11], glow: true });
    for (let i = 0; i < 9; i++) c.put(BIT, [-W / 2 + (W / 9) * (i + 0.5), 2.32, D / 2 + 0.22], i % 2 ? "#fff0d8" : s.a, { s: [W / 18, 0.15, 0.05] });
    // prizes: rows of soft round things that catch the light
    for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const x = -W / 2 + 0.25 + i * ((W - 0.5) / 6), k = PAPER[(i + r * 3 + s.n) % 7]; c.put(BLOB, [x, 1.35 + r * 0.48, -D / 2 + 0.2], k, { s: [0.13, 0.15, 0.11] }); c.put(BIT, [x, 1.55 + r * 0.48, -D / 2 + 0.23], k, { s: [0.09, 0.09, 0.08] }); }
    for (const [x, col] of [[-0.8, "#ff9ac0"], [-0.5, "#9fdcff"], [0.55, "#ff9ac0"], [0.85, "#ffd97a"]] as const) { c.put(BALLS, [x, 1.32, D / 2 + 0.05], col, { s: [0.13, 0.17, 0.13] }); c.box(0.018, 0.24, 0.018, [x, 1.1, D / 2 + 0.05], "#e8d0a0"); }
    for (const g of c.s) { g.applyMatrix4(q); b.s.push(g); } for (const g of c.g) { g.applyMatrix4(q); b.g.push(g); }
    for (let i = 0; i <= 14; i++) L.push({ p: at([-W / 2 - 0.05 + (W + 0.1) * (i / 14), 2.17, D / 2 + 0.29]), s: 0.115, c: C(i % 2 ? CREAM : GOLD, 2.4), m: 1, f: i / 5, v: 1.3 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; for (let j = 1; j < 5; j++) L.push({ p: at([Math.sin(a) * W * 0.72 * lerp(1, 0.12, j / 5), 2.4 + 0.95 * (j / 5), Math.cos(a) * D * 0.95 * lerp(1, 0.12, j / 5)]), s: 0.075, c: C(CREAM, 1.8), m: 1, f: j / 5, v: 0.9 }); }
    const g = signPlane(s.n); g.scale(1.9, 0.5, 1); g.translate(0, 2.68, D / 2 + 0.36); g.rotateX(0); g.applyMatrix4(q); signs.push(g); c.s = []; const bk = new THREE.Matrix4().multiplyMatrices(q, new THREE.Matrix4().makeTranslation(0, 2.68, D / 2 + 0.33)); b.mat(BOX, bk.multiply(new THREE.Matrix4().makeScale(2.0, 0.6, 0.04)), C("#ffc24a")); };
  const rear = new Bag(), swap = (a: Bag, c: Bag) => { [a.s, c.s] = [c.s, a.s]; [a.g, c.g] = [c.g, a.g]; }; STALLS.slice(0, 6).forEach(place); swap(b, rear); STALLS.slice(6).forEach(place); swap(b, rear);
  // the way in to the ride: two striped towers, an arch of lamps, its name
  const gz = -9.2, gx = 2.9; for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) b.put(CYLF, [gx + s * 1.75, 0.22 + i * 0.44, gz], i % 2 ? "#fff0d8" : "#f0474f", { s: [0.34, 0.44, 0.34] }); b.put(new THREE.ConeGeometry(0.5, 0.9, 20), [gx + s * 1.75, 3.95, gz], "#ffcf4a", { grad: 0.6 }); b.put(BALLS, [gx + s * 1.75, 4.5, gz], C(HOT, 2.4), { s: [0.13, 0.13, 0.13], glow: true }); for (let i = 0; i < 22; i++) L.push({ p: [gx + s * 1.75 + 0.36 * Math.sin(i * 0.9), 0.3 + i * 0.15, gz + 0.36 * Math.abs(Math.cos(i * 0.9))], s: 0.11, c: C(i % 2 ? CREAM : HOT, 2.3), m: 1, f: i / 7, v: 1.4 }); }
  for (let i = 0; i <= 30; i++) { const a = Math.PI * (i / 30); for (const r of [1.62, 1.80]) L.push({ p: [gx + r * Math.cos(a), 2.95 + r * 0.72 * Math.sin(a), gz + 0.28], s: 0.12, c: C(r > 1.7 ? HOT : GOLD, 2.4), m: 1, f: i / 10 + (r > 1.7 ? 0.5 : 0), v: r > 1.7 ? -1.2 : 1.2 }); }
  { const g = signPlane(-1); g.scale(2.9, 1.25, 1); g.translate(gx, 3.42, gz + 0.24); signs.push(g); b.box(3.0, 1.36, 0.12, [gx, 3.42, gz + 0.16], "#ffc24a"); }
  // queue ropes and a ticket box
  for (const s of [-1, 1]) { let p0: V3 | null = null; for (let i = 0; i < 10; i++) { const k = i / 9, p: V3 = [lerp(gx, 1.75, smooth(k)) + s * 0.48, 0, lerp(gz + 0.7, -2.3, k)]; b.put(CYL, [p[0], 0.4, p[2]], "#ffd27a", { s: [0.022, 0.8, 0.022] }); b.put(BALLS, [p[0], 0.83, p[2]], "#ffe6a8", { s: [0.045, 0.045, 0.045] }); b.put(CYL, [p[0], 0.02, p[2]], "#ffd27a", { s: [0.12, 0.04, 0.12] }); if (p0) for (let j = 0; j < 6; j++) { const f = (k: number) => new THREE.Vector3(lerp(p0![0], p[0], k), 0.74 - 0.5 * k * (1 - k), lerp(p0![2], p[2], k)); b.rod(f(j / 6), f((j + 1) / 6), 0.02, "#e0304a"); } p0 = p; } }
  b.put(rb(0.95, 2.0, 0.9, 0.08), [gx + 2.75, 1.0, gz + 0.7], "#3f6fd8", { grad: 0.5 }); b.box(0.7, 0.7, 0.05, [gx + 2.75, 1.32, gz + 1.17], C("#ffb45a", 1.5), { glow: true }); b.put(new THREE.ConeGeometry(0.85, 0.7, 4), [gx + 2.75, 2.35, gz + 0.7], "#f0474f", { r: [0, Math.PI / 4, 0] });
  // poles for the strings
  for (const [x, z, h] of POLES) { b.put(CYL, [x, h / 2, z], "#7f86c8", { s: [0.04, h, 0.04] }); b.put(BALLS, [x, h + 0.06, z], C(GOLD, 2), { s: [0.08, 0.08, 0.08], glow: true }); }
  const fl = new Bag(), tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0, -1, 0, 0.5, 0, 0], 3)); tri.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  WIRES.forEach(([a, c, sag, flags], w) => { const A = vec(a), B = vec(c), n = Math.round(A.distanceTo(B) / 0.3), f = (k: number) => A.clone().lerp(B, k).setY(lerp(a[1], c[1], k) - 4 * sag * k * (1 - k)), yaw = Math.atan2(-(c[2] - a[2]), c[0] - a[0]);
    for (let i = 0; i < n; i++) { b.rod(f(i / n), f((i + 1) / n), 0.006, "#1c1a30"); const p = f((i + 0.5) / n); if (flags) fl.put(tri, [p.x, p.y, p.z], C(PAPER[(i + w) % 6], 0.95), { s: [0.2, 0.26, 1], r: [0, yaw, (hash(i) - 0.5) * 0.2] }); if (!flags || i % 2) { b.put(CYL, [p.x, p.y - 0.025, p.z], "#1c1a30", { s: [0.014, 0.05, 0.014] }); L.push({ p: [p.x, p.y - 0.075, p.z], s: 0.105, c: C(["#ffd08a", "#ffb060", "#ffe6b8"][i % 3], 2.5), m: 0 }); } } });
  const sg = mergeGeometries(signs)!, g = obj(b.done()), flags = new THREE.Mesh(fl.done().solid, nightM({ double: true, flap: true, warm: 1.3 })), sm = new THREE.Mesh(sg, signsM()); flags.frustumCulled = sm.frustumCulled = false; const rg = obj(rear.done()); rg.children.forEach((q) => { q.frustumCulled = true; }); g.add(rg, flags, sm, lampsObj(L)); return g;
});
const POLES: [number, number, number][] = [[-2.5, -1.5, 3.3], [3.1, -1.7, 3.4], [-3.2, 1.9, 3.3], [3.2, 2.1, 3.3]];
const WIRES: [V3, V3, number, boolean][] = [[[-2.5, 3.3, -1.5], [3.1, 3.4, -1.7], 0.62, true], [[-2.5, 3.2, -1.5], [1.15, 4.4, -9.2], 0.8, false], [[3.1, 3.3, -1.7], [4.65, 4.4, -9.2], 0.6, false], [[-3.2, 3.3, 1.9], [3.1, 3.4, -1.7], 0.75, false], [[-3.2, 3.2, 1.9], [-2.5, 3.2, -1.5], 0.4, true], [[-3.2, 3.3, 1.9], [3.2, 3.3, 2.1], 0.5, true], [[3.2, 3.2, 2.1], [3.1, 3.3, -1.7], 0.4, true]];

const folkG = lazy(() => [0, 1, 2].map((k) => { const b = new Bag(), w = "#ffffff"; b.put(BLOB, [0, k === 1 ? 0.92 : 0.82, 0], w, { s: k === 1 ? [0.31, 0.36, 0.30] : [0.36, 0.36, 0.34], grad: 0.4 }); if (k === 1) b.put(BLOB, [0, 1.28, 0], w, { s: [0.17, 0.2, 0.17] }); for (const s of [-1, 1]) { b.rod(new THREE.Vector3(s * 0.13, 0.55, 0), new THREE.Vector3(s * 0.15, 0.06, 0), 0.045, "#5a4a60"); b.put(BIT, [s * 0.15, 0.05, 0.05], "#d8a0a0", { s: [0.08, 0.055, 0.12] }); b.rod(new THREE.Vector3(s * 0.32, 0.85, 0), new THREE.Vector3(s * 0.44, k === 2 && s > 0 ? 1.28 : 0.55, 0.1), 0.04, "#5a4a60"); }
  if (k === 0) { b.put(CYLL, [0, 1.17, 0], "#3a2a50", { s: [0.24, 0.03, 0.24] }); b.put(CYLL, [0, 1.28, 0], "#3a2a50", { s: [0.15, 0.2, 0.15] }); } else if (k === 1) { b.put(BLOB, [0, 1.13, 0], w, { s: [0.215, 0.26, 0.21] }); b.rod(new THREE.Vector3(0, 1.44, 0), new THREE.Vector3(0.03, 1.60, 0), 0.02, "#5a4a60"); b.put(BLOB, [0.10, 1.57, 0], "#7fc060", { s: [0.10, 0.03, 0.05], r: [0, 0, 0.4] }); } else { b.put(new THREE.ConeGeometry(0.13, 0.3, 10), [0, 1.28, 0], "#ffd35a", { r: [0, 0, -0.2] }); b.put(BLOB, [0.44, 1.55, 0.1], "#ff9ac8", { s: [0.17, 0.2, 0.17] }); } return b.done().solid; }));
const PEOPLE = ["#ff8a3a", "#e0405a", "#8ac84a", "#ffcf4a", "#8f5cc0", "#ff7f9f", "#5fa0e0"];
const Crowd: React.FC<{ t: number }> = ({ t }) => {
  const m = useMemo(() => nightM({ warm: 0.55, soft: true }), []), base = useMemo(() => Array.from({ length: 66 }, (_, i) => { const lane = i % 6, walk = i % 3 === 0, z = [-4.7, -5.6, -6.8, -8.2, -10.2, 5.4][lane] - 0.6 * hash(i * 3.7), wide = Math.min(9, 2.6 + Math.abs(z) * 0.75); let x = (hash(i * 7.1) - 0.5) * 2 * wide; { const q = lerp(1.75, 2.9, smooth((-2.3 - z) / 6.2)); if (z < 0 && Math.abs(x - q) < 0.8) x = q + (hash(i * 4.4) - 0.5) * 0.5; } return { x, z, walk, dir: i % 2 ? 1 : -1, wide: wide + 3, s: 0.68 + 0.42 * hash(i * 5.5), c: C(PEOPLE[i % 7], 0.9), k: i % 3, f: hash(i) }; }), []);
  const L: Put[][] = [[], [], []]; for (const p of base) { const v = 0.45 + 0.3 * p.f, x = p.walk ? ((((p.x + p.dir * v * t + p.wide) % (2 * p.wide)) + 2 * p.wide) % (2 * p.wide)) - p.wide : p.x, st = t * (p.walk ? 7.5 : 2.6) + p.f * 9; L[p.k].push({ p: [x, p.s * (p.walk ? 0.05 * Math.abs(Math.sin(st)) : 0.02 * Math.sin(st) + 0.02), p.z], r: [0, p.walk ? p.dir * 1.2 : Math.PI + (p.f - 0.5) * 1.6 + 0.15 * Math.sin(t * 0.7 + p.f * 20), (p.walk ? 0.07 : 0.03) * Math.sin(st)], s: p.s, c: p.c }); }
  return <>{folkG().map((g, i) => <Many key={i} g={g} m={m} list={L[i]} max={22} tint />)}</>;
};
const balM = lazy(() => new THREE.MeshPhysicalMaterial({ roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.5 }));
const balG = lazy(() => { const g = new THREE.SphereGeometry(1, 20, 13), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) * (y < 0 ? 1 - 0.18 * y * y : 1), y * 1.16, p.getZ(i) * (y < 0 ? 1 - 0.18 * y * y : 1)); } g.computeVertexNormals(); return g; });
const Balloons: React.FC<{ t: number }> = ({ t }) => {
  const str = useMemo(() => { const b = new Bag(); BUNCH.forEach((q) => b.rod(new THREE.Vector3(-2.15, 1.0, -2.3), new THREE.Vector3(q[0], q[1] - 0.22, q[2]), 0.004, "#e8e0ff")); b.put(CYL, [-2.15, 0.5, -2.3], "#8a5a3a", { s: [0.05, 1.0, 0.05] }); b.put(CYL, [-2.15, 0.15, -2.3], "#e0405a", { s: [0.22, 0.3, 0.22] }); return obj(b.done()); }, []);
  const l: Put[] = BUNCH.map((q, i) => ({ p: [q[0] + 0.03 * Math.sin(t * 1.1 + i), q[1] + 0.02 * Math.sin(t * 1.4 + i * 2), q[2]], r: [0, 0, 0.1 * Math.sin(t * 1.2 + i)], s: 0.2 + 0.03 * hash(i), c: C(PAPER[i % 6], 0.95) }));
  for (let i = 0; i < 7; i++) { const u = (t / DUR + hash(i * 3.3)) % 1; l.push({ p: [-5 + 10.5 * hash(i * 7.9) + 0.5 * Math.sin(t * 0.5 + i), 2.2 + 17 * u, -7 - 9 * hash(i * 1.9)], r: [0, 0, 0.1 * Math.sin(t + i)], s: 0.24, c: C(PAPER[(i * 2) % 6], 0.95) }); }
  return <><primitive object={str} dispose={null} /><Many g={balG()} m={balM()} list={l} tint /></>;
};
const BUNCH: V3[] = [[-2.15, 2.25, -2.3], [-2.5, 2.05, -2.35], [-1.82, 2.02, -2.25], [-2.32, 2.55, -2.45], [-1.95, 2.52, -2.4], [-2.66, 2.4, -2.5], [-1.66, 2.36, -2.45], [-2.15, 1.85, -2.1]];
const motes = (n: number, c: V3, r: V3, s: number, k = 1.2): Lamp[] => Array.from({ length: n }, (_, i) => ({ p: [c[0] + (hash(i * 3.1) - 0.5) * 2 * r[0], c[1] + (hash(i * 5.3) - 0.5) * 2 * r[1], c[2] + (hash(i * 7.9) - 0.5) * 2 * r[2]], s: s * (0.6 + 0.8 * hash(i * 9.7)), c: C(["#ffc27a", "#ff9ac0", "#ffe6b8", "#9fdcff"][i % 4], k), m: 4, f: hash(i * 1.3), v: 0.6 + 0.7 * hash(i * 2.9) }));
const fairMotes = lazy(() => { const o = lampsObj([...motes(54, [-0.4, 1.4, -1.1], [2.8, 1.4, 1.5], 0.018), ...motes(40, [-1.0, 0.14, 0.55], [1.2, 0.12, 0.4], 0.0035)]); return o; });

const FLOSS = (t: number) => [[-3.0, 0.7, -3.6, 2.3], [-1.0, 0.45, -4.0, 2.0], [1.2, 0.6, -3.9, 2.3], [3.0, 0.8, -4.4, 2.6], [-1.9, 1.2, -7.4, 3.4], [1.9, 1.1, -7.9, 3.4]].map((q, i) => ({ p: [q[0] + 0.3 * Math.sin(t * 0.25 + i * 2), q[1], q[2]] as V3, s: q[3], c: i % 2 ? "#ff6a9a" : "#ff9a6a", k: 0.10 }));
/** the funfair. `focus`/`span`: middle and half-width of the area with crisp shadows (shrink it for close shots of tiny people) */
export const Fair: React.FC<{ t: number; bulbs?: number; ding?: number; dingK?: number; wet?: number; focus?: V3; span?: number; crowd?: boolean; litter?: boolean; mirror?: boolean; light?: number; children?: React.ReactNode }> = ({ t, bulbs = 5, ding, dingK = 1, wet = 1, focus = [-0.3, 0.4, 0.1], span = 2.6, crowd = true, litter: lit = true, mirror = true, light = 1, children }) => (
  <>
    <NightSky /><Lights at={focus} size={span} k={light} /><Skyline t={t} /><primitive object={fairground()} dispose={null} /><primitive object={fairMotes()} dispose={null} /><Glows list={FLOSS(t)} order={10} />
    {crowd && <Crowd t={t} />}<Balloons t={t} /><HeightSign t={t} bulbs={bulbs} ding={ding} dingK={dingK} /><Ground t={t} wet={wet} litter={lit} mirror={mirror} />
    {children}
  </>
);

/* ================================ the puddle, 25 times life size ================================ */
/* Own world: 1 unit here = 4 cm, water level y = 0, puddle about 12.5 wide. A 4.5 cm Pip is 1.125 tall, like in any normal shot. */
export const PUDDLE_SCALE = 25;
/** where the drop hangs: x, z of its axis and the height of the lamp's lip it hangs from */
export const DROP_AT: V3 = [0.35, 6.75, -0.5];
/** seconds from letting go (fall = 0) to touching the water */
export const DROP_TIME = 0.42;
const PC = [0.2, -1.2], PR = [6.3, 4.5];
const shore = (x: number, z: number) => { const a = Math.atan2(z - PC[1], x - PC[0]), k = 1 + 0.10 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7 + 2) + 0.03 * Math.sin(a * 13); return Math.hypot((x - PC[0]) / PR[0], (z - PC[1]) / PR[1]) / k; };
/** height of the gravel, for feet outside the water (water is y = 0) */
export const shoreY = (x: number, z: number) => { const q = shore(x, z), r = smooth((q - 0.72) / 0.62); return -0.55 + 0.95 * r + 0.16 * (vn1(x * 0.5, z * 0.5, 3) - 0.5) * r; };
const WAVE = { a: 0.55, k: 2.7, c: 4.6, w: 1.5 };
/** height of the water at a point, `splash` seconds after the drop landed */
export const waterY = (x: number, z: number, t: number, splash = -1) => { let y = 0.018 * Math.sin(x * 1.3 + t * 1.7) + 0.014 * Math.sin(z * 1.9 - t * 1.3 + x * 0.6); if (splash > 0) { const r = Math.hypot(x - DROP_AT[0], z - DROP_AT[2]), f = r - WAVE.c * splash; y += WAVE.a * Math.exp(-splash * 1.5) * Math.sin(WAVE.k * f) * Math.exp(-((f / WAVE.w) ** 2)) * smooth(splash / 0.15); y -= 0.5 * Math.exp(-((r / 1.1) ** 2)) * Math.exp(-splash * 4) * Math.cos(splash * 11); } return y; };

const inner = lazy(() => {
  const s = new THREE.Scene(), rt = new THREE.WebGLRenderTarget(720, 720, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), c = new THREE.PerspectiveCamera(49, 1, 0.1, 400);
  const sky = new THREE.Mesh(skyG, skyM()); sky.frustumCulled = false; sky.renderOrder = -20; s.add(sky); c.position.set(-0.4, 1.4, 1.2); c.lookAt(-0.75, 3.7, -15); c.updateMatrixWorld();
  const fl = new THREE.Mesh(new THREE.CircleGeometry(90, 40), new THREE.ShaderMaterial({ vertexShader: `varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.0); }`, fragmentShader: `varying vec3 vW; ${NZ} ${HAZE} void main(){ float n=vn(vW.xz*vec2(3.0,0.7)); vec3 c=vec3(0.05,0.025,0.06)+vec3(0.85,0.42,0.22)*pow(n,3.0)*1.3; gl_FragColor=vec4(haze(c,vW,1.0),1.0); }` })); fl.rotation.x = -Math.PI / 2; s.add(fl);
  let last = NaN;
  return { rt, draw: (r: THREE.WebGLRenderer, t: number) => { if (last === t) return; last = t; const g = [skyline().G, fairground()], par = g.map((q) => q.parent), old = r.getRenderTarget(), au = r.shadowMap.autoUpdate; skyline().update(t); s.add(...g); r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.state.buffers.depth.setMask(true); r.clear(); r.render(s, c); r.setRenderTarget(old); r.shadowMap.autoUpdate = au; g.forEach((q, i) => (par[i] ? par[i]!.add(q) : s.remove(q))); } };
});
/** water with the whole fair inside it, the wrong way up */
const waterM = (o: { alpha?: number; two?: boolean; big?: boolean } = {}) => new THREE.ShaderMaterial({
  transparent: !!o.alpha, depthWrite: !o.alpha, side: o.two ? THREE.DoubleSide : THREE.FrontSide, uniforms: { tIn: { value: inner().rt.texture }, t: uT, al: { value: o.alpha ?? 1 } },
  vertexShader: `varying vec3 vN,vP; varying vec2 vQ; ${o.big ? "attribute vec2 aQ;" : ""} void main(){ vec4 p=vec4(position,1.0); vec3 n=normal;
    #ifdef USE_INSTANCING
    p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
    #endif
    vec4 v=modelViewMatrix*p; vP=v.xyz; vN=normalMatrix*n; vQ=${o.big ? "vec2((mat3(modelViewMatrix)*vec3(position.x,0.0,position.z)).x*aQ.x,aQ.y)" : "vec2(0.0)"}; gl_Position=projectionMatrix*v; }`,
  fragmentShader: `varying vec3 vN,vP; varying vec2 vQ; uniform sampler2D tIn; uniform float t,al; ${NZ}
    void main(){ vec3 n=normalize(vN), e=normalize(-vP); if(dot(n,e)<0.0) n=-n; vec3 rx=normalize(cross(vec3(0.0,1.0,0.0),e)), uy=cross(e,rx); vec2 q=vec2(dot(n,rx),dot(n,uy)); float f=clamp(dot(n,e),0.0,1.0), r=length(q);
      ${o.big ? "vec2 qq=vec2(vQ.x,vQ.y); float r2=min(1.0,length(qq)); vec2 k=qq*(0.36+0.13*r2*r2);" : "vec2 k=q*(0.37+0.13*r*r);"} k+=0.004*vec2(sin(t*3.0+q.y*9.0),cos(t*2.6+q.x*8.0));
      vec3 c=vec3(textureLod(tIn,0.5-k*0.988,${o.alpha ? "3.2" : "0.0"}).r,textureLod(tIn,0.5-k,${o.alpha ? "3.2" : "0.0"}).g,textureLod(tIn,0.5-k*1.015,${o.alpha ? "3.2" : "0.0"}).b)*${o.alpha ? "0.62" : "1.35"};
      float dark=smoothstep(0.70,0.97,r); c*=mix(1.0,0.10,dark); c+=vec3(0.05,0.09,0.22)*(1.0-f);
      float low=smoothstep(0.35,0.92,-q.y)*smoothstep(1.0,0.86,r); c+=vec3(1.0,0.60,0.30)*low*0.42;
      c+=vec3(1.0,0.74,0.48)*smoothstep(0.90,0.985,r)*(0.35+0.65*max(q.y,0.0))*0.9*(1.0-smoothstep(0.985,1.0,r)); c+=vec3(0.9,0.25,0.6)*smoothstep(0.86,0.97,r)*max(q.x,0.0)*0.45; c+=vec3(0.2,0.6,1.0)*smoothstep(0.86,0.97,r)*max(-q.x,0.0)*0.45;
      ${o.big ? "vec2 hq=vec2(vQ.x,vQ.y>0.0?vQ.y*1.5:vQ.y);" : "vec2 hq=q;"} vec2 w=(hq-vec2(-0.46,0.30))*mat2(0.86,0.5,-0.5,0.86); float hi=smoothstep(0.17,0.13,abs(w.x))*smoothstep(0.10,0.06,abs(w.y+w.x*w.x*1.6)); c+=vec3(1.0,0.95,0.86)*hi*1.5; c+=vec3(1.0,0.95,0.86)*smoothstep(0.06,0.035,length(hq-vec2(-0.66,0.02)))*1.2; c+=vec3(1.0,0.8,0.6)*smoothstep(0.05,0.02,length(hq-vec2(0.46,-0.52)))*0.9;
      float a=mix(0.16+0.74*pow(1.0-f,1.5),1.0,step(0.999,al)); gl_FragColor=vec4(c,min(1.0,a*al+hi*0.6)); ${OUTC} }`,
});
const dropM = lazy(() => waterM()), bigM = lazy(() => waterM({ big: true })), sheetM = lazy(() => waterM({ alpha: 0.92, two: true }));
/** fills the drop's picture before anything that shows it is drawn */
const InnerDraw: React.FC<{ t: number }> = ({ t }) => { const o = useMemo(() => { const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.frustumCulled = false; m.renderOrder = -30; m.onBeforeRender = (r) => inner().draw(r, m.userData.t); return m; }, []); o.userData.t = t; return <primitive object={o} dispose={null} />; };
const DR = 44, DS = 56;
/** the drop: k 0..1 swells on its neck; loose 0..1 lets go and pulls itself round, wob = wobble */
const Drop: React.FC<{ k: number; loose: number; wob: number; at: V3; lean?: number; s?: number }> = ({ k, loose, wob, at, lean = 0, s = 1 }) => {
  const g = useMemo(() => { const q = new THREE.BufferGeometry(), id: number[] = []; for (let i = 0; i < DR; i++) for (let j = 0; j < DS; j++) { const a = i * (DS + 1) + j, b = a + DS + 1; id.push(a, a + 1, b, b, a + 1, b + 1); } q.setIndex(id); q.setAttribute("aQ", new THREE.BufferAttribute(new Float32Array((DR + 1) * (DS + 1) * 2), 2)); q.setAttribute("position", new THREE.BufferAttribute(new Float32Array((DR + 1) * (DS + 1) * 3), 3)); q.setAttribute("normal", new THREE.BufferAttribute(new Float32Array((DR + 1) * (DS + 1) * 3), 3)); return q; }, []);
  useLayoutEffect(() => {
    const R = lerp(0.72, 1.5, k), st = lerp(lerp(0.35, 0.62, k), 0.0, loose), m = lerp(lerp(1.9, 1.35, k), 0, loose), nk = lerp(0.42, 0.30, k) * (1 - loose), Rs = R * (1 + st), sy = 1 + wob, sx = 1 / Math.sqrt(sy), P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, Q = g.attributes.aQ as THREE.BufferAttribute;
    const prof = (v: number): [number, number] => { const T = v * Math.PI, c = Math.cos(T), r0 = R * Math.sin(T) * Math.pow(Math.max(1e-6, Math.sin(T / 2)), m), n0 = nk * Math.exp(-v * 5.5); const r = Math.hypot(r0, n0 * (1 - v)), y = c > 0 ? Rs * (c - 1) : -Rs + R * c; return [r * sx, y * sy]; };
    for (let i = 0; i <= DR; i++) { const v = i / DR, a = prof(v), e = 0.004, p0 = prof(Math.max(0, v - e)), p1 = prof(Math.min(1, v + e)); let nr = -(p1[1] - p0[1]), ny = p1[0] - p0[0]; const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l; if (i === DR) { nr = 0; ny = -1; } if (i === 0 && loose > 0.5) { nr = 0; ny = 1; } for (let j = 0; j <= DS; j++) { const q = (j / DS) * TAU, id = i * (DS + 1) + j, yy = (a[1] / sy + Rs) / (a[1] / sy > -Rs ? Rs : R); Q.setXY(id, 1 / (0.35 * R + 0.65 * Math.max(0.3, a[0])), yy); P.setXYZ(id, a[0] * Math.cos(q), a[1], a[0] * Math.sin(q)); N.setXYZ(id, nr * Math.cos(q), ny, nr * Math.sin(q)); } }
    P.needsUpdate = N.needsUpdate = Q.needsUpdate = true;
  });
  return <mesh geometry={g} material={bigM()} position={at} rotation={[0, 0, lean]} scale={s} frustumCulled={false} />;
};
const macroGround = lazy(() => {
  const g = new THREE.PlaneGeometry(46, 40, 116, 100); g.rotateX(-Math.PI / 2); g.translate(0, 0, -7); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, shoreY(x, z) + 0.05 * (vn1(x * 2.4, z * 2.4, 9) - 0.5)); } g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.42, envMapIntensity: 1.1 }); m.onBeforeCompile = (s) => { s.uniforms.tAgg = { value: aggT() };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vWp=(modelMatrix*vec4(position,1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vWp; uniform sampler2D tAgg; ${NZ}`).replace("#include <map_fragment>", `vec4 ag=texture2D(tAgg,vWp.xz*0.105), a2=texture2D(tAgg,vWp.zx*0.31+0.3); float wetl=1.0-smoothstep(0.0,0.26,vWp.y); diffuseColor.rgb=mix(vec3(0.060,0.056,0.085),vec3(0.27,0.235,0.27),ag.w*0.8+a2.w*0.2)*(0.35+0.85*ag.z)*(0.8+0.3*a2.z)*mix(1.0,0.45,wetl);`).replace("#include <normal_fragment_maps>", `{ vec3 sl=vec3(ag.x-0.5+(a2.x-0.5)*0.4,0.0,ag.y-0.5+(a2.y-0.5)*0.4)*1.8; normal=normalize(normal+(viewMatrix*vec4(sl,0.0)).xyz); }`).replace("#include <roughnessmap_fragment>", `float roughnessFactor=mix(0.55,0.16,wetl);`); };
  return { g, m };
});
const puddleWater = () => {
  const mir = new Mirror(540, 960), g = new THREE.PlaneGeometry(15, 11, 108, 80); g.rotateX(-Math.PI / 2); g.translate(PC[0], 0, PC[1]);
  const m = new THREE.ShaderMaterial({ uniforms: { tRef: { value: mir.rt.texture }, uTM: { value: mir.tm }, tAgg: { value: aggT() }, t: uT, a: { value: -1 }, dr: { value: 0 } },
    vertexShader: `uniform float t,a; varying vec3 vW; varying float vH; float H(vec2 p){ float y=0.018*sin(p.x*1.3+t*1.7)+0.014*sin(p.y*1.9-t*1.3+p.x*0.6); if(a>0.0){ float r=length(p-vec2(${DROP_AT[0]},${DROP_AT[2]})), f=r-${WAVE.c.toFixed(2)}*a; y+=${WAVE.a.toFixed(2)}*exp(-a*1.5)*sin(${WAVE.k.toFixed(2)}*f)*exp(-pow(f/${WAVE.w.toFixed(2)},2.0))*smoothstep(0.0,0.15,a); y-=0.5*exp(-pow(r/1.1,2.0))*exp(-a*4.0)*cos(a*11.0); } return y; }
      varying vec2 vG; void main(){ vec3 p=position; p.y=H(p.xz); vH=p.y; vG=vec2(H(p.xz+vec2(0.06,0.0))-p.y,H(p.xz+vec2(0.0,0.06))-p.y)/0.06; vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0); }`,
    fragmentShader: `uniform sampler2D tRef,tAgg; uniform mat4 uTM; uniform float t,a,dr; varying vec3 vW; varying vec2 vG; varying float vH; ${NZ}
      void main(){ vec2 P=vW.xz, D=P-vec2(${DROP_AT[0]},${DROP_AT[2]}); vec2 q=P*1.5; vec2 g=vG+0.10*vec2(vn(q+vec2(t*0.7,0.0))-vn(q+vec2(t*0.7+0.3,0.0)),vn(q*1.1+vec2(0.0,t*0.6))-vn(q*1.1+vec2(0.0,t*0.6+0.3)));
        float r=length(D); for(int i=0;i<2;i++){ float u=fract(t*0.42+float(i)*0.5); vec2 c=vec2(i==0?-2.7:3.1,i==0?0.7:-2.4); float d=length(P-c), f=d-u*2.6; g+=normalize(P-c+1e-4)*0.10*sin(f*9.0)*exp(-f*f*5.0)*(1.0-u); }
        vec3 n=normalize(vec3(-g.x,1.0,-g.y)), V=normalize(cameraPosition-vW); float cv=clamp(dot(n,V),0.0,1.0); vec4 rp=uTM*vec4(vW.x,0.0,vW.z,1.0); vec2 uv=rp.xy/rp.w+n.xz*vec2(0.10,0.16);
        vec3 R=min(textureLod(tRef,uv,0.6).rgb,vec3(5.0)); float F=0.20+0.80*pow(1.0-cv,2.2);
        vec2 b=P-V.xz*0.35/max(V.y,0.25)-n.xz*0.6; vec4 ag=texture2D(tAgg,b*0.105); float dep=smoothstep(1.02,0.55,length((P-vec2(${PC[0]},${PC[1]}))/vec2(${PR[0].toFixed(1)},${PR[1].toFixed(1)})));
        float ca=pow(clamp(1.0-abs(vn(b*1.1+n.xz*3.0+t*0.25)*2.0-1.0),0.0,1.0),7.0); vec3 bed=mix(vec3(0.07,0.075,0.11),vec3(0.22,0.20,0.25),ag.w)*(0.35+0.8*ag.z); bed=mix(bed,bed*vec3(0.25,0.62,0.80)+vec3(0.004,0.020,0.045),dep*0.85); bed+=vec3(0.65,0.42,0.20)*ca*0.30*exp(-r*r*0.05)*(0.4+0.6*dr);
        vec3 c=mix(bed,R,F); c+=vec3(1.0,0.78,0.5)*pow(max(dot(n,normalize(V+normalize(vec3(-0.35,1.0,-0.7)))),0.0),260.0)*1.6; float cr=smoothstep(0.12,0.42,vH); c+=vec3(0.30,0.42,0.55)*cr*0.35; gl_FragColor=vec4(c,1.0); ${OUTC} }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -4; o.onBeforeRender = (r, s, c) => mir.draw(r, s as THREE.Scene, c, 0, o); return { mir, g, m, o };
};
/** lights far out of focus: the same loop and hills as inside the drop, the right way up */
const bokeh = lazy((): Lamp[] => {
  const l: Lamp[] = [], put = (x: number, y: number, z: number, s: number, c: string, k: number, f: number) => l.push({ p: [x, y, z], s, c: C(c, k), m: 3, f, v: 1.6 + 2 * hash(f * 31) });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; put(-3.3 + 3.4 * Math.cos(a), 6.9 + 3.4 * Math.sin(a), -21, 0.56, i % 3 ? "#ffb04a" : HOT, 0.52, i / 26); }
  for (let i = 0; i < 24; i++) { const x = -11 + i * 0.95, y = 3.0 + 4.6 * Math.exp(-(((x - 6.2) / 3.2) ** 2)) + 0.4 * Math.sin(i); put(x, y, -22, 0.52, i % 4 ? GOLD : "#ff7a5a", 0.46, i * 0.37); }
  for (let i = 0; i < 44; i++) put((hash(i * 3.3) - 0.5) * 22, 1.6 + 3.2 * hash(i * 7.1) ** 1.6, -18 - 5 * hash(i), 0.35 + 0.75 * hash(i * 9.7), ["#ffb04a", HOT, TEAL, "#ffd9a0", VIO, "#ff7a5a"][i % 6], 0.12 + 0.20 * hash(i * 2.1), i * 0.71);
  return l;
});
const domeM = lazy(() => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { t: uT }, vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0); gl_Position=vec4(p.xy,p.w*0.99999,p.w); }`,
  fragmentShader: `varying vec3 vD; ${NZ} void main(){ vec3 d=normalize(vD); float e=d.y; vec3 c=mix(vec3(0.17,0.038,0.070),vec3(0.050,0.018,0.105),smoothstep(-0.05,0.17,e)); c=mix(c,vec3(0.009,0.018,0.105),smoothstep(0.10,0.50,e)); float a=atan(d.x,-d.z); c+=vec3(0.36,0.120,0.065)*exp(-pow((e-0.07)/0.09,2.0))*(0.25+0.75*vn(vec2(a*5.0+3.0,2.0))); c+=vec3(0.06,0.14,0.30)*exp(-pow((e-0.24)/0.10,2.0))*vn(vec2(a*4.0+9.0,7.0)); gl_FragColor=vec4(c,1.0); ${OUTC} }` }));
const stones = lazy(() => { const big: Put[][] = [[], [], [], []], small: Put[][] = [[], [], [], []]; const add = (x: number, z: number, s: number, i: number, y = 0) => (i < 19 ? big : small)[i % 4].push({ p: [x, y + s * 0.18, z], r: [(hash(i * 3) - 0.5) * 0.35, hash(i * 5) * 1.2 - 0.6, (hash(i * 7) - 0.5) * 0.35], s: [s * (1.05 + 0.2 * hash(i)), s * 0.92, s], c: new THREE.Color(0.20, 0.17, 0.25).multiplyScalar(0.75 + 0.6 * hash(i * 9)) });
  [[-6.9, -7.0, 2.9], [-3.9, -8.0, 2.6], [-1.1, -8.9, 2.5], [1.8, -8.4, 2.7], [4.7, -7.8, 2.8], [7.6, -6.6, 3.0], [-8.7, -4.2, 3.0], [8.9, -3.4, 3.0], [-8.8, -0.9, 2.8], [9.0, 0.0, 2.9], [-5.5, -10.6, 2.9], [-2.5, -11.4, 2.8], [0.6, -11.8, 2.8], [3.5, -11.0, 2.9], [6.6, -10.2, 3.0], [-9.6, -9.0, 3.2], [10.0, -9.2, 3.2], [-7.7, 2.6, 2.5], [7.9, 3.3, 2.6]].forEach(([x, z, s], i) => add(x, z, s, i, i > 9 && i < 17 ? 0.35 : 0));
  for (let i = 0; i < 46; i++) { const a = hash(i * 3.7) * TAU, q = 1.03 + 0.28 * hash(i * 5.1), x = PC[0] + PR[0] * q * Math.cos(a), z = PC[1] + PR[1] * q * Math.sin(a); if (z > 2.2 && Math.abs(x) < 3.4) continue; add(x, z, 0.16 + 0.42 * hash(i * 7.7) ** 2, i + 20, shoreY(x, z) - 0.02); } return { big, small }; });
const bladeG = lazy(() => { const g = new THREE.PlaneGeometry(1, 1, 3, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getY(i) + 0.5, x = p.getX(i) * 0.09 * (1 - u ** 2.2) * (0.6 + 0.8 * u); p.setXYZ(i, x, u, 0.55 * u * u + Math.abs(x) * 0.7); } g.computeVertexNormals(); return g; });
const grassM = lazy(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4, side: THREE.DoubleSide, emissive: "#1c4a14", emissiveIntensity: 0.35 }));
const petalG = lazy(() => { const g = new THREE.PlaneGeometry(1, 1, 22, 30), p = g.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + 0.5, w = 0.66 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(v, 0.72) * 0.93 + 0.035)), 0.62) * (1 - 0.10 * Math.exp(-(((v - 1) / 0.08) ** 2)) * (1 - Math.abs(u))), x = u * w, e = Math.abs(u); const y = 0.02 + 0.17 * e ** 2.4 * (0.5 + 0.8 * Math.sin(Math.PI * v)) + 0.55 * Math.max(0, v - 0.55) ** 2 + 1.6 * Math.max(0, 0.26 - v) ** 1.5 + 0.008 * Math.sin(u * 14); p.setXYZ(i, x, y, (0.5 - v) * 1.9); const c = C("#ff6fa3").lerp(C("#ffc2d4"), clamp01(v * 1.1 - 0.05)).lerp(C("#ff3f86"), 0.4 * e ** 4).multiplyScalar(0.94 + 0.06 * Math.cos(u * 26)); if (v < 0.12) c.lerp(C("#ffe6a0"), 0.7 * (1 - v / 0.12)); col.set([c.r, c.g, c.b], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; });
const petalM = lazy(() => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, sheen: 0.6, sheenColor: C("#ffd0e0"), side: THREE.DoubleSide, emissive: "#7a1a3c", emissiveIntensity: 0.30 }));
const shade = lazy(() => { const outP: [number, number][] = [[3.4, 0], [3.53, 0.04], [3.57, 0.17], [3.46, 0.30], [3.2, 0.36], [2.6, 1.1], [1.7, 2.0], [0.7, 2.5], [0.01, 2.6]], inP: [number, number][] = [[3.4, 0], [3.28, 0.07], [3.16, 0.2], [2.5, 0.95], [1.6, 1.8], [0.01, 2.35]]; const f = (q: [number, number][]) => new THREE.LatheGeometry(q.map((v) => new THREE.Vector2(...v)), 72); return { out: f(outP), inn: f(inP), om: new THREE.MeshPhysicalMaterial({ color: "#b3202c", roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide, envMapIntensity: 1.3 }), im: new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: uT }, vertexShader: `varying vec3 vL; void main(){ vL=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`, fragmentShader: `varying vec3 vL; uniform float t; void main(){ float r=length(vL.xz); vec3 c=mix(vec3(1.10,0.52,0.18),vec3(0.42,0.125,0.050),smoothstep(0.6,3.3,r)); c*=0.96+0.04*sin(t*7.0); gl_FragColor=vec4(c,1.0); ${OUTC} }` }) }; });
const lipBeads = lazy((): Put[] => Array.from({ length: 34 }, (_, i) => { const a = (hash(i * 3.1) - 0.5) * 2.4, r = 0.04 + 0.11 * hash(i * 7.3) ** 2; return Math.abs(a) < 0.16 ? { p: [0, 99, 0], s: 0 } : { p: [3.42 * Math.sin(a), -0.02 - r * 0.5, 3.42 * Math.cos(a)], s: [r, r * 1.35, r] }; }));

/** a sheet of water thrown up in a ring, with fingers */
const crownG = lazy(() => { const A = 120, V = 14, p: number[] = [], id: number[] = []; for (let i = 0; i <= V; i++) for (let j = 0; j <= A; j++) p.push(j / A, i / V, 0); for (let i = 0; i < V; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + A + 1; id.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(p.length), 3)); g.setIndex(id); return g; });
const FING = 13, finger = (an: number) => { const q = (an / TAU) * FING, i = Math.round(q), d = q - i; return { k: Math.exp(-d * d * 14) * (0.55 + 0.6 * hash((i % FING) * 3.7)), i: ((i % FING) + FING) % FING }; };
const crownAt = (an: number, v: number, a: number): V3 => { const u = clamp01(a / 0.92), rise = 4 * u * (1 - u) * (1 - 0.15 * u), rb0 = 1.35 + 2.0 * (1 - Math.exp(-a * 2.6)), f = finger(an).k, h = 1.95 * rise * (0.55 + 0.85 * f), rr = rb0 + (0.35 + 0.75 * u) * v * v * h * 0.5 + 0.05 * Math.sin(an * 5) - 0.16 * Math.sin(v * Math.PI) * rise; return [rr * Math.cos(an), -0.15 + v * (h + 0.15), rr * Math.sin(an)]; };
const Crown: React.FC<{ a: number }> = ({ a }) => {
  const g = crownG(); useLayoutEffect(() => { const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i <= 14; i++) for (let j = 0; j <= 120; j++) { const q = crownAt((j / 120) * TAU, i / 14, a); p.setXYZ(i * 121 + j, ...q); } p.needsUpdate = true; g.computeVertexNormals(); });
  const beads: Put[] = Array.from({ length: FING }, (_, i) => { const q = crownAt((i / FING) * TAU, 1, a), r = (0.12 + 0.09 * hash(i * 5)) * clamp01(a * 9); return { p: [q[0], q[1] + 0.05, q[2]], s: [r, r * (1.2 + 0.4 * hash(i)), r] }; });
  return <group position={[DROP_AT[0], 0, DROP_AT[2]]}><mesh geometry={g} material={sheetM()} frustumCulled={false} renderOrder={6} /><Many g={BALLS} m={dropM()} list={beads} /></group>;
};
const jetG = lazy(() => new THREE.LatheGeometry(Array.from({ length: 40 }, (_, i) => { const v = i / 39; return new THREE.Vector2(v === 1 ? 0.0005 : (0.62 * Math.pow(1 - v, 3) + 0.17 - 0.05 * Math.sin(Math.PI * v) + 0.035 * Math.exp(-(((v - 0.86) / 0.08) ** 2))) * Math.sqrt(Math.max(0, 1 - Math.pow(v, 14))), v); }), 28));
const Spray: React.FC<{ a: number }> = ({ a }) => {
  const G = 10.5, l: Put[] = Array.from({ length: 84 }, (_, i) => { const an = hash(i * 3.3) * TAU, t0 = 0.10 * hash(i * 7), q = a - t0, up = 3.2 + 5.2 * hash(i * 5.1), out = 1.1 + 3.6 * hash(i * 9.3), r0 = 0.9, y = 0.1 + up * q - 0.5 * G * q * q, r = (0.035 + 0.13 * hash(i * 11.9) ** 2.5) * clamp01(q * 14), vy = up - G * q, st = 1 + 0.05 * Math.abs(vy); return q <= 0 || y < -0.1 ? { p: [0, -9, 0], s: 0 } : { p: [DROP_AT[0] + (r0 + out * q) * Math.cos(an), y, DROP_AT[2] + (r0 + out * q) * Math.sin(an)], s: [r / Math.sqrt(st), r * st, r / Math.sqrt(st)] }; });
  // the column that jumps up in the middle afterwards, and the bead it lets go of
  const j = a - 0.42, h = j > 0 ? Math.max(0, 5.6 * j - 5.2 * j * j) : 0; const neck = 1 + 0.10 * Math.sin(a * 17);
  if (j > 0) { const y = 6.4 * j - 5.2 * j * j; if (y > 0) l.push({ p: [DROP_AT[0] + 0.05, y + 0.3, DROP_AT[2]], s: [0.23, 0.25 + 0.03 * Math.sin(a * 22), 0.23] }); }
  return <><Many g={BALLS} m={dropM()} list={l} max={86} />{h > 0.02 && <mesh geometry={jetG()} material={dropM()} position={[DROP_AT[0], -0.05, DROP_AT[2]]} scale={[neck * Math.min(1, 0.25 + 0.7 * h), h, neck * Math.min(1, 0.25 + 0.7 * h)]} frustumCulled={false} />}</>;
};
const macroBits = lazy(() => { const b: Put[] = Array.from({ length: 64 }, (_, i) => { const x = (hash(i * 3.9) - 0.5) * 17, z = -6.6 + 13 * hash(i * 6.1); return shore(x, z) < 1.03 ? { p: [0, -9, 0], s: 0 } : { p: [x, shoreY(x, z) + 0.035, z], r: [-Math.PI / 2 + (hash(i) - 0.5) * 0.5, (hash(i * 2) - 0.5) * 0.5, i], s: 0.13 + 0.07 * hash(i * 8), c: C(PAPER[i % 7], 0.9) }; });
  const gr: Put[] = []; for (const [cx, cz, n, h] of [[-5.3, -5.9, 13, 2.3], [3.3, -6.9, 10, 1.9], [6.6, -4.6, 11, 2.5], [-6.6, 1.1, 9, 1.7], [-0.4, -7.4, 7, 1.2], [6.2, 2.7, 8, 1.5]]) for (let i = 0; i < n; i++) { const a = hash(i * 3.3 + cx) * TAU; gr.push({ p: [cx + 0.4 * Math.cos(a) * hash(i * 5), 0.05, cz + 0.35 * Math.sin(a) * hash(i * 5)], r: [0, a, 0], s: [h * 0.9, h * (0.6 + 0.6 * hash(i * 7 + cx)), h * 0.8], c: C("#4d9a3a").lerp(C("#a9d85a"), hash(i * 9 + cx) * 0.6) }); }
  const mo: Put[] = Array.from({ length: 60 }, (_, i) => { const k = i % 4, c = [[-5.4, -6.4], [2.9, -7.4], [6.9, -5.1], [-1.2, -7.6]][k]; return { p: [c[0] + (hash(i * 3) - 0.5) * 1.9, 0.25 + 0.2 * hash(i * 11), c[1] + (hash(i * 7) - 0.5) * 0.9], s: [0.2 + 0.2 * hash(i), 0.14 + 0.16 * hash(i * 2), 0.2 + 0.12 * hash(i * 5)], c: C("#3f7d2f").lerp(C("#86b84a"), hash(i * 13)) }; });
  return { b, gr, mo }; });
/** `drip` 0..1 how fat the drop is; `fall` seconds since it let go (it lands after DROP_TIME); `splash` seconds since it landed; `raft` where the petal floats */
export const Puddle: React.FC<{ t: number; drip: number; fall?: number; splash?: number; raft: V3; raftRy?: number; petal?: boolean; light?: number; children?: React.ReactNode }> = ({ t, drip, fall = -1, splash = -1, raft, raftRy = 0.25, petal = true, light = 1, children }) => {
  const w = useMemo(puddleWater, []), G = macroGround(), S = shade(), B = macroBits(), conf = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.4, side: THREE.DoubleSide }), []), tk = useMemo(() => new THREE.MeshStandardMaterial({ map: ticketT(), roughness: 0.5, side: THREE.DoubleSide }), []), moss = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.95 }), []);
  useLayoutEffect(() => { uT.value = t; w.m.uniforms.a.value = splash; w.m.uniforms.dr.value = drip * (splash > 0 ? Math.exp(-splash * 5) : 1); });
  useLayoutEffect(() => () => { w.mir.rt.dispose(); w.m.dispose(); w.g.dispose(); }, [w]);
  const [dx, top, dz] = DROP_AT, f = clamp01(fall / DROP_TIME), up = fall < 0 && splash < 0, R = lerp(0.72, 1.5, drip), st0 = lerp(0.35, 0.62, drip), quiver = up ? (0.012 + 0.03 * drip ** 3) * Math.sin(t * 9) + 0.014 * drip * wobble(t, 5, 3) : 0;
  const loose = smooth(fall / 0.14), sink = clamp01(splash / 0.14), fy = lerp(top + 0.1 - R * (1 + st0), R - 0.2, f * f) + R * (1 + st0 * (1 - loose)), wob = fall > 0 ? 0.20 * Math.exp(-fall * 3) * Math.sin(fall * 26 + 0.6) + 0.10 * f : quiver, stub = !up ? Math.max(0, (fall < 0 ? splash + DROP_TIME : fall)) : 0;
  const ry = waterY(raft[0], raft[2], t, splash), e = 0.7, tx = (waterY(raft[0] + e, raft[2], t, splash) - waterY(raft[0] - e, raft[2], t, splash)) / (2 * e), tz = (waterY(raft[0], raft[2] + e, t, splash) - waterY(raft[0], raft[2] - e, t, splash)) / (2 * e);
  return (
    <>
      <mesh geometry={skyG} material={domeM()} frustumCulled={false} renderOrder={-20} /><InnerDraw t={t} /><Lights at={[0.2, 1, 0.6]} size={7.5} k={light} env={0.6} />
      <Lamps make={bokeh} soft /><Lamps make={() => motes(44, [0, 3, 0.5], [4.2, 2.8, 4.5], 0.05, 1.3)} id="m" />
      <mesh geometry={G.g} material={G.m} receiveShadow userData={{ noMirror: true }} /><primitive object={w.o} />
      {boulderG().map((g, i) => <Many key={i} g={g} m={boulderM()} list={stones().big[i]} tint cast recv />)}<group userData={{ noMirror: true }}>{settG().map((g, i) => <Many key={i} g={g} m={boulderM()} list={stones().small[i]} tint recv />)}</group>
      <Many g={DISC} m={conf} list={B.b} tint recv /><Many g={bladeG()} m={grassM()} list={B.gr} tint cast /><Many g={BLOB} m={moss} list={B.mo} tint recv />
      <mesh geometry={paperG()} material={tk} position={[-1.25, 1.40, -5.9]} rotation={[-0.22, 0.20, 0.09]} scale={2.7} castShadow receiveShadow />
      <mesh geometry={capG()} material={VCG()} position={[4.9, 0.42, -4.5]} rotation={[1.05, -0.3, 0.2]} scale={0.62} castShadow receiveShadow />
      <mesh geometry={popG()} material={VC()} position={[5.0, 0.18, 1.3]} rotation={[0, 1, 0]} scale={0.42} castShadow receiveShadow /><mesh geometry={popG()} material={VC()} position={[-4.7, 0.16, 2.6]} rotation={[0, 2.4, 0]} scale={0.38} castShadow receiveShadow />
      {/* the lamp it drips from */}
      <group position={[dx, top, dz - 3.42]}><mesh geometry={S.out} material={S.om} /><mesh geometry={S.inn} material={S.im} /><mesh geometry={BALL} position={[0, 0.62, 0]} scale={0.62}><meshBasicMaterial color={C("#ffcf8a", 2.2)} /></mesh><Many g={BALLS} m={dropM()} list={lipBeads()} /></group>
      <Glows list={[{ p: [dx, top + 0.6, dz - 3.4], s: 3.6, c: "#ff8a30", k: 0.22 }]} />
      {up && <Drop k={drip} loose={0} wob={wob} at={[dx, top + 0.1, dz]} lean={0.02 * wobble(t, 2.4, 7) * drip} />}
      {!up && splash < 0 && <Drop k={drip} loose={loose} wob={wob} at={[dx, fy, dz]} />}
      {splash >= 0 && splash < 0.14 && <Drop k={drip} loose={1} wob={0.10 - 0.72 * smooth(sink)} at={[dx, lerp(R - 0.2 + R * 1.1, -0.08, sink), dz]} />}
      {stub > 0 && <Drop k={0} loose={0} wob={0.55 * ring(stub, 4.5, 4) - 0.1} at={[dx, top + 0.06, dz]} s={0.36 + 0.10 * smooth(stub)} />}
      {splash > 0 && splash < 0.92 && <Crown a={splash} />}{splash > 0 && splash < 1.7 && <Spray a={splash} />}
      {petal && <group position={[raft[0], raft[1] + ry, raft[2]]} rotation={[Math.atan(tz), raftRy, -Math.atan(tx), "YXZ"]}><mesh geometry={petalG()} material={petalM()} castShadow receiveShadow /></group>}
      {children}
    </>
  );
};

/* ================================ the runaway pram ================================ */
const pram = lazy(() => {
  const R = 0.17, w = new Bag(); w.put(new THREE.TorusGeometry(R - 0.014, 0.014, 10, 40), [0, 0, 0], "#1f1c2c"); w.put(new THREE.TorusGeometry(R - 0.032, 0.006, 8, 40), [0, 0, 0], "#e8dcc8"); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; w.rod(new THREE.Vector3(0, 0, i % 2 ? 0.008 : -0.008), new THREE.Vector3((R - 0.034) * Math.cos(a), (R - 0.034) * Math.sin(a), 0), 0.0028, "#f1e6d2"); } w.put(CYLF, [0, 0, 0], "#ffc24a", { r: [Math.PI / 2, 0, 0], s: [0.026, 0.05, 0.026] }); w.put(BALLS, [0, 0, 0.026], "#ffe08a", { s: [0.018, 0.018, 0.012] }); w.put(rb(0.03, 0.012, 0.01, 0.003), [R - 0.045, 0, 0.012], "#e8313f");
  const c = new Bag(); for (const z of [-1, 1]) { c.put(new THREE.TorusGeometry(0.17, 0.010, 8, 30, Math.PI * 0.8), [-0.26, 0.20, z * 0.15], "#ffd27a", { r: [0, 0, 0.3] }); c.put(new THREE.TorusGeometry(0.17, 0.010, 8, 30, Math.PI * 0.8), [0.26, 0.20, z * 0.15], "#ffd27a", { r: [0, 0, 0.3] }); c.rod(new THREE.Vector3(-0.34, 0.33, z * 0.15), new THREE.Vector3(0.34, 0.33, z * 0.15), 0.011, "#ffd27a"); } for (const x of [-0.26, 0.26]) c.rod(new THREE.Vector3(x, 0.17, -0.2), new THREE.Vector3(x, 0.17, 0.2), 0.010, "#ffd27a");
  const hull = new THREE.SphereGeometry(1, 40, 18, 0, TAU, Math.PI / 2, Math.PI / 2); c.put(hull, [0, 0.66, 0], "#2f6fd6", { s: [0.46, 0.33, 0.24], grad: 0.5 }); c.put(new THREE.TorusGeometry(1, 0.05, 8, 48), [0, 0.66, 0], "#ffe6c0", { r: [Math.PI / 2, 0, 0], s: [0.46, 0.24, 0.35] }); for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; c.put(BALLS, [0.463 * Math.cos(a), 0.628, 0.243 * Math.sin(a)], "#fff0d8", { s: [0.034, 0.03, 0.022] }); }
  for (let i = 0; i < 5; i++) c.put(new THREE.SphereGeometry(1, 10, 14, Math.PI * 0, Math.PI, (i / 5) * (Math.PI / 2), Math.PI / 10), [-0.10, 0.67, 0], i % 2 ? "#fff0d8" : "#e8313f", { r: [0, -Math.PI / 2, 0], s: [0.245, 0.36, 0.36] });
  c.rod(new THREE.Vector3(-0.40, 0.62, -0.17), new THREE.Vector3(-0.72, 0.92, -0.17), 0.011, "#ffd27a"); c.rod(new THREE.Vector3(-0.40, 0.62, 0.17), new THREE.Vector3(-0.72, 0.92, 0.17), 0.011, "#ffd27a"); c.rod(new THREE.Vector3(-0.72, 0.92, -0.19), new THREE.Vector3(-0.72, 0.92, 0.19), 0.018, "#7a3b2a");
  c.put(BALLS, [0.16, 0.73, 0], "#ffd9a0", { s: [0.10, 0.11, 0.10] }); for (const z of [-1, 1]) { c.rod(new THREE.Vector3(0.18, 0.74, z * 0.09), new THREE.Vector3(0.24, 0.90, z * 0.15), 0.022, "#ffd9a0"); c.put(BALLS, [0.24, 0.91, z * 0.15], "#fff0d8", { s: [0.032, 0.032, 0.032] }); c.put(BALLS, [0.245, 0.755, z * 0.036], "#1c1418", { s: [0.012, 0.018, 0.013] }); } c.put(BALLS, [0.254, 0.705, 0], "#8a1f3a", { s: [0.012, 0.026, 0.028] }); c.put(new THREE.TorusGeometry(0.085, 0.022, 8, 24), [0.155, 0.75, 0], "#ff9ac0", { r: [0, Math.PI / 2, 0], s: [1.15, 1.2, 1] });
  return { R, w: w.done().solid, c: c.done().solid };
});
/** life size, drives along x at the group's z; wheels touch y = 0. `v` = speed used for spray and lean */
export const PramWheel: React.FC<{ t: number; x: number; z?: number; v?: number }> = ({ t, x, z = 0, v = 3 }) => {
  const P = pram(), b = 0.010 * Math.abs(wobble(t, 11, 2)) + 0.008, s = Math.sign(v) || 1, drops: Put[] = Array.from({ length: 46 }, (_, i) => { const cyc = t * 3.1 + hash(i * 3.7), u = cyc % 1, n = Math.floor(cyc) * 7.3 + i, wx = i % 2 ? 0.26 : -0.26, wz = i % 4 < 2 ? 0.2 : -0.2, up = 0.75 + 0.9 * hash(n), q = u * 0.42, y = up * q - 4.9 * q * q; return y < 0 ? { p: [0, -9, 0], s: 0 } : { p: [wx - s * (0.10 + (0.5 + 1.1 * hash(n * 1.7)) * q), 0.01 + y, wz + (hash(n * 2.3) - 0.5) * 0.5 * q], s: 0.0035 + 0.006 * hash(n * 3.1) }; });
  return (
    <group position={[x, 0, z]} scale={[s, 1, 1]}>
      {[[-0.26, 0.2], [0.26, 0.2], [-0.26, -0.2], [0.26, -0.2]].map(([a, c], i) => <mesh key={i} geometry={P.w} material={VCG()} position={[a, P.R + b * (i % 2 ? 0.6 : 0), c]} rotation={[0.04 * Math.sin(t * 13 + i), 0, (-s * x) / P.R]} castShadow receiveShadow />)}
      <group position={[0, b * 1.6 + 0.012 * Math.sin(t * 9), 0]} rotation={[0.03 * Math.sin(t * 7.3), 0, 0.035 * Math.sin(t * 8.1) - 0.03]}><mesh geometry={P.c} material={VCG()} castShadow receiveShadow /></group>
      <Many g={BALLS} m={sprayM()} list={drops} />
    </group>
  );
};
const sprayM = lazy(() => new THREE.MeshStandardMaterial({ color: "#bcd4ff", roughness: 0.05, emissive: "#ffb070", emissiveIntensity: 0.35, envMapIntensity: 2 }));

/* ================================ fireworks and wind ================================ */
const fireG = lazy(() => { const n = 210, g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1, 1, 8), d = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; d.set([r * Math.cos(a), y, r * Math.sin(a), hash(i * 3.7)], i * 4); } g.index = p.index; g.setAttribute("position", p.attributes.position); g.setAttribute("aD", new THREE.InstancedBufferAttribute(d, 4)); g.instanceCount = n; return g; });
/** seconds `a` since the bang (from -0.7: the rocket climbing); lasts 2.2 s. `s` = radius in metres */
export const Firework: React.FC<{ a: number; at: V3; color: string; s?: number; color2?: string }> = ({ a, at, color, s = 6, color2 }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { a: { value: 0 }, s: { value: 6 }, c1: { value: C("#fff") }, c2: { value: C("#fff") }, mn: uMin },
    vertexShader: `attribute vec4 aD; uniform float a,s,mn; varying float vK; varying float vR; varying float vX; vec3 P(float q){ float e=1.0-exp(-q*3.4); return aD.xyz*s*(aD.w>0.62?0.56+0.2*(aD.w-0.62):0.90+0.16*aD.w)*e+vec3(0.0,-0.55*q*q*s*0.16,0.0); }
      void main(){ float k=position.y+0.5, len=0.14+0.62*exp(-a*0.45); float q=max(0.0,a-len*(1.0-k)); vec4 v=modelViewMatrix*vec4(P(q),1.0), w=modelViewMatrix*vec4(P(q+0.015),1.0); vec2 d=w.xy-v.xy; d=length(d)>1e-6?normalize(d):vec2(0.0,1.0); float wd=max(s*0.0135,mn*(-v.z)/projectionMatrix[1][1]*1.6); v.xy+=vec2(-d.y,d.x)*position.x*2.0*wd*(0.28+0.62*k); vK=k; vR=aD.w; vX=position.x*2.0; gl_Position=projectionMatrix*v; }`,
    fragmentShader: `uniform float a; uniform vec3 c1,c2; varying float vK,vR,vX; void main(){ float K=clamp(vK,0.0,1.0), X=clamp(vX,-1.0,1.0); float life=1.0-smoothstep(0.9+0.7*vR,1.5+0.7*vR,a); float tw=mix(1.0,0.35+0.65*step(0.5,fract(a*9.0+vR*7.0)),smoothstep(0.7,1.2,a)); vec3 c=mix(vR>0.62?c2:c1,vec3(1.0,0.93,0.8),smoothstep(0.86,1.0,K)*0.75+0.35*exp(-a*7.0)); gl_FragColor=vec4(c*(0.18*K+0.90*K*K*K)*(1.0-smoothstep(0.93,1.0,K))*life*tw*(1.0-X*X)*(1.55+0.9*exp(-a*5.0)),1.0); ${OUTC} }` }), []);
  useLayoutEffect(() => { const u = m.uniforms; u.a.value = a; u.s.value = s; u.c1.value.set(color); u.c2.value.set(color2 ?? "#ffd890"); });
  if (a < -0.7 || a > 2.25) return null;
  if (a < 0) { const u = -a / 0.7; return <Glows list={Array.from({ length: 9 }, (_, i) => { const q = u + i * 0.035; return { p: [at[0] + 0.15 * s * Math.sin(q * 5) * q, at[1] - s * 2.3 * q * (0.6 + 0.4 * q), at[2]] as V3, s: s * 0.055 * (1 - i / 11), c: "#ffd08a", k: 1.3 * (1 - i / 10) }; })} />; }
  return <group position={at}><mesh geometry={fireG()} material={m} frustumCulled={false} renderOrder={11} />{a < 0.5 && <Glows list={[{ p: [0, 0, 0], s: s * (0.7 + a * 1.6), c: color, k: 0.42 * (1 - a / 0.5) ** 2 }]} />}</group>;
};
/** streaks of air rushing past, in car space (+z = forwards) */
const windO = lazy(() => { const n = 70, g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1), d = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const a = hash(i * 3.3) * TAU, r = 1.7 + 3.2 * hash(i * 5.7); d.set([r * Math.cos(a), 1.0 + r * 0.8 * Math.sin(a), hash(i * 7.1), 0.6 + 0.8 * hash(i * 9.9)], i * 4); } g.index = p.index; g.setAttribute("position", p.attributes.position); g.setAttribute("aD", new THREE.InstancedBufferAttribute(d, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: uT, k: { value: 0 } }, vertexShader: `attribute vec4 aD; uniform float t,k; varying float vA,vX; void main(){ float z=9.0-24.0*fract(aD.z+t*aD.w*1.5); float len=(0.5+3.4*k)*aD.w; vec4 a=modelViewMatrix*vec4(aD.xy,z,1.0), b=modelViewMatrix*vec4(aD.xy,z-len,1.0); vec4 v=mix(a,b,position.y+0.5); vec2 d=normalize(b.xy-a.xy+1e-5); v.xy+=vec2(-d.y,d.x)*position.x*0.022; vX=position.x*2.0; vA=(0.5-position.y)*smoothstep(9.0,5.0,z)*smoothstep(-15.0,-9.0,z); gl_Position=projectionMatrix*v; if(a.z>-0.3||b.z>-0.3) gl_Position=vec4(2.0,2.0,2.0,1.0); }`, fragmentShader: `uniform float k; varying float vA,vX; void main(){ gl_FragColor=vec4(vec3(0.75,0.86,1.0)*vA*(1.0-vX*vX)*k*0.75,1.0); ${OUTC} }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 13; return { o, m }; });

/* ================================ the ride ================================ */
export const RIDE_LEN = 3.7;
/** u of the very top */
export const RIDE_TOP = 0.324;
const ride = lazy(() => {
  const pts: V3[] = [[0, 6, 40], [0, 11.5, 28], [0, 17, 17], [0, 22.6, 6], [0, 28, -4.6], [0, 30.6, -11], [0, 29.6, -15.4], [0.2, 22.6, -21], [0.9, 13.4, -26], [2.2, 6.2, -33], [3.4, 4.6, -41], [2.6, 7.4, -50], [-1.6, 12.6, -59], [-8.6, 14.6, -65], [-17, 11.4, -66.5], [-25, 7.0, -62], [-31, 6.2, -54], [-34, 9, -44], [-33, 11, -34], [-28, 8, -24]];
  const c = new THREE.CatmullRomCurve3(pts.map(vec), false, "centripetal"); c.arcLengthDivisions = 1600; const n = 560, len = c.getLength(), fr = framesOf(c, n, (y) => 1.3 * 9.8 * Math.max(0.5, 32 - y), true);
  let it = 0; fr.forEach((f, i) => { if (f.p.y > fr[it].p.y) it = i; }); const sTop = (it / n) * len, at = (s: number): Fr => { const x = clamp01(s / len) * n, i = Math.min(n - 1, Math.floor(x)), k = x - i, a = fr[i], b = fr[i + 1]; return { p: a.p.clone().lerp(b.p, k), d: a.d.clone().lerp(b.d, k).normalize(), u: a.u.clone().lerp(b.u, k).normalize(), b: a.b.clone().lerp(b.b, k).normalize() }; };
  // distance travelled at each moment: the chain, a held breath at the top, then falling
  const K = 740, S = new Float32Array(K + 1), i0 = Math.round(RIDE_TOP * K), dt = RIDE_LEN / K; S[i0] = sTop; for (let i = i0 - 1; i >= 0; i--) S[i] = S[i + 1] - dt * lerp(1.6, 5.4, smooth(((i0 - i) * dt) / 0.45)); let v = 1.6; for (let i = i0 + 1; i <= K; i++) { const h = at(S[i - 1]); v = Math.min(27, Math.max(1.6, v + dt * (-h.d.y * 17 + 1.2))); S[i] = S[i - 1] + v * dt; }
  const sOf = (u: number) => { const x = u * K; if (x <= 0) return S[0] + x * dt * 5.4; if (x >= K) return S[K] + (x - K) * dt * 20; const i = Math.min(K - 1, Math.floor(x)); return lerp(S[i], S[i + 1], x - i); };
  return { c, n, len, fr, at, sOf };
});
/** where the front car is, u 0..1 = the 3.7 s ride. dir = forwards, up = towards the riders' heads */
export const track = (u: number): { p: V3; dir: V3; up: V3 } => { const R = ride(), f = R.at(R.sOf(u)); return { p: f.p.toArray() as V3, dir: f.d.toArray() as V3, up: f.u.toArray() as V3 }; };
/** metres per second at u, for shake and wind */
export const rideSpeed = (u: number) => { const R = ride(); return (R.sOf(u + 0.004) - R.sOf(u - 0.004)) / (0.008 * RIDE_LEN); };
const carBasis = (u: number) => { const f = ride().at(ride().sOf(u)); return new THREE.Matrix4().makeBasis(f.b.clone().negate(), f.u, f.d).setPosition(f.p); };
/** a point in the car (x right-to-left as the riders sit, y up, +z forwards) to the world: use it for the camera */
export const onTrack = (u: number, p: V3): V3 => vec(p).applyMatrix4(carBasis(u)).toArray() as V3;
/** puts its children in the front car */
export const OnTrack: React.FC<{ u: number; children?: React.ReactNode }> = ({ u, children }) => <group matrixAutoUpdate={false} matrix={carBasis(u)} matrixWorldNeedsUpdate>{children}</group>;

/** where feet go: front row left, middle, right, then the raised back row. Riders face +z */
export const SEATS: V3[] = [[-0.62, 0.36, 0.05], [0, 0.36, 0.05], [0.62, 0.36, 0.05], [-0.36, 0.74, -0.92], [0.36, 0.74, -0.92]];
/** the padded bars: y, z of front and back */
export const BARS: [number, number][] = [[0.98, 0.52], [1.36, -0.44]];
const carBig = lazy(() => { const b = new Bag(), red = "#e8262f", gold = "#ffbf45", dark = "#2a1526";
  b.put(rb(2.1, 0.5, 2.5, 0.2, 4), [0, 0.32, -0.32], red, { grad: 0.5 }); { const g = new THREE.SphereGeometry(1, 40, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -0.45) p.setY(i, -0.45); } g.computeVertexNormals(); b.put(g, [0, 0.44, 0.94], red, { s: [1.04, 0.50, 0.72], grad: 0.4 }); }
  b.put(rb(2.12, 0.34, 0.14, 0.06), [0, 0.74, 0.62], red, { grad: 0.5 }); b.put(rb(2.18, 0.075, 0.2, 0.035), [0, 0.92, 0.62], gold); for (const s of [-1, 1]) { b.put(rb(0.12, 0.62, 2.3, 0.05), [s * 1.02, 0.66, -0.42], red, { grad: 0.4 }); b.put(rb(0.17, 0.07, 2.36, 0.032), [s * 1.02, 0.99, -0.42], gold); b.put(rb(0.05, 0.08, 2.3, 0.02), [s * 1.10, 0.36, -0.36], gold); }
  b.put(rb(1.94, 0.7, 0.16, 0.07), [0, 0.72, -0.38], "#ffe2b0", { grad: 0.3 }); b.put(rb(1.94, 0.95, 0.16, 0.07), [0, 1.05, -1.42], "#ffe2b0", { grad: 0.3 }); b.put(rb(1.9, 0.36, 0.95, 0.05), [0, 0.52, -0.92], dark); b.box(1.9, 0.06, 1.0, [0, 0.32, 0.1], dark); for (let i = -3; i <= 3; i++) for (const [y, z] of [[0.82, -0.29], [1.25, -1.33]]) b.put(BALLS, [i * 0.27, y, z], gold, { s: [0.022, 0.022, 0.014] });
  for (const [y, z] of BARS) { b.rod(new THREE.Vector3(-0.92, y, z), new THREE.Vector3(0.92, y, z), 0.032, "#dfe3f5", false, CYL); for (const x of [-0.62, 0, 0.62]) b.rod(new THREE.Vector3(x - 0.2, y, z), new THREE.Vector3(x + 0.2, y, z), 0.058, "#33304a", false, CYL); for (const s of [-1, 1]) b.rod(new THREE.Vector3(s * 0.92, y, z), new THREE.Vector3(s * 0.96, 0.62, z - 0.2), 0.032, "#dfe3f5", false, CYL); }
  // a comet painted on the nose, two lamps, running lights, wheels
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 + Math.PI / 2, r = i % 2 ? 0.105 : 0.24; if (i) st.lineTo(r * Math.cos(a), r * Math.sin(a)); else st.moveTo(r * Math.cos(a), r * Math.sin(a)); } st.closePath(); b.put(new THREE.ExtrudeGeometry(st, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), [0, 0.56, 1.60], gold, { r: [-0.22, 0, 0] });
  for (const s of [-1, 1]) { b.put(CYLF, [s * 0.6, 0.55, 1.44], gold, { r: [Math.PI / 2 - 0.12, 0, s * -0.3], s: [0.17, 0.2, 0.17] }); b.put(BALL, [s * 0.632, 0.555, 1.54], C("#fff0c8", 2.0), { s: [0.135, 0.135, 0.06], r: [0, s * 0.3, 0], glow: true }); for (let i = 0; i < 10; i++) b.put(BALLS, [s * 1.125, 0.36, -1.4 + i * 0.235], C(i % 2 ? "#ffd08a" : "#ff6fa0", 2.3), { s: [0.036, 0.036, 0.036], glow: true }); for (const z of [-1.2, 0.7]) b.put(CYLF, [s * 0.56, 0.06, z], "#5a5670", { r: [0, 0, Math.PI / 2], s: [0.16, 0.1, 0.16] }); }
  for (let i = 0; i < 13; i++) { const a = -1.15 + (i / 12) * 2.3; b.put(BALLS, [1.055 * Math.sin(a), 0.36, 0.94 + 0.735 * Math.cos(a)], C(i % 2 ? "#ffd08a" : "#ff6fa0", 2.3), { s: [0.036, 0.036, 0.036], glow: true }); } return b.done(); });
/** front car, in car space: +z forwards, rails at y = 0. Seats: SEATS, bars: BARS */
export const Car: React.FC<{ t: number; shake?: number }> = ({ t, shake = 0 }) => { const g = carBig(); return <group position={[0.012 * shake * wobble(t, 17, 1), 0.014 * shake * wobble(t, 19, 2), 0]} rotation={[0, 0, 0.012 * shake * wobble(t, 13, 4)]}><mesh geometry={g.solid} material={VCG()} castShadow receiveShadow /><mesh geometry={g.glow} material={CARGLOW()} /></group>; };
const CARGLOW = lazy(() => new THREE.MeshBasicMaterial({ vertexColors: true }));

/** the whole fair from above */
const below = lazy(() => {
  const R = ride(), b = new Bag(), L: Lamp[] = [], W = "#6474c8"; b.mat(sweep(R.fr, -0.56, -0.06, 0.07), I4, C("#ff7a5a")); b.mat(sweep(R.fr, 0.56, -0.06, 0.07), I4, C("#ff7a5a")); b.mat(sweep(R.fr, 0, -0.46, 0.15), I4, C("#c9405f"));
  R.fr.forEach((f, i) => { if (i % 3 === 0) b.mat(BOX, new THREE.Matrix4().makeBasis(f.b, f.u, f.d).setPosition(f.p.clone().addScaledVector(f.u, -0.2)).multiply(new THREE.Matrix4().makeScale(1.5, 0.1, 0.2)), C("#9a5270")); if (i % 14 === 0) trestle(b, f, 0.62, W, 3); if (i % 2 === 0) for (const s of [-1, 1]) L.push({ p: f.p.clone().addScaledVector(f.b, s * 0.86).addScaledVector(f.u, -0.12).toArray() as V3, s: 0.22, c: C(i % 8 < 4 ? GOLD : HOT, 2.3), m: 1, f: i / 24, v: 1.5 }); });
  // tents, thrown down in rings with lit lanes between them
  const spot = (x: number, z: number) => { let m = 99; for (let i = 0; i < R.fr.length; i += 6) { const p = R.fr[i].p; if (p.y < 9) m = Math.min(m, Math.hypot(p.x - x, p.z - z)); } return m; }; let k = 0;
  for (let gx = -9; gx <= 9; gx++) for (let gz = -13; gz <= 9; gz++) { const s = hash(gx * 13.1 + gz * 7.7), x = gx * 7.4 + (hash(gx * 3 + gz) - 0.5) * 2.4, z = gz * 7.4 - 6 + (hash(gx + gz * 5) - 0.5) * 2.4; if (spot(x, z) < 4 || (gx + gz * 2) % 5 === 0) continue; k++; const r = 1.7 + 1.5 * s, a = ["#ff4d7a", "#2f9be0", "#ffb02e", "#8a5cf0", "#22b39a", "#ff6a3a"][k % 6];
    b.put(CYL, [x, 0.75, z], C("#ff9f4a", 1.1), { s: [r * 0.86, 1.5, r * 0.86], glow: true, grad: -0.8 }); for (let i = 0; i < 8; i++) b.put(new THREE.CylinderGeometry(0.06, 1, 1, 1, 1, true, (i / 8) * TAU, TAU / 8), [x, 1.5 + r * 0.36, z], C(i % 2 ? "#fff0d8" : a, 1.5), { s: [r * 1.1, r * 0.72, r * 1.1] }); const n = Math.round(r * 6); for (let i = 0; i < n; i++) { const q = (i / n) * TAU; L.push({ p: [x + r * 1.12 * Math.cos(q), 1.55, z + r * 1.12 * Math.sin(q)], s: 0.27, c: C(i % 2 ? CREAM : GOLD, 2.1), m: 1, f: i / 6, v: 1.2 }); } }
  for (let i = -9; i <= 9; i++) for (let j = 0; j < 86; j++) { const u = -104 + j * 2.0; if (i % 2 === 0) L.push({ p: [i * 7.4 + 3.7 + 0.8 * Math.sin(u * 0.08 + i), 2.9 - 0.5 * Math.abs(Math.sin(u * 0.5)), u], s: 0.26, c: C([GOLD, CREAM, "#ff9a5a"][Math.abs(i) % 3], 1.9), m: 0 }); else if (j < 66) L.push({ p: [-66 + j * 2.0, 2.9 - 0.5 * Math.abs(Math.sin(j)), i * 11 - 14 + 0.8 * Math.sin(j * 0.2 + i)], s: 0.24, c: C([HOT, CREAM, TEAL][(i + 9) % 3], 1.8), m: 1, f: j / 9, v: 0.8 }); }
  for (let i = 0; i < 1700; i++) { const a = hash(i * 3.17) * TAU, r = 95 + 330 * hash(i * 7.3) ** 1.3, x = r * Math.sin(a), z = r * Math.cos(a) - 15; L.push({ p: [x, 1 + 5 * hash(i * 5.1), z], s: 0.7 + 0.5 * hash(i), c: C(["#ffc27a", "#ffe6b0", "#ff9a6a", "#a9c8ff"][i % 4], 0.9 + 0.7 * hash(i * 9)), m: i % 6 ? 0 : 2, v: 1.5 }); }
  const g = obj(b.done(), true, nightM({ double: true, fog: 0.4, warm: 1.5 })); g.add(lampsObj(L));
  const fl = new THREE.Mesh(new THREE.CircleGeometry(520, 48), new THREE.ShaderMaterial({ uniforms: { t: uT }, vertexShader: `varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.0); }`, fragmentShader: `varying vec3 vW; ${NZ} ${HAZE} void main(){ vec2 P=vW.xz; float in1=1.0-smoothstep(72.0,104.0,length((P+vec2(0.0,18.0))*vec2(1.0,0.86))); float lane=pow(max(0.0,0.5+0.5*cos((P.x-3.7)*0.849)),5.0)+pow(max(0.0,0.5+0.5*cos((P.y+14.0)*0.5712)),6.0)*0.7; float n=fb2(P*0.5); vec3 c=vec3(0.028,0.030,0.080)+vec3(0.55,0.23,0.10)*in1*(0.22+0.9*lane)*(0.45+0.9*n)+vec3(0.10,0.05,0.09)*fb2(P*0.03)*0.6; float z=distance(cameraPosition,vW); c=mix(c,vec3(0.425,0.108,0.205),1.0-exp(-pow(z*0.0052,1.9))); gl_FragColor=vec4(c,1.0); ${OUTC} }` })); fl.rotation.x = -Math.PI / 2; g.add(fl);
  // the big wheel, lit, standing in it
  const wh = new THREE.Group(), wb = new Bag(), wl: Lamp[] = []; wb.put(new THREE.TorusGeometry(9, 0.16, 5, 56), [0, 0, 0], "#d7dcff"); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; wb.rod(new THREE.Vector3(0, 0, 0), new THREE.Vector3(9 * Math.cos(a), 9 * Math.sin(a), 0), 0.07, "#aeb8ff"); wb.put(BALLS, [9 * Math.cos(a), 9 * Math.sin(a), 0], PAPER[i % 6], { s: [0.8, 0.8, 0.8] }); for (let j = 1; j < 9; j++) wl.push({ p: [j * Math.cos(a), j * Math.sin(a), 0], s: 0.42, c: C(i % 2 ? TEAL : VIO, 2.4), m: 1, f: j / 8 + (i % 2) / 2, v: 0.7 }); } for (let i = 0; i < 80; i++) { const a = (i / 80) * TAU; wl.push({ p: [9.2 * Math.cos(a), 9.2 * Math.sin(a), 0], s: 0.42, c: C(i % 3 ? CREAM : HOT, 2.4), m: 1, f: i / 10, v: 1.1 }); }
  const w2 = obj(wb.done()); w2.add(lampsObj(wl)); w2.name = "wheel"; wh.add(w2); wh.position.set(-13, 10.5, 9); wh.rotation.y = 0.35; g.add(wh); const lg = new Bag(); for (const s of [-1, 1]) lg.rod(new THREE.Vector3(-13, 10.5, 9), new THREE.Vector3(-13 + s * 4.6, 0, 9 - s * 1.6), 0.24, "#d7dcff"); g.add(obj(lg.done()));
  return { g, w2 };
});
const cloudBits = lazy((): Lamp[] => motes(60, [0, 24, -14], [9, 9, 22], 0.05, 1.1));
/** seconds into the ride, then where in car space (behind the riders, so the camera in front sees them), radius, colours */
const BANGS: [number, number, number, number, number, string, string][] = [[-0.5, -7, 7, -22, 7, "#ff4f9a", "#ffd890"], [0.25, 6.5, 8, -20, 7, "#38c8ff", "#e6f4ff"], [0.95, -6, 9.5, -19, 8, "#ffb030", "#ff5a4a"], [1.5, 7, 8, -20, 7.5, "#7dff9a", "#fff0a0"], [1.95, -7.5, 7, -17, 7.5, "#c07bff", "#ff8fd0"], [2.4, 6, 8, -18, 7.5, "#ff5a5a", "#ffd890"], [2.85, -6, 8, -18, 8, "#38c8ff", "#ff8fd0"], [3.2, 5, 9, -18, 7, "#ffc040", "#ff4f9a"]];
/** track, the fair far below, wind. Children are drawn in the front car (put <Car t/> and the riders there); fireworks go outside, in world space */
export const Coaster: React.FC<{ t: number; u: number; light?: number; fireworks?: boolean; children?: React.ReactNode }> = ({ t, u, light = 1, fireworks = true, children }) => {
  const B = below(), w = windO(), k = clamp01((rideSpeed(u) - 5) / 18), p = track(u).p; useLayoutEffect(() => { uT.value = t; B.w2.rotation.z = t * 0.2; w.m.uniforms.k.value = k; });
  return <><NightSky ry={Math.PI} /><Lights at={[p[0], p[1] + 0.8, p[2]]} size={2.6} k={light} env={0.6} /><primitive object={B.g} dispose={null} /><Lamps make={cloudBits} id="c" /><OnTrack u={u}><primitive object={w.o} dispose={null} />{children}</OnTrack>{fireworks && BANGS.map(([b, x, y, z, s, c, c2], i) => { const a = u * RIDE_LEN - b; return a < -0.7 || a > 2.25 ? null : <Firework key={i} a={a} at={onTrack((b + 0.25) / RIDE_LEN, [x, y, z])} color={c} color2={c2} s={s} />; })}</>;
};
