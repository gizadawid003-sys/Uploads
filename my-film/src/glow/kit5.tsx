import type React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { fontFamily } from "./primitives";
import type { TimelineData, VoiceLine } from "./timeline";
import { p01, type Pose } from "./kit3";

/**
 * v5 "basic" kit (17 Dec 2026: "they look horrible… make it more basic, the stick man looks bad").
 * Copied from how the reference accounts actually draw (sq.mindset, dlf.visuals):
 * - figures have NO FACE: a ring head and thin glowing lines, long legs, small on screen, smooth motion
 * - mostly black, a soft grey glow behind the action, a single floor line, faint stars
 * - one plain white sentence at the top: unspoken words dark grey, the key word underlined; a white chapter pill
 * - small outlined pills + dashed connectors for labels; still camera
 */
export const FLOOR5 = 1390;
export const VW5 = 1080;
export const VH5 = 1920;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = (frame: number, at: number, dur: number) => p01(frame, at, dur, Easing.inOut(Easing.cubic));

/* ------------------------------------------------------------------ */
/* Figure                                                               */
/* ------------------------------------------------------------------ */
const L = { head: 25, neck: 9, torso: 112, ua: 62, fa: 58, th: 94, sh: 90 };
const dir = (deg: number) => {
  const r = (deg * Math.PI) / 180;
  return { x: Math.sin(r), y: Math.cos(r) };
};
/** Joint positions; (x, y) is the floor point under the hips. Angles use kit3's Pose (0 = straight down). */
export const rig5 = (x: number, y: number, s: number, p: Pose) => {
  const legLen = (L.th + L.sh) * s;
  const hip = { x: x + p.hx * s, y: y - legLen + p.hy * s * 1.6 };
  const td = dir(180 - p.t);
  const neck = { x: hip.x + td.x * L.torso * s, y: hip.y + td.y * L.torso * s };
  const hd = dir(180 - p.t - p.n);
  const hr = L.head * s;
  const head = { x: neck.x + hd.x * (L.neck * s + hr), y: neck.y + hd.y * (L.neck * s + hr) };
  const sh = { x: neck.x + td.x * 4 * s, y: neck.y + 10 * s };
  const limb = (o: { x: number; y: number }, a: number, b: number, l1: number, l2: number) => {
    const d1 = dir(a);
    const j = { x: o.x + d1.x * l1, y: o.y + d1.y * l1 };
    const d2 = dir(a + b);
    return { j, e: { x: j.x + d2.x * l2, y: j.y + d2.y * l2 } };
  };
  const la = limb(sh, p.ls + p.t * 0.5, p.le, L.ua * s, L.fa * s);
  const ra = limb(sh, p.rs + p.t * 0.5, p.re, L.ua * s, L.fa * s);
  const ll = limb(hip, p.lh, p.lk, L.th * s, L.sh * s);
  const rl = limb(hip, p.rh, p.rk, L.th * s, L.sh * s);
  return { hip, neck, head, hr, sh, le: la.j, lhand: la.e, re: ra.j, rhand: ra.e, lk: ll.j, lf: ll.e, rk: rl.j, rf: rl.e };
};

export const Fig: React.FC<{ x: number; y?: number; s?: number; pose: Pose; opacity?: number; color?: string; pool?: number; width?: number }> = ({
  x,
  y = FLOOR5,
  s = 1,
  pose,
  opacity = 1,
  color = "#fff",
  pool = 1,
  width = 1,
}) => {
  const r = rig5(x, y, s, pose);
  const P = (...pts: { x: number; y: number }[]) => pts.map((q, i) => `${i ? "L" : "M"} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(" ");
  return (
    <g opacity={opacity}>
      {pool > 0 ? <ellipse cx={x} cy={y + 2} rx={95 * s} ry={13 * s} fill="url(#pool5)" opacity={pool} /> : null}
      <g filter="url(#glow5)" stroke={color} strokeWidth={6.5 * s * width} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={P(r.lf, r.lk, r.hip, r.rk, r.rf)} />
        <path d={P(r.hip, r.neck)} />
        <path d={P(r.sh, r.le, r.lhand)} />
        <path d={P(r.sh, r.re, r.rhand)} />
        <circle cx={r.head.x} cy={r.head.y} r={r.hr} fill="#000" />
      </g>
    </g>
  );
};

/** Standing poses tuned for the long-legged v5 figure. */
export const P5: Record<string, Pose> = {
  stand: { hx: 0, hy: 0, t: 0, n: 0, ls: -8, le: 2, rs: 8, re: -2, lh: -7, lk: 0, rh: 7, rk: 0 },
  wait: { hx: 0, hy: 0, t: 2, n: 16, ls: -4, le: 3, rs: 5, re: -3, lh: -6, lk: 0, rh: 6, rk: 0 }, // arms hanging, head down
  slump: { hx: 0, hy: 2, t: 4, n: 22, ls: -3, le: 2, rs: 4, re: -2, lh: -6, lk: 2, rh: 6, rk: -2 },
  think: { hx: 0, hy: 0, t: 0, n: -8, ls: -8, le: 2, rs: 30, re: 140, lh: -7, lk: 0, rh: 7, rk: 0 }, // hand to chin
  sit: { hx: 0, hy: 62, t: -4, n: 16, ls: 12, le: 40, rs: 16, re: 44, lh: -96, lk: 96, rh: -84, rk: 88 },
  rack: { hx: 0, hy: 0, t: 0, n: 0, ls: -60, le: -112, rs: 60, re: 112, lh: -10, lk: 0, rh: 10, rk: 0 },
  press: { hx: 0, hy: 0, t: 0, n: -4, ls: -165, le: 0, rs: 165, re: 0, lh: -10, lk: 0, rh: 10, rk: 0 },
  point: { hx: 0, hy: 0, t: -2, n: -4, ls: -8, le: 2, rs: 96, re: 0, lh: -7, lk: 0, rh: 7, rk: 0 },
};
/** Natural walk cycle on a base pose (phase in radians). */
export const walk5 = (base: Pose, phase: number, amt = 1): Pose => {
  const s = Math.sin(phase);
  return {
    ...base,
    hy: base.hy + amt * 3 * Math.abs(Math.cos(phase)),
    lh: base.lh + amt * 20 * s,
    lk: base.lk + amt * Math.max(0, -s) * 26,
    rh: base.rh - amt * 20 * s,
    rk: base.rk - amt * Math.max(0, s) * 26,
    ls: base.ls - amt * 14 * s,
    rs: base.rs - amt * 14 * s,
  };
};

/* ------------------------------------------------------------------ */
/* Stage                                                                */
/* ------------------------------------------------------------------ */
export const Defs5: React.FC = () => (
  <defs>
    <filter id="glow5" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur in="SourceGraphic" stdDeviation="11" result="wide" />
      <feComponentTransfer in="wide" result="wideA">
        <feFuncA type="linear" slope="0.55" />
      </feComponentTransfer>
      <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="near" />
      <feMerge>
        <feMergeNode in="wideA" />
        <feMergeNode in="near" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="soft5" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="b" />
      <feMerge>
        <feMergeNode in="b" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <radialGradient id="pool5">
      <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
      <stop offset="60%" stopColor="#fff" stopOpacity="0.12" />
      <stop offset="100%" stopColor="#fff" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="floor5" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0%" stopColor="#fff" stopOpacity="0" />
      <stop offset="20%" stopColor="#fff" stopOpacity="0.32" />
      <stop offset="80%" stopColor="#fff" stopOpacity="0.32" />
      <stop offset="100%" stopColor="#fff" stopOpacity="0" />
    </linearGradient>
  </defs>
);

/** Black page with a soft grey glow behind the action and faint, slowly twinkling stars. */
export const Backdrop5: React.FC<{ cy?: number }> = ({ cy = 1080 }) => {
  const frame = useCurrentFrame();
  const stars = new Array(80).fill(0).map((_, i) => ({
    x: random(`sx${i}`) * VW5,
    y: random(`sy${i}`) * VH5,
    r: 0.8 + random(`sr${i}`) * 1.5,
    o: 0.12 + random(`so${i}`) * 0.35,
    ph: random(`sp${i}`) * 6.28,
  }));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 34% at 50% ${(cy / VH5) * 100}%, #1d1d1d 0%, #0b0b0b 55%, #000 100%)` }} />
      <svg width={VW5} height={VH5} style={{ position: "absolute", inset: 0 }}>
        {stars.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o * (0.65 + 0.35 * Math.sin(frame / 18 + s.ph))} />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

export const FloorLine: React.FC<{ y?: number }> = ({ y = FLOOR5 }) => <rect x={-200} y={y - 1} width={VW5 + 400} height={2.5} fill="url(#floor5)" filter="url(#soft5)" />;

/* ------------------------------------------------------------------ */
/* Labels                                                               */
/* ------------------------------------------------------------------ */
/** Small outlined pill (world coords). */
export const Pill: React.FC<{ text: string; x: number; y: number; at: number; until?: number; size?: number; dim?: boolean; solid?: boolean }> = ({
  text,
  x,
  y,
  at,
  until = 1e9,
  size = 24,
  dim = false,
  solid = false,
}) => {
  const frame = useCurrentFrame();
  const a = p01(frame, at, 7) * (1 - p01(frame, until, 6));
  if (a <= 0.001) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: "-50% -50%",
        scale: String(0.88 + 0.12 * a),
        opacity: a * (dim ? 0.45 : 1),
        fontFamily,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: "0.1em",
        padding: `${size * 0.28}px ${size * 0.7}px`,
        borderRadius: 999,
        border: `2px solid rgba(255,255,255,${solid ? 1 : 0.75})`,
        background: solid ? "#fff" : "rgba(0,0,0,0.65)",
        color: solid ? "#000" : "#fff",
        whiteSpace: "nowrap",
        boxShadow: "0 0 14px rgba(255,255,255,0.18)",
      }}
    >
      {text}
    </div>
  );
};

/** Dashed connector that draws itself from a to b (svg, world coords). */
export const Dash: React.FC<{ a: { x: number; y: number }; b: { x: number; y: number }; at: number; until?: number; opacity?: number }> = ({ a, b, at, until = 1e9, opacity = 0.5 }) => {
  const frame = useCurrentFrame();
  const t = p01(frame, at, 9);
  const o = 1 - p01(frame, until, 6);
  if (t <= 0.001 || o <= 0.001) return null;
  return (
    <line x1={a.x} y1={a.y} x2={a.x + (b.x - a.x) * t} y2={a.y + (b.y - a.y) * t} stroke="#fff" strokeOpacity={opacity * o} strokeWidth={2} strokeDasharray="7 8" />
  );
};

/** Outlined progress bar with a label and a percentage (HTML, world coords). */
export const Meter: React.FC<{ x: number; y: number; w?: number; label: string; pct: number; at: number; until?: number; hot?: boolean; showPct?: boolean }> = ({
  x,
  y,
  w = 420,
  label,
  pct,
  at,
  until = 1e9,
  hot = false,
  showPct = true,
}) => {
  const frame = useCurrentFrame();
  const a = p01(frame, at, 8) * (1 - p01(frame, until, 6));
  if (a <= 0.001) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, translate: "-50% -50%", opacity: a, fontFamily, width: w }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
        <span style={{ fontWeight: 700, fontSize: 24, letterSpacing: "0.14em", color: "rgba(255,255,255,0.75)" }}>{label}</span>
        {showPct ? <span style={{ fontWeight: 800, fontSize: 34, color: "#fff", fontVariantNumeric: "tabular-nums", textShadow: hot ? "0 0 18px #fff" : "none" }}>{Math.round(pct * 100)}%</span> : null}
      </div>
      <div style={{ height: 18, borderRadius: 999, border: "2px solid rgba(255,255,255,0.7)", padding: 3 }}>
        <div style={{ height: "100%", width: `${Math.max(0, Math.min(1, pct)) * 100}%`, borderRadius: 999, background: "#fff", boxShadow: `0 0 ${hot ? 22 : 10}px rgba(255,255,255,${hot ? 0.9 : 0.5})` }} />
      </div>
    </div>
  );
};

/** Clock ring with minute ticks and one hand (svg, world coords). */
export const Clock: React.FC<{ cx: number; cy: number; r: number; angle: number; opacity?: number }> = ({ cx, cy, r, angle, opacity = 1 }) => (
  <g opacity={opacity}>
    <circle cx={cx} cy={cy} r={r} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={2} />
    {new Array(60).fill(0).map((_, i) => {
      const a = (i / 60) * Math.PI * 2;
      const l = i % 5 === 0 ? 22 : 9;
      return (
        <line
          key={i}
          x1={cx + Math.sin(a) * (r + 8)}
          y1={cy - Math.cos(a) * (r + 8)}
          x2={cx + Math.sin(a) * (r + 8 + l)}
          y2={cy - Math.cos(a) * (r + 8 + l)}
          stroke="#fff"
          strokeOpacity={i % 5 === 0 ? 0.6 : 0.25}
          strokeWidth={i % 5 === 0 ? 3 : 2}
        />
      );
    })}
    <line x1={cx} y1={cy} x2={cx + Math.sin((angle * Math.PI) / 180) * r * 0.86} y2={cy - Math.cos((angle * Math.PI) / 180) * r * 0.86} stroke="#fff" strokeWidth={4} strokeLinecap="round" filter="url(#soft5)" />
    <circle cx={cx} cy={cy} r={7} fill="#fff" />
  </g>
);

/** Line-art barbell (svg). `plates` per side. */
export const Bar5: React.FC<{ x: number; y: number; half?: number; plates?: number; opacity?: number }> = ({ x, y, half = 150, plates = 1, opacity = 1 }) => (
  <g opacity={opacity} filter="url(#glow5)" stroke="#fff" strokeWidth={5} strokeLinecap="round" fill="#000">
    <line x1={x - half} y1={y} x2={x + half} y2={y} />
    {[-1, 1].map((sd) =>
      new Array(plates).fill(0).map((_, i) => {
        const px = x + sd * (half - 26 - i * 20);
        const ph = i === 0 ? 92 : 74;
        return <rect key={`${sd}${i}`} x={px - 7} y={y - ph / 2} width={14} height={ph} rx={5} />;
      }),
    )}
  </g>
);

/* ------------------------------------------------------------------ */
/* Captions                                                             */
/* ------------------------------------------------------------------ */
type Line5 = VoiceLine & { words: { w: string; t: number }[]; tag?: string; em?: string[] };
const nw = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");

/** The whole sentence in plain bold white; unspoken words dark grey; key word underlined as it is said. */
export const Cap5: React.FC<{ data: TimelineData; y?: number; size?: number }> = ({ data, y = 470, size: size0 = 66 }) => {
  const frame = useCurrentFrame();
  const lines = data.lines as Line5[];
  let li = 0;
  for (let i = 0; i < lines.length; i++) if (frame >= lines[i].from - 3) li = i;
  const l = lines[li];
  const em = new Set((l.em ?? []).map(nw));
  const chars = l.words.reduce((a, w) => a + w.w.length + 1, 0);
  const size = chars > 40 ? size0 * 0.84 : chars > 28 ? size0 * 0.93 : size0;
  const lineIn = p01(frame, l.from - 3, 6);
  let tagFrom = 0;
  for (let i = li; i >= 0; i--) {
    if (lines[i].tag !== l.tag) break;
    tagFrom = lines[i].from - 3;
  }
  const tagIn = p01(frame, tagFrom, 8);
  return (
    <>
      {l.tag ? (
        <div
          style={{
            position: "absolute",
            left: 540,
            top: y - 60,
            translate: "-50% -50%",
            opacity: tagIn,
            scale: String(0.9 + 0.1 * tagIn),
            fontFamily,
            fontWeight: 800,
            fontSize: 22,
            letterSpacing: "0.12em",
            color: "#000",
            background: "#fff",
            borderRadius: 999,
            padding: "7px 20px",
            whiteSpace: "nowrap",
          }}
        >
          {l.tag}
        </div>
      ) : null}
      <div
        style={{
          position: "absolute",
          left: 80,
          right: 80,
          top: y,
          opacity: lineIn,
          translate: `0 ${(1 - lineIn) * 10}px`,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          columnGap: size * 0.25,
          rowGap: size * 0.12,
        }}
      >
        {l.words.map((w, i) => {
          const wf = l.from + w.t * 30 - 1;
          const lit = p01(frame, wf, 3);
          const isEm = em.has(nw(w.w));
          const u = isEm ? p01(frame, wf + 2, 8) : 0;
          return (
            <span
              key={i}
              style={{
                position: "relative",
                fontFamily,
                fontWeight: 800,
                fontSize: size,
                lineHeight: 1.1,
                textTransform: "uppercase",
                color: interpolate(lit, [0, 1], [0, 1]) > 0.5 ? "#fff" : "#474747",
                textShadow: lit > 0.5 ? `0 0 16px rgba(255,255,255,${0.45 * lit})` : "none",
              }}
            >
              {w.w}
              {u > 0 ? <span style={{ position: "absolute", left: 0, bottom: -size * 0.08, height: Math.max(4, size * 0.07), width: `${u * 100}%`, background: "#fff", borderRadius: 3, boxShadow: "0 0 10px rgba(255,255,255,0.6)" }} /> : null}
            </span>
          );
        })}
      </div>
    </>
  );
};

/** Soft vignette only (no grain: the references are clean). */
export const Vignette: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6) 100%)", pointerEvents: "none" }} />
);

export { clamp as clamp5 };
export const ramp = (frame: number, keys: [number, number][]) =>
  interpolate(frame, keys.map((k) => k[0]), keys.map((k) => k[1]), { ...clamp, easing: Easing.inOut(Easing.cubic) });
