import * as THREE from "three";
import { Pip, PipPose, defaultPose } from "../hop/Pip";
import { Earth, Stars } from "../hop/props";
import { CameraRig, Cam, Exposure, Sun } from "../core/rig";
import { lerpV } from "../core/world";
import { AD1_AT, AD2_AT, FLIP_AT, GAVEL_AT, GIFT_OPEN, NOTSURE_AT, PAPER_OPEN, POINT_AT, ZIP_AT, bump, lerp, sectionAt, smooth, win } from "./timeline";
import { Billboard, Courtroom, Gavel, GiftBox, Haircut, Newspaper, Signpost, Stage, Street, V3 } from "./world";

const cam = (pos: V3, look: V3, fov = 40): Cam => ({ pos, look, fov, near: 0.05, far: 2000 });
const lerpCam = (a: Cam, b: Cam, k: number): Cam => ({ pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k), near: 0.05, far: 2000 });

/* ---------------- characters ---------------- */
const H = 1.2;
const S = H / 1.44;
const BODY_Y = 0.98 * S;
const COLORS = { lime: "#7bc043", lemon: "#ffd23f", plum: "#8e4fbf" } as const;
type Who = "pip" | keyof typeof COLORS;
const BLINKS = [2.4, 6.1, 10.2, 14.9, 18.3, 21.7, 28.4, 33.1, 39.6, 46.0, 50.2, 55.7, 58.1];
const blinkAt = (t: number, off = 0) => Math.max(0, ...BLINKS.map((b) => 1 - Math.abs(t + off - b) / 0.09));
type Actor = { who: Who; at: V3; spin: number; pose?: Partial<PipPose>; held?: React.ReactNode; both?: React.ReactNode; zip?: number; scale?: number; walking?: boolean; extra?: React.ReactNode };
const ActorAt: React.FC<{ t: number; a: Actor }> = ({ t, a }) => {
  const off = a.who === "pip" ? 0 : a.who === "lemon" ? 0.9 : a.who === "lime" ? 1.7 : 2.3;
  const p: PipPose = {
    ...defaultPose,
    squash: 1 + 0.012 * Math.sin(t * 3.1 + off),
    pedal: a.walking ? 1 : 0,
    phase: t * 40,
    ...a.pose,
    spin: a.spin,
    blink: Math.max(a.pose?.blink ?? 0, blinkAt(t, off)),
  };
  const s = a.scale ?? 1;
  const bob = a.walking ? Math.abs(Math.sin(t * 40 * 0.55)) * 0.018 : 0;
  return (
    <group position={a.at} scale={s}>
      <Pip
        pose={p}
        position={[0, BODY_Y * p.squash * (1 - 0.2 * (p.tuck ?? 0)) + bob, 0]}
        scale={S}
        fx={a.who === "pip" ? undefined : { xray: 0, stress: 0, crack: 0, bodyColor: COLORS[a.who] }}
        held={a.held}
        heldBoth={a.both}
        zip={a.zip}
      />
      {a.extra}
    </group>
  );
};

/* ---------------- places ---------------- */
const X_HOOK = 0.2; // in front of the SALON
const X_TALK = 14;
const X_ADS = 30;
const X_WRONG = 46;
const X_PAPER = 62;
const PAPER_W = 0.6;
const PAPER_H = 0.82;
const INSERT: V3 = [X_PAPER, 1.05, 3.0]; // the paper's top edge in the close-up insert

/* ---------------- who stands where, doing what ---------------- */
const actors = (t: number): Actor[] => {
  const sec = sectionAt(t).id;
  switch (sec) {
    case "hook": {
      const zip = smooth(win(t, ZIP_AT, ZIP_AT + 0.3));
      return [
        { who: "pip", at: [X_HOOK - 0.43, 0, 0], spin: 0.45, zip, pose: { mouth: zip > 0.05 ? 0 : 0.75, lookX: zip > 0.5 ? -0.5 : 0.4, lookY: zip > 0.5 ? 0.1 : 0.2, spread: 0.35 * smooth(win(t, ZIP_AT + 0.3, ZIP_AT + 0.6)), squash: 1 + 0.012 * Math.sin(t * 3.1) - 0.04 * bump(t, ZIP_AT, ZIP_AT + 0.4, 0.05, 0.3), tilt: zip * 0.08 * Math.sin(t * 7) } },
        {
          who: "lime",
          at: [X_HOOK + 0.43, 0, 0],
          spin: -0.45,
          pose: { mouth: 0.8, lookX: -0.4, lookY: 0.1, wave: bump(t, 0.2, 1.4, 0.2, 0.3), wavePhase: t * 9, squash: 1 + 0.03 * Math.sin(t * 9) * bump(t, 0.2, 1.4) },
          extra: (
            <group position={[0, BODY_Y + 0.07, 0]} rotation={[0, -0.45, 0]}>
              <Haircut position={[0, 0, 0]} s={S} />
            </group>
          ),
        },
      ];
    }
    case "talk": {
      if (t < 12.5) {
        const awk = smooth(win(t, 11.2, 11.6));
        return [
          { who: "pip", at: [X_TALK - 0.48, 0, 0], spin: 0.45, pose: { mouth: t > 10.5 && t < 12.4 ? 0.35 + 0.2 * Math.abs(Math.sin(t * 9)) : 0.3, lookX: 0.4, lookY: t > 10.6 ? -0.2 : 0.1, tilt: -0.08 } },
          { who: "lemon", at: [X_TALK + 0.48, 0, 0], spin: -0.45, pose: { mouth: lerp(0.7, 0.15, awk), lookX: lerp(-0.4, 0.6, awk), lookY: lerp(0.1, 0.3, awk), wave: bump(t, 9.1, 10.2, 0.2, 0.2) * 0.7, wavePhase: t * 9, tilt: 0.12 * awk, squash: 1 - 0.03 * awk } },
        ];
      }
      const hand = smooth(win(t, 12.9, 13.2));
      const open = smooth(win(t, GIFT_OPEN, GIFT_OPEN + 0.35));
      const sad = smooth(win(t, 14.6, 15.0));
      const box = <GiftBox open={open} />;
      return [
        { who: "pip", at: [X_TALK - 0.45, 0, 0], spin: 0.45, both: hand > 0.5 ? <group scale={1.2} position={[0, -0.05, 0.05]}>{box}</group> : undefined, pose: { clasp: hand, mouth: t > 13.9 && t < 15.9 ? 0.25 : 0.5, lookX: 0.2, lookY: open > 0.5 ? -0.5 : 0.1, tilt: open > 0.5 ? -0.1 : 0 } },
        { who: "plum", at: [X_TALK + 0.48, 0, 0], spin: -0.45, both: hand <= 0.5 ? <group scale={1.2} position={[0, -0.05, 0.05]}>{box}</group> : undefined, pose: { clasp: 1 - hand, mouth: lerp(0.8, 0.05, sad), lookX: -0.4, lookY: lerp(0.1, -0.5, sad), tilt: 0.18 * sad, squash: 1 - 0.06 * sad } },
      ];
    }
    case "ads":
      return [];
    case "court": {
      const raise = smooth(win(t, 25.9, 26.25));
      const bang = smooth(win(t, GAVEL_AT - 0.05, GAVEL_AT + 0.03));
      return [
        { who: "lemon", at: [-0.55, 0.44, -1.75], spin: 0, held: <group position={[0, 0.08, 0.05]}><Gavel /></group>, pose: { armsUp: raise * (1 - 0.65 * bang), mouth: t < 24.9 ? 0.6 : 0.3, lookX: 0.5, lookY: -0.1, tilt: 0.06 } },
        { who: "plum", at: [1.25, 0, -0.75], spin: -0.25, pose: { mouth: t > 25 && t < 26.3 ? 0.25 : 0.1, lookX: -0.6, lookY: 0.25, tilt: -0.1, squash: 1 - 0.04 * smooth(win(t, 24.9, 25.2)) } },
      ];
    }
    case "stage": {
      const ns = smooth(win(t, NOTSURE_AT, NOTSURE_AT + 0.3));
      return [
        { who: "plum", at: [0, 0.5, -1.45], spin: 0, pose: { mouth: lerp(0.7, 0.2, ns), wave: t < NOTSURE_AT ? 0.5 + 0.2 * Math.sin(t * 3) : 0, wavePhase: t * 4, lookX: ns * 0.5 * Math.sin(t * 1.2), lookY: lerp(0.1, -0.15, ns), tilt: 0.12 * ns, spread: t > 36 ? smooth(win(t, 36, 36.3)) * 0.5 : 0 } },
        { who: "lemon", at: [-0.65, 0, 1.3], spin: Math.PI, pose: { wave: bump(t, 34.2, 36.2, 0.2, 0.3), wavePhase: t * 8, lookY: 0.5 } },
        { who: "lime", at: [0.75, 0, 1.45], spin: Math.PI + 0.1, pose: { lookY: 0.5 } },
      ];
    }
    case "wrong": {
      const go = smooth(win(t, 40.6, 41.0));
      const x = X_WRONG - 0.35 + Math.max(0, t - 40.8) * 1.3;
      return [
        { who: "lemon", at: [X_WRONG + 0.45, 0, 0], spin: -0.3, pose: { wave: bump(t, POINT_AT - 0.1, 41.5, 0.2, 0.3), wavePhase: 1.2, mouth: t < 40.6 ? 0.75 : 0.5, lookX: 0.6, lookY: 0.2, squash: 1 + 0.02 * Math.sin(t * 8) } },
        { who: "pip", at: [x, 0, 0.15], spin: lerp(0.4, Math.PI / 2, go), walking: t > 40.8, pose: { lookX: lerp(0.4, 0, go), lookY: 0.1, mouth: 0.5 } },
      ];
    }
    case "paper": {
      if (t < 47) {
        const up = smooth(win(t, 44.0, 44.4));
        const unf = smooth(win(t, PAPER_OPEN - 0.4, PAPER_OPEN));
        return [
          {
            who: "pip",
            at: [X_PAPER, 0, 0],
            spin: 0,
            both: up > 0.05 ? (
              <group position={[0, 0.1, 0.06]} rotation={[0.15, Math.PI, 0]} scale={[1, lerp(0.45, 1, unf), 1]}>
                <Newspaper w={PAPER_W / S} h={PAPER_H / S} flip={0} />
              </group>
            ) : undefined,
            pose: { clasp: up, lookY: -0.55, mouth: 0.3, lookX: 0 },
          },
        ];
      }
      return [];
    }
    case "horo": {
      if (t < 54.2) return [];
      const shrug = smooth(win(t, 54.6, 55.0));
      return [
        {
          who: "pip",
          at: [X_PAPER, 0, 0],
          spin: 0,
          both:
            shrug < 0.5 ? (
              <group position={[0, 0.1, 0.06]} rotation={[0.15, Math.PI, 0]}>
                <Newspaper w={PAPER_W / S} h={PAPER_H / S} flip={1} />
              </group>
            ) : undefined,
          pose: { clasp: 1 - shrug, spread: shrug * 0.8, lookY: lerp(-0.4, 0.1, shrug), lookX: 0, mouth: 0.2, tilt: 0.12 * shrug, squash: 1 + 0.03 * shrug },
        },
      ];
    }
    case "cta":
    default:
      return [{ who: "pip", at: [X_PAPER, 0, 0], spin: 0, pose: { wave: smooth(win(t, 56.3, 56.7)), wavePhase: Math.sin(t * 9) * 1.2 + 1, mouth: 0.75, lookY: 0.2 } }];
  }
};

/* ---------------- camera ---------------- */
export const camAt = (t: number): Cam => {
  const sec = sectionAt(t).id;
  switch (sec) {
    case "hook": {
      if (t < ZIP_AT + 0.35) return lerpCam(cam([X_HOOK, 2.0, 4.4], [X_HOOK, 0.72, 0]), cam([X_HOOK, 1.95, 4.2], [X_HOOK, 0.72, 0]), smooth(win(t, 0, ZIP_AT + 0.35)));
      // punch in on the zip
      return lerpCam(cam([X_HOOK - 0.32, 1.0, 2.6], [X_HOOK - 0.43, 0.82, 0]), cam([X_HOOK - 0.34, 0.98, 2.35], [X_HOOK - 0.43, 0.82, 0]), smooth(win(t, ZIP_AT + 0.35, 3)));
    }
    case "count":
      return lerpCam(cam([0, 0.1, 8.0], [0, 0.15, 0]), cam([0, 0.1, 7.4], [0, 0.15, 0]), smooth(win(t, 3, 9)));
    case "talk":
      if (t < 12.5) return lerpCam(cam([X_TALK, 1.2, 4.3], [X_TALK, 0.92, 0]), cam([X_TALK, 1.15, 3.9], [X_TALK, 0.92, 0]), smooth(win(t, 9, 12.5)));
      return lerpCam(cam([X_TALK, 1.15, 4.0], [X_TALK, 0.9, 0]), cam([X_TALK - 0.2, 1.05, 3.4], [X_TALK - 0.15, 0.88, 0]), smooth(win(t, 12.5, 16)));
    case "ads": {
      const k = smooth(win(t, 19.2, 20.0));
      return lerpCam(cam([X_ADS - 0.75, 1.85, 5.6], [X_ADS - 0.85, 2.0, -1.0]), cam([X_ADS + 0.75, 1.85, 5.6], [X_ADS + 0.85, 2.0, -1.0]), k);
    }
    case "court": {
      if (t < 25) return lerpCam(cam([-0.45, 1.45, 1.7], [-0.55, 1.3, -1.75]), cam([-0.45, 1.42, 1.4], [-0.55, 1.3, -1.75]), smooth(win(t, 23, 25)));
      if (t < GAVEL_AT - 0.6) return cam([1.0, 1.2, 1.7], [1.25, 0.95, -0.75]);
      return lerpCam(cam([0.35, 1.85, 5.9], [0.35, 1.05, -1.0]), cam([0.35, 1.8, 5.5], [0.35, 1.05, -1.0]), smooth(win(t, GAVEL_AT - 0.6, 30)));
    }
    case "stage": {
      if (t < NOTSURE_AT) return lerpCam(cam([0.1, 1.55, 4.4], [0, 1.35, -1.0]), cam([0.1, 1.55, 4.0], [0, 1.4, -1.0]), smooth(win(t, 30, NOTSURE_AT)));
      if (t < 34.2) return cam([0.05, 1.75, 1.05], [0, 1.55, -1.45]);
      if (t < 36.0) return cam([0.15, 1.5, 4.2], [-0.2, 1.3, -0.5]);
      return cam([0.05, 1.75, 1.05], [0, 1.55, -1.45]);
    }
    case "wrong":
      return lerpCam(cam([X_WRONG - 0.45, 1.5, 6.0], [X_WRONG - 0.45, 1.35, 0]), cam([X_WRONG - 0.2, 1.5, 5.7], [X_WRONG - 0.2, 1.35, 0]), smooth(win(t, 38, 44)));
    case "paper": {
      if (t < 47) return lerpCam(cam([X_PAPER, 1.05, 2.9], [X_PAPER, 0.75, 0]), cam([X_PAPER, 1.0, 2.6], [X_PAPER, 0.75, 0]), smooth(win(t, 44, 47)));
      const pc = INSERT[1] - PAPER_H / 2;
      return lerpCam(cam([X_PAPER, pc - 0.05, INSERT[2] + 1.75], [X_PAPER, pc - 0.07, INSERT[2]]), cam([X_PAPER, pc - 0.05, INSERT[2] + 1.66], [X_PAPER, pc - 0.07, INSERT[2]]), smooth(win(t, 47, 52)));
    }
    case "horo": {
      const pc = INSERT[1] - PAPER_H / 2;
      if (t < 54.2) return cam([X_PAPER, pc - 0.05, INSERT[2] + 1.66], [X_PAPER, pc - 0.07, INSERT[2]]);
      return lerpCam(cam([X_PAPER, 1.0, 2.5], [X_PAPER, 0.8, 0]), cam([X_PAPER, 1.0, 2.3], [X_PAPER, 0.8, 0]), smooth(win(t, 54.2, 56)));
    }
    case "cta":
    default:
      return lerpCam(cam([X_PAPER, 1.1, 3.3], [X_PAPER, 1.15, 0]), cam([X_PAPER, 1.1, 3.6], [X_PAPER, 1.2, 0]), smooth(win(t, 56, 60)));
  }
};

/* ---------------- sets ---------------- */
const StreetSet: React.FC<{ t: number; c: Cam; morning?: boolean }> = ({ t, c, morning }) => {
  const sec = sectionAt(t).id;
  const sunDir: V3 = morning ? [6, 5, 9] : [10, 12, 9];
  return (
    <>
      <Exposure value={0.56} />
      <CameraRig c={c} />
      <Street sun={sunDir} dusk={morning} />
      <Sun target={[c.look[0], 0, -1]} dir={sunDir} size={9} dist={30} color={morning ? "#ffe2bc" : "#ffeed6"} intensity={3.2} />
      <hemisphereLight args={["#cfe8ff", "#7c7a6a", 0.4]} />
      <directionalLight position={[c.look[0] - 6, 4, -8]} intensity={1.5} color="#cfefff" />
      <directionalLight position={[c.look[0] + 7, 3, -6]} intensity={0.9} color="#ffe2c4" />
      {(sec === "ads" || sec === "talk" || sec === "wrong") && (
        <>
          <Billboard position={[X_ADS - 1.15, 0, -1.4]} kind="burger" truth={win(t, AD1_AT, AD1_AT + 0.6)} t={t} />
          <Billboard position={[X_ADS + 1.15, 0, -1.4]} kind="gym" truth={win(t, AD2_AT, AD2_AT + 0.6)} t={t} />
        </>
      )}
      <Signpost position={[X_WRONG - 1.4, 0, -0.9]} />
      {actors(t).map((a, i) => (
        <ActorAt key={i} t={t} a={a} />
      ))}
      {(sec === "paper" || sec === "horo") && t >= 47 && t < 54.2 && <PaperInsert t={t} />}
    </>
  );
};

const gloveMat = new THREE.MeshStandardMaterial({ color: "#f6f2ea", roughness: 0.6 });
const PaperInsert: React.FC<{ t: number }> = ({ t }) => {
  const flip = smooth(win(t, FLIP_AT, FLIP_AT + 0.55));
  const sway = 0.01 * Math.sin(t * 1.3);
  return (
    <group position={INSERT} rotation={[-0.06, sway, 0]}>
      <Newspaper w={PAPER_W} h={PAPER_H} flip={flip} />
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * (PAPER_W / 2 - 0.02), -0.02, 0.03]}>
          <mesh material={gloveMat} scale={[0.075, 0.085, 0.065]}>
            <sphereGeometry args={[1, 24, 16]} />
          </mesh>
          <mesh material={gloveMat} position={[-sd * 0.045, 0.03, 0.035]} scale={[0.028, 0.04, 0.028]}>
            <sphereGeometry args={[1, 16, 12]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const CountSet: React.FC<{ t: number; c: Cam }> = ({ t, c }) => (
  <>
    <Exposure value={1.0} />
    <color attach="background" args={["#020308"]} />
    <CameraRig c={c} />
    <Stars count={3000} radius={1500} />
    <ambientLight intensity={0.08} />
    <directionalLight position={[5, 3, 4]} intensity={2.8} color="#fff4e6" />
    <Earth position={[0, 0.1, 0]} radius={1} rotation={0.6 + t * 0.08} />
  </>
);

const CourtSet: React.FC<{ t: number; c: Cam }> = ({ t, c }) => (
  <>
    <Exposure value={0.8} />
    <color attach="background" args={["#1a120b"]} />
    <CameraRig c={c} />
    <ambientLight intensity={0.35} />
    <hemisphereLight args={["#ffe9cc", "#3a2a1a", 0.5]} />
    <spotLight position={[0.5, 4.5, 3]} angle={0.7} penumbra={0.6} intensity={60} color="#fff1dc" castShadow />
    <directionalLight position={[-3, 3, 4]} intensity={1.0} color="#ffe6c8" />
    <Courtroom />
    {actors(t).map((a, i) => (
      <ActorAt key={i} t={t} a={a} />
    ))}
  </>
);

const StageSet: React.FC<{ t: number; c: Cam }> = ({ t, c }) => (
  <>
    <Exposure value={0.85} />
    <color attach="background" args={["#0a0d1c"]} />
    <CameraRig c={c} />
    <ambientLight intensity={0.25} />
    <hemisphereLight args={["#9fb4ff", "#1a1c24", 0.4]} />
    <spotLight position={[0, 5, 2.5]} angle={0.45} penumbra={0.5} intensity={90} color="#fff4e0" castShadow />
    <directionalLight position={[2, 3, 5]} intensity={1.2} color="#ffe6c8" />
    <directionalLight position={[-3, 2, -2]} intensity={0.8} color="#7fa0ff" />
    <Stage />
    {actors(t).map((a, i) => (
      <ActorAt key={i} t={t} a={a} />
    ))}
  </>
);

export const HonestScene: React.FC<{ t: number }> = ({ t }) => {
  const sec = sectionAt(t).id;
  const c = camAt(t);
  if (sec === "count") return <CountSet t={t} c={c} />;
  if (sec === "court") return <CourtSet t={t} c={c} />;
  if (sec === "stage") return <StageSet t={t} c={c} />;
  return <StreetSet t={t} c={c} morning={sec === "paper" || sec === "horo" || sec === "cta"} />;
};

/* ---------------- speech-bubble anchors ---------------- */
export const headOf = (t: number, who: Who): V3 | null => {
  const a = actors(t).find((x) => x.who === who);
  if (!a) return null;
  const s = a.scale ?? 1;
  return [a.at[0], a.at[1] + (H + 0.05) * s, a.at[2]];
};
export const project = (p: V3, c: Cam, w: number, h: number) => {
  const pc = new THREE.PerspectiveCamera(c.fov, w / h, 0.05, 2000);
  pc.position.set(...c.pos);
  pc.lookAt(...c.look);
  pc.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(pc);
  return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
};
