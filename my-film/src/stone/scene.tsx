import * as THREE from "three";
import { CameraRig, Cam, Exposure } from "../core/rig";
import { V3, bump, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { Look } from "../kit/look";
import { add3, glide, handheld, hit, ring, spring01 } from "../kit/motion";
import { BALL } from "../kit/room";
import { Bod, Fruit, into } from "../float/people";
import { AGAIN, BONG, CAKE, CRACK, DING, DUCKS, DUR, GO, GOT, HUG, JUMP, KNOCK, LAST, LOOP, PIGEON, PUSH, QUIT, ROPE, SEE, SEE2, SNAP, TICK, TON, TOWN, UNDER, WIDE, Y1, Y3, Y5 } from "./timeline";
import { Petrify, setWaves } from "./petrify";
import { DUCK_BACK, Duck, Folk, Lemon, Muffin, Pigeon, PipBeard } from "./cast";
import { Bell, Chips, Dust, Shadow, Shock, Square, ropeEnd } from "./world";

const PK = 0.9, PY = 0.735;
const k01 = (t: number, a: number, b: number) => smooth(win(t, a, b));
const mix = lerpV;
type Shot = { c: Cam; shake?: V3; expo: number; bloom?: number; body: React.ReactNode };
const near = (c: Cam): Cam => ({ ...c, near: 0.05, far: 160 });
const H = (b: Bod, p: V3, w = 1): [number, number, number, number] => { const q = into(p, b); return [q[0], q[1], q[2], w]; };
const pip = (x: number, y: number, z: number, o: Partial<Bod> = {}): Bod => ({ c: [x, y, z], k: PK, ...o });
const wetM = new THREE.MeshPhysicalMaterial({ color: "#dff3ff", roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.8, emissive: "#9fd8ff", emissiveIntensity: 0.3 });
const Tears: React.FC<{ k: number }> = ({ k }) => k <= 0.02 ? null : <>{[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={wetM} position={[s * 0.155, 0.022, 0.478]} scale={[0.075 * k, 0.022 * k, 0.022]} />)}</>;
/** the framing of the first picture and of the last one */
const FRAME0 = kcam([0.1, 1.0, 6.35], [0.12, 0.7, 3.25], 46);
const LEM: V3 = [0.46, 0, 3.1];
const ALL = 400;

/** both waves, as a pure function of time */
const waves = (t: number) => {
  const O: V3 = [0, 0.4, 0], B: V3 = [0, 0, -16], none = { at: B, r: 0 };
  if (t < DING) return setWaves({ at: O, r: 0 }, none, 0);
  if (t < BONG) { const u = clamp01((t - DING) / 0.9), hum = 3.4 * (bump(t, UNDER + 0.92, UNDER + 1.24, 0.12, 0.14) + bump(t, UNDER + 1.42, UNDER + 1.8, 0.12, 0.16)); return setWaves({ at: O, r: u < 1 ? 5.6 * Math.sin(Math.min(1, u * 1.03) * Math.PI) ** 0.55 : hum }, none, 0.8); }
  if (t < AGAIN) { const a = t - BONG; return setWaves({ at: O, r: a > 1.5 ? ALL : 0.8 + 46 * (a / 1.45) ** 2.3 }, none, a > 1.5 ? 0 : 1); }
  if (t < JUMP) return setWaves({ at: O, r: ALL }, { at: B, r: t < AGAIN + 0.12 ? 0 : 2 + 13.2 * win(t, AGAIN + 0.12, AGAIN + 1.16) + 6 * k01(t, AGAIN + 1.16, GOT - 0.2) + (t > GOT ? 60 : 0) }, 0.5);
  if (t < LOOP) { const a = t - JUMP; return setWaves({ at: O, r: a > 0.7 ? ALL : 2 + 60 * (a / 0.7) ** 1.6 }, none, a > 0.7 ? 0 : 0.7); }
  return setWaves({ at: O, r: ALL }, { at: B, r: t < LOOP + 0.3 ? 0 : 6 + 16 * k01(t, LOOP + 0.3, DUR - 0.12) }, 0.5);
};

const shot = (t: number): Shot => {
  waves(t);
  /* 1. knock knock */
  if (t < TOWN) {
    const kn = [0, 1, 2].reduce((s, i) => s + hit(t - KNOCK - i * 0.2, 0.12), 0), rch = k01(t, 0.02, 0.24) * (1 - k01(t, 0.98, 1.14)), us = k01(t, 1.0, 1.16), p = glide(t, 0, TOWN, 0.35);
    const b = pip(-0.33, PY + 0.012 * Math.sin(t * 5), 3.38, { ry: lerp(0.62, 0.1, us), rz: -0.05 + 0.03 * kn });
    return {
      c: near(kcam(mix(FRAME0.pos, [0.05, 1.0, 5.95], p), mix(FRAME0.look, [0.08, 0.72, 3.25], p), 46)), shake: add3(handheld(t, 0.008, 0.15), [0, 0.006 * kn, 0]), expo: 1.05,
      body: (
        <Square t={t} season="summer" moss={0.05}>
          <Bell t={t} /><Folk t={t} moss={0.05} which={["baker", "post", "gran", "chef"]} />
          <Lemon t={t} at={LEM} ry={-0.32} moss={0.05} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: lerp(0.32, 0.14, us), fear: lerp(0.35, 0.95, us), lookX: lerp(0.85, 0, us), lookY: lerp(0.25, 0, us), blink: bump(t, 0.9, 1.04, 0.05, 0.05), handR: H(b, mix([0.02, 0.5, 3.75], [0.25 + 0.05 * kn, 1.02, 3.52 - 0.02 * kn], rch)), handL: [-0.5, -0.28, 0.3, 1], squash: 1 + 0.02 * kn }} />
          {[0, 1, 2].map((i) => <Chips key={i} a={t - KNOCK - i * 0.2} at={[0.3, 1.02, 3.42]} n={5} up={0.5} />)}
        </Square>
      ),
    };
  }
  /* 2. the whole square. Even the pigeons */
  if (t < ROPE) {
    const a = t - TOWN, im = t - PIGEON - 0.3, T = 0.3, py = im < 0 ? lerp(4.6, 0.12, clamp01(1 + im / T) ** 2) : 0.1 + 0.05 * Math.abs(ring(im, 5, 7)), sp = a * 5.2;
    const b = pip(-0.42, PY + 0.38 * Math.max(0, Math.sin(clamp01(im / 0.36) * 3.1416)), 3.2, { ry: im < 0 ? Math.sin(sp) * 1.0 : -0.5 });
    return {
      c: near(kcam(mix([0.2, 1.5, 7.6], [0.05, 1.75, 9.0], glide(t, TOWN, ROPE, 0.3)), [0, 1.18, 0], 54)), shake: add3(handheld(t, 0.01, 0.2), [0, 0.07 * ring(im, 9, 7), 0]), expo: 1.05,
      body: (
        <Square t={t} season="summer" moss={0.05}>
          <Bell t={t} /><Folk t={t} moss={0.05} /><Lemon t={t} at={LEM} ry={-0.32} moss={0.05} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: im > -0.05 ? 0.95 : 0.4, fear: 1, lookX: im < 0 ? 0.7 * Math.sin(sp + 0.6) : -0.7, lookY: im < 0 ? 0.2 : -0.5, armsUp: im > 0 ? 0.6 : 0, squash: 1 + 0.08 * ring(im, 4, 5) }} />
          <Pigeon t={t} at={[-1.1, py, 4.1]} rot={[0.15, 0.7, im < 0 ? 0.2 : 0.35 + 0.1 * ring(im, 4, 6)]} stone={1} />
          <Dust a={im} at={[-1.1, 0.05, 4.1]} s={0.6} color="#c9c4bb" /><Chips a={im} at={[-1.1, 0.1, 4.1]} n={12} />
        </Square>
      ),
    };
  }
  /* 3. so he rang the big bell */
  if (t < DING) {
    const a = t - ROPE, g = k01(a, 0.0, 0.2), w = a * 7.2, pull = clamp01(0.5 - 0.5 * Math.cos(Math.max(0, a - 0.2) * 7.2)), sw = 0.5 * Math.sin(Math.max(0, a - 0.34) * 5.2) * k01(a, 0.34, 1.1), e = ropeEnd(pull);
    const b = pip(e[0] + 0.05 * Math.sin(w), lerp(PY, e[1] - 0.6, g), e[2] + 0.12, { ry: -0.35, rz: 0.12 * Math.sin(w) * g, rx: -0.12 * g });
    return {
      c: near(kcam(mix([1.9, 1.25, 4.5], [1.55, 1.15, 4.0], glide(t, ROPE, DING, 0.4)), [0.66, 1.25, 0], 62)), shake: handheld(t, 0.012, 0.2), expo: 1.05,
      body: (
        <Square t={t} season="summer" moss={0.05}>
          <Bell t={t} swing={sw} pull={pull} /><Folk t={t} moss={0.05} which={["baker", "post", "gran", "chef", "cop"]} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: 0.25 + 0.6 * pull, fear: 0.15, blink: 0.75 * pull, lookY: 0.7, lookX: -0.2, handL: H(b, add3(e, [-0.03, 0.12, 0])), handR: H(b, add3(e, [0.03, -0.04, 0])), tuck: 0.7 * g * (1 - pull), squash: 1 - 0.08 * pull }} />
        </Square>
      ),
    };
  }
  /* 4. for a blink, she is back */
  if (t < CRACK) {
    const a = t - DING, live = a > 0.2 && a < 0.72, back = k01(a, 0.74, 0.84);
    return {
      c: near(kcam(mix([0.35, 0.95, 6.9], [0.3, 0.95, 6.55], glide(t, DING, CRACK, 0.4)), [0.16, 1.42, 1.5], 54)), shake: add3(handheld(t, 0.008, 0.1), [0.025 * hit(a, 0.5) * Math.sin(t * 90), 0.02 * hit(a, 0.4) * Math.sin(t * 70), 0]), expo: 1.05,
      body: (
        <Square t={t} season="summer" moss={0.05}>
          <Bell t={t} swing={0.42 * Math.cos(a * 5.5)} buzz={hit(a, 0.7)} pull={0.4} /><Folk t={t} moss={0.05} go={live ? a - 0.1 : undefined} />
          <Lemon t={t} at={[0.42, 0, 3.0]} ry={-0.25} moss={0.05} go={live ? a + 0.35 : undefined} />
          <Shock a={a} at={[0, 0.05, 0]} s={0.55} />
          <Fruit t={t} b={pip(-0.5, PY + 0.22 * Math.max(0, Math.sin(clamp01((a - 0.26) / 0.36) * 3.1416)), 2.7, { ry: lerp(0.45, 0.6, back) })} blinks={false} pose={{ mouth: lerp(0.95, 0.25, back), fear: back, lookX: 0.75, lookY: 0.05, armsUp: live ? 0.9 : 0, squash: 1 - 0.05 * back }} />
        </Square>
      ),
    };
  }
  /* 5. crack */
  if (t < UNDER) {
    const a = t - CRACK, jam = clamp01(spring01(a - 0.08, 2.6, 0.42));
    return {
      c: near(kcam([0.55, 0.5, 4.3], [0.28, lerp(2.75, 2.45, jam), 0], 62)), shake: add3(handheld(t, 0.012, 0.2), [0.03 * hit(a - 0.1, 0.3) * Math.sin(t * 77), 0.09 * ring(a - 0.12, 9, 6), 0]), expo: 1.05,
      body: (
        <Square t={t} season="summer" moss={0.05}>
          <Bell t={t} swing={0.1 * ring(a, 2, 2)} jam={a < 0.08 ? 0 : jam} buzz={0.6 * hit(a - 0.1, 0.4)} pull={0.2} />
          <Chips a={a - 0.1} at={[0, 4.7, 0]} n={26} color="#9a6a3c" up={0.4} />
          <Fruit t={t} b={pip(1.0, PY, 0.95, { ry: -0.5, rx: -0.2 })} blinks={false} pose={{ mouth: 0.95, fear: 1, lookY: 0.95, lookX: -0.4, handL: [-0.36, 0.5, 0.3, 1], handR: [0.36, 0.5, 0.3, 1], squash: 1 + 0.08 * ring(a - 0.1, 5, 6) }} />
        </Square>
      ),
    };
  }
  /* 6. if it falls, everyone wakes up */
  if (t < DUCKS) {
    const a = t - UNDER, id = k01(t, UNDER + 0.55, UNDER + 0.75), tug = id * Math.abs(Math.sin((a - 0.6) * 9)), e = ropeEnd(0.45 + 0.3 * tug);
    const b = pip(lerp(0.62, 0.72, id), PY + 0.05 * tug, 1.05, { ry: lerp(-0.25, -0.1, id), rx: -0.1, rz: 0.05 * Math.sin(a * 9) * id });
    return {
      c: near(kcam(mix([0.5, 0.62, 4.0], [0.42, 0.7, 3.45], glide(t, UNDER, DUCKS, 0.4)), [0.34, 1.28, 0], 60)), shake: add3(handheld(t, 0.01, 0.1), [0, 0.008 * tug, 0]), expo: 1.05,
      body: (
        <Square t={t} season="summer" moss={0.05}>
          <Bell t={t} jam={1} swing={0.05 * Math.sin(a * 3.2)} pull={0.45 + 0.3 * tug} fray={0.15} buzz={0.8 * (hit(a - 0.9, 0.3) + hit(a - 1.4, 0.35))} /><Folk t={t} moss={0.05} />
          <Chips a={((a - 0.6) % 0.7)} at={[0.1, 4.4, 0]} n={5} color="#9a6a3c" up={0.1} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: lerp(0.35, 0.85, id), fear: 0.5 * (1 - id), lookY: lerp(0.95, 0.5, id), lookX: lerp(-0.35, 0.05, id), blink: bump(a, 0.45, 0.58, 0.05, 0.05), handL: H(b, add3(id > 0.5 ? e : [0.4, 0.62, 1.4], [-0.03, 0.12, 0])), handR: H(b, add3(id > 0.5 ? e : [0.95, 0.62, 1.4], [0.03, -0.03, 0])), squash: 1 + 0.04 * Math.sin(a * 18) * id }} />
        </Square>
      ),
    };
  }
  /* 7. except the duck. Straight down from the bell, in one picture, then close */
  if (t < TON) {
    const a = t - DUCKS, close = a >= 0.66, see = k01(a, 0.3, 0.46), dn = k01(a, 0.0, 0.3), q = a - 0.66;
    const b = close ? pip(0.6, PY, -0.45, { ry: -0.6, rx: 0.12 }) : pip(0.95, PY + 0.12 * hit(a - 0.34, 0.22), 0.35, { ry: lerp(-0.2, -0.75, see), rx: 0.1 * see });
    return {
      c: near(close ? kcam(mix([0.1, 0.5, 2.15], [0.08, 0.46, 1.85], q / 0.62), [0.12, 0.4, 0], 54) : kcam([0.12, 0.62, 5.0 - 0.3 * a], [0.12, lerp(2.5, 1.42, dn), 0], 60)), shake: handheld(t, 0.007, 0.05), expo: 1.05,
      body: (
        <Square t={t} season="summer" moss={0.05}>
          <Shadow r={1.15} o={0.8} at={[0, 0, 0]} /><Bell t={t} jam={1} swing={0.05 * Math.sin(t * 3.2)} fray={0.25} pull={0.4} /><Folk t={t} moss={0.05} which={["baker", "post", "gran", "chef"]} />
          {!close && <Chips a={a - 0.12} at={[0.3, 4.4, 0.5]} n={7} color="#9a6a3c" up={0.05} />}
          <Duck t={0} at={close ? [-0.12, 0, 0.1] : [0, 0, 0.1]} ry={close ? 0.18 : 0} stone={1} moss={0.05} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: close ? 0.1 : lerp(0.85, 0.3, see), fear: close ? 0.95 : 0.9 * see, lookX: close ? -0.7 : lerp(0, -0.75, see), lookY: close ? -0.8 : lerp(0.5, -0.9, see), handL: close ? [-0.3, -0.1, 0.48, 1] : [-0.4, lerp(0.4, -0.05, see), 0.4, 1], handR: close ? [0.32, -0.1, 0.48, 1] : [0.4, lerp(0.5, -0.05, see), 0.4, 1], blink: close ? bump(q, 0.18, 0.34, 0.05, 0.06) : 0 }} />
        </Square>
      ),
    };
  }
  /* 8. it weighs a ton: lift, kick, slip */
  if (t < PUSH) {
    const a = t - TON, n = a < 0.62 ? 0 : a < 1.18 ? 1 : 2, q = n === 0 ? a : n === 1 ? a - 0.62 : a - 1.18, st = Math.sin(t * 55);
    const D: V3 = [0, 0, 0.1], kick = hit(q - 0.14, 0.12), hop = Math.abs(Math.sin(q * 16)) * (n === 1 && q > 0.2 ? 1 : 0), slide = n === 2 ? clamp01((q - 0.24) / 0.22) : 0;
    const b = n === 0 ? pip(0.02, PY - 0.08 + 0.02 * st, -0.34, { rx: 0.2, rz: 0.03 * st }) : n === 1 ? pip(-0.62 - 0.1 * hop, PY + 0.14 * hop, 0.2, { ry: 1.1 - 0.7 * k01(q, 0.2, 0.34), rz: -0.12 * kick }) : pip(lerp(-0.52, -0.62, slide), lerp(PY, 0.4, slide ** 1.5), lerp(0.05, 0.12, slide), { ry: 0.75, rz: lerp(-0.42, 0.55, slide) });
    return {
      c: near(kcam(mix([-0.75, 0.82, 3.0], [-0.5, 0.76, 2.55], glide(t, TON, PUSH, 0.4)), [-0.14, 0.38, 0], 50)), shake: add3(handheld(t, 0.008, 0.1), [0, 0.03 * ring(q - (n === 2 ? 0.44 : 0.14), 9, 8) * (n ? 1 : 0), 0]), expo: 1.05,
      body: (
        <Square t={t} season="summer" moss={0.05}>
          <Shadow r={1.15} o={0.55} at={[0, 0, 0]} /><Bell t={t} jam={1} swing={0.04 * Math.sin(t * 3.2)} fray={0.2} pull={0.4} /><Folk t={t} moss={0.05} which={["baker", "gran", "chef"]} />
          <Duck t={0} at={D} ry={0.05} stone={1} moss={0.05} />
          <Fruit t={t} b={b} blinks={false} pose={n === 0 ? { mouth: 0.75, blink: 0.85, fear: 0.3, handL: H(b, [-0.2, 0.2, 0.24]), handR: H(b, [0.2, 0.2, 0.24]), squash: 1.06 + 0.03 * st } : n === 1 ? { mouth: q < 0.16 ? 0.3 : 0.95, blink: q > 0.18 ? 0.8 : 0, fear: q > 0.16 ? 0.9 : 0, liftR: q > 0.16 ? 0.9 : kick, lookX: 0.6, lookY: -0.6, handR: q > 0.2 ? [0.3, -0.62, 0.3, 1] : undefined } : { mouth: slide > 0 ? 0.9 : 0.4, blink: slide > 0 ? 0.2 : 0.85, fear: slide > 0 ? 0.9 : 0.2, handR: slide < 0.2 ? H(b, [-0.16, 0.3, 0.1]) : [0.6, 0.35, 0.2, 1], handL: slide < 0.2 ? [-0.5, -0.1, 0.3, 1] : [-0.6, 0.35, 0.2, 1], tuck: 0.8 * slide, squash: 1 - 0.2 * hit(q - 0.46, 0.2) }} />
          {n === 1 && <Chips a={q - 0.14} at={[-0.24, 0.12, 0.15]} n={6} up={0.5} />}
          {n === 2 && <Dust a={q - 0.44} at={[-0.65, 0.05, 0.2]} s={0.5} color="#c9c4bb" />}
        </Square>
      ),
    };
  }
  /** Pip with his shoulder to the duck. z = where the duck is, h = how hard right now */
  const Pushing: React.FC<{ z: number; h: number; beard?: number; snow?: number; blossom?: number; wind?: number; face?: object; x?: number; low?: number }> = ({ z, h, beard = 0, snow = 0, blossom = 0, wind = 0, face = {}, x = 0, low = 1 }) => {
    const lean = low * (0.42 + 0.2 * h), back: V3 = [DUCK_BACK[0], DUCK_BACK[1], DUCK_BACK[2] + z], b = pip(x, PY - 0.07 * low + 0.012 * Math.sin(t * 50) * h, z - 0.68 + 0.05 * h, { rx: lean, rz: 0.04 * Math.sin(t * 41) * h });
    return <Fruit t={t} b={b} blinks={false} pose={{ mouth: 0.45 + 0.4 * h + 0.06 * Math.sin(t * 47) * h, blink: 0.1 + 0.26 * h, fear: 0.2, lookY: 0.15 + 0.6 * (low - 0.3), run: 0.5 * h, stride: t * 24, handL: H(b, add3(back, [-0.16, 0.08, -0.02])), handR: H(b, add3(back, [0.16, 0.08, -0.02])), squash: 1 - 0.05 * h, ...face }} hat={beard > 0 ? <PipBeard t={t} k={beard} snow={snow} blossom={blossom} wind={wind} lean={lean} /> : undefined} />;
  };
  /* 9. so he pushed */
  if (t < TICK - 0.06) {
    const a = t - PUSH, h = k01(a, 0.15, 0.4);
    return {
      c: near(kcam(mix([3.0, 0.85, 3.3], [2.7, 0.8, 3.0], glide(t, PUSH, TICK, 0.4)), [0.0, 1.12, -0.15], 50)), shake: add3(handheld(t, 0.007, 0.05), [0.004 * h * Math.sin(t * 61), 0, 0]), expo: 1.05,
      body: (
        <Square t={t} season="summer" moss={0.05}>
          <Shadow r={1.15} o={0.8} at={[0, 0, 0]} /><Bell t={t} jam={1} swing={0.05 * Math.sin(t * 3.2)} fray={0.2} pull={0.4} /><Folk t={t} moss={0.05} which={["cop", "gran", "dog", "post"]} />
          {h > 0.3 && [0, 1].map((k) => { const u = (a * 2.6 + k * 0.5) % 1; return <Dust key={k} a={u * 0.5} at={[0.1 - 0.2 * k, 0.03, -0.95]} s={0.28} color="#c9c4bb" />; })}
          <Duck t={0} at={[0, 0, 0.1]} ry={0.35} stone={1} moss={0.05} /><Pushing z={0.1} h={h} />
        </Square>
      ),
    };
  }
  if (t < Y1) {
    const a = t - TICK, mv = 0.022 * k01(a, 0, 0.09), peek = clamp01(spring01(a - 0.24, 2.8, 0.55)), joy = k01(a, 0.42, 0.56);
    const b = pip(0.46, lerp(1.5, 0.54, peek), -0.12, { rz: 0.95 + 0.08 * Math.sin(a * 16) * joy, ry: -0.35, k: 0.7 });
    return {
      c: near(kcam(mix([0.34, 0.24, 1.6], [0.3, 0.3, 1.95], glide(t, TICK, Y1, 0.4)), [0.16, 0.24, 0.1], 46)), shake: handheld(t, 0.003, 0.05), expo: 1.05,
      body: (
        <Square t={t} season="summer" moss={0.05} marks={0.02}>
          <Bell t={t} jam={1} fray={0.2} />
          <Duck t={0} at={[-0.08, 0, 0.1 + mv]} ry={0.05} stone={1} moss={0.05} />
          <Dust a={a} at={[-0.08, 0.02, 0.24]} s={0.2} color="#c9c4bb" /><Chips a={a} at={[-0.02, 0.02, 0.3]} n={7} up={0.35} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: lerp(0.35, 0.9, joy), lookX: -0.4, lookY: -0.7, fear: 0, handL: [-0.6, 0.1, 0.3, 1], handR: [0.5, 0.35, 0.3, 1] }} />
        </Square>
      ),
    };
  }
  /* 10. the years. The same picture, only they change */
  if (t < CAKE) {
    const n = t < Y3 ? 0 : t < Y5 ? 1 : 2, q = (t - [Y1, Y3, Y5][n]) * 1.13, z = [0.35, 1.05, 1.75][n] + 0.05 * k01(q, 0.32, 0.5) + 0.03 * k01(q, 0.66, 0.8), h = 0.35 + 0.65 * (bump(q, 0.22, 0.52, 0.1, 0.1) + bump(q, 0.6, 0.84, 0.08, 0.1)), sc = n === 2 ? clamp01(spring01(q - 0.12, 3, 0.5)) : 0;
    return {
      c: near(kcam([0.34, 0.86, z + 2.95 - 0.12 * q], [0.03, 0.6, z - 0.3], 48)), shake: add3(handheld(t, 0.008, 0.1), [0.004 * h * Math.sin(t * 61), 0, 0]), expo: n === 0 ? 1.12 : 1.05,
      body: (
        <Square t={t} season={(["rain", "autumn", "winter"] as const)[n]} moss={[0.22, 0.42, 0.55][n]} groove={z} marks={[0.12, 0.35, 0.55][n]}>
          <Bell t={t} jam={1} swing={0.04 * Math.sin(t * 3)} fray={0.3 + 0.15 * n} /><Folk t={t} moss={[0.22, 0.42, 0.55][n]} which={["baker", "gran", "chef", "post", "cop"]} />
          <Shadow r={2.4} o={0.45} at={[0, 0, 0.8]} /><Duck t={t} at={[-0.1, 0, z]} ry={0.05} stone={1} moss={[0.12, 0.25, 0.3][n]} scarf={sc} />
          <Pushing x={0.2} low={0.32} z={z} h={n === 2 && q < 0.3 ? 0 : h} beard={[0.1, 0.36, 0.62][n]} snow={n === 2 ? 1 : 0} wind={n === 1 ? 0.6 : 0.1} face={n === 2 && q < 0.3 ? { mouth: 0.4, blink: 0, lookY: -0.5 } : {}} />
        </Square>
      ),
    };
  }
  if (t < QUIT) {
    const a = t - CAKE, z = 2.3, blow = k01(a, 0.64, 0.76), out = t > CAKE + 0.79, b = pip(0.62, PY - 0.24, z + 0.02, { ry: -0.75, rz: 0.06 * Math.sin(a * 9) * (1 - blow), rx: 0.16 * blow });
    return {
      c: near(kcam(mix([0.7, 0.85, z + 3.0], [0.58, 0.8, z + 2.7], glide(t, CAKE, QUIT, 0.4)), [0.36, 0.42, z], 47)), shake: handheld(t, 0.006, 0.05), expo: 1.25, bloom: 0.8,
      body: (
        <Square t={t} season="night" moss={0.62} groove={z} marks={0.65}>
          <Bell t={t} jam={1} fray={0.6} /><Folk t={t} moss={0.62} which={["gran", "chef", "post"]} />
          <Duck t={t} at={[-0.12, 0, z]} ry={0.35} stone={1} moss={0.3} scarf={1} hat={clamp01(spring01(a - 0.05, 3, 0.45))} />
          <Muffin t={t} at={[0.2, 0, z + 0.55]} lit={out ? 0 : 1} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: blow > 0.3 && !out ? 0.12 : 0.6, blink: out ? 0 : 0.1, lookX: -0.6, lookY: -0.4 + 0.3 * k01(a, 0.84, 0.96), tuck: 0.8, handL: [-0.3 + 0.13 * Math.sin(a * 17) * (1 - blow), -0.2, 0.52, 1], handR: [0.3 - 0.13 * Math.sin(a * 17) * (1 - blow), -0.2, 0.52, 1] }} hat={<PipBeard t={t} k={0.72} />} />
        </Square>
      ),
    };
  }
  /* 11. he has had enough. He has not */
  if (t < LAST) {
    const a = (t - QUIT) * 1.067, z = 2.75, go = k01(a, 0, 0.5), stop = k01(a, 0.52, 0.68), back = k01(a, 1.08, 1.42), bz = z - 0.7 - 2.1 * go + 2.05 * back, walking = a < 0.52 || (a > 1.06 && a < 1.42), ph = a < 0.7 ? a * 13 : a * 24;
    const b = pip(lerp(0.28, 0.55, go) - 0.4 * back, PY + (walking ? 0.04 * Math.abs(Math.sin(ph)) : 0), bz, { ry: lerp(3.14, -0.25, stop) * (1 - back) });
    return {
      c: near(kcam([-0.28, 0.5, z + 1.95 - 0.1 * a], [0.1, 0.42, z - 1.0], 50)), shake: handheld(t, 0.006, 0.05), expo: 1.12,
      body: (
        <Square t={t} season="rain" moss={0.7} groove={z} marks={0.78}>
          <Bell t={t} jam={1} fray={0.72} swing={0.05 * Math.sin(t * 2.6)} /><Folk t={t} moss={0.7} which={["gran", "chef", "post", "cop"]} />
          <Shadow r={2.4} o={0.45} at={[0, 0, 0.9]} /><Duck t={t} at={[-0.22, 0, z + 0.2]} ry={0.12} stone={1} moss={0.32} scarf={1} />
          <Fruit t={t} b={b} blinks={false} pose={{ run: walking ? (a < 0.7 ? 0.55 : 1) : 0, stride: ph, mouth: lerp(0.1, 0.45, back), fear: 0.7 * (1 - back), lookX: -0.3 * stop, lookY: -0.45, blink: bump(a, 0.82, 0.96, 0.04, 0.05) }} hat={<PipBeard t={t} k={0.82} wind={0.3} />} />
        </Square>
      ),
    };
  }
  /* 12. year nine */
  if (t < SNAP) {
    const a = (t - LAST) * 1.09, z = 3.12 + 0.18 * k01(a, 0.3, 0.72), h = bump(a, 0.12, 0.78, 0.14, 0.12), done = k01(a, 0.8, 0.95);
    return {
      c: near(kcam(mix([2.5, 3.3, 7.4], [2.2, 3.0, 7.1], glide(t, LAST, SNAP, 0.4)), [-0.25, 0.5, 2.15], 46)), shake: handheld(t, 0.008, 0.1), expo: 1.05,
      body: (
        <Square t={t} season="spring" moss={0.95} groove={z} marks={1}>
          <Shadow r={2.45} o={0.75} at={[0, 0, 0.55]} /><Bell t={t} jam={1} swing={0.04 * Math.sin(t * 3)} fray={0.88} /><Folk t={t} moss={0.95} />
          <Duck t={t} at={[0, 0, z]} ry={0.05} stone={1} moss={0.4} scarf={1} />
          {done < 0.3 ? <Pushing x={0.08} low={0.6} z={z} h={h} beard={1} blossom={1} wind={0.3} /> : <Fruit t={t} b={pip(0, PY + 0.24 * Math.max(0, Math.sin(clamp01((a - 0.86) / 0.32) * 3.1416)), z - 0.72, { ry: 0.1 })} blinks={false} pose={{ mouth: 0.95, armsUp: done, lookY: 0.2 }} hat={<PipBeard t={t} k={1} blossom={1} wind={0.6} />} />}
        </Square>
      ),
    };
  }
  /* 13. the splinter goes */
  if (t < BONG) {
    const a = t - SNAP, f = clamp01((a - 0.1) / (BONG - SNAP - 0.1)), pe = clamp01(a / 0.1);
    return {
      c: near(kcam([1.5, 2.9, 3.7], [0.1, lerp(3.9, 2.6, f * f), 0], 56)), shake: add3(handheld(t, 0.01, 0.1), [0, 0.03 * hit(a - 0.1, 0.2), 0]), expo: 1.05,
      body: (
        <Square t={t} season="spring" moss={0.95} groove={3.3} marks={1}>
          <Bell t={t} jam={1} fall={f} fray={a < 0.1 ? 0.95 : 1} />
          <mesh geometry={BALL} position={[0.05 + 0.1 * (1 - pe), lerp(4.75, 4.55, pe), 0.3]} rotation={[0.4, 0, 0.5 + a * 4]} scale={[0.09, 0.012, 0.06]}><meshStandardMaterial color="#ff9dbd" roughness={0.8} /></mesh>
          <Chips a={a - 0.1} at={[0, 4.6, 0]} n={16} color="#9a6a3c" up={0.5} />
        </Square>
      ),
    };
  }
  /* 14. and it rings */
  if (t < GO) {
    const a = t - BONG, live = k01(a, 0.42, 0.56);
    return {
      c: near(kcam(mix([2.3, 7.6, 9.4], [2.6, 9.4, 10.6], glide(t, BONG, GO, 0.3)), mix([0, 0.6, -1.6], [0, 0.4, -3.4], glide(t, BONG, GO, 0.3)), 50)), shake: add3(handheld(t, 0.01, 0.1), [0.05 * hit(a, 0.6) * Math.sin(t * 80), 0.16 * ring(a, 8, 4), 0]), expo: 1.06, bloom: 0.75,
      body: (
        <Square t={t} season="spring" moss={0.95} go={a - 0.25} groove={3.3} marks={1} far>
          <Bell t={t} jam={1} fall={1} buzz={hit(a, 1.4)} /><Folk t={t} moss={0.95} go={a - 0.3} /><Lemon t={t} at={[1.5, 0, 2.1]} ry={-0.4} moss={0.95} go={a > 0.4 ? a - 0.4 : undefined} />
          <Shock a={a} at={[0, 0.06, 0]} s={1.5} /><Dust a={a} at={[0, 0.1, 0]} s={2.4} />
          <Duck t={t} at={[0, 0, 3.3]} stone={1 - live} moss={0.4} scarf={1} flap={live} />
          <Fruit t={t} b={pip(0, PY + 0.25 * Math.max(0, Math.sin(clamp01((a - 0.1) / 0.4) * 3.1416)), 2.55, { ry: 0.2 })} blinks={false} pose={{ mouth: 0.95, armsUp: 0.9, lookY: 0.6 }} hat={<PipBeard t={t} k={1} blossom={1} wind={hit(a, 1.2)} />} />
        </Square>
      ),
    };
  }
  /* 15. the duck never knew */
  if (t < AGAIN) {
    const a = t - GO, sk = bump(a, 0, 0.36, 0.05, 0.1), wk = clamp01((a - 0.42) / (AGAIN - GO - 0.42)), w = a * 17, dz = lerp(3.3, 3.75, wk), dx = 1.15 * wk, wv = k01(a, 0.5, 0.75);
    const b = pip(-0.12, PY, 2.6, { ry: 0.12 + 0.2 * wk });
    return {
      c: near(kcam(mix([0.2, 0.82, 6.35], [0.1, 0.9, 6.15], glide(t, GO, AGAIN, 0.4)), [0.1, 0.52, 3.0], 48)), shake: handheld(t, 0.008, 0.1), expo: 1.06,
      body: (
        <Square t={t} season="spring" moss={0.95} go={a + 1.4} groove={3.3} marks={1}>
          <Bell t={t} jam={1} fall={1} /><Folk t={t} moss={0.95} go={a + 1.2} which={["baker", "gran", "chef", "post", "cop", "dog"]} /><Lemon t={t} at={[1.5, 0, 0.9]} ry={-0.4} go={a + 1} />
          <Duck t={t} at={[dx, 0, dz]} ry={1.1 * k01(wk, 0, 0.3)} rz={0.22 * Math.sin(a * 42) * sk} squash={1 + 0.12 * Math.sin(a * 38) * sk} open={bump(a, 0.3, 0.42, 0.03, 0.05) + bump(a, 0.48, 0.6, 0.03, 0.05)} walk={w} amt={a > 0.42 ? 1 : 0} flap={sk} look={[0.2, 0.2]} scarf={1} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: lerp(0.35, 0.5, wv), lookX: 0.3 + 0.35 * wk, lookY: -0.55 + 0.2 * wk, handR: [0.5, 0.18 + 0.09 * Math.sin(a * 13), 0.3, wv], handL: [-0.46, -0.3, 0.3, 1], blink: bump(a, 0.62, 0.78, 0.05, 0.06), squash: 1 - 0.03 * wv }} hat={<PipBeard t={t} k={1} blossom={0.6} />} />
        </Square>
      ),
    };
  }
  /* 16. then it happened again */
  if (t < GOT) {
    const a = t - AGAIN, no = k01(a, 1.25, 1.42), up = k01(a, 1.9, 2.1), w = a * 15, run = bump(a, 1.35, 1.95, 0.08, 0.12);
    const b = pip(-0.12, PY + 0.14 * hit(a - 1.26, 0.25), 0.45, { ry: lerp(0.25, -0.3, no) });
    return {
      c: near(kcam(a < 1.18 ? mix([0.0, 1.25, 5.0], [0.05, 1.15, 4.6], a / 1.18) : mix([0.55, 0.78, 3.35], [0.5, 0.74, 3.1], (a - 1.18) / 1.1), a < 1.18 ? [0, 1.12, 0] : [0.1, 0.72, 0.3], a < 1.18 ? 56 : 48)), shake: handheld(t, 0.008, 0.1), expo: 1.05,
      body: (
        <Square t={t} season="summer" moss={0.3} go={a + 4} groove={3.3} marks={1}>
          <Bell t={t} patched swing={0.05 * Math.sin(t * 2)} fray={0.35} /><Folk t={t} moss={0.3} go={a + 4} /><Lemon t={t} at={[1.55, 0, -0.35]} ry={-0.5} go={a + 4} />
          <Duck t={t} at={[lerp(1.15, 0.52, k01(a, 1.35, 1.95)), 0, lerp(1.5, 0.95, k01(a, 1.35, 1.95))]} ry={a < 1.3 ? -0.5 + 0.4 * Math.sin(a * 3) : lerp(-0.8, -0.35, up)} walk={w} amt={a < 1.1 ? 0.8 : run} scarf={1} look={[-0.5, 0.6 * no]} open={bump(a, 0.5, 0.62, 0.03, 0.05)} head={[-0.3 * up, -0.2, 0]} />
          <Fruit t={t} b={b} blinks={a < 1.1} pose={{ mouth: a < 1.18 ? 0.5 : 0.85, fear: no, lookX: lerp(0.5, a < 1.75 ? -0.8 : 0.4, no), lookY: lerp(-0.2, a < 1.75 ? 0 : -0.7, no), handR: a < 1.18 ? [0.52, 0.1 + 0.12 * Math.sin(a * 11), 0.25, 1] : [0.45, 0.2, 0.35, 1], handL: a < 1.18 ? [-0.46, -0.3, 0.3, 1] : [-0.45, 0.2, 0.35, 1] }} hat={<PipBeard t={t} k={1} />} />
        </Square>
      ),
    };
  }
  /* 17. and it got Pip. No cut: we back away and there is the bell */
  if (t < JUMP) {
    const a = t - GOT, st = k01(a, 0.08, 0.3), up = k01(a, 0.34, 0.5), q = k01(a, 0.28, 0.6), g = GOT - AGAIN + 4;
    return {
      c: near(kcam(mix([0.5, 0.74, 3.1], [0.3, 0.42, 4.1], q), mix([0.1, 0.72, 0.3], [0.12, 1.2, 0.1], q), lerp(48, 62, q))), shake: handheld(t, 0.006, 0.05), expo: 1.05,
      body: (
        <Square t={t} season="summer" moss={0.3} go={g} groove={3.3} marks={1}>
          <Shadow r={1.15} o={0.75 * q} at={[0, 0, 0.1]} /><Bell t={t} patched swing={0.07 * Math.sin(t * 3)} fray={lerp(0.4, 0.8, a / 0.8)} /><Folk t={t} moss={0.3} go={g} /><Lemon t={t} at={[1.55, 0, -0.35]} ry={-0.5} go={g} />
          <Chips a={a - 0.42} at={[0.75, 4.4, 1.0]} n={6} color="#9a6a3c" up={0.1} />
          <Duck t={t} at={[0.52, 0, 0.95]} ry={lerp(-0.35, -0.55, up)} scarf={1} look={[-0.5, 0.6]} head={[-0.3 - 0.3 * up, -0.2, 0]} open={bump(a, 0.32, 0.44, 0.03, 0.05)} tremble={0.6 * up} />
          <Petrify k={st} offset={[-0.12, 0, 0.45]}><Fruit t={GOT} b={pip(-0.12, PY, 0.45, { ry: -0.3 })} blinks={false} pose={{ mouth: 0.85, fear: 1, lookX: 0.4, lookY: -0.7, handR: [0.45, 0.2, 0.35, 1], handL: [-0.45, 0.2, 0.35, 1] }} hat={<PipBeard t={GOT} k={1} />} /></Petrify>
        </Square>
      ),
    };
  }
  /* 18. one blink later */
  if (t < SEE) {
    const a = t - JUMP, st = 1 - k01(a, 0.1, 0.34), sh = bump(a, 0.3, 0.6, 0.05, 0.12), lk = a < 0.62 ? 0 : a < 0.86 ? -0.85 : 0.85;
    const b = pip(0, PY, 3.3, { ry: 0.08 + 0.25 * k01(a, 0.86, 1.0) - 0.2 * bump(a, 0.6, 0.88, 0.08, 0.08), rz: 0.07 * Math.sin(a * 44) * sh });
    return {
      c: near(kcam(mix([-0.95, 1.0, 6.2], [-0.9, 0.97, 5.95], glide(t, JUMP, SEE, 0.4)), [-0.12, 0.72, 3.25], 48)), shake: add3(handheld(t, 0.008, 0.1), [0, 0.05 * ring(a, 8, 5), 0]), expo: 1.06,
      body: (
        <Square t={t} season="spring" moss={1} go={a + 0.2} groove={3.3} marks={1}>
          <Bell t={t} jam={1} patched fall={1} buzz={hit(a, 0.7)} /><Folk t={t} moss={1} go={a + 0.1} /><Shock a={a + 0.25} at={[0, 0.06, 0]} s={1.2} />
          <Duck t={t} at={[0, 0, 2.62]} age={1} scarf={1} push={1} tremble={1} />
          <Petrify k={st} moss={0.35} offset={[0, 0, 3.3]}><Fruit t={t} b={b} blinks={false} pose={{ mouth: a < 0.3 ? 0.85 : 0.22, fear: a < 0.6 ? 1 : 0.55, lookX: a < 0.3 ? 0.4 : lk, lookY: a < 0.3 ? -0.7 : 0.05, blink: Math.max(bump(a, 0.36, 0.5, 0.04, 0.05), bump(a, 0.54, 0.64, 0.03, 0.04)), handR: a < 0.55 ? [0.45, 0.2, 0.35, 1] : [0.36, 0.5, 0.2, 1], handL: [-0.45, lerp(0.2, -0.25, k01(a, 0.5, 0.7)), 0.35, 1] }} hat={<PipBeard t={t} k={1} wind={sh} />} /></Petrify>
          <Chips a={a - 0.3} at={[0.1, 0.9, 3.7]} n={14} up={0.7} />
        </Square>
      ),
    };
  }
  /* 19. it is still pushing. It hasn't noticed he's awake */
  if (t < SEE2) {
    const a = t - SEE, look = k01(a, 0.3, 0.5), sh = a < 0.86 ? Math.max(0, Math.sin(a * 14.5)) : 0, stop = k01(a, 0.88, 0.98), push = 0.035 * Math.floor(Math.min(0.86, a) * 14.5 / 6.2832 + 0.75);
    const z = 3.2 + push, b = pip(0, PY + 0.02 * sh, z, { ry: 0.1 + 0.5 * look, rx: 0.07 * sh, rz: -0.05 * look });
    return {
      c: near(kcam(mix([3.0, 1.1, 4.7], [2.55, 0.95, 4.35], glide(t, SEE, SEE2, 0.4)), [0.04, 0.5, 3.07], 44)), shake: handheld(t, 0.006, 0.05), expo: 1.06,
      body: (
        <Square t={t} season="spring" moss={1} go={a + 4.5} groove={3.2} marks={1}>
          <Bell t={t} jam={1} patched fall={1} /><Folk t={t} moss={1} go={a + 1.3} which={["baker", "chef"]} />
          <Duck t={t} at={[0.05, 0, z - 0.6 - 0.02 * (1 - sh)]} ry={0.1} age={1} scarf={1} push={1 - 0.7 * stop} walk={t * 26} amt={0.55 * (1 - stop)} tremble={1} blink={stop > 0.5 ? -0.4 : 0.95} look={[0.4, 0.9 * stop]} open={0.25 * sh + 0.4 * stop} />
          {stop < 0.5 && [0, 1].map((k) => { const u = (a * 2.3 + k * 0.5) % 1; return <Dust key={k} a={u * 0.5} at={[0.1 - 0.12 * k, 0.03, z - 0.95]} s={0.22} color="#c9c4bb" />; })}
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: lerp(0.35, 0.16, look) + 0.25 * sh * (1 - look), fear: 0.75 * look, lookX: lerp(0.3, 1.0, look), lookY: lerp(0.1, -0.95, look), handL: [-0.48, -0.2 + 0.1 * sh, 0.3, 1], handR: [0.5, 0.0 + 0.16 * look, 0.2, 1] }} hat={<PipBeard t={t} k={1} wind={0.35 * sh} />} />
        </Square>
      ),
    };
  }
  /* the duck, very old */
  if (t < HUG) {
    const a = t - SEE2, up = k01(a, 0.1, 0.26), melt = k01(a, 0.42, 0.7), q = bump(a, 0.32, 0.5, 0.03, 0.08);
    const b = pip(-0.36, PY - 0.06 * melt, 2.78, { ry: 0.5, rx: 0.14 });
    return {
      c: near(kcam(mix([0.22, 0.62, 5.15], [0.16, 0.56, 4.85], glide(t, SEE2, HUG, 0.4)), [0.02, 0.5, 3.1], 42)), shake: handheld(t, 0.005, 0.04), expo: 1.06,
      body: (
        <Square t={t} season="spring" moss={1} go={a + 2} groove={3.0} marks={1}>
          <Bell t={t} jam={1} patched fall={1} /><Folk t={t} moss={1} go={a + 1.9} which={["baker", "gran", "chef", "post", "cop"]} />
          <Duck t={t} at={[0.24, 0, 3.28]} ry={-0.22 - 0.2 * up} rz={0.035 * Math.sin(t * 8)} age={1} scarf={1} pant={1 - 0.7 * up} tremble={0.7 - 0.4 * melt} cane={1} look={[-0.6 * up, 0.75 * up]} blink={lerp(0.25, -0.5, up)} open={q} squash={1 + 0.06 * q} head={[-0.25 * up, -0.3 * up, 0.08 * up]} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: lerp(0.2, 0.1, melt), fear: 0.85, lookX: 0.6, lookY: -0.85, handL: [-0.42, -0.25, 0.4, 1], handR: [0.28, lerp(-0.25, 0.02, melt), 0.52, 1] }} hat={<><PipBeard t={t} k={1} /><Tears k={melt} /></>} />
        </Square>
      ),
    };
  }
  if (t < WIDE) {
    const a = t - HUG, go = clamp01(spring01(a, 3, 0.6)), pat = Math.max(0, Math.sin((a - 0.26) * 17)) * (a > 0.26 && a < 0.8 ? 1 : 0), D: V3 = [0.2, 0, 3.3], u = clamp01((a - 0.4) / 0.5);
    const b = pip(lerp(-0.36, -0.2, go), lerp(PY - 0.06, 0.46, go), lerp(2.78, 3.0, go), { ry: 0.45, rz: -0.18 * go + 0.03 * Math.sin(t * 6), rx: 0.1 });
    const ty = 0.02 - 0.26 * u * u;
    return {
      c: near(kcam(mix([0.75, 1.05, 6.6], [0.3, 0.7, 5.5], glide(t, HUG, WIDE, 0.55)), [-0.02, 0.45, 3.1], 42)), shake: handheld(t, 0.006, 0.05), expo: 1.06,
      body: (
        <Square t={t} season="spring" moss={1} go={a + 2.8} groove={3.0} marks={1}>
          <Bell t={t} jam={1} patched fall={1} /><Folk t={t} moss={1} go={a + 2.7} which={["baker", "gran", "chef", "post", "cop"]} />
          <Duck t={t} at={D} ry={-0.2} rz={0.14 * go + 0.02 * Math.sin(t * 6)} age={1} scarf={1} squash={1 - 0.08 * hit(a, 0.25)} blink={a < 0.34 ? -0.5 : lerp(-0.5, 0.95, k01(a, 0.42, 0.56))} flap={0.6 * pat} tremble={0.2} open={0.3 * hit(a, 0.2)} />
          <Fruit t={t} b={b} blinks={false} pose={{ mouth: 0.3, blink: lerp(0.22, 0.95, k01(a, 0.66, 0.84)), fear: 0.7, lookX: 0.5, lookY: -0.6, tuck: 0.75 * go, handR: H(b, [D[0] + 0.2, 0.26, D[2] + 0.12]), handL: H(b, [D[0] - 0.22, 0.2, D[2] + 0.14]), squash: 1 - 0.07 * hit(a, 0.25) + 0.02 * Math.sin(t * 6) }} hat={<><PipBeard t={t} k={1} /><Tears k={0.9} />{u > 0 && <mesh geometry={BALL} material={wetM} position={[-0.25, ty, Math.sqrt(Math.max(0.01, 1 - (0.25 / 0.5) ** 2 - (ty / 0.46) ** 2)) * 0.485]} scale={[0.024, 0.034, 0.018]} />}</>} />
        </Square>
      ),
    };
  }
  if (t < LOOP) {
    const a = t - WIDE;
    return {
      c: near(kcam(mix([1.7, 3.0, 7.2], [2.0, 3.5, 7.9], glide(t, WIDE, LOOP, 0.3)), [-0.05, 0.75, 1.7], 50)), shake: handheld(t, 0.006, 0.05), expo: 1.06,
      body: (
        <Square t={t} season="spring" moss={1} go={a + 3.8} groove={3.2} marks={1} far>
          <Bell t={t} jam={1} patched fall={1} /><Folk t={t} moss={1} go={a + 3.7} /><Lemon t={t} at={[1.6, 0, 1.4]} ry={-0.6} go={a + 2} />
          <Duck t={t} at={[0.2, 0, 3.3]} ry={-0.2} rz={0.14} age={1} scarf={1} blink={0.95} />
          <Fruit t={t} b={pip(-0.2, 0.46, 3.0, { ry: 0.45, rz: -0.18, rx: 0.1 })} blinks={false} pose={{ mouth: 0.35, blink: 0.9, tuck: 0.75, handR: [0.42, -0.1, 0.42, 1], handL: [-0.05, -0.2, 0.56, 1] }} hat={<PipBeard t={t} k={1} />} />
        </Square>
      ),
    };
  }
  /* 20. hi! oh no. The first picture again */
  const a = (t - LOOP) * 1.2, inn = clamp01(a / 0.26), hop = Math.abs(Math.sin(inn * 6.28)) * (1 - 0.4 * inn), re = k01(t, DUR - 0.2, DUR - 0.03);
  const b = pip(-0.33, PY, 3.38, { ry: lerp(0.35, 0.62, re), rz: -0.05 });
  return {
    c: near(FRAME0), shake: handheld(t, 0.008, 0.1), expo: 1.05,
    body: (
      <Square t={t} season="summer" moss={0.05} go={t < LOOP + 0.42 ? a + 4 : undefined}>
        <Bell t={t} /><Folk t={t} moss={0.05} go={t < LOOP + 0.42 ? a + 4 : undefined} which={["baker", "post", "gran", "chef"]} />
        <Lemon t={t} at={[lerp(1.6, LEM[0], inn), 0, LEM[2]]} ry={-0.32} hop={hop} go={t < DUR - 0.2 ? a : undefined} moss={0.05} />
        {t < DUR - 0.2 && <Duck t={t} at={[0.08, 0, 4.0]} ry={0.05} age={1} scarf={1} cane={1} pant={0.3} look={[0.5 * k01(a, 0.35, 0.45), 0.1]} />}
        <Fruit t={t} b={b} blinks={false} pose={{ mouth: lerp(0.75, 0.32, re), fear: 0.35 * re, lookX: 0.85, lookY: 0.25, handR: H(b, mix([0.1, 0.55, 3.75], [0.02, 0.5, 3.75], re)), handL: [-0.5, -0.28, 0.3, 1] }} hat={re < 0.5 ? <PipBeard t={t} k={1} /> : undefined} />
      </Square>
    ),
  };
};

export const StoneScene: React.FC<{ t: number }> = ({ t }) => {
  const s = shot(t);
  return (
    <>
      <CameraRig c={s.c} shake={s.shake} />
      <Exposure value={s.expo} />
      {s.body}
      <Look bloom={s.bloom ?? 0.5} threshold={1} ao={0} />
    </>
  );
};
void hash;
