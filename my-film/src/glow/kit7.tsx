import type React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { fontFamily } from "./primitives";
import { p01 } from "./kit3";
import { serif } from "./kit4";
import type { TimelineData } from "./timeline";

/**
 * v7 (20 Dec 2026 references: a money-mindset "solo ceiling" explainer and a cluberich "start now" short).
 * No stick men: a person ICON (head + shoulders) inside a segmented ring, a money line chart with a price tag,
 * tiny tracked labels, small orbiting helper nodes, cards / loops / bars / stairs. Captions build word by word in
 * small sentence case, with the key word huge (`big`) or in thin italic serif (`it`).
 */
export const VW7 = 1080;
export const VH7 = 1920;

type Line7 = { from: number; text: string; words: { w: string; t: number }[]; big?: string[]; it?: string[] };
const nw = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Word-by-word caption. The first line is fully shown from frame 0 (the thumbnail). */
export const Cap7: React.FC<{ data: TimelineData; y?: number; size?: number }> = ({ data, y = 330, size = 50 }) => {
  const frame = useCurrentFrame();
  const lines = data.lines as unknown as Line7[];
  let li = 0;
  for (let i = 0; i < lines.length; i++) if (frame >= lines[i].from - 2) li = i;
  const l = lines[li];
  const big = new Set((l.big ?? []).map(nw));
  const it = new Set((l.it ?? []).map(nw));
  return (
    <div
      style={{
        position: "absolute",
        left: 70,
        right: 70,
        top: y,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "baseline",
        columnGap: size * 0.26,
        rowGap: size * 0.05,
      }}
    >
      {l.words.map((w, i) => {
        const wf = l.from + w.t * 30 - 2;
        const a = li === 0 && frame < 4 ? 1 : p01(frame, wf, 5);
        if (a <= 0.001) return null;
        const k = nw(w.w);
        const isBig = big.has(k);
        const isIt = !isBig && it.has(k);
        return (
          <span
            key={i}
            style={{
              opacity: a,
              filter: a < 1 ? `blur(${(1 - a) * 8}px)` : undefined,
              fontFamily: isIt ? serif : fontFamily,
              fontStyle: isIt ? "italic" : "normal",
              fontWeight: isBig ? 800 : isIt ? 400 : 700,
              fontSize: isBig ? size * 2.3 : isIt ? size * 1.35 : size,
              lineHeight: isBig ? 1.0 : 1.2,
              letterSpacing: isBig ? "-0.01em" : "0",
              textTransform: isBig ? "uppercase" : "none",
              color: "#fff",
              textShadow: isBig ? "0 0 30px rgba(255,255,255,0.35)" : "0 0 12px rgba(255,255,255,0.2)",
              scale: isBig ? String(1.08 - 0.08 * a) : undefined,
            }}
          >
            {w.w}
          </span>
        );
      })}
    </div>
  );
};

export const Defs7: React.FC = () => (
  <defs>
    <filter id="g7" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="5" result="b" />
      <feMerge>
        <feMergeNode in="b" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <radialGradient id="halo7">
      <stop offset="0%" stopColor="#fff" stopOpacity="0.16" />
      <stop offset="100%" stopColor="#fff" stopOpacity="0" />
    </radialGradient>
  </defs>
);

export const Backdrop7: React.FC<{ cy?: number }> = ({ cy = 1000 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 40% at 50% ${(cy / VH7) * 100}%, #141414 0%, #050505 60%, #000 100%)` }} />
);

/** Head + shoulders glyph centred at (x, y), size r. */
export const Glyph: React.FC<{ x: number; y: number; r: number; opacity?: number }> = ({ x, y, r, opacity = 1 }) => (
  <g opacity={opacity} fill="#fff" filter="url(#g7)">
    <circle cx={x} cy={y - 0.3 * r} r={0.32 * r} />
    <path d={`M ${x - 0.62 * r} ${y + 0.62 * r} Q ${x - 0.62 * r} ${y + 0.08 * r} ${x} ${y + 0.08 * r} Q ${x + 0.62 * r} ${y + 0.08 * r} ${x + 0.62 * r} ${y + 0.62 * r} Z`} />
  </g>
);

/** Person icon inside a segmented ring. `lit` = fraction of segments lit (clockwise from the top). */
export const Person7: React.FC<{ x: number; y: number; r: number; lit?: number; seg?: number; opacity?: number; dot?: number; halo?: number }> = ({
  x,
  y,
  r,
  lit = 1,
  seg = 24,
  opacity = 1,
  dot,
  halo = 1,
}) => {
  const segs = [];
  const w = 0.2 * r;
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2 - Math.PI / 2 + 0.035;
    const a1 = ((i + 1) / seg) * Math.PI * 2 - Math.PI / 2 - 0.035;
    const on = i < Math.round(lit * seg);
    const pt = (a: number, rr: number) => `${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`;
    segs.push(
      <path
        key={i}
        d={`M ${pt(a0, r)} A ${r} ${r} 0 0 1 ${pt(a1, r)} L ${pt(a1, r - w)} A ${r - w} ${r - w} 0 0 0 ${pt(a0, r - w)} Z`}
        fill={on ? "#fff" : "#2e2e2e"}
      />,
    );
  }
  return (
    <g opacity={opacity}>
      {halo > 0 ? <circle cx={x} cy={y} r={r * 2.1} fill="url(#halo7)" opacity={halo} /> : null}
      <g filter="url(#g7)">{segs}</g>
      <circle cx={x} cy={y} r={r - w - 8} fill="#000" stroke="#fff" strokeOpacity={0.25} strokeWidth={2} />
      <Glyph x={x} y={y} r={(r - w) * 0.62} />
      {dot !== undefined ? <circle cx={x + Math.cos(dot) * (r + 14)} cy={y + Math.sin(dot) * (r + 14)} r={6} fill="#fff" filter="url(#g7)" /> : null}
    </g>
  );
};

/** Small helper node: glyph in a dashed ring with a tiny label under it. */
export const Node7: React.FC<{ x: number; y: number; r?: number; label?: string; a?: number; spin?: number }> = ({ x, y, r = 30, label, a = 1, spin = 0 }) =>
  a <= 0.001 ? null : (
    <g opacity={a} transform={`translate(${x} ${y}) scale(${0.7 + 0.3 * a}) translate(${-x} ${-y})`}>
      <circle cx={x} cy={y} r={r} fill="#000" stroke="#fff" strokeWidth={3} strokeDasharray="5 6" transform={`rotate(${spin} ${x} ${y})`} />
      <Glyph x={x} y={y} r={r * 0.62} />
      {label ? (
        <text x={x} y={y + r + 30} textAnchor="middle" fill="#fff" fillOpacity={0.75} fontFamily={fontFamily} fontWeight={700} fontSize={19} letterSpacing="0.2em">
          {label}
        </text>
      ) : null}
    </g>
  );

/** Tiny tracked caps label (svg). */
export const Label7: React.FC<{ x: number; y: number; text: string; a?: number; size?: number; anchor?: "start" | "middle" | "end" }> = ({ x, y, text, a = 1, size = 20, anchor = "middle" }) =>
  a <= 0.001 ? null : (
    <text x={x} y={y} textAnchor={anchor} fill="#fff" opacity={a * 0.8} fontFamily={fontFamily} fontWeight={700} fontSize={size} letterSpacing="0.22em">
      {text}
    </text>
  );

/** White price tag (svg) centred at x,y. */
export const Tag7: React.FC<{ x: number; y: number; text: string; a?: number; size?: number; pulse?: number }> = ({ x, y, text, a = 1, size = 28, pulse = 0 }) => {
  if (a <= 0.001) return null;
  const w = text.length * size * 0.66 + size * 1.1;
  const h = size * 1.6;
  const s = 1 + 0.15 * pulse;
  return (
    <g opacity={a} transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2.6} fill="#fff" filter="url(#g7)" />
      <text x={0} y={size * 0.36} textAnchor="middle" fill="#000" fontFamily={fontFamily} fontWeight={800} fontSize={size}>
        {text}
      </text>
    </g>
  );
};

/**
 * Line chart. pts in 0..1 (x right, y up) inside box (x, y = bottom-left, w, h); drawn up to `prog`.
 * Returns the head point through `onHead` style: we render the tag at the head.
 */
export const Chart7: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  pts: [number, number][];
  prog: number;
  tag?: string;
  tagPulse?: number;
  opacity?: number;
  ceiling?: { at: number; label: string; a: number };
}> = ({ x, y, w, h, pts, prog, tag, tagPulse = 0, opacity = 1, ceiling }) => {
  if (opacity <= 0.001) return null;
  const P = pts.map(([u, v]) => ({ x: x + u * w, y: y - v * h }));
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < P.length; i++) {
    const d = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
    seg.push(d);
    total += d;
  }
  let left = total * Math.max(0, Math.min(1, prog));
  const out = [P[0]];
  for (let i = 1; i < P.length && left > 0; i++) {
    const d = seg[i - 1];
    if (left >= d) {
      out.push(P[i]);
      left -= d;
    } else {
      const t = left / d;
      out.push({ x: P[i - 1].x + (P[i].x - P[i - 1].x) * t, y: P[i - 1].y + (P[i].y - P[i - 1].y) * t });
      left = 0;
    }
  }
  const head = out[out.length - 1];
  return (
    <g opacity={opacity}>
      <line x1={x} y1={y + 6} x2={x + w} y2={y + 6} stroke="#fff" strokeOpacity={0.25} strokeWidth={2} strokeDasharray="4 8" />
      {ceiling ? (
        <g opacity={ceiling.a}>
          <rect x={x} y={y - ceiling.at * h - 2} width={w + 20} height={4} fill="#fff" />
          <Label7 x={x + w + 20} y={y - ceiling.at * h - 18} text={ceiling.label} anchor="end" size={18} />
        </g>
      ) : null}
      <polyline points={out.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ")} fill="none" stroke="#fff" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" filter="url(#g7)" />
      <circle cx={head.x} cy={head.y} r={7} fill="#fff" filter="url(#g7)" />
      {tag ? <Tag7 x={Math.min(head.x, x + w - 70)} y={head.y + 46} text={tag} pulse={tagPulse} /> : null}
    </g>
  );
};

/** Card with a tiny header and a word; `x`ed draws a cross over it. */
export const Card7: React.FC<{ x: number; y: number; w?: number; h?: number; head?: string; text: string; a?: number; cross?: number; glow?: number }> = ({
  x,
  y,
  w = 230,
  h = 130,
  head,
  text,
  a = 1,
  cross = 0,
  glow = 0,
}) =>
  a <= 0.001 ? null : (
    <g opacity={a} transform={`translate(${x} ${y}) scale(${0.85 + 0.15 * a})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12} fill="#000" stroke="#fff" strokeOpacity={0.8 + 0.2 * glow} strokeWidth={3} filter={glow > 0 ? "url(#g7)" : undefined} />
      {head ? (
        <text x={0} y={-h / 2 + 26} textAnchor="middle" fill="#fff" fillOpacity={0.55} fontFamily={fontFamily} fontWeight={700} fontSize={15} letterSpacing="0.2em">
          {head}
        </text>
      ) : null}
      <text x={0} y={14} textAnchor="middle" fill="#fff" fontFamily={fontFamily} fontWeight={800} fontSize={30} letterSpacing="0.08em">
        {text}
      </text>
      {cross > 0 ? (
        <path
          d={`M ${-w * 0.32} ${-h * 0.32} L ${-w * 0.32 + w * 0.64 * Math.min(1, cross * 2)} ${-h * 0.32 + h * 0.64 * Math.min(1, cross * 2)} ${cross > 0.5 ? `M ${w * 0.32} ${-h * 0.32} L ${w * 0.32 - w * 0.64 * (cross * 2 - 1)} ${-h * 0.32 + h * 0.64 * (cross * 2 - 1)}` : ""}`}
          stroke="#fff"
          strokeWidth={5}
          strokeLinecap="round"
          filter="url(#g7)"
        />
      ) : null}
    </g>
  );

/** Big number with a tiny label under it (html). */
export const Big7: React.FC<{ x: number; y: number; value: string; label?: string; a?: number; size?: number; pulse?: number }> = ({ x, y, value, label, a = 1, size = 150, pulse = 0 }) =>
  a <= 0.001 ? null : (
    <div style={{ position: "absolute", left: x, top: y, translate: "-50% -50%", opacity: a, textAlign: "center", fontFamily, scale: String(1 + 0.1 * pulse) }}>
      <div style={{ fontWeight: 800, fontSize: size, color: "#fff", lineHeight: 1, textShadow: "0 0 30px rgba(255,255,255,0.4)", fontVariantNumeric: "tabular-nums" }}>{value}</div>
      {label ? <div style={{ fontWeight: 700, fontSize: 20, letterSpacing: "0.24em", color: "rgba(255,255,255,0.7)", marginTop: 8 }}>{label}</div> : null}
    </div>
  );

/** Solid white end pill (html). */
export const End7: React.FC<{ at: number; text: string; y?: number }> = ({ at, text, y = 1420 }) => {
  const frame = useCurrentFrame();
  const a = p01(frame, at, 6);
  if (a <= 0.001) return null;
  return (
    <div style={{ position: "absolute", left: 540, top: y, translate: "-50% -50%", opacity: a, scale: String(0.9 + 0.1 * a), fontFamily, fontWeight: 800, fontSize: 30, letterSpacing: "0.1em", color: "#000", background: "#fff", padding: "14px 34px", borderRadius: 999, whiteSpace: "nowrap", boxShadow: "0 0 30px rgba(255,255,255,0.45)" }}>
      {text}
    </div>
  );
};

export const lerp7 = (a: number, b: number, t: number) => a + (b - a) * t;
