/* Every shot of "This is my dragon". One function per shot: a camera and what stands in front of it. Pure functions of t. Pip is 1.2 tall, Keith 0.52. */
import React from "react";
import * as THREE from "three";
import { Exposure } from "../core/rig";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { Look } from "../kit/look";
import { add3, hit, ring, spring01, talk, wobble } from "../kit/motion";
import { Folk } from "../words/cast";
import { Kitchen } from "../list/kitchen";
import { AirPuffs, Lane, RoofTop } from "../list/outside";
import type { Row } from "../list/board";
import { BALL, DOT, MID, Sweep, skin } from "../tall/cast";
import { Hero, St, toB, toW } from "../tall/pip";
import { ChessBoard, Dragon, GasCan, Jet, Keith, KeithP, Knight, Pawn, dialAt, keithBeak, nose, place } from "./cast";
import { PI, Rig, Shot, TAU, curve, onScreen, g3, g4, hand, kf, on, v3 } from "./lib";
import { BEST, BUK, CLUNK, DIAL, END, EYE, FIRE, FLY, HIDE, HOOKFIRE, INHALE, KNIGHTS, LAND, LASTFIRE, LINE, MUM, NOTKEITH, NOZZLE, PECK, PROUD, REPLAY, REVEAL, ROAR, RUN, SHADOW, SOOT, THUMP, TUE, TUEFIRE, WED, WEDFIRE, WIDE, WOW } from "./timeline";

const say = (t: number, ...ids: string[]) => Math.max(0, ...ids.map((id) => talk(t, LINE(id))));
const matte = (c: string, r = 0.7, fill = 0.08) => skin(c, { r, rim: 0.3, fill });
const CYL = new THREE.CylinderGeometry(1, 1, 1, 28), BOX = new THREE.BoxGeometry(1, 1, 1), CONE = new THREE.ConeGeometry(1, 1, 20), TOR = new THREE.TorusGeometry(1, 0.1, 10, 36), HALF = new THREE.SphereGeometry(1, 36, 18, 0, TAU, PI / 2, PI / 2);
const brickM = skin("#b5603c", { r: 0.9, rim: 0.35, fill: 0.08, paint: `{ vec2 q=vec2((abs(vO.x)>.495?vO.z:vO.x)*3.2,vO.y*7.); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q); float m=min(min(f.x,1.-f.x)*2.2,min(f.y,1.-f.y)); float h=fract(sin(dot(floor(q),vec2(12.9,78.2)))*43758.5); diffuseColor.rgb*=.78+.42*h; diffuseColor.rgb=mix(vec3(.62,.54,.44),diffuseColor.rgb,smoothstep(.05,.12,m)); }` });
const stoneM = matte("#c9b89a", 0.9), woodM = matte("#c98a4a", 0.7), creamM = matte("#efe4cf", 0.5, 0.1), pinkM = matte("#f08aa0", 0.5, 0.12), charM = matte("#1c1618", 0.9, 0.04), stickM = matte("#8a5a30", 0.8), blackM = matte("#2b2430", 0.45), sausM = matte("#b5523a", 0.4), cottonM = skin("#f2f2f4", { r: 0.95, sheen: "#ffffff", rim: 0.4, fill: 0.22 }), stringM = matte("#efe6d6", 0.6, 0.2), apronM = matte("#4a86c8", 0.7), goldM = matte("#f2b02c", 0.4, 0.12);
const M: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; p?: V3; r?: V3; s?: V3 | number }> = ({ g, m, p, r, s = 1 }) => <mesh geometry={g} material={m} position={p} rotation={r} scale={s as V3} castShadow receiveShadow />;
const Flame: React.FC<{ t: number; at: V3; s?: number; k?: number }> = ({ t, at, s = 0.05, k = 1 }) => k <= 0.02 ? null : <mesh geometry={DOT} position={[at[0] + 0.004 * Math.sin(t * 13 + at[0] * 30), at[1] + s, at[2]]} scale={[s * 0.42 * k, s * (1 + 0.12 * Math.sin(t * 21 + at[0] * 50)) * k, s * 0.42 * k]}><meshBasicMaterial color={[2.4, 1.25, 0.28]} toneMapped={false} /></mesh>;
const smokeUp = (t: number, at: V3, k: number, n = 10, s = 1, c = "#8d8488") => Array.from({ length: n }).map((_, i) => { const u = (t * 0.7 + hash(i * 3)) % 1; return { p: [at[0] + 0.12 * s * Math.sin(i * 2.4 + u * 4), at[1] + 0.75 * s * u, at[2] + 0.1 * s * Math.cos(i * 2.4)] as V3, s: s * (0.05 + 0.16 * u), o: 0.5 * k * (1 - u) * Math.min(1, u * 6), c, r: i }; });
const dustRing = (a: number, at: V3, R: number, n = 30, c = "#d9c7a6") => a < 0 || a > 1.6 ? [] : Array.from({ length: n }).map((_, i) => { const u = clamp01(a / (0.9 + 0.7 * hash(i))), th = i * 2.4, q = R * (0.25 + 0.9 * (1 - (1 - u) ** 2.2)) * (0.6 + 0.5 * hash(i * 3)); return { p: [at[0] + q * Math.cos(th), at[1] + 0.25 + 0.5 * R * 0.3 * u * hash(i * 7), at[2] + q * Math.sin(th)] as V3, s: 0.25 + 0.16 * R * u, o: 0.62 * (1 - u) ** 1.3, c, r: i }; });
/** Pip holds things: his glove at a place in the world */
const at = (w: V3, b: St, k = 1) => g4(toB(w, b), k);

/* ==================== the chimney (first and last shot) ==================== */
const CH: V3 = [0, 4.25, 0.25], TOP: V3 = [0, 5.47, 0.25];
const Chimney: React.FC = () => <group position={CH}>
  <M g={BOX} m={brickM} p={[0, 0.5, 0]} s={[0.74, 1.15, 0.74]} /><M g={BOX} m={stoneM} p={[0, 1.10, 0]} s={[0.92, 0.10, 0.92]} /><M g={BOX} m={stoneM} p={[0, 1.18, 0]} s={[0.82, 0.07, 0.82]} />
</group>;
const hookKeith = (t: number, fire: number): KeithP => ({ t, at: TOP, r: [0, 0.42, 0], s: 1.12, proud: 1, puff: 0.35 + 0.25 * fire, neck: 0.45 * fire + 0.2, open: Math.max(fire, 0), nod: -0.22 * fire, turn: 0.10 * wobble(t, 1.3, 5), look: [0.15, 0.1], flap: 0.35 * fire, blink: t > 2.9 && t < 3.0 ? 1 : 0, happy: 0.3 * (1 - fire) });
const pipBehind = (t: number): St => { const o = on(t, 1.42, 0.42); return { p: [lerp(0.02, 0.66, o), 4.66, lerp(-0.72, -0.42, o)], ry: lerp(0.9, 0.10, o), sq: 0.90 + 0.02 * Math.sin(t * 3) + 0.06 * ring(t - 1.8, 3, 4), rz: -0.14 * Math.sin(PI * o) + 0.03 }; };
const CAN1: V3 = [0.56, 4.84, 0.10], CAN1R: V3 = [0, 0.05, 0];
const hookShot = (t: number): Shot => {
  const f = t < HOOKFIRE[1] ? 1 : 1 - on(t, HOOKFIRE[1], 0.16), kp = hookKeith(t, f), beak = keithBeak(kp), dir: V3 = [0.62, 0.30, 0.95], b = pipBehind(t), nz: V3 = lerpNozzle(t);
  const sh = on(t, 2.62, 0.18) * (1 - on(t, 3.85, 0.2)), m = say(t, "this", "chick", "nobody");
  return { c: curve(t, [[-0.3, -1.05, 5.30, 2.45, 0.22, 5.92, 0.3, 50, 0.03], [0.6, -0.80, 5.36, 2.42, 0.22, 5.90, 0.25, 50, 0.02], [1.35, -0.1, 5.52, 2.62, 0.20, 5.80, 0.1, 50, 0], [2.0, 0.88, 5.74, 2.62, 0.30, 5.46, -0.1, 49, -0.02], [2.75, 0.94, 5.68, 2.38, 0.36, 5.42, -0.15, 47, -0.02], [4.3, 0.86, 5.60, 2.20, 0.33, 5.38, -0.2, 47, -0.01]]), sh: hand(t, 0.008, 0.4 * f), body: (
    <RoofTop t={t} a={4} r={0}>
      <Chimney /><Keith {...kp} />
      <Jet t={t} from={beak} dir={dir} len={3.1} w={0.95} n={80} until={HOOKFIRE[1]} />
      <Hero t={t} b={b} pose={{ blinks: true, look: [kf(t, [1.4, 0.4], [1.9, 0.1], [2.4, 0]), kf(t, [1.4, 0.5], [2.1, 0.1])], open: m, smile: 0.75 - 0.2 * sh, brow: 0.35 + 0.4 * sh, browL: 0.3, squint: 0.15, leaf: 0.05 * Math.sin(t * 5), handR: at(add3(nz, [-0.02, -0.03, 0]), b), handL: g3(t, [[2.55, [-0.55, -0.32, 0.32]], [2.78, [-0.31, -0.02, 0.60]], [3.7, [-0.31, -0.02, 0.60]], [4.0, [-0.5, -0.3, 0.35]]]), tuck: 0.35 }} />
      {t > 1.36 && <GasCan at={CAN1} r={CAN1R} s={0.17} fuel={0.0} t={t} nozzle={nz} aim={[-0.25, 0.85, 0.35]} />}
    </RoofTop>
  ) };
};
const lerpNozzle = (t: number): V3 => { const k = on(t, 1.42, 0.42); return [lerp(0.30, 1.10, k), lerp(5.40, 5.52 + 0.02 * Math.sin(t * 4), k), lerp(-0.35, -0.02, k)]; };

/* ==================== Tuesday: the kitchen ==================== */
const TUEROW: Row[] = [{ id: "someone", text: "TUESDAY", k: 1, bold: 1 } as Row];
const Table: React.FC<{ at: V3; r?: number; h?: number }> = ({ at: p, r = 0.62, h = 0.62 }) => <group position={p}><M g={CYL} m={woodM} p={[0, h - 0.025, 0]} s={[r, 0.05, r]} /><M g={CYL} m={woodM} p={[0, h / 2, 0]} s={[0.05, h, 0.05]} /><M g={CYL} m={woodM} p={[0, 0.02, 0]} s={[0.26, 0.04, 0.26]} /></group>;
const tueShot = (t: number): Shot => {
  const f = on(t, TUEFIRE[0], 0.08) * (1 - on(t, TUEFIRE[1], 0.15)), burnt = on(t, TUEFIRE[0] + 0.3, 0.3), b: St = { p: [-0.82, 0, 1.18], ry: 0.75, sq: 0.80 + 0.03 * f, rz: 0.05 * f }, kp: KeithP = { t, at: [-0.60, 0.62, 0.55], r: [0, 1.22, 0], s: 1.0, proud: 0.7 + 0.3 * f, open: Math.max(f, 0.7 * hit(t - 4.75, 0.35), 0.6 * hit(t - 5.05, 0.25)), puff: kf(t, [4.5, 0], [4.75, 0.7], [4.95, 0.1], [5.35, 0.9], [6.5, 0.2]), neck: kf(t, [4.2, 0.1], [4.7, 0.5], [5.0, 0.1], [5.4, 0.6], [6.6, 0.2]), look: [0, 0], happy: on(t, 6.6, 0.15) * 0.7, flap: f * 0.4, blink: hit(t - 5.18, 0.1) }, beak = keithBeak(kp), nz: V3 = [beak[0] - 0.10, beak[1] - 0.10, beak[2] + 0.20];
  const lb: St = { p: [0.80, 0, 0.30], ry: -0.75, k: 0.92, sq: 1 - 0.05 * ring(t - 5.5, 4, 4) };
  const fuel = kf(t, [4.2, 0.16], [5.45, 0.15], [CLUNK - 0.12, 0.05], [CLUNK, 0]);
  return { c: curve(t, [[TUE, 0.22, 1.34, 4.30, 0.02, 0.86, 0.6, 50, 0.02], [5.4, 0.12, 1.26, 4.12, 0.02, 0.84, 0.6, 50, 0], [6.25, -0.05, 1.10, 3.90, -0.05, 0.74, 0.7, 49, -0.01], [6.62, -0.38, 0.72, 3.45, -0.52, 0.52, 1.4, 47, -0.02], [FLY, -0.40, 0.66, 3.30, -0.52, 0.48, 1.4, 46, -0.02]]), sh: hand(t, 0.006, f * 1.2), body: (
    <Kitchen t={t} rows={TUEROW} steam={0.3} shadowAt={[0, 0.6, 0.9]} shadowSize={2.4}>
      <Table at={[-0.60, 0, 0.55]} r={0.34} /><Keith {...kp} />
      <Table at={[0.30, 0, 0.72]} r={0.36} h={0.56} />
      <group position={[0.30, 0.56, 0.72]}><M g={CYL} m={creamM} p={[0, 0.01, 0]} s={[0.25, 0.02, 0.25]} /><M g={CYL} m={pinkM} p={[0, 0.10, 0]} s={[0.20, 0.16, 0.20]} /><M g={CYL} m={creamM} p={[0, 0.19, 0]} s={[0.205, 0.035, 0.205]} />{[0, 1, 2, 3, 4].map((i) => { const a = i * TAU / 5, p: V3 = [0.12 * Math.cos(a), 0.25, 0.12 * Math.sin(a)]; return <group key={i}><M g={CYL} m={goldM} p={p} s={[0.011, 0.10, 0.011]} /><Flame t={t} at={[p[0], 0.30, p[2]]} s={0.028} k={on(t, 5.75 + i * 0.05, 0.15)} /></group>; })}{Array.from({ length: 10 }).map((_, i) => { const a = i * TAU / 10; return <M key={i} g={DOT} m={creamM} p={[0.195 * Math.cos(a), 0.165, 0.195 * Math.sin(a)]} s={[0.03, 0.045, 0.03]} />; })}</group>
      <Hero t={t} b={lb} color={burnt > 0.5 ? "#4a3a2c" : "#ffd23f"} pose={{ look: [t < 5.4 ? 0.1 : 0, t < 5.4 ? -0.3 : 0.1], smile: burnt > 0.5 ? -0.05 : 0.85, open: t < 5.5 ? 0.25 : 0.55 * hit(t - 5.5, 0.6), wide: 0.2 + 0.7 * on(t, 5.45, 0.1), blink: Math.max(hit(t - 6.55, 0.14), hit(t - 6.78, 0.14)), blinks: false, brow: burnt, leaf: 0.2 * ring(t - 5.5, 5, 3), handL: t < 5.45 ? [-0.40, -0.06, 0.55] : [-0.66, -0.35, 0.15], handR: t < 5.45 ? [0.40, -0.06, 0.55] : [0.66, -0.35, 0.15] }} hat={<group position={[0.05, 0.50, 0.12]} rotation={[0.2, 0, -0.15]}><M g={CONE} m={burnt > 0.5 ? charM : apronM} p={[0, 0.12, 0]} s={[0.13, 0.30, 0.13]} /><M g={DOT} m={goldM} p={[0, 0.28, 0]} s={0.04} />{burnt > 0.5 && <Flame t={t} at={[0, 0.30, 0]} s={0.05} />}</group>} />
      {burnt > 0.3 && <AirPuffs max={16} list={smokeUp(t, toW([0, 0.45, 0], lb), burnt, 12, 0.8)} />}
      <Hero t={t} b={b} pose={{ look: [kf(t, [4.3, 0], [5.2, 0.05], [5.45, 0.5], [6.5, 0.4], [6.7, 0]), kf(t, [4.3, 0.05], [5.45, 0.35], [6.6, -0.1])], open: say(t, "breathe", "doit"), smile: 0.8, squint: 0.25 * f, brow: 0.3 + 0.4 * f, tuck: 0.55, handR: at(add3(nz, [-0.10, -0.06, 0.02]), b), handL: at([-0.60, 0.42, 1.52], b), wind: f * 0.5 }} />
      <GasCan at={[-0.42, 0, 1.58]} r={[0, 0.10, 0]} s={0.185} fuel={fuel} shiver={f} t={t} nozzle={nz} aim={[0.95, 0.12, -0.05]} spark={hit(t - 5.35, 0.2)} />
      <Jet t={t} from={beak} dir={[0.98, -0.10, -0.02]} len={1.5} w={0.52} n={70} since={TUEFIRE[0]} until={TUEFIRE[1]} seed={3} />
    </Kitchen>
  ) };
};

/* ==================== He can't fly ==================== */
const Cloud: React.FC<{ at: V3; s?: number; from?: V3 }> = ({ at: p, s = 0.3, from }) => <>{[[0, 0, 0, 1], [0.8, -0.1, 0.1, 0.75], [-0.85, -0.12, 0, 0.7], [0.35, 0.45, 0, 0.72], [-0.4, 0.38, 0.1, 0.66], [1.35, -0.22, 0, 0.45], [-1.35, -0.25, 0.1, 0.42]].map(([x, y, z, r], i) => <M key={i} g={BALL} m={cottonM} p={[p[0] + x * s, p[1] + y * s, p[2] + z * s]} s={r * s * 0.8} />)}{from && <Sweep pts={[from, [(from[0] + p[0]) / 2, (from[1] + p[1]) / 2, (from[2] + p[2]) / 2], p]} r={0.012} m={stickM} />}</>;
const flyShot = (t: number): Shot => {
  const v = 3.0, z = -14.6 + v * (t - FLY), st = (t - FLY) * 13, bob = 0.05 * Math.abs(Math.sin(st)), b: St = { p: [0.1, bob, z], ry: 0.12, rx: 0.10, rz: 0.05 * Math.sin(st) }, back = on(t, REVEAL, 0.95), m = say(t, "too");
  const kP: V3 = [0.12 + 0.10 * Math.sin(t * 3.1), 1.98 + 0.07 * Math.sin(st * 0.5), z + 1.55], tip: V3 = [0.16, 3.05 + 0.05 * Math.sin(st), z + 1.15], hR = toW([0.30, 0.10, 0.56], b), hL = toW([-0.16, -0.18, 0.60], b), butt = add3(hL, [-0.08, -0.32, -0.30]);
  const kp: KeithP = { t, at: kP, r: [0.10 + 0.05 * Math.sin(t * 2.2), 0.10 * Math.sin(t * 1.7), 0.10 * Math.sin(t * 2.3)], s: 1.05, proud: 1, flap: 0.25, kick: 0.75, look: [0, 0.15], lids: 0.18 * (1 - back), happy: 0.35 * back, open: 0.15 + 0.2 * back, neck: 0.4, tilt: 0.05 * Math.sin(t * 2) };
  const lz = z - 0.35, lb: St = { p: [-0.92, 0.05 * Math.abs(Math.sin(st * 0.9 + 1)), lz], ry: 0.10, rx: 0.12, k: 0.92 }, c1: V3 = [-0.72, 1.88 + 0.04 * Math.sin(t * 9), z + 0.95], c2: V3 = [0.80, 2.36, z + 0.62], lh1 = toW([-0.40, 0.42, 0.35], lb), lh2 = toW([0.46, 0.50, 0.30], lb);
  const k = back;
  return { c: [lerp(0.20, 1.15, k), lerp(1.70, 1.22, k), z + lerp(2.85, 5.35, k), lerp(0.13, 0.0, k), lerp(2.56, 1.42, k), z + lerp(1.4, 0.5, k), lerp(31, 48, smooth(k)), lerp(0.05, -0.02, k) + 0.02 * Math.sin(t * 2)], sh: hand(t, 0.01, 0.6), body: (
    <Lane t={t} at={[0, 0, z]} shadow={6} flags={false}>
      <Keith {...kp} /><Sweep pts={[tip, [tip[0], (tip[1] + kP[1] + 0.45) / 2, tip[2] + 0.05], add3(kP, [0, 0.42, -0.02])]} r={0.006} m={stringM} />
      <Sweep pts={[butt, hL, hR, [lerp(hR[0], tip[0], 0.55), lerp(hR[1], tip[1], 0.66), lerp(hR[2], tip[2], 0.45)], tip]} r={[0.026, 0.011]} m={stickM} seg={26} />
      <Hero t={t} b={b} pose={{ run: 1, stride: st, look: [0.05, kf(t, [7.9, 0.5], [8.5, 0])], open: Math.max(m, 0.2), smile: 0.75, brow: 0.35, handR: at(hR, b), handL: at(hL, b), leaf: -0.35 + 0.12 * Math.sin(st), wind: 0.3 }} />
      <Cloud at={c1} s={0.25} from={lh1} /><Cloud at={c2} s={0.23} from={lh2} />
      <Hero t={t} b={lb} color="#ffd23f" pose={{ run: 1, stride: st * 0.9 + 1, look: [0.3, 0.35], smile: 0.1, open: 0.3, worry: 0.5, handL: at(lh1, lb), handR: at(lh2, lb), leaf: -0.3 + 0.1 * Math.sin(st) }} />
    </Lane>
  ) };
};

/* ==================== four knights ==================== */
const TBL: V3 = [0, 0, 0.95], TH = 0.62, sq = 0.72 / 8;
const cell = (f: number, r: number): V3 => [TBL[0] + (f - 3.5) * sq, TH + 0.005, TBL[2] + (r - 3.5) * sq];
const knightShot = (t: number): Shot => {
  const gulp = (p: number) => (t > p && t < p + 0.55 ? (t - p) / 0.55 : -1), bow = Math.max(...PECK.map((p) => kf(t, [p - 0.32, 0], [p - 0.20, -0.18], [p, 1], [p + 0.06, 1], [p + 0.24, 0]))), k4 = cell(4.6, 4.8), k3 = cell(3.2, 5.0), held = PECK.findIndex((p) => t >= p && t < p + 0.26);
  const kA: V3 = [0.0, TH, TBL[2] - 0.18], right = kf(t, [PECK[0] - 0.3, -0.12], [PECK[0], -0.10], [PECK[1] - 0.35, 0.22], [PECK[1], 0.30], [PECK[1] + 0.4, 0]), g = Math.max(...PECK.map((p) => gulp(p + 0.22)));
  const kp: KeithP = { t, at: kA, r: [0, right * 0.7, 0], s: 0.92, bow: Math.max(0, bow), neck: Math.max(0, -bow * 2) + 0.25 * (1 - clamp01(bow)), open: Math.max(...PECK.map((p) => kf(t, [p - 0.22, 0], [p - 0.05, 0.9], [p + 0.02, 0.25], [p + 0.24, 0.6], [p + 0.34, 0])), 0), nod: -0.55 * Math.max(...PECK.map((p) => kf(t, [p + 0.1, 0], [p + 0.28, 1], [p + 0.6, 0]))), look: [kf(t, [10.0, 0], [10.25, -0.2], [10.8, 0], [11.2, 0.3], [11.8, 0]), kf(t, [10, 0.1], [10.2, -0.6], [10.7, 0], [11.2, -0.6], [11.85, 0.1])], proud: 0.8, happy: on(t, PECK[1] + 0.5, 0.15) * 0.6, puff: 0.1 + 0.5 * (g > 0 ? Math.sin(PI * g) : 0), costume: true }, beak = keithBeak(kp);
  const b: St = { p: [-0.62, 0.08, 0.28], ry: 0.45, sq: 0.98, rz: 0.03 }, m = say(t, "knights");
  return { c: curve(t, [[KNIGHTS, 0.42, 1.12, 3.35, -0.20, 0.86, 0.80, 46, 0.03], [10.6, 0.26, 1.06, 3.20, -0.20, 0.85, 0.80, 46, 0.02], [WED, 0.0, 1.00, 2.98, -0.24, 0.87, 0.78, 45, -0.01]]), sh: hand(t, 0.005), body: (
    <Kitchen t={t} rows={[]} steam={0.2} shadowAt={[0, 0.7, 0.9]} shadowSize={1.7}>
      <Table at={TBL} r={0.58} h={TH - 0.005} /><ChessBoard at={[TBL[0], TH, TBL[2]]} s={0.72} />
      {[[0, 6], [1, 6], [2, 5], [6, 6], [7, 6], [5, 7]].map(([x, y], i) => <Pawn key={i} at={cell(x, y)} s={0.105} />)}{[[0, 1], [1, 2], [6, 1], [7, 1], [7, 3]].map(([x, y], i) => <Pawn key={i} at={cell(x, y)} s={0.105} dark />)}
      {t < PECK[0] && <Knight at={add3(k3, [0, 0, 0])} s={0.155} r={[0, 0.5 + 0.12 * hit(PECK[0] - t, 0.25) * Math.sin(t * 60), 0]} />}{t < PECK[1] && <Knight at={k4} s={0.155} r={[0, 2.5 + 0.14 * (t > PECK[0] ? Math.sin(t * 55) * on(t, PECK[0] + 0.25, 0.3) : 0), 0]} dark />}
      {held >= 0 && <Knight at={add3(beak, [0, -0.05, 0.0])} r={[0.3, 0.2, 1.5]} s={0.15} dark={held === 1} />}
      <Keith {...kp} />
      <Hero t={t} b={b} pose={{ look: [kf(t, [9.8, 0.4], [10.3, 0.35], [10.75, 0.05], [11.3, 0.35], [11.75, 0]), kf(t, [9.8, -0.15], [10.75, 0.0], [11.3, -0.2], [11.75, 0.02])], lidL: 0.28, lidR: 0.28, open: m * 0.8, smile: 0.1, brow: -0.1, browR: 0.5 * on(t, 11.75, 0.2), blink: hit(t - 11.95, 0.13), blinks: false, handR: [0.30, -0.36, 0.44], handL: [-0.52, -0.42, 0.42] }} />
    </Kitchen>
  ) };
};

/* ==================== Wednesday: the barbecue. Look at the dial ==================== */
const signT = (() => { const c = document.createElement("canvas"); c.width = 512; c.height = 384; const g = c.getContext("2d")!; g.fillStyle = "#26332e"; g.fillRect(0, 0, 512, 384); g.fillStyle = "#f4efe2"; g.textAlign = "center"; g.font = "700 70px 'Patrick Hand', Inter, sans-serif"; g.fillText("WEDNESDAY", 256, 160); g.fillStyle = "#ffd23f"; g.fillText("BBQ", 256, 280); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
const signM = skin("#ffffff", { map: signT, r: 0.9, fill: 0.14 }), PLANE = new THREE.PlaneGeometry(1, 1);
const wedShot = (t: number): Shot => {
  const f = on(t, WEDFIRE[0], 0.08) * (1 - on(t, WEDFIRE[1], 0.15)), dk = on(t, SHADOW, 0.45), up = on(t, SHADOW + 0.35, 0.35), z0 = -1.6, b: St = { p: [-0.86, 0, z0 + 0.62], ry: 0.75 - 0.4 * up, sq: 0.80 + 0.14 * up }, kp: KeithP = { t, at: [-0.62, 0.55, z0], r: [0, 1.25 - 0.75 * up, 0], proud: 0.7 + 0.3 * f, open: Math.max(f, 0.35 * up), puff: 0.2 + 0.5 * f, neck: 0.15 + 0.4 * f + 0.4 * up, flap: 0.4 * f, look: [0, 0.6 * up], nod: -0.45 * up, wide: up * 0.8, happy: (1 - f) * (1 - up) * 0.5 }, beak = keithBeak(kp), nz: V3 = [beak[0] - 0.14, beak[1] - 0.12, beak[2] + 0.22];
  const g: V3 = [0.36, 0, z0 + 0.1], lb: St = { p: [0.92, 0, z0 - 0.35], ry: -0.55 + 0.4 * up, k: 0.92 }, char = on(t, 12.95, 0.3), m = say(t, "real");
  return { c: curve(t, [[WED, 0.35, 1.25, z0 + 4.15, 0.02, 0.80, z0, 48, 0.02], [13.4, 0.0, 1.05, z0 + 3.85, -0.06, 0.72, z0, 48, 0], [14.3, -0.10, 0.98, z0 + 3.8, -0.10, 0.82, z0, 48, -0.01], [15.0, -0.06, 0.76, z0 + 3.7, -0.08, 1.05, z0, 51, 0.01], [LAND, 0.02, 0.62, z0 + 3.65, 0.0, 1.16, z0, 53, 0.03]]), sh: hand(t, 0.006 + 0.01 * up, f), ex: lerp(1, 0.44, dk), body: (
    <Lane t={t} at={[0, 0, z0]} shadow={3.6}>
      <group position={[-0.62, 0, z0]}><M g={BOX} m={woodM} p={[0, 0.27, 0]} s={[0.52, 0.54, 0.46]} /><M g={BOX} m={stickM} p={[0, 0.18, 0.232]} s={[0.54, 0.05, 0.02]} /><M g={BOX} m={stickM} p={[0, 0.40, 0.232]} s={[0.54, 0.05, 0.02]} /></group>
      <Keith {...kp} />
      <group position={[0.12, 0.98, z0 - 1.5]} rotation={[0, 0.0, -0.03]}><M g={BOX} m={stickM} p={[0, 0.52, -0.02]} s={[0.92, 0.74, 0.03]} /><mesh geometry={PLANE} material={signM} position={[0, 0.54, 0.0]} scale={[0.84, 0.63, 1]} />{[-1, 1].map((d) => <M key={d} g={BOX} m={stickM} p={[d * 0.40, -0.35, -0.02]} s={[0.05, 1.5, 0.04]} />)}</group>
      <group position={g}><M g={HALF} m={blackM} p={[0, 0.62, 0]} s={[0.33, 0.28, 0.33]} /><M g={TOR} m={blackM} p={[0, 0.62, 0]} r={[PI / 2, 0, 0]} s={0.33} />{[0, 1, 2].map((i) => { const a = i * TAU / 3 + 0.4; return <Sweep key={i} pts={[[0.16 * Math.cos(a), 0.42, 0.16 * Math.sin(a)], [0.22 * Math.cos(a), 0.2, 0.22 * Math.sin(a)], [0.30 * Math.cos(a), 0, 0.30 * Math.sin(a)]]} r={0.016} m={blackM} />; })}{[-3, -2, -1, 0, 1, 2, 3].map((i) => <M key={i} g={BOX} m={blackM} p={[i * 0.085, 0.63, 0]} s={[0.012, 0.012, 0.58 - 0.02 * i * i]} />)}
        {[-1.5, -0.5, 0.5, 1.5].map((i) => <M key={i} g={MID} m={char > 0.5 ? charM : sausM} p={[i * 0.115, 0.675 + 0.05 * hit(t - 12.95 - 0.05 * i, 0.3), 0.02 * i]} r={[0, 0.15 * i, 0]} s={[0.042, 0.042, 0.14]} />)}</group>
      {char > 0.3 && <AirPuffs max={14} list={smokeUp(t, [g[0], 0.72, g[2]], char * (1 - 0.5 * up), 12, 1)} />}
      <Hero t={t} b={lb} color="#ffd23f" heldR={<group rotation={[0.5, 0, 0.3]}><M g={CYL} m={stringM} p={[0, 0.16, 0.05]} s={[0.014, 0.40, 0.014]} /><M g={BOX} m={stringM} p={[0, 0.38, 0.05]} s={[0.12, 0.10, 0.015]} /></group>} pose={{ look: [up ? 0.2 : -0.1, up ? 0.75 * up : -0.2], smile: 0.8 - 1.2 * up, open: Math.max(0.35 * f, 0.45 * up, 0.2), wide: 0.6 * up + 0.4 * f, brow: 0.3 + 0.5 * up, worry: up, blinks: up === 0, handR: [0.52, 0.02 + 0.2 * f, 0.36], leaf: 0.1 + 0.2 * f }} hat={<group position={[0, -0.18, 0.02]}><M g={BALL} m={apronM} p={[0, -0.06, 0.05]} s={[0.47, 0.24, 0.455]} /></group>} />
      <Hero t={t} b={b} pose={{ look: [kf(t, [12.4, 0.1], [12.7, 0.5], [13.7, 0.4], [14.0, 0], [14.6, 0.1]), kf(t, [12.4, 0], [12.7, 0.3], [14.0, 0.05], [14.6, 0.7])], open: Math.max(m, 0.25 * up), smile: 0.85 - 1.1 * up, squint: 0.5 * f, brow: 0.3 + 0.4 * up, worry: 0.8 * up, wide: 0.7 * up, blinks: up === 0, tuck: 0.5 - 0.3 * up, handR: at(add3(nz, [-0.10, -0.06, 0.02]), b, 1 - 0.7 * up), handL: at([-0.62, 0.42, z0 + 0.98], b, 1 - 0.8 * up), wind: 0.4 * f + 0.6 * on(t, 15.2, 0.4) }} />
      <GasCan at={[-0.42, 0, z0 + 1.05]} r={[0, 0.08, 0]} s={0.20} fuel={0} t={t} nozzle={up < 0.5 ? nz : [-0.2, 0.25, z0 + 0.7]} aim={[0.95, 0.12, -0.05]} />
      {t > 14.55 && t < REPLAY[0] && <Dragon t={t} at={[0.25, 7.2, lerp(5, -34, (t - 14.55) / 1.3)]} ry={PI} head={[0.25, 11.4, lerp(5, -34, (t - 14.55) / 1.3) - 3.4]} hr={[0.1, PI, 0]} wings={1} flapA={0.5} />}
      <Jet t={t} from={beak} dir={[0.985, -0.02, 0.10]} len={1.35} w={0.5} n={70} since={WEDFIRE[0]} until={WEDFIRE[1]} seed={8} />
    </Lane>
  ) };
};

/* ==================== a real one ==================== */
const D0: V3 = [0, 0, -11.4];
const landShot = (t: number): Shot => {
  const dn = clamp01((t - LAND) / (THUMP - LAND)), y = 12 * (1 - dn) ** 1.3, th = t - THUMP, q = hit(th, 0.7), jaw = kf(t, [ROAR[0] - 0.2, 0], [ROAR[0], 1], [ROAR[1], 0.9]), sq = 0.12 * Math.exp(-Math.max(0, th) * 4) * (th > 0 ? 1 : 0);
  const pb: St = { p: [0.52, 0.10 * hit(th - 0.02, 0.22), -1.5], ry: PI - 0.25, sq: 0.88 - 0.10 * hit(th, 0.3) };
  return { c: curve(t, [[LAND, 0.30, 0.42, 1.9, 0.0, 4.4, -9, 62, 0.05], [THUMP, 0.26, 0.42, 1.75, 0.0, 3.3, -9, 62, 0.02], [RUN, 0.14, 0.40, 1.25, 0.0, 3.5, -9, 60, -0.03]]), sh: add3(hand(t, 0.01, 1), [0, 0.16 * ring(th, 7, 5), 0]), ex: 0.86, body: (
    <Lane t={t} at={[0, 0, -4]} shadow={10} flags={false}>
      <Dragon t={t} at={add3(D0, [0, y, 0])} head={v3(t, [LAND, [0, y + 5.6, -7.6]], [THUMP, [0, y + 4.6, -7.4]], [ROAR[0], [0, 6.0, -7.9]], [RUN, [0, 4.9, -6.7]])} hr={[kf(t, [LAND, 0.5], [THUMP, 0.65], [ROAR[0], -0.05], [RUN, 0.3]), 0.05 * Math.sin(t * 5), 0]} wings={1} flapA={0.55 * (1 - on(t, THUMP, 0.3)) + 0.05} low={sq * 4} brow={1} jaw={jaw} look={[0, -0.3]} breath={jaw} />
      <AirPuffs max={60} list={[...dustRing(th, [0, 0, -9.5], 5.5, 34), ...dustRing(th - 0.05, [0.4, 0, -3.5], 2.2, 16)]} />
      <Hero t={t} b={pb} pose={{ handL: [-0.55, 0.45, 0.25], handR: [0.5, 0.3, 0.35], wind: 1, tuck: 0.3 }} /><Keith t={t} at={[-0.22, 0.12 * hit(th - 0.02, 0.2), -1.75]} r={[0, PI + 0.2, 0]} proud={0.2} flap={0.5 * q} neck={0.6} />
    </Lane>
  ) };
};
const RUNNERS = Array.from({ length: 13 }).map((_, i) => ({ i, x: -1.45 + 2.9 * hash(i * 3 + 1), z: -8.2 + 0.62 * i + 0.4 * hash(i), v: 5.2 + 1.5 * hash(i * 7), s: 0.9 + 0.25 * hash(i * 5) }));
const runShot = (t: number): Shot => {
  const a = t - RUN, clear = on(t, NOTKEITH - 0.25, 0.5), hd = v3(t, [RUN, [0, 5.2, -7.4]], [NOTKEITH, [0, 4.5, -6.9]], [HIDE, [0, 3.7, -6.3]]);
  return { c: curve(t, [[RUN, 0.35, 0.62, 2.4, 0.0, 1.7, -5, 54, -0.04], [18.6, 0.15, 0.55, 1.75, 0.0, 1.20, -5, 56, 0.02], [HIDE, 0.02, 0.42, 1.05, 0.0, 0.75, -5, 58, 0]]), sh: hand(t, 0.012, 1.4 * (1 - clear)), ex: 0.9, body: (
    <Lane t={t} at={[0, 0, -2.5]} shadow={6} flags={false}>
      <Dragon t={t} at={D0} head={hd} hr={[0.42, 0.10 * Math.sin(t * 1.4), 0]} wings={0.8} brow={1} jaw={kf(t, [RUN, 0.9], [18.2, 0.1], [HIDE, 0.12])} look={[0, -0.35]} />
      {RUNNERS.map((q) => { const z = q.z + q.v * a; const cz = lerp(2.4, 1.2, clamp01(a / 1.2)), near = smooth((z - cz + 2.6) / 2.0), sd = q.x < 0 ? -1 : 1; return z > cz - 0.45 ? null : <Folk key={q.i} t={t} i={q.i} at={[lerp(q.x, sd * Math.max(1.0, Math.abs(q.x)), near) + 0.08 * Math.sin(a * 6 + q.i), 0.06 * Math.abs(Math.sin(a * 14 + q.i)), z]} ry={0.05 * Math.sin(q.i)} walk={z * 0.8} open={1} cheer={0} s={q.s} bag={false} look={[0, 0.3]} />; })}
      {(() => { const z = -2.6 + 5.4 * a; return z > 1.2 ? null : <Hero t={t} b={{ p: [-0.62 - 0.35 * clamp01((z + 1.5) / 2), 0.05 * Math.abs(Math.sin(a * 14)), z], ry: 0.05, rx: 0.14, k: 0.92 }} color="#ffd23f" pose={{ run: 1, stride: a * 15, open: 1, round: 0.2, wide: 1, worry: 1, brow: 1, up: 1, leaf: -0.5 }} />; })()}
      <AirPuffs max={60} list={Array.from({ length: 44 }).map((_, i) => { const u = clamp01((a - 0.25 - 0.8 * hash(i * 3)) / 1.1), th = i * 2.4; return { p: [1.6 * Math.cos(th) * (0.4 + hash(i)), 0.15 + 0.75 * u * hash(i * 5), -2.6 + 3.6 * hash(i * 7) + 0.5 * u] as V3, s: 0.18 + 0.55 * u, o: u <= 0 ? 0 : 0.55 * (1 - u) ** 1.2, c: "#dccbac", r: i }; })} />
      <Keith t={t} at={[0, 0, -1.9]} r={[0, PI - 0.18, 0]} proud={0.6 + 0.4 * clear} neck={0.35} turn={kf(t, [19.3, 0], [19.6, -1.25], [20.0, -1.25], [20.3, 0])} tilt={kf(t, [19.3, 0], [19.6, 0.12])} look={[0.2, 0.1]} s={1.0} flap={0.08 * (1 - clear)} />
    </Lane>
  ) };
};

/* ==================== Pip has to choose ==================== */
const PB: V3 = [1.30, 0, -2.55], KS: V3 = [0.02, 0, -2.75];
const hideShot = (t: number): Shot => {
  const m = say(t, "keith", "youre"), lean = on(t, HIDE + 0.05, 0.25), b: St = { p: [PB[0] - 0.02, 0, PB[2] - 0.75], ry: -0.55, rz: 0.16 * lean, sq: 0.94 }, bk = hit(t - 21.95, 0.3);
  return { c: curve(t, [[HIDE, -0.52, 0.98, -1.15, 1.05, 0.86, -3.3, 44, 0.04], [21.4, -0.36, 0.94, -1.32, 1.08, 0.86, -3.3, 42, 0.02], [PROUD, -0.24, 0.92, -1.44, 1.10, 0.86, -3.3, 40, 0]]), sh: hand(t, 0.007, 0.8), ex: 0.92, body: (
    <Lane t={t} at={[0.8, 0, -3]} shadow={3.5}>
      <Hero t={t} b={b} pose={{ look: [-0.45, -0.1], open: Math.max(m, 0.12), round: 0.2 * m, smile: -0.45, worry: 1, brow: 0.8, wide: 0.75, pup: 0.8, handR: [0.62, 0.05, 0.42], handL: g3(t, [[20.4, [-0.5, -0.2, 0.4]], [20.6, [-0.52, 0.02, 0.62]], [20.75, [-0.40, -0.05, 0.62]], [20.95, [-0.54, 0.05, 0.62]], [21.4, [-0.30, -0.18, 0.62]], [21.9, [-0.12, -0.30, 0.58]]]), leaf: 0.1 + 0.05 * Math.sin(t * 30), sad: 0.2 + 0.6 * bk, blinks: false }} />
    </Lane>
  ) };
};
const proudShot = (t: number): Shot => ({ c: curve(t, [[PROUD, 0.76, 0.42, -1.50, 0.10, 0.44, -2.75, 40, -0.03], [BEST, 0.66, 0.44, -1.62, 0.12, 0.44, -2.75, 39, 0]]), sh: hand(t, 0.004), ex: 0.92, body: (
  <Lane t={t} at={KS} shadow={3}>
    <Dragon t={t} at={D0} head={[-0.3, 2.9, -6.6]} hr={[0.25, 0.1, 0]} wings={0.7} brow={1} jaw={0.1} look={[0.1, -0.4]} />
    <Keith t={t} at={KS} r={[0, PI - 1.25, 0]} turn={kf(t, [PROUD - 0.1, 0.3], [PROUD + 0.22, -1.32], [BEST, -1.32])} proud={1} neck={0.45} puff={0.35} look={[-0.05, 0.12]} wide={0.55} happy={0.10} tilt={0.10 + 0.05 * Math.sin(t * 5)} blink={hit(t - 22.75, 0.12)} />
  </Lane>
) });
const bestShot = (t: number): Shot => {
  const m = say(t, "best"), b: St = { p: [PB[0] - 0.02, 0, PB[2] - 0.75], ry: -0.55, rz: 0.12, sq: 0.95 }, w = on(t, 23.2, 1.2), sm = on(t, 24.5, 0.5);
  return { c: curve(t, [[BEST, -0.18, 0.94, -1.46, 1.16, 0.68, -3.3, 41, 0], [BUK, 0.0, 0.93, -1.68, 1.17, 0.68, -3.3, 39, 0.01]]), sh: hand(t, 0.004), ex: 0.94, body: (
    <Lane t={t} at={[0.8, 0, -3]} shadow={3.5}>
      <Hero t={t} b={b} pose={{ look: [-0.32, -0.22], open: m * 0.75, smile: lerp(-0.4, 0.35, sm), worry: 1, brow: 0.55, sad: 0.7 - 0.2 * sm, wet: 0.35 + 0.65 * w, tear: clamp01((t - 24.35) / 0.8), pup: 1.15, handR: [0.62, 0.05, 0.42], handL: [-0.14, -0.30, 0.56], blink: Math.max(hit(t - 23.12, 0.16), hit(t - 24.28, 0.13)), blinks: false, leaf: 0.16 }} />
    </Lane>
  ) };
};

/* ==================== Buk ==================== */
const KF: V3 = [0.25, 0, -1.55];
const bukKeith = (t: number): KeithP => { const inh = on(t, INHALE, 0.5) * (1 - on(t, FIRE[0], 0.12)), f = on(t, FIRE[0], 0.07) * (1 - on(t, FIRE[1] - 0.15, 0.15)); return { t, at: add3(KF, [0, 0, 0.05 * f]), r: [-0.04 * inh, PI - 0.28, 0], proud: 0.8 + 0.2 * f, neck: kf(t, [25.4, 0.1], [25.55, 0.5], [25.8, 0.2], [26.1, 0.5], [26.5, 0.2], [27.4, 0.75], [27.6, 0.55]), puff: 0.15 + 1.1 * inh + 0.3 * f, open: Math.max(f, 0.8 * say(t, "buk1", "buk2"), 0.25 * inh), nod: -0.30 * inh + 0.10 * f, turn: 0.12, squash: 1 + 0.06 * inh - 0.05 * f, flap: 0.5 * f + 0.15 * inh, wide: 0.5 * inh, lids: 0.35 * f, glow: 1.6 * inh }; };
const bukShot = (t: number): Shot => {
  const kp = bukKeith(t), beak = keithBeak(kp), f = on(t, FIRE[0], 0.07), creep = on(t, NOZZLE - 0.1, 0.5), b: St = { p: [lerp(-0.62, -0.46, creep), 0, lerp(-0.95, -1.30, creep)], ry: PI - 1.05, sq: 0.80 }, nz: V3 = [lerp(-0.12, 0.08, creep), lerp(0.40, 0.52, creep), lerp(-1.35, -1.85, creep)];
  const hd = v3(t, [BUK, [-0.25, 2.5, -5.6]], [25.8, [-0.20, 1.75, -4.75]], [26.8, [-0.18, 1.45, -4.35]], [27.5, [-0.20, 1.62, -4.6]], [28.3, [-0.2, 2.2, -5.6]]);
  return { c: curve(t, [[BUK, 0.95, 0.60, 1.55, -0.10, 0.98, -2.6, 55, 0.03], [26.3, 0.88, 0.56, 1.30, -0.08, 0.90, -2.6, 54, 0.01], [27.45, 0.80, 0.50, 0.85, -0.02, 0.74, -2.5, 51, 0], [WIDE, 1.0, 0.70, 1.6, -0.05, 1.05, -2.8, 58, -0.03]]), sh: hand(t, 0.005, 3 * f), ex: 0.94, body: (
    <Lane t={t} at={[0, 0, -2.6]} shadow={5}>
      <Dragon t={t} at={D0} head={hd} hr={[kf(t, [BUK, 0.3], [26, 0.18], [27.3, 0.05], [27.6, -0.3]), 0.12, kf(t, [25.6, 0], [26.0, 0.14], [26.9, 0.10], [27.3, 0])]} wings={0.7} brow={kf(t, [25.6, 1], [26.2, 0.2], [27.0, -0.1])} jaw={kf(t, [BUK, 0.12], [27.4, 0.05], [27.55, 0.5])} look={[0.10, -0.25]} wide={kf(t, [25.7, 0], [26.1, 0.4], [27.45, 0.5], [27.55, 1])} />
      <Keith {...kp} />
      <Hero t={t} b={b} pose={{ look: [0, 0], handR: at(add3(nz, [0.05, -0.02, 0.12]), b), handL: at([lerp(-0.45, -0.3, creep), 0.42, lerp(-0.62, -0.85, creep)], b), leaf: 0.1, wind: 1.2 * f }} />
      <GasCan at={[lerp(-0.30, -0.12, creep), 0, lerp(-0.40, -0.72, creep)]} r={[0, 0.25, 0]} s={0.17} fuel={0} t={t} nozzle={nz} aim={[0.15, 0.10, -1]} spark={Math.max(hit(t - 26.95, 0.14), hit(t - 27.15, 0.14), hit(t - 27.32, 0.14))} />
      <Jet t={t} from={beak} dir={[-0.045, 0.24, -1]} len={5.4} w={2.3} n={110} since={FIRE[0]} seed={5} speed={4.4} />
    </Lane>
  ) };
};
const wideShot = (t: number): Shot => {
  const kp = bukKeith(t), beak = keithBeak(kp);
  return { c: curve(t, [[WIDE, 1.2, 3.6, 5.8, 0, 2.6, -6, 60, -0.03], [SOOT, 1.45, 4.3, 7.4, 0, 2.8, -6, 60, 0.02]]), sh: hand(t, 0.03, 2), ex: 0.95, body: (
    <Lane t={t} at={[0, 0, -5]} shadow={11}>
      <Dragon t={t} at={D0} head={[-0.1, 3.6, -8.4]} hr={[-0.5, 0, 0]} wings={1} flapA={0.1} jaw={0.7} wide={1} soot={0.6} />
      <Keith {...kp} /><Hero t={t} b={{ p: [-0.46, 0, -1.30], ry: PI - 1.05, sq: 0.8, rx: -0.15 }} pose={{ up: 0.7, wind: 1.5, leaf: 0.4 }} />
      <Jet t={t} from={beak} dir={[-0.01, 0.30, -1]} len={13} w={4.8} n={130} since={FIRE[0]} until={FIRE[1] - 0.12} seed={5} speed={3.6} />
    </Lane>
  ) };
};

/* ==================== after ==================== */
const sootShot = (t: number): Shot => {
  const a = t - SOOT, cough = hit(t - 30.35, 0.35), hd: V3 = [0.02, 1.75 - 0.05 * cough, -4.4], hr: V3 = [0.04 + 0.12 * cough, 0.22, 0.03 * Math.sin(t * 2)], jaw = kf(t, [30.2, 0.03], [30.36, 0.6], [30.7, 0.05]), n = nose(hd, hr);
  return { c: curve(t, [[SOOT, 0.72, 1.42, -0.55, 0.06, 1.62, -4.2, 48, 0.02], [WOW, 0.60, 1.45, -0.95, 0.06, 1.62, -4.2, 46, 0]]), sh: hand(t, 0.005), ex: 0.96, body: (
    <Lane t={t} at={[0, 0, -4.5]} shadow={6} flags={false}>
      <Dragon t={t} at={D0} head={hd} hr={hr} wings={0.5} soot={1} wide={0.9} jaw={jaw} look={[kf(t, [29.8, 0], [30.0, -0.3], [30.2, 0.1]), -0.1]} blink={Math.max(hit(t - 29.95, 0.16), hit(t - 30.12, 0.16), 0.8 * cough)} />
      <AirPuffs max={50} list={[...smokeUp(t, add3(hd, [0, 0.7, 0]), 1, 16, 2.0, "#4a4448"), ...Array.from({ length: 22 }).map((_, i) => { const u = clamp01(a / (0.6 + 0.5 * hash(i))); return { p: [2.4 * (hash(i) - 0.5) + 0.1, 1.4 + 1.6 * (hash(i * 3) - 0.4) + u, -3.0 + hash(i * 5)] as V3, s: 0.35 + 0.5 * u, o: 0.65 * (1 - u), c: "#5a5256", r: i }; }), ...(t > 30.36 ? Array.from({ length: 10 }).map((_, i) => { const u = clamp01((t - 30.36) / 0.6); return { p: [n[0] + 0.25 * (hash(i) - 0.5) + 0.1 * u, n[1] - 0.25 + 0.2 * (hash(i * 3) - 0.5), n[2] + 0.2 + 0.9 * u * hash(i * 7)] as V3, s: 0.08 + 0.3 * u, o: 0.7 * (1 - u), c: "#3a3438", r: i }; }) : [])]} />
    </Lane>
  ) };
};
const CAN2: V3 = [0.05, 0, -0.18];
const wowShot = (t: number): Shot => {
  const b: St = { p: [0.34, 0, -0.85], ry: -0.22, sq: 0.92 }, m = say(t, "empty"), dn = on(t, 31.72, 0.3), nz: V3 = add3(toW([lerp(0.34, 0.42, dn), lerp(0.06, -0.12, dn), 0.62], b), [0, 0.1, 0]), macro = t >= DIAL, tap = Math.max(hit(t - 32.62, 0.16), hit(t - 32.86, 0.16));
  const cam = macro ? curve(t, [[DIAL, 0.12, 0.42, 1.05, 0.06, 0.17, -0.1, 40, 0.04], [REPLAY[0], 0.09, 0.32, 0.80, 0.06, 0.145, -0.1, 38, 0]]) : curve(t, [[WOW, 0.10, 0.86, 1.95, 0.24, 0.62, -0.7, 43, 0.02], [DIAL, 0.08, 0.76, 1.80, 0.22, 0.54, -0.7, 43, -0.01]]);
  return { c: cam, sh: hand(t, 0.004), body: (
    <Lane t={t} at={[0, 0, -0.8]} shadow={3}>
      <Hero t={t} b={b} pose={{ look: [kf(t, [31.1, 0.25], [31.7, 0.2], [31.95, -0.35]), kf(t, [31.1, 0.0], [31.7, 0.05], [31.95, -0.65])], open: Math.max(m, 0.4 * (1 - on(t, 31.4, 0.2))), smile: kf(t, [31.3, 0.95], [31.8, 0.3], [32.1, -0.1]), brow: 0.6, browL: 0.4 * dn, wide: 0.3 + 0.3 * dn, worry: 0.3 * dn, handR: at(add3(nz, [-0.02, -0.12, 0]), b), handL: at(macro ? [CAN2[0] - 0.13, 0.30 + 0.0 * tap, CAN2[2] + 0.42 - 0.17 * tap] : [CAN2[0] - 0.14, 0.42, CAN2[2] + 0.12], b, macro ? 1 : dn), leaf: 0.3 + 0.1 * Math.sin(t * 3), blinks: false, blink: hit(t - 31.62, 0.13) }} />
      <GasCan at={CAN2} r={[0.03 * tap, 0.10, 0]} s={0.20} fuel={0.012 * ring(t - 32.62, 9, 6)} t={t} nozzle={nz} aim={[0.1, 0.95, 0.3]} />
      <AirPuffs max={12} list={smokeUp(t, [-0.5, 0.0, -2.5], 0.6, 10, 2, "#8d8488")} />
      <Keith t={t} at={[-0.58, 0, -1.35]} r={[0, 0.25, 0]} proud={1} happy={0.5} neck={0.3} />
    </Lane>
  ) };
};
/** the two fires again, with the camera on the dial */
const REPD: [V3, V3][] = [[[-0.42, 0, -0.55], [0, 0.08, 0]], [CAN1, CAN1R]];
const replayCam = (t: number) => { const z0 = -1.6; if (t < REPLAY[1]) return curve(t - REPLAY[0], [[0, 0.10, 0.62, z0 + 3.9, -0.36, 0.46, z0 + 0.6, 40, 0], [0.55, -0.02, 0.50, z0 + 3.1, -0.40, 0.34, z0 + 0.9, 38, 0]]); return curve(t - REPLAY[1], [[0, 0.95, 5.50, 2.30, 0.46, 5.22, -0.1, 42, 0], [0.55, 0.88, 5.32, 1.85, 0.50, 5.08, -0.1, 39, 0]]); };
export const replayDial = (t: number) => { const [p, r] = REPD[t < REPLAY[1] ? 0 : 1], s = t < REPLAY[1] ? 0.20 : 0.17, q = onScreen(dialAt(p, r, s), replayCam(t)); return [q[0], q[1], q[2] * s * 1.25]; };
const replayShot = (t: number): Shot => t < REPLAY[1] ? { ...wedShot(12.78 + (t - REPLAY[0]) * 0.7), sh: [0, 0, 0], c: replayCam(t) } : { ...chimneyFire(t), sh: [0, 0, 0], c: replayCam(t) };
/** the hook again, from the side nobody saw: the fire is on, and Pip is behind the chimney with the can */
const chimneyFire = (t: number): Shot => { const q = 1.95 + (t - REPLAY[1]) * 0.7, s = hookShot(q), kp = hookKeith(q, 1); return { ...s, body: <>{s.body}<Jet t={q} from={keithBeak(kp)} dir={[0.62, 0.30, 0.95]} len={3.1} w={0.95} n={80} /></> }; };

/* ==================== Buk? ==================== */
const KM: V3 = [-0.06, 0, -2.2];
const mumShot = (t: number): Shot => {
  const nz = on(t, 37.2, 0.45), hd = v3(t, [MUM, [0.75, 2.3, -4.9]], [35.7, [0.62, 1.30, -4.35]], [36.6, [0.55, 1.02, -4.05]], [37.3, [0.46, 0.86, -3.72]], [END, [0.44, 0.82, -3.66]]), hr: V3 = [kf(t, [MUM, 0.35], [35.8, 0.16], [37.5, 0.12]), -0.22, kf(t, [35.4, 0], [35.8, 0.16], [36.5, 0.10], [37.4, -0.12])];
  return { c: curve(t, [[MUM, 0.95, 0.66, 0.60, 0.18, 0.92, -3.2, 50, 0.02], [36.4, 0.62, 0.58, 0.32, 0.18, 0.74, -3.2, 48, 0], [END, 0.42, 0.54, 0.05, 0.16, 0.66, -3.2, 46, -0.02]]), sh: hand(t, 0.005), body: (
    <Lane t={t} at={[0, 0, -3]} shadow={5}>
      <Dragon t={t} at={D0} head={hd} hr={hr} wings={0.35} soot={0.85} sad={0.55} wide={0.35 * (1 - nz)} look={[-0.35, -0.35]} jaw={0.32 * say(t, "mum1", "mum2")} blink={Math.max(hit(t - 35.35, 0.16), 0.92 * nz)} squint={0.7 * nz} />
      <Keith t={t} at={add3(KM, [0.05 * nz, 0.05 * hit(t - 36.42, 0.3), 0])} r={[0, kf(t, [MUM, PI - 0.9], [35.6, PI - 1.0], [37, PI - 1.25]), 0.07 * nz]} neck={kf(t, [35.7, 0.2], [36.3, 0.7], [37.2, 0.4])} open={0.8 * say(t, "buk4")} proud={0.4 + 0.6 * hit(t - 36.42, 0.6)} turn={0.35} look={[0, 0.25]} happy={0.9 * nz} wide={0.6 * (1 - nz)} flap={0.7 * hit(t - 36.42, 0.7)} tilt={-0.18 * nz} />
      {nz > 0 && [0, 1, 2].map((i) => { const u = clamp01((t - 37.35 - i * 0.16) / 0.9); return u <= 0 || u >= 1 ? null : <Heart key={i} at={[0.02 + 0.22 * (i - 1), 0.95 + 0.55 * u, -2.5 + 0.1 * i]} s={0.09 * Math.min(1, u * 7) * (1 - smooth((u - 0.75) / 0.25))} r={0.25 * Math.sin(t * 5 + i)} />; })}
    </Lane>
  ) };
};
const heartG = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.9); s.bezierCurveTo(-1.5, 0.1, -0.9, 1.2, 0, 0.45); s.bezierCurveTo(0.9, 1.2, 1.5, 0.1, 0, -0.9); return new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3 }); })(), heartM = skin("#ff4a6a", { r: 0.3, coat: 0.6, fill: 0.35 });
const Heart: React.FC<{ at: V3; s: number; r: number }> = ({ at: p, s, r }) => <mesh geometry={heartG} material={heartM} position={p} rotation={[0, r, r * 0.5]} scale={s} />;

/* ==================== Nobody tell him ==================== */
const endShot = (t: number): Shot => {
  const b: St = { p: [0.30, 4.52, 0.98], ry: 0.10, sq: 0.88 + 0.02 * Math.sin(t * 3), rz: -0.03 }, m = say(t, "tell"), f = on(t, LASTFIRE, 0.07), eye = on(t, EYE, 0.35), see = on(t, EYE + 0.22, 0.12), hdE: V3 = [-0.42, 7.18, -2.4], hrE: V3 = [0.20, 0.12, 0.04], kp: KeithP = { ...hookKeith(t, 0), r: [0, 0.42, 0], proud: 1, open: Math.max(f, 0.35 * on(t, 40.4, 0.2)), puff: 0.35 + 0.9 * on(t, 40.35, 0.35) * (1 - f), neck: 0.2 + 0.5 * on(t, 40.35, 0.35), nod: -0.3 * on(t, 40.35, 0.35), happy: 0.3 * (1 - f), flap: 0.35 * f, blink: 0 }, beak = keithBeak(kp), sh = on(t, 38.32, 0.2) * (1 - on(t, 40.1, 0.2));
  const K = on(t, 40.62, 0.62);
  const a = curve(t, [[END, 0.20, 5.30, 3.75, 0.12, 5.30, 0.5, 48, 0.02], [39.4, 0.14, 5.32, 3.50, 0.08, 5.32, 0.5, 47, 0], [40.6, 0.0, 5.34, 3.35, 0.02, 5.38, 0.5, 48, 0.01]]), h0 = [-0.95, 5.33, 2.44, 0.22, 5.91, 0.28, 50, 0.027];
  return { c: a.map((x, i) => lerp(x, h0[i], K)), sh: hand(t, 0.006), body: (
    <RoofTop t={t} a={4} r={0}>
      <Dragon t={t} at={[-1.2, 1.4, -7.6]} ry={0.05} head={hdE} hr={hrE} hs={0.82} wings={0.25} soot={0.55} blink={1 - eye} look={[0.35, -0.05]} brow={0.6 * eye} breath={Math.sin(t * 2)} />
      <Chimney /><Keith {...kp} />
      {K < 0.72 && <Hero t={t} b={{ ...b, p: add3(b.p, [0.5 * K, -2.2 * K * K, 0.3 * K]) }} pose={{ look: [kf(t, [39.9, 0], [EYE + 0.35, -0.55], [40.45, -0.55], [40.6, 0.05]), 0.03 + 0.25 * see], open: Math.max(m, 0.12 * see), smile: lerp(0.15, -0.5, see), worry: 1, brow: 0.6 + 0.4 * see, wide: 0.45 + 0.55 * see, pup: 1 - 0.35 * see, handL: g3(t, [[38.2, [-0.5, -0.3, 0.4]], [38.42, [-0.33, -0.02, 0.60]], [40.1, [-0.33, -0.02, 0.60]], [40.35, [-0.34, -0.22, 0.52]]]), handR: [0.56, -0.28, 0.32], leaf: 0.05 + 0.2 * see * Math.sin(t * 40) * (1 - on(t, 40.4, 0.2)), blinks: false, blink: Math.max(hit(t - 39.1, 0.13), hit(t - 40.42, 0.12)), tuck: 0.3, sad: 0.2 * sh }} />}
      <Jet t={t} from={beak} dir={[0.62, 0.30, 0.95]} len={3.1} w={0.95} n={80} since={LASTFIRE} />
    </RoofTop>
  ) };
};

const CUTS: [number, (t: number) => Shot][] = [[TUE, hookShot], [FLY, tueShot], [KNIGHTS, flyShot], [WED, knightShot], [LAND, wedShot], [RUN, landShot], [HIDE, runShot], [PROUD, hideShot], [BEST, proudShot], [BUK, bestShot], [WIDE, bukShot], [SOOT, wideShot], [WOW, sootShot], [REPLAY[0], wowShot], [MUM, replayShot], [END, mumShot], [1e9, endShot]];
export const Scenes: React.FC<{ t: number }> = ({ t }) => {
  const i = CUTS.findIndex(([end]) => t < end), s = CUTS[i][1](t);
  return <><Exposure value={s.ex ?? 1} /><Rig s={s} /><React.Fragment key={i}>{s.body}</React.Fragment><Look bloom={s.bloom ?? 0.5} threshold={1} ao={0} /></>;
};
void spring01; void place;
