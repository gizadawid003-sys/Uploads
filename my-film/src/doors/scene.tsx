import { CameraRig, Cam, Exposure } from "../core/rig";
import { DustPuff } from "../hop/props";
import { Actor, ActorDef } from "../kit/actor";
import { V3, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { add3, dart, glide, handheld, hit, ring, spring01, talk } from "../kit/motion";
import { BOX } from "../kit/room";
import { lineAt } from "../kit/v2";
import { ASK, BURP, CASH, CHOMP, CREAK, DUR, EATEN, EATS, EIGHT, FOUR, HALF, KILLS, LEM, MATH, ONE, OPEN1, OPEN4, OUT, RULE, VO, WHEN, WHY, worth } from "./timeline";
import { Bag, CashBurst, DM, Door, Hall, Monster, Pile, numTex } from "./world";

const P = 0.92;
const near = (c: Cam): Cam => ({ ...c, near: 0.05, far: 200 });
const L = (id: string) => lineAt(VO, id);
const TAU = Math.PI * 2;
const GS = 0.72, BAD = 7;
const slot = (n: number): V3 => [((n - 1) % 5 - 2) * 0.86, n <= 5 ? 2.72 : 1.02, -1.2];
/** two floors of doors. open(n), bulge(n) say what each one is up to */
const Grid: React.FC<{ t: number; open: (n: number) => number; bulge: (n: number) => number; monster?: { gape: number; lick: number; look?: [number, number] } }> = ({ t, open, bulge, monster }) => (
  <>
    {[0.98, 2.68].map((y) => <group key={y}><mesh geometry={BOX} material={DM.frame} position={[0, y - 0.05, -1.05]} scale={[4.9, 0.1, 0.7]} castShadow receiveShadow /><mesh geometry={BOX} material={DM.brass} position={[0, y - 0.12, -0.7]} scale={[4.9, 0.05, 0.04]} /></group>)}
    {Array.from({ length: 10 }).map((_, i) => { const n = i + 1; return <Door key={n} n={n} at={slot(n)} s={GS} open={open(n)} bulge={bulge(n)} glow={n === BAD ? "#26060f" : "#ffe27a"} inside={n === BAD ? undefined : <Pile at={[0, 0.02, -0.02]} n={12} s={1.25} />} />; })}
    {monster && <Monster t={t} at={add3(slot(BAD), [0, 0.0, 0.02])} s={GS * 0.92} gape={monster.gape} lick={monster.lick} look={monster.look} />}
  </>
);
/** ten of him, some of them already lunch */
const Ten: React.FC<{ t: number; at: number; n: number; gap: number; order: number[] }> = ({ t, at, n, gap, order }) => (
  <>{Array.from({ length: 10 }).map((_, i) => {
    const row = i < 3 ? 2 : i < 7 ? 1 : 0, c0 = i < 3 ? i : i < 7 ? i - 3 : i - 7, x = (c0 - (row === 1 ? 1.5 : 1)) * 0.68, z = 0.6 - row * 0.75, y = row * 0.68;
    const k = order.indexOf(i);
    const te = k >= 0 && k < n ? at + k * gap : 1e9;
    const a = t - te;
    const up = clamp01(spring01(a + 0.2, 3.2, 0.7)), gone = a > 0.06;
    return (
      <group key={i}>
        {row > 0 && c0 === 0 && <><mesh geometry={BOX} material={DM.frame} position={[0, y / 2, z]} scale={[2.9, y, 0.7]} receiveShadow castShadow /><mesh geometry={BOX} material={DM.brass} position={[0, y - 0.03, z + 0.36]} scale={[2.9, 0.06, 0.03]} /></>}
        {!gone && <Actor t={t + i} a={{ who: "pip", at: [x, y, z], spin: 0, scale: 0.6, pose: { mouth: a > -0.2 ? 0.9 : 0.35, fear: a > -0.25 || t > at ? 1 : 0, lookX: 0.6 * Math.sin(t * 5 + i), squash: 1 + 0.03 * Math.sin(t * 8 + i) } }} />}
        {a > -0.2 && a < 0.5 && <Monster t={t} at={[x, y - 1.25 + 1.2 * up * (1 - smooth(win(a, 0.22, 0.5))), z + 0.1]} s={0.62} gape={a < 0.06 ? 1 : lerp(0.05, 0.3, 0.5 + 0.5 * Math.sin(a * 40))} />}
        {gone && [-1, 1].map((s) => <mesh key={s} position={[x + s * 0.09, y + 0.05, z + 0.03]} rotation={[0, s * 0.4, 0]} scale={[0.05, 0.045, 0.085]} castShadow><sphereGeometry args={[1, 16, 12]} /><meshPhysicalMaterial color="#ff1838" roughness={0.4} clearcoat={0.6} /></mesh>)}
        {gone && a < 0.7 && <group position={[x, y + 0.4, z + 0.2]}><DustPuff k={a / 0.7} count={5} spread={0.4} size={0.4} lift={0.3} color="#fff1d8" opacity={0.7} seed={i} /></group>}
      </group>
    );
  })}</>
);

export const DoorsScene: React.FC<{ t: number }> = ({ t }) => {
  let c: Cam;
  let shake: V3 = handheld(t, 0.011);
  let expo = 0.98;
  let body: React.ReactNode;
  if (t < RULE || t >= ASK) {
    const end = t >= ASK;
    const a = t - EATS;
    const k = end ? glide(t, ASK, DUR) : glide(t, 0, RULE);
    const thump = Math.max(0, Math.sin(t * 9.5)) * (0.55 + 0.45 * Math.sin(t * 23));
    c = end ? near(kcam(lerpV([-0.3, 1.8, 6.4], [0.0, 1.9, 7.1], k), [0, lerp(1.34, 1.46, k), 0], 50)) : near(kcam(lerpV([0.0, 1.9, 7.1], [-0.12, 1.85, 6.3], k), [0, lerp(1.46, 1.38, k), 0], 50));
    if (!end) shake = add3(handheld(t, 0.012), [0, 0.09 * ring(a - 0.05, 7, 5), 0]);
    const burst = clamp01(spring01(a, 2.6, 0.5));
    const d = dart(t, 3, 0.55);
    body = (
      <Hall z={-1.2}>
        <Grid t={t} open={(n) => (end ? 0 : n === BAD ? burst : 0.62 * spring01(t - CASH - 0.035 * n, 2.6, 0.5) * (1 - smooth(win(t, EATS + 0.1, EATS + 0.3))))} bulge={(n) => (n === BAD && (end || a < 0) ? 0.35 + 1.15 * thump : 0)} monster={!end && a > 0 ? { gape: 0.35 + 0.65 * Math.abs(Math.sin(a * 8)), lick: 0.6 * smooth(win(a, 0.3, 0.6)), look: [-0.4, -0.8] } : undefined} />
        <Actor t={t} a={{ who: "pip", at: [-0.62, 0, 1.5], spin: end ? 0.12 : a > 0 ? 0.15 : lerp(0.45, 0.2, smooth(win(t, 0.55, 0.95))), scale: P, held: end ? undefined : undefined, pose: end ? { mouth: 0.3 + 0.35 * talk(t, L("ask")), handL: [-0.6, 0.0, 0.45, 1], lookY: 0.05 } : { fear: a > 0 ? 1 : 0.9 * (1 - smooth(win(t, 0.6, 0.8))), mouth: a > 0 ? 0.95 : 0.6, lookY: a > 0 ? 0 : 0.5 * (1 - smooth(win(t, 0.6, 0.8))), squash: 1 + 0.1 * ring(a, 4, 4), spread: a > 0 ? 0.8 : 0, armsUp: 0.3 * hit(a, 1), lookX: d[0] * 0.4 } }} />
        {end ? <group position={[-1.12, 0.62, 1.95]}><Bag s={1.0} /></group> : <Actor t={t} a={{ who: "lemon", at: [0.62, 0, 1.5], spin: a > 0 ? -0.2 : lerp(3.5, -0.2, smooth(win(t, 0.65, 1.05))), scale: P * 0.95, pose: { mouth: 0.8, blink: 0.1, lookX: -0.4, squash: 1 + 0.05 * Math.sin(t * 9), clasp: a > 0 ? 0 : 0.7 } }} />}
        {end && <group position={[0.62, 0, 1.4]}><Monster t={t} at={[0, 0, 0]} s={0.78} gape={0.5 + 0.12 * Math.sin(t * 4)} look={[-0.4, -0.2]} happy={0.75} />{[-1, 1].map((s) => <group key={s} position={[s * 0.085, 0.66, 0.05]}><mesh scale={[0.075, 0.09, 0.05]}><sphereGeometry args={[1, 20, 16]} /><meshPhysicalMaterial color="#fbfaf6" roughness={0.15} clearcoat={1} /></mesh><mesh position={[-0.01, 0, 0.045]} scale={[0.03, 0.036, 0.015]}><sphereGeometry args={[1, 16, 12]} /><meshStandardMaterial color="#120a08" /></mesh></group>)}</group>}
      </Hall>
    );
  } else if (t < ONE) {
    const k = glide(t, RULE, ONE);
    const w = t - WHEN;
    const step = Math.min(3, Math.floor((t - RULE) / 0.36));
    const n = [6, 14, 30, 62][Math.max(0, step)];
    const pop = ring(t - RULE - step * 0.36, 5, 6);
    c = near(kcam(lerpV([0.25, 1.15, 4.4], [-0.1, 1.15, w > 0 ? 3.3 : 3.7], k), [0, lerp(0.98, 1.06, k), 0], 50));
    body = (
      <Hall z={-1.4}>
        {[3, 4, 5].map((q, i) => <Door key={q} n={q} at={[(i - 1) * 1.35, 0, -1.4]} bulge={q === 4 ? 0.5 + 0.5 * Math.sin(t * 13) : 0} />)}
        <Actor t={t} a={{ who: "pip", at: [-0.5, 0, 0.15], spin: 0.15, scale: P, pose: { mouth: w > 0 ? 0.3 : 0.85, fear: w > 0 ? smooth(win(w, 0.1, 0.3)) : 0, lookX: w > 0 ? 0 : 0.8, lookY: w > 0 ? 0 : -0.3, blink: w > 0 ? 0 : 0.1, squash: 1 + 0.09 * pop, clasp: w > 0 ? 0.8 : 0, handR: w > 0 ? undefined : [0.7, 0.0, 0.5, 0.8] } }} />
        <group scale={[1, 1 + 0.12 * pop, 1]}><Pile at={[0.55, 0, 0.35]} n={n} s={1.35} /></group>
      </Hall>
    );
  } else if (t < HALF) {
    const four = t >= FOUR;
    const s = four ? FOUR : ONE, o = four ? OPEN4 : OPEN1, e = four ? HALF : FOUR;
    const a = t - o;
    const open = clamp01(spring01(a + 0.05, 2.3, 0.6));
    const k = glide(t, s, e);
    c = near(kcam(lerpV(four ? [-0.7, 1.2, 4.1] : [0.75, 1.15, 3.9], four ? [0.25, 1.25, 3.6] : [0.1, 1.2, 3.5], k), [0, 1.06, 0], 50));
    shake = add3(handheld(t, 0.012), [0, 0.05 * ring(a, 6, 5), 0]);
    const ok = a > 0.12;
    const cheer = (q: number): ActorDef["pose"] => ({ armsUp: 0.9, mouth: 0.95, squash: 1 + 0.07 * Math.sin(t * 13 + q), lookY: 0.4 });
    body = (
      <Hall z={-1.4}>
        <Door n={four ? 4 : 1} at={[0, 0, -1.35]} s={1.12} open={open} glow="#ffe27a" bulge={!ok ? 0.35 * Math.max(0, Math.sin(t * 20)) : 0} />
        {open > 0.05 && <pointLight position={[0, 1.2, -0.7]} color="#ffdf7a" intensity={9 * open} distance={5} />}
        {four && a > 0.1 && <Pile at={[0, 0, 0.45]} n={Math.round(lerp(6, 44, clamp01((a - 0.1) / 0.7)))} s={1.25} spread={1.7} />}
        <Actor t={t} a={{ who: "pip", at: [-0.66, 0, four ? 0.1 : 0.15], spin: ok ? 0.15 : 0.75, scale: P, lift: ok ? 0.22 * Math.abs(Math.sin(a * 7)) : 0, pose: ok ? cheer(0) : { blink: 0.8, fear: 1, mouth: 0.25, handR: [0.75, 0.0, 0.2, 1], handL: [-0.25, 0.25, 0.5, 1], pitch: -0.12, squash: 0.96 + 0.02 * Math.sin(t * 34) } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.7, 0, four ? 0.1 : 0.2], spin: ok ? -0.15 : -0.6, scale: P * 0.95, lift: ok ? 0.2 * Math.abs(Math.sin(a * 6.4 + 1)) : 0, pose: ok ? cheer(2) : { mouth: 0.6, lookX: -0.7, clasp: 0.6 } }} />
        <CashBurst a={a} at={[0, 1.0, -0.9]} n={four ? 90 : 34} v={four ? 1.35 : 1.05} seed={four ? 9 : 2} />
      </Hall>
    );
  } else if (t < MATH || (t >= KILLS && t < OUT)) {
    const eight = t >= KILLS;
    const s = eight ? KILLS : HALF, e = eight ? OUT : MATH;
    const at = eight ? KILLS + 0.35 : EATEN;
    const k = glide(t, s, e);
    c = near(kcam(lerpV([eight ? 0.3 : -0.35, 1.7, 5.2], [0, 1.6, 4.9], k), [0, 1.0, 0], 50));
    const n = eight ? 8 : 5, gap = eight ? 0.085 : 0.12;
    const bites = Array.from({ length: n }).map((_, i) => at + i * gap);
    shake = add3(handheld(t, 0.011), [0, 0.03 * bites.reduce((q, b) => q + ring(t - b, 8, 9), 0), 0]);
    body = <Hall z={-1.6}><Ten t={t} at={at} n={n} gap={gap} order={[8, 1, 4, 9, 6, 2, 3, 7, 0, 5]} /></Hall>;
  } else if (t < KILLS) {
    // what each stopping point is worth, on average, as an actual pile of money
    const k = glide(t, MATH, KILLS);
    const X = (n: number) => (n - 5.5) * 0.262;
    const H = (n: number) => 0.06 + (worth(n) / 25600) * 1.5;
    const g = (n: number) => clamp01(spring01(t - MATH - 0.1 - 0.075 * n, 2.6, 0.6));
    const at8 = clamp01((t - EIGHT + 0.25) / 0.5);
    const hopN = lerp(5, 8, smooth(at8));
    const lo = Math.floor(hopN), y = lerp(H(lo), H(Math.min(10, lo + 1)), hopN - lo);
    const j = at8 > 0 && at8 < 1 ? Math.abs(Math.sin(at8 * 3 * Math.PI)) * 0.4 : 0;
    const why = t - WHY;
    c = near(kcam(lerpV([-0.4, 1.4, 5.7], [0.18, 1.5, 5.2], k), [0, lerp(0.9, 1.0, k), 0], 50));
    body = (
      <Hall z={-1.6}>
        {Array.from({ length: 10 }).map((_, i) => { const n = i + 1, h = H(n) * g(n), best = n === 8 && t > EIGHT; const rows = Math.max(1, Math.round(h / 0.09)); return <group key={n} position={[X(n), 0, 0]}>{n === 10 ? null : Array.from({ length: rows }).map((_, r) => <group key={r} position={[0.012 * Math.sin(r * 3 + n), 0.045 + r * 0.09, 0]}><mesh geometry={BOX} scale={[0.225, 0.085, 0.24]} castShadow receiveShadow><meshStandardMaterial color={best ? (r % 2 ? "#ffd23f" : "#f0b81f") : r % 2 ? "#7fcf83" : "#58ad66"} roughness={0.7} emissive={best ? "#ffb300" : "#000000"} emissiveIntensity={best ? 0.25 : 0} /></mesh><mesh geometry={BOX} material={DM.band} scale={[0.065, 0.088, 0.245]} /></group>)}<mesh position={[0, 0.13, 0.3]} rotation={[-0.2, 0, 0]}><circleGeometry args={[0.115, 32]} /><meshBasicMaterial map={numTex(n)} toneMapped={false} /></mesh></group>; })}
        <Monster t={t} at={[X(10) + 0.06, 0, -0.1]} s={0.36 * g(10)} gape={0.55 + 0.4 * Math.sin(t * 6)} look={[-0.8, 0.3]} lick={0.3} />
        <Actor t={t} a={{ who: "pip", at: [X(hopN), y * g(lo), 0.02], spin: at8 >= 1 ? -0.1 : 0.7, scale: 0.56, lift: j, pose: { mouth: 0.8, armsUp: at8 >= 1 ? 0.9 * (1 - smooth(win(why, 0.9, 1.2))) : 0.2, squash: 1 + 0.12 * ring(t - EIGHT - 0.25, 4, 5) + 0.03 * Math.sin(t * 9), lookX: why > 1.0 ? 0.9 : 0, lookY: why > 1.0 ? -0.6 : 0.1, fear: smooth(win(why, 1.0, 1.2)) } }} />
      </Hall>
    );
  } else if (t < LEM) {
    const a = t - OUT;
    const z = lerp(-0.6, 3.1, win(t, OUT, LEM + 0.1));
    c = near(kcam([0.5 - 0.3 * win(t, OUT, LEM), 1.05, 5.1], [0.05, 1.05, 0], 50));
    shake = handheld(t, 0.02, 0.8);
    const st = a * TAU * 3.4;
    body = (
      <Hall z={-1.6}>
        {[4, 5, 6].map((q, i) => <Door key={q} n={q} at={[(i - 1) * 1.4, 0, -1.55]} open={q === 5 ? 0.8 : 0} glow="#ffe27a" />)}
        <Actor t={t} a={{ who: "pip", at: [-0.25 + 0.1 * a, 0, z], spin: 0.1, scale: P, held: <group position={[0, 0.02, -0.08]}><Bag s={1.25} /></group>, pose: { run: 1, stride: st, mouth: Math.max(0.6, talk(t, L("out"))), blink: 0.1, handL: [-0.5, 0.42, 0.05, 1], pitch: 0.12 } }} />
        {Array.from({ length: 22 }).map((_, i) => { const t0 = OUT + i * 0.04, u = t - t0; if (u < 0) return null; const z0 = lerp(-0.6, 3.1, win(t0, OUT, LEM + 0.1)) - 0.35; const yy = Math.max(0.02, 1.0 + 0.7 * u - 2.4 * u * u); return <group key={i} position={[-0.6 + 0.5 * (hash(i) - 0.5) - 0.3 * u, yy, z0]} rotation={[u * 7 + i, u * 5, i]}><mesh geometry={BOX} material={DM.cash} scale={[0.24, 0.012, 0.12]} castShadow /></group>; })}
        <Actor t={t} a={{ who: "lemon", at: [0.85, 0, -0.7], spin: lerp(-0.4, 0.6, smooth(win(a, 0.45, 0.8))), scale: P * 0.95, pose: { mouth: 0.4, lookX: -0.4, clasp: 0.5 } }} />
      </Hall>
    );
  } else {
    // of course he does
    const a = t - LEM, o = t - CREAK, ch = t - CHOMP, bu = t - BURP;
    const open = 0.32 * smooth(win(o, 0, 0.4)) + 0.68 * clamp01(spring01(ch + 0.18, 3, 0.7));
    const dark = 0.75 * smooth(win(o, 0, 0.35)) * (1 - 0.5 * smooth(win(bu, 0, 0.3)));
    const lunge = ch > -0.12 ? (ch < 0.1 ? smooth(win(ch, -0.12, 0.06)) : 1 - smooth(win(ch, 0.12, 0.4))) : 0;
    const eaten = ch > 0.03;
    const k = glide(t, LEM, CHOMP);
    c = near(kcam(lerpV([-0.75, 1.2, 4.1], [0.15, 1.15, 3.3], Math.min(1, k)), [0.03, 1.02, 0], 50));
    shake = add3(handheld(t, 0.012, 0.5 + 1.5 * hit(ch, 0.5)), [0, 0.13 * ring(ch, 6, 5), 0]);
    const b2 = bu > 0 ? ring(bu, 9, 3.5) : 0;
    body = (
      <Hall z={-1.4} dark={dark}>
        <Door n={7} at={[0, 0, -1.35]} s={1.25} open={open} glow="#1a040a" bulge={o < 0 ? 0.3 + 0.3 * Math.sin(t * 11) : 0} />
        {o > 0.05 && <Monster t={t} at={[0, 0.02, lerp(-1.45, 0.1, lunge)]} s={1.05 + 0.25 * lunge} gape={ch < -0.12 ? 0.02 : ch < 0.05 ? 1 : bu > 0 && bu < 0.65 ? 0.4 + 0.25 * b2 : 0.06 + 0.08 * Math.abs(Math.sin(ch * 18))} look={[0, ch < 0 ? -0.5 : 0.1]} happy={eaten ? 0.7 : 0} lick={bu > 0.65 ? 0.5 * Math.sin(Math.min(1, (bu - 0.65) / 0.4) * Math.PI) : 0} />}
        {o > 0.05 && ch < 0.1 && <pointLight position={[0, 1.7, -0.7]} color="#ffe45c" intensity={3} distance={3.5} />}
        {!eaten && <Actor t={t} a={{ who: "lemon", at: [lerp(0.5, 0.22, smooth(win(a, 0, 0.7))), 0, lerp(0.7, 0.0, smooth(win(a, 0.1, 1.4)))], spin: lerp(-0.9, -2.6, smooth(win(a, 0.75, 1.15))) + (ch > -0.16 ? 1.9 * smooth(win(ch, -0.16, -0.04)) : 0), scale: P * 0.95, pose: { mouth: Math.max(0.3, talk(t, L("lem"))), lookX: -0.5, handL: [-0.3, 0.05, 0.6, smooth(win(a, 0.9, 1.3))], fear: ch > -0.14 ? 1 : 0, squash: 1 + 0.02 * Math.sin(t * 8) } }} />}
        {eaten && <mesh position={[0.25 + 0.5 * Math.min(1, ch * 1.4), Math.max(0.05, 0.9 + 2.2 * ch - 6 * ch * ch), 0.8]} rotation={[ch < 0.55 ? ch * 14 : 0, 0.6, 0]} scale={[0.075, 0.07, 0.13]} castShadow><sphereGeometry args={[1, 20, 14]} /><meshPhysicalMaterial color="#ff1838" roughness={0.4} clearcoat={0.6} /></mesh>}
        {bu > 0 && bu < 0.8 && <group position={[0, 1.0, -0.35 + 0.9 * bu]}><DustPuff k={bu / 0.8} count={7} spread={0.5} size={0.45} lift={0.4} color="#c9ff9a" opacity={0.6} seed={5} /></group>}
      </Hall>
    );
  }
  return (
    <>
      <Exposure value={expo} />
      <CameraRig c={c} shake={shake} />
      {body}
    </>
  );
};
