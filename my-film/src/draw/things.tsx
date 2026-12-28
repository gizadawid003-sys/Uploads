/* What came off the page: the dog, the sun, the house, the wrong Lemon. And the tools: a crayon and an eraser. */
import * as THREE from "three";
import { V3, clamp01, hash, lerp, lerpV } from "../kit";
import { Glow } from "../kit/fx";
import { CYL, std } from "../kit/room";
import { Blob, INK, Stroke, cut, line, lump, wax, zig } from "./crayon";

/* ---------------- the dog. Body along x, face always to us, five legs in a row like a comb ---------------- */
const BLUE = wax("#3f9dff", { dir: 0.55 }), BLUEL = wax("#9ad2ff", { dir: 1.0, gap: 0.45 }), PURP = wax("#8a5cf0", { dir: 1.3 }), RED = wax("#ff4b3e", { dir: 0.3 }), BLK = wax("#201b33", { gap: 0.25 }), WHT = wax("#fffdf6", { gap: 0.12, paper: "#dfe6ff" }), PINK = wax("#ff7fa8", { dir: 0.4 }), BLINE = line("#2f7fe0"), ILINE = wax(INK, { gap: 0.2 });
const pupil = new THREE.MeshPhysicalMaterial({ color: "#16122a", roughness: 0.12, clearcoat: 1 }), shineM = new THREE.MeshBasicMaterial({ color: "#ffffff" });
const wetM = new THREE.MeshPhysicalMaterial({ color: "#dff3ff", roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.8, emissive: "#9fd8ff", emissiveIntensity: 0.3 });
const G = { body: lump(0.36, 0.2, 0.18, 1.3, 0.09), skull: lump(0.25, 0.215, 0.2, 2.2, 0.06), snout: lump(0.145, 0.1, 0.12, 0.4, 0.05), nose: lump(0.05, 0.038, 0.036, 1, 0.08), eyeL: lump(0.092, 0.104, 0.055, 3, 0.03), eyeR: lump(0.064, 0.07, 0.045, 5, 0.04), ear: lump(0.075, 0.17, 0.05, 2.7, 0.1), earB: lump(0.09, 0.2, 0.05, 4.1, 0.1), foot: lump(0.075, 0.045, 0.09, 1.9, 0.06), patch: lump(0.115, 0.125, 0.06, 6, 0.08), ball: lump(1, 1, 1, 0, 0), jaw: lump(0.085, 0.07, 0.05, 1, 0.04) };
const HIP = [-0.27, -0.14, 0.0, 0.13, 0.25];
export const REST: V3[] = [[-0.36, -0.385, 0.02], [-0.18, -0.385, -0.03], [0.01, -0.385, 0.05], [0.17, -0.385, -0.03], [0.33, -0.385, 0.03]];
export const DY = 0.425; // body centre above the floor
export const XTRA = 2; // the leg he ran out of blue for
/** where the extra leg goes when he hides it: up behind his own back, toe still showing */
export const HID: V3 = [-0.06, 0.4, -0.15];
export type DogPose = { c: V3; ry?: number; rz?: number; rx?: number; k?: number; sq?: number; mir?: boolean; flat?: number; headOut?: number; feet?: V3[]; hide?: number; look?: [number, number]; ear?: [number, number]; mouth?: number; open?: number; tongue?: number; lick?: number; tail?: number; worry?: number; shut?: number; nerv?: number; head?: V3; headAt?: V3; pup?: number; wet?: number; blur?: number; blurT?: number; held?: React.ReactNode };
export const gait = (f: number, amp = 0.17, lift = 0.15, mess = 2.2): V3[] => REST.map((r, i) => { const q = f + i * mess; return [r[0] * 0.8 + amp * Math.cos(q), r[1] + lift * Math.max(0, Math.sin(q)), r[2]] as V3; });
export const Dog: React.FC<DogPose> = ({ c, ry = 0, rz = 0, rx = 0, k = 1, sq = 1, mir, flat = 1, headOut = 0, feet = REST, hide = 0, look = [0, 0], ear = [0, 0], mouth = 1, open = 0, tongue = 0, lick = 0, tail = 0, worry = 0, shut = 0, nerv = 0, head = [0, 0, 0], headAt = [0, 0, 0], pup = 1, wet = 0, blur = 0, blurT = 0, held }) => {
  const f = Math.max(0.02, flat), hf = Math.max(f, headOut > 0 ? 1 : f);
  const eye = (x: number, y: number, g: THREE.BufferGeometry, r: number, pr: number) => (
    <group position={[x, y, 0.165]} scale={[1, Math.max(0.06, 1 - shut), 1]}>
      <Blob g={g} m={WHT} o={0.012} />
      <group position={[look[0] * r * 0.42, look[1] * r * 0.42, 0.04]}><mesh geometry={G.ball} material={pupil} scale={[pr * pup, pr * pup * 1.08, 0.022]} /><mesh geometry={G.ball} material={shineM} position={[-pr * 0.35, pr * 0.42, 0.018]} scale={pr * 0.3 * Math.max(1, pup * 0.95)} /><mesh geometry={G.ball} material={shineM} position={[pr * 0.35, -pr * 0.35, 0.018]} scale={pr * 0.14 * pup} /></group>
      {wet > 0.02 && <mesh geometry={G.ball} material={wetM} position={[0, -r * 0.72, 0.05]} scale={[r * 0.8 * wet, r * 0.24 * wet, 0.014]} />}
    </group>
  );
  const mz = (x: number) => 0.292 - 2.6 * x * x;
  return (
    <group position={c} rotation={[rx, ry, rz, "ZYX"]} scale={[(mir ? -k : k) * (2 - sq) ** 0.5, k * sq, k]}>
      <group scale={[1, 1, f]}>
        <Blob g={G.body} m={BLUE} />
        <Stroke pts={SCR} r={0.0085} m={BLINE} n={150} cap={false} />
        <Blob g={G.patch} m={PURP} position={[-0.13, 0.05, 0.13]} rotation={[0, -0.2, 0.3]} o={0.008} />
        {/* the tail: he got carried away */}
        <group position={[-0.34, 0.07, 0]} rotation={[0, 0, tail]}><Stroke pts={TAIL} r={0.03} m={BLUE} o={0.011} n={44} /></group>
        {blur < 0.5 ? HIP.map((h, i) => {
          const x = i === XTRA, w = x ? hide : 0, ft = lerpV(feet[i], HID, w), hz = lerp(ft[2] * 0.4, -0.08, w), m = x ? RED : BLUE;
          const kn: V3 = w > 0.02 ? lerpV([(h + ft[0]) / 2 + 0.05, -0.25, ft[2]], [0.05, -0.12, -0.34], w) : [(h + ft[0]) / 2 + 0.045 * (i % 2 ? 1 : -1), (-0.13 + ft[1]) / 2, ft[2]];
          return <group key={i}><Stroke pts={[[h, -0.1, hz], kn, ft]} r={0.034} m={m} o={0.012} n={12} /><Blob g={G.foot} m={m} position={[ft[0] + 0.02, ft[1], ft[2] + 0.02]} rotation={[0, 0, 0.9 * w]} o={0.012} /></group>;
        }) : <group position={[0, -0.29, 0.04]}>{[0, 1, 2].map((j) => <Stroke key={j} pts={Array.from({ length: 34 }).map((_, i) => { const q = i * 0.62 + j * 2.1 - blurT * 26; return [-0.36 + 0.022 * i + 0.1 * Math.cos(q), 0.02 + 0.115 * Math.sin(q), 0.06 * j - 0.04] as V3; })} r={0.0135} m={[BLINE, RED, ILINE][j]} n={150} cap={false} />)}</group>}
      </group>
      {headOut > 0.03 && <Stroke pts={[[0.26, 0.06, 0], [0.36, 0.16, headOut * 0.5], [0.4 + headAt[0], 0.24 + headAt[1], headOut - 0.05]]} r={0.085} m={BLUE} o={0.013} n={16} />}
      <group position={[0.41 + headAt[0], 0.27 + headAt[1], (0.06 + headAt[2]) * f + headOut]} rotation={head} scale={[1, 1, hf]}>
        {/* ears: one up, one that never got the message */}
        <group position={[-0.15, 0.15, -0.02]} rotation={[0, 0, 0.35 + 1.75 * ear[0]]}><Blob g={G.ear} m={PURP} position={[0, 0.13, 0]} /></group>
        <group position={[0.17, 0.13, -0.02]} rotation={[0, 0, -1.15 - 1.35 * ear[1]]}><Blob g={G.earB} m={PURP} position={[0, 0.15, 0]} /></group>
        <Blob g={G.skull} m={BLUE} />
        <Blob g={G.snout} m={BLUEL} position={[0.03, -0.085, 0.165]} o={0.011} />
        {(open > 0.05 || lick > 0.02) && <Blob g={G.jaw} m={BLK} position={[0.03, -0.135 - 0.03 * open, 0.225]} scale={[1, Math.max(0.3, open), 1]} o={0} />}
        {tongue > 0.03 && <group position={[0.045, -0.13 - 0.03 * open, 0.262]}><Stroke pts={[[0, 0, 0], [0.012, -0.07 * tongue, 0.045], [0.03 + 0.1 * lick, lerp(-0.18 * tongue, 0.05, lick), 0.03 + 0.12 * lick]]} r={0.034} m={PINK} o={0.01} n={12} /></group>}
        {nerv > 0.5 ? <Stroke pts={Array.from({ length: 9 }).map((_, i) => { const x = -0.105 + 0.02625 * i; return [0.03 + x, -0.135 + (i % 2 ? 0.02 : -0.012) + 2.6 * x * x, mz(x) - 0.008] as V3; })} r={0.0085} m={ILINE} n={48} />
          : open < 0.35 && <Stroke pts={[-1, -0.5, 0, 0.5, 1].map((q) => [0.03 + 0.1 * q, -0.128 + 0.045 * mouth * (q * q - 0.4), mz(0.1 * q) - 0.006] as V3)} r={0.0095} m={ILINE} n={16} />}
        <Blob g={G.nose} m={BLK} position={[0.03, -0.035, 0.278]} o={0} /><mesh geometry={G.ball} material={shineM} position={[0.015, -0.018, 0.31]} scale={[0.012, 0.008, 0.004]} />
        {eye(-0.09, 0.075, G.eyeL, 0.1, 0.048)}{eye(0.112, 0.06, G.eyeR, 0.068, 0.036)}
        {[-1, 1].map((s) => <group key={s} position={[s < 0 ? -0.095 : 0.115, (s < 0 ? 0.178 : 0.142) + 0.018 * worry, 0.205]} rotation={[0, 0, s * (0.12 - 0.62 * worry)]}><Stroke pts={[[-0.05, 0, 0], [0, 0.012, 0.008], [0.05, 0, 0]]} r={0.0115} m={ILINE} n={8} /></group>)}
        {[-1, 1].map((s) => <Stroke key={`c${s}`} pts={zig(0.036, 0.026, 0, 6, 3, 1.1).map((q) => [q[0] + (s < 0 ? -0.175 : 0.19), q[1] - 0.045, 0.15 - 0.02 * Math.abs(q[0] * 8)] as V3)} r={0.006} m={PINK} n={26} cap={false} />)}
        {held}
      </group>
    </group>
  );
};
const SCR: V3[] = zig(0.355, 0.175, 0, 26, 9, 0.8).map((q) => { const u = clamp01(1 - (q[0] / 0.38) ** 2 - (q[1] / 0.21) ** 2); return [q[0], q[1], 0.183 * Math.sqrt(u) + 0.006]; });
const TAIL: V3[] = Array.from({ length: 15 }).map((_, i) => { const u = i / 14, a = 0.4 + u * 9.2, r = 0.12 * (1 - u) + 0.025; return u < 0.12 ? [-0.09 * (u / 0.12), 0.1 * (u / 0.12), 0] : [-0.17 + r * Math.cos(a), 0.17 + r * Math.sin(a), 0.02 * Math.sin(u * 9)]; });

/* ---------------- the sun. It's a square ---------------- */
const YEL = wax("#ffcf1f", { dir: 0.9, gap: 0.4, glow: 0.1 }), ORA = wax("#ff9a1f", { dir: 0.2, glow: 0.1 });
const sunG = lump(0.34, 0.33, 0.13, 3.1, 0.035, 5.5);
export const Sun: React.FC<{ t: number; at: V3; k?: number; flat?: number; rz?: number; ry?: number; look?: [number, number]; mood?: number; shut?: number; glow?: number; sweat?: boolean }> = ({ t, at, k = 1, flat = 1, rz = 0, ry = 0, look = [0, 0], mood = 1, shut = 0, glow = 0.5 }) => (
  <group position={at} rotation={[0, ry, rz]} scale={[k, k, k * Math.max(0.03, flat)]}>
    {Array.from({ length: 12 }).map((_, i) => { const a = (i / 12) * 6.2832 + 0.05, q = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), r0 = 0.4 * q, l = 0.13 + 0.09 * hash(i * 3) + (flat > 0.5 ? 0.03 * Math.sin(t * 7 + i * 2.4) : 0); return <Stroke key={i} pts={[[r0 * Math.cos(a), r0 * Math.sin(a), 0], [(r0 + l * 0.5) * Math.cos(a + 0.05), (r0 + l * 0.5) * Math.sin(a + 0.05), 0], [(r0 + l) * Math.cos(a), (r0 + l) * Math.sin(a), 0]]} r={0.026} m={ORA} o={0.009} n={6} />; })}
    <Blob g={sunG} m={YEL} o={0.015} />
    {[-1, 1].map((s) => <group key={s} position={[s * 0.11, 0.06 + 0.02 * s, 0.125]} scale={[1, Math.max(0.12, 1 - shut), 1]}><Blob g={s < 0 ? EY1 : EY2} m={WHT} o={0.01} /><mesh geometry={G.ball} material={pupil} position={[0.022 * look[0], 0.022 * look[1], 0.032]} scale={[0.026, 0.03, 0.014]} /></group>)}
    <Stroke pts={[-1, -0.5, 0, 0.5, 1].map((q) => [0.11 * q, -0.115 + 0.06 * mood * (q * q - 0.5), 0.142] as V3)} r={0.012} m={ILINE} n={16} />
    {[-1, 1].map((s) => <Stroke key={`c${s}`} pts={zig(0.045, 0.03, 0.138, 7, 5).map((q) => [q[0] + s * 0.225, q[1] - 0.045, q[2]] as V3)} r={0.007} m={PINK} n={26} cap={false} />)}
    {glow > 0 && flat > 0.5 && <Glow at={[0, 0, -0.1]} s={2.4} color="#ffcf4a" k={0.4 * glow} />}
  </group>
);
const EY1 = lump(0.06, 0.066, 0.03, 2, 0.04), EY2 = lump(0.045, 0.05, 0.03, 4, 0.04);

/* ---------------- the house: a kid's drawing is only ever the front ---------------- */
export const WIPED = { value: -99 };
const WALLM = wax("#ff5247", { dir: 0.5, wipe: WIPED, scale: 0.6 }), ROOFM = wax("#7b4fe0", { dir: 1.1, wipe: WIPED, scale: 0.6 }), DOORM = wax("#2fae5c", { dir: 1.5, scale: 0.7 }), CHIM = wax("#ff9a1f", { dir: 0.2, scale: 0.7 }), SKYM = wax("#8fd0ff", { dir: 0.8, scale: 0.7 });
export const HOLE = 1.62; // height of the middle of the window he will be standing in
const wallG = () => cut("wall", () => { const s = new THREE.Shape(); s.moveTo(-0.98, 0); s.lineTo(0.92, 0.02); s.lineTo(1.05, 1.2); s.lineTo(0.94, 2.36); s.lineTo(-1.04, 2.28); s.lineTo(-0.93, 1.1); s.closePath(); const h = new THREE.Path(); h.moveTo(-0.5, 1.12); h.lineTo(-0.52, 2.08); h.lineTo(0.5, 2.13); h.lineTo(0.52, 1.1); h.closePath(); s.holes.push(h); return s; }, 0.06, 0.035);
const roofG = () => cut("roof", () => { const s = new THREE.Shape(); s.moveTo(-1.26, 2.22); s.lineTo(1.2, 2.34); s.lineTo(0.22, 3.12); s.closePath(); return s; }, 0.12, 0.045);
const doorG = lump(0.19, 0.34, 0.05, 2, 0.05, 5), chimG = lump(0.1, 0.24, 0.09, 1, 0.05, 6), winG = lump(0.17, 0.16, 0.04, 3, 0.05, 6);
/** origin on the floor. fall 0..1 = standing to flat, top toward us */
export const House: React.FC<{ t: number; at: V3; fall?: number; rz?: number; sc?: V3; bits?: boolean; lean?: number; ry?: number }> = ({ t, at, fall = 0, rz = 0, sc = [1, 1, 1], bits = true, lean = 0, ry = 0 }) => (
  <group position={at} rotation={[(fall * Math.PI) / 2 + lean, ry, rz]} scale={sc}>
    <Blob g={wallG()} m={WALLM} o={0.02} wipe={WIPED} /><Blob g={roofG()} m={ROOFM} o={0.02} wipe={WIPED} />
    {bits && <>
      <Blob g={doorG} m={DOORM} position={[-0.52, 0.48, 0.08]} rotation={[0, 0, 0.13]} o={0.014} /><Blob g={G.nose} m={CHIM} position={[-0.4, 0.46, 0.15]} o={0.008} />
      <Blob g={winG} m={SKYM} position={[0.5, 0.62, 0.08]} rotation={[0, 0, -0.16]} o={0.014} /><Stroke pts={[[0.34, 0.65, 0.135], [0.66, 0.6, 0.135]]} r={0.014} m={ILINE} n={4} /><Stroke pts={[[0.51, 0.78, 0.135], [0.48, 0.46, 0.135]]} r={0.014} m={ILINE} n={4} />
      <Blob g={chimG} m={CHIM} position={[-0.72, 2.86, 0]} rotation={[0, 0, 0.55]} o={0.016} />
      <Stroke pts={Array.from({ length: 24 }).map((_, i) => { const u = i / 23, a = u * 20 + t * 3; return [-0.88 - 0.16 * u + (0.05 + 0.1 * u) * Math.cos(a), 3.12 + 0.42 * u + (0.04 + 0.06 * u) * Math.sin(a), 0] as V3; })} r={0.016} m={ILINE} n={110} />
    </>}
  </group>
);

/* ---------------- Lemon, from memory ---------------- */
const LEM = wax("#ffe01f", { dir: 1.0 }), GRN = wax("#4fbf4a", { dir: 0.5 });
const BL = { body: lump(0.33, 0.4, 0.26, 5.5, 0.15), eye: lump(0.15, 0.165, 0.07, 1, 0.05), eye2: lump(0.05, 0.055, 0.04, 2, 0.05), mouth: lump(0.21, 0.085, 0.05, 3, 0.06, 5), foot: lump(0.13, 0.06, 0.09, 2, 0.05) };
export const BadLemon: React.FC<{ t: number; at: V3; k?: number; flat?: number; ry?: number; rz?: number; wave?: number; look?: number; sq?: number; ph?: number }> = ({ t, at, k = 1, flat = 1, ry = 0, rz = 0, wave = 1, look = 0, sq = 1 }) => {
  const w = wave * Math.sin(t * 17), hand = (p: V3, a: number, s: number) => <group position={p} rotation={[0, 0, a]}>{[-0.6, -0.3, 0, 0.3, 0.6, 0.95].map((q, i) => <Stroke key={i} pts={[[0, 0, 0], [0.11 * Math.sin(q), 0.11 * Math.cos(q), 0], [0.17 * Math.sin(q * 1.1) * s, 0.17 * Math.cos(q), 0]]} r={0.014} m={LEM} o={0.008} n={6} />)}</group>;
  const up: V3 = [0.62 + 0.09 * w, 0.42 + 0.05 * Math.abs(w), 0.05];
  return (
    <group position={at} rotation={[0, ry, rz]} scale={[k * (2 - sq) ** 0.5, k * sq, k * Math.max(0.03, flat)]}>
      <Stroke pts={[[0.24, 0.24, 0], [0.5, 0.2, 0.03], up]} r={0.028} m={LEM} o={0.011} n={14} />{hand(up, -0.35 + 0.5 * w, 1)}
      <Stroke pts={[[-0.24, 0.26, 0], [-0.42, 0.05, 0.03], [-0.46, -0.24, 0.05]]} r={0.028} m={LEM} o={0.011} n={14} />{hand([-0.46, -0.24, 0.05], 2.9, -1)}
      <Stroke pts={[[-0.13, -0.32, 0], [-0.17, -0.5, 0], [-0.14, -0.66, 0]]} r={0.03} m={LEM} o={0.011} n={8} /><Stroke pts={[[0.12, -0.32, 0], [0.16, -0.48, 0.03], [0.12, -0.6, 0]]} r={0.03} m={LEM} o={0.011} n={8} />
      <Blob g={BL.foot} m={RED} position={[-0.07, -0.68, 0.02]} o={0.013} /><Blob g={BL.foot} m={RED} position={[0.2, -0.62, 0.02]} rotation={[0, 0, 0.2]} o={0.013} />
      <Blob g={BL.body} m={LEM} o={0.016} />
      <Stroke pts={[[0.02, 0.38, 0], [0.05, 0.5, 0], [0.0, 0.58, 0]]} r={0.02} m={ILINE} n={8} /><Blob g={G.ear} m={GRN} position={[0.14, 0.6, 0]} rotation={[0, 0, -1.2]} o={0.012} />
      <Blob g={BL.eye} m={WHT} position={[-0.11, 0.13, 0.215]} o={0.014} /><mesh geometry={G.ball} material={pupil} position={[-0.16 + 0.05 * look, 0.1, 0.275]} scale={[0.042, 0.046, 0.022]} />
      <Blob g={BL.eye2} m={WHT} position={[0.16, 0.2, 0.22]} o={0.012} /><mesh geometry={G.ball} material={pupil} position={[0.175, 0.215, 0.258]} scale={[0.02, 0.022, 0.012]} />
      <Blob g={BL.mouth} m={WHT} position={[0.03, -0.14, 0.235]} rotation={[0, 0, 0.09]} o={0.015} />
      {Array.from({ length: 8 }).map((_, i) => <Stroke key={i} pts={[[-0.14 + i * 0.049, -0.225 + 0.004 * i, 0.292 - 0.6 * (-0.14 + i * 0.049) ** 2], [-0.135 + i * 0.049, -0.075 + 0.004 * i, 0.292 - 0.6 * (-0.14 + i * 0.049) ** 2]]} r={0.0075} m={ILINE} n={3} />)}<Stroke pts={[[-0.17, -0.165, 0.28], [0.03, -0.145, 0.298], [0.23, -0.125, 0.275]]} r={0.0075} m={ILINE} n={10} />
    </group>
  );
};

/* ---------------- tools ---------------- */
const paperM = new Map<string, THREE.Material>();
const shade = (c: string, k: number) => { const q = `${c}${k}`; let m = paperM.get(q); if (!m) { m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(c).multiplyScalar(k), roughness: 0.5, clearcoat: 0.3 }); paperM.set(q, m); } return m; };
/** a crayon. tip = where it touches, dir = from the tip up the stick */
export const Crayon: React.FC<{ tip: V3; dir: V3; len?: number; r?: number; color?: string }> = ({ tip, dir, len = 0.8, r = 0.052, color = "#3f9dff" }) => {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
  return <group position={tip} quaternion={q}><mesh position={[0, r * 1.1, 0]} rotation={[Math.PI, 0, 0]} material={shade(color, 1)} castShadow><coneGeometry args={[r * 0.8, r * 2.2, 28]} /></mesh><mesh geometry={CYL} material={shade(color, 0.86)} position={[0, r * 2.2 + (len - r * 2.2) / 2, 0]} scale={[r, len - r * 2.2, r]} castShadow /><mesh geometry={CYL} material={shade(color, 1.12)} position={[0, len * 0.55, 0]} scale={[r * 1.03, len * 0.62, r * 1.03]} />{[0.27, 0.83].map((y) => <mesh key={y} geometry={CYL} material={std("#1d1a33", 0.6)} position={[0, len * y, 0]} scale={[r * 1.045, 0.016, r * 1.045]} />)}<mesh geometry={CYL} material={shade(color, 1)} position={[0, len, 0]} scale={[r * 0.95, 0.02, r * 0.95]} /></group>;
};
const EPINK = new THREE.MeshPhysicalMaterial({ color: "#ff6f8d", roughness: 0.85, sheen: 1, sheenColor: new THREE.Color("#ffd0da") }), EBLUE = new THREE.MeshPhysicalMaterial({ color: "#3c62c9", roughness: 0.85, sheen: 1, sheenColor: new THREE.Color("#b5c6ff") }), EIN = std("#ffb3c2", 1);
const halfG = lump(0.15, 0.115, 0.085, 1, 0.012, 7), jag = lump(0.03, 0.104, 0.078, 8, 0.2, 5);
/** the big eraser. gap = how far apart the halves are after the snap */
export const Eraser: React.FC<{ at: V3; rot?: V3; s?: number; gap?: number }> = ({ at, rot = [0, 0, 0], s = 1, gap = 0 }) => (
  <group position={at} rotation={rot} scale={s}>
    {[-1, 1].map((q) => <group key={q} position={[q * (0.145 + gap), -Math.abs(gap) * 0.5, 0]} rotation={[0, 0, -q * gap * 2.4]}><mesh geometry={halfG} material={q < 0 ? EPINK : EBLUE} castShadow receiveShadow />{gap > 0.005 && <mesh geometry={jag} material={EIN} position={[-q * 0.145, 0, 0]} />}</group>)}
  </group>
);
/** bits of rubbed-out drawing */
const CR = ["#ff5247", "#7b4fe0", "#ff9fb4", "#ffb0be"].map((c) => std(c, 1));
export const Crumbs: React.FC<{ a: number; from: (u: number) => V3; n?: number; over?: number; seed?: number; up?: number; col?: number }> = ({ a, from, n = 40, over = 0, seed = 0, up = 1.4, col }) => <>{Array.from({ length: n }).map((_, i) => { const b = a - over * hash(i * 3 + seed); if (b <= 0) return null; const p = from(hash(i * 3 + seed)), q = hash(i * 7 + seed) * 6.28, v = 0.3 + 0.8 * hash(i * 11 + seed), vy = up * (0.5 + 0.8 * hash(i * 5 + seed)); const y = Math.max(0.012, p[1] + vy * b - 4.6 * b * b), bb = Math.min(b, (vy + Math.sqrt(vy * vy + 18.4 * p[1])) / 9.2); return <mesh key={i} geometry={G.ball} material={CR[col ?? i % 4]} position={[p[0] + v * Math.cos(q) * bb, y, p[2] + v * Math.sin(q) * bb]} rotation={[b * 8, i, b * 5]} scale={[0.026 * (0.5 + hash(i)), 0.009, 0.01]} />; })}</>;
/** Pip's own drawn-on leg (body space). draw 0..1 the line, pop 0..1 it becomes real */
export const DrawnLeg: React.FC<{ draw: number; pop: number; foot?: V3 }> = ({ draw, pop, foot = [0.5, -0.8, 0.14] }) => {
  const hip: V3 = [0.3, -0.3, 0.2], kn: V3 = [lerp(hip[0], foot[0], 0.5) + 0.09, (hip[1] + foot[1]) / 2, foot[2] + 0.06];
  if (draw <= 0.01) return null;
  return pop < 0.02 ? <><Stroke pts={[hip, kn, foot]} r={0.02} m={BLINE} k={draw * 1.7} n={20} />{draw > 0.6 && <Stroke pts={[[foot[0] - 0.06, foot[1] + 0.02, foot[2]], [foot[0] + 0.02, foot[1] + 0.07, foot[2] + 0.02], [foot[0] + 0.16, foot[1] + 0.02, foot[2]], [foot[0] + 0.06, foot[1] - 0.05, foot[2]], [foot[0] - 0.06, foot[1], foot[2]]]} r={0.016} m={BLINE} k={(draw - 0.6) * 2.5} n={24} />}</>
    : <><Stroke pts={[hip, kn, foot]} r={0.02 + 0.03 * pop} m={BLUE} o={0.014} n={18} /><Blob g={PF} m={BLUE} position={[foot[0] + 0.04, foot[1], foot[2] + 0.05]} scale={0.35 + 0.65 * pop} o={0.015} /></>;
};
const PF = lump(0.135, 0.085, 0.17, 1.4, 0.08);
