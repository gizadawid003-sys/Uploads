import { CameraRig, Cam, Exposure } from "../core/rig";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, lerp, lerpV, smooth } from "../kit";
import { Earth, SpaceStation, Stars } from "../hop/props";
import { EXHALE, IN_AT, LIGHTS, MOVIES, PUFF, S_END, S_LEM, S_REAL, S_SAVE, WEAR, shotAt } from "./timeline";
import { Airlock, Bubbles, HATCH_AT, Helmet, Module, SpaceLights, Tether, Vapour } from "./world";

const cam = (p: V3, l: V3, f = 44): Cam => ({ ...kcam(p, l, f), near: 0.02, far: 6000 });
const ease = (k: number) => smooth(clamp01(k));
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({ ...a, pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) });
const shakeV = (t: number, a: number): V3 => [a * Math.sin(t * 61), a * Math.sin(t * 47 + 1), a * Math.sin(t * 53 + 2)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const PIP_S = 0.78;
const LEM_S = PIP_S * 0.95;
const BODY = 0.637; // body centre above the feet at PIP_S
const MOUTH: V3 = [0, -0.17, -0.3]; // from the body centre; Pip faces -z (back at the hatch)

/** where Pip's body centre drifts after being pushed out of the hatch */
const pipAt = (t: number): V3 => {
  const out = ease(t / 1.6);
  const drift = Math.max(0, t - 1.6) * 0.07;
  return [0.15 + 0.15 * out + drift * 0.3, 0.75 + 0.12 * out + drift * 0.2, 1.15 + 1.5 * out + drift];
};

/** a floating character: `at` is the body centre */
const Floater: React.FC<{ t: number; who: "pip" | "lemon"; at: V3; rot?: V3; s: number; pose: Record<string, number> }> = ({ t, who, at, rot = [0, 0, 0], s, pose }) => (
  <group position={at} rotation={rot}>
    <Actor t={t} a={{ who, at: [0, -BODY * (s / PIP_S), 0], spin: 0, scale: s, pose }} />
  </group>
);

const Space: React.FC<{ t: number; open: number }> = ({ t, open }) => (
  <>
    <SpaceLights />
    <Stars count={3500} radius={2500} seed={9} />
    <Earth position={[0, -58, 62]} radius={55} rotation={2.4 + t * 0.01} />
    <SpaceStation position={[-22, 5, 6]} s={1} rotation={[0.2, 0.9, 0.1]} />
    <Module open={open} />
  </>
);

export const VacScene: React.FC<{ t: number }> = ({ t }) => {
  const { id, k } = shotAt(t);
  let c: Cam;
  let shake = 0.0015;
  let body: React.ReactNode = null;
  const talk = (amt = 0.45) => 0.3 + amt * Math.abs(Math.sin(t * 11));
  const P = pipAt(t);
  const tumble: V3 = [0.12 * Math.sin(t * 0.7), Math.PI + 0.25 * Math.sin(t * 0.45), 0.18 * Math.sin(t * 0.6)];

  if (id === "hook" || id === "myth" || id === "breath" || id === "boil" || id === "swell" || id === "black") {
    const open = id === "hook" ? 1 - ease((t - 0.12) / 0.3) : 0;
    let pose: Record<string, number> = { fear: 1, mouth: 0.8, flail: 1, phase: t * 9, blink: 0 };
    let s = PIP_S;
    let extra: React.ReactNode = null;
    if (id === "hook") {
      c = cam([0.4, 1.02, -0.4], add(P, [0, -0.05, 0]), 44);
      shake = 0.004 + 0.02 * Math.max(0, 1 - t / 0.35);
    } else if (id === "myth") {
      const relief = ease((t - MOVIES) / 0.25);
      pose = relief > 0 ? { blink: 0, mouth: 0.45, lookY: -0.55, spread: 0.5 * relief, fear: 0.3 } : { blink: 1, mouth: 0.05, squash: 0.9, tuck: 0.6, tilt: 0.04 * Math.sin(t * 30) };
      c = camLerp(cam(add(P, [-0.25, 0.12, -2.0]), P, 40), cam(add(P, [-0.2, 0.1, -1.75]), P, 40), ease(k));
      shake = relief > 0 ? 0.002 : 0.006;
    } else if (id === "breath") {
      const kx = (t - EXHALE) / 1.1;
      pose = kx < 0 ? { mouth: 0.0, squash: 1.04, blink: 0, fear: 0.6, lookX: 0.2 } : { mouth: 0.95, blink: 0.2, fear: 0.3, squash: 1 - 0.05 * clamp01(kx) };
      extra = <Vapour at={add(P, MOUTH)} dir={[0.5, 0.15, -0.7]} k={kx} />;
      c = camLerp(cam(add(P, [0.2, 0.08, -1.45]), add(P, [-0.05, -0.02, 0]), 40), cam(add(P, [0.18, 0.06, -1.3]), add(P, [-0.05, -0.02, 0]), 40), ease(k));
    } else if (id === "boil") {
      pose = { mouth: 1, fear: 0.7, blink: 0, lookY: -0.7, lookX: 0 };
      extra = <Bubbles at={add(P, [MOUTH[0], MOUTH[1], MOUTH[2] - 0.02])} t={t} on={ease((t - shotAt(t).from) / 0.3)} />;
      c = camLerp(cam(add(P, [-0.08, 0.0, -1.6]), add(P, [0, -0.2, -0.2]), 38), cam(add(P, [-0.06, -0.02, -1.4]), add(P, [0, -0.2, -0.2]), 38), ease(k));
      shake = 0.003;
    } else if (id === "swell") {
      const sw = ease((t - PUFF + 0.15) / 0.6);
      s = PIP_S * (1 + 0.32 * sw + 0.03 * sw * Math.sin(t * 18));
      pose = { fear: 1, mouth: 0.6, blink: 0, spread: sw, squash: 1 + 0.04 * sw };
      c = camLerp(cam(add(P, [-0.1, 0.15, -2.4]), P, 42), cam(add(P, [-0.1, 0.12, -2.2]), P, 42), ease(k));
      shake = 0.003 + 0.004 * sw;
    } else {
      // black: limp, eyes close, drifting off
      const out = ease((t - LIGHTS) / 0.4);
      s = PIP_S * 1.32;
      pose = { fear: 1 - out, mouth: lerp(0.6, 0.25, out), blink: out, spread: 1 - 0.4 * out, tilt: 0.2 * out };
      c = camLerp(cam(add(P, [-0.4, 0.4, -2.3]), P, 42), cam(add(P, [-0.7, 0.9, -2.9]), P, 42), ease(k));
    }
    if (id !== "swell" && id !== "black" && t > PUFF) s = PIP_S * 1.32;
    body = (
      <>
        <Space t={t} open={open} />
        <Floater t={t} who="pip" at={P} rot={tumble} s={s} pose={pose} />
        {extra}
      </>
    );
  } else if (id === "lem" || id === "save") {
    // Lemon zips out on a tether, grabs Pip, reels him back in
    const Pend = pipAt(S_LEM);
    const grab = ease((t - S_LEM) / 0.55);
    const reel = ease((t - S_SAVE - 0.3) / (IN_AT - S_SAVE - 0.3));
    const inside: V3 = [HATCH_AT[0], HATCH_AT[1], HATCH_AT[2] - 0.6];
    const pipP = lerpV(Pend, inside, reel);
    const lemP = id === "lem" ? lerpV(HATCH_AT, add(Pend, [-0.5, 0.12, 0.05]), grab) : add(pipP, [-0.5 * (1 - reel) - 0.02, 0.12 * (1 - reel), 0.05 * (1 - reel)]);
    const open = id === "lem" ? ease((t - S_LEM + 0.2) / 0.2) : 1 - ease((t - IN_AT - 0.15) / 0.35);
    c = id === "lem" ? camLerp(cam(add(Pend, [0.0, 0.3, -2.5]), add(Pend, [-0.25, 0.0, 0]), 44), cam(add(Pend, [0.0, 0.25, -2.25]), add(Pend, [-0.25, 0.0, 0]), 44), ease(k)) : cam(add(lerpV(Pend, HATCH_AT, Math.min(reel, 0.8)), [1.9, 0.55, 1.0]), add(lerpV(Pend, HATCH_AT, Math.min(reel, 0.8)), [-0.15, 0, -0.35]), 46);
    body = (
      <>
        <Space t={t} open={open} />
        <Floater t={t} who="pip" at={pipP} rot={tumble} s={PIP_S * lerp(1.32, 1.0, reel)} pose={{ blink: 1, mouth: 0.25, spread: 0.6, tilt: 0.2 }} />
        <Floater t={t} who="lemon" at={lemP} rot={[0, Math.PI - 0.3, -0.4 * (1 - grab)]} s={LEM_S} pose={{ armsUp: id === "lem" ? 1 - grab * 0.5 : 0.5, mouth: id === "lem" ? talk(0.6) : 0.2, blink: 0, fear: id === "lem" ? 0.2 : 0, lookX: 0.4 }} />
        {reel < 0.95 && <Tether from={[HATCH_AT[0] + 0.3, HATCH_AT[1] - 0.2, HATCH_AT[2] + 0.05]} to={add(lemP, [0.1, -0.15, 0])} />}
      </>
    );
  } else {
    // inside the airlock: he wakes up; Lemon plonks a helmet on him
    const pipP: V3 = [-0.1, 1.08 + 0.03 * Math.sin(t * 1.3), -0.55];
    const lemP: V3 = [0.38, 1.36 + 0.03 * Math.sin(t * 1.1 + 1), -1.05];
    const wake = ease((t - S_REAL - 0.2) / 0.2);
    const helmetDrop = ease((t - WEAR + 0.1) / 0.35);
    const pipPose: Record<string, number> = id === "real" ? { blink: 1 - wake, fear: wake * (1 - ease((t - S_REAL - 1.2) / 0.5)), mouth: 0.5 + 0.2 * Math.sin(t * 5), tired: 0.4 } : { blink: helmetDrop > 0.9 ? 0.05 : 0, mouth: 0.35 + 0.2 * helmetDrop, lookY: 0.4 * (1 - helmetDrop), tired: 0.2 };
    if (id === "real") c = camLerp(cam([0.15, 1.12, 0.95], [0.08, 1.0, -0.75], 58), cam([-0.15, 1.1, 0.9], [0.08, 1.0, -0.75], 58), ease(k));
    else c = camLerp(cam([0.05, 1.12, 0.95], [0.0, 1.02, -0.7], 56), cam([0.0, 1.1, 0.75], [-0.05, 1.0, -0.7], 56), ease(k));
    const helmetAt: V3 = lerpV(add(lemP, [-0.1, -0.05, 0.35]), add(pipP, [0, 0.02, 0]), helmetDrop);
    body = (
      <>
        <SpaceLights inside />
        <Airlock green={1} />
        <Floater t={t} who="pip" at={pipP} rot={[0, -0.15, 0.05 * Math.sin(t)]} s={PIP_S} pose={pipPose} />
        <Floater t={t} who="lemon" at={lemP} rot={[0.2, -0.3, 0]} s={LEM_S} pose={{ wave: id === "real" ? 1 : 0, wavePhase: t * 8, mouth: id === "end" ? talk(0.6) : 0.3, blink: 0, lookY: -0.4, lookX: -0.2, armsUp: id === "end" ? 1 - helmetDrop : 0 }} />
        {(id === "end" || t > S_END - 0.01) && <Helmet position={helmetAt} s={PIP_S * 1.05} />}
      </>
    );
  }
  return (
    <>
      <CameraRig c={c} shake={shakeV(t, shake)} />
      <Exposure value={0.8} />
      {body}
    </>
  );
};
