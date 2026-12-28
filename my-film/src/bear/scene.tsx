import { useMemo } from "react";
import * as THREE from "three";
import { CameraRig, Cam, Exposure, Sun } from "../core/rig";
import { DustPuff } from "../hop/props";
import { Actor, ActorDef } from "../kit/actor";
import { V3, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { Air } from "../kit/land";
import { Chunks } from "../kit/fx";
import { add3, dart, glide, handheld, ring, spring01, talk, windup, wobble } from "../kit/motion";
import { Grass, Ground, Mountains, Trees, woods } from "../kit/nature";
import { lineAt } from "../kit/v2";
import { Bear, BearPose } from "./bear";
import { ASK, BLACK, BOLT, CHECK, DUR, FRONT, FRUIT, GRIZ, HUMP, LAST, LICK, ONE, RUN, SIDE, SNIFF, TRICK, VO } from "./timeline";

const P = 0.78;
const TAU = Math.PI * 2;
const HZ = "#f0d9b8";
const DEN = 0.0052;
const near = (c: Cam, n = 0.05): Cam => ({ ...c, near: n, far: 1500 });
const WOODS = [...woods({ z0: -90, z1: 130, gap: 6.4, depth: 36, n: 260, h: [6, 15], seed: 1 }), ...woods({ z0: -60, z1: 110, gap: 5.4, depth: 3, n: 26, h: [1.6, 3.2], seed: 2 })].filter((q) => !(Math.abs(q.z) < 6 && Math.abs(q.x) < 8.5));
const lem = lineAt(VO, "run");
const lem2 = lineAt(VO, "lem");

const World: React.FC<{ t: number; at: V3; path?: number; grass?: number }> = ({ t, at, path = 1.5, grass = 0.42 }) => (
  <>
    <Air sun={[0.62, 0.42, -0.6]} zenith="#2f7fd8" horizon="#ffdfae" glow="#ffc777" cloud={0.8} t={t} env={0.55} space={0} />
    <hemisphereLight args={["#cfe3ff", "#7a6a3a", 0.75]} />
    <Sun target={[at[0], 0.6, at[2]]} dir={[0.62, 0.62, -0.42]} size={13} dist={40} color="#ffd9a0" intensity={4.2} />
    <directionalLight position={[at[0] - 4, 3.5, at[2] + 9]} intensity={1.35} color="#ffe9d2" />
    <Ground path={path} haze={HZ} density={DEN} dirt="#a8713f" />
    <Grass t={t} center={[at[0], 0, at[2]]} path={path} h={grass} haze={HZ} density={DEN} />
    <Trees list={WOODS} haze={HZ} density={DEN * 1.3} />
    <group position={[at[0], 0, at[2]]}><Mountains haze={HZ} density={0.0011} h={150} /></group>
  </>
);
const FPS = 2.25; // gallop cycles a second
const gal = (t: number) => t * TAU * FPS;
const charge = (t: number, o: Partial<BearPose> = {}): BearPose => ({ gallop: 1, phase: gal(t), jaw: 0.55 + 0.3 * Math.sin(gal(t)), angry: 1, ...o });
const runner = (t: number, who: string, hz = 2.9, o = 0): Partial<ActorDef["pose"]> => ({ run: 1, stride: t * TAU * hz + o, pitch: 0.16, fear: 1, mouth: 0.75 + 0.2 * Math.sin(t * 13 + o), flutter: 1, phase: t * 34, tilt: 0.06 * Math.sin(t * TAU * hz + o) });
const Kick: React.FC<{ t: number; at: V3; seed?: number }> = ({ t, at, seed = 0 }) => {
  const c = t * FPS;
  const n = Math.floor(c);
  return <>{[0, 1].map((i) => <Chunks key={i} a={(c - n + i) / FPS} at={[at[0] + (hash(n - i) - 0.5) * 0.7, 0.05, at[2] - (i + c - n) * 0.0]} n={22} v={1.6} up={3.6} size={0.05} color="#6d4a28" seed={(n - i) * 13 + seed} floor={0.02} dir={[0, 0, -3]} />)}</>;
};

/** a hand-drawn ring round the thing to look at */
const Ring: React.FC<{ at: V3; k: number }> = ({ at, k }) => {
  const tex = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 512; cv.height = 320;
    const x = cv.getContext("2d")!;
    for (const [w, col] of [[34, "#000"], [18, "#ffd23f"]] as const) { x.lineWidth = w; x.strokeStyle = col; x.beginPath(); x.ellipse(256, 160, 225, 130, 0, 0, 7); x.stroke(); }
    return new THREE.CanvasTexture(cv);
  }, []);
  return <sprite position={at} scale={[1.75 * k, 1.1 * k, 1]} renderOrder={30}><spriteMaterial map={tex} transparent depthTest={false} toneMapped={false} /></sprite>;
};

export const BearScene: React.FC<{ t: number }> = ({ t }) => {
  let c: Cam;
  let shake: V3 = [0, 0, 0];
  let body: React.ReactNode;
  let expo = 0.92;
  if (t < RUN) {
    // frame 0: jaws, straight at you, and two pieces of fruit in the way
    const k = glide(t, 0, RUN, 0.2);
    const z = lerp(-3.25, -1.5, k);
    c = near(kcam([0.3 - 0.25 * k, 0.42 + 0.1 * k, 3.55 - 0.3 * k], [0.02, 1.12, 0], 56));
    shake = handheld(t, 0.03, 0.8 + k);
    const turn = spring01(t - 0.1, 2.4, 0.5);
    const look = spring01(t - ASK, 3, 0.5);
    body = (
      <>
        <World t={t} at={[0, 0, 0]} path={1.2} grass={0.36} />
        <Bear at={[0.05, 0, z]} pose={charge(t + 0.13, { jaw: 0.75 + 0.25 * Math.sin(gal(t)), headX: -0.12 })} s={1.6} />
        <Kick t={t} at={[0, 0, z - 0.6]} />
        <Actor t={t} a={{ who: "pip", at: [-0.56, 0, 0.62], spin: lerp(0.9, 0.28, turn), scale: P, pose: { fear: 1, mouth: 0.95, spread: 0.55 + 0.2 * Math.sin(t * 19), pitch: -0.05, flutter: 1, phase: t * 30, lookX: lerp(0.9, 0.1, look), lookY: 0.35, squash: 1 - 0.1 * ring(t - 0.1, 4, 4) } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.6, 0, 0.5], spin: lerp(-2.6, -0.35, spring01(t - 0.35, 2.2, 0.5)), scale: P * 0.95, pose: { fear: 1, mouth: 0.9, armsUp: 0.75, flail: 1, phase: t * 38, flutter: 1, squash: 1 + 0.12 * ring(t - 0.4, 4, 4) } }} />
      </>
    );
  } else if (t < SIDE) {
    // Lemon has already gone
    const a = t - RUN;
    const go = Math.max(0, a - 0.14);
    const zl = 0.35 + 5.2 * go * go * 1.4 + 1.2 * go;
    const zb = -2.6 + 5.4 * a;
    const zc = 3.4 + 3.4 * a;
    c = near(kcam([1.0 - 0.9 * a, 0.72, zc + 0.9], [0.1, 0.85, zc - 3.2], 48));
    shake = handheld(t, 0.045, 1.6);
    const w = windup(a, 0.35, 0.14, 2.2, 0.6);
    body = (
      <>
        <World t={t} at={[0, 0, zc - 2]} />
        <Bear at={[-0.2, 0, zb]} pose={charge(t)} s={1.6} />
        <Kick t={t} at={[-0.2, 0, zb - 0.7]} />
        <Actor t={t} a={{ who: "lemon", at: [0.5, 0, zl], spin: 0.05, scale: P * 0.95, pose: { ...runner(t, "lemon", 3.3), pitch: 0.28 * w, mouth: Math.max(0.5, talk(t, lem)), squash: 1 + 0.16 * ring(a, 3, 5) } }} />
        <Actor t={t} a={{ who: "pip", at: [-0.55, 0, 0.6 + 3.1 * go * go + 0.7 * go], spin: 0.1, scale: P, pose: runner(t, "pip", 3.0, 1) }} />
        <DustPuff k={win(a, 0.12, 0.9)} count={12} spread={1.2} size={0.7} lift={0.5} color="#d9b98a" opacity={0.7} />
      </>
    );
  } else if (t < BLACK) {
    const a = t - SIDE;
    const v = 9.5;
    const z = v * a;
    const lvl = t >= BOLT;
    const b = t - BOLT;
    // the bear closes on Lemon the whole time
    const gap = lvl ? lerp(-1.1, 0.25, spring01(b, 0.9, 0.8)) : lerp(-4.1, -1.3, glide(t, SIDE, BOLT));
    if (!lvl) {
      const k = glide(t, SIDE, BOLT);
      c = near(kcam([-4.9 + 1.5 * k, 0.8, z + lerp(3.4, 4.6, k)], [0.05, 1.12, z - 1.5 + 0.3 * k], 50));
      shake = handheld(t, 0.04, 1.1);
    } else {
      const k = glide(t, BOLT, BLACK);
      c = near(kcam([lerp(1.3, 0.35, k), 0.7, z + lerp(5.6, 4.7, k)], [-0.12, 1.42, z - 0.6], 50));
      shake = handheld(t, 0.035, 1.2);
    }
    const nose = lvl ? smooth(win(b, 0.55, 0.85)) * (1 - 0.35 * smooth(win(b, 1.15, 1.4))) : 0;
    body = (
      <>
        <World t={t} at={[0, 0, z]} />
        <Bear at={[lvl ? -0.72 : -0.1, 0, z + gap - (lvl ? 1.7 : 0.2)]} pose={charge(t, { headY: 0.62 * nose, headX: 0.12 * nose, jaw: lerp(0.6, 0.12, nose), angry: 1 - 0.8 * nose, look: [0.8 * nose, -0.3 * nose] })} s={1.55} />
        <Kick t={t} at={[-0.4, 0, z + gap - 2.2]} />
        <Actor t={t} a={{ who: "lemon", at: [lvl ? 0.58 : 0.1, 0, z + 0.55], spin: lvl ? -0.18 : 0, scale: P * 0.95, pose: { ...runner(t, "lemon", 3.5), lookX: lvl ? lerp(0, -1, smooth(win(b, 0.8, 0.95))) : -0.6 } }} />
        {!lvl && <Actor t={t} a={{ who: "pip", at: [0.85, 0, z + 1.7], spin: 0, scale: P, pose: runner(t, "pip", 3.2, 1.4) }} />}
        <DustPuff k={((t * 2.1) % 1) * 0.98 + 0.01} count={9} spread={1.4} size={0.8} lift={0.7} color="#e2c294" opacity={0.35} seed={Math.floor(t * 2.1) % 7} />
      </>
    );
  } else if (t < GRIZ) {
    // black bear: up on its back legs, and Lemon puts the fists up
    const k = glide(t, BLACK, GRIZ);
    const a = t - BLACK;
    const up = windup(a, 0.12, 0.12, 1.5, 0.6);
    const jab = (o: number) => Math.max(0, Math.sin(t * 15 + o)) ** 3;
    c = near(kcam([lerp(-1.5, -0.8, k), 0.55, lerp(5.0, 4.3, k)], [0.1, 1.42, 0], 52));
    shake = handheld(t, 0.03, 0.8);
    body = (
      <>
        <World t={t} at={[0, 0, 0]} path={2.6} />
        <Bear kind="black" at={[0.62, 0, -1.5]} spin={-0.32} pose={{ rear: clamp01(up), jaw: 0.85, angry: 0.8, headX: 0.15, swipe: 0.5 + 0.5 * Math.sin(t * 7) }} s={1.4} />
        <group position={[-0.62, 0.05 * Math.abs(Math.sin(t * 9)), 0.75]} rotation={[0, 0, 0.07 * Math.sin(t * 9)]}>
          <Actor t={t} a={{ who: "lemon", at: [0, 0, 0], spin: 0.85, scale: P * 0.95, pose: { mouth: 0.8, lookX: 0.5, lookY: 0.7, handL: [-0.32, 0.12, 0.42 + 0.5 * jab(0)], handR: [0.32, 0.16, 0.42 + 0.5 * jab(Math.PI)], pitch: -0.08, tilt: 0.05 } }} />
        </group>
        <Actor t={t} a={{ who: "pip", at: [-1.3, 0, -0.5], spin: 0.7, scale: P, pose: { fear: 1, mouth: 0.7, cover: 0.7, lookX: 0.7, lookY: 0.6 } }} />
      </>
    );
  } else if (t < TRICK) {
    // grizzly: same Lemon, very different plan
    const k = glide(t, GRIZ, TRICK);
    const a = t - GRIZ;
    const fall = clamp01((a - 0.62) / 0.24) ** 2;
    const thud = ring(a - 0.86, 5, 6);
    c = near(kcam([lerp(1.5, 0.75, k), 0.5, lerp(3.7, 3.1, k)], [0, lerp(1.25, 0.85, k), -0.1], 52));
    shake = add3(handheld(t, 0.025, 0.6), [0, 0.07 * thud, 0]);
    body = (
      <>
        <World t={t} at={[0, 0, 0]} path={2.6} />
        <Bear at={[0, 0, -2.35 + 0.35 * k]} pose={{ walk: 1, phase: a * 6, jaw: 0.35 + 0.65 * Math.exp(-(((a - 0.45) / 0.2) ** 2)), angry: 1, headX: 0.2, neckX: 0.1, look: [0, -0.5] }} s={1.6} />
        <group position={[0.1, 0.02 + 0.34 * fall, 0.75]} rotation={[-(Math.PI / 2) * fall + 0.08 * thud, 0.2, 0]}>
          <Actor t={t} a={{ who: "lemon", at: [0, -0.42 * fall, 0], spin: 0, scale: P * 0.95, pose: fall < 0.5 ? { fear: 1, mouth: 0.9, armsUp: 0.8, flail: 1, phase: t * 30 } : { mouth: 0.55, spread: 1, blink: 1, squash: 1 - 0.1 * thud } }} />
        </group>
        <DustPuff k={win(a, 0.86, 1.6)} count={14} spread={1.1} size={0.6} lift={0.3} color="#e2c294" opacity={0.7} />
      </>
    );
  } else if (t < HUMP) {
    // two brown bears. Only one of them is a grizzly.
    const k = glide(t, TRICK, CHECK);
    const g = smooth(win(t, CHECK, HUMP));
    c = near(kcam(lerpV([0.25 - 0.5 * k, 0.95, 6.9 - 0.6 * k], [4.9, 1.7, 2.6], g), lerpV([0, 1.2, -0.6], [1.1, 1.6, -0.9], g), lerp(48, 46, g)));
    shake = handheld(t, 0.025, 0.25);
    const [ax, ay] = dart(t, 1, 0.55);
    body = (
      <>
        <World t={t} at={[0, 0, 0]} path={3.2} grass={0.3} />
        <Bear kind="cinnamon" at={[-1.15, 0, -1.3]} spin={lerp(0.16, 0.1, g)} pose={{ walk: 0.25, phase: t * 3, headY: 0.35 * smooth(win(t, TRICK + 0.5, TRICK + 0.9)), look: [ax, ay * 0.5], angry: 0.35, jaw: 0.1 }} s={1.42} />
        <Bear at={[1.15, 0, -1.3]} spin={-0.12} pose={{ walk: 0.25, phase: t * 3 + 1, headY: -0.35 * smooth(win(t, TRICK + 0.65, TRICK + 1.05)) * (1 - g), look: [-ax, ay * 0.5], angry: 0.5, jaw: 0.1 }} s={1.5} />
        <Actor t={t} a={{ who: "lemon", at: [0.05, 0, 0.95], spin: lerp(Math.PI - 0.4, Math.PI + 0.5, 0.5 + 0.5 * wobble(t, 1.6, 4)), scale: P * 0.8, pose: { mouth: 0.4, armsUp: 0.2, squash: 1 + 0.03 * Math.sin(t * 8) } }} />
      </>
    );
  } else if (t < FRONT) {
    // the giveaway
    const k = glide(t, HUMP, FRONT);
    const a = t - HUMP;
    const turn = spring01(a - 0.42, 1.6, 0.6);
    c = near(kcam([lerp(5.0, 4.3, k), lerp(1.5, 1.8, k), lerp(2.2, 2.7, k)], [0.0, 1.95, lerp(0.5, 0.8, k)], 48));
    shake = handheld(t, 0.025, 0.5);
    body = (
      <>
        <World t={t} at={[0, 0, 0]} path={3} />
        <Bear at={[0, 0, 0]} spin={0} pose={{ walk: 0.5, phase: a * 4 + 1, headY: 0.95 * turn, look: [0.4 * turn, 0], angry: 1, jaw: 0.1 + 0.65 * Math.exp(-(((a - 0.95) / 0.22) ** 2)) }} s={1.6} />
        <Ring at={[0, 2.42, 0.25]} k={spring01(a, 3, 0.45)} />
      </>
    );
  } else if (t < ONE) {
    // face down, not one sound, and it comes for a sniff
    const s = t >= SNIFF;
    const a = t - FRONT;
    const b = t - SNIFF;
    const drop = clamp01((a - 0.1) / 0.28) ** 1.6;
    const pound = ring(a - 0.38, 5, 6);
    const step = lerp(-3.4, -1.95, smooth(win(t, FRONT, SNIFF + 0.35)));
    if (!s) c = near(kcam([lerp(-1.1, -0.6, glide(t, FRONT, SNIFF)), 1.35, 4.3 - 0.4 * a], [0.02, 0.85, -0.3], 50));
    else c = near(kcam([lerp(2.2, 1.7, glide(t, SNIFF, ONE)), 0.55, lerp(3.0, 2.8, glide(t, SNIFF, ONE))], [0.0, 0.72, 0.1], 48));
    shake = add3(handheld(t, 0.018, 0.3), [0, 0.05 * pound, 0]);
    const nib = 0.04 * Math.max(0, Math.sin(b * TAU * 4));
    body = (
      <>
        <World t={t} at={[0, 0, 0]} path={2.4} grass={0.26} />
        <Bear at={[s ? -0.18 : 0, 0, step]} spin={s ? 0.05 : 0} pose={{ walk: s ? 0 : 1, phase: a * 7, neckX: lerp(0.1, 0.62, smooth(win(t, SNIFF - 0.3, SNIFF + 0.3))), headX: lerp(0, 0.18, smooth(win(t, SNIFF - 0.3, SNIFF + 0.3))) + nib, headY: s ? 0.2 * Math.sin(b * 2.6) : 0, jaw: s ? 0.06 : 0.3, angry: 0.7, look: [0.1, -0.8] }} s={1.6} />
        {[-1, 1].map((q) => (
          <group key={q} position={[q * 0.5, lerp(0.1, 0.31, drop), 0.75]} rotation={[(Math.PI / 2) * drop, 0, 0]}>
            <group rotation={[0, q * -0.25 * drop, 0]}>
              <Actor t={t} a={{ who: q < 0 ? "pip" : "lemon", at: [0, -0.42 * drop - 0.05, 0], spin: 0, scale: P * (q < 0 ? 1 : 0.95), pose: { fear: 1, mouth: s ? 0.1 : 0.6, armsUp: 0.9 * drop, cover: 0, spread: 0, squash: 1 - 0.1 * pound + (s ? 0.012 * Math.sin(t * 60) : 0), blink: s ? 1 : 0 } }} />
            </group>
          </group>
        ))}
        {!s && <DustPuff k={win(a, 0.38, 1.1)} count={14} spread={1.2} size={0.6} lift={0.3} color="#e2c294" opacity={0.7} />}
      </>
    );
  } else if (t < FRUIT) {
    // two cheeks in the dirt, two thoughts arriving at once
    const k = glide(t, ONE, FRUIT);
    const a = t - ONE;
    const oh = spring01(a - 0.45, 3.2, 0.45);
    c = near(kcam([lerp(0.12, -0.05, k), 0.5, lerp(3.35, 2.95, k)], [0, 0.62, 0], 44));
    shake = handheld(t, 0.012, 0.2);
    body = (
      <>
        <World t={t} at={[0, 0, 0]} path={2.4} grass={0.16} />
        <Bear at={[0, 0, -2.5]} pose={{ neckX: 0.5, headX: 0.16, headY: 0.12 * Math.sin(t * 2), jaw: 0.3 * smooth(win(a, 0.6, 1.0)), lick: smooth(win(a, 0.6, 1.0)), angry: 0.1, look: [0, -0.7] }} s={1.6} />
        {[-1, 1].map((q) => (
          <group key={q} position={[q * 0.43, 0.34, 0.45]} rotation={[0, 0, q * 1.18]}>
            <Actor t={t} a={{ who: q < 0 ? "pip" : "lemon", at: [0, -0.62, 0], spin: 0, scale: P * (q < 0 ? 1 : 0.95), pose: { fear: lerp(0.3, 1, oh), mouth: 0.12 + 0.35 * oh, lookX: lerp(0, -0.1 * q, oh), lookY: lerp(-0.1, q < 0 ? 0.9 : 0.9, smooth(win(a, 0.2, 0.32))) * (a > 0.75 ? 0.1 : 1), squash: 1 + 0.06 * ring(a - 0.45, 4, 4), blink: 0 } }} />
          </group>
        ))}
      </>
    );
  } else {
    // the lick, then the question, then straight back to frame 0
    const last = t >= LAST;
    const a = t - FRUIT;
    const l = t - LAST;
    const lk = smooth(win(t, LICK, LICK + 0.22)) * (1 - smooth(win(t, LICK + 0.55, LICK + 0.8)));
    const k = glide(t, FRUIT, LAST);
    const lunge = last ? smooth(win(l, 0.55, DUR - LAST)) : 0;
    c = last ? near(kcam([lerp(-0.1, 0.05, win(l, 0, 1)), 0.62, 4.0 - 0.25 * l], [0, 1.02, 0], 47)) : near(kcam([lerp(0.7, 0.3, k), 0.72, lerp(3.9, 3.5, k)], [0.0, 0.98, -0.2], 47));
    shake = handheld(t, 0.015 + 0.03 * lunge, 0.3 + lunge);
    const wet = lk;
    body = (
      <>
        <World t={t} at={[0, 0, 0]} path={2.4} grass={0.2} />
        <Bear at={[0, 0, lerp(-2.55, -2.0, last ? lunge : smooth(win(a, 0, 0.5)) * 0.35)]} pose={{ neckX: lerp(0.36, 0.05, lunge), headX: lerp(0.12 - 0.3 * lk, -0.1, lunge), jaw: Math.max(0.35 + 0.35 * lk, lunge), lick: last ? 0.3 * (1 - lunge) : 0.4 + 0.6 * lk, angry: last ? lunge : 0, look: [last ? 0 : -0.4, -0.6 * (1 - lunge)] }} s={1.6} />
        <Actor t={t} a={{ who: "pip", at: [-0.47, 0, 0.55], spin: last ? 0.15 : 0.35, scale: P, lift: last ? 0 : 0.12 * wet, pose: { fear: 1, mouth: last ? 0.35 : 0.5 + 0.4 * wet, tilt: 0.14 * wet, squash: 1 + 0.18 * wet - 0.08 * ring(t - LICK - 0.6, 4, 4), clasp: 0.8, lookX: last ? lerp(0.9, 0, smooth(win(l, 0.5, 0.6))) : 0.3, lookY: last ? 0 : 0.8 } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.47, 0, 0.55], spin: last ? -0.15 : -0.2, scale: P * 0.95, pose: { fear: 1, mouth: last ? Math.max(0.25, talk(t, lem2)) : 0.4, clasp: last ? 0 : 0.8, lookX: last ? lerp(-0.9, 0, smooth(win(l, 0.5, 0.6))) : -0.4, lookY: last ? 0 : 0.6, squash: 1 + 0.08 * ring(l - 0.3, 3, 4) } }} />
        {wet > 0.05 && <Chunks a={t - LICK} at={[-0.4, 1.1, 0.5]} n={18} v={1.2} up={1.8} size={0.022} color="#dff2ff" glow={0.9} />}
      </>
    );
    expo = 0.94;
  }
  return (
    <>
      <CameraRig c={c} shake={shake} />
      <Exposure value={expo} />
      {body}
    </>
  );
};
