import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { V3, hash } from "../kit";
import { BASE } from "./timeline";

/* The car is 2.3 x 2.3 x 2.5 m, its floor at y = 0. The shaft slides past it. */
export const CW = 2.3;
export const CH = 2.5;
const brass = new THREE.MeshPhysicalMaterial({ color: "#e0a94a", metalness: 1, roughness: 0.24, clearcoat: 0.6 });
const steel = new THREE.MeshStandardMaterial({ color: "#aeb8c4", metalness: 0.95, roughness: 0.28 });
const dark = new THREE.MeshStandardMaterial({ color: "#2b3038", metalness: 0.6, roughness: 0.5 });
const glass = new THREE.MeshPhysicalMaterial({ color: "#bfe6ff", transparent: true, opacity: 0.13, roughness: 0.03, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 });
const doorGlass = glass.clone();
doorGlass.opacity = 0.05;
const box = new THREE.BoxGeometry(1, 1, 1);
const Bar: React.FC<{ p: V3; s: V3; m: THREE.Material; r?: V3 }> = ({ p, s, m, r }) => <mesh geometry={box} material={m} position={p} scale={s} rotation={r} castShadow receiveShadow />;

export const Car: React.FC<{ door?: number; lamp?: number; roof?: boolean; children?: React.ReactNode }> = ({ door = 0, lamp = 1, roof = true, children }) => {
  const h = CW / 2;
  return (
    <group>
      {/* glass floor in a brass grid: you can see all the way down */}
      <mesh geometry={box} material={glass} position={[0, -0.03, 0]} scale={[CW, 0.05, CW]} renderOrder={3} />
      {[-h, -h / 3, h / 3, h].map((x) => (
        <Bar key={`a${x}`} p={[x, -0.045, 0]} s={[0.05, 0.07, CW + 0.05]} m={brass} />
      ))}
      {[-h, -h / 3, h / 3, h].map((z) => (
        <Bar key={`b${z}`} p={[0, -0.045, z]} s={[CW + 0.05, 0.07, 0.05]} m={brass} />
      ))}
      {[[-h, -h], [h, -h], [-h, h], [h, h]].map(([x, z]) => (
        <Bar key={`${x}${z}`} p={[x, CH / 2, z]} s={[0.08, CH, 0.08]} m={brass} />
      ))}
      {[0.9].map((y) => (
        <group key={y}>
          <Bar p={[-h, y, 0]} s={[0.045, 0.045, CW]} m={brass} />
          <Bar p={[h, y, 0]} s={[0.045, 0.045, CW]} m={brass} />
          <Bar p={[0, y, -h]} s={[CW, 0.045, 0.045]} m={brass} />
        </group>
      ))}
      <mesh geometry={box} material={glass} position={[-h, CH / 2, 0]} scale={[0.02, CH, CW]} renderOrder={3} />
      <mesh geometry={box} material={glass} position={[h, CH / 2, 0]} scale={[0.02, CH, CW]} renderOrder={3} />
      <mesh geometry={box} material={glass} position={[0, CH / 2, -h]} scale={[CW, CH, 0.02]} renderOrder={3} />
      {/* doors on the +z side slide open */}
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={box} material={doorGlass} position={[s * (h / 2 + door * h * 0.92), CH / 2, h]} scale={[h, CH, 0.02]} renderOrder={3} />
      ))}
      {/* top ring */}
      {[-h, h].map((x) => (
        <Bar key={`t${x}`} p={[x, CH, 0]} s={[0.1, 0.12, CW + 0.1]} m={brass} />
      ))}
      {[-h, h].map((z) => (
        <Bar key={`u${z}`} p={[0, CH, z]} s={[CW + 0.1, 0.12, 0.1]} m={brass} />
      ))}
      {roof && (
        <>
          <Bar p={[0, CH + 0.05, 0]} s={[CW, 0.06, CW]} m={dark} />
          <mesh position={[0, CH - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.55, 40]} />
            <meshBasicMaterial color={new THREE.Color("#fff2d2").multiplyScalar(0.25 + 0.95 * lamp)} toneMapped={false} />
          </mesh>
        </>
      )}
      {roof ? <Bar p={[0, CH + 0.2, 0]} s={[CW + 0.7, 0.24, 0.22]} m={steel} /> : null}
      {children}
    </group>
  );
};

/* ---------------- the shaft: one tall instanced set that wraps round ---------------- */
export const FLOOR = 3.1;
const SW = 1.85; // half width
const conc = new THREE.MeshStandardMaterial({ color: "#8b95a4", roughness: 0.9, emissive: "#3b4f74", emissiveIntensity: 0.32 });
conc.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vQ; varying vec3 vQn;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vQ=(instanceMatrix*vec4(position,1.0)).xyz; vQn=normal;");
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", `#include <common>\nvarying vec3 vQ; varying vec3 vQn; float hs(vec2 p){ p=fract(p*vec2(0.1031,0.103)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }`)
    .replace("#include <color_fragment>", `#include <color_fragment>\n vec2 q=abs(vQn.x)>0.5?vQ.zy:vQ.xy; float g=ns(q*1.7)*0.5+ns(q*7.0)*0.3+ns(q*31.0)*0.2; diffuseColor.rgb*=0.6+0.7*g; vec2 b=abs(fract(q/vec2(1.23,1.55))-0.5); diffuseColor.rgb*=1.0-0.35*smoothstep(0.488,0.496,max(b.x,b.y)); diffuseColor.rgb*=1.0-0.3*smoothstep(0.5,0.9,ns(vec2(q.x*5.0,q.y*0.35)));`);
};
const doorM = new THREE.MeshPhysicalMaterial({ color: "#4a78b8", emissive: "#3a68a8", emissiveIntensity: 0.42, metalness: 0.35, roughness: 0.3, clearcoat: 0.7 });
const signs = new Map<number, THREE.Texture>();
const sign = (n: number) => {
  if (!signs.has(n)) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    g.fillStyle = "#ffd23f";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#14161d";
    g.font = "800 170px Inter, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(n), 128, 140);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    signs.set(n, t);
  }
  return signs.get(n)!;
};
/** `y`: how far the car has fallen. `blur` 0..1 smears the lamps into streaks. `top`/`bottom`: metres drawn above and below. */
export const Shaft: React.FC<{ y: number; blur: number; up?: number; down?: number; end?: number; front?: boolean; base?: number }> = ({ y, blur, up = 26, down = 90, end, front = true, base = BASE }) => {
  const N = Math.ceil((up + down) / FLOOR) + 2;
  const first = Math.floor((y - up) / FLOOR);
  const walls = useRef<THREE.InstancedMesh>(null);
  const beams = useRef<THREE.InstancedMesh>(null);
  const lamps = useRef<THREE.InstancedMesh>(null);
  const doors = useRef<THREE.InstancedMesh>(null);
  const lampM = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false, vertexColors: false }), []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    let w = 0;
    let b = 0;
    let l = 0;
    let d = 0;
    for (let i = 0; i < N; i++) {
      const f = first + i;
      const yy = y - f * FLOOR; // this floor's height relative to the car floor
      const hidden = end !== undefined && f * FLOOR > end;
      const put = (m: THREE.InstancedMesh | null, k: number, p: V3, s: V3) => {
        if (!m) return;
        o.position.set(...p);
        o.scale.set(...(hidden ? ([0, 0, 0] as V3) : s));
        o.updateMatrix();
        m.setMatrixAt(k, o.matrix);
      };
      put(walls.current, w++, [-SW - 0.1, yy, 0], [0.2, FLOOR, SW * 2]);
      put(walls.current, w++, [SW + 0.1, yy, 0], [0.2, FLOOR, SW * 2]);
      put(walls.current, w++, [0, yy, -SW - 0.1], [SW * 2 + 0.4, FLOOR, 0.2]);
      put(walls.current, w++, front ? [0, yy, SW + 0.1] : [0, -1e4, 0], [SW * 2 + 0.4, FLOOR, 0.2]);
      put(beams.current, b++, [-SW + 0.05, yy + FLOOR / 2, 0], [0.16, 0.2, SW * 2]);
      put(beams.current, b++, [SW - 0.05, yy + FLOOR / 2, 0], [0.16, 0.2, SW * 2]);
      put(beams.current, b++, [0, yy + FLOOR / 2, -SW + 0.05], [SW * 2, 0.2, 0.16]);
      const len = 0.09 + 1.25 * blur;
      for (const x of [-1, 1]) {
        put(lamps.current, l, [x * 1.2, yy + 0.55, -SW + 0.04], [0.1, len, 0.05]);
        lamps.current?.setColorAt(l++, c.set(f % 5 === 0 ? "#ff5a36" : "#ffc46b").multiplyScalar(2.0 - 0.7 * blur));
        put(lamps.current, l, [x * (SW - 0.04), yy + 0.55, 0.9], [0.05, len, 0.1]);
        lamps.current?.setColorAt(l++, c.set("#66d5ff").multiplyScalar(1.9 - 0.7 * blur));
      }
      put(doors.current, d++, [0, yy - 0.2, -SW + 0.03], [1.5, 2.2, 0.06]);
    }
    for (const m of [walls.current, beams.current, lamps.current, doors.current]) if (m) m.instanceMatrix.needsUpdate = true;
    if (lamps.current?.instanceColor) lamps.current.instanceColor.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={walls} args={[box, conc, N * 4]} frustumCulled={false} receiveShadow />
      <instancedMesh ref={beams} args={[box, dark, N * 3]} frustumCulled={false} />
      <instancedMesh ref={lamps} args={[box, lampM, N * 4]} frustumCulled={false} />
      <instancedMesh ref={doors} args={[box, doorM, N]} frustumCulled={false} receiveShadow />
      {Array.from({ length: N }).map((_, i) => {
        const f = first + i;
        const yy = y - f * FLOOR;
        const n = base - f;
        if (n < 1 || yy > 14 || yy < -34) return null;
        return (
          <mesh key={f} position={[0, yy + 1.32, -SW + 0.18]}>
            <planeGeometry args={[0.62, 0.42 + 0.7 * blur]} />
            <meshBasicMaterial map={sign(n)} toneMapped={false} transparent opacity={1 - 0.35 * blur} />
          </mesh>
        );
      })}
      {/* guide rails */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Bar p={[s * (CW / 2 + 0.36), -down / 2 + up / 2, 0]} s={[0.05, up + down, 0.18]} m={steel} />
          <Bar p={[s * (CW / 2 + 0.28), -down / 2 + up / 2, 0]} s={[0.14, up + down, 0.035]} m={steel} />
        </group>
      ))}
      {end !== undefined && <Pit at={y - end} />}
    </group>
  );
};
const hazard = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#4b5058";
  g.fillRect(0, 0, 512, 512);
  g.save();
  g.beginPath();
  g.rect(0, 0, 512, 512);
  g.rect(72, 72, 368, 368);
  g.clip("evenodd");
  for (let i = -8; i < 16; i++) {
    g.fillStyle = i % 2 ? "#ffcc1f" : "#17191f";
    g.beginPath();
    g.moveTo(i * 64, 0);
    g.lineTo(i * 64 + 64, 0);
    g.lineTo(i * 64 + 64 - 512, 512);
    g.lineTo(i * 64 - 512, 512);
    g.fill();
  }
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
})();
const Pit: React.FC<{ at: number }> = ({ at }) => (
  <group position={[0, at, 0]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[SW * 2 + 0.2, SW * 2 + 0.2]} />
      <meshStandardMaterial map={hazard} roughness={0.7} emissive="#ffffff" emissiveMap={hazard} emissiveIntensity={0.35} />
    </mesh>
    {[-0.6, 0.6].map((x) => (
      <group key={x} position={[x, 0, 0]}>
        {Array.from({ length: 7 }).map((_, i) => (
          <mesh key={i} position={[0, 0.06 + i * 0.075, 0]} rotation={[Math.PI / 2, 0.12, 0]} castShadow>
            <torusGeometry args={[0.17, 0.03, 10, 28]} />
            <meshStandardMaterial color="#e23b2e" metalness={0.5} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[0, 0.6, 0]} castShadow>
          <cylinderGeometry args={[0.21, 0.21, 0.06, 28]} />
          <meshStandardMaterial color="#c9d1da" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    ))}
  </group>
);

/** the snapped cable: a frayed end whipping about above the car */
export const Cable: React.FC<{ t: number; from: V3; up: number; whip?: number }> = ({ t, from, up, whip = 1 }) => {
  const geo = useMemo(() => {
    const pts = Array.from({ length: 16 }).map((_, i) => {
      const k = i / 15;
      const a = whip * 0.55 * Math.sin(k * 7 - t * 21) * k ** 0.8;
      const b = whip * 0.5 * Math.cos(k * 5.5 - t * 17) * k ** 0.8;
      return new THREE.Vector3(from[0] + a, from[1] + k * up, from[2] + b);
    });
    return { c: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.03, 8, false), tip: pts[15] };
  }, [t, from[0], from[1], from[2], up, whip]);
  return (
    <group>
      <mesh geometry={geo.c} material={steel} castShadow />
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh key={i} material={steel} position={[geo.tip.x, geo.tip.y + 0.08, geo.tip.z]} rotation={[(hash(i) - 0.5) * 2, 0, (hash(i * 3) - 0.5) * 2]}>
          <cylinderGeometry args={[0.004, 0.007, 0.34, 5]} />
        </mesh>
      ))}
    </group>
  );
};

/** a rooster tail of sparks */
const SN = 260;
const sparkG = new THREE.BoxGeometry(0.012, 1, 0.012);
export const Sparks: React.FC<{ t: number; at: V3; dir: number; k: number; g?: number; size?: number }> = ({ t, at, dir, k, g = 9, size = 1 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const m = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  useLayoutEffect(() => {
    const im = ref.current!;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < SN; i++) {
      const life = 0.22 + 0.4 * hash(i * 3);
      const n = Math.floor(t / life + hash(i));
      const a = (t / life + hash(i) - n) * life;
      const s = i * 7 + n * 131;
      const v = new THREE.Vector3(dir * (0.6 + 3.2 * hash(s)), 5 + 9 * hash(s + 1), (hash(s + 2) - 0.5) * 6);
      const p = new THREE.Vector3(at[0] + v.x * a, at[1] + v.y * a - 0.5 * g * a * a, at[2] + v.z * a);
      const vel = v.clone().setY(v.y - g * a);
      o.position.copy(p);
      o.quaternion.setFromUnitVectors(up, vel.clone().normalize());
      const on = hash(s + 5) < k ? 1 : 0;
      o.scale.set(size * on, 0.035 * vel.length() * on * size, size * on);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      const q = a / life;
      im.setColorAt(i, c.setRGB(3.2 * (1 - q * 0.5), 2.3 * (1 - q) ** 1.2 + 0.25, 1.1 * (1 - q) ** 3));
    }
    im.instanceMatrix.needsUpdate = true;
    im.instanceColor!.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[sparkG, m, SN]} frustumCulled={false} />;
};

/** the safety gear: a wedge jaw that closes on the rail */
export const Jaw: React.FC<{ close: number; heat: number }> = ({ close, heat }) => {
  const hot = new THREE.Color("#ff5a1a").multiplyScalar(heat * 2.2);
  return (
    <group>
      <Bar p={[0, 0.0, 0]} s={[0.12, 0.95, 0.5]} m={steel} />
      <Bar p={[0.0, 0.62, 0]} s={[0.3, 0.26, 0.62]} m={brass} />
      <Bar p={[0.0, -0.62, 0]} s={[0.3, 0.26, 0.62]} m={brass} />
      {[-1, 1].map((s) => (
        <group key={s} position={[0.23, 0.08 * close, s * (0.25 - 0.175 * close)]}>
          <mesh geometry={box} scale={[0.3, 0.66, 0.1]} castShadow receiveShadow>
            <meshPhysicalMaterial color="#d8322a" roughness={0.3} clearcoat={0.8} emissive={hot} />
          </mesh>
          {Array.from({ length: 9 }).map((_, i) => (
            <mesh key={i} geometry={box} position={[0, -0.28 + i * 0.07, -s * 0.055]} scale={[0.28, 0.022, 0.02]}>
              <meshStandardMaterial color="#d3dae2" metalness={0.9} roughness={0.3} emissive={hot} />
            </mesh>
          ))}
        </group>
      ))}
      {[-0.62, 0.62].map((y) => [-0.2, 0.2].map((z) => (
        <mesh key={`${y}${z}`} position={[0.16, y, z]} rotation={[0, 0, Math.PI / 2]} material={steel}>
          <cylinderGeometry args={[0.05, 0.05, 0.05, 6]} />
        </mesh>
      )))}
    </group>
  );
};

/* ---------------- 1945: a stepped tower in fog ---------------- */
export const OldTower: React.FC<{ glow: number }> = ({ glow }) => {
  const parts: [number, number, number, number][] = [[58, 0, 42, 40], [44, 42, 70, 32], [34, 112, 130, 26], [26, 242, 40, 22], [14, 282, 30, 14], [5, 312, 34, 5]];
  const wins = useMemo(() => {
    const im = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ toneMapped: false }), 900);
    const o = new THREE.Object3D();
    let k = 0;
    for (const [w, y0, h, d] of parts.slice(0, 4))
      for (let y = y0 + 5; y < y0 + h - 3; y += 6.2)
        for (let x = -w / 2 + 3; x < w / 2 - 2; x += 4.2) {
          if (Math.abs(x) < 4.4 || hash(k * 3 + x) < 0.35 || k >= 900) continue;
          o.position.set(x, y, d / 2 + 0.1);
          o.scale.set(1.6, 3, 0.2);
          o.updateMatrix();
          im.setMatrixAt(k, o.matrix);
          im.setColorAt(k, new THREE.Color("#ffc878").multiplyScalar(0.45 + 0.6 * hash(k)));
          k++;
        }
    im.count = k;
    im.frustumCulled = false;
    return im;
  }, []);
  return (
    <group>
      {parts.map(([w, y, h, d], i) => (
        <mesh key={i} position={[0, y + h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#9c8f7c" roughness={0.85} />
        </mesh>
      ))}
      <primitive object={wins} />
      {/* the shaft, cut open */}
      <mesh position={[0, 128, 20.4]}>
        <boxGeometry args={[7, 254, 1]} />
        <meshBasicMaterial color={new THREE.Color("#2a1a10").lerp(new THREE.Color("#ff9a3c"), glow * 0.35)} toneMapped={false} />
      </mesh>
      {[-3.6, 3.6].map((x) => (
        <mesh key={x} position={[x, 128, 21]}>
          <boxGeometry args={[0.7, 254, 1.4]} />
          <meshStandardMaterial color="#e0a94a" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
};
