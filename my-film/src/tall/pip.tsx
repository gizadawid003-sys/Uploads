/* Pip for this film: the same build as src/hop/Pip.tsx, with a face that can act (real lids, brows, lips), socks for when he falls
 * out of his shoes, and a leaf that can be fluffed. Also used, in other colours, for the people of the fair. */
import * as THREE from "three";
import { V3, clamp01, lerp, lerpV } from "../kit";
import { S, blinkAt } from "../kit/actor";
import { peelBump } from "../hop/textures";
import { wobble } from "../kit/motion";
import { BALL, Brow, DOT, Eye, LEAFG, MID, Mouth, Sweep, egg, leafM, skin, tearM } from "./cast";

export type G4 = [number, number, number, number?];
/** where he stands: p = the ground between his feet; ry turn, rz lean sideways, rx lean forward, sq stretch, k = height / 1.2 */
export type St = { p: V3; ry?: number; rz?: number; rx?: number; sq?: number; k?: number };
export type Pose = {
  look?: [number, number]; blink?: number; lidL?: number; lidR?: number; squint?: number; sad?: number; wide?: number; pup?: number; wet?: number; tear?: number;
  brow?: number; browL?: number; browR?: number; worry?: number; smile?: number; open?: number; round?: number; mw?: number; blinks?: boolean; mx?: number;
  up?: number; run?: number; stride?: number; high?: number; tuck?: number; kick?: number; handL?: G4; handR?: G4; footL?: G4; footR?: G4;
  leaf?: number; leafZ?: number; wind?: number; noLeaf?: boolean; socks?: boolean; shoe?: string;
};
const UP = 0.98 * S;
const rotOf = (b: St) => new THREE.Euler(b.rx ?? 0, b.ry ?? 0, b.rz ?? 0, "YXZ");
export const mid = (b: St): V3 => { const v = new THREE.Vector3(0, UP * (b.sq ?? 1) * (b.k ?? 1), 0).applyEuler(rotOf(b)); return [b.p[0] + v.x, b.p[1] + v.y, b.p[2] + v.z]; };
/** a point on his body (body units) in the world, and back */
export const toW = (q: V3, b: St): V3 => { const s = b.sq ?? 1, k = S * (b.k ?? 1), x = 1 / Math.sqrt(s), c = mid(b), v = new THREE.Vector3(q[0] * x * k, q[1] * s * k, q[2] * x * k).applyEuler(rotOf(b)); return [c[0] + v.x, c[1] + v.y, c[2] + v.z]; };
export const toB = (w: V3, b: St): V3 => { const s = b.sq ?? 1, k = S * (b.k ?? 1), x = 1 / Math.sqrt(s), c = mid(b), v = new THREE.Vector3(w[0] - c[0], w[1] - c[1], w[2] - c[2]).applyQuaternion(new THREE.Quaternion().setFromEuler(rotOf(b)).invert()); return [v.x / x / k, v.y / s / k, v.z / x / k]; };
export const mixG = (a: V3 | G4, b: V3 | G4, k: number): G4 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k), 1];

const peel = peelBump(); peel.repeat.set(3, 2);
const bodyMs = new Map<string, { body: THREE.Material; lid: THREE.Material }>();
const bodyM = (c: string) => { let m = bodyMs.get(c); if (!m) { const pip = c === "#ff7000"; m = { body: skin(c, { r: 0.46, bump: peel, bumpK: 1.6, coat: 0.45, sheen: pip ? "#ffb070" : "#ffffff", rim: pip ? 0.55 : 0.4, fill: pip ? 0.2 : 0.08, paint: `{ vec2 q = vec2(abs(vO.x),vO.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.,.13,.08), .5*step(0.,vO.z)*(1.-smoothstep(0.,1.,length((q-vec2(.61,-.13))/vec2(.17,.11))))); }` }), lid: skin(pip ? "#ef6c08" : `#${new THREE.Color(c).multiplyScalar(0.8).getHexString()}`, { r: 0.5, bump: peel, bumpK: 1.2, rim: 0.2, fill: pip ? 0.16 : 0.06 }) }; bodyMs.set(c, m); } return m; };
const limbM = skin("#2b2026", { r: 0.5, rim: 0.5, gloss: 0.25 }), gloveM = skin("#eee6d8", { r: 0.85, sheen: "#ffffff", rim: 0.35, fill: 0.12 }), browM = skin("#3a1808", { r: 0.6, rim: 0.15 }), lipM = skin("#7a2408", { r: 0.5, rim: 0.1 }), stemM = skin("#5a3a1e", { r: 0.9, rim: 0.3 });
const soleM = skin("#e8e0d0", { r: 0.8, rim: 0.2, fill: 0.1 }), sockM = skin("#efe6d6", { r: 0.95, rim: 0.4, fill: 0.14, sheen: "#ffffff", paint: `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78,.03,.07), max(smoothstep(.35,.45,vO.z), step(.5,fract(vO.y*2.2+.1))*step(.1,vO.y)));` });
const shoeMs = new Map<string, THREE.Material>();
const shoeM = (c: string) => { let m = shoeMs.get(c); if (!m) { m = skin(c, { r: 0.38, coat: 0.8, rim: 0.4, fill: 0.1 }); shoeMs.set(c, m); } return m; };
const CYL = new THREE.CylinderGeometry(1, 0.9, 1, 16), STEM = new THREE.CylinderGeometry(1, 1.3, 1, 10), LACE = new THREE.BoxGeometry(1, 1, 1);
const proj = egg(0.5, 0.46, 0.48);

export const Hero: React.FC<{ t: number; b: St; pose?: Pose; color?: string; held?: React.ReactNode; heldR?: React.ReactNode; hat?: React.ReactNode }> = ({ t, b, pose: p = {}, color = "#ff7000", held, heldR, hat }) => {
  const k = S * (b.k ?? 1), sy = (b.sq ?? 1) * (1 + 0.010 * Math.sin(t * 3.1)), sx = 1 / Math.sqrt(sy), B = bodyM(color), look = p.look ?? [0, 0], blink = Math.max(p.blink ?? 0, p.blinks === false ? 0 : blinkAt(t));
  const run = p.run ?? 0, st = p.stride ?? 0, up = clamp01(p.up ?? 0), high = p.high ?? 0, wind = p.wind ?? 0;
  const arm = (d: number) => {
    let h: V3 = lerpV([d * 0.78, -0.40, 0.14], [d * 0.62, 0.80, 0.06], up), m: V3 = [d * lerp(0.74, 0.64, up), lerp(-0.06, 0.32, up), 0.08];
    if (run > 0) { const sw = Math.sin(st + (d > 0 ? Math.PI : 0)); h = lerpV(h, [d * 0.6, -0.12 + 0.16 * Math.abs(sw), 0.1 + 0.42 * sw], run); m = lerpV(m, [d * 0.68, -0.26, 0.06 - 0.12 * sw], run); }
    const g = d < 0 ? p.handL : p.handR;
    if (g) { const w = g[3] ?? 1, q: V3 = [g[0], g[1], g[2]], e = lerpV([d * 0.5, -0.02, 0], q, 0.5); h = lerpV(h, q, w); m = lerpV(m, [e[0] + d * 0.12, e[1] - 0.13, e[2] + 0.04], w); }
    return { h, m };
  };
  const leg = (d: number) => {
    const tk = clamp01((p.tuck ?? 0) + (p.kick ?? 0) * 0.45 * Math.sin(t * 26 + (d > 0 ? 0 : Math.PI)));
    let f: V3 = [d * lerp(0.24, 0.28, tk), lerp(-0.86, -0.62, tk), lerp(0.04, 0.24, tk)], m: V3 = [d * lerp(0.24, 0.36, tk), lerp(-0.64, -0.5, tk), 0.1 * tk], pitch = 0;
    if (run > 0) { const a = st + (d > 0 ? 0 : Math.PI), lift = Math.max(0, Math.cos(a)); f = lerpV(f, [d * 0.2, -0.86 + (0.26 + 0.2 * high) * lift, 0.04 + 0.4 * Math.sin(a) + 0.12 * high * lift], run); m = lerpV(m, [d * 0.22, -0.62 + (0.12 + 0.14 * high) * lift, 0.06 + 0.24 * Math.sin(a) + (0.12 + 0.2 * high) * lift], run); pitch = run * lift * (0.5 * -Math.sin(a) + 0.25); }
    const g = d < 0 ? p.footL : p.footR; if (g) { const w = g[3] ?? 1, q: V3 = [g[0], g[1], g[2]]; f = lerpV(f, q, w); m = lerpV(m, [q[0] * 0.8 + d * 0.06, (q[1] - 0.42) / 2, q[2] * 0.6 + 0.08], w); }
    return { f, m, pitch };
  };
  const ws = p.smile ?? 0.7, eyeP = { r: 0.142, tall: 1.2, lid: B.lid, iris: ["#5a2f12", "#c98238"] as [string, string], look: [look[0], look[1]] as [number, number], squint: p.squint ?? 0, sad: p.sad ?? 0, wide: p.wide ?? 0, pup: p.pup ?? 1, wet: p.wet ?? 0, ir: 0.62, lidOpen: 1 };
  return (
    <group position={mid(b)} rotation={rotOf(b)} scale={k}>
      <group scale={[sx, sy, sx]}>
        <mesh geometry={BALL} material={B.body} scale={[0.5, 0.46, 0.48]} castShadow receiveShadow />
        <mesh geometry={MID} material={stemM} position={[0, 0.455, 0]} scale={[0.05, 0.03, 0.05]} /><mesh geometry={STEM} material={stemM} position={[0, 0.49, 0]} scale={[0.022, 0.06, 0.022]} />
        {!p.noLeaf && <group position={[0.012, 0.515, 0]} rotation={[0.25 + 0.4 * wind * Math.sin(t * 47), 0.2, (p.leaf ?? 0) - 0.1 + 0.3 * wind * Math.sin(t * 61 + 1) + 0.02 * wobble(t, 1.6, 3)]}><group position={[0.17, 0.02, 0]} rotation={[0, 0, p.leafZ ?? 0]}><mesh geometry={LEAFG} material={leafM} castShadow /></group></group>}
        {[-1, 1].map((d) => <Eye key={d} side={d} at={[d * 0.152, 0.12, 0.362]} yaw={0.18} {...eyeP} blink={Math.max(blink, (d < 0 ? p.lidL : p.lidR) ?? 0)} />)}
        {[-1, 1].map((d) => <Brow key={d} side={d} at={[d * 0.158, 0.315 + 0.01 * (p.wide ?? 0), 0.375 - 0.05 * Math.max(0, p.brow ?? 0)]} w={0.115} m={browM} up={(p.brow ?? 0) + ((d < 0 ? p.browL : p.browR) ?? 0)} worry={p.worry ?? 0} thick={0.17} yaw={0.35} arch={0.24} />)}
        <Mouth proj={proj} x={p.mx ?? 0} y={-0.135} w={p.mw ?? lerp(0.105, 0.155, clamp01(ws))} h={0.17} open={p.open ?? 0} smile={ws} round={p.round ?? 0} teeth={1} lip={lipM} lipR={0.0105} />
        {(p.tear ?? 0) > 0 && (() => { const u = p.tear ?? 0, x = 0.215 + 0.03 * u, y = -0.045 - 0.16 * u * u; return <mesh geometry={DOT} material={tearM} position={[x, y, proj(x, y) + 0.008]} scale={[0.02, 0.028 + 0.01 * u, 0.014]} />; })()}
        {hat}
        {[-1, 1].map((d) => { const a = arm(d); return <group key={d}><Sweep pts={[[d * 0.42, -0.02, 0], a.m, a.h]} r={0.034} m={limbM} seg={16} n={9} /><group position={a.h}><mesh geometry={MID} material={gloveM} scale={[0.098, 0.108, 0.088]} castShadow /><mesh geometry={MID} material={gloveM} position={[d * -0.06, 0.03, 0.04]} scale={[0.036, 0.052, 0.036]} castShadow /><mesh geometry={CYL} material={gloveM} position={[0, -0.09, 0]} scale={[0.07, 0.03, 0.07]} />{d < 0 ? held : heldR}</group></group>; })}
        {[-1, 1].map((d) => { const l = leg(d); return <group key={d}><Sweep pts={[[d * 0.2, -0.4, 0], l.m, l.f]} r={0.038} m={limbM} seg={16} n={9} />
          <group position={[l.f[0], l.f[1] - 0.04, l.f[2] + 0.07]} rotation={[l.pitch, d * 0.08, 0]}>{p.socks
            ? <><mesh geometry={BALL} material={sockM} position={[0, -0.028, -0.01]} scale={[0.07, 0.05, 0.125]} castShadow /><mesh geometry={BALL} material={sockM} position={[0, 0.045, -0.075]} scale={[0.052, 0.07, 0.052]} castShadow /></>
            : <><mesh geometry={MID} material={shoeM(p.shoe ?? "#ff1838")} scale={[0.115, 0.08, 0.18]} castShadow /><mesh geometry={MID} material={soleM} position={[0, -0.045, 0]} scale={[0.122, 0.035, 0.188]} castShadow /><mesh geometry={MID} material={soleM} position={[0, 0, 0.14]} scale={[0.07, 0.04, 0.05]} />{[0, 1, 2].map((i) => <mesh key={i} geometry={LACE} material={soleM} position={[0, 0.07 - i * 0.005, 0.02 + i * 0.04]} rotation={[0.5, 0, 0]} scale={[0.07, 0.008, 0.01]} />)}</>}
          </group></group>; })}
      </group>
    </group>
  );
};
