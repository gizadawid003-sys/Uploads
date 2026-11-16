import React from "react";
import { AbsoluteFill, interpolate, random } from "remotion";
import { lin, pop } from "../lib/anim";
import { FONT } from "../style/fonts";
import { P } from "../style/palettes";

const outline = (w: number, color = P.ink): React.CSSProperties => ({
  WebkitTextStroke: `${w}px ${color}`,
  paintOrder: "stroke fill",
});

/** White speech bubble with black outline. (x, y) = where the tail points. */
export const Bubble: React.FC<{
  frame: number;
  text: string;
  x: number;
  y: number;
  from: number;
  to: number;
  dx?: number; // bubble offset from tail tip
  size?: number;
  maxW?: number;
  shout?: boolean;
}> = ({ frame, text, x, y, from, to, dx = 0, size = 46, maxW = 560, shout = false }) => {
  if (frame < from || frame >= to) return null;
  if (text.split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length > 8) throw new Error(`Bubble over 8 words: ${text}`);
  const s = pop(frame, from, 9, 220);
  const out = lin(frame, [to - 4, to], [1, 0]);
  const scale = s * out;
  const bx = Math.max(-70, Math.min(70, dx * 0.6));
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0 }}>
      <div
        style={{
          position: "absolute",
          left: x,
          top: y,
          transform: `scale(${scale})`,
          transformOrigin: "0 0",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: dx,
            top: -46,
            transform: "translate(-50%,-100%)",
            background: "#fff",
            border: `6px solid ${P.ink}`,
            borderRadius: 44,
            padding: "18px 34px 20px",
            fontFamily: FONT,
            fontWeight: 700,
            fontSize: size,
            lineHeight: 1.1,
            color: P.ink,
            textAlign: "center",
            maxWidth: maxW,
            width: "max-content",
            boxShadow: "0 8px 0 rgba(35,35,58,0.18)",
            letterSpacing: shout ? 1 : 0,
          }}
        >
          {text}
        </div>
        <svg width={200} height={60} style={{ position: "absolute", left: -100, top: -60, overflow: "visible" }}>
          <path d={`M ${100 + bx - 22} 0 L 100 60 L ${100 + bx + 22} 0`} fill="#fff" stroke={P.ink} strokeWidth={6} strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
};

/** Big bouncy sound-effect word. */
export const Sfx: React.FC<{
  frame: number;
  text: string;
  x: number;
  y: number;
  at: number;
  dur?: number;
  rot?: number;
  size?: number;
  color?: string;
}> = ({ frame, text, x, y, at, dur = 22, rot = -8, size = 150, color = P.sfx }) => {
  const t = frame - at;
  if (t < 0 || t >= dur) return null;
  const bounce = t < 10 ? 1 + 0.45 * Math.exp(-t / 2.5) * Math.cos(t * 1.4) : 1;
  const enter = interpolate(t, [0, 3], [0.2, 1], { extrapolateRight: "clamp" });
  const yb = t < 10 ? -Math.abs(Math.sin(t * 0.8)) * 24 * Math.exp(-t / 4) : 0;
  const o = lin(t, [dur - 5, dur], [1, 0]);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y + yb,
        transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${bounce * enter})`,
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: size,
        color,
        letterSpacing: 4,
        opacity: o,
        whiteSpace: "nowrap",
        textShadow: `0 10px 0 ${P.ink}`,
        ...outline(18),
      }}
    >
      {text}
    </div>
  );
};

/** White flash for `dur` frames starting at `at`. */
export const Flash: React.FC<{ frame: number; at: number; dur?: number }> = ({ frame, at, dur = 3 }) => {
  const t = frame - at;
  if (t < 0 || t > dur + 4) return null;
  const o = t <= dur ? 1 : lin(t, [dur, dur + 4], [1, 0]);
  return <AbsoluteFill style={{ backgroundColor: "#fff", opacity: o * 0.92 }} />;
};

/** Speed lines: radial (hits) or horizontal (running). */
export const SpeedLines: React.FC<{ frame: number; from: number; to: number; mode?: "radial" | "horizontal"; cx?: number; cy?: number }> = ({
  frame,
  from,
  to,
  mode = "radial",
  cx = 960,
  cy = 540,
}) => {
  if (frame < from || frame >= to) return null;
  const lines = Array.from({ length: 34 }, (_, i) => i);
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080}>
        {lines.map((i) => {
          const r = random(`sl${i}-${Math.floor(frame / 2)}`);
          if (mode === "horizontal") {
            const y = random(`sly${i}-${Math.floor(frame / 2)}`) * 1080;
            const len = 200 + r * 500;
            const x = ((frame * 90 + i * 377) % 2600) - 300;
            return <rect key={i} x={1920 - x} y={y} width={len} height={4 + r * 6} rx={4} fill="#fff" opacity={0.75} />;
          }
          const a = (i / lines.length) * Math.PI * 2 + r * 0.15;
          const r0 = 380 + r * 160;
          const r1 = 1300;
          const w = 0.012 + r * 0.012;
          const p = (ang: number, rad: number) => `${cx + Math.cos(ang) * rad},${cy + Math.sin(ang) * rad}`;
          return <polygon key={i} points={`${p(a, r0)} ${p(a - w, r1)} ${p(a + w, r1)}`} fill="#fff" opacity={0.85} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Genre label: bottom centre, pops in at the start. */
export const GenreLabel: React.FC<{ frame: number; text: string; from: number; to: number }> = ({ frame, text, from, to }) => {
  if (frame < from || frame >= to) return null;
  const s = pop(frame, from, 8, 200);
  const o = lin(frame, [to - 8, to], [1, 0]);
  return (
    <div
      style={{
        position: "absolute",
        left: 960,
        bottom: 60,
        transform: `translateX(-50%) scale(${s}) rotate(-2deg)`,
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: 92,
        color: "#fff",
        letterSpacing: 6,
        opacity: o,
        whiteSpace: "nowrap",
        textShadow: `0 8px 0 ${P.ink}`,
        ...outline(16),
      }}
    >
      {text}
    </div>
  );
};

/** PART counter: small, top-left, pops when the part changes. */
export const PartCounter: React.FC<{ frame: number; part: number; partStart: number }> = ({ frame, part, partStart }) => {
  const s = pop(frame, partStart, 7, 220);
  return (
    <div
      style={{
        position: "absolute",
        left: 48,
        top: 40,
        transform: `scale(${0.6 + 0.4 * s})`,
        transformOrigin: "0 50%",
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: 52,
        color: "#fff",
        background: P.accent,
        border: `5px solid ${P.ink}`,
        borderRadius: 18,
        padding: "4px 22px",
        boxShadow: `0 6px 0 ${P.ink}`,
        ...outline(0),
      }}
    >
      <span style={{ ...outline(8) }}>PART {part}</span>
    </div>
  );
};
