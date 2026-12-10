import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Toon, outlineMaterial } from "./materials";

// Pip: an original character. A living tangerine with rubber-hose limbs,
// white cartoon gloves, big red sneakers and a leaf on top.
export type PipPose = {
  squash: number; // 1 = normal, <1 squashed, >1 stretched
  armsUp: number; // 0 = by sides, 1 = straight up
  wave: number; // 0..1 how much the right arm waves
  wavePhase: number; // radians, drives the wave
  tuck: number; // 0 = legs straight, 1 = legs tucked
  mouth: number; // 0 = smile, 1 = wide open
  blink: number; // 0 open, 1 closed
  lookX: number; // -1..1
  lookY: number; // -1..1
  tilt: number; // body roll (radians)
  spin: number; // body yaw (radians)
};

export const defaultPose: PipPose = {
  squash: 1,
  armsUp: 0,
  wave: 0,
  wavePhase: 0,
  tuck: 0,
  mouth: 0.2,
  blink: 0,
  lookX: 0,
  lookY: 0,
  tilt: 0,
  spin: 0,
};

const ORANGE = "#ff8a1f";
const LIMB = "#2a1a2e";

const Outlined: React.FC<{
  geometry: THREE.BufferGeometry;
  color: string;
  thickness?: number;
  position?: [number, number, number];
  scale?: [number, number, number];
  rotation?: [number, number, number];
}> = ({ geometry, color, thickness = 1.06, position, scale, rotation }) => (
  <group position={position} scale={scale} rotation={rotation}>
    <mesh geometry={geometry} castShadow>
      <Toon color={color} />
    </mesh>
    <mesh geometry={geometry} scale={thickness} material={outlineMaterial} />
  </group>
);

const sphere = new THREE.SphereGeometry(1, 32, 24);
const lowSphere = new THREE.SphereGeometry(1, 16, 12);

const Limb: React.FC<{ from: THREE.Vector3; mid: THREE.Vector3; to: THREE.Vector3; radius: number }> = ({
  from,
  mid,
  to,
  radius,
}) => {
  const geo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
    return new THREE.TubeGeometry(curve, 16, radius, 8, false);
  }, [from, mid, to, radius]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} castShadow>
      <Toon color={LIMB} />
    </mesh>
  );
};

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const Pip: React.FC<{ pose: PipPose; position?: [number, number, number]; scale?: number }> = ({
  pose,
  position = [0, 0, 0],
  scale = 1,
}) => {
  const p = pose;
  const sx = 1 / Math.sqrt(p.squash);
  const sy = p.squash;

  // Arms: shoulder -> hand, hands raise with armsUp, right one can wave.
  const arms = [-1, 1].map((side) => {
    const isRight = side === 1;
    const up = p.armsUp;
    const waveAmt = isRight ? p.wave : 0;
    const waveSwing = Math.sin(p.wavePhase) * 0.18 * waveAmt;
    const hx = side * lerp(0.78, 0.62, up) + side * waveSwing;
    const hy = lerp(-0.42, 0.78, Math.max(up, waveAmt * 0.95));
    const hz = lerp(0.12, 0.05, up);
    const shoulder = v(side * 0.44, -0.02, 0);
    const hand = v(hx, hy, hz);
    const mid = v(side * lerp(0.74, 0.62, up), lerp(-0.08, 0.32, Math.max(up, waveAmt)), 0.08);
    return { side, shoulder, mid, hand };
  });

  const legs = [-1, 1].map((side) => {
    const t = p.tuck;
    const hip = v(side * 0.2, -0.4, 0);
    const foot = v(side * lerp(0.24, 0.28, t), lerp(-0.86, -0.62, t), lerp(0.04, 0.22, t));
    const mid = v(side * lerp(0.24, 0.34, t), lerp(-0.64, -0.5, t), lerp(0.0, 0.08, t));
    return { side, hip, mid, foot };
  });

  const eyeOpen = Math.max(0.08, 1 - p.blink);

  return (
    <group position={position} scale={scale} rotation={[0, p.spin, p.tilt]}>
      {/* squash & stretch around the feet */}
      <group scale={[sx, sy, sx]}>
        {/* Body */}
        <Outlined geometry={sphere} color={ORANGE} scale={[0.5, 0.47, 0.48]} thickness={1.045} />
        {/* Peel dimples (subtle darker dots) */}
        {[
          [-0.28, 0.25, 0.36],
          [0.31, 0.2, 0.35],
          [-0.36, -0.12, 0.33],
          [0.22, -0.3, 0.38],
          [0.05, 0.38, 0.3],
        ].map((d, i) => (
          <mesh key={i} position={d as [number, number, number]} scale={0.018} geometry={lowSphere}>
            <meshBasicMaterial color="#e06a10" />
          </mesh>
        ))}
        {/* Stem + leaf */}
        <mesh position={[0, 0.5, 0]} scale={[0.035, 0.08, 0.035]}>
          <cylinderGeometry args={[1, 1.3, 1, 8]} />
          <Toon color="#6b3d1f" />
        </mesh>
        <group position={[0.12, 0.56, 0]} rotation={[0.2, 0, -0.5]}>
          <Outlined geometry={sphere} color="#4cc95a" scale={[0.16, 0.035, 0.08]} thickness={1.12} />
        </group>

        {/* Eyes: big, slightly popped out, cartoon style */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.15, 0.13, 0.38]}>
            <group scale={[1, eyeOpen, 1]}>
              <Outlined geometry={sphere} color="#ffffff" scale={[0.15, 0.18, 0.12]} thickness={1.08} />
              <mesh position={[p.lookX * 0.045, p.lookY * 0.05, 0.11]} scale={[0.065, 0.075, 0.04]} geometry={sphere}>
                <meshBasicMaterial color="#140a18" />
              </mesh>
              <mesh position={[p.lookX * 0.045 + 0.025, p.lookY * 0.05 + 0.03, 0.145]} scale={0.02} geometry={lowSphere}>
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          </group>
        ))}

        {/* Cheeks */}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.3, -0.05, 0.38]} rotation={[0, side * 0.6, 0]} scale={[0.07, 0.04, 0.01]} geometry={lowSphere}>
            <meshBasicMaterial color="#ff5d6c" transparent opacity={0.8} />
          </mesh>
        ))}

        {/* Mouth: half disc that opens wider, with a tongue */}
        <group position={[0, -0.12, 0.468]} rotation={[-0.25, 0, 0]}>
          <mesh scale={[0.13, lerp(0.05, 0.14, p.mouth), 1]}>
            <circleGeometry args={[1, 24, Math.PI, Math.PI]} />
            <meshBasicMaterial color="#2a0d1c" side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, lerp(-0.03, -0.09, p.mouth), 0.003]} scale={[0.07, lerp(0.015, 0.045, p.mouth), 1]}>
            <circleGeometry args={[1, 16]} />
            <meshBasicMaterial color="#ff6f91" side={THREE.DoubleSide} />
          </mesh>
        </group>

        {/* Arms + gloves */}
        {arms.map((a) => (
          <group key={a.side}>
            <Limb from={a.shoulder} mid={a.mid} to={a.hand} radius={0.035} />
            <Outlined
              geometry={sphere}
              color="#ffffff"
              position={[a.hand.x, a.hand.y, a.hand.z]}
              scale={[0.1, 0.11, 0.09]}
              thickness={1.12}
            />
          </group>
        ))}

        {/* Legs + sneakers */}
        {legs.map((l) => (
          <group key={l.side}>
            <Limb from={l.hip} mid={l.mid} to={l.foot} radius={0.04} />
            <group position={[l.foot.x, l.foot.y - 0.04, l.foot.z + 0.07]}>
              <Outlined geometry={sphere} color="#e8283c" scale={[0.12, 0.08, 0.18]} thickness={1.1} />
              <mesh position={[0, -0.05, 0]} scale={[0.125, 0.03, 0.185]} geometry={sphere}>
                <Toon color="#ffffff" />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
};
