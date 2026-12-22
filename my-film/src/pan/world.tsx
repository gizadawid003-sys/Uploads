import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Sun } from "../core/rig";
import { foliageGeo } from "../hop/props";
import { V3, hash, lerp } from "../kit";
import { Puffs, RoomLight, flame } from "../kit/fx";

const std = (c: string, r = 0.6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const M = {
  unit: std("#2f7f86", 0.45), door: std("#38949b", 0.45), top: std("#f3e7d3", 0.25), steel: std("#cfd6de", 0.22, 1), black: std("#17181c", 0.35), iron: std("#2a2c33", 0.42, 0.7), floor: std("#d9a36a", 0.5),
  wood: std("#a86c3c", 0.6), red: std("#e8402f", 0.35), white: std("#fbf7ef", 0.5), oil: new THREE.MeshPhysicalMaterial({ color: "#f0a51c", roughness: 0.05, clearcoat: 1, emissive: "#d86a00", emissiveIntensity: 0.4 }),
};
const box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 40);
const rbox = (w: number, h: number, d: number, r = 0.03) => new RoundedBoxGeometry(w, h, d, 3, r);
const doorG = rbox(0.62, 0.66, 0.05), topG = rbox(4.4, 0.08, 0.95, 0.03), isleG = rbox(2.3, 0.08, 0.86, 0.03);
const wallTex = () => {
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = "#e9d9bd"; x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) for (let q = -1; q < 4; q++) { const k = hash(r * 7 + q * 3 + 5); x.fillStyle = `hsl(${40 + 6 * k},${62}%,${88 + 5 * k}%)`; x.beginPath(); x.roundRect(q * 128 + (r % 2) * 64 + 4, r * 64 + 4, 120, 56, 6); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2.2); t.colorSpace = THREE.SRGBColorSpace; return t;
};
export const ISLE = 0.5; // height of the hob they stand behind
/** the kitchen. `fire` 0..1 dims the daylight and warms everything up */
export const Kitchen: React.FC<{ t: number; fire: number; isle?: boolean; soot?: number }> = ({ t, fire, isle = true, soot = 0 }) => {
  const wm = useMemo(() => new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 0.35 }), []);
  wm.color.set("#ffffff").lerp(new THREE.Color("#6a5a50"), soot);
  return (
    <>
      <color attach="background" args={["#e7d3b0"]} />
      <RoomLight k={lerp(0.34, 0.17, fire)} />
      <hemisphereLight args={["#fff4e2", "#b07a4c", lerp(0.95, 0.36, fire)]} />
      <Sun target={[0, 0.6, 0]} dir={[0.55, 0.95, 0.9]} size={4.5} dist={14} color="#ffeccc" intensity={lerp(2.6, 1.25, fire)} />
      <mesh position={[0, 2.4, -2.5]} material={wm} receiveShadow><planeGeometry args={[12, 6.4]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={M.floor} receiveShadow><planeGeometry args={[14, 12]} /></mesh>
      {Array.from({ length: 13 }).map((_, i) => <mesh key={i} geometry={box} position={[-6 + i, 0.002, 0]} scale={[0.02, 0.004, 12]}><meshStandardMaterial color="#b37c46" /></mesh>)}
      {/* back run of units */}
      <mesh geometry={box} material={M.unit} position={[0, 0.42, -2.1]} scale={[5.6, 0.84, 0.75]} castShadow receiveShadow />
      {[-2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1].map((x) => <group key={x} position={[x, 0.45, -1.71]}><mesh geometry={doorG} material={M.door} castShadow /><mesh geometry={box} material={M.steel} position={[0, 0.24, 0.05]} scale={[0.26, 0.025, 0.025]} /></group>)}
      <mesh geometry={topG} material={M.top} position={[0, 0.88, -2.08]} scale={[1.3, 1, 1]} castShadow receiveShadow />
      {/* window over the sink, shelves, pots, plants */}
      <group position={[-1.35, 2.1, -2.46]}>
        <mesh geometry={box} material={M.white} scale={[1.42, 1.5, 0.08]} castShadow />
        <mesh position={[0, 0, 0.05]}><planeGeometry args={[1.24, 1.32]} /><meshBasicMaterial color="#8fd0ff" toneMapped={false} /></mesh>
        <mesh position={[0.1, -0.42, 0.055]}><planeGeometry args={[1.04, 0.48]} /><meshBasicMaterial color="#7cbf5a" toneMapped={false} /></mesh>
        <mesh geometry={box} material={M.white} position={[0, 0, 0.07]} scale={[0.05, 1.4, 0.04]} /><mesh geometry={box} material={M.white} position={[0, 0.1, 0.07]} scale={[1.3, 0.05, 0.04]} />
        {[-1, 1].map((s) => <group key={s} position={[s * 0.82, 0.02, 0.12]}>{[0, 1, 2, 3].map((i) => <mesh key={i} geometry={cyl} material={M.red} position={[(i - 1.5) * 0.085, 0, 0.02 * Math.sin(i * 2 + t)]} scale={[0.055, 1.62, 0.05]} castShadow />)}</group>)}
      </group>
      {[1.75, 2.45].map((y, r) => (
        <group key={y} position={[1.5, y, -2.32]}>
          <mesh geometry={box} material={M.wood} scale={[1.7, 0.06, 0.34]} castShadow receiveShadow />
          {[0, 1, 2, 3, 4].map((i) => <mesh key={i} geometry={cyl} material={[M.red, M.white, M.door, M.steel, M.top][(i + r * 2) % 5]} position={[-0.66 + i * 0.32, 0.03 + (0.11 + 0.05 * hash(i + r * 9)), 0]} scale={[0.09 + 0.03 * hash(i * 3 + r), 0.22 + 0.1 * hash(i + r * 9), 0.09 + 0.03 * hash(i * 3 + r)]} castShadow />)}
        </group>
      ))}
      {/* extractor hood */}
      <group position={[0, 3.35, -0.4]}><mesh material={M.steel} rotation={[0, Math.PI / 4, 0]} castShadow><cylinderGeometry args={[0.34, 0.95, 0.5, 4]} /></mesh><mesh geometry={box} material={M.steel} position={[0, 1.2, 0]} scale={[0.44, 2, 0.44]} /></group>
      {isle && <Isle />}
    </>
  );
};
export const Isle: React.FC = () => (
  <group>
    <mesh geometry={box} material={M.unit} position={[0, ISLE / 2 - 0.05, 0.1]} scale={[2.16, ISLE - 0.08, 0.72]} castShadow receiveShadow />
    {[-0.72, 0, 0.72].map((x) => <mesh key={x} geometry={box} material={M.door} position={[x, 0.22, 0.47]} scale={[0.66, 0.34, 0.03]} castShadow />)}
    <mesh geometry={isleG} material={M.top} position={[0, ISLE - 0.04, 0.1]} castShadow receiveShadow />
    <mesh geometry={box} material={M.black} position={[0, ISLE + 0.005, 0.12]} scale={[1.0, 0.02, 0.66]} receiveShadow />
  </group>
);
export const Knob: React.FC<{ at: V3; on: number; s?: number }> = ({ at, on, s = 1 }) => (
  <group position={at} scale={s}>
    <mesh geometry={cyl} material={M.steel} rotation={[Math.PI / 2, 0, 0]} scale={[0.062, 0.05, 0.062]} castShadow />
    <mesh geometry={box} material={M.red} position={[Math.sin(on * 2.2) * 0.03, Math.cos(on * 2.2) * 0.03, 0.03]} rotation={[0, 0, -on * 2.2]} scale={[0.016, 0.055, 0.016]} />
  </group>
);
const panWall = new THREE.LatheGeometry([[0, 0], [0.24, 0], [0.265, 0.02], [0.3, 0.14], [0.315, 0.145], [0.312, 0.13], [0.275, 0.02], [0.24, 0.014], [0, 0.014]].map(([x, y]) => new THREE.Vector2(x, y)), 56);
/** a frying pan; `ring` is how hot the hob under it glows */
export const Pan: React.FC<{ at: V3; rot?: V3; ring?: number; s?: number; handle?: number }> = ({ at, rot = [0, 0, 0], ring = 0, s = 1, handle = 0 }) => (
  <group position={at} rotation={rot} scale={s}>
    {ring > 0.01 && [0.12, 0.18, 0.24, 0.3].map((r) => <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]}><torusGeometry args={[r, 0.012, 6, 48]} /><meshBasicMaterial color={new THREE.Color(3 * ring, 0.5 * ring, 0.08 * ring)} toneMapped={false} /></mesh>)}
    <mesh geometry={panWall} material={M.iron} castShadow receiveShadow />
    <mesh material={M.oil} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.283, 48]} /></mesh>
    <group rotation={[0, handle, 0]}><mesh geometry={box} material={M.black} position={[0, 0.13, 0.52]} rotation={[-0.12, 0, 0]} scale={[0.075, 0.035, 0.46]} castShadow /></group>
  </group>
);
export const Lid: React.FC<{ at: V3; rot?: V3 }> = ({ at, rot = [0, 0, 0] }) => (
  <group position={at} rotation={rot}>
    <mesh castShadow receiveShadow material={M.steel}><sphereGeometry args={[0.52, 48, 12, 0, Math.PI * 2, 0, 0.66]} /></mesh>
    <mesh position={[0, 0.41, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.steel}><torusGeometry args={[0.319, 0.014, 8, 56]} /></mesh>
    <mesh geometry={cyl} material={M.black} position={[0, 0.56, 0]} scale={[0.055, 0.07, 0.055]} castShadow />
  </group>
);
export const Jug: React.FC<{ at: V3; rot?: V3; fill: number }> = ({ at, rot = [0, 0, 0], fill }) => (
  <group position={at} rotation={rot}>
    <mesh><cylinderGeometry args={[0.15, 0.125, 0.34, 32, 1, true]} /><meshPhysicalMaterial color="#d8f0ff" transparent opacity={0.35} roughness={0.04} clearcoat={1} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    {fill > 0.02 && <mesh position={[0, -0.16 + 0.13 * fill, 0]}><cylinderGeometry args={[0.137, 0.122, 0.26 * fill, 32]} /><meshPhysicalMaterial color="#3fb4ff" roughness={0.05} clearcoat={1} transparent opacity={0.85} /></mesh>}
    <mesh position={[0.19, 0, 0]}><torusGeometry args={[0.09, 0.018, 10, 24]} /><meshPhysicalMaterial color="#d8f0ff" transparent opacity={0.6} roughness={0.05} /></mesh>
  </group>
);
/** fire in a pan, light included */
export const PanFire: React.FC<{ t: number; at: V3; k: number; h?: number; lean?: [number, number]; seed?: number; light?: number }> = ({ t, at, k, h = 1.1, lean = [0, 0], seed = 0, light = 1 }) => {
  if (k < 0.03) return null;
  const l = [...flame(t, [at[0], at[1] + 0.07, at[2]], 0.35 * (0.6 + 0.4 * k), h * k, 22, seed), ...flame(t, at, 0.24, h * 0.6 * k, 10, seed + 40)].map((q) => { const up = Math.max(0, q.p[1] - at[1]) ** 1.3; return { ...q, p: [q.p[0] + lean[0] * up, q.p[1], q.p[2] + lean[1] * up] as V3 }; });
  return (
    <>
      <Puffs t={t} list={l} max={34} hot={0.95} smoke="#5a3a30" />
      <pointLight position={[at[0], at[1] + 0.55 * h, at[2] + 0.35]} color="#ffb066" intensity={4.6 * k * light * (0.85 + 0.1 * Math.sin(t * 23) + 0.08 * Math.sin(t * 37))} distance={7} decay={1.6} />
    </>
  );
};
const mug = (() => { const g = new THREE.CylinderGeometry(0.062, 0.054, 0.12, 14); return g; })();
/** seventeen hundred of them, spilling off the worktop and burying the kitchen */
export const Mugs: React.FC<{ a: number; n?: number; from: V3 }> = ({ a, n = 1700, from }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const m = useMemo(() => new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.7 }), []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color();
    const cols = ["#ffffff", "#ff6b4a", "#ffd23f", "#4fc3e8", "#f5efe2", "#7ccf6a"];
    for (let i = 0; i < n; i++) {
      const born = 0.75 * (i / n) ** 0.75;
      const u = a - born;
      const lay = Math.floor((i / n) ** 0.8 * 13);
      const end: V3 = [(hash(i * 3) - 0.5) * 3.9, 0.05 + lay * 0.125 + 0.05 * hash(i * 5), -1.35 + 2.0 * hash(i * 7) - lay * 0.035];
      if (u < 0) o.scale.setScalar(0);
      else {
        const k = Math.min(1, u / 0.42);
        const e = 1 - (1 - k) ** 2;
        o.position.set(lerp(from[0], end[0], e), lerp(from[1], end[1], e) + 1.1 * Math.sin(Math.PI * k) * (0.5 + hash(i)), lerp(from[2], end[2], e));
        o.rotation.set((1 - k) * 9 * hash(i) + 0.9 * (hash(i * 11) - 0.5), hash(i * 13) * 6, (1 - k) * 7 + 1.4 * (hash(i * 17) - 0.5));
        o.scale.setScalar(Math.min(1, u * 9) * 1.08);
      }
      o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); ref.current!.setColorAt(i, c.set(cols[i % 6]));
    }
    ref.current!.instanceMatrix.needsUpdate = true; ref.current!.instanceColor!.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[mug, m, n]} castShadow frustumCulled={false} />;
};
export const Mug: React.FC<{ at: V3; s?: number }> = ({ at, s = 1 }) => (
  <group position={at} scale={s}><mesh geometry={mug} castShadow><meshPhysicalMaterial color="#4fc3e8" roughness={0.25} clearcoat={0.8} /></mesh><mesh position={[0.075, 0, 0]}><torusGeometry args={[0.032, 0.011, 8, 18]} /><meshPhysicalMaterial color="#4fc3e8" roughness={0.25} clearcoat={0.8} /></mesh><mesh position={[0, 0.056, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.055, 20]} /><meshPhysicalMaterial color="#9fe0ff" roughness={0.05} clearcoat={1} /></mesh></group>
);
/** the front of the house: door on the right hand of the picture, two windows with whatever is behind them */
export const Front: React.FC<{ t: number; open: number; fire: number; blue?: number; }> = ({ t, open, fire, blue = 0 }) => {
  const glow = 0.75 + 0.2 * Math.sin(t * 17) * Math.sin(t * 11 + 1);
  return (
    <>
      <color attach="background" args={["#27315c"]} />
      <RoomLight k={0.1} />
      {[[-1.35, 0.9], [-3.1, 1.0], [1.35, 0.95], [3.1, 1.1], [-2.2, 1.15], [2.25, 1.2]].map(([x, s], i) => <mesh key={i} geometry={foliageGeo} position={[x, 0.22, -0.85 + 0.2 * (i % 2)]} scale={[0.5 * s, 0.42 * s, 0.36]} rotation={[0, i * 1.7, 0]} castShadow><meshStandardMaterial color={i % 2 ? "#3f8a45" : "#56a24d"} roughness={0.9} /></mesh>)}
      <hemisphereLight args={["#9fb0ff", "#4a4658", 0.8]} />
      <Sun target={[0, 0.6, 0]} dir={[-0.5, 0.9, 0.9]} size={4.5} dist={14} color="#b9c6ff" intensity={1.35} />
      {blue > 0 && <><pointLight position={[-3, 1.6, 2.6]} color="#4f82ff" intensity={13 * blue * Math.max(0, Math.sin(t * 9))} distance={10} /><pointLight position={[3, 1.6, 2.6]} color="#ff5a5a" intensity={9 * blue * Math.max(0, -Math.sin(t * 9))} distance={10} /></>}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 20]} /><meshStandardMaterial color="#4f8a4a" roughness={0.95} /></mesh>
      <mesh position={[0, 0.01, 1.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[1.3, 6]} /><meshStandardMaterial color="#c9b79a" roughness={0.9} /></mesh>
      {/* wall with a door hole */}
      {([[-2.2, 1.6, 3.2, 3.2], [2.2, 1.6, 3.2, 3.2], [0, 2.55, 1.2, 1.3]] as const).map(([x, y, w, h], i) => <mesh key={i} geometry={box} position={[x, y, -1.4]} scale={[w, h, 0.2]} receiveShadow castShadow><meshStandardMaterial color="#f1dcc0" roughness={0.9} /></mesh>)}
      <mesh position={[0, 3.75, -1.7]} rotation={[0.62, 0, 0]} geometry={box} scale={[8.4, 0.16, 2.4]} castShadow><meshStandardMaterial color="#9c4a38" roughness={0.85} /></mesh>
      <mesh position={[0, 0.95, -2.3]}><planeGeometry args={[1.4, 1.95]} /><meshBasicMaterial color={new THREE.Color(1.3 * glow * fire + 0.05, 0.32 * glow * fire + 0.03, 0.03 * fire + 0.03)} toneMapped={false} /></mesh>
      {fire > 0 && open > 0.1 && <Puffs t={t} max={40} list={[...flame(t, [-0.25, 0.1, -1.85], 0.75, 2.0, 20, 3), ...flame(t, [0.3, 0.1, -1.95], 0.7, 1.8, 20, 21)]} hot={0.95} />}
      {fire > 0 && <pointLight position={[0, 1.2, -0.6]} color="#ff8a30" intensity={13 * fire * open * glow} distance={7} />}
      <group position={[-0.6, 0.95, -1.34]} rotation={[0, -1.9 * open, 0]}>
        <mesh geometry={box} material={M.unit} position={[0.6, 0, 0]} scale={[1.2, 1.9, 0.08]} castShadow receiveShadow />
        {[0.3, 0.9].flatMap((x) => [-0.45, 0.35].map((y) => <mesh key={`${x}${y}`} geometry={box} material={M.door} position={[x, y, 0.045]} scale={[0.44, 0.62, 0.03]} />))}
        <mesh material={M.steel} position={[1.08, -0.02, 0.09]}><sphereGeometry args={[0.055, 16, 12]} /></mesh>
      </group>
      {[-2.15, 2.15].map((x, i) => (
        <group key={x} position={[x, 1.5, -1.28]}>
          <mesh geometry={box} material={M.white} scale={[1.3, 1.2, 0.08]} castShadow />
          <mesh position={[0, 0, 0.045]}><planeGeometry args={[1.12, 1.02]} /><meshBasicMaterial color={new THREE.Color(1.1 * glow * fire + 0.06, 0.28 * glow * fire + 0.07, 0.03 * fire + 0.08)} toneMapped={false} /></mesh>
          {fire > 0 && [0, 1, 2, 3].map((k) => <mesh key={k} position={[-0.4 + k * 0.27, -0.5 + 0.2 + 0.12 * Math.sin(t * 9 + k * 2 + i), 0.05]} scale={[0.17, 0.42 + 0.2 * Math.sin(t * 13 + k * 3 + i), 1]}><circleGeometry args={[1, 3, Math.PI / 2]} /><meshBasicMaterial color={new THREE.Color(1.9, 0.85, 0.08)} toneMapped={false} /></mesh>)}
          <mesh geometry={box} material={M.white} position={[0, 0, 0.06]} scale={[0.05, 1.08, 0.04]} /><mesh geometry={box} material={M.white} position={[0, 0, 0.06]} scale={[1.18, 0.05, 0.04]} />
        </group>
      ))}
    </>
  );
};
export const Phone: React.FC = () => (
  <group><mesh castShadow><boxGeometry args={[0.13, 0.25, 0.025]} /><meshStandardMaterial color="#16181d" roughness={0.3} /></mesh><mesh position={[0, 0, 0.014]}><planeGeometry args={[0.115, 0.23]} /><meshBasicMaterial color="#9fffb8" toneMapped={false} /></mesh></group>
);
