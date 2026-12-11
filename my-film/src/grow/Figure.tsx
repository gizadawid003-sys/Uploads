import { useEffect, useMemo } from "react";
import * as THREE from "three";

// A clean, stylised human "silhouette": a jointed mannequin built at 1.753 m (5'9")
// and scaled uniformly. Forward kinematics keeps the feet planted when the knees bend.

type V3 = [number, number, number];
export type FigurePose = {
  hipL: number; // thigh pitch (+ = forward)
  hipR: number;
  kneeL: number; // knee bend (+ = shin swings back)
  kneeR: number;
  shPitchL: number; // shoulder pitch (+ = forward)
  shPitchR: number;
  shRollL: number; // arm out to the side
  shRollR: number;
  elbowL: number;
  elbowR: number;
  lean: number; // torso pitch (+ = forward)
  headPitch: number; // + = look down
  headYaw: number;
  yaw: number; // whole body
  breathe: number; // 0..1
};
export const restPose: FigurePose = {
  hipL: 0.02,
  hipR: -0.02,
  kneeL: 0.04,
  kneeR: 0.04,
  shPitchL: 0.05,
  shPitchR: 0.05,
  shRollL: 0.12,
  shRollR: 0.12,
  elbowL: 0.18,
  elbowR: 0.18,
  lean: 0,
  headPitch: 0,
  headYaw: 0,
  yaw: 0,
  breathe: 0,
};

const BASE = 1.753;
const THIGH = 0.43;
const SHIN = 0.41;
const ANKLE_H = 0.075;
const UPPER = 0.29;
const FORE = 0.26;
const HIP_W = 0.1;
const SH_W = 0.2;

const dir = (pitch: number, roll: number, side: number) => {
  const v = new THREE.Vector3(side * Math.sin(roll), -Math.cos(roll) * Math.cos(pitch), Math.cos(roll) * Math.sin(pitch));
  return v.normalize();
};

const UP = new THREE.Vector3(0, 1, 0);
const Segment: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; r: number; mat: THREE.Material; order?: number }> = ({ a, b, r, mat, order }) => {
  const len = a.distanceTo(b);
  const geo = useMemo(() => new THREE.CapsuleGeometry(r, Math.max(0.001, len), 8, 20), [r, len]);
  useEffect(() => () => geo.dispose(), [geo]);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize());
  return <mesh geometry={geo} material={mat} position={mid} quaternion={q} castShadow renderOrder={order} />;
};

const sphere = new THREE.SphereGeometry(1, 48, 32);

// Hips-to-neck as one smooth lathe (relative to hip height), so the torso reads as a body, not stacked balls.
const torsoGeo = (() => {
  const prof: [number, number][] = [
    [0.0, -0.09],
    [0.12, -0.075],
    [0.165, -0.03],
    [0.168, 0.03],
    [0.15, 0.12],
    [0.13, 0.21],
    [0.145, 0.3],
    [0.175, 0.39],
    [0.19, 0.45],
    [0.17, 0.5],
    [0.11, 0.535],
    [0.05, 0.55],
    [0.0, 0.555],
  ];
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 48);
  g.computeVertexNormals();
  return g;
})();

export type FigureVariant = "silhouette" | "ghost";

export const Figure: React.FC<{
  height: number;
  pose?: FigurePose;
  position?: V3;
  variant?: FigureVariant;
  opacity?: number;
  xray?: number; // 0..1: body fades, skeleton of the legs shows through
  stress?: number; // 0..1: bones heat from white to red
  crack?: number; // 0..1: fracture line grows up both shins
  braces?: number; // 0..1: leg braces (for Wadlow)
}> = ({ height, pose = restPose, position = [0, 0, 0], variant = "silhouette", opacity = 1, xray = 0, stress = 0, crack = 0, braces = 0 }) => {
  const s = height / BASE;
  const p = pose;

  const skin = useMemo(() => {
    if (variant === "ghost")
      return new THREE.MeshPhysicalMaterial({ color: "#d8f3ff", emissive: "#4fc3ff", emissiveIntensity: 0.55, roughness: 0.3, transparent: true, opacity: 0.6, depthWrite: false });
    return new THREE.MeshPhysicalMaterial({ color: "#0b0f1a", roughness: 0.55, metalness: 0.0, clearcoat: 0.4, clearcoatRoughness: 0.35, envMapIntensity: 0.22, transparent: true });
  }, [variant]);
  const bone = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, transparent: true }), []);
  const crackMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ff2a12", toneMapped: false, transparent: true }), []);
  const brace = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c9ced6", metalness: 0.9, roughness: 0.3, transparent: true }), []);
  useEffect(() => () => [skin, bone, crackMat, brace].forEach((m) => m.dispose()), [skin, bone, crackMat, brace]);

  const baseOpacity = variant === "ghost" ? 0.6 : 1;
  skin.opacity = baseOpacity * opacity * (1 - 0.78 * xray);
  skin.depthWrite = skin.opacity > 0.95;
  bone.opacity = xray * opacity;
  bone.color.setRGB(1, 1 - 0.55 * stress, 1 - 0.85 * stress);
  crackMat.opacity = opacity * (crack > 0 ? 1 : 0);
  brace.opacity = braces * opacity;

  // ---- legs (in model units, before scaling) ----
  const legs = [-1, 1].map((side) => {
    const hp = side < 0 ? p.hipL : p.hipR;
    const kn = side < 0 ? p.kneeL : p.kneeR;
    const thighDir = dir(hp, 0.03, side);
    const shinDir = dir(hp - kn, 0.0, side);
    return { side, thighDir, shinDir };
  });
  // pelvis height so the lowest point (ankle or knee) stays on the ground
  const legDrop = Math.max(
    ...legs.map((l) => Math.max(-l.thighDir.y * THIGH + -l.shinDir.y * SHIN + ANKLE_H, -l.thighDir.y * THIGH + 0.06)),
  );
  const hipY = legDrop;
  const breath = 1 + p.breathe * 0.015;

  const legParts = legs.map((l) => {
    const hip = new THREE.Vector3(l.side * HIP_W, hipY, 0);
    const knee = hip.clone().addScaledVector(l.thighDir, THIGH);
    const ankle = knee.clone().addScaledVector(l.shinDir, SHIN);
    return { ...l, hip, knee, ankle };
  });

  // ---- torso frame: lean around the hips ----
  const lean = p.lean;
  const up = new THREE.Vector3(0, Math.cos(lean), Math.sin(lean));
  const at = (h: number, x = 0, z = 0) => new THREE.Vector3(x, hipY, z).addScaledVector(up, h);
  const shoulderY = 0.5;
  const arms = [-1, 1].map((side) => {
    const pitch = (side < 0 ? p.shPitchL : p.shPitchR) + lean;
    const roll = side < 0 ? p.shRollL : p.shRollR;
    const el = side < 0 ? p.elbowL : p.elbowR;
    const sh = at(shoulderY * breath - 0.03, side * SH_W);
    const elbow = sh.clone().addScaledVector(dir(pitch, roll, side), UPPER);
    const hand = elbow.clone().addScaledVector(dir(pitch + el, roll * 0.8, side), FORE);
    return { side, sh, elbow, hand };
  });
  const neckBase = at(0.54);
  const headC = at(0.72);

  // crack: jagged path up the front of each shin, revealed progressively
  const crackSegs = (knee: THREE.Vector3, ankle: THREE.Vector3, side: number) => {
    const pts: THREE.Vector3[] = [];
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const v = ankle.clone().lerp(knee, 0.15 + k * 0.7);
      v.x += (i % 2 ? 1 : -1) * 0.022 * side;
      v.z += 0.045;
      pts.push(v);
    }
    const shown = Math.floor(crack * n);
    return pts.slice(0, shown + 1);
  };

  return (
    <group position={position} scale={s} rotation={[0, p.yaw, 0]}>
      {/* legs */}
      {legParts.map((l) => (
        <group key={l.side}>
          <Segment a={l.hip} b={l.knee} r={0.066} mat={skin} />
          <Segment a={l.knee} b={l.ankle} r={0.05} mat={skin} />
          <mesh geometry={sphere} material={skin} position={[l.ankle.x, Math.max(0.045, l.ankle.y - 0.035), l.ankle.z + 0.06]} scale={[0.055, 0.045, 0.125]} castShadow />
          {/* skeleton (x-ray) */}
          {xray > 0.01 && (
            <>
              <Segment a={l.hip.clone().add(new THREE.Vector3(0, -0.02, 0))} b={l.knee.clone().add(new THREE.Vector3(0, 0.03, 0))} r={0.018} mat={bone} order={5} />
              <mesh geometry={sphere} material={bone} position={l.knee} scale={0.03} renderOrder={5} />
              <Segment a={l.knee.clone().add(new THREE.Vector3(0, -0.03, 0))} b={l.ankle.clone().add(new THREE.Vector3(0, 0.02, 0))} r={0.015} mat={bone} order={5} />
            </>
          )}
          {/* fracture */}
          {crack > 0 &&
            crackSegs(l.knee, l.ankle, l.side).map((v, i, arr) =>
              i === 0 ? null : <Segment key={i} a={arr[i - 1]} b={v} r={0.007} mat={crackMat} order={6} />,
            )}
          {/* leg braces */}
          {braces > 0.01 && (
            <>
              <Segment a={l.knee.clone().add(new THREE.Vector3(l.side * 0.065, 0.12, 0))} b={l.ankle.clone().add(new THREE.Vector3(l.side * 0.065, 0.02, 0))} r={0.008} mat={brace} />
              <Segment a={l.knee.clone().add(new THREE.Vector3(-l.side * 0.065, 0.12, 0))} b={l.ankle.clone().add(new THREE.Vector3(-l.side * 0.065, 0.02, 0))} r={0.008} mat={brace} />
              <mesh position={l.knee.clone().add(new THREE.Vector3(0, 0.1, 0))} material={brace}>
                <torusGeometry args={[0.072, 0.008, 6, 24]} />
              </mesh>
            </>
          )}
        </group>
      ))}
      {/* pelvis + torso */}
      <mesh geometry={torsoGeo} material={skin} position={at(0)} rotation={[lean, 0, 0]} scale={[breath, 1, 0.62 * breath]} castShadow />
      {xray > 0.01 && (
        <>
          <mesh geometry={sphere} material={bone} position={at(0.04)} rotation={[lean, 0, 0]} scale={[0.12, 0.06, 0.05]} renderOrder={5} />
          <Segment a={at(0.06)} b={at(0.52)} r={0.012} mat={bone} order={5} />
        </>
      )}
      {/* arms */}
      {arms.map((a) => (
        <group key={a.side}>
          <mesh geometry={sphere} material={skin} position={a.sh} scale={0.05} castShadow />
          <Segment a={a.sh} b={a.elbow} r={0.042} mat={skin} />
          <Segment a={a.elbow} b={a.hand} r={0.034} mat={skin} />
          <mesh geometry={sphere} material={skin} position={a.hand.clone().addScaledVector(a.hand.clone().sub(a.elbow).normalize(), 0.06)} scale={[0.035, 0.07, 0.045]} castShadow />
        </group>
      ))}
      {/* neck + head */}
      <Segment a={neckBase} b={at(0.62)} r={0.042} mat={skin} />
      <group position={headC} rotation={[p.headPitch + lean, p.headYaw, 0]}>
        <mesh geometry={sphere} material={skin} scale={[0.092, 0.118, 0.108]} castShadow />
        {/* jaw so the head reads as a head, not a ball */}
        <mesh geometry={sphere} material={skin} position={[0, -0.055, 0.03]} scale={[0.072, 0.07, 0.08]} castShadow />
      </group>
    </group>
  );
};

/* ---------- small pose helpers ---------- */
export const idle = (t: number, extra: Partial<FigurePose> = {}): FigurePose => {
  const b = (Math.sin(t * 1.6) + 1) / 2;
  return {
    ...restPose,
    breathe: b,
    shRollL: 0.12 + b * 0.02,
    shRollR: 0.12 + b * 0.02,
    headPitch: Math.sin(t * 0.7) * 0.03,
    headYaw: Math.sin(t * 0.45) * 0.08,
    ...extra,
  };
};

export const mixPose = (a: FigurePose, b: FigurePose, k: number): FigurePose => {
  const out = { ...a };
  (Object.keys(a) as (keyof FigurePose)[]).forEach((key) => {
    out[key] = a[key] + (b[key] - a[key]) * k;
  });
  return out;
};

// Knees give way: thighs swing forward, shins fold back, torso slumps.
export const collapsePose = (t: number): FigurePose => ({
  ...restPose,
  hipL: 0.35,
  hipR: 0.5,
  kneeL: 1.95,
  kneeR: 2.05,
  lean: 0.45,
  shPitchL: 0.6,
  shPitchR: 0.4,
  shRollL: 0.35,
  shRollR: 0.3,
  elbowL: 0.6,
  elbowR: 0.5,
  headPitch: 0.5,
  headYaw: 0,
  breathe: (Math.sin(t * 3) + 1) / 2,
});
