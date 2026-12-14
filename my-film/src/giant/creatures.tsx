import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { drawTex } from "../core/world";
import { rng } from "../hop/materials";
import { V3, lerp, lerpV } from "../kit";

/* ============================ helpers ============================ */
const sph = new THREE.SphereGeometry(1, 40, 28);
const sphZ = (() => {
  const g = new THREE.SphereGeometry(1, 40, 28);
  g.rotateX(Math.PI / 2); // poles along z, so texture rows wrap around a long body
  return g;
})();
const cyl = new THREE.CylinderGeometry(1, 1, 1, 14, 1);
const cone = new THREE.ConeGeometry(1, 1, 18, 1);

const Ball: React.FC<{ p: V3; s: V3; m: THREE.Material; r?: V3; z?: boolean; shadow?: boolean }> = ({ p, s, m, r, z, shadow = true }) => (
  <mesh geometry={z ? sphZ : sph} position={p} scale={s} rotation={r ?? [0, 0, 0]} material={m} castShadow={shadow} receiveShadow />
);
const UP = new THREE.Vector3(0, 1, 0);
/** A cylinder from a to b. */
const Limb: React.FC<{ a: V3; b: V3; r: number; r2?: number; m: THREE.Material }> = ({ a, b, r, r2, m }) => {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  const geo = r2 === undefined ? cyl : taper(r2 / r);
  return <mesh geometry={geo} position={mid} quaternion={q} scale={[r, len, r]} material={m} castShadow receiveShadow />;
};
const tapers = new Map<number, THREE.CylinderGeometry>();
const taper = (k: number) => {
  const key = Math.round(k * 20) / 20;
  if (!tapers.has(key)) tapers.set(key, new THREE.CylinderGeometry(key, 1, 1, 14, 1));
  return tapers.get(key)!;
};
const Tube: React.FC<{ pts: V3[]; r: number; m: THREE.Material; key2: string }> = ({ pts, r, m, key2 }) => {
  const geo = useMemo(() => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const g = new THREE.TubeGeometry(c, 40, r, 12, false);
    // taper towards the tip
    const pos = g.attributes.position as THREE.BufferAttribute;
    const n = 41;
    const ring = 13;
    for (let i = 0; i < n; i++) {
      const centre = c.getPointAt(i / 40);
      const k = 1 - 0.65 * (i / 40);
      for (let j = 0; j < ring; j++) {
        const idx = i * ring + j;
        const v = new THREE.Vector3(pos.getX(idx), pos.getY(idx), pos.getZ(idx)).sub(centre).multiplyScalar(k).add(centre);
        pos.setXYZ(idx, v.x, v.y, v.z);
      }
    }
    g.computeVertexNormals();
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key2, r]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={m} castShadow receiveShadow />;
};

/* ============================ fur ============================ */
const tabbyTex = (key: string, base: string, stripe: string, rows: number) =>
  drawTex(key, 512, 512, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 512);
    const r = rng(key.length * 13 + rows);
    for (let k = 0; k < 9000; k++) {
      g.fillStyle = `rgba(${r() < 0.5 ? "255,240,220" : "60,30,10"},${0.05 + r() * 0.07})`;
      g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 4 + r() * 10);
    }
    g.strokeStyle = stripe;
    g.lineCap = "round";
    for (let i = 0; i < rows; i++) {
      const y0 = ((i + 0.5) / rows) * 512;
      g.lineWidth = 9 + r() * 10;
      g.globalAlpha = 0.75;
      g.beginPath();
      for (let x = 0; x <= 512; x += 16) {
        const y = y0 + Math.sin(x * 0.03 + i) * 7 + Math.sin(x * 0.011 + i * 2) * 5;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  });

/* ============================ ANT (built at 0.5 m) ============================ */
const antShell = new THREE.MeshPhysicalMaterial({ color: "#2b1a12", roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.2, sheen: 0.4, sheenColor: new THREE.Color("#8a4a2a") });
const antLeg = new THREE.MeshPhysicalMaterial({ color: "#3a2418", roughness: 0.45, clearcoat: 0.6 });
const antEye = new THREE.MeshPhysicalMaterial({ color: "#050505", roughness: 0.05, clearcoat: 1 });
/** walk: phase in radians; down 0..1 = collapsed. Faces +z. */
export const Ant: React.FC<{ position: V3; heading: number; walk: number; moving: number; down: number; t: number }> = ({ position, heading, walk, moving, down, t }) => {
  const by = lerp(0.12, 0.055, down);
  const legs: React.ReactNode[] = [];
  const zs = [0.11, 0.085, 0.06];
  const feetZ = [0.22, 0.09, -0.07];
  [-1, 1].forEach((sd) =>
    zs.forEach((zAt, i) => {
      const grp = (i + (sd > 0 ? 1 : 0)) % 2;
      const ph = walk + grp * Math.PI;
      const swing = Math.sin(ph) * 0.045 * moving;
      const lift = Math.max(0, Math.cos(ph)) * 0.04 * moving;
      const spread = lerp(1, 1.35, down);
      const hip: V3 = [sd * 0.025, by - 0.02, zAt];
      const foot: V3 = [sd * 0.17 * spread, lerp(lift, 0.0, down) + down * 0.02, feetZ[i] * lerp(1, 1.15, down) + swing];
      const knee: V3 = [sd * 0.1 * spread, lerp(by + 0.07, by + 0.02, down), (zAt + foot[2]) / 2];
      legs.push(
        <group key={`${sd}${i}`}>
          <Limb a={hip} b={knee} r={0.009} r2={0.007} m={antLeg} />
          <Limb a={knee} b={foot} r={0.007} r2={0.004} m={antLeg} />
        </group>,
      );
    }),
  );
  const ant = (sd: number) => {
    const wave = Math.sin(t * 7 + sd) * 0.03 * (1 - down);
    const droop = down * 0.09;
    const base: V3 = [sd * 0.02, by + 0.035, 0.225];
    const elbow: V3 = [sd * 0.05, by + 0.12 - droop, 0.26 + wave];
    const tip: V3 = [sd * 0.08, by + 0.06 - droop * 1.2, 0.36 + wave];
    return (
      <group key={sd}>
        <Limb a={base} b={elbow} r={0.005} m={antLeg} />
        <Limb a={elbow} b={tip} r={0.005} r2={0.007} m={antLeg} />
      </group>
    );
  };
  const tilt = down * 0.06;
  return (
    <group position={position} rotation={[0, heading, 0]}>
      <group rotation={[tilt, 0, 0]}>
        <Ball p={[0, by + 0.005, 0.19]} s={[0.05, 0.043, 0.047]} m={antShell} />
        <Ball p={[0.041, by + 0.017, 0.2]} s={[0.012, 0.016, 0.014]} m={antEye} />
        <Ball p={[-0.041, by + 0.017, 0.2]} s={[0.012, 0.016, 0.014]} m={antEye} />
        {[-1, 1].map((sd) => (
          <mesh key={sd} geometry={cone} material={antLeg} position={[sd * 0.016, by - 0.02, 0.235]} rotation={[Math.PI / 2 + 0.3, 0, sd * 0.4]} scale={[0.01, 0.04, 0.01]} />
        ))}
        <Ball p={[0, by, 0.085]} s={[0.03, 0.033, 0.066]} m={antShell} r={[-0.25, 0, 0]} />
        <Ball p={[0, by + 0.005, 0.005]} s={[0.018, 0.024, 0.016]} m={antShell} />
        <Ball p={[0, by + 0.01, -0.11]} s={[0.066, 0.06, 0.092]} m={antShell} r={[0.18, 0, 0]} />
        {ant(-1)}
        {ant(1)}
      </group>
      {legs}
    </group>
  );
};

/* ============================ MOUSE (real cm, scaled ×100 by s) ============================ */
const mouseFurTex = () => tabbyTex("mouseFur", "#a89a8c", "rgba(120,104,92,0.25)", 3);
const mouseFur = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.92, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color("#e8dccc") });
const mousePink = new THREE.MeshStandardMaterial({ color: "#e8a3a0", roughness: 0.55 });
const mouseEar = new THREE.MeshPhysicalMaterial({ color: "#e6a7a0", roughness: 0.5, transmission: 0.0, sheen: 0.5, sheenColor: new THREE.Color("#ffd0c8") });
const bead = new THREE.MeshPhysicalMaterial({ color: "#060606", roughness: 0.02, clearcoat: 1 });
const whisker = new THREE.MeshStandardMaterial({ color: "#f4efe6", roughness: 0.6 });
/** Faces +z. flop 0..1 = legs give out; sniff 0..1 nose twitch. */
export const Mouse: React.FC<{ position: V3; heading: number; s: number; walk: number; moving: number; flop: number; sniff: number; t: number }> = ({ position, heading, s, walk, moving, flop, sniff, t }) => {
  if (!mouseFur.map) {
    mouseFur.map = mouseFurTex();
    mouseFur.needsUpdate = true;
  }
  const bob = Math.abs(Math.sin(walk)) * 0.002 * moving;
  const by = lerp(0.022, 0.015, flop) + bob;
  const sq = lerp(1, 0.78, flop);
  const tw = Math.sin(t * 38) * 0.0012 * sniff;
  const splay = lerp(1, 1.9, flop);
  const feet = ([
    [1, 0.028],
    [-1, 0.028],
    [1, -0.028],
    [-1, -0.028],
  ] as const).map(([sd, z], i) => {
    const ph = walk + (i === 0 || i === 3 ? 0 : Math.PI);
    return <Ball key={i} p={[sd * 0.014 * splay, 0.003, z + Math.sin(ph) * 0.008 * moving]} s={[0.006, 0.003, 0.009]} m={mousePink} />;
  });
  const tail: V3[] = [
    [0, 0.014, -0.042],
    [0.012, 0.004, -0.075],
    [0.03, 0.002, -0.11 + Math.sin(t * 2) * 0.004],
    [0.01, 0.002, -0.15],
    [-0.02, 0.002, -0.17 + Math.sin(t * 2.6) * 0.006],
  ];
  return (
    <group position={position} rotation={[0, heading, 0]} scale={s}>
      <group rotation={[0, 0, flop * 0.08]}>
        <Ball z p={[0, by, -0.005]} s={[0.022 * lerp(1, 1.15, flop), 0.02 * sq, 0.042]} m={mouseFur} />
        <group position={[0, by + 0.006 - flop * 0.006, 0.04]} rotation={[flop * 0.15, Math.sin(t * 1.4) * 0.1 * sniff, 0]}>
          <Ball z p={[0, 0, 0]} s={[0.016, 0.0155, 0.022]} m={mouseFur} />
          <mesh geometry={cone} material={mouseFur} position={[0, -0.002, 0.024]} rotation={[Math.PI / 2, 0, 0]} scale={[0.0095, 0.018, 0.0085]} castShadow />
          <Ball p={[0, -0.002 + tw, 0.034]} s={[0.0035, 0.003, 0.003]} m={mousePink} />
          {[-1, 1].map((sd) => (
            <group key={sd}>
              <Ball p={[sd * 0.0105, 0.006, 0.014]} s={[0.0042, 0.0045, 0.004]} m={bead} />
              <group position={[sd * 0.012, 0.017, -0.004]} rotation={[0.25, sd * 0.5, sd * -0.35]}>
                <Ball p={[0, 0, 0]} s={[0.012, 0.012, 0.0025]} m={mouseFur} />
                <Ball p={[0, 0, 0.0012]} s={[0.0095, 0.0095, 0.0018]} m={mouseEar} shadow={false} />
              </group>
              {[-1, 0, 1].map((k) => (
                <Limb key={k} a={[sd * 0.004, -0.003, 0.03]} b={[sd * (0.034 + sniff * 0.003 * Math.sin(t * 30 + k)), -0.004 + k * 0.005 + tw, 0.028 - k * 0.003]} r={0.0004} m={whisker} />
              ))}
            </group>
          ))}
        </group>
        {feet}
        <Tube pts={tail} r={0.0028} m={mousePink} key2={`tail${Math.round(t * 60)}`} />
      </group>
    </group>
  );
};

/* ============================ CAT (real metres, scaled ×100 by s) ============================ */
const catTex = () => tabbyTex("catFur", "#d68a42", "rgba(160,86,36,0.55)", 11);
const catHeadTex = () => tabbyTex("catHead", "#da9048", "rgba(166,90,38,0.6)", 5);
const catFur = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.9, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color("#ffc890") });
const catHead = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.9, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color("#ffc890") });
const catCream = new THREE.MeshPhysicalMaterial({ color: "#f3dcc0", roughness: 0.92, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color("#fff0dc") });
const catPink = new THREE.MeshStandardMaterial({ color: "#e48d8f", roughness: 0.5 });
const catBean = new THREE.MeshStandardMaterial({ color: "#d9707c", roughness: 0.45, emissive: "#ff7a90", emissiveIntensity: 0.35 });
const catIris = new THREE.MeshPhysicalMaterial({ color: "#c9d64a", roughness: 0.05, clearcoat: 1, emissive: "#d7ff4a", emissiveIntensity: 0 });
const catPupil = new THREE.MeshBasicMaterial({ color: "#020202" });
const catWhisk = new THREE.MeshStandardMaterial({ color: "#fbf6ee", roughness: 0.5 });

type Part = { p: V3; s: V3 };
type CatPose = { haunch: Part; body: Part; chest: Part; head: V3; legTop: V3; legX: number; paw: V3; back: V3; tail: V3[] };
const LOAF: CatPose = {
  haunch: { p: [0, 0.08, -0.13], s: [0.1, 0.08, 0.1] },
  body: { p: [0, 0.088, -0.02], s: [0.105, 0.088, 0.17] },
  chest: { p: [0, 0.08, 0.1], s: [0.088, 0.078, 0.085] },
  head: [0, 0.125, 0.2],
  legTop: [0, 0.03, 0.16],
  legX: 0.04,
  paw: [0, 0.012, 0.19],
  back: [0.07, 0.015, -0.08],
  tail: [
    [0, 0.06, -0.22],
    [0.08, 0.025, -0.22],
    [0.125, 0.02, -0.08],
    [0.12, 0.02, 0.08],
    [0.06, 0.02, 0.17],
  ],
};
const SIT: CatPose = {
  haunch: { p: [0, 0.085, -0.075], s: [0.1, 0.085, 0.1] },
  body: { p: [0, 0.16, -0.02], s: [0.088, 0.125, 0.085] },
  chest: { p: [0, 0.19, 0.045], s: [0.072, 0.1, 0.06] },
  head: [0, 0.33, 0.06],
  legTop: [0, 0.17, 0.065],
  legX: 0.035,
  paw: [0, 0.012, 0.1],
  back: [0.08, 0.012, 0.0],
  tail: [
    [0, 0.03, -0.16],
    [0.09, 0.012, -0.12],
    [0.13, 0.012, 0.0],
    [0.11, 0.012, 0.1],
    [0.04, 0.012, 0.15],
  ],
};
const HUNT: CatPose = {
  haunch: { p: [0, 0.105, -0.1], s: [0.1, 0.085, 0.1] },
  body: { p: [0, 0.1, 0.0], s: [0.09, 0.08, 0.15] },
  chest: { p: [0, 0.085, 0.1], s: [0.078, 0.07, 0.075] },
  head: [0, 0.12, 0.2],
  legTop: [0, 0.07, 0.12],
  legX: 0.045,
  paw: [0, 0.012, 0.2],
  back: [0.08, 0.012, -0.08],
  tail: [
    [0, 0.12, -0.18],
    [0.0, 0.14, -0.26],
    [0.02, 0.12, -0.33],
    [0.05, 0.07, -0.37],
    [0.07, 0.03, -0.38],
  ],
};
const mixPart = (a: Part, b: Part, k: number): Part => ({ p: lerpV(a.p, b.p, k), s: lerpV(a.s, b.s, k) });
const mixPose = (a: CatPose, b: CatPose, k: number): CatPose => ({
  haunch: mixPart(a.haunch, b.haunch, k),
  body: mixPart(a.body, b.body, k),
  chest: mixPart(a.chest, b.chest, k),
  head: lerpV(a.head, b.head, k),
  legTop: lerpV(a.legTop, b.legTop, k),
  legX: lerp(a.legX, b.legX, k),
  paw: lerpV(a.paw, b.paw, k),
  back: lerpV(a.back, b.back, k),
  tail: a.tail.map((p, i) => lerpV(p, b.tail[i], k)),
});

export type CatState = {
  raise: number; // loaf only: lift the head high
  up: number; // 0 loaf .. 1 sit
  hunt: number; // 0..1 crouch to pounce
  yaw: number; // head turn
  pitch: number; // head nod (+ = down)
  eyes: number; // 0 closed .. 1 open
  dilate: number; // 0 slit .. 1 round
  glow: number; // eye shine in the dark
  breathe: number; // 0..1 phase amount
  wiggle: number; // butt wiggle
  ears: number; // 0 flat .. 1 up
  tailFlick: number;
};
/** Faces +z. Built at real size; s=100 makes it 40 m tall sitting. */
export const Cat: React.FC<{ position: V3; heading: number; s: number; st: CatState; t: number }> = ({ position, heading, s, st, t }) => {
  if (!catFur.map) {
    catFur.map = catTex();
    catHead.map = catHeadTex();
    catFur.needsUpdate = catHead.needsUpdate = true;
  }
  const P = mixPose(mixPose(LOAF, SIT, st.up), HUNT, st.hunt);
  const br = 1 + (0.06 - 0.03 * st.up) * st.breathe * Math.sin(t * 2.1);
  const wig = Math.sin(t * 14) * 0.012 * st.wiggle;
  const flick = Math.sin(t * 5) * 0.03 * st.tailFlick;
  const tail = P.tail.map((p, i) => [p[0] + (i > 1 ? flick * i * 0.4 : 0), p[1], p[2]] as V3);
  const eyeOpen = Math.max(0.06, st.eyes);
  catIris.emissiveIntensity = st.glow * 2.4;
  const pupW = 0.016 * (0.14 + 0.82 * st.dilate);
  return (
    <group position={position} rotation={[0, heading, 0]} scale={s}>
      <group position={[wig, 0, 0]}>
        <Ball p={P.haunch.p} s={[P.haunch.s[0] * br, P.haunch.s[1] * br, P.haunch.s[2]]} m={catFur} z />
      </group>
      <Ball p={P.body.p} s={[P.body.s[0] * br, P.body.s[1] * br, P.body.s[2]]} m={catFur} z />
      <Ball p={P.chest.p} s={P.chest.s} m={catCream} />
      {st.raise > 0.01 && <Ball p={[0, 0.13 + st.raise * 0.07, 0.15 - st.raise * 0.01]} s={[0.07, 0.07 + st.raise * 0.05, 0.075]} m={catFur} r={[-0.5 * st.raise, 0, 0]} />}
      {/* front legs + paws */}
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <Limb a={[sd * P.legX, P.legTop[1], P.legTop[2]]} b={[sd * P.legX, P.paw[1] + 0.01, P.paw[2] - 0.01]} r={0.021} r2={0.018} m={catFur} />
          <Ball p={[sd * P.legX, P.paw[1], P.paw[2]]} s={[0.023, 0.014, 0.03]} m={catCream} />
          <Ball p={[sd * P.back[0], P.back[1], P.back[2]]} s={[0.026, 0.015, 0.048]} m={catFur} />
        </group>
      ))}
      <Tube pts={tail} r={0.02} m={catFur} key2={tail.map((p) => p.map((x) => x.toFixed(3)).join(",")).join("|")} />
      {/* head */}
      <group position={[P.head[0], P.head[1] + st.raise * 0.15, P.head[2] - st.raise * 0.04]} rotation={[st.pitch, st.yaw, 0]}>
        <Ball p={[0, 0, 0]} s={[0.068, 0.06, 0.062]} m={catHead} />
        {[-1, 1].map((sd) => (
          <group key={sd}>
            <Ball p={[sd * 0.032, -0.02, 0.03]} s={[0.04, 0.032, 0.035]} m={catHead} />
            {/* ear */}
            <group position={[sd * 0.04, 0.045, -0.005]} rotation={[lerp(0.9, 0.05, st.ears), 0, sd * lerp(-1.1, -0.32, st.ears)]}>
              <mesh geometry={cone} material={catHead} position={[0, 0.025, 0]} scale={[0.029, 0.055, 0.014]} castShadow />
              <mesh geometry={cone} material={catPink} position={[0, 0.022, 0.006]} scale={[0.019, 0.042, 0.007]} />
            </group>
            {/* eye */}
            <group position={[sd * 0.026, 0.006, 0.05]} rotation={[0, sd * 0.32, 0]}>
              <Ball p={[0, 0, 0]} s={[0.0165, 0.0165 * eyeOpen, 0.012]} m={catIris} shadow={false} />
              <Ball p={[0, 0, 0.0098]} s={[pupW, 0.0145 * eyeOpen, 0.003]} m={catPupil} shadow={false} />
              <Ball p={[0, 0.0175 * (1 - eyeOpen) + 0.002, 0.002]} s={[0.019, 0.016 * (1 - eyeOpen) + 0.001, 0.0135]} m={catHead} shadow={false} />
            </group>
            {[-1, 0, 1].map((k) => (
              <Limb key={k} a={[sd * 0.016, -0.024, 0.062]} b={[sd * 0.11, -0.016 + k * 0.012 + Math.sin(t * 3 + k) * 0.002, 0.06 - k * 0.008]} r={0.0007} m={catWhisk} />
            ))}
          </group>
        ))}
        <Ball p={[0, -0.024, 0.055]} s={[0.03, 0.02, 0.018]} m={catCream} />
        <Ball p={[0, -0.04, 0.045]} s={[0.018, 0.012, 0.015]} m={catCream} />
        <Ball p={[0, -0.008, 0.068]} s={[0.009, 0.006, 0.006]} m={catPink} />
      </group>
    </group>
  );
};
/** The paw that comes down at the end: seen from below, toe beans and all. Built at real size. */
export const Paw: React.FC<{ position: V3; s: number }> = ({ position, s }) => (
  <group position={position} scale={s}>
    <Limb a={[0, 0.02, 0]} b={[0, 0.3, -0.05]} r={0.024} r2={0.021} m={catFur} />
    <Ball p={[0, 0.012, 0]} s={[0.032, 0.02, 0.036]} m={catCream} />
    <Ball p={[0, -0.006, -0.004]} s={[0.014, 0.004, 0.012]} m={catBean} />
    {[-1.5, -0.5, 0.5, 1.5].map((k) => (
      <Ball key={k} p={[k * 0.0115, -0.004, 0.016 + (Math.abs(k) < 1 ? 0.006 : 0)]} s={[0.0055, 0.003, 0.0065]} m={catBean} />
    ))}
  </group>
);

/* ============================ ELEPHANT (real metres, scaled by s) ============================ */
const eleTex = () =>
  drawTex("eleSkin", 512, 512, (g) => {
    g.fillStyle = "#8e8984";
    g.fillRect(0, 0, 512, 512);
    const r = rng(77);
    for (let k = 0; k < 2200; k++) {
      g.strokeStyle = `rgba(40,36,34,${0.08 + r() * 0.12})`;
      g.lineWidth = 1 + r() * 2;
      const x = r() * 512;
      const y = r() * 512;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 8, x + (r() - 0.5) * 50, y + (r() - 0.5) * 10);
      g.stroke();
    }
  });
const eleSkin = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1 });
const ivory = new THREE.MeshStandardMaterial({ color: "#efe6d2", roughness: 0.5 });
/** Faces +x. collapse 0..1: legs buckle, front first. */
export const Elephant: React.FC<{ position: V3; heading: number; s: number; walk: number; collapse: number }> = ({ position, heading, s, walk, collapse }) => {
  if (!eleSkin.map) {
    eleSkin.map = eleTex();
    eleSkin.needsUpdate = true;
  }
  const front = Math.min(1, collapse * 1.6);
  const rear = Math.max(0, collapse * 1.6 - 0.6);
  const legH = (k: number) => lerp(2.0, 0.35, k);
  const fH = legH(front);
  const rH = legH(rear);
  const bodyY = (x: number) => lerp(rH, fH, (x + 1.3) / 2.6) + 0.35;
  const tilt = Math.atan2(rH - fH, 2.6);
  const legs = ([
    [1.3, 0.6, 0],
    [1.3, -0.6, Math.PI],
    [-1.3, 0.6, Math.PI],
    [-1.3, -0.6, 0],
  ] as const).map(([x, z, ph], i) => {
    const k = x > 0 ? front : rear;
    const h = x > 0 ? fH : rH;
    const sw = Math.sin(walk + ph) * 0.35 * (1 - collapse);
    const kneeOut = k * 0.7;
    return (
      <group key={i} position={[x, 0, z]}>
        <Limb a={[sw, 0, z * kneeOut]} b={[0, h + 0.3, 0]} r={0.42} r2={0.4} m={eleSkin} />
        <Ball p={[sw, 0.1, z * kneeOut]} s={[0.48, 0.14, 0.48]} m={eleSkin} />
      </group>
    );
  });
  return (
    <group position={position} rotation={[0, heading, 0]} scale={s}>
      {legs}
      <group position={[0, bodyY(0), 0]} rotation={[0, 0, -tilt]}>
        <Ball p={[0, 0.55, 0]} s={[2.05, 1.3, 1.15]} m={eleSkin} />
        <group position={[2.0, 0.95, 0]}>
          <Ball p={[0, 0, 0]} s={[0.85, 0.95, 0.78]} m={eleSkin} />
          {[-1, 1].map((sd) => (
            <group key={sd}>
              <Ball p={[-0.45, 0.1, sd * 0.78]} s={[0.75, 1.05, 0.09]} m={eleSkin} r={[0, sd * 0.25, 0]} />
              <Ball p={[0.52, 0.2, sd * 0.55]} s={[0.06, 0.06, 0.06]} m={bead} />
              <Tube pts={[[0.6, -0.55, sd * 0.3], [1.05, -0.9, sd * 0.38], [1.4, -0.75, sd * 0.42]]} r={0.12} m={ivory} key2="tusk" />
            </group>
          ))}
          <Tube pts={[[0.7, -0.2, 0], [1.0, -0.9, 0], [1.05, -1.7, 0], [1.0, -2.3 + collapse * 0.8, 0], [1.2, -2.5 + collapse * 0.9, 0]]} r={0.32} m={eleSkin} key2={`trunk${collapse.toFixed(2)}`} />
        </group>
        <Limb a={[-2.0, 0.9, 0]} b={[-2.25, -0.3, 0]} r={0.06} m={eleSkin} />
      </group>
    </group>
  );
};
