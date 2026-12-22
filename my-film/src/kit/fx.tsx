/* Effects kit (v8): lightning, rain, solid 3D fire, steam, chunks. All deterministic in t. */
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { V3, hash, lerpV } from ".";

const N3 = `
float h31(vec3 p){ p=fract(p*vec3(0.1031,0.1030,0.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float f3(vec3 p){ return n3(p)*0.55+n3(p*2.1+3.0)*0.28+n3(p*4.3+7.0)*0.17; }
`;

/* ---------- lightning ---------- */
const boltPts = (a: V3, b: V3, seed: number, n = 14, amp = 0.12): THREE.Vector3[] => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  return Array.from({ length: n + 1 }).map((_, i) => {
    const k = i / n;
    const e = Math.sin(Math.PI * k) ** 0.5 * amp * len;
    const p = lerpV(a, b, k);
    return new THREE.Vector3(p[0] + (hash(seed * 13 + i * 3) - 0.5) * e, p[1] + (i > 0 && i < n ? (hash(seed * 17 + i * 5) - 0.5) * (len / n) * 0.6 : 0), p[2] + (hash(seed * 19 + i * 7) - 0.5) * e);
  });
};
const cyl = new THREE.CylinderGeometry(1, 1, 1, 7, 1, true);
/** a forked bolt from a to b. `k` = brightness. Redraws itself (flickers) with `seed`. */
export const Bolt: React.FC<{ a: V3; b: V3; seed: number; k?: number; w?: number; forks?: number; color?: string; amp?: number }> = ({ a, b, seed, k = 1, w = 0.05, forks = 5, color = "#7fb4ff", amp = 0.12 }) => {
  if (k <= 0.01) return null;
  const main = boltPts(a, b, seed, 14, amp);
  const segs: [THREE.Vector3, THREE.Vector3, number][] = [];
  main.slice(1).forEach((p, i) => segs.push([main[i], p, 1]));
  for (let f = 0; f < forks; f++) {
    const s = main[2 + Math.floor(hash(seed * 23 + f) * 9)];
    const L = main[0].distanceTo(main[14]) * (0.16 + 0.24 * hash(seed + f * 7));
    const d = new THREE.Vector3((hash(seed * 3 + f) - 0.5) * 2, (b[1] - a[1] < 0 ? -1 : 1) * (0.5 + 0.5 * hash(f + seed)), (hash(seed * 5 + f) - 0.5) * 1.2).normalize().multiplyScalar(L);
    const pts = boltPts([s.x, s.y, s.z], [s.x + d.x, s.y + d.y, s.z + d.z], seed * 7 + f, 7, 0.2);
    pts.slice(1).forEach((p, i) => segs.push([pts[i], p, 0.5 * (1 - i / 9)]));
  }
  const up = new THREE.Vector3(0, 1, 0);
  return (
    <>
      {segs.map(([p, q, s], i) => {
        const d = q.clone().sub(p);
        const L = d.length();
        const quat = new THREE.Quaternion().setFromUnitVectors(up, d.normalize());
        const mid = p.clone().add(q).multiplyScalar(0.5);
        return (
          <group key={i} position={mid} quaternion={quat}>
            <mesh geometry={cyl} scale={[w * s, L * 1.04, w * s]}>
              <meshBasicMaterial color={new THREE.Color(3, 3.2, 3.6)} toneMapped={false} transparent opacity={Math.min(1, k * 1.4)} depthWrite={false} />
            </mesh>
            {[2.2, 4.2, 8].map((g, j) => (
              <mesh key={g} geometry={cyl} scale={[w * s * g, L * 1.02, w * s * g]}>
                <meshBasicMaterial color={color} toneMapped={false} transparent opacity={k * [0.3, 0.1, 0.035][j]} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
              </mesh>
            ))}
          </group>
        );
      })}
    </>
  );
};

/* ---------- rain ---------- */
const rainG = new THREE.CylinderGeometry(0.0035, 0.0035, 1, 4);
export const Rain: React.FC<{ t: number; center: V3; n?: number; L?: number; H?: number; speed?: number; slant?: number; len?: number; opacity?: number }> = ({ t, center, n = 900, L = 14, H = 9, speed = 13, slant = 0.18, len = 0.42, opacity = 0.4 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const mod = (x: number, m: number) => ((x % m) + m) % m;
    for (let i = 0; i < n; i++) {
      const y = mod(hash(i * 3.1) * H - t * speed * (0.85 + 0.3 * hash(i)), H);
      o.position.set(center[0] - L / 2 + mod(hash(i * 1.3) * L - center[0] + y * slant, L), y + center[1] - H * 0.4, center[2] - L / 2 + mod(hash(i * 2.7) * L - center[2], L));
      o.rotation.set(0, 0, -slant);
      o.scale.set(1, len, 1);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[rainG, undefined, n]} frustumCulled={false}><meshBasicMaterial color="#cfe4ff" transparent opacity={opacity} depthWrite={false} /></instancedMesh>;
};

/* ---------- fire: lumpy glowing volumes, white-hot inside, smoke at the edges ---------- */
export type Puff = { p: V3; r: number; heat: number; o: number; s: number; y?: number };
const puffG = new THREE.IcosahedronGeometry(1, 5);
export const Puffs: React.FC<{ list: Puff[]; t: number; smoke?: string; hot?: number; max?: number; rough?: number }> = ({ list, t, smoke = "#2a2226", hot = 1, max = 60, rough = 1 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const g = useMemo(() => { const q = puffG.clone(); q.setAttribute("aP", new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3)); return q; }, [max]);
  const m = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: true,
    uniforms: { t: { value: 0 }, smoke: { value: new THREE.Color() }, hot: { value: 1 }, rough: { value: 1 } },
    vertexShader: `${N3} attribute vec3 aP; varying vec3 vN, vQ; varying vec3 vP; varying vec3 vV; uniform float t,rough;
      void main(){ vP=aP; vec3 q=position*1.5+vec3(aP.z*9.0,-t*2.2+aP.z*5.0,aP.z*3.0); vQ=q; float d=f3(q)-0.5; float e=0.06; vec3 g=vec3(f3(q+vec3(e,0,0)),f3(q+vec3(0,e,0)),f3(q+vec3(0,0,e)))-0.5-d; vec3 p=position*(1.0+0.85*rough*d); vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normalize(position-0.5*rough*g/e));
        vec4 w=modelMatrix*instanceMatrix*vec4(p,1.0); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${N3} varying vec3 vN,vQ,vP,vV; uniform vec3 smoke; uniform float hot; 
      void main(){ float n=f3(vQ*1.7+2.0); float f=max(dot(normalize(vN),vV),0.0); float h=clamp(vP.x*1.25-0.55*(1.0-f)+0.75*(n-0.5),0.0,1.0);
        if(n*0.7+f*0.45<1.0-vP.y) discard;
        h*=0.55+0.45*f; vec3 fire=mix(vec3(0.42,0.02,0.0),vec3(1.15,0.16,0.005),smoothstep(0.08,0.36,h)); fire=mix(fire,vec3(1.7,0.52,0.02),smoothstep(0.32,0.6,h)); fire=mix(fire,vec3(2.0,1.15,0.16),smoothstep(0.58,0.82,h)); fire=mix(fire,vec3(2.2,1.75,0.75),smoothstep(0.84,1.0,h));
        float lit=0.45+0.55*max(dot(normalize(vN),normalize(vec3(0.3,0.9,0.4))),0.0); vec3 s=smoke*lit+vec3(0.75,0.18,0.03)*smoothstep(0.0,0.2,h)*(1.0-f);
        gl_FragColor=vec4(mix(s,fire*hot,smoothstep(0.02,0.16,h)),1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), []);
  useLayoutEffect(() => {
    m.uniforms.t.value = t; m.uniforms.smoke.value.set(smoke); m.uniforms.hot.value = hot; m.uniforms.rough.value = rough;
    const o = new THREE.Object3D();
    const a = g.attributes.aP as THREE.InstancedBufferAttribute;
    for (let i = 0; i < max; i++) {
      const p = list[i];
      if (p && p.o > 0.01 && p.r > 0) { o.position.set(...p.p); o.rotation.set(p.y ? 0 : p.s * 7, p.s * 13, p.y ? 0 : p.s * 3); o.scale.set(p.r, p.r * (p.y ?? 1), p.r); a.setXYZ(i, p.heat, p.o, p.s); }
      else { o.position.set(0, -999, 0); o.scale.setScalar(0); }
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    }
    a.needsUpdate = true;
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  useEffect(() => () => { m.dispose(); g.dispose(); }, [m, g]);
  return <instancedMesh ref={ref} args={[g, m, max]} frustumCulled={false} />;
};
/** a steady column of flame: puffs born at the bottom, cooling as they rise */
export const flame = (t: number, at: V3, w: number, h: number, n = 14, seed = 0, k = 1): Puff[] =>
  Array.from({ length: n }).map((_, i) => {
    const life = 0.55 + 0.35 * hash(i * 3 + seed);
    const u = (t / life + hash(i * 5 + seed)) % 1;
    const c = Math.floor(t / life + hash(i * 5 + seed));
    const a = hash(i * 7 + c * 3 + seed) * 6.28, r = w * 0.55 * hash(i * 11 + c + seed) * (1 - u * 0.65);
    return { p: [at[0] + Math.cos(a) * r + 0.12 * h * u * Math.sin(t * 5 + i), at[1] + h * u * (0.6 + 0.5 * hash(i + c)), at[2] + Math.sin(a) * r], r: k * w * (0.52 - 0.4 * u) * Math.min(1, u * 9 + 0.35), y: 1.1 + 1.5 * u, heat: 1.0 - 0.62 * u, o: 1 - 0.5 * u * u, s: hash(i * 13 + c + seed) };
  });
/** one explosion: rushes out, rolls up, cools to smoke */
export const fireball = (a: number, at: V3, R: number, n = 34, seed = 0, up = 1, dur = 1.4): Puff[] =>
  a < 0 || a > dur * 1.5 ? [] : Array.from({ length: n }).map((_, i) => {
    const th = hash(i * 3 + seed) * 6.28, v = hash(i * 5 + seed), sp = 0.35 + 0.65 * hash(i * 7 + seed);
    const e = 1 - Math.exp(-a * 5.2);
    const u = a / dur;
    const rr = R * sp * e;
    return { p: [at[0] + Math.cos(th) * rr * (0.55 + 0.45 * v), at[1] + rr * v * 1.15 * up + up * 0.55 * R * u, at[2] + Math.sin(th) * rr * (0.55 + 0.45 * v)], r: R * (0.2 + 0.26 * hash(i * 9 + seed)) * (0.3 + 0.7 * e) * (1 + 0.45 * u), heat: 1.06 - 1.2 * u * (0.7 + 0.6 * hash(i * 2 + seed)), o: 1 - Math.max(0, u - 0.4) * 1.75, s: hash(i * 17 + seed) };
  });

/* ---------- solid bits thrown about ---------- */
export const Chunks: React.FC<{ a: number; at: V3; n?: number; v?: number; up?: number; g?: number; size?: number; color?: string; seed?: number; floor?: number; glow?: number; dir?: V3 }> = ({ a, at, n = 40, v = 3, up = 4, g = 9.8, size = 0.05, color = "#5a3a20", seed = 0, floor = -1e9, glow = 0, dir = [0, 0, 0] }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const th = hash(i * 3 + seed) * 6.28, s = v * (0.25 + 0.75 * hash(i * 5 + seed));
      const vy = up * (0.3 + 0.7 * hash(i * 7 + seed));
      o.position.set(at[0] + (Math.cos(th) * s + dir[0]) * a, Math.max(floor, at[1] + vy * a - 0.5 * g * a * a), at[2] + (Math.sin(th) * s + dir[2]) * a);
      o.rotation.set(a * 9 * hash(i), a * 7 * hash(i + 9), 0);
      o.scale.setScalar(a < 0 ? 0 : size * (0.4 + hash(i * 11 + seed)));
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  if (a < 0) return null;
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false} castShadow><icosahedronGeometry args={[1, 0]} />{glow > 0 ? <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(glow)} toneMapped={false} /> : <meshStandardMaterial color={color} roughness={0.8} flatShading />}</instancedMesh>;
};

/** soft round glow that always faces the camera */
export const Glow: React.FC<{ at: V3; s: number; color: string; k: number }> = ({ at, s, color, k }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d")!; const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(255,255,255,0.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  if (k <= 0.01) return null;
  return <sprite position={at} scale={[s, s, 1]}><spriteMaterial map={tex} color={color} opacity={Math.min(1, k)} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></sprite>;
};
/** drops the image lighting left by an outdoor sky */
export const NoEnv: React.FC = () => {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => { scene.environment = null; });
  return null;
};
/** a soft studio reflection for indoor sets, so metal and glaze have something to reflect */
export const RoomLight: React.FC<{ k?: number }> = ({ k = 0.45 }) => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = rt.texture;
    return () => { scene.environment = null; rt.dispose(); pm.dispose(); };
  }, [gl, scene]);
  useLayoutEffect(() => { scene.environmentIntensity = k; });
  return null;
};
