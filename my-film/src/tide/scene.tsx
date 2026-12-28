import { CameraRig, Cam, Exposure } from "../core/rig";
import { Actor, ActorDef } from "../kit/actor";
import { DustPuff } from "../hop/props";
import { V3, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { add3, dart, glide, handheld, hit, ring, spring01, talk, windup } from "../kit/motion";
import { Spray, crown } from "../kit/sea";
import { lineAt } from "../kit/v2";
import { Fish } from "../ocean/objects";
import { BACK, CANT, CLASS, COMING, DUR, FAST, FIRST, FISH, LAST, MINS, REAL, RUNUP, SAVED, SLAP, STAY, UP, VO } from "./timeline";
import { Bore, Classroom, Drowned, FishBeach, Hill, Lookout, STEP, Shore, Stairs, ground } from "./world";

const P = 0.78;
const TAU = Math.PI * 2;
const near = (c: Cam, n = 0.05): Cam => ({ ...c, near: n, far: 3000 });
const L = (id: string) => lineAt(VO, id);
const run = (t: number, hz: number, o = 0): ActorDef["pose"] => ({ run: 1, stride: t * TAU * hz + o, pitch: 0.2, fear: 1, mouth: 0.85, phase: t * 34, tilt: 0.06 * Math.sin(t * TAU * hz + o) });
/** froth thrown off the crest, over and over */
const crest = (t: number, z: number, h: number, n: number, seed = 0) => Array.from({ length: n }).map((_, i) => {
  const life = 0.7, u = t / life + hash(i * 3 + seed), c = Math.floor(u);
  return { p: [(hash(i * 5 + c + seed) - 0.5) * 9 * Math.max(1, h * 0.6), h * (0.8 + 0.25 * hash(i * 7 + c)), z - 0.1 * h] as V3, v: [(hash(i + c) - 0.5) * 2, 1 + 2.4 * hash(i * 9 + c), 1.5 + 3 * hash(i * 11 + c)] as V3, t0: (c - hash(i * 3 + seed)) * life, s: 0.035 * h * (0.4 + hash(i * 13)) };
});
/** the girl who paid attention: a ponytail, nothing cartoonish done to her */
const Tilly: React.FC<{ t: number; a: Partial<ActorDef> & { at: V3; spin: number }; s?: number }> = ({ t, a, s = 0.62 }) => (
  <group position={a.at} scale={s}>
    <Actor t={t} a={{ who: "lime", ...a, at: [0, 0, 0], scale: 1 }} />
    <group position={[0, 0.98 * 0.833 * (a.pose?.squash ?? 1), 0]} rotation={[0, a.spin, a.pose?.tilt ?? 0]} scale={0.833}>
      <mesh position={[0, 0.03, -0.045]} rotation={[-0.5, 0, 0]} scale={[0.535, 0.5, 0.52]} castShadow><sphereGeometry args={[1, 32, 20, 0, TAU, 0, Math.PI * 0.46]} /><meshStandardMaterial color="#f0c25a" roughness={0.6} /></mesh>
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[0.03 * Math.sin(t * 5 + i), 0.38 - 0.13 * i, -0.5 - 0.09 * Math.sin(1 + i * 0.7)]} scale={0.14 - 0.02 * i} castShadow><sphereGeometry args={[1, 16, 12]} /><meshStandardMaterial color="#f0c25a" roughness={0.6} /></mesh>)}
      <mesh position={[0, 0.4, -0.45]}><torusGeometry args={[0.08, 0.03, 8, 16]} /><meshStandardMaterial color="#ff4f7b" /></mesh>
    </group>
  </group>
);
const CROWD = Array.from({ length: 22 }).map((_, i) => ({ who: (["pip", "lemon", "lime"] as const)[i % 3], d: 1.15 + i * 0.36, z: (hash(i * 7) - 0.5) * 1.35, s: 0.6 + 0.22 * hash(i * 3), o: hash(i * 5) * 6 }));

export const TideScene: React.FC<{ t: number }> = ({ t }) => {
  let c: Cam;
  let shake: V3 = [0, 0, 0];
  let body: React.ReactNode;
  if (t < FISH) {
    // frame 0: the sea is already leaving
    const k = glide(t, 0, FISH);
    const lv = -0.05 - 4.9 * (1 - Math.exp(-((t * 1.15) ** 1.7)));
    c = near(kcam(lerpV([0.55, 2.0, 4.3], [-0.05, 1.75, 3.75], k), [0.0, lerp(0.35, 0.42, k), -1.6], 54));
    shake = handheld(t, 0.018, 0.5);
    const turn = spring01(t - MINS + 0.1, 2.2, 0.55);
    body = (
      <>
        <Shore t={t} level={lv} foam={{ c: [0, 10 * lv], r: 9, k: 0.8 }} />
        <FishBeach t={t} level={lv} />
        <Actor t={t} a={{ who: "pip", at: [-0.56, 0, 0.35], spin: lerp(0.95, 0.12, turn), scale: P, pose: { fear: turn, mouth: 0.55 + 0.35 * turn, lookX: lerp(0.8, 0, turn), handR: [0.62, 0.25, -0.25, 1 - turn], armsUp: 0.55 * turn, squash: 1 + 0.08 * ring(t - MINS, 3.4, 4) } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.6, 0, 0.15], spin: lerp(-1.0, -0.85, turn), scale: P * 0.95, pose: { mouth: 0.5, lookX: -0.7, lookY: 0.1, spread: 0.2 + 0.4 * turn, squash: 1 + 0.03 * Math.sin(t * 9) } }} />
      </>
    );
  } else if (t < BACK) {
    // Lemon goes shopping
    const a = t - FISH;
    const z = lerp(-1.4, -3.4, smooth(win(a, -0.2, 0.75)));
    const k = glide(t, FISH, BACK);
    c = near(kcam([lerp(1.2, 0.5, k), lerp(1.2, 0.95, k), z + lerp(4.2, 3.4, k)], [0, ground(z) + 0.72, z], 50));
    shake = handheld(t, 0.022, 0.6);
    const stop = spring01(a - 0.42, 2.4, 0.5);
    const g = ground(z);
    body = (
      <>
        <Shore t={t} level={-5} foam={{ c: [0, -50], r: 12, k: 0.6 }} />
        <FishBeach t={t} level={-5} />
        <Actor t={t} a={{ who: "lemon", at: [0, g, z], spin: lerp(0.5, 0, stop), scale: P, pose: { mouth: Math.max(0.6, talk(t, L("fish"))), run: 1 - clamp01(stop), stride: t * TAU * 3.2, spread: stop, armsUp: 0.45 * stop, handR: [0.6, 0.62, 0.15, stop], lookY: 0.2, squash: 1 + 0.12 * ring(a - 0.45, 3, 4) } }} />
        <group position={[0.42, g + 1.32 + 0.02 * Math.sin(t * 20), z + 0.12]}><Fish position={[0, 0, 0]} rotation={[0, 0.3, 1.2]} flop={0.55 * Math.sin(t * 22)} s={1.5 * stop} /></group>
        <group position={[0, g, z + 0.2]}><DustPuff k={win(a, 0.4, 1.1)} count={7} spread={0.7} size={0.4} color="#a58b62" opacity={0.6} /></group>
      </>
    );
  } else if (t < FAST) {
    // he has his arms full; the horizon has other plans
    const k = glide(t, BACK, FAST);
    const come = win(t, BACK, FAST);
    const bz = lerp(-120, -34, come ** 0.8);
    const z = -3.4, g = ground(z);
    c = near(kcam([lerp(-0.55, -0.1, k), lerp(0.62, 0.42, k), z + lerp(3.5, 2.85, k)], [0.05, lerp(0.7, 0.95, k), z - 1], 50));
    shake = handheld(t, 0.016, 0.4 + 1.3 * come);
    const see = spring01(t - COMING - 0.45, 3, 0.5);
    body = (
      <>
        <Shore t={t} level={-7} />
        <FishBeach t={t} level={-7} z={-3.2} />
        <Bore t={t} at={[0, -4.5, bz]} h={lerp(8, 12, come)} mud={0.25} />
        <Actor t={t} a={{ who: "lemon", at: [0.36, g, z], spin: lerp(0.12, 0.0, see), scale: P, pose: { mouth: lerp(0.4, 0.05, see), blink: 0.25 * (1 - see), handL: [-0.35, -0.38, 0.55], handR: [0.35, -0.38, 0.55], lookX: lerp(0.1, -0.9, see), lookY: lerp(-0.4, 0.2, see), fear: 0.5 * see, squash: 1 + 0.02 * Math.sin(t * 9) } }} />
        {[[-0.12, 0.02, 0.2], [0.1, 0.03, -0.3], [0, 0.13, 0.5], [0.02, 0.22, -0.1]].map(([x, y, r], i) => <Fish key={i} position={[0.36 + x, g + 0.36 + 0.7 * y, z + 0.44]} rotation={[0, r, 0.2 * Math.sin(t * 14 + i * 2)]} flop={0.3 * Math.sin(t * 19 + i * 3)} s={0.85} />)}
        <Actor t={t} a={{ who: "pip", at: [lerp(-1.4, -0.52, spring01(t - BACK, 1.6, 0.7)), g, z - 0.15], spin: lerp(0.9, 0.5, see), scale: P, pose: { fear: 1, mouth: 0.8, handR: [0.62, 0.05 + 0.08 * Math.sin(t * 22), 0.32], handL: [-0.5, 0.4, -0.3, see], run: 1 - win(t, BACK, BACK + 0.35), stride: t * 19, lookX: 0.8, tilt: 0.04 * Math.sin(t * 22) } }} />
      </>
    );
  } else if (t < UP) {
    // flat out along the flat, and losing
    const a = t - FAST;
    const z = -6 + 4.6 * a;
    const gap = lerp(13, 3.3, win(t, FAST, UP) ** 0.75);
    const k = glide(t, FAST, UP);
    c = near(kcam([lerp(0.7, -0.4, k), ground(z) + lerp(0.5, 0.42, k), z + lerp(3.7, 4.2, k)], [0.02, ground(z) + lerp(0.95, 1.3, k), z - 1.4], 54));
    shake = handheld(t, 0.032, 1 + 1.4 * k);
    const h = lerp(3.8, 5.8, k);
    const gz = Math.min(0, ground(z - gap));
    body = (
      <>
        <Shore t={t} level={-7.6} at={[0, ground(z), z]} props={false} />
        <Bore t={t} at={[0, gz - 0.25, z - gap]} h={h} mud={0.3} haze={0.004} />
        <group position={[0, gz, 0]}><Spray t={t} drops={crest(t, z - gap, h, 80)} life={0.7} g={7} /></group>
        <Actor t={t} a={{ who: "pip", at: [-0.45, ground(z), z + 0.3], spin: 0.06, scale: P, pose: run(t, 3.1) }} />
        <Actor t={t} a={{ who: "lemon", at: [0.46, ground(z), z - 0.2], spin: -0.06, scale: P * 0.95, pose: { ...run(t, 3.6, 1), handL: [-0.1, -0.32, 0.55], lookX: t > CANT ? 0.9 : 0, lookY: 0.1 } }} />
        <Fish position={[0.4, ground(z) + 0.42 + 0.03 * Math.sin(t * 22), z + 0.3]} rotation={[0, 0.2, 0.3]} flop={0.5 * Math.sin(t * 24)} s={0.85} />
        {[0, 1, 2].map((i) => { const u = (a * 3 + i / 3) % 1; return <group key={i} position={[i % 2 ? 0.45 : -0.45, ground(z) + 0.03, z - 0.3 - 1.4 * u]}><DustPuff k={0.1 + 0.9 * u} count={4} spread={0.3} size={0.22} color="#c9ac7c" opacity={0.5} seed={i} /></group>; })}
      </>
    );
  } else if (t < STAY) {
    // the stairs
    const a = t - UP;
    const go = spring01(a - 0.62, 0.9, 1);
    const x = lerp(-1.1, 0.4, win(a, 0, 0.6)) + 1.95 * Math.max(0, a - 0.6) + 0 * go;
    const yOf = (q: number) => Math.max(0, (q / STEP.x) * STEP.y + 0.1);
    const flood = win(t, UP + 0.45, STAY);
    const front = lerp(-6, 3.5, flood ** 0.7);
    const k = glide(t, UP, STAY);
    const px = x + 0.45;
    c = near(kcam([px + lerp(1.3, 0.1, k), yOf(x) + lerp(1.0, 1.35, k), lerp(5.6, 7.0, k)], [px - lerp(0.1, 0.85, k), yOf(x) + lerp(0.7, 0.3, k), 0], 50));
    shake = handheld(t, 0.024, 0.8 + hit(t - UP - 0.62, 0.4));
    body = (
      <>
        <Shore t={t} level={-7} props={false} at={[px, yOf(x), 0]} />
        <group position={[0, -0.05, 0]}><Stairs /></group>
        <Hill x={11} w={13} h={8.5} />
        <Bore t={t} at={[front, -0.3, 0]} rot={Math.PI / 2} h={lerp(1.8, 2.5, flood)} mud={0.45} w={60} />
        <group position={[front, 0, 0]} rotation={[0, Math.PI / 2, 0]}><Spray t={t} drops={crest(t, 0, 2.1, 70, 5)} life={0.7} g={7} /></group>
        <Actor t={t} a={{ who: "pip", at: [px + 0.35, yOf(px + 0.35), 0.25], spin: 1.25, scale: P, pose: { ...run(t, 3.3), pitch: 0.12, handR: [0.55, 0.55, 0.35, a < 0.62 ? 1 : 0] } }} />
        <Actor t={t} a={{ who: "lemon", at: [px - 0.62, yOf(px - 0.62), -0.1], spin: t > RUNUP ? 0.7 : 1.1, scale: P * 0.95, pose: { ...run(t, 3.7, 1), pitch: 0.12, handL: [-0.05, -0.32, 0.55], lookX: -0.4 } }} />
        <Fish position={[px - 0.32, yOf(px - 0.62) + 0.45, 0.16]} rotation={[0, 0.4, 0.3]} flop={0.5 * Math.sin(t * 24)} s={0.85} />
      </>
    );
  } else if (t < REAL) {
    // safe up here. until he decides it is over
    const a = t - STAY;
    const Y = 4;
    const k = glide(t, STAY, REAL);
    const off = smooth(win(a, 0.35, 0.95)) * (1 - spring01(t - FIRST - 0.32, 1.9, 0.6));
    const come = win(t, FIRST - 0.2, REAL);
    const pull = win(t, FIRST + 0.02, FIRST + 0.3);
    c = near(kcam([lerp(-0.5, 0.25, k), Y + lerp(0.95, 0.72, k), lerp(4.3, 3.7, k)], [0, Y + lerp(0.45, 0.85, k), -0.6], 52));
    shake = handheld(t, 0.018, 0.3 + 1.5 * come);
    body = (
      <>
        <Shore t={t} level={0.9} beach={false} murky={1} at={[0, Y, 0]} foam={{ c: [0, -7], r: 11, k: 0.55 }} />
        <Drowned y={1.1} />
        <Bore t={t} at={[0, 0.6, lerp(-95, -12, come ** 0.85)]} h={lerp(5, 8.2, come)} mud={0.5} />
        <Lookout y={Y} />
        <Actor t={t} a={{ who: "pip", at: [-0.5, Y, 0.1], spin: lerp(0.1, 0.75, clamp01(pull)), scale: P, pose: { fear: pull, mouth: 0.35 + 0.5 * pull, handR: [0.7, 0.2, 0.3, clamp01(pull)], lookX: 0.7, tilt: -0.1 * pull * (1 - win(t, FIRST + 0.4, FIRST + 0.9)), squash: 1 + 0.04 * Math.sin(t * 13) * (1 - pull) } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.36 + 0.75 * off, Y, 0.2], spin: lerp(lerp(0, 1.2, off), -0.9, smooth(win(t, FIRST + 0.5, FIRST + 0.8))), scale: P * 0.95, pose: { mouth: come > 0.45 ? 0.9 : 0.35, fear: come > 0.45 ? 1 : 0, run: 0.55 * off, stride: t * 15, blink: come > 0.45 ? 0 : 0.25, handL: [-0.05, -0.32, 0.55], armsUp: come > 0.5 ? 0.7 : 0, lookX: come > 0.45 ? -0.6 : 0.4, squash: 1 + 0.1 * ring(t - FIRST - 0.32, 3, 4) } }} />
        <Fish position={[0.34 + 0.75 * off, Y + 0.4, 0.62]} rotation={[0, 0.3, 0.2]} flop={0.35 * Math.sin(t * 17)} s={0.85} />
      </>
    );
  } else if (t < CLASS) {
    // she saw the froth
    const a = t - REAL;
    const k = glide(t, REAL, CLASS);
    c = near(kcam([lerp(-0.8, 0.1, k), lerp(0.55, 0.62, k), lerp(3.9, 3.1, k)], [0.05, lerp(0.62, 0.66, k), -0.5], 50));
    shake = handheld(t, 0.012, 0.25);
    const seen = spring01(a - 0.75, 2.4, 0.5);
    body = (
      <>
        <Shore t={t} level={-0.25 - 0.55 * a} foam={{ c: [0, -8 - 6 * a], r: 9, k: 1 }} props />
        <Tilly t={t} s={P * 0.86} a={{ at: [0.05, 0, 0.5], spin: lerp(-0.75, 0.15, seen), pose: { mouth: 0.25 + 0.55 * clamp01(seen), handL: [-0.62, 0.32, -0.3, 1], lookX: lerp(-0.6, 0, seen), handR: [0.42, 0.42, 0.4, seen], squash: 1 + 0.1 * ring(a - 0.75, 3, 4) } }} />
        <Actor t={t} a={{ who: "pip", at: [-1.15, 0, -0.9], spin: 0.2, scale: P * 0.95, pose: { mouth: 0.4, blink: 0.6, lookX: 0.2, squash: 1 + 0.02 * Math.sin(t * 5) } }} />
        <Actor t={t} a={{ who: "lemon", at: [1.2, 0, -1.0], spin: -0.3, scale: P * 0.95, pose: { mouth: 0.35, blink: 0.6, squash: 1 + 0.02 * Math.sin(t * 5 + 2) } }} />
      </>
    );
  } else if (t < SAVED) {
    const a = t - CLASS;
    const k = glide(t, CLASS, SAVED);
    c = near(kcam([lerp(0.5, -0.1, k), lerp(1.05, 1.12, k), lerp(4.4, 3.5, k)], [0, lerp(1.25, 1.18, k), -0.6], 50));
    shake = handheld(t, 0.01, 0.2);
    const up = windup(a - 0.75, 0.14, 0.16, 2.6, 0.5);
    body = (
      <>
        <Classroom t={t} draw={win(a, 0.05, 1.5)} />
        <Tilly t={t} s={P * 0.9} a={{ at: [0, 0.12, -0.12], spin: 0.05, pose: { mouth: 0.55, handR: [0.4, 0.3 + 0.62 * clamp01(up), 0.12], handL: [-0.35, -0.2, 0.5], lookY: 0.3, squash: 1 + 0.08 * ring(a - 0.95, 3, 4) } }} />
      </>
    );
  } else if (t < LAST) {
    // and everybody follows her up
    const a = t - SAVED;
    const x = 2.6 + 1.75 * a;
    const yOf = (q: number) => Math.max(0, (q / STEP.x) * STEP.y + 0.1);
    const k = glide(t, SAVED, LAST);
    c = near(kcam([x + lerp(1.7, 0.2, k), yOf(x) + lerp(0.9, 1.7, k), lerp(4.6, 7.4, k)], [x - lerp(0.3, 1.0, k), yOf(x) + lerp(0.35, -0.1, k), 0], 50));
    shake = handheld(t, 0.018, 0.5);
    body = (
      <>
        <Shore t={t} level={-7} props={false} at={[x - 1, yOf(x - 1), 0]} />
        <group position={[0, -0.05, 0]}><Stairs n={36} /></group>
        <Hill x={13} w={15} h={9.5} />
        <Tilly t={t} s={P * 0.86} a={{ at: [x, yOf(x), 0.2], spin: 1.05, pose: { run: 1, stride: t * TAU * 3, mouth: 0.7, handL: [-0.4, 0.62, -0.2], tilt: 0.05 * Math.sin(t * 18) } }} />
        {CROWD.map((q, i) => { const qx = x - q.d; return <Actor key={i} t={t} a={{ who: q.who, at: [qx, yOf(qx), q.z], spin: 1.2, scale: q.s, pose: { ...run(t, 3 + 0.5 * hash(i), q.o), pitch: 0.12 } }} />; })}
      </>
    );
  } else {
    // the haul
    const a = t - LAST;
    const Y = 4;
    const b = t - SLAP;
    const k = glide(t, LAST, DUR);
    c = near(kcam([lerp(0.45, 0.05, k), Y + 0.72, lerp(4.0, 3.35, k)], [0.02, Y + 0.78, 0], 48));
    shake = add3(handheld(t, 0.012, 0.25 + 1.6 * hit(b, 0.35)), [0, 0, 0]);
    const lift = windup(a - 0.1, 0.14, 0.16, 2.2, 0.5);
    const [dx] = dart(t, 4, 0.6);
    const sm = b > 0 ? Math.exp(-b * 5) : 0;
    const wh = b > -0.22 && b < 0 ? 1 - Math.abs(b + 0.11) / 0.11 : 0;
    const out = Math.max(0, b - 0.12);
    body = (
      <>
        <Shore t={t} level={1.4} beach={false} murky={1} at={[0, Y, 0]} foam={{ c: [0, -7], r: 11, k: 0.4 }} />
        <Drowned y={1.3} />
        <Lookout y={Y} />
        <Actor t={t} a={{ who: "pip", at: [-0.66, Y, -0.1], spin: 0.65, scale: P, pose: { mouth: b > 0 ? 0.75 : 0.08, blink: b > 0 ? 0 : 0.45, lookX: 0.8 + 0.1 * dx, tilt: 0.05, squash: 1 + 0.07 * ring(b, 4, 4) } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.22, Y, 0.3], spin: -0.12, scale: P * 0.97, pose: { mouth: b > 0 ? 0.7 * sm : Math.max(0.25, talk(t, L("lem"))), handR: [0.52, lerp(-0.1, 0.42, clamp01(lift)), 0.32], handL: [-0.5, -0.25, 0.2], tilt: 0.42 * sm - 0.05, blink: sm > 0.2 ? 0.9 : 0.15, lookX: 0.6 * (1 - sm), lookY: 0.3, squash: 1 - 0.14 * sm } }} />
        <Fish position={b < 0 ? [0.63 - 0.24 * wh, Y + lerp(0.62, 1.05, clamp01(lift)), 0.6] : [0.42 + 1.5 * out, Y + 1.05 + 3.1 * out - 5.2 * out * out, 0.6 + 0.4 * out]} rotation={[0, 0.25, 1.15 + 1.5 * wh + 9 * out]} flop={0.5 * Math.sin(t * (b > -0.4 ? 40 : 16))} s={1.15} />
        <Spray t={t} drops={crown(26, [0.36, Y + 0.85, 0.65], 0.1, 1.6, 1.5, 0.03, SLAP, 0.05, 3)} life={0.6} />
      </>
    );
  }
  return (
    <>
      <CameraRig c={c} shake={shake} />
      <Exposure value={0.93} />
      {body}
    </>
  );
};
