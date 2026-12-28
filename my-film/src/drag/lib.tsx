/* small helpers shared by the shots (same as src/list/sceneA.tsx) */
import React, { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { V3, clamp01, lerp, smooth } from "../kit";
import { wobble } from "../kit/motion";
import { G4, mixG } from "../tall/pip";
export const PI = Math.PI, TAU = PI * 2;
type K1 = [number, number];
export const kf = (t: number, ...k: K1[]) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) return lerp(k[i - 1][1], k[i][1], smooth((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return k[k.length - 1][1]; };
export const on = (t: number, a: number, d: number) => smooth((t - a) / d);
export const curve = (t: number, K: number[][]): number[] => {
  const n = K.length; let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], h = b[0] - a[0], u = clamp01((t - a[0]) / h), m = (j: number, c: number) => { const p = K[Math.max(0, j - 1)], q = K[Math.min(n - 1, j + 1)]; return (q[c] - p[c]) / (q[0] - p[0]); };
  const u2 = u * u, u3 = u2 * u; return a.slice(1).map((_, c) => (2 * u3 - 3 * u2 + 1) * a[c + 1] + (u3 - 2 * u2 + u) * h * m(i, c + 1) + (-2 * u3 + 3 * u2) * b[c + 1] + (u3 - u2) * h * m(i + 1, c + 1));
};
export const v3 = (t: number, ...K: [number, V3][]): V3 => { const q = curve(t, K.map(([a, p]) => [a, ...p])); return [q[0], q[1], q[2]]; };
export const g3 = (t: number, K: [number, G4 | V3][]): G4 => { if (t <= K[0][0]) return [K[0][1][0], K[0][1][1], K[0][1][2], 1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mixG(K[i - 1][1], K[i][1], smooth((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); const q = K[K.length - 1][1]; return [q[0], q[1], q[2], 1]; };
export const g4 = (p: V3, w = 1): G4 => [p[0], p[1], p[2], w];
export const hand = (t: number, size = 0.006, rough = 0): V3 => [size * (wobble(t, 1.1, 1) + rough * wobble(t, 11, 2)), size * (wobble(t, 1.3, 3) + rough * wobble(t, 13, 4)), 0];
/** c = camera x y z, look x y z, fov, roll */
export type Shot = { c: number[]; sh?: V3; near?: number; ex?: number; bloom?: number; body: React.ReactNode };
export const Rig: React.FC<{ s: Shot }> = ({ s: { c: k, sh = [0, 0, 0], near = 0.05 } }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => { camera.position.set(k[0] + sh[0], k[1] + sh[1], k[2] + sh[2]); camera.up.set(0, 1, 0); camera.lookAt(k[3] + sh[0], k[4] + sh[1], k[5]); camera.rotateZ(k[7] ?? 0); camera.fov = k[6]; camera.near = near; camera.far = 420; camera.updateProjectionMatrix(); });
  return null;
};
/** where a point lands on the 1080 x 1920 picture, and how big one metre is there */
export const onScreen = (p: V3, k: number[]): [number, number, number] => { const c = new THREE.PerspectiveCamera(k[6], 9 / 16, 0.05, 420); c.position.set(k[0], k[1], k[2]); c.lookAt(k[3], k[4], k[5]); c.rotateZ(k[7] ?? 0); c.updateMatrixWorld(); const v = new THREE.Vector3(...p), d = v.distanceTo(c.position); v.project(c); return [(v.x + 1) * 540, (1 - v.y) * 960, 960 / (Math.tan((k[6] * PI) / 360) * d)]; };
