/* Pip for this story: same body maths as kit/actor, with the extra acting from ./Pip and a matrix to find any point on him in the world. */
import * as THREE from "three";
import { Pip, PipPose, defaultPose } from "./Pip";
import { BODY_Y, S, blinkAt } from "../kit/actor";
import type { V3 } from "../kit";

export type PDef = { at: V3; spin: number; lift?: number; scale?: number; pose?: Partial<PipPose>; blinks?: boolean; face?: React.ReactNode; held?: React.ReactNode; heldR?: React.ReactNode };
const full = (t: number, a: PDef) => {
  const p: PipPose = { ...defaultPose, squash: 1 + 0.012 * Math.sin(t * 3.1), phase: t * 40, ...a.pose, spin: a.spin, blink: a.blinks ? Math.max(a.pose?.blink ?? 0, blinkAt(t)) : a.pose?.blink ?? 0 };
  const run = p.run ?? 0;
  if (run > 0) p.squash *= 1 - 0.07 * run * Math.max(0, -Math.cos(2 * (p.stride ?? 0)));
  const hop = run * 0.07 * (0.5 + 0.5 * Math.cos(2 * (p.stride ?? 0)));
  return { p, y: BODY_Y * p.squash * (1 - 0.2 * (p.tuck ?? 0)) + hop + (a.lift ?? 0) };
};
/** a point in Pip's body space (his grip targets, his nose) in world space */
export const onPip = (t: number, a: PDef, q: V3): V3 => {
  const { p, y } = full(t, a);
  const k = a.scale ?? 1;
  const w = new THREE.Vector3(q[0] / Math.sqrt(p.squash), q[1] * p.squash, q[2] / Math.sqrt(p.squash)).applyEuler(new THREE.Euler(p.pitch ?? 0, p.spin, p.tilt)).multiplyScalar(S);
  return [a.at[0] + k * w.x, a.at[1] + k * (y + w.y), a.at[2] + k * w.z];
};
/** the other way round: where a world point sits in his body space, so his hands can go to it */
export const toBody = (t: number, a: PDef, w: V3): V3 => {
  const { p, y } = full(t, a);
  const k = (a.scale ?? 1) * S;
  const v = new THREE.Vector3((w[0] - a.at[0]) / k, (w[1] - a.at[1]) / k - y / S, (w[2] - a.at[2]) / k).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(p.pitch ?? 0, p.spin, p.tilt)).invert());
  return [v.x * Math.sqrt(p.squash), v.y / p.squash, v.z * Math.sqrt(p.squash)];
};
export const PipActor: React.FC<{ t: number; a: PDef }> = ({ t, a }) => {
  const { p, y } = full(t, a);
  return (
    <group position={a.at} scale={a.scale ?? 1}>
      <Pip pose={p} position={[0, y, 0]} scale={S} face={a.face} held={a.held} heldR={a.heldR} />
    </group>
  );
};
