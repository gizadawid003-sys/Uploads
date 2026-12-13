import { useMemo } from "react";
import * as THREE from "three";
import { rng } from "../hop/materials";
import { earthTextures, fbm3, noise3 } from "../hop/textures";
import { lerp, smooth } from "./timeline";

export type V3 = [number, number, number];

/* ---------------- texture helpers ---------------- */
const cache = new Map<string, THREE.Texture>();
export const pixTex = (key: string, w: number, h: number, px: (u: number, v: number) => [number, number, number, number?], srgb = true) => {
  if (!cache.has(key)) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d")!;
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const [r, gg, b, a = 255] = px(x / w, y / h);
        const i = (y * w + x) * 4;
        img.data[i] = r;
        img.data[i + 1] = gg;
        img.data[i + 2] = b;
        img.data[i + 3] = a;
      }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    cache.set(key, t);
  }
  return cache.get(key)!;
};
export const drawTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  if (!cache.has(key)) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    cache.set(key, t);
  }
  return cache.get(key)!;
};
export const fresnel = (color: string, power: number, intensity: number, side: THREE.Side) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side,
    blending: THREE.AdditiveBlending,
    uniforms: { glow: { value: new THREE.Color(color) }, power: { value: power }, intensity: { value: intensity } },
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <logdepthbuf_pars_fragment>
      uniform vec3 glow; uniform float power; uniform float intensity; varying vec3 vN; varying vec3 vV;
      void main(){
        #include <logdepthbuf_fragment>
        float f = pow(1.0 - abs(dot(vN, vV)), power); gl_FragColor = vec4(glow * f * intensity, f); }`,
  });
const NOISE_GLSL = `
  float h3(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float n3(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
    return mix(mix(mix(h3(i+vec3(0,0,0)),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y), f.z); }
  float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*n3(p); p*=2.03; a*=0.5; } return s; }
`;

/* =================================================================== */
/*                               SPACE                                 */
/* =================================================================== */
const OUTER_CORE = 3480 / 6371;
const INNER_CORE = 1220 / 6371;
const CRUST = 0.975;
/** Cut-face shader: layers by radius, convection in the outer core, all driven by heat. */
const cutMat = () =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { heat: { value: 1 }, time: { value: 0 } },
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <logdepthbuf_pars_fragment>
      uniform float heat; uniform float time; varying vec2 vP;
      ${NOISE_GLSL}
      void main(){
        #include <logdepthbuf_fragment>
        float r = length(vP);
        float a = atan(vP.y, vP.x);
        vec3 col;
        if (r > ${CRUST.toFixed(4)}) {
          col = vec3(0.36, 0.27, 0.2);
        } else if (r > ${OUTER_CORE.toFixed(4)}) {
          float k = (r - ${OUTER_CORE.toFixed(4)}) / (${(CRUST - OUTER_CORE).toFixed(4)});
          float n = fbm(vec3(vP*4.0, time*0.08));
          vec3 hot = mix(vec3(0.85, 0.22, 0.04), vec3(0.42, 0.1, 0.05), k) * (0.75 + 0.4*n);
          vec3 cold = mix(vec3(0.32, 0.16, 0.1), vec3(0.22, 0.15, 0.12), k) * (0.8 + 0.3*n);
          col = mix(cold, hot, heat);
        } else if (r > ${INNER_CORE.toFixed(4)}) {
          // swirling liquid iron: noise advected around the centre
          float sw = a + time * 0.6 * heat + 2.5 * sin(r * 14.0 - time * 0.9 * heat);
          float n = fbm(vec3(cos(sw)*r*6.0, sin(sw)*r*6.0, time*0.3*heat));
          vec3 hot = mix(vec3(1.0, 0.45, 0.05), vec3(1.0, 0.72, 0.2), n) * (0.95 + 0.4*n);
          vec3 cold = vec3(0.16, 0.14, 0.14) * (0.8 + 0.4*n);
          col = mix(cold, hot, heat);
        } else {
          float n = fbm(vec3(vP*12.0, 1.0));
          vec3 hot = vec3(1.0, 0.95, 0.75) * (1.6 + 0.3*n);
          vec3 cold = vec3(0.3, 0.3, 0.32) * (0.9 + 0.2*n);
          col = mix(cold, hot, heat);
        }
        // layer boundaries
        float edge = min(min(abs(r-${OUTER_CORE.toFixed(4)}), abs(r-${INNER_CORE.toFixed(4)})), abs(r-${CRUST.toFixed(4)}));
        col *= 0.75 + 0.25 * smoothstep(0.0, 0.006, edge);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
const halfDisc = new THREE.CircleGeometry(1, 128, -Math.PI / 2, Math.PI);
const wedgeSphere = new THREE.SphereGeometry(1, 128, 64, Math.PI / 2, Math.PI * 1.5);
const fullSphere = new THREE.SphereGeometry(1, 96, 48);
const earthRim = fresnel("#6fb6ff", 3.0, 1.1, THREE.FrontSide);
const earthHalo = fresnel("#4d9cff", 4.0, 1.4, THREE.BackSide);
/** Earth with a quarter cut away. Radius 1 (scale with the group). */
export const CutawayEarth: React.FC<{ position?: V3; heat: number; t: number; spin: number; cut?: number; auroraGlow?: number; s?: number; tilt?: number }> = ({
  position = [0, 0, 0],
  tilt = 0.25,
  heat,
  t,
  spin,
  cut = 1,
  auroraGlow = 0,
  s = 1,
}) => {
  const { map, clouds } = earthTextures();
  const mats = useMemo(() => [cutMat(), cutMat()], []);
  for (const m of mats) {
    m.uniforms.heat.value = heat;
    m.uniforms.time.value = t;
  }
  const glowMat = useMemo(() => fresnel("#5dff9a", 2.2, 1.0, THREE.FrontSide), []);
  glowMat.uniforms.intensity.value = auroraGlow * 1.6;
  return (
    <group position={position} scale={s}>
      <group rotation={[tilt, spin, 0]}>
        {cut > 0.5 ? (
          <>
            <mesh geometry={wedgeSphere}>
              <meshStandardMaterial map={map} roughness={0.8} side={THREE.DoubleSide} />
            </mesh>
            <mesh geometry={halfDisc} rotation={[0, Math.PI, 0]} material={mats[0]} />
            <mesh geometry={halfDisc} rotation={[0, -Math.PI / 2, 0]} material={mats[1]} />
            {/* core glow light */}
            <pointLight position={[-0.15, 0, 0.15]} intensity={heat * 1.6} distance={3} color="#ffb050" />
          </>
        ) : (
          <>
            <mesh geometry={fullSphere}>
              <meshStandardMaterial map={map} roughness={0.8} />
            </mesh>
            <mesh geometry={fullSphere} scale={1.008} rotation={[0, spin * 0.3, 0]}>
              <meshStandardMaterial map={clouds} transparent depthWrite={false} roughness={1} />
            </mesh>
          </>
        )}
      </group>
      <mesh geometry={fullSphere} scale={1.012} material={earthRim} />
      <mesh geometry={fullSphere} scale={1.07} material={earthHalo} />
      {auroraGlow > 0.01 && <mesh geometry={fullSphere} scale={1.02} material={glowMat} />}
    </group>
  );
};

/* ---- dipole magnetic field lines (r = L sin^2 theta) ---- */
const flowTex = () =>
  pixTex("flow", 256, 8, (u) => {
    const a = Math.pow(Math.sin(u * Math.PI * 4) * 0.5 + 0.5, 3);
    return [255, 255, 255, Math.round(80 + 175 * a)];
  });
const fieldGeos = (() => {
  let g: THREE.TubeGeometry[] | null = null;
  return () => {
    if (g) return g;
    g = [];
    for (const L of [1.7, 2.3, 3.1, 4.2, 5.6]) {
      for (let k = 0; k < 6; k++) {
        const phi = (k / 6) * Math.PI * 2 + L * 0.3;
        const pts: THREE.Vector3[] = [];
        // skip the part inside the planet
        const th0 = Math.asin(Math.sqrt(1.02 / L));
        for (let i = 0; i <= 80; i++) {
          const th = th0 + (i / 80) * (Math.PI - 2 * th0);
          const r = L * Math.sin(th) ** 2;
          pts.push(new THREE.Vector3(r * Math.sin(th) * Math.cos(phi), r * Math.cos(th), r * Math.sin(th) * Math.sin(phi)));
        }
        g.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.012 + L * 0.003, 6, false));
      }
    }
    return g;
  };
})();
export const FieldLines: React.FC<{ strength: number; t: number; s?: number; tilt?: number }> = ({ strength, t, s = 1, tilt = 0.19 }) => {
  const tex = useMemo(() => {
    const c = flowTex().clone();
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(3, 1);
    c.needsUpdate = true;
    return c;
  }, []);
  tex.offset.x = -t * 0.35;
  if (strength <= 0.01) return null;
  // as the field dies the outer loops go first and the rest flicker
  const flick = strength < 0.95 ? 0.7 + 0.3 * Math.sin(t * 47) * Math.sin(t * 13) : 1;
  return (
    <group scale={s} rotation={[0, 0, tilt]}>
      {fieldGeos().map((g, i) => {
        const L = [1.7, 2.3, 3.1, 4.2, 5.6][Math.floor(i / 6)];
        const vis = smooth((strength - (L - 1.7) / 6) * 3);
        if (vis <= 0.01) return null;
        return (
          <mesh key={i} geometry={g}>
            <meshBasicMaterial map={tex} color="#62c8ff" transparent opacity={0.85 * vis * flick} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ---- solar wind: streams from +x, deflected by the magnetopause while the field holds ---- */
export const SolarWind: React.FC<{ t: number; field: number; count?: number; s?: number; opacity?: number }> = ({ t, field, count = 1600, s = 1, opacity = 1 }) => {
  const seeds = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: count }).map(() => ({ b: Math.sqrt(r()) * 4.2, a: r() * Math.PI * 2, ph: r(), sp: 0.8 + r() * 0.4 }));
  }, [count]);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    return g;
  }, [count]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const Rm = 2.6 * field + 0.0001;
  for (let i = 0; i < count; i++) {
    const q = seeds[i];
    const x = 12 - (((t * 3.2 * q.sp + q.ph * 24) % 24) + 24) % 24;
    let rp = q.b;
    if (field > 0.02 && x < Rm) {
      const need = Math.sqrt(Math.max(0, (Rm - x) * 2.2 * Rm));
      rp = Math.max(rp, need);
    }
    let px = x;
    let py = rp * Math.cos(q.a);
    let pz = rp * Math.sin(q.a);
    // without the shield, particles that reach the planet stop there
    if (px * px + py * py + pz * pz < 1.05 && px > 0) {
      px = 9999;
      py = 0;
      pz = 0;
    }
    if (px < 0 && q.b < 1.0 && field < 0.5) px = 9999; // shadowed behind the planet
    pos.setXYZ(i, px, py, pz);
  }
  pos.needsUpdate = true;
  return (
    <points geometry={geo} scale={s} frustumCulled={false}>
      <pointsMaterial color="#ffd27a" size={0.075} transparent opacity={0.85 * opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </points>
  );
};

/* ---- Mars, with its air streaming away ---- */
const marsTex = () =>
  pixTex("mars", 512, 256, (u, w) => {
    const lat = (0.5 - w) * Math.PI;
    const lon = u * Math.PI * 2;
    const px = Math.cos(lat) * Math.cos(lon),
      py = Math.sin(lat),
      pz = Math.cos(lat) * Math.sin(lon);
    const n = fbm3(px * 2.5 + 4, py * 2.5, pz * 2.5, 6);
    const d = fbm3(px * 9, py * 9, pz * 9, 3);
    let c = [184 + n * 90, 88 + n * 50, 50 + n * 25];
    c = c.map((k) => k * (0.85 + d * 0.3));
    if (Math.abs(py) > 0.93) c = [235, 230, 222];
    return [c[0], c[1], c[2]];
  });
export const Mars: React.FC<{ position: V3; radius: number; spin: number; t: number; leak: number }> = ({ position, radius, spin, t, leak }) => {
  const halo = useMemo(() => fresnel("#ff9a70", 3.5, 0.5, THREE.BackSide), []);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(900 * 3), 3));
    return g;
  }, []);
  const seeds = useMemo(() => {
    const r = rng(31);
    return Array.from({ length: 900 }).map(() => ({ a: r() * Math.PI * 2, y: r() * 2 - 1, ph: r(), sp: 0.5 + r() }));
  }, []);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  seeds.forEach((q, i) => {
    const k = (t * 0.25 * q.sp + q.ph) % 1;
    const rr = Math.sqrt(1 - q.y * q.y);
    // leave the planet's dayside (+x) and drift anti-sunward (-x), fanning out
    const x0 = Math.abs(Math.cos(q.a)) * rr;
    pos.setXYZ(i, (x0 * 1.02 - k * 5) * radius, (q.y * (1.02 + k * 0.8)) * radius, Math.sin(q.a) * rr * (1.02 + k * 0.8) * radius);
  });
  pos.needsUpdate = true;
  return (
    <group position={position}>
      <mesh rotation={[0.3, spin, 0]} scale={radius}>
        <sphereGeometry args={[1, 96, 48]} />
        <meshStandardMaterial map={marsTex()} roughness={0.95} />
      </mesh>
      <mesh scale={radius * 1.05} material={halo}>
        <sphereGeometry args={[1, 48, 24]} />
      </mesh>
      {leak > 0.01 && (
        <points geometry={geo} frustumCulled={false}>
          <pointsMaterial color="#ffb08a" size={0.06} transparent opacity={0.7 * leak} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </points>
      )}
    </group>
  );
};

/** A bright Sun far off in space (sprite glow). */
const sunTex = () =>
  pixTex("sunglow", 256, 256, (u, v) => {
    const d = Math.hypot(u - 0.5, v - 0.5) * 2;
    const a = Math.max(0, 1 - d);
    const core = d < 0.18 ? 1 : 0;
    return [255, 240 - 40 * (1 - a), 200 - 90 * (1 - a), Math.round(255 * Math.min(1, core + Math.pow(a, 2.4)))];
  });
export const SunGlow: React.FC<{ position: V3; size: number }> = ({ position, size }) => (
  <sprite position={position} scale={[size, size, 1]}>
    <spriteMaterial map={sunTex()} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
  </sprite>
);

/** Gradient sky dome that follows the camera, with an optional sun disc. */
const skyMat = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, sunAmt: { value: 0 } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunAmt; varying vec3 vD;
      void main(){
        float h = vD.y;
        vec3 c = h > 0.0 ? mix(mid, top, pow(clamp(h, 0.0, 1.0), 0.55)) : mix(mid, bottom, clamp(-h * 6.0, 0.0, 1.0));
        float d = max(0.0, dot(normalize(vD), normalize(sunDir)));
        c += sunCol * (pow(d, 900.0) * 6.0 + pow(d, 12.0) * 0.45) * sunAmt;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
export const GradientSky: React.FC<{ center: V3; top: string; mid: string; bottom: string; sunDir?: V3; sunCol?: string; sunAmt?: number }> = ({ center, top, mid, bottom, sunDir = [0, 1, 0], sunCol = "#ffffff", sunAmt = 0 }) => {
  const m = useMemo(skyMat, []);
  m.uniforms.top.value.set(top);
  m.uniforms.mid.value.set(mid);
  m.uniforms.bottom.value.set(bottom);
  m.uniforms.sunDir.value.set(...sunDir);
  m.uniforms.sunCol.value.set(sunCol);
  m.uniforms.sunAmt.value = sunAmt;
  return (
    <mesh position={center} material={m} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[5000, 48, 24]} />
    </mesh>
  );
};

/* =================================================================== */
/*                         THE HILL (daytime)                          */
/* =================================================================== */
export const hillY = (x: number, z: number) => {
  const d = Math.hypot(x, z);
  return 2.2 * Math.exp(-(d * d) / 900) + 1.2 * fbm3(x * 0.012, z * 0.012, 2.2, 3) * Math.min(1, d / 30) - 2.2 * Math.min(1, d / 400);
};
const hillGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const geo = new THREE.PlaneGeometry(1600, 1600, 320, 320);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      // finer near the summit
      pos.setY(i, hillY(x, z));
      const n = noise3(x * 0.05, z * 0.05, 1.3) * 0.5 + noise3(x * 0.2, z * 0.2, 4) * 0.25;
      const dry = Math.max(0, noise3(x * 0.008, z * 0.008, 7));
      const c = [86 + n * 30 + dry * 60, 142 + n * 34 + dry * 20, 58 + n * 16];
      col[i * 3] = c[0] / 255;
      col[i * 3 + 1] = c[1] / 255;
      col[i * 3 + 2] = c[2] / 255;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    g = geo;
    return g;
  };
})();
const grassBlade = (() => {
  const g = new THREE.ConeGeometry(0.03, 0.35, 3);
  g.translate(0, 0.17, 0);
  return g;
})();
const grassMat = new THREE.MeshStandardMaterial({ color: "#5f9c3f", roughness: 0.9 });
export const Hill: React.FC = () => {
  const tufts = useMemo(() => {
    const r = rng(5);
    const m = new THREE.InstancedMesh(grassBlade, grassMat, 2600);
    const o = new THREE.Object3D();
    for (let i = 0; i < 2600; i++) {
      const a = r() * Math.PI * 2;
      const d = 0.8 + Math.sqrt(r()) * 14;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      o.position.set(x, hillY(x, z) - 0.02, z);
      o.rotation.set((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5);
      o.scale.setScalar(0.6 + r() * 0.9);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, new THREE.Color().setHSL(0.24 + r() * 0.05, 0.45, 0.3 + r() * 0.12));
    }
    m.receiveShadow = true;
    return m;
  }, []);
  return (
    <>
      <mesh geometry={hillGeo()} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
      <primitive object={tufts} />
    </>
  );
};
const bark = new THREE.MeshStandardMaterial({ color: "#5b4030", roughness: 0.95 });
const leafMats = ["#3f7f34", "#4c8f3a", "#356b2c"].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
const blob = new THREE.IcosahedronGeometry(1, 2);
export const HillTree: React.FC<{ position: V3; s?: number; seed?: number }> = ({ position, s = 1, seed = 1 }) => {
  const r = useMemo(() => {
    const q = rng(seed);
    return Array.from({ length: 5 }).map(() => [q() - 0.5, q(), q() - 0.5, 0.7 + q() * 0.5] as const);
  }, [seed]);
  return (
    <group position={position} scale={s}>
      <mesh position={[0, 1.4, 0]} material={bark} castShadow>
        <cylinderGeometry args={[0.16, 0.26, 2.8, 8]} />
      </mesh>
      {r.map(([x, y, z, k], i) => (
        <mesh key={i} geometry={blob} material={leafMats[i % 3]} position={[x * 1.8, 3.2 + y * 1.4, z * 1.8]} scale={1.3 * k} castShadow receiveShadow />
      ))}
    </group>
  );
};

/* ---- a Canada-goose-ish bird (generic) ---- */
const gooseBody = new THREE.MeshStandardMaterial({ color: "#7a6a58", roughness: 0.85 });
const gooseDark = new THREE.MeshStandardMaterial({ color: "#1b1a19", roughness: 0.7 });
const gooseWhite = new THREE.MeshStandardMaterial({ color: "#efebe2", roughness: 0.8 });
const gooseWing = new THREE.MeshStandardMaterial({ color: "#5d5246", roughness: 0.85 });
const wingGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.35, 0.5, 0.15, 1.0);
  s.lineTo(-0.15, 0.95);
  s.quadraticCurveTo(-0.3, 0.45, -0.35, 0.0);
  s.closePath();
  const g = new THREE.ShapeGeometry(s, 8);
  g.rotateX(Math.PI / 2); // lie flat, span along +z
  return g;
})();
/** Local +x is forward. flap in radians-ish phase. */
export const Goose: React.FC<{ position: V3; heading: number; bank?: number; flap: number; s?: number; pitch?: number }> = ({ position, heading, bank = 0, flap, s = 1, pitch = 0 }) => {
  const a = Math.sin(flap) * 0.6 + 0.1;
  return (
    <group position={position} rotation={[0, heading, 0]} scale={s}>
      <group rotation={[bank, 0, pitch]}>
        <mesh material={gooseBody} scale={[0.5, 0.17, 0.18]} castShadow>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
        <mesh material={gooseWhite} position={[-0.05, -0.06, 0]} scale={[0.36, 0.11, 0.14]}>
          <sphereGeometry args={[1, 12, 10]} />
        </mesh>
        <mesh material={gooseDark} position={[0.62, 0.05, 0]} rotation={[0, 0, -1.35]} scale={[0.045, 0.32, 0.045]}>
          <cylinderGeometry args={[1, 1.2, 1, 8]} />
        </mesh>
        <mesh material={gooseDark} position={[0.8, 0.08, 0]} scale={[0.1, 0.07, 0.065]}>
          <sphereGeometry args={[1, 12, 10]} />
        </mesh>
        <mesh material={gooseWhite} position={[0.79, 0.07, 0]} scale={[0.04, 0.035, 0.07]}>
          <sphereGeometry args={[1, 8, 8]} />
        </mesh>
        <mesh material={gooseDark} position={[0.92, 0.07, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[0.03, 0.08, 0.025]}>
          <coneGeometry args={[1, 1, 6]} />
        </mesh>
        <mesh material={gooseDark} position={[-0.52, 0.02, 0]} scale={[0.14, 0.04, 0.12]}>
          <sphereGeometry args={[1, 8, 6]} />
        </mesh>
        {[-1, 1].map((sd) => (
          <group key={sd} position={[0.05, 0.05, sd * 0.1]} rotation={[sd * a, 0, 0]} scale={[1, 1, sd]}>
            <mesh geometry={wingGeo} material={gooseWing} scale={[0.9, 1, 1.05]} castShadow />
            <mesh geometry={wingGeo} material={gooseDark} position={[0, 0.002, 0.62]} scale={[0.75, 1, 0.42]} />
          </group>
        ))}
      </group>
    </group>
  );
};

/* ---- a cartoon pigeon with big eyes ---- */
const pigeonGrey = new THREE.MeshStandardMaterial({ color: "#8f97a6", roughness: 0.8 });
const pigeonDark = new THREE.MeshStandardMaterial({ color: "#5a6070", roughness: 0.8 });
const pigeonNeck = new THREE.MeshPhysicalMaterial({ color: "#4f7a6c", roughness: 0.4, iridescence: 1, iridescenceIOR: 1.6, sheen: 1, sheenColor: new THREE.Color("#a35a9a") });
const eyeW = new THREE.MeshStandardMaterial({ color: "#fff8ea", roughness: 0.3 });
const eyeP = new THREE.MeshStandardMaterial({ color: "#1a1410", roughness: 0.2 });
const orange = new THREE.MeshStandardMaterial({ color: "#e08a2c", roughness: 0.5 });
/** Local +x is forward, size ~0.35 m at s=1. */
export const Pigeon: React.FC<{ position: V3; heading: number; flap: number; wingsOut: number; headTilt?: number; peck?: number; s?: number }> = ({ position, heading, flap, wingsOut, headTilt = 0, peck = 0, s = 1 }) => {
  const a = wingsOut * (Math.sin(flap) * 0.8 + 0.3);
  return (
    <group position={position} rotation={[0, heading, 0]} scale={s}>
      <mesh material={pigeonGrey} position={[0, 0.12, 0]} scale={[0.17, 0.12, 0.11]} castShadow>
        <sphereGeometry args={[1, 18, 14]} />
      </mesh>
      <mesh material={pigeonDark} position={[-0.17, 0.12, 0]} rotation={[0, 0, 0.25]} scale={[0.1, 0.02, 0.07]}>
        <sphereGeometry args={[1, 10, 8]} />
      </mesh>
      <group position={[0.12, 0.2, 0]} rotation={[headTilt, 0, -peck * 0.6]}>
        <mesh material={pigeonNeck} position={[0, 0.02, 0]} scale={[0.07, 0.08, 0.07]}>
          <sphereGeometry args={[1, 14, 10]} />
        </mesh>
        <mesh material={pigeonGrey} position={[0.03, 0.1, 0]} scale={0.065}>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
        {[-1, 1].map((sd) => (
          <group key={sd} position={[0.06, 0.12, sd * 0.045]}>
            <mesh material={eyeW} scale={0.026}>
              <sphereGeometry args={[1, 12, 10]} />
            </mesh>
            <mesh material={eyeP} position={[0.012, 0, sd * 0.012]} scale={0.014}>
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
          </group>
        ))}
        <mesh material={orange} position={[0.1, 0.09, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[0.012, 0.04, 0.012]}>
          <coneGeometry args={[1, 1, 6]} />
        </mesh>
      </group>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[0.02, 0.17, sd * 0.06]} rotation={[sd * (0.15 + a), 0, 0]} scale={[1, 1, sd]}>
          <mesh material={pigeonDark} position={[-0.02, 0, 0.13]} scale={[0.09, 0.015, 0.14]}>
            <sphereGeometry args={[1, 12, 8]} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((sd) => (
        <mesh key={sd} material={orange} position={[0.02, 0.02, sd * 0.03]} scale={[0.008, 0.03, 0.008]}>
          <cylinderGeometry args={[1, 1, 1, 6]} />
        </mesh>
      ))}
    </group>
  );
};

/* ---- props Pip holds ---- */
const brass = new THREE.MeshStandardMaterial({ color: "#c79a3c", metalness: 0.85, roughness: 0.3 });
const compassFace = () =>
  drawTex("compassFace", 256, 256, (g) => {
    g.fillStyle = "#f6f0e2";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#3a3026";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(128, 128, 112, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const l = i % 8 === 0 ? 20 : 9;
      g.beginPath();
      g.moveTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110);
      g.lineTo(128 + Math.cos(a) * (110 - l), 128 + Math.sin(a) * (110 - l));
      g.stroke();
    }
    g.fillStyle = "#3a3026";
    g.font = "bold 34px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("N", 128, 50);
    g.fillText("S", 128, 206);
    g.fillText("E", 206, 128);
    g.fillText("W", 50, 128);
  });
/** Compass: face along local +y. needle angle in radians (0 = N). */
export const Compass: React.FC<{ needle: number; s?: number }> = ({ needle, s = 1 }) => (
  <group scale={s}>
    <mesh material={brass}>
      <cylinderGeometry args={[0.5, 0.5, 0.12, 48]} />
    </mesh>
    <mesh position={[0, 0.062, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.44, 48]} />
      <meshStandardMaterial map={compassFace()} roughness={0.6} />
    </mesh>
    <group position={[0, 0.085, 0]} rotation={[0, -needle, 0]}>
      <mesh position={[0, 0, -0.17]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.07, 0.34, 0.02]}>
        <coneGeometry args={[1, 1, 4]} />
        <meshStandardMaterial color="#d8312c" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.17]} rotation={[Math.PI / 2, 0, 0]} scale={[0.07, 0.34, 0.02]}>
        <coneGeometry args={[1, 1, 4]} />
        <meshStandardMaterial color="#e9e6df" roughness={0.4} />
      </mesh>
      <mesh material={brass} scale={0.04}>
        <sphereGeometry args={[1, 10, 8]} />
      </mesh>
    </group>
    <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.46, 48]} />
      <meshPhysicalMaterial color="#ffffff" transparent opacity={0.12} roughness={0.05} clearcoat={1} />
    </mesh>
  </group>
);
const mapFace = () =>
  drawTex("mapFace", 512, 384, (g) => {
    g.fillStyle = "#efe3c2";
    g.fillRect(0, 0, 512, 384);
    g.fillStyle = "#9fcf8a";
    g.beginPath();
    g.ellipse(170, 170, 140, 110, 0.3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#86c0e6";
    g.beginPath();
    g.ellipse(400, 260, 110, 90, -0.2, 0, Math.PI * 2);
    g.fill();
    g.setLineDash([14, 10]);
    g.strokeStyle = "#d8312c";
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(70, 320);
    g.bezierCurveTo(180, 220, 260, 330, 420, 90);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = "#d8312c";
    g.font = "bold 64px sans-serif";
    g.fillText("✕", 395, 110);
    g.fillStyle = "#3a3026";
    g.font = "bold 46px sans-serif";
    g.fillText("N", 452, 60);
    g.beginPath();
    g.moveTo(466, 70);
    g.lineTo(452, 100);
    g.lineTo(480, 100);
    g.fill();
    g.strokeStyle = "#8a7550";
    g.lineWidth = 6;
    g.strokeRect(6, 6, 500, 372);
  });
/** Folded paper map, face along local +z, 0.6 x 0.45 at s=1. */
export const PaperMap: React.FC<{ s?: number; open?: number }> = ({ s = 1, open = 1 }) => (
  <group scale={s}>
    {[-1, 1].map((sd) => (
      <group key={sd} rotation={[0, sd * (1 - open) * 1.3, 0]}>
        <mesh position={[sd * 0.15, 0, 0]}>
          <planeGeometry args={[0.3, 0.45]} />
          <meshStandardMaterial map={mapHalf(sd)} roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
      </group>
    ))}
  </group>
);
const halfCache = new Map<number, THREE.Texture>();
const mapHalf = (sd: number) => {
  if (!halfCache.has(sd)) {
    const t = mapFace().clone();
    t.repeat.set(0.5, 1);
    t.offset.set(sd < 0 ? 0 : 0.5, 0);
    t.needsUpdate = true;
    halfCache.set(sd, t);
  }
  return halfCache.get(sd)!;
};

/* =================================================================== */
/*                          AURORA BEACH (night)                       */
/* =================================================================== */
export const Sand: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(400, 200, 200, 100);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, 0.25 * fbm3(x * 0.05, z * 0.05, 3, 3) + Math.max(0, z) * 0.02);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} position={[0, 0, 100 - 6]} receiveShadow>
      <meshStandardMaterial color="#c9b896" roughness={1} />
    </mesh>
  );
};
const seaN = () =>
  pixTex(
    "seaN",
    256,
    256,
    (a, b) => {
      const h = (p: number, q: number) => {
        const A = p * Math.PI * 2;
        const B = q * Math.PI * 2;
        return fbm3(Math.cos(A) * 1.4 + 5, Math.sin(A) * 1.4 + Math.cos(B) * 1.4, Math.sin(B) * 1.4, 4);
      };
      const e = 1 / 256;
      const dx = (h(a + e, b) - h(a - e, b)) * 22;
      const dy = (h(a, b + e) - h(a, b - e)) * 22;
      const n = new THREE.Vector3(-dx, -dy, 1).normalize();
      return [(n.x * 0.5 + 0.5) * 255, (n.y * 0.5 + 0.5) * 255, (n.z * 0.5 + 0.5) * 255];
    },
    false,
  );
export const Sea: React.FC<{ t: number; tint: string }> = ({ t, tint }) => {
  const n = useMemo(() => {
    const c = seaN().clone();
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(60, 60);
    c.needsUpdate = true;
    return c;
  }, []);
  n.offset.set(t * 0.01, t * 0.006);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, -500]} userData={{ reflect: 1 }}>
      <planeGeometry args={[3000, 1000]} />
      <meshPhysicalMaterial color={tint} roughness={0.12} clearcoat={1} clearcoatRoughness={0.1} normalMap={n} normalScale={new THREE.Vector2(0.4, 0.4)} envMapIntensity={1} />
    </mesh>
  );
};
const trunkMat = new THREE.MeshStandardMaterial({ color: "#6b5440", roughness: 0.95 });
const frondMat = new THREE.MeshStandardMaterial({ color: "#2f5a2a", roughness: 0.8, side: THREE.DoubleSide });
const frondGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(1.2, 0.35, 2.6, 0);
  s.quadraticCurveTo(1.2, -0.35, 0, 0);
  const g = new THREE.ShapeGeometry(s, 12);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, -0.18 * x * x); // droop
  }
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
})();
export const Palm: React.FC<{ position: V3; h?: number; lean?: number; rot?: number; t: number; seed?: number }> = ({ position, h = 7, lean = 0.25, rot = 0, t, seed = 1 }) => {
  const segs = 10;
  const top: V3 = [Math.sin(lean) * h * 0.6, h, 0];
  return (
    <group position={position} rotation={[0, rot, 0]}>
      {Array.from({ length: segs }).map((_, i) => {
        const k0 = i / segs;
        const k1 = (i + 1) / segs;
        const x0 = top[0] * k0 * k0;
        const x1 = top[0] * k1 * k1;
        const len = Math.hypot(x1 - x0, h / segs);
        return (
          <mesh key={i} material={trunkMat} position={[(x0 + x1) / 2, ((k0 + k1) / 2) * h, 0]} rotation={[0, 0, -Math.atan2(x1 - x0, h / segs)]} castShadow>
            <cylinderGeometry args={[0.18 - k1 * 0.06, 0.2 - k0 * 0.06, len * 1.04, 8]} />
          </mesh>
        );
      })}
      <group position={top}>
        {Array.from({ length: 9 }).map((_, i) => (
          <mesh key={i} geometry={frondGeo} material={frondMat} rotation={[0, (i / 9) * Math.PI * 2 + seed, 0.25 + 0.08 * Math.sin(t * 1.3 + i + seed)]} castShadow />
        ))}
      </group>
    </group>
  );
};
/** Aurora curtain: an arc of vertical rays, green at the base fading to violet. */
const auroraMat = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, amp: { value: 1 }, seed: { value: 0 } },
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec2 vUv; uniform float time; uniform float seed;
      void main(){ vUv = uv; vec3 p = position; p.z += 14.0*sin(uv.x*6.0 + time*0.35 + seed) + 6.0*sin(uv.x*17.0 - time*0.6);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <logdepthbuf_pars_fragment>
      varying vec2 vUv; uniform float time; uniform float amp; uniform float seed;
      ${NOISE_GLSL}
      void main(){
        #include <logdepthbuf_fragment>
        float rays = fbm(vec3(vUv.x*60.0, 0.0, time*0.25 + seed)) ;
        rays = pow(rays, 2.0) * 2.2;
        float base = smoothstep(0.0, 0.08, vUv.y) * pow(1.0 - vUv.y, 1.6);
        float band = 0.55 + 0.45 * fbm(vec3(vUv.x*4.0, time*0.15, seed));
        vec3 col = mix(vec3(0.15, 1.0, 0.45), vec3(0.75, 0.25, 0.95), smoothstep(0.3, 0.95, vUv.y));
        float a = base * rays * band * amp * smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
        gl_FragColor = vec4(col * a, a);
      }`,
  });
export const Aurora: React.FC<{ t: number; amp: number; center: V3 }> = ({ t, amp, center }) => {
  const curtains = useMemo(
    () =>
      [
        { z: -260, y: 35, w: 900, h: 260, seed: 0.0, ry: 0.15 },
        { z: -420, y: 60, w: 1200, h: 340, seed: 2.7, ry: -0.2 },
        { z: -160, y: 50, w: 700, h: 220, seed: 5.1, ry: 0.35 },
      ].map((c) => ({ ...c, mat: auroraMat() })),
    [],
  );
  if (amp <= 0.01) return null;
  return (
    <group position={center}>
      {curtains.map((c, i) => {
        c.mat.uniforms.time.value = t;
        c.mat.uniforms.amp.value = amp * (i === 1 ? 0.8 : 1);
        c.mat.uniforms.seed.value = c.seed;
        return (
          <mesh key={i} material={c.mat} position={[0, c.y + c.h / 2, c.z]} rotation={[0, c.ry, 0]}>
            <planeGeometry args={[c.w, c.h, 160, 8]} />
          </mesh>
        );
      })}
    </group>
  );
};

/* =================================================================== */
/*                             NIGHT CITY                              */
/* =================================================================== */
const windowTex = () =>
  pixTex("windows", 128, 256, (u, v) => {
    const cx = Math.floor(u * 4);
    const cy = Math.floor(v * 8);
    const inX = (u * 4) % 1 > 0.18 && (u * 4) % 1 < 0.82;
    const inY = (v * 8) % 1 > 0.22 && (v * 8) % 1 < 0.78;
    const r = rng(cx * 97 + cy * 13 + 5)();
    const lit = r > 0.5;
    if (inX && inY && lit) {
      const warm = r > 0.75;
      return [255, warm ? 200 : 236, warm ? 120 : 190];
    }
    return [10, 12, 18];
  });
export type Bldg = { x: number; z: number; w: number; d: number; h: number; off: number; seed: number };
export const cityLayout = (() => {
  let out: Bldg[] | null = null;
  return () => {
    if (out) return out;
    out = [];
    const r = rng(404);
    for (let gx = -9; gx <= 9; gx++)
      for (let gz = -14; gz <= 4; gz++) {
        if (r() < 0.12) continue;
        const d = Math.hypot(gx * 1.0, gz * 0.8);
        const h = 12 + r() * 30 + Math.max(0, 90 - d * 9) * r();
        const w = 14 + r() * 8;
        const dd = 14 + r() * 8;
        out.push({ x: gx * 30 + (r() - 0.5) * 4, z: gz * 30 + (r() - 0.5) * 4, w, d: dd, h, off: 0, seed: r() });
      }
    return out;
  };
})();
const towerGeo = new THREE.BoxGeometry(1, 1, 1);
towerGeo.translate(0, 0.5, 0);
export const NightCity: React.FC<{ lightAt: (b: Bldg) => number }> = ({ lightAt }) => {
  const mats = useMemo(() => {
    const base = windowTex();
    return cityLayout().map((b) => {
      const t = base.clone();
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(Math.max(1, Math.round(b.w / 14)), Math.max(1, Math.round(b.h / 14)));
      t.offset.set(b.seed, b.seed * 3.1);
      t.needsUpdate = true;
      return new THREE.MeshStandardMaterial({ color: "#0c0f17", roughness: 0.7, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 1 });
    });
  }, []);
  const lay = cityLayout();
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -150]} receiveShadow>
        <planeGeometry args={[2000, 2000]} />
        <meshStandardMaterial color="#14161c" roughness={0.9} />
      </mesh>
      {lay.map((b, i) => {
        mats[i].emissiveIntensity = lightAt(b) * 1.3;
        return <mesh key={i} geometry={towerGeo} material={mats[i]} position={[b.x, 0, b.z]} scale={[b.w, b.h, b.d]} />;
      })}
      {/* street lights along the avenues */}
      {lay.length > 0 &&
        Array.from({ length: 19 }).map((_, gx) =>
          Array.from({ length: 19 }).map((__, gz) => {
            const x = (gx - 9) * 30 + 15;
            const z = (gz - 14) * 30 + 15;
            const on = lightAt({ x, z, w: 0, d: 0, h: 0, off: 0, seed: (gx * 7 + gz) % 10 / 10 });
            if (on < 0.05) return null;
            return (
              <mesh key={`${gx}-${gz}`} position={[x, 0.6, z]}>
                <sphereGeometry args={[0.9, 6, 4]} />
                <meshBasicMaterial color="#ffbf6a" transparent opacity={on} toneMapped={false} />
              </mesh>
            );
          }),
        )}
    </group>
  );
};
export const lerpV = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
