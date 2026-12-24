/* Things Pip wears and plays, and the 1989 listening room. Tuba, headphones and hat live in Pip's body space (body radius 0.5). */
import { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { V3, hash, lerp } from "../kit";
import { BALL, BOX, CYL, rbox, std } from "../kit/room";

const GOLD = new THREE.MeshPhysicalMaterial({ color: "#ffbe3d", metalness: 1, roughness: 0.17, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
const GOLD_IN = new THREE.MeshPhysicalMaterial({ color: "#ffa52e", metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide, emissive: "#ff8a1a", emissiveIntensity: 0.12 });
const THROAT = new THREE.MeshStandardMaterial({ color: "#2a1204", roughness: 0.9 });
const SILVER = std("#e8edf2", 0.18, 1), BLACK = std("#20222a", 0.45), CUSH = std("#2d3040", 0.8);

/** a tube along points whose radius changes: brass */
const horn = (pts: V3[], radii: number[], n = 220, m = 20) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal"), fr = c.computeFrenetFrames(n, false);
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, q = u * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(q)), r = lerp(radii[k], radii[k + 1], q - k), p = c.getPointAt(u);
    for (let j = 0; j <= m; j++) { const a = (j / m) * Math.PI * 2, d = fr.normals[i].clone().multiplyScalar(Math.cos(a)).add(fr.binormals[i].clone().multiplyScalar(Math.sin(a))); pos.push(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; idx.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const BELL_R = 0.92;
const bell = () => {
  const v: THREE.Vector2[] = [];
  for (let i = 0; i <= 50; i++) { const u = i / 50; v.push(new THREE.Vector2(0.2 + (BELL_R - 0.2) * (0.16 * u + 0.84 * Math.pow(u, 4.2)), u * 0.98)); }
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI; v.push(new THREE.Vector2(BELL_R + 0.028 * Math.sin(a), 0.98 - 0.028 + 0.028 * Math.cos(a))); }
  return new THREE.LatheGeometry(v, 96);
};
export const BELL: V3 = [0.02, 1.5, 0.12]; // middle of its mouth, body space
/** a sousaphone-style tuba far too big for him. `down` 0..1 = off his lips, `blow` = shaking with the note, `lit` = light inside the bell */
export const Tuba: React.FC<{ t: number; down?: number; blow?: number; lit?: number; keys?: number }> = ({ t, down = 0, blow = 0, lit = 0, keys = 0 }) => {
  const g = useMemo(() => ({
    pipe: horn([[0, -0.12, 0.555], [0.12, -0.15, 0.66], [0.38, -0.17, 0.7], [0.66, -0.06, 0.46], [0.8, 0.1, 0.02], [0.62, 0.22, -0.48], [0.05, 0.12, -0.78], [-0.56, -0.12, -0.58], [-0.84, -0.32, -0.02], [-0.62, -0.46, 0.48], [-0.05, -0.5, 0.74], [0.55, -0.42, 0.6], [0.9, -0.2, 0.05], [0.72, 0.1, -0.52], [0.42, 0.5, -0.8], [0.16, 0.92, -0.95], [0.04, 1.24, -0.92]], [0.022, 0.032, 0.042, 0.048, 0.054, 0.06, 0.066, 0.072, 0.078, 0.086, 0.095, 0.105, 0.118, 0.135, 0.158, 0.2], 420),
    bell: bell(), cup: new THREE.CylinderGeometry(0.062, 0.03, 0.075, 28, 1, true),
  }), []);
  const j = blow * 0.02 * Math.sin(t * 70), sw = blow * 0.03 * Math.sin(t * 41);
  GOLD_IN.emissiveIntensity = 0.1 + lit * 0.55;
  return (
    <group position={[0.02 * down + j, -0.1 * down, 0.03 * down]} rotation={[0.1 * down, -0.34 * down, sw]}>
      <mesh geometry={g.pipe} material={GOLD} castShadow receiveShadow />
      <mesh geometry={g.cup} material={SILVER} position={[0, -0.115, 0.525]} rotation={[-Math.PI / 2 - 0.15, 0, 0]} />
      <group position={[0.04, 1.24, -0.9]} rotation={[Math.PI / 2 - 0.26, 0, 0]} scale={[1 + blow * 0.03 * Math.sin(t * 60), 1, 1 + blow * 0.03 * Math.sin(t * 60)]}>
        <mesh geometry={g.bell} material={GOLD} castShadow receiveShadow /><mesh geometry={g.bell} material={GOLD_IN} scale={[0.985, 0.995, 0.985]} position={[0, 0.006, 0]} />
        <mesh geometry={CYL} material={THROAT} position={[0, 0.03, 0]} scale={[0.205, 0.01, 0.205]} />
        {[0.05, 0.3].map((y) => <mesh key={y} material={GOLD} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.225 + y * 0.2, 0.022, 10, 48]} /></mesh>)}
      </group>
      {/* valves, under his right hand */}
      {[0, 1, 2].map((i) => { const p = keys * 0.03 * Math.max(0, Math.sin(t * 11 + i * 2.1)); return (
        <group key={i} position={[0.12 + i * 0.105, -0.33 + 0.012 * i, 0.735 - 0.03 * i]}>
          <mesh geometry={CYL} material={GOLD} scale={[0.042, 0.1, 0.042]} castShadow /><mesh geometry={CYL} material={SILVER} position={[0, 0.125 - p, 0]} scale={[0.012, 0.04, 0.012]} /><mesh geometry={CYL} material={SILVER} position={[0, 0.165 - p, 0]} scale={[0.034, 0.009, 0.034]} />
          <mesh geometry={CYL} material={SILVER} position={[0, -0.1, 0]} scale={[0.046, 0.014, 0.046]} />
        </group>); })}
    </group>
  );
};
export const GRIP_R: [number, number, number, number] = [0.33, -0.24, 0.8, 1];
export const GRIP_L: [number, number, number, number] = [-0.56, -0.4, 0.62, 1];

const PEEL = new THREE.MeshPhysicalMaterial({ color: "#ff7a10", roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color("#ffb070") });
/** cheeks full of air */
export const Cheeks: React.FC<{ k: number }> = ({ k }) => k < 0.02 ? null : <>{[-1, 1].map((s) => <mesh key={s} geometry={BALL} material={PEEL} position={[s * 0.235, -0.13, 0.345 + 0.05 * k]} scale={([0.06 + 0.115 * k, 0.05 + 0.1 * k, 0.05 + 0.09 * k] as const).map((v) => v * Math.min(1, k / 0.35)) as [number, number, number]} />)}</>;

export const Headphones: React.FC<{ hum?: number; t?: number }> = ({ hum = 0, t = 0 }) => (
  <group position={[0, 0.06, 0.02]}>
    <mesh material={BLACK} castShadow><torusGeometry args={[0.535, 0.034, 14, 60, Math.PI]} /></mesh>
    <mesh material={CUSH} position={[0, -0.012, 0]}><torusGeometry args={[0.505, 0.03, 12, 40, Math.PI * 0.6]} /></mesh>
    {[-1, 1].map((s) => (
      <group key={s} position={[s * (0.53 + 0.012 * hum * Math.sin(t * 90)), -0.03, 0.04]} rotation={[0, 0, Math.PI / 2]}>
        <mesh geometry={CYL} material={CUSH} position={[0, s * 0.02, 0]} scale={[0.165, 0.05, 0.165]} castShadow /><mesh geometry={CYL} material={std("#e63b2e", 0.35)} position={[0, -s * 0.05, 0]} scale={[0.135, 0.045, 0.135]} castShadow />
        <mesh geometry={CYL} material={SILVER} position={[0, -s * 0.1, 0]} scale={[0.07, 0.012, 0.07]} />
      </group>
    ))}
  </group>
);
/** a white sailor hat */
export const Sailor: React.FC = () => { const w = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#fbfbf7", roughness: 0.8, sheen: 0.6 }), []); return (
  <group position={[0.03, 0.44, 0.02]} rotation={[0.06, 0, -0.12]}>
    <mesh material={w} castShadow position={[0, 0.07, 0]}><sphereGeometry args={[0.24, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
    <mesh material={w} castShadow position={[0, 0.06, 0]}><cylinderGeometry args={[0.3, 0.265, 0.13, 48, 1, true]} /></mesh>
    <mesh material={w} position={[0, 0.125, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.293, 0.017, 10, 48]} /></mesh>
    <mesh material={w} position={[0, 0.003, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.262, 0.02, 10, 48]} /></mesh>
  </group>); };

const canvas = (w: number, h: number, f: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
/** his best guess, in crayon: a potato with eyelashes and legs */
export const Drawing: React.FC<{ up: number; t: number }> = ({ up, t }) => {
  const tx = useMemo(() => canvas(1024, 720, (x) => {
    x.fillStyle = "#fffdf4"; x.fillRect(0, 0, 1024, 720); x.lineCap = "round"; x.lineJoin = "round";
    const cr = (c: string, w: number, p: [number, number][], fill?: string) => { for (let k = 0; k < 3; k++) { x.strokeStyle = c; x.globalAlpha = 0.75; x.lineWidth = w * (0.6 + 0.3 * k); x.beginPath(); p.forEach(([a, b], i) => { const j = 5 * (hash(i * 3 + k * 17 + a) - 0.5); if (i) x.lineTo(a + j, b + j); else x.moveTo(a + j, b + j); }); if (fill && !k) { x.globalAlpha = 1; x.fillStyle = fill; x.fill(); } x.stroke(); } x.globalAlpha = 1; };
    const el = (cx: number, cy: number, a: number, b: number, s = 0, e = 6.283): [number, number][] => Array.from({ length: 40 }).map((_, i) => { const q = s + ((e - s) * i) / 39; return [cx + Math.cos(q) * a * (1 + 0.04 * Math.sin(q * 3)), cy + Math.sin(q) * b * (1 + 0.05 * Math.cos(q * 5))]; });
    for (let i = 0; i < 9; i++) cr("#4fb7ff", 9, Array.from({ length: 12 }).map((_, k): [number, number] => [i * 120 - 30 + k * 12, 640 + 18 * Math.sin(k * 0.9 + i)]));
    cr("#2f6fe0", 13, [[770, 330], [900, 200], [985, 220], [900, 330], [985, 430], [890, 440], [770, 390]], "#8ec3ff");
    cr("#2f6fe0", 15, el(470, 360, 330, 185), "#8ec3ff");
    for (let i = 0; i < 26; i++) cr("#5fa4f2", 10, [[210 + i * 20, 250 + 60 * hash(i)], [230 + i * 20, 440 + 60 * hash(i + 9)]]);
    [330, 420, 540, 620].forEach((a) => cr("#2f6fe0", 14, [[a, 520], [a - 6, 610], [a - 42, 616]]));
    cr("#14141c", 9, el(300, 310, 44, 50), "#ffffff"); x.fillStyle = "#14141c"; x.beginPath(); x.arc(288, 318, 22, 0, 7); x.fill();
    [-50, -24, 4].forEach((d) => cr("#14141c", 8, [[300 + d * 0.7, 268], [300 + d * 1.3, 226]]));
    cr("#e5261f", 13, el(290, 400, 90, 52, 0.25, 2.7));
    cr("#14141c", 10, [[380, 180], [384, 60], [510, 54], [516, 176]], "#33333f"); cr("#14141c", 14, [[330, 184], [570, 176]]);
    x.fillStyle = "#e5261f"; x.font = "900 190px Inter, sans-serif"; x.fillText("?", 640, 190); x.font = "900 120px Inter, sans-serif"; x.fillText("?", 90, 170);
  }), []);
  useEffect(() => () => tx.dispose(), [tx]);
  if (up < 0.01) return null;
  return (
    <group position={[0, lerp(-1.5, -0.46, up), 0.74]} rotation={[-0.12 + 0.02 * Math.sin(t * 5), 0, 0.03 * Math.sin(t * 3.1)]}>
      <mesh castShadow><planeGeometry args={[1.12, 0.79]} /><meshStandardMaterial map={tx} roughness={0.9} side={THREE.DoubleSide} emissive="#ffffff" emissiveMap={tx} emissiveIntensity={0.22} /></mesh>
    </group>
  );
};

export const Fish: React.FC<{ t: number }> = ({ t }) => { const m = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#9fd8e8", metalness: 0.35, roughness: 0.22, clearcoat: 1, side: THREE.DoubleSide }), []); const w = Math.sin(t * 26) * 0.5; return (
  <group scale={0.95}>
    <mesh geometry={BALL} material={m} scale={[0.24, 0.12, 0.075]} castShadow />
    <group position={[-0.21, 0, 0]} rotation={[0, w, 0]}><mesh material={m} position={[-0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.2]}><coneGeometry args={[0.12, 0.18, 16]} /></mesh></group>
    <mesh material={m} position={[0.0, 0.11, 0]} rotation={[0, 0, -0.5]} scale={[1, 1, 0.2]}><coneGeometry args={[0.07, 0.12, 12]} /></mesh>
    {[-1, 1].map((s) => <group key={s}><mesh geometry={BALL} position={[0.15, 0.03, s * 0.055]} scale={0.042}><meshStandardMaterial color="#fff" roughness={0.1} /></mesh><mesh geometry={BALL} position={[0.165, 0.032, s * 0.085]} scale={0.02}><meshStandardMaterial color="#111" /></mesh></group>)}
  </group>); };

/* ---------- 1989: the Navy's listening room ---------- */
const chartMat = () => new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 }, odd: { value: 0 } },
  vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `varying vec2 vU; uniform float t, odd; float sq(float x){ return x*x; }
    float h(float n){ return fract(sin(n*127.1)*43758.5); } float n1(float x){ float i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f); return mix(h(i),h(i+1.0),f)*2.0-1.0; }
    float ln(float d,float w){ return smoothstep(w,w*0.35,abs(d)); }
    void main(){ float x=vU.x*6.0+t*1.35; vec3 c=vec3(0.93,0.88,0.72)*(0.94+0.06*n1(x*30.0)); 
      float gx=min(fract(x*2.0),1.0-fract(x*2.0))/2.0, gy=min(fract(vU.y*16.0),1.0-fract(vU.y*16.0))/16.0; c=mix(c,vec3(0.45,0.66,0.55),0.45*max(smoothstep(0.012,0.0,gx),smoothstep(0.0022,0.0,gy)));
      float pen=0.86, on=step(vU.x,pen);
      for(int i=0;i<4;i++){ float fi=float(i); float y=0.09+0.105*fi; float a=0.034*(0.35+0.65*abs(n1(x*0.35+fi*7.0))); float s=a*sin(x*(3.0+fi*0.9)+fi*2.0+1.2*n1(x*0.7+fi)); c=mix(c,vec3(0.10,0.16,0.42),on*ln(vU.y-y-s,0.0115)); }
      float since=(pen-vU.x)*6.0/1.35; float am=odd-since; float k=smoothstep(0.0,0.12,am)*step(0.0,odd); 
      float s2=0.115*k*sin(x*46.0)*(0.75+0.25*sin(x*3.1)); float dd=(vU.y-0.735-s2)/sqrt(1.0+sq(0.115*k*46.0*6.0/3.2*cos(x*46.0)*0.32)); c=mix(c,vec3(0.92,0.10,0.06),on*ln(dd,0.0105));
      gl_FragColor=vec4(c*(0.9+0.1*step(vU.x,pen)),1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
export const Room89: React.FC<{ t: number; odd: number }> = ({ t, odd }) => {
  const m = useMemo(() => ({ chart: chartMat(), wall: std("#33504a", 0.85), steel: std("#5c6e72", 0.42, 0.45), dark: std("#232c30", 0.5, 0.3), desk: std("#7a4b28", 0.5), reel: std("#c9ced2", 0.25, 0.9), tape: std("#3a1f14", 0.4), cream: std("#e9e2cd", 0.7),
    scope: new THREE.MeshBasicMaterial({ color: new THREE.Color("#52ff9a").multiplyScalar(1.5) }), scopeBg: new THREE.MeshBasicMaterial({ color: "#062a18" }), amber: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb038").multiplyScalar(2.2) }), red: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff3420").multiplyScalar(2.4) }), off: std("#3c2a22", 0.5) }), []);
  const g = useMemo(() => ({ rack: rbox(1.7, 2.6, 0.5, 0.05), box: rbox(2.5, 0.34, 1.15, 0.06), spool: rbox(0.1, 0.1, 0.1, 0.02) }), []);
  const cal = useMemo(() => canvas(400, 480, (x) => { x.fillStyle = "#fdfaf0"; x.fillRect(0, 0, 400, 480); x.fillStyle = "#c8281f"; x.fillRect(0, 0, 400, 130); x.fillStyle = "#fff"; x.font = "900 74px Inter, sans-serif"; x.textAlign = "center"; x.fillText("U.S. NAVY", 200, 90, 360); x.fillStyle = "#1a2030"; x.font = "900 170px Inter, sans-serif"; x.fillText("1989", 200, 300, 370); x.fillStyle = "#9aa"; for (let i = 0; i < 21; i++) x.fillRect(38 + (i % 7) * 48, 345 + Math.floor(i / 7) * 42, 30, 24); }), []);
  useLayoutEffect(() => { m.chart.uniforms.t.value = t; m.chart.uniforms.odd.value = odd; });
  const scope = useMemo(() => new THREE.BufferGeometry(), []);
  useLayoutEffect(() => {
    const p: number[] = [], ix: number[] = []; const N = 90;
    for (let i = 0; i <= N; i++) { const u = i / N, x = (u - 0.5) * 0.62, y = 0.1 * Math.sin(u * 13 - t * 9) * Math.sin(Math.PI * u) * (1 + 0.6 * Math.sin(u * 41 + t * 15) * (odd > 0 ? 1 : 0.1)); p.push(x, y - 0.008, 0, x, y + 0.008, 0); if (i < N) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
    scope.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); scope.setIndex(ix);
  });
  const Reel: React.FC<{ at: V3; sp: number; full: number }> = ({ at, sp, full }) => <group position={at} rotation={[0, 0, t * sp]}><mesh geometry={CYL} material={m.tape} rotation={[Math.PI / 2, 0, 0]} scale={[full, 0.03, full]} /><mesh geometry={CYL} material={m.reel} rotation={[Math.PI / 2, 0, 0]} scale={[0.1, 0.05, 0.1]} />{[0, 1, 2].map((i) => <mesh key={i} geometry={BOX} material={m.reel} rotation={[0, 0, (i * Math.PI) / 3]} scale={[0.68, 0.07, 0.035]} position={[0, 0, 0.035]} />)}<mesh material={m.reel}><torusGeometry args={[0.34, 0.018, 8, 48]} /></mesh></group>;
  return (
    <group>
      <mesh geometry={BOX} material={m.wall} position={[0, 2, -2.3]} scale={[12, 9, 0.2]} receiveShadow />
      {Array.from({ length: 9 }).map((_, i) => <mesh key={i} geometry={BOX} material={m.steel} position={[-4 + i, 2, -2.17]} scale={[0.05, 9, 0.05]} />)}
      {/* racks: tape machine and scope either side of him */}
      <group position={[-1.32, 1.35, -1.55]} rotation={[0, 0.28, 0]}><mesh geometry={g.rack} material={m.steel} castShadow receiveShadow /><mesh geometry={BOX} material={m.dark} position={[0, 0.35, 0.24]} scale={[1.55, 1.5, 0.04]} /><Reel at={[-0.36, 0.62, 0.3]} sp={-2.6} full={0.26} /><Reel at={[0.38, 0.62, 0.3]} sp={-3.4} full={0.19} />
        {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} geometry={BALL} material={Math.sin(t * (5 + i) + i * 2) > 0.1 ? (i % 3 ? m.amber : m.red) : m.off} position={[-0.6 + i * 0.24, -0.2, 0.28]} scale={0.035} />)}</group>
      <group position={[1.36, 1.35, -1.55]} rotation={[0, -0.28, 0]}><mesh geometry={g.rack} material={m.steel} castShadow receiveShadow /><mesh geometry={CYL} material={m.dark} position={[0, 0.62, 0.24]} rotation={[Math.PI / 2, 0, 0]} scale={[0.46, 0.05, 0.46]} /><mesh geometry={CYL} material={m.scopeBg} position={[0, 0.62, 0.27]} rotation={[Math.PI / 2, 0, 0]} scale={[0.39, 0.03, 0.39]} /><mesh geometry={scope} material={m.scope} position={[0, 0.62, 0.31]} frustumCulled={false} />
        {[0, 1, 2, 3].map((i) => <mesh key={i} geometry={CYL} material={m.cream} position={[-0.45 + i * 0.3, -0.05, 0.27]} rotation={[Math.PI / 2, 0, 0]} scale={[0.07, 0.03, 0.07]} />)}</group>
      <mesh position={[0.02, 2.36, -2.12]} rotation={[0, 0, -0.03]}><planeGeometry args={[0.8, 0.96]} /><meshStandardMaterial map={cal} roughness={0.85} /></mesh>
      {/* the desk and the chart recorder */}
      <mesh geometry={BOX} material={m.desk} position={[0, 0.2, 0.95]} scale={[5, 0.12, 1.5]} receiveShadow castShadow />
      <group position={[0, 0.42, 0.98]} rotation={[0.5, 0, 0]}>
        <mesh geometry={g.box} material={m.steel} castShadow receiveShadow />
        <mesh position={[0, 0.176, 0.02]} rotation={[-Math.PI / 2, 0, 0]} material={m.chart}><planeGeometry args={[2.3, 0.98]} /></mesh>
        {[-1.17, 1.17].map((x) => <mesh key={x} geometry={CYL} material={m.reel} position={[x, 0.18, 0.02]} rotation={[Math.PI / 2, 0, 0]} scale={[0.05, 0.52, 0.05]} />)}
        {/* pens */}
        <mesh geometry={BOX} material={m.dark} position={[0.88, 0.24, 0.0]} scale={[0.05, 0.05, 1.05]} castShadow />
        {[0.42, 0.317, 0.214, 0.111].map((z, i) => <mesh key={i} geometry={BOX} material={m.dark} position={[0.845, 0.2, z - 0.01]} scale={[0.07, 0.02, 0.018]} />)}
        <mesh geometry={BOX} material={m.red} position={[0.845, 0.21, -0.21 - (odd > 0 ? 0.1 * Math.sin((0.86 * 6 + t * 1.35) * 46) : 0)]} scale={[0.08, 0.025, 0.022]} />
      </group>
      <pointLight position={[-1.6, 2.4, 1.4]} color="#ffb866" intensity={9} distance={9} decay={1.6} />
      <pointLight position={[1.2, 2.0, -0.7]} color="#4dffa0" intensity={3.2} distance={5} decay={1.6} />
    </group>
  );
};
