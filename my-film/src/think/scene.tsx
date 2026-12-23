import { Bear } from "../bear/bear";
import { CameraRig, Cam, Exposure } from "../core/rig";
import { DustPuff } from "../hop/props";
import { Actor, ActorDef } from "../kit/actor";
import { V3, cam as kcam, clamp01, lerp, lerpV, smooth, win } from "../kit";
import { add3, glide, handheld, ring, spring01, talk } from "../kit/motion";
import { lineAt } from "../kit/v2";
import { BEAR, COO, COUNT, DUR, HARD, HAT, HAT2, KEY, LEM, MORE, NIL, OOPS, PHEW, PIG, POP, VO, YOU, ZERO } from "./timeline";
import { Cabin, PigeonHat } from "./world";

const P = 0.92;
const near = (c: Cam): Cam => ({ ...c, near: 0.05, far: 200 });
const L = (id: string) => lineAt(VO, id);
const pinned: ActorDef["pose"] = { handL: [-0.36, -0.36, 0.3, 0.8], handR: [0.36, -0.36, 0.3, 0.8] };

/** the three at the back, all looking wherever `at` says */
const Crew: React.FC<{ t: number; look: [number, number]; shock?: number; hold?: boolean; berry?: boolean }> = ({ t, look, shock = 0, hold, berry = true }) => (
  <>
    {([["lime", -1.08, -0.55, 0.35], ["plum", 0.02, -0.82, 0], ["berry", 1.12, -0.55, -0.35]] as const).filter((x) => berry || x[0] !== "berry").map(([w, x, z, s], i) => <Actor key={w} t={t} a={{ who: w, at: [x, w === "plum" ? 0.3 : 0.1, z], spin: s, scale: P * 0.92, pose: { ...pinned, lookX: look[0] - x * 0.5, lookY: look[1], fear: shock, mouth: 0.12 + 0.7 * shock, squash: 1 + 0.015 * Math.sin(t * 3 + i * 2), ...(hold ? { cover: 1, blink: 0.4 } : {}) } }} />)}
  </>
);

export const ThinkScene: React.FC<{ t: number }> = ({ t }) => {
  let c: Cam;
  let shake: V3 = handheld(t, 0.01);
  let expo = 0.98;
  let red = 0;
  let body: React.ReactNode;
  const hat = (alive = 0) => <PigeonHat t={t} alive={alive} />;
  if (t < HAT) {
    // frame 0: his thought is hanging over him and four heads have already turned
    const k = glide(t, 0, HAT);
    c = near(kcam(lerpV([0.3, 1.3, 4.5], [-0.1, 1.22, 3.9], k), [0, lerp(1.22, 1.18, k), 0], 50));
    const gulp = ring(t - 0.55, 4, 5);
    body = (
      <Cabin>
        <Crew t={t} look={[-0.5, -0.1]} />
        <Actor t={t} a={{ who: "pip", at: [-0.48, 0, 0.25], spin: 0.1, scale: P, blinks: false, pose: { ...pinned, fear: smooth(win(t, 0.2, 0.35)), mouth: 0.15 + 0.35 * smooth(win(t, 0.5, 0.7)), lookX: 0.8 * Math.sin(t * 5.2), lookY: 0.55, squash: 1 + 0.06 * gulp, blink: t > 1.5 && t < 1.6 ? 1 : 0 } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.55, 0, 0.25], spin: -0.45, scale: P * 0.95, face: hat(), pose: { ...pinned, lookX: -0.7, lookY: 0.05, mouth: 0.1, blink: 0.25 } }} />
      </Cabin>
    );
  } else if (t < PIG) {
    const k = glide(t, HAT, PIG);
    const b = t - HAT2;
    c = near(kcam(lerpV([-0.3, 1.18, 3.4], [0.1, 1.2, 3.0], k), [lerp(-0.02, 0.05, k), 1.12, 0], 50));
    const pull = smooth(win(t, HAT2 + 0.2, PIG - 0.1));
    body = (
      <Cabin>
        <Crew t={t} look={[-0.4, 0]} />
        <Actor t={t} a={{ who: "pip", at: [-0.5, 0, 0.25], spin: 0.1, scale: P, blinks: false, pose: { ...pinned, fear: 1, mouth: 0.35, lookX: lerp(b < 0 ? 0.95 * Math.abs(Math.sin((t - HAT) * 4)) : -0.7, 1, pull), lookY: lerp(0.2, 0.75, pull), blink: b > 0 && b < 0.2 ? 1 : 0, squash: 1 + 0.03 * Math.sin(t * 26), tilt: -0.05 * pull } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.52, 0, 0.25], spin: -0.12, scale: P * 0.95, face: hat(), pose: { ...pinned, lookX: -0.85 * smooth(win(t, HAT + 0.5, HAT + 0.62)), mouth: 0.08, blink: 0.35 } }} />
      </Cabin>
    );
  } else if (t < LEM) {
    const k = glide(t, PIG, LEM);
    c = near(kcam(lerpV([0.35, 1.45, 2.1], [0.55, 1.5, 1.6], k), [0.5, lerp(1.24, 1.3, k), 0.2], 48));
    body = (
      <Cabin>
        <Crew t={t} look={[0.2, 0.3]} shock={smooth(win(t, PIG + 0.9, PIG + 1.0))} />
        <Actor t={t} a={{ who: "lemon", at: [0.52, 0, 0.25], spin: -0.1, scale: P * 0.95, face: hat(), pose: { ...pinned, lookX: 0.0, lookY: 0.9 * smooth(win(t, PIG + 0.6, PIG + 0.75)), mouth: 0.08, blink: 0.3 } }} />
      </Cabin>
    );
  } else if (t < NIL) {
    const a = t - LEM;
    const k = glide(t, LEM, NIL);
    c = near(kcam(lerpV([-0.2, 1.15, 3.0], [0.08, 1.15, 2.65], k), [0.04, 1.08, 0], 50));
    const turn = spring01(a - 0.05, 2.2, 0.65);
    body = (
      <Cabin>
        <Crew t={t} look={[-0.2, 0]} shock={1} />
        <Actor t={t} a={{ who: "pip", at: [-0.5, 0, 0.25], spin: 0.15, scale: P, pose: { cover: smooth(win(a, 0.35, 0.55)), fear: 1, mouth: 0.3, lookX: -0.8, lookY: 0.3, squash: 1 - 0.1 * smooth(win(a, 0.4, 0.8)) } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.52, 0, 0.25], spin: lerp(-0.1, -0.95, turn), scale: P * 0.95, face: hat(), pose: { ...pinned, mouth: talk(t, L("lem")), lookX: -0.4, blink: 0.3, squash: 1 + 0.05 * ring(a, 4, 4) } }} />
      </Cabin>
    );
  } else if (t < HARD) {
    const b = t - KEY - 0.95;
    const k = glide(t, NIL, HARD);
    const run = b > 0;
    c = near(kcam(lerpV([0.1, 1.25, 4.1], [-0.05, 1.22, 3.7], k), [0, 1.16, 0], 50));
    const strain = 1 - smooth(win(t, KEY - 0.05, KEY + 0.1));
    body = (
      <Cabin>
        <Crew t={t} look={[-0.4, 0]} shock={run ? 0.8 : 0} berry={false} />
        <Actor t={t} a={{ who: "berry", at: run ? [lerp(1.12, 0.15, smooth(b / 0.35)), 0.05, lerp(-0.55, 5.2, clamp01(b / 0.85) ** 1.5)] : [1.12, 0.1, -0.55], spin: run ? -0.25 : -0.35, scale: P * 0.92, pose: run ? { run: 1, stride: b * 24, mouth: 0.9, blink: 0.3 } : { ...pinned, lookX: -0.6, mouth: 0.1 + 0.6 * smooth(win(t, KEY + 0.5, KEY + 0.7)), squash: 1 + 0.1 * ring(t - KEY - 0.6, 4, 4) } }} />
        <Actor t={t} a={{ who: "pip", at: [-0.48, 0, 0.25], spin: 0.05, scale: P, blinks: false, pose: { handL: [-0.42, 0.3, 0.3, 0.9 * strain], handR: [0.42, 0.3, 0.3, 0.9 * strain], blink: strain > 0.5 ? 1 : 0, fear: 1 - strain, mouth: strain > 0.5 ? 0.15 : 0.9, squash: 1 + 0.02 * Math.sin(t * 40) * strain + 0.08 * ring(t - KEY, 4, 4), lookX: run ? 0.5 : 0.9 } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.52, 0, 0.25], spin: -0.4, scale: P * 0.95, face: hat(), pose: { ...pinned, lookX: -0.6, blink: 0.35, mouth: 0.1 } }} />
      </Cabin>
    );
  } else if (t < BEAR) {
    // squeezing it only makes more come out
    const k = glide(t, HARD, BEAR);
    const u = win(t, HARD, BEAR);
    red = 0.4 * u;
    c = near(kcam(lerpV([0.0, 1.05, 3.3], [0, 1.0, 2.5], k), [-0.02, lerp(1.02, 0.98, k), 0], 50));
    shake = handheld(t, 0.01 + 0.02 * u, 1.6 * u);
    body = (
      <Cabin red={red}>
        <Crew t={t} look={[0, 0.8]} hold />
        <Actor t={t} a={{ who: "pip", at: [0, 0, 0.35], spin: 0, scale: P * (1 + 0.14 * u), blinks: false, fx: { bodyColor: u < 0.3 ? "#ff7000" : u < 0.6 ? "#ff5210" : "#f5350f" }, pose: { blink: 1, mouth: 0.1 + 0.1 * Math.sin(t * 30), handL: [-0.44, 0.32, 0.26, 1], handR: [0.44, 0.32, 0.26, 1], squash: 1 - 0.07 * u + 0.03 * Math.sin(t * 44), tilt: 0.05 * Math.sin(t * 38) } }} />
        {u > 0.35 && [-1, 1].map((s) => [0, 1, 2].map((i) => { const v = (t * 1.7 + i / 3) % 1; return <group key={`${s}${i}`} position={[s * (0.42 + 0.5 * v), 1.05 + 0.25 * v, 0.35]}><DustPuff k={0.15 + 0.8 * v} count={3} spread={0.09} size={0.17} lift={0.2} color="#ffffff" opacity={0.7} seed={i} /></group>; }))}
      </Cabin>
    );
  } else if (t < COUNT) {
    // so of course it turns up
    const a = t - POP;
    const k = glide(t, BEAR, COUNT);
    const up = clamp01(spring01(a, 1.5, 0.6));
    const m = t - MORE;
    c = near(kcam(lerpV([0.25, 1.25, 4.3], [-0.12, 1.3, 3.75], k), [0, lerp(1.12, 1.3, up), 0], 50));
    shake = add3(handheld(t, 0.011), [0, 0.06 * ring(a, 6, 5), 0]);
    const shove = 0.2 * up;
    body = (
      <Cabin>
        {t < POP && <Crew t={t} look={[-0.3, 0]} />}
        {a > 0 && <Bear kind="polar" at={[0, lerp(-1.2, -0.12, up), -1.35]} spin={0.06 * Math.sin(t * 1.6)} s={1.3} pose={{ headX: 0.12 + 0.05 * Math.sin(t * 3), headY: 0.35 * Math.sin(t * 1.9), jaw: 0.12 + (m > 0 ? 0.45 * Math.max(0, Math.sin(m * 5)) : 0), look: [0.4 * Math.sin(t * 1.9), -0.4], walk: 0.02, phase: t }} />}
        {a > 0 && <><Actor t={t} a={{ who: "lime", at: [-1.24, 0.15, -0.05], spin: 0.9, scale: P * 0.88, pose: { fear: 1, mouth: 0.9, squash: 1.22, armsUp: 0.8, lookX: 0.9, lookY: 0.4 } }} /><Actor t={t} a={{ who: "plum", at: [1.26, 0.12, -0.1], spin: -0.9, scale: P * 0.88, pose: { fear: 1, mouth: 0.9, squash: 1.25, armsUp: 0.8, lookX: -0.9, lookY: 0.4 } }} /></>}
        <Actor t={t} a={{ who: "pip", at: [-0.46 - shove, 0, 0.5 + 0.2 * up], spin: 0.1, scale: P, pose: a > 0 ? { fear: 1, mouth: 0.6, lookX: 0.6, lookY: 0.8, squash: 1 + 0.1 * ring(a, 4, 4), clasp: 0.8 } : { ...pinned, mouth: 0.2, lookX: 0.4, lookY: 0.4 } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.5 + shove, 0, 0.5 + 0.2 * up], spin: -0.35, scale: P * 0.95, face: hat(), pose: { ...pinned, lookX: a > 0.5 ? -0.8 : 0.2, lookY: a > 0 && a < 0.5 ? 0.8 : 0.1, blink: 0.35, mouth: 0.1 } }} />
      </Cabin>
    );
  } else if (t < PHEW) {
    const k = glide(t, COUNT, PHEW);
    const done = t > ZERO;
    c = near(kcam(lerpV([-0.05, 1.05, 2.9], [0.03, 1.03, 2.1], k), [-0.02, 1.08, 0], 48));
    body = (
      <Cabin red={done ? 0 : 0.25}>
        <Crew t={t} look={[0, 0.9]} />
        <Actor t={t} a={{ who: "pip", at: [0, 0, 0.35], spin: 0, scale: P, blinks: false, pose: { ...pinned, blink: 0, fear: done ? 0 : 1, mouth: done ? 0.9 : 0.02, lookY: 0.9, lookX: 0, squash: done ? 1 + 0.12 * ring(t - ZERO, 3, 4) : 1.12 + 0.012 * Math.sin(t * 50) } }} />
      </Cabin>
    );
  } else if (t < COO) {
    // the minute is up. he is just talking now.
    const o = smooth(win(t, OOPS + 0.25, OOPS + 0.42));
    const k = glide(t, PHEW, COO);
    c = near(kcam(lerpV([-0.35, 1.15, 3.6], [0.02, 1.15, 2.9], k), [lerp(-0.12, 0, k), 1.1, 0], 50));
    body = (
      <Cabin>
        <Crew t={t} look={[-0.5, -0.1]} shock={o} />
        <Actor t={t} a={{ who: "pip", at: [-0.5, 0, 0.3], spin: -0.1, scale: P, blinks: false, pose: { mouth: Math.max(0.15, talk(t, L("phew"))), handR: [0.3, 0.4, 0.42, 0.9 * (1 - smooth(win(t, PHEW + 0.6, PHEW + 0.8)))], blink: o > 0.5 ? 0 : 0.45, fear: o, lookX: lerp(-0.5, 0.95, o), spread: 0.35 * (1 - o), squash: 1 + 0.03 * Math.sin(t * 7) * (1 - o) - 0.06 * o } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.52, 0, 0.3], spin: lerp(0.1, -0.9, smooth(win(t, OOPS + 0.2, OOPS + 0.75))), scale: P * 0.95, face: hat(), pose: { ...pinned, blink: 0.3, lookX: lerp(0.4, -0.5, o), mouth: 0.1 } }} />
      </Cabin>
    );
  } else {
    const you = t >= YOU;
    const a = t - COO;
    const wake = smooth(win(a, 0.12, 0.35));
    const k = you ? glide(t, YOU, DUR) : glide(t, COO, YOU);
    c = you ? near(kcam(lerpV([0.05, 1.22, 3.5], [0, 1.18, 2.9], k), [0, 1.08, 0], 50)) : near(kcam(lerpV([0.25, 1.35, 2.75], [0.42, 1.38, 2.25], k), [0.4, 1.24, 0.2], 48));
    const fl = you ? 0 : ring(a - 0.2, 3, 2.5);
    expo = 0.98;
    body = (
      <Cabin>
        <Crew t={t} look={you ? [0, 0] : [0.5, 0.6]} shock={you ? 0 : 0.9} />
        <Actor t={t} a={{ who: "pip", at: [-0.5, 0, 0.3], spin: you ? 0.05 : 0.5, scale: P, blinks: false, pose: { ...pinned, fear: you ? 0 : 1, mouth: you ? 0.25 : 0.8, lookX: you ? 0 : 0.8, lookY: you ? 0 : 0.8, blink: you && t > YOU + 0.7 && t < YOU + 0.8 ? 1 : 0, pitch: you ? 0.1 * smooth(win(t, YOU, YOU + 0.3)) : 0 } }} />
        <Actor t={t} a={{ who: "lemon", at: [0.52, 0, 0.3], spin: you ? -0.05 : -0.2, scale: P * 0.95, blinks: false, face: hat(wake), pose: { ...pinned, mouth: Math.max(0.1, talk(t, L("coo"))), blink: 0.32, lookX: you ? 0 : -0.7, squash: 1 - 0.04 * fl, pitch: you ? 0.1 * smooth(win(t, YOU, YOU + 0.3)) : 0 } }} />
      </Cabin>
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
