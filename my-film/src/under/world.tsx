/* Pip's bedroom: a tall bed with a dark gap under it, a quilt that behaves like cloth, and three kinds of light (moon, morning, lamp). */
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Sun } from "../core/rig";
import { V3, clamp01, hash, lerp, smooth, win } from "../kit";
import { Glow, RoomLight } from "../kit/fx";
import { BALL, BOX, CYL, rbox, std } from "../kit/room";
import { smallCloth } from "./monster";

export const TOP = 0.95, HW = 0.62, FOOT = 0.5, HEAD = -1.3, PZ = -0.72;
export const PIP: V3 = [0, TOP + 0.34, PZ];
const vn2 = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), h = (a: number, b: number) => hash(a * 12.7 + b * 78.2 + 3);
  return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v) - 0.5;
};

/* ---------- textures ---------- */
const canvas = (w: number, h: number, f: (x: CanvasRenderingContext2D) => void, rep?: [number, number]) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
};
const quilt = () => canvas(1024, 1024, (x) => {
  const cols = ["#2f6fb5", "#e9d9b4", "#d9574a", "#4a9c8c", "#f0b34a", "#5b56a8"];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const c = cols[(i * 2 + j * 3 + ((i * j) % 3)) % 6];
    x.fillStyle = c; x.fillRect(i * 128, j * 128, 128, 128);
    x.fillStyle = "rgba(255,255,255,0.20)";
    const k = (i + j * 2) % 3;
    if (k === 0) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { x.beginPath(); x.arc(i * 128 + 24 + a * 40, j * 128 + 24 + b * 40, 9, 0, 7); x.fill(); }
    if (k === 1) for (let a = 0; a < 4; a++) x.fillRect(i * 128 + a * 32 + 6, j * 128, 12, 128);
    x.strokeStyle = "rgba(255,255,255,0.75)"; x.lineWidth = 3; x.setLineDash([12, 9]); x.strokeRect(i * 128 + 8, j * 128 + 8, 112, 112); x.setLineDash([]);
    x.strokeStyle = "rgba(0,0,0,0.28)"; x.lineWidth = 4; x.strokeRect(i * 128, j * 128, 128, 128);
  }
});
const paperTex = () => canvas(512, 512, (x) => {
  x.fillStyle = "#5c7fb4"; x.fillRect(0, 0, 512, 512);
  x.fillStyle = "#6488bd"; for (let i = 0; i < 4; i++) x.fillRect(i * 128, 0, 64, 512);
  x.fillStyle = "#c9d9f2";
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const cx = i * 128 + (j % 2 ? 32 : 96), cy = j * 128 + 64; x.beginPath(); for (let a = 0; a < 10; a++) { const r = a % 2 ? 5 : 12, q = (a * Math.PI) / 5; x.lineTo(cx + r * Math.sin(q), cy - r * Math.cos(q)); } x.fill(); }
}, [5, 2.4]);
const floorTex = () => canvas(512, 512, (x) => {
  for (let i = 0; i < 8; i++) { x.fillStyle = ["#8a5a35", "#7c4f2d", "#936140", "#80532f"][i % 4]; x.fillRect(i * 64, 0, 64, 512); x.fillStyle = "rgba(40,18,6,.55)"; x.fillRect(i * 64, 0, 3, 512); for (let k = 0; k < 12; k++) { x.fillStyle = "rgba(50,25,8,.14)"; x.fillRect(i * 64 + 6 + hash(i * 9 + k) * 50, hash(i + k * 7) * 512, 2, 60 + 120 * hash(k)); } }
}, [4, 4]);
let T: { quilt: THREE.Texture; paper: THREE.Texture; floor: THREE.Texture } | null = null;
const tex = () => (T ??= { quilt: quilt(), paper: paperTex(), floor: floorTex() });

const wood = std("#9c5f35", 0.5), woodD = std("#7a4526", 0.55), sheet = std("#efe9dc", 0.9), pillowM = std("#fbf6ea", 0.95), brass = std("#d9a441", 0.3, 0.8), dark = std("#0c0a14", 1);
const frameGeo = rbox(2 * HW + 0.1, 0.17, FOOT - HEAD + 0.06, 0.04), matGeo = rbox(2 * HW, 0.24, FOOT - HEAD, 0.09), headGeo = rbox(2 * HW + 0.2, 0.95, 0.1, 0.05), pillowGeo = rbox(0.98, 0.3, 0.5, 0.14), nightGeo = rbox(0.5, 0.66, 0.46, 0.04), drawer = rbox(0.4, 0.2, 0.03, 0.015);

/* ---------- the quilt ---------- */
export type Quilt = {
  /** metres it has slid off the bed toward +x */
  slide?: number;
  /** 1 = Pip's sticking-out foot is under it, 0 = the hem sits above the foot */
  tuck?: number;
  /** yank toward the foot of the bed */
  tug?: number;
  /** -z..: how far down the top edge is (0 = up to the chin) */
  down?: number;
  /** 0 = no legs under it */
  legs?: number;
  wide?: number;
  breathe?: number;
};
const DROP = TOP - 0.03, R = 0.07;
export const quiltAt = (s: number, v: number, q: Quilt, t: number): V3 => {
  const ss = s + (q.slide ?? 0), a = Math.abs(ss), sg = Math.sign(ss) || 1, hw = HW - 0.02;
  let x = ss, y = TOP, on = 1;
  if (a > hw) {
    const o = a - hw, arc = R * 1.5708;
    if (o < arc) { const th = o / R; x = sg * (hw + R * Math.sin(th)); y = TOP - R * (1 - Math.cos(th)); on = 1 - smooth(o / arc) * 0.9; }
    else if (o < DROP) { x = sg * (hw + R + 0.02 * smooth((o - arc) / 0.2)); y = TOP - R - (o - arc); on = 0.1; }
    else { x = sg * (hw + R + 0.02 + (o - DROP) * 0.8); y = 0.025 + 0.05 * Math.exp(-(o - DROP) * 6); on = 0; }
  }
  const tug = q.tug ?? 0, body = clamp01(1 - (Math.abs(ss) / 0.5) ** 2) * on;
  const ze = PZ + 0.1 + (q.down ?? 0) + 0.3 * Math.sqrt(body) + tug * 0.6, zf = FOOT - 0.02 + tug * 0.3;
  const z = lerp(ze, zf, v);
  const br = 0.006 * Math.sin(t * 2.2) * (q.breathe ?? 1);
  const chest = (0.21 + br) * Math.exp(-((ss / 0.4) ** 2) * 1.1) * (1 - smooth(clamp01((v - 0.02) / 0.42)));
  const ridge = (c: number, w: number) => Math.exp(-(((ss - c) / w) ** 4));
  const feet = (k: number) => 0.055 + 0.30 * k * smooth(clamp01((v - 0.42) / 0.26)) * (1 - 0.8 * smooth(clamp01((v - 0.8) / 0.2)));
  const legs = Math.max(ridge(-0.17, 0.165) * feet(1), ridge(0.17, 0.165) * feet(q.tuck ?? 0)) * smooth(clamp01(v / 0.2)) * (q.legs ?? 1);
  const wr = 0.05 * vn2(s * 5 + 3, v * 4 + 1) + 0.022 * vn2(s * 13, v * 9 + 7) + 0.03 * Math.abs(tug) * 6 * vn2(s * 9, v * 3);
  const roll = 0.022 * Math.exp(-v * 26); // a turned-over top hem
  const h = on * (0.035 + chest + legs + wr * 0.8 + roll);
  const fold = (1 - on) * (0.024 + 0.022 * Math.sin(v * 21 + 1) + 0.03 * (vn2(v * 6, s * 2) + 0.5));
  return [x + sg * fold, y + Math.max(0.02 * on, h) + (y < 0.1 ? Math.abs(fold) * 1.2 : 0), z];
};
const NU = 84, NV = 60;
export const QuiltMesh: React.FC<{ t: number; q: Quilt }> = ({ t, q }) => {
  const g = useMemo(() => new THREE.PlaneGeometry(1, 1, NU, NV), []);
  const m = useMemo(() => new THREE.MeshPhysicalMaterial({ map: tex().quilt, roughness: 0.95, side: THREE.DoubleSide, sheen: 0.35, sheenRoughness: 0.7, sheenColor: new THREE.Color("#cfd8ff") }), []);
  useLayoutEffect(() => {
    const p = g.attributes.position as THREE.BufferAttribute, W = (q.wide ?? 1) * 0.98;
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) p.setXYZ(j * (NU + 1) + i, ...quiltAt((i / NU * 2 - 1) * W, j / NV, q, t));
    p.needsUpdate = true; g.computeVertexNormals();
  });
  return <mesh geometry={g} material={m} castShadow receiveShadow frustumCulled={false} />;
};
/** a strip of tape laid across the bed: sampled off the quilt so it hugs every bump */
const tapeM = new THREE.MeshPhysicalMaterial({ color: "#d5dae2", roughness: 0.38, metalness: 0.15, clearcoat: 0.5, side: THREE.DoubleSide });
export const Tape: React.FC<{ t: number; q: Quilt; v0: number; v1: number; k: number; w?: number }> = ({ t, q, v0, v1, k, w = 0.06 }) => {
  const g = useMemo(() => new THREE.PlaneGeometry(1, 1, 60, 1), []);
  useLayoutEffect(() => {
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j < 2; j++) for (let i = 0; i <= 60; i++) { const s = lerp(-0.86, lerp(-0.86, 0.86, k), i / 60), v = lerp(v0, v1, (s + 0.86) / 1.72) + (j - 0.5) * w, c = quiltAt(s, v, q, t); p.setXYZ(j * 61 + i, c[0] * 1.012, c[1] + 0.012, c[2]); }
    p.needsUpdate = true; g.computeVertexNormals();
  });
  const se = lerp(-0.86, 0.86, k), e = quiltAt(se, lerp(v0, v1, k), q, t); // the roll runs ahead of the strip
  return k <= 0.01 ? null : (
    <>
      <mesh geometry={g} material={tapeM} castShadow receiveShadow frustumCulled={false} />
      {k < 0.985 && <group position={[e[0], e[1] + 0.075, e[2]]} rotation={[0, 0, -se * 12]}><mesh geometry={rollGeo} material={tapeM} castShadow /><mesh geometry={coreGeo} material={cardM} /></group>}
    </>
  );
};
const rollGeo = new THREE.TorusGeometry(0.056, 0.024, 12, 36); rollGeo.scale(1, 1, 2.4);
const coreGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.12, 28, 1, true); coreGeo.rotateX(Math.PI / 2);
const cardM = new THREE.MeshStandardMaterial({ color: "#a8743e", roughness: 0.9, side: THREE.DoubleSide });

/* ---------- Pip's bare feet ---------- */
const skin = new THREE.MeshPhysicalMaterial({ color: "#ff7a12", roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4, sheen: 0.4, sheenColor: new THREE.Color("#ffb070") });
const sole = new THREE.MeshPhysicalMaterial({ color: "#ff9d4d", roughness: 0.55, sheen: 0.5, sheenColor: new THREE.Color("#ffd2a0") });
const limb = new THREE.MeshStandardMaterial({ color: "#2b2026", roughness: 0.55 });
export type Leg = { side: number; ankle: V3; /** toe curl 0..1 */ curl?: number; pitch?: number; yaw?: number; knee?: number; hip?: V3 };
export const BareLeg: React.FC<{ l: Leg }> = ({ l }) => {
  const hip: V3 = l.hip ?? [l.side * 0.15, TOP + 0.1, PZ + 0.24];
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...hip), new THREE.Vector3((hip[0] + l.ankle[0]) / 2, (hip[1] + l.ankle[1]) / 2 + (l.knee ?? -0.1), (hip[2] + l.ankle[2]) / 2), new THREE.Vector3(...l.ankle)), 20, 0.034, 10), [hip[0], hip[1], hip[2], l.ankle[0], l.ankle[1], l.ankle[2], l.knee]);
  const c = l.curl ?? 0;
  return (
    <>
      <mesh geometry={geo} material={limb} castShadow />
      {/* foot: heel down, toes up, sole toward +z */}
      <group position={l.ankle} rotation={[l.pitch ?? 0, l.yaw ?? 0, -l.side * 0.1]} scale={1.28}>
        <mesh geometry={BALL} material={skin} position={[0, -0.012, 0.012]} scale={[0.072, 0.072, 0.062]} castShadow />
        <mesh geometry={BALL} material={skin} position={[0, 0.075, 0.02]} scale={[0.088, 0.115, 0.05]} castShadow receiveShadow />
        <mesh geometry={BALL} material={sole} position={[0, 0.088, 0.036]} scale={[0.074, 0.074, 0.044]} receiveShadow />
        <mesh geometry={BALL} material={sole} position={[0, -0.012, 0.03]} scale={[0.054, 0.054, 0.052]} receiveShadow />
        {[-0.062, -0.014, 0.032, 0.068].map((x, i) => { const r = [0.034, 0.028, 0.025, 0.022][i]; return <group key={i} position={[x * -l.side, 0.168 - i * 0.012 - (i === 0 ? 0.004 : 0), 0.022]} rotation={[0.2 + 1.3 * c, 0, 0]}><mesh geometry={BALL} material={skin} position={[0, r * 0.75, 0]} scale={[r, r * 1.3, r]} castShadow /></group>; })}
      </group>
    </>
  );
};

/* ---------- Pip's eyelids: a clean straight edge at any height (0 open .. 1 shut) ---------- */
const lidMat = new THREE.MeshPhysicalMaterial({ color: "#ec6c0a", roughness: 0.5 });
const lash = (() => { const pts = Array.from({ length: 15 }).map((_, i) => { const x = (i / 14 - 0.5) * 0.19, y = -0.075 + 5.2 * x * x; return new THREE.Vector3(x, y, 0.152 * Math.sqrt(Math.max(0.05, 1 - (x / 0.1475) ** 2 - (y / 0.178) ** 2)) + 0.002); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.0075, 8); })();
const lashM = new THREE.MeshStandardMaterial({ color: "#5a2208", roughness: 0.7 });
export const PipLids: React.FC<{ k: number; tilt?: number }> = ({ k, tilt = 0 }) => k <= 0.02 ? null : (
  <>{[-1, 1].map((q) => <group key={q} position={[q * 0.15, 0.12, 0.37]} rotation={[0, q * 0.18, 0]}><mesh material={lidMat} rotation={[0, 0, -q * tilt]} scale={[0.1475, 0.178, lerp(0.1295, 0.15, smooth(win(k, 0.35, 0.8)))]}><sphereGeometry args={[1, 40, 24, 0, Math.PI * 2, 0, lerp(0.5, 2.55, k)]} /></mesh>{k > 0.9 && <mesh geometry={lash} material={lashM} />}</group>)}</>
);

/* ---------- things ---------- */
const fluff = std("#a8703f", 0.95), fluffL = std("#e2bd8d", 0.95), black = std("#17100c", 0.3), redM = new THREE.MeshPhysicalMaterial({ color: "#e0203a", roughness: 0.45, sheen: 1, sheenColor: new THREE.Color("#ff9aa8") });
export const Teddy: React.FC<{ at: V3; rot?: V3; s?: number }> = ({ at, rot = [0, 0, 0], s = 1 }) => (
  <group position={at} rotation={rot} scale={s}>
    <mesh geometry={BALL} material={fluff} position={[0, 0.1, 0]} scale={[0.1, 0.11, 0.09]} castShadow receiveShadow />
    <mesh geometry={BALL} material={fluffL} position={[0, 0.1, 0.04]} scale={[0.065, 0.075, 0.06]} />
    <mesh geometry={BALL} material={fluff} position={[0, 0.265, 0.01]} scale={[0.098, 0.088, 0.086]} castShadow />
    <mesh geometry={BALL} material={fluffL} position={[0, 0.245, 0.078]} scale={[0.044, 0.035, 0.034]} /><mesh geometry={BALL} material={black} position={[0, 0.262, 0.108]} scale={[0.015, 0.011, 0.01]} />
    {[-1, 1].map((q) => <group key={q}><mesh geometry={BALL} material={fluff} position={[q * 0.075, 0.335, 0]} scale={[0.036, 0.036, 0.022]} castShadow /><mesh geometry={BALL} material={black} position={[q * 0.036, 0.285, 0.082]} scale={0.0115} /><mesh geometry={BALL} material={fluff} position={[q * 0.115, 0.13, 0.03]} rotation={[0, 0, q * 0.9]} scale={[0.036, 0.07, 0.036]} castShadow /><mesh geometry={BALL} material={fluff} position={[q * 0.065, 0.025, 0.085]} scale={[0.042, 0.042, 0.06]} castShadow /><mesh geometry={BALL} material={fluffL} position={[q * 0.065, 0.025, 0.128]} scale={[0.026, 0.026, 0.02]} /></group>)}
    <mesh geometry={BALL} material={redM} position={[0.03, 0.185, 0.07]} scale={[0.034, 0.02, 0.014]} rotation={[0, 0, 0.3]} /><mesh geometry={BALL} material={redM} position={[-0.03, 0.185, 0.07]} scale={[0.034, 0.02, 0.014]} rotation={[0, 0, -0.3]} />
  </group>
);
const ribbonM = new THREE.MeshPhysicalMaterial({ color: "#ef2f3f", roughness: 0.42, sheen: 0.8, sheenColor: new THREE.Color("#ffc0c0"), clearcoat: 0.3 }), ribbonD = new THREE.MeshStandardMaterial({ color: "#8d0f22", roughness: 0.7 });
export const Bow: React.FC<{ at: V3; s?: number; k?: number }> = ({ at, s = 1, k = 1 }) => (
  <group position={at} scale={s * k}>
    {[-1, 1].map((q) => (
      <group key={q}>
        <group position={[q * 0.074, 0.024, 0.004]} rotation={[0, 0, q * 0.32]}>
          <mesh geometry={BALL} material={ribbonM} scale={[0.066, 0.045, 0.026]} castShadow />
          <mesh geometry={BALL} material={ribbonD} position={[q * 0.008, 0, 0.012]} scale={[0.036, 0.02, 0.0175]} />
        </group>
        <mesh geometry={BALL} material={ribbonM} position={[q * 0.036, -0.056, 0.002]} rotation={[0, 0, q * 0.55]} scale={[0.021, 0.062, 0.008]} castShadow />
      </group>
    ))}
    <mesh geometry={BALL} material={ribbonM} position={[0, 0.004, 0.016]} scale={[0.026, 0.029, 0.024]} castShadow />
  </group>
);
const plank = rbox(0.34, 0.03, 0.19, 0.008), steel = std("#c8ced8", 0.25, 0.9), cheese = std("#ffc93c", 0.5);
/** a mousetrap. arm 0 = set (folded back), 1 = sprung */
export const Trap: React.FC<{ at: V3; rot?: V3; arm: number; bow?: number; s?: number }> = ({ at, rot = [0, 0, 0], arm, bow = 0, s = 1 }) => (
  <group position={at} rotation={rot} scale={s}>
    <mesh geometry={plank} material={wood} castShadow receiveShadow />
    <mesh geometry={CYL} material={steel} position={[0, 0.026, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.017, 0.12, 0.017]} />
    {arm < 0.5 && <mesh position={[0.1, 0.035, 0]} rotation={[0, 0.4, 0]} material={cheese} castShadow><cylinderGeometry args={[0.042, 0.042, 0.035, 3]} /></mesh>}
    <group position={[0, 0.026, 0]} rotation={[0, 0, lerp(Math.PI * 0.965, 0.03, arm)]}>
      {[-1, 1].map((q) => <mesh key={q} geometry={CYL} material={steel} position={[0.07, 0, q * 0.068]} rotation={[0, 0, Math.PI / 2]} scale={[0.0055, 0.14, 0.0055]} castShadow />)}
      <mesh geometry={CYL} material={steel} position={[0.14, 0, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.0065, 0.142, 0.0065]} castShadow />
    </group>
    {bow > 0 && <><mesh geometry={BOX} material={redM} position={[0, 0, 0]} scale={[0.03, 0.042, 0.2]} /><mesh geometry={BOX} material={redM} position={[0, 0, 0]} scale={[0.36, 0.042, 0.03]} /><group position={[0, 0.045, 0]} rotation={[-Math.PI / 2 + 0.25, 0, 0]}><Bow at={[0, 0, 0]} s={1.05} k={bow} /></group></>}
  </group>
);
export const Torch: React.FC<{ at: V3; to: V3; k: number; beam?: number }> = ({ at, to, k, beam: bk = 0.3 }) => {
  const d = new THREE.Vector3(to[0] - at[0], to[1] - at[1], to[2] - at[2]); const L = d.length(); d.normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  const beam = useMemo(() => { const g = new THREE.CylinderGeometry(1, 0.12, 1, 40, 12, true); g.translate(0, 0.5, 0); const p = g.attributes.position as THREE.BufferAttribute, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const f = (1 - p.getY(i)) ** 1.4; c.set([f, f, f], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g; }, []);
  return (
    <group position={at} quaternion={q}>
      <mesh geometry={CYL} material={redM} position={[0, -0.03, 0]} scale={[0.034, 0.18, 0.034]} castShadow /><mesh geometry={CYL} material={steel} position={[0, 0.075, 0]} scale={[0.052, 0.05, 0.052]} castShadow />
      <mesh position={[0, 0.102, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.046, 28]} /><meshBasicMaterial color={new THREE.Color(3 * k, 2.7 * k, 1.9 * k)} /></mesh>
      {k > 0.02 && <mesh geometry={beam} position={[0, 0.1, 0]} scale={[0.42, L, 0.42]}><meshBasicMaterial color="#ffe9b0" vertexColors transparent opacity={bk * k} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>}
    </group>
  );
};
/** the small spare blanket: hangs from his hand, slides down the side of the bed */
export const SmallBlanket: React.FC<{ t: number; top: V3; w?: number; h?: number; swing?: number; bunch?: number }> = ({ t, top, w = 0.46, h = 0.5, swing = 0, bunch = 0.5 }) => {
  const g = useMemo(() => new THREE.PlaneGeometry(1, 1, 30, 24), []);
  useLayoutEffect(() => {
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j <= 24; j++) for (let i = 0; i <= 30; i++) { const u = i / 30 - 0.5, v = j / 24, ww = w * lerp(1 - 0.86 * bunch, 1, smooth(v ** 0.7)); p.setXYZ(j * 31 + i, 0.03 * Math.sin(u * 17 + v * 2) * (0.5 + v) + swing * v * v * 0.2, -v * h + 0.03 * Math.cos(u * 9) * (1 - v), -u * ww + 0.02 * Math.sin(v * 7 + t * 1.6)); }
    p.needsUpdate = true; g.computeVertexNormals();
  });
  return <mesh geometry={g} material={smallCloth()} position={top} castShadow receiveShadow frustumCulled={false} />;
};
/** dust that only shows where the light is */
export const Motes: React.FC<{ t: number; center: V3; box: V3; n?: number; color?: string; o?: number; size?: number }> = ({ t, center, box, n = 90, color = "#bcd2ff", o = 0.7, size = 0.006 }) => {
  const r = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const f = (k: number, s: number) => ((hash(i * 3.1 + k) + t * s) % 1 + 1) % 1 - 0.5;
      const sz = size * (0.4 + hash(i * 7)) * (0.55 + 0.45 * Math.sin(t * 1.7 + i));
      m.makeScale(sz, sz, sz).setPosition(center[0] + box[0] * f(1, 0.012 * (hash(i) - 0.5)) + 0.03 * Math.sin(t * 0.6 + i), center[1] + box[1] * f(2, -0.014 - 0.01 * hash(i + 4)), center[2] + box[2] * f(3, 0.01) + 0.03 * Math.cos(t * 0.5 + i * 2));
      r.current!.setMatrixAt(i, m);
    }
    r.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={r} args={[BALL, undefined, n]} frustumCulled={false}><meshBasicMaterial color={color} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} /></instancedMesh>;
};

/* ---------- the room ---------- */
export type Mood = { moon: number; day: number; lamp: number; face?: number };
const beamGeo = (() => { const g = new THREE.PlaneGeometry(1, 1, 1, 12); const p = g.attributes.position as THREE.BufferAttribute, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const f = clamp01(0.5 + p.getY(i)) ** 1.6; c.set([f, f, f], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g; })();
export const LAMP: V3 = [1.04, 1.1, -0.98];
export const Bedroom: React.FC<{ t: number; m: Mood; motes?: number; key2?: V3; children?: React.ReactNode }> = ({ t, m, motes = 1, key2, children }) => {
  const x = tex();
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ map: x.paper, roughness: 0.95 }), []);
  const floor = useMemo(() => new THREE.MeshStandardMaterial({ map: x.floor, roughness: 0.5 }), []);
  const { moon, day, lamp } = m;
  const lum = moon * 1 + day * 2 + lamp;
  wall.color.setScalar(lerp(1, 0.42, clamp01(moon)));
  const flick = 1 + 0.012 * Math.sin(t * 13) * lamp;
  return (
    <>
      <color attach="background" args={["#05060f"]} />
      <RoomLight k={0.05 * moon + 0.3 * day + 0.1 * lamp} />
      <hemisphereLight args={[day > 0.5 ? "#fff1dc" : lamp > 0.5 ? "#8f8fd0" : "#4766c9", day > 0.5 ? "#a8764a" : "#141033", 0.25 * moon + 0.8 * day + 0.34 * lamp]} />
      <Sun target={[0, 0.8, -0.2]} dir={[-1.15, 1.25, 0.9]} size={2.6} dist={9} color={day > 0.5 ? "#ffe2b0" : "#a3b9ff"} intensity={1.35 * moon + 2.3 * day + 0.35 * lamp} />
      {/* cold rim from behind so nothing melts into the wall */}
      <directionalLight position={[1.6, 2.6, -2.6]} color={day > 0.5 ? "#ffd9a0" : "#6f8cff"} intensity={1.9 * moon + 0.6 * day + 0.9 * lamp} />
      {lamp > 0.02 && <><pointLight position={[LAMP[0] - 0.02, LAMP[1] + 0.12, LAMP[2] + 0.12]} color="#ffae5c" intensity={3.6 * lamp * flick} distance={6} decay={1.7} /><pointLight position={[1.5, 1.35, 0.5]} color="#ff9e57" intensity={1.5 * lamp * flick} distance={4.5} decay={1.6} /></>}
      {key2 && <pointLight position={key2} color={lamp > 0.5 ? "#ffc58a" : "#a9c2ff"} intensity={m.face ?? 0.9} distance={3.2} decay={1.6} />}
      <mesh position={[0, 1.8, -1.55]} material={wall} receiveShadow><planeGeometry args={[9, 4.4]} /></mesh>
      <mesh position={[-2.9, 1.8, 0.4]} rotation={[0, Math.PI / 2, 0]} material={wall} receiveShadow><planeGeometry args={[7, 4.4]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={floor} receiveShadow><planeGeometry args={[9, 8]} /></mesh>
      <mesh geometry={BOX} material={sheet} position={[0, 0.09, -1.52]} scale={[9, 0.18, 0.05]} receiveShadow />
      <mesh position={[0.3, 0.008, 0.7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[1.25, 56]} /><meshStandardMaterial color="#b8473f" roughness={1} /></mesh>
      <mesh position={[0.3, 0.012, 0.7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><ringGeometry args={[0.92, 1.04, 56]} /><meshStandardMaterial color="#f0d9a8" roughness={1} /></mesh>
      {/* window on the back wall, moon or sun behind it */}
      <group position={[-0.86, 2.32, -1.53]}>
        <mesh geometry={BOX} material={sheet} scale={[0.98, 1.16, 0.08]} castShadow />
        <mesh position={[0, 0, 0.045]}><planeGeometry args={[0.84, 1.02]} /><meshBasicMaterial color={day > 0.5 ? new THREE.Color("#bfe6ff").multiplyScalar(1.5) : new THREE.Color("#1c3a86").multiplyScalar(0.9)} /></mesh>
        {day < 0.5 && <><mesh position={[0.12, 0.16, 0.05]}><circleGeometry args={[0.15, 40]} /><meshBasicMaterial color={new THREE.Color(1.9, 1.95, 2.1)} /></mesh><Glow at={[0.12, 0.16, 0.08]} s={1.3} color="#7fa2ff" k={0.55} />{[[-0.28, 0.34], [-0.2, -0.1], [0.3, -0.3], [-0.32, -0.36], [0.02, -0.24]].map((p, i) => <mesh key={i} position={[p[0], p[1], 0.05]}><circleGeometry args={[0.009 + 0.004 * Math.sin(t * 3 + i * 2), 8]} /><meshBasicMaterial color={new THREE.Color(1.8, 1.8, 2)} /></mesh>)}</>}
        <mesh geometry={BOX} material={sheet} position={[0, 0, 0.07]} scale={[0.035, 1.06, 0.035]} /><mesh geometry={BOX} material={sheet} position={[0, 0, 0.07]} scale={[0.88, 0.035, 0.035]} />
        <mesh geometry={BOX} material={sheet} position={[0, -0.61, 0.09]} scale={[1.12, 0.05, 0.2]} castShadow />
        {[-1, 1].map((q) => [0, 1, 2].map((i) => <mesh key={`${q}${i}`} geometry={CYL} position={[q * (0.52 + i * 0.075), 0.02, 0.1 + 0.02 * (i % 2)]} scale={[0.05, 1.4, 0.045]} castShadow><meshStandardMaterial color="#a8434b" roughness={0.9} /></mesh>))}
      </group>
      {/* a shaft of light across the bed */}
      {(moon > 0.02 || day > 0.02) && [0, 1, 2].map((i) => <mesh key={i} geometry={beamGeo} position={[-0.45 + i * 0.16, 1.62, -0.75 + i * 0.12]} rotation={[0.5, 0.3 + i * 0.25, 0.62]} scale={[0.62, 2.3, 1]}><meshBasicMaterial color={day > 0.5 ? "#ffd998" : "#5f86ff"} vertexColors transparent opacity={(day > 0.5 ? 0.075 : 0.07)} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>)}
      {/* pictures and a shelf, so the wall is somebody's */}
      <group position={[0.62, 2.35, -1.53]}>
        <mesh geometry={BOX} material={wood} scale={[0.52, 0.42, 0.04]} castShadow /><mesh position={[0, 0, 0.022]}><planeGeometry args={[0.44, 0.34]} /><meshStandardMaterial color="#f7ecd4" /></mesh>
        <mesh position={[0, -0.03, 0.025]}><circleGeometry args={[0.1, 30]} /><meshStandardMaterial color="#ff8a1c" /></mesh><mesh position={[0.05, 0.09, 0.026]} rotation={[0, 0, 0.5]} scale={[0.05, 0.018, 1]}><circleGeometry args={[1, 16]} /><meshStandardMaterial color="#3e9a3a" /></mesh>
      </group>
      {/* the bed */}
      <mesh geometry={frameGeo} material={wood} position={[0, 0.68, (FOOT + HEAD) / 2]} castShadow receiveShadow />
      <mesh geometry={matGeo} material={sheet} position={[0, TOP - 0.12, (FOOT + HEAD) / 2]} castShadow receiveShadow />
      <mesh geometry={headGeo} material={wood} position={[0, 1.1, HEAD - 0.08]} castShadow receiveShadow />
      {[-1, 1].map((q) => [HEAD, FOOT - 0.05].map((z) => <group key={`${q}${z}`}><mesh geometry={CYL} material={woodD} position={[q * HW, z < 0 ? 0.82 : 0.43, z]} scale={[0.05, z < 0 ? 1.64 : 0.86, 0.05]} castShadow receiveShadow /><mesh geometry={BALL} material={wood} position={[q * HW, z < 0 ? 1.68 : 0.88, z]} scale={0.072} castShadow /></group>))}
      <mesh geometry={pillowGeo} material={pillowM} position={[0, TOP + 0.2, HEAD + 0.24]} rotation={[-0.75, 0, 0]} scale={[1, 1, 1.1]} castShadow receiveShadow />
      {/* nightstand and lamp */}
      <group position={[1.04, 0, -1.06]}>
        <mesh geometry={nightGeo} material={woodD} position={[0, 0.33, 0]} castShadow receiveShadow />
        {[0.2, 0.47].map((y) => <group key={y}><mesh geometry={drawer} material={wood} position={[0, y, 0.235]} /><mesh geometry={BALL} material={brass} position={[0, y, 0.26]} scale={0.02} /></group>)}
        <mesh geometry={BALL} material={brass} position={[0, 0.74, 0]} scale={[0.08, 0.075, 0.08]} castShadow /><mesh geometry={CYL} material={brass} position={[0, 0.87, 0]} scale={[0.014, 0.14, 0.014]} />
        <mesh position={[0, 1.03, 0]} castShadow={lamp < 0.02}><cylinderGeometry args={[0.1, 0.19, 0.24, 32, 1, true]} /><meshStandardMaterial color="#ffd9a0" emissive="#ffa040" emissiveIntensity={1.75 * lamp * flick} side={THREE.DoubleSide} roughness={0.8} /></mesh>
        {lamp > 0.02 && <Glow at={[0, 1.02, 0.12]} s={1.5} color="#ff9a3c" k={0.42 * lamp} />}
      </group>
      <Motes t={t} center={[0, 1.4, -0.1]} box={[2.0, 1.7, 1.9]} n={Math.round(110 * motes)} color={day > 0.5 ? "#ffe0a8" : lamp > 0.5 ? "#ffcf94" : "#9db8ff"} o={0.55} />
      {children}
      {lum < -1 && <mesh material={dark} />}
    </>
  );
};
export { win };
