/* The fish, her bowl, and the bed. */
import { useMemo } from "react";
import * as THREE from "three";
import { V3, clamp01, hash, lerp } from "../kit";
import { BALL, BOX, CYL, rbox, std } from "./shaft";
const skin = new THREE.MeshPhysicalMaterial({ color: "#ff0f45", roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.2, emissive: "#ff1040", emissiveIntensity: 0.12 }), belly = new THREE.MeshPhysicalMaterial({ color: "#ffb27a", roughness: 0.45, clearcoat: 0.7 }), finM = new THREE.MeshPhysicalMaterial({ color: "#ffa51a", roughness: 0.5, clearcoat: 0.3, side: THREE.DoubleSide, emissive: "#ff7a00", emissiveIntensity: 0.3 }), white = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.12, clearcoat: 1 }), black = new THREE.MeshPhysicalMaterial({ color: "#150c18", roughness: 0.1, clearcoat: 1 }), spec = new THREE.MeshBasicMaterial({ color: "#ffffff" }), mouthM = std("#5a0f2a", 0.8), lipM = std("#ff3f6c", 0.35), scaleM = new THREE.MeshPhysicalMaterial({ color: "#ff3a62", roughness: 0.3, clearcoat: 1 });
const fan = (pts: [number, number][]) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i += 2) s.quadraticCurveTo(...pts[i], ...pts[i + 1]); return new THREE.ShapeGeometry(s, 10); };
const tailG = fan([[0, 0.06], [-0.25, 0.42], [-0.62, 0.5], [-0.42, 0.24], [-0.5, 0.02], [-0.42, -0.24], [-0.62, -0.5], [-0.25, -0.42], [0, -0.06], [0.02, 0], [0, 0.06]]), topG = fan([[0.2, 0], [0.1, 0.4], [-0.32, 0.42], [-0.24, 0.16], [-0.26, 0], [0, -0.04], [0.2, 0]]), sideG = fan([[0, 0.05], [-0.1, 0.24], [-0.42, 0.2], [-0.3, 0.0], [-0.36, -0.2], [-0.1, -0.16], [0, -0.05], [0.02, 0], [0, 0.05]]);
const lidG = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), lashG = new THREE.TorusGeometry(0.085, 0.013, 8, 22, Math.PI);
export type FishPose = { look?: [number, number]; fear?: number; joy?: number; brave?: number; open?: number; blink?: number; wag?: number; shades?: boolean };
/** faces +z, about 1 long */
export const Fish: React.FC<{ t: number; at?: V3; rot?: V3; s?: number } & FishPose> = ({ t, at = [0, 0, 0], rot = [0, 0, 0], s = 1, look = [0, 0], fear = 0, joy = 0, brave = 0, open = 0, blink = 0, wag = 1, shades }) => {
  const w = Math.sin(t * 17) * wag, scl = useMemo(() => Array.from({ length: 26 }).map((_, i) => { const side = i % 2 ? 1 : -1, r = Math.floor(i / 2) % 4, c = Math.floor(i / 8), a = 0.55 - r * 0.42 + (c % 2) * 0.2, z = -0.02 - c * 0.11; return { p: [side * 0.29 * Math.cos(a) * Math.sqrt(1 - (z / 0.46) ** 2), 0.33 * Math.sin(a) * Math.sqrt(1 - (z / 0.46) ** 2), z] as V3, side, a }; }), []);
  return (
    <group position={at} rotation={rot} scale={s}>
      <group rotation={[0, 0.16 * w, 0]}>
        <mesh geometry={BALL} material={skin} scale={[0.3, 0.34, 0.46]} castShadow /><mesh geometry={BALL} material={belly} position={[0, -0.075, 0.03]} scale={[0.265, 0.285, 0.42]} />
        {scl.map((q, i) => <mesh key={i} geometry={BALL} material={scaleM} position={q.p} rotation={[0, q.side * (1.57 - 0.2), q.side * q.a]} scale={[0.05, 0.045, 0.016]} />)}
        <group position={[0, 0, -0.42]} rotation={[0, Math.PI / 2 + 0.55 * w, 0]}><mesh geometry={tailG} material={finM} rotation={[0, Math.PI, 0]} scale={[0.75, 0.9 + 0.06 * w, 1]} /></group>
        <mesh geometry={topG} material={finM} position={[0, 0.29, -0.04]} rotation={[0, -Math.PI / 2, 0]} scale={[1, 0.85, 1]} />
        {[-1, 1].map((q) => <group key={q} position={[q * 0.27, -0.07, 0.08]} rotation={[0.2, q * 0.5, q * (-0.5 - 0.5 * Math.sin(t * 15 + q) * wag)]}><mesh geometry={sideG} material={finM} rotation={[0, q > 0 ? Math.PI : 0, 0]} /></group>)}
      </group>
      {[-1, 1].map((q) => <group key={`e${q}`} position={[q * 0.165, 0.1, 0.345]} rotation={[0, q * 0.42, 0]}>
        <mesh geometry={BALL} material={white} scale={[0.125, 0.135, 0.09]} />{blink > 0.02 && <group scale={[0.131, 0.141, 0.112]}><mesh geometry={lidG} material={skin} rotation={[lerp(-0.6, 1.5, blink), 0, 0]} /></group>}{blink > 0.75 && <mesh geometry={lashG} material={mouthM} position={[0, -0.005, 0.095]} rotation={[0, 0, Math.PI]} />}
        {blink < 0.6 && <group position={[0.03 * look[0], 0.034 * look[1], 0.052]}><mesh geometry={BALL} material={black} scale={[0.07 * (1 - 0.35 * fear), 0.078 * (1 - 0.35 * fear), 0.05]} /><mesh geometry={BALL} material={spec} position={[0.02, 0.028, 0.044]} scale={0.02} /><mesh geometry={BALL} material={spec} position={[-0.022, -0.026, 0.042]} scale={0.01} /></group>}
        <mesh geometry={BALL} material={mouthM} position={[-q * 0.01, 0.155 + 0.02 * fear - 0.035 * brave, 0.045]} rotation={[0, 0, q * (0.5 * brave - 0.45 * fear + 0.05)]} scale={[0.082, 0.015 + 0.01 * brave, 0.014]} />
      </group>)}
      <group position={[0, -0.095, 0.44]}>
        {joy > 0.3 && open < 0.3 ? <mesh material={mouthM} rotation={[0.25, 0, Math.PI]}><torusGeometry args={[0.075, 0.015, 8, 20, Math.PI]} /></mesh>
          : brave > 0.3 ? <mesh geometry={BOX} material={mouthM} rotation={[0.2, 0, 0]} scale={[0.14, 0.018, 0.02]} />
            : <><mesh geometry={BALL} material={mouthM} scale={[0.05 + 0.02 * open, 0.03 + 0.055 * open, 0.03]} /><mesh material={lipM} scale={[1, (0.03 + 0.055 * open) / (0.05 + 0.02 * open), 1]}><torusGeometry args={[0.055 + 0.02 * open, 0.016, 8, 22]} /></mesh></>}
      </group>
      {shades && <group position={[0, 0.115, 0.455]}>{[-1, 1].map((q) => <mesh key={q} geometry={rbox(0.2, 0.13, 0.04, 0.03)} material={black} position={[q * 0.125, 0, -0.02]} rotation={[0, q * 0.3, 0]} />)}<mesh geometry={BOX} material={black} scale={[0.1, 0.022, 0.03]} /></group>}
    </group>
  );
};
/* ---------------- the bowl ---------------- */
const glass = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, vertexShader: "varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.0); v=normalize(-p.xyz); n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*p; }", fragmentShader: "varying vec3 n,v; void main(){ vec3 N=normalize(n); float f=1.0-abs(dot(N,normalize(v))); float s=smoothstep(0.93,0.985,dot(N,normalize(vec3(-0.55,0.55,0.62)))); gl_FragColor=vec4(vec3(0.93,0.985,1.0),0.02+0.8*pow(f,3.4)+0.65*s);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" }), waterM = new THREE.MeshPhysicalMaterial({ color: "#0b6fd0", roughness: 0.6, transparent: true, opacity: 0.2, depthWrite: false, emissive: "#0a5fc0", emissiveIntensity: 0.2 }), topM = new THREE.MeshPhysicalMaterial({ color: "#a5e6ff", roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.6, side: THREE.DoubleSide }), sandM = std("#ffe0a0", 0.95), castle = std("#c98bff", 0.7), weed = std("#36c06a", 0.7);
const bowlG = new THREE.SphereGeometry(1, 40, 26, 0, Math.PI * 2, 0.72, Math.PI - 0.72), waterG = new THREE.SphereGeometry(0.93, 36, 20, 0, Math.PI * 2, 1.12, Math.PI - 1.12), rimR = Math.sin(0.72), rimY = Math.cos(0.72), surfR = 0.93 * Math.sin(1.12), surfY = 0.93 * Math.cos(1.12);
export const RIM: V3 = [rimR, rimY, 0]; // unit bowl
/** R = radius in metres. blobs 0..1 = how much water has jumped out */
export const Bowl: React.FC<{ t: number; at: V3; rot?: V3; R?: number; blobs?: number; fish?: FishPose & { at?: V3; rot?: V3 }; empty?: boolean; slosh?: number }> = ({ t, at, rot = [0, 0, 0], R = 0.34, blobs = 0, fish = {}, empty, slosh = 0.12 }) => {
  const { at: fa = [0, -0.05, 0.05], rot: fr = [0, 0, 0], ...pose } = fish;
  return (
    <group position={at} rotation={rot} scale={R}>
      {!empty && <Fish t={t} at={[fa[0] + 0.05 * Math.sin(t * 3), fa[1] + 0.05 * Math.sin(t * 4.3), fa[2]]} rot={fr} s={1.28} {...pose} />}
      <mesh geometry={BALL} material={sandM} position={[0, -0.74, 0]} scale={[0.55, 0.13, 0.55]} /><group position={[-0.36, -0.52, -0.32]}><mesh geometry={CYL} material={castle} scale={[0.1, 0.34, 0.1]} /><mesh position={[0, 0.25, 0]} material={castle}><coneGeometry args={[0.14, 0.18, 12]} /></mesh></group>
      {[0, 1, 2].map((i) => <mesh key={i} geometry={BALL} material={weed} position={[0.34 + 0.09 * i, -0.45 + 0.05 * i, -0.3]} rotation={[0.1, 0, -0.25 * i + 0.2 * Math.sin(t * 5 + i)]} scale={[0.035, 0.26, 0.02]} />)}
      <mesh geometry={waterG} material={waterM} renderOrder={3} /><mesh position={[0, surfY, 0]} rotation={[-Math.PI / 2 + slosh * Math.sin(t * 9), slosh * Math.cos(t * 7.3), 0]} material={topM} renderOrder={4}><circleGeometry args={[surfR, 36]} /></mesh>
      <mesh geometry={bowlG} material={glass} renderOrder={5} /><mesh position={[0, rimY, 0]} rotation={[Math.PI / 2, 0, 0]} material={topM} renderOrder={6}><torusGeometry args={[rimR, 0.045, 10, 44]} /></mesh>
      
      {blobs > 0.02 && Array.from({ length: 9 }).map((_, i) => { const u = hash(i * 3), w = 0.07 + 0.11 * hash(i * 5); return <mesh key={i} geometry={BALL} material={topM} position={[1.1 * (hash(i * 7) - 0.5) + 0.2 * Math.sin(t * 3 + i), 1.05 + blobs * (0.3 + 1.7 * u) + 0.08 * Math.sin(t * 5 + i * 2), 0.8 * (hash(i * 11) - 0.5)]} scale={[w * (1 + 0.25 * Math.sin(t * 13 + i)), w * (1 - 0.25 * Math.sin(t * 13 + i)), w].map((q) => q * clamp01(blobs * 3)) as V3} />; })}
    </group>
  );
};
/* ---------------- the bed ---------------- */
const wood = std("#b8683a", 0.55), sheet = std("#fff3e2", 0.9), quiltT = (() => { let t: THREE.Texture | null = null; return () => (t ??= (() => { const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d")!; const C = ["#2f6fe0", "#ffcf3f", "#ff6a5f", "#39b98a", "#8a5cf0", "#ff9a3c"]; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.fillStyle = C[(i * 2 + j * 3 + ((i * j) % 2)) % 6]; x.fillRect(i * 86, j * 86, 86, 86); x.fillStyle = "rgba(255,255,255,.55)"; if ((i + j) % 2) { x.beginPath(); x.arc(i * 86 + 43, j * 86 + 43, 13, 0, 7); x.fill(); } else for (let q = 0; q < 3; q++) x.fillRect(i * 86 + 12, j * 86 + 16 + q * 24, 62, 7); x.setLineDash([9, 6]); x.strokeStyle = "rgba(255,255,255,.8)"; x.lineWidth = 3; x.strokeRect(i * 86 + 5, j * 86 + 5, 76, 76); } const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; return q; })()); })();
const matG = rbox(1.5, 0.34, 2.1, 0.12), pilG = rbox(0.95, 0.2, 0.5, 0.1);
export const BEDTOP = 0.72;
/** head end at -z. dent = where somebody has landed */
export const Bed: React.FC<{ at: V3; rot?: V3; dent?: number }> = ({ at, rot = [0, 0, 0], dent = 0 }) => {
  const g = useMemo(() => new THREE.PlaneGeometry(1.72, 1.72, 34, 34), []), q = useMemo(() => new THREE.MeshStandardMaterial({ map: quiltT(), roughness: 0.95, side: THREE.DoubleSide }), []);
  const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const u = (i % 35) / 34 - 0.5, v = Math.floor(i / 35) / 34 - 0.5, x = u * 1.8, z = v * 1.75, ed = Math.max(0, Math.abs(x) - 0.74) + Math.max(0, z - 0.72); p.setXYZ(i, Math.sign(x) * Math.min(Math.abs(x), 0.79), 0.2 - ed * 1.3 + 0.025 * Math.sin(x * 11 + z * 6) - dent * 0.26 * Math.exp(-(x * x + (z + 0.2) ** 2) * 3.4), z); } p.needsUpdate = true; g.computeVertexNormals();
  return <group position={at} rotation={rot}><mesh geometry={BOX} material={wood} position={[0, 0.3, 0]} scale={[1.6, 0.16, 2.2]} castShadow />{[-1, 1].map((s) => <group key={s}><mesh geometry={rbox(1.75, s < 0 ? 0.95 : 0.6, 0.1, 0.05)} material={wood} position={[0, s < 0 ? 0.62 : 0.42, s * 1.12]} castShadow />{[-1, 1].map((q2) => <group key={q2}><mesh geometry={CYL} material={wood} position={[q2 * 0.84, 0.4, s * 1.12]} scale={[0.06, 0.8, 0.06]} castShadow /><mesh geometry={BALL} material={finM} position={[q2 * 0.84, s < 0 ? 1.16 : 0.84, s * 1.12]} scale={0.085} /></group>)}</group>)}<mesh geometry={matG} material={sheet} position={[0, 0.53 - 0.05 * dent, 0]} castShadow receiveShadow /><mesh geometry={pilG} material={sheet} position={[0, 0.78, -0.75]} rotation={[0.25, 0.08, 0]} castShadow /><mesh geometry={g} material={q} position={[0, 0.55, 0.2]} castShadow receiveShadow /></group>;
};
export const lerpF = lerp;
