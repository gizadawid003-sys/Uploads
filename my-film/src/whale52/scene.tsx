import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { CameraRig, Cam, Exposure, Sun } from "../core/rig";
import type { PipPose } from "../hop/Pip";
import { V3, bump, cam as kcam, clamp01, easeOut, hash, lerp, lerpV, smooth, win } from "../kit";
import { Actor } from "../kit/actor";
import { Glow, Rain } from "../kit/fx";
import { Look } from "../kit/look";
import { add3, dart, glide, handheld, hit, ring, spring01, talk } from "../kit/motion";
import { lineAt } from "../kit/v2";
import { Cheeks, Drawing, Fish, GRIP_L, GRIP_R, Headphones, Room89, Sailor, Tuba } from "./props";
import { AERIAL, ANSWER, BLAT, BREACH, CALM, DUR, FACE, GS, HI, LAST, LOW, NAVY, NIGHTS, NOTE, NOTHING, ODD, QUIET, REPLY, SHARP, SING, SORRY, TUBA, UP, VO } from "./timeline";
import { Bend, EYE, LW, Whale, WhaleP, carry, rest, spine } from "./whale";
import { Boat, CYAN, GlowSea, NIGHT, NightEnv, NightSky, Ring, SeaP, SkyP, Specks, swell } from "./world";

const L = (id: string) => lineAt(VO, id);
const far = (c: Cam): Cam => ({ ...c, near: 0.08, far: 3000 });
const mixC = (a: Cam, b: Cam, k: number): Cam => ({ ...a, pos: lerpV(a.pos, b.pos, k), look: lerpV(a.look, b.look, k), fov: lerp(a.fov, b.fov, k) });
type P = Partial<PipPose>;

/* ---------- Pip in his boat ---------- */
type Tub = { down?: number; blow?: number; lit?: number; keys?: number } | null;
const Rower: React.FC<{ t: number; at?: V3; spin?: number; tilt?: V3; pip: { spin: number; pose: P; at?: V3; blinks?: boolean }; tuba?: Tub; phones?: boolean; puff?: number; lamp?: number; light?: number; children?: React.ReactNode; amp?: number; flip?: boolean }> = ({ flip, t, at = [0, 0, 0], spin = 0, tilt = [0, 0, 0], pip, tuba, phones, puff = 0, lamp = 1, light, children, amp = 0.09 }) => {
  const y = swell(at[0], at[2], t, amp);
  return (
    <group position={[at[0], at[1] + y, at[2]]} rotation={[tilt[0] + 0.03 * Math.sin(t * 1.3), spin, tilt[2] + 0.035 * Math.sin(t * 1.05 + 1)]}>
      <Boat t={t} lamp={lamp} light={light} flip={flip} />
      {tuba && <mesh position={[0, 0.04, 0]} castShadow receiveShadow><boxGeometry args={[0.62, 0.28, 0.5]} /><meshStandardMaterial color="#a8743f" roughness={0.7} /></mesh>}
      <Actor t={t} a={{ who: "pip", at: add3([0, tuba ? 0.2 : -0.06, 0], pip.at ?? [0, 0, 0]), spin: pip.spin, blinks: pip.blinks, pose: pip.pose, face: <>{phones && <Headphones t={t} hum={1} />}{tuba && <Tuba t={t} {...tuba} />}<Cheeks k={puff} /></> }} />
      {children}
    </group>
  );
};
const PLAY: P = { handL: GRIP_L, handR: GRIP_R };
const Moonlit: React.FC<{ s: SkyP; at?: V3; size?: number; rim?: number; fill?: number; k?: number }> = ({ s, at = [0, 0.5, 0], size = 4, rim = 2.4, fill = 0.5, k = 1.5 }) => (
  <>
    <hemisphereLight args={["#6f9cff", "#0f5a66", fill]} />
    <Sun target={at} dir={[-0.55, 0.75, 1.0]} size={size} dist={20} color="#ffe2c2" intensity={k} />
    <directionalLight position={[s.moon[0] * 20, s.moon[1] * 20 + 6, s.moon[2] * 20]} color="#a9c8ff" intensity={rim} />
  </>
);
const Ocean: React.FC<{ s: SkyP; sea: Omit<SeaP, "s">; children?: React.ReactNode; warm?: number; cool?: number; env?: number }> = ({ s, sea, children, warm, cool, env }) => (<><NightSky t={sea.t} s={s} /><NightEnv warm={warm} cool={cool} k={env} /><GlowSea s={s} {...sea} />{children}</>);

/** put the whale where its eye must be: n = way the +x eye looks, d = towards its back */
const seat = (n: V3, d: V3, eye: V3, k: number, b: Bend) => {
  const x = new THREE.Vector3(...n).normalize(), y = new THREE.Vector3(...d); y.sub(x.clone().multiplyScalar(x.dot(y))).normalize(); const z = x.clone().cross(y);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  const e = carry(spine(b), EYE).multiplyScalar(k).applyQuaternion(q);
  return { position: [eye[0] - e.x, eye[1] - e.y, eye[2] - e.z] as V3, quaternion: q, scale: k };
};
const Seated: React.FC<{ n: V3; d: V3; eye: V3; k?: number; w: WhaleP }> = ({ n, d, eye, k = 1, w }) => { const s = seat(n, d, eye, k, w.bend ?? {}); return <group position={s.position} quaternion={s.quaternion} scale={s.scale}><Whale {...w} /></group>; };

/* ---------- glowing water in the air ---------- */
type Dr = { p: V3; v: V3; t0: number; s: number; w: number };
const dropG = new THREE.IcosahedronGeometry(1, 1);
const Drops: React.FC<{ t: number; list: Dr[]; g?: number; life?: number; floor?: number; k?: number }> = ({ t, list, g = 5, life = 2.2, floor = -0.1, k = 1 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), a0 = new THREE.Color(CYAN), a1 = new THREE.Color("#dffcff");
    list.forEach((d, i) => {
      const a = t - d.t0, y = d.p[1] + d.v[1] * a - 0.5 * g * a * a;
      if (a < 0 || a > life || y < floor) { o.scale.setScalar(0); o.position.set(0, -1e4, 0); }
      else {
        const dr = 1 / (1 + 0.25 * a); o.position.set(d.p[0] + d.v[0] * a * dr, y, d.p[2] + d.v[2] * a * dr); dir.set(d.v[0] * dr, d.v[1] - g * a, d.v[2] * dr); const sp = dir.length(); o.quaternion.setFromUnitVectors(up, dir.normalize());
        const s = d.s * Math.min(1, a * 10) * (1 - 0.55 * (a / life)); o.scale.set(s, s * (1 + Math.min(4.5, sp * 0.3)), s);
      }
      o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); ref.current!.setColorAt(i, c.copy(a0).lerp(a1, d.w).multiplyScalar((0.9 + 1.1 * d.w) * k));
    });
    ref.current!.instanceMatrix.needsUpdate = true; ref.current!.instanceColor!.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[dropG, undefined, list.length]} frustumCulled={false}><meshBasicMaterial /></instancedMesh>;
};
const crownD = (n: number, c: V3, r: number, up: number, out: number, size: number, t0: number, spread: number, seed = 0): Dr[] => Array.from({ length: n }).map((_, i) => {
  const a = hash(i * 1.7 + seed) * 6.283, q = 0.25 + 0.75 * hash(i * 3.1 + seed), rr = r * (0.85 + 0.3 * hash(i * 7.3 + seed));
  return { p: [c[0] + Math.cos(a) * rr, c[1], c[2] + Math.sin(a) * rr], v: [Math.cos(a) * out * q, up * (0.3 + 0.7 * hash(i * 11.9 + seed) ** 0.7), Math.sin(a) * out * q], t0: t0 + spread * hash(i * 13.7 + seed), s: size * (0.3 + 1.1 * hash(i * 17.1 + seed) ** 3), w: hash(i * 23.3 + seed) ** 2 };
});

/* ---------- 1. the eye under the boat ---------- */
const Hook: React.FC<{ t: number }> = ({ t }) => {
  const s: SkyP = { ...NIGHT, aur: 0.55 };
  const open = clamp01(0.5 + 0.6 * spring01(t + 0.03, 1.4, 0.7)) * (1 - 0.9 * bump(t, 1.12, 1.34, 0.08, 0.12));
  const jump = hit(t - 0.32, 0.5);
  const wv = (t - SING) / 1.5;
  const bend: Bend = { arch: 0.12, side: -0.25, beat: 0.35, phase: t * 1.4 };
  return (
    <Ocean s={s} env={0.55} sea={{ t, s: s, boat: { at: [0, 0, 0], spin: 0 }, clear: 1, clearR: 26, deep: "#043a5e", shallow: "#1289a5", pool: { c: [0.1, 1.5], r: 3.2, k: 0.05 }, lit: 0.26 * win(t, 1.1, 1.8), litR: 40, rings: [{ c: [0.1, 1.5], r: 0.4 + t * 1.9, a: 0.35 * (1 - win(t, 0.6, 1.8)), w: 0.35 }] } as Omit<SeaP, "s">}>
      <Moonlit s={s} rim={2.6} fill={0.6} k={1.9} />
      <Rower t={t} phones pip={{ at: [0.02, 0.13, 0.36], spin: 0.04, blinks: false, pose: { pitch: 0.42 - 0.2 * jump + 0.02 * Math.sin(t * 5), handL: [-0.47, -0.42, 0.42, 1], handR: [0.47, -0.42, 0.42, 1], fear: smooth(win(t, -0.2, 0.25)), mouth: 0.55 + 0.4 * jump, lookX: 0.1 + 0.15 * Math.sin(t * 9) * hit(t - 0.5, 0.6), lookY: -1, squash: 1 + 0.09 * jump - 0.02 * Math.sin(t * 13) * (1 - win(t, 0.8, 1.4)), flutter: 0.5 + jump, phase: t * 30 } }} light={6} />
      <Seated n={[0.02, 0.86, 0.52]} d={[-0.42, 0, -0.9]} eye={[0.08, -0.78, 1.36]} k={1.42} w={{ t, bend, open, look: [0.05 + 0.1 * Math.sin(t * 2), lerp(0.1, 0.62, smooth(win(t, 0.28, 0.42)))], pupil: lerp(1.25, 0.86, smooth(win(t, 0.1, 0.5))), shine: 0.75, glow: 0.45 + 0.4 * win(t, 0.3, 1), wave: t > SING ? wv : -1, murk: 0.1, edge: 0.5 * win(t, 0.9, 1.7), deep: "#04395c", fin: [-0.2, -0.3] }} />
      <pointLight position={[0.1, 0.25, 1.75]} color={CYAN} intensity={3.4 * open} distance={5} decay={1.6} />
      <Specks t={t} c={[0, 0.7, 1]} box={[5, 1.8, 5]} n={70} size={0.012} k={1.7} />
    </Ocean>
  );
};
const hookCam = (t: number): Cam => {
  const a = far(kcam([0.05, 3.55, 5.0], [0.05, 0.02, 0.92], 32)), b = far(kcam([0.05, 3.4, 4.6], [0.05, -0.02, 0.94], 32)), c = far(kcam([1.4, 15.5, 9.5], [0.9, 0, -1.6], 44));
  return mixC(mixC(a, b, win(t, 0, 1.2)), c, smooth(win(t, 1.18, LOW + 0.45)) ** 1.15);
};

/* ---------- 2. down here, up here ---------- */
const abyss = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: `varying vec3 vP; void main(){ vP=normalize(position); vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0); gl_Position=p.xyww; }`,
  fragmentShader: `varying vec3 vP; uniform float t; void main(){ vec3 d=normalize(vP); float y=d.y*1.9+0.5; vec3 c=mix(vec3(0.004,0.022,0.075),vec3(0.012,0.15,0.30),smoothstep(-0.25,0.65,y)); c=mix(c,vec3(0.06,0.46,0.58),smoothstep(0.6,1.35,y));
    float a=d.x/(1.6-d.y)*9.0; float r=0.5+0.5*sin(a*3.1+t*0.35+2.0*sin(a*1.3-t*0.2)); r*=0.5+0.5*sin(a*7.3-t*0.5); c+=vec3(0.10,0.50,0.55)*pow(clamp(r,0.0,1.0),2.5)*smoothstep(0.05,1.2,y)*0.75; gl_FragColor=vec4(c,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });
const Abyss: React.FC<{ t: number }> = ({ t }) => { const m = useMemo(abyss, []); useLayoutEffect(() => { m.uniforms.t.value = t; }); return <mesh material={m} renderOrder={-20} frustumCulled={false}><sphereGeometry args={[100, 48, 24]} /></mesh>; };
/** a sound you can see: a glowing cord carrying a wave from x0 to x1, drawn up to `k` */
const Cord: React.FC<{ y: number; z: number; x0: number; x1: number; amp: number; len: number; sp: number; r: number; color: string; k: number; t: number; glow?: number; tilt?: number }> = ({ y, z, x0, x1, amp, len, sp, r, color, k, t, glow = 2, tilt = 0 }) => {
  const N = 260, M = 8;
  const g = useMemo(() => { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(new Float32Array((N + 1) * (M + 1) * 3), 3)); const ix: number[] = []; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j; ix.push(a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1); } q.setIndex(ix); return q; }, []);
  useLayoutEffect(() => {
    const p = g.attributes.position as THREE.BufferAttribute; let n = 0;
    for (let i = 0; i <= N; i++) { const u = (i / N) * clamp01(k), x = lerp(x0, x1, u), env = Math.sin(Math.PI * clamp01(u * 1.0)) ** 0.35 * (0.75 + 0.25 * Math.sin(x * 1.7 - t * 2)), Y = y + tilt * (x - x0) + amp * env * Math.sin((x / len) * 6.283 - t * sp), w = r * (0.5 + 0.5 * Math.sin(Math.PI * clamp01(u)) ** 0.4) * (k <= 0 ? 0 : 1);
      for (let j = 0; j <= M; j++) { const a = (j / M) * 6.283; p.setXYZ(n++, x, Y + Math.sin(a) * w, z + Math.cos(a) * w); } }
    p.needsUpdate = true;
  });
  const c = useMemo(() => new THREE.Color(), []); c.set(color).multiplyScalar(glow);
  return <mesh geometry={g} frustumCulled={false}><meshBasicMaterial color={c} side={THREE.DoubleSide} /></mesh>;
};
const Bubbles: React.FC<{ t: number; from: V3; n?: number }> = ({ t, from, n = 16 }) => <>{Array.from({ length: n }).map((_, i) => { const u = (t * (0.5 + 0.3 * hash(i)) + hash(i * 3)) % 1, s = (0.018 + 0.035 * hash(i * 7)) * Math.min(1, u * 6); return <mesh key={i} position={[from[0] + 0.12 * Math.sin(u * 9 + i) + 0.2 * (hash(i * 5) - 0.5), from[1] + u * 2.6, from[2] + 0.15 * (hash(i * 9) - 0.5)]} scale={s}><sphereGeometry args={[1, 16, 12]} /><meshPhysicalMaterial color="#d8fbff" roughness={0.03} clearcoat={1} transparent opacity={0.4} depthWrite={false} emissive="#3ad0d8" emissiveIntensity={0.3} /></mesh>; })}</>;
const Deep: React.FC<{ t: number }> = ({ t }) => {
  const a = t - LOW, u = smooth(win(t, UP - 0.06, UP + 0.14)), push = 0.09 * Math.sin(a * 6.4) * (1 - u) * smooth(win(a, 0.1, 0.4));
  const kick = 0.24 * Math.sin(t * 7);
  return (
    <>
      <Abyss t={t} /><NightEnv k={0.5} warm={0.5} cool={0.4} />
      <hemisphereLight args={["#8fe6ff", "#143a78", 1.5]} /><Sun target={[0, 0, 0]} dir={[-0.4, 1, 0.9]} size={3} dist={14} color="#dffaff" intensity={2.3} />
      <pointLight position={[0, -1.1, 0.9]} color="#3f7dff" intensity={7 * (1 - 0.75 * u)} distance={5} decay={1.5} /><pointLight position={[0.3, 1.5, 0.9]} color={CYAN} intensity={8 * u} distance={5} decay={1.5} />
      <group position={[0, 0.06 * Math.sin(a * 2.2) + push - 0.08, 0]} rotation={[0, 0, 0.06 * Math.sin(a * 1.7) + 0.5 * push]}>
        <Actor t={t} a={{ who: "pip", at: [0, -0.78, 0], spin: 0.1 + 0.16 * u, scale: 1.02, blinks: false, face: <Headphones t={t} hum={1} />, pose: { pitch: lerp(0.2, -0.34, u) + kick * 0.04, spread: 0.9, flail: 0, armsUp: 0.12 + 0.12 * Math.sin(t * 4), phase: t * 14, tuck: 0.4 + 0.25 * Math.sin(t * 5), mouth: lerp(0.1, 0.75, spring01(t - UP, 2.6, 0.5)), lookX: lerp(-0.25, 0.35, u), lookY: lerp(-1, 1, u), blink: bump(t, UP - 0.12, UP + 0.02, 0.05, 0.06), flutter: 0.6, squash: 1 + 0.05 * Math.sin(a * 6.4) * (1 - u) + 0.06 * ring(t - UP, 3, 5) } }} />
      </group>
      <Bubbles t={t} from={[0.12, 0.1, 0.45]} />
      <Cord t={t} y={-1.02} z={0.55} x0={-2.8} x1={2.8} amp={0.33} len={2.7} sp={4.2} r={0.075} color="#2f6bff" glow={2.6 - 1.4 * u} k={win(a, -0.12, 0.38) * 1} />
      <Cord t={t} y={1.36} z={-0.35} x0={-2.6} x1={2.6} amp={0.2} len={0.36} sp={16} r={0.034} color={CYAN} glow={2.4} k={easeOut(win(t, UP - 0.02, UP + 0.42))} tilt={0.02} />
      {/* the choir below */}
      {[[-1.5, -1.95, -2.6, 0.13, 0], [1.15, -2.3, -3.4, 0.15, 2], [0.1, -2.95, -4.6, 0.17, 4]].map(([x, y, z, k, p], i) => <group key={i} position={[x + a * 0.16, y, z]} rotation={[0, Math.PI / 2 - 0.12, 0]} scale={k}><Whale t={t + p} open={1} glow={0.0} edge={0.55} tint="#3f7dff" shine={0.2} bend={{ beat: 0.5, phase: t * 2.2 + p }} fin={[-0.3 + 0.12 * Math.sin(t * 2 + p), -0.3]} murk={0} deep="#0a2f6e" /></group>)}
      {/* and the one up there on its own */}
      <group position={[lerp(-0.5, 0.45, win(t, UP - 0.1, NAVY)), 2.16, -2.2]} rotation={[-0.06, Math.PI / 2 - 0.1, 0.12]} scale={0.128 * lerp(0.7, 1, u)}><Whale t={t} open={1} glow={0.4 + 1.5 * u} edge={0.4 * u} wave={((t - UP) * 1.5) % 1.25} shine={0.5} bend={{ arch: -0.25, beat: 0.45, phase: t * 3 }} fin={[-0.2, -0.2]} murk={0} /></group>
      <Specks t={t} c={[0, 0, 0]} box={[5, 6, 4]} n={150} size={0.011} k={1.3} color="#8ff5ff" rise={0.18} />
    </>
  );
};

/* ---------- 3. 1989 ---------- */
const Navy: React.FC<{ t: number }> = ({ t }) => {
  const odd = t > ODD ? t - ODD + 0.05 : 0, sh = t - SHARP;
  const up = smooth(win(t, FACE - 0.05, FACE + 0.02)) * spring01(t - FACE + 0.02, 2.5, 0.55) * (1 - smooth(win(t, SHARP - 0.1, SHARP + 0.14)));
  const see = smooth(win(t, ODD + 0.05, ODD + 0.2)) * (1 - smooth(win(t, FACE - 0.3, FACE - 0.12)));
  const idea = spring01(t - GS + 0.1, 2.8, 0.45);
  const sk = 0.05 * Math.sin(t * 60) * hit(t - ODD, 0.35);
  const [dx, dy] = dart(t, 3, 0.5);
  return (
    <>
      <color attach="background" args={["#0d1a18"]} /><NightEnv k={0.42} cool={0.7} />
      <hemisphereLight args={["#cfe8d8", "#5a3a22", 0.55]} /><Sun target={[0, 0.7, 0.4]} dir={[-0.7, 1.05, 1.2]} size={3.4} dist={12} color="#ffd9a2" intensity={2.1} />
      <Room89 t={t} odd={odd} />
      <Actor t={t} a={{ who: "pip", at: [0, 0.14 + 0.36 * up + 0.07 * hit(t - ODD - 0.05, 0.4) + 0.1 * Math.max(0, idea - 0.0) * hit(t - GS, 0.45), -0.02], spin: 0.03 * Math.sin(t * 2) + 0.12 * (1 - see) * dx * 0.4, scale: 1.12, blinks: true, face: <><Headphones t={t} hum={odd > 0 ? 2.5 : 0.6} /><Sailor /><Drawing t={t} up={up} /></>,
        pose: { pitch: 0.2 * see + sk * 0.3 - 0.06 * up, lookX: up > 0.3 ? 0.25 * Math.sin(t * 4) : lerp(dx * 0.6, 0.55, see) * (1 - idea), lookY: lerp(lerp(-0.5 + dy * 0.3, -1, see), 0.1, Math.max(up, idea)), mouth: Math.max(0.2, 0.75 * see, 0.12 + 0.5 * up, 0.95 * idea), fear: 0.45 * see * (1 - up), squash: 1 + 0.06 * ring(t - ODD, 5, 6) + 0.09 * ring(t - GS, 3.4, 5),
          handL: up > 0.02 ? [-0.5, lerp(-1.4, -0.42, up), 0.72, 1] : [-0.42, -0.56, 0.62, 0.9], handR: idea > 0.02 && sh > 0.2 ? [lerp(0.42, 0.62, idea), lerp(-0.5, 0.5, idea), lerp(0.6, 0.34, idea), 1] : up > 0.02 ? [0.5, lerp(-1.4, -0.42, up), 0.72, 1] : [0.42, -0.56, 0.62, 0.9], tilt: 0.1 * up * Math.sin(t * 3) } }} />
      <Specks t={t} c={[0, 1.6, 0.6]} box={[4, 3, 2]} n={50} size={0.007} k={0.9} color="#ffd9a0" rise={0.05} />
    </>
  );
};
const navyCam = (t: number): Cam => {
  const a = kcam([0.35, 2.35, 4.7], [0.0, 0.98, 0.35], 36), b = kcam([0.18, 2.15, 4.15], [0.02, 0.98, 0.35], 36), c = kcam([-0.08, 1.75, 4.35], [0, 1.27, 0.3], 36), d = kcam([-0.02, 1.62, 3.8], [0, 1.1, 0.3], 36);
  return mixC(mixC(a, b, glide(t, NAVY, FACE)), mixC(c, d, win(t, FACE, TUBA)), smooth(win(t, FACE - 0.12, FACE + 0.35)));
};

/* ---------- 4. the tuba ---------- */
const FISH = BLAT + 0.12;
const TubaShot: React.FC<{ t: number }> = ({ t }) => {
  const s: SkyP = { ...NIGHT, aur: 0.5, moon: [-0.42, 0.42, -0.8] };
  const inh = smooth(win(t, BLAT - 0.42, BLAT - 0.06)) * (1 - smooth(win(t, BLAT - 0.02, BLAT + 0.05))), bl = bump(t, BLAT, BLAT + 0.72, 0.03, 0.12), after = smooth(win(t, BLAT + 0.8, BLAT + 0.95)), rec = 1.05 * easeOut(win(t, BLAT, BLAT + 0.75)) - 0.12 * smooth(win(t, BLAT + 0.8, NIGHTS));
  const sway = 0.14 * Math.sin((t - TUBA) * 3.1), f = t - FISH, fy = 2.0 + 2.9 * f - 3.4 * f * f;
  const splash = FISH + 1.36;
  const drops = useMemo(() => [...crownD(46, [0.72, 0, 2.35], 0.1, 2.6, 0.9, 0.034, splash, 0.05, 3), ...crownD(70, [0, 0.05, 0], 0.75, 1.7, 1.6, 0.035, BLAT + 0.02, 0.25, 8)], [splash]);
  return (
    <Ocean s={s} env={0.95} sea={{ t, boat: { at: [0, 0, -rec], spin: 0 }, pool: { c: [0, -rec], r: 2.4, k: 0.12 + 0.35 * bl }, rings: [0, 1, 2, 3].map((i): Ring => { const a = t - BLAT - i * 0.15; return { c: [0, 0], r: 0.7 + a * 4.2, a: a > 0 ? 0.75 * Math.exp(-a * 1.8) : 0, w: 0.3 + a * 0.3 }; }).concat({ c: [0.72, 2.35], r: 0.1 + (t - splash) * 1.8, a: t > splash ? 0.8 * Math.exp(-(t - splash) * 2.4) : 0, w: 0.16 }) }}>
      <Moonlit s={s} rim={3} fill={0.62} k={2.2} />
      <Rower t={t} at={[0, -0.1, -rec]} tilt={[-0.16 * bl - 0.1 * ring(t - BLAT - 0.7, 1.6, 3), 0, sway * 0.35]} tuba={{ down: after, blow: bl, lit: 0.25 * bl, keys: bl }} puff={Math.max(inh, bl * (0.8 + 0.2 * Math.sin(t * 50)))} light={5}
        pip={{ spin: sway * 0.5 * (1 - bl), blinks: false, pose: { ...PLAY, squash: 1 + 0.12 * inh - 0.09 * bl + 0.02 * Math.sin(t * 66) * bl, tilt: sway * 0.3, fear: 0.75 * smooth(win(t, BLAT + 0.2, BLAT + 0.4)) * (1 - 0.7 * smooth(win(t, SORRY + 0.1, SORRY + 0.3))), mouth: Math.max(0.25, talk(t, L("sorry"))), blink: Math.max(0.35 * inh, bump(t, BLAT - 0.02, BLAT + 0.2, 0.04, 0.1), bump(t, SORRY - 0.32, SORRY - 0.18, 0.04, 0.05)), lookX: after * (t < SORRY - 0.22 ? 0.95 : t < SORRY - 0.02 ? -0.95 : 0.1), lookY: lerp(0.15, 0.05, after), flutter: 0.4 + 2 * bl, phase: t * 34 } }} />
      {f > 0 && t < splash + 0.05 && <group position={[0.02 + 0.52 * f, fy, 0.2 - rec * 0.6 + 1.75 * f]} rotation={[0.3, -0.7, 0.9 - 1.9 * f]}><Fish t={t} /></group>}
      <Drops t={t} list={drops} life={1.1} g={6} />
      <Specks t={t} c={[0, 1.1, 0.5]} box={[6, 3, 4]} n={60} size={0.012} k={1.6} />
    </Ocean>
  );
};
const tubaCam = (t: number): Cam => { const k = 1 - Math.exp(-3.4 * Math.max(0, t - TUBA)); const a = kcam([0.1, 1.95, 2.55], [0.02, 1.88, 0], 40), b = kcam([0.12, 1.85, 5.6], [0.02, 1.22, 0], 40), c = kcam([0.08, 1.7, 4.5], [0.02, 1.12, -0.6], 40); return far(mixC(mixC(a, b, k), c, smooth(win(t, BLAT + 0.65, NIGHTS)))); };

/* ---------- 5. night after night ---------- */
export const NN = [2, 9, 23, 41]; // the counter
export const nightAt = (t: number) => (t < NOTHING ? Math.min(NN.length - 2, Math.floor(((t - NIGHTS) / (NOTHING - NIGHTS)) * (NN.length - 1))) : NN.length - 1);
const SKIES: SkyP[] = [
  { ...NIGHT, aur: 0.25, moon: [-0.55, 0.5, -0.7] },
  { zenith: "#101a33", horizon: "#33506b", aur: 0, star: 0, moon: [0, -1, 0], moonK: 0 },
  { zenith: "#26365c", horizon: "#7f9cc0", aur: 0, star: 0.15, moon: [0.45, 0.5, -0.8], moonK: 0.8 },
  { zenith: "#070d28", horizon: "#15304e", aur: 0, star: 0.7, moon: [0.62, 0.22, -0.75], moonK: 0.8 },
];
const Snow: React.FC<{ t: number }> = ({ t }) => <Specks t={-t * 4} c={[0, 1.6, 1]} box={[5, 5, 5]} n={260} size={0.026} k={1.0} color="#ffffff" rise={0.35} />;
const Nights: React.FC<{ t: number }> = ({ t }) => {
  const i = nightAt(t), s = SKIES[i], quit = i === 3, a = t - NOTHING, st = NIGHTS + (i * (NOTHING - NIGHTS)) / (NN.length - 1), b = quit ? 0 : 1;
  const down = quit ? smooth(win(a, 0.0, 0.35)) : 0, sag = quit ? smooth(win(a, 0.05, 0.6)) : 0;
  return (
    <Ocean s={s} env={i === 2 ? 0.8 : 0.6} warm={quit ? 0.5 : 1} sea={{ t: t + i * 9, amp: i === 1 ? 0.2 : 0.08, boat: { at: [0, 0, 0], spin: 0 }, deep: i === 2 ? "#143a58" : "#04203f", haze: i === 2 ? 0.03 : 0.006, rings: b ? [{ r: 0.7 + (t - st) * 5, a: 0.4 * (1 - win(t, st + 0.15, st + 0.45)), w: 0.35 }] : [] }}>
      <Moonlit s={{ ...s, moon: s.moon[1] < 0 ? NIGHT.moon : s.moon }} rim={quit ? 1.6 : 2} fill={i === 2 ? 1 : 0.55} k={quit ? 1.25 : 1.7} />
      <Rower t={t + i * 3} at={[0, -0.1, 0]} amp={i === 1 ? 0.2 : 0.08} tilt={[0, 0, i === 1 ? 0.1 * Math.sin(t * 9) : 0]} tuba={{ down, blow: b * 0.7, keys: b }} puff={b * (0.75 + 0.2 * Math.sin(t * 30))} lamp={quit ? 0.42 + 0.2 * Math.sin(t * 13) * Math.sin(t * 5) : 1} light={quit ? 3.6 : 5}
        pip={{ at: [0, -0.02 * i - 0.05 * sag, 0], spin: [0.12, -0.2, 0.05, 0.16][i], blinks: false, pose: { ...PLAY, squash: 1 + 0.03 * Math.sin(t * 40) * b - 0.07 * sag, blink: quit ? lerp(0.15, 0.52, sag) + 0.45 * bump(t, NOTHING + 0.5, NOTHING + 0.7, 0.07, 0.08) : 0.3 + 0.1 * i, fear: quit ? 0.55 : 0.2 * i, mouth: quit ? 0 : 0.08, lookY: quit ? -0.75 * sag : 0, lookX: quit ? 0.2 : 0, tired: i * 0.3, pitch: 0.16 * sag, tilt: 0.12 * sag, flutter: i === 1 ? 2 : 0.2, phase: t * 40 } }}>
        {i === 2 && <><mesh position={[0, 1.36, 0.02]} scale={[0.17, 0.06, 0.15]}><sphereGeometry args={[1, 24, 14]} /><meshStandardMaterial color="#f7fbff" roughness={0.9} /></mesh>{[-0.5, -0.2, 0.25, 0.6, 0.85].map((x, j) => <mesh key={j} position={[x, 0.45 + 0.1 * x * x, 0.62 * (1 - Math.abs(x / 1.36) ** 2.5)]} scale={[0.17, 0.05, 0.06]}><sphereGeometry args={[1, 20, 12]} /><meshStandardMaterial color="#f7fbff" roughness={0.9} /></mesh>)}</>}
      </Rower>
      {i === 1 && <Rain t={t} center={[0, 2, 1]} n={420} L={7} H={6} speed={15} slant={0.2} len={0.5} opacity={0.5} />}
      {i === 2 && <Snow t={t} />}
    </Ocean>
  );
};

/* ---------- 6. one last note ---------- */
const DARK: SkyP = { zenith: "#081033", horizon: "#17395c", aur: 0.12, star: 1, moon: [0.62, 0.3, -0.75], moonK: 0.9 };
const Close: React.FC<{ t: number }> = ({ t }) => {
  const look = smooth(win(t, LAST + 0.15, LAST + 0.4)), br = smooth(win(t, NOTE - 0.62, NOTE - 0.1)), n = smooth(win(t, NOTE - 0.02, NOTE + 0.12));
  const down = 1 - smooth(win(t, LAST + 0.55, NOTE - 0.45));
  return (
    <Ocean s={DARK} env={0.8} sea={{ t, amp: 0.07, boat: { at: [0, 0, 0], spin: 0 }, rings: [0, 1].map((i): Ring => ({ r: 0.7 + Math.max(0, t - NOTE - i * 0.3) * 7, a: t > NOTE + i * 0.3 ? 0.9 : 0, w: 0.5 })), pool: { c: [0, 0], r: 2.2, k: 0.7 * n } }}>
      <Moonlit s={DARK} rim={2.8} fill={0.5} k={1.9} />
      <pointLight position={[0.2, 0.3, 1.5]} color={CYAN} intensity={3 * n} distance={5} decay={1.5} />
      <Rower t={t} at={[0, -0.1, 0]} amp={0.07} tuba={{ down, blow: 0.18 * n, lit: 0.9 * n }} puff={0.75 * n + 0.35 * br * (1 - n)} light={4.4} lamp={0.75}
        pip={{ spin: lerp(0.18, 0.03, br), blinks: false, pose: { ...PLAY, squash: 1 - 0.05 * (1 - br) + 0.11 * br * (1 - n) + 0.01 * Math.sin(t * 24) * n, blink: Math.max(lerp(0.42, 0.18, look), smooth(win(t, NOTE - 0.42, NOTE - 0.22)) * 1), fear: 0.55 * (1 - br), mouth: 0.05 + 0.35 * br * (1 - n), lookX: lerp(-0.1, 0.75, look), lookY: lerp(-0.7, -0.35, look), tired: 0.6, tilt: 0.09 * (1 - br), pitch: -0.13 * br, flutter: 0.3 } }} />
      <Specks t={t} c={[0, 1.0, 0.8]} box={[4, 2.6, 3]} n={60} size={0.011} k={1.6 + n} />
    </Ocean>
  );
};
const closeCam = (t: number): Cam => far(mixC(kcam([-0.42, 1.5, 4.0], [0.04, 1.08, 0], 38), kcam([-0.1, 1.5, 3.6], [0.03, 1.1, 0], 38), glide(t, LAST, AERIAL)));
const Aerial: React.FC<{ t: number }> = ({ t }) => {
  const S9: SkyP = { ...DARK, aur: 0.3, moonK: 0.5 };
  return (
    <Ocean s={S9} env={0.7} sea={{ t, amp: 0.1, haze: 0.0035, boat: { at: [0, 0, 0], spin: 0.5 }, rings: Array.from({ length: 7 }).map((_, i): Ring => { const a = t - (NOTE + 0.05 + i * 0.27); return { r: 0.6 + Math.max(0, a) * (11 + a * 9), a: a > 0 ? 0.95 * Math.exp(-a * 0.5) * (1 - smooth(win(t, QUIET - 0.45, QUIET + 0.1)) * 0.7) : 0, w: 0.5 + Math.max(0, a) * 0.75 }; }), pool: { c: [0, 0], r: 3.4, k: 0.8 * (1 - smooth(win(t, NOTE + 1.7, NOTE + 2.1))) } }}>
      <Moonlit s={S9} rim={2.6} fill={0.6} k={1.8} />
      <Rower t={t} at={[0, -0.1, 0]} spin={0.5} tuba={{ blow: 0.15, lit: 1 }} puff={0.7} light={12} pip={{ spin: -0.4, pose: { ...PLAY, blink: 1 } }} />
      <Glow at={[-0.6, 1.4, 0.6]} s={3.4} color="#ffb060" k={0.5} />
    </Ocean>
  );
};
const aerialCam = (t: number): Cam => { const k = win(t, AERIAL, QUIET); return far(mixC(kcam([1.2, 6.5, 10], [0, 0.3, 0], 46), kcam([2.5, 15.5, 31], [0, 0.0, -17], 46), k * (0.55 + 0.45 * k))); };

/* ---------- 7. nothing. then ---------- */
const Quiet: React.FC<{ t: number }> = ({ t }) => {
  const a = t - ANSWER, down = smooth(win(t, QUIET + 0.05, QUIET + 0.45)), lsn = smooth(win(t, QUIET + 0.4, QUIET + 0.7)), hear = smooth(win(a, 0.06, 0.2)), glow = smooth(win(a, 0.2, 1.3)), buzz = clamp01(a * 4) * (1 - 0.3 * win(a, 0.8, 1.3)), lk = smooth(win(a, 0.34, 0.46));
  const s: SkyP = { ...DARK, aur: 0.12 + 0.5 * glow };
  const drops = useMemo(() => Array.from({ length: 60 }).map((_, i): Dr => ({ p: [(hash(i * 3) - 0.5) * 3.2, 0.02, 0.9 + hash(i * 5) * 1.6], v: [0, 0.7 + 0.8 * hash(i * 9), 0], t0: ANSWER + 0.12 + 1.1 * hash(i * 7), s: 0.014 + 0.014 * hash(i), w: hash(i * 11) })), []);
  return (
    <Ocean s={{ ...s, moonK: 0.12 }} env={0.75} sea={{ t, amp: 0.05 + 0.05 * glow, boat: { at: [0, 0, 0], spin: 0 }, lit: a > 0 ? 0.9 * glow : 0, litR: 0.6 + 26 * smooth(win(a, 0.15, 1.35)) ** 1.5, litC: [0.4, 0.6], body: { c: [lerp(6, -1.5, win(a, 0.1, 1.3)), 0.6], rx: 7, rz: 2.2, a: 0.25, k: 0.9 * smooth(win(a, 0.25, 0.8)) }, rings: [{ r: 0.8 + Math.max(0, a) * 1.5, a: a > 0 ? 0.5 : 0, w: 0.2 }, { r: 0.4 + Math.max(0, a - 0.2) * 1.5, a: a > 0.2 ? 0.5 : 0, w: 0.2 }] }}>
      <Moonlit s={s} rim={2.6 - glow} fill={0.5 + 0.35 * glow} k={1.7 - 0.5 * glow} />
      <pointLight position={[0.2, 0.15, 1.5]} color={CYAN} intensity={13 * glow} distance={7} decay={1.4} /><pointLight position={[0, 0.3, -1.6]} color="#49ffb0" intensity={10 * glow} distance={7} decay={1.4} />
      <Rower t={t} at={[0, -0.1 + 0.05 * glow, 0]} amp={0.05} tilt={[0.012 * Math.sin(t * 57) * buzz, 0, 0.014 * Math.sin(t * 49) * buzz]} tuba={{ down, blow: 0.35 * buzz, lit: 0.5 * buzz }} puff={0.5 * (1 - down)} light={4.4} lamp={0.75}
        pip={{ spin: 0.02 + 0.1 * lsn * (1 - hear), blinks: false, pose: { ...PLAY, blink: a < 0 ? Math.max(1 - smooth(win(t, QUIET, QUIET + 0.15)), bump(t, QUIET + 0.52, QUIET + 0.66, 0.05, 0.05), 0.42 * smooth(win(t, QUIET + 0.66, ANSWER))) : 0.42 * (1 - smooth(win(a, 0.02, 0.1))), fear: a < 0 ? 0.56 : lerp(0.56, 0.8, hear) * (1 - 0.5 * glow), mouth: a < 0 ? 0.0 : lerp(0.0, 0.85, smooth(win(a, 0.3, 0.6))), lookX: a < 0 ? lerp(0.0, -0.5, lsn) * (1 - smooth(win(t, ANSWER - 0.3, ANSWER - 0.2))) : 0.5 * Math.sin(a * 5) * (1 - lk) + 0.12, lookY: a < 0 ? lerp(0.1, -0.85, smooth(win(t, ANSWER - 0.34, ANSWER - 0.1))) : lerp(0.2, -1, lk), squash: 1 - 0.04 * lsn * (1 - hear) + 0.08 * ring(a - 0.02, 3, 4) + 0.008 * Math.sin(t * 80) * buzz, pitch: 0.18 * lk, flutter: 0.2 + 1.6 * buzz, phase: t * 44, tired: 0.6 * (1 - glow) } }} />
      <Drops t={t} list={drops} life={0.6} g={6} k={1.3} />
      <Specks t={t} c={[0, 1.0, 0.8]} box={[5, 2.6, 4]} n={110} size={0.014} k={1.2 + 2 * glow} rise={0.12 + 0.5 * glow} />
    </Ocean>
  );
};
const quietCam = (t: number): Cam => far(mixC(kcam([-2.1, 1.35, 3.65], [0.12, 1.1, 0.02], 38), kcam([-1.75, 2.75, 5.0], [0.05, 0.8, 0.25], 40), smooth(win(t, ANSWER + 0.1, BREACH + 0.35))));

/* ---------- 8. up it comes ---------- */
const WZ = -7.8, WX = 1.35;
const breach = (t: number) => {
  const a = t - BREACH; const up = 1 - Math.exp(-2.15 * Math.max(0, a + 0.12)), fall = smooth(win(a, 1.25, 2.9)) ** 1.25;
  const lean = 0.06 + 0.10 * a + 0.75 * fall, nose = -2.5 + 19.8 * up - 1.1 * a * a * 0.55;
  const f: V3 = [Math.sin(lean), Math.cos(lean), 0.13], n = [0.42 - 0.3 * a * 0.3, 0, 0.9] as V3;
  const F = new THREE.Vector3(...f).normalize(), N = new THREE.Vector3(...n), D = F.clone().cross(N).normalize(), X = D.clone().cross(F);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, D, F));
  const pos = new THREE.Vector3(WX, nose, WZ).sub(F.clone().multiplyScalar(LW / 2));
  return { q, pos, bend: { arch: lerp(0.28, -0.4, smooth(win(a, 0.2, 1.8))), beat: 0.4, phase: a * 2 } as Bend };
};
const breachDrops = (): Dr[] => {
  const out: Dr[] = [];
  for (let i = 0; i < 1100; i++) {
    const t0 = BREACH + 0.02 + 1.95 * hash(i * 1.3) ** 1.3, b = breach(t0), s = 0.03 + 0.55 * hash(i * 3.7), an = hash(i * 5.9) * 6.283, r = new THREE.Vector3(...rest(s, an)), o = r.clone().setZ(0).normalize().applyQuaternion(b.q), w = r.applyQuaternion(b.q).add(b.pos);
    if (w.y < 0.4) continue;
    const sp = 0.7 + 2.2 * hash(i * 7.7);
    out.push({ p: [w.x, w.y, w.z], v: [o.x * sp, o.y * sp + 2.6 * Math.exp(-(t0 - BREACH) * 1.7), o.z * sp], t0, s: 0.022 + 0.05 * hash(i * 9.1) ** 3, w: hash(i * 11.3) });
  }
  out.push(...crownD(1000, [WX, 0, WZ], 2.4, 11.5, 4.6, 0.075, BREACH - 0.02, 0.6, 5), ...crownD(520, [WX, 0, WZ], 2.8, 6, 7.5, 0.06, BREACH + 0.3, 0.9, 77));
  // a drizzle of light over the boat
  for (let i = 0; i < 130; i++) out.push({ p: [-0.8 + (hash(i * 3.3) - 0.5) * 6, 6 + 4 * hash(i * 5.1), (hash(i * 7.9) - 0.5) * 5], v: [0.2, -0.5, 0.3], t0: BREACH + 0.55 + 1.5 * hash(i * 2.1), s: 0.02 + 0.02 * hash(i), w: 0.6 * hash(i * 13) });
  return out;
};
const BRS: SkyP = { zenith: "#040822", horizon: "#0b2a4a", aur: 0.8, star: 1, moon: [-0.42, 0.42, -0.85], moonK: 0.9 };
/** soft clouds of glowing spray round the hole it came out of */
const Mist: React.FC<{ t: number }> = ({ t }) => (<>{Array.from({ length: 22 }).map((_, i) => {
  const a = t - BREACH - 0.7 * hash(i * 3.7), an = hash(i * 5.3) * 6.283, r = 2.0 + 1.1 * hash(i * 7.1), up = 5.5 * (0.4 + 0.8 * hash(i * 9.7)); if (a < 0) return null;
  return <Glow key={i} at={[WX + Math.cos(an) * (r + a * 1.7), 0.5 + up * a - 2.3 * a * a, WZ + 0.4 + Math.sin(an) * (r + a * 1.2)]} s={1.6 + 2.6 * a} color="#bff6ff" k={0.34 * Math.min(1, a * 6) * Math.exp(-a * 1.9)} />;
})}</>);
const Breach: React.FC<{ t: number }> = ({ t }) => {
  const a = t - BREACH, b = breach(t), drops = useMemo(breachDrops, []);
  const turn = smooth(win(a, -0.1, 0.25)), sm = smooth(win(a, 1.0, 1.4));
  // the boat rides the very swell the whale throws up (same formula as the sea)
  const fr = 4.6 + 2.2 * a, wave = 1.6 * Math.sin(Math.PI * clamp01(a / 1.6)) * Math.exp(-(((Math.hypot(-0.62 - WX, WZ) / fr - 0.85) * 3.2) ** 2));
  return (
    <Ocean s={BRS} env={0.9} cool={1.3} sea={{ t, amp: 0.13, boat: { at: [-0.62, 0, 0], spin: 0.2 }, lit: 0.75, litR: 90, litC: [WX, WZ], foam: { c: [WX, WZ], r: 4.6 + 2.2 * a, k: 1, h: 1.6 * Math.sin(Math.PI * clamp01(a / 1.6)) }, rings: [0, 1, 2].map((i): Ring => ({ c: [WX, WZ], r: 3 + Math.max(0, a - i * 0.32) * 11, a: a > i * 0.32 ? 1.3 * Math.exp(-(a - i * 0.32) * 0.7) : 0, w: 1.1 })) }}>
      <Moonlit s={BRS} at={[WX * 0.4, 5, WZ * 0.5]} size={16} rim={3.4} fill={0.75} k={1.5} />
      <pointLight position={[WX - 5, 1.5, WZ + 6.5]} color={CYAN} intensity={190} distance={34} decay={1.7} /><pointLight position={[WX + 7, 9, WZ - 5]} color="#5dff9f" intensity={190} distance={30} decay={1.7} />
      <group position={b.pos} quaternion={b.q}><Whale t={t} bend={b.bend} open={1} look={[0.2, -0.5]} glow={1.2} pulse={0.15} wave={((a + 0.1) * 0.9) % 1.5} shine={0.7} murk={0.5} deep="#0a6a80" fin={[-0.15 + 0.75 * smooth(win(a, 0.1, 1.3)), 0.2 + 0.6 * smooth(win(a, 0.1, 1.3))]} finSweep={0.35} /></group>
      <Drops t={t} list={drops} g={5.2} life={2.4} />
      <Glow at={[WX, 1.0, WZ + 2]} s={11} color={CYAN} k={0.3 * Math.exp(-a * 0.8)} /><Mist t={t} />
      <pointLight position={[0.7, 1.4, 1.3]} color={CYAN} intensity={5} distance={6} decay={1.4} />
      <Rower t={t} at={[-0.62, -0.05 + wave, 0]} spin={0.2} amp={0.13} tilt={[0.32 * wave, 0, -0.1 * wave + 0.12 * ring(a - 1.0, 0.9, 1.6)]} tuba={{ down: 1, lit: 0.3 }} light={6}
        pip={{ spin: lerp(0.1, 0.62, turn), blinks: false, pose: { ...PLAY, pitch: -0.42 * turn, tilt: 0.16 * turn, lookX: 0.8 * turn, lookY: 1, fear: 0.62 * (1 - sm), mouth: 1, squash: 1 + 0.09 * ring(a, 2.6, 3.5) + 0.03 * smooth(win(a, 0.1, 0.5)), flutter: 1.6, phase: t * 38 } }} />
    </Ocean>
  );
};
const breachCam = (t: number): Cam => { const a = t - BREACH; return far(mixC(kcam([-0.35, 0.8, 5.4], [0.1, 2.5, -5], 58), kcam([-0.7, 0.55, 8.4], [0.2, 4.9, -6], 63), 1 - Math.exp(-1.5 * Math.max(0, a)))); };

/* ---------- 9. hi ---------- */
const CS: SkyP = { zenith: "#0c1650", horizon: "#174a70", aur: 0.55, star: 1, moon: [0.55, 0.4, -0.75], moonK: 0.7 };
const Calm: React.FC<{ t: number }> = ({ t }) => {
  const a = t - CALM, sing = t - REPLY, near = smooth(win(t, REPLY + 0.35, REPLY + 1.0)), shut = smooth(win(t, DUR - 0.95, DUR - 0.5)), rise = 1 - Math.exp(-2.6 * Math.max(0, a + 0.25));
  const ey: V3 = [-0.48, 1.78 + 0.045 * Math.sin(t * 1.25) - 1.1 * (1 - rise), -0.72];
  const bend: Bend = { arch: 0.05, side: 0.12, beat: 0.2, phase: t };
  const drops = useMemo(() => Array.from({ length: 150 }).map((_, i): Dr => ({ p: [(hash(i * 3.3) - 0.5) * 6, 3.2 + 3 * hash(i * 5.1), (hash(i * 7.9) - 0.35) * 4], v: [0, -0.3, 0], t0: CALM - 0.9 + 1.7 * hash(i * 2.1), s: 0.014 + 0.016 * hash(i), w: 0.6 * hash(i * 13) })), []);
  const blinkW = bump(t, CALM + 0.78, CALM + 1.12, 0.14, 0.16);
  return (
    <Ocean s={CS} env={0.85} sea={{ t, amp: 0.05, boat: { at: [0.42, 0, 0.12], spin: 0.06 }, lit: 0.45 + 0.25 * bump(t, REPLY, REPLY + 1.6, 0.3, 0.8), litR: 60, rings: [0, 1, 2].map((i): Ring => ({ c: [-0.4, -0.6], r: 0.5 + Math.max(0, sing - i * 0.3) * 4, a: sing > i * 0.3 ? 0.8 * Math.exp(-(sing - i * 0.3) * 1.1) : 0, w: 0.3 })) }}>
      <Moonlit s={CS} at={[0, 1, 0]} size={5} rim={2.6} fill={0.85} k={2.0} />
      <pointLight position={[-0.6, 0.35, 1.3]} color={CYAN} intensity={4.5 + 4 * bump(t, REPLY, REPLY + 1.5, 0.3, 0.7)} distance={7} decay={1.4} />
      <Seated n={[0.05, 0.06, 1]} d={[0.1, 1, 0]} eye={ey} w={{ t, bend, open: (1 - 0.94 * blinkW) * (0.9 - 0.86 * shut + 0.46 * smooth(win(t, DUR - 0.42, DUR))), look: [lerp(0.55, 0.62, near), -0.25], pupil: 1.18, shine: 0.55, glow: 0.8, wave: sing > 0 ? (sing * 0.62) % 1.6 : -1, pulse: 0.25 * bump(t, REPLY, REPLY + 1.7, 0.4, 0.8), murk: 0.55, deep: "#0a5f78", fin: [-0.7, -0.5] }} />
      <Rower t={t} at={[0.42, -0.04, 0.12]} spin={0.06} amp={0.05} light={5.5} flip
        pip={{ at: [0.02 - 0.27 * near, 0.03 + 0.02 * Math.sin(t * 1.25) + 0.05 * near, -0.12 - 0.36 * near], spin: lerp(-0.95, -0.6, near), blinks: false, pose: { handL: [lerp(-0.62, -0.92, near), lerp(0.05, 0.27, near), lerp(0.4, 0.0, near), smooth(win(a, 0.15, 0.5))], tilt: 0.05 + 0.24 * near, pitch: -0.1 * (1 - near), lookX: lerp(-0.35, -0.7, near), lookY: lerp(0.65, 0.2, near), fear: 0.35 * (1 - smooth(win(a, 0.3, 0.8))), mouth: Math.max(talk(t, L("hi")) * 0.8, lerp(0.3, 0.55, near)), blink: Math.max(bump(t, HI - 0.4, HI - 0.24, 0.05, 0.06), smooth(win(t, REPLY + 0.95, REPLY + 1.25))), squash: 1 + 0.02 * Math.sin(t * 2.4) - 0.04 * near, flutter: 0.3, phase: t * 20 } }}>
        <group position={[1.02, 0.42, 0.06]} rotation={[-0.15, -0.5, -0.5]} scale={0.7}><Tuba t={t} /></group>
      </Rower>
      <Drops t={t} list={drops} g={1.1} life={3.2} />
      <Glow at={[-0.62, 1.0, -0.74]} s={1.5} color={CYAN} k={0.5 * near * (0.75 + 0.25 * Math.sin(t * 5))} />
      <Specks t={t} c={[0, 1.4, 0.4]} box={[5, 3.6, 3]} n={130} size={0.014} k={2} rise={0.2} />
    </Ocean>
  );
};
const calmCam = (t: number): Cam => far(mixC(mixC(kcam([0.1, 1.62, 6.1], [-0.08, 1.32, -0.5], 40), kcam([0.0, 1.62, 5.4], [-0.12, 1.32, -0.5], 40), glide(t, CALM, REPLY + 0.4)), kcam([-0.22, 1.66, 4.55], [-0.2, 1.36, -0.6], 40), smooth(win(t, REPLY, DUR + 0.5))));

/** a new angle every night, then alone in all that sea */
const nightCam = (t: number): Cam => {
  const i = nightAt(t), k = win(t, NIGHTS, LAST), a = t - NOTHING;
  if (i === 0) return far(kcam([-3.1 + 0.5 * k, 1.5, 4.5], [0.0, 1.2, 0], 40));
  if (i === 1) return far(kcam([2.9 - 0.7 * k, 1.05, 4.5], [0.05, 1.3, 0], 42));
  if (i === 2) return far(kcam([-0.35 + 0.6 * k, 2.35, 4.7 - 0.5 * k], [0.02, 1.2, 0], 40));
  return far(kcam([1.6 - 0.35 * a, 3.1, 13 + 0.9 * a], [0.1, 0.5, 0], 40));
};

/* ---------- cut ---------- */
type Shot = { c: Cam; sh?: V3; body: React.ReactNode; ex: number; look: React.ReactNode };
const shot = (t: number): Shot => {
  if (t < LOW) return { c: hookCam(t), sh: add3(handheld(t, 0.012, 0.2), [0, 0.02 * ring(t - 0.32, 7, 6), 0]), body: <Hook t={t} />, ex: 1.12, look: <Look key="plain" bloom={0.55} threshold={1} ao={0} /> };
  if (t < NAVY) return { c: kcam([lerp(-0.12, 0.12, win(t, LOW, NAVY)), lerp(-0.1, 0.2, smooth(win(t, UP - 0.1, UP + 0.5))), lerp(4.75, 4.45, glide(t, LOW, NAVY))], [0, lerp(-0.62, 0.3, smooth(win(t, UP - 0.1, UP + 0.45))), 0], 46), sh: handheld(t, 0.014), body: <Deep t={t} />, ex: 1.12, look: <Look key="plain" bloom={0.7} ao={0} /> };
  if (t < TUBA) return { c: navyCam(t), sh: add3(handheld(t, 0.009), [0, 0.02 * ring(t - ODD, 9, 7), 0]), body: <Navy t={t} />, ex: 1.05, look: <Look key="sharpnavy" bloom={0.5} ao={1.6} focus={[0, 0.9, 0.5]} range={1.6} blur={2.4} /> };
  if (t < NIGHTS) return { c: tubaCam(t), sh: add3(handheld(t, 0.012, 1.2 * bump(t, BLAT, BLAT + 0.7, 0.03, 0.2)), [0, 0, 0]), body: <TubaShot t={t} />, ex: 1.12, look: <Look key="plain" bloom={0.5} ao={0} /> };
  if (t < LAST) return { c: nightCam(t), sh: handheld(t, 0.01), body: <Nights t={t} />, ex: t > NOTHING ? 0.95 : 1.08, look: <Look key="plain" bloom={0.5} ao={0} /> };
  if (t < AERIAL) return { c: closeCam(t), sh: handheld(t, 0.008), body: <Close t={t} />, ex: 1.08, look: <Look key="sharpclose" bloom={0.6} ao={0} focus={[0, 0.9, 0.3]} range={1.7} blur={2.2} /> };
  if (t < QUIET) return { c: aerialCam(t), sh: handheld(t, 0.03), body: <Aerial t={t} />, ex: 1.15, look: <Look key="plain" bloom={0.75} threshold={0.8} ao={0} /> };
  if (t < BREACH) return { c: quietCam(t), sh: add3(handheld(t, 0.008), [0, 0.006 * Math.sin(t * 57) * win(t, ANSWER, ANSWER + 0.4), 0]), body: <Quiet t={t} />, ex: 1.08, look: <Look key="plain" bloom={0.65} threshold={0.95} ao={0} /> };
  if (t < CALM) return { c: breachCam(t), sh: add3(handheld(t, 0.03, 0.5), [0, 0.07 * ring(t - BREACH, 5, 3.2), 0]), body: <Breach t={t} />, ex: 1.12, look: <Look key="plain" bloom={0.7} threshold={0.95} ao={0} /> };
  return { c: calmCam(t), sh: handheld(t, 0.012), body: <Calm t={t} />, ex: 1.1, look: <Look key="plain" bloom={0.6} threshold={1} ao={0} /> };
};
export const WhaleScene: React.FC<{ t: number }> = ({ t }) => { const v = shot(t); return <><Exposure value={v.ex} /><CameraRig c={v.c} shake={v.sh} />{v.body}{v.look}</>; };
