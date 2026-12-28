/* Everyone in the stone town: the duckling (newborn, stone, and nine years later), Pip's beard, the townspeople, Lemon, a pigeon, a muffin. */
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V3, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { hit, ring, spring01 } from "../kit/motion";
import { BALL, BOX, CYL, rbox, std } from "../kit/room";
import { Bag, Bod, Fruit, Granny, HATS, Moustache, PostCap, Propeller, Toque } from "../float/people";
import { PipPose } from "../hop/Pip";
import { Petrify, STONE_GLSL, stoneUniforms } from "./petrify";

/* ---------------- sculpting helpers ---------------- */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const C = (c: string) => new THREE.Color(c);
const mixC = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, clamp01(k));
type Surf = (d: THREE.Vector3) => THREE.Vector3;
const n3 = (p: THREE.Vector3, f: number, s = 0) => Math.sin(p.x * f + 1.3 + s) * Math.sin(p.y * f * 1.1 + 2.1 + s * 2) + Math.sin(p.z * f * 0.9 + 0.7 + s) * Math.sin(p.x * f * 0.7 + s * 3);
const lobe = (d: THREE.Vector3, x: number, y: number, z: number, pow: number) => Math.max(0, d.dot(V(x, y, z).normalize())) ** pow;
/** a ball pushed into shape, with a colour per point and no seam */
const sculpt = (w: number, h: number, f: Surf, col: (d: THREE.Vector3, p: THREE.Vector3) => THREE.Color) => {
  const s = new THREE.SphereGeometry(1, w, h); s.deleteAttribute("uv"); s.deleteAttribute("normal");
  const g = mergeVertices(s, 1e-5), p = g.attributes.position, c = new Float32Array(p.count * 3), d = V();
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); const q = f(d.clone()), k = col(d, q); p.setXYZ(i, q.x, q.y, q.z); c.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); (g as { type: string }).type = "BufferGeometry"; return g; // no longer a sphere (Lite must not swap it)
};
const tint = (g: THREE.BufferGeometry, c: string) => { const q = g.index ? g.toNonIndexed() : g.clone(), k = C(c), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute("color", new THREE.BufferAttribute(a, 3)); if (q.attributes.uv) q.deleteAttribute("uv"); return q; };
const put = (g: THREE.BufferGeometry, p: V3, s: V3 | number = 1, r: V3 = [0, 0, 0]) => g.clone().applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? V(s, s, s) : V(...s)));
const lowB = new THREE.SphereGeometry(1, 16, 12);
const ell = (p: V3, s: V3 | number, c: string, r: V3 = [0, 0, 0]) => tint(put(lowB, p, s, r), c);
const merge = (l: THREE.BufferGeometry[]) => mergeGeometries(l)!;
/** little curved tufts of down lying on a surface: one mesh, 12 triangles each */
const fluff = (S: Surf, n: number, o: { len: (d: THREE.Vector3, r: number) => number; w: number; lift: (d: THREE.Vector3, r: number) => number; flow: (d: THREE.Vector3) => THREE.Vector3; soft?: boolean; col: (d: THREE.Vector3, r: number) => [THREE.Color, THREE.Color]; mess?: number }) => {
  const P: number[] = [], N: number[] = [], K: number[] = [], I: number[] = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996 + 0.5 * hash(i * 3.3), d = V(r * Math.cos(a), y, r * Math.sin(a));
    const len = o.len(d, hash(i * 7.7)); if (len < 0.003) continue;
    const t1 = V(0, 1, 0).cross(d); if (t1.lengthSq() < 1e-4) t1.set(1, 0, 0); t1.normalize(); const t2 = d.clone().cross(t1);
    const p = S(d.clone()), e = 0.03, u = S(d.clone().addScaledVector(t1, e).normalize()).sub(p), v = S(d.clone().addScaledVector(t2, e).normalize()).sub(p), nn = u.cross(v).normalize(); if (nn.dot(d) < 0) nn.negate();
    const fl = o.flow(d).addScaledVector(t1, (hash(i * 5.1) - 0.5) * (o.mess ?? 0.5)).addScaledVector(t2, (hash(i * 9.1) - 0.5) * (o.mess ?? 0.5)); fl.addScaledVector(nn, -fl.dot(nn)).normalize();
    const lf = o.lift(d, hash(i * 2.9)), dir = fl.clone().addScaledVector(nn, lf).normalize(), side = dir.clone().cross(nn).normalize(), up = side.clone().cross(dir).normalize(); if (up.dot(nn) < 0) up.negate();
    const [c0, c1] = o.col(d, hash(i * 4.7)), w = o.w * (0.8 + 0.4 * hash(i * 6.1)), b = P.length / 3;
    const ringAt = (q: THREE.Vector3, k: number, c: THREE.Color) => { for (let j = 0; j < 4; j++) { const s = [1, 0, -1, 0][j], h = [0, 1, 0, -1][j]; const x = q.clone().addScaledVector(side, s * w * k).addScaledVector(up, h * w * 0.42 * k); P.push(x.x, x.y, x.z); const m = nn.clone().multiplyScalar(0.9).addScaledVector(side, s * (o.soft ? 0.22 : 0.55)).addScaledVector(up, h * 0.4).normalize(); N.push(m.x, m.y, m.z); K.push(c.r, c.g, c.b); } };
    ringAt(p.clone().addScaledVector(nn, -0.004), 0.75, c0); ringAt(p.clone().addScaledVector(dir, len * 0.5).addScaledVector(nn, len * 0.06), 1, mixC(c0, c1, 0.6));
    const tip = p.clone().addScaledVector(dir, len).addScaledVector(nn, -len * 0.05); P.push(tip.x, tip.y, tip.z); N.push(nn.x, nn.y, nn.z); K.push(c1.r, c1.g, c1.b);
    for (let j = 0; j < 4; j++) { const q = (j + 1) % 4; I.push(b + j, b + 4 + j, b + q, b + q, b + 4 + j, b + 4 + q, b + 4 + j, b + 8, b + 4 + q); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g;
};
const Bone: React.FC<{ a: V3; b: V3; r: number; m: THREE.Material }> = ({ a, b, r, m }) => { const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()); return <mesh geometry={ROD} material={m} position={lerpV(a, b, 0.5)} quaternion={q} scale={[r, l, r]} castShadow />; };
const ROD = new THREE.CylinderGeometry(1, 1, 1, 10);

/* ---------------- hair that hangs: locks fall under gravity, rest on bodies and the floor ---------------- */
type Lock = { p: V3; d: V3; l: number; r: number; g?: number; w?: number; s?: number; bend?: number; pull?: number; ph?: number };
type Solid = { c: V3; r: V3 };
const SEG = 8, SD = 6;
const Hair: React.FC<{ locks: Lock[]; mat: THREE.Material; m?: THREE.Matrix4; grow?: number; thick?: number; sway?: (u: number, i: number) => V3; solid?: Solid[]; floor?: number }> = ({ locks, mat, m, grow = 1, thick = 1, sway, solid, floor }) => {
  const g = useMemo(() => {
    const n = locks.length * (SEG + 1) * SD, b = new THREE.BufferGeometry(), I: number[] = [], K = new Float32Array(n * 3);
    locks.forEach((k, i) => { for (let j = 0; j <= SEG; j++) for (let q = 0; q < SD; q++) { const v = i * (SEG + 1) * SD + j * SD + q, s = (0.66 + 0.4 * (j / SEG)) * (k.s ?? 0.85 + 0.25 * hash(i * 3.1)) * (q % 2 ? 0.86 : 1.04); K.set([s, s, s], v * 3); if (j < SEG) { const e = i * (SEG + 1) * SD + j * SD + ((q + 1) % SD); I.push(v, v + SD, e, e, v + SD, e + SD); } } });
    b.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); b.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); b.setAttribute("color", new THREE.BufferAttribute(K, 3)); b.setIndex(I); return b;
  }, [locks]);
  useLayoutEffect(() => {
    const P = g.attributes.position.array as Float32Array, N = g.attributes.normal.array as Float32Array, p = V(), d = V(), d0 = V(), t = V(), B = V(), M = V(), o = V(), q = V(); let v = 0;
    locks.forEach((k, i) => {
      p.set(...k.p); d0.set(...k.d).normalize(); const nr = V(...k.p); if (m) { p.applyMatrix4(m); d0.transformDirection(m); } if (solid?.[0]) nr.set(p.x - solid[0].c[0], (p.y - solid[0].c[1]) * 0.4, p.z - solid[0].c[2]); nr.normalize();
      const L = k.l * grow, gv = k.g ?? 1, wv = k.w ?? 0, r0 = k.r * thick;
      for (let j = 0; j <= SEG; j++) {
        const u = j / SEG, s = sway ? sway(u, i) : ([0, 0, 0] as V3);
        d.copy(d0).lerp(t.set(s[0] - (k.pull ?? 0) * p.x, -1, s[2]).normalize(), gv * smooth(Math.min(1, u * (k.bend ?? 1.7)))).normalize();
        if (j) p.addScaledVector(d, L / SEG);
        q.copy(p); const h_ = k.ph ?? i * 2.1; q.x += wv * u * Math.sin(u * 6.5 + h_); q.z += 0.6 * wv * u * Math.cos(u * 5.5 + h_ * 0.8);
        const rad = r0 * (j === SEG ? 0.04 : (0.7 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.25))) * (1 - u ** 3 * 0.75));
        solid?.forEach((z) => { o.set((q.x - z.c[0]) / (z.r[0] + rad * 0.5), (q.y - z.c[1]) / (z.r[1] + rad * 0.5), (q.z - z.c[2]) / (z.r[2] + rad * 0.5)); const l = o.length(); if (l < 1 && l > 1e-3) { o.multiplyScalar(1 / l); q.set(z.c[0] + o.x * (z.r[0] + rad * 0.5), z.c[1] + o.y * (z.r[1] + rad * 0.5), z.c[2] + o.z * (z.r[2] + rad * 0.5)); p.lerp(q, 0.6); } });
        if (floor !== undefined && q.y < floor + rad * 0.6) { const e = floor + rad * 0.6 - q.y; q.y = floor + rad * 0.6; q.z += e * 0.75; q.x += e * 0.7 * Math.sin(i * 2.7); }
        B.copy(d).cross(nr).normalize(); M.copy(B).cross(d).normalize();
        for (let a = 0; a < SD; a++, v++) { const c = Math.cos((a / SD) * 6.2832), h = Math.sin((a / SD) * 6.2832); P[v * 3] = q.x + (B.x * c * 1.2 + M.x * h * 0.8) * rad; P[v * 3 + 1] = q.y + (B.y * c * 1.2 + M.y * h * 0.8) * rad; P[v * 3 + 2] = q.z + (B.z * c * 1.2 + M.z * h * 0.8) * rad; N[v * 3] = B.x * c + M.x * h; N[v * 3 + 1] = B.y * c + M.y * h; N[v * 3 + 2] = B.z * c + M.z * h; }
      }
    });
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
  });
  return <mesh geometry={g} material={mat} castShadow receiveShadow frustumCulled={false} />;
};

/* ================================================= THE DUCK ================================================= */
export type DuckProps = { t: number; at: V3; ry?: number; rx?: number; rz?: number; s?: number; stone?: number; moss?: number; age?: number; look?: [number, number]; blink?: number; open?: number; walk?: number; amt?: number; flap?: number; squash?: number; push?: number; pant?: number; tremble?: number; hat?: number; scarf?: number; cane?: number; head?: V3 };
/* old age: blink may go below 0 (about -0.6) to open the tired eyes wide */
/** where Pip's hands press when he pushes it from behind (s = 1) */
export const DUCK_BACK: V3 = [0, 0.235, -0.165];
/** top of the head (s = 1, newborn or stone) */
export const DUCK_TOP: V3 = [0, 0.54, 0.05];
/** metres walked per radian of `walk` (s = 1): walk = distance / DUCK_STEP keeps the feet from sliding */
export const DUCK_STEP = 0.042;
/** at push = 1 (young or old) the forehead and wings touch this far in front of `at` (s = 1) */
export const DUCK_PUSH: V3 = [0, 0.38, 0.38];

const flat = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.9, ...o });
const dm = {
  down: flat({ sheen: 0.7, sheenColor: C("#fff0a8"), sheenRoughness: 0.5 }), tuft: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), skin: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }),
  bill: flat({ roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35 }), leg: std("#ff8a1c", 0.55), legO: std("#b9793f", 0.8), white: new THREE.MeshPhysicalMaterial({ color: "#fbf7ec", roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }), whiteO: new THREE.MeshPhysicalMaterial({ color: "#efe3c8", roughness: 0.2, clearcoat: 0.8 }),
  iris: std("#4a2c14", 0.3), irisO: std("#6d5a48", 0.35), pupil: std("#0d0808", 0.15), dot: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.7 }), lid: std("#f4bd22", 0.9), lidO: std("#b59a72", 0.95), bag: std("#bb8d79", 0.95), bag2: std("#93706a", 0.95), tongue: std("#f0657f", 0.4), inside: std("#5e1420", 0.7), blush: std("#ff9a4a", 0.9),
  hair: new THREE.MeshStandardMaterial({ color: "#e9dfc8", vertexColors: true, roughness: 0.9 }), band: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), twig: std("#6b4527", 0.95), leaf: std("#5da23c", 0.7), sweat: new THREE.MeshStandardMaterial({ color: "#d4f1ff", roughness: 0.05, emissive: "#8fd0ee", emissiveIntensity: 0.25 }),
};
const YEL = C("#ffc51f"), YTIP = C("#ffe465"), YBEL = C("#ffe98f"), YROOT = C("#eb9d0e"), OLD = C("#c7b78c"), OTIP = C("#e6dcbf"), OROOT = C("#93825c"), SKIN = C("#d2917c"), SKIN2 = C("#b9736a"), GRIME = C("#7d6a4c");
const down = (d: THREE.Vector3) => V(d.x * 0.1, -0.75, -0.75);

const bodyY: Surf = (d) => { const b = lobe(d, 0, 0.62, -1, 14), c = lobe(d, 0, 0.15, 1, 3); const nk = lobe(d, 0, 1, 0.22, 2.4); return V(0.166 * d.x * (1 - 0.3 * d.y - 0.12 * Math.max(0, d.y) ** 2), 0.13 * d.y + 0.05 * b + 0.056 * nk + (d.y < 0 ? 0.012 * d.y * d.y : 0), 0.178 * d.z - 0.055 * b + 0.014 * c); };
const headY: Surf = (d) => { const k = lobe(d, 0.72, -0.35, 0.55, 5) + lobe(d, -0.72, -0.35, 0.55, 5); return V(0.146 * d.x * (1 + 0.1 * k), 0.136 * d.y, 0.136 * d.z + 0.008 * k); };
const bald = (d: THREE.Vector3) => clamp01(1.7 * n3(d, 3.1, 1.9) - 0.12);
const bodyO: Surf = (d) => { const b = lobe(d, 0, 0.5, -1, 12), h = lobe(d, 0, 1, -0.25, 3), bl = lobe(d, 0, -0.75, 0.5, 4); return V(0.142 * d.x * (1 - 0.2 * d.y), 0.118 * d.y + 0.05 * h + 0.02 * b - 0.012 * bl, 0.178 * d.z - 0.04 * b + 0.018 * bl).addScaledVector(d, 0.004 * n3(d, 9)); };
const headO: Surf = (d) => { const k = lobe(d, 0.75, -0.55, 0.5, 5) + lobe(d, -0.75, -0.55, 0.5, 5); return V(0.138 * d.x * (1 + 0.06 * k), 0.136 * d.y - 0.012 * k, 0.134 * d.z).addScaledVector(d, 0.003 * n3(d, 10)); };
const face = (d: THREE.Vector3) => d.z > 0.45 && Math.abs(d.x) < 0.66 && d.y < 0.42 && d.y > -0.72;
const billG = (old: boolean, low: boolean) => sculpt(30, 18, (d) => {
  const f = clamp01((d.z + 1) / 2), wd = 0.054 * (0.78 + 0.34 * f), notch = old && !low ? 0.62 * lobe(d, 0.62, 0, 0.78, 42) : 0; // someone has been pushing with their face
  const x = wd * d.x * (1 - notch), z = 0.062 * d.z * (1 - notch * 0.8), sm = 0.017 * (x / 0.054) ** 2;
  return low ? V(x * 0.9, 0.011 * d.y + sm + 0.01 * f * f, z * 0.9) : V(x, (d.y > 0 ? 0.03 * (1.25 - 0.85 * f) : 0.008) * d.y + sm + 0.012 * f * f, z);
}, (d, p) => { const a = mixC(C(old ? "#c08443" : "#ff8f1f"), C(old ? "#dba764" : "#ffb03d"), d.y * 0.5 + 0.3 + (old ? 0.5 * n3(p, 90) : 0)); return old && lobe(d, 0.62, 0, 0.78, 42) > 0.45 ? C("#6e4620") : d.y < -0.35 ? a.multiplyScalar(0.62) : a; });
const footG = sculpt(36, 8, (d) => { const a = Math.atan2(d.x, d.z), h = Math.hypot(d.x, d.z), f = Math.abs(a) < 0.95 ? 0.088 * (1 + 0.15 * Math.cos((a * 6.2832) / 0.62)) * (1 - 0.35 * smooth((Math.abs(a) - 0.68) / 0.27)) : lerp(0.05, 0.022, smooth((Math.abs(a) - 0.95) / 0.5)); return V(Math.sin(a) * h * f * 1.05, 0.011 * d.y + 0.011 + 0.02 * Math.exp(-((h * f) ** 2) * 1800), Math.cos(a) * h * f); }, () => C("#ffffff"));
const wingS = (o: boolean): Surf => (d) => { const u = clamp01((1 - d.y) / 2), f = 1 + 0.16 * Math.sin(u * 19) * smooth((u - 0.45) / 0.3) * (d.z < 0 ? 1 : 0.2); return V(0.021 * d.x, -0.155 * u + 0.012, (o ? 0.05 : 0.058) * d.z * f * (1 - 0.45 * u) - 0.02 * u * u); };
/* 0 = newborn, 1 = ancient, 2 = the newborn as a carving: the same shape, coarser chiselled down */
const D = [0, 1, 2].map((kind) => { const o = kind === 1, sf = kind === 0; return {
  body: sculpt(44, 30, o ? bodyO : bodyY, (d, p) => o ? mixC(mixC(OLD, OROOT, 0.5 + 0.5 * n3(d, 5)), mixC(SKIN, SKIN2, 0.5 + 0.6 * n3(p, 40)), bald(d) * 1.3) : mixC(mixC(YEL, YROOT, 0.22 + 0.25 * d.y * -1), YBEL, 0.8 * lobe(d, 0, -0.25, 1, 2))),
  bodyF: fluff(o ? bodyO : bodyY, o ? 760 : sf ? 1250 : 640, { soft: sf, w: o ? 0.0095 : sf ? 0.0092 : 0.0165, mess: o ? 1.5 : 0.55, flow: down, len: (d, r) => (o ? (bald(d) > 0.3 ? 0 : 0.03 + 0.045 * r * r) : (sf ? 0.03 + 0.016 * r : 0.034 + 0.012 * r) + 0.02 * lobe(d, 0, 0.62, -1, 10)), lift: (_, r) => (o ? 0.35 + 1.0 * r : (sf ? 0.42 + 0.5 * r : 0.3 + 0.3 * r)), col: (d, r) => o ? [mixC(OROOT, GRIME, r), mixC(OLD, OTIP, r * 1.4)] : [mixC(YROOT, YEL, 0.7 + 0.3 * r), mixC(mixC(YEL, YTIP, 0.35 + 0.65 * r), YBEL, 0.7 * lobe(d, 0, -0.25, 1, 2))] }),
  head: sculpt(44, 30, o ? headO : headY, (d, p) => o ? mixC(OLD, mixC(SKIN, SKIN2, 0.3 + 0.5 * n3(p, 45)), Math.max(1.4 * lobe(d, 0, 1, 0.15, 5), 0.75 * bald(d), face(d) ? 0.55 : 0)) : mixC(mixC(YEL, YROOT, 0.12 - 0.2 * d.y), C("#ff8a4a"), 0.8 * smooth((Math.max(lobe(d, 0.74, -0.3, 0.6, 1), lobe(d, -0.74, -0.3, 0.6, 1)) - 0.945) / 0.045))),
  headF: fluff(o ? headO : headY, o ? 520 : sf ? 1150 : 560, { soft: sf, w: o ? 0.009 : sf ? 0.0085 : 0.0155, mess: o ? 1.7 : 0.6, flow: (d) => V(d.x * 0.35, -0.45, -0.9), len: (d, r) => (face(d) ? 0 : o ? (d.y > 0.72 || (d.y > 0.36 && d.z > 0.05) || bald(d) > 0.75 ? 0 : 0.03 + 0.06 * r * r) : sf ? 0.027 + 0.016 * r : 0.03 + 0.012 * r), lift: (_, r) => (o ? 0.5 + 1.2 * r : sf ? 0.45 + 0.5 * r : 0.3 + 0.35 * r), col: (_, r) => (o ? [mixC(OROOT, GRIME, r * 0.7), mixC(OLD, OTIP, r * 1.5)] : [mixC(YROOT, YEL, 0.7 + 0.3 * r), mixC(YEL, YTIP, 0.35 + 0.65 * r)]) }),
  wing: sculpt(18, 22, wingS(o), (d) => (o ? mixC(OLD, OROOT, 0.35 + 0.5 * n3(d, 6)) : mixC(YEL, YROOT, 0.3 + 0.4 * d.y))),
  wingF: fluff(wingS(o), o ? 130 : sf ? 260 : 130, { soft: sf, w: o ? 0.009 : sf ? 0.0085 : 0.014, mess: o ? 1.2 : 0.3, flow: () => V(0, -1, -0.35), len: (d, r) => (o && r < 0.3 ? 0 : 0.026 + 0.018 * r), lift: (_, r) => (o ? 0.3 + 0.8 * r : 0.18 + 0.2 * r), col: (_, r) => (o ? [OROOT, mixC(OLD, OTIP, r)] : [mixC(YROOT, YEL, 0.35 + 0.3 * r), mixC(YEL, YTIP, r)]) }),
  up: billG(o, false), low: billG(o, true),
}; });
const neckG = sculpt(20, 14, (d) => V(0.062 * d.x * (1 + 0.25 * d.y * d.y), 0.115 * d.y, 0.058 * d.z * (1 + 0.25 * d.y * d.y) * (1 + 0.05 * Math.sin(d.y * 22))), (d) => mixC(SKIN, SKIN2, 0.3 + 0.5 * Math.sin(d.y * 22)));
/** the curl on a newborn's head */
const CURL: Lock[] = [-1, 0, 1].map((i) => ({ p: [0.018 * i, 0.128, -0.01], d: [0.55 * i + 0.1, 1, 0.25 - 0.3 * Math.abs(i)], l: 0.075 - 0.014 * Math.abs(i), r: 0.0095, g: 0.35, bend: 1.1, s: 1.05 }));
const curlM = new THREE.MeshStandardMaterial({ color: "#ffd23a", vertexColors: true, roughness: 0.95 });
/* the old duck's hair, in head space */
const R = (i: number, k = 1) => (hash(i * 17.3 + k * 5.9) - 0.5) * 2;
const WISP: Lock[] = [...CURL.map((q, i) => ({ ...q, l: q.l * 1.5, r: 0.0052, g: 0.75, bend: 1.5, w: 0.014, s: 1 + 0.02 * i })), ...Array.from({ length: 4 }).map((_, i) => ({ p: [R(i) * 0.03, 0.13, R(i, 2) * 0.04] as V3, d: [R(i, 3) * 0.9, 1, R(i, 4) * 0.6] as V3, l: 0.07 + 0.04 * hash(i), r: 0.0042, g: 0.5, w: 0.012 })), ...Array.from({ length: 22 }).map((_, i) => { const s = i % 2 ? 1 : -1, u = Math.floor(i / 2) / 10; return { p: [s * 0.13, 0.055 - 0.09 * u, 0.02 - 0.1 * hash(i)] as V3, d: [s, 0.5 - 0.8 * u + 0.3 * R(i), -0.35 + 0.3 * R(i, 2)] as V3, l: 0.055 + 0.045 * hash(i * 3), r: 0.0095, g: 0.35, w: 0.012 }; })];
const BROW: Lock[] = Array.from({ length: 26 }).map((_, i) => { const s = i % 2 ? 1 : -1, u = Math.floor(i / 2) / 12; return { p: [s * (0.02 + 0.085 * u), 0.072 + 0.012 * Math.sin(u * 3) + 0.006 * R(i), 0.124 - 0.045 * u * u] as V3, d: [s * (0.45 + 1.1 * u), 0.55 - 0.5 * u + 0.25 * R(i, 2), 0.95 - 0.6 * u] as V3, l: 0.042 + 0.042 * u + 0.016 * hash(i), r: 0.0115, g: 0.55, bend: 1.4, w: 0.006, s: 1.12 }; });
const CHIN: Lock[] = Array.from({ length: 150 }).map((_, i) => { const row = i % 6, a = lerp(-1.3, 1.3, (Math.floor(i / 6) + 0.5 + 0.16 * row) / 25.8) + 0.05 * R(i), c = Math.max(0, Math.cos(a)); return { p: [0.112 * Math.sin(a) * (1 - 0.11 * row), -0.064 - 0.011 * row - 0.014 * c, 0.032 + 0.09 * c - 0.014 * row] as V3, d: [Math.sin(a) * 0.95 + 0.12 * R(i, 2), -0.35, 0.3 + 0.7 * c] as V3, l: (0.08 + 0.3 * c ** 2.4 + 0.008 * row) * (0.72 + 0.42 * hash(i * 5)), r: 0.0062 + 0.0042 * hash(i * 9), w: 0.017 + 0.012 * hash(i * 11), ph: 2.6 * a + 0.9 * R(i, 7), bend: 2.1, pull: 3.2 + 2.0 * hash(i * 4), s: i % 7 === 0 ? 0.66 : 0.84 + 0.26 * hash(i * 8) }; });
const KNOTS: Lock[] = [0, 1].map((i) => ({ p: [0.12, 0.084, -0.062], d: [0.9, 0.25 - 0.5 * i, -0.5 - 0.5 * i], l: 0.13 - 0.03 * i, r: 0.017, g: 0.75, bend: 1.1, w: 0.012, s: 0.8 }));
const bandM = new THREE.MeshStandardMaterial({ color: "#a8473a", vertexColors: true, roughness: 0.95 }), bandM2 = std("#8f3a30", 0.95);
/* cloth */
const bandG = (() => { const g = new THREE.TorusGeometry(0.136, 0.019, 8, 56); g.rotateX(Math.PI / 2); g.scale(1, 1.15, 0.985); g.deleteAttribute("uv"); const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), st = Math.abs(v.y) < 0.0085 ? C("#ddd0b4") : C("#b8463a"), k = mixC(st, C("#6d5138"), 0.28 + 0.45 * n3(v, 24)); c.set([k.r, k.g, k.b], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g; })();
const knit = (g: THREE.BufferGeometry, st: (v: THREE.Vector3) => boolean, bump: (v: THREE.Vector3) => number) => { g.deleteAttribute("uv"); const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), b = bump(v), k = (st(v) ? C("#f3e6cd") : C("#d92f2b")).multiplyScalar(0.72 + 0.3 * b); c.set([k.r, k.g, k.b], i * 3); v.addScaledVector(V().fromBufferAttribute(n, i), 0.006 * b); p.setXYZ(i, v.x, v.y, v.z); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
const scarfG = knit(new THREE.TorusGeometry(0.112, 0.036, 12, 96).rotateX(Math.PI / 2), (v) => Math.sin(Math.atan2(v.x, v.z) * 7) > 0.72, (v) => 0.5 + 0.5 * Math.cos(Math.atan2(v.x, v.z) * 30 + v.y * 60));
const tailG = knit(new THREE.BoxGeometry(0.066, 0.18, 0.022, 10, 34, 2).translate(0, -0.09, 0), (v) => (v.y < -0.135 && v.y > -0.15) || (v.y < -0.1 && v.y > -0.115), (v) => 0.5 + 0.5 * Math.cos(v.x * 420) * Math.sign(Math.cos(v.y * 260)));
const fringeG = merge(Array.from({ length: 6 }).map((_, i) => tint(put(ROD, [-0.0275 + 0.011 * i, -0.196, 0], [0.004, 0.036, 0.004], [0, 0, 0.12 * R(i)]), "#f3e6cd")));
const clothM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
const hatG = (() => { const g = new THREE.ConeGeometry(0.078, 0.185, 40, 26, true).toNonIndexed(); g.deleteAttribute("uv"); const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 3) { const m = V((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3), u = Math.atan2(m.x, m.z) / 6.2832 + m.y * 13, k = C(["#ff4f7d", "#fff1d6", "#36b6e8", "#fff1d6"][((Math.floor(u * 4) % 4) + 4) % 4]); for (let j = 0; j < 3; j++) c.set([k.r, k.g, k.b], (i + j) * 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return merge([g, ...Array.from({ length: 12 }).map((_, i) => tint(put(lowB, [0.022 * R(i), 0.098 + 0.02 * R(i, 2), 0.022 * R(i, 3)], 0.017), i % 2 ? "#ffd84a" : "#ffb52e")), ...Array.from({ length: 14 }).map((_, i) => tint(put(lowB, [0.077 * Math.cos(i * 0.4488), -0.092, 0.077 * Math.sin(i * 0.4488)], 0.0125), "#ffd84a"))]); })();
const paperM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });

type Q = Required<Omit<DuckProps, "look" | "stone" | "moss" | "at" | "ry" | "rx" | "rz" | "s">> & { stone: number };
const rig = (p: Q) => {
  const { t, age: a, push: ps, pant: pn, stone: st, walk: w, amt: A, tremble: tr, cane: cn, flap } = p;
  const br = Math.sin(t * 9.5) * pn, sh = tr * 0.007 * Math.sin(t * 61), sw = Math.sin(w), roll = A * 0.2 * sw * (1 - 0.35 * ps);
  const pitch = lerp(0, 0.3, a) + ps * lerp(0.36, 0.16, a) + 0.05 * br + 0.05 * A - 0.03 * st + 0.14 * cn * a, yaw = -0.1 * A * sw;
  const bp: V3 = [sh + 0.012 * A * -sw, 0.1 + 0.012 * A * Math.abs(sw) + 0.05 * ps + 0.012 * a, ps * 0.06 + 0.02 * a - 0.075 * a * ps], brt: V3 = [pitch, yaw, roll];
  const hp: V3 = lerpV(lerpV([0, 0.3, 0.05], [0, 0.262, 0.165], a), lerpV([0, 0.3, 0.07], [0, 0.268, 0.135], a), ps); hp[2] += 0.014 * A * Math.cos(2 * w); hp[1] += 0.007 * br;
  const hr: V3 = [-pitch + ps * 0.62 + lerp(0, 0.1, a) - 0.24 * st + 0.09 * br - 0.12 * pn + p.head[0], -yaw + 0.1 * st + p.head[1], -0.7 * roll + 0.17 * st + p.head[2]];
  const mat = (q: V3, r: V3, s: V3 = [1, 1, 1]) => new THREE.Matrix4().compose(V(...q), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(...s));
  const bs: V3 = [1 + 0.05 * br, 1 + 0.045 * br, 1 + 0.02 * br], mb = mat(bp, brt), mh = mb.clone().multiply(mat(hp, hr));
  const wing = [-1, 1].map((s) => { const f = flap * (1.25 + 0.75 * Math.sin(t * 52)); let th = lerp(0.62, 0.35, a) + 0.1 * A * Math.sin(w + 1) * s, ph = lerp(0.3, 0.2, a) + 0.05 * br + 0.06 * A; th = lerp(th, -2.05 - pitch * 0.6, ps); ph = lerp(ph, 0.1, ps); if (s > 0) { th = lerp(th, -1.15, cn); ph = lerp(ph, 0.28, cn); } return { s, r: [lerp(th, 0.1, Math.min(1, flap)), 0, s * (ph + f)] as V3, p: [s * lerp(0.136, 0.128, a), lerp(0.128, 0.15, a), lerp(0.02, 0.03, a) + 0.065 * ps] as V3 }; });
  const legs = [-1, 1].map((s) => {
    const lf = A * Math.max(0, s * sw), h = V(s * 0.066, 0.035, 0).applyMatrix4(mb), f: V3 = [s * lerp(0.068, 0.082, a) + sh * -0.6 * s, 0.045 * lf, -0.066 * A * s * Math.cos(w) + ps * (s > 0 ? -0.06 : -0.17) + 0.012];
    const j: V3 = [f[0], f[1] + 0.028, f[2]], kn: V3 = [lerp(h.x, j[0], 0.5) + s * 0.012 * a, lerp(h.y, j[1], 0.5), lerp(h.z, j[2], 0.5) + 0.02 * a + 0.01 + 0.03 * lf + tr * 0.008 * Math.sin(t * 57 + s)];
    return { s, h: [h.x, h.y, h.z] as V3, kn, j, f, rx: 0.5 * lf + ps * (s > 0 ? 0.1 : 0.32) };
  });
  const tip = V(...wing[1].p).add(V(0, -0.13, 0).applyEuler(new THREE.Euler(...wing[1].r))).applyMatrix4(mb);
  return { bp, brt, bs, hp, hr, mb, mh, wing, legs, tip: [tip.x, tip.y, tip.z] as V3, br };
};

const Eyes: React.FC<{ old: boolean; look: [number, number]; shut: number }> = ({ old, look, shut }) => {
  const lid = clamp01(lerp(old ? 0.5 : 0, 1, shut));
  return (
    <>{[-1, 1].map((s) => (
      <group key={s} position={old ? [s * 0.062, 0.026, 0.104] : [s * 0.066, 0.02, 0.1]} rotation={[-0.06, s * 0.36, 0]}>
        <mesh geometry={BALL} material={old ? dm.whiteO : dm.white} scale={[0.05, 0.061, 0.043]} />
        <group position={[look[0] * 0.013 - s * 0.006, look[1] * 0.017, 0.028]} rotation={[-look[1] * 0.3, look[0] * 0.3, 0]}>
          <mesh geometry={BALL} material={old ? dm.irisO : dm.iris} scale={[0.036, 0.043, 0.0165]} />
          <mesh geometry={BALL} material={dm.pupil} position={[0, 0, 0.0035]} scale={[0.0265, 0.033, 0.0155]} />
          <mesh geometry={BALL} material={dm.dot} position={[0.011, 0.015, 0.0145]} scale={[0.0095, 0.011, 0.006]} /><mesh geometry={BALL} material={dm.dot} position={[-0.01, -0.013, 0.0155]} scale={0.0045} />
        </group>
        <group rotation={[0, 0, old ? s * -0.3 : 0]}>
          <group rotation={[lerp(-1.15, 1.5, lid), 0, 0]}><mesh geometry={HALF} material={old ? dm.lidO : dm.lid} scale={old ? [0.056, 0.067, 0.0535] : [0.0535, 0.0645, 0.0475]} /></group>
          {old && <><mesh geometry={BALL} material={dm.bag} position={[0, -0.05, 0.022]} rotation={[0.5, 0, 0]} scale={[0.042, 0.016, 0.022]} /><mesh geometry={BALL} material={dm.bag2} position={[0, -0.0675, 0.015]} rotation={[0.6, 0, 0]} scale={[0.034, 0.0095, 0.017]} /></>}
        </group>
      </group>
    ))}</>
  );
};
const HALF = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);

const DuckFlesh: React.FC<{ p: Q; r: ReturnType<typeof rig>; look: [number, number] }> = ({ p, r, look }) => {
  const old = p.age >= 0.5, g = D[old ? 1 : p.stone > 0.5 ? 2 : 0], lm = old ? dm.legO : dm.leg, op = Math.max(p.open, 0.75 * p.pant), wag = 0.55 * p.amt * Math.sin(2 * p.walk);
  const lag = p.walk - 1.1, beardSway = (u: number, i: number): V3 => [u * (0.5 * p.amt * -Math.sin(lag - u * 0.8) + 0.035 * Math.sin(p.t * 2.1 + i * 0.4) + 0.05 * Math.sin(p.t * 9.5 - 1.2 - u) * p.pant), 0, u * (0.16 * p.amt * Math.cos(2 * lag) + 0.06 * r.br + 0.1)];
  return (
    <>
      {r.legs.map((l) => <group key={l.s}><Bone a={l.h} b={l.kn} r={old ? 0.0115 : 0.0155} m={lm} /><Bone a={l.kn} b={l.j} r={old ? 0.0105 : 0.0145} m={lm} /><mesh geometry={BALL} material={lm} position={l.kn} scale={old ? 0.021 : 0.0155} castShadow /><mesh geometry={footG} material={lm} position={l.f} rotation={[l.rx, l.s * 0.22, 0]} castShadow receiveShadow /></group>)}
      <group position={r.bp} rotation={r.brt}>
        <group position={[0, 0.105, 0]} scale={r.bs} rotation={[0, 0.25 * wag, 0]}><mesh geometry={g.body} material={old ? dm.skin : dm.down} castShadow receiveShadow /><mesh geometry={g.bodyF} material={dm.tuft} castShadow receiveShadow /></group>
        {r.wing.map((w) => <group key={w.s} position={w.p} rotation={w.r} scale={[w.s, 1 + 0.45 * p.push, 1]}><mesh geometry={g.wing} material={old ? dm.skin : dm.down} castShadow receiveShadow /><mesh geometry={g.wingF} material={dm.tuft} castShadow /></group>)}
        {old && <mesh geometry={neckG} material={dm.skin} position={[r.hp[0] * 0.5, lerp(0.15, r.hp[1], 0.42), lerp(0.05, r.hp[2], 0.55)]} rotation={[0.85, 0, 0]} castShadow />}
        <group position={r.hp} rotation={r.hr}>
          <mesh geometry={g.head} material={old ? dm.skin : dm.down} castShadow receiveShadow /><mesh geometry={g.headF} material={dm.tuft} castShadow receiveShadow />
          <Eyes old={old} look={look} shut={p.blink} />
          <group position={[0, -0.046, 0.135]}>
            <mesh geometry={g.up} material={dm.bill} position={[0, 0.004, 0.025]} rotation={[-0.12 * op, 0, 0]} castShadow />
            {[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={dm.inside} position={[s * 0.015, 0.033, 0.036]} rotation={[0.35, 0, s * 0.3]} scale={[0.0035, 0.002, 0.006]} />)}
            {op > 0.03 && <mesh geometry={BALL} material={dm.inside} position={[0, -0.008 - 0.012 * op, 0.004]} scale={[0.04, 0.007 + 0.022 * op, 0.034]} />}
            <group position={[0, -0.008, -0.02]} rotation={[0.01 + 0.68 * op, 0, 0]}><mesh geometry={g.low} material={dm.bill} position={[0, 0, 0.045]} castShadow />{op > 0.03 && <mesh geometry={BALL} material={dm.tongue} position={[0, 0.012, 0.048 + 0.02 * p.pant]} scale={[0.026, 0.008, 0.036]} />}</group>
            {p.pant > 0.03 && <group position={[0.02, -0.03 - 0.02 * op, 0.075]} rotation={[0.35 + 0.12 * r.br, 0, 0.12]}><mesh geometry={BALL} material={dm.tongue} position={[0, -0.034 * p.pant, 0]} scale={[0.02, 0.044 * p.pant, 0.0085]} castShadow /></group>}
          </group>
          {old ? <><mesh geometry={bandG} material={dm.band} position={[0, 0.079, -0.006]} rotation={[-0.16, 0, 0.05]} scale={[0.93, 1, 0.93]} castShadow /><Hair locks={KNOTS} mat={bandM} sway={(u, i) => [0.3 * u * Math.sin(p.t * 4 + i) * (0.3 + p.pant + p.amt), 0, -0.5]} /><mesh geometry={BALL} material={bandM2} position={[0.118, 0.085, -0.058]} scale={[0.02, 0.022, 0.024]} castShadow /><Hair locks={BROW} mat={dm.hair} /><Hair locks={WISP} mat={dm.hair} sway={(u) => [0.15 * u * Math.sin(p.t * 3), 0, 0]} /></> : <Hair locks={CURL} mat={curlM} sway={(u) => [0.3 * u * Math.sin(2 * p.walk) * p.amt, 0, 0]} />}
        </group>
      </group>
      {old && <Hair locks={CHIN} mat={dm.hair} m={r.mh} sway={beardSway} floor={0.004} solid={[{ c: (() => { const c = V(0, 0.105, 0).applyMatrix4(r.mb); return [c.x, c.y, c.z] as V3; })(), r: [0.14, 0.125, 0.17] }]} />}
    </>
  );
};
export const Duck: React.FC<DuckProps> = ({ t, at, ry = 0, rx = 0, rz = 0, s = 1, stone = 0, moss = 0, age = 0, look, blink = 0, open = 0, walk = 0, amt = 0, flap = 0, squash = 1, push = 0, pant = 0, tremble = 0, hat = 0, scarf = 0, cane = 0, head = [0, 0, 0] }) => {
  const st = clamp01(stone), p: Q = { t: st > 0.98 ? 0 : t, age, blink, open: Math.max(open, 0.0), walk, amt, flap, squash, push, pant, tremble, hat, scarf, cane, head, stone: st }, r = rig(p);
  const lk: [number, number] = look ?? [0.05 * st, 0.8 * st], old = age >= 0.5, q = Math.sqrt(1 / squash);
  const flesh = <DuckFlesh p={p} r={r} look={lk} />;
  return (
    <group position={at} rotation={[rx, ry, rz, "YXZ"]} scale={[s * q, s * squash, s * q]}>
      {stone > 0 ? <Petrify k={st} moss={moss} offset={at}>{flesh}</Petrify> : flesh}
      {st > 0.02 && !old && (
        <group position={r.bp} rotation={r.brt}><group position={r.hp} rotation={r.hr}>{[-1, 1].map((d) => ( // drilled pupils, the way sculptors do it: darker than any stone colour can go
          <group key={d} position={[d * 0.066, 0.02, 0.1]} rotation={[-0.06, d * 0.36, 0]} scale={[1, Math.max(0.02, 1 - blink), 1]}><group position={[lk[0] * 0.013 - d * 0.006, lk[1] * 0.017, 0.0285]} rotation={[-lk[1] * 0.3, lk[0] * 0.3, 0]} scale={[1, 1, 0.4 + 0.6 * st]}>
            <mesh geometry={BALL} material={holeM} scale={[0.0375 * st, 0.0445 * st, 0.0185]} /><mesh geometry={BALL} material={chipM} position={[0.012, 0.016, 0.0155]} scale={[0.0105 * st, 0.012 * st, 0.006]} /><mesh geometry={BALL} material={chipM} position={[-0.011, -0.015, 0.0165]} scale={0.005 * st} />
          </group></group>
        ))}</group></group>
      )}
      {(hat > 0.01 || scarf > 0.01) && (
        <group position={r.bp} rotation={r.brt}>
          {scarf > 0.01 && (
            <group position={lerpV([0, 0.2, 0.035], [0, 0.205, 0.085], age)} rotation={[lerp(0.12, 0.5, age), 0, -0.05]} scale={[scarf * lerp(1, 0.86, age), lerp(1.15, 1, age) * scarf, scarf * lerp(1, 0.86, age)]}>
              <mesh geometry={scarfG} material={clothM} castShadow receiveShadow />
              {[0, 1].map((i) => <group key={i} position={[0.062 + 0.012 * i, -0.012, 0.118 - 0.01 * i]} rotation={[-0.2 - lerp(0, 0.6, age) + 0.05 * i, 0.35, (i ? 0.32 : -0.06) + 0.05 * Math.sin(t * 2.3 + i)]} scale={[0.95, i ? 0.72 : 0.95, 1]}><mesh geometry={tailG} material={clothM} castShadow receiveShadow /><mesh geometry={fringeG} material={clothM} position={[0, 0, 0]} castShadow /></group>)}
              <mesh geometry={BALL} material={KNOT} position={[0.066, 0, 0.115]} scale={[0.036, 0.034, 0.028]} castShadow />
            </group>
          )}
          {hat > 0.01 && <group position={r.hp} rotation={r.hr}><group position={[0.03, 0.128, 0.012]} rotation={[0.02, 0, -0.24]} scale={hat}><mesh geometry={hatG} material={paperM} position={[0, 0.08, 0]} castShadow receiveShadow /></group></group>}
        </group>
      )}
      {cane > 0.01 && (() => { const a = r.tip, b: V3 = [a[0] + 0.03, 0, a[2] + 0.045], up: V3 = [a[0] - 0.012, a[1] + 0.045, a[2] - 0.012], tp = lerpV(b, up, cane); return <><Bone a={b} b={tp} r={0.0085} m={dm.twig} /><Bone a={lerpV(b, tp, 0.62)} b={add(lerpV(b, tp, 0.8), [0.045, 0.01, 0.01])} r={0.005} m={dm.twig} /><mesh geometry={BALL} material={dm.leaf} position={add(lerpV(b, tp, 0.8), [0.066, 0.018, 0.012])} rotation={[0.3, 0, 0.5]} scale={[0.024, 0.004, 0.013]} /></>; })()}
      {pant > 0.3 && old && [0, 1, 2, 3].map((i) => { const u = (t * 1.15 + i * 0.27) % 1, sd = i % 2 ? 1 : -1, h = V(sd * 0.12, 0.1, 0.02).applyMatrix4(r.mh); return <mesh key={i} geometry={BALL} material={dm.sweat} position={[h.x + sd * 0.14 * u, h.y + 0.12 * u - 0.3 * u * u, h.z + 0.02 * i]} scale={0.0125 * pant * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05))} />; })}
    </group>
  );
};
const holeM = std("#19181b", 0.55), chipM = std("#e9e6de", 0.7);
const KNOT = std("#c92a27", 1);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* ================================================= PIP'S BEARD ================================================= */
const beardM = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.92 });
const onPip = (x: number, y: number, o = 1): V3 => { const z = Math.sqrt(Math.max(0.02, 1 - (x / 0.5) ** 2 - (y / 0.46) ** 2)); return [x * o, y * o, 0.48 * z * o]; };
/** along the jaw: u -1..1 ear to ear, v 0..1 from the mouth's edge down under the chin */
const jaw = (u: number, v: number): V3 => { const a = Math.abs(u); return onPip(u * lerp(0.4, 0.3, v), lerp(-0.268 + 0.3 * a ** 2.6, -0.4 + 0.12 * a ** 2, v), 0.985); };
const LOCKS: Lock[] = Array.from({ length: 116 }).map((_, i) => { const row = i % 4, u = lerp(-1, 1, (Math.floor(i / 4) + 0.5 + 0.5 * (row % 2)) / 29.5), a = Math.abs(u), p = jaw(u, row / 3.4), n = V(p[0] / 0.25, p[1] / 0.21, p[2] / 0.23).normalize(); return { p, d: [n.x * 1.1, n.y * 0.4 - 0.45, n.z * 1.0] as V3, l: (0.46 - 0.3 * a ** 1.5 + 0.03 * row) * (0.86 + 0.28 * hash(i * 5.3)), r: 0.034 - 0.008 * a, w: 0.026, ph: 3.4 * u + 0.8 * R(i, 7), bend: 2.0, s: 0.82 + 0.3 * hash(i * 2.7) }; });
const STUB = (() => { const l: THREE.BufferGeometry[] = [], cone = new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0); for (let i = 0; i < 230; i++) { const u = 2 * ((i * 0.618) % 1) - 1, v = -0.1 + 1.25 * hash(i * 3.7), p = i < 34 ? onPip((i - 16.5) * 0.0105, -0.072 - 0.0011 * (i - 16.5) ** 2 * 0.09 + 0.012 * R(i), 1.0) : jaw(u, v), n = V(p[0] / 0.25, p[1] / 0.21, p[2] / 0.23).normalize().add(V(0.25 * R(i, 5), -0.55, 0.1 * R(i, 6))).normalize(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n)); l.push(put(cone, p, [0.0068, 0.04 + 0.02 * hash(i), 0.0068], [e.x, e.y, e.z])); } return tint(merge(l), "#ffffff"); })();
const MOUS: Lock[] = Array.from({ length: 18 }).map((_, i) => { const s = i % 2 ? 1 : -1, u = Math.floor(i / 2) / 8; return { p: onPip(s * (0.012 + 0.075 * u), -0.066 - 0.012 * u + 0.008 * R(i), 1.0), d: [s * (1 + 0.3 * u), 0.12 - 0.3 * u + 0.12 * R(i, 2), 0.42] as V3, l: 0.13 + 0.05 * u, r: 0.021, g: 0.5, bend: 1.25, w: 0.01, s: 0.95 + 0.2 * hash(i) }; });
const PBROW: Lock[] = Array.from({ length: 22 }).map((_, i) => { const s = i % 2 ? 1 : -1, u = Math.floor(i / 2) / 10, y = 0.292 + 0.028 * Math.sin(u * 3.1) + 0.007 * R(i); return { p: [s * (0.065 + 0.17 * u), y, 0.475 - 0.08 * u - 0.06 * (y - 0.29)] as V3, d: [s * (0.75 + 0.5 * u), 0.6 - 0.4 * u + 0.15 * R(i, 2), 0.55] as V3, l: 0.075 + 0.05 * u, r: 0.02, g: 0.3, w: 0.008, s: 1.05 }; });
const HAIRC = [C("#6e4120"), C("#9a6a3e"), C("#bfae93"), C("#e6dfd0")];
const nestG = merge([...Array.from({ length: 58 }).map((_, i) => { const a = i * 2.4, r = 0.068 + 0.022 * hash(i * 3), y = 0.05 * hash(i * 7) - 0.018; return tint(put(ROD, [r * Math.cos(a), y + 0.55 * (r - 0.068), r * Math.sin(a)], [0.0045, 0.1 + 0.05 * hash(i), 0.0045], [Math.PI / 2 + 0.35 * R(i), 0, a + Math.PI * 0 + 0.3 * R(i, 2)]), ["#8a6236", "#a97f4a", "#6f4c29", "#c39a5e"][i % 4]); }), tint(put(lowB, [0, -0.012, 0], [0.076, 0.028, 0.076]), "#5f4123")]);
const nestR = nestG; // sticks lie round the rim
const eggG = sculpt(18, 14, (d) => V(0.034 * d.x * (1 - 0.12 * d.y), 0.045 * d.y, 0.034 * d.z * (1 - 0.12 * d.y)), (_, p) => (n3(p, 170, 2) > 0.95 ? C("#5f8f9c") : C("#a9dfe6")));
const eggM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), snowM = std("#eef3f8", 0.85), petalM = new THREE.MeshStandardMaterial({ color: "#ff9fc4", roughness: 0.7, side: THREE.DoubleSide });
const beardLen = (k: number) => (k < 0.2 ? 0 : k < 0.35 ? lerp(0.12, 0.42, (k - 0.2) / 0.15) : k < 0.7 ? lerp(0.42, 0.84, (k - 0.35) / 0.35) : lerp(0.84, 1.06, (k - 0.7) / 0.3));
/** goes in Fruit's `hat` slot. `lean` (optional) = the body's rx, so a long beard hangs straight down while he pushes */
export const PipBeard: React.FC<{ t: number; k: number; snow?: number; blossom?: number; wind?: number; lean?: number }> = ({ t, k, snow = 0, blossom = 0, wind = 0, lean = 0 }) => {
  if (k <= 0.01) return null;
  const x = clamp01(k) * 3, i = Math.min(2, Math.floor(x)); beardM.color.copy(HAIRC[i]).lerp(HAIRC[i + 1], x - i);
  const L = beardLen(k), m = smooth((k - 0.12) / 0.3), gust = wind * (0.55 + 0.45 * Math.sin(t * 3.1) + 0.2 * Math.sin(t * 7.3)), front = 0.46 * L; // how low the beard hangs
  const sway = (u: number, j: number): V3 => [u * (gust * 0.9 + 0.05 * Math.sin(t * 1.9 - u * 1.4) + 0.16 * wind * Math.sin(t * 8 - u * 3 + j * 0.5)), 0, u * (0.12 * wind * Math.sin(t * 5 - u * 2)) + Math.tan(Math.min(1.1, lean)) * 1];
  const spot = (a: number, d: number): V3 => { const y = -0.27 - d * front; return [a * lerp(0.3, 0.09, d) + gust * 0.35 * d * d * L, y, lerp(0.5, 0.41, d) + 0.035 - 0.25 * a * a * (1 - d) + d * front * Math.tan(Math.min(1.1, lean))]; };
  return (
    <group>
      <mesh geometry={STUB} material={beardM} scale={[1, 1, 1].map((q) => q * lerp(0.975, 1, clamp01(k * 9))) as V3} visible={k < 0.45} />
      {L > 0.02 && <Hair locks={LOCKS} mat={beardM} grow={L} thick={lerp(0.62, 1.12, clamp01(L / 1.3))} sway={sway} solid={[{ c: [0, 0, 0], r: [0.5, 0.46, 0.48] }]} />}
      {m > 0.02 && <><Hair locks={MOUS} mat={beardM} grow={lerp(0.35, 1.12, m)} thick={lerp(0.5, 1.05, m)} sway={(u) => [0.25 * u * gust, 0, 0]} /><Hair locks={PBROW} mat={beardM} grow={lerp(0.3, 1.15, smooth((k - 0.2) / 0.6))} thick={lerp(0.45, 1.15, smooth((k - 0.2) / 0.6))} /></>}
      {k > 0.85 && <group position={add(spot(0.42, 0.42), [0, 0, 0.03])} rotation={[0.42, 0, -0.14]} scale={1.18 * clamp01(spring01((k - 0.85) * 8, 1.2, 0.5))}><mesh geometry={nestR} material={clothM} castShadow receiveShadow /><mesh geometry={eggG} material={eggM} position={[0, 0.036, 0]} rotation={[0.25, 0, 0.3]} castShadow /></group>}
      {snow > 0.02 && Array.from({ length: 22 }).map((_, j) => { const p = j < 15 ? spot(1.7 * (hash(j * 3.3) - 0.5), 0.05 + 0.8 * hash(j * 5.9)) : j < 19 ? ([(j % 2 ? 1 : -1) * (0.11 + 0.09 * hash(j)), 0.345, 0.45 - 0.2 * hash(j) * 0.3] as V3) : ([(j - 20) * 0.12, 0.455 - 0.03 * Math.abs(j - 20), 0.02 + 0.03 * R(j)] as V3), e = snow * (j < 19 ? 0.022 + 0.022 * hash(j * 7) : 0.1), bk = j < 15 && L < 0.1; return bk ? null : <mesh key={j} geometry={BALL} material={snowM} position={p} scale={[e * 1.35, e * (j < 19 ? 0.8 : 0.42), e]} castShadow />; })}
      {blossom > 0.02 && Array.from({ length: 11 }).map((_, j) => { const p = j < 8 ? spot(1.5 * (hash(j * 4.1 + 2) - 0.5), 0.1 + 0.75 * ((j * 0.37) % 1)) : ([[-0.2, 0.36, 0.42], [0.05, 0.46, 0.2], [0.28, 0.4, 0.2]][j - 8] as V3); return <mesh key={j} geometry={PETAL} material={petalM} position={add(p, [0, 0, 0.045])} rotation={[-0.5 + R(j), R(j, 2), j * 1.3]} scale={0.062 * clamp01(blossom * 11 - j) * (0.85 + 0.3 * hash(j))} castShadow />; })}
    </group>
  );
};
const PETAL = (() => { const s = new THREE.Shape(); s.moveTo(0, -1); s.bezierCurveTo(0.95, -0.5, 0.95, 0.7, 0.28, 0.95); s.lineTo(0, 0.72); s.lineTo(-0.28, 0.95); s.bezierCurveTo(-0.95, 0.7, -0.95, -0.5, 0, -1); const g = new THREE.ShapeGeometry(s, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.35 * (p.getX(i) ** 2 + 0.4 * p.getY(i) ** 2)); g.computeVertexNormals(); return g; })();

/* ---------------- carved faces: the stone shader cannot go dark, so pupils and mouths get a drilled hole that is only there while they are stone ---------------- */
const carve = (c: string) => { const u = { ...stoneUniforms(), uC: { value: C(c) } }; return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: "varying vec3 vW; varying vec3 vN; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }", fragmentShader: `${STONE_GLSL} uniform vec3 uC; varying vec3 vW; varying vec3 vN; void main(){ if(stoneK(vW)<0.55) discard; gl_FragColor=vec4(uC*(0.55+0.45*max(0.0,dot(normalize(vN),normalize(vec3(0.4,0.8,0.5)))))*(0.8+0.3*sn3(vW*40.0)),1.0); }` }); };
type Carve = { hole: THREE.ShaderMaterial; chip: THREE.ShaderMaterial };
const newCarve = (): Carve => ({ hole: carve("#201e20"), chip: carve("#a39d92") });
const FREE = newCarve();
const HALFDISC = new THREE.CircleGeometry(1, 24, Math.PI, Math.PI), DISC = new THREE.CircleGeometry(1, 24), PEA = new THREE.SphereGeometry(1, 16, 12);
const Carved: React.FC<{ p: Partial<PipPose>; m?: Carve }> = ({ p, m = FREE }) => {
  const f = p.fear ?? 0, mo = p.mouth ?? 0.2;
  return (
    <>
      {[-1, 1].map((s) => <group key={s} position={[s * 0.15, 0.12, 0.37]} rotation={[0, s * 0.18, 0]}><group position={[(p.lookX ?? 0) * 0.045, (p.lookY ?? 0) * 0.05, 0.097]} scale={[1 - 0.38 * f, 1 - 0.38 * f, 1]}><mesh geometry={PEA} material={m.hole} scale={[0.066, 0.077, 0.038]} /><mesh geometry={PEA} material={m.chip} position={[0.024, 0.032, 0.03]} scale={[0.019, 0.021, 0.012]} /></group></group>)}
      <group position={[0, -0.12, 0.462]} rotation={[-0.28, 0, 0]}>{f < 0.5 ? <mesh geometry={HALFDISC} material={m.hole} position={[0, 0, 0.0012]} scale={[0.13, lerp(0.05, 0.14, mo), 1]} /> : <mesh geometry={DISC} material={m.hole} position={[0, -lerp(0.04, 0.08, mo), 0.0012]} scale={[0.077, lerp(0.05, 0.11, mo), 1]} />}</group>
    </>
  );
};
/** Fruit whose face stays readable as stone */
const Town: React.FC<React.ComponentProps<typeof Fruit> & { m?: Carve }> = ({ m, hat, ...o }) => <Fruit {...o} hat={<>{hat}<Carved p={o.pose ?? {}} m={m} /></>} />;

/* ================================================= THE TOWN ================================================= */
/** the same people with far fewer triangles: they are never close */
const cheap = new Map<string, THREE.BufferGeometry>();
const Lite: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const g = useRef<THREE.Group>(null);
  useLayoutEffect(() => g.current!.traverse((o) => {
    const m = o as THREE.Mesh, q = m.geometry as THREE.SphereGeometry; if (!m.isMesh || q.type !== "SphereGeometry" || q.userData.cheap || q.parameters.widthSegments < 28) return;
    const p = q.parameters, w = p.widthSegments >= 60 ? 28 : p.widthSegments >= 40 ? 20 : 14, h = Math.max(6, Math.round((w * p.heightSegments) / p.widthSegments)), k = `${w},${h},${p.thetaLength},${p.phiLength}`;
    let c = cheap.get(k); if (!c) { c = new THREE.SphereGeometry(1, w, h, 0, p.phiLength, 0, p.thetaLength); c.userData.cheap = true; cheap.set(k, c); } m.geometry = c;
  }));
  return <group ref={g}>{children}</group>;
};
export const FOLK_AT: Record<string, V3> = { baker: [2.1, 0, -1.5], post: [-2.0, 0, -0.6], gran: [-3.0, 0, -2.6], kid: [2.9, 0, 0.4], cop: [-1.5, 0, -4.4], chef: [1.4, 0, -4.6], dog: [-1.1, 0, 0.9] };
const PY = 0.735; // body centre of a standing person
const body = (w: string, o: Partial<Bod> & { d?: V3 } = {}): Bod => { const a = FOLK_AT[w], d = o.d ?? [0, 0, 0]; return { c: [a[0] + d[0], PY + d[1], a[2] + d[2]], ry: o.ry, rx: o.rx, rz: o.rz }; };
const doughG = sculpt(40, 14, (d) => { const h = Math.hypot(d.x, d.z), a = Math.atan2(d.x, d.z), w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 7); return V(0.42 * d.x * w, 0.03 * d.y * (1 + 0.8 * h ** 6) - 0.17 * h * h * (1 + 0.35 * Math.sin(a * 4 + 0.6)), 0.42 * d.z * w); }, (d) => mixC(C("#f3e2bd"), C("#dcc190"), Math.hypot(d.x, d.z) ** 4));
const vcol = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
const letterG = merge([tint(rbox(0.27, 0.18, 0.016, 0.006), "#f2e8d2"), tint(put(BOX, [-0.055, 0.035, 0.01], [0.15, 0.007, 0.004], [0, 0, -0.62]), "#b9a884"), tint(put(BOX, [0.055, 0.035, 0.01], [0.15, 0.007, 0.004], [0, 0, 0.62]), "#b9a884"), ell([0, -0.012, 0.011], [0.022, 0.022, 0.006], "#d23b32")]);
const benchG = merge([[0, 0.4, 0.12], [0, 0.4, -0.06], [0, 0.4, 0.3]].map((p) => tint(put(rbox(1.45, 0.05, 0.15, 0.02), p as V3), "#9c6a3d")).concat([0.62, 0.82].map((y) => tint(put(rbox(1.45, 0.13, 0.045, 0.02), [0, y, -0.18 - (y - 0.6) * 0.2], 1, [-0.18, 0, 0]), "#9c6a3d")), [-0.6, 0.6].flatMap((x) => [tint(put(BOX, [x, 0.2, 0.26], [0.06, 0.4, 0.06]), "#3b4a45"), tint(put(BOX, [x, 0.45, -0.17], [0.06, 0.9, 0.06], [-0.1, 0, 0]), "#3b4a45"), tint(put(BOX, [x, 0.36, 0.05], [0.05, 0.05, 0.46]), "#3b4a45")])));
const sackG = sculpt(16, 12, (d) => V(0.11 * d.x * (1 - 0.2 * d.y), 0.13 * d.y + (d.y > 0.7 ? 0.02 * Math.sin(Math.atan2(d.x, d.z) * 6) : 0), 0.09 * d.z), (d) => C(d.y > 0.75 ? "#6d4c2c" : "#c79a62"));
const kiteG = merge([(() => { const g = new THREE.BufferGeometry(); const p: V3[] = [[0, 0.44, 0], [0.31, 0.1, -0.03], [0, -0.5, 0], [-0.31, 0.1, -0.03], [0, 0.1, 0.05]], F = [[0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0]], P: number[] = [], K: number[] = []; F.forEach((f, i) => { [f, [f[0], f[2], f[1]]].forEach((q) => q.forEach((j) => { const c = C(i % 2 ? "#ffd23f" : "#ff5a4d"); P.push(...p[j]); K.push(c.r, c.g, c.b); })); }); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g; })(), tint(put(ROD, [0, -0.03, -0.01], [0.012, 0.94, 0.012]), "#7a4a2a"), tint(put(ROD, [0, 0.1, -0.03], [0.011, 0.62, 0.011], [0, 0, Math.PI / 2]), "#7a4a2a")]);
const bowG = merge([ell([-0.05, 0, 0], [0.05, 0.03, 0.012], "#36a6e8", [0, 0, 0.5]), ell([0.05, 0, 0], [0.05, 0.03, 0.012], "#36a6e8", [0, 0, -0.5]), ell([0, 0, 0], 0.017, "#ffd23f")]);
const helmG = merge([ell([0, 0.1, 0], [0.31, 0.34, 0.32], "#22305c"), tint(put(CYL, [0, 0.0, 0.02], [0.37, 0.035, 0.4]), "#22305c"), tint(put(CYL, [0, 0.075, 0], [0.318, 0.05, 0.328]), "#141a33"), ell([0, 0.45, 0], [0.045, 0.05, 0.045], "#e3b54a"), ell([0, 0.2, 0.3], [0.085, 0.095, 0.03], "#e3b54a", [-0.35, 0, 0])]);
const whistleG = merge([ell([0, 0, 0.05], [0.05, 0.05, 0.032], "#e3b54a"), tint(put(BOX, [0, 0.03, 0.0], [0.045, 0.04, 0.13]), "#e3b54a"), ell([0, 0.0, 0.085], [0.02, 0.02, 0.03], "#3a2a10")]);
const tallHatG = merge([tint(put(CYL, [0, 0.06, 0], [0.27, 0.14, 0.27]), "#f4ecda"), ...Array.from({ length: 12 }).map((_, i) => tint(put(ROD, [0.215 * Math.cos(i * 0.5236), 0.3, 0.215 * Math.sin(i * 0.5236)], [0.065, 0.42, 0.065], [0.12 * Math.sin(i * 0.5236), 0, -0.12 * Math.cos(i * 0.5236)]), "#f4ecda")), ell([0, 0.51, 0], [0.31, 0.1, 0.31], "#f4ecda")]);
const plateG = merge([tint(new THREE.LatheGeometry([[0.0, 0], [0.11, 0], [0.125, 0.012], [0.21, 0.045], [0.215, 0.052], [0.205, 0.054], [0.12, 0.024], [0, 0.02]].map((q) => new THREE.Vector2(q[0], q[1])), 22), "#efe7d6"), tint(put(new THREE.TorusGeometry(0.205, 0.0075, 5, 26).rotateX(Math.PI / 2), [0, 0.052, 0]), "#3f8fd8")]);
const Plates: React.FC<{ n: number; wob: number; a: number; lag: V3 }> = ({ n, wob, a, lag }) => {
  const r = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = V(), up = V(0, 1, 0); for (let i = 0; i < n; i++) { const u = i / n, lx = 0.42 * Math.sin(u * 4.6) + u * (0.55 * wob * Math.sin(a * 5.2 - u * 2.6) + lag[0]), lz = u * 0.2 * wob * Math.sin(a * 4.1 - u * 2); q.setFromEuler(new THREE.Euler(lz, i * 1.9, -lx)); m.compose(p, q, V(1, 1, 1)); r.current!.setMatrixAt(i, m); p.add(up.clone().applyEuler(new THREE.Euler(lz, 0, -lx * 0.95)).multiplyScalar(0.06)); } r.current!.instanceMatrix.needsUpdate = true; });
  return <instancedMesh ref={r} args={[plateG, vcol, n]} castShadow receiveShadow frustumCulled={false} />;
};
/* the dog: one stretched leap */
const DF = "#c98645", DC = "#f1dcb8", DB = "#7d4a22";
const dogBodyG = sculpt(26, 18, (d) => V(0.145 * d.x * (1 + 0.14 * d.z), 0.148 * d.y * (0.9 + 0.22 * d.z) + 0.02 * d.z * d.z, 0.31 * d.z), (d) => C(d.y < -0.45 ? DC : lobe(d, 0.5, 0.8, -0.3, 6) > 0.4 ? DB : DF));
const dogHeadG = merge([ell([0, 0, 0], [0.135, 0.125, 0.135], DF), ell([0, -0.035, 0.13], [0.078, 0.058, 0.1], DC), ell([0, 0.0, 0.228], [0.034, 0.027, 0.024], "#1a1216"), ell([0.055, 0.07, 0.08], [0.058, 0.055, 0.05], DB)]);
const dogEyeG = merge([-1, 1].flatMap((s) => [ell([s * 0.058, 0.05, 0.105], [0.04, 0.048, 0.032], "#fbf7ec"), ell([s * 0.055, 0.053, 0.13], [0.021, 0.026, 0.014], "#15101a"), ell([s * 0.049, 0.064, 0.143], 0.0065, "#ffffff")]));
const dogEarG = sculpt(14, 12, (d) => V(0.052 * d.x, 0.135 * d.y + 0.12, 0.022 * d.z), () => C(DB)), pawG = sculpt(12, 8, (d) => V(0.042 * d.x, 0.03 * d.y, 0.055 * d.z), () => C(DC)), sausG = merge([0, 1, 2, 3, 4].map((i) => ell([0, 0, 0.13 * i + 0.06], [0.036, 0.036, 0.072], i % 2 ? "#b5452f" : "#c9573a", [0.3 * Math.sin(i * 1.7), 0, 0])));
const puffG = merge([[0, 0.06, 0, 0.125], [0.13, 0.04, 0.02, 0.085], [-0.13, 0.045, 0.0, 0.09], [0.02, 0.05, -0.15, 0.095], [0.01, 0.045, 0.14, 0.08], [0.02, 0.17, 0.02, 0.075], [-0.01, 0.245, 0.04, 0.045]].map((q) => ell([q[0], q[1], q[2]], q[3], "#cdb893")));
const furM = std(DF, 0.95), tongueM = std("#f0657f", 0.5);
const RunDog: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const [x0, , z0] = FOLK_AT.dog, L = 0.24, yaw0 = -Math.PI / 2 + 0.3, r = 0.52, v = 2.3; // leap, land, then happy circles
  const f = clamp01(a / L), d1 = 1.5 * Math.min(a, L), lx = x0 + d1 * Math.sin(yaw0), lz = z0 + d1 * Math.cos(yaw0), w = (Math.max(0, a - L) * v) / r, yaw = yaw0 + w;
  const cx = lx + r * Math.cos(yaw0), cz = lz - r * Math.sin(yaw0), px = a > L ? cx - r * Math.cos(yaw) : lx, pz = a > L ? cz + r * Math.sin(yaw) : lz;
  const g = a > L ? 1 : 0, ph = (a - L) * 17, gal = g * Math.sin(ph), k = smooth(f), y = lerp(0.56, 0.32, k * k) + g * 0.05 * Math.abs(Math.sin(ph * 0.5 + 0.8)) - 0.07 * hit(a - L, 0.18), pit = lerp(-0.3, 0.1, k) + g * 0.14 * Math.sin(ph + 0.6);
  const leg = (s: number, front: boolean): [V3, V3, V3] => { const q = ph + (front ? 0 : 2.4) + s * 0.35, hip: V3 = [s * 0.08, -0.03, front ? 0.2 : -0.22], air: V3 = front ? [s * 0.09, 0.07, 0.52] : [s * 0.09, -0.1, -0.56], run: V3 = [s * 0.085, -0.25 + 0.1 * Math.max(0, Math.cos(q)), hip[2] + 0.17 * Math.sin(q)], ft = lerpV(air, run, k); return [hip, lerpV(hip, ft, 0.5).map((c, i) => c + [0, front ? -0.015 : 0.03, front ? -0.02 : 0.02][i]) as V3, ft]; };
  return (
    <>
      <group position={[px, y, pz]} rotation={[pit, yaw, g * -0.22, "YXZ"]}>
        <mesh geometry={dogBodyG} material={vcol} scale={[1, 1, lerp(1.12, 0.95 + 0.08 * gal, k)]} castShadow receiveShadow />
        {[-1, 1].flatMap((s) => [true, false].map((fr) => { const [h, m, e] = leg(s, fr); return <group key={`${s}${fr}`}><Bone a={h} b={m} r={fr ? 0.037 : 0.043} m={furM} /><Bone a={m} b={e} r={0.03} m={furM} /><mesh geometry={pawG} material={vcol} position={e} rotation={[fr ? lerp(-0.5, 0, k) : lerp(1.3, 0, k), 0, 0]} castShadow /></group>; }))}
        <group position={[0, 0.13, 0.33]} rotation={[lerp(0.14, -0.05, k) - 0.5 * pit, 0, 0.1 * gal]} scale={1.28}>
          <mesh geometry={dogHeadG} material={vcol} castShadow receiveShadow /><mesh geometry={dogEyeG} material={eggM} />
          {[-1, 1].map((s) => <group key={s} position={[s * 0.1, 0.075, -0.02]} rotation={[-1.25 - 0.35 * gal, 0, s * -0.75]}><mesh geometry={dogEarG} material={vcol} castShadow /></group>)}
          <group position={[0.075, -0.06, 0.17]} rotation={[0.72 - 0.25 * gal, 2.6, 0]}><mesh geometry={sausG} material={vcol} scale={[1.15, 1.15, 1.15]} castShadow /></group>
          <mesh geometry={BALL} material={tongueM} position={[-0.055, -0.095, 0.15]} rotation={[0.9, 0.3, 0]} scale={[0.03, 0.012, 0.075]} />
        </group>
        <Bone a={[0, 0.06, -0.3]} b={[g * 0.09 * Math.sin(a * 34), 0.2, -0.47]} r={0.026} m={furM} />
      </group>
      {a < 0.6 && <mesh geometry={puffG} material={vcol} position={[x0 - 0.54 * Math.sin(yaw0), 0, z0 - 0.54 * Math.cos(yaw0)]} rotation={[0, yaw0, 0]} scale={[1 + 1.4 * a, (1 + a) * Math.max(0.01, 1 - (a / 0.6) ** 2), 1 + 1.4 * a]} castShadow receiveShadow />}
    </>
  );
};
const peckG = merge([ell([0, 0.15, 0], [0.085, 0.085, 0.13], "#8d99ad", [0.25, 0, 0]), ell([0, 0.13, -0.16], [0.045, 0.018, 0.075], "#5c677c", [0.2, 0, 0]), ell([0, 0.24, 0.11], 0.055, "#55738a"), ell([0, 0.19, 0.09], [0.055, 0.06, 0.05], "#5f9a83"), ell([0, 0.235, 0.17], [0.012, 0.01, 0.03], "#e6a13c"), ell([0.045, 0.255, 0.125], 0.012, "#1a1216"), ell([-0.045, 0.255, 0.125], 0.012, "#1a1216"), ell([0.08, 0.16, -0.02], [0.018, 0.055, 0.11], "#6d788e", [0.25, 0, 0]), ell([-0.08, 0.16, -0.02], [0.018, 0.055, 0.11], "#6d788e", [0.25, 0, 0]), ...[-1, 1].map((s) => tint(put(ROD, [s * 0.035, 0.035, 0], [0.008, 0.08, 0.008]), "#e0705a"))]);
const crumbM = std("#e8cf9a", 0.9), whiteB = HATS.WHITE;
const Gran: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const [x, , z] = FOLK_AT.gran, ry = 0.55, sw = Math.sin(a * 5), k = smooth(a * 4), b: Bod = { c: [x + 0.12 * Math.sin(ry), 0.775, z + 0.12 * Math.cos(ry)], ry, rz: -0.08 + 0.04 * sw * k };
  return (
    <>
      <group position={[x, 0, z]} rotation={[0, ry, 0]}>
        <mesh geometry={benchG} material={vcol} castShadow receiveShadow />
        {Array.from({ length: 13 }).map((_, i) => { const u = a > 0 ? (i / 13 + a * 0.9) % 1 : (i + 0.5) / 13, h = hash(i * 3); return <mesh key={i} geometry={BALL} material={crumbM} position={[0.62 + 0.3 * u + 0.1 * R(i) * u, Math.max(0.02, 0.86 + 0.5 * u - 1.45 * u * u + 0.06 * R(i, 2)), 0.4 + 0.75 * u + 0.12 * R(i, 3) * u]} scale={0.026 + 0.016 * h} castShadow />; })}
        {[[0.75, 1.15, 2.5], [1.15, 0.95, -2.3], [0.35, 1.25, 2.9]].map((q, i) => { const pk = a > 0 ? Math.max(0, Math.sin(a * 11 + i * 2)) : [1, 0, 0.75][i]; return <mesh key={i} geometry={peckG} material={vcol} position={[q[0], a > 0 ? 0.05 * Math.max(0, Math.sin(a * 5 + i * 2.2)) : 0, q[1]]} rotation={[0.75 * pk, q[2], 0, "YXZ"]} scale={1.15} castShadow receiveShadow />; })}
      </group>
      <Town t={a > 0 ? t : 0.4} blinks={a > 0} who="gran" b={b} pose={{ tuck: 0.62, pedal: 0.5 * k, phase: a * 14, mouth: 0.75, blink: 0.25, lookX: 0.6, lookY: -0.7, handR: [0.84 + 0.08 * sw * k, 0.12 + 0.12 * sw * k, 0.4], handL: [-0.3, -0.42, 0.5] }} hat={<><Granny /><group position={[-0.17, -0.45, 0.56]} rotation={[0.1, 0.3, 0.12]} scale={1.15}><mesh geometry={sackG} material={vcol} castShadow /></group></>} />
    </>
  );
};
const Post: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const ry = 1.0, dn = smooth((a - 0.16) / 0.34) * (1 - smooth((a - 1.15) / 0.4)), up = smooth((a - 1.15) / 0.4), jog = smooth((a - 1.5) / 0.3), f = 0.55 * smooth(a / 0.5), hop = jog * 0.07 * Math.abs(Math.sin(a * 9)) + 0.3 * Math.sin(Math.PI * win(a, 1.15, 1.6)) + 0.16 * Math.sin(Math.PI * win(a, 0.1, 0.5));
  const at: V3 = [f * Math.sin(ry), hop - 0.33 * dn, f * Math.cos(ry)], [x, , z] = FOLK_AT.post, flat_ = dn > 0.95 ? 1 : 0;
  return (
    <>
      <Town t={a > 0 ? t : 0.4} blinks={a > 0} who="post" b={body("post", { ry, rx: lerp(0.24, 0, up) + 1.3 * dn, d: at })} hat={<><PostCap /><Bag /></>}
        pose={{ run: 1 - up * 0.45, stride: Math.PI / 2 + (a < 0.16 ? a * 12 : 1.92) + jog * (a - 1.5) * 9, mouth: 0.85, fear: dn > 0.1 ? 0.8 : 0, lookX: 0.2, lookY: 0.2, squash: 1 - 0.18 * hit(a - 0.5, 0.25) + 0.06 * ring(a - 0.5, 5, 6), spread: dn, armsUp: jog * 0.8, blink: 0.7 * flat_, phase: a * 60, flail: jog * 0.5, handR: [0.62, 0.42, 0.5, 1 - smooth(a * 5)], handL: [-0.62, 0.05, -0.45, 1 - smooth(a * 5)] }} />
      {Array.from({ length: 8 }).map((_, i) => {
        const w = i / 7, bk = -0.32 - 0.12 * i, sd = -0.3 - 0.05 * Math.sin(i * 1.3), s0: V3 = [x + Math.cos(ry) * sd + Math.sin(ry) * bk, 0.62 + 0.72 * Math.sin(w * 2.0) , z - Math.sin(ry) * sd + Math.cos(ry) * bk], g: V3 = [s0[0] + 0.5 * R(i) + 0.55, 0.02 + 0.006 * i, s0[2] + 0.45 * R(i, 2) + 0.3], T = 1.0 + 0.55 * hash(i * 3), u = clamp01(a / T);
        const p = lerpV(s0, g, u); p[1] += 0.75 * Math.sin(Math.PI * Math.min(1, u * 1.05)) * (1 - 0.3 * hash(i)); const fl = (1 - u) * Math.sin(a * 11 + i * 2) * Math.min(1, a * 5);
        return <mesh key={i} geometry={letterG} material={vcol} position={p} rotation={[lerp(-0.25 + 0.2 * R(i, 4), -Math.PI / 2, smooth(u)) + 0.7 * fl, lerp(ry - 1.0 + 0.3 * R(i, 3), 0, u), 0.5 - 0.32 * i + 0.8 * fl]} scale={1.05} castShadow receiveShadow />;
      })}
    </>
  );
};
const Kid: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const k = smooth(a * 4), h = a > 0 ? k * 0.26 * Math.abs(Math.sin(a * 7)) : 0, ry = -0.5, alt = Math.sin(a * 7) >= 0 ? 1 : 0, kx = 0.55 + 0.16 * k * Math.sin(a * 2.3), ky = 1.92 + 0.12 * k * Math.sin(a * 3.7), kz = -0.75, H: V3 = [0.36, 0.86, 0.16];
  const str = useMemo(() => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 0, 0), V(0.35, 0.18, 0), V(1, 1, 0)), 20, 0.011, 5, false), []), hand = V(...H).multiplyScalar(0.75).applyEuler(new THREE.Euler(0, ry, 0.12)), [x, , z] = FOLK_AT.kid, dx = kx - hand.x, dz = kz - hand.z, l = Math.hypot(dx, dz), hy = PY + 0.03 + h + hand.y;
  return (
    <>
      <Town t={a > 0 ? t : 0.4} blinks={a > 0} who="kid" b={body("kid", { ry, rz: 0.12 * (1 - 1.6 * k * (alt ? 0 : 1)), d: [0, 0.03 + h, 0] })} pose={{ liftR: lerp(1.35, alt, k), tuck: k * 0.35 * (1 - alt), mouth: 1, lookX: 0.35, lookY: 0.9, handR: [...H, 1], handL: [-0.72, -0.12 + 0.3 * k * Math.sin(a * 7), -0.42] }} hat={<Propeller a={0.6 + a * 16} />} />
      <group position={[x + hand.x, hy, z + hand.z]} rotation={[0, -Math.atan2(dz, dx), 0]} scale={[l, ky - hy - 0.12, 1]}><mesh geometry={str} material={whiteB} castShadow /></group>
      <group position={[x + kx, ky, z + kz]} rotation={[-0.3, -0.35, -0.5 + 0.2 * k * Math.sin(a * 2.9)]}><mesh geometry={kiteG} material={vcol} castShadow receiveShadow />{[0, 1, 2, 3].map((i) => <group key={i} position={[0.07 * Math.sin(i * 1.6 + k * a * 6), -0.56 - 0.13 * i, 0]} rotation={[0, 0, 0.5 * Math.sin(i * 1.6 + 1 + k * a * 6)]}><mesh geometry={bowG} material={vcol} castShadow /><mesh geometry={ROD} material={whiteB} position={[0, 0.05, 0]} scale={[0.007, 0.13, 0.007]} /></group>)}</group>
    </>
  );
};
export const Folk: React.FC<{ t: number; go?: number; moss?: number; which?: string[] }> = ({ t, go, moss = 0, which }) => {
  const a = go !== undefined && go > 0 ? go : 0, on = (w: string) => !which || which.includes(w), k = smooth(a * 4), tt = a > 0 ? t : 0.4, bl = a > 0;
  const T = 1.25, u = (a % T) / T, toss = a > 0 ? 3.0 * u * (1 - u) : 0, dip = a > 0 ? 0.09 * Math.cos(6.2832 * u) - 0.09 * (1 - k) * 0 - 0.09 : 0, toot = a > 0 ? hit(a % 0.62, 0.4) : 0;
  const W = (n: string, c: React.ReactNode) => on(n) && <Petrify key={n} moss={moss} offset={FOLK_AT[n]}><Lite>{c}</Lite></Petrify>;
  return (
    <>
      {W("baker", <Town t={tt} blinks={bl} who="baker" b={body("baker", { ry: -0.35, rz: 0.1 })} pose={{ liftR: 0.45 * (1 - k), mouth: 0.85, lookX: 0.45, lookY: 1, handR: [0.4, 0.84 + dip, 0.2], handL: [-0.66, -0.26, 0.26], squash: 1 - 0.05 * Math.cos(6.2832 * u) * k }}
        hat={<><Toque /><Moustache /><mesh geometry={CYL} material={whiteB} position={[0.4, 0.98 + dip, 0.2]} scale={[0.034, 0.15, 0.034]} castShadow /><group position={[0.4, 1.09 + dip + toss, 0.2]} rotation={[0.26 + 0.1 * k * Math.sin(a * 9), 0, -0.24]}><mesh geometry={doughG} material={vcol} rotation={[0, a * 9, 0]} castShadow receiveShadow /></group></>} />)}
      {W("post", <Post t={t} a={a} />)}
      {W("gran", <Gran t={t} a={a} />)}
      {W("kid", <Kid t={t} a={a} />)}
      {W("cop", <Town t={tt} blinks={bl} who="cop" b={body("cop", { ry: 0.3, rz: -0.06 + 0.05 * k * Math.sin(a * 5), d: [0, 0.05 * toot, 0] })} pose={{ fear: 0.62, mouth: 0.75, lookX: 0.2, lookY: 0.1, liftR: 0.9 * (1 - k) + 0.35 * k * Math.max(0, Math.sin(a * 5)), squash: 1 + 0.07 * toot, handR: [0.42 + 0.34 * k * Math.sin(a * 5), 1.0 - 0.12 * k * Math.abs(Math.sin(a * 5)), 0.16], handL: [-0.86, 0.1 + 0.35 * k * Math.sin(a * 5 + 1.5), 0.32] }}
        hat={<><group position={[0, 0.36, 0]} rotation={[-0.12, 0, 0.05]}><mesh geometry={helmG} material={vcol} castShadow receiveShadow /></group><group position={[0.015, -0.19, 0.5]} rotation={[0.12, 0.95, 0.1]} scale={1.9}><mesh geometry={whistleG} material={vcol} castShadow /></group></>} />)}
      {W("chef", <Town t={tt} blinks={bl} who="chef" b={body("chef", { ry: -0.28, rz: -0.17 + 0.09 * k * Math.sin(a * 5.2), d: [0.05 * k * Math.sin(a * 5.2), 0, 0] })} pose={{ liftR: 0, tuck: 0, pedal: 0.7 * k, phase: a * 12, mouth: 0.9, lookX: 0.7, lookY: 1, handR: [0.6, 0.62, 0.22], handL: [-0.96, 0.22 + 0.12 * k * Math.sin(a * 5.2), 0.1], run: 0 }}
        hat={<><group position={[-0.03, 0.4, -0.04]} rotation={[-0.1, 0, 0.2]}><mesh geometry={tallHatG} material={vcol} castShadow receiveShadow /></group><group position={[0.6, 0.72, 0.22]} rotation={[0, 0, 0.17]} scale={1.18}><Plates n={17} wob={k} a={a} lag={[0, 0, 0]} /></group></>} />)}
      {W("dog", <RunDog t={t} a={a} />)}
    </>
  );
};

/* ---------------- Lemon, mid-wave ---------------- */
/** `hop` = how high she is off the ground, 0..1 (1 = 0.35 m) */
export const Lemon: React.FC<{ t: number; at: V3; ry?: number; k?: number; go?: number; moss?: number; hop?: number }> = ({ t, at, ry = 0, k, go, moss = 0, hop = 0 }) => {
  const cv = useMemo(newCarve, []); [cv.hole, cv.chip].forEach((q) => { q.uniforms.uForce.value = k ?? -1; q.uniforms.uOff.value.set(...at); });
  const a = go !== undefined && go > 0 ? go : 0, e = smooth(a * 5), bn = e * Math.abs(Math.sin(a * 6.5)), sq = (1 + 0.012 * Math.sin(t * 3.1)) * (1 + 0.06 * hop - 0.05 * e * Math.cos(a * 13) * 0.7) + 0.05 * ring(a, 6, 6);
  return (
    <Petrify k={k} moss={moss} offset={at}>
      <Town m={cv} t={a > 0 || hop > 0 ? t : 0.4} blinks={a > 0} who="lemon" b={{ c: [at[0], at[1] + 0.704 * Math.min(1, sq + 0.02) + 0.05 * bn + 0.35 * hop, at[2]], ry, rz: 0.07 + 0.05 * e * Math.sin(a * 9), k: 0.86 }}
        pose={{ mouth: 0.95, lookX: 0, lookY: 0.12, wave: 1, wavePhase: 0.9 + a * 13, squash: sq, liftR: 0.35 * (1 - e) + 0.6 * hop, tuck: 0.35 * hop, blink: hit(a - 0.12, 0.2) > 0.25 ? 1 : 0, handL: [-0.76, -0.2 + 0.12 * e * Math.sin(a * 9), 0.2] }} />
    </Petrify>
  );
};

/* ---------------- a pigeon with its wings out ---------------- */
const pigG = merge([ell([0, 0, 0], [0.12, 0.112, 0.165], "#8d99ad", [-0.12, 0, 0]), ell([0, -0.035, 0.05], [0.105, 0.09, 0.11], "#a9b3c4"), ell([0, 0.075, 0.135], [0.07, 0.08, 0.065], "#5f9a83", [-0.4, 0, 0]), ell([0, 0.145, 0.17], [0.068, 0.066, 0.068], "#55738a"), ell([0, 0.135, 0.245], [0.016, 0.013, 0.036], "#e6a13c"), ell([0, 0.155, 0.232], [0.02, 0.013, 0.014], "#efe7d6"), ...[-1, 1].flatMap((s) => [ell([s * 0.046, 0.165, 0.205], [0.024, 0.028, 0.02], "#fbf7ec"), ell([s * 0.048, 0.163, 0.222], [0.011, 0.014, 0.008], "#15101a"), ell([s * 0.045, -0.1, -0.03], [0.014, 0.012, 0.04], "#e0705a")]), ...[-2, -1, 0, 1, 2].map((i) => ell([i * 0.03, 0.02, -0.215], [0.024, 0.008, 0.1], i % 2 ? "#6d788e" : "#5c677c", [0.12, -i * 0.17, 0]))]);
const pwingG = merge([ell([0.13, 0, 0.02], [0.15, 0.02, 0.085], "#8d99ad", [0, 0.15, 0]), ...Array.from({ length: 9 }).map((_, i) => { const u = i / 8, b = lerp(1.45, 0.12, u), l = lerp(0.1, 0.135, u); return ell([0.075 + 0.2 * u + 0.62 * l * Math.cos(b), -0.004, -0.02 + 0.03 * u - 0.62 * l * Math.sin(b)], [l, 0.0075, 0.026], i % 2 ? "#5c677c" : "#77839a", [0, b, 0]); }), ell([0.1, 0.009, -0.035], [0.1, 0.012, 0.022], "#4c5568", [0, 0.15, 0])]);
/** origin = middle of the body, beak toward +z. flap = phase in radians. `stone` left out = obeys the waves */
export const Pigeon: React.FC<{ t: number; at: V3; rot?: V3; stone?: number; flap?: number; s?: number }> = ({ at, rot = [0, 0, 0], stone, flap = 0.9, s = 1 }) => (
  <group position={at} rotation={rot} scale={s}>
    <Petrify k={stone} offset={at}>
      <mesh geometry={pigG} material={vcol} castShadow receiveShadow />
      {[-1, 1].map((d) => <group key={d} position={[d * 0.075, 0.05, 0.03]} scale={[d, 1, 1]} rotation={[0, 0, d * (0.12 + 0.75 * Math.sin(flap))]}><mesh geometry={pwingG} material={d < 0 ? vcolB : vcol} castShadow receiveShadow /></group>)}
    </Petrify>
  </group>
);
const vcolB = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });

/* ---------------- a muffin with one candle ---------------- */
const cupG = (() => { const g = new THREE.CylinderGeometry(0.098, 0.07, 0.1, 72, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), r = 1 + 0.055 * Math.cos(a * 24); p.setXYZ(i, x * r, p.getY(i) + 0.05, z * r); } g.computeVertexNormals(); return tint(g, "#e2574c"); })();
const muffinG = merge([cupG, sculpt(26, 16, (d) => V(0.115 * d.x * (1 + 0.05 * n3(d, 5)), 0.115 + (d.y > 0 ? 0.075 : 0.026) * d.y * (1 + 0.06 * n3(d, 6)), 0.115 * d.z * (1 + 0.05 * n3(d, 5))), (d) => mixC(C("#d99a4e"), C("#a8652c"), 0.4 + 0.5 * n3(d, 4) + (d.y < 0 ? 0.4 : 0))).toNonIndexed(), ...Array.from({ length: 9 }).map((_, i) => ell([0.085 * Math.cos(i * 2.4) * (0.45 + 0.5 * hash(i)), 0.165 - 0.018 * hash(i * 3) - 0.02 * (0.45 + 0.5 * hash(i)), 0.085 * Math.sin(i * 2.4) * (0.45 + 0.5 * hash(i))], [0.014, 0.011, 0.014], "#3b2c63")), tint(put(ROD, [0, 0.225, 0], [0.0125, 0.09, 0.0125]), "#fff1d6"), ...[0, 1, 2].map((i) => tint(put(new THREE.TorusGeometry(0.0128, 0.0035, 6, 16), [0, 0.2 + 0.026 * i, 0], 1, [Math.PI / 2 + 0.45, 0, 0]), "#36a6e8")), tint(put(ROD, [0, 0.276, 0], [0.002, 0.016, 0.002]), "#2a1a12")]);
const flameG = sculpt(14, 12, (d) => V(0.0135 * d.x * (d.y > 0 ? 1 - 0.75 * d.y : 1), d.y > 0 ? 0.044 * d.y : 0.014 * d.y, 0.0135 * d.z * (d.y > 0 ? 1 - 0.75 * d.y : 1)), (d) => mixC(C("#ff9a2a"), C("#ffe9a0"), 0.6 - 0.5 * d.y)), flameM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new THREE.Color(2.4, 2.1, 1.7) });
let haloT: THREE.CanvasTexture | null = null;
const halo = () => { if (haloT) return haloT; const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,196,110,1)"); g.addColorStop(0.2, "rgba(255,160,70,0.4)"); g.addColorStop(0.5, "rgba(255,140,50,0.11)"); g.addColorStop(1, "rgba(255,130,40,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); haloT = new THREE.CanvasTexture(c); return haloT; };
/** 0.3 tall with the flame. lit 0..1 */
export const Muffin: React.FC<{ t: number; at: V3; lit?: number }> = ({ t, at, lit = 1 }) => { const f = lit * (1 + 0.1 * Math.sin(t * 17) + 0.06 * Math.sin(t * 29)); return <group position={at}><mesh geometry={muffinG} material={vcol} castShadow receiveShadow />{lit > 0.01 && <><mesh geometry={flameG} material={flameM} position={[0, 0.292, 0]} rotation={[0, 0, 0.12 * Math.sin(t * 7)]} scale={[lit, f, lit]} /><sprite position={[0, 0.3, 0.01]} scale={0.42 * f}><spriteMaterial map={halo()} blending={THREE.AdditiveBlending} transparent depthWrite={false} opacity={0.55 * lit} /></sprite></>}</group>; };
