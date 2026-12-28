import { CameraRig, Cam, Exposure } from "../core/rig";
import { DustPuff } from "../hop/props";
import { Actor, ActorDef } from "../kit/actor";
import { V3, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { Chunks, Puffs, fireball, flame } from "../kit/fx";
import { add3, dart, glide, handheld, hit, ring, spring01, talk, windup } from "../kit/motion";
import { Drop, Spray } from "../kit/sea";
import { lineAt } from "../kit/v2";
import { AGAIN, ASK, BIG, BOOM, CALL, CUPS, DUR, FLEE, GOT, HEAT, LAST, LEAVE, NO, OIL, OUT, PEEK, POUR, SHUT, SLIDE, STEAM, VO } from "./timeline";
import { Front, ISLE, Jug, Kitchen, Knob, Lid, Mug, Mugs, Pan, PanFire, Phone } from "./world";

const P = 0.92;
const TAU = Math.PI * 2;
const near = (c: Cam, n = 0.05): Cam => ({ ...c, near: n, far: 200 });
const L = (id: string) => lineAt(VO, id);
const HOB: V3 = [0, ISLE + 0.03, 0.14];
const FIRE: V3 = [0, ISLE + 0.12, 0.14];
const soot = (k: number) => ({ bodyColor: ["#ffd23f", "#f0c43c", "#cfa838", "#7a6330", "#3d3222"][Math.min(4, Math.round(k * 4))] });
const sootP = (k: number) => ({ bodyColor: ["#ff7000", "#ee6a08", "#cf5c0c", "#8d4512", "#4a2a14"][Math.min(4, Math.round(k * 4))] });
const POURED: Drop[] = Array.from({ length: 110 }).map((_, i) => ({ p: [0.3 + 0.05 * hash(i), 1.2, 0.12 + 0.1 * (hash(i * 3) - 0.5)], v: [-0.55 - 0.3 * hash(i * 5), 0.25 * hash(i * 7), 0.12 * (hash(i * 9) - 0.5)], t0: POUR + 0.5 * hash(i * 11), s: 0.02 + 0.028 * hash(i * 13) }));
const Smoke: React.FC<{ t: number; at: V3; k?: number; s?: number; c?: string }> = ({ t, at, k = 1, s = 1, c = "#5a5050" }) => <>{[0, 1, 2, 3].map((i) => { const u = (t * 0.7 + i / 4) % 1; return <group key={i} position={[at[0] + 0.06 * Math.sin(t * 2 + i * 2), at[1] + 0.7 * s * u, at[2]]}><DustPuff k={0.12 + 0.86 * u} count={4} spread={0.2 * s} size={0.34 * s} lift={0.4} color={c} opacity={0.5 * k} seed={i + 2} /></group>; })}</>;
/** burning oil: a drop with a tail of flame */
const Embers: React.FC<{ a: number; at: V3; n: number; t: number }> = ({ a, at, n, t }) => {
  const l = Array.from({ length: n }).flatMap((_, i) => {
    const th = hash(i * 3 + 2) * TAU, sp = 1.0 + 1.5 * hash(i * 5), up = 2.2 + 2.2 * hash(i * 7);
    const f = (u: number): V3 => [at[0] + Math.cos(th) * sp * u, Math.max(0.04, at[1] + up * u - 3.4 * u * u), at[2] + Math.sin(th) * sp * 0.75 * u];
    return [0, 0.045, 0.09].map((d, j) => ({ p: f(Math.max(0, a - d)), r: (0.1 - 0.024 * j) * (0.7 + 0.6 * hash(i * 9)) * (1 + 0.25 * Math.sin(t * 30 + i)), heat: 1 - 0.25 * j, o: 1, s: hash(i + j * 3) }));
  });
  return a <= 0 ? null : <Puffs t={t} list={l} max={n * 3} hot={1} />;
};

export const PanScene: React.FC<{ t: number }> = ({ t }) => {
  let c: Cam;
  let shake: V3 = [0, 0, 0];
  let expo = 0.96;
  let body: React.ReactNode;
  const panic = (o: number): ActorDef["pose"] => ({ fear: 1, mouth: 0.9, flail: 0.8, phase: t * 32 + o, tilt: 0.07 * Math.sin(t * 15 + o), squash: 1 + 0.05 * Math.sin(t * 19 + o) });
  if (t < GOT) {
    // frame 0: a metre of flame and nobody in charge
    const k = glide(t, 0, GOT);
    c = near(kcam(lerpV([0.55, 1.05, 4.0], [-0.12, 0.98, 3.4], k), [0, lerp(0.98, 0.92, k), 0], 50));
    shake = handheld(t, 0.022, 0.9);
    const see = spring01(t - ASK, 2.8, 0.5);
    body = (
      <>
        <Kitchen t={t} fire={0.7} />
        <Pan at={HOB} ring={1} handle={-0.7} />
        <PanFire t={t} at={FIRE} k={1} h={1.3 + 0.25 * Math.sin(t * 3)} />
        <Actor t={t} a={{ who: "pip", at: [-0.68, 0, -0.42], spin: 0.4, scale: P, pose: { ...panic(0), lookX: 0.5, lookY: 0.3 } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.68, 0, -0.42], spin: lerp(-0.4, 0.45, see), scale: P * 0.96, pose: { fear: 1 - 0.6 * see, mouth: 0.8, flail: 0.8 * (1 - see), phase: t * 34, lookX: lerp(-0.5, 0.9, see), lookY: -0.1, handR: [0.72, -0.12, 0.35, clamp01(see)], squash: 1 + 0.04 * Math.sin(t * 17) } }} />
        <Jug at={[1.02, ISLE + 0.19, 0.12]} fill={1} />
      </>
    );
  } else if (t < STEAM) {
    // the worst idea in the kitchen
    const a = t - GOT;
    const b = t - BOOM;
    const k = glide(t, GOT, STEAM);
    const up = spring01(a, 2.4, 0.6);
    const tip = smooth(win(t, POUR - 0.1, POUR + 0.22));
    const jp = lerpV([1.02, ISLE + 0.19, 0.12], [0.46, 1.24, 0.12], clamp01(up));
    c = near(kcam([lerp(0.2, -0.1, k), lerp(1.0, 0.95, k) - 0.05 * clamp01(b * 6), lerp(3.3, 2.95, k) + 1.5 * (b > 0 ? 1 - Math.exp(-b * 6) : 0)], [0.02, lerp(0.95, 1.2, clamp01(b * 4)), 0], 50));
    shake = add3(handheld(t, 0.018, 0.4 + 5 * hit(b, 0.6)), [0, 0.1 * ring(b, 8, 5), 0]);
    const fly = b > 0 ? 1 - Math.exp(-b * 7) : 0;
    expo = 0.96 + 0.25 * hit(b, 0.3);
    body = (
      <>
        <Kitchen t={t} fire={b > 0 ? 1 : 0.7} soot={0.5 * fly} />
        <Pan at={HOB} ring={1} handle={-0.7} />
        {b < 0.05 && <PanFire t={t} at={FIRE} k={1 - 0.5 * win(t, POUR + 0.35, BOOM)} h={1.0} />}
        {b < 0 && <Spray t={t} drops={POURED} g={4.2} life={0.75} floor={ISLE + 0.09} color="#7fd0ff" />}
        {b > 0 && <Puffs t={t} max={56} list={fireball(b * 1.25, [0, ISLE + 0.1, 0.1], 1.55, 54, 3, 1.15, 1.5)} hot={1} smoke="#7a675c" />}
        {b > 0 && <pointLight position={[0, 1.5, 1.2]} color="#ffa040" intensity={40 * Math.exp(-b * 2)} distance={12} />}
        <Embers a={b * 1.1} at={FIRE} n={22} t={t} />
        <Actor t={t} a={{ who: "pip", at: [-0.68 - 0.35 * fly, 0.2 * fly, -0.42 - 0.35 * fly], spin: 0.4, scale: P, pose: b > 0 ? { ...panic(0), armsUp: 1, tilt: 0.35 * fly } : { fear: 1, mouth: 0.95, handR: [0.75, 0.3, 0.4, tip], lookX: 0.8, lookY: 0.4 } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.68 + 0.4 * fly, 0.28 * fly, -0.42 - 0.35 * fly], spin: -0.35, scale: P * 0.96, fx: b > 0.05 ? soot(0.5) : undefined, pose: b > 0 ? { ...panic(2), armsUp: 1, tilt: -0.4 * fly } : { mouth: Math.max(0.5, talk(t, L("got"))), handL: [-0.3, 0.52, 0.55, clamp01(up)], handR: [0.12, 0.62, 0.55, clamp01(up)], lookX: -0.6, lookY: 0.2, squash: 1 + 0.09 * ring(a, 3, 4) } }} />
        <group position={b > 0 ? [0.46 + 2.2 * b, 1.24 + 2.4 * b, 0.12 + 1.6 * b] : jp} rotation={[0, 0, 1.75 * tip + (b > 0 ? 9 * b : 0)]}><Jug at={[0, 0, 0]} fill={1 - win(t, POUR, POUR + 0.5)} /></group>
      </>
    );
  } else if (t < OIL) {
    // one cup in, seventeen hundred out
    const a = t - STEAM;
    const b = t - CUPS;
    const k = glide(t, STEAM, OIL);
    const rise = smooth(win(b, 0.1, 1.0));
    const pull = smooth(win(t, CUPS - 0.05, CUPS + 0.55));
    c = near(kcam([lerp(0.35, -0.2, k), lerp(0.8, 1.35, pull), lerp(1.9, 1.7, win(a, 0, CUPS - STEAM)) + 3.1 * pull], [0, lerp(0.7, 1.05, pull), 0], 48));
    shake = handheld(t, 0.014, 0.3 + 1.6 * hit(b, 0.9));
    body = (
      <>
        <Kitchen t={t} fire={0.1} soot={0.35} />
        <Actor t={t} a={{ who: "pip", at: [-0.62, 1.12 * rise, -0.42 + 0.5 * rise], spin: 0.3, scale: P, fx: sootP(0.25), pose: { mouth: b > 0 ? 0.85 : 0.2, fear: b > 0 ? 1 : 0, lookX: 0.5, lookY: b > 0 ? 0.3 : -0.4, armsUp: b > 0 ? 0.8 : 0, flail: b > 0 ? 0.6 : 0, phase: t * 30, tilt: 0.1 * Math.sin(b * 9) * rise } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.62, 1.2 * rise, -0.42 + 0.5 * rise], spin: -0.3, scale: P * 0.96, fx: soot(0.5), pose: { mouth: b > 0 ? 0.85 : 0.1, fear: b > 0 ? 1 : 0, lookX: -0.5, lookY: b > 0 ? 0.3 : -0.4, armsUp: b > 0 ? 0.9 : 0, flail: b > 0 ? 0.6 : 0, phase: t * 33, tilt: 0.1 * Math.sin(b * 8 + 2) * rise } }} />
        <Mug at={[0, ISLE + 0.12 + 0.015 * Math.sin(t * 40) * smooth(win(t, CUPS - 0.5, CUPS)), 0.2]} s={1.9 * (1 + 0.16 * smooth(win(t, CUPS - 0.35, CUPS)))} />
        {b < 0 && <Smoke t={t} at={[0, ISLE + 0.26, 0.2]} s={0.5} c="#ffffff" k={0.8} />}
        <Mugs a={b} from={[0, ISLE + 0.2, 0.2]} />
      </>
    );
  } else if (t < OUT) {
    // the same bang from the floor, slowly, so you can see the oil
    const a = 0.24 + (t - OIL) * 0.46;
    const k = glide(t, OIL, OUT);
    c = near(kcam([lerp(-1.3, 0.9, k), lerp(0.42, 0.5, k), lerp(4.5, 4.2, k)], [0, lerp(1.1, 1.25, k), 0], 54));
    shake = handheld(t, 0.018, 0.6);
    body = (
      <>
        <Kitchen t={t} fire={1} soot={0.5} />
        <Pan at={[0, HOB[1] + 0.35 * Math.sin(Math.min(1, a) * 3), 0.14]} rot={[0.25 * a, 0, 0.6 * a]} ring={0.5} handle={-0.7} />
        <Puffs t={t * 0.42} max={64} list={fireball(a, [0, ISLE + 0.2, 0], 1.25, 62, 9, 1.45, 1.05)} hot={0.95} smoke="#7a675c" />
        <pointLight position={[0, 1.5, 1.4]} color="#ff9a3a" intensity={26} distance={12} />
        <Embers a={a * 1.15} at={FIRE} n={46} t={t} />
        <Actor t={t * 0.6} a={{ who: "pip", at: [-1.0 - 0.35 * a, 0.45 * Math.sin(Math.min(1, a * 1.1) * 3), 0.35], spin: 0.6, scale: P, fx: sootP(0.25), pose: { ...panic(0), armsUp: 1, tilt: 0.5 * a, flail: 0.4, phase: t * 13 } }} />
        <Actor t={t * 0.6} a={{ who: "lemon", at: [1.0 + 0.4 * a, 0.6 * Math.sin(Math.min(1, a * 1.1) * 3), 0.3], spin: -0.6, scale: P * 0.96, fx: soot(0.5), pose: { ...panic(2), armsUp: 1, tilt: -0.7 * a, flail: 0.4, phase: t * 14 } }} />
        <Chunks a={a} at={[0.1, 1, 0.4]} n={26} v={1.6} up={2.4} g={5} size={0.035} color="#bfe6ff" />
      </>
    );
  } else if (t < NO) {
    // carrying it out: the flame leans straight back into your face
    const a = t - OUT;
    const x = -1.9 + 2.0 * a;
    const k = glide(t, OUT, NO);
    c = near(kcam([x + lerp(0.75, 0.15, k), lerp(0.95, 0.88, k), lerp(4.0, 3.5, k)], [x + 0.18, 0.86, 0], 50));
    shake = handheld(t, 0.022, 0.9);
    const st = t * TAU * 2.6;
    const px = x + 0.68, py = 0.7 + 0.04 * Math.abs(Math.sin(st));
    body = (
      <>
        <Kitchen t={t} fire={0.8} soot={0.6} isle={false} />
        <Actor t={t} a={{ who: "lemon", at: [x, 0, 0], spin: 1.12, scale: P * 0.96, fx: soot(0.5), pose: { run: 0.9, stride: st, mouth: Math.max(0.5, talk(t, L("out"))), fear: a > 0.75 ? 1 : 0.1, handL: [-0.2, -0.02, 0.72], handR: [0.2, -0.02, 0.72], pitch: -0.08, lookY: 0.2, lookX: a > 0.75 ? 0 : -0.5 } }} />
        <Pan at={[px, py, 0.2]} rot={[0, 0, 0.06 * Math.sin(st)]} handle={-1.57} />
        <PanFire t={t} at={[px, py + 0.09, 0.2]} k={1} h={1.15} lean={[-0.85 - 0.15 * Math.sin(t * 6), 0.1]} />
        {Array.from({ length: 7 }).map((_, i) => { const dx = -1.4 + i * 0.42; const on = win(px - dx, 0.1, 0.25); return on > 0 ? <Puffs key={i} t={t} max={8} list={flame(t, [dx, 0.02, 0.35 + 0.25 * (hash(i) - 0.5)], 0.2 * on, 0.36 * on, 8, i * 9)} hot={0.95} /> : null; })}
        <Actor t={t} a={{ who: "pip", at: [x - 1.0, 0, -0.35], spin: 1.1, scale: P, fx: sootP(0.25), pose: { run: 1, stride: st + 1, fear: 1, mouth: 0.9, handR: [0.45, 0.35, 0.6], lookX: 0.2 } }} />
      </>
    );
  } else if (t < AGAIN) {
    const second = t >= LEAVE;
    const lidK = smooth(win(t, SLIDE + 0.05, SLIDE + 0.62));
    const off = spring01(t - HEAT - 0.12, 3, 0.7);
    const drop = spring01(t - SLIDE - 0.6, 5, 0.5);
    const fire = 1 - smooth(win(t, SLIDE + 0.3, SLIDE + 0.72));
    const lidX = lerp(-1.0, 0, lidK);
    const peek = smooth(win(t, PEEK - 0.3, AGAIN));
    if (!second) {
      const k = glide(t, NO, LEAVE);
      c = near(kcam([lerp(0.7, -0.25, k), lerp(1.4, 1.25, k), lerp(3.4, 2.65, k)], [0, lerp(0.86, 0.76, k), 0], 48));
      shake = handheld(t, 0.014, 0.4 + 1.2 * hit(t - SLIDE - 0.62, 0.3));
    } else {
      const k = glide(t, LEAVE, AGAIN);
      c = near(kcam([lerp(-0.4, 0.25, k), lerp(1.0, 0.86, k), lerp(3.0, 2.15, k)], [lerp(0, 0.14, k), lerp(0.82, 0.78, k), 0], 46));
      shake = handheld(t, 0.008, 0.15);
    }
    const [dx] = dart(t, 2, 0.45);
    const no = win(t, NO, NO + 0.6);
    body = (
      <>
        <Kitchen t={t} fire={0.6 * fire} soot={0.6} />
        <Pan at={HOB} ring={1 - clamp01(off)} handle={-0.75} />
        <PanFire t={t} at={FIRE} k={fire} h={1.0} />
        <group position={[-0.62, ISLE + 0.04, 0.4]} rotation={[-Math.PI / 2, 0, 0]}><Knob at={[0, 0, 0]} on={1 - clamp01(off)} s={1.7} /></group>
        {lidK > 0 && <Lid at={[lidX, ISLE + 0.14 - 0.41 + 0.18 * (1 - clamp01(drop)) * (lidK > 0 ? 1 : 0) + 0.13 * peek, 0.14 - 0.03 * peek]} rot={[-0.5 * peek, 0, 0.02 * ring(t - SLIDE - 0.62, 9, 6)]} />}
        {fire < 0.5 && <Smoke t={t} at={[0.28, ISLE + 0.16, 0.2]} s={0.55} k={0.7 * (1 - fire)} />}
        <Actor t={t} a={{ who: "pip", at: [-0.68, 0, -0.42], spin: second ? 0.35 : 0.3, scale: P, fx: sootP(0.25), pose: { mouth: second ? 0.12 : 0.45, fear: second ? 0 : 0.35 * (1 - lidK), blink: second ? 0.2 : 0, lookX: second ? 0.9 * smooth(win(t, PEEK - 0.7, PEEK - 0.5)) : 0.3, lookY: second ? -0.2 : -0.3, handR: t < HEAT - 0.1 ? [0.85, 0.12, 0.42] : t < SLIDE - 0.05 ? [0.12, -0.28, 0.82] : [lerp(0.0, 0.62, lidK), 0.02, 0.6, second ? 0 : 1], squash: 1 + 0.06 * ring(t - NO, 3, 4) } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.68 - 0.1 * peek, 0, -0.42], spin: -0.35, scale: P * 0.96, fx: soot(0.5), pose: second ? { mouth: 0.08 + 0.2 * peek, blink: 0.35 * (1 - peek), lookX: -0.5 + 0.4 * dx * (1 - peek), lookY: -0.45, handL: [-0.52, lerp(-0.12, 0.05, peek), lerp(0.35, 0.62, smooth(win(t, LEAVE + 0.7, PEEK - 0.2)))], tilt: 0.12 * peek, squash: 1 + 0.02 * Math.sin(t * 5) } : { mouth: 0.5, fear: 0.7 * (1 - lidK), lookX: -0.5, lookY: -0.2, handL: [-0.72, 0.0 + 0.25 * no, 0.35, 1 - win(t, NO + 0.5, NO + 0.8)], cover: 0.5 * win(t, NO + 0.6, NO + 0.9) * (1 - lidK) } }} />
      </>
    );
  } else if (t < BIG) {
    // told you
    const a = t - AGAIN;
    const k = glide(t, AGAIN, BIG);
    c = near(kcam([lerp(0.35, 0.0, k), 0.95, lerp(2.7, 3.2, k)], [0.1, 1.0, 0], 50));
    shake = handheld(t, 0.018, 0.5 + 4 * hit(a, 0.5));
    const fly = 1 - Math.exp(-a * 7);
    body = (
      <>
        <Kitchen t={t} fire={0.9} soot={0.7} />
        <Pan at={HOB} ring={0} handle={-0.75} />
        <Puffs t={t} max={30} list={fireball(a * 1.5, [0.1, ISLE + 0.1, 0.05], 0.8, 28, 12, 1.5, 1.1)} hot={1} smoke="#7a675c" />
        <PanFire t={t} at={FIRE} k={clamp01(a * 4)} h={1.15} />
        <Lid at={[0.25 + 1.0 * a, ISLE + 0.4 + 3.3 * a - 4 * a * a, 0.3 + 0.5 * a]} rot={[7 * a, 0, 5 * a]} />
        <Actor t={t} a={{ who: "pip", at: [-0.72 - 0.15 * fly, 0, -0.45], spin: 0.45, scale: P, fx: sootP(0.25), pose: { mouth: 0.6 * Math.exp(-a * 3) + 0.05, fear: Math.exp(-a * 4), blink: 0.45 * smooth(win(a, 0.4, 0.6)), lookX: 0.8, armsUp: 0.8 * Math.exp(-a * 5) } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.7 + 0.16 * fly, 0.18 * Math.sin(Math.min(1, a / 0.35) * Math.PI), -0.5], spin: -0.1, scale: P * 0.96, fx: soot(a > 0.12 ? 1 : 0.5), pose: { mouth: a < 0.5 ? 0.9 : 0.1, fear: a < 0.5 ? 1 : 0, blink: a > 0.55 && a < 0.7 ? 1 : 0, spread: Math.exp(-a * 3), lookY: 0.1, squash: 1 - 0.14 * ring(a, 3, 4) } }} />
        {a > 0.3 && <Smoke t={t} at={[0.84, 1.15, -0.45]} s={0.7} />}
      </>
    );
  } else if (t < FLEE) {
    // now it is the kitchen's problem
    const a = t - BIG;
    const g = smooth(win(a, 0, 0.8));
    const k = glide(t, BIG, FLEE);
    c = near(kcam([lerp(-0.3, 0.3, k), lerp(0.9, 1.0, k), lerp(3.5, 4.6, k)], [0, lerp(1.05, 1.25, k), 0], 52));
    shake = handheld(t, 0.026, 1.1);
    body = (
      <>
        <Kitchen t={t} fire={1} soot={0.85} />
        <Pan at={HOB} ring={0} handle={-0.75} />
        <PanFire t={t} at={FIRE} k={1} h={1.6} />
        <Puffs t={t} max={90} list={[...flame(t, [-2.1, 1.3, -2.2], 0.6 * g, 1.7 * g, 22, 4), ...flame(t, [-0.6, 1.3, -2.2], 0.5 * g, 1.5 * g, 18, 33), ...flame(t, [1.6, 1.7, -2.2], 0.65 * g, 1.6 * g, 22, 61), ...flame(t, [0, 2.4, -0.35], 0.6 * g, 1.2 * g, 14, 77)]} hot={0.95} />
        <pointLight position={[0, 2, -1.2]} color="#ff8a30" intensity={24 * g} distance={12} />
        <Actor t={t} a={{ who: "pip", at: [-0.7, 0, 0.75], spin: 0.3, scale: P, fx: sootP(0.5), pose: { ...panic(0), flail: 0.3, handR: [0.7, 0.2, 0.35] } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.68, 0, 0.75], spin: -0.4, scale: P * 0.96, fx: soot(1), pose: { ...panic(2), flail: 0.3, clasp: 0.6 } }} />
      </>
    );
  } else if (t < LAST) {
    // out, door, phone
    const a = t - FLEE;
    const z = (d: number) => lerp(-2.0, 1.0, spring01(a - d, 1.0, 1));
    const shut = smooth(win(t, SHUT - 0.22, SHUT));
    const b = t - SHUT;
    const call = spring01(t - CALL, 2.4, 0.5);
    const k = glide(t, FLEE, LAST);
    c = near(kcam([lerp(1.1, -0.1, k), lerp(0.8, 0.86, k), lerp(5.6, 5.2, k)], [0, lerp(1.05, 0.98, k), 0], 50));
    shake = add3(handheld(t, 0.02, 0.6), [0, 0.07 * ring(b, 7, 6), 0]);
    const run = 1 - smooth(win(a, 0.55, 0.95));
    body = (
      <>
        <Front t={t} open={1 - shut} fire={1 - 0.25 * shut} />
        <Actor t={t} a={{ who: "pip", at: [-0.5 * clamp01(z(0) + 1), 0, z(0)], spin: 0.12, scale: P * 0.95, fx: sootP(0.5), pose: { run, stride: t * TAU * 3.1, fear: 1 - clamp01(call), mouth: 0.75, handL: [-0.52, 0.12, 0.42, clamp01(call)], pitch: 0.15 * run, squash: 1 + 0.06 * ring(b, 4, 4) } }} />
        {call > 0.1 && <group position={[-0.5 - 0.47, 0.86, 1.0 + 0.36]} rotation={[0, 0.5, 0.2]} scale={1.1}><Phone /></group>}
        <Actor t={t} a={{ who: "lemon", at: [0.55 * clamp01(z(0.16) + 1), 0, z(0.16) - 0.1], spin: -0.12, scale: P * 0.92, fx: soot(1), pose: { run, stride: t * TAU * 3.5 + 1, fear: run, mouth: 0.6, pitch: 0.15 * run, squash: 1 + 0.06 * ring(b, 4, 4) } }} />
        <Smoke t={t} at={[0.62, 1.15, 0.9]} s={0.7} />
        <group position={[0.4, 0.1, -1.2]}><DustPuff k={b > 0 ? win(b, 0, 0.7) : 0} count={7} spread={0.8} size={0.4} color="#cbbfae" opacity={0.6} /></group>
      </>
    );
  } else {
    const a = t - LAST;
    const k = glide(t, LAST, DUR);
    c = near(kcam([lerp(-0.4, 0.1, k), 0.9, lerp(4.7, 3.95, k)], [0.03, 0.84, 0.5], 48));
    shake = handheld(t, 0.01, 0.2);
    const turn = spring01(a, 2.2, 0.55);
    const end = L("lem").end;
    const look = smooth(win(t, end + 0.12, end + 0.3));
    const menu = windup(a - 0.05, 0.14, 0.14, 2.4, 0.5);
    body = (
      <>
        <Front t={t} open={0} fire={0.75} blue={1} />
        <Actor t={t} a={{ who: "pip", at: [-0.52, 0, 0.9], spin: lerp(0.15, 0.6, look), scale: P * 0.95, fx: sootP(0.5), pose: { mouth: 0.06, blink: 0.35 + 0.25 * look, lookX: 0.9 * look, lookY: 0.05, squash: 1 + 0.015 * Math.sin(t * 5) } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.5, 0, 0.85], spin: lerp(0.1, -0.45, turn), scale: P * 0.93, fx: soot(1), pose: { mouth: Math.max(0.3, talk(t, L("lem"))), lookX: -0.6, handR: [-0.05, -0.3, 0.6, clamp01(menu)], blink: t > end + 0.45 && t < end + 0.58 ? 1 : 0, tilt: 0.09 * turn, squash: 1 + 0.08 * ring(a, 3, 4) } }} />
        <group position={[0.2, 0.36 + 0.1 * clamp01(menu), 1.4]} rotation={[-0.15, -0.2, 0.06]} scale={clamp01(menu)}>
          <mesh castShadow><boxGeometry args={[0.3, 0.4, 0.012]} /><meshStandardMaterial color="#fff4dc" roughness={0.8} /></mesh>
          <mesh position={[0, 0.13, 0.008]}><boxGeometry args={[0.24, 0.07, 0.004]} /><meshStandardMaterial color="#e5261f" /></mesh>
          {[0, 1, 2, 3].map((i) => <mesh key={i} position={[-0.03, 0.04 - i * 0.055, 0.008]}><boxGeometry args={[0.17 - 0.03 * (i % 2), 0.018, 0.003]} /><meshStandardMaterial color="#7a6a58" /></mesh>)}
        </group>
        <Smoke t={t} at={[0.55, 1.1, 0.8]} s={0.7} />
      </>
    );
  }
  return (
    <>
      <CameraRig c={c} shake={shake} />
      <Exposure value={expo} />
      {body}
    </>
  );
};
