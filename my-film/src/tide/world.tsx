import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { Sun } from "../core/rig";
import { Boat, Fish, Towel } from "../ocean/objects";
import { foliageGeo, rockGeo } from "../hop/props";
import { V3, hash } from "../kit";
import { GLSL_NOISE } from "../kit/nature";
import { Sea, SeaSky } from "../kit/sea";

export const HOR = "#a6daf3";
const SUN: V3 = [0.55, 0.6, 0.5];
export const ground = (z: number) => (z < 0 ? Math.max(-7.5, 0.1 * z) : 0.05 * z);

/** dry sand, then ripples, puddles and weed where the sea used to be */
const Beach: React.FC<{ level: number }> = ({ level }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(260, 180, 130, 300);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, -60);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const r = z < -0.5 ? 0.05 * Math.sin(z * 2.3 + Math.sin(x * 0.6) * 1.4) + 0.1 * Math.sin(x * 0.37 + z * 0.21) * Math.min(1, -z / 8) : 0.025 * Math.sin(x * 1.7 + z * 1.1);
      p.setY(i, ground(z) + r);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const m = useMemo(() => {
    const q = new THREE.MeshStandardMaterial({ roughness: 0.9 });
    const u = { lv: { value: 0 } };
    q.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvL=position;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vL; uniform float lv; ${GLSL_NOISE} float gW;`)
        .replace("#include <color_fragment>", `
          float n=fb(vL.xz*1.3), f=fb(vL.xz*22.0); gW=smoothstep(0.02,-0.14,vL.y+0.08*(n-0.5));
          vec3 dry=mix(vec3(0.60,0.40,0.19),vec3(0.76,0.55,0.30),n)*(0.86+0.28*f); vec3 wet=mix(vec3(0.20,0.13,0.07),vec3(0.34,0.23,0.12),n)*(0.8+0.35*f);
          float pud=smoothstep(0.55,0.62,fb(vL.xz*vec2(0.55,0.95)+4.0))*gW; wet=mix(wet,vec3(0.22,0.42,0.48),pud*0.85); wet=mix(wet,vec3(0.13,0.30,0.09),smoothstep(0.62,0.72,fb(vL.xz*2.7+9.0))*0.8);
          gW=max(gW*0.45,pud); diffuseColor.rgb=mix(dry,wet,smoothstep(0.02,-0.14,vL.y+0.08*(n-0.5)));
          float fo=smoothstep(0.16,0.0,abs(vL.y-lv-0.06+0.1*(n-0.5)))*step(0.45,f); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.96),fo*0.9);`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(roughness,0.07,gW);")
        .replace("#include <dithering_fragment>", `#include <dithering_fragment>\n float dd=length(vViewPosition); gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(0.38,0.70,0.90),1.0-exp(-dd*0.005));`);
    };
    q.userData.u = u;
    return q;
  }, []);
  useLayoutEffect(() => { m.userData.u.lv.value = level; });
  return <mesh geometry={geo} material={m} receiveShadow />;
};

/** a tsunami bore: a rolling wall of churned water. Its toe is at local z = 0, it travels towards +z */
export const Bore: React.FC<{ t: number; at: V3; h: number; rot?: number; w?: number; mud?: number; haze?: number }> = ({ t, at, h, rot = 0, w = 90, mud = 0.35, haze = 0.006 }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(2, 1, 260, 130), []);
  const m = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { t: { value: 0 }, H: { value: 1 }, W: { value: 90 }, mud: { value: 0 }, haze: { value: 0 }, sun: { value: new THREE.Vector3(...SUN).normalize() }, hz: { value: new THREE.Color(HOR) } },
    vertexShader: `${GLSL_NOISE} uniform float t,H,W; varying vec3 vW; varying vec2 vS; varying float vD;
      void main(){ float x=sign(position.x)*pow(abs(position.x),1.8)*W; float s=position.y+0.5; float q=x/H;
        float lobe=(fb(vec2(q*0.55,t*0.55))-0.5)*1.3; float hh=H*(0.86+0.34*fb(vec2(q*0.4+7.0,t*0.4)));
        float a=clamp(s/0.5,0.0,1.0), b=clamp((s-0.5)/0.5,0.0,1.0);
        float y=hh*pow(a,0.72)*(1.0-0.16*b), z=lobe*H+hh*(0.34*sin(a*3.14159)*a-0.42*a)-pow(b,2.6)*240.0-b*H*0.5;
        float d=fb(vec2(q*2.1,a*2.2-t*1.9+b*9.0))-0.5; float d2=fb(vec2(q*5.5+3.0,a*5.0-t*3.2+b*22.0))-0.5; float e=H*(0.30*d+0.13*d2)*(1.0-0.75*b)*smoothstep(0.0,0.12,a);
        y+=e*(0.45+0.55*b)+H*0.05*sin(q*0.9+b*30.0+t*2.0)*b; z+=e*(1.0-b);
        vS=vec2(q,s); vD=d*0.7+d2*0.5; vec4 wp=modelMatrix*vec4(x,y,z,1.0); vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `${GLSL_NOISE} uniform float t,mud,haze; uniform vec3 sun,hz; varying vec3 vW; varying vec2 vS; varying float vD;
      void main(){ vec3 V=normalize(cameraPosition-vW); vec3 N=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(N,V)<0.0) N=-N; float a=clamp(vS.y/0.5,0.0,1.0), b=clamp((vS.y-0.5)/0.5,0.0,1.0);
        float n=fb(vec2(vS.x*7.0,a*3.2-t*3.0+b*26.0)), n2=fb(vec2(vS.x*19.0,a*9.0-t*5.0+b*60.0));
        vec3 deep=mix(vec3(0.012,0.17,0.23),vec3(0.15,0.13,0.07),mud), lit=mix(vec3(0.05,0.55,0.58),vec3(0.38,0.36,0.22),mud);
        vec3 c=mix(deep,lit,smoothstep(0.15,0.95,a)*(0.45+0.55*n)); c*=0.55+0.7*max(dot(N,sun),0.0); float F=pow(1.0-max(dot(N,V),0.0),4.0); c=mix(c,hz,F*0.45); c+=vec3(1.0,0.95,0.8)*pow(max(dot(reflect(-V,N),sun),0.0),60.0)*0.6;
        float fo=smoothstep(0.62,0.98,a)*(1.0-smoothstep(0.02,0.22,b))*smoothstep(0.30,0.52,n*0.6+n2*0.5); fo=max(fo,smoothstep(0.30,0.02,a)*smoothstep(0.32,0.5,n2*0.6+n*0.5)); fo=max(fo,smoothstep(0.50,0.66,n*0.62+n2*0.45+0.2*vD)*0.85*(1.0-0.6*b));
        c=mix(c,vec3(0.94,0.98,1.0)*(0.62+0.5*max(dot(N,sun),0.0)),clamp(fo,0.0,1.0)); float d=length(cameraPosition-vW); c=mix(c,hz,1.0-exp(-d*haze)); gl_FragColor=vec4(c,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), []);
  useLayoutEffect(() => { Object.assign(m.uniforms.t, { value: t }); m.uniforms.H.value = h; m.uniforms.W.value = w; m.uniforms.mud.value = mud; m.uniforms.haze.value = haze; });
  return <mesh geometry={geo} material={m} position={at} rotation={[0, rot, 0]} frustumCulled={false} />;
};

const FISHES = Array.from({ length: 34 }).map((_, i) => ({ x: (hash(i * 3) - 0.5) * (i < 16 ? 4.6 : 15), z: -1.2 - (i < 16 ? 6 : 22) * hash(i * 5 + 1), r: hash(i * 7) * 6.28, p: hash(i * 11) * 6, s: 0.8 + 0.8 * hash(i * 13) }));
export const FishBeach: React.FC<{ t: number; level: number; z?: number }> = ({ t, level, z = 0 }) => <>{FISHES.map((f, i) => {
  const g = ground(f.z);
  if (level > g - 0.02 || f.z > z) return null;
  const j = Math.max(0, Math.sin(t * 7.5 + f.p)) ** 2;
  return <Fish key={i} position={[f.x, g + 0.07 + 0.22 * j, f.z]} rotation={[Math.PI / 2 * (0.7 + 0.3 * Math.sin(t * 7.5 + f.p)), f.r, 0]} flop={0.5 * Math.sin(t * 15 + f.p)} s={f.s} />;
})}</>;
const Brolly: React.FC<{ at: V3; c: string }> = ({ at, c }) => (
  <group position={at} rotation={[0.08, 0, 0.16]}>
    <mesh position={[0, 0.9, 0]} castShadow><cylinderGeometry args={[0.025, 0.025, 1.9, 8]} /><meshStandardMaterial color="#f3efe6" /></mesh>
    {Array.from({ length: 8 }).map((_, i) => <mesh key={i} position={[0, 1.62, 0]} castShadow><coneGeometry args={[0.95, 0.42, 5, 1, true, i * Math.PI / 4, Math.PI / 4]} /><meshStandardMaterial color={i % 2 ? "#ffffff" : c} side={THREE.DoubleSide} roughness={0.8} /></mesh>)}
  </group>
);
/** a boat that floats until the water goes, then sits down and falls over */
const Afloat: React.FC<{ at: [number, number]; tilt: number; spin: number; c: string; s: number; level: number; t: number }> = ({ at, tilt, spin, c, s, level, t }) => {
  const dry = ground(at[1]) + 0.95 * s, up = level + 0.18 + 0.05 * Math.sin(t * 3 + at[0]);
  const k = Math.min(1, Math.max(0, (dry - up) / 0.5 + 0.5));
  return <Boat position={[at[0], Math.max(dry, up), at[1]]} rotation={[tilt * k * k * (3 - 2 * k) + 0.05 * (1 - k) * Math.sin(t * 4), spin, 0.06]} color={c} s={s} />;
};
/** a wooded headland to climb */
export const Hill: React.FC<{ x: number; w: number; h: number }> = ({ x, w, h }) => (
  <group position={[x, -1.4, -9]}>
    <mesh scale={[w, h, 7]} receiveShadow><sphereGeometry args={[1, 48, 28]} /><meshStandardMaterial color="#2f6a2c" roughness={0.95} /></mesh>
    {Array.from({ length: 90 }).map((_, i) => { const a = Math.PI * (0.12 + 0.86 * hash(i * 3)), b = 0.1 + 1.25 * hash(i * 5); const p: V3 = [Math.cos(a) * Math.cos(b * 0.5) * w * 0.98, Math.sin(a) * Math.cos(b * 0.5) * h * 0.98, Math.sin(b * 0.7) * 7]; return <mesh key={i} geometry={foliageGeo} position={p} rotation={[i, i * 2, 0]} scale={[1.1 + 0.8 * hash(i * 7), 0.9 + 0.5 * hash(i * 9), 1]} castShadow receiveShadow><meshStandardMaterial color={["#3f8a38", "#56a043", "#2f7433", "#77b04a"][i % 4]} roughness={0.9} /></mesh>; })}
  </group>
);
/** sky, light, sand and whatever is left of the sea. `level` drains it: 0 is a normal day */
export const Shore: React.FC<{ t: number; level: number; at?: V3; beach?: boolean; sea?: boolean; props?: boolean; foam?: { c: [number, number]; r: number; k: number }; murky?: number }> = ({ t, level, at = [0, 0, 0], beach = true, sea = true, props = true, foam, murky = 0 }) => (
  <>
    <SeaSky t={t} sun={SUN} zenith="#0f62c8" horizon={HOR} glow="#fff0c4" cloud={0.9} env={0.5} />
    <hemisphereLight args={["#dff0ff", "#8a6a3c", 0.75]} />
    <Sun target={[at[0], at[1] + 0.4, at[2]]} dir={[0.5, 0.85, 0.6]} size={9} dist={40} color="#fff0d2" intensity={3.1} />
    {beach && <Beach level={level} />}
    {sea && <Sea t={t} center={[0, level, -30]} sun={SUN} amp={0.1} len={1.1} deep={murky ? "#3d4a3a" : "#0b6f8c"} shallow={murky ? "#8b8a66" : "#35c9c6"} zenith="#1f78d8" horizon={HOR} haze={0.005} foam={foam} />}
    {beach && props && (
      <>
        <Afloat at={[1.5, -6.5]} tilt={0.36} spin={0.5} c="#ff5a3c" s={0.5} level={level} t={t} />
        <Afloat at={[-1.9, -9]} tilt={-0.4} spin={-0.7} c="#2f7bff" s={0.55} level={level} t={t} />
        <Afloat at={[0.4, -17]} tilt={0.42} spin={0.2} c="#ffd23f" s={0.65} level={level} t={t} />
        <Brolly at={[-2.0, 0.02, 0.7]} c="#ff5a8a" /><Brolly at={[2.3, 0.05, 1.0]} c="#2fb5ff" />
        <Towel position={[-2.1, 0.09, 1.4]} rot={0.3} />
        {Array.from({ length: 16 }).map((_, i) => { const z = -3 - 22 * hash(i * 3 + 4), x = (hash(i * 5 + 2) - 0.5) * 18; return <mesh key={i} geometry={rockGeo} position={[x, ground(z), z]} scale={0.15 + 0.4 * hash(i * 7)} rotation={[i, i, 0]} castShadow receiveShadow><meshStandardMaterial color={["#5d6a58", "#7a7461", "#47584c"][i % 3]} roughness={0.7} /></mesh>; })}
      </>
    )}
  </>
);
const stone = new THREE.MeshStandardMaterial({ color: "#cdb48c", roughness: 0.95 });
const wall = new THREE.MeshStandardMaterial({ color: "#a98d66", roughness: 0.95 });
const rail = new THREE.MeshStandardMaterial({ color: "#f7f7f2", roughness: 0.5 });
export const STEP = { x: 0.42, y: 0.25 };
export const Stairs: React.FC<{ n?: number }> = ({ n = 30 }) => (
  <group>
    {Array.from({ length: n }).map((_, i) => <mesh key={i} material={stone} position={[i * STEP.x, i * STEP.y / 2 - 1, 0]} castShadow receiveShadow><boxGeometry args={[STEP.x * 1.001, i * STEP.y + 2, 2.1]} /></mesh>)}
    {Array.from({ length: Math.ceil(n / 3) }).map((_, i) => <mesh key={i} material={rail} position={[i * 3 * STEP.x, i * 3 * STEP.y + 0.45, -0.95]} castShadow><cylinderGeometry args={[0.03, 0.03, 0.9, 8]} /></mesh>)}
    <mesh material={rail} position={[(n * STEP.x) / 2, (n * STEP.y) / 2 + 0.88, -0.95]} rotation={[0, 0, Math.atan2(STEP.y, STEP.x)]} castShadow><boxGeometry args={[n * Math.hypot(STEP.x, STEP.y), 0.06, 0.06]} /></mesh>
  </group>
);
/** a concrete lookout: deck at y, open at the front */
export const Lookout: React.FC<{ y: number }> = ({ y }) => (
  <group position={[0, y, 0]}>
    <mesh material={stone} position={[0, -0.12, 0]} castShadow receiveShadow><boxGeometry args={[3.6, 0.24, 2.6]} /></mesh>
    <mesh material={wall} position={[0, -4.2, 0]} castShadow receiveShadow><boxGeometry args={[3.3, 8, 2.35]} /></mesh>
    {[-1.7, -0.85, 0, 0.85, 1.7].map((x) => <mesh key={x} material={rail} position={[x, 0.32, -1.2]} castShadow><cylinderGeometry args={[0.03, 0.03, 0.64, 8]} /></mesh>)}
    <mesh material={rail} position={[0, 0.64, -1.2]} castShadow><boxGeometry args={[3.5, 0.06, 0.06]} /></mesh>
  </group>
);
/** roofs and trees standing in the flood */
export const Drowned: React.FC<{ y: number }> = ({ y }) => <>{Array.from({ length: 16 }).map((_, i) => { const x = (hash(i * 3 + 8) - 0.5) * 34, z = -6 - 20 * hash(i * 5 + 8); if (Math.abs(x) < 1.6) return null; return (
  <group key={i} position={[x, y - 1.2, z]} rotation={[0, hash(i * 7) * 3, 0]}>
    {i % 3 ? <><mesh castShadow receiveShadow><boxGeometry args={[2.2, 2.6, 2]} /><meshStandardMaterial color={["#fff1d6", "#ffd9c2", "#d9ecff"][i % 3]} /></mesh><mesh position={[0, 1.75, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[1.9, 1, 4]} /><meshStandardMaterial color={["#d8573c", "#b9462f", "#e0764a"][i % 3]} roughness={0.8} /></mesh></>
      : <><mesh position={[0, 0.8, 0]} castShadow><cylinderGeometry args={[0.1, 0.16, 4, 8]} /><meshStandardMaterial color="#8a6a44" /></mesh>{Array.from({ length: 7 }).map((_, k) => <mesh key={k} position={[Math.cos(k * 0.9) * 0.55, 2.75, Math.sin(k * 0.9) * 0.55]} rotation={[Math.sin(k * 0.9) * 1.1, 0, -Math.cos(k * 0.9) * 1.1]} scale={[0.16, 1.5, 0.05]} castShadow><sphereGeometry args={[0.6, 8, 6]} /><meshStandardMaterial color="#3f9a46" roughness={0.8} /></mesh>)}</>}
  </group>
); })}</>;
/** the lesson that did it */
export const Classroom: React.FC<{ t: number; draw: number }> = ({ t, draw }) => {
  const tex = useMemo(() => { const c = document.createElement("canvas"); c.width = 1024; c.height = 640; return new THREE.CanvasTexture(c); }, []);
  useLayoutEffect(() => {
    const c = tex.image as HTMLCanvasElement, x = c.getContext("2d")!;
    x.fillStyle = "#1f5a43"; x.fillRect(0, 0, 1024, 640);
    x.strokeStyle = "#f4f8f2"; x.fillStyle = "#f4f8f2"; x.lineWidth = 11; x.lineCap = "round";
    const line = (k: number, f: (u: number) => [number, number]) => { if (k <= 0) return; x.beginPath(); for (let i = 0; i <= 60 * Math.min(1, k); i++) { const p = f(i / 60); if (i) x.lineTo(...p); else x.moveTo(...p); } x.stroke(); };
    line(draw * 3, (u) => [70 + 880 * u, 560 - 250 * u * u]);
    x.setLineDash([26, 22]); line(draw * 3 - 0.8, (u) => [70 + 720 * u, 400]); x.setLineDash([]);
    x.strokeStyle = "#ffe27a"; line(draw * 3 - 1.4, (u) => [640 - 330 * u, 440 + 40 * Math.sin(u * 3)]); line(draw * 3 - 2.2, (u) => [340 - 40 * u, 478 - 36 * u]); line(draw * 3 - 2.2, (u) => [340 + 0 * u - 0, 478 + 0 * u]);
    x.strokeStyle = "#8fe0ff"; line(draw * 3 - 1.8, (u) => { const a = u * 5.2; return [150 + 60 * u + 130 * Math.sin(a * 0.6), 400 - 190 * Math.sin(a * 0.6) * (u < 0.7 ? 1 : 1 - (u - 0.7))]; });
    x.font = "700 84px Inter, sans-serif"; x.fillText("TSUNAMI", 330, 120);
    if (draw > 0.75) { x.font = "600 52px Inter, sans-serif"; x.fillStyle = "#ffe27a"; x.fillText("sea pulls back first!", 300, 200); }
    tex.needsUpdate = true;
  }, [draw, tex]);
  return (
    <>
      <color attach="background" args={["#f4e6c8"]} />
      <hemisphereLight args={["#ffffff", "#c9a878", 1.5]} />
      <Sun target={[0, 0.8, 0]} dir={[0.6, 0.9, 0.8]} size={5} dist={16} color="#fff0d2" intensity={2.6} />
      <mesh position={[0, 2, -2.2]} receiveShadow><planeGeometry args={[14, 7]} /><meshStandardMaterial color="#f7e3b8" roughness={0.95} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[14, 9]} /><meshStandardMaterial color="#c98e55" roughness={0.6} /></mesh>
      <mesh position={[0, 1.95, -2.12]} castShadow><boxGeometry args={[2.75, 1.78, 0.08]} /><meshStandardMaterial color="#9a6536" roughness={0.7} /></mesh>
      <mesh position={[0, 1.95, -2.07]}><planeGeometry args={[2.56, 1.6]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <mesh position={[0, 0.5, 0.42]} castShadow receiveShadow><boxGeometry args={[1.5, 0.07, 0.62]} /><meshStandardMaterial color="#e2ab67" roughness={0.5} /></mesh>
      {[-0.65, 0.65].map((x) => <mesh key={x} position={[x, 0.24, 0.42]} castShadow><boxGeometry args={[0.06, 0.48, 0.5]} /><meshStandardMaterial color="#8c98a8" metalness={0.6} roughness={0.4} /></mesh>)}
      <group position={[-0.42, 0.56, 0.5]} rotation={[0, 0.3, 0]}><mesh castShadow><boxGeometry args={[0.34, 0.05, 0.26]} /><meshStandardMaterial color="#3b7ddd" /></mesh><mesh position={[0, 0.045, 0.01]} rotation={[0, 0.2, 0]} castShadow><boxGeometry args={[0.32, 0.04, 0.24]} /><meshStandardMaterial color="#ff7a4a" /></mesh></group>
      <mesh position={[0.5, 0.53 + 0.005 * Math.sin(t), 0.52]} rotation={[0, 0.5, 0]}><boxGeometry args={[0.3, 0.01, 0.22]} /><meshStandardMaterial color="#ffffff" /></mesh>
    </>
  );
};
