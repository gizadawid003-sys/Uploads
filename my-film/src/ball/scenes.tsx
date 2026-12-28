/* Every shot of the balloon town. Camera numbers are in town metres; the rig lifts them to wherever the town hangs. */
import React from "react";
import * as THREE from "three";
import { Exposure } from "../core/rig";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { Look } from "../kit/look";
import { add3, hit, ring, talk, wobble } from "../kit/motion";
import { AirPuffs } from "../list/outside";
import { Folk } from "../words/cast";
import { BALL, DOT, MID, Sweep, skin } from "../tall/cast";
import { Hero, Pose, St, mixG, toB, toW } from "../tall/pip";
import { PI, Rig, Shot, TAU, curve, g3, g4, hand, kf, on, v3 } from "../drag/lib";
import { Bal, Burst, Case, CorkBurst, Mole, NormP, Norman, normIn, normTo } from "./cast";
import { Town, slot } from "./town";
import { AH, BLOW, BLOW2, BLOW3, BOUNCE, CHOO, CORKS, DOWN, DROP, GATE, GROUND, GULP, HUG, LEAVE, LINE, MOLE, POP1, SHOUT, SINK, SLIDE, SPACE, THERE, THUD, TIPTOE, TUNE, UPSHOT, WIDE, dark, height } from "./timeline";

const say = (t: number, ...ids: string[]) => Math.max(0, ...ids.map((id) => talk(t, LINE(id))));
const at = (w: V3, b: St, k = 1) => g4(toB(w, b), k);
const BOX = new THREE.BoxGeometry(1, 1, 1), CONE = new THREE.ConeGeometry(1, 1, 12);
const iceM = skin("#cfeaff", { r: 0.08, coat: 1.6, rim: 0.9, fill: 0.3, opacity: 0.85 }), frostM = skin("#eef8ff", { r: 0.9, rim: 0.6, fill: 0.3 }), trayM = skin("#b8854a", { r: 0.8 }), corkM = skin("#d9a868", { r: 0.95, fill: 0.1 }), postM = skin("#8a6a4a", { r: 0.8 });
type S2 = Shot & { Y?: number };
const lift = (s: S2): Shot => ({ ...s, c: s.c.map((v, i) => (i === 1 || i === 4 ? v + (s.Y ?? 0) : v)) });
const jolt = (t: number) => ring(t - POP1, 5, 5);

/* ==================== 99 balloons. And a hedgehog ==================== */
const N0: V3 = [-0.22, 0.03, 5.35];
const hookShot = (t: number): S2 => {
  const Y = height(t);
  return { Y, near: 0.1, c: curve(t, [[-0.4, 6.5, 6.0, 34, 0, 5.9, 0, 45, 0.02], [0.45, 5.2, 5.4, 30, 0, 5.6, 0, 45, 0.01], [1.95, 2.0, 2.4, 16.5, 0, 2.2, 3, 45, -0.02], [2.75, 0.50, 0.95, 10.0, 0.18, 0.62, 4.6, 44, -0.01], [GATE, 0.34, 0.80, 9.0, 0.20, 0.55, 4.6, 43, 0]]), sh: hand(t, 0.006), body: (
    <Town t={t} Y={Y} size={kf(t, [2.0, 13], [2.7, 5])} at={[0, 1, kf(t, [2.0, 1], [2.7, 4.5])]}>
      <Norman t={t} at={N0} r={[0, PI + 0.05 * Math.sin(t * 2), 0]} case />
      <Hero t={t} b={{ p: [0.72, 0, 4.75], ry: -0.25, sq: 1 + 0.05 * Math.sin(t * 9) }} pose={{ look: [-0.35, -0.1], smile: 0.8, open: 0.45 * say(t, "town"), brow: 0.5, handR: [0.66, 0.62 + 0.0, 0.2], handL: [-0.62, 0.35 + 0.12 * Math.sin(t * 12), 0.35], leaf: 0.1 * Math.sin(t * 9) }} />
      {[[-1.5, 1.6, 0], [1.9, 1.2, 3], [-0.6, 0.2, 5]].map(([x, z, i], k) => <Folk key={k} t={t} i={i} at={[x, 0, z]} ry={0.2 * (k - 1)} look={[0, 0]} bag={false} cheer={0} s={0.9} />)}
      <Bal t={t} at={[1.0, 0.92, 5.5]} hand={[1.12, 0.3, 6.05]} s={0.2} />
    </Town>
  ) };
};
/** the gate from inside: his face, a wave, one balloon less */
const helloShot = (t: number): S2 => {
  const Y = height(t), j = jolt(t), wv = on(t, 4.62, 0.25), rch = on(t, 5.3, 0.3), aw = on(t, POP1 + 0.05, 0.15);
  // he faces the square: towards -z, so the camera stands in the square and looks at +z
  const me: Pick<NormP, "at" | "r"> = { at: [0.10, 0.03, 5.15], r: [0, PI + 0.12, 0] }, b: St = { p: [0.86, 0, 4.72], ry: PI + 1.05, sq: 1 - 0.04 * j, k: 0.95 };
  const balAt: V3 = [-0.34, 0.82, 5.12], paw = v3(t, [4.55, [-0.22, 0.24, 4.98]], [4.8, [-0.26, 0.56, 4.95]], [5.25, [-0.28, 0.58, 4.95]], [5.60, [-0.38, 0.84, 5.02]], [5.85, [-0.14, 0.36, 4.86]]), wag: V3 = [0.035 * Math.sin(t * 17) * wv * (1 - rch), 0, 0];
  return { Y, c: curve(t, [[GATE, 0.00, 0.86, 0.75, 0.34, 0.52, 5.2, 46, 0.03], [4.6, 0.12, 0.74, 1.15, 0.30, 0.52, 5.2, 45, 0], [TIPTOE, 0.30, 0.68, 1.65, 0.32, 0.52, 5.2, 44, -0.03]]), sh: add3(hand(t, 0.005), [0, 0.05 * j, 0]), body: (
    <Town sign={false} t={t} Y={Y} size={3.6} at={[0, 0.8, 4.6]} jolt={Math.max(0, j)}>
      <Norman t={t} {...me} case={false} handL={[-0.40, 0.22, 0.24]} handR={normIn(add3(paw, wag), me)} open={Math.max(say(t, "hello") * 0.9, say(t, "sorry") * 0.5)} smile={kf(t, [POP1, 0.85], [POP1 + 0.15, -0.35], [6.2, -0.1])} wide={0.9 * aw * (1 - on(t, 6.0, 0.4))} worry={aw} sad={0.55 * on(t, 6.0, 0.4)} look={[kf(t, [3.4, 0.25], [4.5, 0.1], [5.2, -0.2], [5.55, -0.5], [6.1, 0.35]), kf(t, [3.4, 0.4], [4.4, 0.25], [5.55, 0.35], [6.1, 0.35])]} blink={Math.max(hit(t - 4.3, 0.13), hit(t - POP1, 0.12), hit(t - 6.75, 0.13))} squash={1 - 0.06 * j + 0.04 * hit(t - 4.72, 0.3)} />
      <group position={[0.38, 0.17, 5.35]} rotation={[0, PI + 0.3, 0]}><Case at={[0, 0, 0]} s={0.86} /></group>
      {t < POP1 && <Bal t={t} at={balAt} hand={[-0.42, 0.05, 5.55]} s={0.17} squash={1 - 0.12 * on(t, 5.5, 0.12)} />}<Burst a={t - POP1} at={balAt} s={0.17} />
      <Hero t={t} b={b} pose={{ look: [kf(t, [3.4, 0.1], [5.6, 0.15]), kf(t, [3.4, -0.2], [5.7, 0.0], [6.0, -0.25])], open: Math.max(0.5 * on(t, POP1 + 0.12, 0.08) * (1 - on(t, 6.5, 0.2)), 0), round: on(t, POP1 + 0.1, 0.1), smile: 0.75 * (1 - on(t, POP1, 0.1)) - 0.3 * on(t, 6.5, 0.2), wide: 0.15 + 0.85 * on(t, POP1, 0.1), brow: 0.4 + 0.5 * on(t, POP1, 0.1), worry: 0.6, leaf: 0.3 * j, handL: g3(t, [[5.6, [-0.5, -0.35, 0.3]], [5.8, [-0.34, 0.04, 0.56]], [6.8, [-0.34, 0.02, 0.56]]]), handR: g3(t, [[5.6, [0.6, -0.35, 0.3]], [5.8, [0.34, 0.04, 0.56]], [6.8, [0.34, 0.02, 0.56]]]) }} />
    </Town>
  ) };
};
/* ==================== He's very careful ==================== */
const LOW: { x: number; z: number; c: string; h: number }[] = Array.from({ length: 6 }).map((_, i) => ({ x: -1.65 + 0.62 * i, z: 2.6 + (i % 2 ? 0.42 : -0.42), c: ["#2f8fff", "#ffb020", "#f0263a", "#30c060", "#ff5fa0", "#a050e8"][i], h: 0.42 + 0.05 * (i % 3) }));
const tipShot = (t: number): S2 => {
  const Y = height(t), u = (t - TIPTOE) / (CORKS - TIPTOE), x = -1.45 + 2.6 * u, ph = (t - TIPTOE) * 1.9, st = 0.5 - 0.5 * Math.cos(ph * TAU * 1), b: St = { p: [x - 1.0 + 0.1 * st, 0, 1.75], ry: 0.55, sq: 0.98 }, m = say(t, "norman", "careful"), near = LOW.map((q) => Math.exp(-(((q.x - x) / 0.26) ** 2)));
  return { Y, c: curve(t, [[TIPTOE, x - 0.25, 0.86, 6.0, x - 0.42, 0.54, 2.4, 50, 0.01], [8.2, x - 0.38, 0.82, 5.95, x - 0.46, 0.54, 2.4, 50, 0], [CORKS, x - 0.50, 0.78, 5.85, x - 0.46, 0.54, 2.4, 49, -0.01]]).map((v, i) => (i === 0 || i === 3 ? v : v)), sh: hand(t, 0.005), body: (
    <Town t={t} Y={Y} size={3.4} at={[x, 0.8, 2.4]}>
      {LOW.map((q, i) => { const away = near[i]; return <Bal key={i} t={t} at={[q.x, q.h + 0.02 * away, q.z + (i % 2 ? 0.10 : -0.10) * away]} hand={[q.x, 0.01, q.z + (i % 2 ? 0.12 : -0.12)]} s={0.17} color={q.c} squash={1 + 0.10 * away} r={[(i % 2 ? 0.25 : -0.25) * away, 0, 0]} />; })}
      <Norman t={t} at={[x, 0.02 + 0.05 * Math.abs(Math.sin(ph * PI)), 2.6]} r={[0.10, 0.35, 0.05 * Math.sin(ph * TAU)]} walk={ph} squash={1.10} look={[0.35, -0.25]} smile={-0.05} worry={0.7} wide={0.3} handL={[-0.36, 0.62, 0.22]} handR={[0.36, 0.62, 0.22]} blink={0} />
      <Hero t={t} b={b} pose={{ look: [0.25, -0.1], open: m * 0.8, smile: 0.35, brow: 0.3, worry: 0.3, leaf: 0.05 * Math.sin(t * 6), handR: [0.58, -0.10, 0.45], handL: [-0.6, -0.4, 0.2] }} />
    </Town>
  ) };
};
/* ==================== a cork on every spine ==================== */
const corkShot = (t: number): S2 => {
  const Y = height(t), n = clamp01((t - 9.55) / 1.75), kk = n ** 0.8, turn = on(t, 11.05, 0.45), np: NormP = { t, at: [0.22, 0.03, 3.1], r: [0, lerp(PI * 0.80, 0.0, turn), 0] }, b: St = { p: [-0.62, 0, 3.0], ry: 0.95 - 0.5 * turn, sq: 0.94 }, beat = (t - 9.55) * 5.2, push = Math.max(0, Math.sin(beat * PI)) ** 3 * (1 - turn), m = say(t, "cork");
  const hw: V3 = [lerp(-0.16, -0.04, push), 0.62 + 0.16 * Math.sin(Math.floor(beat) * 2.1), 3.2 + 0.12 * Math.sin(Math.floor(beat) * 1.3)];
  return { Y, c: curve(t, [[CORKS, 0.10, 0.90, 6.05, -0.20, 0.52, 3, 50, -0.02], [10.8, 0.02, 0.82, 5.95, -0.18, 0.52, 3, 49, 0], [AH, 0.04, 0.74, 5.75, -0.14, 0.52, 3, 48, 0.01]]), sh: hand(t, 0.005), body: (
    <Town t={t} Y={Y} size={3} at={[0, 0.8, 3]}>
      <Norman {...np} corks={kk} squash={1 - 0.03 * push} smile={0.75} squint={0.45 * turn} look={[0, 0.1]} open={0.35 * hit(t - 11.45, 0.3)} blink={hit(t - 11.3, 0.13)} />
      <group position={[-0.28, 0, 3.75]}><mesh geometry={BOX} material={trayM} position={[0, 0.08, 0]} scale={[0.36, 0.16, 0.26]} castShadow />{Array.from({ length: 12 }).map((_, i) => hash(i) > kk * 0.9 && <mesh key={i} geometry={MID} material={corkM} position={[-0.12 + 0.08 * (i % 4), 0.18 + 0.03 * hash(i), -0.07 + 0.07 * Math.floor(i / 4)]} rotation={[i, i, 0]} scale={[0.036, 0.05, 0.036]} />)}</group>
      <Hero t={t} b={b} pose={{ look: [0.35, -0.12], open: m * 0.75, smile: 0.6, brow: 0.25, squint: 0.15, tuck: 0.2, handR: mix3(at(hw, b), [0.55, -0.1, 0.5], turn), handL: [-0.35, -0.35, 0.5], leaf: 0.1 * push, mx: 0 }} />
    </Town>
  ) };
};
const mix3 = mixG;
/* ==================== ah... ah... ==================== */
const SN: Pick<NormP, "at" | "r"> = { at: [0.06, 0.03, 3.1], r: [0, 0, 0] };
const ahShot = (t: number): S2 => {
  const Y = height(t), a1 = kf(t, [11.85, 0], [12.35, 0.6], [12.66, 0.25], [12.78, 0.35], [13.9, 1], [CHOO - 0.05, 1.05]), go = on(t, CHOO - 0.03, 0.07), b: St = { p: [-0.56, 0, 2.35], ry: 0.30, sq: 0.98 }, fear = on(t, 12.8, 0.5);
  const nz = normTo([0.045 + 0.03 * Math.sin(t * 9), 0.585 + 0.015 * Math.sin(t * 13), 0.505], { at: SN.at, r: [lerp(-0.22 * a1, 0.42, go), 0, 0] }), rib: V3 = [nz[0] + 0.22 + 0.02 * Math.sin(t * 4), nz[1] + 0.10, nz[2] + 0.10];
  return { Y, c: curve(t, [[AH, 0.02, 0.66, 5.75, -0.10, 0.50, 3.1, 44, 0.01], [12.7, 0.03, 0.62, 5.50, -0.10, 0.50, 3.1, 43, 0], [CHOO - 0.05, 0.05, 0.58, 4.95, -0.07, 0.48, 3.1, 42, -0.03], [UPSHOT, 0.06, 0.66, 5.9, -0.04, 0.62, 3.1, 52, 0.03]]), sh: hand(t, 0.004 + 0.006 * fear, 1 + 3 * go), body: (
    <Town t={t} Y={Y} size={2.6} at={[0, 0.7, 3]}>
      <Norman t={t} at={SN.at} r={[lerp(-0.22 * a1, 0.42, go), 0, 0]} corks={go > 0.5 ? 0 : 1} bristle={0.9 * a1 * (1 - go) + 1.6 * go} squash={lerp(1 + 0.10 * a1, 0.86, go)} nose={1 - go} open={lerp(0.55 * a1, 1, go)} round={0.55 * (1 - go)} smile={-0.1} blink={Math.max(kf(t, [12.0, 0], [12.35, 0.6], [12.7, 0.15], [13.2, 0.5], [14.0, 0.92]), go)} worry={0.9 * a1} look={[0, 0.3]} wide={0} handL={[-0.30, lerp(0.42, 0.56, a1), 0.32]} handR={[0.30, lerp(0.42, 0.56, a1), 0.32]} />
      <CorkBurst a={t - CHOO} p={SN} v={9} />
      {t < CHOO && <Sweep pts={[[0.95, 2.1, 3.5], [0.80 + 0.03 * Math.sin(t * 3), 1.45, 3.5], [0.56 + 0.03 * Math.sin(t * 4 + 1), 0.88, 3.55], rib, nz]} r={[0.010, 0.006]} m={skin("#ff5fa0", { r: 0.5, fill: 0.2 })} seg={24} />}
      <Hero t={t} b={b} pose={{ look: [0.25, -0.05], smile: lerp(0.5, -0.55, fear), wide: fear, brow: 0.3 + 0.7 * fear, worry: fear, open: 0.25 * fear, pup: 1 - 0.3 * fear, blinks: false, handL: g3(t, [[13.0, [-0.6, -0.3, 0.3]], [13.4, [-0.46, 0.34, 0.45]]]), handR: g3(t, [[13.0, [0.6, -0.3, 0.3]], [13.4, [0.50, 0.30, 0.45]]]), wind: 1.5 * go, leaf: 0.05 * Math.sin(t * 30) * fear }} />
      {go > 0 && <AirPuffs max={24} list={Array.from({ length: 22 }).map((_, i) => { const u = clamp01((t - CHOO) / 0.45), a = i * 2.4; return { p: [0.06 + 0.95 * u * Math.cos(a), 0.42 + 0.7 * u * Math.sin(a), 3.55 + 0.5 * u * hash(i * 3)] as V3, s: 0.05 + 0.13 * u, o: 0.4 * (1 - u), c: "#f6f2ea", r: i }; })} />}
    </Town>
  ) };
};
/** straight up into the balloons as they go */
const upShot = (t: number): S2 => {
  const Y = height(t), a = t - UPSHOT;
  return { Y, near: 0.1, c: curve(t, [[UPSHOT, 1.6, 2.2, 15.5, 0, 9.2, 0, 60, 0.03], [15.1, 2.2, 3.4, 18.5, 0, 7.8, 0, 58, -0.06], [SLIDE, 3.0, 5.0, 22.0, 0, 5.6, 0, 56, 0.10]]), sh: hand(t, 0.03, 2), body: (
    <Town t={t} Y={Y} size={13} at={[0, 2, 1]} tilt={[0, 0, -0.30 * on(t, 14.95, 0.7)]} jolt={0.5 * Math.sin(a * 11) * Math.exp(-a * 2)}>
      <CorkBurst a={t - CHOO + 0.05} p={{ at: [0.06, 0.03, 3.1], s: 2.6 }} v={16} /><Norman t={t} at={SN.at} />
    </Town>
  ) };
};
/** everything slides. The camera leans with the town, so only what is loose falls sideways */
const slideShot = (t: number): S2 => {
  const Y = height(t), a = t - SLIDE, tl = 0.34 + 0.05 * Math.sin(a * 6) * Math.exp(-a * 2), sl = on(t, SLIDE, 0.9), nx = lerp(-0.60, 0.14, sl), b: St = { p: [-0.36, 0.42, 1.95], rz: -1.02 + 0.10 * Math.sin(a * 7), ry: 0.0, sq: 1.06, k: 0.95 }, P: V3 = [-0.62, 1.05, 1.62];
  return { Y, c: curve(t, [[SLIDE, 0.10, 1.05, 6.0, -0.02, 0.60, 1.9, 50, -tl], [LEAVE, 0.06, 0.95, 5.8, 0.02, 0.56, 1.9, 48, -tl]]), sh: hand(t, 0.012, 1), body: (
    <Town t={t} Y={Y} size={3.4} at={[0, 0.8, 1.8]}>
      <mesh geometry={BOX} material={postM} position={[-0.62, 1.0, 1.6]} scale={[0.10, 2.2, 0.10]} castShadow />
      <Hero t={t} b={b} pose={{ look: [0.4, -0.4], smile: -0.4, open: 0.4, wide: 0.9, worry: 1, brow: 1, handL: at(add3(P, [0, 0.10, 0.06]), b), handR: at(add3(P, [0.02, -0.10, 0.06]), b), footL: [-0.12, -1.02, 0.05 + 0.1 * Math.sin(t * 8)], footR: [0.22, -1.05, 0.0 - 0.1 * Math.sin(t * 8 + 1)], leaf: -0.6, wind: 0.8 }} />
      <Norman t={t} at={[nx, 0.02, 3.25]} r={[0, 0.0, lerp(-0.08, -0.16, sl)]} legs={0} smile={-0.3} open={say(t, "sorry2") * 0.7} sad={0.7} worry={1} wide={0.35} look={[lerp(-0.4, 0, sl), 0.35]} handL={[-0.46, 0.62 + 0.08 * Math.sin(t * 9), 0.22]} handR={[0.46, 0.62 + 0.08 * Math.sin(t * 9 + 2), 0.22]} blink={hit(t - 16.4, 0.13)} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const u = (a * (0.7 + 0.3 * hash(i)) + hash(i * 3)) % 1.3; return <mesh key={i} geometry={MID} material={corkM} position={[-1.6 + 3.2 * u, 0.05 + 0.10 * Math.abs(Math.sin(u * 9 + i)), 2.2 + 1.6 * hash(i * 7)]} rotation={[0, 0, -u * 20]} scale={[0.04, 0.055, 0.04]} castShadow />; })}
      <group position={[lerp(-0.5, 1.4, sl), 0.19, 2.3]} rotation={[0, 0.3, 0]}><Case at={[0, 0, 0]} s={0.86} /></group>
    </Town>
  ) };
};
/* ==================== So they made him leave ==================== */
const leaveShot = (t: number): S2 => {
  const Y = height(t), a = t - LEAVE, np: Pick<NormP, "at" | "r"> = { at: [lerp(0.10, 0.75, a / 1.7), 0.72 + 0.35 * a + 0.05 * Math.sin(t * 2.2), 7.2 + 1.9 * a], r: [0.05, lerp(2.7, 3.35, a / 1.7), 0.07 * Math.sin(t * 2)] }, paw = normTo([0.30, 1.16, 0.10], np), kn: V3 = [paw[0] + 0.02, paw[1] + 0.40, paw[2]];
  const b: St = { p: [-0.42, 0, 5.05], ry: 0.18, sq: 0.94 - 0.02 * a };
  return { Y, c: curve(t, [[LEAVE, 0.10, 1.10, 2.75, 0.08, 1.02, 7, 44, 0], [BLOW, 0.06, 1.18, 2.45, 0.22, 1.26, 7, 44, 0.01]]), sh: hand(t, 0.004), body: (
    <Town sign={false} t={t} Y={Y} size={4} at={[0, 1, 6]}>
      <Bal t={t} at={kn} hand={paw} s={0.21} /><Norman t={t} {...np} handR={[0.30, 1.16, 0.10]} handL={[-0.42, 0.28, 0.2]} legs={1} sad={0.95} worry={1} smile={-0.45} look={[0.15, -0.15]} blink={Math.max(0.1, hit(t - 17.8, 0.16))} corks={0} />
      <group position={normTo([-0.42, 0.03, 0.2], np)} rotation={[0, np.r![1], 0.1 * Math.sin(t * 3)]}><Case at={[0, 0, 0]} s={0.82} /></group>
      <Hero t={t} b={b} pose={{ handR: g3(t, [[17.3, [0.62, -0.45, 0.2]], [17.8, [0.70, 0.40, 0.25]], [18.4, [0.70, 0.36, 0.25]]]), handL: [-0.66, -0.50, 0.15], leaf: 0.45, leafZ: 0.1 }} />
      {[[-1.0, 4.6, 3, 0.25], [0.92, 4.55, 5, -0.3]].map(([x, z, i, r], k) => <Folk key={k} t={t} i={i} at={[x, 0, z]} ry={r} bag={false} s={0.95} />)}
    </Town>
  ) };
};
/* ==================== and I blew up more balloons ==================== */
const COLB = ["#ff5fa0", "#2f8fff", "#ffb020", "#30c060", "#a050e8", "#f0263a", "#ffe04a"];
const blowShot = (t: number): S2 => {
  const Y = height(t), a = t - BLOW, q = a / 0.30, n = Math.floor(q), u = q - n, sz = 0.05 + 0.115 * smooth(u / 0.8), puffd = Math.sin(PI * clamp01(u / 0.8)), b: St = { p: [0, 0, 2.6], ry: 0.10, sq: 0.98 - 0.05 * puffd, rx: -0.03 }, mp = toW([0.0, -0.12, 0.52], b), m = say(t, "blew");
  return { Y, c: curve(t, [[BLOW, 0.32, 0.78, 5.25, 0.05, 0.80, 2.6, 42, 0.02], [BLOW2, 0.10, 0.70, 5.05, 0.03, 0.88, 2.6, 43, -0.01]]), sh: hand(t, 0.006), body: (
    <Town t={t} Y={Y} size={3.4} at={[0, 1, 2.6]}>
      <Hero t={t} b={b} pose={{ look: [0.05, kf(t, [18.8, 0.1], [19.4, 0.5], [20.3, 0.6])], open: Math.max(0.3 * puffd, m * 0.5), round: 1 - m * 0.5, brow: 0.5 * puffd, squint: 0.35 * puffd, wide: 0.2, handL: at(add3(mp, [-0.06, -0.05, 0.02]), b), handR: at(add3(mp, [0.06, -0.05, 0.02]), b), leaf: 0.3 * puffd }} />
      <Bal t={t} at={add3(mp, [0, 0.0, 0.05])} s={sz} color={COLB[n % 7]} r={[1.35 - 0.3 * u, 0, 0]} />
      {[1, 2, 3, 4, 5].map((k) => { const i = n - k, w = (u + k) * 0.30; if (i < 0) return null; const x = 0.55 * Math.sin(i * 2.4), z = 2.9 + 0.35 * Math.cos(i * 2.4); return <Bal key={i} t={t} at={[mp[0] + x * Math.min(1, w * 2), mp[1] + 0.1 + 1.55 * w * w + 0.7 * w, z]} hand={[mp[0] + x * Math.min(1, w * 2) + 0.03, mp[1] - 0.45 + 1.55 * w * w + 0.7 * w, z]} s={lerp(0.165, 0.26, Math.min(1, w * 2))} color={COLB[i % 7]} />; })}
    </Town>
  ) };
};
const blow2Shot = (t: number): S2 => {
  const Y = height(t), a = t - BLOW2, q = a / 0.16, n = Math.floor(q), u = q - n, b: St = { p: [-0.35, 0, 2.6], ry: 0.25, sq: 0.95 - 0.06 * Math.sin(PI * u) }, mp = toW([0, -0.12, 0.52], b), lb: St = { p: [0.62, 0, 2.5], ry: -0.35, k: 0.92, sq: 1 - 0.14 * Math.abs(Math.sin(a * 13)) }, lp: V3 = [0.62, 0.45, 3.05];
  return { Y, c: curve(t, [[BLOW2, 0.30, 0.95, 6.0, 0.08, 0.72, 2.6, 47, 0.03], [BLOW3, 0.10, 0.80, 5.85, 0.05, 0.86, 2.6, 50, -0.02]]), sh: hand(t, 0.008, 1), body: (
    <Town t={t} Y={Y} size={3.8} at={[0, 1, 2.6]}>
      <Hero t={t} b={b} pose={{ look: [0.1, 0.5], open: Math.max(0.3 * Math.sin(PI * u), 0.6 * say(t, "more1")), round: 0.8, brow: 0.7, wide: 0.4, handL: at(add3(mp, [-0.06, -0.05, 0.02]), b), handR: at(add3(mp, [0.06, -0.05, 0.02]), b), leaf: 0.4 * Math.sin(PI * u) }} />
      <Bal t={t} at={add3(mp, [0, 0, 0.05])} s={0.05 + 0.11 * smooth(u)} color={COLB[n % 7]} r={[1.2, 0, 0]} />
      <Hero t={t} b={lb} color="#ffd23f" pose={{ look: [0, -0.3], smile: 0.6, open: 0.4, brow: 0.6, handL: at(add3(lp, [-0.12, 0.18 + 0.12 * Math.sin(a * 13), 0]), lb), handR: at(add3(lp, [0.12, 0.18 + 0.12 * Math.sin(a * 13), 0]), lb) }} />
      <group position={[lp[0], 0, lp[2]]}><mesh geometry={BOX} material={skin("#2f8fff", { r: 0.4, coat: 0.6 })} position={[0, 0.2, 0]} scale={[0.14, 0.4, 0.14]} castShadow /><mesh geometry={BOX} material={postM} position={[0, 0.63 + 0.12 * Math.sin(a * 13), 0]} scale={[0.36, 0.04, 0.05]} /><mesh geometry={BOX} material={postM} position={[0, 0.48 + 0.12 * Math.sin(a * 13), 0]} scale={[0.03, 0.3, 0.03]} /></group>
      {Array.from({ length: 16 }).map((_, k) => { const w = ((a + 1.2) * 0.9 + k / 16) % 1, x = 1.5 * Math.sin(k * 2.4), z = 2.2 + 1.3 * Math.cos(k * 2.4) * 0.8; return <Bal key={k} t={t} at={[x, 0.7 + 4.2 * w * w + 0.4 * w, z]} hand={[x + 0.03, 0.25 + 4.2 * w * w + 0.4 * w, z]} s={0.26} color={COLB[k % 7]} />; })}
    </Town>
  ) };
};
const blow3Shot = (t: number): S2 => ({ Y: height(t), near: 0.1, c: curve(t, [[BLOW3, 4.0, 4.0, 27, 0, 6.5, 0, 50, 0.03], [22.0, 5.0, 3.0, 33, 0, 8.2, 0, 50, 0], [GULP, 5.4, 1.4, 36, 0, 8.4, 0, 50, -0.03]]), sh: hand(t, 0.02, 1), body: <Town t={t} Y={height(t)} dark={dark(t)} size={14} at={[0, 3, 1]} jolt={0.4 * Math.sin((t - BLOW3) * 16) * 0.5} ><Hero t={t} b={{ p: [0, 0, 5.2] }} pose={{ up: 0.6, look: [0, 0.8], open: 0.6 }} /></Town> });
/* ==================== too many ==================== */
const gulpShot = (t: number): S2 => {
  const Y = height(t), k = dark(t), b: St = { p: [0, 0, 5.4], ry: 0.0, sq: 0.98 - 0.05 * hit(t - 22.62, 0.25), rx: 0.10 }, m = say(t, "many"), g = hit(t - 22.6, 0.25);
  return { Y, near: 0.08, c: curve(t, [[GULP, 0.35, 0.62, 8.8, 0, 0.80, 5.4, 44, 0.02], [23.2, 0.25, 0.48, 9.3, 0, 0.98, 5.2, 47, 0], [SPACE, 0.1, 0.36, 9.9, 0, 1.20, 5.0, 50, -0.03]]), sh: hand(t, 0.008 + 0.006 * k, 1), body: (
    <Town sign={false} t={t} Y={Y} dark={k} size={4} at={[0, 0.8, 5]}>
      <Hero t={t} b={b} pose={{ look: [kf(t, [22.5, 0], [22.8, 0], [23.1, 0.1]), kf(t, [22.45, 0.6], [22.6, 0], [23.4, 0.35])], smile: -0.35, open: m * 0.6, wide: 0.7, worry: 1, brow: 0.7, pup: 0.8, squint: 0.4 * g, wind: 1.2, leaf: -0.4 + 0.1 * Math.sin(t * 30), handL: [-0.70, -0.10, 0.30], handR: [0.70, -0.10, 0.30], blink: hit(t - 22.62, 0.16), blinks: false }} />
      <AirPuffs max={30} list={Array.from({ length: 24 }).map((_, i) => { const u = ((t - GULP) * 1.9 + hash(i * 3)) % 1, a = i * 2.4, r = 2.2 + 2.5 * hash(i); return { p: [r * Math.sin(a), 5 - 11 * u, 5 + r * Math.cos(a)] as V3, s: 0.5 + 0.5 * hash(i), o: 0.35 * Math.sin(PI * u) * (1 - k), c: "#ffffff", r: i }; })} />
    </Town>
  ) };
};
const ICE = Array.from({ length: 7 }).map((_, i) => [-0.27 + 0.09 * i, 0.07 + 0.08 * hash(i * 3)]);
const Frost: React.FC<{ b: St; k: number }> = ({ b, k }) => <>{ICE.map(([x, l], i) => { const p = toW([x, -0.39 + 0.9 * x * x, 0.20 - 0.6 * x * x], b); return <mesh key={i} geometry={CONE} material={iceM} position={[p[0], p[1] - 0.5 * l * k, p[2]]} rotation={[PI, 0, 0]} scale={[0.022, l * k, 0.022]} />; })}{[[-0.2, 0.36, 0.22], [0.15, 0.40, 0.18], [0.0, 0.43, 0.10], [0.3, 0.30, 0.2], [-0.34, 0.24, 0.2]].map((q, i) => { const p = toW(q as V3, b); return <mesh key={`f${i}`} geometry={MID} material={frostM} position={p} scale={[0.09 * k, 0.035 * k, 0.08 * k]} />; })}</>;
const breath = (t: number, at0: V3, every: number, dir = 1, side = 1) => Array.from({ length: 6 }).map((_, i) => { const u = ((t / every) % 1) * 1.4 - i * 0.04; return { p: [at0[0] + side * (0.10 + 0.42 * Math.max(0, u)), at0[1] - 0.12 + 0.10 * u, at0[2] + dir * 0.16 * u + 0.03 * i] as V3, s: 0.02 + 0.07 * Math.max(0, u), o: u > 0 && u < 1 ? 0.22 * (1 - u) : 0, c: "#dfeeff", r: i }; });
const spaceShot = (t: number): S2 => {
  const Y = height(t), sh = 0.012 * Math.sin(t * 74) * (1 - 0.6 * say(t, "sharp")), b: St = { p: [-0.05 + sh, 0, 3.5], ry: 0.05, sq: 0.95, rz: sh }, lb: St = { p: [0.86 - sh, 0, 2.9], ry: -0.3, k: 0.92, sq: 0.94 }, th = on(t, 25.6, 0.3), m = say(t, "sharp");
  return { Y, c: curve(t, [[SPACE, 0.30, 0.62, 6.6, 0.12, 0.98, 3.4, 44, 0.02], [SHOUT, 0.12, 0.62, 5.95, 0.06, 0.92, 3.4, 42, -0.01]]), sh: hand(t, 0.004), body: (
    <Town t={t} Y={Y} dark={1} size={4} at={[0, 1, 3.2]}>
      <Hero t={t} b={b} pose={{ look: [kf(t, [24.1, 0], [25.0, 0.3], [25.7, -0.3], [26.2, 0]), kf(t, [24.1, 0], [25.5, 0.1], [25.8, 0.4], [26.3, 0.2])], open: Math.max(m * 0.8, 0.12 + 0.08 * Math.sin(t * 60)), smile: lerp(-0.45, 0.4, th), wide: 0.2 + 0.6 * th, worry: 1 - th, brow: 0.3 + 0.7 * th, squint: 0.25 * (1 - th), handL: g3(t, [[25.4, [-0.30, -0.16, 0.56]], [25.75, [-0.30, -0.16, 0.56]]]), handR: g3(t, [[25.5, [0.30, -0.14, 0.56]], [25.8, [0.52, 0.55, 0.42]]]), leaf: 0.05 * Math.sin(t * 70) }} /><Frost b={b} k={on(t, SPACE - 0.4, 0.8)} />
      <Hero t={t} b={lb} color="#ffd23f" pose={{ look: [-0.2, 0], open: 0.15, smile: -0.4, worry: 1, blink: 0.35, blinks: false, handL: [-0.28, -0.14, 0.56], handR: [0.28, -0.14, 0.56] }} /><Frost b={lb} k={1} />
      <AirPuffs max={24} list={[...breath(t, toW([0, -0.1, 0.5], b), 0.75, 1, -1), ...breath(t + 0.4, toW([0, -0.1, 0.5], lb), 0.8)]} />
    </Town>
  ) };
};
const shoutShot = (t: number): S2 => {
  const Y = height(t), m = say(t, "norman2"), b: St = { p: [0, 0, 5.7], ry: 0, rx: 0.10 + 0.05 * m, sq: 1 + 0.06 * m };
  return { Y, near: 0.1, c: curve(t, [[SHOUT, 0.25, 0.80, 8.1, 0, 0.72, 5.7, 42, 0.02], [27.0, 0.6, 1.6, 12.5, 0, 1.3, 5.0, 46, 0], [THERE, 1.6, 3.2, 20.5, 0, 3.0, 3.0, 50, 0]]), sh: hand(t, 0.006, 2 * m), body: (
    <Town t={t} Y={Y} dark={1} size={6} at={[0, 1, 5]}><Hero t={t} b={b} pose={{ look: [0, 0.05], open: Math.max(m, 0.2), smile: 0.1, wide: 0.3, brow: 0.8, blinks: false, blink: 0.35 * m, handL: [-0.40, 0.02, 0.58], handR: [0.40, 0.02, 0.58] }} /><Frost b={b} k={1} /></Town>
  ) };
};
/** he never went away */
const thereShot = (t: number): S2 => {
  const Y = height(t), a = t - THERE, up = 1 - Math.exp(-a * 4.5) * Math.cos(a * 5), np: Pick<NormP, "at" | "r"> = { at: [-0.24, lerp(-0.9, 0.55, up) + 0.03 * Math.sin(t * 3), 7.0], r: [0, PI + 0.10, 0.04 * Math.sin(t * 2.4)] }, paw = normTo([-0.28, 1.14, 0.10], np), kn: V3 = [paw[0], paw[1] + 0.36, paw[2]], go = on(t, 28.35, 0.2), b: St = { p: [0.62, 0, 5.05], ry: -0.35, sq: 0.98 + 0.03 * Math.sin(t * 9) };
  void go;
  return { Y, c: curve(t, [[THERE, 0.0, 1.05, 2.75, 0.05, 0.96, 7, 46, 0.01], [BOUNCE, 0.0, 1.05, 3.05, 0.05, 1.00, 7, 43, -0.01]]), sh: hand(t, 0.005), body: (
    <Town sign={false} t={t} Y={Y} dark={1} size={4} at={[0, 1, 6.5]}>
      <Bal t={t} at={kn} hand={paw} s={0.21} /><Norman t={t} {...np} handL={[-0.28, 1.14, 0.10]} handR={[0.40, kf(t, [28.2, 0.3], [28.4, 0.75]), 0.24]} legs={1} smile={kf(t, [27.6, 0.2], [28.0, 0.8])} open={0.35 * on(t, 28.0, 0.15)} wide={0.4 * (1 - on(t, 28.2, 0.2))} worry={0.5 * (1 - on(t, 28.2, 0.2))} bristle={1.2 * hit(t - 28.4, 0.5) + 0.4 * go} look={[0.15, 0.05]} blink={Math.max(hit(t - 27.95, 0.13))} pup={1.3} />
      <AirPuffs max={12} list={breath(t, add3(np.at, [-0.02, 0.42, -0.3]), 0.7, -1)} />
      <Hero t={t} b={b} pose={{ handL: [-0.62, 0.55, 0.25], handR: [0.62, 0.5, 0.25], leaf: 0.2 }} />
    </Town>
  ) };
};
/* ==================== pop, pop, pop ==================== */
const dome = (th: number): V3 => [8.6 * Math.sin(th) * 0.86, 12.9 + 8.4 * Math.cos(th) * 0.86, 4.0];
const HOP = TUNE.filter(([x]) => x < SINK + 0.3).map(([x], k): [number, V3] => { const p = dome(-0.52 + 0.115 * k); return [x, [p[0], p[1] + 0.25 * Math.sin(k * 2), p[2] + 0.5 * Math.sin(k * 1.7)]]; });
const bounceShot = (t: number): S2 => {
  const Y = height(t); let i = 0; while (i < HOP.length - 2 && t > HOP[i + 1][0]) i++;
  const first = t < HOP[0][0], A: [number, V3] = first ? [BOUNCE - 0.12, [-6.2, 17.6, 6.2]] : HOP[i], B = first ? HOP[0] : HOP[i + 1], u = clamp01((t - A[0]) / (B[0] - A[0])), p: V3 = [lerp(A[1][0], B[1][0], u), lerp(A[1][1], B[1][1], u) + (first ? 2.0 : 1.0) * 4 * u * (1 - u), lerp(A[1][2], B[1][2], u)];
  const c = dome(kf(t, [BOUNCE - 0.1, -0.56], [29.15, -0.50], [SINK, 0.30]));
  return { Y, near: 0.1, c: [c[0] * 0.9 + 0.8, c[1] + 2.0, 14.6, c[0] + 0.2, c[1] + 0.35, 4.0, 42, 0.03 * Math.sin(t * 2)], sh: hand(t, 0.012), body: (
    <Town t={t} Y={Y} dark={dark(t)} size={7} at={[c[0], 19, 3]}>
      <Norman t={t} at={p} r={[u * TAU, 0.35 + 0.3 * Math.sin(i), 0.15 * Math.sin(i * 2)]} s={2.5} squash={1 - 0.18 * hit(t - A[0], 0.12) * (first ? 0 : 1)} smile={1} open={0.8} squint={0.3} handL={[-0.55, 0.72, 0.15]} handR={[0.55, 0.72, 0.15]} legs={1} bristle={0.6} blink={0} />
      {HOP.map(([x, q], k) => <React.Fragment key={k}>{t < x && <Bal t={t} at={[q[0], q[1] - 2.0, q[2]]} s={0.85} color={COLB[k % 7]} squash={1 - 0.15 * on(t, x - 0.04, 0.04)} />}<Burst a={t - x} at={[q[0], q[1] - 2.0, q[2]]} s={0.85} color={COLB[k % 7]} /></React.Fragment>)}
    </Town>
  ) };
};
const sinkShot = (t: number): S2 => ({ Y: height(t), near: 0.1, c: curve(t, [[SINK, -5, 9.0, 31, 0, 7.0, 0, 50, -0.03], [31.2, -2.5, 6.5, 32, 0, 6.6, 0, 50, 0], [DOWN, 0.5, 4.0, 33, 0, 6.0, 0, 50, 0.02]]), sh: hand(t, 0.02), body: <Town t={t} Y={height(t)} dark={dark(t)} size={14} at={[0, 3, 1]} tilt={[0, 0, 0.06 * Math.sin((t - SINK) * 4)]}><Hero t={t} b={{ p: [0, 0, 5.2] }} pose={{ up: 1, look: [0, 0.6], open: 0.8 }} /></Town> });
/** a meadow that has never seen a town */
const landY = (t: number) => (t < THUD ? 26 * (1 - clamp01((t - DOWN + 0.25) / (THUD - DOWN + 0.25))) ** 1.25 : -0.10 * ring(t - THUD, 5, 4));
const dust = (a: number, n = 44, R = 8.2, s = 1) => a < 0 || a > 1.8 ? [] : Array.from({ length: n }).map((_, i) => { const u = clamp01(a / (0.9 + 0.8 * hash(i))), th = (i / n) * TAU, q = R + 2.6 * (1 - (1 - u) ** 2) * (0.6 + 0.6 * hash(i * 3)); return { p: [q * Math.sin(th), 0.2 + 1.1 * u * hash(i * 7), q * Math.cos(th)] as V3, s: s * (0.4 + 1.1 * u), o: 0.6 * (1 - u) ** 1.3, c: i % 3 ? "#e6dcc0" : "#b8c890", r: i }; });
const downShot = (t: number): S2 => {
  const y = landY(t), th = t - THUD;
  return { c: curve(t, [[DOWN, 1.8, 1.0, 19.5, 0, 10.5, 0, 56, 0.02], [32.5, 1.4, 1.0, 19.0, 0, 5.4, 0, 54, 0], [THUD, 1.1, 1.05, 18.2, 0, 3.4, 0, 52, 0], [GROUND, 0.9, 1.05, 17.0, 0, 2.7, 0, 50, 0]]), near: 0.1, sh: add3(hand(t, 0.008, 1), [0, 0.22 * ring(th, 7, 6), 0]), body: <Town t={t} Y={y} ground size={12} at={[0, 2, 2]} tilt={[0.02 * ring(th, 3, 4), 0, 0.05 * Math.sin(t * 3) * clamp01(y / 6)]} world={<AirPuffs max={60} list={dust(th)} />}><Hero t={t} b={{ p: [0.2, 0.12 * hit(th - 0.05, 0.25), 5.2], sq: 1 - 0.12 * hit(th, 0.25) }} pose={{ up: 0.8, open: 0.7, look: [0, -0.3] }} /></Town> };
};
/* ==================== the ground ==================== */
const groundShot = (t: number): S2 => {
  const m = say(t, "ground"), st = on(t, 34.12, 0.45), b: St = { p: [0.0, lerp(0.0, -0.09, on(t, 34.7, 0.3)), lerp(6.35, 7.25, on(t, 34.0, 0.8))], ry: 0.05, sq: 1 - 0.05 * hit(t - 34.75, 0.3) }, dn = on(t, 33.55, 0.3) * (1 - on(t, 35.05, 0.3));
  void st; return { c: curve(t, [[GROUND, 0.55, 0.42, 9.9, 0.05, 0.46, 6.6, 44, 0.02], [34.6, 0.40, 0.44, 10.1, 0.02, 0.50, 6.9, 43, 0], [HUG, 0.20, 0.62, 10.9, 0, 0.44, 6.9, 42, -0.01]]), sh: hand(t, 0.005), body: (
    <Town sign={false} t={t} Y={0} ground size={4} at={[0, 0.8, 7]} world={<Hero t={t} b={b} pose={{ look: [0, lerp(0.05, -0.75, dn)], open: Math.max(m * 0.7, 0.15), smile: kf(t, [34.6, 0.1], [35.1, 0.9]), wide: 0.45, brow: 0.7, footR: g3(t, [[33.9, [0.17, -0.98, 0.02]], [34.15, [0.18, -0.82, 0.42]], [34.45, [0.17, -0.98, 0.06]]]), handL: g3(t, [[33.5, [-0.62, -0.05, 0.3]], [34.9, [-0.70, -0.05, 0.25]], [35.2, [-0.72, 0.45, 0.2]]]), handR: g3(t, [[33.5, [0.62, -0.05, 0.3]], [34.9, [0.70, -0.05, 0.25]], [35.2, [0.72, 0.45, 0.2]]]), leaf: 0.1 * Math.sin(t * 5), blink: hit(t - 34.95, 0.13), blinks: false }} />}>
      {[[-0.75, 5.5, 3, 0.1], [0.8, 5.4, 5, -0.1]].map(([x, z, i, r], k) => <Folk key={k} t={t} i={i} at={[x, 0, z]} ry={r} bag={false} look={[0, -0.5]} s={0.95} open={0.4} />)}
    </Town>
  ) };
};
const hugShot = (t: number): S2 => {
  const m = say(t, "dont"), sq = on(t, 36.0, 0.35), b: St = { p: [lerp(-0.62, -0.50, sq), -0.08, 7.3], ry: lerp(0.5, 0.42, sq), rz: -0.07 * sq + 0.03 * Math.sin(t * 5), sq: 0.97 }, np: Pick<NormP, "at" | "r"> = { at: [0.28, -0.06, 7.45], r: [0, -0.10, 0.05 * Math.sin(t * 5)] }, paw = normTo([0.44, 0.88, 0.16], np), touch = on(t, 36.7, 0.4), kn: V3 = [paw[0] + 0.02, paw[1] + 0.30, paw[2]];
  return { c: curve(t, [[HUG, 0.35, 0.85, 12.6, 0.0, 0.42, 7.3, 41, 0.02], [MOLE, 0.10, 0.80, 12.1, 0.0, 0.42, 7.3, 40, -0.01]]), sh: hand(t, 0.005), body: (
    <Town sign={false} t={t} Y={0} ground size={3.6} at={[0, 0.8, 7]} world={<>
      <Norman t={t} {...np} corks={1} handR={[0.44, 0.88, 0.16]} handL={[-0.44, 0.45, 0.12]} smile={1} open={0.55 * touch} squint={0.8 * sq} look={[0.25 * touch, 0.45 * touch]} blink={hit(t - 36.45, 0.13)} />
      <Bal t={t} at={kn} hand={paw} s={0.21} />
      <Hero t={t} b={b} pose={{ look: [0.12, 0], open: m * 0.8, smile: 0.95, squint: 0.4, brow: 0.35, handR: at(normTo([0.10, 0.66, -0.52], np), b), handL: [-0.62, -0.1, 0.35], leaf: 0.12 * Math.sin(t * 5) }} /></>}>
      {[[-1.05, 5.6, 0, 0.1], [0.2, 5.3, 3, 0], [1.1, 5.6, 5, -0.1]].map(([x, z, i, r], k) => <Folk key={k} t={t} i={i} at={[x, 0, z]} ry={r} bag={false} cheer={1} open={0.8} s={0.95} />)}
    </Town>
  ) };
};
const dropY = (t: number) => { const a = t - DROP; return a < 0 ? 0 : -0.42 * (a < 0.18 ? (a / 0.18) ** 2 : 1 - 0.10 * ring(a - 0.18, 6, 5)); };
const moleShot = (t: number): S2 => {
  const m = say(t, "mole"), y = dropY(t), up = on(t, 38.35, 0.22) + 0.14 * ring(t - 38.5, 4, 5) * (t > 38.5 ? 1 : 0), d = on(t, DROP, 0.12), b: St = { p: [-0.56, y, 6.05], ry: 0.25, sq: 1 + 0.10 * d * hit(t - DROP - 0.05, 0.25) }, np: Pick<NormP, "at" | "r"> = { at: [0.58, y + 0.02, 6.0], r: [0, -0.1, 0] };
  return { c: curve(t, [[MOLE, 0.45, 1.05, 11.8, 0.05, 0.34, 6.6, 40, 0.01], [38.5, 0.30, 1.10, 11.5, 0.03, 0.30, 6.8, 39, 0], [WIDE, 0.22, 1.20, 11.2, 0.02, 0.24, 6.8, 39, 0]]), sh: add3(hand(t, 0.005), [0, 0.06 * ring(t - DROP - 0.18, 7, 6), 0]), body: (
    <Town sign={false} t={t} Y={y} ground hole size={3.8} at={[0, 0.8, 7]} world={<><Mole t={t} at={[0.06, -0.10, 7.35]} r={[0, 0.05, 0]} s={0.52} up={up} wave={on(t, 38.75, 0.2)} open={0.5 * hit(t - 38.95, 0.35)} />
      <Hero t={t} b={b} pose={{ look: [kf(t, [38.3, 0.05], [38.6, 0.3], [39.75, 0.3], [39.95, 0]), kf(t, [38.3, 0.05], [38.6, -0.45], [39.75, -0.45], [39.95, 0.05])], open: Math.max(m * 0.7, 0.3 * d), smile: lerp(0.4, -0.35, on(t, 39.5, 0.3)), wide: 0.4 * on(t, 38.4, 0.1) + 0.5 * d, brow: 0.4 + 0.6 * d, worry: on(t, 39.4, 0.3), blinks: false, blink: hit(t - 39.3, 0.13), handL: [-0.64, lerp(-0.3, 0.1, d), 0.3], handR: [0.60, lerp(-0.3, 0.1, d), 0.35], leaf: 0.6 * hit(t - DROP, 0.4) }} />
      <Norman t={t} {...np} corks={1} look={[-0.1, -0.3]} smile={0.7} open={0.3} wide={0.6 * d} handR={[0.44, 0.88, 0.16]} /><Bal t={t} at={add3(normTo([0.44, 0.88, 0.16], np), [0.02, 0.30, 0])} hand={normTo([0.44, 0.88, 0.16], np)} s={0.21} />
      <AirPuffs max={50} list={[...dust(t - DROP - 0.15, 40, 7.0, 0.5), ...(t > 38.3 && t < 39.2 ? Array.from({ length: 10 }).map((_, i) => { const u = clamp01((t - 38.3) / 0.6), a = i * 2.4; return { p: [0.06 + 0.55 * u * Math.cos(a), 0.05 + 0.35 * u, 7.35 + 0.5 * u * Math.sin(a)] as V3, s: 0.06 + 0.16 * u, o: 0.6 * (1 - u), c: "#a07850", r: i }; }) : [])]} /></>}>
      {[[-1.05, 4.6, 0, 0.1], [1.15, 4.6, 5, -0.1]].map(([x, z, i, r], k) => <Folk key={k} t={t} i={i} at={[x, 0, z]} ry={r} bag={false} open={0.4 * d} s={0.95} />)}
    </Town>
  ) };
};
/** back out to where we came in: same town, same place in the picture, other problem */
const wideEnd = (t: number): S2 => {
  const y = dropY(t) - 0.30 * on(t, 40.55, 0.16) - 0.30 * on(t, 41.05, 0.16);
  return { near: 0.1, c: curve(t, [[WIDE, 1.6, 6.6, 19, 0.2, 1.3, 2, 46, 0.01], [41.4, 3.2, 9.6, 25, 0, 1.7, 1, 45, 0.02]]), sh: add3(hand(t, 0.006), [0, 0.12 * (ring(t - 40.71, 7, 7) + ring(t - 41.21, 7, 7)), 0]), body: <Town t={t} Y={y} ground hole size={13} at={[0, 2, 2]} tilt={[0, 0, 0.03 * on(t, 40.55, 0.2) - 0.055 * on(t, 41.05, 0.2)]} world={<><AirPuffs max={60} list={[...dust(t - 40.7, 28), ...dust(t - 41.2, 28)]} /><Mole t={t} at={[1.7, -0.1, 9.4]} r={[0, -0.1, 0]} s={1.0} wave={1} /></>}><Hero t={t} b={{ p: [-0.4, 0, 5.4] }} pose={{ up: 0.7, open: 0.5 }} /><Norman t={t} at={[0.5, 0.02, 5.4]} corks={1} /></Town> };
};

const CUTS: [number, (t: number) => S2][] = [[GATE, hookShot], [TIPTOE, helloShot], [CORKS, tipShot], [AH, corkShot], [UPSHOT, ahShot], [SLIDE, upShot], [LEAVE, slideShot], [BLOW, leaveShot], [BLOW2, blowShot], [BLOW3, blow2Shot], [GULP, blow3Shot], [SPACE, gulpShot], [SHOUT, spaceShot], [THERE, shoutShot], [BOUNCE, thereShot], [SINK, bounceShot], [DOWN, sinkShot], [GROUND, downShot], [HUG, groundShot], [MOLE, hugShot], [WIDE, moleShot], [1e9, wideEnd]];
export const Scenes: React.FC<{ t: number }> = ({ t }) => {
  const i = CUTS.findIndex(([end]) => t < end), s = lift(CUTS[i][1](t));
  return <><Exposure value={s.ex ?? 1} /><Rig s={s} /><React.Fragment key={i}>{s.body}</React.Fragment><Look bloom={0.5} threshold={1} ao={0} /></>;
};
void BALL; void DOT; void slot; void wobble; type _P = Pose; export type { _P };
