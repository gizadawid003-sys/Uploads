/* The town, the lamp post, the wall he falls past, the clouds and the string. Metres; the lamp post stands at the origin. */
import { useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Sun } from "../core/rig";
import { V3, hash, lerp } from "../kit";
import { Air, Land } from "../kit/land";
import { BALL, BOX, CYL, rbox, std } from "../kit/room";

const N2 = `float h21(vec2 p){ p=fract(p*vec2(0.1031,0.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5; } return s; }`;

/* ---------------- light: one palette per time of day ---------------- */
export type Mood = "noon" | "dusk" | "high" | "gold" | "night";
const MOOD: Record<Mood, { sun: V3; key: V3; zen: string; hor: string; glow: string; col: string; kI: number; sky: string; gnd: string; hI: number; env: number; haze: string; rim: string; rI: number }> = {
  noon: { sun: [-0.6, 0.55, -0.55], key: [-0.62, 0.85, 0.75], zen: "#1a6fe0", hor: "#bfe0ff", glow: "#fff0c8", col: "#ffe6bd", kI: 3.3, sky: "#cfe4ff", gnd: "#c79a6a", hI: 0.75, env: 0.5, haze: "#cfe0ee", rim: "#ffd9a0", rI: 1.4 },
  dusk: { sun: [-0.62, 0.2, -0.72], key: [-0.85, 0.62, 0.7], zen: "#4a4fb0", hor: "#ffab6e", glow: "#ff9a4a", col: "#ffc088", kI: 3.0, sky: "#c9b8ff", gnd: "#b5684a", hI: 0.75, env: 0.5, haze: "#f2a67c", rim: "#ff9a55", rI: 2.4 },
  high: { sun: [0.55, 0.12, -0.8], key: [-0.5, 0.7, 0.9], zen: "#2a4fc8", hor: "#ff9a70", glow: "#ffb070", col: "#a9c8ff", kI: 2.5, sky: "#8fb0ff", gnd: "#e88a78", hI: 0.55, env: 0.32, haze: "#7f8fd8", rim: "#ff9a6a", rI: 3.2 },
  gold: { sun: [0.5, 0.24, -0.8], key: [-0.7, 0.75, 0.85], zen: "#5b6fd0", hor: "#ffc27a", glow: "#ffb050", col: "#ffe0b8", kI: 3.2, sky: "#fff0e0", gnd: "#d9a472", hI: 0.95, env: 0.55, haze: "#ffc48c", rim: "#ffb05a", rI: 3.0 },
  night: { sun: [0.4, 0.6, -0.6], key: [0.5, 0.9, 0.6], zen: "#0b1440", hor: "#2a3a86", glow: "#8fb0ff", col: "#8fb4ff", kI: 1.1, sky: "#5f7fe0", gnd: "#4a3560", hI: 0.55, env: 0.3, haze: "#24306e", rim: "#7fb0ff", rI: 1.6 },
};
/** sky, ground and lights. `at` = what the shadow follows, `space` 0..1 darkens the sky and brings the stars out */
export const World: React.FC<{ t: number; mood: Mood; at?: V3; size?: number; space?: number; lift?: number; land?: boolean; dim?: number; children?: React.ReactNode }> = ({ t, mood, at = [0, 1, 0], size = 6, space = 0, lift = 0, land = true, dim = 1, children }) => {
  const m = MOOD[mood];
  return (
    <>
      <Air sun={m.sun} zenith={m.zen} horizon={m.hor} glow={m.glow} t={t} env={m.env * dim} alt={lift} space={space} />
      <hemisphereLight args={[m.sky, m.gnd, m.hI * dim]} />
      <Sun target={at} dir={m.key} size={size} dist={Math.max(30, size * 6)} color={m.col} intensity={m.kI * dim} />
      <directionalLight position={[m.sun[0] * 10, 4, m.sun[2] * 10]} intensity={m.rI} color={m.rim} />
      {land && <Land haze={m.haze} density={0.00022} town={0} streets={false} warm={mood === "noon" ? 0.1 : 0.45} />}
      {children}
    </>
  );
};

/* ---------------- ground of the town: cobbles, streets, gardens ---------------- */
const RINGS = [22, 38, 47, 63, 72, 88, 97, 113, 122, 138, 147, 163];
const paving = () => new THREE.MeshStandardMaterial({ roughness: 0.92 });
const Square: React.FC<{ haze: string }> = ({ haze }) => {
  const { m, u } = useMemo(() => {
    const u = { uH: { value: new THREE.Color() } };
    const m = paving();
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vQ;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vQ=position.xy;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vQ; uniform vec3 uH; ${N2}`)
        .replace("#include <color_fragment>", `#include <color_fragment>
          float r=length(vQ), a=atan(vQ.y,vQ.x); float px=length(fwidth(vQ));
          if(r>166.0+9.0*fb(vQ*0.12)) discard;
          float st=abs(fract(a/6.28318*6.0+0.25)-0.5)*6.28318/6.0*r; // six streets
          float rr=min(min(min(abs(r-30.0),abs(r-55.0)),min(abs(r-80.0),abs(r-105.0))),min(abs(r-130.0),abs(r-155.0)));
          float road=max(max(1.0-smoothstep(2.3,2.3+px+0.15,st),1.0-smoothstep(2.4,2.4+px+0.15,rr)),1.0-smoothstep(17.2,17.4+px,r));
          float row=floor(r/0.42); float n=floor(6.28318*max(r,0.6)/0.55); vec2 c=vec2(fract(r/0.42),fract(a/6.28318*n+row*0.37)); float id=h21(vec2(row,floor(a/6.28318*n+row*0.37)));
          float gap=smoothstep(0.06,0.16,min(min(c.x,1.0-c.x)*0.42,min(c.y,1.0-c.y)*0.55)/0.42); float near=1.0-smoothstep(0.06,0.3,px);
          vec3 stone=mix(vec3(0.60,0.47,0.36),vec3(0.80,0.66,0.52),id)*mix(1.0,mix(0.45,1.0,gap),near);
          float band=step(0.5,fract(r/5.8)); stone=mix(stone,stone*vec3(0.80,0.74,0.78),band*step(r,17.3)*0.7);
          stone*=0.9+0.2*fb(vQ*0.35);
          vec3 grass=mix(vec3(0.16,0.30,0.06),vec3(0.30,0.44,0.10),fb(vQ*0.55)); grass*=0.85+0.3*vn(vQ*3.0);
          diffuseColor.rgb=mix(grass,stone,road);`)
        .replace("#include <opaque_fragment>", "#include <opaque_fragment>\n { float dd=length(vViewPosition); gl_FragColor.rgb=mix(gl_FragColor.rgb,uH,(1.0-exp(-dd*0.00022))*0.97); }");
    };
    return { m, u };
  }, []);
  useLayoutEffect(() => { u.uH.value.set(haze); });
  return <mesh material={m} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow renderOrder={-8}><circleGeometry args={[176, 96]} /></mesh>;
};
/* ---------------- houses ---------------- */
type Hs = { x: number; z: number; a: number; w: number; h: number; d: number; k: number; wall: string; roof: string; rh: number };
const WALLS = ["#ffe0b0", "#ffc9a8", "#fff2d8", "#cfe6d8", "#f7b9a0", "#d6e3f5", "#ffd98a", "#f3c6cf", "#e9d9ff"];
const ROOFS = ["#c4573a", "#b84a34", "#d8703f", "#8f4a44", "#5f6f92", "#c86a4a"];
const LIST: Hs[] = RINGS.flatMap((r, j) => {
  const n = Math.floor((Math.PI * 2 * r) / 8.7);
  return Array.from({ length: n }).flatMap((_, i) => {
    const id = j * 211 + i, a = (i / n) * Math.PI * 2 + 0.13 * j;
    const st = Math.abs((((a / (Math.PI * 2)) * 6 + 0.25) % 1 + 1) % 1 - 0.5) * ((Math.PI * 2) / 6) * r;
    if (st < 5.6 || (j > 8 && hash(id * 3) > 0.72)) return [];
    const rr = r + (hash(id + 2) - 0.5) * 0.8;
    return [{ x: Math.cos(a) * rr, z: Math.sin(a) * rr, a, w: 6.6 + 1.7 * hash(id + 3), h: (j < 1 ? 6.2 : 4.6) + 2.6 * hash(id + 4), d: 6.6, k: hash(id + 5), wall: WALLS[Math.floor(hash(id + 6) * WALLS.length)], roof: ROOFS[Math.floor(hash(id + 7) * ROOFS.length)], rh: 2.3 + 1.3 * hash(id + 8) }];
  });
});
const cube = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const gable = (() => {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
})();
const wallMat = () => {
  const u = { uLit: { value: 0 }, uH: { value: new THREE.Color() } };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aS; varying vec3 vF,vFn; varying vec4 vS;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vF=position*aS.xyz; vFn=normal; vS=aS;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vF,vFn; varying vec4 vS; uniform float uLit; uniform vec3 uH; ${N2} vec3 gE;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        gE=vec3(0.0);
        if(abs(vFn.y)<0.5){ float uu=abs(vFn.x)>0.5?vF.z:vF.x; vec2 q=vec2(uu/2.0+0.5*step(0.5,vS.w),(vF.y-0.2)/2.35); vec2 id=floor(q), f=fract(q)-vec2(0.5,0.52); float pw=max(length(fwidth(q))*0.7,0.004); float keep=1.0-smoothstep(0.25,0.9,pw);
          float top=step(vF.y,vS.y-0.35)*step(abs(uu),(abs(vFn.x)>0.5?vS.z:vS.x)*0.5-0.45);
          #define R(hx,hy) ((1.0-smoothstep(hx-pw,hx+pw,abs(f.x)))*(1.0-smoothstep(hy-pw,hy+pw,abs(f.y))))
          float fr=R(0.235,0.305)*top, gl=R(0.185,0.255)*top, sh=R(0.42,0.27)*top; float r=h21(id+vS.w*77.0);
          vec3 shc=r<0.0?vec3(1.0):mix(vec3(0.10,0.36,0.34),vec3(0.45,0.16,0.12),step(0.5,vS.w)); 
          vec3 c=diffuseColor.rgb*(0.92+0.12*vn(vF.xy*0.9+vS.w*20.0)); c=mix(c,c*0.72,1.0-smoothstep(0.0,0.7,vF.y));
          vec3 cc=mix(c,shc,sh); cc=mix(cc,vec3(0.95,0.92,0.86),fr); float bar=max(1.0-smoothstep(0.012,0.012+pw,abs(f.x)),1.0-smoothstep(0.012,0.012+pw,abs(f.y+0.02)));
          cc=mix(cc,mix(vec3(0.10,0.16,0.24),vec3(0.35,0.48,0.62),0.5+f.y),gl*(1.0-bar)); gE=vec3(1.0,0.62,0.22)*gl*(1.0-bar)*step(0.35,r)*uLit;
          diffuseColor.rgb=mix(c*0.86,cc,keep); gE*=mix(0.3,1.0,keep); }`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance+=gE;")
      .replace("#include <opaque_fragment>", "#include <opaque_fragment>\n { float dd=length(vViewPosition); gl_FragColor.rgb=mix(gl_FragColor.rgb,uH,(1.0-exp(-dd*0.00022))*0.97); }");
  };
  return { m, u };
};
const ROOF = new THREE.MeshStandardMaterial({ roughness: 0.8 });
const LEAF = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: false });
const TRUNK = std("#6b4630", 0.95);
const crown = (() => { const g = new THREE.SphereGeometry(1, 22, 14); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); const n = 1 + 0.13 * Math.sin(v.x * 5 + v.y * 3) * Math.sin(v.z * 5 + 1) + 0.09 * Math.sin(v.y * 9 + v.x * 7); p.setXYZ(i, v.x * n, v.y * n, v.z * n); } g.computeVertexNormals(); return g; })();
const TREES = Array.from({ length: 330 }).flatMap((_, i) => {
  const a = hash(i * 3 + 7) * Math.PI * 2, r = i < 7 ? 15.4 : 26 + 145 * Math.sqrt(hash(i * 5 + 2)), aa = i < 7 ? (i / 7) * Math.PI * 2 + 0.75 : a;
  const st = Math.abs((((aa / (Math.PI * 2)) * 6 + 0.25) % 1 + 1) % 1 - 0.5) * ((Math.PI * 2) / 6) * r;
  if (i >= 7 && (st < 4 || LIST.some((h) => Math.hypot(h.x - Math.cos(aa) * r, h.z - Math.sin(aa) * r) < 5.4))) return [];
  return [{ x: Math.cos(aa) * r, z: Math.sin(aa) * r, s: i < 7 ? 1.25 : 1.1 + 1.2 * hash(i * 7), c: ["#4f9a3c", "#6fae3e", "#3f8a46", "#8fb83f", "#e08a3a"][Math.floor(hash(i * 11) * 5)] }];
});
const Houses: React.FC<{ lit: number; haze: string; shadow: boolean }> = ({ lit, haze, shadow }) => {
  const w = useRef<THREE.InstancedMesh>(null), r = useRef<THREE.InstancedMesh>(null), tr = useRef<THREE.InstancedMesh>(null), lf = useRef<THREE.InstancedMesh>(null);
  const { m, u } = useMemo(wallMat, []);
  const g = useMemo(() => { const q = cube.clone(); const a = new Float32Array(LIST.length * 4); LIST.forEach((b, i) => a.set([b.w, b.h, b.d, b.k], i * 4)); q.setAttribute("aS", new THREE.InstancedBufferAttribute(a, 4)); return q; }, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color();
    LIST.forEach((b, i) => {
      o.position.set(b.x, 0, b.z); o.rotation.set(0, -b.a - Math.PI / 2, 0); o.scale.set(b.w, b.h, b.d); o.updateMatrix(); w.current!.setMatrixAt(i, o.matrix); w.current!.setColorAt(i, c.set(b.wall));
      o.position.y = b.h - 0.02; o.scale.set(b.w + 0.9, b.rh, b.d + 0.9); o.updateMatrix(); r.current!.setMatrixAt(i, o.matrix); r.current!.setColorAt(i, c.set(b.roof));
    });
    TREES.forEach((b, i) => {
      o.rotation.set(0, i, 0); o.position.set(b.x, 0.9 * b.s, b.z); o.scale.set(0.13 * b.s, 1.8 * b.s, 0.13 * b.s); o.updateMatrix(); tr.current!.setMatrixAt(i, o.matrix);
      o.position.y = 2.3 * b.s; o.scale.set(1.15 * b.s, 1.3 * b.s, 1.15 * b.s); o.updateMatrix(); lf.current!.setMatrixAt(i, o.matrix); lf.current!.setColorAt(i, c.set(b.c));
    });
    for (const q of [w, r, tr, lf]) { q.current!.instanceMatrix.needsUpdate = true; if (q.current!.instanceColor) q.current!.instanceColor.needsUpdate = true; }
  }, []);
  useLayoutEffect(() => { u.uLit.value = lit; u.uH.value.set(haze); });
  return (
    <>
      <instancedMesh ref={w} args={[g, m, LIST.length]} frustumCulled={false} castShadow={shadow} receiveShadow />
      <instancedMesh ref={r} args={[gable, ROOF, LIST.length]} frustumCulled={false} castShadow={shadow} receiveShadow />
      <instancedMesh ref={tr} args={[CYL, TRUNK, TREES.length]} frustumCulled={false} castShadow={shadow} />
      <instancedMesh ref={lf} args={[crown, LEAF, TREES.length]} frustumCulled={false} castShadow={shadow} receiveShadow />
    </>
  );
};
/* church: one landmark that tells you how high you are */
const STONE = std("#f4e3c6", 0.9), SLATE = std("#4f6190", 0.6), IRON = std("#1d2a33", 0.45, 0.5), BRASS = std("#ffcf5a", 0.25, 0.8);
const Church: React.FC = () => (
  <group position={[-13.5, 0, -19]} rotation={[0, 0.6, 0]}>
    <mesh geometry={cube} material={STONE} scale={[4.2, 12, 4.2]} castShadow receiveShadow />
    <mesh material={SLATE} position={[0, 15.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[3.4, 7, 4]} /></mesh>
    <mesh geometry={BALL} material={BRASS} position={[0, 19.2, 0]} scale={0.32} />
    {[0, 1].map((i) => <group key={i} rotation={[0, (i * Math.PI) / 2, 0]}><mesh geometry={CYL} material={std("#fffaf0")} position={[0, 9.6, 2.12]} rotation={[Math.PI / 2, 0, 0]} scale={[1.15, 0.08, 1.15]} /><mesh geometry={BOX} material={IRON} position={[0, 9.95, 2.2]} scale={[0.12, 0.8, 0.05]} /><mesh geometry={BOX} material={IRON} position={[0.25, 9.6, 2.2]} rotation={[0, 0, 1.4]} scale={[0.12, 0.6, 0.05]} /></group>)}
    <mesh geometry={cube} material={STONE} position={[0, 0, -7]} scale={[6, 6, 10]} castShadow receiveShadow />
    <mesh geometry={gable} material={SLATE} position={[0, 6, -7]} scale={[6.8, 3.4, 10.8]} castShadow receiveShadow />
  </group>
);
/* ---------------- the lamp post ---------------- */
export const TOP = 4.62; // the brass ball he hangs on to
const GLASS = new THREE.MeshStandardMaterial({ color: "#fff3cf", emissive: "#ffb648", emissiveIntensity: 1, roughness: 0.2, transparent: true, opacity: 0.92 });
export const Lamp: React.FC<{ on?: number; bend?: number }> = ({ on = 1, bend = 0 }) => {
  GLASS.emissiveIntensity = on;
  return (
    <group rotation={[0, 0, bend]}>
      <mesh geometry={CYL} material={IRON} position={[0, 0.16, 0]} scale={[0.26, 0.32, 0.26]} castShadow />
      <mesh geometry={CYL} material={IRON} position={[0, 0.42, 0]} scale={[0.16, 0.24, 0.16]} castShadow />
      <mesh geometry={CYL} material={IRON} position={[0, 1.95, 0]} scale={[0.07, 3.3, 0.07]} castShadow />
      {[1.2, 3.3].map((y) => <mesh key={y} geometry={BALL} material={BRASS} position={[0, y, 0]} scale={[0.12, 0.06, 0.12]} />)}
      <mesh geometry={BOX} material={IRON} position={[0, 3.42, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.045, 0.9, 0.045]} castShadow />
      {[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={BRASS} position={[s * 0.46, 3.42, 0]} scale={0.05} />)}
      <mesh material={IRON} position={[0, 3.62, 0]}><cylinderGeometry args={[0.2, 0.09, 0.14, 6]} /></mesh>
      <mesh material={GLASS} position={[0, 3.92, 0]}><cylinderGeometry args={[0.27, 0.185, 0.48, 6]} /></mesh>
      {Array.from({ length: 6 }).map((_, i) => { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; return <mesh key={i} geometry={BOX} material={IRON} position={[Math.sin(a) * 0.23, 3.92, Math.cos(a) * 0.23]} rotation={[0.18 * Math.cos(a), 0, -0.18 * Math.sin(a)]} scale={[0.025, 0.5, 0.025]} />; })}
      <mesh material={IRON} position={[0, 4.25, 0]} castShadow><coneGeometry args={[0.36, 0.24, 6]} /></mesh>
      <mesh geometry={CYL} material={IRON} position={[0, 4.42, 0]} scale={[0.03, 0.2, 0.03]} />
      <mesh geometry={BALL} material={BRASS} position={[0, TOP, 0]} scale={0.115} castShadow />
    </group>
  );
};
/* flags and light bulbs from the lamp to the houses */
const FLAGC = ["#ff5148", "#ffd23f", "#33b679", "#3f8fff", "#ff8ac4"].map((c) => { const m = std(c, 0.7); m.side = THREE.DoubleSide; return m; });
const tri = (() => { const s = new THREE.Shape(); s.moveTo(-0.16, 0); s.lineTo(0.16, 0); s.lineTo(0, -0.38); s.closePath(); return new THREE.ShapeGeometry(s); })();
const Bunting: React.FC<{ t: number; a: V3; b: V3; sag?: number; n?: number }> = ({ t, a, b, sag = 1.1, n = 20 }) => {
  const pt = (u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - sag * 4 * u * (1 - u) + 0.04 * Math.sin(t * 1.7 + u * 6), lerp(a[2], b[2], u)];
  const cord = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 14 }).map((_, i) => new THREE.Vector3(...pt(i / 13)))), 28, 0.012, 5), []);
  return <><mesh geometry={cord} material={IRON} />{Array.from({ length: n }).map((_, i) => { const p = pt((i + 0.7) / (n + 0.4)); return <mesh key={i} geometry={tri} material={FLAGC[i % 5]} position={p} rotation={[0.3 * Math.sin(t * 3 + i), -Math.atan2(b[2] - a[2], b[0] - a[0]), 0]} castShadow />; })}</>;
};
const MKT = [["#e5342c", 5.6, -6.6, 0.5], ["#2f7fdc", 8.4, -2.4, 1.25], ["#2fae6b", -8.8, -3.2, -1.2]] as const;
const Stall: React.FC<{ c: string; at: V3; ry: number }> = ({ c, at, ry }) => {
  const m = useMemo(() => std(c, 0.8), [c]);
  return (
    <group position={at} rotation={[0, ry + Math.PI, 0]}>
      <mesh geometry={BOX} material={TRUNK} position={[0, 0.45, 0]} scale={[2.1, 0.9, 0.9]} castShadow receiveShadow />
      {[-1, 1].map((s) => <mesh key={s} geometry={CYL} material={STONE} position={[s * 1.0, 1.1, 0.4]} scale={[0.035, 2.2, 0.035]} castShadow />)}
      {Array.from({ length: 7 }).map((_, i) => <mesh key={i} geometry={BOX} material={i % 2 ? STONE : m} position={[(i - 3) * 0.34, 2.2, 0.1]} rotation={[0.32, 0, 0]} scale={[0.34, 0.05, 1.6]} castShadow />)}
      {Array.from({ length: 14 }).map((_, i) => <mesh key={i} geometry={BALL} material={i % 3 ? FLAGC[i % 5] : BRASS} position={[-0.9 + (i % 7) * 0.3, 0.98, -0.2 + 0.4 * Math.floor(i / 7)]} scale={0.13} castShadow />)}
    </group>
  );
};
export const HAZE = (m: Mood) => MOOD[m].haze;
export const TownSet: React.FC<{ t: number; mood: Mood; lit?: number; near?: boolean; shadow?: boolean }> = ({ t, mood, lit = 0, near = true, shadow = true }) => (
  <>
    <Square haze={HAZE(mood)} />
    <Houses lit={lit} haze={HAZE(mood)} shadow={shadow} />
    <Church />
    <Lamp on={0.6 + lit * 1.5} />
    {near && (
      <>
        {[0.45, 1.75, 2.75, 3.75, 4.75, 5.7].map((a, i) => <Bunting key={i} t={t} a={[0, 3.45, 0]} b={[Math.cos(a) * 18.4, 5.6, Math.sin(a) * 18.4]} />)}
        {MKT.map(([c, x, z, r], i) => <Stall key={i} c={c} at={[x, 0, z]} ry={r} />)}
      </>
    )}
  </>
);

/* ---------------- the wall he falls past ---------------- */
const PLA = std("#ffc58f", 0.92), PLB = std("#f7a878", 0.92), TRIM = std("#fff6e6", 0.8), SHUT = std("#1f8f86", 0.7), POT = std("#c4573a", 0.9), TILE = std("#cf5f3c", 0.75), GREEN = std("#4f9a3c", 0.9), DARKW = std("#4a3226", 0.9);
const PETAL = ["#ff4f7a", "#ffd23f", "#ff8a3f", "#fff2f6", "#c86bff"].map((c) => std(c, 0.7));
const WG = rbox(1.0, 1.35, 0.1, 0.03);
/** `y` of the window sill in wall space */
export const SILL = 3.55, GUT = 6.35;
export const Wall: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => (
  <group>
    <mesh geometry={BOX} material={PLA} position={[0, 2.0, -0.65]} scale={[9, 8.6, 1]} receiveShadow castShadow />
    <mesh geometry={BOX} material={PLB} position={[0, -0.4, -0.6]} scale={[9.1, 2.6, 1]} receiveShadow />
    <mesh geometry={BOX} material={TRIM} position={[0, 0.98, -0.1]} scale={[9.2, 0.16, 0.16]} castShadow receiveShadow />
    {/* bricks showing through */}
    {Array.from({ length: 26 }).map((_, i) => <mesh key={i} geometry={BOX} material={i % 4 ? PLB : TRIM} position={[-2.4 + 4.6 * hash(i * 3), 1.3 + 4.7 * Math.floor(hash(i * 5) * 22) / 22, -0.14]} scale={[0.26, 0.1, 0.03]} receiveShadow />)}
    {[[-1.55, SILL], [0.62, SILL], [-1.55, 0.6 - 1.2], [0.62, -0.6]].map(([x, y], i) => (
      <group key={i} position={[x, y, 0]}>
        <mesh geometry={WG} material={TRIM} position={[0, 0.72, -0.12]} castShadow receiveShadow />
        <mesh geometry={BOX} material={i === 1 ? DARKW : SLATE} position={[0, 0.72, -0.08]} scale={[0.84, 1.16, 0.1]} />
        {i !== 1 && <><mesh geometry={BOX} material={TRIM} position={[0, 0.72, -0.02]} scale={[0.045, 1.16, 0.03]} /><mesh geometry={BOX} material={TRIM} position={[0, 0.85, -0.02]} scale={[0.84, 0.045, 0.03]} /></>}
        {[-1, 1].map((s) => <group key={s} position={[s * 0.74, 0.72, -0.1]}><mesh geometry={BOX} material={SHUT} scale={[0.42, 1.32, 0.05]} castShadow receiveShadow />{Array.from({ length: 7 }).map((_, j) => <mesh key={j} geometry={BOX} material={SHUT} position={[0, -0.5 + j * 0.165, 0.035]} rotation={[0.5, 0, 0]} scale={[0.32, 0.09, 0.02]} castShadow />)}</group>)}
        <mesh geometry={BOX} material={TRIM} position={[0, 0.0, 0.06]} scale={[1.2, 0.09, 0.34]} castShadow receiveShadow />
        <mesh geometry={BOX} material={POT} position={[0, -0.02, 0.32]} scale={[1.06, 0.2, 0.24]} castShadow receiveShadow />
        {Array.from({ length: 22 }).map((_, j) => { const u = hash(j * 7 + i), sw = 0.02 * Math.sin(t * 2.2 + j); return <group key={j} position={[-0.48 + 0.96 * (j / 21) + sw, 0.13 + 0.13 * u, 0.32 + 0.12 * (hash(j * 3 + i) - 0.5)]}><mesh geometry={BALL} material={GREEN} position={[0, -0.06, 0]} scale={[0.06, 0.07, 0.06]} castShadow /><mesh geometry={BALL} material={PETAL[(j + i) % 5]} position={[0, 0.02, 0.02]} scale={[0.065, 0.045, 0.06]} castShadow /></group>; })}
      </group>
    ))}
    {/* gutter and tiles */}
    <mesh geometry={CYL} material={SHUT} position={[0, GUT - 0.06, 0.1]} rotation={[0, 0, Math.PI / 2]} scale={[0.09, 9.2, 0.09]} castShadow receiveShadow />
    <mesh geometry={CYL} material={SHUT} position={[-2.35, 2.6, 0.0]} scale={[0.065, 7.4, 0.065]} castShadow />
    {Array.from({ length: 5 }).map((_, r) => Array.from({ length: 23 }).map((_, i) => <mesh key={`${r}-${i}`} geometry={CYL} material={(i * 7 + r * 3) % 5 ? TILE : POT} position={[-4.2 + i * 0.38 + (r % 2) * 0.19, GUT + 0.1 + r * 0.22, -0.02 - r * 0.3]} rotation={[0.95 - Math.PI / 2, 0, 0]} scale={[0.17, 0.44, 0.1]} castShadow receiveShadow />))}
    {children}
  </group>
);
const PG = std("#8a93a8", 0.8), PG2 = std("#5d6579", 0.8), PNK = std("#ff8f7a", 0.6), NECK = std("#3fa38a", 0.35, 0.4);
/** a pigeon with nothing to say */
export const Pigeon: React.FC<{ at: V3; look: number; tilt: number; up?: number }> = ({ at, look, tilt, up = 0 }) => (
  <group position={at} rotation={[0, -0.25, 0]} scale={1.15}>
    <mesh geometry={BALL} material={PG} position={[0, 0.24, -0.02]} rotation={[-0.35, 0, 0]} scale={[0.17, 0.17, 0.25]} castShadow />
    {[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={PG2} position={[s * 0.14, 0.26, -0.08]} rotation={[-0.3, s * 0.15, 0]} scale={[0.05, 0.12, 0.24]} castShadow />)}
    {[-1, 1].map((s) => <mesh key={s} geometry={CYL} material={PNK} position={[s * 0.06, 0.05, 0]} scale={[0.013, 0.12, 0.013]} />)}
    <mesh geometry={BALL} material={NECK} position={[0, 0.4, 0.1]} scale={[0.1, 0.13, 0.1]} castShadow />
    <group position={[0, 0.54, 0.13]} rotation={[-up, look, tilt]}>
      <mesh geometry={BALL} material={PG} scale={[0.105, 0.1, 0.11]} castShadow />
      <mesh geometry={BALL} material={BRASS} position={[0, -0.015, 0.12]} scale={[0.024, 0.02, 0.06]} />
      {[-1, 1].map((s) => <group key={s}><mesh geometry={BALL} material={std("#ffffff", 0.2)} position={[s * 0.06, 0.03, 0.07]} scale={0.044} /><mesh geometry={BALL} material={IRON} position={[s * 0.066, 0.03, 0.105]} scale={0.02} /></group>)}
    </group>
  </group>
);
export const Can: React.FC<{ t: number; pour: number }> = ({ t, pour }) => (
  <group rotation={[0, 0, 0.75 * pour]}>
    <mesh geometry={CYL} material={SHUT} scale={[0.14, 0.24, 0.14]} castShadow />
    <mesh geometry={CYL} material={SHUT} position={[-0.24, 0.02, 0]} rotation={[0, 0, 0.9]} scale={[0.025, 0.3, 0.025]} castShadow />
    <mesh geometry={CYL} material={BRASS} position={[-0.37, 0.12, 0]} rotation={[0, 0, 0.9]} scale={[0.06, 0.03, 0.06]} />
    <mesh material={SHUT} position={[0.12, 0.03, 0]}><torusGeometry args={[0.11, 0.018, 8, 24]} /></mesh>
    {pour > 0.6 && Array.from({ length: 14 }).map((_, i) => { const u = (t * 2.6 + i / 14) % 1; return <mesh key={i} geometry={BALL} material={WATER} position={[-0.4 - 0.16 * u + 0.02 * Math.sin(i * 7), 0.12 - 0.05 * u - 0.28 * u * u, 0.03 * Math.sin(i * 5)]} scale={[0.014, 0.026, 0.014]} />; })}
  </group>
);
export const WATER = new THREE.MeshStandardMaterial({ color: "#bfe9ff", roughness: 0.05, emissive: "#6fbfe8", emissiveIntensity: 0.35 });

/* ---------------- clouds: soft lit billboards ---------------- */
export type Pf = { p: V3; r: number; o: number; s: number };
export const Clouds: React.FC<{ t: number; list: Pf[]; lit: string; shade: string; light?: [number, number]; max?: number; near?: [number, number] }> = ({ t, list, lit, shade, light = [-0.5, 0.75], max = 240, near = [0.6, 5] }) => {
  const cam = useThree((s) => s.camera);
  const ref = useRef<THREE.Mesh>(null);
  const { g, m } = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry();
    const p = new THREE.PlaneGeometry(2, 2);
    g.index = p.index; g.setAttribute("position", p.attributes.position);
    g.setAttribute("aP", new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4));
    g.setAttribute("aO", new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { t: { value: 0 }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, l: { value: new THREE.Vector2() }, nr: { value: new THREE.Vector2() } },
      vertexShader: `attribute vec4 aP; attribute vec2 aO; varying vec2 vU; varying vec2 vO; uniform vec2 nr; void main(){ vU=position.xy; vec4 v=viewMatrix*vec4(aP.xyz,1.0); float d=length(v.xyz); vO=vec2(aO.x*smoothstep(nr.x,nr.y,d),aO.y); v.xy+=position.xy*aP.w*vec2(1.15,0.9); gl_Position=projectionMatrix*v; }`,
      fragmentShader: `${N2} varying vec2 vU,vO; uniform vec3 c1,c2; uniform vec2 l; uniform float t;
        void main(){ float d=length(vU); if(d>1.0) discard; vec2 q=vU*1.9+vO.y*37.0; float n=fb(q+vec2(t*0.03,0.0)), n2=fb(q*2.6+4.0);
          float a=smoothstep(0.95,0.25,d+(n-0.5)*1.05+(n2-0.5)*0.3); vec3 N=normalize(vec3(vU+(vec2(n,n2)-0.5)*0.9,sqrt(max(0.05,1.0-d*d)))); float k=clamp(dot(N,normalize(vec3(l,0.55)))*0.75+0.35+(n2-0.5)*0.5,0.0,1.0);
          gl_FragColor=vec4(mix(c2,c1,k),a*vO.x);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    return { g, m };
  }, [max]);
  useLayoutEffect(() => {
    m.uniforms.t.value = t; m.uniforms.c1.value.set(lit); m.uniforms.c2.value.set(shade); m.uniforms.l.value.set(...light); m.uniforms.nr.value.set(...near);
    const c = cam.position;
    const s = list.map((q) => ({ q, d: (q.p[0] - c.x) ** 2 + (q.p[1] - c.y) ** 2 + (q.p[2] - c.z) ** 2 })).sort((a, b) => b.d - a.d).slice(-max);
    const a = g.attributes.aP as THREE.InstancedBufferAttribute, b = g.attributes.aO as THREE.InstancedBufferAttribute;
    s.forEach(({ q }, i) => { a.setXYZW(i, q.p[0], q.p[1], q.p[2], q.r); b.setXY(i, q.o, q.s); });
    g.instanceCount = s.length; a.needsUpdate = true; b.needsUpdate = true;
  });
  return <mesh ref={ref} geometry={g} material={m} frustumCulled={false} renderOrder={12} />;
};
/** a floor of cloud seen from above, with a hole where the chain comes through */
export const CloudSea: React.FC<{ t: number; y: number; at: [number, number]; lit: string; mid: string; shade: string; hole?: number; o?: number; sun: V3 }> = ({ t, y, at, lit, mid, shade, hole = 9, o = 1, sun }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, h: { value: 9 }, o: { value: 1 }, L: { value: new THREE.Vector2() } },
    vertexShader: `varying vec2 vL; varying float vD; void main(){ vL=position.xy; vec4 v=modelViewMatrix*vec4(position,1.0); vD=length(v.xyz); gl_Position=projectionMatrix*v; }`,
    fragmentShader: `${N2} varying vec2 vL; varying float vD; uniform vec3 c1,c2,c3; uniform float h,o,t; uniform vec2 L;
      float H(vec2 p){ float a=fb(p*0.012+vec2(t*0.012,0.0)); float b=fb(p*0.05+9.0); float c=fb(p*0.19+3.0); return a*1.25+b*0.55*smoothstep(3000.0,300.0,vD)+c*0.2*smoothstep(500.0,60.0,vD); }
      void main(){ float r=length(vL); float n=H(vL); float e=5.0+vD*0.02; float k=(H(vL+L*e)-n)/e*9.0; float lum=clamp(0.5-k*1.3+(n-0.95)*0.55,0.0,1.0);
        vec3 c=mix(c3,c2,smoothstep(0.1,0.5,lum)); c=mix(c,c1,smoothstep(0.5,0.95,lum)); c=mix(c,c2,smoothstep(700.0,3600.0,vD)*0.75);
        float a=smoothstep(h*0.75,h*1.6,r+(fb(vL*0.16)-0.5)*h*1.3)*o;
        gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), []);
  useLayoutEffect(() => { const u = m.uniforms; u.t.value = t; u.c1.value.set(lit); u.c2.value.set(mid); u.c3.value.set(shade); u.h.value = hole; u.o.value = o; const l = Math.hypot(sun[0], sun[2]); u.L.value.set(sun[0] / l, -sun[2] / l); });
  return <mesh material={m} position={[at[0], y, at[1]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={10} frustumCulled={false}><circleGeometry args={[9000, 128]} /></mesh>;
};
export const SUNOF = (m: Mood) => MOOD[m].sun;
/** a heap of puffs that reads as one cloud */
export const heap = (at: V3, size: number, seed: number, n = 9, o = 0.95): Pf[] => Array.from({ length: n }).map((_, i) => { const a = hash(seed + i * 3) * 6.28, r = size * 0.75 * Math.sqrt(hash(seed + i * 5)); return { p: [at[0] + Math.cos(a) * r * 1.5, at[1] + size * 0.32 * (hash(seed + i * 7) - 0.3), at[2] + Math.sin(a) * r], r: size * (0.42 + 0.4 * hash(seed + i * 9)), o, s: hash(seed + i * 11) }; });
/** a layer of cloud with a gap round the chain */
export const layer = (y: number, R: number, n: number, seed: number, hole = 7, thick = 30): Pf[] => Array.from({ length: n }).flatMap((_, i) => { const a = i * 2.39996 + seed, r = hole + (R - hole) * Math.pow((i + 0.5) / n, 0.62); return heap([Math.cos(a) * r, y + thick * (hash(seed + i * 13) - 0.5), Math.sin(a) * r], 5 + r * 0.34, seed + i * 17, 3, 0.92); });

/* ---------------- floating dust / pollen / petals ---------------- */
export const Motes: React.FC<{ t: number; at: V3; n?: number; L?: number; H?: number; color?: string; size?: number; rise?: number }> = ({ t, at, n = 90, L = 7, H = 6, color = "#ffe9b0", size = 0.016, rise = 0.25 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const m = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.5), transparent: true, opacity: 0.75, depthWrite: false }), [color]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), mod = (x: number, k: number) => ((x % k) + k) % k;
    for (let i = 0; i < n; i++) {
      const w = (q: number, k: number, d: number) => mod(hash(i * q) * k + d - 0, k) - k / 2;
      o.position.set(at[0] + w(3.1, L, 0.2 * Math.sin(t * 0.7 + i)), at[1] + w(5.3, H, t * rise * (0.5 + hash(i))), at[2] + w(7.7, L, 0.2 * Math.cos(t * 0.6 + i)));
      o.scale.setScalar(size * (0.4 + hash(i * 9))); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[BALL, m, n]} frustumCulled={false} />;
};

/* ---------------- the string ---------------- */
const CORD = new THREE.MeshStandardMaterial({ color: "#ff2f3f", roughness: 0.6, emissive: "#ff2030", emissiveIntensity: 0.25 });
export const Cord: React.FC<{ pts: V3[]; r?: number }> = ({ pts, r = 0.017 }) => {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), pts.length * 8, r, 8, false), [pts, r]);
  useLayoutEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} material={CORD} castShadow />;
};
/** the belt loop the string is tied to (goes in `hat`) */
export const Sash: React.FC = () => (
  <group position={[0, -0.27, 0]}>
    <mesh material={CORD} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.96, 1]}><torusGeometry args={[0.425, 0.024, 10, 64]} /></mesh>
    <mesh geometry={BALL} material={CORD} position={[0.1, 0, 0.42]} scale={0.045} />
    {[-1, 1].map((s) => <mesh key={s} material={CORD} position={[0.1 + s * 0.07, 0.01, 0.43]} rotation={[0, 0, s * 0.5]} scale={[1.2, 0.7, 1]}><torusGeometry args={[0.05, 0.013, 8, 20]} /></mesh>)}
  </group>
);
export const KNOT: V3 = [0.1, -0.29, 0.43];
export { BRASS, IRON, STONE, TRUNK, TILE, POT, SHUT, TRIM, GREEN, DARKW };
