/* Fur that can bend: every tuft is planted on a chain of capsules each frame, so arms and fingers move and the coat goes with them. */
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { V3, clamp01, hash, lerp } from "../kit";

export type Cap = { a: V3; b: V3; ra: number; rb: number; n: number; seed: number; bald?: V3; baldAt?: number; len?: number; sc?: V3 };
const tuft = (() => {
  // a curved three-sided lock, axis +Y, normals along the axis so it shades like the skin under it
  const g = new THREE.ConeGeometry(1, 1, 4, 3, true);
  g.translate(0, 0.5, 0);
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) + 1.5 * y * y);
    n.setXYZ(i, n.getX(i) * 0.35, 1, n.getZ(i) * 0.35);
    const k = 0.42 + 0.78 * y;
    c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k;
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
})();
const blobGeo = new THREE.SphereGeometry(1, 18, 14);
const furMat = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
const skinMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95 });
const va = new THREE.Vector3(), vb = new THREE.Vector3(), ax = new THREE.Vector3(), u1 = new THREE.Vector3(), u2 = new THREE.Vector3(), nn = new THREE.Vector3(), pp = new THREE.Vector3(), dd = new THREE.Vector3(), sx = new THREE.Vector3(), sz = new THREE.Vector3(), bald = new THREE.Vector3();
const mm = new THREE.Matrix4(), one = new THREE.Vector3(), q = new THREE.Quaternion(), col = new THREE.Color();

/** lay = how flat the coat lies along the limb, sag = gravity */
export const Fur: React.FC<{ caps: Cap[]; t: number; color?: string; tip?: string; len?: number; w?: number; lay?: number; sag?: number; puff?: number; k?: number; avoid?: { p: V3; r: number }[] }> = ({ caps, t, color = "#7d4fc9", tip = "#c9a4ff", len = 0.06, w = 0.0085, lay = 0.75, sag = 0.3, puff = 1, k: kk = 1, avoid }) => {
  const total = caps.reduce((s, c) => s + c.n, 0);
  const blobs = useMemo(() => caps.length * 6, [caps.length]);
  const fr = useRef<THREE.InstancedMesh>(null), br = useRef<THREE.InstancedMesh>(null);
  const ca = useMemo(() => [new THREE.Color(color), new THREE.Color(tip)], [color, tip]);
  useLayoutEffect(() => {
    const f = fr.current!, b = br.current!;
    let i = 0, j = 0;
    for (const c of caps) {
      va.set(...c.a); vb.set(...c.b);
      ax.subVectors(vb, va);
      const L = ax.length();
      if (L > 1e-5) ax.divideScalar(L); else ax.set(0, 1, 0);
      u1.set(Math.abs(ax.y) > 0.9 ? 1 : 0, Math.abs(ax.y) > 0.9 ? 0 : 1, 0).cross(ax).normalize();
      u2.crossVectors(ax, u1);
      const sc = c.sc ?? [1, 1, 1];
      for (let k = 0; k < 6; k++) {
        const s = k / 5, r = lerp(c.ra, c.rb, s) * 0.97;
        pp.lerpVectors(va, vb, s);
        mm.makeScale(r * sc[0], r * sc[1], r * sc[2]).setPosition(pp);
        b.setMatrixAt(j, mm); b.setColorAt(j, col.copy(ca[0]).multiplyScalar(0.42)); j++;
      }
      if (c.bald) bald.set(...c.bald);
      const span = c.ra + L + c.rb;
      for (let k = 0; k < c.n; k++, i++) {
        const h1 = hash(c.seed + k * 1.37), h2 = hash(c.seed * 1.7 + k * 2.11 + 5), h3 = hash(c.seed * 0.7 + k * 3.7 + 11);
        const x = h1 * span - c.ra, th = h2 * 6.28318;
        // slope of the cap: straight on the shaft, rounding over at both ends
        const over = x < 0 ? x / c.ra : x > L ? (x - L) / c.rb : 0;
        const r = lerp(c.ra, c.rb, clamp01(x / Math.max(1e-5, L)));
        const rad = Math.sqrt(Math.max(0, 1 - over * over));
        nn.set(0, 0, 0).addScaledVector(u1, Math.cos(th) * rad).addScaledVector(u2, Math.sin(th) * rad).addScaledVector(ax, over);
        pp.lerpVectors(va, vb, clamp01(x / Math.max(1e-5, L)));
        pp.x += nn.x * r * sc[0]; pp.y += nn.y * r * sc[1]; pp.z += nn.z * r * sc[2];
        if (c.sc) nn.set(nn.x / sc[0], nn.y / sc[1], nn.z / sc[2]).normalize();
        const hide = (c.bald && nn.dot(bald) > (c.baldAt ?? 0.6)) || (avoid?.some((o) => (pp.x - o.p[0]) ** 2 + (pp.y - o.p[1]) ** 2 + ((pp.z - o.p[2]) * 0.6) ** 2 < o.r * o.r) ?? false);
        const wv = 0.1 * Math.sin(t * 2.1 + pp.x * 9 + pp.y * 7 + h3 * 2);
        dd.copy(nn).multiplyScalar(puff).addScaledVector(ax, lay + (h1 - 0.5) * 0.2);
        dd.x += (h2 - 0.5) * 0.45 + wv; dd.y += -sag + (h3 - 0.5) * 0.3; dd.z += (h1 - 0.5) * 0.45 + wv * 0.6;
        const out = dd.dot(nn); if (out < 0.25) dd.addScaledVector(nn, 0.25 - out); // never into the skin
        dd.normalize();
        sx.crossVectors(dd, nn); if (sx.lengthSq() < 1e-6) sx.copy(u1); sx.normalize(); sz.crossVectors(dd, sx);
        mm.makeBasis(sz, dd, sx);
        const ll = (c.len ?? len) * kk * (0.7 + 0.6 * h3);
        q.setFromRotationMatrix(mm);
        mm.compose(pp.addScaledVector(nn, -0.006), q, one.set(w * (hide ? 0.04 : 0.8 + 0.5 * h2), hide ? 0.0005 : ll, w * (hide ? 0.04 : 0.8 + 0.5 * h2)));
        f.setMatrixAt(i, mm);
        f.setColorAt(i, col.copy(ca[0]).lerp(ca[1], 0.12 + 0.75 * h3 * h3 + 0.18 * h1));
      }
    }
    f.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true;
    if (f.instanceColor) f.instanceColor.needsUpdate = true;
    if (b.instanceColor) b.instanceColor.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh key={`f${total}`} ref={fr} args={[tuft, furMat, total]} frustumCulled={false} receiveShadow />
      <instancedMesh key={`b${blobs}`} ref={br} args={[blobGeo, skinMat, blobs]} frustumCulled={false} castShadow receiveShadow />
    </>
  );
};
