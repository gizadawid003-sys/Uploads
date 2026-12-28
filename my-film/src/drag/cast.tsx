/* DRAG: the cast. Keith (a chicken in cardboard dragon wings), the real dragon (look at her comb), the gas can with its dial, the fire,
 * four chess knights and small props. All pure functions of props. +z is everyone's front. */
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { V3, clamp01, hash, lerp, lerpV, smooth } from "../kit";
import { Puff, Puffs } from "../kit/fx";
import { wobble } from "../kit/motion";
import { BALL, DOT, Eye, MID, Sweep, skin, sweep } from "../tall/cast";

type N2 = [number, number];
const PI = Math.PI, TAU = PI * 2;
const V = (p: V3) => new THREE.Vector3(...p);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 28), CONE = new THREE.ConeGeometry(1, 1, 18), BOX = new THREE.BoxGeometry(1, 1, 1), TOR = new THREE.TorusGeometry(1, 0.12, 10, 40);
export const eul = (r: V3) => new THREE.Euler(r[0], r[1], r[2], "YXZ");
/** a point given in somebody's own units, in the world */
export const place = (q: V3, at: V3, r: V3 = [0, 0, 0], s = 1): V3 => { const v = V(q).multiplyScalar(s).applyEuler(eul(r)); return [at[0] + v.x, at[1] + v.y, at[2] + v.z]; };

/* ================================================================== cardboard */
const shapeG = (pts: N2[], depth: number, holes = false) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); void holes; return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); };
const card = (hex: string, lines = "") => skin(hex, { r: 0.92, rim: 0.25, fill: 0.1, side: THREE.DoubleSide, head: "float h1(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}",
  paint: `{ float br=n1(vec2(vO.x*9.,vO.y*70.)); diffuseColor.rgb*=0.80+0.36*br; ${lines} vec3 an=abs(normalize(cross(dFdx(vO),dFdy(vO)))); float ed=smoothstep(.5,.75,1.-an.z); diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.42,.25,.11)*(.75+.5*step(.5,fract((vO.x+vO.y)*42.))), ed); }` });
const wingCard = skin("#e0662a", { r: 0.9, rim: 0.3, fill: 0.14, side: THREE.DoubleSide, head: "float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}",
  paint: `{ vec2 p=vO.xy; float w=.5+.5*sin(p.x*61.+7.*sin(p.y*9.))*sin(p.y*47.+p.x*20.); diffuseColor.rgb*=.86+.20*w; vec2 e=vec2(.40,.60); float d=min(sg(p,vec2(0.,.02),e)-.014, min(min(sg(p,e,vec2(.98,.62)),sg(p,e,vec2(.94,.16))),min(sg(p,e,vec2(.62,-.14)),sg(p,e,vec2(.24,-.20))))); diffuseColor.rgb=mix(vec3(.02,.20,.09),diffuseColor.rgb,smoothstep(.016,.024,d)); vec3 an=abs(normalize(cross(dFdx(vO),dFdy(vO)))); float ed=smoothstep(.5,.75,1.-an.z); diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.50,.31,.14)*(.75+.5*step(.5,fract((vO.x+vO.y)*30.))), ed); }` });
const spikeCard = card("#e8a92c"), hornCard = card("#d8c9a4");
const tapeM = skin("#d9cfae", { r: 0.35, rim: 0.3, fill: 0.14, gloss: 0.3 });
/** a cardboard bat wing, about 1 long, root at 0,0, going +x */
const WING = (() => { const q = new THREE.Shape(); q.moveTo(0, -0.06); q.lineTo(0, 0.10); q.quadraticCurveTo(0.20, 0.44, 0.36, 0.62); q.lineTo(0.40, 0.76); q.lineTo(0.46, 0.63); q.quadraticCurveTo(0.74, 0.72, 1.02, 0.62); q.quadraticCurveTo(0.80, 0.42, 0.98, 0.14); q.quadraticCurveTo(0.70, 0.16, 0.65, -0.18); q.quadraticCurveTo(0.46, -0.02, 0.24, -0.24); q.quadraticCurveTo(0.16, -0.06, 0, -0.06); return new THREE.ExtrudeGeometry(q, { depth: 0.024, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -0.012); })();
const SPIKE = shapeG([[-0.075, 0], [0.075, 0], [0.0, 0.15]], 0.02).translate(0, 0, -0.01);

/* ================================================================== KEITH. Units: 1 = top of his head. K = how tall he is in the world */
export const KEITH_H = 0.52;
const feather = skin("#f3ece0", { r: 0.86, sheen: "#ffffff", rim: 0.55, fill: 0.13, paint: `{ float a=atan(vO.x,vO.z+.02); float ro=vO.y*13.; float o=mod(floor(ro),2.)*.5; vec2 c=vec2(fract(a*4.6+o)-.5, fract(ro)); float d=length(vec2(c.x*1.05,(1.-c.y)*.72-.10)); float e=smoothstep(.40,.50,d)*(1.-smoothstep(.60,.80,d)); float body=smoothstep(.80,.55,vO.y); diffuseColor.rgb*=1.-.17*e*body; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.74,.52),.35*smoothstep(.30,.10,vO.y)); }` });
const featherL = skin("#efe6d6", { r: 0.86, sheen: "#ffffff", rim: 0.55, fill: 0.12 }), lidK = skin("#f0d9c4", { r: 0.7, rim: 0.3, fill: 0.12 });
const combM = skin("#d81f26", { r: 0.42, rim: 0.5, fill: 0.2, coat: 0.3 }), beakM = skin("#f0a01e", { r: 0.38, rim: 0.4, fill: 0.14, coat: 0.4 }), legM = skin("#e8941c", { r: 0.55, rim: 0.35, fill: 0.12 }), blushM = skin("#ff9d8a", { r: 0.8, fill: 0.2, opacity: 0.5 }), mouthM = skin("#7a1420", { r: 0.6, fill: 0.12 });
const spineOf = (puff: number, bow: number, neck: number): { p: V3[]; r: (k: number) => number } => {
  const tab = [0.05, 0.17, 0.30 + 0.02 * puff, 0.335 + 0.075 * puff, 0.265 + 0.09 * puff, 0.195 + 0.03 * puff, 0.185, 0.165];
  return { p: [[0, 0.80, -0.60], [0, 0.60, -0.47], [0, 0.44, -0.23], [0, 0.42, 0.04], [0, 0.56 + 0.02 * puff, 0.20 + 0.03 * puff], [0, 0.72 + 0.06 * neck - 0.18 * bow, 0.25 + 0.12 * bow], [0, 0.86 + 0.12 * neck - 0.34 * bow, 0.27 + 0.26 * bow], [0, 0.93 + 0.13 * neck - 0.42 * bow, 0.275 + 0.32 * bow]], r: (k) => { const x = k * (tab.length - 1), i = Math.min(tab.length - 2, Math.floor(x)); return lerp(tab[i], tab[i + 1], smooth(x - i)); } };
};
export type KeithP = { t: number; at: V3; r?: V3; s?: number; look?: N2; turn?: number; nod?: number; tilt?: number; open?: number; blink?: number; lids?: number; puff?: number; bow?: number; neck?: number; walk?: number; flap?: number; proud?: number; worry?: number; wide?: number; happy?: number; glow?: number; costume?: boolean; kick?: number; squash?: number; soot?: number };
export const keithBeak = (p: Pick<KeithP, "at" | "r" | "s" | "turn" | "nod" | "tilt" | "bow" | "neck" | "puff">): V3 => { const b = p.bow ?? 0, n = p.neck ?? 0, h: V3 = [0, 0.93 + 0.13 * n - 0.42 * b, 0.275 + 0.32 * b], q = V([0, 0.0, 0.33]).applyEuler(new THREE.Euler(p.nod ?? 0, p.turn ?? 0, p.tilt ?? 0, "YXZ")); return place([h[0] + q.x, h[1] + q.y, h[2] + q.z], p.at, p.r, KEITH_H * (p.s ?? 1)); };
const Body: React.FC<{ puff: number; bow: number; neck: number }> = ({ puff, bow, neck }) => { const key = [puff, bow, neck].map((x) => x.toFixed(3)).join(); const g = useMemo(() => { const q = spineOf(puff, bow, neck); return sweep(q.p, q.r, 34, 30); /* eslint-disable-next-line */ }, [key]); return <mesh geometry={g} material={feather} castShadow receiveShadow />; };
export const Keith: React.FC<KeithP> = ({ t, at, r = [0, 0, 0], s = 1, look = [0, 0], turn = 0, nod = 0, tilt = 0, open = 0, blink, lids = 0, puff = 0, bow = 0, neck = 0, walk, flap = 0, proud = 0, worry = 0, wide = 0, happy = 0, glow = 0, costume = true, kick = 0, squash = 1 }) => {
  const h: V3 = [0, 0.93 + 0.13 * neck - 0.42 * bow, 0.275 + 0.32 * bow], bl = blink ?? (((t * 0.31 + 0.2) % 1) < 0.03 ? 1 : 0), moving = walk !== undefined, ph = (walk ?? 0) * TAU, fl = flap * Math.sin(t * 38);
  const lid = clamp01(Math.max(bl, lids)), jx = moving ? 0.05 * Math.sin(ph * 2) : 0;
  const leg = (d: number) => { const a = ph + (d > 0 ? PI : 0), l = moving ? Math.max(0, Math.sin(a)) : 0, z = moving ? 0.13 * Math.cos(a) : 0, ks = kick * Math.sin(t * 30 + d * 1.5); return { f: [d * 0.13, 0.02 + 0.13 * l + 0.10 * kick, 0.02 + z + 0.16 * ks] as V3, m: [d * 0.145, 0.17 + 0.05 * l, -0.05 + z * 0.4] as V3, p: l * 0.7 + kick * 0.5 }; };
  return (
    <group position={at} rotation={eul(r)} scale={[KEITH_H * s / Math.sqrt(squash), KEITH_H * s * squash, KEITH_H * s / Math.sqrt(squash)]}>
      <group position={[0, moving ? 0.02 * Math.abs(Math.sin(ph)) : 0.004 * Math.sin(t * 5), 0]} rotation={[0, 0, moving ? 0.07 * Math.sin(ph) : 0]}>
        <Body puff={puff} bow={bow} neck={neck} />
        {[-2, -1, 0, 1, 2].map((i) => <mesh key={i} geometry={MID} material={i % 2 ? featherL : feather} position={[i * 0.05, 0.86 - 0.025 * Math.abs(i), -0.60 - 0.02 * Math.abs(i)]} rotation={[-0.55 + 0.05 * Math.abs(i), 0, -i * 0.22 + 0.03 * wobble(t, 2, i + 9)]} scale={[0.055, 0.20, 0.022]} castShadow />)}
        {[-1, 1].map((d) => <group key={d} position={[d * (0.29 + 0.05 * puff), 0.52, 0.05]} rotation={[0.15, 0, d * (0.10 + 0.9 * flap * 0.6 + 0.5 * fl + 0.35 * proud)]}>{[0, 1, 2].map((i) => <mesh key={i} geometry={MID} material={i === 1 ? featherL : feather} position={[d * 0.015 * i, -0.02 - 0.055 * i, -0.06 - 0.075 * i]} rotation={[0.75 - 0.2 * i, 0, 0]} scale={[0.05, 0.17 - 0.02 * i, 0.12 - 0.015 * i]} castShadow />)}</group>)}
        {[-1, 1].map((d) => { const l = leg(d); return <group key={d}><Sweep pts={[[d * 0.13, 0.26, -0.02], l.m, l.f]} r={[0.030, 0.021]} m={legM} seg={8} /><group position={l.f} rotation={[l.p, d * 0.25, 0]}>{[-0.55, 0, 0.55, PI].map((a, i) => <Sweep key={i} pts={[[0, 0, 0], [Math.sin(a) * 0.05, 0.012, Math.cos(a) * 0.05], [Math.sin(a) * (i === 3 ? 0.07 : 0.115), -0.012, Math.cos(a) * (i === 3 ? 0.07 : 0.115)]]} r={[0.018, 0.011]} m={legM} seg={5} n={6} />)}</group></group>; })}
        {/* the head */}
        <group position={h} rotation={[nod + jx, turn, tilt, "YXZ"]}>
          <mesh geometry={BALL} material={feather} scale={[0.178, 0.182, 0.172]} castShadow />
          {[-1, 1].map((d) => <Eye key={d} side={d} at={[d * 0.088, 0.035, 0.112]} r={0.082} tall={1.22} yaw={0.42} look={[look[0], look[1]]} blink={lid} lid={lidK} iris={["#7a3a10", "#f0a838"]} squint={happy * 0.75} sad={worry * 0.8} wide={wide} ir={0.66} pup={1.15 - 0.3 * wide} />)}
          {[-1, 1].map((d) => <mesh key={d} geometry={DOT} material={blushM} position={[d * 0.135, -0.055, 0.105]} rotation={[0, d * 0.9, 0]} scale={[0.036, 0.024, 0.008]} />)}
          {[-1, 1].map((d) => <mesh key={d} geometry={DOT} material={combM} position={[d * 0.088, 0.152 + 0.015 * wide + 0.012 * worry, 0.135]} rotation={[0.2, d * 0.45, d * (0.42 * proud - 0.5 * worry)]} scale={[0.056, 0.013, 0.016]} />)}
          {/* beak */}
          <group position={[0, -0.022, 0.155]}><mesh geometry={CONE} material={beakM} position={[0, 0.010, 0.062]} rotation={[PI / 2 + 0.10 - open * 0.42, 0, 0]} scale={[0.056, 0.15, 0.036]} castShadow /><group rotation={[open * 0.75, 0, 0]}><mesh geometry={CONE} material={beakM} position={[0, -0.022, 0.045]} rotation={[PI / 2 + 0.05, 0, 0]} scale={[0.045, 0.11, 0.022]} castShadow /></group>{open > 0.1 && <mesh geometry={DOT} material={mouthM} position={[0, -0.006, 0.012]} scale={[0.044, 0.042 * open + 0.006, 0.03]} />}</group>
          {[-1, 1].map((d) => <mesh key={d} geometry={MID} material={combM} position={[d * 0.026, -0.115 - 0.01 * open, 0.150]} rotation={[-0.2 + 0.1 * wobble(t, 3, d + 4), 0, d * 0.12]} scale={[0.027, 0.055, 0.020]} castShadow />)}
          {[[0.17, 0.085, 0.050], [0.205, 0.015, 0.058], [0.175, -0.06, 0.047]].map(([y, z, q], i) => <mesh key={i} geometry={MID} material={combM} position={[0, y, z]} rotation={[-0.3 + i * 0.35 + 0.05 * wobble(t, 4, i), 0, 0.10 * wobble(t, 3, i + 20)]} scale={[0.025, q * 1.45, q]} castShadow />)}
          {costume && <>{[-1, 1].map((d) => <group key={d} position={[d * 0.115, 0.14, -0.03]} rotation={[-0.35, 0, -d * 0.55]}><mesh geometry={SPIKE} material={hornCard} scale={[0.62, 1.05, 1]} castShadow /></group>)}</>}
        </group>
        {costume && <>
          {[-1, 1].map((d) => <group key={d} position={[d * 0.10, 0.70, -0.16]} rotation={[-0.25, d * (0.55 - 0.45 * proud + 0.35 * flap * Math.sin(t * 24)), d * (0.10 + 0.22 * proud) + d * 0.03 * wobble(t, 2.2, d + 2)]} scale={[d * 0.98, 0.98, 0.98]}><mesh geometry={WING} material={wingCard} castShadow /></group>)}
          {[[0.735, -0.10, 0.1], [0.715, -0.24, -0.25], [0.725, -0.38, -0.5]].map(([y, z, a], i) => <group key={i} position={[0, y, z]} rotation={[a, PI / 2, 0]}><mesh geometry={SPIKE} material={spikeCard} castShadow /></group>)}
          <mesh geometry={BOX} material={tapeM} position={[0, 0.748, -0.15]} rotation={[0.12, 0.2, 0]} scale={[0.26, 0.012, 0.05]} /><mesh geometry={BOX} material={tapeM} position={[0, 0.752, -0.17]} rotation={[0.12, -0.35, 0]} scale={[0.24, 0.012, 0.045]} />
        </>}
        {glow > 0 && <pointLight position={[0, 0.6, 0.7]} color="#ff8a2a" intensity={glow * 2.5} distance={2.5} decay={2} />}
      </group>
    </group>
  );
};

/* ================================================================== FIRE: a jet from a to a + dir * len */
export const Jet: React.FC<{ t: number; from: V3; dir: V3; len: number; w?: number; k?: number; n?: number; since?: number; until?: number; seed?: number; speed?: number; hot?: number }> = ({ t, from, dir, len, w = 0.5, k = 1, n = 64, since = -1e3, until = 1e3, seed = 0, speed = 3.0, hot = 1.15 }) => {
  if (k <= 0.01 || t < since || t > until + 0.8) return null;
  const D = V(dir).normalize(), X = new THREE.Vector3(0, 1, 0).cross(D).normalize(), Y = D.clone().cross(X), list: Puff[] = [];
  for (let i = 0; i < n; i++) {
    const life = (0.62 + 0.3 * hash(i * 3 + seed)) * (3 / speed), c = Math.floor(t / life + hash(i * 5 + seed)), u = (t / life + hash(i * 5 + seed)) % 1, born = t - u * life;
    if (born < since || born > until) continue;
    const a = hash(i * 7 + c * 3 + seed) * TAU, R = w * (0.05 + 0.72 * u ** 0.9) * Math.sqrt(hash(i * 11 + c)), z = len * (1 - (1 - u) ** 1.35), p = V(from).addScaledVector(D, z).addScaledVector(X, Math.cos(a) * R).addScaledVector(Y, Math.sin(a) * R + 0.16 * len * u * u * 0.5);
    list.push({ p: [p.x, p.y, p.z], r: k * w * (0.10 + 0.52 * u ** 0.8) * (0.8 + 0.4 * hash(i + c)), heat: 0.80 - 0.40 * u, o: 1 - Math.max(0, u - 0.55) * 1.9, s: hash(i * 13 + c + seed) });
  }
  return <><Puffs list={list} t={t} hot={hot} max={n} smoke="#4a3a36" /><pointLight position={[from[0] + D.x * len * 0.35, from[1] + D.y * len * 0.35, from[2] + D.z * len * 0.35]} color="#ff8a30" intensity={k * w * 9} distance={len * 1.6} decay={1.6} /></>;
};

/* ================================================================== THE GAS CAN. Origin = its foot; the dial looks to +z */
const canM = skin("#c8262c", { r: 0.3, coat: 0.7, rim: 0.4, fill: 0.12 }), brassM = skin("#d8a23c", { r: 0.28, coat: 0.8, rim: 0.4, fill: 0.12, metal: 0.3 }), rubberM = skin("#2b2430", { r: 0.6, rim: 0.35 }), needleM = skin("#e01c1c", { r: 0.4, fill: 0.35 });
const dialT = (() => { const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!; g.fillStyle = "#f6f1e4"; g.fillRect(0, 0, 512, 512); const arc = (a: number, b: number, col: string) => { g.strokeStyle = col; g.lineWidth = 44; g.beginPath(); g.arc(256, 300, 170, a, b); g.stroke(); }; arc(PI * 1.0, PI * 1.28, "#e0302c"); arc(PI * 1.28, PI * 1.6, "#f0b02c"); arc(PI * 1.6, PI * 2.0, "#46a64c"); g.fillStyle = "#1c1420"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 64px Inter, sans-serif"; g.fillStyle = "#c81e1e"; g.fillText("EMPTY", 256, 404); g.fillStyle = "#1c1420"; g.font = "900 40px Inter, sans-serif"; g.fillText("FULL", 392, 344); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
const dialM = skin("#ffffff", { r: 0.4, map: dialT, fill: 0.24 }), DISC = new THREE.CircleGeometry(1, 48), canBody = new THREE.LatheGeometry([[0, 0], [0.9, 0], [1, 0.08], [1, 1.5], [0.86, 1.86], [0.46, 2.06], [0.3, 2.1], [0.3, 2.3], [0, 2.3]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
/** fuel 0..1 on the dial; nozzle = where the hose ends (world), aim = its direction */
export const GasCan: React.FC<{ at: V3; r?: V3; s?: number; fuel: number; shiver?: number; t?: number; nozzle?: V3; aim?: V3; spark?: number }> = ({ at, r = [0, 0, 0], s = 0.17, fuel, shiver = 0, t = 0, nozzle, aim = [0, 0, 1], spark = 0 }) => {
  const a = lerp(PI, 0, clamp01(fuel)) + shiver * 0.05 * Math.sin(t * 60), top = place([0, 2.25, 0], at, r, s), q = nozzle ? new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(aim).normalize()) : undefined;
  return <>
    <group position={at} rotation={eul(r)} scale={s}>
      <mesh geometry={canBody} material={canM} castShadow receiveShadow />{[0.06].map((y) => <mesh key={y} geometry={TOR} material={canM} position={[0, y, 0]} rotation={[PI / 2, 0, 0]} scale={[1.01, 1.01, 0.5]} />)}
      <mesh geometry={CYL} material={brassM} position={[0, 2.35, 0]} scale={[0.2, 0.3, 0.2]} />
      <group position={[0, 1.02, 1.04]}><mesh geometry={CYL} material={brassM} rotation={[PI / 2, 0, 0]} scale={[0.90, 0.2, 0.90]} castShadow /><mesh geometry={DISC} material={dialM} position={[0, 0, 0.105]} scale={0.80} /><mesh geometry={TOR} material={brassM} position={[0, 0, 0.11]} scale={[0.83, 0.83, 0.7]} />
        <group position={[0, -0.137, 0.125]} rotation={[0, 0, a]}><mesh geometry={BOX} material={needleM} position={[0.25, 0, 0]} scale={[0.60, 0.06, 0.02]} /></group><mesh geometry={DOT} material={rubberM} position={[0, -0.137, 0.13]} scale={[0.09, 0.09, 0.05]} /></group>
    </group>
    {nozzle && <><Sweep pts={[top, [lerp(top[0], nozzle[0], 0.2), top[1] + 0.12, lerp(top[2], nozzle[2], 0.2)], lerpV([lerp(top[0], nozzle[0], 0.7), Math.min(top[1], nozzle[1]) - 0.16, lerp(top[2], nozzle[2], 0.7)], nozzle, 0.15), [nozzle[0] - aim[0] * 0.22, nozzle[1] - aim[1] * 0.22, nozzle[2] - aim[2] * 0.22]]} r={0.017} m={rubberM} seg={24} />
      <group position={[nozzle[0] - aim[0] * 0.12, nozzle[1] - aim[1] * 0.12, nozzle[2] - aim[2] * 0.12]} quaternion={q}><mesh geometry={CYL} material={brassM} scale={[0.022, 0.26, 0.022]} castShadow /><mesh geometry={CYL} material={canM} position={[0, 0.09, 0]} scale={[0.042, 0.07, 0.042]} castShadow /><mesh geometry={BOX} material={rubberM} position={[0, -0.05, 0.03]} rotation={[0.3, 0, 0]} scale={[0.02, 0.12, 0.02]} /></group>
      {spark > 0 && [0, 1, 2, 3, 4].map((i) => { const w = i * 1.3 + spark * 9; return <mesh key={i} geometry={DOT} position={[nozzle[0] + aim[0] * 0.03 + 0.05 * Math.cos(w) * spark, nozzle[1] + aim[1] * 0.03 + 0.05 * Math.sin(w) * spark, nozzle[2] + aim[2] * 0.03]} scale={0.007}><meshBasicMaterial color={[3, 2.2, 0.9]} toneMapped={false} /></mesh>; })}</>}
  </>;
};

/* ================================================================== a chess knight, 1 tall */
const ivoryM = skin("#e9dcc0", { r: 0.35, coat: 0.6, rim: 0.4, fill: 0.12 }), ebonyM = skin("#3a2620", { r: 0.32, coat: 0.7, rim: 0.5, fill: 0.08 });
const KBASE = new THREE.LatheGeometry([[0, 0], [0.30, 0], [0.31, 0.06], [0.25, 0.11], [0.27, 0.16], [0.19, 0.22], [0.16, 0.30], [0, 0.30]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
const KHEAD = (() => { const s = new THREE.Shape(); s.moveTo(-0.17, 0.26); s.bezierCurveTo(-0.24, 0.55, -0.20, 0.82, -0.02, 0.93); s.lineTo(0.0, 1.02); s.lineTo(0.06, 0.93); s.bezierCurveTo(0.15, 0.88, 0.22, 0.78, 0.30, 0.68); s.bezierCurveTo(0.33, 0.62, 0.28, 0.56, 0.22, 0.57); s.bezierCurveTo(0.14, 0.60, 0.08, 0.60, 0.05, 0.56); s.bezierCurveTo(0.10, 0.48, 0.17, 0.40, 0.17, 0.26); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -0.065); })();
export const Knight: React.FC<{ at: V3; r?: V3; s?: number; dark?: boolean }> = ({ at, r = [0, 0, 0], s = 0.13, dark }) => <group position={at} rotation={eul(r)} scale={s}><mesh geometry={KBASE} material={dark ? ebonyM : ivoryM} castShadow receiveShadow /><mesh geometry={KHEAD} material={dark ? ebonyM : ivoryM} castShadow />{[-1, 1].map((d) => <mesh key={d} geometry={DOT} material={dark ? ivoryM : ebonyM} position={[0.075, 0.80, d * 0.10]} scale={[0.022, 0.026, 0.014]} />)}</group>;
const PBASE = new THREE.LatheGeometry([[0, 0], [0.24, 0], [0.25, 0.06], [0.18, 0.12], [0.12, 0.26], [0.09, 0.42], [0.16, 0.45], [0.08, 0.49], [0.15, 0.56], [0.165, 0.64], [0.13, 0.73], [0, 0.78]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
export const Pawn: React.FC<{ at: V3; s?: number; dark?: boolean; r?: V3 }> = ({ at, s = 0.12, dark, r = [0, 0, 0] }) => <mesh geometry={PBASE} material={dark ? ebonyM : ivoryM} position={at} rotation={r} scale={s} castShadow receiveShadow />;
const boardM = skin("#ffffff", { r: 0.4, coat: 0.35, rim: 0.2, fill: 0.08, paint: `{ vec2 q=floor((vO.xz+.5)*8.); float k=mod(q.x+q.y,2.); diffuseColor.rgb=mix(vec3(.62,.44,.26),vec3(.16,.075,.05),k); }` });
export const ChessBoard: React.FC<{ at: V3; s?: number }> = ({ at, s = 0.72 }) => <group position={at}><mesh geometry={BOX} material={ebonyM} position={[0, -0.02, 0]} scale={[s * 1.09, 0.04, s * 1.09]} castShadow receiveShadow /><group position={[0, 0.002, 0]} scale={[s, 0.006, s]}><mesh geometry={BOX} material={boardM} receiveShadow /></group></group>;

/* ================================================================== THE REAL ONE. Units: metres. Origin = the ground under her chest */
const scaleHead = "float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n2(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=h2(i.xy+i.z*7.1),b=h2(i.xy+vec2(1,0)+i.z*7.1),c=h2(i.xy+vec2(0,1)+i.z*7.1),d=h2(i.xy+vec2(1,1)+i.z*7.1);float e=mix(mix(a,b,f.x),mix(c,d,f.x),f.y);i.z+=1.;a=h2(i.xy+i.z*7.1);b=h2(i.xy+vec2(1,0)+i.z*7.1);c=h2(i.xy+vec2(0,1)+i.z*7.1);d=h2(i.xy+vec2(1,1)+i.z*7.1);return mix(e,mix(mix(a,b,f.x),mix(c,d,f.x),f.y),f.z);} uniform float uSoot;";
const sootU = { uSoot: { value: 0 } };
const scaleP = (k: number) => `{ float ro=vUq.x*${k.toFixed(1)}; float o=mod(floor(ro),2.)*.5; vec2 c=vec2(fract(vUq.y*22.+o)-.5,fract(ro)); float d=length(vec2(c.x,c.y*.8)); float e=smoothstep(.36,.52,d); diffuseColor.rgb*=1.12-.42*e; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.42,.30),.35*n2(vO*1.6)); float bel=smoothstep(.12,.05,abs(vUq.y-.5)); vec3 bl=vec3(.86,.66,.30)*(.78+.22*smoothstep(.0,.25,abs(fract(ro*.5)-.5))); diffuseColor.rgb=mix(diffuseColor.rgb,bl,bel); }`;
const sootP = (zone: string) => `{ float sm=clamp(uSoot*1.5*(${zone})+uSoot*.25*(n2(vO*5.)-.35),0.,1.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.014,.016),smoothstep(.15,.7,sm)*.96); }`;
const hideM = (k: number, zone = "0.") => skin("#1f8a4a", { r: 0.46, rim: 0.7, fill: 0.10, coat: 0.25, head: scaleHead + "varying vec2 vUq;", uni: sootU, vhead: "varying vec2 vUq;", vert: "vUq = uv;", paint: scaleP(k) + sootP(zone) });
const neckM = hideM(34, "smoothstep(.80,1.,vUq.x)*.8"), tailM = hideM(40);
const headM = skin("#23934f", { r: 0.44, rim: 0.7, fill: 0.10, coat: 0.3, head: scaleHead, uni: sootU, paint: `{ vec3 q=vO*7.; vec3 c=abs(fract(q+vec3(0.,.5*mod(floor(q.x),2.),0.))-.5); float e=smoothstep(.30,.50,max(c.x,max(c.y*.9,c.z))); diffuseColor.rgb*=1.10-.26*e; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.60,.28),smoothstep(-.12,-.34,vO.y)*.85); }` + sootP("smoothstep(-.35,.7,vO.z)") });
const jawM = skin("#c9a050", { r: 0.5, rim: 0.5, fill: 0.10, head: scaleHead, uni: sootU, paint: sootP("1.") }), lidD = skin("#1b7a40", { r: 0.5, rim: 0.4, fill: 0.10, head: scaleHead, uni: sootU, paint: sootP(".85") });
const combD = skin("#d8242a", { r: 0.46, rim: 0.6, fill: 0.16, coat: 0.2, head: scaleHead, uni: sootU, paint: sootP(".35") }), hornM = skin("#e6d3a0", { r: 0.4, coat: 0.4, rim: 0.4, fill: 0.10 }), beakD = skin("#e09a24", { r: 0.36, coat: 0.5, rim: 0.4, fill: 0.10, head: scaleHead, uni: sootU, paint: sootP("1.") });
const toothM = skin("#efe6d0", { r: 0.3, coat: 0.5, fill: 0.14 }), maw = skin("#5a0f1c", { r: 0.6, fill: 0.10, side: THREE.DoubleSide }), tongueM = skin("#e0566c", { r: 0.4, coat: 0.5, fill: 0.14 }), nostM = skin("#14301f", { r: 0.8 }), clawM = skin("#2b2026", { r: 0.35, coat: 0.6 }), shinM = skin("#e09a24", { r: 0.5, rim: 0.4, fill: 0.10, paint: "diffuseColor.rgb*=.80+.28*smoothstep(.05,.3,abs(fract(vO.y*7.)-.5));" });
const webM = skin("#b8562a", { r: 0.6, rim: 0.6, fill: 0.16, side: THREE.DoubleSide, paint: "diffuseColor.rgb*=.78+.35*smoothstep(-1.,3.,vO.y);" });
/** head: about 2.1 long (z -0.8 to 1.35), 1.2 wide. A skull that narrows to a snout */
const warpG = (g: THREE.BufferGeometry, f: (p: THREE.Vector3) => void) => { const P = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); f(v); P.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
const SKULL = warpG(new THREE.SphereGeometry(1, 72, 52), (p) => { const z = p.z, s = clamp01((z + 0.1) / 1.1), n = smooth(s); p.x *= lerp(0.62, 0.40, n) * (1 + 0.12 * Math.exp(-(((z - 0.75) / 0.2) ** 2))); p.y = p.y * lerp(0.56, 0.27, n) - 0.10 * n + (p.y > 0 ? 0.05 * Math.exp(-(((z - 0.62) / 0.18) ** 2)) : 0); if (p.y < -0.14) p.y = lerp(p.y, -0.14, 0.75 * n); p.z = z * (z > 0 ? 1.22 : 0.72); });
const JAW = warpG(new THREE.SphereGeometry(1, 56, 30), (p) => { p.x *= lerp(0.50, 0.33, smooth(clamp01(p.z))); p.y = p.y > 0 ? p.y * 0.05 : p.y * 0.19; p.z = p.z * 0.80 + 0.36; });
export type HeadP = { t: number; jaw?: number; look?: N2; blink?: number; squint?: number; brow?: number; sad?: number; wide?: number; soot?: number; steam?: number };
export const DragonHead: React.FC<HeadP> = ({ t, jaw = 0, look = [0, 0], blink = 0, squint = 0, brow = 0, sad = 0, wide = 0, soot = 0 }) => {
  sootU.uSoot.value = soot;
  return <>
    <mesh geometry={SKULL} material={headM} castShadow receiveShadow />
    <group position={[0, -0.16, -0.10]} rotation={[jaw * 0.62, 0, 0]}><mesh geometry={JAW} material={jawM} castShadow />{jaw > 0.04 && <mesh geometry={MID} material={tongueM} position={[0, 0.05, 0.42]} scale={[0.20, 0.05, 0.50]} />}{[-1, 1].map((d) => [0, 1, 2].map((i) => <mesh key={`${d}${i}`} geometry={CONE} material={toothM} position={[d * (0.33 - 0.03 * i), 0.09, 0.50 + 0.17 * i]} scale={[0.045, 0.16, 0.045]} />))}
      {[-1, 1].map((d) => <mesh key={d} geometry={MID} material={combD} position={[d * 0.13, -0.32, 0.62]} rotation={[0.1 * wobble(t, 2, d), 0, d * 0.18]} scale={[0.12, 0.25, 0.09]} castShadow />)}</group>
    {jaw > 0.04 && <mesh geometry={MID} material={maw} position={[0, -0.20, 0.36]} scale={[0.38, 0.09 + 0.16 * jaw, 0.62]} />}
    {[-1, 1].map((d) => [0, 1, 2, 3].map((i) => <mesh key={`${d}${i}`} geometry={CONE} material={toothM} position={[d * (0.40 - 0.045 * i), -0.23, 0.40 + 0.20 * i]} rotation={[PI, 0, 0]} scale={[0.05, i === 2 ? 0.24 : 0.15, 0.05]} castShadow />))}
    {/* the hooked tip: nearly a beak */}
    <mesh geometry={MID} material={beakD} position={[0, -0.115, 1.13]} rotation={[0.75, 0, 0]} scale={[0.17, 0.085, 0.21]} castShadow />
    {[-1, 1].map((d) => <mesh key={d} geometry={DOT} material={nostM} position={[d * 0.15, 0.075, 1.06]} rotation={[0, d * 0.5, d * 0.5]} scale={[0.055, 0.038, 0.05]} />)}
    {[-1, 1].map((d) => <Eye key={d} side={d} at={[d * 0.375, 0.20, 0.26]} r={0.215} tall={1.08} yaw={0.62} look={look} blink={blink} lid={lidD} iris={["#7a4a06", "#ffd23a"]} squint={squint} sad={sad} wide={wide} ir={0.70} pup={0.80 + 0.5 * wide + 0.35 * sad} />)}
    {[-1, 1].map((d) => <group key={d} position={[d * 0.40, 0.44 + 0.095 * wide - 0.05 * brow, 0.32]} rotation={[0.1, d * 0.62, d * (0.42 * brow - 0.40 * sad)]}><mesh geometry={MID} material={lidD} scale={[0.27, 0.075, 0.12]} castShadow /></group>)}
    {[-1, 1].map((d) => <Sweep key={d} pts={[[d * 0.30, 0.38, -0.30], [d * 0.46, 0.62, -0.62], [d * 0.50, 0.70, -1.05], [d * 0.44, 0.92, -1.36]]} r={[0.13, 0.02]} m={hornM} seg={18} n={14} />)}
    {[[0.46, 0.42, 0.13], [0.585, 0.24, 0.19], [0.65, 0.0, 0.23], [0.60, -0.26, 0.21], [0.47, -0.48, 0.16]].map(([y, z, q], i) => <mesh key={i} geometry={MID} material={combD} position={[0, y, z]} rotation={[-0.35 + 0.22 * i + 0.04 * wobble(t, 2, i), 0, 0.05 * wobble(t, 2, i + 8)]} scale={[0.075, q * 1.35, q]} castShadow />)}
    {[-1, 1].map((d) => <group key={d} position={[d * 0.50, 0.02, -0.42]} rotation={[0, d * 0.5, d * 0.25]}>{[0, 1, 2].map((i) => <mesh key={i} geometry={CONE} material={combD} position={[d * 0.10, 0.12 - i * 0.14, -0.16]} rotation={[-PI / 2 + 0.2 - i * 0.2, 0, 0]} scale={[0.09, 0.44 - 0.06 * i, 0.04]} castShadow />)}</group>)}
  </>;
};
const PLUME = new THREE.ConeGeometry(1, 1, 8);
/** head = where the back of her skull is, hr = its rotation. The neck finds its own way there. wings 0 folded .. 1 spread */
export type DragonP = HeadP & { at: V3; ry?: number; head: V3; hr?: V3; hs?: number; wings?: number; flapA?: number; body?: boolean; low?: number; breath?: number };
export const Dragon: React.FC<DragonP> = ({ at, ry = 0, head, hr = [0, 0, 0], hs = 1.15, wings = 0.3, flapA = 0, body = true, low = 0, breath = 0, ...h }) => {
  const t = h.t, loc = useMemo(() => new THREE.Euler(0, -ry, 0), [ry]);
  const hp = V([head[0] - at[0], head[1] - at[1], head[2] - at[2]]).applyEuler(loc), back = V([0, -0.05, -0.62]).multiplyScalar(hs).applyEuler(eul(hr)).applyEuler(loc), end: V3 = [hp.x + back.x, hp.y + back.y, hp.z + back.z];
  const b2 = V([0, 0.0, -1.5]).multiplyScalar(hs).applyEuler(eul([hr[0] * 0.5, hr[1], 0])).applyEuler(loc), e2: V3 = [hp.x + b2.x, hp.y + b2.y + 0.25, hp.z + b2.z], y0 = 3.1 - 1.5 * low + 0.05 * Math.sin(t * 1.9);
  const pts: V3[] = [[0, y0 - 0.5, -3.4], [0, y0 - 0.1, -2.2], [0, y0, -0.8], [0, y0 + 0.75, 0.35], lerpV([0, y0 + 2.0, 0.9], [e2[0], e2[1] + 0.9, e2[2]], 0.32), e2, end];
  const rT = [0.7, 1.35, 1.62 + 0.06 * breath, 1.35, 0.80, 0.52, 0.46], rf = (k: number) => { const x = k * 6, i = Math.min(5, Math.floor(x)); return lerp(rT[i], rT[i + 1], smooth(x - i)); };
  const key = JSON.stringify([pts.map((p) => p.map((q) => q.toFixed(3))), breath.toFixed(2)]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(() => sweep(pts, rf, 60, 30), [key]), cv = useMemo(() => new THREE.CatmullRomCurve3(pts.map(V), false, "centripetal"), [key]); // eslint-disable-line
  const tail = useMemo(() => sweep([[0, 2.6 - 1.5 * low, -3.2], [0.2, 1.9 - 0.9 * low, -5.0], [1.2, 0.9 - 0.3 * low, -6.8], [2.8, 0.5, -8.0], [4.4, 0.55, -8.2]], (k) => lerp(0.72, 0.10, k ** 0.8), 40, 18), [low]);
  const W = wings + flapA * Math.sin(t * 7);
  const wing = (d: number): { bones: V3[][]; g: THREE.BufferGeometry } => {
    const sh: V3 = [d * 1.15, y0 + 0.85, -0.7], up = lerp(0.5, 1, W), sp = lerp(0.35, 1, wings), el: V3 = [sh[0] + d * 2.2 * sp, sh[1] + 2.5 * up, sh[2] - 0.9], tips: V3[] = [[el[0] + d * 3.6 * sp, el[1] + 1.4 * up - 0.4, el[2] - 0.5], [el[0] + d * 3.3 * sp, el[1] - 1.5, el[2] - 1.2], [el[0] + d * 1.9 * sp, el[1] - 2.7, el[2] - 1.7], [el[0] + d * 0.3 * sp, el[1] - 3.0, el[2] - 1.7]], root: V3 = [d * 1.0, y0 + 0.2, -2.4];
    const fan = [sh, ...[tips[0], tips[1], tips[2], tips[3], root]], P: number[] = [], I: number[] = [], N = 7; let c = 0;
    for (let q = 1; q < fan.length - 1; q++) { const A = fan[q], B = fan[q + 1]; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const u = i / N, v = j / N, e = lerpV(A, B, v), o = q === 1 && false ? el : el, sag = 0.20 * Math.sin(PI * v) * u, p = lerpV(o, e, u * (1 - sag)); P.push(p[0], p[1] - 0.15 * Math.sin(PI * v) * u, p[2] - 0.28 * Math.sin(PI * v) * u); if (i < N && j < N) { const k = c + i * (N + 1) + j; I.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); } } c += (N + 1) ** 2; }
    { const b = P.length / 3; [sh, el, root].forEach((p) => P.push(...p)); I.push(b, b + 1, b + 2); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); gg.setIndex(I); gg.computeVertexNormals(); return { bones: [[sh, el], ...tips.map((x) => [el, x])], g: gg };
  };
  const spikes = Array.from({ length: 15 }).map((_, i) => { const u = 0.10 + 0.82 * (i / 14), p = cv.getPoint(u), T = cv.getTangent(u), n = new THREE.Vector3(0, 1, 0).addScaledVector(T, -T.y); if (n.lengthSq() < 0.05) n.set(0, 0, -1); n.normalize(); if (n.dot(new THREE.Vector3(0, 1, -0.3)) < 0) n.negate(); return { p: p.addScaledVector(n, rf(u) * 0.96), n, s: 0.34 + 0.28 * Math.sin(PI * u) }; });
  return <group>
    {body && <group position={at} rotation={[0, ry, 0]}>
      <mesh geometry={g} material={neckM} castShadow receiveShadow /><mesh geometry={tail} material={tailM} castShadow receiveShadow />
      {spikes.map((q, i) => <mesh key={i} geometry={PLUME} material={combD} position={q.p} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.n)} scale={[0.10, q.s * 1.6, q.s * 0.62]} castShadow />)}
      {[-1, 1].map((d) => { const w = wing(d); return <group key={d}><mesh geometry={w.g} material={webM} castShadow receiveShadow />{w.bones.map((b, i) => <Sweep key={i} pts={[b[0], [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2 + 0.12, (b[0][2] + b[1][2]) / 2], b[1]]} r={i ? [0.11, 0.03] : [0.32, 0.17]} m={lidD} seg={12} n={10} />)}</group>; })}
      {[[-1, 0.5], [1, 0.75], [-1, -2.3], [1, -2.3]].map(([d, z], i) => { const f: V3 = [d * (i < 2 ? 1.25 : 1.5), 0.12, z + (i < 2 ? 0.55 : 0.2)], top: V3 = [d * 0.95, y0 - 0.5, z - 0.2]; return <group key={i}><mesh geometry={BALL} material={lidD} position={[top[0], top[1] - 0.15, top[2]]} scale={[0.62, 0.95, 0.72]} castShadow /><Sweep pts={[[top[0], top[1] - 0.6, top[2]], [d * 1.35, 1.0 - 0.4 * low, z - 0.5], [f[0], 0.35, f[2] - 0.25]]} r={[0.36, 0.17]} m={shinM} seg={14} n={14} />{[-0.6, 0, 0.6, PI].map((a, j) => { const L = j === 3 ? 0.45 : 0.78, e: V3 = [f[0] + Math.sin(a) * L, 0.10, f[2] - 0.2 + Math.cos(a) * L]; return <group key={j}><Sweep pts={[[f[0], 0.32, f[2] - 0.25], [lerp(f[0], e[0], 0.55), 0.30, lerp(f[2] - 0.2, e[2], 0.55)], e]} r={[0.16, 0.10]} m={shinM} seg={8} n={12} /><mesh geometry={CONE} material={clawM} position={[e[0] + Math.sin(a) * 0.12, 0.10, e[2] + Math.cos(a) * 0.12]} rotation={[PI / 2, 0, -a]} scale={[0.09, 0.32, 0.09]} castShadow /></group>; })}</group>; })}
    </group>}
    <group position={head} rotation={eul(hr)} scale={hs}><DragonHead {...h} /></group>
  </group>;
};
/** where the tip of her nose is */
export const nose = (head: V3, hr: V3 = [0, 0, 0], hs = 1.15, up = 0.12): V3 => place([0, up, 1.05], head, hr, hs);
void useLayoutEffect;
/** the middle of the dial, in the world */
export const dialAt = (at: V3, r: V3 = [0, 0, 0], s = 0.17): V3 => place([0, 0.95, 1.16], at, r, s);
