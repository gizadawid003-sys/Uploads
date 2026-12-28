/* Outdoors kit (v8): endless grass that follows the camera, ground, pines, broadleaf trees and mountains. Metres. */
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { V3, hash } from ".";

export const GLSL_NOISE = `
float h21(vec2 p){ p=fract(p*vec2(0.1031,0.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5; } return s; }
`;
const HAZE = "#include <opaque_fragment>\n { float dd=length(vViewPosition); gl_FragColor.rgb=mix(gl_FragColor.rgb,uHaze,1.0-exp(-dd*uDen)); }";

/** ground colour: `path` is the half-width of a dirt track along z (0 = none) */
export const Ground: React.FC<{ a?: string; b?: string; dirt?: string; path?: number; haze?: string; density?: number; wet?: number; size?: number; y?: number }> = ({ a = "#3f6a1e", b = "#7c8f33", dirt = "#8a6238", path = 0, haze = "#cfe2ee", density = 0.004, wet = 0, size = 900, y = 0 }) => {
  const { m, u } = useMemo(() => {
    const u = { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uD: { value: new THREE.Color() }, uP: { value: 0 }, uHaze: { value: new THREE.Color() }, uDen: { value: 0 }, uWet: { value: 0 } };
    const m = new THREE.MeshStandardMaterial({ roughness: 0.95 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vL;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vL=(modelMatrix*vec4(position,1.0)).xyz;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec3 vL; uniform vec3 uA,uB,uD,uHaze; uniform float uP,uDen,uWet; ${GLSL_NOISE} float gD;`)
        .replace("#include <color_fragment>", `#include <color_fragment>
          vec2 p=vL.xz; float n=fb(p*0.13),n2=fb(p*1.7+3.0),n3=vn(p*14.0); vec3 c=mix(uA,uB,smoothstep(0.3,0.7,n)); c*=0.62+0.5*n2+0.18*n3;
          gD=uP>0.0?1.0-smoothstep(uP*0.75,uP*1.25,abs(p.x)+ (n2-0.5)*0.9):0.0; gD=max(gD,smoothstep(0.66,0.76,fb(p*0.4+9.0))*0.5);
          vec3 d=uD*(0.62+0.55*n2+0.25*n3)*(1.0-0.25*smoothstep(0.75,0.95,vn(p*5.0))); c=mix(c,d,gD); diffuseColor.rgb=c;`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,0.12,uWet*smoothstep(0.42,0.6,fb(vL.xz*0.6+20.0)));")
        .replace("#include <opaque_fragment>", HAZE);
    };
    return { m, u };
  }, []);
  useLayoutEffect(() => {
    u.uA.value.set(a); u.uB.value.set(b); u.uD.value.set(dirt); u.uP.value = path; u.uHaze.value.set(haze); u.uDen.value = density; u.uWet.value = wet;
  });
  useEffect(() => () => m.dispose(), [m]);
  return <mesh material={m} rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow><planeGeometry args={[size, size]} /></mesh>;
};

const grassGeo = (n: number, L: number) => {
  const pos = new Float32Array(n * 15), base = new Float32Array(n * 15), nor = new Float32Array(n * 15);
  const idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = hash(i * 1.7) * L, z = hash(i * 2.9 + 4) * L, a = hash(i * 5.1) * 6.283, h = 0.5 + 0.8 * hash(i * 7.7), w = 0.016 + 0.014 * hash(i * 3.3), bend = 0.16 + 0.4 * hash(i * 8.1);
    const ca = Math.cos(a), sa = Math.sin(a);
    const v: [number, number, number][] = [[-w, 0, 0], [w, 0, 0], [-w * 0.7, 0.55 * h, bend * 0.3 * h], [w * 0.7, 0.55 * h, bend * 0.3 * h], [0, h, bend * h]];
    v.forEach(([px, py, pz], k) => {
      const o = (i * 5 + k) * 3;
      pos.set([px * ca + pz * sa, py, -px * sa + pz * ca], o);
      base.set([x, z, hash(i * 11.3)], o);
      nor.set([sa * 0.35, 0.9, ca * 0.35], o);
    });
    const q = i * 5;
    idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2, q + 2, q + 3, q + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aB", new THREE.BufferAttribute(base, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
};
export const Grass: React.FC<{ t: number; center: V3; n?: number; L?: number; h?: number; root?: string; tip?: string; tip2?: string; path?: number; wind?: number; haze?: string; density?: number }> = ({ t, center, n = 24000, L = 24, h = 0.42, root = "#24440f", tip = "#8fb53a", tip2 = "#d9c25a", path = 0, wind = 1, haze = "#cfe2ee", density = 0.004 }) => {
  const g = useMemo(() => grassGeo(n, L), [n, L]);
  const { m, u } = useMemo(() => {
    const u = { uC: { value: new THREE.Vector3() }, uT: { value: 0 }, uH: { value: 1 }, uL: { value: L }, uR: { value: new THREE.Color() }, uTip: { value: new THREE.Color() }, uTip2: { value: new THREE.Color() }, uP: { value: 0 }, uW: { value: 1 }, uHaze: { value: new THREE.Color() }, uDen: { value: 0 } };
    const m = new THREE.MeshStandardMaterial({ roughness: 0.65, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", `#include <common>\nattribute vec3 aB; varying float vK; varying float vR; uniform vec3 uC; uniform float uT,uH,uL,uP,uW; ${GLSL_NOISE}`)
        .replace("#include <begin_vertex>", `vec2 c=uC.xz; vec2 q=mod(aB.xy-c,uL)-0.5*uL+c; float r=length(q-c)/(0.5*uL); float keep=(1.0-smoothstep(0.82,1.0,r));
          keep*=smoothstep(1.1,2.8,distance(q,cameraPosition.xz)); keep*=uP>0.0?smoothstep(uP*0.7,uP*1.35,abs(q.x)+(vn(q*1.7)-0.5)*0.9):1.0; float hh=uH*keep*(0.55+0.9*vn(q*0.6));
          vec3 transformed=vec3(q.x+position.x*(0.4+0.6*keep),position.y*hh,q.y+position.z*hh); float s=position.y*position.y*hh;
          float gu=vn(q*0.35+vec2(uT*1.1,uT*0.6))-0.4; transformed.x+=s*uW*(gu*0.8+0.10*sin(uT*5.0+q.x*3.0+q.y)); transformed.z+=s*uW*0.4*gu; vK=position.y; vR=aB.z*0.5+0.5*vn(q*0.25+7.0);`);
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vK; varying float vR; uniform vec3 uR,uTip,uTip2,uHaze; uniform float uDen;")
        .replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb=mix(uR,mix(uTip,uTip2,smoothstep(0.45,0.95,vR)),smoothstep(0.0,1.0,vK));")
        .replace("#include <normal_fragment_begin>", "vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;")
        .replace("#include <opaque_fragment>", HAZE);
    };
    return { m, u };
  }, [L]);
  useLayoutEffect(() => {
    u.uC.value.set(...center); u.uT.value = t; u.uH.value = h; u.uR.value.set(root); u.uTip.value.set(tip); u.uTip2.value.set(tip2); u.uP.value = path; u.uW.value = wind; u.uHaze.value.set(haze); u.uDen.value = density;
  });
  useEffect(() => () => { m.dispose(); g.dispose(); }, [m, g]);
  return <mesh geometry={g} material={m} frustumCulled={false} receiveShadow />;
};

/** one pine: ragged skirts of needles, baked with light tips and dark insides */
const pineGeo = (() => {
  const pos: number[] = [], col: number[] = [];
  const dark = new THREE.Color("#0f2b17"), mid = new THREE.Color("#2f6a34"), lit = new THREE.Color("#8cba55");
  const T = 13;
  for (let k = 0; k < T; k++) {
    const y0 = 0.16 + 0.8 * (k / T), r = 0.29 * (1 - k / T) ** 0.85 + 0.03, h = 0.16 * (1 - 0.45 * (k / T)), N = 34;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * 6.2832, a1 = ((i + 1) / N) * 6.2832, am = (a0 + a1) / 2 + k;
      const rr = r * (0.72 + 0.5 * hash(i * 3 + k * 17)), dy = -0.05 * hash(i + k * 31);
      const P = (a: number, q: number, y: number) => pos.push(Math.cos(a + k) * q, y, Math.sin(a + k) * q);
      P(a0, 0.01, y0 + h); P(am - k, rr, y0 + dy); P(a1, rr * 0.62, y0 + 0.045);
      P(a0, 0.01, y0 + h); P(a0, rr * 0.62, y0 + 0.045); P(am - k, rr, y0 + dy);
      const t = mid.clone().lerp(lit, 0.25 + 0.6 * hash(i * 7 + k));
      [dark, t, mid, dark, mid, t].forEach((c) => col.push(c.r, c.g, c.b));
    }
  }
  const br = new THREE.Color("#4a2f1c");
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832, b = ((i + 1) / 8) * 6.2832, q = 0.028;
    [[a, 0], [b, 0], [b, 0.3], [a, 0], [b, 0.3], [a, 0.3]].forEach(([an, y]) => { pos.push(Math.cos(an) * q, y, Math.sin(an) * q); col.push(br.r, br.g, br.b); });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  // normals point outwards and up, so the whole tree catches light like a volume
  const nor: number[] = [];
  for (let i = 0; i < pos.length; i += 3) { const v = new THREE.Vector3(pos[i], 0.12, pos[i + 2]).normalize(); nor.push(v.x, v.y, v.z); }
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return g;
})();
export type TreeAt = { x: number; z: number; h: number; r: number; y?: number };
const hazed = (o: THREE.MeshStandardMaterialParameters) => {
  const u = { uHaze: { value: new THREE.Color() }, uDen: { value: 0 } };
  const m = new THREE.MeshStandardMaterial(o);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uHaze; uniform float uDen;").replace("#include <normal_fragment_begin>", "vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;").replace("#include <opaque_fragment>", HAZE);
  };
  return { m, u };
};
export const Trees: React.FC<{ list: TreeAt[]; haze?: string; density?: number; geo?: THREE.BufferGeometry; shadow?: boolean }> = ({ list, haze = "#cfe2ee", density = 0.004, geo = pineGeo, shadow = true }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const { m, u } = useMemo(() => hazed({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    list.forEach((q, i) => { o.position.set(q.x, q.y ?? 0, q.z); o.rotation.set(0, q.r * 6.28, 0); o.scale.set(q.h * (0.9 + 0.3 * q.r), q.h, q.h * (0.9 + 0.3 * q.r)); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [list]);
  useLayoutEffect(() => { u.uHaze.value.set(haze); u.uDen.value = density; });
  useEffect(() => () => m.dispose(), [m]);
  return <instancedMesh ref={ref} args={[geo, m, list.length]} frustumCulled={false} castShadow={shadow} receiveShadow />;
};
/** trees down both sides of a corridor along z */
export const woods = (o: { z0: number; z1: number; gap: number; depth: number; n: number; h?: [number, number]; seed?: number }): TreeAt[] =>
  Array.from({ length: o.n }).map((_, i) => {
    const s = (o.seed ?? 0) * 997 + i;
    const side = i % 2 ? 1 : -1;
    const [h0, h1] = o.h ?? [7, 14];
    return { x: side * (o.gap + o.depth * hash(s * 1.3) ** 1.6), z: o.z0 + (o.z1 - o.z0) * ((i + hash(s * 2.1)) / o.n), h: h0 + (h1 - h0) * hash(s * 3.7), r: hash(s * 5.3) };
  });

/** a ring of mountains with rock, scree and snow */
export const Mountains: React.FC<{ r?: number; h?: number; haze?: string; density?: number; seed?: number; snow?: number; low?: string }> = ({ r = 420, h = 130, haze = "#cfe2ee", density = 0.0016, seed = 3, snow = 0.5, low = "#3d5a2c" }) => {
  const g = useMemo(() => {
    const N = 220, M = 16, pos: number[] = [], col: number[] = [], idx: number[] = [];
    const vn = (x: number) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return hash(((i % 997) + 997) % 997 + seed * 71) * (1 - k) + hash((((i + 1) % 997) + 997) % 997 + seed * 71) * k; };
    const rock = new THREE.Color("#7d7468"), rock2 = new THREE.Color("#54505a"), white = new THREE.Color("#f6f9ff"), lo = new THREE.Color(low);
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2, u = i / N, k = j / M;
      const wrap = Math.min(1, Math.min(u, 1 - u) * 12);
      const peak = (0.35 + 0.65 * vn(u * 13)) * (0.72 + 0.28 * vn(u * 41 + 7)) * wrap + 0.4 * (1 - wrap);
      const jag = (vn(u * 120 + j * 3.1) - 0.5) * 0.16 * k + (vn(u * 60 + j * 1.3) - 0.5) * 0.2 * k * (1 - k);
      const y = h * Math.max(0, peak * k ** 1.25 + jag * peak);
      const rr = r * (1 + 0.42 * k + 0.1 * (vn(u * 34 + j * 0.8) - 0.5));
      pos.push(Math.cos(a) * rr, y - 2, Math.sin(a) * rr);
      const e = y / h;
      const c = lo.clone().lerp(vn(u * 90 + j) > 0.5 ? rock : rock2, THREE.MathUtils.smoothstep(e, 0.12, 0.34)).lerp(white, THREE.MathUtils.smoothstep(e + 0.14 * (vn(u * 150 + j * 5) - 0.5), snow, snow + 0.1));
      col.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
    let g: THREE.BufferGeometry = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g = g.toNonIndexed();
    g.computeVertexNormals();
    return g;
  }, [r, h, seed, snow, low]);
  const { m, u } = useMemo(() => hazed({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), []);
  useLayoutEffect(() => { u.uHaze.value.set(haze); u.uDen.value = density; });
  useEffect(() => () => { m.dispose(); g.dispose(); }, [m, g]);
  return <mesh geometry={g} material={m} frustumCulled={false} />;
};
