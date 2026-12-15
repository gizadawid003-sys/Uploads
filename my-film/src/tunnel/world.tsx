import { useMemo } from "react";
import * as THREE from "three";
import { drawTex } from "../core/world";
import { rng } from "../hop/materials";
import type { V3 } from "../kit";

/* ============================ the park ============================ */
export const HOLE_R = 1.5;
export const grassTex = () => {
  const t = drawTex("tunnelGrass", 512, 512, (g) => {
    const r = rng(3);
    g.fillStyle = "#5c9c3c";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      const x = r() * 512;
      const y = r() * 512;
      g.strokeStyle = r() < 0.5 ? "rgba(40,90,30,0.35)" : "rgba(150,200,90,0.3)";
      g.lineWidth = 1 + r() * 1.5;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 4, y - 4 - r() * 8);
      g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.35, 0.35);
  return t;
};
const groundGeo = (() => {
  let g: THREE.ShapeGeometry | null = null;
  return () => {
    if (g) return g;
    const s = new THREE.Shape();
    s.moveTo(-150, -150);
    s.lineTo(150, -150);
    s.lineTo(150, 150);
    s.lineTo(-150, 150);
    s.lineTo(-150, -150);
    const h = new THREE.Path();
    h.absarc(0, 0, HOLE_R, 0, Math.PI * 2, true);
    s.holes.push(h);
    g = new THREE.ShapeGeometry(s, 96);
    g.rotateX(-Math.PI / 2);
    return g;
  };
})();
const wellGeo = (() => {
  let g: THREE.CylinderGeometry | null = null;
  return () => {
    if (g) return g;
    g = new THREE.CylinderGeometry(HOLE_R, HOLE_R, 40, 64, 40, true);
    const p = g.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3);
    const r = rng(9);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i); // -20..20
      const k = Math.pow((y + 20) / 40, 6); // light only near the top
      const n = 0.8 + 0.4 * r();
      col[i * 3] = 0.42 * k * n;
      col[i * 3 + 1] = 0.3 * k * n;
      col[i * 3 + 2] = 0.2 * k * n;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  };
})();
const signTex = () =>
  drawTex("tunnelSign", 512, 300, (g) => {
    g.fillStyle = "#ffd23f";
    g.fillRect(0, 0, 512, 300);
    g.strokeStyle = "#111";
    g.lineWidth = 18;
    g.strokeRect(9, 9, 494, 282);
    g.fillStyle = "#111";
    g.textAlign = "center";
    g.font = "800 64px Inter, sans-serif";
    g.fillText("DANGER", 256, 92);
    g.font = "800 40px Inter, sans-serif";
    g.fillText("HOLE GOES ALL THE", 256, 160);
    g.fillText("WAY THROUGH EARTH", 256, 210);
    g.font = "700 30px Inter, sans-serif";
    g.fillText("(do not jump)", 256, 262);
  });
export const Park: React.FC = () => {
  const grass = useMemo(() => new THREE.MeshStandardMaterial({ map: grassTex(), roughness: 1 }), []);
  return (
    <group>
      <mesh geometry={groundGeo()} material={grass} receiveShadow />
      <mesh geometry={wellGeo()} position={[0, -20, 0]}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -39.9, 0]}>
        <circleGeometry args={[HOLE_R, 32]} />
        <meshBasicMaterial color="#000" />
      </mesh>
      {/* churned soil lip */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[HOLE_R, HOLE_R + 0.45, 64]} />
        <meshStandardMaterial color="#6b4a2f" roughness={1} />
      </mesh>
      <group position={[2.6, 0, -1.2]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.7, 0]} castShadow>
          <boxGeometry args={[0.08, 1.4, 0.08]} />
          <meshStandardMaterial color="#555" />
        </mesh>
        <mesh position={[0, 1.55, 0.05]} castShadow>
          <planeGeometry args={[1.5, 0.88]} />
          <meshStandardMaterial map={signTex()} roughness={0.7} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {[[-2.2, 0, 1.4], [-1.6, 0, -2.1], [2.1, 0, 1.9]].map((p, i) => (
        <group key={i} position={p as V3}>
          <mesh position={[0, 0.3, 0]} castShadow>
            <coneGeometry args={[0.18, 0.6, 20]} />
            <meshStandardMaterial color="#ff6a1a" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.33, 0]}>
            <cylinderGeometry args={[0.1, 0.13, 0.1, 20]} />
            <meshStandardMaterial color="#fff" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/* ============================ the shaft ============================ */
/** rock strata: bands across v, blotches, a few cracks; tiles in both directions */
const rockTex = () => {
  const t = drawTex("tunnelRock", 512, 1024, (g) => {
    const r = rng(17);
    g.fillStyle = "#808080";
    g.fillRect(0, 0, 512, 1024);
    for (let y = 0; y < 1024; y += 4) {
      const v = 128 + 60 * Math.sin(y * 0.045) * Math.sin(y * 0.013 + 1) + (r() - 0.5) * 40;
      g.fillStyle = `rgba(${v},${v},${v},0.5)`;
      g.fillRect(0, y, 512, 4);
    }
    for (let i = 0; i < 1600; i++) {
      const x = r() * 512;
      const y = r() * 1024;
      const rad = 3 + r() * 26;
      const c = r() < 0.5 ? 40 : 220;
      for (const dx of [-512, 0, 512])
        for (const dy of [-1024, 0, 1024]) {
          g.fillStyle = `rgba(${c},${c},${c},${0.05 + r() * 0.12})`;
          g.beginPath();
          g.ellipse(x + dx, y + dy, rad * 1.6, rad, 0, 0, Math.PI * 2);
          g.fill();
        }
    }
    g.strokeStyle = "rgba(20,20,20,0.55)";
    for (let i = 0; i < 26; i++) {
      let x = r() * 512;
      let y = r() * 1024;
      g.lineWidth = 1 + r() * 3;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 14; k++) {
        x += (r() - 0.5) * 30;
        y += r() * 24;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
export const SHAFT_R = 2.4;
const shaftMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide });
/** an endless rock tube along y; scroll = metres fallen (texture moves up past the camera).
 *  blur stretches the rock along the fall; glow over-brightens it (white-hot core). */
export const Shaft: React.FC<{ scroll: number; blur: number; base: string; glow: number; fog: string; fogLen?: number }> = ({ scroll, blur, base, glow }) => {
  if (!shaftMat.map) shaftMat.map = rockTex();
  const tile = 7 * (1 + blur * 10);
  shaftMat.map!.repeat.set(4, 400 / tile);
  shaftMat.map!.offset.set(0, (scroll / tile) % 1);
  shaftMat.color.set(base).multiplyScalar(1 + glow * 2.2);
  return (
    <mesh material={shaftMat} frustumCulled={false}>
      <cylinderGeometry args={[SHAFT_R, SHAFT_R, 400, 96, 1, true]} />
    </mesh>
  );
};
/** streaks of grit falling with you (sell the speed) */
export const Grit: React.FC<{ t: number; speed: number; color: string }> = ({ t, speed, color }) => {
  const pts = useMemo(() => {
    const r = rng(41);
    return Array.from({ length: 70 }, () => ({ a: r() * Math.PI * 2, rr: 1.95 + r() * 0.35, y0: r() * 60, l: 0.2 + r() * 0.5 }));
  }, []);
  return (
    <group>
      {pts.map((p, i) => {
        const y = (((p.y0 + t * speed) % 60) + 60) % 60 - 30;
        const len = p.l * (0.3 + speed * 0.06);
        return (
          <mesh key={i} position={[Math.cos(p.a) * p.rr, y, Math.sin(p.a) * p.rr]}>
            <boxGeometry args={[0.025, len, 0.025]} />
            <meshBasicMaterial color={color} transparent opacity={0.65} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ============================ the ocean side ============================ */
const dropGeo = new THREE.SphereGeometry(1, 8, 6);
const dropMat = new THREE.MeshStandardMaterial({ color: "#eaf7ff", roughness: 0.2, transparent: true, opacity: 0.9 });
const DROPS = (() => {
  const r = rng(12);
  return Array.from({ length: 260 }, () => ({ a: r() * Math.PI * 2, v: 1 + r() * 7, up: 4 + r() * 11, s: 0.015 + r() * 0.04 }));
})();
/** splash from a body leaving the water at `at` (local seconds since) */
export const Splash: React.FC<{ position: V3; age: number; s?: number }> = ({ position, age, s = 1 }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(dropGeo, dropMat, DROPS.length);
    m.frustumCulled = false;
    return m;
  }, []);
  if (age < 0 || age > 2.2) return null;
  const o = new THREE.Object3D();
  DROPS.forEach((d, i) => {
    const y = d.up * age - 4.9 * age * age;
    o.position.set(Math.cos(d.a) * d.v * age * 0.5 * s, Math.max(-0.2, y * 0.5 * s), Math.sin(d.a) * d.v * age * 0.5 * s);
    o.scale.setScalar(d.s * s * (y < 0 ? 0.001 : 1));
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  const ring = 0.6 + age * 3.2;
  return (
    <group position={position}>
      <primitive object={mesh} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[ring * s, (ring + 0.35) * s, 64]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={Math.max(0, 0.8 - age * 0.38)} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.5 * s * Math.max(0, 1 - age), 0]} scale={[0.7 * s, 1.4 * s * Math.max(0, 1 - age * 0.8), 0.7 * s]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color="#f4fbff" transparent opacity={Math.max(0, 0.75 - age * 0.6)} roughness={0.3} />
      </mesh>
    </group>
  );
};
/** low green islands on the horizon */
export const Islands: React.FC = () => (
  <group>
    {[[-700, -1900, 260, 70], [-380, -2000, 180, 45], [520, -2100, 320, 90], [880, -1950, 160, 40]].map(([x, z, w, h], i) => (
      <mesh key={i} position={[x, -4, z]} scale={[w, h, w * 0.5]}>
        <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#3f6b3a" roughness={1} />
      </mesh>
    ))}
  </group>
);

/* ============================ the cutaway ============================ */
/** the tunnel drawn through a cut-open Earth (radius 1), pole to pole along local y */
export const TunnelLine: React.FC<{ u: number; trail: number; tilt: number; glow: number }> = ({ u, trail, tilt, glow }) => {
  const y = 1 - 2 * u;
  return (
    <group rotation={[tilt, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[0.012, 0.012, 2.06, 12]} />
        <meshBasicMaterial color="#1a1110" />
      </mesh>
      <mesh position={[0, y, 0]}>
        <sphereGeometry args={[0.045, 24, 16]} />
        <meshBasicMaterial color="#ffd23f" toneMapped={false} />
      </mesh>
      <mesh position={[0, y, 0]}>
        <sphereGeometry args={[0.08, 24, 16]} />
        <meshBasicMaterial color="#ffd23f" transparent opacity={0.35 * glow} toneMapped={false} depthWrite={false} />
      </mesh>
      {trail > 0 && (
        <mesh position={[0, y + trail / 2, 0]}>
          <cylinderGeometry args={[0.02, 0.02, trail, 12]} />
          <meshBasicMaterial color="#ffd23f" transparent opacity={0.5} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
};
