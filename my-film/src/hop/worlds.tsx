import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Pip, PipPose, defaultPose } from "./Pip";
import { Trick, jumpPose } from "./motion";
import {
  Airliner,
  Balloon,
  Cloud,
  Earth,
  Flag,
  Gnome,
  House,
  InstanceItem,
  Instanced,
  SkyDome,
  SpaceStation,
  Stars,
  Tree,
  boxGeo,
  coneGeo,
  cylGeo,
  icoGeo,
  Moon,
  Nebula,
  DustPuff,
  PhysicalSky,
  foliageGeo,
  rep as texRep,
  rockGeo,
  roofGeo,
} from "./props";
import { Flat, rng } from "./materials";
import { asphaltTex, cloudDeckTex, cloudSprite, facadeTex, fieldsTex, grassTex, pavingTex, regolithTex, roofTex, woodTex } from "./textures";
import { MOON_LAND_CUT, MOON_TOUCHDOWN, Segment, altitudeAt, climbProgress, easeInOut, easeOut, segmentAt } from "./timeline";

type V3 = [number, number, number];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const win = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));

/* ---------- Camera ---------- */
const CameraRig: React.FC<{ pos: V3; look: V3; fov?: number; near?: number; far?: number; roll?: number }> = ({
  pos,
  look,
  fov = 42,
  near = 0.1,
  far = 9000,
  roll = 0,
}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(...look);
    camera.fov = fov;
    camera.near = near;
    camera.far = far;
    camera.updateProjectionMatrix();
  });
  return null;
};

/* ---------- Shared lighting ---------- */
const DayLights: React.FC<{ target?: V3; shadowSize?: number; sun?: V3; intensity?: number }> = ({
  target = [0, 0, 0],
  shadowSize = 14,
  sun = [14, 11, 9],
  intensity = 3.2,
}) => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight("#ffeed6", intensity);
    l.castShadow = true;
    l.shadow.mapSize.set(4096, 4096);
    l.shadow.radius = 3;
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.02;
    return l;
  }, [intensity]);
  useLayoutEffect(() => {
    light.position.set(target[0] + sun[0], target[1] + sun[1], target[2] + sun[2]);
    light.target.position.set(...target);
    light.target.updateMatrixWorld();
    const c = light.shadow.camera;
    c.left = -shadowSize;
    c.right = shadowSize;
    c.top = shadowSize;
    c.bottom = -shadowSize;
    c.near = 0.5;
    c.far = 120;
    c.updateProjectionMatrix();
  });
  return (
    <>
      <hemisphereLight args={["#cfe8ff", "#6c7a4a", 0.35]} />
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
};

/* ---------- Shake used when the hop "boosts" ---------- */
const shake = (local: number, len: number, amt: number): V3 => {
  const k = win(local, len - 40, len) * amt;
  return [Math.sin(local * 2.1) * k, Math.cos(local * 2.7) * k, 0];
};

/* ---------- Pure camera functions (shared by the 3D worlds and the callout labels) ---------- */
type Cam = { pos: V3; look: V3; fov: number };
const camTown = (seg: Segment, local: number, frame: number): Cam => {
  const pipY = altitudeAt(frame);
  const sh = shake(local, seg.to - seg.from, 0.05);
  const p = climbProgress(seg, local);
  return { pos: [1.6 + sh[0], pipY + lerp(0.6, 2.4, p) + sh[1], lerp(4.6, 5.4, p)], look: [0, pipY - 0.15, 0], fov: 46 };
};
const camClouds = (seg: Segment, local: number): Cam => {
  const sh = shake(local, seg.to - seg.from, 0.06);
  return { pos: [1.6 + sh[0], 0.4 + sh[1], 4.6], look: [0, -0.2, -2], fov: 48 };
};
const camStrato = (seg: Segment, local: number): Cam => {
  const sh = shake(local, seg.to - seg.from, 0.06);
  return { pos: [1.4 + sh[0], 0.6 + sh[1], 4.8], look: [0, -0.4, -2], fov: 50 };
};
const camOrbit = (seg: Segment, local: number): Cam => {
  const sh = shake(local, seg.to - seg.from, 0.06);
  return { pos: [1.3 + sh[0], 0.5 + sh[1], 4.8], look: [0, -0.3, -2], fov: 50 };
};
const camGlobe = (seg: Segment, local: number): Cam => {
  const sh = shake(local, seg.to - seg.from, 0.06);
  return { pos: [0.9 + sh[0], 0.9 + sh[1], 3.8], look: [0, -0.6, -2], fov: 52 };
};
const camMoonSurface = (local: number): Cam => {
  const f = local - MOON_LAND_CUT;
  const tdown = MOON_TOUCHDOWN - MOON_LAND_CUT;
  const fall = clamp01(f / tdown);
  const yAir = (1 - fall * fall) * 7;
  const sinceLand = f - tdown;
  const pull = easeInOut(win(sinceLand, 120, 260));
  const shakeLand = sinceLand >= 0 && sinceLand < 10 ? (10 - sinceLand) * 0.012 : 0;
  return {
    pos: [lerp(1.0, 0.4, pull) + shakeLand * Math.sin(f * 3), lerp(1.0, 1.7, pull) + yAir * 0.55 + shakeLand, lerp(4.0, 6.6, pull)],
    look: [0, lerp(0.7, 1.9, pull) + yAir * 0.7, lerp(0, -4, pull)],
    fov: 44,
  };
};
const planePos = (local: number): V3 => [lerp(-24, 26, win(local, 15, 140)), -2.4, -34];
const balloonPos = (local: number): V3 => [-4.6, lerp(16, -18, win(local, 15, 120)), -12];
const issPos = (local: number): V3 => [lerp(60, -60, win(local, 10, 140)), 2.2, -26];
const COLUMN_TOP: V3 = [13, 50, -66];
const GLOBE_MOON: V3 = [34, 30, -260];
const SURFACE_EARTH: V3 = [-9, 11, -60];

export type WorldProps = { seg: Segment; local: number; frame: number };

const hop = (seg: Segment, local: number, trick: Trick, seed: number) =>
  jumpPose(local, seg.climbStart, seg.climbEnd, seg.to - seg.from, trick, seed);

/* =========================================================
   1. Garden: 0 -> 0.5 m
   ========================================================= */
export const GardenWorld: React.FC<WorldProps> = ({ seg, local, frame }) => {
  const h = altitudeAt(frame);
  const PIP_SCALE = 0.6;
  const footOffset = 0.564;

  let pose: PipPose;
  let lead = 0;
  if (local < 45) {
    const waveIn = win(local, 6, 14) * (1 - win(local, 34, 42));
    pose = {
      ...defaultPose,
      squash: 1 + Math.sin(local * 0.3) * 0.035,
      flutter: 0.15,
      phase: local,
      armsUp: 0.08 + Math.sin(local * 0.15) * 0.06,
      wave: waveIn,
      wavePhase: local * 0.55,
      mouth: 0.35 + waveIn * 0.4,
      blink: local > 28 && local < 32 ? 1 : 0,
      lookX: lerp(-0.5, 0.1, win(local, 0, 10)),
      lookY: 0.05,
      tilt: Math.sin(local * 0.12) * 0.04,
    };
  } else if (local < seg.climbStart) {
    // anticipation: a deep crouch with a little wobble, eyes on the sky
    const c = easeOut(win(local, 45, 58));
    const wob = Math.sin(local * 1.6) * 0.02 * c;
    pose = { ...defaultPose, squash: lerp(1, 0.68, c) + wob, armsUp: 0, mouth: lerp(0.3, 0.05, c), lookY: lerp(0, 0.95, c), tuck: 0, flutter: 0.2, phase: local };
  } else {
    const jp = hop(seg, local, "none", 0);
    pose = jp.pose;
    lead = jp.lead * (h > 0.05 ? 1 : 0);
  }
  // feet stay planted when squashed (squash scales around the body centre)
  const onGround = local < seg.climbStart;
  const pipY = (onGround ? footOffset * pose.squash : footOffset) + h + lead;
  const intro = easeInOut(win(local, 0, 70));
  const sh = shake(local, seg.to - seg.from, 0.03);

  const fence = useMemo(() => {
    const items: InstanceItem[] = [];
    for (let x = -10; x <= 10; x += 0.38) items.push({ p: [x, 0, -2.6], s: [0.2, 1.0, 0.06], c: "#fbfaf4" });
    items.push({ p: [0, 0.3, -2.64], s: [20.5, 0.1, 0.04], c: "#f0ede4" });
    items.push({ p: [0, 0.75, -2.64], s: [20.5, 0.1, 0.04], c: "#f0ede4" });
    return items;
  }, []);
  const flowers = useMemo(() => {
    const r = rng(3);
    const cols = ["#ff5d6c", "#ffd23f", "#b884ff", "#ff9ad5", "#ffffff"];
    return Array.from({ length: 70 }).map(() => ({
      p: [r() * 18 - 9, 0.12, -2.2 + r() * 0.5] as V3,
      s: [0.12, 0.12, 0.12] as V3,
      c: cols[Math.floor(r() * cols.length)],
    }));
  }, []);
  const grassTufts = useMemo(() => {
    const r = rng(9);
    const cols = ["#4e7f33", "#5d8f3c", "#6a9a44", "#7aa04a", "#567f36"];
    return Array.from({ length: 5000 }).map(() => {
      const x = r() * 16 - 8;
      const z = r() * 9 - 2.4;
      const tall = 0.06 + r() * 0.1;
      return { p: [x, 0, z] as V3, s: [0.012, tall, 0.012] as V3, r: r() * 3, c: cols[Math.floor(r() * cols.length)] };
    });
  }, []);

  return (
    <>
<PhysicalSky sun={[14, 11, 9]} />
      <fogExp2 attach="fog" args={["#c9dcea", 0.006]} />
      <DayLights target={[0, 0, -2]} shadowSize={14} />
      <CameraRig
        pos={[lerp(1.8, 0.7, intro) + sh[0], 1.15 + h * 0.7 + sh[1], lerp(6.0, 4.5, intro)]}
        look={[0, 0.55 + h * 0.85, 0]}
        fov={40}
      />
      {/* ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <Flat color="#ffffff" map={texRep(grassTex(), 90, 90)} roughness={0.95} />
      </mesh>
      <Instanced geometry={coneGeo} items={grassTufts} receiveShadow />
      {/* stepping stones */}
      {[0.4, 1.3, 2.2, 3.1].map((z, i) => (
        <mesh key={z} position={[i % 2 ? 0.25 : -0.2, 0.0, z]} scale={[0.35, 0.03, 0.28]} geometry={rockGeo} receiveShadow castShadow>
          <Flat color="#8a8479" roughness={0.9} />
        </mesh>
      ))}
      <Instanced geometry={boxGeo} items={fence} castShadow receiveShadow map={woodTex()} roughness={0.8} />
      <Instanced geometry={icoGeo} items={flowers} />
      <House position={[0, 0, -9]} w={10} h={6} d={6} roof="#9a5a48" door="#244f8f" />
      <House position={[-12, 0, -11]} w={8} h={5.5} d={6} wall="#7fd8c8" brick={false} roof="#5b5f8a" door="#ffd23f" />
      <House position={[12, 0, -11]} w={8} h={5.5} d={6} wall="#ffd166" brick={false} roof="#c4553f" door="#2f6fdb" />
      <Tree position={[-4.2, 0, -4.5]} s={1.2} />
      <Tree position={[4.8, 0, -5.5]} s={1.4} color="#4f9e40" />
      <Tree position={[-18, 0, -20]} s={2} />
      <Tree position={[20, 0, -24]} s={2.2} color="#4f9e40" />
      <Gnome position={[-1.15, 0, -0.5]} rotation={0.4} />
      {/* flower pot */}
      <group position={[1.4, 0, -0.8]}>
        <mesh geometry={cylGeo} scale={[0.22, 0.32, 0.22]} castShadow>
          <Flat color="#b85a3a" roughness={0.9} />
        </mesh>
        <mesh geometry={foliageGeo} position={[0, 0.48, 0]} scale={0.26} castShadow>
          <Flat color="#3f7f34" />
        </mesh>
      </group>
      <Cloud position={[-60, 70, -260]} s={14} seed={1} />
      <Cloud position={[70, 85, -300]} s={16} seed={2} />
      {/* take-off dust */}
      <DustPuff k={(local - seg.climbStart) / 26} count={12} spread={0.9} size={0.32} lift={0.25} color="#d9cdb2" opacity={0.65} seed={5} />
      {/* Pip's shadow helper: blob on the ground so the hop reads */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} scale={lerp(0.36, 0.22, clamp01(h / 0.5))}>
        <circleGeometry args={[1, 24]} />
        <meshBasicMaterial color="#1e2a14" transparent opacity={lerp(0.25, 0.1, clamp01(h / 0.5))} depthWrite={false} />
      </mesh>
      <Pip pose={pose} position={[0, pipY, 0]} scale={PIP_SCALE} />
    </>
  );
};

/* =========================================================
   2. Rooftops: 0.5 -> 5 m
   ========================================================= */
export const RooftopWorld: React.FC<WorldProps> = ({ seg, local, frame }) => {
  const h = altitudeAt(frame);
  const pipY = 0.56 + h;
  const { pose, lead } = hop(seg, local, "frontflip", 1);
  const sh = shake(local, seg.to - seg.from, 0.04);
  const walls = ["#ff9a8a", "#8fe3cf", "#ffffff", "#ffd166", "#7cc6ff", "#c3a6ff", "#ffffff", "#ffb4d0"];
  const doors = ["#2f6fdb", "#e8283c", "#1fa37a", "#ffcc00"];
  return (
    <>
<PhysicalSky sun={[14, 11, 9]} />
      <fogExp2 attach="fog" args={["#c9dcea", 0.005]} />
      <DayLights target={[0, h, -3]} shadowSize={16} />
      <CameraRig pos={[1.4 + sh[0], pipY + 0.35 + sh[1], 4.4]} look={[0, pipY + 0.1, -1]} fov={44} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <Flat color="#ffffff" map={texRep(grassTex(), 90, 90)} roughness={0.95} />
      </mesh>
      {/* pavement, kerb + road with markings */}
      <mesh position={[0, 0.02, -1]} scale={[60, 0.04, 4]} receiveShadow>
        <boxGeometry />
        <Flat color="#ffffff" map={texRep(pavingTex(), 40, 2.6)} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.03, 1.02]} scale={[60, 0.08, 0.15]} receiveShadow>
        <boxGeometry />
        <Flat color="#bdb8ae" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.01, 4]} scale={[60, 0.02, 6]} receiveShadow>
        <boxGeometry />
        <Flat color="#ffffff" map={texRep(asphaltTex(), 30, 3)} roughness={0.95} />
      </mesh>
      {Array.from({ length: 20 }).map((_, i) => (
        <mesh key={i} position={[(i - 10) * 3, 0.025, 4]} scale={[1.6, 0.01, 0.12]}>
          <boxGeometry />
          <Flat color="#e9e6dc" roughness={0.7} />
        </mesh>
      ))}
      {Array.from({ length: 12 }).map((_, i) => (
        <House
          key={i}
          position={[(i - 6) * 5.1 + 2.5, 0, -6]}
          w={5}
          h={4}
          d={5}
          wall={walls[i % walls.length]}
          brick={i % 3 === 0}
          roof={i % 3 === 0 ? "#6d6066" : "#8a5a4a"}
          door={doors[i % doors.length]}
        />
      ))}
      {/* lamp posts */}
      {[-6, 6].map((x) => (
        <group key={x} position={[x, 0, 0.6]}>
          <mesh geometry={cylGeo} scale={[0.08, 4.2, 0.08]} castShadow>
            <Flat color="#2d2f36" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, 4.25, 0]} scale={[0.25, 0.18, 0.25]}>
            <boxGeometry />
            <Flat color="#fff3b0" emissive="#fff3b0" emissiveIntensity={0.6} />
          </mesh>
        </group>
      ))}
      {/* parked car */}
      <group position={[-3.5, 0, 3]}>
        <mesh position={[0, 0.62, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.42, 1, 0.82]} castShadow>
          <capsuleGeometry args={[1, 2.2, 12, 24]} />
          <meshPhysicalMaterial color="#b3192b" roughness={0.3} clearcoat={1} clearcoatRoughness={0.05} />
        </mesh>
        <mesh position={[-0.2, 1.05, 0]} scale={[1.1, 0.42, 0.72]} castShadow>
          <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial color="#1a222c" roughness={0.05} clearcoat={1} />
        </mesh>
        {[-1.2, 1.2].map((x) =>
          [-0.78, 0.78].map((z) => (
            <mesh key={`${x}${z}`} position={[x, 0.34, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.34, 0.34, 0.22, 24]} />
              <Flat color="#1c1c1f" roughness={0.8} />
            </mesh>
          )),
        )}
      </group>
      <Tree position={[9, 0, -1]} s={1.5} />
      <Tree position={[-10, 0, -1]} s={1.3} color="#4f9e40" />
      <Cloud position={[-30, 40, -160]} s={6} seed={5} />
      <Cloud position={[35, 52, -200]} s={7} seed={6} />
      <Pip pose={pose} position={[0, pipY + lead, 0]} scale={0.6} />
    </>
  );
};

/* ---------- Town ground used by worlds 3 and 4 ---------- */
const TownGround: React.FC<{ extent: number; fields: boolean }> = ({ extent, fields }) => {
  const data = useMemo(() => {
    const r = rng(11);
    const houses: InstanceItem[] = [];
    const roofs: InstanceItem[] = [];
    const trees: InstanceItem[] = [];
    const trunks: InstanceItem[] = [];
        const walls = ["#ff9a8a", "#8fe3cf", "#ffd166", "#f4efe6", "#7cc6ff", "#c3a6ff", "#ffb4d0", "#e07a5f"];
    const block = 26;
    const n = Math.ceil(extent / block);
    for (let bx = -n; bx <= n; bx++) {
      for (let bz = -n; bz <= n; bz++) {
        const cx = bx * block;
        const cz = bz * block;
        const dist = Math.hypot(cx, cz);
        if (dist > extent) continue;
        const density = dist < extent * 0.55 ? 1 : 0.35;
        for (let i = 0; i < 4; i++) {
          for (let side = -1; side <= 1; side += 2) {
            if (r() > density) continue;
            const w = 5 + r() * 2;
            const hh = 4 + r() * 3;
            const x = cx - 8 + i * 6;
            const z = cz + side * 5.5;
            const rot = side > 0 ? Math.PI : 0;
            houses.push({ p: [x, 0, z], s: [w, hh, 6], r: rot, c: walls[Math.floor(r() * walls.length)] });
            roofs.push({ p: [x, hh, z], s: [w * 1.08, 2.6, 6.6], r: rot, c: r() > 0.5 ? "#6a5e64" : "#9a5b48" });
          }
        }
        for (let k = 0; k < 3; k++) {
          const tx = cx + (r() - 0.5) * 20;
          const tz = cz + (r() > 0.5 ? 12 : -12) + (r() - 0.5) * 2;
          const s = 1.2 + r() * 1.5;
          trunks.push({ p: [tx, 0, tz], s: [0.3 * s, 1.8 * s, 0.3 * s], c: "#5b4030" });
          trees.push({ p: [tx, 2.6 * s, tz], s: [1.5 * s, 1.35 * s, 1.5 * s], r: r() * 6, c: r() > 0.5 ? "#4f7f36" : "#5e8a3c" });
        }
      }
    }
    return { houses, roofs, trees, trunks };
  }, [extent, fields]);

  const roads = useMemo(() => {
    const items: InstanceItem[] = [];
    const block = 26;
    const n = Math.ceil(extent / block);
    for (let i = -n; i <= n; i++) {
      items.push({ p: [0, 0.03, i * block], s: [extent * 2, 0.04, 4], c: "#8a8a8e" });
      items.push({ p: [i * block + 13, 0.035, 0], s: [4, 0.04, extent * 2], c: "#8a8a8e" });
    }
    return items;
  }, [extent]);

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[extent * 2.6, extent * 2.6]} />
        <Flat color="#ffffff" map={texRep(grassTex(), extent / 6, extent / 6)} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[14000, 14000]} />
        <Flat color="#ffffff" map={texRep(fieldsTex(), fields ? 14 : 30, fields ? 14 : 30)} roughness={0.95} />
      </mesh>
      <Instanced geometry={boxGeo} items={roads} receiveShadow map={texRep(asphaltTex(), 8, 1)} roughness={0.95} />
      <Instanced geometry={boxGeo} items={data.houses} castShadow receiveShadow map={facadeTex()} roughness={0.9} />
      <Instanced geometry={roofGeo} items={data.roofs} castShadow receiveShadow map={texRep(roofTex(), 2, 2)} roughness={0.8} />
      <Instanced geometry={cylGeo} items={data.trunks} />
      <Instanced geometry={foliageGeo} items={data.trees} castShadow receiveShadow roughness={0.9} />
      {/* church tower */}
      <group position={[-18, 0, -50]}>
        <mesh geometry={boxGeo} scale={[8, 26, 8]} castShadow receiveShadow>
          <Flat color="#d8cfbc" roughness={0.95} />
        </mesh>
        <mesh geometry={coneGeo} position={[0, 26, 0]} scale={[6, 16, 6]} castShadow>
          <Flat color="#5d6166" roughness={0.6} metalness={0.3} />
        </mesh>
        <mesh position={[0, 20, 4.05]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[2, 2, 0.1, 20]} />
          <Flat color="#ffffff" />
        </mesh>
      </group>
      {/* column with a statue on top */}
      <group position={[13, 0, -66]}>
        <mesh geometry={boxGeo} scale={[8, 4, 8]}>
          <Flat color="#cfc7b6" />
        </mesh>
        <mesh geometry={cylGeo} position={[0, 4, 0]} scale={[1.6, 44, 1.6]} castShadow>
          <Flat color="#e2dccd" />
        </mesh>
        <mesh geometry={boxGeo} position={[0, 48, 0]} scale={[3.4, 1.2, 3.4]}>
          <Flat color="#cfc7b6" />
        </mesh>
        <mesh geometry={cylGeo} position={[0, 49.2, 0]} scale={[0.8, 3, 0.8]}>
          <Flat color="#6f7a86" />
        </mesh>
      </group>
      {/* river */}
      <mesh position={[0, 0.06, extent * 0.25 - 220]} rotation={[0, 0.3, 0]} scale={[extent * 6, 0.05, 22]}>
        <boxGeometry />
        <meshPhysicalMaterial color="#3f6f86" roughness={0.08} metalness={0.1} clearcoat={1} />
      </mesh>
    </>
  );
};

/* =========================================================
   3. Town: 5 -> 50 m
   ========================================================= */
export const TownWorld: React.FC<WorldProps> = ({ seg, local, frame }) => {
  const h = altitudeAt(frame);
  const pipY = h;
  const { pose, lead } = hop(seg, local, "spin", 2);
  const cam = camTown(seg, local, frame);
  return (
    <>
      <PhysicalSky sun={[14, 11, 9]} />
      <fogExp2 attach="fog" args={["#c9dcea", 0.0022]} />
      <DayLights target={[0, 0, -10]} shadowSize={70} sun={[56, 44, 36]} />
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} far={9000} />
      <TownGround extent={260} fields={false} />
      <Cloud position={[-60, 120, -400]} s={14} seed={8} />
      <Cloud position={[90, 150, -520]} s={16} seed={9} />
      <Pip pose={pose} position={[0, pipY + lead, 0]} scale={0.6} />
    </>
  );
};

/* =========================================================
   4. High: 50 -> 500 m
   ========================================================= */
export const HighWorld: React.FC<WorldProps> = ({ seg, local, frame }) => {
  const h = altitudeAt(frame);
  const pipY = h;
  const { pose, lead } = hop(seg, local, "roll", 3);
  const sh = shake(local, seg.to - seg.from, 0.05);
  const p = climbProgress(seg, local);
  const clouds = useMemo(() => {
    const r = rng(33);
    return Array.from({ length: 14 }).map((_, i) => ({
      p: [(r() - 0.5) * 300, 380 + r() * 160, -40 - r() * 300] as V3,
      s: 8 + r() * 10,
      seed: i + 40,
    }));
  }, []);
  return (
    <>
      <PhysicalSky sun={[14, 11, 9]} />
      <fogExp2 attach="fog" args={["#c4d8e8", 0.00045]} />
      <DayLights target={[0, 0, -10]} shadowSize={140} sun={[112, 88, 72]} intensity={3.0} />
      <CameraRig
        pos={[1.8 + sh[0], pipY + lerp(2.4, 3.0, p) + sh[1], 5.6]}
        look={[0, pipY - 0.15, 0]}
        fov={48}
        near={0.2}
        far={9000}
      />
      <TownGround extent={420} fields />
      {clouds.map((c, i) => (
        <Cloud key={i} position={c.p} s={c.s} seed={c.seed} />
      ))}
      <Pip pose={pose} position={[0, pipY + lead, 0]} scale={0.6} />
    </>
  );
};

/* =========================================================
   5. Clouds: 500 m -> 5 km
   ========================================================= */
export const CloudWorld: React.FC<WorldProps> = ({ seg, local }) => {
  const p = climbProgress(seg, local);
  const { pose, lead } = hop(seg, local, "backflip", 4);
  const planeT = win(local, 20, 130);
  if (local > 40 && local < 110) {
    pose.lookX = lerp(-0.8, 0.8, planeT);
    pose.lookY = 0.1;
  }
  const sea = useMemo(() => {
    const r = rng(50);
    const items: InstanceItem[] = [];
    for (let i = 0; i < 260; i++) {
      const z = -r() * 600 + 40;
      const spread = 120 + Math.abs(z) * 1.2;
      const x = (r() - 0.5) * spread * 2;
      const s = 18 + r() * 30;
      items.push({ p: [x, 2 + r() * 6, z], s: [s * 1.5, s, 1], r: Math.floor(r() * 8), c: "" });
    }
    return items;
  }, []);
  const passing = useMemo(() => {
    const r = rng(51);
    return Array.from({ length: 8 }).map((_, i) => ({
      x: (r() > 0.5 ? 1 : -1) * (6 + r() * 14),
      z: -6 - r() * 10,
      off: r() * 160,
      s: 2 + r() * 2.5,
      seed: 60 + i,
    }));
  }, []);
  const seaY = lerp(-25, -70, easeOut(p));
  return (
    <>
      <PhysicalSky sun={[14, 7, 9]} turbidity={2} rayleigh={1.6} />
      <fogExp2 attach="fog" args={["#d4e4f2", 0.0016]} />
      <hemisphereLight args={["#dcefff", "#c8d8e8", 0.5]} />
      <directionalLight position={[40, 26, 30]} intensity={3} color="#ffecd0" />
      <CameraRig {...camClouds(seg, local)} far={9000} />
      <group position={[0, seaY, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6000, 6000]} />
          <meshStandardMaterial map={texRep(cloudDeckTex(), 30, 30)} roughness={1} />
        </mesh>
        {sea.map((c, i) => (
          <sprite key={i} position={c.p} scale={c.s}>
            <spriteMaterial map={cloudSprite(c.r ?? 0)} transparent depthWrite={false} fog />
          </sprite>
        ))}
      </group>
      {passing.map((c, i) => {
        const y = 40 - ((local * 1.6 + c.off) % 160);
        return <Cloud key={i} position={[c.x, y, c.z]} s={c.s * 0.6} seed={c.seed} opacity={0.85} />;
      })}
      <Airliner position={planePos(local)} s={1.1} rotation={0} />
      <Pip pose={pose} position={[0, lead, 0]} scale={0.6} />
    </>
  );
};

/* =========================================================
   6. Stratosphere: 5 km -> 50 km
   ========================================================= */
export const StratoWorld: React.FC<WorldProps> = ({ seg, local }) => {
  const p = easeOut(climbProgress(seg, local));
  const { pose, lead } = hop(seg, local, "spin", 5);
  const R = 600;
  const earthY = -R - lerp(30, 140, p);
  const top = new THREE.Color("#1d5fd0").lerp(new THREE.Color("#02030b"), p).getStyle();
  const bottom = new THREE.Color("#a6d6ff").lerp(new THREE.Color("#2f5fb0"), p).getStyle();
  const bt = win(local, 15, 120);
  if (local > 30 && local < 100) pose.lookX = lerp(0.6, -0.6, bt);
  return (
    <>
      <SkyDome top={top} bottom={bottom} exponent={0.45} />
      <Stars opacity={p * 0.9} />
      <hemisphereLight args={["#cfe0ff", "#335577", 1.1]} />
      <directionalLight position={[50, 30, 40]} intensity={3} color="#fff4e0" />
      <CameraRig {...camStrato(seg, local)} far={6000} />
      <Earth position={[0, earthY, -250]} radius={R} rotation={local * 0.002} />
      <Balloon position={balloonPos(local)} s={0.8} />
      <Pip pose={pose} position={[0, lead, 0]} scale={0.6} />
    </>
  );
};

/* =========================================================
   7. Orbit: 50 km -> 500 km
   ========================================================= */
export const OrbitWorld: React.FC<WorldProps> = ({ seg, local }) => {
  const p = easeOut(climbProgress(seg, local));
  const { pose, lead } = hop(seg, local, "none", 6);
  const issT = win(local, 10, 140);
  const waveIn = win(local, 45, 55) * (1 - win(local, 115, 125));
  pose.armsUp = pose.armsUp * (1 - waveIn);
  pose.spread = (pose.spread ?? 0) * (1 - waveIn);
  pose.wave = waveIn;
  pose.wavePhase = local * 0.5;
  if (waveIn > 0) pose.lookX = lerp(0.8, -0.8, issT);
  const R = 400;
  return (
    <>
      <color attach="background" args={["#02030a"]} />
      <Nebula />
      <Stars count={2500} />
      <ambientLight intensity={0.35} />
      <hemisphereLight args={["#9fc4ff", "#0a1020", 0.6]} />
      <directionalLight position={[60, 25, 30]} intensity={3.4} color="#fff6e8" />
      {/* the Sun */}
      <mesh position={[900, 420, -1600]}>
        <sphereGeometry args={[40, 24, 16]} />
        <meshBasicMaterial color="#fff6dc" fog={false} />
      </mesh>
      <mesh position={[900, 420, -1600]}>
        <sphereGeometry args={[90, 24, 16]} />
        <meshBasicMaterial color="#ffe7a8" transparent opacity={0.18} fog={false} depthWrite={false} />
      </mesh>
      <CameraRig {...camOrbit(seg, local)} far={6000} />
      <Earth position={[0, -R - lerp(60, 160, p), -200]} radius={R} rotation={local * 0.003 + 1} />
      <SpaceStation position={issPos(local)} s={0.9} rotation={[0.25, 0.4, 0.1]} />
      <Pip pose={pose} position={[0, lead, 0]} scale={0.6} />
    </>
  );
};

/* =========================================================
   8. Globe: 500 km -> 5,000 km
   ========================================================= */
export const GlobeWorld: React.FC<WorldProps> = ({ seg, local }) => {
  const p = easeOut(climbProgress(seg, local));
  const { pose, lead } = hop(seg, local, "frontflip", 7);
  if (local > 40) {
    pose.lookY = -0.6;
    pose.lookX = -0.4;
  }
  return (
    <>
      <color attach="background" args={["#02030a"]} />
      <Nebula />
      <Stars count={2500} />
      <ambientLight intensity={0.3} />
      <directionalLight position={[30, 20, 20]} intensity={3.4} color="#fff6e8" />
      <CameraRig {...camGlobe(seg, local)} far={6000} />
      <Earth position={[0, lerp(-9, -6, p), lerp(-14, -70, p)]} radius={8} rotation={local * 0.01 + 2} />
      {/* the Moon, far away, top right: where Pip is going */}
      <Moon position={GLOBE_MOON} radius={lerp(3, 5, p)} rotation={local * 0.002} />
      <Pip pose={pose} position={[0, lead, 0]} scale={0.6} />
    </>
  );
};

/* =========================================================
   9. Moon: approach, landing, flag, wave
   ========================================================= */
const LAND_CUT = MOON_LAND_CUT;
const TOUCHDOWN = MOON_TOUCHDOWN;

const moonSurfaceGeo = (() => {
  const g = new THREE.PlaneGeometry(260, 260, 90, 90);
  g.rotateX(-Math.PI / 2);
  const pos = g.getAttribute("position");
  const craters = (() => {
    const r = rng(77);
    return Array.from({ length: 40 }).map(() => ({ x: (r() - 0.5) * 220, z: (r() - 0.5) * 220 - 40, rad: 3 + r() * 12 }));
  })();
  craters.push({ x: 6, z: -9, rad: 3.2 }, { x: -7, z: -14, rad: 4.5 });
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    let y = Math.sin(x * 0.05) * Math.cos(z * 0.04) * 1.2 + Math.sin(x * 0.17 + z * 0.11) * 0.25;
    for (const c of craters) {
      const d = Math.hypot(x - c.x, z - c.z) / c.rad;
      if (d < 1) y -= (1 - d * d) * c.rad * 0.22;
      else if (d < 1.35) y += (1 - (d - 1) / 0.35) * c.rad * 0.08;
    }
    // keep landing spot flat
    const dl = Math.hypot(x, z);
    if (dl < 6) y *= dl / 6;
    pos.setY(i, y);
  }
  g.computeVertexNormals();
  return g;
})();

export const MoonWorld: React.FC<WorldProps> = ({ local }) => {
  const rocks = useMemo(() => {
    const r = rng(90);
    const out: InstanceItem[] = [];
    while (out.length < 40) {
      const s = 0.2 + r() * 1.2;
      const x = (r() - 0.5) * 70;
      const z = -r() * 60 + 6;
      if (Math.hypot(x, z) < 7 + s * 2 || (z > -2 && Math.abs(x) < 8)) continue;
      out.push({ p: [x, s * 0.2, z], s: [s, s * 0.7, s], c: r() > 0.5 ? "#9d9aa6" : "#b6b3bf" });
    }
    return out;
  }, []);

  if (local < LAND_CUT) {
    // Approach
    const p = easeInOut(local / LAND_CUT);
    // superman dive toward the Moon
    const pose: PipPose = { ...defaultPose, armsUp: 1, tuck: 0.15, mouth: 0.9, lookY: -0.4, phase: local, flail: 0.25, pedal: 0.5, flutter: 1, squash: 1.1 + Math.sin(local * 0.3) * 0.02, pitch: -0.35 + Math.sin(local * 0.07) * 0.05, tilt: Math.sin(local * 0.05) * 0.12 };
    const sh = shake(local, LAND_CUT, 0.07);
    return (
      <>
        <color attach="background" args={["#02030a"]} />
      <Nebula />
        <Stars count={2500} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[40, 20, 30]} intensity={3.6} color="#fff6e8" />
        <CameraRig pos={[0.8 + sh[0], 1.2 + sh[1], 3.6]} look={[0, -0.8, -4]} fov={52} far={6000} />
        <Moon position={[0, lerp(-6, -46, p), lerp(-300, -60, p)]} radius={lerp(14, 40, p)} rotation={local * 0.004} />
        <Earth position={[-60, 40, -900]} radius={lerp(30, 20, p)} rotation={2} glow />
        <Pip pose={pose} position={[0, Math.sin(local * 0.08) * 0.08, 0]} scale={0.6} />
      </>
    );
  }

  // Surface
  const f = local - LAND_CUT;
  const tdown = TOUCHDOWN - LAND_CUT;
  const fall = clamp01(f / tdown);
  const yAir = (1 - fall * fall) * 7;
  const sinceLand = f - tdown;

  let pose: PipPose;
  if (f < tdown) {
    // legs reach for the ground, arms windmill
    pose = { ...defaultPose, armsUp: 0.9, tuck: 0, lookY: -0.8, mouth: 0.9, phase: local, flail: 0.8, pedal: 0.25, flutter: 1, squash: 1.08 };
  } else if (sinceLand < 8) {
    const k = sinceLand / 8;
    pose = { ...defaultPose, squash: lerp(0.55, 1.12, easeOut(k)), armsUp: lerp(0.7, 0.9, k), mouth: 1, lookY: 0.4, flutter: 0.5, phase: local };
  } else if (sinceLand < 40) {
    // low-gravity rebound: a slow, floaty little bounce
    const k = (sinceLand - 8) / 32;
    pose = { ...defaultPose, squash: 1 + 0.05 * Math.sin(k * Math.PI), armsUp: 0.9, spread: 0.6 * Math.sin(k * Math.PI), tuck: 0.4 * Math.sin(k * Math.PI), mouth: 1, lookY: 0.5, phase: local, flail: 0.3, flutter: 0.6 };
  } else if (sinceLand < 50) {
    const k = (sinceLand - 40) / 10;
    pose = { ...defaultPose, squash: lerp(0.78, 1.0, easeOut(k)), armsUp: lerp(0.4, 0.1, k), mouth: 0.8, lookY: 0.2, phase: local };
  } else if (sinceLand < 60) {
    pose = {
      ...defaultPose,
      squash: 1 + Math.sin(sinceLand * 0.3) * 0.02,
      lookX: Math.sin((sinceLand - 50) * 0.3) * 0.9,
      lookY: 0.2,
      mouth: 0.25,
      blink: sinceLand > 40 && sinceLand < 44 ? 1 : 0,
    };
  } else if (sinceLand < 115) {
    const k = win(sinceLand, 60, 85);
    pose = { ...defaultPose, armsUp: lerp(0, 0.75, k) * (1 - win(sinceLand, 100, 112)), lookX: 0.8, lookY: 0.4, mouth: 0.5, spin: lerp(0, 0.5, k) * (1 - win(sinceLand, 100, 115)) };
  } else {
    const waveIn = win(sinceLand, 118, 126);
    pose = {
      ...defaultPose,
      squash: 1 + Math.sin(sinceLand * 0.25) * 0.025,
      wave: waveIn,
      wavePhase: sinceLand * 0.55,
      mouth: 0.85,
      lookY: 0.05,
      blink: sinceLand > 200 && sinceLand < 204 ? 1 : 0,
    };
  }

  const flagRaise = easeOut(win(sinceLand, 78, 100));
  const bounce = sinceLand > 8 && sinceLand < 40 ? Math.sin(((sinceLand - 8) / 32) * Math.PI) * 0.45 : 0;
  const pipY = 0.564 * (yAir > 0.01 ? 1 : pose.squash) + yAir + bounce;

  return (
    <>
      <color attach="background" args={["#02030a"]} />
      <Nebula />
      <Stars count={2500} />
      <hemisphereLight args={["#b8c4ff", "#2a2733", 0.7]} />
      <DayLights target={[0, 0, -2]} shadowSize={12} sun={[-12, 10, 8]} intensity={3.4} />
      <CameraRig {...camMoonSurface(local)} far={6000} />
      <mesh geometry={moonSurfaceGeo} receiveShadow>
        <meshStandardMaterial color="#d2d0d6" map={texRep(regolithTex(), 40, 40)} bumpMap={texRep(regolithTex(), 40, 40)} bumpScale={2} roughness={1} />
      </mesh>
      <Instanced geometry={rockGeo} items={rocks} castShadow receiveShadow roughness={0.95} />
      {/* Earth hanging in the sky */}
      <Earth position={SURFACE_EARTH} radius={5} rotation={local * 0.004} />
      {/* landing dust */}
      <DustPuff k={sinceLand / 44} count={18} spread={2.2} size={0.9} lift={0.7} color="#d4d1dc" opacity={0.75} seed={9} />
      <DustPuff k={(sinceLand - 40) / 32} count={10} spread={1.2} size={0.55} lift={0.35} color="#d4d1dc" opacity={0.6} seed={13} />
      {/* footprint-ish shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} scale={lerp(0.1, 0.36, fall)}>
        <circleGeometry args={[1, 24]} />
        <meshBasicMaterial color="#1a1822" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      {sinceLand > 70 && <Flag position={[0.75, 0, -0.4]} raise={flagRaise} wave={local * 0.15} />}
      <Pip pose={pose} position={[0, pipY, 0]} scale={0.6} />
    </>
  );
};

export const WORLD_COMPONENTS = {
  garden: GardenWorld,
  rooftops: RooftopWorld,
  town: TownWorld,
  high: HighWorld,
  clouds: CloudWorld,
  stratosphere: StratoWorld,
  orbit: OrbitWorld,
  globe: GlobeWorld,
  moon: MoonWorld,
} as const;


/* ---------- Callout labels (thin line + caption pointing at real objects) ---------- */
export type Callout = { x: number; y: number; label: string; sub: string; opacity: number; key: string };

const project = (cam: Cam, p: V3, width: number, height: number) => {
  const c = new THREE.PerspectiveCamera(cam.fov, width / height, 0.1, 10000);
  c.position.set(...cam.pos);
  c.lookAt(...cam.look);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(c);
  if (v.z > 1) return null;
  return { x: (v.x * 0.5 + 0.5) * width, y: (1 - (v.y * 0.5 + 0.5)) * height };
};

export const getCallouts = (frame: number, width: number, height: number): Callout[] => {
  const seg = segmentAt(frame);
  const local = frame - seg.from;
  const fade = (a: number, b: number) => Math.min(win(local, a, a + 8), 1 - win(local, b - 8, b));
  const items: { cam: Cam; p: V3; label: string; sub: string; o: number }[] = [];
  if (seg.world === "town") items.push({ cam: camTown(seg, local, frame), p: COLUMN_TOP, label: "NELSON'S COLUMN", sub: "52 m tall", o: fade(20, 120) });
  if (seg.world === "clouds") {
    const pp = planePos(local);
    items.push({ cam: camClouds(seg, local), p: [pp[0] + 2, pp[1] + 1.2, pp[2]], label: "AIRLINER", sub: "climbing to 11 km", o: fade(45, 112) });
  }
  if (seg.world === "stratosphere") {
    const bp = balloonPos(local);
    items.push({ cam: camStrato(seg, local), p: [bp[0], bp[1] + 4.6, bp[2]], label: "WEATHER BALLOON", sub: "tops out near 35 km", o: fade(22, 85) });
  }
  if (seg.world === "orbit") {
    const ip = issPos(local);
    items.push({ cam: camOrbit(seg, local), p: [ip[0], ip[1] + 0.5, ip[2]], label: "SPACE STATION", sub: "orbits at 408 km", o: fade(30, 105) });
  }
  if (seg.world === "globe") items.push({ cam: camGlobe(seg, local), p: GLOBE_MOON, label: "THE MOON", sub: "384,400 km away", o: fade(30, 140) });
  if (seg.world === "moon" && local > MOON_LAND_CUT) {
    const since = local - MOON_TOUCHDOWN;
    items.push({ cam: camMoonSurface(local), p: SURFACE_EARTH, label: "HOME", sub: "everyone you know", o: Math.min(win(since, 175, 185), 1 - win(since, 300, 310)) });
  }
  const out: Callout[] = [];
  items.forEach((it, i) => {
    if (it.o <= 0) return;
    const sp = project(it.cam, it.p, width, height);
    if (!sp || sp.x < 60 || sp.x > width - 60 || sp.y < 80 || sp.y > height - 80) return;
    out.push({ ...sp, label: it.label, sub: it.sub, opacity: it.o, key: `${seg.world}-${i}` });
  });
  return out;
};

/* Tone-mapping exposure per world: the bright daytime sky needs less, deep space more. */
const EXPOSURE: Record<string, number> = { garden: 0.66, rooftops: 0.66, town: 0.66, high: 0.66, clouds: 0.62, stratosphere: 0.8, orbit: 1, globe: 1, moon: 1 };
export const Exposure: React.FC<{ world: string }> = ({ world }) => {
  const gl = useThree((st) => st.gl);
  useLayoutEffect(() => {
    gl.toneMappingExposure = EXPOSURE[world] ?? 1;
  }, [gl, world]);
  return null;
};
