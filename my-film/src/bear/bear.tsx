import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { V3, hash, lerp } from "../kit";
import { BeastDef, Prim, bake, deform, solve, toGeo } from "../kit/beast";

/* bones */
const B = { pel: 0, chest: 1, neck: 2, head: 3, jaw: 4, fuL: 5, flL: 6, fpL: 7, fuR: 8, flR: 9, fpR: 10, huL: 11, hlL: 12, hpL: 13, huR: 14, hlR: 15, hpR: 16 };
const legs = (s: number, u: number): Prim[] => [
  { b: u, a: [s * 0.25, 0.95, 0.36], c: [s * 0.31, 0.52, 0.36], ra: 0.22, rc: 0.155 },
  { b: u + 1, a: [s * 0.31, 0.5, 0.36], c: [s * 0.31, 0.15, 0.4], ra: 0.145, rc: 0.12 },
  { b: u + 2, a: [s * 0.31, 0.09, 0.42], c: [s * 0.31, 0.085, 0.57], ra: 0.115, rc: 0.105 },
];
const hind = (s: number, u: number): Prim[] => [
  { b: u, a: [s * 0.24, 0.84, -0.7], c: [s * 0.3, 0.5, -0.58], ra: 0.29, rc: 0.18 },
  { b: u + 1, a: [s * 0.3, 0.46, -0.6], c: [s * 0.3, 0.17, -0.78], ra: 0.15, rc: 0.115 },
  { b: u + 2, a: [s * 0.3, 0.09, -0.76], c: [s * 0.3, 0.085, -0.56], ra: 0.112, rc: 0.105 },
];
const at = (x: number, y: number, z: number): V3 => [x, y, z];
const def = (kind: "grizzly" | "black" | "cinnamon" | "polar"): BeastDef => {
  const griz = kind === "grizzly";
  const base = new THREE.Color(kind === "polar" ? "#f1ece0" : kind === "black" ? "#1d1a1c" : griz ? "#5f3416" : "#7a3f18");
  const dark = new THREE.Color(kind === "polar" ? "#cfc7b6" : kind === "black" ? "#0c0b0d" : griz ? "#2b1509" : "#3d1c0a");
  const tip = new THREE.Color(kind === "polar" ? "#ffffff" : kind === "black" ? "#4a464c" : griz ? "#d79a52" : "#b86a2c");
  const tan = new THREE.Color(kind === "polar" ? "#e6dfd0" : kind === "black" ? "#9a7148" : "#c08a52");
  return {
    k: 0.034,
    cell: 0.05,
    blades: 30000,
    len: 0.105,
    box: [[-0.72, -0.1, -1.35], [0.72, 1.72, 1.62]],
    bones: [
      { parent: -1, at: at(0, 0.9, -0.55) },
      { parent: 0, at: at(0, 0.95, -0.1) },
      { parent: 1, at: at(0, 1.02, 0.5) },
      { parent: 2, at: at(0, 1.12, 0.88) },
      { parent: 3, at: at(0, 1.0, 1.0) },
      { parent: 1, at: at(-0.27, 0.98, 0.36) },
      { parent: 5, at: at(-0.31, 0.52, 0.36) },
      { parent: 6, at: at(-0.31, 0.15, 0.4) },
      { parent: 1, at: at(0.27, 0.98, 0.36) },
      { parent: 8, at: at(0.31, 0.52, 0.36) },
      { parent: 9, at: at(0.31, 0.15, 0.4) },
      { parent: 0, at: at(-0.24, 0.86, -0.7) },
      { parent: 11, at: at(-0.3, 0.48, -0.58) },
      { parent: 12, at: at(-0.3, 0.17, -0.78) },
      { parent: 0, at: at(0.24, 0.86, -0.7) },
      { parent: 14, at: at(0.3, 0.48, -0.58) },
      { parent: 15, at: at(0.3, 0.17, -0.78) },
    ],
    prims: [
      { b: B.pel, a: [0, 0.9, -0.74], c: [0, 0.88, -0.3], ra: griz ? 0.4 : 0.45, rc: 0.44 },
      { b: B.pel, a: [0, 1.0, -1.12], c: [0, 0.96, -1.17], ra: 0.08, rc: 0.06 },
      { b: B.chest, a: [0, 0.87, -0.1], c: [0, 0.95, 0.38], ra: 0.44, rc: 0.42 },
      ...(griz ? [{ b: B.chest, a: [0, 1.24, 0.08] as V3, c: [0, 1.27, 0.32] as V3, ra: 0.25, rc: 0.27 }] : [{ b: B.chest, a: [0, 1.0, 0.05] as V3, c: [0, 1.02, 0.3] as V3, ra: 0.3, rc: 0.3 }]),
      { b: B.neck, a: [0, 1.04, 0.55], c: [0, 1.11, 0.82], ra: 0.34, rc: 0.28 },
      { b: B.head, a: [0, 1.17, 0.98], c: [0, 1.16, 1.06], ra: 0.265, rc: 0.225 },
      { b: B.head, a: [-0.1, 1.06, 1.0], c: [0.1, 1.06, 1.0], ra: 0.19, rc: 0.19 },
      { b: B.head, a: [0, 1.09, 1.14], c: [0, 1.065, 1.41], ra: 0.145, rc: 0.108, fur: 0.3 },
      { b: B.head, a: [-0.2, 1.38, 0.93], c: [-0.215, 1.43, 0.93], ra: 0.085, rc: 0.07 },
      { b: B.head, a: [0.2, 1.38, 0.93], c: [0.215, 1.43, 0.93], ra: 0.085, rc: 0.07 },
      ...legs(-1, B.fuL),
      ...legs(1, B.fuR),
      ...hind(-1, B.huL),
      ...hind(1, B.huR),
    ],
    coat: (p, n, r) => {
      const c = base.clone();
      const leg = Math.max(0, 1 - p.y / 0.62);
      c.lerp(dark, Math.min(1, leg * 0.9 + 0.25 * Math.max(0, -n.y) + 0.22 * r));
      const muzzle = THREE.MathUtils.smoothstep(p.z, 1.16, 1.28) * (p.y > 0.7 ? 1 : 0);
      c.lerp(tan, muzzle * 0.75);
      const t = tip.clone().lerp(base, 0.45 * hash(r * 991) + (griz ? 0 : 0.25)).lerp(dark, leg * 0.75).lerp(tan, muzzle * 0.8);
      const hump = griz ? Math.exp(-((p.z - 0.2) ** 2) / 0.12) * Math.max(0, n.y) : 0;
      t.lerp(new THREE.Color("#f0c27a"), hump * 0.45);
      const cheek = Math.exp(-((p.z - 0.95) ** 2) / 0.02) * (p.y < 1.25 && p.y > 0.8 ? 1 : 0);
      return { root: c.multiplyScalar(0.62), tip: t, len: lerp(1 + 0.45 * hump + 0.4 * cheek - 0.4 * leg, 0.22, muzzle) * (p.y > 1.36 && p.z > 0.8 ? 0.45 : 1) };
    },
  };
};
/** the lower jaw is its own piece, so the mouth really opens */
const jawDef = (kind: "grizzly" | "black" | "cinnamon" | "polar"): BeastDef => ({
  ...def(kind),
  cell: 0.025,
  blades: 2600,
  k: 0.02,
  len: 0.07,
  box: [[-0.22, 0.74, 0.86], [0.22, 1.08, 1.5]],
  bones: [{ parent: -1, at: [0, 0, 0] }],
  prims: [
    { b: 0, a: [0, 0.93, 1.02], c: [0, 0.93, 1.33], ra: 0.082, rc: 0.062 },
    { b: 0, a: [-0.07, 0.95, 1.0], c: [-0.035, 0.945, 1.3], ra: 0.05, rc: 0.04 },
    { b: 0, a: [0.07, 0.95, 1.0], c: [0.035, 0.945, 1.3], ra: 0.05, rc: 0.04 },
  ],
});
const cache = new Map<string, ReturnType<typeof bake>>();
const get = (k: "grizzly" | "black" | "cinnamon" | "polar", jaw = false) => {
  if (jaw) {
    if (!cache.has(k + "J")) cache.set(k + "J", bake(jawDef(k)));
    return cache.get(k + "J")!;
  }
  if (!cache.has(k)) cache.set(k, bake(def(k)));
  return cache.get(k)!;
};

const skinM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
const furM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide });
// light every blade from its skin normal, whichever way the blade happens to face: that is what makes it read as fur
furM.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;");
};
const nose = new THREE.MeshPhysicalMaterial({ color: "#141012", roughness: 0.28, clearcoat: 1 });
const eyeW = new THREE.MeshPhysicalMaterial({ color: "#fbf6ea", roughness: 0.12, clearcoat: 1 });
const iris = new THREE.MeshStandardMaterial({ color: "#b8651a", roughness: 0.3, emissive: "#6a2c00", emissiveIntensity: 0.35 });
const pup = new THREE.MeshStandardMaterial({ color: "#0a0606", roughness: 0.15 });
const lidM = new THREE.MeshStandardMaterial({ color: "#2b1509", roughness: 0.9 });
const spec = new THREE.MeshBasicMaterial({ color: "#fff", toneMapped: false });
const gum = new THREE.MeshPhysicalMaterial({ color: "#7d1e2b", roughness: 0.35, clearcoat: 0.8, side: THREE.DoubleSide });
const throat = new THREE.MeshStandardMaterial({ color: "#2a060c", roughness: 0.9 });
const tongueM = new THREE.MeshPhysicalMaterial({ color: "#e8647a", roughness: 0.3, clearcoat: 1 });
const tooth = new THREE.MeshPhysicalMaterial({ color: "#fff7e2", roughness: 0.22, clearcoat: 0.8 });
const claw = new THREE.MeshPhysicalMaterial({ color: "#e9d6ac", roughness: 0.35, clearcoat: 0.6 });
const sph = new THREE.SphereGeometry(1, 28, 20);
const cone = (() => { const g = new THREE.ConeGeometry(1, 1, 12); g.translate(0, 0.5, 0); return g; })();

export type BearPose = {
  gallop?: number; // 0..1
  phase?: number; // radians of the gallop
  jaw?: number; // 0..1
  headX?: number; // nod (+ = down)
  headY?: number; // turn
  neckX?: number;
  rear?: number; // 0..1 up on the hind legs
  walk?: number;
  lick?: number; // tongue out
  look?: [number, number];
  angry?: number; // 0..1 lids
  swipe?: number; // 0..1 right paw raised
};
export const Bear: React.FC<{ kind?: "grizzly" | "black" | "cinnamon" | "polar"; at: V3; spin?: number; s?: number; pose: BearPose }> = ({ kind = "grizzly", at: pos, spin = 0, s = 1.5, pose: p }) => {
  const b = useMemo(() => get(kind), [kind]);
  const skinG = useMemo(() => toGeo(b.skin), [b]);
  const furG = useMemo(() => toGeo(b.fur), [b]);
  const jawG = useMemo(() => { const j = get(kind, true); return [toGeo(j.skin), toGeo(j.fur)]; }, [kind]);
  const g = p.gallop ?? 0;
  const w = p.walk ?? 0;
  const ph = p.phase ?? 0;
  const rear = p.rear ?? 0;
  const e = (x: number, y = 0, z = 0) => new THREE.Euler(x, y, z);
  // gallop: hind pair drives, spine folds and opens, fore pair reaches
  const fore = (o: number) => -0.1 * g + 0.95 * g * Math.sin(ph + o) + 0.38 * w * Math.sin(ph + o);
  const back = (o: number) => 0.85 * g * Math.sin(ph + Math.PI * 0.86 + o) + 0.34 * w * Math.sin(ph + o);
  const knee = (o: number) => Math.max(0, Math.cos(ph + o)) * (1.35 * g + 0.6 * w);
  const hock = (o: number) => -Math.max(0, Math.cos(ph + Math.PI * 0.86 + o)) * 1.1 * g - Math.max(0, Math.cos(ph + o)) * 0.4 * w;
  const flex = 0.24 * g * Math.sin(ph + 0.5);
  // turn about the hips, so rearing up leaves the back feet on the ground
  const hip = new THREE.Matrix4().makeTranslation(0, 0.86, -0.7);
  const root = new THREE.Matrix4().makeTranslation(0, (0.12 * Math.max(0, Math.sin(ph + 2.4)) + 0.02) * g, 0).multiply(hip).multiply(new THREE.Matrix4().makeRotationX(-rear * 1.2 + 0.13 * g * Math.sin(ph + 1.9))).multiply(hip.clone().invert());
  const rots: Record<number, THREE.Euler> = {
    [B.pel]: e(flex * 0.6),
    [B.chest]: e(-flex * 1.1 - 0.12 * rear),
    [B.neck]: e((p.neckX ?? 0) + flex * 0.4 + rear * 0.55, (p.headY ?? 0) * 0.45),
    [B.head]: e((p.headX ?? 0) + flex * 0.3 + rear * 0.5, (p.headY ?? 0) * 0.6),
    [B.jaw]: e(0.8 * (p.jaw ?? 0)),
    [B.fuL]: e(-fore(0) - rear * 0.7),
    [B.flL]: e(knee(0) + rear * 0.3),
    [B.fpL]: e(knee(0) * 0.6 + rear * 0.6),
    [B.fuR]: e(-fore(w > 0 ? Math.PI : 0.55) - rear * 0.7 - 1.5 * (p.swipe ?? 0), 0, 0.5 * (p.swipe ?? 0)),
    [B.flR]: e(knee(w > 0 ? Math.PI : 0.55) + rear * 0.3),
    [B.fpR]: e(knee(w > 0 ? Math.PI : 0.55) * 0.6 + rear * 0.6),
    [B.huL]: e(-back(w > 0 ? Math.PI : 0.4) + rear * 1.2),
    [B.hlL]: e(-hock(w > 0 ? Math.PI : 0.4) * 0.9),
    [B.hpL]: e(hock(w > 0 ? Math.PI : 0.4) * 0.5),
    [B.huR]: e(-back(0) + rear * 1.2),
    [B.hlR]: e(-hock(0) * 0.9),
    [B.hpR]: e(hock(0) * 0.5),
  };
  const { world, skin } = solve(b.def.bones, (i) => rots[i] ?? null, root);
  useLayoutEffect(() => {
    deform(b.skin, skinG, skin);
    deform(b.fur, furG, skin);
  });
  const bone = (i: number, kids: React.ReactNode) => (
    <group matrixAutoUpdate={false} matrix={world[i].clone().multiply(new THREE.Matrix4().makeTranslation(-b.def.bones[i].at[0], -b.def.bones[i].at[1], -b.def.bones[i].at[2]))}>{kids}</group>
  );
  const claws = (x: number, z: number) => [-0.075, -0.037, 0, 0.037, 0.075].map((dx) => <mesh key={dx} geometry={cone} material={claw} position={[x + dx, 0.075, z - Math.abs(dx) * 0.4]} rotation={[1.95, 0, -dx * 2]} scale={[0.016, 0.13, 0.016]} castShadow />);
  const ang = p.angry ?? 0;
  const [lx, ly] = p.look ?? [0, 0];
  const lick = p.lick ?? 0;
  return (
    <group position={pos} rotation={[0, spin, 0]} scale={s}>
      <mesh geometry={skinG} material={skinM} frustumCulled={false} castShadow receiveShadow />
      <mesh geometry={furG} material={furM} frustumCulled={false} receiveShadow />
      {bone(
        B.head,
        <>
          <mesh geometry={sph} material={nose} position={[0, 1.125, 1.5]} scale={[0.066, 0.045, 0.04]} />
          {[-1, 1].map((q) => (
            <group key={q}>
              <mesh geometry={sph} material={spec} position={[q * 0.022, 1.148, 1.528]} scale={0.007} />
              <group position={[q * 0.125, 1.22, 1.2]} rotation={[-0.12, q * 0.3, 0]}>
                <mesh geometry={sph} material={eyeW} scale={[0.058, 0.062, 0.05]} />
                <group position={[lx * 0.02, ly * 0.02, 0.03]}>
                  <mesh geometry={sph} material={iris} scale={[0.036, 0.039, 0.025]} />
                  <mesh geometry={sph} material={pup} position={[0, 0, 0.012]} scale={[0.02, 0.023, 0.016]} />
                  <mesh geometry={sph} material={spec} position={[0.012, 0.016, 0.026]} scale={0.007} />
                </group>
                {/* heavy brow: slants in when angry */}
                <mesh geometry={sph} material={lidM} position={[0, 0.046 - 0.012 * ang, 0.018]} rotation={[0.3, 0, q * (0.08 + 0.5 * ang)]} scale={[0.078, 0.026, 0.05]} />
              </group>
              {/* upper canines and the row between */}
              <mesh geometry={cone} material={tooth} position={[q * 0.062, 1.02, 1.42]} rotation={[Math.PI, 0, 0]} scale={[0.018, 0.1, 0.018]} />
              {[0.0, 0.055, 0.11, 0.16].map((z) => <mesh key={z} geometry={cone} material={tooth} position={[q * 0.085, 1.01, 1.34 - z]} rotation={[Math.PI, 0, 0]} scale={[0.017, 0.045, 0.02]} />)}
              <mesh geometry={cone} material={tooth} position={[q * 0.02, 1.0, 1.47]} rotation={[Math.PI, 0, 0]} scale={[0.014, 0.04, 0.012]} />
            </group>
          ))}
          <mesh geometry={sph} material={gum} position={[0, 1.0, 1.24]} scale={[0.1, 0.045, 0.2]} />
          <mesh geometry={sph} material={throat} position={[0, 0.97, 1.05]} scale={[0.1, 0.13, 0.09]} />
        </>,
      )}
      {bone(
        B.jaw,
        <>
          <mesh geometry={jawG[0]} material={skinM} castShadow />
          <mesh geometry={jawG[1]} material={furM} />
          <mesh geometry={sph} material={gum} position={[0, 0.975, 1.2]} scale={[0.088, 0.04, 0.19]} />
          <group position={[0, 0.995, 1.12]} rotation={[0.1 - 0.35 * lick, 0, 0]}>
            <mesh geometry={sph} material={tongueM} position={[0, 0.01, 0.1 + 0.16 * lick]} scale={[0.062, 0.024, 0.16 + 0.14 * lick]} />
          </group>
          {[-1, 1].map((q) => (
            <group key={q}>
              <mesh geometry={cone} material={tooth} position={[q * 0.055, 0.975, 1.36]} scale={[0.017, 0.085, 0.017]} />
              {[0.05, 0.1, 0.15].map((z) => <mesh key={z} geometry={cone} material={tooth} position={[q * 0.072, 0.975, 1.35 - z]} scale={[0.015, 0.04, 0.018]} />)}
            </group>
          ))}
        </>,
      )}
      {bone(B.fpL, claws(-0.31, 0.65))}
      {bone(B.fpR, claws(0.31, 0.65))}
      {bone(B.hpL, claws(-0.3, -0.47))}
      {bone(B.hpR, claws(0.3, -0.47))}
    </group>
  );
};
