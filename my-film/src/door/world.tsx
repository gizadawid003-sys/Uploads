import { useMemo } from "react";
import * as THREE from "three";
import { drawTex } from "../core/world";
import { V3, hash } from "../kit";

/* ============================ the cabin ============================
 * Pip scale (Pip ~0.94 tall). Cabin runs along x, nose at +x. Floor y=0, aisle at z=0.
 * The forward left door (L1) is in the -z wall at x=0, the seat rows start behind it (x<-0.7). */
export const CABIN_R = 1.25;
export const DOOR_Z = -1.05;
export const DOOR_W = 0.62;
export const DOOR_H = 1.32;
export const HANDLE: V3 = [0.12, 0.78, DOOR_Z + 0.09];

const wall = new THREE.MeshStandardMaterial({ color: "#e9e6df", roughness: 0.8, side: THREE.BackSide });
const panel = new THREE.MeshStandardMaterial({ color: "#d9d6cf", roughness: 0.7 });
const doorMat = new THREE.MeshStandardMaterial({ color: "#c9ccd1", roughness: 0.5, metalness: 0.2 });
const carpet = new THREE.MeshStandardMaterial({ color: "#3b4a6b", roughness: 1 });
const seatBlue = new THREE.MeshStandardMaterial({ color: "#1f5fa8", roughness: 0.75 });
const seatHead = new THREE.MeshStandardMaterial({ color: "#e8eef6", roughness: 0.8 });
const binMat = new THREE.MeshStandardMaterial({ color: "#f1efea", roughness: 0.6 });
const winMat = new THREE.MeshBasicMaterial({ color: "#a9d4ff" });
const darkMat = new THREE.MeshStandardMaterial({ color: "#2a2d33", roughness: 0.5, metalness: 0.4 });
const redMat = new THREE.MeshStandardMaterial({ color: "#e02b2b", roughness: 0.5 });

const Seat: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, 0.32, 0]} material={seatBlue}>
      <boxGeometry args={[0.36, 0.1, 0.36]} />
    </mesh>
    <mesh position={[-0.17, 0.62, 0]} rotation={[0, 0, 0.12]} material={seatBlue}>
      <boxGeometry args={[0.08, 0.62, 0.36]} />
    </mesh>
    <mesh position={[-0.15, 0.86, 0]} rotation={[0, 0, 0.12]} material={seatHead}>
      <boxGeometry args={[0.09, 0.16, 0.3]} />
    </mesh>
  </group>
);

/** the L1 door: a plug door with a big handle; `crack` opens it a little (it never really does) */
export const CabinDoor: React.FC<{ handle?: number; bulge?: number }> = ({ handle = 0, bulge = 0 }) => (
  <group position={[0, 0, DOOR_Z]}>
    {/* flat surround */}
    <mesh position={[0, 0.85, -0.03]} material={panel}>
      <boxGeometry args={[1.5, 1.7, 0.04]} />
    </mesh>
    <mesh position={[0, DOOR_H / 2 + 0.06, 0.005 + bulge * 0.01]} material={doorMat}>
      <boxGeometry args={[DOOR_W, DOOR_H, 0.05]} />
    </mesh>
    {/* door outline */}
    {[
      [0, DOOR_H + 0.06, DOOR_W + 0.04, 0.025],
      [0, 0.06, DOOR_W + 0.04, 0.025],
    ].map(([x, y, w, h], i) => (
      <mesh key={i} position={[x, y, 0.035]} material={darkMat}>
        <boxGeometry args={[w, h, 0.01]} />
      </mesh>
    ))}
    {[-1, 1].map((s) => (
      <mesh key={s} position={[(s * (DOOR_W + 0.02)) / 2, DOOR_H / 2 + 0.06, 0.035]} material={darkMat}>
        <boxGeometry args={[0.025, DOOR_H, 0.01]} />
      </mesh>
    ))}
    {/* window */}
    <mesh position={[0, 1.1, 0.033]} scale={[0.09, 0.12, 0.01]} material={winMat}>
      <sphereGeometry args={[1, 16, 12]} />
    </mesh>
    {/* the big lift handle */}
    <group position={[HANDLE[0], HANDLE[1], 0.06]} rotation={[0, 0, -0.9 * handle]}>
      <mesh position={[0, 0, 0.03]} material={darkMat}>
        <boxGeometry args={[0.05, 0.05, 0.08]} />
      </mesh>
      <mesh position={[-0.12, 0, 0.07]} material={redMat}>
        <boxGeometry args={[0.26, 0.045, 0.04]} />
      </mesh>
    </group>
    <mesh position={[-0.16, 0.5, 0.04]} material={redMat}>
      <boxGeometry args={[0.18, 0.06, 0.02]} />
    </mesh>
  </group>
);

/** a long cabin: `rows` seat rows behind the door, then fog */
export const Cabin: React.FC<{ rows?: number; seats?: boolean }> = ({ rows = 10, seats = true }) => {
  const len = rows * 0.62 + 3;
  return (
    <group>
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#fff8ee", "#6b6f78", 0.7]} />
      <directionalLight position={[2, 3, 2]} intensity={1.6} color="#fff6ea" />
      {/* ceiling light strips */}
      {[-0.55, 0.55].map((z) => (
        <mesh key={z} position={[-len / 2 + 1.5, 1.62, z]}>
          <boxGeometry args={[len, 0.02, 0.06]} />
          <meshBasicMaterial color="#fff7e6" />
        </mesh>
      ))}
      <mesh position={[-len / 2 + 1.5, 0.55, 0]} rotation={[0, 0, Math.PI / 2]} material={wall}>
        <cylinderGeometry args={[CABIN_R, CABIN_R, len, 48, 1, true]} />
      </mesh>
      <mesh position={[-len / 2 + 1.5, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} material={carpet}>
        <planeGeometry args={[len, 2.4]} />
      </mesh>
      {/* front bulkhead */}
      <mesh position={[1.4, 0.8, 0]} material={panel}>
        <boxGeometry args={[0.05, 2, 2.6]} />
      </mesh>
      {/* bins + windows + seats */}
      {Array.from({ length: rows }).map((_, i) => {
        const x = -0.75 - i * 0.62;
        return (
          <group key={i}>
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh position={[x, 1.38, s * 0.82]} rotation={[s * 0.35, 0, 0]} material={binMat}>
                  <boxGeometry args={[0.6, 0.3, 0.5]} />
                </mesh>
                <mesh position={[x, 0.82, s * 1.12]} rotation={[0, 0, 0]} scale={[0.08, 0.11, 0.02]} material={winMat}>
                  <sphereGeometry args={[1, 12, 10]} />
                </mesh>
                {seats && [0.3, 0.68].map((zz) => <Seat key={zz} position={[x, 0, s * zz]} />)}
              </group>
            ))}
          </group>
        );
      })}
      <CabinDoor />
    </group>
  );
};

/** a cheap little lemon for the crowd (the real Actors stand at the front) */
const lemonBody = new THREE.MeshStandardMaterial({ color: "#ffd23f", roughness: 0.5 });
const limb = new THREE.MeshStandardMaterial({ color: "#2a2a30", roughness: 0.6 });
const leaf = new THREE.MeshStandardMaterial({ color: "#58b043", roughness: 0.6 });
const eyeW = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.3 });
export const MiniLemon: React.FC<{ position: V3; lean?: number; phase?: number }> = ({ position, lean = 0.3, phase = 0 }) => (
  <group position={position}>
    <group rotation={[0, 0, lean + 0.05 * Math.sin(phase)]} position={[0, 0, 0]}>
      <mesh position={[0, 0.6, 0]} scale={[0.3, 0.32, 0.3]} material={lemonBody}>
        <sphereGeometry args={[1, 16, 12]} />
      </mesh>
      <mesh position={[0, 0.95, 0]} rotation={[0.3, 0, 0.5]} scale={[0.1, 0.02, 0.05]} material={leaf}>
        <sphereGeometry args={[1, 8, 6]} />
      </mesh>
      {[-0.1, 0.1].map((z) => (
        <mesh key={z} position={[0.24, 0.68, z]} scale={0.07} material={eyeW}>
          <sphereGeometry args={[1, 10, 8]} />
        </mesh>
      ))}
      {[-0.12, 0.12].map((z) => (
        <mesh key={`a${z}`} position={[0.35, 0.52, z]} rotation={[0, 0, Math.PI / 2 - 0.2]} material={limb}>
          <cylinderGeometry args={[0.022, 0.022, 0.4, 6]} />
        </mesh>
      ))}
    </group>
    {[-0.1, 0.1].map((z) => (
      <mesh key={`l${z}`} position={[-0.05, 0.16, z]} rotation={[0, 0, 0.3]} material={limb}>
        <cylinderGeometry args={[0.025, 0.025, 0.34, 6]} />
      </mesh>
    ))}
  </group>
);

/* ============================ the door diagram ============================
 * Top-down slice through the fuselage at the door. Wall ring of radius R in the xz plane;
 * the door hole is centred at angle -pi/2 (towards -z, i.e. up the screen when viewed from above). */
export const DiagramWall: React.FC<{ R: number; hole: number; door: number; push: number; hi: number; t: number }> = ({ R, hole, door, push, hi, t }) => {
  const doorR = R - 0.18 + push * 0.06;
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      {/* wall ring with a gap (ring is in xy; rotated to xz) */}
      <mesh>
        <ringGeometry args={[R - 0.06, R + 0.12, 128, 1, Math.PI / 2 + hole / 2, Math.PI * 2 - hole]} />
        <meshBasicMaterial color="#c7ccd6" />
      </mesh>
      {/* the door: an arc wider than the gap, sitting just inside */}
      <mesh>
        <ringGeometry args={[doorR - 0.06, doorR + 0.06, 64, 1, Math.PI / 2 - door / 2, door]} />
        <meshBasicMaterial color={hi > 0 ? "#ffd23f" : "#9aa3b2"} />
      </mesh>
      {/* stops where the door overlaps the frame */}
      {[-1, 1].map((s) => {
        const a = Math.PI / 2 + s * (hole / 2 + (door - hole) / 4);
        return (
          <mesh key={s} position={[Math.cos(a) * (R - 0.08), Math.sin(a) * (R - 0.08), 0.01]}>
            <circleGeometry args={[0.07 + 0.03 * hi * (0.5 + 0.5 * Math.sin(t * 12)), 20]} />
            <meshBasicMaterial color="#ff3b3b" transparent opacity={hi} />
          </mesh>
        );
      })}
      <mesh position={[0, 0, -0.01]}>
        <circleGeometry args={[R - 0.06, 96]} />
        <meshBasicMaterial color="#14325a" />
      </mesh>
    </group>
  );
};

/** air molecules: lots inside, few outside; inside ones bounce around */
export const Molecules: React.FC<{ R: number; t: number; n?: number }> = ({ R, t, n = 90 }) => (
  <group>
    {Array.from({ length: n }).map((_, i) => {
      const r = (R - 0.3) * Math.sqrt(hash(i * 3 + 1));
      const a = hash(i * 5 + 2) * Math.PI * 2 + t * (0.6 + hash(i) * 1.2) * (i % 2 ? 1 : -1);
      return (
        <mesh key={i} position={[Math.cos(a) * r, 0.02, Math.sin(a) * r]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.07, 12]} />
          <meshBasicMaterial color="#7fe0ff" />
        </mesh>
      );
    })}
    {Array.from({ length: 12 }).map((_, i) => {
      const r = R + 0.8 + hash(i * 7) * 3;
      const a = -Math.PI / 2 + (hash(i * 11) - 0.5) * 1.6 + t * 0.2;
      return (
        <mesh key={`o${i}`} position={[Math.cos(a) * r, 0.02, Math.sin(a) * r]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.06, 12]} />
          <meshBasicMaterial color="#7fe0ff" transparent opacity={0.5} />
        </mesh>
      );
    })}
  </group>
);

/* ============================ tarmac + cars ============================ */
const tarmacTex = () =>
  drawTex("doorTarmac", 512, 512, (g) => {
    g.fillStyle = "#5d6068";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3000; i++) {
      const v = 80 + Math.floor(hash(i) * 40);
      g.fillStyle = `rgba(${v},${v},${v + 4},0.35)`;
      g.fillRect(hash(i * 3) * 512, hash(i * 5) * 512, 2, 2);
    }
    g.fillStyle = "#f2c230";
    g.fillRect(250, 0, 12, 512);
  });
export const Tarmac: React.FC<{ y?: number }> = ({ y = 0 }) => {
  const mat = useMemo(() => {
    const t = tarmacTex().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(60, 60);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} material={mat} receiveShadow>
      <planeGeometry args={[400, 400]} />
    </mesh>
  );
};

const CAR_COLS = ["#e63946", "#2a9d8f", "#f4a261", "#457b9d", "#8d5bd6", "#f1f1f1"];
const glass = new THREE.MeshStandardMaterial({ color: "#1d2430", roughness: 0.1, metalness: 0.6 });
const tyreMat = new THREE.MeshStandardMaterial({ color: "#151619", roughness: 0.9 });
export const Car: React.FC<{ position: V3; rotation?: number; color?: string }> = ({ position, rotation = 0, color = "#e63946" }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    <mesh position={[0, 0.32, 0]} castShadow>
      <boxGeometry args={[2.2, 0.42, 1.0]} />
      <meshStandardMaterial color={color} roughness={0.35} metalness={0.3} />
    </mesh>
    <mesh position={[-0.15, 0.7, 0]} castShadow>
      <boxGeometry args={[1.2, 0.36, 0.9]} />
      <meshStandardMaterial color={color} roughness={0.35} metalness={0.3} />
    </mesh>
    <mesh position={[-0.15, 0.7, 0]} scale={[1.21, 0.28, 0.91]} material={glass}>
      <boxGeometry />
    </mesh>
    {[-0.72, 0.72].map((x) =>
      [-0.5, 0.5].map((z) => (
        <mesh key={`${x}${z}`} position={[x, 0.17, z]} rotation={[Math.PI / 2, 0, 0]} material={tyreMat}>
          <cylinderGeometry args={[0.17, 0.17, 0.12, 16]} />
        </mesh>
      )),
    )}
  </group>
);
export const carColor = (i: number) => CAR_COLS[i % CAR_COLS.length];

/* ============================ the jet's door (jet-local coords of glide/Jet) ============================
 * L1 door on the left (-z) side, just behind the cockpit. Plus an overwing exit for the real story. */
const hole = new THREE.MeshBasicMaterial({ color: "#07080b" });
const jetDoor = new THREE.MeshPhysicalMaterial({ color: "#eef1f4", roughness: 0.35, clearcoat: 0.6 });
export const JetDoorL1: React.FC<{ open: number }> = ({ open }) => (
  <group position={[3.2, 0.02, -0.6]}>
    <mesh position={[0, 0, -0.006]} material={hole}>
      <boxGeometry args={[0.295, 0.585, 0.01]} />
    </mesh>
    {/* hinged at its front edge, swings out and forward */}
    <group position={[0.135, 0, 0]} rotation={[0, open * 1.9, 0]}>
      <mesh position={[-0.135, 0, -0.012]} material={jetDoor}>
        <boxGeometry args={[0.27, 0.56, 0.02]} />
      </mesh>
    </group>
  </group>
);
export const JetExitOpen: React.FC = () => (
  <mesh position={[-0.35, 0.08, -0.6]} material={hole}>
    <boxGeometry args={[0.2, 0.34, 0.012]} />
  </mesh>
);

/** the evacuation slide: from the L1 sill down to the ground, inflating along its length */
const slideMat = new THREE.MeshStandardMaterial({ color: "#ffc21a", roughness: 0.55 });
export const SLIDE = { top: [3.2, -0.26, -0.62] as V3, len: 2.7, angle: 0.36 };
export const Slide: React.FC<{ k: number }> = ({ k }) => {
  if (k <= 0) return null;
  const L = SLIDE.len * k;
  return (
    <group position={SLIDE.top} rotation={[-SLIDE.angle, 0, 0]}>
      {/* runs along -z, tilted down */}
      <mesh position={[0, -0.02, -L / 2]} material={slideMat}>
        <boxGeometry args={[0.36, 0.05, L]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.2, 0.04, -L / 2]} rotation={[Math.PI / 2, 0, 0]} material={slideMat}>
          <cylinderGeometry args={[0.06, 0.06, L, 14]} />
        </mesh>
      ))}
    </group>
  );
};
/** point on the slide at fraction u (0 top -> 1 bottom), in jet-local coords */
export const slidePoint = (u: number): V3 => {
  const d = SLIDE.len * u;
  return [SLIDE.top[0], SLIDE.top[1] - Math.sin(SLIDE.angle) * d + 0.06, SLIDE.top[2] - Math.cos(SLIDE.angle) * d];
};
