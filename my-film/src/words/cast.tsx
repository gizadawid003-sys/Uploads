/* Everyone and everything that carries a number: the split-flap Counter, words as solid glowing sweets, the meteor shower of
 * words, Nan, the blueberry, Lemon, the townsfolk, and Pip's held-in scream. All pure functions of props. */
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { peelBump } from "../hop/textures";
import type { PipPose } from "../hop/Pip";
import { V3, clamp01, hash, lerp, lerpV, smooth } from "../kit";
import { Actor, blinkAt } from "../kit/actor";
import { hit as fade, ring, spring01, wobble } from "../kit/motion";

/* ------------------------------------------------------------------ helpers */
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
/** solid slab from outlines, with a rounded front edge */
const slab = (B: Build, loops: P2[][], z0: number, z1: number, o: { bev?: number; steps?: number; out?: number; face: THREE.Color; rim?: THREE.Color; g?: number; gr?: number; back?: boolean }) => {
  const { bev = 0, steps = 3, out: ot = 0, face, rim = face, g = 0, gr = g, back = false } = o, area = (l: P2[]) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const nrm = loops.map((l) => l.map((b, i) => { const a = l[(i + l.length - 1) % l.length], c = l[(i + 1) % l.length], u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, x1 = (b[1] - a[1]) / u, y1 = -(b[0] - a[0]) / u, x = x1 + (c[1] - b[1]) / w, y = y1 - (c[0] - b[0]) / w, m = Math.hypot(x, y) || 1; return [x / m, y / m] as P2; }));
  const rings: [number, number, number, number, boolean][] = []; // offset, z, nr, nz, is face
  if (bev > 0) for (let s = 0; s <= steps; s++) { const f = (s / steps) * Math.PI * 0.5; rings.push([ot - bev * (1 - Math.sin(f)), z1 - bev * (1 - Math.cos(f)), Math.sin(f), Math.cos(f), s === 0]); } else rings.push([ot, z1, 0, 1, true], [ot, z1, 1, 0, false]);
  if (back && bev > 0) for (let s = steps; s >= 0; s--) { const f = (s / steps) * Math.PI * 0.5; rings.push([ot - bev * (1 - Math.sin(f)), z0 + bev * (1 - Math.cos(f)), Math.sin(f), -Math.cos(f), s === 0]); } else rings.push([ot, z0, 1, 0, false]);
  const base = rings.map(([off, z, nr, nz, f]) => loops.map((l, a) => { const b = B.n; l.forEach((p, i) => { const n = nrm[a][i]; B.v(p[0] + n[0] * off, p[1] + n[1] * off, z, n[0] * nr, n[1] * nr, nz, f ? face : rim, f ? g : gr); }); return b; }));
  for (let r = 0; r + 1 < rings.length; r++) loops.forEach((l, a) => l.forEach((_, i) => { const j = (i + 1) % l.length, A = base[r][a], D = base[r + 1][a]; B.I.push(A + i, D + i, A + j, A + j, D + i, D + j); }));
  const outer = loops.map((l, i) => [l, i] as const).filter(([l]) => area(l) > 0), hole = loops.map((l, i) => [l, i] as const).filter(([l]) => area(l) <= 0);
  outer.forEach(([l, a], q) => {
    const hs = q === 0 ? hole : [], idx: [number, number][] = [], pts = (L: P2[], w: number, off: number) => L.map((p, i) => { idx.push([w, i]); return new THREE.Vector2(p[0] + nrm[w][i][0] * off, p[1] + nrm[w][i][1] * off); }), off = rings[0][0];
    const c = pts(l, a, off), h = hs.map(([m, w]) => pts(m, w, off)), all = c.concat(...h);
    THREE.ShapeUtils.triangulateShape(c, h).forEach((f) => {
      const [x, y, z] = f, s = (all[y].x - all[x].x) * (all[z].y - all[x].y) - (all[z].x - all[x].x) * (all[y].y - all[x].y), F = s > 0 ? [x, y, z] : [x, z, y];
      B.I.push(...F.map((i) => base[0][idx[i][0]] + idx[i][1])); if (back) { const e = rings.length - 1; B.I.push(...[F[0], F[2], F[1]].map((i) => base[e][idx[i][0]] + idx[i][1])); }
    });
  });
};
const rrect = (w: number, h: number, r: number, n = 5): P2[] => { const o: P2[] = []; [[1, -1, -0.5], [1, 1, 0], [-1, 1, 0.5], [-1, -1, 1]].forEach(([sx, sy, a]) => { for (let i = 0; i <= n; i++) { const q = (a + (i / n) * 0.5) * Math.PI; o.push([sx * (w / 2 - r) + r * Math.cos(q), sy * (h / 2 - r) + r * Math.sin(q)]); } }); return o; };
/** keep only what is above (or below) y = 0 */
const cut = (g: THREE.BufferGeometry, top: boolean, e = 0.0025) => {
  const A = g.attributes, ix = g.index!, B = new Build(), sg = top ? 1 : -1, get = (i: number) => [A.position.getX(i), A.position.getY(i), A.position.getZ(i), A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i), A.color.getX(i), A.color.getY(i), A.color.getZ(i), A.aG.getX(i)], c = C("#fff");
  for (let i = 0; i < ix.count; i += 3) {
    const q = [0, 1, 2].map((k) => get(ix.getX(i + k))), o: number[][] = [];
    q.forEach((a, k) => { const b = q[(k + 1) % 3], da = a[1] * sg - e, db = b[1] * sg - e; if (da >= 0) o.push(a); if (da * db < 0) { const u = da / (da - db); o.push(a.map((x, j) => x + (b[j] - x) * u)); } });
    if (o.length < 3) continue; const v = o.map((p) => B.v(p[0], p[1], p[2], p[3], p[4], p[5], c.setRGB(p[6], p[7], p[8]), p[9])); for (let k = 2; k < v.length; k++) B.I.push(v[0], v[k - 1], v[k]);
  }
  return B.done();
};

/* ------------------------------------------------------------------ letters: Inter ExtraBold with every corner rounded off, cap height 1 */
const A64 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
const GLYPHS = "0PyV4MmVfPWVsSWVhVWV9YGULaWTAcWRme3Q0fJNmgEL8gfIOgWH8gFFufqDuekC8d7Amb49mYc9CW08zT096Q09dNGAQL0BYJ0D0HMEmG6FuFZH8F8JmElMWEuNmF9P0FbR0GiSmIKU7KO.OdNuO4MWNQLWMcKmLeKHKWK4JOKDIOKfHWLPGvMGGONOF_OmFlQOFeSGFhUGFuW0GEXWGjYmHOZrICaeJ8b8KGbMLObEMOapNKa0NxZ8OSY0OrWeP5V0PDT8PAR8OzPO 1GZLmG6LtHWLtduLqf0LdfeL8g5KGgIGegJFOgADrfOAWd69ecK9CbO97Zm9DY89OXk9eXVA8XRAeXcDWZUEGZsEuZqFJZGFRXmFRH8FWGGFhFmG8FKGmF7K8F5KmFALGFNLYFe 2NwTUG8TaHGTXJ0TJJeSuK2RmKHKeKLJuKZJcL0JmLWKHM8OOPzQSS8RrU0SjVmT2WuTBY0T9ZGSzaOSfbOSAcORWdKQke8Pee-OOffN0g9LWgUJugfI8geGWgQF0g1DmfVCZemBYduAicu9-be9Sa89JZ09XYGA0XuAmXkDOXjEOXsF8YOF-a0GhamHmbLJ8bZKebHLtaWMdZOMuY0MnX0MRW0LuV6L6U8JASGAqKu9_K09bJ89UHu9ZGG9xFWAWFBBWF4ReF5SOF9SuFKTFFe 3OeUCKmUTM0UUNGUJOOTvPWTOQLSmR3RuRlQOSeQ1T8QETeRuU_SjW0THXGTWYmTKaWSjc8RmdWQOemPGfRO8fxMmgLLOgaJuggIOgcGugNFWf-EGfTD8epC7e0BGd5AYc0A0am9qZmA0Z2AWYeB8YVEmYYFWYuGiaOHeb4J0bVKObVL8bKLob0MOaYMoa0N4ZONDYeN9XuMuX9MBWGL8VdJuVIHmV7H9UuGuUeGfU8GZSuGiRWGvR8HGQqHuQeJuQWL8QFMDPmN0P3NXO8NgN8NSM8MuLGM8KfL8KEK0K2IuK5HuKLH0KnGOLIFOMVEmMsDeM_AOMx9eMc9JLu9TKmA8JGAzI8C0H8D8GMEWFhG0FBHeEsJGEkL0EnMeE-OGFOPmFzR0GgS8HYT1IWTlJe 4PqVgKeVnMuVXO0UuOYT8O_SmPOSbPuSVeWSJfWRug1ROgEQmgJM8gKL0gCKKfuJOenDvW8A0P_9OOm9ANW9BL89MKO9nJuAGJhB0JcK8JbLGJULmJEM6ImMGI8MOGEMZFmMuFPNuF6QeF5ReFFSFFmSTGWSaIOSuJ4TOJQV8JtVRK8.MIPeLrP0KuOkHWOkGuOsGTP8GJPeGYQOJ1UOL8XWLmXvM8XjMMX0MRVuMRQm 5OSTxLOUFMmUMO8UHPWU0QuTbS8S_TGSHUGROV9QWVpPWWMOOWnNGX1LmX7KGWzJ8WgH8VuGeW5GQWmGhZuG-aWHWavImb4R0b6RmbCSGbSScbuSlcOSneeSYfeS0g7QegKDmgKCegGBzg0BXfWBIeeAQUGANT0AUSOApRuBURWEGQyFOQtG8R5HWRxIOSIJWSVKeSRLmS4MeRVNOQeNuPWO3OeO3NeNvMmNZLuN8LFMWKeLmKAKuJtJOJoHuKDGpL0FeMZEuMxBGM_AdMuA8Mb9sM09wL8AIK0AwIuBeHzCWH7DWGPEeFoGuF2JGElLmEsO8FRQ8GPRpHmT3JO 6OqUILOUdMuUjOOUcPuUGRMTkSeT0TpS3UuR0VjPuWKOeWnNOW_M0X1KeWsJGWSIGV-GOUpG0UoFjV8FeVuFoWuG8XzGbYuHfa8IOadJ8awKeb5M0aoMvaGOGYuP8YYSuYYTcYmTzZ8U3a0TabOSkcmRde0QOezP0fjNWgGLugaK8ggIWgWH0gAFWfaEAemCzdmBucXA-b8ADZW9dXe9EVm90Te8-RO9AP89YN8A6LOAqJuBlIWCoHOE0GSFOFiGuFAIWErKGEkM0ErNmFCPGFlQgGWRuHUSwIeTiJu.OEMmNwM0NQLGMnKeM8KELOJxKWJnJeJpImK1I0KOHNKuGqLWGPMGG9N0G1NuG3OmGGPbGdQOH4R0HeRZIOS1J8SJK0SSKuSPLeSDMORtN0RPNWQtNzQ8OFPOOPOWOPNe 7M3S2amSGc8SEf0RyfmRGgCPugKAmgK9mgE98fw8sfW8jf08hce8wbm9WbGAmb5Jeb3KRauKraWKvZuKfZ8GpRWBiHOBKGWBFG0BLFeBYFOCWF6FuF6GeFFH8FWHeG4IAH0ROZG 8OwUWKeUlLmUmN0UZO8U7PGTbQ8SuQ-S8ReQiSeQJT8QITOQUTmS3V8SyWGTZXeToZ0ThaWTBc0SHdOR0eZPwfGOmfoM8gVKegfJ8gfHegVGGgDF0foDtfGCmeYBudoB8cuAdc0AEb0A1ZuA7Y8AiWWBWVMDBTuDUTODQT0DESmBORRAGQF9SOm93NG94LW9ZJuAWIOBzH0D0GLEGFlGuE_K0EkN0F0PeFoQsGORuH3SmHpTWIgU6Je.NqM0NAKmM0JsKWJPJeJNImJUHOK4GsKWGML8G2LmFtMWFyNuGFOeGePDHoQ8IWQRJOQcL0QVMOPvNPOuNjOGNwNWNzMm.NGXeMeWXLeVmKGVNIuVUHeW5GpX0GPYGGVZWH6aeI8bSJWbqL0bhM9b8N2a8NQYu 9OqTvN8UJOmUbQWUjUOUZWGUHXuTsZOTKamSfc0Rud4R0e1PyeuOufYNeg5MGgVKugjImgnGmgXEufzD8f3BhduAWcT9eam99Z08_Wu9FUu9uT2AuRSCGQ7DuPAFeOdHeOVIuOdK0OwLOPWNGQgNeQkNuQaO4Q0O1P8NlO0NIMuMmM1MALOLWKuKmKYJGKJHuKZGtL8FQMeEWMzAWMv9qMW9dLm9uKeAaJGBPI8CWH2DeGFF0FZGWF3I0EpK0ElM0F2NuFhPWGdQzHuSAJOT9L8.NXW8NFVOMmUeM9U0LWTaKmTGJuT5J0T5ICTGHWTYGpU0GGUZFpVGFVW0FKWuFKXmFUYeFmZOGFa8GsamHWbCIGbWJ8bgK0bgKmbWLWbCMGagMna8NFZONYYeNiXm ,DEGZGeGsHmGuIOGgIuGJJ8FOJJCuJJC0JABWIuBAIOAzHe9-AW9q8m9z8GAH7uB07dCG7bD07iDe82D_8WEJ9G AStYuFuYuGWYcHWQqe8QJfOPmf-PGgCOWgJJGgKI8gBHWfpHBfOGseeDeV18zH08rG09BFO9mF9AuF4E0F5F0FKFQFeFpGGGqJOHCK8HuKhJ8KtOeKtPuKdQKKGQfJmR-G0SOFWSuFEU0F4XmF7YWFM.OFQeO3QGNmQ2MmPrKGPuJmQ3JPQOJGQuJKRWKeWgL0XxLOYfLmYpM8YUMeXEO8RuOHR8 BOxUrKWV5LmV8N8UyOOUVPeT_QWTGRNSVS0R5SuQhTOQhTeQwU0SOVFT8W9TiXGU0YWU3a0TmbWT6cuSAe0QueyPGfgNOg7LGgJAugGAGg49wfm9hfG9bee9aH89hG8A1FWAmF9CGF4M0F5NeFDP0FUR8GFSmHKU1Im.ODMWNxLuNWLNMuKvM8KbKGKJH8KOGSKmG8LOG2OmG6PeGGQ8GZQWH0QlHuQtJuQtLmQeN0Q3NuP8OKNuOLN8.NKXON3WmMeWCM6VmLOVPJeV6H8VAGUVWG8W8G2Z0GFaOGWalGua-IOb9Kua_M7aWMwZmNOYe CRvXQMWXaNmXOOBWyOWVuOhSWOeS0OVRWOAQ8M9OuL8O0KlN8KXL8KUJWKvI5LmG_N0G9OmFmQOFbSGFgUGF_W0GUXOHDYeI8ZdJGaMKWaoLmazN0avOGaaP0aCPnZeQRYuRUXGRuWySOWoWGWkWxWuXPXGXaY0XIZGWeaqVkcGUmdNTeeLSNf8QufpP0gMN0geKugeIugNH0fqFOf4Doe0CScmBHbGAOZe9jXu9FVu8_Te90RO9IP89qN8AYLOBWJmCmIGE8H5FmG6HWFOJOExLOEkNOEpPOFARGFpSuGgUOHqVeJBWgKm DR6WKNmWsQOW_T8WkVuW4YOV3aWTgcOS0dsQ0f0NefrKugFBmgKAPg89qfe9ceu9aYG9bGu9mFuA0FXAOFGBmF4KeF7N8FSPOG7QeGhRmHNSmI8TmJ7UaK8VHLG.Q3P0PZNmOuMlO0LwMuLHLWKrJuKeHeKdGeKwGCLWG2MOG1WuG9ZmGWaOH0afIuaoLGabMqa8O6ZOOuYePUXmP-WeQJVOQWTmQXS0QNQO EMuSNG8SUHGSQJ8SAJmRiK8QWKLHOKPGmKbGOKuGBLGG3LuG7P8GOPkGuQ6I8QHPmQJQWQQQzQeRLR8RVS0RUU0RBUuQeVHPuVQI8VSH0VbGUVuGBWOG2YOGBa8GWaeH0awI8b2R8b6S0bSSGbmSRcGSVeGSMfORug1QugIAugGAAg09mfW9ceu9ade9aHG9fGG9wFeAWFDBWF5QWF4RmFJS9Fe FLzQoPuQwQuQuSmQeTUQ8TvP0U6HmU7H0UFGXUWGCV0G4VeG3ZOG9a0GOaVGmapHGa-Q8b3RObHRubnS6cmS3f0RxfWRgfuR8gCQ8gKAugGAGg49ufk9ff89aeO9aH89hG8A0FXAPFGB0F7E0F4F8FEFiFeFxG8G1GuG4NWGGOCGeOeH8OsHuOxPWO_QKPG GSEXUMWXzP0Y1SGXmTJXRTeX0TqVuTxOGTxNOTqMpTWMTSuMMRmMRQOMmPhN8PPNePGQmP3RGOlRVO8RQNWR9MuQkMGQ8LfOmKtN8KULWKSK8KiIuLFHtM0H0N2GKOOFtPuFdReFiUWFzVuGKX0GqY0HRYuIBZeJ0aCK0afL8avMGazNOarOTaWPOZ_Q8ZKR8Y3RmXeSuXSW0XTX0XmXGY3XOYWX8ZmWObJVDcuTeeJRmfQPegCNOgcL0geIegHGWfaEmedD8dMBmbqAea29oY09FVu8_Te91RG9MOu9zMmAqKuC0J8DUHeF8GTH0FbJ8E_LWEkO0EsQGFKSGG8U0HHVXImWhKW HS4XGG6XNHWXNe8XGfGWxfuWWg9VugIT0gKRugBRHfmR2fGQyeWQsWmQgWGQIVuPmVhP8VcHuVcH8ViGgVuGFWOG3X8G1eWFxfGFifmFGg6EWgIAugGAOg8A0ft9mfV9ceu9aHG9hG8A0FXAPFGB0F7E0F4F8FEFiFeFxG8G1GuG7P8GIPeGeQ0H8QEI0QKP0QJPmQFQKQ0QkPWQvOmQyGuR2G8RGFfRmFGSOF6VmF6WmFNX2Fe IAkFuG0G1HuG1duFxfGFifmFOg2EugEE0gKAmgFA8f-9jfO9adW9aHW9hG89wFeAGFKAmF9BeF4EuFAFWFS JM8Q-KORJLuRRNeRQemRFfWQuf-QGgFPOgKM8gDLWftLBfGL4e0L2NOKwMOKiLeKLL0JuKYJ0K3I0JvH0K2G8KVFeL0FELmEiOGEOOhDuOxCmP39mO_90Ok8bO88UNW8VMW8uKO9bImAeHMC0GEDeFRFWExHeEkJOEoL0F2MWFWNmG8OuG-PmHxQVJ8 KRiXJFmXIGGWxH0O_T0ObTmORUOOcV8P5VuWOeeWlfOWefuWGg9VegHSGgKQmgEPufsOceWHWVfH0VAGeV0GFVGG1WGG1e8F-f0FnfeFOg2EmgGAmgFA1fu9hfG9adu9aHO9fGG9uFgAWFDBWF5EWF6F8FEFbFWFrFuF_GWG3L8GFMGGmNAI9OmImPIJOPWK0PGKWOjPkGWQeFVR8FFRuF6VuF5WuFH LLDRIG0RRH0ROJ0R8JlQeK9POKLHeKNGuKXGOKvG7LWG2MOG1e0FufOFbfuF0gCCmgKBGgJAWgBA0ft9jfO9adu9aHW9eGO9uFgAPFGBOF5POF4QeFHR0FX MZOeZG0eiHWeieOedf8eSfee8f-degDcWgKW8gJVGg9UefkU1eWRPWOPqQOPWPiP8PSOnPmOWQLMxWGKEeWJefiJ0g9I0gJBWgJAmgFAGg49mfW9beW9aOm9aH09fGG9uFgAWFDBWF5EeF7FEFGFcFWFyG8G2H0G5UOGGVaGOVpGeVqH0VHHOULLgHOMGFxMmFQNWF8Q0F4R8FERoFeSIGWWuUVXOVgXmW0Y2VWYBU8YCHGYOFuYmFQZOF9ceF4duFGeGFX NSkXuG0Y1HWY1e8XxfGXbfuX8gAWWgIT8gJS8g5RcfWRPe0RSRORJQOR0Q4QeQFQ8QtHueNGsfmGGg7FWgIB8gIA8f-9qfe9ff89aHG9hG8A0FXAWFDB8F6EWF5FWFKG0FuGCHOG8UGGGV8GOVNGeVTH0VEHWUZKrOuPuGkQkFeRGFIS0F7WGF5XOFM OS_YBNeYmQOYuTGYaW8XrYmWkb0VGcwTOeWRGffOegQLmggIugMGGfVE0eAC8cOAiaG9hXm96V08-S89HPGA0MeB8KOCeISEWGtGeFlJGEzM8EkP0F2ReFvTuHFVlJ0XAL8.RpP0RGNeQRMOPVLWOGKrMmKTLGKTJuKlIeLLHgM8GvN8GLOGFvPeFfRGFbT8FlUuG4WOGdXmHOYxIOZtJWaWKuauMOayNuahP8a7Q4ZOQuYPRVXGRyVuSDUGSISOSAQe POSUDTuUYVOUfX0UWYeU9a8TbbWSocmRudmQmefPmfDOefhM8gDJugKB8gIAWgBA1fu9mfV9ceu9aS09aHG9jG0A8FQAmF9EWF6FRFOFmFkFxG8G1H8G3M0GEMmGWNAGuNPHWNYL8NcMuNoOWOCPuOlROPiSdQuTYSG.NjVWNOUlMrU0M8TRLOT4KWSqJOSiHmSiGuSsGMTGG5U0G2YWGBa8GUaeGuavHmb4JWb3KeawLWafMmZtNGZGNbYeNwX8 QTKXsDWXtDuXgEOViH0VTHWVPI0VfImXNLWYHNuYpQuYrU8YZWGX-YOXAaGW8btUWdeSaf0QOf-NugYL8gfIWgGG8fRE0eAC8cOAiaG9hXm95Uu8_Rm9QOeAHM0AvKmBeJeCyI8EVGuGGFvI8FEK0EsLuEkNmErQ0FDQeFBROEqT0DJU8CzX0C_XWD9.RrP8ROO7QmNhQGNmP8OUOOOjMOOmLOOZL3OGL0NmMDLeMILGMCKuLuKeLGKWKOKcJWKuIWLRHgM8G-N0GOO8FzPOFhQuFbSWFfU8F-W0GWXXHMYuIOZtJmacLGaxMuavOOaWPWZtQWYwRGXmRpWOSAUeSISmSBQm ROrUqFmUrGGUZH0QyNeQWOmQYPGQoPmSZROTZSmUFUOUbW8UbYOUBaOTOc8S8diR0ecPmfJOOfpMmg9K8gKAsgGA1fu9ff89aaW9aH89hG8A1FWAPFGB0F7DmF4F0FCFeFZFuG0G0GmG2MOG8NOGNNuGmODHuORJ8OEJeNvJ-NWNoGWOeFUP8FEPmF6TOF5UOFH.NmW8NSVON0UoMOUILeTxJeTbHuTaH0ThGOU6G6UmG2YmGEaGGUaeGuavHmb4JOb3KWazLWakMma1NYZ0NvXe SOmUUKWUrMeUeOmTvQeSkS8RGTIPKUGNWUsJOVuI0WQGtXGGYXmGLYOGLZ0GUZWGma0HGaVIOb3K0bHLSb8MeahNOa5OQYmP8YLQ0YDSWYDTGYHTmYTUAYuUIZWUAaOTqbOTIcOSgdGRue4R1emPufROefzNGgLLugaKOggImgdHGgQFmg1EWfZDOezCOeFBUdOAmcTABbO9naG9aZ89bXGA0VeAnUGC0S-DOS3F8RIKuPoMOPFN8OqNdOONzNuOANGO9MWNxLuNbLON0KuMJKWLWKGJeK7I0KOGhL0FoLuEuNQEFNuDOO2B0O4A8O09WNp96NO8zMe98LW9WKLA0JJAeINBQHWCOGkDOG8EeFaHOEvKeEkNmF4Q8FrRCGOS8H2SvHmTcIeU5JW TPOVUc0VddOVWfGV8fwUOgFAugK9ugF9Gg08_fm8mfG8fe08kcG8vbm9EbO9mb9AOb4FWb0GGanGeaOGqZuGvZ8GwRmGwHGH6FuHeFJIWF6LmF6MmFONAFuNLGuNMYmNWa8NuahOea-UWb9V8bT URHW8LmWSNGWaOuWbduWUfGWKfeW0f_VWgDUugJRegIQmg2QKfWQ8eGQ7QOQ1OePmNWPHMWOXLeNeL0MmKfLmKRKmKPJmKYIuKrI0LLHOLuGpMeGJNmG4P8G1XWG1eWFxfGFefrFCg8EWgIAugGAOg8A0ft9mfW9ef09aPe9lN0ABLGAxJeC0ICDOGzEWGFFmFgH8FDIeEvKGElLuElNOEuOuFBROG7SWGoTWHbUPIWV8JWVkKe VStYleGYwf0YsfeYag0Y0gFTWgHSmg4SEfeRjeWOzVWMrNuMOMvM0MhLeMyLDNuJ3VOG9eWFdfeF0g7E8gIAOgJ9Gg38vfe8sf09oc0GxHGHXFuI8FKIuF7P0F6PeFEQ8FWQWFyQrGe WdjdRGmjkeGjrfOjifmjOg3iGgJeWgIdeg3d5fWcce0ZjQmZOPiZ8PLYuPJYePdYGQiUweuUTfmU8g1TegESWgKPOgIOeg7O8flNrfGNZeOKOQtK0PfJePDJGPVIuQcIRSuFxeGFhf8FOfhEug5EGgHAGgJ9Gg58ufm8mfO8zduF2H8FSG0G0FNH8F5LOF5MHFGMwFmNQH0QbTWQuUJRGUjReURS0TUVBH0VUG8VoFeWKFGX8F6buF8cWFLcuFe XSZY9FmY7GGXmH0QSRmQ2SWPvT8P_TmQRUeWxeWXFfGX7fuWWgEV8gKS0gIROgAQufxQOfTPmecMeZUMGZ3LuYtLWYyL2ZOHee_H8feGWg4F8gJBugJAugCAOfwADfWAJf0AeeNH9UWHcTeHkT0HbSOH8Ra9fGu9IG09MFe9WFQAOF7D0F4EuF8FmFQGGFqGpGWKuMhLNN8LmNEM8N5MaMeQVGWR0FrRWFQS0FDSmF5WmF5XmFI YSDXwf0X-fWXqfuXWg7X0gGSegJRugBROfyQyfWQWepMWWgM6W8LeVzLGW8KoWmGhemFufrFGgBEOgJAegJ9dg89Hfu98fa9LeeEKW0HlQ8IIOuISNWITGuIjFmJGFGK0F6N0F5O2FGOdFmOrGWOvNmP9PGPrQeXOdu ZPTUnG0UwH0UtJ0UeJiU8K8SuKLJOKNIXKeIKL8IjM0L1P0ULbuUkcmUudmUqf8UWfqTugCSugKBegKAGg89tfu9dfW9ReW9UcO9lbeAGbEBWb3Kub1LmanL_aGLcZOA0JV9dIe9THe9VGO9nFeAOFDBOF5SmF4U8FHUWFZ aM4RGG4ROHORNSuR7UeQUW8PmX5OuXuNuYXMeZ5LGZUJmZkI8ZoGeZiF8ZSDuZ3CmYYBmXuAoX0A2W09hV89hUWA0U3AeTnE0TOEuTfG0UYGeUvI8VCJOV0KMUOKnTWKoT0KdSWK0RwJ8RaEmQ-CuQXBOPsAGP09eOI9BNW8rMe8fLe8cKW8jJO8_IO9QHWAGGTBOFeCmF4EOEnG0EnHWF1IeFTK8GOKeGZL5GOM0FMN0F6QGFAQuFT.KsLWKOKXJdJmIeJFHOJ0GGJ9FOJfEuKOEoLOFGMMG8N0HONRJmNrKONkKsNGK_MW bNwTRL0TqMmU0OmTyQuTgSmTCUOSVVuRdX8QbY8PWYsOGZPN0ZiLeZnKWZfJWZMIWYtH0XqGeXjGOXoG6YGF-Z0Ftf8FVfuF8g8EegGB8gIAWgB9_fu9ifO9bem9Zb09ZH09iG0A8FPAeFBBGF5EmFAFRFWG8GhGOGtGeGvH8GiImFcKGF2M8EtO0FAPuG0ROHGSZIu.N7MuMmLyMGL9LeKZL0KBKGJyJOJwIWK6HmKUHAL0GiLeGKMOG1NOFrPeG9RmGVSeGzTOHaU0IGURJ8UhK0UjKsUWLZU8M8TeMbT0MySGNFRGNRP0 cMKS1KOS9L0S4LWRsLuRWM8QGMUNeMpN8MiMfMOLeKuKnK8JmJlIeJjHmJ-H0KSGNL8FuM1FYN8FMOOFKPmFUR8FnSGGCT8GmTtHRUOI8UiIuUqJeUoKOUbLQTuMeSEN0RzNWRrOWRuR0SLReSdS0T2S6TmRqUmR8W0QGX6PNXuOGYbN0Z9LmZWKGZlIeZoH0ZeFWZHEAYmD0Y6BxXGB0WHAFV89bTm99SO8uQu8oP88vNW9BM09hKWAJJGB8I5C8H4DGGFEWFcFuF8HOErJ0EkKeEqM8F6NWFZOmGDPqH0QmI0RWJ9 dNwT8G8TEHeTEe0T9f8SvfmSWg5S0gFQ0gKO0gENWg2NCfmM-fGMueeMqYuMgY8MOXnLuXnJuZ5IOZdGeZnEmZUDmZ6CmYYBBX8AWWD9xV898Sm8oPm8_Me9jK0AFIuAuHuBwGmD8FtEWFGG8EwHeEvJ8FDKGFkM8GwMeGlNAFmNWFPOOF7R8F4S8FASoFW.MfMuMJM0LrLGLFKeKWKBJmJyIuJvI0K5HGKUGgL0GDLeFbNGFOPWFfReG0SdGTTOH4U0HmURIWUgJOUjKGUYL0UBLeTeM6T0MWSBMnRGM-P0 eMXRpJGRpK0RGKZQ8KtNmLBMmKzLTK0KeJdJWJPIOJTHWJjGmK7G8KiFhLOFNMGFOMuFjNOGGNeHONkR8NmS8O3ScOmSeQeSDT0RVUuQOWaP0XuNOYsLWZVJOZnHuZlGWZZFGZEE0YjCuY2BxXGB0WGAKVG9iU09ESe8xR88pPe8rO092MW9SL09-JmAeIfBOHjCHGuDOG7EeFXFuF7HGEsImEkKGEnLmEzN8FKOOFrPWGWQWHLROIO.MDSGLuRmL8RVHeRSGORYFmRsFXSOFdT0G1TmGmUTHmUyImV6JuU_KuUaLeTvM9T0 fFNHVG8HcHGHcSWHjTmHyUGIRUeKWUvL8V9LZVmLjX0LeYOLGZ8KeZTIuZeIGZsHraOHob8I7buIecLJGcZKmcmLOd9Lre8MBg8M4geLoh0LOhGKehUI0hfFmhKD_gWDDfuCaf8C2eGBidOBCamB0aGARZm8mZR89Z07sY87rWW7zVm8GVG8uUxAWUcAwUGBBTeBGH8BLGGBWFmBuFNCYF8FuF5GWFAH0FOHHFe gN-SvCuTCEGTJFuTJXeTEYOT3YuSmZESGZTPeZaO0ZSNOZ5MkXuMGXfLmXrK8Y-J8ZQHeZlG0ZjEmZTDcZ0CWYMBYXWAPW09XU88_S08oPe8wNG9ML8A8JGBDHmCGGqDWG5EuFcGOFOHuFRJOFoKOGHM8HUMWHTMrH0M-FGMiDeM0CZKuBrJOBWHeBeGWC1F0D1E8DEB8ChAWCQABC8A0BeA7B0AWAJB89bCm8OEu7YH877Je71M07IO07sPm8kR89rSDBG.MgN0MLM8LsLOLGKoKZKOJmK9IuK6I0KHHGKfGhL8GCLmFaNOFNPWFgReG0ScGUTOH5U0HmURIWUgJOUjKGUYL0UBLeTfM6T0MmROM-P8 hNrT0G0TAHOT8SWSrUWSBWGRGXbQ3YeOeZMN0ZkLOZlJuZSIeYuGuXcGWXVGGXZF-Y0FrYuFneuFdfWFDg0EmgDE8gJB8gIAGg49lfW9Ze89ZSW9aGu9lFuA9FOB8F6EGF5F8FGFhFmFxGuFyQ8G8RsGZSuHGTkI8UFJGUUKOUMLOTtM8T3MaS0MmQ8MoGuMuG8N7FeNWFJO8F7RWF5SWFM iAeFoG0FxGmFyIOFyXGFoYeFVZ8F0ZREGZZCmZaAWZR9_Z89iYe9aXu9ZWG9ZHO9iG09_FWAWFDCmF4EGF5F0FDFVFW.FqeGFvfOFVgWEehQDWhvCGhzB8hbAAgm9gfm9beeA0dWAucdB_c8DGc5EOcUFJdG jAeFZBmFrD8FxEuFyXGFoYeFLZGEOZYB8ZYAWZR9_Z89iYe9aXu9ZSO9UEG9GDW8uC-8OCd78C86dBe6SB86NAO6W8O707k807VA87fC087DG8kEG9XF0AW.FreGFwfOFWgWEehQDWhvCGhzB8haABgm9gfm9beeA0dWAucdC0c8DGc5EOcUFKdG kMFSlFmSjGGSRGuN2P8MfPuMXQWMfR8N6RuRxXuSGYWSFZ0RrZOQuZZNOZZMGZJLGYVHWTtGuTPGUTOG8TnFzUmFtf8FefjFGg3EmgFDugKBOgJAWgB9ufm9cf09ZHO9cGO9pFmAOFGBGF5EOF6FOFQFlFuFvGWFyJuG4KuGZLmGuL-HGM3HmLsIELOLWGJLyFmMSFONeF5ROF5SHFGSdFW lAeFoG0FyHuFyduFrfGFcfmFGg3EmgFDugKAegDA0fv9ifO9ZdW9ZHW9gG89uFeAGFKAmF9BeF4EmF9FOFQ mYnd-G8e5HOe5RGdzU8dfVWd5WmcGXtbGYja8ZJYmZhXGZnVuZbUmZFTmYjSsY0ReWkR0WRQOWkPKY8OWYuNeZOMmZfL8ZlJWZQIOYtGmXbGGXPFuXaFGYuEfZODmZZBOZZAWZRA0Z99iYe9bY09cGO9uFeA9FOAeFBD8F4EuFBFcFeFwGeFyQWG8SGGWT9H8TtHuUJImUUJmUMKeTvLGT9LcSGLmQeLoGmLzFuMOFNNOF6QGF5R8FIReFmRqGGRuH0RvQWS3S8SRT8T0TrTmUIUmUVVmULWbTuXDT8XYSGXiQWXjGuXpG8Y0FhYWFHZ8F7cWF6dWFPdrFm nNrT0G0TAHGTAROT5T0StUOSFW8RGXbQ0YgOOZRNOZgMGZnL8ZkK8ZXIeYuGmXPGGXDFsXWFGY_EeZRDmZZBGZZAWZRA0Z99gYW9ZXe9ZM09aGm9iG09_FWAeFBBeF4EOF6FOFQFmFwFxGmFyQGG2ROGGSGGwTOHuU8J8UTKWUJLGTyLvTOMMSeMfReMmQ0MnH0MsGGN1FmNWFJO8F7ROF5SWFM oNESnLWTCNWTIPmT2RuSTTuRYVeQOX2OuYFNGZ3L8ZdIuZoGeZZEWYwCmXxBGWaA6Uu9KT08uQu8pOe94MW9hKWAYIuBmHQDFGGEuFSH0EuJGEkLWEzNeFdPOGdQnHuRxJW.MSMeM6LmLeK-L3KOKOJ-JeJlImJiHuJvH8KKGZKuG8LWFWNGFKPeFfRuG0SqGWTcH2U8HmUaIeUpJWUpKGUcL0UBLaTeL_T0MdRGMoOu pNwTRL0TwNWT_QGTeSuSuV8RqWuQOYIOeZHMeZlL8ZlJeZPIeYxH8XsGeXdGOXfG8XsFRZ8EmZUB8ZYAWZR9_Z89iYe9aXm9ZMu9b909i8OA07uAQ7eB07VEe7XFG7jFh88Fx9GF-FeG8GOGOGlGeGqH0GkIuFYKWE_MOEuOGFFQ0G5RVHOSdJ0.N7MuMmLyMGL9LeKZL0KBKGJyJOJwIWK6HmKUHAL0GiLeGKMOG1NOFrPeG9RmGVSeGzTOHaU0IGURJ8UhK0UjKsUWLZU8M8TeMbT0MySGNFRGNRP0 qNwT78WTEA0TEXGT9YOSvZ0SPZORmZYO8ZVNNZ8MeXpMGXdLmXoK8YzJ0ZTHWZlFuZjEOZMD6YmBwXuAuWm9-VG9KTW8xRW8oPG8xN89KL89_JOAuHuBwGmD8FtEWFGG8EwHWEuIuF8K8FfLmGjM8GqMOGnMhGOMqFeMu9GM-8WND80Ne7hOG7WRe7VSe7nSz88.MfMuMJM0LrLGLFKeKWKBJmJyIuJvI0K5HGKUGgL0GDLeFbNGFOPWFfReG0SdGTTOH4U0HmURIWUgJOUjKGUYL0UBLeTeM6T0MWSBMnRGM-P0 rFmMRV8MaWGMVYWM9ZGLWZfKOZlJ8ZUI8Y-GmXyGOXqG0Y3FKZ8EeZUBGZZAeZTA8ZF9iYe9aXm9ZLW9bGe9iG09_FWAeFBBeF4EOF6FOFQFlFuFwGeFzPuG4R0GOS0H8T7I8TsJOUFLeUOM8Uf sLWRTJuRjLWRXN0Q-OGP-POOmQANGQmH8S8GGSgFrTOFuU8GGUhH0V8I0VLIuVJJmV4KOUkLZTmMGTWN8TWOuTnQGUCQaUWQjV0QbVeQIWGP8XdNeYfLOZSImZoG0ZfDWZ3BeY3AJWm9rW09UV89CTG9NRu9oQmAWPlBWOtCeOEE0NjJeMRKZLuK-L8KvKOKOJmJZJOIWJFHOJLGOJhFeKCEdLGDuLdD0LdB0LJA8L89YKu9CKW94K09CJO9ZIeAnH8CWFxEWFAGuEnJWEnLuFBNuFxPWG-QgIG tEKKoG0KnHOKZIWKIJ8JlJeI8J-HWKMH3L8GwMOGwSeH1TmHFUGHeUbJeUzKGVPKUVuKaWeKaY0KPYmK9Z8JmZOHuZjHGa7GzauGpdOGaduG8eEF8eRC8eQBOeGAtduAbd8AVb8AKaO9uZs8eZP89Z07tYG7qX07vW089VO8eV09xUWAHU8ASTeAZKeAjJGB3I8BjH0CbG8DfFWF0F4H0EsJGE_KGFKKcFe uNrT0G0TAHOTAXOT3YWSmZ5SOZNRmZXOeZZNeZPN1YuMsYOMnXeMmOmMfN8MQMGM0LWLOKsKeKRJOKAI8KMH8KxGQLuG7MmFzNuFyU0FvY8FlYmFOZEEuZTEGZZB0ZYA9ZG9iYe9ZX89eLW9rKGAFJ0AqHuBWG_CUG8DZFWEmF5G8EuHmEyJGFMKIFuLuHCMOHRMeHOMtH8NUFeNmFNOGFAPWF4RuF8SeFS vN5TRXmTZYOTVYuTDZGSeZVOmZYO0ZMNWY_MwXmJsNWJWMkJ8MOImMYIJNOF5XuEnYeEOZ8DmZSCmZa9mZY8lZG8RYm8RY89QVGEXH8F8FqFmFJGWF7LWF7M4FGMWFWNAGW wWNY9HGcyXed1YmcqZ8cWZNbWZZY8ZYXOZNWoYuWKXeUVP0U8N_TmNdTWNiTHO0SuP1QkYGQKZ0PeZSOeZZM8ZYLOZMKrYuKOXmILP8I0OAHeNeHGNhGwOGGARGEmXuEVYeE8Z8DeZQD0ZY9WZY8ZZG8CYe8DY08RX8D8H0DbFuE8FMFGF5IeF5JWFEK7FeKSG8KkGuMuOONGPBNePPNzP8OGOXQWGlQuFuRGFTRmFDSWF5VeF4WeFBX8FPXXFm xMISGFmSFGGR_GuNcO8NEOuN6PWNCQ8NYQuRnXuS0YeRxZ0RmZER8ZVPmZaNOZYMOZGLxYuLWYKJOUWJ0U6IeT-IGU7HuUWFqYOFOYyEuZJDeZZA8ZV9eZK9LZ09GYe9OY8DdQuDvQGE1PeDwP0DbOG96Gm8uG08zFe98FQ9uF7BWF4DWF6EWFPEyFmFPGOHmKmI8LAIWLIIuLAJGKnLhGOM8FmMeFNNmF5R0F6RuFJ yNCTWXmTfYOTbYuTJZGSmZVOuZYO8ZNNeZ1NHYWM-XmJlNuJGMyIuMlIWN2IBNmFBXeEdYuE0ZND8ZY9mZY8mZG8YZ08QYe8bXeD8LOFCFmFPEmFMDuF0D6EGCWDOCIBeCFAyBuAWB9A39m9w8uA08MAP7uB87aCe7OEG7NFW7XGm7rHm8GIm8uJc9eKGARLUCe zLoQ-G8R5H8R2ImQrJOQOJqPGK3JmK8J4KOIrKuIzLOJRM8QLV8QfW0QlXOQeYWQIZ8PmZSOmZaBWZYAmZPAMZ8A2Ye9wXuA0VeAFV8AeUpBmUbHEUWHwUGIATmI1TGHYSWA0J89iIG9cH89iG8A0FYAeFBBWF5PGF5QOFKQmFe !DSH0OiH9Q0HWdeHPfOHDfmGug3FmgJC8gHBWg5B2feAsf0Aqe0BBQ0BLOeBeO7CGNmEmNfFmNiGNNuGmOC.HUH0HeIOHGJeGWKZFOL9E0LLCeL2BWKGAuJDAiHuA_GeBmFcCuE-EOEoFmF6GsFu ?LkR5X8RMYWRNZuRAb8QicOQ0dVP8eQO0fEMmfrLOgHJugZIGggGmgdFOgPE0g1CrfWBmeqAOdR9Tbm93a09AZO9WYzA0YlAmYfD8YfE0YnEgZ8FmacGebFHObVI8bYIubQJWb8K0alKSa8KhZWKkYmKUXmJuWrJ0W0GbU8FwTOFPSWEwR0EjP8EuOGF8NxFWNiGONYIONYJ8NeJhNuK4OOKdQ0LDR0M6RuOOTUPWUUQUVm.KlH0KuIOKWJeJmKZIeLAHGLLFuL2EnKGE8JBDyHuEFGeF0FdG8E-HeEoJ0F5K6Fu 'DJGSVeGcWmG-e8Gzf0GofeGSg0FugFDegKC8gCBkg0BOfcBEf0BDduBcWeBsVOCGUuCmUgEmUbFuUsGCV8";
type Glyph = { adv: number; loops: P2[][] };
const FONT = lazy(() => { const m = new Map<string, Glyph>(), d = (s: string, i: number) => (A64.indexOf(s[i]) * 64 + A64.indexOf(s[i + 1])) / 8; GLYPHS.split(" ").forEach((g) => m.set(g[0], { adv: d(g, 1) / 218, loops: g.slice(3).split(".").map((l) => { const o: P2[] = []; for (let i = 0; i < l.length; i += 4) o.push([(d(l, i) - 60) / 218, (d(l, i + 2) - 120) / 218]); return o; }) })); m.set(" ", { adv: 0.36, loops: [] }); return m; });
/** fewer points for small things */
const thin = (l: P2[], e: number): P2[] => {
  const go = (p: P2[]): P2[] => { if (p.length < 3) return p; const a = p[0], b = p[p.length - 1], x = b[0] - a[0], y = b[1] - a[1], L = Math.hypot(x, y) || 1e-6; let k = 0, m = 0; p.forEach((q, i) => { const d = Math.abs(x * (q[1] - a[1]) - y * (q[0] - a[0])) / L; if (d > m) { m = d; k = i; } }); return m < e ? [a, b] : [...go(p.slice(0, k + 1)).slice(0, -1), ...go(p.slice(k))]; };
  const h = Math.floor(l.length / 2); return [...go(l.slice(0, h + 1)).slice(0, -1), ...go([...l.slice(h), l[0]]).slice(0, -1)];
};
const WHITE = C("#ffffff"), CHOC = C("#2a1420"), CHOC2 = C("#4a2433");
const layout = (s: string, e: number) => { let x = 0; const o: P2[][][] = []; [...s].forEach((c) => { const g = FONT().get(c) ?? FONT().get("?")!; if (g.loops.length) o.push(g.loops.map((l) => (e ? thin(l, e) : l).map(([a, b]) => [a + x, b - 0.5] as P2))); x += g.adv + 0.035; }); const w = x - 0.035; return { w, letters: o.map((g) => g.map((l) => l.map(([a, b]) => [a - w / 2, b] as P2))) }; };
/** a word: puffy glowing letters standing on a dark chocolate backing, so it reads against anything. key = "0|text", "1|text" for the light version */
const wordG = memo((key) => {
  const lo = key[0] === "1", s = key.slice(2), B = new Build(), { letters } = layout(s, lo ? 0.02 : 0);
  letters.forEach((g) => { slab(B, g, -0.02, 0.19, { bev: 0.075, steps: lo ? 1 : 4, face: WHITE, g: 1 }); slab(B, g, -0.17, 0.0, { bev: 0.03, steps: lo ? 1 : 2, out: 0.085, face: CHOC2, rim: CHOC, back: !lo }); });
  return B.done();
});
const wordW = memo((s) => layout(s, 0.02).w);

/* ------------------------------------------------------------------ the glow: hot in the middle, deep at the edges, burns away with uK */
const glowMat = () => {
  const u = { uCore: { value: C("#ffd34a") }, uEdge: { value: C("#ff7a00") }, uGain: { value: 1.3 }, uK: { value: 1 }, uF: { value: 9 }, uSeed: { value: 0 }, uAsh: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aG; varying float vG; varying vec3 vO;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvG=aG; vO=position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        varying float vG; varying vec3 vO; uniform vec3 uCore,uEdge; uniform float uGain,uK,uF,uSeed,uAsh;
        float gh(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float gn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.0-2.0*f); return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float burn=0.0; if(uK<0.999){ float q=gn(vO*uF+uSeed)*0.75+gn(vO*uF*2.7+uSeed)*0.25, th=uK*1.15; if(q>th) discard; burn=smoothstep(th-0.14,th,q); }
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(0.03,0.02,0.02),vec3(0.17,0.15,0.17),uAsh),vG);`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        { float fz=clamp(dot(normal,normalize(vViewPosition)),0.0,1.0); vec3 gl=mix(uEdge,uCore,smoothstep(0.35,0.97,fz))*(0.88+0.22*normal.y); gl+=uCore*pow(max(0.0,dot(normal,normalize(vec3(-0.45,0.7,0.62)))),30.0)*0.7;
          totalEmissiveRadiance+=vG*uGain*gl*mix(vec3(1.3,0.32,0.12),vec3(1.0),smoothstep(0.15,0.75,uK)); totalEmissiveRadiance+=(1.0-vG)*uEdge*uGain*0.035; totalEmissiveRadiance+=burn*vec3(2.6,0.9,0.2); }`);
  };
  m.customProgramCacheKey = () => "words-glow";
  return { m, u };
};
const QUAD = lazy(() => new THREE.PlaneGeometry(1, 1));
/** soft light in the air around a glowing thing; always faces the camera */
const Halo: React.FC<{ at?: V3; w: number; h?: number; color: THREE.Color; k: number }> = ({ at = [0, 0, 0], w, h = w, color, k }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color() }, uS: { value: new THREE.Vector2() }, uB: { value: 0 } },
    vertexShader: "varying vec2 q; uniform vec2 uS; uniform float uB; void main(){ q=position.xy*2.0; vec4 c=modelViewMatrix*vec4(0,0,0,1); float s=length(modelMatrix[0].xyz); c.xy+=position.xy*uS*s; c.z-=uB*s; gl_Position=projectionMatrix*c; }",
    fragmentShader: "varying vec2 q; uniform vec3 uC; void main(){ float r=length(q); float a=max(0.0,1.0-r); gl_FragColor=vec4(uC*a*a*(0.35+0.65*a),1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" }), []);
  if (k <= 0.004) return null;
  m.uniforms.uC.value.copy(color).multiplyScalar(k); m.uniforms.uS.value.set(w, h); m.uniforms.uB.value = 0.1;
  return <mesh position={at} geometry={QUAD()} material={m} frustumCulled={false} renderOrder={3} />;
};
const O3 = new THREE.Object3D();
/** many copies of one thing, placed by a function. Return false to hide one */
const Many: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; n: number; set: (i: number, o: THREE.Object3D) => THREE.Color | boolean | void; shadow?: boolean }> = ({ g, m, n, set, shadow }) => {
  const im = useMemo(() => { const x = new THREE.InstancedMesh(g, m, n); x.frustumCulled = false; for (let i = 0; i < n; i++) x.setColorAt(i, WHITE); return x; }, [g, m, n]);
  im.castShadow = !!shadow;
  useLayoutEffect(() => { for (let i = 0; i < n; i++) { O3.position.set(0, 0, 0); O3.rotation.set(0, 0, 0); O3.scale.set(1, 1, 1); const r = set(i, O3); if (r === false) O3.scale.set(0, 0, 0); O3.updateMatrix(); im.setMatrixAt(i, O3.matrix); if (r instanceof THREE.Color) im.setColorAt(i, r); } im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true; });
  return <primitive object={im} />;
};
const SPARK = lazy(() => new THREE.OctahedronGeometry(1, 0)), sparkM = lazy(() => new THREE.MeshBasicMaterial({ color: "#ffffff" }));
/** hot flecks thrown out of something, falling and dying */
export const Sparks: React.FC<{ a: number; at?: V3; n?: number; color?: THREE.Color; seed?: number; w?: number; v?: number; life?: number; size?: number }> = ({ a, at = [0, 0, 0], n = 18, color = GOLD.core, seed = 0, w = 0.3, v = 1.5, life = 0.6, size = 0.014 }) => {
  if (a <= 0 || a > life) return null;
  return <group position={at}><Many g={SPARK()} m={sparkM()} n={n} set={(i, o) => {
    const h = (k: number) => hash(seed * 7.7 + i * 3.17 + k), L = life * (0.55 + 0.45 * h(1)); if (a > L) return false; const u = a / L, an = h(2) * TAU, sp = v * (0.35 + 0.65 * h(3)), vx = Math.cos(an) * sp, vy = Math.abs(Math.sin(an)) * sp * 0.9 + 0.25, g = 5.5, dr = (1 - Math.exp(-3 * a)) / 3;
    o.position.set((h(4) - 0.5) * w + vx * dr, vy * dr - 0.5 * g * a * a, 0.05 + (h(5) - 0.3) * 0.5 * dr * v); const yy = vy * Math.exp(-3 * a) - g * a, xx = vx * Math.exp(-3 * a); o.rotation.z = Math.atan2(yy, xx); const k = size * (1 - u * u) * (0.6 + 0.7 * h(6)); o.scale.set(k * (1.2 + 1.4 * Math.hypot(xx, yy) * 0.5), k * 0.7, k * 0.7);
    return mix3(color, C("#ff3b10"), u * u).multiplyScalar(2.2 * (1 - 0.6 * u));
  }} /></group>;
};
const wispM = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uK: { value: 1 }, uC: { value: C("#aeb0c6") } },
  vertexShader: "attribute float aA; varying float vA; varying vec3 vN,vV; void main(){ vA=aA; vec4 p=modelViewMatrix*vec4(position,1.0); vN=normalMatrix*normal; vV=-p.xyz; gl_Position=projectionMatrix*p; }",
  fragmentShader: "varying float vA; varying vec3 vN,vV; uniform float uK; uniform vec3 uC; void main(){ float f=abs(dot(normalize(vN),normalize(vV))); gl_FragColor=vec4(uC,vA*uK*f*(0.35+0.65*f));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
/** a thin curl of smoke off a snuffed candle */
export const Wisp: React.FC<{ t: number; at?: V3; k: number; h?: number; s?: number; seed?: number; color?: string }> = ({ t, at = [0, 0, 0], k, h = 0.7, s = 1, seed = 0, color = "#aeb0c6" }) => {
  const NU = 40, ND = 8, m = useMemo(wispM, []), g = useMemo(() => { const b = new THREE.BufferGeometry(), n = (NU + 1) * (ND + 1), I: number[] = []; for (const [a, c] of [["position", 3], ["normal", 3], ["aA", 1]] as [string, number][]) b.setAttribute(a, new THREE.BufferAttribute(new Float32Array(n * c), c)); for (let i = 0; i < NU; i++) for (let j = 0; j < ND; j++) { const a = i * (ND + 1) + j, d = a + ND + 1; I.push(a, a + 1, d, d, a + 1, d + 1); } b.setIndex(I); return b; }, []);
  useLayoutEffect(() => {
    const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, A = g.attributes.aA as THREE.BufferAttribute;
    const at_ = (u: number) => { const e = u * u, q = u * 9 - t * 2.3 + seed; return V(s * (0.16 * e * Math.sin(q) + 0.05 * u * Math.sin(u * 21 - t * 3.1)), h * s * u, s * 0.1 * e * Math.cos(q)); };
    for (let i = 0; i <= NU; i++) { const u = i / NU, p = at_(u), d = at_(u + 0.01).sub(p).normalize(), x = V(0, 0, 1).cross(d).normalize(), y = d.clone().cross(x), r = s * (0.006 + 0.05 * u ** 1.4), al = Math.min(1, u * 12) * (1 - u) ** 1.1 * 0.62; for (let j = 0; j <= ND; j++) { const a = (j / ND) * TAU, n = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a) * 0.35).normalize(), k_ = i * (ND + 1) + j; P.setXYZ(k_, p.x + n.x * r * (1 + 0.6 * Math.abs(Math.cos(a))), p.y + n.y * r, p.z + n.z * r); N.setXYZ(k_, n.x, n.y, n.z + Math.abs(Math.sin(a)) * 0.8); A.setX(k_, al); } }
    P.needsUpdate = N.needsUpdate = A.needsUpdate = true;
  });
  if (k <= 0.004) return null; m.uniforms.uK.value = k; m.uniforms.uC.value.set(color);
  return <mesh position={at} geometry={g} material={m} frustumCulled={false} renderOrder={4} />;
};

/* ------------------------------------------------------------------ THE COUNTER: brass-edged split flaps with standing, glowing digits */
type Tone = { core: THREE.Color; edge: THREE.Color; gain: number };
const GOLD: Tone = { core: C("#ffbf2e"), edge: C("#ff7400"), gain: 1.32 }, AMBER: Tone = { core: C("#ff8a12"), edge: C("#ff3c00"), gain: 1.6 }, RED: Tone = { core: C("#ff2214"), edge: C("#b8000c"), gain: 1.8 };
const toneMix = (k: number): Tone => { const a = k < 1 ? GOLD : AMBER, b = k < 1 ? AMBER : RED, q = clamp01(k < 1 ? k : k - 1); return { core: mix3(a.core, b.core, q), edge: mix3(a.edge, b.edge, q), gain: lerp(a.gain, b.gain, q) }; };
const TW = 0.262, TH = 0.4, DIG = 0.292, COM = 0.062, FACE = C("#1d1030"), BRASS = C("#d79a35"), BACK = C("#7a4a1c");
/** key = "0|7": one whole tile with its digit. "0|_" = blank */
const tileG = memo((key) => {
  const lo = key[0] === "1", ch = key[2], B = new Build(); slab(B, [rrect(TW - 0.012, TH, 0.045, lo ? 2 : 5)], 0, 0.03, { bev: 0.016, steps: lo ? 1 : 3, face: FACE, rim: BRASS });
  const gl = FONT().get(ch); if (ch === "_" || !gl) return B.done();
  let x0 = 9, x1 = -9; gl.loops[0].forEach((p) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); }); const k = DIG, kx = Math.min(k, (TW - 0.05) / (x1 - x0)), cx = (x0 + x1) / 2;
  slab(B, gl.loops.map((l) => (lo ? thin(l, 0.014) : l).map(([x, y]) => [(x - cx) * kx, (y - 0.5) * k] as P2)), 0.026, 0.064, { bev: 0.02, steps: lo ? 1 : 4, face: WHITE, g: 1 });
  return B.done();
});
const topG = memo((k) => cut(tileG(k), true)), botG = memo((k) => cut(tileG(k), false));
const housG = lazy(() => { const B = new Build(); slab(B, [rrect(TW + 0.004, TH + 0.026, 0.055, 4)], -0.05, -0.002, { bev: 0.014, steps: 2, face: C("#0e0818"), rim: BACK, back: true }); return B.done(); });
const commaG = lazy(() => { const B = new Build(); slab(B, FONT().get(",")!.loops.map((l) => l.map(([x, y]) => [(x - 0.24) * 0.36, (y + 0.08) * 0.36] as P2)), -0.01, 0.045, { bev: 0.016, steps: 3, face: WHITE, g: 1 }); slab(B, FONT().get(",")!.loops.map((l) => l.map(([x, y]) => [(x - 0.24) * 0.36, (y + 0.08) * 0.36] as P2)), -0.05, 0.0, { out: 0.02, bev: 0.01, steps: 2, face: CHOC, back: true }); return B.done(); });
const axleG = lazy(() => { const B = new Build(); for (const s of [-1, 1]) { B.add(CYL(), "#b87a26", [s * 0.012, 0, 0], [0.016, 0.03, 0.016], [0, 0, Math.PI / 2]); B.ball([s * 0.04, 0, 0], [0.03, 0.03, 0.03], "#e3a53a"); } return B.done(); });
const FLIP = 0.12;
/** angle of a falling flap, with a clack and a small rebound */
const flapAt = (u: number) => (u <= 0 ? 0 : u < FLIP ? Math.PI * (u / FLIP) ** 1.9 : Math.PI - 0.42 * Math.abs(Math.sin((u - FLIP) * 21)) * Math.exp(-(u - FLIP) * 13));
const Tile: React.FC<{ a: string; b: string; th: number; m: THREE.Material; lo: string }> = ({ a, b, th, m, lo }) => {
  if (th <= 0.001 || a === b || th >= Math.PI - 0.002) return <><mesh geometry={housG()} material={m} castShadow /><mesh geometry={tileG(lo + (th <= 0.001 ? a : b))} material={m} /></>;
  const u = th / Math.PI, IN = -0.034, A = lo + a, B = lo + b;
  return (
    <>
      <mesh geometry={housG()} material={m} castShadow />
      <mesh geometry={topG(B)} material={m} position={[0, 0, IN * (1 - smooth((u - 0.35) / 0.6))]} />
      <mesh geometry={botG(A)} material={m} position={[0, 0, IN * smooth(u / 0.6)]} />
      <mesh geometry={topG(A)} material={m} rotation={[th, 0, 0]} />
      <mesh geometry={botG(B)} material={m} rotation={[th - Math.PI, 0, 0]} />
    </>
  );
};
type Num = number | ((t: number) => number);
const digs = (n: number) => String(Math.max(0, Math.round(n)));
const dAt = (s: string, p: number) => (p < s.length ? s[s.length - 1 - p] : "_");
/**
 * the number over a head. `at` = centre of the digits.
 * Best use: `n={left}` (a function of time): it finds its own changes, flips only the digits that change and whirls when it spins.
 * With a plain number: `hit` = seconds since it changed, `from` = what it was before (default n + 1).
 */
export const Counter: React.FC<{ t: number; at: V3; n: Num; hit?: number; from?: number; out?: number; s?: number; rattle?: number; ry?: number; rx?: number; rz?: number; tone?: number; spin?: number; lite?: boolean; maxW?: number; glow?: number; seed?: number }> = ({ t, at, n, hit, from, out = 0, s = 1, rattle = 0, ry = 0, rx = 0, rz = 0, tone, spin = 0, lite = false, maxW = 1.3, glow = 1, seed = 0 }) => {
  const G = useMemo(glowMat, []);
  const f = typeof n === "function" ? n : null, now = f ? f(t) : (n as number), S1 = digs(now);
  // what each place showed before, and how long ago it changed
  const N = 30, dt = 1 / 60, hist = f ? Array.from({ length: N }, (_, i) => digs(f(Math.max(0, t - i * dt)))) : null;
  const prev = !f && hit !== undefined && hit < 0.6 ? digs(from ?? now + 1) : S1;
  let since = hit ?? 9, len = Math.max(S1.length, prev.length); if (hist) { since = 9; for (let i = 1; i < N; i++) { len = Math.max(len, hist[i].length); if (since === 9 && hist[i] !== S1) since = (i - 1) * dt; } }
  const cells = Array.from({ length: len }, (_, p) => {
    const c1 = dAt(S1, p); let c0 = dAt(prev, p), u = c0 === c1 ? 9 : (hit ?? 9) - p * 0.035, fast = 0;
    if (hist) { u = 9; for (let i = 1; i < N; i++) { if (u === 9 && dAt(hist[i], p) !== c1) { u = (i - 1) * dt; c0 = dAt(hist[i], p); } if (i < 9 && dAt(hist[i], p) !== dAt(hist[i - 1], p)) fast++; } } else if (spin > 0 && p < S1.length - 1 - (S1.length > 3 ? 1 : 0)) fast = spin * 9;
    const whirl = fast >= 3 && c1 !== "_";
    let a = c0, b = c1, th = u >= 9 ? 0 : flapAt(u); if (u >= 9) a = b = c1;
    if (whirl) { const q = t * (17 + 2 * hash(p)) + p * 0.37, i = Math.floor(q); a = String((90000 - i) % 10); b = String((89999 - i) % 10); th = flapAt((q - i) * FLIP); }
    else if (rattle > 0 && u >= 0.4 && p === 0) { b = String((Number(c1) + 9) % 10); th = rattle * (0.16 + 0.2 * Math.abs(wobble(t, 13, 5)) + 0.08 * Math.sin(t * 61)); }
    const w = c1 === "_" ? 1 - smooth((u - 0.1) / 0.18) : c0 === "_" && u < 0.5 ? Math.max(0.02, spring01(u + 0.03, 3.4, 0.55)) : 1;
    return { a, b, th, w: whirl ? 1 : w, whirl, p };
  }).filter((c) => c.w > 0.02);
  const whirling = cells.filter((c) => c.whirl).length, jit = Math.min(1, whirling * 0.3 + rattle * 1.4);
  let x = 0; const pos = cells.map((c) => { if (c.p > 0 && c.p % 3 === 0) x -= COM * c.w; const cx = x - (TW * c.w) / 2, k = x + COM * c.w * 0.5; x -= TW * c.w; return { cx, k }; }), W = -x, fit = Math.min(1, maxW / W);
  const T = toneMix(tone ?? (now > 7 ? 0 : now > 4 ? 1 : 2)), beat = now <= 4 && tone === undefined ? 0.16 * Math.max(0, Math.sin(t * 6.2)) ** 6 : 0;
  const o = clamp01(out), dead = smooth(o / 0.32), flick = o > 0 && o < 0.36 ? 0.55 + 0.75 * hash(Math.floor(t * 24)) : 1, h1 = fade(since, 0.34), u = G.u;
  u.uCore.value.copy(T.core).lerp(C("#ff4a10"), dead * 0.8); u.uEdge.value.copy(T.edge).lerp(C("#7a0a00"), dead * 0.8);
  u.uGain.value = glow * T.gain * (1 - dead) * flick * (1 + 0.9 * h1 + beat + 0.18 * jit) + (o > 0.05 ? 0.5 * Math.max(0, 1 - Math.abs(o - 0.34) / 0.22) : 0); u.uAsh.value = dead;
  // drop, squash, ring back up; hang lower and crooked when dead
  const drop = since < 1.2 ? -0.085 * fade(since, 0.22) * smooth(since / 0.035) - 0.055 * ring(since - 0.03, 5.2, 5.5) : 0, sq = since < 1 ? 1 - 0.2 * fade(since - 0.02, 0.2) + 0.07 * ring(since - 0.05, 6, 6.5) : 1;
  const jx = jit * 0.011 * Math.sin(t * 83 + seed), jy = jit * 0.013 * Math.sin(t * 97 + 1), jr = jit * (0.028 * Math.sin(t * 71) + rattle * 0.05 * wobble(t, 11, 3));
  const idle = 1 - 0.7 * dead, y = 0.014 * Math.sin(t * 2.1 + seed) * idle - 0.05 * smooth((o - 0.2) / 0.5), tl = 0.018 * Math.sin(t * 1.45 + seed * 2) * idle + 0.055 * ring(since - 0.02, 4.4, 4.6) + 0.1 * spring01((o - 0.25) * 2.4, 1.2, 0.35);
  const lo = lite ? "1|" : "0|", k = s * fit;
  return (
    <group position={[at[0] + jx * s, at[1] + (y + drop + jy) * s, at[2]]} rotation={[rx + 0.16 * ring(since, 4.2, 6), ry, rz + tl + jr]} scale={[k / Math.sqrt(sq), k * sq, k]}>
      <Halo w={W + 0.95} h={1.12} color={T.edge} k={glow * (1 - dead) * flick * (0.36 + 0.55 * h1 + beat + 0.12 * jit)} />
      <group position={[W / 2, 0, 0]}>
        {cells.map((c, i) => (
          <group key={c.p}>
            {c.p > 0 && c.p % 3 === 0 && <mesh geometry={commaG()} material={G.m} position={[pos[i].k, -0.135, 0.01]} scale={Math.max(0.02, c.w)} />}
            <group position={[pos[i].cx, c.whirl ? 0.012 * Math.sin(t * 90 + c.p * 2) : 0, 0]} scale={[c.w, 0.6 + 0.4 * c.w, 1]}><Tile a={c.a} b={c.b} th={c.th} m={G.m} lo={lo} /></group>
          </group>
        ))}
      </group>
      {!lite && <><mesh geometry={axleG()} material={G.m} position={[W / 2 + 0.005, 0, 0]} /><mesh geometry={axleG()} material={G.m} position={[-W / 2 - 0.005, 0, 0]} /></>}
      {since < 0.6 && !whirling && <Sparks a={since} n={lite ? 8 : 22} color={T.core} seed={now + seed} w={W} />}
      {whirling > 1 && !lite && <Sparks a={fr(t * 2.4) * 0.6} n={14} color={T.core} seed={Math.floor(t * 2.4)} w={W} v={2} />}
      {o > 0.12 && <Wisp t={t} at={[0.02, 0.16, 0.06]} k={smooth((o - 0.12) / 0.2) * (1 - 0.55 * smooth((o - 0.65) / 0.35))} h={0.95} s={0.9 / fit} seed={seed} />}
    </group>
  );
};

/* ------------------------------------------------------------------ words as things */
/** one spent word. s = 1: capitals 0.13 m tall. k: 1 = alight, falling to 0 = fizzled away. rot = [x, y, z] */
export const WordBead: React.FC<{ t: number; text: string; at: V3; s?: number; k?: number; rot?: V3 | number; tone?: number; hit?: number; lite?: boolean; halo?: number; seed?: number }> = ({ t, text, at, s = 1, k = 1, rot = [0, 0, 0], tone = 0, hit, lite = false, halo = 1, seed = 0 }) => {
  const G = useMemo(glowMat, []);
  if (k <= 0.002) return null;
  const T = toneMix(tone), u = G.u, h = hit === undefined ? 0 : fade(hit, 0.35), br = 1 + 0.07 * Math.sin(t * 5.3 + seed * 3) + 0.05 * Math.sin(t * 13 + seed), r = typeof rot === "number" ? ([0, 0, rot] as V3) : rot, q = 0.13 * s, sq = hit === undefined ? 1 : 1 - 0.25 * fade(hit, 0.16) + 0.1 * ring(hit, 6, 7);
  const lit = smooth((k - 0.1) / 0.75); u.uCore.value.copy(T.core); u.uEdge.value.copy(T.edge); u.uK.value = k >= 0.995 ? 1 : k * 0.98; u.uSeed.value = seed * 5.1; u.uGain.value = T.gain * br * (0.25 + 0.75 * lit) * (1 + 0.8 * h) * (k < 0.99 && k > 0.3 ? 0.8 + 0.35 * hash(Math.floor(t * 30) + seed) : 1);
  return (
    <group position={at} rotation={r} scale={[q / Math.sqrt(sq), q * sq, q]}>
      <Halo w={wordW(text) + 2.6} h={3.2} color={T.edge} k={halo * lit * br * (0.32 + 0.4 * h)} />
      <mesh geometry={wordG((lite ? "1|" : "0|") + text)} material={G.m} castShadow />
      {k < 0.98 && k > 0.02 && !lite && <group scale={1 / 0.13}><Many g={SPARK()} m={sparkM()} n={12} set={(i, o) => { const p = fr(t * (0.9 + 0.5 * hash(i)) + hash(i * 3.1)), W = wordW(text) * 0.13; o.position.set((hash(i * 5.3 + Math.floor(t)) - 0.5) * W + 0.02 * Math.sin(t * 9 + i), -0.03 + 0.22 * p, 0.03); o.scale.setScalar(0.006 * (1 - p) * Math.min(1, (1 - k) * 4)); return C("#ff9a2e").multiplyScalar(2.4 * (1 - p)); }} /></group>}
    </group>
  );
};
/** where a dropped word is `a` seconds after it left `from`: a little hop, then bounces to rest. floor = a height, or the exact spot it must end on */
export const fallBead = (a: number, from: V3, floor: number | V3, seed = 0): V3 => {
  if (a <= 0) return from; const g = 6.2, to = typeof floor === "number" ? null : floor, fy = to ? to[1] : (floor as number), v0 = 0.75 + 0.3 * hash(seed * 3.7), H = Math.max(0, from[1] - fy), T0 = (v0 + Math.sqrt(v0 * v0 + 2 * g * H)) / g, vi = Math.sqrt(v0 * v0 + 2 * g * H);
  const legs = [T0]; let v = vi * (to ? 0.28 : 0.42), y = fy, b = a - T0; if (b < 0) y = from[1] + v0 * a - 0.5 * g * a * a; else { for (let i = 0; i < 3; i++) { const L = (2 * v) / g; legs.push(L); if (b < L) { y = fy + v * b - 0.5 * g * b * b; b = -1; break; } b -= L; v *= to ? 0.3 : 0.45; } }
  const end = T0 + 0.35 + 0.3 * hash(seed), u = clamp01(a / (to ? T0 * 1.02 : end)), e = to ? u : 1 - (1 - u) ** 1.6, dx = to ? to[0] - from[0] : (hash(seed * 9.1) - 0.5) * 0.9, dz = to ? to[2] - from[2] : 0.12 + 0.35 * hash(seed * 5.3); return [from[0] + dx * e, y, from[2] + dz * e];
};
/** seconds until the first touch */
export const fallTime = (from: V3, floor: number | V3, seed = 0) => { const v0 = 0.75 + 0.3 * hash(seed * 3.7), H = Math.max(0, from[1] - (typeof floor === "number" ? floor : floor[1])); return (v0 + Math.sqrt(v0 * v0 + 12.4 * H)) / 6.2; };
/** a tumble that settles leaning back a little, still readable */
export const fallRot = (a: number, seed = 0, T = 0.7): V3 => { const s = hash(seed * 2.3) > 0.5 ? 1 : -1, u = clamp01(a / T), end = (hash(seed * 4.9) - 0.5) * 0.5; return [-0.45 * smooth((a - T) / 0.25) + 0.7 * Math.sin(u * Math.PI) * s, 0.5 * Math.sin(u * Math.PI) * s, end * u + s * 0.5 * Math.sin(u * Math.PI * 1.5) + 0.25 * ring(a - T, 4, 6) * s]; };

/* ------------------------------------------------------------------ the meteor shower */
const HELLOS = ["hello", "love", "Pip", "hi", "yes", "you", "home", "hey", "sing", "friend", "hum", "more"];
const PATH = `attribute vec3 iA,iB; attribute vec4 iC; uniform float uA; uniform vec3 uTo; varying float vL;
  vec3 path(float u){ vec3 p=mix(iA,uTo+iB,u); p.y+=iC.y*4.0*u*(1.0-u); float w=sin(3.14159*u); p.x+=0.35*w*sin(u*5.0+iC.w*6.3); p.z+=0.35*w*cos(u*4.0+iC.w*9.1); return p; }
  float head(){ float u=clamp((uA-iC.x)/iC.z,0.0,1.0); vL=smoothstep(0.0,0.07,u)*(1.0-smoothstep(0.965,1.0,u)); return u*(0.62+0.38*u); }`;
const HOT = "vec3 gold(float k){ return mix(vec3(1.0,0.30,0.02),vec3(1.0,0.72,0.22),k); }";
/** hundreds of small golden words arcing in with trails of light. a = seconds since they set off; they land between 1.1 s and about 3.6 s. from = middle(s) of where they rise, spread = how far around it */
export const Comets: React.FC<{ t: number; a: number; from?: V3 | V3[]; to: V3; n?: number; spread?: V3; high?: number; dur?: number; s?: number; words?: string[]; over?: number }> = ({ t, a, from, to, n = 260, spread = [9, 0.8, 5], high = 3.4, dur = 1.9, s = 1, words = HELLOS, over = 1.9 }) => {
  const src = (from === undefined ? [[to[0], 0.4, to[2] + 11] as V3] : typeof from[0] === "number" ? [from as V3] : (from as V3[])), key = JSON.stringify([src, n, spread, high, dur, s, words, over]);
  const M = useMemo(() => {
    const uA = { value: 0 }, uT = { value: 0 }, uTo = { value: V() }, list = Array.from({ length: n }, (_, i) => { const h = (k: number) => hash(i * 3.713 + k * 1.37), o = src[i % src.length], big = h(9) > 0.8 ? 1.45 : 1; return { A: [o[0] + (h(1) - 0.5) * 2 * spread[0], o[1] + h(2) * spread[1], o[2] + (h(3) - 0.5) * 2 * spread[2]], B: [(h(4) - 0.5) * 0.25, (h(5) - 0.5) * 0.12, 0], C: [h(6) * over, high * (0.55 + 0.75 * h(7)), dur * (0.8 + 0.45 * h(8)), i / n], s: 0.085 * s * big * (0.75 + 0.5 * h(10)), w: i % words.length }; });
    const inst = (g: THREE.InstancedBufferGeometry, L: typeof list) => { g.setAttribute("iA", new THREE.InstancedBufferAttribute(new Float32Array(L.map((q) => q.A).reduce((x, y) => x.concat(y), [] as number[])), 3)); g.setAttribute("iB", new THREE.InstancedBufferAttribute(new Float32Array(L.map((q) => q.B).reduce((x, y) => x.concat(y), [] as number[])), 3)); g.setAttribute("iC", new THREE.InstancedBufferAttribute(new Float32Array(L.map((q) => q.C).reduce((x, y) => x.concat(y), [] as number[])), 4)); g.setAttribute("iS", new THREE.InstancedBufferAttribute(new Float32Array(L.map((q) => q.s)), 1)); g.instanceCount = L.length; return g; };
    const wm = new THREE.ShaderMaterial({ uniforms: { uA, uTo }, vertexShader: `${PATH} attribute float iS; varying float vZ,vH; void main(){ float u=head(); vec4 c=viewMatrix*modelMatrix*vec4(path(u),1.0); float s=iS*vL*(1.0+0.35*(1.0-u))*mix(1.0,0.3,smoothstep(0.55,0.95,u)); float r=0.35*sin(uA*2.6+iC.w*40.0); vec2 q=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy; c.xyz+=vec3(q,position.z)*s; vZ=normal.z; vH=0.6+0.4*fract(iC.w*17.0); gl_Position=projectionMatrix*c; }`,
      fragmentShader: `${HOT} varying float vZ,vH,vL; void main(){ gl_FragColor=vec4(gold(vZ*vH)*mix(0.7,1.7,vZ),1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    const seg = 7, tp: number[] = [], ti: number[] = []; for (let i = 0; i <= seg; i++) { tp.push(i / seg, -1, 0, i / seg, 1, 0); if (i) { const q = i * 2; ti.push(q - 2, q - 1, q, q - 1, q + 1, q); } }
    const tg = inst(new THREE.InstancedBufferGeometry(), list); tg.setAttribute("position", new THREE.Float32BufferAttribute(tp, 3)); tg.setIndex(ti);
    const tm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA, uTo }, vertexShader: `${PATH} attribute float iS; varying vec2 q; varying float vF; void main(){ float u=head(), v=u-0.26*(1.0-position.x)*(0.5+0.5*u); v=max(v,0.0); vec4 a=viewMatrix*modelMatrix*vec4(path(v),1.0), b=viewMatrix*modelMatrix*vec4(path(v+0.01),1.0); vec2 d=normalize(b.xy/-b.z-a.xy/-a.z+1e-6); a.xy+=vec2(-d.y,d.x)*position.y*iS*0.5*position.x; q=position.xy; vF=1.0-0.72*smoothstep(0.6,0.95,u); gl_Position=projectionMatrix*a; }`,
      fragmentShader: `${HOT} varying vec2 q; varying float vL,vF; void main(){ float e=1.0-q.y*q.y; gl_FragColor=vec4(gold(q.x*e)*e*q.x*q.x*vL*0.85*vF,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    const dust: typeof list = []; for (let i = 0; i < n * 3; i++) dust.push(list[i % n]); const dg = inst(new THREE.InstancedBufferGeometry(), dust); dg.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); dg.setIndex([0, 1, 2, 0, 2, 3]); dg.setAttribute("iR", new THREE.InstancedBufferAttribute(new Float32Array(dust.map((_, i) => hash(i * 1.93 + 0.7))), 1));
    const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA, uT, uTo }, vertexShader: `${PATH} attribute float iR; uniform float uT; varying vec2 q; varying float vD; void main(){ float u=head(), g=0.06+0.34*iR, v=u-g; float on=step(0.0,v)*vL; vec3 p=path(max(v,0.0)); p+=(vec3(fract(iR*17.0),fract(iR*41.0),fract(iR*73.0))-0.5)*0.35*g/0.2; p.y-=0.5*g; vec4 c=viewMatrix*modelMatrix*vec4(p,1.0); vD=on*(1.0-iR)*(0.35+0.65*pow(abs(sin(uT*7.0+iR*90.0)),3.0)); c.xy+=position.xy*(0.012+0.016*fract(iR*29.0))*on; q=position.xy; gl_Position=projectionMatrix*c; }`,
      fragmentShader: `${HOT} varying vec2 q; varying float vD; void main(){ float r=max(0.0,1.0-length(q)); gl_FragColor=vec4(gold(r)*r*r*vD*2.6,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    const lots = words.map((w, i) => { const L = list.filter((q) => q.w === i), B = new Build(); layout(w, 0.028).letters.forEach((g) => slab(B, g, -0.1, 0.1, { bev: 0.05, steps: 1, face: WHITE })); const b = B.done(), g = inst(new THREE.InstancedBufferGeometry(), L); g.setAttribute("position", b.attributes.position); g.setAttribute("normal", b.attributes.normal); g.setIndex(b.index); return g; });
    return { uA, uT, uTo, wm, tg, tm, dg, dm, lots };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (a <= 0 || a > over + dur * 1.3) return null;
  M.uA.value = a; M.uT.value = t; M.uTo.value.set(...to);
  return <>{M.lots.map((g, i) => <mesh key={i} geometry={g} material={M.wm} frustumCulled={false} />)}<mesh geometry={M.tg} material={M.tm} frustumCulled={false} renderOrder={5} /><mesh geometry={M.dg} material={M.dm} frustumCulled={false} renderOrder={6} /></>;
};

/** a row of little brass-edged slots that words drop into. fill[i] 0..1: 0 = empty and waiting, rising = the word pops in and lights, back to 0 = it burns out */
const slotG = memo((key) => { const B = new Build(), w = Number(key); slab(B, [rrect(w, 0.2, 0.05, 5)], -0.03, 0.0, { bev: 0.016, steps: 3, face: FACE, rim: BRASS, back: true }); for (let i = 0, n = Math.max(1, Math.round((w - 0.1) / 0.075)); i < n; i++) B.ball([(i - (n - 1) / 2) * 0.075, -0.045, 0.001], [0.022, 0.006, 0.006], "#5b3f78"); return B.done(); });
const flatG = memo((s) => { const B = new Build(); layout(s, 0).letters.forEach((g) => slab(B, g, 0, 0.24, { bev: 0.075, steps: 4, face: WHITE, g: 1 })); return B.done(); });
const SlotWord: React.FC<{ t: number; s: string; k: number; w: number; i: number; tone: number }> = ({ t, s, k, w, i, tone }) => {
  const G = useMemo(glowMat, []), G2 = useMemo(glowMat, []), T = toneMix(tone), q = clamp01(k), over = k > 0 ? 1 + 0.35 * Math.sin(Math.PI * q) * (1 - q) : 1; G.u.uCore.value.copy(T.core); G.u.uEdge.value.copy(T.edge); G.u.uGain.value = T.gain * (0.85 + 0.5 * (1 - q)) * (1 + 0.05 * Math.sin(t * 5 + i)); G.u.uK.value = q > 0.99 ? 1 : 0.3 + 0.7 * q; G.u.uF.value = 6;
  return <><mesh geometry={slotG(w.toFixed(3))} material={G2.m} castShadow /><Halo w={w + 0.35} h={0.6} color={T.edge} k={0.3 * q} />{q > 0.01 && <mesh geometry={flatG(s)} material={G.m} position={[0, 0, 0.002]} scale={0.118 * over * (0.4 + 0.6 * smooth(q * 1.6))} />}</>;
};
export const Slots: React.FC<{ t: number; at: V3; words: string[]; fill: number[]; s?: number; ry?: number; maxW?: number; tone?: number }> = ({ t, at, words, fill, s = 1, ry = 0, maxW = 1.3, tone = 0 }) => {
  const W = words.map((w) => Math.max(0.17, wordW(w) * 0.118 + 0.1)), tot = W.reduce((a, b) => a + b + 0.03, -0.03), k = s * Math.min(1, maxW / tot); let x = -tot / 2;
  return <group position={[at[0], at[1] + 0.008 * s * Math.sin(t * 1.9), at[2]]} rotation={[0, ry, 0.012 * Math.sin(t * 1.3)]} scale={k}>{words.map((w, i) => { const c = x + W[i] / 2; x += W[i] + 0.03; const f = fill[i] ?? 0, kick = f > 0 && f < 1 ? Math.sin(Math.PI * f) : 0; return <group key={i} position={[c, -0.02 * kick, 0]} scale={1 + 0.08 * kick}><SlotWord t={t} s={w} k={f} w={W[i]} i={i} tone={tone} /></group>; })}</group>;
};

/* ------------------------------------------------------------------ bodies: eyes with real lids, mouths that sit on the skin, rubber limbs */
const clothM = lazy(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }));
const glossM = lazy(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36 }));
const inkM = lazy(() => new THREE.MeshStandardMaterial({ color: "#1d1226", roughness: 0.5 }));
const wetM = lazy(() => new THREE.MeshStandardMaterial({ color: "#cfeaff", roughness: 0.05, transparent: true, opacity: 0.85, emissive: "#7fc0f5", emissiveIntensity: 0.28 }));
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
  m.customProgramCacheKey = () => "words-eye";
  return { m, u };
};
const EYEG = lazy(() => new THREE.SphereGeometry(1, 40, 26));
const upY = (x: number, xo: number, b: number, w: number, hv: number, happy: number) => { const o = (0.86 - hv * 0.5) * Math.sqrt(Math.max(0, 1 - x * x * 0.98)) + w * (-0.26 * xo - 0.05); return lerp(o, lerp(-0.34 + 0.36 * x * x, 0.12 - 0.5 * x * x, happy), b); };
const loY = (x: number, xo: number, b: number, w: number, hv: number, happy: number, sm: number) => Math.min(upY(x, xo, b, w, hv, happy) - 0.004, lerp(lerp(-0.93 * Math.sqrt(Math.max(0, 1 - x * x)), -0.45 - 0.42 * x * x, sm * 0.85), lerp(-0.34 + 0.36 * x * x, 0.12 - 0.5 * x * x, happy) - 0.01, b));
const NX = 22, NY = 5;
const gridG = (nx: number, ny: number, flip = false) => { const g = new THREE.BufferGeometry(), n = (nx + 1) * (ny + 1), I: number[] = []; g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = a + ny + 1; flip ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1); } g.setIndex(I); return g; };
type EyeP = { t: number; side: number; look: [number, number]; blink: number; smile?: number; worry?: number; wet?: number; heavy?: number; fear?: number; glow?: number; c: EyeLook; lid: THREE.Material; lashes?: number; lash?: number };
/** a unit eye facing +z */
const Eye: React.FC<EyeP> = ({ t, side, look, blink, smile = 0, worry = 0, wet = 0, heavy = 0, fear = 0, glow = 0, c, lid, lashes = 0, lash = 1 }) => {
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
const Mouth: React.FC<{ at: P2; w: number; open: number; smile: number; z: Skin; r?: number; teeth?: boolean; wob?: number; tall?: number }> = ({ at, w, open, smile, z, r = 0.012, teeth = false, wob = 0, tall = 0.95 }) => {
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

/* ------------------------------------------------------------------ the blueberry: 0.42 m of trouble. Units below = its own radius */
const BR = 0.155, BB: V3 = [1.02, 0.95, 0.97], STAND = 1.36, SITS = 0.9;
const bz: Skin = (x, y) => BB[2] * Math.sqrt(Math.max(0.02, 1 - (x / BB[0]) ** 2 - (y / BB[1]) ** 2));
const berryG = lazy(() => sculptUV(56, 40, (d) => { const p = ell(d, BB), q = Math.max(0, d.y); p.y -= 0.13 * Math.exp(-(d.x * d.x + d.z * d.z) / 0.06) * q; p.x *= 1 + 0.05 * Math.max(0, -d.y); p.z *= 1 + 0.03 * Math.max(0, -d.y); return p; }, (d) => {
  const deep = C("#2c3f96"), mid = C("#4c68c9"), bloom = C("#93aeea"), c = mix3(deep, mid, 0.5 + 0.5 * d.y + 0.35 * (n3(d.x, d.y, d.z, 3) - 0.5)); c.lerp(bloom, clamp01(0.42 * smooth((d.y + 0.35) / 1.1) + 0.5 * smooth((n3(d.x + 2, d.y, d.z, 5.2) - 0.52) / 0.12)) * 0.72);
  const ck = Math.min(Math.hypot((d.x - 0.62) / 0.2, (d.y + 0.27) / 0.13), Math.hypot((d.x + 0.62) / 0.2, (d.y + 0.27) / 0.13)); if (d.z > 0) c.lerp(C("#e07fb4"), 0.62 * Math.exp(-ck * ck)); return c; }));
const berryM = lazy(() => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, sheen: 1, sheenColor: C("#a9c2ff"), sheenRoughness: 0.45 }));
const berryLid = lazy(() => new THREE.MeshStandardMaterial({ color: "#4763c4", roughness: 0.75 }));
const mitG = lazy(() => { const B = new Build(), c = "#6f8be0"; B.ball([0, 0.09, 0], [0.16, 0.19, 0.14], c); [-0.08, 0.0, 0.08].forEach((x, i) => B.ball([x, 0.235 - 0.02 * Math.abs(i - 1), 0.015], [0.058, 0.09, 0.062], c)); B.ball([0.15, 0.09, 0.05], [0.055, 0.1, 0.055], c, [0, 0, -0.65]); return B.done(); });
/** a little open palm, bowl up; thumb on +x */
const palmG = lazy(() => { const B = new Build(), c = C("#7d98e8"), in_ = C("#a9bdf5"), g = new THREE.SphereGeometry(1, 22, 14), P = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = Math.hypot(x, z); P.setXYZ(i, x * 0.24, y > 0 ? 0.02 + 0.11 * r * r * r - 0.05 * (1 - r) : y * 0.13, z * 0.25); } g.computeVertexNormals(); B.add(g, (p) => mix3(c, in_, smooth((p.y + 0.02) / 0.05))); for (let i = 0; i < 4; i++) { const a = -0.62 + i * 0.41; B.ball([Math.sin(a) * 0.245, 0.09, Math.cos(a) * 0.26], [0.055, 0.105, 0.055], c, [0.35, a, 0]); } B.ball([-0.235, 0.08, -0.02], [0.055, 0.1, 0.06], c, [0, 0, 0.4]); return B.done(); });
const bootG = lazy(() => { const B = new Build(), y = "#ffc21f", d = "#d98a08"; B.add(sculptUV(18, 12, (q) => V(q.x * (0.19 - 0.02 * q.z), q.y < 0 ? q.y * 0.09 : q.y * (0.17 - 0.05 * q.z), q.z * 0.29 + 0.09), () => C(y)), y); B.add(CYL(), y, [0, 0.2, -0.05], [0.155, 0.32, 0.155]); B.add(CYL(), d, [0, 0.35, -0.05], [0.172, 0.05, 0.172]); B.add(CYL(), "#f4e4c4", [0, 0.372, -0.05], [0.14, 0.02, 0.14]); B.ball([0, -0.085, 0.085], [0.195, 0.045, 0.3], d); return B.done(); });
type LeafDef = { p: V3; d: V3; l: number; w: number; c: THREE.Color; q: number };
const crownL = lazy(() => { const L: LeafDef[] = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; L.push({ p: [Math.sin(a) * 0.2, 0.86, Math.cos(a) * 0.2], d: [Math.sin(a) * 1.0, 0.62, Math.cos(a) * 1.0], l: 0.3, w: 0.16, c: C("#5876d0"), q: 0.25 }); } for (let i = 0; i < 9; i++) { const a = i * 2.4 + 0.5, r = 0.05 + 0.1 * hash(i * 3); L.push({ p: [Math.sin(a) * r, 0.83, Math.cos(a) * r], d: [Math.sin(a) * (0.35 + 0.85 * hash(i * 7.1)), 1.1, Math.cos(a) * (0.3 + 0.6 * hash(i * 5.3)) + 0.12], l: 0.55 + 0.34 * hash(i * 1.7), w: 0.12 + 0.045 * hash(i), c: mix3(C("#4fae4c"), C("#b4e066"), hash(i * 9.7)), q: 1 }); } return L; });
/** a messy tuft of leaves that droops, perks up and shakes */
const Tuft: React.FC<{ t: number; list: LeafDef[]; droop: number; perk: number; sway: V3 }> = ({ t, list, droop, perk, sway }) => {
  const SG = 8, g = useMemo(() => { const q = new THREE.BufferGeometry(), n = list.length * (SG + 1) * 3, I: number[] = []; for (const a of ["position", "normal", "color"]) q.setAttribute(a, new THREE.BufferAttribute(new Float32Array(n * 3), 3)); list.forEach((_, i) => { for (let j = 0; j < SG; j++) for (let k = 0; k < 2; k++) { const a = i * (SG + 1) * 3 + j * 3 + k; I.push(a, a + 3, a + 1, a + 3, a + 4, a + 1); } }); q.setIndex(I); return q; }, [list]);
  useLayoutEffect(() => {
    const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, K = g.attributes.color as THREE.BufferAttribute;
    list.forEach((L, i) => { const d = V(...L.d).normalize(), p = V(...L.p), out_ = V(L.d[0], 0, L.d[2]).normalize(), side = V(0, 1, 0).cross(d).normalize().multiplyScalar(L.d[2] < 0 ? -1 : 1).add(V(L.q * (0.9 + 0.5 * hash(i * 2.9)), 0, 0)), l = L.l * (1 + 0.12 * perk * L.q);
      side.addScaledVector(d, -side.dot(d)).normalize();
      for (let j = 0; j <= SG; j++) { const u = j / SG, w = L.w * Math.max(0, Math.sin(Math.PI * (0.05 + u * 0.95) ** 0.72)) ** 0.8, nn = d.clone().cross(side).normalize(), dk = mix3(L.c.clone().multiplyScalar(0.7), L.c, u);
        for (let k = 0; k < 3; k++) { const v = i * (SG + 1) * 3 + j * 3 + k, e = k - 1; P.setXYZ(v, p.x + side.x * w * e + nn.x * 0.24 * w * Math.abs(e), p.y + side.y * w * e + nn.y * 0.24 * w * Math.abs(e), p.z + side.z * w * e + nn.z * 0.24 * w * Math.abs(e)); { const m = V(out_.x * 0.55 + side.x * e * 0.55, 0.75, out_.z * 0.55 + side.z * e * 0.55 + 0.25).normalize(); N.setXYZ(v, m.x, m.y, m.z); } const c = k === 1 ? dk.clone().multiplyScalar(1.3) : dk; K.setXYZ(v, c.r, c.g, c.b); }
        const wv = 0.09 * Math.sin(t * 2.3 + i * 1.7 + u * 2) * L.q; d.addScaledVector(out_, (0.07 + 0.36 * droop - 0.08 * perk) * L.q * 0.9).add(V(0, (-0.15 - 0.44 * droop * u + 0.09 * perk) * L.q, 0)).add(V(sway[0] * u * L.q * 0.5 + wv * u, 0, sway[2] * u * L.q * 0.5)).normalize(); p.addScaledVector(d, l / SG); } });
    P.needsUpdate = N.needsUpdate = K.needsUpdate = true;
  });
  return <mesh geometry={g} material={leafM()} frustumCulled={false} castShadow />;
};
const leafM = lazy(() => { // light shines through a leaf: no dark undersides
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*0.16;"); }; m.customProgramCacheKey = () => "words-leaf"; return m;
});
const BERRY_EYE: EyeLook = { a: "#3b1a10", b: "#c8752a", white: "#ece8ea" };
type BerryP = { at: V3; ry?: number; s?: number; sit?: number; lean?: number; hands?: number; hide?: number; peek?: number };
/** the berry's own frame: body middle, how it leans and nods */
const berryPose = ({ sit = 0, lean = 0, hands = 0, hide = 0, peek = 0 }: BerryP) => { const h = hide * (1 - 0.9 * peek); return { cy: lerp(STAND, SITS, sit), rz: -lean * 0.42, rx: 0.62 * h + 0.1 * hide * peek + 0.13 * smooth(hands / 0.3) * (1 - 0.6 * smooth((hands - 0.5) / 0.5)) }; };
const berryOut = (p: V3, q: BerryP): V3 => { const o = berryPose(q), a = spin(p, [o.rx, 0, 0]), b = spin([a[0], a[1] + o.cy, a[2]], [0, 0, o.rz]), c = turn(b, q.ry ?? 0), k = BR * (q.s ?? 1); return [q.at[0] + c[0] * k, q.at[1] + c[1] * k, q.at[2] + c[2] * k]; };
/** where kept words sit in its open hands */
export const cup = (at: V3, ry = 0, s = 1, sit = 0, lean = 0): V3 => berryOut([0, -0.62, 1.26], { at, ry, s, sit, lean, hands: 1 });
/** the four words it kept, stacked in its open hands: i = 0..3 -> where, how turned, how big (for WordBead) */
export const keep = (i: number, at: V3, ry = 0, s = 1, sit = 0, lean = 0): { at: V3; rot: V3; s: number } => { const p = ([[-0.25, -0.27, 1.2], [0.25, -0.26, 1.18], [-0.33, -0.51, 1.3], [0.24, -0.49, 1.27]] as V3[])[i % 4]; return { at: berryOut(p, { at, ry, s, sit, lean, hands: 1 }), rot: [-0.12, ry, [0.1, -0.07, 0.05, -0.1][i % 4]], s: [0.2, 0.2, 0.195, 0.175][i % 4] * s }; };
/** the top of its lap when it sits (words land here) */
export const lap = (at: V3, ry = 0, s = 1): V3 => { const c = turn([0, 0.42, 1.0], ry); return [at[0] + c[0] * BR * s, at[1] + c[1] * BR * s, at[2] + c[2] * BR * s]; };
/**
 * `at` = the ground under its boots, or with sit = 1 the seat under it. hands: 0 = arms free, 0.25 = closed around something, 1 = open.
 * tuck = knees pulled up on the seat. walk = metres walked. reachTo = a point in the world for its +x hand (tugging, holding on). tears default to hide/sob.
 */
export const Blueberry: React.FC<{ t: number; at: V3; ry?: number; hide?: number; look?: [number, number]; peek?: number; blink?: number; open?: number; sob?: number; lean?: number; hands?: number; reach?: number; reachTo?: V3; joy?: number; s?: number; sit?: number; tears?: number; walk?: number; turnY?: number; tuck?: number; children?: React.ReactNode }> = ({ t, at, ry = 0, hide = 0, look = [0, 0], peek = 0, blink, open = 0, sob = 0, lean = 0, hands = 0, reach = 0, reachTo, joy = 0, s = 1, sit = 0, tears, walk, turnY = 0, tuck = 0, children }) => {
  const q: BerryP = { at, ry, s, sit, lean, hands, hide, peek }, o = berryPose(q), buried = hide * (1 - peek), wet = clamp01(tears ?? Math.max(sob, hide * 0.7, 0.18));
  const hic = sob * Math.max(0, Math.sin(t * 5.2)) ** 7, shud = sob * 0.02 * Math.sin(t * 31) * (0.3 + 0.7 * Math.max(0, Math.sin(t * 2.6))), br = 0.018 * Math.sin(t * 2.7), hop = joy * 0.16 * Math.abs(Math.sin(t * 8)) * (1 - sit), sq = 1 + br + 0.1 * hic - 0.05 * joy * Math.cos(t * 16) * (1 - sit);
  const bl = blink ?? Math.max(blinkAt(t, 1.3), smooth(buried * 1.3)), hw = smooth(hands / 0.25), op = smooth((hands - 0.25) / 0.75), up = hic * 0.12;
  const rw = clamp01(reach), local = reachTo ? (() => { const d = turn([reachTo[0] - at[0], reachTo[1] - at[1], reachTo[2] - at[2]], -ry).map((v) => v / (BR * s)) as V3, a = spin(d, [0, 0, -o.rz]); return spin([a[0], a[1] - o.cy - hop, a[2]], [-o.rx, 0, 0]); })() : ([0.62, 0.62, 1.15] as V3);
  const mix = (a: V3, b: V3, k: number) => lerpV(a, b, k), mood = joy - sob * 0.9 - (1 - joy) * hide * 0.8;
  const arm = [-1, 1].map((d) => {
    const sh: V3 = [d * 0.88, -0.2 + up, 0.22];
    let h: V3 = [d * (1.1 + 0.02 * Math.sin(t * 2.7)), -0.6, 0.5], e: V3 = [d * 0.15, 0.0, -0.02];
    const cheer: V3 = [d * (1.15 + 0.08 * Math.sin(t * 16)), 0.55 + 0.12 * Math.sin(t * 16 + d), 0.45]; h = mix(h, cheer, joy * (1 - hw) * 0.9); e = mix(e, [d * 0.2, -0.12, 0.12], joy);
    const bury: V3 = [-d * lerp(0.42, 0.3, peek), lerp(0.24, -0.6, peek) + d * 0.08 + up, lerp(1.2, 1.1, peek) + (d > 0 ? 0.12 : 0)]; h = mix(h, bury, hide); e = mix(e, [d * 0.5, lerp(-0.08, -0.14, peek), 0.66], hide);
    const hold: V3 = [d * lerp(0.1, 0.24, op), lerp(-0.56, -0.8, op) + (d > 0 ? lerp(0.1, 0, op) : 0), lerp(1.14, 1.24, op)]; h = mix(h, hold, hw); e = mix(e, [d * 0.42, -0.16, 0.02], hw);
    if (d > 0) { h = mix(h, local, rw); e = mix(e, [0.2, -0.14, 0.1], rw); }
    return { sh, h, e: elbow(sh, h, e), d };
  });
  const gait = walk === undefined ? null : walk / (BR * s), cyc = 2.1;
  const leg = [-1, 1].map((d) => {
    const hip: V3 = [d * 0.4, o.cy - 0.7, 0.05], kick = 0.13 * Math.sin(t * 2.2 + d * 1.1) * (1 - hide * 0.8);
    let f: V3 = [d * 0.42, hop + 0.09, 0.03], a = 0; if (gait !== null) { const p = fr(gait / cyc + (d > 0 ? 0.5 : 0)), st = p < 0.6, u = st ? p / 0.6 : (p - 0.6) / 0.4; f = [d * 0.42, 0.09 + (st ? 0 : 0.28 * Math.sin(Math.PI * u)), (st ? 0.3 - 0.6 * u : -0.3 + 0.6 * smooth(u)) * cyc]; a = st ? lerp(-0.25, 0.35, u) : lerp(0.5, -0.3, u); }
    const tk = clamp01(tuck); const dang: V3 = [d * 0.44, -0.72 + 0.1 * Math.abs(kick), 1.18 + kick], up_: V3 = [d * 0.4, 0.13, 1.12]; const sf = mix(dang, up_, tk); f = mix(f, sf, sit); a = lerp(a, (-0.12 - kick * 0.9) * (1 - tk), sit);
    const kn = mix(elbow(hip, f, [d * 0.1, 0, 0.16]), [d * 0.46, 0.34 + 0.75 * tk, 1.2], sit); return { hip, f, kn, a, d };
  });
  const cA = C("#5672cf"), cB = C("#7590e4"), cL = C("#4660bd"), lk: [number, number] = [look[0], lerp(look[1], 0.55, peek * hide)];
  const E: V3 = [0.385, 0.03, 0.665], ER = 0.375, eb = clamp01(Math.max(sob * 0.8, hide, 0.42) * (1 - joy * 0.9));
  return (
    <group position={at} rotation={[0, ry, 0]} scale={BR * s}>
      <group rotation={[0, 0, o.rz]}>
        <Limbs list={leg.map((l) => ({ a: l.hip, m: l.kn, b: [l.f[0], l.f[1] + 0.3, l.f[2] - 0.05] as V3, r: 0.13, r1: 0.115, c: cL }))} />
        {leg.map((l) => <mesh key={l.d} geometry={bootG()} material={glossM()} position={l.f} rotation={[l.a, l.d * 0.14, 0]} castShadow />)}
        <group position={[0, o.cy + hop, 0]} rotation={[o.rx, turnY + shud, shud * 0.6]} scale={[1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)]}>
          <mesh geometry={berryG()} material={berryM()} castShadow receiveShadow />
          <Tuft t={t} list={crownL()} droop={clamp01(hide * 0.9 * (1 - 0.6 * peek) + sob * 0.4)} perk={clamp01(joy + 0.6 * peek)} sway={[shud * 9 + 0.25 * joy * Math.sin(t * 16), 0, -hic * 0.6]} />
          {[-1, 1].map((d) => (
            <group key={d}>
              <group position={[d * E[0], E[1], E[2]]} rotation={[-0.02, d * 0.24, 0]} scale={[ER, ER * 1.08, ER]}><Eye t={t} side={d} look={[lk[0] - d * 0.1, lk[1]]} blink={bl} smile={joy * 0.62 + 0.12} worry={eb * 0.8} wet={wet} glow={op} c={BERRY_EYE} lid={berryLid()} lashes={0.8} /></group>
              <mesh geometry={BAL()} material={inkM()} position={[d * (0.4 - 0.05 * eb), 0.54 + 0.05 * joy + 0.05 * eb, bz(0.4, 0.54) + 0.03]} rotation={[-0.5, d * 0.35, d * (-0.5 * eb + 0.12 * joy)]} scale={[0.12, 0.028, 0.03]} />
            </group>
          ))}
          <Mouth at={[0, -0.44 - 0.02 * open]} w={lerp(0.15, 0.24, clamp01(joy + 0.3 * open))} open={Math.max(open, 0.5 * hic)} smile={clamp01(mood * 0.5 + 0.55) * 2 - 1 + 0.1} z={bz} r={0.017} wob={0.05 * sob * Math.sin(t * 19)} tall={1.2} />
          {wet > 0.3 && <Many g={BAL()} m={wetM()} n={6} set={(i, x) => { const d = i % 2 ? 1 : -1, p = fr(t * 0.62 + i * 0.37), k = smooth((wet - 0.3) / 0.4); if (k < 0.02) return false; const y = -0.36 - 0.52 * p ** 1.6, X = d * (0.42 + 0.16 * Math.sin(p * 1.6)), Z = bz(X, y); x.position.set(X * 1.02, y, Z + 0.02); const r = 0.045 * k * Math.min(1, p * 7) * (1 - smooth((p - 0.86) / 0.14)); x.scale.set(r, r * (1.35 + 0.5 * p), r * 0.8); }} />}
          <Limbs list={arm.map((a) => ({ a: a.sh, m: a.e, b: a.h, r: 0.115, r1: 0.1, c: cA, c1: cB }))} mat={berryM()} />
          {arm.map((a) => { const palm = hw > 0.5 && !(a.d > 0 && rw > 0.5); const f = V(a.h[0] - a.e[0], a.h[1] - a.e[1], a.h[2] - a.e[2]); return palm
            ? <group key={a.d} position={a.h} rotation={[lerp(-0.25, 0.1, op), a.d * -0.25, a.d * lerp(0.5, 0.22, op)]} scale={1.12}><mesh geometry={palmG()} material={berryM()} scale={[a.d, 1, 1]} castShadow /></group>
            : <group key={a.d} position={a.h} quaternion={along([f.x, f.y, f.z])} scale={[a.d > 0 ? -1.08 : 1.08, 1.08, 1.08]}><mesh geometry={mitG()} material={berryM()} castShadow /></group>; })}
          {children}
        </group>
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ Nan: a little wrinkled satsuma in a shawl she knitted herself */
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
const lensM = lazy(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }", fragmentShader: "varying vec2 q; void main(){ float d=q.x*0.62+q.y*0.78; float a=smoothstep(0.40,0.46,d)*(1.0-smoothstep(0.62,0.68,d))+0.7*smoothstep(0.72,0.75,d)*(1.0-smoothstep(0.80,0.83,d)); float r=length(q); gl_FragColor=vec4(vec3(0.95,0.97,1.0),a*0.30*(1.0-smoothstep(0.9,1.0,r))+0.10*smoothstep(0.7,1.0,r));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" }));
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
/** where one of her hands is when it waves / opens wide / hugs (side = -1 or 1), in the world */
const nanHands = (t: number, wave: number, arms: number, hug: number, hugR = 0.42) => [-1, 1].map((d) => {
  const sh: V3 = [d * 0.46, -0.03, 0.03]; let h: V3 = [d * 0.1, -0.35 + d * 0.012, 0.56 + d * 0.02], e: V3 = [d * 0.34, -0.12, 0.08]; // hands folded on the shawl
  const w = d > 0 ? clamp01(wave) : 0, sw = Math.sin(t * 9.5); h = lerpV(h, [0.72 + 0.13 * sw, 0.56 + 0.03 * Math.abs(sw), 0.22], w); e = lerpV(e, [0.26, -0.1, 0.05], w);
  h = lerpV(h, [d * (0.98 + 0.02 * Math.sin(t * 6)), 0.2 + 0.03 * Math.sin(t * 5 + d), 0.34], clamp01(arms)); e = lerpV(e, [d * 0.08, -0.14, 0.02], clamp01(arms));
  h = lerpV(h, [(d * (hugR * 0.97 + 0.03)) / NK, 0.15 - d * 0.1, (0.33 + hugR * 1.25) / NK], clamp01(hug)); e = lerpV(e, [d * 0.2, -0.06, 0.0], clamp01(hug)); return { d, sh, h, e: elbow(sh, h, e) };
});
export const nanHand = (at: V3, ry: number, side: -1 | 1, o: { t?: number; wave?: number; arms?: number; hug?: number; hugR?: number; s?: number } = {}): V3 => { const h = nanHands(o.t ?? 0, o.wave ?? 0, o.arms ?? 0, o.hug ?? 0, o.hugR)[side > 0 ? 1 : 0].h, c = turn([h[0], h[1] + NY0, h[2]], ry), k = NK * (o.s ?? 1); return [at[0] + c[0] * k, at[1] + c[1] * k, at[2] + c[2] * k]; };
/** hug = arms round someone whose middle is about 0.33 + hugR metres in front of her (hugR = their radius, Pip 0.42, the berry 0.16). Origin = the ground between her slippers */
export const Nan: React.FC<{ t: number; at: V3; ry?: number; wave?: number; arms?: number; open?: number; blink?: number; look?: [number, number]; hug?: number; worry?: number; joy?: number; s?: number; lean?: number; nod?: number; tears?: number; hugR?: number; children?: React.ReactNode }> = ({ t, at, ry = 0, wave = 0, arms = 0, open = 0, blink, look = [0, 0], hug = 0, worry = 0, joy = 0, s = 1, lean = 0, nod = 0, tears = 0, hugR, children }) => {
  const H = nanHands(t, wave, arms, hug, hugR), bl = blink ?? blinkAt(t, 2.2), br = 1 + 0.012 * Math.sin(t * 2.4) + 0.02 * joy * Math.sin(t * 9), sway = 0.022 * Math.sin(t * 1.5) + 0.05 * wave * Math.sin(t * 9.5 - 0.6), sq = 1 / Math.sqrt(br), sm = clamp01(0.72 + joy * 0.28 - worry * 1.1), K = C("#33242c"), sl = C("#a65a9a");
  return (
    <group position={at} rotation={[0, ry, 0]} scale={NK * s}>
      <Limbs list={[-1, 1].map((d) => ({ a: [d * 0.2, NY0 - 0.36, 0] as V3, m: [d * 0.21, 0.24, 0.02] as V3, b: [d * 0.2, 0.09, 0] as V3, r: 0.05, c: C("#e9dcc6"), c1: C("#8b4079"), stripe: 7 }))} />
      {[-1, 1].map((d) => <mesh key={d} geometry={slipG()} material={clothM()} position={[d * 0.2, 0.075, 0.01]} rotation={[0, d * 0.2, 0]} castShadow />)}
      <group position={[0, NY0 * br, 0]} rotation={[0.03 + 0.12 * hug + 0.2 * nod, 0, sway - lean * 0.3]} scale={[sq, br, sq]}>
        <mesh geometry={nanSkinG()} material={nanSkinM()} castShadow receiveShadow />
        <mesh geometry={nanHeadG()} material={clothM()} castShadow />
        <mesh geometry={shawlG().g} material={knitM()} castShadow receiveShadow /><mesh geometry={shawlG().trim} material={clothM()} />
        {[-1, 1].map((d) => (
          <group key={d}>
            <group position={[d * 0.165, 0.085, 0.4]} rotation={[-0.03, d * 0.2, 0]} scale={[0.114, 0.122, 0.108]}><Eye t={t} side={d} look={look} blink={bl} smile={clamp01(0.32 + joy * 0.62 - worry)} worry={worry * 0.75} heavy={0.13 * (1 - joy * 0.5)} wet={tears} c={NAN_EYE} lid={nanLid()} lash={0.8} /></group>
            <mesh geometry={BAL()} material={browM()} position={[d * (0.172 - 0.012 * worry), 0.262 + 0.022 * joy + 0.03 * worry, 0.462]} rotation={[-0.5, d * 0.3, d * (-0.1 - 0.5 * worry + 0.04 * joy)]} scale={[0.082, 0.021, 0.026]} />
            <mesh geometry={DISC()} material={lensM()} position={[d * 0.175, 0.085, 0.538]} rotation={[-0.05, d * 0.2, 0]} scale={0.142} renderOrder={2} />
          </group>
        ))}
        <mesh geometry={glassG()} material={glossM()} position={[0, 0.004 * Math.sin(t * 2.4), 0]} />
        <Mouth at={[0, -0.142]} w={lerp(0.085, 0.13, sm)} open={open} smile={lerp(-0.5, 1, sm)} z={nz} r={0.0085} teeth tall={0.9} />
        <Limbs list={H.map((a) => ({ a: a.sh, m: a.e, b: a.h, r: 0.058, r1: 0.05, c: sl, c1: K }))} />
        {H.map((a) => { const f: V3 = [a.h[0] - a.e[0], a.h[1] - a.e[1], a.h[2] - a.e[2]]; return <group key={a.d} position={a.h} quaternion={along(f)} scale={[a.d > 0 ? -1 : 1, 1, 1]}><mesh geometry={gloveG()} material={clothM()} rotation={[0, 0, a.d > 0 ? -0.35 * wave * Math.sin(t * 9.5 - 0.9) : 0]} castShadow /></group>; })}
        {children}
      </group>
    </group>
  );
};
const browM = lazy(() => new THREE.MeshStandardMaterial({ color: "#d4d6dd", roughness: 0.9 }));

/* ------------------------------------------------------------------ Lemon */
const keyG = lazy(() => { const B = new Build(); slab(B, [rrect(0.075, 0.34, 0.012, 3)], -0.03, 0.03, { bev: 0.01, steps: 2, face: C("#ece4d2"), rim: C("#d6cbb2"), back: true }); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; B.tube([[Math.cos(a) * 0.02, -0.16, 0.0], [Math.cos(a) * 0.05, -0.2, Math.sin(a) * 0.05]], 0.006, "#b98a4a", 5); } return B.done(); });
/** the chatty friend. talk = mouth 0..1, step = metres she has walked sideways/forwards (feet move with it), pianoKey = 0..1 a piano key stabs into her peel and quivers (React keeps the name "key" for itself), ears = hands over ears */
export const Lemon: React.FC<{ t: number; at: V3; ry?: number; talk?: number; step?: number; look?: [number, number]; shock?: number; pianoKey?: number; hands?: number; ears?: number; pose?: Partial<PipPose>; s?: number; blinks?: boolean; extra?: React.ReactNode }> = ({ t, at, ry = 0, talk = 0, step, look = [0, 0], shock = 0, pianoKey: k = 0, hands = 0, ears = 0, pose, s = 0.96, blinks, extra }) => {
  const w = step === undefined ? 0 : 1, g1 = Math.sin(t * 7.3), g2 = Math.sin(t * 5.1 + 1), ek = clamp01(ears), hk = clamp01(hands) * (1 - ek), press = 0.02 * Math.sin(t * 24) * ek;
  return <Actor t={t} a={{ who: "lemon", at, spin: ry, scale: s, blinks: blinks ?? shock < 0.4, face: k <= 0.01 && !extra ? undefined : <>{extra}{k > 0.01 && <group position={[0.3, 0.33, 0.2]} rotation={[0.35 + 0.02 * Math.sin(t * 60) * Math.max(0, 1 - k) * 8, 0, -0.75 + 0.5 * (1 - smooth(k * 1.6)) + 0.1 * Math.sin(t * 38) * clamp01((1 - k) * 2.5)]}><mesh geometry={keyG()} material={glossM()} position={[0, 0.13 + 0.5 * (1 - smooth(k * 2)), 0]} castShadow /></group>}</>,
    pose: { mouth: Math.max(talk, 0.35 * shock), lookX: look[0], lookY: look[1], fear: Math.max(shock, 0.55 * ek), blink: 0.75 * ek, run: w * 0.75, stride: (step ?? 0) * 7.2, squash: 1 + 0.03 * talk * Math.sin(t * 13) + 0.015 * Math.sin(t * 3), tilt: 0.05 * talk * Math.sin(t * 4.1) + 0.03 * ek * Math.sin(t * 9),
      handR: ek > 0 ? [0.5 + press, 0.12, 0.13, ek] : [lerp(0.66, 0.74, g1), 0.16 + 0.22 * g1, 0.42, hk], handL: ek > 0 ? [-0.5 - press, 0.12, 0.13, ek] : [lerp(-0.66, -0.7, g2), 0.1 + 0.2 * g2, 0.45, hk], ...pose } }} />;
};

/* ------------------------------------------------------------------ the townsfolk: eight neighbours, each one mesh plus limbs */
type FolkDef = { k: number; hh: number; r: number; prof: (y: number) => number; skin: (d: THREE.Vector3) => THREE.Color; coat: string; trim: string; ct: number; leg: number; sock: string; sock2?: string; shoe: number; eye: number; hat: (B: Build, R: (y: number) => number, hh: number) => void; stride: number; brow: string };
const two = (a: string, b: string, f: (d: THREE.Vector3) => number) => { const A = C(a), Bc = C(b); return (d: THREE.Vector3) => mix3(A, Bc, f(d)); };
const FOLK: FolkDef[] = [
  { k: 1, hh: 0.5, r: 0.4, prof: (y) => (y > 0 ? 1 - 0.42 * smooth(y / 0.75) : 1), skin: two("#b9c93a", "#8fb032", (d) => n3(d.x, d.y, d.z, 9)), coat: "#7a4a2c", trim: "#e3c48c", ct: -0.08, leg: 0.42, sock: "#5a6b8c", shoe: 0, eye: 0.42, stride: 1, brow: "#5a3a1c", hat: (B, R, h) => { B.ball([0, h * 0.92, 0], [R(0.75) * 1.05, 0.12, R(0.75) * 1.1], "#56616f", [0.1, 0, 0]); B.ball([0, h * 0.86, R(0.75) * 0.95], [R(0.75) * 0.75, 0.022, 0.12], "#46505c", [0.25, 0, 0]); B.ball([0, h * 0.92 + 0.12, 0], 0.025, "#46505c"); } },
  { k: 1, hh: 0.66, r: 0.31, prof: (y) => 0.55 + 0.45 * smooth((y + 1) / 1.5), skin: (() => { const f = two("#ee7a1d", "#d45f0e", (d) => (Math.sin(d.y * 26 + Math.sin(d.x * 5) * 1.5) > 0.82 ? 1 : 0)); return f; })(), coat: "#2f5fa8", trim: "#e9c25a", ct: -0.2, leg: 0.4, sock: "#e0d3bd", sock2: "#c23a3a", shoe: 2, eye: 0.42, stride: 1.02, brow: "#8a3c0a", hat: (B, _R, h) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.05 + 0.12 * hash(i); B.tube([[0, h * 0.94, 0], [Math.sin(a) * q, h + 0.16, Math.cos(a) * q], [Math.sin(a) * q * 2.4, h + 0.3 + 0.08 * hash(i * 3), Math.cos(a) * q * 2.4]], (u) => 0.018 + 0.03 * Math.sin(u * 3.1), i % 2 ? "#4fa23c" : "#77bd48", 6); } } },
  { k: 1, hh: 0.6, r: 0.38, prof: (y) => (y > 0 ? 1 - 0.3 * smooth(y) : 1 + 0.04 * -y), skin: two("#5b2f78", "#7e4b9e", (d) => 0.5 + 0.5 * d.y), coat: "#2b2f3d", trim: "#c9a24a", ct: -0.12, leg: 0.4, sock: "#3a3f52", shoe: 0, eye: 0.36, stride: 0.96, brow: "#1c1024", hat: (B, R, h) => { B.add(CYL(), "#1f2230", [0, h * 0.86, 0], [R(0.8) * 1.45, 0.022, R(0.8) * 1.45], [-0.05, 0, 0.05]); B.ball([0, h * 0.9, 0], [R(0.8) * 0.98, 0.2, R(0.8) * 0.98], "#262a3a", [0, 0, 0.05]); B.add(CYL(), "#b0303c", [0, h * 0.885, 0], [R(0.8) * 1.0, 0.05, R(0.8) * 1.0], [0, 0, 0.05]); for (const s of [-1, 1]) B.ball([s * 0.085, 0.045, R(0.08) * 0.94 + 0.03], [0.1, 0.034, 0.035], "#1c1420", [0, s * 0.35, s * -0.32]); } },
  { k: 0.95, hh: 0.42, r: 0.5, prof: (y) => 1 - 0.04 * y * y, skin: two("#d6301f", "#ee5a36", (d) => 0.4 + 0.5 * d.y), coat: "#efe2c6", trim: "#3f8f7a", ct: -0.3, leg: 0.34, sock: "#f0e4cd", sock2: "#3f8f7a", shoe: 3, eye: 0.34, stride: 0.9, brow: "#6a120c", hat: (B, R, h) => { B.sheet(30, 8, (u, v) => { const a = (u - 0.5) * TAU, y = lerp(Math.cos(a) > 0 ? 0.62 : -0.25, 1.05, Math.sin((v * Math.PI) / 2)), k = Math.sqrt(Math.max(0, 1 - Math.min(1, y / 1.05) ** 2)); return [Math.sin(a) * R(y) * k * 1.06, y * h + 0.015, Math.cos(a) * R(y) * k * 1.0]; }, (u, v) => (hash(Math.floor(u * 15) * 7 + Math.floor(v * 5)) > 0.62 ? C("#f2e6cc") : C("#3f8f7a"))); for (const s of [-1, 1]) B.ball([s * 0.09, -h * 0.72, R(0.6) * 0.86], [0.09, 0.05, 0.04], "#3f8f7a", [0.4, 0, s * 0.5]); } },
  { k: 0.72, hh: 0.42, r: 0.42, prof: (y) => 1 - 0.1 * Math.max(0, -y), skin: two("#f3eadf", "#c43d7c", (d) => smooth((d.y - 0.0) / 0.45)), coat: "#e8b52c", trim: "#c0392b", ct: -0.12, leg: 0.36, sock: "#f2e8d6", sock2: "#d9534a", shoe: 1, eye: 0.2, stride: 0.86, brow: "#7a2450", hat: (B, _R, h) => { for (let i = 0; i < 5; i++) { const a = i * 1.26, q = 0.12; B.tube([[0, h * 0.95, 0], [Math.sin(a) * q, h + 0.15, Math.cos(a) * q], [Math.sin(a) * q * 2.2, h + 0.26, Math.cos(a) * q * 2.2]], (u) => 0.014 + 0.05 * u * (1 - u * 0.5), "#5fae45", 6); } B.ball([0, -0.05, -0.44], [0.2, 0.22, 0.11], "#b5502c"); B.ball([0, 0.04, -0.52], [0.17, 0.1, 0.06], "#8e3a1e"); } },
  { k: 1, hh: 0.52, r: 0.42, prof: (y) => 1 - 0.12 * y, skin: two("#9fbf62", "#c6d98c", (d) => 0.5 + 0.5 * Math.sin(Math.atan2(d.x, d.z) * 9)), coat: "#b33a5a", trim: "#f0d9b0", ct: -0.05, leg: 0.42, sock: "#d8a58c", shoe: 4, eye: 0.36, stride: 0.86, brow: "#4d6b22", hat: (B, R, h) => { for (let i = 0; i < 34; i++) { const y = 0.55 + 0.55 * fr(i * 0.7549), a = i * 2.4, k = Math.sqrt(Math.max(0, 1 - Math.min(1, y / 1.15) ** 2)) * R(0.6) * 1.05; if (Math.cos(a) > 0.2 && y < 0.72) continue; B.ball([Math.sin(a) * k, y * h, Math.cos(a) * k], 0.115 + 0.03 * hash(i), i % 3 ? "#2f7a3a" : "#3d9148"); } B.ball([0.2, h * 0.95, 0.2], 0.05, "#e8485a"); } },
  { k: 1, hh: 0.46, r: 0.56, prof: () => 1, skin: (() => { const A = C("#f08a1e"), D = C("#c9600c"); return (d: THREE.Vector3) => mix3(D, A, Math.abs(Math.sin(Math.atan2(d.x, d.z) * 4.5)) ** 0.5); })(), coat: "#3d6f8f", trim: "#e6c86a", ct: -0.25, leg: 0.36, sock: "#4a5a6a", shoe: 5, eye: 0.34, stride: 0.98, brow: "#7a3a08", hat: (B, _R, h) => { B.tube([[0, h * 0.93, 0], [0.02, h + 0.08, 0], [0.09, h + 0.15, 0.02]], (u) => 0.05 - 0.02 * u, "#6b8a3a", 8); B.tube([[0.04, h, 0.05], [0.2, h + 0.04, 0.12], [0.26, h - 0.03, 0.2], [0.34, h, 0.18]], 0.012, "#7ba244", 5); } },
  { k: 1, hh: 0.72, r: 0.3, prof: (y) => 0.95 + 0.05 * y, skin: (() => { const A = C("#efeedd"), D = C("#7fb04a"); return (d: THREE.Vector3) => mix3(A, D, smooth((d.y - 0.1) / 0.8) * (0.8 + 0.2 * Math.sin(Math.atan2(d.x, d.z) * 14))); })(), coat: "#5d4a7a", trim: "#e8913a", ct: -0.12, leg: 0.42, sock: "#2c2a3a", shoe: 0, eye: 0.34, stride: 1.05, brow: "#5a6a3a", hat: (B, _R, h) => { for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, q = 0.16; B.sheet(5, 2, (u, v) => { const w = 0.06 * (1 - u * 0.6) * (v - 0.5) * 2, o = q * (0.25 + 1.6 * u * u); return [Math.sin(a) * o + Math.cos(a) * w, h * 0.86 + 0.42 * u - 0.24 * u * u * u, Math.cos(a) * o - Math.sin(a) * w]; }, (u) => mix3(C("#7fb04a"), C("#2f7a3f"), u), true); } B.add(new THREE.TorusGeometry(0.075, 0.009, 6, 24), "#2a2030", [0.085, h * 0.36, 0.29], 1); B.add(new THREE.TorusGeometry(0.075, 0.009, 6, 24), "#2a2030", [-0.085, h * 0.36, 0.29], 1); } },
];
const FOLK_N = FOLK.length, fd = (i: number) => FOLK[((Math.floor(i) % FOLK_N) + FOLK_N) % FOLK_N];
const HATH = [0.18, 0.42, 0.22, 0.1, 0.32, 0.2, 0.2, 0.3];
/** how high over the ground the number floats for each neighbour */
export const FOLK_H: number[] = FOLK.map((f, i) => (f.leg + f.hh * 2 + HATH[i] + 0.2) * f.k);
const folkG = memo((key) => {
  const f = FOLK[Number(key)], B = new Build(), R = (y: number) => f.r * f.prof(y), rib = Number(key) === 6 ? 0.06 : 0, sz = (x: number, y: number) => 0.94 * Math.sqrt(Math.max(0.01, R(y / f.hh) ** 2 * (1 - (y / f.hh) ** 2) - x * x));
  B.add(sculptUV(rib ? 72 : 36, 28, (d) => { const y = d.y, a = Math.atan2(d.x, d.z), k = 1 - rib * (1 - Math.abs(Math.sin(a * 4.5)) ** 0.7); return V(d.x * R(y) * k, y * f.hh, d.z * R(y) * k * 0.94); }, (d) => f.skin(d)), "#fff");
  // coat: hugs the body, then hangs
  const cc = C(f.coat), tr = C(f.trim), dk = cc.clone().multiplyScalar(0.62), yb = -f.hh - 0.07;
  const VM = [0, 0.085, 0.092, 0.25, 0.42, 0.6, 0.76, 0.9, 0.928, 0.935, 1], vm = (v: number) => VM[Math.round(v * 10)];
  B.sheet(44, 10, (u, v0) => { const v = vm(v0); const a = (u - 0.5) * TAU + Math.PI, y = lerp(f.ct * f.hh * (Math.cos(a) > 0 ? 1 + 0.35 * Math.cos(a) ** 3 : 1), yb, v), q = Math.max(-0.999, y / f.hh), r = Math.max(R(q) * Math.sqrt(1 - q * q), R(-0.6) * (0.78 + 0.1 * v)) + 0.022 + 0.05 * v * v + 0.012 * v * Math.sin(a * 7); return [Math.sin(a) * r, y, Math.cos(a) * r * 0.94]; }, (u, v) => (vm(v) < 0.09 || vm(v) > 0.93 ? tr : Math.abs(u - 0.0) < 0.012 || Math.abs(u - 1) < 0.012 ? dk : cc), true);
  for (let i = 0; i < 3; i++) { const y = lerp(f.ct * f.hh * 1.5, -f.hh * 0.85, 0.12 + i * 0.32), q = Math.max(-0.999, y / f.hh), r = Math.max(R(q) * Math.sqrt(1 - q * q), R(-0.6) * 0.8) + 0.035; B.ball([0.03, y, r * 0.94], [0.026, 0.026, 0.014], tr); }
  f.hat(B, R, f.hh);
  const ey = f.eye * f.hh, ex = R(f.eye) * 0.36; for (const s of [-1, 1]) { const z = sz(ex, ey); B.ball([s * ex, ey, z - 0.012], [0.078, 0.095, 0.05], "#ece6da", [0, s * 0.3, 0]); B.ball([s * ex, ey + 0.128, sz(ex, ey + 0.12) + 0.008], [0.062, 0.016, 0.018], f.brow, [-0.3, s * 0.35, s * -0.12]); B.ball([s * ex * 1.65, ey - 0.12, sz(ex * 1.65, ey - 0.12) - 0.004], [0.05, 0.032, 0.012], mix3(f.skin(V(0, f.eye, 1)), C("#ff4a4a"), 0.4), [0, s * 0.7, 0]); }
  B.ball([0, ey - 0.055, sz(0, ey - 0.055) + 0.012], [0.032, 0.028, 0.03], mix3(f.skin(V(0, f.eye, 1)), C("#ff5a30"), 0.25)); return B.done();
});
const folkPup = memo((key) => { const f = FOLK[Number(key)], B = new Build(), R = f.r * f.prof(f.eye), ex = R * 0.36, ey = f.eye * f.hh, z = 0.94 * Math.sqrt(R * R * (1 - f.eye * f.eye) - ex * ex) + 0.028; for (const s of [-1, 1]) { B.ball([s * ex, ey, z], [0.043, 0.052, 0.018], "#1c1016", [0, s * 0.25, 0]); B.ball([s * ex + 0.013, ey + 0.02, z + 0.015], [0.012, 0.013, 0.006], "#f4efe6"); } return B.done(); });
/* six kinds of shoe, sole at y = 0, ankle over z = 0, toe towards +z */
const shoeG = memo((key) => {
  const B = new Build(), n = Number(key), body = (w: number, l: number, h: number, toe: number, c: string, z0 = 0.055) => B.add(sculptUV(26, 16, (d) => { const z = d.z * l, fw = d.z > 0 ? 1 + 0.12 * Math.sin(d.z * 2.6) : 0.86, up = lerp(h, toe, smooth((d.z + 0.25) / 1.0)); return V(d.x * w * fw, 0.028 + (d.y < 0 ? d.y * 0.02 : d.y * up), z + z0); }, () => C(c)), c), sole = (w: number, l: number, c: string, y = 0.0, h = 0.024, z0 = 0.055) => { const o: P2[] = Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * TAU, s = Math.sin(a); return [Math.cos(a) * w * (s < 0 ? 0.86 : 1.02), -s * l - z0] as P2; }).reverse(); const q = new Build(); slab(q, [o], 0, h, { bev: 0.006, steps: 2, face: C(c) }); B.add(q.done(), c, [0, y, 0], 1, [-Math.PI / 2, 0, 0]); };
  if (n === 0) { sole(0.062, 0.142, "#3a2418"); body(0.057, 0.135, 0.075, 0.05, "#7c4524"); sole(0.05, 0.045, "#2c1a10", 0, 0.03, -0.055); B.tube([[-0.05, 0.05, 0.11], [0, 0.074, 0.095], [0.05, 0.05, 0.11]], 0.004, "#4a2512", 5); for (let i = 0; i < 3; i++) B.tube([[-0.024, 0.081 + i * 0.012, 0.075 - i * 0.026], [0, 0.093 + i * 0.012, 0.078 - i * 0.026], [0.024, 0.081 + i * 0.012, 0.075 - i * 0.026]], 0.0045, "#e9d3a8", 5); B.ball([0, 0.075, -0.01], [0.052, 0.045, 0.058], "#7c4524"); }
  if (n === 1 || n === 2) { const c = n === 1 ? "#d9372c" : "#2f8f6a", d = n === 1 ? "#8d1d16" : "#1f5f46"; sole(0.066, 0.14, "#efe3c8", 0, 0.03); body(0.062, 0.134, 0.09, 0.062, c); B.add(CYL(), c, [0, 0.13, -0.006], [0.058, 0.17, 0.062]); B.add(CYL(), d, [0, 0.215, -0.006], [0.065, 0.024, 0.069]); B.tube([[-0.062, 0.045, 0.06], [0, 0.047, 0.19], [0.062, 0.045, 0.06]], 0.006, d, 5); }
  if (n === 3) { body(0.07, 0.15, 0.07, 0.075, "#d9a35c"); sole(0.068, 0.14, "#a86f34", 0, 0.034); B.ball([0, 0.07, 0.19], [0.03, 0.035, 0.03], "#d9a35c"); B.add(CYL(), "#a86f34", [0, 0.088, -0.01], [0.05, 0.012, 0.06]); }
  if (n === 4) { B.add(sculptUV(26, 14, (d) => { const z = d.z * 0.13 + 0.05, lift = 0.075 * smooth((0.07 - z) / 0.12); return V(d.x * (0.05 - 0.008 * Math.abs(d.z)), 0.018 + lift + (d.y < 0 ? d.y * 0.014 : d.y * lerp(0.05, 0.03, smooth((d.z + 0.3) / 1.2))), z); }, () => C("#c22a4c")), "#c22a4c"); B.add(CONE(), "#8d1730", [0, 0.045, -0.062], [0.02, 0.095, 0.02], [Math.PI, 0, 0]); B.ball([0, 0.068, 0.095], [0.03, 0.014, 0.012], "#f0c95a", [-0.3, 0, 0]); }
  if (n === 5) { sole(0.082, 0.155, "#e6d2a8", 0, 0.036); body(0.076, 0.148, 0.1, 0.074, "#8f5a2a"); B.add(CYL(), "#8f5a2a", [0, 0.13, -0.004], [0.062, 0.08, 0.068]); B.add(new THREE.TorusGeometry(0.062, 0.016, 7, 20), "#c98d4c", [0, 0.168, -0.004], 1, [Math.PI / 2, 0, 0]); for (let i = 0; i < 3; i++) B.tube([[-0.028, 0.105 + i * 0.02, 0.092 - i * 0.02], [0, 0.118 + i * 0.02, 0.1 - i * 0.02], [0.028, 0.105 + i * 0.02, 0.092 - i * 0.02]], 0.006, "#c9402c", 5); }
  return B.done();
});
const bagG = memo((key) => { const B = new Build(), c = ["#9a5a2a", "#c23a3a", "#2c2a3a", "#c99a4c", "#8e3a1e", "#4a2a4a", "#5a6b3a", "#d9833a"][Number(key)]; if (key === "3") { B.add(sculptUV(24, 12, (d) => V(d.x * 0.15, d.y * 0.1, d.z * 0.11), (d) => (Math.sin(d.y * 24) * Math.sin(Math.atan2(d.x, d.z) * 12) > 0 ? C("#c99a4c") : C("#a4742e"))), c, [0, -0.22, 0]); for (const [x, q] of [[-0.05, "#d6301f"], [0.05, "#e8c22f"], [0, "#7cb53a"]] as [number, string][]) B.ball([x, -0.14, 0.02 * x * 20], 0.05, q); } else { slab(B, [rrect(0.2, 0.15, 0.03, 4)], -0.04, 0.04, { bev: 0.016, steps: 2, face: C(c), back: true }); const q = B.P; for (let i = 1; i < q.length; i += 3) q[i] -= 0.24; B.ball([0, -0.2, 0.045], [0.018, 0.018, 0.01], "#e8c25a"); } B.tube([[-0.06, -0.17, 0], [-0.05, -0.04, 0], [0, 0.0, 0], [0.05, -0.04, 0], [0.06, -0.17, 0]], 0.009, c, 6); return B.done(); });
const STEP = 0.98; // metres in a full stride (two steps) for a neighbour of size 1
/** underarm throw: hand path in body space. let go at throw = 0.55 */
const toss = (k: number): V3 => { const a = k < 0.32 ? lerp(-0.2, -1.25, smooth(k / 0.32)) : k < 0.62 ? lerp(-1.25, 1.75, smooth((k - 0.32) / 0.3)) : lerp(1.75, 2.1, smooth((k - 0.62) / 0.38)); return [0.12, -Math.cos(a) * 0.5, Math.sin(a) * 0.5]; };
const folkArm = (i: number, throw_: number): V3 => { const f = fd(i), R = f.r * f.prof(-0.05), h = toss(throw_); return [R * 0.95 + h[0], f.leg + f.hh + 0.0 + h[1], h[2]]; };
/** the throwing hand in the world: hang the word here until throw = 0.55 */
export const folkHand = (i: number, at: V3, ry = 0, throw_ = 0): V3 => { const c = turn(folkArm(i, throw_), ry), k = fd(i).k; return [at[0] + c[0] * k, at[1] + c[1] * k, at[2] + c[2] * k]; };
/**
 * i picks one of eight. walk = METRES walked so far: feed it the same distance you move `at` by (forwards = its own +z) and the feet stay planted.
 * throw = 0..1, lets go at 0.55. ears / cheer 0..1.
 */
export const Folk: React.FC<{ t: number; i: number; at: V3; ry?: number; walk?: number; look?: [number, number]; throw?: number; ears?: number; cheer?: number; open?: number; s?: number; bag?: boolean }> = ({ t, i, at, ry = 0, walk, look = [0, 0], throw: th, ears = 0, cheer = 0, open, s = 1, bag = true }) => {
  const f = fd(i), id = String(((Math.floor(i) % FOLK_N) + FOLK_N) % FOLK_N), k = f.k * s, moving = walk !== undefined, C0 = STEP * f.stride, ph = moving ? walk! / k / C0 : 0, sd = i * 1.7, ek = clamp01(ears), ck = clamp01(cheer), jump = ck * 0.11 * Math.abs(Math.sin(t * 7.5 + sd));
  const bob = moving ? 0.022 * Math.cos(ph * TAU * 2 + 0.6) : 0.006 * Math.sin(t * 2.3 + sd), roll = moving ? 0.045 * Math.sin(ph * TAU) : 0.02 * Math.sin(t * 1.3 + sd), cy = f.leg + f.hh + bob + jump, R = f.r * f.prof(-0.05), hx = f.r * 0.34, tk = th ?? -1;
  const legs = [-1, 1].map((d) => {
    let z = 0, y = 0, a = 0; if (moving) { const p = fr(ph + (d > 0 ? 0.5 : 0)), S = 0.6; if (p < S) { const u = p / S; z = (0.5 - u) * S * C0; a = u < 0.16 ? -0.42 * (1 - u / 0.16) : u > 0.66 ? 0.72 * smooth((u - 0.66) / 0.34) : 0; } else { const u = (p - S) / (1 - S); z = (-0.5 + smooth(u)) * S * C0; a = lerp(0.72, -0.42, smooth(u * 1.15)); y = 0.085 * Math.sin(Math.PI * u) ** 0.8; } } else y = jump;
    // roll over the toe, land on the heel
    const pv = a > 0 ? 0.13 : -0.05, c = Math.cos(a), sn = Math.sin(a), fy = y + pv * sn * (a > 0 ? 1 : 1), fz = z + pv - pv * c; return { d, f: [d * hx, Math.max(0, fy), fz] as V3, a, ank: [d * hx, Math.max(0, fy) + 0.11 * c, fz + 0.11 * sn] as V3 };
  });
  const sw = moving ? Math.sin(ph * TAU) : 0, arms = [-1, 1].map((d) => {
    const sh: V3 = [d * R * 0.95, -0.0, 0]; let h: V3 = [d * (R + 0.1), -0.4, 0.05 + d * 0.24 * sw + 0.03 * Math.sin(t * 2 + sd)], e: V3 = [d * 0.08, 0.0, -0.05];
    if (d > 0 && tk >= 0) { const q = toss(clamp01(tk)), w = smooth(tk / 0.12); h = lerpV(h, [sh[0] + q[0], sh[1] + q[1], q[2]], w); e = [0.06, 0, -0.03]; }
    h = lerpV(h, [d * (R * 1.12 + 0.08 * Math.sin(t * 14 + sd + d)), f.hh * 0.95 + 0.1 * Math.sin(t * 15 + sd), 0.1], ck * (d > 0 && tk >= 0 ? 0 : 1)); h = lerpV(h, [d * f.r * f.prof(f.eye) * 0.98, f.eye * f.hh * 0.9, 0.06], ek); e = lerpV(e, [d * 0.2, -0.04, 0.06], Math.max(ck, ek)); return { d, sh, h, e: elbow(sh, h, e) };
  });
  const sleeve = C(f.coat).multiplyScalar(0.92), sk = C(f.sock), op = open ?? Math.max(0.6 * ck, 0.1 + (ek > 0 ? 0.25 : 0)), ey = f.eye * f.hh, my = ey - 0.13, Rm = f.r * f.prof(my / f.hh), mz = 0.94 * Rm * Math.sqrt(1 - (my / f.hh) ** 2);
  const bh = bag && id !== "4" && ek < 0.05 && ck < 0.05 ? arms[0].h : null;
  return (
    <group position={at} rotation={[0, ry, 0]} scale={k}>
      <Limbs seg={10} list={legs.map((l) => ({ a: [l.d * hx * 0.95, f.leg + 0.02 + bob + jump, 0] as V3, m: [l.d * hx, f.leg * 0.62, l.f[2] * 0.55 + 0.07 + 0.12 * Math.max(0, l.a)] as V3, b: l.ank, r: 0.055, r1: 0.042, c: sk, c1: f.sock2 ? C(f.sock2) : undefined, stripe: f.sock2 ? 9 : undefined }))} />
      {legs.map((l) => <mesh key={l.d} geometry={shoeG(String(f.shoe))} material={glossM()} position={l.f} rotation={[l.a, l.d * 0.09, 0]} castShadow />)}
      <group position={[0, cy, 0]} rotation={[moving ? 0.05 : 0.02 * ck, moving ? 0.07 * sw : 0, roll + 0.05 * ck * Math.sin(t * 7.5 + sd)]}>
        <mesh geometry={folkG(id)} material={clothM()} castShadow receiveShadow />
        <mesh geometry={folkPup(id)} material={glossM()} position={[clamp01(look[0] * 0.5 + 0.5) * 0.05 - 0.025, clamp01(look[1] * 0.5 + 0.5) * 0.06 - 0.03, 0]} scale={[1, 1, 1]} />
        <mesh geometry={mouthHalf()} material={glossM()} position={[0, my, mz + 0.004]} rotation={[-0.15, 0, 0]} scale={[0.06, 0.03 + 0.09 * op, 0.03]} />
        <Limbs seg={8} list={arms.map((a) => ({ a: a.sh, m: a.e, b: a.h, r: 0.055, r1: 0.046, c: sleeve }))} />
        {arms.map((a) => <group key={a.d} position={a.h} quaternion={along([a.h[0] - a.e[0], a.h[1] - a.e[1], a.h[2] - a.e[2]])} scale={[a.d > 0 ? -0.72 : 0.72, 0.72, 0.72]}><mesh geometry={gloveG()} material={clothM()} castShadow /></group>)}
        {bh && <mesh geometry={bagG(id)} material={clothM()} position={[bh[0] - 0.02, bh[1] - 0.02, bh[2]]} rotation={[0.35 * sw * 0.4, 0, 0]} castShadow />}
      </group>
    </group>
  );
};
const mouthHalf = lazy(() => { const B = new Build(); B.add(new THREE.CircleGeometry(1, 20, Math.PI, Math.PI), "#4a0f1c"); B.add(new THREE.CircleGeometry(0.5, 14), "#e0566a", [0, -0.62, 0.05], [1, 0.6, 1]); return B.done(); });

/* ------------------------------------------------------------------ Pip's face: the scream he is holding in, and the plaster */
const PO = C("#ff7000"), PU = C("#6a2589");
/** the colour his peel should have: pass to Actor as fx={{ bodyColor: flush(purple) }} so his eyelids match */
export const flush = (k: number) => "#" + mix3(PO, PU, 0.82 * clamp01(k)).getHexString();
const flushM = () => {
  const u = { uK: { value: 0 }, uT: { value: 0 } }, m = new THREE.MeshPhysicalMaterial({ color: PU, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35, transparent: true, depthWrite: false });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vQ;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvQ=position;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vQ; uniform float uK,uT;").replace("#include <color_fragment>", "#include <color_fragment>\n{ float l=mix(-1.3,1.45,uK)+0.05*sin(vQ.x*9.0+uT*6.0)+0.04*sin(vQ.z*7.0-uT*5.0); diffuseColor.a=(1.0-smoothstep(l-0.45,l+0.05,vQ.y))*0.94*min(1.0,uK*6.0); }"); };
  m.customProgramCacheKey = () => "words-flush"; return { m, u };
};
const puffM = lazy(() => new THREE.MeshStandardMaterial({ color: "#f2ece4", roughness: 1, transparent: true, opacity: 0.72, depthWrite: false, emissive: "#ffffff", emissiveIntensity: 0.12 }));
/** as `face` of the Actor. k = how hard he is holding (cheeks), purple = colour climbing up him, steam = jet from the leaf. Set his own mouth to 0 */
export const Mouthful: React.FC<{ k: number; purple: number; steam: number; t: number }> = ({ k, purple, steam, t }) => {
  const m = useMemo(flushM, []), cm = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#ff7000", roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35 }), []), lv = lerp(-1.3, 1.45, purple), skin = mix3(PO, PU, 0.94 * (1 - smooth((-0.3 - lv + 0.45) / 0.5)) * Math.min(1, purple * 6)); cm.color.copy(skin); m.u.uK.value = purple; m.u.uT.value = t;
  if (k <= 0.01 && purple <= 0.01 && steam <= 0.01) return null;
  const j = k * (0.02 * Math.sin(t * 53) + 0.014 * Math.sin(t * 71)), b = 0.05 + 0.15 * k * (1 + 0.05 * Math.sin(t * 9)), lip = 0.055 * k * Math.sin(t * 47);
  return (
    <>
      {purple > 0.01 && <mesh geometry={EYEG()} material={m.m} scale={[0.504, 0.464, 0.484]} renderOrder={1} />}
      {k > 0.01 && [-1, 1].map((s) => <mesh key={s} geometry={EYEG()} material={cm} position={[s * (0.185 + 0.075 * k) + j, -0.13 - 0.012 * k, 0.3 + 0.04 * k]} rotation={[0.1, s * 0.6, s * 0.12]} scale={[b * 1.22, b * (1.04 + 0.04 * Math.sin(t * 61 + s)), b * 0.92]} />)}
      {/* lips squeezed to a wobbling line over the closed mouth */}
      <mesh geometry={EYEG()} material={cm} position={[0, -0.145, 0.395]} scale={[0.2 * Math.min(1, k * 3), 0.092 * Math.min(1, k * 3), 0.1]} />
      {k > 0.05 && <Lips t={t} k={k} dy={lip} />}
      {/* eyes water, sweat flies */}
      {k > 0.2 && [-1, 1].map((s) => <mesh key={s} geometry={BAL()} material={wetM()} position={[s * 0.165, 0.0 + 0.004 * Math.sin(t * 21), 0.484]} rotation={[0.1, s * 0.25, 0]} scale={[0.092 * k, (0.026 + 0.006 * Math.sin(t * 17 + s)) * k, 0.02]} />)}
      {k > 0.45 && <Many g={BAL()} m={wetM()} n={8} set={(i, o) => { const p = fr(t * 1.5 + i * 0.371), s = i % 2 ? 1 : -1, sp = 0.32 + 0.3 * hash(i * 3 + Math.floor(t * 1.5 + i * 0.371)); o.position.set(s * (0.3 + sp * p), 0.3 + 0.42 * p - 0.75 * p * p, 0.3 + 0.12 * p); o.rotation.z = -s * (0.9 + p); const r = 0.024 * (1 - p) * smooth((k - 0.45) / 0.3); o.scale.set(r * 0.75, r * 1.5, r * 0.75); }} />}
      {steam > 0.01 && <Many g={BAL()} m={puffM()} n={26} set={(i, o) => { const p = fr(t * 1.9 + i / 26), side = i % 2 ? 1 : -1, sp = 0.75 + 0.35 * hash(i * 5.1), d = steam * sp * (1 - (1 - p) ** 2); o.position.set(side * (0.05 + 0.24 * d + 0.05 * Math.sin(p * 9 + i)), 0.56 + 0.95 * d, -0.02 + 0.05 * Math.sin(i * 3 + p * 5)); const r = steam * (0.025 + 0.115 * Math.sqrt(p)) * (1 - smooth((p - 0.55) / 0.45)); o.scale.set(r, r, r); }} />}
    </>
  );
};
const Lips: React.FC<{ t: number; k: number; dy: number }> = ({ t, k, dy }) => {
  const g = useMemo(() => gridG(24, 6, true), []);
  useLayoutEffect(() => { const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i <= 24; i++) { const u = i / 12 - 1, x = u * 0.088, y = -0.148 + 0.013 * Math.sin(u * 8 + t * 38) * k + dy * 0.12 * u - 0.012 * (1 - u * u), z = 0.395 + 0.103 * Math.sqrt(Math.max(0, 1 - (x / 0.2) ** 2)), r = 0.0095 * Math.sqrt(1.02 - u ** 4); for (let j = 0; j <= 6; j++) { const a = (j / 6) * TAU, c = Math.cos(a), s = Math.sin(a), q = i * 7 + j; P.setXYZ(q, x, y + c * r, z + s * r); N.setXYZ(q, 0, c, s); } } P.needsUpdate = N.needsUpdate = true; });
  return <mesh geometry={g} material={inkM()} frustumCulled={false} />;
};
const plasT = lazy(() => { const c = document.createElement("canvas"); c.width = 256; c.height = 96; const x = c.getContext("2d")!; x.fillStyle = "#e9b98c"; x.fillRect(0, 0, 256, 96); x.fillStyle = "#d9a273"; for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) for (const s of [0, 1]) { x.beginPath(); x.arc((s ? 186 : 14) + i * 7, 17 + j * 15.5, 2, 0, TAU); x.fill(); } x.fillStyle = "#f5dfc2"; x.fillRect(84, 6, 88, 84); x.strokeStyle = "rgba(150,95,55,0.35)"; x.lineWidth = 2; x.strokeRect(84, 6, 88, 84); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; });
const plasM = lazy(() => new THREE.MeshStandardMaterial({ map: plasT(), roughness: 0.75, side: THREE.DoubleSide }));
/** a sticking plaster over his mouth (as `face`). k 0..1 = slapped on (overshoots by itself if you pass spring01), rip 0..1 = pulled off from his left */
export const Plaster: React.FC<{ k: number; rip?: number; bulge?: number }> = ({ k, rip = 0, bulge = 0 }) => {
  const U = 28, W = 6, g = useMemo(() => { const q = gridG(U, W), uv = new Float32Array((U + 1) * (W + 1) * 2); for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) { uv[(i * (W + 1) + j) * 2] = i / U; uv[(i * (W + 1) + j) * 2 + 1] = j / W; } q.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return q; }, []);
  useLayoutEffect(() => {
    const P = g.attributes.position as THREE.BufferAttribute, HW = 0.235, HH = 0.088, z = (x: number, y: number) => 0.48 * Math.sqrt(Math.max(0.02, 1 - (x / 0.5) ** 2 - (y / 0.46) ** 2)), e = lerp(-1.02, 1.35, rip), far = (1 - Math.min(1, k)) * 0.6;
    for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) { const u = (i / U) * 2 - 1, v = (j / W) * 2 - 1, c = Math.sqrt(Math.max(0, 1 - Math.max(0, (Math.abs(u) - 0.68) / 0.32) ** 2.4)), x = u * HW, y = -0.145 + v * HH * Math.max(0.12, c); let X = x, Y = y, Z = Math.max(z(x, y) + 0.012, lerp(0, 0.478 + 0.29 * Math.max(0, -0.12 - y), 1 - smooth((Math.abs(x) - 0.13) / 0.1))) + 0.05 * bulge * Math.max(0, 1 - (u * u) / 0.4 - v * v * 0.5) + (Math.abs(u) < 0.34 ? 0.006 : 0); if (rip > 0 && u < e) { const d = (e - u) * HW, r = 0.075, a = Math.min(d / r, 2.6), rest = Math.max(0, d - 2.6 * r), x0 = e * HW, z0 = z(Math.max(-HW, Math.min(HW, x0)), y); X = x0 - r * Math.sin(a) - rest * Math.cos(2.6); Z = z0 + 0.01 + r * (1 - Math.cos(a)) + rest * Math.sin(2.6); Y = y + 0.1 * d; } P.setXYZ(i * (W + 1) + j, X * (1 + far * 0.3), Y, Z + far); }
    P.needsUpdate = true; g.computeVertexNormals();
  });
  if (k <= 0.01 || rip >= 1) return null;
  return <mesh geometry={g} material={plasM()} rotation={[0, 0, 0.06]} scale={[0.6 + 0.4 * Math.min(1.15, k), 0.6 + 0.4 * Math.min(1.15, k), 1]} frustumCulled={false} castShadow />;
};
