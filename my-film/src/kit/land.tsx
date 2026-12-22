/* World kit: a sky that fades to space, ground that holds up from 1 m to 1,000 km, clouds, and an instanced city.
 * Everything is in metres. The ground curves like the real Earth (R = 6,371 km). */
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { V3, hash } from ".";

export const RE = 6371000;
const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(0.1031,0.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5; } return s; }
`;

/* ---------------- sky ---------------- */
export type AirProps = { sun: V3; alt?: number; zenith?: string; horizon?: string; glow?: string; cloud?: number; t?: number; env?: number; space?: number; puff?: string };
const airMat = (box: boolean) =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { sun: { value: new THREE.Vector3() }, zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, dip: { value: 0 }, space: { value: 0 }, cloud: { value: 0 }, t: { value: 0 }, puff: { value: new THREE.Color(1.08, 1.05, 1.0) } },
    vertexShader: box
      ? `varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`
      : `varying vec3 vP; void main(){ vP=normalize(position); vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0); gl_Position=p.xyww; }`,
    fragmentShader: `${NOISE} uniform vec3 sun,zenith,horizon,glow,puff; uniform float dip,space,cloud,t; varying vec3 vP;
      void main(){ vec3 d=normalize(vP); float e=asin(clamp(d.y,-1.0,1.0))+dip; float up=max(e,0.0);
        vec3 c=mix(horizon,zenith,pow(clamp(sin(min(up,1.5708)),0.0,1.0),0.5));
        // from high up the air is only a thin bright line on the horizon
        float limb=exp(-up*mix(0.0,34.0,space));
        vec3 blk=vec3(0.0015,0.002,0.006);
        vec3 lc=mix(zenith*1.25,horizon,exp(-up*95.0));
        c=mix(c,blk+lc*limb,smoothstep(0.0,1.0,space));
        float s=max(dot(d,normalize(sun)),0.0);
        c+=glow*(pow(s,8.0)*0.28*(1.0-space)+pow(s,60.0)*0.45+smoothstep(0.9988,0.9994,s)*8.0);
        vec2 q=d.xz/(max(d.y,0.0)+0.14);
        if(cloud>0.0){ float n=fb(q*1.1+vec2(t*0.015,0.0))*0.72+fb(q*3.6+4.0)*0.36; float m=smoothstep(0.5,0.72,n)*smoothstep(0.015,0.2,d.y)*cloud;
          float lit=smoothstep(0.35,0.75,fb(q*1.1+normalize(sun).xz*0.2+vec2(t*0.015,0.0))); c=mix(c,mix(puff,mix(horizon,zenith,0.35)*0.9,lit*0.8),m); }
        if(space>0.0){ vec3 g=floor(d*210.0); float r=h21(g.xy+g.z*17.0); vec3 l=fract(d*210.0)-0.5; c+=vec3(1.0)*smoothstep(0.985,1.0,r)*smoothstep(0.32,0.05,length(l))*space*smoothstep(0.03,0.2,up)*1.2; }
        gl_FragColor=vec4(c,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
export const Air: React.FC<AirProps> = ({ sun, alt = 0, zenith = "#1f6fd6", horizon = "#cfe6f7", glow = "#ffe6b8", cloud = 0, t = 0, env = 0.6, space, puff }) => {
  const { gl, scene } = useThree();
  const mat = useMemo(() => airMat(false), []);
  const sp = space ?? Math.min(1, Math.max(0, (Math.log10(Math.max(alt, 1)) - 3.95) / 0.85));
  const set = (m: THREE.ShaderMaterial, flat: boolean) => {
    const u = m.uniforms;
    u.sun.value.set(...sun);
    u.zenith.value.set(zenith);
    u.horizon.value.set(horizon);
    u.glow.value.set(glow);
    u.dip.value = flat ? 0 : Math.acos(RE / (RE + Math.max(0, alt)));
    u.space.value = flat ? 0 : sp;
    u.cloud.value = cloud;
    if (puff) u.puff.value.set(puff);
    u.t.value = flat ? 0 : t;
  };
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const s = new THREE.Scene();
    const m = airMat(true);
    set(m, true);
    m.uniforms.cloud.value = 0.8;
    s.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), m));
    const g = new THREE.Mesh(new THREE.CircleGeometry(99, 24), new THREE.MeshBasicMaterial({ color: "#6d7a52" }));
    g.rotation.x = -Math.PI / 2;
    g.position.y = -6;
    s.add(g);
    const rt = pm.fromScene(s, 0, 0.1, 500);
    scene.environment = rt.texture;
    return () => {
      scene.environment = null;
      rt.dispose();
      pm.dispose();
      m.dispose();
    };
  }, [gl, scene, sun[0], sun[1], sun[2], zenith, horizon, glow]);
  useLayoutEffect(() => {
    set(mat, false);
    scene.environmentIntensity = env;
  });
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat} renderOrder={-20} frustumCulled={false}>
      <sphereGeometry args={[100, 48, 24]} />
    </mesh>
  );
};

/* ---------------- ground ---------------- */
const discGeo = (r0: number, r1: number, rings: number, seg: number, lift = 0) => {
  const pos: number[] = [0, lift, 0];
  const idx: number[] = [];
  for (let i = 0; i < rings; i++) {
    const r = r0 * Math.pow(r1 / r0, i / (rings - 1));
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      pos.push(Math.cos(a) * r, lift + Math.sqrt(RE * RE - r * r) - RE, Math.sin(a) * r);
      const n = (j + 1) % seg;
      if (i === 0) idx.push(0, 1 + n, 1 + j);
      else {
        const a0 = 1 + (i - 1) * seg;
        const b0 = 1 + i * seg;
        idx.push(a0 + j, a0 + n, b0 + j, a0 + n, b0 + n, b0 + j);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
export const BLOCK = 92; // street grid
export const ROAD = 15;
export type LandProps = { haze?: string; density?: number; town?: number; streets?: boolean; warm?: number; lit?: number };
/** fields, woods, towns and coast. Detail fades out with distance so nothing shimmers. */
export const Land: React.FC<LandProps> = ({ haze = "#cfe6f7", density = 0.00006, town = 1900, streets = true, warm = 0 }) => {
  const geo = useMemo(() => discGeo(2, 3.4e6, 64, 96), []);
  const { mat, u } = useMemo(() => {
    const u = { uHaze: { value: new THREE.Color() }, uDen: { value: 0 }, uTown: { value: 0 }, uSt: { value: 1 }, uWarm: { value: 0 } };
    const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vL;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vL=position;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec3 vL; uniform vec3 uHaze; uniform float uDen,uTown,uSt,uWarm; ${NOISE}
          float fade(float px,float size){ return 1.0-smoothstep(size*0.25,size*0.9,px); }
          float gWater;
          vec3 landCol(vec2 p,float px){
            float r=length(p);
            float big=fb(p/62000.0+3.7), mid=fb(p/9000.0+11.0), sm=fb(p/900.0+2.0);
            vec3 col=mix(vec3(0.115,0.20,0.045),vec3(0.25,0.25,0.075),smoothstep(0.35,0.62,mid));
            // patchwork fields
            float ang=floor(vn(p/2600.0)*5.0)*0.5; vec2 q=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*p; vec2 cs=vec2(240.0,170.0); vec2 id=floor(q/cs); vec2 f=fract(q/cs);
            float ff=fade(px,260.0); float hh=h21(id+ang*7.0);
            vec3 fc=hh<0.3?vec3(0.33,0.29,0.085):hh<0.55?vec3(0.13,0.25,0.05):hh<0.75?vec3(0.20,0.29,0.07):hh<0.9?vec3(0.24,0.165,0.085):vec3(0.42,0.38,0.10);
            fc*=0.92+0.16*fade(px,9.0)*step(0.5,fract(q.y/9.0));
            float hedge=1.0-smoothstep(3.0,5.0+px,min(min(f.x,1.0-f.x)*cs.x,min(f.y,1.0-f.y)*cs.y)); fc=mix(fc,vec3(0.035,0.085,0.02),hedge*fade(px,14.0));
            col=mix(col,fc,ff*0.9);
            float wood=smoothstep(0.52,0.57,sm*0.55+mid*0.5); vec3 wc=vec3(0.03,0.085,0.022)*(0.7+0.7*mix(0.5,vn(p/9.0),fade(px,14.0))); col=mix(col,wc,wood);
            // far towns, highland, snow, coast
            float spr=smoothstep(0.66,0.72,fb(p/5200.0+40.0)); col=mix(col,vec3(0.36,0.34,0.32)*(0.8+0.4*mix(0.5,h21(floor(p/70.0)),fade(px,110.0))),spr*0.75);
            float hi=smoothstep(0.55,0.68,big)*smoothstep(30000.0,90000.0,r); col=mix(col,vec3(0.23,0.17,0.11)*(0.75+0.6*sm),hi*0.85); col=mix(col,vec3(0.85),smoothstep(0.66,0.72,big+0.05*sm)*smoothstep(30000.0,90000.0,r));
            float cst=big*0.75+0.22*mid+0.05*sm+0.22*exp(-pow(r/42000.0,2.0)); gWater=1.0-smoothstep(0.432,0.440,cst);
            vec3 sea=mix(vec3(0.012,0.075,0.17),vec3(0.03,0.27,0.33),smoothstep(0.38,0.436,cst)); col=mix(col,vec3(0.62,0.54,0.34),smoothstep(0.425,0.44,cst)*(1.0-smoothstep(0.442,0.456,cst))*0.8); col=mix(col,sea,gWater);
            // the town at the origin
            float tm=(1.0-smoothstep(uTown*0.82,uTown,r+uTown*0.35*(fb(p/420.0)-0.5)))*step(1.0,uTown);
            if(tm>0.0){
              vec2 b=fract(p/${BLOCK.toFixed(1)}+0.5)*${BLOCK.toFixed(1)}; vec2 e=min(b,${BLOCK.toFixed(1)}-b); float dR=min(e.x,e.y); // 0 on the road axis
              float aa=max(px,0.05); float road=1.0-smoothstep(${(ROAD / 2).toFixed(1)}-aa,${(ROAD / 2).toFixed(1)}+aa,dR); float walk=1.0-smoothstep(${(ROAD / 2 + 3.4).toFixed(1)}-aa,${(ROAD / 2 + 3.4).toFixed(1)}+aa,dR);
              float g=mix(0.5,vn(p*3.1)*0.6+vn(p*17.0)*0.4,fade(px,0.4));
              vec3 grass=mix(vec3(0.10,0.23,0.045),vec3(0.17,0.32,0.06),g)*(0.85+0.3*vn(p/7.0));
              vec3 lot=mix(grass,vec3(0.36,0.35,0.33),step(0.45,h21(floor(p/${BLOCK.toFixed(1)}+0.5)))*smoothstep(150.0,230.0,r));
              vec3 pave=vec3(0.50,0.48,0.45)*(0.9+0.12*g)*(1.0-0.25*fade(px,0.5)*max(1.0-smoothstep(0.02,0.05,abs(fract(p.x/0.9)-0.5)*0.9),1.0-smoothstep(0.02,0.05,abs(fract(p.y/0.9)-0.5)*0.9)));
              vec3 tar=vec3(0.075,0.078,0.088)*(0.8+0.45*g); float along=e.x<e.y?p.y:p.x; float line=(1.0-smoothstep(0.09,0.09+aa,dR))*step(0.5,fract(along/6.0))*fade(px,1.4); tar=mix(tar,vec3(0.85),line);
              vec3 tc=mix(mix(lot,pave,walk),tar,road); vec3 avg=vec3(0.30,0.30,0.28); tc=mix(avg,tc,fade(px,60.0)); col=mix(col,mix(vec3(0.34,0.33,0.31),tc,uSt),tm); gWater*=1.0-tm; }
            return mix(col,col*vec3(1.25,0.95,0.7),uWarm);
          }`)
        .replace("#include <color_fragment>", "#include <color_fragment>\n float px=length(fwidth(vL.xz))*0.7; diffuseColor.rgb=landCol(vL.xz,px);")
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,0.28,gWater);")
        .replace("#include <opaque_fragment>", "#include <opaque_fragment>\n { float dd=length(vViewPosition); gl_FragColor.rgb=mix(gl_FragColor.rgb,uHaze,(1.0-exp(-dd*uDen))*0.97); }");
    };
    return { mat: m, u };
  }, []);
  useLayoutEffect(() => {
    u.uHaze.value.set(haze);
    u.uDen.value = density;
    u.uTown.value = town;
    u.uSt.value = streets ? 1 : 0;
    u.uWarm.value = warm;
  });
  useEffect(() => () => mat.dispose(), [mat]);
  return <mesh geometry={geo} material={mat} receiveShadow frustumCulled={false} renderOrder={-10} />;
};

/** a cumulus deck: scattered from above, a broken ceiling from below. `y` moves the whole layer. */
export const Deck: React.FC<{ y: number; t: number; cover?: number; opacity?: number; size?: number; hole?: number; color?: string; shade?: string; depth?: boolean }> = ({ y, t, cover = 0.5, opacity = 1, size = 5200, hole = 0, color = "#ffffff", shade = "#8fa6c4", depth = false }) => {
  const geo = useMemo(() => discGeo(40, 2.2e6, 46, 96), []);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        // painted straight after the ground, before anything solid: no depth fighting from 100 km up
        transparent: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
        uniforms: { cover: { value: 0 }, op: { value: 1 }, size: { value: 1 }, hole: { value: 0 }, t: { value: 0 }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() } },
        vertexShader: `varying vec2 vL; varying float vD; void main(){ vL=position.xz; vec4 m=modelViewMatrix*vec4(position,1.0); vD=length(m.xyz); gl_Position=projectionMatrix*m; }`,
        fragmentShader: `${NOISE} varying vec2 vL; varying float vD; uniform float cover,op,size,hole,t; uniform vec3 c1,c2;
          void main(){ vec2 p=vL/size+vec2(t*0.01,3.0); float big=fb(p*0.16+7.0); float n=fb(p)*0.62+fb(p*4.3)*0.3+big*0.45-0.18; float m=smoothstep(1.0-cover-0.05,1.0-cover+0.17,n);
            float lit=fb(p+vec2(0.10,-0.08))*0.62+fb((p+vec2(0.05,-0.04))*4.3)*0.3; float sh=clamp((lit-0.36)*2.4,0.0,1.0);
            m*=smoothstep(hole*0.6,hole*1.3+1.0,length(vL));
            gl_FragColor=vec4(mix(c1,c2,sh*0.75),m*op); 
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  useLayoutEffect(() => {
    mat.depthTest = depth;
    const u = mat.uniforms;
    u.cover.value = cover;
    u.op.value = opacity;
    u.size.value = size;
    u.hole.value = hole;
    u.t.value = t;
    u.c1.value.set(color);
    u.c2.value.set(shade);
  });
  useEffect(() => () => mat.dispose(), [mat]);
  return <mesh geometry={geo} material={mat} position={[0, y, 0]} frustumCulled={false} renderOrder={depth ? 6 : -9} />;
};

/* ---------------- city ---------------- */
export type Bld = { x: number; z: number; w: number; h: number; d: number; c: string; k: number };
const BC = ["#d9c7ae", "#c4bcb1", "#9fb0c4", "#d0a985", "#8698ad", "#e9e0d2", "#b88a70", "#c9d3dc"];
/** buildings on the street grid; `core` is where the towers stand */
export const makeTown = (o: { r0: number; r1: number; core: [number, number]; tall: number; seed?: number; keep?: (x: number, z: number) => boolean }): Bld[] => {
  const out: Bld[] = [];
  const n = Math.ceil(o.r1 / BLOCK);
  const s = o.seed ?? 1;
  for (let i = -n; i < n; i++)
    for (let j = -n; j < n; j++)
      for (let k = 0; k < 4; k++) {
        const id = (i + 200) * 977 + (j + 200) * 31 + k * 7 + s * 1013;
        const x = (i + ((k & 1) - 0.5) * 0.44) * BLOCK;
        const z = (j + ((k >> 1) - 0.5) * 0.44) * BLOCK;
        const r = Math.hypot(x, z);
        if (r < o.r0 || r > o.r1 * (0.85 + 0.15 * hash(id)) || (o.keep && !o.keep(x, z))) continue;
        const dc = Math.hypot(x - o.core[0], z - o.core[1]);
        const down = Math.exp(-((dc / 330) ** 2));
        const h = 7 + 12 * hash(id + 1) + o.tall * down * (0.18 + 0.82 * hash(id + 2) ** 1.8) + (hash(id + 3) > 0.96 ? 45 : 0);
        const w = Math.min(33, 18 + 12 * hash(id + 4));
        out.push({ x: x + (hash(id + 6) - 0.5) * 3, z: z + (hash(id + 7) - 0.5) * 3, w, h, d: Math.min(33, 18 + 12 * hash(id + 5)), c: h > 60 ? ["#5f7f9f", "#7f97ad", "#3f5f80", "#a8b6c2", "#8f7f72"][Math.floor(hash(id + 8) * 5)] : BC[Math.floor(hash(id + 8) * 8)], k: hash(id + 9) });
      }
  return out;
};
const unit = (() => {
  const g = new THREE.BoxGeometry(1, 1, 1);
  g.translate(0, 0.5, 0);
  return g;
})();
export type BldAt = { y?: number; sy?: number; tx?: number; tz?: number; s?: number };
const facade = () => {
  const u = { uHaze: { value: new THREE.Color() }, uDen: { value: 0 }, uLit: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 aS; varying vec3 vF; varying vec3 vFn; varying vec4 vS;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n vF=position*aS.xyz; vFn=normal; vS=aS;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vF; varying vec3 vFn; varying vec4 vS; uniform vec3 uHaze; uniform float uDen,uLit; float gGl; ${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        gGl=0.0; vec3 emi=vec3(0.0);
        if(abs(vFn.y)<0.5){ float uu=abs(vFn.x)>0.5?vF.z:vF.x; float tall=step(60.0,vS.y); vec2 cs=mix(vec2(3.4,3.5),vec2(2.4,3.9),tall); vec2 q=vec2(uu,vF.y)/cs; vec2 f=abs(fract(q)-0.5); float pw=length(fwidth(q));
          vec2 hw=mix(vec2(0.27,0.30),vec2(0.42,0.36),tall); float win=(1.0-smoothstep(hw.x-pw,hw.x+pw,f.x))*(1.0-smoothstep(hw.y-pw,hw.y+pw,f.y)); float keep=1.0-smoothstep(0.45,1.4,pw); float avg=4.0*hw.x*hw.y;
          win=mix(avg,win,keep)*step(vF.y,vS.y-1.6)*step(1.0,vF.y); float r=h21(floor(q)+vS.w*91.0); float band=smoothstep(0.0,1.0,fract(vF.y/vS.y));
          vec3 gl=mix(vec3(0.05,0.075,0.10),vec3(0.13,0.20,0.27),r*0.6+0.4*band); diffuseColor.rgb=mix(diffuseColor.rgb*(0.86+0.2*vn(vec2(uu,vF.y)*0.12+vS.w*30.0)),gl,win); gGl=win*keep; emi=vec3(1.0,0.72,0.36)*step(0.62,r)*win*uLit; }
        else diffuseColor.rgb*=vec3(0.62,0.62,0.64);`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,0.12,gGl);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance+=emi;")
      .replace("#include <opaque_fragment>", "#include <opaque_fragment>\n { float dd=length(vViewPosition); gl_FragColor.rgb=mix(gl_FragColor.rgb,uHaze,(1.0-exp(-dd*uDen))*0.97); }");
  };
  return { m, u };
};
export const Town: React.FC<{ list: Bld[]; haze?: string; density?: number; lit?: number; at?: (b: Bld, i: number) => BldAt | null; shadow?: boolean }> = ({ list, haze = "#cfe6f7", density = 0.00006, lit = 0, at, shadow = true }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const { m, u } = useMemo(facade, []);
  const geo = useMemo(() => {
    const g = unit.clone();
    const a = new Float32Array(list.length * 4);
    list.forEach((b, i) => a.set([b.w, b.h, b.d, b.k], i * 4));
    g.setAttribute("aS", new THREE.InstancedBufferAttribute(a, 4));
    return g;
  }, [list]);
  const place = () => {
    const im = ref.current!;
    const o = new THREE.Object3D();
    list.forEach((b, i) => {
      const a = at?.(b, i);
      if (at && !a) o.scale.setScalar(0);
      else {
        const s = a?.s ?? 1;
        o.scale.set(b.w * s, b.h * (a?.sy ?? 1), b.d * s);
      }
      o.position.set(b.x, a?.y ?? 0, b.z);
      o.rotation.set(a?.tx ?? 0, 0, a?.tz ?? 0);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  useLayoutEffect(() => {
    const im = ref.current!;
    const c = new THREE.Color();
    list.forEach((b, i) => im.setColorAt(i, c.set(b.c)));
    im.instanceColor!.needsUpdate = true;
    place();
  }, [list]);
  useLayoutEffect(() => {
    u.uHaze.value.set(haze);
    u.uDen.value = density;
    u.uLit.value = lit;
    if (at) place();
  });
  useEffect(() => () => m.dispose(), [m]);
  return <instancedMesh key={list.length} ref={ref} args={[geo, m, list.length]} castShadow={shadow} receiveShadow={shadow} frustumCulled={false} />;
};
