import { useMemo } from "react";
import * as THREE from "three";
import { drawTex } from "../core/world";
import { V3, hash } from "../kit";

/* ============================ the phone ============================ */
export type Screen = "lock" | "msg" | "off";
const screenTex = (s: Screen) =>
  drawTex("dropScreen" + s, 256, 512, (g) => {
    if (s === "off") {
      g.fillStyle = "#07080c";
      g.fillRect(0, 0, 256, 512);
      return;
    }
    const grd = g.createLinearGradient(0, 0, 256, 512);
    grd.addColorStop(0, "#ff8a3d");
    grd.addColorStop(0.5, "#c2387a");
    grd.addColorStop(1, "#3b2a8a");
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 512);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.font = "300 84px Inter, sans-serif";
    g.fillText("12:47", 128, 150);
    g.font = "600 22px Inter, sans-serif";
    g.fillText("Saturday 19 December", 128, 70);
    if (s === "msg") {
      g.fillStyle = "rgba(255,255,255,0.92)";
      g.beginPath();
      g.roundRect(14, 220, 228, 112, 22);
      g.fill();
      g.fillStyle = "#ffd23f";
      g.beginPath();
      g.arc(52, 262, 22, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#111";
      g.textAlign = "left";
      g.font = "800 26px Inter, sans-serif";
      g.fillText("Lemon", 86, 258);
      g.font = "500 20px Inter, sans-serif";
      g.fillStyle = "#666";
      g.fillText("now", 196, 258);
      g.fillStyle = "#111";
      g.font = "600 34px Inter, sans-serif";
      g.fillText("u up?", 30, 312);
    }
  });
/** a phone, ~3x real size so it reads on screen; w is its width */
export const Phone: React.FC<{ position?: V3; rotation?: V3; w?: number; screen?: Screen; glow?: number }> = ({ position = [0, 0, 0], rotation = [0, 0, 0], w = 0.12, screen = "lock", glow = 1 }) => {
  const scr = useMemo(() => new THREE.MeshBasicMaterial({ map: screenTex(screen), toneMapped: false }), [screen]);
  scr.color.setScalar(screen === "off" ? 1 : 0.35 + 0.65 * glow);
  const h = w * 2.08;
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[w, h, w * 0.09]} />
        <meshPhysicalMaterial color="#1c1f26" roughness={0.25} metalness={0.6} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0, w * 0.046]} material={scr}>
        <planeGeometry args={[w * 0.92, h * 0.95]} />
      </mesh>
      <mesh position={[w * 0.22, h * 0.38, -w * 0.047]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[w * 0.12, w * 0.12, 0.004, 20]} />
        <meshStandardMaterial color="#0a0a0a" roughness={0.1} metalness={0.8} />
      </mesh>
    </group>
  );
};

/* ============================ the ground from 4 km: fields, roads, a town ============================ */
const fieldsTex = () => {
  const x = drawTex("dropFields", 2048, 2048, (g) => {
    const cols = ["#6f9a3a", "#86ad45", "#a9b45a", "#5e8a34", "#c9b46a", "#7ea24a", "#4f7a2e", "#9bb85a"];
    let y = 0;
    let row = 0;
    while (y < 2048) {
      const hh = 60 + hash(row * 3.1) * 120;
      let x0 = 0;
      let i = 0;
      while (x0 < 2048) {
        const ww = 70 + hash(row * 7 + i * 1.7) * 160;
        g.fillStyle = cols[Math.floor(hash(row * 11 + i * 5.3) * cols.length)];
        g.fillRect(x0, y, ww, hh);
        g.strokeStyle = "rgba(40,60,20,0.3)";
        g.lineWidth = 4;
        g.strokeRect(x0, y, ww, hh);
        x0 += ww;
        i++;
      }
      y += hh;
      row++;
    }
    g.strokeStyle = "#8b8b86";
    g.lineWidth = 9;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(0, 300 + i * 420 + hash(i) * 100);
      g.bezierCurveTo(700, 100 + i * 400, 1300, 600 + i * 380, 2048, 250 + i * 430);
      g.stroke();
    }
    for (let i = 0; i < 260; i++) {
      g.fillStyle = hash(i * 1.3) > 0.5 ? "#c9c2b6" : "#a8483a";
      g.fillRect(900 + (hash(i * 2.1) - 0.5) * 300, 1000 + (hash(i * 3.7) - 0.5) * 260, 8, 8);
    }
  });
  x.wrapS = x.wrapT = THREE.RepeatWrapping;
  x.repeat.set(3, 3);
  x.anisotropy = 8;
  return x;
};
export const Fields: React.FC<{ y: number }> = ({ y }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: fieldsTex(), roughness: 1 }), []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} material={mat}>
      <planeGeometry args={[9000, 9000]} />
    </mesh>
  );
};

/* ============================ a bush ============================ */
export const Bush: React.FC<{ position: V3; s?: number; shake?: number }> = ({ position, s = 1, shake = 0 }) => (
  <group position={position} scale={s}>
    {Array.from({ length: 11 }).map((_, i) => {
      const a = i * 2.4;
      const r = i === 0 ? 0 : 0.18 + 0.12 * hash(i);
      const j = shake * 0.03 * Math.sin(i * 3 + shake * 40);
      return (
        <mesh key={i} position={[Math.cos(a) * r + j, 0.2 + 0.12 * hash(i * 2) + (i === 0 ? 0.12 : 0), Math.sin(a) * r * 0.8]} scale={0.2 + 0.08 * hash(i * 5)} castShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={["#3f7a2e", "#4f8f3a", "#2f6a25"][i % 3]} roughness={0.9} flatShading />
        </mesh>
      );
    })}
  </group>
);

/** wind streaks rushing past (relative to the faller) */
export const Streaks: React.FC<{ t: number; speed: number; n?: number; spread?: number; center?: V3 }> = ({ t, speed, n = 70, spread = 3, center = [0, 0, 0] }) => (
  <>
    {Array.from({ length: n }).map((_, i) => {
      const y = ((hash(i * 1.7) * 2 * spread + t * speed) % (2 * spread)) - spread;
      return (
        <mesh key={i} position={[center[0] + (hash(i * 2.3) - 0.5) * spread * 2, center[1] + y, center[2] + (hash(i * 4.1) - 0.5) * spread * 1.4]}>
          <boxGeometry args={[0.006, 0.25 + 0.4 * hash(i * 5.7), 0.006]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.55} toneMapped={false} />
        </mesh>
      );
    })}
  </>
);

/** a ram-air canopy above the jumper, opening with `o` 0..1 (Pip-group local, world-ish units) */
export const Canopy: React.FC<{ o: number; at: V3 }> = ({ o, at }) => {
  const span = 0.25 + 1.35 * o;
  return (
    <group position={at}>
      <group position={[0, 0.9 + 0.75 * o, 0]} scale={[span, 0.35 + 0.65 * o, 0.55 + 0.45 * o]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.9, 0.9, 1, 32, 1, true, -0.75, 1.5]} />
          <meshStandardMaterial color="#e0303a" roughness={0.6} side={THREE.DoubleSide} />
        </mesh>
        {[-0.3, -0.1, 0.1, 0.3].map((x) => (
          <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.905, 0.905, 0.06, 32, 1, true, -0.75, 1.5]} />
            <meshStandardMaterial color="#ffffff" roughness={0.6} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      {o > 0.3 &&
        [-1, -0.4, 0.4, 1].map((x) => {
          const top = new THREE.Vector3(x * span * 0.45, 0.9 + 0.75 * o + 0.6 * (0.35 + 0.65 * o), 0);
          const bot = new THREE.Vector3(x * 0.12, 0.62, -0.05);
          const mid = top.clone().add(bot).multiplyScalar(0.5);
          const len = top.distanceTo(bot);
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bot).normalize());
          return (
            <mesh key={x} position={mid.toArray() as V3} quaternion={q}>
              <cylinderGeometry args={[0.004, 0.004, len, 4]} />
              <meshBasicMaterial color="#222" />
            </mesh>
          );
        })}
    </group>
  );
};

/** a block of flats, `floors` storeys of 3 m (K units per metre) */
export const Flats: React.FC<{ position: V3; floors: number; K: number }> = ({ position, floors, K }) => {
  const tex = useMemo(() => {
    const x = drawTex("dropFlats", 256, 256, (g) => {
      g.fillStyle = "#d8cfc2";
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = "#4a6a8a";
        g.fillRect(14 + i * 62, 60, 40, 120);
        g.fillStyle = "#8a7f72";
        g.fillRect(8 + i * 62, 190, 52, 10);
      }
    });
    x.wrapS = x.wrapT = THREE.RepeatWrapping;
    return x;
  }, []);
  tex.repeat.set(2, floors);
  const H = floors * 3 * K;
  return (
    <group position={position}>
      <mesh position={[0, H / 2, 0]} castShadow>
        <boxGeometry args={[8 * K, H, 8 * K]} />
        <meshStandardMaterial map={tex} roughness={0.85} />
      </mesh>
    </group>
  );
};
