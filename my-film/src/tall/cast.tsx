/* Everyone Pip helps on the last night of the fair: an old pear, a cherry kid, a snail, an ant, a baby ladybug. Plus the ride man,
 * Pip's empty shoes, his leaf, a magnifying glass, a ticket, and the shrink "pop".
 * `s` of every bug is its HEIGHT IN METRES (default = its size in the story). Bugs are modelled 1 unit tall. +z is their front.
 * Gaits: `walk` / `go` / `skip` / `crawl` are 0..1 amounts; pass `phase` (radians, 2 pi = one full cycle) to lock feet to the ground. */
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V3, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { S } from "../kit/actor";
import { dart, ring, spring01, wobble } from "../kit/motion";

type N2 = [number, number];
const TAU = Math.PI * 2;
const V = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const k01 = (t: number, a: number, b: number) => smooth(win(t, a, b));
/** local point of a character (its own units) -> world */
export const toWorld = (p: V3, at: V3, ry = 0, s = 1): V3 => [at[0] + s * (p[0] * Math.cos(ry) + p[2] * Math.sin(ry)), at[1] + s * p[1], at[2] + s * (p[2] * Math.cos(ry) - p[0] * Math.sin(ry))];
/** world point -> local (for hand targets) */
export const toLocal = (p: V3, at: V3, ry = 0, s = 1): V3 => { const x = (p[0] - at[0]) / s, z = (p[2] - at[2]) / s; return [x * Math.cos(ry) - z * Math.sin(ry), (p[1] - at[1]) / s, x * Math.sin(ry) + z * Math.cos(ry)]; };
const autoBlink = (t: number, seed: number) => { let m = 0; for (let i = Math.floor(t / 2.7) - 1; i <= Math.floor(t / 2.7) + 1; i++) { const b = i * 2.7 + 1.9 * hash(i * 3.3 + seed); m = Math.max(m, 1 - Math.abs(t - b) / 0.085); } return clamp01(m); };

/* ================================================================== materials */
const lin = (hex: string, k = 1) => { const c = new THREE.Color(hex); return `vec3(${(c.r * k).toFixed(4)},${(c.g * k).toFixed(4)},${(c.b * k).toFixed(4)})`; };
const f = (x: number) => x.toFixed(4);
/** a fake reflection of the fair at night, so glossy things look rich whatever the set's lights are */
const FAIR_GLSL = `
vec3 fairEnv(vec3 r){
  vec3 c = mix(vec3(.02,.025,.07), vec3(.13,.17,.42), clamp(r.y*.6+.4,0.,1.));
  float an = atan(r.x, r.z);
  float band = exp(-pow((r.y-.10)*4.,2.)), row = exp(-pow((r.y-.20-.05*cos(an*3.))*17.,2.))*smoothstep(.35,.95,sin(an*16.));
  vec3 w = mix(vec3(1.,.50,.18),vec3(.95,.24,.5),.5+.5*sin(an*3.+.7));
  c += band*w*.42 + row*w*2.2;
  c += vec3(1.5,1.32,1.05)*smoothstep(.90,.955,dot(r,normalize(vec3(-.42,.62,.66))));
  return c;
}`;
type Skin = { r?: number; coat?: number; sheen?: string; head?: string; paint?: string; rim?: number; fill?: number; gloss?: number; bump?: THREE.Texture; bumpK?: number; map?: THREE.Texture; side?: THREE.Side; vc?: boolean; uni?: Record<string, THREE.IUniform>; vert?: string; vhead?: string; opacity?: number; metal?: number };
export const skin = (color: string, o: Skin = {}) => {
  const base = { color, roughness: o.r ?? 0.5, metalness: o.metal ?? 0, vertexColors: !!o.vc, side: o.side ?? THREE.FrontSide, map: o.map ?? null, bumpMap: o.bump ?? null, bumpScale: o.bumpK ?? 1, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, depthWrite: o.opacity === undefined };
  const m = o.sheen ? new THREE.MeshPhysicalMaterial({ ...base, sheen: 0.8, sheenColor: new THREE.Color(o.sheen), sheenRoughness: 0.55 }) : new THREE.MeshStandardMaterial(base);
  const glow = `{ vec3 vv = normalize(vViewPosition); float nv = clamp(dot(vv, normal),0.,1.); float fr = pow(1.-nv, 3.);
    outgoingLight += diffuseColor.rgb*${f(o.fill ?? 0.07)};
    outgoingLight += mix(vec3(.16,.30,.85),vec3(1.,.50,.22),smoothstep(-.5,.6,normal.x))*fr*${f(o.rim ?? 0.35)}*(.35+.65*smoothstep(-.8,.4,normal.y));
    ${o.gloss || o.coat ? `outgoingLight += fairEnv(reflect(-vv,normal))*(${f(o.gloss ?? o.coat ?? 0)}*(.10+.7*fr));` : ""} }`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, o.uni ?? {});
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vO;\n${o.vhead ?? ""}`).replace("#include <begin_vertex>", `#include <begin_vertex>\nvO = position;\n${o.vert ?? ""}`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vO;\n${o.gloss || o.coat ? FAIR_GLSL : ""}\n${o.head ?? ""}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${o.paint ?? ""}`)
      .replace("#include <opaque_fragment>", `${glow}\n#include <opaque_fragment>`);
  };
  const key = [o.head, o.paint, o.vert, glow].join("|");
  m.customProgramCacheKey = () => key;
  return m;
};
const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d") as CanvasRenderingContext2D);
  const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8;
  if (srgb) x.colorSpace = THREE.SRGBColorSpace;
  return x;
};
/** knitted wool: a height map of little V stitches */
const knitT = canvas(256, 256, (g) => { g.fillStyle = "#222"; g.fillRect(0, 0, 256, 256); const n = 8, q = 256 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const s of [-1, 1]) { g.save(); g.translate((i + 0.5 + s * 0.22) * q, (j + 0.5) * q); g.rotate(s * 0.55); const r = g.createRadialGradient(0, 0, 1, 0, 0, q * 0.5); r.addColorStop(0, "#fff"); r.addColorStop(1, "#444"); g.fillStyle = r; g.beginPath(); g.ellipse(0, 0, q * 0.2, q * 0.52, 0, 0, TAU); g.fill(); g.restore(); } }, false);
const grainT = canvas(256, 256, (g) => { g.fillStyle = "#808080"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = Math.floor(90 + 110 * hash(i)); g.fillStyle = `rgba(${v},${v},${v},0.55)`; g.beginPath(); g.arc(256 * hash(i * 3 + 1), 256 * hash(i * 5 + 2), 0.8 + 2.4 * hash(i * 7), 0, TAU); g.fill(); } }, false);

/* ================================================================== geometry */
export const BALL = new THREE.SphereGeometry(1, 40, 28);
export const MID = new THREE.SphereGeometry(1, 24, 16);
export const DOT = new THREE.SphereGeometry(1, 14, 10);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 28);
type Rad = number | [number, number, number?]; // [start, end, belly]
const rad = (r: Rad) => (typeof r === "number" ? () => r : (k: number) => lerp(r[0], r[1], k) + (r[2] ?? 0) * Math.sin(Math.PI * k));
/** a tapered, round-ended tube through points. uv.x runs along it, uv.y around it (0 = the `up` side) */
export const sweep = (pts: V3[], r: Rad | ((k: number) => number), seg = 18, n = 8, closed = false, up?: V3) => {
  const cv = new THREE.CatmullRomCurve3(pts.map(V), closed, "centripetal"), rf = typeof r === "function" ? r : rad(r);
  const c: THREE.Vector3[] = [], T: THREE.Vector3[] = [];
  for (let i = 0; i <= seg; i++) c.push(cv.getPoint(i / seg));
  for (let i = 0; i <= seg; i++) { const a = closed ? c[(i + seg - 1) % seg] : c[Math.max(0, i - 1)], b = closed ? c[(i + 1) % seg] : c[Math.min(seg, i + 1)]; const d = b.clone().sub(a); T.push(d.lengthSq() > 1e-14 ? d.normalize() : i ? T[i - 1].clone() : new THREE.Vector3(0, 1, 0)); }
  const u0 = up ? V(up) : Math.abs(T[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
  const nx = u0.addScaledVector(T[0], -u0.dot(T[0])).normalize(), bx = new THREE.Vector3();
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [];
  let rows = 0;
  const row = (q: THREE.Vector3, t: THREE.Vector3, R: number, tip: number, k: number) => {
    bx.crossVectors(t, nx);
    const ca = Math.cos((tip * Math.PI) / 2), sa = Math.sin((tip * Math.PI) / 2);
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * TAU, x = Math.cos(a), y = Math.sin(a), dx = nx.x * x + bx.x * y, dy = nx.y * x + bx.y * y, dz = nx.z * x + bx.z * y;
      P.push(q.x + dx * R * ca + t.x * R * sa, q.y + dy * R * ca + t.y * R * sa, q.z + dz * R * ca + t.z * R * sa);
      N.push(dx * ca + t.x * sa, dy * ca + t.y * sa, dz * ca + t.z * sa);
      U.push(k, j / n);
    }
    if (rows > 0) for (let j = 0; j < n; j++) { const o = (rows - 1) * (n + 1) + j, p = o + n + 1; I.push(o, o + 1, p, o + 1, p + 1, p); }
    rows++;
  };
  if (!closed) [-1, -0.66, -0.33].forEach((q) => row(c[0], T[0], rf(0), q, 0));
  for (let i = 0; i <= seg; i++) { nx.addScaledVector(T[i], -nx.dot(T[i])).normalize(); row(c[i], T[i], rf(i / seg), 0, i / seg); }
  if (!closed) [0.33, 0.66, 1].forEach((q) => row(c[seg], T[seg], rf(1), q, 1));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return g;
};
export const Sweep: React.FC<{ pts: V3[]; r: Rad; m: THREE.Material; seg?: number; n?: number; closed?: boolean; shadow?: boolean }> = ({ pts, r, m, seg = 16, n = 8, closed = false, shadow = true }) => {
  const key = pts.map((p) => p.map((x) => x.toFixed(5)).join()).join(";") + "|" + String(r);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(() => sweep(pts, r, seg, n, closed), [key, seg, n, closed]);
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} material={m} castShadow={shadow} />;
};
type Part = { g: THREE.BufferGeometry; c: string; p?: V3; r?: V3; s?: V3 | number };
/** many painted pieces -> one mesh (use a `vc` material) */
export const merge = (parts: Part[]) => mergeGeometries(parts.map(({ g, c, p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => {
  const q = g.index ? g.toNonIndexed() : g.clone(), k = new THREE.Color(c), n = q.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([k.r, k.g, k.b], i * 3);
  Object.keys(q.attributes).forEach((a) => { if (!["position", "normal", "uv"].includes(a)) q.deleteAttribute(a); });
  q.applyMatrix4(new THREE.Matrix4().compose(V(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? new THREE.Vector3(s, s, s) : V(s)));
  q.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return q;
}));
const M: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; p?: V3; r?: V3; s?: V3 | number; sh?: boolean; rs?: boolean }> = ({ g, m, p, r, s = 1, sh = true, rs = false }) => <mesh geometry={g} material={m} position={p} rotation={r} scale={s as V3} castShadow={sh} receiveShadow={rs} />;
/** cubic curve through a table */
const spl = (xs: number[], ys: number[]) => (x: number) => {
  const n = xs.length; if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
  let i = 0; while (x > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, sl = (j: number) => (j <= 0 || j >= n - 1 ? 0 : (ys[j + 1] - ys[j - 1]) / (xs[j + 1] - xs[j - 1]));
  const a = sl(i) * h, b = sl(i + 1) * h, t2 = t * t, t3 = t2 * t;
  return ys[i] * (2 * t3 - 3 * t2 + 1) + a * (t3 - 2 * t2 + t) + ys[i + 1] * (3 * t2 - 2 * t3) + b * (t3 - t2);
};
export const egg = (a: number, b: number, c: number) => (x: number, y: number) => c * Math.sqrt(Math.max(0.02, 1 - (x / a) ** 2 - (y / b) ** 2));
/** rubber-hose elbow: a point beside the line a-b, bowing toward `out` */
export const elbow = (a: V3, b: V3, len: number, o: V3): V3 => { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.sqrt(Math.max(0.0004, (len / 2) ** 2 - (d / 2) ** 2)), l = Math.hypot(...o) || 1; return [(a[0] + b[0]) / 2 + (o[0] / l) * h, (a[1] + b[1]) / 2 + (o[1] / l) * h, (a[2] + b[2]) / 2 + (o[2] / l) * h]; };

/* ================================================================== faces */
const EYE_HEAD = `uniform vec3 uG; uniform vec2 uE; uniform vec3 uA; uniform vec3 uB; uniform float uW;
float edot(vec3 d, vec3 h, float r){ return 1.-smoothstep(r*.82,r,acos(clamp(dot(d,normalize(h)),-1.,1.))); }`;
const EYE_PAINT = `{ vec3 d = normalize(vO); float a = acos(clamp(dot(d,uG),-1.,1.));
  vec3 X = normalize(cross(vec3(0.,1.,0.),uG)), Y = cross(uG,X); float ex = dot(d,X), ey = dot(d,Y), an = atan(ey,ex);
  float R = uE.x, P = uE.y, q = clamp((a-P)/(R-P),0.,1.), fib = .5+.5*sin(an*21.+2.*sin(an*5.)+a*7.);
  vec3 ir = mix(uB,uA,smoothstep(.05,.9,q))*(.68+.5*fib*(1.-q*.4));
  ir += uB*1.1*smoothstep(.05,.95,-ey/sin(R))*(1.-q*.3);
  ir *= 1.-.82*smoothstep(.76,1.,q);
  ir = mix(vec3(.010,.006,.016),ir,smoothstep(P-.03,P+.03,a));
  vec3 sc = vec3(.80,.76,.70)*(1.-.45*smoothstep(.2,.95,d.y))*(1.-.22*smoothstep(.45,1.,abs(d.x)));
  diffuseColor.rgb = mix(ir,sc,smoothstep(R-.02,R+.03,a)); }`;
const EYE_GLOW = `{ vec3 d = normalize(vO); outgoingLight += diffuseColor.rgb*.16; vec3 g = vec3(uG.xy*.42,0.);
  float h = max(edot(d,vec3(.30,.38,.86)+g,.20), .8*edot(d,vec3(-.27,-.27,.92)+g,.085));
  outgoingLight = mix(outgoingLight,vec3(1.12,1.10,1.04),h);
  for(int i=0;i<5;i++){ float w = 2.35+float(i)*.36; vec3 c = i==1||i==4 ? vec3(1.,.36,.55) : i==2 ? vec3(.45,.85,1.) : vec3(1.,.68,.26);
    outgoingLight += c*.75*edot(d,vec3(cos(w)*.40,sin(w)*.36-.0,.86)+g,.045); }
  float tl = smoothstep(.50,.62,-d.y)*uW; outgoingLight = mix(outgoingLight, outgoingLight*.75+vec3(.16,.23,.32), tl*.7);
  outgoingLight += vec3(.55,.62,.7)*uW*(1.-smoothstep(.0,.035,abs(d.y+.52-.10*d.x*d.x)))*smoothstep(.75,.3,abs(d.x)); }`;
const useEye = (a: string, b: string) => useMemo(() => {
  const U = { uG: { value: new THREE.Vector3(0, 0, 1) }, uE: { value: new THREE.Vector2(0.62, 0.34) }, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uW: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.18 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvO = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vO;\n${EYE_HEAD}`).replace("#include <color_fragment>", `#include <color_fragment>\n${EYE_PAINT}`).replace("#include <opaque_fragment>", `${EYE_GLOW}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "tall-eye";
  return { m, U };
}, [a, b]);
const LID = new THREE.SphereGeometry(1, 36, 12, 0, TAU, 0, Math.PI / 2);
const LASH = new THREE.TorusGeometry(1, 0.034, 6, 40, Math.PI).rotateX(Math.PI / 2);
const RIMT = new THREE.TorusGeometry(1, 0.05, 8, 40, Math.PI).rotateX(Math.PI / 2);
const HAIR = new THREE.ConeGeometry(0.03, 0.34, 6).translate(0, 0.17, 0);
const lashM = skin("#1a0f1c", { r: 0.5, rim: 0.1 });
type EyeP = { at: V3; r: number; side: number; look: N2; blink: number; lid: THREE.Material; iris: [string, string]; yaw?: number; squint?: number; sad?: number; wide?: number; pup?: number; ir?: number; tall?: number; lash?: number; wet?: number; lidOpen?: number };
/** one eye: painted ball, two real lids with lash line. `squint` lifts the lower lid (a happy eye), `sad` tilts the lids down at the outside */
export const Eye: React.FC<EyeP> = ({ at, r, side, look, blink, lid, iris, yaw = 0, squint = 0, sad = 0, wide = 0, pup = 1, ir = 0.62, tall = 1.12, lash = 0, wet = 0, lidOpen = 1 }) => {
  const { m, U } = useEye(iris[0], iris[1]);
  U.uG.value.set(Math.sin(look[0] * 0.55) + -side * 0.07, Math.sin(look[1] * 0.5), Math.cos(look[0] * 0.55)).normalize();
  U.uE.value.set(ir, ir * 0.56 * pup); U.uW.value = wet;
  const b = clamp01(blink), up = lerp(-0.98 * lidOpen - 0.3 * wide + 0.22 * sad, 0.34, b), lo = lerp(lerp(1.1 + 0.2 * wide, 0.05, squint), 0.3, b), tilt = -side * sad * 0.34;
  return (
    <group position={at} rotation={[0, yaw * side, 0]} scale={[r, r * tall, r * 0.92]}>
      <mesh geometry={BALL} material={m} />
      <group rotation={[0, 0, tilt]}>
        <group rotation={[up, 0, 0]} scale={1.075}>
          <mesh geometry={LID} material={lid} /><mesh geometry={RIMT} material={lid} /><mesh geometry={LASH} material={lashM} position={[0, -0.03, 0]} scale={1.03} />
          {lash > 0 && [0, 1, 2].map((i) => { const a = Math.PI / 2 - side * (0.62 + i * 0.27); return <mesh key={i} geometry={HAIR} material={lashM} position={[Math.cos(a) * 1.03, -0.03, Math.sin(a) * 1.03]} rotation={[0.95, 0, -side * (0.55 + i * 0.28)]} scale={lash} />; })}
        </group>
        <group rotation={[lo, 0, Math.PI]} scale={1.06}><group rotation={[0, Math.PI, 0]} scale={[1, 1, 1]}><mesh geometry={LID} material={lid} /></group></group>
      </group>
    </group>
  );
};
/** brow: `up` raises, `worry` +1 lifts the inner end (sad, scared), -1 drops it (cross, determined) */
export const Brow: React.FC<{ at: V3; w: number; side: number; m: THREE.Material; up?: number; worry?: number; thick?: number; yaw?: number; arch?: number }> = ({ at, w, side, m, up = 0, worry = 0, thick = 0.16, yaw = 0.25, arch = 0.28 }) => (
  <group position={[at[0], at[1] + up * w * 0.55, at[2]]} rotation={[-0.15, side * yaw, -side * worry * 0.42]} scale={w}>
    <Sweep pts={[[-0.55 * side, 0.02 + 0.10 * worry, 0], [0, arch * (1 - 0.4 * Math.abs(worry)), 0.05], [0.55 * side, -0.13, -0.06]]} r={[thick * 0.95, thick * 0.45, thick * 0.25]} m={m} seg={12} n={7} shadow={false} />
  </group>
);
const mouthM = [0, 1, 2, 3].map((teeth) => {
  const m = new THREE.MeshLambertMaterial({ color: "#ffffff", side: THREE.DoubleSide });
  const T = teeth === 0 ? "0." : teeth === 1 ? "(1.-smoothstep(.80,.84,abs(u)))*(1.-smoothstep(.20*sqrt(max(0.,1.-u*u*.7)),.23*sqrt(max(0.,1.-u*u*.7)),vA.y))*(1.-.35*smoothstep(.44,.5,abs(fract(u*3.)-.5)))"
    : teeth === 2 ? "(1.-smoothstep(.92,1.,length(vec2((abs(u)-.13)/.13,max(0.,vA.y-.12)/.14))))" : "(1.-smoothstep(.66,.70,abs(u)))*smoothstep(.10,.13,abs(u-.02))*(1.-smoothstep(.25,.28,vA.y))*(1.-.3*smoothstep(.44,.5,abs(fract(u*2.6+.45)-.5)))";
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aM; varying vec3 vA;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvA = aM;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vA;").replace("#include <color_fragment>", `#include <color_fragment>
      { float u = vA.x; vec3 c = mix(${lin("#2a0713")},${lin("#7a1730")},smoothstep(.1,1.1,vA.y));
        float tg = 1.-smoothstep(.93,1.,length(vec2(u/.68,vA.z/.46)));
        c = mix(c,${lin("#ef6f86")}*(.62+.55*vA.z/.46)*(1.-.22*(1.-smoothstep(.0,.05,abs(u)))),tg);
        c = mix(c,vec3(.80,.76,.69),clamp(${T},0.,1.)); diffuseColor.rgb = c; }`).replace("#include <opaque_fragment>", "outgoingLight += diffuseColor.rgb*.22;\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => `tall-mouth${teeth}`;
  return m;
});
type MouthP = { proj: (x: number, y: number) => number; y: number; w: number; h: number; open: number; smile: number; round?: number; teeth?: 0 | 1 | 2 | 3; lip: THREE.Material; lipR?: number; wob?: number; x?: number };
/** a real mouth on a curved face: `open` 0..1, `smile` -1..1, `round` 0..1 = an "oh". Lips are a tube, inside: dark, teeth, tongue */
export const Mouth: React.FC<MouthP> = ({ proj, y, w, h, open, smile, round = 0, teeth = 1, lip, lipR = 0.012, wob = 0, x = 0 }) => {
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
  return <>{open > 0.03 && <mesh geometry={g} material={mouthM[teeth]} />}<mesh geometry={l} material={lip} /></>;
};
export const tearM = skin("#bfe6ff", { r: 0.05, gloss: 1.6, rim: 0.8, fill: 0.3, opacity: 0.72 });
const useLook = (t: number, look: N2 | undefined, seed: number): N2 => { if (look) return [look[0] + 0.03 * wobble(t, 3, seed), look[1] + 0.03 * wobble(t, 3, seed + 4)]; const d = dart(t, seed, 1.3); return [d[0] * 0.4, d[1] * 0.35]; };

/* ================================================================== hands and feet */
const MITT = merge([{ g: MID, c: "#ffffff", s: [0.95, 1.05, 0.85] }, { g: DOT, c: "#ffffff", p: [-0.72, 0.32, 0.42], s: [0.38, 0.55, 0.38], r: [0, 0, 0.5] }]);
type ArmP = { a: V3; b: V3; len: number; bow: V3; r: Rad; m: THREE.Material; mitt: THREE.Material; mr: number; side: number; mrot?: V3 };
export const Arm: React.FC<ArmP> = ({ a, b, len, bow, r, m, mitt, mr, side, mrot }) => <><Sweep pts={[a, elbow(a, b, len, bow), b]} r={r} m={m} seg={14} /><mesh geometry={MITT} material={mitt} position={b} rotation={mrot} scale={[mr * side, mr, mr]} castShadow /></>;
const gloveM = skin("#eee4d2", { r: 0.85, sheen: "#ffffff", rim: 0.3 });
const hoseM = skin("#33242e", { r: 0.5, rim: 0.4, gloss: 0.25 });

/* ================================================================== THE BABY LADYBUG */
export const LADYBUG_S = 0.042;
const LB = { hood: "#4a2756", face: "#ffc596" };
const LB_FACE = `{ float zz = step(0.,vO.z); vec2 p = vec2(abs(vO.x),vO.y);
  float a = length((p-vec2(.40,.09))/vec2(.45,.55)), b = length((p-vec2(0.,-.34))/vec2(.62,.50));
  float m = -log(exp(-9.*a)+exp(-9.*b))/9.; float k = (1.-smoothstep(.955,.985,m))*zz;
  vec3 fc = ${lin(LB.face)}*(1.-.14*smoothstep(.2,-.8,vO.y));
  fc = mix(fc,${lin("#ff6a5e")},.62*(1.-smoothstep(.0,1.,length((p-vec2(.60,-.33))/vec2(.23,.17)))));
  vec3 hd = ${lin(LB.hood)}*(.8+.45*smoothstep(-.6,.9,vO.y));
  diffuseColor.rgb = mix(hd,fc,k)*(1.-.35*smoothstep(.93,.97,m)*(1.-smoothstep(1.0,1.05,m))*zz); }`;
const lbHead = skin("#ffffff", { r: 0.42, coat: 0.5, paint: LB_FACE, sheen: "#ffb9a0", rim: 0.5, fill: 0.15 });
const lbBody = skin("#ffffff", { r: 0.5, coat: 0.3, rim: 0.4, paint: `{ float m = length((vO.xy-vec2(0.,-.02))/vec2(.72,.86)); float k = (1.-smoothstep(.95,.98,m))*step(0.,vO.z);
  float st = smoothstep(.40,.46,abs(fract(vO.y*2.6+.1)-.5)); vec3 fc = mix(${lin("#ffc793")},${lin("#e2925e")},st*.8); diffuseColor.rgb = mix(${lin("#3d2049")},fc,k); }` });
const lbHood = skin("#4a2756", { r: 0.42, coat: 0.5, rim: 0.5 });
const lbSkin = skin(LB.face, { r: 0.5, sheen: "#ffb9a0", rim: 0.35 });
const lbLid = skin("#ffbd8c", { r: 0.5, rim: 0.15, fill: 0.15 });
const lbLip = skin("#c0624f", { r: 0.45, rim: 0.1 });
const lbBrow = skin("#3a1c44", { r: 0.6, rim: 0.15 });
const lbShell = skin("#ffffff", { r: 0.24, coat: 1.5, rim: 0.55, side: THREE.DoubleSide, paint: `{ vec3 d = normalize(vO); float s = 1.;
  s = min(s,length(d-vec3(.60,.50,-.62))/.25); s = min(s,length(d-vec3(.92,-.02,-.38))/.23); s = min(s,length(d-vec3(.48,-.32,-.81))/.24); s = min(s,length(d-vec3(.83,-.55,.05))/.17); s = min(s,length(d-vec3(.90,.30,.32))/.16); s = min(s,length(d-vec3(.10,.93,-.34))/.24);
  vec3 c = mix(${lin("#b30d1a")},${lin("#ff3320")},smoothstep(-.7,.8,d.y)); c = mix(${lin("#26101f")},c,smoothstep(.94,1.,s));
  diffuseColor.rgb = gl_FrontFacing ? c : mix(c*.62,${lin("#d8262a")}*.8,.45); }` });
const lbRim = skin("#d8201c", { r: 0.28, coat: 1, rim: 0.4 });
const lbWing = skin("#ffe2bd", { r: 0.2, rim: 0.9, gloss: 0.8, fill: 0.25, side: THREE.DoubleSide, opacity: 0.34, paint: `{ float v = smoothstep(.42,.5,abs(fract(vO.x*3.+vO.y*5.*vO.x)-.5))+smoothstep(.44,.5,abs(fract(vO.y*7.+vO.x*2.)-.5)); diffuseColor.a *= .75+.9*clamp(v,0.,1.); }` });
const elytron = (() => {
  const nu = 26, nv = 26, P: number[] = [], I: number[] = [], edge: V3[] = [];
  const pt = (u: number, v: number): V3 => { const th = lerp(0.1, 2.42, v), ph = 0.02 + u * 2.0 * (1 - 0.42 * v ** 4); return [Math.sin(th) * Math.sin(ph), Math.cos(th), -Math.sin(th) * Math.cos(ph)]; };
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...pt(i / nu, j / nv)); if (i < nu && j < nv) { const q = i * (nv + 1) + j; I.push(q, q + nv + 1, q + 1, q + 1, q + nv + 1, q + nv + 2); } }
  for (let j = 0; j <= 10; j++) edge.push(pt(0, j / 10)); for (let i = 1; i <= 8; i++) edge.push(pt(i / 8, 1)); for (let j = 9; j >= 0; j--) edge.push(pt(1, j / 10)); for (let i = 7; i > 0; i--) edge.push(pt(i / 8, 0));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return { g, e: sweep(edge, 0.052, 90, 7, true) };
})();
const hindWing = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.25, 0.32, 0.75, 0.34, 1, 0.12); s.bezierCurveTo(1.05, -0.1, 0.6, -0.24, 0, 0); return new THREE.ShapeGeometry(s, 14); })();

export type BugP = { t: number; at: V3; ry?: number; look?: N2; joy?: number; s?: number; rz?: number; rx?: number; squash?: number; blink?: number; open?: number; drag?: number };
/** Feet at `at`. `drag`: -1..1 lags antennae and curls (pass minus the sideways speed). `hands`: targets in her own units */
export const Ladybug: React.FC<BugP & { sit?: number; fear?: number; fly?: number; hands?: { l?: V3; r?: V3 }; wet?: number }> = ({ t, at, ry = 0, sit = 0, fear = 0, look, fly = 0, joy = 0, s = LADYBUG_S, rz = 0, rx = 0, squash, blink = 0, open, drag = 0, hands, wet }) => {
  const lk = useLook(t, look, 11), F = clamp01(fear), J = clamp01(joy), fl = clamp01(fly), st = clamp01(sit) * (1 - fl);
  const trem = F * (0.0045 * Math.sin(t * 71) + 0.0035 * Math.sin(t * 47 + 1)), br = Math.sin(t * (F > 0.5 ? 9 : 3.4)), bob = J * (1 - st) * Math.abs(Math.sin(t * 9)) * 0.05 * (1 - fl), sq = squash ?? 1 + 0.012 * br - J * 0.03 * Math.cos(t * 18) * (1 - fl);
  const by = lerp(0.33, 0.235, st) + bob, hy = by + 0.375 - 0.035 * F, lid = Math.max(blink, autoBlink(t, 3) * (1 - 0.7 * F)), op = open ?? (J * 0.75 + F * 0.12);
  const wide = clamp01(F * 0.9 + fl * 0.3), opn = clamp01(fl + J * 0.22), flutter = Math.sin(t * 88) * 0.45;
  const headRz = 0.05 * wobble(t, 0.8, 5) + 0.1 * J * Math.sin(t * 9) + trem * 3, headRx = 0.14 * F - 0.12 * J;
  const armA = (d: number): V3 => [d * 0.15, by + 0.11, 0.09];
  const hand = (d: number): V3 => {
    const rest: V3 = [d * (0.245 - 0.02 * st), by - 0.07 + 0.015 * br, 0.17 + 0.05 * st], scared: V3 = [d * 0.075, by + 0.075 + trem * 2, 0.285], glad: V3 = [d * (0.40 + 0.03 * Math.sin(t * 18 + d)), by + 0.42 + 0.05 * Math.sin(t * 18 + d * 1.3), 0.13], air: V3 = [d * 0.32, by + 0.05, 0.2];
    let q = lerpV(lerpV(lerpV(rest, air, fl), scared, F), glad, J); const g = d < 0 ? hands?.l : hands?.r; if (g) q = g; return q;
  };
  const foot = (d: number): V3 => lerpV(lerpV([d * 0.115, 0.045, 0.06], [d * (0.14 + 0.02 * J * Math.sin(t * 9)), 0.075, 0.33], st), [d * 0.1, by - 0.31 + 0.03 * Math.sin(t * 13 + d), -0.06], fl);
  const ant = (d: number): V3[] => { const sw = 0.03 * wobble(t, 1.6, 7 + d) + drag * 0.12 + 0.03 * J * Math.sin(t * 18 + d), up = 1 - 1.15 * F + 0.25 * J; return [[d * 0.10, 0.26, 0.08], [d * 0.16 + sw * 0.4, 0.26 + 0.13 * up, 0.13], [d * (0.24 + 0.05 * F) + sw, 0.255 + 0.19 * up + 0.02 * F, 0.20]]; };
  const wt = wet ?? F * 0.9, proj = egg(0.345, 0.31, 0.305);
  return (
    <group position={at} rotation={[rx, ry, rz, "YXZ"]} scale={[s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq)]}>
      <group position={[trem, 0, 0]}>
        <M g={BALL} m={lbBody} p={[0, by, 0]} s={[0.2, 0.215, 0.185]} rs />
        {/* wing cases: hers are not the same size */}
        {[-1, 1].map((d) => { const k = d > 0 ? 0.6 : 1, o = opn * (d > 0 ? 1.15 : 1) + 0.03 * br + (d > 0 ? 0.05 * J * Math.sin(t * 31) : 0); return (
          <group key={d} position={[d * 0.02, by + 0.25, -0.07]} rotation={[-0.32 * o, -d * 0.55 * o, d * (1.12 * o - 0.05 * F + (d > 0 ? 0.1 : 0))]} scale={k}>
            <group position={[d * 0.005, -0.27, 0.02]} scale={[d * 0.40, 0.36, 0.29]}><mesh geometry={elytron.g} material={lbShell} castShadow receiveShadow /><mesh geometry={elytron.e} material={lbRim} castShadow /></group>
          </group>); })}
        {fl > 0.03 && [-1, 1].map((d) => [0, 1, 2].map((i) => <mesh key={`${d}${i}`} geometry={hindWing} material={lbWing} position={[d * 0.04, by + 0.16, -0.12]} rotation={[-0.35, d * 0.35 * (1 - fl), d * (0.25 + flutter + (i - 1) * 0.42)]} scale={[d * 0.74 * fl, 0.8 * fl, 1]} />))}
        {/* legs */}
        {[-1, 1].map((d) => { const a: V3 = [d * 0.085, by - 0.14, 0.03], b = foot(d); return <group key={d}><Sweep pts={[a, elbow(a, b, 0.26, [d * 0.6, 0.5 * st, 0.8]), b]} r={0.03} m={lbHood} seg={10} /><mesh geometry={MID} material={lbSkin} position={add(b, [0, 0, 0.02])} rotation={[lerp(0, -0.9, st) + 0.7 * fl, 0, -d * 0.35 * st]} scale={[0.058, 0.045, 0.078]} castShadow /></group>; })}
        {[-1, 1].map((d) => <Sweep key={d} pts={[[d * 0.165, by - 0.045, 0.07], [d * 0.205, by - 0.07, 0.115], [d * (0.19 - 0.02 * F), by - 0.115 + 0.01 * Math.sin(t * 5 + d), 0.145]]} r={[0.018, 0.021]} m={lbHood} seg={8} n={7} />)}
        {/* head */}
        <group position={[0, hy, 0.035]} rotation={[headRx, 0, headRz]}>
          <M g={BALL} m={lbHead} s={[0.345, 0.31, 0.305]} rs />
          {[-1, 1].map((d) => <Eye key={d} side={d} at={[d * 0.138, 0.015, 0.215]} r={0.122} yaw={0.34} look={lk} blink={lid} squint={J * 0.62} sad={F * 0.8} wide={wide} pup={1 - 0.42 * F + 0.18 * J + 0.12 * (1 - F)} ir={0.78 - 0.14 * F} lid={lbLid} iris={["#3a2a8c", "#8f7dff"]} lash={0.8} wet={wt} tall={1.16} />)}
          {[-1, 1].map((d) => <Brow key={d} side={d} at={[d * 0.135, 0.178 + 0.02 * J, 0.262]} w={0.105} m={lbBrow} up={0.45 * F + 0.35 * J} worry={0.25 + F * 1.0} thick={0.13} yaw={0.4} />)}
          <M g={DOT} m={lbSkin} p={[0, -0.085, proj(0, -0.085) - 0.004]} s={[0.024, 0.019, 0.02]} sh={false} />
          <Mouth proj={proj} y={-0.152} w={lerp(lerp(0.052, 0.062, F), 0.098, J)} h={0.115} open={op} smile={lerp(lerp(0.65, -0.85, F), 1, J)} round={F * 0.35 * clamp01(op * 3)} wob={F * (0.6 + 0.4 * Math.sin(t * 23))} teeth={2} lip={lbLip} lipR={0.0085 - 0.0025 * F} />
          {wt > 0.45 && [-1, 1].map((d) => { const u = ((t * 0.55 + (d > 0 ? 0.5 : 0)) % 1), y = lerp(-0.105, -0.235, u * u), x = d * lerp(0.205, 0.215, u); return <mesh key={d} geometry={DOT} material={tearM} position={[x, y, proj(x, y) + 0.004]} scale={[0.017 * Math.min(1, u * 6), 0.026 * Math.min(1, u * 6), 0.012]} />; })}
          {[-1, 1].map((d) => { const p = ant(d); return <group key={d}><Sweep pts={p} r={[0.017, 0.011]} m={lbHood} seg={12} n={7} /><M g={DOT} m={lbRim} p={p[2]} s={0.034} /></group>; })}
          <Sweep pts={[[0, 0.285, 0.1], [0.015 + drag * 0.03, 0.36, 0.16], [0.045 + 0.01 * br + drag * 0.05, 0.35, 0.215], [0.03 + drag * 0.05, 0.31, 0.215], [0.012 + drag * 0.05, 0.325, 0.2]]} r={[0.017, 0.006, 0.004]} m={lbHood} seg={18} n={7} />
        </group>
        {[-1, 1].map((d) => <Arm key={d} a={armA(d)} b={hand(d)} len={0.3} bow={[d, -0.5 - 0.3 * F, -0.1]} r={[0.03, 0.026]} m={lbHood} mitt={lbSkin} mr={0.05} side={d} />)}
      </group>
    </group>
  );
};

/* ================================================================== THE ANT */
export const ANT_S = 0.085;
/** in the ant's own units: over his raised hands, and the top of his hat */
export const ANT_HANDS: V3 = [0, 1.1, 0.1], ANT_HEAD: V3 = [0, 1.0, 0.1];
const antHeadM = skin("#ffffff", { r: 0.36, coat: 0.7, rim: 0.55, paint: `{ vec2 p = vec2(abs(vO.x),vO.y); vec3 c = mix(${lin("#a8481a")},${lin("#e8822f")},smoothstep(-.6,.7,vO.y));
  float m = length((p-vec2(0.,-.46))/vec2(.60,.44)); c = mix(c,${lin("#ffb573")},(1.-smoothstep(.72,1.,m))*step(0.,vO.z)*.95);
  c = mix(c,${lin("#ff5a3c")},.6*(1.-smoothstep(0.,1.,length((p-vec2(.66,-.28))/vec2(.2,.2))))*step(0.,vO.z)); diffuseColor.rgb = c; }` });
const antM = skin("#b9561f", { r: 0.36, coat: 0.7, rim: 0.55 });
const antD = skin("#7a2f17", { r: 0.4, coat: 0.5, rim: 0.5 });
const antGaster = skin("#ffffff", { r: 0.26, coat: 1.2, rim: 0.6, paint: `{ float k = abs(fract(vO.z*2.4+.2*vO.y*vO.y)-.5); vec3 c = mix(${lin("#6b2411")},${lin("#c4551f")},smoothstep(.10,.16,k)); diffuseColor.rgb = c*(.75+.35*smoothstep(-.7,.8,vO.y)); }` });
const antLid = skin("#c25a28", { r: 0.45, rim: 0.2 }), antLip = skin("#7a2c18", { r: 0.5, rim: 0.1 }), antBrow = skin("#3b1409", { r: 0.6, rim: 0.2 });
const acornT = canvas(512, 256, (g) => { g.fillStyle = "#6e6e6e"; g.fillRect(0, 0, 512, 256); for (let j = 9; j >= 0; j--) for (let i = 0; i < 20; i++) { const x = ((i + (j % 2) * 0.5) * 512) / 20, y = j * 27 + 10; const r = g.createRadialGradient(x, y + 6, 1, x, y + 4, 22); r.addColorStop(0, "#ffffff"); r.addColorStop(0.7, "#a8a8a8"); r.addColorStop(1, "#141414"); g.fillStyle = r; g.beginPath(); g.moveTo(x - 14, y - 16); g.quadraticCurveTo(x - 14, y + 12, x, y + 24); g.quadraticCurveTo(x + 14, y + 12, x + 14, y - 16); g.fill(); } }, false);
const acornC = canvas(512, 256, (g) => { g.fillStyle = "#5e3a1c"; g.fillRect(0, 0, 512, 256); for (let j = 9; j >= 0; j--) for (let i = 0; i < 20; i++) { const x = ((i + (j % 2) * 0.5) * 512) / 20, y = j * 27 + 10; const r = g.createRadialGradient(x, y + 8, 1, x, y + 4, 22); const L = 0.85 + 0.35 * hash(i * 7 + j * 13); r.addColorStop(0, `rgb(${198 * L},${142 * L},${76 * L})`); r.addColorStop(0.75, `rgb(${142 * L},${92 * L},${46 * L})`); r.addColorStop(1, "#3b2210"); g.fillStyle = r; g.beginPath(); g.moveTo(x - 14, y - 16); g.quadraticCurveTo(x - 14, y + 12, x, y + 24); g.quadraticCurveTo(x + 14, y + 12, x + 14, y - 16); g.fill(); } });
const acornM = skin("#ffffff", { map: acornC, bump: acornT, bumpK: 2.2, r: 0.62, rim: 0.45, gloss: 0.3, side: THREE.DoubleSide });
const hatWood = skin("#a8743c", { r: 0.6, rim: 0.35, gloss: 0.25 }), strapM = skin("#4f2a14", { r: 0.5, rim: 0.3 });
const ACORN = (() => { const p: THREE.Vector2[] = []; for (let i = 0; i <= 22; i++) { const a = (i / 22) * 1.55; p.push(new THREE.Vector2(Math.max(0.002, Math.sin(a) * (1 + 0.05 * Math.sin(a * 2))), Math.cos(a) * 0.82)); } return new THREE.LatheGeometry(p.reverse(), 44); })();
const TORUS = new THREE.TorusGeometry(1, 0.085, 10, 44).rotateX(Math.PI / 2);
const crumbM = skin("#ffffff", { r: 0.9, rim: 0.35, vc: true, gloss: 0.12 });
const CRUMB = (() => {
  const g0 = new THREE.IcosahedronGeometry(1, 9); g0.deleteAttribute("normal"); g0.deleteAttribute("uv"); const g = mergeVertices(g0, 1e-4), p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), a = new THREE.Color("#f2c878"), b = new THREE.Color("#b5682a"), d = new THREE.Color("#c98f45");
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 5.1 + 1) * Math.sin(v.y * 4.3) * Math.sin(v.z * 4.7 + 2), h = Math.sin(v.x * 13) * Math.sin(v.y * 14 + 1) * Math.sin(v.z * 12), pore = Math.max(0, Math.sin(v.x * 9 + 2) * Math.sin(v.y * 8 + 4) * Math.sin(v.z * 10 + 1) - 0.35);
    const crust = smooth((v.y * 0.9 + v.z * 0.2 - 0.25) / 0.2), r = 1 + 0.2 * n + 0.05 * h - 0.45 * pore * (1 - crust);
    const c = a.clone().lerp(d, clamp01(pore * 3)).lerp(b, crust); p.setXYZ(i, v.x * r, v.y * r * (0.86 - 0.12 * crust), v.z * r); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
})();
/** a bread crumb, `s` = radius in metres */
export const Crumb: React.FC<{ at: V3; rot?: V3; s?: number }> = ({ at, rot = [0, 0, 0], s = 0.03 }) => <mesh geometry={CRUMB} material={crumbM} position={at} rotation={rot} scale={s} castShadow receiveShadow />;

/** `lift` raises both arms over his hat; `crumb` 0..1 = a crumb in those hands; `stop` = a skidding halt (0..1, back to 0 when settled); `push` = shoving something in front */
export const Ant: React.FC<BugP & { walk?: number; phase?: number; crumb?: number; stop?: number; lift?: number; push?: number; hands?: { l?: V3; r?: V3 }; worry?: number; hat?: number }> = ({ t, at, ry = 0, walk = 0, phase, crumb = 0, look, stop = 0, lift, joy = 0, s = ANT_S, rz = 0, rx = 0, squash, blink = 0, open, drag = 0, push = 0, hands, worry = 0, hat = 0 }) => {
  const ph = phase ?? t * 21, W = clamp01(walk), J = clamp01(joy), Q = clamp01(stop), L = clamp01(lift ?? crumb), lk = useLook(t, look, 23);
  const strain = Math.max(L * clamp01(crumb), push), bob = W * 0.022 * Math.sin(ph * 2) + J * 0.05 * Math.abs(Math.sin(t * 10)), br = Math.sin(t * 3.7), trem = strain * 0.004 * Math.sin(t * 55), sq = squash ?? 1 + 0.012 * br - 0.05 * strain * L;
  const lean = -0.2 * Q + 0.12 * W + 0.38 * push - 0.06 * J, hy = 0.645 - 0.03 * L * crumb, op = open ?? Math.max(J * 0.8, Q * 0.35, 0.18 * strain);
  const body = (p: V3): V3 => { const c = Math.cos(lean), n = Math.sin(lean), y = p[1] - 0.3; return [p[0], 0.3 + y * c - p[2] * n + bob, p[2] * c + y * n]; }; // lean about the hips
  const feet = [[-1, 1, 0], [1, 1, Math.PI], [-1, -1, Math.PI], [1, -1, 0]] as [number, number, number][];
  const ant = (d: number): V3[] => { const sw = 0.035 * wobble(t, 1.8, 3 + d) + drag * 0.1 + 0.03 * W * Math.sin(ph * 2 + d), q = Q * 0.2; return [[d * 0.075, 0.115, 0.165], [d * 0.15 + sw * 0.5, 0.27 - 0.05 * worry - q * 0.2, 0.26 + q * 0.4], [d * (0.215 - 0.02 * J) + sw, 0.24 + 0.09 * J - 0.12 * worry - q * 0.2 + 0.02 * Math.sin(t * 6 + d), 0.40 + q]]; };
  const proj = egg(0.235, 0.195, 0.2);
  const hand = (d: number): V3 => {
    const sw = Math.sin(ph + (d > 0 ? Math.PI : 0)), rest: V3 = [d * 0.215, 0.33 + 0.01 * br, 0.2], wk: V3 = [d * 0.2, 0.37 + 0.03 * Math.abs(sw), 0.16 + 0.13 * sw], up: V3 = [d * 0.225, 1.02 + trem, 0.1], ps: V3 = [d * 0.13, 0.46 + trem, 0.42], glad: V3 = [d * (0.33 + 0.03 * Math.sin(t * 20)), 0.83 + 0.05 * Math.sin(t * 20 + d), 0.14], st: V3 = [d * 0.33, 0.5, 0.18];
    const q = lerpV(lerpV(lerpV(lerpV(lerpV(rest, wk, W), st, Q), ps, push), glad, J * (1 - L)), up, L); return (d < 0 ? hands?.l : hands?.r) ?? body(q);
  };
  return (
    <group position={at} rotation={[rx, ry, rz, "YXZ"]} scale={[s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq)]}>
      {/* four walking legs */}
      {feet.map(([d, z, o], i) => {
        const a = ph + o, up = Math.max(0, Math.cos(a)) * W, fz = z * 0.2 - 0.06 + W * 0.13 * Math.sin(a) + Q * 0.12 * (z > 0 ? 1 : 0.4), foot: V3 = [d * (z > 0 ? 0.27 : 0.3), 0.025 + 0.11 * up, fz], hip: V3 = [d * 0.08, 0.27 + bob, z > 0 ? -0.02 : -0.17];
        const knee: V3 = [d * (0.255 + 0.02 * up), 0.35 + bob * 0.5 + 0.06 * up, lerp(hip[2], foot[2], 0.55)];
        return <group key={i}><Sweep pts={[hip, [lerp(hip[0], knee[0], 0.6), knee[1] - 0.01, lerp(hip[2], knee[2], 0.6)], knee, [lerp(knee[0], foot[0], 0.55) + d * 0.015, lerp(knee[1], foot[1], 0.55), lerp(knee[2], foot[2], 0.55)], foot]} r={[0.034, 0.021]} m={antD} seg={20} /><M g={MID} m={antM} p={add(foot, [0, 0.005, 0.018])} s={[0.036, 0.028, 0.055]} /></group>;
      })}
      {/* behind */}
      <group position={[0, 0.335 + bob * 0.6, -0.27]} rotation={[0.34 + 0.05 * Math.sin(ph * 2 - 1) * W + 0.03 * br - 0.25 * Q, 0.06 * W * Math.sin(ph), 0]}><M g={BALL} m={antGaster} p={[0, 0.03, -0.21]} s={[0.2, 0.185, 0.255]} rs /><M g={DOT} m={antD} p={[0, 0, 0.03]} s={[0.05, 0.062, 0.05]} /></group>
      <M g={BALL} m={antM} p={[0, 0.29 + bob, -0.09]} s={[0.115, 0.1, 0.165]} />
      <group position={[0, 0.3 + bob, 0]} rotation={[lean, 0, 0]}>
        <M g={BALL} m={antM} p={[0, 0.115, 0.04]} s={[0.108, 0.165, 0.098]} rs />
        <group position={[0, hy - 0.3, 0.1]} rotation={[-lean * 0.7 + 0.03 * Math.sin(ph * 2) * W - 0.16 * L + 0.05 * J, 0.05 * wobble(t, 0.9, 3), 0.05 * wobble(t, 0.7, 9) + 0.07 * J * Math.sin(t * 10)]}>
          <M g={BALL} m={antHeadM} s={[0.235, 0.195, 0.2]} rs />
          {[-1, 1].map((d) => <Eye key={d} side={d} at={[d * 0.103, 0.012, 0.137]} r={0.089} yaw={0.36} look={lk} blink={Math.max(blink, autoBlink(t, 8), strain * 0.18)} squint={Math.max(J * 0.6, strain * 0.3)} sad={worry * 0.6 - strain * 0.35} wide={Q} pup={1 - 0.25 * Q + 0.1 * J} ir={0.68 - 0.08 * Q} lid={antLid} iris={["#1f6b52", "#7be08f"]} tall={1.14} />)}
          {[-1, 1].map((d) => <Brow key={d} side={d} at={[d * 0.1, 0.108 + 0.012 * J, 0.195]} w={0.115} m={antBrow} up={0.35 * Q + 0.3 * J - 0.12 * strain} worry={worry * 1.1 + 0.4 * J - 0.75 * strain + 0.02 * (1 - J)} thick={0.17} yaw={0.42} arch={0.2} />)}
          <M g={DOT} m={antHeadM} p={[0, -0.05, proj(0, -0.05) - 0.002]} s={[0.022, 0.017, 0.016]} sh={false} />
          <Mouth proj={proj} y={-0.098} w={lerp(0.062, 0.095, Math.max(J, strain * 0.6))} h={0.085} open={op} smile={lerp(lerp(0.4, -0.5, Math.max(worry, strain * 0.4)), 1, J) * (1 - Q)} round={Q * 0.8} teeth={1} lip={antLip} lipR={0.0075} wob={strain * 0.5} />
          {[-1, 1].map((d) => { const p = ant(d); return <group key={d}><Sweep pts={p} r={[0.017, 0.013]} m={antD} seg={14} n={7} /><M g={DOT} m={antM} p={p[2]} s={[0.024, 0.022, 0.032]} /></group>; })}
          {/* the acorn-cup hard hat and its grass strap */}
          <group position={[0, 0.072 + hat * 0.06, -0.018]} rotation={[-0.2, 0, 0.07 + 0.02 * Math.sin(ph * 2) * W + hat * 0.12]}>
            <M g={ACORN} m={acornM} s={[0.232, 0.215, 0.222]} rs /><M g={TORUS} m={hatWood} s={[0.236, 0.21, 0.226]} p={[0, 0.006, 0]} />
            <Sweep pts={[[0, 0.165, 0], [0.005, 0.2, -0.005], [0.022, 0.232, -0.015]]} r={[0.026, 0.019]} m={hatWood} seg={8} />
          </group>
          <Sweep pts={[[-0.222, 0.06, 0.03], [-0.19, -0.1, 0.075], [-0.075, -0.188, 0.09], [0.075, -0.188, 0.09], [0.19, -0.1, 0.075], [0.222, 0.06, 0.03]]} r={0.0075} m={strapM} seg={26} n={6} shadow={false} />
          {strain > 0.3 && [-1, 1].map((d) => { const u = (t * 1.7 + (d > 0 ? 0.5 : 0)) % 1; return <mesh key={d} geometry={DOT} material={tearM} position={[d * (0.24 + 0.1 * u), 0.08 + 0.12 * u - 0.25 * u * u, 0.1]} scale={0.014 * Math.sin(Math.PI * Math.min(1, u * 1.1))} />; })}
        </group>
      </group>
      {[-1, 1].map((d) => <Arm key={d} a={body([d * 0.095, 0.48, 0.06])} b={hand(d)} len={lerp(0.36, 0.62, L)} bow={[d, lerp(-0.6, 0.1, L), -0.1]} r={[0.026, 0.021]} m={antD} mitt={antM} mr={0.043} side={d} mrot={[0, 0, d * L * -0.6]} />)}
      {crumb > 0.01 && <Crumb at={add(body([0, 1.165 + trem, 0.1]), [0, 0, 0])} rot={[0.1, 0.6, 0.05 * Math.sin(ph) * W + trem * 4]} s={0.17 * clamp01(crumb)} />}
    </group>
  );
};

/* ================================================================== THE SNAIL */
export const SNAIL_S = 0.24;
/** where a rider sits, in the snail's own units (on the shell, in front of the chimney) */
export const SNAIL_SEAT: V3 = [0, 0.945, -0.08];
const snailM = skin("#ffffff", { r: 0.32, coat: 0.9, rim: 0.55, sheen: "#aef5df", paint: `{ vec3 c = mix(${lin("#3fa892")},${lin("#8fe0c4")},smoothstep(.02,.55,vO.y)); float k = sin(vO.z*31.+3.*sin(vO.x*17.))*sin(vO.x*27.+2.*sin(vO.z*15.)+vO.y*22.); c *= 1.-.14*smoothstep(.35,.75,k); diffuseColor.rgb = c; }` });
const snailHeadM = skin("#ffffff", { r: 0.32, coat: 0.9, rim: 0.55, sheen: "#aef5df", paint: `{ vec2 p = vec2(abs(vO.x),vO.y); vec3 c = mix(${lin("#6cc9ae")},${lin("#95e6ca")},smoothstep(-.6,.6,vO.y)); c = mix(c,${lin("#ff8f8a")},.75*(1.-smoothstep(0.,1.,length((p-vec2(.70,-.12))/vec2(.24,.26))))*step(0.,vO.z)); diffuseColor.rgb = c; }` });
const snailLid = skin("#74cfb4", { r: 0.4, rim: 0.3, gloss: 0.3 }), frillM = skin("#ffb2a0", { r: 0.35, coat: 0.7, rim: 0.4 }), snailLip = skin("#2f7f70", { r: 0.5, rim: 0.1 }), snailBrow = skin("#1f5a55", { r: 0.6, rim: 0.2 });
const PATCH = ["#e8483c", "#ffc23d", "#3f7fd6", "#f2e3c4", "#e87fa6", "#5aa84f"];
const shellT = canvas(2048, 512, (g) => {
  // a vintage caravan wrapped round a spiral: cream roof (v = 0), red side, gold trim
  const band = (a: number, b: number, c: string) => { g.fillStyle = c; g.fillRect(0, a * 512, 2048, (b - a) * 512); };
  band(0, 1, "#d93f36"); band(0, 0.17, "#f0dfbd"); band(0.83, 1, "#f0dfbd"); [0.17, 0.80].forEach((y) => { band(y, y + 0.03, "#ffc23d"); band(y + 0.032, y + 0.038, "#7a1d1a"); }); band(0.36, 0.64, "#a32826");
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(60,16,10,${0.05 + 0.08 * hash(i)})`; g.lineWidth = 2 + 3 * hash(i * 3); const x = i * 23; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 20, 256, x, 512); g.stroke(); }
  const patch = (x: number, y: number, w: number, h: number, r: number, c: string, kind: number) => {
    g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = "rgba(40,10,10,0.35)"; g.fillRect(-w / 2 + 3, -h / 2 + 4, w, h); g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h); g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.clip();
    g.fillStyle = g.strokeStyle = "rgba(255,248,230,0.75)"; g.lineWidth = 7;
    if (kind === 0) for (let i = -4; i < 5; i++) for (let j = -4; j < 5; j++) { g.beginPath(); g.arc(i * 26 + (j % 2) * 13, j * 24, 6, 0, TAU); g.fill(); }
    if (kind === 1) for (let i = -5; i < 6; i++) { g.beginPath(); g.moveTo(i * 24, -h); g.lineTo(i * 24, h); g.moveTo(-w, i * 24); g.lineTo(w, i * 24); g.globalAlpha = 0.45; g.stroke(); }
    if (kind === 2) for (let i = -8; i < 9; i++) { g.beginPath(); g.moveTo(i * 26 - h, -h); g.lineTo(i * 26 + h, h); g.globalAlpha = 0.6; g.stroke(); }
    g.restore(); g.save(); g.translate(x, y); g.rotate(r); g.strokeStyle = "#fff3d8"; g.lineWidth = 6; g.lineCap = "round"; g.setLineDash([13, 13]); g.strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18); g.restore();
  };
  ([[120, 150, 130, 112, 0.12, 1, 0], [330, 365, 140, 120, -0.1, 2, 1], [560, 118, 120, 120, 0.16, 4, 2], [500, 390, 120, 104, 0.2, 5, 0], [150, 360, 120, 112, -0.16, 0, 2], [700, 300, 110, 130, 0.1, 1, 1], [760, 140, 96, 96, -0.2, 2, 0], [860, 380, 90, 90, 0.1, 4, 2], [1000, 150, 80, 90, 0.1, 5, 1], [1120, 370, 80, 80, 0.2, 1, 0], [330, 30, 120, 70, 0.08, 2, 2], [640, 490, 110, 60, -0.1, 0, 0], [1300, 130, 70, 80, 0, 4, 0], [1450, 380, 60, 80, 0.2, 2, 1]] as number[][]).forEach((p) => patch(p[0], p[1], p[2], p[3], p[4], PATCH[p[5]], p[6]));
});
const shellM = skin("#ffffff", { map: shellT, r: 0.36, coat: 0.8, rim: 0.55 });
const windowT = canvas(256, 256, (g) => {
  const r = g.createRadialGradient(128, 120, 10, 128, 128, 140); r.addColorStop(0, "#fff2c0"); r.addColorStop(0.5, "#ffc457"); r.addColorStop(1, "#e8822a"); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#7a4a2a"; g.fillRect(96, 176, 56, 46); g.fillStyle = "#3f8a4a"; g.beginPath(); g.ellipse(124, 140, 18, 42, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(148, 140, 9, 20, 0.5, 0, TAU); g.fill(); g.fillStyle = "#ff7fa0"; g.beginPath(); g.arc(124, 98, 10, 0, TAU); g.fill();
  [[0, 1], [256, -1]].forEach(([x, d]) => { g.fillStyle = "#e8483c"; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + d * 116, 0); g.quadraticCurveTo(x + d * 84, 130, x + d * 26, 190); g.lineTo(x, 200); g.fill(); g.fillStyle = "#fff3d8"; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(x + d * (14 + 30 * (i % 3)), 20 + 40 * Math.floor(i / 3), 6, 0, TAU); g.fill(); } });
});
const windowM = new THREE.MeshBasicMaterial({ map: windowT, color: new THREE.Color(1.25, 1.15, 1.0) });
const SH = { c: [0, 0.55, -0.17] as V3, R: 0.30, b: 0.10, w: 0.655, a0: -0.75 };
const shellAt = (q: number): { p: V3; R: number; rho: number } => { const R = SH.R * Math.exp(-SH.b * q), a = SH.a0 + q; return { p: [0.035 * Math.min(1, q / 8), SH.c[1] + R * Math.sin(a), SH.c[2] + R * Math.cos(a)], R, rho: R * SH.w }; };
const shellG = (() => { const n = 64, Q = TAU * 2.35, pts: V3[] = []; for (let i = 0; i <= n; i++) pts.push(shellAt((i / n) * Q).p); const g = sweep(pts, (k) => shellAt(k * Q).rho * (1 + 0.16 * Math.exp(-k * 40)) * (1 - 0.55 * smooth((k - 0.8) / 0.2)), 130, 30, false, [0, Math.sin(SH.a0), Math.cos(SH.a0)]); g.scale(1.12, 1, 1); return g; })();
const shellTrim = (() => {
  const parts: Part[] = [], side = (q: number, d: number): V3 => { const e = shellAt(q); return [d * e.rho * 1.115 + e.p[0], e.p[1], e.p[2]]; };
  for (const d of [-1, 1]) {
    parts.push({ g: new THREE.TorusGeometry(0.083, 0.017, 10, 32), c: "#ffc23d", p: add(side(2.15, d), [d * 0.004, 0, 0]), r: [0, (d * Math.PI) / 2, 0] });
    parts.push({ g: new THREE.BoxGeometry(0.012, 0.166, 0.012), c: "#fff0cf", p: add(side(2.15, d), [d * 0.012, 0, 0]) }, { g: new THREE.BoxGeometry(0.012, 0.012, 0.166), c: "#fff0cf", p: add(side(2.15, d), [d * 0.012, 0, 0]) });
    // bunting strung along the roof
    const a: V3 = [d * 0.13, 0.86, 0.09], b: V3 = [d * 0.12, 0.84, -0.41], mid: V3 = [d * 0.325, 0.45, -0.17], cv = new THREE.QuadraticBezierCurve3(V(a), V(mid), V(b));
    parts.push({ g: sweep([a, cv.getPoint(0.25).toArray() as V3, cv.getPoint(0.5).toArray() as V3, cv.getPoint(0.75).toArray() as V3, b], 0.006, 18, 5), c: "#fff0cf" });
  }
  parts.push({ g: new THREE.CylinderGeometry(0.036, 0.042, 0.15, 18), c: "#6b7686", p: [0, 0.95, -0.325], r: [-0.3, 0, 0] }, { g: new THREE.CylinderGeometry(0.058, 0.058, 0.018, 18), c: "#8c98aa", p: [0, 0.905, -0.312], r: [-0.3, 0, 0] }, { g: new THREE.ConeGeometry(0.07, 0.05, 20), c: "#e8483c", p: [0, 1.05, -0.355], r: [-0.3, 0, 0] });
  return merge(parts);
})();
const trimM = skin("#ffffff", { vc: true, r: 0.4, gloss: 0.5, rim: 0.4 });
const smokeM = skin("#cfc6e6", { r: 1, rim: 0.5, fill: 0.25, opacity: 0.4 });
const frillG = (ph: number, go: number) => { const g = new THREE.BufferGeometry(), P: number[] = [], I: number[] = [], n = 72; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, z = -0.07 + 0.78 * Math.sin(a), wx = 0.215 * Math.pow(Math.abs(Math.cos(a)), 0.8) * Math.sign(Math.cos(a)) * (z < -0.07 ? lerp(1, 0.55, (-0.07 - z) / 0.78) : 1), w = Math.sin(z * 22 - ph); for (const [k, y] of [[0.7, 0.075], [0.98, 0.05 + 0.012 * w * go], [1.14 + 0.05 * w * (0.35 + go), 0.022 + 0.014 * Math.max(0, w) * (0.3 + go)], [1.08, 0.002], [0.5, 0.001]] as N2[]) P.push(wx * k, y, -0.07 + (z + 0.07) * (1 + (k - 1) * 0.35)); if (i < n) for (let j = 0; j < 4; j++) { const q = i * 5 + j; I.push(q, q + 5, q + 1, q + 1, q + 5, q + 6); } } g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };

/** `stalks` = how far each eye is out (1 normal, 0 gone, 1.3 stretched); `hide` 0..1 pulls him into his caravan; `go` = glide amount */
export const Snail: React.FC<BugP & { go?: number; phase?: number; stalks?: N2; hide?: number; fear?: number }> = ({ t, at, ry = 0, go = 0, phase, stalks = [1, 1], look, hide = 0, joy = 0, s = SNAIL_S, rz = 0, rx = 0, squash, blink = 0, open, drag = 0, fear = 0 }) => {
  const ph = phase ?? t * 12, G = clamp01(go), J = clamp01(joy), Hd = clamp01(hide / 0.8), gone = k01(hide, 0.82, 1), F = clamp01(fear), lk = useLook(t, look, 31), br = Math.sin(t * 2.9), surge = G * Math.sin(ph) * 0.02, sq = squash ?? 1 + 0.01 * br + G * 0.02 * Math.sin(ph) - 0.05 * ring(1 - Hd, 2, 2);
  const inn: V3 = [0, 0.19, 0.13], hd = lerpV([0, 0.455 + 0.02 * br + 0.05 * J * Math.abs(Math.sin(t * 8)), 0.66 + surge - 0.03 * F], [0, 0.215 + 0.03 * gone, 0.30 - 0.36 * gone], smooth(Hd)), hk = (1 - 0.22 * Hd) * (1 - 0.6 * gone), op = open ?? Math.max(0.8 * J, 0.4 * F);
  const neck: V3[] = [lerpV([0, 0.035, -0.80 + surge], [0, 0.05, -0.5], Hd), lerpV([0, 0.085, -0.54 + surge * 0.6], [0, 0.08, -0.42], Hd), [0, 0.12, -0.2], [0, 0.13, 0.12], lerpV([0, 0.17, 0.42 + surge], [0, 0.15, 0.16], Hd), lerpV([0, 0.31, 0.605 + surge], inn, Hd), hd];
  const bodyG = useMemo(() => sweep(neck, (k) => spl([0, 0.12, 0.3, 0.5, 0.68, 0.84, 1], [0.03, 0.07, 0.15, 0.17, 0.155, 0.125, 0.125])(k), 44, 18),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [neck.map((p) => p.map((q) => q.toFixed(4)).join()).join()]);
  const fr = useMemo(() => frillG(ph, G), [ph, G]);
  useEffect(() => () => bodyG.dispose(), [bodyG]);
  useEffect(() => () => fr.dispose(), [fr]);
  const eyeAt = (d: number, x: number): V3 => { const e = clamp01(x) * (1 - 0.72 * Hd) * (1 - gone), o = Math.max(0, x - 1), sw = 0.03 * wobble(t, 1.1, 40 + d) + drag * 0.1 + 0.05 * J * Math.sin(t * 8 + d); return [hd[0] + d * (0.085 + 0.075 * e) + sw * e, hd[1] + 0.07 + (0.33 + 0.5 * o) * e + 0.02 * J * Math.sin(t * 16 + d), hd[2] + 0.03 + 0.05 * e - 0.08 * F * e]; };
  const proj = egg(0.175, 0.145, 0.165);
  return (
    <group position={at} rotation={[rx, ry, rz, "YXZ"]} scale={[s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq)]}>
      <mesh geometry={fr} material={frillM} scale={[1, 1, lerp(1, 0.62, Hd)]} castShadow receiveShadow />
      <mesh geometry={bodyG} material={snailM} castShadow receiveShadow />
      {/* the caravan */}
      <group position={[0, -0.05 * Hd + 0.008 * Math.sin(ph - 0.8) * G + 0.004 * br, 0]} rotation={[0.03 * Math.sin(ph - 1.1) * G, 0, 0.025 * wobble(t, 0.7, 2) + 0.05 * J * Math.sin(t * 8 - 0.7)]}>
        <M g={shellG} m={shellM} rs />
        <M g={shellTrim} m={trimM} />
        {[-1, 1].map((d) => { const e = shellAt(2.15); return <mesh key={d} material={windowM} position={[d * e.rho * 1.115 + d * 0.004, e.p[1], e.p[2]]} rotation={[0, (d * Math.PI) / 2, 0]}><circleGeometry args={[0.082, 32]} /></mesh>; })}
        {[-1, 1].map((d) => [0, 1, 2, 3, 4, 5].map((i) => { const u = (i + 0.7) / 6.4, a: V3 = [d * 0.13, 0.86, 0.09], b: V3 = [d * 0.12, 0.84, -0.41], c: V3 = [d * 0.325, 0.45, -0.17], q = [0, 1, 2].map((n) => (1 - u) ** 2 * a[n] + 2 * u * (1 - u) * c[n] + u * u * b[n]) as V3; return <mesh key={`${d}${i}`} geometry={FLAG} material={flagM[i % 5]} position={q} rotation={[0.25 * Math.sin(t * 5 + i) * (0.3 + G), (d * Math.PI) / 2, 0]} castShadow />; }))}
        {[0, 1, 2].map((i) => { const u = (t * 0.42 + i / 3) % 1; return <mesh key={i} geometry={DOT} material={smokeM} position={[0.05 * Math.sin(u * 7 + i) + drag * 0.2 * u, 1.09 + 0.34 * u, -0.37 - 0.12 * u * (1 + 2 * G)]} scale={0.02 + 0.075 * Math.sin(Math.PI * Math.min(1, u * 1.02)) * (0.5 + 0.5 * u)} />; })}
      </group>
      {/* face */}
      <group position={hd} rotation={[-0.08 * J + 0.1 * Hd, 0, 0.05 * wobble(t, 0.8, 21)]} scale={hk}>
        <M g={BALL} m={snailHeadM} s={[0.175, 0.145, 0.165]} rs />
        <Mouth proj={proj} y={-0.03} w={lerp(0.085, 0.12, J)} h={0.1} open={op} smile={lerp(lerp(0.75, -0.7, F), 1, J)} round={F * 0.5} teeth={0} lip={snailLip} lipR={0.0085} wob={F * 0.5} />
        {[-1, 1].map((d) => <group key={d}><Sweep pts={[[d * 0.09, -0.075, 0.12], [d * 0.13, -0.11, 0.18], [d * 0.15 + 0.01 * Math.sin(t * 7 + d), -0.13 + 0.012 * Math.sin(t * 9 + d), 0.235]]} r={[0.022, 0.018]} m={snailLid} seg={8} n={8} /></group>)}
      </group>
      {[-1, 1].map((d, i) => {
        const e = eyeAt(d, stalks[i]), ek = lerp(0.35, 1, clamp01(stalks[i])) * (1 - 0.18 * Hd) * (1 - 0.6 * gone), root: V3 = [hd[0] + d * 0.075, hd[1] + 0.05, hd[2] + 0.02];
        return (
          <group key={d}>
            <Sweep pts={[root, [lerp(root[0], e[0], 0.45) - d * 0.012, lerp(root[1], e[1], 0.5), lerp(root[2], e[2], 0.4) - 0.015], add(e, [0, -0.03, -0.02])]} r={[0.05, 0.034]} m={snailLid} seg={14} n={10} />
            <group position={e} scale={ek}>
              <Eye side={d} at={[0, 0.03, 0]} r={0.112} look={lk} blink={Math.max(blink, autoBlink(t, 15), gone)} squint={J * 0.55} sad={F * 0.8 + 0.12} wide={F * 0.8} lidOpen={0.8 + 0.2 * F} pup={1 - 0.3 * F + 0.1 * J} ir={0.68} lid={snailLid} iris={["#a3531a", "#ffc14d"]} tall={1.08} yaw={0.06} />
              <Brow side={d} at={[0, 0.165, 0.065]} w={0.125} m={snailBrow} up={0.3 * F + 0.4 * J} worry={F + 0.25} thick={0.13} yaw={0.1} />
            </group>
          </group>
        );
      })}
    </group>
  );
};
const FLAG = (() => { const s = new THREE.Shape(); s.moveTo(-0.032, 0); s.lineTo(0.032, 0); s.lineTo(0, -0.075); s.closePath(); return new THREE.ShapeGeometry(s); })();
const flagM = ["#ffc23d", "#3f7fd6", "#f0dfbd", "#e87fa6", "#5aa84f"].map((c) => skin(c, { side: THREE.DoubleSide, r: 0.7, rim: 0.2 }));

/* ================================================================== APPLE */
const appleM = skin("#ffffff", { r: 0.25, coat: 1.1, rim: 0.45, paint: `{ float a = atan(vO.z,vO.x); float n = .5+.5*sin(a*3.+1.); float st = .5+.5*sin(a*46.+3.*sin(a*7.)); vec3 red = ${lin("#d4121f")}, yel = ${lin("#ffc04a")}; float k = smoothstep(.15,1.05,vO.y*.7+.35*n)*.8; diffuseColor.rgb = mix(red*(.8+.25*st),yel,k*(.55+.45*st)); }` });
const APPLE = (() => { const p: THREE.Vector2[] = [], q = spl([0, 0.08, 0.2, 0.45, 0.7, 0.88, 0.97, 1], [0.0, 0.42, 0.72, 0.97, 0.98, 0.72, 0.36, 0]), y = spl([0, 0.08, 0.2, 0.45, 0.7, 0.88, 0.97, 1], [-0.72, -0.86, -0.72, -0.12, 0.5, 0.82, 0.76, 0.56]); for (let i = 0; i <= 20; i++) p.push(new THREE.Vector2(Math.max(0.001, q(i / 20)), y(i / 20))); return new THREE.LatheGeometry(p, 30); })();
const APPLE_TOP = merge([{ g: sweep([[0, 0.55, 0], [0.02, 0.85, 0], [0.12, 1.15, 0.02]], [0.05, 0.065], 8, 7), c: "#5a3a1e" }, { g: DOT, c: "#5fae3c", p: [0.36, 1.02, 0.03], s: [0.32, 0.035, 0.15], r: [0.2, 0.2, 0.35] }]);
export const vcM = skin("#ffffff", { vc: true, r: 0.5, rim: 0.35, gloss: 0.3 });
/** `s` = radius in metres */
export const Apple: React.FC<{ at: V3; rot?: V3; s?: number }> = ({ at, rot = [0, 0, 0], s = 0.055 }) => <group position={at} rotation={rot} scale={s}><mesh geometry={APPLE} material={appleM} castShadow receiveShadow /><mesh geometry={APPLE_TOP} material={vcM} castShadow /></group>;

/* ================================================================== THE OLD PEAR */
const PY0 = 0.19, PH = 0.92;
const prN = spl([0, 0.03, 0.12, 0.27, 0.42, 0.56, 0.68, 0.8, 0.9, 0.96, 1], [0.02, 0.17, 0.30, 0.362, 0.340, 0.272, 0.226, 0.213, 0.180, 0.12, 0.02]);
const pr = (y: number) => prN((y - PY0) / PH);
const pearT = canvas(512, 512, (g) => {
  const r = g.createLinearGradient(0, 0, 0, 512); r.addColorStop(0, "#e9c659"); r.addColorStop(0.45, "#d6c653"); r.addColorStop(1, "#a9b842"); g.fillStyle = r; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1500; i++) { const x = 512 * hash(i), y = 512 * hash(i * 3 + 1), k = hash(i * 7); g.fillStyle = k > 0.75 ? "rgba(120,74,26,0.55)" : "rgba(150,112,40,0.35)"; g.beginPath(); g.ellipse(x, y, 0.7 + 1.7 * k, 1 + 2 * k, 0, 0, TAU); g.fill(); }
});
pearT.repeat.set(2, 1);
const pearM = skin("#ffffff", { map: pearT, bump: grainT, bumpK: 0.7, r: 0.46, coat: 0.4, rim: 0.5, sheen: "#ffe2a0", paint: `{ vec2 p = vec2(abs(vO.x),vO.y); float zz = step(0.,vO.z);
  diffuseColor.rgb = mix(diffuseColor.rgb,${lin("#f0795a")},zz*.62*(1.-smoothstep(0.,1.,length((p-vec2(.150,.800))/vec2(.055,.040)))));
  diffuseColor.rgb = mix(diffuseColor.rgb,${lin("#c98a3a")},.35*smoothstep(.45,.2,vO.y)); }` });
const PEAR = (() => { const p: THREE.Vector2[] = []; for (let i = 0; i <= 44; i++) p.push(new THREE.Vector2(Math.max(0.001, prN(i / 44)), PY0 + (i / 44) * PH)); return new THREE.LatheGeometry(p, 56); })();
const pearLid = skin("#cdb545", { r: 0.5, rim: 0.2 }), pearLip = skin("#a4552e", { r: 0.5, rim: 0.1 }), silver = skin("#d9d4dc", { r: 0.75, rim: 0.5, sheen: "#ffffff" }), wrinkM = skin("#9c8430", { r: 0.7, rim: 0 });
const goldM = skin("#ffcf5e", { r: 0.28, metal: 0.35, gloss: 1.3, rim: 0.4 });
const shawlM = skin("#a783d6", { r: 0.92, bump: knitT, bumpK: 5, sheen: "#e6d0ff", rim: 0.45, side: THREE.DoubleSide });
const SHAWL = (() => {
  // a triangular knitted shawl: high at the back of the neck, meeting under the brooch, points hanging at the front and back
  const nu = 72, nv = 14, P: number[] = [], U: number[] = [], I: number[] = [];
  for (let i = 0; i <= nu; i++) { const a = (i / nu) * TAU, fr = Math.cos(a), top = 0.655 + 0.045 * (0.5 - 0.5 * fr), bot = 0.485 - 0.085 * Math.pow(Math.abs(fr), 5) + 0.02 * Math.abs(Math.sin(a)) + 0.006 * Math.sin(a * 24); for (let j = 0; j <= nv; j++) { const v = j / nv, y = lerp(top, bot, v), r = pr(y) * (1 + 0.02) + 0.012 + 0.05 * v * v + 0.008 * v * Math.sin(a * 9 + 1); P.push(Math.sin(a) * r, y, Math.cos(a) * r); U.push(a * 1.9, v * 1.5); if (i < nu && j < nv) { const q = i * (nv + 1) + j; I.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
})();
const FRINGE = merge(Array.from({ length: 60 }).map((_, i) => { const a = (i / 60) * TAU, fr = Math.cos(a), y = 0.485 - 0.085 * Math.pow(Math.abs(fr), 5) + 0.02 * Math.abs(Math.sin(a)), r = pr(y) * 1.02 + 0.06; return { g: new THREE.CapsuleGeometry(0.0085, 0.036, 2, 6), c: "#cdb2ef", p: [Math.sin(a) * r, y - 0.022, Math.cos(a) * r] as V3, r: [0, 0, 0] as V3 }; }));
const wool = skin("#ffffff", { vc: true, r: 0.95, sheen: "#e6d0ff", rim: 0.4 });
const pearBits = merge([
  // little round shades of silver hair, a bun, the hat
  ...([] as Part[]).concat(...[-1, 1].map((d): Part[] => [{ g: MID, c: "#d9d4dc", p: [d * 0.165, 0.985, 0.045] as V3, s: [0.052, 0.06, 0.07] as V3 }, { g: MID, c: "#cfc9d4", p: [d * 0.185, 0.925, -0.005] as V3, s: [0.04, 0.05, 0.055] as V3 }, { g: MID, c: "#e3dfe6", p: [d * 0.1, 1.018, 0.125] as V3, s: [0.055, 0.035, 0.045] as V3 }])),
  { g: MID, c: "#d9d4dc", p: [0, 0.99, -0.19], s: [0.08, 0.075, 0.07] },
] as Part[]);
const HATG = (() => { const p = [[0.001, 0.2], [0.06, 0.198], [0.112, 0.18], [0.14, 0.13], [0.147, 0.06], [0.15, 0.02], [0.17, 0.004], [0.22, -0.012], [0.255, -0.004], [0.262, 0.006], [0.25, 0.012], [0.2, 0.004]].map((q) => new THREE.Vector2(q[0], q[1])); return new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(26).map((q) => new THREE.Vector2(Math.max(0.001, q.x), q.y)), 48); })();
const feltM = skin("#5b2f7d", { r: 0.95, sheen: "#d9a6ff", rim: 0.45, bump: grainT, bumpK: 1.4, side: THREE.DoubleSide });
const HATB = merge([{ g: new THREE.CylinderGeometry(0.1505, 0.1535, 0.036, 44, 1, true), c: "#f3d9a4", p: [0, 0.042, 0] }, { g: MID, c: "#f3d9a4", p: [-0.135, 0.045, 0.075], s: [0.02, 0.026, 0.026] }, { g: MID, c: "#f3d9a4", p: [-0.155, 0.075, 0.05], s: [0.02, 0.042, 0.03], r: [0.5, 0, 0.3] }, { g: MID, c: "#f3d9a4", p: [-0.14, 0.025, 0.105], s: [0.02, 0.036, 0.03], r: [-0.5, 0, 0.3] }]);
const cherryM = skin("#c8102e", { r: 0.12, coat: 1.8, rim: 0.5 });
const HATC = merge([{ g: sweep([[0, 0, 0], [0.004, 0.04, 0], [0.03, 0.085, 0.005]], [0.004, 0.006], 8, 6), c: "#6f9a3a" }, { g: MID, c: "#5fae3c", p: [0.055, 0.078, 0.01], s: [0.036, 0.005, 0.017], r: [0.3, 0.3, 0.1] }]);
const GLASSES = merge([...[-1, 1].map((d) => ({ g: new THREE.TorusGeometry(0.081, 0.0062, 8, 40), c: "#ffffff", p: [d * 0.0935, 0.895, 0.209] as V3, r: [-0.1, d * 0.2, 0] as V3 })), { g: sweep([[-0.022, 0.905, 0.232], [0, 0.917, 0.238], [0.022, 0.905, 0.232]], 0.0065, 8, 6), c: "#ffffff" }, ...[-1, 1].map((d) => ({ g: sweep([[d * 0.163, 0.905, 0.2], [d * 0.205, 0.915, 0.1], [d * 0.21, 0.91, 0.0]], 0.005, 8, 5), c: "#ffffff" }))]);
const HANDBAG = merge([{ g: new THREE.CapsuleGeometry(0.052, 0.085, 4, 16), c: "#8c2440", r: [0, 0, Math.PI / 2], s: [1, 1, 0.62] }, { g: new THREE.CapsuleGeometry(0.045, 0.1, 4, 16), c: "#741b34", p: [0, -0.03, 0], r: [0, 0, Math.PI / 2], s: [1, 1, 0.74] }, { g: new THREE.CylinderGeometry(0.0055, 0.0055, 0.17, 8), c: "#ffcf5e", p: [0, 0.052, 0], r: [0, 0, Math.PI / 2] }, { g: MID, c: "#ffcf5e", p: [-0.009, 0.066, 0], s: 0.012 }, { g: MID, c: "#ffcf5e", p: [0.01, 0.066, 0], s: 0.012 }, { g: sweep([[-0.06, 0.05, 0], [-0.045, 0.13, 0], [0, 0.155, 0], [0.045, 0.13, 0], [0.06, 0.05, 0]], 0.0075, 20, 7), c: "#5e1429" }]);
const leather = skin("#ffffff", { vc: true, r: 0.35, coat: 0.8, rim: 0.4 });
const OLDSHOE = merge([{ g: MID, c: "#6b3f2a", s: [0.058, 0.042, 0.095], p: [0, 0.04, 0.025] }, { g: MID, c: "#3a2018", s: [0.062, 0.018, 0.1], p: [0, 0.014, 0.025] }, { g: MID, c: "#ffcf5e", s: [0.022, 0.016, 0.012], p: [0, 0.07, 0.085] }, { g: CYL, c: "#6b3f2a", s: [0.036, 0.05, 0.036], p: [0, 0.06, -0.02] }]);
const kraftUni = { uS: { value: 0 } };
const kraftM = skin("#d2a468", { r: 0.92, rim: 0.3, bump: grainT, bumpK: 1.5, side: THREE.DoubleSide, uni: kraftUni, head: "uniform float uS;", paint: `{ vec2 q = vec2(vO.x-.015, vO.y+.115); float a = atan(q.y,q.x), z = abs(fract(a*2.4)-.5)*2.; float R = length(q*vec2(1.,.8)), T = uS*(.040+.030*z);
  if (vO.z>.0 && R<T) discard; diffuseColor.rgb *= 1.-.5*(vO.z>0. && uS>.0 ? 1.-smoothstep(T,T+.012,R) : 0.); diffuseColor.rgb *= gl_FrontFacing ? 1. : .5; }` });
const PAPERBAG = (() => { // crumpled paper bag, open and pinked along the top
  const nu = 60, nv = 14, P: number[] = [], U: number[] = [], I: number[] = [];
  for (let i = 0; i <= nu; i++) { const a = (i / nu) * TAU, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.pow(Math.pow(Math.abs(c), 7) + Math.pow(Math.abs(s), 7), 1 / 7); for (let j = 0; j <= nv + 1; j++) { const bottom = j === 0, v = Math.max(0, (j - 1) / nv), w = (0.93 + 0.1 * v) * (bottom ? 0 : 1), cr = bottom ? 0 : 0.0065 * Math.sin(a * 5 + v * 9) * Math.sin(v * 12 + a * 3) + 0.004 * Math.sin(a * 11 + v * 17); P.push(c * k * (0.105 * w + cr), -0.15 + v * 0.27 + (j > nv ? (i % 2 ? 0.012 : 0) : 0), s * k * (0.075 * w + cr)); U.push((i / nu) * 3, v); if (i < nu && j < nv + 1) { const q = i * (nv + 2) + j; I.push(q, q + 1, q + nv + 2, q + 1, q + nv + 3, q + nv + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
})();
const GROCERY = merge([
  { g: sweep([[0.045, -0.02, -0.02], [0.062, 0.14, -0.03], [0.07, 0.285, -0.045]], [0.029, 0.026, 0.006], 14, 14), c: "#dc9a48" },
  ...[0, 1, 2, 3].map((i): Part => ({ g: DOT, c: "#f6d9a0", p: [0.058 + i * 0.004, 0.13 + i * 0.04, -0.004 - i * 0.005], s: [0.023, 0.0065, 0.006], r: [0, 0, 0.55] })),
  ...[0, 1, 2].map((i): Part => ({ g: sweep([[-0.02 + i * 0.012, 0.0, -0.03], [-0.025 + i * 0.012, 0.11, -0.035], [-0.045 + i * 0.027, 0.175 + 0.02 * (i % 2), -0.03]], [0.013, 0.007], 10, 7), c: "#9fd46a" })),
  ...[0, 1, 2, 3, 4, 5, 6].map((i): Part => ({ g: DOT, c: i % 2 ? "#4f9a3c" : "#6fb84a", p: [-0.045 + (i % 3) * 0.027 + 0.012 * Math.sin(i * 2), 0.165 + 0.016 * (i % 4), -0.03 + 0.012 * Math.cos(i * 3)], s: [0.024, 0.017, 0.012], r: [0.3 * i, 0, 0.7 * i] })),
]);
const FLAP = (() => { const s = new THREE.Shape(); s.moveTo(-0.032, 0); s.lineTo(0.032, 0.004); s.lineTo(0.006, 0.062); s.closePath(); const g = new THREE.ShapeGeometry(s, 1); return g; })();
const flapM = skin("#b98849", { r: 0.95, side: THREE.DoubleSide, rim: 0.3 });
/** where an apple that fell out of the bag is, `a` seconds after the tear. Local to the pear */
const spill = (a: number, i: number, from: V3): { p: V3; r: V3 } => {
  const T0 = i * 0.07, u = Math.max(0, a - T0), R = 0.055, vx = -0.35 + 0.95 * hash(i * 3.1), vz = 0.55 + 0.7 * hash(i * 5.3), h = from[1] - 0.19 - R, g = 7.5, T = Math.sqrt((2 * h) / g), x = u < T ? u : T + (1 - Math.exp(-(u - T) * 1.7)) / 1.7, b = u - T, v1 = 0.36 * g * T, T1 = (2 * v1) / g, v2 = 0.3 * v1, T2 = (2 * v2) / g;
  const y = u < T ? h - 0.5 * g * u * u : b < T1 ? v1 * b - 0.5 * g * b * b : b < T1 + T2 ? v2 * (b - T1) - 0.5 * g * (b - T1) ** 2 : 0;
  return { p: [from[0] + vx * x, R * 0.86 + y, from[2] + 0.03 + vz * x], r: [(vz * x) / R, i, (-vx * x) / R] };
};
export type Arms = { l?: V3; r?: V3 };
/** `split`: seconds since the bag tore; -0.7..0 = the paper strains and creaks; undefined = whole. `arms`: hand targets in her own space (toLocal).
 *  `bend` 0..1 stoops right over; `kneel` 0..1 = on her knees; `hold` = anything in her +x glove (then pass bag={0}). `worry` 0..1 */
export const Pear: React.FC<{ t: number; at: V3; ry?: number; bend?: number; arms?: Arms; look?: N2; open?: number; blink?: number; bag?: number; split?: number; joy?: number; hold?: React.ReactNode; kneel?: number; worry?: number; walk?: number; phase?: number; hop?: number; purse?: number; scale?: number }> = ({ t, at, ry = 0, bend = 0, arms, look, open, blink = 0, bag = 1, split, joy = 0, hold, kneel = 0, worry = 0, walk = 0, phase, hop = 0, purse = 1, scale = 1 }) => {
  const J = clamp01(joy), W = clamp01(worry), kn = clamp01(kneel), wk = clamp01(walk), ph = phase ?? t * 9, lk = useLook(t, look, 47), br = Math.sin(t * 2.3), lean = 0.09 + bend * 1.0 - 0.1 * J, bob = wk * 0.012 * Math.sin(ph * 2) + J * 0.022 * Math.abs(Math.sin(t * 9)) + hop, hipY = 0.36 - 0.17 * kn + bob;
  const sway = 0.03 * wobble(t, 0.6, 3) + wk * 0.05 * Math.sin(ph) + J * 0.05 * Math.sin(t * 9), op = open ?? Math.max(0.7 * J, 0.3 * W), torn = split !== undefined && split >= 0, strain = split !== undefined && split < 0 ? k01(split, -0.7, 0) : 0;
  const E = new THREE.Euler(lean, 0, sway), on = (p: V3): V3 => { const q = new THREE.Vector3(p[0], p[1] - 0.36, p[2]).applyEuler(E); return [q.x, q.y + hipY, q.z]; };
  const jig = 0.012 * Math.sin(t * 9) * J;
  const hl: V3 = arms?.l ?? lerpV(on([-0.37, 0.53 + 0.008 * br, 0.21]), on([-0.40, 0.86 + jig, 0.16]), J), hr: V3 = arms?.r ?? (bag > 0.3 ? lerpV(on([0.36, 0.40 + 0.006 * br, 0.37]), on([0.3, 0.5, 0.28]), J) : lerpV(on([0.33, 0.5, 0.2]), on([0.40, 0.88 - jig, 0.16]), J));
  const bagAt: V3 = add(hr, [-0.075, 0.115 + 0.008 * strain * Math.sin(t * 60), 0.0]), proj = (x: number, y: number) => Math.sqrt(Math.max(0.0004, pr(y) ** 2 - x * x));
  kraftUni.uS.value = torn ? 0.25 + 0.75 * clamp01(spring01(split ?? 0, 3.2, 0.5)) : strain * 0.25;
  const purseAt = lerpV(on([-0.225, 0.56, 0.04]), hl, 0.72);
  return (
    <group position={at} rotation={[0, ry, 0]} scale={scale}>
      {[-1, 1].map((d) => { const a = ph + (d > 0 ? 0 : Math.PI), lift = wk * Math.max(0, Math.cos(a)) * 0.05, foot: V3 = lerpV([d * 0.115, lift, 0.04 + wk * 0.09 * Math.sin(a)], [d * 0.13, 0.03, -0.27], kn), hip: V3 = [d * 0.11, hipY - 0.1, 0.0]; const kne: V3 = lerpV([d * 0.12, lerp(hip[1], 0.08, 0.5) + lift * 0.5, 0.03 + 0.04 * wk * Math.sin(a)], [d * 0.13, 0.05, 0.06], kn); return <group key={d}><Sweep pts={[hip, kne, add(foot, [0, 0.08, -0.02])]} r={[0.042, 0.03]} m={stockM} seg={12} n={9} /><M g={OLDSHOE} m={leather} p={foot} r={[kn * 1.3, d * 0.16, 0]} /></group>; })}
      <group position={[0, hipY, 0]} rotation={[lean, 0, sway]}><group position={[0, -0.36, 0]} scale={[1 - 0.006 * br, 1 + 0.008 * br, 1 - 0.006 * br]}>
        <M g={PEAR} m={pearM} rs /><M g={SHAWL} m={shawlM} rs /><M g={FRINGE} m={wool} sh={false} />
        <M g={MID} m={goldM} p={[0, 0.632, pr(0.632) + 0.018]} s={[0.026, 0.03, 0.012]} r={[-0.25, 0, 0]} /><M g={MID} m={cherryM} p={[0, 0.633, pr(0.632) + 0.026]} s={[0.016, 0.019, 0.011]} r={[-0.25, 0, 0]} />
        <M g={pearBits} m={silverV} /><M g={GLASSES} m={goldM} />
        {[-1, 1].map((d) => <Eye key={d} side={d} at={[d * 0.09, 0.893, 0.150]} r={0.066} yaw={0.26} look={lk} blink={Math.max(blink, autoBlink(t, 19))} squint={0.12 + 0.5 * J} sad={0.36 + 0.4 * W} wide={W * 0.6} lidOpen={0.86} pup={1 - 0.15 * W} ir={0.66} lid={pearLid} iris={["#2c5f96", "#8fd0f5"]} lash={0.55} />)}
        {[-1, 1].map((d) => <Brow key={d} side={d} at={[d * 0.092, 0.982, 0.2]} w={0.085} m={silver} up={0.25 * W + 0.45 * J} worry={0.5 + 0.8 * W} thick={0.17} yaw={0.4} arch={0.24} />)}
        {/* laughter lines and a soft button nose */}
        {[-1, 1].map((d) => <group key={d}>{[0, 1].map((i) => <Sweep key={i} pts={[[d * 0.176, 0.872 - i * 0.016, proj(0.176, 0.872) + 0.001], [d * 0.186, 0.866 - i * 0.02, proj(0.186, 0.866) + 0.002], [d * 0.196, 0.853 - i * 0.026, proj(0.196, 0.853) + 0.001]]} r={[0.0022, 0.0012, 0.001]} m={wrinkM} seg={8} n={5} shadow={false} />)}<Sweep pts={[[d * 0.06, 0.815, proj(0.06, 0.815)], [d * 0.088, 0.782, proj(0.088, 0.782) + 0.001], [d * 0.092, 0.746, proj(0.092, 0.746)]]} r={[0.002, 0.0015, 0.0015]} m={wrinkM} seg={10} n={5} shadow={false} /></group>)}
        <M g={MID} m={pearLid} p={[0, 0.838, 0.232]} s={[0.031, 0.026, 0.026]} sh={false} />
        <Mouth proj={proj} y={0.762} w={lerp(0.052, 0.075, J)} h={0.075} open={op} smile={lerp(lerp(0.75, -0.6, W), 1, J)} round={W * 0.6} teeth={1} lip={pearLip} lipR={0.0052} wob={W * 0.3} />
        <group position={[0, 1.045, -0.012]} rotation={[-0.13, 0, 0.1 + 0.02 * Math.sin(t * 9 - 0.8) * J]}><M g={HATG} m={feltM} rs /><M g={HATB} m={wool} /><group position={[0.105, 0.075, 0.12]} rotation={[0.25, 0, -0.3 - 0.1 * ring((t * 0.5) % 2, 3, 3)]}><M g={BALL} m={cherryM} s={0.036} /><M g={HATC} m={vcM} p={[0, 0.03, 0]} /></group></group>
      </group></group>
      <Arm a={on([-0.215, 0.57, 0.05])} b={hl} len={0.44} bow={[-1, -0.7, -0.2]} r={[0.036, 0.029]} m={sleeveM} mitt={gloveM} mr={0.052} side={-1} />
      <Arm a={on([0.215, 0.57, 0.05])} b={hr} len={0.44} bow={[1, -0.7, -0.2]} r={[0.036, 0.029]} m={sleeveM} mitt={gloveM} mr={0.052} side={1} />
      {purse > 0.01 && <group position={purseAt} rotation={[0.08 * wobble(t, 1.4, 6), 0.35, 0.14 * wobble(t, 1.2, 8) + 0.12 * wk * Math.sin(ph) + 0.12 * J * Math.sin(t * 9 - 1)]} scale={purse}><M g={HANDBAG} m={leather} p={[0, -0.145, 0]} s={1.12} rs /></group>}
      {hold && <group position={hr}>{hold}</group>}
      {bag > 0.01 && <group position={bagAt} rotation={[0.06, -0.25, -0.05 + 0.02 * strain * Math.sin(t * 47)]} scale={bag * 1.3}>
        <group scale={[1 + 0.06 * strain - 0.07 * k01(split ?? -9, 0, 0.3), 1 + 0.02 * strain, 1 + 0.08 * strain - 0.12 * k01(split ?? -9, 0, 0.3)]}><M g={PAPERBAG} m={kraftM} rs /></group>
        <M g={GROCERY} m={vcM} p={[0, -0.05 * k01(split ?? -9, 0.02, 0.3), 0]} />
        {!torn && [[-0.045, 0.085, 0.02, 1], [0.04, 0.095, 0.01, 2], [0, 0.135, -0.01, 3], [0.01, 0.04, 0.03, 0]].map((q) => <Apple key={q[3]} at={[q[0], q[1], q[2]]} rot={[0.3 * q[3], q[3], 0.2]} s={0.052} />)}
        {torn && <><Apple at={[-0.045, 0.085 - 0.13 * k01(split ?? 0, 0.1, 0.35), 0.0]} rot={[0.3, 1, 0.2]} s={0.05} />{[-1, 0, 1].map((i) => <mesh key={i} geometry={FLAP} material={flapM} position={[0.015 + i * 0.045, -0.115 + (i ? 0.03 : -0.02), 0.083]} rotation={[0.9 + 0.5 * ring(split ?? 0, 5, 5) + 0.15 * i, 0, i * 1.25 + (i ? Math.PI : Math.PI)]} scale={0.62} castShadow />)}</>}
      </group>}
      {torn && bag > 0.01 && [0, 1, 2, 3].map((i) => { const q = spill(split ?? 0, i, bagAt); return (split ?? 0) > i * 0.07 ? <Apple key={i} at={q.p} rot={q.r} s={0.052} /> : null; })}
    </group>
  );
};
const stockM = skin("#c99a78", { r: 0.8, rim: 0.3 }), sleeveM = skin("#8a63bd", { r: 0.92, bump: knitT, bumpK: 3, sheen: "#e6d0ff", rim: 0.4 }), silverV = skin("#ffffff", { vc: true, r: 0.75, sheen: "#ffffff", rim: 0.5 });
export const PEAR_HANDS: Arms = { l: [-0.37, 0.55, 0.25], r: [0.37, 0.48, 0.37] };

/* ================================================================== THE BALLOON AND THE KID */
const balloonM = skin("#ffffff", { r: 0.16, coat: 1.6, rim: 0.7, fill: 0.16, paint: `diffuseColor.rgb = mix(${lin("#a30716")},${lin("#f5142a")},smoothstep(-1.1,.7,vO.y));` });
const BALLOON = (() => { const p: THREE.Vector2[] = []; for (let i = 0; i <= 30; i++) { const a = (i / 30) * Math.PI, y = -Math.cos(a); p.push(new THREE.Vector2(Math.max(0.001, Math.sin(a) * (1 + 0.12 * y)), y < 0 ? y * 1.28 : y * 1.02)); } return new THREE.LatheGeometry(p, 40); })();
const stringM = skin("#f0e6cf", { r: 0.8, rim: 0.3, fill: 0.2 });
/** where the knot of a balloon floats when its string is held at `hand` */
export const balloonAt = (t: number, hand: V3, drag = 0): V3 => [hand[0] + 0.06 * wobble(t, 0.7, 12) + drag * 0.3, hand[1] + 0.56 + 0.02 * wobble(t, 0.9, 3), hand[2] + 0.05 * wobble(t, 0.6, 22) - 0.05];
/** `knot` = bottom of the balloon; the string runs to `hand` (if any) and on to `end` (on the ground, or round a foot). `s` = radius */
export const Balloon: React.FC<{ t: number; knot: V3; hand?: V3; end: V3; s?: number; taut?: number }> = ({ t, knot, hand, end, s = 0.155, taut = 0 }) => {
  const a = hand ?? end, q = (1 - taut) * 0.05, run = (u: V3, v: V3, k: number): V3[] => [1 / 3, 2 / 3].map((x) => add(lerpV(u, v, x), [q * wobble(t, 1.1, x * 9 + k), 0, q * wobble(t, 1, x * 5 + k + 3)]));
  const tilt = Math.max(-0.5, Math.min(0.5, (knot[0] - a[0]) * 0.8));
  return (
    <group>
      <group position={knot} rotation={[0.05 * wobble(t, 0.8, 5), 0, -tilt + 0.05 * wobble(t, 0.7, 2)]} scale={s}><mesh geometry={BALLOON} material={balloonM} position={[0, 1.32, 0]} castShadow /><mesh material={balloonM} position={[0, 0.02, 0]}><coneGeometry args={[0.13, 0.16, 14]} /></mesh></group>
      <Sweep pts={hand ? [knot, ...run(knot, hand, 1), hand, lerpV(hand, [end[0], hand[1] * 0.35, end[2]], 0.6), [lerp(hand[0], end[0], 0.75), end[1] + 0.05, lerp(hand[2], end[2], 0.75)], end] : [knot, ...run(knot, end, 1), end]} r={0.0035} m={stringM} seg={46} n={5} />
    </group>
  );
};
export const KID_H = 0.72;
/** her two hands over her head when `lift` = 1 */
export const KID_HANDS: V3 = [0, 0.74, 0.06];
const kidM = skin("#ffffff", { r: 0.2, coat: 1.2, rim: 0.55, paint: `{ vec2 p = vec2(abs(vO.x),vO.y); float zz = step(0.,vO.z); vec3 c = mix(${lin("#9c0f2a")},${lin("#e2203c")},smoothstep(-.7,.7,vO.y+.25*vO.z)); c = mix(c,${lin("#ff6f78")},.6*zz*(1.-smoothstep(0.,1.,length((p-vec2(.62,-.03))/vec2(.17,.13)))));
  for(int i=0;i<3;i++){ vec2 q = i==0?vec2(.54,.0):i==1?vec2(.63,.045):vec2(.68,-.045); c = mix(c,${lin("#8a0c22")},zz*.75*(1.-smoothstep(.016,.024,length(p-q)))); } diffuseColor.rgb = c; }` });
const kidLid = skin("#c5182f", { r: 0.35, rim: 0.2, gloss: 0.3 }), kidLip = skin("#7d0b20", { r: 0.5, rim: 0.1 }), kidBrow = skin("#4a0a14", { r: 0.6, rim: 0.2 }), stemM = skin("#6f9a3a", { r: 0.55, rim: 0.45, gloss: 0.2 }), wellyM = skin("#ffb91f", { r: 0.2, coat: 1.1, rim: 0.4 }), mittM = skin("#ffcf4d", { r: 0.95, sheen: "#fff0c0", rim: 0.35, bump: knitT, bumpK: 3 });
const denimM = skin("#ffffff", { r: 0.85, rim: 0.4, side: THREE.DoubleSide, paint: `{ float w = sin((vO.x+vO.y)*230.)*.5+.5; vec3 c = mix(${lin("#2c4f94")},${lin("#4573c2")},.45+.35*w); float e = abs(vO.y+.39); c = mix(c,${lin("#ffc23d")},(1.-smoothstep(.010,.016,abs(vO.y+.395)))*step(.45,fract(atan(vO.x,vO.z)*13.))); diffuseColor.rgb = c*(1.-.0*e); }` });
const DUNG = new THREE.SphereGeometry(1, 44, 18, 0, TAU, 1.92, Math.PI - 1.92);
const KIDBITS = merge([{ g: new THREE.TorusGeometry(0.943, 0.024, 8, 44).rotateX(Math.PI / 2), c: "#2c4f94", p: [0, -0.342, 0] }, { g: new THREE.BoxGeometry(0.42, 0.26, 0.03), c: "#3b66b2", p: [0, -0.60, 0.835], r: [0.64, 0, 0] }, { g: new THREE.BoxGeometry(0.44, 0.035, 0.036), c: "#ffc23d", p: [0, -0.505, 0.905], r: [0.64, 0, 0] }, ...[-1, 1].map((d) => ({ g: DOT, c: "#ffd66b", p: [d * 0.52, -0.405, 0.775] as V3, s: [0.055, 0.055, 0.055] as V3 }))]);
const WELLY = merge([{ g: MID, c: "#ffffff", s: [0.045, 0.036, 0.072], p: [0, 0.036, 0.018] }, { g: new THREE.CylinderGeometry(0.042, 0.036, 0.075, 20, 1, true), c: "#ffffff", p: [0, 0.075, -0.012] }, { g: new THREE.TorusGeometry(0.042, 0.007, 8, 24).rotateX(Math.PI / 2), c: "#ffffff", p: [0, 0.112, -0.012] }]);
const SOLE = merge([{ g: MID, c: "#d9482f", s: [0.049, 0.013, 0.077], p: [0, 0.011, 0.018] }]);
/** a cherry kid. `balloon` 0..1 = holding one in the +x mitten (string trails to the ground); `skip`, `crawl`, `walk` = gait amounts; `lift` = both arms up with something */
export const Kid: React.FC<{ t: number; at: V3; ry?: number; walk?: number; phase?: number; balloon?: number; look?: N2; open?: number; skip?: number; joy?: number; crawl?: number; lift?: number; hands?: Arms; blink?: number; worry?: number; hop?: number; drag?: number; hold?: React.ReactNode; scale?: number }> = ({ t, at, ry = 0, walk = 0, phase, balloon = 0, look, open, skip = 0, joy = 0, crawl = 0, lift = 0, hands, blink = 0, worry = 0, hop = 0, drag = 0, hold, scale = 1 }) => {
  const W = clamp01(walk), K = clamp01(skip), J = clamp01(joy), C = clamp01(crawl), L = clamp01(lift), Wo = clamp01(worry), ph = phase ?? t * 13, lk = useLook(t, look, 61), br = Math.sin(t * 3.3);
  const air = K * Math.abs(Math.sin(ph)) * 0.075 + J * (1 - L) * Math.abs(Math.sin(t * 9.5)) * 0.045 + hop, land = K * Math.pow(Math.abs(Math.cos(ph)), 6) + J * (1 - L) * Math.pow(Math.abs(Math.cos(t * 9.5)), 6) * 0.6, sq = 1 + 0.012 * br - 0.085 * land + 0.04 * K * Math.abs(Math.sin(ph)) - 0.05 * L * (1 - J);
  const cy = lerp(0.345, 0.23, C) + air + W * 0.012 * Math.sin(ph * 2), lean = C * 0.42 + W * 0.08 + K * 0.06, op = open ?? Math.max(0.85 * J, 0.45 * Wo, 0.5 * K), roll = 0.08 * K * Math.sin(ph) + 0.05 * W * Math.sin(ph) + 0.07 * C * Math.sin(ph) + 0.05 * J * Math.sin(t * 9.5), g = Math.max(W, K);
  const R = 0.198, E = new THREE.Euler(lean, 0, roll), on = (p: V3): V3 => { const q = V(p).applyEuler(E); return [q.x, q.y + cy, q.z]; }, proj = egg(1, 1, 1);
  const hand = (d: number): V3 => {
    const a = ph + (d > 0 ? Math.PI : 0), sw = Math.sin(a), rest: V3 = [d * 0.262, cy - 0.10 + 0.006 * br, 0.07], run: V3 = [d * 0.27, cy - 0.07 + 0.06 * Math.abs(sw), 0.04 + 0.16 * sw], glad: V3 = [d * (0.3 + 0.02 * Math.sin(t * 19)), cy + 0.26 + 0.03 * Math.sin(t * 19 + d), 0.06], cr: V3 = [d * 0.15, 0.045 + 0.05 * Math.max(0, Math.cos(a)), 0.2 + 0.07 * sw], up: V3 = [d * 0.115, cy + 0.36, 0.08], grip: V3 = [0.285, cy + 0.045, 0.13];
    let q = lerpV(lerpV(rest, run, g), glad, J); if (d > 0) q = lerpV(q, grip, balloon); q = lerpV(lerpV(q, cr, C), up, L); return (d < 0 ? hands?.l : hands?.r) ?? q;
  };
  const foot = (d: number): V3 => { const a = ph + (d > 0 ? 0 : Math.PI), up = Math.max(0, Math.cos(a)); return lerpV([d * 0.085, air * 0.9 * (1 - 0.4 * K) + g * 0.07 * up, g * 0.12 * Math.sin(a)], [d * 0.1, 0.035, -0.25 + 0.06 * Math.sin(a)], C); };
  const hr = hand(1), sg = drag * 0.09 + 0.012 * wobble(t, 1.3, 4) + 0.03 * K * Math.cos(ph) + 0.02 * J * Math.cos(t * 9.5), knot = balloonAt(t, hr, drag);
  return (
    <group position={at} rotation={[0, ry, 0]} scale={scale}>
      {[-1, 1].map((d) => { const b = foot(d), a = on([d * 0.075, -0.155, 0]), kick = g * Math.max(0, -Math.sin(ph + (d > 0 ? 0 : Math.PI))) * 0.9; return <group key={d}><Sweep pts={[a, elbow(a, add(b, [0, 0.08, -0.012]), lerp(0.17, 0.3, C), [d * 0.3, 0, 1]), add(b, [0, 0.08, -0.012])]} r={0.021} m={hoseM} seg={10} /><group position={b} rotation={[C * 1.25 + kick * 0.6, d * 0.14, 0]}><M g={WELLY} m={wellyM} /><M g={SOLE} m={vcM} /></group></group>; })}
      <group position={[0, cy, 0]} rotation={[lean, 0, roll]} scale={[R / Math.sqrt(sq), R * sq, R / Math.sqrt(sq)]}>
        <M g={BALL} m={kidM} rs />
        <M g={DUNG} m={denimM} s={1.022} rs /><M g={KIDBITS} m={vcM} s={1.022} />
        <M g={MID} m={kidLid} p={[0, 0.965, 0]} s={[0.17, 0.05, 0.17]} sh={false} />
        <Sweep pts={[[0, 0.96, 0], [0.04 + sg * 1.2, 1.3, -0.03], [0.16 + sg * 3.4, 1.62, -0.04], [0.36 + sg * 5, 1.84, -0.02]]} r={[0.045, 0.06]} m={stemM} seg={16} />
        <group position={[0.16 + sg * 3.4, 1.62, -0.04]} rotation={[0.15 * Math.sin(t * 6), 0.3, -0.5 - sg * 6]}><M g={LEAFG} m={leafM} s={1.9} p={[0.27, 0, 0]} /></group>
        <group rotation={[C * -0.32, 0, 0]}>
          {[-1, 1].map((d) => <Eye key={d} side={d} at={[d * 0.335, 0.235, 0.735]} r={0.30} yaw={0.36} look={lk} blink={Math.max(blink, autoBlink(t, 27))} squint={0.6 * J} sad={0.65 * Wo} wide={0.4 * Wo} pup={1 + 0.1 * J - 0.15 * Wo} ir={0.7} lid={kidLid} iris={["#5a2f12", "#d08a3a"]} lash={0.45} tall={1.18} />)}
          {[-1, 1].map((d) => <Brow key={d} side={d} at={[d * 0.34, 0.665, 0.80]} w={0.31} m={kidBrow} up={0.3 * Wo + 0.4 * J + 0.2} worry={Wo * 0.7 + 0.6} thick={0.15} yaw={0.42} />)}
          <Mouth proj={proj} y={-0.10} w={lerp(0.19, 0.3, Math.max(J, K * 0.6))} h={0.30} open={op * 0.82} smile={lerp(0.8, -0.75, Wo) * (1 - 0) + 0.2 * J} round={Wo * 0.3} teeth={3} lip={kidLip} lipR={0.026} />
        </group>
      </group>
      {[-1, 1].map((d) => <Arm key={d} a={on([d * 0.175, 0.02, 0.02])} b={hand(d)} len={lerp(0.3, 0.4, L)} bow={[d, -0.6 + 0.5 * L, -0.1]} r={0.019} m={hoseM} mitt={mittM} mr={0.043} side={d} />)}
      {balloon > 0.01 && <Balloon t={t} knot={knot} hand={hr} end={[hr[0] + 0.12, 0.006, hr[2] + 0.1]} s={0.155 * clamp01(balloon)} />}
      {hold && <group position={hr}>{hold}</group>}
    </group>
  );
};

/* ================================================================== THE RIDE MAN: a leek in a striped jacket */
const LEEK_FACE = 1.46;
const leekM = skin("#ffffff", { r: 0.42, coat: 0.35, rim: 0.45, sheen: "#f0ffd0", paint: `{ vec3 c = mix(${lin("#efe9d2")},${lin("#a9cf72")},smoothstep(1.52,1.85,vO.y)); float an = atan(vO.x,vO.z); c *= 1.-.07*smoothstep(.7,1.,sin(an*30.+vO.y*2.)); c = mix(c,${lin("#ff9a80")},.55*step(0.,vO.z)*(1.-smoothstep(0.,1.,length((vec2(abs(vO.x),vO.y)-vec2(.115,1.44))/vec2(.045,.034))))); diffuseColor.rgb = c; }` });
const leekR = spl([0.5, 0.62, 0.9, 1.15, 1.3, 1.5, 1.7, 1.86], [0.12, 0.165, 0.175, 0.165, 0.158, 0.165, 0.155, 0.12]);
const lathe = (r: (y: number) => number, a: number, b: number, n: number, seg = 44) => new THREE.LatheGeometry(Array.from({ length: n + 1 }).map((_, i) => { const y = lerp(a, b, i / n); return new THREE.Vector2(Math.max(0.001, r(y)), y); }), seg);
const LEEK = lathe((y) => leekR(y), 1.12, 1.86, 24), JACKET = lathe((y) => leekR(y) * 1.05 + 0.012 + 0.05 * Math.exp(-(y - 0.55) * 14), 0.55, 1.2, 20);
const jacketM = skin("#ffffff", { r: 0.75, rim: 0.45, side: THREE.DoubleSide, paint: `{ float an = atan(vO.x,vO.z); float s = smoothstep(-.12,.12,sin(an*13.+1.5708)); vec3 c = mix(${lin("#d92b34")},${lin("#efe2c6")},s); c = mix(c,${lin("#2a1420")},(1.-smoothstep(.006,.010,abs(vO.x)))*step(0.,vO.z)); diffuseColor.rgb = gl_FrontFacing ? c : ${lin("#5a1a22")}; }` });
const sleeveStripe = skin("#ffffff", { r: 0.75, rim: 0.4, map: canvas(64, 16, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#d92b34" : "#efe2c6"; g.fillRect(i * 8, 0, 8, 16); } }) });
const leafStrip = (len: number, w: number, bow: number) => { const P: number[] = [], C: number[] = [], I: number[] = [], n = 16, a = new THREE.Color("#a9cf72"), b = new THREE.Color("#2f7a3e"), c = new THREE.Color(); for (let i = 0; i <= n; i++) { const u = i / n, W = w * (0.75 + 0.5 * Math.sin(u * 2.4)) * Math.pow(1 - u, 0.45), y = len * (u - 0.32 * bow * u * u * u), z = len * bow * 0.62 * u * u; c.copy(a).lerp(b, smooth(u * 1.5)); for (let j = 0; j < 5; j++) { const q = (j - 2) / 2; P.push(q * W, y + 0.01 * Math.abs(q), z - 0.35 * W * q * q); C.push(c.r * (j === 2 ? 1.25 : 1), c.g * (j === 2 ? 1.2 : 1), c.b * (j === 2 ? 1.2 : 1)); if (i < n && j < 4) { const k = i * 5 + j; I.push(k, k + 1, k + 5, k + 1, k + 6, k + 5); } } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
const LEEKLEAF = [leafStrip(0.62, 0.075, 0.95), leafStrip(0.72, 0.07, 0.6), leafStrip(0.55, 0.08, 1.25)];
const leekLeafM = skin("#ffffff", { vc: true, r: 0.45, gloss: 0.4, rim: 0.5, side: THREE.DoubleSide });
const manBits = merge([ // collar, bow tie, buttons, badge
  { g: new THREE.TorusGeometry(0.172, 0.02, 8, 40).rotateX(Math.PI / 2), c: "#f2ead6", p: [0, 1.198, 0] }, ...[-1, 1].map((d) => ({ g: new THREE.ConeGeometry(0.05, 0.095, 4), c: "#1f2f6b", p: [d * 0.052, 1.165, 0.195] as V3, r: [0, 0, (d * Math.PI) / 2] as V3, s: [1, 1, 0.45] as V3 })), { g: MID, c: "#2b3f8c", p: [0, 1.165, 0.2], s: [0.02, 0.024, 0.02] },
  ...[1.03, 0.92, 0.81].map((y) => ({ g: DOT, c: "#ffcf5e", p: [0.028, y, leekR(y) * 1.05 + 0.014] as V3, s: [0.015, 0.015, 0.009] as V3 })), { g: new THREE.CylinderGeometry(0.034, 0.034, 0.008, 5), c: "#ffcf5e", p: [-0.1, 1.04, 0.165], r: [Math.PI / 2, 0, 0.55] as V3 },
]);
const boater = merge([{ g: CYL, c: "#e8cf94", s: [0.235, 0.014, 0.235] }, { g: CYL, c: "#e8cf94", p: [0, 0.055, 0], s: [0.15, 0.1, 0.15] }, { g: CYL, c: "#d92b34", p: [0, 0.035, 0], s: [0.153, 0.04, 0.153] }]);
const tashM = skin("#4a2a18", { r: 0.5, rim: 0.4, gloss: 0.4 }), leekLid = skin("#e0dcc0", { r: 0.5, rim: 0.2 }), leekLip = skin("#b5694f", { r: 0.5, rim: 0.1 });
/** `jaw` 0..1 (over 1 is fine): his jaw drops to his chest. 1.86 m to the hat, leaves above */
export const RideMan: React.FC<{ t: number; at: V3; ry?: number; jaw?: number; look?: N2; blink?: number; arms?: Arms; talk?: number; scale?: number }> = ({ t, at, ry = 0, jaw = 0, look, blink = 0, arms, talk = 0, scale = 1 }) => {
  const Jw = Math.max(0, jaw), j = Math.min(1, Jw), lk = useLook(t, look, 71), br = Math.sin(t * 2.1), sway = 0.012 * wobble(t, 0.6, 14), drop = 0.25 * Jw + 0.03 * talk, proj = (x: number, y: number) => Math.sqrt(Math.max(0.0004, leekR(y) ** 2 - x * x));
  const hl: V3 = arms?.l ?? lerpV([-0.27, 0.72, 0.12], [-0.34, 0.86, 0.22], j), hr: V3 = arms?.r ?? lerpV([0.27, 0.74, 0.14], [0.34, 0.88, 0.22], j), chinY = 1.375 - drop;
  return (
    <group position={at} rotation={[0, ry, 0]} scale={scale}>
      {[-1, 1].map((d) => <group key={d}><Sweep pts={[[d * 0.075, 0.6, 0], [d * 0.085, 0.32, 0.015], [d * 0.095, 0.08, 0]]} r={[0.045, 0.038]} m={navyM} seg={10} n={10} /><M g={OLDSHOE} m={blackShoe} p={[d * 0.1, 0, 0]} r={[0, d * 0.25, 0]} s={1.15} /></group>)}
      <group rotation={[0, 0, sway]}>
        <M g={JACKET} m={jacketM} rs s={[1 + 0.006 * br, 1, 1 + 0.006 * br]} /><M g={LEEK} m={leekM} rs /><M g={manBits} m={vcM} />
        {/* the green end: a fan of leaves through the hat */}
        {Array.from({ length: 9 }).map((_, i) => { const a = (i / 9) * TAU + 0.3; return <mesh key={i} geometry={LEEKLEAF[i % 3]} material={leekLeafM} position={[Math.sin(a) * 0.07, 1.82, Math.cos(a) * 0.07 - 0.02]} rotation={[0.06 * Math.sin(t * 2.2 + i) + 0.12 * j * Math.sin(t * 17 + i) * (1 - 0.6 * j), a, 0, "YXZ"]} castShadow />; })}
        <group position={[0, 1.80 + 0.07 * j, 0.01]} rotation={[-0.1 - 0.12 * j, 0, -0.08]}><M g={boater} m={vcM} s={[0.86, 0.86, 0.86]} rs /></group>
        {[-1, 1].map((d) => <Eye key={d} side={d} at={[d * 0.072, LEEK_FACE + 0.125 + 0.012 * j, 0.112]} r={0.05 + 0.013 * j} yaw={0.32} look={lk} blink={Math.max(blink, autoBlink(t, 33) * (1 - j))} wide={j} lidOpen={lerp(0.55, 1, j)} pup={1 - 0.4 * j} ir={0.62 - 0.14 * j} lid={leekLid} iris={["#4b5d2a", "#a9c25a"]} />)}
        {[-1, 1].map((d) => <Brow key={d} side={d} at={[d * 0.075, LEEK_FACE + 0.212 + 0.035 * j, 0.148]} w={0.09} m={tashM} up={0.4 * j} worry={-0.25 + 0.5 * j} thick={0.19} yaw={0.42} />)}
        <M g={MID} m={leekM} p={[0, LEEK_FACE + 0.055, 0.178]} s={[0.03, 0.034, 0.034]} sh={false} />
        {/* jaw: a dark hole that stretches, and the chin on the end of it */}
        <Mouth proj={(x, y) => Math.max(proj(x, Math.max(1.3, y)), 0.17 * Math.sqrt(Math.max(0.05, 1 - (x / 0.2) ** 2)) + 0.035 * j) + 0.012} y={LEEK_FACE - 0.045} w={0.088 + 0.012 * j} h={0.36} open={Math.min(1.2, (drop + 0.012) / 0.36)} smile={0} teeth={1} lip={leekLip} lipR={0.008} />
        <group position={[0, chinY, 0.045 + 0.055 * j]} rotation={[0.16 * j, 0, 0.03 * ring(Jw > 0.5 ? 0.3 : 0, 4, 2)]}><M g={BALL} m={chinM} p={[0, 0, 0.055]} s={[0.108, 0.05, 0.085]} /><M g={MID} m={chinM} p={[0, -0.022, 0.115]} s={[0.042, 0.032, 0.034]} /></group>
        {[-1, 1].map((d) => { const c = 0.02 * Math.sin(t * 3 + d) + 0.05 * j; return <Sweep key={d} pts={[[0, LEEK_FACE - 0.004, 0.196], [d * 0.055, LEEK_FACE - 0.026, 0.196], [d * 0.125, LEEK_FACE - 0.02 + c * 0.5, 0.165], [d * 0.178, LEEK_FACE + 0.028 + c, 0.145], [d * 0.17, LEEK_FACE + 0.064 + c, 0.145], [d * 0.146, LEEK_FACE + 0.052 + c, 0.152]]} r={[0.026, 0.007, 0.006]} m={tashM} seg={26} n={8} />; })}
      </group>
      <Arm a={[-0.165, 1.07, 0]} b={hl} len={0.5} bow={[-1, -0.2, -0.3]} r={[0.042, 0.034]} m={sleeveStripe} mitt={gloveM} mr={0.056} side={-1} /><Arm a={[0.165, 1.07, 0]} b={hr} len={0.5} bow={[1, -0.2, -0.3]} r={[0.042, 0.034]} m={sleeveStripe} mitt={gloveM} mr={0.056} side={1} />
    </group>
  );
};
const navyM = skin("#27305c", { r: 0.8, rim: 0.4 }), blackShoe = skin("#6a6470", { vc: true, r: 0.25, coat: 1, rim: 0.4 }), chinM = skin("#efe9d2", { r: 0.42, coat: 0.35, rim: 0.4 });

/* ================================================================== THINGS */
// the same numbers as src/hop/Pip.tsx, so his feet and the empty shoes line up
const pShoe = new THREE.MeshPhysicalMaterial({ color: "#ff1838", roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 }), pSole = new THREE.MeshStandardMaterial({ color: "#f2efe8", roughness: 0.8 }), pLace = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7 }), pIn = skin("#5c0a18", { r: 0.9, rim: 0.1 });
const midSphere = new THREE.SphereGeometry(1, 32, 24), HOLE = new THREE.TorusGeometry(0.046, 0.0095, 10, 28).rotateX(Math.PI / 2);
/** Pip's shoes with nobody in them. `at` and `s` as for his Actor: s = height / 1.2. `wobble` 0..1 rocks them (pass t); `one` draws a single shoe */
export const Shoes: React.FC<{ at: V3; ry?: number; s?: number; wobble?: number; t?: number; one?: -1 | 1 }> = ({ at, ry = 0, s = 1, wobble: wb = 0, t = 0, one }) => (
  <group position={at} rotation={[0, ry, 0]} scale={s * S}>
    {([-1, 1] as const).map((d) => one && one !== d ? null : (
      <group key={d} position={[d * 0.24, 0.0, 0.11]} rotation={[0.12 * wb * Math.sin(t * 19 + d), 0, d * 0.26 * wb * Math.cos(t * 15 + d * 0.8)]}><group position={[0, 0.08, 0]}>
        <mesh geometry={midSphere} material={pShoe} scale={[0.115, 0.08, 0.18]} castShadow receiveShadow /><mesh geometry={midSphere} material={pSole} position={[0, -0.045, 0]} scale={[0.122, 0.035, 0.188]} castShadow /><mesh geometry={midSphere} material={pSole} position={[0, 0, 0.14]} scale={[0.07, 0.04, 0.05]} />
        {[0, 1, 2].map((k) => <mesh key={k} material={pLace} position={[0, 0.07 - k * 0.005, 0.02 + k * 0.04]} rotation={[0.5, 0, 0]} scale={[0.07, 0.008, 0.01]}><boxGeometry /></mesh>)}
        {/* where his ankle was */}
        <mesh geometry={HOLE} material={pShoe} position={[0, 0.076, -0.07]} rotation={[-0.32, 0, 0]} castShadow /><mesh geometry={midSphere} material={pIn} position={[0, 0.0755, -0.07]} rotation={[-0.32, 0, 0]} scale={[0.045, 0.004, 0.045]} />
      </group></group>
    ))}
  </group>
);
export const LEAFG = (() => { // his leaf: the same outline (0.30 x 0.13), but with a rib, a curl and a point
  const P: number[] = [], I: number[] = [], nu = 24, nv = 10; for (let i = 0; i <= nu; i++) { const u = i / nu, x = (u - 0.5) * 0.3, w = 0.065 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(u, 0.85))), 0.72) + 0.0008; for (let j = 0; j <= nv; j++) { const q = (j / nv) * 2 - 1; P.push(x, 0.018 * Math.abs(q) * Math.sin(Math.PI * u) - 0.028 * (u - 0.45) ** 2 * 4 + 0.0025 * Math.sin((u * 7 - Math.abs(q) * 1.6) * TAU) * Math.abs(q), q * w); if (i < nu && j < nv) { const k = i * (nv + 1) + j; I.push(k, k + 1, k + nv + 1, k + 1, k + nv + 2, k + nv + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
})();
export const leafM = skin("#3e9a3a", { r: 0.4, gloss: 0.6, rim: 0.4, fill: 0.14, side: THREE.DoubleSide, paint: `{ float u = vO.x/.3+.5, q = abs(vO.z)/.065; float v = 1.-smoothstep(.02,.05,abs(fract(u*7.-q*1.6)-.5)-.0); float rib = 1.-smoothstep(.03,.07,q); diffuseColor.rgb = mix(diffuseColor.rgb*(.82+.35*(1.-q)),${lin("#a6e07a")},clamp(rib*.9+v*.45,0.,1.)); }` });
const leafStem = skin("#5a3a1e", { r: 0.9, rim: 0.3 });
/** `s` as for the Actor: 1 = the leaf of a 1.2 m Pip (0.25 m long), 0.0375 = of a 4.5 cm Pip. Origin at its middle */
export const Leaf: React.FC<{ at: V3; rot?: V3; s?: number }> = ({ at, rot = [0, 0, 0], s = 1 }) => <group position={at} rotation={rot} scale={s * S}><mesh geometry={LEAFG} material={leafM} castShadow receiveShadow /><Sweep pts={[[-0.145, -0.02, 0], [-0.17, -0.03, 0], [-0.195, -0.045, 0.004]]} r={[0.005, 0.0075]} m={leafStem} seg={6} n={6} /></group>;
/** Pip's leaf where the Actor wears it: offset from his feet for a Pip of height h */
export const leafOn = (h: number): V3 => [(0.1 * S * h) / 1.2, ((0.98 + 0.53) * S * h) / 1.2, 0];

const glassG = merge([{ g: new THREE.TorusGeometry(1, 0.095, 14, 56), c: "#ffcf5e" }, { g: new THREE.CylinderGeometry(0.1, 0.12, 0.26, 20), c: "#ffcf5e", p: [0, -1.18, 0] }, { g: new THREE.CapsuleGeometry(0.135, 0.95, 6, 20), c: "#7a3f24", p: [0, -1.9, 0] }, { g: new THREE.CylinderGeometry(0.145, 0.145, 0.07, 20), c: "#ffcf5e", p: [0, -1.42, 0] }]);
const glassM = skin("#ffffff", { vc: true, r: 0.25, gloss: 1.2, rim: 0.4 });
const lensM = skin("#bfe6ff", { r: 0.04, gloss: 1.5, rim: 1.1, fill: 0.12, opacity: 0.17, side: THREE.DoubleSide });
const LENS = new THREE.SphereGeometry(1, 40, 12, 0, TAU, 0, 0.42).translate(0, -Math.cos(0.42), 0).rotateX(Math.PI / 2).scale(1 / Math.sin(0.42), 1 / Math.sin(0.42), 1 / Math.sin(0.42));
const glintM = new THREE.MeshBasicMaterial({ color: "#fff6e0", transparent: true, opacity: 0.5, depthWrite: false });
/** origin = where a glove grips the handle; the lens (radius `s`) is above it and faces +z */
export const GLASS_LENS = 1.9;
export const Glass: React.FC<{ at: V3; rot?: V3; s?: number }> = ({ at, rot = [0, 0, 0], s = 0.1 }) => (
  <group position={at} rotation={rot} scale={s}><group position={[0, GLASS_LENS, 0]}><mesh geometry={glassG} material={glassM} castShadow /><mesh geometry={LENS} material={lensM} scale={0.96} /><mesh material={glintM} position={[0, 0, 0.22]} rotation={[0, 0, 2.0]}><ringGeometry args={[0.7, 0.78, 24, 1, 0, 0.85]} /></mesh></group></group>
);
const ticketT = canvas(1024, 512, (g) => {
  g.fillStyle = "#ffc93f"; g.fillRect(0, 0, 1024, 512); const r = g.createRadialGradient(512, 256, 60, 512, 256, 620); r.addColorStop(0, "rgba(255,244,200,0.75)"); r.addColorStop(1, "rgba(236,140,30,0.35)"); g.fillStyle = r; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = "#c3202f"; g.lineWidth = 14; g.strokeRect(74, 40, 876, 432); g.lineWidth = 5; g.strokeRect(96, 62, 832, 388);
  g.fillStyle = "#c3202f"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 176px Inter, sans-serif"; g.fillText("RIDE", 512, 172, 640); g.fillText("AGAIN", 512, 338, 720);
  const star = (x: number, y: number, R: number) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? R * 0.45 : R; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.fill(); }; [[170, 172], [854, 172]].forEach((q) => star(q[0], q[1], 48));
});
const ticketM = skin("#e8e0d0", { map: ticketT, r: 0.7, rim: 0.15, fill: 0.22, side: THREE.DoubleSide });
const TICKET = (() => { const s = new THREE.Shape(), w = 0.5, h = 0.25, n = 7, r = 0.017; s.moveTo(-w, -h); s.lineTo(w, -h); for (let i = 0; i < n; i++) { const y = -h + ((i + 0.5) / n) * 2 * h; s.lineTo(w, y - r); s.absarc(w, y, r, -Math.PI / 2, Math.PI / 2, true); } s.lineTo(w, h); s.lineTo(-w, h); for (let i = n - 1; i >= 0; i--) { const y = -h + ((i + 0.5) / n) * 2 * h; s.lineTo(-w, y + r); s.absarc(-w, y, r, Math.PI / 2, -Math.PI / 2, true); } s.closePath(); const g = new THREE.ShapeGeometry(s, 6), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) + 0.5, p.getY(i) * 2 + 0.5); return g; })();
const ticketBack = TICKET.clone().rotateY(Math.PI);
/** `s` = its width in metres. Centre at `at`, faces +z (both sides read the right way round) */
export const Ticket: React.FC<{ at: V3; rot?: V3; s?: number }> = ({ at, rot = [0, 0, 0], s = 0.2 }) => <group position={at} rotation={rot} scale={s}><mesh geometry={TICKET} material={ticketF} position={[0, 0, 0.002]} castShadow /><mesh geometry={ticketBack} material={ticketF} position={[0, 0, -0.002]} /></group>;
const ticketF = (() => { const m = ticketM; m.side = THREE.FrontSide; return m; })();

/* ================================================================== POP */
const STAR = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.46 : 1; if (i) s.lineTo(r * Math.cos(a), r * Math.sin(a)); else s.moveTo(0, 1); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.28, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 2 }).translate(0, 0, -0.14); })();
const starM = ["#ffd23f", "#ff7fa6", "#8fe3ff"].map((c) => skin(c, { r: 0.35, rim: 0.5, fill: 0.55, gloss: 0.6 }));
const airM = new THREE.MeshBasicMaterial({ color: "#fff0cf", transparent: true, opacity: 0.85, depthWrite: false });
const AIR = [0.026, 0.018, 0.013].map((q) => new THREE.TorusGeometry(1, q, 8, 56));
const DASH = new THREE.ConeGeometry(0.035, 1, 6).rotateZ(-Math.PI / 2);
export const POP_LEN = 0.34;
/** the shrink: rings of squeezed air close in, dashes chase them, stars fly out. `up` = the other way round. `at` = middle of him, `s` = his height before the pop (m) */
export const Pop: React.FC<{ a: number; at: V3; s: number; up?: boolean }> = ({ a, at, s, up = false }) => {
  if (a < 0 || a >= POP_LEN) return null;
  const u = a / POP_LEN, o = 1 - (1 - u) ** 3, fade = 1 - k01(u, 0.6, 1);
  return (
    <group position={at} scale={s}>
      {[0, 1, 2].map((i) => { const q = clamp01(u * 1.5 - i * 0.2); if (q <= 0 || q >= 1) return null; const e = up ? 0.12 + 0.68 * (1 - (1 - q) ** 2) : 0.82 - 0.72 * q * q * (3 - 2 * q), th = Math.sin(Math.PI * q); return <group key={i}><mesh geometry={AIR[i]} material={airM} rotation={[0.12 * i, 0.1 * i, 0]} scale={[e * 0.95, e * 0.95, Math.max(0.05, th * 1.2)]} /><mesh geometry={AIR[i]} material={airM} position={[0, (i - 1) * 0.34 * (up ? e : e), 0]} rotation={[Math.PI / 2 - 0.36, 0, 0]} scale={[e * 0.8, e * 0.8, Math.max(0.05, th)]} /></group>; })}
      {Array.from({ length: 12 }).map((_, i) => { const w = (i / 12) * TAU + 0.26, q = clamp01(u * 1.25 - 0.1 * hash(i)); if (q <= 0 || q >= 1) return null; const r = up ? 0.35 + 0.75 * q : 1.15 - 0.8 * q, l = 0.26 * Math.sin(Math.PI * q); return <mesh key={i} geometry={DASH} material={airM} position={[Math.cos(w) * r, Math.sin(w) * r, 0.05]} rotation={[0, 0, w + (up ? 0 : Math.PI)]} scale={[l, 1.2 * Math.sin(Math.PI * q), 0.6]} />; })}
      {Array.from({ length: 9 }).map((_, i) => { const w = (i / 9) * TAU + 0.5 + 0.25 * (hash(i) - 0.5), r = 0.25 + (0.75 + 0.3 * hash(i * 3)) * o, k = (0.095 + 0.055 * hash(i * 5)) * Math.min(1, u * 7) * fade; return <mesh key={i} geometry={STAR} material={starM[i % 3]} position={[Math.cos(w) * r, Math.sin(w) * r - 0.12 * u * u, 0.12 + 0.2 * (hash(i * 7) - 0.3) * o]} rotation={[0.5 * hash(i), 0.6 * (hash(i * 2) - 0.5), w + 5 * u * (i % 2 ? 1 : -1)]} scale={k} />; })}
    </group>
  );
};
