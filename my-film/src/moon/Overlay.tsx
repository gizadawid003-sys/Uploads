import { AbsoluteFill } from "remotion";
import { SANS, V3, clamp01, lerp, project, smooth, win } from "../kit";
import { BigStat, CutFlash, HookTitle, VoCaptions } from "../kit/v2";
import { moonPos, shotState } from "./scene";
import { DUR, CUTS, ECLIPSE, FAR, S_RIP, JUMP, NEAR, RAIN, RIP, S_ASK, S_GOOD, S_LAP, S_LIGHT, S_RAIN, S_SKY, S_WALL, VO } from "./timeline";
import { wordAt } from "../kit/v2";

const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");
const X90 = wordAt(VO, "tide", /90/);

/** the ISS: a glint crossing in front of the Moon, labelled */
const Iss: React.FC<{ t: number }> = ({ t }) => {
  if (t < S_SKY || t >= S_LIGHT) return null;
  const k = (t - S_SKY) / (S_LIGHT - S_SKY);
  const s = shotState("iss", t, k, t - S_SKY);
  const x = lerp(-0.75, -0.05, k);
  const d = new Array(3) as V3;
  const el = 0.5;
  const v: V3 = [x, Math.sin(el), -Math.cos(el)];
  const l = Math.hypot(...v);
  for (let i = 0; i < 3; i++) d[i] = s.c.pos[i] + (v[i] / l) * 2000;
  const p = project(d, s.c, 1080, 1920);
  const a = smooth(win(t, S_SKY + 0.5, S_SKY + 0.8)) * (1 - smooth(win(t, S_LIGHT - 0.2, S_LIGHT)));
  return (
    <div style={{ position: "absolute", left: p.x, top: p.y, opacity: a }}>
      <div style={{ position: "absolute", left: -9, top: -9, width: 18, height: 18, borderRadius: 9, background: "#fff", boxShadow: "0 0 18px 6px rgba(255,255,255,0.8)" }} />
      <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={10} height={10}>
        <line x1={0} y1={0} x2={-40} y2={70} stroke="#fff" strokeWidth={5} />
      </svg>
      <div style={{ position: "absolute", left: -260, top: 76, fontFamily: SANS, fontWeight: 800, fontSize: 56, color: "#fff", WebkitTextStroke: "7px #000", paintOrder: "stroke fill", whiteSpace: "nowrap" }}>ISS (same height)</div>
    </div>
  );
};

/** meteors: bright streaks falling out of the ring */
const METEORS = Array.from({ length: 16 }, (_, i) => ({ at: (i * 0.37) % 1.9, x: 80 + ((i * 397) % 920), len: 300 + ((i * 131) % 260), ang: 0.35 + ((i * 7) % 5) * 0.08, w: 9 + (i % 3) * 3 }));
const Meteors: React.FC<{ t: number; t0: number; h: number; top?: number }> = ({ t, t0, h, top = 0 }) => {
  const lt = t - t0;
  if (lt < 0) return null;
  return (
    <svg style={{ position: "absolute", left: 0, top, width: 1080, height: h }} width={1080} height={h}>
      <defs>
        <linearGradient id="mt" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity={0} />
          <stop offset="0.85" stopColor="#ffd9a0" stopOpacity={0.9} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={1} />
        </linearGradient>
      </defs>
      {METEORS.map((m, i) => {
        const u = (lt - m.at) / 0.9;
        if (u < 0 || u > 1) return null;
        const y = h * (0.05 + 0.75 * u);
        const x = m.x - u * 300 * Math.cos(m.ang);
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${(180 / Math.PI) * (Math.PI - m.ang) - 180 + 90 + 45})`} opacity={Math.min(1, (1 - u) * 3)}>
            <rect x={-m.len} y={-m.w / 2} width={m.len} height={m.w} fill="url(#mt)" rx={m.w / 2} />
            <circle cx={0} cy={0} r={m.w * 2.2} fill="#ffb35a" opacity={0.5} />
            <circle cx={0} cy={0} r={m.w * 1.2} fill="#fff" />
          </g>
        );
      })}
    </svg>
  );
};

/** the tidal diagram: a long red pull on the near side, a short one on the far side */
const R_M = 1737 / 6371;
const Pulls: React.FC<{ t: number }> = ({ t }) => {
  if (t < NEAR - 0.1 || t >= RIP) return null;
  const k = (t - S_RIP) / (RIP + 0.3 - S_RIP);
  const c = shotState("rip", t, k, t - S_RIP).c;
  const m = moonPos();
  const l = Math.hypot(m[0], m[2]);
  const u = [-m[0] / l, 0, -m[2] / l];
  const at = (d: number) => project([m[0] + u[0] * d, 0, m[2] + u[2] * d], c, 1080, 1920);
  const n0 = at(R_M);
  const f0 = at(-R_M);
  const dir = { x: at(R_M + 0.2).x - n0.x, y: at(R_M + 0.2).y - n0.y };
  const dl = Math.hypot(dir.x, dir.y);
  const ex = dir.x / dl;
  const ey = dir.y / dl;
  const arrow = (p: { x: number; y: number }, len: number, w: number, col: string, a: number, label: string, lx: number, ly: number) => {
    const L = len * a;
    const x2 = p.x + ex * L;
    const y2 = p.y + ey * L;
    const nx = -ey;
    const ny = ex;
    const head = w * 2.2;
    return (
      <g opacity={Math.min(1, a * 2)}>
        <line x1={p.x} y1={p.y} x2={x2 - ex * head * 0.8} y2={y2 - ey * head * 0.8} stroke="#000" strokeWidth={w + 12} strokeLinecap="round" />
        <line x1={p.x} y1={p.y} x2={x2 - ex * head * 0.8} y2={y2 - ey * head * 0.8} stroke={col} strokeWidth={w} strokeLinecap="round" />
        <polygon points={`${x2 + ex * 6},${y2 + ey * 6} ${x2 - ex * head + nx * head},${y2 - ey * head + ny * head} ${x2 - ex * head - nx * head},${y2 - ey * head - ny * head}`} fill={col} stroke="#000" strokeWidth={6} strokeLinejoin="round" />
        <text x={p.x + lx} y={p.y + ly} fill={col} stroke="#000" strokeWidth={10} paintOrder="stroke" fontFamily="Inter, sans-serif" fontWeight={800} fontSize={54} textAnchor="middle">{label}</text>
      </g>
    );
  };
  return (
    <svg style={{ position: "absolute", left: 0, top: 0 }} width={1080} height={1920}>
      {arrow(n0, 300, 30, "#ff3b3b", smooth(win(t, NEAR - 0.1, NEAR + 0.3)), "STRONG PULL", 0, -110)}
      {arrow(f0, 120, 18, "#ffd23f", smooth(win(t, FAR - 0.1, FAR + 0.3)), "WEAK PULL", 0, 120)}
    </svg>
  );
};

const Label: React.FC<{ top: number; text: string; color: string; a: number }> = ({ top, text, color, a }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", opacity: a }}>
    <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 70, color, WebkitTextStroke: "8px #000", paintOrder: "stroke fill", letterSpacing: 1 }}>{text}</span>
  </div>
);

export const MoonOverlay: React.FC<{ t: number }> = ({ t }) => {
  const split = t >= S_ASK;
  const dist = 384400 - (384400 - 400) * smooth(win(t, S_SKY + 0.1, S_SKY + 1.1));
  const eclipseFlash = t >= ECLIPSE + 0.25 && t < ECLIPSE + 0.5 ? 0.25 * (1 - (t - ECLIPSE - 0.25) / 0.25) : 0;
  const ripFlash = t >= RIP && t < RIP + 0.25 ? 0.5 * (1 - (t - RIP) / 0.25) : 0;
  const sa = smooth(win(t, S_ASK, S_ASK + 0.3));
  return (
    <AbsoluteFill>
      <Iss t={t} />
      <Pulls t={t} />
      {!split && t >= S_RAIN && <Meteors t={t} t0={RAIN - 0.4} h={1100} />}
      {split && <Meteors t={t} t0={S_ASK} h={700} top={960} />}
      <HookTitle t={t} text="What if the Moon was as close as the ISS?" to={S_SKY} top={210} />
      <BigStat t={t} from={S_SKY + 0.05} to={S_LIGHT} label="MOON'S DISTANCE" value={`${fmt(dist)} km`} color={dist < 1000 ? "#ffd23f" : "#ffffff"} />
      <BigStat t={t} from={JUMP + 0.4} to={S_LAP} label="YOUR WEIGHT" value="−10%" color="#7fe0ff" />
      <BigStat t={t} from={S_LAP + 0.15} to={S_GOOD} label="ONE LAP OF EARTH" value="2 HOURS" />
      <BigStat t={t} from={X90 - 0.05} to={S_WALL} label="PULL ON THE OCEAN" value="×90,000" color="#7fe0ff" />
      <BigStat t={t} from={NEAR - 0.6} to={RIP} label="TOO CLOSE: INSIDE THE" value="ROCHE LIMIT" color="#ff6a4a" />
      {split && (
        <>
          <div style={{ position: "absolute", top: 957, left: 0, right: 0, height: 6, background: "#fff", opacity: sa }} />
          <Label top={760} text="A: GIANT MOON" color="#ffffff" a={sa} />
          <Label top={1000} text="B: SATURN RINGS" color="#ffd23f" a={sa} />
        </>
      )}
      <VoCaptions t={t} vo={VO} top={1060} hide={(x) => x >= S_ASK} />
      <HookTitle t={split ? t - S_ASK : 99} text="Which sky would you pick?" to={DUR - S_ASK + 1} top={190} />
      <CutFlash t={t} cuts={CUTS.filter((c) => c !== S_GOOD && c !== S_WALL)} amt={0.25} />
      {(eclipseFlash > 0 || ripFlash > 0) && <AbsoluteFill style={{ background: ripFlash > 0 ? "#ffe2c4" : "#fff", opacity: eclipseFlash + ripFlash }} />}
    </AbsoluteFill>
  );
};
export { clamp01 };
