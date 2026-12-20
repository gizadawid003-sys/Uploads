import { useMemo } from "react";
import * as THREE from "three";
import { drawTex } from "../core/world";
import { V3, hash } from "../kit";

/* ============================ the jet ============================
 * A generic twin-engine airliner (original livery: white, teal cheatline, a tangerine on the tail).
 * Nose points +x, up is +y, right wing is -z. About 10.4 units long. */
const white = new THREE.MeshPhysicalMaterial({ color: "#f4f6f8", roughness: 0.35, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.3 });
const grey = new THREE.MeshStandardMaterial({ color: "#c3c8cf", roughness: 0.45, metalness: 0.5 });
const teal = new THREE.MeshStandardMaterial({ color: "#11a3a8", roughness: 0.4 });
const orange = new THREE.MeshStandardMaterial({ color: "#ff7a00", roughness: 0.45 });
const dark = new THREE.MeshStandardMaterial({ color: "#0b0e14", roughness: 0.15, metalness: 0.6 });
const inner = new THREE.MeshStandardMaterial({ color: "#1a1d23", roughness: 0.6, side: THREE.DoubleSide });
const fanMat = new THREE.MeshStandardMaterial({ color: "#8d939c", roughness: 0.3, metalness: 0.9 });
const tyre = new THREE.MeshStandardMaterial({ color: "#16171a", roughness: 0.85 });

const fuselageGeo = (() => {
  // profile (radius, x) from tail to nose, lathed around x
  const pr: [number, number][] = [
    [0.02, -5.3], [0.16, -5.15], [0.32, -4.6], [0.5, -3.7], [0.6, -2.8], [0.6, 3.4], [0.57, 3.95], [0.49, 4.45], [0.36, 4.85], [0.2, 5.1], [0.02, 5.22],
  ];
  const g = new THREE.LatheGeometry(pr.map(([r, x]) => new THREE.Vector2(r, x)), 48);
  g.rotateZ(-Math.PI / 2); // lathe axis y -> x
  return g;
})();
const wingGeo = (() => {
  const s = new THREE.Shape();
  // in (x, z) with z outwards: root chord at z=0.45, tip at z=5.4, swept back
  s.moveTo(1.0, 0.45);
  s.lineTo(-1.55, 5.4);
  s.lineTo(-2.25, 5.4);
  s.lineTo(-1.75, 1.9);
  s.lineTo(-1.55, 0.45);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  g.rotateX(Math.PI / 2); // shape y -> -z... keep z as span
  return g;
})();
const finGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(-3.0, 0.45);
  s.lineTo(-4.75, 2.55);
  s.lineTo(-5.45, 2.55);
  s.lineTo(-5.05, 0.3);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
  g.translate(0, 0, -0.04);
  return g;
})();
const stabGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(-4.2, 0.15);
  s.lineTo(-5.0, 2.1);
  s.lineTo(-5.4, 2.1);
  s.lineTo(-5.2, 0.15);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
  g.rotateX(Math.PI / 2);
  return g;
})();
const tailTex = () =>
  drawTex("glideTail", 256, 256, (g) => {
    g.fillStyle = "#11a3a8";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#ff7a00";
    g.beginPath();
    g.arc(128, 140, 62, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#3f9a2e";
    g.beginPath();
    g.ellipse(150, 70, 30, 14, -0.5, 0, Math.PI * 2);
    g.fill();
  });

const Engine: React.FC<{ fan: number; smoke: number; t: number }> = ({ fan, smoke, t }) => (
  <group>
    <mesh rotation={[0, 0, Math.PI / 2]} material={white}>
      <cylinderGeometry args={[0.3, 0.36, 1.5, 32, 1, true]} />
    </mesh>
    <mesh rotation={[0, 0, Math.PI / 2]} material={inner} scale={0.97}>
      <cylinderGeometry args={[0.3, 0.36, 1.5, 32, 1, true]} />
    </mesh>
    <mesh position={[0.75, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={grey}>
      <torusGeometry args={[0.35, 0.035, 10, 32]} />
    </mesh>
    {/* fan: spinner + blades (they stop when the engine dies) */}
    <group position={[0.55, 0, 0]} rotation={[fan, 0, 0]}>
      <mesh rotation={[0, 0, -Math.PI / 2]} material={dark}>
        <coneGeometry args={[0.1, 0.22, 20]} />
      </mesh>
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i} rotation={[(i / 14) * Math.PI * 2, 0, 0]} material={fanMat}>
          <boxGeometry args={[0.02, 0.62, 0.07]} />
        </mesh>
      ))}
    </group>
    <mesh position={[-0.85, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={grey}>
      <coneGeometry args={[0.16, 0.4, 20]} />
    </mesh>
    {smoke > 0 &&
      Array.from({ length: 9 }).map((_, i) => {
        const life = (t * 0.9 + i / 9) % 1;
        return (
          <mesh key={i} position={[-0.9 - life * 4.5, 0.05 * Math.sin(i * 3), 0.1 * Math.cos(i * 2)]} scale={0.12 + life * 0.55}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial attach="material" color="#4d5258" roughness={1} transparent depthWrite={false} opacity={smoke * 0.6 * (1 - life)} />
          </mesh>
        );
      })}
  </group>
);

/** the little emergency propeller (ram air turbine) that drops out of the belly */
const ratStrut = new THREE.MeshStandardMaterial({ color: "#3a3f46", roughness: 0.6 });
const ratBlade = new THREE.MeshStandardMaterial({ color: "#ffb000", roughness: 0.5 });
const Rat: React.FC<{ out: number; spin: number }> = ({ out, spin }) => (
  <group rotation={[0, 0, -Math.PI / 2 + out * (Math.PI / 2)]}>
    <mesh position={[0, -0.3, 0]} material={ratStrut}>
      <boxGeometry args={[0.07, 0.6, 0.07]} />
    </mesh>
    <group position={[0.07, -0.6, 0]} rotation={[spin, 0, 0]}>
      <mesh rotation={[0, 0, -Math.PI / 2]} material={orange}>
        <coneGeometry args={[0.07, 0.16, 12]} />
      </mesh>
      {[0, Math.PI].map((a) => (
        <mesh key={a} rotation={[a, 0, 0]} position={[0, 0, 0]}>
          <mesh position={[0, 0.2, 0]} material={ratBlade}>
            <boxGeometry args={[0.02, 0.4, 0.08]} />
          </mesh>
        </mesh>
      ))}
    </group>
    {out > 0.9 && (
      <mesh position={[0.08, -0.6, 0]} rotation={[0, Math.PI / 2, 0]}>
        <circleGeometry args={[0.42, 40]} />
        <meshBasicMaterial color="#ffd060" transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    )}
  </group>
);

const Gear: React.FC<{ position: V3; down: number; twin?: boolean }> = ({ position, down, twin = true }) => (
  <group position={position} rotation={[0, 0, (1 - down) * 1.4]}>
    <mesh position={[0, -0.25, 0]} material={grey}>
      <cylinderGeometry args={[0.035, 0.035, 0.5, 10]} />
    </mesh>
    {(twin ? [-0.09, 0.09] : [0]).map((z) => (
      <mesh key={z} position={[0, -0.5, z]} rotation={[Math.PI / 2, 0, 0]} material={tyre}>
        <cylinderGeometry args={[0.13, 0.13, 0.09, 20]} />
      </mesh>
    ))}
  </group>
);

export const Jet: React.FC<{
  position?: V3;
  rotation?: V3;
  s?: number;
  t: number;
  fanAngle?: number;
  smoke?: number;
  rat?: number; // 0..1 deployed
  gear?: number; // 0..1 down
}> = ({ position = [0, 0, 0], rotation = [0, 0, 0], s = 1, t, fanAngle, smoke = 0, rat = 0, gear = 0 }) => {
  const fan = fanAngle ?? t * 40;
  const tail = useMemo(() => new THREE.MeshStandardMaterial({ map: tailTex(), roughness: 0.4 }), []);
  return (
    <group position={position} rotation={rotation} scale={s}>
      <mesh geometry={fuselageGeo} material={white} castShadow />
      {/* teal cheatline + belly */}
      <mesh position={[0.3, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={teal}>
        <cylinderGeometry args={[0.604, 0.604, 6.2, 48, 1, true, Math.PI * 1.12, Math.PI * 0.76]} />
      </mesh>
      {/* cockpit windows */}
      {[-1, 1].map((side) =>
        [0, 1, 2].map((i) => (
          <mesh key={`${side}${i}`} position={[4.6 - i * 0.2, 0.27 - i * 0.01, side * (0.34 + i * 0.06)]} rotation={[0, side * (0.55 - i * 0.18), 0]} material={dark}>
            <boxGeometry args={[0.17, 0.12, 0.012]} />
          </mesh>
        )),
      )}
      {/* cabin windows */}
      {[-1, 1].map((side) =>
        Array.from({ length: 24 }).map((_, i) => (
          <mesh key={`${side}w${i}`} position={[3.2 - i * 0.26, 0.17, side * 0.6]} scale={[0.065, 0.085, 0.02]} material={dark}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        )),
      )}
      {/* wings (with a little dihedral) + winglets */}
      {[1, -1].map((side) => (
        <group key={side} position={[0, -0.32, 0]} scale={[1, 1, side]} rotation={[side * 0.07, 0, 0]}>
          <mesh geometry={wingGeo} material={white} castShadow />
          <mesh position={[-2.05, 0.28, 5.38]} rotation={[0.2, 0, 0]} material={teal}>
            <boxGeometry args={[0.55, 0.55, 0.04]} />
          </mesh>
          <group position={[0.75, -0.42, 1.95]}>
            <mesh position={[-0.35, 0.28, 0]} material={grey}>
              <boxGeometry args={[0.8, 0.25, 0.07]} />
            </mesh>
            <Engine fan={fan + side} smoke={smoke} t={t + side * 0.37} />
          </group>
        </group>
      ))}
      <mesh geometry={finGeo} material={tail} />
      {[1, -1].map((side) => (
        <mesh key={side} geometry={stabGeo} material={white} position={[0, 0.25, 0]} scale={[1, 1, side]} />
      ))}
      <group position={[0.2, -0.56, -0.3]}>
        <Rat out={rat} spin={t * 30 * rat} />
      </group>
      {gear > 0 && (
        <>
          <Gear position={[-0.6, -0.55, 0.85]} down={gear} />
          <Gear position={[-0.6, -0.55, -0.85]} down={gear} />
          <Gear position={[3.9, -0.5, 0]} down={gear} twin />
        </>
      )}
    </group>
  );
};

/* ============================ the cockpit ============================
 * Crew face +z. Captain (Pip) at +x, first officer (Lemon) at -x. Floor at y=0. */
const panelTex = (alarm: boolean) =>
  drawTex("glidePanel" + alarm, 512, 256, (g) => {
    g.fillStyle = "#121418";
    g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 4; i++) {
      const x = 20 + i * 124;
      g.fillStyle = "#04060a";
      g.fillRect(x, 40, 108, 120);
      if (i === 1 || i === 2) {
        g.fillStyle = alarm ? "#ff2a2a" : "#1a8f3a";
        g.font = "bold 22px Inter, sans-serif";
        g.textAlign = "center";
        g.fillText(alarm ? "ENG 1 FAIL" : "ENG 1", x + 54, 85);
        g.fillText(alarm ? "ENG 2 FAIL" : "ENG 2", x + 54, 125);
      } else {
        const grd = g.createLinearGradient(0, 40, 0, 160);
        grd.addColorStop(0, "#2f7bd8");
        grd.addColorStop(0.5, "#2f7bd8");
        grd.addColorStop(0.5, "#8a5a2b");
        grd.addColorStop(1, "#8a5a2b");
        g.fillStyle = grd;
        g.fillRect(x + 6, 46, 96, 108);
        g.strokeStyle = "#ffd23f";
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x + 30, 100);
        g.lineTo(x + 78, 100);
        g.stroke();
      }
    }
    for (let i = 0; i < 30; i++) {
      g.fillStyle = hash(i) > 0.7 ? "#ffb000" : "#3a3f48";
      g.fillRect(20 + (i % 15) * 32, 180 + Math.floor(i / 15) * 30, 20, 14);
    }
  });
const overheadTex = () =>
  drawTex("glideOverhead", 512, 256, (g) => {
    g.fillStyle = "#2b2f36";
    g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 90; i++) {
      const x = 16 + (i % 15) * 33;
      const y = 16 + Math.floor(i / 15) * 40;
      g.fillStyle = "#14161a";
      g.fillRect(x, y, 24, 26);
      g.fillStyle = hash(i * 7) > 0.75 ? "#ffffff" : hash(i * 3) > 0.85 ? "#39d0ff" : "#555b66";
      g.fillRect(x + 4, y + 18, 16, 4);
    }
  });
const seatMat = new THREE.MeshStandardMaterial({ color: "#2a2d33", roughness: 0.8 });
const wallMat = new THREE.MeshStandardMaterial({ color: "#7d8490", roughness: 0.7 });
const skyWin = new THREE.MeshBasicMaterial({ color: "#bfe3ff" });

export const Yoke: React.FC = () => (
  <group>
    <mesh material={dark} position={[0, -0.04, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.022, 0.022, 0.12, 10]} />
    </mesh>
    <mesh material={dark}>
      <boxGeometry args={[0.34, 0.035, 0.035]} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} material={dark} position={[s * 0.17, 0.05, 0]}>
        <boxGeometry args={[0.035, 0.13, 0.04]} />
      </mesh>
    ))}
  </group>
);

export const Cockpit: React.FC<{ t: number; alarm: number }> = ({ t, alarm }) => {
  const flash = alarm * (Math.sin(t * 9) > 0 ? 1 : 0.15);
  const panel = useMemo(() => [new THREE.MeshBasicMaterial({ map: panelTex(false) }), new THREE.MeshBasicMaterial({ map: panelTex(true) })], []);
  const over = useMemo(() => new THREE.MeshStandardMaterial({ map: overheadTex(), roughness: 0.6, emissive: "#ffffff", emissiveIntensity: 0.15, emissiveMap: overheadTex() }), []);
  return (
    <group>
      <ambientLight intensity={0.35} />
      <directionalLight position={[0.5, 2.5, 3]} intensity={2.2} color="#fff6ea" />
      <pointLight position={[0, 1.0, 0.9]} intensity={1.6} distance={3} color="#cfe6ff" />
      {/* master caution: red flash on the faces */}
      <pointLight position={[0, 1.25, 0.75]} intensity={6 * flash} distance={2.6} color="#ff2020" />
      {/* floor, rear wall, ceiling, side walls with windows */}
      <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={seatMat}>
        <planeGeometry args={[3, 3]} />
      </mesh>
      <mesh position={[0, 1, -0.75]} material={wallMat}>
        <boxGeometry args={[2.4, 2.2, 0.05]} />
      </mesh>
      <mesh position={[0, 1.75, -0.05]} rotation={[0.35, 0, 0]} material={over}>
        <boxGeometry args={[1.3, 0.05, 1.1]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 1.0, 1, 0]} material={wallMat}>
            <boxGeometry args={[0.05, 2.2, 2]} />
          </mesh>
          <mesh position={[s * 0.97, 1.22, 0.25]} material={skyWin}>
            <planeGeometry args={[0.01, 0.01]} />
          </mesh>
          <mesh position={[s * 0.97, 1.2, 0.22]} rotation={[0, -s * Math.PI / 2, 0]} material={skyWin}>
            <planeGeometry args={[0.6, 0.35]} />
          </mesh>
          {/* seats */}
          <group position={[s * 0.42, 0, -0.2]}>
            <mesh position={[0, 0.38, 0]} material={seatMat}>
              <boxGeometry args={[0.5, 0.12, 0.5]} />
            </mesh>
            <mesh position={[0, 0.9, -0.26]} rotation={[-0.12, 0, 0]} material={seatMat}>
              <boxGeometry args={[0.52, 0.95, 0.1]} />
            </mesh>
            <mesh position={[0, 1.45, -0.3]} material={seatMat}>
              <boxGeometry args={[0.3, 0.2, 0.1]} />
            </mesh>
          </group>
        </group>
      ))}
      {/* the glareshield + displays (camera sits just above them, looking back) */}
      <mesh position={[0, 0.5, 0.6]} rotation={[0.5, Math.PI, 0]} material={panel[alarm > 0 ? 1 : 0]}>
        <planeGeometry args={[1.7, 0.45]} />
      </mesh>
      <mesh position={[0, 0.7, 0.72]} material={seatMat}>
        <boxGeometry args={[1.9, 0.06, 0.3]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.62, 0.76, 0.68]}>
          <boxGeometry args={[0.12, 0.05, 0.05]} />
          <meshBasicMaterial color={flash > 0.5 ? "#ff3030" : "#4a1010"} />
        </mesh>
      ))}
    </group>
  );
};

/* ============================ skies + ground ============================ */
const deckTex = () =>
  drawTex("glideDeck", 1024, 1024, (g) => {
    g.fillStyle = "#dfe9f5";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 900; i++) {
      const x = hash(i) * 1024;
      const y = hash(i * 3 + 1) * 1024;
      const r = 20 + hash(i * 5 + 2) * 70;
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      const v = 235 + Math.floor(hash(i * 7) * 20);
      grd.addColorStop(0, `rgba(${v},${v},${v + 5},0.9)`);
      grd.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grd;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 160; i++) {
      const x = hash(i * 11) * 1024;
      const y = hash(i * 13 + 4) * 1024;
      g.fillStyle = "rgba(150,170,200,0.12)";
      g.beginPath();
      g.ellipse(x, y, 40 + hash(i) * 60, 12 + hash(i * 2) * 20, 0, 0, Math.PI * 2);
      g.fill();
    }
  });
/** a flat sea of cloud far below the cruising jet */
export const CloudDeck: React.FC<{ y: number; scroll?: number }> = ({ y, scroll = 0 }) => {
  const mat = useMemo(() => {
    const t = deckTex().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(30, 30);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 1 });
  }, []);
  if (mat.map) mat.map.offset.set(scroll, 0);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} material={mat}>
      <planeGeometry args={[6000, 6000]} />
    </mesh>
  );
};

const seaTex = () =>
  drawTex("glideSea", 512, 512, (g) => {
    g.fillStyle = "#1d5f8c";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = hash(i) > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(0,30,60,0.15)";
      g.fillRect(hash(i * 3) * 512, hash(i * 5) * 512, 6 + hash(i * 7) * 18, 2);
    }
  });
export const Sea: React.FC<{ y?: number; scroll?: number }> = ({ y = 0, scroll = 0 }) => {
  const mat = useMemo(() => {
    const t = seaTex().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(400, 400);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.25, metalness: 0.2 });
  }, []);
  if (mat.map) mat.map.offset.set(scroll, 0);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} material={mat}>
      <planeGeometry args={[8000, 8000]} />
    </mesh>
  );
};

const runwayTex = () =>
  drawTex("glideRunway", 128, 1024, (g) => {
    g.fillStyle = "#2c2e33";
    g.fillRect(0, 0, 128, 1024);
    g.fillStyle = "#e9e9e9";
    for (let y = 0; y < 1024; y += 64) g.fillRect(61, y, 6, 34);
    g.fillRect(4, 0, 4, 1024);
    g.fillRect(120, 0, 4, 1024);
    for (let i = 0; i < 8; i++) g.fillRect(14 + i * 13, 980, 7, 40);
  });
/** an island with a runway along x (runway centre at the group origin, top at y=0) */
export const Island: React.FC<{ position: V3; s?: number }> = ({ position, s = 1 }) => {
  const rw = useMemo(() => new THREE.MeshStandardMaterial({ map: runwayTex(), roughness: 0.9 }), []);
  return (
    <group position={position} scale={s}>
      <mesh position={[0, -1.2, 0]} scale={[60, 1.2, 26]}>
        <sphereGeometry args={[1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#4f8a3c" roughness={1} />
      </mesh>
      <mesh position={[-22, 1.5, -12]} scale={[16, 6, 10]}>
        <sphereGeometry args={[1, 24, 12]} />
        <meshStandardMaterial color="#3c7230" roughness={1} flatShading />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} material={rw}>
        <planeGeometry args={[3.2, 70]} />
      </mesh>
    </group>
  );
};

/** a glowing ring on the ground: how far you can glide */
export const RangeRing: React.FC<{ r: number; y: number; opacity?: number }> = ({ r, y, opacity = 1 }) => (
  <group position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
    <mesh>
      <ringGeometry args={[r * 0.97, r, 96]} />
      <meshBasicMaterial color="#39f0ff" transparent opacity={opacity} />
    </mesh>
    <mesh>
      <circleGeometry args={[r * 0.97, 96]} />
      <meshBasicMaterial color="#39f0ff" transparent opacity={0.12 * opacity} depthWrite={false} />
    </mesh>
  </group>
);

/** a dashed line between two points (the glide path) */
export const Dashes: React.FC<{ a: V3; b: V3; n?: number; k?: number; color?: string; w?: number }> = ({ a, b, n = 30, k = 1, color = "#ffd23f", w = 0.12 }) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize());
  return (
    <group position={a} quaternion={q}>
      {Array.from({ length: Math.floor(n * k) }).map((_, i) => (
        <mesh key={i} position={[(i + 0.25) * (len / n), 0, 0]}>
          <boxGeometry args={[(len / n) * 0.55, w, w]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
};
