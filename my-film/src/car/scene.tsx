import { CameraRig, Cam, Exposure } from "../core/rig";
import { Actor, ActorDef } from "../kit/actor";
import { V3, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { Auto, Door, SEAT } from "../kit/auto";
import { dart, glide, handheld, hit, ring, spring01, talk, wobble } from "../kit/motion";
import { Drop, Spray, crown } from "../kit/sea";
import { lineAt } from "../kit/v2";
import { ASK, BELT, CLICK, DOOR, DUR, GO, GUSH, LAST, MIN, PIN, POP, REAL, TIP, TON, VO, WINDOW, WINS } from "./timeline";
import { Belt, Bubbles, Cabin, Cut, FRONT, Jetty, Lake, Push, wave } from "./world";

const P = 0.78;
const TAU = Math.PI * 2;
const near = (c: Cam, n = 0.05): Cam => ({ ...c, near: n, far: 2500 });
const L = (id: string) => lineAt(VO, id);

const HOOK = [...crown(70, [0, 0, 0.9], 1.0, 5.6, 2.2, 0.06, -0.42, 0.25, 1), ...crown(50, [0, 0, 1.2], 0.7, 6.6, 1.4, 0.05, -0.3, 0.2, 7)];
const TIPS = crown(60, [0.3, 0, 0.5], 0.5, 3.8, 1.6, 0.045, TIP + 0.32, 0.14, 4);
const POPS = [...crown(46, [-0.42, 0, 0.3], 0.35, 4.6, 1.3, 0.05, POP - 0.02, 0.1, 3), ...crown(40, [0.5, 0, 0.0], 0.3, 4.0, 1.3, 0.045, POP + 0.16, 0.1, 9)];
/** water pouring over a sill: an endless arc of drops */
const pour = (t: number, at: V3, dir: number, n: number, k: number): Drop[] => Array.from({ length: n }).map((_, i) => {
  const life = 0.55;
  const u = t / life + hash(i * 3);
  const c = Math.floor(u);
  return { p: [at[0], at[1] + 0.05 * hash(i + c), at[2] + (hash(i * 5 + c) - 0.5) * 1.0], v: [dir * (0.9 + 0.8 * hash(i * 7 + c)), 0.5 * hash(i + c * 3), (hash(i + c) - 0.5) * 0.5], t0: (c - hash(i * 3)) * life, s: (hash(i * 9 + c) < k ? 1 : 0) * (0.03 + 0.035 * hash(i * 11)) };
});
const swim = (t: number, hz: number, o = 0): ActorDef["pose"] => ({ run: 0.75, stride: t * TAU * hz + o, armsUp: 0.5 + 0.5 * Math.sin(t * TAU * hz + o), flutter: 1, phase: t * 30 });

export const CarScene: React.FC<{ t: number }> = ({ t }) => {
  let c: Cam;
  let shake: V3 = [0, 0, 0];
  let body: React.ReactNode;
  const roll = 0.03 * wobble(t, 0.9, 2);
  if (t < DOOR) {
    // frame 0: nose in, spray up, two faces at the windscreen
    const k = glide(t, 0, DOOR);
    const bob = 0.24 * Math.exp(-t * 1.5) * Math.cos(t * 5.2);
    const y = lerp(-0.62, -0.92, k) + bob * 0.8;
    const pitch = lerp(0.36, 0.2, k) + 0.12 * Math.exp(-t * 1.4) * Math.sin(t * 5.2 + 1);
    c = near(kcam(lerpV([1.7, 0.34, 7.0], [0.45, 0.24, 5.9], k), [0.02, lerp(0.22, 0.2, k), 0.2], 48));
    shake = handheld(t, 0.03, 1.4 * Math.exp(-t * 2) + 0.4);
    const ask = spring01(t - ASK, 3, 0.5);
    body = (
      <>
        <Lake t={t} ring={{ c: [0, 0.8], r: 0.8 + 2.6 * (t + 0.35), a: 0.22 * Math.exp(-t * 1.1), w: 0.55 }} foam={{ c: [0, 0.7], r: 2.4, k: 0.9 * Math.exp(-t * 0.5) }} />
        <group position={[0, y, 0]} rotation={[pitch, -0.22 + 0.05 * k, roll * 1.6]}>
          <Auto color="#ff3b2e" steer={0.2 * Math.sin(t * 6)} wheelTurn={0.6 * Math.sin(t * 6)} lamps={1.8}>
            <Actor t={t} a={{ who: "pip", at: SEAT(-1), spin: 0.1, scale: P * 0.96, pose: { fear: 1, mouth: 0.95, handL: [-0.3, -0.12, 0.62], handR: [0.3, -0.12, 0.62], lookX: lerp(0, 0.9, ask), lookY: 0.05, flutter: 1, phase: t * 30, squash: 1 + 0.08 * Math.sin(t * 11) } }} />
            <Actor t={t} a={{ who: "lemon", at: SEAT(1), spin: -0.1, scale: P * 0.92, pose: { fear: 1, mouth: 0.9, armsUp: 0.8, flail: 1, phase: t * 36, lookX: lerp(0, 0.9, ask), flutter: 1, squash: 1 + 0.08 * Math.sin(t * 12 + 2) } }} />
          </Auto>
        </group>
        <Bubbles t={t} at={[0, -1.7, 1.2]} n={80} w={1.8} h={1.8} size={0.055} />
        <Spray t={t} drops={HOOK} life={2.2} floor={-0.1} />
        <Cut t={t} amp={1.8} />
      </>
    );
  } else if (t < PIN) {
    // Lemon versus the door
    const a = t - DOOR;
    const k = glide(t, DOOR, PIN);
    const beat = (a * 2.6) % 1;
    const slam = beat < 0.35 ? (beat / 0.35) ** 2 : Math.exp(-(beat - 0.35) * 6);
    c = near(kcam([lerp(-0.7, -0.2, k), lerp(0.3, 0.34, k), lerp(4.7, 4.1, k)], [0.34, 0.1, 0], 46));
    shake = handheld(t, 0.02, 0.4 + 1.4 * slam);
    body = (
      <>
        <Lake t={t} />
        <group position={[0, -0.92 + 0.02 * Math.sin(t * 3), 0]} rotation={[0.12, -0.05, roll - 0.05 * slam]}>
          <Auto color="#ff3b2e" lamps={1.6}>
            <Actor t={t} a={{ who: "pip", at: SEAT(-1), spin: 0.6, scale: P * 0.96, pose: { fear: 1, mouth: 0.4, lookX: 0.9, clasp: 0.8 } }} />
            <group position={[SEAT(1)[0] + 0.09 * slam, SEAT(1)[1], SEAT(1)[2]]} rotation={[0, 0, -0.24 * slam + 0.1]}>
              <Actor t={t} a={{ who: "lemon", at: [0, 0, 0], spin: 0.75, scale: P * 0.92, pose: { mouth: Math.max(0.35, talk(t, L("door"))), blink: 0.45 * slam, lookX: 0.5, handL: [0.12, 0.05, 0.62], handR: [0.55, 0.1, 0.42], squash: 1 - 0.13 * slam } }} />
            </group>
            <Cabin y={lerp(0.42, 0.55, k)} t={t} />
          </Auto>
        </group>
        <Bubbles t={t} at={[0.9, -1.4, 0.6]} n={44} w={0.7} h={1.5} />
        <Cut t={t} />
      </>
    );
  } else if (t < MIN) {
    // head-on: the water outside is leaning on both doors
    const a = t - PIN;
    const k = glide(t, PIN, MIN);
    const on = spring01(a - 0.42, 2.4, 0.5);
    const ton = spring01(t - TON, 2.6, 0.45);
    const strain = 0.5 + 0.5 * Math.sin(t * 13);
    c = near(kcam([lerp(0.45, -0.2, k), lerp(0.34, 0.2, k), lerp(7.9, 6.7, k)], [0, lerp(0.12, 0.02, k), 0], 46));
    if (t >= TON) { const q = glide(t, TON, MIN); c = near(kcam([lerp(2.3, 1.7, q), lerp(0.3, 0.12, q), lerp(4.6, 4.0, q)], [0.62, lerp(-0.12, -0.18, q), 0.1], 46)); }
    shake = handheld(t, 0.014, 0.4 + 1.6 * hit(t - TON, 0.5));
    body = (
      <>
        <Lake t={t} />
        <group position={[0, lerp(-0.98, -1.12, k), 0]} rotation={[0.06, 0, roll * 0.6]}>
          <Auto color="#ff3b2e" lamps={1.6}>
            <Actor t={t} a={{ who: "pip", at: SEAT(-1), spin: -0.1, scale: P * 0.96, pose: { fear: 1, mouth: 0.5, lookX: -0.9 + 1.8 * smooth(win(a, 0.9, 1.0)), spread: 0.2 } }} />
            {/* both feet on the door, back on the seat */}
            <group position={[0.3, 0.72, -0.05]} rotation={[0, 0, 1.15 + 0.05 * strain]}>
              <Actor t={t} a={{ who: "lemon", at: [0, -0.6, 0], spin: 0.1, scale: P * 0.92, pose: { mouth: 0.25, fear: 0, blink: 0.55, spread: 0.5, squash: 0.9 + 0.05 * strain, lookY: -0.6, tilt: 0.04 * strain } }} />
            </group>
            <Cabin y={lerp(0.55, 0.68, k)} t={t} />
          </Auto>
          <Push t={t} x={0.86} side={1} k={on * (0.85 + 0.55 * ton)} y={1.0} />
          <Push t={t + 0.4} x={-0.86} side={-1} k={on * (0.85 + 0.55 * ton)} y={1.0} />
        </group>
        <Bubbles t={t} at={[1.3, -1.8, 0.4]} n={36} w={0.8} h={1.8} />
        <Bubbles t={t + 4} at={[-1.3, -1.8, 0.4]} n={36} w={0.8} h={1.8} seed={8} />
        <Cut t={t} />
      </>
    );
  } else if (t < BELT) {
    // it goes under
    const a = t - MIN;
    const k = glide(t, MIN, BELT);
    const y = lerp(-1.35, -2.5, smooth(k) * 0.6 + k * 0.4);
    c = near(kcam([lerp(2.6, 1.7, k), lerp(0.05, -0.9, k), lerp(8.2, 7.2, k)], [0, lerp(-0.75, -1.5, k), 0], 48));
    shake = handheld(t, 0.02, 0.3);
    body = (
      <>
        <Lake t={t} dive={smooth(win(k, 0.1, 0.4))} foam={{ c: [0, 0.2], r: 1.9, k: 0.8 * (1 - k) }} />
        <group position={[0, y, 0]} rotation={[0.22 + 0.05 * Math.sin(a * 3), -0.45, 0.08 * Math.sin(a * 2.2)]}>
          <Auto color="#ff3b2e" lamps={2}>
            <Actor t={t} a={{ who: "pip", at: SEAT(-1), spin: 0.3, scale: P * 0.96, pose: { fear: 1, mouth: 0.8, handL: [-0.4, 0.2, 0.6], handR: [0.4, 0.2, 0.6], lookY: 0.7 } }} />
            <Actor t={t} a={{ who: "lemon", at: SEAT(1), spin: 0.1, scale: P * 0.92, pose: { fear: 1, mouth: 0.8, handL: [-0.4, 0.2, 0.6], handR: [0.4, 0.2, 0.6], lookY: 0.7 } }} />
            <Cabin y={lerp(0.68, 0.84, k)} t={t} />
          </Auto>
        </group>
        <Bubbles t={t} at={[-0.7, y + 0.4, 0.2]} n={90} w={0.7} h={3} size={0.075} />
        <Bubbles t={t + 3} at={[0.7, y + 0.4, -0.3]} n={70} w={0.7} h={3} size={0.06} seed={4} />
        <Cut t={t} />
      </>
    );
  } else if (t < WINDOW) {
    // belt off
    const a = t - BELT;
    const k = glide(t, BELT, WINDOW);
    const off = 1 - easeSnap(win(t, CLICK, CLICK + 0.16));
    c = near(kcam([lerp(-0.85, -0.55, k), lerp(-0.95, -0.98, k), lerp(3.1, 2.7, k)], [-0.3, -1.28, 0], 44));
    shake = handheld(t, 0.012, 0.3 + hit(t - CLICK, 0.3) * 1.5);
    body = (
      <>
        <Lake t={t} dive={1} />
        <group position={[0, -2.35, 0]} rotation={[0.08, 0, roll]}>
          <Auto color="#ff3b2e" lamps={1.6} screen={false}>
            <Actor t={t} a={{ who: "pip", at: SEAT(-1), spin: 0.05, scale: P * 0.96, pose: { fear: t > CLICK ? 0 : 0.6, mouth: t > CLICK ? 0.6 : 0.3, lookX: t > CLICK ? 0 : 0.6, lookY: t > CLICK ? 0 : -0.8, handR: [0.34, -0.3 + 0.03 * Math.sin(t * 40) * (t > CLICK ? 0 : 1), 0.5], handL: [-0.35, -0.25 + 0.7 * spring01(t - CLICK, 3, 0.5), 0.5], squash: 1 + 0.12 * ring(t - CLICK, 3.4, 4) } }} />
            <Belt at={SEAT(-1)} side={-1} k={off} />
            <Actor t={t} a={{ who: "lemon", at: SEAT(1), spin: -0.5, scale: P * 0.92, pose: { fear: 1, mouth: 0.4, lookX: -0.8, lookY: -0.4 } }} />
            <Cabin y={0.72 + 0.08 * a} t={t} />
          </Auto>
        </group>
        <Bubbles t={t} at={[-1.1, -2.6, 0.3]} n={40} w={0.6} h={2} />
      </>
    );
  } else if (t < GO) {
    const g = t >= GUSH;
    const a = t - WINDOW;
    const open = 1 - smooth(win(t, WINDOW + 0.2, GUSH + 0.35));
    if (!g) {
      // outside Pip's window: it actually goes down
      const k = glide(t, WINDOW, GUSH);
      c = near(kcam([lerp(-3.9, -2.6, k), lerp(-1.15, -0.95, k), lerp(2.3, 0.8, k)], [-0.3, -1.12, 0], 46));
      shake = handheld(t, 0.012, 0.3);
    } else {
      const k = glide(t, GUSH, GO);
      c = near(kcam([lerp(0.4, 0.1, k), lerp(-0.42, -0.62, k), lerp(3.35, 2.95, k)], [0, -1.12, 0], 50));
      shake = handheld(t, 0.022, 1.2);
    }
    const lvl = g ? lerp(0.84, 1.36, win(t, GUSH, GO)) : lerp(0.78, 0.84, win(t, WINDOW, GUSH));
    const flo = g ? 0.16 * win(t, GUSH + 0.3, GO) : 0;
    const b = t - GUSH;
    body = (
      <>
        <Lake t={t} dive={1} />
        <group position={[0, -2.3, 0]} rotation={[0.06, 0, roll]}>
          <Auto color="#ff3b2e" lamps={1.6} win={[open, open]} screen={g}>
            <Actor t={t} a={{ who: "pip", at: [SEAT(-1)[0], SEAT(-1)[1] + flo, SEAT(-1)[2]], spin: g ? 0 : -1.05, scale: P * 0.96, pose: g ? { fear: 0, mouth: 0.05, blink: 0, lookY: 0.7, squash: 1.1, handL: [-0.62, 0.2, 0.3], handR: [0.5, 0.3, 0.3] } : { mouth: 0.55, lookX: 0.1, lookY: -0.5 + 0.6 * smooth(win(a, 0.6, 0.8)), handL: [-0.32, -0.3, 0.55], squash: 1 + 0.02 * Math.sin(t * 9) } }} />
            <Actor t={t} a={{ who: "lemon", at: [SEAT(1)[0], SEAT(1)[1] + flo, SEAT(1)[2]], spin: g ? 0.7 : -0.9, scale: P * 0.92, pose: g ? { fear: 1, mouth: 0.85, handL: [0.15, 0.05, 0.62], handR: [0.55, 0.05, 0.4], lookX: 0.6, tilt: 0.06 * Math.sin(b * 16) } : { mouth: 0.3, lookX: -0.6, lookY: 0.1, tilt: 0.08 } }} />
            <Cabin y={lvl} t={t} />
            {g && [-1, 1].map((s) => <Spray key={s} t={t} drops={pour(t, [s * 0.72, 0.98, -0.05], -s, 90, 1 - 0.6 * win(t, GO - 0.4, GO))} g={6} life={0.55} color="#c9f7ff" stretch={0.35} />)}
          </Auto>
        </group>
        <Bubbles t={t} at={[-1.0, -2.2, g ? 0.2 : -0.9]} n={g ? 70 : 34} w={0.8} h={2.3} size={g ? 0.06 : 0.045} />
        {g && <Bubbles t={t + 2} at={[1.0, -2.0, 0.2]} n={60} w={0.8} h={2.3} size={0.06} seed={3} />}
      </>
    );
  } else if (t < REAL) {
    // out, up, and through the roof of the lake
    const a = t - GO;
    const up = t < POP ? smooth(win(t, GO - 0.1, POP)) : 1;
    const y = lerp(-1.9, 0, up);
    const b = t - POP;
    const k = glide(t, GO, REAL);
    c = near(kcam([lerp(-1.9, -0.6, k), lerp(-2.4, 0.22, smooth(win(t, GO, POP + 0.1))), lerp(5.6, 4.6, k)], [lerp(-0.4, 0, k), lerp(-1.0, 0.1, smooth(win(t, GO, POP + 0.1))), 0], 50));
    shake = handheld(t, 0.02, 0.4 + 1.4 * hit(b, 0.4));
    const hop = b > 0 ? 0.62 * Math.max(0, Math.sin(Math.min(1, b / 0.62) * Math.PI)) : 0;
    const sink = -2.3 - 1.7 * smooth(win(t, GO, REAL));
    body = (
      <>
        <Lake t={t} dive={1 - smooth(win(t, POP - 0.3, POP))} foam={{ c: [0, 0.2], r: 1.7, k: 0.9 * win(b, -0.05, 0.1) }} ring={b > 0 ? { c: [-0.3, 0.2], r: 0.4 + 2.2 * b, a: 0.16 * Math.exp(-b * 2), w: 0.4 } : undefined} />
        <group position={[0.35, sink, -0.7]} rotation={[0.2, -0.2, 0.1 * a]}><Auto color="#ff3b2e" lamps={2} win={[0, 0]} /></group>
        <group position={[lerp(-0.95, -0.48, up), y - 0.62 + hop, 0.35]} rotation={[0, 0, lerp(0.5, 0, up)]}>
          <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: 0.35, scale: P, pose: { ...swim(t, 2.6), mouth: b > 0 ? 0.95 : 0.05, blink: b > 0 && b < 0.2 ? 0.7 : 0, lookY: b > 0 ? 0.3 : 1, squash: b > 0 ? 1 + 0.14 * ring(b, 2.6, 3) : 1.12 } }} />
        </group>
        <group position={[lerp(1.0, 0.52, up), y - 0.92 + (b > 0.18 ? 0.3 + hop * 0.6 : 0), 0.05]} rotation={[0, 0, lerp(-0.4, 0, up)]}>
          <Actor t={t} a={{ who: "lemon", at: [0, 0, 0], spin: -0.3, scale: P * 0.95, visible: t < POP + 0.02, pose: { ...swim(t, 3.3, 1), fear: 1, mouth: 0.1, lookY: 1, squash: 1.1 } }} />
        </group>
        <Bubbles t={t} at={[-0.5, -2.6, 0.2]} n={100} w={1.6} h={2.8} size={0.07} />
        <Spray t={t} drops={POPS} life={1.4} floor={-0.1} />
        <Cut t={t} amp={1 + 1.2 * hit(b, 0.8)} />
      </>
    );
  } else if (t < LAST) {
    // the scientist, the jetty, and an awful lot of cars
    const a = t - REAL;
    const k = glide(t, REAL, LAST);
    const w = t - WINS;
    c = near(kcam([lerp(-2.0, 0.5, k), lerp(0.5, 0.45, k), lerp(9.6, 8.0, k)], [lerp(0.6, 0.1, k), lerp(-0.6, 0.1, k), 0], 50));
    shake = handheld(t, 0.016, 0.3);
    const COL = ["#ffcf33", "#36b6ff", "#ff5a8a", "#8be04e", "#ff8a2b", "#b58bff"];
    body = (
      <>
        <Lake t={t} />
        <Jetty x={-1.55} z={0.4} len={3.4} />
        {Array.from({ length: 8 }).map((_, i) => {
          const u = a - i * 0.42 + 0.7;
          if (u < 0) return null;
          const fall = Math.min(1, u / 0.5);
          const yy = u < 0.5 ? lerp(3.4, -0.5, fall * fall) : -0.5 - 1.15 * (u - 0.5) + 0.25 * Math.exp(-(u - 0.5) * 3) * Math.sin((u - 0.5) * 9);
          const x = [1.5, 0.3, 2.0, 0.9][i % 4];
          return (
            <group key={i}>
              <group position={[x, Math.max(-5.7 + 0.5 * (i % 3), yy), -0.5 - 0.9 * (i % 3)]} rotation={[0.5 - 0.3 * Math.min(1, u), -0.4 + 0.5 * hash(i), 0.25 * (hash(i * 3) - 0.5)]} scale={0.72}><Auto color={COL[i % 6]} win={[0, 0]} lamps={1.6} /></group>
              <Spray t={u} drops={crown(34, [x, 0, -0.5 - 0.9 * (i % 3)], 0.6, 4.2, 1.5, 0.045, 0.45, 0.1, i * 7)} life={1.3} floor={-0.1} />
              {u > 0.5 && <Bubbles t={t + i} at={[x, Math.max(-5.2, yy + 0.4), -0.5 - 0.9 * (i % 3)]} n={18} w={0.7} h={2.4} size={0.055} seed={i * 5} />}
            </group>
          );
        })}
        <group position={[-0.72, 0.42, 0.75]}>
          <Actor t={t} a={{ who: "lime", at: [0, 0, 0], spin: lerp(0.75, 0.25, spring01(w, 2, 0.6)), scale: P * 1.05, pose: { mouth: w > 0 ? 0.75 : 0.25, lookX: w > 0 ? 0 : 0.8, lookY: w > 0 ? 0 : -0.6, handL: [-0.2, -0.1, 0.56], handR: w > 0 ? [0.72, 0.42, 0.25, spring01(w, 2.6, 0.5)] : [0.12 + 0.05 * Math.sin(t * 20), -0.02 + 0.04 * Math.sin(t * 27), 0.62], squash: 1 + 0.09 * ring(w, 3, 4) } }} />
          <Goggles y={0.87 * 1.05} spin={lerp(0.75, 0.25, spring01(w, 2, 0.6))} />
          <group position={[Math.sin(0.5) * 0.44 - 0.12, 0.6, 0.44]} rotation={[-0.5, 0.5, 0]}><mesh castShadow><boxGeometry args={[0.26, 0.34, 0.02]} /><meshStandardMaterial color="#8a5a30" /></mesh><mesh position={[0, -0.01, 0.013]}><boxGeometry args={[0.22, 0.28, 0.01]} /><meshStandardMaterial color="#ffffff" /></mesh></group>
        </group>
        <Cut t={t} />
      </>
    );
  } else {
    // he did get the door open
    const a = t - LAST;
    const k = glide(t, LAST, DUR);
    const b = t - TIP;
    const x = lerp(1.15, 0.12, spring01(a, 0.55, 1));
    const tip = clamp01(b / 0.4) ** 2;
    const dx = 0.05;
    c = near(kcam([lerp(-0.5, 0.15, k), lerp(1.35, 1.15, k), lerp(4.8, 4.1, k)], [0.0, 0.3, 0], 47));
    shake = handheld(t, 0.014, 0.3);
    const [ex] = dart(t, 5, 0.6);
    const y = wave(x, t) + 0.05;
    body = (
      <>
        <Lake t={t} clip={FRONT} ring={b > 0.35 ? { c: [0.3, 0.4], r: 2 * (b - 0.35), a: 0.14, w: 0.35 } : undefined} />
        <group position={[-0.72, wave(-0.7, t) - 0.52, -0.35]}>
          <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: 0.75, scale: P, pose: { ...swim(t, 1.1), mouth: b > 0.3 ? 0.9 : 0.1, blink: b > 0 ? 0 : 0.35, lookX: 0.8, tilt: 0.04 * Math.sin(t * 2) } }} />
        </group>
        <group position={[x + dx, y - 0.6 * tip, 0.35]} rotation={[0, 0.1, 0.06 * Math.sin(t * 2.6) - 1.7 * tip]}>
          <group rotation={[0, 0.0, Math.PI / 2]}><group rotation={[Math.PI / 2, 0, 0]}><Door side={1} color="#ff3b2e" window={0} /></group></group>
          <group position={[0, 0.05, 0.1]}>
            <Actor t={t} a={{ who: "lemon", at: [0, 0, 0], spin: -0.12, scale: P * 0.95, pose: { mouth: b > 0 ? 0.9 : Math.max(0.3, talk(t, L("lem"))), fear: b > 0 ? 1 : 0, blink: b > 0 ? 0 : 0.3, lookX: b > 0 ? 0 : -0.3 + 0.2 * ex, handL: b > 0 ? undefined : [-0.46, -0.24, 0.26], handR: b > 0 ? undefined : [0.46, -0.24, 0.26], armsUp: b > 0 ? 1 : 0, flail: b > 0 ? 1 : 0, phase: t * 40, squash: 1 + 0.1 * ring(a - 0.2, 2.4, 3) } }} />
          </group>
        </group>
        <Spray t={t} drops={TIPS} life={1.2} floor={-0.1} />
        <Bubbles t={t} at={[0.3, -1.4, 0.2]} n={22} w={0.8} h={1.4} />
        <Cut t={t} />
      </>
    );
  }
  return (
    <>
      <CameraRig c={c} shake={shake} />
      <Exposure value={0.98} />
      {body}
    </>
  );
};
const easeSnap = (x: number) => x * x * (3 - 2 * x);
const Goggles: React.FC<{ y: number; spin: number }> = ({ y, spin }) => (
  <group rotation={[0, spin, 0]} position={[0, y * 0.795, 0]} scale={1.05}>
    {[-1, 1].map((s) => <mesh key={s} position={[s * 0.1, 0.18, 0.31]} rotation={[-0.5, s * 0.2, 0]}><torusGeometry args={[0.075, 0.018, 10, 24]} /><meshStandardMaterial color="#20242c" roughness={0.4} /></mesh>)}
    <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2 - 0.12, 0, 0]}><torusGeometry args={[0.3, 0.014, 8, 40]} /><meshStandardMaterial color="#20242c" /></mesh>
  </group>
);
