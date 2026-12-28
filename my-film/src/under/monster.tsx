/* What lives under the bed: two enormous soft hands, two big eyes, one blanket. An original creature. */
import { useMemo } from "react";
import * as THREE from "three";
import { V3, clamp01, lerp, lerpV, smooth } from "../kit";
import { BALL } from "../kit/room";
import { Cap, Fur } from "./fur";

const pad = new THREE.MeshPhysicalMaterial({ color: "#ffb48f", roughness: 0.6, sheen: 1, sheenColor: new THREE.Color("#ffd9c4"), sheenRoughness: 0.5 });
const nail = new THREE.MeshPhysicalMaterial({ color: "#efe6d2", roughness: 0.35, clearcoat: 0.6 });
const white = new THREE.MeshPhysicalMaterial({ color: "#fffdf4", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, emissive: "#fff3c8", emissiveIntensity: 0 });
const irisM = new THREE.MeshStandardMaterial({ color: "#f2a51c", roughness: 0.3, emissive: "#ff9a1c", emissiveIntensity: 0.1 });
const pupM = new THREE.MeshStandardMaterial({ color: "#0b0710", roughness: 0.15 });
const spec = new THREE.MeshBasicMaterial({ color: "#ffffff" });
const mouthM = new THREE.MeshStandardMaterial({ color: "#3a1030", roughness: 0.7 });
const horn = new THREE.MeshPhysicalMaterial({ color: "#f3e3c3", roughness: 0.5, clearcoat: 0.4 });
const hornGeo = new THREE.ConeGeometry(1, 1, 20, 4);

export type HandPose = {
  /** middle of the palm, world */
  at: V3;
  /** the way the fingers point */
  up: V3;
  /** the way the palm faces */
  face: V3;
  /** 0 open .. 1 fist, one number or one per finger (index, middle, ring) */
  curl: number | [number, number, number];
  thumb?: number;
  spread?: number;
  flip?: boolean;
  s?: number;
  /** where the arm comes from, and which way it bows on the way */
  elbow: V3;
  bow?: V3;
};
const FX = [0.105, 0, -0.105];
const LEN = [0.105, 0.085, 0.066];
/** forward kinematics: returns capsules and pads in world space */
export const handAt = (p: HandPose) => {
  const s = p.s ?? 1, m = p.flip ? -1 : 1;
  const Y = new THREE.Vector3(...p.up).normalize();
  const Z = new THREE.Vector3(...p.face); Z.addScaledVector(Y, -Z.dot(Y)).normalize();
  const X = new THREE.Vector3().crossVectors(Y, Z);
  const M = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(new THREE.Vector3(...p.at));
  const W = (v: THREE.Vector3): V3 => { const q = v.clone().multiplyScalar(s); q.applyMatrix4(M); return [q.x, q.y, q.z]; };
  const caps: Cap[] = [], pads: { p: V3; r: V3; q: THREE.Quaternion }[] = [], nails: { p: V3; q: THREE.Quaternion; r: number }[] = [];
  const Q = new THREE.Quaternion().setFromRotationMatrix(M);
  const zW: V3 = [Z.x, Z.y, Z.z];
  // palm: two fat lobes
  caps.push({ a: W(new THREE.Vector3(0.062 * m, -0.05, 0)), b: W(new THREE.Vector3(0.075 * m, 0.09, 0)), ra: 0.088 * s, rb: 0.076 * s, n: 800, len: 0.046, seed: 11, bald: zW, baldAt: 0.45 });
  caps.push({ a: W(new THREE.Vector3(-0.062 * m, -0.05, 0)), b: W(new THREE.Vector3(-0.075 * m, 0.09, 0)), ra: 0.088 * s, rb: 0.076 * s, n: 800, len: 0.046, seed: 23, bald: zW, baldAt: 0.45 });
  pads.push({ p: W(new THREE.Vector3(0, 0.0, 0.052)), r: [0.112 * s, 0.1 * s, 0.05 * s], q: Q });
  const cu = Array.isArray(p.curl) ? p.curl : [p.curl, p.curl, p.curl];
  const chain = (base: THREE.Vector3, dir: THREE.Vector3, bend: THREE.Vector3, lens: number[], r0: number, c: number, seed: number, maxA: number) => {
    const at = base.clone(), d = dir.clone().normalize(), f = bend.clone().normalize(); // f = palm side of this finger
    const axis = new THREE.Vector3().crossVectors(d, f).normalize();
    lens.forEach((l, i) => {
      const a = c * maxA * (i === 0 ? 0.8 : 1);
      d.applyAxisAngle(axis, a); f.applyAxisAngle(axis, a);
      const to = at.clone().addScaledVector(d, l);
      const ra = r0 * (1 - 0.1 * i), rb = r0 * (1 - 0.1 * (i + 1)) * (i === lens.length - 1 ? 1.04 : 1);
      const fw = f.clone().transformDirection(M), dw = d.clone().transformDirection(M);
      caps.push({ a: W(at), b: W(to), ra: ra * s, rb: rb * s, n: i === lens.length - 1 ? 430 : 330, seed: seed + i * 7, bald: [fw.x, fw.y, fw.z], baldAt: 0.5, len: 0.03 });
      const qf = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(dw, fw), dw, fw));
      pads.push({ p: W(at.clone().lerp(to, i === lens.length - 1 ? 0.75 : 0.5).addScaledVector(f, ra * 0.62)), r: [ra * 0.72 * s, l * 0.42 * s, ra * 0.5 * s], q: qf });
      if (i === lens.length - 1) nails.push({ p: W(to.clone().addScaledVector(d, rb * 0.8).addScaledVector(f, -rb * 0.35)), q: qf, r: rb * s });
      at.copy(to);
    });
  };
  const sp = p.spread ?? 0.3;
  FX.forEach((x, i) => chain(new THREE.Vector3(x * m, 0.115 + (i === 1 ? 0.025 : 0), 0.0), new THREE.Vector3((x / 0.105) * m * sp * 0.5, 1, 0.04), new THREE.Vector3(0, 0, 1), LEN.map((l) => l * (i === 1 ? 1.1 : 1)), 0.056, cu[i], 40 + i * 31, 1.32));
  const th = p.thumb ?? cu[0];
  chain(new THREE.Vector3(0.12 * m, -0.045, 0.02), new THREE.Vector3(0.95 * m, 0.55, 0.25), new THREE.Vector3(-0.45 * m, 0.1, 1), [0.095, 0.08], 0.058, th, 170, 1.05);
  // arm: wrist to elbow along a bow
  const wr = W(new THREE.Vector3(0, -0.1, -0.01)), el = p.elbow, bow = p.bow ?? [0, 0, 0];
  const c1: V3 = [wr[0] - Y.x * 0.24 * s, wr[1] - Y.y * 0.24 * s, wr[2] - Y.z * 0.24 * s];
  const c2: V3 = [lerp(wr[0], el[0], 0.7) + bow[0], lerp(wr[1], el[1], 0.7) + bow[1], lerp(wr[2], el[2], 0.7) + bow[2]];
  const bez = (u: number): V3 => { const a = lerpV(wr, c1, u), b = lerpV(c1, c2, u), c = lerpV(c2, el, u); return lerpV(lerpV(a, b, u), lerpV(b, c, u), u); };
  const N = 7;
  for (let i = N - 1; i >= 0; i--) { const u0 = (i + 1) / N, u1 = i / N, r = (u: number) => (0.076 + 0.045 * smooth(u)) * s; caps.push({ a: bez(u0), b: bez(u1), ra: r(u0), rb: r(u1), n: 520, seed: 300 + i * 13, len: 0.062 }); }
  return { caps, pads, nails };
};
export const DARK = { color: "#33265c", tip: "#8a8fe0" }, LIT = { color: "#7d4fc9", tip: "#cfaaff" };
export const Hand: React.FC<{ t: number; p: HandPose; len?: number; lit?: boolean }> = ({ t, p, len, lit = false }) => {
  const h = handAt(p);
  return (
    <>
      <Fur t={t} caps={h.caps} len={len} {...(lit ? LIT : DARK)} lay={lit ? 1.35 : 0.95} w={lit ? 0.0085 : 0.008} k={lit ? 0.8 : 1} />
      {h.pads.map((x, i) => <mesh key={i} geometry={BALL} material={pad} position={x.p} scale={x.r} quaternion={x.q} castShadow receiveShadow />)}
      {h.nails.map((x, i) => <mesh key={i} geometry={BALL} material={nail} position={x.p} scale={[x.r * 0.5, x.r * 0.62, x.r * 0.3]} quaternion={x.q} />)}
    </>
  );
};

export type FaceProps = { t: number; at: V3; spin?: number; tilt?: number; look?: [number, number]; blink?: number; wide?: number; smile?: number; shy?: number; glow?: number; s?: number; shawl?: number; body?: boolean; dark?: boolean };
/** the head, seen under the bed. body=false draws only the eyes (it is dark in there) */
export const Beast: React.FC<FaceProps> = ({ t, at, spin = 0, tilt = 0, look = [0, 0], blink = 0, wide = 1, smile = 0.4, shy = 0, glow = 0, s = 1, shawl = 0, body = true, dark = false }) => {
  const caps: Cap[] = useMemo(() => [
    { a: [0, 0, 0], b: [0, 0.001, 0], ra: 0.25, rb: 0.25, n: 4600, seed: 900, sc: [1.32, 0.98, 1], bald: [0, 0, 1], baldAt: 2 },
    { a: [0, -0.12, -0.22], b: [0, -0.121, -0.22], ra: 0.27, rb: 0.27, n: 2200, seed: 950, sc: [1.75, 0.75, 1.2] },
    ...[-1, 1].map((q): Cap => ({ a: [q * 0.29, 0.13, -0.02], b: [q * 0.38, 0.17, -0.03], ra: 0.055, rb: 0.035, n: 260, seed: 970 + q })),
  ], []);
  const lid = clamp01(blink);
  const eyes = useMemo(() => [-1, 1].map((q) => ({ p: [q * 0.118, 0.05, 0.24] as V3, r: q < 0 ? 0.125 : 0.114 })), []);
  const eyeM = useMemo(() => white.clone(), []);
  const iris = useMemo(() => irisM.clone(), []);
  eyeM.emissiveIntensity = glow; iris.emissiveIntensity = 0.1 + glow * 1.2;
  return (
    <group position={at} rotation={[0, spin, tilt]} scale={s}>
      {body && <Fur t={t} caps={caps} len={dark ? 0.07 : 0.05} w={dark ? 0.009 : 0.0085} lay={0} sag={0.6} avoid={eyes} {...(dark ? { color: "#0d0918", tip: "#3a3368" } : LIT)} />}
      {[-1, 1].map((q) => {
        const r = q < 0 ? 0.105 : 0.094;
        return (
          <group key={q} position={[q * 0.115, 0.05, 0.2]} rotation={[0, q * 0.12, 0]}>
            <mesh geometry={BALL} material={eyeM} scale={[r, r * lerp(0.9, 1.06, wide), r * 0.82]} castShadow />
            <group position={[r * 0.42 * look[0], r * 0.42 * look[1], r * 0.62]}>
              <mesh geometry={BALL} material={iris} scale={[r * 0.64, r * 0.68, r * 0.26]} />
              <mesh geometry={BALL} material={pupM} position={[0, 0, r * 0.1]} scale={[r * 0.47, r * 0.51, r * 0.2]} />
              {lid < 0.55 && <mesh geometry={BALL} material={spec} position={[r * 0.18, r * 0.24, r * 0.27]} scale={r * 0.15} />}
              {lid < 0.55 && <mesh geometry={BALL} material={spec} position={[-r * 0.16, -r * 0.18, r * 0.27]} scale={r * 0.07} />}
            </group>
            <mesh material={dark ? lidD : lidM} rotation={[-0.12, 0, 0]} scale={[r * 1.05, r * 1.12, r * lerp(0.89, 1.04, smooth(clamp01((lid - 0.3) / 0.4)))]}><sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, lerp(lerp(0.75, 0.3, clamp01(wide - 0.5)), 2.75, lid)]} /></mesh>
            {Math.max(shy, smile * 0.6) > 0.02 && <mesh material={dark ? lidD : lidM} rotation={[0.1, 0, 0]} scale={[r * 1.045, r * 1.11, r * 0.875]}><sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, Math.PI - lerp(0.4, 1.25, Math.max(shy, smile * 0.6)), lerp(0.4, 1.25, Math.max(shy, smile * 0.6))]} /></mesh>}
          </group>
        );
      })}
      {body && !dark && (
        <>
          <mesh geometry={BALL} material={pad} position={[0, -0.035, 0.262]} scale={[0.036, 0.026, 0.026]} />
          <mesh position={[0, -0.088 + 0.02 * smile, 0.268]} rotation={[-0.25, 0, Math.PI]} material={mouthM}><torusGeometry args={[0.052, 0.0085, 10, 28, Math.PI * lerp(0.5, 0.95, smile)]} /></mesh>
          {[-1, 1].map((q) => <mesh key={q} geometry={hornGeo} material={horn} position={[q * 0.15, 0.27, 0.02]} rotation={[0.1, 0, -q * 0.35]} scale={[0.036, 0.1, 0.036]} castShadow />)}
          {[-1, 1].map((q) => <mesh key={q} geometry={BALL} material={blush} position={[q * 0.2, -0.045, 0.2]} rotation={[0, q * 0.7, 0]} scale={[0.045, 0.028, 0.02]} />)}
        </>
      )}
      {shawl > 0 && <Shawl k={shawl} />}
    </group>
  );
};
const lidD = new THREE.MeshStandardMaterial({ color: "#1a1430", roughness: 0.8, side: THREE.DoubleSide });
const lidM = new THREE.MeshStandardMaterial({ color: "#6b42b0", roughness: 0.8, side: THREE.DoubleSide });
const blush = new THREE.MeshStandardMaterial({ color: "#ff7d9a", roughness: 0.8, transparent: true, opacity: 0.55, depthWrite: false });

export const starTex = () => {
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const x = c.getContext("2d")!; x.fillStyle = "#ffd76a"; x.fillRect(0, 0, 512, 512);
  const star = (cx: number, cy: number, r: number, f: string) => { x.fillStyle = f; x.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; x.lineTo(cx + q * Math.cos(a), cy + q * Math.sin(a)); } x.fill(); };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) star(64 + i * 128 + (j % 2 ? 0 : 40), 64 + j * 128, 30, (i + j) % 2 ? "#ffffff" : "#ff8f5a");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
};
let small: THREE.MeshStandardMaterial | null = null;
export const smallCloth = () => (small ??= new THREE.MeshStandardMaterial({ map: starTex(), roughness: 0.95, side: THREE.DoubleSide }));
/** his little blanket, worn over the head like a shawl */
const Shawl: React.FC<{ k: number }> = ({ k }) => {
  const geo = useMemo(() => {
    // a hood: closed at the back, open round the face, spreading over the shoulders
    const g = new THREE.SphereGeometry(1, 72, 34, 0, Math.PI * 2, 0, Math.PI * 0.62);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), rim = smooth(clamp01((z + 0.1) / 0.45)), low = smooth(clamp01((-y - 0.1) / 0.5));
      const f = 1 + 0.03 * Math.sin(a * 13) * rim + 0.05 * rim + 0.24 * low;
      p.setXYZ(i, x * f, Math.max(-0.72, y * (1 + 0.03 * rim)), z + 0.03 * Math.sin(a * 7 + 1) * rim - 0.12 * low);
    }
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 1.6);
    g.computeVertexNormals(); return g;
  }, []);
  const m = smallCloth();
  return <mesh geometry={geo} material={m} position={[0, 0.02 + 0.4 * (1 - k), -0.03]} scale={[0.4, 0.345, 0.4]} castShadow receiveShadow />;
};
