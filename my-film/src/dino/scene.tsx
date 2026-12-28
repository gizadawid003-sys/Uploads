import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Pip, PipFx, PipPose, defaultPose } from "../hop/Pip";
import { DustPuff, Earth, PhysicalSky, Stars } from "../hop/props";
import { Asteroid, Bench, Bin, Bus, Car, CityStreet, Cracks, CrossingSign, Jungle, OpenSign, Puddle, STREET_BLOCKS } from "./city";
import { DinoPose, PoopBag, Pigeon, Pterosaur, RAPTOR, REX, Sandwich, Sauropod, Shrew, Tag, Theropod, Turkey, collarAt, headAt } from "./creatures";
import { LICK_AT, PIGEON_LAND, SIT_AT, STEPS, TREAT_AT, WAG_HIT, bump, lerp, sectionAt, smooth, stepShake, win } from "./timeline";

type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number };
const FOV = 35;
const cam = (pos: V3, look: V3, fov = FOV): Cam => ({ pos, look, fov });
const lerpCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((x, i) => lerp(x, b.pos[i], k)) as V3,
  look: a.look.map((x, i) => lerp(x, b.look[i], k)) as V3,
  fov: lerp(a.fov, b.fov, k),
});
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vec = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];

/* ---------- Pip ---------- */
const H = 1.2;
const S = H / 1.44;
const WALK_Y = 0.14; // pavement height

/* ---------- Biscuit's blocking ---------- */
const FACE_Z = -Math.PI / 2; // heading that faces +z (towards camera)
const D_CYCLE = REX.stride / 0.6; // metres per walk cycle
const STALK_X = -2.0;
const stalkZ = (t: number) => -26 + (Math.min(t, 37.8) - 26.4) * (D_CYCLE / 2.2);
const OWN_H = -1.15; // heading during the walk: three-quarters towards camera-right
const OWN_F: V3 = [Math.cos(OWN_H), 0, -Math.sin(OWN_H)];
const OWN_END: V3 = [0.3, 0, 3.1];
const OWN_START: V3 = [OWN_END[0] - 3 * OWN_F[0], 0, OWN_END[2] - 3 * OWN_F[2]];
const RIGHT: V3 = [-OWN_F[2], 0, OWN_F[0]];
const PIP_END: V3 = [OWN_END[0] + RIGHT[0] * 3.4 - OWN_F[0] * 0.6, 0, OWN_END[2] + RIGHT[2] * 3.4 - OWN_F[2] * 0.6];
const PIP_START: V3 = [PIP_END[0] - 3 * OWN_F[0], 0, PIP_END[2] - 3 * OWN_F[2]];
const WRECKED_CAR: V3 = (() => {
  const back: V3 = [-OWN_F[0], 0, -OWN_F[2]];
  const side: V3 = [-OWN_F[2], 0, OWN_F[0]];
  return [OWN_END[0] + back[0] * 6.2 + side[0] * 1.6, 0, OWN_END[2] + back[2] * 6.2 + side[2] * 1.6];
})();

type Rex = { pos: V3; heading: number; pose: DinoPose } | null;
export const rexAt = (t: number): Rex => {
  const sec = sectionAt(t).id;
  const base: DinoPose = { t, blink: Math.max(0, ...[39.3, 42.6, 45.8, 49.6, 54.3, 58.6].map((b) => 1 - Math.abs(t - b) / 0.1)) };
  if (sec === "hook") {
    // a ghost Biscuit strides past behind the camera: only its shadow is seen
    const x = -14 + 11.3 * t;
    return { pos: [x, 0, 16.5], heading: 0, pose: { ...base, walk: 1, phase: (x + 14) / D_CYCLE, tail: 1 } };
  }
  if (sec === "tiny") {
    const drop = 1 - smooth(win(t, 9.05, 9.4));
    return { pos: [-0.02, drop * 1.6, -2.3], heading: 0, pose: { ...base, walk: 0, tail: 0.5 } };
  }
  if (sec === "stalk" || sec === "twist") {
    const z = stalkZ(t);
    const walk = 1 - smooth(win(t, 37.3, 38.0));
    const dip = sec === "stalk" ? lerp(0.12, 0.5, smooth(win(t, 35.2, 37.2))) : lerp(0.5, 0.42, smooth(win(t, 38, 39)));
    const roar = bump(t, 36.6, 37.7, 0.25, 0.35);
    return {
      pos: [STALK_X, 0, z],
      heading: FACE_Z,
      pose: {
        ...base,
        walk,
        phase: (t - 26.4) / 2.2,
        crouch: sec === "stalk" ? 0.4 : lerp(0.4, 0, win(t, 38, 39)),
        neckDip: dip,
        jaw: sec === "stalk" ? 0.12 + roar * 0.9 : 0,
        tail: 1,
        wag: sec === "twist" ? smooth(win(t, 41.5, 42.2)) * 0.5 : 0,
        headTilt: sec === "twist" ? smooth(win(t, 38.5, 39.0)) * 0.32 * (1 - smooth(win(t, 41, 41.6))) : 0,
        headPitch: sec === "twist" ? -0.1 : 0,
        lookY: sec === "twist" ? -0.2 : 0,
      },
    };
  }
  if (sec === "owner" || sec === "pigeon" || sec === "cta") {
    const k = smooth(win(t, 44, 46.2));
    const turn = smooth(win(t, 44, 44.8));
    const pos: V3 = sec === "owner" ? (t < 44.8 ? [lerp(STALK_X, OWN_START[0], turn), 0, lerp(stalkZ(44), OWN_START[2], turn)] : [lerp(OWN_START[0], OWN_END[0], k), 0, lerp(OWN_START[2], OWN_END[2], k)]) : OWN_END;
    const heading = sec === "owner" ? lerp(FACE_Z, OWN_H, turn) : OWN_H;
    const sit = sec === "owner" ? smooth(win(t, SIT_AT, SIT_AT + 0.5)) : 1;
    const gulp = bump(t, TREAT_AT + 0.35, TREAT_AT + 0.85, 0.12, 0.25);
    const wag = sec === "owner" ? smooth(win(t, WAG_HIT - 0.2, WAG_HIT - 0.05)) : sec === "cta" ? 0.35 : 0.15;
    const cross = sec === "pigeon" ? smooth(win(t, PIGEON_LAND + 0.3, PIGEON_LAND + 0.7)) : 0;
    const lick = sec === "cta" ? bump(t, LICK_AT, LICK_AT + 1.2, 0.2, 0.4) : 0;
    return {
      pos,
      heading,
      pose: {
        ...base,
        walk: sec === "owner" ? bump(t, 44.1, 46.3, 0.3, 0.3) : 0,
        phase: (t - 44) * 0.55,
        sit,
        jaw: gulp + lick * 0.35,
        wag,
        tail: 0.4,
        neckDip: sec === "pigeon" ? 0.05 : sec === "cta" ? 0.3 + lick * 0.25 : 0.12 + sit * 0.22 - gulp * 0.15,
        headYaw: sec === "cta" ? -0.45 * smooth(win(t, 56.6, 57.3)) : sec === "owner" ? -0.35 * sit * (1 - gulp) : 0,
        headTilt: sec === "pigeon" ? 0.15 * cross : sec === "owner" ? 0.15 * bump(t, 46.6, 47.2, 0.2, 0.2) : 0,
        headPitch: sec === "pigeon" ? 0.18 : sec === "owner" ? 0.28 * sit - gulp * 0.5 : 0.15,
        cross,
        lookY: sec === "pigeon" ? 0.4 * cross : 0,
        lick,
      },
    };
  }
  return null;
};
const pigeonAt = (t: number): { p: V3; flap: number; wings: number; heading: number } | null => {
  if (t < 50.2 || t > 56.1) return null;
  const r = rexAt(t)!;
  const seat = vec(headAt(REX, r.pose, r.pos, r.heading, 1, [1.78, 0.33, 0]));
  if (t < PIGEON_LAND) {
    const k = smooth(win(t, 50.2, PIGEON_LAND));
    const from = add(seat, [6, 4, 3]);
    return { p: [lerp(from[0], seat[0], k), lerp(from[1], seat[1], k) + Math.sin(Math.PI * k) * 0.8, lerp(from[2], seat[2], k)], flap: Math.sin(t * 40) * 0.8, wings: 1, heading: r.heading + Math.PI + 0.6 };
  }
  const settle = 1 - smooth(win(t, PIGEON_LAND, PIGEON_LAND + 0.35));
  return { p: seat, flap: Math.sin(t * 40) * 0.6 * settle, wings: settle, heading: r.heading + 0.9 };
};

/* ---------- Pip's blocking ---------- */
type Act = { at: V3; spin: number; pose: Partial<PipPose>; lean?: [number, number]; sc?: number; fx?: PipFx; held?: React.ReactNode };
const BLINKS = [2.4, 12.6, 15.1, 17.4, 19.6, 45.0, 48.9, 52.2, 55.0, 58.1];
const blinkAt = (t: number) => Math.max(0, ...BLINKS.map((b) => 1 - Math.abs(t - b) / 0.09));
const breathe = (t: number) => 1 + 0.012 * Math.sin(t * 3.1);
const BENCH: V3 = [7.4, WALK_Y, 2];
const SIGN: V3 = [5.6, WALK_Y, -6];
const BIN: V3 = [-7.2, WALK_Y, -19.5];
export const actAt = (t: number): Act | null => {
  const sec = sectionAt(t).id;
  switch (sec) {
    case "hook": {
      const up = smooth(win(t, 1.2, 1.6));
      return { at: [6.6, WALK_Y, 10.8], spin: lerp(-0.4, -0.75, up), pose: { lookY: up * 0.9, lookX: up * 0.3, mouth: lerp(0.25, 0.85, up), squash: breathe(t) - up * 0.03 } };
    }
    case "tiny": {
      if (t < 11) return null;
      const peek = smooth(win(t, 11.2, 11.8));
      const scan = Math.sin(t * 3.2) * 0.6 * smooth(win(t, 11.8, 12.2));
      return { at: [lerp(1.25, 0.7, peek), 0.15, -0.6], spin: -0.25, lean: [0, peek * 0.25], pose: { lookX: scan, mouth: 0.3 + 0.1 * Math.sin(t * 9), tilt: 0.12 * peek, squash: breathe(t) } };
    }
    case "sauropod":
      return { at: [4.3, WALK_Y, -3.0], spin: Math.PI + 0.3, pose: { lookY: 0.7, mouth: 0.7, squash: breathe(t) } };
    case "raptors":
      return { at: [BIN[0] + 2.4, WALK_Y, BIN[2] - 4.0], spin: -Math.PI / 2 - 0.3, pose: { lookX: 0.2, lookY: -0.3, mouth: 0.15, tilt: -0.1, squash: breathe(t), clasp: 0.4 } };
    case "ptero": {
      const grabbed = t > 19.0;
      const shock = smooth(win(t, 19.05, 19.3));
      return {
        at: [BENCH[0] - 0.1, BENCH[1] + 0.12, BENCH[2] + 0.05],
        spin: -Math.PI / 2 + 0.6,
        pose: {
          tuck: 0.85,
          wave: grabbed ? 0 : 0.3,
          wavePhase: 1.0,
          mouth: grabbed ? 0.9 : 0.5 + 0.3 * Math.max(0, Math.sin(t * 7)),
          spread: shock * 0.8,
          lookY: grabbed ? 0.5 * shock : 0,
          lookX: grabbed ? 0.5 * shock : -0.3,
          squash: breathe(t),
        },
        held: grabbed ? undefined : <group position={[0, 0.02, 0.06]} scale={1.3}><Sandwich /></group>,
      };
    }
    case "owner": {
      const k = smooth(win(t, 44, 46.2));
      const drag = bump(t, 44.1, 46.3, 0.3, 0.3);
      const sitCmd = bump(t, 46.0, 46.9, 0.15, 0.3);
      const thrw = bump(t, TREAT_AT - 0.35, TREAT_AT + 0.1, 0.2, 0.1);
      const hit = smooth(win(t, WAG_HIT, WAG_HIT + 0.2));
      const toRex = Math.atan2(OWN_END[0] - PIP_END[0], OWN_END[2] - PIP_END[2]);
      return {
        at: [lerp(PIP_START[0], PIP_END[0], k), 0, lerp(PIP_START[2], PIP_END[2], k)],
        spin: toRex + hit * 1.2,
        lean: [-drag * 0.35 * Math.cos(toRex), drag * 0.35 * Math.sin(toRex)],
        pose: {
          clasp: drag * 0.7,
          wave: Math.max(sitCmd, thrw),
          wavePhase: sitCmd > 0.1 ? 1.6 : 0.2,
          mouth: drag > 0.2 ? 0.8 : sitCmd > 0.2 ? 0.95 : hit > 0.2 ? 0.9 : 0.35,
          lookY: 0.7,
          spread: hit * 0.6,
          tuck: drag * 0.15,
          squash: breathe(t),
        },
        held: t < TREAT_AT ? <group position={[0, 0.05, 0.1]}><Turkey s={0.55} /></group> : <group position={[0, -0.05, 0]}><PoopBag s={1.5} /></group>,
      };
    }
    case "pigeon": {
      return { at: PIP_END, spin: Math.atan2(OWN_END[0] - PIP_END[0], OWN_END[2] - PIP_END[2]), pose: { lookY: 0.8, mouth: 0.5, squash: breathe(t) }, held: <group position={[0, -0.05, 0]}><PoopBag s={1.5} /></group> };
    }
    case "cta": {
      const flop = smooth(win(t, LICK_AT + 0.4, LICK_AT + 0.7));
      return {
        at: CTA_PIP,
        spin: 0.15,
        lean: [0, -flop * 0.12],
        pose: { mouth: lerp(0.4, 0.9, flop), lookX: 0.4 - flop * 0.4, tilt: -0.18 * flop, squash: breathe(t) - flop * 0.05, blink: flop * 0.6, wave: smooth(win(t, 58.4, 58.8)) * 0.8, wavePhase: Math.sin(t * 9) * 1.2 + 1 },
      };
    }
    default:
      return null;
  }
};
const CTA_PIP: V3 = (() => {
  const r = rexAt(LICK_AT + 0.6)!;
  const h = headAt(REX, { ...r.pose, lick: 0, jaw: 0 }, r.pos, r.heading, 1, [1.9, 0, 0]);
  return [h.x + OWN_F[0] * 0.5, 0, h.z + OWN_F[2] * 0.5];
})();
const pipHand = (a: Act): V3 => {
  const f: V3 = [Math.sin(a.spin), 0, Math.cos(a.spin)];
  return [a.at[0] + f[0] * 0.38 - f[2] * 0.15, a.at[1] + 0.62, a.at[2] + f[2] * 0.38 + f[0] * 0.15];
};

/* ---------- camera ---------- */
export const camAt = (t: number): Cam => {
  const sec = sectionAt(t).id;
  switch (sec) {
    case "hook": {
      const k = smooth(win(t, 0, 3));
      return lerpCam(cam([7.8, 1.05, 17.0], [6.4, 1.45, 8.8]), cam([7.7, 1.0, 16.2], [6.45, 1.4, 9.0]), k);
    }
    case "miss": {
      const k = smooth(win(t, 3, 8));
      return lerpCam(cam([-1, 1, 40], [0, 6.5, 0]), cam([0.5, 1, 37], [0, 6.8, 0]), k);
    }
    case "tiny": {
      if (t < 11) return lerpCam(cam([0.75, 0.22, 1.9], [-0.1, 0.32, -1.6]), cam([0.65, 0.2, 1.7], [0, 0.4, -1.6]), smooth(win(t, 8, 11)));
      return lerpCam(cam([-0.4, 0.9, 2.6], [0.6, 0.62, -0.4]), cam([-0.3, 0.88, 2.3], [0.6, 0.65, -0.5]), smooth(win(t, 11, 14)));
    }
    case "sauropod":
      return lerpCam(cam([2.3, 1.2, 2.5], [0.0, 7.4, -28]), cam([2.2, 1.15, 2.0], [0.0, 8.1, -28]), smooth(win(t, 14, 16)));
    case "raptors":
      return lerpCam(cam([BIN[0] + 7.4, 0.9, BIN[2] + 0.5], [BIN[0] + 1.0, 0.5, BIN[2] + 0.2]), cam([BIN[0] + 7.0, 0.85, BIN[2] + 0.45], [BIN[0] + 1.0, 0.5, BIN[2] + 0.2]), smooth(win(t, 16, 18)));
    case "ptero":
      return lerpCam(cam([2.4, 1.35, 4.2], [7.3, 1.35, 2.0]), cam([2.7, 1.4, 4.0], [7.3, 1.6, 2.0]), smooth(win(t, 18, 20)));
    case "sign":
      return lerpCam(cam([4.7, 2.6, -3.9], [5.6, 2.8, -6.1]), cam([4.8, 2.65, -4.3], [5.6, 2.8, -6.1]), smooth(win(t, 20, 22)));
    case "timeline":
      return lerpCam(cam([0, 26, 40], [0, 6, -60]), cam([0, 24, 34], [0, 6, -60]), smooth(win(t, 22, 26)));
    case "stalk": {
      if (t < 29.3) return lerpCam(cam([1.6, 1.7, 17], [-0.6, 3.0, -20]), cam([1.4, 1.6, 16], [-0.8, 3.0, -20]), smooth(win(t, 26, 29.3)));
      if (t < 32.2) {
        const z = stalkZ(t);
        return cam([STALK_X + 2.4, 0.4, z + 6.8], [STALK_X + 0.1, 0.45, z + 0.6]);
      }
      if (t < 35.2) {
        const z = stalkZ(t);
        return cam([0.6, 0.8, z + 11.5], [STALK_X, 3.6, z + 2]);
      }
      const r = rexAt(t)!;
      const h = vec(headAt(REX, r.pose, r.pos, r.heading, 1, [0.9, 0.1, 0]));
      const k = smooth(win(t, 35.2, 38));
      return cam([lerp(1.5, 0.6, k) + h[0], lerp(h[1] + 0.2, h[1] + 0.1, k), h[2] + lerp(8.5, 4.6, k)], [h[0], h[1], h[2]]);
    }
    case "twist": {
      const r = rexAt(t)!;
      const h = vec(headAt(REX, r.pose, r.pos, r.heading, 1, [0.9, 0.1, 0]));
      const c = collarAt(REX, r.pose, r.pos, r.heading);
      const tag: V3 = [c.x, c.y - 0.22, c.z];
      const face = cam([h[0] + 0.5, h[1] + 0.15, h[2] + 4.4], h);
      const mid = cam([tag[0] + 0.8, tag[1] + 0.9, tag[2] + 3.2], add(tag, [0, 0.35, 0]));
      const close = cam([tag[0] + 0.15, tag[1] + 0.02, tag[2] + 1.9], add(tag, [0, 0.02, 0]));
      if (t < 39.8) return face;
      if (t < 41.3) return lerpCam(face, mid, smooth(win(t, 39.8, 41.3)));
      return lerpCam(mid, close, smooth(win(t, 41.3, 42.4)));
    }
    case "owner": {
      const r = rexAt(t)!;
      const c = collarAt(REX, r.pose, r.pos, r.heading);
      const tagCam = cam([c.x + 0.15, c.y - 0.2, c.z + 1.9], [c.x, c.y - 0.2, c.z]);
      const wide = cam([1.6, 3.2, 30], [-0.6, 3.3, 2]);
      const mid = cam([0.8, 2.6, 20], [-0.8, 2.6, 3.5]);
      if (t >= 48.35 && t < 49.6) {
        const w = WRECKED_CAR;
        const sd: V3 = [-OWN_F[2], 0, OWN_F[0]];
        const c0: V3 = [w[0] + sd[0] * 5.4 + OWN_F[0] * 1.6, 1.5, w[2] + sd[2] * 5.4 + OWN_F[2] * 1.6];
        return lerpCam(cam(c0, [w[0], 0.9, w[2]]), cam(add(c0, [OWN_F[0] * 0.3, -0.05, OWN_F[2] * 0.3]), [w[0], 0.9, w[2]]), smooth(win(t, 48.35, 49.6)));
      }
      if (t < 46.2) return lerpCam(tagCam, mid, smooth(win(t, 44, 45.4)));
      return lerpCam(mid, wide, smooth(win(t, 46.2, 46.9)));
    }
    case "pigeon": {
      const r = rexAt(t)!;
      const h = vec(headAt(REX, r.pose, r.pos, r.heading, 1, [1.0, 0.2, 0]));
      const pg = vec(headAt(REX, r.pose, r.pos, r.heading, 1, [1.78, 0.45, 0]));
      const sd: V3 = [OWN_F[2], 0, -OWN_F[0]];
      const a = cam([h[0] + OWN_F[0] * 6.5 + sd[0] * 5.2, h[1] + 0.8, h[2] + OWN_F[2] * 6.5 + sd[2] * 5.2], add(h, [0, 0.45, 0]));
      const b = cam([pg[0] + OWN_F[0] * 0.9 + sd[0] * 0.9, pg[1] + 0.18, pg[2] + OWN_F[2] * 0.9 + sd[2] * 0.9], pg);
      return lerpCam(a, b, smooth(win(t, 52.6, 54.2)));
    }
    case "cta":
    default:
      return lerpCam(cam([1.8, 3.0, 26], [0.2, 3.4, 2]), cam([1.6, 2.9, 25], [0.2, 3.3, 2]), smooth(win(t, 56, 60)));
  }
};

/* ---------- R3F helpers ---------- */
const CameraRig: React.FC<{ c: Cam; shake?: V3 }> = ({ c, shake = [0, 0, 0] }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(c.pos[0] + shake[0], c.pos[1] + shake[1], c.pos[2] + shake[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(c.look[0] + shake[0], c.look[1] + shake[1], c.look[2]);
    camera.fov = c.fov;
    camera.near = 0.02;
    camera.far = 4000;
    camera.updateProjectionMatrix();
  });
  return null;
};
const Exposure: React.FC<{ value: number }> = ({ value }) => {
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = value;
  });
  return null;
};
const Fog: React.FC<{ color: string; density: number }> = ({ color, density }) => {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    scene.fog = new THREE.FogExp2(color, density);
    return () => {
      scene.fog = null;
    };
  }, [scene, color, density]);
  return null;
};
const Sun: React.FC<{ target: V3; dir: V3; size: number; color: string; intensity: number }> = ({ target, dir, size, color, intensity }) => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight(color, intensity);
    l.castShadow = true;
    l.shadow.mapSize.set(4096, 4096);
    l.shadow.radius = 3;
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.04;
    return l;
  }, []);
  useLayoutEffect(() => {
    const d = new THREE.Vector3(...dir).normalize().multiplyScalar(80);
    light.color.set(color);
    light.intensity = intensity;
    light.position.set(target[0] + d.x, target[1] + d.y, target[2] + d.z);
    light.target.position.set(...target);
    light.target.updateMatrixWorld();
    const c = light.shadow.camera;
    c.left = -size;
    c.right = size;
    c.top = size;
    c.bottom = -size;
    c.near = 1;
    c.far = 200;
    c.updateProjectionMatrix();
  });
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
};
const PipAt: React.FC<Act & { t: number }> = ({ t, at, spin, pose, lean = [0, 0], sc = 1, fx, held }) => {
  const p: PipPose = { ...defaultPose, ...pose, spin, blink: Math.max(pose.blink ?? 0, blinkAt(t)) };
  const s = S * sc;
  return (
    <group position={at} rotation={[lean[0], 0, lean[1]]}>
      <Pip pose={p} position={[0, 0.98 * s * p.squash * (1 - 0.2 * (p.tuck ?? 0)), 0]} scale={s} fx={fx} held={held} />
    </group>
  );
};
const FRUIT = { lemon: "#ffd23f", lime: "#7bc043", plum: "#8e4fbf", berry: "#d8344a" } as const;
const Fleeing: React.FC<{ t: number; color: keyof typeof FRUIT; from: V3; to: V3; t0: number; t1: number }> = ({ t, color, from, to, t0, t1 }) => {
  if (t < t0 - 0.2 || t > t1 + 0.05) return null;
  const k = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
  const at: V3 = [lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k)];
  const spin = Math.atan2(to[0] - from[0], to[2] - from[2]);
  return <PipAt t={t} at={at} spin={spin} sc={0.95} lean={[0.2 * Math.cos(spin), -0.2 * Math.sin(spin)]} pose={{ pedal: 1, phase: t * 40, flail: 0.8, armsUp: 0.5, mouth: 0.9, lookX: 0.4 }} fx={{ xray: 0, stress: 0, crack: 0, bodyColor: FRUIT[color] }} />;
};

/* ---------- city furniture placement ---------- */
const CARS: { p: V3; h: number; c: string }[] = [
  { p: [3.9, 0, 10.5], h: Math.PI / 2, c: "#3a76c4" },
  { p: [-3.9, 0, 7], h: -Math.PI / 2, c: "#e0e0dc" },
  { p: [3.9, 0, -1.5], h: Math.PI / 2, c: "#c43a32" },
  { p: [3.9, 0, -14], h: Math.PI / 2, c: "#2c2f36" },
  { p: [-3.9, 0, -18], h: -Math.PI / 2, c: "#f0c23a" },
  { p: [3.9, 0, -30], h: Math.PI / 2, c: "#5aa36a" },
  { p: [-3.9, 0, -34], h: -Math.PI / 2, c: "#8a8f99" },
];
const CAFE = (() => {
  const b = STREET_BLOCKS.find((s) => s.side < 0 && s.shop === 0 && s.z0 > 0) ?? STREET_BLOCKS[0];
  return { z: (b.z0 + b.z1) / 2 };
})();
const PUDDLES: { p: V3; r: number }[] = [
  { p: [0.8, 0.012, 9], r: 0.7 },
  { p: [-1.6, 0.012, 5], r: 0.5 },
  { p: [2.2, 0.012, 2], r: 0.6 },
];

/* ---------- the scene ---------- */
const SUN_DIR: V3 = [-0.15, 0.42, 1];
export const DinoScene: React.FC<{ t: number }> = ({ t }) => {
  const sec = sectionAt(t).id;
  const c = camAt(t);
  const a = actAt(t);
  const r = rexAt(t);

  if (sec === "miss") {
    const at = (tt: number): V3 => [(tt - 5.2) * 5.5, 7.4 - (tt - 5.2) * 1.1, 1 + (tt - 5.2) * 1.5];
    const near = Math.exp(-Math.pow((t - 5.2) / 0.35, 2));
    return (
      <>
        <Exposure value={1.0} />
        <color attach="background" args={["#000"]} />
        <CameraRig c={c} shake={[Math.sin(t * 60) * near * 0.15, Math.cos(t * 47) * near * 0.15, 0]} />
        <Stars count={3500} radius={1500} seed={3} />
        <ambientLight intensity={0.08} />
        <directionalLight position={[-30, 10, 20]} intensity={3.2} color="#fff4e6" />
        <Earth position={[0, 0, 0]} radius={6} rotation={t * 0.05 + 2.2} />
        {t > 3.1 && t < 7.4 && <Asteroid position={at(t)} dir={[5.5, -1.1, 1.5]} t={t} size={0.8} />}
      </>
    );
  }

  if (sec === "tiny") {
    const stomp = t > 9.4 && t < 10.6;
    const shrewK = t < 9.4 ? win(t, 8.0, 9.2) : 0;
    const dash = smooth(win(t, 9.75, 10.4));
    const shrewP: V3 = t < 9.4 ? [lerp(-1.1, -0.15, shrewK), 0.02, lerp(-0.4, -0.8, shrewK)] : [lerp(-0.15, 1.4, dash), 0.02, lerp(-0.8, -0.2, dash)];
    const shake = t > 9.4 ? Math.exp(-(t - 9.4) * 8) * 0.05 : 0;
    return (
      <>
        <Exposure value={0.6} />
        <Fog color="#c9d7b0" density={0.03} />
        <CameraRig c={c} shake={[Math.sin(t * 80) * shake, Math.cos(t * 63) * shake, 0]} />
        <PhysicalSky sun={[0.3, 0.6, 0.5]} turbidity={6} rayleigh={1.6} envIntensity={0.05} />
        <Sun target={[0, 0, -1]} dir={[0.4, 0.8, 0.6]} size={8} color="#fff0d6" intensity={3.2} />
        <hemisphereLight args={["#d6e6c8", "#5a4a30", 1.1]} />
        <Jungle t={t} />
        {r && <Theropod spec={REX} pose={r.pose} position={r.pos} heading={r.heading} tint="#55603a" />}
        {stomp && (
          <group position={[0.3, 0.05, -1.62]} scale={0.6}>
            <DustPuff k={(t - 9.4) / 1.2} count={14} spread={1.6} size={0.5} lift={0.6} color="#b9a988" opacity={0.7} seed={2} />
          </group>
        )}
        {t < 10.5 && <Shrew position={shrewP} heading={t < 9.4 ? -0.3 : 0.4} t={t} run={t < 9.4 || (t > 9.75 && t < 10.4) ? 1 : 0} />}
        {a && <PipAt t={t} {...a} />}
      </>
    );
  }

  // ---------- the city ----------
  const sunset = sec === "cta";
  const sunCol = sunset ? "#ff9a5a" : "#ffd2a0";
  const sunDir: V3 = sunset ? [-0.25, 0.2, 1] : SUN_DIR;
  const target: V3 = sec === "hook" ? [0, 0, 10] : sec === "stalk" || sec === "timeline" ? [0, 0, -8] : r ? [r.pos[0], 0, r.pos[2]] : [c.look[0], 0, c.look[2]];
  const lastStep = Math.max(-99, ...STEPS.filter((s) => s <= t));
  const sinceStep = t - lastStep;
  const shakeAmt = sec === "stalk" ? stepShake(t) * lerp(0.02, 0.06, win(t, 26, 37)) : sec === "owner" && t > SIT_AT + 0.35 ? Math.exp(-(t - SIT_AT - 0.35) * 8) * 0.12 : 0;
  const shake: V3 = [Math.sin(t * 71) * shakeAmt, Math.cos(t * 53) * shakeAmt, 0];
  const alarmFor = (i: number) => {
    if (sec === "hook") return (i === 1 && t > 1.15) || (i === 0 && t > 1.95) ? 1 : 0;
    if (sec === "stalk") return t > 26.4 + i * 0.25 ? 1 : 0;
    if (sec === "twist") return 1;
    return 0;
  };
  const carsHere = CARS.map((cc, i) => ({ ...cc, i }));
  const wreck = sec === "owner" ? smooth(win(t, WAG_HIT, WAG_HIT + 0.2)) : sec === "pigeon" || sec === "cta" ? 1 : 0;
  const leash = r && a && (sec === "owner" || sec === "pigeon" || sec === "cta") ? { from: collarAt(REX, r.pose, r.pos, r.heading), to: pipHand(a) } : null;
  const ptero = sec === "ptero" ? pteroAt(t) : null;
  const tagPos = r ? collarAt(REX, r.pose, r.pos, r.heading) : null;

  return (
    <>
      <Exposure value={sunset ? 0.7 : 0.62} />
      <Fog color={sunset ? "#e8b08a" : "#e6d9c4"} density={0.006} />
      <CameraRig c={c} shake={shake} />
      <PhysicalSky sun={sunDir} turbidity={sunset ? 8 : 4} rayleigh={sunset ? 3 : 2} envIntensity={0.05} />
      <Sun target={target} dir={sunDir} size={sec === "hook" ? 24 : 18} color={sunCol} intensity={sunset ? 3.4 : 3.0} />
      <hemisphereLight args={[sunset ? "#ffb98a" : "#b4ccff", "#8a7a66", 1.1]} />
      <CityStreet />
      {carsHere.filter((cc) => !(sec === "raptors" && cc.i === 4)).map((cc) => (
        <Car key={cc.i} position={cc.p} heading={cc.h} color={cc.c} alarm={alarmFor(cc.i)} t={t} />
      ))}
      <Car position={WRECKED_CAR} heading={OWN_H + Math.PI / 2} color="#7fb6d6" alarm={wreck > 0 ? 1 : 0} t={t} squash={wreck * 0.38} />
      <Bus position={[3.9, 0, -48]} heading={Math.PI / 2} />
      <Bench position={BENCH} heading={-Math.PI / 2} />
      {sec !== "ptero" && (sec === "stalk" || sec === "twist") && (
        <group position={[BENCH[0] - 0.05, BENCH[1] + 0.53, BENCH[2] + 0.3]}>
          <Sandwich s={1.3} bitten />
        </group>
      )}
      <Bin position={BIN} heading={Math.PI} rattle={sec === "raptors" ? Math.sin(t * 31) * 0.05 : 0} />
      <CrossingSign position={SIGN} heading={0.3} k={sec === "sign" ? smooth(win(t, 20.6, 21.05)) + Math.sin((t - 21.05) * 25) * 0.04 * Math.exp(-(t - 21.05) * 4) * (t > 21.05 ? 1 : 0) : sec === "timeline" || sec === "stalk" ? 1 : 0} />
      <OpenSign position={[-8.93, 2.1, CAFE.z + 1.0]} heading={Math.PI / 2} k={sec === "stalk" ? smooth(win(t, 27.6, 27.95)) : 0} />
      {(sec === "stalk" || sec === "twist") && PUDDLES.map((p, i) => <Puddle key={i} position={p.p} r={p.r} hit={sec === "stalk" ? sinceStep : 9} />)}
      {sec === "stalk" && (
        <>
          <Fleeing t={t} color="lemon" from={[3.0, 0, 5]} to={[-8.4, WALK_Y, CAFE.z + 1]} t0={26.3} t1={27.6} />
          <Fleeing t={t} color="lime" from={[-1.0, 0, 12]} to={[8.6, WALK_Y, 9]} t0={26.6} t1={28.2} />
          <Fleeing t={t} color="plum" from={[1.5, 0, -2]} to={[-8.4, WALK_Y, CAFE.z - 1]} t0={26.9} t1={28.4} />
          <Fleeing t={t} color="berry" from={[6.5, WALK_Y, 14]} to={[8.6, WALK_Y, 4]} t0={26.2} t1={27.4} />
        </>
      )}
      {sec === "sauropod" && <Sauropod position={[2.2, 0, lerp(-40, -37, win(t, 14, 16))]} heading={FACE_Z - 0.35} t={t} walk={1} />}
      {sec === "sauropod" && (
        <>
          <Car position={[-1.8, 0, -16]} heading={-Math.PI / 2} color="#e05a3a" />
          <Car position={[1.8, 0, -18.5]} heading={Math.PI / 2} color="#3a8ac4" />
        </>
      )}
      {sec === "raptors" && (
        <>
          <Theropod spec={RAPTOR} pose={{ t, peck: Math.max(0, Math.sin(t * 9)) * 0.6, tail: 1 }} position={[BIN[0] + 1.7, WALK_Y, BIN[2] + 0.55]} heading={Math.PI / 2} scale={1.1} />
          <Theropod spec={RAPTOR} pose={{ t: t + 1, tail: 1, headTilt: 0.35 * smooth(win(t, 16.6, 17.0)), lookX: 0.3 }} position={[BIN[0] + 0.1, WALK_Y, BIN[2] + 0.9]} heading={0.1} scale={1.1} />
          <group position={[BIN[0] + 1.7, WALK_Y + 0.01, BIN[2] - 0.35]} rotation={[0, 0.4, 0]}>
            <mesh receiveShadow castShadow>
              <boxGeometry args={[0.42, 0.04, 0.42]} />
              <meshStandardMaterial color="#d8b27a" roughness={0.9} />
            </mesh>
            <mesh position={[0.05, 0.03, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.16, 3]} />
              <meshStandardMaterial color="#e2a53a" roughness={0.7} />
            </mesh>
          </group>
        </>
      )}
      {ptero && <Pterosaur position={ptero.p} heading={ptero.h} flap={ptero.flap} pitch={ptero.pitch} carry={t > 19.0 ? <Sandwich s={1.3} /> : undefined} />}
      {r && <Theropod spec={REX} pose={r.pose} position={r.pos} heading={r.heading} collar={t >= 38} ghost={sec === "hook"} />}
      {tagPos && r && t >= 38 && <Tag position={[tagPos.x, tagPos.y, tagPos.z]} heading={r.heading} swing={Math.sin(t * 3.1) * 0.12 + (r.pose.walk ?? 0) * Math.sin(t * 6) * 0.25} s={0.75} />}
      {leash && <Leash a={leash.from} b={new THREE.Vector3(...leash.to)} slack={sec === "owner" ? 1 - bump(t, 44.1, 46.3, 0.3, 0.3) : 1} />}
      {sec === "owner" && (
        <>
          <Cracks position={[OWN_END[0] + 0.2, 0.02, OWN_END[2]]} s={lerp(1, 5.5, smooth(win(t, SIT_AT + 0.3, SIT_AT + 0.6)))} opacity={smooth(win(t, SIT_AT + 0.3, SIT_AT + 0.45))} />
          {t > TREAT_AT && t < TREAT_AT + 0.55 && <TreatInFlight t={t} />}
          {t > WAG_HIT && t < WAG_HIT + 1.2 && (
            <group position={[WRECKED_CAR[0], 1.0, WRECKED_CAR[2]]} scale={0.8}>
              <DustPuff k={(t - WAG_HIT) / 1.2} count={12} spread={1.8} size={0.5} lift={0.8} color="#d8d0c2" opacity={0.6} seed={5} />
            </group>
          )}
        </>
      )}
      {(sec === "pigeon" || sec === "cta") && <Cracks position={[OWN_END[0] + 0.2, 0.02, OWN_END[2]]} s={5.5} opacity={1} />}
      {sec === "pigeon" && (() => {
        const pg = pigeonAt(t);
        return pg ? <Pigeon position={pg.p} heading={pg.heading} flap={pg.flap} wingsOut={pg.wings} bob={Math.sin(t * 7) * 0.5} /> : null;
      })()}
      {a && <PipAt t={t} {...a} />}
    </>
  );
};

const pteroAt = (t: number) => {
  const grab: V3 = [BENCH[0] - 0.45, 1.3, BENCH[2] + 0.3];
  const from: V3 = [7.6, 6.0, 0.6];
  const to: V3 = [4.2, 3.4, 2.0];
  if (t < 19.0) {
    const k = smooth(win(t, 18.1, 19.0));
    const p: V3 = [lerp(from[0], grab[0], k), lerp(from[1], grab[1], k * k), lerp(from[2], grab[2], k)];
    return { p, h: Math.atan2(-(grab[2] - from[2]), grab[0] - from[0]), flap: k > 0.6 ? Math.sin(t * 18) * 0.7 : 0.15, pitch: -0.35 * (1 - k) };
  }
  const k = smooth(win(t, 19.0, 20));
  const p: V3 = [lerp(grab[0], to[0], k), lerp(grab[1], to[1], k), lerp(grab[2], to[2], k)];
  return { p, h: Math.atan2(-(to[2] - grab[2]), to[0] - grab[0]), flap: Math.sin(t * 14) * 0.8, pitch: 0.35 };
};
const TreatInFlight: React.FC<{ t: number }> = ({ t }) => {
  const k = (t - TREAT_AT) / 0.5;
  const from = pipHand(actAt(TREAT_AT)!);
  const r = rexAt(TREAT_AT + 0.5)!;
  const to = vec(headAt(REX, r.pose, r.pos, r.heading, 1, [1.0, -0.1, 0]));
  return (
    <group position={[lerp(from[0], to[0], k), lerp(from[1], to[1], k) + Math.sin(Math.PI * k) * 2.2, lerp(from[2], to[2], k)]} rotation={[k * 8, k * 3, 0]}>
      <Turkey s={0.55} />
    </group>
  );
};
const Leash: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; slack: number }> = ({ a, b, slack }) => {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  mid.y -= slack * a.distanceTo(b) * 0.18;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 40, 0.035, 8, false), [a.x, a.y, a.z, b.x, b.y, b.z, slack]);
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color="#d9262e" roughness={0.6} />
    </mesh>
  );
};

/* ---------- overlay helpers ---------- */
export const project = (p: V3, c: Cam, w: number, h: number) => {
  const pc = new THREE.PerspectiveCamera(c.fov, w / h, 0.05, 4000);
  pc.position.set(...c.pos);
  pc.lookAt(...c.look);
  pc.updateMatrixWorld();
  pc.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(pc);
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
};
