import { useMemo } from "react";
import * as THREE from "three";
import { drawTex } from "../core/world";
import { rng } from "../hop/materials";
import type { V3 } from "../kit";

/* ======================= the Moon's surface ======================= */
const R = (seed: number) => rng(seed);
/** equirect albedo: highlands, dark maria, thousands of craters (drawn wider near the poles) */
export const moonTex = () =>
  drawTex("moonAlbedo4", 4096, 2048, (g) => {
    const W = 4096,
      H = 2048;
    const r = R(11);
    g.fillStyle = "#a9a59e";
    g.fillRect(0, 0, W, H);
    const stretch = (y: number) => 1 / Math.max(0.3, Math.cos((y / H - 0.5) * Math.PI));
    const blob = (x: number, y: number, rad: number, col: string) => {
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
      gr.addColorStop(0, col);
      gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)"));
      g.save();
      g.translate(x, y);
      g.scale(stretch(y), 1);
      g.fillStyle = gr;
      g.beginPath();
      g.arc(0, 0, rad, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    // fine mottling at several scales
    for (let i = 0; i < 9000; i++) blob(r() * W, r() * H, 4 + Math.pow(r(), 2) * 90, r() < 0.5 ? "rgba(80,78,74,0.07)" : "rgba(238,235,228,0.06)");
    // maria: the familiar dark "face" (clusters of soft blobs)
    const maria: [number, number, number][] = [
      [1040, 760, 330], [1380, 900, 260], [1220, 1120, 240], [860, 1040, 200], [1640, 720, 200], [1520, 1200, 170],
      [3000, 880, 250], [3240, 1120, 170], [600, 1280, 150], [2300, 760, 120], [2520, 1240, 140],
    ];
    for (const [x, y, rad] of maria) for (let k = 0; k < 22; k++) blob(x + (r() - 0.5) * rad * 1.4, y + (r() - 0.5) * rad * 0.8, rad * (0.3 + r() * 0.5), "rgba(58,58,62,0.28)");
    // craters: many small, few large. Soft bowl: shaded on one side, lit on the other.
    for (let i = 0; i < 20000; i++) {
      const y = 60 + r() * (H - 120);
      const x = r() * W;
      const rad = 1.2 + Math.pow(r(), 6) * 24;
      g.save();
      g.translate(x, y);
      g.scale(stretch(y), 1);
      g.fillStyle = `rgba(96,93,88,${0.18 + r() * 0.14})`;
      g.beginPath();
      g.arc(0, 0, rad, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = Math.max(1, rad * 0.22);
      g.strokeStyle = `rgba(32,30,28,${0.32 + r() * 0.2})`;
      g.beginPath();
      g.arc(0, 0, rad * 0.86, Math.PI * 0.95, Math.PI * 1.75);
      g.stroke();
      g.strokeStyle = `rgba(255,252,244,${0.26 + r() * 0.18})`;
      g.beginPath();
      g.arc(0, 0, rad * 0.92, Math.PI * -0.05, Math.PI * 0.75);
      g.stroke();
      g.restore();
    }
    // two young craters with bright rays (like Tycho and Copernicus)
    for (const [x, y] of [[1440, 1520], [1180, 820]] as [number, number][]) {
      for (let k = 0; k < 40; k++) {
        const a = r() * Math.PI * 2;
        const len = 120 + r() * 520;
        g.strokeStyle = "rgba(255,255,250,0.06)";
        g.lineWidth = 4 + r() * 10;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * len * 1.3, y + Math.sin(a) * len);
        g.stroke();
      }
      blob(x, y, 30, "rgba(255,255,250,0.8)");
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

/** seamless tile of small craters (drawn with wrap-around copies) */
export const moonDetail = () => {
  const t = drawTex("moonDetail", 1024, 1024, (g) => {
    const r = R(23);
    g.fillStyle = "rgb(128,128,128)";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 2600; i++) {
      const x0 = r() * 1024;
      const y0 = r() * 1024;
      const rad = 1.5 + Math.pow(r(), 4) * 34;
      const a = 0.25 + r() * 0.25;
      for (const dx of [-1024, 0, 1024])
        for (const dy of [-1024, 0, 1024]) {
          const x = x0 + dx;
          const y = y0 + dy;
          if (x < -rad || x > 1024 + rad || y < -rad || y > 1024 + rad) continue;
          g.fillStyle = `rgba(100,100,100,${a * 0.6})`;
          g.beginPath();
          g.arc(x, y, rad, 0, Math.PI * 2);
          g.fill();
          g.lineWidth = Math.max(1, rad * 0.2);
          g.strokeStyle = `rgba(40,40,40,${a})`;
          g.beginPath();
          g.arc(x, y, rad * 0.88, Math.PI * 0.95, Math.PI * 1.75);
          g.stroke();
          g.strokeStyle = `rgba(230,230,230,${a})`;
          g.beginPath();
          g.arc(x, y, rad * 0.92, Math.PI * -0.05, Math.PI * 0.75);
          g.stroke();
        }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  return t;
};
const moonMat = () => {
  const m = new THREE.MeshStandardMaterial({ map: moonTex(), roughness: 1, metalness: 0, emissive: new THREE.Color("#9fb4d8"), emissiveIntensity: 0.04, fog: false });
  m.emissiveMap = null;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.detail = { value: moonDetail() };
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <map_pars_fragment>", "#include <map_pars_fragment>\nuniform sampler2D detail;")
      .replace(
        "#include <map_fragment>",
        "#include <map_fragment>\n diffuseColor.rgb *= (texture2D(detail, vMapUv * vec2(24.0, 12.0)).rgb * 2.0) * (texture2D(detail, vMapUv * vec2(96.0, 48.0) + 0.37).rgb * 0.6 + 0.4 * 2.0 * 0.5 + 0.0) ;",
      );
  };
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
      <group rotation={[Math.PI / 2, 0, 0]}>
        <mesh geometry={sphere} material={m} scale={rad} rotation={[0, 0.9 + spin, 0]} />
      </group>
      <mesh geometry={sphere} material={veil} scale={rad * 1.002} />
    </group>
  );
};

/* ======================= tide sea (displaced on the CPU) ======================= */
const seaGeo = (() => {
  let g: THREE.PlaneGeometry | null = null;
  return () => {
    if (g) return g;
    g = new THREE.PlaneGeometry(5000, 1, 220, 300);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = p.getZ(i) + 0.5; // 0 (far) .. 1 (shore)
      p.setZ(i, -2 - 4000 * Math.pow(1 - u, 1.8));
    }
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    return g;
  };
})();
const tideMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.12, envMapIntensity: 0.5 });
const SEA = new THREE.Color("#1c7d99");
const FACE = new THREE.Color("#0d5d6e");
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
      const dz = z + 1500;
      const b = bulgeH * Math.exp(-(x * x) / (900 * 900) - (dz * dz) / (420 * 420));
      y += b;
      foam = Math.max(foam, Math.min(1, (b / bulgeH - 0.86) * 8));
    }
    if (wallH > 0) {
      const wob = 1 + 0.08 * Math.sin(x * 0.012 + 1.3) + 0.05 * Math.sin(x * 0.031);
      const d = wallZ - z; // >0 behind the front
      let h = 0;
      if (d >= 0) h = wallH * wob * (1 - Math.exp(-d / 55)) * Math.exp(-Math.max(0, d - 260) / 900);
      else h = wallH * wob * Math.max(0, 1 + d / 14) ** 2 * 0.15;
      y += h;
      if (d > -14 && d < 4) foam = Math.max(foam, 1 - Math.abs(d + 5) / 9);
      foam = Math.max(foam, Math.min(1, (h / (wallH * wob) - 0.9) * 10));
    }
    pos.setY(i, y);
    c.copy(SEA).lerp(DEEP, Math.min(1, Math.max(0, -z / 2500)));
    if (wallH > 0) c.lerp(FACE, Math.min(1, Math.max(0, (y - 2) / (wallH * 0.3))));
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
        float bands = 0.62 + 0.14*sin(r*38.0) + 0.1*sin(r*91.0+1.3) + 0.08*h(floor(r*600.0));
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
