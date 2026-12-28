/* Pip for this film: the same tangerine as everywhere else (src/hop/Pip.tsx), with a face that can act and feet that stay where they are planted.
 * Hands, feet and gaze are given in world space, so what he holds, stands on and looks at is always really there. */
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { peelBump } from "../hop/textures";
import { V3, clamp01, lerp, smooth } from "../kit";
import { blinkAt } from "../kit/actor";
import type { Bod } from "../float/people";
import { into as into0, out as out0 } from "../float/people";

const S = 1.2 / 1.44;
export const STAND = 0.98 * S; // height of his middle when he stands on the floor
const ball = new THREE.SphereGeometry(1, 56, 40), mid = new THREE.SphereGeometry(1, 26, 18), box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1.3, 1, 12), cuffG = new THREE.CylinderGeometry(1, 0.9, 1, 16), halfUp = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
const peel = peelBump(); peel.repeat.set(3, 2);
const M = {
  body: new THREE.MeshPhysicalMaterial({ color: "#ff7000", roughness: 0.48, bumpMap: peel, bumpScale: 1.6, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.4, sheenColor: new THREE.Color("#ffb070"), sheenRoughness: 0.6 }),
  stem: new THREE.MeshStandardMaterial({ color: "#5a3a1e", roughness: 0.9 }),
  leaf: new THREE.MeshPhysicalMaterial({ color: "#3e9a3a", roughness: 0.45, clearcoat: 0.5, side: THREE.DoubleSide }),
  sclera: new THREE.MeshPhysicalMaterial({ color: "#f3f0ea", roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }),
  iris: new THREE.MeshStandardMaterial({ color: "#6b4524", roughness: 0.35 }),
  pupil: new THREE.MeshStandardMaterial({ color: "#0c0708", roughness: 0.2 }),
  spec: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }),
  lid: new THREE.MeshPhysicalMaterial({ color: "#ee7410", roughness: 0.5, bumpMap: peel, bumpScale: 1.2 }),
  limb: new THREE.MeshStandardMaterial({ color: "#2b2026", roughness: 0.55 }),
  glove: new THREE.MeshPhysicalMaterial({ color: "#efece5", roughness: 0.85, sheen: 1, sheenColor: new THREE.Color("#ffffff"), sheenRoughness: 0.8 }),
  shoe: new THREE.MeshPhysicalMaterial({ color: "#ff1838", roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
  sole: new THREE.MeshStandardMaterial({ color: "#f2efe8", roughness: 0.8 }),
  lace: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7 }),
  mouth: new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }),
  brow: new THREE.MeshStandardMaterial({ color: "#3a1d0e", roughness: 0.6 }),
  blush: new THREE.MeshStandardMaterial({ color: "#ff5a52", roughness: 0.6, transparent: true, opacity: 0.35, depthWrite: false }),
  fire: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 0.95, 0.16), toneMapped: false }),
  fire2: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.2, 1.0), toneMapped: false }),
  soot: new THREE.MeshStandardMaterial({ color: "#5b5058", roughness: 0.95 }),
};
const DAYC = new THREE.Color("#ff7000"), DUSKC = new THREE.Color("#ff8e18"), LIDD = new THREE.Color("#ee7410"), LIDN = new THREE.Color("#f08c1c");
export const dusk = (k: number) => { M.body.color.copy(DAYC).lerp(DUSKC, k); M.lid.color.copy(LIDD).lerp(LIDN, k); };
/** everything his face can do. Leave things out for a calm, friendly face */
export type Face = {
  /** where he looks: -1..1 across and up, seen from his own side: +x is his left hand side on screen when he faces us = screen right */ look?: [number, number];
  /** -1 = corners right down, 1 = big smile */ smile?: number;
  /** 0 = shut, 1 = wide open */ open?: number;
  /** 0..1 = a round "oh" */ oh?: number;
  /** 0..1 brows up */ up?: number;
  /** 1 = worried (inner ends up), -1 = determined */ worry?: number;
  /** lifts one brow: >0 the +x one */ quirk?: number;
  /** 0..1 upper lids down, on top of blinks */ lids?: number;
  /** 0..1 lower lids pushed up by the cheeks: a smile that reaches the eyes */ low?: number;
  /** eye size, 1 = normal */ wide?: number;
  /** pupil and iris size, 1 = normal, 0.6 = fright, 1.25 = love */ pupil?: number;
  /** 0..1 a flame mirrored in his eyes */ fire?: number;
  /** 0..1 wet, trembling light in the eyes */ wet?: number;
  /** mouth pushed to one side */ side?: number;
  blink?: number; blush?: number; wobble?: number;
};
export const mixFace = (a: Face, b: Face, k: number): Face => { const o: Face = {}, d: Record<string, number> = { wide: 1, pupil: 1, smile: 0.6, open: 0.15 }, q = clamp01(k); for (const n of ["smile", "open", "oh", "up", "worry", "quirk", "lids", "low", "wide", "pupil", "fire", "wet", "side", "blush", "blink", "wobble"] as const) o[n] = lerp(a[n] ?? d[n] ?? 0, b[n] ?? d[n] ?? 0, q); o.look = [lerp(a.look?.[0] ?? 0, b.look?.[0] ?? 0, q), lerp(a.look?.[1] ?? 0, b.look?.[1] ?? 0, q)]; return o; };
/** a face at every key, `s` seconds to change into it, then it holds: poses, not drifting. [time, face, seconds] */
export const acting = (t: number, K: [number, Face, number?][]): Face => { let f = K[0][1]; for (let i = 1; i < K.length; i++) { const [a, g, d = 0.12] = K[i]; if (t <= a) break; const u = clamp01((t - a) / d), k = u < 1 ? 1 - (1 - u) ** 3 : 1; f = mixFace(f, g, k); } return f; };

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const Limb: React.FC<{ a: THREE.Vector3; m: THREE.Vector3; b: THREE.Vector3; r: number }> = ({ a, m, b, r }) => {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 22, r, 10, false), [a, m, b, r]);
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} material={M.limb} castShadow />;
};
const skinZ = (x: number, y: number) => 0.48 * Math.sqrt(Math.max(0.02, 1 - (x / 0.5) ** 2 - (y / 0.46) ** 2));
const DARK = new THREE.Color("#3a0c16"), TONGUE = new THREE.Color("#e8607c"), TEETH = new THREE.Color("#f4efe4");
/** the mouth is painted on the peel: it follows the curve of his body at every point */
const Mouth: React.FC<{ smile: number; open: number; oh: number; side: number; wob: number; t: number }> = ({ smile, open, oh, side, wob, t }) => {
  const g = useMemo(() => {
    const U = 26, W = 9, P: number[] = [], C: number[] = [], I: number[] = [], w = lerp(0.125 + 0.03 * Math.max(0, smile) * (0.4 + 0.6 * open), 0.062 + 0.02 * open, oh), H = lerp(0.135, 0.15, oh) * open, y0 = -0.135 + 0.02 * oh, c = new THREE.Color();
    for (let i = 0; i <= U; i++) {
      const u = (i / U) * 2 - 1, e = Math.sqrt(Math.max(0, 1 - u * u)), bend = smile * (1 - oh) * 0.062 * (u * u - 0.55 + 0.3 * Math.max(0, smile) * open) + wob * 0.008 * Math.sin(u * 9 + t * 30), rise = oh * H * 0.45 * e, a = bend + rise + 0.006 * e, b = bend - Math.max(0.0085 * (0.25 + 0.75 * e), H * (1 - 0.45 * oh) * e ** lerp(0.85, 1, oh)), x = u * w + side * 0.05;
      for (let j = 0; j <= W; j++) {
        const v = j / W, y = y0 + lerp(b, a, v), th = open > 0.12 && smile > 0.05 && oh < 0.4 ? smooth(((a - lerp(b, a, v)) < 0.021 ? 1 : 0) * 1) * (Math.abs(u) < 0.86 ? 1 : 0) : 0, tg = open > 0.1 ? smooth((0.42 - 0.35 * u * u * 1.6 - v) * 9) : 0;
        c.copy(DARK).lerp(TONGUE, tg).lerp(TEETH, th); P.push(x, y, skinZ(x, y) + 0.0035); C.push(c.r, c.g, c.b);
        if (i < U && j < W) { const q = i * (W + 1) + j; I.push(q, q + W + 1, q + 1, q + 1, q + W + 1, q + W + 2); }
      }
    }
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); q.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals(); return q;
  }, [smile, open, oh, side, wob, wob > 0 ? t : 0]);
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} material={M.mouth} />;
};
const flameG = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(0.42, -0.42, 0.36, 0.05, 0, 0.72); s.bezierCurveTo(-0.36, 0.05, -0.42, -0.42, 0, -0.5); return new THREE.ShapeGeometry(s, 10); })();

export type HeroProps = {
  t: number; b: Bod; f?: Face; squash?: number;
  /** gloves, world space */ L?: V3; R?: V3;
  /** soles, world space (y = the floor) */ fL?: V3; fR?: V3; toe?: number;
  /** legs running: 0..1 and phase in radians */ run?: number; stride?: number;
  /** the leaf: extra angles, `whip` 0..1 = wind */ leaf?: [number, number]; whip?: number;
  /** elbows: pushes the bend of the arms out (+) or in (-) */ elbow?: number;
  /** dark finger tips after the match has burnt him */ soot?: number;
  blinks?: boolean; tuck?: number; hat?: React.ReactNode;
};
/** world -> his body, with the squash taken out, so that hands land exactly */
export const into = (p: V3, b: Bod, sq = 1): V3 => { const q = into0(p, { ...b, k: b.k ?? 1 }), w = Math.sqrt(sq); return [q[0] * w, q[1] / sq, q[2] * w]; };
export const out = (p: V3, b: Bod, sq = 1): V3 => { const w = 1 / Math.sqrt(sq); return out0([p[0] * w, p[1] * sq, p[2] * w], { ...b, k: b.k ?? 1 }); };
/** the point between his eyes, world space */
export const eyesAt = (b: Bod, sq = 1) => out([0, 0.12, 0.45], b, sq);
/** look values that make him look at a point in the world */
export const lookAt = (p: V3, b: Bod, sq = 1): [number, number] => { const q = into(p, b, sq), d = Math.max(0.12, q[2] - 0.35); return [clamp01(Math.abs(q[0]) / d / 0.75) * Math.sign(q[0]), clamp01(Math.abs(q[1] - 0.12) / d / 0.7) * Math.sign(q[1] - 0.12)]; };

export const Hero: React.FC<HeroProps> = ({ t, b, f = {}, squash = 1, L, R, fL, fR, toe = 0, run = 0, stride = 0, leaf = [0, 0], whip = 0, elbow = 0, soot = 0, blinks = true, tuck = 0, hat }) => {
  const k = b.k ?? 1, sq = squash * (1 + 0.01 * Math.sin(t * 3.1)), sx = 1 / Math.sqrt(sq), smile = f.smile ?? 0.6, open = clamp01(f.open ?? 0.15), oh = clamp01(f.oh ?? 0), up = f.up ?? 0, worry = f.worry ?? 0, wide = f.wide ?? 1, pup = f.pupil ?? 1, low = clamp01(f.low ?? 0), fire = f.fire ?? 0, wet = f.wet ?? 0, look = f.look ?? [0, 0], bl = Math.max(f.blink ?? 0, blinks ? blinkAt(t) : 0), lid = clamp01(Math.max(bl, 0)), lids = clamp01(f.lids ?? 0);
  const arms = [-1, 1].map((s) => {
    const w = s < 0 ? L : R, sw = Math.sin(stride + (s > 0 ? Math.PI : 0)), rest: V3 = [s * lerp(0.76, 0.62, run), lerp(-0.4, -0.1 + 0.16 * Math.abs(sw), run), lerp(0.14, 0.1 + 0.42 * sw, run)], h = w ? into(w, b, sq) : rest, sh = V(s * 0.45, -0.02, 0.02), hd = V(...h), len = hd.distanceTo(sh), sag = Math.max(0.05, 0.34 - 0.22 * len) + elbow * 0.12;
    return { s, sh, h: hd, m: sh.clone().lerp(hd, 0.5).add(V(s * sag * 0.95, -sag * 0.75, 0.03)) };
  });
  const legs = [-1, 1].map((s) => {
    const w = s < 0 ? fL : fR, a = stride + (s > 0 ? 0 : Math.PI), lift = Math.max(0, Math.cos(a)), rest = V(s * lerp(0.24, 0.2, run), lerp(-0.86, -0.86 + 0.26 * lift, run) + 0.28 * tuck, lerp(0.04, 0.04 + 0.4 * Math.sin(a), run) + 0.2 * tuck), g = w ? into([w[0], w[1] + 0.12 * S * k, w[2]], b, sq) : null, ft = g ? V(g[0], g[1], g[2] - 0.03) : rest, hip = V(s * 0.2, -0.38, 0), len = ft.distanceTo(hip), kn = Math.max(0.02, 0.42 - 0.72 * len);
    return { s, hip, ft, m: hip.clone().lerp(ft, 0.5).add(V(s * (0.03 + kn * 0.35), 0, 0.03 + kn + 0.14 * run * lift)), pit: g ? -(b.rx ?? 0) : 0, rol: g ? -(b.rz ?? 0) : 0 };
  });
  const shine = 1 + wet * 0.35 * Math.sin(t * 19), leafA: V3 = [0.25 + leaf[0] + whip * 0.45 * Math.sin(t * 47), 0.2 + whip * 0.3 * Math.sin(t * 31), -0.55 + leaf[1] + whip * 0.35 * Math.sin(t * 53 + 1)];
  return (
    <group position={b.c} rotation={[b.rx ?? 0, b.ry ?? 0, b.rz ?? 0, "ZYX"]} scale={S * k}>
      <group scale={[sx, sq, sx]}>
        <mesh geometry={ball} material={M.body} scale={[0.5, 0.46, 0.48]} castShadow receiveShadow />
        <mesh geometry={mid} material={M.stem} position={[0, 0.455, 0]} scale={[0.05, 0.03, 0.05]} /><mesh geometry={cyl} material={M.stem} position={[0, 0.49, 0]} scale={[0.022, 0.06, 0.022]} />
        <group position={[0.02, 0.52, 0]} rotation={leafA}><mesh geometry={mid} material={M.leaf} position={[0.13, 0, 0]} scale={[0.155, 0.012, 0.068]} castShadow /></group>
        {[-1, 1].map((s) => { const lx = look[0] * 0.047, ly = look[1] * 0.056, ey = wide * (1 + 0.04 * up); return (
          <group key={s} position={[s * 0.15, 0.12, 0.37]} rotation={[0, s * 0.18, 0]} scale={[0.5 + 0.5 * ey, ey, 1]}>
            <mesh geometry={ball} material={M.sclera} scale={[0.14, 0.17, 0.12]} />
            <group position={[lx, ly, 0.095 - 0.35 * (lx * lx + ly * ly) / 0.12]} rotation={[-ly * 2.2, lx * 2.6, 0]} scale={[pup, pup, 1]}>
              <mesh geometry={mid} material={M.iris} scale={[0.074, 0.084, 0.03]} /><mesh geometry={mid} material={M.pupil} position={[0, 0, 0.012]} scale={[0.043 + 0.006 * wet, 0.049 + 0.006 * wet, 0.025]} />
              <mesh geometry={mid} material={M.spec} position={[0.024, 0.032, 0.03]} scale={0.0155 * shine} /><mesh geometry={mid} material={M.spec} position={[-0.019, -0.024, 0.032]} scale={0.007 + 0.006 * wet * shine} />{wet > 0.05 && <mesh geometry={mid} material={M.spec} position={[-0.026, 0.03, 0.03]} scale={0.007 * wet} />}
              {fire > 0.02 && <group position={[-0.016, -0.006, 0.041]} scale={fire * (0.94 + 0.06 * Math.sin(t * 23))}><mesh geometry={flameG} material={M.fire} rotation={[0, 0, 0.1 * Math.sin(t * 11)]} scale={[0.036, 0.05, 1]} /><mesh geometry={flameG} material={M.fire2} position={[0, -0.007, 0.001]} scale={[0.018, 0.027, 1]} /></group>}
            </group>
            <group rotation={[lerp(lerp(-1.2, -0.35, lids) + 0.1 * low, 1.55, lid), 0, s * worry * 0.16 * (1 - lid)]}><mesh geometry={halfUp} material={M.lid} scale={[0.148, 0.178, 0.128]} /></group>
            {low > 0.02 && <group rotation={[lerp(1.3, 0.42, low * (1 - lid)), 0, 0]} scale={[1, -1, 1]}><mesh geometry={halfUp} material={M.lid} scale={[0.1475, 0.1775, 0.1272]} /></group>}
          </group>); })}
        {[-1, 1].map((s) => { const y = 0.315 + 0.055 * up + 0.028 * Math.abs(worry) * (worry > 0 ? 1 : -1.1) + 0.05 * Math.max(0, (f.quirk ?? 0) * s) - 0.018 * Math.max(0, -(f.quirk ?? 0) * s) + 0.03 * (wide - 1), x = s * (0.155 + 0.01 * worry); return <group key={s} position={[x, y, skinZ(x, y) + 0.035]} rotation={[-0.5, s * 0.3, -s * (0.42 * worry - 0.1 + 0.08 * up)]}><mesh geometry={mid} material={M.brow} scale={[0.082, 0.0185, 0.02]} /></group>; })}
        {[-1, 1].map((s) => <mesh key={s} geometry={mid} material={M.blush} position={[s * 0.29, -0.05 + 0.02 * low, 0.375]} rotation={[0, s * 0.62, 0]} scale={[0.075 * (1 + 0.3 * (f.blush ?? 0)), 0.045 * (1 + 0.3 * (f.blush ?? 0)), 0.012]} />)}
        <Mouth t={t} smile={smile} open={open} oh={oh} side={f.side ?? 0} wob={f.wobble ?? 0} />
        {hat}
        {arms.map((a) => <group key={a.s}><Limb a={a.sh} m={a.m} b={a.h} r={0.033} />
          <group position={a.h}><mesh geometry={mid} material={M.glove} scale={[0.095, 0.105, 0.085]} castShadow /><mesh geometry={mid} material={M.glove} position={[a.s * -0.06, 0.03, 0.04]} scale={[0.035, 0.05, 0.035]} castShadow /><mesh geometry={cuffG} material={M.glove} position={[0, -0.09, 0]} scale={[0.07, 0.03, 0.07]} />
            {soot > 0.02 && a.s < 0 && <mesh geometry={mid} material={M.soot} position={[0.03, 0.055, 0.045]} scale={[0.05 * soot, 0.045 * soot, 0.045 * soot]} />}</group></group>)}
        {legs.map((l) => <group key={l.s}><Limb a={l.hip} m={l.m} b={l.ft} r={0.038} />
          <group position={[l.ft.x, l.ft.y - 0.04, l.ft.z + 0.07]} rotation={[l.pit + toe, 0, l.rol]}><mesh geometry={mid} material={M.shoe} scale={[0.115, 0.08, 0.18]} castShadow /><mesh geometry={mid} material={M.sole} position={[0, -0.045, 0]} scale={[0.122, 0.035, 0.188]} castShadow /><mesh geometry={mid} material={M.sole} position={[0, 0, 0.14]} scale={[0.07, 0.04, 0.05]} />{[0, 1, 2].map((i) => <mesh key={i} geometry={box} material={M.lace} position={[0, 0.07 - i * 0.005, 0.02 + i * 0.04]} rotation={[0.5, 0, 0]} scale={[0.07, 0.008, 0.01]} />)}</group></group>)}
      </group>
    </group>
  );
};
