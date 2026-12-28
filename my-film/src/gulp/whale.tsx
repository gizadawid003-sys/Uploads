import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { V3, hash, lerp, smooth, clamp01 } from "../kit";
import { fbm3 } from "../hop/textures";

/* ============================ the whale ============================
 * Built in "lunge" space: +y runs from the hinge to the jaw tips, x across, and each jaw's outside faces +-z.
 * The lower jaw (grooved pouch) is on +z, the upper jaw (flat, knobbly, baleen inside) on -z. */
export const JAW = 5.4;

type Vtx = { p: V3; c: THREE.Color };
const loft = (nu: number, nv: number, f: (u: number, a: number) => Vtx) => {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const v = f(i / nu, (j / nv) * Math.PI * 2);
      pos.push(...v.p);
      col.push(v.c.r, v.c.g, v.c.b);
    }
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j;
      idx.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
const C = (s: string) => new THREE.Color(s);
const SKIN = C("#26313d");
const SKIN2 = C("#46586a");
const BELLY = C("#d9dfe2");
const GROOVE = C("#5b6a76");
const FLESH = C("#e0736f");
const FLESH2 = C("#a83c46");
const LIP = C("#1b232c");
const mix = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, clamp01(k));

const upperW = (u: number) => 1.5 * (1 - 0.26 * u) * Math.pow(Math.max(0, 1 - Math.pow(u, 6)), 0.46);
const lowerW = (u: number) => 1.72 * (1 - 0.14 * u) * Math.pow(Math.max(0, 1 - Math.pow(u, 5.5)), 0.46);

const upperGeo = () =>
  loft(70, 72, (u, a) => {
    const w = Math.max(0.02, upperW(u));
    const s = Math.sin(a);
    const x = Math.cos(a) * w;
    const out = s >= 0;
    const hOut = 0.62 * (1 - 0.45 * u) * Math.min(1, (1 - u) * 5 + 0.15);
    const hIn = 0.2 * (1 - 0.3 * u);
    const k = Math.pow(Math.abs(s), out ? 0.8 : 0.9);
    const n = fbm3(x * 1.4, u * 6, out ? 1 : 5, 3);
    const ridge = out ? 0 : 0.02 * Math.sin(u * 95);
    const tip = smooth((u - 0.94) / 0.06);
    const z = lerp(out ? -hOut * k - 0.1 : -hIn * k - 0.02 + ridge, -0.1, tip);
    const c = out ? mix(SKIN, SKIN2, n * 0.9 + 0.35) : mix(FLESH, FLESH2, 0.25 + n * 0.8 + 0.25 * Math.sin(u * 95));
    if (Math.abs(s) < 0.16 || tip > 0.2) c.lerp(LIP, 0.8);
    return { p: [x, u * JAW, z], c };
  });

const lowerGeo = () =>
  loft(80, 180, (u, a) => {
    const w = Math.max(0.02, lowerW(u));
    const s = Math.sin(a);
    const out = s >= 0;
    const x = Math.cos(a) * w;
    const bowl = 1.9 * Math.pow(Math.sin(Math.PI * (0.12 + 0.8 * (1 - u))), 0.8);
    const cap = Math.min(1, (1 - u) * 6 + 0.12);
    const g = Math.cos(a * 34);
    const k = Math.pow(Math.abs(s), 0.75);
    const n = fbm3(x * 1.2, u * 5, 9, 3);
    const tip = smooth((u - 0.95) / 0.05);
    const chin = smooth((u - 0.8) / 0.12); // smooth dark chin above the grooves
    const z = lerp(out ? (bowl * cap * (1 + 0.03 * g * (1 - chin)) + 0.14) * k + 0.04 : (bowl * cap - 0.1) * k * 0.94 + 0.02, 0.16, tip);
    let c: THREE.Color;
    if (out) {
      c = mix(mix(GROOVE, BELLY, 0.5 + 0.5 * g), mix(SKIN, SKIN2, n + 0.2), Math.max(chin, 0.95 * smooth((0.42 - Math.abs(s)) / 0.3), smooth((n - 0.58) / 0.12) * 0.7));
    } else c = mix(FLESH, FLESH2, 0.15 + n * 0.8);
    if (Math.abs(s) < 0.1 || tip > 0.2) c = LIP.clone();
    return { p: [x, u * JAW * 1.02, z], c };
  });

const skinMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.9, clearcoatRoughness: 0.22, side: THREE.DoubleSide });
const baleenMat = new THREE.MeshStandardMaterial({ color: "#a98d55", roughness: 0.6, emissive: "#3a2c12", emissiveIntensity: 0.5, side: THREE.DoubleSide });
const knobMat = new THREE.MeshPhysicalMaterial({ color: "#3b4a59", roughness: 0.5, clearcoat: 0.7 });
const plateGeo = (() => {
  // a hanging triangular plate, 1 wide (toward the tongue) x 1 long, with a frayed inner edge
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(1, 0);
  for (let i = 1; i <= 9; i++) s.lineTo(1 - (i / 9) * 0.95 + (i % 2 ? 0.05 : -0.03), -(i / 9));
  s.lineTo(0, -1);
  return new THREE.ShapeGeometry(s);
})();
// mirrored copy (a negative instance scale would light the wrong side)
const plateGeoR = (() => {
  const g = plateGeo.clone();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i));
  const ix = Array.from(g.index!.array);
  for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
})();

const Inst: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; mats: THREE.Matrix4[]; cast?: boolean }> = ({ geo, mat, mats, cast }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    mats.forEach((m, i) => ref.current!.setMatrixAt(i, m));
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [mats]);
  return <instancedMesh ref={ref} args={[geo, mat, mats.length]} frustumCulled={false} castShadow={cast} receiveShadow />;
};
const M4 = (p: V3, r: V3, s: V3) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s));
const ball = new THREE.SphereGeometry(1, 16, 12);

/** gape: 0 = shut, 1 = wide open. Tips point +y. */
export const WhaleHead: React.FC<{ gape: number; upper?: number; lower?: number }> = ({ gape, upper = 0.5, lower = 0.62 }) => {
  const up = useMemo(upperGeo, []);
  const lo = useMemo(lowerGeo, []);
  const plates = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (const sd of [-1, 1])
      for (let i = 0; i < 95; i++) {
        const u = 0.12 + 0.84 * (i / 94);
        const w = upperW(u) * 0.93;
        const len = 0.95 * Math.sin(Math.PI * (0.1 + 0.82 * (1 - u))) + 0.12;
        // plate plane is x-z; it hangs toward +z (the tongue)
        out.push(M4([sd * w, u * JAW, -0.03], [-Math.PI / 2 + 0.1 * (hash(i) - 0.5), 0, 0], [0.34 + 0.06 * hash(i * 3), len * (0.92 + 0.16 * hash(i * 7)), 1]));
      }
    return out;
  }, []);
  const knobs = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (let i = 0; i < 34; i++) {
      const u = 0.28 + 0.68 * hash(i * 3);
      const lane = i % 3;
      const a = lane === 0 ? Math.PI / 2 : lane === 1 ? 0.35 : Math.PI - 0.35;
      const w = upperW(u);
      const h = 0.62 * (1 - 0.45 * u) * Math.min(1, (1 - u) * 5 + 0.15);
      const s = 0.055 + 0.045 * hash(i * 5);
      out.push(M4([Math.cos(a) * w, u * JAW, -h * Math.pow(Math.sin(a), 0.8) - 0.1], [0, 0, 0], [s, s, s * 0.8]));
    }
    for (let i = 0; i < 26; i++) {
      const u = 0.45 + 0.53 * hash(i * 11);
      const sd = i % 2 ? 1 : -1;
      const s = 0.05 + 0.04 * hash(i * 5);
      out.push(M4([sd * upperW(u) * 0.99, u * JAW, -0.07], [0, 0, 0], [s, s, s]));
    }
    return out;
  }, []);
  const chinKnobs = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (let i = 0; i < 38; i++) {
      const u = 0.8 + 0.16 * hash(i * 3 + 2);
      const a = 0.12 + 2.9 * hash(i * 7 + 1);
      const bowl = 1.9 * Math.pow(Math.sin(Math.PI * (0.12 + 0.8 * (1 - u))), 0.8);
      const cap = Math.min(1, (1 - u) * 6 + 0.12);
      const s = 0.045 + 0.035 * hash(i * 5);
      out.push(M4([Math.cos(a) * lowerW(u), u * JAW * 1.02, (bowl * cap + 0.14) * Math.pow(Math.sin(a), 0.75) + 0.01], [0, 0, 0], [s, s, s]));
    }
    return out;
  }, []);
  return (
    <group>
      <group rotation={[-upper * gape, 0, 0]}>
        <mesh geometry={up} material={skinMat} castShadow receiveShadow />
        <Inst geo={plateGeo} mat={baleenMat} mats={plates.slice(0, 95)} />
        <Inst geo={plateGeoR} mat={baleenMat} mats={plates.slice(95)} />
        <Inst geo={ball} mat={knobMat} mats={knobs} />
      </group>
      <group rotation={[lower * gape, 0, 0]}>
        <mesh geometry={lo} material={skinMat} castShadow receiveShadow />
        <Inst geo={ball} mat={knobMat} mats={chinKnobs} />
      </group>
    </group>
  );
};

/** the rest of the animal, behind the hinge (extends to -y) */
export const WhaleBody: React.FC = () => {
  const g = useMemo(
    () =>
      loft(60, 96, (u, a) => {
        const r = 1.72 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.36 + 0.64 * u)), 0.75) + 0.02;
        const s = Math.sin(a);
        const groove = s > 0.1 && u < 0.45 ? Math.cos(a * 34) : 0;
        const n = fbm3(Math.cos(a) * 2, u * 9, s * 2, 3);
        const c = s > 0.15 && u < 0.5 ? mix(GROOVE, BELLY, 0.5 + 0.5 * groove) : mix(SKIN, SKIN2, n + 0.2);
        return { p: [Math.cos(a) * r, -u * 11, (s * 0.9 + (s > 0 ? 0.18 : 0)) * r * (1 + 0.02 * groove)], c };
      }),
    [],
  );
  return (
    <group>
      <mesh geometry={g} material={skinMat} castShadow />
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 1.5, -0.35, -0.25]}>
          <mesh scale={[0.13, 0.16, 0.16]} material={knobMat} geometry={ball} />
          <mesh position={[sd * 0.07, 0, 0]} scale={0.09} geometry={ball}>
            <meshPhysicalMaterial color="#0a0a0c" roughness={0.05} clearcoat={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const Fluke: React.FC<{ curl?: number }> = ({ curl = 0 }) => {
  const g = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.55);
    s.bezierCurveTo(0.6, -0.35, 1.4, 0.0, 2.3, 0.75);
    s.bezierCurveTo(1.6, 0.62, 0.7, 0.55, 0, 0.28);
    s.bezierCurveTo(-0.7, 0.55, -1.6, 0.62, -2.3, 0.75);
    s.bezierCurveTo(-1.4, 0.0, -0.6, -0.35, 0, -0.55);
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.07, bevelSegments: 4, curveSegments: 30 });
    const p = e.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.16 * p.getX(i) ** 2 * 0.35);
    e.computeVertexNormals();
    return e;
  }, []);
  return (
    <group>
      <mesh position={[0, -2.4, 0]} material={knobMat}>
        <cylinderGeometry args={[0.26, 1.05, 4, 32]} />
      </mesh>
      <group rotation={[curl, 0, 0]}>
        <mesh geometry={g} material={knobMat} castShadow />
      </group>
    </group>
  );
};

/* ============================ inside the mouth ============================
 * A wet pink cave. Camera stands at the front (+z) looking down the tongue to the throat at z = THROAT_Z. */
export const THROAT_Z = -3.6;
export const HOLE = 0.2;
export const THROAT_Y = 1.0;
const wet = (o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.6, sheenColor: new THREE.Color("#ff9a86"), emissive: "#4a0a10", emissiveIntensity: 0.5, side: THREE.DoubleSide, ...o });
const caveMat = wet();
const tongueMat = wet({ roughness: 0.42, emissiveIntensity: 0.35 });

export const Cave: React.FC<{ t: number; hole?: number; plates?: boolean }> = ({ t, hole = HOLE, plates = true }) => {
  const g = useMemo(
    () =>
      loft(110, 120, (u, a) => {
        const z = lerp(4.2, THROAT_Z, u);
        const k = smooth(clamp01((u - 0.45) / 0.55));
        const r = lerp(1.75, hole, Math.pow(k, 0.7));
        const cy = lerp(1.15, THROAT_Y, k);
        const folds = 1 + 0.16 * k * k * Math.cos(a * 11) * (1 - 0.65 * smooth(clamp01((u - 0.93) / 0.07)));
        const rib = 1 + 0.022 * Math.sin(u * 120) * (1 - k);
        const n = fbm3(Math.cos(a) * 2.2, Math.sin(a) * 2.2, z * 0.9, 4);
        const rr = r * folds * rib * (0.93 + 0.16 * n);
        const c = mix(FLESH, FLESH2, 0.1 + n * 0.75 + 0.3 * k * (0.5 - 0.5 * Math.cos(a * 11)));
        return { p: [Math.cos(a) * rr * 1.06, cy + Math.sin(a) * rr * 0.98, z], c };
      }),
    [hole],
  );
  const bal = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (const sd of [-1, 1])
      for (let i = 0; i < 44; i++) {
        const z = lerp(2.0, -1.7, i / 43);
        const s = 0.75 + 0.25 * Math.sin((i / 43) * Math.PI);
        out.push(M4([sd * 1.52 * (1 - 0.12 * (i / 43)), 2.12, z], [0.06 * (hash(i) - 0.5), sd * 0.75, 0.05 * (hash(i * 5) - 0.5)], [0.6 * s, 1.5 * s * (0.94 + 0.12 * hash(i * 3)), 1]));
      }
    return out;
  }, []);
  void t;
  return (
    <group scale={[0.64, 1, 1]}>
      <mesh geometry={g} material={caveMat} receiveShadow />
      {plates && <Inst geo={plateGeo} mat={baleenMat} mats={bal.slice(0, 44)} />}
      {plates && <Inst geo={plateGeoR} mat={baleenMat} mats={bal.slice(44)} />}
    </group>
  );
};

/** the tongue: a big soft mound with a wave that can travel to the throat */
export const Tongue: React.FC<{ rise: number; wave: number }> = ({ rise, wave }) => {
  const base = useMemo(() => {
    const g = new THREE.PlaneGeometry(2.1, 7.4, 70, 120);
    g.rotateX(-Math.PI / 2);
    const n = g.attributes.position.count;
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return g;
  }, []);
  const orig = useMemo(() => (base.attributes.position.array as Float32Array).slice(), [base]);
  useLayoutEffect(() => {
    const p = base.attributes.position as THREE.BufferAttribute;
    const c = base.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = orig[i * 3];
      const z = orig[i * 3 + 2];
      const ex = 1 - Math.pow(Math.abs(x) / 1.05, 2.6);
      const back = smooth(clamp01((z + 3.6) / 1.8));
      const front = smooth(clamp01((3.2 - z) / 1.7));
      const bumpy = fbm3(x * 5, z * 5, 2, 3);
      const w = Math.exp(-(((z - wave) / 0.75) ** 2)) * 0.35 * rise;
      const y = -0.35 + (0.42 + rise * 0.9 + w) * Math.max(0, ex) * (0.35 + 0.65 * back) * front - 0.05 * Math.exp(-((x / 0.09) ** 2)) + bumpy * 0.045;
      p.setY(i, y);
      const col = mix(C("#f08d8b"), C("#c24c58"), bumpy * 0.9 + 0.35 * Math.exp(-((x / 0.12) ** 2)));
      c.setXYZ(i, col.r, col.g, col.b);
    }
    p.needsUpdate = true;
    c.needsUpdate = true;
    base.computeVertexNormals();
  });
  return <mesh geometry={base} material={tongueMat} receiveShadow castShadow />;
};

/* ============================ the gullet (seen from inside) ============================
 * Camera at -z looks +z at the hole at z=0. */
export const Gullet: React.FC<{ hole: number; squeeze: number }> = ({ hole, squeeze }) => {
  const h = Math.round(hole * 200) / 200;
  const q = Math.round(squeeze * 40) / 40;
  const g = useMemo(
    () =>
      loft(120, 150, (u, a) => {
        const z = -3.2 * Math.pow(1 - u, 1.0) + 0.12 * smooth(clamp01((u - 0.96) / 0.04));
        const k = u;
        const r = lerp(1.15, h, Math.pow(smooth(k), 0.85));
        const fold = 1 + 0.13 * Math.pow(k, 2) * Math.cos(a * 9 + 0.6 * Math.sin(u * 8)) * (1 - 0.55 * smooth(clamp01((u - 0.9) / 0.1)));
        const ring = 1 + (0.05 + 0.03 * q) * Math.sin(u * 34 - q * 2) * (1 - k * 0.6);
        const n = fbm3(Math.cos(a) * 2, Math.sin(a) * 2, z * 1.6, 4);
        const rr = r * fold * ring * (0.94 + 0.12 * n);
        const c = mix(FLESH, FLESH2, 0.05 + n * 0.7 + 0.35 * (0.5 - 0.5 * Math.sin(u * 34 - q * 2)) + 0.25 * (1 - u));
        return { p: [Math.cos(a) * rr, Math.sin(a) * rr, z], c };
      }),
    [h, q],
  );
  return <mesh geometry={g} material={caveMat} />;
};

/* ============================ kayaks, fist, fish ============================ */
export const Kayak: React.FC<{ color?: string; paddle?: number | null; rest?: boolean }> = ({ color = "#ffc917", paddle = null, rest = false }) => {
  const g = useMemo(
    () =>
      loft(60, 40, (u, a) => {
        const z = (u - 0.5) * 3.1;
        const e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u - 0.5) * 2, 2.4)), 0.8);
        const s = Math.sin(a);
        const x = Math.cos(a) * 0.46 * e;
        const deck = 0.1 + 0.16 * Math.pow(Math.abs(u - 0.5) * 2, 3);
        const y = s > 0 ? deck + 0.05 * s * e : deck + 0.3 * s * Math.pow(e, 0.6);
        return { p: [x, y, z], c: new THREE.Color("#ffffff") };
      }),
    [],
  );
  return (
    <group>
      <mesh geometry={g} castShadow receiveShadow>
        <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={1} clearcoatRoughness={0.15} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.155, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.8, 1.1, 1]}>
        <torusGeometry args={[0.42, 0.05, 12, 40]} />
        <meshStandardMaterial color="#1c1c20" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.8, 1.1, 1]}>
        <circleGeometry args={[0.42, 32]} />
        <meshStandardMaterial color="#101014" roughness={0.9} />
      </mesh>
      {paddle !== null && (
        <group position={rest ? [0.3, 0.22, 0.75] : [0, 0.55, 0.45]} rotation={rest ? [0, 1.35, 0] : [0, 0.25 * Math.cos(paddle), 0.5 * Math.sin(paddle)]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.022, 0.022, 1.5, 12]} />
            <meshStandardMaterial color="#e8e8ea" roughness={0.4} />
          </mesh>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.86, 0, 0]} scale={[0.2, 0.09, 0.03]} geometry={ball}>
              <meshStandardMaterial color="#e2392b" roughness={0.4} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};

const gloveMat = new THREE.MeshPhysicalMaterial({ color: "#f4f1ea", roughness: 0.85, sheen: 1, sheenRoughness: 0.8 });
/** Pip's own fist on a rubbery arm, pointing -z */
export const Fist: React.FC<{ position: V3; roll?: number; s?: number }> = ({ position, roll = 0, s = 1 }) => (
  <group position={position} rotation={[0, 0, roll]} scale={s}>
    <mesh geometry={ball} material={gloveMat} scale={[0.17, 0.15, 0.15]} castShadow />
    {[-1.5, -0.5, 0.5, 1.5].map((i) => (
      <mesh key={i} geometry={ball} material={gloveMat} position={[i * 0.075, 0.03, -0.115]} scale={[0.046, 0.075, 0.06]} />
    ))}
    <mesh geometry={ball} material={gloveMat} position={[0.06, -0.085, -0.12]} rotation={[0, 0, 0.4]} scale={[0.1, 0.042, 0.05]} />
    <mesh position={[0, 0, 0.17]} rotation={[Math.PI / 2, 0, 0]} material={gloveMat}>
      <cylinderGeometry args={[0.1, 0.12, 0.09, 24]} />
    </mesh>
    <mesh position={[0, 0, 1.2]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.055, 0.055, 2, 16]} />
      <meshStandardMaterial color="#2b2026" roughness={0.55} />
    </mesh>
  </group>
);

const fishGeo = (() => {
  const g = loft(24, 16, (u, a) => {
    const body = Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.98)), 0.7);
    const h = u < 0.8 ? 0.11 * body : 0.11 * body + 0.13 * smooth((u - 0.8) / 0.2);
    const w = 0.055 * body;
    const s = Math.sin(a);
    return { p: [Math.cos(a) * w, s * h, (0.5 - u) * 0.62], c: s > 0.2 ? C("#2f6f9c") : C("#e6eff4") };
  });
  return g;
})();
const fishMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.45, clearcoat: 1, side: THREE.DoubleSide });
export const Sardine: React.FC<{ position: V3; rotation: V3; s?: number }> = ({ position, rotation, s = 1 }) => (
  <group position={position} rotation={rotation} scale={s}>
    <mesh geometry={fishGeo} material={fishMat} castShadow />
    {[-1, 1].map((sd) => (
      <group key={sd} position={[sd * 0.034, 0.025, 0.2]}>
        <mesh geometry={ball} scale={0.024}>
          <meshStandardMaterial color="#fff" roughness={0.2} />
        </mesh>
        <mesh geometry={ball} scale={0.014} position={[sd * 0.014, 0, 0.004]}>
          <meshStandardMaterial color="#000" roughness={0.1} />
        </mesh>
      </group>
    ))}
  </group>
);
