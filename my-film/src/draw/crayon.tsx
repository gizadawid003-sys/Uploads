/* A crayon drawing that is a solid thing: waxy strokes that miss bits, and a dark outline that never sits still. */
import { useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V3, clamp01, hash } from "../kit";

/** redraws the lines 8 times a second, like a flick book */
export const BOIL = { value: 0 };
export const setBoil = (t: number) => { BOIL.value = Math.floor(t * 8) % 97; };
const N3 = `
float hh3(vec3 p){ p=fract(p*0.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
 return mix(mix(mix(hh3(i),hh3(i+vec3(1,0,0)),f.x),mix(hh3(i+vec3(0,1,0)),hh3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh3(i+vec3(0,0,1)),hh3(i+vec3(1,0,1)),f.x),mix(hh3(i+vec3(0,1,1)),hh3(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
export type WaxOpts = { dir?: number; gap?: number; paper?: string; glow?: number; scale?: number; wipe?: { value: number } };
/** the fill. `dir` = angle of the scribble, `gap` = how much paper shows through, `wipe` rubs it out from -x to +x */
export const wax = (color: string, { dir = 0.7, gap = 0.55, paper = "#fff4dc", glow = 0, scale = 1, wipe }: WaxOpts = {}) => {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.72, clearcoat: 0.22, clearcoatRoughness: 0.55, emissive: color, emissiveIntensity: glow });
  m.onBeforeCompile = (s) => {
    s.uniforms.uB = BOIL; s.uniforms.uDir = { value: dir }; s.uniforms.uGap = { value: gap }; s.uniforms.uPaper = { value: new THREE.Color(paper) }; s.uniforms.uS = { value: scale }; s.uniforms.uWipe = wipe ?? { value: -99 };
    s.vertexShader = "varying vec3 vQ;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vQ = position;");
    s.fragmentShader = "varying vec3 vQ; uniform float uB,uDir,uGap,uS,uWipe; uniform vec3 uPaper;\n" + N3 + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      { vec3 q = vQ * uS; if (vQ.x < uWipe + 0.16*(vn3(vec3(vQ.y*9.0,vQ.z*9.0,3.0))-0.5)) discard;
        vec3 ax = normalize(vec3(cos(uDir), sin(uDir), 0.45)), al = normalize(vec3(-sin(uDir), cos(uDir), 0.2));
        float j = floor(uB*0.5)*3.7;
        float bend = 0.9*sin(dot(q,al)*5.0);
        float n = vn3(vec3(dot(q,ax)*44.0+bend, dot(q,al)*3.2, j));
        float n2 = vn3(vec3(dot(q,ax)*21.0-bend, dot(q,al)*2.0+7.0, j+4.0));
        float g = vn3(q*120.0);
        float miss = smoothstep(0.66-0.22*uGap, 0.86-0.22*uGap, n*0.72+g*0.28) * uGap;
        diffuseColor.rgb = mix(diffuseColor.rgb, uPaper, 0.8*miss);
        diffuseColor.rgb *= 1.0 - 0.26*smoothstep(0.5,0.85,n2) - 0.08*g; }`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;");
  };
  m.customProgramCacheKey = () => "wax1";
  return m;
};
/** the outline: the same shape blown up a little from behind, uneven, redrawn 8 times a second */
const inks = new Map<string, THREE.MeshBasicMaterial>();
export const INK = "#1d1a33";
export const ink = (w: number, color = INK, wipe?: { value: number }) => {
  const key = `${w}|${color}|${wipe ? "w" : ""}`; const had = inks.get(key); if (had && !wipe) return had;
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uB = BOIL; s.uniforms.uW = { value: w }; s.uniforms.uWipe = wipe ?? { value: -99 };
    s.vertexShader = "varying vec3 vQ; uniform float uB,uW;\n" + N3 + s.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normalize(normal) * uW * (0.45 + 1.15*vn3(position*16.0/(1.0+uW*8.0) + uB*5.3)); vQ = position;").replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>");
    s.fragmentShader = "varying vec3 vQ; uniform float uWipe,uB;\n" + N3 + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n if (vQ.x < uWipe + 0.16*(vn3(vec3(vQ.y*9.0,vQ.z*9.0,3.0))-0.5)) discard; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55,0.5,0.62), 0.35*smoothstep(0.62,0.8,vn3(vQ*85.0+uB)));");
  };
  m.customProgramCacheKey = () => "ink1";
  inks.set(key, m);
  return m;
};
/** plain crayon line on paper */
export const line = (color: string) => wax(color, { gap: 0.4, dir: 1.2 });

/* ---------------- shapes, all baked at real size so the strokes stay the same width ---------------- */
const ns = (x: number, y: number, z: number, s: number) => Math.sin(x * 2.3 + s) * Math.sin(y * 2.9 + s * 1.7) + 0.6 * Math.sin(z * 3.7 + s * 2.3 + x * 1.9);
const cache = new Map<string, THREE.BufferGeometry>();
const once = (k: string, f: () => THREE.BufferGeometry) => { let g = cache.get(k); if (!g) { g = f(); cache.set(k, g); } return g; };
/** a hand-drawn round thing. pow 2 = ball, 5+ = puffy box */
export const lump = (rx: number, ry: number, rz: number, seed = 0, amp = 0.05, pow = 2, d = 4): THREE.BufferGeometry => once(`l${[rx, ry, rz, seed, amp, pow, d]}`, () => {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, d * 5); g.deleteAttribute("normal"); g.deleteAttribute("uv"); g = mergeVertices(g, 1e-4);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 / Math.pow(Math.abs(x) ** pow + Math.abs(y) ** pow + Math.abs(z) ** pow, 1 / pow), n = 1 + amp * ns(x, y, z, seed); x *= k; y *= k; z *= k; p.setXYZ(i, x * n * rx, y * n * ry, z * n * rz); }
  g.computeVertexNormals(); return g;
});
/** a flat drawing cut out and puffed up */
export const cut = (key: string, shape: () => THREE.Shape, depth = 0.1, bevel = 0.05) => once(`c${key}`, () => {
  let g: THREE.BufferGeometry = new THREE.ExtrudeGeometry(shape(), { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 24 }); g.translate(0, 0, -depth / 2);
  g.deleteAttribute("normal"); g.deleteAttribute("uv"); g = mergeVertices(g, 1e-4); g.computeVertexNormals(); return g;
});
type GP = { position?: V3; rotation?: V3; scale?: number | V3 };
/** shape + fill + outline */
export const Blob: React.FC<GP & { g: THREE.BufferGeometry; m: THREE.Material; o?: number; c?: string; wipe?: { value: number }; children?: React.ReactNode }> = ({ g, m, o = 0.014, c, wipe, children, ...r }) => {
  const im = useMemo(() => (o > 0 ? ink(o, c, wipe) : null), [o, c, wipe]);
  return <group {...r}><mesh geometry={g} material={m} castShadow receiveShadow />{im && <mesh geometry={g} material={im} />}{children}</group>;
};
/** a line through points. k = how much of it has been drawn */
export const Stroke: React.FC<{ pts: V3[]; r?: number; m: THREE.Material; k?: number; o?: number; c?: string; n?: number; cap?: boolean }> = ({ pts, r = 0.02, m, k = 1, o = 0, c, n = 26, cap = true }) => {
  if (k <= 0.01) return null;
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.5);
  const path = k >= 1 ? curve : new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }).map((_, i) => curve.getPoint((i / n) * clamp01(k))));
  const a = path.getPoint(0), b = path.getPoint(1);
  return (
    <>
      <mesh material={m} castShadow receiveShadow><tubeGeometry args={[path, n, r, 9]} /></mesh>
      {cap && [a, b].map((q, i) => <mesh key={i} geometry={DOT} material={m} position={[q.x, q.y, q.z]} scale={r * 1.02} />)}
      {o > 0 && <><mesh material={ink(o, c)}><tubeGeometry args={[path, n, r, 9]} /></mesh>{cap && [a, b].map((q, i) => <mesh key={`o${i}`} geometry={DOT} material={flatInk(c)} position={[q.x, q.y, q.z]} scale={r + o} />)}</>}
    </>
  );
};
const DOT = new THREE.SphereGeometry(1, 16, 12);
const flats = new Map<string, THREE.Material>();
const flatInk = (c = INK) => { let m = flats.get(c); if (!m) { m = new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide }); flats.set(c, m); } return m; };
/** zigzag of crayon across an oval, going over the edges */
export const zig = (rx: number, ry: number, z: number, n: number, seed = 0, over = 1.12): V3[] => Array.from({ length: n }).map((_, i) => { const u = (i / (n - 1)) * 2 - 1, h = Math.sqrt(Math.max(0.03, 1 - u * u)); return [rx * u + 0.02 * (hash(seed + i) - 0.5), (i % 2 ? 1 : -1) * ry * h * (over - 0.25 * hash(seed + i * 3)), z] as V3; });

/* ---------------- handwriting ---------------- */
const GLYPH: Record<string, [number, number][][]> = {
  D: [[[0, 0], [0.02, 0.5], [0, 1]], [[0, 1], [0.55, 0.85], [0.66, 0.45], [0.45, 0.1], [0, 0]]],
  O: [[[0.35, 1], [0.02, 0.7], [0.05, 0.2], [0.4, 0], [0.68, 0.35], [0.62, 0.8], [0.32, 1.02]]],
  G: [[[0.62, 0.85], [0.3, 1], [0.0, 0.6], [0.08, 0.12], [0.45, 0], [0.66, 0.4]], [[0.68, 0.42], [0.34, 0.44]]],
  S: [[[0.58, 0.88], [0.25, 1.02], [0.03, 0.76], [0.3, 0.52], [0.6, 0.28], [0.32, 0], [0, 0.12]]],
  U: [[[0, 1], [0.02, 0.3], [0.28, 0], [0.56, 0.3], [0.6, 1]]],
  N: [[[0, 0], [0, 1]], [[0, 1], [0.6, 0.02]], [[0.6, 0], [0.62, 1]]],
  H: [[[0, 0], [0.02, 1]], [[0.6, 0.02], [0.58, 1]], [[0, 0.5], [0.6, 0.46]]],
  E: [[[0, 0], [0, 1]], [[0, 1], [0.55, 0.96]], [[0, 0.52], [0.45, 0.5]], [[0, 0], [0.58, 0.03]]],
  L: [[[0, 1], [0.02, 0]], [[0, 0], [0.5, 0.03]]],
  M: [[[0, 0], [0.05, 1]], [[0.05, 1], [0.38, 0.35]], [[0.38, 0.35], [0.7, 1]], [[0.7, 1], [0.78, 0]]],
  P: [[[0, 0], [0, 1]], [[0, 1], [0.55, 0.9], [0.5, 0.52], [0, 0.45]]],
  I: [[[0, 0], [0.02, 1]]],
};
const WIDE: Record<string, number> = { I: 0.3, M: 1.1, L: 0.78 };
export const Word: React.FC<{ s: string; at: V3; h: number; m: THREE.Material; k?: number; r?: number; rot?: V3 }> = ({ s, at, h, m, k = 1, r = 0.075, rot = [0, 0, 0] }) => {
  let x = 0; const parts: { pts: V3[]; i: number }[] = []; let i = 0;
  for (const ch of s) { const yo = 0.1 * (hash(i * 7 + s.length) - 0.5); for (const q of GLYPH[ch] ?? []) parts.push({ pts: q.map(([a, b]) => [x + a, b + yo, 0] as V3), i: i++ }); x += WIDE[ch] ?? 0.95; }
  return <group position={at} rotation={rot} scale={h}>{parts.map((q) => <group key={q.i} scale={[1, 1, 0.45]}><Stroke pts={q.pts} r={r} m={m} k={clamp01(k * parts.length - q.i)} n={14} /></group>)}</group>;
};
/** ink dashes that burst out of the page when something pops off it */
export const Burst: React.FC<{ a: number; at: V3; r?: number; m: THREE.Material; n?: number; rot?: V3 }> = ({ a, at, r = 0.6, m, n = 12, rot = [0, 0, 0] }) => {
  const u = clamp01(a / 0.38); if (a <= 0 || u >= 1) return null; const e = 1 - (1 - u) ** 3;
  return <group position={at} rotation={rot}>{Array.from({ length: n }).map((_, i) => { const q = (i / n) * 6.2832 + 0.2 * hash(i), r0 = r * (0.55 + 0.75 * e), r1 = r0 + r * 0.42 * (1 - u) * (0.6 + 0.8 * hash(i * 3)); return <Stroke key={i} pts={[[r0 * Math.cos(q), r0 * Math.sin(q), 0.02], [r1 * Math.cos(q), r1 * Math.sin(q), 0.03]]} r={0.024 * (1 - 0.6 * u)} m={m} n={3} />; })}</group>;
};
