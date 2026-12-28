import { useMemo } from "react";
import * as THREE from "three";
import { drawTex } from "../core/world";
import { V3, hash } from "../kit";

/* ============================ the bedroom ============================
 * Pip scale. Floor y=0. Back wall z=-2 (window), left wall x=-2 (door), desk on the back-left, bed on the right. */
export const DESK_TOP = 0.56;
export const DESK_AT: V3 = [-0.85, 0, -1.55];
export const BED_AT: V3 = [1.15, 0, -1.0];
export const DOOR_X = -2;
export const DOOR_Z = 0.35;

const wallTex = () =>
  drawTex("sleepWall", 256, 256, (g) => {
    g.fillStyle = "#6f86b5";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(255,255,255,0.06)";
    for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 14, 256);
  });
const floorTex = () =>
  drawTex("sleepFloor", 256, 256, (g) => {
    g.fillStyle = "#8a5f3c";
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      g.fillStyle = "rgba(0,0,0,0.18)";
      g.fillRect(0, y, 256, 2);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = `rgba(255,220,180,${0.04 + hash(y + i) * 0.06})`;
        g.fillRect(hash(y * 3 + i) * 256, y + 2, 80, 30);
      }
    }
  });
const posterTex = () =>
  drawTex("sleepPoster", 256, 360, (g) => {
    const grd = g.createLinearGradient(0, 0, 0, 360);
    grd.addColorStop(0, "#ff8a3d");
    grd.addColorStop(1, "#7a2a8a");
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 360);
    g.fillStyle = "#ffd23f";
    g.beginPath();
    g.arc(128, 150, 70, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#fff";
    g.font = "900 40px Inter, sans-serif";
    g.textAlign = "center";
    g.fillText("CITRUS", 128, 290);
    g.fillText("TOUR", 128, 330);
  });
export const clockTex = (txt: string) =>
  drawTex("sleepClock" + txt, 256, 128, (g) => {
    g.fillStyle = "#0b0b0e";
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = "#ff3030";
    g.font = "bold 86px monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(txt, 128, 68);
  });

const wood = new THREE.MeshStandardMaterial({ color: "#a8784c", roughness: 0.7 });
const white = new THREE.MeshStandardMaterial({ color: "#f2efe9", roughness: 0.8 });
const duvet = new THREE.MeshStandardMaterial({ color: "#e06a4a", roughness: 0.9 });
const metal = new THREE.MeshStandardMaterial({ color: "#3a3d44", roughness: 0.4, metalness: 0.6 });
const canCols = ["#2fd36b", "#ff4fa0", "#36a7ff", "#ffcc1a"];
const canMats = canCols.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.7 }));

/** 0 = deep night, 1 = full day */
export const Room: React.FC<{ day: number; lamp?: number; cans?: number; purple?: number; clock?: string; mess?: number }> = ({ day, lamp = 1, cans = 0, purple = 0, clock = "03:00" }) => {
  const mats = useMemo(() => {
    const w = wallTex().clone();
    w.wrapS = w.wrapT = THREE.RepeatWrapping;
    w.repeat.set(2, 1);
    w.needsUpdate = true;
    const f = floorTex().clone();
    f.wrapS = f.wrapT = THREE.RepeatWrapping;
    f.repeat.set(3, 3);
    f.needsUpdate = true;
    return {
      wall: new THREE.MeshStandardMaterial({ map: w, roughness: 0.9 }),
      floor: new THREE.MeshStandardMaterial({ map: f, roughness: 0.75 }),
      poster: new THREE.MeshStandardMaterial({ map: posterTex(), roughness: 0.7 }),
    };
  }, []);
  const sky = new THREE.Color("#0b1533").lerp(new THREE.Color("#9fd4ff"), day);
  const clockMat = useMemo(() => new THREE.MeshBasicMaterial({ map: clockTex(clock) }), [clock]);
  return (
    <group>
      {/* light: cold moonlight + the warm desk lamp at night, sunshine by day */}
      <ambientLight intensity={0.25 + 0.6 * day} color={day > 0.5 ? "#ffffff" : "#8aa0ff"} />
      <hemisphereLight args={[day > 0.5 ? "#ffffff" : "#5a6fb0", "#3a2a20", 0.35 + 0.5 * day]} />
      <directionalLight position={[0.6, 2.5, -4]} intensity={0.4 + 2.2 * day} color={day > 0.5 ? "#fff1dc" : "#9fb4ff"} />
      <pointLight position={[DESK_AT[0] - 0.25, DESK_TOP + 0.55, DESK_AT[2] + 0.15]} intensity={lamp * 2.2} distance={4} color="#ffb35c" />
      {purple > 0 && <pointLight position={[DESK_AT[0] + 0.1, DESK_TOP + 0.4, DESK_AT[2] + 0.4]} intensity={purple * 4} distance={3} color="#b04dff" />}
      {/* floor + walls */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={mats.floor} receiveShadow>
        <planeGeometry args={[4.2, 4.2]} />
      </mesh>
      <mesh position={[0, 1.3, -2]} material={mats.wall}>
        <planeGeometry args={[4.2, 2.6]} />
      </mesh>
      <mesh position={[-2, 1.3, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.wall}>
        <planeGeometry args={[4.2, 2.6]} />
      </mesh>
      <mesh position={[2, 1.3, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.wall}>
        <planeGeometry args={[4.2, 2.6]} />
      </mesh>
      {/* window with sky (+ moon at night) */}
      <group position={[0.55, 1.35, -1.99]}>
        <mesh>
          <planeGeometry args={[0.95, 0.85]} />
          <meshBasicMaterial color={sky} />
        </mesh>
        {day < 0.5 && (
          <mesh position={[0.22, 0.2, 0.005]}>
            <circleGeometry args={[0.08, 24]} />
            <meshBasicMaterial color="#fff4cc" />
          </mesh>
        )}
        {day >= 0.5 && (
          <mesh position={[-0.25, 0.22, 0.005]}>
            <circleGeometry args={[0.1, 24]} />
            <meshBasicMaterial color="#fff6b0" />
          </mesh>
        )}
        {[[0, 0.45, 1.05, 0.05], [0, -0.45, 1.05, 0.05], [0.5, 0, 0.05, 0.95], [-0.5, 0, 0.05, 0.95], [0, 0, 0.03, 0.9], [0, 0, 1.0, 0.03]].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0.01]} material={white}>
            <boxGeometry args={[w, h, 0.03]} />
          </mesh>
        ))}
      </group>
      <mesh position={[-1.4, 1.45, -1.985]} material={mats.poster}>
        <planeGeometry args={[0.42, 0.6]} />
      </mesh>
      {/* door frame in the left wall */}
      <group position={[DOOR_X + 0.01, 0, DOOR_Z]}>
        <mesh position={[0.01, 0.78, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.72, 1.56]} />
          <meshStandardMaterial color="#2a2230" roughness={1} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0.04, 0.8, s * 0.38]} material={white}>
            <boxGeometry args={[0.08, 1.6, 0.06]} />
          </mesh>
        ))}
        <mesh position={[0.04, 1.6, 0]} material={white}>
          <boxGeometry args={[0.08, 0.06, 0.82]} />
        </mesh>
      </group>
      {/* desk + lamp + bowl */}
      <group position={DESK_AT}>
        <mesh position={[0, DESK_TOP - 0.02, 0]} material={wood} castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.05, 0.55]} />
        </mesh>
        {[-0.52, 0.52].map((x) => (
          <mesh key={x} position={[x, (DESK_TOP - 0.04) / 2, 0]} material={wood}>
            <boxGeometry args={[0.05, DESK_TOP - 0.04, 0.5]} />
          </mesh>
        ))}
        <group position={[-0.38, DESK_TOP, -0.1]}>
          <mesh position={[0, 0.02, 0]} material={metal}>
            <cylinderGeometry args={[0.08, 0.09, 0.04, 20]} />
          </mesh>
          <mesh position={[0, 0.2, 0]} material={metal}>
            <cylinderGeometry args={[0.012, 0.012, 0.36, 8]} />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <coneGeometry args={[0.13, 0.16, 24, 1, true]} />
            <meshStandardMaterial color="#ffcf7a" emissive="#ffb35c" emissiveIntensity={lamp * 0.8} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>
      {/* energy-drink cans piling up */}
      {Array.from({ length: Math.floor(cans) }).map((_, i) => {
        const onDesk = i < 9;
        const x = onDesk ? DESK_AT[0] + 0.05 + (i % 5) * 0.08 : -1.75 + (hash(i) - 0.5) * 0.4 + (i % 6) * 0.06;
        const y = onDesk ? DESK_TOP + 0.06 : 0.03 + Math.floor((i - 9) / 10) * 0.07;
        const z = onDesk ? DESK_AT[2] + 0.1 + Math.floor(i / 5) * 0.09 : -1.2 + (hash(i * 3) - 0.5) * 0.9;
        const lying = !onDesk && hash(i * 5) > 0.4;
        return (
          <mesh key={i} position={[x, y, z]} rotation={lying ? [Math.PI / 2, hash(i * 7) * 3, 0] : [0, 0, 0]} material={canMats[i % canMats.length]}>
            <cylinderGeometry args={[0.03, 0.03, 0.12, 14]} />
          </mesh>
        );
      })}
      {/* bed + bedside clock */}
      <group position={BED_AT}>
        <mesh position={[0, 0.18, 0]} material={wood} castShadow>
          <boxGeometry args={[1.05, 0.3, 1.9]} />
        </mesh>
        <mesh position={[0, 0.38, 0.05]} material={white}>
          <boxGeometry args={[1.0, 0.12, 1.8]} />
        </mesh>
        <mesh position={[0, 0.47, 0.25]} material={duvet} castShadow>
          <boxGeometry args={[1.04, 0.1, 1.3]} />
        </mesh>
        <mesh position={[0, 0.5, -0.72]} scale={[0.38, 0.08, 0.2]} material={white}>
          <sphereGeometry args={[1, 20, 12]} />
        </mesh>
        <mesh position={[0, 0.7, -0.96]} material={wood}>
          <boxGeometry args={[1.08, 0.8, 0.06]} />
        </mesh>
      </group>
      <group position={[BED_AT[0] - 0.7, 0, BED_AT[2] - 0.75]}>
        <mesh position={[0, 0.22, 0]} material={wood}>
          <boxGeometry args={[0.32, 0.44, 0.32]} />
        </mesh>
        <mesh position={[0, 0.51, 0]} material={metal}>
          <boxGeometry args={[0.2, 0.12, 0.08]} />
        </mesh>
        <mesh position={[0, 0.51, 0.042]} material={clockMat}>
          <planeGeometry args={[0.17, 0.085]} />
        </mesh>
      </group>
    </group>
  );
};

export const Bowl: React.FC<{ position: V3; splash?: number }> = ({ position, splash = 0 }) => (
  <group position={position}>
    <mesh position={[0, 0.05, 0]}>
      <sphereGeometry args={[0.11, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
      <meshStandardMaterial color="#e9eef5" roughness={0.4} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.1, 24]} />
      <meshStandardMaterial color="#fbf7ee" roughness={0.3} />
    </mesh>
    {Array.from({ length: 10 }).map((_, i) => (
      <mesh key={i} position={[(hash(i) - 0.5) * 0.14, 0.055, (hash(i * 3) - 0.5) * 0.14]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.012, 0.006, 6, 10]} />
        <meshStandardMaterial color="#e3a23a" />
      </mesh>
    ))}
    {splash > 0 &&
      Array.from({ length: 14 }).map((_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const r = 0.05 + splash * 0.35;
        const y = 0.06 + Math.sin(Math.min(1, splash) * Math.PI) * (0.25 + hash(i) * 0.15);
        return (
          <mesh key={`s${i}`} position={[Math.cos(a) * r, y, Math.sin(a) * r]} scale={0.02 + 0.015 * hash(i * 5)}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color="#ffffff" roughness={0.2} transparent opacity={1 - splash * 0.6} />
          </mesh>
        );
      })}
  </group>
);

/** floating "Z" letters above a sleeper */
export const Zzz: React.FC<{ position: V3; t: number }> = ({ position, t }) => {
  const tex = useMemo(
    () =>
      drawTex("sleepZ", 128, 128, (g) => {
        g.clearRect(0, 0, 128, 128);
        g.fillStyle = "#ffffff";
        g.strokeStyle = "#1a1a2e";
        g.lineWidth = 10;
        g.font = "900 110px Inter, sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.strokeText("Z", 64, 68);
        g.fillText("Z", 64, 68);
      }),
    [],
  );
  return (
    <group position={position}>
      {[0, 1, 2].map((i) => {
        const life = (t * 0.6 + i / 3) % 1;
        return (
          <sprite key={i} position={[0.15 * Math.sin(life * 6 + i), life * 0.7, 0]} scale={0.1 + life * 0.12}>
            <spriteMaterial map={tex} transparent opacity={Math.sin(life * Math.PI)} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/** sparkles around a hallucination */
export const Sparkles: React.FC<{ position: V3; t: number; on: number }> = ({ position, t, on }) => (
  <group position={position}>
    {Array.from({ length: 16 }).map((_, i) => {
      const a = (i / 16) * Math.PI * 2 + t * 1.5;
      const r = 0.22 + 0.06 * Math.sin(t * 4 + i);
      return (
        <mesh key={i} position={[Math.cos(a) * r, 0.2 + 0.15 * Math.sin(a * 2 + t * 3), Math.sin(a) * r]} scale={0.012 + 0.008 * Math.sin(t * 9 + i)}>
          <sphereGeometry args={[1, 6, 6]} />
          <meshBasicMaterial color={i % 2 ? "#d68bff" : "#7fe0ff"} transparent opacity={on} />
        </mesh>
      );
    })}
  </group>
);
