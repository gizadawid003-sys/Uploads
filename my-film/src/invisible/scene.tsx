import * as THREE from "three";
import { Pip, PipPose, defaultPose } from "../hop/Pip";
import { CameraRig, Cam, Exposure, Sun } from "../core/rig";
import { lerpV } from "../core/world";
import { Glow, Street } from "../alone/world";
import { BONK_AT, CAM_OFF, CAM_ON, DRESS_AT, DROP_IC, EGG_T, REVEAL_AT, REWIND_AT, REWIND_END, SCREAM_AT, STRIP_AT, VANISH_AT, Who, bump, lerp, sectionAt, smooth, win } from "./timeline";
import { Cup, Footprints, IceCream, IceCreamDrop, Lamppost, LooseGlove, LooseShoe, Poof, Puddle, V3 } from "./world";

const cam = (pos: V3, look: V3, fov = 40): Cam => ({ pos, look, fov, near: 0.05, far: 2000 });
const lerpCam = (a: Cam, b: Cam, k: number): Cam => ({ pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k), near: 0.05, far: 2000 });

/* ---------------- characters ---------------- */
const H = 1.2;
const S = H / 1.44;
const BODY_Y = 0.98 * S;
const BLINKS = [2.6, 6.0, 12.2, 18.0, 24.4, 29.6, 33.0, 40.6, 44.9, 49.3, 55.6, 58.4];
const blinkAt = (t: number, off = 0) => Math.max(0, ...BLINKS.map((b) => 1 - Math.abs(t + off - b) / 0.09));
type Actor = { who: Who; at: V3; spin: number; pose?: Partial<PipPose>; held?: React.ReactNode; both?: React.ReactNode; walking?: boolean; invis?: number; kit?: number; heat?: boolean };
const ActorAt: React.FC<{ t: number; a: Actor }> = ({ t, a }) => {
  const off = a.who === "pip" ? 0 : a.who === "lemon" ? 0.9 : 1.7;
  const p: PipPose = {
    ...defaultPose,
    squash: 1 + 0.012 * Math.sin(t * 3.1 + off),
    pedal: a.walking ? 1 : 0,
    phase: t * 40,
    ...a.pose,
    spin: a.spin,
    blink: Math.max(a.pose?.blink ?? 0, blinkAt(t, off)),
  };
  const bob = a.walking ? Math.abs(Math.sin(t * 40 * 0.55)) * 0.018 : 0;
  const y = BODY_Y * p.squash * (1 - 0.2 * (p.tuck ?? 0)) + bob;
  return (
    <group position={a.at}>
      <Pip
        pose={p}
        position={[0, y, 0]}
        scale={S}
        fx={a.who === "lemon" ? { xray: 0, stress: 0, crack: 0, bodyColor: "#ffd23f" } : undefined}
        held={a.held}
        heldBoth={a.both}
        invis={a.invis}
        kit={a.kit}
        heat={a.heat}
      />
      {a.heat && (
        <>
          <Glow position={[0, y, 0]} size={1.9} color="#ffffff" opacity={0.42} />
          <Glow position={[0, y * 0.45, 0]} size={1.1} color="#ffffff" opacity={0.25} />
        </>
      )}
    </group>
  );
};

/* ---------------- places ---------------- */
const X_WALK = 7.2; // where the clothes come off
const PIP_LAMP: V3 = [14.35, 0, 1.15]; // where Pip ends up after the bonk
const LAMP: V3 = [14.62, 0, 0.92];
const OTHER_A: V3 = [15.45, 0, 0.85];
const OTHER_B: V3 = [15.0, 0, 0.8];
const PUDDLE: V3 = [15.95, 0.004, 1.15];
const EGG_CUP: V3 = [0.78, 1.0, -1.4];
const LEMON_STOP = 8.5;

/** where the other invisible person is (they walk a little closer while talking) */
const otherAt = (t: number): V3 => lerpV(OTHER_A, OTHER_B, smooth(win(t, 38.0, 39.3)));
/** their coffee cup, held at chest height */
const cupAt = (t: number): V3 => {
  const o = otherAt(t);
  return [o[0] - 0.22, 0.74 + 0.01 * Math.sin(t * 2.3), o[2] + 0.2];
};

/* where the gloves and shoes land when they come off */
const KIT_PIECES: { kind: "glove" | "shoe"; from: V3; to: V3; rot: V3 }[] = [
  { kind: "glove", from: [X_WALK + 0.65, 0.47, 0.4], to: [X_WALK + 0.62, 0.075, 0.48], rot: [Math.PI / 2, 0, 0.5] },
  { kind: "glove", from: [X_WALK - 0.65, 0.47, 0.4], to: [X_WALK - 0.58, 0.075, 0.42], rot: [Math.PI / 2, 0, -0.8] },
  { kind: "shoe", from: [X_WALK + 0.2, 0.07, 0.39], to: [X_WALK + 0.24, 0.1, 0.46], rot: [0, 0.3, Math.PI / 2 - 0.2] },
  { kind: "shoe", from: [X_WALK - 0.2, 0.07, 0.39], to: [X_WALK - 0.27, 0.075, 0.36], rot: [0, -0.5, 0] },
];
const KitPile: React.FC<{ k: number }> = ({ k }) => (
  <>
    {KIT_PIECES.map((p, i) => {
      const e = Math.min(1, k * (1 + i * 0.15));
      const fall = e * e;
      const bounce = Math.sin(Math.min(1, Math.max(0, (k - 0.7) / 0.3)) * Math.PI) * 0.03 * (1 - e * 0.5);
      const pos: V3 = [lerp(p.from[0], p.to[0], e), lerp(p.from[1], p.to[1], fall) + bounce, lerp(p.from[2], p.to[2], e)];
      const rot: V3 = [p.rot[0] * e, p.rot[1] * e, p.rot[2] * e];
      return p.kind === "glove" ? <LooseGlove key={i} position={pos} rot={rot} /> : <LooseShoe key={i} position={pos} rot={rot} />;
    })}
  </>
);

/* ---------------- who stands where, doing what ---------------- */
const actors = (t: number, thermal: boolean): Actor[] => {
  const sec = sectionAt(t).id;
  const invis = smooth(win(t, VANISH_AT, VANISH_AT + 0.22));
  switch (sec) {
    case "hook": {
      const wave = bump(t, 1.2, 2.9, 0.2, 0.3);
      return [{ who: "pip", at: [0, 0, 0], spin: 0, invis, pose: { wave: t < VANISH_AT ? 1 : wave, wavePhase: t * 9, mouth: 0.85, lookY: 0.2, squash: 1 + 0.08 * bump(t, VANISH_AT - 0.15, VANISH_AT + 0.1, 0.1, 0.1) } }];
    }
    case "clothes": {
      const k = smooth(win(t, 3.0, 4.6));
      const pipX = lerp(5.0, X_WALK, k);
      const scream = bump(t, SCREAM_AT, 6.7, 0.08, 0.3);
      const flee = smooth(win(t, 6.6, 7.7));
      const lemonX = t < 6.6 ? lerp(10.4, LEMON_STOP, smooth(win(t, 3.0, 4.5))) : lerp(LEMON_STOP, 12.5, flee);
      return [
        { who: "pip", at: [pipX, 0, 0.3], spin: t < 4.6 ? Math.PI / 2 : lerp(Math.PI / 2, 0.6, smooth(win(t, 4.7, 5.1))), walking: t < 4.6, invis: 1, kit: 1, pose: { wave: bump(t, 5.4, 6.6, 0.15, 0.2), wavePhase: t * 9 } },
        {
          who: "lemon",
          at: [lemonX, 0, 0.3],
          spin: t < 6.6 ? -Math.PI / 2 + 0.5 * smooth(win(t, 4.5, 4.8)) + 0.2 * Math.sin(t * 30) * bump(t, 4.6, 4.9, 0.05, 0.05) : Math.PI / 2,
          walking: t < 4.5 || t > 6.6,
          held: t < DROP_IC ? <group position={[0, 0.12, 0.04]}><IceCream /></group> : undefined,
          pose: { mouth: lerp(0.3, 1, scream), spread: scream, squash: 1 + 0.06 * scream, lookX: -0.4, lookY: -0.15, blink: 0 },
        },
      ];
    }
    case "naked":
    case "thought":
      return [{ who: "pip", at: [X_WALK, 0, 0.3], spin: 0, invis: 1, kit: 0 }];
    case "blind":
      return [];
    case "thermal": {
      const jump = bump(t, 27.3, 28.0, 0.08, 0.3);
      return [
        { who: "pip", at: [PIP_LAMP[0], 0.12 * jump, PIP_LAMP[2]], spin: 0.25, heat: true, kit: 0, pose: { armsUp: 0.75 * (1 - jump), wave: 0.5 * (1 - jump), wavePhase: t * 7, spread: jump, squash: 1 + 0.08 * jump } },
        { who: "other", at: OTHER_A, spin: -0.45, heat: true, kit: 0, pose: { armsUp: 0.35, spread: 0.6 * jump, tilt: 0.05 * Math.sin(t * 1.3) } },
      ];
    }
    case "camera": {
      const lemonX = t < 52.8 ? lerp(17.6, 16.15, smooth(win(t, 46.0, 46.8))) : lerp(16.15, 19, smooth(win(t, 52.8, 54)));
      const raise = smooth(win(t, 46.7, 47.05)) * (1 - smooth(win(t, CAM_OFF + 0.1, CAM_OFF + 0.5)));
      const list: Actor[] = thermal ? [] : [
        {
          who: "lemon",
          at: [lemonX, 0, 1.45],
          spin: t < 52.8 ? -Math.PI / 2 + 0.25 : Math.PI / 2,
          walking: t < 46.8 || t > 52.8,
          both: <group position={[0, 0.02, 0.04]} rotation={[0.15, 0, 0]} scale={0.25}><PhoneProp /></group>,
          pose: { clasp: lerp(0.35, 0.95, raise), mouth: t > 51.3 && t < 53.6 ? 0.45 : 0.2, lookX: -0.35, lookY: -0.1, tilt: t > 51.3 ? 0.08 : 0 },
        },
      ];
      if (thermal) {
        list.push({ who: "pip", at: PIP_LAMP, spin: 0.5, heat: true, kit: 0, pose: { clasp: 1, squash: 0.95, tilt: 0.05 } });
        list.push({ who: "other", at: OTHER_B, spin: -0.55, heat: true, kit: 0, pose: { clasp: 1, squash: 0.95, tilt: -0.05 } });
      }
      return list;
    }
    case "outro":
    case "cta": {
      const dressed = t >= DRESS_AT + 0.7;
      return [{ who: "pip", at: [X_WALK, 0, 0.3], spin: 0, invis: 1, kit: dressed ? 1 : 0, pose: { wave: smooth(win(t, 55.0, 55.3)), wavePhase: t * 9 } }];
    }
    default:
      return [];
  }
};

const phoneBody = new THREE.MeshPhysicalMaterial({ color: "#16181c", roughness: 0.3, metalness: 0.5 });
const PhoneProp: React.FC = () => (
  <group>
    <mesh material={phoneBody}>
      <boxGeometry args={[0.49, 1, 0.06]} />
    </mesh>
    <mesh position={[0.12, 0.38, -0.035]}>
      <circleGeometry args={[0.07, 20]} />
      <meshBasicMaterial color="#ff3a2a" toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  </group>
);

/* ---------------- camera ---------------- */
export const camAt = (t: number): Cam => {
  const sec = sectionAt(t).id;
  switch (sec) {
    case "hook":
      return lerpCam(cam([0, 2.0, 4.3], [0, 0.88, 0]), cam([0, 1.95, 3.9], [0, 0.88, 0]), smooth(win(t, 0, 3)));
    case "clothes": {
      if (t < 4.6) {
        const x = lerp(5.0, X_WALK, smooth(win(t, 3.0, 4.6)));
        return cam([x + 0.2, 1.35, 3.4], [x + 0.25, 0.65, 0]);
      }
      return lerpCam(cam([7.9, 1.75, 6.0], [7.9, 0.7, 0.2]), cam([7.9, 1.7, 5.6], [7.9, 0.7, 0.2]), smooth(win(t, 4.6, 8)));
    }
    case "naked":
      return lerpCam(cam([X_WALK, 2.1, 3.6], [X_WALK, 0.3, 0.1]), cam([X_WALK, 2.0, 3.3], [X_WALK, 0.3, 0.1]), smooth(win(t, 8, 11)));
    case "thought":
      return lerpCam(cam([X_WALK, 1.0, 2.6], [X_WALK, 0.35, 0.3]), cam([X_WALK, 0.95, 2.2], [X_WALK, 0.35, 0.3]), smooth(win(t, 11, 16)));
    case "blind":
      if (t < 19.5) return lerpCam(cam([14.4, 1.5, 5.4], [14.6, 1.2, 0.8]), cam([14.4, 1.45, 5.0], [14.6, 1.2, 0.8]), smooth(win(t, 16, 19.5)));
      return lerpCam(cam([14.3, 1.55, 4.6], [14.7, 1.15, 0.6]), cam([14.3, 1.5, 4.2], [14.7, 1.15, 0.6]), smooth(win(t, 19.5, 23)));
    case "thermal": {
      if (t < REVEAL_AT) return lerpCam(cam([14.2, 1.45, 5.6], [14.2, 0.7, 1.1]), cam([14.2, 1.4, 5.2], [14.2, 0.7, 1.1]), smooth(win(t, 23, REVEAL_AT)));
      return lerpCam(cam([14.2, 1.4, 5.2], [14.2, 0.7, 1.1]), cam([14.9, 1.55, 6.6], [14.9, 0.7, 0.95]), smooth(win(t, REVEAL_AT, REVEAL_AT + 0.8)));
    }
    case "twist": {
      if (t >= REWIND_AT && t < REWIND_END) return camAt(EGG_T);
      if (t < REWIND_AT) return lerpCam(cam([14.9, 1.55, 6.6], [14.9, 0.7, 0.95]), cam([15.0, 1.3, 4.2], [15.1, 0.75, 0.95]), smooth(win(t, 31, REWIND_AT)));
      return lerpCam(cam([15.15, 1.05, 2.8], [15.2, 0.75, 1.0]), cam([15.15, 1.0, 2.5], [15.2, 0.75, 1.0]), smooth(win(t, REWIND_END, 38)));
    }
    case "talk":
      return lerpCam(cam([14.75, 1.35, 4.4], [14.75, 0.85, 1.0]), cam([14.72, 1.3, 4.0], [14.72, 0.85, 1.0]), smooth(win(t, 38, 46)));
    case "camera":
      if (t >= CAM_ON && t < CAM_OFF) return lerpCam(cam([16.4, 1.35, 6.4], [14.7, 0.62, 0.95], 44), cam([16.3, 1.3, 6.0], [14.7, 0.62, 0.95], 44), smooth(win(t, CAM_ON, CAM_OFF)));
      return lerpCam(cam([15.65, 1.6, 6.3], [15.65, 0.8, 1.1]), cam([15.65, 1.55, 6.0], [15.65, 0.8, 1.1]), smooth(win(t, 46, 54)));
    default:
      return lerpCam(cam([X_WALK + 0.4, 1.95, 4.6], [X_WALK + 0.4, 0.55, 0.3]), cam([X_WALK + 0.4, 2.0, 5.2], [X_WALK + 0.4, 0.6, 0.3]), smooth(win(t, 54, 60)));
  }
};

/** is this frame seen through a thermal camera? */
export const thermalAt = (t: number) => sectionAt(t).id === "thermal" || (t >= CAM_ON && t < CAM_OFF);
/** the rewind replays the hook */
export const sceneTime = (t: number) => (t >= REWIND_AT && t < REWIND_END ? EGG_T + (t - REWIND_AT) * 0.15 : t);

/* ---------------- the set ---------------- */
const footprints = (t: number) => {
  const out: { p: V3; rot: number; o: number }[] = [];
  for (let i = 0; i < 5; i++) {
    const at = 38.0 + i * 0.26;
    const k = (i + 1) / 5;
    const x = lerp(PUDDLE[0] - 0.25, OTHER_B[0] + 0.1, k);
    const z = lerp(PUDDLE[2], OTHER_B[2] + 0.1, k) + (i % 2 ? 0.09 : -0.09);
    out.push({ p: [x, 0.006, z], rot: Math.PI / 2 + 0.25, o: t >= 46 ? Math.max(0, 1 - (t - 46) / 6) : smooth(win(t, at, at + 0.08)) });
  }
  return out;
};

export const InvisibleScene: React.FC<{ t: number }> = ({ t: realT }) => {
  const t = sceneTime(realT);
  const sec = sectionAt(t).id;
  const c = camAt(realT);
  const thermal = thermalAt(realT);
  const cast = actors(t, thermal);
  const wobble = 0.06 * Math.exp(-(t - BONK_AT) * 3) * Math.sin((t - BONK_AT) * 22) * (t >= BONK_AT ? 1 : 0);
  // the other person's cup: in the hook (the easter egg), at the lamppost (sipping), and at the end
  let cup: { p: V3; tilt: number } | null = null;
  if (sec === "hook" && t > 1.3) {
    const k = smooth(win(t, 1.3, 2.2));
    cup = { p: [lerp(1.7, EGG_CUP[0], k), EGG_CUP[1] + 0.02 * Math.sin(t * 2.2), lerp(-1.7, EGG_CUP[2], k)], tilt: 0 };
  }
  if (sec === "blind" && t > 19.5) cup = { p: [15.75, 0.98, -1.1], tilt: 0.9 * (bump(t, 20.2, 21.0, 0.2, 0.2) + bump(t, 22.0, 22.8, 0.2, 0.2)) };
  if (sec === "thermal" || sec === "twist" || sec === "talk" || sec === "camera") {
    const talkBob = sec === "talk" ? 0.04 * (bump(t, 38.4, 40.0, 0.1, 0.1) + bump(t, 41.2, 42.8, 0.1, 0.1)) * Math.abs(Math.sin(t * 12)) : 0;
    const cp = cupAt(t);
    cup = { p: [cp[0], cp[1] + talkBob, cp[2]], tilt: sec === "twist" && t > REWIND_END ? 0.8 * bump(t, 36.9, 37.7, 0.2, 0.2) : 0 };
  }
  if ((sec === "outro" || sec === "cta") && t > 54.4) {
    const k = smooth(win(t, 54.4, 55.2));
    cup = { p: [lerp(9.3, X_WALK + 0.78, k), 0.74 + 0.05 * Math.abs(Math.sin(t * 5)) * smooth(win(t, 55.2, 55.5)), 0.45], tilt: 0.25 * Math.sin(t * 5) * smooth(win(t, 55.2, 55.5)) };
  }
  const icK = win(t, DROP_IC, DROP_IC + 0.32);
  return (
    <>
      <CameraRig c={c} />
      <Exposure value={thermal ? 0.2 : 0.56} />
      {!thermal && <Sun target={[c.look[0], 0, -1]} dir={[10, 12, 9]} size={9} dist={30} color="#ffeed6" intensity={3.2} />}
      <hemisphereLight args={["#cfe8ff", "#7c7a6a", thermal ? 0.25 : 0.4]} />
      <directionalLight position={[c.look[0] - 6, 4, -8]} intensity={thermal ? 0.4 : 1.5} color="#cfefff" />
      <directionalLight position={[c.look[0] + 7, 3, -6]} intensity={thermal ? 0.3 : 0.9} color="#ffe2c4" />
      <directionalLight position={[c.pos[0] - 1, 4, c.pos[2] + 6]} intensity={thermal ? 0.2 : 0.7} color="#ffffff" />
      <Street sky="day" lights={() => 1} glow={false} cars={false} />
      <Lamppost position={LAMP} wobble={wobble} />
      <Puddle position={PUDDLE} />
      <Footprints prints={footprints(t)} />
      {t >= STRIP_AT && t < DRESS_AT + 0.7 && <KitPile k={t < DRESS_AT ? win(t, STRIP_AT, STRIP_AT + 0.5) : 1 - smooth(win(t, DRESS_AT, DRESS_AT + 0.7))} />}
      {sec === "clothes" && t >= DROP_IC && <IceCreamDrop from={[LEMON_STOP - 0.1, 0.95, -0.3]} k={icK} splat={smooth(win(t, DROP_IC + 0.32, DROP_IC + 0.45))} />}
      {cup && <Cup position={cup.p} tilt={cup.tilt} heat={thermal} t={t} />}
      {sec === "hook" && <Poof at={[0, BODY_Y, 0]} k={win(t, VANISH_AT, VANISH_AT + 0.55)} />}
      {cast.map((a, i) => (
        <ActorAt key={i} t={t} a={a} />
      ))}
      {/* scene-wide sun warmth in the thermal view, so the pavement reads as warm ground */}
      {thermal && <ambientLight intensity={0.15} />}
    </>
  );
};

/* ---------------- anchors for the overlay ---------------- */
export const headOf = (t: number, who: Who): V3 | null => {
  const sec = sectionAt(t).id;
  if (who === "other") {
    const o = otherAt(t);
    return [o[0], H + 0.05, o[2]];
  }
  if (who === "pip" && (sec === "blind" || sec === "talk")) return [PIP_LAMP[0], H + 0.05, PIP_LAMP[2]];
  const a = actors(t, thermalAt(t)).find((x) => x.who === who);
  if (!a) return null;
  return [a.at[0], a.at[1] + H + 0.05, a.at[2]];
};
/** body centres of the two invisible people (for the lock-on box and the censor bars) */
export const bodyOf = (who: "pip" | "other", t: number): V3 => (who === "pip" ? [PIP_LAMP[0], 0.55, PIP_LAMP[2]] : [otherAt(t)[0], 0.55, otherAt(t)[2]]);
export const bonkPoint: V3 = [LAMP[0] - 0.22, 1.15, LAMP[2] + 0.1];
export const eggCup: V3 = EGG_CUP;
export const project = (p: V3, c: Cam, w: number, h: number) => {
  const pc = new THREE.PerspectiveCamera(c.fov, w / h, 0.05, 2000);
  pc.position.set(...c.pos);
  pc.lookAt(...c.look);
  pc.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(pc);
  return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
};
