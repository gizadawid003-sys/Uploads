import { useMemo } from "react";
import * as THREE from "three";
import { CameraRig, Cam, Exposure, Sun } from "../core/rig";
import { DustPuff, foliageGeo } from "../hop/props";
import { Actor, ActorDef } from "../kit/actor";
import { V3, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { Air } from "../kit/land";
import { Auto, SEAT } from "../kit/auto";
import { Bolt, Chunks, Glow, Puffs, Rain, flame } from "../kit/fx";
import { add3, dart, glide, handheld, hit, ring, spring01, talk, windup } from "../kit/motion";
import { Grass, Ground, Mountains, Trees, woods } from "../kit/nature";
import { lineAt } from "../kit/v2";
import { CAR, DUR, GROUND, HOT, JUMP, LAST, LIE, LIVED, METAL, PICK, REAL, SEVEN, SLAM, STRIKES, TREE, VO, Z1, Z2, Z3, Z4, Z5, Z6, Z8, ZC } from "./timeline";

const P = 0.78;
const TAU = Math.PI * 2;
const HZ = "#8493bd";
const near = (c: Cam, n = 0.05): Cam => ({ ...c, near: n, far: 1500 });
const WOODS = woods({ z0: -120, z1: 60, gap: 22, depth: 60, n: 170, h: [6, 13], seed: 4 });
const L = (id: string) => lineAt(VO, id);

/* ---------- hair that answers to static ---------- */
const HN = 74;
const Hair: React.FC<{ t: number; up: number; color: string; seed?: number; len?: number; frazz?: number }> = ({ t, up, color, seed = 0, len = 0.42, frazz = 0 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.45, side: THREE.DoubleSide }), [color]);
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (let i = 0; i < HN; i++) {
    const th = i * 2.39996, r = 0.5 * Math.sqrt((i + 0.5) / HN);
    const dir = new THREE.Vector3(Math.cos(th) * r, Math.sqrt(1 - r * r), Math.sin(th) * r * 0.95).normalize();
    const base = new THREE.Vector3(dir.x * 0.5, dir.y * 0.46, dir.z * 0.48);
    const Ln = len * (0.7 + 0.5 * hash(i + seed));
    const stand = dir.clone().multiplyScalar(0.55).add(new THREE.Vector3(0, 0.75, 0)).normalize();
    const flop = new THREE.Vector3(dir.x * 1.6 + 0.35, 0.12, dir.z * 1.3 - 0.35).normalize();
    const v = flop.clone().lerp(stand, up).normalize();
    v.x += 0.09 * up * Math.sin(t * 31 + i * 1.7) + frazz * 0.7 * (hash(i * 3 + seed) - 0.5);
    v.z += 0.09 * up * Math.cos(t * 27 + i * 2.1) + frazz * 0.7 * (hash(i * 5 + seed) - 0.5);
    const side = new THREE.Vector3(-Math.sin(th), 0, Math.cos(th));
    for (let k = 0; k <= 4; k++) {
      const u = k / 4;
      const p = base.clone().addScaledVector(v, Ln * u);
      p.y -= (1 - up) * 0.42 * u * u * Ln * 1.9;
      if (frazz > 0) p.add(new THREE.Vector3(Math.sin(u * 14 + i), 0, Math.cos(u * 13 + i)).multiplyScalar(0.02 * frazz * u));
      const w = 0.017 * (1 - u * 0.86);
      for (const q of [-1, 1]) { pos.push(p.x + side.x * w * q, p.y, p.z + side.z * w * q); nor.push(dir.x + side.x * q * 0.6, 0.5, dir.z + side.z * q * 0.6 + 0.4); }
      if (k < 4) { const o = (i * 5 + k) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    }
  }
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  return <mesh geometry={geo} material={m} frustumCulled={false} castShadow />;
};
/** an actor with hair: `up` 0 floppy .. 1 on end; `shock` flashes the bones; `burnt` chars the peel */
const Hairy: React.FC<{ t: number; a: ActorDef; up: number; shock?: number; burnt?: number; frazz?: number; hat?: boolean; steady?: boolean }> = ({ t, a, up, shock = 0, burnt = 0, frazz = 0, hat, steady }) => {
  const s = a.scale ?? P;
  const on = shock > 0.02 && (steady || Math.sin(t * 46) > -0.35);
  const base = { pip: "#ff7000", lemon: "#ffd23f", lime: "#7cc943" }[a.who] ?? "#ffd23f";
  const col = "#" + new THREE.Color(base).lerp(new THREE.Color("#120e0d"), Math.min(0.95, burnt * 1.05)).getHexString();
  const y = 0.98 * (1.2 / 1.44) * (a.pose?.squash ?? 1) + (a.lift ?? 0);
  return (
    <group position={a.at} scale={s}>
      <Actor t={t} a={{ ...a, at: [0, 0, 0], scale: 1, fx: on ? { xray: 1, stress: 0, crack: 0, bodyColor: "#bfe0ff" } : { bodyColor: col } }} />
      <group position={[0, y, 0]} rotation={[a.pose?.pitch ?? 0, a.spin, a.pose?.tilt ?? 0]} scale={[1.2 / 1.44 / Math.sqrt(a.pose?.squash ?? 1), (1.2 / 1.44) * (a.pose?.squash ?? 1), 1.2 / 1.44]}>
        <Hair t={t} up={up} color={burnt > 0.3 ? "#171314" : { pip: "#7a2f10", lemon: "#5a3312", lime: "#3a2a18" }[a.who] ?? "#5a3312"} seed={a.who.length} frazz={frazz} />
        {hat && (
          <group position={[0, 0.46 + 0.26 * Math.max(0, up - 0.25), 0]}>
            <mesh castShadow><cylinderGeometry args={[0.62, 0.62, 0.035, 36]} /><meshStandardMaterial color="#b58a4e" roughness={0.8} /></mesh>
            <mesh position={[0, 0.17, 0]} castShadow><cylinderGeometry args={[0.2, 0.33, 0.32, 24]} /><meshStandardMaterial color="#b58a4e" roughness={0.8} /></mesh>
            <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.335, 0.335, 0.06, 24]} /><meshStandardMaterial color="#5a3312" roughness={0.6} /></mesh>
          </group>
        )}
      </group>
    </group>
  );
};
/** little arcs crawling over a thing: endpoints jump 16 times a second */
const Arcs: React.FC<{ t: number; pts: (n: number, i: number) => [V3, V3]; n?: number; k?: number; w?: number; hz?: number }> = ({ t, pts, n = 5, k = 1, w = 0.009, hz = 16 }) => {
  if (k < 0.03) return null;
  const f = Math.floor(t * hz);
  return <>{Array.from({ length: n }).map((_, i) => { const [a, b] = pts(f, i); return <Bolt key={i} a={a} b={b} seed={f * 11 + i} k={k * (0.5 + 0.5 * hash(f + i * 7))} w={w} forks={1} amp={0.22} />; })}</>;
};
const around = (c: V3, r: number, h: number) => (f: number, i: number): [V3, V3] => {
  const a = hash(f * 3 + i) * 6.28, b = a + 1 + hash(f + i) * 1.6;
  return [[c[0] + Math.cos(a) * r, c[1] + h * hash(f * 7 + i), c[2] + Math.sin(a) * r], [c[0] + Math.cos(b) * r, c[1] + h * hash(f * 5 + i * 3), c[2] + Math.sin(b) * r]];
};
/** a strike: jittering channel, afterglow, and the light it throws */
const Strike: React.FC<{ t: number; at: number; from: V3; to: V3; w?: number; len?: number; light?: number }> = ({ t, at, from, to, w = 0.07, len = 0.42, light = 1 }) => {
  const a = t - at;
  if (a < 0 || a > len) return null;
  const k = (1 - a / len) ** 1.3; // one clean fade: a flickering strike breaks the 3-flashes-a-second safety limit
  return (
    <>
      <Bolt a={from} b={to} seed={Math.floor(at * 97) + Math.floor(a * 6)} k={k} w={w * (1 - 0.4 * (a / len))} forks={7} />
      <Glow at={to} s={6 * w * 8} color="#9cc4ff" k={k * 0.9} />
      <pointLight position={[to[0], to[1] + 1.3, to[2] + 0.6]} color="#bcd6ff" intensity={34 * k * light} distance={26} decay={1.6} />
    </>
  );
};

const Storm: React.FC<{ t: number; at: V3; grass?: number; calm?: number }> = ({ t, at, grass = 0.3, calm = 0 }) => {
  const f = Math.max(0, ...STRIKES.map((s) => hit(t - s, 0.5)));
  return (
    <>
      <Air sun={[-0.5, 0.35, -0.75]} zenith={calm ? "#3d62a8" : "#27325c"} horizon={calm ? "#ffc58a" : HZ} glow={calm ? "#ffb060" : "#8fa6ff"} cloud={1} puff={calm ? "#fff0dc" : "#59638c"} t={t * 9} env={0.5 + 0.3 * f} space={0} />
      <hemisphereLight args={["#b7c6ff", "#4c5a3a", 1.0 + 0.45 * f]} />
      <Sun target={[at[0], 0.4, at[2]]} dir={[0.45, 0.8, 0.55]} size={11} dist={40} color="#dfe6ff" intensity={2.5} />
      <directionalLight position={[at[0] - 5, 3, at[2] - 7]} intensity={2.4} color="#8a7bff" />
      <Ground a="#2f6a33" b="#5c9145" haze={calm ? "#e8b78c" : HZ} density={0.006} wet={0.7} />
      <Grass t={t} center={[at[0], 0, at[2]]} h={grass} root="#17391c" tip="#6fae4c" tip2="#a9cf69" wind={2.2} haze={calm ? "#e8b78c" : HZ} density={0.006} n={20000} />
      <Trees list={WOODS} haze={calm ? "#e8b78c" : HZ} density={0.007} shadow={false} />
      <group position={[at[0], 0, at[2]]}><Mountains haze={calm ? "#e8b78c" : HZ} density={0.0016} h={95} seed={8} snow={0.9} /></group>
      {!calm && <Rain t={t} center={[at[0], 1.6, at[2]]} />}
    </>
  );
};
const Flag: React.FC<{ at: V3; t: number }> = ({ at, t }) => (
  <group position={at}>
    <mesh position={[0, 1.1, 0]} castShadow><cylinderGeometry args={[0.018, 0.018, 2.2, 8]} /><meshStandardMaterial color="#f5f5f5" /></mesh>
    {Array.from({ length: 8 }).map((_, i) => <mesh key={i} position={[0.05 + i * 0.075, 1.98 + 0.03 * Math.sin(t * 9 - i * 0.8), 0.05 * Math.sin(t * 11 - i)]} scale={[0.08, 0.36 - i * 0.03, 0.01]}><boxGeometry /><meshStandardMaterial color="#ff3b30" /></mesh>)}
  </group>
);
const Club: React.FC = () => (
  <group rotation={[0.15, 0, 0.12]}>
    <mesh position={[0, 0.42, 0]} castShadow><cylinderGeometry args={[0.014, 0.018, 1.15, 10]} /><meshStandardMaterial color="#e6ebf2" metalness={1} roughness={0.15} /></mesh>
    <mesh position={[0.07, 1.0, 0]} castShadow><boxGeometry args={[0.2, 0.09, 0.07]} /><meshStandardMaterial color="#e6ebf2" metalness={1} roughness={0.15} /></mesh>
  </group>
);
/* an old oak: trunk, boughs, leaf clumps */
const Oak: React.FC<{ at: V3; burn: number; t: number; shake?: number }> = ({ at, burn, t, shake = 0 }) => (
  <group position={at} rotation={[0, 0, 0.03 * shake]}>
    <mesh position={[0, 1.2, 0]} castShadow receiveShadow><cylinderGeometry args={[0.24, 0.42, 2.6, 14]} /><meshStandardMaterial color="#5b3d28" roughness={0.95} /></mesh>
    {[[0.6, 2.6, 0, -0.9], [-0.6, 2.7, 0.1, 0.8], [0.1, 2.9, 0.3, 0.1]].map(([x, y, z, r], i) => <mesh key={i} position={[x, y, z]} rotation={[0.2, 0, r]} castShadow><cylinderGeometry args={[0.09, 0.17, 1.5, 10]} /><meshStandardMaterial color="#5b3d28" roughness={0.95} /></mesh>)}
    {Array.from({ length: 15 }).map((_, i) => { const a = i * 2.4, r = 1.55 * Math.sqrt((i + 0.5) / 15); return <mesh key={i} geometry={foliageGeo} position={[Math.cos(a) * r, 3.55 + 0.7 * hash(i) - r * 0.35 + 0.03 * Math.sin(t * 5 + i), Math.sin(a) * r * 0.8]} rotation={[i, i * 2, 0]} scale={0.62 + 0.24 * hash(i * 3)} castShadow><meshStandardMaterial color={["#5fa84a", "#7cc257", "#4b9444"][i % 3]} roughness={0.85} /></mesh>; })}
    {burn > 0 && (
      <>
        <mesh position={[0.02, 1.25, 0.3]} rotation={[0.07, 0, 0.05]} scale={[0.05, 2.3, 0.1]}><boxGeometry /><meshBasicMaterial color={new THREE.Color(3, 1.3, 0.3)} toneMapped={false} /></mesh>
        <Puffs t={t} max={22} list={[...flame(t, [0.1, 1.7, 0.25], 0.36 * burn, 1.3 * burn, 11, 3), ...flame(t, [-0.2, 2.9, 0.4], 0.42 * burn, 1.2 * burn, 11, 8)]} />
        <pointLight position={[0.3, 2.1, 1.1]} color="#ff8a30" intensity={9 * burn * (0.8 + 0.2 * Math.sin(t * 23))} distance={7} />
      </>
    )}
  </group>
);
const Smoke: React.FC<{ t: number; at: V3; k?: number }> = ({ t, at, k = 1 }) => <>{[0, 1, 2].map((i) => { const u = (t * 0.9 + i / 3) % 1; return <group key={i} position={[at[0], at[1] + 0.5 * u, at[2]]}><DustPuff k={0.12 + 0.86 * u} count={4} spread={0.2} size={0.3} lift={0.4} color="#4b4650" opacity={0.55 * k} seed={i + 2} /></group>; })}</>;

export const ZapScene: React.FC<{ t: number }> = ({ t }) => {
  let c: Cam;
  let shake: V3 = [0, 0, 0];
  let expo = 0.95;
  let body: React.ReactNode;
  const boom = Math.max(...STRIKES.map((s) => hit(t - s, 0.55)));
  if (t < LIE) {
    // frame 0: every hair on end, a club in the air, and the cloud making up its mind
    const k = glide(t, 0, LIE);
    const p = t - PICK;
    c = near(kcam(lerpV([0.5, 0.42, 3.25], [-0.15, 0.32, 2.75], k), [0.02, lerp(1.0, 1.12, k), 0], 52));
    shake = handheld(t, 0.018, 0.4 + 0.8 * k);
    const [dx, dy] = dart(t, 3, 0.45);
    body = (
      <>
        <Storm t={t} at={[0, 0, 0]} />
        <Flag at={[-1.7, 0, -3.2]} t={t} />
        <Hairy t={t} up={0.86 + 0.14 * spring01(t, 3, 0.3)} a={{ who: "pip", at: [-0.42, 0, 0.35], spin: 0.25, scale: P, pose: { fear: 1, mouth: 0.6 + 0.35 * smooth(win(p, 0, 0.2)), lookX: p > 0 ? 0.3 : dx, lookY: p > 0 ? 1 : 0.8 + dy * 0.2, spread: 0.45 + 0.1 * Math.sin(t * 17), squash: 1 + 0.07 * ring(p, 4, 4) } }} />
        <Hairy t={t} up={0.9 + 0.1 * spring01(t - 0.08, 3, 0.3)} a={{ who: "lemon", at: [0.46, 0, 0.2], spin: -0.3, scale: P * 0.95, held: <Club />, pose: { fear: p > 0 ? 1 : 0, mouth: p > 0 ? 0.8 : 0.35, lookX: p > 0 ? -0.2 : -dx, lookY: 0.8, handL: [-0.5, 0.42 + 0.03 * Math.sin(t * 6), 0.24], squash: 1 + 0.07 * ring(p - 0.08, 4, 4) } }} />
        <Arcs t={t} pts={around([0.03, 1.25, 0.15], 0.42, 0.5)} n={3} k={0.75} w={0.006} />
        {/* stepped leader feeling its way down */}
        {p > 0 && <Bolt a={[0.9, 11, -7]} b={lerpV([0.9, 11, -7], [0.35, 3.3, -1.6], smooth(win(p, 0, 0.85)))} seed={Math.floor(t * 9)} k={0.75} w={0.03} forks={6} />}
      </>
    );
  } else if (t < GROUND) {
    const a = t - LIE;
    const dive = windup(a - 0.42, 0.16, 0.16, 1.9, 0.7);
    const f = clamp01(dive);
    const b = t - Z1;
    const k = glide(t, LIE, GROUND);
    c = near(kcam([lerp(-1.1, -0.45, k), lerp(0.8, 0.95, k), lerp(4.1, 3.5, k)], [0.1, 0.62, 0], 50));
    shake = add3(handheld(t, 0.018, 0.4 + 2 * boom), [0, 0.1 * ring(b, 7, 5), 0]);
    const sh = b > 0 && b < 0.8 ? 1 : 0;
    const hop = b > 0 ? Math.max(0, Math.sin(Math.min(1, b / 0.42) * Math.PI)) * 0.55 : 0;
    body = (
      <>
        <Storm t={t} at={[0, 0, 0]} />
        <Flag at={[-1.7, 0, -3.2]} t={t} />
        <Hairy t={t} up={1} a={{ who: "pip", at: [-0.85, 0, -0.1], spin: 0.55, scale: P, pose: { fear: 1, mouth: 0.5 + 0.4 * sh, lookX: 0.7, lookY: b > 0 ? 0.4 : -0.3, clasp: b > 0 ? 0 : 0.7, armsUp: b > 0 ? 0.7 : 0, squash: 1 + 0.1 * ring(b, 4, 4) } }} />
        <group position={[0.25, 0.3 * f + hop, 0.45]} rotation={[0, 0, -(Math.PI / 2) * f]}>
          <Hairy t={t} up={1} shock={sh} burnt={b > 0.8 ? 0.25 : 0} a={{ who: "lemon", at: [0, -0.6 * f, 0], spin: 0.1, scale: P * 0.95, pose: { mouth: Math.max(0.3, talk(t, L("lie"))), armsUp: 0.9 * f + (sh ? 0.1 * Math.sin(t * 70) : 0), spread: sh, fear: sh, flail: sh, phase: t * 60, squash: 1 - 0.1 * ring(a - 0.75, 5, 5) } }} />
        </group>
        <Strike t={t} at={Z1} from={[2.2, 12, -5]} to={[1.05, 0.05, -0.5]} len={0.55} />
        {sh > 0 && <Arcs t={t} pts={(f0, i) => { const u = hash(f0 * 3 + i); return [[1.05 - 0.75 * u, 0.06, -0.5 + 0.9 * u], [0.35 + 0.5 * (hash(f0 + i) - 0.5), 0.2, 0.45 + 0.6 * (hash(f0 * 7 + i) - 0.5)]]; }} n={6} w={0.014} />}
        <Chunks a={b} at={[1.05, 0.05, -0.5]} n={34} v={2.2} up={4.5} color="#4a3420" floor={0.02} />
        <group position={[1.05, 0, -0.5]}><DustPuff k={win(b, 0, 1.2)} count={12} spread={1} size={0.8} lift={0.9} color="#a9b2d6" opacity={0.7} /></group>
      </>
    );
  } else if (t < TREE) {
    // from above: the current spreads out through the ground, and the long body is a bridge
    const k = glide(t, GROUND, TREE);
    const a = t - GROUND;
    // two that fall short, two that do not
    const w = [0.05, 0.72, Z2 - GROUND, Z2 + 0.45 - GROUND];
    const reach = [0.4, 0.55, 1, 1];
    const wave = Math.max(...w.map((x, i) => (i < 2 ? 0 : hit(a - x, 0.5))));
    c = near(kcam([lerp(-0.4, 0.25, k), lerp(3.9, 3.2, k), lerp(2.6, 2.2, k)], [0.3, 0, 0.1], 50));
    shake = handheld(t, 0.02, 0.4 + 2 * wave);
    const hop = Math.max(...w.map((x, i) => { const q = a - x; return i > 1 && q > 0 && q < 0.4 ? Math.sin((q / 0.4) * Math.PI) * 0.45 : 0; }));
    body = (
      <>
        <Storm t={t} at={[0, 0, 0]} grass={0.14} />
        {w.map((x, j) => { const q = a - x; return q > 0 && q < 0.75 * reach[j] ? <mesh key={j} rotation={[-Math.PI / 2, 0, 0]} position={[1.0, 0.09, -0.9]}><ringGeometry args={[Math.max(0.01, 4.6 * q - 0.12), 4.6 * q + 0.05, 64]} /><meshBasicMaterial color={new THREE.Color(1.2, 1.9, 3.2)} transparent opacity={0.85 * (1 - q / 0.75)} toneMapped={false} depthWrite={false} /></mesh> : null; })}
        {w.map((x, j) => { const q = a - x; return q > 0 && q < 0.55 ? <group key={j}>{Array.from({ length: 9 }).map((_, i) => { const th = (i / 9) * TAU + 0.3; const R = 3.6 * reach[j] * Math.min(1, q * 5); return <Bolt key={i} a={[1.0, 0.1, -0.9]} b={[1.0 + Math.cos(th) * R, 0.1, -0.9 + Math.sin(th) * R]} seed={i + j * 11 + Math.floor(t * 14)} k={(1 - q / 0.55) * 0.95} w={0.016} forks={3} amp={0.16} />; })}<pointLight position={[1, 0.8, -0.9]} color="#9cc4ff" intensity={16 * (1 - q / 0.55)} distance={8} /></group> : null; })}
        <mesh position={[1.0, 0.05, -0.9]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.32, 24]} /><meshStandardMaterial color="#1a1312" roughness={1} /></mesh>
        <Smoke t={t} at={[1.0, 0.1, -0.9]} />
        <group position={[-0.05, 0.3 + hop, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
          <group rotation={[0, 0, 0.55]}>
            <Hairy t={t} up={1} shock={wave > 0.12 ? 1 : 0} burnt={0.25 + 0.15 * k} a={{ who: "lemon", at: [0, -0.42, 0], spin: Math.PI, scale: P * 0.95, pose: { fear: 1, mouth: 0.95, spread: 1, flail: wave > 0.05 ? 1 : 0.2, pedal: wave > 0.05 ? 1 : 0, phase: t * 55, lookY: 0.4 } }} />
          </group>
        </group>
      </>
    );
  } else if (t < JUMP) {
    // under the tree, very pleased with himself
    const a = t - TREE;
    const b = t - Z3;
    const k = glide(t, TREE, JUMP);
    c = near(kcam([lerp(0.9, 0.2, k), 0.75, lerp(5.6, 4.7, k)], [0, lerp(1.55, 1.3, k), 0], 50));
    shake = add3(handheld(t, 0.018, 0.3 + 2.5 * boom), [0, 0.12 * ring(b, 7, 4.5), 0]);
    const sh = b > 0.05 && b < 0.95 ? 1 : 0;
    const inn = spring01(a, 2.2, 0.6);
    body = (
      <>
        <Storm t={t} at={[0, 0, 0]} />
        <Oak at={[0, 0, -0.7]} burn={smooth(win(b, 0.02, 0.35))} t={t} shake={ring(b, 5, 3)} />
        <Hairy t={t} up={1} a={{ who: "pip", at: [-1.05, 0, 1.25], spin: 0.75, scale: P, pose: { fear: 1, mouth: 0.6, spread: 0.6, lookX: 0.7, lookY: b > 0 ? 0.8 : 0, tilt: -0.05 } }} />
        <Hairy t={t} up={1} shock={sh} burnt={0.4} a={{ who: "lemon", at: [lerp(1.7, 0.72, inn), 0, 0.35], spin: sh ? 0.2 : -0.25, scale: P * 0.95, pose: { mouth: Math.max(0.4, talk(t, L("tree"))), handL: [-0.62, 0.35, 0.1, sh ? 0 : 0.9], handR: [0.55, 0.32, 0.32, sh ? 0 : 1], tilt: sh ? 0 : 0.1, fear: sh, spread: sh, flail: sh, phase: t * 60, squash: 1 + 0.08 * ring(a - 0.35, 3, 4) } }} />
        <Strike t={t} at={Z3} from={[-1.5, 13, -5]} to={[0.05, 3.1, -0.3]} len={0.6} w={0.09} />
        {b > 0.03 && b < 0.6 && <Bolt a={[0.1, 2.3, -0.2]} b={[0.72, 0.85, 0.35]} seed={Math.floor(t * 14)} k={1 - b / 0.6} w={0.03} forks={3} />}
        <Chunks a={b} at={[0, 2.2, -0.3]} n={46} v={3.4} up={3.2} size={0.07} color="#7a5232" floor={0.03} />
      </>
    );
  } else if (t < HOT) {
    // tight and slow: trunk, then you
    const k = glide(t, JUMP, HOT);
    const b = t - Z4;
    const arc = b > 0 && b < 0.9 ? 1 - (b / 0.9) ** 2 : 0;
    c = near(kcam([lerp(1.0, 0.55, k), 1.0, lerp(3.3, 2.8, k)], [0.32, 1.05, 0], 50));
    shake = handheld(t, 0.016, 0.4 + 2 * hit(b, 0.5));
    body = (
      <>
        <Storm t={t} at={[0, 0, 0]} />
        <Oak at={[-0.32, 0, -0.55]} burn={1} t={t} />
        <Hairy t={t} up={1} frazz={0.3} shock={arc > 0.1 ? 1 : 0} burnt={0.45} a={{ who: "lemon", at: [0.86, 0.12 * arc, 0.25], spin: -0.35, scale: P * 0.95, pose: { fear: 1, mouth: b > 0 ? 0.95 : 0.25, lookX: b > 0 ? 0 : -1, lookY: b > 0 ? 0.2 : 0.4, spread: arc > 0 ? 1 : 0.1, flail: arc, phase: t * 60, squash: 1 + 0.1 * ring(b, 6, 3) } }} />
        {arc > 0 && [0, 1].map((i) => <Bolt key={i} a={[-0.2, 1.9 - i * 0.7, -0.25]} b={[0.74, 0.95 - i * 0.32, 0.3]} seed={Math.floor(t * 15) + i * 9} k={arc} w={0.035 - i * 0.012} forks={4} amp={0.2} />)}
        {arc > 0 && <pointLight position={[0.4, 1.4, 1.1]} color="#a9ccff" intensity={26 * arc} distance={8} />}
        {arc > 0 && <Glow at={[0.74, 0.95, 0.35]} s={1.5} color="#9cc4ff" k={arc * 0.7} />}
      </>
    );
  } else if (t < CAR) {
    // sprint: each strike lands where they were half a second ago
    const a = t - HOT;
    const z = 7.2 * a;
    const k = glide(t, HOT, CAR);
    c = near(kcam([lerp(0.75, -0.55, k), 0.72, z + lerp(4.3, 3.7, k)], [0.02, 1.12, z - 0.6], 52));
    const hits = [HOT + 0.14, Z5, Z5 + 0.62, Z6, Z6 + 0.5];
    const near1 = Math.max(...hits.map((h) => hit(t - h, 0.45)));
    shake = handheld(t, 0.03, 1 + 1.6 * near1);
    const sh = (t > Z5 && t < Z5 + 0.35) || (t > Z6 && t < Z6 + 0.35) ? 1 : 0;
    const run = (hz: number, o: number): ActorDef["pose"] => ({ run: 1, stride: t * TAU * hz + o, pitch: 0.2, fear: 1, mouth: 0.85, phase: t * 34, tilt: 0.06 * Math.sin(t * TAU * hz + o) });
    body = (
      <>
        <Storm t={t} at={[0, 0, z]} />
        <Hairy t={t} up={0.85} a={{ who: "pip", at: [-0.46, 0, z + 0.35], spin: 0.06, scale: P, pose: run(3.1, 0) }} />
        <Hairy t={t} up={1} frazz={0.4} shock={sh} burnt={0.6} a={{ who: "lemon", at: [0.5, 0.18 * sh, z - 0.05], spin: -0.06, scale: P * 0.95, pose: run(3.5, 1) }} />
        {hits.map((h, i) => {
          const hz = 7.2 * (h - HOT);
          const onLem = h === Z5 || h === Z6;
          const p: V3 = onLem ? [0.5, 1.15, hz + 7.2 * Math.max(0, t - h) - 0.05] : [i % 2 ? 1.35 : -1.25, 0.05, hz - 1.9];
          return (
            <group key={i}>
              <Strike t={t} at={h} from={[p[0] + 1.2, 13, p[2] - 5]} to={p} len={0.4} w={0.07} light={0.8} />
              {!onLem && <Chunks a={t - h} at={p} n={24} v={2} up={4.2} color="#4a3420" floor={0.02} seed={i} />}
            </group>
          );
        })}
      </>
    );
  } else if (t < METAL) {
    // in, slam, and then the car takes one
    const a = t - CAR;
    const k = glide(t, CAR, METAL);
    const b = t - ZC;
    const slam = t - SLAM;
    const shut = smooth(win(t, SLAM - 0.2, SLAM));
    c = near(kcam([lerp(1.5, 0.5, k), lerp(1.05, 1.1, k), lerp(6.0, 5.0, k)], [0.05, lerp(0.95, 1.05, k), 0.1], 50));
    shake = add3(handheld(t, 0.016, 0.3 + 2 * boom), [0, 0.1 * ring(b, 7, 5), 0]);
    const jump = (d: number) => { const u = clamp01((a - d) / 0.42); return { u, y: Math.sin(u * Math.PI) * 0.45 }; };
    const p1 = jump(0.02), p2 = jump(0.14);
    const seat = (s: number, u: number, y: number): V3 => lerpV([s * 2.0, 0, 0.9], [SEAT(s)[0], SEAT(s)[1], SEAT(s)[2]], u).map((v, i) => (i === 1 ? v + y : v)) as V3;
    body = (
      <>
        <Storm t={t} at={[0, 0, 0]} />
        <group rotation={[0.02 * ring(slam, 3, 4), 0, 0.025 * ring(slam, 3.3, 4) + 0.03 * ring(b, 5, 5)]}>
          <Auto color="#e8332a" door={[1.0 * (1 - shut), 1.0 * (1 - shut)]} win={[1, 1]} lamps={1.6}>
            <Hairy t={t} up={0.8} a={{ who: "pip", at: seat(-1, p1.u, p1.y), spin: 0.12, scale: P * 0.94, pose: { fear: b > 0 ? 1 : 0.2, mouth: b > 0 ? 0.9 : 0.4, lookY: b > 0 ? 1 : 0.1, lookX: 0.2, armsUp: b > 0 ? 0.6 : 0, squash: 1 + 0.12 * ring(a - 0.46, 3.4, 4) } }} />
            <Hairy t={t} up={0.9} frazz={0.5} burnt={0.7} a={{ who: "lemon", at: seat(1, p2.u, p2.y), spin: -0.12, scale: P * 0.9, pose: { fear: b > 0 ? 1 : 0.2, mouth: b > 0 ? 0.9 : 0.4, lookY: b > 0 ? 1 : 0.1, lookX: -0.2, armsUp: b > 0 ? 0.6 : 0, squash: 1 + 0.12 * ring(a - 0.58, 3.4, 4) } }} />
          </Auto>
          {b > 0 && <Shell t={t} k={1} />}
        </group>
        <Strike t={t} at={ZC} from={[-1.2, 13, -4]} to={[0, 1.58, -0.2]} len={0.7} w={0.1} />
      </>
    );
  } else if (t < REAL) {
    const a = t - METAL;
    const k = glide(t, METAL, REAL);
    const th = lerp(0.35, -0.75, k);
    c = near(kcam([Math.sin(th) * 4.1, 1.05, Math.cos(th) * 4.1 + 0.2], [0, 0.98, 0.15], 47));
    shake = handheld(t, 0.012, 0.6);
    body = (
      <>
        <Storm t={t} at={[0, 0, 0]} />
        <Auto color="#e8332a" lamps={1.6}>
          <Hairy t={t} up={0.8} a={{ who: "pip", at: SEAT(-1), spin: 0.15, scale: P * 0.94, pose: { mouth: 0.75, lookX: Math.sin(a * 5), lookY: 0.6, spread: 0.1, squash: 1 + 0.03 * Math.sin(t * 9) } }} />
          <Hairy t={t} up={0.9} frazz={0.5} burnt={0.7} a={{ who: "lemon", at: SEAT(1), spin: -0.2, scale: P * 0.9, pose: { mouth: 0.5, lookX: Math.sin(a * 5 + 1), lookY: 0.5, cover: a > 0.6 ? 0 : 0.4 } }} />
        </Auto>
        <Shell t={t} k={1 - 0.6 * smooth(win(a, 1.0, 1.7))} />
        <pointLight position={[0, 2.3, 1.2]} color="#a9ccff" intensity={13 + 1.2 * Math.sin(t * 9)} distance={8} />
      </>
    );
  } else if (t < LAST) {
    // the ranger
    const k = glide(t, REAL, LAST);
    const n = SEVEN.filter((x) => t >= x).length;
    const lastHit = n ? t - SEVEN[n - 1] : 9;
    const ok = smooth(win(t, LIVED, LIVED + 0.3));
    c = near(kcam([lerp(-0.6, 0.25, k), 0.68, lerp(3.5, 2.6, k)], [0, lerp(0.98, 0.85, k), 0], 48));
    shake = handheld(t, 0.016, 0.3 + (n && !ok ? 1.8 : 0));
    body = (
      <>
        <Storm t={t} at={[0, 0, 0]} />
        <Hairy t={t} up={0.25 + 0.75 * (n ? 1 : 0)} hat steady shock={(n === 1 || n === 7) && lastHit < 0.15 ? 1 : 0} burnt={0.1 * n} frazz={0.08 * n} a={{ who: "lime", at: [0, 0.12 * hit(lastHit, 0.17), 0], spin: 0.1, scale: P * 1.02, pose: { fear: 0, mouth: ok > 0 ? 0.55 : 0.2, blink: n && !ok ? 0.5 : 0, lookY: 0.1, handR: [0.62, 0.3, 0.36, ok], squash: 1 - 0.09 * hit(lastHit, 0.17) + 0.08 * ring(t - LIVED, 3, 4), tilt: n && !ok ? 0.05 * (n % 2 ? 1 : -1) : 0 } }} />
        {SEVEN.map((h, i) => { const q = t - h; return q >= 0 && q < 0.22 ? <group key={i}><Bolt a={[(i % 2 ? 1 : -1) * 2.6, 9, -4]} b={[0, 1.3, 0]} seed={i * 17 + 3} k={0.8 * (1 - q / 0.22)} w={0.036} forks={5} /></group> : null; })}
        {/* seven strikes, one swell of light: seven separate flashes in a second is a seizure risk */}
        <pointLight position={[0, 1.8, 1.4]} color="#bcd6ff" intensity={8 * smooth(win(t, SEVEN[0], SEVEN[0] + 0.12)) * (1 - smooth(win(t, SEVEN[6], SEVEN[6] + 0.5)))} distance={9} />
        {n > 0 && <Smoke t={t} at={[0, 1.3, 0]} k={n / 7} />}
      </>
    );
  } else {
    // "Amateur."
    const a = t - LAST;
    const b = t - Z8;
    const k = glide(t, LAST, DUR);
    c = near(kcam([lerp(0.7, 0.1, k), 0.75, lerp(3.4, 2.75, k)], [0, 0.92, 0], 48));
    shake = add3(handheld(t, 0.014, 0.2 + 2.4 * boom), [0, 0.1 * ring(b, 7, 5), 0]);
    const sh = b > 0 && b < 0.38 ? 1 : 0;
    body = (
      <>
        <Storm t={t} at={[0, 0, 0]} calm={1} />
        <group position={[-1.35, 0, -2.4]} rotation={[0, 0.6, 0]}><Auto color="#e8332a" door={[0, 0.9]} /></group>
        <Hairy t={t} up={0.8} a={{ who: "pip", at: [-0.72, 0, -0.35], spin: 0.7, scale: P, pose: { mouth: b > 0 ? 0.9 : 0.25, fear: b > 0 ? 1 : 0, lookX: 0.8, tilt: 0.04, armsUp: b > 0 ? 0.7 : 0, squash: 1 + 0.1 * ring(b, 4, 4) } }} />
        <Hairy t={t} up={1} frazz={0.7} shock={sh} burnt={b > 0.38 ? 1 : 0.85} a={{ who: "lemon", at: [0.3, 0, 0.3], spin: lerp(0.5, -0.05, spring01(a, 2, 0.6)), scale: P * 0.97, held: <Club />, pose: { mouth: Math.max(b > 0.38 ? 0.05 : 0.12, talk(t, L("lem"))), blink: b > 0.38 ? 0 : 0.42, handL: [-0.52, 0.3, 0.3], handR: [0.5, -0.28, 0.12], tilt: sh ? 0.05 * Math.sin(t * 60) : -0.05, spread: sh, fear: sh, squash: 1 - 0.14 * ring(b - 0.38, 3.4, 4) } }} />
        <Strike t={t} at={Z8} from={[1.2, 13, -4]} to={[0.0, 1.85, 0.45]} len={0.42} w={0.08} />
        <Smoke t={t} at={[0.3, 1.15, 0.3]} k={b > 0 ? 1 : 0.5} />
      </>
    );
  }
  return (
    <>
      <CameraRig c={c} shake={shake} />
      <Exposure value={expo + 0.1 * boom} />
      {body}
    </>
  );
};
/** the charge running down the outside of the car, never the inside */
const Shell: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const f = Math.floor(t * 8);
  const lines: V3[][] = [-1, 1].flatMap((s) => [
    [[0.1 * s, 1.6, -0.1], [s * 0.66, 1.56, 0.3], [s * 0.8, 0.88, 0.86], [s * 0.86, 0.6, 1.0], [s * 0.95, 0.03, 1.2]] as V3[],
    [[0.1 * s, 1.6, -0.2], [s * 0.68, 1.55, -0.7], [s * 0.82, 0.9, -1.0], [s * 0.95, 0.03, -1.15]] as V3[],
    [[0, 1.6, 0], [s * 0.4, 1.56, 0.4], [s * 0.45, 0.9, 1.0], [s * 0.5, 0.75, 1.85], [s * 0.55, 0.03, 2.05]] as V3[],
  ]);
  return <>{lines.flatMap((l, i) => l.slice(1).map((p, j) => <Bolt key={`${i}-${j}`} a={l[j]} b={p} seed={f * 7 + i * 31 + j * 3} k={k * (0.75 + 0.25 * hash(f + i * 3 + j))} w={0.013} forks={1} amp={0.12} />))}</>;
};
