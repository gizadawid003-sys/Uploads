/* Turns anything inside it to carved stone, and back. One pair of world-wide waves decides who is alive:
 * inside ALIVE (a growing ball) things have colour, unless they are also inside COLD (a second growing ball) which turns them to stone. */
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { V3 } from "../kit";

export const WAVES = { alive: { value: new THREE.Vector4(0, 0, 0, 0) }, cold: { value: new THREE.Vector4(0, 0, 0, 0) }, rim: { value: 0 } };
/** centre and radius of both balls, in metres. rim = brightness of the light on the edge of the wave */
export const setWaves = (alive: { at: V3; r: number }, cold: { at: V3; r: number } = { at: [0, 0, 0], r: 0 }, rim = 0) => { WAVES.alive.value.set(...alive.at, alive.r); WAVES.cold.value.set(...cold.at, cold.r); WAVES.rim.value = rim; };
/** the same answer in TypeScript: 1 = stone, 0 = alive */
export const stoneAt = (p: V3): number => { const a = WAVES.alive.value, c = WAVES.cold.value, d = Math.hypot(p[0] - a.x, p[1] - a.y, p[2] - a.z), e = Math.hypot(p[0] - c.x, p[1] - c.y, p[2] - c.z); return d < a.w && !(e < c.w) ? 0 : 1; };

/** for hand-written shaders: declare these, add the uniforms from `stoneUniforms()`, then `float s = stoneK(worldPos);` and `col = stoneCol(col, worldPos, s, upness);` */
export const STONE_GLSL = `
uniform vec4 uAlive, uCold; uniform float uRim, uForce, uMoss; uniform vec3 uOff;
float sh3(vec3 p){ p=fract(p*0.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float sn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(sh3(i),sh3(i+vec3(1,0,0)),f.x),mix(sh3(i+vec3(0,1,0)),sh3(i+vec3(1,1,0)),f.x),f.y),mix(mix(sh3(i+vec3(0,0,1)),sh3(i+vec3(1,0,1)),f.x),mix(sh3(i+vec3(0,1,1)),sh3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float stEdge(vec3 w, vec4 b){ return length(w-b.xyz) + 0.28*(sn3(w*2.3)-0.5) - b.w; }
float stoneK(vec3 w){ if(uForce>=0.0) return clamp(uForce*1.35 - 0.35*sn3((w-uOff)*5.0),0.0,1.0)*step(0.001,uForce); float a=1.0-smoothstep(-0.12,0.05,stEdge(w,uAlive)), c=1.0-smoothstep(-0.12,0.05,stEdge(w,uCold)); if(uAlive.w<=0.0) a=0.0; if(uCold.w<=0.0) c=0.0; return 1.0-a*(1.0-c); }
float stRimK(vec3 w){ if(uForce>=0.0||uRim<=0.0) return 0.0; float a=uAlive.w>0.0?exp(-pow(stEdge(w,uAlive)*5.0,2.0)):0.0, c=uCold.w>0.0?0.35*exp(-pow(stEdge(w,uCold)*3.2,2.0)):0.0; return uRim*max(a,c); }
vec3 stoneCol(vec3 c, vec3 w, float s, float up){ vec3 p=w-uOff; float L=dot(c,vec3(0.3,0.59,0.11)), n=sn3(p*2.6), g=sn3(p*46.0), v=smoothstep(0.03,0.0,abs(sn3(p*3.4+7.0)-0.5));
 vec3 st=mix(vec3(0.225,0.222,0.225),vec3(0.335,0.325,0.31),n)*(0.62+0.62*sqrt(clamp(L,0.0,1.0)))*(0.86+0.24*g); st*=1.0-0.28*v;
 float m=uMoss*smoothstep(0.62-0.35*uMoss,0.9-0.35*uMoss,0.55*sn3(p*3.1+3.0)+0.3*sn3(p*11.0)+0.32*clamp(up,0.0,1.0)); st=mix(st,mix(vec3(0.045,0.10,0.035),vec3(0.10,0.17,0.055),g),clamp(m,0.0,1.0)*0.9);
 return mix(c,st,s); }
`;
export type StoneU = { uAlive: { value: THREE.Vector4 }; uCold: { value: THREE.Vector4 }; uRim: { value: number }; uForce: { value: number }; uMoss: { value: number }; uOff: { value: THREE.Vector3 } };
export const stoneUniforms = (): StoneU => ({ uAlive: WAVES.alive, uCold: WAVES.cold, uRim: WAVES.rim, uForce: { value: -1 }, uMoss: { value: 0 }, uOff: { value: new THREE.Vector3() } });

const turn = (o: THREE.Material, u: StoneU): THREE.Material => {
  const c = o.clone(); c.userData = { stoneOf: o, stoneU: u };
  c.onBeforeCompile = (s, r) => {
    o.onBeforeCompile(s, r);
    Object.assign(s.uniforms, u);
    s.vertexShader = "varying vec3 vStW;\n" + s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      { vec4 q_ = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        q_ = instanceMatrix * q_;
      #endif
        vStW = (modelMatrix * q_).xyz; }`);
    s.fragmentShader = "varying vec3 vStW;\n" + STONE_GLSL + s.fragmentShader
      .replace("void main() {", "void main() {\n float stK = stoneK(vStW); vec3 stN = normalize(cross(dFdx(vStW), dFdy(vStW)) + 1e-9);")
      .replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb = stoneCol(diffuseColor.rgb, vStW, stK, stN.y);")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.94, stK);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n metalnessFactor *= 1.0 - stK;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n if (stK > 0.01) { vec3 p_ = (vStW - uOff) * 13.0; float n_ = sn3(p_); normal = normalize(normal + 0.42 * stK * (vec3(sn3(p_ + vec3(0.6,0.0,0.0)), sn3(p_ + vec3(0.0,0.6,0.0)), sn3(p_ + vec3(0.0,0.0,0.6))) - n_)); }")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance = totalEmissiveRadiance * (1.0 - stK) + vec3(1.0, 0.72, 0.30) * 1.0 * stRimK(vStW);")
      .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>
      #ifdef USE_CLEARCOAT
        material.clearcoat *= 1.0 - stK;
      #endif
      #ifdef USE_SHEEN
        material.sheenColor *= 1.0 - stK;
      #endif`);
  };
  c.customProgramCacheKey = () => o.customProgramCacheKey() + "|stone3";
  return c;
};
/** everything inside obeys the waves. k 0..1 sets it by hand instead (1 = stone). moss 0..1 = years. offset = where the object has moved to, so its grain moves with it.
 * Works on standard, physical and basic materials. ShaderMaterials are left alone: use STONE_GLSL in those. */
export const Petrify: React.FC<{ k?: number; moss?: number; offset?: V3; children: React.ReactNode }> = ({ k, moss = 0, offset = [0, 0, 0], children }) => {
  const g = useRef<THREE.Group>(null), map = useMemo(() => new Map<THREE.Material, THREE.Material>(), []), u = useMemo(stoneUniforms, []);
  useLayoutEffect(() => {
    u.uForce.value = k ?? -1; u.uMoss.value = moss; u.uOff.value.set(...offset);
    const swap = (m: THREE.Material): THREE.Material => {
      if (m.userData.stoneU === u) { const o = m.userData.stoneOf as THREE.Material & { color?: THREE.Color; emissive?: THREE.Color; emissiveIntensity?: number }, c = m as typeof o; if (o.color && c.color) c.color.copy(o.color); if (o.emissive && c.emissive) { c.emissive.copy(o.emissive); c.emissiveIntensity = o.emissiveIntensity; } c.opacity = o.opacity; return m; }
      if ((m as THREE.ShaderMaterial).isShaderMaterial || (m as THREE.SpriteMaterial).isSpriteMaterial) return m;
      const base = (m.userData.stoneOf as THREE.Material) ?? m; let c = map.get(base); if (!c) { c = turn(base, u); map.set(base, c); } return c;
    };
    g.current!.traverse((o) => { const m = o as THREE.Mesh; if (!m.material) return; m.material = Array.isArray(m.material) ? m.material.map(swap) : swap(m.material); });
  });
  return <group ref={g}>{children}</group>;
};
