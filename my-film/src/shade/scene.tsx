import { CameraRig, Cam, Exposure } from "../core/rig";
import { Mug } from "../pan/world";
import { Actor, ActorDef } from "../kit/actor";
import { V3, cam as kcam, clamp01, hash, lerp, lerpV, smooth, win } from "../kit";
import { glide, handheld, ring, spring01, talk } from "../kit/motion";
import { BOX, Chair, RM, Room } from "../kit/room";
import { lineAt } from "../kit/v2";
import { ALL, BACK, CLICK, DARK, DOES, DUR, IDEA, JOKES, LEM, LIFE, MORN, PEEL, TURN, UP, VO, WORSE } from "./timeline";

const P = 0.92;
const WALL = -1.8;
const near = (c: Cam): Cam => ({ ...c, near: 0.05, far: 200 });
const L = (id: string) => lineAt(VO, id);
const wallC = { a: "#5fb8b2", b: "#54aca7" };
const laugh = (t: number, o: number): ActorDef["pose"] => ({ mouth: 0.75 + 0.25 * Math.sin(t * 19 + o), blink: 0.85, squash: 1 + 0.06 * Math.sin(t * 19 + o), pitch: -0.16 + 0.08 * Math.sin(t * 9 + o), clasp: 0.5 });
const Ink: React.FC<{ t: number; a: Omit<ActorDef, "who">; eyes?: number; flat?: boolean }> = ({ t, a, eyes = 1, flat }) => <Actor t={t} a={{ who: "pip", ink: { eyes, flat }, ...a }} />;
const Mic: React.FC = () => <group position={[0, 0.06, 0.1]} rotation={[-0.4, 0, 0]}><mesh geometry={BOX} material={RM.black} scale={[0.04, 0.2, 0.04]} /><mesh position={[0, 0.13, 0]} material={RM.brass}><sphereGeometry args={[0.055, 20, 14]} /></mesh></group>;
const mug = <group position={[0, 0.05, 0.1]}><Mug at={[0, 0, 0]} s={1.7} /></group>;

export const ShadeScene: React.FC<{ t: number }> = ({ t }) => {
  let c: Cam;
  let shake: V3 = handheld(t, 0.011);
  let expo = 0.98;
  let body: React.ReactNode;
  if (t < UP) {
    // frame 0: Pip stands still. the thing on the wall is waving at you.
    const look = smooth(win(t, TURN - 0.1, TURN + 0.14)) * (1 - smooth(win(t, BACK, BACK + 0.2)));
    const caught = t > TURN - 0.02 && t < BACK + 0.16;
    const w = caught ? 0 : 1;
    const eyes = smooth(win(t, BACK + 0.12, BACK + 0.26));
    const k = glide(t, 0, UP);
    c = near(kcam(lerpV([-0.1, 1.14, 4.3], [0.14, 1.24, 3.6], k), [lerp(0.0, 0.1, k), lerp(1.12, 1.2, k), 0], 50));
    body = (
      <Room h={13} a={wallC.a} b={wallC.b} window={false} clock={false}>
        <Actor t={t} a={{ who: "pip", at: [-0.5, 0, 0.3], spin: lerp(0.12, 2.5, look), scale: P, held: mug, blinks: false, pose: { mouth: 0.2, handL: [-0.42, -0.14, 0.5, 1], lookX: t < TURN ? 0.7 * smooth(win(t, 0.45, 0.62)) : t > BACK ? -0.3 : 0, fear: smooth(win(t, BACK + 0.35, BACK + 0.5)), blink: t > BACK + 0.2 && t < BACK + 0.3 ? 1 : 0 } }} />
        <Ink t={t} flat eyes={eyes} a={{ at: [0.58, 0, WALL], spin: 0, scale: 1.62, thin: 0.02, blinks: false, pose: caught ? { handL: [-0.42, -0.14, 0.5, 1], mouth: 0.2 } : { wave: w, wavePhase: t * 13, armsUp: 0, tilt: 0.09 * Math.sin(t * 6.5), squash: 1 + 0.05 * Math.sin(t * 13), mouth: 0.9 * eyes, handL: [-0.62, -0.34, 0, 0.8] } }} />
      </Room>
    );
  } else if (t < LIFE) {
    // off the wall
    const a = t - PEEL;
    const up = clamp01(spring01(a, 1.7, 0.62));
    const k = glide(t, UP, LIFE);
    c = near(kcam(lerpV([-1.35, 0.72, 2.75], [-0.75, 1.0, 3.35], k), [0.25, lerp(1.05, 0.98, k), -0.5], 50));
    const pre = smooth(win(t, UP, PEEL));
    body = (
      <Room h={13} a={wallC.a} b={wallC.b} window={false} clock={false}>
        <Actor t={t} a={{ who: "pip", at: [-0.62, 0, 0.1], spin: 1.9, scale: P, held: mug, pose: { fear: 1, mouth: 0.8, handL: [-0.42, -0.14, 0.5, 1], squash: 1 + 0.06 * ring(a, 5, 4), pitch: -0.14 * up } }} />
        <Ink t={t} flat={up < 0.02} a={{ at: [0.45, 0.07 * Math.sin(Math.PI * clamp01(a * 2)), lerp(WALL + 0.02, -0.62, up)], spin: -0.35 * up, scale: lerp(1.62, 1.0, up), thin: lerp(0.02, 1, up), pose: { spread: 0.9 * up * (1 - 0.6 * win(a, 0.4, 0.8)), handL: a < 0.2 ? [-0.7, 0.35, 0.3 + pre, pre] : undefined, handR: a < 0.2 ? [0.7, 0.35, 0.3 + pre, pre] : undefined, mouth: 0.6, tilt: 0.16 * ring(a, 3, 3), squash: 1 + 0.12 * ring(a, 4, 4), lookX: -0.6 * up } }} />
      </Room>
    );
  } else if (t < JOKES) {
    const a = t - LIFE;
    const k = glide(t, LIFE, JOKES);
    const sit = spring01(a - 0.05, 2.6, 0.5);
    c = near(kcam(lerpV([0.55, 1.05, 3.7], [0.2, 1.1, 3.15], k), [-0.05, 0.92, 0], 50));
    body = (
      <Room h={15} a={wallC.a} b={wallC.b} clock={false}>
        <Chair at={[0.35, 0, -0.05]} spin={-0.12} />
        <Ink t={t} a={{ at: [0.35, lerp(0.75, 0.38, clamp01(sit)), 0.08], spin: -0.12, scale: P, held: mug, pose: { tuck: 0.8, handL: [-0.3, 0.02, 0.6, 1], mouth: 0.8, blink: 0.3, squash: 1 + 0.12 * ring(a - 0.12, 4, 5), pitch: -0.12, lookX: -0.7 } }} />
        <Actor t={t} a={{ who: "pip", at: [-0.72, 0, 0.12], spin: 0.75, scale: P, fx: { bodyColor: "#f07a1c" }, pose: { fear: 0.9, mouth: 0.75, handR: [0.62, 0.1, 0.5, 0.9], handL: [-0.62, 0.1, 0.4, 0.9], lookX: 0.6, squash: 1 + 0.03 * Math.sin(t * 16) } }} />
      </Room>
    );
  } else if (t < LEM) {
    const k = glide(t, JOKES, LEM);
    c = near(kcam(lerpV([-0.25, 1.15, 4.35], [0.1, 1.15, 3.85], k), [0, 0.98, 0], 50));
    body = (
      <Room h={19.2} a={wallC.a} b={wallC.b} clock={false} lampOn={0.8}>
        <mesh geometry={BOX} material={RM.wood} position={[0, 0.11, -0.55]} scale={[1.3, 0.22, 0.9]} castShadow receiveShadow />
        <Ink t={t} a={{ at: [0, 0.22, -0.5], spin: 0, scale: P, held: <Mic />, pose: { handL: [-0.2, -0.1, 0.62, 1], handR: [0.8, 0.35 + 0.12 * Math.sin(t * 9), 0.3, 1], mouth: 0.4 + 0.5 * Math.abs(Math.sin(t * 12)), tilt: 0.09 * Math.sin(t * 5) } }} />
        <Actor t={t} a={{ who: "lemon", at: [-0.72, 0, 0.55], spin: 0.75, scale: P * 0.95, pose: laugh(t, 0) }} />
        <Actor t={t} a={{ who: "lime", at: [0.74, 0, 0.55], spin: -0.75, scale: P * 0.93, pose: laugh(t, 2) }} />
        <Actor t={t} a={{ who: "berry", at: [1.12, 0, -0.35], spin: -0.6, scale: P * 0.9, pose: laugh(t, 4) }} />
        <Actor t={t} a={{ who: "pip", at: [-1.12, 0, -0.7], spin: 0.5, scale: P, fx: { bodyColor: "#c96a28" }, pose: { fear: 0.8, mouth: 0.2, lookX: 0.8, handL: [-0.3, -0.3, 0.35, 0.8] } }} />
      </Room>
    );
  } else if (t < WORSE) {
    const a = t - LEM;
    const k = glide(t, LEM, WORSE);
    c = near(kcam(lerpV([-0.25, 1.1, 3.35], [0.16, 1.06, 2.85], k), [0.02, 1.0, 0], 50));
    const slap = ring(a - 0.35, 3, 4);
    body = (
      <Room h={19.6} a={wallC.a} b={wallC.b} clock={false} lampOn={0.8}>
        <Actor t={t} a={{ who: "lemon", at: [-0.5, 0, 0], spin: 0.55, scale: P * 0.95, pose: { mouth: Math.max(0.2, talk(t, L("lem"))), blink: 0.25, handR: [0.72, 0.18 + 0.1 * Math.sin(t * 11), 0.35, spring01(a - 0.15, 3, 0.5)], squash: 1 + 0.03 * Math.sin(t * 15), lookX: 0.5 } }} />
        <Ink t={t} a={{ at: [0.5, 0, 0], spin: -0.45, scale: P, pose: { mouth: 0.7, blink: 0.35, tilt: -0.08 - 0.1 * slap, handR: [0.3, -0.1, 0.5, 0.8], lookX: a > 1.0 ? 0.6 : -0.5 } }} />
        <Actor t={t} a={{ who: "pip", at: [0.0, 0, -0.95], spin: 0, scale: P, lift: 0.22 * Math.abs(Math.sin(t * 7)), fx: { bodyColor: "#a45a2c" }, pose: { armsUp: 1, flail: 0.7, phase: t * 32, mouth: 1, fear: 0.9 } }} />
      </Room>
    );
  } else if (t < IDEA) {
    // everyone is behind him, and he is going flat
    const a = t - WORSE;
    const k = win(t, WORSE, IDEA);
    c = near(kcam(lerpV([-0.1, 1.05, 2.7], [0.1, 1.05, 2.2], glide(t, WORSE, IDEA)), [0, 0.84, 0], 50));
    const f = smooth(k * 1.1);
    body = (
      <Room h={19.8} a={wallC.a} b={wallC.b} clock={false} lampOn={0.8}>
        <Actor t={t} a={{ who: "lemon", at: [-1.0, 0, -1.2], spin: 0.9, scale: P * 0.95, pose: laugh(t, 0) }} />
        <Ink t={t} a={{ at: [0.05, 0, -1.45], spin: 0.1, scale: P, pose: { armsUp: 0.7, mouth: 0.9, tilt: 0.08 * Math.sin(t * 7), lookX: 0 } }} />
        <Actor t={t} a={{ who: "lime", at: [1.0, 0, -1.2], spin: -0.9, scale: P * 0.93, pose: laugh(t, 2) }} />
        <Actor t={t} a={{ who: "pip", at: [0, 0, 0.55], spin: 0, scale: P, thin: lerp(1, 0.25, f), fx: { bodyColor: f < 0.35 ? "#94532c" : f < 0.7 ? "#6b4230" : "#4a3336" }, pose: { fear: 1, mouth: 0.3 + 0.3 * f, handL: [-0.36, -0.06, 0.62, 1], handR: [0.36, -0.06, 0.62, 1], lookY: -0.8, lookX: 0.6 * Math.sin(a * 7), squash: 1 + 0.02 * Math.sin(t * 22) } }} />
      </Room>
    );
  } else if (t < CLICK) {
    const k = glide(t, IDEA, CLICK);
    const reach = spring01(t - CLICK + 0.5, 2.6, 0.7);
    const see = smooth(win(t, CLICK - 0.75, CLICK - 0.55));
    c = near(kcam(lerpV([-0.35, 1.15, 4.0], [-0.12, 1.15, 3.3], k), [lerp(0.06, -0.08, k), 1.0, 0], 50));
    body = (
      <Room h={21.5} a={wallC.a} b={wallC.b} window={false} clock={false} lampOn={1}>
        <group position={[-0.74, 1.3, 0.1]} rotation={[0, 0.2, 0]}><mesh geometry={BOX} material={RM.dark} position={[0, -0.66, -0.03]} scale={[0.07, 1.34, 0.05]} castShadow /><mesh geometry={BOX} material={RM.white} scale={[0.24, 0.34, 0.05]} castShadow /><mesh geometry={BOX} material={RM.red} position={[0, 0.02, 0.04]} rotation={[-0.4, 0, 0]} scale={[0.09, 0.16, 0.06]} /></group>
        <Actor t={t} a={{ who: "pip", at: [-0.05, 0, 0.1], spin: -0.12, scale: P, thin: 0.55, fx: { bodyColor: "#6b4230" }, pose: { handL: [-0.82, 0.42, 0.14, clamp01(reach)], mouth: 0.75, blink: 0.35, lookX: t < CLICK - 0.7 ? 0.9 : -0.6, tilt: 0.05, squash: 1 + 0.03 * Math.sin(t * 6) } }} />
        <Chair at={[0.92, 0, -0.9]} spin={-0.3} />
        <Ink t={t} a={{ at: [0.92, 0.38 + 0.28 * see, -0.76 + 0.2 * see], spin: -0.5, scale: P, pose: { tuck: 0.8 * (1 - see), mouth: 0.4 + 0.5 * see, fear: see, blink: 0.3 * (1 - see), lookX: -0.8, handL: [-0.7, 0.2, 0.55, see], squash: 1 + 0.1 * ring(t - CLICK + 0.75, 4, 5) } }} />
      </Room>
    );
  } else if (t < MORN) {
    // eyes. too many eyes.
    const a = t - CLICK;
    const k = glide(t, CLICK, MORN);
    const big = smooth(win(t, ALL, ALL + 0.35));
    c = near(kcam(lerpV([0, 1.05, 2.5], [0, 1.4, 4.7], smooth(win(t, DARK - 0.1, ALL + 0.7))), [0, lerp(0.9, 1.42, smooth(win(t, DARK, ALL + 0.7))), 0], 50));
    shake = handheld(t, 0.01 + 0.012 * k);
    expo = 1;
    const list = Array.from({ length: 34 }).map((_, i) => ({ i, x: (hash(i * 3 + 1) - 0.5) * 4.6, y: 0.05 + 2.7 * hash(i * 5 + 2), z: -1.0 - 2.2 * hash(i * 7), s: 0.55 + 0.6 * hash(i * 11), t0: i < 3 ? DARK + 0.3 + i * 0.2 : lerp(DARK + 0.95, ALL + 0.55, hash(i * 13)) }));
    body = (
      <>
        <color attach="background" args={["#0b0818"]} />
        <hemisphereLight args={["#8f7dff", "#15102a", 0.3]} />
        <pointLight position={[0.6, 1.8, 1.9]} color="#fff1e6" intensity={3.4} distance={3.2} />
        <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: 0, scale: P, blinks: false, pose: { mouth: t < DARK + 0.7 ? 0.5 : 0.75, blink: a < 0.12 ? 1 : t > DARK + 0.55 && t < DARK + 0.65 ? 1 : 0, fear: smooth(win(t, DARK + 0.3, DARK + 0.5)), lookX: t < DARK + 0.3 ? 0 : 0.9 * Math.sin((t - DARK) * 4.2), lookY: 0.7 * big, squash: 1 - 0.12 * big + 0.025 * Math.sin(t * 40) * big, cover: 0.9 * big } }} />
        {list.map((e) => { const o = clamp01((t - e.t0) / 0.1); const bl = hash(e.i + Math.floor(t * 1.7 + e.i * 0.3)) > 0.82 ? 1 - Math.abs(((t * 1.7 + e.i * 0.3) % 1) - 0.5) * 9 : 0; return o <= 0 ? null : <Ink key={e.i} t={t} flat eyes={o} a={{ at: [e.x, e.y, e.z], spin: -e.x * 0.12, scale: e.s, blinks: false, pose: { blink: Math.max(0.18, bl), mouth: 0.8, lookX: -e.x * 0.3, lookY: 0.5 - e.y * 0.35 } }} />; })}
        {big > 0 && <Ink t={t} flat eyes={big} a={{ at: [0, 0.22, -5.2], spin: 0, scale: 4.6, blinks: false, pose: { blink: 0.22, mouth: 0.95, lookY: -0.7, squash: 1 + 0.02 * Math.sin(t * 5), handL: [-0.75, 0.05, 0.4, 1], handR: [0.75, 0.05, 0.4, 1] } }} />}
      </>
    );
  } else {
    // swapped
    const a = t - DOES;
    const w = smooth(win(a, 0, 0.18));
    const k = glide(t, MORN, DUR);
    c = near(kcam(lerpV([0.14, 1.24, 3.7], [-0.1, 1.14, 4.3], k), [lerp(0.08, 0.0, k), lerp(1.2, 1.12, k), 0], 50));
    const pose: ActorDef["pose"] = { wave: w, wavePhase: t * 13, tilt: 0.09 * w * Math.sin(t * 6.5), squash: 1 + 0.05 * w * Math.sin(t * 13), mouth: 0.8 };
    const late = t - 0.07;
    body = (
      <Room h={8.4} a={wallC.a} b={wallC.b} window={false} clock={false}>
        <Ink t={t} a={{ at: [-0.6, 0, 0.3], spin: -0.08, scale: P, held: mug, pose: { ...pose, handL: [-0.42, -0.14, 0.5, 1], blink: 0.25 } }} />
        <Actor t={t} a={{ who: "pip", at: [0.58, 0, WALL], spin: 0, scale: 1.62, thin: 0.02, fx: { bodyColor: "#e07a2a" }, blinks: false, pose: { wave: w, wavePhase: late * 13, tilt: 0.09 * w * Math.sin(late * 6.5), squash: 1 + 0.05 * w * Math.sin(late * 13), fear: 1, mouth: 0.6, handL: [-0.62, -0.34, 0, 0.8], lookX: -0.5 * (1 - w) } }} />
      </Room>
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
