import * as THREE from "three";
import { Pigeon } from "../core/world";
import { V3 } from "../kit";
import { RoomLight } from "../kit/fx";
import { BALL, BOX, CYL, std } from "../kit/room";
const M = { wall: std("#7d6bd0", 0.5), wall2: std("#8f7de0", 0.45), trim: std("#ffd27a", 0.25, 0.9), floor: std("#3a3560", 0.5), ceil: std("#f2edff", 0.7), felt: std("#5c5a6b", 0.95), steel: std("#c9d0da", 0.25, 1) };
export const CW = 3.3, CH = 2.75, CD = 2.5;
/** a lift stuck between floors with five fruit in it */
export const Cabin: React.FC<{ red?: number; children?: React.ReactNode }> = ({ red = 0, children }) => (
  <>
    <color attach="background" args={["#2a2550"]} />
    <RoomLight k={0.28} />
    <hemisphereLight args={[new THREE.Color("#fff6ea").lerp(new THREE.Color("#ffb0a0"), red), "#6a5a9a", 0.85]} />
    <directionalLight position={[1.4, 3.4, 5]} intensity={2.0} color="#fff1dc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3} shadow-normalBias={0.04} />
    <pointLight position={[0, 2.35, 0.2]} intensity={4.5} distance={5} color="#ffe9c4" />
    <mesh geometry={BOX} material={M.wall} position={[0, CH / 2, -CD / 2]} scale={[CW, CH, 0.08]} receiveShadow />
    {[-1.2, -0.4, 0.4, 1.2].map((x) => <mesh key={x} geometry={BOX} material={M.wall2} position={[x, 1.72, -CD / 2 + 0.05]} scale={[0.7, 1.5, 0.04]} receiveShadow />)}
    {[-1.2, -0.4, 0.4, 1.2].map((x) => <mesh key={`l${x}`} geometry={BOX} material={M.wall2} position={[x, 0.45, -CD / 2 + 0.05]} scale={[0.7, 0.66, 0.04]} receiveShadow />)}
    <mesh geometry={CYL} material={M.trim} position={[0, 0.89, -CD / 2 + 0.13]} rotation={[0, 0, Math.PI / 2]} scale={[0.03, CW, 0.03]} castShadow />
    {[-1, 1].map((s) => <group key={s}><mesh geometry={BOX} material={M.wall} position={[s * CW / 2, CH / 2, 0]} scale={[0.08, CH, CD]} receiveShadow /><mesh geometry={CYL} material={M.trim} position={[s * (CW / 2 - 0.1), 0.89, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.03, CD, 0.03]} /></group>)}
    <mesh geometry={BOX} material={M.floor} position={[0, -0.04, 0.8]} scale={[CW + 3, 0.08, CD + 3]} receiveShadow />
    <mesh geometry={BOX} material={M.ceil} position={[0, CH + 0.03, 0]} scale={[CW, 0.06, CD]} />
    {[-0.8, 0.8].map((x) => <mesh key={x} geometry={BOX} position={[x, CH - 0.02, 0]} scale={[0.9, 0.03, 0.9]}><meshBasicMaterial color="#fff6dc" toneMapped={false} /></mesh>)}
    <group position={[CW / 2 - 0.06, 1.35, 0.35]} rotation={[0, -Math.PI / 2, 0]}><mesh geometry={BOX} material={M.steel} scale={[0.32, 0.7, 0.04]} />{Array.from({ length: 8 }).map((_, i) => <mesh key={i} geometry={BALL} position={[(i % 2 ? 1 : -1) * 0.07, 0.24 - Math.floor(i / 2) * 0.15, 0.03]} scale={[0.045, 0.045, 0.02]}><meshBasicMaterial color={i === 5 ? "#ffd23f" : "#f4f4f4"} toneMapped={false} /></mesh>)}</group>
    {children}
  </>
);
/** the hat. do not think about the hat. `alive` 0 = flat, 1 = standing up and flapping */
export const PigeonHat: React.FC<{ t: number; alive?: number }> = ({ t, alive = 0 }) => (
  <group position={[-0.02, 0.44, 0.02]} rotation={[-0.06, 0, 0.07 * (1 - alive)]}>
    <mesh geometry={CYL} material={M.felt} position={[0, 0.0, 0]} scale={[0.46, 0.025, 0.44]} castShadow />
    <mesh geometry={CYL} position={[0, 0.03, 0]} scale={[0.29, 0.05, 0.28]}><meshStandardMaterial color="#e2483a" roughness={0.6} /></mesh>
    <group scale={[1, 0.62 + 0.38 * alive, 1]} position={[0, 0.02, 0]}>
      <Pigeon position={[0.02, -0.02, 0]} heading={-Math.PI / 2 + 0.5 * (1 - alive)} flap={t * 30} wingsOut={alive > 0.5 ? 0.9 : 0} headTilt={0.9 * (1 - alive)} peck={2.4 * (1 - alive)} s={2.1} />
    </group>
    {alive < 0.5 && [[-0.3, 0.05, 0.22, 0.7], [0.27, 0.04, 0.25, -0.6], [0.34, 0.05, -0.02, -1.2]].map(([x, y, z, r], i) => <mesh key={i} geometry={BALL} material={M.felt} position={[x, y, z]} rotation={[0, r, 0.2]} scale={[0.035, 0.008, 0.12]} />)}
  </group>
);
export const Swag: React.FC<{ at: V3 }> = ({ at }) => <group position={at}><mesh geometry={BALL} scale={[0.16, 0.17, 0.14]} castShadow><meshStandardMaterial color="#d9b98a" roughness={0.9} /></mesh></group>;
export const Mask: React.FC = () => <mesh position={[0, 0.12, 0]} scale={[1.02, 1, 1.02]}><cylinderGeometry args={[0.49, 0.49, 0.12, 40, 1, true, -1.2, 2.4]} /><meshStandardMaterial color="#17151f" roughness={0.8} side={THREE.DoubleSide} transparent opacity={0} /></mesh>;
