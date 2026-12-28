/* A little hatchback you can see into. Forward is +z, wheels on y = 0, about 3.5 m long. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { V3, lerp } from ".";

const rb = (w: number, h: number, l: number, r = 0.08) => new RoundedBoxGeometry(w, h, l, 5, r);
const G = {
  hood: rb(1.62, 0.42, 1.12, 0.16), boot: rb(1.62, 0.54, 0.6, 0.16), door: rb(0.09, 0.56, 1.72, 0.04), floor: rb(1.56, 0.1, 2.0, 0.03), roof: rb(1.36, 0.075, 1.3, 0.035),
  bump: rb(1.66, 0.2, 0.2, 0.09), sill: rb(0.12, 0.13, 2.0, 0.05), seat: rb(0.58, 0.18, 0.55, 0.08), back: rb(0.56, 0.62, 0.16, 0.08), head: rb(0.3, 0.18, 0.12, 0.05), dash: rb(1.44, 0.26, 0.34, 0.1),
  handle: rb(0.035, 0.05, 0.2, 0.015), mirror: rb(0.14, 0.12, 0.1, 0.045), plate: rb(0.5, 0.12, 0.03, 0.01), brow: rb(0.3, 0.03, 0.06, 0.01),
};
const tyre = new THREE.TorusGeometry(0.245, 0.095, 14, 32);
const hub = new THREE.CylinderGeometry(0.2, 0.2, 0.13, 20);
const wheelG = new THREE.TorusGeometry(0.17, 0.022, 10, 28);
const sph = new THREE.SphereGeometry(1, 24, 16);
const box = new THREE.BoxGeometry(1, 1, 1);
const paint = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.28, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.75 });
const paints = new Map<string, THREE.Material>();
const pm = (c: string) => { if (!paints.has(c)) paints.set(c, paint(c)); return paints.get(c)!; };
const trim = new THREE.MeshStandardMaterial({ color: "#24272e", roughness: 0.6 });
const rubber = new THREE.MeshStandardMaterial({ color: "#15161a", roughness: 0.85 });
const chrome = new THREE.MeshStandardMaterial({ color: "#d5dbe2", metalness: 1, roughness: 0.18 });
const cloth = new THREE.MeshStandardMaterial({ color: "#c9b08a", roughness: 0.9 });
const lampM = new THREE.MeshPhysicalMaterial({ color: "#fff7df", emissive: "#ffe9ae", emissiveIntensity: 1.4, roughness: 0.1, clearcoat: 1 });
const tail = new THREE.MeshPhysicalMaterial({ color: "#c3121b", emissive: "#ff1a1a", emissiveIntensity: 0.8, roughness: 0.2, clearcoat: 1 });
export const autoGlass = new THREE.MeshPhysicalMaterial({ color: "#cfeaff", transparent: true, opacity: 0.17, roughness: 0.02, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2 });

const quad = (a: V3, b: V3, c: V3, d: V3) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  g.computeVertexNormals();
  return g;
};
const WS = quad([-0.72, 0.84, 0.82], [0.72, 0.84, 0.82], [0.62, 1.5, 0.42], [-0.62, 1.5, 0.42]);
const RS = quad([0.72, 0.88, -0.98], [-0.72, 0.88, -0.98], [-0.62, 1.5, -0.78], [0.62, 1.5, -0.78]);
const Bar: React.FC<{ a: V3; b: V3; r: number; m: THREE.Material }> = ({ a, b, r, m }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  return <mesh geometry={box} material={m} castShadow position={A.clone().add(B).multiplyScalar(0.5)} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())} scale={[r, d.length(), r * 1.5]} />;
};
export const Wheel: React.FC<{ at: V3; roll: number; steer?: number }> = ({ at, roll, steer = 0 }) => (
  <group position={at} rotation={[0, steer, 0]}>
    <group rotation={[roll, 0, 0]}>
      <mesh geometry={tyre} material={rubber} rotation={[0, Math.PI / 2, 0]} castShadow />
      <mesh geometry={hub} material={chrome} rotation={[0, 0, Math.PI / 2]} />
      {[0, 1, 2, 3, 4].map((i) => <mesh key={i} geometry={box} material={trim} position={[Math.sign(at[0]) * 0.066, 0.12 * Math.cos(i * 1.2566), 0.12 * Math.sin(i * 1.2566)]} scale={[0.012, 0.05, 0.05]} />)}
    </group>
  </group>
);
/** the door on its own, so a story can carry it away */
export const Door: React.FC<{ side: number; color: string; window?: number }> = ({ side, color, window: w = 1 }) => (
  <group>
    <mesh geometry={G.door} material={pm(color)} castShadow receiveShadow />
    <mesh geometry={rb(0.05, 0.4, 1.4, 0.03)} material={cloth} position={[-side * 0.055, 0, 0]} />
    <mesh geometry={G.handle} material={chrome} position={[side * 0.06, 0.14, -0.6]} />
    <mesh geometry={G.handle} material={chrome} position={[-side * 0.095, 0.1, 0.42]} />
    <mesh geometry={G.mirror} material={pm(color)} position={[side * 0.12, 0.33, 0.72]} castShadow />
    {w > 0.03 && <mesh geometry={quad([0, 0.26, 0.76], [0, 0.26, -0.8], [-side * 0.1 * w, 0.26 + 0.62 * w, -0.8 + 0.12 * w], [-side * 0.1 * w, 0.26 + 0.62 * w, 0.76 - 0.36 * w])} material={autoGlass} />}
  </group>
);
export const Auto: React.FC<{ color?: string; roll?: number; steer?: number; win?: [number, number]; door?: [number | null, number | null]; lamps?: number; roof?: boolean; wheelTurn?: number; screen?: boolean; children?: React.ReactNode }> = ({ color = "#e8332a", roll = 0, steer = 0, win = [1, 1], door = [0, 0], lamps = 1, roof = true, wheelTurn = 0, screen = true, children }) => {
  const c = pm(color);
  lampM.emissiveIntensity = 1.4 * lamps;
  return (
    <group>
      <mesh geometry={G.floor} material={trim} position={[0, 0.3, 0]} castShadow receiveShadow />
      <mesh geometry={G.hood} material={c} position={[0, 0.63, 1.28]} castShadow receiveShadow />
      <mesh geometry={G.boot} material={c} position={[0, 0.63, -1.24]} castShadow receiveShadow />
      <mesh geometry={G.bump} material={trim} position={[0, 0.42, 1.84]} castShadow />
      <mesh geometry={G.bump} material={trim} position={[0, 0.42, -1.55]} castShadow />
      <mesh geometry={G.plate} material={cloth} position={[0, 0.46, 1.95]} />
      {[-0.32, -0.16, 0, 0.16, 0.32].map((x) => <mesh key={x} geometry={box} material={trim} position={[x, 0.62, 1.835]} scale={[0.1, 0.12, 0.03]} />)}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={G.sill} material={trim} position={[s * 0.76, 0.33, 0]} castShadow />
          <mesh geometry={sph} material={lampM} position={[s * 0.6, 0.67, 1.79]} scale={[0.14, 0.13, 0.08]} />
          <mesh geometry={sph} material={tail} position={[s * 0.64, 0.68, -1.53]} scale={[0.1, 0.12, 0.04]} />
          <Wheel at={[s * 0.76, 0.34, 1.18]} roll={roll} steer={steer} />
          <Wheel at={[s * 0.76, 0.34, -1.12]} roll={roll} />
          <Bar a={[s * 0.745, 0.82, 0.86]} b={[s * 0.64, 1.52, 0.42]} r={0.05} m={c} />
          <Bar a={[s * 0.745, 0.86, -1.0]} b={[s * 0.64, 1.52, -0.8]} r={0.07} m={c} />
          <group position={[s * 0.45 * (1 - 0.0), 0, 0]}>
            <mesh geometry={G.seat} material={cloth} position={[-s * 0.06, 0.44, -0.42]} castShadow receiveShadow />
            <mesh geometry={G.back} material={cloth} position={[-s * 0.06, 0.74, -0.74]} rotation={[-0.14, 0, 0]} castShadow receiveShadow />
            <mesh geometry={G.head} material={cloth} position={[-s * 0.06, 1.12, -0.81]} rotation={[-0.14, 0, 0]} castShadow />
          </group>
          {door[s < 0 ? 0 : 1] !== null && (
            <group position={[s * 0.78, 0.62, 0.84]} rotation={[0, -s * (door[s < 0 ? 0 : 1] ?? 0), 0]}>
              <group position={[0, 0, -0.86]}><Door side={s} color={color} window={win[s < 0 ? 0 : 1]} /></group>
            </group>
          )}
        </group>
      ))}
      <mesh geometry={G.dash} material={trim} position={[0, 0.76, 0.74]} castShadow />
      <group position={[0.4, 0.86, 0.5]} rotation={[-0.45, 0, 0]}>
        <mesh geometry={wheelG} material={rubber} rotation={[0, 0, wheelTurn]} />
        <mesh geometry={box} material={rubber} rotation={[0, 0, wheelTurn]} scale={[0.32, 0.03, 0.02]} />
        <mesh geometry={sph} material={rubber} scale={[0.05, 0.05, 0.025]} />
      </group>
      {roof && <mesh geometry={G.roof} material={c} position={[0, 1.53, -0.18]} castShadow />}
      {screen && <mesh geometry={WS} material={autoGlass} />}
      <mesh geometry={RS} material={autoGlass} />
      {children}
    </group>
  );
};
/** a passenger's feet go here: left seat, right seat (driver) */
export const SEAT = (s: number): V3 => [s * 0.38, lerp(0.36, 0.36, 0), -0.18];
