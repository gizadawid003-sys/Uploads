// A proper ocean for the shorts: summed swell, fbm chop, sky reflection, sun glitter, foam,
// an optional expanding shock ring (something big landed in it) and a dark shape underneath.
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { V3, hash } from ".";

const NOISE = `
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5; } return s; }
`;
const HEIGHT = `
uniform float t; uniform float amp; uniform float len; uniform vec2 ringC; uniform float ringR; uniform float ringA; uniform float ringW;
float swell(vec2 p){
  vec2 q = p/len; float w = t/ sqrt(len);
  float s = 0.0;
  s += 0.50*sin(dot(q,vec2(0.80,0.35))*1.0 + w*2.2);
  s += 0.32*sin(dot(q,vec2(-0.45,0.95))*1.7 + w*2.9 + 1.3);
  s += 0.20*sin(dot(q,vec2(0.95,-0.70))*2.6 + w*3.6 + 4.1);
  s += 0.12*sin(dot(q,vec2(0.20,1.30))*4.1 + w*4.6 + 2.2);
  return s*amp;
}
float ring(vec2 p){ float d = length(p-ringC)-ringR; return ringA*exp(-d*d/(ringW*ringW))*cos(d/ringW*1.6); }
`;

export type SeaProps = {
  t: number;
  center?: V3;
  amp?: number; // swell height
  len?: number; // swell length scale
  sun: V3;
  deep?: string;
  shallow?: string;
  zenith?: string;
  horizon?: string;
  haze?: number; // exponential haze density
  ring?: { c: [number, number]; r: number; a: number; w: number };
  foam?: { c: [number, number]; r: number; k: number; hole?: number }; // churned white water
  shape?: { c: [number, number]; rx: number; rz: number; k: number }; // dark body below
  scale?: number; // size of the grid
  clip?: number; // nothing drawn nearer than this z (for cutaways)
};

const polar = () => {
  const R = 150;
  const A = 160;
  const pos: number[] = [0, 0, 0];
  const idx: number[] = [];
  for (let r = 1; r <= R; r++) {
    const rad = Math.pow(r / R, 3.2);
    for (let a = 0; a < A; a++) {
      const th = (a / A) * Math.PI * 2;
      pos.push(Math.cos(th) * rad, 0, Math.sin(th) * rad);
    }
  }
  for (let a = 0; a < A; a++) idx.push(0, 1 + ((a + 1) % A), 1 + a);
  for (let r = 1; r < R; r++)
    for (let a = 0; a < A; a++) {
      const i = 1 + (r - 1) * A + a;
      const j = 1 + (r - 1) * A + ((a + 1) % A);
      idx.push(i, j, i + A, j, j + A, i + A);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
};

export const Sea: React.FC<SeaProps> = ({ t, center = [0, 0, 0], amp = 0.12, len = 1.6, sun, deep = "#04294a", shallow = "#1296a8", zenith = "#2f7fd0", horizon = "#cfe6f2", haze = 0.004, ring, foam, shape, scale = 3000, clip = 1e9 }) => {
  const geo = useMemo(polar, []);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        fog: false,
        uniforms: {
          t: { value: 0 }, amp: { value: 0 }, len: { value: 1 }, sun: { value: new THREE.Vector3() },
          deep: { value: new THREE.Color() }, shallow: { value: new THREE.Color() }, zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() },
          haze: { value: 0 }, ringC: { value: new THREE.Vector2() }, ringR: { value: 0 }, ringA: { value: 0 }, ringW: { value: 1 },
          foamC: { value: new THREE.Vector2() }, foamR: { value: 1 }, foamK: { value: 0 }, foamH: { value: 0 },
          shC: { value: new THREE.Vector2() }, shR: { value: new THREE.Vector2(1, 1) }, shK: { value: 0 }, clipZ: { value: 1e9 },
        },
        vertexShader: `${HEIGHT} varying vec3 vW;
          void main(){ vec4 w = modelMatrix*vec4(position,1.0); w.y += swell(w.xz)*exp(-length(w.xz-cameraPosition.xz)/(len*90.0)) + ring(w.xz); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `${NOISE}${HEIGHT}
          uniform vec3 sun, deep, shallow, zenith, horizon; uniform float haze; uniform vec2 foamC; uniform float foamR, foamK, foamH; uniform vec2 shC, shR; uniform float shK, clipZ; varying vec3 vW;
          float chop(vec2 p, float d){ float k = len; float s=0.0;
            s += 0.16*amp*fbm(p/k*1.6 + vec2(t*0.5,-t*0.35)/sqrt(k))*exp(-d/(k*70.0))*3.0;
            s += 0.07*amp*fbm(p/k*6.0 - vec2(t*0.9,t*0.7)/sqrt(k))*exp(-d/(k*22.0))*3.0;
            return s; }
          float H(vec2 p, float d){ return swell(p)*exp(-d/(len*140.0)) + ring(p) + chop(p,d); }
          void main(){
            if(vW.z>clipZ) discard;
            vec3 V = cameraPosition - vW; float d = length(V); V /= d;
            float e = max(0.015*len, d*0.0016);
            vec2 p = vW.xz;
            float h0 = H(p,d), hx = H(p+vec2(e,0),d), hz = H(p+vec2(0,e),d);
            vec3 N = normalize(vec3(-(hx-h0)/e, 1.0, -(hz-h0)/e));
            float nv = max(dot(N,V),0.02);
            float F = 0.02 + 0.98*pow(1.0-nv,5.0);
            vec3 R = reflect(-V,N); float up = clamp(R.y,0.0,1.0);
            vec3 sky = mix(horizon, zenith, pow(up,0.55));
            vec3 S = normalize(sun);
            float crest = clamp((swell(p)/max(amp,1e-4))*0.5+0.5,0.0,1.0);
            float sss = pow(clamp(dot(V,-vec3(S.x,-0.25,S.z)),0.0,1.0),3.0)*crest;
            vec3 body = mix(deep, shallow, 0.18+0.42*crest*crest + 0.35*sss);
            body *= 0.55+0.6*max(dot(N,S),0.0);
            if(shK>0.0){ vec2 q=(p-shC)/shR; q += 0.10*(vec2(fbm(p*0.8+t),fbm(p*0.8-t+7.0))-0.5); float m = 1.0-smoothstep(0.55,1.05,length(q)); body = mix(body, vec3(0.004,0.012,0.022), m*shK); F*= 1.0-0.55*m*shK; }
            vec3 c = mix(body, sky, F);
            float g = max(dot(R,S),0.0);
            c += vec3(1.0,0.93,0.78)*(pow(g,260.0)*6.0 + pow(g,28.0)*0.22);
            float fo = 0.0;
            float n = fbm(p/len*2.2 + vec2(t*0.25,-t*0.2)); float n2 = fbm(p/len*7.0 - t*0.35);
            fo += smoothstep(0.86,1.0,crest)*smoothstep(0.42,0.7,n2)*0.55*exp(-d/(len*40.0));
            if(foamK>0.0){ float fd = length(p-foamC)/foamR; float m = (1.0-smoothstep(0.35,1.15,fd))*mix(1.0, smoothstep(foamH*0.75,foamH*1.1,fd), step(0.001,foamH)); fo += foamK*smoothstep(0.75-0.75*m, 1.0-0.55*m, n*0.7+n2*0.5+0.12)*step(0.001,m); }
            if(abs(ringA)>0.0){ float rd=(length(p-ringC)-ringR)/ringW; fo += exp(-rd*rd*1.6)*smoothstep(0.12,0.42,n2*0.7+n*0.4)*clamp(ringA/ringW*5.0,0.0,1.0); }
            vec3 Nf = normalize(mix(N, vec3(0.0,1.0,0.0), 0.6*step(0.001,abs(ringA)))); c = mix(c, vec3(0.93,0.97,1.0)*(0.75+0.4*max(dot(Nf,S),0.0)), clamp(fo,0.0,0.96));
            c = mix(c, horizon, 1.0-exp(-d*haze));
            gl_FragColor = vec4(c,1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useLayoutEffect(() => {
    const u = mat.uniforms;
    u.t.value = t;
    u.amp.value = amp;
    u.len.value = len;
    u.sun.value.set(...sun).normalize();
    u.deep.value.set(deep);
    u.shallow.value.set(shallow);
    u.zenith.value.set(zenith);
    u.horizon.value.set(horizon);
    u.haze.value = haze;
    u.clipZ.value = clip;
    u.ringA.value = ring?.a ?? 0;
    if (ring) {
      u.ringC.value.set(...ring.c);
      u.ringR.value = ring.r;
      u.ringW.value = ring.w;
    }
    u.foamK.value = foam?.k ?? 0;
    if (foam) {
      u.foamC.value.set(...foam.c);
      u.foamR.value = foam.r;
      u.foamH.value = foam.hole ?? 0;
    }
    u.shK.value = shape?.k ?? 0;
    if (shape) {
      u.shC.value.set(...shape.c);
      u.shR.value.set(shape.rx, shape.rz);
    }
  });
  return <mesh geometry={geo} material={mat} position={center} scale={scale} frustumCulled={false} />;
};

/* ---------- droplets: ballistic spray, deterministic in t ---------- */
const dropGeo = new THREE.IcosahedronGeometry(1, 2);
export type Drop = { p: V3; v: V3; t0: number; s: number };
export const Spray: React.FC<{ t: number; drops: Drop[]; g?: number; life?: number; color?: string; floor?: number; stretch?: number }> = ({ t, drops, g = 9.8, life = 2, color = "#eaf6ff", floor = -1e9, stretch = 0.12 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const dir = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    drops.forEach((d, i) => {
      const a = t - d.t0;
      const y = d.p[1] + d.v[1] * a - 0.5 * g * a * a;
      if (a < 0 || a > life || y < floor) {
        o.scale.setScalar(0);
        o.position.set(0, -1e5, 0);
      } else {
        o.position.set(d.p[0] + d.v[0] * a, y, d.p[2] + d.v[2] * a);
        dir.set(d.v[0], d.v[1] - g * a, d.v[2]);
        const sp = dir.length();
        o.quaternion.setFromUnitVectors(up, dir.normalize());
        const s = d.s * Math.min(1, a * 12) * (1 - 0.6 * (a / life));
        const st = 1 + Math.min(1.8, sp * stretch);
        o.scale.set(s, s * st, s);
      }
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[dropGeo, undefined, drops.length]} frustumCulled={false}>
      <meshPhysicalMaterial color={color} roughness={0.08} clearcoat={1} emissive="#9fd4ee" emissiveIntensity={0.25} transparent opacity={0.88} />
    </instancedMesh>
  );
};

/** a ring of droplets thrown up and out */
export const crown = (n: number, c: V3, r: number, up: number, out: number, size: number, t0: number, spread = 0.25, seed = 0): Drop[] =>
  Array.from({ length: n }).map((_, i) => {
    const a = (i / n) * Math.PI * 2 + hash(i + seed) * 0.4;
    const k = 0.35 + 0.65 * hash(i * 3 + seed);
    const rr = r * (0.8 + 0.4 * hash(i * 7 + seed));
    return { p: [c[0] + Math.cos(a) * rr, c[1], c[2] + Math.sin(a) * rr], v: [Math.cos(a) * out * k, up * (0.4 + 0.6 * hash(i * 11 + seed)), Math.sin(a) * out * k], t0: t0 + spread * hash(i * 13 + seed), s: size * (0.3 + hash(i * 17 + seed) ** 2) };
  });

/* ---------- a graded sky that matches the sea, with a sun glow, clouds and image lighting ---------- */
const skyMat = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { sun: { value: new THREE.Vector3() }, zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, t: { value: 0 }, cloud: { value: 0.5 } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); vec4 p = projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: `${NOISE} uniform vec3 sun, zenith, horizon, glow; uniform float t, cloud; varying vec3 vP;
      void main(){ vec3 d = normalize(vP); float up = max(d.y,0.0);
        vec3 c = mix(horizon, zenith, pow(up,0.55));
        float s = max(dot(d,normalize(sun)),0.0);
        c += glow*(pow(s,6.0)*0.25 + pow(s,40.0)*0.5 + smoothstep(0.9990,0.9996,s)*6.0);
        vec2 q = d.xz/(d.y+0.16);
        float n = fbm(q*1.3+vec2(t*0.012,0.0)); float n2 = fbm(q*3.4+5.0+vec2(t*0.02,0.0));
        float m = smoothstep(0.50,0.78,n*0.75+n2*0.35)*smoothstep(0.02,0.22,d.y)*cloud;
        float lit = smoothstep(0.35,0.75,fbm(q*1.3+normalize(sun).xz*0.18+vec2(t*0.012,0.0)));
        c = mix(c, mix(vec3(1.0,0.98,0.95), horizon*0.86, lit*0.8), m);
        gl_FragColor = vec4(c,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
const setSky = (m: THREE.ShaderMaterial, sun: V3, zenith: string, horizon: string, glow: string, t: number, cloud: number) => {
  m.uniforms.sun.value.set(...sun);
  m.uniforms.zenith.value.set(zenith);
  m.uniforms.horizon.value.set(horizon);
  m.uniforms.glow.value.set(glow);
  m.uniforms.t.value = t;
  m.uniforms.cloud.value = cloud;
};
export const SeaSky: React.FC<{ t: number; sun: V3; zenith: string; horizon: string; glow?: string; cloud?: number; env?: number }> = ({ t, sun, zenith, horizon, glow = "#ffe2b0", cloud = 0.9, env = 0.6 }) => {
  const { gl, scene } = useThree();
  const mat = useMemo(skyMat, []);
  const [sx, sy, sz] = sun;
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const s = new THREE.Scene();
    const m = skyMat();
    // the dome alone, with ordinary depth so the cube camera sees it
    m.vertexShader = `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
    setSky(m, [sx, sy, sz], zenith, horizon, glow, 0, cloud);
    s.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), m));
    const rt = pm.fromScene(s, 0, 0.1, 500);
    scene.environment = rt.texture;
    scene.environmentIntensity = env;
    return () => {
      scene.environment = null;
      rt.dispose();
      pm.dispose();
      m.dispose();
    };
  }, [gl, scene, sx, sy, sz, zenith, horizon, glow, cloud, env]);
  useLayoutEffect(() => setSky(mat, sun, zenith, horizon, glow, t, cloud));
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat} renderOrder={-20} frustumCulled={false}>
      <sphereGeometry args={[100, 48, 24]} />
    </mesh>
  );
};
