/* A furry animal from scratch: capsules -> smooth signed distance field -> mesh (surface nets) -> skinned on the CPU,
 * plus tens of thousands of real fur blades that ride on the skin. Deterministic: pose in, vertices out. */
import * as THREE from "three";
import { hash } from ".";

export type P3 = [number, number, number];
export type Prim = { b: number; a: P3; c: P3; ra: number; rc: number; fur?: number };
export type BoneDef = { parent: number; at: P3 };
export type BeastDef = {
  bones: BoneDef[];
  prims: Prim[];
  k: number; // how softly the parts melt together
  box: [P3, P3];
  cell: number;
  blades: number;
  len: number;
  /** colour of the coat at a rest-pose point; `tip` is the lighter end of a hair */
  coat: (p: THREE.Vector3, n: THREE.Vector3, r: number) => { root: THREE.Color; tip: THREE.Color; len: number };
};

const segD = (p: THREE.Vector3, q: Prim) => {
  const bx = q.c[0] - q.a[0], by = q.c[1] - q.a[1], bz = q.c[2] - q.a[2];
  const px = p.x - q.a[0], py = p.y - q.a[1], pz = p.z - q.a[2];
  const l = bx * bx + by * by + bz * bz;
  const h = l > 1e-9 ? Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / l)) : 0;
  const dx = px - bx * h, dy = py - by * h, dz = pz - bz * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (q.ra + (q.rc - q.ra) * h);
};
const field = (p: THREE.Vector3, d: BeastDef) => {
  let s = 0;
  for (const q of d.prims) s += Math.exp(-segD(p, q) / d.k);
  return -d.k * Math.log(Math.max(s, 1e-30));
};
const gradient = (p: THREE.Vector3, d: BeastDef, e = 0.012) => {
  const q = p.clone();
  const g = new THREE.Vector3();
  q.x = p.x + e; g.x = field(q, d); q.x = p.x - e; g.x -= field(q, d); q.x = p.x;
  q.y = p.y + e; g.y = field(q, d); q.y = p.y - e; g.y -= field(q, d); q.y = p.y;
  q.z = p.z + e; g.z = field(q, d); q.z = p.z - e; g.z -= field(q, d);
  return g.normalize();
};

type Baked = { pos: Float32Array; nor: Float32Array; col: Float32Array; idx: number[] | null; bi: Uint8Array; bw: Float32Array };
export type Baker = { skin: Baked; fur: Baked; def: BeastDef };

export const bake = (d: BeastDef): Baker => {
  const [lo, hi] = d.box;
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / d.cell) + 1);
  const at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k);
  const val = new Float32Array(n[0] * n[1] * n[2]);
  const p = new THREE.Vector3();
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) val[at(i, j, k)] = field(p.set(lo[0] + i * d.cell, lo[1] + j * d.cell, lo[2] + k * d.cell), d);
  // surface nets: one vertex per cell the surface passes through
  const vid = new Int32Array(val.length).fill(-1);
  const V: THREE.Vector3[] = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0;
    const s = [0, 0, 0];
    const cv: number[] = [];
    for (let q = 0; q < 8; q++) cv.push(val[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]);
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) {
      if (q & b) continue;
      const u = cv[q], w = cv[q | b];
      if (u < 0 === w < 0) continue;
      const f = u / (u - w);
      s[0] += (q & 1) + (b === 1 ? f : 0);
      s[1] += ((q >> 1) & 1) + (b === 2 ? f : 0);
      s[2] += (q >> 2) + (b === 4 ? f : 0);
      c++;
    }
    if (!c) continue;
    vid[at(i, j, k)] = V.length;
    V.push(new THREE.Vector3(lo[0] + (i + s[0] / c) * d.cell, lo[1] + (j + s[1] / c) * d.cell, lo[2] + (k + s[2] / c) * d.cell));
  }
  const idx: number[] = [];
  const quad = (a: number, b: number, c: number, e: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || e < 0) return;
    if (flip) idx.push(a, c, b, a, e, c);
    else idx.push(a, b, c, a, c, e);
  };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const v = val[at(i, j, k)] < 0;
    if (v !== val[at(i + 1, j, k)] < 0) quad(vid[at(i, j - 1, k - 1)], vid[at(i, j, k - 1)], vid[at(i, j, k)], vid[at(i, j - 1, k)], !v);
    if (v !== val[at(i, j + 1, k)] < 0) quad(vid[at(i - 1, j, k - 1)], vid[at(i - 1, j, k)], vid[at(i, j, k)], vid[at(i, j, k - 1)], !v);
    if (v !== val[at(i, j, k + 1)] < 0) quad(vid[at(i - 1, j - 1, k)], vid[at(i, j - 1, k)], vid[at(i, j, k)], vid[at(i - 1, j, k)], !v);
  }
  const weights = (q: THREE.Vector3): [number, number][] => {
    const w = new Map<number, number>();
    for (const r of d.prims) w.set(r.b, (w.get(r.b) ?? 0) + Math.exp(-Math.max(-0.02, segD(q, r)) / 0.035));
    const top = [...w.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
    const s = top.reduce((a, b) => a + b[1], 0);
    return top.map(([b, x]) => [b, x / s]);
  };
  const make = (count: number): Baked => ({ pos: new Float32Array(count * 3), nor: new Float32Array(count * 3), col: new Float32Array(count * 3), idx: null, bi: new Uint8Array(count * 3), bw: new Float32Array(count * 3) });
  const put = (o: Baked, i: number, q: THREE.Vector3, nn: THREE.Vector3, c: THREE.Color, w: [number, number][]) => {
    o.pos.set([q.x, q.y, q.z], i * 3);
    o.nor.set([nn.x, nn.y, nn.z], i * 3);
    o.col.set([c.r, c.g, c.b], i * 3);
    w.forEach(([b, x], m) => { o.bi[i * 3 + m] = b; o.bw[i * 3 + m] = x; });
  };
  const N = V.map((q) => gradient(q, d));
  const Wt = V.map(weights);
  const skin = make(V.length);
  V.forEach((q, i) => { const c = d.coat(q, N[i], 0.5); put(skin, i, q, N[i], c.root, Wt[i]); });
  skin.idx = idx;
  // fur: blades scattered evenly over the triangles, combed back and down
  const tri = idx.length / 3;
  const cum = new Float32Array(tri);
  let area = 0;
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (let t = 0; t < tri; t++) {
    e1.subVectors(V[idx[t * 3 + 1]], V[idx[t * 3]]);
    e2.subVectors(V[idx[t * 3 + 2]], V[idx[t * 3]]);
    area += e1.cross(e2).length();
    cum[t] = area;
  }
  const fur = make(d.blades * 3);
  let t = 0;
  for (let i = 0; i < d.blades; i++) {
    const target = ((i + hash(i)) / d.blades) * area;
    while (t < tri - 1 && cum[t] < target) t++;
    let u = hash(i * 3 + 1), v = hash(i * 3 + 2);
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const [a, b, c] = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]];
    const q = V[a].clone().multiplyScalar(1 - u - v).addScaledVector(V[b], u).addScaledVector(V[c], v);
    const nn = N[a].clone().multiplyScalar(1 - u - v).addScaledVector(N[b], u).addScaledVector(N[c], v).normalize();
    const r = hash(i * 7 + 5);
    const co = d.coat(q, nn, r);
    const flow = new THREE.Vector3((hash(i * 5) - 0.5) * 0.5, -0.45, -1).addScaledVector(nn, 0);
    flow.addScaledVector(nn, -flow.dot(nn)).normalize();
    const dir = flow.multiplyScalar(0.86).addScaledVector(nn, 0.5 + 0.25 * hash(i * 9)).normalize();
    const L = d.len * co.len * (0.65 + 0.7 * hash(i * 11));
    const side = new THREE.Vector3().crossVectors(dir, nn).normalize().multiplyScalar(0.0062 + 0.05 * L);
    const w = weights(q);
    const root = q.clone().addScaledVector(nn, -0.006);
    put(fur, i * 3, root.clone().add(side), nn, co.root, w);
    put(fur, i * 3 + 1, root.clone().sub(side), nn, co.root, w);
    put(fur, i * 3 + 2, root.clone().addScaledVector(dir, L), nn.clone().lerp(dir, 0.35).normalize(), co.tip, w);
  }
  return { skin, fur, def: d };
};

export const toGeo = (b: Baked) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(b.pos.slice(), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(b.nor.slice(), 3));
  g.setAttribute("color", new THREE.BufferAttribute(b.col, 3));
  if (b.idx) g.setIndex(b.idx);
  return g;
};
/** bones -> world matrices and (world * inverse rest) matrices */
export const solve = (bones: BoneDef[], rot: (i: number) => THREE.Euler | null, root: THREE.Matrix4) => {
  const world: THREE.Matrix4[] = [];
  const skin: THREE.Matrix4[] = [];
  bones.forEach((b, i) => {
    const par = b.parent < 0 ? root : world[b.parent];
    const pa = b.parent < 0 ? [0, 0, 0] : bones[b.parent].at;
    const m = new THREE.Matrix4().makeRotationFromEuler(rot(i) ?? new THREE.Euler());
    m.setPosition(b.at[0] - pa[0], b.at[1] - pa[1], b.at[2] - pa[2]);
    world.push(par.clone().multiply(m));
    skin.push(world[i].clone().multiply(new THREE.Matrix4().makeTranslation(-b.at[0], -b.at[1], -b.at[2])));
  });
  return { world, skin };
};
export const deform = (b: Baked, g: THREE.BufferGeometry, m: THREE.Matrix4[]) => {
  const P = g.attributes.position.array as Float32Array;
  const N = g.attributes.normal.array as Float32Array;
  const E = m.map((x) => x.elements);
  for (let i = 0; i < P.length; i += 3) {
    let x = 0, y = 0, z = 0, a = 0, c = 0, d = 0;
    const px = b.pos[i], py = b.pos[i + 1], pz = b.pos[i + 2], nx = b.nor[i], ny = b.nor[i + 1], nz = b.nor[i + 2];
    for (let q = 0; q < 3; q++) {
      const w = b.bw[i + q];
      if (w <= 0) continue;
      const e = E[b.bi[i + q]];
      x += w * (e[0] * px + e[4] * py + e[8] * pz + e[12]);
      y += w * (e[1] * px + e[5] * py + e[9] * pz + e[13]);
      z += w * (e[2] * px + e[6] * py + e[10] * pz + e[14]);
      a += w * (e[0] * nx + e[4] * ny + e[8] * nz);
      c += w * (e[1] * nx + e[5] * ny + e[9] * nz);
      d += w * (e[2] * nx + e[6] * ny + e[10] * nz);
    }
    P[i] = x; P[i + 1] = y; P[i + 2] = z;
    N[i] = a; N[i + 1] = c; N[i + 2] = d;
  }
  g.attributes.position.needsUpdate = true;
  g.attributes.normal.needsUpdate = true;
};
