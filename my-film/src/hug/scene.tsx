import { CameraRig, Cam, Exposure } from "../core/rig";
import { Actor, BODY_Y, S } from "../kit/actor";
import { V3, bump, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { Chunks, Glow } from "../kit/fx";
import { BALL } from "../kit/room";
import { add3, glide, handheld, hit, ring, spring01, talk } from "../kit/motion";
import { lineAt } from "../kit/v2";
import { ASKS, BACK, DUR, END, FIRE, GO, LAND, MUCH, NEVER, OPEN, PEAS, PLEAD, POINT, REP, REPN, SCARF, SLAM, SQ, VO, WAVE, WORSE, WRAP, sizeAt } from "./timeline";
import { Cubes, DOOR_X, Drips, FZ, Freezer, Garden, KZ, Kitchen, Mug, Peas, Puddle, Snowman, Steam, Stool, faceY, parts, waterM } from "./world";

const P = 0.92;
const near = (c: Cam): Cam => ({ ...c, near: 0.05, far: 200 });
const L = (id: string) => lineAt(VO, id);
/** body space (Pip's grip targets) -> world, for a Pip standing at `at`, facing the camera */
const onBody = (at: V3, p: V3, sc = P): V3 => [at[0] + sc * S * p[0], at[1] + sc * (BODY_Y + S * p[1]), at[2] + sc * S * p[2]];
/** he never stops pointing: the twig jabs at the freezer, which from the front looks exactly like a wave */
const jab = (t: number) => 0.14 * Math.sin(t * 11);
const Tear: React.FC<{ t: number; seed: number }> = ({ t, seed }) => <>{[-1, 1].map((s) => { const u = (t * 0.75 + hash(seed + s)) % 1, y = 0.0 - 0.34 * u * u - 0.05 * u; const x = s * (0.2 + 0.03 * u); return <mesh key={s} geometry={BALL} material={waterM} position={[x, y, Math.sqrt(Math.max(0.01, 1 - (x / 0.5) ** 2 - (y / 0.46) ** 2)) * 0.49]} scale={[0.026, 0.04 * Math.min(1, u * 6), 0.02]} />; })}</>;

type Shot = { c: Cam; shake: V3; body: React.ReactNode; expo?: number; fz: V3; tip: V3 };
const G_FZ: V3 = [DOOR_X - 0.02, 1.64, -2.85];
const K_FZ: V3 = [KZ[0], 1.58, KZ[2] + 0.45];

/** where the end of his pointing twig is, for the arrows in the replay */
const tipOf = (at: V3, s: number, up: number): V3 => { const p = parts(s), l = 0.46 * s ** 0.62 * 1.5; return [at[0] - p.m * 0.82 - l * Math.cos(up), at[1] + p.b * 1.62 + p.m * 0.82 + l * Math.sin(up), at[2] - 0.05]; };

const shot = (t: number): Shot => {
  const s = sizeAt(t);
  if (t < SCARF) {
    const k = glide(t, 0, SCARF);
    const pull = smooth(win(t, SQ[2] + 0.3, SQ[2] + 0.55));
    const squeeze = SQ.reduce((a, q) => a + bump(t, q - 0.14, q + 0.3, 0.14, 0.2), 0) + (t < 0.2 ? 0.5 * (1 - t / 0.2) : 0);
    const sq = 1 - 0.13 * squeeze;
    const at: V3 = [0.38, 0, -0.12];
    const q = parts(s);
    const last = Math.max(-9, ...SQ.filter((x) => t >= x));
    return {
      c: near(kcam(lerpV([0.18, 1.25, 3.5], [-0.06, 1.12, 3.05], k), [lerp(-0.02, 0.0, k), lerp(0.98, 0.84, k), 0], 50)), shake: add3(handheld(t, 0.012), [0, 0.014 * ring(t - last, 7, 7), 0]), fz: G_FZ, tip: tipOf(at, s, 0.62 + jab(t)),
      body: (
        <Garden t={t}>
          <Snowman t={t} at={at} spin={-0.24} p={{ s, squash: sq, armL: [lerp(0.62, 1.0, win(t, SQ[1], SQ[2])) + jab(t), 0.35], armR: [0.25 + 0.2 * squeeze, 0.2], look: [-0.8, 0.2], worry: clamp01(0.35 + 0.6 * squeeze + 0.4 * pull), smile: -0.6, open: 0.9 * squeeze, wet: 0.25 + 0.3 * win(t, 0, SCARF), tilt: 0.05 * squeeze }} />
          <Actor t={t} a={{ who: "pip", at: [lerp(-0.2, -0.42, pull), 0, 0.14], spin: lerp(0.78, 0.6, pull), scale: P, blinks: false, pose: { blink: pull > 0.3 ? 0 : 0.96 * clamp01(squeeze + 0.55), mouth: pull > 0.5 ? 0.55 : 0.5, fear: pull, lookX: 0.5, lookY: lerp(0.2, -0.3, pull), tilt: 0.08 * (1 - pull), squash: 1 + 0.03 * squeeze, handL: [lerp(0.02, -0.4, pull), lerp(0.02, -0.1, pull), lerp(0.86 - 0.1 * squeeze, 0.45, pull), 1], handR: [lerp(0.52 - 0.12 * squeeze, 0.45, pull), lerp(0.12, 0.0, pull), lerp(0.62, 0.45, pull), 1] } }} />
          <Puddle at={[at[0], 0.075, at[2] + 0.12]} r={0.62 * smooth(win(t, SQ[0], SCARF)) + 0.1} />
          <Drips t={t} at={at} w={q.b * 1.02} h={1.45 * s} n={12} floor={0.08} rate={2} size={0.022} />
          {SQ.map((q0, i) => <Chunks key={i} a={t - q0 - 0.05} at={[at[0], 0.95 * s, at[2] + 0.2]} n={20} v={1.3} up={1.7} g={7} size={0.03} color="#dff0ff" seed={i * 40} floor={0.08} />)}
        </Garden>
      ),
    };
  }
  if (t < FIRE) {
    const k = glide(t, SCARF, FIRE);
    const w = smooth(win(t, WRAP - 0.05, WRAP + 0.75));
    const a = t - WORSE;
    const at: V3 = [0.36, 0, 0.0];
    const q = parts(s);
    const done = smooth(win(t, WRAP + 0.75, WRAP + 1.0));
    const ang = w * 6.2832; // his hands travel round the neck with the scarf
    const mug = smooth(win(t, WRAP + 0.95, WRAP + 1.35)) * (1 - 0.5 * smooth(win(a, 0.1, 0.3)));
    const mb: V3 = [lerp(0.6, 0.5, mug), lerp(-0.3, 0.1, mug), lerp(0.3, 0.98, mug)];
    const cs = Math.cos(0.62), sn = Math.sin(0.62), kk = P * S;
    const mw: V3 = [-0.46 + kk * (mb[0] * cs + mb[2] * sn) + 0.1, P * BODY_Y + kk * mb[1] + 0.03, 0.12 + kk * (-mb[0] * sn + mb[2] * cs)];
    const nk = q.b * 1.62 + q.m * 1.3;
    const ny = (nk / P - BODY_Y) / S;
    return {
      c: near(kcam(lerpV([-0.06, 1.14, 3.75], [0.1, 1.02, 3.2], k), [lerp(-0.02, 0.0, k), lerp(0.9, 0.78, k), 0], 50)), shake: add3(handheld(t, 0.012), [0, 0.03 * ring(a, 7, 6), 0]), fz: G_FZ, tip: tipOf(at, s, 1.02 + jab(t)),
      body: (
        <Garden t={t}>
          <Snowman t={t} at={at} spin={-0.2} p={{ s, scarf: w, squash: 1 - 0.16 * bump(t, WORSE - 0.03, WORSE + 0.3, 0.1, 0.25) + 0.05 * ring(a, 4, 5), armL: [1.02 + jab(t) * 1.3, 0.25], armR: [0.1, 0.1], look: a > 0 ? [-0.5, -0.5] : [-0.9, 0.1], worry: a > 0 ? 1 : 0.7, smile: -0.8, open: 0.8 * hit(a, 0.7), wet: 0.5 + 0.2 * smooth(win(t, WORSE, FIRE)), blink: bump(t, SCARF + 0.6, SCARF + 0.76, 0.06, 0.06) }} />
          <Actor t={t} a={{ who: "pip", at: [-0.46, 0, 0.12], spin: 0.62, scale: P, blinks: false, pose: { mouth: a > 0.1 ? 0.6 : 0.6, fear: smooth(win(a, 0.08, 0.2)), blink: bump(t, WRAP + 0.9, WRAP + 1.02, 0.05, 0.05), lookX: 0.6, lookY: -0.25, squash: 1 + 0.04 * Math.sin(ang * 2) * (1 - done), handL: [lerp(0.2 - 0.3 * Math.cos(ang), -0.6, done), lerp(Math.min(ny, 0.1) + 0.1, -0.28, done), lerp(0.78, 0.2, done), 1], handR: [lerp(0.42 + 0.24 * Math.cos(ang), mb[0], done), lerp(Math.min(ny, 0.1) + 0.05, mb[1], done), lerp(0.72, mb[2], done), 1] } }} />
          <Puddle at={[at[0], 0.075, at[2] + 0.12]} r={0.7 + 0.25 * smooth(win(t, WORSE, FIRE))} />
          <Drips t={t} at={at} w={q.b * 1.04} h={1.45 * s} n={16} floor={0.08} rate={2.4} size={0.022} />
          {done > 0.4 && <Mug t={t} at={mw} tilt={0.5 * mug * (1 - smooth(win(a, 0, 0.2)))} />}
          <Steam t={t} at={[at[0], nk, 0.1]} k={smooth(win(t, WRAP + 0.7, WRAP + 1.2)) * 0.9} />
          <Chunks a={a} at={[at[0], 0.5, 0.2]} n={34} v={1.5} up={1.6} g={7} size={0.032} color="#dff0ff" seed={9} floor={0.08} />
        </Garden>
      ),
    };
  }
  if (t < WAVE) {
    const k = glide(t, FIRE, WAVE);
    const a = t - MUCH;
    const at: V3 = [0.42, 0.42, 0.02];
    const pat = Math.sin(t * 13) * (1 - smooth(win(t, MUCH, MUCH + 0.1)));
    return {
      c: near(kcam(lerpV([0.06, 1.28, 4.25], [-0.04, 1.18, 3.7], k), [lerp(-0.03, -0.05, k), lerp(0.98, 0.88, k), 0], 50)), shake: add3(handheld(t, 0.012), [0, 0.03 * ring(a, 7, 6), 0]), fz: K_FZ, tip: tipOf(at, s, 0.62 + jab(t)), expo: 0.92,
      body: (
        <Kitchen t={t}>
          <Stool at={[at[0], 0, at[2]]} />
          <Snowman t={t} at={at} spin={-0.1} p={{ s, scarf: 1, squash: 1 - 0.2 * bump(t, MUCH - 0.03, MUCH + 0.25, 0.08, 0.2) + 0.05 * ring(a, 4, 5), armL: [0.62 + jab(t) * 1.5, 0.3], armR: [-0.1, 0.1], look: [-0.9, 0.1], worry: 1, smile: -0.9, open: a > 0 ? 0.9 * hit(a, 0.9) : 0.25 + 0.2 * Math.sin(t * 11), wet: 0.75 }} />
          <Actor t={t} a={{ who: "pip", at: [-0.42, 0, 0.12], spin: lerp(0.35, 0.65, smooth(win(t, MUCH, MUCH + 0.2))), scale: P, blinks: false, pose: { mouth: 0.75, fear: smooth(win(a, 0.1, 0.22)), lookX: a > 0 ? 0.7 : 0.1, lookY: a > 0 ? -0.2 : 0.1, blink: bump(t, FIRE + 0.7, FIRE + 0.84, 0.05, 0.05), squash: 1 + 0.02 * pat, handR: [0.72, lerp(0.12, 0.2, smooth(win(a, 0, 0.2))) + 0.07 * pat, 0.45, 1], handL: [-0.55, lerp(-0.2, 0.15, smooth(win(a, 0, 0.2))), 0.35, 0.9] } }} />
          <Puddle at={[at[0], 0.425, at[2] + 0.02]} r={0.26} /><Puddle at={[at[0], 0.02, at[2] + 0.18]} r={0.25 + 0.42 * smooth(win(t, FIRE, WAVE))} />
          <Drips t={t} at={[at[0], 0.42, at[2]]} w={0.25} h={0.1} n={12} floor={0.03} rate={2.2} size={0.022} />
          <Drips t={t} at={at} w={parts(s).b * 1.05} h={1.4 * s} n={9} floor={0.43} rate={2.6} size={0.019} />
          <Steam t={t} at={[at[0], at[1] + faceY(s), 0]} k={0.8} />
          <Chunks a={a} at={[at[0], 0.8, 0.2]} n={34} v={1.6} up={1.6} g={7} size={0.03} color="#dff0ff" seed={19} floor={0.03} />
        </Kitchen>
      ),
    };
  }
  if (t < PLEAD) {
    // he waves. he waves back.
    const k = glide(t, WAVE, PLEAD);
    const at: V3 = [0.36, 0.42, 0.28];
    const wb = smooth(win(t, BACK, BACK + 0.25));
    return {
      c: near(kcam(lerpV([0.1, 1.08, 3.3], [-0.04, 1.02, 2.85], k), [lerp(-0.03, -0.06, k), lerp(0.9, 0.86, k), 0], 50)), shake: handheld(t, 0.01), fz: K_FZ, tip: tipOf(at, s, 0.72 + 2.4 * jab(t)), expo: 0.92,
      body: (
        <Kitchen t={t}>
          <Stool at={[at[0], 0, at[2]]} />
          <Snowman t={t} at={at} spin={-0.1} p={{ s, scarf: 0, armL: [0.72 + jab(t) * 2.4, 0.2], armR: [-0.3, 0], look: [-0.9, 0.3], worry: 1, smile: -0.9, open: 0.35 + 0.35 * Math.abs(Math.sin(t * 7)), squash: 1 + 0.035 * Math.sin(t * 22), wet: 0.85, blink: bump(t, WAVE + 1.1, WAVE + 1.25, 0.05, 0.05) }} />
          <Actor t={t} a={{ who: "pip", at: [-0.4, 0, 0.12], spin: lerp(0.55, 0.42, wb), scale: P, blinks: false, pose: { mouth: lerp(0.2, 0.55, wb), fear: lerp(0.45, 0, wb), lookX: 0.6, lookY: -0.35, wave: wb, wavePhase: t * 14, tilt: 0.05 * Math.sin(t * 7) * wb, handL: [-0.4, -0.25, 0.4, 0.8], blink: bump(t, BACK + 0.9, BACK + 1.05, 0.05, 0.05) } }} />
          <Puddle at={[at[0], 0.425, at[2]]} r={0.27} /><Puddle at={[at[0], 0.02, at[2] + 0.18]} r={0.7} />
          <Drips t={t} at={[at[0], 0.42, at[2]]} w={0.25} h={0.1} n={12} floor={0.03} rate={2.2} size={0.02} />
          <Drips t={t} at={at} w={parts(s).b * 1.1} h={1.4 * s} n={7} floor={0.43} rate={2.8} size={0.015} />
        </Kitchen>
      ),
    };
  }
  if (t < POINT + 0) {
    // a handful of snow with two eyes (the replays cut in over this)
    const k = glide(t, PLEAD, POINT);
    const pip: V3 = [0.2, 0, 0.1];
    const hold = onBody(pip, [0, -0.3, 0.62]);
    const at: V3 = [hold[0], hold[1] + 0.0, hold[2]];
    const huh = smooth(win(t, NEVER + 0.05, NEVER + 0.25));
    return {
      c: near(kcam(lerpV([0.12, 1.02, 2.6], [0.06, 0.96, 2.05], k), [lerp(-0.02, 0.04, k), lerp(0.84, 0.76, k), 0], 48)), shake: handheld(t, 0.007), fz: K_FZ, tip: tipOf(at, s, 0.6), expo: 0.8,
      body: (
        <Kitchen t={t} dim={0.72} glow={0.12} fire={false}>
          <Actor t={t} a={{ who: "pip", at: pip, spin: 0, scale: P, blinks: false, face: <Tear t={t} seed={3} />, pose: { mouth: Math.max(0.1, 0.8 * talk(t, L("plead"))), fear: lerp(0.62, 0.9, huh), lookX: 0, lookY: lerp(-0.95, -0.6, huh), pitch: 0.1, tilt: 0.05 * Math.sin(t * 1.3), blink: Math.max(0.16, bump(t, PLEAD + 1.0, PLEAD + 1.2, 0.07, 0.07)), squash: 1 + 0.018 * Math.sin(t * 9), handL: [-0.12, -0.36, 0.6, 1], handR: [0.12, -0.36, 0.6, 1] } }} />
          <Snowman t={t} at={at} spin={0} k={1.25} p={{ s, armL: [0.75 + jab(t) * 0.8, 0.5], armR: [-0.5, 0], look: [-0.8, 0.6], worry: 1, smile: -0.7, wet: 1, blink: bump(t, PLEAD + 0.5, PLEAD + 0.75, 0.08, 0.1), squash: 0.95 + 0.03 * Math.sin(t * 5) }} />
          <Drips t={t} at={[at[0], at[1], at[2]]} w={0.08} h={0.06} n={7} floor={0.02} rate={1.6} size={0.015} />
        </Kitchen>
      ),
    };
  }
  if (t < GO) {
    // over his shoulder: it was right there
    const k = smooth(win(t, POINT + 0.1, LAND + 0.22));
    const a = t - LAND;
    const pip: V3 = [0.3, 0, 0.5];
    const turn = spring01(t - POINT - 0.05, 1.7, 0.75);
    const hold = onBody([pip[0], 0, pip[2]], [0, -0.3, 0.62]);
    return {
      c: near(kcam(lerpV([0.34, 1.02, 2.75], [-0.34, 1.4, 1.95], k), lerpV([0.22, 0.86, 0.4], [-0.74, 1.42, -1.1], k), lerp(48, 44, k))), shake: add3(handheld(t, 0.008), [0, 0.02 * ring(a, 6, 6), 0]), fz: K_FZ, tip: [0, 0, 0], expo: lerp(0.8, 0.9, k),
      body: (
        <Kitchen t={t} dim={lerp(0.72, 0.85, k)} glow={0.1 + 0.36 * smooth(win(t, LAND - 0.1, LAND + 0.15)) * (0.85 + 0.15 * Math.sin(t * 9))} fire={false}>
          <Actor t={t} a={{ who: "pip", at: pip, spin: -2.35 * turn, scale: P, blinks: false, pose: { mouth: 0.6, fear: 0.9, lookX: -0.9, lookY: 0.3, squash: 1 + 0.05 * ring(a, 5, 5), handL: [-0.12, -0.36, 0.6, 1], handR: [0.12, -0.36, 0.6, 1] } }} />
          {turn < 0.5 && <Snowman t={t} at={[hold[0] - 0.5 * turn, hold[1], hold[2] - 0.25 * turn]} spin={-2.2 * turn} k={1.25} p={{ s, armL: [0.75 + jab(t), 0.5], armR: [-0.5, 0], look: [-0.8, 0.6], worry: 1, smile: -0.7, wet: 1 }} />}
        </Kitchen>
      ),
    };
  }
  if (t < PEAS) {
    // go go go
    const run = win(t, GO, OPEN + 0.12);
    const x = lerp(1.05, 0.12, smooth(run * 0.98));
    const a = t - SLAM;
    const reach = smooth(win(t, OPEN + 0.1, OPEN + 0.36)) * (1 - smooth(win(t, SLAM - 0.32, SLAM - 0.1)));
    const push = smooth(win(t, SLAM - 0.22, SLAM - 0.02));
    const open = 1.9 * spring01(t - OPEN, 2.6, 0.7) * (1 - smooth(win(t, SLAM - 0.16, SLAM)) ** 1.5);
    const flop = smooth(win(a, 0.12, 0.45));
    const running = clamp01(1 - win(t, OPEN - 0.05, OPEN + 0.15));
    const pip: V3 = [lerp(x, -0.62, 0), 0, lerp(0.2, -0.1, smooth(run))];
    const spin = lerp(lerp(-1.35, -2.25, smooth(win(t, OPEN - 0.1, OPEN + 0.2))), -0.5, flop);
    const inside = t > SLAM - 0.42;
    const lift = 0.34 * reach;
    const yaw = spin;
    const fwd: V3 = [Math.sin(yaw), 0, Math.cos(yaw)];
    const r = P * S * lerp(0.62, 0.95, reach);
    const h: V3 = inside ? [KZ[0] + 0.05, FZ.floor + 0.02, KZ[2] + 0.12] : [pip[0] + fwd[0] * r, P * (BODY_Y + S * lerp(-0.3, 0.35, reach)) + lift, pip[2] + fwd[2] * r];
    const k = glide(t, GO, PEAS);
    return {
      c: near(kcam(lerpV([0.55, 1.2, 3.7], [-0.3, 1.2, 2.95], smooth(k * 0.9)), lerpV([0.35, 0.98, 0], [-0.38, 1.0, -0.4], smooth(win(t, GO, OPEN + 0.2))), 50)), shake: add3(handheld(t, 0.016, 0.5 * running), [0, 0.05 * ring(a, 7, 6), 0]), fz: K_FZ, tip: [0, 0, 0], expo: 0.92,
      body: (
        <Kitchen t={t} open={open} glow={0.25} dim={0.95}>
          <Actor t={t} a={{ who: "pip", at: pip, spin, lift, scale: P, blinks: false, pose: { run: running, stride: t * 21, mouth: a > 0.1 ? 0.5 + 0.3 * Math.sin(t * 16) : 0.9, fear: a > 0.15 ? 0 : 1, lookX: a > 0 ? 0 : -0.3, lookY: 0.2, blink: a > 0.25 ? 0.4 : 0, squash: (1 + 0.06 * ring(a, 5, 5)) * (a > 0.1 ? 1 + 0.035 * Math.sin(t * 16) : 1), pitch: 0.12 * running, handL: a > 0.1 ? [-0.55, 0.1, 0.3, 0.9] : [-0.13, lerp(lerp(-0.36, 0.42, reach), 0.35, push), lerp(0.6, 0.92, Math.max(reach, push)), 1], handR: a > 0.1 ? [0.55, -0.1, 0.35, 0.9] : [0.13, lerp(lerp(-0.36, 0.42, reach), 0.35, push), lerp(0.6, 0.92, Math.max(reach, push)), 1] } }} />
          {open > 0.05 || !inside ? <Snowman t={t} at={h} spin={inside ? 0.4 : spin * 0.35} k={1.25} p={{ s, armL: [1.1 + jab(t), 0], armR: [1.0 - jab(t), 0], look: [-0.6, 0.6], worry: 0.8, smile: inside ? 1 : -0.6, open: 0.6, wet: 1 }} /> : null}
          <Chunks a={a} at={[KZ[0], 1.5, KZ[2] + 0.5]} n={30} v={1.6} up={0.9} g={2.4} size={0.022} color="#ffffff" seed={5} dir={[0, 0, 0.9]} />
        </Kitchen>
      ),
    };
  }
  // tiny, frozen solid, and very well looked after
  const k = glide(t, PEAS, DUR, 0.2);
  const a = t - PEAS;
  const e = smooth(win(t, END - 0.05, END + 0.5));
  const hug = smooth(win(t, ASKS + 0.35, DUR - 0.12));
  const open = 2.05 * spring01(a + 0.12, 2.2, 0.8);
  const pop = spring01(a - 0.05, 2.6, 0.5);
  const fz: V3 = [0.14, 0, 0];
  const at: V3 = [fz[0] + 0.02, FZ.floor + 0.02, 0.2 + 0.08 * hug];
  const wv = (1 - e) * 1;
  const c = near(kcam(lerpV([0.12, 1.66, 1.6], [-0.1, 1.6, 2.0], smooth(k * 0.5 + 0.5 * e)), lerpV([0.1, 1.47, 0], [-0.13, 1.4, 0.1], e), 48));
  const px = lerp(-1.25, lerp(-0.52, -0.5, hug), spring01(t - END + 0.1, 1.9, 0.75));
  return {
    c, shake: handheld(t, 0.006), fz: fz, tip: [0, 0, 0], expo: 0.86,
    body: (
      <Kitchen t={t} fire={false} freezer={false} dim={0.9}>
        <Freezer at={fz} open={open}>
          <Peas at={[0.23, FZ.floor + 0.02, -0.02]} spin={-0.22} s={1.12} /><Cubes at={[-0.24, FZ.floor + 0.02, 0.05]} />
        </Freezer>
        <Snowman t={t} at={at} spin={lerp(0, -0.42, e)} p={{ s: sizeAt(t), tilt: 0.16 * hug, squash: (0.75 + 0.25 * pop) * (1 + 0.025 * Math.sin(t * 9)) * (1 - 0.08 * hug), armL: [lerp(0.2, 0.35, e) + 0.1 * Math.sin(t * 8) * (1 - hug), lerp(0, -0.75, e)], armR: [lerp(0.95 + 0.45 * Math.sin(t * 15) * wv, 0.35, e), lerp(0, -0.55, e)], finger: 0, look: [lerp(0, -0.9, e), 0.3], worry: 0.35 * e, smile: 1.3, wet: 0, blink: Math.max(bump(t, PEAS + 0.85, PEAS + 1.0, 0.05, 0.05), hug > 0.75 ? 1 : 0) }} />
        {t > END - 0.15 && <Stool at={[-0.52, 0, 0.6]} h={0.72} />}
        {t > END - 0.15 && <Actor t={t} a={{ who: "pip", at: [px, 0.72, 0.62], spin: lerp(1.05, 0.95, hug), scale: P, blinks: false, pose: { mouth: 0.6, blink: hug > 0.6 ? smooth(win(hug, 0.6, 0.85)) * 0.96 : 0, lookX: 0.5, lookY: 0.1, tilt: 0.06 * hug, handL: [lerp(-0.4, -0.02, hug), lerp(-0.1, 0.0, hug), lerp(0.5, 0.86, hug), 1], handR: [lerp(0.55, 0.42, hug), lerp(-0.05, 0.02, hug), lerp(0.4, 0.72, hug), 1] } }} />}
        <Glow at={[fz[0], 1.6, 0.0]} s={1.3} color="#a8e8ff" k={0.12} />
        <Steam t={t} at={[fz[0], 1.28, 0.42]} k={0.55} n={9} />
      </Kitchen>
    ),
  };
};

/** the three replays: earlier moments again, pushed in towards what he was pointing at */
export const replay = (t: number) => {
  if (t < REP || t >= POINT) return null;
  const i = Math.min(2, Math.floor((t - REP) / REPN));
  const a = t - REP - i * REPN;
  return { i, a, src: [0.14, WRAP + 1.05, WAVE + 0.3][i] + a * 0.55 };
};
export const viewAt = (t: number) => {
  const r = replay(t);
  if (!r) return shot(t);
  const q = shot(r.src);
  const k = smooth(r.a / REPN);
  const m: V3 = [lerp(q.tip[0], q.fz[0], 0.5) - (r.i === 2 ? 0.2 : 0), lerp(q.tip[1], q.fz[1], 0.45), lerp(q.tip[2], q.fz[2], 0.25)];
  return { ...q, c: { ...q.c, pos: lerpV(q.c.pos, [q.c.pos[0] * 0.5 + m[0] * 0.5, m[1], q.c.pos[2]], 0.5), look: lerpV(q.c.look, m, 0.66), fov: lerp(43, 39, k) }, shake: [0, 0, 0] as V3 };
};
export const HugScene: React.FC<{ t: number }> = ({ t }) => {
  const v = viewAt(t);
  return (
    <>
      <Exposure value={v.expo ?? 0.82} />
      <CameraRig c={v.c} shake={v.shake} />
      {v.body}
    </>
  );
};
