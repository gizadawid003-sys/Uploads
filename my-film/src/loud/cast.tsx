/* LOUD: the Sun and its enormous voice, Pip's house with a bath left running, ear defenders, a bath that goes for a drive, a flood. */
import React from "react";
import * as THREE from "three";
import { V3, clamp01, hash, lerp, lerpV, smooth } from "../kit";
import { AirPuffs, BEAD, BUSHLET, CUBE, DAY, FLOWERS, Mood, NOA, ORB, TUBE, Toy, Toys, bev, grid, once, rgb, tf } from "../list/outside";
import { DOT, MID, Sweep, skin } from "../tall/cast";
import { BURST } from "./timeline";
const PI = Math.PI, TAU = PI * 2;
type T4 = [number, number, number, number];
const G1: T4 = [0, 0, 0.9, 0], G0: T4 = [0, 0, 0.35, 0];

/* ================================================================== light */
export const GOLD: Mood = { ...DAY, zen: "#2f86dc", mid: "#8ecbf0", hor: "#ffe9b4", glow: "#ffd98a", sun: [0, 0.27, -0.96], cb: "#d9c2b0", ca: "#fff6de", col: "#ffd9a0", kI: 2.9, sky: "#d6e2ff", gnd: "#d09a62", hI: 1.05, fog: "#f0dcae", fd: 0.0062 };
export const SET: Mood = { ...GOLD, zen: "#3a4a9c", mid: "#c77a9a", hor: "#ff9a54", glow: "#ff7a2c", sun: [0, 0.08, -1], ca: "#ffb68a", cb: "#8a5a90", col: "#ffa668", kI: 2.3, sky: "#d0b0e0", gnd: "#a06a58", fog: "#e89a70", hI: 1.0 };
export const NIGHT: Mood = { ...DAY, zen: "#08123c", mid: "#1c3678", hor: "#5a72b8", glow: "#8aa0e0", sun: [0.3, -0.1, -0.95], cover: 0, stars: 1, ca: "#7f8fc8", cb: "#22306a", key: [0.45, 0.85, 0.35], col: "#b4c4ff", kI: 1.55, sky: "#93a6ec", gnd: "#5a5270", hI: 1.15, env: 0.42, fog: "#33488c", fd: 0.010, rim: "#2a3a78" };
const cA = new THREE.Color(), cB = new THREE.Color();
export const mix = (a: Mood, b: Mood, k: number): Mood => { if (k <= 0) return a; if (k >= 1) return b; const o = {} as Record<string, unknown>; for (const n of Object.keys(a) as (keyof Mood)[]) { const x = a[n], y = b[n]; o[n] = typeof x === "number" ? lerp(x, y as number, k) : typeof x === "string" ? "#" + cA.set(x).lerp(cB.set(y as string), k).getHexString() : lerpV(x as V3, y as V3, k); } return o as Mood; };
/** u = how far up the Sun is */
export const moodAt = (u: number): Mood => (u > 0.5 ? mix(SET, GOLD, smooth((u - 0.5) / 0.5)) : mix(NIGHT, SET, smooth(u / 0.5)));

/* ================================================================== the Sun: a boiling disc with a face, and the rings of its voice. The plane is 6 radii wide */
const sunM = once(() => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { uT: { value: 0 }, uOpen: { value: 1 }, uLid: { value: 0 }, uRing: { value: 1 }, uRed: { value: 0 }, uLook: { value: 0 } },
  vertexShader: `varying vec2 v; void main(){ v=(uv-0.5)*6.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `varying vec2 v; uniform float uT,uOpen,uLid,uRing,uRed,uLook;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float fb(vec2 p){ return 0.5*n(p)+0.28*n(p*2.1+3.0)+0.15*n(p*4.3+7.0)+0.07*n(p*8.7); }
    float el(vec2 p, vec2 c, vec2 r){ return length((p-c)/r); }
    void main(){ float a=atan(v.y,v.x), sh=uOpen*0.012*sin(uT*47.0); float r=length(v)*(1.0+sh);
      float fl=0.10*fb(vec2(a*2.2+3.0,uT*1.3))+0.14*pow(n(vec2(a*3.5,uT*1.9)),3.0)*(0.5+uOpen); float edge=1.0+fl*(0.5+0.5*uOpen);
      vec3 col=vec3(0.0); float al=0.0;
      // glow
      float g=exp(-max(0.0,r-1.0)*2.6); col=mix(vec3(1.0,0.80,0.34),vec3(1.0,0.42,0.16),uRed); al=g*0.62;
      // rings of sound
      float w=fract(r*1.25-uT*1.55), band=smoothstep(0.0,0.10,w)*smoothstep(0.34,0.16,w); float rk=band*uRing*smoothstep(1.05,1.25,r)*smoothstep(2.95,1.5,r); col=mix(col,vec3(1.0,0.97,0.82),rk*0.85); al=max(al,rk*0.62);
      float fr=smoothstep(edge+0.02,edge-0.02,r); vec3 fire=mix(vec3(1.0,0.50,0.06),vec3(1.0,0.80,0.20),smoothstep(edge,0.95,r)); fire=mix(fire,vec3(1.0,0.30,0.08),uRed*0.6); col=mix(col,fire,fr); al=max(al,fr);
      float d=smoothstep(1.0,0.985,r);
      if(d>0.0){ vec2 q=v*(1.0+0.25*r*r); float b=fb(q*2.6+vec2(uT*0.35,-uT*0.22)+0.8*fb(q*3.0-uT*0.3)); vec3 c=mix(vec3(1.0,0.56,0.08),vec3(1.0,0.86,0.30),smoothstep(0.25,0.72,b)); c=mix(c,vec3(1.0,0.96,0.66),smoothstep(0.62,0.85,b)*0.6); c*=mix(1.06,0.86,smoothstep(0.5,1.0,r)); c=mix(c,c*vec3(1.0,0.62,0.42),uRed);
        vec2 p=v; vec3 dk=vec3(0.30,0.08,0.05);
        // cheeks
        for(int i=0;i<2;i++){ float s=i==0?-1.0:1.0; float ck=el(p,vec2(s*0.60,-0.06),vec2(0.17,0.11)); c=mix(c,vec3(1.0,0.36,0.16),0.55*smoothstep(1.0,0.5,ck));
          // eyes: wide open, or happily shut
          vec2 e=vec2(s*0.34,0.24); float lid=smoothstep(0.3,0.7,uLid); float o=el(p,e,vec2(0.155,0.19)); vec3 ey=vec3(1.0,0.99,0.94); float pu=el(p,e+vec2(uLook*0.05,-0.035),vec2(0.075,0.095)); ey=mix(ey,dk*0.5,smoothstep(1.06,0.94,pu)); float hi=el(p,e+vec2(uLook*0.05-0.025,0.005),vec2(0.024,0.028)); ey=mix(ey,vec3(1.0),smoothstep(1.1,0.9,hi)); float wh=smoothstep(1.05,0.96,o)*(1.0-lid); float rim=smoothstep(1.20,1.10,o)*(1.0-lid); c=mix(c,dk,rim*0.85); c=mix(c,ey,wh);
          float arc=abs(length((p-e-vec2(0.0,-0.02))*vec2(1.0,1.15))-0.14); c=mix(c,dk,smoothstep(0.034,0.022,arc)*step(p.y,e.y-0.01)*lid);
          float bx=(p.x-e.x)*s, by=p.y-(e.y+0.30+0.05*uOpen-bx*0.30-bx*bx*0.9); c=mix(c,dk,smoothstep(0.040,0.028,abs(by))*smoothstep(0.17,0.15,abs(bx))); }
        // the mouth: a small smile, or a hole you could lose a town in
        float mo=clamp(uOpen,0.0,1.0); vec2 mc=vec2(0.0,-0.30-0.05*mo); vec2 mr=vec2(mix(0.16,0.34,mo),mix(0.02,0.34+0.02*sin(uT*31.0),mo)); float m=el(p,mc,mr); c=mix(c,dk*0.8,smoothstep(1.10,1.02,m)*step(0.04,mo)); c=mix(c,vec3(0.42,0.05,0.06),smoothstep(1.0,0.94,m)*step(0.04,mo)); float tg=el(p,mc+vec2(0.0,-mr.y*0.72),vec2(mr.x*0.72,mr.y*0.52)); c=mix(c,vec3(1.0,0.36,0.34),smoothstep(1.03,0.97,tg)*smoothstep(1.0,0.95,m)*step(0.2,mo)); float te=el(p,mc+vec2(0.0,mr.y*1.02),vec2(mr.x*0.62,mr.y*0.26)); c=mix(c,vec3(1.0,0.99,0.94),smoothstep(1.04,0.96,te)*smoothstep(1.0,0.95,m)*step(0.3,mo));
        float sm=abs(p.y+0.24-1.1*p.x*p.x); c=mix(c,dk,smoothstep(0.034,0.022,sm)*smoothstep(0.24,0.22,abs(p.x))*(1.0-step(0.04,mo)));
        col=mix(col,c,d); }
      al*=smoothstep(3.0,2.6,r); gl_FragColor=vec4(pow(max(col,vec3(0.0)),vec3(1.9)),al);
      #include <colorspace_fragment>
    }`,
}));
const PL = new THREE.PlaneGeometry(1, 1);
/** u = 1 up, 0 behind the hill; open = how hard it is singing; lid = eyes shut */
export const Sun: React.FC<{ t: number; u?: number; open?: number; lid?: number; ring?: number; look?: number; R?: number; at?: V3 }> = ({ t, u = 1, open = 1, lid = 0, ring = 1, look = 0, R = 39, at = [1, 58, -150] }) => {
  const m = sunM(); const set = () => { const q = m.uniforms; q.uT.value = t; q.uOpen.value = open; q.uLid.value = lid; q.uRing.value = ring; q.uRed.value = 1 - smooth((u - 0.35) / 0.6); q.uLook.value = look; }; set();
  return <mesh geometry={PL} material={m} onBeforeRender={set} position={[at[0], at[1] - 84 * (1 - u), at[2]]} scale={[R * 6, R * 6, 1]} renderOrder={60} frustumCulled={false} />;
};

/* ================================================================== the front of Pip's house. Local: front +z, door on the left, bathroom window on the right */
const frontG = once(() => {
  const T = new Toy(), W = "#9fd0e8", F = "#fff6e4", WX = 0.56, WY = 1.42, ww = 0.56, wh = 0.50;
  T.add(bev(0.98, 2.7, 0.34, 0.03), tf([-0.86, 1.35, 0]), W, G0); T.add(bev(0.42, 2.7, 0.34, 0.03), tf([WX + ww + 0.19, 1.35, 0]), W, G0); T.add(bev(1.5, 0.92, 0.34, 0.03), tf([0.42, 0.45, 0]), W, G0); T.add(bev(1.5, 0.80, 0.34, 0.03), tf([0.42, 2.31, 0]), W, G0); T.add(bev(0.42, 1.1, 0.34, 0.03), tf([-0.20, 1.40, 0]), W, G0);
  // bathroom behind the glass
  T.add(bev(1.4, 1.3, 0.04, 0.01), tf([WX, WY, -0.16]), "#ffe6b8", G0); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) T.add(bev(0.23, 0.23, 0.02, 0.01), tf([WX - 0.5 + i * 0.25, WY - 0.40 + j * 0.25, -0.13]), (i + j) % 2 ? "#ffd0dc" : "#fff4e6", G1);
  for (const s of [-1, 1]) { T.add(bev(0.09, 1.16, 0.12, 0.02), tf([WX + s * (ww + 0.02), WY, 0.19]), F, G1); T.add(bev(1.30, 0.09, 0.12, 0.02), tf([WX, WY + s * (wh + 0.05), 0.19]), F, G1); }
  T.add(bev(1.42, 0.07, 0.24, 0.02), tf([WX, WY - wh - 0.11, 0.24]), F, G1);
  for (let i = 0; i < 9; i++) { const x = WX - 0.56 + i * 0.14; T.add(BUSHLET[i % 3], tf([x, WY - wh - 0.18, 0.30], [0.09, 0.08, 0.08]), "#4f8a4c", [0, 0, 0, 2]); T.add(BEAD, tf([x + 0.03, WY - wh - 0.13, 0.37], 0.034), FLOWERS[i % 5], G0); }
  // door frame, step, lamp, number, porch roof
  T.add(bev(0.10, 1.62, 0.14, 0.02), tf([-1.12, 0.81, 0.18]), F, G1); T.add(bev(0.10, 1.62, 0.14, 0.02), tf([-0.24, 0.81, 0.18]), F, G1); T.add(bev(1.02, 0.10, 0.16, 0.02), tf([-0.68, 1.64, 0.19]), F, G1); T.add(bev(1.1, 0.10, 0.44, 0.03), tf([-0.68, 0.03, 0.34]), "#b9a994", G0); T.add(bev(0.8, 1.56, 0.02, 0.01), tf([-0.68, 0.8, 0.175]), "#1b2230", G0);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 15; i++) T.add(bev(0.19, 0.05, 0.24, 0.02), tf([-1.33 + i * 0.19 + (j % 2) * 0.05, 2.62 + j * 0.10, 0.34 - j * 0.14], 1, [0.6, 0, 0]), ["#e8622e", "#d9552a", "#f0763c"][(i + j) % 3], G0);
  T.add(BEAD, tf([-0.68, 1.86, 0.26], [0.07, 0.09, 0.07]), "#fff0b0", G1); T.add(bev(0.2, 0.03, 0.16, 0.01), tf([-0.68, 1.96, 0.25]), "#2b2b36", G1);
  return T.geo();
});
const doorG = once(() => { const T = new Toy(), D = "#f2a51c"; T.add(bev(0.78, 1.54, 0.09, 0.03), tf(), D, G1); for (const y of [0.36, -0.34]) for (const x of [-0.18, 0.18]) T.add(bev(0.26, 0.5, 0.04, 0.02), tf([x, y, 0.045]), "#ffc04a", G1); T.add(ORB, tf([0.29, -0.02, 0.09], 0.05), "#fff4d0", G1); T.add(bev(0.3, 0.06, 0.03, 0.01), tf([0, -0.02, 0.06]), "#fff4d0", G1); return T.geo(); });
const watM = skin("#38a8f0", { r: 0.08, coat: 1.3, rim: 0.5, fill: 0.32, opacity: 0.82 }), watD = skin("#2f9cec", { r: 0.08, coat: 1.3, rim: 0.4, fill: 0.34 }), glassM = skin("#dff4ff", { r: 0.03, coat: 1.6, rim: 0.7, fill: 0.1, opacity: 0.16 }), litM = skin("#ffe2a0", { r: 0.5, fill: 0.75, opacity: 0.4 }), foamM = skin("#ffffff", { r: 0.5, fill: 0.35 });
const duckG = once(() => { const T = new Toy(), Y = "#ffd21a"; T.add(ORB, tf([0, 0.07, 0], [0.13, 0.09, 0.17]), Y, G1); T.add(ORB, tf([0, 0.21, 0.09], 0.095), Y, G1); T.add(ORB, tf([0, 0.12, -0.17], [0.05, 0.05, 0.08], [0.7, 0, 0]), Y, G1); T.add(ORB, tf([0, 0.195, 0.19], [0.055, 0.022, 0.05]), "#ff7a1a", G1); for (const s of [-1, 1]) { T.add(BEAD, tf([s * 0.045, 0.24, 0.165], 0.022), "#16121a", [0, 0, 1.4, 0]); T.add(ORB, tf([s * 0.12, 0.09, -0.01], [0.03, 0.055, 0.10]), "#f5b800", G1); } return T.geo(); });
export const Duck: React.FC<{ at: V3; ry?: number; rz?: number; s?: number }> = ({ at, ry = 0, rz = 0, s = 1 }) => <group position={at} rotation={[0, ry, rz]} scale={s}><Toys g={duckG()} max={1} fill={(set) => set(tf(), NOA, NOA)} /></group>;
const fishG = once(() => { const T = new Toy(), O = "#ff7a2a"; T.add(ORB, tf([0, 0, 0], [0.12, 0.08, 0.05]), O, G1); T.add(ORB, tf([-0.14, 0.03, 0], [0.06, 0.045, 0.012], [0, 0, -0.6]), "#ffb03c", G1); T.add(ORB, tf([-0.14, -0.03, 0], [0.06, 0.045, 0.012], [0, 0, 0.6]), "#ffb03c", G1); for (const s of [-1, 1]) { T.add(BEAD, tf([0.07, 0.02, s * 0.042], [0.028, 0.03, 0.014]), "#ffffff", G1); T.add(BEAD, tf([0.076, 0.02, s * 0.054], [0.014, 0.016, 0.008]), "#120c10", G1); } return T.geo(); });
/** k = water level in the window 0..1; night = lamp on; shake = how hard the door is trying; open = seconds since it burst */
export const Front: React.FC<{ t: number; at: V3; ry?: number; k: number; night?: number; shake?: number; drip?: number }> = ({ t, at, ry = PI / 2, k, night = 0, shake = 0, drip = 0 }) => {
  const WX = 0.56, WY = 1.42, H = 1.0, h = H * k, top = WY - 0.5 + h, wob = 0.012 * Math.sin(t * 3), a = t - BURST, fly = Math.max(0, a), sk = shake * Math.sin(t * 74);
  return <group position={at} rotation={[0, ry, 0]}>
    <Toys g={frontG()} max={1} fill={(set) => set(tf(), NOA, NOA)} />
    <mesh geometry={PL} material={litM} position={[WX, WY, 0.0]} scale={[1.14, 1.02, 1]} visible={night > 0.05} />
    <mesh geometry={CUBE} material={watM} position={[WX, WY - 0.5 + h / 2, 0.02]} scale={[1.13, h, 0.2]} />
    {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} geometry={DOT} material={foamM} position={[WX - 0.5 + i * 0.2, Math.min(top + wob * Math.sin(i * 2), WY + 0.5), 0.06]} scale={[0.07 + 0.03 * hash(i), 0.028, 0.05]} />)}
    {a < 0 && <Duck at={[WX - 0.12 + 0.16 * Math.sin(t * 0.7), Math.min(top - 0.03 + wob, WY + 0.27), 0.05]} ry={0.5 + 0.5 * Math.sin(t * 0.9)} rz={0.12 * Math.sin(t * 2.6)} s={0.95} />}
    {k > 0.45 && <group position={[WX + 0.30 * Math.sin(t * 1.5), WY - 0.5 + h * 0.42 + 0.05 * Math.sin(t * 2), 0.09]} rotation={[0, Math.cos(t * 1.5) > 0 ? 0 : PI, 0.15 * Math.sin(t * 9)]}><Toys g={fishG()} max={1} fill={(set) => set(tf(), NOA, NOA)} /></group>}
    {[0, 1, 2, 3, 4, 5, 6].map((i) => { const u = (t * 0.7 + hash(i)) % 1; return u * h < h - 0.05 ? <mesh key={i} geometry={DOT} material={foamM} position={[WX - 0.45 + 0.9 * hash(i * 3), WY - 0.48 + u * h, 0.10]} scale={0.012 + 0.014 * hash(i * 7)} /> : null; })}
    <mesh geometry={PL} material={glassM} position={[WX, WY, 0.17]} scale={[1.14, 1.02, 1]} />
    <mesh geometry={PL} material={foamM} position={[WX - 0.36, WY + 0.22, 0.175]} rotation={[0, 0, -0.7]} scale={[0.32, 0.035, 1]} />
    {a < 0.5 && <group position={[-0.68 + 0.4 * fly * 3 + sk * 0.012, 0.86 + sk * 0.006 + (a > 0 ? 2.2 * fly - 1.5 * fly * fly : 0), 0.215 + 5.5 * fly]} rotation={[-7 * fly, 0.06 * shake + 2 * fly, sk * 0.015 + 5 * fly]}><Toys g={doorG()} max={1} fill={(set) => set(tf(), NOA, NOA)} /></group>}
    {drip > 0 && a < 0 && <>
      {Array.from({ length: 9 }).map((_, i) => { const x = -1.02 + i * 0.085; return <Sweep key={i} pts={[[x, 0.10, 0.24], [x + 0.01, 0.085 + 0.02 * drip * Math.sin(t * 20 + i), 0.40], [x + 0.03, 0.03, 0.62 + 0.25 * drip]]} r={0.026 * drip} m={watM} seg={8} />; })}
      {shake > 0.2 && [[-0.68, 0.84, 0.02], [-1.06, 1.35, -0.1], [-0.30, 1.2, 0.12], [-0.50, 1.60, 0.05]].map((p, i) => <Sweep key={i} pts={[[p[0], p[1], 0.24], [p[0] + p[2] * 2, p[1] + 0.05, 0.24 + 0.20 * shake], [p[0] + p[2] * 4, p[1] - 0.25, 0.24 + 0.38 * shake], [p[0] + p[2] * 5, 0.05, 0.24 + 0.50 * shake]]} r={[0.02, 0.036]} m={watM} seg={14} />)}
    </>}
  </group>;
};
/** puddle on the ground */
export const Puddle: React.FC<{ at: V3; r: number }> = ({ at, r }) => (r <= 0 ? null : <><mesh geometry={MID} material={watM} position={at} scale={[r, 0.012, r * 0.75]} receiveShadow /><mesh geometry={MID} material={watM} position={[at[0] + r * 0.7, at[1], at[2] + r * 0.35]} scale={[r * 0.5, 0.012, r * 0.42]} /></>);

/* ================================================================== a bath, with feet, a tap and a shower. Local: length along x */
const tubG = once(() => {
  const T = new Toy(), W = "#ffffff";
  T.add(grid(40, 12, (u, v) => { const a = u * TAU, k = 0.70 + 0.30 * Math.sin(v * PI * 0.5) ** 0.6; return [0.92 * k * Math.cos(a), 0.14 + 0.50 * v + 0.04 * v * Math.cos(a) ** 2, 0.50 * k * Math.sin(a)]; }), tf(), "#ff8fb8", G1); T.add(grid(40, 12, (u, v) => { const a = -u * TAU, k = 0.70 + 0.30 * Math.sin(v * PI * 0.5) ** 0.6; return [0.88 * k * Math.cos(a), 0.18 + 0.46 * v + 0.04 * v * Math.cos(a) ** 2, 0.46 * k * Math.sin(a)]; }), tf(), W, G1);
  T.add(grid(48, 8, (u, v) => { const a = u * TAU, b = v * TAU; return [(0.91 + 0.045 * Math.cos(b)) * Math.cos(a), 0.65 + 0.04 * Math.cos(a) ** 2 + 0.045 * Math.sin(b), (0.49 + 0.045 * Math.cos(b)) * Math.sin(a)]; }), tf(), W, G1); T.add(ORB, tf([0, 0.16, 0], [0.62, 0.06, 0.34]), "#ff8fb8", G1);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { T.add(ORB, tf([x * 0.52, 0.07, z * 0.27], [0.07, 0.07, 0.07]), "#ffc93c", G1); T.bar([x * 0.46, 0.2, z * 0.23], [x * 0.53, 0.08, z * 0.28], 0.035, "#ffc93c", G1); }
  T.bar([0.95, 0.62, 0], [0.95, 0.98, 0], 0.035, "#ffc93c", G1); T.bar([0.95, 0.98, 0], [0.74, 0.98, 0], 0.035, "#ffc93c", G1); T.bar([0.74, 0.99, 0], [0.74, 0.90, 0], 0.032, "#ffc93c", G1); for (const z of [-1, 1]) T.add(TUBE, tf([0.95, 0.84, z * 0.12], [0.05, 0.04, 0.05], [PI / 2, 0, 0]), z > 0 ? "#e8265e" : "#2f8fff", G1);
  return T.geo();
});
export const Tub: React.FC<{ t: number; at: V3; ry?: number; rz?: number; rx?: number; children?: React.ReactNode }> = ({ t, at, ry = 0, rz = 0, rx = 0, children }) => <group position={at} rotation={[rx, ry, rz]}><Toys g={tubG()} max={1} fill={(set) => set(tf(), NOA, NOA)} /><mesh geometry={MID} material={watM} position={[0, 0.54, 0]} scale={[0.84, 0.03, 0.44]} />
  <Sweep pts={[[0.74, 0.90, 0], [0.74 + 0.01 * Math.sin(t * 30), 0.72, 0], [0.74, 0.54, 0]]} r={0.028} m={watD} seg={8} />
  {Array.from({ length: 16 }).map((_, i) => { const a = i * 2.4, r = Math.sqrt(hash(i)); return <mesh key={i} geometry={DOT} material={foamM} position={[0.72 * r * Math.cos(a), 0.57 + 0.03 * hash(i * 3), 0.36 * r * Math.sin(a)]} scale={0.07 + 0.07 * hash(i * 5)} />; })}{children}</group>;

/* ================================================================== the flood: a tongue of water with a rolling front. f = z of the front, from = z where it comes out */
export const Flood: React.FC<{ t: number; front: number; back?: number; w?: number; h?: number }> = ({ t, front, back = -1.9, w = 1.5, h = 0.42 }) => {
  const g = React.useMemo(() => { const q = new THREE.PlaneGeometry(1, 1, 24, 60); return q; }, []);
  const P = g.attributes.position as THREE.BufferAttribute, L = Math.max(0.01, front - back), k0 = clamp01((h - 0.13) / 0.14);
  for (let j = 0; j <= 60; j++) for (let i = 0; i <= 24; i++) { const u = i / 12 - 1, v = j / 60, z = back + L * v, lip = Math.exp(-((((v - 0.93) * L) / 0.5) ** 2)), y = (h * 0.45 + h * 0.75 * lip) * (1 - Math.abs(u) ** 3 * 0.75) * smooth(v < 0.985 ? 1 : (1 - v) / 0.015) + 0.05 * Math.sin(z * 5 - t * 13 + u * 3) + 0.035 * Math.sin(u * 7 + z * 3 + t * 9); P.setXYZ(j * 25 + i, u * w * (0.86 + 0.14 * Math.sin(z * 2 - t * 5)), Math.max(0.01, y), z + 0.12 * lip * (1 - Math.abs(u))); }
  P.needsUpdate = true; g.computeVertexNormals();
  return <><mesh geometry={g} material={flM} receiveShadow frustumCulled={false} />
    {Array.from({ length: 40 }).map((_, i) => { const u = hash(i) * 2 - 1, k = hash(i * 3), b = 0.5 + 0.5 * Math.sin(t * 9 + i * 2); return <mesh key={i} geometry={DOT} material={foamM} castShadow position={[u * w * 0.98, h * (0.20 + 0.9 * k * (1 - u * u * 0.7)) + 0.08 * b, front - 0.10 - 0.30 * (1 - k) - 0.35 * u * u + 0.05 * b]} scale={0.08 + 0.11 * hash(i * 5)} />; })}
    <AirPuffs max={50} list={Array.from({ length: 44 }).map((_, i) => { const q = (t * 1.8 + hash(i)) % 1, u = hash(i * 7) * 2 - 1; return { p: [u * w * 1.1, 0.3 + 0.9 * q - 0.8 * q * q + 0.2 * hash(i), front - 0.2 - 0.6 * hash(i * 3)] as V3, s: (0.06 + 0.12 * q) * k0, o: 0.45 * (1 - q) * k0, c: "#ffffff", r: i }; })} /></>;
};
const flM = skin("#36a6ee", { r: 0.07, coat: 1.4, rim: 0.4, fill: 0.26, side: THREE.DoubleSide });
/** blue blobs of water thrown out of the door. p0 -> spread, a seconds since */
export const Jet: React.FC<{ a: number; at: V3; dir?: V3; n?: number }> = ({ a, at, dir = [1, 0, 0], n = 60 }) => (a <= 0 ? null : <>{[-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((s, j) => { const L = Math.min(2.5 - 0.5 * Math.abs(s) + 0.3 * hash(j), 7.5 * a), q = Math.max(0, 1 - Math.max(0, a - 0.42) * 6); return q > 0.02 ? <Sweep key={`s${s}`} pts={Array.from({ length: 7 }).map((_, i) => { const u = i / 6; return [at[0] + L * u, Math.max(0.2, at[1] + 0.55 * (hash(j * 3) - 0.5) + 0.22 * Math.sin(j * 2.4) * u - 0.55 * u * u * L * 0.3 + 0.09 * Math.sin(u * 11 - a * 40 + s * 7) * u), at[2] + s * (0.18 + 0.50 * u) + 0.08 * Math.sin(u * 7 - a * 33 + s)] as V3; })} r={[0.15 * q, 0.10 * q, 0.05]} m={j % 2 ? watD : watM} seg={26} n={14} /> : null; })}{Array.from({ length: n }).map((_, i) => { const b = a - 0.5 * hash(i * 1.3); if (b <= 0 || b > 0.7) return null; const v = 5 + 2.5 * hash(i), up = 0.5 + 2.2 * hash(i * 3), sd = (hash(i * 7) - 0.5) * 1.9, y = at[1] + (hash(i * 5) - 0.5) * 1.2 + up * b - 5 * b * b; return <mesh key={i} geometry={DOT} material={i % 3 ? watD : foamM} castShadow position={[at[0] + dir[0] * v * b + dir[2] * sd * b, Math.max(0.08, y), at[2] + dir[2] * v * b + dir[0] * sd * b + (hash(i * 9) - 0.5) * 0.5]} scale={(i % 3 ? 0.07 : 0.12) * (0.6 + 0.9 * hash(i * 11))} />; })}</>);

/* ================================================================== ear defenders in his body space (radius 1). k = 0 above his head, 1 = on */
const cupM = skin("#ff2038", { r: 0.25, coat: 1.2, rim: 0.4, fill: 0.12 }), padM = skin("#2b2430", { r: 0.8, fill: 0.06 }), bandM = skin("#2b2430", { r: 0.4, coat: 0.6 });
export const Muffs: React.FC<{ k?: number }> = ({ k = 1 }) => { const w = lerp(1.35, 1.03, k), y = lerp(1.1, 0, k); return <group scale={0.5}><group position={[0, y, 0]}>{[-1, 1].map((s) => <group key={s} position={[s * w, 0.10, 0]} rotation={[0, 0, (s * PI) / 2]}><mesh geometry={MID} material={cupM} position={[0, -0.12, 0]} scale={[0.36, 0.24, 0.36]} castShadow /><mesh geometry={MID} material={padM} position={[0, 0.03, 0]} scale={[0.34, 0.12, 0.34]} /><mesh geometry={MID} material={foamM} position={[0, -0.33, 0]} scale={[0.13, 0.04, 0.13]} /></group>)}<Sweep pts={Array.from({ length: 11 }).map((_, i) => { const a = PI * (i / 10); return [(w + 0.12) * Math.cos(a), 0.2 + 1.06 * Math.sin(a), 0] as V3; })} r={0.06} m={bandM} seg={40} /></group></group>; };
/** a hat with nobody in it */
const hatG = once(() => new Toy().add(TUBE, tf([0, 0.10, 0], [0.13, 0.2, 0.13]), "#ffffff", [1, 0, 0.35, 0]).add(TUBE, tf([0, 0.01, 0], [0.22, 0.02, 0.22]), "#ffffff", [1, 0, 0.35, 0]).add(TUBE, tf([0, 0.045, 0], [0.135, 0.05, 0.135]), "#2b2230", G0).geo());
const tileG = once(() => new Toy().add(bev(0.2, 0.03, 0.28, 0.01), tf(), "#e8622e", G0).geo());
/** things the noise has knocked loose, flying at the camera */
export const Blown: React.FC<{ t: number; k: number }> = ({ t, k }) => (k <= 0 ? null : <>
  <Toys g={hatG()} max={8} fill={(set) => { for (let i = 0; i < 5; i++) { const u = (t * 0.55 + hash(i * 3)) % 1, x = (i % 2 ? 1 : -1) * (0.7 + 0.8 * hash(i)); set(tf([x, 1.2 + 1.2 * hash(i * 5) + 0.3 * Math.sin(u * 9 + i), -12 + 14 * u], 1.1, [u * 14 + i, u * 9, i]), NOA, rgb(["#2f8fff", "#e8265e", "#36c9b0", "#f2a51c", "#8a5ad8"][i])); } }} />
  <Toys g={tileG()} max={30} fill={(set) => { for (let i = 0; i < 24; i++) { const u = (t * 0.8 + hash(i * 1.7)) % 1, x = (i % 2 ? 1 : -1) * (0.9 + 1.4 * hash(i)); set(tf([x, 0.5 + 2.6 * hash(i * 5) + 0.2 * Math.sin(u * 8), -14 + 16.5 * u], 1, [u * 18 + i, u * 12, i]), NOA, NOA); } }} />
</>);
