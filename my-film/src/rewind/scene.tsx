import * as THREE from "three";
import { CameraRig, Cam, Exposure, Sun } from "../core/rig";
import { drawTex } from "../core/world";
import { Baguette, Bench, Glow, Street } from "../alone/world";
import { IceCream } from "../invisible/world";
import { Pigeon } from "../core/world";
import { Actor, ActorDef, HEAD_Y } from "../kit/actor";
import { V3, bump, cam, clamp01, hash, lerp, lerpCam, push, smooth, win } from "../kit";
import { LAND, MONTAGE, PRESS_AT, RWS, SCRUB_FROM, SCRUB_TO, STUCK_TO, TURN_AT, sceneClock } from "./timeline";

/* =========================== props =========================== */
const remoteBody = new THREE.MeshPhysicalMaterial({ color: "#2a2d36", roughness: 0.35, clearcoat: 0.6 });
const remoteBtn = new THREE.MeshStandardMaterial({ color: "#ff2238", emissive: "#ff1030", emissiveIntensity: 0.6, roughness: 0.3 });
const remoteScreen = new THREE.MeshBasicMaterial({ color: "#5ff2ff", toneMapped: false });
export const Remote: React.FC<{ glow?: number; spark?: number; t?: number }> = ({ glow = 0, spark = 0, t = 0 }) => (
  <group rotation={[0.2, 0.3, 0]} scale={1.15}>
    <mesh material={remoteBody} castShadow>
      <boxGeometry args={[0.075, 0.16, 0.032]} />
    </mesh>
    <mesh material={remoteScreen} position={[0, 0.045, 0.0165]}>
      <planeGeometry args={[0.05, 0.03]} />
    </mesh>
    <mesh material={remoteBtn} position={[0, -0.02, 0.02]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1 - 0.5 * glow, 1]}>
      <cylinderGeometry args={[0.022, 0.024, 0.016, 20]} />
    </mesh>
    {glow > 0.01 && <Glow position={[0, -0.02, 0.04]} size={0.25 * glow + 0.05} color="#ff3048" opacity={0.7 * glow} />}
    {spark > 0.01 &&
      [0, 1, 2, 3, 4, 5].map((i) => {
        const on = hash(Math.floor(t * 30) + i * 13) > 0.45;
        if (!on) return null;
        const a = hash(i * 7 + Math.floor(t * 30)) * Math.PI * 2;
        const r = 0.05 + 0.1 * hash(i * 3 + Math.floor(t * 30));
        return <Glow key={i} position={[Math.cos(a) * r, 0.06 + Math.sin(a) * r, 0.03]} size={0.12 * spark} color="#8ff6ff" opacity={0.9 * spark} />;
      })}
  </group>
);

const peelMat = new THREE.MeshPhysicalMaterial({ color: "#ffd83a", roughness: 0.45, clearcoat: 0.4, side: THREE.DoubleSide });
const peelIn = new THREE.MeshStandardMaterial({ color: "#fff3c4", roughness: 0.8 });
export const BananaPeel: React.FC<{ position: V3; rot?: number }> = ({ position, rot = 0 }) => (
  <group position={position} rotation={[0, rot, 0]}>
    <mesh material={peelMat} position={[0, 0.03, 0]} scale={[0.05, 0.04, 0.05]} castShadow>
      <sphereGeometry args={[1, 14, 10]} />
    </mesh>
    {[0, 1, 2, 3].map((i) => {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      return (
        <group key={i} rotation={[0, a, 0]}>
          <mesh material={peelMat} position={[0.1, 0.012, 0]} scale={[0.1, 0.012, 0.035]} castShadow>
            <sphereGeometry args={[1, 14, 8]} />
          </mesh>
          <mesh material={peelIn} position={[0.1, 0.02, 0]} scale={[0.085, 0.006, 0.026]}>
            <sphereGeometry args={[1, 12, 6]} />
          </mesh>
        </group>
      );
    })}
    <mesh material={new THREE.MeshStandardMaterial({ color: "#5a3a1e" })} position={[0, 0.07, 0]} scale={[0.012, 0.03, 0.012]}>
      <sphereGeometry args={[1, 8, 6]} />
    </mesh>
  </group>
);

const scoopMat = new THREE.MeshPhysicalMaterial({ color: "#ff9fc0", roughness: 0.35, clearcoat: 0.6 });
const coneMat = new THREE.MeshStandardMaterial({ color: "#d79a52", roughness: 0.8 });
const IceSplat: React.FC<{ at: V3; k: number }> = ({ at, k }) => (
  <group position={at}>
    <mesh material={scoopMat} position={[0, 0.012, 0]} scale={[0.05 + 0.13 * k, 0.025, 0.05 + 0.1 * k]}>
      <sphereGeometry args={[1, 22, 10]} />
    </mesh>
    {[0, 1, 2, 3, 4].map((i) => (
      <mesh key={i} material={scoopMat} position={[Math.cos(i * 1.3) * 0.2 * k, 0.008, Math.sin(i * 1.3) * 0.15 * k]} scale={[0.025, 0.012, 0.025]}>
        <sphereGeometry args={[1, 10, 6]} />
      </mesh>
    ))}
    <mesh material={coneMat} position={[0.12, 0.04, 0.03]} rotation={[0, 0.4, Math.PI / 2 - 0.15]}>
      <coneGeometry args={[0.07, 0.2, 16]} />
    </mesh>
  </group>
);

const goo = new THREE.MeshPhysicalMaterial({ color: "#f4f4ee", roughness: 0.25, clearcoat: 1 });
const HeadSplat: React.FC<{ k: number }> = ({ k }) => (
  <group scale={0.3 + 0.7 * k}>
    <mesh material={goo} position={[0, 0, 0]} scale={[0.13, 0.035, 0.11]}>
      <sphereGeometry args={[1, 18, 10]} />
    </mesh>
    {[[-0.09, -0.06, 0.07], [0.08, -0.09, 0.05], [0.0, -0.05, 0.1]].map((p, i) => (
      <mesh key={i} material={goo} position={p as V3} scale={[0.022, 0.05 * k + 0.01, 0.022]}>
        <sphereGeometry args={[1, 10, 8]} />
      </mesh>
    ))}
  </group>
);
const GroundSplat: React.FC<{ at: V3; k: number }> = ({ at, k }) => (
  <group position={at}>
    <mesh material={goo} position={[0, 0.006, 0]} scale={[0.04 + 0.1 * k, 0.012, 0.04 + 0.08 * k]}>
      <sphereGeometry args={[1, 18, 8]} />
    </mesh>
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} material={goo} position={[Math.cos(i * 1.7) * 0.15 * k, 0.005, Math.sin(i * 1.7) * 0.12 * k]} scale={[0.02, 0.008, 0.02]}>
        <sphereGeometry args={[1, 8, 6]} />
      </mesh>
    ))}
  </group>
);
const Drop: React.FC<{ at: V3 }> = ({ at }) => (
  <mesh material={goo} position={at} scale={[0.05, 0.07, 0.05]}>
    <sphereGeometry args={[1, 12, 10]} />
  </mesh>
);

const phoneMat = new THREE.MeshPhysicalMaterial({ color: "#1b1d22", roughness: 0.3, clearcoat: 0.8 });
const LemonPhone: React.FC<{ flash: number }> = ({ flash }) => (
  <group rotation={[0, Math.PI, 0]}>
    <mesh material={phoneMat}>
      <boxGeometry args={[0.08, 0.15, 0.012]} />
    </mesh>
    {flash > 0.01 && <Glow position={[0.02, 0.05, -0.02]} size={1.2 * flash} color="#ffffff" opacity={flash} />}
  </group>
);

// Houses behind the camera's usual view, seen only in the reverse shot at the end.
const facadeTex = (seed: number) =>
  drawTex("facade" + seed, 256, 512, (g) => {
    const cols = ["#e9c8a2", "#c9d9e6", "#efd9c4", "#d8c2d8", "#cfe0c6"];
    g.fillStyle = cols[seed % cols.length];
    g.fillRect(0, 0, 256, 512);
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 3; c++) {
        g.fillStyle = "#3b4656";
        g.fillRect(28 + c * 78, 40 + r * 110, 46, 70);
        g.fillStyle = "rgba(255,255,255,0.35)";
        g.fillRect(31 + c * 78, 43 + r * 110, 18, 64);
      }
    g.fillStyle = "#6b4a32";
    g.fillRect(100, 440, 56, 72);
  });
const BackRow: React.FC = () => (
  <>
    {Array.from({ length: 9 }).map((_, i) => {
      const h = 6 + (i % 3) * 1.4;
      return (
        <mesh key={i} position={[-14 + i * 4.1, h / 2, 16.5]} rotation={[0, Math.PI, 0]} receiveShadow>
          <boxGeometry args={[4, h, 3]} />
          <meshStandardMaterial attach="material-4" map={facadeTex(i)} roughness={0.85} />
          <meshStandardMaterial attach="material-5" map={facadeTex(i)} roughness={0.85} />
          <meshStandardMaterial attach="material-0" color="#b9a993" />
          <meshStandardMaterial attach="material-1" color="#b9a993" />
          <meshStandardMaterial attach="material-2" color="#8a6a55" />
          <meshStandardMaterial attach="material-3" color="#8a6a55" />
        </mesh>
      );
    })}
  </>
);

/* =========================== story =========================== */
const BG: V3 = [1.6, 0, -10.6]; // the looped Pip, across the street, from 0:00
const PEEL_X = -0.25;
const pipWalkX = (s: number) => -0.9 + 1.1 * s;
const RPS_P: V3 = [5.65, 0, 0];
const RPS_L: V3 = [6.55, 0, 0];
const PG_P: V3 = [10.0, 0, 0.1];
const PG_L: V3 = [11.0, 0, -0.3];
const AG_P: V3 = [13.6, 0, 0];
const AG_L: V3 = [14.45, 0, 0];

/** local story time + take for a rewind-able episode */
const episode = (c: number, plan: { t0: number; t1: number; s0: number; s1: number; take: number }[]) => {
  for (const p of plan) if (c >= p.t0 && c < p.t1) return { s: lerp(p.s0, p.s1, (c - p.t0) / (p.t1 - p.t0)), take: p.take };
  const last = plan[plan.length - 1];
  return { s: last.s1, take: last.take };
};
export const hookStory = (c: number) =>
  episode(c, [
    { t0: 0, t1: 1.45, s0: 0, s1: 1.45, take: 1 },
    { t0: 1.45, t1: 2.15, s0: 1.45, s1: 0.2, take: 1 },
    { t0: 2.15, t1: 3.0, s0: 0.2, s1: 1.05, take: 2 },
  ]);
const RV1 = 1.85; // reveal time in take 1 (story)
const RV2 = 0.85;
export const rpsStory = (c: number) => {
  const plan = [
    { t0: 9, t1: 11.6, s0: 0, s1: 2.6, take: 1 },
    { t0: 11.6, t1: 12.2, s0: 2.6, s1: 0.3, take: 1 },
    { t0: 12.2, t1: 14.8, s0: 0, s1: 2.6, take: 2 },
  ];
  if (c < 14.8) return episode(c, plan);
  for (let i = 0; i < MONTAGE.length; i++) {
    const m = MONTAGE[i];
    if (c >= m && c < m + 0.68) {
      const l = c - m;
      return { s: l < 0.5 ? RV2 + 0.02 + l : RV2 + 0.52 - (l - 0.5) * 2.5, take: 3 + i };
    }
  }
  return { s: RV2 + (c - 18.2) + 1.2, take: 9 };
};
export const pigeonStory = (c: number) =>
  episode(c, [
    { t0: 21, t1: 23.4, s0: 0, s1: 2.4, take: 1 },
    { t0: 23.4, t1: 24.0, s0: 2.4, s1: 0.6, take: 1 },
    { t0: 24.0, t1: 28.5, s0: 0.6, s1: 5.1, take: 2 },
    { t0: 28.5, t1: 29.1, s0: 5.1, s1: 0.6, take: 2 },
    { t0: 29.1, t1: 33.0, s0: 0.6, s1: 4.5, take: 3 },
  ]);
const pigeonPos = (s: number): V3 => [15 - 3.2 * s, 2.75 + 0.08 * Math.sin(s * 9), -0.35];
const DROP_S = 1.1;
const HIT_S = 1.55;

/** shrivel (age) of the Pip at clock c */
export const ageAt = (c: number) => {
  if (c < 33.6) return 0;
  const steps = [33.9, 35.1, 36.3, 37.5].filter((x) => c >= x).length;
  return Math.min(0.85, steps * 0.13 + 0.33 * smooth(win(c, 37.85, 39.0)));
};

const C0 = new THREE.Color("#ff7000");
const C1 = new THREE.Color("#7a4524");
export const agedColor = (a: number) => "#" + C0.clone().lerp(C1, Math.min(1, a * 1.05)).getHexString();
type Prop = React.ReactNode;
export type World = { actors: ActorDef[]; props: Prop[]; heads: Record<string, V3> };

export const worldAt = (c: number, t: number): World => {
  const actors: ActorDef[] = [];
  const props: Prop[] = [];
  const heads: Record<string, V3> = {};
  const add = (a: ActorDef) => {
    actors.push(a);
    heads[a.who] = [a.at[0], a.at[1] + HEAD_Y * (a.scale ?? 1) + (a.lift ?? 0), a.at[2]];
  };
  const age = ageAt(c);

  // ---------- the looped Pip across the street (there since 0:00) ----------
  if (c < 9 || t >= SCRUB_TO) {
    const turned = t >= SCRUB_TO ? smooth(win(t, TURN_AT, TURN_AT + 0.6)) : 0;
    const peek = t < SCRUB_TO ? bump(c, 4.2, 5.4, 0.3, 0.3) : 0;
    add({
      who: "loop",
      at: BG,
      spin: -0.15 + turned * (Math.PI + 0.3) + peek * 0.25,
      pose: { lookX: -0.25 + peek * 0.5, lookY: -0.1 + turned * 0.2, mouth: 0.15 + 0.4 * turned * bump(t, TURN_AT + 0.4, TURN_AT + 2.3, 0.1, 0.2) * Math.abs(Math.sin(t * 11)), squash: 0.98 },
      fx: { shrivel: 0.85, bodyColor: agedColor(0.85) },
      held: <Remote spark={0.6} t={t} />,
    });
  }

  if (c < 3) {
    // ---------- hook: ice cream on a banana peel ----------
    const { s, take } = hookStory(c);
    let x = pipWalkX(Math.min(s, take === 1 ? 0.55 : 1.05));
    let pose: ActorDef["pose"] = { lookX: 0.2, mouth: 0.35 };
    let lift = 0;
    let pitch = 0;
    let walking = s < (take === 1 ? 0.55 : 1.05);
    let cone: V3 | "held" | null = "held";
    let splat = 0;
    let peelX = PEEL_X;
    if (take === 1 && s >= 0.55) {
      const f = smooth(win(s, 0.55, 0.85));
      x += 0.25 * f;
      pitch = -1.25 * f + 0.55 * smooth(win(s, 0.85, 1.1));
      lift = 0.35 * Math.sin(Math.PI * clamp01((s - 0.55) / 0.5)) - 0.18 * smooth(win(s, 0.8, 1.05));
      pose = { spread: f, mouth: 0.95, lookY: 0.4 * f, tuck: 0.5 * f, squash: 1 - 0.06 * f };
      peelX = PEEL_X + 0.7 * smooth(win(s, 0.55, 0.75));
      if (s >= 0.6) {
        const k = clamp01((s - 0.6) / 0.65);
        cone = [lerp(x - 0.25, x + 0.55, k), 0.75 + 1.1 * Math.sin(Math.PI * k) * (1 - 0.3 * k) - 0.6 * k * k, lerp(0.15, 0.4, k)];
        if (s >= 1.25) {
          cone = null;
          splat = smooth(win(s, 1.25, 1.4));
        }
      }
      if (s > 1.05) pose = { ...pose, spread: 0.4, mouth: 0.2, lookX: 0.6, lookY: -0.4, tuck: 0.5 };
    }
    if (take === 2) {
      const hop = clamp01((s - 0.42) / 0.32);
      lift = 0.28 * Math.sin(Math.PI * hop);
      pose = { tuck: 0.5 * Math.sin(Math.PI * hop), armsUp: 0.5 * Math.sin(Math.PI * hop), mouth: 0.35 + 0.4 * smooth(win(s, 0.8, 0.95)), lookX: lerp(0.2, 0.0, smooth(win(s, 0.75, 0.95))), lookY: 0.05 };
    }
    add({ who: "pip", at: [x, 0, 0], spin: take === 2 && s > 0.8 ? lerp(Math.PI / 2 - 0.3, 0.35, smooth(win(s, 0.8, 1.0))) : Math.PI / 2 - 0.3, pose: { ...pose, pitch }, walking, lift, held: cone === "held" ? <IceCream /> : undefined });
    props.push(<BananaPeel key="peel" position={[peelX, 0, 0.05]} rot={0.3} />);
    if (cone && cone !== "held")
      props.push(
        <group key="cone" position={cone} rotation={[s * 7, 0, s * 4]}>
          <IceCream />
        </group>,
      );
    if (splat > 0) props.push(<IceSplat key="splat" at={[pipWalkX(0.55) + 0.25 + 0.55, 0, 0.4]} k={splat} />);
  } else if (c < 9) {
    // ---------- the remote ----------
    const x = pipWalkX(1.05);
    const raise = smooth(win(c, 3.2, 3.8));
    const press = bump(c, 4.6, 5.1, 0.08, 0.2);
    add({
      who: "pip",
      at: [x, 0, 0],
      spin: 0.35 - 0.15 * raise,
      pose: { clasp: raise, armsUp: 0.25 * raise, lookX: 0.55 * smooth(win(c, 6.2, 6.6)), lookY: -0.45 * raise * (1 - smooth(win(c, 6.2, 6.6))), mouth: 0.35 + 0.35 * smooth(win(c, 6.4, 6.8)) },
      both: raise > 0.05 ? <group scale={1.6}><Remote glow={press + 0.25 * raise} /></group> : undefined,
    });
    props.push(<BananaPeel key="peel" position={[PEEL_X, 0, 0.05]} rot={0.3} />);
  } else if (c < 21) {
    // ---------- rock paper scissors ----------
    const { s, take } = rpsStory(c);
    const rv = take === 1 ? RV1 : RV2;
    const pump = s > rv - 0.85 && s < rv ? Math.abs(Math.sin(((s - rv) / 0.85) * Math.PI * 3)) : 0;
    const pipWins = take >= 2;
    const after = smooth(win(s, rv + 0.25, rv + 0.45));
    const win1 = (w: boolean) => (w ? { armsUp: 0.15 + 0.85 * after, mouth: 0.35 + 0.6 * after } : { squash: 1 - 0.07 * after, lookY: -0.35 * after, mouth: 0.15 });
    const late = take === 9 ? smooth(win(c, 18.2, 18.8)) : 0;
    add({
      who: "pip",
      at: RPS_P,
      spin: 0.85,
      lift: pipWins ? 0.08 * Math.sin(Math.PI * clamp01((s - rv - 0.25) / 0.3)) : 0,
      pose: { armsUp: 0.55 * pump, lookX: late ? 0.5 * Math.sin(c * 7) : 0.3, ...(s > rv + 0.2 && take < 9 ? win1(pipWins) : {}), ...(late ? { armsUp: 0.1, mouth: 0.3 + 0.3 * bump(c, 19.95, 21, 0.1, 0.1) * Math.abs(Math.sin(c * 12)) } : {}) },
      held: <Remote glow={0} />,
    });
    add({
      who: "lemon",
      at: [RPS_L[0] - 0.12 * late, 0, 0],
      spin: -0.85,
      pose: {
        armsUp: 0.55 * pump,
        lookX: -0.3,
        ...{ mouth: s < rv - 0.05 && take <= 2 ? 0.3 + 0.5 * Math.abs(Math.sin(s * 14)) : 0.25 },
        ...(s > rv + 0.2 && take < 9 ? win1(!pipWins) : {}),
        ...(late ? { blink: 0.45, lookX: -0.45, tilt: -0.12, mouth: 0.15 + 0.4 * bump(c, 18.3, 19.85, 0.1, 0.1) * Math.abs(Math.sin(c * 11)) } : {}),
      },
    });
  } else if (c < 33) {
    // ---------- the pigeon ----------
    const { s, take } = pigeonStory(c);
    let pipAt: V3 = [...PG_P];
    let lemAt: V3 = [...PG_L];
    let pipPose: ActorDef["pose"] = { lookX: 0.3, mouth: 0.3 };
    let lemPose: ActorDef["pose"] = { lookX: -0.2, armsUp: 0.25 + 0.15 * Math.sin(s * 3), mouth: 0.3 + 0.2 * Math.abs(Math.sin(s * 6)) };
    let pipHit = 0;
    let lemHit = 0;
    let ground = 0;
    let pipSpin = 0.4;
    let lemSpin = -0.3;
    const pg = pigeonPos(s);
    let drop: V3 | null = null;
    if (take === 2) {
      const dash = smooth(win(s, 1.15, 1.45));
      pipAt = [lerp(PG_P[0], PG_L[0] - 0.02, dash), 0, lerp(PG_P[2], PG_L[2], dash)];
      const shove = smooth(win(s, 1.3, 1.6));
      lemAt = [PG_L[0] + 0.75 * shove, 0, PG_L[2] + 0.1 * shove];
      pipPose = { lookY: 0.6 * smooth(win(s, 0.8, 1.0)) * (1 - smooth(win(s, 1.5, 1.7))), lookX: 0.2, spread: dash * (1 - smooth(win(s, 1.6, 1.9))), mouth: 0.5 };
      pipSpin = lerp(0.4, 0.0, smooth(win(s, 1.6, 2.0)));
      lemPose = { ...lemPose, tilt: -0.25 * bump(s, 1.3, 1.9, 0.1, 0.3), spread: 0.6 * bump(s, 1.3, 1.9, 0.1, 0.3) };
      if (s > 1.8) {
        lemSpin = lerp(-0.3, -0.9, smooth(win(s, 1.8, 2.1)));
        lemPose = { lookX: -0.5, clasp: smooth(win(s, 2.3, 2.6)), mouth: 0.3 + 0.55 * bump(c, 25.15, 26.5, 0.1, 0.1) * Math.abs(Math.sin(c * 10)), lookY: 0.1 };
        pipPose = { lookX: 0, lookY: -0.05, blink: 0.35, squash: 0.97, mouth: 0.1 + 0.35 * bump(c, 26.7, 28.45, 0.1, 0.1) * Math.abs(Math.sin(c * 9)) };
      }
      if (s >= HIT_S) pipHit = smooth(win(s, HIT_S, HIT_S + 0.08));
    } else if (take === 3) {
      const tug = smooth(win(s, 1.15, 1.5));
      pipAt = [PG_P[0] - 0.45 * tug, 0, PG_P[2]];
      lemAt = [PG_L[0] - 0.65 * tug, 0, PG_L[2] + 0.25 * tug];
      pipPose = { lookY: 0.6 * smooth(win(s, 0.8, 1.0)) * (1 - smooth(win(s, 1.5, 1.7))), lookX: 0.2, mouth: 0.4 };
      lemPose = { lookX: -0.2, tilt: -0.2 * bump(s, 1.15, 1.7, 0.1, 0.3), mouth: 0.3 };
      if (s >= HIT_S + 0.2) ground = smooth(win(s, HIT_S + 0.2, HIT_S + 0.3));
      if (s > 1.9) {
        pipSpin = lerp(0.4, 0.15, smooth(win(s, 1.9, 2.2)));
        pipPose = { lookX: 0.1, mouth: 0.4 + 0.4 * bump(c, 30.45, 31.6, 0.1, 0.1) * Math.abs(Math.sin(c * 10)), armsUp: 0.2 * bump(c, 30.4, 31.7, 0.2, 0.2) };
        lemPose = { lookX: -0.4, lookY: -0.3 * smooth(win(s, 1.9, 2.2)), spread: 0.5 * bump(c, 31.7, 33, 0.2, 0.2), mouth: 0.3 + 0.6 * bump(c, 31.75, 33, 0.1, 0.1) * Math.abs(Math.sin(c * 11)) };
        lemSpin = lerp(-0.3, -0.7, smooth(win(s, 1.9, 2.3)));
      }
    } else {
      if (s >= HIT_S) {
        lemHit = smooth(win(s, HIT_S, HIT_S + 0.08));
        lemPose = { lookX: 0, lookY: 0.0, blink: 0.5, mouth: 0.0, armsUp: 0.25, squash: 1 - 0.05 * bump(s, HIT_S, HIT_S + 0.3, 0.04, 0.2) };
      }
    }
    if (s >= DROP_S) {
      const k = clamp01((s - DROP_S) / (HIT_S - DROP_S));
      const target: V3 = take === 3 ? [PG_L[0], 0.05, PG_L[2]] : [PG_L[0] + (take === 2 ? -0.02 : 0), 1.15, PG_L[2]];
      const kk = take === 3 ? clamp01((s - DROP_S) / (HIT_S + 0.2 - DROP_S)) : k;
      if (kk < 1) drop = [lerp(pigeonPos(DROP_S)[0], target[0], kk), lerp(pigeonPos(DROP_S)[1], target[1], kk * kk), lerp(-0.35, target[2], kk)];
    }
    add({ who: "pip", at: pipAt, spin: pipSpin, pose: pipPose, held: <Remote glow={0} /> });
    add({ who: "lemon", at: lemAt, spin: lemSpin, pose: lemPose, held: <Baguette s={0.9} /> });
    if (pipHit > 0)
      props.push(
        <group key="ph" position={[pipAt[0], 1.13, pipAt[2]]} scale={1.7}>
          <HeadSplat k={pipHit} />
        </group>,
      );
    if (lemHit > 0)
      props.push(
        <group key="lh" position={[lemAt[0], 1.13, lemAt[2]]} scale={1.7}>
          <HeadSplat k={lemHit} />
        </group>,
      );
    if (ground > 0) props.push(<GroundSplat key="gs" at={[PG_L[0], 0, PG_L[2]]} k={ground} />);
    if (drop) props.push(<Drop key="dr" at={drop} />);
    props.push(<Pigeon key="pg" position={pg} heading={Math.PI} flap={s * 28} wingsOut={1} s={1.4} />);
    props.push(<Bench key="bench" position={[10.7, 0, -1.25]} />);
  } else {
    // ---------- tiny rewinds, the aging, the last press ----------
    const pipFx = { shrivel: age, bodyColor: agedColor(age) };
    let pip: ActorDef = { who: "pip", at: AG_P, spin: 0.25, pose: { lookX: 0.1 }, fx: pipFx, held: <Remote glow={0} /> };
    let lem: ActorDef | null = null;
    if (c < 34.25) {
      const l = c < 34.0 ? c - 33 : 1.0 - (c - 34.0) * 4;
      pip.pose = { lookY: 0.4 * smooth(win(l, 0.1, 0.6)) - 0.7 * smooth(win(l, 0.68, 0.75)), squash: 1 + 0.08 * smooth(win(l, 0.1, 0.6)) - 0.18 * bump(l, 0.68, 1.0, 0.04, 0.2), mouth: 0.2 + 0.5 * smooth(win(l, 0.2, 0.6)) + 0.3 * bump(l, 0.68, 0.9, 0.03, 0.1), blink: smooth(win(l, 0.5, 0.68)) };
      pip.lift = -0.04 * bump(l, 0.68, 1.0, 0.04, 0.2);
    } else if (c < 35.45) {
      pip = { ...pip, spin: 0.7, pose: { lookX: 0.4, mouth: 0.3 + 0.5 * bump(c, 34.6, 35.2, 0.05, 0.05) * Math.abs(Math.sin(c * 12)), armsUp: 0.3 } };
      lem = { who: "lemon", at: AG_L, spin: -0.7, pose: { lookX: -0.4, blink: 0.4, mouth: 0.1 } };
    } else if (c < 36.65) {
      const l = c < 36.4 ? c - 35.45 : 0.95 - (c - 36.4) * 3.8;
      const trip = smooth(win(l, 0.45, 0.65));
      pip = { ...pip, at: [AG_P[0] + 1.4 + 0.9 * Math.min(l, 0.55) + 0.25 * trip, 0, 0.1], spin: Math.PI / 2 - 0.25, walking: l < 0.5, pose: { pitch: 0.9 * trip, spread: trip, mouth: 0.3 + 0.6 * trip, lookY: -0.3 * trip }, lift: -0.15 * trip };
      props.push(<mesh key="crack" position={[AG_P[0] + 1.4 + 0.9 * 0.5 + 0.12, 0.02, 0.1]} castShadow><boxGeometry args={[0.18, 0.04, 0.4]} /><meshStandardMaterial color="#a8a49a" roughness={0.9} /></mesh>);
    } else if (c < 37.85) {
      const l = c < 37.6 ? c - 36.65 : 0.95 - (c - 37.6) * 3.8;
      pip = { ...pip, spin: 0.2, pose: { armsUp: 0.6, mouth: 0.7, blink: bump(l, 0.48, 0.75, 0.03, 0.05) } };
      lem = { who: "lemon", at: [AG_L[0] - 0.1, 0, 0.9], spin: Math.PI + 0.4, pose: { armsUp: 0.3 }, held: <LemonPhone flash={bump(l, 0.5, 0.65, 0.02, 0.12)} /> };
    } else if (c < 39) {
      pip = { ...pip, spin: 0.05, pose: { lookX: 0.0, mouth: 0.25, squash: 1 - 0.04 * Math.sin(c * 30) * (1 - win(c, 37.9, 39)) } };
    } else {
      const raise = smooth(win(c, 43.9, 44.3));
      const pressed = c >= PRESS_AT;
      const shock = smooth(win(c, PRESS_AT + 0.05, PRESS_AT + 0.25));
      pip = {
        ...pip,
        spin: lerp(0.45, 0.05, raise),
        pose: {
          lookX: lerp(0.35, -0.5, raise) * (1 - shock),
          lookY: lerp(0, 0.25, raise) * (1 - shock),
          mouth: 0.15 + 0.35 * bump(c, 42.75, 43.9, 0.1, 0.1) * Math.abs(Math.sin(c * 9)) + 0.3 * bump(c, 44.0, 44.9, 0.05, 0.1) * Math.abs(Math.sin(c * 12)) + 0.6 * shock,
          blink: 0.3 * (1 - raise) * (c < 43.9 ? 1 : 0),
          armsUp: 0.2 + 0.3 * raise,
          spread: 0.6 * shock,
          squash: 0.96,
        },
        held: <Remote glow={pressed ? 1 : 0.4 * raise} spark={pressed ? 1 : 0} t={c} />,
      };
      lem = { who: "lemon", at: AG_L, spin: -0.55, pose: { lookX: -0.45, lookY: -0.05, mouth: 0.2 + 0.5 * bump(c, 41.0, 42.6, 0.1, 0.1) * Math.abs(Math.sin(c * 11)), tilt: -0.08, blink: 0.2 } };
    }
    pip.pose = { ...pip.pose, squash: (pip.pose?.squash ?? 1) * (1 - 0.07 * age), blink: Math.max(pip.pose?.blink ?? 0, 0.3 * age) };
    add(pip);
    if (lem) add(lem);
  }
  return { actors, props, heads };
};

/* =========================== cameras =========================== */
const camForClock = (c: number): Cam => {
  if (c < 3) {
    const { s, take } = hookStory(c);
    const px = take === 1 ? pipWalkX(Math.min(s, 0.8)) : pipWalkX(Math.min(s, 1.05));
    const x = lerp(-0.2, Math.max(-0.4, Math.min(0.4, px)), 0.6);
    return cam([x + 0.1, 1.4, 4.6 - 0.3 * smooth(win(c, 0, 3))], [x + 0.12, 0.72, 0]);
  }
  if (c < 9) {
    const x = pipWalkX(1.05);
    return push(c, 3, 9, cam([x + 0.45, 1.05, 2.9], [x + 0.0, 0.72, 0]), cam([x + 0.35, 1.0, 2.4], [x - 0.05, 0.74, 0]));
  }
  if (c < 21) {
    if (c < 14.8) return push(c, 9, 14.8, cam([6.1, 1.3, 5.8], [6.1, 0.85, 0]), cam([6.1, 1.25, 5.3], [6.1, 0.85, 0]));
    if (c < 18.2) {
      const i = Math.min(4, Math.floor((c - 14.8) / 0.68));
      const sx = [-0.35, 0.3, -0.15, 0.4, 0];
      return cam([6.1 + sx[i], 1.2 + 0.05 * (i % 2), 5.2 - 0.15 * i], [6.1 + sx[i] * 0.3, 0.85, 0]);
    }
    return push(c, 18.2, 21, cam([6.05, 1.2, 4.8], [6.05, 0.85, 0]), cam([6.05, 1.15, 4.3], [6.05, 0.85, 0]));
  }
  if (c < 33) {
    const { s, take } = pigeonStory(c);
    if (take === 2 && s > 1.75) return push(c, 25.0, 28.5, cam([11.0, 1.25, 4.4], [11.2, 0.92, -0.1]), cam([11.0, 1.2, 3.9], [11.2, 0.92, -0.1]));
    return cam([take === 3 && s > 1.3 ? lerp(10.7, 10.25, smooth(win(s, 1.3, 1.9))) : 10.7, 1.6, 7.2], [take === 3 && s > 1.3 ? lerp(10.75, 10.3, smooth(win(s, 1.3, 1.9))) : 10.75, 1.45, 0]);
  }
  if (c < 34.25) return push(c, 33, 34.25, cam([13.8, 1.05, 2.8], [13.6, 0.78, 0]), cam([13.75, 1.0, 2.5], [13.6, 0.8, 0]));
  if (c < 35.45) return cam([14.02, 1.2, 5.0], [14.02, 0.82, 0]);
  if (c < 36.65) return cam([15.6, 1.15, 4.4], [15.55, 0.65, 0]);
  if (c < 37.85) return cam([13.95, 1.2, 5.2], [13.95, 0.82, 0.2]);
  if (c < 39) {
    const k = smooth(win(c, 37.85, 39));
    return cam([13.68, 1.0, lerp(3.6, 2.2, k)], [13.6, 0.8, 0], lerp(40, 34, k));
  }
  if (c < 43.9) return push(c, 39, 43.9, cam([14.05, 1.2, 5.2], [14.05, 0.84, 0]), cam([14.0, 1.15, 4.7], [14.0, 0.84, 0]));
  return push(c, 43.9, 45, cam([13.9, 1.05, 3.0], [13.6, 0.8, 0]), cam([13.85, 1.0, 2.6], [13.6, 0.82, 0]));
};
// over the looped Pip's shoulder, looking across the street at the start of the video
const OVER = cam([BG[0] + 0.5, 1.6, BG[2] - 1.85], [0.1, 0.45, 0], 38);
export const camAt = (t: number): Cam => {
  if (t < SCRUB_FROM) return camForClock(t);
  if (t < SCRUB_TO) return camForClock(sceneClock(t));
  if (t < STUCK_TO) return camForClock(LAND);
  if (t >= 59.72) return camForClock(0);
  const NEAR = cam([BG[0] + 0.42, 1.5, BG[2] - 1.6], [0.1, 0.5, 0], 34);
  if (t < TURN_AT) return lerpCam(OVER, NEAR, smooth(win(t, STUCK_TO, TURN_AT)));
  return lerpCam(NEAR, cam([BG[0] + 0.15, 1.0, BG[2] - 1.9], [BG[0], 0.74, BG[2]], 40), smooth(win(t, TURN_AT, TURN_AT + 0.7)));
};

/* =========================== scene =========================== */
export const RewindScene: React.FC<{ t: number }> = ({ t }) => {
  const c = sceneClock(t);
  const w = worldAt(c, t);
  const cm = camAt(t);
  return (
    <>
      <CameraRig c={cm} />
      <Exposure value={0.56} />
      <Sun target={[cm.look[0], 0, -1]} dir={[10, 12, 9]} size={9} dist={30} color="#ffeed6" intensity={3.2} />
      <hemisphereLight args={["#cfe8ff", "#7c7a6a", 0.42]} />
      <directionalLight position={[cm.look[0] - 6, 4, -8]} intensity={1.5} color="#cfefff" />
      <directionalLight position={[cm.look[0] + 7, 3, -6]} intensity={0.9} color="#ffe2c4" />
      <directionalLight position={[cm.pos[0] - 1, 4, cm.pos[2] + 6 * Math.sign(cm.pos[2] - cm.look[2] || 1)]} intensity={0.7} color="#ffffff" />
      <Street sky="day" lights={() => 1} glow={false} cars={false} />
      <BackRow />
      {w.actors.map((a, i) => (
        <Actor key={a.who + i} t={c} a={a} />
      ))}
      {w.props}
    </>
  );
};
export { RWS };
