import { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { DustPuff, House, Tree } from "../hop/props";
import { V3, hash } from "../kit";
import { Bld, makeTown } from "../kit/land";
import { HIT, N, TH, TW, TWX, X, angles, hOf, start } from "./timeline";

/* ---------------- dominoes ---------------- */
const GEO = new RoundedBoxGeometry(TH, 1, 0.5, 5, 0.03);
const PIPS: [number, number][][] = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
const face = (a: number, b: number, bg: string, fg: string) => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 1024;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 1024);
  const dot = (x: number, y: number) => {
    const gr = g.createRadialGradient(x - 8, y - 10, 6, x, y, 54);
    gr.addColorStop(0, fg);
    gr.addColorStop(0.86, fg);
    gr.addColorStop(1, "rgba(0,0,0,0.55)");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, 50, 0, 7);
    g.fill();
  };
  PIPS[a].forEach(([x, y]) => dot(256 + x * 135, 262 + y * 135));
  PIPS[b].forEach(([x, y]) => dot(256 + x * 135, 762 + y * 135));
  g.fillStyle = "rgba(0,0,0,0.5)";
  g.fillRect(50, 503, 412, 14);
  g.fillStyle = "rgba(255,255,255,0.35)";
  g.fillRect(50, 517, 412, 5);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const cache = new Map<number, THREE.Material[]>();
const mats = (n: number) => {
  if (!cache.has(n)) {
    const last = n === N;
    const hue = (((44 - n * 10.5) % 360) + 360) % 360;
    const col = last ? "#15161c" : `hsl(${hue.toFixed(0)}, 82%, ${n < 5 ? 54 : 50}%)`;
    const o = { roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 };
    const f = new THREE.MeshPhysicalMaterial({ ...o, map: face(n % 7 || 6, (n * 3) % 6 || 5, col, "#ffffff") });
    const p = new THREE.MeshPhysicalMaterial({ ...o, color: col });
    cache.set(n, [f, f, p, p, p, p]);
  }
  return cache.get(n)!;
};
export const Dominoes: React.FC<{ t: number; from: number; to: number; dust?: boolean }> = ({ t, from, to, dust = true }) => {
  const th = angles(t);
  const out: React.ReactNode[] = [];
  for (let n = Math.max(1, from); n <= Math.min(N, to); n++) {
    const h = hOf(n);
    out.push(
      <group key={n} position={[X[n] + (TH * h) / 2, 0, 0]} rotation={[0, 0, -th[n]]} scale={h}>
        <mesh geometry={GEO} material={mats(n)} position={[-TH / 2, 0.5, 0]} castShadow receiveShadow />
      </group>,
    );
    const k = (t - start(n + 1) - 0.12) / (0.5 + 0.06 * n);
    if (dust && n > 11 && n < N && k > 0 && k < 1)
      out.push(
        <group key={`d${n}`} position={[X[n] + h * 0.75, 0, h * 0.12]}>
          <DustPuff k={k} count={12} spread={h * 0.75} size={h * 0.42} lift={h * 0.2} color="#e6ddcc" opacity={0.8} seed={n} />
        </group>,
      );
  }
  return <>{out}</>;
};

/* ---------------- the skyscraper: an invented art-deco tower, 381 m ---------------- */
const stone = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.55, clearcoat: 0.3 });
stone.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vQ; varying vec3 vQn;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vQ=(instanceMatrix*vec4(position,1.0)).xyz; vQn=normal;");
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vQ; varying vec3 vQn; float gG;")
    .replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      gG=0.0; if(abs(vQn.y)<0.5){ float u=abs(vQn.x)>0.5?vQ.z:vQ.x; vec2 q=vec2(u/5.0,vQ.y/4.2); vec2 f=abs(fract(q)-0.5); float pw=length(fwidth(q)); float w=(1.0-smoothstep(0.24-pw,0.24+pw,f.x))*(1.0-smoothstep(0.34-pw,0.34+pw,f.y)); w=mix(0.33,w,1.0-smoothstep(0.5,1.5,pw)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.07,0.13,0.2),w); gG=w; }`,
    )
    .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,0.1,gG);");
};
const boxG = new THREE.BoxGeometry(1, 1, 1);
export const ROOF = 318;
const TPARTS: [number, number, number, number, number, string][] = [
  // x,z size, y0, height
  [74, 84, 0, 60, 0, "#ffcf9e"],
  [62, 70, 60, 70, 0, "#ffc08a"],
  [62, 40, 130, 90, 0, "#ffb27a"],
  [44, 58, 130, 120, 0, "#ffc08a"],
  [44, 44, 250, 60, 0, "#ffcf9e"],
  [48, 48, 306, 5, 0, "#fff0dc"],
];
export const Skyscraper: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const m = useMemo(() => {
    const im = new THREE.InstancedMesh(boxG, stone, TPARTS.length);
    const o = new THREE.Object3D();
    TPARTS.forEach(([w, d, y, h, , c], i) => {
      o.position.set(0, y + h / 2, 0);
      o.scale.set(w, h, d);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, new THREE.Color(c));
    });
    im.castShadow = im.receiveShadow = true;
    im.frustumCulled = false;
    return im;
  }, []);
  const a = angles(t)[N + 1];
  return (
    <group position={[TWX + TW.th / 2, 0, 0]} rotation={[0, 0, -a]}>
      <group position={[-TW.th / 2, 0, 0]}>
        <primitive object={m} />
        {/* roof: a low wall, a water tank and a mast */}
        <mesh position={[13, ROOF - 7 + 11, -13]} castShadow>
          <cylinderGeometry args={[5, 5, 9, 24]} />
          <meshStandardMaterial color="#a8663f" roughness={0.8} />
        </mesh>
        <mesh position={[13, ROOF - 7 + 18, -13]} castShadow>
          <coneGeometry args={[5.8, 5, 24]} />
          <meshStandardMaterial color="#5b4436" roughness={0.8} />
        </mesh>
        <mesh position={[-12, ROOF + 28, -14]} castShadow>
          <cylinderGeometry args={[0.4, 1.2, 70, 12]} />
          <meshStandardMaterial color="#e84a3c" roughness={0.4} metalness={0.4} />
        </mesh>
        {children}
      </group>
    </group>
  );
};

/* ---------------- a clock tower, 96 m ---------------- */
const dial = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f7f3e2";
  g.fillRect(0, 0, 512, 512);
  g.translate(256, 256);
  g.strokeStyle = "#1c2a44";
  g.lineWidth = 16;
  g.beginPath();
  g.arc(0, 0, 236, 0, 7);
  g.stroke();
  for (let i = 0; i < 12; i++) {
    g.save();
    g.rotate((i * Math.PI) / 6);
    g.fillStyle = "#1c2a44";
    g.fillRect(-9, -220, 18, 46);
    g.restore();
  }
  g.lineCap = "round";
  g.lineWidth = 22;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(-60, -110);
  g.stroke();
  g.lineWidth = 14;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(95, -165);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
export const ClockTower: React.FC<{ position: V3; rotation?: number }> = ({ position, rotation = 0 }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    <mesh position={[0, 28, 0]} castShadow receiveShadow>
      <boxGeometry args={[12, 56, 12]} />
      <meshStandardMaterial color="#d9b878" roughness={0.8} />
    </mesh>
    {[-4.6, -1.5, 1.5, 4.6].map((x) => (
      <mesh key={x} position={[x, 28, 6.1]} castShadow>
        <boxGeometry args={[1, 54, 0.7]} />
        <meshStandardMaterial color="#c49f5e" roughness={0.8} />
      </mesh>
    ))}
    <mesh position={[0, 62, 0]} castShadow receiveShadow>
      <boxGeometry args={[14.5, 13, 14.5]} />
      <meshStandardMaterial color="#e2c68c" roughness={0.75} />
    </mesh>
    {[0, 1, 2, 3].map((i) => (
      <group key={i} rotation={[0, (i * Math.PI) / 2, 0]}>
        <mesh position={[0, 62, 7.4]}>
          <circleGeometry args={[5, 48]} />
          <meshStandardMaterial map={dial} roughness={0.4} emissive="#ffffff" emissiveMap={dial} emissiveIntensity={0.25} />
        </mesh>
      </group>
    ))}
    <mesh position={[0, 74, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <coneGeometry args={[10, 11, 4]} />
      <meshStandardMaterial color="#3d4f5e" roughness={0.5} metalness={0.3} />
    </mesh>
    <mesh position={[0, 81, 0]} castShadow>
      <boxGeometry args={[6, 6, 6]} />
      <meshStandardMaterial color="#e2c68c" roughness={0.7} />
    </mesh>
    <mesh position={[0, 90, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <coneGeometry args={[4.6, 13, 4]} />
      <meshStandardMaterial color="#3d4f5e" roughness={0.5} metalness={0.3} />
    </mesh>
  </group>
);

/* ---------------- the garden path and the town round the chain ---------------- */
export const TOWN: Bld[] = makeTown({
  r0: 60,
  r1: 1900,
  core: [980, -330],
  tall: 230,
  seed: 8,
  keep: (x, z) => (x > 0 ? Math.abs(z) > 34 + x * 0.24 && !(z > 0 && x < 260 && z < 260) : Math.abs(z) > 40 || x < -90) && Math.hypot(x - X[26] - 40, z + 105) > 34 && !(x > 700 && x < 1500 && Math.abs(z) < 190),
}).filter((b) => !(b.z > 0 && b.z < 620 && b.x > -330 && b.x < 460 && b.h > b.z * 0.085)); // keep the chase camera's path clear
const slab = new THREE.MeshStandardMaterial({ color: "#cfc7ba", roughness: 0.9 });
slab.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vQ;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vQ=(modelMatrix*vec4(position,1.0)).xyz;");
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", `#include <common>\nvarying vec3 vQ; float hs(vec2 p){ p=fract(p*vec2(0.1031,0.103)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }`)
    .replace("#include <color_fragment>", `#include <color_fragment>\n vec2 q=vQ.xz; float px=length(fwidth(q)); float g=0.0,a=0.5,f=6.0; for(int i=0;i<8;i++){ g+=a*mix(0.5,ns(q*f),1.0-smoothstep(0.2,0.8,px*f)); f*=2.7; a*=0.62; } diffuseColor.rgb*=0.52+0.55*g; diffuseColor.rgb*=mix(vec3(1.05,0.97,0.88),vec3(0.92,0.97,1.04),ns(q*3.0));`);
};
export const Path: React.FC = () => (
  <group>
    {Array.from({ length: 9 }).map((_, i) => (
      <mesh key={i} position={[-1.35 + i * 1.02, -0.05, 0]} material={slab} receiveShadow castShadow>
        <boxGeometry args={[1.005, 0.1, 3.4]} />
      </mesh>
    ))}
  </group>
);
export const Garden: React.FC = () => (
  <group>
    <House position={[X[20] + 9, 0, -15]} rotation={0} w={8} h={5.4} d={6} wall="#f3e6cf" roof="#8d4a3a" door="#2f6fdb" brick={false} />
    <House position={[X[20] - 6, 0, -17]} w={7} h={5} d={6} wall="#dfe9ef" roof="#5b6370" door="#d8433b" />
    <House position={[-16, 0, -14]} w={7} h={5} d={6} wall="#ffd9c2" roof="#7a4038" door="#2f9e62" />
    <House position={[X[20] + 26, 0, -20]} w={8} h={5} d={6} wall="#e8efd8" roof="#4f5a52" door="#d8433b" brick={false} />
    {[[-9, -9, 1.2], [1.5, -13, 1.4], [6, -16, 1.2], [18, -9.5, 1.1], [-22, -7, 1.3], [-6, -18, 1.5], [30, -12, 1.3], [44, -26, 1.6], [58, -34, 1.6]].map(([x, z, s], i) => (
      <Tree key={i} position={[x, 0, z]} s={s} color={["#4f8f3a", "#5d9a3d", "#3f7f35"][i % 3]} />
    ))}
  </group>
);
export const Pea: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position}>
    <mesh castShadow receiveShadow>
      <sphereGeometry args={[0.004, 48, 32]} />
      <meshPhysicalMaterial color="#6cc22e" roughness={0.35} clearcoat={0.6} sheen={0.5} sheenColor="#d8ff9a" />
    </mesh>
    <mesh position={[0.0012, 0.0036, 0.0012]} scale={[1, 0.4, 1]}>
      <sphereGeometry args={[0.0006, 12, 8]} />
      <meshStandardMaterial color="#d8d08a" />
    </mesh>
  </group>
);
/** what comes out of a sneeze */
export const Droplets: React.FC<{ a: number; from: V3; to: V3 }> = ({ a, from, to }) =>
  a <= 0 || a > 0.7 ? null : (
    <>
      {Array.from({ length: 60 }).map((_, i) => {
        const k = Math.min(1, (a * (1.6 + 2.6 * hash(i))) / 0.55);
        const sp = 0.42 * k;
        const s = 0.004 + 0.009 * hash(i * 3) ** 2;
        return (
          <mesh key={i} position={[from[0] + (to[0] - from[0]) * k + (hash(i * 5) - 0.5) * sp, from[1] + (to[1] - from[1]) * k + (hash(i * 7) - 0.4) * sp * 0.8, from[2] + (to[2] - from[2]) * k + (hash(i * 9) - 0.5) * sp]} scale={k >= 1 ? 0 : s}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshPhysicalMaterial color="#dff4ff" roughness={0.05} clearcoat={1} transparent opacity={0.8} />
          </mesh>
        );
      })}
    </>
  );
void HIT;
