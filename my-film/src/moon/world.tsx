import { useMemo } from "react";
import * as THREE from "three";
import { drawTex } from "../core/world";
import { rng } from "../hop/materials";
import type { V3 } from "../kit";

/* ======================= the Moon's surface ======================= */
const R = (seed: number) => rng(seed);
/** equirect albedo: highlands, dark maria, thousands of craters (drawn wider near the poles) */
export const moonTex = () =>
  drawTex("moonAlbedo", 2048, 1024, (g) => {
    const W = 2048,
      H = 1024;
    const r = R(11);
    g.fillStyle = "#a7a39c";
    g.fillRect(0, 0, W, H);
    const blob = (x: number, y: number, rad: number, col: string) => {
      const sx = 1 / Math.max(0.25, Math.cos(((y / H) - 0.5) * Math.PI));
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, col);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.save();
      g.translate(x, y);
      g.scale(sx, 1);
      g.translate(-x, -y);
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, rad, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    // mottling
    for (let i = 0; i < 2600; i++) blob(r() * W, r() * H, 10 + r() * 60, r() < 0.5 ? "rgba(70,68,66,0.10)" : "rgba(235,232,226,0.08)");
    // maria: clustered dark lava plains
    const maria: [number, number, number][] = [
      [520, 380, 210], [690, 450, 170], [610, 560, 150], [430, 520, 120], [820, 360, 120], [760, 600, 110],
      [1500, 440, 160], [1620, 560, 110], [300, 640, 90], [1150, 380, 80], [1260, 620, 90],
    ];
    for (const [x, y, rad] of maria) for (let k = 0; k < 9; k++) blob(x + (r() - 0.5) * rad, y + (r() - 0.5) * rad * 0.6, rad * (0.45 + r() * 0.55), "rgba(52,52,56,0.42)");
    // craters (power law sizes): shadow inside, lit rim, bright floor speck
    for (let i = 0; i < 2200; i++) {
      const y = 40 + r() * (H - 80);
      const x = r() * W;
      const rad = 2 + Math.pow(r(), 3.2) * 46;
      const sx = 1 / Math.max(0.3, Math.cos((y / H - 0.5) * Math.PI));
      g.save();
      g.translate(x, y);
      g.scale(sx, 1);
      g.fillStyle = `rgba(40,38,36,${0.3 + r() * 0.2})`;
      g.beginPath();
      g.arc(rad * 0.12, rad * 0.12, rad * 0.86, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = `rgba(250,248,240,${0.28 + r() * 0.2})`;
      g.lineWidth = Math.max(1, rad * 0.16);
      g.beginPath();
      g.arc(0, 0, rad, Math.PI * 0.9, Math.PI * 1.9);
      g.stroke();
      g.restore();
    }
    // three young craters with bright rays
    for (const [x, y] of [[720, 760], [1320, 300], [400, 300]] as [number, number][]) {
      for (let k = 0; k < 26; k++) {
        const a = r() * Math.PI * 2;
        const len = 60 + r() * 220;
        g.strokeStyle = "rgba(255,255,250,0.10)";
        g.lineWidth = 3 + r() * 6;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * len * 1.3, y + Math.sin(a) * len);
        g.stroke();
      }
      blob(x, y, 22, "rgba(255,255,250,0.85)");
    }
  });
/** glowing fault lines for the break-up */
export const crackTex = () =>
  drawTex("moonCracks", 1024, 512, (g) => {
    const r = R(5);
    g.fillStyle = "#000";
    g.fillRect(0, 0, 1024, 512);
    g.strokeStyle = "#fff";
    g.lineCap = "round";
    const walk = (x: number, y: number, a: number, n: number, w: number) => {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      for (let i = 0; i < n; i++) {
        a += (r() - 0.5) * 0.9;
        x += Math.cos(a) * 14;
        y += Math.sin(a) * 9;
        g.lineTo(x, y);
        if (r() < 0.07 && w > 1.5) {
          g.stroke();
          walk(x, y, a + (r() - 0.5) * 2, n / 2, w * 0.6);
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(x, y);
        }
      }
      g.stroke();
    };
    for (let i = 0; i < 14; i++) walk(r() * 1024, 80 + r() * 352, r() * Math.PI * 2, 50, 5);
  });

const moonMat = () => {
  const m = new THREE.MeshStandardMaterial({ map: moonTex(), bumpMap: moonTex(), bumpScale: 2.5, roughness: 1, metalness: 0, emissive: new THREE.Color("#9fb4d8"), emissiveIntensity: 0.04, fog: false });
  m.emissiveMap = null;
  return m;
};
const sphere = new THREE.SphereGeometry(1, 160, 96);

/** The Moon as a sky object: always at `dir` from the camera, `angR` radians in angular radius.
 *  haze 0..1 veils it with daylight sky colour (it is seen through the atmosphere). */
export const SkyMoon: React.FC<{ center: V3; dir: V3; angR: number; spin?: number; haze?: number; hazeCol?: string; shine?: number }> = ({ center, dir, angR, spin = 0, haze = 0.25, hazeCol = "#8fb4e0", shine = 0.04 }) => {
  const m = useMemo(moonMat, []);
  const veil = useMemo(() => new THREE.MeshBasicMaterial({ color: hazeCol, transparent: true, opacity: haze, depthWrite: false, fog: false }), []);
  veil.color.set(hazeCol);
  veil.opacity = haze;
  m.emissiveIntensity = shine;
  const D = 2600;
  const d = new THREE.Vector3(...dir).normalize();
  const rad = D * Math.sin(angR);
  return (
    <group position={[center[0] + d.x * D, center[1] + d.y * D, center[2] + d.z * D]}>
      <mesh geometry={sphere} material={m} scale={rad} rotation={[0.35, 1.9 + spin, 0.1]} />
      <mesh geometry={sphere} material={veil} scale={rad * 1.002} />
    </group>
  );
};

/* ======================= tide sea (displaced on the CPU) ======================= */
const seaGeo = (() => {
  let g: THREE.PlaneGeometry | null = null;
  return () => {
    if (g) return g;
    g = new THREE.PlaneGeometry(5000, 4000, 220, 260);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, -2000 - 2);
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    return g;
  };
})();
const tideMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.12, envMapIntensity: 0.5 });
const SEA = new THREE.Color("#1c7d99");
const DEEP = new THREE.Color("#0f4f6c");
const FOAM = new THREE.Color("#f4fbff");
/** bulge: a wide mound far out (the tide), wallZ/wallH: a breaking wall moving toward +z */
export const TideSea: React.FC<{ t: number; bulgeH: number; wallZ: number; wallH: number }> = ({ t, bulgeH, wallZ, wallH }) => {
  const g = seaGeo();
  const pos = g.attributes.position as THREE.BufferAttribute;
  const col = g.attributes.color as THREE.BufferAttribute;
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    let y = 0.12 * Math.sin(x * 0.07 + t * 1.3) * Math.sin(z * 0.05 - t * 0.9) + 0.06 * Math.sin(x * 0.21 - z * 0.13 + t * 2.1);
    let foam = 0;
    if (bulgeH > 0) {
      const dz = z + 2600;
      y += bulgeH * Math.exp(-(x * x) / (1400 * 1400) - (dz * dz) / (900 * 900));
    }
    if (wallH > 0) {
      const wob = 1 + 0.08 * Math.sin(x * 0.012 + 1.3) + 0.05 * Math.sin(x * 0.031);
      const d = wallZ - z; // >0 behind the front
      let h = 0;
      if (d >= 0) h = wallH * wob * (1 - Math.exp(-d / 55)) * Math.exp(-Math.max(0, d - 260) / 900);
      else h = wallH * wob * Math.max(0, 1 + d / 14) ** 2 * 0.15;
      y += h;
      if (d > -12 && d < 70) foam = Math.max(foam, Math.min(1, (1 - Math.abs(d - 18) / 55) * 1.6));
      foam = Math.max(foam, Math.min(1, (h / (wallH * wob) - 0.82) * 6));
    }
    pos.setY(i, y);
    c.copy(SEA).lerp(DEEP, Math.min(1, Math.max(0, -z / 2500)));
    c.lerp(FOAM, Math.max(0, Math.min(1, foam)));
    col.setXYZ(i, c.r, c.g, c.b);
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;
  g.computeVertexNormals();
  return <mesh geometry={g} material={tideMat} position={[0, -0.05, 0]} receiveShadow frustumCulled={false} />;
};

/* ======================= space ======================= */
export const MOON_R = 1737 / 6371;
export const MOON_D = 8508 / 6371;
export const SpaceMoon: React.FC<{ position: V3; crack: number; spin?: number; stretch?: number }> = ({ position, crack, spin = 0, stretch = 0 }) => {
  const m = useMemo(() => {
    const x = moonMat();
    x.fog = false;
    x.bumpScale = 1.2;
    x.emissive = new THREE.Color("#ff6a1a");
    x.emissiveMap = crackTex();
    return x;
  }, []);
  m.emissiveIntensity = crack * 2.6;
  // face the Earth: local +x points at the origin
  const a = Math.atan2(-position[2], -position[0]);
  return (
    <group position={position} rotation={[0, -a, 0]}>
      <mesh geometry={sphere} material={m} scale={[MOON_R * (1 + stretch), MOON_R * (1 - stretch * 0.35), MOON_R * (1 - stretch * 0.35)]} rotation={[0, spin, 0]} />
    </group>
  );
};

const rockGeo = new THREE.IcosahedronGeometry(1, 0);
const rockMat = new THREE.MeshStandardMaterial({ color: "#9b968e", roughness: 1, flatShading: true });
const hotMat = new THREE.MeshStandardMaterial({ color: "#3a2a22", emissive: new THREE.Color("#ff6a1a"), emissiveIntensity: 1.6, roughness: 1, flatShading: true });
type Frag = { dir: THREE.Vector3; s: number; u: number; dr: number; dy: number; spin: V3; hot: boolean };
const FRAGS: Frag[] = (() => {
  const r = rng(77);
  const out: Frag[] = [];
  for (let i = 0; i < 900; i++) {
    const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    out.push({ dir: v, s: 0.004 + Math.pow(r(), 3) * 0.05, u: r(), dr: (r() - 0.5) * 0.45, dy: (r() - 0.5) * 0.02, spin: [r() * 6, r() * 6, r() * 6], hot: r() < 0.18 });
  }
  return out;
})();
/** The Moon's rubble. burst 0..1: blown apart in place; spread 0..1: smeared along the orbit into a ring.
 *  theta0: orbit angle of the Moon (around +y). */
export const Fragments: React.FC<{ burst: number; spread: number; theta0: number; t: number }> = ({ burst, spread, theta0, t }) => {
  const meshes = useMemo(() => {
    const a = new THREE.InstancedMesh(rockGeo, rockMat, FRAGS.length);
    const b = new THREE.InstancedMesh(rockGeo, hotMat, FRAGS.length);
    a.frustumCulled = b.frustumCulled = false;
    return [a, b];
  }, []);
  const o = new THREE.Object3D();
  const counts = [0, 0];
  const eb = 1 - Math.pow(1 - burst, 3);
  for (const f of FRAGS) {
    // burst: around the Moon's centre
    const th = theta0 + (f.u - 0.5) * Math.PI * 2 * spread * spread;
    const ringR = MOON_D + f.dr * spread;
    const cx = Math.cos(th) * ringR;
    const cz = Math.sin(th) * ringR;
    const out = MOON_R * (0.55 + 0.45 * Math.abs(f.dir.x)) * (1 + eb * 0.9) * (1 - spread);
    o.position.set(cx + f.dir.x * out, f.dir.y * out * (1 - spread) + f.dy * spread, cz + f.dir.z * out);
    o.rotation.set(f.spin[0] + t * 0.4, f.spin[1] + t * 0.3, f.spin[2]);
    o.scale.setScalar(f.s * (1 - 0.5 * spread) * (0.5 + 0.5 * eb));
    o.updateMatrix();
    const k = f.hot && spread < 0.6 ? 1 : 0;
    meshes[k].setMatrixAt(counts[k]++, o.matrix);
  }
  meshes[0].count = counts[0];
  meshes[1].count = counts[1];
  meshes[0].instanceMatrix.needsUpdate = meshes[1].instanceMatrix.needsUpdate = true;
  hotMat.emissiveIntensity = 1.6 * (1 - spread);
  return (
    <>
      <primitive object={meshes[0]} />
      <primitive object={meshes[1]} />
    </>
  );
};

/** Saturn-style ring in the XZ plane (radius in Earth radii), banded by radius */
const ringMat = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: { op: { value: 1 }, lit: { value: 1 } },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float op; uniform float lit; varying vec2 vP;
      float h(float x){ return fract(sin(x*127.1)*43758.5453); }
      void main(){
        float r = length(vP);
        float k = (r - 1.1) / 0.55;
        float bands = 0.55 + 0.25*sin(r*140.0) + 0.2*sin(r*57.0+1.3) + 0.15*h(floor(r*400.0));
        float edge = smoothstep(0.0, 0.08, k) * smoothstep(1.0, 0.8, k);
        float gap = 1.0 - 0.8*smoothstep(0.012, 0.0, abs(k-0.62));
        float a = clamp(bands * edge * gap, 0.0, 1.0) * op;
        vec3 c = mix(vec3(0.72,0.68,0.62), vec3(0.95,0.9,0.82), bands) * lit;
        gl_FragColor = vec4(c, a * 0.9);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
const ringGeo = new THREE.RingGeometry(1.1, 1.65, 512, 4);
export const RingBand: React.FC<{ op: number; lit?: number; rotation?: V3; position?: V3; scale?: number }> = ({ op, lit = 1, rotation = [-Math.PI / 2, 0, 0], position = [0, 0, 0], scale = 1 }) => {
  const m = useMemo(ringMat, []);
  m.uniforms.op.value = op;
  m.uniforms.lit.value = lit;
  if (op <= 0.001) return null;
  return <mesh geometry={ringGeo} material={m} rotation={rotation} position={position} scale={scale} renderOrder={2} frustumCulled={false} />;
};

/** 3D arrow along +x of length len */
export const Arrow: React.FC<{ position: V3; rotY: number; len: number; w: number; color: string; op: number }> = ({ position, rotY, len, w, color, op }) => {
  if (op <= 0.01 || len <= 0.001) return null;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[len * 0.4, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[w * 0.45, w * 0.45, len * 0.8, 16]} />
        <meshBasicMaterial color={color} transparent opacity={op} toneMapped={false} />
      </mesh>
      <mesh position={[len * 0.9, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[w, len * 0.22, 24]} />
        <meshBasicMaterial color={color} transparent opacity={op} toneMapped={false} />
      </mesh>
    </group>
  );
};
