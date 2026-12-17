import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { drawTex } from "../core/world";
import { V3, hash } from "../kit";
import { Actor, BODY_Y, S } from "../kit/actor";

/* Real-world metres -> scene units (the rim sits at 1.75 so fruit-sized players fit). */
export const K = 1.75 / 3.05;
export const COURT_W = 15 * K;
export const COURT_L = 28 * K;
export const HOOP_Z = -(14 - 1.575) * K; // the far rim centre
export const RIM_Y = 3.05 * K;
export const RIM_R = 0.225 * K;
export const BALL_R = 0.12 * K;
export const PIP_Z = HOOP_Z + 25 * K; // 25 m shot

/* ============================ the shot (simulated, real units) ============================ */
/** 2D flight with drag + backspin lift; returns [x, y, t] samples from release (x forward, metres) */
export const simulate = (v: number, deg: number, spinHz = 3, h0 = 2.6) => {
  const g = 9.81, m = 0.62, r = 0.12, A = Math.PI * r * r, rho = 1.2, Cd = 0.47;
  let x = 0, y = h0, t = 0;
  let vx = v * Math.cos((deg * Math.PI) / 180);
  let vy = v * Math.sin((deg * Math.PI) / 180);
  const w = 2 * Math.PI * spinHz;
  const dt = 1 / 600;
  const out: [number, number, number][] = [[x, y, t]];
  for (let i = 0; i < 6000; i++) {
    const sp = Math.hypot(vx, vy);
    const F = 0.5 * rho * Cd * A * sp * sp;
    const CL = Math.min(0.3, (r * w) / sp);
    const Lf = 0.5 * rho * CL * A * sp * sp;
    vx += (-(F / m) * (vx / sp) - (Lf / m) * (vy / sp)) * dt;
    vy += (-g - (F / m) * (vy / sp) + (Lf / m) * (vx / sp)) * dt;
    x += vx * dt;
    y += vy * dt;
    t += dt;
    if (i % 6 === 0) out.push([x, y, t]);
    if (vy < 0 && y < 3.05) break;
  }
  return out;
};
export const GOOD = simulate(19.0, 40);
export const SHORT = simulate(19.0, 45);
/* the setup: Pip 25 m from the far rim, a little off-centre so he isn't under his own basket */
export const H0 = 2.6; // release height, metres
const PX = 1.1;
export const PIP_AT: V3 = [PX, 0, HOOP_Z + Math.sqrt((25 * K) ** 2 - PX * PX)];
export const HOOP: V3 = [0, RIM_Y, HOOP_Z];
const dx = HOOP[0] - PIP_AT[0];
const dz = HOOP[2] - PIP_AT[2];
const dl = Math.hypot(dx, dz);
/** unit vector (x, z) from Pip towards the hoop, and the one 90 degrees to its left */
export const DIR = [dx / dl, dz / dl] as const;
export const PERP = [DIR[1], -DIR[0]] as const;
export const SPIN_TO_HOOP = Math.atan2(DIR[0], DIR[1]);
/** a point `f` metres-along / `s` across / `y` up, measured from Pip's spot (scene units) */
export const along = (f: number, s = 0, y = 0, from: V3 = PIP_AT): V3 => [from[0] + DIR[0] * f + PERP[0] * s, from[1] + y, from[2] + DIR[1] * f + PERP[1] * s];

/** ball position at time-fraction u of a simulated path; `release` is where the hands really let go:
 *  the difference fades out along the flight so the ball still ends in the rim */
export const shotPos = (path: [number, number, number][], u: number, release?: V3): V3 => {
  const T = path[path.length - 1][2] * Math.min(1, Math.max(0, u));
  let i = 0;
  while (i + 1 < path.length && path[i + 1][2] < T) i++;
  const a = path[i];
  const b = path[Math.min(i + 1, path.length - 1)];
  const k = b[2] > a[2] ? (T - a[2]) / (b[2] - a[2]) : 0;
  const x = a[0] + (b[0] - a[0]) * k;
  const y = a[1] + (b[1] - a[1]) * k;
  const p = along(x * K, 0, y * K);
  if (!release) return p;
  const n = along(0, 0, H0 * K);
  const f = 1 - x / path[path.length - 1][0];
  return [p[0] + (release[0] - n[0]) * f, p[1] + (release[1] - n[1]) * f, p[2] + (release[2] - n[2]) * f];
};

/* ============================ the court ============================ */
const courtTex = () => {
  const x = drawTex("hoopsCourt", 1024, 1912, (g) => {
    const W = 1024, H = 1912;
    const p = W / 15; // px per metre
    // maple planks along the length
    for (let i = 0; i < 64; i++) {
      const tone = 200 + Math.floor(hash(i * 3.3) * 30);
      g.fillStyle = `rgb(${tone + 25},${tone - 15},${tone - 85})`;
      g.fillRect((i * W) / 64, 0, W / 64 + 1, H);
      for (let j = 0; j < 9; j++) {
        g.fillStyle = `rgba(90,50,10,${0.05 + 0.06 * hash(i * 7 + j)})`;
        g.fillRect((i * W) / 64, hash(i * 13 + j * 5) * H, W / 64, 2);
      }
    }
    // paint: keys + centre circle
    g.fillStyle = "rgba(170,30,40,0.9)";
    const keyW = 4.9 * p, keyD = 5.8 * p;
    g.fillRect(W / 2 - keyW / 2, 0, keyW, keyD);
    g.fillRect(W / 2 - keyW / 2, H - keyD, keyW, keyD);
    g.beginPath();
    g.arc(W / 2, H / 2, 1.8 * p, 0, Math.PI * 2);
    g.fill();
    // lines
    g.strokeStyle = "#ffffff";
    g.lineWidth = 0.05 * p * 1.6;
    g.strokeRect(2, 2, W - 4, H - 4);
    g.beginPath();
    g.moveTo(0, H / 2);
    g.lineTo(W, H / 2);
    g.stroke();
    g.beginPath();
    g.arc(W / 2, H / 2, 1.8 * p, 0, Math.PI * 2);
    g.stroke();
    for (const end of [0, 1]) {
      const by = end ? H : 0;
      const dir = end ? -1 : 1;
      const hy = by + dir * 1.575 * p;
      g.strokeRect(W / 2 - keyW / 2, end ? H - keyD : 0, keyW, keyD);
      g.beginPath();
      g.arc(W / 2, by + dir * 5.8 * p, 1.8 * p, 0, Math.PI * 2);
      g.stroke();
      // three-point line: corners + arc
      const cx = 0.9 * p;
      const yCorner = Math.sqrt((6.75 * p) ** 2 - (W / 2 - cx) ** 2);
      g.beginPath();
      g.moveTo(cx, by);
      g.lineTo(cx, hy + dir * yCorner);
      g.stroke();
      g.beginPath();
      g.moveTo(W - cx, by);
      g.lineTo(W - cx, hy + dir * yCorner);
      g.stroke();
      const a0 = Math.atan2(dir * yCorner, cx - W / 2);
      const a1 = Math.atan2(dir * yCorner, W - cx - W / 2);
      g.beginPath();
      g.arc(W / 2, hy, 6.75 * p, end ? a1 : a0, end ? a0 : a1, end ? false : true);
      g.stroke();
    }
    // centre logo: infinity
    g.fillStyle = "rgba(255,255,255,0.92)";
    g.font = `bold ${2.2 * p}px Inter, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("∞", W / 2, H / 2);
  });
  x.anisotropy = 8;
  return x;
};
export const Court: React.FC = () => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: courtTex(), roughness: 0.32, metalness: 0.0, envMapIntensity: 0.9 }), []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} material={mat} receiveShadow>
        <planeGeometry args={[COURT_W, COURT_L]} />
      </mesh>
      {/* apron */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[COURT_W + 6, COURT_L + 6]} />
        <meshStandardMaterial color="#5a2d1a" roughness={0.5} />
      </mesh>
    </>
  );
};

/* ============================ the hoop ============================ */
const netTex = () => {
  const x = drawTex("hoopsNet", 256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(255,255,255,1)";
    g.lineWidth = 6;
    for (let i = -8; i < 16; i++) {
      g.beginPath();
      g.moveTo(i * 32, 0);
      g.lineTo(i * 32 + 256, 256);
      g.stroke();
      g.beginPath();
      g.moveTo(i * 32 + 256, 0);
      g.lineTo(i * 32, 256);
      g.stroke();
    }
  });
  x.wrapS = x.wrapT = THREE.RepeatWrapping;
  x.repeat.set(3, 1.4);
  return x;
};
const boardTex = () =>
  drawTex("hoopsBoard", 512, 300, (g) => {
    g.fillStyle = "rgba(235,245,255,0.35)";
    g.fillRect(0, 0, 512, 300);
    g.strokeStyle = "#ffffff";
    g.lineWidth = 14;
    g.strokeRect(7, 7, 498, 286);
    g.lineWidth = 10;
    g.strokeRect(256 - 84, 300 - 150, 168, 120);
  });
const netGeo = (flare: number) => {
  const g = new THREE.CylinderGeometry(RIM_R * (0.98 + 0.25 * flare), RIM_R * (0.62 + 0.5 * flare), 0.4 * K * (1 - 0.25 * flare), 24, 4, true);
  g.translate(0, (-0.4 * K * (1 - 0.25 * flare)) / 2, 0);
  return g;
};
/** a full basket: pole, backboard (red LED edge at 0.0), rim and a net that flares on a swish */
export const Hoop: React.FC<{ z: number; facing: 1 | -1; flare?: number; led?: number }> = ({ z, facing, flare = 0, led = 0 }) => {
  const net = useMemo(() => new THREE.MeshStandardMaterial({ map: netTex(), alphaTest: 0.4, side: THREE.DoubleSide, color: "#ffffff", roughness: 0.8 }), []);
  const geo = useMemo(() => netGeo(Math.round(flare * 8) / 8), [Math.round(flare * 8)]);
  const boardZ = z - facing * (1.575 - 1.2) * K; // board is 1.2 m in from the baseline
  return (
    <group>
      {/* stanchion behind the baseline */}
      <mesh position={[0, 1.2, z - facing * 2.6 * K]} castShadow>
        <boxGeometry args={[0.18, 2.4, 0.18]} />
        <meshStandardMaterial color="#1c1f26" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 2.25, (boardZ + z - facing * 2.6 * K) / 2]}>
        <boxGeometry args={[0.1, 0.1, Math.abs(boardZ - (z - facing * 2.6 * K))]} />
        <meshStandardMaterial color="#1c1f26" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.5, z - facing * 2.6 * K]}>
        <boxGeometry args={[0.6, 1.0, 0.6]} />
        <meshStandardMaterial color="#c0262f" roughness={0.6} />
      </mesh>
      {/* glass backboard */}
      <mesh position={[0, (2.9 + 0.525) * K, boardZ]}>
        <boxGeometry args={[1.8 * K, 1.05 * K, 0.02]} />
        <meshPhysicalMaterial map={boardTex()} transparent roughness={0.05} clearcoat={1} depthWrite={false} />
      </mesh>
      {led > 0 && (
        <mesh position={[0, (2.9 + 0.525) * K, boardZ + facing * 0.012]}>
          <planeGeometry args={[1.8 * K + 0.04, 1.05 * K + 0.04]} />
          <meshBasicMaterial color="#ff1a1a" transparent opacity={0.35 * led} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      )}
      {led > 0 && <pointLight position={[0, 2.0, boardZ + facing * 0.3]} color="#ff2020" intensity={3 * led} distance={3} />}
      {/* rim */}
      <mesh position={[0, RIM_Y, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[RIM_R, 0.01, 10, 40]} />
        <meshStandardMaterial color="#ff5a14" roughness={0.35} metalness={0.5} />
      </mesh>
      <mesh position={[0, RIM_Y, z - facing * (RIM_R + 0.05)]}>
        <boxGeometry args={[0.05, 0.02, 0.1]} />
        <meshStandardMaterial color="#ff5a14" roughness={0.35} metalness={0.5} />
      </mesh>
      <mesh position={[0, RIM_Y, z]} geometry={geo} material={net} />
    </group>
  );
};

/* ============================ the ball ============================ */
const ballTex = () =>
  drawTex("hoopsBall", 1024, 512, (g) => {
    g.fillStyle = "#e0681c";
    g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 26000; i++) {
      g.fillStyle = hash(i) > 0.5 ? "rgba(255,180,120,0.18)" : "rgba(90,30,0,0.16)";
      g.fillRect(hash(i * 1.3) * 1024, hash(i * 2.7) * 512, 2, 2);
    }
    g.strokeStyle = "#1a0d06";
    g.lineWidth = 9;
    // equator + one great circle (two meridians)
    g.beginPath();
    g.moveTo(0, 256);
    g.lineTo(1024, 256);
    g.stroke();
    for (const u of [0, 512]) {
      g.beginPath();
      g.moveTo(u + 2, 0);
      g.lineTo(u + 2, 512);
      g.stroke();
    }
    // the two curved panel lines
    for (const c of [256, 768]) {
      g.beginPath();
      for (let v = 0; v <= 512; v += 4) {
        const x = c + 150 * Math.sin((v / 512) * Math.PI);
        if (v === 0) g.moveTo(x, v);
        else g.lineTo(x, v);
      }
      g.stroke();
    }
  });
export const Ball: React.FC<{ position: V3; spin?: number; s?: number }> = ({ position, spin = 0, s = 1 }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: ballTex(), roughness: 0.75 }), []);
  return (
    <mesh position={position} rotation={[spin, 0.6, 0.3]} scale={BALL_R * s} material={mat} castShadow>
      <sphereGeometry args={[1, 40, 28]} />
    </mesh>
  );
};

/* ============================ the players ============================ */
const jerseyTex = (key: string, col: string, trim: string, num: string) =>
  drawTex(key, 1024, 256, (g) => {
    g.fillStyle = col;
    g.fillRect(0, 0, 1024, 256);
    g.fillStyle = trim;
    g.fillRect(0, 0, 1024, 14);
    g.font = "900 150px Inter, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = 10;
    g.strokeStyle = "#000";
    // number front (u = 0.25 faces +z on a three.js sphere) and back
    for (const u of [256, 768]) {
      g.strokeText(num, u, 118);
      g.fillText(num, u, 118);
    }
  });
const bandTex = (col: string) =>
  drawTex("headband" + col, 512, 64, (g) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 512, 64);
    g.fillStyle = col;
    g.fillRect(0, 26, 512, 12);
  });
// pieces of a shell around Pip's body sphere (Pip-local units, before the body's [0.5,0.46,0.48] scale)
const FRONT = Math.PI / 2; // phi of +z on a three.js sphere
const TANK_GEO = new THREE.SphereGeometry(1, 48, 12, FRONT + 1.25, Math.PI * 2 - 2.5, Math.PI * 0.5, Math.PI * 0.18);
const BAND_GEO = new THREE.SphereGeometry(1, 48, 12, 0, Math.PI * 2, Math.PI * 0.68, Math.PI * 0.16);
const SHORTS_GEO = new THREE.SphereGeometry(1, 48, 8, 0, Math.PI * 2, Math.PI * 0.84, Math.PI * 0.16);
// headband: a band that hugs the ellipsoid between y 0.28 and 0.38
const ry = (y: number) => Math.sqrt(1 - (y / 0.46) ** 2);
const HB_GEO = new THREE.CylinderGeometry(ry(0.385) * 1.045, ry(0.285) * 1.045, 0.1, 64, 1, true);
let glowTex: THREE.Texture | null = null;
const glow = () =>
  (glowTex ??= drawTex("hoopsGlow", 128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.25, "rgba(120,235,255,0.9)");
    r.addColorStop(1, "rgba(0,160,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  }));

export type BallerDef = { who: "pip" | "lemon"; at: V3; spin: number; scale: number; lift?: number; pose?: Record<string, number>; team: "home" | "away"; eyes?: number; t: number; frozenT?: number };
/** an Actor in kit: jersey, shorts, headband, and (if `eyes`) glowing genius eyes */
export const Baller: React.FC<{ b: BallerDef }> = ({ b }) => {
  const home = b.team === "home";
  const col = home ? "#15161b" : "#1d4ed8";
  const trim = home ? "#ffc93c" : "#ffffff";
  const mats = useMemo(
    () => ({
      band: new THREE.MeshStandardMaterial({ map: jerseyTex(home ? "jerseyHome2" : "jerseyAway", col, trim, home ? "∞" : "0"), roughness: 0.75, side: THREE.DoubleSide }),
      tank: new THREE.MeshStandardMaterial({ color: col, roughness: 0.75, side: THREE.DoubleSide }),
      shorts: new THREE.MeshStandardMaterial({ color: col, roughness: 0.75, side: THREE.DoubleSide }),
      hb: new THREE.MeshStandardMaterial({ map: bandTex(trim === "#ffffff" ? col : trim), roughness: 0.9, side: THREE.DoubleSide }),
      eye: new THREE.SpriteMaterial({ map: glow(), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, toneMapped: false }),
    }),
    [home],
  );
  const p = b.pose ?? {};
  const squash = p.squash ?? 1;
  const y = BODY_Y * squash * (1 - 0.2 * (p.tuck ?? 0)) + (b.lift ?? 0);
  const eyes = b.eyes ?? 0;
  mats.eye.opacity = eyes;
  return (
    <group>
      <Actor t={b.frozenT ?? b.t} a={{ who: b.who, at: b.at, spin: b.spin, scale: b.scale, lift: b.lift, pose: p }} />
      <group position={b.at} scale={b.scale}>
        <group position={[0, y, 0]} scale={S} rotation={[p.pitch ?? 0, b.spin, p.tilt ?? 0]}>
          <group scale={[1, squash, 1]}>
            <mesh geometry={TANK_GEO} material={mats.tank} scale={[0.515, 0.475, 0.495]} />
            <mesh geometry={BAND_GEO} material={mats.band} scale={[0.518, 0.478, 0.498]} />
            <mesh geometry={SHORTS_GEO} material={mats.shorts} scale={[0.52, 0.48, 0.5]} />
            {b.who === "pip" && <mesh geometry={HB_GEO} material={mats.hb} position={[0, 0.335, 0]} scale={[0.5, 1, 0.48]} rotation={[0.06, 0, 0]} />}
            {eyes > 0.01 &&
              [-1, 1].map((sd) => (
                <sprite key={sd} material={mats.eye} position={[sd * 0.15, 0.12, 0.45]} scale={0.34 + 0.05 * Math.sin(b.t * 20 + sd)} renderOrder={10} />
              ))}
          </group>
        </group>
      </group>
    </group>
  );
};
/** world position of the ball held between both hands (mirrors Pip's arm maths for clasp/shoot) */
export const handsBall = (b: BallerDef): V3 => {
  const p = b.pose ?? {};
  const up = p.armsUp ?? 0;
  let ly = -0.42 + (0.78 + 0.42) * up;
  let lz = 0.12 + (0.05 - 0.12) * up;
  const c = p.clasp ?? 0;
  ly += (-0.22 - ly) * c;
  lz += (0.52 - lz) * c;
  const sh = p.shoot ?? 0;
  ly += (0.74 - ly) * sh;
  lz += (0.2 - lz) * sh;
  // the ball sits on top of the hands when shooting, between them otherwise
  ly += 0.13 * sh;
  lz += 0.1 * (1 - sh);
  const squash = p.squash ?? 1;
  const y = BODY_Y * squash * (1 - 0.2 * (p.tuck ?? 0)) + (b.lift ?? 0);
  const k = b.scale * S;
  return [b.at[0] + Math.sin(b.spin) * lz * k, b.scale * y + ly * squash * k, b.at[2] + Math.cos(b.spin) * lz * k];
};

/* ============================ the crowd ============================ */
const headGeo = new THREE.SphereGeometry(1, 10, 8);
const bodyGeo = new THREE.CylinderGeometry(0.7, 1, 1.6, 8);
const SHIRTS = ["#c8102e", "#c8102e", "#ffffff", "#1d4ed8", "#ffd23f", "#2a2a2a", "#c8102e", "#e8e8e8"];
const SKIN = ["#ff8a2a", "#ffd23f", "#7cc943", "#e0304a", "#7a3b8f", "#ffb36b"];
type Fan = { p: V3; s: number; c: string; skin: string; ph: number };
const fans: Fan[] = (() => {
  const out: Fan[] = [];
  for (const side of [-1, 1])
    for (let row = 0; row < 9; row++)
      for (let i = 0; i < 70; i++) {
        const z = -COURT_L / 2 - 1 + (i / 69) * (COURT_L + 2) + (hash(i * 3 + row) - 0.5) * 0.15;
        const x = side * (COURT_W / 2 + 1.4 + row * 0.55);
        const y = 0.35 + row * 0.38;
        out.push({ p: [x, y, z], s: 0.16 + 0.03 * hash(i * 7 + row * 3), c: SHIRTS[Math.floor(hash(i * 1.7 + row * 5.1 + side) * SHIRTS.length)], skin: SKIN[Math.floor(hash(i * 2.9 + row) * SKIN.length)], ph: hash(i * 9.3 + row * 1.1) * 6 });
      }
  for (const side of [-1, 1])
    for (let row = 0; row < 9; row++)
      for (let i = 0; i < 34; i++) {
        const x = -COURT_W / 2 - 1 + (i / 33) * (COURT_W + 2) + (hash(i * 5 + row) - 0.5) * 0.15;
        const z = side * (COURT_L / 2 + 1.4 + row * 0.55);
        const y = 0.35 + row * 0.38;
        out.push({ p: [x, y, z], s: 0.16 + 0.03 * hash(i * 11 + row * 3), c: SHIRTS[Math.floor(hash(i * 3.1 + row * 2.3 + side * 7) * SHIRTS.length)], skin: SKIN[Math.floor(hash(i * 4.9 + row * 1.3) * SKIN.length)], ph: hash(i * 6.1 + row * 2.1) * 6 });
      }
  return out;
})();
/** two banks of fans; `cheer` 0..1 makes them jump, `t` is frozen when time stops */
export const Crowd: React.FC<{ t: number; cheer: number }> = ({ t, cheer }) => {
  const heads = useRef<THREE.InstancedMesh>(null);
  const bodies = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const h = heads.current;
    const b = bodies.current;
    if (!h || !b) return;
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    fans.forEach((f, i) => {
      const jump = cheer * Math.max(0, Math.sin(t * 9 + f.ph)) * 0.18 + 0.015 * Math.sin(t * 2 + f.ph);
      o.position.set(f.p[0], f.p[1] + 0.26 + jump, f.p[2]);
      o.scale.setScalar(f.s * 0.62);
      o.rotation.set(0, 0, 0);
      o.updateMatrix();
      h.setMatrixAt(i, o.matrix);
      h.setColorAt(i, col.set(f.skin));
      o.position.set(f.p[0], f.p[1] + jump, f.p[2]);
      o.scale.set(f.s * 0.6, f.s * 0.6, f.s * 0.6);
      o.updateMatrix();
      b.setMatrixAt(i, o.matrix);
      b.setColorAt(i, col.set(f.c));
    });
    h.instanceMatrix.needsUpdate = true;
    b.instanceMatrix.needsUpdate = true;
    if (h.instanceColor) h.instanceColor.needsUpdate = true;
    if (b.instanceColor) b.instanceColor.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={heads} args={[headGeo, undefined, fans.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.6} />
      </instancedMesh>
      <instancedMesh ref={bodies} args={[bodyGeo, undefined, fans.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
      {/* the stands */}
      {[-1, 1].map((side) =>
        Array.from({ length: 9 }).map((_, row) => (
          <group key={`${side}-${row}`}>
            <mesh position={[side * (COURT_W / 2 + 1.4 + row * 0.55), 0.13 + row * 0.19, 0]}>
              <boxGeometry args={[0.55, 0.26 + row * 0.38, COURT_L + 3 + row * 1.1]} />
              <meshStandardMaterial color="#20242e" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.13 + row * 0.19, side * (COURT_L / 2 + 1.4 + row * 0.55)]}>
              <boxGeometry args={[COURT_W + 3 + row * 1.1, 0.26 + row * 0.38, 0.55]} />
              <meshStandardMaterial color="#20242e" roughness={0.9} />
            </mesh>
          </group>
        )),
      )}
    </>
  );
};

const CONF_GEO = new THREE.BoxGeometry(1, 1, 1);
/** confetti burst at `origin`, `age` seconds old */
export const Confetti: React.FC<{ origin: V3; age: number; n?: number; spread?: number }> = ({ origin, age, n = 260, spread = 3 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const cols = ["#ffd23f", "#c8102e", "#ffffff", "#1d4ed8", "#7cc943"];
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      // a rain of paper: each piece starts somewhere above the origin and flutters down
      const tt = Math.max(0, age);
      const fall = 0.45 + 0.4 * hash(i * 3.7);
      const sway = 0.12 * Math.sin(tt * (2 + 2 * hash(i * 5.1)) + i);
      o.position.set(origin[0] + (hash(i * 1.1) - 0.5) * spread + sway, origin[1] + 2.6 * hash(i * 2.3) - fall * tt, origin[2] + (hash(i * 7.9) - 0.5) * spread + sway * 0.5);
      o.rotation.set(tt * 7 + i, tt * 5 + i * 2, i);
      o.scale.set(0.055, 0.08, 0.005);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, col.set(cols[i % cols.length]));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  if (age < 0) return null;
  return (
    <instancedMesh ref={ref} args={[CONF_GEO, undefined, n]} frustumCulled={false}>
      <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} />
    </instancedMesh>
  );
};

/** a dotted flight path in the air */
export const PathDots: React.FC<{ path: [number, number, number][]; upTo: number; from?: number; color: string; n?: number; size?: number; release?: V3 }> = ({ path, upTo, from = 0, color, n = 60, size = 0.03, release }) => (
  <>
    {Array.from({ length: n }).map((_, i) => {
      const u = i / (n - 1);
      if (u > upTo || u < from) return null;
      return (
        <mesh key={i} position={shotPos(path, u, release)} scale={size}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      );
    })}
  </>
);

/** a glowing arrow (cone + shaft) from `from` along yaw/pitch */
export const Arrow3: React.FC<{ from: V3; pitch: number; yaw: number; len: number; color: string; w?: number }> = ({ from, pitch, yaw, len, color, w = 0.025 }) => (
  <group position={from} rotation={[0, yaw, 0]}>
    <group rotation={[pitch, 0, 0]}>
      <mesh position={[0, 0, -len / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[w, w, len, 10]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -len - w * 3]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[w * 3, w * 7, 14]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    </group>
  </group>
);

/** camera flashes in the stands; driven by the world clock so they hang in the air when time stops */
export const Flashes: React.FC<{ wt: number; rate?: number }> = ({ wt, rate = 1 }) => {
  const mat = useMemo(() => new THREE.SpriteMaterial({ map: glow(), color: "#ffffff", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }), []);
  return (
    <>
      {fans.map((f, i) => {
        if (i % 7) return null;
        const ph = (wt * 0.55 * rate + hash(i * 0.37)) % 1;
        if (ph > 0.05) return null;
        const a = 1 - ph / 0.05;
        return <sprite key={i} material={mat} position={[f.p[0], f.p[1] + 0.3, f.p[2]]} scale={0.6 * a + 0.15} />;
      })}
    </>
  );
};

/** the roof: rows of hanging lights */
export const Roof: React.FC = () => (
  <>
    {Array.from({ length: 4 }).map((_, i) =>
      Array.from({ length: 3 }).map((__, j) => (
        <mesh key={`${i}-${j}`} position={[(j - 1) * 3.5, 9, -COURT_L / 2 + 1.5 + i * (COURT_L - 3) / 3]}>
          <boxGeometry args={[1.6, 0.12, 0.8]} />
          <meshBasicMaterial color="#fff6e0" toneMapped={false} />
        </mesh>
      )),
    )}
  </>
);

/** a floating ✓ / ✗ */
export const Mark: React.FC<{ ok: boolean; position: V3; s: number }> = ({ ok, position, s }) => {
  const map = useMemo(
    () =>
      drawTex(ok ? "markOk" : "markNo", 256, 256, (g) => {
        g.clearRect(0, 0, 256, 256);
        g.lineCap = "round";
        g.strokeStyle = "#000";
        g.lineWidth = 56;
        const path = () => {
          g.beginPath();
          if (ok) {
            g.moveTo(40, 140);
            g.lineTo(105, 205);
            g.lineTo(220, 60);
          } else {
            g.moveTo(55, 55);
            g.lineTo(200, 200);
            g.moveTo(200, 55);
            g.lineTo(55, 200);
          }
          g.stroke();
        };
        path();
        g.strokeStyle = ok ? "#3dff7a" : "#ff3b3b";
        g.lineWidth = 34;
        path();
      }),
    [ok],
  );
  if (s <= 0.01) return null;
  return (
    <sprite position={position} scale={s}>
      <spriteMaterial map={map} transparent depthTest={false} toneMapped={false} />
    </sprite>
  );
};

/** the big screen over centre court */
export const Jumbotron: React.FC<{ won: boolean }> = ({ won }) => {
  const map = useMemo(
    () =>
      drawTex(won ? "jumboWon" : "jumbo", 512, 280, (g) => {
        g.fillStyle = "#05060a";
        g.fillRect(0, 0, 512, 280);
        g.fillStyle = "#15161b";
        g.fillRect(16, 60, 230, 150);
        g.fillStyle = "#1d4ed8";
        g.fillRect(266, 60, 230, 150);
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = "900 40px Inter, sans-serif";
        g.fillStyle = "#ffc93c";
        g.fillText("PIP", 131, 92);
        g.fillStyle = "#ffffff";
        g.fillText("LEM", 381, 92);
        g.font = "900 84px Inter, sans-serif";
        g.fillStyle = won ? "#ffc93c" : "#ffffff";
        g.fillText(won ? "101" : "98", 131, 160);
        g.fillStyle = "#ffffff";
        g.fillText("100", 381, 160);
        g.font = "800 34px Inter, sans-serif";
        g.fillStyle = won ? "#ffc93c" : "#ff3b3b";
        g.fillText(won ? "FINAL" : "4TH  0.8", 256, 248);
      }),
    [won],
  );
  return (
    <group position={[0, 6.2, 0]}>
      <mesh>
        <boxGeometry args={[2.4, 1.35, 2.4]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 2, 6]} />
        <meshStandardMaterial color="#222" />
      </mesh>
    </group>
  );
};

/** the arena walls above the stands, with an LED ribbon board */
export const Walls: React.FC = () => {
  const X = COURT_W / 2 + 1.4 + 9 * 0.55 + 0.3;
  const Z = COURT_L / 2 + 1.4 + 9 * 0.55 + 0.3;
  const ribbon = useMemo(
    () =>
      drawTex("ribbon", 2048, 64, (g) => {
        g.fillStyle = "#0b0c12";
        g.fillRect(0, 0, 2048, 64);
        g.font = "900 44px Inter, sans-serif";
        g.textBaseline = "middle";
        for (let i = 0; i < 8; i++) {
          g.fillStyle = i % 2 ? "#ffc93c" : "#ffffff";
          g.fillText(i % 2 ? "∞  PIP  ∞" : "DEFENCE!", i * 256 + 20, 34);
        }
      }),
    [],
  );
  ribbon.wrapS = THREE.RepeatWrapping;
  ribbon.repeat.set(3, 1);
  const walls: [V3, number, number][] = [
    [[X, 0, 0], -Math.PI / 2, 2 * Z],
    [[-X, 0, 0], Math.PI / 2, 2 * Z],
    [[0, 0, Z], Math.PI, 2 * X],
    [[0, 0, -Z], 0, 2 * X],
  ];
  return (
    <>
      {walls.map(([p, r, w], i) => (
        <group key={i} position={p} rotation={[0, r, 0]}>
          <mesh position={[0, 6, 0]}>
            <planeGeometry args={[w, 12]} />
            <meshStandardMaterial color="#141a2b" roughness={0.9} />
          </mesh>
          <mesh position={[0, 4.15, 0.02]}>
            <planeGeometry args={[w, 0.4]} />
            <meshBasicMaterial map={ribbon} toneMapped={false} />
          </mesh>
          {Array.from({ length: 6 }).map((_, j) => (
            <mesh key={j} position={[(j - 2.5) * (w / 6), 8.5, 0.03]}>
              <planeGeometry args={[w / 9, 2.2]} />
              <meshBasicMaterial color={j % 2 ? "#1a2240" : "#2a0d14"} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
};
