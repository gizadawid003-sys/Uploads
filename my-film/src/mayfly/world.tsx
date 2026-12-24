/* Seven small sets for one day: meadow at sunrise, birthday room, beach, sky, disco, hill before dawn, mirror lake. */
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Sun } from "../core/rig";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Glow, RoomLight } from "../kit/fx";
import { Air } from "../kit/land";
import { Grass, Ground, Mountains, Trees } from "../kit/nature";
import { BALL, BOX, CYL, std } from "../kit/room";
import { Sea, SeaSky, Spray, crown } from "../kit/sea";
import { spring01, wobble } from "../kit/motion";

/* ---------- light dots: pollen, sparkles, thousands of mayflies ---------- */
export type Dot = [number, number, number, number, number, number, number, number]; // x y z size r g b alpha
export const Dots: React.FC<{ n: number; f: (i: number) => Dot | null; core?: number; order?: number; blend?: boolean }> = ({ n, f, core = 1, order = 5, blend = true }) => {
  const gl = useThree((s) => s.gl);
  const { g, m } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aS", new THREE.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute("aC", new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: blend ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uH: { value: 1920 }, uCore: { value: 1 } },
      vertexShader: `attribute float aS; attribute vec4 aC; varying vec4 vC; varying float vK; uniform float uH; void main(){ vec4 q=modelViewMatrix*vec4(position,1.0); float px=aS*uH*projectionMatrix[1][1]*0.5/max(0.05,-q.z); vK=min(1.0,px/2.5); vC=aC; gl_PointSize=clamp(px,2.5,520.0); gl_Position=projectionMatrix*q; }`,
      fragmentShader: `varying vec4 vC; varying float vK; uniform float uCore; void main(){ float r=length(gl_PointCoord-0.5)*2.0; if(r>1.0) discard; float a=pow(1.0-r,2.2)*0.55+smoothstep(0.34,0.1,r)*uCore; gl_FragColor=vec4(vC.rgb*(1.0+1.6*uCore*smoothstep(0.3,0.0,r)),vC.a*a*vK);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    });
    return { g, m };
  }, [n, blend]);
  useLayoutEffect(() => {
    const p = g.attributes.position as THREE.BufferAttribute, s = g.attributes.aS as THREE.BufferAttribute, c = g.attributes.aC as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) {
      const d = f(i);
      if (d) { p.setXYZ(i, d[0], d[1], d[2]); s.setX(i, d[3]); c.setXYZW(i, d[4], d[5], d[6], d[7]); } else { p.setXYZ(i, 0, -999, 0); s.setX(i, 0); c.setXYZW(i, 0, 0, 0, 0); }
    }
    p.needsUpdate = s.needsUpdate = c.needsUpdate = true;
    m.uniforms.uH.value = gl.getDrawingBufferSize(new THREE.Vector2()).y; m.uniforms.uCore.value = core;
  });
  useEffect(() => () => { g.dispose(); m.dispose(); }, [g, m]);
  return <points geometry={g} material={m} frustumCulled={false} renderOrder={order} />;
};
/** slow drifting motes that catch the light */
export const Motes: React.FC<{ t: number; at: V3; box: V3; n?: number; s?: number; c?: V3; k?: number; seed?: number }> = ({ t, at, box, n = 70, s = 0.02, c = [1, 0.85, 0.5], k = 0.8, seed = 0 }) => (
  <Dots n={n} core={0.5} f={(i) => { const h = (q: number) => hash(i * 7.3 + q * 31 + seed); const y = (h(2) + t * 0.05 * (0.4 + h(5))) % 1; const tw = 0.45 + 0.55 * Math.sin(t * (1.5 + 2 * h(6)) + i); return [at[0] + box[0] * (h(1) - 0.5) + 0.12 * wobble(t, 0.5, i), at[1] + box[1] * (y - 0.5), at[2] + box[2] * (h(3) - 0.5), s * (0.5 + 1.2 * h(4) ** 2), c[0], c[1], c[2], k * tw * Math.sin(Math.PI * y)]; }} />
);

/* ---------- meadow ---------- */
const flowerG = (() => { const sh = new THREE.Shape(); for (let i = 0; i <= 96; i++) { const a = (i / 96) * Math.PI * 2, r = 0.42 + 0.58 * Math.abs(Math.cos(a * 4)) ** 0.7; if (i === 0) sh.moveTo(r, 0); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(sh); })();
const FC = ["#ffffff", "#ff7fb0", "#ffd84a", "#b98cff", "#ff6a5a", "#ffffff"].map((c) => new THREE.Color(c));
export const Flowers: React.FC<{ t: number; n?: number; z0?: number; z1?: number; w?: number; seed?: number; dim?: number }> = ({ t, n = 160, z0 = 0.4, z1 = -9, w = 9, seed = 0, dim = 1 }) => {
  const a = useRef<THREE.InstancedMesh>(null), b = useRef<THREE.InstancedMesh>(null), c = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const h = (q: number) => hash(i * 3.7 + q * 17 + seed), z = lerp(z0, z1, h(1)), x = (h(2) - 0.5) * w * (1 + 0.12 * -z), y = 0.2 + 0.24 * h(3), s = 0.045 + 0.04 * h(4), sw = 0.09 * Math.sin(t * 1.7 + x * 2 + z) * y;
      o.position.set(x + sw, y, z); o.rotation.set(-0.35 - 0.7 * h(5), 0.6 * (h(6) - 0.5), h(7) * 6); o.scale.setScalar(s); o.updateMatrix(); a.current!.setMatrixAt(i, o.matrix); a.current!.setColorAt(i, col.copy(FC[Math.floor(h(8) * 6)]).multiplyScalar(dim));
      o.position.z += 0.006; o.position.y += 0.006; o.scale.setScalar(s * 0.3); o.updateMatrix(); b.current!.setMatrixAt(i, o.matrix);
      o.position.set(x + sw * 0.5, y / 2, z); o.rotation.set(0, 0, -sw / y); o.scale.set(0.006, y, 0.006); o.updateMatrix(); c.current!.setMatrixAt(i, o.matrix);
    }
    [a, b, c].forEach((r) => { r.current!.instanceMatrix.needsUpdate = true; }); if (a.current!.instanceColor) a.current!.instanceColor.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={a} args={[flowerG, undefined, n]} frustumCulled={false} castShadow><meshStandardMaterial side={THREE.DoubleSide} roughness={0.7} /></instancedMesh>
      <instancedMesh ref={b} args={[BALL, undefined, n]} frustumCulled={false}><meshStandardMaterial color="#ffc21f" roughness={0.8} /></instancedMesh>
      <instancedMesh ref={c} args={[CYL, undefined, n]} frustumCulled={false}><meshStandardMaterial color="#4f8f35" roughness={0.8} /></instancedMesh>
    </>
  );
};
const copse = Array.from({ length: 46 }).map((_, i) => ({ x: (hash(i * 3) - 0.5) * 70, z: -17 - 22 * hash(i * 5 + 1), h: 4 + 5 * hash(i * 7), r: hash(i * 9) }));
export const Meadow: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => (
  <>
    <Air sun={[0.62, 0.36, -1]} zenith="#4a9df5" horizon="#ffb08c" glow="#ffae48" cloud={0.6} puff="#fff0dc" t={t} env={0.5} space={0} />
    <Sun target={[0, 0.7, 0]} dir={[0.85, 0.75, -0.8]} size={3} dist={12} color="#ffce86" intensity={6.5} />
    <directionalLight position={[-2.4, 2.4, 4]} intensity={1.75} color="#fff0dd" />
    <Ground a="#3f8a2a" b="#7fae34" haze="#ffd9a0" density={0.008} />
    <Grass t={t} center={[0, 0, -3]} n={16000} L={18} h={0.34} root="#23591a" tip="#86c83e" tip2="#d8e060" haze="#ffd9a0" density={0.008} />
    <Flowers t={t} />
    <Trees list={copse} haze="#ff9f6a" density={0.0035} shadow={false} />
    <Glow at={[3.4, 2.7, -9]} s={9} color="#ffb554" k={0.6} />
    <Motes t={t} at={[0, 0.9, -0.5]} box={[2.6, 2.2, 2.6]} n={80} s={0.03} c={[1, 0.86, 0.5]} k={0.55} />
    {children}
  </>
);

/* ---------- birthday room ---------- */
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const Banner: React.FC<{ text: string; at: V3; w?: number; c?: string; swing?: number }> = ({ text, at, w = 1.9, c = "#ff3d7f", swing = 0 }) => {
  const tex = useMemo(() => canvasTex(1024, 240, (x) => { x.fillStyle = "#fffaf0"; x.fillRect(0, 0, 1024, 240); x.strokeStyle = c; x.lineWidth = 16; x.strokeRect(14, 14, 996, 212); x.fillStyle = c; x.font = "800 108px Inter, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, 512, 128); }), [text, c]);
  useEffect(() => () => tex.dispose(), [tex]);
  return <group position={at} rotation={[0.04, 0, swing]}><mesh castShadow><planeGeometry args={[w, w * 0.234]} /><meshStandardMaterial map={tex} roughness={0.8} side={THREE.DoubleSide} /></mesh></group>;
};
const triG = (() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-0.09, 0, 0, 0.09, 0, 0, 0, -0.2, 0.01], 3)); g.computeVertexNormals(); return g; })();
const PARTY = ["#ff3d7f", "#ffd23f", "#35c9f0", "#7be06a", "#a26bff", "#ff8a2b"];
const pm = PARTY.map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.28, clearcoat: 0.8, side: THREE.DoubleSide }));
const cream = std("#fff3dc", 0.6), wood = std("#c98a52", 0.6), wax = std("#fdf6ff", 0.5);
const wallTex = () => canvasTex(512, 512, (x) => { x.fillStyle = "#ff86ad"; x.fillRect(0, 0, 512, 512); x.fillStyle = "#ff9dbd"; for (let i = 0; i < 8; i += 2) x.fillRect(i * 64, 0, 64, 512); });
const floorTex = () => { const q = canvasTex(256, 256, (x) => { x.fillStyle = "#ffe9cf"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#ff9f86"; x.fillRect(0, 0, 128, 128); x.fillRect(128, 128, 128, 128); }); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(9, 9); return q; };
export const Party: React.FC<{ t: number; n: number; children?: React.ReactNode; a?: number; sign?: boolean }> = ({ t, n, children, a = 9, sign = true }) => {
  const wall = useMemo(() => { const q = wallTex(); q.wrapS = THREE.RepeatWrapping; q.repeat.set(3, 1); return q; }, []);
  const floor = useMemo(floorTex, []);
  const sw = 0.02 * Math.sin(t * 2.2);
  return (
    <>
      <RoomLight k={0.3} />
      <ambientLight intensity={0.12} color="#ffd9e6" />
      <Sun target={[0, 0.6, 0]} dir={[-0.8, 1.5, 1.5]} size={2.6} dist={8} color="#fff1dc" intensity={2.25} />
      <pointLight position={[1.9, 1.5, -1.0]} intensity={9} color="#5fd8ff" distance={6} />
      <pointLight position={[-2.0, 1.0, -0.9]} intensity={7} color="#ff5fb8" distance={6} />
      <mesh position={[0, 2, -1.9]} receiveShadow><planeGeometry args={[10, 5]} /><meshStandardMaterial map={wall} roughness={0.9} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[10, 8]} /><meshStandardMaterial map={floor} roughness={0.35} /></mesh>
      <mesh geometry={BOX} material={cream} position={[0, 0.1, -1.86]} scale={[10, 0.2, 0.08]} />
      {sign && <Banner text={`HAPPY ${["1ST", "2ND", "3RD", "24TH"][n - 1]} HOUR!`} at={[-0.02, 1.66, -1.7]} c={["#ff3d7f", "#7a3df0", "#0f9fd8", "#ff3d7f"][n - 1]} swing={sw} w={1.95} />}
      {Array.from({ length: 22 }).map((_, i) => { const u = i / 21, x = lerp(-2.1, 2.1, u), y = 2.42 - 0.34 * (1 - (2 * u - 1) ** 2) * 1; return <mesh key={i} geometry={triG} material={pm[(i + n) % 6]} position={[x, y, -1.6]} rotation={[0.1 * Math.sin(t * 3 + i), 0, (0.5 - u) * -0.5]} />; })}
      {Array.from({ length: 9 }).map((_, i) => { const s = i % 2 ? 1 : -1, x = s * (0.95 + 0.5 * hash(i * 3)), y = 1.05 + 0.95 * hash(i * 5 + 2) + 0.03 * Math.sin(t * 1.6 + i), z = -1.2 - 0.3 * hash(i * 7); return <group key={i} position={[x, y, z]} rotation={[0, 0, 0.08 * Math.sin(t * 1.3 + i * 2)]}><mesh geometry={BALL} material={pm[(i + n * 2) % 6]} scale={[0.2, 0.24, 0.2]} castShadow /><mesh position={[0, -0.25, 0]} material={pm[(i + n * 2) % 6]}><coneGeometry args={[0.03, 0.05, 12]} /></mesh><mesh geometry={CYL} material={cream} position={[0, -0.75, 0]} scale={[0.003, 1, 0.003]} /></group>; })}
      <Confetti t={t} a={a} />
      {children}
    </>
  );
};
export const Confetti: React.FC<{ t: number; a: number; n?: number; at?: V3 }> = ({ t, a, n = 170, at = [0, 1.2, 0] }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const cols = useMemo(() => PARTY.map((c) => new THREE.Color(c)), []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const h = (q: number) => hash(i * 5.3 + q * 13);
      const th = h(1) * 6.28, sp = 2.2 + 3.5 * h(2), drag = (1 - Math.exp(-3.4 * a)) / 3.4;
      const x = at[0] + Math.cos(th) * sp * drag * 0.8 + 0.08 * Math.sin(t * 4 + i), y = at[1] + (1.5 + 4 * h(3)) * drag - 0.62 * Math.max(0, a - 0.15) * (0.7 + 0.6 * h(5)), z = at[2] + Math.sin(th) * sp * drag * 0.55 - 0.2;
      o.position.set(x, Math.max(0.01, y), z); o.rotation.set(y > 0.02 ? t * 6 * (h(6) + 0.3) + i : 1.57, y > 0.02 ? t * 5 * h(7) : 0, i); o.scale.setScalar(a < 0 ? 0 : 0.03 + 0.02 * h(8)); o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix); ref.current!.setColorAt(i, cols[i % 6]);
    }
    ref.current!.instanceMatrix.needsUpdate = true; if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}><planeGeometry args={[1, 0.6]} /><meshStandardMaterial side={THREE.DoubleSide} roughness={0.5} /></instancedMesh>;
};
const frost = new THREE.MeshPhysicalMaterial({ color: "#fff6fb", roughness: 0.35, clearcoat: 0.6 });
const sponge = new THREE.MeshPhysicalMaterial({ color: "#7fe0ff", roughness: 0.4, clearcoat: 0.5 });
const sponge2 = new THREE.MeshPhysicalMaterial({ color: "#ffd84a", roughness: 0.4, clearcoat: 0.5 });
const berry = new THREE.MeshPhysicalMaterial({ color: "#ff1f3d", roughness: 0.2, clearcoat: 1 });
export const TIER = { r0: 0.36, h0: 0.2, r1: 0.19, h1: 0.2 };
export const Cake: React.FC<{ at: V3; s?: number; t: number; candles?: number; top?: boolean; bite?: number }> = ({ at, s = 1, t, candles = 5, top = true, bite = 0 }) => {
  const tier = (r: number, h: number, y: number, m: THREE.Material, n: number) => (
    <group position={[0, y, 0]}>
      <mesh geometry={CYL} material={m} position={[0, h / 2, 0]} scale={[r, h, r]} castShadow receiveShadow />
      <mesh geometry={CYL} material={frost} position={[0, h, 0]} scale={[r * 1.03, 0.035, r * 1.03]} castShadow receiveShadow />
      {Array.from({ length: n }).map((_, i) => { const q = (i / n) * 6.283, l = 0.35 + 0.45 * hash(i * 3 + n); return <group key={i}><mesh geometry={BALL} material={frost} position={[Math.cos(q) * r, h - h * l * 0.5, Math.sin(q) * r]} scale={[r * 0.14, h * l * 0.55, r * 0.14]} /><mesh geometry={BALL} material={frost} position={[Math.cos(q) * r * 0.98, h + 0.03, Math.sin(q) * r * 0.98]} scale={0.036} castShadow /></group>; })}
      {Array.from({ length: n * 2 }).map((_, i) => { const q = i * 2.4; return <mesh key={`s${i}`} geometry={BALL} material={pm[i % 6]} position={[Math.cos(q) * r * 1.0, h * (0.08 + 0.3 * hash(i)), Math.sin(q) * r * 1.0]} scale={0.012} />; })}
    </group>
  );
  return (
    <group position={at} scale={s} rotation={[0, bite, 0]}>
      <mesh geometry={CYL} material={cream} position={[0, -0.008, 0]} scale={[0.44, 0.016, 0.44]} castShadow receiveShadow />
      {tier(TIER.r0, TIER.h0, 0, sponge, 13)}
      {top && tier(TIER.r1, TIER.h1, TIER.h0 + 0.015, sponge2, 9)}
      {top && Array.from({ length: candles }).map((_, i) => { const q = (i / candles) * 6.283 + 0.5, r = 0.115; return <group key={i} position={[Math.cos(q) * r, TIER.h0 + TIER.h1 + 0.03, Math.sin(q) * r]}><mesh geometry={CYL} material={pm[i % 6]} position={[0, 0.06, 0]} scale={[0.0125, 0.12, 0.0125]} /><mesh geometry={BALL} position={[0, 0.147, 0]} scale={[0.012, 0.024 + 0.004 * Math.sin(t * 19 + i * 2), 0.012]}><meshBasicMaterial color={[6, 3.2, 0.9]} toneMapped={false} /></mesh><Glow at={[0, 0.15, 0]} s={0.22} color="#ffb347" k={0.4 + 0.08 * Math.sin(t * 17 + i)} /></group>; })}
      {top && <mesh geometry={BALL} material={berry} position={[0, TIER.h0 + TIER.h1 + 0.07, 0]} scale={0.05} castShadow />}
      <group />
    </group>
  );
};
export const Table: React.FC<{ at: V3; h?: number; r?: number }> = ({ at, h = 0.5, r = 0.52 }) => (
  <group position={at}>
    <mesh geometry={CYL} material={wax} position={[0, h - 0.02, 0]} scale={[r, 0.04, r]} castShadow receiveShadow />
    {Array.from({ length: 18 }).map((_, i) => { const q = (i / 18) * 6.283; return <mesh key={i} geometry={BALL} material={i % 2 ? pm[2] : wax} position={[Math.cos(q) * r * 0.985, h - 0.05, Math.sin(q) * r * 0.985]} scale={[0.09, 0.085, 0.09]} />; })}
    <mesh geometry={CYL} material={wood} position={[0, h / 2, 0]} scale={[0.05, h, 0.05]} castShadow /><mesh geometry={CYL} material={wood} position={[0, 0.02, 0]} scale={[0.26, 0.04, 0.26]} castShadow />
  </group>
);
export const Plates: React.FC<{ at: V3; n: number; t: number }> = ({ at, n, t }) => <>{Array.from({ length: Math.ceil(n) }).map((_, i) => { const w = 0.02 * Math.sin(t * 3 + i * 0.35) * (i / 24); const drop = i === Math.ceil(n) - 1 ? 0.12 * (1 - (n % 1 || 1)) : 0; return <mesh key={i} geometry={CYL} material={i % 2 ? wax : pm[2]} position={[at[0] + 0.012 * (hash(i) - 0.5) + w, at[1] + 0.011 + i * 0.022 + drop, at[2] + 0.012 * (hash(i + 5) - 0.5)]} scale={[0.17, 0.014, 0.17]} castShadow receiveShadow />; })}</>;

/* ---------- beach ---------- */
const sandLight: V3 = [-0.45, 0.62, 0.42];
const DROPS = (t0: number) => [...crown(130, [0.9, 0.1, -2.1], 0.8, 5.2, 1.0, 0.042, t0, 0.5, 1), ...crown(70, [-0.6, 0.1, -2.4], 0.7, 3.9, 0.8, 0.045, t0 + 0.14, 0.5, 2), ...crown(70, [2.0, 0.1, -2.6], 0.6, 4.2, 0.7, 0.05, t0 + 0.22, 0.5, 3)];
export const Beach: React.FC<{ t: number; wave: number; children?: React.ReactNode }> = ({ t, wave, children }) => {
  const drops = useMemo(() => DROPS(wave), [wave]);
  const a = t - wave;
  return (
    <>
      <SeaSky t={t} sun={sandLight} zenith="#0a6fe0" horizon="#9fdcff" glow="#fff0c4" cloud={0.95} env={0.42} />
      <Sun target={[0, 0.6, 0]} dir={[0.75, 1.25, 0.75]} size={3.4} dist={10} color="#fff0d0" intensity={2.7} />
      <directionalLight position={[-3, 1.6, -2]} intensity={2.2} color="#9fe6ff" />
      <hemisphereLight args={["#ffe9dc", "#ffc89a", 0.75]} />
      <group rotation={[0, -0.66, 0]}><group rotation={[-0.1, 0, 0]}><Ground a="#f0c592" b="#f6d8a8" dirt="#e2b07c" haze="#9fdcff" density={0.004} /></group></group>
      <Sea t={t} center={[0, -0.1, -40]} sun={[-0.45, 0.5, -0.6]} amp={0.12} len={1.0} deep="#0073ab" shallow="#16d8cf" zenith="#1476d8" horizon="#7fccff" haze={0.0012} foam={{ c: [0.3, -2.5], r: 2.6, k: 0.5 + 0.7 * smooth(clamp01(a * 3)) }} ring={{ c: [0.4, -2.2], r: 0.4 + 3 * Math.max(0, a), a: a > 0 ? 0.16 * Math.exp(-a * 1.8) : 0, w: 0.5 }} />
      <Spray t={t} drops={drops} g={7.5} life={1.7} floor={-0.1} stretch={0.03} />
      {/* sun on the water */}
      <Dots n={420} core={1} order={2} f={(i) => { const h = (q: number) => hash(i * 4.3 + q * 23); const z = -3.2 - 34 * h(1) ** 1.7, k = Math.max(0, Math.sin(t * (3 + 5 * h(3)) + i * 1.9)) ** 5; return [(h(2) - 0.42) * (3 + -z * 1.1), 0.02 + 0.04 * h(4), z, (0.05 - z * 0.011) * (0.6 + 0.8 * h(5)), 1.7, 1.6, 1.3, k]; }} />
      {/* parasol, ball, sandcastle */}
      <group position={[-1.15, 0, -0.9]} rotation={[0, 0, 0.16]}><mesh geometry={CYL} material={cream} position={[0, 0.9, 0]} scale={[0.028, 1.8, 0.028]} castShadow />{Array.from({ length: 10 }).map((_, i) => <mesh key={i} material={i % 2 ? wax : pm[0]} position={[0, 1.76, 0]} castShadow><coneGeometry args={[0.95, 0.42, 6, 1, true, (i / 10) * 6.283, 0.6284]} /></mesh>)}</group>
      <group position={[1.15, 0.17 + 0.04 * Math.abs(Math.sin(t * 5)), -0.75]} rotation={[t * 1.2, 0.4, 0.3]}>{[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} material={pm[[1, 2, 0, 1, 2, 0][i]]} castShadow><sphereGeometry args={[0.19, 12, 20, (i / 6) * 6.283, 1.048]} /></mesh>)}</group>
      <Motes t={t} at={[0, 1, -0.8]} box={[3, 2, 2]} n={50} s={0.03} c={[0.9, 1, 1]} k={0.6} />
      {children}
    </>
  );
};
export const Castle: React.FC<{ at: V3 }> = ({ at }) => { const m = sandM; return <group position={at}><mesh geometry={CYL} material={m} position={[0, 0.22, 0]} scale={[0.27, 0.46, 0.27]} castShadow receiveShadow />{Array.from({ length: 8 }).map((_, i) => { const q = (i / 8) * 6.283; return <mesh key={i} geometry={BOX} material={m} position={[Math.cos(q) * 0.235, 0.475, Math.sin(q) * 0.235]} rotation={[0, -q, 0]} scale={[0.06, 0.07, 0.09]} castShadow />; })}<mesh geometry={BALL} material={pm[1]} position={[0.0, 0.2, 0.27]} scale={[0.055, 0.055, 0.02]} /></group>; };
const sandM = std("#eec582", 0.95);

/* ---------- golden sky + paper plane ---------- */
const paperTex = () => { const q = canvasTex(512, 512, (x) => { x.fillStyle = "#fffdf6"; x.fillRect(0, 0, 512, 512); x.strokeStyle = "#8fbcff"; x.lineWidth = 4; for (let i = 1; i < 14; i++) { x.beginPath(); x.moveTo(0, i * 36); x.lineTo(512, i * 36); x.stroke(); } x.strokeStyle = "#ff9aa8"; x.beginPath(); x.moveTo(70, 0); x.lineTo(70, 512); x.stroke(); }); return q; };
const planeG = (() => {
  const N: V3 = [0, 0.02, 1.35], LW: V3 = [-1.0, 0.16, -0.95], RW: V3 = [1.0, 0.16, -0.95], LF: V3 = [-0.1, 0.1, -0.95], RF: V3 = [0.1, 0.1, -0.95], K: V3 = [0, -0.34, -0.8];
  const g = new THREE.BufferGeometry(); const v = [N, LW, LF, N, RF, RW, N, LF, K, N, K, RF];
  g.setAttribute("position", new THREE.Float32BufferAttribute(v.flat(), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(v.flatMap((p) => [p[0] * 0.5 + 0.5, p[2] * 0.42 + 0.42]), 2)); g.computeVertexNormals(); return g;
})();
export const PaperPlane: React.FC = () => { const map = useMemo(paperTex, []); return <mesh geometry={planeG} castShadow receiveShadow><meshStandardMaterial map={map} side={THREE.DoubleSide} roughness={0.85} emissive="#fff4e6" emissiveMap={map} emissiveIntensity={0.42} /></mesh>; };
const puffG = (() => { // a cauliflower lump instead of a smooth ball
  const q0 = new THREE.IcosahedronGeometry(1, 7); q0.deleteAttribute("uv"); q0.deleteAttribute("normal"); const g = mergeVertices(q0, 1e-4), p = g.attributes.position, v = new THREE.Vector3();
  const c = Array.from({ length: 34 }).map((_, i) => { const y = 1 - (2 * (i + 0.5)) / 34, a = i * 2.39996 + 0.5 * hash(i), r = Math.sqrt(1 - y * y); return { d: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), k: 0.6 + 0.8 * hash(i * 7) }; });
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let b = 0; c.forEach((q) => { const e = v.distanceToSquared(q.d) / 0.16; if (e < 1) b = Math.max(b, q.k * Math.sqrt(1 - e)); }); v.multiplyScalar(0.88 + 0.14 * b); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
})();
const CLD = Array.from({ length: 40 }).map((_, i) => ({ x: i % 3 ? 26 * (hash(i * 5) - 0.5) : (hash(i * 3) > 0.5 ? 1 : -1) * (3 + 14 * hash(i * 5)), y: (i % 3 ? -7.6 + 2.8 * hash(i * 7) : -1 + 3.4 * hash(i * 7)), z: 60 * hash(i * 11), s: 0.9 + 1.7 * hash(i * 13) }));
export const Clouds: React.FC<{ t: number; v?: number }> = ({ t, v = 15 }) => {
  const ref = useRef<THREE.InstancedMesh>(null); const K = 9;
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    CLD.forEach((c, i) => { const z = -54 + ((c.z + t * v) % 60); for (let j = 0; j < K; j++) { const h = (q: number) => hash(i * 31 + j * 7 + q); const u = j / (K - 1) - 0.5; o.position.set(c.x + c.s * 3.4 * u, c.y + c.s * (0.55 * (1 - 4 * u * u) * h(1) + 0.1 * h(2)), z + c.s * 0.8 * (h(3) - 0.5)); o.rotation.set(j, i, 0); o.scale.set(c.s * (0.55 + 0.5 * h(4)) * (1.15 - 1.2 * Math.abs(u)), c.s * (0.45 + 0.4 * h(5)) * (1.15 - 1.3 * Math.abs(u)), c.s * 0.6); o.updateMatrix(); ref.current!.setMatrixAt(i * K + j, o.matrix); } });
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[puffG, undefined, CLD.length * K]} frustumCulled={false}><meshStandardMaterial color="#ffffff" roughness={1} emissive="#b59cff" emissiveIntensity={0.36} /></instancedMesh>;
};
export const Golden: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => (
  <>
    <Air sun={[-0.55, 0.16, -1]} zenith="#3a5fd6" horizon="#ff9d55" glow="#ff8a30" cloud={0.9} puff="#ffc08a" t={t * 6} env={0.55} space={0} />
    <Sun target={[0, 0.4, 0]} dir={[-1.1, 0.8, -0.9]} size={3} dist={10} color="#ffb765" intensity={5} />
    <directionalLight position={[2.2, 1.6, 4]} intensity={2.0} color="#ffe3d0" />
    <directionalLight position={[2.5, -1, 1]} intensity={0.7} color="#ff8fc0" />
    <Clouds t={t} />
    <Dots n={46} core={0} f={(i) => { const h = (q: number) => hash(i * 5 + q * 11); const z = -14 + ((h(1) * 20 + t * 26) % 20); return [(h(2) - 0.5) * 7, -1.4 + 4.6 * h(3), z, 0.03 + 0.05 * h(4), 1.4, 1.1, 0.7, 0.8]; }} />
    {children}
  </>
);

/* ---------- disco ---------- */
const NEON = ["#ff2f8e", "#22d3ff", "#ffd23f", "#8b5cff", "#3dff9a"].map((c) => new THREE.Color(c));
const coneG = new THREE.ConeGeometry(1, 1, 32, 1, true); coneG.translate(0, -0.5, 0);
const beamM = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, k: { value: 1 } }, vertexShader: `varying float vY; varying vec3 vN,vV; void main(){ vY=-position.y; vec4 q=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-q.xyz); gl_Position=projectionMatrix*q; }`, fragmentShader: `varying float vY; varying vec3 vN,vV; uniform vec3 c; uniform float k; void main(){ float f=pow(abs(dot(normalize(vN),vV)),1.6); gl_FragColor=vec4(c,k*f*pow(1.0-vY,1.3)*0.6); }` });
const Beam: React.FC<{ at: V3; rot: V3; c: THREE.Color; k?: number }> = ({ at, rot, c, k = 1 }) => { const m = useMemo(beamM, []); m.uniforms.c.value.copy(c); m.uniforms.k.value = k; return <mesh geometry={coneG} material={m} position={at} rotation={rot} scale={[0.75, 4.2, 0.75]} renderOrder={4} />; };
export const Disco: React.FC<{ t: number; beat: number; children?: React.ReactNode }> = ({ t, beat, children }) => {
  const ref = useRef<THREE.InstancedMesh>(null); const N = 14;
  const ball = useMemo(() => { const g = new THREE.SphereGeometry(0.34, 22, 14).toNonIndexed(); g.computeVertexNormals(); return g; }, []);
  const b = Math.floor(beat), f = beat - b;
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < N * N; i++) { const x = i % N, z = Math.floor(i / N); o.position.set((x - N / 2 + 0.5) * 0.44, -0.02, (z - N + 3.5) * 0.44); o.scale.set(0.42, 0.04, 0.42); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); const q = (bb: number) => (hash(i * 3 + bb * 17) > 0.45 ? 1 : 0.12); const w = smooth(clamp01(f * 5)); c.copy(NEON[Math.floor(hash(i + b * 7) * 5)]).multiplyScalar(lerp(q(b - 1), q(b), w) * (1.05 - 0.4 * f)); ref.current!.setColorAt(i, c); }
    ref.current!.instanceMatrix.needsUpdate = true; ref.current!.instanceColor!.needsUpdate = true;
  });
  return (
    <>
      <RoomLight k={0.28} />
      <Sun target={[0, 0.6, 0]} dir={[-0.5, 1.3, 1.4]} size={2.6} dist={8} color="#ffd6f2" intensity={2.1} />
      <pointLight position={[-1.7, 1.3, -0.6]} intensity={11} color="#ff2f9e" distance={6} /><pointLight position={[1.8, 1.4, -0.6]} intensity={11} color="#22c8ff" distance={6} />
      <mesh position={[0, 2, -3.2]}><planeGeometry args={[14, 8]} /><meshStandardMaterial color="#2a1158" roughness={0.9} /></mesh>
      <instancedMesh ref={ref} args={[BOX, undefined, N * N]} frustumCulled={false} receiveShadow><meshBasicMaterial toneMapped={false} /></instancedMesh>
      <group position={[0.05, 2.06, -0.7]} rotation={[0, t * 1.4, 0]}><mesh geometry={ball}><meshStandardMaterial color="#f2f4ff" metalness={0.95} roughness={0.12} flatShading envMapIntensity={3.4} emissive="#5a4a9a" emissiveIntensity={0.25} /></mesh></group>
      <mesh geometry={CYL} material={cream} position={[0.05, 3, -0.7]} scale={[0.012, 1.4, 0.012]} />
      {[0, 1, 2, 3].map((i) => <Beam key={i} at={[(i - 1.5) * 1.15, 3.1, -1.7]} rot={[0.12, 0, 0.42 * Math.sin(t * 1.9 + i * 1.7)]} c={NEON[(i + b) % 5]} k={0.75} />)}
      <Dots n={110} core={0.3} f={(i) => { const h = (q: number) => hash(i * 5 + q * 11); const a = h(1) * 6.28 + t * 0.55, e = h(2); return [Math.sin(a) * 4.4, 0.2 + 3.4 * e, -3.1 + 0.05 * h(4), 0.12 + 0.07 * h(3), 1, 0.85, 1, Math.cos(a) > 0 ? 0.7 : 0]; }} />
      {children}
    </>
  );
};

/* ---------- before dawn: sky, hill, mirror lake ---------- */
const nightM = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: 0 }, w: { value: 0 } },
  vertexShader: `varying vec3 vP; void main(){ vP=normalize(position); vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0); gl_Position=p.xyww; }`,
  fragmentShader: `varying vec3 vP; uniform float t,w; float h31(vec3 p){ p=fract(p*vec3(0.1031,0.1030,0.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
    float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h31(vec3(i,1.0)),h31(vec3(i+vec2(1,0),1.0)),f.x),mix(h31(vec3(i+vec2(0,1),1.0)),h31(vec3(i+vec2(1,1),1.0)),f.x),f.y); }
    void main(){ vec3 d=normalize(vP); float m=step(d.y,0.0); d.y=abs(d.y); float u=d.y;
      vec3 c=mix(vec3(1.15,0.42,0.22),vec3(0.62,0.22,0.42),smoothstep(0.0,0.11,u)); c=mix(c,vec3(0.14,0.13,0.42),smoothstep(0.07,0.3,u)); c=mix(c,vec3(0.016,0.028,0.13),smoothstep(0.24,0.75,u));
      float s=max(dot(d,normalize(vec3(0.12,0.02,-1.0))),0.0); c+=vec3(1.0,0.4,0.12)*pow(s,14.0)*0.55;
      float bd=(d.x*0.75+d.y*0.55-0.42)*3.0; float band=exp(-bd*bd)*(0.5+0.8*n2(d.xy*9.0))*smoothstep(0.16,0.5,u); c+=vec3(0.1,0.1,0.24)*band;
      for(int k=0;k<2;k++){ float sc=k==0?150.0:290.0; vec3 g=floor(d*sc); float r=h31(g+float(k)*7.0); vec3 l=fract(d*sc)-0.5; c+=vec3(1.0,0.95,0.85)*smoothstep(0.988,1.0,r)*smoothstep(0.42,0.05,length(l))*smoothstep(0.1,0.34,u)*(k==0?1.9:0.9)*(0.65+0.35*sin(t*3.0+r*900.0)); }
      c*=mix(1.0,0.62,m)*(1.0-w); gl_FragColor=vec4(c,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
export const NightSky: React.FC<{ t: number; env?: number; dim?: number }> = ({ t, env = 0.35, dim = 0 }) => {
  const { gl, scene } = useThree(); const m = useMemo(nightM, []); m.uniforms.t.value = t; m.uniforms.w.value = dim;
  useLayoutEffect(() => {
    const p = new THREE.PMREMGenerator(gl), s = new THREE.Scene(); s.background = new THREE.Color("#1a2358");
    const add = (c: string, x: number, y: number, z: number, w: number, h: number) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(3), side: THREE.DoubleSide })); q.position.set(x, y, z); q.lookAt(0, 0, 0); s.add(q); };
    add("#ff7a4a", 0, 0.6, -8, 18, 2.4); add("#5a7bff", 0, 9, 2, 14, 10);
    const rt = p.fromScene(s, 0.03); scene.environment = rt.texture;
    return () => { scene.environment = null; rt.dispose(); p.dispose(); m.dispose(); };
  }, [gl, scene, m]);
  useLayoutEffect(() => { scene.environmentIntensity = env; });
  return <mesh material={m} renderOrder={-20} frustumCulled={false}><sphereGeometry args={[100, 48, 32]} /></mesh>;
};
const FIRE: V3 = [1.0, 0.62, 0.2];
export const Hill: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => (
  <>
    <NightSky t={t} env={0.6} />
    <Sun target={[0, 0.7, 0]} dir={[0.5, 0.35, -1]} size={3} dist={12} color="#ff9a6a" intensity={2.6} />
    <directionalLight position={[-2.6, 1.6, 3.2]} intensity={1.9} color="#9db2ff" />
    <Ground a="#122a3a" b="#1f3f4a" haze="#7a4468" density={0.02} />
    <Grass t={t} center={[0, 0, -3]} n={14000} L={18} h={0.36} root="#0a1a26" tip="#2f6a66" tip2="#5a7a78" haze="#7a4468" density={0.02} />
    <Flowers t={t} n={110} dim={0.5} />
    <Trees list={copse} haze="#4a3468" density={0.03} shadow={false} />
    <Dots n={90} f={(i) => { const h = (q: number) => hash(i * 5 + q * 11); return [(h(1) - 0.5) * 7 + 0.3 * wobble(t, 0.4, i), 0.3 + 2.4 * h(2) + 0.2 * wobble(t, 0.5, i + 50), -1.2 - 6 * h(3), 0.07 + 0.05 * h(4), FIRE[0] * 1.6, FIRE[1] * 1.6, FIRE[2] * 1.6, clamp01(0.2 + 0.8 * Math.sin(t * (1.2 + h(5)) + i))]; }} />
    {children}
  </>
);
const shore = [...Array.from({ length: 120 }).map((_, i) => ({ x: (hash(i * 3 + 1) - 0.5) * 90, z: -20 - 12 * hash(i * 5 + 2), h: 4 + 5.5 * hash(i * 7 + 3), r: hash(i * 9 + 4), y: 0 }))];
const jettyM = std("#3a2a34", 0.9);
const LakeSet: React.FC = () => (
  <>
    <Mountains r={150} h={34} haze="#6a4a86" density={0.007} seed={11} snow={0.7} low="#2a2450" />
    <Trees list={shore} haze="#3a2c62" density={0.03} shadow={false} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -62]}><planeGeometry args={[400, 84]} /><meshStandardMaterial color="#141a34" roughness={1} /></mesh>
  </>
);
const waterM = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vW; uniform float t; float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec3 V=normalize(cameraPosition-vW); float d=length(cameraPosition-vW); float F=pow(1.0-max(V.y,0.0),4.0); float r=vn(vec2(vW.x*0.7,vW.z*3.2)+vec2(t*0.25,t*0.5))*0.6+vn(vec2(vW.x*2.2,vW.z*9.0)-vec2(t*0.3,-t*0.8))*0.4; float s=smoothstep(0.62,0.8,r)*exp(-d*0.03);
      vec3 c=mix(vec3(0.01,0.02,0.08),vec3(0.5,0.24,0.34),F*0.5); gl_FragColor=vec4(c+vec3(0.5,0.35,0.5)*s*0.35,mix(0.62,0.14,F)+0.16*s);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
const Jetty: React.FC = () => (
  <>
    {Array.from({ length: 26 }).map((_, i) => <mesh key={i} geometry={BOX} material={jettyM} position={[0.01 * (hash(i) - 0.5), 0.3, 0.55 - i * 0.24]} rotation={[0, 0.02 * (hash(i * 3) - 0.5), 0]} scale={[1.05 + 0.06 * hash(i * 5), 0.05, 0.215]} castShadow receiveShadow />)}
    {[0, 1, 2].flatMap((i) => [-1, 1].map((s) => <mesh key={`${i}${s}`} geometry={CYL} material={jettyM} position={[s * 0.52, 0.2, 0.45 - i * 2]} scale={[0.055, i === 0 ? 0.75 : 0.6, 0.055]} />))}
  </>
);
/** everything above the water, drawn again upside down underneath it: a real mirror */
export const Lake: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const w = useMemo(waterM, []); w.uniforms.t.value = t;
  useEffect(() => () => w.dispose(), [w]);
  return (
    <>
      <NightSky t={t} env={0.45} dim={0.5} />
      <Sun target={[0, 0.9, 0]} dir={[0.4, 0.5, -1]} size={4} dist={12} color="#ff9a78" intensity={2.4} />
      <directionalLight position={[-2.6, 2.2, 3.2]} intensity={1.35} color="#9db2ff" />
      {[1, -1].map((s) => <group key={s} scale={[1, s, 1]}><LakeSet /><Jetty />{children}</group>)}
      <mesh material={w} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}><planeGeometry args={[400, 400]} /></mesh>
    </>
  );
};
/** thousands of them. born at the water, circling slowly up. `t0` = when the first ones wake, spreading outwards from Pip */
export const Swarm: React.FC<{ t: number; t0: number; n?: number }> = ({ t, t0, n = 4200 }) => {
  const one = (i: number): Dot | null => {
    const h = (q: number) => hash(i * 3.71 + q * 57.3);
    const near = i % 5 < 2; // two in five fly in a slow spiral round the jetty, the rest fill the lake
    const r0 = near ? 1.6 + 3.6 * h(1) : 2 + 21 * Math.sqrt(h(1));
    const born = t0 + (near ? 0.5 * h(2) : 0.045 * r0 + 0.9 * h(2)) - 0.5 * h(9);
    const a = t - born;
    if (a < 0) return null;
    const th = near ? (i % 3) * 2.094 + h(3) * 0.9 + a * 0.75 + r0 * 0.25 : h(3) * 6.283 + a * 0.1;
    const y = near ? 0.1 + (1 - Math.exp(-a * 0.9)) * (0.3 + 10.5 * h(4)) : 0.05 + (1 - Math.exp(-a * 0.75)) * 9 * h(4) ** 1.5;
    const x = Math.cos(th) * r0 + 0.25 * wobble(t, 0.7, i % 400), z = Math.sin(th) * r0 * (near ? 0.9 : 0.75) - (near ? 0 : 3) + 0.25 * wobble(t, 0.6, (i % 400) + 500);
    const tw = 0.62 + 0.38 * Math.sin(t * (2 + 4 * h(5)) + i), fade = smooth(clamp01(a * 2.2)), g = h(6);
    return [x, y, z, 0.11 + 0.1 * h(7) ** 2, lerp(1.7, 1.15, g * 0.5), lerp(0.95, 1.25, g > 0.72 ? 1 : 0), lerp(0.28, 0.75, g > 0.72 ? 1 : 0), tw * fade];
  };
  return (
    <>
      <Dots n={n} f={one} order={6} />
      <Dots n={n} order={0} core={0.6} f={(i) => { const d = one(i); if (!d) return null; const rip = 0.05 * Math.sin(d[1] * 5 + t * 3 + i); return [d[0] + rip * (1 + d[1] * 0.2), -d[1], d[2], d[3] * 1.15, d[4], d[5], d[6], d[7] * 0.55]; }} />
    </>
  );
};
void spring01;
