import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { peelBump } from "../hop/textures";

// Pip: an original character. A living tangerine with rubbery limbs, cloth
// gloves, big glossy eyes and red sneakers. Shaded like a feature-animation
// character (soft, physically based materials) rather than flat toon.
export type PipPose = {
  squash: number;
  armsUp: number;
  wave: number;
  wavePhase: number;
  tuck: number;
  mouth: number;
  blink: number;
  lookX: number;
  lookY: number;
  tilt: number;
  spin: number;
  pitch?: number; // forward/back flip (radians)
  pedal?: number; // 0..1 legs cycle out of phase
  flail?: number; // 0..1 arms wobble out of phase
  phase?: number; // drives pedal / flail / flutter (time in frames)
  spread?: number; // 0..1 arms out to the sides ("whoa")
  flutter?: number; // 0..1 leaf flapping in the wind
  clasp?: number; // 0..1 both hands together in front (cuffed / holding a sign)
  cover?: number; // 0..1 both hands pressed over the mouth
  liftR?: number; // 0..1 lift the +x leg only (hopping on one foot)
  fear?: number; // 0..1 worried brows, shrunken pupils, open "O" scream mouth
  shoot?: number; // 0..1 both hands up above the head, close together (jump shot)
  tired?: number; // 0..1 dark bags under the eyes (no sleep)
  run?: number; // 0..1 a real gait: feet swing fore and aft and lift on the way through, arms pump against them
  stride?: number; // gait phase in radians (one full cycle = 2 pi)
  anger?: number; // 0..1 brows down, lids half shut, teeth
  shout?: number; // 0..1 the angry mouth opens into a roar
  wet?: number; // 0..1 soaked: glossy, darker, drops running off
  time?: number; // seconds, drives the drops
  handL?: [number, number, number, number?]; // grip target in body space (x, y, z) + optional weight, for the -x hand
  handR?: [number, number, number, number?]; // same for the +x hand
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

const sphere = new THREE.SphereGeometry(1, 64, 48);
const ZIP_MAT = new THREE.MeshStandardMaterial({ color: "#c9ccd2", metalness: 0.9, roughness: 0.3 });
const midSphere = new THREE.SphereGeometry(1, 32, 24);

// Shared materials (created once).
const peel = peelBump();
peel.repeat.set(3, 2);
const M = {
  body: new THREE.MeshPhysicalMaterial({
    color: "#ff7000",
    roughness: 0.48,
    bumpMap: peel,
    bumpScale: 1.6,
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
    sheen: 0.4,
    sheenColor: new THREE.Color("#ffb070"),
    sheenRoughness: 0.6,
  }),
  stem: new THREE.MeshStandardMaterial({ color: "#5a3a1e", roughness: 0.9 }),
  leaf: new THREE.MeshPhysicalMaterial({ color: "#3e9a3a", roughness: 0.45, clearcoat: 0.5, side: THREE.DoubleSide }),
  sclera: new THREE.MeshPhysicalMaterial({ color: "#fbfaf6", roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }),
  iris: new THREE.MeshStandardMaterial({ color: "#6b4524", roughness: 0.35 }),
  pupil: new THREE.MeshStandardMaterial({ color: "#0c0708", roughness: 0.2 }),
  spec: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }),
  lid: new THREE.MeshPhysicalMaterial({ color: "#e86f10", roughness: 0.5, bumpMap: peel, bumpScale: 1.2 }),
  limb: new THREE.MeshStandardMaterial({ color: "#2b2026", roughness: 0.55 }),
  glove: new THREE.MeshPhysicalMaterial({ color: "#f4f1ea", roughness: 0.85, sheen: 1, sheenColor: new THREE.Color("#ffffff"), sheenRoughness: 0.8 }),
  shoe: new THREE.MeshPhysicalMaterial({ color: "#ff1838", roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
  sole: new THREE.MeshStandardMaterial({ color: "#f2efe8", roughness: 0.8 }),
  lace: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7 }),
  mouth: new THREE.MeshStandardMaterial({ color: "#3a0c16", roughness: 0.6, side: THREE.DoubleSide }),
  tongue: new THREE.MeshStandardMaterial({ color: "#e8607c", roughness: 0.4, side: THREE.DoubleSide }),
  teeth: new THREE.MeshStandardMaterial({ color: "#fbf8f0", roughness: 0.3, side: THREE.DoubleSide }),
  blush: new THREE.MeshStandardMaterial({ color: "#ff5a52", roughness: 0.6, transparent: true, opacity: 0.35, depthWrite: false }),
};

const W = { ...M } as typeof M;
(["body", "lid", "glove", "shoe", "leaf"] as const).forEach((k) => { (W as Record<string, THREE.Material>)[k] = M[k].clone(); });
const setWet = (k: number) => {
  const b = W.body as THREE.MeshPhysicalMaterial, l = W.lid as THREE.MeshPhysicalMaterial, g = W.glove as THREE.MeshPhysicalMaterial;
  b.color.set("#ff7000").multiplyScalar(1 - 0.2 * k); b.roughness = 0.48 - 0.3 * k; b.clearcoat = 0.35 + 0.65 * k; b.clearcoatRoughness = 0.4 - 0.34 * k; b.bumpScale = 1.6 - 0.5 * k; b.sheen = 0.4 * (1 - k);
  l.color.set("#e86f10").multiplyScalar(1 - 0.18 * k); l.roughness = 0.5 - 0.3 * k; g.color.set("#f4f1ea").multiplyScalar(1 - 0.17 * k); g.roughness = 0.85 - 0.35 * k;
  (W.leaf as THREE.MeshPhysicalMaterial).roughness = 0.45 - 0.35 * k;
};
const dropM = new THREE.MeshPhysicalMaterial({ color: "#cfeaff", roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.62, envMapIntensity: 2.2 });
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** beads sitting on the peel, and a few that let go and run down the front */
const Beads: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <>
    {Array.from({ length: 46 }).map((_, i) => {
      const run = i % 3 === 0, cyc = run ? t * (0.55 + 0.4 * hsh(i * 3)) + hsh(i) : 0, u = cyc % 1, c = Math.floor(cyc);
      const a = (hsh(i * 5 + c * 7) - 0.5) * 3.0, y0 = 0.38 - 0.62 * hsh(i * 7 + c * 3), y = run ? 0.36 - 0.74 * u * u - 0.05 * u : y0;
      if (Math.abs(a) < 0.95 && y < 0.3 && y > -0.27 && Math.abs(Math.sin(a) * 0.5) < 0.3) return null; // never over the eyes or mouth
      const q = Math.sqrt(Math.max(0, 1 - (y / 0.46) ** 2)), s = (0.011 + 0.013 * hsh(i * 11)) * k * (run ? 1.15 * Math.min(1, u * 8) * Math.min(1, (1 - u) * 8) : 1);
      return <mesh key={i} geometry={midSphere} material={dropM} position={[0.503 * q * Math.sin(a), y, 0.483 * q * Math.cos(a)]} rotation={[0, a, 0]} scale={[s, s * (run ? 1.7 : 1.15), s * 0.7]} />;
    })}
    {[-0.3, 0.02, 0.27].map((x, i) => { const u = (t * (1.5 + 0.3 * i) + i * 0.37) % 1; return <mesh key={`d${i}`} geometry={midSphere} material={dropM} position={[x, -0.4 - 0.05 * Math.min(1, u * 3) - 1.1 * Math.max(0, u - 0.33) ** 2, 0.24]} scale={[0.016 * k, 0.024 * k, 0.016 * k]} />; })}
  </>
);

const Limb: React.FC<{ from: THREE.Vector3; mid: THREE.Vector3; to: THREE.Vector3; radius: number; material?: THREE.Material; order?: number }> = ({ from, mid, to, radius, material, order }) => {
  const geo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
    return new THREE.TubeGeometry(curve, 24, radius, 12, false);
  }, [from, mid, to, radius]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={material ?? M.limb} castShadow renderOrder={order} />;
};

const HEAT = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
const HEAT_ALL = Object.fromEntries(Object.keys(M).map((k) => [k, HEAT])) as unknown as typeof M;

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Optional effects (used by the "grow" video): x-ray body, bone stress colour, shin fracture. */
export type PipFx = { xray: number; stress: number; crack: number; cold?: number; bodyColor?: string; shrivel?: number };

const BROW = new THREE.MeshStandardMaterial({ color: "#3a1d0e", roughness: 0.6 });
/** a frown: flat along the bottom, arched on top, rounded corners */
const FROWN = (() => { const s = new THREE.Shape(); s.moveTo(-1, -0.75); s.quadraticCurveTo(-0.95, 0.85, 0, 1); s.quadraticCurveTo(0.95, 0.85, 1, -0.75); s.quadraticCurveTo(1.0, -1.05, 0.72, -1); s.quadraticCurveTo(0, -0.72, -0.72, -1); s.quadraticCurveTo(-1.0, -1.05, -1, -0.75); return s; })();
const FADE_KEYS = ["body", "limb", "glove", "shoe", "sole", "lace", "stem", "leaf", "blush"] as const;
const CLONE_KEYS = [...FADE_KEYS, "lid"] as const;
const ICE = new THREE.Color("#a9dcff");
const SHRIVEL = new THREE.Color("#9a4e16");

/** Props for the "silence" video: tape over the mouth, glowing cuffs, things held in the gloves. */
export type PipExtras = {
  gag?: number;
  cuffs?: number;
  held?: React.ReactNode;
  heldBoth?: React.ReactNode;
  zip?: number;
  /** 0..1: the peel, face and limbs pop out of sight (the "invisible" video); gloves and shoes stay. */
  invis?: number;
  /** 0..1: scale of the gloves and sneakers (0 = taken off). */
  kit?: number;
  /** Thermal-camera silhouette: every part drawn as flat hot white. */
  heat?: boolean;
  /** a living shadow: every part goes dark. `eyes` 0..1 opens its white eyes, `flat` = unlit silhouette */
  ink?: { eyes: number; flat?: boolean };
  /** anything stuck to the body (tape, beard, hat); moves and squashes with it */
  face?: React.ReactNode;
};
const inkSet = (body: THREE.Material, white: THREE.Material) => ({ ...(Object.fromEntries(Object.keys(M).map((k) => [k, body])) as unknown as typeof M), sclera: white, teeth: white } as unknown as typeof M);
const INK_WHITE = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
const INK_FLAT = inkSet(new THREE.MeshBasicMaterial({ color: "#1a1330", toneMapped: false }), INK_WHITE);
const INK_3D = inkSet(new THREE.MeshPhysicalMaterial({ color: "#1c1638", roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.4, sheen: 1, sheenColor: new THREE.Color("#8f7bff"), sheenRoughness: 0.4 }), INK_WHITE);

export const Pip: React.FC<{ pose: PipPose; position?: [number, number, number]; scale?: number; fx?: PipFx } & PipExtras> = ({
  pose,
  position = [0, 0, 0],
  scale = 1,
  fx,
  gag = 0,
  cuffs = 0,
  held,
  heldBoth,
  zip = 0,
  invis = 0,
  kit = 1,
  heat = false,
  ink,
  face,
}) => {
  const p = pose;
  const vis = 1 - invis;
  const hasFx = !!fx;
  // Per-instance materials only when effects are in use, so the shared ones stay untouched.
  const mats = useMemo(() => {
    if (!hasFx) return M;
    const out = { ...M } as typeof M;
    CLONE_KEYS.forEach((k) => {
      const m = M[k].clone();
      m.transparent = k !== "lid";
      (out as Record<string, THREE.Material>)[k] = m;
    });
    return out;
  }, [hasFx]);
  const fxMats = useMemo(
    () =>
      hasFx
        ? {
            bone: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, transparent: true, depthTest: false }),
            crack: new THREE.MeshBasicMaterial({ color: "#ff2a12", toneMapped: false, depthTest: false }),
          }
        : null,
    [hasFx],
  );
  useEffect(
    () => () => {
      if (mats !== M) CLONE_KEYS.forEach((k) => mats[k].dispose());
      fxMats?.bone.dispose();
      fxMats?.crack.dispose();
    },
    [mats, fxMats],
  );
  if (fx && mats !== M) {
    const o = 1 - 0.55 * fx.xray;
    FADE_KEYS.forEach((k) => {
      const m = mats[k];
      m.opacity = k === "blush" ? 0.35 * o : o;
      m.depthWrite = o > 0.95;
    });
  }
  if (fx && mats !== M) {
    // cold: peel and eyelids drain to icy blue and turn glassy
    const c = fx.cold ?? 0;
    const body = mats.body as THREE.MeshPhysicalMaterial;
    const lid = mats.lid as THREE.MeshPhysicalMaterial;
    body.color.copy((M.body as THREE.MeshPhysicalMaterial).color).lerp(ICE, c * 0.85);
    lid.color.copy((M.lid as THREE.MeshPhysicalMaterial).color).lerp(ICE, c * 0.85);
    body.clearcoat = 0.35 + 0.65 * c;
    body.clearcoatRoughness = 0.4 - 0.35 * c;
    body.roughness = 0.48 - 0.3 * c;
    body.sheen = 0.4 * (1 - c);
    (mats.leaf as THREE.MeshPhysicalMaterial).color.copy((M.leaf as THREE.MeshPhysicalMaterial).color).lerp(ICE, c * 0.7);
    // shrivel: dried-out peel, darker, matte, deeply wrinkled
    const sh = fx.shrivel ?? 0;
    if (sh > 0) {
      body.color.lerp(SHRIVEL, sh * 0.75);
      lid.color.lerp(SHRIVEL, sh * 0.75);
      body.bumpScale = 1.6 + 9 * sh;
      body.roughness = lerp(body.roughness, 0.85, sh);
      body.clearcoat *= 1 - sh;
      body.sheen *= 1 - sh;
      (mats.leaf as THREE.MeshPhysicalMaterial).color.lerp(new THREE.Color("#7a5a2a"), sh * 0.9);
    } else {
      body.bumpScale = (M.body as THREE.MeshPhysicalMaterial).bumpScale;
    }
    if (fx.bodyColor) {
      // other fruit citizens: same build, different peel
      body.color.set(fx.bodyColor);
      lid.color.set(fx.bodyColor).multiplyScalar(0.88);
    }
  }
  if (fx && fxMats) {
    fxMats.bone.opacity = fx.xray;
    fxMats.bone.color.setRGB(1, 1 - 0.55 * fx.stress, 1 - 0.85 * fx.stress);
  }
  const wet = p.wet ?? 0;
  if (wet > 0.01 && !hasFx) setWet(wet);
  const anger = p.anger ?? 0, shout = p.shout ?? 0;
  const INK = ink ? (ink.flat ? INK_FLAT : INK_3D) : null;
  const eyeK = ink ? Math.max(0.001, ink.eyes) : 1;
  const Mx = INK ?? (heat ? HEAT_ALL : M);
  const mm = (INK ?? (heat ? HEAT_ALL : wet > 0.01 && !hasFx ? W : mats)) as typeof mats;
  const sx = 1 / Math.sqrt(p.squash);
  const sy = p.squash;

  const ph = p.phase ?? 0;
  const pedal = p.pedal ?? 0;
  const flail = p.flail ?? 0;
  const spread = p.spread ?? 0;
  const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

  const arms = [-1, 1].map((side) => {
    const isRight = side === 1;
    const up = clamp01(p.armsUp + flail * 0.35 * Math.sin(ph * 0.42 + (side > 0 ? 0 : 2.1)));
    const waveAmt = isRight ? p.wave : 0;
    const waveSwing = Math.sin(p.wavePhase) * 0.18 * waveAmt;
    const handBase = v(side * lerp(0.78, 0.62, up) + side * waveSwing, lerp(-0.42, 0.78, Math.max(up, waveAmt * 0.95)), lerp(0.12, 0.05, up));
    const handSpread = v(side * 0.98, 0.28 + 0.06 * Math.sin(ph * 0.5 + side), 0.1);
    const clasp = p.clasp ?? 0;
    const cover = p.cover ?? 0;
    const hand = handBase
      .clone()
      .lerp(handSpread, spread)
      .lerp(v(side * 0.13, -0.22, 0.52), clasp)
      .lerp(v(side * 0.1, -0.1, 0.57), cover)
      .lerp(v(side * 0.17, 0.74, 0.2), p.shoot ?? 0);
    const mid = v(side * lerp(0.74, 0.62, up), lerp(-0.08, 0.32, Math.max(up, waveAmt)), 0.08)
      .lerp(v(side * 0.56, -0.24, 0.26), clasp)
      .lerp(v(side * 0.55, -0.28, 0.32), cover)
      .lerp(v(side * 0.56, 0.4, 0.16), p.shoot ?? 0);
    const run = p.run ?? 0;
    if (run > 0) {
      const sw = Math.sin((p.stride ?? 0) + (side > 0 ? Math.PI : 0));
      hand.lerp(v(side * 0.6, -0.12 + 0.16 * Math.abs(sw), 0.1 + 0.42 * sw), run);
      mid.lerp(v(side * 0.68, -0.26, 0.06 - 0.12 * sw), run);
    }
    const grip = isRight ? p.handR : p.handL;
    if (grip) {
      const w = grip[3] ?? 1;
      const g = v(grip[0], grip[1], grip[2]);
      hand.lerp(g, w);
      // the elbow hangs below and outside the line from shoulder to grip
      mid.lerp(v(side * 0.5, -0.02, 0).lerp(g, 0.5).add(v(side * 0.12, -0.14, 0.04)), w);
    }
    return { side, shoulder: v(side * 0.44, -0.02, 0), mid, hand };
  });

  const legs = [-1, 1].map((side) => {
    const t = clamp01(p.tuck + (side > 0 ? p.liftR ?? 0 : 0) + pedal * 0.45 * Math.sin(ph * 0.55 + (side > 0 ? 0 : Math.PI)));
    const mid = v(side * lerp(0.24, 0.34, t), lerp(-0.64, -0.5, t), lerp(0.0, 0.08, t));
    const foot = v(side * lerp(0.24, 0.28, t), lerp(-0.86, -0.62, t), lerp(0.04, 0.22, t));
    const run = p.run ?? 0;
    if (run > 0) {
      const a = (p.stride ?? 0) + (side > 0 ? 0 : Math.PI);
      const lift = Math.max(0, Math.cos(a)); // off the ground while it swings forward
      foot.lerp(v(side * 0.2, -0.86 + 0.26 * lift, 0.04 + 0.4 * Math.sin(a)), run);
      mid.lerp(v(side * 0.22, -0.62 + 0.12 * lift, 0.06 + 0.24 * Math.sin(a) + 0.12 * lift), run);
    }
    return { side, hip: v(side * 0.2, -0.4, 0), mid, foot };
  });

  const lid = Math.min(1, Math.max(p.blink, 0.3 * anger));
  const fear = p.fear ?? 0;

  return (
    <group position={position} scale={scale} rotation={[p.pitch ?? 0, p.spin, p.tilt]}>
      <group scale={[sx, sy, sx]}>
        <group scale={vis} visible={vis > 0.001}>
        {/* Body */}
        <mesh geometry={sphere} material={mm.body} scale={[0.5, 0.46, 0.48]} castShadow receiveShadow />
        {/* navel-like flower end at the bottom, stem on top */}
        <mesh geometry={midSphere} material={mm.stem} position={[0, 0.455, 0]} scale={[0.05, 0.03, 0.05]} />
        <mesh position={[0, 0.49, 0]} scale={[0.022, 0.06, 0.022]} material={mm.stem}>
          <cylinderGeometry args={[1, 1.3, 1, 12]} />
        </mesh>
        <group position={[0.1, 0.53, 0]} rotation={[0.25 + 0.5 * wet + Math.sin(ph * 1.3) * 0.35 * (p.flutter ?? 0), 0.2, -0.55 - 0.5 * wet + Math.sin(ph * 1.7 + 1) * 0.3 * (p.flutter ?? 0)]}>
          <mesh geometry={midSphere} material={mm.leaf} scale={[0.15, 0.012, 0.065]} castShadow />
        </group>

        {/* Eyes */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.15, 0.12, 0.37]} rotation={[0, side * 0.18, 0]} scale={[1, eyeK, eyeK < 0.05 ? 0.01 : 1]} visible={eyeK > 0.01}>
            <mesh geometry={sphere} material={Mx.sclera} scale={[0.14, 0.17, 0.12]} />
            <group position={[p.lookX * 0.045, p.lookY * 0.05, 0.095]} scale={[1 - 0.38 * fear, 1 - 0.38 * fear, 1]}>
              <mesh geometry={midSphere} material={Mx.iris} scale={[0.072, 0.082, 0.03]} />
              <mesh geometry={midSphere} material={Mx.pupil} position={[0, 0, 0.012]} scale={[0.04, 0.046, 0.025]} />
              <mesh geometry={midSphere} material={Mx.spec} position={[0.022, 0.03, 0.03]} scale={0.014} />
              <mesh geometry={midSphere} material={Mx.spec} position={[-0.018, -0.022, 0.03]} scale={0.006} />
            </group>
            {(p.tired ?? 0) > 0.01 && (
              <>
                <mesh geometry={midSphere} position={[0, -0.135, 0.07]} rotation={[0.5, 0, 0]} scale={[0.11, 0.035, 0.05]}>
                  <meshStandardMaterial color="#5b2a6e" roughness={0.8} transparent opacity={0.7 * (p.tired ?? 0)} />
                </mesh>
                <mesh geometry={midSphere} position={[0, -0.185, 0.04]} rotation={[0.6, 0, 0]} scale={[0.085, 0.022, 0.04]}>
                  <meshStandardMaterial color="#4a2050" roughness={0.8} transparent opacity={0.45 * (p.tired ?? 0)} />
                </mesh>
              </>
            )}
            {/* eyelid: a peel-coloured shell that slides down to blink */}
            <group rotation={[lerp(-1.2, 1.55, lid), 0, 0]}>
              <mesh material={mm.lid} scale={[0.148, 0.178, 0.128]}>
                <sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
              </mesh>
            </group>
          </group>
        ))}

        {/* Brows: only when scared — inner ends lift, the classic worried look */}
        {fear > 0.01 &&
          [-1, 1].map((side) => (
            <group key={side} position={[side * 0.15, 0.3 + 0.03 * fear, 0.395]} rotation={[-0.35, side * 0.22, -side * 0.45 * fear]}>
              <mesh geometry={midSphere} material={BROW} scale={[0.085, 0.018 + 0.006 * fear, 0.02]} />
            </group>
          ))}

        {anger > 0.01 &&
          [-1, 1].map((side) => (
            <group key={`a${side}`} position={[side * 0.152, 0.285 - 0.025 * anger, 0.425]} rotation={[-0.3, side * 0.2, side * 0.42 * anger]}>
              <mesh geometry={midSphere} material={BROW} scale={[0.105, 0.026, 0.026]} />
            </group>
          ))}
        {wet > 0.01 && <Beads t={p.time ?? 0} k={wet} />}

        {/* Cheeks */}
        {[-1, 1].map((side) => (
          <mesh key={side} geometry={midSphere} material={mm.blush} position={[side * 0.29, -0.05, 0.375]} rotation={[0, side * 0.62, 0]} scale={[0.075 * (1 - 0.6 * fear), 0.045 * (1 - 0.6 * fear), 0.012]} />
        ))}

        {face}
        {/* Mouth */}
        <group position={[0, -0.12, 0.462]} rotation={[-0.28, 0, 0]} visible={eyeK > 0.3}>
          {anger > 0.45 ? (
            <group position={[0, -0.05 - 0.02 * shout, 0]} rotation={[0.05, 0, 0.03 * Math.sin(ph * 0.9) * shout]}>
              {/* gritted teeth under a square frown; the roar opens it downwards */}
              <mesh material={Mx.mouth} scale={[lerp(0.125, 0.15, shout), lerp(0.052, 0.17, shout), 1]} position={[0, -0.02 - 0.05 * shout, 0]}><shapeGeometry args={[FROWN, 24]} /></mesh>
              <mesh material={Mx.teeth} position={[0, lerp(-0.012, 0.034, shout), 0.003]} scale={[lerp(0.2, 0.17, shout), lerp(0.05, 0.036, shout), 1]}><planeGeometry args={[1, 1]} /></mesh>
              {shout < 0.4 && [-2, -1, 0, 1, 2].map((i) => <mesh key={i} material={Mx.mouth} position={[i * 0.038, -0.012, 0.005]} scale={[0.004, 0.05, 1]}><planeGeometry args={[1, 1]} /></mesh>)}
              {shout > 0.4 && <mesh material={Mx.tongue} position={[0, -0.135, 0.004]} scale={[0.085, 0.045, 1]}><circleGeometry args={[1, 24]} /></mesh>}
            </group>
          ) : fear < 0.5 ? (
            <>
              <mesh material={Mx.mouth} scale={[0.13, lerp(0.05, 0.14, p.mouth), 1]}>
                <circleGeometry args={[1, 32, Math.PI, Math.PI]} />
              </mesh>
              <mesh material={Mx.teeth} position={[0, -0.012, 0.002]} scale={[0.1, lerp(0.006, 0.02, p.mouth), 1]}>
                <planeGeometry args={[1, 1]} />
              </mesh>
              <mesh material={Mx.tongue} position={[0, lerp(-0.03, -0.09, p.mouth), 0.003]} scale={[0.07, lerp(0.015, 0.045, p.mouth), 1]}>
                <circleGeometry args={[1, 24]} />
              </mesh>
            </>
          ) : (
            <group position={[0, -lerp(0.04, 0.08, p.mouth), 0]}>
              {/* a tall wobbly "O": no smile left */}
              <mesh material={Mx.mouth} scale={[0.075 + 0.006 * Math.sin(ph * 2.3), lerp(0.05, 0.11, p.mouth), 1]}>
                <circleGeometry args={[1, 32]} />
              </mesh>
              <mesh material={Mx.teeth} position={[0, lerp(0.04, 0.09, p.mouth), 0.002]} scale={[0.042, 0.014, 1]}>
                <circleGeometry args={[1, 20, 0, Math.PI]} />
              </mesh>
              <mesh material={Mx.tongue} position={[0, -lerp(0.025, 0.06, p.mouth), 0.003]} scale={[0.045, lerp(0.012, 0.03, p.mouth), 1]}>
                <circleGeometry args={[1, 20]} />
              </mesh>
            </group>
          )}
        </group>

        {/* A zipper across the mouth (the "can't lie" video) */}
        {zip > 0.001 && (
          <group position={[0, -0.12, 0.466]} rotation={[-0.28, 0, 0]}>
            {Array.from({ length: 16 }).map((_, i) => {
              const x = -0.15 + (i / 15) * 0.3;
              if ((i + 0.5) / 16 > zip) return null;
              return (
                <mesh key={i} position={[x, i % 2 ? 0.006 : -0.006, -0.03 * (x / 0.15) ** 2]} material={ZIP_MAT}>
                  <boxGeometry args={[0.014, 0.018, 0.012]} />
                </mesh>
              );
            })}
            <group position={[-0.15 + 0.3 * Math.min(1, zip), 0, 0.006 - 0.03 * ((-0.15 + 0.3 * Math.min(1, zip)) / 0.15) ** 2]}>
              <mesh material={ZIP_MAT}>
                <boxGeometry args={[0.034, 0.03, 0.016]} />
              </mesh>
              <mesh material={ZIP_MAT} position={[0, -0.03, 0.006]}>
                <boxGeometry args={[0.018, 0.04, 0.006]} />
              </mesh>
            </group>
          </group>
        )}

        {/* Tape over the mouth: two strips in an X, curved to sit on the peel */}
        {gag > 0.01 && (
          <group position={[0, -0.12, 0]} scale={[1.04 * Math.min(1, gag * 1.2), 1, 1]}>
            {[-0.36, 0.36].map((rz, i) => (
              <mesh key={i} rotation={[0, 0, rz]} scale={[1.04, 1, 1]}>
                <cylinderGeometry args={[0.47 + i * 0.004, 0.47 + i * 0.004, 0.075, 24, 1, true, -0.4, 0.8]} />
                <meshStandardMaterial color="#c9c3b6" roughness={0.75} side={THREE.DoubleSide} />
              </mesh>
            ))}
          </group>
        )}

        </group>

        {/* Arms + gloves */}
        {arms.map((a) => (
          <group key={a.side}>
            {vis > 0.5 && <Limb from={a.shoulder} mid={a.mid} to={a.hand} radius={0.033} material={mm.limb} />}
            <group position={[a.hand.x, a.hand.y, a.hand.z]}>
              <group scale={kit} visible={kit > 0.001}>
                <mesh geometry={midSphere} material={mm.glove} scale={[0.095, 0.105, 0.085]} castShadow />
                <mesh geometry={midSphere} material={mm.glove} position={[a.side * -0.06, 0.03, 0.04]} scale={[0.035, 0.05, 0.035]} castShadow />
                <mesh material={mm.glove} position={[0, -0.09, 0]} scale={[0.07, 0.03, 0.07]}>
                  <cylinderGeometry args={[1, 0.9, 1, 16]} />
                </mesh>
              </group>
              {cuffs > 0.01 && (
                <mesh position={[0, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.6 + 0.4 * cuffs}>
                  <torusGeometry args={[0.08, 0.016, 10, 28]} />
                  <meshBasicMaterial color="#5fd0ff" toneMapped={false} transparent opacity={cuffs} />
                </mesh>
              )}
              {held && a.side === -1 && held}
            </group>
          </group>
        ))}

        {cuffs > 0.01 && (
          <mesh position={arms[0].hand.clone().add(arms[1].hand).multiplyScalar(0.5).add(v(0, -0.1, 0))} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.008, 0.008, arms[0].hand.distanceTo(arms[1].hand), 8]} />
            <meshBasicMaterial color="#5fd0ff" toneMapped={false} transparent opacity={cuffs} />
          </mesh>
        )}
        {heldBoth && <group position={arms[0].hand.clone().add(arms[1].hand).multiplyScalar(0.5).add(v(0, 0, 0.06))}>{heldBoth}</group>}

        {/* Legs + sneakers */}
        {legs.map((l) => (
          <group key={l.side}>
            {vis > 0.5 && <Limb from={l.hip} mid={l.mid} to={l.foot} radius={0.038} material={mm.limb} />}
            {fx && fxMats && fx.xray > 0.01 && (
              <>
                <Limb from={l.hip.clone().add(v(0, -0.02, 0))} mid={l.mid} to={l.foot.clone().add(v(0, 0.03, 0))} radius={0.014} material={fxMats.bone} order={10} />
                <mesh geometry={midSphere} material={fxMats.bone} position={l.mid} scale={0.026} renderOrder={10} />
                <mesh geometry={midSphere} material={fxMats.bone} position={l.hip} scale={0.03} renderOrder={10} />
              </>
            )}
            {fx && fxMats && fx.crack > 0 &&
              Array.from({ length: Math.max(1, Math.floor(fx.crack * 8)) }).map((_, i) => {
                // jagged fracture climbing the lower leg (mid -> foot), on the front of the tube
                const at = (k: number) => {
                  const q = l.foot.clone().lerp(l.mid, 0.1 + k * 0.8);
                  return q.add(v((Math.round(k * 8) % 2 ? 1 : -1) * 0.022 * l.side, 0, 0.045));
                };
                const a = at(i / 8);
                const b = at((i + 1) / 8);
                const len = a.distanceTo(b);
                const q = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize());
                return (
                  <mesh key={`c${i}`} material={fxMats.crack} position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q} renderOrder={11}>
                    <cylinderGeometry args={[0.008, 0.008, len, 6]} />
                  </mesh>
                );
              })}
            <group position={[l.foot.x, l.foot.y - 0.04, l.foot.z + 0.07]} scale={kit} visible={kit > 0.001}>
              <mesh geometry={midSphere} material={mm.shoe} scale={[0.115, 0.08, 0.18]} castShadow />
              <mesh geometry={midSphere} material={mm.sole} position={[0, -0.045, 0]} scale={[0.122, 0.035, 0.188]} castShadow />
              <mesh geometry={midSphere} material={mm.sole} position={[0, 0.0, 0.14]} scale={[0.07, 0.04, 0.05]} />
              {[0, 1, 2].map((k) => (
                <mesh key={k} material={mm.lace} position={[0, 0.07 - k * 0.005, 0.02 + k * 0.04]} rotation={[0.5, 0, 0]} scale={[0.07, 0.008, 0.01]}>
                  <boxGeometry />
                </mesh>
              ))}
            </group>
          </group>
        ))}
      </group>
    </group>
  );
};
