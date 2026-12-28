/* The mayfly. Stands on y = 0, faces +z, about 1 unit tall without the hat. No mouth (adult mayflies have none that works),
 * so everything she says is eyes, lids, wings, front legs and light. Pure function of its props. */
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { V3, clamp01, hash, lerp } from "../kit";

let haloTex: THREE.CanvasTexture | null = null;
/** a soft light around something. Ignores depth, so it never gets cut by whatever she is standing next to */
export const Halo: React.FC<{ at: V3; s: number; color: string; k: number }> = ({ at, s, color, k }) => {
  if (!haloTex) { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!; const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${(1 - i / 10) ** 2.4})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); haloTex = new THREE.CanvasTexture(c); }
  if (k <= 0.01) return null;
  return <sprite position={at} scale={[s, s, 1]} renderOrder={9}><spriteMaterial map={haloTex} color={color} opacity={Math.min(1, k)} transparent blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} /></sprite>;
};
const SP = new THREE.SphereGeometry(1, 40, 30);
const mint = "#a6f2d6";
const M = {
  body: new THREE.MeshPhysicalMaterial({ color: mint, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, sheen: 1, sheenColor: new THREE.Color("#ffffff"), sheenRoughness: 0.5, emissive: "#ffc860", emissiveIntensity: 0 }),
  band: new THREE.MeshPhysicalMaterial({ color: "#4fcab6", roughness: 0.4, clearcoat: 0.5, emissive: "#ffb23e", emissiveIntensity: 0 }),
  leg: new THREE.MeshPhysicalMaterial({ color: "#3aa79a", roughness: 0.5 }),
  white: new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04 }),
  iris: new THREE.MeshPhysicalMaterial({ color: "#1f6f86", roughness: 0.15, clearcoat: 1, emissive: "#0c4256", emissiveIntensity: 0.35 }),
  pupil: new THREE.MeshPhysicalMaterial({ color: "#071016", roughness: 0.08, clearcoat: 1 }),
  spec: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }),
  cheek: new THREE.MeshStandardMaterial({ color: "#ff8fa0", roughness: 0.7, transparent: true, opacity: 0.75, depthWrite: false }),
  hat: new THREE.MeshPhysicalMaterial({ color: "#ff3d7f", roughness: 0.45, clearcoat: 0.4 }),
  hat2: new THREE.MeshPhysicalMaterial({ color: "#ffe14f", roughness: 0.45 }),
  pom: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1 }),
};

/* ---------- wings: a real vein net drawn once ---------- */
let wingTex: { map: THREE.CanvasTexture; vein: THREE.CanvasTexture } | null = null;
const getTex = () => {
  if (wingTex) return wingTex;
  const mk = (vein: boolean) => {
    const c = document.createElement("canvas"); c.width = c.height = 512;
    const x = c.getContext("2d")!;
    if (!vein) { const g = x.createLinearGradient(256, 512, 200, 0); g.addColorStop(0, "rgba(255,240,210,0.7)"); g.addColorStop(0.35, "rgba(150,235,255,0.5)"); g.addColorStop(0.7, "rgba(200,170,255,0.5)"); g.addColorStop(1, "rgba(255,150,215,0.68)"); x.fillStyle = g; x.fillRect(0, 0, 512, 512); }
    else { x.fillStyle = "#000"; x.fillRect(0, 0, 512, 512); }
    x.strokeStyle = vein ? "#fff" : "rgba(38,120,150,0.95)"; x.lineCap = "round";
    const N = 11;
    const P = (i: number, k: number): [number, number] => { const a = lerp(-0.12, 1.08, i / (N - 1)); const r = 560 * k; const b = 0.1 * Math.sin(k * 3.1); return [330 - Math.sin(a + b) * r * 0.92, 512 - Math.cos(a + b) * r]; };
    for (let i = 0; i < N; i++) { x.lineWidth = i === 0 ? 9 : 4.5; x.beginPath(); for (let k = 0; k <= 1; k += 0.05) { const p = P(i, k); if (k === 0) x.moveTo(...p); else x.lineTo(...p); } x.stroke(); }
    x.lineWidth = 2.4;
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < 9; j++) { const k = 0.2 + j * 0.095 + 0.045 * hash(i * 3 + j); x.beginPath(); x.moveTo(...P(i, k)); x.lineTo(...P(i + 1, k + 0.02)); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = vein ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  wingTex = { map: mk(false), vein: mk(true) };
  return wingTex;
};
const wingGeo = (s: number, wide: number) => {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.bezierCurveTo(0.12, 0.35, 0.16, 0.8, 0.02, 1.06); sh.bezierCurveTo(-0.12, 1.16, -0.46 * wide, 1.0, -0.62 * wide, 0.74); sh.bezierCurveTo(-0.7 * wide, 0.5, -0.36 * wide, 0.16, 0, 0);
  const g = new THREE.ShapeGeometry(sh, 24);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); uv.setXY(i, 0.64 + x * 0.8, y * 0.86); p.setZ(i, 0.05 * Math.sin(y * 3) - 0.09 * x * x); p.setXY(i, x * s, y * s); }
  g.computeVertexNormals();
  return g;
};
const LASH = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }).map((_, i) => { const a = i / 6 - 1, x = 0.84 * a, y = -0.2 - 0.3 * (1 - a * a); return new THREE.Vector3(x * 0.131, y * 0.15, 0.13 * Math.sqrt(Math.max(0, 1 - x * x - y * y)) + 0.002); })), 24, 0.0075, 8, false);
const FORE = wingGeo(1.0, 1), HIND = wingGeo(0.5, 1.15);

const Tube: React.FC<{ pts: V3[]; r: number; m: THREE.Material; n?: number }> = ({ pts, r, m, n = 14 }) => {
  const key = pts.flat().map((x) => x.toFixed(4)).join();
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), n, r, 6, false), [key, r, n]);
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} material={m} castShadow />;
};

export const Hat: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <group scale={s}>
    <mesh material={M.hat} position={[0, 0.15, 0]} castShadow><coneGeometry args={[0.13, 0.32, 32]} /></mesh>
    {[0, 1, 2].map((i) => <mesh key={i} material={M.hat2} position={[0, 0.035 + i * 0.085, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.121 - i * 0.034, 0.013, 8, 32]} /></mesh>)}
    <mesh geometry={SP} material={M.pom} position={[0, 0.325, 0]} scale={0.045} castShadow />
  </group>
);

export type FlyPose = {
  head?: V3; // pitch (down +), yaw, roll
  look?: [number, number];
  blink?: number;
  smile?: number; // lower lids up
  worry?: number;
  wings?: number; // 0 folded together over the back .. 1 spread wide
  buzz?: number; // 0..1 beating
  crumple?: number; // 0..1 wings still damp and small (just hatched)
  armL?: V3; // where each front foot is, in her space
  armR?: V3;
  glow?: number;
  hat?: number; // 0..1
  hatTilt?: number;
  squash?: number;
  tail?: number; // extra tail lift
  kick?: number; // legs dangle (flying)
  wet?: number;
  sweep?: number; // wings tipped further back, out of the way of her face
  wide?: number; // 0..1 eyes stretched open
  blob?: number; // 0..1 frosting where a mouth would be
};
export const Fly: React.FC<{ t: number; at?: V3; rot?: V3; k?: number; p?: FlyPose; order?: number }> = ({ t, at = [0, 0, 0], rot = [0, 0, 0], k = 1, p = {} }) => {
  const { head = [0, 0, 0], look = [0, 0], blink = 0, smile = 0, worry = 0, wings = 0.35, buzz = 0, crumple = 0, glow = 0, hat = 1, squash = 1, kick = 0, wet = 0, wide = 0, blob = 0 } = p;
  const tex = getTex();
  const mats = useMemo(() => {
    const wing = (o: number) => new THREE.MeshPhysicalMaterial({ color: "#c3cede", map: tex.map, transparent: true, opacity: o, roughness: 0.5, metalness: 0, specularIntensity: 0.45, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 0.1, clearcoatRoughness: 0.5, side: THREE.DoubleSide, depthWrite: false, emissive: "#ffe2a0", emissiveMap: tex.vein, emissiveIntensity: 0.1 });
    return { body: M.body.clone(), band: M.band.clone(), wing: wing(0.95), ghost: wing(0.42) };
  }, [tex]);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  mats.body.emissiveIntensity = 0.55 * glow; mats.band.emissiveIntensity = 0.9 * glow;
  mats.wing.emissiveIntensity = 0.12 + 0.9 * glow; mats.ghost.emissiveIntensity = 0.1 + 0.6 * glow;
  const sway = Math.sin(t * 2.6), sway2 = Math.sin(t * 2.6 - 0.9);
  const up = p.tail ?? 0;
  // abdomen: seven beads curving back and up
  const seg = (i: number): V3 => { const u = i / 6; return [0.03 * sway * u * u, 0.33 - 0.1 * Math.sin(u * 2.2) + (0.24 + 0.3 * up + 0.03 * sway2) * u * u, -0.1 - 0.5 * u]; };
  const end = seg(6);
  const legs: V3[][] = [-1, 1].flatMap((s) => [0, 1].map((j): V3[] => {
    const z = j ? -0.1 : 0.04;
    const f: V3 = [lerp(s * (0.17 + 0.03 * j), s * 0.09, kick), lerp(0, 0.1 + 0.03 * Math.sin(t * 9 + j * 2 + s), kick), lerp(z + (j ? -0.1 : 0.08), z - 0.08, kick)];
    return [[s * 0.07, 0.34, z], [s * (0.2 - 0.05 * kick), lerp(0.24, 0.22, kick), lerp(z + (j ? -0.05 : 0.04), z, kick)], f];
  }));
  const arm = (s: number): V3 => (s < 0 ? p.armL : p.armR) ?? [s * 0.13, 0.27 + 0.01 * Math.sin(t * 3 + s), 0.24];
  const wingSet = (s: number) => {
    const n = buzz > 0.05 ? 5 : 1;
    return Array.from({ length: n }).map((_, i) => {
      const beat = n > 1 ? Math.sin((i / n) * Math.PI * 2 + t * 47) : 0;
      const a = lerp(0.1, 1.05, clamp01(wings)) + buzz * 0.5 * beat;
      const c = 1 - 0.55 * crumple;
      return (
        <group key={i} rotation={[-0.5 - 0.25 * wings - 0.55 * (p.sweep ?? 0), s * (0.5 - 0.3 * wings), 0]}>
          <group rotation={[0, 0, -s * a]}>
            <group rotation={[0, Math.PI / 2, 0]} scale={[c * (1 - 0.25 * crumple), c, 1 + 4 * crumple]}>
              <mesh geometry={FORE} material={n > 1 ? mats.ghost : mats.wing} position={[0.02, 0, 0]} renderOrder={3} />
              <mesh geometry={HIND} material={n > 1 ? mats.ghost : mats.wing} position={[-0.06, 0, 0]} rotation={[0, 0, 0.75]} renderOrder={2} />
            </group>
          </group>
        </group>
      );
    });
  };
  const sx = 1 / Math.sqrt(squash);
  return (
    <group position={at} rotation={rot} scale={k}>
      <group scale={[sx, squash, sx]}>
        {/* thorax + abdomen */}
        <mesh geometry={SP} material={mats.body} position={[0, 0.36, 0]} scale={[0.135, 0.15, 0.17]} castShadow />
        {Array.from({ length: 7 }).map((_, i) => <mesh key={i} geometry={SP} material={i % 2 ? mats.band : mats.body} position={seg(i)} scale={[0.105 - 0.009 * i, 0.1 - 0.009 * i, 0.08]} castShadow />)}
        {[-1, 0, 1].map((s) => <Tube key={s} r={0.0085} m={M.leg} pts={[end, [end[0] + s * 0.1, end[1] + 0.16 + 0.1 * up, end[2] - 0.22], [end[0] + s * 0.24 + 0.04 * sway2, end[1] + 0.42 + 0.2 * up + 0.03 * sway, end[2] - 0.44], [end[0] + s * 0.42 + 0.09 * sway2, end[1] + 0.6 + 0.3 * up + 0.05 * sway, end[2] - 0.78]]} />)}
        {legs.map((q, i) => <group key={i}><Tube pts={q} r={0.015} m={M.leg} /><mesh geometry={SP} material={M.leg} position={q[2]} scale={0.024} /></group>)}
        {[-1, 1].map((s) => { const h = arm(s); return <group key={s}><Tube pts={[[s * 0.08, 0.38, 0.1], [s * 0.2 * 0.6 + h[0] * 0.55, (0.38 + h[1]) / 2 - 0.05, 0.1 + 0.5 * (h[2] - 0.1)], h]} r={0.017} m={M.leg} /><mesh geometry={SP} material={mats.body} position={h} scale={0.036} castShadow /></group>; })}
        {/* wings */}
        <group position={[0, 0.46, -0.06]}>{[-1, 1].map((s) => <group key={s} position={[s * 0.045, 0, 0]}>{wingSet(s)}</group>)}</group>
        {/* head */}
        <group position={[0, 0.5, 0.06]} rotation={head}>
          <group position={[0, 0.17, 0.03]}>
            <mesh geometry={SP} material={mats.body} scale={[0.215, 0.195, 0.19]} castShadow />
            {[-1, 1].map((s) => (
              <group key={s} position={[s * 0.115, 0.025, 0.115]} rotation={[0, s * 0.42, 0]} scale={1 + 0.16 * wide}>
                <mesh geometry={SP} material={M.white} scale={[0.122, 0.14, 0.1]} castShadow />
                <group position={[look[0] * 0.03 - s * 0.012, look[1] * 0.032, 0.068 - 0.035 * clamp01(blink * 1.6 - 0.3)]}>
                  <mesh geometry={SP} material={M.iris} scale={[0.088, 0.101, 0.04]} />
                  <mesh geometry={SP} material={M.pupil} position={[0, 0.004, 0.012]} scale={[0.062, 0.074, 0.033]} />
                  <mesh geometry={SP} material={M.spec} position={[0.026, 0.036, 0.04]} scale={0.021} />
                  <mesh geometry={SP} material={M.spec} position={[-0.024, -0.03, 0.039]} scale={0.0095 + 0.007 * wet} />
                </group>
                <group rotation={[0, 0, -s * 0.3 * worry]} scale={[0.131, 0.15, 0.13]}><mesh material={mats.body} rotation={[lerp(-1.15 + 0.35 * worry, 1.62, Math.min(1, blink)), 0, 0]}><sphereGeometry args={[1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh></group>
                {blink > 0.8 && <mesh geometry={LASH} material={M.leg} />}
                {smile > 0.02 && <group scale={[0.129, 0.147, 0.115]}><mesh material={mats.body} rotation={[lerp(4.0, 3.2, smile), 0, 0]}><sphereGeometry args={[1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh></group>}
              </group>
            ))}
            {[-1, 1].map((s) => <mesh key={s} geometry={SP} material={M.cheek} position={[s * 0.118, -0.1, 0.135]} rotation={[0.35, s * 0.55, 0]} scale={[0.036, 0.022, 0.01]} />)}
            {[-1, 1].map((s) => <Tube key={s} r={0.008} m={M.leg} pts={[[s * 0.07, 0.17, 0.08], [s * 0.12, 0.26, 0.14], [s * (0.19 + 0.02 * sway), 0.3 + 0.02 * sway2, 0.2]]} n={8} />)}
            {blob > 0.01 && <group position={[0, -0.115, 0.165]} scale={blob}>{[[0, 0, 0, 0.055], [0.05, 0.012, -0.012, 0.038], [-0.048, 0.006, -0.01, 0.042], [0.01, 0.034, 0.012, 0.034], [-0.012, -0.03, 0, 0.034]].map((q, i) => <mesh key={i} geometry={SP} material={M.pom} position={[q[0], q[1], q[2]]} scale={q[3]} castShadow />)}</group>}
            {hat > 0.01 && <group position={[0.03, 0.165, -0.03]} rotation={[-0.12, 0, -0.2 + (p.hatTilt ?? 0)]} scale={hat}><Hat /></group>}
          </group>
        </group>
        {glow > 0.02 && <Halo at={[0, 0.45, -0.1]} s={2.6} color="#ffcf6a" k={0.24 * glow} />}
      </group>
    </group>
  );
};
