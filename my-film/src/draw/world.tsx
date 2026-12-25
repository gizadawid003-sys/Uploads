/* The studio with the long roll of paper, and the country on the other side of it. */
import { useMemo } from "react";
import * as THREE from "three";
import { V3, hash, lerp } from "../kit";
import { RoomLight } from "../kit/fx";
import { BOX, CYL, std } from "../kit/room";
import { Sun as Key } from "../core/rig";
import { Blob, Stroke, lump, wax, zig } from "./crayon";
import { Crayon } from "./things";

type X = CanvasRenderingContext2D;
/** one crayon line made of thousands of little specks */
const chalk = (x: X, pts: [number, number][], col: string, w: number, seed = 1) => {
  x.fillStyle = col; let n = seed * 977;
  for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], L = Math.hypot(c - a, d - b), k = Math.ceil(L / 1.6); for (let j = 0; j < k; j++) { const u = j / k; for (let q = 0; q < Math.ceil(w * 0.55); q++) { n++; const r = w * (hash(n) - 0.5), s = w * (hash(n + 0.5) - 0.5); if (hash(n * 1.7) < 0.3) continue; x.globalAlpha = 0.35 + 0.5 * hash(n * 2.3); const z = 1 + 1.8 * hash(n * 3.1); x.fillRect(lerp(a, c, u) + r, lerp(b, d, u) + s, z, z); } } }
  x.globalAlpha = 1;
};
const ring = (cx: number, cy: number, rx: number, ry: number, n = 26, a0 = 0, a1 = 6.5): [number, number][] => Array.from({ length: n + 1 }).map((_, i) => { const a = lerp(a0, a1, i / n); return [cx + rx * Math.cos(a) * (1 + 0.05 * Math.sin(a * 3)), cy + ry * Math.sin(a) * (1 + 0.06 * Math.cos(a * 2))]; });
const tex = (w: number, h: number, f: (x: X) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export const PZ = -1.2, PW = 2.9; // the paper hangs here
const PX = 420; // texture pixels per metre
/** the roll: down the wall, round the corner, out along the floor, curled at the end */
const paperG = (() => {
  const c = new THREE.CatmullRomCurve3([[3.4, PZ - 0.02], [2.4, PZ], [1.2, PZ], [0.42, PZ + 0.01], [0.13, PZ + 0.1], [0.022, PZ + 0.36], [0.02, -0.5], [0.02, 0.2], [0.02, 0.8], [0.02, 1.3], [0.04, 1.55], [0.12, 1.72], [0.24, 1.7]].map(([y, z]) => new THREE.Vector3(0, y, z)), false, "centripetal");
  const L = c.getLength(), N = 150, g = new THREE.PlaneGeometry(PW, L, 2, N), p = g.attributes.position as THREE.BufferAttribute;
  for (let j = 0; j <= N; j++) { const q = c.getPointAt(j / N); for (let i = 0; i <= 2; i++) p.setXYZ(j * 3 + i, (i / 2 - 0.5) * PW, q.y, q.z); }
  g.computeVertexNormals(); return { g, L };
})();
const paperTex = () => tex(Math.round(PW * PX), Math.round(paperG.L * PX), (x) => {
  const W = PW * PX, H = paperG.L * PX; x.fillStyle = "#fdf4e2"; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 5200; i++) { x.fillStyle = hash(i) > 0.5 ? "rgba(190,165,120,.13)" : "rgba(255,255,255,.35)"; x.fillRect(hash(i * 3) * W, hash(i * 7) * H, 2 + 9 * hash(i * 5), 1.4); }
  const m = (px: number, py: number): [number, number] => [(px + PW / 2) * PX, (3.4 - py) * PX]; // wall metres to pixels
  const P = (q: [number, number][], ox: number, oy: number, s: number) => q.map(([a, b]) => m(ox + a * s, oy + b * s));
  // earlier attempts, all bad
  chalk(x, Array.from({ length: 70 }).map((_, i) => m(-1.12 + 0.0034 * i * Math.cos(i * 0.5), 2.05 + 0.0034 * i * Math.sin(i * 0.5))), "#e8483c", 10, 2);
  chalk(x, ring(...m(1.12, 2.1), 60, 52), "#2fa45a", 10, 3); chalk(x, P([[0, 0], [0.02, -0.45], [-0.14, -0.8]], 1.12, 1.97, 0.45), "#2fa45a", 10, 4); chalk(x, P([[0.02, -0.45], [0.2, -0.75]], 1.12, 1.97, 0.45), "#2fa45a", 10, 5); chalk(x, P([[-0.35, -0.1], [0.4, -0.22]], 1.12, 1.97, 0.45), "#2fa45a", 10, 6);
  chalk(x, P([0, 2, 4, 1, 3, 0].map((k) => [Math.sin(k * 1.2566), Math.cos(k * 1.2566)] as [number, number]), -1.08, 1.12, 0.17), "#ff9a1f", 10, 7);
  chalk(x, ring(...m(1.1, 0.92), 70, 36), "#8a5cf0", 10, 8); chalk(x, P([[0.16, 0], [0.32, 0.13], [0.3, -0.12], [0.16, 0]], 1.1, 0.92, 1), "#8a5cf0", 10, 9);
  chalk(x, P([[0, -0.2], [-0.24, 0.06], [-0.12, 0.2], [0, 0.08], [0.13, 0.21], [0.24, 0.05], [0, -0.2]], -0.98, 2.62, 0.7), "#ff5f8a", 11, 10);
  for (let i = 0; i < 9; i++) chalk(x, P([[0, 0], [0.16, 0.1 * (hash(i) - 0.5)]], -1.3 + 2.45 * hash(i * 3), 0.25 - 1.7 * hash(i * 7), 1), ["#3f9dff", "#e8483c", "#2fa45a", "#ff9a1f"][i % 4], 9, 20 + i);
});
const wallM = std("#2f9c95", 0.95), wallD = std("#2a8d87", 0.95), trim = std("#fff3e0", 0.6), floorM = std("#d9a066", 0.5), plankM = std("#b57b45", 0.7), rod = std("#8a5a34", 0.7), tin = std("#e9edf5", 0.35, 0.5);
const Jar: React.FC<{ at: V3; s?: number }> = ({ at, s = 1 }) => <group position={at} scale={s}><mesh geometry={CYL} material={tin} position={[0, 0.2, 0]} scale={[0.19, 0.4, 0.19]} castShadow receiveShadow />{["#ff4b3e", "#ffcf1f", "#2fae5c", "#8a5cf0", "#ff9a1f", "#3f9dff"].map((c, i) => { const a = i * 1.047; return <Crayon key={i} tip={[0.09 * Math.cos(a), 0.86 + 0.08 * hash(i), 0.09 * Math.sin(a)]} dir={[-0.16 * Math.cos(a), -1, -0.16 * Math.sin(a)]} len={0.8} r={0.048} color={c} />; })}</group>;
export const Studio: React.FC<{ t: number; warm?: number; dim?: number; jars?: boolean; jarSpin?: number; children?: React.ReactNode }> = ({ warm = 0, dim = 1, jars = true, children }) => {
  const paper = useMemo(() => new THREE.MeshStandardMaterial({ map: paperTex(), roughness: 0.96, side: THREE.DoubleSide }), []);
  const kc = new THREE.Color("#fff0d8").lerp(new THREE.Color("#ffc23d"), warm);
  return (
    <>
      <color attach="background" args={["#2f9c95"]} />
      <RoomLight k={0.3 * dim} />
      <hemisphereLight args={["#fff6e6", "#d79a6a", 0.72 * dim]} />
      <Key target={[0, 0.8, 0]} dir={[-0.55, 1.15, 1.0]} size={3.6} dist={13} color={`#${kc.getHexString()}`} intensity={(1.75 + 0.5 * warm) * dim} />
      <mesh position={[0, 2, PZ - 0.12]} material={wallM} receiveShadow><planeGeometry args={[12, 6]} /></mesh>
      {Array.from({ length: 12 }).map((_, i) => <mesh key={i} geometry={BOX} material={wallD} position={[-3.3 + i * 0.6, 2, PZ - 0.116]} scale={[0.3, 6, 0.006]} />)}
      <mesh geometry={BOX} material={trim} position={[0, 0.11, PZ - 0.09]} scale={[12, 0.22, 0.05]} receiveShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={floorM} receiveShadow><planeGeometry args={[14, 14]} /></mesh>
      {Array.from({ length: 21 }).map((_, i) => <mesh key={i} geometry={BOX} material={plankM} position={[-4 + i * 0.4, 0.002, 0]} scale={[0.012, 0.004, 14]} />)}
      <mesh geometry={paperG.g} material={paper} receiveShadow castShadow />
      <mesh geometry={CYL} material={rod} position={[0, 3.42, PZ + 0.04]} rotation={[0, 0, Math.PI / 2]} scale={[0.07, 3.3, 0.07]} castShadow />
      {jars && <><Jar at={[-1.72, 0, -0.75]} /><Jar at={[1.72, 0, -0.7]} s={1.1} /></>}
      {children}
    </>
  );
};

/* ---------------- inside the drawing ---------------- */
const GRASS = wax("#63cc45", { dir: 0.35, scale: 0.42, gap: 0.7 }), GRASS2 = wax("#3fb067", { dir: 0.9, scale: 0.35, gap: 0.7 }), WOODW = wax("#a8632e", { dir: 1.5 }), LEAFW = wax("#39b54a", { dir: 0.6, scale: 0.7 }), CLW = wax("#ffffff", { dir: 0.3, gap: 0.2, paper: "#cfe2ff", scale: 0.6 }), PET = ["#ff5f8a", "#ff9a1f", "#8a5cf0", "#ff4b3e"].map((c) => wax(c, { dir: 0.7 })), YOLK = wax("#ffcf1f"), STEM = wax("#2f9e45", { dir: 1.5 }), TUF = wax("#2f9e45", { dir: 0.2, gap: 0.3 });
const hillG = lump(9, 1.3, 2.6, 2, 0.012, 3.2, 6), hill2 = lump(5, 1.5, 1.6, 3, 0.05, 2.2, 5), treeG = lump(0.52, 0.56, 0.4, 2, 0.1), petG = lump(0.1, 0.16, 0.05, 1, 0.08), yolkG = lump(0.1, 0.1, 0.07, 2, 0.06), cl = [lump(0.42, 0.3, 0.2, 1, 0.08), lump(0.34, 0.26, 0.2, 4, 0.08), lump(0.3, 0.22, 0.18, 6, 0.08)];
const skyTex = () => tex(1600, 1400, (x) => {
  x.fillStyle = "#fdf5e4"; x.fillRect(0, 0, 1600, 1400);
  for (let r = 0; r < 5; r++) chalk(x, Array.from({ length: 90 }).map((_, i) => [i * 18.2, 40 + r * 62 + (i % 2 ? 46 : -46) + 30 * (hash(i + r * 90) - 0.5)] as [number, number]), ["#58b4ff", "#7cc8ff", "#4aa4f5"][r % 3], 26, 40 + r);
  for (let i = 0; i < 6; i++) { const a = 140 + i * 260, b = 560 + 150 * hash(i * 3); chalk(x, [[a, b], [a + 28, b - 26], [a + 56, b], [a + 86, b - 28], [a + 112, b + 4]], "#1d1a33", 8, 60 + i); }
});
const wrap = (x: number, w: number) => ((((x + w / 2) % w) + w) % w) - w / 2;
export const Country: React.FC<{ t: number; d: number; fd: number; children?: React.ReactNode }> = ({ t, d, fd, children }) => {
  const sky = useMemo(() => skyTex(), []);
  return (
    <>
      <color attach="background" args={["#fdf5e4"]} />
      <RoomLight k={0.34} />
      <hemisphereLight args={["#ffffff", "#b9e6a0", 0.85]} />
      <Key target={[0, 0.8, 0]} dir={[-0.5, 1.2, 1.0]} size={3.8} dist={13} color="#ffeec2" intensity={1.8} />
      <mesh position={[0, 3.9, -7.5]}><planeGeometry args={[12, 10.5]} /><meshBasicMaterial map={sky} toneMapped={false} /></mesh>
      {[-4, 4].map((x, i) => <Blob key={i} g={hill2} m={GRASS2} position={[wrap(x - d * 0.18, 16), -0.55, -4.6]} o={0.03} />)}
      <Blob g={hillG} m={GRASS} position={[0, -1.3, 0]} o={0.02} />
      {[[-2.4, 2.75, -5, 1], [1.7, 3.2, -5.4, 1.15], [4.4, 2.6, -5, 0.9]].map(([x, y, z, s], i) => <group key={i} position={[wrap(x - d * 0.12, 9), y + 0.05 * Math.sin(t * 1.4 + i), z]} scale={s}>{cl.map((g, j) => <Blob key={j} g={g} m={CLW} position={[[-0.38, 0, 0], [0.06, 0.14, 0.05], [0.42, -0.02, 0]][j] as V3} o={0.022} c="#3a86e0" />)}</group>)}
      {[fd - 3.1, fd + 2.7, fd - 5.4].map((x, i) => { const X = wrap(x - d, 9.4), s = 0.85 + 0.2 * hash(i); return Math.abs(X) > 3.6 ? null : <group key={`t${i}`} position={[X, 0, -2.4 - 0.2 * i]} scale={s} rotation={[0, 0, 0.05 * Math.sin(t * 2 + i)]}><Stroke pts={[[0, -0.1, 0], [0.05, 0.5, 0], [-0.02, 1.05, 0]]} r={0.08} m={WOODW} o={0.016} n={10} /><Blob g={treeG} m={LEAFW} position={[0, 1.5, 0]} o={0.02} /><Stroke pts={zig(0.5, 0.5, 0.36, 14, i, 1.1)} r={0.014} m={TUF} n={70} cap={false} /></group>; })}
      {Array.from({ length: 9 }).map((_, i) => { const X = wrap(i * 0.95 - d + 0.3 * hash(i), 8.5), front = i % 3 === 0, z = front ? 1.25 : -0.95 - 0.5 * hash(i * 3), h = front ? 0.12 : 0.5 + 0.3 * hash(i * 5); return Math.abs(X) > 2.6 ? null : <group key={`f${i}`} position={[X, 0, z]} rotation={[0, 0, 0.09 * Math.sin(t * 3 + i)]} scale={front ? 0.55 : 0.85}><Stroke pts={[[0, -0.05, 0], [0.04, h * 0.5, 0], [0, h, 0]]} r={0.018} m={STEM} o={0.009} n={8} />{Array.from({ length: 6 }).map((_, j) => <group key={j} position={[0, h, 0]} rotation={[0, 0, j * 1.047]}><Blob g={petG} m={PET[i % 4]} position={[0, 0.17, 0]} o={0.011} /></group>)}<Blob g={yolkG} m={YOLK} position={[0, h, 0.04]} o={0.011} /></group>; })}
      {Array.from({ length: 22 }).map((_, i) => { const X = wrap(i * 0.39 - d, 8.58), z = 1.1 - 2.1 * hash(i * 7); return Math.abs(X) > 2.2 ? null : <Stroke key={`g${i}`} pts={[[0, 0, 0], [0.03, 0.12, 0], [0.06, 0.01, 0], [0.1, 0.15, 0], [0.13, 0.0, 0]].map((q) => [q[0] + X, q[1], z] as V3)} r={0.009} m={TUF} n={20} cap={false} />; })}
      {children}
    </>
  );
};
