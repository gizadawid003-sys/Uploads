/* STARS: the hill, a sky where every star has its own switch, the two cords, runaway light, beards, torches. */
import React from "react";
import * as THREE from "three";
import { V3, clamp01, hash, lerp, smooth } from "../kit";
import { ring } from "../kit/motion";
import { AirPuffs, Baked, BEAD, BUSHLET, CONE, DAY, FLOWERS, Light, Mood, NOA, ORB, ROOFS, TUBE, Toy, Toys, WALLS, bev, grid, house, mold, once, tf, tree } from "../list/outside";
import { BALL, DOT, MID, Sweep, skin } from "../tall/cast";
import { mix } from "../loud/cast";
import { Hero } from "../tall/pip";
import { PI, TAU } from "../drag/lib";
import { STARS, rest } from "./timeline";
type T4 = [number, number, number, number];
const G1: T4 = [0, 0, 0.9, 0], G0: T4 = [0, 0, 0.35, 0];

/* ================================================================== the sky */
const N = STARS.length;
const skyM = once(() => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  uniforms: { uT: { value: 0 }, uRest: { value: 1 }, uGlow: { value: 1 }, uSpace: { value: 0 }, uD: { value: STARS.map((s) => new THREE.Vector4(...s.d, s.s)) }, uC: { value: STARS.map((s) => new THREE.Vector3(...s.c)) }, uS: { value: STARS.map(() => new THREE.Vector2(1, 0)) } },
  vertexShader: `varying vec3 v; void main(){ v=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0); p.z=p.w*0.99999; gl_Position=p; }`,
  fragmentShader: `varying vec3 v; uniform float uT,uRest,uGlow,uSpace; uniform vec4 uD[${N}]; uniform vec3 uC[${N}]; uniform vec2 uS[${N}];
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float fb(vec2 p){ return 0.5*n(p)+0.27*n(p*2.1+3.0)+0.15*n(p*4.3+9.0)+0.08*n(p*8.9); }
    void main(){ vec3 d=normalize(v); float e=d.y; vec2 q=vec2(degrees(atan(d.x,-d.z)),degrees(asin(clamp(e,-1.0,1.0))));
      float lit=mix(0.35,1.0,uGlow);
      vec3 c=mix(vec3(0.050,0.125,0.330),vec3(0.012,0.030,0.125),smoothstep(0.0,0.75,e)); c=mix(c,vec3(0.16,0.30,0.52),exp(-max(e,0.0)*9.0)*0.75*(1.0-uSpace)); c*=mix(0.30,1.0,uGlow); c=mix(c,vec3(0.020,0.012,0.070)+0.05*vec3(0.5,0.2,0.9)*fb(q*0.03),uSpace);
      // the milky way: a bright river from low left to high right
      vec2 r=mat2(0.82,-0.57,0.57,0.82)*(q-vec2(0.0,44.0)); float w=fb(vec2(r.x*0.05,r.y*0.09)+2.0), band=exp(-pow((r.y+7.0*(w-0.5))/9.5,2.0)); float dust=smoothstep(0.42,0.72,fb(r*vec2(0.07,0.16)+7.0)); vec3 mw=mix(vec3(0.32,0.38,0.85),vec3(1.0,0.66,0.72),fb(r*0.06+20.0)); c+=mw*band*(0.42*w+0.18)*(1.0-0.75*dust*exp(-pow(r.y/6.0,2.0)))*uRest*0.95;
      // thousands of small ones
      if(e>-0.05||uSpace>0.5){ for(int k=0;k<3;k++){ float s=k==0?0.55:k==1?1.1:2.0; vec2 g=q*vec2(max(0.25,sqrt(1.0-e*e)),1.0)*s+float(k)*17.0, id=floor(g), f=fract(g)-0.5; float a=h(id+3.0), keep=step(h(id+41.0),uRest*1.02-0.01); vec2 o=vec2(h(id+11.0),h(id+23.0))-0.5; float sz=(k==0?0.085:k==1?0.10:0.12)*(0.4+a*a); float st=smoothstep(sz,0.0,length(f-o*0.7))*step(k==2?0.45:0.55,a+band*0.35); st*=0.72+0.35*sin(uT*(2.0+3.0*a)+a*90.0); c+=mix(vec3(0.72,0.84,1.0),vec3(1.0,0.86,0.66),h(id+7.0))*st*keep*(k==0?1.6:1.0); } }
      // the ones with a switch
      for(int i=0;i<${N};i++){ vec3 D=uD[i].xyz; float cs=dot(d,D); if(cs<0.985) continue; vec3 X=normalize(cross(vec3(0,1,0),D)), Y=cross(D,X); vec2 p=vec2(dot(d,X),dot(d,Y))*57.3/uD[i].w; float on=uS[i].x, fl=uS[i].y, R=length(p), tw=1.0+0.18*sin(uT*3.0+float(i)*2.3); p/=tw; float core=exp(-R*R*7.0), hal=exp(-R*1.9)*0.34, sp=pow(max(0.0,1.0-abs(p.x)*0.42),4.0)*exp(-abs(p.y)*15.0)+pow(max(0.0,1.0-abs(p.y)*0.42),4.0)*exp(-abs(p.x)*15.0);
        c+=uC[i]*(core*1.7+hal+sp*0.9)*on; if(fl>0.0){ float u=1.0-fl; c+=vec3(1.0,0.93,0.7)*(exp(-R*R*1.6)*1.1*fl*fl + 0.75*exp(-pow((R-3.4*u)/0.22,2.0))*fl); } }
      gl_FragColor=vec4(pow(max(c,vec3(0.0)),vec3(1.35)),1.0);
      #include <colorspace_fragment>
    }`,
}));
const DOME = new THREE.SphereGeometry(10, 32, 20);
/** what the sky looks like at t; `space` = seen from up there, where nothing has gone yet */
export const StarSky: React.FC<{ t: number; space?: boolean }> = ({ t, space }) => {
  const set = () => { const u = skyM().uniforms, R = space ? 1 : rest(t); u.uT.value = t; u.uRest.value = R; u.uSpace.value = space ? 1 : 0; let a = 0; STARS.forEach((s, i) => { const on = space ? 0 : t < s.off || t > s.back ? 1 : 0, f = Math.max(t >= s.off ? 1 - (t - s.off) / 0.45 : 0, t >= s.back ? 1 - (t - s.back) / 0.45 : 0); a += on; (u.uS.value as THREE.Vector2[])[i].set(on, space ? 0 : clamp01(f)); }); u.uGlow.value = space ? 1 : 0.25 * (a / N) + 0.75 * R; };
  set(); return <mesh geometry={DOME} material={skyM()} frustumCulled={false} renderOrder={50} onBeforeRender={set} />;
};
export const STARLIT: Mood = { ...DAY, zen: "#08123c", mid: "#1c3678", hor: "#5a72b8", glow: "#8aa0e0", sun: [0.3, -0.1, -0.95], cover: 0, stars: 0, ca: "#7f8fc8", cb: "#22306a", key: [0.55, 0.8, 0.5], col: "#c3d2ff", kI: 2.0, sky: "#9db2ff", gnd: "#4c5a8a", hI: 1.35, env: 0.45, fog: "#2a4486", fd: 0.0075, rim: "#3a5aa8" };
export const MOONLIT: Mood = { ...STARLIT, col: "#8fa6e8", kI: 0.85, sky: "#5468b4", gnd: "#252c50", hI: 0.72, fog: "#101c40", rim: "#22356e" };
export const SPACE: Mood = { ...STARLIT, key: [-0.5, 0.6, 0.7], col: "#ffe9c0", kI: 2.3, sky: "#a99cff", gnd: "#5a3a8a", hI: 1.1, fog: "#120a30", fd: 0.0, rim: "#6a4ad0" };

/* ================================================================== the hill, and the town down below */
export const hillY = (x: number, z: number) => { const r = Math.hypot(x * 0.9, z + 0.4); return -4.6 * smooth((r - 3.2) / 21) + 0.05 * Math.sin(x * 1.3) * Math.cos(z * 1.1) * clamp01(r - 1.4); };
const hillG = mold((m) => {
  m.at(tf()); m.add(grid(60, 60, (u, v) => { const a = (u - 0.5) * 2, b = (v - 0.5) * 2, x = 60 * Math.sign(a) * Math.abs(a) ** 2.2, z = -14 + 60 * Math.sign(b) * Math.abs(b) ** 2.2; return [x, hillY(x, z), z]; }, true), tf(), "#43804a", 13, 1);
  for (let i = 0; i < 420; i++) { const a = i * 2.4, r = 0.75 + 5.6 * Math.sqrt(hash(i * 1.7)), x = r * Math.cos(a), z = r * Math.sin(a) - 0.6; for (let j = 0; j < 5; j++) { const h = 0.07 + 0.08 * hash(i * 5 + j), b = j * 1.26 + i; m.add(CONE, tf([x + 0.035 * Math.cos(b), hillY(x, z) + h * 0.45, z + 0.035 * Math.sin(b)], [0.013, h, 0.013], [0.35 * Math.sin(b), 0, -0.35 * Math.cos(b)]), j % 2 ? "#5fa04e" : "#4a8a48"); } if (i % 5 === 0 && z < 1.2) { const h = 0.16 + 0.12 * hash(i * 7); m.bar([x + 0.05, hillY(x, z), z], [x + 0.07, hillY(x, z) + h, z], 0.007, "#4f8a4c"); m.add(BEAD, tf([x + 0.07, hillY(x, z) + h, z], 0.042), FLOWERS[i % 5]); } }
  // a crooked old tree, a bench, a fence going down the hill
  { const x = -2.9, z = -2.6, y = hillY(x, z); m.bar([x, y - 0.2, z], [x + 0.25, y + 1.3, z], 0.17, "#5a3a22"); m.bar([x + 0.25, y + 1.2, z], [x - 0.35, y + 2.2, z + 0.1], 0.10, "#5a3a22"); m.bar([x + 0.25, y + 1.2, z], [x + 0.95, y + 2.0, z - 0.1], 0.09, "#5a3a22"); for (let i = 0; i < 20; i++) { const a = i * 2.4, q = Math.sqrt(hash(i * 3)); m.add(BUSHLET[i % 3], tf([x + 0.2 + 1.15 * q * Math.cos(a), y + 2.5 + 0.55 * (hash(i) - 0.3), z + 0.75 * q * Math.sin(a)], [0.5, 0.42, 0.46]), ["#4f8a4c", "#5f9a4a", "#77a848"][i % 3], 7, 0, 0.85); } }
  for (let i = 0; i < 11; i++) { const z = 1.6 - i * 0.85, x = 2.75 + 0.03 * i * i, y = hillY(x, z); m.add(bev(0.11, 0.72, 0.11, 0.03), tf([x, y + 0.32, z], 1, [0, 0.2, 0.06 * Math.sin(i * 3)]), "#9a7a56", 15, i); if (i < 10) { const z2 = z - 0.85, x2 = 2.75 + 0.03 * (i + 1) ** 2; for (const h of [0.28, 0.52]) m.bar([x, y + h, z], [x2, hillY(x2, z2) + h, z2], 0.03, "#a88a62"); } }
  for (let i = 0; i < 54; i++) { const s = i % 2 ? 1 : -1, z = -9 - 34 * hash(i * 2.3), x = s * (6 + 26 * hash(i * 3.7)); tree(m, x, hillY(x, z) - 0.1, z, 0.8 + 0.8 * hash(i + 5), i + 3, i % 3 === 0, true); }
  for (let i = 0; i < 46; i++) { const a = -0.62 + 1.24 * hash(i * 1.9), r = 25 + 26 * hash(i * 4.3), x = r * Math.sin(a), z = -r * Math.cos(a); house(m, { x, z, y: hillY(x, z) - 0.1, ry: 0.5 * (hash(i) - 0.5), w: 2.5, d: 2.4, fl: 1 + (i % 2), rise: 1.3, wall: WALLS[(i * 7 + 2) % 10], roof: ROOFS[i % 5], seed: 220 + i, lod: 2, lights: 0.95 }); } m.at(tf());
  { const x = 5, z = -36, y = hillY(x, z); m.add(bev(2, 6, 2, 0.05), tf([x, y + 3, z]), "#c9bba6", 5, 1); m.add(CONE, tf([x, y + 7.4, z], [1.6, 3.4, 1.6]), "#7e8a9a"); }
  for (let r = 0; r < 2; r++) m.add(grid(40, 3, (u, v) => { const a = lerp(-1.2, 1.2, u), R0 = 105 + r * 60, h = 3 + r * 9 + 5 * Math.sin(u * 13 + r * 2) + 3 * Math.sin(u * 29 + r); return [R0 * Math.sin(a), lerp(-12, h, v), -R0 * Math.cos(a)]; }), tf(), r ? "#5a78a8" : "#4a7a78");
});
const moonM = skin("#f4f1e2", { r: 0.9, fill: 0.75, rim: 0.2 }), crM = skin("#d5d2c4", { r: 0.9, fill: 0.6 });
/** everything on the ground at night. `snow` / `bloom` = the seasons going round */
export const Hill: React.FC<{ t: number; size?: number; at?: V3; moon?: boolean; season?: number; children?: React.ReactNode }> = ({ t, size = 4, at = [0, 0, -0.4], moon = true, season = -1, children }) => {
  const R = rest(t), s = ((season % 1) + 1) % 1, k = season < 0 ? 0 : 1;
  return <><Light t={t} m={mix(MOONLIT, STARLIT, R)} lit={1} size={size} at={at} sky={false} /><StarSky t={t} /><Baked g={hillG} two />
    {moon && <group position={[-46, 78, -120]} rotation={[0, 0.3, 0.2]}><mesh geometry={MID} material={moonM} scale={7} />{[[-2, 2.5, 6.2, 1.6], [2.6, -1, 6.3, 1.2], [-1, -3.4, 5.9, 1.0], [3, 3.6, 5.2, 0.8]].map((c, i) => <mesh key={i} geometry={MID} material={crM} position={[c[0], c[1], c[2] - 0.35]} scale={[c[3], c[3], 0.5]} />)}</group>}
    <AirPuffs glow max={26} list={Array.from({ length: 22 }).map((_, i) => ({ p: [(hash(i) - 0.5) * 6 + 0.4 * Math.sin(t * 0.8 + i), 0.25 + 1.3 * hash(i * 3) + 0.2 * Math.sin(t * 1.2 + i * 2), -4 * hash(i * 7) + 0.6] as V3, s: 0.05 + 0.03 * hash(i * 5), o: 0.8 * (0.5 + 0.5 * Math.sin(t * 2.6 + i * 2)), c: "#e8ff8a" }))} />
    {k > 0 && <AirPuffs max={170} list={Array.from({ length: 160 }).map((_, i) => { const win = Math.max(0, 1 - Math.min(s, 1 - s) * 5), spr = Math.max(0, 1 - Math.abs(s - 0.33) * 5), aut = Math.max(0, 1 - Math.abs(s - 0.72) * 5), q = (t * 1.4 + hash(i)) % 1, kind = win > spr && win > aut ? 0 : spr > aut ? 1 : 2; return { p: [(hash(i * 3) - 0.5) * 4.6 + 0.7 * q, 3.2 - 3.3 * q, 0.9 - 3.6 * hash(i * 7)] as V3, s: kind ? 0.045 : 0.032, o: 0.95 * Math.max(win, spr, aut), c: ["#ffffff", "#ffb7d5", "#ff9a3c"][kind], r: i + t * 3 }; })} />}
    {children}</>;
};

/* ================================================================== the cords. The handle's centre is at `h` */
const ropeM = skin("#ffe9a8", { r: 0.6, fill: 0.35, rim: 0.4 }), redM = skin("#ff2038", { r: 0.2, coat: 1.3, rim: 0.4, fill: 0.22 }), goldM = skin("#ffb81c", { r: 0.2, coat: 1.3, rim: 0.4, fill: 0.25 });
const tag = (txt: string, bg: string, fg: string) => once(() => { const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d")!; g.fillStyle = bg; g.fillRect(0, 0, 512, 256); g.strokeStyle = fg; g.lineWidth = 18; g.strokeRect(16, 16, 480, 224); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 128px Inter, sans-serif"; g.fillText(txt, 256, 138); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return skin("#ffffff", { map: t, r: 0.6, fill: 0.4, side: THREE.DoubleSide }); });
const starT = tag("STARS", "#fff4de", "#d8102c"), sunT = tag("SUN", "#ffd21a", "#1b1420"), PL = new THREE.PlaneGeometry(1, 1);
export const Cord: React.FC<{ t: number; h: V3; sun?: boolean; s?: number; label?: boolean }> = ({ t, h, sun, s = 1, label = true }) => {
  const top: V3 = [sun ? h[0] : 0, 34, h[2] - 4], w = 0.10 * Math.sin(t * 2.1 + (sun ? 2 : 0));
  return <><Sweep pts={[h, [h[0] + (top[0] - h[0]) * 0.02, h[1] + 1.2, h[2] - 0.06], [(h[0] + top[0]) / 2, 14, h[2] - 1.6], top]} r={[0.028 * s, 0.05, 0]} m={ropeM} seg={30} />
    <group position={h} scale={s}><mesh geometry={MID} material={sun ? goldM : redM} scale={[0.115, 0.15, 0.115]} castShadow /><mesh geometry={MID} material={ropeM} position={[0, 0.14, 0]} scale={[0.06, 0.05, 0.06]} /><mesh geometry={MID} material={ropeM} position={[0, -0.15, 0]} scale={[0.05, 0.04, 0.05]} />
      <group visible={label} position={[0, 0.22, 0.05]} rotation={[0.08, w * 2, w]}><mesh geometry={PL} material={sun ? sunT() : starT()} position={[0.27, 0.10, 0]} scale={[0.46, 0.23, 1]} castShadow /></group></group></>;
};

/* ================================================================== beards. In his body space, k = 0..1 */
const beardM = skin("#f6f2ea", { r: 0.95, sheen: "#ffffff", rim: 0.5, fill: 0.24 });
const beardL = skin("#e4ddd0", { r: 0.95, sheen: "#ffffff", rim: 0.5, fill: 0.2 });
export const Beard: React.FC<{ k: number; t?: number; at?: V3; rx?: number; s?: number }> = ({ k, t = 0, at = [0, -0.23, 0.40], rx = 0, s = 1 }) => (k < 0.02 ? null : <group position={at} rotation={[rx, 0, 0]} scale={s}>
  {[-1, 1].map((d) => <group key={d}><mesh geometry={MID} material={beardM} position={[d * 0.075, 0.135, 0.055]} rotation={[0, 0, d * -0.35]} scale={[0.10, 0.04, 0.05]} /><mesh geometry={MID} material={beardM} position={[d * 0.17, 0.05, -0.01]} scale={[0.07, 0.10, 0.06]} /></group>)}
  {[-3, -2, -1, 0, 1, 2, 3].map((q) => { const L = 0.10 + 0.74 * k - 0.035 * q * q * (0.4 + k), w = (u: number) => 0.035 * u * Math.sin(t * 2.4 + u * 3 + q * 0.4), x = q * 0.062; return <Sweep key={q} pts={[[x * 1.1, 0.06, 0.035 - 0.008 * q * q], [x * 1.15 + w(0.3), -0.04 - L * 0.28, 0.075 - 0.006 * q * q], [x * 0.75 + w(0.7), -0.05 - L * 0.65, 0.085], [x * 0.25 + w(1), -0.06 - L, 0.06 + 0.02 * k]]} r={[0.062 + 0.018 * k, 0.012, 0.02]} m={q % 2 ? beardM : beardL} seg={16} />; })}</group>);

/* ================================================================== a torch and its beam */
const beamM = once(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, uniforms: { uK: { value: 1 } }, vertexShader: `varying vec2 u; varying vec3 n,e; void main(){ u=uv; vec4 m=modelViewMatrix*vec4(position,1.0); n=normalize(normalMatrix*normal); e=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`, fragmentShader: `varying vec2 u; varying vec3 n,e; uniform float uK; void main(){ float f=pow(abs(dot(normalize(n),normalize(e))),1.6); gl_FragColor=vec4(vec3(1.0,0.90,0.62)*f*(0.012+0.20*pow(u.y,2.2))*uK,1.0); }` }));
const CONEB = (() => { const g = new THREE.CylinderGeometry(0.07, 1, 1, 28, 1, true); g.translate(0, -0.5, 0); return g; })();
const canM = skin("#2f3a4a", { r: 0.4, coat: 0.8, rim: 0.4 }), lensM = skin("#fff6d0", { r: 0.2, fill: 1.2 });
export const Torch: React.FC<{ from: V3; to: V3; k?: number; w?: number }> = ({ from, to, k = 1, w = 0.55 }) => {
  const d = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
  return <group position={from} quaternion={q}><mesh geometry={TUBE} material={canM} position={[0, 0.10, 0]} scale={[0.045, 0.22, 0.045]} castShadow /><mesh geometry={TUBE} material={canM} position={[0, -0.02, 0]} scale={[0.07, 0.07, 0.07]} />{k > 0 && <><mesh geometry={MID} material={lensM} position={[0, -0.055, 0]} scale={[0.06, 0.02, 0.06]} /><mesh geometry={CONEB} material={beamM()} position={[0, -0.05, 0]} scale={[w, L * 1.1, w]} renderOrder={70} onBeforeRender={() => { beamM().uniforms.uK.value = k; }} /></>}</group>;
};

/* ================================================================== the light that had already left: little commuters with suitcases */
const caseG = once(() => { const T = new Toy(), B = "#8a4a22"; T.add(bev(0.34, 0.25, 0.12, 0.03), tf([0, -0.17, 0]), B, G1); T.add(bev(0.35, 0.04, 0.125, 0.01), tf([0, -0.12, 0]), "#f2c14a", G1); for (const s of [-1, 1]) T.add(bev(0.03, 0.26, 0.13, 0.01), tf([s * 0.10, -0.17, 0]), "#5a2c12", G0); T.bar([-0.06, -0.04, 0], [0.06, -0.04, 0], 0.014, "#5a2c12", G0); T.add(bev(0.13, 0.08, 0.01, 0.004), tf([0.02, -0.21, 0.065], 1, [0, 0, 0.1]), "#fff4de", G0); return T.geo(); });
export const Ray: React.FC<{ t: number; at: V3; ry: number; s?: number; i?: number; hat?: boolean; open?: number; look?: [number, number]; run?: number }> = ({ t, at, ry, s = 1, i = 0, hat, open = 0.3, look = [0, 0], run = 1 }) => {
  const st = t * 17 + i * 1.7, y = 0.06 * Math.abs(Math.sin(st));
  return <group position={at} rotation={[0, ry, 0]} scale={s}><AirPuffs glow max={6} list={[{ p: [0, 0.8, -0.2], s: 1.25, o: 0.55, c: "#ffd76a" }, { p: [0, 0.8, 0.1], s: 0.8, o: 0.35, c: "#fff3c0" }]} />
    <Hero t={t + i} b={{ p: [0, y, 0], rx: 0.18 * run, rz: 0.05 * Math.sin(st), sq: 1 + 0.05 * Math.sin(st * 2) }} color="#ffd84a" pose={{ run, stride: st, high: 0.7, noLeaf: true, look, smile: 0.7, open, shoe: "#ff8a1a", brow: 0.3 }} held={<Toys g={caseG()} max={1} fill={(set) => set(tf([0, -0.04, 0], 0.95), NOA, NOA)} />}
      hat={hat ? <group position={[0, 0.42, 0]} rotation={[-0.1, 0, 0.1]}><mesh geometry={TUBE} material={canM} position={[0, 0.10, 0]} scale={[0.17, 0.20, 0.17]} /><mesh geometry={TUBE} material={canM} position={[0, 0.01, 0]} scale={[0.27, 0.025, 0.27]} /></group> : undefined} /></group>;
};
/** the star itself, switched off: a big dark bulb having a nap. a = seconds since */
const deadM = skin("#4a4460", { r: 0.75, rim: 0.7, fill: 0.10, bumpK: 1 }), lidM = skin("#1a1426", { r: 0.6 }), brassM = skin("#c8963c", { r: 0.25, coat: 1.2, rim: 0.4, metal: 0.2 });
export const DeadStar: React.FC<{ t: number; at: V3; R: number }> = ({ t, at, R }) => <group position={at} scale={R} rotation={[0, 0, 0.05 * Math.sin(t * 1.4)]}><mesh geometry={BALL} material={deadM} />
  <mesh geometry={TUBE} material={brassM} position={[0, 1.05, 0]} scale={[0.36, 0.34, 0.36]} />{[0, 1, 2].map((i) => <mesh key={i} geometry={TUBE} material={lidM} position={[0, 0.96 + 0.10 * i, 0]} rotation={[0.08, 0, 0.08]} scale={[0.385, 0.025, 0.385]} />)}
  {[-1, 1].map((d) => <Sweep key={d} pts={[[d * 0.17, 0.12, 0.985], [d * 0.21, 0.04, 0.985], [d * 0.31, 0.0, 0.965], [d * 0.41, 0.03, 0.925], [d * 0.46, 0.10, 0.89]]} r={0.026} m={lidM} seg={24} />)}<mesh geometry={MID} material={lidM} position={[0, -0.28, 0.955]} scale={[0.09 + 0.02 * Math.sin(t * 2.2), 0.09 + 0.03 * Math.sin(t * 2.2), 0.04]} /></group>;
export const Glow: React.FC<{ at: V3; s: number; o: number; c?: string }> = ({ at, s, o, c = "#ffdf8a" }) => <AirPuffs glow max={2} list={[{ p: at, s, o, c }]} />;
/* planets to run past */
const plM = [skin("#e8a05a", { r: 0.7, fill: 0.2, rim: 0.5, paint: `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.86,.62),smoothstep(.2,.8,.5+.5*sin(vO.y*13.+sin(vO.x*4.)*.6)));` }), skin("#4aa8d8", { r: 0.6, fill: 0.2, rim: 0.6, paint: `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.95,1.),smoothstep(.55,.9,.5+.5*sin(vO.y*8.+vO.x*3.)));` }), skin("#d8607a", { r: 0.8, fill: 0.2, rim: 0.5 })], ringM = skin("#f2d9a8", { r: 0.6, fill: 0.3, side: THREE.DoubleSide }), RINGG = new THREE.RingGeometry(1.35, 2.1, 60);
export const Planet: React.FC<{ at: V3; R: number; k: number; ring?: boolean; t: number }> = ({ at, R, k, ring: rg, t }) => <group position={at} rotation={[0.35, t * 0.2, 0.25]} scale={R}><mesh geometry={DOT} material={plM[k % 3]} />{rg && <mesh geometry={RINGG} material={ringM} rotation={[PI / 2, 0, 0]} />}</group>;
const signT2 = once(() => { const c = document.createElement("canvas"); c.width = 1024; c.height = 384; const g = c.getContext("2d")!; g.fillStyle = "#1d7a4c"; g.fillRect(0, 0, 1024, 384); g.strokeStyle = "#ffffff"; g.lineWidth = 20; g.strokeRect(22, 22, 980, 340); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 150px Inter, sans-serif"; g.fillText("EARTH", 512, 125); g.font = "900 128px Inter, sans-serif"; g.fillStyle = "#ffe04a"; g.fillText("4 YEARS  →", 512, 275); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return skin("#ffffff", { map: t, r: 0.6, fill: 0.55 }); });
export const Sign: React.FC<{ at: V3; ry?: number; s?: number }> = ({ at, ry = 0, s = 1 }) => <group position={at} rotation={[0, ry, 0]} scale={s}>{[-0.7, 0.7].map((x) => <mesh key={x} geometry={TUBE} material={canM} position={[x, -0.6, -0.05]} scale={[0.05, 2.4, 0.05]} />)}<mesh geometry={PL} material={signT2()} position={[0, 0.9, 0]} scale={[2.6, 0.98, 1]} /></group>;
/** ring of dust when he lands */
export const Thud: React.FC<{ a: number; at: V3; c?: string; n?: number; w?: number }> = ({ a, at, c = "#cfe0b0", n = 18, w = 0.9 }) => (a <= 0 || a > 0.6 ? null : <AirPuffs max={n} list={Array.from({ length: n }).map((_, i) => { const u = a / 0.6, th = (i / n) * TAU; return { p: [at[0] + (0.2 + w * u) * Math.cos(th), at[1] + 0.08 + 0.12 * u, at[2] + (0.2 + 0.7 * w * u) * Math.sin(th)] as V3, s: 0.08 + 0.16 * u, o: 0.5 * (1 - u), c, r: i }; })} />);
void ORB; void ring;
