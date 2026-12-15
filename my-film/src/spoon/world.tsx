/* Props for "What if you had a teaspoon of neutron star?" */
import { useMemo } from "react";
import * as THREE from "three";
import { drawTex } from "../core/world";
import { rng } from "../hop/materials";
import type { V3 } from "../kit";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/* ---------------- glow sprite (soft radial), shared ---------------- */
export const glowTex = () =>
  drawTex("spoonGlow", 256, 256, (g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.18, "rgba(200,230,255,0.75)");
    r.addColorStop(0.5, "rgba(120,180,255,0.22)");
    r.addColorStop(1, "rgba(80,140,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
  });
export const Glow: React.FC<{ position?: V3; size: number; color?: string; opacity?: number }> = ({ position = [0, 0, 0], size, color = "#bfe0ff", opacity = 1 }) => (
  <sprite position={position} scale={[size, size, 1]}>
    <spriteMaterial map={glowTex()} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
  </sprite>
);

/* ---------------- the teaspoon: bowl at +x, lying flat; about 0.3 long ---------------- */
const bowlGeo = (() => {
  const g = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  g.scale(0.07, 0.03, 0.05);
  g.translate(0, 0.03, 0);
  return g;
})();
const handleGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.008);
  s.lineTo(0.2, -0.016);
  s.quadraticCurveTo(0.235, 0, 0.2, 0.016);
  s.lineTo(0, 0.008);
  s.lineTo(0, -0.008);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 16 });
  g.rotateX(Math.PI / 2);
  g.rotateZ(0.12); // the handle rises a little towards its end
  g.rotateY(Math.PI);
  g.translate(-0.06, 0.03, 0);
  return g;
})();
/** glow 0..1 = how hot the white-blue light is; swell 0..1 = about to blow (bulges, shakes) */
export const Spoon: React.FC<{ glow?: number; swell?: number; t?: number; halo?: number }> = ({ glow = 0.6, swell = 0, t = 0, halo = 1 }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#dfeeff", metalness: 0.85, roughness: 0.18, emissive: new THREE.Color("#79b6ff") }), []);
  mat.emissiveIntensity = 0.35 + glow * 1.6 + swell * 4;
  const pulse = 1 + swell * (0.25 + 0.12 * Math.sin(t * 40));
  const jit: V3 = swell > 0 ? [0.006 * swell * Math.sin(t * 77), 0.004 * swell * Math.sin(t * 91), 0.006 * swell * Math.sin(t * 83)] : [0, 0, 0];
  return (
    <group position={jit}>
      <mesh geometry={bowlGeo} material={mat} position={[0.06, 0, 0]} scale={[pulse, pulse * (1 + swell * 0.4), pulse]} castShadow />
      <mesh geometry={handleGeo} material={mat} castShadow />
      {halo > 0 && <Glow position={[0.04, 0.05, 0]} size={(0.55 + glow * 0.5 + swell * 2.2) * halo} opacity={0.55 + swell * 0.45} />}
    </group>
  );
};

/* ---------------- a table that snaps in a V under the spoon ---------------- */
const wood = new THREE.MeshStandardMaterial({ color: "#b8743c", roughness: 0.45 });
const woodEnd = new THREE.MeshStandardMaterial({ color: "#e8c08a", roughness: 0.7 });
export const TABLE_H = 0.5;
export const TABLE_W = 1.4;
/** brk 0..1 snaps the top in the middle; bow 0..1 a strained sag before it goes */
export const BreakTable: React.FC<{ position: V3; brk: number; bow?: number; age?: number }> = ({ position, brk, bow = 0, age = -1 }) => {
  const W = TABLE_W;
  const D = 0.8;
  const H = TABLE_H;
  const a = 0.75 * brk + 0.04 * bow;
  const half = (side: number) => (
    <group position={[side * (W / 2 - 0.08), H - 0.02, 0]} rotation={[0, 0, side * a]}>
      <mesh material={wood} position={[-side * (W / 4 - 0.04), 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[W / 2 + 0.08, 0.05, D]} />
      </mesh>
      {brk > 0 && (
        <mesh material={woodEnd} position={[-side * (W / 2 - 0.04), 0, 0]}>
          <boxGeometry args={[0.02, 0.052, D * 0.98]} />
        </mesh>
      )}
    </group>
  );
  return (
    <group position={position}>
      {half(1)}
      {half(-1)}
      {[
        [W / 2 - 0.08, D / 2 - 0.08],
        [-W / 2 + 0.08, D / 2 - 0.08],
        [W / 2 - 0.08, -D / 2 + 0.08],
        [-W / 2 + 0.08, -D / 2 + 0.08],
      ].map(([x, z], i) => (
        <mesh key={i} material={wood} position={[x + Math.sign(x) * 0.06 * brk, (H - 0.04) / 2, z]} rotation={[0, 0, Math.sign(x) * -0.12 * brk]} castShadow>
          <cylinderGeometry args={[0.035, 0.025, H - 0.04, 16]} />
        </mesh>
      ))}
      {age >= 0 && <Splinters age={age} at={[0, H, 0]} />}
    </group>
  );
};

/** wood shards thrown out of the break; age = seconds since the snap */
const SPL = (() => {
  const r = rng(77);
  return Array.from({ length: 40 }).map(() => ({ v: [(r() - 0.5) * 3.2, 1 + r() * 2.6, (r() - 0.5) * 2.6] as V3, s: 0.02 + r() * 0.05, spin: (r() - 0.5) * 30, l: 2 + r() * 4 }));
})();
export const Splinters: React.FC<{ age: number; at: V3 }> = ({ age, at }) => {
  if (age < 0 || age > 2.2) return null;
  return (
    <group position={at}>
      {SPL.map((p, i) => {
        const y = p.v[1] * age - 4.9 * age * age;
        if (at[1] + y < 0.01) return null;
        return (
          <mesh key={i} material={i % 3 ? wood : woodEnd} position={[p.v[0] * age, y, p.v[2] * age]} rotation={[p.spin * age, p.spin * age * 0.7, 0.3]} scale={[p.s * p.l, p.s * 0.5, p.s]}>
            <boxGeometry args={[1, 1, 1]} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ---------------- the hole it leaves in the floor ---------------- */
const crackTex = () =>
  drawTex("spoonCracks", 512, 512, (g) => {
    const r = rng(12);
    g.clearRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(20,10,5,0.9)";
    g.lineCap = "round";
    for (let i = 0; i < 14; i++) {
      let x = 256;
      let y = 256;
      let a = (i / 14) * Math.PI * 2 + r() * 0.3;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 9; s++) {
        a += (r() - 0.5) * 0.7;
        x += Math.cos(a) * (14 + r() * 18);
        y += Math.sin(a) * (14 + r() * 18);
        g.lineTo(x, y);
        g.lineWidth = Math.max(1.5, 7 - s * 0.7);
      }
      g.stroke();
    }
  });
export const FloorHole: React.FC<{ position: V3; open: number; glow: number }> = ({ position, open, glow }) => {
  if (open <= 0) return null;
  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} scale={0.3 + 1.1 * clamp01(open * 1.5)}>
        <planeGeometry args={[1.6, 1.6]} />
        <meshBasicMaterial map={crackTex()} transparent depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <circleGeometry args={[0.11 * clamp01(open * 3), 32]} />
        <meshBasicMaterial color="#050302" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.007, 0]}>
        <ringGeometry args={[0.1 * clamp01(open * 3), 0.13 * clamp01(open * 3), 40]} />
        <meshBasicMaterial color="#ffb060" transparent opacity={0.9 * glow} toneMapped={false} />
      </mesh>
      <Glow position={[0, 0.05, 0]} size={0.6 * glow} color="#ff9a40" opacity={glow} />
    </group>
  );
};

/* ---------------- a neutron star: tiny, white-blue, spinning beams ---------------- */
const beamMat = new THREE.MeshBasicMaterial({ color: "#a8d8ff", transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
const surfTex = () =>
  drawTex("nsSurf", 512, 256, (g) => {
    const r = rng(3);
    g.fillStyle = "#cfe6ff";
    g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.35)" : "rgba(90,140,230,0.25)";
      g.beginPath();
      g.arc(r() * 512, r() * 256, 4 + r() * 22, 0, Math.PI * 2);
      g.fill();
    }
  });
export const NeutronStar: React.FC<{ t: number; position?: V3; r?: number }> = ({ t, position = [0, 0, 0], r = 1 }) => (
  <group position={position}>
    <group rotation={[0.35, 0, 0.25]}>
      <group rotation={[0, t * 6, 0]}>
        <mesh>
          <sphereGeometry args={[r, 64, 32]} />
          <meshBasicMaterial map={surfTex()} color="#e8f4ff" toneMapped={false} />
        </mesh>
        {/* beams from the magnetic poles, tipped off the spin axis */}
        <group rotation={[0, 0, 0.5]}>
          {[1, -1].map((s) => (
            <mesh key={s} material={beamMat} position={[0, s * r * 6, 0]} rotation={[s > 0 ? 0 : Math.PI, 0, 0]}>
              <coneGeometry args={[r * 1.1, r * 10, 32, 1, true]} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
    <Glow size={r * 7} color="#9fd0ff" opacity={0.9} />
    <Glow size={r * 18} color="#5a8cff" opacity={0.35} />
  </group>
);

/* ---------------- the seesaw for "more than every human" ---------------- */
const plankMat = new THREE.MeshStandardMaterial({ color: "#e0412f", roughness: 0.5 });
const steel = new THREE.MeshStandardMaterial({ color: "#3a4150", roughness: 0.4, metalness: 0.6 });
export const SEESAW_L = 6.4;
export const Seesaw: React.FC<{ tilt: number; children?: React.ReactNode; left?: React.ReactNode; right?: React.ReactNode }> = ({ tilt, left, right }) => (
  <group>
    <mesh material={steel} position={[0, 0.55, 0]} rotation={[0, Math.PI / 4, 0]}>
      <coneGeometry args={[0.7, 1.1, 4]} />
    </mesh>
    <group position={[0, 1.12, 0]} rotation={[0, 0, -tilt]}>
      <mesh material={plankMat} castShadow receiveShadow>
        <boxGeometry args={[SEESAW_L, 0.14, 1.4]} />
      </mesh>
      <group position={[-SEESAW_L / 2 + 0.9, 0.07, 0]}>{left}</group>
      <group position={[SEESAW_L / 2 - 0.5, 0.07, 0]}>{right}</group>
    </group>
  </group>
);

/* ---------------- the blast: fireball dome + mushroom cap + shock ring ---------------- */
const fireTex = () =>
  drawTex("spoonFire", 512, 512, (g) => {
    const r = rng(41);
    g.fillStyle = "#ff8a1a";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 500; i++) {
      const c = r();
      g.fillStyle = c > 0.66 ? "rgba(255,236,160,0.5)" : c > 0.33 ? "rgba(255,90,10,0.5)" : "rgba(120,30,5,0.35)";
      g.beginPath();
      g.arc(r() * 512, r() * 512, 8 + r() * 40, 0, Math.PI * 2);
      g.fill();
    }
  });
export const Fireball: React.FC<{ t: number; age: number; position: V3; s: number }> = ({ t, age, position, s }) => {
  if (age < 0) return null;
  const k = 1 - Math.exp(-age * 1.1);
  const tex = fireTex();
  const R = s * (0.25 + 0.75 * k);
  const rise = s * 1.6 * k;
  return (
    <group position={position}>
      {/* the dome */}
      <mesh scale={[R, R * 0.8, R]} rotation={[0, t * 0.2, 0]}>
        <sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial map={tex} color="#ffd0a0" toneMapped={false} />
      </mesh>
      {/* stem + cap */}
      <mesh position={[0, rise * 0.5, 0]} scale={[R * 0.32, rise, R * 0.32]}>
        <cylinderGeometry args={[0.8, 1.1, 1, 24, 1, true]} />
        <meshBasicMaterial map={tex} color="#ffb070" toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, rise, 0]} scale={[R * 1.05, R * 0.55, R * 1.05]} rotation={[0, -t * 0.3, 0]}>
        <sphereGeometry args={[1, 48, 24]} />
        <meshBasicMaterial map={tex} color="#ffc080" toneMapped={false} />
      </mesh>
      <mesh position={[0, rise - R * 0.15, 0]} rotation={[Math.PI / 2, 0, 0]} scale={R * 1.2}>
        <torusGeometry args={[0.85, 0.25, 16, 48]} />
        <meshBasicMaterial map={tex} color="#d06030" toneMapped={false} />
      </mesh>
      {/* the shock ring racing out along the ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.5, 0]}>
        <ringGeometry args={[s * 2.5 * age, s * 2.5 * age + s * 0.15, 96]} />
        <meshBasicMaterial color="#fff0d0" transparent opacity={Math.max(0, 0.8 - age * 0.2)} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <Glow size={s * 6} color="#ffb060" opacity={0.85} />
    </group>
  );
};

/* ---------------- drifting smoke puffs + embers ---------------- */
const smokeTex = () =>
  drawTex("spoonSmoke", 256, 256, (g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, "rgba(255,255,255,0.9)");
    r.addColorStop(0.6, "rgba(255,255,255,0.35)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
  });
const PUFFS = (() => {
  const r = rng(5);
  return Array.from({ length: 26 }).map(() => ({ x: (r() - 0.5) * 4, z: (r() - 0.5) * 3, ph: r() * 6, s: 0.6 + r() * 1.2, v: 0.2 + r() * 0.3 }));
})();
export const Smoke: React.FC<{ t: number; center: V3; color?: string; opacity?: number }> = ({ t, center, color = "#4a4440", opacity = 0.6 }) => (
  <group position={center}>
    {PUFFS.map((p, i) => {
      const life = (t * p.v + p.ph) % 3;
      return (
        <sprite key={i} position={[p.x + life * 0.2, life * 1.2, p.z]} scale={[p.s * (1 + life * 0.5), p.s * (1 + life * 0.5), 1]}>
          <spriteMaterial map={smokeTex()} color={color} transparent opacity={opacity * Math.sin((life / 3) * Math.PI)} depthWrite={false} />
        </sprite>
      );
    })}
  </group>
);
const EMB = (() => {
  const r = rng(9);
  return Array.from({ length: 60 }).map(() => ({ x: (r() - 0.5) * 6, z: (r() - 0.5) * 5, ph: r() * 4, v: 0.3 + r() * 0.6, w: r() * 6 }));
})();
export const Embers: React.FC<{ t: number; center: V3 }> = ({ t, center }) => (
  <group position={center}>
    {EMB.map((p, i) => {
      const life = (t * p.v + p.ph) % 4;
      return (
        <mesh key={i} position={[p.x + Math.sin(t * 2 + p.w) * 0.2, life * 0.9, p.z]}>
          <sphereGeometry args={[0.012, 6, 4]} />
          <meshBasicMaterial color="#ffb040" transparent opacity={1 - life / 4} toneMapped={false} />
        </mesh>
      );
    })}
  </group>
);

/* ---------------- scorched ground with a crater ---------------- */
const scorchTex = () =>
  drawTex("scorch", 1024, 1024, (g) => {
    const r = rng(19);
    g.fillStyle = "#2a2420";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 1400; i++) {
      const c = r();
      g.fillStyle = c > 0.7 ? "rgba(90,70,55,0.35)" : c > 0.4 ? "rgba(10,8,6,0.4)" : "rgba(140,60,20,0.18)";
      g.beginPath();
      g.arc(r() * 1024, r() * 1024, 3 + r() * 30, 0, Math.PI * 2);
      g.fill();
    }
  });
export const Scorched: React.FC = () => {
  const tex = useMemo(() => {
    const t = scorchTex().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 6);
    t.needsUpdate = true;
    return t;
  }, []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial map={tex} roughness={1} />
      </mesh>
      {/* crater rim */}
      <mesh position={[0, -0.25, -3]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.2, 0.5, 12, 64]} />
        <meshStandardMaterial color="#3a2e26" roughness={1} />
      </mesh>
      {/* what is left of the table: one charred leg */}
      <mesh position={[1.3, 0.3, -0.6]} rotation={[0.2, 0, -0.35]}>
        <cylinderGeometry args={[0.035, 0.025, 0.6, 12]} />
        <meshStandardMaterial color="#2a1a10" roughness={0.9} />
      </mesh>
    </>
  );
};
