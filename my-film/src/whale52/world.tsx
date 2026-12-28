/* Night ocean: aurora sky, a sea that mirrors it and glows where sound passes through, and the little boat. */
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { V3, clamp01, hash, smooth } from "../kit";
import { CYL, BALL, BOX, std } from "../kit/room";

export const CYAN = "#35f0e0";
const NOISE = `
float sq(float x){ return x*x; }
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p = fract(p*vec3(0.1031,0.1030,0.0973)); p += dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5; } return s; }
float fb2(vec2 p){ return 0.62*vn(p)+0.38*vn(mat2(1.6,1.2,-1.2,1.6)*p); }
`;
/* aurora by marching a few sheets up through the curtain, stars on a 3D grid, a moon */
const SKY = `
uniform vec3 zenith, horizon, moonD; uniform float aur, starK, moonK, st;
vec3 aurora(vec3 d, int n){
  if(d.y<0.015) return vec3(0.0);
  vec3 s = vec3(0.0); float fn=float(n);
  for(int i=0;i<n;i++){
    float k=(float(i)+0.5)/fn; float h=0.75+1.15*k;
    vec2 p=d.xz/(d.y+0.10)*h*0.62;
    p += 0.45*vec2(vn(p*0.8+vec2(st*0.10,0.0)), vn(p*0.8+vec2(4.0,st*0.08)));
    float r=clamp(1.0-abs(2.0*vn(vec2(p.x*0.85+p.y*0.28+st*0.03, p.y*0.35))-1.0),0.0,1.0);
    float ray=0.55+0.9*vn(vec2(p.x*9.0+st*0.35,p.y*1.6));
    float c=pow(r,13.0)*ray*1.35;
    vec3 col=mix(vec3(0.10,1.0,0.52),vec3(0.18,0.55,1.0),smoothstep(0.15,0.6,k)); col=mix(col,vec3(0.85,0.22,0.95),smoothstep(0.5,1.0,k));
    s += col*c*exp(-k*1.9);
  }
  return s*(5.0/fn)*smoothstep(0.015,0.16,d.y);
}
vec3 sky(vec3 d, int n, float star){
  float up=clamp(d.y,0.0,1.0);
  vec3 c=mix(horizon,zenith,pow(up,0.42));
  if(aur>0.001) c += aurora(d,n)*aur;
  if(star>0.0){
    float mw=exp(-sq(dot(d,normalize(vec3(0.75,0.45,0.35)))*3.2)); c += vec3(0.10,0.12,0.22)*mw*(0.4+0.9*fb2(d.xy*6.0+d.zz*4.0))*star*0.7;
    for(int k=0;k<2;k++){ float g=k==0?70.0:150.0; vec3 q=d*g; vec3 id=floor(q); float h=h31(id+float(k)*17.0);
      if(h>(k==0?0.985:0.975)){ vec3 f=fract(q)-0.5-0.5*(vec3(h31(id+3.0),h31(id+7.0),h31(id+11.0))-0.5); float tw=0.7+0.3*sin(st*(2.0+5.0*h31(id+5.0))+h*900.0);
        c += mix(vec3(0.75,0.85,1.0),vec3(1.0,0.86,0.7),h31(id+9.0))*smoothstep(0.17,0.02,length(f))*(k==0?2.4:0.9)*tw*star*smoothstep(0.0,0.12,d.y); } }
  }
  float m=dot(d,moonD); c += moonK*(vec3(1.0,0.96,0.86)*smoothstep(0.99905,0.9992,m)*2.6 + vec3(0.42,0.56,0.85)*(pow(max(m,0.0),220.0)*0.55+pow(max(m,0.0),18.0)*0.16));
  return c;
}
`;
export type SkyP = { zenith: string; horizon: string; aur: number; star: number; moon: V3; moonK: number };
export const NIGHT: SkyP = { zenith: "#0a1440", horizon: "#1d4a78", aur: 0.35, star: 1, moon: [-0.5, 0.34, -0.8], moonK: 1 };
const skyU = () => ({ zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, moonD: { value: new THREE.Vector3() }, aur: { value: 0 }, starK: { value: 1 }, moonK: { value: 1 }, st: { value: 0 } });
const setSkyU = (u: Record<string, THREE.IUniform>, s: SkyP, t: number) => {
  u.zenith.value.set(s.zenith); u.horizon.value.set(s.horizon); u.moonD.value.set(...s.moon).normalize(); u.aur.value = s.aur; u.starK.value = s.star; u.moonK.value = s.moonK; u.st.value = t;
};
export const NightSky: React.FC<{ t: number; s: SkyP }> = ({ t, s }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU(),
    vertexShader: `varying vec3 vP; void main(){ vP=normalize(position); vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0); gl_Position=p.xyww; }`,
    fragmentShader: `${NOISE}${SKY} varying vec3 vP; void main(){ gl_FragColor=vec4(sky(normalize(vP),14,starK),1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }), []);
  useEffect(() => () => m.dispose(), [m]);
  useLayoutEffect(() => setSkyU(m.uniforms, s, t));
  return <mesh material={m} renderOrder={-20} frustumCulled={false}><sphereGeometry args={[100, 48, 24]} /></mesh>;
};

/** what shiny things reflect at night: a warm lantern side, a cold sea side, aurora overhead */
export const NightEnv: React.FC<{ k?: number; warm?: number; cool?: number }> = ({ k = 0.6, warm = 1, cool = 1 }) => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const s = new THREE.Scene();
    const own: { dispose: () => void }[] = [];
    const add = (g: THREE.BufferGeometry, c: string, i: number, p: V3, side: THREE.Side = THREE.DoubleSide) => {
      const mt = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side }); const o = new THREE.Mesh(g, mt); o.position.set(...p); o.lookAt(0, 0, 0); s.add(o); own.push(g, mt);
    };
    add(new THREE.SphereGeometry(50, 24, 16), "#17305e", 0.9, [0, 0, 0], THREE.BackSide);
    add(new THREE.PlaneGeometry(30, 14), "#ffc58a", 5 * warm, [-16, 9, 22]);
    add(new THREE.PlaneGeometry(9, 26), "#fff1dc", 6 * warm, [20, 12, 18]);
    add(new THREE.PlaneGeometry(40, 9), "#37e8d0", 4 * cool, [-6, -14, 20]);
    add(new THREE.PlaneGeometry(50, 10), "#58ffc0", 1.4 * cool, [4, 26, -20]);
    add(new THREE.PlaneGeometry(12, 30), "#8f6bff", 3 * cool, [-28, 8, -12]);
    const rt = pm.fromScene(s, 0.03, 0.1, 200);
    scene.environment = rt.texture;
    return () => { scene.environment = null; rt.dispose(); pm.dispose(); own.forEach((o) => o.dispose()); };
  }, [gl, scene, warm, cool]);
  useLayoutEffect(() => { scene.environmentIntensity = k; });
  return null;
};

/* ---------- the sea ---------- */
const LEN = 1.7;
export const swell = (x: number, z: number, t: number, amp: number) => {
  const a = x / LEN, b = z / LEN, w = t / Math.sqrt(LEN);
  return amp * (0.5 * Math.sin(a * 0.8 + b * 0.35 + w * 1.5) + 0.32 * Math.sin((-a * 0.45 + b * 0.95) * 1.7 + w * 2.0 + 1.3) + 0.2 * Math.sin((a * 0.95 - b * 0.7) * 2.6 + w * 2.5 + 4.1));
};
const polar = (() => {
  const R = 170, A = 180, pos: number[] = [0, 0, 0], idx: number[] = [];
  for (let r = 1; r <= R; r++) for (let a = 0; a < A; a++) { const q = Math.pow(r / R, 3.3), th = (a / A) * Math.PI * 2; pos.push(Math.cos(th) * q, 0, Math.sin(th) * q); }
  for (let a = 0; a < A; a++) idx.push(0, 1 + ((a + 1) % A), 1 + a);
  for (let r = 1; r < R; r++) for (let a = 0; a < A; a++) { const i = 1 + (r - 1) * A + a, j = 1 + (r - 1) * A + ((a + 1) % A); idx.push(i, j, i + A, j, j + A, i + A); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return g;
})();
const NR = 7;
export type Ring = { c?: [number, number]; r: number; a: number; w: number };
export type SeaP = {
  t: number; s: SkyP; amp?: number; center?: V3; deep?: string; shallow?: string; haze?: number;
  rings?: Ring[]; lit?: number; litR?: number; litC?: [number, number]; // glowing plankton: whole sea, out to litR from litC
  pool?: { c: [number, number]; r: number; k: number }; // light around a point
  foam?: { c: [number, number]; r: number; k: number; h?: number };
  body?: { c: [number, number]; rx: number; rz: number; a: number; k: number }; // light from something huge below
  boat?: { at: V3; spin: number; k?: number } | null; clear?: number; clearR?: number; tint?: string;
};
export const GlowSea: React.FC<SeaP> = ({ t, s, amp = 0.09, center = [0, 0, 0], deep = "#04203f", shallow = "#0f6d8c", haze = 0.006, rings = [], lit = 0, litR = 1e4, litC = [0, 0], pool, foam, body, boat, clear = 0, clearR = 6, tint = CYAN }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: true,
    uniforms: { ...skyU(), t: { value: 0 }, amp: { value: 0 }, deep: { value: new THREE.Color() }, shallow: { value: new THREE.Color() }, tint: { value: new THREE.Color() }, haze: { value: 0 },
      rg: { value: Array.from({ length: NR }, () => new THREE.Vector4(0, 0, 0, 0)) }, rw: { value: new Array(NR).fill(1) }, lit: { value: 0 }, litR: { value: 1 }, litC: { value: new THREE.Vector2() },
      poC: { value: new THREE.Vector4() }, foC: { value: new THREE.Vector4() }, foH: { value: 0 }, bdC: { value: new THREE.Vector4() }, bdA: { value: new THREE.Vector2() }, bo: { value: new THREE.Vector4() }, clr: { value: new THREE.Vector2() } },
    vertexShader: `uniform float t, amp; uniform vec4 rg[${NR}]; uniform float rw[${NR}]; uniform vec4 foC; uniform float foH; varying vec3 vW;
      float swell(vec2 p){ vec2 q=p/${LEN.toFixed(2)}; float w=t/${Math.sqrt(LEN).toFixed(4)}; return amp*(0.5*sin(dot(q,vec2(0.80,0.35))+w*1.5)+0.32*sin(dot(q,vec2(-0.45,0.95))*1.7+w*2.0+1.3)+0.2*sin(dot(q,vec2(0.95,-0.70))*2.6+w*2.5+4.1)); }
      void main(){ vec4 w=modelMatrix*vec4(position,1.0); float d=length(w.xz-cameraPosition.xz); w.y+=swell(w.xz)*exp(-d/160.0);
        for(int i=0;i<${NR};i++){ float x=(length(w.xz-rg[i].xy)-rg[i].z)/rw[i]; w.y+=rg[i].w*0.05*rw[i]*exp(-x*x)*cos(x*1.6); }
        if(foH>0.0){ float q=length(w.xz-foC.xy)/foC.z; w.y+=foH*exp(-((q-0.85)*3.2)*((q-0.85)*3.2)); }
        vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${NOISE}${SKY}
      uniform float t, amp, haze, lit, litR, foH; uniform vec2 litC, bdA, clr; uniform vec3 deep, shallow, tint; uniform vec4 rg[${NR}]; uniform float rw[${NR}]; uniform vec4 poC, foC, bdC, bo; varying vec3 vW;
      float swell(vec2 p){ vec2 q=p/${LEN.toFixed(2)}; float w=t/${Math.sqrt(LEN).toFixed(4)}; return amp*(0.5*sin(dot(q,vec2(0.80,0.35))+w*1.5)+0.32*sin(dot(q,vec2(-0.45,0.95))*1.7+w*2.0+1.3)+0.2*sin(dot(q,vec2(0.95,-0.70))*2.6+w*2.5+4.1)); }
      float H(vec2 p,float d){ float h=swell(p)*exp(-d/160.0); h+=0.055*fbm(p*0.9+vec2(t*0.35,-t*0.25))*exp(-d/70.0); h+=0.018*fbm(p*3.6-vec2(t*0.6,t*0.5))*exp(-d/20.0);
        for(int i=0;i<${NR};i++){ if(rg[i].w<=0.001) continue; float x=(length(p-rg[i].xy)-rg[i].z)/rw[i]; h+=rg[i].w*0.05*rw[i]*exp(-x*x)*cos(x*1.6); } return h; }
      float spark(vec2 p){ vec2 i=floor(p), f=fract(p)-0.5; float h=h21(i); vec2 o=vec2(h21(i+3.1),h21(i+7.7))-0.5; return smoothstep(0.24,0.0,length(f-o*0.55))*step(0.55,h)*(0.55+0.45*sin(t*(3.0+4.0*h)+h*40.0)); }
      void main(){
        vec2 p=vW.xz;
        if(bo.w>0.02){ vec2 q=p-bo.xy; float c=cos(bo.z), s=sin(bo.z); q=vec2(c*q.x-s*q.y, s*q.x+c*q.y); q/=vec2(0.80,0.45)*bo.w; if(dot(q,q)<1.0) discard; }
        vec3 V=cameraPosition-vW; float d=length(V); V/=d;
        float e=max(0.02,d*0.0017); float h0=H(p,d), hx=H(p+vec2(e,0.0),d), hz=H(p+vec2(0.0,e),d);
        vec3 N=normalize(vec3(-(hx-h0)/e,1.0,-(hz-h0)/e)); if(!gl_FrontFacing) N=-N;
        float nv=max(dot(N,V),0.02); float F=0.02+0.98*pow(clamp(1.0-nv,0.0,1.0),5.0);
        vec3 R=reflect(-V,N); R.y=abs(R.y);
        vec3 refl=sky(normalize(R),5,0.0);
        float crest=clamp((swell(p)/max(amp,1e-4))*0.5+0.5,0.0,1.0);
        vec3 bodyC=mix(deep,shallow,0.10+0.30*crest*crest);
        // glowing plankton
        float n1=fbm(p*0.75+vec2(t*0.10,-t*0.07)), n2=vn(p*5.5+vec2(-t*0.4,t*0.3));
        float web=pow(clamp(1.0-abs(2.0*fb2(p*1.15+0.6*vec2(n1,n2))-1.0),0.0,1.0),5.0);
        float sp=spark(p*7.0)*exp(-d/16.0)+spark(p*2.7+5.0)*exp(-d/45.0);
        float g=0.0;
        for(int i=0;i<${NR};i++){ if(rg[i].w<=0.001) continue; float x=(length(p-rg[i].xy)-rg[i].z)/rw[i]; float back=x<0.0?0.45:1.0; g+=rg[i].w*exp(-x*x*back*back)*(0.42+0.55*web+0.5*n2+1.3*sp); }
        if(lit>0.0){ float m=1.0-smoothstep(litR*0.72,litR,length(p-litC)+2.5*(n1-0.5)); float edge=exp(-sq((length(p-litC)-litR*0.86)/(0.10*litR+0.4))); g+=lit*m*(0.05+0.95*web*(0.35+0.9*n1)+1.1*sp+0.22*crest*n2)+lit*0.6*edge*(0.3+n2); }
        if(poC.w>0.0){ float x=length(p-poC.xy)/poC.z; g+=poC.w*exp(-x*x*2.2)*(0.30+0.8*web+1.1*sp+0.4*n2); }
        if(bdC.w>0.0){ float c=cos(bdA.x), s=sin(bdA.x); vec2 q=p-bdC.xy; q=vec2(c*q.x-s*q.y,s*q.x+c*q.y); q/=vec2(bdC.z,bdA.y); q+=0.14*(vec2(n1,fbm(p*0.6-t*0.2))-0.5); float x=length(q); g+=bdC.w*(1.0-smoothstep(0.35,1.05,x))*(0.5+0.4*web+0.5*sp); }
        g=g*g/(g+0.22); vec3 glow=tint*g*0.95+vec3(0.7,1.0,0.95)*max(g-0.95,0.0)*0.45;
        vec3 c=mix(bodyC,refl,F);
        float ms=max(dot(R,moonD),0.0); c+=moonK*vec3(0.8,0.9,1.0)*(pow(ms,420.0)*7.0+pow(ms,36.0)*0.22);
        c+=glow;
        if(foC.w>0.0){ float x=length(p-foC.xy)/foC.z; float m=1.0-smoothstep(0.4,1.1,x); float fo=foC.w*smoothstep(0.78-0.7*m,1.02-0.55*m,n1*0.75+n2*0.45+0.1)*step(0.001,m); c=mix(c,mix(vec3(0.55,0.9,0.95),tint*1.5,0.35),clamp(fo,0.0,0.92)); }
        c=mix(c,horizon,1.0-exp(-d*haze));
        float al=1.0; if(clr.x>0.0){ float k=clr.x*(1.0-smoothstep(clr.y*0.6,clr.y,length(p-bo.xy))); al=mix(1.0,clamp(0.20+F*1.7+min(g,0.6),0.0,1.0),k); }
        gl_FragColor=vec4(c,al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), []);
  useEffect(() => () => m.dispose(), [m]);
  useLayoutEffect(() => {
    const u = m.uniforms; setSkyU(u, s, t);
    u.t.value = t; u.amp.value = amp; u.deep.value.set(deep); u.shallow.value.set(shallow); u.tint.value.set(tint); u.haze.value = haze;
    for (let i = 0; i < NR; i++) { const r = rings[i]; if (r) { u.rg.value[i].set(r.c?.[0] ?? 0, r.c?.[1] ?? 0, r.r, r.a); u.rw.value[i] = r.w; } else u.rg.value[i].set(0, 0, 0, 0); }
    u.lit.value = lit; u.litR.value = litR; u.litC.value.set(...litC);
    u.poC.value.set(pool?.c[0] ?? 0, pool?.c[1] ?? 0, pool?.r ?? 1, pool?.k ?? 0);
    u.foC.value.set(foam?.c[0] ?? 0, foam?.c[1] ?? 0, foam?.r ?? 1, foam?.k ?? 0); u.foH.value = foam?.h ?? 0;
    u.bdC.value.set(body?.c[0] ?? 0, body?.c[1] ?? 0, body?.rx ?? 1, body?.k ?? 0); u.bdA.value.set(body?.a ?? 0, body?.rz ?? 1);
    u.bo.value.set(boat?.at[0] ?? 0, boat?.at[2] ?? 0, boat?.spin ?? 0, boat ? boat.k ?? 1 : 0); u.clr.value.set(clear, clearR);
  });
  return <mesh geometry={polar} material={m} position={center} scale={2600} frustumCulled={false} renderOrder={2} />;
};

/* ---------- the rowing boat (long axis x, y = 0 is the waterline) ---------- */
const hull = (inn: number) => {
  const nu = 60, nv = 40, pos: number[] = [], col: number[] = [], idx: number[] = [];
  const a = new THREE.Color("#c8763a"), b = new THREE.Color("#8d4a22"), stripe = new THREE.Color("#f3ead6"), red = new THREE.Color("#d4382c"), c = new THREE.Color();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const x = -1 + (2 * i) / nu, v = -1 + (2 * j) / nv, X = x * 1.36 * inn;
    const w = 0.64 * (1 - Math.pow(Math.abs(x), 2.5)) * inn + 0.004, top = 0.42 + 0.2 * x * x, D = (0.54 - 0.16 * x * x) * inn;
    const an = (v * Math.PI) / 2, k = Math.pow(Math.max(0, Math.cos(an)), 0.62);
    pos.push(X, top - D * k, w * Math.sin(an));
    const pl = Math.floor(Math.abs(v) * 7);
    c.copy(a).lerp(b, 0.25 + 0.35 * (pl % 2) + 0.25 * hash(pl * 7 + Math.floor(i / 9)));
    if (inn === 1) { if (Math.abs(v) > 0.86) c.copy(stripe); else if (Math.abs(v) > 0.52) c.copy(red).multiplyScalar(0.85 + 0.15 * (pl % 2)); }
    if (Math.abs(((Math.abs(v) * 7) % 1) - 0.02) < 0.06) c.multiplyScalar(0.55);
    col.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * (nv + 1) + j; idx.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};
const rim = (sd: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 25 }).map((_, i) => { const x = -1 + i / 12; return new THREE.Vector3(x * 1.35, 0.425 + 0.2 * x * x, sd * (0.63 * (1 - Math.pow(Math.abs(x), 2.5)) + 0.002)); })), 80, 0.032, 10);
const WOOD = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.5, side: THREE.DoubleSide });
const RIM = std("#f0dcb4", 0.55), DARK = std("#3b2a22", 0.6), BRASS2 = std("#c99a3c", 0.3, 0.9);
const FLAME = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb14a").multiplyScalar(3.2) });
const LGLASS = new THREE.MeshPhysicalMaterial({ color: "#ffe2ae", transparent: true, opacity: 0.22, roughness: 0.05, clearcoat: 1, depthWrite: false });
export const LAMP: V3 = [-1.12, 1.22, 0.1];
export const Boat: React.FC<{ t: number; lamp?: number; light?: number; flip?: boolean; children?: React.ReactNode }> = ({ t, lamp = 1, light = 5, flip }) => {
  const g = useMemo(() => [hull(1), hull(0.93), rim(1), rim(-1)], []);
  const f = lamp * (0.88 + 0.08 * Math.sin(t * 17) + 0.06 * Math.sin(t * 29 + 1)), sw = 0.1 * Math.sin(t * 1.9);
  return (
    <group>
      <mesh geometry={g[0]} material={WOOD} castShadow receiveShadow /><mesh geometry={g[1]} material={WOOD} receiveShadow />
      <mesh geometry={g[2]} material={RIM} castShadow /><mesh geometry={g[3]} material={RIM} castShadow />
      {[-0.62, 0.72].map((x) => <mesh key={x} geometry={BOX} material={RIM} position={[x, 0.27, 0]} scale={[0.2, 0.035, 0.98 * (1 - Math.abs(x / 1.36) ** 2.5)]} castShadow receiveShadow />)}
      {/* lantern on a crook at the bow */}
      <group rotation={[0, flip ? Math.PI : 0, 0]}>
      <mesh geometry={CYL} material={DARK} position={[-1.2, 0.98, 0]} scale={[0.017, 0.5, 0.017]} castShadow />
      <mesh material={DARK} position={[-1.16, 1.47, 0.04]} rotation={[0, -1.1, 0]}><torusGeometry args={[0.05, 0.012, 8, 20, Math.PI]} /></mesh>
      <group position={[LAMP[0], LAMP[1] + 0.22, LAMP[2]]} rotation={[0, 0, sw]}>
        <mesh geometry={CYL} material={BRASS2} position={[0, -0.08, 0]} scale={[0.055, 0.02, 0.055]} /><mesh material={BRASS2} position={[0, -0.05, 0]}><coneGeometry args={[0.075, 0.06, 20]} /></mesh>
        <mesh geometry={CYL} material={LGLASS} position={[0, -0.18, 0]} scale={[0.06, 0.09, 0.06]} /><mesh geometry={CYL} material={BRASS2} position={[0, -0.285, 0]} scale={[0.068, 0.018, 0.068]} />
        <mesh geometry={BALL} material={FLAME} position={[0, -0.19, 0]} scale={[0.024 * f + 0.004, 0.05 * f + 0.004, 0.024 * f + 0.004]} />
        <pointLight position={[0, -0.19, 0.1]} color="#ff9d42" intensity={light * f} distance={9} decay={1.7} />
      </group>
      </group>
    </group>
  );
};

/** drifting glowing specks, wrapped in a box round `c` */
const speck = new THREE.IcosahedronGeometry(1, 1);
export const Specks: React.FC<{ t: number; c: V3; box: V3; n?: number; size?: number; color?: string; k?: number; rise?: number; seed?: number }> = ({ t, c, box, n = 120, size = 0.014, color = CYAN, k = 2, rise = 0.12, seed = 0 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const col = useMemo(() => new THREE.Color(), []); col.set(color).multiplyScalar(k);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(); const w = (x: number) => x - Math.floor(x);
    for (let i = 0; i < n; i++) {
      const y = w(hash(i * 3.1 + seed) + (t * rise * (0.5 + hash(i * 2.3))) / box[1]);
      o.position.set(c[0] + (hash(i * 5.3 + seed) - 0.5) * box[0] + 0.12 * Math.sin(t * 0.9 + i), c[1] + (y - 0.5) * box[1], c[2] + (hash(i * 7.9 + seed) - 0.5) * box[2]);
      o.scale.setScalar(size * (0.35 + 1.1 * hash(i * 9.1) ** 2) * (0.7 + 0.3 * Math.sin(t * 3 + i * 1.7)) * smooth(clamp01(Math.min(y, 1 - y) * 7)));
      o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[speck, undefined, n]} frustumCulled={false}><meshBasicMaterial color={col} /></instancedMesh>;
};
