/* Props for "What if your 2.5 million ants came for you?" */
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { drawTex } from "../core/world";
import { rng } from "../hop/materials";
import type { V3 } from "../kit";
import { grassTex } from "../tunnel/world";

/* ============================ ground ============================ */
export const Lawn: React.FC<{ size?: number }> = ({ size = 300 }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: grassTex(), roughness: 1 }), []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat} receiveShadow>
      <planeGeometry args={[size, size]} />
    </mesh>
  );
};

const checkTex = () =>
  drawTex("picnicCheck", 256, 256, (g) => {
    g.fillStyle = "#fff6ee";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(220,40,50,0.75)";
    for (let i = 0; i < 8; i += 2) {
      g.fillRect(i * 32, 0, 32, 256);
      g.fillRect(0, i * 32, 256, 32);
    }
  });
export const Blanket: React.FC<{ position?: V3 }> = ({ position = [0, 0, 0] }) => (
  <mesh position={[position[0], 0.006, position[2]]} rotation={[-Math.PI / 2, 0, 0.1]} receiveShadow>
    <planeGeometry args={[2.2, 1.7]} />
    <meshStandardMaterial map={checkTex()} roughness={0.95} />
  </mesh>
);
const wicker = new THREE.MeshStandardMaterial({ color: "#b07a3a", roughness: 0.9 });
export const Basket: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position} rotation={[0, 0.4, 0]}>
    <mesh material={wicker} position={[0, 0.13, 0]} castShadow>
      <boxGeometry args={[0.45, 0.26, 0.3]} />
    </mesh>
    <mesh material={wicker} position={[0, 0.3, 0]} rotation={[0, 0, 0]}>
      <torusGeometry args={[0.16, 0.015, 8, 24, Math.PI]} />
    </mesh>
  </group>
);

/* ============================ ants seen from above (texture) ============================ */
/** a tileable sheet of top-down ants, all heading +v (up the texture) */
export const antTopTex = (key = "antTop", n = 140) =>
  drawTex(key, 512, 512, (g) => {
    const r = rng(key.length * 7 + n);
    g.clearRect(0, 0, 512, 512);
    if (n > 200) {
      g.fillStyle = "rgba(36,22,12,0.62)";
      g.fillRect(0, 0, 512, 512);
    }
    const one = (x: number, y: number, a: number, s: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.scale(s, s);
      g.strokeStyle = "#1a0f0a";
      g.lineWidth = 1.6;
      for (const sd of [-1, 1])
        for (const k of [-1, 0, 1]) {
          g.beginPath();
          g.moveTo(0, k * 3);
          g.lineTo(sd * 7, k * 3 - 1 + k * 3);
          g.lineTo(sd * 10, k * 6 + 2);
          g.stroke();
        }
      g.fillStyle = "#24140c";
      g.beginPath();
      g.ellipse(0, -8, 3.2, 3.6, 0, 0, Math.PI * 2); // head
      g.ellipse(0, 0, 2.4, 4.2, 0, 0, Math.PI * 2); // thorax
      g.ellipse(0, 10, 4.4, 6.0, 0, 0, Math.PI * 2); // gaster
      g.fill();
      g.beginPath();
      g.moveTo(-1, -10);
      g.lineTo(-5, -16);
      g.moveTo(1, -10);
      g.lineTo(5, -16);
      g.stroke();
      g.fillStyle = "rgba(255,255,255,0.18)";
      g.beginPath();
      g.ellipse(-1.2, 8, 1.2, 2.5, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    for (let i = 0; i < n; i++) {
      const x = r() * 512;
      const y = r() * 512;
      const a = (r() - 0.5) * 0.7;
      const s = 1.0 + r() * 0.5;
      // draw wrapped copies so the tile is seamless
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) one(x + dx, y + dy, a, s);
    }
  });

/** a river of ants along a path on the ground; scroll in metres travelled */
export const AntRiver: React.FC<{ pts: V3[]; width: number; scroll: number; tile?: number; y?: number; opacity?: number; dense?: boolean }> = ({ pts, width, scroll, tile = 1.0, y = 0.012, opacity = 1, dense }) => {
  const key = pts.map((p) => p.join(",")).join(";") + width;
  const geo = useMemo(() => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], y, p[2])));
    const N = 80;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const len = c.getLength();
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const p = c.getPointAt(u);
      const tg = c.getTangentAt(u);
      const nx = -tg.z;
      const nz = tg.x;
      const w = (width / 2) * Math.min(1, u * 8, (1 - u) * 8 + 0.4);
      pos.push(p.x + nx * w, y, p.z + nz * w, p.x - nx * w, y, p.z - nz * w);
      uv.push(0, (u * len) / tile, width / tile, (u * len) / tile);
      if (i < N) {
        const a = i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tile, y]);
  const tex = useMemo(() => {
    const t = antTopTex(dense ? "antTopDense" : "antTop", dense ? 260 : 140).clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.needsUpdate = true;
    return t;
  }, [dense]);
  // ants walk towards the end of the path: v decreases along travel
  tex.offset.set(0, -scroll / tile);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial map={tex} transparent alphaTest={0.25} opacity={opacity} roughness={0.5} depthWrite={false} polygonOffset polygonOffsetFactor={-2} side={THREE.DoubleSide} />
    </mesh>
  );
};

/** a disc of milling ants (around Pip) */
export const AntCarpet: React.FC<{ center: V3; r: number; t: number; tile?: number; y?: number }> = ({ center, r, t, tile = 0.8, y = 0.014 }) => {
  const texs = useMemo(
    () =>
      [0, 1].map((i) => {
        const tx = antTopTex("antTopDense", 260).clone();
        tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
        tx.repeat.set((2 * r) / tile, (2 * r) / tile);
        tx.center.set(0.5, 0.5);
        tx.rotation = i * 2.1;
        tx.needsUpdate = true;
        return tx;
      }),
    [r, tile],
  );
  texs[0].offset.set(Math.sin(t * 0.7) * 0.2, -t * 0.35);
  texs[1].offset.set(t * 0.25, Math.cos(t * 0.6) * 0.2);
  if (r <= 0.01) return null;
  return (
    <group position={[center[0], 0, center[2]]}>
      {texs.map((tx, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, y + i * 0.002, 0]}>
          <circleGeometry args={[r, 48]} />
          <meshStandardMaterial map={tx} transparent alphaTest={0.25} roughness={0.5} depthWrite={false} polygonOffset polygonOffsetFactor={-2 - i} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
};

/* ============================ 3D ants (instanced) ============================ */
/** one ant, 1 unit long, facing +z, feet at y=0. leg phase 0 or 1 */
const antGeo = (phase: number) => {
  const parts: THREE.BufferGeometry[] = [];
  const ell = (p: V3, s: V3, rx = 0) => {
    const g = new THREE.SphereGeometry(1, 12, 8);
    g.scale(...s);
    g.rotateX(rx);
    g.translate(...p);
    parts.push(g);
  };
  const seg = (a: V3, b: V3, r: number) => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const g = new THREE.CylinderGeometry(r * 0.7, r, len, 5, 1);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    g.applyQuaternion(q);
    const m = va.clone().add(vb).multiplyScalar(0.5);
    g.translate(m.x, m.y, m.z);
    parts.push(g);
  };
  const by = 0.22;
  ell([0, by + 0.01, 0.36], [0.1, 0.085, 0.095]); // head
  ell([0, by, 0.16], [0.06, 0.065, 0.13], -0.25); // thorax
  ell([0, by + 0.02, -0.2], [0.13, 0.12, 0.18], 0.18); // gaster
  const zs = [0.21, 0.16, 0.11];
  const fz = [0.42, 0.17, -0.12];
  [-1, 1].forEach((sd) =>
    zs.forEach((z, i) => {
      const grp = (i + (sd > 0 ? 1 : 0) + phase) % 2;
      const sw = grp ? 0.07 : -0.07;
      const lift = grp ? 0.04 : 0;
      const hip: V3 = [sd * 0.05, by - 0.03, z];
      const foot: V3 = [sd * 0.33, lift, fz[i] + sw];
      const knee: V3 = [sd * 0.2, by + 0.12, (z + foot[2]) / 2];
      seg(hip, knee, 0.016);
      seg(knee, foot, 0.012);
    }),
  );
  [-1, 1].forEach((sd) => {
    seg([sd * 0.03, by + 0.07, 0.44], [sd * 0.1, by + 0.24, 0.52], 0.01);
    seg([sd * 0.1, by + 0.24, 0.52], [sd * 0.16, by + 0.12, 0.7], 0.009);
  });
  const g = mergeGeometries(parts.map((p) => p.toNonIndexed()));
  g.computeVertexNormals();
  return g;
};
const ANT_GEO = [antGeo(0), antGeo(1)];
export const antMat = new THREE.MeshPhysicalMaterial({ color: "#2a170e", roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.3 });
export const leafcutterMat = new THREE.MeshPhysicalMaterial({ color: "#a8481e", roughness: 0.4, clearcoat: 0.6 });
export type AntPose = { p: V3; h: number; s: number; step: number; pitch?: number; wall?: boolean };
/** n instanced ants; pose(i) gives position/heading/size and a walk phase (null hides it) */
export const AntSwarm: React.FC<{ n: number; pose: (i: number) => AntPose | null; mat?: THREE.Material }> = ({ n, pose, mat = antMat }) => {
  const refs = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)];
  const m4 = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const sc = useMemo(() => new THREE.Vector3(), []);
  useLayoutEffect(() => {
    const cnt = [0, 0];
    for (let i = 0; i < n; i++) {
      const a = pose(i);
      if (!a) continue;
      const k = Math.floor(a.step) % 2 === 0 ? 0 : 1;
      if (a.wall) e.set(Math.PI / 2, 0, a.h, "ZYX"); // walking on a wall facing +z; h = direction in the xy plane + pi/2
      else e.set(a.pitch ?? 0, a.h, 0, "YXZ");
      q.setFromEuler(e);
      v.set(...a.p);
      sc.set(a.s, a.s, a.s);
      m4.compose(v, q, sc);
      refs[k].current!.setMatrixAt(cnt[k]++, m4);
    }
    refs.forEach((r, k) => {
      r.current!.count = cnt[k];
      r.current!.instanceMatrix.needsUpdate = true;
      r.current!.computeBoundingSphere();
    });
  });
  return (
    <>
      {ANT_GEO.map((g, k) => (
        <instancedMesh key={k} ref={refs[k]} args={[g, mat, n]} castShadow frustumCulled={false} />
      ))}
    </>
  );
};

/* ============================ ant mountain ============================ */
const moundTex = () =>
  drawTex("antMound", 512, 512, (g) => {
    g.fillStyle = "#3a2516";
    g.fillRect(0, 0, 512, 512);
    const r = rng(31);
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(20,10,5,0.7)" : "rgba(120,70,40,0.35)";
      g.beginPath();
      g.ellipse(r() * 512, r() * 512, 2 + r() * 3, 4 + r() * 4, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
  });
export const AntMountain: React.FC<{ position: V3; h: number; r: number; t: number }> = ({ position, h, r, t }) => {
  const tex = useMemo(() => {
    const x = moundTex().clone();
    x.wrapS = x.wrapT = THREE.RepeatWrapping;
    x.repeat.set(8, 4);
    x.needsUpdate = true;
    return x;
  }, []);
  tex.offset.set(t * 0.05, t * 0.12);
  const top = useMemo(() => {
    const x = antTopTex("antTopDense", 260).clone();
    x.wrapS = x.wrapT = THREE.RepeatWrapping;
    x.repeat.set(10, 5);
    x.needsUpdate = true;
    return x;
  }, []);
  top.offset.set(-t * 0.04, -t * 0.25);
  return (
    <group position={position}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <coneGeometry args={[r, h, 64, 8]} />
        <meshStandardMaterial map={tex} roughness={0.8} />
      </mesh>
      <mesh position={[0, h / 2 + 0.01, 0]} scale={1.004}>
        <coneGeometry args={[r, h, 64, 8, true]} />
        <meshStandardMaterial map={top} transparent alphaTest={0.3} roughness={0.4} depthWrite={false} />
      </mesh>
    </group>
  );
};

/* ============================ grand piano ============================ */
const pianoBlack = new THREE.MeshPhysicalMaterial({ color: "#050507", roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.3 });
const ivory = new THREE.MeshStandardMaterial({ color: "#f6f2e8", roughness: 0.4 });
const pianoGeo = (() => {
  // classic grand outline, keyboard along -z edge; 1.5 m long, 1.4 m wide
  const s = new THREE.Shape();
  s.moveTo(-0.7, -0.75);
  s.lineTo(0.7, -0.75);
  s.lineTo(0.7, 0.1);
  s.bezierCurveTo(0.7, 0.75, 0.25, 0.6, 0.15, 0.75);
  s.bezierCurveTo(0.05, 0.85, -0.3, 0.82, -0.5, 0.7);
  s.bezierCurveTo(-0.7, 0.55, -0.7, 0.2, -0.7, -0.75);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 24 });
  g.rotateX(Math.PI / 2);
  g.translate(0, 0.3, 0);
  return g;
})();
export const GrandPiano: React.FC<{ s?: number; lid?: number }> = ({ s = 1, lid = 0.5 }) => (
  <group scale={s}>
    <mesh geometry={pianoGeo} material={pianoBlack} position={[0, 0.6, 0]} castShadow />
    {/* lid propped open */}
    <group position={[0.7, 0.92, 0]} rotation={[0, 0, lid]}>
      <mesh material={pianoBlack} position={[-0.7, 0, 0]} scale={[1, 0.03, 1]}>
        <cylinderGeometry args={[0.75, 0.75, 1, 32]} />
      </mesh>
    </group>
    {/* keyboard */}
    <mesh material={ivory} position={[0, 0.72, -0.82]}>
      <boxGeometry args={[1.3, 0.05, 0.16]} />
    </mesh>
    {Array.from({ length: 18 }).map((_, i) =>
      [1, 3, 6, 8, 10].includes(i % 12) || i % 7 === 2 ? (
        <mesh key={i} material={pianoBlack} position={[-0.6 + i * 0.07, 0.755, -0.79]}>
          <boxGeometry args={[0.035, 0.03, 0.09]} />
        </mesh>
      ) : null,
    )}
    {[
      [-0.55, -0.6],
      [0.55, -0.6],
      [0, 0.6],
    ].map(([x, z], i) => (
      <mesh key={i} material={pianoBlack} position={[x, 0.3, z]}>
        <cylinderGeometry args={[0.05, 0.035, 0.6, 12]} />
      </mesh>
    ))}
  </group>
);

/* ============================ the nest, cut open ============================ */
export const NEST_W = 6;
export const NEST_H = 4;
/** chambers (x, y, rx, ry) in the cut face, y negative = below ground */
export const CHAMBERS: [number, number, number, number][] = [
  [-1.6, -0.9, 0.7, 0.35],
  [1.2, -1.2, 0.85, 0.4],
  [-0.4, -2.1, 0.9, 0.45],
  [1.7, -2.7, 0.6, 0.3],
  [-1.9, -2.9, 0.65, 0.32],
];
/** tunnel polylines the ants walk along */
export const TUNNELS: [number, number][][] = [
  [[0.2, 0.05], [0.1, -0.5], [-0.8, -0.85], [-1.6, -0.9]],
  [[0.1, -0.5], [0.8, -1.0], [1.2, -1.2]],
  [[0.8, -1.0], [0.3, -1.7], [-0.4, -2.1]],
  [[-0.4, -2.1], [-1.2, -2.6], [-1.9, -2.9]],
  [[1.2, -1.2], [1.6, -2.0], [1.7, -2.7]],
];
const soilTex = () =>
  drawTex("antSoil", 1024, 683, (g) => {
    const W = 1024;
    const H = 683;
    const sx = W / NEST_W;
    const sy = H / NEST_H;
    const X = (x: number) => (x + NEST_W / 2) * sx;
    const Y = (y: number) => -y * sy;
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, "#8a5a34");
    grd.addColorStop(1, "#5a361c");
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
    const r = rng(8);
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(40,20,8,0.25)" : "rgba(170,120,80,0.2)";
      g.beginPath();
      g.arc(r() * W, r() * H, 1 + r() * 4, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = "rgba(150,140,130,0.6)";
      g.beginPath();
      g.ellipse(r() * W, r() * H, 6 + r() * 12, 4 + r() * 8, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = "#4a2c16";
    g.lineCap = "round";
    g.lineJoin = "round";
    g.lineWidth = 0.22 * sx;
    for (const tn of TUNNELS) {
      g.beginPath();
      tn.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
      g.stroke();
    }
    g.fillStyle = "#4a2c16";
    for (const [x, y, rx, ry] of CHAMBERS) {
      g.beginPath();
      g.ellipse(X(x), Y(y), rx * sx, ry * sy, 0, 0, Math.PI * 2);
      g.fill();
    }
  });
export const NestSection: React.FC = () => (
  <mesh position={[0, -NEST_H / 2, 0]}>
    <planeGeometry args={[NEST_W, NEST_H]} />
    <meshStandardMaterial map={soilTex()} roughness={1} />
  </mesh>
);
const fungusMat = new THREE.MeshStandardMaterial({ color: "#f2eee0", roughness: 0.9 });
const FUNGUS = (() => {
  const r = rng(51);
  const out: { p: V3; s: number }[] = [];
  CHAMBERS.slice(0, 4).forEach(([x, y, rx, ry]) => {
    for (let i = 0; i < 22; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r());
      out.push({ p: [x + Math.cos(a) * rx * 0.75 * d, y - ry * 0.35 + Math.abs(Math.sin(a)) * ry * 0.5 * d, 0.05 + r() * 0.08], s: 0.06 + r() * 0.08 });
    }
  });
  return out;
})();
export const Fungus: React.FC = () => (
  <>
    {FUNGUS.map((f, i) => (
      <mesh key={i} material={fungusMat} position={f.p} scale={f.s}>
        <sphereGeometry args={[1, 10, 8]} />
      </mesh>
    ))}
  </>
);
/** a point and heading along a tunnel polyline (u 0..1) */
export const along = (tn: [number, number][], u: number): { x: number; y: number; a: number } => {
  const seg: number[] = [];
  let tot = 0;
  for (let i = 1; i < tn.length; i++) {
    const d = Math.hypot(tn[i][0] - tn[i - 1][0], tn[i][1] - tn[i - 1][1]);
    seg.push(d);
    tot += d;
  }
  let left = ((u % 1) + 1) % 1 * tot;
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i]) {
      const k = left / seg[i];
      const [x0, y0] = tn[i];
      const [x1, y1] = tn[i + 1];
      return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, a: Math.atan2(y1 - y0, x1 - x0) };
    }
    left -= seg[i];
  }
  const n = tn.length;
  return { x: tn[n - 1][0], y: tn[n - 1][1], a: 0 };
};

/* ============================ poof ============================ */
const puffTex = () =>
  drawTex("antPuff", 128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.6, "rgba(255,255,255,0.5)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
export const Poof: React.FC<{ position: V3; age: number; s?: number }> = ({ position, age, s = 1 }) => {
  if (age < 0 || age > 0.8) return null;
  const k = age / 0.8;
  return (
    <group position={position}>
      {Array.from({ length: 10 }).map((_, i) => {
        const a = (i / 10) * Math.PI * 2;
        const d = s * (0.15 + 0.45 * Math.sqrt(k));
        return (
          <sprite key={i} position={[Math.cos(a) * d, 0.4 * s + Math.sin(a) * d * 0.8, Math.sin(a * 1.7) * 0.1]} scale={[s * 0.5 * (1 + k), s * 0.5 * (1 + k), 1]}>
            <spriteMaterial map={puffTex()} color="#ffffff" transparent opacity={0.9 * (1 - k)} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};
