import { PipPose, defaultPose } from "./Pip";

/* Jump choreography for one 5-second "hop" (timeline frames, 30 per second):

   crouch  -> mid-air tuck, gathering energy (end of previous hop + start of this one)
   kick    -> explosive stretch, arms fling up, the hop's trick (flip / spin / roll)
   rise    -> fast then slowing: legs pedal, arms flail, leaf flaps, body stretched by speed
   hang    -> apex: arms out "whoa", looking down, tiny bob
   crouch  -> tuck again, ready for the next kick

   Also returns `lead`: how far Pip is ahead of the camera (world units), so he
   shoots up the frame on the kick and the camera catches up during hang time. */

export type Trick = "none" | "frontflip" | "backflip" | "spin" | "roll";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const win = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const easeInOut = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

type Num = Required<Omit<PipPose, "run" | "stride" | "handL" | "handR">>;
const full = (p: PipPose): Num => ({ pitch: 0, pedal: 0, flail: 0, phase: 0, spread: 0, flutter: 0, clasp: 0, cover: 0, liftR: 0, fear: 0, shoot: 0, tired: 0, ...p });
const blend = (a: Num, b: Num, t: number): Num => {
  const out = { ...a };
  (Object.keys(a) as (keyof Num)[]).forEach((k) => {
    out[k] = lerp(a[k], b[k], t);
  });
  return out;
};

// Speed of the climb, 1 at take-off -> 0 at the apex (matches easeOut altitude).
export const climbSpeed = (local: number, climbStart: number, climbEnd: number) => {
  if (local < climbStart || local > climbEnd) return 0;
  const x = (local - climbStart) / (climbEnd - climbStart);
  return (1 - x) * (1 - x);
};

export const jumpPose = (
  local: number,
  climbStart: number,
  climbEnd: number,
  segLen: number,
  trick: Trick,
  seed = 0,
): { pose: PipPose; lead: number } => {
  const ph = local + seed * 13;
  const v = climbSpeed(local, climbStart, climbEnd);

  const crouch = full({
    ...defaultPose,
    squash: 0.78,
    tuck: 1,
    armsUp: 0.12,
    mouth: 0.15,
    lookY: 0.7,
    phase: ph,
    flutter: 0.3,
  });
  const burst = full({
    ...defaultPose,
    squash: 1 + 0.32 * v,
    tuck: 0.05,
    armsUp: 1,
    mouth: 1,
    lookY: 0.8,
    blink: 0,
    phase: ph,
    pedal: 0.15,
    flail: 0.15,
    flutter: 1,
  });
  const rise = full({
    ...defaultPose,
    squash: 1 + 0.22 * v + Math.sin(ph * 0.3) * 0.015,
    tuck: 0.35,
    armsUp: 0.85,
    mouth: 0.75 + Math.sin(ph * 0.35) * 0.1,
    lookX: Math.sin(ph * 0.045) * 0.7,
    lookY: 0.3,
    tilt: Math.sin(ph * 0.09) * 0.1,
    phase: ph,
    pedal: 0.7,
    flail: 0.55,
    flutter: 0.4 + v * 0.6,
  });
  const hang = full({
    ...defaultPose,
    squash: 1 + Math.sin(ph * 0.25) * 0.02,
    tuck: 0.3,
    armsUp: 0.5,
    spread: 0.85,
    mouth: 0.95,
    lookY: -0.7,
    lookX: Math.sin(ph * 0.08) * 0.3,
    tilt: Math.sin(ph * 0.12) * 0.06,
    phase: ph,
    pedal: 0.25,
    flail: 0.2,
    flutter: 0.15,
    blink: (Math.floor(local) % 50 > 46 ? 1 : 0),
  });

  const burstEnd = climbStart + (climbEnd - climbStart) * 0.22;
  const hangStart = climbEnd - 6;
  const tuckStart = segLen - 18;

  let pose: Num;
  if (local < climbStart) pose = crouch;
  else if (local < burstEnd) pose = blend(crouch, burst, smooth(win(local, climbStart, climbStart + 5)));
  else if (local < hangStart) pose = blend(burst, rise, smooth(win(local, burstEnd, burstEnd + 12)));
  else if (local < tuckStart) pose = blend(rise, hang, smooth(win(local, hangStart, hangStart + 14)));
  else pose = blend(hang, crouch, smooth(win(local, tuckStart, tuckStart + 12)));

  // The trick, done right after the kick.
  const tk = easeInOut(win(local, climbStart + 1, climbStart + 26));
  const turn = tk * Math.PI * 2;
  if (trick === "frontflip") pose.pitch = turn;
  if (trick === "backflip") pose.pitch = -turn;
  if (trick === "spin") pose.spin += turn;
  if (trick === "roll") pose.tilt += turn;
  if (trick !== "none" && tk > 0 && tk < 1) {
    pose.tuck = Math.max(pose.tuck, 0.85 * Math.sin(tk * Math.PI)); // tuck tight while flipping
    pose.armsUp = lerp(pose.armsUp, 0.3, Math.sin(tk * Math.PI));
  }

  // Ahead of the camera on the kick, caught up during hang time, dips into the crouch.
  const kickLead = 0.55 * Math.sin(Math.PI * clamp01((local - climbStart) / ((climbEnd - climbStart) * 0.9))) * 1;
  const crouchDip = -0.12 * smooth(win(local, tuckStart, segLen)) - 0.12 * (1 - smooth(win(local, 0, climbStart + 2)));
  const hangBob = Math.sin(ph * 0.2) * 0.03 * smooth(win(local, hangStart, hangStart + 10));
  return { pose, lead: kickLead + crouchDip + hangBob };
};
