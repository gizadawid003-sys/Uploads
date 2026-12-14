import * as THREE from "three";
import { CameraRig, Cam, Exposure } from "../core/rig";
import { drawTex } from "../core/world";
import { Glow } from "../alone/world";
import { Actor, ActorDef, HEAD_Y } from "../kit/actor";
import { V3, bump, cam, clamp01, lerp, lerpV, push, smooth, win } from "../kit";
import { AHEAD, BOO, DANCE, DARK_AT, KNOCK, LEMON_IN, LOOK, PLANT_A, PLANT_B, PLAN_AT, POKE, POV_AT, BACK_AT, SAVE_AT, SQUIRT } from "./timeline";

/* =========================== room =========================== */
export const RW = 1.7; // half width
export const RD = 3.4; // depth
export const RH = 2.7;
export const MX = 0.95; // mirror half width
export const MY0 = 0.98;
export const MY1 = 2.2;
export const TOP = 0.88; // the counter: the fruit stand on it
export const ACT = 0.6; // fruit are fruit-sized here
export const PIP: V3 = [-0.35, TOP, 0.4];
const DOOR_Z = 2.7;

const tileTex = () =>
  drawTex("bathtile", 512, 512, (g) => {
    g.fillStyle = "#c9d6d4";
    g.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 4; c++) {
        const off = r % 2 ? 64 : 0;
        g.fillStyle = (r + c) % 3 ? "#eef4f2" : "#e6efed";
        g.fillRect(c * 128 + off + 3, r * 64 + 3, 122, 58);
        g.fillRect(c * 128 + off - 128 + 3, r * 64 + 3, 122, 58);
      }
  });
const floorTex = () =>
  drawTex("bathfloor", 256, 256, (g) => {
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++) {
        g.fillStyle = (r + c) % 2 ? "#2f4a5c" : "#e9e4d8";
        g.fillRect(c * 64, r * 64, 64, 64);
      }
  });
const curtainTex = () =>
  drawTex("curtain", 256, 512, (g) => {
    g.fillStyle = "#ffcf5a";
    g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = ["#ff7a59", "#3fb6a8", "#ffffff"][i % 3];
      g.beginPath();
      g.arc((i * 73) % 256, (i * 131) % 512, 14 + (i % 3) * 6, 0, Math.PI * 2);
      g.fill();
    }
  });
const rep = (t: THREE.Texture, x: number, y: number) => {
  const c = t.clone();
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  c.repeat.set(x, y);
  c.needsUpdate = true;
  return c;
};
const M = {
  tile: new THREE.MeshStandardMaterial({ roughness: 0.35 }),
  paint: new THREE.MeshStandardMaterial({ color: "#8fc7c2", roughness: 0.9 }),
  floor: new THREE.MeshStandardMaterial({ roughness: 0.4 }),
  ceil: new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.9 }),
  counter: new THREE.MeshStandardMaterial({ color: "#3a6b8c", roughness: 0.6 }),
  top: new THREE.MeshPhysicalMaterial({ color: "#f3f1ec", roughness: 0.2, clearcoat: 0.8 }),
  chrome: new THREE.MeshStandardMaterial({ color: "#dfe3e8", metalness: 1, roughness: 0.15 }),
  wood: new THREE.MeshStandardMaterial({ color: "#c98a4b", roughness: 0.6 }),
  door: new THREE.MeshStandardMaterial({ color: "#f2ede2", roughness: 0.7 }),
  towel: new THREE.MeshStandardMaterial({ color: "#ff8a7a", roughness: 1 }),
  curtain: new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }),
  frame: new THREE.MeshPhysicalMaterial({ color: "#c9a24a", metalness: 0.8, roughness: 0.3 }),
  glass: new THREE.MeshPhysicalMaterial({ color: "#cfeee6", roughness: 0.05, transparent: true, opacity: 0.6, transmission: 0 }),
  plant: new THREE.MeshStandardMaterial({ color: "#3e9a3a", roughness: 0.8 }),
  pot: new THREE.MeshStandardMaterial({ color: "#d96a4a", roughness: 0.8 }),
  lamp: new THREE.MeshBasicMaterial({ color: "#fff2d6", toneMapped: false }),
};
let texed = false;
const ensureTex = () => {
  if (texed) return;
  texed = true;
  M.tile.map = rep(tileTex(), 3, 2);
  M.floor.map = rep(floorTex(), 4, 4);
  M.curtain.map = curtainTex();
};

const Box: React.FC<{ p: V3; s: V3; m: THREE.Material; shadow?: boolean }> = ({ p, s, m, shadow }) => (
  <mesh position={p} material={m} castShadow={shadow} receiveShadow>
    <boxGeometry args={s} />
  </mesh>
);

/** The bathroom without its mirror wall (z = 0). Drawn again, mirrored, behind the glass. */
const Room: React.FC<{ door: number }> = ({ door }) => {
  ensureTex();
  return (
    <group>
      <Box p={[0, -0.05, RD / 2]} s={[2 * RW, 0.1, RD]} m={M.floor} />
      <Box p={[0, RH + 0.05, RD / 2]} s={[2 * RW, 0.1, RD]} m={M.ceil} />
      {/* back wall (behind the camera) */}
      <Box p={[0, RH / 2, RD + 0.05]} s={[2 * RW, RH, 0.1]} m={M.paint} />
      {/* right wall */}
      <Box p={[RW + 0.05, 0.6, RD / 2]} s={[0.1, 1.2, RD]} m={M.tile} />
      <Box p={[RW + 0.05, 1.2 + (RH - 1.2) / 2, RD / 2]} s={[0.1, RH - 1.2, RD]} m={M.paint} />
      {/* left wall with a door */}
      <Box p={[-RW - 0.05, 0.6, (DOOR_Z - 0.45) / 2]} s={[0.1, 1.2, DOOR_Z - 0.45]} m={M.tile} />
      <Box p={[-RW - 0.05, 1.2 + (RH - 1.2) / 2, (DOOR_Z - 0.45) / 2]} s={[0.1, RH - 1.2, DOOR_Z - 0.45]} m={M.paint} />
      <Box p={[-RW - 0.05, RH / 2, (DOOR_Z + 0.45 + RD) / 2]} s={[0.1, RH, RD - DOOR_Z - 0.45]} m={M.paint} />
      <Box p={[-RW - 0.05, 2.35, DOOR_Z]} s={[0.1, 0.7, 0.9]} m={M.paint} />
      <group position={[-RW, 0, DOOR_Z - 0.45]} rotation={[0, -door * 1.4, 0]}>
        <Box p={[0.02, 1.0, 0.45]} s={[0.05, 2.0, 0.88]} m={M.door} />
        <mesh material={M.chrome} position={[0.07, 1.0, 0.8]}>
          <sphereGeometry args={[0.03, 10, 8]} />
        </mesh>
      </group>
      {/* the outside of the doorway: a dim hall */}
      <Box p={[-RW - 1.2, 1.2, DOOR_Z]} s={[0.1, 2.4, 1.4]} m={M.paint} />
      {/* counter + basin + tap */}
      <Box p={[0, 0.42, 0.47]} s={[2.2, 0.84, 0.94]} m={M.counter} shadow />
      <Box p={[0, 0.86, 0.48]} s={[2.28, 0.04, 0.98]} m={M.top} shadow />
      <mesh material={M.top} position={[0.5, 0.885, 0.42]} scale={[0.28, 0.02, 0.2]}>
        <sphereGeometry args={[1, 24, 12]} />
      </mesh>
      <mesh material={M.chrome} position={[0.5, 0.98, 0.12]}>
        <cylinderGeometry args={[0.02, 0.025, 0.2, 12]} />
      </mesh>
      <mesh material={M.chrome} position={[0.5, 1.07, 0.19]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.16, 10]} />
      </mesh>
      {/* plant + soap */}
      <mesh material={M.pot} position={[0.95, 0.96, 0.22]}>
        <cylinderGeometry args={[0.09, 0.07, 0.16, 14]} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} material={M.plant} position={[0.95 + Math.cos(i * 1.3) * 0.07, 1.14 + (i % 2) * 0.05, 0.22 + Math.sin(i * 1.3) * 0.07]} rotation={[Math.cos(i) * 0.5, i, Math.sin(i) * 0.5]} scale={[0.045, 0.14, 0.02]}>
          <sphereGeometry args={[1, 8, 6]} />
        </mesh>
      ))}
      <mesh position={[-0.98, 0.95, 0.2]}>
        <cylinderGeometry args={[0.04, 0.04, 0.14, 14]} />
        <meshStandardMaterial color="#7ad1c4" roughness={0.3} />
      </mesh>
      {/* vanity light above the mirror */}
      <Box p={[0, MY1 + 0.16, 0.06]} s={[1.3, 0.08, 0.1]} m={M.chrome} />
      {[-0.45, -0.15, 0.15, 0.45].map((x) => (
        <mesh key={x} material={M.lamp} position={[x, MY1 + 0.1, 0.12]}>
          <sphereGeometry args={[0.045, 12, 10]} />
        </mesh>
      ))}
      {/* towel rail on the right wall */}
      <Box p={[RW - 0.04, 1.35, 1.2]} s={[0.04, 0.03, 0.7]} m={M.chrome} />
      <Box p={[RW - 0.07, 1.05, 1.2]} s={[0.04, 0.6, 0.55]} m={M.towel} />
      {/* shower curtain, right back corner */}
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh key={i} material={M.curtain} position={[RW - 0.35 - (i % 2) * 0.05, 1.25, 2.0 + i * 0.16]} rotation={[0, Math.PI / 2 + ((i % 2) - 0.5) * 0.5, 0]}>
          <planeGeometry args={[0.17, 2.3]} />
        </mesh>
      ))}
    </group>
  );
};

/** The wall with the mirror hole, the frame and the glass. */
const MirrorWall: React.FC<{ dark: number }> = ({ dark }) => (
  <group>
    <Box p={[0, MY0 / 2, -0.05]} s={[2 * RW, MY0, 0.1]} m={M.tile} />
    <Box p={[0, (MY1 + RH) / 2, -0.05]} s={[2 * RW, RH - MY1, 0.1]} m={M.paint} />
    <Box p={[-(RW + MX) / 2, (MY0 + MY1) / 2, -0.05]} s={[RW - MX, MY1 - MY0, 0.1]} m={M.tile} />
    <Box p={[(RW + MX) / 2, (MY0 + MY1) / 2, -0.05]} s={[RW - MX, MY1 - MY0, 0.1]} m={M.tile} />
    {/* frame */}
    <Box p={[0, MY1 + 0.03, 0.01]} s={[2 * MX + 0.12, 0.06, 0.04]} m={M.frame} />
    <Box p={[0, MY0 - 0.03, 0.01]} s={[2 * MX + 0.12, 0.06, 0.04]} m={M.frame} />
    <Box p={[-MX - 0.03, (MY0 + MY1) / 2, 0.01]} s={[0.06, MY1 - MY0, 0.04]} m={M.frame} />
    <Box p={[MX + 0.03, (MY0 + MY1) / 2, 0.01]} s={[0.06, MY1 - MY0, 0.04]} m={M.frame} />
    <mesh position={[0, (MY0 + MY1) / 2, -0.001]}>
      <planeGeometry args={[2 * MX, MY1 - MY0]} />
      <meshBasicMaterial color="#cfeee6" transparent opacity={0.06 + 0.94 * dark} toneMapped={false} />
    </mesh>
    {dark > 0.99 && (
      <mesh position={[0, (MY0 + MY1) / 2, -0.0005]}>
        <planeGeometry args={[2 * MX, MY1 - MY0]} />
        <meshBasicMaterial color="#020203" />
      </mesh>
    )}
  </group>
);

/* =========================== props =========================== */
const brushMat = new THREE.MeshStandardMaterial({ color: "#3fb6ff", roughness: 0.4 });
const bristle = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.8 });
const Toothbrush: React.FC = () => (
  <group rotation={[0, 0, 0.3]}>
    <mesh material={brushMat} position={[0, 0.08, 0]}>
      <boxGeometry args={[0.022, 0.2, 0.014]} />
    </mesh>
    <mesh material={bristle} position={[0, 0.17, -0.016]}>
      <boxGeometry args={[0.02, 0.04, 0.02]} />
    </mesh>
  </group>
);
const tubeMat = new THREE.MeshPhysicalMaterial({ color: "#f5f7fa", roughness: 0.3, clearcoat: 0.6 });
const stripe = new THREE.MeshStandardMaterial({ color: "#e8324a", roughness: 0.4 });
const paste = new THREE.MeshPhysicalMaterial({ color: "#bff5ff", roughness: 0.2, clearcoat: 1 });
const Tube: React.FC<{ squeeze: number }> = ({ squeeze }) => (
  <group rotation={[Math.PI / 2 - 0.25, 0, 0]}>
    <mesh material={tubeMat} scale={[1, 1, 1 - 0.5 * squeeze]}>
      <cylinderGeometry args={[0.04, 0.03, 0.18, 16]} />
    </mesh>
    <mesh material={stripe} position={[0, 0.0, 0]} scale={[1.01, 0.3, 1.01 - 0.5 * squeeze]}>
      <cylinderGeometry args={[0.04, 0.035, 0.18, 16]} />
    </mesh>
    <mesh material={stripe} position={[0, 0.1, 0]}>
      <cylinderGeometry args={[0.015, 0.015, 0.03, 10]} />
    </mesh>
  </group>
);
const glassMat = new THREE.MeshPhysicalMaterial({ color: "#d8f3f0", roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1 });
const Cup: React.FC<{ at: V3; tip: number }> = ({ at, tip }) => (
  <group position={at} rotation={[0, 0, tip]}>
    <mesh material={glassMat} position={[0, 0.06, 0]}>
      <cylinderGeometry args={[0.045, 0.04, 0.12, 16, 1, true]} />
    </mesh>
    {[-0.012, 0.014].map((x, i) => (
      <group key={i} position={[x, 0.08, 0]} rotation={[0, 0, (i - 0.5) * 0.3]}>
        <mesh material={i ? brushMat : stripe} position={[0, 0.05, 0]}>
          <boxGeometry args={[0.015, 0.16, 0.012]} />
        </mesh>
      </group>
    ))}
  </group>
);
const Shards: React.FC<{ at: V3 }> = ({ at }) => (
  <group position={at}>
    {Array.from({ length: 9 }).map((_, i) => (
      <mesh key={i} material={glassMat} position={[Math.cos(i * 2.1) * 0.06 * (1 + (i % 3)), 0.006, Math.sin(i * 2.1) * 0.05 * (1 + (i % 3))]} rotation={[-Math.PI / 2, 0, i]}>
        <circleGeometry args={[0.025 + (i % 3) * 0.008, 3]} />
      </mesh>
    ))}
    <mesh material={brushMat} position={[0.1, 0.008, 0.04]} rotation={[-Math.PI / 2, 0, 0.7]}>
      <boxGeometry args={[0.015, 0.16, 0.012]} />
    </mesh>
  </group>
);

const rigBody = new THREE.MeshPhysicalMaterial({ color: "#1d2026", roughness: 0.4, clearcoat: 0.5 });
const rigLens = new THREE.MeshPhysicalMaterial({ color: "#0a0c10", roughness: 0.1, clearcoat: 1, metalness: 0.4 });
/** The camera filming all of this. Its lens sits at `at`, pointing at `look`. */
export const CameraRig3D: React.FC<{ at: V3; look: V3; t: number }> = ({ at, look, t }) => {
  const dir = new THREE.Vector3(look[0] - at[0], 0, look[2] - at[2]).normalize();
  const yaw = Math.atan2(dir.x, dir.z);
  const rec = Math.floor(t * 1.5) % 2 === 0;
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      <group position={[0, 0, -0.08]}>
        <mesh material={rigBody} position={[0, 0, -0.2]}>
          <boxGeometry args={[0.16, 0.18, 0.32]} />
        </mesh>
        <mesh material={rigLens} position={[0, 0, -0.02]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.07, 0.1, 20]} />
        </mesh>
        <mesh material={rigBody} position={[0, 0.12, -0.25]}>
          <boxGeometry args={[0.04, 0.06, 0.14]} />
        </mesh>
        <mesh position={[0.06, 0.1, -0.06]}>
          <sphereGeometry args={[0.012, 10, 8]} />
          <meshBasicMaterial color={rec ? "#ff2020" : "#400"} toneMapped={false} />
        </mesh>
        {rec && <Glow position={[0.06, 0.1, -0.04]} size={0.18} color="#ff3030" opacity={0.85} />}
        {/* tripod */}
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2;
          return (
            <mesh key={i} material={rigBody} position={[Math.sin(a) * 0.18, -at[1] / 2 - 0.05, -0.2 + Math.cos(a) * 0.18]} rotation={[Math.cos(a) * 0.17, 0, -Math.sin(a) * 0.17]}>
              <cylinderGeometry args={[0.012, 0.015, at[1] + 0.02, 8]} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
};

/* =========================== story =========================== */
export type World = { actors: ActorDef[]; props: React.ReactNode[]; heads: Record<string, V3>; door: number };
const LEMON_DOOR: V3 = [-1.25, TOP, 0.75]; // creeps in from the left end of the counter
const LEMON_POS: V3 = [-0.92, TOP, 0.62];
const talk = (s: number, a: number, b: number, f = 11) => bump(s, a, b, 0.08, 0.15) * Math.abs(Math.sin(s * f));
// Pip faces the mirror: spin PI. Facing the camera rig (about [1.0, , 2.4]): spin ~0.6.
const FACE_MIRROR = Math.PI;
const FACE_CAM = 0.22;

/**
 * State of the bathroom at story time s, as it is known at time `known`.
 * The real room uses known = s; the mirror shows s = t + 5 as known at t,
 * so it shows the *old* future until Pip changes it.
 */
export const worldAt = (s: number, known: number): World => {
  const actors: ActorDef[] = [];
  const props: React.ReactNode[] = [];
  const heads: Record<string, V3> = {};
  const add = (a: ActorDef) => {
    actors.push(a);
    heads[a.who] = [a.at[0], a.at[1] + HEAD_Y * (a.scale ?? 1) + (a.lift ?? 0), a.at[2]];
  };
  const saved = known >= SAVE_AT;
  const planned = known >= PLAN_AT;

  /* ---------- Pip ---------- */
  let spin = FACE_MIRROR;
  let pose: ActorDef["pose"] = {};
  let lift = 0;
  let held: React.ReactNode | undefined;
  let both: React.ReactNode | undefined;
  if (s < 2.6) {
    // brushing teeth, then: "?!" at what he sees
    const surprised = smooth(win(s, 1.2, 1.4));
    pose = { clasp: 0.85 * (1 - surprised), armsUp: 0.3 * (1 - surprised), lookY: 0.05 + 0.03 * Math.sin(s * 18) * (1 - surprised), mouth: 0.4 + 0.5 * surprised, squash: 1 + 0.05 * surprised, spread: 0.5 * surprised };
    if (surprised < 0.5) both = <Toothbrush />;
    lift = 0.06 * bump(s, 1.2, 1.7, 0.08, 0.3);
  } else if (s < 7.2) {
    // suspicious... picks up the tube. squeezes. squirt.
    const sq = smooth(win(s, 5.3, 5.75));
    const hit = s >= SQUIRT;
    pose = { clasp: 1, armsUp: 0.25 - 0.1 * sq, lookY: -0.2, lookX: 0.05 * Math.sin(s * 2), mouth: hit ? 0.85 : 0.25, squash: hit ? 1 - 0.07 * bump(s, SQUIRT, SQUIRT + 0.5, 0.05, 0.3) : 1, blink: hit ? 0.0 : 0 };
    both = <Tube squeeze={sq} />;
    if (hit) {
      pose = { ...pose, clasp: lerp(1, 0.3, smooth(win(s, SQUIRT, SQUIRT + 0.3))), tilt: 0.15 * bump(s, SQUIRT, SQUIRT + 1.2, 0.05, 0.4), lift: 0 } as ActorDef["pose"];
      lift = 0.04 * bump(s, SQUIRT, SQUIRT + 0.4, 0.05, 0.2);
    }
  } else if (s < 12.8) {
    // wipes the eye. sees the cup smash in the mirror. moves the cup.
    const reach = bump(s, SAVE_AT - 0.3, SAVE_AT + 0.4, 0.2, 0.2);
    const elbow = bump(s, KNOCK - 0.25, KNOCK + 0.35, 0.1, 0.25);
    pose = { lookX: saved ? 0.3 * reach : 0, lookY: -0.25 * reach, armsUp: 0.2 * reach, spread: 0.85 * elbow, mouth: s > 8.9 && s < 10.2 ? 0.3 + 0.4 * talk(s, 8.9, 10.2) : 0.3 + 0.3 * smooth(win(s, 12.0, 12.4)) * (saved ? 1 : 0) };
    if (!saved && s > KNOCK + 0.1) pose = { ...pose, mouth: 0.85, squash: 1.04 };
    held = <Toothbrush />;
  } else if (s < 21.2) {
    // Lemon's prank, and the counter-prank
    const turn = planned ? smooth(win(s, BOO - 0.35, BOO)) : 0;
    spin = lerp(FACE_MIRROR, -1.05 + 2 * Math.PI, turn);
    if (planned) {
      pose = { armsUp: bump(s, BOO - 0.1, BOO + 1.2, 0.1, 0.3), mouth: 0.3 + 0.6 * bump(s, BOO - 0.05, BOO + 0.9, 0.05, 0.2) + 0.4 * talk(s, 20.0, 21.2), lookX: 0.2, spread: 0.4 * talk(s, 20.0, 21.2) };
      if (s < BOO - 0.35) pose = { lookX: 0.12 * Math.sin(s * 1.3), mouth: 0.3 + 0.35 * smooth(win(s, 13.2, 13.5)) };
      if (s > 19.9) spin = lerp(-1.05 + 2 * Math.PI, -0.6 + 2 * Math.PI, smooth(win(s, 19.9, 20.3)));
    } else {
      const jump = bump(s, BOO, BOO + 0.7, 0.05, 0.3);
      lift = 0.25 * jump;
      pose = { spread: jump, mouth: 0.3 + 0.6 * jump, squash: 1 + 0.06 * jump };
    }
    held = <Toothbrush />;
  } else if (s < 33.2) {
    // "can you not do it?" ...the dance
    spin = lerp(-0.6 + 2 * Math.PI, FACE_MIRROR, smooth(win(s, 21.2, 21.8)));
    const rigid = smooth(win(s, 23.3, 23.6)) * (1 - smooth(win(s, POKE, POKE + 0.1)));
    const dance = bump(s, DANCE - 0.2, DANCE + 1.6, 0.1, 0.3);
    pose = {
      clasp: rigid,
      squash: 1 - 0.03 * rigid + 0.06 * dance * Math.sin(s * 22),
      mouth: 0.15 + 0.45 * talk(s, 23.2, 24.4) + 0.6 * dance + 0.4 * talk(s, 27.6, 28.9),
      blink: 0.2 * rigid,
      flail: dance,
      wave: dance,
      wavePhase: s * 14,
      phase: s * 60,
      pedal: dance,
      tilt: 0.18 * dance * Math.sin(s * 11),
      lookX: 0.25 * rigid * Math.sin(s * 3),
    };
    lift = 0.07 * dance * Math.abs(Math.sin(s * 11));
    if (s > 29.8) pose = { clasp: 0.85, armsUp: 0.3, lookY: 0.05 + 0.03 * Math.sin(s * 18), mouth: 0.4 };
    if (s > 29.8) both = <Toothbrush />;
  } else if (s < POV_AT) {
    // the mirror shows him looking behind him. Five seconds of dread. He looks.
    const freeze = smooth(win(s, 33.4, 33.8));
    const turn = smooth(win(s, LOOK, LOOK + 0.9));
    spin = lerp(FACE_MIRROR, FACE_CAM + 2 * Math.PI, turn);
    pose = { lookX: turn > 0.1 ? 0 : 0.35 * smooth(win(s, 36.8, 38.3)), mouth: 0.15 + 0.5 * talk(s, 34.0, 35.9) + 0.4 * talk(s, 39.3, 40.5) + 0.2 * freeze, squash: 1 - 0.03 * freeze, spread: 0.2 * freeze, blink: 0 };
    if (s > 39.0) pose = { ...pose, lookY: 0.05, squash: 1.02 };
  } else {
    // facing the camera. "...hi." "...follow us?" then the mirror goes dark.
    const back = smooth(win(s, 53.4, 54.2));
    spin = lerp(FACE_CAM, FACE_CAM + 2.3, back);
    pose = { mouth: 0.2 + 0.45 * talk(s, 47.0, 48.2) + 0.45 * talk(s, 50.2, 51.5), wave: bump(s, 46.9, 48.4, 0.2, 0.3), wavePhase: s * 9, spread: 0.3 * talk(s, 50.2, 51.5), lookY: 0.05 };
  }
  add({ who: "pip", at: PIP, spin, pose, lift: lift * ACT, held, both, scale: ACT });

  // toothpaste squirt + the splat on his eye
  if (s >= SQUIRT - 0.12 && s < SQUIRT) {
    const k = (s - (SQUIRT - 0.12)) / 0.12;
    props.push(
      <mesh key="squirt" material={paste} position={[PIP[0] - 0.01, PIP[1] + 0.43 + 0.1 * k, PIP[2] - 0.24 - 0.01 * k]} scale={[0.018, 0.04, 0.018]}>
        <sphereGeometry args={[1, 10, 8]} />
      </mesh>,
    );
  }
  if (s >= SQUIRT && s < 8.4) {
    const k = smooth(win(s, SQUIRT, SQUIRT + 0.08)) * (1 - smooth(win(s, 7.9, 8.4)));
    props.push(
      <mesh key="eye" material={paste} position={[PIP[0] - 0.08, PIP[1] + 0.56, PIP[2] - 0.2]} rotation={[0, 0.25, 0]} scale={[0.1 * k, 0.08 * k, 0.03]}>
        <sphereGeometry args={[1, 16, 10]} />
      </mesh>,
    );
  }

  /* ---------- the cup ---------- */
  const CUP0: V3 = [-0.02, 0.88, 0.32];
  const CUP1: V3 = [-0.78, 0.88, 0.22];
  if (s < KNOCK || saved) {
    const mv = saved ? smooth(win(s, SAVE_AT - 0.1, SAVE_AT + 0.35)) : 0;
    const p = lerpV(CUP0, CUP1, mv);
    props.push(<Cup key="cup" at={[p[0], p[1] + 0.08 * Math.sin(Math.PI * mv), p[2]]} tip={0} />);
  } else {
    const k2 = clamp01((s - KNOCK) / 0.6);
    if (k2 < 1) props.push(<Cup key="cup" at={[CUP0[0] + 0.15 * k2, k2 < 0.45 ? CUP0[1] : CUP0[1] * (1 - ((k2 - 0.45) / 0.55) ** 2) + 0.02, CUP0[2] + 0.75 * k2]} tip={-k2 * 2.5} />);
    else props.push(<Shards key="shards" at={[CUP0[0] + 0.15, 0, 1.15]} />);
  }

  /* ---------- Lemon ---------- */
  let door = 0;
  if (s >= LEMON_IN - 0.6) {
    door = 0;
    let at: V3 = LEMON_POS;
    let lspin = 1.82;
    let lpose: ActorDef["pose"] = { lookX: 0 };
    let walking = false;
    let llift = 0;
    if (s < BOO - 0.25) {
      const k = smooth(win(s, LEMON_IN, BOO - 0.4));
      at = lerpV(LEMON_DOOR, LEMON_POS, k);
      lspin = lerp(Math.PI / 2, 1.82, k);
      walking = k > 0 && k < 1;
      lpose = { armsUp: 0.4, mouth: 0.25, lookX: 0.2, blink: 0.25, pedal: walking ? 0.55 : 0 };
    } else if (s < 21.2) {
      if (planned) {
        const jump = bump(s, BOO + 0.05, BOO + 1.0, 0.05, 0.4);
        llift = 0.28 * jump;
        lpose = { spread: smooth(win(s, BOO, BOO + 0.1)) * (1 - 0.6 * smooth(win(s, 18.3, 18.8))), mouth: 0.3 + 0.6 * jump + 0.4 * talk(s, 18.6, 19.9), squash: 1 + 0.05 * jump, lookX: -0.1 };
        at = [LEMON_POS[0] - 0.12 * smooth(win(s, BOO, BOO + 0.4)), TOP, LEMON_POS[2] + 0.06 * smooth(win(s, BOO, BOO + 0.4))];
        lspin = lerp(1.82, 1.2, smooth(win(s, 18.4, 18.9)));
      } else {
        lpose = { armsUp: bump(s, BOO - 0.2, BOO + 1.0, 0.1, 0.3), mouth: 0.3 + 0.6 * bump(s, BOO - 0.1, BOO + 0.8, 0.05, 0.2) };
      }
    } else if (s < POV_AT) {
      const poke = bump(s, POKE - 0.35, POKE + 0.5, 0.25, 0.3);
      const laugh = bump(s, DANCE, 29.6, 0.2, 0.4);
      at = [lerp(LEMON_POS[0] - 0.05, -0.66, poke), TOP, lerp(LEMON_POS[2] + 0.04, 0.5, poke)];
      lspin = lerp(1.2, 1.85, poke);
      lpose = {
        mouth: 0.2 + 0.45 * talk(s, 21.4, 23.0) + 0.6 * laugh * Math.abs(Math.sin(s * 14)) + 0.4 * talk(s, 36.4, 37.6) + 0.45 * talk(s, 40.6, 41.9),
        armsUp: 0.6 * poke,
        squash: 1 + 0.05 * laugh * Math.sin(s * 14),
        cover: smooth(win(s, 36.3, 36.6)) * (1 - smooth(win(s, LOOK + 0.6, LOOK + 1.0))),
        lookX: s > 33.4 ? 0.3 : -0.1,
      };
      if (s > LOOK + 0.5) {
        lspin = lerp(1.2, 0.45, smooth(win(s, LOOK + 0.5, LOOK + 1.6)));
        lpose = { ...lpose, spread: 0.6 * talk(s, 40.6, 41.9), squash: 1.03 };
      }
    } else {
      const back = smooth(win(s, 52.4, 53.0));
      at = [LEMON_POS[0] - 0.05, TOP, LEMON_POS[2] + 0.04];
      lspin = lerp(0.45, Math.PI - 0.3, back);
      lpose = { mouth: 0.2 + 0.45 * talk(s, 48.4, 50.0) + 0.45 * talk(s, 52.6, 54.0), spread: 0.5 * talk(s, 48.4, 50.0), armsUp: 0.3 * talk(s, 52.6, 54.0) };
    }
    add({ who: "lemon", at, spin: lspin, pose: lpose, walking, lift: llift * ACT, scale: ACT });
  }
  return { actors, props, heads, door };
};

/* =========================== cameras =========================== */
export const SPLIT_END = 38.4; // split screen until Pip turns round
export const isSplit = (t: number) => t < SPLIT_END;
/** Reality: behind Pip. In split screen this is the bottom half (1080 x 960). */
export const camAt = (t: number): Cam => {
  if (t < 3.2) return push(t, 0, 3.2, cam([0.3, 1.55, 2.5], [-0.42, 1.25, 0.3], 40), cam([0.25, 1.52, 2.3], [-0.42, 1.25, 0.3], 40));
  if (t < 12.8) {
    const drift = bump(t, PLANT_A - 0.35, PLANT_B + 0.35, 0.35, 0.35);
    return cam([lerp(0.25, 0.05, drift), 1.52, 2.3], [-0.42, 1.25, 0.3], 40);
  }
  if (t < 21.2) return push(t, 12.8, 21.2, cam([0.3, 1.58, 2.7], [-0.5, 1.2, 0.45], 42), cam([0.25, 1.55, 2.5], [-0.5, 1.2, 0.45], 42));
  if (t < 33.2) return push(t, 21.2, 33.2, cam([0.3, 1.55, 2.6], [-0.5, 1.22, 0.4], 42), cam([0.25, 1.52, 2.35], [-0.5, 1.24, 0.35], 42));
  if (t < LOOK) return push(t, 33.2, LOOK, cam([0.25, 1.52, 2.3], [-0.45, 1.26, 0.3], 40), cam([0.15, 1.5, 1.95], [-0.42, 1.3, 0.3], 38));
  if (t < POV_AT) return push(t, LOOK, POV_AT, cam([0.2, 1.45, 2.8], [-0.62, 1.28, 0.45], 42), cam([0.15, 1.42, 2.6], [-0.62, 1.3, 0.45], 40));
  if (t < BACK_AT) return push(t, POV_AT, BACK_AT, cam([-0.62, 1.78, 0.06], [0.3, 1.3, 2.6], 52), cam([-0.62, 1.76, 0.06], [0.35, 1.34, 2.6], 46));
  return push(t, BACK_AT, 56, cam([0.2, 1.5, 3.0], [-0.62, 1.28, 0.4], 42), cam([0.15, 1.48, 2.8], [-0.62, 1.3, 0.4], 42));
};
/** The mirror's view (top half): from behind the glass, looking out at the room 5 s ahead. Shown flipped. */
export const mcamAt = (t: number): Cam => {
  if (t < 12.8) return push(t, 0, 12.8, cam([-0.3, 1.45, -1.7], [-0.4, 1.25, 0.6], 40), cam([-0.3, 1.42, -1.45], [-0.4, 1.25, 0.6], 40));
  if (t < 33.2) return push(t, 12.8, 33.2, cam([-0.55, 1.45, -1.9], [-0.6, 1.22, 0.7], 44), cam([-0.55, 1.42, -1.7], [-0.6, 1.22, 0.7], 44));
  return push(t, 33.2, SPLIT_END, cam([-0.25, 1.42, -1.5], [-0.3, 1.3, 0.6], 40), cam([-0.3, 1.4, -1.0], [-0.33, 1.33, 0.6], 36));
};
/** Where the physical camera (the rig) is: with the lens, except while we look out of the mirror. */
export const rigAt = (t: number): Cam => (t >= POV_AT && t < BACK_AT ? camAt(POV_AT - 0.01) : camAt(t));

/* =========================== scene =========================== */
const Lights: React.FC = () => (
  <>
    <pointLight position={[0, 2.45, 1.6]} intensity={5} distance={7} decay={1.4} color="#fff0dc" />
    <pointLight position={[0, MY1 + 0.1, 0.3]} intensity={2.2} distance={3} decay={1.5} color="#fff4e4" />
    <pointLight position={[-0.2, 1.75, 0.15]} intensity={3.2} distance={2.2} decay={1.3} color="#fff6ea" />
  </>
);
const Contents: React.FC<{ w: World; t: number; rig: Cam | null }> = ({ w, t, rig }) => (
  <>
    <Room door={w.door} />
    {w.actors.map((a, i) => (
      <Actor key={a.who + i} t={t} a={a} />
    ))}
    {w.props}
    {rig && <CameraRig3D at={rig.pos} look={rig.look} t={t} />}
  </>
);

export const mirrorDark = (t: number) => smooth(win(t, DARK_AT - 2.2, DARK_AT));
const rigInMirror = (t: number) => (t >= PLANT_A && t < PLANT_B) || t >= 33.2;
export const MirrorScene: React.FC<{ t: number; view: "real" | "mirror" }> = ({ t, view }) => {
  const future = worldAt(t + AHEAD, t);
  const rig = rigAt(t);
  if (view === "mirror") {
    const c = mcamAt(t);
    return (
      <>
        <CameraRig c={c} />
        <Exposure value={0.95} />
        <hemisphereLight args={["#fff8ee", "#6f7f86", 0.6]} />
        <directionalLight position={[0.6, 3.0, -1.5]} intensity={1.6} color="#fff3e2" />
        <Lights />
        <Contents w={future} t={t + AHEAD} rig={rigInMirror(t) ? rig : null} />
      </>
    );
  }
  const c = camAt(t);
  const real = worldAt(t, t);
  const dark = mirrorDark(t);
  return (
    <>
      <CameraRig c={c} />
      <Exposure value={0.95} />
      <hemisphereLight args={["#fff8ee", "#6f7f86", 0.55]} />
      <directionalLight position={[0.6, 3.5, 2.6]} intensity={1.1} color="#fff3e2" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-camera-left={-2.5} shadow-camera-right={2.5} shadow-camera-top={2.5} shadow-camera-bottom={-2.5} />
      <Lights />
      <Contents w={real} t={t} rig={rig} />
      <MirrorWall dark={dark} />
      {dark < 0.99 && (
        <group scale={[1, 1, -1]}>
          <Contents w={future} t={t + AHEAD} rig={rigInMirror(t) ? rig : null} />
          <Lights />
        </group>
      )}
    </>
  );
};
export { POV_AT, BACK_AT, LOOK };
