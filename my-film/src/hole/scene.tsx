import * as THREE from "three";
import { Actor } from "../kit/actor";
import type { PipFx, PipPose } from "../hop/Pip";
import { CameraRig, Exposure, type Cam } from "../core/rig";
import { Stars } from "../hop/props";
import { cam as kcam, clamp01, lerp, lerpV, push, smooth, win, type V3 } from "../kit";
import { BlackHole, FallStreaks, Glow, Helmet, Ship } from "./hole";
import {
  COUNT_AT, CRASH_AT, CROSS_AT, HORIZON_AT, JUMP, MERGE_AT, PHOTON_AT, SELF_AT, SING_AT, SPAG_AT, SPLIT_AT, TELE_AT, TRIP_END,
  fallU, oldAt, redAt, seenTime,
} from "./timeline";

export const cam = (p: V3, l: V3, f = 40): Cam => ({ ...kcam(p, l, f), far: 9000 });

/* ============================ the world (Lemon's side) ============================ */
export const RS = 20;
export const SHIP: V3 = [1.5, -2.75, 403];
export const LEMON: V3 = [SHIP[0], SHIP[1] + 0.3, SHIP[2]];
export const EYE: V3 = [LEMON[0], LEMON[1] + 0.95, LEMON[2]];
export const P0: V3 = [-0.6, -1.2, 407.6];
const limb = (deg: number): V3 => {
  const a = (deg * Math.PI) / 180;
  const q: V3 = [RS * 1.012 * Math.cos(a), RS * 1.012 * Math.sin(a), 0];
  return lerpV(EYE, q, 0.985);
};
export const NEW_DEG = 12;
export const EDGE: V3 = limb(NEW_DEG);
/** Pips that did this before: frozen on the edge, every one mid-wave */
export const OLD_PIPS: { p: V3; pose: Partial<PipPose> }[] = [
  { p: limb(NEW_DEG + 9), pose: { wave: 1, wavePhase: 1.2, mouth: 0.8 } },
  { p: limb(NEW_DEG + 18), pose: { armsUp: 1, mouth: 0.9 } },
  { p: limb(NEW_DEG + 27), pose: { wave: 1, wavePhase: -1.3, mouth: 0.5, tilt: 0.2 } },
  { p: limb(NEW_DEG + 36), pose: { spread: 1, mouth: 0.95 } },
  { p: limb(NEW_DEG + 45), pose: { wave: 1, wavePhase: 0.2, mouth: 0.7, lookX: 0.3 } },
  { p: limb(NEW_DEG + 54), pose: { armsUp: 0.6, tuck: 0.4, mouth: 0.4 } },
];

const PIP_ORANGE = new THREE.Color("#ff9a2e");
const RED1 = new THREE.Color("#d0200c");
const RED2 = new THREE.Color("#5c0805");
const redCol = (k: number) => (k < 0.5 ? PIP_ORANGE.clone().lerp(RED1, k * 2) : RED1.clone().lerp(RED2, (k - 0.5) * 2)).getStyle();

/** Pip in a fishbowl helmet. spin rotates the helmet too; stretch makes a noodle */
export const SpacePip: React.FC<{ t: number; at: V3; spin?: number; roll?: number; pitch?: number; pose?: Partial<PipPose>; fx?: Partial<PipFx>; stretch?: number; scale?: number }> = ({ t, at, spin = 0, roll = 0, pitch = 0, pose, fx, stretch = 1, scale = 1 }) => {
  const thin = 1 / Math.sqrt(stretch);
  return (
    <group position={at} rotation={[pitch, spin, roll]} scale={scale}>
      <group scale={[thin, stretch, thin]}>
        <group position={[0, -0.82, 0]}>
          <Actor t={t} a={{ who: "pip", at: [0, 0, 0], spin: 0, pose: { flutter: 0, ...pose }, fx }} />
          <Helmet />
        </group>
      </group>
    </group>
  );
};

/** where Pip is, as Lemon sees it */
export const pipWorld = (t: number): V3 => {
  const u = fallU(t);
  const p = lerpV(P0, EDGE, u);
  // the push-off: Pip clears the ship fast before gravity takes over
  const kick = Math.min(9, 9 * Math.max(0, t - JUMP)) * (1 - u);
  return [p[0], p[1], p[2] - kick];
};
const lemonSpin = (t: number) => (t < COUNT_AT ? lerp(-0.45, Math.PI, smooth(win(t, JUMP + 0.1, SPLIT_AT + 0.6))) : lerp(Math.PI, 0.35, smooth(win(t, COUNT_AT - 0.2, COUNT_AT + 0.8))));

export const World: React.FC<{ t: number; c: Cam; view: "wide" | "tele" | "face" }> = ({ t, c, view }) => {
  const pw = pipWorld(t);
  const red = redAt(t);
  const st = seenTime(t);
  const old = oldAt(t);
  const hook = t < JUMP;
  const glowK = view === "wide" ? 1 : 0.35;
  const pipPose: Partial<PipPose> = hook
    ? { wave: t > 0.8 ? 1 : 0, wavePhase: t * 9, mouth: 0.7, lookY: 0.05 }
    : t < JUMP + 0.6
      ? { armsUp: 1 - smooth(win(t, JUMP, JUMP + 0.6)), spread: smooth(win(t, JUMP, JUMP + 0.6)), mouth: 0.9 }
      : { wave: 1, wavePhase: st * 9, spread: 0.3, mouth: 0.75, blink: 0 };
  return (
    <>
      <CameraRig c={c} />
      <Exposure value={1.0} />
      <color attach="background" args={["#010105"]} />
      <Stars count={4200} radius={3000} seed={11} />
      <hemisphereLight args={["#6b7bb0", "#24121a", 0.45]} />
      <directionalLight position={[60, 120, 2000]} intensity={1.25} color="#dfe8ff" />
      <directionalLight position={[0, 8, -60]} intensity={2.4} color="#ffae6b" />
      <BlackHole rs={RS} t={t} glow={view === "wide" ? 1 : 0.3} halo={view === "wide" ? 1 : 0.8} />
      <pointLight position={[EYE[0] + 0.3, EYE[1] + 0.5, EYE[2] - 1.3]} intensity={4} distance={6} decay={1.5} color="#fff3e0" />
      <Ship position={SHIP} t={t}>
        <Actor
          t={t}
          a={{
            who: "lemon",
            at: [0, 0.3, 0],
            spin: lemonSpin(t),
            scale: 0.85,
            pose: { tilt: 0.12 * old, blink: t > 22 ? 0.3 * old : 0, mouth: t >= COUNT_AT ? 0.75 : 0.25 - 0.1 * old, lookY: 0.05, tuck: 0.25 * old, wave: t > 54.8 ? 0 : 0 },
            fx: { bodyColor: new THREE.Color("#ffd23f").lerp(new THREE.Color("#d9d2a6"), old).getStyle(), shrivel: 0.8 * old },
          }}
        />
      </Ship>
      {/* this Pip */}
      {view !== "face" && <SpacePip t={t} at={pw} spin={hook ? 0.15 : 0.1 * Math.sin(st * 0.8)} roll={hook ? 0 : 0.15 * Math.sin(st * 0.6)} pose={pipPose} fx={red > 0 ? { bodyColor: redCol(red) } : undefined} />}
      {view === "wide" && red > 0.2 && <Glow position={pw} size={(view === "wide" ? 4 : 2.2) * red} color="red" opacity={glowK * red} />}
      {/* every Pip before */}
      {OLD_PIPS.map((o, i) => (
        <group key={i}>
          <SpacePip t={0} at={o.p} spin={0} roll={0.1 * Math.sin(i * 2.1)} pose={{ ...o.pose, blink: 0 }} fx={{ bodyColor: redCol(1) }} />
          {view === "wide" && <Glow position={o.p} size={5.5} color="red" opacity={1} />}
        </group>
      ))}
    </>
  );
};

/* ---------------- world cameras ---------------- */
export const HOOK = cam([0, 0, 412], [0, -50.6, 0], 50);
const HOOK2 = cam([-0.05, 0.05, 411.4], [0, -50.6, 0], 48);
export const wideCam = (t: number): Cam => {
  if (t < SPLIT_AT) return push(t, 0, SPLIT_AT, HOOK, HOOK2);
  if (t < TELE_AT) return push(t, MERGE_AT, TELE_AT, cam([0.2, 0.5, 413.5], [0, -48, 0], 50), cam([0.4, -0.6, 410.2], [0, -44, 0], 44));
  // Lemon turns round: close on the old lemon, the hole behind
  return push(t, COUNT_AT, END_AT_CAM, cam([1.8, -1.2, 407.1], [1.1, -2.1, 380], 40), cam([1.75, -1.28, 406.6], [1.1, -2.15, 380], 38));
};
const END_AT_CAM = 56.1;

/** Lemon's telescope: always on Pip, zoomed so Pip stays the same size */
export const teleCam = (t: number): Cam => {
  const p = pipWorld(t);
  const look: V3 = [p[0], p[1] + 0.05, p[2]];
  const d = Math.hypot(look[0] - EYE[0], look[1] - EYE[1], look[2] - EYE[2]);
  const fov = (2 * Math.atan(1.25 / d) * 180) / Math.PI;
  return { ...cam(EYE, look, Math.min(34, fov)), near: 0.5 };
};
/** the final telescope pan up the edge, past every frozen Pip */
export const teleFull = (t: number): Cam => {
  const k = smooth(win(t, TELE_AT + 0.3, COUNT_AT - 0.1));
  const a = NEW_DEG + 52 * k;
  const q = limb(a);
  const look: V3 = q;
  const d = Math.hypot(look[0] - EYE[0], look[1] - EYE[1], look[2] - EYE[2]);
  const fov = (2 * Math.atan(lerp(2.2, 4.6, smooth(win(t, TELE_AT, TELE_AT + 1.2))) / d) * 180) / Math.PI;
  return { ...cam(EYE, look, fov), near: 0.5 };
};
/** the face-cam on Lemon */
export const faceCam = (t: number): Cam => {
  const head: V3 = [LEMON[0], LEMON[1] + 0.82, LEMON[2]];
  const sway = 0.04 * Math.sin(t * 0.7);
  return cam([head[0] + 0.32 + sway, head[1] + 0.12, head[2] - 2.0], [head[0], head[1] - 0.05, head[2]], 34);
};

/* ============================ Pip's side (own frame) ============================ */
export const PIPCAM_SELFIE = cam([0.5, 1.0, 4.4], [0, 0.85, 0], 42);
const ORBIT_R = 30;
const COPY_DT = 0.45;
const copyAt = (k: number): { p: V3; tilt: number } => {
  const a = k * 0.125;
  return { p: [0, -ORBIT_R + ORBIT_R * Math.cos(a), -ORBIT_R * Math.sin(a)], tilt: -a };
};
/** Pip's own pose on the photon-sphere beat (copies replay it late) */
const photonPose = (t: number): Partial<PipPose> => ({
  spread: 0.4,
  lookX: 0.6 * smooth(win(t, SELF_AT, SELF_AT + 0.4)) * (1 - smooth(win(t, 15.6, 16.2))),
  tilt: 0.2 * smooth(win(t, SELF_AT + 0.5, SELF_AT + 0.9)),
  wave: t > 14.2 && t < 16.2 ? 1 : 0,
  wavePhase: t * 10,
  armsUp: t > 13.0 && t < 14.2 ? 0.6 : 0,
  mouth: 0.5,
});
const D_FALL = (t: number) => lerp(260, 34, Math.pow(smooth(win(t, SPLIT_AT - 0.7, PHOTON_AT)), 0.75));
const D_HOR = (t: number) => lerp(30, 20.05, smooth(win(t, HORIZON_AT, CROSS_AT))) - 3 * smooth(win(t, CROSS_AT, SPAG_AT));
export const stretchAt = (t: number) => (t < SPAG_AT + 0.8 ? 1 : 1 + 0.6 * smooth(win(t, SPAG_AT + 0.8, 25)) + 7.5 * Math.pow(win(t, 25.5, SING_AT), 1.4));
const inside = (t: number) => t >= CROSS_AT + 0.12;

export const pipCam = (t: number): Cam => {
  if (t < PHOTON_AT) return push(t, SPLIT_AT, PHOTON_AT, cam([0.45, 1.0, 4.6], [0, 0.9, 0], 42), cam([0.5, 0.95, 4.0], [0, 0.88, 0], 42));
  if (t < HORIZON_AT) return push(t, PHOTON_AT, HORIZON_AT, cam([3.6, 1.7, 3.4], [-0.1, -0.9, -5.0], 44), cam([3.2, 1.6, 2.9], [-0.1, -0.9, -5.0], 44));
  if (t < SPAG_AT) return push(t, HORIZON_AT, SPAG_AT, cam([0.5, 1.0, 4.4], [0, 0.85, 0], 42), cam([0.45, 0.95, 3.8], [0, 0.85, 0], 42));
  const s = stretchAt(Math.min(t, SING_AT));
  const d = 3.6 + 0.95 * s;
  const base = cam([d * 0.62, 0.15 * s, d * 0.8], [0, 0, 0], 42);
  if (t < SING_AT) return base;
  // the noodle zips down into the centre
  return push(t, SING_AT, CRASH_AT, base, cam([d * 0.62, -10, d * 0.8], [0, -30, 0], 50));
};

export const PipScene: React.FC<{ t: number }> = ({ t }) => {
  const c = pipCam(t);
  const photon = t >= PHOTON_AT && t < HORIZON_AT;
  const horizon = t >= HORIZON_AT && t < SPAG_AT;
  const fall = t < PHOTON_AT;
  const deep = t >= SPAG_AT;
  if (t >= TRIP_END) return <color attach="background" args={["#000000"]} />;
  const D = fall ? D_FALL(t) : D_HOR(t);
  const hy = 1 + 0.14 * (D + 4.4);
  const singK = smooth(win(t, SING_AT, CRASH_AT));
  const dropY = -Math.pow(Math.max(0, t - SING_AT), 2.4) * 6;
  return (
    <>
      <CameraRig c={c} shake={deep ? [Math.sin(t * 61) * 0.02 * (1 + singK * 6), Math.cos(t * 47) * 0.02 * (1 + singK * 6), 0] : [0, 0, 0]} />
      <Exposure value={1.0} />
      <color attach="background" args={[inside(t) ? "#07020a" : "#010105"]} />
      {!inside(t) && <Stars count={4200} radius={3000} seed={5} />}
      <hemisphereLight args={[deep || inside(t) ? "#8a3c6a" : "#6b7bb0", "#24121a", 0.5]} />
      <directionalLight position={[3, 5, 10]} intensity={deep ? 2.2 : 1.3} color="#dfe8ff" />
      {deep && <directionalLight position={[8, -2, 4]} intensity={1.6} color="#ff9ad5" />}
      <directionalLight position={[0, 4, -10]} intensity={inside(t) ? 0.6 : 2.2} color="#ffae6b" />
      {fall && <BlackHole position={[0, hy, -D]} rs={RS} t={t} tilt={0.16} />}
      {photon && <BlackHole position={[0, -ORBIT_R, 0]} rs={RS} t={t} disk={0} glow={0.6} />}
      {horizon && !inside(t) && (
        <>
          <BlackHole position={[0, 0.85, -D]} rs={RS} t={t} disk={0.6} tilt={0.3} />
          <HorizonNet at={[0, 0.85, -D]} k={smooth(win(t, HORIZON_AT + 0.6, CROSS_AT - 0.8))} />
        </>
      )}
      {(inside(t) || deep) && (
        <>
          <FallStreaks t={t} k={horizon ? smooth(win(t, CROSS_AT, SPAG_AT)) : 1} />
          <Glow position={[0, -60, -10]} size={lerp(60, 160, singK)} color={singK > 0.5 ? "white" : "violet"} opacity={0.7 + 0.3 * singK} />
          <pointLight position={[0, -8, 0]} intensity={30 + 200 * singK} distance={0} decay={1.2} color="#d68cff" />
        </>
      )}
      {/* Pip */}
      {fall && <SpacePip t={t} at={[0, 0.82, 0]} spin={0.15 * Math.sin(t * 0.9)} roll={0.18 * Math.sin(t * 0.7)} pose={{ spread: 0.8, mouth: t > 3.2 && t < 5.4 ? 0.95 : 0.6, lookY: 0.1, phase: t * 30, flail: 0.25 }} />}
      {photon && (
        <>
          <SpacePip t={t} at={[0, 0.82, 0]} spin={Math.PI} pose={photonPose(t)} />
          {[1, 2, 3, 4, 5, 6].map((k) => {
            const cp = copyAt(k);
            return (
              <group key={k} position={cp.p} rotation={[cp.tilt, 0, 0]}>
                <SpacePip t={t - k * COPY_DT} at={[0, 0.82, 0]} spin={Math.PI} pose={photonPose(t - k * COPY_DT)} />
              </group>
            );
          })}
        </>
      )}
      {horizon && <SpacePip t={t} at={[0, 0.82, 0]} spin={0.1 * Math.sin(t)} pose={{ spread: t > CROSS_AT + 0.4 ? 1 : 0.5, mouth: t > CROSS_AT + 0.5 ? 0.3 : 0.55, lookX: t > CROSS_AT - 0.6 && t < CROSS_AT + 0.4 ? -0.5 : 0, tilt: t > CROSS_AT + 0.5 ? 0.18 : 0 }} />}
      {deep && (
        <SpacePip
          t={t}
          at={[0, dropY, 0]}
          spin={0.5}
          pose={{ armsUp: 0.9, mouth: t > 28.3 && t < 31.3 ? 1 : 0.6, lookY: -0.3, spread: 0.2, flail: 0.4, phase: t * 30 }}
          stretch={stretchAt(Math.min(t, SING_AT + 2))}
        />
      )}
    </>
  );
};

const netTex = () => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.strokeStyle = "rgba(120,230,255,0.9)";
  g.lineWidth = 2;
  for (let i = 0; i <= 32; i++) {
    g.beginPath();
    g.moveTo((i / 32) * 512, 0);
    g.lineTo((i / 32) * 512, 256);
    g.stroke();
  }
  for (let j = 0; j <= 16; j++) {
    g.beginPath();
    g.moveTo(0, (j / 16) * 256);
    g.lineTo(512, (j / 16) * 256);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
};
let NET: THREE.MeshBasicMaterial | null = null;
const HorizonNet: React.FC<{ at: V3; k: number }> = ({ at, k }) => {
  if (!NET) NET = new THREE.MeshBasicMaterial({ map: netTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  NET.opacity = 0.45 * clamp01(k);
  return k < 0.01 ? null : (
    <mesh position={at} material={NET} renderOrder={7}>
      <sphereGeometry args={[RS * 1.003, 96, 64]} />
    </mesh>
  );
};

