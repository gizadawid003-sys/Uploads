import { useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { drawTex } from "../core/world";
import type { V3 } from "../kit";

/* ============================ helpers ============================ */
/** keeps its children facing the camera (runs after CameraRig, which must come first in the tree) */
export const Billboard: React.FC<{ position?: V3; children: React.ReactNode }> = ({ position = [0, 0, 0], children }) => {
  const ref = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    if (ref.current) ref.current.quaternion.copy(camera.quaternion);
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
};

const glowTex = (key: string, stops: [number, string][]) =>
  drawTex(key, 256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (const [k, c] of stops) gr.addColorStop(k, c);
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
  });
export const Glow: React.FC<{ position?: V3; size: number; color?: "warm" | "red" | "white" | "violet"; opacity?: number }> = ({ position = [0, 0, 0], size, color = "warm", opacity = 1 }) => {
  const tex = useMemo(
    () =>
      color === "red"
        ? glowTex("g-red", [[0, "rgba(255,60,40,1)"], [0.25, "rgba(220,20,10,0.55)"], [1, "rgba(120,0,0,0)"]])
        : color === "white"
          ? glowTex("g-white", [[0, "rgba(255,255,255,1)"], [0.2, "rgba(255,240,220,0.6)"], [1, "rgba(255,200,150,0)"]])
          : color === "violet"
            ? glowTex("g-violet", [[0, "rgba(255,190,255,1)"], [0.3, "rgba(150,60,220,0.45)"], [1, "rgba(40,0,80,0)"]])
            : glowTex("g-warm", [[0, "rgba(255,210,150,0.9)"], [0.35, "rgba(255,120,40,0.28)"], [1, "rgba(120,30,0,0)"]]),
    [color],
  );
  return (
    <sprite position={position} scale={[size, size, 1]} renderOrder={5}>
      <spriteMaterial map={tex} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
    </sprite>
  );
};

/* ============================ the black hole ============================ */
const R_IN = 1.45;
const R_OUT = 4.2;
const diskTex = () =>
  drawTex("bh-disk", 1024, 1024, (g) => {
    const c = 512;
    const rIn = (R_IN / R_OUT) * c;
    // temperature: white-hot inside, orange, then deep red at the rim
    const gr = g.createRadialGradient(c, c, rIn, c, c, c);
    gr.addColorStop(0, "rgba(255,250,235,1)");
    gr.addColorStop(0.08, "rgba(255,226,160,1)");
    gr.addColorStop(0.3, "rgba(255,150,60,0.95)");
    gr.addColorStop(0.62, "rgba(200,60,20,0.6)");
    gr.addColorStop(1, "rgba(90,10,0,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(c, c, c, 0, Math.PI * 2);
    g.arc(c, c, rIn, 0, Math.PI * 2, true);
    g.fill();
    // swirling streaks
    let s = 11;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    g.lineCap = "round";
    for (let i = 0; i < 900; i++) {
      const r = rIn + Math.pow(rnd(), 1.4) * (c - rIn) * 0.95;
      const a0 = rnd() * Math.PI * 2;
      const span = 0.2 + rnd() * 1.1;
      const dark = rnd() < 0.45;
      g.strokeStyle = dark ? `rgba(40,8,0,${0.08 + rnd() * 0.2})` : `rgba(255,${200 + rnd() * 55},${150 + rnd() * 90},${0.05 + rnd() * 0.18})`;
      g.lineWidth = 1 + rnd() * 5;
      g.beginPath();
      g.arc(c, c, r, a0, a0 + span);
      g.stroke();
    }
  });
/** static brightening on the approaching (left) side */
const beamTex = () =>
  drawTex("bh-beam", 512, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 512, 0);
    gr.addColorStop(0, "rgba(255,240,210,0.55)");
    gr.addColorStop(0.45, "rgba(255,200,140,0.08)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
  });
/** the lensed image of the far side of the disk: bright arcs above and below the shadow */
const haloTex = () =>
  drawTex("bh-halo", 1024, 1024, (g) => {
    const c = 512;
    const img = g.createImageData(1024, 1024);
    const rIn = c / 1.95;
    for (let y = 0; y < 1024; y++)
      for (let x = 0; x < 1024; x++) {
        const dx = x - c;
        const dy = y - c;
        const r = Math.sqrt(dx * dx + dy * dy);
        if (r < rIn * 0.995 || r > c) continue;
        const k = (r - rIn) / (c - rIn); // 0 inner .. 1 outer
        const vert = Math.pow(Math.abs(dy) / r, 1.6); // strongest at top & bottom
        const ring = Math.exp(-k * 38) * 1.0; // the thin photon ring
        const band = Math.exp(-Math.pow((k - 0.12) / 0.16, 2)) * (0.25 + 0.75 * vert) * (dy < 0 ? 1 : 0.55);
        const v = Math.min(1, ring + band * 0.9);
        const i = (y * 1024 + x) * 4;
        img.data[i] = 255;
        img.data[i + 1] = Math.round(150 + 100 * Math.min(1, ring * 2 + band * 0.4));
        img.data[i + 2] = Math.round(70 + 150 * Math.min(1, ring * 1.5));
        img.data[i + 3] = Math.round(255 * v);
      }
    g.putImageData(img, 0, 0);
  });

const ringGeo = new THREE.RingGeometry(R_IN, R_OUT, 160, 6);
const haloGeo = new THREE.RingGeometry(0.985, 1.95, 160, 4);
const shadowMat = new THREE.MeshBasicMaterial({ color: "#000000" });
export const BlackHole: React.FC<{ position?: V3; rs: number; t: number; tilt?: number; disk?: number; halo?: number; glow?: number }> = ({ position = [0, 0, 0], rs, t, tilt = 0.12, disk = 1, halo = 1, glow = 1 }) => {
  const dMat = useMemo(() => new THREE.MeshBasicMaterial({ map: diskTex(), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), []);
  const bMat = useMemo(() => new THREE.MeshBasicMaterial({ map: beamTex(), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), []);
  const hMat = useMemo(() => new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), []);
  dMat.opacity = disk;
  bMat.opacity = disk;
  hMat.opacity = halo;
  return (
    <group position={position} scale={rs}>
      <mesh material={shadowMat} renderOrder={1}>
        <sphereGeometry args={[1, 64, 48]} />
      </mesh>
      {halo > 0.01 && (
        <Billboard>
          <mesh geometry={haloGeo} material={hMat} position={[0, 0, -0.02]} renderOrder={2} />
        </Billboard>
      )}
      {disk > 0.01 && (
        <group rotation={[-Math.PI / 2 + tilt, 0, 0.04]}>
          <mesh geometry={ringGeo} material={dMat} rotation={[0, 0, t * 0.35]} renderOrder={3} />
          <mesh geometry={ringGeo} material={bMat} renderOrder={3} />
        </group>
      )}
      {glow > 0.01 && <Glow size={14} opacity={0.55 * glow} />}
    </group>
  );
};

/* ============================ fishbowl helmet ============================ */
const glassMat = new THREE.MeshPhysicalMaterial({ color: "#dff3ff", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.FrontSide });
const collarMat = new THREE.MeshStandardMaterial({ color: "#d9dde6", roughness: 0.35, metalness: 0.6 });
const tankMat = new THREE.MeshStandardMaterial({ color: "#f2f4f8", roughness: 0.4, metalness: 0.2 });
export const Helmet: React.FC<{ scale?: number }> = ({ scale = 1 }) => (
  <group scale={scale}>
    <mesh material={glassMat} position={[0, 0.88, 0]} renderOrder={6}>
      <sphereGeometry args={[0.64, 48, 32]} />
    </mesh>
    <mesh material={collarMat} position={[0, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.36, 0.045, 12, 40]} />
    </mesh>
    <mesh material={tankMat} position={[0, 0.74, -0.6]} rotation={[0.12, 0, 0]}>
      <capsuleGeometry args={[0.085, 0.2, 6, 16]} />
    </mesh>
  </group>
);

/* ============================ Lemon's ship ============================ */
const hullMat = new THREE.MeshPhysicalMaterial({ color: "#f3f1ec", roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 });
const stripeMat = new THREE.MeshStandardMaterial({ color: "#ff8a2a", roughness: 0.5 });
const darkMat = new THREE.MeshStandardMaterial({ color: "#2a2f3a", roughness: 0.6, metalness: 0.4 });
const domeMat = new THREE.MeshPhysicalMaterial({ color: "#cfeeff", roughness: 0.03, transparent: true, opacity: 0.14, clearcoat: 1, depthWrite: false });
const lightMat = (c: string) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
const RED = lightMat("#ff3b3b");
const GREEN = lightMat("#4dff7a");
const THRUST = lightMat("#7fd4ff");
export const Ship: React.FC<{ position: V3; t: number; children?: React.ReactNode }> = ({ position, t, children }) => {
  const blink = Math.sin(t * 5) > 0.2;
  return (
    <group position={position}>
      <mesh material={hullMat} position={[0, -0.1, 0]} scale={[1.75, 0.55, 1.75]}>
        <sphereGeometry args={[1, 48, 24]} />
      </mesh>
      <mesh material={stripeMat} position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.66, 0.07, 10, 64]} />
      </mesh>
      <mesh material={darkMat} position={[0, 0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.18, 0.06, 10, 48]} />
      </mesh>
      <mesh material={domeMat} position={[0, 0.3, 0]} renderOrder={6}>
        <sphereGeometry args={[1.2, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh material={darkMat} position={[0, -0.62, 0]}>
        <cylinderGeometry args={[0.55, 0.75, 0.3, 24]} />
      </mesh>
      <mesh material={THRUST} position={[0, -0.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.5, 24]} />
      </mesh>
      {blink && (
        <>
          <mesh material={RED} position={[-1.72, -0.05, 0.2]}>
            <sphereGeometry args={[0.06, 10, 8]} />
          </mesh>
          <mesh material={GREEN} position={[1.72, -0.05, 0.2]}>
            <sphereGeometry args={[0.06, 10, 8]} />
          </mesh>
        </>
      )}
      {children}
    </group>
  );
};

/* ============================ starfield streaks (falling inside) ============================ */
const streakMat = new THREE.MeshBasicMaterial({ color: "#ffd9b0", transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const STREAKS = Array.from({ length: 70 }, (_, i) => {
  const a = (i * 2.399) % (Math.PI * 2);
  const r = 3 + ((i * 7.31) % 9);
  return { x: Math.cos(a) * r, z: Math.sin(a) * r - 4, off: (i * 3.7) % 30, len: 1.5 + ((i * 1.3) % 4), sp: 18 + ((i * 5.1) % 20) };
});
export const FallStreaks: React.FC<{ t: number; k: number }> = ({ t, k }) =>
  k < 0.02 ? null : (
    <>
      {STREAKS.map((s, i) => (
        <mesh key={i} material={streakMat} position={[s.x, 16 - ((s.off + t * s.sp) % 32), s.z]} scale={[0.03, s.len * k, 0.03]}>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
      ))}
    </>
  );
