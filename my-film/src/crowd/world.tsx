import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { Instanced, boxGeo } from "../hop/props";
import { fbm3 } from "../hop/textures";

/* ============================ one squashed fruit person, cheap enough to draw by the thousand ============================ */
const paint = (g: THREE.BufferGeometry, color: string, tint: number) => {
  const h = g.index ? g.toNonIndexed() : g;
  h.deleteAttribute("uv");
  const n = h.attributes.position.count;
  const c = new THREE.Color(color);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  h.setAttribute("color", new THREE.BufferAttribute(col, 3));
  h.setAttribute("aTint", new THREE.BufferAttribute(new Float32Array(n).fill(tint), 1));
  return h;
};
let DETAIL = 1; // geometry density while building
const blob = (p: V3, s: V3, color: string, tint = 0, w = 10, h = 7) => paint(new THREE.SphereGeometry(1, w * DETAIL, h * DETAIL).scale(...s).translate(...p), color, tint);
const headGeo = (kind: number) => {
  const parts = [blob([0, 0, 0], [1, 0.95, 1], "#ffffff", 1, 18, 12)];
  const look = [0.03, -0.05, 0.0][kind];
  for (const sd of [-1, 1]) {
    parts.push(blob([sd * 0.31, 0.2, 0.84], [0.27, 0.32, 0.18], "#ffffff"));
    parts.push(blob([sd * 0.31 + look, 0.19, 1.0], [0.12, 0.15, 0.07], "#120a08", 0, 8, 6));
  }
  if (kind === 0) parts.push(blob([0, -0.32, 0.9], [0.24, 0.15, 0.1], "#5a1018"));
  if (kind === 1) parts.push(blob([0, -0.35, 0.88], [0.17, 0.24, 0.12], "#4a0c14"));
  if (kind === 2) parts.push(blob([0, -0.3, 0.93], [0.2, 0.05, 0.06], "#2a0c0c"));
  parts.push(blob([0.16, 1.02, 0], [0.26, 0.07, 0.12], "#3fa53a", 0, 8, 5));
  parts.push(paint(new THREE.CylinderGeometry(0.05, 0.06, 0.2, 6).translate(0, 1.0, 0), "#4a3420", 0));
  if (kind === 1)
    for (const sd of [-1, 1]) {
      parts.push(paint(new THREE.CylinderGeometry(0.065, 0.065, 0.95, 6).translate(0, 0.47, 0).rotateZ(-sd * 0.55).rotateX(0.5).translate(sd * 0.72, 0.45, 0.35), "#2b2026", 0));
      parts.push(blob([sd * 1.22, 1.18, 0.75], [0.2, 0.2, 0.17], "#f6f3ec", 0, 8, 6));
    }
  return mergeVertices(mergeGeometries(parts)!, 1e-4); // indexed: far fewer vertices to shade
};
const HEADS = [0, 1, 2].map(headGeo);
DETAIL = 4;
const HEADS_HI = [0, 1, 2].map(headGeo); // for the few heads right at the lens
const headMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.35 });
headMat.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aTint;").replace("#include <color_vertex>", "vColor = vec4(1.0); vColor.rgb *= color.rgb;\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, aTint);\n#endif");
};
const PALETTE = ["#ff7a1a", "#ffd23f", "#7cc943", "#e0304a", "#8b45a6", "#ff9ab0", "#ffb347", "#c8e05a", "#f2553d", "#4b9b4a", "#ffe37a", "#b3325e"];
export type Head = { p: V3; q: THREE.Quaternion; s: number; c?: number; k?: number; gap?: boolean };
const dummy = new THREE.Matrix4();
const zero = new THREE.Matrix4().makeScale(0, 0, 0);

/** instanced heads. `at` lets the caller move or shrink any of them each frame. */
export const Heads: React.FC<{ items: Head[]; at?: (h: Head, i: number) => { p: V3; q?: THREE.Quaternion; s: number } | null; shadow?: boolean; hi?: boolean }> = ({ items, at, shadow = true, hi }) => {
  const groups = useMemo(() => [0, 1, 2].map((k) => items.map((h, i) => ({ h, i })).filter((x) => (x.h.k ?? 0) === k)), [items]);
  const refs = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)];
  useLayoutEffect(() => {
    const c = new THREE.Color();
    groups.forEach((g, k) => {
      const m = refs[k].current;
      if (!m) return;
      g.forEach((x, j) => m.setColorAt(j, c.set(PALETTE[x.h.c ?? 0]).offsetHSL(0.02 * (hash(x.i) - 0.5), 0, 0.08 * (hash(x.i * 3) - 0.5))));
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
  }, [groups]);
  useLayoutEffect(() => {
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    groups.forEach((g, k) => {
      const m = refs[k].current;
      if (!m) return;
      g.forEach((x, j) => {
        const r = at ? at(x.h, x.i) : x.h;
        if (!r || r.s <= 0) m.setMatrixAt(j, zero);
        else m.setMatrixAt(j, dummy.compose(p.set(...r.p), r.q ?? x.h.q, s.setScalar(r.s)));
      });
      m.instanceMatrix.needsUpdate = true;
    });
  });
  return (
    <>
      {groups.map((g, k) => (g.length ? <instancedMesh key={k} ref={refs[k]} args={[(hi ? HEADS_HI : HEADS)[k], headMat, g.length]} frustumCulled={false} castShadow={shadow} receiveShadow={shadow} /> : null))}
    </>
  );
};
const face = (n: THREE.Vector3, seed: number, up = new THREE.Vector3(0, 1, 0)) => {
  // look along n, stay roughly upright, with a drunken tilt
  const m = new THREE.Matrix4().lookAt(n, new THREE.Vector3(), Math.abs(n.dot(up)) > 0.97 ? new THREE.Vector3(0, 0, -1) : up);
  return new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5 * (hash(seed) - 0.5), 0.6 * (hash(seed * 3) - 0.5), 1.3 * (hash(seed * 7) - 0.5))));
};
const pick = (i: number) => ({ c: Math.floor(hash(i * 13 + 5) * PALETTE.length) % PALETTE.length, k: Math.floor(hash(i * 17 + 2) * 3) % 3 });

/* ============================ the ball: R = 500 m, heads at four nested sizes ============================
 * Real people are invisible from 2 km, so the head size follows the camera: each level swaps for a finer one as we fall in. */
export const R = 500;
export const T = new THREE.Vector3(0, 0.12, 1).normalize(); // the spot we crash into
const LEVEL = [27, 7.5, 1.9, 0.38];
const coarse: Head[] = (() => {
  const out: Head[] = [];
  const n = 1500;
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const a = i * 2.399963;
    const r = Math.sqrt(1 - y * y);
    const d = new THREE.Vector3(Math.cos(a) * r + 0.03 * (hash(i) - 0.5), y + 0.03 * (hash(i * 5) - 0.5), Math.sin(a) * r).normalize();
    if (d.z < -0.35) continue;
    const s = LEVEL[0] * (0.85 + 0.4 * hash(i * 9));
    out.push({ p: d.clone().multiplyScalar(R - s * 0.25).toArray() as V3, q: face(d, i), s, ...pick(i) });
  }
  return out;
})();
const cap = (r: number, rad: number, seed: number, skip?: (x: number, y: number) => boolean): Head[] => {
  const out: Head[] = [];
  const st = r * 1.62;
  const n = Math.ceil(rad / st);
  let i = seed;
  for (let a = -n; a <= n; a++)
    for (let b = -n; b <= n; b++) {
      i++;
      const x = (a + (b % 2 ? 0.5 : 0) + 0.35 * (hash(i) - 0.5)) * st;
      const y = (b * 0.87 + 0.35 * (hash(i * 3) - 0.5)) * st;
      if (x * x + y * y > rad * rad || skip?.(x, y)) continue;
      const s = r * (0.88 + 0.28 * hash(i * 7));
      const d = new THREE.Vector3(x, y, R * 1.2).normalize();
      out.push({ p: [x, y, -(x * x + y * y) / (2 * R) - s * (0.1 + 0.55 * hash(i * 11))], q: face(d, i), s, ...pick(i) });
    }
  return out;
};
export const LEM_AT: V3 = [0.62, 0.05, -0.34];
const caps = [cap(LEVEL[1], 250, 1000), cap(LEVEL[2], 66, 20000), cap(LEVEL[3], 14, 50000, (x, y) => Math.hypot(x, y * 1.15) < 0.62 || Math.hypot(x - LEM_AT[0], y - LEM_AT[1]) < 0.6)];
const closeUp = caps[2].filter((h) => Math.hypot(h.p[0], h.p[1]) < 2.2);
caps[2] = caps[2].filter((h) => Math.hypot(h.p[0], h.p[1]) >= 2.2);
// a second layer behind, so no gap ever shows the core
const under: Head[] = cap(LEVEL[3], 4, 90000).map((h) => ({ ...h, p: [h.p[0], h.p[1], h.p[2] - 0.55] as V3 }));
const capQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(T, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)));

/** d = how far the camera is from the target spot */
export const HumanBall: React.FC<{ t: number; d: number; children?: React.ReactNode; squash?: number }> = ({ t, d, children }) => {
  const vis = (k: number) => {
    const inn = k === 0 ? 1 : smooth(clamp01((LEVEL[k] * 150 - d) / (LEVEL[k] * 60)));
    const out = k === 3 ? 1 : smooth(clamp01((d - LEVEL[k] * 11) / (LEVEL[k] * 9)));
    return { inn, out };
  };
  const wob = (i: number) => 1 + 0.05 * Math.sin(t * (5 + 4 * hash(i)) + i);
  const v0 = vis(0);
  return (
    <group>
      <mesh>
        <sphereGeometry args={[R * 0.985, 96, 64]} />
        <meshStandardMaterial color="#5a2418" roughness={0.9} />
      </mesh>
      {d > 60 && <Heads
        items={coarse}
        at={(h, i) => {
          // only the ones near the spot we are flying into shrink away
          const near = Math.hypot(h.p[0] - T.x * R, h.p[1] - T.y * R, h.p[2] - T.z * R) < 320;
          const s = h.s * wob(i) * (near ? v0.out : 1);
          return { p: h.p, s };
        }}
      />}
      <group position={T.clone().multiplyScalar(R).toArray()} quaternion={capQ}>
        {caps.map((items, j) => {
          const v = vis(j + 1);
          const s = v.inn * v.out;
          return s > 0.001 ? <Heads key={j} items={items} at={(h, i) => ({ p: h.p, s: h.s * s * wob(i) })} /> : null;
        })}
        {d < 60 && <Heads items={under} />}
        {vis(3).inn > 0.001 && <Heads hi items={closeUp} at={(h, i) => ({ p: h.p, s: h.s * vis(3).inn * wob(i) })} />}
        {children}
      </group>
    </group>
  );
};

/** latecomers leaping on to the ball: k-th one leaves at a hashed time and sticks */
const late: { h: Head; from: V3; t0: number; dur: number; up: number }[] = Array.from({ length: 90 }).map((_, i) => {
  const a = -2.9 + 5.8 * hash(i * 3);
  const e = -0.75 + 1.6 * hash(i * 5);
  const d = new THREE.Vector3(Math.sin(a * 0.42) * Math.cos(e), Math.sin(e), Math.cos(a * 0.42) * Math.cos(e)).normalize();
  const sd = i % 2 ? 1 : -1;
  return { h: { p: d.clone().multiplyScalar(R + 12).toArray() as V3, q: face(d, i + 777), s: 25 + 12 * hash(i * 7), c: pick(i + 99).c, k: 1 }, from: [sd * (650 + 500 * hash(i * 11)), -430 + 160 * hash(i * 13), 350 + 700 * hash(i * 17)], t0: -1.1 + 2.7 * hash(i * 19), dur: 0.85 + 0.4 * hash(i * 23), up: 260 + 420 * hash(i * 29) };
});
const lateHeads = late.map((l) => l.h);
export const Latecomers: React.FC<{ t: number }> = ({ t }) => (
  <Heads
    items={lateHeads}
    at={(h, i) => {
      const l = late[i];
      const k = clamp01((t - l.t0) / l.dur);
      if (t < l.t0) return null;
      const q = k < 1 ? h.q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((1 - k) * 9, 0, (1 - k) * 7 * (i % 2 ? 1 : -1)))) : h.q;
      return { p: [lerp(l.from[0], h.p[0], k), lerp(l.from[1], h.p[1], k) + 4 * l.up * k * (1 - k) * 0.6, lerp(l.from[2], h.p[2], k)], q, s: h.s };
    }}
  />
);

/* ============================ the city at its feet (metres) ============================ */
const B = ["#e8d9c4", "#cfc4b6", "#b9c3cf", "#d8b89a", "#a9b4c2", "#efe6d8", "#c9a58c"];
const city = Array.from({ length: 1500 })
  .map((_, i) => {
    const x = (hash(i * 3) - 0.5) * 3600;
    const z = 760 - 2600 * hash(i * 5) ** 1.3;
    const near = Math.hypot(x, z);
    const down = Math.exp(-(((Math.abs(x) - 720) / 260) ** 2));
    const h = 14 + 34 * hash(i * 7) + 230 * down * hash(i * 11) ** 2.2 + 60 * hash(i * 23) ** 6;
    const w = 20 + 26 * hash(i * 13);
    return { near, it: { p: [x, h / 2, z] as V3, s: [w, h, w * (0.7 + 0.7 * hash(i * 17))] as V3, c: B[i % B.length] } };
  })
  .filter((b) => b.near > 215 && b.it.p[2] < 700)
  .map((b) => b.it);
const winMat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.1 });
winMat.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; varying vec3 vNn;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vWp = (modelMatrix*instanceMatrix*vec4(position,1.0)).xyz; vNn = normal;");
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vWp; varying vec3 vNn;")
    .replace("#include <color_fragment>", "#include <color_fragment>\n if(abs(vNn.y)<0.5){ float u = abs(vNn.x)>0.5?vWp.z:vWp.x; float fx=smoothstep(0.3,0.4,abs(fract(u/7.0)-0.5)); float fy=smoothstep(0.24,0.34,abs(fract(vWp.y/6.0)-0.5)); diffuseColor.rgb *= mix(0.42,1.0,max(fx,fy)); }");
};
export const City: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 1, -9280]} receiveShadow>
      <planeGeometry args={[60000, 20000]} />
      <meshStandardMaterial color="#8a8f74" roughness={1} />
    </mesh>
    <mesh position={[0, -4, 730]} receiveShadow>
      <boxGeometry args={[60000, 14, 26]} />
      <meshStandardMaterial color="#d9cdb4" roughness={0.9} />
    </mesh>
    <InstancedCity />
  </group>
);
const InstancedCity: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current!;
    const c = new THREE.Color();
    city.forEach((b, i) => {
      m.setMatrixAt(i, dummy.compose(new THREE.Vector3(...b.p), new THREE.Quaternion(), new THREE.Vector3(...b.s)));
      m.setColorAt(i, c.set(b.c));
    });
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor!.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[boxGeo, winMat, city.length]} frustumCulled={false} castShadow receiveShadow />;
};
/** a generic stepped super-tall, 828 m */
export const Tower: React.FC<{ position: V3; rise?: number }> = ({ position, rise = 1 }) => {
  const items = useMemo(() => {
    const out: { p: V3; s: V3; c: string }[] = [];
    let y = 0;
    [[78, 170], [66, 150], [54, 140], [42, 125], [29, 100], [16, 73]].forEach(([w, h], i) => {
      out.push({ p: [0, y + h / 2, 0], s: [w, h, w], c: i % 2 ? "#47698f" : "#5c82a8" });
      out.push({ p: [0, y + h / 2 - 12, 0], s: [w * 1.35, h - 24, w * 0.5], c: "#365678" });
      y += h;
    });
    out.push({ p: [0, y + 35, 0], s: [5, 70, 5], c: "#e8eef3" });
    return out;
  }, []);
  return (
    <group position={position} scale={[1, Math.max(0.001, rise), 1]}>
      <Instanced geometry={boxGeo} items={items} />
    </group>
  );
};

/* ============================ splash (hundreds of metres tall) ============================ */
const fly: { h: Head; v: V3; p: V3; w: V3 }[] = Array.from({ length: 330 }).map((_, i) => {
  const a = hash(i * 3) * Math.PI * 2;
  const o = 260 + 620 * hash(i * 5);
  return { h: { p: [0, 0, 0], q: new THREE.Quaternion(), s: 20 + 22 * hash(i * 7), c: pick(i).c, k: i % 3 ? 1 : 0 }, p: [Math.cos(a) * 470, 60 + 200 * hash(i * 9), Math.sin(a) * 470], v: [Math.cos(a) * o, 520 + 760 * hash(i * 11), Math.sin(a) * o], w: [9 * (hash(i) - 0.5), 9 * (hash(i * 2) - 0.5), 9 * (hash(i * 4) - 0.5)] };
});
const flyHeads = fly.map((f) => f.h);
export const SPLASH_G = 900;
export const FlyingPeople: React.FC<{ a: number }> = ({ a }) => (
  <Heads
    shadow={false}
    items={flyHeads}
    at={(h, i) => {
      const f = fly[i];
      const y = f.p[1] + f.v[1] * a - 0.5 * SPLASH_G * a * a;
      return y < -30 ? null : { p: [f.p[0] + f.v[0] * a, y, f.p[2] + f.v[2] * a], q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2 + f.w[0] * a, f.w[1] * a * 0.5, f.w[2] * a)), s: h.s };
    }}
  />
);

/* ============================ microscopic: 1 unit = 0.0219 mm, so a 0.07 mm hair is 3.2 units ============================ */
export const HAIR_D = 3.2;
export const FILM = (HAIR_D * 0.0014) / 0.07; // = 0.064
export const Hair: React.FC<{ position: V3 }> = ({ position }) => {
  const g = useMemo(() => {
    const geo = new THREE.CylinderGeometry(1, 1, 40, 128, 420, true);
    geo.rotateZ(Math.PI / 2);
    const p = geo.attributes.position;
    const col = new Float32Array(p.count * 3);
    const a = new THREE.Color("#7a4520");
    const b = new THREE.Color("#2c1408");
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const an = Math.atan2(z, y);
      const u = x * 1.15 + 0.55 * fbm3(Math.cos(an) * 2, Math.sin(an) * 2, x * 0.5, 3) * 2;
      const f = u - Math.floor(u); // overlapping cuticle scales
      const r = (HAIR_D / 2) * (0.965 + 0.035 * f);
      p.setXYZ(i, x, y * r, z * r);
      c.copy(b).lerp(a, 0.25 + 0.75 * f).multiplyScalar(0.8 + 0.4 * fbm3(x * 2, an * 2, 3, 3));
      col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);
  return (
    <mesh geometry={g} position={position} castShadow receiveShadow>
      <meshPhysicalMaterial vertexColors roughness={0.42} clearcoat={0.6} clearcoatRoughness={0.3} side={THREE.DoubleSide} />
    </mesh>
  );
};

/* ============================ the raft of people, any scale ============================ */
const FLAT = [0.42, 2.2, 11, 55, 280, 1400, 7000];
const flat: Head[][] = FLAT.map((r, j) => {
  const out: Head[] = [];
  const st = r * 2.15;
  const n = j === 0 ? 22 : 24;
  let i = j * 9000;
  for (let a = -n; a <= n; a++)
    for (let b = -n; b <= n; b++) {
      i++;
      const x = (a + (b % 2 ? 0.5 : 0) + 0.5 * (hash(i) - 0.5)) * st;
      const z = (b * 0.87 + 0.5 * (hash(i * 3) - 0.5)) * st;
      const d = Math.hypot(x, z);
      if (d > n * st * 0.9 * (0.82 + 0.25 * fbm3((x / d) * 1.5 + 3, (z / d) * 1.5, j, 3))) continue;
      if (j === 0 && Math.hypot(x - 0.45, z) < 0.95) continue;
      // room for the leads and the lens: filled in once the camera has climbed away
      const gap = j === 0 && (Math.hypot(x - 0.45, z) < 1.35 || (z > 0.6 && Math.abs(x) < 0.75 + z * 0.3));
      out.push({ p: [x, 0, z], q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.35 - 0.5 * hash(i * 5), 0.9 * (hash(i * 7) - 0.5), 0.5 * (hash(i * 9) - 0.5))), s: r * (0.85 + 0.3 * hash(i * 11)), gap, ...pick(i) });
    }
  return out;
});
const lens = flat[0].filter((h) => Math.hypot(h.p[0], h.p[2]) < 3.4 && !h.gap);
flat[0] = flat[0].filter((h) => !lens.includes(h));
/** alt = camera height; the heads swap for bigger groups as we climb */
export const Raft: React.FC<{ t: number; alt: number; wave: (x: number, z: number) => number }> = ({ t, alt, wave }) => (
  <>
    {alt < 40 && <Heads hi items={lens} at={(h, i) => ({ p: [h.p[0], wave(h.p[0], h.p[2]) + 0.05 * Math.sin(t * 2.6 + i) + 0.08, h.p[2]], s: h.s })} />}
    {flat.map((items, j) => {
      const r = FLAT[j];
      const inn = j === 0 ? 1 : smooth(clamp01((alt - r * 9) / (r * 7)));
      const out = j === FLAT.length - 1 ? 1 : smooth(clamp01((r * 95 - alt) / (r * 45)));
      const k = inn * out;
      return k > 0.001 ? <Heads key={j} shadow={j < 2} items={items} at={(h, i) => ({ p: [h.p[0], j === 0 ? wave(h.p[0], h.p[2]) + 0.05 * Math.sin(t * 2.6 + i) + 0.08 : 0, h.p[2]], s: h.s * k * (h.gap ? smooth(clamp01((alt - 4.5) / 2.5)) : 1) })} /> : null;
    })}
  </>
);
