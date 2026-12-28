import { CameraRig, Cam, Exposure } from "../core/rig";
import { Actor } from "../kit/actor";
import { V3, cam as kcam, clamp01, lerp, lerpV, smooth } from "../kit";
import { Phone } from "../drop/world";
import { ALARM, ASLEEP, BONK, JOLT, S_H24, S_MORN, S_REAL, S_SLEPT, shotAt } from "./timeline";
import { BED_AT, Bowl, DESK_AT, DESK_TOP, Room, Sparkles, Zzz } from "./world";

const cam = (p: V3, l: V3, f = 44): Cam => ({ ...kcam(p, l, f), near: 0.02, far: 200 });
const ease = (k: number) => smooth(clamp01(k));
const camLerp = (a: Cam, b: Cam, k: number): Cam => ({ ...a, pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) });
const shakeV = (t: number, a: number): V3 => [a * Math.sin(t * 61), a * Math.sin(t * 47 + 1), a * Math.sin(t * 53 + 2)];

export const PIP_S = 0.78;
const LEM_S = PIP_S * 0.95;
const BED_PIP: V3 = [BED_AT[0], 0.5, BED_AT[2] - 0.35];

/** a wrecked, sleepless Pip */
const wrecked = (t: number, tired: number, extra: Record<string, number> = {}) => ({
  tired,
  blink: 0.25 + 0.35 * tired + 0.08 * Math.sin(t * 2.3),
  mouth: 0.25 + 0.1 * tired,
  tilt: 0.06 * tired * Math.sin(t * 1.7),
  squash: 1 - 0.03 * tired + 0.01 * Math.sin(t * 2),
  ...extra,
});

export const SleepScene: React.FC<{ t: number }> = ({ t }) => {
  const { id, k, from } = shotAt(t);
  let c: Cam;
  let shake = 0.0015;
  let body: React.ReactNode = null;
  const talk = (amt = 0.45) => 0.3 + amt * Math.abs(Math.sin(t * 11));

  if (id === "hook") {
    // day 11: the phone's glow on a wrecked face at 3am
    const at: V3 = [-0.55, 0, -0.75];
    c = camLerp(cam([-0.5, 0.74, 1.45], [-0.55, 0.6, -0.75], 40), cam([-0.52, 0.72, 1.1], [-0.55, 0.61, -0.75], 40), ease(k));
    shake = 0.004;
    body = (
      <>
        <Room day={0} lamp={0.25} cans={40} clock="03:00" />
        <pointLight position={[at[0], 0.5, at[2] + 0.7]} intensity={0.55} distance={1.4} color="#9fd0ff" />
        <Actor t={t} a={{ who: "pip", at, spin: 0, scale: PIP_S, pose: wrecked(t, 1, { clasp: 1, lookY: -0.35, tilt: 0.08 * Math.sin(t * 3) }), both: <Phone position={[0, 0.0, 0.08]} rotation={[-0.6, 0, 0]} w={0.13} screen="lock" glow={0.7} /> }} />
      </>
    );
  } else if (id === "h24") {
    // walks straight into the door frame
    const u = clamp01((t - S_H24) / (BONK - S_H24));
    const back = t > BONK ? ease((t - BONK) / 0.25) : 0;
    const x = lerp(-0.45, -1.62, u) + back * 0.18;
    const z = -0.02 + 0.12 * Math.sin(u * 7) * (1 - u);
    const hit = t > BONK && t < BONK + 0.5 ? 1 - (t - BONK) / 0.5 : 0;
    c = camLerp(cam([0.6, 0.85, 2.0], [-1.4, 0.58, 0.1], 44), cam([0.3, 0.82, 1.8], [-1.55, 0.58, 0.15], 44), ease(k));
    shake = 0.002 + hit * 0.03;
    body = (
      <>
        <Room day={1} lamp={0} cans={14} clock="08:00" />
        <Actor
          t={t}
          a={{
            who: "pip",
            at: [x, 0, z],
            spin: lerp(-Math.PI / 2 + 0.25 * Math.sin(t * 2.5), 0.8, back),
            scale: PIP_S,
            walking: t < BONK,
            pose: wrecked(t, 0.35, { tilt: 0.18 * Math.sin(t * 2.2), squash: 1 - 0.18 * hit, fear: hit, mouth: hit > 0 ? 0.9 : 0.35, spread: hit * 0.8 }),
          }}
        />
      </>
    );
  } else if (id === "h48" || id === "d3" || id === "lem") {
    // cereal microsleep, then the lamp starts talking
    const pipAt: V3 = [-0.62, 0, -0.95];
    let pitch = 0;
    let splash = 0;
    let pose: Record<string, number> = wrecked(t, 0.6, { lookY: -0.5 });
    if (id === "h48") {
      const drop = ease((t - ASLEEP - 0.05) / 0.18);
      const up = ease((t - JOLT) / 0.12);
      pitch = 0.75 * drop * (1 - up);
      splash = t > JOLT ? clamp01((t - JOLT) / 0.5) : 0;
      pose = drop > 0.5 && up < 0.5 ? { ...pose, blink: 1, mouth: 0.15 } : up > 0 ? { ...pose, blink: 0, fear: 1, mouth: 0.8, lookY: 0.1 } : pose;
    } else {
      pose = wrecked(t, 0.8, { fear: 0.8, blink: 0.05, mouth: 0.55, lookY: -0.2, lookX: -0.4 });
    }
    const purple = id === "h48" ? 0 : ease((t - (id === "d3" ? from + 0.6 : 0)) / 0.5);
    if (id === "h48") c = camLerp(cam([-0.45, 0.76, 1.3], [-0.6, 0.58, -0.95], 40), cam([-0.48, 0.74, 1.05], [-0.6, 0.57, -0.95], 40), ease(k));
    else if (id === "d3") c = camLerp(cam([-0.15, 0.76, 1.1], [-0.7, 0.62, -1.1], 40), cam([-0.25, 0.74, 0.8], [-0.7, 0.62, -1.1], 40), ease(k));
    else c = camLerp(cam([-1.32, 0.82, -0.55], [-1.02, 0.66, -1.5], 40), cam([-1.28, 0.8, -0.75], [-1.02, 0.67, -1.5], 40), ease(k));
    body = (
      <>
        <Room day={id === "h48" ? 0.9 : 0} lamp={id === "h48" ? 0.2 : 1} cans={id === "h48" ? 20 : 26} purple={purple} clock={id === "h48" ? "09:00" : "02:00"} />
                <Actor t={t} a={{ who: "pip", at: pipAt, spin: id === "h48" ? 0.12 : -0.35, scale: PIP_S, pose: { ...pose, pitch, clasp: id === "h48" ? 1 : 0, ...(id === "h48" ? {} : { spread: 0.4 }) }, both: id === "h48" ? <Bowl position={[0, -0.08, 0.02]} splash={splash} /> : undefined }} />
        {id !== "h48" && (
          <>
            <pointLight position={[-0.3, 0.9, 0.2]} intensity={1.2 * purple} distance={2.5} color="#c77dff" />
            <Actor t={t} a={{ who: "lemon", at: [DESK_AT[0] - 0.17, DESK_TOP, DESK_AT[2] + 0.05], spin: 0.3, scale: LEM_S * 0.28 * purple, pose: { mouth: id === "lem" ? talk(0.55) : 0.3, blink: 0.1, wave: id === "lem" ? 1 : 0, wavePhase: t * 7, lookX: 0.2 } }} />
            <Sparkles position={[DESK_AT[0] - 0.17, DESK_TOP, DESK_AT[2] + 0.05]} t={t} on={purple} />
          </>
        )}
      </>
    );
  } else if (id === "real") {
    // time-lapse: 11 days pass outside the window, the cans pile up
    const u = clamp01((t - S_REAL) / (S_SLEPT - S_REAL));
    const day = 0.5 + 0.5 * Math.sin(t * 9);
    c = camLerp(cam([1.4, 1.3, 2.1], [-0.1, 0.58, -0.9], 46), cam([0.8, 1.22, 2.2], [0.05, 0.6, -0.9], 46), ease(k));
    body = (
      <>
        <Room day={day} lamp={1 - day} cans={26 + u * 60} clock="--:--" />
        <Actor t={t} a={{ who: "pip", at: [0.5, 0.18, -0.55], spin: -0.5, scale: PIP_S, pose: wrecked(t, 0.6 + 0.4 * u, { lookX: 0.3, lookY: 0.15 }) }} />
      </>
    );
  } else {
    // asleep in bed; alarm; Lemon: "Morning!"
    const awake = id === "morn";
    const tl = clamp01((t - S_SLEPT) / (ALARM - S_SLEPT));
    const day = id === "alarm" || awake ? 1 : id === "guin" ? 0.25 : 0.5 + 0.5 * Math.sin(t * 4);
    if (id === "slept") c = camLerp(cam([1.2, 2.0, 0.55], [1.15, 0.45, -1.25], 44), cam([1.18, 1.85, 0.3], [1.15, 0.45, -1.3], 44), ease(k));
    else if (id === "guin") c = camLerp(cam([-0.2, 1.45, 0.9], [1.05, 0.5, -1.2], 44), cam([0.05, 1.35, 0.6], [1.05, 0.5, -1.25], 44), ease(k));
    else if (id === "alarm") c = cam([BED_AT[0] - 0.7, 0.64, BED_AT[2] - 0.05], [BED_AT[0] - 0.7, 0.52, BED_AT[2] - 0.75], 40);
    else c = camLerp(cam([0.5, 1.2, 1.6], [0.8, 0.72, -1.0], 44), cam([0.55, 1.15, 1.35], [0.8, 0.72, -1.0], 44), ease(k));
    shake = id === "alarm" ? 0.01 : awake ? 0.006 : 0.0015;
    const jolt = awake ? ease((t - S_MORN) / 0.1) : 0;
    body = (
      <>
        {id === "guin" && <pointLight position={[0.9, 1.5, -0.4]} intensity={1.6} distance={3} color="#a9b8ff" />}
        <Room day={day} lamp={id === "guin" ? 0.7 : 0} cans={86} clock={id === "alarm" || awake ? (Math.sin(t * 20) > 0 ? "07:00" : "  :  ") : tl < 0.5 ? "11:00" : "01:00"} />
        <group position={BED_PIP} rotation={[-Math.PI / 2 + 0.25 + jolt * 0.5, 0, 0]}>
          <Actor t={t} a={{ who: "pip", at: [0, -0.5, 0], spin: 0, scale: PIP_S, pose: awake ? { fear: 1, blink: 0, mouth: 0.85, tired: 0.3, spread: 0.6 } : { blink: 1, mouth: 0.15 + 0.1 * Math.sin(t * 2.5), tired: 0.6 * (1 - tl), squash: 1 + 0.02 * Math.sin(t * 2.5) } }} />
        </group>
        {!awake && id !== "alarm" && <Zzz position={[BED_PIP[0] + 0.1, BED_PIP[1] + 0.35, BED_PIP[2]]} t={t} />}
        {id === "alarm" && <pointLight position={[BED_AT[0] - 0.7, 0.6, BED_AT[2] - 0.5]} intensity={Math.sin(t * 20) > 0 ? 1.5 : 0} distance={0.8} color="#ff2020" />}
        {awake && <Actor t={t} a={{ who: "lemon", at: [0.25, 0, -0.45], spin: 0.6, scale: LEM_S, lift: 0.12 * Math.abs(Math.sin((t - S_MORN) * 9)) * (t - S_MORN < 0.6 ? 1 : 0), pose: { armsUp: 1, mouth: talk(0.6), blink: 0, lookX: 0.3 } }} />}
      </>
    );
  }
  return (
    <>
      <CameraRig c={c} shake={shakeV(t, shake)} />
      <Exposure value={0.75} />
      {body}
    </>
  );
};
